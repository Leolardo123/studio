// MODELAGEM do motor low-poly-v3 ("engenharia 8-bit": blocos chapados, noite azul-arroxeada, vermelho/laranja quentes).
// Contrato: REGISTRY.scenes[type](o) -> {g, bg, fog, update(t,p)}; REGISTRY.props[type](o) -> Group (userData.update(t,p) opcional).
// Modelo novo: função (o)->Group registrada em REGISTRY.props. Malhas importadas (GLB) ficam em assets/<nome>/model.glb e são pré-carregadas por preload().
import * as THREE from './lib/three.module.js';
export const PAL = { sea: 0x372e59, ground: 0x2c2a4a, groundL: 0x3b3960, hull: 0x3f2848, red: 0xff5b52, redDark: 0x8e2f33, orange: 0xffa030, cream: 0xe8d2c0,
  white: 0xe4e6ee, steel: 0x9aa0b0, steelDark: 0x4a5062, ink: 0x30283f, hot: 0xfcffd8, gas: 0x6fd8f0, olive: 0x7a7a5a, tank: 0x8a8f7a };
export const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
export const box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o));
export const cyl = (rt, rb, h, c, seg = 10, o) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c, o));
export const ball = (r, c, seg = 6) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(3, seg - 2)), mat(c));
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// ---------- GLB mínimo (POSITION, NORMAL, indices; sem texturas) ----------
const GLB = {};
async function loadGLB(name) {
  const buf = await (await fetch(`assets/${name}/model.glb`)).arrayBuffer(), dv = new DataView(buf);
  const jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 20 + jl + 8;
  const acc = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], off = bin + (v.byteOffset || 0) + (a.byteOffset || 0), n = a.count * ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]);
    return a.componentType === 5126 ? new Float32Array(buf.slice(off, off + n * 4)) : a.componentType === 5125 ? new Uint32Array(buf.slice(off, off + n * 4)) : new Uint16Array(buf.slice(off, off + n * 2)); };
  const geos = [];
  for (const m of json.meshes) for (const p of m.primitives) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(acc(p.attributes.POSITION), 3));
    if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', new THREE.BufferAttribute(acc(p.attributes.NORMAL), 3)); if (p.indices !== undefined) g.setIndex(new THREE.BufferAttribute(acc(p.indices), 1));
    if (p.attributes.NORMAL === undefined) g.computeVertexNormals(); geos.push(g); }
  GLB[name] = geos;
}
export async function preload() { await loadGLB('tiger'); }

// Tanque importado (Tiger I da biblioteca): malha única 1 u de comprimento, cano em +z, chão em y=0. opts: {len, color, recoil}
function tiger(o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), L = o.len ?? 6.3; g.add(body);
  for (const geo of GLB.tiger) body.add(new THREE.Mesh(geo, mat(o.color ?? PAL.tank)));
  body.scale.setScalar(L);
  g.userData.muzzle = [0, 0.28 * L, 0.5 * L];
  g.userData.update = (t, p = {}) => { const k = p.recoil ?? 0; body.position.z = -k * 0.25; body.rotation.x = -k * 0.03; body.position.y = Math.abs(Math.sin(t * 9)) * 0.02 * (p.moving ?? 0); };
  return g;
}
// Clarão do disparo + bola de fogo de cubos (ativa por p.flash 0..1)
function muzzle(o = {}) {
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: PAL.hot })); g.add(core);
  const cubes = []; for (let i = 0; i < 26; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: i % 3 ? PAL.orange : PAL.red })); g.add(c); cubes.push(c); }
  g.userData.update = (t, p = {}) => { const k = p.flash ?? 0; g.visible = k > 0; if (!g.visible) return; core.scale.setScalar(0.2 + k * 1.1);
    cubes.forEach((c, i) => { const a = hash(i) * 6.28, b = hash(i + 9) - .5, r = (1 - k) * 3.2 + 0.4; c.position.set(Math.cos(a) * r * .5, b * r * .6, Math.abs(Math.sin(a)) * r + .3); c.scale.setScalar(k * 1.4 + .2); }); };
  return g;
}
// Fumaça de cubos: sobe e cresce (p.puff 0..1 = intensidade)
function smoke(o = {}) {
  const g = new THREE.Group(), n = o.n ?? 30, cs = []; for (let i = 0; i < n; i++) { const z = o.size ?? 0.5, c = box(z, z, z, i % 2 ? 0x6a6a86 : 0x8a86a6); g.add(c); cs.push(c); }
  g.userData.update = (t, p = {}) => { const k = p.puff ?? 1; cs.forEach((c, i) => { const u = (t * (o.speed ?? .35) + i / n) % 1; c.visible = k > 0.01;
    c.position.set((hash(i) - .5) * 2 * u * (o.spread ?? 3) + (o.drift ?? 0) * u, u * (o.rise ?? 3), (hash(i + 3) - .5) * 2 * u * (o.spread ?? 3)); c.scale.setScalar((0.3 + u * (o.grow ?? 1.4)) * k); c.rotation.set(u * 3, i, 0); }); };
  return g;
}
// Poeira das lagartas: blocos baixos que ficam para trás
function dust(o = {}) { return smoke({ n: 24, rise: .8, spread: 1.4, speed: .8, size: .3, grow: 1.2, ...o }); }
// Alvo: casinha de blocos que explode quando p.boom > 0
function shack(o = {}) {
  const g = new THREE.Group(), parts = [];
  const add = (m, x, y, z) => { at(m, x, y, z); g.add(m); parts.push([m, m.position.clone(), hash(parts.length) * 6.28]); };
  add(box(3, 2.2, 3, PAL.cream), 0, 1.1, 0); add(box(3.4, .4, 3.4, PAL.red), 0, 2.4, 0); add(box(.8, 1.2, .1, PAL.ink), 0, .6, 1.52); add(box(.7, .6, .1, PAL.gas, { emissive: PAL.gas, emissiveIntensity: .4 }), .9, 1.3, 1.52);
  g.userData.update = (t, p = {}) => { const k = p.boom ?? 0; parts.forEach(([m, base, a], i) => { m.position.set(base.x + Math.cos(a) * k * 6, base.y + Math.max(0, Math.sin(k * 3.1) * 4 * (0.5 + hash(i))), base.z + Math.sin(a) * k * 6); m.rotation.set(k * 3 * hash(i + 1), k * 4, 0); }); };
  return g;
}
function campo(o = {}) {
  const g = new THREE.Group(), gr = box(400, .2, 400, PAL.ground); gr.position.y = -.1; g.add(gr);
  for (let i = 0; i < 160; i++) { const s = .3 + hash(i) * .9; g.add(at(box(s, .06, s, i % 2 ? PAL.groundL : 0x24223e), (hash(i + 1) - .5) * 80, .02, (hash(i + 2) - .5) * 80)); }
  for (let i = 0; i < 26; i++) { const a = hash(i + 7) * 6.28, r = 40 + hash(i + 8) * 40, h = 4 + hash(i + 9) * 8; g.add(at(cyl(0, 3 + hash(i) * 3, h, 0x2a2650, 4), Math.cos(a) * r, h / 2, Math.sin(a) * r)); }
  for (let i = 0; i < 8; i++) g.add(at(box(.3, .3, .3, PAL.hot, { emissive: PAL.hot, emissiveIntensity: 1 }), (hash(i + 30) - .5) * 60, 9 + hash(i) * 5, -30 - hash(i + 2) * 20));
  return { g, bg: 0x372e59, fog: 90, update: () => {} };
}
export const REGISTRY = { actors: {}, props: { tiger, muzzle, smoke, dust, shack, crate: () => box(.8, .8, .8, PAL.orange) }, scenes: { campo } };
