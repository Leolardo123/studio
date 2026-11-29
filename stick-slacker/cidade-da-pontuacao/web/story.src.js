// cidade-da-pontuacao — stick-slacker, canal Zé Insanidades (pt-BR, comédia). 30 fps, 1080×1920.
// Cenários (padaria, rua, praça, escritório, cozinha, prédio) e objetos do episódio ficam em EXTRA (nada vai para o kit).
// story.src.js é a fonte; build.py injeta WORDS/TOTAL e grava story.js.
import * as THREE from './lib/three.module.js';
import { box, cyl, sph, ink, REGISTRY } from './models.js';
import { tex, sky, vgrad, speck, signTex, rnd, reseed } from './tex.js';

export const FPS = 30; export const TOTAL = /*TOTAL*/0;
export const WORDS = /*WORDS*/[];
export const STYLE = { bloom: 0.2, vignette: 0.16, progress: true, motionBlur: 0.6 };

// ======================= utilidades =======================
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const put = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
const cache = {}; const once = (k, f) => cache[k] || (cache[k] = f());
const INKC = '#231a38', Y = '#ffd23c', GREEN = '#2fbf5a', REDC = '#e8402e';
const SIGN = REGISTRY.props.sign, CARRO = REGISTRY.props.carro, TREE = REGISTRY.props.tree, POMBO = REGISTRY.props.pombo;
const fmt = (v) => Math.round(v).toLocaleString('pt-BR');
const ground = (w, d, m, z = 0) => put(plane(w, d, m), 0, 0, z, -90 * D);
const tileTex = (a, b, rep) => tex(256, 256, (g, w) => { g.fillStyle = a; g.fillRect(0, 0, w, w); g.fillStyle = b; g.fillRect(0, 0, w / 2, w / 2); g.fillRect(w / 2, w / 2, w / 2, w / 2); g.strokeStyle = 'rgba(40,30,60,0.22)'; g.lineWidth = 4; for (const [x, y] of [[0, 0], [w / 2, 0], [0, w / 2], [w / 2, w / 2]]) g.strokeRect(x, y, w / 2, w / 2); }, { rep });

// polegar (like/dislike) desenhado em canvas: usado na textura 3D e nos diagramas
function drawThumb(g, x, y, r, up = true) {
  g.save(); g.translate(x, y); const k = r / 118; g.scale(k, k);
  g.fillStyle = up ? GREEN : REDC; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = INKC; g.stroke();
  if (!up) g.rotate(Math.PI);
  g.fillStyle = '#ffffff'; g.strokeStyle = INKC; g.lineWidth = 9; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(-22, -74, 34, 84, 17); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(-34, -12, 84, 78, 16); g.fill(); g.stroke();
  g.lineWidth = 6; for (const yy of [8, 27, 46]) { g.beginPath(); g.moveTo(10, yy); g.lineTo(50, yy); g.stroke(); }
  g.fillStyle = up ? '#1f8a4a' : '#9a1a1a'; g.lineWidth = 9; g.beginPath(); g.roundRect(-66, -14, 26, 82, 6); g.fill(); g.stroke();
  g.restore(); }

// ======================= cenários =======================
const LIGHTS = {
  day: { amb: 0xfff6ea, ambI: 1.0, key: 0xffffff, keyI: 0.9, pos: [3, 9, 6], ground: 0xb8a890 },
  warm: { amb: 0xffe8c8, ambI: 1.05, key: 0xfff0d0, keyI: 0.85, pos: [2, 8, 6], ground: 0xc89a60 },
  gold: { amb: 0xfff0c0, ambI: 1.15, key: 0xffe8a0, keyI: 1.0, pos: [4, 8, 6], ground: 0xe8b860 },
  sepia: { amb: 0xf0c890, ambI: 1.0, key: 0xffd8a0, keyI: 0.8, pos: [2, 8, 6], ground: 0x8a6a40 },
  gloom: { amb: 0xb8c0d8, ambI: 0.85, key: 0xc8d0e8, keyI: 0.6, pos: [-3, 8, 5], ground: 0x5a6070 },
  night: { amb: 0x7a88d8, ambI: 0.7, key: 0xa8b8ff, keyI: 0.5, pos: [-3, 7, 4], ground: 0x1a1a3a },
};

// padaria: piso xadrez, parede de tijolinho creme, prateleiras de pão, balcão com vitrine, lousa de preços
const breadM = once.bind(null, 'bread', () => lam(0xd8903a));
function padaria(sp = {}) { const g = new THREE.Group(), mood = sp.mood || 'warm';
  g.add(ground(16, 16, lam(0xffffff, { map: tileTex('#f2e6d0', '#c86a4a', [10, 10]) }), 1));
  const wall = tex(512, 256, (c, w, h) => { c.fillStyle = mood === 'sepia' ? '#e8c8a0' : '#f6dcb4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(160,90,60,0.25)'; c.lineWidth = 3; for (let y = 0; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 24) % 2 ? 0 : 24; x < w; x += 48) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 24); c.stroke(); } } }, { rep: [3, 2] });
  g.add(put(plane(16, 7, lam(0xffffff, { map: wall })), 0, 3.5, -4));
  for (const s of [-1, 1]) g.add(put(plane(10, 7, lam(0xf0d0a4)), s * 6, 3.5, 1, 0, -s * 90 * D, 0));
  // prateleiras com pães
  for (const [y, n] of [[1.6, 9], [2.3, 9], [3.0, 8]]) { g.add(put(box(6.4, 0.08, 0.5, 0x8a4a26, 0.008), 0, y, -3.7)); for (let i = 0; i < n; i++) { const b = sph(0.17, breadM(), 10, 0.008); b.scale.set(1.6, 0.75, 0.9); b.position.set(-2.9 + i * (5.8 / (n - 1)), y + 0.13, -3.65); g.add(b); } }
  // balcão com vitrine de vidro e sonhos
  g.add(put(box(5.6, 1.0, 0.9, 0xf4f0e8, 0.012), 0, 0.5, -2.7), put(box(5.6, 0.06, 0.95, 0x8a4a26, 0.008), 0, 1.03, -2.7));
  g.add(put(box(5.4, 0.45, 0.06, 0xbfe4ff, 0.006, { transparent: true, opacity: 0.4 }), 0, 1.28, -2.28));
  const n = sp.sonhos ?? 7; for (let i = 0; i < n; i++) { const s = P.sonho(); s.position.set(-2.2 + i * 0.36, 1.08, -2.6); g.add(s); }
  g.add(put(SIGN({ lines: ['PADARIA', 'PÃO NOSSO'], bg: '#8a4a26', color: '#ffe0a0', post: false, w: 2.2 }), -1.8, 4.1, -3.95));
  const price = sp.price || ['PÃO R$ 0,50', 'CAFÉ R$ 5,00', 'SONHO R$ 4,00'];
  g.add(put(plane(1.9, 1.3, basic(0xffffff, { map: once('lousa' + price.join(), () => tex(380, 260, (c, w, h) => { c.fillStyle = '#2a3a2a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a4a26'; c.lineWidth = 16; c.strokeRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '900 34px "Archivo Black",sans-serif'; c.textAlign = 'center'; price.forEach((t, i) => { c.fillStyle = t.includes('!') ? '#ff6a5a' : '#ffffff'; c.fillText(t.replace('!', ''), w / 2, 70 + i * 70); }); })) })), 1.9, 3.9, -3.95));
  return { g, bg: 0xf6dcb4, light: LIGHTS[mood] }; }

// fachadas de loja (rua com calçada), com toldo listrado e placa
const awnTex = (a, b) => once('aw' + a + b, () => tex(256, 64, (c, w, h) => { for (let x = 0; x < w; x += 32) { c.fillStyle = (x / 32) % 2 ? a : b; c.fillRect(x, 0, 32, h); } c.fillStyle = INKC; c.fillRect(0, h - 6, w, 6); }));
function fachada(w, color, label, aw, o = {}) { const g = new THREE.Group();
  g.add(put(box(w, 4.2, 0.3, color, 0.014), 0, 2.1, 0));
  g.add(put(plane(1.0, 2.0, basic(o.door ?? 0x3a2a3a)), o.doorX ?? -w * 0.28, 1.0, 0.16));
  g.add(put(plane(w * 0.42, 1.3, basic(0xbfe4ff)), w * 0.18, 1.45, 0.16), put(box(w * 0.44, 0.08, 0.1, 0xffffff, 0.006), w * 0.18, 0.78, 0.2));
  const a = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, 0.8), lam(0xffffff, { map: awnTex(aw, '#ffffff'), side: THREE.DoubleSide })); a.position.set(0, 2.65, 0.45); a.rotation.x = 0.7; g.add(a);
  if (label) g.add(put(SIGN({ lines: [label], bg: o.signBg || '#231a38', color: o.signColor || '#ffd23c', post: false, w: Math.min(2.4, w * 0.7) }), 0, 3.5, 0.17));
  return g; }
function rua(sp = {}) { const base = REGISTRY.scenes.city({ time: sp.mood === 'night' ? 'night' : undefined }), g = base.g, mood = sp.mood || 'day';
  g.add(put(plane(80, 10, lam(0xffffff, { map: once('calc', () => speck('#d8d0c4', 'rgba(120,100,90,0.18)', { rep: [30, 4] })) })), 0, 0.012, 1.5, -90 * D));
  g.add(put(box(80, 0.16, 0.3, 0xb8b0a8, 0.008), 0, 0.08, 6.4));
  if (sp.road) { g.add(put(plane(80, 8, lam(0x3a3a4a)), 0, 0.01, -6.5, -90 * D)); for (let i = 0; i < 26; i++) g.add(put(plane(1.8, 0.16, basic(0xffd23c)), -40 + i * 3.2, 0.02, -6.5, -90 * D)); for (let i = 0; i < 7; i++) g.add(put(plane(0.55, 6.5, basic(0xf2efe8)), -3 + i * 0.95, 0.021, -6.5, -90 * D)); g.add(put(box(80, 0.16, 0.3, 0xb8b0a8, 0.008), 0, 0.08, -2.4)); }
  else { const shops = [[3.6, 0xe88a6a, 'CAFÉ', '#d6252e'], [4.2, 0x8ab8d8, sp.rest ? 'RESTAURANTE' : 'LOJA', '#2a5ad8'], [3.4, 0xe8c070, 'PADARIA', '#8a4a26'], [3.8, 0xb8d890, 'FLORES', '#1f8a4a'], [3.6, 0xd8a8d8, 'BAZAR', '#8a5ad8'], [4.0, 0xf2b880, 'FARMÁCIA', '#1f9a4a']];
    let x = -10.5; for (let k = 0; k < 2; k++) for (const [w, c, l, a] of shops) { const f = fachada(w, c, l, a); f.position.set(x + w / 2, 0, -2.6); g.add(f); x += w + 0.05; } }
  for (const x of [-7, 3.5, 11]) { const t = TREE({ s: 0.75 }); t.position.set(x, 0, sp.road ? -1.6 : -1.7); g.add(t); }
  if (sp.vasos) for (let i = 0; i < 7; i++) { const v = P.vaso({ c: [0xe8402e, 0xffd23c, 0xe85a9a, 0x8a5ad8][i % 4] }); v.position.set(-3.6 + i * 1.2, 0, -1.6); g.add(v); }
  return { ...base, light: { ...LIGHTS[mood], ...(mood === 'night' ? base.light : {}) }, ...(mood === 'gold' ? { sky: sky([[0, '#ffb86a'], [0.5, '#ffe0a0'], [1, '#fff4d8']], { sun: [0.7, 0.18, 0.07], clouds: 5 }) } : {}), ...(mood === 'gloom' ? { sky: sky([[0, '#7a8098'], [1, '#c8ccd8']], { clouds: 7, cloudColor: 'rgba(120,124,140,0.8)' }) } : {}) }; }

// praça: grama, caminho, chafariz, bancos, árvores, postes; telão opcional
function praca(sp = {}) { const base = REGISTRY.scenes.city({ time: sp.mood === 'night' ? 'night' : undefined }), g = base.g, mood = sp.mood || 'day';
  g.add(put(plane(60, 40, lam(0x6ab84a)), 0, 0.006, -4, -90 * D)); g.add(put(new THREE.Mesh(new THREE.RingGeometry(3.2, 5.0, 40), lam(0xe8d8b8)), 0, 0.016, -5, -90 * D));
  g.add(put(plane(3, 30, lam(0xe8d8b8)), 0, 0.014, 6, -90 * D));
  const fo = new THREE.Group(); fo.add(put(cyl(2.2, 2.4, 0.5, 0xc8c0b0, 32), 0, 0.25, 0), put(cyl(2.0, 2.0, 0.06, 0x6ac8f0, 32, 0), 0, 0.46, 0), put(cyl(0.25, 0.35, 1.4, 0xc8c0b0, 12), 0, 1.0, 0), put(cyl(0.9, 0.6, 0.2, 0xc8c0b0, 20), 0, 1.7, 0), put(cyl(0.12, 0.12, 0.6, 0x9fe0ff, 8, 0, { transparent: true, opacity: 0.7 }), 0, 2.05, 0));
  fo.position.set(0, 0, -5); if (!sp.telao) g.add(fo);
  for (const [x, z, r] of [[-3.4, -0.6, 0.25], [3.4, -0.6, -0.25], [-5.5, -6, 0.6], [5.5, -6, -0.6]]) { const b = P.banco(); b.position.set(x, 0, z); b.rotation.y = r; g.add(b); }
  for (const [x, z, s] of [[-6, -2, 0.9], [6, -2.4, 1.0], [-8, -9, 1.2], [8.5, -8, 1.1], [-2.6, -11, 1.0], [3, -12, 1.2]]) { const t = TREE({ s }); t.position.set(x, 0, z); g.add(t); }
  for (const x of [-4.6, 4.6]) g.add(put(cyl(0.06, 0.08, 3.6, 0x3a3e50, 8, 0.008), x, 1.8, -1.2), put(sph(0.2, 0xfff3b0, 10, 0.006), x, 3.7, -1.2));
  if (sp.telao) { const t = P.telao(); t.position.set(0, 0, -5.5); g.add(t); }
  return { ...base, light: { ...LIGHTS[mood], ...(mood === 'night' ? base.light : {}) }, ...(mood === 'gloom' ? { sky: sky([[0, '#7a8098'], [1, '#c8ccd8']], { clouds: 7, cloudColor: 'rgba(120,124,140,0.8)' }) } : {}) }; }

// escritório: carpete, parede, janelão com a cidade, mesas, planta, quadro "IMAGEM É TUDO"
function escritorio(sp = {}) { const g = new THREE.Group();
  g.add(ground(16, 14, lam(0x5a6a8a)), put(plane(16, 6, lam(0xe8ecf4)), 0, 3, -3.2));
  g.add(put(plane(5.2, 2.6, basic(0xffffff, { map: once('jan', () => tex(256, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6ab4f0'); gr.addColorStop(1, '#cfe8ff'); c.fillStyle = gr; c.fillRect(0, 0, w, h); reseed(3); for (let i = 0; i < 14; i++) { const bw = 12 + rnd() * 18, bh = 30 + rnd() * 80; c.fillStyle = ['#5a6ab0', '#7a6ab8', '#4a5a98'][i % 3]; c.fillRect(i * 19, h - bh, bw, bh); } })) })), 1.6, 2.4, -3.15));
  g.add(put(box(5.4, 0.12, 0.12, 0x3a3e50, 0.006), 1.6, 1.08, -3.1), put(box(0.12, 2.8, 0.12, 0x3a3e50, 0.006), 1.6, 2.4, -3.1));
  g.add(put(SIGN({ lines: ['IMAGEM', 'É TUDO'], bg: '#ffd23c', color: '#231a38', post: false, w: 1.3 }), -2.4, 2.6, -3.15));
  const desk = REGISTRY.props.table({ w: 2.0, color: 0xe8e0d0 }); desk.position.set(-2.2, 0, -1.8); g.add(desk);
  g.add(put(box(0.6, 0.4, 0.05, 0x231a38, 0.006), -2.2, 1.1, -1.95), put(plane(0.52, 0.32, basic(0x6ab8ff)), -2.2, 1.1, -1.92));
  const pl = new THREE.Group(); pl.add(put(cyl(0.22, 0.17, 0.4, 0xe8e0d0, 14), 0, 0.2, 0), put(sph(0.45, 0x3f9a4a, 12), 0, 0.75, 0), put(sph(0.3, 0x4fb060, 10), 0.2, 1.05, 0)); pl.position.set(3.6, 0, -2.4); g.add(pl);
  return { g, bg: 0xe8ecf4, light: LIGHTS.day }; }

// cozinha do Zé: azulejo, janela com amanhecer (ou noite), armários, mesinha
function cozinha(sp = {}) { const g = new THREE.Group(), night = sp.mood === 'night';
  g.add(ground(14, 12, lam(0xffffff, { map: tileTex('#e8e0d0', '#c8bca8', [8, 8]) })), put(plane(14, 6, lam(0xffffff, { map: tileTex('#f6f0dc', '#e8e0c8', [14, 6]) })), 0, 3, -3));
  g.add(put(plane(2.4, 1.6, basic(0xffffff, { map: vgrad(night ? [[0, '#0a0c28'], [1, '#2a2c5a']] : [[0, '#ff9a6a'], [0.5, '#ffd8a0'], [1, '#fff0c8']]) })), 1.6, 2.2, -2.97), put(box(2.6, 0.1, 0.1, 0xffffff, 0.006), 1.6, 1.38, -2.95), put(box(0.08, 1.7, 0.08, 0xffffff, 0.006), 1.6, 2.2, -2.95));
  if (!night) g.add(put(sph(0.25, 0xfff0b0, 12, 0, { basic: true }), 2.0, 1.75, -2.98));
  for (let i = 0; i < 3; i++) g.add(put(box(0.9, 0.7, 0.4, 0x5ab8a8, 0.01), -3.2 + i * 0.95, 3.0, -2.8), put(box(0.9, 0.9, 0.6, 0x5ab8a8, 0.01), -3.2 + i * 0.95, 0.45, -2.7));
  g.add(put(box(2.9, 0.06, 0.62, 0xe8e0d0, 0.006), -2.25, 0.92, -2.7));
  g.add(put(SIGN({ lines: [sp.clock || '07:00'], bg: '#ffffff', color: '#231a38', post: false, w: 0.7 }), -0.4, 2.9, -2.96));
  return { g, bg: night ? 0x1a1c3a : 0xf6f0dc, light: night ? LIGHTS.night : LIGHTS.warm }; }

// prédio da Dona Cleide: fachada com janelas e sacadas (3º andar em y ≈ 7), padaria no térreo
function predio(sp = {}) { const base = REGISTRY.scenes.city({}), g = base.g;
  g.add(put(plane(40, 12, lam(0xd8d0c4)), 0, 0.012, 3, -90 * D));
  const fT = tex(512, 1024, (c, w, h) => { c.fillStyle = '#e8a878'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 3); });
  g.add(put(plane(9, 14, lam(0xffffff, { map: fT })), 0, 7, -0.6));
  for (let fl = 1; fl < 4; fl++) for (const x of [-2.8, 0, 2.8]) { const y = fl * 3.0 + 1.3; g.add(put(plane(1.3, 1.6, basic(x === 0 && fl === 2 ? 0xffe9a8 : 0x9fd0ff)), x, y, -0.58), put(box(1.5, 0.12, 0.2, 0xffffff, 0.006), x, y - 0.86, -0.5));
    if (x === 0 && fl === 2) { const pa = new THREE.Group(); pa.add(put(box(2.0, 0.1, 1.1, 0xf4f0e8, 0.01), 0, 0, 0)); for (let i = 0; i < 9; i++) pa.add(put(box(0.05, 0.8, 0.05, 0x231a38, 0), -0.95 + i * 0.237, 0.42, 0.52)); pa.add(put(box(2.0, 0.07, 0.07, 0x231a38, 0.004), 0, 0.82, 0.52)); pa.position.set(0, y - 0.9, 0); g.add(pa);
      for (const dx of [-0.8, 0.8]) { const v = P.vaso({ c: 0xe85a9a, s: 0.6 }); v.position.set(dx, y - 0.85, 0.3); g.add(v); } } }
  const pd = fachada(5.2, 0xe8c070, 'PADARIA', '#8a4a26', { doorX: 1.6 }); pd.position.set(0, 0, -0.45); pd.scale.set(1, 0.6, 1); g.add(pd);
  return { ...base, light: LIGHTS.day }; }

// ======================= objetos =======================
const P = {};
// placar flutuante: número que conta com easing, cor pela faixa (dourado ≥ 9.500, branco ≥ 5.000, amarelo ≥ 1.000, vermelho < 1.000)
P.score = (o = {}) => { const g = new THREE.Group(), CW = 512, CH = 200, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const cx = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const w = o.w || 0.66, m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * CH / CW), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); g.add(m); let last = '';
  const val = (t) => { let v = o.v ?? 0, dt = 99; for (const k of o.keys || []) { if (t < k.at) break; const fr = k.frames ?? 12, q = Math.min(1, (t - k.at) * 30 / fr); v = v + (k.to - v) * (1 - Math.pow(1 - q, 3)); dt = t - k.at; } return [v, dt]; };
  const draw = (v) => { const gold = o.gold || v >= 9500, bg = gold ? Y : v >= 5000 ? '#ffffff' : v >= 1000 ? '#ffe9a8' : REDC, fg = v < 1000 && !gold ? '#ffffff' : INKC, bd = gold ? '#a86a10' : v >= 5000 ? '#1f8a4a' : INKC;
    cx.clearRect(0, 0, CW, CH); cx.fillStyle = 'rgba(20,10,40,0.35)'; cx.beginPath(); cx.roundRect(14, 22, CW - 22, CH - 30, 80); cx.fill();
    cx.fillStyle = bg; cx.beginPath(); cx.roundRect(8, 10, CW - 22, CH - 34, 80); cx.fill(); cx.lineWidth = 12; cx.strokeStyle = bd; cx.stroke();
    cx.save(); cx.translate(84, CH / 2 - 12); cx.fillStyle = gold ? '#ffffff' : bd; cx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 46, a = -Math.PI / 2 + i * Math.PI / 5; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath(); cx.fill(); cx.lineWidth = 6; cx.strokeStyle = INKC; cx.stroke(); cx.restore();
    cx.fillStyle = fg; cx.font = '900 108px "Archivo Black","Arial Black",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(fmt(v), CW / 2 + 40, CH / 2 - 6); tx.needsUpdate = true; };
  g.userData.anchors = { c: V(0, 0, 0) };
  g.userData.update = (t) => { const [v, dt] = val(t), s = fmt(v) + (o.gold ? 'g' : ''); if (s !== last) { draw(v); last = s; } const pk = dt < 0.4 ? 1 + 0.3 * Math.sin(Math.PI * dt / 0.4) * (1 - dt / 0.4) : 1; m.scale.set(pk, pk, 1); m.position.y = Math.sin(t * 2.2 + (o.ph || 0)) * 0.025; };
  return g; };
P.thumb = (o = {}) => { const up = o.up !== false, g = new THREE.Group(), s = o.s || 0.34; g.add(plane(s, s, basic(0xffffff, { map: once('th' + up, () => tex(256, 256, (c) => drawThumb(c, 128, 128, 118, up))), transparent: true, side: THREE.DoubleSide }))); return g; };
P.banana = () => { const g = new THREE.Group(); const b = sph(0.08, 0xf2d020, 10, 0.006); b.scale.set(1.4, 0.5, 1); b.position.y = 0.04; g.add(b); for (let i = 0; i < 3; i++) { const p = box(0.22, 0.025, 0.07, 0xf2d020, 0.006); p.position.set(Math.cos(i * 2.1) * 0.12, 0.02, Math.sin(i * 2.1) * 0.12); p.rotation.y = -i * 2.1; g.add(p); } g.add(put(box(0.05, 0.05, 0.05, 0x5a3a20, 0.004), 0, 0.08, 0)); return g; };
P.caixa = () => { const g = new THREE.Group(); g.add(put(box(0.62, 0.38, 0.4, 0xc8925a, 0.01), 0, 0, 0), put(box(0.62, 0.02, 0.18, 0xb07a44, 0.006), 0, 0.2, 0.2, -0.6), put(cyl(0.06, 0.05, 0.12, 0xe8e0d0, 10, 0.004), 0.15, 0.25, 0), put(sph(0.1, 0x3f9a4a, 10, 0.004), 0.15, 0.36, 0), put(box(0.18, 0.24, 0.02, 0xffd23c, 0.004), -0.14, 0.28, 0)); return g; };
P.sonho = (o = {}) => { const g = new THREE.Group(), s = o.s || 1, d = sph(0.13 * s, 0xd8a050, 14, 0.008); d.scale.set(1, 0.62, 1); g.add(d); const a = sph(0.125 * s, 0xffffff, 12, 0); a.scale.set(1, 0.3, 1); a.position.y = 0.05 * s; g.add(a); const c = cyl(0.135 * s, 0.135 * s, 0.025 * s, 0xffe070, 16, 0); g.add(c); g.position.y = 0.05; g.userData.anchors = { top: V(0, 0.12 * s, 0) }; return g; };
P.vaso = (o = {}) => { const g = new THREE.Group(), s = o.s || 1; g.add(put(cyl(0.2 * s, 0.15 * s, 0.32 * s, 0xc86a3a, 12), 0, 0.16 * s, 0), put(sph(0.26 * s, 0x3f9a4a, 10), 0, 0.48 * s, 0)); for (let i = 0; i < 4; i++) g.add(put(sph(0.07 * s, o.c ?? 0xe8402e, 8, 0.004), Math.cos(i * 1.6) * 0.17 * s, 0.6 * s, Math.sin(i * 1.6) * 0.17 * s)); return g; };
P.regador = () => { const g = new THREE.Group(); g.add(put(cyl(0.12, 0.13, 0.22, 0x4fb060, 14, 0.008), 0, 0, 0)); const b = cyl(0.025, 0.035, 0.3, 0x4fb060, 8, 0.006); b.rotation.z = -50 * D; b.position.set(0.18, 0.06, 0); g.add(b); g.add(put(cyl(0.05, 0.03, 0.04, 0x3a8a4a, 8, 0.004), 0.3, 0.16, 0, 0, 0, -50 * D)); const h = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12, Math.PI), lam(0x3a8a4a)); h.position.set(-0.04, 0.12, 0); g.add(h); g.userData.anchors = { tip: V(0.32, 0.17, 0) }; return g; };
P.fone = (o = {}) => { const g = new THREE.Group(); g.add(put(box(0.1, 0.02, 0.19, 0x231a38, 0.004), 0, 0.01, 0), put(plane(0.085, 0.165, basic(o.red ? 0xff5a4a : 0x6ab8ff)), 0, 0.022, 0, -90 * D)); g.userData.anchors = { top: V(0, 0.05, 0) }; return g; };
P.xicara = () => { const g = new THREE.Group(); g.add(put(cyl(0.12, 0.1, 0.02, 0xffffff, 16, 0.004), 0, 0.01, 0), put(cyl(0.06, 0.045, 0.08, 0xffffff, 14, 0.006), 0, 0.06, 0), put(cyl(0.055, 0.055, 0.005, 0x5a3420, 12, 0), 0, 0.1, 0)); g.userData.anchors = { top: V(0, 0.12, 0) }; return g; };
P.camSeg = () => { const g = new THREE.Group(); g.add(put(cyl(0.07, 0.09, 3.6, 0x5a5f74, 8, 0.008), 0, 1.8, 0), put(box(0.5, 0.08, 0.08, 0x5a5f74, 0.006), 0.2, 3.5, 0), put(box(0.24, 0.22, 0.5, 0xf2f2f2, 0.008), 0.42, 3.4, 0.1, -0.3, 0.4, 0)); const l = cyl(0.08, 0.08, 0.06, 0x231a38, 12, 0.004); l.rotation.x = 90 * D; l.position.set(0.5, 3.33, 0.37); g.add(l); const led = sph(0.03, 0xff2a2a, 8, 0, { basic: true }); led.position.set(0.36, 3.5, 0.34); g.add(led); g.userData.anchors = { lens: V(0.5, 3.33, 0.4) }; g.userData.update = (t) => { led.visible = Math.floor(t * 3) % 2 === 0; }; return g; };
P.pipoca = () => { const g = new THREE.Group(), t = once('pip', () => tex(64, 64, (c) => { for (let x = 0; x < 64; x += 16) { c.fillStyle = (x / 16) % 2 ? '#ffffff' : '#e8402e'; c.fillRect(x, 0, 16, 64); } })); g.add(put(cyl(0.09, 0.065, 0.2, lam(0xffffff, { map: t }), 12, 0.006), 0, 0, 0)); reseed(9); for (let i = 0; i < 7; i++) g.add(put(sph(0.04, 0xfff6d8, 6, 0.003), (rnd() - 0.5) * 0.12, 0.11 + rnd() * 0.05, (rnd() - 0.5) * 0.12)); return g; };
P.banco = () => { const g = new THREE.Group(); g.add(put(box(1.8, 0.08, 0.5, 0xb8783a, 0.008), 0, 0.48, 0), put(box(1.8, 0.4, 0.06, 0xb8783a, 0.008), 0, 0.8, -0.24)); for (const x of [-0.75, 0.75]) g.add(put(box(0.08, 0.48, 0.45, 0x3a3e50, 0.006), x, 0.24, 0)); return g; };
P.corda = () => { const g = new THREE.Group(); for (const x of [-0.9, 0.9]) g.add(put(cyl(0.04, 0.04, 1.0, 0xe0b048, 10, 0.006), x, 0.5, 0), put(cyl(0.16, 0.18, 0.05, 0xe0b048, 14, 0.006), x, 0.02, 0), put(sph(0.07, 0xe0b048, 10, 0.004), x, 1.03, 0)); const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.03, 6, 20, Math.PI), lam(0xc8202a)); r.rotation.z = Math.PI; r.position.y = 0.98; r.scale.y = 0.35; g.add(r); return g; };
P.telao = () => { const g = new THREE.Group(), t = once('tel', () => tex(512, 300, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd8ff'); gr.addColorStop(1, '#e8f6ff'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#6ab84a'; c.fillRect(0, h * 0.7, w, h * 0.3);
    c.fillStyle = '#f3ebe1'; c.strokeStyle = INKC; c.lineWidth = 6; c.beginPath(); c.ellipse(200, 120, 44, 40, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(170, 156, 60, 76, 26); c.fill(); c.stroke(); c.fillStyle = INKC; c.beginPath(); c.arc(188, 114, 6, 0, 7); c.arc(214, 114, 6, 0, 7); c.fill(); c.beginPath(); c.arc(200, 130, 14, 0.2, 2.9); c.stroke();
    c.fillStyle = '#8a8c9e'; c.beginPath(); c.ellipse(320, 222, 46, 30, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(352, 196, 16, 0, 7); c.fill(); c.stroke(); for (let i = 0; i < 6; i++) { c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(260 + i * 11, 236 + (i % 2) * 8, 6, 0, 7); c.fill(); }
    c.fillStyle = '#e8402e'; c.beginPath(); c.roundRect(18, 16, 130, 44, 10); c.fill(); c.fillStyle = '#fff'; c.font = '900 28px "Archivo Black",sans-serif'; c.fillText('● REC', 30, 48); }));
  g.add(put(box(4.4, 2.7, 0.2, 0x231a38, 0.012), 0, 3.4, 0), put(plane(4.1, 2.4, basic(0xffffff, { map: t })), 0, 3.4, 0.11)); for (const x of [-1.6, 1.6]) g.add(put(box(0.16, 2.1, 0.16, 0x3a3e50, 0.006), x, 1.05, -0.05)); g.userData.anchors = { screen: V(0, 3.4, 0.12) }; return g; };
P.placa = (o) => SIGN({ post: false, ...o });
P.parapeito = () => { const g = new THREE.Group(); g.add(put(box(2.0, 0.9, 0.06, 0xf4f0e8, 0.01), 0, 0.45, 0)); return g; };
export const EXTRA = { props: P, scenes: { padaria, rua, praca, escritorio, cozinha, predio } };

// ======================= cortes e direção =======================
const CUT = { gancho: 0, fila: 60, oito: 145, agora: 203, sete: 229, porque: 293, qualquer: 368, porta: 462, like: 501, furou: 551, dislike: 598, banana: 652, tresmil: 718,
  manda: 810, menos: 886, restaurante: 922, abaixo: 1005, cafe: 1051, zero: 1121, bandido: 1154, paraiso: 1199, buzina: 1275, vizinho: 1310, likes: 1376,
  terca: 1430, sete2: 1473, vibra: 1512, almoco: 1600, doismil: 1639, despenca: 1695, chefe: 1761, empresa: 1825, caixa: 1918, amigos: 2001, padaria: 2058,
  praca: 2148, mae: 2237, nada: 2313, conferiu: 2403, duas: 2459, semana: 2515, origem: 2557, grupo: 2616, boato: 2672, dizem: 2733, mentira: 2829,
  pipoca: 2875, juvenal: 2929, cameras: 3005, testemunhas: 3048, prova: 3113, assiste: 3163, inocente: 3203, felizmente: 3284, infelizmente: 3397,
  ninguem: 3432, trabalho: 3499, cliques: 3546, entao: 3609, cleide: 3704, andar: 3736, nove: 3792, confiavel: 3865, brava: 3954, sonho: 4011, quando: 4081, bastou: 4174 };
const K = Object.keys(CUT), A = (k) => CUT[k], B = (k) => (K.indexOf(k) + 1 < K.length ? CUT[K[K.indexOf(k) + 1]] - 1 : TOTAL - 1);
const T = (k, f) => +((f - CUT[k]) / 30).toFixed(2);
const shot = (id, o) => ({ id, a: A(id), b: B(id), ...o });

// elenco
const ZE = { tie: true, hair: 'tuft' }, ZEB = { ...ZE, beard: true };
const CLEIDE = { outfit: '#d87ab8', hair: 'long', hairColor: '#ecebf2', buttons: true }, CLEIDEC = { ...CLEIDE, hat: 'crown' };
const CHEFE = { outfit: 'black', tie: true, hair: 'short', hairColor: '#3a2a20', beard: true };
const LOOK = { furao: { outfit: 'red', hair: 'short', hat: 'cap', hatColor: '#2a5ad8' }, banana: { outfit: 'green', hair: 'brown' }, cliente: { outfit: 'blue', hair: 'short', hairColor: '#3a2a20' },
  seguranca: { outfit: 'black', hair: 'none', scale: 1.15 }, cafe: { outfit: 'grey', hair: 'tuft', hairColor: '#6b4226' }, atendente: { outfit: 'white', hat: 'cap', hatColor: '#d6252e', hair: 'short' },
  zero: { outfit: 'brown', hair: 'short', beard: true }, vizinho: { outfit: 'yellow', hat: 'cap', hatColor: '#1f8a4a', hair: 'short' }, moca: { outfit: 'green', hair: 'long', hairColor: '#6b4226' },
  amigo1: { outfit: 'blue', hair: 'brown' }, amigo2: { outfit: 'brown', hair: 'tuft', hairColor: '#2a1a10' }, crianca: { outfit: 'yellow', hair: 'tuft', scale: 0.62 }, mae: { outfit: 'red', hair: 'long', hairColor: '#3a2a20' },
  test1: { outfit: 'lab', hair: 'short', hairColor: '#8a8a8a' }, test2: { outfit: 'green', hair: 'long', hairColor: '#c8a040' }, test3: { outfit: 'blue', hat: 'top' }, sombra: { silhouette: true, hair: 'short' }, sombra2: { silhouette: true, hair: 'long' },
  povo1: { outfit: 'red', hair: 'brown' }, povo2: { outfit: 'blue', hair: 'long', hairColor: '#3a2a20' }, povo3: { outfit: 'green', hat: 'cap', hatColor: '#d6252e' }, povo4: { outfit: 'yellow', hair: 'short' }, pregui: { outfit: 'grey', hair: 'brown', beard: true } };
const bean = (opts, pos, anim, p = {}, extra = {}) => ({ type: 'bean', opts, pos, anim, p, ...extra });
const ze = (pos, anim, p, extra) => bean(ZE, pos, anim, p, extra);
const npc = (k, pos, anim, p, extra) => bean(LOOK[k], pos, anim, p, extra);
// placar preso à cabeça do ator i
const sc = (actor, v, keys = [], o = {}) => ({ type: 'score', opts: { v, keys, ...o }, attach: { actor, name: 'head', off: [0, o.off ?? 0.3], depth: 0.02 } });
// polegar que voa de `from` até `to` (pousa em `at + dur`)
const fly = (from, to, at, up = true, dur = 0.45, s = 1, arc = 0.35) => ({ type: 'thumb', opts: { up }, pos: from, scale: s, enter: 'pop', enterAt: at, path: [{ at, pos: from }, { at: at + dur, pos: to, arc }], exit: 'pop', exitAt: at + dur + 0.04 });
// chuva de polegares em volta de um ponto (aparecem e sobem)
const burst = (c, at, up, n = 6, seed = 1, r = 0.9, step = 0.07) => { reseed(seed); const out = []; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, x = c[0] + Math.cos(a) * r * (0.5 + rnd() * 0.5), y = c[1] + (rnd() - 0.3) * r * 0.8, z = c[2] + 0.2 + rnd() * 0.3, t0 = at + i * step;
  out.push({ type: 'thumb', opts: { up }, pos: [x, y, z], scale: 0.8 + rnd() * 0.5, enter: 'pop', enterAt: t0, path: [{ at: t0, pos: [x, y, z] }, { at: t0 + 1.2, pos: [x + (rnd() - 0.5) * 0.3, y + 0.7, z] }], exit: 'pop', exitAt: t0 + 1.0 }); } return out; };
const PAD = (o = {}) => ({ type: 'padaria', ...o }), RUA = (o = {}) => ({ type: 'rua', ...o }), PRACA = (o = {}) => ({ type: 'praca', ...o });

// ---- diagramas ----
// escada de pontos (o número manda na sua vida)
const pEscada = (g, api) => { const { W, H, t } = api, x0 = W * 0.2, x1 = W * 0.8, top = H * 0.22, bot = H * 0.66;
  g.lineWidth = 14; g.strokeStyle = '#ffffff'; g.lineCap = 'round'; const k = api.clamp(t / 0.35); g.beginPath(); g.moveTo(W * 0.3, bot); g.lineTo(W * 0.3, bot - (bot - top) * api.ease.out(k)); g.stroke();
  const tiers = [[10000, 'VIP', Y, 0.15], [1000, 'RESTAURANTE', '#8fe08a', 0.55], [500, 'CAFÉ x3', '#ffb060', 1.0], [0, 'BANDIDO', '#ff6a5a', 1.45]];
  tiers.forEach(([v, lab, c, at], i) => { const df = (t - at) * 30; if (df < 0) return; const y = top + (bot - top) * (i / 3), s = api.popScale(df, 1.3, 8); g.save(); g.translate(W * 0.3, y); g.scale(s, s);
    g.fillStyle = c; g.strokeStyle = api.INK; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); g.stroke();
    g.font = `78px ${api.FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeText(fmt(v), -50, 4); g.fillStyle = '#ffffff'; g.fillText(fmt(v), -50, 4);
    g.textAlign = 'left'; g.font = `58px ${api.FONT}`; g.strokeText(lab, 52, 4); g.fillStyle = c; g.fillText(lab, 52, 4); g.restore(); });
  // bonequinho que escorrega escada abaixo
  const ky = api.clamp((t - 1.6) / 0.6), yy = top + (bot - top) * api.ease.inOut(ky); if (t > 0.2) { g.save(); g.translate(W * 0.3 - 0.0, yy); drawThumb(g, 0, 0, 30, ky < 0.5); g.restore(); } };
// balão do boato: chutar pombo (e o X em cima na palavra "Mentira")
const pBoato = (xAt) => (g, api) => { const { W, H, t } = api, s = api.popScale(t * 30, 1.12, 9), cx = W / 2, cy = H * 0.4;
  g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = '#ffffff'; g.strokeStyle = api.INK; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 0, 410, 300, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-120, 270); g.lineTo(-210, 420); g.lineTo(-20, 290); g.fill(); g.stroke();
  // bonequinho chutando (perna balança) e pombo voando
  const kick = Math.sin(t * 9) * 0.5; g.lineWidth = 14; g.lineCap = 'round'; g.fillStyle = api.SKIN; g.beginPath(); g.arc(-120, -110, 54, 0, 7); g.fill(); g.stroke();
  g.fillStyle = api.INK; g.beginPath(); g.arc(-138, -116, 8, 0, 7); g.arc(-102, -116, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(-145, -84); g.lineTo(-95, -84); g.stroke();
  g.beginPath(); g.moveTo(-120, -56); g.lineTo(-120, 60); g.moveTo(-120, -20); g.lineTo(-180, 20); g.moveTo(-120, -20); g.lineTo(-60, 10); g.moveTo(-120, 60); g.lineTo(-160, 160); g.moveTo(-120, 60); g.lineTo(-120 + Math.cos(-0.6 + kick) * 110, 60 + Math.sin(-0.6 + kick) * 110 + 60); g.stroke();
  const px = 120 + (t % 1.2) * 60, py = 40 - (t % 1.2) * 80; g.fillStyle = '#8a8c9e'; g.lineWidth = 10; g.beginPath(); g.ellipse(px, py, 70, 46, -0.4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(px + 60, py - 40, 26, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#ff8a20'; g.beginPath(); g.moveTo(px + 84, py - 44); g.lineTo(px + 112, py - 36); g.lineTo(px + 84, py - 30); g.fill(); g.font = `70px ${api.FONT}`; g.fillStyle = '#ffd23c'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeText('?!', px - 10, py - 80); g.fillText('?!', px - 10, py - 80);
  if (xAt !== undefined && t > xAt) { const q = api.clamp((t - xAt) / 0.18), q2 = api.clamp((t - xAt - 0.12) / 0.18); g.strokeStyle = REDC; g.lineWidth = 46; g.beginPath(); g.moveTo(-300, -220); g.lineTo(-300 + 600 * q, -220 + 440 * q); g.stroke(); if (q2 > 0) { g.beginPath(); g.moveTo(300, -220); g.lineTo(300 - 600 * q2, -220 + 440 * q2); g.stroke(); } }
  g.restore(); };
// dois cliques (cursor clicando no dislike)
const pCliques = (c1, c2) => (g, api) => { const { W, H, t } = api; [c1, c2].forEach((at, i) => { const x = W * (0.3 + i * 0.4), y = H * 0.4, df = (t - at) * 30, s = df >= 0 ? api.popScale(df, 1.35, 8) : 0.85;
    drawThumb(g, x, y, 130 * s, false); if (df >= 0) { g.save(); g.fillStyle = '#ffffff'; g.strokeStyle = api.INK; g.lineWidth = 8; g.translate(x + 70, y + 60 + Math.max(0, 1 - df / 4) * 20); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 110); g.lineTo(28, 84); g.lineTo(48, 128); g.lineTo(66, 120); g.lineTo(46, 76); g.lineTo(84, 76); g.closePath(); g.fill(); g.stroke(); g.restore();
      if (df < 8) { g.strokeStyle = Y; g.lineWidth = 10; for (let k = 0; k < 6; k++) { const a = k * 1.05, r0 = 150 + df * 8; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * (r0 + 40), y + Math.sin(a) * (r0 + 40)); g.stroke(); } }
      g.font = `120px ${api.FONT}`; g.textAlign = 'center'; g.lineWidth = 16; g.strokeStyle = api.INK; g.strokeText(String(i + 1), x, y - 190); g.fillStyle = Y; g.fillText(String(i + 1), x, y - 190); } }); };
// régua de foto policial atrás do "bandido"
const pFicha = (g, api) => { const { W, H } = api; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5; g.font = `40px ${api.FONT}`; g.fillStyle = 'rgba(255,255,255,0.6)'; g.textAlign = 'left'; for (let i = 0; i < 8; i++) { const y = H * 0.2 + i * 130; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(`${2.0 - i * 0.25}`.slice(0, 4), 20, y - 12); } };

export const HUD = { captions: true,
  caption: { size: 78, emph: /^(número|oito|mil\.?|bocejou|like\.?|likes\.?|dislike\.?|banana|três|restaurante|triplo\.?|bandido\.?|paraíso\.?|buzina,?|terça,?|vibra|despenca\.?|imagem\.?|papelão\.?|somem\.?|seis|criança|nada\.?|conferiu\.?|duas|origem\.?|boato\.?|pombos|mentira\.?|pipoca|juvenal[.,]?|prova\.?|inocente\.?|felizmente,?|infelizmente,?|cliques\.?|cleide,?|terceiro|confiável|brava|sonho|dela\.?)$/i },
  titles: [{ a: 0, b: B('gancho'), text: 'A CIDADE ONDE', sub: 'TODO MUNDO TE DÁ NOTA', y: 0.075, size: 92, subSize: 62 }],
  stamps: [
    { a: 972, b: B('restaurante'), text: 'BARRADO', y: 0.2, size: 150, rot: -8 },
    { a: 1158, b: B('bandido'), text: 'BANDIDO', y: 0.2, size: 170, rot: -6, bg: '#120a14', color: '#ff3a3a' },
    { a: 1235, b: B('paraiso'), text: 'PARAÍSO', y: 0.14, size: 140, rot: -5, bg: '#1f8a4a' },
    { a: 1432, b: B('terca'), text: 'TERÇA', y: 0.2, size: 150, rot: -6, bg: '#2a5ad8' },
    { a: 1477, b: B('sete2'), text: '07:00', y: 0.2, size: 170, rot: 0, bg: '#120a14', color: '#ffd23c' },
    { a: 1602, b: B('almoco'), text: '12:00', y: 0.2, size: 170, rot: 0, bg: '#120a14', color: '#ffd23c' },
    { a: 1949, b: B('caixa'), text: 'DEMITIDO', y: 0.2, size: 150, rot: -7 },
    { a: 2698, b: B('boato'), text: 'BOATO', y: 0.16, size: 160, rot: -7, bg: '#8a5ad8' },
    { a: 2833, b: B('mentira'), text: 'MENTIRA', y: 0.14, size: 160, rot: -6 },
    { a: 3121, b: B('prova'), text: 'PROVA', y: 0.16, size: 160, rot: -6, bg: '#2a5ad8' },
    { a: 3239, b: B('inocente'), text: 'INOCENTE', y: 0.12, size: 150, rot: -6, bg: '#1f8a4a' },
    { a: 3893, b: B('confiavel'), text: 'MAIS CONFIÁVEL', y: 0.13, size: 110, rot: -5, bg: '#ffd23c', color: '#231a38' },
  ],
  numbers: [
    { a: 730, b: B('tresmil'), from: 0, to: 3000, frames: 26, curve: 'out', prefix: '+', label: 'PONTOS', y: 0.15, size: 170, endColor: '#8fe08a' },
    { a: 1074, b: B('cafe'), from: 5, to: 15, frames: 16, curve: 'out', prefix: 'R$ ', label: 'CAFEZINHO', y: 0.15, size: 170, endColor: '#ff5a4a' },
    { a: 1654, b: B('doismil'), from: 1, to: 2000, frames: 28, curve: 'in', label: 'DISLIKES', y: 0.15, size: 190, endColor: '#ff5a4a' },
    { a: 2088, b: B('padaria'), from: 0.5, to: 6, frames: 16, curve: 'out', decimals: 2, prefix: 'R$ ', label: 'UM PÃO', y: 0.15, size: 170, endColor: '#ff5a4a' },
  ],
  counters: [{ a: 2405, b: B('duas'), n: 2, steps: [2417, 2461], y: 0.08 }, { a: 3048, b: B('testemunhas'), n: 3, steps: [3058, 3066, 3074], y: 0.08 }],
  boxes: [{ a: 2517, b: B('semana'), x: 0.5, y: 0.12, lines: [{ t: 'UMA SEMANA', s: 56 }, { t: 'DEPOIS', s: 72, c: Y }] }],
  labels: [
    { a: 2966, b: B('juvenal'), x: 0.3, y: 0.2, lines: ['JUVENAL'], size: 70, color: Y, target: { prop: 1, name: 'head' } },
    { a: 3720, b: B('cleide'), x: 0.72, y: 0.18, lines: ['DONA', 'CLEIDE'], size: 64, color: Y, target: { actor: 0, name: 'head' } },
    { a: 3746, b: B('andar'), x: 0.25, y: 0.16, lines: ['3º ANDAR'], size: 64, target: { actor: 0, name: 'head' } },
    { a: 4030, b: B('sonho'), x: 0.3, y: 0.2, lines: ['O ÚLTIMO', 'SONHO'], size: 60, color: Y, target: { prop: 0, name: 'top' } },
  ],
};

// posições da fila da padaria (gancho e loop final)
const QZ = [0, 0, 0], QF = [-1.15, 0, -1.0], QC = [1.35, 0, -1.6];
const CAM0 = { pos: [0.3, 1.55, 3.3], look: [0.15, 1.5, 0], fov: 42 };
const BADGE_ZE = [0, 2.0, 0.05];

export const SHOTS = [
  // ---------------- gancho: a fila ----------------
  shot('gancho', { scene: PAD(), bgBlur: 2, captionY: 0.76,
    actors: [ze(QZ, 'stand', { eyes: 'lids', mouth: 'flat', brow: -0.1 }, { seq: [{ at: 0.9, anim: 'stand', p: { eyes: 'big', mouth: 'o', brow: 0.5, look: [0, 1] } }], deform: [{ at: 0.9, type: 'stretch', amp: 0.15 }] }),
      npc('cliente', QF, 'stand', { eyes: 'lids', mouth: 'flat' }), bean(CLEIDE, QC, 'hold', { eyes: 'happy', mouth: 'smile', hold: { R: 'phone' } })],
    props: [sc(0, 8000), sc(1, 6120), sc(2, 9999, [], { gold: true })],
    vfx: [{ type: 'emote', at: 0.95, text: '?', anchor: { actor: 0, name: 'head', off: [0.5, 0.1] }, dur: 1.0 }],
    cam: { from: CAM0, slowPush: true } }),
  shot('fila', { scene: PAD(), captionY: 0.76,
    actors: [npc('povo1', [-2.6, 0, -0.8], 'stand', { eyes: 'dot', mouth: 'smile' }), npc('cliente', [-1.3, 0, -0.4], 'cross', { eyes: 'lids', mouth: 'flat' }), ze([0, 0, 0], 'stand', { eyes: 'big', mouth: 'smile', look: [0, 1] }),
      npc('povo3', [1.3, 0, -0.4], 'hips', { eyes: 'happy', mouth: 'grin' }), bean(CLEIDE, [2.6, 0, -0.8], 'hold', { eyes: 'happy', mouth: 'smile', hold: { R: 'phone' } })],
    props: [sc(0, 3450), sc(1, 6120), sc(2, 8000), sc(3, 5600), sc(4, 9999, [], { gold: true })],
    vfx: [0, 1, 2, 3, 4].map((i) => ({ type: 'glint', at: 0.3 + i * 0.5, anchor: { actor: i, name: 'head', off: [0, 0.3] }, size: 0.8 })),
    cam: { keys: [{ at: 0, pos: [-2.4, 2.2, 3.3], look: [-2.2, 1.7, -0.5], fov: 44 }, { at: 2.8, pos: [1.6, 2.2, 3.6], look: [1.8, 1.6, -0.5], fov: 44 }] } }),
  shot('oito', { scene: PAD(), bgBlur: 3, captionY: 0.78,
    actors: [ze(QZ, 'stand', { eyes: 'big', mouth: 'o', look: [0, 1] }, { seq: [{ at: T('oito', 163), anim: 'hips', p: { eyes: 'happy', mouth: 'grin', brow: 0.5, blush: true } }], deform: [{ at: T('oito', 163), type: 'pop' }] })],
    props: [sc(0, 0, [{ at: T('oito', 160), to: 8000, frames: 14 }])],
    vfx: [{ type: 'sparks', at: T('oito', 168), anchor: { actor: 0, name: 'head', off: [0, 0.3] }, color: Y }],
    cam: { from: { pos: [0.15, 1.75, 2.4], look: [0, 1.75, 0], fov: 42 }, slowPush: true, punch: { at: T('oito', 163), scale: 1.18, hold: 0.5, release: 8 } } }),
  shot('agora', { scene: PAD(), captionY: 0.78,
    actors: [ze(QZ, 'stand', { eyes: 'happy', mouth: 'smile' }, { seq: [{ at: 0.15, anim: 'cheer', p: { eyes: 'closed', mouth: 'o', brow: 0.3 } }], deform: [{ at: 0.15, type: 'stretch', amp: 0.18 }] }),
      npc('cliente', QF, 'stand', { eyes: 'lids', mouth: 'flat' }), bean(CLEIDE, QC, 'stand', { eyes: 'dot', mouth: 'flat' }, { seq: [{ at: 0.4, anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', brow: -0.4, hold: { R: 'phone' } } }] })],
    props: [sc(0, 8000), sc(1, 6120), sc(2, 9999, [], { gold: true })],
    vfx: [{ type: 'emote', at: 0.25, text: 'Z', anchor: { actor: 0, name: 'head', off: [0.45, 0] }, dur: 0.7, color: '#ffffff' }],
    cam: { from: { pos: [0.7, 1.5, 4.4], look: [0.3, 1.2, -0.3], fov: 44 }, slowPush: true } }),
  shot('sete', { scene: PAD(), bgBlur: 4, transition: 'flash', captionY: 0.8,
    actors: [ze(QZ, 'cheer', { eyes: 'closed', mouth: 'o' }, { seq: [{ at: 0.2, anim: 'stand', p: { eyes: 'shock', mouth: 'o', brow: 0.6, look: [0, 1], sweat: true } }], deform: [{ at: 0.2, type: 'hit' }] })],
    props: [sc(0, 8000, [{ at: 0.18, to: 7999, frames: 3 }]), fly([1.3, 2.3, 0.4], [0.05, 2.0, 0.1], 0, false, 0.18, 1.3, 0.1)],
    vfx: [{ type: 'impact', at: 0.18, anchor: { actor: 0, name: 'head', off: [0, 0.3] }, size: 0.9 }, { type: 'emote', at: 0.22, text: '-1', anchor: { actor: 0, name: 'head', off: [0.55, 0.4] }, dur: 1.4 }],
    hitstop: [{ at: 0.18, frames: 3 }],
    cam: { from: { pos: [0.1, 1.85, 1.9], look: [0, 1.9, 0], fov: 40 }, slowPush: true, impacts: [{ at: 0.18, amp: 0.05 }], zoom: [{ at: 1.0, to: 0.85, frames: 20 }] } }),
  shot('porque', { scene: PAD(), captionY: 0.76, out: 'whip', outDir: 'left',
    actors: [ze(QZ, 'stand', { eyes: 'shock', mouth: 'flat', look: [0, 1] }, { seq: [{ at: T('porque', 314), anim: 'hips', p: { eyes: 'squint', mouth: 'frown', brow: -0.6, look: [0.9, -0.1], turn: 0.5 } }] }),
      npc('cliente', QF, 'stand', { eyes: 'lids', mouth: 'flat' }), bean(CLEIDE, QC, 'hold', { eyes: 'squint', mouth: 'smirk', brow: -0.4, hold: { R: 'phone' } }, { seq: [{ at: T('porque', 318), anim: 'stand', p: { eyes: 'happy', mouth: 'smile', brow: 0.3, look: [-0.3, 0.6] } }] })],
    props: [sc(0, 7999), sc(1, 6120), sc(2, 9999, [], { gold: true })],
    vfx: [{ type: 'emote', at: T('porque', 318), text: '?', anchor: { actor: 0, name: 'head', off: [0.5, 0.1] }, dur: 1.0 }],
    cam: { from: { pos: [2.4, 1.7, 4.4], look: [0.6, 1.3, -0.7], fov: 44 }, orbit: { deg: -16, around: [0.6, 1, -0.7] } } }),
  // ---------------- regras ----------------
  shot('qualquer', { scene: RUA(), transition: 'whip', whipDir: 'left', captionY: 0.78,
    actors: [ze([-1.3, 0, 0.3], 'walk', { eyes: 'happy', mouth: 'smile' }, { move: [1.3, 0, 0.3], ease: 'linear' }),
      npc('povo2', [-1.2, 0, -1.6], 'stand', { eyes: 'dot', mouth: 'flat' }, { seq: [{ at: T('qualquer', 423), anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', hold: { R: 'phone' }, look: [0.6, 0] } }] }),
      npc('povo4', [1.2, 0, -1.6], 'stand', { eyes: 'dot', mouth: 'flat' }, { seq: [{ at: T('qualquer', 428), anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', hold: { R: 'phone' }, look: [-0.6, 0] } }] }),
      npc('povo1', [0.1, 0, -2.6], 'stand', { eyes: 'dot', mouth: 'flat' }, { seq: [{ at: T('qualquer', 433), anim: 'hold', p: { eyes: 'big', mouth: 'smile', hold: { R: 'phone' } } }] })],
    props: [sc(0, 8000), sc(1, 4300), sc(2, 7200), sc(3, 5100)],
    vfx: [1, 2, 3].map((i, k) => ({ type: 'glint', at: T('qualquer', 425 + k * 5), anchor: { actor: i, name: 'handR' }, size: 0.7 })),
    cam: { from: { pos: [-0.5, 1.7, 6.2], look: [-0.4, 1.2, -0.4], fov: 46 }, to: { pos: [0.5, 1.7, 6.0], look: [0.4, 1.2, -0.4], fov: 46 }, ease: 'linear' } }),
  shot('porta', { scene: RUA(), bgBlur: 1, captionY: 0.78,
    actors: [ze([-0.5, 0, -1.3], 'raise', { eyes: 'happy', mouth: 'smile', turn: 0.4 }), npc('moca', [1.8, 0, -0.6], 'walk', { eyes: 'happy', mouth: 'smile' }, { move: [0.3, 0, -1.4], ease: 'out' })],
    props: [sc(0, 7999), sc(1, 8800)],
    cam: { from: { pos: [0.6, 1.5, 3.6], look: [0, 1.2, -1.4], fov: 44 }, slowPush: true } }),
  shot('like', { scene: RUA(), bgBlur: 2, captionY: 0.8,
    actors: [ze([-0.5, 0, -1.3], 'raise', { eyes: 'happy', mouth: 'smile', turn: 0.4 }, { seq: [{ at: T('like', 514), anim: 'cheer', p: { eyes: 'happy', mouth: 'grin', brow: 0.5, blush: true } }], deform: [{ at: T('like', 514), type: 'bounce' }] }),
      npc('moca', [0.4, 0, -1.6], 'hold', { eyes: 'happy', mouth: 'smile', hold: { R: 'phone' }, turn: -0.5 })],
    props: [sc(0, 7999, [{ at: T('like', 513), to: 8000, frames: 4 }]), sc(1, 8800), fly([0.55, 1.2, -1.3], [-0.5, 2.0, -1.25], T('like', 503), true, 0.32, 1.2)],
    vfx: [{ type: 'sparks', at: T('like', 513), anchor: { actor: 0, name: 'head', off: [0, 0.3] }, color: '#8fe08a' }, { type: 'emote', at: T('like', 514), text: '+1', color: '#8fe08a', anchor: { actor: 0, name: 'head', off: [0.55, 0.45] }, dur: 1.2 }],
    cam: { from: { pos: [-0.1, 1.75, 2.4], look: [-0.3, 1.6, -1.4], fov: 42 }, punch: { at: T('like', 513), scale: 1.15, hold: 0.4, release: 8 } } }),
  shot('furou', { scene: PAD(), captionY: 0.78,
    actors: [npc('cliente', [-0.6, 0, -1.4], 'stand', { eyes: 'dot', mouth: 'flat' }, { seq: [{ at: 1.0, anim: 'hips', p: { eyes: 'squint', mouth: 'frown', anger: true, brow: -0.7 } }] }),
      npc('furao', [2.6, 0, 0.4], 'run', { eyes: 'squint', mouth: 'smirk', brow: -0.4 }, { path: [{ at: 0.7, pos: [-0.3, 0, -0.9], ease: 'out' }], seq: [{ at: 0.75, anim: 'hips', p: { eyes: 'squint', mouth: 'smirk', brow: 0.5, look: [0.5, 0] } }] }),
      npc('povo2', [0.6, 0, 0.2], 'stand', { eyes: 'dot', mouth: 'flat' }, { seq: [{ at: 0.9, anim: 'point', p: { eyes: 'shock', mouth: 'open', anger: true, turn: -0.5 } }] })],
    props: [sc(0, 6120), sc(1, 5400), sc(2, 4300)],
    vfx: [{ type: 'dust', at: 0.7, anchor: { actor: 1, name: 'feet' }, size: 0.8 }, { type: 'emote', at: 0.95, text: '!', anchor: { actor: 2, name: 'head', off: [0.4, 0] } }],
    cam: { from: { pos: [0.8, 1.6, 5.0], look: [0.2, 1.1, -0.6], fov: 44 }, slowPush: true } }),
  shot('dislike', { scene: PAD(), bgBlur: 2, captionY: 0.8, out: 'whip', outDir: 'right',
    actors: [npc('furao', [0, 0, 0], 'hips', { eyes: 'squint', mouth: 'smirk', brow: 0.5 }, { seq: [{ at: T('dislike', 612), anim: 'shiver', p: { eyes: 'shock', mouth: 'scream', sweat: true, worry: true } }, { at: T('dislike', 612) + 1.0, anim: 'facepalm', p: { eyes: 'line', mouth: 'frown' } }], deform: [{ at: T('dislike', 612), type: 'hit' }] })],
    props: [sc(0, 5400, [{ at: T('dislike', 612), to: 3100, frames: 22 }]), ...[[-1.6, 1.0], [1.7, 1.3], [-1.2, 2.6], [1.4, 2.7], [0, 3.0], [-1.9, 1.9], [1.9, 2.0]].map(([x, y], i) => fly([x, y, 0.5], [0, 2.0, 0.1], T('dislike', 600) + i * 0.06, false, 0.3, 1.0, 0.1))],
    vfx: [{ type: 'impact', at: T('dislike', 612), anchor: { actor: 0, name: 'head', off: [0, 0.3] } }, { type: 'emote', at: T('dislike', 614), text: '-2.300', anchor: { actor: 0, name: 'head', off: [0.6, 0.5] }, dur: 1.4 }],
    cam: { from: { pos: [0.2, 1.6, 3.4], look: [0, 1.5, 0], fov: 42 }, impacts: [{ at: T('dislike', 612), amp: 0.05 }], punch: { at: T('dislike', 612), scale: 1.15, hold: 0.5, release: 8 } } }),
  shot('banana', { scene: RUA(), transition: 'whip', whipDir: 'right', captionY: 0.78,
    actors: [npc('banana', [-1.8, 0, 0.2], 'walk', { eyes: 'happy', mouth: 'smile' }, { path: [{ at: T('banana', 678), pos: [-0.1, 0, 0.2] }, { at: T('banana', 678) + 0.35, pos: [0.4, 0.55, 0.2], arc: 0.3, ease: 'out' }, { at: T('banana', 678) + 0.8, pos: [0.9, 0, 0.2], land: true }],
      seq: [{ at: T('banana', 678), anim: 'jump', p: { eyes: 'shock', mouth: 'scream', brow: 0.6 } }, { at: T('banana', 698), anim: 'cheer', p: { eyes: 'big', mouth: 'open' } }, { at: T('banana', 678) + 0.8, anim: 'splat', p: { eyes: 'dizzy', mouth: 'grin' } }] })],
    props: [sc(0, 1200), { type: 'banana', pos: [-0.05, 0, 0.3], move: [0.6, 0, 0.6], u0: 0.38, u1: 0.55 }],
    vfx: [{ type: 'dust', at: T('banana', 678) + 0.8, anchor: [0.9, 0.1, 0.3], size: 1.1 }, { type: 'stars', at: T('banana', 678) + 0.85, anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [-0.6, 1.6, 5.4], look: [-0.4, 1.2, 0], fov: 46 }, to: { pos: [0.6, 1.5, 4.8], look: [0.6, 1.0, 0], fov: 46 }, impacts: [{ at: T('banana', 678) + 0.8, amp: 0.05 }] } }),
  shot('tresmil', { scene: RUA(), bgBlur: 2, captionY: 0.8, out: 'zoomOut',
    actors: [npc('banana', [0, 0, 0.2], 'splat', { eyes: 'dizzy', mouth: 'grin' }, { seq: [{ at: T('tresmil', 756), anim: 'splat', p: { eyes: 'happy', mouth: 'grin', blush: true } }] }),
      npc('povo2', [-1.6, 0, -0.9], 'hold', { eyes: 'happy', mouth: 'open', hold: { R: 'phone' } }), npc('povo3', [1.6, 0, -0.9], 'hold', { eyes: 'happy', mouth: 'open', hold: { R: 'phone' } })],
    props: [sc(0, 1200, [{ at: T('tresmil', 730), to: 4200, frames: 26 }], { off: 0.25 }), ...burst([0, 1.0, 0.2], T('tresmil', 720), true, 9, 5, 1.3, 0.05)],
    vfx: [{ type: 'confetti', at: T('tresmil', 741), anchor: { actor: 0, name: 'head' } }, { type: 'stars', at: 0.1, anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [0.3, 2.6, 4.4], look: [0, 1.4, 0.2], fov: 44 }, slowPush: true, punch: { at: T('tresmil', 741), scale: 1.12, hold: 0.6, release: 10 } } }),
  shot('manda', { scene: 'blueprint', transition: 'zoomOut', captionY: 0.82, paint: pEscada, cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  shot('menos', { scene: RUA({ rest: true }), captionY: 0.78, transition: 'whip', whipDir: 'left',
    actors: [npc('seguranca', [0.9, 0, -1.2], 'cross', { eyes: 'squint', mouth: 'flat', brow: -0.5 }), npc('cliente', [-2.2, 0, 0], 'walk', { eyes: 'happy', mouth: 'smile' }, { move: [-0.6, 0, -0.4], ease: 'out' })],
    props: [sc(0, 9000), sc(1, 870), { type: 'corda', pos: [-0.2, 0, -1.0] }, { type: 'placa', pos: [-1.0, 1.9, -1.3], opts: { lines: ['MÍN.', '1.000'], bg: '#231a38', color: '#ffd23c', w: 0.8 }, swing: 3 }],
    vfx: [{ type: 'glint', at: T('menos', 909), anchor: [-1.0, 1.9, -1.2], size: 1.0 }],
    cam: { from: { pos: [-0.3, 1.5, 5.0], look: [-0.4, 1.3, -0.8], fov: 44 }, slowPush: true } }),
  shot('restaurante', { scene: RUA({ rest: true }), bgBlur: 2, captionY: 0.8,
    actors: [npc('seguranca', [0.6, 0, -1.0], 'cross', { eyes: 'squint', mouth: 'flat', look: [-0.6, 0.9] }, { seq: [{ at: T('restaurante', 946), anim: 'cross', p: { eyes: 'squint', mouth: 'frown', brow: -0.7, look: [-0.5, 0.2] } }, { at: T('restaurante', 970), anim: 'point', p: { eyes: 'line', mouth: 'flat', turn: -0.7 } }] }),
      npc('cliente', [-0.6, 0, -0.4], 'stand', { eyes: 'happy', mouth: 'smile', turn: 0.4 }, { seq: [{ at: T('restaurante', 972), anim: 'shrug', p: { eyes: 'shock', mouth: 'wobble', tears: true } }], deform: [{ at: T('restaurante', 972), type: 'squash' }] })],
    props: [sc(0, 9000), sc(1, 870), { type: 'corda', pos: [0.1, 0, -0.6] }],
    cam: { from: { pos: [0.1, 1.6, 3.6], look: [0, 1.45, -0.7], fov: 42 }, slowPush: true, punch: { at: T('restaurante', 972), scale: 1.15, hold: 0.5, release: 8 }, impacts: [{ at: T('restaurante', 972), amp: 0.03 }] } }),
  shot('abaixo', { scene: PAD({ price: ['CAFÉ R$ 5,00', '< 500 PONTOS:', 'R$ 15,00!'] }), captionY: 0.78, transition: 'whip', whipDir: 'right',
    actors: [npc('atendente', [0.8, 0, -3.3], 'stand', { eyes: 'happy', mouth: 'smile' }, { seq: [{ at: 0.6, anim: 'point', p: { eyes: 'squint', mouth: 'smirk', turn: 0.6, look: [0.6, 0.6] } }] }),
      npc('cafe', [-0.4, 0, -1.4], 'stand', { eyes: 'dot', mouth: 'smile', turn: -0.3 })],
    props: [sc(0, 7000), sc(1, 480)],
    cam: { from: { pos: [-1.6, 1.6, 2.6], look: [0.2, 1.4, -2.2], fov: 44 }, to: { pos: [-1.2, 1.7, 1.8], look: [0.6, 1.6, -2.6], fov: 44 } } }),
  shot('cafe', { scene: PAD({ price: ['CAFÉ R$ 5,00', '< 500 PONTOS:', 'R$ 15,00!'] }), bgBlur: 2, captionY: 0.8,
    actors: [npc('cafe', [0, 0, 0], 'hold', { eyes: 'happy', mouth: 'smile', hold: { R: 'cup' } }, { seq: [{ at: T('cafe', 1087), anim: 'hold', p: { eyes: 'shock', mouth: 'wobble', brow: -0.5, sweat: true, tears: true, hold: { R: 'cup' } } }], deform: [{ at: T('cafe', 1087), type: 'hit' }] })],
    props: [sc(0, 480)],
    vfx: [{ type: 'shock', at: T('cafe', 1087), anchor: { actor: 0, name: 'face' } }],
    cam: { from: { pos: [0.3, 1.4, 3.0], look: [0, 1.25, 0], fov: 42 }, slowPush: true, zoom: [{ at: T('cafe', 1085), to: 1.25, frames: 6 }], impacts: [{ at: T('cafe', 1087), amp: 0.04 }] } }),
  shot('zero', { scene: RUA({ mood: 'gloom' }), captionY: 0.78,
    actors: [npc('zero', [0, 0, 0], 'stand', { eyes: 'dot', mouth: 'flat', look: [0, 1] }, { seq: [{ at: T('zero', 1140), anim: 'shiver', p: { eyes: 'shock', mouth: 'wobble', sweat: true, worry: true, look: [0, 1] } }] })],
    props: [sc(0, 40, [{ at: T('zero', 1136), to: 3, frames: 12 }])],
    cam: { from: { pos: [0.2, 1.7, 3.0], look: [0, 1.6, 0], fov: 42 }, slowPush: true } }),
  shot('bandido', { scene: { type: 'cool' }, transition: 'flash', captionY: 0.8, paint: pFicha,
    actors: [npc('zero', [0, 0, 0], 'hold', { eyes: 'line', mouth: 'frown', brow: -0.4, hold: { R: 'paper' } }, { deform: [{ at: 0.1, type: 'squash' }] })],
    props: [sc(0, 3)],
    cam: { from: { pos: [0, 1.3, 4.0], look: [0, 1.2, 0], fov: 42 }, static: true, impacts: [{ at: 0.12, amp: 0.05 }] } }),
  // ---------------- o paraíso ----------------
  shot('paraiso', { scene: RUA({ mood: 'gold' }), captionY: 0.78, transition: 'whip', whipDir: 'left',
    actors: [ze([0, 0, 0], 'cheer', { eyes: 'happy', mouth: 'grin', brow: 0.4 }), npc('povo1', [-1.4, 0, -0.8], 'wave', { eyes: 'happy', mouth: 'grin' }), npc('povo2', [1.4, 0, -0.8], 'wave', { eyes: 'happy', mouth: 'smile', blush: true }), npc('vizinho', [-0.5, 0, -1.6], 'dance', { eyes: 'happy', mouth: 'open' })],
    props: [sc(0, 8000), sc(1, 7600), sc(2, 8200), sc(3, 9300)],
    vfx: [{ type: 'confetti', at: T('paraiso', 1233), anchor: { actor: 0, name: 'head' } }, { type: 'glint', at: 0.4, anchor: { actor: 0, name: 'head', off: [0, 0.3] } }],
    cam: { from: { pos: [-1.6, 1.8, 4.8], look: [0, 1.2, -0.5], fov: 44 }, orbit: { deg: 26, around: [0, 1, -0.5] } } }),
  shot('buzina', { scene: RUA({ mood: 'gold', road: true }), captionY: 0.8,
    actors: [npc('moca', [-1.3, 0, -5.4], 'walk', { eyes: 'happy', mouth: 'smile' }, { move: [-0.1, 0, -5.4], ease: 'linear', seq: [{ at: 0.6, anim: 'wave', p: { eyes: 'happy', mouth: 'grin', turn: 0.6 } }] })],
    props: [{ type: 'carro', pos: [0.75, 0, -7.6], rotY: 90, opts: { color: 0x3f8ae8 } }, { type: 'placa', pos: [-3.2, 2.2, -2.2], opts: { lines: ['ZONA', 'SEM BUZINA'], bg: '#ffffff', color: '#d6252e', w: 1.0 }, swing: 2 }],
    vfx: [{ type: 'glint', at: 0.4, anchor: [0.75, 1.3, -7.0], size: 1.0 }],
    cam: { from: { pos: [0.2, 1.9, -0.6], look: [0.1, 0.9, -6.6], fov: 46 }, slowPush: true } }),
  shot('vizinho', { scene: RUA({ mood: 'gold', vasos: true }), captionY: 0.78,
    actors: [npc('vizinho', [-3.0, 0, -0.9], 'walk', { eyes: 'big', mouth: 'smile', hold: { L: 'phone' }, look: [-0.4, -0.5] }, { move: [0.8, 0, -0.9], ease: 'linear' })],
    props: [sc(0, 9100), { type: 'regador', attach: { actor: 0, name: 'handR', depth: 0.1 } }],
    vfx: [0, 1, 2].map((i) => ({ type: 'splash', at: 0.4 + i * 0.7, anchor: [-2.4 + i * 1.2, 0.6, -1.5], size: 0.5, color: '#9fd8ff' })),
    cam: { follow: { actor: 0, y: 1.2, truck: 0.9 }, from: { pos: [-2.6, 1.6, 3.4], look: [-3, 1.2, -0.9], fov: 44 } } }),
  shot('likes', { scene: RUA({ mood: 'gold', vasos: true }), bgBlur: 2, captionY: 0.8, out: 'whip', outDir: 'left',
    actors: [npc('vizinho', [0.8, 0, -0.9], 'hold', { eyes: 'big', mouth: 'grin', hold: { R: 'phone' }, look: [0.3, -0.2] }, { seq: [{ at: T('likes', 1391), anim: 'cheer', p: { eyes: 'happy', mouth: 'open', hold: { R: 'phone' } } }] })],
    props: [sc(0, 9100, [{ at: T('likes', 1391), to: 9420, frames: 14 }]), ...burst([0.8, 2.0, -0.9], T('likes', 1391), true, 5, 3, 1.4)],
    cam: { from: { pos: [1.0, 1.6, 2.4], look: [0.8, 1.5, -0.9], fov: 42 }, punch: { at: T('likes', 1391), scale: 1.12, hold: 0.4, release: 8 } } }),
  // ---------------- a terça ----------------
  shot('terca', { scene: { type: 'cozinha' }, transition: 'whip', whipDir: 'left', captionY: 0.78,
    actors: [ze([0, 0, 0], 'hold', { eyes: 'lids', mouth: 'flat', hold: { R: 'cup' } })],
    props: [sc(0, 8000), { type: 'table', pos: [0, 0, 0.55], opts: { w: 1.2 }, front: true }, { type: 'fone', pos: [0.35, 0.85, 0.6] }],
    vfx: [{ type: 'smoke', at: 0.2, anchor: { actor: 0, name: 'handR', off: [0, 0.15] }, size: 0.4, color: '#ffffff' }],
    cam: { from: { pos: [0.4, 1.6, 4.2], look: [0, 1.1, 0], fov: 44 }, slowPush: true } }),
  shot('sete2', { scene: { type: 'cozinha' }, bgBlur: 2, captionY: 0.8,
    actors: [ze([0, 0, 0], 'hold', { eyes: 'closed', mouth: 'smile', blush: true, hold: { R: 'cup' } })],
    props: [sc(0, 8000), { type: 'table', pos: [0, 0, 0.55], opts: { w: 1.2 }, front: true }, { type: 'fone', pos: [0.35, 0.85, 0.6] }],
    cam: { from: { pos: [-0.5, 1.5, 2.6], look: [0, 1.3, 0], fov: 42 }, slowPush: true } }),
  shot('vibra', { scene: { type: 'cozinha' }, captionY: 0.82, bgBlur: [{ at: 0, blur: 4 }, { at: T('vibra', 1556), blur: 4 }, { at: T('vibra', 1556) + 0.3, blur: 0 }],
    actors: [ze([0, 0, 0], 'hold', { eyes: 'closed', mouth: 'smile', hold: { R: 'cup' } }, { seq: [{ at: T('vibra', 1540), anim: 'hold', p: { eyes: 'dot', mouth: 'flat', look: [0.4, -0.8], hold: { R: 'cup' } } }, { at: T('vibra', 1558), anim: 'panic', p: { eyes: 'shock', mouth: 'scream', sweat: true } }], deform: [{ at: T('vibra', 1558), type: 'stretch' }] })],
    props: [{ type: 'table', pos: [0, 0, 0.55], opts: { w: 1.2 }, front: true }, { type: 'fone', pos: [0.35, 0.85, 0.6], opts: { red: false }, swing: 4, swingHz: 9 }, fly([0.35, 0.9, 0.62], [0.35, 1.25, 0.8], T('vibra', 1556), false, 0.25, 0.8, 0)],
    vfx: [{ type: 'shock', at: T('vibra', 1537), anchor: [0.35, 0.9, 0.6], size: 0.5 }, { type: 'impact', at: T('vibra', 1558), anchor: [0.35, 1.2, 0.8], size: 0.6 }],
    cam: { from: { pos: [0.7, 1.4, 2.5], look: [0.3, 1.0, 0.4], fov: 42 }, zoom: [{ at: T('vibra', 1556), to: 0.7, frames: 10 }], impacts: [{ at: T('vibra', 1558), amp: 0.04 }] } }),
  shot('almoco', { scene: { type: 'escritorio' }, transition: 'whip', whipDir: 'right', captionY: 0.78,
    actors: [ze([0, 0, 0], 'hold', { eyes: 'big', mouth: 'flat', hold: { R: 'phone' }, look: [0.3, -0.3], sweat: true })],
    props: [sc(0, 7999, [{ at: 0.5, to: 7300, frames: 30 }]), ...burst([0, 1.5, 0], 0.4, false, 5, 7, 1.0, 0.18)],
    cam: { from: { pos: [0.4, 1.6, 4.0], look: [0, 1.3, 0], fov: 44 }, slowPush: true } }),
  shot('doismil', { scene: { type: 'escritorio' }, bgBlur: 3, captionY: 0.8,
    actors: [ze([0, 0, 0], 'panic', { eyes: 'shock', mouth: 'scream', sweat: true, worry: true, hold: { R: 'phone' } })],
    props: [sc(0, 7300, [{ at: T('doismil', 1654), to: 5100, frames: 28 }]), ...burst([0, 1.0, 0.3], T('doismil', 1648), false, 9, 9, 1.7, 0.06)],
    cam: { from: { pos: [0, 1.5, 3.2], look: [0, 1.4, 0], fov: 42 }, shake: 0.012, impacts: [{ at: T('doismil', 1663), amp: 0.04 }] } }),
  shot('despenca', { scene: { type: 'escritorio' }, bgBlur: 3, captionY: 0.82,
    actors: [ze([0, 0, 0], 'stand', { eyes: 'shock', mouth: 'o', look: [0, 1], sweat: true }, { seq: [{ at: T('despenca', 1724), anim: 'tired', p: { eyes: 'line', mouth: 'frown', brow: -0.5, tears: true } }], deform: [{ at: T('despenca', 1724), type: 'squash', amp: 0.28 }] })],
    props: [sc(0, 5100, [{ at: T('despenca', 1718), to: 420, frames: 22 }])],
    vfx: [{ type: 'impact', at: T('despenca', 1740), anchor: { actor: 0, name: 'head', off: [0, 0.3] }, color: '#ff5a4a' }],
    cam: { keys: [{ at: 0, pos: [0.1, 2.0, 2.0], look: [0, 2.0, 0], fov: 40 }, { at: T('despenca', 1720), pos: [0.1, 2.0, 2.0], look: [0, 1.95, 0], ease: 'linear' }, { at: T('despenca', 1740), pos: [0.2, 1.3, 2.9], look: [0, 1.2, 0], ease: 'out' }], impacts: [{ at: T('despenca', 1740), amp: 0.05 }] } }),
  shot('chefe', { scene: { type: 'escritorio' }, captionY: 0.78,
    actors: [ze([-0.7, 0, 0], 'stand', { eyes: 'big', mouth: 'wobble', sweat: true, worry: true, turn: 0.4 }), bean(CHEFE, [0.8, 0, -0.3], 'hips', { eyes: 'dot', mouth: 'flat', turn: -0.4 }, { seq: [{ at: T('chefe', 1780), anim: 'hips', p: { eyes: 'squint', mouth: 'frown', look: [-0.7, 1], brow: -0.5 } }] })],
    props: [sc(0, 420), sc(1, 8700)],
    vfx: [{ type: 'emote', at: T('chefe', 1795), text: '!', anchor: { actor: 1, name: 'head', off: [0.4, 0] } }],
    cam: { from: { pos: [0.2, 1.5, 4.6], look: [0, 1.3, -0.1], fov: 44 }, orbit: { deg: 12, around: [0, 1.2, 0] } } }),
  shot('empresa', { scene: { type: 'escritorio' }, bgBlur: 2, captionY: 0.8, out: 'whip', outDir: 'right',
    actors: [bean(CHEFE, [0, 0, 0], 'hips', { eyes: 'squint', mouth: 'flat', brow: -0.4 }, { talk: true, seq: [{ at: T('empresa', 1851), anim: 'think', p: { eyes: 'lids', mouth: 'flat' } }, { at: T('empresa', 1879), anim: 'point', p: { eyes: 'squint', mouth: 'frown', turn: 0.6, brow: -0.6 } }], deform: [{ at: T('empresa', 1879), type: 'pop' }] })],
    props: [sc(0, 8700)],
    cam: { from: { pos: [-0.4, 1.5, 3.0], look: [0, 1.35, 0], fov: 42 }, slowPush: true, punch: { at: T('empresa', 1879), scale: 1.15, hold: 0.6, release: 8 } } }),
  shot('caixa', { scene: RUA({ mood: 'gloom' }), transition: 'whip', whipDir: 'right', captionY: 0.78,
    actors: [ze([-1.6, 0, 0.2], 'walk', { eyes: 'line', mouth: 'frown', brow: -0.5, tears: true }, { move: [1.2, 0, 0.2], ease: 'linear' })],
    props: [sc(0, 420), { type: 'caixa', attach: { actor: 0, name: 'chest', off: [0, -0.05], depth: 0.25 } }],
    cam: { follow: { actor: 0, y: 1.1, truck: 0.8 }, from: { pos: [-1.2, 1.5, 4.2], look: [-1.6, 1.1, 0], fov: 44 } } }),
  shot('amigos', { scene: PRACA({ mood: 'gloom' }), captionY: 0.78,
    actors: [ze([-1.2, 0, 0.6], 'wave', { eyes: 'happy', mouth: 'smile', turn: 0.4 }, { seq: [{ at: T('amigos', 2024), anim: 'tired', p: { eyes: 'line', mouth: 'wobble', tears: true } }] }),
      npc('amigo1', [0.6, 0, -0.6], 'stand', { eyes: 'dot', mouth: 'smile' }, { seq: [{ at: 0.4, anim: 'stand', p: { eyes: 'shock', mouth: 'o', look: [-0.6, 1] } }], exit: 'right', exitAt: T('amigos', 2022) }),
      npc('amigo2', [1.6, 0, -0.9], 'stand', { eyes: 'dot', mouth: 'smile' }, { seq: [{ at: 0.45, anim: 'stand', p: { eyes: 'shock', mouth: 'o', look: [-0.8, 1] } }], exit: 'right', exitAt: T('amigos', 2022) + 0.08 })],
    props: [sc(0, 420)],
    vfx: [{ type: 'dust', at: T('amigos', 2024), anchor: [1.2, 0.2, -0.7], size: 1.0 }],
    cam: { from: { pos: [-0.3, 1.6, 5.6], look: [0.1, 1.1, -0.2], fov: 46 }, slowPush: true } }),
  shot('padaria', { scene: PAD({ price: ['PÃO R$ 0,50', 'PARA VOCÊ:', 'R$ 6,00!'], mood: 'warm' }), captionY: 0.8, transition: 'whip', whipDir: 'right',
    actors: [ze([-0.5, 0, -0.9], 'stand', { eyes: 'dot', mouth: 'flat', turn: 0.4 }, { seq: [{ at: T('padaria', 2090), anim: 'stand', p: { eyes: 'shock', mouth: 'scream', sweat: true, brow: 0.6 } }], deform: [{ at: T('padaria', 2090), type: 'stretch' }] }),
      npc('atendente', [0.8, 0, -3.3], 'hips', { eyes: 'squint', mouth: 'smirk', brow: -0.4 }, { seq: [{ at: T('padaria', 2080), anim: 'point', p: { eyes: 'squint', mouth: 'smirk', turn: 0.6, look: [0.6, 0.6] } }] })],
    props: [sc(0, 420), sc(1, 7000)],
    cam: { from: { pos: [-1.4, 2.0, 3.2], look: [0.1, 1.9, -2.2], fov: 44 }, slowPush: true, punch: { at: T('padaria', 2090), scale: 1.12, hold: 0.5, release: 8 } } }),
  shot('praca', { scene: PRACA({ mood: 'gloom' }), captionY: 0.78, transition: 'whip', whipDir: 'left',
    actors: [ze([1.0, 0, 0], 'stand', { eyes: 'lids', mouth: 'frown', turn: -0.4 }), npc('crianca', [-0.7, 0, 0.3], 'stand', { eyes: 'big', mouth: 'flat' }, { seq: [{ at: T('praca', 2197), anim: 'point', p: { eyes: 'shock', mouth: 'open', turn: 0.6 } }] }),
      npc('mae', [-1.4, 0, -0.3], 'hold', { eyes: 'dot', mouth: 'flat', hold: { R: 'phone' } })],
    props: [sc(0, 420), sc(1, 2200), sc(2, 7100)],
    vfx: [{ type: 'emote', at: T('praca', 2199), text: '!', anchor: { actor: 1, name: 'head', off: [0.3, 0.05] } }],
    cam: { from: { pos: [0, 1.4, 4.6], look: [0, 1.0, 0], fov: 44 }, slowPush: true } }),
  shot('mae', { scene: PRACA({ mood: 'gloom' }), captionY: 0.78, out: 'zoomIn',
    actors: [ze([1.0, 0, 0], 'shrug', { eyes: 'big', mouth: 'wobble', tears: true, turn: -0.4 }),
      npc('crianca', [-0.7, 0, 0.3], 'point', { eyes: 'shock', mouth: 'open', turn: 0.6 }, { path: [{ at: T('mae', 2256), pos: [-0.7, 0, 0.3] }, { at: T('mae', 2256) + 1.0, pos: [-3.4, 0, 0.0] }], seq: [{ at: T('mae', 2256), anim: 'run', p: { eyes: 'big', mouth: 'o', turn: -0.6 } }] }),
      npc('mae', [-1.4, 0, -0.3], 'hold', { eyes: 'squint', mouth: 'frown', anger: true, hold: { R: 'phone' } }, { path: [{ at: T('mae', 2252), pos: [-1.0, 0, 0.1] }, { at: T('mae', 2256) + 1.0, pos: [-3.8, 0, -0.2] }], seq: [{ at: T('mae', 2254), anim: 'walk', p: { eyes: 'squint', mouth: 'frown', look: [0.7, 0], turn: -0.7 } }] })],
    props: [sc(0, 420), sc(1, 2200), sc(2, 7100)],
    cam: { from: { pos: [0, 1.5, 5.2], look: [0, 1.1, 0], fov: 46 }, to: { pos: [0.5, 1.5, 4.6], look: [0.5, 1.2, 0], fov: 46 } } }),
  shot('nada', { scene: PRACA({ mood: 'gloom' }), transition: 'zoomIn', bgBlur: 3, captionY: 0.8,
    actors: [ze([0, 0, 0], 'stand', { eyes: 'dot', mouth: 'flat' }, { seq: [{ at: T('nada', 2341), anim: 'spread', p: { eyes: 'big', mouth: 'open', brow: 0.6, worry: true } }], deform: [{ at: T('nada', 2341), type: 'stretch' }] })],
    props: [sc(0, 420)],
    vfx: [{ type: 'emote', at: T('nada', 2369), text: '?', anchor: { actor: 0, name: 'head', off: [0.5, 0.1] }, dur: 1.2 }],
    cam: { from: { pos: [0.2, 1.5, 3.2], look: [0, 1.35, 0], fov: 42 }, slowPush: true, punch: { at: T('nada', 2341), scale: 1.15, hold: 0.7, release: 10 } } }),
  shot('conferiu', { scene: { type: 'cozinha', mood: 'night', clock: '23:40' }, captionY: 0.8, transition: 'whip', whipDir: 'right',
    actors: [ze([0, 0, 0], 'hold', { eyes: 'squint', mouth: 'flat', brow: -0.5, hold: { R: 'magnifier', L: 'paper' }, look: [-0.4, -0.3] })],
    props: [],
    cam: { from: { pos: [0.6, 1.4, 4.0], look: [0, 1.05, 0], fov: 42 }, slowPush: true } }),
  shot('duas', { scene: { type: 'cozinha', mood: 'night', clock: '03:15' }, bgBlur: 2, captionY: 0.8,
    actors: [ze([0, 0, 0], 'think', { eyes: 'squint', mouth: 'wobble', brow: -0.6, sweat: true, hold: { R: 'magnifier' } }, { seq: [{ at: T('duas', 2475), anim: 'hold', p: { eyes: 'big', mouth: 'flat', brow: 0.4, hold: { R: 'magnifier', L: 'paper' }, look: [-0.4, -0.3] } }] })],
    props: [],
    cam: { from: { pos: [-0.7, 1.3, 3.8], look: [0, 1.05, 0], fov: 42 }, zoom: [{ at: T('duas', 2461), to: 1.2, frames: 8 }] } }),
  // ---------------- a virada ----------------
  shot('semana', { scene: { type: 'cozinha', mood: 'night', clock: '+7 DIAS' }, transition: 'whip', whipDir: 'left', captionY: 0.8,
    actors: [bean(ZEB, [0, 0, 0], 'tired', { eyes: 'lids', mouth: 'flat', hold: { R: 'phone' } }, { seq: [{ at: T('semana', 2559) - 0.3, anim: 'hold', p: { eyes: 'big', mouth: 'o', hold: { R: 'phone' }, look: [0.3, -0.2] } }] })],
    props: [sc(0, 420)],
    cam: { from: { pos: [0.5, 1.5, 3.8], look: [0, 1.2, 0], fov: 44 }, slowPush: true } }),
  shot('origem', { scene: { type: 'cozinha', mood: 'night', clock: '+7 DIAS' }, bgBlur: 3, captionY: 0.8, out: 'zoomIn',
    actors: [bean(ZEB, [0, 0, 0], 'hold', { eyes: 'shock', mouth: 'scream', hold: { R: 'phone' }, brow: 0.7, sweat: true }, { deform: [{ at: T('origem', 2577), type: 'stretch' }] })],
    props: [sc(0, 420)],
    vfx: [{ type: 'shock', at: T('origem', 2577), anchor: { actor: 0, name: 'face' } }, { type: 'glint', at: T('origem', 2577), anchor: { actor: 0, name: 'handR' }, size: 1.2 }],
    cam: { from: { pos: [0.2, 1.35, 2.6], look: [0.1, 1.25, 0], fov: 42 }, zoom: [{ at: T('origem', 2577), to: 1.3, frames: 6 }], impacts: [{ at: T('origem', 2577), amp: 0.04 }] } }),
  shot('grupo', { scene: { type: 'rua', mood: 'night' }, transition: 'zoomIn', captionY: 0.8,
    actors: [-2.2, -1.1, 0, 1.1, 2.2].map((x, i) => bean(LOOK[i % 2 ? 'sombra2' : 'sombra'], [x, 0, -Math.abs(x) * 0.35], 'hold', { eyes: 'squint', mouth: 'smirk', hold: { R: 'phone' } })),
    props: [...burst([0, 2.1, 0.6], 0.2, false, 12, 11, 1.5, 0.09)],
    cam: { from: { pos: [0, 1.4, 5.6], look: [0, 1.2, -0.4], fov: 44 }, slowPush: true } }),
  shot('boato', { scene: { type: 'rua', mood: 'night' }, bgBlur: 2, captionY: 0.8,
    actors: [bean(LOOK.sombra, [-0.4, 0, 0], 'think', { eyes: 'squint', mouth: 'smirk', turn: 0.6 }, { talk: true }), bean(LOOK.sombra2, [0.5, 0, -0.2], 'hold', { eyes: 'big', mouth: 'o', turn: -0.5, hold: { R: 'phone' } }, { seq: [{ at: T('boato', 2698), anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', hold: { R: 'phone' }, turn: -0.5 } }] })],
    vfx: [{ type: 'emote', at: T('boato', 2690), text: '?', color: '#ffffff', anchor: { actor: 0, name: 'head', off: [0.5, 0.1] }, dur: 1.2 }],
    cam: { from: { pos: [0.2, 1.5, 4.3], look: [0, 1.2, 0], fov: 42 }, slowPush: true, punch: { at: T('boato', 2698), scale: 1.12, hold: 0.6, release: 8 } } }),
  shot('dizem', { scene: { type: 'card', bg: 0x2a1a4a }, transition: 'zoomIn', captionY: 0.8, paint: pBoato(), cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('mentira', { scene: { type: 'card', bg: 0x2a1a4a }, transition: 'flash', captionY: 0.8, paint: pBoato(0.05), cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true, impacts: [{ at: 0.1, amp: 0.05 }] } }),
  shot('pipoca', { scene: PRACA(), transition: 'whip', whipDir: 'right', captionY: 0.8,
    actors: [ze([-3.4, 0.05, -0.45], 'sit', { eyes: 'happy', mouth: 'smile', blush: true }, { seq: [{ at: T('pipoca', 2889), anim: 'raise', p: { eyes: 'happy', mouth: 'grin' } }] })],
    props: [sc(0, 420), { type: 'pipoca', attach: { actor: 0, name: 'handR', depth: 0.1 } }, { type: 'pombo', pos: [-2.7, 0, 0.3], rotY: -150 }, { type: 'pombo', pos: [-3.9, 0, 0.5], rotY: -30 }, { type: 'pombo', pos: [-3.2, 0, 0.8], rotY: -90, scale: 1.5 }],
    vfx: [{ type: 'sparks', at: T('pipoca', 2892), repeat: 0.5, anchor: { actor: 0, name: 'handR' }, color: '#fff6d8', size: 0.6 }],
    cam: { from: { pos: [-2.6, 1.4, 4.2], look: [-3.3, 0.8, 0], fov: 44 }, slowPush: true } }),
  shot('juvenal', { scene: PRACA(), bgBlur: 3, captionY: 0.82,
    actors: [ze([-3.4, 0.05, -0.45], 'sit', { eyes: 'happy', mouth: 'grin', blush: true, look: [0.3, -0.5] })],
    props: [sc(0, 420), { type: 'pombo', pos: [-3.0, 0, 0.6], rotY: -90, scale: 2.1, deform: [{ at: T('juvenal', 2966), type: 'jelly' }] }],
    vfx: [{ type: 'glint', at: T('juvenal', 2968), anchor: { prop: 1, name: 'head' }, size: 1.0 }],
    cam: { from: { pos: [-2.5, 1.3, 4.6], look: [-3.1, 0.9, 0.2], fov: 42 }, slowPush: true, punch: { at: T('juvenal', 2966), scale: 1.15, hold: 0.6, release: 8 } } }),
  shot('cameras', { scene: PRACA(), transition: 'whip', whipDir: 'left', captionY: 0.8,
    props: [{ type: 'camSeg', pos: [0, 0, -1] }],
    vfx: [{ type: 'glint', at: 0.15, anchor: [0.5, 3.33, -0.6], size: 0.6 }],
    cam: { from: { pos: [1.2, 2.4, 2.4], look: [0.3, 3.2, -1], fov: 44 }, to: { pos: [0.9, 3.0, 1.2], look: [0.45, 3.35, -1], fov: 42 }, ease: 'inOut' } }),
  shot('testemunhas', { scene: PRACA(), captionY: 0.8,
    actors: [npc('test1', [-1.4, 0, -0.6], 'hold', { eyes: 'big', mouth: 'smile', hold: { R: 'paper' } }, { enter: 'pop', enterAt: T('testemunhas', 3058) }),
      npc('test2', [0, 0, -0.9], 'raise', { eyes: 'happy', mouth: 'open' }, { enter: 'pop', enterAt: T('testemunhas', 3066) }),
      npc('test3', [1.4, 0, -0.6], 'point', { eyes: 'big', mouth: 'smile', turn: -0.4 }, { enter: 'pop', enterAt: T('testemunhas', 3074) })],
    props: [{ type: 'pombo', pos: [0, 0, 0.6], rotY: -90, scale: 2.0, enter: 'pop', enterAt: T('testemunhas', 3095), deform: [{ at: T('testemunhas', 3095) + 0.4, type: 'jelly' }] }],
    vfx: [{ type: 'dust', at: T('testemunhas', 3095), anchor: [0, 0.1, 0.7], size: 0.8 }, { type: 'sparks', at: T('testemunhas', 3095), anchor: [0, 0.9, 0.7], color: Y }],
    cam: { from: { pos: [0, 1.6, 6.4], look: [0, 1.1, -0.3], fov: 46 }, slowPush: true } }),
  shot('prova', { scene: PRACA(), bgBlur: 2, captionY: 0.8,
    actors: [ze([0, 0, 0], 'raise', { eyes: 'happy', mouth: 'grin', brow: 0.5, hold: { R: 'paper' } }, { deform: [{ at: T('prova', 3121), type: 'bounce' }] })],
    props: [sc(0, 420)],
    vfx: [{ type: 'sparks', at: T('prova', 3121), anchor: { actor: 0, name: 'handR' }, color: Y }],
    cam: { from: { pos: [0.3, 1.6, 3.8], look: [0, 1.55, 0], fov: 42 }, punch: { at: T('prova', 3121), scale: 1.12, hold: 0.5, release: 8 } } }),
  shot('assiste', { scene: PRACA({ telao: true }), transition: 'whip', whipDir: 'right', captionY: 0.84,
    actors: [-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => npc(['povo1', 'povo2', 'povo3', 'povo4', 'amigo1'][i], [x, 0, -1.4 - (i % 2) * 0.6], 'stand', { eyes: 'dot', mouth: 'flat' }, { rotY: 180 })),
    props: [{ type: 'pombo', pos: [3.2, 0, 0.2], rotY: -120, scale: 1.4 }],
    cam: { from: { pos: [0, 1.6, 5.4], look: [0, 2.6, -5.5], fov: 46 }, slowPush: true } }),
  shot('inocente', { scene: PRACA({ telao: true }), captionY: 0.84,
    actors: [-1.6, 0, 1.6].map((x, i) => npc(['povo1', 'povo3', 'povo2'][i], [x, 0, -1.6], 'stand', { eyes: 'dot', mouth: 'flat', turn: x ? -x * 0.2 : 0 }, { seq: [{ at: T('inocente', 3205) + i * 0.1, anim: 'stand', p: { eyes: 'happy', mouth: 'smile' } }, { at: T('inocente', 3239) + i * 0.08, anim: 'cheer', p: { eyes: 'happy', mouth: 'open' } }] })),
    vfx: [{ type: 'confetti', at: T('inocente', 3239), anchor: [0, 3.2, -4] }],
    cam: { from: { pos: [0, 1.5, 5.6], look: [0, 1.9, -2.5], fov: 46 }, slowPush: true } }),
  shot('felizmente', { scene: PRACA(), captionY: 0.78, transition: 'whip', whipDir: 'left',
    actors: [ze([0, 0, 0], 'cheer', { eyes: 'happy', mouth: 'grin', brow: 0.5 }, { seq: [{ at: T('felizmente', 3344), anim: 'hips', p: { eyes: 'happy', mouth: 'smile', blush: true } }] }),
      npc('povo1', [-1.4, 0, -0.7], 'wave', { eyes: 'happy', mouth: 'smile' }), npc('povo3', [1.4, 0, -0.7], 'cheer', { eyes: 'happy', mouth: 'open' }), npc('povo2', [0.6, 0, -1.6], 'wave', { eyes: 'happy', mouth: 'smile' })],
    props: [sc(0, 420), sc(1, 7600), sc(2, 6900), sc(3, 8100)],
    vfx: [{ type: 'confetti', at: 0.2, anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [-1.4, 1.8, 4.8], look: [0, 1.2, -0.4], fov: 44 }, orbit: { deg: 24, around: [0, 1, -0.4] } } }),
  shot('infelizmente', { scene: PRACA({ mood: 'gloom' }), bgBlur: 3, captionY: 0.8, transition: 'flash',
    actors: [ze([0, 0, 0], 'hips', { eyes: 'happy', mouth: 'smile' }, { seq: [{ at: 0.3, anim: 'stand', p: { eyes: 'line', mouth: 'flat', look: [0, 1], brow: -0.3 } }] })],
    props: [sc(0, 420)],
    vfx: [{ type: 'emote', at: 0.35, text: '?!', anchor: { actor: 0, name: 'head', off: [0.5, 0.1] } }],
    cam: { from: { pos: [0.1, 1.85, 2.3], look: [0, 1.8, 0], fov: 40 }, slowPush: true, punch: { at: 0.3, scale: 1.12, hold: 0.5, release: 8 } } }),
  shot('ninguem', { scene: PRACA({ mood: 'gloom' }), captionY: 0.78,
    actors: [ze([0, 0, 0.3], 'tired', { eyes: 'line', mouth: 'frown' }), npc('povo1', [-1.5, 0, -0.6], 'shrug', { eyes: 'lids', mouth: 'flat' }, { exit: 'left', exitAt: 1.6 }), npc('povo3', [1.5, 0, -0.6], 'shrug', { eyes: 'lids', mouth: 'flat' }, { exit: 'right', exitAt: 1.7 })],
    props: [sc(0, 420), sc(1, 7600), sc(2, 6900)],
    cam: { from: { pos: [0, 1.6, 5.0], look: [0, 1.1, -0.2], fov: 44 }, slowPush: true } }),
  shot('trabalho', { scene: PRACA({ mood: 'gloom' }), captionY: 0.8,
    actors: [npc('pregui', [3.4, 0.05, -0.45], 'sit', { eyes: 'lids', mouth: 'flat', hold: { R: 'phone' }, look: [0.2, -0.4] }, { seq: [{ at: T('trabalho', 3506), anim: 'tired', p: { eyes: 'closed', mouth: 'o', hold: { R: 'phone' } } }] })],
    props: [sc(0, 5200)],
    vfx: [{ type: 'emote', at: T('trabalho', 3508), text: 'Z', color: '#ffffff', anchor: { actor: 0, name: 'head', off: [0.45, 0] }, dur: 1.2 }],
    cam: { from: { pos: [2.8, 1.3, 3.2], look: [3.3, 0.9, -0.3], fov: 42 }, slowPush: true } }),
  shot('cliques', { scene: 'blueprint', transition: 'zoomIn', captionY: 0.8, paint: pCliques(T('cliques', 3558), T('cliques', 3569)), cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  // ---------------- reviravolta ----------------
  shot('entao', { scene: RUA({ mood: 'night' }), captionY: 0.78, transition: 'whip', whipDir: 'right', out: 'whip', outDir: 'up',
    actors: [ze([-1.4, 0, 0.3], 'walk', { eyes: 'squint', mouth: 'flat', brow: -0.6, hold: { R: 'magnifier' } }, { move: [0.6, 0, 0.3], ease: 'inOut', seq: [{ at: T('entao', 3655), anim: 'think', p: { eyes: 'squint', mouth: 'smirk', brow: -0.7, hold: { R: 'magnifier' } } }] })],
    props: [sc(0, 420)],
    vfx: [{ type: 'glint', at: T('entao', 3670), anchor: { actor: 0, name: 'handR' }, size: 1.0 }],
    cam: { follow: { actor: 0, y: 1.2, truck: 0.7 }, from: { pos: [-1.0, 1.5, 4.0], look: [-1.4, 1.2, 0.3], fov: 44 } } }),
  shot('cleide', { scene: { type: 'predio' }, transition: 'whip', whipDir: 'up', captionY: 0.82,
    actors: [bean(CLEIDE, [0, 7.25, -0.2], 'wave', { eyes: 'happy', mouth: 'smile', blush: true })],
    props: [sc(0, 9999, [], { gold: true }), { type: 'parapeito', pos: [0, 6.4, 0.35], front: true }],
    cam: { from: { pos: [0.6, 5.2, 4.4], look: [0, 7.8, -0.2], fov: 44 }, slowPush: true } }),
  shot('andar', { scene: { type: 'predio' }, captionY: 0.84,
    actors: [bean(CLEIDE, [0, 7.25, -0.2], 'stand', { eyes: 'happy', mouth: 'smile' }, { seq: [{ at: 0.8, anim: 'hold', p: { eyes: 'happy', mouth: 'smile', hold: { R: 'cup' } } }] })],
    props: [sc(0, 9999, [], { gold: true }), { type: 'parapeito', pos: [0, 6.4, 0.35], front: true }],
    cam: { keys: [{ at: 0, pos: [0, 1.6, 12], look: [0, 1.6, 0], fov: 46 }, { at: 1.5, pos: [0.3, 7.4, 4.8], look: [0, 7.6, -0.2], fov: 44, ease: 'out' }] } }),
  shot('nove', { scene: { type: 'predio' }, bgBlur: 3, captionY: 0.84,
    actors: [bean(CLEIDEC, [0, 7.25, -0.2], 'hips', { eyes: 'happy', mouth: 'grin', brow: 0.4 }, { deform: [{ at: T('nove', 3794), type: 'pop' }] })],
    props: [sc(0, 0, [{ at: T('nove', 3794), to: 9999, frames: 40 }], { gold: true }), { type: 'parapeito', pos: [0, 6.4, 0.35], front: true }],
    vfx: [{ type: 'sparks', at: T('nove', 3840), anchor: { actor: 0, name: 'head', off: [0, 0.3] }, color: Y }, { type: 'glint', at: T('nove', 3845), anchor: { actor: 0, name: 'head', off: [0.25, 0.35] }, size: 1.2 }],
    cam: { from: { pos: [0.2, 8.3, 3.8], look: [0, 8.2, -0.2], fov: 42 }, slowPush: true } }),
  shot('confiavel', { scene: { type: 'predio' }, captionY: 0.84,
    actors: [bean(CLEIDEC, [0, 7.25, -0.2], 'cheer', { eyes: 'happy', mouth: 'open' }, { seq: [{ at: T('confiavel', 3910), anim: 'hips', p: { eyes: 'happy', mouth: 'smile', blush: true } }] })],
    props: [sc(0, 9999, [], { gold: true }), { type: 'parapeito', pos: [0, 6.4, 0.35], front: true }],
    vfx: [{ type: 'confetti', at: T('confiavel', 3893), anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [-1.6, 6.6, 4.6], look: [0, 7.6, -0.2], fov: 44 }, orbit: { deg: 22, around: [0, 7.6, -0.2] } } }),
  shot('brava', { scene: PAD({ mood: 'sepia', sonhos: 0 }), transition: 'dissolve', captionY: 0.8,
    actors: [ze([-0.4, 0, -1.4], 'hold', { eyes: 'happy', mouth: 'grin', turn: -0.3 }), bean(CLEIDE, [1.3, 0, -0.6], 'stand', { eyes: 'big', mouth: 'o', turn: -0.4 }, { seq: [{ at: T('brava', 3973), anim: 'hips', p: { eyes: 'squint', mouth: 'frown', anger: true, brow: -0.8, turn: -0.5 } }], deform: [{ at: T('brava', 3973), type: 'recoil' }] })],
    props: [sc(0, 8000), sc(1, 9999, [], { gold: true }), { type: 'sonho', attach: { actor: 0, name: 'handR', depth: 0.1 } }],
    vfx: [{ type: 'emote', at: T('brava', 3975), text: '!!', anchor: { actor: 1, name: 'head', off: [0.45, 0.05] } }],
    cam: { from: { pos: [0.5, 1.6, 4.2], look: [0.5, 1.3, -1], fov: 44 }, slowPush: true } }),
  shot('sonho', { scene: PAD({ mood: 'sepia', sonhos: 0 }), bgBlur: [{ at: 0, blur: 0 }, { at: 0.8, blur: 5 }], captionY: 0.8, out: 'whip', outDir: 'left',
    actors: [ze([0, 0, 0], 'raise', { eyes: 'happy', mouth: 'open', blush: true, look: [0.4, 0.4] }), bean(CLEIDE, [1.2, 0, -1.6], 'hold', { eyes: 'squint', mouth: 'frown', anger: true, brow: -0.8, hold: { R: 'phone' } })],
    props: [{ type: 'sonho', attach: { actor: 0, name: 'handR', depth: 0.1 }, opts: { s: 1.3 } }, sc(1, 9999, [], { gold: true })],
    vfx: [{ type: 'glint', at: T('sonho', 4030), anchor: { actor: 0, name: 'handR' }, size: 1.2 }],
    cam: { from: { pos: [0.9, 1.7, 2.9], look: [0.5, 1.5, -0.6], fov: 42 }, slowPush: true } }),
  shot('quando', { scene: PRACA(), transition: 'whip', whipDir: 'left', captionY: 0.8,
    actors: [bean(CLEIDE, [0, 0, -0.6], 'point', { eyes: 'squint', mouth: 'smirk', turn: 0.4, brow: -0.4 }, { talk: true }),
      npc('povo1', [-1.6, 0, 0.4], 'stand', { eyes: 'dot', mouth: 'flat', turn: 0.5 }, { seq: [{ at: T('quando', 4130), anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', hold: { R: 'phone' } } }] }),
      npc('povo2', [1.7, 0, 0.4], 'stand', { eyes: 'dot', mouth: 'flat', turn: -0.5 }, { seq: [{ at: T('quando', 4136), anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', hold: { R: 'phone' } } }] })],
    props: [sc(0, 9999, [], { gold: true }), sc(1, 7600), sc(2, 8100), ...burst([0, 1.8, 0], T('quando', 4140), false, 8, 13, 1.8, 0.06)],
    cam: { from: { pos: [0.3, 1.5, 4.8], look: [0, 1.3, -0.3], fov: 44 }, slowPush: true } }),
  // loop: termina na fila do gancho, mesma câmera e pose
  shot('bastou', { scene: PAD(), captionY: 0.76, bgBlur: [{ at: 0, blur: 3 }, { at: 2.6, blur: 2 }],
    actors: [ze(QZ, 'stand', { eyes: 'lids', mouth: 'flat', brow: -0.1 }), npc('cliente', QF, 'stand', { eyes: 'lids', mouth: 'flat' }), bean(CLEIDE, QC, 'hold', { eyes: 'happy', mouth: 'smile', hold: { R: 'phone' } })],
    props: [sc(0, 8000), sc(1, 6120), sc(2, 9999, [], { gold: true })],
    vfx: [{ type: 'glint', at: T('bastou', 4199), anchor: { actor: 2, name: 'head', off: [0, 0.35] }, size: 1.3 }],
    cam: { keys: [{ at: 0, pos: [1.45, 2.3, 0.9], look: [1.35, 2.1, -1.6], fov: 40 }, { at: T('bastou', 4215), pos: [1.45, 2.3, 0.9], look: [1.35, 2.15, -1.6], ease: 'linear' }, { at: T('bastou', 4250), pos: CAM0.pos, look: CAM0.look, fov: CAM0.fov, ease: 'inOut' }] } }),
];
