// Motion helpers: smooth, continuous, "animated" movement for cameras and cards.
// Import in story.js:  import { M } from './motion.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const ramp = (f, a, b) => clamp((f - a) / (b - a));
export const M = {
  smooth: (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },           // smootherstep (glides)
  easeOut: (t) => 1 - Math.pow(1 - clamp(t), 3),                                          // fast start, soft land (reference "burst" moves)
  easeIn: (t) => Math.pow(clamp(t), 3),
  glide: (t) => { t = clamp(t); const s = t * t * t * (t * (t * 6 - 15) + 10); return 0.5 * t + 0.5 * s; },          // meio linear, meio suave: a câmera não "freia" no fim do shot (o corte seguinte já entra em movimento)
  back: (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; },        // overshoot then settle (pops, arrivals)
  anticip: (t, s = 0.12) => { t = clamp(t); return t < 0.25 ? -s * Math.sin(t / 0.25 * Math.PI) : M.back((t - 0.25) / 0.75); }, // wind-up then go
  spring: (t, freq = 3, damp = 5) => { t = Math.max(0, t); return 1 - Math.exp(-damp * t) * Math.cos(freq * 2 * Math.PI * t); },  // settle wobble (t in s)
};
/** Centripetal Catmull-Rom through 3D points; u in [0,1] over the whole path (constant-ish speed). */
export const spline = (pts, u) => {
  const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
};
/** Camera from keys {f,pos,look,fov,roll,ease?}. 3+ keys inside one glide use a spline (no corners).
 *  Every hold creeps (push-in) so nothing ever freezes; add kicks for impacts. */
/** Deriva orgânica (câmera na mão / dolly com folga): soma de senos lentos e dessincronizados, determinística. amp ~ 1 = discreta. */
export const drift = (f, amp = 1, seed = 0) => {
  const t = f / 30 + seed * 3.7, n = (a, b, c) => Math.sin(t * a + b) * 0.55 + Math.sin(t * a * 2.17 + c) * 0.3 + Math.sin(t * a * 0.43 + b + c) * 0.15;
  return { pos: [n(0.71, 0.3, 1.1) * 0.05 * amp, n(0.93, 1.7, 0.4) * 0.03 * amp, n(0.57, 2.9, 0.8) * 0.04 * amp], look: [n(0.83, 0.9, 2.2) * 0.03 * amp, n(0.66, 2.1, 1.3) * 0.02 * amp, 0], roll: n(0.52, 0.4, 1.9) * 0.35 * amp };
};
export const camFromKeys = (K, f, { creep = 0.0012, kicks = [], drift: dr = 0, seed = 0 } = {}) => {
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else {
    const i = K.findIndex((k, j) => f >= k.f && f <= K[j + 1].f), a = K[i], b = K[i + 1];
    const ease = M[b.ease || 'smooth'], t = ease((f - a.f) / (b.f - a.f));
    if (b.path) { // optional via-points for curved moves: b.path = [[x,y,z], ...]
      const pts = [a.pos, ...b.path, b.pos]; c = { pos: spline(pts, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
    } else c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  c.fov *= 1 - creep * Math.max(0, f - K[0].f) * 0.15; // gentle push-in during holds
  if (dr) { const d = drift(f, dr, seed); c.pos = c.pos.map((v, i) => v + d.pos[i]); c.look = c.look.map((v, i) => v + d.look[i]); c.roll = (c.roll || 0) + d.roll; }
  for (const k of kicks) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2]; c.roll = (c.roll || 0) + s * 20; } }
  return c;
};
/** Idle life for a card: breathing bob + small sway, deterministic per seed. Use on EVERY on-screen character. */
export const idle = (f, seed = 1) => ({
  bob: 0.006 * Math.sin((f + seed * 11) * 0.11),
  tilt: 1.2 * Math.sin((f + seed * 7) * 0.05),
  headTilt: 1.5 * Math.sin((f + seed * 5) * 0.037 + 1),
});
/** Blink: 4-frame lid every 0.5-2.3 s. */
export const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
/** Walk: phase for step cycles + planted travel. speed m/s, stride m. */
export const walk = (f, f0, speed = 1.1, stride = 0.8) => { const t = Math.max(0, f - f0) / 30; return { dist: t * speed, phase: (t * speed / (2 * stride)) % 1 }; };
/** Round values used in card keys so canvas redraws happen only when the pose visibly changes. */
export const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// ---------------- câmera "cartoon" (gramática do cartoon-3d-short, motion.md) ----------------
// Cada chave é um enquadramento; a câmera DESLIZA entre eles com smootherstep simétrico (ataque = soltura) de 18-40 quadros
// (pico de velocidade = 1,875 x distância / dur), ou CORTA seco quando o reenquadramento passa de ~meia tela ou ~40 % de zoom.
// Nos holds a câmera empurra devagar para o ponto olhado (dolly 0,15-0,35 %/quadro; ~0,6 %/quadro por ~35 quadros na palavra forte).
// Roll de 4-8° em >= 18 quadros só em batida de ênfase (inclinação mantida <= 0,07 rad), nunca oscilando. Sem deriva de mão.
// Foco: cada chave pode ter `dof` (raio do disco de desfoque no infinito, px em 1080x1920; 0 = tudo nítido) e `focus` (ponto 3D;
// padrão = look). DOF em ~1/3 dos planos: CU 12-16, MS 10-12, plano geral/estabelecimento 0. O foco e o dof mudam junto com o glide.
//   chave: { f | at, dur = 24, cut, pos, look, fov = 40, roll = 0, push = 0.0025, punch, punchN = 35, zoom, dof, focus }
//     f = quadro em que o movimento começa; at = quadro em que ele está NA METADE (palavra da narração; f = at - dur/2)
//     push = taxa do push-in do hold a partir do início da chave; punch = taxa maior nos primeiros punchN quadros (bordas de 8 q)
//     zoom: true = push por fov (câmera parada, perto de parede/torre) em vez de dolly
//     pos/look/focus podem ser funções de f (seguir um ator); `s: (f) => ({pos, look, ...})` substitui tudo
export const pushK = (f, f0, rate = 0.0025, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0); let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly: câmera desliza para o ponto olhado pelo fator k */
export const dolly = (pos, look, k) => look.map((v, i) => v + (pos[i] - v) * k);
/** zoom: tan(fov/2) encolhe pelo fator k */
export const zoomFov = (fov, k) => (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k);
const val = (x, f) => (typeof x === 'function' ? x(f) : x);
const keyStart = (k) => (k.at != null ? k.at - (k.dur ?? 24) / 2 : k.f);
const frameKey = (k, f) => {
  const o = k.s ? { ...k, ...k.s(f) } : k, f0 = keyStart(k);
  const pos = val(o.pos, f), look = val(o.look, f), K = pushK(f, f0, o.push ?? 0.0025, o.punch || 0, o.punchN ?? 35);
  const fov0 = o.fov ?? 40;
  return { pos: o.zoom ? pos : dolly(pos, look, K), look, fov: o.zoom ? zoomFov(fov0, K) : fov0, roll: o.roll || 0,
    dof: o.dof || 0, focus: o.focus != null ? val(o.focus, f) : look };
};
const mixCam = (a, b, k) => ({ pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k), dof: lerp(a.dof, b.dof, k), focus: lerp3(a.focus, b.focus, k) });
/** Câmera de um shot pelas chaves acima. kicks (só com "cameraShake": true no episode.json): [{f, a}] = tranco de impacto,
 *  ~3 px x a alternando de sinal a cada quadro e sumindo em 7 quadros. Devolve {pos, look, fov, roll, dof, focus}. */
export const camShots = (keys, f, { kicks = [] } = {}) => {
  const K = [...keys].sort((a, b) => keyStart(a) - keyStart(b));
  let c = frameKey(K[0], f);
  for (let i = 1; i < K.length; i++) {
    const k = K[i], f0 = keyStart(k);
    if (f < f0) break;
    c = k.cut ? frameKey(k, f) : mixCam(c, frameKey(k, f), M.smooth((f - f0) / (k.dur ?? 24)));
  }
  let a = 0;
  for (const k of kicks) { const n = Math.floor(f - k.f + 1e-6); if (n >= 0 && n < 7) a += (k.a ?? 1) * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  if (a) {
    const d = c.look.map((v, i) => v - c.pos[i]), L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
    c.look = [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m]; c.roll += a * 0.23;
  }
  return c;
};
