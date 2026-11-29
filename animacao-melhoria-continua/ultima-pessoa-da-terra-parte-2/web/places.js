// CENÁRIOS v2 (KIT = 2) do motor animacao-melhoria-continua: lugares vastos em três planos (frente: calçada e objetos; meio: via e ação;
// fundo: quarteirões, morros, horizonte e nuvens), texturas pintadas (asfalto com remendos, lajotas, grama, paralelepípedo, pedra romana),
// casas com fachada (janelas com moldura e peitoril, porta, telhado com beiral, chaminé), prédios, postes, árvores, bancos, lixeiras,
// pedestres andando ao fundo. Cada cenário devolve { g, bg, ground(x, z), update(t), light?, fog? }.
// Convenção da rua: pista ao longo de X, centrada em z = 0; câmera normalmente em +Z; calçada a 0,18 m (meio-fio de verdade).
import * as THREE from './lib/three.module.js';
import { D, V, mat, mesh, put, grp, rbox, rboxGeo, taper, cyl, ico, glow, ctex, seeded, shade, hex } from './geo.js';
import { REGISTRY } from './models.js';
import { boneco } from './chars.js';
import './vehicles.js';

const CURB = 0.18;
// ---------- texturas ----------
const asphaltTex = (rep) => ctex('asphalt' + rep, 512, 512, (g, w, h) => { const R = seeded(11); g.fillStyle = '#3a3c44'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const v = 50 + R() * 30 | 0; g.fillStyle = `rgba(${v},${v},${v + 6},0.5)`; g.fillRect(R() * w, R() * h, 2, 2); }
  for (let i = 0; i < 7; i++) { g.fillStyle = R() > 0.5 ? 'rgba(20,20,26,0.35)' : 'rgba(90,90,96,0.25)'; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x + (R() - 0.3) * 90, y + (R() - 0.3) * 60); g.fill(); }
  g.strokeStyle = 'rgba(16,16,20,0.55)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (R() - 0.5) * 30; y += R() * 14; g.lineTo(x, y); } g.stroke(); } }, { rep: [rep, 1] });
const tileTex = (rep, c = '#d8d2c4') => ctex('tile' + rep + c, 256, 256, (g, w, h) => { const R = seeded(3); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = (R() - 0.5) * 16; g.fillStyle = `rgba(${128 + v},${120 + v},${100 + v},0.12)`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } g.strokeStyle = 'rgba(90,80,64,0.45)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, { rep });
const grassTex = (rep, c = '#8cc84a') => ctex('grass' + rep + c, 256, 256, (g, w, h) => { const R = seeded(5); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = R() > 0.5 ? 'rgba(70,140,40,0.35)' : 'rgba(180,220,110,0.3)'; g.fillRect(R() * w, R() * h, 2, 4 + R() * 4); } }, { rep });
const cobbleTex = (rep) => ctex('cobble' + rep, 256, 256, (g, w, h) => { const R = seeded(7); g.fillStyle = '#3e3a36'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) { const v = 96 + R() * 46 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 12})`; g.beginPath(); g.roundRect(x * 30 + (y % 2) * 15 + 1, y * 16 + 1, 27, 13, 4); g.fill(); } }, { rep });
const romanTex = (rep) => ctex('roman' + rep, 256, 256, (g, w, h) => { const R = seeded(9); g.fillStyle = '#4a4a50'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const cx = R() * w, cy = R() * h, r = 18 + R() * 16, v = 100 + R() * 40 | 0; g.fillStyle = `rgb(${v},${v},${v + 6})`; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + R() * 0.4; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9); } g.fill(); } }, { rep });
const brickTex = (rep, c) => ctex('brick' + rep + c, 128, 128, (g, w, h) => { const R = seeded(2); g.fillStyle = '#c8bca8'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const col = new THREE.Color(c).offsetHSL(0, 0, (R() - 0.5) * 0.08); g.fillStyle = '#' + col.getHexString(); g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); g.fillRect(x * 32 + (y % 2) * 16 - 31, y * 16 + 1, 30, 14); } }, { rep });

// ---------- objetos de cenário ----------
export function tree2(o = {}) { const R = seeded(o.seed ?? 1), s = o.s || 1, g = new THREE.Group(), k = o.kind || 'round';
  const trunk = mesh(taper(new THREE.CylinderGeometry(0.13, 0.13, 1.6, 7), 0.7, 0.7, 1.1, 1.1), 0x7a4a2a); trunk.position.y = 0.8; g.add(trunk);
  if (k === 'pine') for (let i = 0; i < 4; i++) g.add(put(mesh(new THREE.ConeGeometry(1.05 - i * 0.22, 1.1, 7), [0x2a7a3a, 0x2f8a40][i % 2]), 0, 1.5 + i * 0.62, 0));
  else { const greens = [0x3a9a3a, 0x4aaa44, 0x2f8a3a, 0x5ab84a]; for (let i = 0; i < 5; i++) { const r = (0.55 + R() * 0.35) * (i ? 0.85 : 1.15); g.add(put(ico(r, greens[i % 4], 1), i ? (R() - 0.5) * 1.1 : 0, 2.0 + (i ? R() * 0.9 : 0.3), i ? (R() - 0.5) * 1.0 : 0)); } }
  g.scale.setScalar(s); g.userData.solidBox = { min: [-0.2, 0, -0.2], max: [0.2, 1.8, 0.2] }; return g; }
export function bush(o = {}) { const R = seeded(o.seed ?? 2), g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(put(ico(0.35 + R() * 0.2, [0x3a9a3a, 0x4aaa44, 0x2f8a3a][i % 3], 1), (R() - 0.5) * 0.8, 0.3, (R() - 0.5) * 0.5)); g.scale.setScalar(o.s || 1); return g; }
export function cloud2(o = {}) { const R = seeded(o.seed ?? 4), g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xb8c4d8, emissiveIntensity: 0.55, roughness: 1, flatShading: true });
  const n = 4 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const r = 1.0 + R() * 0.8; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); c.position.set((i - n / 2) * 1.2 + R() * 0.4, (R() - 0.3) * 0.6, (R() - 0.5) * 0.8); c.scale.y = 0.8; g.add(c); } g.scale.setScalar(o.s || 1); return g; }
export function lampPost(o = {}) { const g = new THREE.Group(), m = mat(0x3a3e46, { metalness: 0.4, roughness: 0.5 }); g.add(put(cyl(0.12, 0.16, 0.3, m, 8), 0, 0.15, 0), put(cyl(0.06, 0.08, 4.6, m, 8), 0, 2.45, 0));
  const arm = put(rbox(0.06, 0.06, 1.1, m, 0.02, 1), 0, 4.7, (o.dir ?? 1) * 0.5); g.add(arm); g.add(put(mesh(taper(rboxGeo(0.34, 0.14, 0.6, 0.05, 1), 0.7, 0.8, 1, 1), m), 0, 4.66, (o.dir ?? 1) * 1.0), put(rbox(0.26, 0.03, 0.5, 0xfff6d8, 0.01, 1, { emissive: 0xfff0c0, emissiveIntensity: o.on ? 1.5 : 0.25 }), 0, 4.58, (o.dir ?? 1) * 1.0));
  g.userData.solidBox = { min: [-0.12, 0, -0.12], max: [0.12, 4.8, 0.12] }; return g; }
export function gasLamp() { const g = new THREE.Group(), m = mat(0x1a1a1e, { metalness: 0.4 }); g.add(put(cyl(0.12, 0.16, 0.4, m, 8), 0, 0.2, 0), put(cyl(0.05, 0.07, 3.0, m, 8), 0, 1.9, 0), put(mesh(taper(rboxGeo(0.34, 0.5, 0.34, 0.03, 1), 1.25, 1.25, 0.8, 0.8), glow(0xffd890, 0.7)), 0, 3.6, 0), put(mesh(new THREE.ConeGeometry(0.32, 0.28, 4), m), 0, 4.0, 0)).children[3].rotation.y = Math.PI / 4; g.userData.solidBox = { min: [-0.1, 0, -0.1], max: [0.1, 4, 0.1] }; return g; }
export function bench() { const g = new THREE.Group(), w = mat(0x9a6a3a), m = mat(0x2a2c34); for (let i = 0; i < 3; i++) g.add(put(rbox(1.6, 0.05, 0.12, w, 0.02, 1), 0, 0.46, -0.12 + i * 0.13)); for (let i = 0; i < 2; i++) g.add(put(rbox(1.6, 0.12, 0.04, w, 0.02, 1), 0, 0.68 + i * 0.16, -0.24)); for (const x of [-0.7, 0.7]) g.add(put(rbox(0.06, 0.46, 0.4, m, 0.02, 1), x, 0.23, -0.05)); return g; }
export function bin() { const g = new THREE.Group(); g.add(put(mesh(taper(new THREE.CylinderGeometry(0.24, 0.24, 0.8, 10), 1, 1, 0.85, 0.85), 0x2a8a4a), 0, 0.4, 0), put(cyl(0.26, 0.26, 0.06, 0x1a5a2a, 10), 0, 0.82, 0)); return g; }
export function hydrant() { const g = new THREE.Group(), r = mat(0xd82a2a, { roughness: 0.5 }); g.add(put(cyl(0.12, 0.14, 0.55, r, 8), 0, 0.28, 0), put(mesh(new THREE.SphereGeometry(0.13, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), r), 0, 0.55, 0)); for (const s of [-1, 1]) g.add(put(cyl(0.05, 0.05, 0.12, r, 6), s * 0.14, 0.38, 0)).rotation.z = Math.PI / 2; return g; }
export function sign(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.04, 0.04, 2.4, 0x8a8a90, 6), 0, 1.2, 0)); const p = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, o.shape === 'tri' ? 3 : 16), o.color ?? 0x2a6ae0); p.rotation.x = Math.PI / 2; p.position.set(0, 2.3, 0.03); g.add(p); return g; }
// casa com fachada: corpo chanfrado, janelas com moldura + vidro + peitoril, porta com batente, telhado de duas águas com beiral, chaminé
export function house2(o = {}) { const R = seeded(o.seed ?? 1), w = o.w || 6, d = o.d || 5, h = o.h || 3.0, g = new THREE.Group();
  const wall = mat(o.wall ?? 0xf2e2a0, { roughness: 0.9 }), trim = mat(0xffffff), roofM = mat(o.roof ?? 0xd8482a, { roughness: 0.8 }), glass = new THREE.MeshStandardMaterial({ color: 0x5aa8c8, roughness: 0.1, metalness: 0.3, flatShading: true });
  g.add(put(rbox(w, h, d, wall, 0.06, 1), 0, h / 2, 0), put(rbox(w + 0.08, 0.3, d + 0.08, shade(o.wall ?? 0xf2e2a0, -0.15), 0.04, 1), 0, 0.15, 0));
  const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.35, 0); shape.lineTo(0, h * 0.55); shape.lineTo(w / 2 + 0.35, 0); shape.lineTo(-w / 2 - 0.35, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d + 0.6, bevelEnabled: false }), roofM); roof.position.set(0, h, -d / 2 - 0.3); roof.castShadow = roof.receiveShadow = true; g.add(roof);
  g.add(put(rbox(w + 0.75, 0.08, 0.1, shade(o.roof ?? 0xd8482a, -0.12), 0.02, 1), 0, h + 0.02, d / 2 + 0.3));
  if (R() > 0.35) g.add(put(rbox(0.5, 1.2, 0.5, shade(o.wall ?? 0xf2e2a0, -0.2), 0.04, 1), w * 0.25, h + h * 0.45, -d * 0.1));
  const win = (x, y) => { g.add(put(rbox(1.0, 1.0, 0.08, trim, 0.02, 1), x, y, d / 2 + 0.02), put(mesh(rboxGeo(0.84, 0.84, 0.06, 0.01, 1), glass), x, y, d / 2 + 0.05), put(rbox(0.04, 0.84, 0.07, trim, 0.01, 1), x, y, d / 2 + 0.07), put(rbox(0.84, 0.04, 0.07, trim, 0.01, 1), x, y, d / 2 + 0.07), put(rbox(1.15, 0.08, 0.2, trim, 0.02, 1), x, y - 0.55, d / 2 + 0.1)); if (o.shutters) for (const s of [-1, 1]) g.add(put(rbox(0.36, 1.0, 0.05, o.shutters, 0.02, 1), x + s * 0.72, y, d / 2 + 0.04)); };
  const doorX = (R() - 0.5) * (w - 3);
  g.add(put(rbox(1.1, 2.1, 0.1, trim, 0.02, 1), doorX, 1.05 + 0.3, d / 2 + 0.02), put(rbox(0.9, 1.95, 0.08, o.door ?? [0x8a4a2a, 0x2a6a8a, 0xc8382a, 0x3a7a4a][Math.floor(R() * 4)], 0.02, 1), doorX, 1.0 + 0.3, d / 2 + 0.06), put(mesh(new THREE.SphereGeometry(0.05, 6, 4), mat(0xd8b850)), doorX + 0.3, 1.25, d / 2 + 0.12), put(rbox(1.5, 0.15, 0.6, 0xb8b0a0, 0.03, 1), doorX, 0.08, d / 2 + 0.3));
  for (const x of [-w / 2 + 1.1, w / 2 - 1.1]) if (Math.abs(x - doorX) > 1.3) win(x, 1.75);
  if (o.awning) { const a = mesh(rboxGeo(1.6, 0.06, 0.8, 0.02, 1), o.awning); a.rotation.x = 0.35; a.position.set(doorX, 2.65, d / 2 + 0.4); g.add(a); }
  g.userData.solidBox = { min: [-w / 2, 0, -d / 2], max: [w / 2, h + h * 0.55, d / 2] }; return g; }
// prédio de 3–8 andares: térreo com loja e toldo listrado, janelas em grade, platibanda, caixas de ar
export function building(o = {}) { const R = seeded(o.seed ?? 3), w = o.w || 8, d = o.d || 7, fl = o.floors || 4, fh = 3.0, h = fl * fh, g = new THREE.Group(), wall = mat(o.wall ?? 0xd8c8b0, { roughness: 0.9 }), glass = new THREE.MeshStandardMaterial({ color: 0x4a7a9a, roughness: 0.12, metalness: 0.35, flatShading: true }), frame = mat(shade(o.wall ?? 0xd8c8b0, -0.25));
  g.add(put(rbox(w, h, d, wall, 0.05, 1), 0, h / 2, 0), put(rbox(w + 0.2, 0.5, d + 0.2, shade(o.wall ?? 0xd8c8b0, -0.1), 0.04, 1), 0, h + 0.25, 0));
  const n = Math.max(2, Math.floor(w / 2));
  for (let f = 1; f < fl; f++) for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n), y = f * fh + 1.5; g.add(put(rbox(1.2, 1.5, 0.06, frame, 0.02, 1), x, y, d / 2 + 0.01), put(mesh(rboxGeo(1.05, 1.35, 0.05, 0.01, 1), glass), x, y, d / 2 + 0.04)); }
  g.add(put(mesh(rboxGeo(w - 1, 2.0, 0.05, 0.02, 1), glass), 0, 1.3, d / 2 + 0.03));
  const stripes = ctex('aw' + (o.awning ?? 0xe84a3a), 64, 8, (q) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#ffffff' : hex(o.awning ?? 0xe84a3a); q.fillRect(i * 8, 0, 8, 8); } });
  const aw = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.06, 1.2), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.8 })); aw.rotation.x = 0.3; aw.position.set(0, 2.75, d / 2 + 0.55); aw.castShadow = true; g.add(aw);
  for (let i = 0; i < 2; i++) g.add(put(rbox(0.9, 0.6, 0.7, 0xb8bcc4, 0.04, 1), (R() - 0.5) * (w - 2), h + 0.8, (R() - 0.5) * (d - 2)));
  g.userData.solidBox = { min: [-w / 2, 0, -d / 2], max: [w / 2, h + 0.5, d / 2] }; return g; }
function mountains2(g, z = -150, c = 0x8a9ab4, n = 8, snow = true) { const R = seeded(77); for (let i = 0; i < n; i++) { const hgt = 30 + R() * 22, r = 26 + R() * 14, x = -170 + i * (340 / (n - 1)) + (R() - 0.5) * 20; const m = new THREE.Mesh(new THREE.ConeGeometry(r, hgt, 6), mat(c, { roughness: 1 })); m.position.set(x, hgt / 2 - 2, z - R() * 30); m.rotation.y = R() * 3; g.add(m); if (snow) { const s = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, hgt * 0.3, 6), mat(0xf4f6fa, { roughness: 1 })); s.position.set(x, hgt - 2 - hgt * 0.15 + 0.3, m.position.z); s.rotation.y = m.rotation.y; g.add(s); } } }
function hills(g, z = -80, c = 0x6ab84a) { const R = seeded(55); for (let i = 0; i < 9; i++) { const r = 14 + R() * 12, m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, { roughness: 1 })); m.scale.y = 0.45; m.position.set(-130 + i * 32 + R() * 10, -0.5, z - R() * 25); g.add(m); } }
const skyDome = (top = '#3a84e8', hor = '#d8ecff') => new THREE.Mesh(new THREE.SphereGeometry(400, 24, 14), new THREE.MeshBasicMaterial({ map: ctex('sky' + top + hor, 4, 256, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.5, top); gr.addColorStop(0.62, hor); gr.addColorStop(1, hor); q.fillStyle = gr; q.fillRect(0, 0, w, h); }), side: THREE.BackSide, fog: false, depthWrite: false }));
const planeY = (w, d, m, y = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.y = y; p.receiveShadow = true; return p; };
function cloudsRow(g, list) { list.forEach(([x, y, z, s], i) => { const c = cloud2({ s, seed: i + 3 }); c.position.set(x, y, z); g.add(c); }); }
// pedestres de fundo andando na calçada (decoração: fora da colisão)
function walkers(g, list) { const W = list.map(([x0, z, dir, speed, v], i) => { const b = boneco({ variant: v ?? i + 20, seed: i + 40 }); const h = new THREE.Group(); h.add(b.root); b.root.userData.label = `figurante ${i}`; h.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(h); return { b, h, x0, z, dir, speed: speed ?? 1.2 }; });
  return (t) => W.forEach((w) => { const span = 120, d = (w.x0 + 60 + w.dir * w.speed * t) % span; w.h.position.set(((d + span) % span) - 60, CURB, w.z); w.b.pose('walk', t, { dist: w.speed * t + w.x0, blink: false }); }); }

// ---------- avenida (cidade) ----------
function avenue2(o = {}) {
  const g = new THREE.Group(), RW = o.width || 8, SW = o.walk || 3.5, nl = o.lanes || (RW > 10 ? 3 : 1), R = seeded(o.seed ?? 21), LEN = 260;
  g.add(skyDome(), planeY(800, 800, new THREE.MeshStandardMaterial({ map: grassTex([120, 120]), roughness: 1 }), -0.02));
  g.add(planeY(LEN, RW, new THREE.MeshStandardMaterial({ map: asphaltTex(LEN / 12), roughness: 0.95 }), 0.0));
  const paint = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.06 }), yel = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.7 });
  const dash = (z, m, len = 3, gap = 3, w = 0.15) => { for (let x = -LEN / 2; x < LEN / 2; x += len + gap) g.add(put(new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, w), m), x + len / 2, 0.006, z)); };
  if (nl > 1) { g.add(put(new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.012, 0.14), yel), 0, 0.006, -0.12), put(new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.012, 0.14), yel), 0, 0.006, 0.12)); for (let l = 1; l < nl; l++) for (const s of [-1, 1]) dash((s * l * RW) / (2 * nl), paint); }
  else dash(0, yel, 2.4, 2.6, 0.16);
  for (const s of [-1, 1]) g.add(put(new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.012, 0.14), paint), 0, 0.006, s * (RW / 2 - 0.3)));
  // meio-fio + calçada de lajotas + faixa de grama
  const curbM = mat(0xc8c4ba), walkM = new THREE.MeshStandardMaterial({ map: tileTex([LEN / 2, SW / 2]), roughness: 0.9 });
  for (const s of [-1, 1]) {
    g.add(put(rbox(LEN, CURB, 0.25, curbM, 0.04, 1), 0, CURB / 2, s * (RW / 2 + 0.125)));
    const w = new THREE.Mesh(new THREE.BoxGeometry(LEN, CURB, SW), walkM); w.position.set(0, CURB / 2, s * (RW / 2 + 0.25 + SW / 2)); w.receiveShadow = true; g.add(w);
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(LEN, CURB, 40), new THREE.MeshStandardMaterial({ map: grassTex([LEN / 4, 10]), roughness: 1 })), 0, CURB / 2 - 0.005, s * (RW / 2 + 0.25 + SW + 20)));
    for (let i = 0; i < 26; i++) { const x = -120 + i * 9.5 + R() * 2; const k = R(); const zs = s * (RW / 2 + 0.25 + SW - 0.6);
      if (s > 0 && Math.abs(x) < (o.clearNear || 0)) continue;   // calçada de cá livre perto do centro (câmera baixa sem poste na frente)
      if (i % 3 === 0) { const l = lampPost({ dir: -s }); l.userData.label = 'poste'; l.position.set(x, CURB, s * (RW / 2 + 0.6)); l.rotation.y = 0; g.add(l); }
      else if (i % 3 === 1 && (s < 0 || Math.abs(x) > (o.clear ?? 18))) { const t = tree2({ s: 0.8 + R() * 0.3, seed: i * 3 + (s > 0 ? 1 : 0) }); t.position.set(x, CURB, zs); g.add(t); }
      else if (k < 0.35) { const b = bench(); b.position.set(x, CURB, zs + 0.1); b.rotation.y = s < 0 ? 0 : Math.PI; g.add(b); }
      else if (k < 0.6) { const b = bin(); b.position.set(x, CURB, zs); g.add(b); } else if (k < 0.75) { const b = hydrant(); b.position.set(x, CURB, s * (RW / 2 + 0.7)); g.add(b); } }
  }
  // fachadas: casas do lado de lá (frente para +Z) e prédios atrás; do lado da câmera só longe (não tampa a câmera)
  const walls = [0xf2c6d0, 0xf2e2a0, 0xbfd8f0, 0xf0b47a, 0xd8e8c8, 0xf0d0a8, 0xe8e0d0, 0xc8e0e8], roofs = [0xd8482a, 0xb83a2a, 0x8a4a3a, 0x3a5a7a, 0xc85a3a];
  const farZ = -(RW / 2 + 0.25 + SW + 4.5);
  for (let i = 0; i < 18; i++) { const x = -95 + i * 11 + R() * 2; const tall = o.tall && i % 3 === 1;
    const hs = tall ? building({ w: 9, d: 8, floors: 4 + Math.floor(R() * 4), wall: [0xd8c8b0, 0xc8d0d8, 0xe0c8b8, 0xb8c8a8][i % 4], awning: [0xe84a3a, 0x2a8ae0, 0x3ab060][i % 3], seed: i }) : house2({ w: 7, d: 6, h: 3.1, wall: walls[i % walls.length], roof: roofs[i % roofs.length], seed: i + 1, shutters: R() > 0.6 ? 0x2a6a4a : null, awning: R() > 0.7 ? 0x3ab060 : null });
    hs.position.set(x, CURB, farZ - (tall ? 1 : 0)); g.add(hs);
    if (!tall && R() > 0.3) { const b = bush({ seed: i, s: 0.9 }); b.position.set(x + 2.5, CURB, farZ + 3.4); g.add(b); }
  }
  for (let i = 0; i < 14; i++) { const b = building({ w: 10 + R() * 6, d: 9, floors: 3 + Math.floor(R() * 6), wall: [0xc8c0b0, 0xb8c4cc, 0xd0c0b0, 0xa8b8a8][i % 4], awning: [0xe84a3a, 0x2a8ae0, 0xf2c230][i % 3], seed: i + 50 }); b.position.set(-110 + i * 16 + R() * 4, CURB, farZ - 20 - R() * 6); g.add(b); }
  const nearZ = RW / 2 + 0.25 + SW + 20;
  for (let i = 0; i < 18; i++) { const hs = house2({ w: 7, d: 6, wall: walls[(i + 3) % walls.length], roof: roofs[(i + 1) % roofs.length], seed: i + 30 }); hs.position.set(-95 + i * 11, CURB, nearZ); hs.rotation.y = Math.PI; g.add(hs); }
  hills(g, -95); mountains2(g, -190); cloudsRow(g, [[-40, 34, -120, 3.2], [20, 40, -150, 3.8], [60, 30, -110, 2.8], [-90, 38, -140, 3.4], [100, 42, -170, 4]]);
  // figurantes só na calçada de lá, numa linha livre (postes na borda de dentro, bancos/lixeiras/árvores na de fora), mesmo sentido e velocidade: nunca se cruzam
  const wz = -(RW / 2 + 0.25 + SW * 0.67), walk = o.walkers === false ? () => {} : walkers(g, [[-28, wz, 1, 1.2, 31], [2, wz, 1, 1.2, 33], [31, wz, 1, 1.2, 35]]);
  const ground = (x, z) => (Math.abs(z) >= RW / 2 ? CURB : 0);
  return { g, bg: 0x9ac8f0, ground, update: walk, road: { width: RW, walk: SW }, fog: [0xcfe3f5, 120, 420] };
}
// ---------- Londres vitoriana ----------
function london2(o = {}) {
  const g = new THREE.Group(), RW = o.width || 9, SW = 2.6, LEN = 220, R = seeded(31);
  g.add(skyDome('#8a9cb4', '#e0e2e4'), planeY(800, 800, mat(0x7a8a6a), -0.02), planeY(LEN, RW, new THREE.MeshStandardMaterial({ map: cobbleTex([LEN / 3, RW / 3]), roughness: 0.95 }), 0));
  const walkM = new THREE.MeshStandardMaterial({ map: tileTex([LEN / 2, SW / 2], '#b8b4aa'), roughness: 0.9 });
  for (const s of [-1, 1]) { g.add(put(rbox(LEN, 0.2, 0.25, 0x9a968c, 0.03, 1), 0, 0.1, s * (RW / 2 + 0.12))); const w = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.2, SW), walkM); w.position.set(0, 0.1, s * (RW / 2 + 0.25 + SW / 2)); w.receiveShadow = true; g.add(w);
    for (let i = 0; i < 15; i++) { const hgt = 8 + (i % 3) * 1.6, c = [0x8a3a2a, 0x7a4a3a, 0x9a5a3a, 0x6a3a30][i % 4], zb = s < 0 ? -(RW / 2 + SW + 3.2) : RW / 2 + SW + 18, b = new THREE.Group();
      b.add(put(new THREE.Mesh(new THREE.BoxGeometry(6, hgt, 6), new THREE.MeshStandardMaterial({ map: brickTex([3, hgt / 2], c), roughness: 0.95 })), 0, hgt / 2, 0), put(rbox(6.2, 0.3, 6.2, 0xd8ccb0, 0.03, 1), 0, hgt, 0), put(rbox(6.1, 0.2, 0.3, 0xd8ccb0, 0.03, 1), 0, 3.0, 3.05));
      for (let r = 0; r < 3; r++) for (const wx of [-1.7, 0, 1.7]) { if (r === 0 && wx === 0) continue; b.add(put(rbox(1.0, 1.5, 0.08, 0xe8e0d0, 0.02, 1), wx, 1.8 + r * 2.5, 3.02), put(rbox(0.8, 1.3, 0.06, 0x2a3a4a, 0.01, 1), wx, 1.8 + r * 2.5, 3.06)); }
      b.add(put(rbox(1.1, 2.2, 0.1, 0x1c2a1c, 0.02, 1), 0, 1.1, 3.04), put(rbox(1.0, 1.8, 0.8, 0x5a2a20, 0.04, 1), 1.8, hgt + 0.9, 0), put(rbox(1.0, 1.8, 0.8, 0x5a2a20, 0.04, 1), -1.8, hgt + 0.9, 0));
      b.position.set(-48 + i * 6.4, 0.2, zb); if (s > 0) b.rotation.y = Math.PI; b.userData.solidBox = { min: [-3, 0, -3], max: [3, hgt, 3] }; g.add(b); }
    for (let i = 0; i < 6; i++) { const l = gasLamp(); l.userData.label = 'lampião'; l.position.set(-35 + i * 14, 0.2, s * (RW / 2 + 0.55)); g.add(l); } }
  const tw = new THREE.Group(); tw.add(put(rbox(8, 70, 8, 0xc8b47a, 0.2, 1), 0, 35, 0), put(rbox(9, 9, 9, 0xb8a46a, 0.2, 1), 0, 66, 0)); const face = put(cyl(3, 3, 0.3, 0xf0ead0, 24), 0, 66, 4.6); face.rotation.x = Math.PI / 2; tw.add(face); const sp = new THREE.Mesh(new THREE.ConeGeometry(6.4, 18, 4), mat(0x3a4a5a)); sp.rotation.y = Math.PI / 4; sp.position.y = 79.5; tw.add(sp); tw.position.set(-30, 0, -95); g.add(tw);
  cloudsRow(g, [[-30, 30, -90, 3.2], [20, 34, -110, 3.6], [55, 28, -80, 2.8], [-70, 32, -120, 3.4]]);
  return { g, bg: 0xc8d0d8, ground: (x, z) => (Math.abs(z) >= RW / 2 ? 0.2 : 0), light: { sky: 0xd8dce8, ground: 0x6a6a5a, hemiI: 1.05, sun: 0xfff0dc, sunI: 1.7 }, fog: [0xd0d4da, 70, 300] };
}
// ---------- Pompeia (ano 79) ----------
function ancient2(o = {}) {
  const g = new THREE.Group(), RW = o.width || 4.2, SW = 1.8, LEN = 160, H = 0.45, R = seeded(41);
  g.add(skyDome('#4a8ae0', '#f4e4c4'), planeY(800, 800, mat(0xc8b48a), -0.02), planeY(LEN, RW, new THREE.MeshStandardMaterial({ map: romanTex([LEN / 3, RW / 3]), roughness: 0.95 }), 0));
  const wl = [0xd89a5a, 0xc8603a, 0xe8c890, 0xb84a2a, 0xe0b080];
  for (const s of [-1, 1]) { g.add(put(rbox(LEN, H, SW, 0xc8bca0, 0.05, 1), 0, H / 2, s * (RW / 2 + SW / 2)));
    for (let i = 0; i < 18; i++) { const w = 5 + (i % 2), hh = 3.6 + (i % 3) * 0.7, zb = s < 0 ? -(RW / 2 + SW + 2) : RW / 2 + SW + 14, b = new THREE.Group(), c = wl[i % 5];
      b.add(put(rbox(w, hh, 4, c, 0.05, 1), 0, hh / 2, 0), put(rbox(w + 0.4, 0.22, 4.4, 0x9a4a2a, 0.04, 1), 0, hh + 0.1, 0), put(rbox(w + 0.02, 0.8, 4.02, shade(c, -0.12), 0.03, 1), 0, 0.4, 0));
      b.add(put(rbox(1.4, 2.4, 0.1, 0x3a2418, 0.02, 1), (R() - 0.5) * 1.5, 1.2, 2.02)); if (i % 2) b.add(put(rbox(0.7, 0.5, 0.06, 0x2a1a10, 0.02, 1), w * 0.3, 2.5, 2.03));
      if (i % 3 === 0) for (const cx of [-w / 2 + 0.6, w / 2 - 0.6]) b.add(put(cyl(0.2, 0.24, hh, 0xf0e8d8, 10), cx, hh / 2, 2.25));
      b.position.set(-45 + i * 5.6, H, zb); if (s > 0) b.rotation.y = Math.PI; b.userData.solidBox = { min: [-w / 2, 0, -2], max: [w / 2, hh, 2] }; g.add(b); } }
  const v = new THREE.Mesh(new THREE.CylinderGeometry(16, 70, 46, 9), mat(0x7a6a5a, { roughness: 1 })); v.position.set(10, 22, -170); g.add(v); g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(10, 16, 6, 9), mat(0x5a4a40)), 10, 46, -170));
  hills(g, -110, 0x9aa060); cloudsRow(g, [[-20, 30, -100, 3], [35, 34, -120, 3.4]]);
  return { g, bg: 0xbfd8f0, ground: (x, z) => (Math.abs(z) >= RW / 2 ? H : 0), light: { sun: 0xfff0d0, sunI: 2.4 } };
}
// ---------- campo / fazenda (versões com grama texturizada, árvores e nuvens novas) ----------
function field2(o = {}) { const g = new THREE.Group(), R = seeded(61); g.add(skyDome(), planeY(800, 800, new THREE.MeshStandardMaterial({ map: grassTex([160, 160]), roughness: 1 }), 0)); hills(g, -70); mountains2(g, -170);
  for (let i = 0; i < 40; i++) { const t = tree2({ s: 0.7 + R() * 0.5, kind: R() > 0.7 ? 'pine' : 'round', seed: i }); t.position.set(-60 + R() * 120, 0, -18 - R() * 40); g.add(t); }
  for (let i = 0; i < 16; i++) { const b = bush({ seed: i, s: 0.8 + R() * 0.4 }); b.position.set(-30 + R() * 60, 0, -6 - R() * 14); g.add(b); }
  cloudsRow(g, [[-30, 30, -90, 3], [25, 36, -120, 3.6], [60, 28, -80, 2.6], [-80, 34, -110, 3.2]]); return { g, bg: 0xbfe0ff, ground: () => 0 }; }
function farm2(o = {}) { const base = REGISTRY.scenes.farm(o); const g = new THREE.Group(); base.g.children.forEach((c) => { if (c.geometry && c.geometry.type === 'SphereGeometry') return; }); g.add(base.g); return { ...base, g, ground: () => 0 }; }
function plain2(o = {}) { const g = new THREE.Group(); if (o.sky) g.add(skyDome()); return { g, bg: o.bg ?? 0x1c2440, flat: true, ground: () => 0 }; }

REGISTRY.scenes2 = { avenue: avenue2, street: avenue2, london: london2, ancient: ancient2, field: field2, farm: farm2, plain: plain2 };
Object.assign(REGISTRY.props, { tree2, bush, cloud2, lampPost, gasLamp, bench, bin, hydrant, sign, house2, building });
