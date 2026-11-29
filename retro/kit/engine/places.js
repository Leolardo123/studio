// Lugares e objetos de cenário: props novos (veículos, mobiliário urbano, construções, móveis) e geradores de lugar (layout):
// city, village, road, farm, forest, harbor, interior. Instalado por props.js: installPlaces(PROPS, helpers) -> LAYOUTS.
// Tudo é low poly com textura em pixel art; fachadas são desenhadas em canvas (janelas acesas à noite via emissiveMap).
import * as THREE from './lib/three.module.js';

const hash = (a, b = 0, s = 1) => { const h = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
const CAR_COLS = ['#d94a3c', '#3f6ad8', '#e8c83a', '#f2f2f2', '#2f8a4a', '#30343c', '#e87a2a', '#8a4ad8'];
const AWN = ['#d94a3c', '#2f8a4a', '#3f6ad8', '#e8a83a', '#8a3a6a'];

// ---------------------------------------------------------------- geometria com UV em unidades do mundo (um material serve a prédios de qualquer tamanho)
/** 4 paredes (sem tampa) de uma caixa w x h x d, base em y = 0; UV repete a cada tw x th unidades. */
function wallsGeo(w, h, d, tw, th) {
  const p = [], n = [], u = [], x = w / 2, z = d / 2;
  const face = (a, b, nx, nz, len) => { const q = [[a[0], 0, a[1], 0, 0], [b[0], 0, b[1], len / tw, 0], [b[0], h, b[1], len / tw, h / th], [a[0], h, a[1], 0, h / th]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(q[i][0], q[i][1], q[i][2]); n.push(nx, 0, nz); u.push(q[i][3], q[i][4]); } };
  face([-x, z], [x, z], 0, 1, w); face([x, z], [x, -z], 1, 0, d); face([x, -z], [-x, -z], 0, -1, w); face([-x, -z], [-x, z], -1, 0, d);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
/** tampo horizontal w x d em y, UV em unidades do mundo / t. */
function topGeo(w, d, y, t = 2) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / t, (u.getY(i) * d) / t); return g; }

// ---------------------------------------------------------------- fachadas em pixel art (uma célula = um andar com 2 janelas, 32x32 px ~ 2,4 x 2,2 unidades)
const FAC = new Map();
function facade(style, k, night) {
  const key = style + k + (night ? 'n' : 'd'); if (FAC.has(key)) return FAC.get(key);
  const S = { modern: { wall: ['#5a6478', '#6e7a90', '#8490a6'], glass: ['#27405e', '#3a5f88', '#7fb4e0'] }, glass: { wall: ['#34485e', '#3f5872', '#4f6c8a'], glass: ['#2a5a80', '#3f7fae', '#a8dcff'] },
    brick: { wall: ['#6a2a26', '#8f3c34', '#b05a48'], glass: ['#1f2a3a', '#33465e', '#6a8ab0'] }, old: { wall: ['#8a7a5e', '#a8967a', '#c4b494'], glass: ['#20283a', '#2f3c56', '#6a84a8'] },
    concrete: { wall: ['#77787e', '#8d8e96', '#a6a7b0'], glass: ['#1e2b3c', '#2e445e', '#6f96bd'] }, wood: { wall: ['#5a3a22', '#7a5230', '#9a6e44'], glass: ['#1f2a3a', '#33465e', '#6a8ab0'] } }[style] || null;
  const P = S || { wall: ['#5a6478', '#6e7a90', '#8490a6'], glass: ['#27405e', '#3a5f88', '#7fb4e0'] }, tint = [0, 0.06, -0.06, 0.1][k % 4];
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = c.height = e.width = e.height = 32; const g = c.getContext('2d'), ge = e.getContext('2d');
  ge.fillStyle = '#000000'; ge.fillRect(0, 0, 32, 32);
  const sh = (h, t) => '#' + new THREE.Color(h).offsetHSL(0, 0, t).getHexString();
  g.fillStyle = sh(P.wall[1], tint); g.fillRect(0, 0, 32, 32);
  if (style === 'brick' || style === 'old') for (let y = 0; y < 32; y += 4) { g.fillStyle = sh(P.wall[0], tint); g.fillRect(0, y, 32, 1); for (let x = (y / 4) % 2 ? 0 : 4; x < 32; x += 8) g.fillRect(x, y, 1, 4); }
  else if (style === 'wood') for (let y = 0; y < 32; y += 5) { g.fillStyle = sh(P.wall[0], tint); g.fillRect(0, y, 32, 1); }
  else { g.fillStyle = sh(P.wall[2], tint); g.fillRect(0, 0, 32, 2); g.fillStyle = sh(P.wall[0], tint); g.fillRect(0, 30, 32, 2); }
  const wide = style === 'glass' || (style === 'modern' && k % 2);
  const wins = wide ? [[2, 5, 28, 21]] : [[4, 7, 9, 16], [19, 7, 9, 16]];
  wins.forEach(([x, y, w, h], i) => {
    const lit = night && hash(k * 7 + i, style.length, 3) > 0.42, col = lit ? '#ffe58a' : P.glass[1];
    g.fillStyle = sh(P.wall[0], tint - 0.05); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = col; g.fillRect(x, y, w, h);
    if (!lit) { g.fillStyle = P.glass[0]; g.fillRect(x, y + (h >> 1), w, h - (h >> 1)); g.fillStyle = P.glass[2]; g.fillRect(x + 1, y + 1, Math.max(2, w >> 2), 2); }
    else { g.fillStyle = '#fff6c8'; g.fillRect(x + 1, y + 1, w - 2, 3); ge.fillStyle = '#ffe58a'; ge.fillRect(x, y, w, h); }
    g.fillStyle = sh(P.wall[0], tint - 0.05); if (wide) for (let xx = x + 6; xx < x + w; xx += 7) g.fillRect(xx, y, 1, h); else { g.fillRect(x + (w >> 1), y, 1, h); g.fillRect(x, y + (h >> 1), w, 1); }
    if (style === 'brick' || style === 'old' || style === 'wood') { g.fillStyle = sh(P.wall[2], tint + 0.08); g.fillRect(x - 2, y + h + 1, w + 4, 2); }
  });
  const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; };
  const m = new THREE.MeshLambertMaterial({ map: mk(c), flatShading: true, ...(night ? { emissive: '#ffffff', emissiveMap: mk(e), emissiveIntensity: 0.95 } : {}) });
  FAC.set(key, m); return m;
}
const pix = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; };

export function installPlaces(PROPS, { lam, texm, mesh }) {
  const G = () => new THREE.Group();
  const basic = (() => { const C = new Map(); return (col) => { if (!C.has(col)) C.set(col, new THREE.MeshBasicMaterial({ color: col })); return C.get(col); }; })();
  const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
  const cyl = (r0, r1, h, n, mat, x, y, z, p) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), mat, x, y, z, p);
  const wheel = (r, w, x, y, z, p) => { const m = cyl(r, r, w, 8, lam('#1c1c20'), x, y, z, p); m.rotation.z = Math.PI / 2; return m; };

  // ---------------------------------------------------------------- prédio (usado por PROPS.building2 e pelo layout city)
  /** o: { w, d, h, style: modern|glass|brick|old|concrete|wood, seed, night, shop: 'front' (awning na face +z), roof: flat|gable } */
  const bldg = (o = {}) => {
    const g = G(), w = o.w || 5, d = o.d || 5, h = o.h || 8, k = Math.floor(hash(o.seed || 1, 2, 1) * 4), style = o.style || 'modern', roofMat = texm(style === 'brick' || style === 'old' || style === 'wood' ? 'roof' : 'concrete', [1, 1], { size: 32 });
    g.add(new THREE.Mesh(wallsGeo(w, h, d, 2.4, 2.2), facade(style, k, o.night)));
    if (o.roof === 'gable') { const r = mesh(new THREE.CylinderGeometry(0.01, Math.hypot(w, d) / 2 * 1.02, Math.min(w, d) * 0.45, 4, 1), texm('roof', [3, 1], { size: 32 }), 0, h + Math.min(w, d) * 0.225, 0, g); r.rotation.y = Math.PI / 4; r.scale.set(w / Math.hypot(w, d) * 1.45, 1, d / Math.hypot(w, d) * 1.45); }
    else {
      g.add(new THREE.Mesh(topGeo(w, d, h, 3), roofMat));
      for (const [sx, sz, lw, ld] of [[0, d / 2 - 0.1, w, 0.2], [0, -d / 2 + 0.1, w, 0.2], [w / 2 - 0.1, 0, 0.2, d], [-w / 2 + 0.1, 0, 0.2, d]]) box(lw, 0.35, ld, lam('#5c5f6a'), sx, h + 0.17, sz, g);   // platibanda
      const r = (i) => hash(o.seed || 1, i, 7);
      if (r(1) > 0.35) box(0.9, 0.5, 0.7, lam('#9aa0aa'), (r(2) - 0.5) * (w - 2), h + 0.25, (r(3) - 0.5) * (d - 2), g);                       // ar-condicionado
      if (r(4) > 0.55) { cyl(0.45, 0.45, 0.9, 7, lam('#7a5a3a'), (r(5) - 0.5) * (w - 2), h + 0.9, (r(6) - 0.5) * (d - 2), g); }                 // caixa d'água
      if (r(7) > 0.6 && h > 7) { cyl(0.04, 0.04, 2.4, 4, lam('#30343c'), (r(8) - 0.5) * (w - 2), h + 1.2, (r(9) - 0.5) * (d - 2), g); }        // antena
    }
    if (o.shop) {   // térreo comercial na face +z: toldo listrado, vitrine e porta
      const c = AWN[Math.floor(hash(o.seed || 1, 3, 4) * AWN.length)], zf = d / 2;
      box(w * 0.92, 0.12, 0.9, lam(c), 0, 1.75, zf + 0.42, g).rotation.x = 0.22; box(w * 0.92, 0.3, 0.06, lam('#f4f0e0'), 0, 1.55, zf + 0.84, g);
      box(w * 0.5, 1.2, 0.05, basic(o.night ? '#ffe9a8' : '#8fc4e8'), -w * 0.18, 0.85, zf + 0.03, g); box(0.7, 1.5, 0.05, lam('#4a2f1c'), w * 0.3, 0.75, zf + 0.03, g);
      box(w * 0.6, 0.32, 0.06, lam(c), 0, 2.15, zf + 0.04, g);
    } else box(0.8, 1.5, 0.05, lam('#3a2a20'), (hash(o.seed || 1, 5, 2) - 0.5) * (w - 2), 0.75, d / 2 + 0.03, g);
    return g;
  };

  Object.assign(PROPS, {
    building2: (o) => bldg({ w: 4.5, d: 4.5, ...o }),
    shop: (o) => bldg({ w: 4.5, d: 4, h: 3.4, style: 'brick', shop: true, ...o }),
    skyscraper: (o) => bldg({ w: 6, d: 6, h: o.h || 22, style: 'glass', ...o }),
    car: (o) => { const g = G(), c = lam(o.color || CAR_COLS[Math.floor(hash(o.seed || 3, 1) * CAR_COLS.length)]);
      box(0.9, 0.34, 2.0, c, 0, 0.36, 0, g); box(0.82, 0.3, 1.05, c, 0, 0.66, -0.1, g); box(0.84, 0.2, 0.9, lam('#1f2c3c'), 0, 0.67, -0.1, g).scale.set(1.01, 1, 0.92); box(0.78, 0.22, 1.07, lam('#9fd0f0'), 0, 0.67, -0.1, g).scale.set(0.9, 0.7, 1.005);
      for (const [x, z] of [[-0.46, 0.65], [0.46, 0.65], [-0.46, -0.65], [0.46, -0.65]]) wheel(0.19, 0.12, x, 0.19, z, g);
      box(0.2, 0.08, 0.04, basic('#fff2b0'), -0.3, 0.4, 1.01, g); box(0.2, 0.08, 0.04, basic('#fff2b0'), 0.3, 0.4, 1.01, g); box(0.2, 0.08, 0.04, basic('#e02a2a'), -0.3, 0.4, -1.01, g); box(0.2, 0.08, 0.04, basic('#e02a2a'), 0.3, 0.4, -1.01, g); return g; },
    truck: (o) => { const g = G(), c = lam(o.color || '#d8d8d0'); box(1.1, 0.9, 1.0, lam(o.cab || '#3f6ad8'), 0, 0.85, 1.35, g); box(1.0, 0.36, 0.5, lam('#9fd0f0'), 0, 1.02, 1.62, g); box(1.2, 1.3, 2.5, c, 0, 1.05, -0.45, g); box(1.0, 0.2, 3.5, lam('#2a2c32'), 0, 0.35, 0.1, g);
      for (const [x, z] of [[-0.56, 1.3], [0.56, 1.3], [-0.56, -0.5], [0.56, -0.5], [-0.56, -1.2], [0.56, -1.2]]) wheel(0.26, 0.16, x, 0.26, z, g); return g; },
    bus: (o) => { const g = G(); box(1.15, 1.25, 3.9, lam(o.color || '#e8a82a'), 0, 0.95, 0, g); box(1.17, 0.42, 3.5, lam('#9fd0f0'), 0, 1.2, 0, g); for (let z = -1.5; z <= 1.5; z += 0.75) box(1.18, 0.44, 0.07, lam(o.color || '#e8a82a'), 0, 1.2, z, g);
      for (const [x, z] of [[-0.58, 1.35], [0.58, 1.35], [-0.58, -1.25], [0.58, -1.25]]) wheel(0.27, 0.16, x, 0.27, z, g); box(0.9, 0.5, 0.05, lam('#9fd0f0'), 0, 1.15, 1.96, g); return g; },
    boat: (o) => { const g = G(), c = lam(o.color || '#f0e8d8'); const h = box(1.0, 0.45, 2.4, texm('planks', [1, 2]), 0, 0.12, 0, g); const bow = mesh(new THREE.ConeGeometry(0.58, 0.9, 4), texm('planks', [1, 1]), 0, 0.12, 1.55, g); bow.rotation.x = Math.PI / 2; bow.rotation.z = Math.PI / 4; bow.scale.set(1.2, 1, 0.65);
      box(0.9, 0.06, 2.3, lam('#c8a070'), 0, 0.36, 0, g); cyl(0.04, 0.05, 2.4, 5, lam('#5a3a22'), 0, 1.5, 0.2, g); const s = mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 2.6, 0), new THREE.Vector3(0, 0.55, -1.2)]), new THREE.MeshBasicMaterial({ color: o.sail || '#ffffff', side: THREE.DoubleSide }), 0.02, 0, 0.2, g); s.geometry.computeVertexNormals(); void h; void c;
      g.userData.envAnim = (t) => { g.rotation.z = Math.sin(t * 1.3) * 0.05; g.position.y = (g.userData.y0 ??= g.position.y) + Math.sin(t * 1.7) * 0.05; }; return g; },
    ship: (o) => { const g = G(); box(2.2, 1.3, 9, lam(o.color || '#3a3f4a'), 0, 0.5, 0, g); box(2.25, 0.3, 9.02, lam('#a8322a'), 0, -0.05, 0, g); box(1.8, 1.6, 2.4, lam('#e8e4d8'), 0, 1.95, -2.4, g); cyl(0.3, 0.36, 1.3, 7, lam('#d94a3c'), 0, 3.3, -2.6, g);
      for (let i = 0; i < 4; i++) box(1.7, 0.7, 1.1, lam(CAR_COLS[(i * 3) % CAR_COLS.length]), 0, 1.5, 3.4 - i * 1.25, g); g.userData.fx = { type: 'smoke', at: [0, 4, -2.6], n: 8, size: 0.6, rise: 3 }; return g; },
    bridge: (o) => { const g = G(), L = o.len || 14, m = texm('concrete', [1, 1], { size: 32 }); box(3.2, 0.3, L, m, 0, 1.6, 0, g); box(3.2, 0.02, L, texm('asphalt', [1, L / 3], { size: 32 }), 0, 1.77, 0, g);
      for (let z = -L / 2 + 1.5; z <= L / 2 - 1.4; z += 3.6) { box(0.6, 2.4, 0.6, m, -1.1, 0.3, z, g); box(0.6, 2.4, 0.6, m, 1.1, 0.3, z, g); }
      for (const x of [-1.55, 1.55]) { box(0.08, 0.08, L, lam('#c8ccd4'), x, 2.35, 0, g); for (let z = -L / 2; z <= L / 2; z += 1.2) box(0.07, 0.6, 0.07, lam('#c8ccd4'), x, 2.05, z, g); } return g; },
    pole: () => { const g = G(), w = texm('wood', [1, 3]); cyl(0.07, 0.09, 4.4, 5, w, 0, 2.2, 0, g); box(1.5, 0.09, 0.09, w, 0, 4.0, 0, g); box(1.0, 0.08, 0.08, w, 0, 3.6, 0, g); for (const x of [-0.65, 0, 0.65]) cyl(0.04, 0.04, 0.14, 5, lam('#dfe6ee'), x, 4.12, 0, g); return g; },
    trafficlight: () => { const g = G(); cyl(0.05, 0.06, 2.6, 5, lam('#2c3038'), 0, 1.3, 0, g); box(0.26, 0.7, 0.22, lam('#1c1e24'), 0, 2.8, 0, g); const L = [['#ff3b30', 3.02], ['#ffcc00', 2.8], ['#34e05a', 2.58]].map(([c, y]) => box(0.14, 0.14, 0.05, new THREE.MeshBasicMaterial({ color: c }), 0, y, 0.12, g));
      g.userData.envAnim = (t) => { const k = Math.floor(t / 2.5) % 3; L.forEach((m, i) => m.material.color.set(i === (k === 0 ? 2 : k === 1 ? 1 : 0) ? ['#ff3b30', '#ffcc00', '#34e05a'][i] : '#2a2a2a')); }; return g; },
    bench: () => { const g = G(), w = texm('planks', [1, 1]); box(1.3, 0.07, 0.4, w, 0, 0.42, 0, g); box(1.3, 0.4, 0.06, w, 0, 0.7, -0.18, g); for (const x of [-0.55, 0.55]) box(0.07, 0.42, 0.36, lam('#30343c'), x, 0.21, 0, g); return g; },
    hedge: (o) => { const g = G(); box(o.len || 2.4, 0.8, 0.6, texm('leaves', [3, 1], {}, { color: o.color || '#ffffff' }), 0, 0.4, 0, g); return g; },
    pylon: () => { const g = G(), m = lam('#8a929e'); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = box(0.1, 9.2, 0.1, m, x * 0.55, 4.5, z * 0.55, g); l.rotation.z = x * 0.1; l.rotation.x = -z * 0.1; }
      for (const y of [2, 4, 6]) { box(1.6 - y * 0.16, 0.07, 0.07, m, 0, y, 0.6 - y * 0.07, g); box(1.6 - y * 0.16, 0.07, 0.07, m, 0, y, -0.6 + y * 0.07, g); box(0.07, 0.07, 1.6 - y * 0.16, m, 0.6 - y * 0.07, y, 0, g); box(0.07, 0.07, 1.6 - y * 0.16, m, -0.6 + y * 0.07, y, 0, g); }
      for (const y of [7.4, 8.6]) { box(4.2 - (y - 7.4) * 1.2, 0.1, 0.1, m, 0, y, 0, g); for (const x of [-1.9, 1.9]) cyl(0.04, 0.04, 0.4, 4, lam('#dfe6ee'), x * (y > 8 ? 0.7 : 1), y - 0.25, 0, g); } return g; },
    antenna: () => { const g = G(); cyl(0.06, 0.12, 7, 5, lam('#c8ccd4'), 0, 3.5, 0, g); for (const y of [2, 4, 5.6]) box(0.5, 0.08, 0.08, lam('#d94a3c'), 0, y, 0, g); const d = mesh(new THREE.SphereGeometry(0.5, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), lam('#e8ecf2'), 0.3, 4.6, 0, g); d.rotation.z = -1.2;
      const l = box(0.14, 0.14, 0.14, new THREE.MeshBasicMaterial({ color: '#ff3b30' }), 0, 7.1, 0, g); g.userData.envAnim = (t) => { l.visible = Math.floor(t * 1.5) % 2 === 0; }; return g; },
    lighthouse: () => { const g = G(); for (let i = 0; i < 5; i++) cyl(0.75 - i * 0.07, 0.82 - i * 0.07, 1.3, 8, lam(i % 2 ? '#d94a3c' : '#f2f0e8'), 0, 0.65 + i * 1.3, 0, g); cyl(0.62, 0.62, 0.14, 8, lam('#30343c'), 0, 6.55, 0, g);
      cyl(0.36, 0.36, 0.7, 8, new THREE.MeshBasicMaterial({ color: '#fff2b0' }), 0, 6.95, 0, g); mesh(new THREE.ConeGeometry(0.55, 0.6, 8), lam('#30343c'), 0, 7.6, 0, g);
      const beam = mesh(new THREE.ConeGeometry(1.1, 9, 6, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), 0, 6.95, 0, g); beam.geometry.rotateX(Math.PI / 2); beam.geometry.translate(0, 0, -4.5);
      g.userData.envAnim = (t) => { beam.rotation.y = Math.floor(t * 12) / 12 * 0.9; }; return g; },
    tent: (o) => { const g = G(); const t = mesh(new THREE.ConeGeometry(1.5, 1.7, 4), lam(o.color || '#d8a048'), 0, 0.85, 0, g); t.rotation.y = Math.PI / 4; box(0.5, 0.9, 0.05, lam('#3a2a20'), 0, 0.45, 1.02, g); return g; },
    mountain: (o) => { const g = G(), h = o.h || 9, geo = new THREE.ConeGeometry(h * 0.85, h, 7, 3), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < h / 2 - 0.01) { P.setX(i, P.getX(i) * (0.82 + hash(i, 1, o.seed || 2) * 0.4)); P.setZ(i, P.getZ(i) * (0.82 + hash(i, 2, o.seed || 2) * 0.4)); } } geo.computeVertexNormals();
      mesh(geo, texm('rock', [3, 3], { size: 32 }, { color: o.color || '#ffffff' }), 0, h / 2, 0, g); const cap = mesh(new THREE.ConeGeometry(h * 0.3, h * 0.34, 7), texm('snow', [1, 1]), 0, h * 0.84, 0, g); cap.visible = o.snow !== false; return g; },
    volcano: (o) => { const g = G(), h = o.h || 8; mesh(new THREE.CylinderGeometry(h * 0.22, h * 0.95, h, 9, 2), texm('basalt', [4, 3], { size: 32 }), 0, h / 2, 0, g); cyl(h * 0.19, h * 0.19, 0.2, 9, new THREE.MeshBasicMaterial({ color: '#ff7a1a' }), 0, h - 0.05, 0, g);
      for (let i = 0; i < 5; i++) { const a = i * 1.3, l = box(0.3 + (i % 2) * 0.2, 0.05, h * 0.6, new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff5a12' : '#ffb02a' }), Math.sin(a) * h * 0.47, h * 0.66, Math.cos(a) * h * 0.47, g); l.rotation.order = 'YXZ'; l.rotation.y = a; l.rotation.x = 0.94; }
      g.userData.fx = [{ type: 'smoke', at: [0, h, 0], n: 18, size: h * 0.3, rise: h * 1.4, spread: h * 0.12, speed: 0.25 }, { type: 'embers', at: [0, h, 0], n: 14, rise: h * 0.8, spread: h * 0.2, size: 0.16 }, { type: 'glow', at: [0, h + 0.4, 0], size: h * 0.9, color: '#ff6a1a', pulse: 3 }]; return g; },
    barn: (o) => { const g = G(); box(3.4, 2.2, 4.4, texm('planks', [3, 2], {}, { color: o.color || '#c0453a' }), 0, 1.1, 0, g); const r = mesh(new THREE.CylinderGeometry(0.01, 2.75, 1.3, 4, 1), texm('roof', [3, 1]), 0, 2.85, 0, g); r.rotation.y = Math.PI / 4; r.scale.set(0.9, 1, 1.15); box(1.3, 1.6, 0.06, lam('#f2ead8'), 0, 0.8, 2.22, g); box(1.1, 1.4, 0.07, lam('#7a2a22'), 0, 0.75, 2.24, g); return g; },
    silo: () => { const g = G(); cyl(0.9, 0.9, 4.2, 9, texm('metal', [4, 3]), 0, 2.1, 0, g); mesh(new THREE.SphereGeometry(0.92, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), lam('#b8c0cc'), 0, 4.2, 0, g); return g; },
    haybale: () => { const g = G(); const m = cyl(0.5, 0.5, 0.7, 9, lam('#d8b24a'), 0, 0.5, 0, g); m.rotation.z = Math.PI / 2; return g; },
    well: () => { const g = G(); cyl(0.6, 0.65, 0.7, 8, texm('stone', [3, 1]), 0, 0.35, 0, g); for (const x of [-0.5, 0.5]) box(0.09, 1.3, 0.09, texm('wood', [1, 1]), x, 1.2, 0, g); const r = mesh(new THREE.ConeGeometry(0.9, 0.5, 4), texm('roof', [2, 1]), 0, 2.05, 0, g); r.rotation.y = Math.PI / 4; return g; },
    windmill: () => { const g = G(); cyl(0.5, 0.9, 4.4, 7, texm('stone', [3, 3]), 0, 2.2, 0, g); mesh(new THREE.ConeGeometry(0.7, 0.9, 7), texm('roof', [2, 1]), 0, 4.85, 0, g); const hub = G(); hub.position.set(0, 4.1, 0.75); g.add(hub);
      for (let i = 0; i < 4; i++) { const b = box(0.32, 2.3, 0.04, lam('#e8dcc0'), 0, 1.25, 0, G()); const piv = b.parent; piv.rotation.z = (i * Math.PI) / 2; hub.add(piv); } g.userData.envAnim = (t) => { hub.rotation.z = t * 0.9; }; return g; },
    factory: (o) => { const g = G(); box(6, 2.6, 4, texm('brick', [6, 2.6], {}, { color: o.color || '#ffffff' }), 0, 1.3, 0, g); for (let i = 0; i < 3; i++) { const r = box(2, 0.9, 4, texm('metal', [2, 4]), -2 + i * 2, 2.9, 0, g); r.rotation.z = 0.35; }
      const fx = []; for (const x of [-2, 1.6]) { cyl(0.28, 0.36, 4.6, 7, texm('brick', [2, 4]), x, 2.3 + 1.2, -1.2, g); fx.push({ type: 'smoke', at: [x, 5.9, -1.2], n: 10, size: 0.7, rise: 5, wind: [0.9, 0] }); } g.userData.fx = fx;
      for (let i = 0; i < 4; i++) box(0.7, 0.6, 0.05, lam('#9fc8e8'), -2.2 + i * 1.45, 1.6, 2.02, g); return g; },
    campfire: () => { const g = G(); for (let i = 0; i < 4; i++) { const l = cyl(0.07, 0.07, 0.9, 5, texm('wood', [1, 1]), 0, 0.1, 0, g); l.rotation.z = Math.PI / 2; l.rotation.y = (i * Math.PI) / 4; } for (let i = 0; i < 7; i++) mesh(new THREE.IcosahedronGeometry(0.13, 0), texm('stone', [1, 1]), Math.cos(i * 0.9) * 0.55, 0.08, Math.sin(i * 0.9) * 0.55, g); g.userData.fx = { type: 'fire', at: [0, 0.1, 0], size: 0.55, rise: 0.9, spread: 0.22, n: 10 }; return g; },
    fire: (o) => { const g = G(); g.userData.fx = { type: 'fire', at: [0, 0, 0], size: 0.9, rise: 1.6, spread: 0.5, n: 16, ...(o.fx || {}) }; return g; },
    smokestack: (o) => { const g = G(); cyl(0.3, 0.42, o.h || 5, 7, texm('brick', [2, 4]), 0, (o.h || 5) / 2, 0, g); g.userData.fx = { type: 'smoke', at: [0, o.h || 5, 0], n: 12, size: 0.8, rise: 6, wind: [0.8, 0] }; return g; },
    // ---- móveis e interior
    desk: () => { const g = G(), w = texm('planks', [2, 1]); box(1.7, 0.08, 0.8, w, 0, 0.78, 0, g); for (const [x, z] of [[-0.78, -0.33], [0.78, -0.33], [-0.78, 0.33], [0.78, 0.33]]) box(0.07, 0.76, 0.07, lam('#3a2a20'), x, 0.38, z, g); box(0.5, 0.4, 0.7, w, 0.5, 0.52, 0, g); return g; },
    table: () => { const g = G(); cyl(0.75, 0.75, 0.07, 9, texm('planks', [2, 2]), 0, 0.76, 0, g); cyl(0.08, 0.1, 0.74, 6, lam('#3a2a20'), 0, 0.37, 0, g); cyl(0.4, 0.4, 0.05, 8, lam('#3a2a20'), 0, 0.03, 0, g); return g; },
    chair: () => { const g = G(), w = texm('wood', [1, 1]); box(0.46, 0.06, 0.46, w, 0, 0.46, 0, g); box(0.46, 0.55, 0.06, w, 0, 0.76, -0.2, g); for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(0.05, 0.46, 0.05, w, x, 0.23, z, g); return g; },
    shelf: (o) => { const g = G(), w = texm('wood', [1, 2]), cols = ['#d94a3c', '#3f6ad8', '#e8c83a', '#2f8a4a', '#8a4ad8', '#e87a2a', '#f2f2f2']; box(1.5, 2.1, 0.36, w, 0, 1.05, -0.02, g);
      for (let s = 0; s < 4; s++) { box(1.4, 0.05, 0.36, lam('#3a2416'), 0, 0.3 + s * 0.5, 0.01, g); let x = -0.62; for (let i = 0; x < 0.6; i++) { const bw = 0.07 + hash(i, s, o.seed || 1) * 0.07, bh = 0.26 + hash(i, s, 3) * 0.14; box(bw, bh, 0.24, lam(cols[(i * 3 + s) % cols.length]), x + bw / 2, 0.33 + s * 0.5 + bh / 2, 0.08, g); x += bw + 0.012; } } return g; },
    blackboard: (o) => { const g = G(); box(2.6, 1.4, 0.07, lam('#5a3a22'), 0, 1.6, 0, g); const t = pix(64, 32, (c) => { c.fillStyle = '#1f4a38'; c.fillRect(0, 0, 64, 32); c.fillStyle = '#e8f0e8'; for (let i = 0; i < 5; i++) c.fillRect(5, 5 + i * 5, 14 + ((hash(i, 2, o.seed || 1) * 30) | 0), 1); c.fillRect(44, 8, 12, 1); c.fillRect(44, 8, 1, 12); c.fillRect(44, 20, 12, 1); for (let x = 0; x < 11; x++) c.fillRect(45 + x, 19 - Math.round(x * 0.9), 1, 1); });
      mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: t }), 0, 1.6, 0.04, g); return g; },
    plant: () => { const g = G(); cyl(0.2, 0.15, 0.32, 7, lam('#b8603a'), 0, 0.16, 0, g); for (let i = 0; i < 5; i++) { const l = mesh(new THREE.ConeGeometry(0.1, 0.7, 4), lam(i % 2 ? '#2f8a3a' : '#48a84a'), Math.cos(i * 1.26) * 0.1, 0.62, Math.sin(i * 1.26) * 0.1, g); l.rotation.set(Math.sin(i * 1.26) * 0.45, 0, -Math.cos(i * 1.26) * 0.45); } return g; },
    door: (o) => { const g = G(); box(1.0, 2.1, 0.1, lam('#3a2a20'), 0, 1.05, 0, g); box(0.86, 1.96, 0.06, texm('planks', [1, 2], {}, { color: o.color || '#ffffff' }), 0, 1.03, 0.04, g); box(0.07, 0.07, 0.07, lam('#e8c83a'), 0.3, 1.0, 0.1, g); return g; },
    windowlight: (o) => { const g = G(); box(1.5, 1.3, 0.08, lam('#e8e4d8'), 0, 1.7, 0, g); const t = pix(24, 20, (c) => { const top = o.night ? '#0a0f2a' : '#7fc4ff', bot = o.night ? '#1c2452' : '#dff2ff'; for (let y = 0; y < 20; y++) { c.fillStyle = y < 12 ? top : bot; c.fillRect(0, y, 24, 1); } c.fillStyle = o.night ? '#ffffff' : '#ffffff'; if (o.night) { c.fillRect(5, 4, 1, 1); c.fillRect(15, 7, 1, 1); c.fillRect(19, 3, 1, 1); } else { c.fillRect(4, 5, 8, 2); c.fillRect(6, 4, 4, 1); } c.fillStyle = '#e8e4d8'; c.fillRect(11, 0, 2, 20); c.fillRect(0, 9, 24, 2); });
      mesh(new THREE.PlaneGeometry(1.36, 1.16), new THREE.MeshBasicMaterial({ map: t }), 0, 1.7, 0.05, g); return g; },
    // figurantes: silhuetas em pixel art (sprite), para encher ruas e praças ao fundo
    person_bg: (o) => { const k = Math.floor(hash(o.seed || 1, 7) * 6), cols = ['#d94a3c', '#3f6ad8', '#e8c83a', '#2f8a4a', '#8a4ad8', '#f2f2f2'], skin = ['#f5c9a0', '#c98a5a', '#8a5a3a'][k % 3];
      const t = pix(12, 28, (c) => { c.fillStyle = ['#3a2418', '#1c1c20', '#8a5a2a', '#c8c8c8'][k % 4]; c.fillRect(3, 0, 6, 3); c.fillStyle = skin; c.fillRect(3, 2, 6, 5); c.fillStyle = cols[k]; c.fillRect(2, 7, 8, 10); c.fillRect(0, 8, 2, 8); c.fillRect(10, 8, 2, 8); c.fillStyle = skin; c.fillRect(0, 16, 2, 2); c.fillRect(10, 16, 2, 2); c.fillStyle = ['#2f3f8f', '#30343c', '#5a4a3a'][k % 3]; c.fillRect(2, 17, 3, 10); c.fillRect(7, 17, 3, 10); c.fillStyle = '#1c1c20'; c.fillRect(2, 26, 3, 2); c.fillRect(7, 26, 3, 2); });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: 0.5 })); s.scale.set(0.72, 1.68, 1); s.position.y = 0.84; const g = G(); g.add(s); g.userData.keep = true; return g; },
  });
  PROPS.lab = undefined; delete PROPS.lab;

  // ---------------------------------------------------------------- geradores de lugar
  // ctx: { g (grupo do env), env, r (rng), put(type, x, z, opts) -> objeto, hAt(x, z), night }
  const strip = (ctx, w, len, x, z, rot, texName, tile, y = 0.02) => { const m = new THREE.Mesh(topGeo(w, len, y, tile), texm(texName, [1, 1], { size: 32 })); m.position.set(x, 0, z); m.rotation.y = rot; ctx.g.add(m); return m; };
  const dashes = (ctx, x, z0, z1, col = '#f2e6a0') => { for (let z = z0; z > z1; z -= 3) { const m = box(0.16, 0.02, 1.3, basic(col), x, 0.045, z - 0.65, ctx.g); void m; } };
  const LAYOUTS = {
    /** cidade: rua principal ao longo de z (em x = 0), quarteirões dos dois lados. o: { nx, nz, block:[w,d], street, z0, h:[min,max], styles, cars, people, trees, era:'old' } */
    city(ctx, o) {
      const nx = o.nx ?? 3, nz = o.nz ?? 6, [bw, bd] = o.block || [13, 12], st = o.street ?? 6.5, z0 = o.z0 ?? 16, [h0, h1] = o.h || [4, 16], old = o.era === 'old';
      const styles = o.styles || (old ? ['brick', 'old', 'wood', 'brick'] : ['modern', 'glass', 'concrete', 'brick', 'modern']), r = ctx.r, zEnd = z0 - nz * (bd + st);
      strip(ctx, (nx * 2) * (bw + st) + st, z0 - zEnd + st, 0, (z0 + zEnd) / 2, 0, old ? 'cobble' : 'asphalt', 4, 0.012);
      if (!old) { dashes(ctx, 0, z0, zEnd); for (let j = 1; j <= nz; j++) { const zt = z0 - j * (bd + st) + st + 1.3; for (let k = -2; k <= 2; k++) box(0.45, 0.02, 2.0, basic('#e8e8e8'), k * 1.05, 0.046, zt, ctx.g); } }   // faixa de pedestres antes de cada cruzamento
      for (let j = 0; j < nz; j++) for (let i = 1; i <= nx; i++) for (const sgn of [-1, 1]) {
        const cx = sgn * (st / 2 + bw / 2 + (i - 1) * (bw + st)), cz = z0 - bd / 2 - j * (bd + st);
        box(bw + 1.6, 0.16, bd + 1.6, texm('pave', [(bw + 1.6) / 2, (bd + 1.6) / 2], { size: 32 }), cx, 0.08, cz, ctx.g);
        const lx = r() > 0.5 ? 2 : 1, lz = bd > 10 ? 2 : 1;
        for (let a = 0; a < lx; a++) for (let b = 0; b < lz; b++) {
          const w = (bw / lx) * 0.9, d = (bd / lz) * 0.9, far = Math.hypot(cx, cz) / 40, h = Math.round((h0 + (h1 - h0) * Math.pow(r(), 1.7) * (0.55 + Math.min(1, far))) / 2.2) * 2.2 || 2.2;
          const m = bldg({ w, d, h, style: styles[(r() * styles.length) | 0], seed: 1 + ((r() * 9999) | 0), night: ctx.night, shop: i === 1 && r() > 0.25, roof: old && r() > 0.5 ? 'gable' : 'flat' });
          m.position.set(cx - bw / 2 + (a + 0.5) * (bw / lx), 0.16, cz - bd / 2 + (b + 0.5) * (bd / lz)); m.rotation.y = i === 1 ? (sgn > 0 ? -Math.PI / 2 : Math.PI / 2) : 0; ctx.g.add(m);
        }
        if (i === 1) {   // calçada da rua principal: postes, árvores, bancos, carros estacionados, figurantes
          const sx = sgn * (st / 2 + 0.55);
          for (let z = cz + bd / 2 - 1.5; z > cz - bd / 2; z -= 5.5) ctx.put('lamp', sx, z, { rot: 0, s: 1.15 });
          if (o.trees !== false) ctx.put('tree', sx + sgn * 0.2, cz + 0.8, { s: 0.75 });
          if (r() > 0.5) ctx.put('bench', sx + sgn * 0.5, cz - 2.2, { rot: sgn > 0 ? -Math.PI / 2 : Math.PI / 2, s: 1 });
          if (!old && o.cars !== false) for (let z = cz + bd / 2 - 2; z > cz - bd / 2 + 1; z -= 3.1) if (r() > 0.45) ctx.put('car', sgn * (st / 2 - 0.75), z, { rot: sgn > 0 ? 0 : Math.PI, s: 1, seed: (r() * 99) | 0 });
          if (o.people !== false) for (let k = 0; k < 3; k++) if (r() > 0.35) ctx.put('person_bg', sx + sgn * (0.6 + r() * 0.8), cz + (r() - 0.5) * bd, { rot: 0, s: 1, seed: (r() * 99) | 0 });
          if (!old && j > 0) ctx.put('trafficlight', sx, cz + bd / 2 + 0.6, { rot: sgn > 0 ? -Math.PI / 2 : Math.PI / 2, s: 1 });
        }
      }
    },
    /** vila: casas em volta de uma rua de terra, poço, cercas e hortas. o: { n, r0, r1, road } */
    village(ctx, o) {
      const n = o.n ?? 12, r = ctx.r; if (o.road !== false) strip(ctx, 3.2, 90, 0, -25, 0, 'dirt', 3, 0.02);
      for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, z = 10 - Math.floor(i / 2) * 7.5 + (r() - 0.5) * 2, x = side * (4.6 + r() * 3.5), hy = ctx.hAt(x, z);
        const h = bldg({ w: 3.2 + r() * 1.4, d: 3 + r(), h: 2.2 + (r() > 0.7 ? 2.2 : 0), style: ['wood', 'old', 'brick'][(r() * 3) | 0], seed: 1 + ((r() * 999) | 0), night: ctx.night, roof: 'gable' }); h.position.set(x, hy, z); h.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; ctx.g.add(h);
        if (r() > 0.4) ctx.put('fence', x - side * 2.6, z + 1.8, { rot: Math.PI / 2, s: 1 }); if (r() > 0.6) ctx.put('haybale', x + side * 1, z + 2.6, { s: 1 }); }
      ctx.put('well', 2.6, 3.5, { rot: 0, s: 1 }); if (o.people !== false) for (let k = 0; k < 5; k++) ctx.put('person_bg', (r() - 0.5) * 6, -4 - r() * 26, { s: 1, seed: (r() * 99) | 0 });
    },
    /** estrada ao longo de z com faixa central, postes com fios e (opcional) carros. o: { w, len, x, poles, cars, tex } */
    road(ctx, o) {
      const w = o.w ?? 5, len = o.len ?? 220, x0 = o.x ?? 0, r = ctx.r; strip(ctx, w, len, x0, 30 - len / 2, 0, o.tex || 'asphalt', 4, 0.02); dashes(ctx, x0, 30, 30 - len);
      for (const s of [-1, 1]) box(0.14, 0.02, len, basic('#e8e8e8'), x0 + s * (w / 2 - 0.25), 0.045, 30 - len / 2, ctx.g);
      if (o.poles !== false) for (let z = 24; z > 30 - len; z -= 14) { ctx.put('pole', x0 + w / 2 + 1.2, z, { rot: 0, s: 1 }); if (z - 14 > 30 - len) for (const dx of [-0.65, 0, 0.65]) box(0.025, 0.025, 14, lam('#1c1c20'), x0 + w / 2 + 1.2 + dx, 4.2, z - 7, ctx.g); }
      if (o.cars) for (let k = 0; k < o.cars; k++) ctx.put(r() > 0.8 ? 'truck' : 'car', x0 + (k % 2 ? 1.1 : -1.1), 12 - k * 13 - r() * 6, { rot: k % 2 ? Math.PI : 0, s: 1, seed: (r() * 99) | 0 });
    },
    /** fazenda: colcha de retalhos de plantações, celeiro, silo, fardos, cercas e moinho. */
    farm(ctx, o) {
      const r = ctx.r, pal = [null, { color: '#b8d84a' }, { color: '#e8c84a' }, { color: '#7ab84a' }];
      for (let i = -3; i <= 3; i++) for (let j = 0; j < 5; j++) { if (Math.abs(i) < 1 && j < 1) continue; const m = new THREE.Mesh(topGeo(11, 13, 0.02, 2), texm('plowed', [1, 1], { size: 32 }, pal[(r() * 4) | 0] || {})); m.position.set(i * 12.5, 0, -12 - j * 14.5); m.rotation.y = r() > 0.5 ? Math.PI / 2 : 0; ctx.g.add(m); }
      ctx.put('barn', -7.5, -5, { rot: 0.5, s: 1.2 }); ctx.put('silo', -11.2, -6.5, { s: 1.1 }); ctx.put('windmill', 9.5, -9, { rot: -0.4, s: 1.1 });
      for (let k = 0; k < 7; k++) ctx.put('haybale', -4 + r() * 3, -3 - r() * 4, { s: 1 }); for (let k = 0; k < 14; k++) ctx.put('fence', -16 + k * 2.4, 6.5, { rot: 0, s: 1 }); void o;
    },
    /** floresta densa: árvores e pinheiros em volta da clareira central. o: { n, r0, r1, kinds } */
    forest(ctx, o) { const n = o.n ?? 170, r = ctx.r, kinds = o.kinds || ['tree', 'pine', 'tree', 'bush', 'pine']; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = (o.r0 ?? 6) + Math.pow(r(), 0.8) * ((o.r1 ?? 60) - (o.r0 ?? 6)), k = kinds[(r() * kinds.length) | 0]; ctx.put(k, Math.cos(a) * d, Math.sin(a) * d, { s: (k === 'bush' ? 0.8 : 1.1) + r() * 0.9 }); } },
    /** porto: píer de tábuas avançando sobre a água (use terrain 'coast'), barcos, caixas, armazém e farol. */
    harbor(ctx, o) {
      const z = o.z ?? -15, r = ctx.r; const pier = box(3, 0.2, 16, texm('planks', [2, 9]), 0, 0.25, z - 8, ctx.g); void pier; for (let k = 0; k < 6; k++) for (const s of [-1.4, 1.4]) cyl(0.12, 0.12, 2.6, 6, texm('wood', [1, 2]), s, -0.6, z - 1 - k * 3, ctx.g);
      for (let k = 0; k < 5; k++) ctx.put('boat', (k % 2 ? 1 : -1) * (3.2 + r() * 2), z - 4 - k * 3.2, { rot: (r() - 0.5) * 0.8, s: 1 + r() * 0.3, y: -0.25, water: true });
      ctx.put('ship', 15, z - 26, { rot: 1.2, s: 1.2, y: -0.2, water: true }); ctx.put('lighthouse', -13, z + 2, { s: 1.2 }); for (let k = 0; k < 8; k++) ctx.put('crate', -3 + r() * 6, z + 2 + r() * 4, { s: 0.7 + r() * 0.5 });
      const w = bldg({ w: 8, d: 5, h: 4.4, style: 'wood', seed: 4, night: ctx.night, roof: 'gable' }); w.position.set(9, ctx.hAt(9, z + 7), z + 7); ctx.g.add(w);
    },
    /** interior (sala, laboratório, escritório, sala de aula): piso, 3 paredes, janelas e móveis. o: { w, d, h, wall, floor, kind: lab|office|class|home } */
    interior(ctx, o) {
      const w = o.w ?? 12, d = o.d ?? 10, h = o.h ?? 5.2, zc = -d / 2 + 4, wm = lam(o.wall || '#cfc8b8'), kind = o.kind || 'office';
      box(260, 0.02, 260, lam('#131418'), 0, 0.005, 0, ctx.g);   // esconde o chão do preset fora da sala
      const fl = new THREE.Mesh(topGeo(w, d, 0.03, 2), texm(o.floor || (kind === 'lab' ? 'tiles' : 'planks'), [1, 1], { size: 32 })); fl.position.set(0, 0, zc); ctx.g.add(fl);
      box(w, h, 0.2, wm, 0, h / 2, zc - d / 2, ctx.g); box(0.2, h, d, wm, -w / 2, h / 2, zc, ctx.g); box(0.2, h, d, wm, w / 2, h / 2, zc, ctx.g); box(w, 0.25, 0.24, lam('#8a7a66'), 0, 0.12, zc - d / 2 + 0.04, ctx.g);
      const back = zc - d / 2 + 0.16; for (const x of [-w * 0.3, w * 0.3]) ctx.put('windowlight', x, back, { rot: 0, s: 1.25, night: ctx.night });
      if (kind === 'class') { ctx.put('blackboard', 0, back, { rot: 0, s: 1.2 }); for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) { ctx.put('desk', i * 2.6, zc + 0.5 + j * 2, { rot: Math.PI, s: 0.8 }); ctx.put('chair', i * 2.6, zc + 1.2 + j * 2, { rot: Math.PI, s: 0.9 }); } }
      else { ctx.put('shelf', -w / 2 + 0.5, zc - 1.5, { rot: Math.PI / 2, s: 1.15 }); ctx.put('shelf', -w / 2 + 0.5, zc + 0.6, { rot: Math.PI / 2, s: 1.15, seed: 5 }); ctx.put('desk', w * 0.22, zc - d / 2 + 1.3, { rot: 0, s: 1.1 }); ctx.put(kind === 'lab' ? 'server' : 'laptop', w * 0.22, zc - d / 2 + (kind === 'lab' ? 0.9 : 1.3), { rot: 0, s: kind === 'lab' ? 0.8 : 0.5, y: kind === 'lab' ? 0 : 0.92 });
        ctx.put('chair', w * 0.22, zc - d / 2 + 2.2, { rot: Math.PI, s: 1 }); ctx.put('plant', w / 2 - 0.8, zc - d / 2 + 0.8, { s: 1.3 }); ctx.put('table', -w * 0.18, zc + 0.8, { s: 1 }); ctx.put('door', w / 2 - 0.12, zc + 1.5, { rot: -Math.PI / 2, s: 1.05 }); if (kind === 'lab') ctx.put('blackboard', -w * 0.05, back, { rot: 0, s: 0.9 }); }
    },
  };
  LAYOUTS.lab = (ctx, o) => LAYOUTS.interior(ctx, { kind: 'lab', ...o }); LAYOUTS.office = (ctx, o) => LAYOUTS.interior(ctx, { kind: 'office', ...o }); LAYOUTS.classroom = (ctx, o) => LAYOUTS.interior(ctx, { kind: 'class', ...o }); LAYOUTS.room = LAYOUTS.interior;
  return { LAYOUTS, bldg };
}
