// MODELOS DE RUA do motor animacao-melhoria-continua (travessias): avenida de asfalto, rua de pedra antiga, rua vitoriana de paralelepípedo,
// carro/caminhão/ônibus/carroça com update (x, bump, pitch), fluxo de trânsito em loop, pedras de travessia, linhas pintadas que crescem, faixa zebrada,
// semáforo moderno e a gás (1868), poste de farol laranja, explosão (bola de fogo + fumaça + destroços), ilha de refúgio, passagem subterrânea em corte, passarela.
// Contrato igual ao models.js: props(o)->Group com userData.update(t,p), userData.parts (pisca), userData.anchors. Montagem peça a peça: p.b0 (s) + stagger de M.STAGGER_FRAMES.
// 1 u = 1 m. Avenida: pista ao longo de X, centrada em z = 0; calçada perto da câmera em +Z.
import * as THREE from './lib/three.module.js';
import { REGISTRY, C, mat, box, cyl, ico } from './models.js';
import { tex, vgrad, rnd } from './tex.js';
import { M, popScale } from './anim.js';
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const put = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const glow = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });
const R = { asphalt: 0x34363e, line: 0xf4f4f0, curb: 0xb8b4aa, walk: 0xd8d2c4, concrete: 0xc8c4bc, earth: 0x9a6a3e, brita: 0x8a8a90, tile: 0xe8e4d8 };
// montagem escalonada: peça i entra com a mola medida (POP_KEYS) em b0 + i * stagger
function buildPop(pieces, t, p, stagger = M.STAGGER_FRAMES) {
  pieces.forEach((m, i) => { if (!m.userData.s0) m.userData.s0 = m.scale.clone(); if (p.b0 === undefined) { m.visible = true; m.scale.copy(m.userData.s0); return; }
    const df = (t - p.b0) * 30 - i * stagger; m.visible = df >= 0; if (df >= 0) m.scale.copy(m.userData.s0).multiplyScalar(popScale(df)); });
}
// ---------- veículos (frente = +Z local; rotY 90 = andando para +X) ----------
function wheels(g, xs, zs, r, list) { for (const x of xs) for (const z of zs) { const w = cyl(r, r, 0.28, 0x1c1c22, 12); w.rotation.z = Math.PI / 2; w.position.set(x, r, z); g.add(w); list.push(w); } }
function vehicleBase(build) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const wl = []; const len = build(body, wl);
  g.userData.anchors = { top: V(0, 2.2, 0), front: V(0, 1, len / 2) };
  g.userData.update = (t, p = {}) => { if (p.x !== undefined) g.position.x = p.x; if (p.z !== undefined) g.position.z = p.z; body.position.y = p.bump || 0; body.rotation.x = p.pitch || 0; const sp = p.x !== undefined ? p.x : t * 6; wl.forEach((w) => { w.rotation.x = sp * 2.5; }); };
  return g;
}
export function car(o = {}) { return vehicleBase((b, wl) => { const c = o.color ?? 0xe83a3a; b.add(put(box(1.8, 0.7, 3.8, c), 0, 0.65, 0), put(box(1.6, 0.6, 2.0, c), 0, 1.3, -0.3), put(box(1.64, 0.42, 1.7, 0x2a3040), 0, 1.33, -0.25), put(box(1.5, 0.18, 0.06, 0xfff4c0, { emissive: 0xfff0a0, emissiveIntensity: 0.6 }), 0, 0.75, 1.91), put(box(1.5, 0.14, 0.06, 0xc81818), 0, 0.8, -1.91)); wheels(b, [-0.9, 0.9], [-1.2, 1.2], 0.36, wl); return 3.8; }); }
export function truck(o = {}) { return vehicleBase((b, wl) => { const c = o.color ?? 0x2a6ae0; b.add(put(box(2.3, 2.0, 2.2, c), 0, 1.5, 3.0), put(box(2.2, 0.8, 0.06, 0x2a3040), 0, 2.0, 4.11), put(box(2.5, 2.8, 6.0, o.box ?? 0xf2f2ee), 0, 2.0, -1.2), put(box(2.5, 0.5, 6.0, 0xf2c230), 0, 1.0, -1.2)); wheels(b, [-1.1, 1.1], [3.0, -0.4, -3.2], 0.5, wl); return 8.4; }); }
export function bus(o = {}) { return vehicleBase((b, wl) => { const c = o.color ?? 0xf2c230; b.add(put(box(2.5, 2.6, 10, c), 0, 1.75, 0), put(box(2.54, 0.8, 9.0, 0x2a3040), 0, 2.3, -0.2), put(box(2.2, 1.0, 0.06, 0x2a3040), 0, 2.2, 5.01), put(box(2.54, 0.25, 10, 0xffffff), 0, 1.2, 0)); wheels(b, [-1.15, 1.15], [3.4, -3.4], 0.5, wl); return 10; }); }
// carroça (Pompeia) ou cab vitoriano (Londres) puxado por cavalo
export function cart(o = {}) { return vehicleBase((b, wl) => { const cab = o.kind === 'cab', wood = cab ? 0x1c1c22 : 0x8a5a2a, horse = mat(o.horse ?? 0x7a4a2a);
  if (cab) b.add(put(box(1.5, 1.4, 1.8, wood), 0, 1.5, -0.6), put(box(1.52, 0.5, 0.8, 0xe8c060), 0, 1.7, -0.6), put(box(1.6, 0.1, 2.2, wood), 0, 2.25, -0.6)); else b.add(put(box(1.5, 0.5, 2.2, wood), 0, 1.0, -0.6), put(box(1.6, 0.1, 2.4, 0x6a3a1a), 0, 0.75, -0.6));
  for (const s of [-0.4, 0.4]) b.add(put(box(0.08, 0.08, 2.0, 0x6a3a1a), s, 0.9, 1.3));
  const hb = put(box(0.6, 0.7, 1.8, horse), 0, 1.3, 2.4); b.add(hb); const nk = put(box(0.4, 0.9, 0.4, horse), 0, 1.9, 3.2); nk.rotation.x = -0.5; b.add(nk); b.add(put(box(0.35, 0.35, 0.7, horse), 0, 2.3, 3.55), put(box(0.12, 0.5, 0.5, 0x2a1a10), 0, 1.75, 1.55));
  for (const [x, z] of [[-0.2, 1.7], [0.2, 1.7], [-0.2, 3.1], [0.2, 3.1]]) b.add(put(box(0.14, 0.95, 0.14, horse), x, 0.48, z));
  wheels(b, [-0.85, 0.85], [-0.9], 0.75, wl); return 4.4; }); }
// fluxo contínuo: lanes [{ z, dir: 1|-1, n, speed, kinds, colors, off }]; p.tt = tempo integrado (s) para acelerar/parar sem salto
export function traffic(o = {}) { const g = new THREE.Group(), x0 = o.xmin ?? -60, x1 = o.xmax ?? 60, L = x1 - x0, cars = [];
  const pal = [0xe83a3a, 0x2a6ae0, 0xf2f2ee, 0x2ab060, 0xf08a2a, 0x8a4ac8, 0x3a3a44, 0xf2c230];
  (o.lanes || [{ z: 2, dir: 1, n: 6, speed: 14 }, { z: -2, dir: -1, n: 6, speed: 14 }]).forEach((ln, li) => { const kinds = ln.kinds || ['car']; for (let i = 0; i < ln.n; i++) { const k = kinds[i % kinds.length], m = ({ car, truck, bus, cart })[k]({ color: pal[(i * 3 + li * 5) % pal.length], kind: ln.cab ? 'cab' : undefined }); m.rotation.y = ln.dir > 0 ? Math.PI / 2 : -Math.PI / 2; m.position.z = ln.z; g.add(m); cars.push({ m, ln, base: (ln.off || 0) + i * L / ln.n + rnd() * L / ln.n * 0.35 }); } });
  g.userData.update = (t, p = {}) => { const tt = p.tt ?? t; cars.forEach(({ m, ln, base }) => { const d = base + ln.dir * ln.speed * tt; const x = x0 + (((d % L) + L) % L); m.position.x = x; m.userData.update(t, { bump: 0 }); }); };
  return g; }
// ---------- peças da travessia ----------
export function stones(o = {}) { const g = new THREE.Group(), n = o.n || 5, span = o.span || 7, c = o.color ?? 0xb8ae9a, parts = [];
  const fl = o.flat ?? 0.6, zs = o.zs || Array.from({ length: n }, (_, i) => -span / 2 + (i + 0.5) * span / n);   // flat = altura/raio; zs = posições explícitas
  zs.forEach((z, i) => { const s = ico(o.r || 0.62, c, o.detail ?? 0); s.scale.set(1, fl, 1); s.rotation.y = i * 0.9; s.position.set(0, (o.r || 0.62) * fl * 0.5, z); g.add(s); parts.push(s); });
  g.userData.parts = { stones: parts }; g.userData.anchors = { top: V(0, 0.8, 0) }; g.userData.update = (t, p = {}) => buildPop(parts, t, p, M.STAGGER_FRAMES);
  // chão (v2): topo de cada pedra (elipsoide) — carros sobem nelas, bonecos pisam nelas
  g.userData.heightAt = (x, z) => { let h = -1e9; for (const m of parts) { if (!m.visible) continue; const r = (o.r || 0.62) * m.scale.x, ry = (o.r || 0.62) * m.scale.y, d2 = ((x - m.position.x) ** 2 + (z - m.position.z) ** 2) / (r * r); if (d2 < 1) h = Math.max(h, m.position.y + ry * Math.sqrt(1 - d2)); } return h; };
  return g; }
// linha pintada que cresce ao longo de Z (p.grow 0..1) a partir de z = -len/2
export function paint(o = {}) { const g = new THREE.Group(), len = o.len || 8, geo = new THREE.BoxGeometry(o.w || 0.35, 0.02, len); geo.translate(0, 0, len / 2); const m = new THREE.Mesh(geo, mat(o.color ?? R.line, { emissive: 0xffffff, emissiveIntensity: 0.08 })); m.position.set(0, 0.025, -len / 2); g.add(m);
  g.userData.parts = { line: [m] }; g.userData.update = (t, p = {}) => { m.scale.z = Math.max(0.001, p.grow ?? 1); }; return g; }
// faixa zebrada: listras ao longo de X, repetidas atravessando a pista (Z)
export function zebra(o = {}) { const g = new THREE.Group(), span = o.span || 8, n = o.n || 8, len = o.len || 3, parts = [];
  for (let i = 0; i < n; i++) { const s = box(len, 0.02, span / n * 0.5, R.line, { emissive: 0xffffff, emissiveIntensity: 0.08 }); s.position.set(0, 0.03, -span / 2 + (i + 0.5) * span / n); g.add(s); parts.push(s); }
  g.userData.parts = { stripes: parts }; g.userData.update = (t, p = {}) => buildPop(parts, t, p, 3); return g; }
// semáforo moderno (p.light 'r'|'y'|'g') ou a gás de 1868 (opts.old: braços de semáforo + lanterna com chama; p.arms 0..1, p.flame)
export function semaforo(o = {}) { const g = new THREE.Group();
  if (o.old) { const gr = mat(0x1e4a32, { metalness: 0.3 }), gold = mat(0xd8b040, { metalness: 0.5 }); g.add(put(cyl(0.45, 0.55, 0.8, gr, 8), 0, 0.4, 0), put(cyl(0.16, 0.2, 5.4, gr, 8), 0, 3.1, 0), put(cyl(0.3, 0.3, 0.15, gold, 8), 0, 0.85, 0), put(cyl(0.25, 0.25, 0.15, gold, 8), 0, 5.6, 0));
    const lamp = new THREE.Group(); lamp.position.y = 6.2; g.add(lamp); const red = glow(0xe83a3a, 0.9), grn = glow(0x2ab060, 0.9); lamp.add(put(box(0.7, 0.8, 0.7, 0x1a1a1e), 0, 0, 0), put(box(0.72, 0.6, 0.6, red), 0, 0, 0), put(box(0.6, 0.6, 0.72, grn), 0, 0, 0)); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.5, 4), gr); cap.rotation.y = Math.PI / 4; cap.position.y = 0.65; lamp.add(cap);
    const flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); flame.position.y = 0.95; lamp.add(flame);
    const arms = [-1, 1].map((s) => { const pv = new THREE.Group(); pv.position.set(s * 0.2, 5.0, 0); const a = box(1.6, 0.2, 0.08, 0xc8282a); a.position.x = s * 0.8; pv.add(a); pv.add(put(box(0.3, 0.22, 0.09, 0xffffff), s * 1.35, 0, 0)); g.add(pv); return { pv, s }; });
    g.add(put(box(0.5, 1.0, 0.4, 0x3a2a1a), 0.6, 0.5, 0.4));
    g.userData.parts = { lamp: lamp.children.filter((m) => m.isMesh && m !== flame) }; g.userData.anchors = { lamp: V(0, 6.2, 0), top: V(0, 7, 0), base: V(0, 1, 0) };
    g.userData.update = (t, p = {}) => { const k = p.arms ?? 1; arms.forEach(({ pv, s }) => { pv.rotation.z = s * (-60 + 60 * k) * D; }); flame.visible = (p.flame ?? 1) > 0; flame.scale.setScalar(1 + 0.25 * Math.sin(t * 31)); lamp.visible = !p.gone; arms.forEach(({ pv }) => { pv.visible = !p.gone; }); };
    return g; }
  const pole = mat(0x3a3e46, { metalness: 0.4 }); g.add(put(cyl(0.09, 0.11, 3.4, pole, 8), 0, 1.7, 0), put(box(0.22, 0.12, 1.3, pole), 0, 3.3, -0.55));
  const hous = new THREE.Group(); hous.position.set(0, 3.0, -1.1); g.add(hous); const hb = box(0.5, 1.45, 0.42, 0x1a1c22); hous.add(hb); const L = {};
  [['r', 0xe83a3a, 0.45], ['y', 0xf2b020, 0], ['g', 0x2ae070, -0.45]].forEach(([k, c, y]) => { const on = glow(c, 2.2), off = mat(new THREE.Color(c).multiplyScalar(0.22).getHex()); L[k] = [];
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), off); m.rotation.z = Math.PI / 2; m.position.set(s * 0.26, y, 0); m.userData.on = on; m.userData.off = off; hous.add(m); L[k].push(m); hous.add(put(box(0.05, 0.08, 0.36, 0x1a1c22), s * 0.3, y + 0.2, 0)); } });
  g.userData.parts = { housing: [hb] }; g.userData.anchors = { lamp: V(0, 3.0, -1.1), top: V(0, 3.9, -1.1) };
  g.userData.update = (t, p = {}) => { for (const k of ['r', 'y', 'g']) L[k].forEach((m) => { m.material = p.light === k ? m.userData.on : m.userData.off; }); }; return g; }
// poste com globo laranja (Belisha beacon, faixas inglesas)
export function beacon() { const g = new THREE.Group(); for (let i = 0; i < 7; i++) g.add(put(cyl(0.07, 0.07, 0.36, i % 2 ? 0xffffff : 0x1a1a1e, 8), 0, 0.18 + i * 0.36, 0)); const gl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), glow(0xff9a20, 1.3)); gl.position.y = 2.75; g.add(gl); g.userData.parts = { globe: [gl] }; g.userData.update = (t) => { gl.material.emissiveIntensity = Math.sin(t * 6) > 0 ? 1.6 : 0.3; }; return g; }
// explosão: p.boom = instante (s, dentro do plano); bola de fogo cresce em 0,35 s, fumaça sobe por ~3 s, destroços balísticos
export function explosion(o = {}) { const g = new THREE.Group(), S = o.s || 1, add = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  const fire = [[0xfff4c0, 0.7], [0xffb030, 1.1], [0xe8401a, 1.5]].map(([c, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * S, 1), add(c, 0.9)); g.add(m); return m; });
  const smoke = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry((0.6 + rnd() * 0.5) * S, 0), new THREE.MeshStandardMaterial({ color: 0x4a4a50, transparent: true, opacity: 0.85, flatShading: true, depthWrite: false })); m.userData.v = V((rnd() - 0.5) * 2.4, 1.2 + rnd() * 1.6, (rnd() - 0.5) * 2.4); g.add(m); return m; });
  const debris = Array.from({ length: 14 }, () => { const m = box(0.18 * S, 0.18 * S, 0.18 * S, rnd() > 0.5 ? 0x1e4a32 : 0x3a2a1a); m.userData.v = V((rnd() - 0.5) * 10, 5 + rnd() * 6, (rnd() - 0.5) * 10); g.add(m); return m; });
  const light = new THREE.PointLight(0xffa040, 0, 30); g.add(light);
  g.userData.update = (t, p = {}) => { const a = t - (p.boom ?? 1e9), on = a >= 0; g.visible = on; if (!on) return;
    fire.forEach((m, i) => { const k = Math.min(1, a / 0.35); m.scale.setScalar((0.2 + 1.3 * (1 - Math.pow(1 - k, 3))) * (1 + i * 0.15 * a)); m.material.opacity = Math.max(0, 0.95 - a * (1.2 - i * 0.25)); m.visible = m.material.opacity > 0.01; });
    smoke.forEach((m) => { const k = Math.max(0, a - 0.1); m.position.copy(m.userData.v).multiplyScalar(k * 0.9 * S); m.position.y += k * 0.8 * S; m.scale.setScalar(Math.min(2.6, 0.3 + k * 1.1)); m.material.opacity = Math.max(0, 0.85 - k * 0.24); m.visible = k > 0 && m.material.opacity > 0.01; });
    debris.forEach((m) => { const v = m.userData.v; m.position.set(v.x * a, Math.max(0, v.y * a - 4.9 * a * a), v.z * a).multiplyScalar(S); m.rotation.set(a * 9, a * 7, 0); });
    light.intensity = Math.max(0, 60 * (1 - a / 0.6)); };
  return g; }
// ilha de refúgio no meio da pista (comprimento ao longo de X)
export function island(o = {}) { const g = new THREE.Group(), l = o.len || 4.5, w = o.w || 1.8, parts = [];
  const base = box(l, 0.22, w, R.concrete); base.position.y = 0.11; const cA = box(l + 0.1, 0.24, 0.12, 0xf2c230), cB = cA.clone(); cA.position.set(0, 0.12, w / 2); cB.position.set(0, 0.12, -w / 2); const top = box(l - 0.6, 0.04, w - 0.5, 0x6ab04a); top.position.y = 0.24;
  const posts = [-1, 1].map((s) => { const p = new THREE.Group(); p.add(put(cyl(0.06, 0.06, 1.4, 0xd8d8d8, 6), 0, 0.7, 0)); const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16), glow(0x2a6ae0, 0.4)); sg.rotation.x = Math.PI / 2; sg.rotation.z = Math.PI / 2; sg.position.y = 1.45; p.add(sg); p.add(put(box(0.06, 0.08, 0.36, 0xffffff), 0.03, 1.45, 0)); p.position.set(s * (l / 2 - 0.25), 0.22, 0); return p; });
  [base, cA, cB, top, ...posts].forEach((m) => { g.add(m); parts.push(m); });
  g.userData.parts = { island: [base, top] }; g.userData.anchors = { top: V(0, 0.3, 0) }; g.userData.update = (t, p = {}) => buildPop(parts, t, p, M.STAGGER_FRAMES);
  g.userData.heightAt = (x, z) => (base.visible && Math.abs(x) <= l / 2 && Math.abs(z) <= w / 2 + 0.06 ? 0.24 * base.scale.y : -1e9);
  g.userData.solidBox = { min: [-l / 2, 0, -w / 2 - 0.06], max: [l / 2, 0.24, w / 2 + 0.06] }; g.userData.isStatic = true;
  return g; }
// passarela sobre a avenida (cruza ao longo de Z em x = 0): pilares, tabuleiro, escada de um lado, rampa do outro, guarda-corpo; p.b0 monta peça a peça
export function footbridge(o = {}) { const g = new THREE.Group(), RW = o.road || 12, SW = o.walk || 4, H = o.h || 5.4, half = RW / 2 + SW * 0.55, parts = [], steel = mat(0x2a6ae0, { metalness: 0.3 }), conc = mat(R.concrete);
  for (const z of [-(RW / 2 + 0.9), RW / 2 + 0.9]) for (const x of [-0.9, 0.9]) { const c = cyl(0.22, 0.26, H, conc, 8); c.position.set(x, H / 2, z); c.userData.solidBox = { min: [-0.26, -H / 2, -0.26], max: [0.26, H / 2, 0.26] }; c.userData.label = 'pilar da passarela'; g.add(c); parts.push(c); }
  const deck = box(2.4, 0.4, half * 2, steel); deck.position.y = H; g.add(deck); parts.push(deck);
  const stair = new THREE.Group(); const n = 14, run = 8; for (let i = 0; i < n; i++) { const top = H - (i * H) / n; stair.add(put(box(2.2, top, run / n + 0.02, conc), 0, top / 2, (i + 0.5) * run / n)); }   // maciça: cada degrau desce até o chão (lê como escada na calçada, não degraus flutuando)
  stair.userData.solidBox = { min: [-1.1, 0, 0], max: [1.1, H, run] }; stair.userData.label = 'escada da passarela'; stair.rotation.y = Math.PI / 2; stair.position.set(1.2, 0, half - 1.2); g.add(stair); parts.push(stair);
  const rl = Math.hypot(14, H), ramp = box(2.2, 0.25, rl, conc); ramp.rotation.order = 'YXZ'; ramp.rotation.x = Math.atan2(H, 14); ramp.rotation.y = Math.PI / 2; ramp.position.set(1.2 + 7, H / 2, -half + 1.2); g.add(ramp); parts.push(ramp);
  for (const s of [-1, 1]) { const r = box(0.08, 1.0, half * 2, 0xf2c230); r.position.set(s * 1.15, H + 0.7, 0); g.add(r); parts.push(r); }
  g.userData.parts = { deck: [deck] }; g.userData.anchors = { top: V(0, H + 1.6, 0), deck: V(0, H + 0.2, 0) };
  // chão (v2): tabuleiro e escada (a escada desce ao longo de +X a partir de x = 1,2)
  g.userData.heightAt = (x, z) => { if (deck.visible && Math.abs(x) <= 1.2 && Math.abs(z) <= half) return H + 0.2 * deck.scale.y; if (stair.visible && x > 1.2 && x < 9.2 && Math.abs(z - (half - 1.2)) < 1.1) return H * (1 - Math.ceil(((x - 1.2) / 8) * 14) / 14) + 0.08; return -1e9; };
  g.userData.update = (t, p = {}) => buildPop(parts, t, p, M.STAGGER_SLOW_FRAMES); return g; }
// passagem subterrânea em corte (diorama próprio; use na cena 'plain'): pista ao longo de X até o corte em x = 0, túnel ao longo de Z por baixo, escadas nas duas calçadas
export function underpass(o = {}) { const g = new THREE.Group(), RW = o.road || 10, SW = o.walk || 3.6, Z = 16, TD = 3.3, TOP = 0.9, TX = 3.2, e = mat(R.earth), parts = [];
  const B = (w, h, d, m, x, y, z) => { const b = box(w, h, d, m); b.position.set(x, y, z); g.add(b); return b; };
  B(60, 12, Z * 2, e, -30, -TD - 6, 0);                                   // fundo
  B(60 - TX, TD - TOP, Z * 2, e, -30 - TX / 2, -TOP - (TD - TOP) / 2, 0);    // atrás do túnel
  B(60, TOP, RW + 1, e, -30, -TOP / 2, 0);                                   // laje sobre o túnel
  for (const s of [-1, 1]) { B(TX, TD, Z - (RW / 2 + SW), e, -TX / 2, -TD / 2, s * (RW / 2 + SW + (Z - RW / 2 - SW) / 2)); B(60 - TX, TD, SW - 0.5, e, -30 - TX / 2, -TD / 2, s * (RW / 2 + 0.5 + (SW - 0.5) / 2)); }
  for (const [c, y0, h] of [[0x2a2c34, -0.18, 0.18], [0x8a8a90, -0.5, 0.32]]) B(0.04, h, RW + 1, c, 0.02, y0 + h / 2, 0);   // camadas no corte
  B(60, 0.06, RW, R.asphalt, -30, 0.0, 0); for (let i = 0; i < 12; i++) B(2, 0.02, 0.18, R.line, -4 - i * 5, 0.04, 0);
  for (const s of [-1, 1]) { B(60 - TX, 0.18, SW - 0.5, R.walk, -30 - TX / 2, 0.09, s * (RW / 2 + 0.5 + (SW - 0.5) / 2)); B(60, 0.2, 0.25, R.curb, -30, 0.1, s * (RW / 2 + 0.12)); B(60, 0.05, Z - RW / 2 - SW, 0x8cc84a, -30, 0.0, s * (RW / 2 + SW + (Z - RW / 2 - SW) / 2)); }
  const tile = mat(R.tile), lit = glow(0xfffbe8, 1.6);
  const tun = [B(0.06, TD - TOP, RW + 2 * SW, tile, -TX + 0.03, -TOP - (TD - TOP) / 2, 0), B(TX, 0.06, RW + 2 * SW, 0x9a9a9e, -TX / 2, -TD + 0.03, 0)];
  for (let i = 0; i < 5; i++) tun.push(B(0.6, 0.06, 1.2, lit, -TX / 2, -TOP - 0.05, -RW / 2 + i * RW / 4));
  for (const s of [-1, 1]) { const n = 12; for (let i = 0; i < n; i++) { const h = TD * (i + 1) / n; tun.push(B(TX, h, (SW - 0.5) / n, tile, -TX / 2, -TD + h / 2, s * (RW / 2 + 0.5 + (i + 0.5) * (SW - 0.5) / n))); } tun.push(B(0.06, 1.0, SW - 0.5, 0xf2c230, -TX - 0.05, 0.6, s * (RW / 2 + 0.5 + (SW - 0.5) / 2))); }
  const fills = [-1, 1].map((s) => { const Lz = RW / 2 + SW, geo = new THREE.BoxGeometry(TX - 0.02, TD - TOP - 0.02, Lz); geo.translate(0, 0, s * Lz / 2); const m = new THREE.Mesh(geo, mat(0x8a5a32)); m.position.set(-TX / 2, -TOP - (TD - TOP) / 2, 0); g.add(m); return m; });
  for (const z of [-RW / 2 + 0.5, RW / 2 - 0.5]) { const pl = new THREE.PointLight(0xfff4d8, 1.6, 9); pl.position.set(-TX / 2, -TOP - 0.2, z); g.add(pl); }   // duas luzes fracas nas pontas: quem passa no meio não estoura no branco
  g.userData.parts = { tunnel: tun.slice(0, 2) }; g.userData.anchors = { tunnel: V(-1.5, -2, 0), top: V(-1.5, 0.5, 0) };
  g.userData.update = (t, p = {}) => { const d = p.dig ?? 1; fills.forEach((m) => { m.scale.z = Math.max(0.001, 1 - d); m.visible = d < 0.999; }); buildPop(tun, t, p, 2); }; return g; }
// ---------- cenários ----------
const plane = (w, h, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.receiveShadow = true; return p; };
const ground = (c, size = 400) => { const p = plane(size, size, mat(c, { flatShading: false })); p.rotation.x = -Math.PI / 2; return p; };
const sky = (top = '#3a7ae0', hor = '#cfe6ff') => new THREE.Mesh(new THREE.SphereGeometry(220, 16, 12), new THREE.MeshBasicMaterial({ map: vgrad([[0, top], [0.55, top], [1, hor]]), side: THREE.BackSide, fog: false, depthWrite: false }));
const T = REGISTRY.props;
function clouds(g, list) { list.forEach(([x, y, z, s]) => { const c = T.cloud({ s }); c.position.set(x, y, z); g.add(c); }); }
function mountains(g, z = -130, c = 0x8a9ab4) { for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(20 + (i % 3) * 8, 24 + (i % 2) * 12, 4), mat(c)); m.position.set(-120 + i * 40, 10, z); m.rotation.y = i; g.add(m); } }
// avenida: o.width (pista), o.walk (calçada), o.lanes (faixas por sentido, só a pintura)
function avenue(o = {}) { const g = new THREE.Group(), RW = o.width || 8, SW = o.walk || 3.5, nl = o.lanes || 1; g.add(sky(), ground(0x8cc84a));
  g.add(put(box(200, 0.04, RW, R.asphalt), 0, 0.0, 0));
  for (let i = 0; i < 40; i++) g.add(put(box(2.2, 0.02, 0.16, 0xf2c230), -100 + i * 5, 0.03, 0));
  for (let l = 1; l < nl; l++) for (const s of [-1, 1]) for (let i = 0; i < 40; i++) g.add(put(box(2.2, 0.02, 0.14, R.line), -100 + i * 5, 0.03, s * l * RW / (2 * nl)));
  const wall = [0xf2c6d0, 0xf2e2a0, 0xbfd8f0, 0xe8904a, 0xd8e8c8, 0xf0d0a8];
  for (const s of [-1, 1]) { g.add(put(box(200, 0.18, SW, R.walk), 0, 0.09, s * (RW / 2 + SW / 2)), put(box(200, 0.2, 0.25, R.curb), 0, 0.1, s * (RW / 2 + 0.12)));
    for (let i = 0; i < 16; i++) { const h = T.house({ wall: wall[(i + (s > 0 ? 2 : 0)) % 6], w: 5 }); h.position.set(-60 + i * 8, 0, s < 0 ? -(RW / 2 + SW + 3.5) : RW / 2 + SW + 16); h.rotation.y = s > 0 ? Math.PI : 0; if (o.tall && i % 3 === 1) h.scale.set(1, 2.2, 1); g.add(h); }
    for (let i = 0; i < 10; i++) { const tr = T.tree({ s: 0.6 }); tr.position.set(-58 + i * 12 + 4, s < 0 ? 0.18 : 0, s < 0 ? -(RW / 2 + SW - 0.6) : RW / 2 + SW + 9); g.add(tr); } }
  clouds(g, [[-20, 22, -80, 2.2], [15, 26, -95, 2.6], [40, 20, -70, 2], [-50, 24, -60, 2]]); mountains(g, -150);
  return { g, bg: 0x9ac8f0, ground: (x, z) => (Math.abs(z) >= RW / 2 ? 0.18 : 0) }; }
// Pompeia: rua de pedra funda, calçadas altas, paredes ocre/terracota, vulcão ao fundo
function ancient(o = {}) { const g = new THREE.Group(), RW = o.width || 4, SW = 1.8; g.add(sky('#4a8ae0', '#f0e0c0'), ground(0xc8b48a));
  const road = mat(0x6a6a70); for (let i = 0; i < 60; i++) for (let j = 0; j < 4; j++) { const s = ico(0.6, road, 0); s.scale.set(1, 0.12, 0.8); s.position.set(-30 + i + (j % 2) * 0.5, -0.02, -RW / 2 + 0.5 + j * RW / 4); s.rotation.y = rnd() * 3; g.add(s); }
  const wl = [0xd89a5a, 0xc8603a, 0xe8c890, 0xb84a2a];
  for (const s of [-1, 1]) { g.add(put(box(80, 0.45, SW, 0xc8bca0), 0, 0.22, s * (RW / 2 + SW / 2)));
    for (let i = 0; i < 12; i++) { const w = 5 + (i % 2), h = 3.2 + (i % 3) * 0.6, b = box(w, h, 4, wl[i % 4]); b.position.set(-30 + i * 5.6, h / 2 + 0.45, s < 0 ? -(RW / 2 + SW + 2) : RW / 2 + SW + 12); g.add(b); g.add(put(box(w + 0.3, 0.2, 4.3, 0x8a3a24), b.position.x, h + 0.55, b.position.z)); if (i % 3 === 0 && s < 0) for (const c of [-1.4, 1.4]) g.add(put(cyl(0.18, 0.2, h, 0xf0e8d8, 8), b.position.x + c, h / 2 + 0.45, s * (RW / 2 + SW - 0.2))); } }
  const v = new THREE.Mesh(new THREE.CylinderGeometry(14, 60, 40, 7), mat(0x7a6a5a)); v.position.set(10, 20, -140); g.add(v);
  clouds(g, [[-20, 20, -80, 2], [30, 24, -90, 2.4]]); return { g, bg: 0xbfd8f0, ground: (x, z) => (Math.abs(z) >= RW / 2 ? 0.45 : 0) }; }
// Londres vitoriana: paralelepípedo, sobrados de tijolo com chaminés, céu nublado, torre de relógio ao fundo
function london(o = {}) { const g = new THREE.Group(), RW = o.width || 9, SW = 2.6; g.add(sky('#8a9ab0', '#d8dce0'), ground(0x7a8a6a));
  const cob = tex(256, 256, (c, w, h) => { c.fillStyle = '#4a4440'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 90 + rnd() * 50 | 0; c.fillStyle = `rgb(${v},${v - 8},${v - 14})`; c.fillRect(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 14); } }, { rep: [60, 3] });
  g.add(put(box(200, 0.04, RW, new THREE.MeshStandardMaterial({ map: cob, roughness: 0.9 })), 0, 0, 0));
  const bricks = [0x8a3a2a, 0x7a4a3a, 0x9a5a3a, 0x6a3a30];
  for (const s of [-1, 1]) { g.add(put(box(200, 0.2, SW, 0xa8a49a), 0, 0.1, s * (RW / 2 + SW / 2)));
    for (let i = 0; i < 14; i++) { const h = 7 + (i % 3), b = box(6, h, 5, bricks[i % 4]); const zb = s < 0 ? -(RW / 2 + SW + 2.6) : RW / 2 + SW + 16; b.position.set(-42 + i * 6.2, h / 2, zb); g.add(b); for (let r = 0; r < 3; r++) for (const wx of [-1.6, 0, 1.6]) g.add(put(box(0.9, 1.3, 0.06, 0x2a3a4a), b.position.x + wx, 1.8 + r * 2.2, zb - s * 2.53)); g.add(put(box(0.8, 1.6, 0.8, 0x5a2a20), b.position.x + 1.8, h + 0.8, b.position.z)); }
    for (let i = 0; i < 6; i++) { const l = new THREE.Group(); l.add(put(cyl(0.06, 0.08, 3.6, 0x1a1a1e, 6), 0, 1.8, 0), put(box(0.4, 0.5, 0.4, 0xffd890, { emissive: 0xffc060, emissiveIntensity: 0.5 }), 0, 3.8, 0)); l.position.set(-40 + i * 16, 0.2, s * (RW / 2 + 0.5)); g.add(l); } }
  const tw = new THREE.Group(); tw.add(put(box(8, 70, 8, 0xc8b47a), 0, 35, 0), put(box(8.6, 8.6, 8.6, 0xb8a46a), 0, 66, 0), put(cyl(3, 3, 0.3, 0xf0ead0, 20), 0, 66, 4.4)); const sp = new THREE.Mesh(new THREE.ConeGeometry(6, 18, 4), mat(0x3a4a5a)); sp.rotation.y = Math.PI / 4; sp.position.y = 79; tw.add(sp); tw.children[2].rotation.x = Math.PI / 2; tw.position.set(-30, 0, -90); g.add(tw);
  clouds(g, [[-20, 26, -80, 2.6], [20, 30, -90, 3], [50, 24, -70, 2.4]].map(([x, y, z, s]) => [x, y, z, s])); return { g, bg: 0xc8d0d8, ground: (x, z) => (Math.abs(z) >= RW / 2 ? 0.2 : 0) }; }
// travessia elevada (lombada larga com faixa em cima), pista ao longo de X: topo plano de `top` m, rampas suaves de `ramp` m, altura `h`.
// opts: { span (largura da pista, z), top = 3, ramp = 1.4, h = 0.14, n = 8 (listras), slices = 6 }. p.b0 monta em fatias através da pista (mola + stagger).
// heightAt = perfil suave (cosseno): o carro inclina devagar em vez de "pular" de pedra em pedra.
export function raised(o = {}) { const g = new THREE.Group(), span = o.span || 8, top = o.top ?? 3, rp = o.ramp ?? 1.4, H = o.h ?? 0.14, L = top + 2 * rp, ns = o.slices || 6, parts = [], stripes = [];
  const prof = (x) => { const a = Math.abs(x); if (a <= top / 2) return H; if (a >= L / 2) return 0; const k = (L / 2 - a) / rp; return H * (0.5 - 0.5 * Math.cos(Math.PI * k)); };
  const pav = o.paved ? new THREE.MeshStandardMaterial({ map: tex(256, 256, (c, w, h) => { let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); c.fillStyle = '#6a6258'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { const v = 130 + r() * 50 | 0; c.fillStyle = `rgb(${v},${v - 10},${v - 22})`; c.beginPath(); c.roundRect(x * 44 + (y % 2) * 22 + 2, y * 32 + 2, 40, 28, 6); c.fill(); } }, { rep: [3, 3] }), roughness: 0.9, flatShading: true }) : null;
  const asph = pav || mat(0x50525a, { roughness: 0.95 }), white = mat(R.line, { emissive: 0xffffff, emissiveIntensity: 0.08 }), yel = mat(0xf2c230);
  for (let i = 0; i < ns; i++) { const w = span / ns, geo = new THREE.BoxGeometry(L, 1, w, 28, 1, 1), P = geo.attributes.position;
    for (let k = 0; k < P.count; k++) { const up = P.getY(k) > 0; P.setY(k, up ? prof(P.getX(k)) + 0.004 : -0.02); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, asph); m.receiveShadow = true; const sl = new THREE.Group(); sl.position.z = -span / 2 + (i + 0.5) * w; sl.add(m);
    // listras da faixa no topo (ao longo de X) e dentes amarelos nas rampas
    const n = o.paved ? 0 : Math.max(1, Math.round((o.n || 8) / ns));
    for (let j = 0; j < n; j++) { const st = new THREE.Mesh(new THREE.BoxGeometry(top * 0.92, 0.012, (w / n) * 0.5), white); st.position.set(0, H + 0.01, -w / 2 + (j + 0.5) * (w / n)); sl.add(st); stripes.push(st); }
    for (const sx of [-1, 1]) for (let j = 0; j < 2; j++) { const d = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.012, 3), yel); d.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; const x = sx * (top / 2 + rp * 0.5); d.position.set(x, prof(x) + 0.02, -w / 2 + (j + 0.5) * (w / 2)); d.rotation.x = 0; d.rotation.z = sx * Math.atan(H * Math.PI / (2 * rp)) * 0.7; sl.add(d); }
    g.add(sl); parts.push(sl); }
  g.userData.parts = { raised: parts.map((p) => p.children[0]), stripes }; g.userData.anchors = { top: V(0, H + 0.6, 0) };
  g.userData.update = (t, p = {}) => buildPop(parts, t, p, M.STAGGER_FRAMES);
  g.userData.heightAt = (x, z) => { if (Math.abs(z) > span / 2 || Math.abs(x) >= L / 2) return -1e9; const i = Math.min(ns - 1, Math.max(0, Math.floor((z + span / 2) / (span / ns)))), sl = parts[i]; if (!sl.visible) return -1e9; return prof(x) * sl.scale.y; };
  return g; }
export function wallet(o = {}) { const g = new THREE.Group(), lea = mat(o.color ?? 0x6a3a1c, { roughness: 0.7 }), dk = mat(0x3a1e0c);
  g.add(put(box(0.34, 0.02, 0.24, lea), 0, 0.01, 0), put(box(0.33, 0.016, 0.23, mat(0x7a4626, { roughness: 0.7 })), 0, 0.028, 0), put(box(0.34, 0.006, 0.008, dk), 0, 0.037, 0.112), put(box(0.008, 0.006, 0.24, dk), 0.166, 0.037, 0));   // fina e dobrada (não tijolo)
  const bill = put(box(0.2, 0.006, 0.09, mat(0x6ab06a)), -0.1, 0.04, -0.05); bill.rotation.y = 0.3; g.add(bill); const card = put(box(0.12, 0.006, 0.08, mat(0x2a6ae0)), 0.1, 0.043, 0.02); card.rotation.y = -0.4; g.add(card);
  g.userData.parts = { wallet: [g.children[0], g.children[1]] }; g.userData.anchors = { top: V(0, 0.4, 0) }; return g; }
Object.assign(REGISTRY.props, { car, truck, bus, cart, traffic, stones, raised, wallet, paint, zebra, semaforo, beacon, explosion, island, footbridge, underpass });
Object.assign(REGISTRY.scenes, { avenue, ancient, london, plain: (o = {}) => { const g = new THREE.Group(); if (o.sky) g.add(sky()); return { g, bg: o.bg ?? 0x1c2440, flat: true }; } });
