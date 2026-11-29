// Low-poly props and environment presets (flat shading, pixel-art textures). Every environment is a THREE.Group built once.
import * as THREE from './lib/three.module.js';
import { tex, PAL } from './pixeltex.js';
import { makeTornado, makeHurricane, makeDustDevil } from './vortex.js';
import { PROP_INFO } from './catalog.js';
import { makeTerrain, makeWater, makeBackdrop, makeSun, makeClouds, applyTimeWeather, mergeStatic } from './world.js';
import { installPlaces } from './places.js';
import { makeGeomap } from './geomap.js';

// materiais compartilhados (mesma cor/textura = mesmo material): permite fundir as malhas estáticas do cenário por material (world.js mergeStatic)
const MATS = new Map();
const lam = (color, extra = {}) => { const k = 'L' + color + JSON.stringify(extra); let m = MATS.get(k); if (!m) MATS.set(k, (m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }))); return m; };
const texm = (name, tile, opts = {}, extra = {}) => { const k = 'T' + name + tile + JSON.stringify(opts) + JSON.stringify(extra); let m = MATS.get(k); if (!m) MATS.set(k, (m = new THREE.MeshLambertMaterial({ map: tex(name, { tile, ...opts }), flatShading: true, ...extra }))); return m; };
const mesh = (geo, mat, x = 0, y = 0, z = 0, p) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (p) p.add(m); return m; };
const rngOf = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** type -> (opts) => Group. opts.color overrides the main colour. All sit on y=0. */
export const PROPS = {
  tree: (o) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.14, 0.2, 1, 5), texm('wood', [1, 2]), 0, 0.5, 0, g); const l = texm('leaves', [2, 2], {}, { color: o.color || '#ffffff' }); mesh(new THREE.IcosahedronGeometry(0.9, 0), l, 0, 1.6, 0, g); mesh(new THREE.IcosahedronGeometry(0.6, 0), l, 0.3, 2.3, 0.1, g); return g; },
  pine: (o) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 5), texm('wood', [1, 1]), 0, 0.3, 0, g); const l = lam(o.color || '#2f7a3a'); for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(0.85 - i * 0.22, 0.9, 6), l, 0, 0.9 + i * 0.6, 0, g); return g; },
  snowpine: (o) => { const g = PROPS.pine({ color: o.color || '#1f5c3a' }); for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(0.7 - i * 0.2, 0.3, 6), lam('#f2f6ff'), 0, 1.15 + i * 0.6, 0, g); return g; },
  rock: (o) => { const g = new THREE.Group(); const m = mesh(new THREE.IcosahedronGeometry(0.6, 0), texm('stone', [1, 1], {}, { color: o.color || '#ffffff' }), 0, 0.35, 0, g); m.scale.set(1.2, 0.8, 1); m.rotation.y = 0.7; return g; },
  bush: (o) => { const g = new THREE.Group(); const l = texm('leaves', [1, 1], {}, { color: o.color || '#ffffff' }); mesh(new THREE.IcosahedronGeometry(0.5, 0), l, 0, 0.35, 0, g); mesh(new THREE.IcosahedronGeometry(0.35, 0), l, 0.4, 0.25, 0.1, g); return g; },
  flower: (o) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), lam('#2f7a3a'), 0, 0.15, 0, g); mesh(new THREE.OctahedronGeometry(0.1, 0), lam(o.color || '#ff5a8a'), 0, 0.34, 0, g); return g; },
  mushroom: (o) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.35, 5), lam('#f0e4cc'), 0, 0.17, 0, g); mesh(new THREE.SphereGeometry(0.3, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), lam(o.color || '#e8433f'), 0, 0.35, 0, g); return g; },
  cactus: (o) => { const g = new THREE.Group(); const m = lam(o.color || '#3f9a4a'); mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.6, 6), m, 0, 0.8, 0, g); mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 5), m, 0.4, 0.9, 0, g); mesh(new THREE.BoxGeometry(0.3, 0.1, 0.1), m, 0.28, 0.7, 0, g); mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 5), m, -0.4, 1.1, 0, g); mesh(new THREE.BoxGeometry(0.3, 0.1, 0.1), m, -0.28, 0.9, 0, g); return g; },
  house: (o) => { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(2, 1.4, 1.6), texm('brick', [2, 1.4], {}, { color: o.color || '#ffffff' }), 0, 0.7, 0, g); const r = mesh(new THREE.ConeGeometry(1.7, 0.9, 4), texm('roof', [3, 1]), 0, 1.85, 0, g); r.rotation.y = Math.PI / 4; r.scale.z = 0.85; mesh(new THREE.BoxGeometry(0.4, 0.8, 0.05), lam('#4a2a18'), 0, 0.4, 0.83, g); mesh(new THREE.BoxGeometry(0.35, 0.35, 0.05), lam('#ffe58a'), 0.6, 0.85, 0.83, g); mesh(new THREE.BoxGeometry(0.35, 0.35, 0.05), lam('#ffe58a'), -0.6, 0.85, 0.83, g); return g; },
  tower: (o) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.8, 0.9, 3, 7), texm('stone', [3, 3], {}, { color: o.color || '#ffffff' }), 0, 1.5, 0, g); mesh(new THREE.ConeGeometry(1.0, 1.1, 7), texm('roof', [3, 1]), 0, 3.55, 0, g); return g; },
  crate: (o) => { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), texm('wood', [1, 1], {}, { color: o.color || '#ffffff' }), 0, 0.4, 0, g); return g; },
  pillar: (o) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.3, 0.34, 2.4, 6), texm('stone', [1, 2], {}, { color: o.color || '#ffffff' }), 0, 1.2, 0, g); mesh(new THREE.BoxGeometry(0.9, 0.2, 0.9), texm('stone', [1, 1]), 0, 2.5, 0, g); return g; },
  lamp: (o) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 5), lam('#33384a'), 0, 1.1, 0, g); mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: o.color || '#ffe58a' }), 0, 2.3, 0, g); return g; },
  fence: () => { const g = new THREE.Group(); const m = texm('wood', [1, 1]); for (let i = -2; i <= 2; i++) mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), m, i * 0.5, 0.35, 0, g); mesh(new THREE.BoxGeometry(2.4, 0.1, 0.08), m, 0, 0.5, 0, g); mesh(new THREE.BoxGeometry(2.4, 0.1, 0.08), m, 0, 0.25, 0, g); return g; },
  coin: (o) => { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8), new THREE.MeshBasicMaterial({ color: o.color || '#ffd93b' }), 0, 0.7, 0, g); c.rotation.x = Math.PI / 2; g.userData.spin = c; return g; },
  cloud: (o) => { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: o.color || '#ffffff' }); for (const [x, y, s] of [[0, 0, 1], [0.9, -0.1, 0.75], [-0.9, -0.1, 0.7], [0.3, 0.4, 0.6]]) mesh(new THREE.IcosahedronGeometry(s * 0.7, 0), m, x, y, 0, g); g.scale.set(1.4, 0.8, 0.8); return g; },
  crystal: (o) => { const g = new THREE.Group(); const m = new THREE.MeshLambertMaterial({ color: o.color || '#6af0ff', flatShading: true, emissive: o.color || '#6af0ff', emissiveIntensity: 0.4 }); mesh(new THREE.OctahedronGeometry(0.4, 0), m, 0, 0.7, 0, g).scale.y = 2; mesh(new THREE.OctahedronGeometry(0.22, 0), m, 0.4, 0.3, 0.1, g).scale.y = 1.8; return g; },
  stalagmite: (o) => { const g = new THREE.Group(); mesh(new THREE.ConeGeometry(0.35, 1.4, 5), texm('stone', [1, 1], {}, { color: o.color || '#ffffff' }), 0, 0.7, 0, g); return g; },
  building: (o) => { const g = new THREE.Group(); const h = o.h || 4; mesh(new THREE.BoxGeometry(1.8, h, 1.8), texm('neon', [2, h / 2], { size: 32 }, { color: o.color || '#ffffff' }), 0, h / 2, 0, g); for (let j = 1; j < h; j += 1) for (const x of [-0.5, 0.1, 0.6]) if (((j * 7 + x * 13) | 0) % 3) mesh(new THREE.BoxGeometry(0.25, 0.3, 0.02), new THREE.MeshBasicMaterial({ color: '#ffe58a' }), x, j, 0.91, g); return g; },
  sign: (o) => { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.1, 1, 0.1), texm('wood', [1, 1]), 0, 0.5, 0, g); mesh(new THREE.BoxGeometry(0.8, 0.45, 0.08), texm('planks', [1, 1]), 0, 1.0, 0, g); return g; },
};

// ---- props de cena: mapa pixelado, termômetro, parede ----
const canvasTexN = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; };
PROPS.map = (o) => { const g = new THREE.Group();
  const t = canvasTexN(96, 128, (c) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 96; x++) { c.fillStyle = (x + y) % 2 ? '#1c58a8' : '#2468b8'; c.fillRect(x, y, 1, 1); }
    const poly = (pts, col, edge) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); };
    poly([[8, 10], [30, 6], [46, 22], [40, 40], [34, 60], [30, 84], [22, 108], [16, 100], [14, 70], [6, 40]], '#3f9a4a', '#1f5a28');
    poly([[60, 10], [86, 12], [94, 30], [84, 52], [74, 64], [66, 52], [62, 30]], '#d9b45a', '#8a6a2a'); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 10.67), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; g.add(m); return g; };
PROPS.thermo = (o) => { const g = new THREE.Group(); const glass = new THREE.MeshLambertMaterial({ color: '#e8f0ff', flatShading: true });
  const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3, 0.2), glass); m1.position.y = 1.5; g.add(m1);
  const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), new THREE.MeshBasicMaterial({ color: o.color || '#3f9aff' })); bulb.position.y = 0.3; g.add(bulb);
  const fill = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.22), new THREE.MeshBasicMaterial({ color: o.color || '#3f9aff' })); fill.position.y = 0.5; g.userData.fill = fill; g.add(fill); return g; };
PROPS.wall = (o) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(5, 3.2, 0.5), new THREE.MeshLambertMaterial({ map: tex('brick', { tile: [5, 3] }), flatShading: true, color: o.color || '#ffffff' })); m.position.y = 1.6; g.add(m); return g; };


// ---- vórtices de partículas (vortex.js): tornado, hurricane (alias storm), dustdevil ----
PROPS.tornado = (o) => makeTornado({ height: o.h, radius: o.radius, seed: o.seed });
PROPS.hurricane = (o) => makeHurricane({ radius: o.radius, seed: o.seed });
PROPS.storm = PROPS.hurricane;
PROPS.dustdevil = (o) => makeDustDevil({ seed: o.seed });


// ---- modelos declarativos da bible (bible/retro-props/*.json): {parts:[{shape,size,pos,rot,color,tex,tile,basic,emissive}]} ou {type, options} ----
const GEO = { box: (z) => new THREE.BoxGeometry(...(z.size || [1, 1, 1])), cyl: (z) => new THREE.CylinderGeometry(...(z.size || [0.5, 0.5, 1, 8])), cone: (z) => new THREE.ConeGeometry(...(z.size || [0.5, 1, 8])),
  ico: (z) => new THREE.IcosahedronGeometry(z.size?.[0] ?? 0.5, z.size?.[1] ?? 0), oct: (z) => new THREE.OctahedronGeometry(z.size?.[0] ?? 0.5, 0), sphere: (z) => new THREE.SphereGeometry(z.size?.[0] ?? 0.5, z.size?.[1] ?? 8, z.size?.[2] ?? 6), plane: (z) => new THREE.PlaneGeometry(...(z.size || [1, 1])) };
export function partsProp(spec) {
  return (o = {}) => {
    const g = new THREE.Group();
    for (const z of spec.parts || []) {
      const geo = (GEO[z.shape] || GEO.box)(z), col = z.color || '#ffffff';
      const mat = z.basic ? new THREE.MeshBasicMaterial({ color: col }) : z.tex ? texm(z.tex, z.tile || [1, 1], {}, { color: col }) : new THREE.MeshLambertMaterial({ color: col, flatShading: true, ...(z.emissive ? { emissive: z.emissive, emissiveIntensity: 0.4 } : {}) });
      const m = mesh(geo, mat, ...(z.pos || [0, 0, 0]), g); if (z.rot) m.rotation.set(...z.rot.map((d) => (d * Math.PI) / 180)); if (z.scale) m.scale.set(...[].concat(z.scale, z.scale, z.scale).slice(0, 3));
    }
    return g;
  };
}
/** Registra no PROPS os modelos da bible (web/bible.js). */
export function registerBible(B) {
  for (const [id, spec] of Object.entries(B?.props || {})) {
    if (PROPS[id] && spec.builtin) continue;
    if (spec.parts) PROPS[id] = partsProp(spec);
    else if (spec.type && PROPS[spec.type]) PROPS[id] = (o) => PROPS[spec.type]({ ...(spec.options || {}), ...o });
  }
}
export { PROP_INFO };

/** Environment presets. ground: {tex, tile, size}; sky: [top, horizon]; fog: [color, near, far]; light: {amb, sun, dir, col}.
 *  Todos já vêm "vastos": relevo (terrain), horizonte em camadas (backdrop), sol/lua e nuvens. Um env do story.js herda o preset e sobrescreve o que quiser. */
const ASPH = { tex: 'asphalt', tile: 70, size: 300, size_px: 32 };
export const ENV_PRESETS = {
  meadow: { sky: ['#4aa8ff', '#bfe8ff'], fog: ['#bfe8ff', 26, 120], ground: { tex: 'grass', tile: 40, size: 160 }, light: { amb: 1.15, sun: 1.6, dir: [3, 6, 4], col: '#fff3d0' }, terrain: 'hills', backdrop: ['hills', 'mountains'], sun: true, clouds: true,
    scatter: [{ type: 'tree', n: 46, r0: 6, r1: 70 }, { type: 'bush', n: 30, r0: 3, r1: 40 }, { type: 'rock', n: 12, r0: 4, r1: 45 }, { type: 'flower', n: 60, r0: 2, r1: 22, color: ['#ff5a8a', '#ffd93b', '#fff'] }] },
  desert: { sky: ['#ff9a4a', '#ffe0a0'], fog: ['#ffe0a0', 24, 110], ground: { tex: 'sand', tile: 40, size: 160 }, light: { amb: 1.2, sun: 1.7, dir: [-4, 6, 3], col: '#ffd9a0' }, terrain: 'dunes', backdrop: ['dunes', 'mesas'], sun: { az: -35, el: 38, color: '#fff0c0', size: 56 },
    scatter: [{ type: 'cactus', n: 30, r0: 4, r1: 50 }, { type: 'rock', n: 24, r0: 4, r1: 55, color: '#e8a860' }] },
  snow: { sky: ['#6a88c8', '#dfe9fb'], fog: ['#dfe9fb', 20, 100], ground: { tex: 'snow', tile: 40, size: 160 }, light: { amb: 1.3, sun: 1.2, dir: [2, 5, 4], col: '#e8f0ff' }, terrain: 'hills', backdrop: ['mountains', 'mountains'], clouds: { n: 10 },
    scatter: [{ type: 'snowpine', n: 70, r0: 5, r1: 70 }, { type: 'rock', n: 12, r0: 5, r1: 45, color: '#d0d8f0' }] },
  cave: { sky: ['#0a0614', '#1a0f2a'], fog: ['#120a1e', 6, 34], ground: { tex: 'stone', tile: 30, size: 120 }, light: { amb: 1.0, sun: 0.85, dir: [1, 5, 2], col: '#9a8aff' }, terrain: { type: 'canyon', corridor: 9, amp: 16, mats: [[1, 'rock']], steep: 'rock' },
    scatter: [{ type: 'stalagmite', n: 40, r0: 4, r1: 30 }, { type: 'crystal', n: 18, r0: 3, r1: 24, color: ['#6af0ff', '#ff6ae0', '#8aff6a'] }, { type: 'rock', n: 16, r0: 3, r1: 26 }] },
  night: { time: 'night', sky: ['#05051a', '#2a1a5a'], fog: ['#1a1040', 20, 95], ground: ASPH, light: { amb: 0.8, sun: 0.7, dir: [-2, 5, 3], col: '#9ab0ff' }, stars: 0.8, moon: { az: -30, el: 42 }, night: true, layout: 'city', backdrop: ['city'], scatter: [] },
  arcade: { stars: 0.6, sky: ['#12002a', '#5a0a6a'], fog: ['#3a0a5a', 18, 90], ground: { tex: 'neon', tile: 60, size: 200, size_px: 32 }, light: { amb: 1.0, sun: 1.0, dir: [2, 5, 3], col: '#ffb0ff' }, backdrop: ['neon'], sun: { az: 0, el: 9, color: '#ff5fa8', size: 90 },
    scatter: [{ type: 'crystal', n: 16, r0: 5, r1: 30, color: ['#3ff0ff', '#ff3fa0', '#ffd93b'] }, { type: 'coin', n: 14, r0: 3, r1: 20 }, { type: 'pillar', n: 10, r0: 8, r1: 34 }] },
  // ---- lugares prontos (cenários vastos) ----
  city: { sky: ['#4aa8ff', '#cfe8ff'], fog: ['#cfe8ff', 30, 130], ground: ASPH, light: { amb: 1.15, sun: 1.5, dir: [4, 6, 3], col: '#fff3d8' }, layout: 'city', backdrop: ['city', 'hills'], clouds: true, sun: { az: 25, el: 55 }, scatter: [] },
  oldtown: { sky: ['#8ab4e0', '#e8dcc0'], fog: ['#e8dcc0', 26, 110], ground: { tex: 'cobble', tile: 60, size: 300, size_px: 32 }, light: { amb: 1.1, sun: 1.4, dir: [3, 5, 4], col: '#ffe8c0' }, layout: { type: 'city', era: 'old', h: [2.2, 7], nx: 2 }, backdrop: ['town', 'hills'], clouds: true, scatter: [] },
  village: { sky: ['#4aa8ff', '#bfe8ff'], fog: ['#bfe8ff', 26, 120], ground: { tex: 'grass', tile: 40, size: 160 }, light: { amb: 1.15, sun: 1.6, dir: [3, 6, 4], col: '#fff3d0' }, terrain: 'hills', layout: 'village', backdrop: ['forest', 'mountains'], clouds: true, sun: true,
    scatter: [{ type: 'tree', n: 40, r0: 14, r1: 70 }, { type: 'bush', n: 20, r0: 8, r1: 40 }, { type: 'flower', n: 40, r0: 3, r1: 20, color: ['#ff5a8a', '#ffd93b', '#fff'] }] },
  farm: { sky: ['#4aa8ff', '#bfe8ff'], fog: ['#bfe8ff', 30, 140], ground: { tex: 'grass', tile: 40, size: 160 }, light: { amb: 1.15, sun: 1.6, dir: [3, 6, 4], col: '#fff3d0' }, terrain: 'plain', layout: ['farm', { type: 'road', x: 15, cars: 2 }], backdrop: ['hills', 'forest'], clouds: true, sun: true, scatter: [{ type: 'tree', n: 30, r0: 22, r1: 80 }] },
  forest: { sky: ['#5a9ae0', '#c8e8d0'], fog: ['#c8e8d0', 12, 60], ground: { tex: 'grass', tile: 40, size: 160 }, light: { amb: 0.95, sun: 1.3, dir: [2, 6, 3], col: '#e8ffd8' }, terrain: 'hills', layout: 'forest', backdrop: ['forest', 'mountains'], scatter: [{ type: 'mushroom', n: 24, r0: 3, r1: 16 }, { type: 'rock', n: 14, r0: 4, r1: 30 }], fx: [{ type: 'leaves', n: 10 }] },
  coast: { sky: ['#3f9af0', '#c8ecff'], fog: ['#c8ecff', 30, 150], ground: { tex: 'grass', tile: 40, size: 160 }, light: { amb: 1.2, sun: 1.6, dir: [3, 6, 2], col: '#fff6e0' }, terrain: 'coast', backdrop: ['hills'], clouds: true, sun: { az: 15, el: 30 },
    scatter: [{ type: 'tree', n: 24, r0: 14, r1: 60 }, { type: 'rock', n: 16, r0: 6, r1: 30 }, { type: 'boat', n: 4, r0: 22, r1: 40, water: true, s: [1, 1.4] }] },
  harbor: { sky: ['#3f9af0', '#c8ecff'], fog: ['#c8ecff', 30, 150], ground: { tex: 'pave', tile: 60, size: 200, size_px: 32 }, light: { amb: 1.2, sun: 1.6, dir: [3, 6, 2], col: '#fff6e0' }, terrain: 'coast', layout: 'harbor', backdrop: ['town', 'hills'], clouds: true, sun: { az: 15, el: 30 }, scatter: [] },
  mountains: { sky: ['#4a8ae0', '#d8ecff'], fog: ['#d8ecff', 40, 190], ground: { tex: 'grass', tile: 40, size: 160 }, light: { amb: 1.15, sun: 1.5, dir: [4, 6, 3], col: '#fff6e8' }, terrain: 'mountains', backdrop: ['mountains', 'mountains'], clouds: true, sun: true,
    scatter: [{ type: 'pine', n: 60, r0: 6, r1: 60 }, { type: 'rock', n: 24, r0: 5, r1: 50 }] },
  canyon: { sky: ['#ff9a4a', '#ffe0a0'], fog: ['#ffe0a0', 30, 150], ground: { tex: 'sand', tile: 40, size: 160 }, light: { amb: 1.2, sun: 1.7, dir: [-4, 6, 3], col: '#ffd9a0' }, terrain: 'canyon', backdrop: ['mesas'], sun: { az: -30, el: 45 },
    scatter: [{ type: 'cactus', n: 14, r0: 3, r1: 30 }, { type: 'rock', n: 22, r0: 3, r1: 40, color: '#e8a860' }] },
  volcano: { sky: ['#1a0a12', '#5a1a14'], fog: ['#3a1410', 24, 130], ground: { tex: 'basalt', tile: 40, size: 160, size_px: 32 }, light: { amb: 0.85, sun: 0.9, dir: [0, 4, -6], col: '#ff9a6a' }, terrain: 'volcanic', backdrop: ['mountains'],
    scatter: [{ type: 'rock', n: 34, r0: 4, r1: 45, color: '#4a4048' }], props: [{ type: 'volcano', pos: [0, 0, -62], s: 2.4 }], fx: [{ type: 'embers', n: 16, spread: 22, rise: 9, size: 0.1 }] },
  lab: { sky: ['#20242c', '#30343c'], fog: ['#30343c', 40, 120], ground: { tex: 'tiles', tile: 60, size: 160, size_px: 32 }, light: { amb: 1.25, sun: 0.9, dir: [2, 6, 5], col: '#fff3e0' }, layout: { type: 'interior', kind: 'lab' }, scatter: [] },
  office: { sky: ['#20242c', '#30343c'], fog: ['#30343c', 40, 120], ground: { tex: 'planks', tile: 60, size: 160 }, light: { amb: 1.25, sun: 0.9, dir: [2, 6, 5], col: '#fff3e0' }, layout: { type: 'interior', kind: 'office' }, scatter: [] },
  classroom: { sky: ['#20242c', '#30343c'], fog: ['#30343c', 40, 120], ground: { tex: 'planks', tile: 60, size: 160 }, light: { amb: 1.3, sun: 0.9, dir: [2, 6, 5], col: '#fff6e8' }, layout: { type: 'interior', kind: 'class' }, scatter: [] },
  space: { stars: 1, sky: ['#000008', '#0a0a2a'], fog: ['#05051a', 60, 300], ground: { tex: 'basalt', tile: 40, size: 160, size_px: 32 }, light: { amb: 0.7, sun: 1.4, dir: [5, 4, 2], col: '#ffffff' }, terrain: { type: 'hills', amp: 3, mats: [[1, 'basalt']] }, backdrop: [{ type: 'hills', color: '#3a3a44', hi: '#6a6a78' }], sun: { az: -40, el: 35, color: '#bfe0ff', size: 70 },
    scatter: [{ type: 'rock', n: 40, r0: 4, r1: 50, color: '#6a6a78' }] },
};

/** Presets do kit antigo (v1): usados por story.js sem `export const KIT = 2`, para que um episódio antigo com o motor atualizado não mude de cenário. */
export const LEGACY_PRESETS = {
  meadow: { sky: ['#4aa8ff', '#bfe8ff'], fog: ['#bfe8ff', 18, 60], ground: { tex: 'grass', tile: 40, size: 160 }, light: { amb: 1.15, sun: 1.6, dir: [3, 6, 4], col: '#fff3d0' },
    scatter: [{ type: 'tree', n: 26, r0: 5, r1: 38 }, { type: 'bush', n: 20, r0: 3, r1: 30 }, { type: 'rock', n: 8, r0: 4, r1: 30 }, { type: 'flower', n: 40, r0: 2, r1: 20, color: ['#ff5a8a', '#ffd93b', '#fff'] }, { type: 'cloud', n: 8, r0: 25, r1: 55, y: [14, 22] }] },
  desert: { sky: ['#ff9a4a', '#ffe0a0'], fog: ['#ffe0a0', 16, 55], ground: { tex: 'sand', tile: 40, size: 160 }, light: { amb: 1.2, sun: 1.7, dir: [-4, 6, 3], col: '#ffd9a0' },
    scatter: [{ type: 'cactus', n: 22, r0: 4, r1: 36 }, { type: 'rock', n: 14, r0: 4, r1: 40, color: '#e8a860' }, { type: 'cloud', n: 4, r0: 30, r1: 60, y: [16, 24] }] },
  snow: { sky: ['#6a88c8', '#dfe9fb'], fog: ['#dfe9fb', 14, 50], ground: { tex: 'snow', tile: 40, size: 160 }, light: { amb: 1.3, sun: 1.2, dir: [2, 5, 4], col: '#e8f0ff' },
    scatter: [{ type: 'snowpine', n: 40, r0: 5, r1: 40 }, { type: 'rock', n: 8, r0: 5, r1: 35, color: '#d0d8f0' }, { type: 'cloud', n: 6, r0: 30, r1: 60, y: [16, 24], color: '#f4f6ff' }] },
  cave: { sky: ['#0a0614', '#1a0f2a'], fog: ['#120a1e', 6, 30], ground: { tex: 'stone', tile: 30, size: 120 }, light: { amb: 0.75, sun: 0.7, dir: [1, 5, 2], col: '#9a8aff' },
    scatter: [{ type: 'stalagmite', n: 30, r0: 4, r1: 26 }, { type: 'crystal', n: 14, r0: 3, r1: 22, color: ['#6af0ff', '#ff6ae0', '#8aff6a'] }, { type: 'rock', n: 12, r0: 3, r1: 24 }] },
  night: { stars: 0.8, sky: ['#05051a', '#2a1a5a'], fog: ['#1a1040', 14, 50], ground: { tex: 'checker', tile: 40, size: 160 }, light: { amb: 0.85, sun: 0.9, dir: [-2, 5, 3], col: '#9ab0ff' },
    scatter: [{ type: 'building', n: 26, r0: 7, r1: 40, h: [3, 9], color: ['#ffffff', '#ffb0e8', '#b0f0ff'] }, { type: 'lamp', n: 14, r0: 3, r1: 18 }] },
  arcade: { stars: 0.6, sky: ['#12002a', '#5a0a6a'], fog: ['#3a0a5a', 18, 70], ground: { tex: 'neon', tile: 60, size: 200, size_px: 32 }, light: { amb: 1.0, sun: 1.0, dir: [2, 5, 3], col: '#ffb0ff' },
    scatter: [{ type: 'crystal', n: 16, r0: 5, r1: 30, color: ['#3ff0ff', '#ff3fa0', '#ffd93b'] }, { type: 'coin', n: 14, r0: 3, r1: 20 }, { type: 'pillar', n: 10, r0: 8, r1: 34 }] },
};

const pick = (r, v) => (Array.isArray(v) ? v[(r() * v.length) | 0] : v);

/** spec: 'meadow' | { preset, ground, sky, fog, light, scatter[], props[{type,pos,s,rot,color}], seed,
 *  terrain, backdrop, water, clouds, sun, moon, time, weather, layout, fx[] }  (campos da 2ª linha: cenários vastos, ver references/retro.md) */
export function buildEnv(spec0, opt = {}) {
  const spec = typeof spec0 === 'string' ? { preset: spec0 } : spec0, PR = opt.legacy ? { ...ENV_PRESETS, ...LEGACY_PRESETS } : ENV_PRESETS;   // legacy: story.js do kit antigo mantém os presets antigos
  let base = { ...(PR[spec.preset] || PR.meadow), ...spec };
  base = applyTimeWeather({ ...spec, time: base.time, weather: base.weather }, base);
  const env = { ...base, group: new THREE.Group(), anim: [], fx: [...(base.fx || []), ...(base.wfx || [])], follow: [] };
  const r = rngOf(base.seed || 7), g = env.group, layouts = [].concat(base.layout || []).map((l) => (typeof l === 'string' ? { type: l } : l));
  const gr = base.ground;
  let hAt = () => 0, waterY = null;
  if (base.terrain) { const need = Math.max(0, ...layouts.map((l) => ({ city: 95, farm: 85, road: 60, village: 46, harbor: 0, forest: 0 })[l.type] ?? 0)); const T = makeTerrain(base.terrain, gr, need); g.add(T.mesh); hAt = T.heightAt; waterY = T.waterY; }
  else { const gm = mesh(new THREE.PlaneGeometry(gr.size, gr.size), texm(gr.tex, [gr.tile, gr.tile], { size: gr.size_px || 16 }, gr.color ? { color: gr.color } : {}), 0, 0, 0, g); gm.rotation.x = -Math.PI / 2; gm.userData.keep = true; }
  if (base.water || waterY != null) { const wo = typeof base.water === 'object' ? base.water : {}; waterY = wo.y ?? waterY ?? -0.3; const w = makeWater({ ...wo, y: waterY }, 340); g.add(w); env.anim.push(w); }
  env.heightAt = hAt; env.waterY = waterY;
  const addSky = (o) => { g.add(o); env.follow.push(o); if (o.userData.envAnim) env.anim.push(o); };
  if (base.backdrop) makeBackdrop(base.backdrop, base.sky[1], env).forEach(addSky);
  if (base.sun) addSky(makeSun(base.sun === true ? {} : base.sun, 'sun'));
  if (base.moon) addSky(makeSun(base.moon === true ? {} : base.moon, 'moon'));
  if (base.clouds || base.cloudCover) addSky(makeClouds({ ...(typeof base.clouds === 'object' ? base.clouds : {}), ...(base.cloudCover ? { n: 30, color: '#9aa3b4' } : {}) }, base.sky[1]));
  const place = (type, x, z, o = {}) => {
    const f = PROPS[type]; if (!f) return;
    const hy = hAt(x, z); if (waterY != null && !o.water && hy < waterY + 0.2) return;          // nada de árvore dentro d'água
    const p = f({ ...o, night: o.night ?? env.night }); p.position.set(x, (o.water ? 0 : hy) + (o.y || 0), z); p.rotation.y = o.rot ?? r() * Math.PI * 2; p.scale.setScalar(o.s ?? 0.8 + r() * 0.6); g.add(p);
    if (p.userData.spin || p.userData.envAnim) env.anim.push(p); return p;
  };
  for (const s of base.scatter || []) {
    for (let i = 0; i < s.n; i++) {
      const a = r() * Math.PI * 2, d = s.r0 + r() * (s.r1 - s.r0);
      const o = { color: pick(r, s.color), h: s.h ? s.h[0] + ((r() * (s.h[1] - s.h[0])) | 0) : undefined, y: s.y ? s.y[0] + r() * (s.y[1] - s.y[0]) : 0, s: s.s ? s.s[0] + r() * (s.s[1] - s.s[0]) : undefined, seed: (r() * 9999) | 0, water: s.water };
      place(s.type, Math.cos(a) * d, Math.sin(a) * d, o);
    }
  }
  for (const L of layouts) { const fn = LAYOUTS[L.type]; if (fn) fn({ g, env, r, put: place, hAt, night: env.night }, L); }
  for (const p of base.props || []) { const o = place(p.type, p.pos[0], p.pos[2], { ...p, color: p.color, s: p.s ?? 1, rot: p.rot != null ? (p.rot * Math.PI) / 180 : 0, y: p.pos[1] || 0, h: p.h, pos: undefined, type: undefined }); if (o && p.id) { o.userData.keep = true; env.named = { ...(env.named || {}), [p.id]: o }; } }
  // efeitos 2D presos a props do cenário (fogueira, chaminé, vulcão...): viram itens fixos de env.fx, na posição do mundo
  g.updateMatrixWorld(true);
  g.traverse((o) => { if (!o.userData?.fx) return; const wp = new THREE.Vector3(), sc = new THREE.Vector3(); o.getWorldPosition(wp); o.getWorldScale(sc);
    for (const e of [].concat(o.userData.fx)) env.fx.push({ ...e, at: [wp.x + (e.at?.[0] || 0) * sc.x, wp.y + (e.at?.[1] || 0) * sc.y, wp.z + (e.at?.[2] || 0) * sc.z], size: (e.size ?? 0.8) * sc.x, rise: (e.rise ?? 1.5) * sc.x, spread: (e.spread ?? 0.45) * sc.x, seed: e.seed ?? ((wp.x * 7.3 + wp.z * 3.1) | 0) + 1 });
    o.userData.fxStatic = o.userData.fx; delete o.userData.fx; });
  if (base.merge !== false) mergeStatic(g);
  return env;
}

// Mapa detalhado da América do Sul com o Brasil em destaque (só no shot "titulo"). Polígonos em [lon, lat], pixel art 216x384 (18 px por unidade).
const SA_COAST = [[-77.4,8.6],[-75.5,10.6],[-74.2,11.3],[-72.0,12.4],[-71.3,11.0],[-71.9,10.4],[-71.6,9.2],[-70.6,11.2],[-70.0,12.2],[-68.2,10.5],[-66.0,10.6],[-64.0,10.7],[-61.9,10.7],[-61.0,8.6],[-59.8,8.3],[-58.0,6.8],[-57.0,6.0],[-55.0,6.0],[-53.5,5.6],[-52.0,4.6],[-51.6,4.2],[-50.5,1.8],[-50.0,0.5],[-49.2,-0.6],[-48.5,-1.2],[-46.0,-1.0],[-44.3,-2.5],[-41.8,-2.8],[-39.0,-3.5],[-37.3,-4.7],[-35.4,-5.3],[-34.8,-7.2],[-35.1,-9.0],[-37.0,-11.0],[-38.5,-13.0],[-39.0,-15.0],[-39.2,-17.7],[-40.3,-20.3],[-41.0,-22.0],[-42.0,-23.0],[-43.2,-23.0],[-44.6,-23.3],[-46.3,-24.0],[-48.0,-25.5],[-48.6,-26.5],[-48.5,-28.2],[-49.7,-29.3],[-50.8,-31.0],[-52.1,-32.2],[-53.4,-33.7],[-54.9,-34.9],[-56.2,-34.9],[-57.8,-34.4],[-58.4,-34.0],[-58.4,-34.6],[-57.2,-35.8],[-56.7,-36.4],[-57.6,-38.2],[-59.8,-38.8],[-62.3,-38.8],[-62.1,-40.5],[-65.0,-40.8],[-64.4,-42.4],[-65.0,-43.5],[-67.5,-46.0],[-65.8,-47.8],[-68.3,-50.1],[-69.2,-51.6],[-68.4,-52.4],[-70.0,-53.0],[-68.6,-54.8],[-67.2,-55.9],[-71.0,-55.0],[-74.5,-52.5],[-75.5,-48.7],[-74.0,-46.0],[-73.8,-43.5],[-73.5,-41.5],[-73.6,-39.0],[-73.2,-37.0],[-71.7,-33.0],[-71.5,-30.0],[-71.3,-27.0],[-70.4,-23.5],[-70.2,-18.4],[-71.4,-17.6],[-76.2,-13.9],[-77.8,-11.2],[-79.6,-8.0],[-81.2,-6.0],[-81.3,-4.4],[-80.3,-3.4],[-80.9,-1.0],[-80.0,0.8],[-78.8,1.8],[-77.3,3.9],[-77.4,6.6],[-77.9,7.2]];
const BR_BORDER = [[-51.6,4.2],[-50.5,1.8],[-50.0,0.5],[-49.2,-0.6],[-48.5,-1.2],[-46.0,-1.0],[-44.3,-2.5],[-41.8,-2.8],[-39.0,-3.5],[-37.3,-4.7],[-35.4,-5.3],[-34.8,-7.2],[-35.1,-9.0],[-37.0,-11.0],[-38.5,-13.0],[-39.0,-15.0],[-39.2,-17.7],[-40.3,-20.3],[-41.0,-22.0],[-42.0,-23.0],[-43.2,-23.0],[-44.6,-23.3],[-46.3,-24.0],[-48.0,-25.5],[-48.6,-26.5],[-48.5,-28.2],[-49.7,-29.3],[-50.8,-31.0],[-52.1,-32.2],[-53.4,-33.7],
  [-53.5,-32.5],[-55.6,-30.9],[-57.6,-30.2],[-56.0,-28.1],[-55.0,-27.2],[-53.7,-26.2],[-54.6,-25.6],[-54.3,-24.0],[-55.6,-22.6],[-57.9,-22.1],[-58.0,-20.0],[-58.2,-17.4],[-60.2,-16.3],[-60.3,-15.1],[-61.6,-13.5],[-65.3,-11.5],[-66.6,-9.9],[-69.6,-11.0],[-70.6,-11.0],[-70.5,-9.5],[-72.9,-9.4],[-73.9,-7.3],[-73.1,-6.4],[-72.0,-4.5],[-70.0,-4.3],[-69.4,-1.0],[-69.6,1.1],[-67.0,1.2],[-66.3,0.8],[-65.6,0.9],[-63.4,2.2],[-64.0,4.1],[-62.8,4.0],[-61.0,4.5],[-60.0,5.2],[-59.8,4.0],[-59.6,2.0],[-58.0,1.5],[-56.5,1.9],[-54.9,2.4],[-52.9,2.2]];
const AMAZON = [[-73.0,-4.4],[-70.0,-4.0],[-67.0,-3.0],[-65.0,-2.7],[-62.0,-3.2],[-60.0,-3.1],[-57.0,-2.6],[-54.5,-2.4],[-52.0,-1.6],[-50.2,-0.6]];
const PARANA = [[-47.5,-19.5],[-50.5,-20.5],[-52.5,-22.5],[-54.4,-24.5],[-55.8,-27.3],[-58.6,-27.4],[-59.6,-30.0],[-60.5,-31.7],[-58.6,-34.0]];
const MAP_PAL = ['#0e2a66', '#163c86', '#1f4f9e', '#2f6cc0', '#4a8ad8', '#6aa8e8', '#1c3a1c', '#8a7a4a', '#b8a868', '#d8c890', '#1f6a2a', '#2f9a3a', '#5ac04a', '#ffd93b', '#ffffff', '#ff4a5a', '#3a78d0'];
const MAPBR_P = ([lon, lat]) => [108 + (lon + 58) * 0.93 * 3.1, 98 + (12.4 - lat) * 3.1];
/** [lon, lat] -> posição [x, 0, z] relativa ao centro do prop mapBR (escala 1). */
export const mapBRWorld = (lon, lat) => { const [x, y] = MAPBR_P([lon, lat]); return [(x - 108) / 18, 0, (y - 192) / 18]; };
PROPS.mapBR = (o = {}) => { const g = new THREE.Group(), CW = 216, CH = 384;
  const P = MAPBR_P;
  const t = canvasTexN(CW, CH, (c) => {
    // oceano: degradê em faixas + dither, mais claro perto do continente (plataforma)
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const k = y / CH * 2.2 + ((x * 3 + y * 5) % 4) * 0.25; c.fillStyle = MAP_PAL[Math.min(2, Math.floor(k))]; c.fillRect(x, y, 1, 1); }
    const path = (pts, close = true) => { c.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); if (close) c.closePath(); };
    c.strokeStyle = '#2f6cc0'; c.lineWidth = 1;                               // grade de latitude/longitude
    for (let lon = -90; lon <= -20; lon += 10) { const [x] = P([lon, 0]); for (let y = 0; y < CH; y += 3) c.fillRect(Math.round(x), y, 1, 1); }
    for (let lat = 30; lat >= -80; lat -= 10) { const [, y] = P([0, lat]); for (let x = 0; x < CW; x += 3) { c.fillStyle = lat === 0 ? '#6aa8e8' : '#2f6cc0'; c.fillRect(x, Math.round(y), 1, 1); } }
    path(SA_COAST); c.strokeStyle = '#4a8ad8'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#6aa8e8'; c.lineWidth = 3; c.stroke();   // águas rasas
    path(SA_COAST); c.fillStyle = '#b8a868'; c.fill(); c.strokeStyle = '#8a7a4a'; c.lineWidth = 1; c.stroke();                       // vizinhos
    { const snap = c.getImageData(0, 0, CW, CH).data;   // uma leitura só (antes eram ~12 mil getImageData de 1 pixel: congelava a página por vários segundos)
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if ((x + y * 3) % 7 === 0 && snap[(y * CW + x) * 4] > 170) { c.fillStyle = '#d8c890'; c.fillRect(x, y, 1, 1); } }
    path(BR_BORDER); c.fillStyle = '#2f9a3a'; c.fill();                                                                                 // Brasil
    c.save(); path(BR_BORDER); c.clip(); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if ((x * 5 + y * 3) % 11 === 0) { c.fillStyle = y < 150 ? '#1f6a2a' : '#5ac04a'; c.fillRect(x, y, 1, 1); } c.restore();
    path(AMAZON, false); c.strokeStyle = '#3a78d0'; c.lineWidth = 1.5; c.stroke(); path(PARANA, false); c.lineWidth = 1; c.stroke();     // rios
    path(BR_BORDER); c.strokeStyle = '#ffd93b'; c.lineWidth = 2; c.stroke();                                                           // contorno do Brasil
    if (o.marker !== false) { const [sx, sy] = P([-40, -29]); c.fillStyle = '#ffffff';                                                                            // espiral onde o Catarina nasceu
    for (let i = 0; i < 26; i++) { const a = i * 0.55, r = 0.6 + i * 0.22; c.fillRect(Math.round(sx + Math.cos(a) * r), Math.round(sy + Math.sin(a) * r), 1, 1); }
    c.fillStyle = '#ff4a5a'; c.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 2, 2); }
    // quantiza tudo para a paleta (sem bordas suavizadas do canvas)
    const im = c.getImageData(0, 0, CW, CH), d = im.data, pal = MAP_PAL.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    for (let i = 0; i < d.length; i += 4) { let b = 0, bd = 1e9; for (let k = 0; k < pal.length; k++) { const q = pal[k], e = (d[i] - q[0]) ** 2 + (d[i + 1] - q[1]) ** 2 + (d[i + 2] - q[2]) ** 2; if (e < bd) { bd = e; b = k; } } d[i] = pal[b][0]; d[i + 1] = pal[b][1]; d[i + 2] = pal[b][2]; d[i + 3] = 255; }
    c.putImageData(im, 0, 0); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(CW / 18, CH / 18), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; g.add(m);
  if (o.sea) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ map: canvasTexN(4, 4, (c) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x * 3 + y * 5) % 4 ? '#163c86' : '#1f4f9e'; c.fillRect(x, y, 1, 1); } }) })); sea.material.map.wrapS = sea.material.map.wrapT = THREE.RepeatWrapping; sea.material.map.repeat.set(360, 360); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.012; g.add(sea); }
  return g; };
PROPS.mapBRplain = (o) => PROPS.mapBR({ ...o, marker: false, sea: true }); // sem a espiral (cenas em que o prop storm já está no mapa)

// ---- aparelhos reconhecíveis (servidor, smartphone, notebook, telefone de disco, TV, rádio, tábua de argila): devices.js ----
import { installDevices } from './devices.js';
installDevices(PROPS);

// ---- cenários vastos: props novos (veículos, construções, móveis...) e geradores de lugar (places.js) ----
const { LAYOUTS } = installPlaces(PROPS, { lam, texm, mesh });
PROPS.geomap = (o) => makeGeomap(o);   // mapa real (Natural Earth) gerado por scripts/retro_map.py
export { LAYOUTS };
