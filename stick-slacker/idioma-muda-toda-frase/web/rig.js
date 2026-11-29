// RIG 2D do motor stick-slacker v3. Personagem "feijão" desenhado em vetor (traço grosso roxo-escuro, preenchimento chapado com sombra suave),
// sempre nítido em qualquer zoom. Unidades: metros, y para cima, origem entre os pés. main.js projeta a origem do ator na tela e chama draw().
// Pose = função pura de (anim, t, p): braços e pernas por IK de 2 ossos, desenhados como curva. Troca de pose com ação sobreposta (quadril → cabeça → mãos),
// rastro (smear) em mão/pé rápido e movimento secundário (cabelo, gravata, chapéu, objeto na mão) por p.sway. O DESENHO do personagem não muda.
import { M, FPS, ease, clamp, lerp, hash, noise } from './anim.js';

export const INK = '#231a38', SKIN = '#f3ebe1', SKIN_SH = '#d9cdc6', RED = '#d6252e';
const D = Math.PI / 180, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const SH = [0.2, 0.44], HIPJ = [0.1, 0.03], ARM = 0.33, LEG = 0.31, STAND = 0.6; // ombro, quadril, comprimento de osso, altura do quadril em pé

// ---------- poses base (mãos relativas ao quadril; pés absolutos no chão) ----------
// hy: altura extra do quadril · lean: inclinação do corpo (graus) · hL/hR: mãos · fL/fR: pés · tilt: cabeça · sq: esticar(>1)/amassar(<1) · front: braço na frente do corpo
const B = { hx: 0, hy: 0, lean: 0, hL: [-0.3, 0.02], hR: [0.3, 0.02], fL: [-0.11, 0], fR: [0.11, 0], head: [0, 0], tilt: 0, sq: 1, front: [0, 0], kL: -1, kR: 1, eL: -1, eR: 1 };
const P = (o) => ({ ...B, ...o });
const POSES = {
  stand: () => P({}),
  hips: () => P({ hL: [-0.25, 0.14], hR: [0.25, 0.14], eL: -1, eR: 1, front: [1, 1] }),
  hold: () => P({ hL: [-0.08, 0.3], hR: [0.1, 0.34], front: [1, 1] }),
  cross: () => P({ hL: [0.1, 0.3], hR: [-0.1, 0.26], front: [1, 1], tilt: -4 }),
  think: (t) => P({ hL: [-0.24, 0.12], hR: [0.1, 0.62 + sin(t * 2) * 0.01], front: [1, 1], tilt: 7, head: [0.02, 0] }),
  raise: (t) => P({ hR: [0.3, 0.98 + sin(t * 5) * 0.015], tilt: -4 }),
  point: (t) => P({ hR: [0.64, 0.5 + sin(t * 4) * 0.012], lean: 3 }),
  pointUp: (t) => P({ hR: [0.22, 1.0 + sin(t * 5) * 0.015], hL: [-0.25, 0.14], front: [1, 0] }),
  shrug: (t) => P({ hL: [-0.5, 0.5], hR: [0.5, 0.5], eL: 1, eR: -1, tilt: 8, hy: 0.01 + sin(t * 2) * 0.006 }),
  cheer: (t) => { const j = Math.abs(sin(t * 6)); return P({ hL: [-0.38, 0.95 + j * 0.05], hR: [0.38, 0.95 + j * 0.05], hy: j * 0.14, fL: [-0.13, j * 0.12], fR: [0.13, j * 0.12], sq: 1 + (j - 0.5) * 0.08 }); },
  wave: (t) => P({ hR: [0.36 + sin(t * 9) * 0.1, 0.95], tilt: 5 }),
  facepalm: () => P({ hR: [0.04, 0.86], front: [0, 1], tilt: 10, head: [0, -0.02], lean: 4 }),
  crouch: (t) => P({ hy: -0.26, hL: [-0.3, 0.22], hR: [0.3, 0.22], fL: [-0.2, 0], fR: [0.2, 0], lean: 6 + sin(t * 3) * 1 }),
  sit: () => P({ hy: -0.34, fL: [-0.06, 0.0], fR: [0.3, 0.0], kL: 1, kR: 1, hL: [-0.2, 0.1], hR: [0.22, 0.12], lean: -6 }),
  tired: (t) => P({ hy: -0.08, lean: 22, hL: [-0.02, -0.12], hR: [0.3, -0.12], head: [0.04, -0.03], sq: 1 + sin(t * 5) * 0.025, tilt: 8 }),
  spread: () => P({ hL: [-0.62, 0.46], hR: [0.62, 0.46], fL: [-0.34, 0.04], fR: [0.34, 0.04] }),
  splat: () => P({ hy: 0, hL: [-0.6, 0.66], hR: [0.62, 0.3], fL: [-0.36, 0.05], fR: [0.4, 0.12], tilt: -6 }),
  // ---- ciclos ----
  walk: (t, p) => { const s = p.speed ?? 1, ph = p.dist !== undefined ? p.dist / 0.42 * Math.PI : t * 2.1 * s * TAU / 2, d = p.dir ?? 1, c = cos(ph), sn = sin(ph);
    return P({ hy: Math.abs(c) * 0.035 - 0.02, lean: 4 * d, hL: [-0.12 + c * 0.2 * d, 0.06 + Math.abs(c) * 0.03], hR: [0.12 - c * 0.2 * d, 0.06 + Math.abs(c) * 0.03],
      fL: [-0.05 + c * 0.2 * d, Math.max(0, -sn * d) * 0.1], fR: [0.05 - c * 0.2 * d, Math.max(0, sn * d) * 0.1], kL: d, kR: d, eL: -d, eR: -d, tilt: sn * 1.5 }); },
  run: (t, p) => { const s = p.speed ?? 1, ph = p.dist !== undefined ? p.dist / 0.8 * Math.PI : t * 3.4 * s * TAU / 2, d = p.dir ?? 1, c = cos(ph), sn = sin(ph), air = Math.abs(sin(ph));
    return P({ hy: air * 0.09 - 0.05, lean: 15 * d, hL: [c * 0.36 * d, 0.24 + c * 0.1], hR: [-c * 0.36 * d, 0.24 - c * 0.1], front: [0, 1],
      fL: [(c * 0.36 - 0.06) * d, Math.max(0, -sn) * 0.24 + air * 0.03], fR: [(-c * 0.36 - 0.06) * d, Math.max(0, sn) * 0.24 + air * 0.03], kL: d, kR: d, eL: -d, eR: -d,
      sq: 1 + (air - 0.5) * 0.05, head: [0.03 * d, 0], tilt: 4 * d + sn * 2 }); },
  panic: (t) => { const a = t * 13; return P({ hy: Math.abs(sin(a * 0.5)) * 0.05, hx: sin(a * 0.9) * 0.012, lean: sin(a * 0.5) * 4,
      hL: [-0.4 + sin(a) * 0.1, 0.84 + cos(a * 1.3) * 0.12], hR: [0.4 + sin(a + 2) * 0.1, 0.84 + cos(a * 1.1 + 1) * 0.12],
      fL: [-0.16 + sin(a) * 0.03, Math.max(0, sin(a)) * 0.07], fR: [0.16 + sin(a + 3) * 0.03, Math.max(0, sin(a + 3.1)) * 0.07], tilt: sin(a * 0.7) * 5 }); },
  shiver: (t) => P({ hx: sin(t * 46) * 0.008, hL: [0.1, 0.3], hR: [-0.1, 0.27], front: [1, 1], fL: [-0.07, 0], fR: [0.07, 0], kL: 1, kR: -1, sq: 0.98 }),
  float: (t) => P({ hy: 0.3 + sin(t * 1.1) * 0.07, lean: sin(t * 0.7) * 14, hL: [-0.48 + sin(t * 1.3) * 0.1, 0.62 + cos(t * 1.1) * 0.16], hR: [0.44 + sin(t * 0.9 + 1) * 0.1, 0.4 + cos(t * 1.4 + 2) * 0.2],
      fL: [-0.26 + sin(t * 1.2) * 0.08, 0.2 + sin(t * 0.9) * 0.1], fR: [0.22 + sin(t * 1.0 + 2) * 0.08, 0.1 + cos(t * 1.2) * 0.1], kL: -1, kR: 1, tilt: sin(t * 0.8 + 1) * 8 }),
  fall: (t) => { const a = t * 17; return P({ hy: 0.25 + sin(a * 0.31) * 0.02, hx: sin(a * 0.7) * 0.012, sq: 1.07, lean: sin(a * 0.2) * 5,
      hL: [-0.3 + sin(a) * 0.06, 1.02 + cos(a * 1.2) * 0.05], hR: [0.3 + sin(a + 2) * 0.06, 1.04 + cos(a + 1) * 0.05], eL: 1, eR: -1,
      fL: [-0.24 + sin(a * 0.9) * 0.05, 0.14 + cos(a) * 0.05], fR: [0.24 + sin(a * 1.1 + 1) * 0.05, 0.2 + cos(a + 2) * 0.05], kL: -1, kR: 1, head: [0, 0.02] }); },
  jump: (t, p) => { const ph = (t * (p.speed ?? 1.4)) % 1, air = sin(Math.PI * clamp((ph - 0.18) / 0.64)), cr = ph < 0.18 ? sin(Math.PI * ph / 0.18) : ph > 0.82 ? sin(Math.PI * (ph - 0.82) / 0.18) : 0;
    return P({ hy: air * 0.42 - cr * 0.16, sq: 1 + air * 0.08 - cr * 0.12, hL: [-0.34, 0.1 + air * 0.8], hR: [0.34, 0.1 + air * 0.8], fL: [-0.12, air * 0.36], fR: [0.12, air * 0.36] }); },
  hammer: (t, p) => { const ph = (t / (p.period ?? 0.8)) % 1, up = ph < 0.6 ? ease.inOut(ph / 0.6) : 1 - ease.inCubic((ph - 0.6) / 0.14), k = clamp(up), hit = ph > 0.74 ? Math.exp(-(ph - 0.74) * 18) : 0;
    return P({ hR: [lerp(0.42, 0.26, k), lerp(0.14, 0.98, k)], hL: [-0.1, 0.24], front: [1, 1], lean: lerp(14, -8, k), hy: -0.03 - hit * 0.04, sq: 1 - hit * 0.05, tilt: lerp(8, -6, k), fL: [-0.16, 0], fR: [0.2, 0] }); },
  swim: (t) => { const a = t * 5; return P({ hy: -0.1, lean: 48, hL: [0.1 + cos(a) * 0.4, 0.5 + sin(a) * 0.3], hR: [0.1 + cos(a + Math.PI) * 0.4, 0.5 + sin(a + Math.PI) * 0.3], front: [1, 0],
      fL: [-0.3 + sin(a * 2) * 0.05, 0.06 + sin(a * 2) * 0.08], fR: [-0.34 - sin(a * 2) * 0.05, 0.1 - sin(a * 2) * 0.08], kL: 1, kR: 1 }); },
  sink: (t) => { const a = t * 11; return P({ hy: sin(t * 3) * 0.03, lean: sin(t * 2.2) * 7, hL: [-0.5 + sin(a) * 0.08, 0.74 + cos(a * 1.2) * 0.14], hR: [0.5 + sin(a + 2) * 0.08, 0.74 + cos(a + 1) * 0.14], tilt: sin(t * 3) * 6 }); },
  dance: (t) => { const a = t * 7; return P({ hx: sin(a) * 0.05, hy: Math.abs(sin(a)) * 0.05, lean: sin(a) * 9, hL: [-0.42, 0.5 + sin(a) * 0.3], hR: [0.42, 0.5 - sin(a) * 0.3], fL: [-0.14, Math.max(0, sin(a)) * 0.08], fR: [0.14, Math.max(0, -sin(a)) * 0.08], tilt: -sin(a) * 8 }); },
};
export const ANIMS = Object.keys(POSES);
const evalPose = (name, t, p) => (POSES[name] || POSES.stand)(t, p || {});
// AÇÃO SOBREPOSTA: cada parte do corpo troca de pose com um atraso próprio. 0 = quadril/pernas (lidera) · 1 = cabeça · 2/3 = mão esquerda/direita (chegam por último e passam do alvo)
const PART = { hx: 0, hy: 0, lean: 0, sq: 0, fL: 0, fR: 0, kL: 0, kR: 0, head: 1, tilt: 1, hL: 2, eL: 2, hR: 3, eR: 3 }, LAGS = [0, 1, 1.6, 2.3];
const blendE = (k, hand) => (k <= 0 ? 0 : k < M.ANTICIPATION ? -0.1 * sin(Math.PI * k / M.ANTICIPATION) : hand ? ((x) => 1 - Math.exp(-5 * x) * cos(8.5 * x) * (1 - x))((k - M.ANTICIPATION) / (1 - M.ANTICIPATION)) : ease.back((k - M.ANTICIPATION) / (1 - M.ANTICIPATION)));
const faceKey = (p) => `${p.eyes}|${p.mouth}`;

// Pose final do ator no tempo t (s desde o início do plano). a = { anim, p, seq: [{ at, anim, p }] }. Pura. prev = pose de 1 quadro atrás (rastro e secundária).
export function actorState(a, t, lite) {
  const steps = [{ at: -1e9, anim: a.anim || 'stand', p: a.p || {} }]; (a.seq || []).forEach((q) => { const pv = steps[steps.length - 1]; steps.push({ at: q.at, anim: q.anim ?? pv.anim, p: { ...pv.p, ...(q.p || {}) } }); });
  let i = 0; while (i + 1 < steps.length && t >= steps[i + 1].at) i++;
  const cur = steps[i], prev = steps[Math.max(0, i - 1)], dt = i ? t - cur.at : 99;
  let pose = evalPose(cur.anim, t, cur.p);
  if (dt < M.POSE_BLEND_S + LAGS[3] * M.LIMB_LAG_S) { // antecipação curta para trás, depois passa do alvo; cada parte no seu tempo
    const A0 = evalPose(prev.anim, t, prev.p), o = {};
    for (const k in B) { if (k === 'front') continue; const pt = PART[k] || 0, e = blendE(clamp((dt - LAGS[pt] * M.LIMB_LAG_S) / M.POSE_BLEND_S), pt >= 2), x = A0[k], y = pose[k]; o[k] = Array.isArray(x) ? [lerp(x[0], y[0], e), lerp(x[1], y[1], e)] : k[0] === 'k' || k[0] === 'e' ? (e < 0.5 ? x : y) : lerp(x, y, e); }
    o.front = [2, 3].map((pt, j) => (clamp((dt - LAGS[pt] * M.LIMB_LAG_S) / M.POSE_BLEND_S) < 0.45 ? A0.front[j] : pose.front[j])); o.sq *= 1 - 0.07 * sin(Math.PI * clamp(dt / M.POSE_BLEND_S)); pose = o; }
  // rosto: sobrancelha, inclinação, olhar e giro deslizam em ~5 q; olhos/boca trocam secos (com pop da cabeça)
  let p = cur.p; if (dt < 0.16) { const e = ease.out(dt / 0.16), q = prev.p; p = { ...p }; for (const k of ['brow', 'tilt']) if (p[k] !== undefined || q[k] !== undefined) p[k] = lerp(q[k] ?? 0, p[k] ?? 0, e); if (typeof p.turn === 'number' && typeof q.turn === 'number') p.turn = lerp(q.turn, p.turn, e); if (p.look || q.look) { const l0 = q.look || [0, 0], l1 = p.look || [0, 0]; p.look = [lerp(l0[0], l1[0], e), lerp(l0[1], l1[1], e)]; } }
  let j = i; while (j > 0 && faceKey(steps[j].p) === faceKey(steps[j - 1].p)) j--;
  const faceAge = j ? t - steps[j].at : 99; // tempo desde a última troca de expressão: a cabeça dá um pop
  return { pose, p, anim: cur.anim, faceAge, prev: lite ? null : actorState(a, t - 1 / FPS, true).pose };
}

// ---------- geometria ----------
function ik(S, T, l1, l2, bend) { let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy); const mx = (l1 + l2) * 0.995; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } d = Math.max(d, 0.02);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d, uy = dy / d; return { J: [S[0] + ux * a - uy * h * bend, S[1] + uy * a + ux * h * bend], E: [S[0] + dx, S[1] + dy] }; }
const rot = (v, a) => [v[0] * cos(a) - v[1] * sin(a), v[0] * sin(a) + v[1] * cos(a)];
function limb(g, S, J, E, w, col) { const mx = (S[0] + E[0]) / 2, my = (S[1] + E[1]) / 2, cx = J[0] + (J[0] - mx) * 0.55, cy = J[1] + (J[1] - my) * 0.55; g.beginPath(); g.moveTo(S[0], S[1]); g.quadraticCurveTo(cx, cy, E[0], E[1]); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); }
const ell = (g, x, y, rx, ry, r = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, TAU); };
function inked(g, fill, lw, ink = INK) { g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); }
// sombra suave dentro da forma atual (o path precisa estar montado): escurece o lado de baixo/direita
function shade(g, path, cx, cy, r, col) { g.save(); path(); g.clip(); const gr = g.createRadialGradient(cx - r * 0.35, cy + r * 0.45, r * 0.55, cx - r * 0.2, cy + r * 0.25, r * 1.5); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, col); g.fillStyle = gr; g.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); g.restore(); }

const OUTFITS = { white: ['#f7f5f3', 'rgba(120,100,150,0.30)'], shirt: ['#f7f5f3', 'rgba(120,100,150,0.30)'], blue: ['#3f6fc0', 'rgba(10,10,60,0.35)'], grey: ['#8c8a9a', 'rgba(20,10,50,0.35)'], green: ['#5f9a4a', 'rgba(10,40,10,0.35)'],
  black: ['#2c2838', 'rgba(0,0,0,0.4)'], red: ['#c8323a', 'rgba(60,0,10,0.35)'], brown: ['#8a5a34', 'rgba(40,10,0,0.35)'], yellow: ['#f0c040', 'rgba(120,60,0,0.3)'], lab: ['#fbfbfd', 'rgba(110,120,170,0.3)'] };

// ---------- rosto ----------
function drawFace(g, f, R, t, sil) {
  if (sil || f.back) return; const turn = clamp(f.turn ?? 0, -1, 1), lk = f.look || [0, 0], fx = turn * R * 0.42 + lk[0] * R * 0.06, fy = R * 0.02 + lk[1] * R * 0.05, ex = R * 0.34 * (1 - Math.abs(turn) * 0.25), ey = fy + R * 0.1, lw = R * 0.058;
  const e = f.eyes || 'dot', blinkPh = (t + (f.seed ?? 0) * 1.7) % M.BLINK_EVERY_S, blink = blinkPh < M.BLINK_FRAMES / 30 && /dot|big|lids|shock/.test(e) && f.blink !== false;
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = INK;
  for (const s of [-1, 1]) { const far = s * turn < 0 ? 1 - Math.abs(turn) * 0.3 : 1, cx = fx + s * ex * far, jit = e === 'shock' ? noise(t * 30, s + 3) * R * 0.012 : 0;
    g.lineWidth = lw;
    if (blink || e === 'line') { g.beginPath(); g.moveTo(cx - R * 0.11, ey); g.lineTo(cx + R * 0.11, ey); g.stroke(); }
    else if (e === 'big' || e === 'shock') { const r = (e === 'shock' ? 0.2 : 0.165) * R * far; ell(g, cx + jit, ey + jit, r, r * 1.04); g.fillStyle = '#fff'; g.fill(); g.lineWidth = lw * 0.8; g.stroke(); g.fillStyle = INK; ell(g, cx + lk[0] * r * 0.45 + jit, ey + lk[1] * r * 0.45, e === 'shock' ? r * 0.2 : r * 0.36, e === 'shock' ? r * 0.2 : r * 0.36); g.fill(); }
    else if (e === 'lids') { const r = 0.16 * R * far; g.beginPath(); g.arc(cx, ey + r * 0.2, r, Math.PI, TAU); g.closePath(); g.save(); g.scale(1, 1); g.fillStyle = '#fff'; g.fill(); g.restore(); g.lineWidth = lw * 0.8; g.stroke(); g.fillStyle = INK; ell(g, cx + lk[0] * r * 0.4, ey - r * 0.12, r * 0.34, r * 0.34); g.fill(); g.lineWidth = lw * 1.1; g.beginPath(); g.moveTo(cx - r * 1.1, ey + r * 0.2); g.lineTo(cx + r * 1.1, ey + r * 0.2); g.stroke(); }
    else if (e === 'squint') { g.beginPath(); g.moveTo(cx + s * R * 0.1, ey + R * 0.09); g.lineTo(cx - s * R * 0.08, ey); g.lineTo(cx + s * R * 0.1, ey - R * 0.09); g.stroke(); }
    else if (e === 'happy') { g.beginPath(); g.arc(cx, ey - R * 0.05, R * 0.11, 0.15, Math.PI - 0.15); g.stroke(); }
    else if (e === 'closed') { g.beginPath(); g.arc(cx, ey + R * 0.06, R * 0.11, Math.PI + 0.2, TAU - 0.2); g.stroke(); }
    else if (e === 'dizzy') { g.lineWidth = lw * 0.7; g.beginPath(); for (let a = 0; a < 11; a += 0.4) { const r = a * R * 0.014; g.lineTo(cx + cos(a + t * 8) * r, ey + sin(a + t * 8) * r); } g.stroke(); }
    else if (e === 'x') { const r = R * 0.09; g.beginPath(); g.moveTo(cx - r, ey - r); g.lineTo(cx + r, ey + r); g.moveTo(cx + r, ey - r); g.lineTo(cx - r, ey + r); g.stroke(); }
    else { ell(g, cx + lk[0] * R * 0.03, ey + lk[1] * R * 0.03, R * 0.055 * far, R * 0.075); g.fill(); }
    if (f.brows !== false && !/happy|closed/.test(e)) { const b = f.brow ?? 0, by = ey + R * (e === 'shock' ? 0.36 : e === 'big' ? 0.3 : 0.23), w = R * 0.15; g.lineWidth = lw * 1.15; g.beginPath(); g.moveTo(cx - s * w, by + b * R * 0.07); g.lineTo(cx + s * w * 0.9, by - b * R * 0.1); g.stroke(); } }
  // boca
  const m = f.mouth || 'flat', mx = fx, my = fy - R * 0.36, tk = f.talkOpen || 0; g.lineWidth = lw; g.strokeStyle = INK;
  const open = (w, h, teeth, tongue) => { ell(g, mx, my, w, h); g.fillStyle = '#7a1826'; g.fill(); g.save(); g.clip(); if (tongue) { g.fillStyle = '#e8606a'; ell(g, mx, my - h * 0.75, w * 0.7, h * 0.6); g.fill(); } if (teeth) { g.fillStyle = '#fff'; g.fillRect(mx - w, my + h * 0.45, w * 2, h); } g.restore(); ell(g, mx, my, w, h); g.stroke(); };
  if (m === 'talk' || (tk > 0.08 && /flat|smile|talk/.test(m))) open(R * 0.1, R * (0.03 + 0.11 * tk), false, tk > 0.5);
  else if (m === 'flat') { g.beginPath(); g.moveTo(mx - R * 0.1, my); g.lineTo(mx + R * 0.1, my); g.stroke(); }
  else if (m === 'smile') { g.beginPath(); g.arc(mx, my + R * 0.1, R * 0.17, Math.PI + 0.5, TAU - 0.5); g.stroke(); }
  else if (m === 'smirk') { g.beginPath(); g.moveTo(mx - R * 0.1, my - R * 0.01); g.quadraticCurveTo(mx + R * 0.04, my - R * 0.05, mx + R * 0.14, my + R * 0.06); g.stroke(); }
  else if (m === 'frown') { g.beginPath(); g.arc(mx, my - R * 0.15, R * 0.15, 0.55, Math.PI - 0.55); g.stroke(); }
  else if (m === 'o') open(R * 0.075, R * 0.1);
  else if (m === 'open') { g.beginPath(); g.moveTo(mx - R * 0.2, my + R * 0.05); g.quadraticCurveTo(mx, my - R * 0.34, mx + R * 0.2, my + R * 0.05); g.closePath(); g.fillStyle = '#7a1826'; g.fill(); g.save(); g.clip(); g.fillStyle = '#e8606a'; ell(g, mx, my - R * 0.2, R * 0.12, R * 0.08); g.fill(); g.fillStyle = '#fff'; g.fillRect(mx - R * 0.2, my, R * 0.4, R * 0.06); g.restore(); g.beginPath(); g.moveTo(mx - R * 0.2, my + R * 0.05); g.quadraticCurveTo(mx, my - R * 0.34, mx + R * 0.2, my + R * 0.05); g.closePath(); g.stroke(); }
  else if (m === 'scream') open(R * 0.17, R * (0.2 + sin(t * 30) * 0.012), true, true);
  else if (m === 'wobble') { g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(mx + (i / 12 - 0.5) * R * 0.34, my + sin(i * 1.7 + t * 14) * R * 0.03); g.stroke(); }
  else if (m === 'grin') { const w = R * 0.2, h = R * 0.1; g.beginPath(); g.roundRect(mx - w, my - h, w * 2, h * 2, h * 0.7); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.lineWidth = lw * 0.5; g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(mx + i * w * 0.5, my - h); g.lineTo(mx + i * w * 0.5, my + h); } g.moveTo(mx - w, my); g.lineTo(mx + w, my); g.stroke(); }
  // extras
  if (f.blush) { g.fillStyle = 'rgba(238,120,130,0.42)'; for (const s of [-1, 1]) { ell(g, fx + s * R * 0.52, fy - R * 0.14, R * 0.12, R * 0.07); g.fill(); } }
  if (f.worry) { g.lineWidth = lw * 0.55; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(fx + i * R * 0.085, fy + R * 0.66); g.lineTo(fx + i * R * 0.085 + R * 0.03, fy + R * 0.56); g.stroke(); } }
  if (f.sweat) { const k = (t * 0.9 + (f.seed ?? 0)) % 1, sx = fx + R * 0.62, sy = fy + R * (0.45 - k * 0.5), r = R * 0.07; g.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1; g.beginPath(); g.moveTo(sx, sy + r * 2.1); g.quadraticCurveTo(sx + r * 1.3, sy, sx, sy - r); g.quadraticCurveTo(sx - r * 1.3, sy, sx, sy + r * 2.1); g.fillStyle = '#8fd0ff'; g.fill(); g.lineWidth = lw * 0.5; g.stroke(); g.globalAlpha = 1; }
  if (f.tears) for (const s of [-1, 1]) { const k = (t * 1.6 + s * 0.3 + 1) % 1; g.fillStyle = '#8fd0ff'; ell(g, fx + s * ex, ey - R * (0.14 + k * 0.5), R * 0.045, R * 0.07); g.fill(); }
  if (f.anger) { const ax = fx - R * 0.6, ay = fy + R * 0.6, r = R * 0.09; g.strokeStyle = RED; g.lineWidth = lw * 0.8; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3; g.beginPath(); g.arc(ax + cos(a + 0.785) * r * 1.5, ay + sin(a + 0.785) * r * 1.5, r, a + Math.PI * 0.75 - 0.3, a + Math.PI * 1.25 + 0.3 + 0.5); g.stroke(); } }
}

// ---------- adereços na mão (2D) ----------
const HELD = {
  cup: (g) => { g.beginPath(); g.moveTo(-0.055, 0.14); g.lineTo(0.055, 0.14); g.lineTo(0.042, -0.04); g.lineTo(-0.042, -0.04); g.closePath(); inked(g, '#f4eee2', 0.016); g.beginPath(); g.rect(-0.052, 0.03, 0.104, 0.05); inked(g, '#8a5a34', 0.012); g.beginPath(); g.rect(-0.062, 0.14, 0.124, 0.025); inked(g, '#fff', 0.012); },
  sword: (g) => { g.beginPath(); g.moveTo(-0.028, 0.06); g.lineTo(-0.028, 0.74); g.lineTo(0, 0.84); g.lineTo(0.028, 0.74); g.lineTo(0.028, 0.06); g.closePath(); inked(g, '#cfd6e4', 0.016); g.lineWidth = 0.01; g.strokeStyle = '#8f98ac'; g.beginPath(); g.moveTo(0, 0.1); g.lineTo(0, 0.72); g.stroke(); g.beginPath(); g.roundRect(-0.1, 0.03, 0.2, 0.04, 0.015); inked(g, '#b08a3a', 0.014); g.beginPath(); g.roundRect(-0.02, -0.1, 0.04, 0.13, 0.01); inked(g, '#6a3a1e', 0.014); },
  hammer: (g) => { g.beginPath(); g.roundRect(-0.016, -0.08, 0.032, 0.42, 0.01); inked(g, '#9a6a3a', 0.014); g.beginPath(); g.roundRect(-0.1, 0.3, 0.2, 0.11, 0.02); inked(g, '#5a5f74', 0.018); },
  phone: (g) => { g.beginPath(); g.roundRect(-0.045, -0.02, 0.09, 0.17, 0.015); inked(g, '#2c2838', 0.014); g.fillStyle = '#9fe0ff'; g.fillRect(-0.033, 0, 0.066, 0.125); },
  torch: (g, t) => { g.beginPath(); g.roundRect(-0.018, -0.08, 0.036, 0.36, 0.01); inked(g, '#7a4a24', 0.014); flame(g, 0, 0.28, 0.16, t); },
  stick: (g) => { g.beginPath(); g.roundRect(-0.014, -0.1, 0.028, 0.8, 0.01); inked(g, '#8a5a34', 0.014); },
  paper: (g) => { g.beginPath(); g.rect(-0.09, -0.02, 0.18, 0.24); inked(g, '#fffdf4', 0.014); g.lineWidth = 0.008; g.strokeStyle = '#9a98a8'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.06, 0.03 + i * 0.045); g.lineTo(0.06, 0.03 + i * 0.045); g.stroke(); } },
  magnifier: (g) => { g.beginPath(); g.roundRect(-0.014, -0.08, 0.028, 0.2, 0.01); inked(g, '#3a3448', 0.012); ell(g, 0, 0.2, 0.1, 0.1); inked(g, 'rgba(180,230,255,0.55)', 0.022); },
};
// chama de desenho: 3 camadas chapadas que dançam (usada por tocha, fogueira e vfx 'fire')
export function flame(g, x, y, s, t, seed = 0) { const cols = ['#ff7a1a', '#ffb629', '#ffe98a'];
  for (let L = 0; L < 3; L++) { const k = 1 - L * 0.27, w = s * 0.5 * k, h = s * (1.25 + 0.16 * sin(t * 9 + L * 2 + seed)) * k, sw = sin(t * 6.5 + L * 1.3 + seed) * s * 0.13 * k;
    g.beginPath(); g.moveTo(x - w, y + h * 0.18); g.bezierCurveTo(x - w * 1.25, y + h * 0.55, x - w * 0.25 + sw, y + h * 0.62, x + sw, y + h); g.bezierCurveTo(x + w * 0.35 + sw * 0.5, y + h * 0.6, x + w * 1.3, y + h * 0.55, x + w, y + h * 0.18); g.bezierCurveTo(x + w * 0.9, y - h * 0.07, x - w * 0.9, y - h * 0.07, x - w, y + h * 0.18); g.fillStyle = cols[L]; g.fill(); } }

// ---------- feijão ----------
// opts: { scale, skin, outfit:'white|blue|grey|green|black|red|brown|yellow|lab'|'#hex', tie, belt, buttons, hair:'none|short|brown|long|tuft', hairColor, beard, hat:'top|cap|helmet|miner|crown|band', hatColor, silhouette, hold:{ R|L: 'cup|sword|hammer|phone|torch|stick|paper|magnifier' } }
export function bean(o = {}) {
  const sil = !!o.silhouette, ink = sil ? '#0b0914' : INK, skin = sil ? ink : o.skin || SKIN, of = OUTFITS[o.outfit || 'white'], bodyC = sil ? ink : of ? of[0] : o.outfit, bodySh = of ? of[1] : 'rgba(0,0,0,0.3)', hairC = sil ? ink : o.hairColor || (o.hair === 'long' ? '#1c1826' : '#6b4226');
  const draw = (g, st, t) => {
    const { pose: q, p } = st, q1 = st.prev || q, R = 0.36, drag = p.drag || [0, 0], turn = clamp(p.turn ?? 0, -1, 1), back = !!p.back, lw = 0.024, br = sin(t * 2.2 + (p.seed ?? 0));
    // secundária: sway do deslocamento no mundo + velocidade vertical do próprio quadril (pulo, comemoração) → cabelo, gravata, chapéu e objeto na mão balançam e passam do ponto
    const sw0 = p.sway || drag, sw = [sw0[0] + (q.hx - q1.hx) * FPS, sw0[1] + (q.hy - q1.hy) * FPS];
    const fr = (z) => { const lean = (z.lean + clamp(drag[0] * 2.5, -7, 7)) * D, sq = z.sq * (1 + clamp(Math.abs(drag[1]) * 0.03, 0, 0.1)) * (1 + br * 0.008), hip = [z.hx + sin(t * 0.9 + (p.seed ?? 0) * 2) * 0.006, STAND + z.hy + br * 0.006]; return { lean, sq, hip, toW: (v) => { const r = rot([v[0], v[1] * sq], -lean); return [hip[0] + r[0], hip[1] + r[1]]; } }; };
    const { lean, sq, hip, toW } = fr(q), F1 = fr(q1), ga = g.globalAlpha;
    // rastro (smear): mão/pé acima de M.SMEAR_SPEED deixa um cometa vetorial na direção contrária — sem filtro de tela
    const smear = (E, E1, r, fill) => { const dx = E[0] - E1[0], dy = E[1] - E1[1], d = Math.hypot(dx, dy), v = d * FPS; if (v < M.SMEAR_SPEED) return; const k = clamp((v - M.SMEAR_SPEED) / 5, 0.3, 1), L = Math.min(d * 1.7, 0.42), ux = dx / d, uy = dy / d, nx = -uy * r, ny = ux * r, tx = E[0] - ux * L, ty = E[1] - uy * L;
      g.save(); g.globalAlpha = ga * 0.55 * k; g.beginPath(); g.moveTo(E[0] + nx, E[1] + ny); g.quadraticCurveTo(E[0] - ux * L * 0.5 + nx * 0.7, E[1] - uy * L * 0.5 + ny * 0.7, tx, ty); g.quadraticCurveTo(E[0] - ux * L * 0.5 - nx * 0.7, E[1] - uy * L * 0.5 - ny * 0.7, E[0] - nx, E[1] - ny); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 0.012; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); g.restore(); };
    // pernas (atrás do corpo)
    const legs = [[-1, q.fL, q.kL, q1.fL], [1, q.fR, q.kR, q1.fR]].map(([s, f, kb, f1]) => { const S = toW([s * HIPJ[0], HIPJ[1]]), r = ik(S, [f[0], f[1] + 0.03], LEG, LEG, kb), E1 = ik(F1.toW([s * HIPJ[0], HIPJ[1]]), [f1[0], f1[1] + 0.03], LEG, LEG, kb).E; return { S, ...r, s, E1 }; });
    legs.forEach((L) => { smear(L.E, L.E1, 0.034, ink); limb(g, L.S, L.J, L.E, 0.03, ink); const dir = Math.abs(turn) > 0.3 ? Math.sign(turn) : L.s * 0.6; g.save(); g.translate(L.E[0] + dir * 0.035, L.E[1] - 0.012); g.rotate(clamp((L.E[1] - 0.03) * 2, 0, 0.8) * -dir); ell(g, 0, 0, 0.075, 0.036); g.fillStyle = ink; g.fill(); g.restore(); });
    // braços: calcula já, desenha atrás ou na frente
    const arms = [[-1, q.hL, q.eL, q.front[0]], [1, q.hR, q.eR, q.front[1]]].map(([s, h, eb, fr]) => { const S = toW([s * SH[0] * (1 - Math.abs(turn) * 0.5), SH[1]]), T = toW(h), r = ik(S, T, ARM, ARM, eb), S1 = F1.toW([s * SH[0] * (1 - Math.abs(turn) * 0.5), SH[1]]), E1 = ik(S1, F1.toW(s < 0 ? q1.hL : q1.hR), ARM, ARM, eb).E; return { S, ...r, s, E1, fr: fr || h[1] > 0.55 }; });  // mão acima do ombro passa na frente da cabeça
    const hand = (A) => { ell(g, A.E[0], A.E[1], 0.043, 0.043); inked(g, skin, 0.017, ink); };
    const held = (A) => { const k = (o.hold || {})[A.s < 0 ? 'L' : 'R'] || (p.hold || {})[A.s < 0 ? 'L' : 'R']; if (!k || !HELD[k]) return; const ang = Math.atan2(A.E[1] - A.J[1], A.E[0] - A.J[0]) - Math.PI / 2 + (p.holdRot ?? 0) * D + clamp(sw[0] * 0.05, -0.3, 0.3), hv = Math.hypot(A.E[0] - A.E1[0], A.E[1] - A.E1[1]) * FPS;
      if (hv > M.SMEAR_SPEED) for (const j of [2, 1]) { g.save(); g.globalAlpha = ga * 0.16 * (3 - j); g.translate(lerp(A.E[0], A.E1[0], j * 0.6), lerp(A.E[1], A.E1[1], j * 0.6)); g.rotate(ang); HELD[k](g, t); g.restore(); }   // objeto na mão deixa fantasmas quando o golpe é rápido
      g.save(); g.translate(A.E[0], A.E[1]); g.rotate(ang); HELD[k](g, t); g.restore(); };
    const drawArm = (A) => { if (!A.fr) held(A); smear(A.E, A.E1, 0.045, skin); limb(g, A.S, A.J, A.E, 0.03, ink); if (A.fr) held(A); hand(A); };
    arms.filter((A) => !A.fr).forEach(drawArm);
    // corpo (feijão)
    g.save(); g.translate(hip[0], hip[1]); g.rotate(-lean); g.scale(1 / Math.sqrt(sq), sq);
    const bw = 0.235, bh = 0.6, bodyPath = () => { g.beginPath(); g.moveTo(-bw * 0.86, bh * 0.9); g.bezierCurveTo(-bw * 1.1, bh * 0.55, -bw * 1.22, bh * 0.12, -bw * 0.8, -0.02); g.bezierCurveTo(-bw * 0.4, -0.085, bw * 0.4, -0.085, bw * 0.8, -0.02); g.bezierCurveTo(bw * 1.22, bh * 0.12, bw * 1.1, bh * 0.55, bw * 0.86, bh * 0.9); g.bezierCurveTo(bw * 0.5, bh * 1.04, -bw * 0.5, bh * 1.04, -bw * 0.86, bh * 0.9); g.closePath(); };
    bodyPath(); g.fillStyle = bodyC; g.fill(); if (!sil) shade(g, bodyPath, 0, bh * 0.5, bh * 0.52, bodySh); bodyPath(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
    if (!sil && !back) {
      if (o.belt !== false) { g.beginPath(); g.moveTo(-bw * 1.08, 0.13); g.quadraticCurveTo(0, 0.085, bw * 1.08, 0.13); g.lineWidth = 0.026; g.strokeStyle = ink; g.stroke(); }
      if (o.buttons !== false && !o.tie) { g.fillStyle = 'rgba(60,50,90,0.35)'; for (const y of [0.24, 0.34, 0.44]) { ell(g, turn * 0.08, y, 0.012, 0.012); g.fill(); } }
      if (o.tie) { const tx = turn * 0.08, tw = sin(t * 3 + (p.seed ?? 0)) * 0.02 - clamp(sw[0] * 0.03, -0.08, 0.08), dy = clamp(sw[1] * 0.06, -0.22, 0.22); g.beginPath(); g.moveTo(tx - 0.035, 0.53); g.quadraticCurveTo(tx - 0.07 + tw, 0.36 - dy, tx + tw * 2.2, 0.2 - dy * 2); g.quadraticCurveTo(tx + 0.085 + tw, 0.37 - dy, tx + 0.035, 0.53); g.closePath(); inked(g, RED, 0.016, ink); ell(g, tx, 0.54, 0.042, 0.036); inked(g, RED, 0.016, ink); } }
    g.restore();
    // cabeça (segue o corpo com leve atraso e dá pop quando a expressão muda)
    const hb = toW([q.head[0] + turn * 0.03, 0.56 + R * 0.92 + q.head[1]]), fa = st.faceAge < 0.2 ? sin(Math.PI * st.faceAge / 0.2) : 0, pop = 1 + 0.05 * fa, pst = 1 + 0.06 * fa, hx = hb[0] - clamp(sw[0] * 0.02, -0.06, 0.06), hy = hb[1] - clamp(sw[1] * 0.012, -0.05, 0.05), tilt = -(q.tilt + (p.tilt || 0)) * D - lean * 0.6;
    g.save(); g.translate(hx, hy); g.rotate(tilt); g.scale(pop / Math.sqrt(sq) / Math.sqrt(pst), pop * sq * pst);   // troca de expressão: incha e estica um instante
    const headPath = () => ell(g, 0, 0, R * 1.06, R * 0.98);
    if (o.hair === 'long' && !sil) { g.beginPath(); g.moveTo(-R * 1.1, R * 0.2); g.bezierCurveTo(-R * 1.3, -R * 0.9, -R * 0.9, -R * 1.5, -R * 0.5 - clamp(sw[0] * 0.05, -0.22, 0.22), -R * 1.5 + clamp(sw[1] * 0.03, -0.1, 0.1)); g.lineTo(R * 0.5 - clamp(sw[0] * 0.05, -0.22, 0.22), -R * 1.5 + clamp(sw[1] * 0.03, -0.1, 0.1)); g.bezierCurveTo(R * 0.9, -R * 1.5, R * 1.3, -R * 0.9, R * 1.1, R * 0.2); g.closePath(); inked(g, hairC, lw, ink); }
    headPath(); g.fillStyle = skin; g.fill(); if (!sil) shade(g, headPath, 0, 0, R, 'rgba(150,110,140,0.34)');
    if (!sil && /short|brown|long/.test(o.hair || '')) { g.save(); headPath(); g.clip(); g.fillStyle = hairC; if (back) g.fillRect(-R * 2, -R * 0.5, R * 4, R * 2); else { g.beginPath(); const hl = R * (o.hair === 'long' ? 0.5 : 0.56); g.moveTo(-R * 1.2, hl); g.bezierCurveTo(-R * 0.6, hl + R * 0.26, R * 0.1 + turn * R * 0.3, hl + R * 0.1, R * 0.35 + turn * R * 0.3, hl + R * 0.02); g.bezierCurveTo(R * 0.7, hl - R * 0.02, R * 1.0, hl - R * 0.1, R * 1.2, hl - R * 0.3); g.lineTo(R * 1.3, R * 1.3); g.lineTo(-R * 1.3, R * 1.3); g.closePath(); g.fill(); g.lineWidth = lw * 0.7; g.strokeStyle = ink; g.stroke(); } g.restore(); }
    if (!sil && o.beard && !back) { g.save(); headPath(); g.clip(); g.beginPath(); const bx = turn * R * 0.42; g.moveTo(-R * 1.3, R * 0.1); g.bezierCurveTo(-R * 0.75, -R * 0.1, bx - R * 0.5, -R * 0.75, bx - R * 0.22, -R * 0.2); g.quadraticCurveTo(bx, -R * 0.08, bx + R * 0.22, -R * 0.2); g.bezierCurveTo(bx + R * 0.5, -R * 0.75, R * 0.75, -R * 0.1, R * 1.3, R * 0.1); g.lineTo(R * 1.3, -R * 1.3); g.lineTo(-R * 1.3, -R * 1.3); g.closePath(); g.fillStyle = hairC; g.fill(); g.lineWidth = lw * 0.7; g.strokeStyle = ink; g.stroke(); g.restore(); }
    headPath(); g.lineWidth = lw * 1.1; g.strokeStyle = ink; g.stroke();
    if (o.hair === 'tuft' && !sil) { g.lineWidth = lw * 0.8; g.lineCap = 'round'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * R * 0.1, R * 0.96); g.quadraticCurveTo(i * R * 0.22 - clamp(sw[0] * 0.03, -0.1, 0.1), R * 1.16, i * R * 0.34 - clamp(sw[0] * 0.06, -0.2, 0.2), R * 1.2 + (i ? 0 : 0.03) - clamp(sw[1] * 0.02, -0.08, 0.08)); g.stroke(); } }
    g.save(); g.scale(1, -1); g.scale(1, -1); drawFace(g, { ...p, turn, back, talkOpen: p.talkOpen }, R, t, sil); g.restore();
    const hc = sil ? ink : o.hatColor; g.save(); if (o.hat && o.hat !== 'band') { g.translate(0, R * 0.7 - clamp(sw[1] * 0.012, -0.05, 0.03)); g.rotate(clamp(sw[0] * 0.03, -0.22, 0.22)); g.translate(0, -R * 0.7); }   // chapéu atrasa e assenta
    if (o.hat === 'top') { g.beginPath(); g.roundRect(-R * 0.62, R * 0.82, R * 1.24, R * 0.95, R * 0.06); inked(g, hc || '#2a2634', lw, ink); g.beginPath(); g.roundRect(-R * 0.62, R * 0.92, R * 1.24, R * 0.14, 0); g.fillStyle = sil ? ink : RED; g.fill(); ell(g, 0, R * 0.82, R * 1.0, R * 0.14); inked(g, hc || '#2a2634', lw, ink); }
    else if (o.hat === 'cap') { g.beginPath(); g.arc(0, R * 0.42, R * 0.98, 0.12, Math.PI - 0.12); g.closePath(); inked(g, hc || '#3f6fc0', lw, ink); g.beginPath(); g.roundRect((turn >= 0 ? 0.2 : -1.5) * R, R * 0.44, R * 1.3, R * 0.14, R * 0.07); inked(g, hc || '#3f6fc0', lw, ink); }
    else if (o.hat === 'helmet') { g.beginPath(); g.arc(0, R * 0.3, R * 1.1, 0, Math.PI); g.closePath(); inked(g, hc || '#9aa2b4', lw, ink); g.beginPath(); g.roundRect(-R * 0.08, -R * 0.2, R * 0.16, R * 0.62, R * 0.04); inked(g, hc || '#9aa2b4', lw * 0.8, ink); }
    else if (o.hat === 'miner') { g.beginPath(); g.arc(0, R * 0.5, R * 1.02, 0, Math.PI); g.closePath(); inked(g, hc || '#f0c030', lw, ink); g.beginPath(); g.roundRect(-R * 1.22, R * 0.4, R * 2.44, R * 0.16, R * 0.06); inked(g, hc || '#f0c030', lw * 0.9, ink); g.beginPath(); g.arc(turn * R * 0.5, R * 0.82, R * 0.2, 0, Math.PI * 2); inked(g, '#fff3b0', lw * 0.8, ink); }
    else if (o.hat === 'crown') { g.beginPath(); g.moveTo(-R * 0.7, R * 0.72); g.lineTo(-R * 0.8, R * 1.4); g.lineTo(-R * 0.36, R * 1.08); g.lineTo(0, R * 1.5); g.lineTo(R * 0.36, R * 1.08); g.lineTo(R * 0.8, R * 1.4); g.lineTo(R * 0.7, R * 0.72); g.closePath(); inked(g, hc || '#f0c040', lw, ink); }
    else if (o.hat === 'band') { g.save(); headPath(); g.clip(); g.fillStyle = hc || RED; g.fillRect(-R * 1.2, R * 0.42, R * 2.4, R * 0.2); g.restore(); headPath(); g.lineWidth = lw * 1.1; g.stroke(); }
    g.restore(); g.restore();
    arms.filter((A) => A.fr).forEach(drawArm);
    const top = [hx, hy + R * (o.hat ? 1.9 : 1.05)];
    return { head: top, face: [hx, hy], mouth: [hx, hy - R * 0.36], chest: toW([0, 0.36]), handL: arms[0].E, handR: arms[1].E, feet: [q.hx, 0], hip, footL: legs[0].E, footR: legs[1].E, headAng: tilt, turn, handAngR: Math.atan2(arms[1].E[1] - arms[1].J[1], arms[1].E[0] - arms[1].J[0]) };
  };
  return { draw, height: 1.75 };
}

// ---------- lagarto (basilisco): corre em pé; p.run 0..1, p.dir ----------
export function lizard(o = {}) {
  const G = o.color || '#58b947', G2 = '#3d8f39', BEL = '#d9eea0';
  const draw = (g, st, t) => { const p = st.p, run = p.run ?? 1, d = p.dir ?? 1, ph = t * 22, bob = Math.abs(sin(ph)) * 0.035 * run, lw = 0.02;
    g.save(); g.scale(d, 1); g.translate(0, bob);
    const hip = [0, 0.3], legs = [0, Math.PI].map((off, i) => { const c = cos(ph + off), s = sin(ph + off); return ik([hip[0] - 0.02, hip[1]], [c * 0.2 * run + 0.02, Math.max(0, s) * 0.14 * run - bob], 0.17, 0.19, -1); });
    const leg = (L) => { limb(g, [hip[0] - 0.02, hip[1]], L.J, L.E, 0.045, INK); limb(g, [hip[0] - 0.02, hip[1]], L.J, L.E, 0.026, G2); g.beginPath(); g.moveTo(L.E[0] - 0.03, L.E[1] + 0.012); g.lineTo(L.E[0] + 0.15, L.E[1] + 0.02); g.lineTo(L.E[0] + 0.13, L.E[1] - 0.02); g.lineTo(L.E[0] - 0.03, L.E[1] - 0.02); g.closePath(); inked(g, G2, 0.014); };
    leg(legs[1]);
    const tw = sin(ph * 0.5) * 0.06 * run; g.beginPath(); g.moveTo(-0.1, 0.4); g.bezierCurveTo(-0.4, 0.42 + tw, -0.6, 0.22 - tw, -0.9, 0.34 + tw * 2); g.bezierCurveTo(-0.6, 0.14 - tw, -0.4, 0.26 + tw, -0.08, 0.24); g.closePath(); inked(g, G, lw);
    const body = () => { g.beginPath(); g.moveTo(-0.14, 0.26); g.bezierCurveTo(-0.2, 0.5, 0.05, 0.74, 0.26, 0.78); g.bezierCurveTo(0.34, 0.8, 0.38, 0.7, 0.32, 0.62); g.bezierCurveTo(0.24, 0.46, 0.14, 0.24, 0.0, 0.2); g.bezierCurveTo(-0.06, 0.18, -0.12, 0.2, -0.14, 0.26); g.closePath(); };
    for (let i = 0; i < 5; i++) { const u = i / 4, x = lerp(-0.1, 0.2, u), y = lerp(0.46, 0.8, u); g.beginPath(); g.moveTo(x - 0.05, y - 0.04); g.lineTo(x - 0.06, y + 0.08 - u * 0.02); g.lineTo(x + 0.03, y + 0.02); g.closePath(); inked(g, G2, 0.014); }
    body(); g.fillStyle = G; g.fill(); g.save(); body(); g.clip(); g.fillStyle = BEL; ell(g, 0.22, 0.4, 0.14, 0.34, -0.5); g.fill(); g.restore(); body(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(0.2, 0.74); g.bezierCurveTo(0.22, 0.92, 0.5, 0.94, 0.6, 0.84); g.bezierCurveTo(0.66, 0.78, 0.6, 0.7, 0.5, 0.7); g.bezierCurveTo(0.4, 0.7, 0.34, 0.66, 0.3, 0.62); g.closePath(); inked(g, G, lw);
    g.beginPath(); g.moveTo(0.22, 0.88); g.lineTo(0.16, 1.02); g.lineTo(0.32, 0.92); g.closePath(); inked(g, G2, 0.014);
    ell(g, 0.42, 0.84, 0.062, 0.066); inked(g, '#fff', 0.014); ell(g, 0.44, 0.84, 0.026, 0.03); g.fillStyle = INK; g.fill();
    g.lineWidth = 0.012; g.strokeStyle = INK; g.beginPath(); g.moveTo(0.5, 0.76); g.quadraticCurveTo(0.56, 0.74, 0.61, 0.78); g.stroke();
    const a = ik([0.2, 0.56], [0.36 + cos(ph) * 0.06 * run, 0.48 + sin(ph) * 0.05 * run], 0.1, 0.1, 1); limb(g, [0.2, 0.56], a.J, a.E, 0.036, INK); limb(g, [0.2, 0.56], a.J, a.E, 0.02, G2);
    leg(legs[0]); g.restore();
    return { head: [0.42 * d, 0.98 + bob], face: [0.42 * d, 0.84 + bob], chest: [0.1 * d, 0.5], feet: [0, 0], footL: [legs[0].E[0] * d, legs[0].E[1]], footR: [legs[1].E[0] * d, legs[1].E[1]], handL: [0, 0.5], handR: [0, 0.5], hip: [0, 0.3] }; };
  return { draw, height: 1.0 };
}

// ---------- toon (v4, 2026-11-27): corpo da ficha do protagonista — PADRÃO do estilo ----------
// Cabeça grande e larga sem pescoço, camiseta em trapézio com mangas quadradas, braços grossos que afinam até punhos grandes, calça em trapézio que
// alarga até a barra, tênis grandes. Mesmas poses/ciclos/ação sobreposta/rosto do feijão (as mãos das poses são remapeadas para o braço mais curto).
// Sombra em UMA faixa (cel), contorno grosso. opts: { skin, shirt|outfit, sleeves:'short|long|none', pants, pantsShape:'flare|straight|shorts', shoes:'sneaker|boot|shoe',
// shoeColor, limbs (cor dos braços/mãos; padrão preto de boneco palito), hands:'fist|skin', hair:'spiky|short|long|curly|bun|tuft|bald', hairColor, glasses:'sun|round|none',
// beard, hat (os do feijão), hatColor, tie, scale (aplicado pelo main.js) }
const TN = { STAND: 0.68, HIPJ: 0.07, SH: [0.17, 0.32], ARM: 0.19, LEG: 0.3, R: 0.31, TOP: 0.37, ANKLE: 0.1, WIDE: 0.08, LW: 0.024 };
const TOON_SHIRTS = { white: '#f4f2f0', blue: '#1546e6', grey: '#8c8a9a', green: '#3f9a4a', black: '#2c2838', red: '#d0303a', brown: '#8a5a34', yellow: '#f0c040', lab: '#fbfbfd', orange: '#f08a24', purple: '#7a48c8', pink: '#f07aa8', teal: '#1f9a9a' };
const darker = (hex, k = 0.72) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'rgba(0,0,0,0.25)'; const n = parseInt(m[1], 16), c = (v) => Math.round(((n >> v) & 255) * k); return `rgb(${c(16)},${c(8)},${c(0)})`; };
const lighter = (hex, k = 0.22) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'rgba(255,255,255,0.2)'; const n = parseInt(m[1], 16), c = (v) => Math.round(((n >> v) & 255) + (255 - ((n >> v) & 255)) * k); return `rgb(${c(16)},${c(8)},${c(0)})`; };
// sombra cel: dentro de path(), pinta a lua crescente que sobra quando a forma é deslocada para a luz (dx, dy)
function cel(g, path, dx, dy, col) { g.save(); path(); g.clip(); g.beginPath(); g.rect(-50, -50, 100, 100); g.save(); g.translate(dx, dy); path(); g.restore(); g.fillStyle = col; g.fill('evenodd'); g.restore(); }
// faixa/tubo afunilado ao longo da curva S→C→E (larguras w0..w1, meia-largura)
function taper(g, S, C, E, w0, w1, n = 10) { const P = [], N = []; for (let i = 0; i <= n; i++) { const u = i / n, b = [(1 - u) * (1 - u) * S[0] + 2 * (1 - u) * u * C[0] + u * u * E[0], (1 - u) * (1 - u) * S[1] + 2 * (1 - u) * u * C[1] + u * u * E[1]],
    d = [2 * (1 - u) * (C[0] - S[0]) + 2 * u * (E[0] - C[0]), 2 * (1 - u) * (C[1] - S[1]) + 2 * u * (E[1] - C[1])], L = Math.hypot(d[0], d[1]) || 1, w = lerp(w0, w1, u); P.push([b[0] - d[1] / L * w, b[1] + d[0] / L * w]); N.push([b[0] + d[1] / L * w, b[1] - d[0] / L * w]); }
  g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); for (let i = N.length - 1; i >= 0; i--) g.lineTo(N[i][0], N[i][1]); g.closePath(); }
const ctrlOf = (S, J, E) => { const mx = (S[0] + E[0]) / 2, my = (S[1] + E[1]) / 2; return [J[0] + (J[0] - mx) * 0.55, J[1] + (J[1] - my) * 0.55]; };
// polígono de 2 segmentos com larguras nas juntas (calça): S → J → E, meia-larguras a, b, c; normal média no joelho
function segs(S, J, E, a, b, c) { const n = (P, Q) => { const dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; }, n1 = n(S, J), n2 = n(J, E), nj = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2], k = Math.hypot(nj[0], nj[1]) || 1;
  const m = [nj[0] / k, nj[1] / k]; return { L: [[S[0] + n1[0] * a, S[1] + n1[1] * a], [J[0] + m[0] * b, J[1] + m[1] * b], [E[0] + n2[0] * c, E[1] + n2[1] * c]], R: [[S[0] - n1[0] * a, S[1] - n1[1] * a], [J[0] - m[0] * b, J[1] - m[1] * b], [E[0] - n2[0] * c, E[1] - n2[1] * c]], n2 }; }
// cabelo espetado da ficha (pontos em unidades de R; origem = centro da cabeça). [x, y] ou [x, y, cx, cy] = quadrática.
const SPK_TOP = [[-1.44, 1.01], [-1.07, 1.15], [-1.17, 1.40], [-0.80, 1.41], [-0.86, 1.76], [0.0, 1.54], [0.11, 1.95], [0.58, 1.45, 0.44, 1.75], [0.95, 1.66], [0.97, 1.25], [1.38, 1.30], [1.19, 0.91], [1.44, 0.83], [1.15, 0.65], [1.31, 0.39], [1.05, 0.43]];
const SPK_FRONT = [[1.0, 0.12], [0.86, 0.42], [0.62, 0.6], [0.3, 0.74], [0.05, 0.62], [-0.2, 0.72], [-0.55, 0.6], [-0.82, 0.48], [-0.96, 0.16], [-1.1, 0.45], [-1.3, 0.42], [-1.2, 0.6], [-1.4, 0.68], [-1.11, 0.80]];
const SPK_BACK = [[1.22, 0.1], [1.4, -0.1], [1.1, -0.26], [1.22, -0.5], [0.86, -0.58], [0.5, -0.84, 0.8, -0.8], [-0.5, -0.84, 0, -1.0], [-0.86, -0.58, -0.8, -0.8], [-1.22, -0.5], [-1.1, -0.26], [-1.4, -0.1], [-1.22, 0.1], [-1.37, 0.65], [-1.11, 0.80]];
const SPK_SPLIT = [[-1.6, 0.99], [-1.36, 0.99], [-0.58, 0.91], [-0.82, 0.75], [-0.76, 0.66], [-0.55, 0.76], [-0.07, 0.61], [-0.02, 0.98], [0.54, 0.74], [0.67, 0.99], [0.86, 0.73], [1.30, 1.24], [1.6, 1.24], [1.6, 2.3], [-1.6, 2.3]];
const SPK_FACETS = [[[-0.80, 1.38], [-0.52, 0.93], [-0.70, 1.36]], [[0.15, 1.85], [0.55, 1.32], [0.30, 1.40]], [[0.95, 1.58], [0.80, 1.02], [0.90, 1.05]], [[-1.36, 0.98], [-0.84, 0.74], [-0.95, 0.86]]];
function spkXf(R, turn, sw) { const ox = turn * 0.1, at = Math.abs(turn), bx = clamp(-sw[0] * 0.04, -0.06, 0.06) / R, by = clamp(-sw[1] * 0.02, -0.04, 0.04) / R;
  return (x, y) => { const near = x * turn > 0, kx = 1.02 * (near ? 1 - at * 0.3 : 1 - at * 0.04); if (near && y < 0.66) y += at * 0.6 * (0.66 - y); const k = clamp((y - 0.45) / 1.5); return [(x * kx + ox + bx * k) * R, (y * 0.94 + 0.1 + by * k) * R]; }; }
function polyR(g, P, xf, start) { for (let i = 0; i < P.length; i++) { const q = P[i], a = xf(q[0], q[1]); if (start && i === 0) g.moveTo(a[0], a[1]); else if (q.length > 2) { const c = xf(q[2], q[3]); g.quadraticCurveTo(c[0], c[1], a[0], a[1]); } else g.lineTo(a[0], a[1]); } }

export function toon(o = {}) {
  const sil = !!o.silhouette, ink = sil ? '#0b0914' : INK, K = 1, R = TN.R, lw = TN.LW;
  const skin = sil ? ink : o.skin || SKIN, skinSh = sil ? ink : darker(o.skin || SKIN, 0.86);
  const shirt = sil ? ink : o.shirt || TOON_SHIRTS[o.outfit] || (o.outfit && o.outfit[0] === '#' ? o.outfit : TOON_SHIRTS.white), shirtSh = sil ? ink : darker(shirt, 0.74);
  const pants = sil ? ink : o.pants || '#262230', pantsSh = sil ? ink : darker(pants, 0.62), pantsHi = sil ? ink : lighter(pants, 0.14);
  const limbs = sil ? ink : o.limbs || (o.hands === 'skin' ? skin : '#221f2a'), limbsHi = sil ? ink : lighter(limbs, 0.12);
  const hairC = sil ? ink : o.hairColor || (o.hair === 'spiky' || !o.hair ? '#141018' : '#5a3a22'), shoeC = sil ? ink : o.shoeColor || '#1e1b25';
  const hair = o.hair || 'short', shape = o.pantsShape || 'flare';
  const draw = (g, st, t) => {
    const { pose: q, p } = st, q1 = st.prev || q, drag = p.drag || [0, 0], turn = clamp(p.turn ?? 0, -1, 1), back = !!p.back, br = sin(t * 2.2 + (p.seed ?? 0)), at = Math.abs(turn);
    const sw0 = p.sway || drag, sw = [sw0[0] + (q.hx - q1.hx) * FPS, sw0[1] + (q.hy - q1.hy) * FPS], ga = g.globalAlpha;
    if (K !== 1) { g.save(); g.scale(K, K); }
    const fr = (z) => { const lean = (z.lean + clamp(drag[0] * 2.5, -7, 7)) * D, sq = z.sq * (1 + clamp(Math.abs(drag[1]) * 0.03, 0, 0.1)) * (1 + br * 0.008), hip = [z.hx + sin(t * 0.9 + (p.seed ?? 0) * 2) * 0.006, TN.STAND + z.hy * 0.9 + br * 0.006];
      return { lean, sq, hip, toW: (v) => { const r = rot([v[0], v[1] * sq], -lean); return [hip[0] + r[0], hip[1] + r[1]]; } }; };
    const { lean, sq, hip, toW } = fr(q), F1 = fr(q1);
    // mãos das poses (feitas para o braço longo do feijão) → braço curto do toon: mesmo rumo a partir do ombro, distância × 0.6
    const shX = (s) => s * TN.SH[0] * (1 - at * 0.45);
    const handT = (s, h) => { const low = clamp((0.4 - h[1]) / 0.4); return [shX(s) + (h[0] - s * 0.2) * 0.6 + s * 0.1 * low * (1 - at * 0.7), TN.SH[1] + (h[1] - 0.44) * 0.6]; };   // mão baixa fica ao lado do tronco (ficha)
    const foot = (s, f) => [f[0] + s * TN.WIDE * (1 - at * 0.6), f[1] + TN.ANKLE];
    const smear = (E, E1, r, fill) => { const dx = E[0] - E1[0], dy = E[1] - E1[1], d = Math.hypot(dx, dy), v = d * FPS; if (v < M.SMEAR_SPEED) return; const k = clamp((v - M.SMEAR_SPEED) / 5, 0.3, 1), L = Math.min(d * 1.7, 0.42), ux = dx / d, uy = dy / d, nx = -uy * r, ny = ux * r, tx = E[0] - ux * L, ty = E[1] - uy * L;
      g.save(); g.globalAlpha = ga * 0.55 * k; g.beginPath(); g.moveTo(E[0] + nx, E[1] + ny); g.quadraticCurveTo(E[0] - ux * L * 0.5 + nx * 0.7, E[1] - uy * L * 0.5 + ny * 0.7, tx, ty); g.quadraticCurveTo(E[0] - ux * L * 0.5 - nx * 0.7, E[1] - uy * L * 0.5 - ny * 0.7, E[0] - nx, E[1] - ny); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 0.012; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); g.restore(); };
    // ---- pernas (calça em trapézio) e tênis ----
    const legs = [[-1, q.fL, q.kL, q1.fL], [1, q.fR, q.kR, q1.fR]].map(([s, f, kb, f1]) => { const S = toW([s * TN.HIPJ, 0.02]), r = ik(S, foot(s, f), TN.LEG, TN.LEG, kb), E1 = ik(F1.toW([s * TN.HIPJ, 0.02]), foot(s, f1), TN.LEG, TN.LEG, kb).E; return { S, ...r, s, E1 }; });
    const shoe = (L) => { const E = L.E, dir = at > 0.3 ? Math.sign(turn) : L.s, k = at > 0.3 ? 1 : 0.82, lift = clamp((E[1] - TN.ANKLE - 0.03) * 2, 0, 0.8);
      g.save(); g.translate(E[0] + dir * 0.07, E[1] - TN.ANKLE + 0.002); g.rotate(lift * -dir); g.scale(dir * k * 1.3, 1.3);
      const sole = () => { g.beginPath(); g.moveTo(-0.115, 0.032); g.lineTo(-0.122, -0.004); g.quadraticCurveTo(-0.122, -0.02, -0.1, -0.02); g.lineTo(0.13, -0.02); g.quadraticCurveTo(0.162, -0.02, 0.16, 0.012); g.lineTo(0.152, 0.032); g.closePath(); };
      const boot = o.shoes === 'boot', upper = () => { g.beginPath(); g.moveTo(-0.115, 0.03); if (boot) { g.lineTo(-0.11, 0.2); g.lineTo(0.03, 0.2); g.lineTo(0.04, 0.1); } else g.bezierCurveTo(-0.12, 0.1, -0.06, 0.135, -0.02, 0.13); g.bezierCurveTo(0.04, 0.12, 0.07, 0.09, 0.11, 0.075); g.bezierCurveTo(0.15, 0.065, 0.162, 0.045, 0.152, 0.03); g.closePath(); };
      sole(); g.fillStyle = sil ? ink : o.shoes === 'shoe' || boot ? '#3a2a22' : '#f6f4fa'; g.fill(); g.lineWidth = lw * 0.75; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke();
      if (!sil && o.shoes !== 'shoe' && !boot) { g.fillStyle = '#c7bfdc'; g.fillRect(-0.105, -0.013, 0.25, 0.011); }
      upper(); g.fillStyle = sil ? ink : boot ? '#5a3a24' : shoeC; g.fill();
      if (!sil && (o.shoes || 'sneaker') === 'sneaker') { g.save(); upper(); g.clip(); g.beginPath(); g.ellipse(0.152, 0.03, 0.066, 0.05, 0, 0, TAU); g.fillStyle = '#f6f4fa'; g.fill(); g.lineWidth = lw * 0.55; g.strokeStyle = ink; g.stroke(); g.restore();
        g.strokeStyle = '#f6f4fa'; g.lineWidth = 0.013; g.lineCap = 'round'; g.beginPath(); for (const [x, y] of [[-0.005, 0.112], [0.03, 0.098], [0.062, 0.084]]) { g.moveTo(x - 0.018, y - 0.008); g.lineTo(x + 0.02, y + 0.012); } g.stroke(); }
      upper(); g.lineWidth = lw * 0.75; g.strokeStyle = ink; g.stroke(); g.restore(); };
    const leg = (L) => { const sh = shape === 'shorts', w = shape === 'straight' ? [0.062, 0.058, 0.064] : sh ? [0.1, 0.1, 0.1] : [0.1, 0.118, 0.152];
      if (sh) { taper(g, L.J, ctrlOf(L.J, lerp2(L.J, L.E, 0.5), L.E), L.E, 0.04, 0.034); g.fillStyle = limbs; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = ink; g.stroke(); }
      const E = sh ? lerp2(L.S, L.J, 1.08) : [L.E[0], L.E[1] - 0.02], P = segs(L.S, sh ? lerp2(L.S, L.J, 0.55) : L.J, E, ...w), path = () => { g.beginPath(); g.moveTo(...P.L[0]); g.lineTo(...P.L[1]); g.lineTo(...P.L[2]); g.lineTo(...P.R[2]); g.lineTo(...P.R[1]); g.lineTo(...P.R[0]); g.closePath(); };
      path(); g.fillStyle = pants; g.fill();
      if (!sil) { g.save(); path(); g.clip(); g.beginPath(); g.moveTo(...lerp2(P.L[0], P.R[0], L.s > 0 ? 0.62 : 0.0)); g.lineTo(...lerp2(P.L[1], P.R[1], L.s > 0 ? 0.6 : 0)); g.lineTo(...lerp2(P.L[2], P.R[2], L.s > 0 ? 0.55 : 0)); g.lineTo(...lerp2(P.L[2], P.R[2], L.s > 0 ? 1 : 0.32)); g.lineTo(...lerp2(P.L[1], P.R[1], L.s > 0 ? 1 : 0.3)); g.lineTo(...lerp2(P.L[0], P.R[0], L.s > 0 ? 1 : 0.28)); g.closePath(); g.fillStyle = pantsSh; g.fill();
        if (!sh) { g.strokeStyle = pantsHi; g.lineWidth = 0.011; g.lineCap = 'round'; const a = lerp2(P.L[2], P.R[2], 0.5), u = P.n2; g.beginPath(); g.moveTo(a[0] - u[0] * 0.08 + (L.E[0] - L.J[0]) * -0.25, a[1] - u[1] * 0.08 + (L.E[1] - L.J[1]) * -0.25); g.lineTo(a[0] + u[0] * 0.02 + (L.E[0] - L.J[0]) * -0.14, a[1] + u[1] * 0.02 + (L.E[1] - L.J[1]) * -0.14); g.lineTo(a[0] + u[0] * 0.07 + (L.E[0] - L.J[0]) * -0.22, a[1] + u[1] * 0.07 + (L.E[1] - L.J[1]) * -0.22); g.stroke(); }
        g.restore(); }
      path(); g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); };
    legs.forEach((L) => smear(L.E, L.E1, 0.05, pants));
    legs.forEach((L) => { if (shape === 'shorts') leg(L); shoe(L); if (shape !== 'shorts') leg(L); });
    // ---- braços (afinam até o punho), mangas e punhos ----
    const arms = [[-1, q.hL, q.eL, q.front[0], q1.hL], [1, q.hR, q.eR, q.front[1], q1.hR]].map(([s, h, eb, f, h1]) => { const S = toW([shX(s), TN.SH[1]]), r = ik(S, toW(handT(s, h)), TN.ARM, TN.ARM, eb), E1 = ik(F1.toW([shX(s), TN.SH[1]]), F1.toW(handT(s, h1)), TN.ARM, TN.ARM, eb).E; return { S, ...r, s, E1, fr: f || h[1] > 0.55 }; });
    const held = (A) => { const k = (o.hold || {})[A.s < 0 ? 'L' : 'R'] || (p.hold || {})[A.s < 0 ? 'L' : 'R']; if (!k || !HELD[k]) return; const ang = Math.atan2(A.E[1] - A.J[1], A.E[0] - A.J[0]) - Math.PI / 2 + (p.holdRot ?? 0) * D + clamp(sw[0] * 0.05, -0.3, 0.3), hv = Math.hypot(A.E[0] - A.E1[0], A.E[1] - A.E1[1]) * FPS;
      if (hv > M.SMEAR_SPEED) for (const j of [2, 1]) { g.save(); g.globalAlpha = ga * 0.16 * (3 - j); g.translate(lerp(A.E[0], A.E1[0], j * 0.6), lerp(A.E[1], A.E1[1], j * 0.6)); g.rotate(ang); HELD[k](g, t); g.restore(); }
      g.save(); g.translate(A.E[0], A.E[1]); g.rotate(ang); HELD[k](g, t); g.restore(); };
    const arm = (A) => { const C = ctrlOf(A.S, A.J, A.E); taper(g, A.S, C, A.E, 0.07, 0.05); g.fillStyle = limbs; g.fill(); g.lineWidth = lw * 0.9; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke();
      if (!sil) { g.save(); taper(g, A.S, C, A.E, 0.062, 0.042); g.clip(); g.translate(0.026 * -A.s, 0.01); taper(g, A.S, C, A.E, 0.03, 0.022); g.fillStyle = limbsHi; g.fill(); g.restore(); } };
    const sleeve = (A) => { if (o.sleeves === 'none') return; const long = o.sleeves === 'long'; if (long) { const C = ctrlOf(A.S, A.J, A.E); taper(g, A.S, C, lerp2(A.J, A.E, 0.75), 0.078, 0.06); g.fillStyle = shirt; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); return; }
      const dx = A.J[0] - A.S[0], dy = A.J[1] - A.S[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, nx = -uy, ny = ux, L = 0.16, w0 = 0.075, w1 = 0.092;
      const S = [A.S[0] - ux * 0.05, A.S[1] - uy * 0.05], E = [A.S[0] + ux * L, A.S[1] + uy * L], path = () => { g.beginPath(); g.moveTo(S[0] + nx * w0, S[1] + ny * w0); g.lineTo(E[0] + nx * w1, E[1] + ny * w1); g.lineTo(E[0] - nx * w1, E[1] - ny * w1); g.lineTo(S[0] - nx * w0, S[1] - ny * w0); g.quadraticCurveTo(S[0] - ux * 0.07, S[1] - uy * 0.07, S[0] + nx * w0, S[1] + ny * w0); g.closePath(); };
      path(); g.fillStyle = shirt; g.fill(); if (!sil) cel(g, path, 0.03 * -A.s, 0.02, shirtSh); path(); g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); };
    const hand = (A) => { const ang = Math.atan2(A.E[1] - A.J[1], A.E[0] - A.J[0]); g.save(); g.translate(A.E[0], A.E[1]); g.rotate(ang);
      const path = () => { g.beginPath(); g.ellipse(0.024, 0, 0.085, 0.077, 0, 0, TAU); }; path(); g.fillStyle = limbs; g.fill(); if (!sil) cel(g, path, -0.02, 0.02 * A.s, darker(o.limbs || (o.hands === 'skin' ? (o.skin || SKIN) : '#221f2a'), 0.75)); path(); g.lineWidth = lw * 0.85; g.strokeStyle = ink; g.stroke();
      if (!sil) { g.lineCap = 'round'; g.strokeStyle = o.hands === 'skin' ? darker(o.skin || SKIN, 0.7) : limbsHi; g.lineWidth = 0.009; g.beginPath(); for (const y of [-0.026, 0.004, 0.032]) { g.moveTo(0.07, y * A.s); g.lineTo(0.092, y * A.s); } g.stroke(); }
      g.restore(); };
    const drawArm = (A, withSleeve) => { if (!A.fr) held(A); smear(A.E, A.E1, 0.06, limbs); arm(A); if (A.fr) held(A); hand(A); if (withSleeve) sleeve(A); };
    arms.filter((A) => !A.fr).forEach((A) => drawArm(A, false));
    // ---- tronco: camiseta em trapézio (mais larga embaixo), cantos arredondados ----
    g.save(); g.translate(hip[0], hip[1]); g.rotate(-lean); g.scale(1 / Math.sqrt(sq), sq);
    const kx = 1 - at * 0.22, tx = turn * 0.04, b0 = 0.19 * kx, b1 = 0.165 * kx, y0 = -0.035, y1 = TN.TOP, rr = 0.05;
    const torso = () => { g.beginPath(); g.moveTo(tx - b0 + rr * 0.4, y0); g.lineTo(tx + b0 - rr * 0.4, y0); g.quadraticCurveTo(tx + b0 + 0.004, y0, tx + b0, y0 + rr); g.lineTo(tx + b1, y1 - rr); g.quadraticCurveTo(tx + b1, y1, tx + b1 - rr, y1 + 0.004);
      g.lineTo(tx - b1 + rr, y1 + 0.004); g.quadraticCurveTo(tx - b1, y1, tx - b1, y1 - rr); g.lineTo(tx - b0, y0 + rr); g.quadraticCurveTo(tx - b0 - 0.004, y0, tx - b0 + rr * 0.4, y0); g.closePath(); };
    torso(); g.fillStyle = shirt; g.fill();
    if (!sil) { cel(g, torso, 0.075, 0.03, shirtSh); g.save(); torso(); g.clip(); g.strokeStyle = shirtSh; g.lineWidth = 0.012; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx + b1 * 0.45, y1 - 0.05); g.quadraticCurveTo(tx + b1 * 0.3, 0.2, tx + b0 * 0.55, y0 + 0.02); g.stroke(); g.restore(); }
    torso(); g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke();
    if (!sil && !back) { // gola com um pedaço de pescoço
      g.beginPath(); g.moveTo(tx - 0.07, y1); g.quadraticCurveTo(tx, y1 - 0.075, tx + 0.07, y1); g.closePath(); g.fillStyle = skinSh; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = ink; g.stroke();
      if (o.tie) { const tw = sin(t * 3 + (p.seed ?? 0)) * 0.02 - clamp(sw[0] * 0.03, -0.08, 0.08), dy = clamp(sw[1] * 0.06, -0.2, 0.2); g.beginPath(); g.moveTo(tx - 0.03, y1 - 0.05); g.quadraticCurveTo(tx - 0.06 + tw, 0.2 - dy, tx + tw * 2.2, 0.06 - dy * 2); g.quadraticCurveTo(tx + 0.075 + tw, 0.2 - dy, tx + 0.03, y1 - 0.05); g.closePath(); inked(g, RED, 0.016, ink); ell(g, tx, y1 - 0.045, 0.036, 0.03); inked(g, RED, 0.016, ink); } }
    g.restore();
    arms.filter((A) => !A.fr).forEach((A) => sleeve(A));
    // ---- cabeça grande e larga, encostada no tronco ----
    const RX = R * 1.12, RY = R * 0.93;
    const hb = toW([q.head[0] * 0.8 + turn * 0.03, TN.TOP + RY - 0.035 + q.head[1] * 0.8]), fa = st.faceAge < 0.2 ? sin(Math.PI * st.faceAge / 0.2) : 0, pop = 1 + 0.05 * fa, pst = 1 + 0.06 * fa,
      hx = hb[0] - clamp(sw[0] * 0.02, -0.06, 0.06), hy = hb[1] - clamp(sw[1] * 0.012, -0.05, 0.05), tilt = -(q.tilt + (p.tilt || 0)) * D - lean * 0.6;
    g.save(); g.translate(hx, hy); g.rotate(tilt); g.scale(pop / Math.sqrt(sq) / Math.sqrt(pst), pop * sq * pst);
    const headPath = () => ell(g, 0, 0, RX, RY);
    if (hair === 'long' && !sil) { g.beginPath(); g.moveTo(-RX * 1.05, R * 0.25); g.bezierCurveTo(-RX * 1.25, -R * 0.9, -RX * 0.9, -R * 1.45, -RX * 0.5 - clamp(sw[0] * 0.05, -0.22, 0.22), -R * 1.45 + clamp(sw[1] * 0.03, -0.1, 0.1)); g.lineTo(RX * 0.5 - clamp(sw[0] * 0.05, -0.22, 0.22), -R * 1.45 + clamp(sw[1] * 0.03, -0.1, 0.1)); g.bezierCurveTo(RX * 0.9, -R * 1.45, RX * 1.25, -R * 0.9, RX * 1.05, R * 0.25); g.closePath(); inked(g, hairC, lw, ink); }
    if (hair === 'bun' && !sil) { ell(g, -turn * R * 0.3, RY + R * 0.28, R * 0.36, R * 0.3); inked(g, hairC, lw, ink); }
    headPath(); g.fillStyle = skin; g.fill(); if (!sil) cel(g, headPath, R * 0.16, R * 0.12, skinSh);
    if (!sil && /short|long|bun/.test(hair)) { g.save(); headPath(); g.clip(); g.fillStyle = hairC; if (back) g.fillRect(-R * 2, -R * 0.55, R * 4, R * 2); else { g.beginPath(); const hl = R * (hair === 'long' ? 0.5 : 0.56); g.moveTo(-R * 1.3, hl); g.bezierCurveTo(-R * 0.6, hl + R * 0.26, R * 0.1 + turn * R * 0.3, hl + R * 0.1, R * 0.35 + turn * R * 0.3, hl + R * 0.02); g.bezierCurveTo(R * 0.7, hl - R * 0.02, R * 1.0, hl - R * 0.1, R * 1.3, hl - R * 0.3); g.lineTo(R * 1.4, R * 1.3); g.lineTo(-R * 1.4, R * 1.3); g.closePath(); g.fill(); g.lineWidth = lw * 0.7; g.strokeStyle = ink; g.stroke(); } g.restore(); }
    if (!sil && o.beard && !back) { g.save(); headPath(); g.clip(); g.beginPath(); const bx = turn * R * 0.42; g.moveTo(-R * 1.4, R * 0.1); g.bezierCurveTo(-R * 0.8, -R * 0.1, bx - R * 0.5, -R * 0.75, bx - R * 0.22, -R * 0.2); g.quadraticCurveTo(bx, -R * 0.08, bx + R * 0.22, -R * 0.2); g.bezierCurveTo(bx + R * 0.5, -R * 0.75, R * 0.8, -R * 0.1, R * 1.4, R * 0.1); g.lineTo(R * 1.4, -R * 1.3); g.lineTo(-R * 1.4, -R * 1.3); g.closePath(); g.fillStyle = hairC; g.fill(); g.lineWidth = lw * 0.7; g.strokeStyle = ink; g.stroke(); g.restore(); }
    headPath(); g.lineWidth = lw * 1.1; g.strokeStyle = ink; g.stroke();
    if (hair === 'curly' && !sil) { const n = 9; g.beginPath(); for (let i = 0; i <= n; i++) { const a = Math.PI * (0.05 + 0.9 * i / n), x = cos(a) * RX * 1.05, y = sin(a) * RY * 1.08 + R * 0.08; g.moveTo(x + R * 0.2, y); g.arc(x, y, R * 0.2, 0, TAU); } inked(g, hairC, lw * 0.9, ink); }
    if (hair === 'tuft' && !sil) { g.lineWidth = lw * 0.8; g.lineCap = 'round'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * R * 0.1, RY * 0.98); g.quadraticCurveTo(i * R * 0.22 - clamp(sw[0] * 0.03, -0.1, 0.1), RY + R * 0.2, i * R * 0.34 - clamp(sw[0] * 0.06, -0.2, 0.2), RY + R * 0.24 - clamp(sw[1] * 0.02, -0.08, 0.08)); g.stroke(); } }
    if (hair === 'spiky') { const xf = spkXf(R, turn, sw), path = () => { g.beginPath(); polyR(g, SPK_TOP, xf, true); polyR(g, back ? SPK_BACK : SPK_FRONT, xf, false); g.closePath(); };
      path(); g.fillStyle = hairC; g.fill();
      if (!sil) { g.save(); path(); g.clip(); g.beginPath(); polyR(g, SPK_SPLIT, xf, true); g.closePath(); g.fillStyle = lighter(o.hairColor || '#141018', 0.07); g.fill(); g.fillStyle = lighter(o.hairColor || '#141018', 0.14); for (const F of SPK_FACETS) { g.beginPath(); polyR(g, F, xf, true); g.closePath(); g.fill(); } g.restore(); }
      path(); g.lineWidth = lw * 1.1; g.strokeStyle = ink; g.lineJoin = 'miter'; g.miterLimit = 3; g.stroke(); g.lineJoin = 'round'; }
    const gl = o.glasses && o.glasses !== 'none' && !back;
    const round = gl && o.glasses === 'round';
    drawFace(g, { ...p, turn, back, talkOpen: p.talkOpen, brows: gl && !round ? false : p.brows }, R, t, sil);
    if (round && !sil) { // óculos redondos de grau: lentes centradas nos olhos (mesmas contas do drawFace), aro fino, sobrancelhas do rosto por cima
      const lk = p.look || [0, 0], fx = turn * R * 0.42 + lk[0] * R * 0.06, ey = R * 0.12 + lk[1] * R * 0.05, ex = R * 0.34 * (1 - Math.abs(turn) * 0.25), rr = R * 0.235, flw = lw * 0.75;
      const cxs = [-1, 1].map((s) => { const far = s * turn < 0 ? 1 - Math.abs(turn) * 0.3 : 1; return [s, fx + s * ex * far, far]; });
      g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
      for (const [s, cx, far] of cxs) { ell(g, cx, ey, rr * far, rr); g.fillStyle = 'rgba(210,235,255,0.22)'; g.fill();
        g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = R * 0.035; g.beginPath(); g.arc(cx, ey, rr * 0.7 * far, 0.35 * Math.PI, 0.6 * Math.PI); g.stroke(); g.restore();
        ell(g, cx, ey, rr * far, rr); g.lineWidth = flw; g.strokeStyle = ink; g.stroke(); }
      const [, xl, fl] = cxs[0], [, xr, fr] = cxs[1]; g.lineWidth = flw; g.strokeStyle = ink;
      g.beginPath(); g.moveTo(xl + rr * fl, ey + R * 0.02); g.quadraticCurveTo((xl + xr) / 2, ey + R * 0.09, xr - rr * fr, ey + R * 0.02); g.stroke();
      g.beginPath(); if (turn > -0.6) { g.moveTo(xl - rr * fl, ey + R * 0.04); g.lineTo(-RX * 0.97, ey + R * 0.1); } if (turn < 0.6) { g.moveTo(xr + rr * fr, ey + R * 0.04); g.lineTo(RX * 0.97, ey + R * 0.1); } g.stroke();
      g.restore(); }
    else if (gl) { // óculos por cima dos olhos; sobrancelhas aparecem acima da armação
      const fx = turn * R * 0.42, ey = R * 0.06, ex = R * 0.42 * (1 - at * 0.25), lift = /shock|big/.test(p.eyes || '') ? R * 0.1 : 0;
      g.save(); g.translate(0, lift); g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = lw * 1.1; g.strokeStyle = ink; g.beginPath();
      if (turn > -0.6) { g.moveTo(fx - ex - R * 0.3, ey + R * 0.17); g.lineTo(-RX * 0.98, ey + R * 0.2); } if (turn < 0.6) { g.moveTo(fx + ex + R * 0.3, ey + R * 0.17); g.lineTo(RX * 0.98, ey + R * 0.2); } g.stroke();
      for (const s of [-1, 1]) { const far = s * turn < 0 ? 1 - at * 0.35 : 1, cx = fx + s * ex * far, w = R * 0.42 * far, top = ey + R * 0.24, bot = ey - R * 0.27;
        g.beginPath(); if (o.glasses === 'round') ell(g, cx, ey, w * 0.85, R * 0.22); else { g.moveTo(cx - s * w * 0.95, top); g.lineTo(cx + s * w * 1.1, top + R * 0.02); g.quadraticCurveTo(cx + s * w * 1.12, bot + R * 0.06, cx + s * w * 0.5, bot); g.quadraticCurveTo(cx - s * w * 0.65, bot - R * 0.02, cx - s * w * 0.95, top - R * 0.14); g.closePath(); }
        g.fillStyle = sil ? ink : o.glasses === 'round' ? 'rgba(200,230,255,0.35)' : '#26242e'; g.fill();
        if (!sil) { g.save(); g.clip(); g.strokeStyle = o.glasses === 'round' ? 'rgba(255,255,255,0.7)' : '#77748a'; g.lineCap = 'butt'; g.lineWidth = R * 0.08; g.beginPath(); g.moveTo(cx - w * 0.3, bot); g.lineTo(cx + w * 0.2, top); g.stroke(); g.lineWidth = R * 0.04; g.beginPath(); g.moveTo(cx + w * 0.05, bot); g.lineTo(cx + w * 0.55, top); g.stroke(); g.restore(); }
        g.lineWidth = lw * 1.15; g.strokeStyle = ink; g.stroke(); }
      g.lineWidth = lw * 1.5; g.beginPath(); g.moveTo(fx - ex * 0.55, ey + R * 0.2); g.lineTo(fx + ex * 0.55, ey + R * 0.2); g.stroke();
      if (p.brows !== false && !sil) { const b = p.brow ?? 0; g.lineWidth = lw * 1.7; for (const s of [-1, 1]) { const cx = fx + s * ex, by = ey + R * 0.34 + (s > 0 ? R * 0.03 : 0); g.beginPath(); g.moveTo(cx - s * R * 0.2, by - b * R * 0.12 * s * -1 + (s > 0 ? -R * 0.05 : 0)); g.lineTo(cx + s * R * 0.16, by + b * R * 0.1 + (s > 0 ? R * 0.04 : 0)); g.stroke(); } }
      g.restore(); }
    const hc = sil ? ink : o.hatColor; g.save(); if (o.hat && o.hat !== 'band') { g.translate(0, RY * 0.76 - clamp(sw[1] * 0.012, -0.05, 0.03)); g.rotate(clamp(sw[0] * 0.03, -0.22, 0.22)); g.scale(1.08, 1); g.translate(0, -R * 0.7); }
    if (o.hat === 'top') { g.beginPath(); g.roundRect(-R * 0.62, R * 0.82, R * 1.24, R * 0.95, R * 0.06); inked(g, hc || '#2a2634', lw, ink); g.beginPath(); g.roundRect(-R * 0.62, R * 0.92, R * 1.24, R * 0.14, 0); g.fillStyle = sil ? ink : RED; g.fill(); ell(g, 0, R * 0.82, R * 1.0, R * 0.14); inked(g, hc || '#2a2634', lw, ink); }
    else if (o.hat === 'cap') { g.beginPath(); g.arc(0, R * 0.42, R * 0.98, 0.12, Math.PI - 0.12); g.closePath(); inked(g, hc || '#3f6fc0', lw, ink); g.beginPath(); g.roundRect((turn >= 0 ? 0.2 : -1.5) * R, R * 0.44, R * 1.3, R * 0.14, R * 0.07); inked(g, hc || '#3f6fc0', lw, ink); }
    else if (o.hat === 'helmet') { g.beginPath(); g.arc(0, R * 0.3, R * 1.1, 0, Math.PI); g.closePath(); inked(g, hc || '#9aa2b4', lw, ink); }
    else if (o.hat === 'miner') { g.beginPath(); g.arc(0, R * 0.5, R * 1.02, 0, Math.PI); g.closePath(); inked(g, hc || '#f0c030', lw, ink); g.beginPath(); g.roundRect(-R * 1.22, R * 0.4, R * 2.44, R * 0.16, R * 0.06); inked(g, hc || '#f0c030', lw * 0.9, ink); g.beginPath(); g.arc(turn * R * 0.5, R * 0.82, R * 0.2, 0, Math.PI * 2); inked(g, '#fff3b0', lw * 0.8, ink); }
    else if (o.hat === 'crown') { g.beginPath(); g.moveTo(-R * 0.7, R * 0.72); g.lineTo(-R * 0.8, R * 1.4); g.lineTo(-R * 0.36, R * 1.08); g.lineTo(0, R * 1.5); g.lineTo(R * 0.36, R * 1.08); g.lineTo(R * 0.8, R * 1.4); g.lineTo(R * 0.7, R * 0.72); g.closePath(); inked(g, hc || '#f0c040', lw, ink); }
    else if (o.hat === 'band') { g.save(); headPath(); g.clip(); g.fillStyle = hc || RED; g.fillRect(-RX * 1.2, RY * 0.42, RX * 2.4, R * 0.2); g.restore(); headPath(); g.lineWidth = lw * 1.1; g.stroke(); }
    g.restore(); g.restore();
    arms.filter((A) => A.fr).forEach((A) => drawArm(A, true));
    const top = [hx, hy + RY + (hair === 'spiky' ? R * 0.95 : o.hat ? R * 0.9 : R * 0.1)];
    if (K !== 1) g.restore();
    const k = (v) => [v[0] * K, v[1] * K];
    return { head: k(top), face: k([hx, hy]), mouth: k([hx, hy - R * 0.36]), chest: k(toW([0, 0.25])), handL: k(arms[0].E), handR: k(arms[1].E), feet: [q.hx * K, 0], hip: k(hip), footL: k(legs[0].E), footR: k(legs[1].E), headAng: tilt, turn, handAngR: Math.atan2(arms[1].E[1] - arms[1].J[1], arms[1].E[0] - arms[1].J[0]) };
  };
  return { draw, height: 1.75 * K };
}
const lerp2 = (A, B, u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u)];

export const RIGS = { bean, lizard, toon };
