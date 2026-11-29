#!/usr/bin/env python3
"""scenes.json + words.json → timeline.json (o que o renderer lê) + audio/cues.json (efeitos sonoros).

Uso (cwd = studio/doc-parallax/, .venv/bin/python):  python tools/build.py <slug> [--no-layers]
- tempos por ÍNDICE DE PALAVRA (words.json): a cena vai do início da palavra a até o início da cena seguinte;
  "t": [t0, t1] em segundos também vale (exemplo sem voz). Textos/marcas: "at": índice (ou "t": segundos).
- cenas parallax sem camadas: roda tools/layers.py sozinho (use --no-layers para pular).
- rect de push-in/pull-out é ajustado ao aspecto do quadro.
- confere: cenas cobrindo o tempo sem buraco, imagens existentes, transições com par, e todo texto na tela contra
  script.txt + facts.md (tools/check_text.py). Erros param; avisos só imprimem.
"""
import json, sys
from pathlib import Path

E = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(E / "tools"))
DUR = {"cut": 0, "push-in": 1.3, "pull-out": 1.5, "smoke": 1.1, "dark": 0.9, "flash": 0.5, "water": 1.3, "whip": 0.45, "spin": 0.6, "shatter": 1.2, "torn": 0.75, "film": 0.6}
SFX = {"push-in": ("whoosh_in", -0.6), "pull-out": ("whoosh_out", 0.0), "smoke": ("smoke", -0.4), "dark": ("low_boom", 0.0), "flash": ("flash", -0.05), "water": ("water", -0.3),
       "whip": ("whip", -0.12), "spin": ("whip", -0.2), "shatter": ("glass", -0.25), "torn": ("paper_tear", -0.2), "film": ("film_roll", -0.2)}
TEXT_SFX = {"keyword": "pop_hit", "stamp": "stamp", "date": "tick", "number": "tick", "chapter": "low_boom", "label": "click", "name": "click"}


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if len(a) != 1:
        sys.exit(__doc__)
    p = E / "projects" / a[0]
    pj = json.loads((p / "project.json").read_text())
    sj = json.loads((p / "scenes.json").read_text())
    S = sj["scenes"] if isinstance(sj, dict) else sj
    wf = p / "words.json"
    words = json.loads(wf.read_text()) if wf.exists() else []
    if isinstance(words, dict): words = words.get("words", [])
    errs, warns = [], []
    vert = pj.get("format") == "9:16"
    W, H = (1080, 1920) if vert else (1920, 1080)

    def wt(i, what):
        if not words:
            errs.append(f"{what}: índice de palavra {i} mas não há words.json (use \"t\" em segundos ou rode tools/voice.py)"); return 0.0
        i = max(0, min(int(i), len(words) - 1)); return float(words[i]["start"])

    end_audio = float(words[-1]["end"]) + 0.6 if words else 0.0
    out, cues = [], []
    starts = []
    for k, s in enumerate(S):
        if "t" in s: t0 = float(s["t"][0])
        elif "words" in s: t0 = 0.0 if k == 0 else wt(s["words"][0], s.get("id", k))
        else: errs.append(f"cena {s.get('id', k)}: falta \"words\" ou \"t\""); t0 = 0.0
        starts.append(t0)
    for k, s in enumerate(S):
        sid = s.get("id") or f"s{k + 1:02d}"
        t0 = starts[k]
        t1 = float(s["t"][1]) if "t" in s and len(s["t"]) > 1 and k == len(S) - 1 else (starts[k + 1] if k + 1 < len(S) else max(end_audio, t0 + 2.0))
        if t1 - t0 < 0.4: errs.append(f"cena {sid}: curta demais ({t1 - t0:.2f}s)")
        kind = s.get("kind", "parallax")
        img = s.get("img")
        if img and not (p / "public" / "img" / f"{img}.jpg").exists(): errs.append(f"cena {sid}: imagem public/img/{img}.jpg não existe (tools/archive.py get)")
        if kind in ("parallax", "document") and not img: errs.append(f"cena {sid}: kind {kind} precisa de \"img\"")
        bg = s.get("bg")
        if bg and bg.startswith("img:") and not (p / "public" / "img" / f"{bg[4:]}.jpg").exists(): errs.append(f"cena {sid}: fundo {bg} não existe")
        layers = None
        if kind == "parallax" and img:
            md = p / "public" / "layers" / img / "meta.json"
            if not md.exists() and "--no-layers" not in sys.argv and (p / "public" / "img" / f"{img}.jpg").exists():
                import layers as L
                L.process(p / "public" / "img" / f"{img}.jpg", p / "public" / "layers" / img, s.get("layers_n"), bool(s.get("flat")))
                print(f"camadas: {img}")
            if md.exists():
                m = json.loads(md.read_text())
                layers = {"files": [x["file"] for x in m["layers"]], "depths": [x["depth"] for x in m["layers"]], "w": m["w"], "h": m["h"], "focus": m.get("focus", [0.5, 0.45]), "thresholds": m.get("thresholds", [])}
        o = dict(s.get("out") or {"type": "cut"})
        o["type"] = o.get("type", "cut")
        if o["type"] not in DUR: errs.append(f"cena {sid}: transição desconhecida {o['type']}"); o["type"] = "cut"
        o["dur"] = float(o.get("dur", DUR[o["type"]]))
        if k == len(S) - 1: o["type"], o["dur"] = "cut", 0.0          # a última cena não tem par
        if o.get("rect"):
            x, y, w, h = o["rect"]; m_ = max(w, h); o["rect"] = [round(x + w / 2 - m_ / 2, 4), round(y + h / 2 - m_ / 2, 4), round(m_, 4), round(m_, 4)]
        if o["type"] == "push-in" and k + 1 < len(S) and o["dur"] > (t1 - t0) * 0.8: warns.append(f"cena {sid}: push-in de {o['dur']}s numa cena de {t1 - t0:.1f}s")
        texts = []
        for it in s.get("text", []):
            tt = float(it["t"]) if "t" in it else (wt(it["at"], f"texto '{it.get('text')}'") - 0.06 if "at" in it else t0 + 0.15)
            texts.append({k2: v for k2, v in it.items() if k2 not in ("at", "t", "until_at")} | {"t": round(max(t0, tt), 3), "_until_at": it.get("until_at")})
        texts.sort(key=lambda x: x["t"])
        # o texto vive até o fim da parte visível da cena: transições compostas mostram A até t1 + dur/2; no push-in some ao entrar na janela
        tend = t1 - o["dur"] * 0.5 if o["type"] == "push-in" else (t1 + o["dur"] * 0.45 if o["type"] not in ("cut", "pull-out") else t1 - 0.03)
        for j, it in enumerate(texts):
            ua = it.pop("_until_at")
            if "until" in it: it["until"] = float(it["until"])
            elif ua is not None: it["until"] = wt(ua, "until_at")
            else:
                nxt = next((x["t"] for x in texts[j + 1:] if (x.get("pos") or "center") == (it.get("pos") or "center")), None)
                it["until"] = round(min(nxt - 0.02 if nxt else tend, tend), 3)
            it["text"] = str(it["text"])
            if it.get("kind") in TEXT_SFX: cues.append({"t": it["t"], "name": TEXT_SFX[it["kind"]], "vol": 0.8})
        marks = [{"t": round(float(m["t"]) if "t" in m else wt(m["at"], "marca"), 3), "rect": m["rect"], "kind": m.get("kind", "highlight")} for m in s.get("marks", [])]
        for m in marks: cues.append({"t": m["t"], "name": "marker", "vol": 0.7})
        sc = {"id": sid, "t0": round(t0, 3), "t1": round(t1, 3), "kind": kind, "img": img, "layers": layers, "frame": s.get("frame"), "bg": bg, "pattern": s.get("pattern"),
              "cam": {"move": "drift", "amount": 1, **(s.get("cam") or {})}, "text": texts, "marks": marks, "out": o}
        out.append(sc)
        if o["type"] in SFX:
            n, off = SFX[o["type"]]; cues.append({"t": round(t1 + off, 3), "name": n, "vol": 1.0})
    for k in range(1, len(out)):
        po = out[k - 1]["out"]
        if po["type"] in ("pull-out",): out[k]["in"] = {"type": "pull-out", "dur": po["dur"], **({"rect": po["rect"]} if po.get("rect") else {})}
        if po["type"] == "push-in" and out[k]["kind"] == "chapter": warns.append(f"{out[k - 1]['id']}→{out[k]['id']}: push-in para capítulo costuma ficar estranho; prefira dark/flash")
    total = max(out[-1]["t1"] if out else 1, end_audio)
    if out: out[-1]["t1"] = round(total, 3)
    tl = {"slug": a[0], "fps": int(pj.get("fps", 30)), "width": W, "height": H, "duration": round(total, 3), "look": pj.get("look", "mono-red"),
          "accent": pj.get("accent", "#d11a1f"), "grain": float(pj.get("grain", 0.05)), "scenes": out}
    try:
        import check_text
        e2, w2 = check_text.check(p, out)
        errs += e2; warns += w2
    except FileNotFoundError:
        pass
    for w in warns: print("aviso:", w)
    if errs:
        for e in errs: print("ERRO:", e)
        sys.exit(1)
    (p / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=1))
    (p / "audio").mkdir(exist_ok=True)
    (p / "audio" / "cues.json").write_text(json.dumps(sorted(cues, key=lambda c: c["t"]), indent=1))
    n_tr = sum(1 for s in out if s["out"]["type"] != "cut")
    print(f"ok: {len(out)} cenas, {total:.1f}s ({len(out) / max(total, 1) * 60:.1f} cenas/min), {n_tr} transições, {len(cues)} sons -> projects/{a[0]}/timeline.json")


if __name__ == "__main__":
    main()
