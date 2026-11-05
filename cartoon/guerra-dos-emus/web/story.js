// Plano de shots: "A guerra dos emus" — cronometrado com a voz (2736 quadros, 30 fps).
import { M, clamp, lerp, lerp3, ramp, camFromKeys, idle, blinkAt, q } from './motion.js';
export const FPS = 30, TOTAL = 2736;
export const SHOTS = [
  { id: 'emu-hook', a: 0, b: 68, light: 'dayhot', key: 0.6 },
  { id: 'faceoff', a: 69, b: 178, light: 'dayhot' },
  { id: 'hat', a: 179, b: 238, light: 'dayhot' },
  { id: 'municao', a: 239, b: 365, light: 'dayhot' },
  { id: 'placa', a: 366, b: 436, light: 'dayhot', key: 0.7 },
  { id: 'fazendeiros', a: 437, b: 577, light: 'dayhot' },
  { id: 'invasao', a: 578, b: 726, light: 'dayhot' },
  { id: 'governo', a: 727, b: 814, light: 'office' },
  { id: 'comboio', a: 815, b: 895, light: 'dayhot' },
  { id: 'meredith', a: 896, b: 998, light: 'dayhot' },
  { id: 'armas', a: 999, b: 1105, light: 'dayhot' },
  { id: 'facil', a: 1106, b: 1242, light: 'dayhot', key: 0.9 },
  { id: 'divisao', a: 1243, b: 1358, light: 'dayhot', key: 0.8 },
  { id: 'grupinhos', a: 1359, b: 1486, light: 'dayhot' },
  { id: 'perseguicao', a: 1487, b: 1572, light: 'dayhot' },
  { id: 'emperrou', a: 1573, b: 1658, light: 'dayhot' },
  { id: 'recuo', a: 1659, b: 1801, light: 'dayhot' },
  { id: 'reclamam', a: 1802, b: 1930, light: 'office' },
  { id: 'rel-a', a: 1931, b: 2094, light: 'dayhot' },
  { id: 'rel-b', a: 2095, b: 2222, light: 'dayhot' },
  { id: 'dezembro', a: 2223, b: 2366, light: 'dayhot' },
  { id: 'comendo', a: 2367, b: 2439, light: 'golden', key: 0.6 },
  { id: 'duvida', a: 2440, b: 2619, light: 'office' },
  { id: 'fecho', a: 2620, b: 2735, light: 'golden', key: 0.9 },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const OX = 500, OY = 100;

// ---------- luz ----------
const OUT = (o) => ({ fogNear: 140, fogFar: 1100, vig: 0.24, shadowExt: 26, waterDeep: '#000', waterShal: '#000', glint: '#000', ...o });
export const LIGHTS = {
  dayhot: OUT({ az: 130, el: 54, sky: '#bcd3ee', ground: '#a8895a', hemi: 1.2, sun: '#fff0d6', sunI: 2.6, fog: '#ecdcbc', skyTop: '#3f84d6', skyHor: '#f1e6c8', sat: 1.12 }),
  golden: OUT({ az: 8, el: 12, sky: '#a698c8', ground: '#7a5a46', hemi: 1.0, sun: '#ffb46c', sunI: 3.0, fog: '#f0b88c', fogFar: 800, skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.14, gain: '#fff2e2', vig: 0.28 }),
  office: OUT({ az: 200, el: 58, sky: '#ffe2b8', ground: '#6a4c3a', hemi: 1.0, sun: '#ffcf8a', sunI: 1.8, fog: '#4a3526', fogNear: 18, fogFar: 50, skyTop: '#222', skyHor: '#222', sat: 1.08, gain: '#fff0dc', vig: 0.4, shadowExt: 9 }),
};
export const lightFor = (S) => ({ ...LIGHTS[S.light] });

// ---------- emas ----------
const stand = (x, z, ry = 0, extra = {}) => ({ x, z, ry, run: 0, ph: 0, neck: 0.15, ...extra });
const runTo = (i, f, f0, f1, from, to, extra = {}) => { const k = clamp((f - f0) / (f1 - f0)), x = lerp(from[0], to[0], k), z = lerp(from[1], to[1], k); const dx = to[0] - from[0], dz = to[1] - from[1];
  return { x, z, ry: Math.atan2(dx, dz), run: 1, ph: f * 0.62 + i * 1.7, neck: 0.1, ...extra }; };
const emusAt = (f) => {
  const E = new Array(40).fill(null), S = shotAt(f);
  const idleLook = (i) => Math.sin(f * 0.04 + i * 2.1) * 0.5;
  switch (S.id) {
    case 'emu-hook': {
      E[0] = stand(0, 0, 0, { look: Math.sin(f * 0.07) * 0.35, tilt: Math.sin(f * 0.05) * 0.25, neck: 0.3 });
      for (let i = 1; i < 7; i++) E[i] = stand((i - 4) * 5, -14 - (i % 3) * 3, 0, { look: idleLook(i) });
      break; }
    case 'faceoff':
      for (let i = 0; i < 7; i++) E[i] = stand(-6 + i * 2, 2 + (i % 2) * 0.8, 0.1 * ((i % 3) - 1), { look: idleLook(i), tilt: 0.2 * Math.sin(f * 0.06 + i), neck: 0.2 });
      break;
    case 'hat': E[0] = stand(0, 0, 0.45, { hat: true, hatTilt: 0.2, tilt: 0.3 + Math.sin(f * 0.1) * 0.05, neck: 0.35, look: 0.2 }); break;
    case 'invasao': {
      const k = ramp(f, 578, 726);
      for (let i = 0; i < 30; i++) { const row = i % 6, col = Math.floor(i / 6);
        E[i] = runTo(i, f, 578, 726, [44 + col * 4.5 + row * 1.2, -6 - row * 2.4], [-48 + col * 4.5 + row * 1.2, -6 - row * 2.4], { neck: 0.15 }); }
      break; }
    case 'facil':
      if (f >= 1170) for (let i = 0; i < 8; i++) E[i] = stand(-4.2 + i * 1.2, -4 - (i % 2) * 1.2, 0.05 * (i - 4), { look: idleLook(i), tilt: 0.2 * Math.sin(f * 0.07 + i) });
      break;
    case 'divisao': {
      const g = (i) => i % 5;
      for (let i = 0; i < 30; i++) {
        const th = (g(i) * 72 + 20) * Math.PI / 180, ox = ((i * 37) % 7) / 7 * 3 - 1.5, oz = ((i * 53) % 5) / 5 * 2 - 1;
        const t = Math.max(0, f - 1262) / 30, dist = t < 0 ? 0 : 1.4 * t * t + 3 * t;
        const moving = f > 1262;
        E[i] = { x: ox + Math.sin(th) * dist, z: -6 + oz + Math.cos(th) * -dist * 0.9, ry: moving ? Math.atan2(Math.sin(th), -Math.cos(th) * 0.9) : 0.3 * Math.sin(i), run: moving ? 1 : 0, ph: f * 0.62 + i * 1.7, neck: 0.15, look: moving ? 0 : idleLook(i) };
      }
      break; }
    case 'grupinhos':
      for (let i = 0; i < 30; i++) { const gi = i % 6, R = 7 + gi * 1.5 + (i % 3) * 0.6, w = (gi % 2 ? -1 : 1) * (0.022 + gi * 0.003), th = f * w + gi * 1.05 + (i % 5) * 0.12;
        E[i] = { x: Math.cos(th) * R, z: 2 + Math.sin(th) * R * 0.8, ry: Math.atan2(-Math.sin(th) * w * R, Math.cos(th) * w * R * 0.8), run: 1, ph: f * 0.62 + i * 1.7, neck: 0.1 }; }
      break;
    case 'perseguicao': E[0] = { x: -4 + 0.42 * (f - 1487), z: 6.6, ry: Math.PI / 2, run: 1, ph: f * 0.7, neck: 0.1 }; break;
    case 'emperrou': E[0] = stand(-3.5, -3, 0.5, { tilt: 0.3, look: 0.3 }); E[1] = stand(-1.5, -5, 0.2, { tilt: -0.25 }); break;
    case 'recuo': E[0] = stand(3.4, 12.2, 0.7, { tilt: 0.4, neck: 0.3, look: -0.3 + Math.sin(f * 0.05) * 0.2, hat: f > 1740 }); break;
    case 'rel-a': E[0] = stand(1.9, 6.7, -0.2, { look: -0.4, tilt: 0.35, neck: 0.35 }); break;
    case 'rel-b': E[0] = stand(1.9, 6.7, -0.2, { look: -0.4 + Math.sin(f * 0.1) * 0.15, tilt: 0.35, neck: 0.35 }); E[1] = stand(2.9, 6.2, -0.4, { tilt: -0.3, neck: 0.3, look: 0.3 }); break;
    case 'dezembro': E[0] = stand(2.8, 6.5, -0.3, { tilt: -0.3, neck: 0.35, look: 0.3 }); break;
    case 'comendo':
      for (let i = 0; i < 9; i++) E[i] = stand(-5 + i * 1.5 + (i % 2) * 0.4, -2.5 - (i % 3) * 2.2, 0.5 * Math.sin(i), { neck: 1.15 + Math.sin(f * 0.18 + i) * 0.12, look: 0.2 * Math.sin(i * 3) });
      E[4] = stand(0, -1.5, 0, { neck: 0.3, look: 0.15, tilt: 0.25 });
      break;
    case 'fecho': {
      const bow = ramp(f, 2682, 2711);
      E[0] = stand(0, 0.0, 0, { y: 1.4, neck: 0.25 + bow * 0.8, tilt: 0.12, look: 0 });
      break; }
  }
  return E;
};

// ---------- estado do mundo ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { trample: 0, trampleX: 99, trucks: [null, null], guns: [null, null], crates: false, emus: emusAt(f), podium: false, medal: null, board: null, paper: null, eat: false };
  if (f >= 578) { W.trample = 1; W.trampleX = f < 726 ? lerp(34, -34, ramp(f, 578, 726)) : -34; }
  if (f >= 2367 && f <= 2439) W.eat = true;
  if (S.id === 'municao' || S.id === 'armas' || S.id === 'emperrou' || S.id === 'recuo' || S.id === 'meredith' || S.id === 'facil') W.crates = true;
  if (S.id === 'comboio') { const k = ramp(f, 815, 895); W.trucks = [[lerp(36, -4, k), 9, Math.PI], [lerp(46, 6, k), 9, Math.PI]]; }
  if (S.id === 'meredith' || S.id === 'facil') W.trucks = [[-4.2, 9.2, Math.PI], [6.5, 9.8, Math.PI]];
  if (S.id === 'meredith') W.trucks = [[-5, 12.5, Math.PI], null];
  if (S.id === 'armas') W.guns = [[-0.55, 0, 8, 0.3, 1.2], [0.8, 0, 8.1, -0.2, 1.2]];
  if (S.id === 'emperrou') W.guns = [[0, 0, 8, 0.2, 1.3], null];
  if (S.id === 'perseguicao') W.trucks = [[-14 + 0.3 * (f - 1487), 8, 0], null];
  if (S.id === 'recuo') { const k = M.smooth(ramp(f, 1690, 1790)); W.trucks = [[lerp(-1, -34, k), 8.5, Math.PI], [lerp(7, -26, k), 9.2, Math.PI]]; }
  if (S.id === 'dezembro') { const k = M.smooth(ramp(f, 2310, 2366)); W.trucks = [[lerp(-5, -26, k), 11.5, Math.PI], null]; W.board = [-0.3, 8, 'c']; }
  if (S.id === 'rel-a') W.board = [0, 8, 'a'];
  if (S.id === 'rel-b') W.board = [0, 8, 'b'];
  if (S.id === 'governo' || S.id === 'reclamam') W.paper = 'a';
  if (S.id === 'duvida') W.paper = 'b';
  if (S.id === 'fecho') { W.podium = true; const bow = ramp(f, 2682, 2711); W.medal = [0, 2.5 - bow * 0.7, 0.72 + bow * 0.28]; }
  return W;
};

// ---------- câmeras ----------
const E_ = (f, pos, look, fov, extra = {}) => ({ f, pos, look, fov, ...extra });
const CAMS = {
  'emu-hook': [E_(0, [1.6, 1.3, 6.6], [0, 1.4, 0.6], 36), E_(68, [0.6, 1.5, 5.0], [0, 1.6, 0.6], 31)],
  faceoff: [E_(69, [-12, 3.2, 26], [0, 1.3, 7], 40), E_(178, [-5, 2.4, 21], [0, 1.4, 7], 38)],
  hat: [E_(179, [1.8, 1.9, 4.6], [0, 1.7, 0.5], 30), E_(238, [1.0, 1.95, 3.6], [0, 1.85, 0.5], 26)],
  municao: [E_(239, [2.0, 1.3, 12.8], [6.4, 0.9, 7.0], 36), E_(365, [3.6, 1.3, 11.6], [6.5, 1.0, 7.0], 30)],
  placa: [E_(366, [16, 4.5, 28], [10, 2.3, 13], 38), E_(436, [12, 3.4, 23], [11, 2.4, 13], 32)],
  fazendeiros: [E_(437, [0.3, 1.5, 15.5], [0, 1.4, 10], 36), E_(577, [0.2, 1.4, 14], [0, 1.4, 10], 32)],
  invasao: [E_(578, [-16, 2.4, 2], [0, 1.4, -9], 44), E_(660, [0, 2.2, -2], [-12, 1.4, -10], 42), E_(726, [8, 2.2, -2], [-22, 1.4, -10], 40)],
  governo: [E_(727, [OX + 0.2, OY + 2.2, 4.5], [OX, OY + 1.2, -2.2], 42), E_(814, [OX + 0.1, OY + 2.1, 3.6], [OX, OY + 1.2, -2.2], 38)],
  comboio: [E_(815, [2, 2.4, 20], [0, 1.4, 8.5], 42), E_(895, [-2, 2.2, 17], [-4, 1.5, 8.8], 38)],
  meredith: [E_(896, [0.1, 1.5, 14.5], [0, 1.3, 8], 36), E_(998, [0.1, 1.4, 12.8], [0, 1.3, 8], 32)],
  armas: [E_(999, [2.8, 1.6, 12.8], [0.1, 1.0, 8], 32), E_(1105, [1.8, 1.4, 12.0], [0.1, 1.05, 8], 29)],
  facil: [E_(1106, [0, 1.4, 12.5], [0, 1.4, 8], 34), E_(1170, [0, 1.6, 15], [0, 1.4, 4], 40), E_(1242, [0, 1.9, 18], [0, 1.3, 0], 42)],
  divisao: [E_(1243, [0, 9, 12], [0, 0, -6], 46), E_(1358, [0, 17, 8], [0, 0, -8], 52)],
  grupinhos: [E_(1359, [7, 2.2, 17], [0, 1.2, 2], 44), E_(1486, [-5, 2.4, 14], [0, 1.2, 2], 44)],
  perseguicao: [E_(1487, [-11, 1.9, 13], [-9, 1.2, 7], 36), E_(1572, [17, 1.9, 13], [15, 1.2, 7], 36)],
  emperrou: [E_(1573, [2.2, 1.6, 12.8], [0.1, 1.2, 8], 30), E_(1658, [1.6, 1.5, 12.0], [0.1, 1.2, 8], 27)],
  recuo: [E_(1659, [7, 1.7, 17], [-3, 1.3, 9], 40), E_(1801, [3, 1.6, 15], [-8, 1.4, 9], 36)],
  reclamam: [E_(1802, [OX + 0.2, OY + 2.2, 3.8], [OX, OY + 1.2, -2.2], 40), E_(1930, [OX + 0.1, OY + 2.1, 3.0], [OX, OY + 1.25, -2.2], 36)],
  'rel-a': [E_(1931, [-0.6, 1.5, 13], [0.2, 1.4, 8], 36), E_(2094, [0.1, 1.5, 12], [0.4, 1.4, 8], 34)],
  'rel-b': [E_(2095, [1.2, 1.5, 12.5], [0.6, 1.4, 8], 35), E_(2222, [0.6, 1.5, 11.5], [0.6, 1.4, 8], 32)],
  dezembro: [E_(2223, [1.2, 1.8, 17], [-0.5, 1.3, 9], 40), E_(2366, [0.5, 1.7, 15], [-3, 1.3, 9], 38)],
  comendo: [E_(2367, [-4, 0.9, 6], [0, 1.0, -4], 40), E_(2439, [3, 1.2, 5], [0, 1.0, -4], 38)],
  duvida: [E_(2440, [OX + 0.3, OY + 2.0, 5.0], [OX, OY + 1.2, -2.2], 44), E_(2619, [OX + 0.1, OY + 1.9, 4.1], [OX, OY + 1.25, -2.3], 40)],
  fecho: [E_(2620, [4.4, 1.9, 11], [0, 1.9, 0], 42), E_(2700, [2.2, 2.2, 8.4], [0, 2.1, 0], 36), E_(2735, [1.6, 2.3, 7.2], [0, 2.0, 0], 34)],
};
const KICKS = [{ f: 1573, a: 0.04 }, { f: 1600, a: 0.05 }, { f: 1620, a: 0.04 }, { f: 2711, a: 0.03 }];
export const camAt = (f) => {
  const S = shotAt(f), c = camFromKeys(CAMS[S.id], f, { creep: 0.0008, kicks: KICKS });
  c.flash = 0;
  if (S.id === 'emperrou' || S.id === 'grupinhos') { const sh = S.id === 'emperrou' ? 0.04 : 0.015; c.look = [c.look[0] + Math.sin(f * 1.7) * sh, c.look[1] + Math.cos(f * 2.1) * sh, c.look[2]]; }
  if (S.light !== 'office') c.shadowAt = [c.look[0], 0, c.look[2]];
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), L = camAt(f).look;
  const focus = dist(C.pos, L);
  const wide = ['faceoff', 'placa', 'invasao', 'divisao', 'grupinhos', 'comboio', 'comendo', 'facil', 'recuo', 'dezembro'].includes(S.id);
  return { focus, cinf: wide ? 4 : (S.id === 'emu-hook' || S.id === 'hat' || S.id === 'armas' || S.id === 'emperrou' ? 12 : 8) };
};

// ---------- atores (cartões 2D) ----------
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
export const actorsAt = (f, T) => {
  const S = shotAt(f), W = worldAt(f), out = [];
  const I = (seed) => idle(f, seed), bl = (s) => blinkAt(f, s);
  const sc = 0.8, tint = S.light === 'golden' ? '#ffe2c8' : '#ffffff';
  const A = (who, o, pos, extra = {}) => out.push(R(T, who, { ...o }, pos, { s: sc, tint, ground: pos[1] > 50 ? 100 : 0, ...extra }));
  switch (S.id) {
    case 'faceoff':
      for (let i = 0; i < 5; i++) A(i % 2 ? 'soldierB' : 'soldier', { seed: 10 + i, expr: 'stern', L: 'hip', R: 'hip', look: 0, blink: bl(10 + i), ...I(10 + i) }, [-3.6 + i * 1.8, 0, 12]);
      break;
    case 'municao':
      A('soldier', { seed: 11, expr: 'grin', L: 'point', R: 'hip', look: 0.5, blink: bl(11), ...I(11) }, [4.7, 0, 8.0]);
      break;
    case 'fazendeiros':
      A('farmer', { seed: 21, expr: 'stern', L: 'cross', R: 'cross', blink: bl(21), ...I(21) }, [-1.1, 0, 10.1]);
      A('farmerB', { seed: 22, expr: f > 530 ? 'nervous' : 'stern', L: 'hip', R: 'hip', blink: bl(22), ...I(22) }, [0, 0, 9.9]);
      A('farmerC', { seed: 23, expr: 'stern', L: 'hip', R: 'cross', blink: bl(23), ...I(23) }, [1.1, 0, 10.2]);
      break;
    case 'invasao':
      A('farmer', { seed: 21, expr: f > 650 ? 'shock' : 'nervous', L: f > 650 ? 'cheek' : 'hip', R: f > 650 ? 'cheek' : 'hip', blink: 0 }, [1.2, 0, 7]);
      A('farmerB', { seed: 22, expr: f > 650 ? 'shock' : 'nervous', L: 'up', R: 'up', blink: 0 }, [-0.1, 0, 7.3]);
      break;
    case 'governo': {
      A('official', { seed: 31, expr: 'neutral', L: 'cross', R: 'hang', blink: bl(31), ...I(31) }, [OX, OY, -3.5], { ground: 100 });
      A('farmer', { seed: 21, expr: 'nervous', L: 'point', R: 'hip', look: 0.3, blink: bl(21), ...I(21) }, [OX - 0.6, OY, -0.3], { ground: 100 });
      A('farmerB', { seed: 22, expr: 'nervous', L: 'hip', R: 'up', blink: bl(22), ...I(22) }, [OX + 0.6, OY, -0.5], { ground: 100 });
      break; }
    case 'comboio': {
      const d = W.trucks[0]; if (d) [[-1.6, 'soldier', 1], [-0.5, 'soldierB', 2], [0.5, 'soldier', 3]].forEach(([dx, who, k]) => A(who, { seed: 40 + k, expr: 'stern', L: 'hip', R: 'hip', blink: bl(40 + k) }, [d[0] - dx, 1.15, d[1]], { s: 0.7, blob: false }));
      break; }
    case 'meredith':
      A('soldier', { seed: 41, expr: 'stern', L: 'hip', R: 'hip', blink: bl(41), ...I(41) }, [-0.65, 0, 8.1]);
      A('major', { seed: 42, expr: f > 960 ? 'grin' : 'stern', L: 'hip', R: f > 960 ? 'thumb' : 'hip', blink: bl(42), ...I(42) }, [0, 0, 7.8], { s: 0.86 });
      A('soldierB', { seed: 43, expr: 'neutral', L: 'cross', R: 'hang', blink: bl(43), ...I(43) }, [0.65, 0, 8.2]);
      break;
    case 'armas':
      A('major', { seed: 42, expr: 'grin', L: 'point', R: 'hip', look: -0.4, blink: bl(42), ...I(42) }, [0.15, 0, 6.8], { s: 0.86 });
      break;
    case 'facil':
      A('major', { seed: 42, expr: 'grin', L: 'hip', R: 'thumb', blink: bl(42), ...I(42) }, [0, 0, 7.8], { s: 0.86 });
      if (f > 1190) { A('soldier', { seed: 41, expr: 'nervous', L: 'hip', R: 'hip', look: -0.5, blink: bl(41) }, [-0.9, 0, 7.7]); A('soldierB', { seed: 43, expr: 'nervous', L: 'cross', R: 'hang', look: 0.5 }, [0.9, 0, 7.7]); }
      break;
    case 'divisao': break;
    case 'grupinhos': {
      const sw = (s) => ({ L: 'temple', R: 'hang', swirl: q((f * 0.4 + s) % 6.283, 1), expr: 'dazed' });
      A('major', { seed: 42, ...sw(0), look: Math.sin(f * 0.1) * 0.6 }, [0, 0, 2.2], { s: 0.86 });
      A('soldier', { seed: 41, expr: 'shock', L: 'cheek', R: 'cheek', look: Math.sin(f * 0.13) * 0.6 }, [-1.4, 0, 3.0]);
      A('soldierB', { seed: 43, expr: 'nervous', L: 'up', R: 'up', look: Math.sin(f * 0.11 + 1) * 0.6 }, [1.4, 0, 3.0]);
      break; }
    case 'perseguicao': {
      const d = W.trucks[0]; if (d) { A('soldier', { seed: 41, expr: 'shock', L: 'up', R: 'up', blink: 0 }, [d[0] - 1.4, 1.15, d[1] + 0.3], { s: 0.7, blob: false }); A('major', { seed: 42, expr: 'stern', L: 'point', R: 'hip', blink: 0 }, [d[0] - 0.2, 1.15, d[1] - 0.3], { s: 0.72, blob: false }); }
      break; }
    case 'emperrou':
      A('soldier', { seed: 41, expr: f % 20 < 10 ? 'pained' : 'shock', L: 'cheek', R: 'hang', headTilt: q(5 * Math.sin(f * 0.6), 1), blink: 0 }, [0.85, 0, 7.4], { s: 0.82 });
      A('major', { seed: 42, expr: 'stern', L: 'hip', R: 'hip', look: 0.5, blink: bl(42) }, [-0.95, 0, 7.7], { s: 0.84 });
      break;
    case 'recuo': {
      const ds = W.trucks; [[0, [-1.4, 'soldier'], [-0.4, 'soldierB'], [0.6, 'soldier']]].forEach(([i, ...ppl]) => { const d = ds[0]; if (d) ppl.forEach(([dx, who], k) => A(who, { seed: 50 + k, expr: 'pained', L: 'hang', R: 'cheek', headTilt: q(8 * Math.sin(f * 0.08 + k), 1), blink: 0 }, [d[0] - dx, 1.15, d[1]], { s: 0.7, blob: false })); });
      break; }
    case 'reclamam': {
      A('official', { seed: 31, expr: f > 1851 ? 'neutral' : 'nervous', L: f > 1851 ? 'point' : 'cross', R: 'hang', blink: bl(31), ...I(31) }, [OX, OY, -3.5], { ground: 100 });
      A('farmer', { seed: 21, expr: 'stern', L: 'up', R: 'up', blink: 0, bob: q(Math.abs(Math.sin(f * 0.4)) * 0.03, 3) }, [OX - 0.6, OY, -0.3], { ground: 100 });
      A('farmerB', { seed: 22, expr: 'shock', L: 'up', R: 'up', blink: 0, bob: q(Math.abs(Math.sin(f * 0.4 + 1)) * 0.03, 3) }, [OX + 0.6, OY, -0.5], { ground: 100 });
      break; }
    case 'rel-a':
      A('major', { seed: 42, expr: 'grin', L: 'point', R: 'hip', look: 0.4, blink: bl(42), ...I(42) }, [-1.05, 0, 8.6], { s: 0.86 });
      break;
    case 'rel-b':
      A('major', { seed: 42, expr: f > 2160 ? 'pained' : 'grin', L: 'point', R: 'hip', look: 0.4, blink: bl(42), ...I(42) }, [-1.05, 0, 8.6], { s: 0.86 });
      break;
    case 'dezembro': {
      const wv = f * 0.3;
      A('major', { seed: 42, expr: 'stern', L: 'hip', R: 'wave', wv, blink: bl(42), ...I(42) }, [-1.1, 0, 8.6], { s: 0.86 });
      A('soldier', { seed: 41, expr: 'grin', L: 'thumb', R: 'hip', blink: bl(41), ...I(41) }, [1.2, 0, 8.4]);
      A('soldierB', { seed: 43, expr: 'neutral', L: 'wave', wv: wv + 1, R: 'hang', blink: bl(43), ...I(43) }, [2.0, 0, 8.7]);
      break; }
    case 'duvida':
      A('prof', { seed: 61, expr: 'nervous', L: 'temple', R: 'hip', swirl: q((f * 0.3) % 6.283, 1), look: 0.5, blink: bl(61), ...I(61) }, [OX - 0.8, OY, -0.6], { ground: 100 });
      A('prof2', { seed: 62, expr: f > 2540 ? 'pained' : 'neutral', L: 'cheek', R: 'cross', look: -0.5, blink: bl(62), ...I(62) }, [OX + 0.8, OY, -0.6], { ground: 100 });
      break;
    case 'fecho': {
      const sad = f > 2660;
      A('soldier', { seed: 41, expr: sad ? 'pained' : 'neutral', L: 'belly', R: 'belly', blink: bl(41), ...I(41) }, [-1.4, 0, 1.4]);
      A('major', { seed: 42, expr: sad ? 'pained' : 'stern', L: 'cross', R: 'cross', blink: bl(42), ...I(42) }, [-0.7, 0, 2.2], { s: 0.86 });
      A('farmer', { seed: 21, expr: 'laugh', L: 'up', R: 'up', bob: q(Math.abs(Math.sin(f * 0.3)) * 0.03, 3) }, [1.4, 0, 1.4]);
      A('farmerB', { seed: 22, expr: 'grin', L: 'up', R: 'up', bob: q(Math.abs(Math.sin(f * 0.3 + 1)) * 0.03, 3) }, [0.8, 0, 2.4]);
      break; }
  }
  return out;
};

// ---------- efeitos 2D ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  const dust = (key, x, z, t, s = 6) => out.push(FX(key + q(t, 2), (p) => T.fxDust(p, t, '#e9cf9c'), [x, 1.8, z], s, { tint: '#ffe6b8' }));
  if (S.id === 'invasao') for (let j = 0; j < 4; j++) { const t = q(((f - 578) / 40 + j * 0.25) % 1, 2); const x = lerp(34, -34, ramp(f, 578, 726)) + 6 + j * 3; dust('inv' + j, x, -10 - j * 3, t, 8); }
  
  if (S.id === 'comboio') { const d = worldAt(f).trucks[0]; if (d) dust('cb', d[0] + 4, d[1], q(((f - 815) / 30) % 1, 2), 5); }
  if (S.id === 'perseguicao') { const d = worldAt(f).trucks[0]; if (d) dust('ps', d[0] - 4, 8, q(((f - 1487) / 24) % 1, 2), 5); dust('pe', -4 + 0.42 * (f - 1487) - 3, 7, q(((f - 1487) / 18) % 1, 2), 3); }
  if (S.id === 'emperrou') { const t = q(((f - 1573) / 30) % 1, 2); out.push(FX('smk' + t, (p) => { p.g.translate(150, 400); T.fxPuff(p, t); }, [0.0, 2.0, 8.4], 1.6)); if (f < 1600) { const u = q(((f - 1573) % 5) / 5, 2); out.push(FX('sh' + u, (p) => { p.g.translate(100, 300); T.fxStars(p, u); }, [0.1, 1.5, 8.8], 0.9)); } }
  if (S.id === 'recuo' && f >= 1690) { const d = worldAt(f).trucks[0]; if (d) dust('rc', d[0] + 3, d[1], q(((f - 1690) / 28) % 1, 2), 5); }
  if (S.id === 'dezembro' && f >= 2310) { const d = worldAt(f).trucks[0]; if (d) dust('dz', d[0] + 3, d[1], q(((f - 2310) / 28) % 1, 2), 5); }
  if (S.id === 'fecho' && f > 2640 && f < 2700) { const t = q(((f - 2640) / 30) % 1, 2); out.push(FX('st' + t, (p) => { p.g.translate(100, 100); T.fxStars(p, t); }, [0, 3.3, 0.6], 1.2)); }
  return out;
};
