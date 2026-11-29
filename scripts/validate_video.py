#!/usr/bin/env python3
"""VALIDADOR GLOBAL, quadro a quadro, do vídeo final (vale para TODAS as skills e motores).

Uso (a partir de studio/):
  .venv/bin/python scripts/validate_video.py <slug> [--video out/<slug>/<slug>-final.mp4] [--every 0.5] [--strips] [--no-sheets] [--scene <id>]

--scene <id>: mede o vídeo todo, mas só guarda ocorrências, folhas e tira DESSA cena, em out/<slug>/validacao/cena-<id>/ (revisão de uma cena só, mais barata).

Lê TODOS os quadros do MP4 (o que o espectador vê) e mede, quadro a quadro:
  - corte: troca brusca da imagem inteira. Corte fora da fronteira de cena (scenes.json) = "salto" (teleporte, câmera pulando);
  - pisca: um quadro (ou dois) diferente dos vizinhos que voltam iguais (objeto/peça sumindo e voltando, flash de glitch),
    na imagem toda ou numa região (grade 6×10);
  - tranco: movimento de câmera/imagem que muda de velocidade de repente dentro da cena (deslocamento global por correlação de fase);
  - tremor: deslocamento global oscilando quadro a quadro (câmera tremendo sem motivo);
  - congelado: imagem parada por mais de 1,2 s dentro de cena narrada (pose congelada, render travado);
  - preto/vazio: quadro escuro ou liso (render falhou, transição presa);
  - corte relâmpago: cena com menos de 6 quadros.
Saída em out/<slug>/validacao/:
  report.json, report.md (tabela de ocorrências), ev_NN.jpg (tira com os quadros vizinhos de cada ocorrência, quadro a quadro),
  sheet_NN.jpg (folhas de contato a cada --every s com cena/quadro/tempo/palavra) e, com --strips, strip_<cena>.jpg
  (a cena inteira, um quadro a cada 3, para ver o movimento).
O AGENTE VALIDADOR (references/validador.md) abre TODAS as imagens e julga direção, física, composição e continuidade.
Código de saída: 0 sempre (o veredito é do agente); o resumo vai para a última linha.
"""
import json, shutil, subprocess, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H = 90, 160          # análise (9:16); paisagem é detectada e invertida
GX, GY = 6, 10          # grade das regiões


def arg(k, d=None):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv and sys.argv.index(k) + 1 < len(sys.argv) else d


def probe(video):
    j = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate,nb_frames", "-of", "json", str(video)]))["streams"][0]
    n, d = j["r_frame_rate"].split("/")
    return int(j["width"]), int(j["height"]), float(n) / float(d)


def frames_of(video, w, h):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    sz = w * h * 3
    while True:
        b = p.stdout.read(sz)
        if len(b) < sz:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.wait()


def shift(a, b):
    """deslocamento global (dx, dy) em px de análise entre dois quadros (correlação de fase)."""
    A, B = np.fft.fft2(a), np.fft.fft2(b)
    R = A * np.conj(B); R /= np.abs(R) + 1e-6
    r = np.fft.ifft2(R).real
    y, x = np.unravel_index(np.argmax(r), r.shape)
    if y > r.shape[0] // 2: y -= r.shape[0]
    if x > r.shape[1] // 2: x -= r.shape[1]
    return float(x), float(y), float(r.max())


def load_meta(slug):
    ep = ROOT / "episodes" / slug
    scenes, words = [], []
    try:
        scenes = [(s["id"], s["a"], s["b"], s.get("line", "")) for s in json.loads((ep / "scenes.json").read_text())["scenes"]]
    except Exception:
        pass
    try:
        words = [(w["w"], w["start"], w["end"]) for w in json.loads((ep / "words.json").read_text())["words"]]
    except Exception:
        pass
    return scenes, words


def main():
    if len(sys.argv) < 2 or sys.argv[1].startswith("--"):
        sys.exit(__doc__)
    slug = sys.argv[1]
    video = ROOT / (arg("--video") or f"out/{slug}/{slug}-final.mp4")
    if not video.exists():
        sys.exit(f"Sem vídeo: {video}")
    vw, vh, fps = probe(video)
    aw, ah = (W, H) if vh >= vw else (H, W)
    scenes, words = load_meta(slug)
    only = arg("--scene")
    if only:
        sc = next((s for s in scenes if s[0] == only), None)
        if not sc:
            sys.exit(f"Cena '{only}' não está em episodes/{slug}/scenes.json")
    out = ROOT / "out" / slug / "validacao" / (f"cena-{only}" if only else ""); shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    imgrel = str(out.relative_to(ROOT))

    # ---------- passada única por todos os quadros ----------
    gray, lum, std, hist = [], [], [], []
    for fr in frames_of(video, aw, ah):
        g = fr.astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
        gray.append(g); lum.append(float(g.mean())); std.append(float(g.std()))
        q = (fr // 64).reshape(-1, 3).astype(np.int32); hist.append(np.bincount(q[:, 0] * 16 + q[:, 1] * 4 + q[:, 2], minlength=64) / q.shape[0])
    N = len(gray)
    if N < 3:
        sys.exit("vídeo curto demais")
    G = np.stack(gray)                                    # N×h×w
    gy, gx = (GY, GX) if ah > aw else (GX, GY)
    by, bx = ah // gy, aw // gx
    Rg = G[:, :by * gy, :bx * gx].reshape(N, gy, by, gx, bx).mean(axis=(2, 4))   # médias por região
    d1 = np.r_[0, np.abs(np.diff(G, axis=0)).mean(axis=(1, 2))]                  # quadro × anterior
    d2 = np.r_[0, np.abs(G[2:] - G[:-2]).mean(axis=(1, 2)), 0]                   # anterior × seguinte (centrado no quadro)
    rd1 = np.r_[np.zeros((1, gy, gx)), np.abs(np.diff(Rg, axis=0))]
    sh = [(0.0, 0.0, 1.0)] + [shift(G[i - 1], G[i]) for i in range(1, N)]
    sx, sy, conf = (np.array(v) for v in zip(*sh))

    scene_at = lambda f: next((s for s in scenes if s[1] <= f <= s[2]), None)
    bounds = {s[1] for s in scenes}
    word_at = lambda t: next((w for w, a, b in words if a - 0.05 <= t <= b + 0.1), "")
    narrated = lambda f: any(a - 0.2 <= f / fps <= b + 0.4 for _, a, b in words) if words else True
    near_bound = lambda f, k=2: any(abs(f - b) <= k for b in bounds)
    ev = []
    def add(kind, f0, f1, sev, msg):
        s = scene_at(f0)
        ev.append({"tipo": kind, "q0": int(f0), "q1": int(f1), "t": round(f0 / fps, 2), "cena": s[0] if s else "?", "gravidade": sev, "detalhe": msg})

    if only:      # revisão de uma cena: guarda só o que cai nela
        _add = add
        def add(kind, f0, f1, sev, msg):
            if sc[1] <= f0 <= sc[2]:
                _add(kind, f0, f1, sev, msg)

    # cortes detectados
    med = float(np.median(d1[1:])) + 1e-3
    HI = np.stack(hist); hd = np.r_[0, 0.5 * np.abs(np.diff(HI, axis=0)).sum(axis=1)]      # troca de paleta (0..1)
    def comp(i):   # diferença depois de compensar o deslocamento global (panorâmica rápida não é corte)
        return float(np.abs(np.roll(G[i - 1], (int(round(-sy[i])), int(round(-sx[i]))), axis=(0, 1)) - G[i])[6:-6, 6:-6].mean())
    cut = [i for i in range(1, N) if d1[i] > max(22.0, 6 * med) and hd[i] > 0.25 and comp(i) > 0.6 * d1[i]]
    runs = []                                    # cortes em quadros seguidos = UMA mudança contínua (transição de chicote/borrão ou objeto rápido)
    for i in cut:
        if runs and i == runs[-1][1] + 1: runs[-1][1] = i
        else: runs.append([i, i])
    for a, b in runs:
        if scenes and not near_bound(a) and not near_bound(b):
            if b > a:
                add("salto", a - 1, b, "bloqueia", f"{b - a + 1} quadros seguidos trocando a imagem inteira dentro da cena: objeto rápido demais (cruza a tela em 1–2 q), câmera pulando ou transição não planejada")
            else:
                add("salto", a - 1, a, "bloqueia", f"corte dentro da cena (dif {d1[a]:.0f}): teleporte, câmera pulando ou objeto trocado")
    # cortes relâmpago: trecho curto entre dois cortes SECOS (uma sequência de cortes seguidos conta como uma transição só)
    edges = sorted({0, N} | bounds | {a for a, b in runs if a == b} | {b + 1 for a, b in runs if b > a})
    trans = [(a, b) for a, b in runs if b > a]
    for a, b in zip(edges, edges[1:]):
        if 0 < b - a < 6 and a > 0 and not any(x - 1 <= a <= y + 1 for x, y in trans):
            add("corte-relampago", a, b - 1, "menor", f"trecho de {b - a} quadros entre cortes")
    # piscas: o quadro difere dos dois vizinhos, que são parecidos entre si
    for i in range(1, N - 1):
        if near_bound(i, 1) or near_bound(i + 1, 1) or any(abs(i - c) <= 3 for c in cut):   # perto de corte/transição: é a transição, não pisca
            continue
        a, c = d1[i], d1[i + 1]
        calm = lambda x: x < 0.4 * min(a, c)      # antes e depois do pisca a imagem está calma (não é objeto rápido passando)
        if min(a, c) > max(8.0, 4 * med) and d2[i] < 0.45 * min(a, c) and calm(d1[i - 1]) and (i + 2 >= N or calm(d1[i + 2])):
            add("pisca", i, i, "bloqueia", f"1 quadro diferente dos vizinhos (dif {min(a, c):.0f} × {d2[i]:.0f}): glitch/peça sumindo")
            continue
        # regional: alguma região pisca mesmo com a imagem toda estável
        if i + 1 < N:
            ra, rc = rd1[i], rd1[i + 1]; rv = np.abs(Rg[i + 1] - Rg[i - 1])
            mn = np.minimum(ra, rc); pre = rd1[i - 1]; post = rd1[i + 2] if i + 2 < N else np.zeros_like(ra)
            m = (mn > 30) & (rv < 0.25 * mn) & (pre < 0.3 * mn) & (post < 0.3 * mn)
            # peça sumindo/voltando ocupa uma área coerente (≥ 2 regiões) com o resto da imagem estável; partícula solta ou início de transição não conta
            if m.sum() >= 2 and max(d1[i], d1[i + 1]) < 14 and (not ev or ev[-1]["q0"] < i - 2):
                yy, xx = np.argwhere(m)[0]
                add("pisca-regiao", i, i, "bloqueia", f"região ({'esq' if xx < gx / 3 else 'dir' if xx >= 2 * gx / 3 else 'centro'}, {'alto' if yy < gy / 3 else 'baixo' if yy >= 2 * gy / 3 else 'meio'}) pisca 1 quadro")
    # piscas de 2 quadros (some e volta)
    for i in range(1, N - 2):
        if near_bound(i, 2) or near_bound(i + 2, 2):
            continue
        a, c = d1[i], d1[i + 2]; back = float(np.abs(G[i + 2] - G[i - 1]).mean())
        if min(a, c) > max(10.0, 5 * med) and back < 0.4 * min(a, c) and d1[i + 1] < 0.5 * min(a, c):
            add("pisca", i, i + 1, "bloqueia", f"2 quadros diferentes dos vizinhos (dif {min(a, c):.0f}): glitch")
    # tranco: aceleração da câmera (2ª diferença do deslocamento) muito acima do normal, fora de corte
    v = np.hypot(sx, sy); acc = np.abs(np.r_[0, np.diff(v)])
    good = conf > 0.08
    base = float(np.median(acc[good])) + 0.05
    last = -99
    for i in range(2, N):
        if i in cut or i - 1 in cut or near_bound(i, 2) or not good[i] or not good[i - 1]:
            continue
        if acc[i] > max(3.0, 10 * base) and i - last > 6:
            add("tranco", i - 1, i, "menor", f"câmera/imagem muda de velocidade de repente ({v[i - 1]:.1f}→{v[i]:.1f} px)")
            last = i
    # tremor: oscilação do deslocamento (troca de sinal) mantida por ≥ 0,5 s
    win = max(8, int(fps * 0.5))
    for s in (scenes or [("?", 0, N - 1, "")]):
        a, b = s[1] + 2, min(N - 1, s[2] - 2)
        last = -99
        for i in range(a, b - win):
            seg = slice(i, i + win)
            for comp in (sx[seg], sy[seg]):
                flips = np.sum(np.sign(comp[1:]) * np.sign(comp[:-1]) < 0)
                if flips >= win * 0.6 and np.mean(np.abs(comp)) >= 0.6 and i - last > win:
                    add("tremor", i, i + win, "menor", f"câmera oscilando ({flips} trocas de sentido em {win} q)"); last = i
    # congelado: imagem parada > 1,2 s com narração
    run0 = None
    for i in range(1, N + 1):
        still = i < N and d1[i] < 0.12
        if still and run0 is None:
            run0 = i
        if not still and run0 is not None:
            if (i - run0) / fps > 1.2 and narrated(run0):
                add("congelado", run0, i - 1, "menor", f"imagem parada {(i - run0) / fps:.1f} s com narração (pose congelada?)")
            run0 = None
    # preto / vazio
    run0 = None
    for i in range(N + 1):
        bad = i < N and (lum[i] < 10 or std[i] < 3)
        if bad and run0 is None:
            run0 = i
        if not bad and run0 is not None:
            if i - run0 >= 2 or (run0 > 0 and not near_bound(run0, 3)):
                add("preto", run0, i - 1, "bloqueia" if i - run0 >= 3 else "menor", f"{i - run0} quadro(s) preto(s)/vazio(s)")
            run0 = None
    ev.sort(key=lambda e: e["q0"])
    # efeitos intencionais do motor (kit/tools/intent.mjs): estilo não é glitch
    intent = []
    try:
        eng = json.loads((ROOT / "episodes" / slug / "episode.json").read_text()).get("engine")
        ij = ROOT / str(eng) / "kit" / "tools" / "intent.mjs"
        if eng and ij.exists():
            intent = json.loads(subprocess.run(["node", str(ij), slug], cwd=ROOT, capture_output=True, text=True, timeout=120).stdout or "[]")
    except Exception as e:
        print("aviso: intent.mjs falhou:", e)
    for e in ev:
        why = [x["motivo"] for x in intent if x["q0"] <= e["q1"] and e["q0"] <= x["q1"]]
        if why and e["tipo"] in ("salto", "pisca", "pisca-regiao", "corte-relampago", "tranco", "preto"):
            e["gravidade"] = "intencional"; e["detalhe"] += " — coincide com: " + ", ".join(sorted(set(why)))

    # ---------- imagens ----------
    try:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", 18); small = ImageFont.truetype("DejaVuSans-Bold.ttf", 13)
    except OSError:
        font = small = ImageFont.load_default()
    portrait = vh >= vw
    want = {}                                   # quadro -> maior largura pedida; uma 2ª passada decodifica só esses
    def need(fs, w):
        for f in fs: want[f] = max(want.get(f, 0), w)
    cache = {}
    def decode():
        bw = max(want.values()); bh = int(bw * (16 / 9 if portrait else 9 / 16))
        for i, fr in enumerate(frames_of(video, bw, bh)):
            if i in want: cache[i] = Image.fromarray(fr.copy())
    def grab(fs, w):
        h = int(w * (16 / 9 if portrait else 9 / 16))
        return [cache[f].resize((w, h), Image.LANCZOS) for f in fs]
    def tile(ims, labels, cols, path, title=None):
        tw, th = ims[0].size; top = 26 if title else 0
        rows = (len(ims) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * tw, top + rows * (th + 22)), (20, 20, 26)); dr = ImageDraw.Draw(sheet)
        if title: dr.text((6, 4), title, fill=(255, 120, 120), font=font)
        for j, (im, lb) in enumerate(zip(ims, labels)):
            x, y = (j % cols) * tw, top + (j // cols) * (th + 22)
            sheet.paste(im, (x, y + 22)); dr.text((x + 4, y + 3), lb, fill=(255, 230, 120), font=small); dr.rectangle([x, y + 22, x + tw - 1, y + 21 + th], outline=(70, 70, 80))
        sheet.save(path, quality=85)
    lab = lambda f: f"{(scene_at(f) or ['?'])[0]} q{f} {f / fps:.2f}s"
    img_ev = ([e for e in ev if e["gravidade"] != "intencional"] + [e for e in ev if e["gravidade"] == "intencional"])[:60]
    evf = [[f for f in range(e["q0"] - 3, e["q1"] + 4) if 0 <= f < N] for e in img_ev]
    for fs in evf: need(fs, 200)
    sheet_fs = []
    if "--no-sheets" not in sys.argv:
        step = max(1, round(float(arg("--every", "0.5")) * fps))
        sheet_fs = sorted(set(list(range(0, N, step)) + [s[2] for s in scenes if s[2] < N]))
        if only:
            sheet_fs = [f for f in sorted(set(list(range(sc[1], sc[2] + 1, max(1, step // 2))) + [sc[2]])) if f < N]
        need(sheet_fs, 300 if portrait else 400)
    strip_fs = [(s, list(range(s[1], min(s[2], N - 1) + 1, 3))) for s in scenes if not only or s[0] == only] if "--strips" in sys.argv or only else []
    for _, fs in strip_fs: need(fs, 120 if portrait else 200)
    if want: decode()
    for k, (e, fs) in enumerate(zip(img_ev, evf)):
        tile(grab(fs, 200), [lab(f) + (" ◀" if e["q0"] <= f <= e["q1"] else "") for f in fs], len(fs), out / f"ev_{k + 1:02d}.jpg", f"{e['tipo']} · {e['cena']} · {e['detalhe']}")
        e["imagem"] = f"{imgrel}/ev_{k + 1:02d}.jpg"
    sheets = []
    for i in range(0, len(sheet_fs), 12):
        chunk = sheet_fs[i:i + 12]; p = out / f"sheet_{i // 12 + 1:02d}.jpg"
        tile(grab(chunk, 300 if portrait else 400), [f"{lab(f)} «{word_at(f / fps)}»" for f in chunk], 4, p); sheets.append(str(p.relative_to(ROOT)))
    strips = []
    for s, fs in strip_fs:
        if not fs: continue
        p = out / f"strip_{s[0]}.jpg"; tile(grab(fs, 120 if portrait else 200), [f"q{f}" for f in fs], 10, p, f"{s[0]} {s[1]}–{s[2]} «{s[3][:60]}»"); strips.append(str(p.relative_to(ROOT)))

    blk = sum(e["gravidade"] == "bloqueia" for e in ev)
    rep = {"slug": slug, "video": str(video.relative_to(ROOT)) if video.is_relative_to(ROOT) else str(video), "quadros": N, "fps": fps,
           "cenas": len(scenes), "cortes_detectados": len(cut), "ocorrencias": ev, "bloqueia": blk, "folhas": sheets, "tiras": strips}
    (out / "report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False))
    md = [f"# Validação automática quadro a quadro — {slug}", "", f"{N} quadros a {fps:g} q/s, {len(scenes)} cenas, {len(cut)} cortes detectados. "
          f"Ocorrências: {len(ev)} ({blk} bloqueiam, {sum(e['gravidade'] == 'intencional' for e in ev)} intencionais do estilo).", "", "| Tipo | Cena | Quadros | Tempo | Gravidade | Detalhe | Tira |", "|---|---|---|---|---|---|---|"]
    md += [f"| {e['tipo']} | {e['cena']} | {e['q0']}–{e['q1']} | {e['t']} s | {e['gravidade']} | {e['detalhe']} | {e.get('imagem', '')} |" for e in ev]
    md += ["", "O veredito final é do agente validador (references/validador.md): abra as tiras ev_*.jpg para confirmar cada ocorrência (pode ser intencional: explosão, flash, corte de montagem) e as folhas sheet_*.jpg para direção, física e composição."]
    (out / "report.md").write_text("\n".join(md) + "\n")
    print(f"validação quadro a quadro{' da cena ' + only if only else ''}: {N} quadros, {len(ev)} ocorrências ({blk} bloqueiam) -> {imgrel}/report.md")


if __name__ == "__main__":
    main()
