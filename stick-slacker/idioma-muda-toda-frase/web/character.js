// Personagem Principal v3 — protagonista fixo do canal (motor stick-slacker), estilo cartoon-3d-short fiel à ref v2-1; cabelo refeito pela ref v3-1.
// Identidade: pele clara, cabelo preto espetado volumoso (massa larga tipo nuvem, franja serrilhada), óculos escuros grandes (lente cinza-escura com 2 reflexos), camiseta azul forte
// de manga curta, braços pretos grossos com punhos grandes, calça preta larga, tênis preto com sola/biqueira branca e cadarço branco.
// Corpo = feijão do motor (mesma proporção/contorno); membros grossos, mangas, punhos, tênis, cabelo e óculos desenhados em vetor por cima.
import { bean, INK } from './rig.js';

const R = 0.36, LW = 0.024, TAU = Math.PI * 2, D = Math.PI / 180;
const HAIR = '#141018', HAIR_MID = '#221d29', HAIR_HI = '#2e2838', LENS = '#26242e', LENS_HI = '#77748a', SOLE = '#f6f4fa', SOLE_SH = '#c7bfdc';
const PANTS = '#211e29', PANTS_HI = '#34303f', ARMC = '#221f2a', ARM_HI = '#3a3646', SHIRT = '#1546e6';
const HEM = 0.06, SH = [0.2, 0.44], HIPJ = [0.1, 0.03], ARM = 0.33, LEG = 0.31, STAND = 0.6; // mesmas constantes do rig.js
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
function ik(S, T, l1, l2, bend) { let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy); const mx = (l1 + l2) * 0.995; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } d = Math.max(d, 0.02);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d, uy = dy / d; return { J: [S[0] + ux * a - uy * h * bend, S[1] + uy * a + ux * h * bend], E: [S[0] + dx, S[1] + dy] }; }

// geometria idêntica à do feijão (para saber ombros/cotovelos/joelhos antes de desenhar)
function skeleton(st, t) {
  const q = st.pose, p = st.p || {}, drag = p.drag || [0, 0], turn = clamp(p.turn ?? 0, -1, 1), br = Math.sin(t * 2.2 + (p.seed ?? 0));
  const lean = (q.lean + clamp(drag[0] * 2.5, -7, 7)) * D, sq = q.sq * (1 + clamp(Math.abs(drag[1]) * 0.03, 0, 0.1)) * (1 + br * 0.008);
  const hip = [q.hx + Math.sin(t * 0.9 + (p.seed ?? 0) * 2) * 0.006, STAND + q.hy + br * 0.006];
  const toW = (v) => { const r = rot([v[0], v[1] * sq], -lean); return [hip[0] + r[0], hip[1] + r[1]]; };
  const legs = [[-1, q.fL, q.kL], [1, q.fR, q.kR]].map(([s, f, kb]) => { const S = toW([s * HIPJ[0], HIPJ[1]]), r = ik(S, [f[0], f[1] + 0.03], LEG, LEG, kb), dx = r.E[0] - r.J[0], dy = r.E[1] - r.J[1], n = Math.hypot(dx, dy) || 1;
    return { s, S, J: r.J, E: [r.E[0] - dx / n * HEM, r.E[1] - dy / n * HEM], foot: r.E }; });   // E = barra da calça (um pouco acima do tornozelo), foot = tornozelo
  const arms = [[-1, q.hL, q.eL, q.front[0]], [1, q.hR, q.eR, q.front[1]]].map(([s, h, eb, fr]) => { const S = toW([s * SH[0] * (1 - Math.abs(turn) * 0.5), SH[1]]); return { s, S, ...ik(S, toW(h), ARM, ARM, eb), fr: !!fr || h[1] > 0.55 }; });
  return { legs, arms, turn };
}
const ctrl = (L) => { const mx = (L.S[0] + L.E[0]) / 2, my = (L.S[1] + L.E[1]) / 2; return [L.J[0] + (L.J[0] - mx) * 0.55, L.J[1] + (L.J[1] - my) * 0.55]; };
const bez = (A, C, B, u) => [(1 - u) * (1 - u) * A[0] + 2 * (1 - u) * u * C[0] + u * u * B[0], (1 - u) * (1 - u) * A[1] + 2 * (1 - u) * u * C[1] + u * u * B[1]];

// membro grosso com contorno: traço INK largo + preenchimento por cima
function tube(g, L, w, fill, hi, sil) {
  const C = ctrl(L), path = () => { g.beginPath(); g.moveTo(L.S[0], L.S[1]); g.quadraticCurveTo(C[0], C[1], L.E[0], L.E[1]); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  path(); g.lineWidth = w + LW * 1.8; g.strokeStyle = INK; g.stroke();
  path(); g.lineWidth = w; g.strokeStyle = sil ? INK : fill; g.stroke();
  if (!sil && hi) { // brilho lateral (volume)
    const a = bez(L.S, C, L.E, 0.15), b = bez(L.S, C, L.E, 0.8), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ox = -dy / n * w * 0.26 * -L.s, oy = dx / n * w * 0.26 * -L.s;
    const m = bez(L.S, C, L.E, 0.5);
    g.beginPath(); g.moveTo(a[0] + ox, a[1] + oy); g.quadraticCurveTo(m[0] + ox * 1.1, m[1] + oy * 1.1, b[0] + ox, b[1] + oy); g.lineWidth = w * 0.16; g.strokeStyle = hi; g.stroke();
  }
}
// barra da calça larga por cima do tênis
function cuff(g, L, sil) {
  const C = ctrl(L), P0 = bez(L.S, C, L.E, 0.72), dx = L.E[0] - P0[0], dy = L.E[1] - P0[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, nx = -uy, ny = ux;
  const w0 = 0.095, w1 = 0.112, E = L.E;
  const a = [P0[0] + nx * w0, P0[1] + ny * w0], b = [E[0] + nx * w1, E[1] + ny * w1], c = [E[0] - nx * w1, E[1] - ny * w1], d = [P0[0] - nx * w0, P0[1] - ny * w0];
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.quadraticCurveTo(E[0] + ux * 0.02, E[1] + uy * 0.02, c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = sil ? INK : PANTS; g.fill();
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.quadraticCurveTo(E[0] + ux * 0.02, E[1] + uy * 0.02, c[0], c[1]); g.lineTo(d[0], d[1]); g.lineWidth = LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
  if (!sil) { g.beginPath(); g.moveTo(E[0] - ux * 0.06 + nx * 0.03, E[1] - uy * 0.06 + ny * 0.03); g.lineTo(E[0] - ux * 0.02 - nx * 0.02, E[1] - uy * 0.02 - ny * 0.02); g.lineWidth = LW * 0.5; g.strokeStyle = PANTS_HI; g.stroke(); } // dobra do tecido
}
// manga curta azul no ombro, apontando para o cotovelo
function sleeve(g, A, col, sil) {
  const dx = A.J[0] - A.S[0], dy = A.J[1] - A.S[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, nx = -uy, ny = ux, L = 0.13, w0 = 0.07, w1 = 0.078;
  const S = [A.S[0] - ux * 0.04, A.S[1] - uy * 0.04], E = [A.S[0] + ux * L, A.S[1] + uy * L];
  g.beginPath(); g.moveTo(S[0] + nx * w0, S[1] + ny * w0); g.lineTo(E[0] + nx * w1, E[1] + ny * w1); g.lineTo(E[0] - nx * w1, E[1] - ny * w1); g.lineTo(S[0] - nx * w0, S[1] - ny * w0);
  g.quadraticCurveTo(S[0] - ux * 0.08, S[1] - uy * 0.08, S[0] + nx * w0, S[1] + ny * w0); g.closePath();
  g.fillStyle = sil ? INK : col; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
}
// punho fechado preto, grande
function fist(g, A, sil) {
  const ang = Math.atan2(A.E[1] - A.J[1], A.E[0] - A.J[0]);
  g.save(); g.translate(A.E[0], A.E[1]); g.rotate(ang);
  g.beginPath(); g.ellipse(0.012, 0, 0.074, 0.068, 0, 0, TAU); g.fillStyle = sil ? INK : ARMC; g.fill(); g.lineWidth = LW * 0.85; g.strokeStyle = INK; g.stroke();
  if (!sil) {
    g.lineCap = 'round'; g.strokeStyle = ARM_HI; g.lineWidth = 0.009; g.beginPath();
    g.moveTo(0.05, -0.03 * A.s); g.quadraticCurveTo(0.02, 0, 0.05, 0.028 * A.s); g.stroke();   // dedos dobrados
    g.beginPath(); g.moveTo(0.0, -0.04 * A.s); g.quadraticCurveTo(-0.02, -0.02 * A.s, 0.01, -0.005 * A.s); g.stroke();  // polegar
    g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 0.012; g.beginPath(); g.arc(0.012, 0, 0.05, -2.4, -1.3); g.stroke();
  }
  g.restore();
}
// tênis grande: sola branca, cabedal preto, biqueira branca, cadarço branco
function shoe(g, L, turn, sil) {
  const E = L.foot, dir = Math.abs(turn) > 0.3 ? Math.sign(turn) : L.s, k = Math.abs(turn) > 0.3 ? 1 : 0.85;
  g.save(); g.translate(E[0] + dir * 0.06, E[1] - 0.008); g.rotate(clamp((E[1] - 0.03) * 2, 0, 0.8) * -dir); g.scale(dir * k * 1.42, 1.42);
  // sola
  g.beginPath(); g.moveTo(-0.115, 0.03); g.lineTo(-0.12, -0.005); g.quadraticCurveTo(-0.12, -0.02, -0.1, -0.02); g.lineTo(0.13, -0.02); g.quadraticCurveTo(0.16, -0.02, 0.158, 0.01); g.lineTo(0.15, 0.03); g.closePath();
  g.fillStyle = sil ? INK : SOLE; g.fill(); g.lineWidth = LW * 0.8; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
  if (!sil) { g.fillStyle = SOLE_SH; g.fillRect(-0.105, -0.012, 0.25, 0.012); }
  // cabedal
  const upper = () => { g.beginPath(); g.moveTo(-0.115, 0.03); g.bezierCurveTo(-0.12, 0.1, -0.06, 0.135, -0.02, 0.13); g.bezierCurveTo(0.04, 0.12, 0.07, 0.09, 0.11, 0.075); g.bezierCurveTo(0.15, 0.065, 0.16, 0.045, 0.15, 0.03); g.closePath(); };
  upper(); g.fillStyle = sil ? INK : '#1e1b25'; g.fill();
  if (!sil) { // biqueira branca
    g.save(); upper(); g.clip(); g.beginPath(); g.ellipse(0.15, 0.03, 0.065, 0.05, 0, 0, TAU); g.fillStyle = SOLE; g.fill(); g.lineWidth = LW * 0.6; g.strokeStyle = INK; g.stroke(); g.restore();
    g.strokeStyle = SOLE; g.lineWidth = 0.013; g.lineCap = 'round'; g.beginPath();  // cadarço
    for (const [x, y] of [[-0.005, 0.112], [0.03, 0.098], [0.062, 0.084]]) { g.moveTo(x - 0.018, y - 0.008); g.lineTo(x + 0.02, y + 0.012); }
    g.stroke();
  }
  upper(); g.lineWidth = LW * 0.8; g.strokeStyle = INK; g.stroke();
  g.restore();
}

// Cabelo v3 (ref v3-1): massa larga tipo "nuvem espetada", mais larga que alta, assimétrica — espeto grande no topo levemente à direita,
// espetos laterais apontando para fora, franja serrilhada reta na testa e mechas que descem nas laterais até a altura das orelhas.
// Pontos em unidades de R (origem = centro da cabeça, y para cima). [x, y] ou [x, y, cx, cy] = curva quadrática com controle (cx, cy).
const HX = 0.94; // estreita um pouco a massa (largura total ≈ 2.7 R)
const HAIR_TOP = [[-1.44, 1.01], [-1.07, 1.15], [-1.17, 1.40], [-0.80, 1.41], [-0.86, 1.76], [0.0, 1.54], [0.11, 1.95], [0.58, 1.45, 0.44, 1.75],
  [0.95, 1.66], [0.97, 1.25], [1.38, 1.30], [1.19, 0.91], [1.44, 0.83], [1.15, 0.65], [1.31, 0.39], [1.05, 0.43]];
const HAIR_FRONT = [[0.93, 0.21], [0.79, 0.41], [0.26, 0.62], [-0.04, 0.46], [-0.25, 0.48], [-0.69, 0.41], [-0.88, 0.23], [-0.94, 0.45], [-1.22, 0.40], [-1.16, 0.58], [-1.37, 0.65], [-1.11, 0.80]];
const HAIR_BACK = [[1.04, -0.08], [-1.04, -0.08, 0, -0.78], [-1.22, 0.40], [-1.16, 0.58], [-1.37, 0.65], [-1.11, 0.80]];
// divisa entre a parte de cima (tom médio) e as mechas de baixo (mais escuras), como as facetas da ref
const HAIR_SPLIT = [[-1.6, 0.99], [-1.36, 0.99], [-0.58, 0.91], [-0.82, 0.75], [-0.76, 0.66], [-0.55, 0.76], [-0.07, 0.61], [-0.02, 0.98], [0.54, 0.74], [0.67, 0.99], [0.86, 0.73], [1.30, 1.24], [1.6, 1.24], [1.6, 2.3], [-1.6, 2.3]];
// facetas claras finas (reflexo nos espetos de cima)
const HAIR_FACETS = [[[-0.80, 1.38], [-0.52, 0.93], [-0.70, 1.36]], [[0.15, 1.85], [0.55, 1.32], [0.30, 1.40]], [[0.95, 1.58], [0.80, 1.02], [0.90, 1.05]], [[-1.36, 0.98], [-0.84, 0.74], [-0.95, 0.86]]];
function hairXf(turn, sw) {
  const ox = turn * 0.1, at = Math.abs(turn);
  const bx = clamp(-sw[0] * 0.04, -0.06, 0.06) / R, by = clamp(-sw[1] * 0.02, -0.04, 0.04) / R;
  return (x, y) => { const near = x * turn > 0, kx = HX * (near ? 1 - at * 0.3 : 1 - at * 0.04);   // lado para onde o rosto vira fica mais curto (perspectiva) e não tampa os óculos
    if (near && y < 0.66) y += at * 0.6 * (0.66 - y);   // mechas baixas desse lado sobem acima da lente
    const k = clamp((y - 0.45) / 1.5, 0, 1);
    return [(x * kx + ox + bx * k) * R, (y + by * k) * R]; };   // pontas altas balançam mais
}
function poly(g, P, xf, start) {
  for (let i = 0; i < P.length; i++) { const q = P[i], a = xf(q[0], q[1]);
    if (start && i === 0) g.moveTo(a[0], a[1]); else if (q.length > 2) { const c = xf(q[2], q[3]); g.quadraticCurveTo(c[0], c[1], a[0], a[1]); } else g.lineTo(a[0], a[1]); }
}
function hairShape(g, turn, sw, back) {
  const xf = hairXf(turn, sw);
  g.beginPath(); poly(g, HAIR_TOP, xf, true); poly(g, back ? HAIR_BACK : HAIR_FRONT, xf, false); g.closePath();
}
// tom médio em cima + facetas claras (volume do cabelo, como na ref)
function hairShine(g, turn, sw) {
  const xf = hairXf(turn, sw);
  g.beginPath(); poly(g, HAIR_SPLIT, xf, true); g.closePath(); g.fillStyle = HAIR_MID; g.fill();
  g.fillStyle = HAIR_HI; for (const F of HAIR_FACETS) { g.beginPath(); poly(g, F, xf, true); g.closePath(); g.fill(); }
}

function glasses(g, turn, sil) {
  const fx = turn * R * 0.42, ey = R * 0.12, ex = R * 0.42 * (1 - Math.abs(turn) * 0.25);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = LW * 1.1; g.strokeStyle = INK; g.beginPath(); // hastes até as orelhas
  if (turn > -0.6) { g.moveTo(fx - ex - R * 0.3, ey + R * 0.17); g.lineTo(-R * 1.04, ey + R * 0.2); }
  if (turn < 0.6) { g.moveTo(fx + ex + R * 0.3, ey + R * 0.17); g.lineTo(R * 1.04, ey + R * 0.2); }
  g.stroke();
  const lens = (s) => {
    const far = s * turn < 0 ? 1 - Math.abs(turn) * 0.35 : 1, cx = fx + s * ex * far, w = R * 0.36 * far, top = ey + R * 0.22, bot = ey - R * 0.24;
    g.beginPath(); // lente esportiva: topo reto, base arredondada que sobe para fora
    g.moveTo(cx - s * w * 0.95, top); g.lineTo(cx + s * w * 1.1, top + R * 0.02);
    g.quadraticCurveTo(cx + s * w * 1.12, bot + R * 0.06, cx + s * w * 0.5, bot);
    g.quadraticCurveTo(cx - s * w * 0.65, bot - R * 0.02, cx - s * w * 0.95, top - R * 0.14);
    g.closePath();
    g.fillStyle = sil ? INK : LENS; g.fill();
    if (!sil) { g.save(); g.clip(); g.strokeStyle = LENS_HI; g.lineCap = 'butt';
      g.lineWidth = R * 0.08; g.beginPath(); g.moveTo(cx - w * 0.3, bot); g.lineTo(cx + w * 0.2, top); g.stroke();
      g.lineWidth = R * 0.04; g.beginPath(); g.moveTo(cx + w * 0.05, bot); g.lineTo(cx + w * 0.55, top); g.stroke(); g.restore(); }
    g.lineWidth = LW * 1.15; g.strokeStyle = INK; g.stroke();
  };
  lens(-1); lens(1);
  // barra superior/ponte
  g.lineWidth = LW * 1.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(fx - ex * 0.55, ey + R * 0.2); g.lineTo(fx + ex * 0.55, ey + R * 0.2); g.stroke();
}

export default {
  name: 'Personagem Principal',
  type: 'personagem-principal',
  opts: { skin: '#f3ebe1', outfit: SHIRT, belt: false, buttons: false, hair: 'none' },
  rig: (o) => {
    const b = bean(o), sil = !!o.silhouette, shirt = sil ? INK : (o.outfit && o.outfit[0] === '#' ? o.outfit : SHIRT);
    return {
      height: b.height,
      draw(g, st, t) {
        const p = st.p || {}, sk = skeleton(st, t), back = !!p.back, sw = p.sway || p.drag || [0, 0];
        // 1) atrás do corpo: calça larga e braços que ficam atrás
        sk.legs.forEach((L) => tube(g, L, 0.19, PANTS, PANTS_HI, sil));
        sk.arms.filter((A) => !A.fr).forEach((A) => tube(g, A, 0.085, ARMC, ARM_HI, sil));
        // 2) o feijão do motor (corpo, cabeça, rosto)
        const an = b.draw(g, st, t), turn = clamp(an.turn ?? p.turn ?? 0, -1, 1);
        // 3) tênis + barra da calça, mangas e punhos dos braços de trás
        sk.legs.forEach((L) => { shoe(g, L, turn, sil); cuff(g, L, sil); });
        sk.arms.filter((A) => !A.fr).forEach((A) => { sleeve(g, A, shirt, sil); fist(g, A, sil); });
        // 4) cabeça: óculos + cabelo espetado
        g.save(); g.translate(an.face[0], an.face[1]); g.rotate(an.headAng || 0);
        if (!back) glasses(g, turn, sil);
        hairShape(g, turn, sw, back); g.fillStyle = sil ? INK : HAIR; g.fill();
        if (!sil) { g.save(); hairShape(g, turn, sw, back); g.clip(); hairShine(g, turn, sw); g.restore(); }
        hairShape(g, turn, sw, back); g.lineWidth = LW * 1.1; g.strokeStyle = INK; g.lineJoin = 'miter'; g.miterLimit = 3; g.stroke(); g.lineJoin = 'round';
        g.restore();
        // 5) braços que passam na frente (por cima da cabeça/corpo)
        sk.arms.filter((A) => A.fr).forEach((A) => { tube(g, A, 0.085, ARMC, ARM_HI, sil); sleeve(g, A, shirt, sil); fist(g, A, sil); });
        return { ...an, head: [an.head[0], an.head[1] + R * 0.7] };
      },
    };
  },
};
