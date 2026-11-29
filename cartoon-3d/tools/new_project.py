#!/usr/bin/env python3
"""Novo projeto do motor cartoon-3d (skill cartoon-3d-short): copia o template (kit/bridge) para projects/<slug>/src
e cria a entrada Remotion própria (projects/<slug>/index.tsx). Nada é registrado no src/Root.tsx do studio.

Uso (cwd = studio/):  python cartoon-3d/tools/new_project.py <slug> [--force]
"""
import re, shutil, sys
from pathlib import Path

E = Path(__file__).resolve().parents[1]
ENTRY = '''// Entrada Remotion própria deste projeto (motor cartoon-3d): só a composição BridgeShort deste vídeo.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./src/Bridge";

const Root: React.FC = () => <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
'''

def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if len(a) != 1 or not re.fullmatch(r"_?[a-z0-9][a-z0-9-]{0,60}", a[0]):
        sys.exit(__doc__)
    p = E / "projects" / a[0]
    if p.exists():
        if "--force" not in sys.argv: sys.exit(f"já existe: {p} (use --force para recriar)")
        shutil.rmtree(p)
    shutil.copytree(E / "kit" / "bridge", p / "src")
    (p / "index.tsx").write_text(ENTRY)
    print(f"ok: {p.relative_to(E.parent)}  (edite src/story.ts, src/build.ts, src/cast.ts)")

if __name__ == "__main__":
    main()
