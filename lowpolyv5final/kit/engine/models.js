// MODELAGEM do motor lowpolyv5final: veículos/aeronaves militares low-poly em sombreamento "cel" de 4 tons (MeshToon), cores chapadas, camuflagem em blobs lisos, cenário de diorama.
// Contrato: REGISTRY.scenes[type](o)->{g,bg,fog,update(t,p)}, REGISTRY.props[type](o)->Group (userData.update(t,p), userData.anchors{nome:Vector3 local}), REGISTRY.actors.dummy.
// Escala: 1 u = 1 m. Veículos andam/miram em +X (frente do tanque/nariz do avião em +X), topo = +Y. Câmera vê o lado +Z.
import * as THREE from './lib/three.module.js';
import { camoTex, terrainTex, nightTerrainTex, skyTex, stripeTex, flagTex, screenTex, roundelTex, discTex, rnd } from './tex.js';
export const PAL = { oliva: 0x4a5b3b, olivaDark: 0x2f4528, brown: 0x6b4e2e, black: 0x1c2418, steel: 0x3a3f46, steelLight: 0x7a828c, metal: 0xa9b0b8, blue: 0x2a58d8, blueDark: 0x1c3a9a, green: 0x3aa850, yellow: 0xffd23c, red: 0xd83a2a, white: 0xf2f4f8, skin: 0xe8b890, grass: 0x97d556, dirt: 0xc07a3c, glass: 0x9fd0ff, droneGrey: 0x6a7490, droneDark: 0x3a4260, night: 0x0e1c49, hangar: 0x8a9a96, yellowBeam: 0xffe070 };
// gradiente de 4 tons para MeshToon (nearest)
const grad = (() => { const d = new Uint8Array([70, 140, 205, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o });
export const box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c && c.isMaterial ? c : toon(c, o));
export const cyl = (rt, rb, h, c, seg = 16, o) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c && c.isMaterial ? c : toon(c, o));
export const ball = (r, c, seg = 14, o) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2 | 0)), c && c.isMaterial ? c : toon(c, o));
const at = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const grp = (...cs) => { const g = new THREE.Group(); cs.forEach((c) => c && g.add(c)); return g; };
// prisma extrudido de um polígono 2D (x,y) com espessura d ao longo de z (centrado)
function prism(pts, d, c) { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), c && c.isMaterial ? c : toon(c)); m.position.z = -d / 2; return m; }
function lathe(prof, c, seg = 18) { const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, x)), seg), c && c.isMaterial ? c : toon(c)); m.rotation.z = -Math.PI / 2; return m; }

// ---------- MBT tipo Leopard (≈ 9,6 m c/ canhão, 3,5 m larg., 2,4 m alt.): casco em prisma, esteiras com 7 rodas, torre em cunha, canhão de 105 mm ----------
export function tank(o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const camo = toon(0xffffff, { map: camoTex() }), dark = toon(PAL.black), met = toon(PAL.steel);
  const hullPts = [[-3.5, 0.55], [3.0, 0.55], [3.5, 1.0], [3.5, 1.2], [1.4, 1.75], [-3.4, 1.75]]; body.add(prism(hullPts, 2.5, camo));
  body.add(at(box(6.4, 0.18, 2.9, camo), -0.1, 1.85, 0)); // saias/lateral do convés
  for (const sz of [1.35, -1.35]) {
    body.add(at(box(7.0, 0.7, 0.5, dark), 0, 0.55, sz)); // esteira
    body.add(at(box(6.2, 0.5, 0.12, camo), 0, 1.3, sz * 1.08)); // saia lateral
    for (let i = 0; i < 7; i++) { const w = cyl(0.42, 0.42, 0.45, 0x2a2e34, 14); w.rotation.x = Math.PI / 2; w.position.set(-2.8 + i * 0.93, 0.5, sz); w.userData.wheel = true; body.add(w); }
    const sp = cyl(0.45, 0.45, 0.5, 0x3a3f46, 10); sp.rotation.x = Math.PI / 2; sp.position.set(3.4, 0.7, sz); body.add(sp); const id = cyl(0.4, 0.4, 0.5, 0x3a3f46, 10); id.rotation.x = Math.PI / 2; id.position.set(-3.6, 0.65, sz); body.add(id);
  }
  const turret = new THREE.Group(); turret.position.set(-0.4, 1.85, 0); body.add(turret);
  turret.add(prism([[-1.7, 0], [1.6, 0], [2.1, 0.45], [1.5, 0.85], [-1.7, 0.95]], 2.4, camo));
  turret.add(at(box(1.1, 0.35, 1.2, camo), -1.9, 0.6, 0)); // caixa traseira (bustle)
  turret.add(at(cyl(0.5, 0.5, 0.25, 0x30363c, 12), 0.2, 1.05, 0.6)); // cúpula do comandante
  turret.add(at(box(0.25, 0.22, 0.4, 0xddddcc), 1.7, 0.5, 0.95), at(box(0.25, 0.22, 0.4, 0xddddcc), 1.7, 0.5, -0.95)); // faróis claros
  const ant = cyl(0.03, 0.03, 3.2, PAL.black, 5); ant.position.set(-1.6, 2.5, -1.0); turret.add(ant); const ant2 = cyl(0.03, 0.03, 2.4, PAL.black, 5); ant2.position.set(-1.4, 2.0, 0.9); turret.add(ant2);
  const gunPivot = new THREE.Group(); gunPivot.position.set(2.0, 0.5, 0); turret.add(gunPivot);
  gunPivot.add(at(box(0.8, 0.8, 0.9, camo), 0.0, 0, 0)); const barrel = cyl(0.14, 0.14, 4.6, 0x3a4040, 10); barrel.rotation.z = Math.PI / 2; barrel.position.set(2.6, 0, 0); gunPivot.add(barrel); const ev = cyl(0.2, 0.2, 0.7, 0x3a4040, 10); ev.rotation.z = Math.PI / 2; ev.position.set(3.4, 0, 0); gunPivot.add(ev); gunPivot.add(at(cyl(0.18, 0.18, 0.4, 0x2a3030, 10), 4.8, 0, 0)).rotation.z = Math.PI / 2;
  g.userData.anchors = { hull: V(0, 1.2, 0), gun: V(6.5, 2.4, 0), turret: V(-0.4, 2.8, 0), wheels: V(0, 0.5, 1.5), sensor: V(-1.2, 2.9, 0.6), muzzle: V(7.0, 2.4, 0) };
  g.userData.parts = { body, turret, gunPivot };
  g.userData.update = (t, p = {}) => { // p: hullPitch, hullRoll, hullYaw (graus), turretYaw (graus, relativo), gunPitch (graus), speed (rodas)
    const D = Math.PI / 180; body.rotation.set((p.hullRoll || 0) * D, (p.hullYaw || 0) * D, (p.hullPitch || 0) * D); body.position.y = p.hullBounce || 0; turret.rotation.y = (p.turretYaw || 0) * D; gunPivot.rotation.z = (p.gunPitch || 0) * D;
    body.children.forEach((c) => c.userData.wheel && (c.rotation.y = t * (p.speed ?? 2)));
  };
  return g;
}
// ---------- soldado de escala (1,78 m): cabeça, tronco, pernas, boné ----------
export function soldier() { const g = new THREE.Group(); g.add(at(box(0.5, 0.8, 0.28, PAL.olivaDark), 0, 1.1, 0), at(box(0.17, 0.75, 0.2, PAL.black), -0.13, 0.4, 0), at(box(0.17, 0.75, 0.2, PAL.black), 0.13, 0.4, 0), at(ball(0.16, PAL.skin, 10), 0, 1.65, 0), at(cyl(0.17, 0.17, 0.1, PAL.olivaDark, 10), 0, 1.78, 0), at(box(0.12, 0.7, 0.12, PAL.olivaDark), -0.33, 1.1, 0), at(box(0.12, 0.7, 0.12, PAL.olivaDark), 0.33, 1.1, 0)); g.userData.anchors = { head: V(0, 1.9, 0) }; return g; }

// ---------- turboélice de treinamento/ataque (Super Tucano-like, 11,4 m): fuselagem de revolução azul, listras verde/amarela, canopy, hélice de 4 pás, asas retas ----------
export function turboprop(o = {}) {
  const g = new THREE.Group(), blue = toon(PAL.blue);
  g.add(lathe([[0.05, -5.8], [0.3, -5.2], [0.55, -3.6], [0.7, -1.4], [0.7, 1.0], [0.55, 3.0], [0.3, 4.6], [0.08, 5.8]], blue, 16));
  const stripe = lathe([[0.02, -3], [0.72, -1.5], [0.72, 0.8], [0.58, 2.8]], toon(PAL.green), 16); stripe.scale.set(1, 1.0, 1.0); stripe.visible = false; g.add(stripe);
  g.add(at(box(8.5, 0.15, 0.1, PAL.green), 0, -0.1, 0.71).clone()); g.children[g.children.length - 1].scale.set(0.82, 1, 1); g.add(at(box(7.0, 0.07, 0.1, PAL.yellow), 0, 0.05, 0.71));
  g.add(at(box(1.8, 0.45, 1.2, PAL.glass, { transparent: true, opacity: 0.8 }), 0.9, 0.75, 0)); g.add(at(box(1.2, 0.3, 0.8, 0x222a44), 0.6, 0.62, 0));
  const wing = prism([[-1.0, 0], [1.0, 0], [0.6, 5.4], [-0.1, 5.4]], 0.16, blue); wing.rotation.x = Math.PI / 2; wing.position.set(0.2, -0.15, 0); g.add(wing); const wing2 = wing.clone(); wing2.scale.z = -1; g.add(wing2);
  const wr = new THREE.Group(); wr.add(wing); g.remove(wing); g.remove(wing2);
  const wa = prism([[-0.9, 0], [0.9, 0], [0.5, 5.3], [-0.1, 5.3]], 0.14, blue); wa.rotation.x = Math.PI / 2; wa.position.set(0.3, -0.1, 0.5); g.add(wa); const wb = prism([[-0.9, 0], [0.9, 0], [0.5, 5.3], [-0.1, 5.3]], 0.14, blue); wb.rotation.x = -Math.PI / 2; wb.position.set(0.3, -0.1, -0.5); g.add(wb);
  g.add(at(box(0.15, 1.9, 1.3, blue), -4.6, 1.2, 0)).rotation.z = 0; const fin = g.children[g.children.length - 1]; fin.rotation.z = -0.35; g.add(at(box(0.8, 0.12, 4.0, blue), -4.8, 0.55, 0));
  const flag = box(0.04, 0.5, 0.75, new THREE.MeshToonMaterial({ gradientMap: grad, map: flagTex() })); flag.position.set(-4.65, 1.85, 0); g.add(flag);
  const prop = new THREE.Group(); prop.position.set(5.9, 0, 0); for (let i = 0; i < 4; i++) { const b = box(0.07, 1.7, 0.22, 0x2a2e3a); b.position.y = 0.85; const a = new THREE.Group(); a.add(b); a.rotation.x = i * Math.PI / 2; b.rotation.y = 0.6; prop.add(a); } prop.add(at(cyl(0.15, 0.25, 0.4, PAL.blueDark, 10), -0.1, 0, 0)).rotation.z = Math.PI / 2; g.add(prop);
  g.add(at(cyl(0.14, 0.14, 0.7, PAL.steel, 8), 4.6, -0.35, 0.45)).rotation.z = Math.PI / 2; // escapamento direito
  g.add(at(box(0.6, 0.35, 0.3, 0x1a1a22), 1.0, -0.65, 1.8), at(box(0.6, 0.35, 0.3, 0x1a1a22), 1.0, -0.65, -1.8)); // pilões
  const rd = box(0.03, 0.5, 0.5, new THREE.MeshToonMaterial({ gradientMap: grad, map: roundelTex() })); rd.position.set(-0.4, 0.1, 0.72); g.add(rd);
  g.userData.anchors = { tank: V(0.5, 0.0, 2.8), exhaust: V(4.6, -0.35, 0.5), cockpit: V(0.9, 0.9, 0), nose: V(6, 0, 0), wing: V(0.3, 0, 3) };
  g.userData.update = (t, p = {}) => { prop.rotation.x = t * (p.prop ?? 30); };
  return g;
}
// ---------- drone de alta altitude (RQ-4-like, 14,5 m comp., 39,9 m envergadura): nariz bulboso, asa fina longa, cauda em V, motor dorsal ----------
export function highDrone(o = {}) {
  const g = new THREE.Group(), grey = toon(PAL.droneGrey), dk = toon(PAL.droneDark);
  g.add(lathe([[0.05, -7], [0.5, -6.5], [0.78, -5.4], [0.8, -2], [0.6, 2], [0.35, 5], [0.1, 7.3]], grey, 18)); const nose = ball(1.15, grey, 14); nose.scale.set(1.5, 0.95, 0.95); nose.position.set(-6.0, 0.12, 0); g.add(nose); // nariz gordo (antena de satélite)
  const w = prism([[-0.6, 0], [0.6, 0], [0.3, 19.9], [-0.1, 19.9]], 0.18, toon(0x8a96b8)); w.rotation.x = Math.PI / 2; w.position.set(-0.4, 0.45, 0.0); g.add(w); const w2 = prism([[-0.6, 0], [0.6, 0], [0.3, 19.9], [-0.1, 19.9]], 0.18, toon(0x8a96b8)); w2.rotation.x = -Math.PI / 2; w2.position.set(-0.4, 0.45, 0.0); g.add(w2);
  for (const s of [1, -1]) { const t = box(0.12, 2.0, 1.2, dk); t.position.set(6.2, 1.1, s * 0.5); t.rotation.x = s * 0.45; g.add(t); }
  g.add(at(cyl(0.45, 0.6, 2.6, dk, 12), 4.6, 1.2, 0)).rotation.z = Math.PI / 2; g.add(at(box(1.6, 0.25, 0.7, grey), 4.2, 0.85, 0));
  g.add(at(box(0.5, 0.5, 0.9, dk), -1.5, -0.5, 0)); g.add(at(cyl(0.1, 0.1, 0.9, PAL.steel, 6), -2.5, -0.95, 0)); // trem de pouso
  g.add(at(ball(0.07, PAL.red, 6), -0.5, 0.4, 3.0)); // luz vermelha
  const beacon = at(ball(0.13, PAL.red, 6), 6.6, 0.6, 0); g.add(beacon);
  g.userData.anchors = { wing: V(-0.4, 0.45, 12), nose: V(-6.5, 0.1, 0), engine: V(4.6, 1.2, 0), belly: V(0, -0.8, 0) };
  g.userData.update = (t) => { beacon.visible = (t * 2) % 1 < 0.4; };
  return g;
}
// ---------- cenário e adereços ----------
export function pine(o = 4) { const h = typeof o === 'number' ? o : (o && o.h) || 4; const g = new THREE.Group(); g.add(at(cyl(0.12, 0.15, h * 0.2, PAL.brown, 6), 0, h * 0.1, 0)); for (let i = 0; i < 3; i++) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(h * 0.33 - i * 0.2, h * 0.45, 8), toon(0x4f9a3a)), 0, h * (0.35 + i * 0.22), 0)); return g; }
export function hangar(o = {}) { const g = new THREE.Group(), m = toon(PAL.hangar, { transparent: true, opacity: 0.85 }); const c = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, o.len || 16, 14, 1, false, 0, Math.PI), m); c.rotation.set(0, 0, Math.PI / 2); c.rotation.order = 'YXZ'; c.rotation.x = Math.PI / 2; c.rotation.z = 0; g.add(c); g.add(at(box(8, 3.2, 0.3, 0x6a7a76), 0, 1.6, (o.len || 16) / 2)); return g; }
export function flagPole(o = {}) { const g = new THREE.Group(); g.add(at(cyl(0.05, 0.05, o.h || 5, 0xcccccc, 6), 0, (o.h || 5) / 2, 0)); const f = box(1.5, 0.95, 0.04, new THREE.MeshToonMaterial({ gradientMap: grad, map: flagTex() })); f.position.set(0.8, (o.h || 5) - 0.5, 0); g.add(f); g.userData.update = (t) => { f.rotation.y = Math.sin(t * 2) * 0.15; }; return g; }
export function fence(o = {}) { const g = new THREE.Group(), n = o.n || 30; for (let i = 0; i < n; i++) g.add(at(box(0.08, 1.1, 0.08, 0x8a6a42), i * 2, 0.55, 0)); g.add(at(box(n * 2, 0.05, 0.05, 0xcccccc), n, 0.9, 0)); return g; }
export function cloud(o = {}) { const g = new THREE.Group(), col = o.color ?? 0xffffff; [[0, 0, 0, 3], [2.4, -0.3, 0.5, 2.4], [-2.4, -0.3, -0.4, 2.5], [1, 0.8, 0, 2.2]].forEach(([x, y, z, r]) => g.add(at(ball(r, toon(col), 10), x * (o.s || 1), y, z * (o.s || 1)).clone())); g.scale.setScalar(o.scale || 1); return g; }
export function puffs(o = {}) { // fumaça de blocos esféricos brancos (rastro de óleo/vapor): n bolhas que nascem em `from`, crescem e se afastam em `dir`
  const g = new THREE.Group(), n = o.n || 30, ms = []; for (let i = 0; i < n; i++) { const m = ball(0.5, new THREE.MeshToonMaterial({ gradientMap: grad, color: o.color ?? 0xffffff, transparent: true, opacity: 0.95 }), 10); g.add(m); ms.push(m); }
  const dir = V(...(o.dir || [-1, 0, 0])), spd = o.speed || 6;
  g.userData.update = (t, p = {}) => { const k = p.smoke ?? 1; ms.forEach((m, i) => { const ph = ((t * 0.5 + i / n) % 1), d = ph * (o.len || 14); m.position.set(dir.x * d, dir.y * d + Math.sin(i * 3.1) * 0.15 * ph * 3, dir.z * d + Math.cos(i * 1.7) * 0.15 * ph * 3); m.scale.setScalar((0.4 + ph * 1.3) * (o.size || 1)); m.material.opacity = 0.95 * (1 - ph * 0.7); m.visible = k > 0.01; }); };
  return g;
}
export function beam(o = {}) { const m = new THREE.Mesh(new THREE.ConeGeometry(o.r || 3, o.len || 14, 14, 1, true), new THREE.MeshBasicMaterial({ color: PAL.yellowBeam, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); m.geometry.translate(0, -(o.len || 14) / 2, 0); return m; }
export function satellite(o = {}) { const g = new THREE.Group(); g.add(box(1, 1, 1.4, 0xd8d8e0), at(box(3.2, 0.06, 1.2, 0x1c3a9a), 2.2, 0, 0), at(box(3.2, 0.06, 1.2, 0x1c3a9a), -2.2, 0, 0), at(cyl(0.5, 0.1, 0.4, 0xffffff, 10), 0, 0.8, 0)); g.userData.anchors = { top: V(0, 1.2, 0) }; return g; }
export function station(o = {}) { // estação de controle: mesa, 2 monitores com mapa e rota, operador de blocos, cadeira
  const g = new THREE.Group(), desk = toon(0x4a4f66); g.add(at(box(4.5, 0.15, 1.4, desk), 0, 0.9, 0), at(box(0.15, 0.9, 1.2, desk), -2, 0.45, 0), at(box(0.15, 0.9, 1.2, desk), 2, 0.45, 0));
  for (const x of [-1.1, 1.1]) { const mon = box(1.7, 1.0, 0.1, new THREE.MeshBasicMaterial({ map: screenTex(true) })); mon.position.set(x, 1.65, -0.3); mon.rotation.y = x * -0.12; g.add(mon); g.add(at(box(1.9, 1.2, 0.08, 0x20243a), x, 1.65, -0.38).clone()); }
  g.add(at(box(0.5, 0.9, 0.35, 0x2f4528), 0, 0.8, 1.5), at(ball(0.25, PAL.skin, 10), 0, 1.5, 1.5), at(box(0.7, 0.9, 0.12, 0x2a2e3a), 0, 1.0, 1.85), at(box(0.7, 0.1, 0.7, 0x2a2e3a), 0, 0.55, 1.5)); g.add(at(box(1.0, 0.04, 0.4, 0x15192a), 0, 0.99, 0.2)); return g;
}
export function runway(o = {}) { const g = new THREE.Group(); g.add(at(box(o.len || 120, 0.05, 8, 0x3a3f46), 0, 0.03, 0)); for (let x = -(o.len || 120) / 2 + 3; x < (o.len || 120) / 2; x += 8) g.add(at(box(3, 0.06, 0.25, 0xf2f4f8), x, 0.07, 0)); return g; }
export function mapPlane(o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w || 200, o.h || 200), new THREE.MeshBasicMaterial({ color: o.color ?? 0x1e4a50 })); m.rotation.x = -Math.PI / 2; return m; }
export function stars(o = {}) { const n = o.n || 160, pos = []; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 60 + rnd() * 40, y = 5 + rnd() * 80; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); } return new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false })); }

const skyDome = (stops) => new THREE.Mesh(new THREE.SphereGeometry(300, 16, 12), new THREE.MeshBasicMaterial({ map: skyTex(stops), side: THREE.BackSide, fog: false, depthWrite: false }));
const ground = (tex, size = 800) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshToonMaterial({ gradientMap: grad, map: tex })); m.rotation.x = -Math.PI / 2; return m; };
function hills(color, n = 8, r = 90) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = i / n * 6.283; const h = ball(30 + (i % 3) * 14, toon(color), 10); h.scale.y = 0.35; h.position.set(Math.cos(a) * r, -3, Math.sin(a) * r); g.add(h); } return g; }

// ---------- galinha (≈ 0,45 m; ampliada com scale): corpo branco que balança, cabeça que fica parada no ar (p.shake 0..1) ----------
export function galinha(o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.add(body); g.add(head);
  const white = toon(0xf4f0e6), red = toon(0xd83a2a), ora = toon(0xf0a020);
  const b = ball(0.5, white, 14); b.scale.set(1.3, 1.0, 0.9); b.position.set(0, 0.95, 0); body.add(b);
  const tail = ball(0.3, white, 10); tail.scale.set(0.7, 1.3, 0.6); tail.position.set(-0.62, 1.25, 0); tail.rotation.z = 0.5; body.add(tail);
  const wing = ball(0.32, toon(0xe6e0d0), 10); wing.scale.set(1.3, 0.8, 0.3); wing.position.set(0, 0.95, 0.42); body.add(wing);
  const neck = cyl(0.14, 0.2, 0.55, 0xf4f0e6, 10); neck.position.set(0.48, 1.42, 0); neck.rotation.z = -0.35; body.add(neck);
  for (const z of [0.16, -0.16]) { body.add(at(cyl(0.035, 0.035, 0.5, 0xf0a020, 6), 0.05, 0.3, z)); body.add(at(box(0.22, 0.03, 0.1, ora), 0.12, 0.06, z)); }
  head.add(ball(0.22, white, 12)); head.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), ora), 0.25, -0.02, 0)); head.children[1].rotation.z = -Math.PI / 2;
  for (let i = 0; i < 3; i++) head.add(at(box(0.08, 0.12, 0.05, red), -0.06 + i * 0.07, 0.24 - Math.abs(i - 1) * 0.03, 0));
  head.add(at(box(0.06, 0.12, 0.04, red), 0.18, -0.15, 0)); head.add(at(ball(0.035, 0x111111, 8), 0.1, 0.06, 0.17)); head.add(at(ball(0.035, 0x111111, 8), 0.1, 0.06, -0.17));
  const H0 = V(0.62, 1.78, 0); head.position.copy(H0);
  g.userData.anchors = { head: V(0.62, 1.95, 0), body: V(0, 1.0, 0.3), legs: V(0.05, 0.25, 0.2) };
  g.userData.update = (t, p = {}) => { const k = p.shake ?? 1; body.position.set(Math.sin(t * 5.1) * 0.12 * k, Math.sin(t * 7.3) * 0.18 * k, 0); body.rotation.z = Math.sin(t * 4.2) * 0.25 * k;
    if (p.stab === false) head.position.set(H0.x + body.position.x, H0.y + body.position.y, 0); else head.position.copy(H0); };
  return g;
}
// ---------- giroscópio (anel de cardã com rotor girando) ----------
export function giroscopio(o = {}) {
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 32), toon(0xffd23c)), ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 32), toon(0x2f6fd0)), rotor = cyl(0.55, 0.55, 0.12, 0x9aa0b0, 20);
  g.add(ring); ring2.rotation.y = Math.PI / 2; g.add(ring2); rotor.rotation.x = Math.PI / 2; g.add(rotor); g.add(at(cyl(0.03, 0.03, 1.8, 0x3a3f46, 6), 0, 0, 0));
  g.userData.anchors = { top: V(0, 1, 0) }; g.userData.update = (t) => { rotor.rotation.y = t * 30; ring2.rotation.x = Math.sin(t * 1.3) * 0.4; ring.rotation.z = Math.sin(t * 0.9) * 0.3; };
  return g;
}
// ---------- alvo (placa com círculos) sobre estaca ----------
export function alvo(o = {}) { const g = new THREE.Group(); g.add(at(cyl(0.08, 0.08, 2, 0x6b4e2e, 6), 0, 1, 0)); for (const [r, c] of [[1, 0xffffff], [0.72, 0xd83a2a], [0.45, 0xffffff], [0.2, 0xd83a2a]]) { const d = cyl(r, r, 0.06, c, 24); d.rotation.x = Math.PI / 2; d.position.set(0, 2.4, 0.03 * (1 - r)); g.add(d); } g.userData.anchors = { center: V(0, 2.4, 0.1) }; return g; }
export const REGISTRY = {
  actors: { dummy: () => ({ root: new THREE.Group(), pose: () => {} }) },
  props: { tank, galinha, giroscopio, alvo, soldier, turboprop, highDrone, pine, hangar, flagPole, fence, cloud, puffs, beam, satellite, station, runway, mapPlane, stars, box: (o) => box(...(o.size || [1, 1, 1]), o.color ?? PAL.steel) },
  scenes: {
    dia: (o = {}) => { const g = new THREE.Group(); g.add(skyDome([[0, '#93c2ee'], [0.55, '#a6d3f6'], [0.7, '#cfe8fa'], [1, '#e8f4fc']])); g.add(ground(terrainTex('#97d556', ['#83c44e', '#6fb040'], o.dirt ? '#c07a3c' : null))); g.add(hills(0x7cc050)); return { g, bg: 0xa6d3f6, fog: 420 }; },
    noite: () => { const g = new THREE.Group(); g.add(skyDome([[0, '#070e2a'], [0.6, '#0e1c49'], [1, '#1a2a60']])); g.add(stars({ n: 200 })); g.add(at(ground(nightTerrainTex(), 900), 0, -40, 0)); return { g, bg: 0x0e1c49, fog: 520 }; },
    ceu: () => { const g = new THREE.Group(); g.add(skyDome([[0, '#2a66d8'], [0.5, '#4a8ae8'], [1, '#a6d3f6']])); g.add(at(ground(terrainTex('#6fb04a', ['#5ea03e', '#7cc050']), 900), 0, -140, 0)); return { g, bg: 0x4a8ae8, fog: 700 }; },
    esquema: (o = {}) => ({ g: grp(mapPlane({ color: o.color ?? 0x1e4a50, w: 400, h: 400 })), bg: o.color ?? 0x1e4a50, fog: 0 }),
    sala: () => { const g = new THREE.Group(); g.add(at(box(40, 0.2, 40, 0x2a2e44), 0, -0.1, 0), at(box(40, 12, 0.2, 0x353a58), 0, 6, -8)); return { g, bg: 0x20243a, fog: 0 }; },
  },
};
