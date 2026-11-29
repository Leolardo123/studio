#!/usr/bin/env python3
"""Novo documentário do motor doc-parallax.

Uso (cwd = studio/doc-parallax/):  python tools/new_project.py <slug> [--vertical] [--look mono-red|sepia|color|mono] [--accent "#d11a1f"] [--force]
Cria projects/<slug>/: project.json, script.txt, facts.md, scenes.json (esqueleto), public/{img,layers,fonts}, audio/, index.tsx (entrada Remotion própria).
"""
import json, re, shutil, sys
from pathlib import Path

E = Path(__file__).resolve().parents[1]
ENTRY = '''// Entrada Remotion deste documentário (motor doc-parallax). Gerada por tools/new_project.py; o timeline vem de tools/build.py.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Doc } from "../../kit/src/Doc";
import tl from "./timeline.json";

const T: any = tl;
const Root: React.FC = () => <Composition id="Doc" component={Doc as any} durationInFrames={Math.max(1, Math.round(T.duration * T.fps))} fps={T.fps} width={T.width} height={T.height} defaultProps={{ tl: T }} />;
registerRoot(Root);
'''
SCENES = {
    "_ajuda": "Veja skills/documentario-parallax/SKILL.md (contrato das cenas). words: [primeira, última] palavra do roteiro (índices de words.json).",
    "scenes": [],
}


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else default


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--") and x not in (opt("--look"), opt("--accent"))]
    if len(a) != 1 or not re.fullmatch(r"_?[a-z0-9][a-z0-9-]{0,60}", a[0]):
        sys.exit(__doc__)
    p = E / "projects" / a[0]
    if p.exists():
        if "--force" not in sys.argv:
            sys.exit(f"já existe: {p} (use --force para recriar)")
        shutil.rmtree(p)
    for d in ("public/img", "public/layers", "audio", "cand", "stills"):
        (p / d).mkdir(parents=True, exist_ok=True)
    shutil.copytree(E / "kit" / "fonts", p / "public" / "fonts", dirs_exist_ok=True)
    vert = "--vertical" in sys.argv
    (p / "project.json").write_text(json.dumps({"slug": a[0], "title": "", "format": "9:16" if vert else "16:9", "fps": 30,
                                                 "look": opt("--look", "mono-red"), "accent": opt("--accent", "#d11a1f"), "grain": 0.05, "lang": "pt"}, indent=1))
    (p / "script.txt").write_text("# roteiro da narração (linhas com # são notas)\n")
    (p / "facts.md").write_text("# Fatos com fonte\n\n- (fato) — fonte: (link/livro)\n")
    (p / "scenes.json").write_text(json.dumps(SCENES, ensure_ascii=False, indent=1))
    (p / "index.tsx").write_text(ENTRY)
    (p / "timeline.json").write_text(json.dumps({"slug": a[0], "fps": 30, "width": 1080 if vert else 1920, "height": 1920 if vert else 1080, "duration": 1,
                                                 "look": "mono-red", "accent": "#d11a1f", "grain": 0.05, "scenes": [{"id": "x", "t0": 0, "t1": 1, "kind": "card", "cam": {"move": "still", "amount": 1}, "text": [], "out": {"type": "cut", "dur": 0}}]}))
    print(f"ok: doc-parallax/projects/{a[0]}  ({'9:16' if vert else '16:9'})")


if __name__ == "__main__":
    main()
