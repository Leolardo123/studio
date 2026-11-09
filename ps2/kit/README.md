# Motor ps2 (kit)

Motor próprio da skill `low-poly-ps1-estilo` (PS2/Sims: modelos simples + textura fotográfica procedural + filtro bilinear borrado + efeitos de edição Sims). Isolado de `lowpoly`, `cartoon` e `retro`: nada aqui lê `studio/bible/`.

- `engine/` (copiado para `ps2/<slug>/web/`): `main.js` (render a 1/pixelScale, câmera, legendas), `models.js` (gato, humano, props, cenários, poses), `tex.js` (texturas procedurais), `fx.js` (efeitos Sims), `index.html`.
- `example/demo/story.js`: exemplo mínimo. `template/audio.py`: música + SFX sintéticos.
- `vendor/three.module.js`: cópia própria do three.js.
- Scripts: `scripts/ps2_new.py` (cria o projeto), `scripts/ps2_render.mjs` (quadros/stills), `master.py` (ramo `engine: "ps2"`).
- Contrato do `story.js`: `skills/low-poly-ps1-estilo/references/receita-pipeline.md`.
- Testar o motor sem voz: `python scripts/ps2_new.py _demo --demo` e `node scripts/ps2_render.mjs _demo list "10,90" --out /tmp/x`.
