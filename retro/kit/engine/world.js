// Mundo "vasto": relevo, silhuetas de horizonte com paralaxe, sol/lua, nuvens em sprite, água animada, hora do dia, clima
// e a fusão de malhas estáticas (muitos objetos, poucas chamadas de desenho). Usado por buildEnv (props.js).
// Campos novos de um env: terrain, backdrop, water, clouds, sun, time, weather (ver references/retro.md, seção "Cenários vastos").
import * as THREE from './lib/three.module.js';
import { tex } from './pixeltex.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, z, s) => { const h = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x, z, s) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v); };
export const fbm = (x, z, s = 1, oct = 4) => { let a = 0.5, f = 1, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += a * vnoise(x * f, z * f, s + i * 13); n += a; a *= 0.5; f *= 2.03; } return t / n; };
const mixHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// ---------------------------------------------------------------- relevo
// flat = raio plano no centro (onde os atores pisam, y = 0); fall = distância até o relevo atingir a altura cheia.
// mats: faixas por altura relativa [até, textura] (null = textura do chão do env); steep = textura das encostas íngremes.
export const TERRAINS = {
  plain: { amp: 0.8, scale: 0.03, flat: 12, fall: 20 },
  hills: { amp: 4.5, scale: 0.03, flat: 11, fall: 22, mats: [[0.72, null], [1, 'rock']] },
  mountains: { amp: 26, scale: 0.016, flat: 24, fall: 50, ridged: true, mats: [[0.16, null], [0.52, 'rock'], [1, 'snow']], steep: 'rock' },
  dunes: { amp: 3.2, scale: 0.045, flat: 9, fall: 14, dune: true },
  coast: { amp: 2.2, scale: 0.035, flat: 9, fall: 16, sea: { dir: 180, shore: 15, depth: 3.5 }, shoreTex: 'sand' },
  island: { amp: 3.5, scale: 0.04, flat: 8, fall: 10, sea: { ring: 26, depth: 3.5 }, shoreTex: 'sand' },
  valley: { amp: 24, scale: 0.02, corridor: 13, fall: 34, ridged: true, mats: [[0.2, null], [0.6, 'rock'], [1, 'snow']], steep: 'rock' },
  canyon: { amp: 13, scale: 0.05, corridor: 7, fall: 5, cliff: true, mats: [[0.04, null], [1, 'strata']], steep: 'strata' },
  volcanic: { amp: 9, scale: 0.03, flat: 12, fall: 26, ridged: true, mats: [[1, 'basalt']], steep: 'basalt' },
};
function heightFn(T) {
  const sd = T.seed || 3, sea = T.sea, sa = sea && sea.dir != null ? (sea.dir * Math.PI) / 180 : 0;
  const hf = (x, z) => {
    let n = fbm(x * T.scale, z * T.scale, sd, 4);
    if (T.ridged) n = Math.pow(1 - Math.abs(2 * n - 1), 1.6) * 0.75 + fbm(x * T.scale * 3, z * T.scale * 3, sd + 9, 2) * 0.25;
    if (T.dune) n = 0.5 + 0.5 * Math.sin(x * 0.22 + z * 0.07 + n * 5) * (0.5 + 0.5 * n);
    const m = T.corridor ? smooth(T.corridor, T.corridor + T.fall, Math.abs(x)) : smooth(T.flat, T.flat + T.fall, Math.hypot(x, z));
    let h = T.amp * (T.cliff ? 0.72 + 0.28 * n : n) * m;
    if (sea) h -= smooth(-5, 9, seaD(x, z)) * (sea.depth + h);
    return h;
  };
  const seaD = (x, z) => (sea.ring ? Math.hypot(x, z) - sea.ring : x * Math.sin(sa) + z * Math.cos(sa) - sea.shore);   // > 0 = mar adentro
  hf.seaD = sea ? seaD : null; return hf;
}
/** Malha de relevo com faixas de material por altura/declive. Devolve { mesh, heightAt, waterY }. */
export function makeTerrain(spec, ground, need = 0) {
  const T = { ...(TERRAINS[typeof spec === 'string' ? spec : spec.type] || TERRAINS.hills), ...(typeof spec === 'object' ? spec : {}) };
  if (need && !(typeof spec === 'object' && spec.flat != null)) { T.flat = Math.max(T.flat || 0, need); if (T.corridor) T.corridor = Math.max(T.corridor, need * 0.4); }   // lugares (cidade, fazenda...) precisam de chão plano
  const size = T.size || 300, seg = T.seg || 84, hf = heightFn(T), half = size / 2, st = size / seg, tile = T.tile || 4;
  const mats = (T.mats || [[1, null]]).map(([up, name]) => [up, name]);
  const names = [...new Set([null, ...mats.map((m) => m[1]), T.steep, T.shoreTex].filter((v) => v !== undefined))];
  const bins = names.map(() => ({ p: [], u: [] }));
  const pick = (h, slope, x, z) => {
    if (T.sea && T.shoreTex && h < 0.6 && hf.seaD(x, z) > -9) return names.indexOf(T.shoreTex);
    if (T.steep && slope > (T.steepAt || 1.1) && h > 0.6) return names.indexOf(T.steep);
    const f = h / (T.amp || 1); for (const [up, name] of mats) if (f <= up) return names.indexOf(name); return names.indexOf(mats[mats.length - 1][1]);
  };
  const H = []; for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) H.push(hf(-half + i * st, -half + j * st));
  const V = (i, j) => [-half + i * st, H[j * (seg + 1) + i], -half + j * st];
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1);
    for (const tri of (i + j) % 2 ? [[a, d, b], [b, d, c]] : [[a, d, c], [a, c, b]]) {
      const h = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, slope = (Math.max(tri[0][1], tri[1][1], tri[2][1]) - Math.min(tri[0][1], tri[1][1], tri[2][1])) / st;
      const bin = bins[pick(h, slope, (tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][2] + tri[1][2] + tri[2][2]) / 3)]; for (const v of tri) { bin.p.push(v[0], v[1], v[2]); bin.u.push(v[0] / tile, v[2] / tile); }
    }
  }
  const pos = [], uv = [], geo = new THREE.BufferGeometry(), M = []; let off = 0;
  names.forEach((name, k) => {
    const n = bins[k].p.length / 3; if (!n) return;
    for (const v of bins[k].p) pos.push(v); for (const v of bins[k].u) uv.push(v); geo.addGroup(off, n, M.length); off += n;
    const g = name === null ? ground : { tex: name, size_px: 32 };
    M.push(new THREE.MeshLambertMaterial({ map: tex(g.tex, { tile: [1, 1], size: g.size_px || 16 }), flatShading: true, ...(g.color ? { color: g.color } : {}) }));
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, M); mesh.userData.keep = true;
  return { mesh, heightAt: hf, waterY: T.sea ? -0.3 : null, spec: T };
}

// ---------------------------------------------------------------- água animada
export function makeWater(spec = {}, size = 300) {
  const y = spec.y ?? -0.3, g = new THREE.Group(), t1 = tex('water', { tile: [size / 5, size / 5], size: 32, ...(spec.pal ? { pal: spec.pal } : {}) });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: t1, flatShading: true, ...(spec.color ? { color: spec.color } : {}) })); m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m);
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');   // brilhos/espuma: pixels brancos esparsos que deslizam
  for (let i = 0; i < 26; i++) { const px = (hash(i, 1, 5) * 32) | 0, py = (hash(i, 2, 5) * 32) | 0; x.fillStyle = i % 3 ? '#ffffff' : '#bfe6ff'; x.fillRect(px, py, 2 + ((hash(i, 3, 5) * 3) | 0), 1); }
  const t2 = new THREE.CanvasTexture(c); t2.magFilter = t2.minFilter = THREE.NearestFilter; t2.generateMipmaps = false; t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(size / 9, size / 9); t2.colorSpace = THREE.NoColorSpace;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t2, transparent: true, alphaTest: 0.5, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = y + 0.03; g.add(f);
  g.userData.keep = true;
  g.userData.envAnim = (t) => { const s = Math.floor(t * 8) / 8; t1.offset.set(s * 0.05, s * 0.03); t2.offset.set(-s * 0.04, s * 0.06); };
  return g;
}

// ---------------------------------------------------------------- horizonte: silhuetas em pixel art (cilindros que seguem a câmera, com leve paralaxe)
const BW = 512, BH = 96;
const prof = (seed, comps) => (x) => { let v = 0, n = 0; comps.forEach(([k, a], i) => { v += a * Math.sin((x / BW) * Math.PI * 2 * k + hash(i, seed, 2) * 6.283); n += a; }); return 0.5 + 0.5 * (v / n); };
const SIL = {
  mountains(g, seed, col, hi) {
    const p = prof(seed, [[2, 1], [3, 0.9], [5, 0.7], [9, 0.45], [17, 0.25], [31, 0.12]]), H = (x) => Math.round(18 + Math.pow(1 - Math.abs(2 * p(x) - 1), 1.3) * 70), dark = mixHex(col, '#000000', 0.2), hid = mixHex(hi, col, 0.45);
    for (let x = 0; x < BW; x++) { const h = H(x), shade = H(x + 3) > h, sn = Math.max(0, Math.round(h - 50 - ((x * 7) % 5)));   // face à sombra (lado esquerdo do pico) mais escura; neve acima de ~50 px
      g.fillStyle = col; g.fillRect(x, BH - h, 1, h); if (shade) { g.fillStyle = dark; g.fillRect(x, BH - h, 1, Math.round(h * 0.42)); } if (sn > 0) { g.fillStyle = shade ? hid : hi; g.fillRect(x, BH - h, 1, sn); } }
  },
  hills(g, seed, col, hi) { const p = prof(seed, [[2, 1], [3, 0.8], [5, 0.5], [8, 0.3]]); for (let x = 0; x < BW; x++) { const h = Math.round(10 + p(x) * 34); g.fillStyle = col; g.fillRect(x, BH - h, 1, h); g.fillStyle = hi; g.fillRect(x, BH - h, 1, 1 + (x % 4 === 0 ? 1 : 0)); } },
  dunes(g, seed, col, hi) { const p = prof(seed, [[3, 1], [4, 0.8], [7, 0.4]]); for (let x = 0; x < BW; x++) { const h = Math.round(8 + Math.pow(p(x), 1.5) * 30); g.fillStyle = col; g.fillRect(x, BH - h, 1, h); if (p(x + 1) < p(x)) { g.fillStyle = hi; g.fillRect(x, BH - h, 1, Math.round(h * 0.45)); } } },
  cliffs(g, seed, col, hi) { const p = prof(seed, [[2, 1], [5, 0.8], [11, 0.5]]); for (let x = 0; x < BW; x++) { const h = 14 + Math.round(p(Math.floor(x / 22) * 22) * 5) * 9; g.fillStyle = col; g.fillRect(x, BH - h, 1, h); g.fillStyle = hi; g.fillRect(x, BH - h, 1, 2); if (x % 7 === 0) { g.fillStyle = mixHex(col, '#000000', 0.2); g.fillRect(x, BH - h + 4, 1, h - 8); } for (let y = BH - h + 9; y < BH; y += 9) if ((x + y) % 3) { g.fillStyle = mixHex(col, '#000000', 0.12); g.fillRect(x, y, 1, 1); } } },
  forest(g, seed, col, hi) { const p = prof(seed, [[2, 1], [5, 0.6], [9, 0.3]]); for (let x = 0; x < BW; x++) { const base = 8 + p(x) * 14, tw = 7 + ((hash(Math.floor(x / 9), seed, 4) * 5) | 0), k = x % tw, h = Math.round(base + (1 - Math.abs(k - tw / 2) / (tw / 2)) * (10 + hash(Math.floor(x / tw), seed, 6) * 10)); g.fillStyle = col; g.fillRect(x, BH - h, 1, h); if (k === ((tw / 2) | 0)) { g.fillStyle = hi; g.fillRect(x, BH - h, 1, 3); } } },
  city(g, seed, col, hi) {
    let x = 0, i = 0; while (x < BW) { const w = 7 + ((hash(i, seed, 1) * 16) | 0), h = 12 + ((Math.pow(hash(i, seed, 2), 1.8) * 72) | 0); g.fillStyle = hash(i, seed, 7) > 0.5 ? col : mixHex(col, '#000000', 0.15); g.fillRect(x, BH - h, w - 1, h);
      for (let wy = BH - h + 3; wy < BH - 3; wy += 4) for (let wx = x + 2; wx < x + w - 3; wx += 3) if (hash(wx, wy, seed) > 0.55) { g.fillStyle = hi; g.fillRect(wx, wy, 1, 2); }
      if (hash(i, seed, 9) > 0.75) { g.fillStyle = col; g.fillRect(x + (w >> 1), BH - h - 6, 1, 6); } x += w; i++; }
  },
  town(g, seed, col, hi) { let x = 0, i = 0; while (x < BW) { const w = 10 + ((hash(i, seed, 1) * 10) | 0), h = 8 + ((hash(i, seed, 2) * 10) | 0); g.fillStyle = col; g.fillRect(x, BH - h, w - 2, h); for (let k = 0; k < w / 2; k++) g.fillRect(x - 1 + k, BH - h - k, w - 2 * k, 1); if (hash(i, seed, 5) > 0.5) { g.fillStyle = hi; g.fillRect(x + 3, BH - h + 3, 2, 2); } if (i % 9 === 4) { g.fillStyle = col; g.fillRect(x + 2, BH - h - 22, 3, 22); for (let k = 0; k < 4; k++) g.fillRect(x + 3 - k, BH - h - 22 - (4 - k) * 2, 1 + 2 * k, 2); } x += w + ((hash(i, seed, 8) * 6) | 0); i++; } },
  neon(g, seed, col, hi) { for (let x = 0; x < BW; x++) { const k = x % 128, h = Math.round(14 + Math.abs(64 - k) * 0.55 + (k % 16 < 8 ? 6 : 0)); g.fillStyle = col; g.fillRect(x, BH - h, 1, h); g.fillStyle = hi; g.fillRect(x, BH - h, 1, 1); if (x % 8 === 0) g.fillRect(x, BH - h, 1, h); } for (let y = BH - 40; y < BH; y += 8) { g.fillStyle = hi; g.fillRect(0, y, BW, 1); } },
};
SIL.mesas = SIL.cliffs;
const BACK_COL = { mountains: ['#4a5a7a', '#eef2ff'], hills: ['#3f7a3a', '#6aa84f'], dunes: ['#c8964a', '#f0d08a'], cliffs: ['#9a5a3a', '#d89a6a'], mesas: ['#9a5a3a', '#d89a6a'], forest: ['#1f4d2b', '#3f8a45'], city: ['#2a3350', '#ffe58a'], town: ['#5a4a42', '#ffe58a'], neon: ['#1a0a3a', '#ff3fa0'] };
/** backdrop: 'mountains' | ['hills','mountains'] | [{type, h, color, hi, y, reps, seed}]. O 1º é o mais próximo. */
export function makeBackdrop(spec, horizon, env) {
  const list = [].concat(spec).map((s) => (typeof s === 'string' ? { type: s } : s)), out = [];
  list.forEach((s, i) => {
    const draw = SIL[s.type] || SIL.hills, base = BACK_COL[s.type] || BACK_COL.hills, haze = clamp(0.28 + i * 0.22 + (s.haze || 0), 0, 0.85);
    const c = document.createElement('canvas'); c.width = BW; c.height = BH; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    draw(g, (s.seed || 5) + i * 17, mixHex(s.color || base[0], horizon, haze), s.type === 'city' || s.type === 'town' || s.type === 'neon' ? (env.night ? s.hi || base[1] : mixHex(s.color || base[0], horizon, haze + 0.12)) : mixHex(s.hi || base[1], horizon, haze * 0.8));
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; t.repeat.set(s.reps || 2 + (i % 2), 1); t.colorSpace = THREE.NoColorSpace;
    const R = 200 + i * 25, hh = (s.h || (s.type === 'mountains' ? 70 : s.type === 'city' ? 52 : 36)) * (1 + i * 0.25);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, hh, 40, 1, true), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false }));
    m.renderOrder = -0.9 - i * 0.01; m.userData = { keep: true, follow: 1 - 0.035 * (list.length - i), y0: hh / 2 - 1.5 + (s.y || 0) }; m.rotation.y = (s.rot || i * 1.3);
    out.push(m);
  });
  return out;
}

// ---------------------------------------------------------------- sol, lua e nuvens (sprites no céu, seguem a câmera)
const discTex = (kind, col) => {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), im = g.createImageData(32, 32);
  const C = new THREE.Color(col), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const d = Math.hypot(x - 15.5, y - 15.5), i = (y * 32 + x) * 4; let a = 0, k = 1;
    if (d < 8.5) { a = 1; if (kind === 'moon' && (Math.hypot(x - 12, y - 13) < 2 || Math.hypot(x - 18, y - 18) < 2.6 || Math.hypot(x - 19, y - 11) < 1.4)) k = 0.8; if (kind === 'moon' && Math.hypot(x - 20.5, y - 13) < 7.5 && false) a = 0; }
    else if (d < 15) a = (1 - (d - 8.5) / 6.5) * 0.55 > (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0, k = 0.92;
    im.data[i] = C.r * 255 * k; im.data[i + 1] = C.g * 255 * k; im.data[i + 2] = C.b * 255 * k; im.data[i + 3] = a * 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t;
};
export function makeSun(o = {}, kind = 'sun') {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(kind, o.color || (kind === 'moon' ? '#e8ecff' : '#fff2b0')), fog: false, depthTest: false, depthWrite: false, transparent: false, alphaTest: 0.5 }));   // opaco (recorte por alphaTest): entra na fila opaca logo depois do céu e fica atrás de todos os modelos
  const az = ((o.az ?? 25) * Math.PI) / 180, el = ((o.el ?? 32) * Math.PI) / 180, R = 260, sz = o.size || 46; s.scale.set(sz, sz, 1); s.renderOrder = -0.98;
  s.userData = { keep: true, follow: 1, off: [Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, -Math.cos(az) * Math.cos(el) * R] };
  return s;
}
const cloudTex = (seed, col, shade) => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 24; const g = c.getContext('2d');
  const blobs = Array.from({ length: 6 }, (_, i) => [8 + hash(i, seed, 1) * 48, 11 + hash(i, seed, 2) * 6, 5 + hash(i, seed, 3) * 6]);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 64; x++) { let d = 9; for (const [bx, by, br] of blobs) d = Math.min(d, Math.hypot((x - bx) * 0.75, y - by) / br); if (d < 1 && y < 19) { g.fillStyle = y > 15 || d > 0.8 && y > 11 ? shade : col; g.fillRect(x, y, 1, 1); } }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t;
};
export function makeClouds(o = {}, horizon = '#ffffff') {
  const n = o.n ?? 14, col = o.color || '#ffffff', shade = o.shade || mixHex(col, horizon, 0.45), g = new THREE.Group(), T = [0, 1, 2, 3, 4, 5].map((k) => cloudTex(k + (o.seed || 1) * 5, col, mixHex(shade, '#8a9ac0', 0.35)));
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T[i % 6], fog: false, depthTest: false, depthWrite: false, transparent: false, alphaTest: 0.5 }));
    const a = hash(i, 3, o.seed || 1) * 6.283, R = 150 + hash(i, 4, 1) * 80, y = (o.y?.[0] ?? 55) + hash(i, 5, 1) * ((o.y?.[1] ?? 130) - (o.y?.[0] ?? 55)), sz = 30 + hash(i, 6, 1) * 44;
    s.position.set(Math.cos(a) * R, y, Math.sin(a) * R); s.scale.set(sz, sz * 0.375, 1); s.renderOrder = -0.97; g.add(s);
  }
  g.userData = { keep: true, follow: 1, envAnim: (t) => { g.rotation.y = Math.floor(t * 6) / 6 * (o.speed ?? 0.006); } };
  return g;
}

// ---------------------------------------------------------------- hora do dia e clima (só preenchem o que o env não definiu)
export const TIMES = {
  dawn: { sky: ['#4a5aa8', '#ffc59a'], light: { amb: 0.95, sun: 1.3, dir: [-7, 2.2, 3], col: '#ffd6b8' }, stars: 0.15, sun: { az: -70, el: 9, color: '#ffd9a0', size: 60 } },
  day: {},
  dusk: { sky: ['#3a2a78', '#ff8a4a'], light: { amb: 0.9, sun: 1.3, dir: [7, 2, 2], col: '#ffb888' }, stars: 0.2, sun: { az: 70, el: 7, color: '#ffb060', size: 64 } },
  night: { sky: ['#04051a', '#1c1c52'], light: { amb: 0.62, sun: 0.55, dir: [-3, 6, 2], col: '#93a4ff' }, stars: 0.9, moon: { az: -30, el: 40 }, night: true },
};
export function applyTimeWeather(spec, base) {
  const out = { ...base }, T = TIMES[spec.time] || null, w = spec.weather;
  if (T) { for (const k of ['sky', 'light', 'stars', 'sun', 'moon', 'night']) if (T[k] !== undefined && spec[k] === undefined) out[k] = T[k]; if (T.sky && spec.fog === undefined) out.fog = [T.sky[1], base.fog[1], base.fog[2]]; }
  if (w && w !== 'clear') {
    const grey = w === 'snow' ? '#c8d2e4' : w === 'fog' ? '#b8c0c8' : '#5a6474', k = w === 'storm' ? 0.75 : 0.55;
    out.sky = [mixHex(out.sky[0], grey, k), mixHex(out.sky[1], grey, k)];
    out.fog = [out.sky[1], w === 'fog' ? 3 : out.fog[1] * 0.6, w === 'fog' ? 26 : out.fog[2] * (w === 'storm' ? 0.6 : 0.75)];
    out.light = { ...out.light, amb: out.light.amb * (w === 'storm' ? 0.72 : 0.88), sun: out.light.sun * (w === 'storm' ? 0.45 : 0.65) };
    out.sun = spec.sun; out.cloudCover = true;
    out.wfx = w === 'rain' || w === 'storm' ? [{ type: 'rain2d', n: w === 'storm' ? 150 : 100, wind: w === 'storm' ? [1.6, 0.2] : [0.5, 0] }] : w === 'snow' ? [{ type: 'snow', n: 110 }] : [];
    if (w === 'storm') out.wfx.push((t) => { const k2 = Math.floor(t / 3.3), ph = (t / 3.3 - k2) * 3.3 / 0.9; return ph < 1 ? { type: 'lightning', at: [(hash(k2, 1, 9) - 0.5) * 70, 0, -30 - hash(k2, 2, 9) * 40], t: ph, h: 34, seed: k2 + 1 } : null; });
  }
  return out;
}

// ---------------------------------------------------------------- fusão de malhas estáticas por material
/** Junta num só Mesh por material tudo que é estático dentro de root (ignora subárvores com userData.keep / spin / envAnim / update / fx ou InstancedMesh/Sprite). */
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const groups = new Map(), dead = [], inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();
  const dyn = (o) => { for (let p = o; p && p !== root; p = p.parent) { const u = p.userData || {}; if (u.keep || u.spin || u.envAnim || u.update || u.fx || u.fill) return true; } return false; };
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !o.geometry?.attributes?.position || o.renderOrder || dyn(o) || !o.visible) return;
    const mat = o.material; if (mat.transparent || mat.userData?.own) return;
    let g = o.geometry; if (g.index) g = g.toNonIndexed();
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, b = groups.get(mat) || { p: [], n: [], u: [] }; groups.set(mat, b);
    m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4); const flip = m4.determinant() < 0;
    const push = (i) => { v.fromBufferAttribute(P, i).applyMatrix4(m4); b.p.push(v.x, v.y, v.z); if (N) { v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); b.n.push(v.x, v.y, v.z); } else b.n.push(0, 1, 0); if (U) b.u.push(U.getX(i), U.getY(i)); else b.u.push(0, 0); };
    for (let i = 0; i < P.count; i += 3) { if (flip) { push(i); push(i + 2); push(i + 1); } else { push(i); push(i + 1); push(i + 2); } }
    dead.push(o);
  });
  for (const o of dead) o.parent.remove(o);
  for (const [mat, b] of groups) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    const m = new THREE.Mesh(geo, mat); m.userData.keep = true; m.frustumCulled = false; root.add(m);
  }
  return dead.length;
}
