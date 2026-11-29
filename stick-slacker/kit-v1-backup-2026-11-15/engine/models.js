// MODELAGEM do motor stick-slacker. Personagem "feijão": cabeça esférica creme grande + corpo de feijão branco (cinto e gravata opcionais), braços e pernas de traço preto fino,
// contorno escuro (casco invertido) em tudo. Cenários: cabine de elevador (madeira, grade dourada, piso xadrez, luminária), espaço estrelado, pôr do sol com silhuetas,
// fogueira noturna com vulcão, planta azul, fundo liso quente, cartão escuro. Contrato: REGISTRY.actors/props/scenes (ver main.js). 1 u = 1 m; frente = +Z.
import * as THREE from './lib/three.module.js';
import { tex, vgrad, checker, woodPanel, stars, blueprint, ground, tunic, face, rnd } from './tex.js';
export const C = { skin: 0xf2e8dc, body: 0xf6f4f2, ink: 0x1c1424, tie: 0xd8262e, gold: 0xd8a840, wood: 0x7a3418, green: 0x1f6a4a, obsidian: 0x1a1a24, straw: 0xd8a850, fire: 0xffb030 };
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.02, ...o });
const INK = new THREE.ShaderMaterial({ uniforms: { k: { value: 0.02 } }, side: THREE.BackSide, vertexShader: 'uniform float k; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * k, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.11,0.08,0.14,1.0); }' });
export function ink(mesh, k = 0.02) { const m = INK.clone(); m.uniforms = { k: { value: k } }; const o = new THREE.Mesh(mesh.geometry, m); mesh.add(o); return mesh; }
const M = (geo, c, k = 0.015, o) => { const m = new THREE.Mesh(geo, c && c.isMaterial ? c : std(c, o)); if (k) ink(m, k); return m; };
const put = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
export const box = (w, h, d, c, k, o) => M(new THREE.BoxGeometry(w, h, d), c, k ?? 0.012, o);
export const cyl = (a, b, h, c, s = 16, k, o) => M(new THREE.CylinderGeometry(a, b, h, s), c, k ?? 0.012, o);
export const sph = (r, c, s = 24, k, o) => M(new THREE.SphereGeometry(r, s, s / 2 | 0), c, k ?? 0.015, o);

// ---------- personagem feijão ----------
// opts: { scale, body:'white'|'tunic'|hex, tie, belt, hair:'black-long'|'none', headband, hat:'top', silhouette (tudo preto) }
// poses (graus): braço [frente, lado, cotovelo]; perna [quadril, joelho]
const P = {
  stand: { a: [[0, 12, 0], [0, -12, 0]], l: [[0, 0], [0, 0]], y: 0 },
  panic: { a: [[30, 70, 40], [30, -70, 40]], l: [[10, 20], [-10, 20]], y: 0.05 },
  float: { a: [[60, 50, 30], [100, -40, 20]], l: [[30, 50], [-20, 40]], y: 0.2 },
  spread: { a: [[0, 85, 10], [0, -85, 10]], l: [[0, 0], [0, 0]], y: 0, spreadL: 25 },
  hold: { a: [[60, 20, 80], [70, -20, 70]], l: [[0, 0], [0, 0]], y: 0 },
  raise: { a: [[0, 12, 0], [170, -10, 10]], l: [[0, 0], [0, 0]], y: 0 },
  crouch: { a: [[40, 30, 60], [40, -30, 60]], l: [[-50, 90], [-50, 90]], y: -0.35 },
};
export function bean(o = {}) {
  const S = o.scale || 1, root = new THREE.Group(), b = new THREE.Group(); b.scale.setScalar(S); root.add(b);
  const sil = !!o.silhouette, skinM = std(sil ? 0x0a0a10 : C.skin, { roughness: 0.75 }), inkM = std(sil ? 0x0a0a10 : C.ink),
    bodyM = sil ? std(0x0a0a10) : o.body === 'tunic' ? new THREE.MeshStandardMaterial({ map: tunic(), roughness: 0.7 }) : std(typeof o.body === 'number' ? o.body : C.body, { roughness: 0.7 });
  const hip = new THREE.Group(); hip.position.y = 0.62; b.add(hip);
  const torso = M(new THREE.SphereGeometry(0.3, 28, 18), bodyM, 0.02); torso.scale.set(0.95, 1.35, 0.85); torso.position.y = 0.32; hip.add(torso);
  if (o.belt !== false && !sil) { const belt = M(new THREE.TorusGeometry(0.27, 0.018, 6, 28), inkM, 0); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.85, 1); belt.position.y = 0.15; hip.add(belt); }
  if (o.tie && !sil) { const t = M(new THREE.ConeGeometry(0.06, 0.32, 4), C.tie, 0.008); t.rotation.x = Math.PI; t.position.set(0, 0.46, 0.25); t.rotation.z = 0.1; hip.add(t); hip.add(put(sph(0.04, C.tie, 10, 0.006), 0, 0.64, 0.23)); }
  const head = new THREE.Group(); head.position.y = 0.86; hip.add(head);
  const skull = M(new THREE.SphereGeometry(0.4, 36, 24), skinM, 0.022); skull.scale.set(1, 1.05, 0.95); skull.position.y = 0.36; head.add(skull);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace;
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false })); fp.position.set(0, 0.34, 0.385); head.add(fp); fp.visible = !sil;
  if (o.hair === 'black-long') { const hr = new THREE.Mesh(new THREE.SphereGeometry(0.415, 28, 16, 0, 6.283, 0, 1.05), std(0x14141c)); hr.position.y = 0.36; hr.rotation.x = -0.3; ink(hr, 0.016); head.add(hr); const back = M(new THREE.CylinderGeometry(0.4, 0.42, 0.55, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), 0x14141c, 0.012); back.position.y = 0.2; head.add(back); }
  if (o.headband) { const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.08, 28, 1, true), std(o.headband)); hb.position.y = 0.55; head.add(hb); }
  if (o.hat === 'top') { head.add(put(cyl(0.22, 0.22, 0.4, 0x14141c, 18), 0, 0.92, 0), put(cyl(0.34, 0.34, 0.03, 0x14141c, 18), 0, 0.72, 0)); }
  const line = (len) => { const g = new THREE.Group(); const m = M(new THREE.CylinderGeometry(0.022, 0.022, len, 6), inkM, 0); m.position.y = -len / 2; g.add(m); return g; };
  const arm = (s) => { const sh = new THREE.Group(); sh.position.set(s * 0.26, 0.55, 0); hip.add(sh); const u = line(0.3); sh.add(u); const el = new THREE.Group(); el.position.y = -0.3; u.add(el); const lo = line(0.3); el.add(lo); lo.add(put(M(new THREE.SphereGeometry(0.045, 10, 6), skinM, 0.01), 0, -0.32, 0)); return { sh, el }; };
  const leg = (s) => { const hp = new THREE.Group(); hp.position.set(s * 0.12, 0.0, 0); hip.add(hp); const u = line(0.32); hp.add(u); const kn = new THREE.Group(); kn.position.y = -0.32; u.add(kn); const lo = line(0.3); kn.add(lo); lo.add(put(M(new THREE.BoxGeometry(0.1, 0.04, 0.16), inkM, 0), 0, -0.31, 0.04)); return { hp, kn }; };
  const A = [arm(-1), arm(1)], L = [leg(-1), leg(1)];
  let cur = 'stand', from = P.stand, t0 = 0, key = '';
  const pose = (anim, t, p = {}) => {
    const T = P[anim] || P.stand; if (anim !== cur) { from = P[cur] || P.stand; cur = anim; t0 = t; }
    const k = Math.min(1, (t - t0) / 0.25), e = 1 - Math.pow(1 - k, 3), lp = (a, c) => a + (c - a) * e, wob = anim === 'float' ? Math.sin(t * 1.6) * 6 : anim === 'panic' ? Math.sin(t * 14) * 10 : 0;
    for (let i = 0; i < 2; i++) { const a = from.a[i].map((v, j) => lp(v, T.a[i][j])); A[i].sh.rotation.set(-a[0] * D + wob * D, 0, -a[1] * D); A[i].el.rotation.x = -a[2] * D; const l = from.l[i].map((v, j) => lp(v, T.l[i][j])); L[i].hp.rotation.set(-l[0] * D, 0, (i ? -1 : 1) * (T.spreadL || 0) * D * e); L[i].kn.rotation.x = l[1] * D; }
    hip.position.y = 0.62 + lp(from.y, T.y) + Math.sin(t * 2) * 0.008 + (anim === 'float' ? Math.sin(t * 1.3) * 0.05 : 0); head.rotation.z = (p.tilt || 0) * D; head.rotation.x = (p.nod || 0) * D;
    const nk = [p.eyes, p.mouth, p.brow, p.sweat, p.worry, p.blush, p.look].join('|'); if (nk !== key && !sil) { key = nk; face(cv.getContext('2d'), p); ft.needsUpdate = true; }
    root.userData.anchors = { head: V(0, 2.25 * S, 0), face: V(0, 1.85 * S, 0.3), chest: V(0, 1.25 * S, 0.25), hand: V(0.45 * S, 1.0 * S, 0.2) };
  };
  return { root, pose };
}

// ---------- objetos ----------
export function obsidianSword(o = {}) { // remo de madeira com dentes de vidro vulcânico (lâminas triangulares dos 2 lados)
  const g = new THREE.Group(), L = o.len || 1.1; g.add(put(box(0.14, L, 0.04, 0x3a2418), 0, L / 2, 0), put(cyl(0.03, 0.03, 0.35, 0x2a1a10, 8), 0, -0.17, 0));
  for (let i = 0; i < (o.teeth ?? 9); i++) for (const s of [-1, 1]) { const t = M(new THREE.ConeGeometry(0.045, 0.12, 3), std(C.obsidian, { roughness: 0.15, metalness: 0.3 }), 0.006); t.rotation.z = -s * Math.PI / 2; t.position.set(s * 0.12, 0.12 + i * (L - 0.15) / 8, 0); t.scale.z = 0.3; g.add(t); }
  g.userData.anchors = { edge: V(0.13, L * 0.6, 0), tip: V(0, L, 0) }; return g;
}
export function gauge(o = {}) { const g = new THREE.Group(); const d = M(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 32), 0xf4ecd8, 0.015); d.rotation.x = Math.PI / 2; g.add(d); const ring = M(new THREE.TorusGeometry(0.35, 0.035, 8, 32), C.gold, 0); g.add(ring); const n = put(box(0.02, 0.28, 0.02, 0xc82020, 0.004), 0, 0.12, 0.04); const pv = new THREE.Group(); pv.add(n); pv.position.z = 0.03; g.add(pv); g.userData.update = (t, p = {}) => { pv.rotation.z = -((p.gauge ?? 0.5) * 240 - 120) * D; }; return g; }
export function cup(o = {}) { const g = new THREE.Group(); g.add(cyl(0.07, 0.055, 0.18, 0xf2ece0, 14), put(cyl(0.075, 0.075, 0.04, 0x6a3a1a, 14), 0, 0.03, 0)); g.userData.update = (t) => { g.rotation.z = Math.sin(t * 1.4) * 0.6; g.rotation.x = t * 0.8; }; return g; }
export function tag(o = {}) { const g = new THREE.Group(); const cv = tex(256, 192, (c) => { c.fillStyle = '#ffd23c'; c.beginPath(); c.moveTo(40, 0); c.lineTo(216, 0); c.lineTo(256, 40); c.lineTo(256, 192); c.lineTo(0, 192); c.lineTo(0, 40); c.closePath(); c.fill(); c.strokeStyle = '#8a6a10'; c.lineWidth = 6; c.stroke(); c.textAlign = 'center'; c.fillStyle = '#222'; c.font = 'bold 30px Arial'; (o.lines || ['FOLDED', '1,000,000', 'TIMES']).forEach((l, i) => { c.fillStyle = i === 1 ? '#c82020' : '#222'; c.fillText(l, 128, 70 + i * 40); }); });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ map: cv, transparent: true, side: THREE.DoubleSide })); card.position.y = -0.45; const str = put(cyl(0.006, 0.006, 0.3, 0xc82020, 4, 0), 0, -0.1, 0); const piv = new THREE.Group(); piv.add(card, str); g.add(piv);
  g.userData.update = (t) => { piv.rotation.z = Math.sin(t * 2 * Math.PI / 2.0) * 3 * D; }; return g; }   // k6: ±3°, período 2 s
export function strip(o = {}) { return box(o.w || 2.2, o.h || 0.22, 0.05, o.color ?? 0xe8eaf2, 0.012); }
export function fireWall(o = {}) { const g = new THREE.Group(), n = o.n || 9, ms = []; for (let i = 0; i < n; i++) { const h = 1.5 + rnd() * 2.5; const c = new THREE.Mesh(new THREE.ConeGeometry(0.35 + rnd() * 0.3, h, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffc040 : 0xff9a20 })); c.position.set((i - n / 2) * 0.55, h / 2, -rnd() * 0.6); c.userData.h = h; g.add(c); ms.push(c); } g.add(put(new THREE.PointLight(0xffa040, 4, 18, 1.4), 0, 1.5, 1.5)); g.userData.update = (t) => ms.forEach((c, i) => { c.scale.y = 1 + 0.18 * Math.sin(t * 7 + i * 1.7); c.position.y = c.userData.h * c.scale.y / 2; }); return g; }
export function strawBeast(o = {}) { const g = new THREE.Group(), st = std(C.straw, { roughness: 0.95 }); g.add(put(M(new THREE.CapsuleGeometry(0.6, 1.6, 6, 12), st, 0.02), 0, 1.4, 0)).rotation.z = Math.PI / 2; for (const [x, z] of [[-0.8, 0.3], [0.8, 0.3], [-0.8, -0.3], [0.8, -0.3], [0, 0.3], [0, -0.3]]) g.add(put(cyl(0.09, 0.09, 1.0, 0x2a1a10, 8), x, 0.5, z)); const hd = M(new THREE.CapsuleGeometry(0.28, 0.5, 6, 10), st, 0.02); hd.rotation.z = 1.0; hd.position.set(1.5, 2.0, 0); g.add(hd); for (const r of [-0.4, 0.2, 0.8]) { const band = M(new THREE.TorusGeometry(0.62, 0.04, 6, 24), 0x4a2a14, 0); band.rotation.y = Math.PI / 2; band.position.set(r, 1.4, 0); g.add(band); } return g; }
export function rider(o = {}) { const g = new THREE.Group(), k = std(0x0a0a10); const horse = M(new THREE.CapsuleGeometry(0.4, 1.2, 6, 12), k, 0); horse.rotation.z = Math.PI / 2; horse.position.y = 1.3; g.add(horse); for (const [x, a] of [[-0.6, 0.3], [-0.4, -0.2], [0.5, 0.25], [0.7, -0.3]]) { const leg = put(box(0.1, 1.0, 0.1, k, 0), x, 0.5, 0); leg.rotation.z = a; g.add(leg); } const neck = put(box(0.3, 0.9, 0.25, k, 0), 1.0, 1.8, 0); neck.rotation.z = -0.5; g.add(neck); g.add(put(box(0.55, 0.25, 0.22, k, 0), 1.35, 2.2, 0)); g.add(put(M(new THREE.CapsuleGeometry(0.16, 0.5, 4, 8), k, 0), -0.1, 2.0, 0), put(sph(0.16, k, 12, 0), -0.1, 2.5, 0), put(cyl(0.12, 0.12, 0.25, k, 10, 0), -0.1, 2.72, 0)); const lance = put(cyl(0.02, 0.02, 3, k, 6, 0), 0.4, 2.6, 0); lance.rotation.z = -0.5; g.add(lance); g.userData.update = (t, p = {}) => { g.position.y = Math.abs(Math.sin(t * (p.gallop ?? 0) * 6)) * 0.12; }; return g; }

// ---------- cenários ----------
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);

// ---------- lago: céu de fim de tarde, água azul ondulando, margem gramada com árvores ----------
function lago() {
  const g = new THREE.Group(); const sky = plane(160, 90, new THREE.MeshBasicMaterial({ map: vgrad([[0, '#4a7ad8'], [0.55, '#9cc8f0'], [1, '#f8dca8']]) })); sky.position.set(0, 20, -60); g.add(sky);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(200, 200, 50, 50), std(0x2a6ad0, { roughness: 0.2, metalness: 0.15 })); water.rotation.x = -Math.PI / 2; g.add(water);
  const shore = plane(200, 60, std(0x3f9a3a)); shore.rotation.x = -Math.PI / 2; shore.position.set(0, 0.03, 34); g.add(shore);
  const far = plane(200, 40, std(0x3f9a3a)); far.rotation.x = -Math.PI / 2; far.position.set(0, 0.03, -44); g.add(far);
  for (let i = 0; i < 16; i++) { const t = new THREE.Group(); t.add(put(cyl(0.2, 0.25, 2.2, 0x6a3a1a), 0, 1.1, 0)); t.add(put(sph(1.4, i % 2 ? 0x2f8a3a : 0x3fa04a), 0, 3, 0)); t.position.set(-45 + i * 6 + rnd() * 2, 0, -26 - rnd() * 6); g.add(t); }
  const pos = water.geometry.attributes.position, base = Float32Array.from(pos.array);
  return { g, bg: 0x9cc8f0, update: (t) => { for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 2] = base[i * 3 + 2] + Math.sin(base[i * 3] * 0.5 + t * 1.8) * 0.04 + Math.cos(base[i * 3 + 1] * 0.6 + t * 1.3) * 0.03; pos.needsUpdate = true; } };
}
// ---------- basilisco: lagarto verde de crista, corre em pé (p.run 0..1) ----------
export function basilisco(o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const G = 0x4aa83a, Dk = 0x2a7a2a;
  const tr = sph(0.18, G); tr.scale.set(1.6, 0.9, 0.9); tr.position.set(0, 0.42, 0); body.add(tr);
  const head = sph(0.11, G); head.scale.set(1.4, 0.9, 0.9); head.position.set(0.32, 0.56, 0); body.add(head);
  for (const z of [0.07, -0.07]) { body.add(put(sph(0.04, 0xffffff, 12, 0.005), 0.38, 0.62, z)); body.add(put(sph(0.02, 0x111111, 8, 0), 0.41, 0.62, z * 1.3)); }
  for (let i = 0; i < 5; i++) body.add(put(box(0.07, 0.14 - i * 0.02, 0.02, Dk), 0.22 - i * 0.11, 0.62, 0));
  const tail = cyl(0.07, 0.01, 0.9, G, 10); tail.rotation.z = Math.PI / 2 + 0.25; tail.position.set(-0.6, 0.32, 0); body.add(tail);
  const legs = []; for (const z of [0.09, -0.09]) { const L = new THREE.Group(); L.position.set(-0.02, 0.38, z); L.add(put(cyl(0.025, 0.02, 0.36, Dk, 8), 0, -0.18, 0)); L.add(put(box(0.15, 0.02, 0.08, Dk), 0.04, -0.36, 0)); body.add(L); legs.push(L); }
  body.rotation.z = 0.35;
  g.userData.anchors = { head: V(0.32, 0.7, 0), feet: V(0, 0.02, 0) };
  g.userData.update = (t, p = {}) => { const r = p.run ?? 1; legs.forEach((L, i) => { L.rotation.z = Math.sin(t * 24 + i * Math.PI) * 1.1 * r; }); body.position.y = Math.abs(Math.sin(t * 24)) * 0.04 * r; };
  return g;
}
// ---------- respingo: anéis e gotas animados ----------
export function respingo(o = {}) {
  const g = new THREE.Group(), rings = [], drops = [];
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 24), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true })); r.rotation.x = Math.PI / 2; r.position.y = 0.03; g.add(r); rings.push(r); }
  for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(d); drops.push(d); }
  g.userData.update = (t) => { const k = o.size ?? 1;
    rings.forEach((r, i) => { const u = (t * 1.4 + i / 3) % 1; r.scale.setScalar((0.4 + u * 2.4) * k); r.material.opacity = 1 - u; });
    drops.forEach((d, i) => { const u = (t * 2 + i / 14) % 1, a = i * 2.4; d.position.set(Math.cos(a) * u * 0.6 * k, Math.sin(u * Math.PI) * 0.7 * k, Math.sin(a) * u * 0.6 * k); }); };
  return g;
}
// ---------- pé (diagrama): sola creme com tornozelo preto ----------
export function pe(o = {}) { const g = new THREE.Group(); const s = sph(0.3, C.skin); s.scale.set(1.8, 0.45, 0.9); g.add(s); g.add(put(cyl(0.08, 0.08, 1.2, C.ink, 12), -0.25, 0.6, 0)); g.userData.anchors = { sole: V(0, -0.15, 0) }; return g; }
// ---------- bolha de ar (diagrama): cavidade branca translúcida que cresce e fecha (p.open 0..1) ----------
export function bolha(o = {}) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); g.add(b);
  g.userData.anchors = { center: V(0, -0.3, 0) }; g.userData.update = (t, p = {}) => { const k = Math.max(0.01, p.open ?? 1); b.scale.set(k, k * 1.4, k); }; return g; }
export const REGISTRY = {
  actors: { bean },
  props: { basilisco, respingo, pe, bolha, obsidianSword, gauge, cup, tag, strip, fireWall, strawBeast, rider, box: (o) => box(...(o.size || [1, 1, 1]), o.color ?? 0xcccccc), sphere: (o) => sph(o.r || 0.3, o.color ?? 0xffffff) },
  scenes: {
    elevator: () => { const g = new THREE.Group(); const fl = plane(2.4, 2.4, new THREE.MeshStandardMaterial({ map: checker(), roughness: 0.5 })); fl.rotation.x = -Math.PI / 2; g.add(fl); const wp = woodPanel(); for (const [x, ry] of [[-1.2, Math.PI / 2], [1.2, -Math.PI / 2]]) { const w = plane(2.4, 3, new THREE.MeshStandardMaterial({ map: wp, roughness: 0.5 })); w.position.set(x, 1.5, 0); w.rotation.y = ry; g.add(w); } const back = plane(2.4, 3, new THREE.MeshStandardMaterial({ map: wp, roughness: 0.5 })); back.position.set(0, 1.5, -1.2); g.add(back);
      for (let i = 0; i < 9; i++) { const r = put(box(0.03, 2.2, 0.03, C.gold, 0, { metalness: 0.6, roughness: 0.3 }), -0.9 + i * 0.22, 1.2, -1.15); r.rotation.z = (i % 2 ? 1 : -1) * 0.35; g.add(r); } const ceil = plane(2.4, 2.4, std(0xe8dcc0)); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3; g.add(ceil); g.add(put(sph(0.28, 0xfff4d0, 20, 0, { emissive: 0xffe8b0, emissiveIntensity: 0.9 }), 0, 2.95, 0)); g.add(put(new THREE.PointLight(0xffd890, 3, 8, 1.5), 0, 2.6, 0.3)); return { g, bg: 0x2a1a10 }; },
    space: () => { const g = new THREE.Group(); const s = plane(60, 100, new THREE.MeshBasicMaterial({ map: stars() })); s.position.z = -20; g.add(s); const glow = put(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })), 0, -36, -30); g.add(glow); return { g, bg: 0x0a1440 }; },
    sunset: () => { const g = new THREE.Group(); const sky = plane(80, 80, new THREE.MeshBasicMaterial({ map: vgrad([[0, '#c88a2a'], [0.5, '#f0c050'], [1, '#e0a040']]) })); sky.position.z = -30; g.add(sky); const sun = put(new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })), 0, 6, -25); g.add(sun); const halo = put(new THREE.Mesh(new THREE.CircleGeometry(13, 48), new THREE.MeshBasicMaterial({ color: 0xfad888, transparent: true, opacity: 0.6 })), 0, 6, -25.1); g.add(halo); const gr = plane(200, 200, std(0x8a5418)); gr.rotation.x = -Math.PI / 2; g.add(gr); return { g, bg: 0xe0a040 }; },
    bonfire: () => { const g = new THREE.Group(); const sky = plane(120, 80, new THREE.MeshBasicMaterial({ map: vgrad([[0, '#0e1a6a'], [0.6, '#1e2c9a'], [1, '#3a3aa0']]) })); sky.position.z = -40; g.add(sky); const v = put(M(new THREE.ConeGeometry(14, 12, 6), 0x2a3a90, 0), 6, 4, -34); g.add(v); g.add(put(M(new THREE.ConeGeometry(1.2, 1.2, 6), 0xff8a20, 0, { emissive: 0xff6a10 }), 6, 10, -34)); const gr = plane(200, 200, new THREE.MeshStandardMaterial({ map: ground('#6a3a24', 'rgba(255,190,120,0.1)'), roughness: 0.95 })); gr.rotation.x = -Math.PI / 2; g.add(gr); return { g, bg: 0x1e2c9a }; },
    blueprint: () => { const g = new THREE.Group(); const b = plane(30, 50, new THREE.MeshBasicMaterial({ map: blueprint() })); b.position.z = -1; g.add(b); return { g, bg: 0x2050b0, flat: true }; },
    warm: () => { const g = new THREE.Group(); const b = plane(40, 60, new THREE.MeshBasicMaterial({ map: vgrad([[0, '#f6d8a0'], [1, '#d89a68']]) })); b.position.z = -4; g.add(b); const fl = plane(60, 60, std(0xc8885a)); fl.rotation.x = -Math.PI / 2; g.add(fl); return { g, bg: 0xf0c890 }; },
    lago,
    card: () => ({ g: new THREE.Group(), bg: 0x080616, flat: true }),
  },
};
