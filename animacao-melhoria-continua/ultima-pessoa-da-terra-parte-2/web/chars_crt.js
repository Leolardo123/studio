// CÓPIA (2026-11-25) do personagem PS1 da skill retro-crt-short, a pedido do usuário ("igual o estilo crt"). Isolado: não importa nada da retro.
// Personagens low poly no estilo PS1 (~1,8 unidade de altura, ~5 cabeças): corpo humanoide articulado (ombro, cotovelo, quadril, joelho),
// roupa com textura em pixel art, cabelo/chapéu modelados, acessórios, e o rosto como decal trocável de faces.js (60 expressões, 48x32).
// makeChar(def) -> group; poseChar(c, pose, t, opts) anima; setFace(c, name) troca a expressão. A API é a mesma do boneco antigo.
import * as THREE from './lib/three.module.js';
import { faceTexture, FW, FH } from './faces_crt.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; };
const shade = (h, t) => '#' + new THREE.Color(h).offsetHSL(0, 0, t).getHexString();
/** caixa afunilada: escala os vértices de cima (tx, tz) e de baixo (bx, bz). É a peça básica de tronco, coxa, cabeça... */
const tbox = (w, h, d, tx = 1, tz = 1, bx = 1, bz = 1) => { const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const up = P.getY(i) > 0; P.setX(i, P.getX(i) * (up ? tx : bx)); P.setZ(i, P.getZ(i) * (up ? tz : bz)); } return g; };
const pixTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };

export const OUTFITS = ['tshirt', 'shirt', 'suit', 'labcoat', 'hoodie', 'jacket', 'overalls', 'armor', 'uniform', 'vest', 'dress', 'robe', 'sweater', 'tank'];
export const HAIR_STYLES = ['short', 'long', 'bob', 'pony', 'bun', 'spiky', 'afro', 'mohawk', 'bald'];
export const HATS = ['none', 'hair', 'cap', 'beanie', 'cone', 'horns', 'crown', 'helmet', 'hardhat', 'tophat', 'headband', 'hood'];
export const ACCESSORIES = ['glasses', 'backpack', 'scarf', 'apron', 'cape', 'beard', 'headphones', 'badge', 'gloves', 'boots', 'bag'];
const SHORT_SLEEVES = new Set(['tshirt', 'overalls', 'vest', 'tank', 'dress']);

/** Textura 32x32 da frente (ou das costas) do tronco. Topo = ombros, base = cintura. */
function clothTex(kind, d, back) {
  const B = d.body, A = d.accent, dk = shade(B, -0.1), lt = shade(B, 0.08), skin = d.skin;
  return pixTex(32, 32, (g) => {
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const base = kind === 'labcoat' ? '#f1f1ee' : kind === 'armor' ? '#8b93a8' : B, bdk = shade(base, -0.1), blt = shade(base, 0.08);
    R(0, 0, 32, 32, base); R(0, 0, 3, 32, bdk); R(29, 0, 3, 32, bdk); R(0, 28, 32, 4, bdk);                 // sombra nas laterais e na barra
    for (let y = 9; y < 27; y += 6) { R(5, y, 4, 1, bdk); R(23, y + 2, 4, 1, bdk); }                           // dobras do tecido
    R(4, 2, 9, 1, blt); R(19, 2, 9, 1, blt);                                                                 // luz nos ombros
    const neck = (w, h, c = skin) => { if (!back) for (let y = 0; y < h; y++) R(16 - Math.round((w * (h - y)) / h / 2), y, Math.round((w * (h - y)) / h), 1, c); else R(13, 0, 6, 1, bdk); };
    switch (kind) {
      case 'shirt': neck(8, 5); if (!back) { R(11, 0, 4, 4, blt); R(17, 0, 4, 4, blt); for (let y = 6; y < 30; y += 5) R(15, y, 2, 2, '#f4f4f4'); R(20, 9, 6, 1, bdk); R(20, 9, 1, 6, bdk); R(25, 9, 1, 6, bdk); R(20, 15, 6, 1, bdk); } break;
      case 'suit': if (!back) { neck(12, 15, '#f4f4f4'); R(15, 3, 2, 13, A); R(14, 2, 4, 3, A); for (let y = 0; y < 16; y++) { R(10 + Math.round(y * 0.35), y, 1, 1, shade(B, -0.18)); R(21 - Math.round(y * 0.35), y, 1, 1, shade(B, -0.18)); } R(15, 20, 2, 2, shade(B, -0.2)); R(15, 25, 2, 2, shade(B, -0.2)); R(5, 12, 4, 1, '#f4f4f4'); } else R(15, 4, 1, 26, dk); break;
      case 'labcoat': if (!back) { neck(11, 14, B); R(15, 14, 1, 18, '#c9c9c4'); R(5, 10, 6, 1, '#c9c9c4'); R(5, 10, 1, 7, '#c9c9c4'); R(10, 10, 1, 7, '#c9c9c4'); R(5, 17, 6, 1, '#c9c9c4'); R(6, 8, 1, 3, A); R(8, 8, 1, 3, '#3f6ad8'); for (let y = 17; y < 30; y += 5) R(17, y, 2, 2, '#b8b8b2'); R(21, 22, 7, 1, '#c9c9c4'); } else R(15, 16, 1, 16, '#c9c9c4'); break;
      case 'hoodie': neck(8, 4); if (!back) { R(8, 19, 16, 1, dk); R(8, 19, 1, 9, dk); R(23, 19, 1, 9, dk); R(8, 27, 16, 1, dk); R(13, 4, 1, 8, '#f0f0f0'); R(18, 4, 1, 8, '#f0f0f0'); R(10, 0, 3, 3, dk); R(19, 0, 3, 3, dk); } else { R(8, 0, 16, 7, dk); R(9, 6, 14, 1, shade(B, -0.18)); } break;
      case 'jacket': neck(8, 6, A); if (!back) { R(15, 5, 2, 27, '#c8ccd4'); R(10, 0, 4, 5, dk); R(18, 0, 4, 5, dk); for (let i = 0; i < 5; i++) { R(6 + i, 20 + i, 1, 1, dk); R(25 - i, 20 + i, 1, 1, dk); } } R(0, 29, 32, 3, shade(B, -0.18)); break;
      case 'overalls': R(0, 0, 32, 32, A); R(0, 0, 3, 32, shade(A, -0.1)); R(29, 0, 3, 32, shade(A, -0.1)); neck(8, 4); R(8, 9, 16, 23, B); R(9, 0, 3, 10, B); R(20, 0, 3, 10, B); R(0, 22, 32, 10, B); if (!back) { R(10, 10, 2, 2, '#ffd93b'); R(20, 10, 2, 2, '#ffd93b'); R(13, 14, 6, 1, dk); R(13, 14, 1, 5, dk); R(18, 14, 1, 5, dk); R(13, 19, 6, 1, dk); } break;
      case 'armor': R(6, 3, 20, 14, '#a9b1c6'); R(6, 3, 20, 1, '#d4daea'); R(15, 3, 2, 14, '#6b7388'); R(4, 19, 24, 4, '#6b7388'); R(4, 24, 24, 4, '#7a8298'); for (const [x, y] of [[7, 5], [24, 5], [7, 15], [24, 15]]) R(x, y, 1, 1, '#eef2ff'); R(13, 20, 6, 3, A); break;
      case 'uniform': neck(7, 4); if (!back) { for (const x of [5, 19]) { R(x, 8, 8, 7, dk); R(x, 8, 8, 2, shade(B, -0.18)); R(x + 3, 10, 2, 1, '#d8c070'); } for (let y = 6; y < 28; y += 5) R(15, y, 2, 2, '#d8c070'); R(1, 1, 6, 2, A); R(25, 1, 6, 2, A); } R(0, 26, 32, 3, '#3a2a20'); if (!back) R(14, 26, 4, 3, '#d8c070'); break;
      case 'vest': R(0, 0, 32, 32, '#30343c'); neck(10, 8, '#30343c'); R(4, 0, 9, 32, B); R(19, 0, 9, 32, B); if (back) R(4, 0, 24, 32, B); R(4, 12, back ? 24 : 9, 3, '#e8e8e0'); R(19, 12, 9, 3, '#e8e8e0'); R(4, 22, back ? 24 : 9, 3, '#e8e8e0'); R(19, 22, 9, 3, '#e8e8e0'); break;
      case 'dress': neck(12, 5); R(0, 27, 32, 3, A); if (!back) R(15, 9, 2, 2, A); break;
      case 'robe': neck(8, 6, shade(B, -0.2)); R(14, 0, 4, 32, A); R(14, 0, 1, 32, shade(A, -0.15)); R(0, 24, 32, 2, A); break;
      case 'sweater': neck(8, 3); R(11, 0, 10, 2, A); for (let y = 8; y < 24; y += 8) { R(0, y, 32, 2, A); for (let x = 1; x < 32; x += 4) R(x, y + 3, 2, 1, A); } R(0, 28, 32, 4, shade(B, -0.16)); break;
      case 'tank': R(0, 0, 9, 9, skin); R(23, 0, 9, 9, skin); neck(12, 7); if (!back) R(12, 14, 8, 6, A); break;
      default: neck(9, 4); R(11, 0, 3, 1, dk); R(18, 0, 3, 1, dk); if (!back && d.logo !== false) { R(12, 11, 8, 7, A); R(13, 12, 6, 5, shade(A, 0.12)); } break;   // tshirt
    }
    void lt;
  });
}
const legTex = (d) => pixTex(16, 32, (g) => { const L = d.legs, dk = shade(L, -0.1); g.fillStyle = L; g.fillRect(0, 0, 16, 32); g.fillStyle = dk; g.fillRect(0, 0, 2, 32); g.fillRect(14, 0, 2, 32); g.fillRect(3, 3, 5, 1); g.fillRect(3, 3, 1, 4); g.fillRect(0, 29, 16, 3); for (let y = 12; y < 28; y += 7) g.fillRect(5, y, 6, 1); g.fillStyle = shade(L, 0.07); g.fillRect(7, 6, 2, 22); });

/** def: { skin, body, legs, hair, accent, shoes, scale,
 *    build: slim|average|strong|chubby|kid, outfit (OUTFITS), sleeves: long|short, hairStyle (HAIR_STYLES), hat (HATS), accessories: [ACCESSORIES], logo:false,
 *    (antigos, ainda aceitos) head: round|box|tall, torso: box|cone|round } */
export function makeChar(def = {}) {
  const d = { skin: '#f5c9a0', body: '#d94a3c', legs: '#2f3f8f', hair: '#3a2418', hat: 'hair', scale: 1, accent: '#ffd93b', shoes: '#26222a', ...def };
  d.outfit = d.outfit || (d.torso === 'cone' ? 'robe' : 'tshirt'); d.build = d.build || (d.torso === 'round' ? 'chubby' : 'average');
  d.hairStyle = d.hairStyle || (d.hat === 'none' ? 'bald' : 'short'); const acc = new Set(d.accessories || []);
  const B = { slim: [0.88, 0.9], average: [1, 1], strong: [1.2, 1.12], chubby: [1.22, 1.3], kid: [0.95, 1] }[d.build] || [1, 1], wx = B[0], wz = B[1], kid = d.build === 'kid', long = d.outfit === 'robe' || d.outfit === 'dress';
  const g = new THREE.Group(); const rig = new THREE.Group(); g.add(rig); g.userData.rig = rig; g.userData.def = d;
  const skin = lam(d.skin), body = lam(d.outfit === 'labcoat' ? '#f1f1ee' : d.outfit === 'armor' ? '#8b93a8' : d.outfit === 'vest' ? '#30343c' : d.outfit === 'overalls' ? d.accent : d.body), bodyDk = lam(shade(body.color.getHexString ? '#' + body.color.getHexString() : d.body, -0.08));
  const hair = lam(d.hair), accM = lam(d.accent), shoes = lam(acc.has('boots') ? d.accent : d.shoes), legM = new THREE.MeshLambertMaterial({ map: legTex(d), flatShading: true });
  const HIP = 0.83, TH = 0.38, SH = 0.38;
  // pernas: quadril -> coxa -> joelho -> canela + pé
  const mkLeg = (x, key) => { const p = new THREE.Group(); p.position.set(x * wx, HIP, 0); rig.add(p);
    mesh(tbox(0.16 * wx, TH, 0.17 * wz, 1, 1, 0.82, 0.86), legM, 0, -TH / 2, 0, p);
    const k = new THREE.Group(); k.position.y = -TH; p.add(k); mesh(new THREE.IcosahedronGeometry(0.068 * wx, 0), legM, 0, 0, 0.005, k);
    mesh(tbox(0.13 * wx, SH - 0.05, 0.145 * wz, 1, 1, 0.8, 0.82), legM, 0, -(SH - 0.05) / 2, 0, k);
    mesh(tbox(0.13 * wx, acc.has('boots') ? 0.16 : 0.08, 0.27, 0.9, 0.8, 1, 1), shoes, 0, -SH + (acc.has('boots') ? 0.08 : 0.04), 0.045, k);
    g.userData[key] = p; g.userData[key + 'k'] = k; return p; };
  mkLeg(-0.095, 'legL'); mkLeg(0.095, 'legR');
  // tronco: quadril + cinto + peito afunilado (frente e costas com a textura da roupa)
  const tg = new THREE.Group(); tg.position.y = HIP; rig.add(tg); g.userData.torso = tg;
  mesh(tbox(0.34 * wx, 0.15, 0.2 * wz, 1, 1, 0.94, 0.95), long ? body : legM, 0, 0.055, 0, tg);
  const chestMats = [bodyDk, bodyDk, body, body, new THREE.MeshLambertMaterial({ map: clothTex(d.outfit, d, false), flatShading: true }), new THREE.MeshLambertMaterial({ map: clothTex(d.outfit, d, true), flatShading: true })];
  mesh(tbox(0.45 * wx, 0.45, 0.235 * wz, 1, 1, 0.74, d.build === 'chubby' ? 1.08 : 0.86), chestMats, 0, 0.345, 0, tg);
  if (d.outfit !== 'robe' && d.outfit !== 'dress' && d.outfit !== 'armor') mesh(new THREE.BoxGeometry(0.345 * wx, 0.045, 0.215 * wz), lam(d.outfit === 'uniform' ? '#3a2a20' : shade(d.legs, -0.12)), 0, 0.128, 0, tg);
  if (long) { const sk = mesh(tbox(0.36 * wx, d.outfit === 'robe' ? 0.74 : 0.42, 0.26 * wz, 1, 1, d.outfit === 'robe' ? 1.5 : 1.65, d.outfit === 'robe' ? 1.7 : 1.8), body, 0, d.outfit === 'robe' ? -0.25 : -0.09, 0, tg); void sk; mesh(new THREE.BoxGeometry(0.37 * wx, 0.04, 0.27 * wz), accM, 0, 0.12, 0, tg); }
  if (d.outfit === 'labcoat') { mesh(tbox(0.36 * wx, 0.34, 0.225 * wz, 1, 1, 1.12, 1.1), lam('#f1f1ee'), 0, -0.05, -0.012, tg); }
  // braços: ombro -> braço -> cotovelo -> antebraço + mão
  const shortS = d.sleeves ? d.sleeves === 'short' : SHORT_SLEEVES.has(d.outfit), sleeve = lam(d.outfit === 'overalls' || d.outfit === 'vest' ? (d.outfit === 'vest' ? '#30343c' : d.accent) : d.outfit === 'tank' ? d.skin : body.color), hand = lam(acc.has('gloves') ? d.accent : d.skin);
  const mkArm = (x, key) => { const p = new THREE.Group(); p.position.set(x * wx, 0.515, 0); tg.add(p);
    mesh(new THREE.IcosahedronGeometry(0.078 * Math.sqrt(wx), 0), sleeve, 0, 0, 0, p); mesh(tbox(0.115 * wx, 0.25, 0.125, 1, 1, 0.85, 0.88), sleeve, 0, -0.135, 0, p);
    const e = new THREE.Group(); e.position.y = -0.26; p.add(e); mesh(new THREE.IcosahedronGeometry(0.058, 0), shortS ? skin : sleeve, 0, 0, 0, e);
    mesh(tbox(0.095 * wx, 0.22, 0.1, 1, 1, 0.8, 0.82), shortS ? skin : sleeve, 0, -0.115, 0, e); if (!shortS) mesh(new THREE.BoxGeometry(0.09 * wx, 0.03, 0.095), bodyDk, 0, -0.215, 0, e);
    mesh(tbox(0.085, 0.11, 0.07, 1, 1, 0.8, 0.9), hand, 0, -0.285, 0, e); mesh(new THREE.BoxGeometry(0.03, 0.05, 0.03), hand, 0, -0.27, 0.045, e);   // mão + polegar
    g.userData[key] = p; g.userData[key + 'e'] = e; return p; };
  mkArm(-0.272, 'armL'); mkArm(0.272, 'armR');
  // pescoço e cabeça (5 cabeças de altura; criança = cabeça maior)
  mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.09, 6), skin, 0, 0.6, 0, tg);
  const HEADY = 0.61, hg = new THREE.Group(); hg.position.y = HEADY; tg.add(hg); g.userData.head = hg; g.userData.headY = HEADY;
  const hs = (kid ? 1.22 : 1) * (d.headScale || 1), hw = d.head === 'box' ? 0.36 : 0.34, hh = d.head === 'tall' ? 0.4 : 0.345, hd = 0.32; hg.scale.setScalar(hs);
  mesh(tbox(hw, hh, hd, d.head === 'box' ? 1 : 0.93, 0.93, d.head === 'box' ? 0.92 : 0.76, 0.84), skin, 0, hh / 2 + 0.02, 0, hg);
  // (sem nariz neste motor, a pedido do usuário: o rosto em pixel art já basta)
  mesh(new THREE.BoxGeometry(0.035, 0.085, 0.07), skin, -hw / 2 - 0.006, hh * 0.52, -0.01, hg); mesh(new THREE.BoxGeometry(0.035, 0.085, 0.07), skin, hw / 2 + 0.006, hh * 0.52, -0.01, hg);   // orelhas
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTexture('neutral', true), transparent: true, alphaTest: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const fw = hw * 0.9, face = mesh(new THREE.PlaneGeometry(fw, fw * (FH / FW)), faceMat, 0, hh * 0.5 + 0.012, hd / 2 * 0.9 + 0.008, hg); face.renderOrder = 2; g.userData.face = face; g.userData.faceName = 'neutral';
  // cabelo (some o topo quando há chapéu fechado)
  const top = hh + 0.02, covered = ['cap', 'beanie', 'helmet', 'hardhat', 'hood', 'tophat', 'cone'].includes(d.hat), hsStyle = d.hairStyle;
  if (hsStyle !== 'bald') {
    if (hsStyle === 'afro') { const a = mesh(new THREE.IcosahedronGeometry(0.27, 1), hair, 0, top - 0.02, -0.05, hg); a.scale.set(1.05, 0.95, 0.95); }
    else {
      if (!covered) { mesh(tbox(hw + 0.03, 0.1, hd + 0.03, 0.86, 0.86, 1, 1), hair, 0, top + 0.02, -0.005, hg); mesh(new THREE.BoxGeometry(hw + 0.02, 0.05, 0.05), hair, 0, top - 0.035, hd / 2 - 0.005, hg); }   // topo + franja
      mesh(new THREE.BoxGeometry(hw + 0.03, hh * 0.62, 0.06), hair, 0, top - hh * 0.3, -hd / 2 - 0.005, hg);                                              // nuca
      for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.04, hh * 0.42, hd * 0.62), hair, s * (hw / 2 + 0.002), top - hh * 0.2, -hd * 0.14, hg);        // laterais
      if (hsStyle === 'long') { mesh(new THREE.BoxGeometry(hw + 0.05, 0.42, 0.07), hair, 0, top - 0.33, -hd / 2 - 0.012, hg); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.05, 0.34, 0.12), hair, s * (hw / 2 + 0.008), top - 0.3, -0.06, hg); }
      if (hsStyle === 'bob') for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.055, hh * 0.86, hd * 0.82), hair, s * (hw / 2 + 0.008), top - hh * 0.42, -0.02, hg);
      if (hsStyle === 'pony') { const t = mesh(tbox(0.09, 0.34, 0.09, 1, 1, 0.5, 0.5), hair, 0, top - 0.2, -hd / 2 - 0.09, hg); t.rotation.x = 0.35; mesh(new THREE.BoxGeometry(0.1, 0.035, 0.1), accM, 0, top - 0.05, -hd / 2 - 0.045, hg); }
      if (hsStyle === 'bun') mesh(new THREE.IcosahedronGeometry(0.095, 0), hair, 0, top + 0.07, -hd / 2 + 0.02, hg);
      if (hsStyle === 'spiky' && !covered) for (let i = 0; i < 7; i++) { const c = mesh(new THREE.ConeGeometry(0.06, 0.17, 4), hair, -0.13 + (i % 4) * 0.087, top + 0.1, -0.1 + Math.floor(i / 4) * 0.13 + (i % 2) * 0.04, hg); c.rotation.set(-0.25 + (i % 3) * 0.2, 0, (i % 4 - 1.5) * 0.18); }
      if (hsStyle === 'mohawk' && !covered) for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.05, 0.13 + (i % 2) * 0.03, 0.065), accM, 0, top + 0.11, -0.13 + i * 0.066, hg);
    }
  }
  switch (d.hat) {
    case 'cap': mesh(tbox(hw + 0.05, 0.13, hd + 0.05, 0.8, 0.8, 1, 1), accM, 0, top + 0.03, 0, hg); mesh(new THREE.BoxGeometry(hw * 0.9, 0.025, 0.17), accM, 0, top - 0.02, hd / 2 + 0.09, hg); break;
    case 'beanie': mesh(tbox(hw + 0.05, 0.17, hd + 0.05, 0.7, 0.7, 1, 1), accM, 0, top + 0.05, 0, hg); mesh(new THREE.BoxGeometry(hw + 0.07, 0.05, hd + 0.07), lam(shade(d.accent, -0.12)), 0, top - 0.03, 0, hg); mesh(new THREE.IcosahedronGeometry(0.05, 0), lam('#f4f4f4'), 0, top + 0.16, 0, hg); break;
    case 'cone': mesh(new THREE.ConeGeometry(0.2, 0.55, 6), accM, 0, top + 0.27, 0, hg); mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 8), accM, 0, top + 0.005, 0, hg); break;
    case 'horns': for (const s of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.05, 0.2, 5), lam('#eeeeee'), s * 0.13, top + 0.09, 0, hg); h.rotation.z = -s * 0.5; } break;
    case 'crown': { mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.1, 6), lam('#ffd93b'), 0, top + 0.07, 0, hg); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; mesh(new THREE.ConeGeometry(0.035, 0.08, 4), lam('#ffd93b'), Math.sin(a) * 0.15, top + 0.15, Math.cos(a) * 0.15, hg); } mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), lam('#e8433f'), 0, top + 0.07, 0.165, hg); break; }
    case 'helmet': mesh(tbox(hw + 0.07, 0.2, hd + 0.07, 0.75, 0.75, 1, 1), lam('#8b93a8'), 0, top + 0.02, 0, hg); mesh(new THREE.BoxGeometry(0.04, 0.03, hd * 0.8), lam('#a9b1c6'), 0, top + 0.125, 0, hg); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.16, 0.14), lam('#8b93a8'), s * (hw / 2 + 0.025), top - 0.14, 0.02, hg); break;
    case 'hardhat': mesh(tbox(hw + 0.07, 0.14, hd + 0.07, 0.72, 0.72, 1, 1), accM, 0, top + 0.04, 0, hg); mesh(new THREE.BoxGeometry(hw + 0.09, 0.025, hd + 0.12), accM, 0, top - 0.025, 0.025, hg); mesh(new THREE.BoxGeometry(0.05, 0.05, hd * 0.8), lam(shade(d.accent, 0.1)), 0, top + 0.11, 0, hg); break;
    case 'tophat': mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.25, 8), lam('#1c1c20'), 0, top + 0.15, 0, hg); mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.025, 8), lam('#1c1c20'), 0, top + 0.03, 0, hg); mesh(new THREE.CylinderGeometry(0.153, 0.153, 0.04, 8), accM, 0, top + 0.07, 0, hg); break;
    case 'headband': mesh(new THREE.BoxGeometry(hw + 0.02, 0.045, hd + 0.02), accM, 0, top - 0.07, 0, hg); break;
    case 'hood': mesh(tbox(hw + 0.08, hh + 0.06, hd + 0.05, 0.85, 0.85, 1, 1), body, 0, hh / 2 + 0.05, -0.035, hg); break;
    default: break;
  }
  // acessórios
  if (acc.has('glasses')) { const gm = lam('#1c1c20'); for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.105, 0.012, 0.012), gm, s * 0.075, hh * 0.62 + 0.045, hd / 2 + 0.012, hg); mesh(new THREE.BoxGeometry(0.105, 0.012, 0.012), gm, s * 0.075, hh * 0.62 - 0.035, hd / 2 + 0.012, hg); mesh(new THREE.BoxGeometry(0.012, 0.09, 0.012), gm, s * 0.128, hh * 0.62 + 0.005, hd / 2 + 0.012, hg); mesh(new THREE.BoxGeometry(0.012, 0.09, 0.012), gm, s * 0.022, hh * 0.62 + 0.005, hd / 2 + 0.012, hg); } mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), gm, 0, hh * 0.62 + 0.01, hd / 2 + 0.012, hg); }
  if (acc.has('beard')) { mesh(tbox(hw * 0.86, 0.1, 0.05, 1, 1, 0.7, 1), hair, 0, 0.055, hd / 2 * 0.84, hg); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.16, 0.1), hair, s * (hw / 2 - 0.012), 0.12, hd * 0.2, hg); }
  if (acc.has('headphones')) { mesh(new THREE.BoxGeometry(hw + 0.07, 0.03, 0.05), lam('#30343c'), 0, top + (covered ? 0.13 : 0.085), 0, hg); for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.03, 0.2, 0.04), lam('#30343c'), s * (hw / 2 + 0.035), top - 0.02, 0, hg); mesh(new THREE.BoxGeometry(0.05, 0.11, 0.1), accM, s * (hw / 2 + 0.035), hh * 0.52, -0.01, hg); } }
  if (acc.has('backpack')) { mesh(tbox(0.32 * wx, 0.36, 0.14, 0.9, 0.8, 1, 1), accM, 0, 0.36, -0.19 * wz, tg); mesh(new THREE.BoxGeometry(0.2, 0.12, 0.03), lam(shade(d.accent, -0.14)), 0, 0.28, -0.265 * wz, tg); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.035, 0.36, 0.25 * wz), lam(shade(d.accent, -0.14)), s * 0.13 * wx, 0.4, 0, tg); }
  if (acc.has('scarf')) { mesh(new THREE.BoxGeometry(0.2, 0.075, 0.2), accM, 0, 0.6, 0, tg); mesh(new THREE.BoxGeometry(0.07, 0.24, 0.03), accM, 0.07, 0.47, 0.125 * wz, tg); }
  if (acc.has('apron')) { mesh(new THREE.BoxGeometry(0.3 * wx, 0.5, 0.012), lam('#f4f0e6'), 0, 0.22, 0.118 * wz, tg); mesh(new THREE.BoxGeometry(0.34 * wx, 0.03, 0.22 * wz), lam('#f4f0e6'), 0, 0.17, 0, tg); }
  if (acc.has('cape')) { const c = mesh(new THREE.PlaneGeometry(0.5 * wx, 0.95), new THREE.MeshLambertMaterial({ color: d.accent, flatShading: true, side: THREE.DoubleSide }), 0, 0.1, -0.15 * wz, tg); c.rotation.x = 0.13; }
  if (acc.has('badge')) mesh(new THREE.BoxGeometry(0.05, 0.06, 0.01), lam('#ffd93b'), -0.1 * wx, 0.44, 0.12 * wz, tg);
  if (acc.has('bag')) { mesh(new THREE.BoxGeometry(0.2, 0.15, 0.07), lam('#7a4a2a'), 0.22 * wx, 0.05, 0.02, tg); const st = mesh(new THREE.BoxGeometry(0.03, 0.62, 0.02), lam('#5a3418'), 0.02, 0.33, 0.125 * wz, tg); st.rotation.z = 0.62; }
  g.scale.setScalar(d.scale * (kid ? 0.72 : 1));
  g.userData.def = { ...d, scale: d.scale * (kid ? 0.72 : 1) };
  return g;
}

export function setFace(c, name) {
  const u = c.userData; if (u.faceName === name) return; u.faceName = name;
  u.face.material.map = faceTexture(name, true); u.face.material.needsUpdate = true;
}

// Rotation about Z swings the hanging arm sideways: tip = (sin a, -cos a). The left arm sits at x<0, so "outward" is a NEGATIVE angle there and positive on the right.
// out('L'|'R', a) takes a >= 0 as "degrees of lift away from the body" for either side (the old code used the same sign for both and crossed the arms through the torso).
const out = (side, a) => (side === 'L' ? -a : a);
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Poses: idle walk run jump wave point cheer fall shock sleep dance punch hurt think sit talk crouch carry look_up shrug type. t = seconds (jump/fall/punch use t as 0..1 progress).
 *  Cada pose já traz "sobreposição" (overlapping action): cabeça e antebraço atrasam em relação ao tronco, o peso do corpo troca de lado
 *  e a respiração nunca para, então nada congela entre um gesto e outro. */
const PROGRESS_POSES = new Set(['jump', 'punch', 'hurt']);   // pose cujo t é progresso 0..1 (não segundos)
export function poseRaw(c, pose = 'idle', t = 0, o = {}) {
  const u = c.userData, rig = u.rig; const S = o.speed || 1;
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); u.torso.rotation.set(0, 0, 0); u.torso.scale.set(1, 1, 1); u.head.rotation.set(0, 0, 0);
  u.legL.rotation.set(0, 0, 0); u.legR.rotation.set(0, 0, 0); u.armL.rotation.set(0, 0, 0); u.armR.rotation.set(0, 0, 0); u.armLe.rotation.set(-0.12, 0, 0); u.armRe.rotation.set(-0.12, 0, 0); u.head.position.y = u.headY ?? 0.58;
  if (u.legLk) { u.legLk.rotation.set(0.04, 0, 0); u.legRk.rotation.set(0.04, 0, 0); }
  const knee = (l, r) => { if (u.legLk) { u.legLk.rotation.x = Math.max(0, l); u.legRk.rotation.x = Math.max(0, r); } };
  const w = t * S;
  switch (pose) {
    case 'idle': {
      const sh = Math.sin(w * 0.9);                                  // troca de peso lenta entre as pernas
      rig.position.x = sh * 0.025; rig.rotation.z = sh * 0.012; u.torso.rotation.z = -sh * 0.03; u.torso.rotation.y = Math.sin(w * 0.55) * 0.06;
      u.head.rotation.z = Math.sin(w * 1.1 - 0.7) * 0.045; u.head.rotation.y = Math.sin(w * 0.55 - 0.6) * 0.09; u.head.rotation.x = Math.sin(w * 0.8 - 1.2) * 0.025;
      u.legL.rotation.z = out('L', Math.max(0, sh) * 0.04); u.legR.rotation.z = out('R', Math.max(0, -sh) * 0.04);
      u.armL.rotation.z = out('L', 0.1 + Math.sin(w * 1.1 - 1.0) * 0.035); u.armR.rotation.z = out('R', 0.1 + Math.sin(w * 1.1 - 1.4) * 0.035);
      u.armL.rotation.x = Math.sin(w * 0.9 + 0.4) * 0.05; u.armR.rotation.x = -Math.sin(w * 0.9 + 0.4) * 0.05; break; }
    case 'walk': case 'run': {
      const run = pose === 'run', k = run ? 9 : 6, a = run ? 0.95 : 0.55, s = Math.sin(w * k), c2 = Math.cos(w * k);
      u.legL.rotation.x = s * a; u.legR.rotation.x = -s * a; knee(Math.sin(w * k + 1.0) * (run ? 1.5 : 0.85), Math.sin(w * k + 1.0 + Math.PI) * (run ? 1.5 : 0.85));   // joelho dobra na passada de recuperação
      u.armL.rotation.x = -Math.sin(w * k - 0.35) * a * 0.9; u.armR.rotation.x = Math.sin(w * k - 0.35) * a * 0.9;   // braços atrasados em relação às pernas
      u.armLe.rotation.x = -(run ? 1.1 : 0.3) * (0.4 + 0.6 * sm(0.5 + 0.5 * Math.sin(w * k - 0.35))); u.armRe.rotation.x = -(run ? 1.1 : 0.3) * (0.4 + 0.6 * sm(0.5 - 0.5 * Math.sin(w * k - 0.35)));
      rig.position.y = Math.abs(c2) * (run ? 0.1 : 0.05); rig.position.x = Math.sin(w * k) * (run ? 0.02 : 0.03);
      u.torso.rotation.x = run ? 0.22 : 0.05; u.torso.rotation.z = s * 0.04; u.torso.rotation.y = -s * (run ? 0.2 : 0.12);   // quadril e ombros giram em contrafase
      u.head.rotation.y = s * (run ? 0.2 : 0.12); u.head.rotation.x = -(run ? 0.16 : 0.03) + Math.abs(c2) * 0.02; u.head.rotation.z = -s * 0.03; break; }   // cabeça se estabiliza
    case 'jump': { const p = Math.max(0, Math.min(1, t)); const air = Math.sin(Math.PI * sm(p)); const crouch = p < 0.18 ? sm(p / 0.18) : p > 0.9 ? sm((1 - p) / 0.1) : 0;
      rig.position.y = air * (o.height ?? 1.2) - crouch * 0.15; u.legL.rotation.x = u.legR.rotation.x = crouch * -0.6 + air * 0.5; knee(crouch * 1.2 + air * 0.9, crouch * 1.2 + air * 0.9); u.armL.rotation.z = u.armR.rotation.z = 0; u.armL.rotation.x = u.armR.rotation.x = lerp(0.4, -2.6, air); u.torso.rotation.x = crouch * 0.25 - air * 0.1; break; }
    case 'wave': { const sw = Math.sin(w * 9);
      u.armR.rotation.z = out('R', 2.35 + Math.sin(w * 4.5 - 0.5) * 0.06); u.armRe.rotation.x = 0; u.armRe.rotation.z = out('R', 0.55 + sw * 0.5);   // antebraço balança, ombro quase parado
      u.armL.rotation.z = out('L', 0.1 + Math.sin(w * 1.1) * 0.03); u.head.rotation.z = -0.06 + Math.sin(w * 4.5 - 0.9) * 0.03; u.head.rotation.y = -0.1;
      u.torso.rotation.z = -0.02 + Math.sin(w * 4.5 - 0.3) * 0.015; u.torso.rotation.y = -0.08; rig.position.y = Math.abs(sw) * 0.01; break; }
    case 'point': { const br = Math.sin(w * 1.6); u.armR.rotation.x = -1.5 + br * 0.02; u.armR.rotation.z = out('R', 0.1); u.armRe.rotation.x = 0; u.armL.rotation.z = out('L', 0.1 + br * 0.02); u.torso.rotation.y = -0.2; u.head.rotation.y = 0.12 + Math.sin(w * 0.9) * 0.03; u.head.rotation.x = Math.sin(w * 0.8 - 1) * 0.02; break; }
    case 'cheer': { const b = Math.abs(Math.sin(w * 7)), sw = Math.sin(w * 7); u.armL.rotation.z = out('L', 2.7 + sw * 0.1); u.armR.rotation.z = out('R', 2.7 - sw * 0.1); u.armLe.rotation.z = out('L', 0.3 + b * 0.25); u.armRe.rotation.z = out('R', 0.3 + b * 0.25); rig.position.y = b * 0.18;
      u.legL.rotation.z = out('L', 0.12); u.legR.rotation.z = out('R', 0.12); u.torso.scale.y = 1 + (1 - b) * 0.03; u.head.rotation.x = -0.1 - b * 0.06; u.head.rotation.z = sw * 0.04; break; }   // agacha um pouco ao pousar
    case 'fall': u.armL.rotation.z = out('L', 2.4 + Math.sin(w * 20) * 0.2); u.armR.rotation.z = out('R', 2.4 - Math.sin(w * 20) * 0.2); u.legL.rotation.x = 0.5 + Math.sin(w * 18) * 0.3; u.legR.rotation.x = -0.4 - Math.sin(w * 18) * 0.3; knee(0.6 + Math.sin(w * 18) * 0.4, 0.9 - Math.sin(w * 18) * 0.4); rig.rotation.z = Math.sin(w * 4) * 0.2; break;
    case 'shock': u.armL.rotation.z = out('L', 0.5); u.armR.rotation.z = out('R', 0.5); u.armL.rotation.x = -0.5; u.armR.rotation.x = -0.5; u.armLe.rotation.x = -1.3; u.armRe.rotation.x = -1.3; rig.position.x = Math.sin(w * 60) * 0.015; u.head.position.y = (u.headY ?? 0.58) + 0.03; u.torso.rotation.x = -0.12; u.torso.scale.y = 1 + Math.sin(w * 6) * 0.012; break;
    case 'sleep': rig.rotation.z = Math.PI / 2; rig.position.y = 0.3; rig.position.x = 0.1; u.torso.scale.y = 1 + Math.sin(w * 1.6) * 0.03; u.head.rotation.z = -0.1; break;
    case 'dance': { const s = Math.sin(w * 8), s2 = Math.sin(w * 8 - 0.5); rig.position.y = Math.abs(s) * 0.12; rig.position.x = Math.sin(w * 4) * 0.08; u.armL.rotation.z = out('L', 1.3 + s * 0.8); u.armR.rotation.z = out('R', 1.3 - s * 0.8); u.armLe.rotation.z = out('L', 0.3 + s2 * 0.3); u.armRe.rotation.z = out('R', 0.3 - s2 * 0.3);
      u.torso.rotation.z = s * 0.15; u.torso.rotation.y = Math.sin(w * 4) * 0.25; u.legL.rotation.x = s * 0.5; u.legR.rotation.x = -s * 0.5; knee(s * 0.7, -s * 0.7); u.head.rotation.z = -s2 * 0.15; u.head.rotation.y = -Math.sin(w * 4 - 0.4) * 0.15; break; }
    case 'punch': { const p = sm(Math.min(1, t * 2)) * (1 - sm(Math.max(0, t * 2 - 1))); u.armR.rotation.x = -1.57 * p; u.armRe.rotation.x = -0.12 - 1.2 * (1 - p); u.torso.rotation.y = -0.4 * p; u.armL.rotation.x = 0.5 * p; u.legL.rotation.x = 0.4 * p; knee(0.3 * p, 0.25 * p); rig.position.z = 0.1 * p; break; }
    case 'hurt': { const p = Math.max(0, 1 - t); u.torso.rotation.x = -0.5 * p; rig.position.z = -0.25 * p; u.armL.rotation.z = out('L', 0.6 * p); u.armR.rotation.z = out('R', 0.6 * p); u.head.rotation.x = -0.3 * p; break; }
    case 'think': { const br = Math.sin(w * 1.5); u.armR.rotation.x = -0.75; u.armR.rotation.z = -0.28; u.armRe.rotation.x = -2.25 + br * 0.03; u.armRe.rotation.z = 0.2; u.armL.rotation.z = out('L', 0.1 + Math.sin(w * 1.1 - 1) * 0.03);
      u.head.rotation.z = 0.1 + Math.sin(w * 0.8) * 0.03; u.head.rotation.x = 0.05 + Math.sin(w * 1.2) * 0.025; u.head.rotation.y = Math.sin(w * 0.6 - 0.5) * 0.1; u.torso.rotation.y = Math.sin(w * 0.6) * 0.04; rig.position.x = Math.sin(w * 0.9) * 0.015; break; }
    case 'sit': { const br = Math.sin(w * 1.6); rig.position.y = u.legLk ? -0.37 : -0.22; knee(1.5, 1.5); u.armLe.rotation.x = u.armRe.rotation.x = -0.5; u.legL.rotation.x = u.legR.rotation.x = -1.5; u.armL.rotation.z = out('L', 0.1 + br * 0.015); u.armR.rotation.z = out('R', 0.1 + br * 0.015);
      u.head.rotation.y = Math.sin(w * 0.5 - 0.6) * 0.1; u.head.rotation.z = Math.sin(w * 0.9 - 0.8) * 0.03; u.torso.rotation.y = Math.sin(w * 0.5) * 0.04; break; }
    // ---- poses novas (corpo PS1) ----
    case 'talk': { const a = Math.sin(w * 3.2), b = Math.sin(w * 2.1 + 1); u.armR.rotation.x = -0.55 + a * 0.12; u.armR.rotation.z = out('R', 0.18); u.armRe.rotation.x = -1.25 + a * 0.35; u.armRe.rotation.z = out('R', 0.25 + b * 0.15);
      u.armL.rotation.x = -0.25 + b * 0.08; u.armL.rotation.z = out('L', 0.14); u.armLe.rotation.x = -0.75 + b * 0.25; u.head.rotation.x = Math.sin(w * 3.2 - 0.5) * 0.05; u.head.rotation.y = Math.sin(w * 0.8) * 0.1; u.head.rotation.z = Math.sin(w * 1.6) * 0.03;
      u.torso.rotation.y = Math.sin(w * 0.8 - 0.4) * 0.06; rig.position.x = Math.sin(w * 0.9) * 0.012; break; }
    case 'crouch': { const br = Math.sin(w * 1.6); rig.position.y = -0.4; u.legL.rotation.x = u.legR.rotation.x = -1.35; knee(2.3, 2.3); u.torso.rotation.x = 0.42 + br * 0.01; u.head.rotation.x = -0.3;
      u.armL.rotation.x = u.armR.rotation.x = -0.75; u.armLe.rotation.x = u.armRe.rotation.x = -0.7; u.armL.rotation.z = out('L', 0.12); u.armR.rotation.z = out('R', 0.12); u.head.rotation.y = Math.sin(w * 0.6) * 0.15; break; }
    case 'carry': { const s = Math.sin(w * 1.8); u.armL.rotation.x = u.armR.rotation.x = -0.55; u.armLe.rotation.x = u.armRe.rotation.x = -1.3; u.armL.rotation.z = out('L', 0.02); u.armR.rotation.z = out('R', 0.02); u.torso.rotation.x = -0.06; rig.position.x = s * 0.012; u.head.rotation.y = Math.sin(w * 0.7) * 0.08; break; }
    case 'look_up': { const s = Math.sin(w * 1.2); u.head.rotation.x = -0.5 + s * 0.02; u.torso.rotation.x = -0.1; u.armR.rotation.x = -2.25; u.armR.rotation.z = out('R', 0.35); u.armRe.rotation.x = -1.7; u.armRe.rotation.z = out('R', -0.4); u.armL.rotation.z = out('L', 0.12 + s * 0.02); break; }   // mão em viseira
    case 'shrug': { const s = Math.sin(w * 2.2) * 0.5 + 0.5; u.armL.rotation.z = out('L', 0.55 + s * 0.1); u.armR.rotation.z = out('R', 0.55 + s * 0.1); u.armLe.rotation.x = u.armRe.rotation.x = -1.6; u.armLe.rotation.z = out('L', 0.6); u.armRe.rotation.z = out('R', 0.6);
      u.head.rotation.z = 0.12; u.head.rotation.x = 0.05; u.head.position.y = (u.headY ?? 0.58) - 0.015 * s; u.torso.scale.y = 1 + s * 0.02; break; }
    case 'type': { const a = Math.sin(w * 14), b = Math.sin(w * 11 + 1); u.armL.rotation.x = u.armR.rotation.x = -0.45; u.armLe.rotation.x = -1.2 + a * 0.06; u.armRe.rotation.x = -1.2 + b * 0.06; u.armL.rotation.z = out('L', -0.06); u.armR.rotation.z = out('R', -0.06); u.head.rotation.x = 0.18; u.torso.rotation.x = 0.08; break; }
    default: break;
  }
  if (pose !== 'idle' && pose !== 'cheer' && pose !== 'shock' && pose !== 'sleep' && !PROGRESS_POSES.has(pose)) u.torso.scale.y = 1 + Math.sin(w * 2.4) * 0.012;   // respiração contínua em todas as poses de tempo
  if (pose === 'idle') u.torso.scale.y = 1 + Math.sin(w * 2.4) * 0.018;
  if (o.look != null) u.head.rotation.y = o.look;
}

// ---- mistura entre poses (sem estado): o story troca de pose de um quadro para o outro; sem isto o boneco "teleporta". ----
export const jointsOf = (c) => { const u = c.userData; return [u.rig.position, u.rig.rotation, u.torso.rotation, u.torso.scale, u.head.rotation, u.head.position, u.legL.rotation, u.legR.rotation, u.armL.rotation, u.armR.rotation, u.armLe.rotation, u.armRe.rotation, ...(u.legLk ? [u.legLk.rotation, u.legRk.rotation] : [])]; };
export const snap = (c) => jointsOf(c).map((j) => [j.x, j.y, j.z]);
/** poseChar(c, pose, t, {speed, height, look, from:{pose,t,speed}, mix}) — com `from` e `mix` (0..1, pode passar de 1 para dar o "overshoot") mistura a pose anterior com a atual. */
export function poseChar(c, pose = 'idle', t = 0, o = {}) {
  if (!o.from || o.mix == null || Math.abs(o.mix - 1) < 1e-4) { poseRaw(c, pose, t, o); return; }
  poseRaw(c, o.from.pose, o.from.t, { ...o, speed: o.from.speed ?? o.speed }); const A = snap(c);
  poseRaw(c, pose, t, o);
  const m = o.mix, J = jointsOf(c);
  J.forEach((j, i) => { j.x = lerp(A[i][0], j.x, m); j.y = lerp(A[i][1], j.y, m); j.z = lerp(A[i][2], j.z, m); });
  if (o.look != null) c.userData.head.rotation.y = o.look;
}
export const isProgressPose = (p) => PROGRESS_POSES.has(p);
export const POSES = ['idle', 'walk', 'run', 'jump', 'wave', 'point', 'cheer', 'fall', 'shock', 'sleep', 'dance', 'punch', 'hurt', 'think', 'sit', 'talk', 'crouch', 'carry', 'look_up', 'shrug', 'type'];
