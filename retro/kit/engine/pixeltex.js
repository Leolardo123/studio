// Procedural pixel-art textures: tiny canvases (16/32 px), hand-picked palettes, ordered dithering, drawn with fillRect so
// nothing is ever blurred. Textures use NearestFilter + RepeatWrapping.
import * as THREE from './lib/three.module.js';
import { EARTH } from './earthmap.js';

const rngOf = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

export const PAL = {
  grass: ['#2f6b2a', '#3f8a35', '#58a845', '#7cc65a'], dirt: ['#4a2f1f', '#63402a', '#7e5738', '#9a7048'],
  stone: ['#3a3d4a', '#51556a', '#6c7188', '#8d93aa'], brick: ['#5a1f26', '#8a3238', '#b04a44', '#d87a64'],
  wood: ['#4a2a18', '#6a3d22', '#8a5530', '#a87442'], water: ['#17356b', '#1f55a8', '#2f7fd6', '#7cc4ff'],
  sand: ['#b88b4a', '#d4a85c', '#e6c47a', '#f3dc9b'], snow: ['#9fb4d6', '#c8d6ee', '#e8f0fb', '#ffffff'],
  metal: ['#2c3038', '#474d5a', '#6d7585', '#a4aec0'], lava: ['#6b0d0d', '#b02a0f', '#ee6a12', '#ffd23a'],
  night: ['#0a0a1e', '#14143a', '#1f1f5c', '#3a3a8a'], leaf: ['#1e4d2b', '#2f7a3a', '#48a84a', '#8ee06a'],
  roof: ['#4a1620', '#7a2230', '#a83a3a', '#d4604a'], cloud: ['#b8c8e8', '#d8e4f6', '#f0f5ff', '#ffffff'],
  checker: ['#202030', '#3a3a58', '#6a6a98', '#a8a8d8'], neon: ['#2a0a3a', '#7a1fa8', '#ff3fa0', '#3ff0ff'],
  rock: ['#4a4038', '#6a5a4c', '#8a7a68', '#a89a86'], strata: ['#6a3a2a', '#8f5236', '#b8744a', '#d8a070'], basalt: ['#17151a', '#26232b', '#3a353f', '#57505c'],
  asphalt: ['#25262c', '#2f3038', '#3a3b44', '#4a4b55'], pave: ['#6a6a70', '#85858c', '#9c9ca4', '#b8b8c0'], concrete: ['#6e6e72', '#85858a', '#9a9aa0', '#b4b4ba'],
  plowed: ['#3a2416', '#553420', '#70482c', '#8a5e3a'], tiles: ['#aab0bc', '#c4cad6', '#dde2ea', '#f2f5fa'], cobble: ['#3c3a40', '#56535a', '#737078', '#93909a'],
};

function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
const fill = (x, col, a, b, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
/** pick palette index from a 0..1 value with ordered dither at pixel (i,j) */
const dith = (v, i, j, n = 4) => Math.max(0, Math.min(n - 1, Math.floor(v * (n - 1) + (B4[j & 3][i & 3] + 0.5) / 16 - 0.5 + 0.5)));
const noise2 = (r, n) => Array.from({ length: n * n }, () => r());
function smoothNoise(r, n, cell) {
  const g = (n / cell + 2) | 0, pts = Array.from({ length: g * g }, () => r());
  return (i, j) => { const x = i / cell, y = j / cell, x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0; const p = (a, b) => pts[(b % g) * g + (a % g)]; const s = (t) => t * t * (3 - 2 * t); return (p(x0, y0) * (1 - s(fx)) + p(x0 + 1, y0) * s(fx)) * (1 - s(fy)) + (p(x0, y0 + 1) * (1 - s(fx)) + p(x0 + 1, y0 + 1) * s(fx)) * s(fy); };
}

/** Generators return a canvas of size n. Each takes (n, seed, pal). */
export const GEN = {
  grass(n, seed, p = PAL.grass) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(f(i, j) * 0.8 + r() * 0.2, i, j)], i, j); for (let k = 0; k < n; k++) { const i = (r() * n) | 0, j = (r() * n) | 0; fill(x, p[3], i, j, 1, 2); } return c; },
  dirt(n, seed, p = PAL.dirt) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 5); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(f(i, j) * 0.7 + r() * 0.3, i, j)], i, j); for (let k = 0; k < n / 2; k++) fill(x, p[0], (r() * n) | 0, (r() * n) | 0, 2, 1); return c; },
  sand(n, seed, p = PAL.sand) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 6); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(0.5 + 0.5 * Math.sin((i + j * 0.5 + f(i, j) * 6) * 0.9) * 0.6 + (r() - 0.5) * 0.2, i, j)], i, j); return c; },
  snow(n, seed, p = PAL.snow) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 5); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[1 + dith(f(i, j), i, j, 3)], i, j); for (let k = 0; k < n; k++) fill(x, p[0], (r() * n) | 0, (r() * n) | 0); return c; },
  stone(n, seed, p = PAL.stone) { const [c, x] = canvas(n), r = rngOf(seed); fill(x, p[1], 0, 0, n, n); const h = n / 4 | 0; for (let row = 0; row < 4; row++) { const off = row % 2 ? h : 0; for (let col = -1; col < 3; col++) { const w = (n / 2) | 0, x0 = col * w + off, v = (r() * 3) | 0; fill(x, p[1 + (v === 2 ? 1 : 0)], x0 + 1, row * h + 1, w - 2, h - 2); fill(x, p[3], x0 + 1, row * h + 1, w - 2, 1); fill(x, p[0], x0 + 1, row * h + h - 1, w - 2, 1); fill(x, p[0], x0, row * h, 1, h); } } return c; },
  brick(n, seed, p = PAL.brick) { const [c, x] = canvas(n), r = rngOf(seed); fill(x, p[0], 0, 0, n, n); const h = n / 4 | 0; for (let row = 0; row < 4; row++) { const off = row % 2 ? n / 4 : 0; for (let col = -1; col < 2; col++) { const w = n / 2, x0 = col * w + off; fill(x, p[1 + ((r() * 2) | 0)], x0 + 1, row * h + 1, w - 1, h - 1); fill(x, p[3], x0 + 1, row * h + 1, w - 1, 1); } } return c; },
  wood(n, seed, p = PAL.wood) { const [c, x] = canvas(n), r = rngOf(seed); const pw = n / 4 | 0; for (let k = 0; k < 4; k++) { fill(x, p[1 + (k % 2)], k * pw, 0, pw, n); for (let j = 0; j < n; j++) if (r() < 0.25) fill(x, p[0], k * pw + 1 + ((r() * (pw - 2)) | 0), j); fill(x, p[0], k * pw, 0, 1, n); fill(x, p[3], k * pw + 1, 0, 1, n); } return c; },
  planks(n, seed, p = PAL.wood) { const [c, x] = canvas(n), r = rngOf(seed); const ph = n / 4 | 0; for (let k = 0; k < 4; k++) { fill(x, p[1 + (k % 2)], 0, k * ph, n, ph); for (let i = 0; i < n; i++) if (r() < 0.2) fill(x, p[0], i, k * ph + 1 + ((r() * (ph - 2)) | 0)); fill(x, p[0], 0, k * ph + ph - 1, n, 1); fill(x, p[3], 0, k * ph, n, 1); } return c; },
  water(n, seed, p = PAL.water) { const [c, x] = canvas(n), r = rngOf(seed); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(0.45 + 0.35 * Math.sin(i * 0.8 + Math.sin(j * 0.6) * 2) * 0.5 + (r() - 0.5) * 0.1, i, j)], i, j); for (let k = 0; k < n / 2; k++) fill(x, p[3], (r() * n) | 0, (r() * n) | 0, 2, 1); return c; },
  metal(n, seed, p = PAL.metal) { const [c, x] = canvas(n), r = rngOf(seed); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(0.45 + (r() - 0.5) * 0.3 + (i < 2 || j < 2 ? 0.3 : 0), i, j)], i, j); for (const [a, b] of [[2, 2], [n - 3, 2], [2, n - 3], [n - 3, n - 3]]) { fill(x, p[0], a, b, 2, 2); fill(x, p[3], a, b); } fill(x, p[0], 0, n - 1, n, 1); return c; },
  lava(n, seed, p = PAL.lava) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(f(i, j), i, j)], i, j); return c; },
  leaves(n, seed, p = PAL.leaf) { const [c, x] = canvas(n), r = rngOf(seed); fill(x, p[1], 0, 0, n, n); for (let k = 0; k < n * 2; k++) { const i = (r() * n) | 0, j = (r() * n) | 0, t = (r() * 4) | 0; fill(x, p[t], i, j, 2, 2); } return c; },
  roof(n, seed, p = PAL.roof) { const [c, x] = canvas(n); const h = n / 4 | 0; for (let row = 0; row < 4; row++) for (let i = 0; i < n; i++) { fill(x, p[1 + ((i >> 2) + row) % 2], i, row * h, 1, h); fill(x, p[0], i, row * h + h - 1); fill(x, p[3], i, row * h); } return c; },
  checker(n, seed, p = PAL.checker) { const [c, x] = canvas(n), s = n / 4 | 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) fill(x, p[(i + j) % 2 ? 1 : 2], i * s, j * s, s, s); return c; },
  neon(n, seed, p = PAL.neon) { const [c, x] = canvas(n); fill(x, p[0], 0, 0, n, n); for (let i = 0; i < n; i += 8) { fill(x, p[1], i, 0, 1, n); fill(x, p[1], 0, i, n, 1); } fill(x, p[2], 0, 0, n, 1); fill(x, p[3], 0, 0, 1, n); return c; },
  cloud(n, seed, p = PAL.cloud) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 5); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(f(i, j), i, j)], i, j); return c; },
  stars(n, seed, p = PAL.night) { const [c, x] = canvas(n), r = rngOf(seed); fill(x, p[0], 0, 0, n, n); for (let k = 0; k < n / 2; k++) fill(x, k % 5 ? p[3] : '#ffffff', (r() * n) | 0, (r() * n) | 0); return c; },
  // ---- cenários vastos (world.js / places.js)
  rock(n, seed, p = PAL.rock) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 5); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(f(i, j) * 0.75 + r() * 0.25, i, j)], i, j); for (let k = 0; k < n / 3; k++) { let i = (r() * n) | 0, j = (r() * n) | 0; for (let q = 0; q < 5; q++) { fill(x, p[0], i % n, j % n); i += 1; j += r() > 0.5 ? 1 : 0; } } return c; },
  strata(n, seed, p = PAL.strata) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 8); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const b = Math.floor((j + f(i, j) * 3) / (n / 6)); fill(x, p[(b * 3 + (r() < 0.12 ? 1 : 0)) % 4], i, j); } return c; },
  basalt(n, seed, p = PAL.basalt) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[dith(f(i, j) * 0.8 + r() * 0.2, i, j)], i, j); return c; },
  asphalt(n, seed, p = PAL.asphalt) { const [c, x] = canvas(n), r = rngOf(seed); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[r() < 0.08 ? 3 : r() < 0.3 ? 2 : 1], i, j); for (let k = 0; k < 3; k++) { let i = (r() * n) | 0, j = (r() * n) | 0; for (let q = 0; q < 6; q++) { fill(x, p[0], i % n, j % n); i += r() > 0.5 ? 1 : 0; j += 1; } } return c; },
  pave(n, seed, p = PAL.pave) { const [c, x] = canvas(n), r = rngOf(seed), s = n / 2; for (let b = 0; b < 4; b++) { const i0 = (b % 2) * s, j0 = (b >> 1) * s; fill(x, p[1 + ((r() * 2) | 0)], i0, j0, s, s); for (let k = 0; k < s; k++) if (r() < 0.3) fill(x, p[3], i0 + ((r() * s) | 0), j0 + ((r() * s) | 0)); fill(x, p[0], i0, j0, s, 1); fill(x, p[0], i0, j0, 1, s); } return c; },
  concrete(n, seed, p = PAL.concrete) { const [c, x] = canvas(n), r = rngOf(seed), f = smoothNoise(r, n, 7); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[1 + dith(f(i, j) * 0.7 + r() * 0.3, i, j, 3)], i, j); fill(x, p[0], 0, 0, n, 1); return c; },
  plowed(n, seed, p = PAL.plowed) { const [c, x] = canvas(n), r = rngOf(seed); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fill(x, p[(i % 4 < 2 ? 2 : 1) + (r() < 0.15 ? 1 : 0) - (i % 4 === 3 ? 1 : 0)], i, j); return c; },
  tiles(n, seed, p = PAL.tiles) { const [c, x] = canvas(n), s = n / 2; for (let b = 0; b < 4; b++) { const i0 = (b % 2) * s, j0 = (b >> 1) * s; fill(x, p[(b % 2) ^ (b >> 1) ? 2 : 3], i0, j0, s, s); fill(x, p[0], i0, j0, s, 1); fill(x, p[0], i0, j0, 1, s); fill(x, p[1], i0 + 1, j0 + s - 1, s - 1, 1); } return c; },
  cobble(n, seed, p = PAL.cobble) { const [c, x] = canvas(n), r = rngOf(seed); fill(x, p[0], 0, 0, n, n); const s = n / 4; for (let row = 0; row < 4; row++) for (let col = -1; col < 4; col++) { const x0 = col * s + (row % 2 ? s / 2 : 0); fill(x, p[1 + ((r() * 3) | 0)], x0 + 1, row * s + 1, s - 1, s - 1); fill(x, p[3], x0 + 1, row * s + 1, s - 2, 1); } return c; },
};
// mapa-múndi real em pixel art (Natural Earth, gerado por tools/make_earth_tex.py): use tex: 'earth' numa esfera
GEN.earth = () => { const c = document.createElement('canvas'); c.width = EARTH.w; c.height = EARTH.h; const x = c.getContext('2d'), img = x.createImageData(EARTH.w, EARTH.h), b = atob(EARTH.b64), rgb = EARTH.pal.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)));
  for (let i = 0; i < b.length; i++) { const v = b.charCodeAt(i); for (const [k, idx] of [[0, v >> 4], [1, v & 15]]) { const o = (i * 2 + k) * 4, q = rgb[idx]; img.data[o] = q[0]; img.data[o + 1] = q[1]; img.data[o + 2] = q[2]; img.data[o + 3] = 255; } }
  x.putImageData(img, 0, 0); return c; };
export const TEX_NAMES = Object.keys(GEN);

const cache = new Map();
/** tex('grass', {tile:[8,8], size:16, seed:1, pal:PAL.grass}) -> THREE.Texture (shared per args) */
export function tex(name, { tile = [1, 1], size = 16, seed = 1, pal } = {}) {
  const key = [name, size, seed, pal ? pal.join() : ''].join('|');
  let t = cache.get(key);
  if (!t) {
    t = new THREE.CanvasTexture((GEN[name] || GEN.checker)(size, seed, pal || PAL[name]));
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
    cache.set(key, t);
  }
  const u = t.clone(); u.image = t.image; u.needsUpdate = true; u.repeat.set(tile[0], tile[1]);
  u.magFilter = u.minFilter = THREE.NearestFilter; u.generateMipmaps = false; return u;
}

/** Contact sheet with every texture (preview / skill docs). */
export function texSheet(scale = 6, n = 16) {
  const names = TEX_NAMES, c = document.createElement('canvas'); c.width = names.length * (n * scale + 6); c.height = n * scale * 2 + 20;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#14101c'; x.fillRect(0, 0, c.width, c.height); x.font = '10px monospace'; x.fillStyle = '#eee';
  names.forEach((nm, i) => { const g = (GEN[nm])(n, 3, PAL[nm]); x.drawImage(g, i * (n * scale + 6) + 3, 4, n * scale, n * scale); x.drawImage(g, i * (n * scale + 6) + 3, n * scale + 8, n * scale / 2 | 0, n * scale / 2 | 0); x.fillText(nm, i * (n * scale + 6) + 3, c.height - 4); });
  return c;
}
