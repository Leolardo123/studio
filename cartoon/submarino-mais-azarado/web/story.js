// Plano de shots: "O submarino mais azarado" (U-1206) — cronometrado com a voz (1497 quadros, 30 fps).
import { M, clamp, lerp, lerp3, ramp, camFromKeys, idle, blinkAt, q } from './motion.js';
export const FPS = 30, TOTAL = 1497;
export const SHOTS = [
  { id: 'hook', a: 0, b: 66, light: 'gray' },
  { id: 'scuttle', a: 67, b: 188, light: 'gray' },
  { id: 'motivo', a: 189, b: 262, light: 'spot', key: 0.85 },
  { id: 'u1206', a: 263, b: 423, light: 'golden' },
  { id: 'banheiro', a: 424, b: 506, light: 'inter' },
  { id: 'capitao', a: 507, b: 627, light: 'inter' },
  { id: 'valvula', a: 628, b: 686, light: 'inter' },
  { id: 'agua', a: 687, b: 770, light: 'interRed' },
  { id: 'gas', a: 771, b: 879, light: 'interGreen' },
  { id: 'superficie', a: 880, b: 1040, light: 'day', key: 0.85 },
  { id: 'rendicao', a: 1041, b: 1192, light: 'day' },
  { id: 'historiadores', a: 1193, b: 1332, light: 'study' },
  { id: 'fecho', a: 1333, b: 1496, light: 'golden', key: 0.3 },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const IX = 300, IY = 100, SX = 500;

// ---------- luz ----------
const SEA = (o) => ({ fogNear: 80, fogFar: 900, vig: 0.24, shadowExt: 28, ...o });
export const LIGHTS = {
  gray: SEA({ az: 150, el: 38, sky: '#b8c2cc', ground: '#6c7782', hemi: 1.25, sun: '#e9eef2', sunI: 1.5, fog: '#b3bec8', skyTop: '#8a98a6', skyHor: '#c9d1d8', sat: 0.92, waterDeep: '#2b4a60', waterShal: '#5a8196', glint: '#d2e2ec', vig: 0.3 }),
  day: SEA({ az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff' }),
  golden: SEA({ az: 8, el: 12, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogFar: 760, skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e', glint: '#ffe2a8', vig: 0.26 }),
  spot: { az: 100, el: 82, sky: '#8fa4c4', ground: '#4a5666', hemi: 0.9, sun: '#fff0d0', sunI: 3.0, fog: '#0b1018', fogNear: 8, fogFar: 26, skyTop: '#05070c', skyHor: '#05070c', sat: 1.0, gain: '#d8e4ff', vig: 0.55, shadowExt: 5, waterDeep: '#000', waterShal: '#000', glint: '#000' },
  inter: { az: 120, el: 72, sky: '#b3c0cf', ground: '#4c5560', hemi: 1.05, sun: '#fff1d6', sunI: 1.7, fog: '#46515d', fogNear: 14, fogFar: 40, skyTop: '#222', skyHor: '#222', sat: 1.05, vig: 0.38, shadowExt: 9, waterDeep: '#000', waterShal: '#000', glint: '#000' },
  interRed: { az: 120, el: 72, sky: '#dda8a2', ground: '#55403f', hemi: 0.95, sun: '#ffb8a8', sunI: 1.5, fog: '#4a2f2f', fogNear: 14, fogFar: 40, skyTop: '#222', skyHor: '#222', sat: 1.1, gain: '#ffd5cc', vig: 0.42, shadowExt: 9, waterDeep: '#000', waterShal: '#000', glint: '#000' },
  interGreen: { az: 120, el: 72, sky: '#bcd8a8', ground: '#4a5a46', hemi: 0.95, sun: '#e8ffc8', sunI: 1.4, fog: '#3c5238', fogNear: 14, fogFar: 40, skyTop: '#222', skyHor: '#222', sat: 1.0, gain: '#eefadc', vig: 0.45, shadowExt: 9, waterDeep: '#000', waterShal: '#000', glint: '#000' },
  study: { az: 200, el: 58, sky: '#ffe2b8', ground: '#6a4c3a', hemi: 1.0, sun: '#ffcf8a', sunI: 1.8, fog: '#4a3526', fogNear: 18, fogFar: 50, skyTop: '#222', skyHor: '#222', sat: 1.08, gain: '#fff0dc', vig: 0.4, shadowExt: 9, waterDeep: '#000', waterShal: '#000', glint: '#000' },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- estado do mundo ----------
export const worldAt = (f) => {
  const W = { subX: 0, subY: 0, sink: 0, pitch: 0, fresh: false, subVisible: true, dinghy: [null, null, null], ships: [null, null, null], plane: null, planeYaw: Math.PI,
    bubbles: 0, swirl: 0, cap: null, valve: 0, flood: 0, jet: 0, gas: 0, spark: 0, lampI: 40, lampC: '#ffd9a0', lampFlick: false };
  if (f <= 188) { // a própria tripulação afunda o barco
    const k = M.smooth(ramp(f, 86, 188)); W.sink = k * 0.82; W.pitch = k * 0.3;
    W.dinghy = [[13, 7, 0.4], [18, -3, -0.3], [11, -10, 0.2]];
  }
  if (f >= 263 && f <= 423) { W.fresh = true; W.subX = lerp(-9, 9, ramp(f, 263, 423)); }
  if (f >= 880 && f <= 1192) {
    const k = M.smooth(ramp(f, 880, 930)); W.sink = (1 - k) * 0.95; W.pitch = (1 - k) * 0.28;
    W.ships = [[-44, -30, 0.5], [-66, -12, 0.3], [-50, 28, -0.4]];
    if (f >= 952 && f <= 1060) W.plane = [lerp(90, -90, ramp(f, 952, 1060)), 24 - ramp(f, 952, 1060) * 8, -26];
    if (f >= 1105) { const s = M.smooth(ramp(f, 1105, 1192)); W.sink = s * 0.12; W.pitch = s * 0.05; }
  }
  if (f >= 1333) {
    const k = M.smooth(ramp(f, 1345, 1470)); W.sink = k * 1.2; W.pitch = k * 0.5; W.subVisible = W.sink < 1.15;
    W.swirl = M.smooth(ramp(f, 1370, 1440)) * 2.2; W.bubbles = ramp(f, 1350, 1380);
    if (f >= 1450) W.cap = [3.5, 1.5];
  }
  // interior
  W.valve = -M.smooth(ramp(f, 634, 668)) * 5.2;
  W.jet = f >= 668 && f < 880 ? 1 : 0;
  W.flood = M.smooth(ramp(f, 690, 879)) * 0.75;
  W.gas = f >= 772 && f < 880 ? ramp(f, 772, 812) * 1.2 : 0;
  W.spark = f >= 728 && f < 772 ? 1 : 0;
  const S = shotAt(f);
  if (S.id === 'agua') { W.lampC = '#ff4a3a'; W.lampFlick = true; }
  if (S.id === 'gas') { W.lampC = '#a8ff6a'; W.lampFlick = f % 40 < 14; }
  if (S.id === 'motivo') { W.lampI = 0; }
  return W;
};

// ---------- câmeras ----------
const E = (f, pos, look, fov, extra = {}) => ({ f, pos, look, fov, ...extra });
const CAMS = {
  hook: [E(0, [1.2, 8.1, 4.4], [-1.6, 7.7, 0.6], 36), E(66, [0.3, 8.0, 3.2], [-1.6, 7.7, 0.6], 31)],
  scuttle: [E(67, [30, 12, 34], [4, 2.5, 0], 42), E(188, [24, 6.5, 26], [6, 0.5, 0], 38, { roll: 2 })],
  motivo: [E(189, [IX + 2.2, IY + 1.7, -0.8], [IX, IY + 0.8, -4.0], 30), E(226, [IX + 1.7, IY + 1.4, -1.5], [IX, IY + 0.8, -4.0], 28), E(262, [IX + 1.3, IY + 1.2, -2.0], [IX, IY + 0.8, -4.0], 25)],
  u1206: [E(263, [-19, 3.2, 17], [-9, 4.5, 0], 40), E(423, [3, 3.6, 17], [9, 4.5, 0], 40)],
  banheiro: [E(424, [IX + 3.0, IY + 1.9, 2.0], [IX, IY + 0.9, -3.6], 42), E(506, [IX + 1.6, IY + 1.4, -0.2], [IX, IY + 0.85, -3.8], 34)],
  capitao: [E(507, [IX + 0.05, IY + 1.35, 3.5], [IX + 0.05, IY + 1.15, -0.7], 36), E(627, [IX + 0.05, IY + 1.3, 2.6], [IX + 0.05, IY + 1.15, -0.7], 33)],
  valvula: [E(628, [IX + 1.7, IY + 1.6, 0.8], [IX + 3.5, IY + 1.5, -1.2], 32), E(686, [IX + 2.3, IY + 1.6, -0.1], [IX + 3.5, IY + 1.5, -1.2], 26, { roll: -3 })],
  agua: [E(687, [IX - 1.8, IY + 1.0, 3.3], [IX + 1.2, IY + 0.9, -1.6], 46), E(770, [IX - 1.0, IY + 0.8, 2.6], [IX + 1.6, IY + 0.9, -1.6], 40, { roll: 5 })],
  gas: [E(771, [IX, IY + 1.5, 4.2], [IX, IY + 1.1, -1.8], 44), E(879, [IX, IY + 1.4, 3.2], [IX, IY + 1.1, -1.8], 38, { roll: -4 })],
  superficie: [E(880, [18, 1.8, 14], [0, 2.4, 0], 42), E(958, [14, 2.6, 13], [-2, 3.2, 0], 40), E(1000, [-16, 3.4, 12], [-48, 5, -26], 36), E(1040, [-18, 3.6, 11], [-48, 5.5, -27], 30)],
  rendicao: [E(1041, [4, 6.0, 20], [-1, 4.4, 0], 42), E(1192, [1.5, 5.4, 15], [-1, 4.3, 0], 38)],
  historiadores: [E(1193, [SX + 0.3, IY + 1.5, 5.0], [SX, IY + 1.2, -2.2], 44), E(1332, [SX + 0.1, IY + 1.45, 4.1], [SX, IY + 1.25, -2.3], 40)],
  fecho: [E(1333, [26, 10, 28], [0, 2, 0], 40), E(1440, [14, 14, 18], [0, 0.5, 0], 40), E(1496, [8, 22, 8], [3, 0, 1], 38)],
};
const KICKS = [{ f: 226, a: 0.04 }, { f: 603, a: 0.03 }, { f: 666, a: 0.06 }, { f: 880, a: 0.05 }, { f: 1472, a: 0.04 }];
export const camAt = (f) => {
  const S = shotAt(f), c = camFromKeys(CAMS[S.id], f, { creep: 0.0008, kicks: KICKS });
  c.flash = f >= 226 && f < 230 ? 0.5 * (1 - (f - 226) / 4) : f >= 880 && f < 886 ? (1 - (f - 880) / 6) * 0.85 : 0;
  if (S.id === 'agua' || S.id === 'gas') { const sh = S.id === 'agua' ? 0.04 : 0.025; c.look = [c.look[0] + Math.sin(f * 1.7) * sh, c.look[1] + Math.cos(f * 2.1) * sh, c.look[2]]; }
  if (S.id === 'valvula' && f >= 666 && f < 676) c.roll = (c.roll || 0) + (f % 2 ? 2 : -2);
  const L = S.light;
  if (L === 'gray' || L === 'day' || L === 'golden') c.shadowAt = [0, 3, 0];
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), P = (x, y, z) => dist(C.pos, [x, y, z]);
  switch (S.id) {
    case 'hook': return { focus: P(-1.6, 7.7, 0.6), cinf: 12 };
    case 'scuttle': return { focus: P(4, 2, 0), cinf: 5 };
    case 'motivo': return { focus: P(IX, IY + 0.75, -4), cinf: 14 };
    case 'u1206': return { focus: P(lerp(-9, 9, ramp(f, 263, 423)) - 1.6, 4, 0), cinf: 5 };
    case 'banheiro': return { focus: P(IX, IY + 0.9, -3.8), cinf: 8 };
    case 'capitao': return { focus: P(IX + 0.1, IY + 1.2, -0.7), cinf: 9 };
    case 'valvula': return { focus: P(IX + 3.5, IY + 1.5, -1.2), cinf: 12 };
    case 'agua': return { focus: P(IX + 1.5, IY + 0.9, -1.5), cinf: 7 };
    case 'gas': return { focus: P(IX, IY + 1.1, -1.8), cinf: 6 };
    case 'superficie': return { focus: f < 960 ? P(0, 3, 0) : P(-48, 5, -26), cinf: 5 };
    case 'rendicao': return { focus: P(-1.5, 5, 0), cinf: 4 };
    case 'historiadores': return { focus: P(SX, IY + 1.3, -2.7), cinf: 8 };
    case 'fecho': return { focus: P(0, 1, 0), cinf: 3 };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- atores (cartões 2D) ----------
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const DK = 2.72; // altura do convés
const deckY = (W) => DK - W.sink * 11;
export const actorsAt = (f, T) => {
  const S = shotAt(f), W = worldAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe2c8' : '#ffffff';
  const I = (seed) => idle(f, seed);
  const bl = (s) => blinkAt(f, s);
  const sx = W.subX;
  switch (S.id) {
    case 'hook': {
      out.push(R(T, 'capitao', { seed: 5, expr: f < 40 ? 'stern' : 'pained', L: 'hip', R: 'hip', blink: bl(5), look: 0.3, ...I(5) }, [-1.6, 6.5, 0.6], { s: 0.85, tint, ground: 6.5 }));
      break;
    }
    case 'scuttle': {
      const wv = Math.sin(f * 0.35);
      const spots = [[13, 7], [18, -3], [11, -10]];
      const crew = [['capitao', 0, 'stern'], ['crewA', 0, 'nervous'], ['crewB', 1, 'shock'], ['crewC', 1, 'nervous'], ['crewA', 2, 'pained'], ['crewB', 2, 'nervous']];
      crew.forEach(([who, d, e], i) => {
        const sp = spots[d], off = (i % 2 ? -0.7 : 0.7) * (i > 2 ? 1 : 1);
        out.push(R(T, who, { seed: 20 + i, expr: e, L: i % 2 ? 'up' : 'hang', R: i % 2 ? 'hang' : 'up', wv: f * 0.3 + i, blink: bl(20 + i), ...I(20 + i) }, [sp[0] + off, 0.25 + Math.sin(f * 0.07 + d) * 0.1, sp[1] + (i % 3) * 0.3 - 0.3], { s: 0.55, tint, ground: 0.1 }));
      });
      break;
    }
    case 'u1206': {
      const cheer = (s) => ({ L: 'up', R: 'up', expr: f % 24 < 12 ? 'grin' : 'laugh', bob: q(Math.abs(Math.sin((f + s) * 0.3)) * 0.03, 3) });
      out.push(R(T, 'capitao', { seed: 5, expr: 'grin', L: 'hip', R: 'wave', wv: f * 0.25, blink: bl(5), ...I(5) }, [sx - 1.6, 6.5, 0.4], { s: 0.85, tint, ground: 6.5 }));
      [[-7.5, 0.6, 'crewA'], [-5, -0.5, 'crewB'], [3, 0.5, 'crewC'], [6, -0.4, 'crewA'], [8.2, 0.3, 'crewB']].forEach(([x, z, who], i) =>
        out.push(R(T, who, { seed: 30 + i, ...cheer(i * 5), blink: 0 }, [sx + x * 0.8, DK, z], { s: 0.78, tint })));
      break;
    }
    case 'banheiro': {
      out.push(R(T, 'eng', { seed: 7, expr: 'grin', L: 'point', R: 'hip', look: -0.4, blink: bl(7), ...I(7) }, [IX + 1.15, IY, -1.6], { s: 0.8, ground: IY }));
      const t = q((f * 0.015) % 1, 2);
      out.push({ key: 'star' + t, draw: (p) => { p.g.translate(100, 100); T.fxStars(p, t); }, x: IX, y: IY + 0.9, z: -3.5, s: 0.5, blob: false, shadow: false, order: 5 });
      break;
    }
    case 'capitao': {
      const press = f >= 596 && f < 627;
      out.push(R(T, 'capitao', { seed: 5, expr: press ? 'nervous' : 'neutral', L: press ? 'reach' : 'temple', R: 'hip', swirl: q((f * 0.35) % 6.283, 1), look: -0.3, blink: bl(5), ...I(5) }, [IX - 0.42, IY, -0.6], { s: 0.8, ground: IY }));
      out.push(R(T, 'eng', { seed: 7, expr: f > 560 ? 'nervous' : 'neutral', L: 'point', R: 'hang', look: 0.4, blink: bl(7), ...I(7) }, [IX + 0.5, IY, -0.8], { s: 0.78, ground: IY }));
      break;
    }
    case 'valvula': {
      out.push(R(T, 'capitao', { seed: 5, expr: f < 668 ? 'stern' : 'shock', L: f < 668 ? 'hip' : 'cheek', R: f < 668 ? 'reach' : 'cheek', blink: f < 668 ? bl(5) : 0, look: 0.5 }, [IX + 1.9, IY, 0.6], { s: 0.82, ground: IY }));
      break;
    }
    case 'agua': {
      const jit = f % 2 ? 0.012 : -0.012;
      out.push(R(T, 'capitao', { seed: 5, expr: 'shock', L: 'cheek', R: 'cheek', blink: 0, ...{} }, [IX - 0.2, IY + jit, 0.7], { s: 0.82, ground: IY }));
      out.push(R(T, 'eng', { seed: 7, expr: 'shock', L: 'up', R: 'up', blink: 0 }, [IX + 1.1, IY - jit, 0.1], { s: 0.8, ground: IY }));
      break;
    }
    case 'gas': {
      const cough = (s) => ({ expr: f % 16 < 8 ? 'pained' : 'shock', L: 'cheek', R: 'belly', headTilt: q(5 * Math.sin(f * 0.6 + s), 1), tilt: q(4 * Math.sin(f * 0.5 + s), 1), bob: q(Math.abs(Math.sin(f * 0.5 + s)) * 0.02, 3) });
      out.push(R(T, 'capitao', { seed: 5, ...cough(0), L: 'cross', R: 'cross' }, [IX - 0.1, IY, -0.2], { s: 0.82, ground: IY, order: 3 }));
      out.push(R(T, 'crewA', { seed: 31, ...cough(1.5) }, [IX - 0.9, IY, -1.0], { s: 0.8, ground: IY, order: 3 }));
      out.push(R(T, 'crewB', { seed: 32, ...cough(3) }, [IX + 0.95, IY, -0.7], { s: 0.8, ground: IY, order: 3 }));
      out.push(R(T, 'eng', { seed: 7, ...cough(4.5) }, [IX + 0.45, IY, 1.0], { s: 0.8, ground: IY, order: 3 }));
      break;
    }
    case 'superficie': {
      const y = deckY(W);
      if (f >= 912) {
        out.push(R(T, 'capitao', { seed: 5, expr: 'shock', L: 'cheek', R: 'cheek', blink: 0 }, [-1.6, y + 3.78, 0.4], { s: 0.85, ground: -50 }));
        [[-6, 0.5], [4.5, -0.5], [7, 0.6]].forEach(([x, z], i) => out.push(R(T, ['crewA', 'crewB', 'crewC'][i], { seed: 40 + i, expr: 'shock', L: 'cheek', R: 'up', blink: 0, bob: q(Math.abs(Math.sin(f * 0.4 + i)) * 0.03, 3) }, [x, y, z], { s: 0.78, ground: -50 })));
      }
      break;
    }
    case 'rendicao': {
      const y = deckY(W);
      const wv = f * 0.3;
      out.push(R(T, 'capitao', { seed: 5, expr: f < 1110 ? 'stern' : 'pained', L: 'up', R: 'point', wv, blink: bl(5), ...I(5) }, [-1.6, y + 3.78, 0.4], { s: 0.85, ground: -50 }));
      for (let i = 0; i < 8; i++) {
        const x = -4.2 + i * 1.2, z = (i % 2 ? 0.7 : -0.6);
        out.push(R(T, ['crewA', 'crewB', 'crewC'][i % 3], { seed: 50 + i, expr: 'nervous', L: 'up', R: 'up', blink: bl(50 + i), bob: q(Math.abs(Math.sin(f * 0.25 + i)) * 0.02, 3) }, [x, y, z], { s: 0.78, ground: -50 }));
      }
      break;
    }
    case 'historiadores': {
      out.push(R(T, 'prof', { seed: 61, expr: 'nervous', L: 'temple', R: 'hip', swirl: q((f * 0.3) % 6.283, 1), look: 0.5, blink: bl(61), ...I(61) }, [SX - 0.8, IY, -0.6], { s: 0.8, ground: IY }));
      out.push(R(T, 'prof2', { seed: 62, expr: f > 1260 ? 'pained' : 'neutral', L: 'cheek', R: 'cross', look: -0.5, blink: bl(62), ...I(62) }, [SX + 0.8, IY, -0.6], { s: 0.8, ground: IY }));
      break;
    }
  }
  return out;
};

// ---------- efeitos 2D ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'valvula' && f >= 666 && f < 686) { const t = q((f - 666) / 20, 2); out.push(FX('vp' + t, (p) => { p.g.translate(150, 400); T.fxPuff(p, t); }, [IX + 3.3, IY + 1.6, -0.9], 1.0)); }
  if (S.id === 'agua' && f >= 728 && f < 772) { const t = q(((f - 728) / 16) % 1, 2); out.push(FX('sp' + t, (p) => { p.g.translate(100, 300); T.fxStars(p, t); }, [IX - 3.0, IY + 1.3, -1.6], 0.9)); }
  if (S.id === 'superficie' && f >= 884 && f < 912) { const t = q((f - 884) / 28, 2); out.push(FX('spl' + t, (p) => { p.g.translate(0, 130); p.g.scale(0.75, 0.75); T.fxSplash(p, t); }, [9, 0.0, 3], 5.5)); }
  if (S.id === 'rendicao' && f >= 1130) { const t = q(((f - 1130) / 40) % 1, 2); out.push(FX('cr' + t, (p) => { p.g.translate(150, 400); T.fxCreak(p, t); }, [-2, 3.5, 3.5], 1.6)); }
  if (S.id === 'fecho' && f >= 1425 && f < 1460) { const t = q((f - 1425) / 35, 2); out.push(FX('spf' + t, (p) => { p.g.translate(0, 130); p.g.scale(0.75, 0.75); T.fxSplash(p, t); }, [0, 0, 0], 7)); }
  return out;
};
