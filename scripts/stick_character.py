#!/usr/bin/env python3
"""Folha de poses de um personagem 2D do motor stick-slacker (Ateliê do app / campo "Personagem do canal").

Uso: python scripts/stick_character.py <id>
Lê library/models/<id>/character.js, monta um projeto temporário do motor, renderiza 6 poses/expressões e grava library/models/<id>/preview.png.
"""
import re, shutil, subprocess, sys
from common import ROOT

ENGINE = "stick-slacker"
STORY = """// folha de poses do personagem (gerada por scripts/stick_character.py)
import HERO from './character.js';
export const FPS = 30, TOTAL = 40, WORDS = [];
export const STYLE = { progress: false, vignette: 0.1 };
export const EXTRA = { rigs: HERO.rig ? { [HERO.type]: HERO.rig } : {} };
export const HUD = { captions: false };
const A = (x, y, anim, p, o = {}) => ({ type: HERO.type || 'bean', opts: { ...(HERO.opts || {}), ...(o.opts || {}) }, pos: [x, y, 0], anim, p, shadow: y === 0, ...o });
export const SHOTS = [{ id: 'S0', a: 0, b: 39, scene: 'warm', cam: { from: { pos: [0, 2.05, 9.6], look: [0, 2.05, 0], fov: 44 }, static: true },
  actors: [
    A(-1.4, 2.2, 'stand', { eyes: 'dot', mouth: 'smile' }), A(0, 2.2, 'panic', { eyes: 'shock', mouth: 'scream', brow: 0.4, sweat: true }), A(1.4, 2.2, 'think', { eyes: 'lids', mouth: 'flat', turn: -0.7 }),
    A(-1.4, 0, 'cheer', { eyes: 'happy', mouth: 'open' }), A(0, 0, 'point', { eyes: 'big', mouth: 'smirk', brow: 0.4, turn: 0.7 }), A(1.4, 0, 'run', { eyes: 'squint', mouth: 'grin', speed: 1, dir: 1 }),
  ] }];
"""


def main():
    if len(sys.argv) < 2 or not re.fullmatch(r"[\w.-]+", sys.argv[1]):
        sys.exit(__doc__)
    cid = sys.argv[1]; d = ROOT / "library" / "models" / cid; slug = "char-preview-" + re.sub(r"[^a-z0-9-]", "-", cid.lower())
    if not (d / "character.js").exists():
        sys.exit(f"Sem {d / 'character.js'}")
    proj = ROOT / ENGINE / slug; out = ROOT / "out" / slug
    try:
        r = subprocess.run([sys.executable, "scripts/engine_new.py", ENGINE, slug, "--demo", "--force", "--character", cid], cwd=ROOT, capture_output=True, text=True)
        if r.returncode:
            sys.exit(r.stdout + r.stderr)
        (proj / "web" / "story.js").write_text(STORY)
        r = subprocess.run(["node", "scripts/engine_render.mjs", ENGINE, slug, "list", "24", "--out", str(out)], cwd=ROOT, capture_output=True, text=True)
        jpg = out / "f00024.jpg"
        if r.returncode or "ERR" in r.stdout or "Erro" in r.stderr or not jpg.exists():
            sys.exit("Falha ao renderizar a folha de poses (erro no character.js?):\n" + (r.stdout + r.stderr)[-1500:])
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(jpg), "-vf", "crop=1080:1240:0:330,scale=810:-2", str(d / "preview.png")], capture_output=True, text=True)
        if r.returncode:
            sys.exit(r.stderr)
        print("folha de poses:", d / "preview.png")
    finally:
        shutil.rmtree(proj, ignore_errors=True); shutil.rmtree(out, ignore_errors=True)


if __name__ == "__main__":
    main()
