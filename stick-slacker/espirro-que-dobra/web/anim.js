// CONSTANTES DE MOVIMENTO e curvas do motor stick-slacker v3.
// Tudo aqui é função pura do tempo: o render pede quadros fora de ordem e em páginas paralelas, então NADA de estado entre quadros.
export const FPS = 30;
export const M = {
  FLASH_FRAMES: 1, FLASH_TAIL: 0, // quadro claro no corte de impacto: 1 q cheio (referências); shot.flashTail acrescenta cauda
  WHIP_FRAMES: 6,                // entrada em chicote: a câmera chega girando e assenta em 6 q
  BLUR_OUT_FRAMES: 4,            // saída do plano (shot.out): acelera/borra nos últimos 4 q
  ZOOM_IN_FRAMES: 8,             // entrada 'zoomIn'/'zoomOut': assenta em 8 q
  LAND_FRAMES: 13,               // entrada 'land': o plano já entra em velocidade e assenta em 13 q
  DISSOLVE_FRAMES: 13, SLIDE_FRAMES: 10, IRIS_FRAMES: 12,
  CALM_FRAMES: 5,                // o empurrão lento parte do zero e volta a zero nas pontas do plano (corte calmo)
  MB_MIN_PX: 16, MB_MIN_ZOOM: 0.02, MB_MAX_PX: 240, // borrão de movimento só acima destes limiares por quadro (plano calmo fica nítido)
  SMEAR_SPEED: 3.2,              // m/s da mão/pé a partir do qual aparece o rastro (smear) vetorial
  LIMB_LAG_S: 0.035,              // atraso entre quadril → cabeça → mãos na troca de pose (ação sobreposta)
  STRETCH_FROM: 3, STRETCH_K: 0.03, STRETCH_MAX: 0.2, // estica o personagem ao longo da velocidade acima de 3 m/s
  HITSTOP_FRAMES: 3,             // congela a ação no impacto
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
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  outBack: (t) => { const c = 2.8; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },       // overshoot forte
  spring: (t) => (t <= 0 ? 0 : t >= 1.6 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(11 * t)),                    // passa do alvo, volta e assenta (aceita t > 1)
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
// ruído determinístico (hash) e ruído suave 1D — para tremor, piscadas e variação sem estado
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.3), hash(i + 1 + seed * 57.3), u) * 2 - 1; };
// pop de entrada com overshoot: escala no quadro df (0 = 1º quadro visível)
export const popScale = (df, from = 0.6, frames = M.POP_IN_FRAMES) => (df >= frames ? 1 : from + (1 - from) * ease.back(clamp((df + 1) / frames)));

// Catmull-Rom (passa pelos pontos b e c): caminhos de câmera e de ator com velocidade contínua
export const catmull = (a, b, c, d, u) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
export const catmull3 = (a, b, c, d, u) => b.map((_, i) => catmull(a[i], b[i], c[i], d[i], u));
// APERTAR / ESTICAR: devolve [sx, sy] no quadro df desde o gatilho (≈ preserva a área). Vale para personagem, objeto 3D e pintura 2D.
// squash (amassa e volta) · stretch (estica) · land (pouso) · hit (achata de lado) · recoil (estica de lado) · jelly (gelatina) · bounce (quica) · pop (incha)
const DEF = { squash: [12, 0.2], stretch: [12, 0.2], land: [14, 0.24], hit: [10, 0.2], recoil: [14, 0.18], jelly: [26, 0.16], bounce: [22, 0.2], pop: [10, 0.22] };
export function deform(kind = 'squash', df = 0, amp, frames) {
  const d = DEF[kind] || DEF.squash, N = frames || d[0], A = amp ?? d[1]; if (!(df >= 0) || df >= N) return [1, 1];
  const q = df / N, a = clamp((df + 1) / 2), osc = Math.exp(-4.5 * q) * Math.cos(Math.PI * 3 * q) * (1 - q) * a, inv = (v) => Math.pow(v, -0.75);
  if (kind === 'stretch') { const y = 1 + A * osc; return [inv(y), y]; }
  if (kind === 'hit') { const x = 1 - A * osc; return [x, inv(x)]; }
  if (kind === 'recoil') { const x = 1 + A * osc; return [x, inv(x)]; }
  if (kind === 'jelly') { const w = Math.exp(-3 * q) * Math.sin(Math.PI * 6 * q) * (1 - q); return [1 - A * w * 0.8, 1 + A * w]; }
  if (kind === 'bounce') { const y = 1 - A * Math.abs(Math.sin(Math.PI * 3 * q)) * (1 - q) * (1 - q); return [inv(y), y]; }
  if (kind === 'pop') { const k = 1 + A * osc; return [k, k]; }
  const y = 1 - A * osc; return [inv(y), y];
}
export const DEFORMS = Object.keys(DEF);
