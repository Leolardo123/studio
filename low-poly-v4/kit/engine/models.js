// MODELAGEM do motor low-poly-v4 ("engenharia 8-bit" 2: cortes técnicos low-poly suaves, cores chapadas, contornos vermelhos nas carcaças, fluxos de partículas).
// Contrato: REGISTRY.scenes[type](o)->{g,bg,fog,update(t,p)}; REGISTRY.props[type](o)->Group (userData.update(t,p)); REGISTRY.actors.dummy.
// Eixos: motores de eixo longo ficam ao longo de +X (nariz em -X, bocal em +X); foguetes ficam em +Y; câmera vê o "corte aberto" pelo lado +Z.
import * as THREE from './lib/three.module.js';
import { skyTex, earthTex, moonTex, fieldTex, concreteTex, letterTex, logoTex } from './tex.js';
import { flow, flame, puffs } from './fx.js';
export const PAL = { white: 0xeef0f5, cream: 0xe6d8b8, steel: 0x7d8aa6, steelDark: 0x3c465e, wall: 0x56627e, red: 0xe0452c, redDark: 0x9a2e2a, orange: 0xf0962c, gold: 0xe2b04a, copper: 0xb8702e, blue: 0x3a7ad8, lblue: 0x8fd4ff, ink: 0x0a0f24, navy: 0x161c3c, yellow: 0xffd23c, grass: 0x5da23a, grass2: 0x4f9230, concrete: 0xb7b3ad, rail: 0x2a2f44, hot: 0xfff0a0, dusk: 0xf0a060 };
export const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
export const box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c && c.isMaterial ? c : mat(c, o));
export const cyl = (rt, rb, h, c, seg = 14, o) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c && c.isMaterial ? c : mat(c, o));
export const ball = (r, c, seg = 14, o) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2 | 0)), c && c.isMaterial ? c : mat(c, o));
const at = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const grp = (...cs) => { const g = new THREE.Group(); cs.forEach((c) => c && g.add(c)); return g; };
const hs = (i, s = 1) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// lathe: perfil [[r,x]...] ao longo do eixo X (x = posição axial). open = só meia casca (aberta p/ +Z), dbl = DoubleSide
export function lathe(prof, color, o = {}) {
  const pts = prof.map(([r, x]) => new THREE.Vector2(r, x)), seg = o.seg || 24;
  const geo = new THREE.LatheGeometry(pts, seg, o.open ? Math.PI / 2 : 0, o.open ? Math.PI : Math.PI * 2);
  const m = new THREE.Mesh(geo, mat(color, { side: THREE.DoubleSide, flatShading: o.flat ?? false, ...(o.mat || {}) })); m.rotation.z = -Math.PI / 2; return m;
}
// anel/linha de contorno (tubo fino) ao longo de um perfil de raio r(x): destaca a carcaça em vermelho, como no original
function outline(prof, color, th = 0.035, o = {}) {
  const g = new THREE.Group(); for (const sgn of [1, -1]) { const pts = prof.map(([r, x]) => V(x, sgn * r, 0)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), prof.length * 8, th, 5), basic(color))); } return g;
}
function blades(n, r0, r1, w, color, tilt = 0.5) {
  const g = new THREE.Group(), m = mat(color);
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, r1 - r0, w), m); b.position.y = (r0 + r1) / 2; b.rotation.y = tilt; const a = new THREE.Group(); a.add(b); a.rotation.x = i / n * Math.PI * 2; g.add(a); } return g;
}

// ---------- Turbofan em corte (eixo X, comprimento ≈ 12, raio máx 2,6). Cores: casca branca, interior azul-aço, contornos vermelhos, combustor laranja, eixos azul/amarelo ----------
export function jetEngine(o = {}) {
  const g = new THREE.Group(), L = 12, outer = [[1.7, -6], [2.3, -5.4], [2.55, -4.2], [2.45, -1], [2.2, 3], [1.6, 6]], core = [[0.85, -3.4], [1.0, -2.4], [0.95, 0.2], [1.35, 1.2], [1.35, 2.4], [0.8, 3.4], [0.45, 6.2]];
  g.add(lathe(outer, PAL.white, { open: true })); g.add(lathe(outer.map(([r, x]) => [r - 0.12, x]), PAL.wall, { open: true }));
  g.add(lathe(core, PAL.steel, { open: true })); g.add(outline(outer, PAL.red, 0.04)); g.add(outline(core, PAL.red, 0.04));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 16), mat(PAL.steel)); nose.rotation.z = Math.PI / 2; nose.position.x = -5.2; g.add(nose);
  const fan = blades(22, 0.7, 2.4, 0.5, 0xdfe6f2, 0.7); fan.position.x = -4.2; g.add(fan);
  const stages = []; for (let i = 0; i < 6; i++) { const r = 1.0 - i * 0.04, b = blades(26 - i, 0.45, r, 0.22, i % 2 ? 0x9aa6bd : 0xc9d2e2, 0.4); b.position.x = -2.9 + i * 0.5; g.add(b); stages.push(b); }
  const comb = lathe([[1.05, 0.6], [1.45, 1.1], [1.5, 1.8], [1.2, 2.5], [0.9, 2.9]], PAL.orange, { open: true, mat: { emissive: 0x7a3a08 } }); g.add(comb);
  const tur = []; for (let i = 0; i < 5; i++) { const b = blades(30, 0.45, 1.25 - i * 0.05, 0.2, i < 2 ? 0xf0962c : 0xb8702e, 0.3); b.position.x = 3.1 + i * 0.45; g.add(b); tur.push(b); }
  const sh1 = cyl(0.14, 0.14, 8.2, PAL.lblue, 8); sh1.rotation.z = Math.PI / 2; sh1.position.x = -0.2; const sh2 = cyl(0.26, 0.26, 4.4, PAL.yellow, 8); sh2.rotation.z = Math.PI / 2; sh2.position.x = 1.2; g.add(sh1, sh2);
  const hot = new THREE.Mesh(new THREE.ConeGeometry(0.4, 4.4, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })); hot.rotation.z = -Math.PI / 2; hot.position.x = 8.4; g.add(hot);
  // fluxos: ar frio pelo fan (azul), bypass por fora do núcleo (azul-claro → branco), núcleo (branco → laranja → laranja-vivo)
  const core1 = flow([V(-9, 0.2, 0.1), V(-5, 0.2, 0.1), V(-2, 0.1, 0.1), V(0.6, 0.1, 0.1), V(2.2, 0.1, 0.1), V(5, 0.1, 0.1), V(10, 0.1, 0.1)], { n: 520, speed: 4.5, spread: 0.9, size: 4, round: true, colors: [[0, 0x8fd4ff], [0.4, 0xffffff], [0.55, 0xffc060], [1, 0xff7a2a]], taper: (u) => (u < 0.2 ? 1.2 : u < 0.5 ? 0.9 - (u - 0.2) * 0.8 : u < 0.62 ? 0.9 : 0.8) });
  const byp = flow([V(-9, 1.9, 0.1), V(-5, 1.95, 0.1), V(0, 2.0, 0.1), V(5, 1.9, 0.1), V(11, 1.5, 0.1)], { n: 400, speed: 4.5, spread: 0.55, size: 4, round: true, colors: [[0, 0x8fd4ff], [1, 0xdce8ff]] });
  const byp2 = flow([V(-9, -1.9, 0.1), V(-5, -1.95, 0.1), V(0, -2.0, 0.1), V(5, -1.9, 0.1), V(11, -1.5, 0.1)], { n: 400, speed: 4.5, spread: 0.55, size: 4, round: true, colors: [[0, 0x8fd4ff], [1, 0xdce8ff]] });
  g.add(core1, byp, byp2);
  g.userData.update = (t, p = {}) => {
    const w = (p.rps ?? 1.5) * Math.PI * 2 * (p.slow ?? 1); fan.rotation.x = t * w * 0.7; stages.forEach((b, i) => (b.rotation.x = -t * w * (1 + i * 0.1))); tur.forEach((b, i) => (b.rotation.x = t * w * 1.4));
    hot.material.opacity = p.hot ?? 0.35; comb.material.emissiveIntensity = 0.8 + 0.4 * Math.sin(t * 24);
    [core1, byp, byp2].forEach((f) => f.userData.update(t, p));
  };
  return g;
}

// ---------- Avião (exterior): fuselagem de revolução, asa em caixa inclinada, cauda com logo, nacelle com ventoinha ----------
export function airliner(o = {}) {
  const g = new THREE.Group(), body = lathe([[0.2, -9], [1.1, -8], [1.5, -6], [1.55, 0], [1.5, 6], [1.0, 9], [0.3, 11]], PAL.white, { seg: 20 }); g.add(body);
  const wing = box(7, 0.18, 3.2, PAL.white); wing.position.set(0.5, -0.5, 4.2); wing.rotation.y = -0.45; g.add(wing);
  const fin = box(0.2, 3.4, 2.6, 0x1c2a6a); fin.position.set(8.4, 2.4, 0); fin.rotation.z = -0.5; g.add(fin); const logo = box(0.22, 0.8, 0.8, new THREE.MeshLambertMaterial({ map: logoTex() })); logo.position.set(8.4, 3.1, 0); g.add(logo);
  for (let i = 0; i < 28; i++) g.add(at(box(0.12, 0.2, 0.05, 0x20284a), -6 + i * 0.5, 0.5, 1.5)); // janelas
  g.add(at(box(14, 0.06, 0.05, 0x1c2a6a), 0, -0.1, 1.52));
  const eng = lathe([[0.6, 0], [0.75, 0.5], [0.75, 1.8], [0.55, 2.4]], PAL.white, { seg: 20 }); eng.position.set(-0.2, -1.0, 4.8); g.add(eng);
  const fan = blades(18, 0.12, 0.6, 0.18, 0x5a7090, 0.6); fan.position.set(0.05, -1.0, 4.8); g.add(fan); g.userData.fan = fan;
  g.userData.update = (t, p = {}) => { fan.rotation.x = t * 14 * (p.slow ?? 1); };
  return g;
}

// ---------- Foguete (eixo Y) com tanque branco, interstage preto, 9 bocais, aletas; chama opcional ----------
export function rocket(o = {}) {
  const g = new THREE.Group(), H = o.h || 12, r = o.r || 0.6, body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, H, 16), mat(PAL.white)); body.position.y = H / 2 + 0.6; g.add(body);
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.9, 16), mat(0x14141c)), 0, 1.05, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(r, 1.6, 16), mat(PAL.white)), 0, H + 1.4, 0));
  g.add(at(box(0.04, 3, r * 2.04, 0x14141c), 0, H * 0.6, 0));
  const eng = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i === 0 ? null : (i - 1) / 8 * 6.283, n = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.5, 8), mat(0x3a3f52)); n.position.set(a === null ? 0 : Math.cos(a) * r * 0.62, 0.3, a === null ? 0 : Math.sin(a) * r * 0.62); eng.add(n); } g.add(eng);
  for (let i = 0; i < 4; i++) { const f = box(0.06, 1.3, 0.8, 0x14141c); f.position.set(Math.cos(i * 1.571) * (r + 0.25), 0.9, Math.sin(i * 1.571) * (r + 0.25)); f.rotation.y = -i * 1.571; g.add(f); }
  const fl = flame(o.flameLen || 9, r * 0.9); fl.position.y = 0.2; g.add(fl);
  g.userData.update = (t, p = {}) => fl.userData.update(t, p);
  return g;
}
export function tower(o = {}) { // torre de lançamento em treliça laranja-vermelha com braços
  const g = new THREE.Group(), H = o.h || 16, m = mat(0xc8502a);
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) g.add(at(box(0.1, H, 0.1, m), x, H / 2, z));
  for (let y = 0.5; y < H; y += 1.2) { g.add(at(box(1.1, 0.07, 0.07, m), 0, y, 0.5)); g.add(at(box(1.1, 0.07, 0.07, m), 0, y, -0.5)); g.add(at(box(0.07, 0.07, 1.1, m), 0.5, y, 0)); g.add(at(box(0.07, 0.07, 1.1, m), -0.5, y, 0)); const d = box(0.05, 1.5, 0.05, m); d.position.set(0.5, y + 0.6, 0); d.rotation.z = 0.7; g.add(d); }
  g.add(at(box(2.2, 0.15, 0.3, 0xe8e0d0), -1.2, H * 0.55, 0)); return g;
}
export function pad(o = {}) { // plataforma com 4 pernas e difusor de chama
  const g = new THREE.Group(); g.add(at(box(3, 0.3, 3, 0x8a8f9e), 0, 2.6, 0)); for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) g.add(at(box(0.3, 2.6, 0.3, 0x6a7186), x, 1.3, z));
  g.add(at(box(6, 0.3, 6, 0x4a4f60), 0, 0.15, 0)); g.add(at(box(1.6, 0.05, 1.6, 0x2a2d3a), 0, 2.76, 0)); return g;
}
export function earth(o = {}) {
  const g = new THREE.Group(), r = o.r || 4; const e = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), new THREE.MeshLambertMaterial({ map: earthTex() })); g.add(e);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.04, 28, 18), new THREE.MeshBasicMaterial({ color: 0x6fb4ff, transparent: true, opacity: 0.28, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(atm);
  const lights = new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 120 }, (_, i) => { const a = hs(i) * 6.283, b = Math.acos(2 * hs(i, 2) - 1); return V(Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(r * 1.005); })), new THREE.PointsMaterial({ color: 0xffe9a0, size: 2, sizeAttenuation: false })); e.add(lights);
  g.userData.update = (t, p = {}) => { e.rotation.y = t * 0.05 * (p.spin ?? 1); }; return g;
}
export function moon(o = {}) { return new THREE.Mesh(new THREE.SphereGeometry(o.r || 1.2, 20, 12), new THREE.MeshLambertMaterial({ map: moonTex() })); }
export function dotted(o = {}) { // trajetória pontilhada (órbita/arco) com pontos brancos de 2 px
  const pts = new THREE.CatmullRomCurve3(o.path || [V(0, 0, 0), V(5, 3, 0)]).getPoints(o.n || 90); return new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: o.color ?? 0xffffff, size: 2, sizeAttenuation: false }));
}
export function stars(o = {}) { const n = o.n || 300; return new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({ length: n }, (_, i) => V((hs(i) - 0.5) * 120, (hs(i, 2) - 0.5) * 120, -40 - hs(i, 3) * 40))), new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })); }

// ---------- Motor-foguete em corte (eixo Y, bocal para baixo): bomba, tubulações com fluxo (LOX azul, querosene amarelo), injetor, câmara, bocal de cobre com canais de resfriamento ----------
export function rocketEngine(o = {}) {
  const g = new THREE.Group(), Hn = 7, prof = [[1.1, 3.3], [1.15, 2.6], [0.6, 1.4], [0.45, 1.0], [0.8, 0], [1.3, -1.5], [1.75, -3.2]];
  const shell = lathe(prof, PAL.copper, { open: true, seg: 28 }); shell.rotation.set(0, 0, 0); g.add(shell); // eixo do bocal em Y (lathe sem rotação)
  const inner = lathe(prof.map(([r, y]) => [r - 0.1, y]), 0x7a4a24, { open: true, seg: 28 }); inner.rotation.set(0, 0, 0); g.add(inner);
  const edge = outline(prof, 0xf0962c, 0.05); edge.rotation.z = Math.PI / 2; g.add(edge);
  g.add(at(cyl(1.0, 1.0, 0.25, PAL.steel, 24), 0, 3.4, 0)); g.add(at(cyl(0.9, 1.1, 0.5, 0xdadfe9, 24), 0, 3.8, 0)); // injetor + domo
  const pump = grp(at(box(1.7, 0.9, 1.0, PAL.cream), 0, 0, 0), at(cyl(0.35, 0.35, 1.2, 0xc9a050, 12), 0, -0.9, 0)); pump.position.set(-2.1, 3.8, 0); g.add(pump);
  const gen = at(box(1.0, 0.7, 0.9, PAL.gold), 2.5, 4.4, 0); g.add(gen);
  const lox = flow([V(-0.6, 8.2, 0.2), V(-0.6, 6.4, 0.2), V(-0.6, 5.2, 0.2), V(-1.8, 4.6, 0.2), V(-2.1, 4.0, 0.2)], { n: 200, speed: 3, spread: 0.12, size: 4, round: true, colors: [[0, 0x6ac0ff], [1, 0xcfe9ff]] });
  const ker = flow([V(-2.0, 3.4, 0.2), V(-1.6, 3.0, 0.2), V(-1.5, 2.0, 0.2), V(-1.1, 0.2, 0.2), V(-0.8, -1.4, 0.2), V(-1.2, -3.0, 0.2)], { n: 180, speed: 3, spread: 0.08, size: 4, round: true, colors: [[0, 0xffd23c], [1, 0xffb030]] });
  const spray = flow([V(0, 3.2, 0), V(0, 1.4, 0), V(0, 0, 0), V(0, -1.6, 0), V(0, -3.8, 0)], { n: 700, speed: 5, spread: 1.2, size: 3, round: true, colors: [[0, 0xffffff], [0.35, 0xffe9b0], [0.5, 0xffb040], [1, 0xff6a1a]], taper: (u) => (u < 0.3 ? 0.9 : u < 0.5 ? 0.5 - (u - 0.3) * 0.5 : 0.5 + (u - 0.5) * 1.5) });
  g.add(lox, ker, spray);
  const fl = flame(5, 1.4); fl.position.set(0, -3.3, 0); g.add(fl);
  g.userData.update = (t, p = {}) => { [lox, ker, spray].forEach((f) => f.userData.update(t, p)); fl.userData.update(t, { thrust: p.flame ?? 0 }); };
  return g;
}

// ---------- Motor de carro em corte (4 cilindros em linha, eixo X): bloco bege, camisas, pistões, virabrequim, válvulas, velas; gás azul → laranja → clarão ----------

// ---------- carro (low-poly): carroceria vermelha com contorno, cabine de vidro, rodas, faróis; capô articulado (opts.hood em graus) ----------
export function car(o = {}) {
  const g = new THREE.Group(), body = box(4.4, 0.9, 2.0, o.color ?? PAL.red); body.position.y = 0.75; g.add(body);
  const cab = box(2.1, 0.8, 1.8, 0x8fd4ff); cab.position.set(-0.45, 1.55, 0); g.add(cab); g.add(at(box(2.2, 0.08, 1.9, PAL.redDark), -0.45, 2.0, 0));
  const hood = new THREE.Group(); hood.position.set(0.7, 1.2, 0); hood.add(at(box(1.6, 0.1, 1.9, o.color ?? PAL.red), 0.8, 0, 0)); hood.rotation.z = (o.hood ?? 0) * Math.PI / 180; g.add(hood);
  for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) { const w = cyl(0.45, 0.45, 0.32, PAL.ink, 12); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, z * 1.0); g.add(w); const hub = cyl(0.2, 0.2, 0.34, PAL.steel, 8); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.45, z * 1.0); g.add(hub); }
  for (const z of [-0.7, 0.7]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.4), new THREE.MeshBasicMaterial({ color: 0xfff0a0 })), 2.2, 0.85, z));
  return g;
}
export function carEngine(o = {}) {
  const g = new THREE.Group(), N = 4, sp = 1.5, ps = [], order = o.order || [1, 3, 4, 2];
  g.add(at(box(N * sp + 0.6, 3.2, 0.2, PAL.cream), 0, 1.6, -0.9)); g.add(at(box(N * sp + 0.6, 0.35, 1.9, 0xc9b890), 0, 3.3, 0)); g.add(at(box(N * sp + 0.6, 0.9, 1.9, 0x8a6a40), 0, -0.2, 0));
  const cam = cyl(0.12, 0.12, N * sp + 0.8, PAL.steelDark, 8); cam.rotation.z = Math.PI / 2; cam.position.y = 3.8; g.add(cam);
  const crank = cyl(0.14, 0.14, N * sp + 0.8, PAL.steel, 8); crank.rotation.z = Math.PI / 2; crank.position.y = 0.3; g.add(crank);
  for (let i = 0; i < N; i++) {
    const x = (i - 1.5) * sp, cg = new THREE.Group(); cg.position.x = x; g.add(cg);
    cg.add(at(box(0.15, 3.2, 1.9, PAL.cream), -0.6, 1.6, 0)); cg.add(at(box(0.15, 3.2, 1.9, PAL.cream), 0.6, 1.6, 0));
    const gas = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1, 1.0), new THREE.MeshBasicMaterial({ color: 0x9fe4ff, transparent: true, opacity: 0.6 })); cg.add(gas);
    const pis = grp(at(cyl(0.5, 0.5, 0.5, 0xd8dde8, 14), 0, 0, 0), at(cyl(0.505, 0.505, 0.04, 0x30384e, 14), 0, 0.15, 0), at(cyl(0.505, 0.505, 0.04, 0x30384e, 14), 0, 0.05, 0)); cg.add(pis);
    const rod = box(0.12, 1.6, 0.12, 0xaab2c4); cg.add(rod);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0 })); bulb.position.y = 2.85; cg.add(bulb);
    cg.add(at(cyl(0.07, 0.07, 0.7, 0xe0e6f2, 6), 0, 3.0, 0)); cg.add(at(cyl(0.05, 0.05, 0.8, PAL.steel, 6), -0.25, 3.25, 0.2)); cg.add(at(cyl(0.05, 0.05, 0.8, PAL.steel, 6), 0.25, 3.25, 0.2));
    const web = box(0.3, 0.05, 0.9, 0x6a748c); web.position.set(0, 0.3, 0); cg.add(web); const num = box(0.4, 0.3, 0.02, new THREE.MeshLambertMaterial({ map: letterTex(String(order.indexOf(i + 1) + 1), '#2a3250') })); num.position.set(0, 3.55, 1.0); cg.add(num);
    ps.push({ pis, rod, gas, bulb, web });
  }
  g.userData.update = (t, p = {}) => {
    const rps = (p.rps ?? 13) * (p.slow ?? 1);
    ps.forEach((c, i) => {
      const ph = (t * rps / 2 + order.indexOf(i + 1) / N * 1.0) % 1, cyc = ph * 4;      // 4 tempos: 0 admissão, 1 compressão, 2 explosão, 3 escape
      const st = Math.floor(cyc), f = cyc - st, y = st === 0 ? 2.8 - f * 1.9 + 0.0 : st === 1 ? 0.9 + f * 1.9 : st === 2 ? 2.8 - f * 1.9 : 0.9 + f * 1.9;
      c.pis.position.y = y; c.rod.position.y = (y + 0.3) / 2; c.rod.scale.y = Math.max(0.3, (y - 0.3) / 1.6); c.web.position.x = Math.sin(cyc * 3.14) * 0.15;
      const col = st === 0 ? 0x9fe4ff : st === 1 ? 0xffc060 : st === 2 ? 0xff5a2a : 0x8890a8;
      c.gas.material.color.setHex(col); c.gas.scale.y = Math.max(0.1, 3.0 - y - 0.15); c.gas.position.y = y + 0.3 + c.gas.scale.y / 2; c.gas.material.opacity = st === 3 ? 0.35 : 0.65;
      c.bulb.material.opacity = st === 2 && f < 0.18 ? 1 - f / 0.18 : st === 1 && f > 0.9 ? 0.6 : 0; c.bulb.scale.setScalar(1 + (st === 2 && f < 0.18 ? 1.2 : 0));
    });
    crank.rotation.x = t * rps * Math.PI;
  };
  return g;
}

// ---------- Maglev: trem (corpo branco com faixa azul e nariz de revolução), viaduto de concreto sobre pilares, bobinas N/S vermelhas/azuis, plataforma e campo listrado ----------
export function maglev(o = {}) {
  const g = new THREE.Group(), body = lathe([[0.1, -4.8], [0.6, -4.2], [1.0, -3.2], [1.15, -2.2], [1.2, -1.0], [1.2, 6]], PAL.white, { seg: 20 }); body.scale.set(1, 1, 0.9); body.position.y = 1.5; g.add(body); body.rotation.z = Math.PI / 2 * -1; body.rotation.y = 0;
  const stripe = box(9.6, 0.15, 2.45, 0x1c5aa8); stripe.position.set(0.8, 1.2, 0); g.add(stripe);
  for (let i = 0; i < 12; i++) g.add(at(box(0.3, 0.22, 0.05, 0x20284a), -2 + i * 0.7, 1.85, 1.1));
  g.add(at(box(5, 0.3, 2.6, 0x30384e), 0.5, 0.35, 0));
  return g;
}
export function guideway(o = {}) { // viaduto U com bobinas laterais (N vermelho / S azul alternados) e pilares
  const g = new THREE.Group(), L = o.len || 60, c = new THREE.MeshLambertMaterial({ map: concreteTex(), flatShading: true });
  g.add(at(box(L, 0.4, 4.4, c), L / 2, 0, 0)); g.add(at(box(L, 0.9, 0.35, c), L / 2, 0.6, 2.0)); g.add(at(box(L, 0.9, 0.35, c), L / 2, 0.6, -2.0));
  for (let i = 0; i < L / 1.0; i++) { const n = i % 2 === 0; g.add(at(box(0.8, 0.6, 0.12, n ? 0xe0452c : 0x3a7ad8), i * 1.0 + 0.5, 0.75, 1.78)); g.add(at(box(0.8, 0.6, 0.12, n ? 0x3a7ad8 : 0xe0452c), i * 1.0 + 0.5, 0.75, -1.78)); }
  if (o.pillars !== false) for (let x = 2; x < L; x += 7) g.add(at(box(1.2, 9, 1.8, c), x, -4.6, 0));
  return g;
}
export function magnetRow(o = {}) { // fileira ampliada de ímãs N/S (vista de cima), com letras
  const g = new THREE.Group(), n = o.n || 6; for (let i = 0; i < n; i++) { const north = (i + (o.phase || 0)) % 2 === 0; const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.8), [0, 1, 2, 3, 4, 5].map((k) => k === 2 ? new THREE.MeshLambertMaterial({ map: letterTex(north ? 'N' : 'S', north ? '#e0452c' : '#3a7ad8') }) : mat(north ? 0xe0452c : 0x3a7ad8))); m.position.set(0, 0, i * 1.9); g.add(m); }
  return g;
}

// ---------- Cenários ----------
const skyDome = (stops) => { const m = new THREE.Mesh(new THREE.SphereGeometry(120, 16, 12), new THREE.MeshBasicMaterial({ map: skyTex(stops), side: THREE.BackSide, fog: false, depthWrite: false })); return m; };
function groundPlane(color, w = 300, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), o.tex ? new THREE.MeshLambertMaterial({ map: o.tex }) : mat(color)); m.rotation.x = -Math.PI / 2; return m; }
export const REGISTRY = {
  actors: { dummy: () => ({ root: new THREE.Group(), pose: () => {} }) },
  props: { car, jetEngine, airliner, rocket, tower, pad, earth, moon, dotted, stars, rocketEngine, carEngine, maglev, guideway, magnetRow, puffs: (o) => puffs(o.n || 24, o.spread || 4, o.r || 1, o.color ?? 0xffffff), flame: (o) => flame(o.len || 4, o.r || 0.5, o) , flow: (o) => flow((o.path || [[0, 0, 0], [5, 0, 0]]).map((p) => V(...p)), o), box: (o) => box(...(o.size || [1, 1, 1]), o.color ?? PAL.steel) },
  scenes: {
    dusk: () => { const g = new THREE.Group(); g.add(skyDome([[0, '#6a4aa0'], [0.45, '#b88ac0'], [0.62, '#f0a868'], [0.7, '#f0c890'], [1, '#d9a070']])); g.add(at(groundPlane(0x6a6a78), 0, 0, 0)); const m = box(300, 0.02, 2, 0xe8e2d4); m.position.set(0, 0.02, 0); g.add(m); return { g, bg: 0xb88ac0, fog: 220 }; },
    day: (o = {}) => { const g = new THREE.Group(); g.add(skyDome([[0, '#4a8ce0'], [0.5, '#8cc0f0'], [0.7, '#cfe6f8'], [1, '#e8f2fa']])); const f = groundPlane(0, 400, { tex: fieldTex('#5da23a', '#4f9230') }); g.add(f); return { g, bg: 0xcfe6f8, fog: 260 }; },
    space: () => { const g = new THREE.Group(); g.add(stars({ n: 420 })); return { g, bg: 0x04050f, fog: 400 }; },
    void: (o = {}) => ({ g: new THREE.Group(), bg: o.bg ?? 0x070a1a, fog: 200 }),
    pad: () => { const g = new THREE.Group(); g.add(skyDome([[0, '#07081c'], [0.5, '#2a2252'], [0.66, '#8a4a6a'], [0.72, '#f08a4a'], [1, '#f0a868']])); g.add(groundPlane(0x3a3f50)); return { g, bg: 0x2a2252, fog: 220 }; },
  },
};
