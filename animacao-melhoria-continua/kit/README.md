# Motor animacao-melhoria-continua (kit)

Isolado: nada aqui lê studio/bible nem outro motor. Modelos, texturas, animações, efeitos, áudio e fotos de referência desta skill ficam só aqui (assets/ para arquivos).

## v2 (2026-11-25)
`export const KIT = 2` no story.js liga o boneco detalhado (`chars.js`), veículos (`vehicles.js`), cenários ricos (`places.js`), trânsito IDM e colisão (`physics.js`), câmera `camShots` com foco (`motion.js`) e partículas 2D (`sprites.js`). Verificação: `node animacao-melhoria-continua/kit/tools/lint.mjs <slug>` (o master.py roda sozinho). API em `skills/animacao-melhoria-continua/references/motor.md`. Backup do motor v1: `~/backup-animacao-melhoria-continua-kit-v1-2026-11-25/`.
