// VEÍCULOS v2 do motor animacao-melhoria-continua: sedã, hatch, van, caminhão baú, ônibus, carroça e cab vitoriano, com carroceria chanfrada,
// cabine de vidro afunilada, faróis/lanternas, grade, para-choques, retrovisores, linhas de porta, placas e rodas com pneu + calota que giram pela distância.
// Hierarquia: g (posição/rumo) → ride (suspensão: y e pitch pelo chão sob os eixos; o main chama setRide) → body (mergulho na frenagem) + rodas.
// userData: axles {front, rear}, solidBox (colisão), isVehicle, update(t, p) com p.x / p.z / p.dist / p.acc / p.bump / p.pitch (manuais, compatíveis com v1).
// Trânsito: prop 'flow' (KIT 2 troca 'traffic' por ele): faixas com IDM (physics.js), sem sobreposição, param em stops e diante de pedestres.
import * as THREE from './lib/three.module.js';
import { D, V, mat, mesh, put, rbox, rboxGeo, taper, cyl, glow, seeded, limb } from './geo.js';
import { REGISTRY } from './models.js';
import { idmLane, LEN } from './physics.js';

export const CAR_COLORS = [0xe83a3a, 0x2a6ae0, 0xf2f2ee, 0x2ab060, 0xf08a2a, 0x8a4ac8, 0x3a3a44, 0xf2c230, 0x5ac8e8, 0xb8c0cc];
const GLASS = () => new THREE.MeshStandardMaterial({ color: 0x2c3e52, roughness: 0.15, metalness: 0.4, flatShading: true });
const DARK = 0x22242a, TRIM = 0x3a3c44, CHROME = 0xc8ccd4;

function wheel(r, w) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const tire = cyl(r, r, w, DARK, 16); tire.rotation.z = Math.PI / 2; spin.add(tire);
  for (const s of [-1, 1]) { const rim = cyl(r * 0.58, r * 0.58, 0.02, CHROME, 12); rim.rotation.z = Math.PI / 2; rim.position.x = (s * w) / 2; spin.add(rim); const hub = cyl(r * 0.16, r * 0.16, 0.03, TRIM, 6); hub.rotation.z = Math.PI / 2; hub.position.x = (s * w) / 2 + s * 0.01; spin.add(hub);
    for (let i = 0; i < 5; i++) { const sp = put(new THREE.Mesh(new THREE.BoxGeometry(0.022, r * 0.9, 0.06), mat(TRIM)), (s * w) / 2 + s * 0.012, 0, 0); sp.rotation.x = (i / 5) * Math.PI; spin.add(sp); } }
  g.userData.r = r; g.userData.spin = spin; return g;
}
let _blob = null; const blobTex = () => _blob || (_blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })());
function lamp(w, h, c, x, y, z, i = 0.9) { return put(mesh(rboxGeo(w, h, 0.05, 0.02, 1), glow(c, i)), x, y, z); }
function base(kind, len, axles, buildBody, o = {}) {
  const g = new THREE.Group(), ride = new THREE.Group(), body = new THREE.Group(); g.add(ride); ride.add(body);
  const wheels = buildBody(body, ride) || [];
  g.userData = { ...g.userData, isVehicle: true, kind, axles, wheels, manualRide: false, len };
  g.userData.setRide = (dy, pitch) => { ride.position.y = dy; ride.rotation.x = pitch; g.userData.rideY = 0; };
  g.userData.update = (t, p = {}) => {
    if (p.x !== undefined) g.position.x = p.x; if (p.z !== undefined) g.position.z = p.z;
    if (p.bump !== undefined || p.pitch !== undefined) { g.userData.manualRide = true; ride.position.y = p.bump || 0; ride.rotation.x = p.pitch || 0; } else g.userData.manualRide = !!o.noRide;
    const dist = p.dist ?? (p.x !== undefined ? Math.abs(p.x) : 0); wheels.forEach((w) => { w.userData.spin.rotation.x = dist / w.userData.r; });
    body.rotation.x = Math.max(-0.05, Math.min(0.06, -(p.acc || 0) * 0.008)); body.position.y = Math.abs(body.rotation.x) * len * 0.12;
    if (g.userData.anim) g.userData.anim(t, p, dist);
  };
  // sombra de contato: retângulo escuro suave sob a carroceria (o mapa de sombras não roda no ANGLE/Vulkan desta máquina)
  const bw = o.box.max[0] - o.box.min[0], bl = o.box.max[2] - o.box.min[2], sh = new THREE.Mesh(new THREE.PlaneGeometry(bw * 1.08, bl * 1.04), new THREE.MeshBasicMaterial({ map: blobTex(), color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.012, (o.box.max[2] + o.box.min[2]) / 2); ride.add(sh);
  g.userData.solidBox = o.box; g.userData.anchors = { top: V(0, o.box.max[1] + 0.4, 0), front: V(0, 1, len / 2) };
  return g;
}
const addWheels = (ride, xs, zs, r, w) => { const out = []; for (const z of zs) for (const x of xs) { const wh = wheel(r, w); wh.position.set(x, r, z); ride.add(wh); out.push(wh); } return out; };

export function sedan(o = {}) {
  const c = o.color ?? 0xe83a3a, L = o.kind === 'hatch' ? 3.9 : 4.4, W = 1.82, cabZ = o.kind === 'hatch' ? -0.35 : -0.2, cabL = o.kind === 'hatch' ? 2.3 : 2.1;
  return base(o.kind || 'car', L, { front: L / 2 - 0.85, rear: -L / 2 + 0.8, track: 0.8 }, (b, ride) => {
    const paint = mat(c, { roughness: 0.42, metalness: 0.15 });
    b.add(put(mesh(taper(rboxGeo(W, 0.62, L, 0.16, 2), 0.97, 0.96, 1, 1), paint), 0, 0.66, 0));
    const cab = mesh(taper(rboxGeo(W * 0.86, 0.56, cabL, 0.12, 1), 0.86, o.kind === 'hatch' ? 0.86 : 0.72, 1, 1), GLASS()); cab.position.set(0, 1.24, cabZ); b.add(cab);
    b.add(put(mesh(taper(rboxGeo(W * 0.74, 0.07, cabL * 0.66, 0.03, 1), 1, 1, 1, 1), paint), 0, 1.53, cabZ - 0.02));   // teto
    for (const s of [-1, 1]) { b.add(put(rbox(0.05, 0.5, 0.1, paint, 0.02, 1), s * W * 0.405, 1.22, cabZ)); // coluna B
      b.add(put(rbox(0.012, 0.4, 0.015, TRIM, 0.005, 1), s * (W / 2 + 0.003), 0.7, cabZ + 0.45), put(rbox(0.012, 0.4, 0.015, TRIM, 0.005, 1), s * (W / 2 + 0.003), 0.7, cabZ - 0.6)); // linhas de porta
      b.add(put(rbox(0.03, 0.04, 0.14, CHROME, 0.01, 1), s * (W / 2 + 0.01), 0.86, cabZ + 0.2), put(rbox(0.03, 0.04, 0.14, CHROME, 0.01, 1), s * (W / 2 + 0.01), 0.86, cabZ - 0.85)); // maçanetas
      b.add(put(rbox(0.16, 0.1, 0.1, paint, 0.03, 1), s * (W / 2 + 0.06), 1.06, cabZ + cabL / 2 - 0.05)); // retrovisor
      b.add(lamp(0.36, 0.13, 0xfff6d0, s * 0.58, 0.8, L / 2 - 0.01, 1.0), lamp(0.32, 0.12, 0xd82020, s * 0.62, 0.84, -L / 2 + 0.01, 0.7));
      b.add(put(rbox(0.14, 0.06, 0.04, 0xf08a2a, 0.01, 1), s * 0.82, 0.62, L / 2 - 0.02)); }
    b.add(put(rbox(0.72, 0.14, 0.05, DARK, 0.03, 1), 0, 0.66, L / 2 - 0.0), put(rbox(W + 0.04, 0.17, 0.2, TRIM, 0.05, 1), 0, 0.42, L / 2 - 0.06), put(rbox(W + 0.04, 0.17, 0.2, TRIM, 0.05, 1), 0, 0.42, -L / 2 + 0.06));
    b.add(put(rbox(0.42, 0.13, 0.02, 0xf4f4f0, 0.01, 1), 0, 0.5, -L / 2 - 0.05));   // placa
    return addWheels(ride, [-0.8, 0.8], [L / 2 - 0.85, -L / 2 + 0.8], 0.34, 0.26);
  }, { box: { min: [-W / 2 - 0.05, 0, -L / 2 - 0.1], max: [W / 2 + 0.05, 1.58, L / 2 + 0.05] } });
}
export const car = (o = {}) => sedan(o);
export const hatch = (o = {}) => sedan({ ...o, kind: 'hatch' });
export function van(o = {}) {
  const c = o.color ?? 0xf2f2ee, L = 5.0, W = 1.95;
  return base('van', L, { front: L / 2 - 0.9, rear: -L / 2 + 0.9, track: 0.85 }, (b, ride) => {
    const paint = mat(c, { roughness: 0.5 });
    b.add(put(mesh(rboxGeo(W, 1.75, L - 0.9, 0.14, 2), paint), 0, 1.33, -0.45));
    b.add(put(mesh(taper(rboxGeo(W, 1.2, 1.1, 0.16, 2), 0.9, 0.7, 1, 1), paint), 0, 1.05, L / 2 - 0.62));
    b.add(put(mesh(taper(rboxGeo(W * 0.92, 0.6, 0.06, 0.02, 1), 1, 1, 1, 1), GLASS()), 0, 1.55, L / 2 - 0.98)).rotation.x = -0.35;
    for (const s of [-1, 1]) { b.add(put(mesh(rboxGeo(0.04, 0.55, 0.9, 0.02, 1), GLASS()), s * (W / 2 + 0.005), 1.6, L / 2 - 1.5)); b.add(lamp(0.3, 0.16, 0xfff6d0, s * 0.62, 0.9, L / 2 - 0.05), lamp(0.16, 0.36, 0xd82020, s * 0.82, 1.2, -L / 2 + 0.02, 0.7)); b.add(put(rbox(0.012, 1.3, 0.015, TRIM, 0.005, 1), s * (W / 2 + 0.003), 1.2, -0.6)); }
    b.add(put(rbox(0.012, 1.4, 0.015, TRIM, 0.005, 1), 0, 1.2, -L / 2 - 0.005), put(rbox(W + 0.04, 0.18, 0.22, TRIM, 0.05, 1), 0, 0.45, L / 2 - 0.05), put(rbox(W + 0.04, 0.18, 0.22, TRIM, 0.05, 1), 0, 0.45, -L / 2 + 0.05));
    if (o.stripe !== false) for (const s of [-1, 1]) b.add(put(rbox(0.02, 0.18, L - 1.2, o.stripe ?? 0x2a6ae0, 0.01, 1), s * (W / 2 + 0.005), 1.0, -0.4));
    return addWheels(ride, [-0.85, 0.85], [L / 2 - 0.9, -L / 2 + 0.9], 0.36, 0.28);
  }, { box: { min: [-W / 2 - 0.05, 0, -L / 2 - 0.05], max: [W / 2 + 0.05, 2.25, L / 2 + 0.05] } });
}
export function truck(o = {}) {
  const c = o.color ?? 0x2a6ae0, L = 8.6, W = 2.5;
  return base('truck', L, { front: 3.0, rear: -2.8, track: 1.0 }, (b, ride) => {
    const paint = mat(c, { roughness: 0.45, metalness: 0.1 }), boxM = mat(o.box ?? 0xf2f2ee, { roughness: 0.7 });
    b.add(put(rbox(W - 0.2, 0.3, L - 0.4, DARK, 0.05, 1), 0, 0.72, -0.1));   // chassi
    b.add(put(mesh(rboxGeo(W - 0.1, 2.0, 2.1, 0.18, 2), paint), 0, 1.85, 3.15));   // cabine
    b.add(put(mesh(rboxGeo(W - 0.3, 0.75, 0.06, 0.03, 1), GLASS()), 0, 2.25, 4.21));
    for (const s of [-1, 1]) { b.add(put(mesh(rboxGeo(0.05, 0.6, 0.9, 0.03, 1), GLASS()), s * (W / 2 - 0.03), 2.25, 3.4)); b.add(lamp(0.34, 0.2, 0xfff6d0, s * 0.85, 1.15, 4.2)); b.add(put(rbox(0.08, 0.5, 0.06, DARK, 0.02, 1), s * (W / 2 + 0.12), 2.2, 4.05)); b.add(lamp(0.14, 0.28, 0xd82020, s * 1.1, 1.0, -L / 2 + 0.25, 0.7)); }
    b.add(put(rbox(1.3, 0.45, 0.06, DARK, 0.03, 1), 0, 1.4, 4.2), put(rbox(W, 0.22, 0.25, TRIM, 0.05, 1), 0, 0.65, 4.25));
    b.add(put(mesh(rboxGeo(W + 0.05, 2.9, 6.0, 0.08, 1), boxM), 0, 2.33, -1.0));
    for (const s of [-1, 1]) { b.add(put(rbox(0.02, 0.5, 5.6, o.stripe ?? 0xf2c230, 0.01, 1), s * (W / 2 + 0.04), 1.4, -1.0)); for (let i = 0; i < 6; i++) b.add(put(rbox(0.03, 2.8, 0.05, 0xd8dade, 0.01, 1), s * (W / 2 + 0.035), 2.33, -3.9 + i * 1.15)); }
    b.add(put(rbox(0.03, 2.7, 0.04, TRIM, 0.01, 1), 0, 2.33, -4.02));
    return addWheels(ride, [-1.0, 1.0], [3.0, -2.2, -3.4], 0.5, 0.36);
  }, { box: { min: [-W / 2 - 0.05, 0, -L / 2 - 0.05], max: [W / 2 + 0.05, 3.8, L / 2 + 0.05] } });
}
export function bus(o = {}) {
  const c = o.color ?? 0xf2c230, L = 10.6, W = 2.55;
  return base('bus', L, { front: 3.3, rear: -3.0, track: 1.05 }, (b, ride) => {
    const paint = mat(c, { roughness: 0.45, metalness: 0.1 }), white = mat(0xf4f4f0);
    b.add(put(mesh(rboxGeo(W, 2.7, L, 0.22, 2), paint), 0, 1.85, 0));
    b.add(put(mesh(rboxGeo(W + 0.01, 0.35, L - 0.2, 0.05, 1), white), 0, 1.05, 0));
    for (const s of [-1, 1]) { b.add(put(mesh(rboxGeo(0.04, 0.95, L - 2.4, 0.03, 1), GLASS()), s * (W / 2 + 0.002), 2.35, -0.6)); for (let i = 0; i < 7; i++) b.add(put(rbox(0.05, 0.95, 0.07, paint, 0.01, 1), s * (W / 2 + 0.01), 2.35, -4.3 + i * 1.25));
      b.add(lamp(0.3, 0.2, 0xfff6d0, s * 0.9, 0.9, L / 2 - 0.01), lamp(0.2, 0.45, 0xd82020, s * 1.05, 1.1, -L / 2 + 0.01, 0.7)); }
    b.add(put(mesh(rboxGeo(W - 0.2, 1.4, 0.05, 0.04, 1), GLASS()), 0, 2.2, L / 2 + 0.005), put(rbox(1.6, 0.26, 0.05, 0x1a1a1e, 0.02, 1), 0, 3.0, L / 2 + 0.01), put(rbox(1.4, 0.16, 0.06, 0xffb020, 0.02, 1, { emissive: 0xff9a10, emissiveIntensity: 0.8 }), 0, 3.0, L / 2 + 0.02));
    b.add(put(mesh(rboxGeo(0.04, 1.9, 1.1, 0.02, 1), GLASS()), W / 2 + 0.01, 1.55, 3.9), put(rbox(0.05, 0.05, 1.1, TRIM, 0.01, 1), W / 2 + 0.03, 1.55, 3.9));
    b.add(put(rbox(W + 0.04, 0.22, 0.25, TRIM, 0.05, 1), 0, 0.6, L / 2 - 0.05), put(rbox(W + 0.04, 0.22, 0.25, TRIM, 0.05, 1), 0, 0.6, -L / 2 + 0.05), put(rbox(W - 0.3, 0.1, 0.4, 0x8a8a90, 0.02, 1), 0, 3.25, -2));
    return addWheels(ride, [-1.05, 1.05], [3.3, -3.0], 0.5, 0.34);
  }, { box: { min: [-W / 2 - 0.05, 0, -L / 2 - 0.05], max: [W / 2 + 0.05, 3.35, L / 2 + 0.05] } });
}
// cavalo low-poly com patas que andam pela distância (passo de 1,6 m)
function horse(color = 0x7a4a2a) {
  const g = new THREE.Group(), m = mat(color), dk = mat(new THREE.Color(color).multiplyScalar(0.55).getHex()), legs = [];
  g.add(put(mesh(taper(rboxGeo(0.62, 0.66, 1.7, 0.2, 2), 1, 1, 0.95, 1), m), 0, 1.35, 0));
  const nk = put(mesh(taper(rboxGeo(0.34, 0.95, 0.42, 0.12, 1), 0.85, 0.9, 1, 1), m), 0, 1.85, 0.8); nk.rotation.x = 0.55; g.add(nk);
  const hd = put(mesh(taper(rboxGeo(0.3, 0.3, 0.68, 0.1, 1), 1, 1, 1, 1), m), 0, 2.2, 1.15); hd.rotation.x = 0.35; g.add(hd);
  for (const s of [-1, 1]) { g.add(put(mesh(new THREE.ConeGeometry(0.06, 0.16, 4), m), s * 0.1, 2.48, 0.95)); g.add(put(mesh(new THREE.SphereGeometry(0.035, 6, 4), mat(0x101010)), s * 0.15, 2.3, 1.2)); }
  const mane = put(rbox(0.08, 0.8, 0.22, dk, 0.03, 1), 0, 2.0, 0.66); mane.rotation.x = 0.55; g.add(mane);
  const tail = put(limb(0.07, 0.7, dk, 6, 0.03), 0, 1.5, -0.85); tail.rotation.x = -0.5; g.add(tail);
  for (const [x, z] of [[-0.2, 0.62], [0.2, 0.62], [-0.2, -0.62], [0.2, -0.62]]) { const hip = put(new THREE.Group(), x, 1.2, z); hip.add(limb(0.1, 0.62, m, 6, 0.07)); const kn = put(new THREE.Group(), 0, -0.6, 0); hip.add(kn); kn.add(limb(0.065, 0.55, m, 6, 0.06)); kn.add(put(rbox(0.13, 0.08, 0.15, dk, 0.02, 1), 0, -0.56, 0.02)); g.add(hip); legs.push({ hip, kn, ph: (x > 0 ? 0 : Math.PI) + (z > 0 ? 0 : Math.PI / 2) }); }
  g.userData.walk = (dist) => { const ph = (dist / 1.6) * Math.PI * 2; legs.forEach((l) => { const s = Math.sin(ph + l.ph); l.hip.rotation.x = -s * 0.45; l.kn.rotation.x = Math.max(0, Math.cos(ph + l.ph)) * 0.8; }); g.position.y = Math.abs(Math.sin(ph)) * 0.03; };
  return g;
}
export function cart(o = {}) {
  const cab = o.kind === 'cab', L = 5.2;
  return base(cab ? 'cab' : 'cart', L, { front: -0.9, rear: -0.9, track: 0.86 }, (b, ride) => {
    const wood = mat(cab ? 0x1c1c22 : 0x8a5a2a), dark = mat(0x5a3418), out = [];
    if (cab) { b.add(put(mesh(rboxGeo(1.5, 1.4, 1.9, 0.12, 1), wood), 0, 1.55, -0.8), put(mesh(rboxGeo(1.52, 0.5, 0.8, 0.04, 1), mat(0xe8c060, { emissive: 0x4a3a10, emissiveIntensity: 0.3 })), 0, 1.75, -0.8), put(rbox(1.62, 0.1, 2.15, wood, 0.04, 1), 0, 2.3, -0.8), put(rbox(0.9, 0.12, 0.6, dark, 0.03, 1), 0, 1.3, 0.35));
      for (const s of [-1, 1]) b.add(put(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 6), glow(0xffd080, 0.8)), s * 0.82, 1.9, 0.2)); }
    else { b.add(put(rbox(1.5, 0.5, 2.3, wood, 0.05, 1), 0, 1.05, -0.9), put(rbox(1.6, 0.08, 2.5, dark, 0.02, 1), 0, 0.78, -0.9)); for (let i = 0; i < 4; i++) b.add(put(rbox(1.52, 0.04, 0.04, dark, 0.01, 1), 0, 1.05 + 0.08, -1.9 + i * 0.66)); }
    for (const s of [-0.42, 0.42]) b.add(put(rbox(0.07, 0.07, 2.2, dark, 0.02, 1), s, 1.0, 0.9));
    const hz = put(horse(o.horse ?? 0x7a4a2a), 0, 0, 1.85); b.add(hz); b.parent && 0;
    const g0 = b; g0.userData.horse = hz;
    for (const x of [-0.86, 0.86]) { const w = wheel(0.72, 0.1); w.position.set(x, 0.72, -0.9); ride.add(w); out.push(w); const sp = w.userData.spin; for (let i = 0; i < 8; i++) { const k = put(new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.3, 0.05), mat(0x6a4020)), 0, 0, 0); k.rotation.x = (i / 8) * Math.PI; sp.add(k); } }
    return out;
  }, { box: { min: [-0.95, 0, -2.1], max: [0.95, 2.5, 3.2] } });
}
// hook de animação do cavalo
for (const k of ['cart']) void k;
const _cart = cart; export const cartV = (o = {}) => { const g = _cart(o); const hz = g.children[0].children[0].userData.horse; g.userData.anim = (t, p, dist) => hz && hz.userData.walk(dist); return g; };

// ---------- trânsito (flow) ----------
// opts: { lanes: [{ z, dir, n, speed, kinds, off, stops, seed, colors }], xmin, xmax, stops: [{ x, from, to, mirror }] }
export function flow(o = {}) {
  const g = new THREE.Group(), lanes = (o.lanes || [{ z: 2, dir: 1, n: 5, speed: 14 }, { z: -2, dir: -1, n: 5, speed: 14 }]).map((ln, li) => ({ ...ln, seed: ln.seed ?? li + 1 }));
  const MK = { car, sedan, hatch, van, truck, bus, cart: cartV, cab: (q) => cartV({ ...q, kind: 'cab' }) };
  const L = lanes.map((ln, li) => { const R = seeded(ln.seed * 13 + 5); const sim = idmLane(ln, o, null), vs = sim.cars.map((c, i) => { const v = MK[c.kind]({ color: (ln.colors || CAR_COLORS)[Math.floor(R() * (ln.colors || CAR_COLORS).length)], kind: c.kind === 'cab' ? 'cab' : undefined }); v.rotation.y = ln.dir > 0 ? Math.PI / 2 : -Math.PI / 2; v.position.z = ln.z; v.userData.label = `${c.kind} faixa ${li} #${i}`; g.add(v); return v; }); return { ln, sim, vs, obsSet: false }; });
  g.userData.vehicles = L.flatMap((l) => l.vs);
  if (o.clipX !== undefined) {   // diorama em corte: só desenha a parte do veículo com x < clipX (plano de corte), sem brotar inteiro
    const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), o.clipX); g.userData.clip = true;
    g.userData.vehicles.forEach((v) => v.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.clippingPlanes = [plane]; } }));
  }
  g.userData.update = (t, p = {}) => {
    for (const l of L) { if (!l.obsSet && p._obstacles) { const s2 = idmLane(l.ln, o, p._obstacles); l.sim = s2; l.obsSet = true; }
      const st = l.sim.at(t); st.forEach((c, i) => { const v = l.vs[i]; if (!v) return; v.userData.update(t, { x: c.x, dist: c.dist, acc: c.a }); v.userData.manualRide = false; }); }
  };
  return g;
}
Object.assign(REGISTRY.props, { car, sedan, hatch, van, truck, bus, cart: cartV, flow });
