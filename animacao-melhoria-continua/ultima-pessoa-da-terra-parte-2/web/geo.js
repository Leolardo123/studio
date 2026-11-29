// GEOMETRIA do motor animacao-melhoria-continua (v2): peças facetadas com chanfro, materiais e texturas pintadas.
// Tudo aqui é deste kit (nada importado de outro motor). 1 u = 1 m; frente = +Z.
import * as THREE from './lib/three.module.js';

export const D = Math.PI / 180;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MATS = new Map();
/** material facetado (cacheado por cor+opções) */
export function mat(c, o = {}) {
  const k = c + '|' + JSON.stringify(o, (key, v) => (v && v.isTexture ? v.uuid : v));
  if (!o.map && MATS.has(k)) return MATS.get(k);
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.02, flatShading: true, ...o });
  if (!o.map) MATS.set(k, m); return m;
}
export const shadow = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
export const put = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
export const grp = (...cs) => { const g = new THREE.Group(); cs.forEach((c) => c && g.add(c)); return g; };
export const asMat = (c, o) => (c && c.isMaterial ? c : mat(c, o));
export const mesh = (geo, c, o) => shadow(new THREE.Mesh(geo, asMat(c, o)));

/** caixa com cantos chanfrados (s = 1) ou arredondados (s >= 2); r = raio do canto */
export function rboxGeo(w, h, d, r = 0.04, s = 1) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const n = s * 2 + 1, g = new THREE.BoxGeometry(w, h, d, n, n, n), P = g.attributes.position;
  const remap = (x, half) => { const j = Math.round(((x + half) / (2 * half)) * n); return j <= s ? -half + (r * j) / s : half - (r * (n - j)) / s; };
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < P.count; i++) {
    const x = remap(P.getX(i), w / 2), y = remap(P.getY(i), h / 2), z = remap(P.getZ(i), d / 2);
    const ix = Math.max(-hw, Math.min(hw, x)), iy = Math.max(-hh, Math.min(hh, y)), iz = Math.max(-hd, Math.min(hd, z));
    const dx = x - ix, dy = y - iy, dz = z - iz, L = Math.hypot(dx, dy, dz);
    P.setXYZ(i, L > 1e-6 ? ix + (dx / L) * r : x, L > 1e-6 ? iy + (dy / L) * r : y, L > 1e-6 ? iz + (dz / L) * r : z);
  }
  g.computeVertexNormals(); return g;
}
export const rbox = (w, h, d, c, r = 0.04, s = 1, o) => mesh(rboxGeo(w, h, d, r, s), c, o);
/** afunila uma geometria em Y: topo escalado (tx, tz), base (bx, bz) */
export function taper(g, tx = 1, tz = 1, bx = 1, bz = 1) {
  g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const k = (P.getY(i) - y0) / Math.max(1e-6, y1 - y0); P.setX(i, P.getX(i) * (bx + (tx - bx) * k)); P.setZ(i, P.getZ(i) * (bz + (tz - bz) * k)); }
  g.computeVertexNormals(); return g;
}
/** membro: cápsula com a ponta de cima na origem, descendo len; r no topo, r2 embaixo */
export function limbGeo(r, len, radial = 8, r2 = r) {
  const R = Math.max(r, r2), g = new THREE.CapsuleGeometry(R, Math.max(0.001, len - 2 * R), 3, radial), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const k = 0.5 - P.getY(i) / len, rr = (r + (r2 - r) * Math.max(0, Math.min(1, k))) / R; P.setX(i, P.getX(i) * rr); P.setZ(i, P.getZ(i) * rr); }
  g.translate(0, -len / 2, 0); g.computeVertexNormals(); return g;
}
export const limb = (r, len, c, radial = 8, r2 = r) => mesh(limbGeo(r, len, radial, r2), c);
export const cyl = (a, b, h, c, s = 10, o) => mesh(new THREE.CylinderGeometry(a, b, h, s), c, o);
export const ico = (r, c, d = 1, o) => mesh(new THREE.IcosahedronGeometry(r, d), c, o);
export const sphere = (r, c, ws = 12, hs = 8, o) => mesh(new THREE.SphereGeometry(r, ws, hs), c, o);
export const glow = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });
export const glass = (c = 0x9ec8e8, op = 0.55) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.08, metalness: 0.3, transparent: true, opacity: op, flatShading: true });

// ---------- texturas pintadas (canvas, filtro linear: nítidas em 1080p, sem pixelização) ----------
let sd = 90210; export const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
export const seeded = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const TEX = new Map();
export function ctex(key, w, h, draw, o = {}) {
  if (key && TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); }
  if (key) TEX.set(key, t); return t;
}
export const hex = (c) => '#' + new THREE.Color(c).getHexString();
export const shade = (c, l) => '#' + new THREE.Color(c).offsetHSL(0, 0, l).getHexString();
