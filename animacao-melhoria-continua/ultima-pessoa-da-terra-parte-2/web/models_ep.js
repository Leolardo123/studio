// Modelos e cenários do episódio "ultima-pessoa-da-terra-parte-2" (motor animacao-melhoria-continua, KIT 2).
// Tudo low-poly facetado com as cores do motor; registrado em REGISTRY (carregado pelo story.js só no navegador).
// Props: casa (telhado plano pisável), porta, lata, peDeCabra, lanterna, pombo, arvoreGen, nave, celular, roteador, geladeira,
//        antena, painel, radio, terra (com ionosfera e onda), sat, estacao, gps, lua, carroVelho, vinhas.
// Cenários: bairro ({ night }), sala ({ night }), espaco.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { D, V, mat, mesh, put, grp, rbox, cyl, ico, glow, ctex, seeded, shade } from './geo.js';
import { tree2, bush, house2, building, cloud2 } from './places.js';
import { boneco } from './chars.js';

const planeY = (w, d, m, y = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.y = y; p.receiveShadow = true; return p; };
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t }; };
const FONT = (px) => `900 ${px}px "Arial Black", "DejaVu Sans", sans-serif`;

// ---------- céu ----------
function skyDay() { return new THREE.Mesh(new THREE.SphereGeometry(400, 24, 14), basic(0xffffff, { map: ctex('ep-sky-day', 4, 256, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a84e8'); gr.addColorStop(0.5, '#5a9ae6'); gr.addColorStop(0.62, '#d8ecff'); gr.addColorStop(1, '#d8ecff'); q.fillStyle = gr; q.fillRect(0, 0, w, h); }), side: THREE.BackSide, fog: false, depthWrite: false })); }
function skyNight() {
  const t = ctex('ep-sky-night', 1024, 512, (q, w, h) => { const R = seeded(19); const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#070b22'); gr.addColorStop(0.45, '#121a44'); gr.addColorStop(0.6, '#2a3468'); gr.addColorStop(1, '#2a3468'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
    // Via Láctea: faixa diagonal de poeira clara
    for (let i = 0; i < 2600; i++) { const u = R(), x = u * w, y = h * (0.12 + 0.3 * u) + (R() - 0.5) * 70 * (1 + Math.sin(u * 9)); q.fillStyle = `rgba(${200 + R() * 55 | 0},${190 + R() * 50 | 0},255,${0.05 + R() * 0.12})`; q.fillRect(x, y, 3 + R() * 5, 2 + R() * 4); }
    for (let i = 0; i < 900; i++) { const y = R() * h * 0.58; q.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.6})`; const s = R() > 0.93 ? 3 : R() > 0.6 ? 2 : 1; q.fillRect(R() * w, y, s, s); } });
  return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), basic(0xffffff, { map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
}
// pontinhos (satélites) cruzando o céu noturno
export function satDots(o = {}) { const g = new THREE.Group(), R = seeded(o.seed ?? 5), n = o.n || 7, L = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), basic(0xfff8d8, { fog: false })); g.add(m); L.push({ m, a0: R() * 6.28, sp: 0.05 + R() * 0.05, el: 0.45 + R() * 0.5, az: R() * 6.28 }); }
  g.userData.update = (t) => L.forEach((s) => { const a = s.a0 + t * s.sp, r = 300; const el = s.el * Math.sin(a) ; s.m.position.set(r * Math.cos(a) * Math.cos(s.az) , 40 + r * Math.abs(Math.sin(a)) * 0.6, -Math.abs(r * Math.cos(a) * Math.sin(s.az)) - 120); });
  g.userData.noInk = true; return g; }

// ---------- texturas ----------
const grassTex = (night) => ctex('ep-grass' + (night ? 'n' : ''), 256, 256, (g, w, h) => { const R = seeded(5); g.fillStyle = night ? '#2c4a3a' : '#8cc84a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = R() > 0.5 ? (night ? 'rgba(20,40,40,0.4)' : 'rgba(70,140,40,0.35)') : (night ? 'rgba(70,100,90,0.3)' : 'rgba(180,220,110,0.3)'); g.fillRect(R() * w, R() * h, 2, 5); } }, { rep: [120, 120] });
const crackTex = () => ctex('ep-crack', 256, 256, (g, w, h) => { const R = seeded(8); g.fillStyle = '#4a4c52'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const v = 60 + R() * 30 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(R() * w, R() * h, 2, 2); }
  g.strokeStyle = '#5aa23a'; g.lineWidth = 4; for (let i = 0; i < 9; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 50; y += (R() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); } }, { rep: [30, 2] });
const woodTex = () => ctex('ep-wood', 256, 256, (g, w, h) => { const R = seeded(4); for (let i = 0; i < 8; i++) { const v = R() * 18 | 0; g.fillStyle = `rgb(${150 + v},${100 + v},${60 + v})`; g.fillRect(0, i * 32, w, 31); g.fillStyle = 'rgba(60,30,10,0.5)'; g.fillRect(0, i * 32 + 31, w, 1); g.fillRect(R() * w, i * 32, 1, 32); } }, { rep: [4, 4] });

// ---------- vinhas (mato tomando a cidade) ----------
function vines(g, w, h, z, R, c = 0x3a8a3a) { for (let i = 0; i < Math.round(w * 2); i++) { const x = (R() - 0.5) * w, hh = h * (0.2 + R() * 0.7); const v = mesh(new THREE.BoxGeometry(0.12 + R() * 0.2, hh, 0.08), c); v.position.set(x, hh / 2, z); g.add(v); if (R() > 0.5) g.add(put(ico(0.25 + R() * 0.2, 0x4aaa44, 0), x, hh, z + 0.05)); } }

// ---------- casa do protagonista: térreo de telhado plano (pisável), porta no centro da fachada (z = +d/2) ----------
export function casa(o = {}) { const g = new THREE.Group(), w = o.w || 8, d = o.d || 6, h = o.h || 3.2, R = seeded(3);
  const wall = mat(o.wall ?? 0xe8c890, { roughness: 0.9 }), trim = mat(0xf4f0e8), dw = 1.3, dh = 2.5;
  // fachada com vão da porta
  g.add(put(rbox((w - dw) / 2, h, 0.25, wall, 0.03, 1), -(w + dw) / 4, h / 2, d / 2), put(rbox((w - dw) / 2, h, 0.25, wall, 0.03, 1), (w + dw) / 4, h / 2, d / 2), put(rbox(dw, h - dh, 0.25, wall, 0.03, 1), 0, dh + (h - dh) / 2, d / 2));
  g.add(put(rbox(w, h, 0.25, wall, 0.03, 1), 0, h / 2, -d / 2), put(rbox(0.25, h, d, wall, 0.03, 1), -w / 2, h / 2, 0), put(rbox(0.25, h, d, wall, 0.03, 1), w / 2, h / 2, 0));
  g.add(put(rbox(w + 0.3, 0.22, d + 0.3, 0xc8b8a0, 0.03, 1), 0, h + 0.11, 0));            // laje
  for (const s of [-1, 1]) g.add(put(rbox(w + 0.3, 0.35, 0.12, trim, 0.02, 1), 0, h + 0.38, s * (d / 2 + 0.09)));   // platibanda
  for (const s of [-1, 1]) g.add(put(rbox(0.12, 0.35, d + 0.3, trim, 0.02, 1), s * (w / 2 + 0.09), h + 0.38, 0));
  g.add(put(rbox(dw + 0.24, 0.12, 0.3, trim, 0.02, 1), 0, dh + 0.06, d / 2 + 0.02));
  const glassM = new THREE.MeshStandardMaterial({ color: o.lit ? 0xffd890 : 0x3a6a8a, emissive: o.lit ? 0xffb050 : 0x000000, emissiveIntensity: o.lit ? 0.9 : 0, roughness: 0.2, flatShading: true });
  for (const x of [-w / 2 + 1.4, w / 2 - 1.4]) { g.add(put(rbox(1.5, 1.3, 0.1, trim, 0.02, 1), x, 1.7, d / 2 + 0.1), put(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 0.06), glassM), x, 1.7, d / 2 + 0.14)); g.add(put(rbox(1.7, 0.1, 0.25, trim, 0.02, 1), x, 1.0, d / 2 + 0.18)); }
  g.add(put(rbox(dw + 1.2, 0.18, 1.2, 0xb8b0a0, 0.03, 1), 0, 0.09, d / 2 + 0.6));          // degrau
  if (o.overgrown !== false) vines(g, w, h, d / 2 + 0.16, R);
  if (o.fill !== false) { const floorIn = planeY(w - 0.3, d - 0.3, mat(0x6a5040), 0.02); g.add(floorIn); const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, h), basic(0x2a2030)); back.position.set(0, h / 2, -d / 2 + 0.14); g.add(back); }
  g.userData.heightAt = (x, z) => (Math.abs(x) < w / 2 && Math.abs(z) < d / 2 ? h + 0.22 : Math.abs(x) < dw / 2 + 0.6 && z > d / 2 && z < d / 2 + 1.2 ? 0.18 : -1e9);
  g.userData.anchors = { roof: V(0, h + 0.3, 0), door: V(0, 1.4, d / 2) }; return g; }

// porta articulada (dobradiça à esquerda, x = -w/2); p.open 0..1 (abre para +z), p.knock = instante de batida (balança)
export function porta(o = {}) { const g = new THREE.Group(), w = o.w || 1.2, h = o.h || 2.45, piv = new THREE.Group(); piv.position.x = -w / 2; g.add(piv);
  const wood = mat(o.color ?? 0x7a4a2a, { roughness: 0.85 }), dark = mat(0x4a2a18);
  const leaf = put(rbox(w, h, 0.08, wood, 0.02, 1), w / 2, h / 2, 0); piv.add(leaf);
  for (const y of [0.65, 1.7]) piv.add(put(rbox(w * 0.7, 0.7, 0.03, dark, 0.02, 1), w / 2, y, 0.05), put(rbox(w * 0.7, 0.7, 0.03, dark, 0.02, 1), w / 2, y, -0.05));
  piv.add(put(ico(0.06, 0xd8b040, 0), w - 0.15, 1.1, 0.08), put(ico(0.06, 0xd8b040, 0), w - 0.15, 1.1, -0.08));
  const frame = mat(0xf4f0e8); g.add(put(rbox(0.1, h + 0.1, 0.16, frame, 0.02, 1), -w / 2 - 0.05, h / 2, 0), put(rbox(0.1, h + 0.1, 0.16, frame, 0.02, 1), w / 2 + 0.05, h / 2, 0), put(rbox(w + 0.2, 0.1, 0.16, frame, 0.02, 1), 0, h + 0.05, 0));
  g.userData.parts = { porta: [leaf] };
  g.userData.update = (t, p = {}) => { let r = -(p.open || 0) * 100 * D; (p.knocks || []).forEach((k) => { const dt = t - k; if (dt >= 0 && dt < 0.2) r += Math.sin(dt * 60) * 0.03 * (1 - dt / 0.2); }); piv.rotation.y = r; };
  return g; }

// ---------- itens de mão ----------
export function lata() { const g = new THREE.Group(); const lab = ctex('ep-lata', 128, 64, (q, w, h) => { q.fillStyle = '#c8282a'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2c230'; q.font = FONT(22); q.textAlign = 'center'; q.fillText('FEIJÃO', w / 2, 40); });
  g.add(put(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.17, 12), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.5 })), 0, 0, 0), put(cyl(0.077, 0.077, 0.015, 0xb8c0cc, 12), 0, 0.09, 0), put(cyl(0.077, 0.077, 0.015, 0xb8c0cc, 12), 0, -0.09, 0)); return g; }
export function peDeCabra() { const g = new THREE.Group(), m = mat(0xc8282a, { metalness: 0.4, roughness: 0.4 }); const bar = put(cyl(0.022, 0.022, 0.75, m, 6), 0, -0.2, 0); g.add(bar); const hook = put(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 5, 10, Math.PI), m), 0.07, -0.58, 0); hook.rotation.z = Math.PI; g.add(hook); g.add(put(rbox(0.05, 0.08, 0.03, 0x4a5262, 0.01, 1), -0.02, 0.19, 0)); return g; }
export function lanterna(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.035, 0.035, 0.22, 0x2a2c34, 8), 0, 0, 0), put(cyl(0.05, 0.036, 0.07, 0x2a2c34, 8), 0, 0.13, 0), put(cyl(0.045, 0.045, 0.01, glow(0xfff2c0, 2.5), 10), 0, 0.17, 0));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 1.68; beam.rotation.x = Math.PI; beam.userData.noInk = true; if (o.beam !== false) g.add(beam); return g; }
export function microfone() { const g = new THREE.Group(); g.add(put(rbox(0.08, 0.14, 0.05, 0x2a2c34, 0.02, 1), 0, 0, 0), put(rbox(0.06, 0.03, 0.02, 0x4a5262, 0.01, 1), 0, 0.03, 0.03)); return g; }
const HELD = { lata, pe: peDeCabra, lanterna, microfone };

// ator com itens nas mãos (presos no antebraço: mão toca o que segura)
export function pessoa(o = {}) { const r = boneco(o), c = r.root.children[0], u = c.userData;
  const at = (side, item, rx = 0) => { if (!item || !u['arm' + side + 'e']) return; const it = (HELD[item] || HELD.lata)(item === 'lanterna' ? { beam: o.beam } : {}); it.position.set(0, -0.31, 0.04); it.rotation.x = rx; u['arm' + side + 'e'].add(it); };
  at('R', o.holdR, o.holdRrot ?? 0); at('L', o.holdL, o.holdLrot ?? 0); return r; }
REGISTRY.actors.pessoa = pessoa;

// ---------- pombo ----------
export function pombo(o = {}) { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const grey = mat(0x8a8e9a), dark = mat(0x5a5e6a);
  const body = mesh(new THREE.IcosahedronGeometry(0.16, 0), grey); body.scale.set(1, 0.85, 1.4); b.add(put(body, 0, 0.2, 0));
  const head = new THREE.Group(); head.position.set(0, 0.36, 0.17); b.add(head); head.add(mesh(new THREE.IcosahedronGeometry(0.085, 0), dark), put(mesh(new THREE.ConeGeometry(0.025, 0.07, 4), 0xe8b040), 0, -0.01, 0.1).rotateX(Math.PI / 2));
  for (const s of [-1, 1]) head.add(put(ico(0.018, 0xff8a2a, 0), s * 0.06, 0.02, 0.05));
  b.add(put(mesh(new THREE.ConeGeometry(0.08, 0.2, 4), dark), 0, 0.2, -0.24).rotateX(-Math.PI / 2.4)); for (const s of [-1, 1]) b.add(put(cyl(0.012, 0.012, 0.1, 0xe87a6a, 4), s * 0.05, 0.05, 0));
  const ph = (o.seed ?? 1) * 1.7; g.userData.update = (t) => { head.position.z = 0.17 + Math.max(0, Math.sin(t * 7 + ph)) * 0.04; head.rotation.y = Math.sin(t * 1.3 + ph) * 0.5; }; return g; }

// ---------- árvore genealógica que se enrosca: p.grow 0..1 (gerações aparecem), p.tangle 0..1 (ligações entre primos), p.sick 0..1 (nós doentes) ----------
export function arvoreGen(o = {}) { const g = new THREE.Group(), R = seeded(12), gens = [2, 3, 4, 5], nodes = [], links = [], tangles = [];
  const nodeM = [mat(0xf2c230), mat(0x2a6ae0)], red = glow(0xe83a3a, 0.6), lineM = mat(0xf4f4f0), redLine = glow(0xe83a3a, 0.8);
  const bar = (a, b, m, r = 0.045) => { const d = b.clone().sub(a), L = d.length(), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 5), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return c; };
  gens.forEach((n, gi) => { for (let i = 0; i < n; i++) { const p = V((i - (n - 1) / 2) * 1.5, 4.6 - gi * 1.45, (R() - 0.5) * 0.4); const m = put(mesh(new THREE.IcosahedronGeometry(0.28, 0), nodeM[(i + gi) % 2]), p.x, p.y, p.z); m.userData.gen = gi; g.add(m); nodes.push({ m, gi, i, p }); } });
  const byGen = (gi) => nodes.filter((q) => q.gi === gi);
  for (let gi = 1; gi < gens.length; gi++) byGen(gi).forEach((c, k) => { const par = byGen(gi - 1); [par[Math.min(par.length - 1, Math.floor(k * par.length / byGen(gi).length))], par[Math.min(par.length - 1, Math.ceil(k * par.length / byGen(gi).length))]].forEach((pp) => { const l = bar(pp.p, c.p, lineM); l.userData.gen = gi; g.add(l); links.push(l); }); });
  for (let gi = 2; gi < gens.length; gi++) { const L = byGen(gi); for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[L.length - 1 - k]; if (a === b) continue; const mid = a.p.clone().add(b.p).multiplyScalar(0.5).add(V(0, 0.7 + R() * 0.3, 0.3)); const l1 = bar(a.p, mid, redLine, 0.035), l2 = bar(mid, b.p, redLine, 0.035); [l1, l2].forEach((l) => { l.userData.gen = gi; l.userData.k = tangles.length / 2; g.add(l); tangles.push(l); }); } }
  g.userData.parts = { nos: nodes.map((q) => q.m) }; g.userData.anchors = { top: V(0, 5.2, 0), bottom: V(0, 0.2, 0) };
  g.userData.update = (t, p = {}) => { const gr = (p.grow ?? 1) * gens.length, tg = p.tangle ?? 0, sk = p.sick ?? 0;
    nodes.forEach((q) => { const k = Math.min(1, Math.max(0, gr - q.gi)); q.m.visible = k > 0.01; q.m.scale.setScalar(k < 1 ? 0.6 + 0.52 * Math.sin(k * Math.PI * 0.75) : 1); const ill = q.gi >= 2 && ((q.i * 7 + q.gi * 3) % 4 === 0 || (q.gi === 3 && q.i % 2 === 0)) && sk > (q.gi - 1.5) / 2.5; if (ill) { q.m.material = red; q.m.scale.multiplyScalar(1 + 0.12 * Math.sin(t * 10)); } else q.m.material = nodeM[(q.i + q.gi) % 2]; });
    links.forEach((l) => { l.visible = gr - l.userData.gen > 0.6; }); tangles.forEach((l, i) => { l.visible = tg * tangles.length > i && gr - l.userData.gen > 0.6; }); };
  return g; }

// ---------- nave de geração ----------
export function nave(o = {}) { const g = new THREE.Group(), white = mat(0xf0f0f4), red = mat(0xc8282a), steel = mat(0x4a5262, { metalness: 0.4 });
  g.add(put(cyl(1.6, 1.6, 9, white, 12), 0, 5.5, 0), put(mesh(new THREE.ConeGeometry(1.6, 3.2, 12), red), 0, 11.6, 0), put(cyl(1.2, 1.7, 1.2, steel, 12), 0, 0.6, 0));
  for (let i = 0; i < 4; i++) { const f = put(rbox(0.15, 2.6, 1.6, red, 0.03, 1), Math.cos(i * Math.PI / 2) * 1.9, 1.8, Math.sin(i * Math.PI / 2) * 1.9); f.rotation.y = -i * Math.PI / 2; g.add(f); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const w = put(new THREE.Mesh(new THREE.CircleGeometry(0.18, 8), glow(0x8ad0ff, 0.6)), Math.sin(a) * 1.61, 4 + r * 2, Math.cos(a) * 1.61); w.rotation.y = a; g.add(w); }
  g.add(put(cyl(2.6, 2.8, 0.3, 0x9a9aa0, 14), 0, 0.15, 0)); for (const s of [-1, 1]) g.add(put(rbox(0.3, 9, 0.3, steel, 0.03, 1), s * 3.2, 4.5, 0), put(rbox(1.6, 0.2, 0.2, steel, 0.02, 1), s * 2.4, 7, 0));
  g.userData.parts = { nave: [g.children[0]] }; g.userData.solidBox = { min: [-2.8, 0, -2.8], max: [2.8, 13, 2.8] }; g.userData.heightAt = (x, z) => (Math.hypot(x, z) < 2.7 ? 0.3 : -1e9); g.userData.anchors = { top: V(0, 13.5, 0) }; return g; }

// ---------- celular e roteador ----------
export function celular(o = {}) { const g = new THREE.Group(); g.add(put(rbox(0.8, 1.6, 0.1, 0x1c1e24, 0.06, 2), 0, 0.8, 0));
  const scr = ctex('ep-cel', 256, 512, (q, w, h) => { q.fillStyle = '#10141c'; q.fillRect(0, 0, w, h); q.fillStyle = '#e8ecf4'; q.font = FONT(26); q.fillText('00:00', 18, 44); for (let i = 0; i < 4; i++) { q.fillStyle = '#5a5e6a'; q.fillRect(160 + i * 18, 40 - i * 8 - 8, 12, i * 8 + 8); } q.strokeStyle = '#e83a3a'; q.lineWidth = 6; q.beginPath(); q.moveTo(156, 8); q.lineTo(234, 44); q.stroke();
    q.fillStyle = '#e83a3a'; q.font = FONT(40); q.textAlign = 'center'; q.fillText('SEM', w / 2, 240); q.fillText('SERVIÇO', w / 2, 290); q.fillStyle = '#5a5e6a'; q.font = FONT(22); q.fillText('chamada falhou', w / 2, 350); });
  g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), new THREE.MeshBasicMaterial({ map: scr })), 0, 0.8, 0.052)); g.userData.parts = { tela: [g.children[0]] }; g.userData.anchors = { tela: V(0, 1.3, 0.1) }; return g; }
export function roteador(o = {}) { const g = new THREE.Group(); g.add(put(rbox(0.9, 0.18, 0.6, 0xf4f4f0, 0.05, 2), 0, 0.09, 0)); for (const s of [-1, 1]) { const a = put(cyl(0.03, 0.03, 0.7, 0x2a2c34, 6), s * 0.35, 0.5, -0.25); a.rotation.z = s * 0.2; g.add(a); } for (let i = 0; i < 4; i++) g.add(put(ico(0.03, 0x3a3e46, 0), -0.25 + i * 0.16, 0.15, 0.3)); return g; }

// ---------- geladeira aberta e podre (moscas voando) ----------
export function geladeira(o = {}) { const g = new THREE.Group(), w = 1.1, h = 2.0, d = 0.8, body = mat(0xf0f0ec), green = mat(0x6a8a2a), brown = mat(0x6a4a24);
  g.add(put(rbox(w, 0.08, d, body, 0.02, 1), 0, h, 0), put(rbox(w, 0.08, d, body, 0.02, 1), 0, 0.04, 0), put(rbox(0.08, h, d, body, 0.02, 1), -w / 2, h / 2, 0), put(rbox(0.08, h, d, body, 0.02, 1), w / 2, h / 2, 0), put(rbox(w, h, 0.06, mat(0xd8d8d0), 0.02, 1), 0, h / 2, -d / 2));
  for (const y of [0.6, 1.1, 1.55]) g.add(put(rbox(w - 0.1, 0.03, d - 0.1, 0xc8e0e8, 0.01, 1), 0, y, 0));
  const piv = new THREE.Group(); piv.position.set(w / 2, 0, d / 2); g.add(piv); const door = put(rbox(w, h, 0.08, body, 0.02, 1), -w / 2, h / 2, 0.04); piv.add(door); piv.rotation.y = 115 * D;
  g.add(put(cyl(0.12, 0.12, 0.3, 0xe8e0c0, 8), -0.25, 0.8, 0), put(ico(0.16, green, 0), 0.2, 0.75, 0.05), put(ico(0.14, brown, 0), -0.2, 1.25, 0.05), put(rbox(0.4, 0.15, 0.3, green, 0.03, 1), 0.15, 1.2, 0), put(ico(0.1, green, 0), 0.25, 1.7, 0.1));
  const flies = []; for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 3), basic(0x101010)); g.add(f); flies.push(f); }
  g.userData.update = (t) => flies.forEach((f, i) => { const a = t * (3 + i * 0.4) + i * 1.3; f.position.set(Math.cos(a) * (0.5 + 0.2 * Math.sin(i)), 1.2 + Math.sin(a * 1.7 + i) * 0.5, 0.6 + Math.sin(a) * 0.35); });
  g.userData.solidBox = { min: [-w / 2, 0, -d / 2], max: [w / 2, h, d / 2] }; g.userData.anchors = { top: V(0, h + 0.2, 0) }; return g; }

// ---------- antena de cabo de vassoura, painel solar, rádio ----------
export function antena(o = {}) { const g = new THREE.Group(); g.add(put(cyl(0.04, 0.04, 2.6, 0xc89a50, 6), 0, 1.3, 0), put(rbox(0.5, 0.25, 0.08, 0xc8282a, 0.03, 1), 0, 0.12, 0));   // cabo + cerdas
  const wire = mat(0xb8c0cc, { metalness: 0.6 }); for (const s of [-1, 1]) { const w = put(cyl(0.015, 0.015, 2.4, wire, 4), s * 1.2, 2.5, 0); w.rotation.z = Math.PI / 2 + s * 0.12; g.add(w); }
  g.add(put(rbox(0.12, 0.12, 0.12, 0x2a2c34, 0.02, 1), 0, 2.5, 0)); const rings = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 32), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0, depthWrite: false })); r.position.y = 2.5; r.rotation.x = Math.PI / 2; r.userData.noInk = true; g.add(r); rings.push(r); }
  g.userData.parts = { antena: [g.children[0]] }; g.userData.anchors = { top: V(0, 2.8, 0) };
  g.userData.update = (t, p = {}) => rings.forEach((r, i) => { const k = ((t * 0.8 + i / 3) % 1), on = p.tx ?? 0; r.scale.setScalar(0.3 + k * 4); r.material.opacity = on * (1 - k) * 0.8; });
  g.userData.solidBox = { min: [-0.05, 0, -0.05], max: [0.05, 2.6, 0.05] }; return g; }
export function painel(o = {}) { const g = new THREE.Group(), tilt = new THREE.Group(); tilt.position.y = 0.6; tilt.rotation.x = -32 * D; g.add(tilt);
  const cells = ctex('ep-cells', 256, 160, (q, w, h) => { q.fillStyle = '#d8dce4'; q.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const gr = q.createLinearGradient(0, 0, 40, 36); gr.addColorStop(0, '#1c3a8a'); gr.addColorStop(1, '#2a5ac8'); q.fillStyle = gr; q.fillRect(4 + x * 42, 4 + y * 39, 38, 35); } });
  const pan = put(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 1.4), new THREE.MeshStandardMaterial({ map: cells, roughness: 0.25, metalness: 0.3, flatShading: true })), 0, 0, 0); tilt.add(pan);
  for (const s of [-1, 1]) g.add(put(cyl(0.04, 0.04, 0.9, 0x4a5262, 6), s * 0.9, 0.45, 0.3), put(cyl(0.04, 0.04, 0.4, 0x4a5262, 6), s * 0.9, 0.2, -0.4));
  g.userData.parts = { painel: [pan] }; g.userData.anchors = { top: V(0, 1.2, 0) }; g.userData.solidBox = { min: [-1.1, 0, -0.7], max: [1.1, 1.1, 0.7] }; return g; }
// rádio amador: p.on, p.mode 'static'|'flat'|'voice' (tela com a onda), p.glow
export function radio(o = {}) { const g = new THREE.Group(), s = o.s || 1;
  const body = put(rbox(0.9, 0.42, 0.5, 0x3a3e46, 0.04, 2), 0, 0.21, 0); g.add(body); g.add(put(rbox(0.92, 0.04, 0.52, 0x2a2c34, 0.02, 1), 0, 0.42, 0));
  const scr = canvasTex(256, 96), screen = put(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshBasicMaterial({ map: scr.t })), -0.16, 0.26, 0.252); g.add(screen);
  for (let i = 0; i < 3; i++) { const k = put(cyl(0.045, 0.045, 0.05, 0xb8c0cc, 10), 0.18 + i * 0.1, 0.27, 0.27); k.rotation.x = Math.PI / 2; g.add(k); }
  for (let i = 0; i < 5; i++) g.add(put(rbox(0.36, 0.012, 0.01, 0x1c1e24, 0.002, 1), 0.26, 0.09 + i * 0.022, 0.252));
  const led = put(ico(0.02, 0x3a3e46, 0), -0.36, 0.12, 0.26); g.add(led);
  const mic = put(microfone(), 0.55, 0.12, 0.2); mic.rotation.z = -0.4; g.add(mic); g.scale.setScalar(s);
  let lastKey = '';
  g.userData.parts = { radio: [body] }; g.userData.anchors = { tela: V(-0.16 * s, 0.6 * s, 0.3 * s), top: V(0, 0.7 * s, 0) };
  g.userData.update = (t, p = {}) => { const on = p.on ?? 1, mode = p.mode || 'static', fr = Math.floor(t * 15); const key = on + mode + fr; led.material = on ? glow(0x2ab060, 1.5) : mat(0x3a3e46); if (key === lastKey) return; lastKey = key;
    const q = scr.g, w = 256, h = 96, R = seeded(fr + 3); q.fillStyle = on ? '#0e2a1a' : '#0a0c10'; q.fillRect(0, 0, w, h); if (!on) { scr.t.needsUpdate = true; return; }
    q.strokeStyle = '#5aff8a'; q.lineWidth = 3; q.beginPath(); for (let x = 0; x <= w; x += 4) { const y = mode === 'flat' ? h / 2 : mode === 'voice' ? h / 2 + Math.sin(x * 0.12 + t * 18) * 30 * Math.abs(Math.sin(x * 0.03 + t * 3)) : h / 2 + (R() - 0.5) * 70; x ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke();
    q.fillStyle = '#5aff8a'; q.font = FONT(16); q.fillText('7.074 MHz', 6, 18); scr.t.needsUpdate = true; };
  g.userData.solidBox = { min: [-0.45 * s, 0, -0.25 * s], max: [0.45 * s, 0.44 * s, 0.25 * s] }; return g; }
export function mesa(o = {}) { const g = new THREE.Group(), w = o.w || 1.8, d = o.d || 0.9, h = o.h || 0.78, m = mat(0x9a6a3a); g.add(put(rbox(w, 0.06, d, m, 0.02, 1), 0, h, 0)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(put(rbox(0.07, h, 0.07, m, 0.01, 1), sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08)));
  g.userData.solidBox = { min: [-w / 2, 0, -d / 2], max: [w / 2, h + 0.03, d / 2] }; g.userData.anchors = { top: V(0, h + 0.4, 0) }; return g; }
export function cadeira(o = {}) { const g = new THREE.Group(), m = mat(0x7a4a2a); g.add(put(rbox(0.5, 0.06, 0.5, m, 0.02, 1), 0, 0.46, 0), put(rbox(0.5, 0.55, 0.06, m, 0.02, 1), 0, 0.75, -0.22)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(put(rbox(0.05, 0.46, 0.05, m, 0.01, 1), sx * 0.2, 0.23, sz * 0.2)); return g; }
export function sofa(o = {}) { const g = new THREE.Group(), m = mat(o.color ?? 0x8a3a3a); g.add(put(rbox(2.2, 0.45, 0.9, m, 0.08, 2), 0, 0.3, 0), put(rbox(2.2, 0.7, 0.25, m, 0.08, 2), 0, 0.7, -0.35)); for (const s of [-1, 1]) g.add(put(rbox(0.25, 0.6, 0.9, shade(o.color ?? 0x8a3a3a, -0.08), 0.06, 2), s * 1.1, 0.45, 0));
  g.userData.heightAt = (x, z) => (Math.abs(x) < 1 && Math.abs(z) < 0.45 ? 0.52 : -1e9); return g; }

// ---------- Terra com ionosfera e onda que quica ----------
// p.wave 0..1 (desenha a onda), p.iono (opacidade da ionosfera), p.spin (graus), p.from/p.to [lat, lon] da onda, p.hops
export function terra(o = {}) { const g = new THREE.Group(), r = o.r || 6, spin = new THREE.Group(); g.add(spin);
  const geo = new THREE.IcosahedronGeometry(r, 4), pos = geo.attributes.position, col = [], tmp = new THREE.Vector3(), cols = { sea: new THREE.Color(0x2a6ae0), land: new THREE.Color(0x5aa23a), land2: new THREE.Color(0x8cc84a), sand: new THREE.Color(0xd2a878), ice: new THREE.Color(0xf4f4f0) };
  const noise = (v) => Math.sin(v.x * 0.9 + 1.3) * Math.cos(v.y * 1.1 - 0.4) + Math.sin(v.z * 1.3 + v.x * 0.4) * 0.8 + Math.sin(v.y * 2.3 + v.z * 1.7) * 0.35;
  for (let i = 0; i < pos.count; i += 3) { tmp.set(0, 0, 0); for (let k = 0; k < 3; k++) tmp.add(V(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k))); tmp.multiplyScalar(1 / 3 / r * 3); const n = noise(tmp), lat = Math.abs(tmp.y / 3);
    const c = lat > 0.86 ? cols.ice : n > 0.55 ? (n > 0.95 ? cols.land : cols.land2) : n > 0.42 ? cols.sand : cols.sea; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const earth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8 })); spin.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.04, 32, 20), new THREE.MeshBasicMaterial({ color: 0x8ac8ff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.BackSide })); atm.userData.noInk = true; g.add(atm);
  const iono = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 1.13, 3), new THREE.MeshStandardMaterial({ color: 0xb080ff, emissive: 0x8a50ff, emissiveIntensity: 0.5, transparent: true, opacity: 0, depthWrite: false, flatShading: true, wireframe: false, side: THREE.DoubleSide })); iono.userData.noInk = true; g.add(iono);
  const ionoW = new THREE.Mesh(iono.geometry, new THREE.MeshBasicMaterial({ color: 0xd8b8ff, wireframe: true, transparent: true, opacity: 0, depthWrite: false })); ionoW.userData.noInk = true; g.add(ionoW);
  const pin = (lat, lon, c) => { const m = new THREE.Group(); const v = ll(lat, lon, r); m.position.copy(v); m.lookAt(v.clone().multiplyScalar(2)); m.add(put(mesh(new THREE.ConeGeometry(0.18, 0.5, 6), glow(c, 0.8)), 0, 0, 0.25).rotateX(Math.PI / 2)); spin.add(m); return m; };
  const ll = (lat, lon, rr) => V(rr * Math.cos(lat * D) * Math.sin(lon * D), rr * Math.sin(lat * D), rr * Math.cos(lat * D) * Math.cos(lon * D));
  const A = o.from || [-15, -10], B = o.to || [35, 60], hops = o.hops || 3; const pA = pin(...A, 0xffd23c), pB = o.target !== false ? pin(...B, 0xe83a3a) : null;
  // onda: zigue-zague entre o chão (r) e a ionosfera (1.13 r) ao longo do grande círculo A→B
  const va = ll(...A, 1), vb = ll(...B, 1), ang = va.angleTo(vb), axis = va.clone().cross(vb).normalize(), pts = [];
  const N = 240; for (let i = 0; i <= N; i++) { const u = i / N, ph = (u * hops) % 1, hgt = 1 + 0.13 * (ph < 0.5 ? ph * 2 : 2 - ph * 2); pts.push(va.clone().applyAxisAngle(axis, ang * u).multiplyScalar(r * (hgt + 0.005))); }
  const wgeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.0), 600, 0.06, 5, false), wave = new THREE.Mesh(wgeo, new THREE.MeshBasicMaterial({ color: 0xffd23c })); wave.userData.noInk = true; spin.add(wave);
  const idxCount = wgeo.index.count; wgeo.setDrawRange(0, 0);
  g.userData.parts = { ionosfera: [iono], terra: [earth] }; g.userData.anchors = { top: V(0, r * 1.2, 0), A: pA.position, B: pB ? pB.position : V(0, 0, 0) };
  g.userData.update = (t, p = {}) => { spin.rotation.y = (p.spin ?? 0) * D; const io = p.iono ?? 0; iono.material.opacity = io * 0.22; ionoW.material.opacity = io * 0.35; iono.material.emissiveIntensity = 0.5 + 0.2 * Math.sin(t * 3);
    const wv = Math.max(0, Math.min(1, p.wave ?? 0)); wgeo.setDrawRange(0, Math.floor(idxCount * wv / 6) * 6); if (pB) pB.visible = (p.showB ?? 1) > 0; };
  return g; }
// satélite: p.ang (graus na órbita), p.rad (raio), p.inc (inclinação), p.burn 0..1 (rastro de fogo); tipo 'low' (Starlink, chato) ou 'gps' (dourado)
export function sat(o = {}) { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const gps = o.kind === 'gps';
  b.add(put(rbox(gps ? 0.5 : 0.6, gps ? 0.5 : 0.12, gps ? 0.5 : 0.35, gps ? 0xd8a838 : 0xb8c0cc, 0.03, 1), 0, 0, 0));
  const cells = new THREE.MeshStandardMaterial({ color: 0x2a4ac8, roughness: 0.3, metalness: 0.4, flatShading: true }); if (gps) for (const s of [-1, 1]) b.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.45), cells), s * 0.95, 0, 0)); else b.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.4), cells), 0.95, 0.02, 0));
  const trail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.4, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); trail.userData.noInk = true; g.add(trail);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0 })); core.userData.noInk = true; g.add(core);
  g.userData.parts = { sat: [b.children[0]] }; g.userData.anchors = { c: V(0, 0.6, 0) };
  g.userData.update = (t, p = {}) => { const a = (p.ang ?? 0) * D, R = p.rad ?? 8, inc = (p.inc ?? 20) * D; const x = R * Math.sin(a), z = R * Math.cos(a), y = z * Math.sin(inc) * 0.3; g.position.set(x, y + (p.y ?? 0), z * Math.cos(inc));
    const ta = a + 0.05, tx = R * Math.sin(ta), tz = R * Math.cos(ta); const dir = V(tx - x, 0, tz - z).normalize(); b.rotation.set(t * 0.4, Math.atan2(dir.x, dir.z), 0.3);
    const bu = p.burn ?? 0; trail.material.opacity = bu * 0.8; core.material.opacity = bu; b.visible = bu < 0.97; trail.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate()); trail.position.copy(dir.clone().multiplyScalar(-1.2 * bu)); trail.scale.setScalar(0.4 + bu); };
  return g; }
// estação de controle abandonada: prédio baixo + antena parabólica grande, mato
export function estacao(o = {}) { const g = new THREE.Group(), R = seeded(9); g.add(put(rbox(6, 2.8, 4, 0xd8d4cc, 0.04, 1), 0, 1.4, 0)); vines(g, 6, 2.8, 2.05, R);
  const dish = new THREE.Group(); dish.position.set(0, 2.8, -0.5); g.add(dish); dish.add(put(cyl(0.3, 0.5, 2.4, 0xb8c0cc, 8), 0, 1.2, 0)); const bowl = new THREE.Mesh(new THREE.SphereGeometry(3, 18, 8, 0, Math.PI * 2, 0, 0.9), mat(0xf4f4f0, { side: THREE.DoubleSide })); bowl.position.y = 5.6; bowl.rotation.x = Math.PI - 0.9; dish.add(bowl);
  dish.add(put(cyl(0.05, 0.05, 2.5, 0x4a5262, 5), 0, 4.4, 1.3).rotateX(-0.9));
  for (let i = 0; i < 4; i++) { const v = mesh(new THREE.BoxGeometry(0.12, 2 + R() * 1.4, 0.1), 0x3a8a3a); v.position.set(-0.3 + i * 0.2, 1.2, 0.35); dish.add(v); }
  g.userData.parts = { estacao: [bowl] }; g.userData.solidBox = { min: [-3, 0, -2], max: [3, 2.8, 2] }; g.userData.anchors = { top: V(0, 9, 0) }; return g; }
// GPS: aparelho com mapa; p.drift 0..1 (a bolinha "você está aqui" escorrega da terra para o mar)
export function gps(o = {}) { const g = new THREE.Group(); g.add(put(rbox(1.5, 1.1, 0.14, 0x2a2c34, 0.08, 2), 0, 0, 0)); const cv = canvasTex(512, 360), scr = put(new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.92), new THREE.MeshBasicMaterial({ map: cv.t })), 0, 0, 0.075); g.add(scr);
  let last = -1; g.userData.anchors = { tela: V(0, 0.7, 0.1) };
  g.userData.update = (t, p = {}) => { const k = Math.round((p.drift ?? 0) * 40) / 40; if (k === last) return; last = k; const q = cv.g, w = 512, h = 360;
    q.fillStyle = '#3a8ad8'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(255,255,255,0.15)'; q.lineWidth = 1; for (let x = 0; x < w; x += 32) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, h); q.stroke(); } for (let y = 0; y < h; y += 32) { q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke(); }
    q.fillStyle = '#8cc84a'; q.beginPath(); q.moveTo(0, 0); q.lineTo(250, 0); q.bezierCurveTo(230, 80, 280, 140, 220, 200); q.bezierCurveTo(180, 260, 210, 320, 170, h); q.lineTo(0, h); q.fill(); q.fillStyle = '#d2a878'; q.fillRect(40, 120, 160, 10); q.fillRect(110, 40, 10, 260);
    q.fillStyle = '#ffffff'; q.font = FONT(18); q.fillText('OCEANO', 330, 300); const px = 120 + k * 280, py = 150 + k * 60; q.fillStyle = 'rgba(42,106,224,0.35)'; q.beginPath(); q.arc(px, py, 22 + k * 60, 0, 6.3); q.fill(); q.fillStyle = '#ffffff'; q.beginPath(); q.arc(px, py, 14, 0, 6.3); q.fill(); q.fillStyle = '#e83a3a'; q.beginPath(); q.arc(px, py, 9, 0, 6.3); q.fill();
    q.fillStyle = '#1c1a2a'; q.fillRect(0, 0, w, 40); q.fillStyle = '#ffd23c'; q.font = FONT(20); q.fillText('VOCÊ ESTÁ AQUI', 14, 28); q.fillStyle = k > 0.3 ? '#e83a3a' : '#2ab060'; q.fillText(`ERRO: ${Math.round(5 + k * 4000)} m`, 300, 28); cv.t.needsUpdate = true; };
  return g; }
export function lua() { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 1), new THREE.MeshBasicMaterial({ color: 0xf4f0d8, fog: false })); const g = grp(m); g.userData.noInk = true; return g; }
export function carroVelho(o = {}) { const g = new THREE.Group(), c = mat(o.color ?? 0x8a5a3a, { roughness: 0.95 }), R = seeded(o.seed ?? 4); g.add(put(rbox(1.8, 0.7, 3.8, c, 0.1, 2), 0, 0.5, 0), put(rbox(1.6, 0.55, 2.0, c, 0.1, 2), 0, 1.1, -0.3), put(rbox(1.62, 0.4, 1.6, 0x2a3040, 0.05, 1), 0, 1.15, -0.2));
  for (const [x, z] of [[-0.9, 1.2], [0.9, 1.2], [-0.9, -1.2], [0.9, -1.2]]) { const w = put(cyl(0.34, 0.34, 0.25, 0x1c1c20, 10), x, 0.22, z); w.rotation.z = Math.PI / 2; g.add(w); } vines(g, 1.8, 1.0, 1.95, R); for (let i = 0; i < 5; i++) g.add(put(ico(0.3 + R() * 0.3, 0x4aaa44, 0), (R() - 0.5) * 2, 0.3, (R() - 0.5) * 3.8));
  g.userData.solidBox = { min: [-0.9, 0, -1.9], max: [0.9, 1.4, 1.9] }; return g; }

Object.assign(REGISTRY.props, { casa, porta, lata, peDeCabra, lanterna, pombo, arvoreGen, nave, celular, roteador, geladeira, antena, painel, radio, mesa, cadeira, sofa, terra, sat, estacao, gps, lua, carroVelho, satDots });

// ---------- cenários ----------
// bairro abandonado (mato no asfalto, casas vazias, prédios ao fundo); a casa do protagonista entra como prop 'casa'
function bairro(o = {}) { const g = new THREE.Group(), R = seeded(o.seed ?? 31), night = !!o.night;
  g.add(night ? skyNight() : skyDay(), planeY(800, 800, new THREE.MeshStandardMaterial({ map: grassTex(night), roughness: 1 }), -0.02));
  const road = planeY(260, 7, new THREE.MeshStandardMaterial({ map: crackTex(), roughness: 0.95, color: night ? 0x6a7088 : 0xffffff }), 0.005); road.position.z = 9; g.add(road);
  for (let i = 0; i < 26; i++) g.add(put(ico(0.25 + R() * 0.3, 0x4aaa44, 0), -60 + R() * 120, 0.1, 6 + R() * 6));      // mato rompendo o asfalto
  const H = [[-12, -1, 0xf2e2a0, 0xd8482a], [12, -1, 0xb8d8e8, 0x8a3a2a], [-22, -1, 0xe8a8a0, 0x5a5a6a], [22, -1, 0xd8e8b0, 0xd8482a]];
  H.forEach(([x, z, wall, roof], i) => { const h = house2({ seed: i + 2, wall, roof, w: 7, d: 6 }); h.position.set(x, 0, z); g.add(h); vines(h, 7, 2.6, 3.1, R); });
  for (let i = 0; i < 9; i++) { const b = building({ seed: i, floors: 4 + (i % 4) * 2, w: 9, d: 8, wall: [0xd8c8b0, 0xc8d0d8, 0xe0d0c0][i % 3] }); b.position.set(-64 + i * 16, 0, -46 - (i % 3) * 8); g.add(b); vines(b, 9, 6 + (i % 3) * 3, 4.05, R); }
  for (let i = 0; i < 18; i++) { const t = tree2({ s: 0.9 + R() * 0.6, kind: R() > 0.7 ? 'pine' : 'round', seed: i }); const x = -40 + R() * 80; if (Math.abs(x) < 6) continue; t.position.set(x, 0, -6 - R() * 26); g.add(t); }
  for (let i = 0; i < 12; i++) { const b = bush({ seed: i, s: 1 + R() * 0.6 }); const x = -30 + R() * 60; if (Math.abs(x) < 5) continue; b.position.set(x, 0, 3 + R() * 3); g.add(b); }
  if (!night) [[-30, 30, -90, 3], [25, 36, -120, 3.6], [60, 28, -80, 2.6]].forEach(([x, y, z, s], i) => { const c = cloud2({ s, seed: i + 3 }); c.position.set(x, y, z); g.add(c); });
  else { const m = lua().children[0]; m.position.set(-60, 70, -220); g.add(m); }
  return { g, bg: night ? 0x0a1030 : 0xbfe0ff, night, ground: () => 0, light: night ? { sky: 0x6a7ab8, ground: 0x1a2030, hemiI: 0.9, sun: 0xb8c8ff, sunI: 0.9, pos: [-6, 10, 8] } : undefined }; }
// sala à noite (parede azul-marinho, janela com lua, luz quente), porta na parede do fundo em x = PORTA_X
function sala(o = {}) { const g = new THREE.Group(), W = 9, Dp = 7, H = 3.2, wall = mat(o.wall ?? 0x2a3460, { roughness: 0.95 }), DX = o.doorX ?? 1.6, dw = 1.3, dh = 2.5;
  g.add(planeY(W, Dp + 4, new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.9 }), 0));
  // parede do fundo (z = -Dp/2) com vão da porta e janela
  const zb = -Dp / 2, L = DX - dw / 2 + W / 2, Rr = W / 2 - (DX + dw / 2);
  g.add(put(rbox(L, H, 0.2, wall, 0.02, 1), -W / 2 + L / 2, H / 2, zb), put(rbox(Rr, H, 0.2, wall, 0.02, 1), W / 2 - Rr / 2, H / 2, zb), put(rbox(dw, H - dh, 0.2, wall, 0.02, 1), DX, dh + (H - dh) / 2, zb));
  for (const s of [-1, 1]) g.add(put(rbox(0.2, H, Dp + 4, wall, 0.02, 1), s * W / 2, H / 2, 0));
  const win = put(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), basic(0xffffff, { map: ctex('ep-janela', 128, 96, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1030'); gr.addColorStop(1, '#2a3468'); q.fillStyle = gr; q.fillRect(0, 0, w, h); q.fillStyle = '#f4f0d8'; q.beginPath(); q.arc(90, 30, 14, 0, 6.3); q.fill(); for (let i = 0; i < 30; i++) { q.fillStyle = '#fff'; q.fillRect(Math.random() * w, Math.random() * h * 0.7, 1, 1); } q.fillStyle = '#10182a'; q.fillRect(0, 70, w, 26); }) })), -2.2, 1.7, zb + 0.11);
  g.add(win, put(rbox(1.8, 0.1, 0.25, 0xf4f0e8, 0.02, 1), -2.2, 1.05, zb + 0.15), put(rbox(1.8, 0.08, 0.12, 0xf4f0e8, 0.02, 1), -2.2, 2.34, zb + 0.12), put(rbox(0.08, 1.3, 0.12, 0xf4f0e8, 0.02, 1), -2.2, 1.7, zb + 0.12));
  // lá fora (atrás da porta): quintal à noite
  const out = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), basic(0xffffff, { map: ctex('ep-fora', 256, 160, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1030'); gr.addColorStop(0.6, '#2a3468'); gr.addColorStop(0.61, '#1a3020'); gr.addColorStop(1, '#2c4a3a'); q.fillStyle = gr; q.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { q.fillStyle = 'rgba(255,255,255,0.8)'; q.fillRect((i * 53) % w, (i * 31) % (h * 0.55), 1, 1); } q.fillStyle = '#16241a'; for (let i = 0; i < 8; i++) { q.beginPath(); q.arc(i * 36, h * 0.62, 16 + (i % 3) * 6, Math.PI, 0); q.fill(); } }) }));
  out.position.set(DX, 3.5, zb - 5); g.add(out); g.add(planeY(6, 6, mat(0x2c4a3a), -0.01).translateX(DX).translateY(-(zb - 3)));
  // luz quente de vela/lampião
  const lamp = new THREE.PointLight(0xffb060, 6, 9, 1.6); lamp.position.set(-2.5, 2.2, 0.5); g.add(lamp);
  return { g, bg: 0x0a1030, night: true, ground: () => 0, light: { sky: 0x8a9ad8, ground: 0x2a2030, hemiI: 1.1, sun: 0xffd0a0, sunI: 1.0, pos: [2, 6, 6] } }; }
// espaço (fundo preto estrelado, sol de lado)
function espaco(o = {}) { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 14), basic(0xffffff, { map: ctex('ep-stars', 1024, 512, (q, w, h) => { const R = seeded(2); q.fillStyle = '#04060e'; q.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { q.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; const s = R() > 0.95 ? 2 : 1; q.fillRect(R() * w, R() * h, s, s); } }), side: THREE.BackSide, fog: false, depthWrite: false }));
  g.add(st); return { g, bg: 0x04060e, ground: () => 0, flat: true, light: { sky: 0x8aa8ff, ground: 0x101020, hemiI: 0.55, sun: 0xfff2dc, sunI: 2.6, pos: [14, 6, 10], fillI: 0.35 } }; }

Object.assign(REGISTRY.scenes, { bairro, sala, espaco }); if (REGISTRY.scenes2) Object.assign(REGISTRY.scenes2, { bairro, sala, espaco });
