#!/usr/bin/env python3
"""Folhas de revisão para o AGENTE VALIDADOR do motor animacao-melhoria-continua.

Uso (a partir de studio/):  .venv/bin/python animacao-melhoria-continua/kit/tools/review.py <slug> [--every 0.5] [--only S1,S2] [--video out/<slug>/<slug>-final.mp4]
Sem --video renderiza os quadros pelo motor (engine_render.mjs); com --video tira os quadros do MP4 pronto (o que o espectador vê).
Saída: out/<slug>/review/sheet_NN.jpg (4×3 miniaturas 360×640 com shot, quadro, tempo e a palavra falada) + index.json.
O validador abre cada folha com a ferramenta de leitura de imagem e segue references/validador.md da skill.
"""
import json, re, shutil, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ENGINE_DIR = HERE.parent.parent
STUDIO = ENGINE_DIR.parent


def arg(k, d=None):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv and sys.argv.index(k) + 1 < len(sys.argv) else d


def main():
    if len(sys.argv) < 2 or sys.argv[1].startswith("--"):
        sys.exit(__doc__)
    slug = sys.argv[1]
    every = float(arg("--every", "0.5")); only = set(arg("--only", "").split(",")) - {""}; video = arg("--video")
    web = ENGINE_DIR / slug / "web"
    story = (web / "story.js").read_text()
    fps = int(re.search(r"FPS\s*=\s*(\d+)", story).group(1)) if re.search(r"FPS\s*=\s*(\d+)", story) else 30
    # shots e palavras: lidos pelo node (o story é JS)
    js = "const s = await import(process.argv[1]); console.log(JSON.stringify({ total: s.TOTAL, shots: s.SHOTS.map((x) => ({ id: x.id, a: x.a, b: x.b })), words: (s.WORDS || []).map((w) => [w.w, w.s, w.e]) }));"
    meta = json.loads(subprocess.run(["node", "--input-type=module", "-e", js, (web / "story.js").as_uri()], capture_output=True, text=True, check=True).stdout)
    step = max(1, round(every * fps))
    frames = []
    for sh in meta["shots"]:
        if only and sh["id"] not in only:
            continue
        fs = list(range(sh["a"], sh["b"] + 1, step))
        if fs[-1] != sh["b"]:
            fs.append(sh["b"])
        frames += [(f, sh["id"]) for f in fs]
    out = STUDIO / "out" / slug / "review"; shutil.rmtree(out, ignore_errors=True); raw = out / "raw"; raw.mkdir(parents=True)
    if video:
        for f, _ in frames:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{f / fps:.3f}", "-i", str(STUDIO / video), "-frames:v", "1", "-vf", "scale=360:640", str(raw / f"f{f:05d}.jpg")], check=True)
    else:
        subprocess.run(["node", "scripts/engine_render.mjs", ENGINE_DIR.name, slug, "list", ",".join(str(f) for f, _ in frames), "--out", str(raw), "--q", "0.8"], cwd=STUDIO, check=True, stdout=subprocess.DEVNULL)
    word_at = lambda t: next((w for w, a, b in meta["words"] if a - 0.05 <= t <= b + 0.1), "")
    try:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", 20)
    except OSError:
        font = ImageFont.load_default()
    cols, rows, tw, th = 4, 3, 360, 640
    sheets = []
    for i in range(0, len(frames), cols * rows):
        sheet = Image.new("RGB", (cols * tw, rows * (th + 30)), (20, 20, 26)); d = ImageDraw.Draw(sheet)
        for j, (f, sid) in enumerate(frames[i:i + cols * rows]):
            im = Image.open(raw / f"f{f:05d}.jpg").convert("RGB").resize((tw, th)); x, y = (j % cols) * tw, (j // cols) * (th + 30)
            sheet.paste(im, (x, y + 30)); d.text((x + 6, y + 4), f"{sid} q{f} {f / fps:.1f}s «{word_at(f / fps)}»", fill=(255, 230, 120), font=font)
            d.rectangle([x, y + 30, x + tw - 1, y + 30 + th - 1], outline=(70, 70, 80))
        p = out / f"sheet_{i // (cols * rows) + 1:02d}.jpg"; sheet.save(p, quality=85); sheets.append({"file": str(p.relative_to(STUDIO)), "frames": [f for f, _ in frames[i:i + cols * rows]]})
    (out / "index.json").write_text(json.dumps({"slug": slug, "every": every, "fps": fps, "source": video or "motor", "sheets": sheets}, indent=1, ensure_ascii=False))
    shutil.rmtree(raw, ignore_errors=True)
    print(f"{len(sheets)} folhas em out/{slug}/review/ ({len(frames)} quadros)")


if __name__ == "__main__":
    main()
