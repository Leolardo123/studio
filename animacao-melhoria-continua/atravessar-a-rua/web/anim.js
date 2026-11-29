// CONSTANTES DE MOVIMENTO do motor animacao-melhoria-continua (30 fps). Cada valor vem de uma pilha medida em
// skills/animacao-melhoria-continua/references/motion.md (nome da pilha entre parênteses). Não use números soltos fora daqui.
export const FPS = 30;
export const M = {
  // legenda (r1, l6, f5): 1 palavra (às vezes artigo + nome), troca SECA na palavra falada, y = 0,69, termo-chave em amarelo
  CAPTION_Y: 0.69, CAPTION_SWAP_FRAMES: 0, CAPTION_MAX_WORDS: 1,
  // pop com mola de pílulas, rótulos 3D, balões e termômetro (l1, p5, j2, l4, r2, l2): escala 0,6 → 1,12 (q 3) → 1,0 (q 6); opacidade 0,6 → 1 em 3 q
  POP_KEYS: [[0, 0.6], [3, 1.12], [6, 1.0]], POP_ALPHA_FRAMES: 3,
  // saída de pílula (p4, p5): encolhe 1 → 0 em 3 q (2× mais rápida que a entrada)
  EXIT_FRAMES: 3,
  // pisca de destaque na peça nomeada (f3): amarelo ligado 6 q / desligado 3 q, 2 ciclos
  BLINK_ON: 6, BLINK_OFF: 3, BLINK_CYCLES: 2,
  // montagem escalonada (r3 painéis, r5 setas de sol, j6 marcas 1x/2x/3x): 3–12 q entre peças
  STAGGER_FRAMES: 6, STAGGER_SLOW_FRAMES: 12,
  // rebobinar (r4, j2/Rjx 18 s): ícone ◀◀ + linhas horizontais brancas por ≤ 6 q e volta ao estado anterior
  REWIND_FRAMES: 6,
  // dissolve entre planos (l2): fantasma dos dois planos por ~12 q; dissolve borrado (p4): ~6 q
  FADE_FRAMES: 12, BLUR_DISSOLVE_FRAMES: 6,
  // voo rápido de câmera entre áreas (r2): 9 q com borrão de movimento, ease-in-out
  WHIP_FLY_FRAMES: 9,
  // tela dividida (r6): dois painéis empilhados; fecha com o painel de cima subindo em 6 q
  SPLIT_CLOSE_FRAMES: 6,
  // contagem contínua (l2 40→1824 em 54 q; l3 20→2000 em 65 q): ease-in-out senoidal
  COUNT_FRAMES: 60,
  // barra que enche (p6): 0 → 100% em 18 q, ease-in; o texto interno aparece ao encher
  BAR_FILL_FRAMES: 18,
  // limiar discreto (l3 cubos derretem, r4 cor do 0 °C): troca com dissolve curto
  THRESHOLD_XFADE_FRAMES: 5,
  // setas indicadoras (p3, p5): vaivém de 8 px (a 360) → 24 px (a 1080), período 12 q
  ARROW_BOB_PX: 24, ARROW_BOB_PERIOD: 12,
  // destaque de área (p3): preenchimento amarelo some em 6 q, contorno fica
  FILL_FADE_FRAMES: 6,
  // pose de personagem (j4): troca de pose em ~9 q, ease-out
  POSE_FRAMES: 9,
  // tremida de impacto (explosão, quase-atropelamento): troca de sinal a cada quadro e decai em 7 q; flash branco de 8 q
  SHAKE_FRAMES: 7, FLASH_FRAMES: 8,
};
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = { linear: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t, inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t) };
// escala de pop pelo quadro df desde a entrada (interpolação entre as chaves medidas, ease-out entre chaves)
export function popScale(df) { const K = M.POP_KEYS; if (df <= 0) return K[0][1]; for (let i = 0; i < K.length - 1; i++) { const [f0, v0] = K[i], [f1, v1] = K[i + 1]; if (df <= f1) return v0 + (v1 - v0) * ease.out((df - f0) / (f1 - f0)); } return K[K.length - 1][1]; }
export const popAlpha = (df) => clamp(0.6 + 0.4 * df / M.POP_ALPHA_FRAMES);
export const exitScale = (dfToEnd) => clamp(dfToEnd / M.EXIT_FRAMES);   // dfToEnd = b - f
export const blinkOn = (df) => { const p = M.BLINK_ON + M.BLINK_OFF; return df >= 0 && df < p * M.BLINK_CYCLES && (df % p) < M.BLINK_ON; };
