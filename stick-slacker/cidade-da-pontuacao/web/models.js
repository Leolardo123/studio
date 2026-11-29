// CENÁRIOS e OBJETOS 3D do motor stick-slacker v2. Os personagens NÃO ficam aqui: são rigs 2D (rig.js) desenhados por cima, sempre nítidos.
// Visual: cor chapada com luz suave (Lambert), contorno roxo-escuro por casco invertido, sombras projetadas, céu em degradê como fundo da cena.
// Contrato: REGISTRY.props[tipo](opts) → Object3D (userData.anchors, userData.update(t, p)); REGISTRY.scenes[tipo](spec) → { g, bg | sky, flat?, update?(t, p), light? }.
// 1 u = 1 m; frente = +Z; chão em y = 0.
import * as THREE from './lib/three.module.js';
import { tex, vgrad, sky, checker, wood, blueprint, speck, water, brick, signTex, rnd, reseed } from './tex.js';
export const C = { ink: 0x231a38, gold: 0xe0b048, wood: 0x8a4a26, green: 0x1f6a4a, fire: 0xffb030, red: 0xd6252e, steel: 0x8f96aa };
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (c, o = {}) => (o.basic ? new THREE.MeshBasicMaterial({ color: c, ...o, basic: undefined }) : new THREE.MeshLambertMaterial({ color: c, ...o }));
const INKM = new THREE.ShaderMaterial({ uniforms: { k: { value: 0.02 } }, side: THREE.BackSide, vertexShader: 'uniform float k; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); p.xyz += n * k * (0.35 + 0.16 * -p.z); gl_Position = projectionMatrix * p; }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.137,0.102,0.22,1.0); }' });
// contorno com espessura quase constante na tela (cresce com a distância)
export function ink(mesh, k = 0.012) { const m = INKM.clone(); m.uniforms = { k: { value: k } }; const o = new THREE.Mesh(mesh.geometry, m); o.userData.ink = true; mesh.add(o); return mesh; }
const M = (geo, c, k = 0.012, o) => { const m = new THREE.Mesh(geo, c && c.isMaterial ? c : mat(c, o)); if (k) ink(m, k); return m; };
const put = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
export const box = (w, h, d, c, k, o) => M(new THREE.BoxGeometry(w, h, d), c, k ?? 0.012, o);
export const cyl = (a, b, h, c, s = 20, k, o) => M(new THREE.CylinderGeometry(a, b, h, s), c, k ?? 0.012, o);
export const sph = (r, c, s = 24, k, o) => M(new THREE.SphereGeometry(r, s, s / 2 | 0), c, k ?? 0.012, o);
const plane = (w, h, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); return p; };
const floor = (w, d, m, y = 0) => put(plane(w, d, m), 0, y, 0, -Math.PI / 2);
const flat = (shape, c, z = 0, o = {}) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: c, ...o })); m.position.z = z; return m; };
// faixa de morros/montanhas em silhueta (plano distante): pts = alturas 0..1 ao longo da largura
function ridge(w, h, c, z, y = 0, seed = 3, n = 9, jag = 0.5) { reseed(seed); const s = new THREE.Shape(); s.moveTo(-w / 2, -h); s.lineTo(-w / 2, h * 0.3); for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w, yy = h * (0.25 + rnd() * 0.75); s.lineTo(x - w / n * 0.5, h * (0.15 + rnd() * jag * 0.5)); s.lineTo(x, yy); } s.lineTo(w / 2, -h); const m = flat(s, c, z); m.position.y = y; return m; }

// ---------- objetos ----------
export function gauge(o = {}) { const g = new THREE.Group(), r = o.r || 0.35; const face = tex(256, 256, (c, w) => { c.fillStyle = '#f6eeda'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#231a38'; c.lineCap = 'round'; for (let i = 0; i <= 12; i++) { const a = (150 + i * 20) * D; c.lineWidth = i % 3 ? 3 : 7; c.beginPath(); c.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); c.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); c.stroke(); } c.strokeStyle = '#d6252e'; c.lineWidth = 12; c.beginPath(); c.arc(128, 128, 106, 330 * D, 390 * D); c.stroke(); if (o.label) { c.fillStyle = '#231a38'; c.font = '900 30px "Archivo Black",sans-serif'; c.textAlign = 'center'; c.fillText(o.label, 128, 196); } });
  g.add(put(M(new THREE.CylinderGeometry(r * 1.1, r * 1.1, 0.06, 40), C.gold, 0.014), 0, 0, -0.02, Math.PI / 2)); g.add(put(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map: face })), 0, 0, 0.012));
  const pv = new THREE.Group(); pv.add(put(new THREE.Mesh(new THREE.PlaneGeometry(r * 0.07, r * 0.86), new THREE.MeshBasicMaterial({ color: 0xd6252e })), 0, r * 0.36, 0)); pv.add(new THREE.Mesh(new THREE.CircleGeometry(r * 0.09, 16), new THREE.MeshBasicMaterial({ color: 0x231a38 }))); pv.position.z = 0.02; g.add(pv);
  g.userData.update = (t, p = {}) => { const v = p.gauge ?? 0.5; pv.rotation.z = -(v * 240 - 120) * D + (p.jitter ?? (v > 0.8 ? 1 : 0)) * Math.sin(t * 40) * 0.05; }; return g; }
export function sign(o = {}) { const g = new THREE.Group(), w = o.w || 0.9; g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.625), new THREE.MeshBasicMaterial({ map: signTex(o.lines || ['?'], o), transparent: true, side: THREE.DoubleSide }))); if (o.post !== false) g.add(put(box(0.06, o.post || 1.0, 0.04, 0x7a4a24), 0, -(o.post || 1.0) / 2 - w * 0.3, -0.03)); g.userData.update = (t) => { if (o.swing) g.rotation.z = Math.sin(t * Math.PI) * 3 * D; }; return g; }
export const tag = (o = {}) => sign({ ...o, post: false, swing: true, w: o.w || 0.8 });
export function strip(o = {}) { return box(o.w || 2.2, o.h || 0.22, o.d || 0.05, o.color ?? 0xe8eaf2, 0.012); }
export function crate(o = {}) { const s = o.size || 0.6, g = box(s, s, s, new THREE.MeshLambertMaterial({ map: wood('#b07a44', { planks: 4, seed: 3 }) })); for (const y of [-1, 1]) g.add(put(box(s * 1.04, s * 0.12, s * 1.04, 0x8a5a2e, 0.006), 0, y * s * 0.44, 0)); g.position.y = s / 2; const r = new THREE.Group(); r.add(g); return r; }
export function barrel(o = {}) { const g = new THREE.Group(), r = o.r || 0.3, h = o.h || 0.8; g.add(put(cyl(r, r * 0.9, h, 0x9a6234, 18), 0, h / 2, 0)); for (const y of [0.2, 0.8]) g.add(put(cyl(r * 1.02, r * 1.02, 0.05, 0x5a5f74, 18, 0.006), 0, h * y, 0)); return g; }
export function anvil(o = {}) { const g = new THREE.Group(), c = 0x6a6f84; g.add(put(cyl(0.34, 0.4, 0.55, 0x8a5a34, 12), 0, 0.275, 0), put(box(0.3, 0.14, 0.24, c), 0, 0.62, 0), put(box(0.2, 0.12, 0.18, c), 0, 0.74, 0), put(box(0.62, 0.14, 0.26, c), 0.04, 0.87, 0)); const horn = M(new THREE.ConeGeometry(0.1, 0.3, 10), c); horn.rotation.z = Math.PI / 2; horn.position.set(-0.4, 0.87, 0); g.add(horn); g.userData.anchors = { top: V(0.05, 0.95, 0.05) }; return g; }
export function table(o = {}) { const g = new THREE.Group(), w = o.w || 1.4, h = o.h || 0.8, c = o.color ?? 0x9a6234; g.add(put(box(w, 0.08, 0.7, c), 0, h, 0)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(put(box(0.08, h, 0.08, c), x * (w / 2 - 0.08), h / 2, z * 0.28)); g.userData.anchors = { top: V(0, h + 0.05, 0) }; return g; }
export function tree(o = {}) { const g = new THREE.Group(), s = o.s || 1, c = o.color ?? 0x3f9a4a; g.add(put(cyl(0.14 * s, 0.2 * s, 1.5 * s, 0x7a4a24, 10), 0, 0.75 * s, 0)); for (const [x, y, z, r] of [[0, 2.2, 0, 1.0], [-0.6, 1.8, 0.1, 0.7], [0.65, 1.9, -0.1, 0.72], [0.1, 2.9, 0, 0.66]]) g.add(put(sph(r * s, c, 14, 0.02), x * s, y * s, z * s)); return g; }
export function pine(o = {}) { const g = new THREE.Group(), s = o.s || 1, c = o.color ?? 0x2f7a4a; g.add(put(cyl(0.1 * s, 0.14 * s, 0.8 * s, 0x6a3a1e, 8), 0, 0.4 * s, 0)); for (let i = 0; i < 3; i++) g.add(put(M(new THREE.ConeGeometry((0.8 - i * 0.2) * s, 1.1 * s, 9), c, 0.016), 0, (1.1 + i * 0.7) * s, 0)); return g; }
export function rock(o = {}) { const m = M(new THREE.DodecahedronGeometry(o.r || 0.4, 0), o.color ?? 0x8a8a9a, 0.014, { flatShading: true }); m.scale.y = 0.7; m.position.y = (o.r || 0.4) * 0.4; const g = new THREE.Group(); g.add(m); return g; }
export function logs(o = {}) { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const l = cyl(0.07, 0.07, 0.7, 0x7a4a24, 8); l.rotation.set(Math.PI / 2, 0, 0); l.rotation.y = i * 0.8; l.rotation.z = Math.PI / 2; l.position.y = 0.07 + (i > 1 ? 0.1 : 0); g.add(l); } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.add(put(sph(0.11, 0x9a98a8, 8, 0.008), Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55)); } g.add(put(new THREE.PointLight(0xffa040, 6, 9, 1.6), 0, 0.8, 0.3)); g.userData.anchors = { fire: V(0, 0.12, 0) }; return g; }
export function cloud(o = {}) { const g = new THREE.Group(), s = o.s || 1, m = new THREE.MeshBasicMaterial({ color: o.color ?? 0xffffff }); for (const [x, y, r] of [[0, 0, 1], [-0.9, -0.15, 0.7], [0.9, -0.1, 0.75], [0.35, 0.4, 0.6]]) g.add(put(new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 8), m), x * s, y * s, 0)); g.scale.z = 0.3; g.userData.update = (t) => { g.position.x += 0; }; return g; }
// lâmina de espada grande (close): padrão soldado opcional
export function blade(o = {}) { const L = o.len || 2.4, g = new THREE.Group(); const t = tex(128, 1024, (c, w, h) => { c.fillStyle = '#d2d8e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#eef2fa'; c.fillRect(0, 0, w * 0.2, h); c.fillStyle = '#aab2c6'; c.fillRect(w * 0.82, 0, w * 0.18, h); if (o.pattern !== false) { c.strokeStyle = '#7f88a0'; c.lineWidth = 5; for (let y = 10; y < h; y += 34) { c.beginPath(); c.moveTo(w * 0.3, y); c.bezierCurveTo(w * 0.5, y - 26, w * 0.5, y + 26, w * 0.7, y); c.stroke(); } } });
  const s = new THREE.Shape(); s.moveTo(-0.09, 0); s.lineTo(-0.09, L - 0.3); s.lineTo(0, L); s.lineTo(0.09, L - 0.3); s.lineTo(0.09, 0); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 0.09) / 0.18, uv.getY(i) / L);
  g.add(M(geo, new THREE.MeshLambertMaterial({ map: t }), 0.012), put(box(0.5, 0.07, 0.07, 0xb08a3a), 0, -0.02, 0.01), put(cyl(0.035, 0.035, 0.34, 0x6a3a1e, 10), 0, -0.22, 0.01), put(sph(0.06, 0xb08a3a, 10), 0, -0.42, 0.01)); g.userData.anchors = { edge: V(0.09, L * 0.6, 0.02), tip: V(0, L, 0.02), mid: V(0, L * 0.5, 0.02) }; return g; }

// ---------- cenários ----------
const SKY = { day: [[0, '#3f7fe0'], [0.55, '#9fd0f8'], [1, '#e8f6ff']], dusk: [[0, '#5a4aa8'], [0.45, '#c878a8'], [0.75, '#ffb06a'], [1, '#ffe0a0']], night: [[0, '#0c1550'], [0.6, '#24349c'], [1, '#4a4ab0']], gold: [[0, '#e89a3a'], [0.5, '#ffd060'], [1, '#fff0b0']] };
const sunLight = (c, i, pos) => ({ key: c, keyI: i, pos });
function elevator(sp = {}) { const g = new THREE.Group(), W2 = 1.25, H = 3; g.add(floor(2.5, 2.5, new THREE.MeshLambertMaterial({ map: checker() })));
  const wp = wood('#8a3c1c', { panel: true, planks: 5 }); for (const [x, ry] of [[-W2, Math.PI / 2], [W2, -Math.PI / 2]]) g.add(put(plane(2.5, H, new THREE.MeshLambertMaterial({ map: wp })), x, H / 2, 0, 0, ry));
  g.add(put(plane(2.5, H, mat(0x3a1a10)), 0, H / 2, -W2)); // vão escuro atrás da grade
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) g.add(put(box(0.035, 2.6, 0.03, C.gold, 0.004), -1.1 + i * 0.2, 1.3, -W2 + 0.06 + (s > 0 ? 0.02 : 0), 0, 0, s * 0.3));
  g.add(put(box(2.5, 0.16, 0.1, C.gold), 0, 2.62, -W2 + 0.1), put(box(0.1, H, 0.1, C.gold), -1.2, H / 2, -W2 + 0.1), put(box(0.1, H, 0.1, C.gold), 1.2, H / 2, -W2 + 0.1), put(box(2.5, 0.1, 0.08, C.gold, 0.006), 0, 0.05, -W2 + 0.1));
  g.add(put(plane(2.5, 2.5, mat(0xefe2c4)), 0, H, 0, Math.PI / 2)); g.add(put(sph(0.3, 0xfff6d8, 20, 0.012, { emissive: 0xffe9b0, emissiveIntensity: 1 }), 0, H - 0.02, 0), put(cyl(0.36, 0.36, 0.05, C.gold, 24), 0, H - 0.02, 0));
  for (const s of [-1, 1]) g.add(put(box(0.05, 0.06, 2.3, C.gold, 0.006), s * (W2 - 0.04), 1.0, 0));
  g.add(put(new THREE.PointLight(0xffd890, 2.2, 9, 1.4), 0, 2.4, 0.4));
  return { g, bg: 0x2a140c, light: { amb: 0xffe6c8, ambI: 0.85, keyI: 0.45, pos: [1, 4, 5] }, update: (t, p) => { g.position.y = p.rumble ? Math.sin(t * 50) * 0.012 * p.rumble : 0; } }; }
function space() { const g = new THREE.Group(); const earth = put(new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.MeshBasicMaterial({ map: tex(512, 256, (c, w, h) => { c.fillStyle = '#3f8ae8'; c.fillRect(0, 0, w, h); reseed(4); for (let i = 0; i < 40; i++) { c.fillStyle = i % 3 ? 'rgba(255,255,255,0.8)' : '#4fb060'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 14 + rnd() * 36, 6 + rnd() * 12, 0, 0, 7); c.fill(); } }) })), 0, -46, -22); g.add(earth);
  g.add(put(new THREE.Mesh(new THREE.SphereGeometry(41.2, 48, 24), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35 })), 0, -46, -22));
  return { g, sky: sky([[0, '#050a2a'], [0.7, '#14246e'], [1, '#2a4ab0']], { stars: 320, starsTo: 1 }), update: (t) => { earth.rotation.y = t * 0.02; } }; }
function sunset() { const g = new THREE.Group(); g.add(ridge(160, 9, 0x8a4a1e, -60, 0, 5, 8, 0.4), ridge(160, 5, 0x5a2e12, -45, 0, 9, 11, 0.5)); g.add(floor(240, 240, mat(0xc87a30)));
  return { g, sky: sky(SKY.gold, { sun: [0.5, 0.56, 0.11] }), light: { amb: 0xffd8a0, ambI: 0.8, ...sunLight(0xffc070, 1.2, [0, 3, -8]) } }; }
function beach() { const g = new THREE.Group(); g.add(ridge(200, 16, 0x7a6ab0, -90, 0, 2, 7, 0.6), ridge(200, 9, 0x9a7ab8, -70, 0, 6, 9, 0.5));
  const wt = water('#2a4a9a', '#f0a070'); const w = floor(260, 120, new THREE.MeshBasicMaterial({ map: wt })); w.position.z = -62; g.add(w); g.add(floor(260, 60, new THREE.MeshLambertMaterial({ map: speck('#e8c890', 'rgba(255,240,200,0.5)') }), 0.01)); g.children[g.children.length - 1].position.z = 20;
  return { g, sky: sky(SKY.dusk, { sun: [0.62, 0.62, 0.07], clouds: 5, cloudColor: 'rgba(255,220,200,0.55)' }), light: { amb: 0xffd8c8, ambI: 1.0, ...sunLight(0xffc890, 1.3, [3, 4, -6]) }, update: (t) => { wt.offset.x = t * 0.01; } }; }
function bonfire() { const g = new THREE.Group(); g.add(ridge(200, 14, 0x1a2478, -80, 0, 3, 6, 0.4)); const v = put(M(new THREE.ConeGeometry(16, 13, 7), 0x2a3490, 0), 8, 6, -60); g.add(v, put(new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.8, 7), new THREE.MeshBasicMaterial({ color: 0xff8a20 })), 8, 12.4, -60));
  g.add(floor(240, 240, new THREE.MeshLambertMaterial({ map: speck('#5a3424', 'rgba(255,190,120,0.12)', { rep: [30, 30] }) })));
  return { g, sky: sky(SKY.night, { stars: 220, starsTo: 0.65 }), light: { amb: 0x6a7ad8, ambI: 0.75, key: 0xffa050, keyI: 1.5, pos: [0, 2, 3] } }; }
function lago(sp = {}) { const g = new THREE.Group(); g.add(ridge(220, 10, 0x8fb8e0, -100, 0, 4, 7, 0.4), ridge(220, 5, 0x5fa86a, -74, 0, 8, 12, 0.3));
  const wt = water(); const w = floor(260, 140, new THREE.MeshBasicMaterial({ map: wt })); w.position.z = -4; g.add(w);
  const far = floor(260, 12, mat(0x4fae52), 0.02); far.position.z = -68; g.add(far); reseed(21); for (let i = 0; i < 16; i++) { const t = (i % 3 ? tree : pine)({ s: 1.5 + rnd() * 0.9, color: i % 2 ? 0x3f9a4a : 0x55b05a }); t.position.set(-56 + i * 7.5 + rnd() * 3, 0, -66 - rnd() * 3); g.add(t); }
  if (sp.shore !== false) { const near = floor(260, 30, new THREE.MeshLambertMaterial({ map: speck('#58b858', 'rgba(255,255,200,0.25)', { rep: [40, 6] }) }), 0.02); near.position.z = (sp.shoreZ ?? 9) + 15; g.add(near); for (const [x, z, k] of [[-3.4, 0.6, 0], [3.8, 0.9, 1], [-5.2, 1.6, 1]]) { const o = (k ? rock : pine)({ s: 0.9, r: 0.45 }); o.position.set(x, 0, (sp.shoreZ ?? 9) + z); g.add(o); } }
  return { g, sky: sky(SKY.day, { clouds: 6, sun: [0.8, 0.14, 0.05] }), light: { amb: 0xf0f6ff, ambI: 1.05, ...sunLight(0xfff0d0, 1.3, [5, 9, 6]) }, update: (t) => { wt.offset.x = t * 0.012; wt.offset.y = Math.sin(t * 0.7) * 0.004; } }; }
function cabin(sp = {}) { const g = new THREE.Group(), wm = new THREE.MeshLambertMaterial({ map: wood(sp.wall || '#9a6238', { planks: 9, rep: [2, 1] }) }); g.add(floor(9, 8, new THREE.MeshLambertMaterial({ map: speck('#7a5236', 'rgba(255,220,170,0.12)', { rep: [6, 6] }) })));
  g.add(put(plane(9, 4.2, wm), 0, 2.1, -3), put(plane(8, 4.2, wm), -4.5, 2.1, 0, 0, Math.PI / 2), put(plane(8, 4.2, wm), 4.5, 2.1, 0, 0, -Math.PI / 2));
  for (const x of [-3, 0, 3]) g.add(put(box(0.22, 4.2, 0.22, 0x6a3e20), x, 2.1, -2.9)); g.add(put(box(9, 0.26, 0.26, 0x6a3e20), 0, 3.5, -2.85)); for (const s of [-1, 1]) g.add(put(box(5.4, 0.22, 0.22, 0x6a3e20), s * 2.2, 4.3, -2.8, 0, 0, -s * 0.5));
  g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshBasicMaterial({ map: sky(SKY.day, { clouds: 2 }) })), -1.5, 2.0, -2.98), put(box(1.5, 0.1, 0.1, 0x6a3e20), -1.5, 1.22, -2.92), put(box(1.5, 0.1, 0.1, 0x6a3e20), -1.5, 2.78, -2.92), put(box(0.1, 1.6, 0.1, 0x6a3e20), -2.22, 2.0, -2.92), put(box(0.1, 1.6, 0.1, 0x6a3e20), -0.78, 2.0, -2.92));
  return { g, bg: 0x3a2214, light: { amb: 0xffe2c0, ambI: 0.95, key: 0xffd8a0, keyI: 1.1, pos: [-2, 5, 5] } }; }
function city(sp = {}) { const g = new THREE.Group(), night = sp.time === 'night'; reseed(31); g.add(floor(200, 200, mat(night ? 0x2a2a44 : 0x8a8a9a)));
  for (let i = 0; i < 26; i++) { const w = 3 + rnd() * 4, h = 6 + rnd() * 22, b = box(w, h, w, [0x5a6ab0, 0x7a6ab8, 0x4a5a98, 0x8a7ac0][i % 4], 0.02); b.position.set(-48 + i * 4 + rnd() * 2, h / 2, -18 - rnd() * 26); g.add(b); const wn = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.9), new THREE.MeshBasicMaterial({ map: tex(64, 256, (c, ww, hh) => { c.fillStyle = 'rgba(0,0,0,0)'; for (let y = 6; y < hh - 8; y += 16) for (let x = 6; x < ww - 8; x += 15) { c.fillStyle = rnd() > (night ? 0.4 : 0.8) ? '#ffe98a' : (night ? '#2a3260' : '#cfe6ff'); c.fillRect(x, y, 9, 10); } }), transparent: true })); wn.position.set(b.position.x, h / 2, b.position.z + w / 2 + 0.03); g.add(wn); }
  return { g, sky: sky(night ? SKY.night : SKY.day, night ? { stars: 160, starsTo: 0.5 } : { clouds: 5 }), light: night ? { amb: 0x7a8ae0, ambI: 0.8, keyI: 0.6 } : {} }; }
// fundo de estúdio: degradê + chão da mesma família (para planos de dado/explicação com personagem)
function studio(sp = {}) { const g = new THREE.Group(), top = sp.top || '#ffe2a8', bot = sp.bottom || '#f0b070'; g.add(floor(120, 120, mat(sp.floor ?? 0xd8905a)));
  return { g, sky: vgrad([[0, top], [0.62, bot], [1, bot]]), light: { amb: 0xfff2e0, ambI: 1.1, keyI: 1.0, pos: [3, 8, 6] } }; }

// ---------- cabine de avião: corredor, fileiras de poltronas, janelas ovais, bagageiros ----------
function cabine() {
  const g = new THREE.Group(); const fl = plane(3.6, 30, mat(0x3a4a7a)); fl.rotation.x = -Math.PI / 2; fl.position.z = -10; g.add(fl);
  const aisle = plane(0.6, 30, mat(0xc84a3a)); aisle.rotation.x = -Math.PI / 2; aisle.position.set(0, 0.005, -10); g.add(aisle);
  for (const sx of [-1, 1]) { const w = plane(30, 3, mat(0xeae6dc)); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * 1.8, 1.5, -10); g.add(w);
    const bin = box(0.7, 0.45, 30, 0xf2efe8, 0.006); bin.position.set(sx * 1.45, 2.35, -10); g.add(bin);
    for (let i = 0; i < 10; i++) { const z = 1 - i * 1.6; const win = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })); win.scale.y = 1.4; win.rotation.y = -sx * Math.PI / 2; win.position.set(sx * 1.79, 1.5, z); g.add(win);
      for (const dx of [0.35, 0.85]) { const seat = new THREE.Group(); seat.add(put(box(0.45, 0.12, 0.45, 0x2a4fb8, 0.008), 0, 0.45, 0)); seat.add(put(box(0.45, 0.7, 0.12, 0x2a4fb8, 0.008), 0, 0.8, 0.22)); seat.add(put(box(0.3, 0.12, 0.13, 0xf2efe8, 0.006), 0, 1.15, 0.22)); seat.position.set(sx * dx, 0, z + 0.4); g.add(seat); } } }
  const ceil = plane(3.6, 30, mat(0xf6f4ee)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.7, -10); g.add(ceil);
  return { g, bg: 0xeae6dc };
}
// ---------- céu: degradê azul, nuvens e chão distante ----------
function ceu() {
  const g = new THREE.Group(); const sky = plane(200, 120, new THREE.MeshBasicMaterial({ map: vgrad([[0, '#1e4ab8'], [0.6, '#5a9ae8'], [1, '#cfe6fb']]) })); sky.position.set(0, 0, -60); g.add(sky);
  for (let i = 0; i < 14; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) c.add(put(sph(1.2 + rnd(), 0xffffff, 12, 0), k * 1.4 - 2, rnd() * 0.6, 0)); c.position.set(-40 + rnd() * 80, -8 + rnd() * 6, -20 - rnd() * 30); g.add(c); }
  return { g, bg: 0x5a9ae8, flat: false };
}
// ---------- avião de passageiros (visto de fora) ----------
export function aviao(o = {}) {
  const g = new THREE.Group(), W = 0xf4f4f8; const fus = cyl(0.55, 0.55, 7, W, 20); fus.rotation.z = Math.PI / 2; g.add(fus);
  const nose = sph(0.55, W, 20); nose.scale.set(1.4, 1, 1); nose.position.x = 3.5; g.add(nose); const tail = cyl(0.55, 0.15, 1.6, W, 20); tail.rotation.z = Math.PI / 2; tail.position.x = -4.3; g.add(tail);
  const fin = box(1.2, 1.4, 0.08, 0x2a4fb8); fin.position.set(-4.5, 0.9, 0); fin.rotation.z = 0.4; g.add(fin);
  for (const sz of [-1, 1]) { const w = box(1.4, 0.08, 4, W); w.position.set(0, -0.2, sz * 2.2); w.rotation.y = sz * 0.35; g.add(w); const e = cyl(0.25, 0.25, 0.9, 0x9aa0b0, 14); e.rotation.z = Math.PI / 2; e.position.set(0.4, -0.5, sz * 1.7); g.add(e); }
  for (let i = 0; i < 10; i++) g.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ color: 0x1c2a4a })), 2.4 - i * 0.5, 0.15, 0.56));
  const door = box(0.5, 0.8, 0.02, 0xd8dce8, 0.005); door.position.set(2.8, -0.05, 0.56); g.add(door);
  g.userData.anchors = { door: V(2.8, 0, 0.6), nose: V(3.9, 0, 0) }; return g;
}
// ---------- porta-tampão: folha cinza com janela, alavanca vermelha e moldura (vista de dentro) ----------
export function porta(o = {}) {
  const g = new THREE.Group(); g.add(put(box(1.1, 1.9, 0.12, 0xd8dce8), 0, 1.0, 0)); g.add(put(box(1.3, 2.1, 0.06, 0x9aa0b0), 0, 1.0, -0.08));
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })); win.scale.y = 1.3; win.position.set(0, 1.5, 0.07); g.add(win);
  const h = put(box(0.5, 0.08, 0.08, C.red), 0.15, 1.0, 0.1); g.add(h); g.add(put(box(0.7, 0.1, 0.02, 0xf0c030), 0, 0.55, 0.07));
  g.userData.anchors = { handle: V(0.15, 1.0, 0.12), center: V(0, 1.0, 0.1) }; return g;
}
// ---------- máscara de oxigênio amarela pendurada pelo tubo ----------
export function mascara(o = {}) { const g = new THREE.Group(); const tube = cyl(0.01, 0.01, 0.6, 0xf2efe8, 6, 0); tube.position.y = -0.3; g.add(tube); const m = cyl(0.08, 0.06, 0.08, 0xf0c030, 14); m.position.y = -0.64; g.add(m);
  g.userData.update = (t) => { g.rotation.z = Math.sin(t * 2.4 + (o.phase || 0)) * 0.18; }; return g; }
// ---------- seta grossa (diagrama de pressão) ----------
export function seta(o = {}) { const g = new THREE.Group(), c = o.color ?? 0xffd23c; g.add(put(box(0.7, 0.18, 0.08, c), -0.25, 0, 0)); const h = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 3), mat(c)); ink(h, 0.012); h.rotation.z = -Math.PI / 2; h.position.x = 0.3; g.add(h);
  g.userData.update = (t) => { g.position.x += 0; g.children.forEach((k) => {}); g.scale.x = 1 + Math.sin(t * 6) * 0.06; }; return g; }

// ---------- mina: túnel de carvão baixo, escoras de madeira, trilhos, lâmpadas ----------
function tunel(sp = {}) {
  const g = new THREE.Group(), L = 40, Wd = 3.2, H = 2.3, rockM = new THREE.MeshLambertMaterial({ map: speck('#2e2a30', 'rgba(120,110,120,0.35)', { rep: [8, 3] }) });
  g.add(put(plane(Wd, L, new THREE.MeshLambertMaterial({ map: speck('#3a3236', 'rgba(20,16,20,0.5)', { rep: [3, 20] }) })), 0, 0, -L / 2 + 4, -Math.PI / 2));
  for (const sx of [-1, 1]) g.add(put(plane(L, H, rockM), sx * Wd / 2, H / 2, -L / 2 + 4, 0, -sx * Math.PI / 2, 0));
  g.add(put(plane(Wd, L, rockM), 0, H, -L / 2 + 4, Math.PI / 2));
  for (const x of [-0.45, 0.45]) g.add(put(box(0.06, 0.05, L, 0x8f96aa, 0.004), x, 0.03, -L / 2 + 4));
  for (let z = 3; z > -L + 4; z -= 0.7) g.add(put(box(1.3, 0.04, 0.16, 0x5a3a22, 0), 0, 0.01, z));
  for (let i = 0; i < 12; i++) { const z = 2.5 - i * 3; for (const sx of [-1, 1]) g.add(put(box(0.18, H, 0.18, 0x8a5a2e, 0.008), sx * (Wd / 2 - 0.12), H / 2, z)); g.add(put(box(Wd, 0.18, 0.2, 0x8a5a2e, 0.008), 0, H - 0.09, z));
    if (sp.lamps !== false && i % 2 === 0) { g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a })), 0, H - 0.25, z)); g.add(put(new THREE.PointLight(0xffc870, sp.dim ? 2 : 5, 6, 1.8), 0, H - 0.4, z)); } }
  if (sp.dust) { reseed(12); for (let i = 0; i < 60; i++) g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.012 + rnd() * 0.02, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd8c8a8, transparent: true, opacity: 0.6 })), -1.4 + rnd() * 2.8, 0.2 + rnd() * 2, 2 - rnd() * 14)); }
  return { g, bg: 0x0c0a10, light: { amb: 0x9a8ab8, ambI: sp.dim ? 0.35 : 0.6, keyI: 0.35 } };
}
// ---------- mina vista de fora, de madrugada: morro, boca da mina e torre do poço ----------
function bocal(sp = {}) {
  const g = new THREE.Group(), night = sp.time !== 'day';
  g.add(put(plane(260, 140, new THREE.MeshBasicMaterial({ map: vgrad(night ? [[0, '#0e1236'], [0.65, '#2a2a6a'], [1, '#c86a4a']] : [[0, '#3a6ac8'], [1, '#cfe0f0']]) })), 0, 10, -90));
  g.add(ridge(220, 12, night ? 0x1a1a40 : 0x4a6a4a, -70, 0, 6, 8, 0.5), ridge(220, 7, night ? 0x12122e : 0x3a5a3a, -50, 0, 11, 10, 0.4));
  g.add(floor(200, 200, mat(night ? 0x2a2630 : 0x6a6050)));
  const hill = put(M(new THREE.SphereGeometry(9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), night ? 0x3a3448 : 0x6a7a4a, 0.02, { flatShading: true }), 0, -1.5, -11); hill.scale.set(1.4, 0.7, 1); g.add(hill);
  g.add(put(box(2.4, 2.3, 0.6, 0x5a3a22), 0, 1.15, -2.6), put(box(1.6, 1.8, 0.62, 0x0a0808, 0), 0, 0.9, -2.55));
  const t = new THREE.Group(); for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = box(0.14, 7, 0.14, 0x6a6f84, 0.008); l.position.set(x * 0.9, 3.5, z * 0.9); l.rotation.set(-z * 0.06, 0, x * 0.06); t.add(l); }
  for (const y of [2, 4, 6]) t.add(put(box(1.9 - y * 0.08, 0.1, 1.9 - y * 0.08, 0x6a6f84, 0.006), 0, y, 0));
  const wh = cyl(0.7, 0.7, 0.14, 0x8f96aa, 18); wh.rotation.x = Math.PI / 2; wh.position.y = 7.2; t.add(wh); t.position.set(4.5, 0, -5); g.add(t);
  g.add(put(box(3, 2, 2.4, 0x7a4a2e), -4.6, 1, -4), put(box(3.3, 0.2, 2.7, 0x3a2a3a), -4.6, 2.1, -4));
  for (const x of [-5.2, -4]) g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ color: night ? 0xffd070 : 0x9fd0ff })), x, 1.2, -2.79));
  g.add(put(new THREE.PointLight(0xffc870, 6, 10, 1.6), 0, 2.8, -1.4));
  return { g, bg: night ? 0x0e1236 : 0x9fc0e8, light: night ? { amb: 0x8a8ad8, ambI: 0.6, keyI: 0.5, key: 0xffb88a } : {} };
}
// ---------- vagonete de carvão sobre trilho ----------
export function vagonete(o = {}) { const g = new THREE.Group(); g.add(put(box(1.0, 0.5, 0.7, 0x5a5f74), 0, 0.42, 0)); for (const x of [-0.32, 0.32]) for (const z of [-0.36, 0.36]) { const w = cyl(0.12, 0.12, 0.06, 0x2a2634, 12); w.rotation.x = Math.PI / 2; w.position.set(x, 0.13, z); g.add(w); }
  reseed(5); for (let i = 0; i < 9; i++) g.add(put(M(new THREE.DodecahedronGeometry(0.13, 0), 0x1a1820, 0.008, { flatShading: true }), -0.35 + rnd() * 0.7, 0.72, -0.2 + rnd() * 0.4)); return g; }
// ---------- ventilador principal (hélice em caixa) com luz de alarme: opts.off = alarme apagado ----------
export function ventilador(o = {}) { const g = new THREE.Group(); g.add(put(box(2.2, 2.2, 0.5, 0x6a6f84), 0, 1.3, 0), put(cyl(0.95, 0.95, 0.52, 0x231a38, 24, 0), 0, 1.3, 0, Math.PI / 2));
  const rot = new THREE.Group(); rot.position.set(0, 1.3, 0.28); for (let i = 0; i < 4; i++) { const b = box(0.22, 0.85, 0.04, 0xc8ccd8, 0.006); b.position.y = 0.45; const a = new THREE.Group(); a.rotation.z = i * Math.PI / 2; a.add(b); rot.add(a); } rot.add(sph(0.16, 0x8f96aa, 12)); g.add(rot);
  const lampM = new THREE.MeshBasicMaterial({ color: o.off ? 0x4a2024 : 0xff3030 }); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 8), lampM); lamp.position.set(0.8, 2.65, 0.1); g.add(lamp, put(box(0.3, 0.1, 0.3, 0x2a2634), 0.8, 2.48, 0.1));
  g.userData.anchors = { lamp: V(0.8, 2.65, 0.2), center: V(0, 1.3, 0.3) };
  g.userData.update = (t) => { rot.rotation.z = -t * (o.spin ?? 4); if (!o.off) lampM.color.setHex(Math.sin(t * 9) > 0 ? 0xff3030 : 0x5a1a1a); }; return g; }
// ---------- parede de selagem da boca da mina (blocos) ----------
export function selo(o = {}) { const g = new THREE.Group(), n = o.rows ?? 6; for (let r = 0; r < n; r++) for (let c = 0; c < 4; c++) g.add(put(box(0.38, 0.28, 0.3, r % 2 ? 0x9a98a8 : 0x8a8898, 0.006), -0.6 + c * 0.4 + (r % 2) * 0.05, 0.15 + r * 0.29, 0)); return g; }
// ---------- placa de "pulmão negro": pulmões 2D estilizados ----------
export function pulmao(o = {}) { const g = new THREE.Group(); for (const sx of [-1, 1]) { const l = sph(0.42, o.color ?? 0x3a3236, 16, 0.014); l.scale.set(0.7, 1.15, 0.4); l.position.set(sx * 0.36, 0, 0); g.add(l); } g.add(put(cyl(0.06, 0.06, 0.5, 0xd8a8a8, 10), 0, 0.6, 0)); return g; }

// ---------- laboratório antigo: paredes de azulejo, janela, bancada comprida com prateleira de frascos ----------
function lab(sp = {}) {
  const g = new THREE.Group(); g.add(floor(14, 10, new THREE.MeshLambertMaterial({ map: checker('#c8b89a', '#a89878') })));
  const wall = put(plane(14, 5, new THREE.MeshLambertMaterial({ map: brick('#e8e2d0', '#cfc6b0') })), 0, 2.5, -2.6); g.add(wall);
  g.add(put(plane(1.8, 1.4, new THREE.MeshBasicMaterial({ color: 0xbfe0f6 })), 2.6, 2.4, -2.58), put(box(1.9, 0.08, 0.1, 0x7a4a24, 0.006), 2.6, 1.68, -2.55), put(box(0.06, 1.4, 0.04, 0x7a4a24, 0), 2.6, 2.4, -2.56), put(box(1.8, 0.06, 0.04, 0x7a4a24, 0), 2.6, 2.4, -2.56));
  g.add(put(box(4.2, 0.1, 1.0, 0x6a4a2e), -0.6, 0.95, -1.9), put(box(4.0, 0.9, 0.9, 0x8a5a34), -0.6, 0.45, -1.9), put(box(3.6, 0.06, 0.3, 0x7a4a24), -1.0, 2.0, -2.45));
  const cols = [0x6aa8d8, 0xd86a6a, 0x8ad86a, 0xe8c050];
  for (let i = 0; i < 7; i++) { const f = cyl(0.07, 0.1, 0.28, cols[i % 4], 10, 0.006, { transparent: true, opacity: 0.85 }); f.position.set(-2.6 + i * 0.5, 2.17, -2.45); g.add(f); }
  if (sp.mess !== false) { reseed(8); for (let i = 0; i < 9; i++) g.add(put(placa({ mold: false, small: true }), -2.3 + rnd() * 3.2, 1.01 + (i % 3) * 0.03, -1.7 - rnd() * 0.35)); g.add(put(box(0.4, 0.04, 0.3, 0xf2efe8, 0.004), 0.9, 1.02, -1.6, 0, 0.3, 0)); }
  return { g, bg: 0xe8e2d0, light: { amb: 0xfff2dc, ambI: 1.0, keyI: 1.0 } };
}
// ---------- placa de Petri: ágar, colônias de bactérias, mofo verde e o halo vazio ao redor ----------
export function placa(o = {}) {
  const g = new THREE.Group(), r = o.small ? 0.09 : (o.r || 0.5);
  const agarT = tex(512, 512, (c, w, h) => { c.fillStyle = '#e8d48a'; c.fillRect(0, 0, w, h); reseed(o.seed || 21); const cx = w * 0.42, cy = h * 0.45, hr = o.halo ? w * 0.24 : 0;
    for (let i = 0; i < (o.small ? 120 : 900); i++) { const x = rnd() * w, y = rnd() * h; if (Math.hypot(x - w / 2, y - h / 2) > w * 0.47) continue; if (hr && Math.hypot(x - cx, y - cy) < hr) continue; c.fillStyle = i % 4 ? '#fbf6e6' : '#c8b060'; c.beginPath(); c.arc(x, y, 2 + rnd() * 3, 0, 7); c.fill(); }
    if (o.mold !== false && !o.small) { for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = rnd() * w * 0.09; c.fillStyle = i % 3 ? '#5a9a4a' : '#2f6a3a'; c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 14 + rnd() * 16, 0, 7); c.fill(); } c.fillStyle = '#f2f6e8'; c.beginPath(); c.arc(cx, cy, 10, 0, 7); c.fill(); }
    if (o.halo) { c.strokeStyle = 'rgba(255,255,255,0.0)'; } });
  g.add(put(cyl(r, r, 0.03, new THREE.MeshLambertMaterial({ map: agarT }), 32, 0.004), 0, 0.02, 0));
  g.add(put(cyl(r * 1.04, r * 1.04, 0.05, 0xdff0f6, 32, o.small ? 0.004 : 0.01, { transparent: true, opacity: 0.35 }), 0, 0.03, 0));
  const mx = (0.42 - 0.5) * 2 * r, mz = (0.45 - 0.5) * 2 * r;
  g.userData.anchors = { mold: V(mx, 0.06, mz), halo: V(mx + r * 0.48, 0.06, mz), edge: V(r, 0.06, 0) }; return g;
}
// ---------- frasco Erlenmeyer com líquido ----------
export function frasco(o = {}) { const g = new THREE.Group(), c = o.color ?? 0xe8c050; g.add(put(cyl(0.05, 0.18, 0.3, 0xdff0f6, 16, 0.008, { transparent: true, opacity: 0.45 }), 0, 0.15, 0), put(cyl(0.05, 0.05, 0.14, 0xdff0f6, 12, 0.006, { transparent: true, opacity: 0.45 }), 0, 0.37, 0)); if (o.empty !== true) g.add(put(cyl(0.1, 0.17, 0.13, c, 16, 0), 0, 0.075, 0)); return g; }
// ---------- melão mofado ----------
export function melao(o = {}) { const g = new THREE.Group(); const m = sph(0.28, 0xd8b060, 18); m.scale.y = 0.85; m.position.y = 0.24; g.add(m); reseed(3); for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, b = rnd() * 1.2; g.add(put(sph(0.05 + rnd() * 0.04, i % 2 ? 0x5a9a4a : 0x3f7a3a, 8, 0), Math.cos(a) * Math.sin(b) * 0.27, 0.24 + Math.cos(b) * 0.23, Math.sin(a) * Math.sin(b) * 0.27)); } return g; }
// ---------- tanque de fermentação industrial ----------
export function tanque(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.7, 0.7, 2.6, 0xb8bccc, 22), 0, 1.5, 0), put(sph(0.7, 0xb8bccc, 22), 0, 2.8, 0), put(cyl(0.08, 0.08, 0.8, 0x6a6f84, 8), 0.4, 3.4, 0)); for (const y of [0.6, 1.5, 2.4]) g.add(put(cyl(0.72, 0.72, 0.06, 0x6a6f84, 22, 0.004), 0, y, 0)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(put(box(0.08, 0.4, 0.08, 0x4a4f64), sx * 0.5, 0.2, sz * 0.5)); return g; }
// ---------- medalha (Nobel) ----------
export function medalha(o = {}) { const g = new THREE.Group(); const d = cyl(0.3, 0.3, 0.05, 0xe0b048, 28, 0.01); d.rotation.x = Math.PI / 2; g.add(d); const b = cyl(0.2, 0.2, 0.06, 0xf0d070, 24, 0); b.rotation.x = Math.PI / 2; b.position.z = 0.01; g.add(b); g.add(put(box(0.14, 0.5, 0.01, 0x2a4fb8, 0.004), 0, 0.5, 0)); g.userData.update = (t) => { g.rotation.y = Math.sin(t * 1.4) * 0.35; }; return g; }
// ---------- lixeira de lata ----------
export function lixeira(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.25, 0.21, 0.6, 0x8f96aa, 18), 0, 0.3, 0), put(cyl(0.27, 0.27, 0.04, 0x6a6f84, 18, 0.006), 0, 0.6, 0)); g.userData.anchors = { top: V(0, 0.65, 0) }; return g; }

// ---------- asas de penas (plano XY, de frente para a câmera quando presas ao ator): opts.span em m, opts.flap batidas/s ----------
export function asas(o = {}) {
  const g = new THREE.Group(), span = o.span || 2.4, c = o.color ?? 0xf6f2ea, hz = o.flap ?? 1.6;
  const wing = (sx) => { const w = new THREE.Group(), L = span / 2; const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(L * 0.5, L * 0.32, L, L * 0.18);
    for (let i = 0; i < 5; i++) { const x = L - i * L * 0.2; sh.lineTo(x - L * 0.06, -L * 0.1 - (4 - i) * L * 0.02); sh.lineTo(x - L * 0.2, L * 0.02 - i * L * 0.01); } sh.lineTo(0, -L * 0.08); sh.lineTo(0, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat(c, { side: THREE.DoubleSide })); ink(m, 0.02); w.add(m); w.scale.x = sx; return w; };
  const L = wing(-1), R = wing(1); g.add(L, R);
  g.userData.update = (t) => { const a = Math.sin(t * hz * 6.283) * (o.amp ?? 0.35); L.rotation.z = -a; R.rotation.z = a; }; return g; }
// ---------- poste brasileiro: fios embolados, gato, caixas e um tênis pendurado ----------
export function poste(o = {}) {
  const g = new THREE.Group(); g.add(put(box(0.22, 7, 0.22, 0x9a98a8), 0, 3.5, 0), put(box(2.0, 0.14, 0.14, 0x9a98a8), 0, 6.4, 0), put(box(0.5, 0.6, 0.3, 0x5a5f74), 0.2, 5.2, 0.18));
  reseed(o.seed || 9); const cols = [0x1a1a22, 0x2a2a34, 0x3a3a46, 0x231a38];
  for (let i = 0; i < (o.n || 26); i++) { const y0 = 5.6 + rnd() * 0.9, y1 = 5.4 + rnd() * 1.1, sag = 0.4 + rnd() * 1.4, z = -0.2 + rnd() * 0.4;
    const curve = new THREE.QuadraticBezierCurve3(V(-7, y0, z), V(rnd() * 2 - 1, Math.min(y0, y1) - sag, z + rnd() * 0.4 - 0.2), V(7, y1, z));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 4), mat(cols[i % 4]))); }
  for (let i = 0; i < 7; i++) { const a = rnd() * 6.283, r = 0.25 + rnd() * 0.25; g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 4, 18), mat(0x1a1a22))).position.set(0.3 + Math.cos(a) * 0.15, 5.6 + Math.sin(a) * 0.2, 0.15); }
  const tn = new THREE.Group(); tn.add(put(box(0.28, 0.12, 0.12, 0xe8e8f0, 0.008), 0, 0, 0), put(box(0.3, 0.04, 0.13, 0xd6252e, 0.006), 0, -0.07, 0)); const lace = cyl(0.008, 0.008, 0.5, 0xf2efe8, 4, 0); lace.position.y = 0.3; tn.add(lace); tn.position.set(1.6, 4.9, 0.1); g.add(tn);
  g.userData.anchors = { tenis: V(1.6, 4.9, 0.1), fios: V(-1.5, 5.6, 0.1) }; g.userData.update = (t) => { tn.rotation.z = Math.sin(t * 1.3) * 0.15; }; return g; }
// ---------- pipa (losango com rabiola e linha) ----------
export function pipa(o = {}) {
  const g = new THREE.Group(), c1 = o.color ?? 0xd6252e, c2 = o.color2 ?? 0xffd23c; const sh = new THREE.Shape(); sh.moveTo(0, 0.45); sh.lineTo(0.32, 0.05); sh.lineTo(0, -0.45); sh.lineTo(-0.32, 0.05); sh.lineTo(0, 0.45);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat(c1, { side: THREE.DoubleSide })); ink(m, 0.02); g.add(m);
  const h = new THREE.Mesh(new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); q.moveTo(0, 0.45); q.lineTo(0.32, 0.05); q.lineTo(-0.32, 0.05); q.lineTo(0, 0.45); return q; })()), mat(c2, { side: THREE.DoubleSide })); h.position.z = 0.005; g.add(h);
  const tail = new THREE.Group(); for (let i = 0; i < 6; i++) tail.add(put(box(0.1, 0.05, 0.01, i % 2 ? c2 : c1, 0.004), Math.sin(i) * 0.05, -0.55 - i * 0.16, 0)); g.add(tail);
  const line = cyl(0.004, 0.004, 6, o.cerol ? 0xd8dce8 : 0xf2efe8, 4, 0); line.position.set(0.9, -2.9, 0); line.rotation.z = 0.32; g.add(line);
  g.userData.anchors = { linha: V(0.5, -1.5, 0) }; g.userData.update = (t) => { g.rotation.z = Math.sin(t * 1.7 + (o.phase || 0)) * 0.18; tail.rotation.z = Math.sin(t * 3 + (o.phase || 0)) * 0.2; }; return g; }
// ---------- pombo (anda balançando a cabeça) ----------
export function pombo(o = {}) {
  const g = new THREE.Group(), c = o.color ?? 0x8a8c9e, body = sph(0.22, c, 16); body.scale.set(1.25, 0.9, 0.8); body.position.y = 0.3; g.add(body);
  g.add(put(sph(0.08, 0x5a7a8a, 10, 0.006), 0.15, 0.36, 0.1));
  const head = new THREE.Group(); head.add(sph(0.11, 0x6a6c80, 14)); const beak = M(new THREE.ConeGeometry(0.03, 0.09, 6), 0x3a3434, 0.004); beak.rotation.z = -Math.PI / 2; beak.position.x = 0.13; head.add(beak);
  head.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a20 })), 0.06, 0.03, 0.08), put(new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })), 0.072, 0.032, 0.1));
  head.position.set(0.25, 0.52, 0); g.add(head);
  const tail = box(0.22, 0.04, 0.16, 0x4a4c5e, 0.006); tail.position.set(-0.3, 0.28, 0); tail.rotation.z = 0.3; g.add(tail);
  const legs = []; for (const z of [-0.06, 0.06]) { const l = cyl(0.012, 0.012, 0.16, 0xd86a5a, 5, 0.003); l.position.set(0, 0.08, z); g.add(l); legs.push(l); }
  g.userData.anchors = { head: V(0.25, 0.65, 0) };
  g.userData.update = (t) => { const k = o.walk === false ? 0 : 1; head.position.x = 0.25 + Math.max(0, Math.sin(t * 9)) * 0.06 * k; legs[0].rotation.z = Math.sin(t * 9) * 0.4 * k; legs[1].rotation.z = -Math.sin(t * 9) * 0.4 * k; }; return g; }
// ---------- urubu (pousado, olhar de julgamento) ----------
export function urubu(o = {}) {
  const g = new THREE.Group(), b = sph(0.28, 0x1a1a22, 14); b.scale.set(0.9, 1.25, 0.8); b.position.y = 0.36; g.add(b);
  const head = sph(0.1, 0x6a5a5a, 12); head.position.set(0.05, 0.78, 0.05); g.add(head); const beak = M(new THREE.ConeGeometry(0.025, 0.08, 6), 0xe8e0c8, 0.004); beak.rotation.z = -Math.PI / 2; beak.position.set(0.17, 0.76, 0.05); g.add(beak);
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: 0xffffff })), 0.08, 0.81, 0.15));
  g.userData.anchors = { head: V(0.05, 0.9, 0.05) }; g.userData.update = (t) => { head.rotation.y = Math.sin(t * 0.7 + (o.phase || 0)) * 0.3; }; return g; }
// ---------- chuva (riscos caindo em volta) ----------
export function chuva(o = {}) {
  const g = new THREE.Group(), n = o.n || 160, W = o.w || 8, H = o.h || 6, m = new THREE.MeshBasicMaterial({ color: 0xbfd8f0, transparent: true, opacity: 0.7 }); reseed(4); const drops = [];
  for (let i = 0; i < n; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.012), m); d.userData.p = [rnd() * W - W / 2, rnd() * H, rnd() * 4 - 3, 0.6 + rnd() * 0.4]; g.add(d); drops.push(d); }
  g.userData.update = (t) => { for (const d of drops) { const [x, y, z, v] = d.userData.p; d.position.set(x, ((y - t * 9 * v) % H + H) % H, z); } }; return g; }
// ---------- mosquito ----------
export function mosquito(o = {}) { const g = new THREE.Group(); g.add(sph(0.03, 0x231a38, 8, 0)); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), new THREE.MeshBasicMaterial({ color: 0xdff0f6, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); w.position.set(s * 0.03, 0.03, 0); g.add(w); }
  g.userData.update = (t) => { g.children[1].rotation.x = g.children[2].rotation.x = Math.sin(t * 60) * 0.8; }; return g; }
// ---------- prédio simples (telhado para decolar) ----------
export function predio(o = {}) { const g = new THREE.Group(), h = o.h || 6, w = o.w || 3, c = o.color ?? 0xd8a878; g.add(put(box(w, h, w, c), 0, h / 2, 0), put(box(w + 0.2, 0.2, w + 0.2, 0x8a6a5a), 0, h + 0.1, 0), put(box(0.8, 0.9, 0.8, 0x6aa8d8), w * 0.25, h + 0.6, -w * 0.2));
  reseed(o.seed || 2); for (let r = 0; r < Math.floor(h / 1.2); r++) for (let k = 0; k < 2; k++) g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshBasicMaterial({ color: rnd() > 0.4 ? 0x9fd0ff : 0x3a4a6a })), -w * 0.25 + k * w * 0.5, 0.9 + r * 1.2, w / 2 + 0.01));
  g.userData.anchors = { topo: V(0, h + 0.2, 0) }; return g; }

// ---------- pá (cabo de madeira, lâmina de metal); opts.s escala; opts.glow = pá "indestrutível" dourada ----------
export function pa(o = {}) { const g = new THREE.Group(), s = o.s || 1; g.add(put(cyl(0.03 * s, 0.03 * s, 1.1 * s, 0x9a6234, 8), 0, 0.55 * s, 0), put(box(0.22 * s, 0.05 * s, 0.05 * s, 0x7a4a24, 0.006), 0, 1.1 * s, 0));
  const bl = M(new THREE.ConeGeometry(0.17 * s, 0.34 * s, 4), o.glow ? 0xf0c030 : 0x9aa0b0, 0.01); bl.rotation.set(Math.PI, Math.PI / 4, 0); bl.scale.z = 0.25; bl.position.y = -0.12 * s; g.add(bl);
  g.userData.anchors = { tip: V(0, -0.28 * s, 0) }; return g; }
// ---------- corte da Terra (de frente): crosta, manto, núcleo externo, núcleo interno; opts.hl = camada destacada; opts.hole = poço ----------
export function corte(o = {}) { const g = new THREE.Group(), R = o.r || 2.5, L = [['crosta', 1.0, 0x6a4a2e], ['manto', 0.97, 0xd8642a], ['externo', 0.55, 0xffa030], ['interno', 0.19, 0xfff0a0]];
  L.forEach(([id, k, c], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(R * k, 48), new THREE.MeshBasicMaterial({ color: o.hl && o.hl !== id ? new THREE.Color(c).multiplyScalar(0.45) : c })); m.position.z = i * 0.01; if (i === 0) ink(m, 0.02); g.add(m); });
  const land = new THREE.Mesh(new THREE.RingGeometry(R * 0.985, R * 1.02, 48, 1, Math.PI * 0.35, Math.PI * 0.3), new THREE.MeshBasicMaterial({ color: 0x3f9a4a })); land.position.z = 0.05; g.add(land);
  const land2 = new THREE.Mesh(new THREE.RingGeometry(R * 0.985, R * 1.02, 48, 1, Math.PI * 1.35, Math.PI * 0.25), new THREE.MeshBasicMaterial({ color: 0x3f9a4a })); land2.position.z = 0.05; g.add(land2);
  if (o.hole) { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.06, R * 2 * (o.hole === true ? 1 : o.hole)), new THREE.MeshBasicMaterial({ color: 0x111111 })); h.position.set(0, R - R * (o.hole === true ? 1 : o.hole), 0.06); g.add(h); }
  g.userData.anchors = { topo: V(0, R, 0.1), base: V(0, -R, 0.1), centro: V(0, 0, 0.1), crosta: V(R * 0.7, R * 0.72, 0.1), manto: V(R * 0.55, R * 0.4, 0.1), externo: V(R * 0.33, R * 0.2, 0.1), interno: V(0, 0, 0.1) }; return g; }
// ---------- torre de perfuração (Kola) ----------
export function torre(o = {}) { const g = new THREE.Group(), h = o.h || 7; for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = box(0.12, h, 0.12, 0xb0b4c0, 0.008); l.position.set(x * 0.9, h / 2, z * 0.9); l.rotation.set(-z * 0.08, 0, x * 0.08); g.add(l); }
  for (let y = 1; y < h; y += 1.4) g.add(put(box(1.9 - y * 0.16, 0.08, 1.9 - y * 0.16, 0xd6252e, 0.006), 0, y, 0)); g.add(put(box(3.4, 1.8, 2.4, 0x6a6f84), -2.6, 0.9, 0), put(box(3.6, 0.2, 2.6, 0x3a3f54), -2.6, 1.9, 0)); return g; }
// ---------- portal torii ----------
export function torii(o = {}) { const g = new THREE.Group(), c = 0xd6252e; for (const x of [-1.2, 1.2]) g.add(put(cyl(0.14, 0.16, 3.4, c, 12), x, 1.7, 0)); g.add(put(box(3.6, 0.22, 0.3, 0x231a38), 0, 3.5, 0), put(box(3.0, 0.18, 0.24, c), 0, 2.9, 0)); return g; }
// ---------- buraco no chão ----------
export function buraco(o = {}) { const g = new THREE.Group(), r = o.r || 0.8; const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: 0x1a1210 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; g.add(m); reseed(6); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.add(put(sph(0.12 + rnd() * 0.1, 0x7a5236, 8, 0.006), Math.cos(a) * r * 1.15, 0.04, Math.sin(a) * r * 1.15)); } return g; }
// ---------- cenários ----------
function quintal(sp = {}) { const g = new THREE.Group(); g.add(floor(120, 120, new THREE.MeshLambertMaterial({ map: speck('#4f9a44', 'rgba(255,255,255,0.12)', { rep: [30, 30] }) })));
  for (let i = -8; i <= 8; i++) g.add(put(box(0.5, 1.4, 0.08, 0xe8d8b0, 0.006), i * 0.55, 0.7, -4), put(box(9.4, 0.12, 0.06, 0xd8c8a0, 0), 0, 1.0, -3.97));
  g.add(put(box(5, 3.2, 3, 0xf0d8a8), -5.5, 1.6, -6), put(M(new THREE.ConeGeometry(3.8, 1.6, 4), 0xc8503a, 0.014), -5.5, 4.0, -6, 0, Math.PI / 4, 0));
  g.add(ridge(200, 8, 0x6aa86a, -60, 0, 4, 8, 0.4)); return { g, sky: sky(SKY.day, { clouds: 5 }) }; }
function tundra(sp = {}) { const g = new THREE.Group(); g.add(floor(160, 160, mat(0xe8eef6))); g.add(ridge(220, 9, 0x9aa8c0, -70, 0, 3, 7, 0.5), ridge(220, 5, 0xc8d2e0, -50, 0, 9, 10, 0.4)); reseed(3); for (let i = 0; i < 14; i++) g.add(put(pine({ s: 0.8 + rnd() * 0.5, color: 0x2f5a4a }), -20 + rnd() * 40, 0, -14 - rnd() * 16));
  return { g, sky: vgrad([[0, '#8a9ab8'], [1, '#dfe6f0']]), light: { amb: 0xdfe8ff, ambI: 1.0, keyI: 0.8 } }; }
function manto(sp = {}) { const g = new THREE.Group(); g.add(floor(80, 80, new THREE.MeshLambertMaterial({ map: speck('#a83a1a', 'rgba(255,190,80,0.35)', { rep: [16, 16] }) })));
  reseed(5); for (let i = 0; i < 26; i++) { const r = M(new THREE.DodecahedronGeometry(0.4 + rnd() * 0.9, 0), [0x8a2a1a, 0xb8441e, 0x6a1a12][i % 3], 0.014, { flatShading: true }); r.position.set(-12 + rnd() * 24, 0.3, -3 - rnd() * 14); g.add(r); }
  return { g, sky: vgrad([[0, '#3a0a08'], [0.6, '#a8301a'], [1, '#ff7a2a']]), light: { amb: 0xff9a6a, ambI: 0.9, keyI: 0.6, key: 0xffb070 } }; }
function nucleo(sp = {}) { const g = new THREE.Group(); g.add(floor(80, 80, new THREE.MeshBasicMaterial({ map: speck('#ff9a20', 'rgba(255,240,160,0.6)', { rep: [12, 12] }) })));
  return { g, sky: vgrad([[0, '#ff6a10'], [0.6, '#ffb030'], [1, '#fff0a0']]), light: { amb: 0xffd090, ambI: 1.2, keyI: 0.5 } }; }
function japao(sp = {}) { const g = new THREE.Group(); g.add(floor(120, 120, mat(0x7ab86a)));
  const fuji = put(M(new THREE.ConeGeometry(22, 14, 9), 0x6a7ab8, 0), 6, 7, -70); g.add(fuji, put(M(new THREE.ConeGeometry(7.2, 4.6, 9), 0xf6f8ff, 0), 6, 11.7, -70));
  reseed(8); for (let i = 0; i < 10; i++) g.add(put(tree({ s: 0.6 + rnd() * 0.4, color: 0xf0a0c0 }), -14 + rnd() * 28, 0, -8 - rnd() * 14)); return { g, sky: sky(SKY.day, { clouds: 4 }) }; }

// ---------- cama de solteiro ----------
export function cama(o = {}) { const g = new THREE.Group(); g.add(put(box(1.3, 0.35, 2.3, 0x9a6234), 0, 0.3, 0), put(box(1.25, 0.25, 2.2, 0xf2efe8), 0, 0.6, 0), put(box(1.27, 0.12, 1.4, o.color ?? 0x3f7fd9, 0.008), 0, 0.76, 0.35), put(box(0.9, 0.18, 0.45, 0xffffff, 0.008), 0, 0.82, -0.8), put(box(1.3, 1.0, 0.12, 0x9a6234), 0, 0.6, -1.15));
  g.userData.anchors = { travesseiro: V(0, 0.9, -0.8) }; return g; }
// ---------- sabonete molhado (com bolhas) ----------
export function sabonete(o = {}) { const g = new THREE.Group(); const b = box(0.36, 0.14, 0.22, o.color ?? 0xf0a0c0, 0.008); b.position.y = 0.07; g.add(b); for (let i = 0; i < 4; i++) g.add(put(sph(0.04 + i * 0.01, 0xdff4ff, 8, 0.004), -0.12 + i * 0.08, 0.17 + (i % 2) * 0.04, 0.05)); return g; }
// ---------- novelo de linha ----------
export function novelo(o = {}) { const g = new THREE.Group(), c = o.color ?? 0x3f7fd9; g.add(put(sph(0.32, c, 16), 0, 0.3, 0)); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.012, 4, 24), mat(0x2a5ab8)); t.rotation.set(i * 0.6, i * 0.9, 0); t.position.y = 0.3; g.add(t); } const fio = cyl(0.012, 0.012, 1.2, c, 6, 0); fio.rotation.z = Math.PI / 2; fio.position.set(0.85, 0.02, 0.1); g.add(fio); return g; }
// ---------- prego ----------
export function prego(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.12, 0.12, 0.04, 0x9aa0b0, 12, 0.004), 0, 0.02, 0), put(cyl(0.035, 0.035, 0.8, 0x9aa0b0, 8, 0.004), 0, -0.4, 0)); const pt = M(new THREE.ConeGeometry(0.035, 0.12, 8), 0x9aa0b0, 0.004); pt.rotation.x = Math.PI; pt.position.y = -0.86; g.add(pt); return g; }
// ---------- carro compacto com rodas girando (opts.spin) ----------
export function carro(o = {}) { const g = new THREE.Group(), c = o.color ?? 0xd6252e; g.add(put(box(2.4, 0.6, 1.2, c), 0, 0.55, 0), put(box(1.3, 0.5, 1.1, c), -0.15, 1.1, 0), put(box(1.2, 0.38, 1.12, 0x9fd0ff, 0.006), -0.15, 1.12, 0));
  const ws = []; for (const x of [-0.8, 0.8]) for (const z of [-0.62, 0.62]) { const wh = new THREE.Group(); const t = cyl(0.3, 0.3, 0.18, 0x231a38, 14); t.rotation.x = Math.PI / 2; wh.add(t, put(box(0.4, 0.06, 0.2, 0x8f96aa, 0), 0, 0, 0)); wh.position.set(x, 0.3, z); g.add(wh); ws.push(wh); }
  g.userData.update = (t) => { ws.forEach((w) => { w.rotation.z = -t * (o.spin ?? 0); }); }; return g; }
// ---------- garfo ----------
export function garfo(o = {}) { const g = new THREE.Group(), c = 0xc8ccd8; g.add(put(box(0.08, 0.9, 0.03, c, 0.004), 0, 0, 0), put(box(0.24, 0.08, 0.03, c, 0.004), 0, 0.47, 0)); for (const x of [-0.1, -0.033, 0.033, 0.1]) g.add(put(box(0.03, 0.26, 0.03, c, 0.003), x, 0.64, 0)); return g; }
// ---------- lápis ----------
export function lapis(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.06, 0.06, 1.2, 0xf2c14e, 6, 0.006), 0, 0, 0), put(cyl(0.062, 0.062, 0.12, 0xf0a0b0, 6, 0.004), 0, 0.64, 0)); const tip = M(new THREE.ConeGeometry(0.06, 0.2, 6), 0xe8c8a0, 0.004); tip.rotation.x = Math.PI; tip.position.y = -0.7; g.add(tip, put(sph(0.02, 0x231a38, 6, 0), 0, -0.79, 0)); return g; }
// ---------- tênis ----------
export function sapato(o = {}) { const g = new THREE.Group(), c = o.color ?? 0xd6252e; g.add(put(box(0.36, 0.1, 0.8, 0xf2efe8, 0.008), 0, 0.05, 0), put(box(0.34, 0.3, 0.55, c, 0.008), 0, 0.25, 0.1), put(box(0.32, 0.22, 0.32, c, 0.008), 0, 0.18, -0.25)); for (let i = 0; i < 3; i++) g.add(put(box(0.3, 0.02, 0.03, 0xffffff, 0), 0, 0.36 + i * 0.0, -0.05 + i * 0.12)); return g; }
// ---------- celular ----------
export function celular(o = {}) { const g = new THREE.Group(); g.add(put(box(0.36, 0.7, 0.05, 0x231a38, 0.006), 0, 0, 0)); g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.6), new THREE.MeshBasicMaterial({ color: 0x6ab8ff })), 0, 0, 0.03)); return g; }
// ---------- disco de hóquei ----------
export function disco(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.38, 0.38, 0.12, 0x1a1a22, 22, 0.008), 0, 0.06, 0)); return g; }
// ---------- prato ----------
export function prato(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.4, 0.3, 0.06, 0xffffff, 22, 0.006), 0, 0.03, 0)); if (o.food) g.add(put(sph(0.16, 0xd8a050, 10, 0.006), 0, 0.12, 0)); return g; }
export const REGISTRY = {
  props: { cama, sabonete, novelo, prego, carro, garfo, lapis, sapato, celular, disco, prato, pa, corte, torre, torii, buraco, asas, poste, pipa, pombo, urubu, chuva, mosquito, predio, placa, frasco, melao, tanque, medalha, lixeira, vagonete, ventilador, selo, pulmao, aviao, porta, mascara, seta, gauge, sign, tag, strip, crate, barrel, anvil, table, tree, pine, rock, logs, cloud, blade, box: (o) => box(...(o.size || [1, 1, 1]), o.color ?? 0xcccccc), sphere: (o) => sph(o.r || 0.3, o.color ?? 0xffffff), cylinder: (o) => cyl(o.r || 0.2, o.r2 ?? o.r ?? 0.2, o.h || 1, o.color ?? 0xcccccc) },
  scenes: { quintal, tundra, manto, nucleo, japao, lab, tunel, bocal, elevator, space, sunset, beach, bonfire, lago, cabin, city, studio, cabine, ceu,
    warm: (sp) => studio(sp), cool: (sp) => studio({ top: '#8a8ad8', bottom: '#5a5aa8', floor: 0x4a4a90, ...sp }),
    blueprint: () => { const g = new THREE.Group(); g.add(put(plane(40, 70, new THREE.MeshBasicMaterial({ map: blueprint() })), 0, 0, -1)); return { g, bg: 0x2456b8, flat: true }; },
    card: () => ({ g: new THREE.Group(), bg: 0x080616, flat: true }) },
};
