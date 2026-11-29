// CONSTANTES DE MOVIMENTO do motor stick-slacker — cada número vem de uma pilha medida (skills/stick-slacker-estilo/references/motion.md).
// Quadros a 30 fps. Use estes valores; não "chute" outros.
export const FPS = 30;
export const M = {
  CUT_FRAMES: 0,                 // cortes secos (todas as 30 pilhas): sem dissolve
  FLASH_FRAMES: 2,               // u2: 1 amostra (k=3 → ≤3 q) de quadro branco no corte da explosão; usar 2 q
  WHIP_FRAMES: 1,                // g4: 1º quadro após o corte com borrão de movimento (blur direcional)
  POP_IN_FRAMES: 3,              // k3/t3: 1º quadro visível em escala 1,35 (rótulo) ou 1,09 (caixa) → 1,0 em ≤3 q, sem passar abaixo de 1
  POP_LABEL_FROM: 1.35, POP_BOX_FROM: 1.09,
  EXIT_FADE_FRAMES: 6,           // m2: caixa cai a ~50% em 1 amostra (k=3) e some no corte → 6 q
  STAGGER_SUB_FRAMES: 6,         // g3: subtítulo aparece 2 amostras (k=3) depois do título → 6 q, sem deslizar
  COUNTER_ACTIVE_GLOW_FRAMES: 4, // k1/k2: círculo ativo acende com halo por 1 amostra (k=3) junto com a caixa
  COUNT_UP_FRAMES_INOUT: 80,     // u5: 2→75 em ~80 q, deltas 2,6,8,11,11,10,10,8,5,2 = ease-in-out
  COUNT_UP_FRAMES_OUT: 56,       // t4: 0→128 em ~56 q, deltas 28,28,24,19,15,10,4 = ease-out
  COUNT_END_POP: 1.12,           // t4: valor final aparece 12% maior e volta a 1 na amostra seguinte (≤8 q)
  PUNCH_IN_FRAMES: 10, PUNCH_IN_SCALE: 1.65, // m3: cabeça 70→115 px em ~10 q, deltas 15,15,10,5 = ease-out cúbico
  SLOW_PUSH_PER_S: 0.11,         // u4: rosto +11% em 27 q (0,9 s) ≈ linear, closes de personagem
  CARD_PUSH_PER_S: 0.05,         // u6: cartão de texto +10% em 60 q (2 s) ≈ linear
  PAN_PX_PER_FRAME_1080: 30,     // t6: padrão da lâmina anda ~10 px/q a 360 px de largura (linear)
  SPARK_FRAMES: 18,              // k5: estrela + faíscas no contato metal-metal, decai em ~18 q
  GLINT_FRAMES: 4,               // g4: brilho em estrela na aresta, 4 q, gira
  TAG_SWING_DEG: 3, TAG_SWING_PERIOD_S: 2.0, // k6: etiqueta pendurada balança ±3° (estimado)
  STRIP_DROP_FRAMES: 12, STRIP_SLIDE_FRAMES: 3, // t2/t5: tira cai e encaixa em ≤12 q; desalinho volta em 3 q (ease-out)
  CAPTION_Y_DEFAULT: 0.70, CAPTION_Y_ABOVE_HEAD: 0.24, CAPTION_Y_MID: 0.47, // u1/m3/m6/g5: a legenda muda de altura por plano
  CAPTION_SWAP_FRAMES: 0,        // u1/k4: troca de trecho seca; some no silêncio (k4: some no corte sem fala)
};
export const ease = {
  linear: (t) => t,
  out: (t) => 1 - Math.pow(1 - t, 3),                    // punch-in, pop, encaixe
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), // contagem u5, câmera
  outQuad: (t) => 1 - (1 - t) * (1 - t),                 // contagem t4
  in: (t) => t * t,                                       // contagem acelerada g2
};
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// pop de entrada: escala no quadro df (0 = 1º quadro visível)
export const popScale = (df, from) => (df >= M.POP_IN_FRAMES ? 1 : from + (1 - from) * ease.out(clamp(df / M.POP_IN_FRAMES)));
