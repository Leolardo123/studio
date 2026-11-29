// CONSTANTES DE MOVIMENTO e curvas do motor stick-slacker v2.
// Tudo aqui é função pura do tempo: o render pede quadros fora de ordem e em páginas paralelas, então NADA de estado entre quadros.
export const FPS = 30;
export const M = {
  FLASH_FRAMES: 3,               // quadro claro no corte de impacto, decai em 3 q
  WHIP_FRAMES: 4,                // borrão direcional que decai em 4 q
  POP_IN_FRAMES: 7,              // caixas/rótulos: entram com overshoot (back) em 7 q
  POP_LABEL_FROM: 0.55, POP_BOX_FROM: 0.7,
  EXIT_FADE_FRAMES: 5,
  STAGGER_SUB_FRAMES: 5,
  COUNTER_ACTIVE_GLOW_FRAMES: 8,
  COUNT_UP_FRAMES_INOUT: 80, COUNT_UP_FRAMES_OUT: 56, COUNT_END_POP: 1.16,
  PUNCH_IN_FRAMES: 9, PUNCH_IN_SCALE: 1.5,
  SLOW_PUSH_PER_S: 0.035,        // todo plano respira: empurrão lento padrão (nenhum plano fica parado)
  CLOSE_PUSH_PER_S: 0.08,        // slowPush: true
  CARD_PUSH_PER_S: 0.05,
  POSE_BLEND_S: 0.30,            // troca de pose: 9 q com overshoot
  ANTICIPATION: 0.12,            // fração inicial da troca em que o corpo vai "para trás" antes de ir
  BLINK_EVERY_S: 2.9, BLINK_FRAMES: 4,
  CAPTION_POP_FRAMES: 4,         // cada trecho da legenda entra com pop curto (1,12 → 1)
  CAPTION_Y_DEFAULT: 0.72, CAPTION_Y_ABOVE_HEAD: 0.22, CAPTION_Y_MID: 0.47,
  SPARK_FRAMES: 18, GLINT_FRAMES: 8,
};
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  linear: (t) => t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t,
  inCubic: (t) => t * t * t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },          // passa do alvo e volta
  elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 8 - 0.75) * (2 * Math.PI) / 3) + 1),
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
// ruído determinístico (hash) e ruído suave 1D — para tremor, piscadas e variação sem estado
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1; };
// pop de entrada com overshoot: escala no quadro df (0 = 1º quadro visível)
export const popScale = (df, from = 0.6, frames = M.POP_IN_FRAMES) => (df >= frames ? 1 : from + (1 - from) * ease.back(clamp((df + 1) / frames)));
