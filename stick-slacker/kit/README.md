# Motor stick-slacker v3 (kit)

Isolado: nada aqui lê studio/bible nem outro motor. API e regras: `skills/stick-slacker-estilo/` (SKILL.md e references/motor.md).

| Arquivo | Conteúdo |
|---|---|
| `engine/rig.js` | personagens 2D vetoriais (`bean`, `lizard`), poses/ciclos por IK, rosto, objetos na mão |
| `engine/anim.js` | constantes de movimento, curvas, ruído determinístico |
| `engine/models.js`, `tex.js` | cenários e objetos 3D, texturas procedurais |
| `engine/fx.js` | pós-processo (brilho, vinheta, flash, whip, linhas de velocidade) e VFX 2D |
| `engine/hud.js` | legenda, título, caixa, rótulo, contador, número, cartão, carimbo, progresso |
| `engine/main.js` | loop: fundo 3D → personagens → primeiro plano → paint → pós → VFX → HUD |
| `assets/fonts/` | Archivo Black (OFL) para HUD e legenda |
| `example/demo`, `example/full` | demo de 240 q; folha de verificação (todos os cenários, poses, VFX, HUD) |
| `template/audio.py` | cama + SFX por listas de tempo |

Regra de ouro: todo quadro é função pura de `f` (o render pede quadros fora de ordem). Mapas de sombra do three.js ficam desligados (quebram no ANGLE/Vulkan).

v3 (2026-11-16): câmera (keys/orbit/dolly/follow/zoom), transições de saída/entrada e de dois planos, borrão de movimento só em quadro rápido, `deform` (apertar/esticar), ação sobreposta, rastro, hitstop. Folha de verificação: `example/full/story.js` (os planos a partir do quadro 540 cobrem o v3). Backup do v2: `../kit-v2-backup-2026-11-16/`.
