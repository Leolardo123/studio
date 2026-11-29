# engine-starter

Ponto de partida NEUTRO (só contrato + primitivas) para um motor novo. `python scripts/engine_new.py <engine> --init` copia isto para `studio/<engine>/kit/`; a skill então REESCREVE `models.js`, `tex.js`, `fx.js`, `main.js` e `template/audio.py` com o estilo do vídeo analisado. Nada daqui carrega modelos, texturas ou bible de outra skill.
