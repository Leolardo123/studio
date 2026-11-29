#!/usr/bin/env python3
"""Separa uma imagem em camadas de profundidade para o parallax (Depth Anything V2 Small, ONNX, CPU).

Uso (cwd = studio/doc-parallax/, com .venv/bin/python):
  python tools/layers.py <slug> <nome|all> [--n 3] [--force]
      lê   projects/<slug>/public/img/<nome>.jpg
      grava projects/<slug>/public/layers/<nome>/{L0.jpg, L1.png.. , depth.png, meta.json, preview.jpg}
  --n 2..4   número de camadas (padrão: automático, 2 ou 3 conforme o histograma de profundidade)
  --flat     uma camada só (documento, retrato chapado, mapa): só copia, sem profundidade

Como funciona:
  1. profundidade relativa (maior = mais perto) a 518 px no lado menor, reamostrada para o tamanho da imagem;
  2. limiares por k-means 1D na profundidade (camadas = faixas do fundo para a frente);
  3. camada k: alfa = suave(prof >= t_k); a cor dela por baixo da camada k+1 é PREENCHIDA (cv2.inpaint Telea, em
     resolução reduzida) para que o movimento revele "o que estava atrás" e não um buraco nem uma cópia;
  4. L0 (fundo) é opaco; as outras são PNG com alfa (borda suavizada ~0,4% da largura).
meta.json: {"w","h","layers":[{"file","depth":0..1 (média, 0 = longe),"area"}],"focus":[x,y] (ponto mais perto, 0..1)}.
Confira o preview.jpg: original | profundidade | camadas explodidas. Borda ruim → --n menor ou --flat.
"""
import json, sys
from pathlib import Path
import numpy as np
import cv2

E = Path(__file__).resolve().parents[1]
MODEL = E / "models" / "dav2s" / "onnx" / "model.onnx"
_sess = None


def depth_of(rgb):
    global _sess
    import onnxruntime as ort
    if _sess is None:
        if not MODEL.exists():   # 1ª vez: baixa o modelo (~99 MB) do Hugging Face
            from huggingface_hub import hf_hub_download
            hf_hub_download("onnx-community/depth-anything-v2-small", "onnx/model.onnx", local_dir=str(MODEL.parents[1]))
        _sess = ort.InferenceSession(str(MODEL), providers=["CPUExecutionProvider"])
    h, w = rgb.shape[:2]
    s = 518 / min(h, w)
    nh, nw = max(14, round(h * s / 14) * 14), max(14, round(w * s / 14) * 14)
    x = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    name = _sess.get_inputs()[0].name
    d = _sess.run(None, {name: x})[0]
    d = np.squeeze(d).astype(np.float32)
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(d, 1), np.percentile(d, 99.5)
    return np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)


def kmeans1d(v, k, it=30):
    c = np.quantile(v, np.linspace(0.1, 0.9, k))
    for _ in range(it):
        lab = np.argmin(np.abs(v[:, None] - c[None]), 1)
        nc = np.array([v[lab == i].mean() if (lab == i).any() else c[i] for i in range(k)])
        if np.allclose(nc, c): break
        c = nc
    c = np.sort(c)
    return [(c[i] + c[i + 1]) / 2 for i in range(k - 1)], c


def auto_n(d):
    v = d[::4, ::4].ravel()
    t, c = kmeans1d(v, 3)
    # 3 camadas só se as três faixas têm área razoável e estão separadas
    areas = [(v < t[0]).mean(), ((v >= t[0]) & (v < t[1])).mean(), (v >= t[1]).mean()]
    return 3 if min(areas) > 0.08 and (c[2] - c[1]) > 0.15 and (c[1] - c[0]) > 0.15 else 2


def clean_mask(m, w):
    k = max(3, int(w * 0.004) | 1)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((k, k), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((k * 2 + 1, k * 2 + 1), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > m.size * 0.004:
            keep[lab == i] = 1
    return keep


def fill_under(rgb, hole, w):
    """Preenche `hole` (onde a camada da frente está) com inpaint Telea em resolução reduzida."""
    if hole.sum() == 0:
        return rgb.copy()
    k = max(5, int(w * 0.012) | 1)
    hole = cv2.dilate(hole.astype(np.uint8), np.ones((k, k), np.uint8))
    H, W = rgb.shape[:2]
    s = min(1.0, 640 / max(H, W))
    small = cv2.resize(rgb, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)
    hs = cv2.resize(hole, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
    bgr = cv2.cvtColor(small, cv2.COLOR_RGB2BGR)
    inp = cv2.inpaint(bgr, hs * 255, max(3, int(12 * s * W / 640)), cv2.INPAINT_TELEA)
    inp = cv2.GaussianBlur(inp, (0, 0), 2.0)
    inp = cv2.cvtColor(cv2.resize(inp, (W, H), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)
    a = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), max(1.0, w * 0.003))[..., None]
    return (rgb * (1 - a) + inp * a).astype(np.uint8)


def process(img_path, out, n=None, flat=False):
    out.mkdir(parents=True, exist_ok=True)
    rgb = cv2.cvtColor(cv2.imread(str(img_path)), cv2.COLOR_BGR2RGB)
    H, W = rgb.shape[:2]
    if flat:
        cv2.imwrite(str(out / "L0.jpg"), cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 92])
        meta = {"w": W, "h": H, "layers": [{"file": "L0.jpg", "depth": 0.0, "area": 1.0}], "focus": [0.5, 0.45], "flat": True}
        (out / "meta.json").write_text(json.dumps(meta, indent=1)); return meta
    d = depth_of(rgb)
    n = n or auto_n(d)
    t, _ = kmeans1d(d[::4, ::4].ravel(), n)
    masks = [None] + [clean_mask(d >= ti, W) for ti in t]          # masks[k]: tudo que está na camada k ou mais perto
    feather = max(1.0, W * 0.002)
    layers = []
    for k in range(n):
        nearer = masks[k + 1] if k + 1 < n else None
        col = fill_under(rgb, nearer, W) if nearer is not None else rgb
        if k == 0:
            f = "L0.jpg"
            cv2.imwrite(str(out / f), cv2.cvtColor(col, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 92])
            area, dm = 1.0, float(d[masks[1] == 0].mean()) if n > 1 and (masks[1] == 0).any() else float(d.mean())
        else:
            a = cv2.GaussianBlur(masks[k].astype(np.float32), (0, 0), feather)
            a = np.clip((a - 0.15) / 0.7, 0, 1)
            f = f"L{k}.png"
            rgba = np.dstack([col, (a * 255).astype(np.uint8)])
            cv2.imwrite(str(out / f), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
            band = masks[k].astype(bool) & ~(masks[k + 1].astype(bool) if k + 1 < n else np.zeros_like(masks[k], bool))
            area = float(masks[k].mean()); dm = float(d[band].mean()) if band.any() else float(t[k - 1])
        layers.append({"file": f, "depth": round(dm, 3), "area": round(area, 3)})
    yy, xx = np.unravel_index(np.argmax(cv2.GaussianBlur(d, (0, 0), W * 0.03)), d.shape)
    meta = {"w": W, "h": H, "layers": layers, "thresholds": [round(float(x), 3) for x in t], "focus": [round(xx / W, 3), round(yy / H, 3)]}
    (out / "meta.json").write_text(json.dumps(meta, indent=1))
    cv2.imwrite(str(out / "depth.png"), (d * 255).astype(np.uint8))
    preview(rgb, d, out, layers)
    return meta


def preview(rgb, d, out, layers):
    s = 420 / rgb.shape[1]
    sm = lambda im: cv2.resize(im, (420, int(rgb.shape[0] * s)), interpolation=cv2.INTER_AREA)
    tiles = [sm(rgb), sm(cv2.applyColorMap((d * 255).astype(np.uint8), cv2.COLORMAP_INFERNO)[..., ::-1])]
    for L in layers:
        im = cv2.imread(str(out / L["file"]), cv2.IMREAD_UNCHANGED)
        im = cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGB)
        if im.shape[2] == 4:
            yy, xx = np.indices(im.shape[:2]); chk = (((yy // 24) + (xx // 24)) % 2 * 60 + 70).astype(np.uint8)[..., None].repeat(3, 2)
            a = im[..., 3:4] / 255.0
            im = (im[..., :3] * a + chk * (1 - a)).astype(np.uint8)
        tiles.append(sm(im))
    cols = 3
    rows = [np.hstack(tiles[i:i + cols] + [np.zeros_like(tiles[0])] * (cols - len(tiles[i:i + cols]))) for i in range(0, len(tiles), cols)]
    cv2.imwrite(str(out / "preview.jpg"), cv2.cvtColor(np.vstack(rows), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 85])


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    n = None
    if "--n" in sys.argv:
        n = int(sys.argv[sys.argv.index("--n") + 1]); a.remove(str(n))
    if len(a) != 2:
        sys.exit(__doc__)
    p = E / "projects" / a[0] / "public"
    names = sorted(x.stem for x in (p / "img").glob("*.jpg")) if a[1] == "all" else [a[1]]
    for nm in names:
        out = p / "layers" / nm
        if (out / "meta.json").exists() and "--force" not in sys.argv and a[1] == "all":
            print(f"{nm}: já tem camadas (use --force)"); continue
        m = process(p / "img" / f"{nm}.jpg", out, n, "--flat" in sys.argv)
        print(f"{nm}: {len(m['layers'])} camada(s) {[l['depth'] for l in m['layers']]} -> {out.relative_to(E)}/preview.jpg")


if __name__ == "__main__":
    main()
