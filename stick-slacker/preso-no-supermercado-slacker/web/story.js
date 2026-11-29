// preso-no-supermercado-slacker — stick-slacker, canal Zé Insanidades (comédia). 30 fps, 1080×1920.
// Cenário de supermercado e objetos do episódio ficam em EXTRA (nada vai para o kit).
import * as THREE from './lib/three.module.js';
import { box, cyl, sph, ink, REGISTRY } from './models.js';
import { tex, vgrad, signTex, rnd, reseed } from './tex.js';

export const FPS = 30; export const TOTAL = 2874;
export const WORDS = [{"w": "Dia", "s": 0.1, "e": 0.425}, {"w": "um.", "s": 0.438, "e": 0.688}, {"w": "Você", "s": 1.55, "e": 1.9}, {"w": "ficou", "s": 1.913, "e": 2.2}, {"w": "trancado", "s": 2.212, "e": 2.7}, {"w": "no", "s": 2.712, "e": 2.812}, {"w": "supermercado,", "s": 2.825, "e": 3.638}, {"w": "e", "s": 3.925, "e": 3.987}, {"w": "já", "s": 4.0, "e": 4.213}, {"w": "abriu", "s": 4.225, "e": 4.487}, {"w": "um", "s": 4.5, "e": 4.575}, {"w": "pacote", "s": 4.588, "e": 5.1}, {"w": "de", "s": 5.112, "e": 5.175}, {"w": "biscoito", "s": 5.188, "e": 5.675}, {"w": "recheado", "s": 5.688, "e": 6.237}, {"w": "sem", "s": 6.25, "e": 6.525}, {"w": "pagar.", "s": 6.537, "e": 6.912}, {"w": "A", "s": 7.775, "e": 7.9}, {"w": "porta", "s": 7.912, "e": 8.262}, {"w": "só", "s": 8.275, "e": 8.5}, {"w": "abre", "s": 8.512, "e": 8.787}, {"w": "daqui", "s": 8.8, "e": 9.05}, {"w": "a", "s": 9.062, "e": 9.137}, {"w": "trinta", "s": 9.15, "e": 9.537}, {"w": "dias.", "s": 9.55, "e": 10.013}, {"w": "Tem", "s": 10.875, "e": 11.037}, {"w": "comida", "s": 11.05, "e": 11.4}, {"w": "infinita,", "s": 11.412, "e": 11.938}, {"w": "colchão", "s": 12.15, "e": 12.562}, {"w": "inflável", "s": 12.575, "e": 13.062}, {"w": "na", "s": 13.075, "e": 13.175}, {"w": "seção", "s": 13.188, "e": 13.512}, {"w": "de", "s": 13.525, "e": 13.65}, {"w": "camping", "s": 13.662, "e": 14.075}, {"w": "e", "s": 14.088, "e": 14.125}, {"w": "uns", "s": 14.137, "e": 14.337}, {"w": "trinta", "s": 14.35, "e": 14.675}, {"w": "mil", "s": 14.688, "e": 14.85}, {"w": "produtos.", "s": 14.863, "e": 15.525}, {"w": "Isso", "s": 16.387, "e": 16.712}, {"w": "aqui", "s": 16.725, "e": 16.938}, {"w": "é", "s": 16.95, "e": 17.037}, {"w": "férias.", "s": 17.05, "e": 17.663}, {"w": "Dia", "s": 18.525, "e": 18.85}, {"w": "três.", "s": 18.863, "e": 19.338}, {"w": "Café", "s": 20.2, "e": 20.562}, {"w": "da", "s": 20.575, "e": 20.662}, {"w": "manhã", "s": 20.675, "e": 21.0}, {"w": "com", "s": 21.012, "e": 21.137}, {"w": "lasanha", "s": 21.15, "e": 21.575}, {"w": "congelada,", "s": 21.587, "e": 22.212}, {"w": "sorvete", "s": 22.438, "e": 22.95}, {"w": "de", "s": 22.962, "e": 23.062}, {"w": "flocos", "s": 23.075, "e": 23.438}, {"w": "e", "s": 23.45, "e": 23.55}, {"w": "um", "s": 23.562, "e": 23.688}, {"w": "pote", "s": 23.7, "e": 24.0}, {"w": "inteiro", "s": 24.012, "e": 24.4}, {"w": "de", "s": 24.413, "e": 24.488}, {"w": "azeitona.", "s": 24.5, "e": 25.087}, {"w": "Dia", "s": 25.95, "e": 26.262}, {"w": "cinco.", "s": 26.275, "e": 26.725}, {"w": "Sua", "s": 27.587, "e": 27.887}, {"w": "cama", "s": 27.9, "e": 28.225}, {"w": "agora", "s": 28.238, "e": 28.562}, {"w": "é", "s": 28.575, "e": 28.6}, {"w": "um", "s": 28.613, "e": 28.713}, {"w": "forte", "s": 28.725, "e": 29.163}, {"w": "de", "s": 29.175, "e": 29.275}, {"w": "travesseiros", "s": 29.288, "e": 29.863}, {"w": "no", "s": 29.875, "e": 29.988}, {"w": "corredor", "s": 30.0, "e": 30.438}, {"w": "sete,", "s": 30.45, "e": 30.912}, {"w": "entre", "s": 31.163, "e": 31.388}, {"w": "o", "s": 31.4, "e": 31.438}, {"w": "papel", "s": 31.45, "e": 31.863}, {"w": "higiênico", "s": 31.875, "e": 32.487}, {"w": "e", "s": 32.5, "e": 32.55}, {"w": "as", "s": 32.562, "e": 32.688}, {"w": "fraldas.", "s": 32.7, "e": 33.275}, {"w": "Dia", "s": 34.138, "e": 34.425}, {"w": "nove.", "s": 34.438, "e": 34.888}, {"w": "Ninguém", "s": 35.75, "e": 36.263}, {"w": "leva", "s": 36.275, "e": 36.562}, {"w": "o", "s": 36.575, "e": 36.6}, {"w": "lixo.", "s": 36.612, "e": 37.012}, {"w": "O", "s": 37.875, "e": 37.987}, {"w": "açougue", "s": 38.0, "e": 38.487}, {"w": "desligou", "s": 38.5, "e": 39.013}, {"w": "e", "s": 39.025, "e": 39.05}, {"w": "ganhou", "s": 39.062, "e": 39.35}, {"w": "cheiro", "s": 39.362, "e": 39.712}, {"w": "de", "s": 39.725, "e": 39.812}, {"w": "decisão", "s": 39.825, "e": 40.35}, {"w": "ruim.", "s": 40.362, "e": 40.7}, {"w": "Banho", "s": 41.562, "e": 41.938}, {"w": "virou", "s": 41.95, "e": 42.175}, {"w": "uma", "s": 42.188, "e": 42.325}, {"w": "garrafa", "s": 42.337, "e": 42.812}, {"w": "de", "s": 42.825, "e": 42.95}, {"w": "água", "s": 42.962, "e": 43.25}, {"w": "com", "s": 43.263, "e": 43.45}, {"w": "gás,", "s": 43.462, "e": 43.85}, {"w": "atrás", "s": 44.038, "e": 44.388}, {"w": "da", "s": 44.4, "e": 44.5}, {"w": "padaria.", "s": 44.513, "e": 45.025}, {"w": "Arde", "s": 45.888, "e": 46.2}, {"w": "em", "s": 46.212, "e": 46.262}, {"w": "lugares", "s": 46.275, "e": 46.775}, {"w": "que", "s": 46.788, "e": 46.888}, {"w": "você", "s": 46.9, "e": 47.175}, {"w": "nem", "s": 47.188, "e": 47.425}, {"w": "sabia", "s": 47.438, "e": 47.875}, {"w": "que", "s": 47.888, "e": 48.025}, {"w": "tinha.", "s": 48.038, "e": 48.438}, {"w": "Dia", "s": 49.3, "e": 49.6}, {"w": "doze,", "s": 49.612, "e": 50.05}, {"w": "três", "s": 50.212, "e": 50.487}, {"w": "da", "s": 50.5, "e": 50.587}, {"w": "manhã.", "s": 50.6, "e": 50.938}, {"w": "Algo", "s": 51.8, "e": 52.137}, {"w": "se", "s": 52.15, "e": 52.288}, {"w": "mexe", "s": 52.3, "e": 52.688}, {"w": "no", "s": 52.7, "e": 52.788}, {"w": "corredor", "s": 52.8, "e": 53.337}, {"w": "dos", "s": 53.35, "e": 53.462}, {"w": "enlatados.", "s": 53.475, "e": 54.238}, {"w": "Uma", "s": 55.1, "e": 55.312}, {"w": "luz", "s": 55.325, "e": 55.55}, {"w": "vermelha", "s": 55.562, "e": 56.125}, {"w": "vem", "s": 56.138, "e": 56.3}, {"w": "na", "s": 56.312, "e": 56.425}, {"w": "sua", "s": 56.438, "e": 56.675}, {"w": "direção.", "s": 56.688, "e": 57.263}, {"w": "Era", "s": 58.125, "e": 58.337}, {"w": "o", "s": 58.35, "e": 58.375}, {"w": "robô", "s": 58.388, "e": 58.775}, {"w": "que", "s": 58.788, "e": 58.913}, {"w": "limpa", "s": 58.925, "e": 59.262}, {"w": "o", "s": 59.275, "e": 59.3}, {"w": "chão.", "s": 59.312, "e": 59.688}, {"w": "Agora", "s": 60.55, "e": 60.975}, {"w": "você", "s": 60.987, "e": 61.237}, {"w": "dorme", "s": 61.25, "e": 61.538}, {"w": "de", "s": 61.55, "e": 61.637}, {"w": "capacete,", "s": 61.65, "e": 62.325}, {"w": "atrás", "s": 62.562, "e": 62.925}, {"w": "de", "s": 62.938, "e": 63.0}, {"w": "uma", "s": 63.013, "e": 63.138}, {"w": "barricada", "s": 63.15, "e": 63.712}, {"w": "de", "s": 63.725, "e": 63.825}, {"w": "engradados.", "s": 63.837, "e": 64.588}, {"w": "Dia", "s": 65.45, "e": 65.775}, {"w": "vinte.", "s": 65.787, "e": 66.225}, {"w": "O", "s": 67.088, "e": 67.2}, {"w": "silêncio", "s": 67.213, "e": 67.775}, {"w": "pesa.", "s": 67.787, "e": 68.2}, {"w": "Você", "s": 69.062, "e": 69.388}, {"w": "desenha", "s": 69.4, "e": 69.788}, {"w": "um", "s": 69.8, "e": 69.888}, {"w": "rosto", "s": 69.9, "e": 70.288}, {"w": "num", "s": 70.3, "e": 70.425}, {"w": "abacaxi", "s": 70.438, "e": 70.963}, {"w": "e", "s": 70.975, "e": 71.037}, {"w": "chama", "s": 71.05, "e": 71.412}, {"w": "ele", "s": 71.425, "e": 71.612}, {"w": "de", "s": 71.625, "e": 71.713}, {"w": "Jurandir.", "s": 71.725, "e": 72.262}, {"w": "Jurandir", "s": 73.125, "e": 73.688}, {"w": "escuta", "s": 73.7, "e": 74.125}, {"w": "melhor", "s": 74.138, "e": 74.5}, {"w": "que", "s": 74.513, "e": 74.65}, {"w": "muita", "s": 74.662, "e": 75.1}, {"w": "gente.", "s": 75.112, "e": 75.537}, {"w": "Dia", "s": 76.4, "e": 76.725}, {"w": "vinte", "s": 76.737, "e": 77.025}, {"w": "e", "s": 77.037, "e": 77.075}, {"w": "oito.", "s": 77.088, "e": 77.388}, {"w": "Vocês", "s": 78.25, "e": 78.675}, {"w": "brigam", "s": 78.688, "e": 79.112}, {"w": "pelo", "s": 79.125, "e": 79.375}, {"w": "último", "s": 79.388, "e": 79.775}, {"w": "pudim.", "s": 79.787, "e": 80.175}, {"w": "Jurandir", "s": 81.037, "e": 81.612}, {"w": "não", "s": 81.625, "e": 81.862}, {"w": "pede", "s": 81.875, "e": 82.213}, {"w": "desculpa.", "s": 82.225, "e": 82.762}, {"w": "Dia", "s": 83.625, "e": 83.95}, {"w": "trinta.", "s": 83.963, "e": 84.413}, {"w": "A", "s": 85.275, "e": 85.413}, {"w": "porta", "s": 85.425, "e": 85.787}, {"w": "abre.", "s": 85.8, "e": 86.175}, {"w": "O", "s": 87.037, "e": 87.125}, {"w": "gerente", "s": 87.138, "e": 87.588}, {"w": "vê", "s": 87.6, "e": 87.712}, {"w": "a", "s": 87.725, "e": 87.775}, {"w": "barricada,", "s": 87.787, "e": 88.35}, {"w": "o", "s": 88.638, "e": 88.7}, {"w": "capacete", "s": 88.713, "e": 89.4}, {"w": "e", "s": 89.412, "e": 89.438}, {"w": "um", "s": 89.45, "e": 89.562}, {"w": "abacaxi", "s": 89.575, "e": 90.088}, {"w": "usando", "s": 90.1, "e": 90.45}, {"w": "crachá.", "s": 90.463, "e": 90.925}, {"w": "Ele", "s": 91.787, "e": 92.025}, {"w": "só", "s": 92.037, "e": 92.2}, {"w": "pergunta:", "s": 92.213, "e": 92.75}, {"w": "débito", "s": 93.05, "e": 93.487}, {"w": "ou", "s": 93.5, "e": 93.625}, {"w": "crédito?", "s": 93.638, "e": 94.15}];
export const STYLE = { bloom: 0.2, vignette: 0.16, progress: true };

// ======================= cenário e objetos do episódio =======================
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const put = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
const inked = (geo, c, k = 0.012) => { const m = new THREE.Mesh(geo, c && c.isMaterial ? c : lam(c)); if (k) ink(m, k); return m; };
const INKC = '#231a38';
const PAL = ['#e8402e', '#f2a81e', '#3f8ae8', '#4fb060', '#e85a9a', '#8a5ad8', '#ffd23c', '#ffffff', '#2ab0b0', '#f07a2a'];
const cache = {}; const once = (k, f) => cache[k] || (cache[k] = f());

// prateleira cheia: 4 níveis de caixas, latas e garrafas desenhadas chapadas com contorno
const prodTex = (seed) => once('p' + seed, () => tex(1024, 512, (g, w, h) => { reseed(seed); g.fillStyle = '#4a4f64'; g.fillRect(0, 0, w, h); const L = 4, lh = h / L;
  for (let l = 0; l < L; l++) { const y1 = (l + 1) * lh - 16; let x = 6;
    while (x < w - 30) { const k = rnd(), c = PAL[Math.floor(rnd() * PAL.length)]; g.lineWidth = 4; g.strokeStyle = INKC;
      if (k < 0.45) { const bw = 40 + rnd() * 50, bh = lh * (0.5 + rnd() * 0.32); g.fillStyle = c; g.fillRect(x, y1 - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x + 6, y1 - bh * 0.72, bw - 12, bh * 0.22); g.strokeRect(x, y1 - bh, bw, bh); x += bw + 3; }
      else if (k < 0.8) { const n = 2 + Math.floor(rnd() * 3), cw = 30 + rnd() * 10, ch = lh * (0.36 + rnd() * 0.16); for (let i = 0; i < n; i++) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y1 - ch, cw, ch, 6); g.fill(); g.fillStyle = '#f6f0e0'; g.fillRect(x, y1 - ch * 0.66, cw, ch * 0.28); g.beginPath(); g.roundRect(x, y1 - ch, cw, ch, 6); g.stroke(); x += cw + 2; } x += 5; }
      else { const n = 2 + Math.floor(rnd() * 2), bw = 26, bh = lh * (0.68 + rnd() * 0.14); for (let i = 0; i < n; i++) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y1 - bh * 0.66, bw, bh * 0.66, 7); g.rect(x + 8, y1 - bh, bw - 16, bh * 0.36); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(x + 3, y1 - bh * 0.45, bw - 6, bh * 0.16); x += bw + 3; } x += 5; } }
    g.fillStyle = '#c8ccd8'; g.fillRect(0, y1, w, 16); g.fillStyle = INKC; g.fillRect(0, y1, w, 3); g.fillRect(0, y1 + 13, w, 3);
    for (let x = 24; x < w; x += 118) { g.fillStyle = '#ffd23c'; g.fillRect(x, y1 + 3, 30, 10); } } }));
const tileTex = (a, b, rep) => tex(256, 256, (g, w) => { g.fillStyle = a; g.fillRect(0, 0, w, w); g.fillStyle = b; g.fillRect(0, 0, w / 2, w / 2); g.fillRect(w / 2, w / 2, w / 2, w / 2); g.strokeStyle = 'rgba(40,30,60,0.25)'; g.lineWidth = 4; g.strokeRect(0, 0, w / 2, w / 2); g.strokeRect(w / 2, w / 2, w / 2, w / 2); g.strokeRect(w / 2, 0, w / 2, w / 2); g.strokeRect(0, w / 2, w / 2, w / 2); }, { rep });
function gondola(len, side, seed) { const g = new THREE.Group(); g.add(put(box(0.7, 2.2, len, 0xd8dce6, 0.012), 0, 1.1, 0), put(box(0.72, 0.16, len, 0xd6252e, 0.01), 0, 2.28, 0));
  g.add(put(plane(len - 0.1, 2.0, new THREE.MeshLambertMaterial({ map: prodTex(seed) })), -side * 0.36, 1.12, 0, 0, -side * 90 * D, 0)); return g; }
const MOOD = {
  day: { bg: 0xf4ead8, lamp: 0xffffff, light: { amb: 0xfff8ee, ambI: 1.0, key: 0xffffff, keyI: 0.85, pos: [2, 9, 6], ground: 0xb8a890 } },
  stink: { bg: 0xc8d8a0, lamp: 0xeaffc0, light: { amb: 0xd8f0a8, ambI: 0.95, key: 0xe0f0a0, keyI: 0.7, pos: [2, 9, 6], ground: 0x7a8a50 } },
  emerg: { bg: 0x1a1a34, lamp: 0x4a4a6a, light: { amb: 0x8a88c8, ambI: 0.78, key: 0xffd0a0, keyI: 0.6, pos: [-3, 6, 5], ground: 0x2a2a4a } },
  night: { bg: 0x0c0e22, lamp: 0x34365a, light: { amb: 0x6a78c8, ambI: 0.62, key: 0x9ab0ff, keyI: 0.42, pos: [-3, 7, 4], ground: 0x1a1a3a } },
};
const SIGN = REGISTRY.props.sign;
function mercado(sp = {}) { const g = new THREE.Group(), M = MOOD[sp.mood || 'day'], AX = 2.0;
  g.add(put(plane(9, 80, lam(0xffffff, { map: tileTex('#efe9dc', '#d6cfbe', [9, 80]) })), 0, 0, -30, -90 * D));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.add(put(gondola(4.4, s, 11 + ((i * 2 + (s > 0 ? 1 : 0)) % 6)), s * AX, 0, 3 - i * 5.2));
  for (const s of [-1, 1]) g.add(put(plane(80, 5, lam(0xf2e2c4)), s * 3.6, 2.5, -30, 0, -s * 90 * D, 0));
  g.add(put(plane(9, 5.5, lam(0xf0d8a8)), 0, 2.7, -34), put(plane(9, 80, lam(sp.mood === 'night' ? 0x2a2c44 : 0xeef0f4)), 0, 4.4, -30, 90 * D));
  for (let z = 4; z > -33; z -= 4) g.add(put(box(0.35, 0.06, 2.6, M.lamp, 0, { basic: true }), 0, 4.36, z));
  const b1 = SIGN({ lines: ['OFERTA'], bg: '#ffd23c', color: '#d6252e', post: false, w: 1.1 }); g.add(put(b1, -0.9, 3.5, -9)); const b2 = SIGN({ lines: ['LEVE 3', 'PAGUE 2'], bg: '#d6252e', color: '#ffffff', post: false, w: 1.1 }); g.add(put(b2, 1.0, 3.5, -16));
  g.add(put(SIGN({ lines: ['SAÍDA'], bg: '#1f9a4a', color: '#ffffff', post: false, w: 0.9 }), 0, 3.4, -33.9));
  return { g, bg: M.bg, light: M.light }; }
function entrada(sp = {}) { const g = new THREE.Group(), mood = sp.mood || 'day', M = MOOD[mood], dayOut = mood === 'day', wm = lam(0xe2d6bc);
  g.add(put(plane(14, 14, lam(0xffffff, { map: tileTex('#efe9dc', '#d6cfbe', [14, 14]) })), 0, 0, 3, -90 * D));
  g.add(put(plane(5.6, 7, wm), -4.2, 3.5, -3), put(plane(5.6, 7, wm), 4.2, 3.5, -3), put(plane(2.8, 4.0, wm), 0, 5.0, -3));
  g.add(put(box(0.16, 3.0, 0.24, 0x5a5f74), -1.48, 1.5, -3), put(box(0.16, 3.0, 0.24, 0x5a5f74), 1.48, 1.5, -3), put(box(3.12, 0.16, 0.24, 0x5a5f74), 0, 3.06, -3));
  g.add(put(plane(16, 9, basic(0xffffff, { map: vgrad(dayOut ? [[0, '#6ab4f0'], [0.55, '#cfe8ff'], [1, '#fff0c8']] : [[0, '#0a0c28'], [1, '#2a2c5a']]) })), 0, 3, -7.5), put(plane(16, 6, lam(dayOut ? 0x9a9aaa : 0x2a2a44)), 0, 0.002, -6, -90 * D));
  if (dayOut) for (const [x, h, c] of [[-4.5, 5, 0xd8a878], [-2.2, 3.4, 0x8ab8d8], [3.2, 4.6, 0xe8c070], [5.6, 3.2, 0xb8d890]]) g.add(put(box(2, h, 1, c, 0.02), x, h / 2, -7));
  for (const s of [-1, 1]) { g.add(put(plane(2.2, 1.5, basic(dayOut ? 0xbfe4ff : 0x1a1c3a)), s * 3.3, 1.7, -2.98)); g.add(put(box(2.3, 0.08, 0.1, 0x5a5f74, 0.006), s * 3.3, 0.92, -2.95)); }
  g.add(put(SIGN({ lines: ['SUPER', 'MERCADO'], bg: '#d6252e', color: '#ffffff', post: false, w: 2.2 }), -3.4, 3.4, -2.94), put(SIGN({ lines: ['SAÍDA'], bg: '#1f9a4a', color: '#ffffff', post: false, w: 0.8 }), 0, 3.45, -2.9));
  const cx = new THREE.Group(); cx.add(put(box(1.8, 0.9, 0.7, 0xd6252e), 0, 0.45, 0), put(box(1.8, 0.05, 0.72, 0x231a38, 0.006), 0, 0.92, 0), put(box(0.42, 0.3, 0.36, 0xe8e8f0), 0.5, 1.1, -0.1), put(plane(0.3, 0.16, basic(0x6ae0a0)), 0.5, 1.12, 0.081)); g.add(put(cx, 2.5, 0, -0.9));
  g.add(put(gondola(3, -1, 13), -4.6, 0, 0.5), put(box(4, 0.06, 0.4, M.lamp, 0, { basic: true }), 0, 5.8, 0));
  return { g, bg: M.bg, light: M.light }; }

// ---- objetos ----
const P = {};
P.portaAco = (o = {}) => { const g = new THREE.Group(), t = tex(256, 512, (c, w, h) => { c.fillStyle = '#9aa0b4'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 22) { c.fillStyle = '#7a8098'; c.fillRect(0, y, w, 6); c.fillStyle = '#c8ccd8'; c.fillRect(0, y + 8, w, 3); } });
  g.add(put(plane(2.9, 3.0, lam(0xffffff, { map: t })), 0, 1.5, 0), put(box(2.9, 0.1, 0.08, 0x4a4f64, 0.006), 0, 0.05, 0.02), put(box(0.3, 0.08, 0.08, 0x3a3e50, 0.006), 0, 0.3, 0.05));
  if (o.sign) g.add(put(plane(1.5, 0.94, basic(0xffffff, { map: signTex(o.sign, { bg: '#ffffff', color: '#d6252e' }), transparent: true })), 0, 1.55, 0.03));
  return g; };
P.biscoito = () => { const g = new THREE.Group(); g.add(put(box(0.3, 0.2, 0.07, 0x2a5ad8, 0.008), 0, 0, 0), put(box(0.3, 0.06, 0.072, 0xffd23c, 0.004), 0, -0.02, 0)); for (const x of [-0.07, 0.07]) { const c = cyl(0.06, 0.06, 0.03, 0x5a3420, 16, 0.006); c.rotation.x = 90 * D; c.position.set(x, 0.12, 0); g.add(c); } return g; };
P.carrinho = () => { const g = new THREE.Group(), t = tex(128, 128, (c, w) => { c.fillStyle = '#c8ccd8'; c.fillRect(0, 0, w, w); c.strokeStyle = '#6a6f84'; c.lineWidth = 5; for (let i = 0; i <= w; i += 21) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } });
  g.add(put(box(0.62, 0.45, 0.85, lam(0xffffff, { map: t })), 0, 0.78, 0)); for (const x of [-0.26, 0.26]) for (const z of [-0.36, 0.36]) { g.add(put(box(0.04, 0.55, 0.04, 0x8f96aa, 0.004), x, 0.3, z)); const w = cyl(0.06, 0.06, 0.04, 0x231a38, 12, 0); w.rotation.z = 90 * D; w.position.set(x, 0.06, z); g.add(w); }
  const h = cyl(0.025, 0.025, 0.7, 0xd6252e, 8, 0.006); h.rotation.z = 90 * D; h.position.set(0, 1.08, -0.47); g.add(h); return g; };
P.colchao = () => { const g = new THREE.Group(); g.add(put(box(1.1, 0.25, 2.0, 0x3fa8e8), 0, 0.125, 0)); for (let i = 0; i < 5; i++) g.add(put(box(1.0, 0.02, 0.06, 0x7ac8f4, 0), 0, 0.255, -0.75 + i * 0.32)); g.add(put(box(0.9, 0.14, 0.4, 0x2a90d8, 0.008), 0, 0.32, -0.75)); return g; };
P.barraca = () => { const g = new THREE.Group(), m = inked(new THREE.ConeGeometry(1.1, 1.5, 4), 0x4fb060, 0.014); m.rotation.y = 45 * D; m.position.y = 0.75; g.add(m); const d = plane(0.6, 0.9, basic(0x1a3a24)); d.position.set(0, 0.45, 0.79); d.rotation.x = -0.32; g.add(d); return g; };
P.lasanha = () => { const g = new THREE.Group(); g.add(put(box(0.46, 0.1, 0.32, 0xe0682a), 0, 0.05, 0), put(box(0.42, 0.025, 0.28, 0xeef6ff, 0), 0, 0.11, 0), put(box(0.2, 0.06, 0.322, 0xffd23c, 0), 0, 0.05, 0)); return g; };
P.sorvete = () => { const g = new THREE.Group(); g.add(put(cyl(0.16, 0.13, 0.2, 0xf4f0e6, 18), 0, 0.1, 0), put(cyl(0.17, 0.17, 0.03, 0x6a3a20, 18, 0.006), 0, 0.21, 0), put(cyl(0.162, 0.135, 0.07, 0xe85a9a, 18, 0), 0, 0.1, 0)); reseed(4); for (let i = 0; i < 6; i++) g.add(put(sph(0.025, 0x3a1c0c, 6, 0), (rnd() - 0.5) * 0.2, 0.24, (rnd() - 0.5) * 0.2)); return g; };
P.azeitona = () => { const g = new THREE.Group(); g.add(put(cyl(0.18, 0.18, 0.42, 0xbfe0c8, 20, 0.008, { transparent: true, opacity: 0.5 }), 0, 0.21, 0), put(cyl(0.19, 0.19, 0.07, 0xf2c14e, 20, 0.008), 0, 0.45, 0)); reseed(6); for (let i = 0; i < 16; i++) g.add(put(sph(0.05, 0x5a8a2a, 8, 0.004), (rnd() - 0.5) * 0.24, 0.05 + rnd() * 0.32, (rnd() - 0.5) * 0.24)); return g; };
const PILLOW = [0xf6f0ff, 0xbfe0ff, 0xffc8dc, 0xfff0a0, 0xc8f0c8];
P.travesseiro = (o = {}) => { const m = box(0.62, 0.2, 0.42, o.color ?? 0xf6f0ff, 0.01); const g = new THREE.Group(); m.position.y = 0.1; g.add(m); return g; };
P.forte = () => { const g = new THREE.Group(); let k = 0; const pil = (x, y, z, ry) => g.add(put(box(0.62, 0.19, 0.4, PILLOW[k++ % 5], 0.01), x, 0.095 + y * 0.19, z, 0, ry, 0));
  for (let y = 0; y < 2; y++) for (const x of [-0.62, 0, 0.62]) pil(x + (y % 2) * 0.1, y, 0.6, 0); for (let y = 0; y < 4; y++) for (const z of [-0.2, 0.3]) for (const s of [-1, 1]) pil(s * 0.98, y, z, 90 * D);
  for (let y = 0; y < 5; y++) for (const x of [-0.62, 0, 0.62]) pil(x, y, -0.6, 0); g.add(put(box(2.3, 0.05, 0.8, 0xd6252e, 0.01), 0, 1.0, -0.62, -0.5, 0, 0));
  g.add(put(cyl(0.015, 0.015, 0.8, 0x7a4a24, 6, 0), 0.98, 1.1, 0.3)); const f = plane(0.32, 0.22, basic(0xffd23c, { side: THREE.DoubleSide })); f.position.set(1.15, 1.38, 0.3); g.add(f); return g; };
const packTex = (bg, band, txt) => tex(256, 160, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = band; c.fillRect(0, h * 0.62, w, h * 0.24); c.fillStyle = '#ffffff'; c.font = '900 34px "Archivo Black",sans-serif'; c.textAlign = 'center'; c.fillText(txt, w / 2, h * 0.82); if (txt === 'SOFT') { c.strokeStyle = '#d8d8e8'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(32 + i * 64, h * 0.32, 26, 0, 7); c.stroke(); } } });
const pile = (bg, band, txt, colCount, rows) => () => { const g = new THREE.Group(), m = lam(0xffffff, { map: once('pk' + txt, () => packTex(bg, band, txt)) }); for (let y = 0; y < rows; y++) for (let x = 0; x < colCount; x++) { const b = inked(new THREE.BoxGeometry(0.6, 0.38, 0.45), m, 0.01); b.position.set((x - (colCount - 1) / 2) * 0.62 + (y % 2) * 0.04, 0.19 + y * 0.39, 0); g.add(b); } g.userData.anchors = { top: V(0, rows * 0.39 + 0.05, 0) }; return g; };
P.pilhaPapel = pile('#fafaff', '#e85a9a', 'SOFT', 2, 4);
P.pilhaFralda = pile('#7ac0f0', '#2a5ad8', 'FRALDAS', 2, 4);
P.lixao = () => { const g = new THREE.Group(); reseed(12); for (let i = 0; i < 11; i++) { const s = sph(0.32 + rnd() * 0.12, i % 4 ? 0x2a2a34 : 0x3a4a2a, 12, 0.012); s.scale.set(1, 0.85, 1); s.position.set((rnd() - 0.5) * 1.6, 0.28 + (i > 6 ? 0.5 : 0) + (i > 9 ? 0.4 : 0), (rnd() - 0.5) * 0.7); g.add(s); }
  g.add(put(cyl(0.3, 0.26, 0.7, 0x8f96aa, 16), 0.95, 0.35, 0.2)); const ban = sph(0.12, 0xf2c14e, 8, 0.006); ban.scale.set(1.6, 0.35, 0.6); ban.position.set(-0.4, 1.38, 0.1); g.add(ban); g.userData.anchors = { top: V(0, 1.4, 0) }; return g; };
P.balcao = (o = {}) => { const g = new THREE.Group(); g.add(put(box(2.4, 1.0, 0.8, o.color ?? 0xf2f2f2), 0, 0.5, 0), put(box(2.4, 0.4, 0.06, 0xbfe4ff, 0.006, { transparent: true, opacity: 0.45 }), 0, 1.2, 0.36));
  reseed(o.seed || 3); for (let i = 0; i < 7; i++) { const s = sph(0.12 + rnd() * 0.05, o.food ?? 0xc8323a, 10, 0.006); s.scale.set(o.loaf ? 1.7 : 1.2, 0.7, 0.9); s.position.set(-0.95 + i * 0.32, 1.1, 0.05); g.add(s); }
  g.add(put(SIGN({ lines: [o.label || 'AÇOUGUE'], bg: o.bg || '#d6252e', color: '#ffffff', post: false, w: 1.4 }), 0, 2.4, -0.1)); g.userData.anchors = { top: V(0, 1.3, 0) }; return g; };
P.garrafa = () => { const g = new THREE.Group(); g.add(put(cyl(0.1, 0.1, 0.42, 0x8fd0ff, 16, 0.008, { transparent: true, opacity: 0.8 }), 0, 0, 0), put(cyl(0.05, 0.09, 0.1, 0x8fd0ff, 12, 0.006, { transparent: true, opacity: 0.8 }), 0, 0.26, 0), put(cyl(0.05, 0.05, 0.05, 0xd6252e, 10, 0.004), 0, 0.33, 0), put(cyl(0.102, 0.102, 0.12, 0x2a5ad8, 16, 0), 0, 0, 0)); g.userData.anchors = { top: V(0, 0.36, 0) }; return g; };
P.piramideLatas = () => { const g = new THREE.Group(); for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) { const c = cyl(0.12, 0.12, 0.26, r % 2 ? 0x3f8ae8 : 0xd6252e, 14, 0.008); c.position.set((i - (3 - r) / 2) * 0.26, 0.13 + r * 0.26, 0); g.add(c); g.add(put(cyl(0.122, 0.122, 0.09, 0xf6f0e0, 14, 0), c.position.x, c.position.y, 0)); } return g; };
P.lata = () => { const g = new THREE.Group(); g.add(put(cyl(0.12, 0.12, 0.26, 0xd6252e, 14, 0.008), 0, 0.13, 0), put(cyl(0.122, 0.122, 0.09, 0xf6f0e0, 14, 0), 0, 0.13, 0)); return g; };
P.robo = (o = {}) => { const g = new THREE.Group(); g.add(put(cyl(0.32, 0.34, 0.12, 0x3a3e50, 24), 0, 0.07, 0), put(cyl(0.27, 0.27, 0.02, 0x5a5f74, 24, 0), 0, 0.14, 0), put(cyl(0.345, 0.345, 0.04, 0x231a38, 24, 0), 0, 0.05, 0));
  const led = put(sph(0.045, 0xff2a2a, 10, 0, { basic: true }), 0, 0.15, 0.24); g.add(led); const L = new THREE.PointLight(0xff2a2a, o.light ?? 4, 6, 1.6); L.position.set(0, 0.4, 0.4); g.add(L);
  g.userData.anchors = { led: V(0, 0.16, 0.25) }; g.userData.update = (t) => { if (g.userData.i0 === undefined) g.userData.i0 = L.intensity; const k = 0.55 + 0.45 * Math.abs(Math.sin(t * 3.2)); L.intensity = g.userData.i0 * k; led.scale.setScalar(0.8 + 0.4 * k); }; return g; };
const crateM = (c) => once('cr' + c, () => lam(0xffffff, { map: tex(128, 96, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,10,40,0.45)'; for (let x = 0; x < 4; x++) for (let y = 0; y < 2; y++) { g.beginPath(); g.roundRect(10 + x * 29, 14 + y * 38, 20, 28, 6); g.fill(); } }) }));
const CRATES = ['#e8402e', '#f2a81e', '#3f8ae8', '#4fb060'];
P.engradado = (o = {}) => { const g = new THREE.Group(), b = inked(new THREE.BoxGeometry(0.62, 0.32, 0.42), crateM(o.color || '#f2a81e'), 0.01); b.position.y = 0.16; g.add(b); g.userData.anchors = { top: V(0, 0.33, 0) }; return g; };
P.barricada = () => { const g = new THREE.Group(); reseed(21); for (let y = 0; y < 3; y++) for (let x = 0; x < 4 - (y > 1 ? 1 : 0); x++) { const b = inked(new THREE.BoxGeometry(0.62, 0.32, 0.42), crateM(CRATES[(x + y * 3) % 4]), 0.01); b.position.set((x - 1.5) * 0.64 + (y % 2) * 0.2, 0.16 + y * 0.32, (rnd() - 0.5) * 0.08); b.rotation.y = (rnd() - 0.5) * 0.2; g.add(b); } return g; };
const pineTex = once.bind(null, 'pine', () => tex(256, 256, (c, w) => { c.fillStyle = '#e8a830'; c.fillRect(0, 0, w, w); c.strokeStyle = '#a8681a'; c.lineWidth = 6; for (let i = -w; i < w * 2; i += 36) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + w, w); c.moveTo(i, w); c.lineTo(i + w, 0); c.stroke(); } }, { rep: [2, 1] }));
const faceTex = (o) => tex(256, 200, (c) => { c.clearRect(0, 0, 256, 200); c.fillStyle = '#ffffff'; c.strokeStyle = INKC; c.lineWidth = 7; for (const x of [80, 176]) { c.beginPath(); c.ellipse(x, 80, 30, 36, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = INKC; c.beginPath(); c.arc(x + 4, 86, 13, 0, 7); c.fill(); c.fillStyle = '#ffffff'; }
  c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); if (o.mad) { c.moveTo(70, 160); c.lineTo(186, 160); c.moveTo(46, 34); c.lineTo(110, 54); c.moveTo(210, 34); c.lineTo(146, 54); } else c.arc(128, 120, 50, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); });
P.abacaxi = (o = {}) => { const g = new THREE.Group(), s = o.s || 1, b = inked(new THREE.SphereGeometry(0.17 * s, 18, 12), lam(0xffffff, { map: pineTex() }), 0.012); b.scale.y = 1.35; b.position.y = 0.23 * s; g.add(b);
  for (let i = 0; i < 7; i++) { const l = inked(new THREE.ConeGeometry(0.045 * s, (0.26 + (i % 2) * 0.1) * s, 5), 0x3f9a4a, 0.008); l.position.set(0, 0.5 * s, 0); l.rotation.set(Math.cos(i) * 0.5, 0, Math.sin(i * 1.7) * 0.6); l.translateY(0.1 * s); g.add(l); }
  if (o.face) g.add(put(plane(0.24 * s, 0.19 * s, basic(0xffffff, { map: faceTex(o), transparent: true })), 0, 0.27 * s, 0.17 * s));
  if (o.caramelo) g.add(put(plane(0.12 * s, 0.06 * s, basic(0x8a4a1a)), 0.05 * s, 0.13 * s, 0.168 * s));
  if (o.cracha) { g.add(put(plane(0.2 * s, 0.13 * s, basic(0xffffff, { map: signTex(['JURANDIR'], { bg: '#ffffff', color: '#2a5ad8' }), transparent: true })), 0, 0.12 * s, 0.185 * s, 0.2)); for (const x of [-1, 1]) g.add(put(box(0.012, 0.16 * s, 0.01, 0x2a5ad8, 0), x * 0.07 * s, 0.24 * s, 0.17 * s, 0, 0, -x * 0.35)); }
  g.userData.anchors = { top: V(0, 0.62 * s, 0), face: V(0, 0.27 * s, 0.17 * s) }; return g; };
P.pudim = () => { const g = new THREE.Group(); g.add(put(cyl(0.3, 0.24, 0.03, 0xffffff, 24, 0.006), 0, 0.015, 0), put(cyl(0.14, 0.19, 0.17, 0xf2c84a, 24), 0, 0.115, 0), put(cyl(0.142, 0.142, 0.03, 0x8a4a1a, 24, 0.004), 0, 0.2, 0)); for (let i = 0; i < 5; i++) { const a = i * 1.26; g.add(put(box(0.03, 0.08, 0.02, 0x8a4a1a, 0), Math.cos(a) * 0.155, 0.16, Math.sin(a) * 0.155)); } g.userData.anchors = { top: V(0, 0.22, 0) }; return g; };
P.maquininha = () => { const g = new THREE.Group(); g.add(put(box(0.16, 0.26, 0.06, 0x231a38, 0.006), 0, 0, 0), put(plane(0.12, 0.08, basic(0x6ae0a0)), 0, 0.06, 0.031)); for (let i = 0; i < 9; i++) g.add(put(plane(0.025, 0.018, basic(0xc8ccd8)), -0.04 + (i % 3) * 0.04, -0.03 - Math.floor(i / 3) * 0.03, 0.031)); return g; };
P.sacola = () => { const g = new THREE.Group(), s = sph(0.2, 0xffffff, 12, 0.01); s.scale.set(1, 0.8, 0.9); s.position.y = 0.16; g.add(s); for (const x of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 4, 10, Math.PI), lam(0xffffff)); h.position.set(x * 0.08, 0.32, 0); g.add(h); } return g; };
P.placa = (o) => SIGN({ post: false, ...o });
export const EXTRA = { props: P, scenes: { mercado, entrada } };

// ======================= cortes e direção =======================
const CUT = { gancho: 0, trancado: 44, biscoito: 115, sempagar: 185, porta: 231, trinta: 270, comida: 324, colchao: 362, produtos: 421, ferias: 490,
  dia3: 554, cafe: 604, sorvete: 671, azeitona: 705, dia5: 776, forte: 826, travesseiros: 871, papel: 933, dia9: 1022, lixo: 1070, acougue: 1134, decisao: 1179,
  banho: 1245, padaria: 1319, arde: 1375, lugares: 1414, dia12: 1477, tres: 1504, algo: 1552, enlatados: 1598, luz: 1651, direcao: 1690, robo: 1742, limpa: 1775,
  capacete: 1814, barricada: 1874, dia20: 1962, silencio: 2011, abacaxi: 2070, jurandir: 2127, escuta: 2192, gente: 2233, dia28: 2290, brigam: 2346, pudim: 2380,
  desculpa: 2429, dia30: 2507, abre: 2556, gerente: 2609, cracha: 2657, pergunta: 2752, debito: 2790 };
const K = Object.keys(CUT), A = (k) => CUT[k], B = (k) => (K.indexOf(k) + 1 < K.length ? CUT[K[K.indexOf(k) + 1]] - 1 : TOTAL - 1);
const T = (k, f) => +((f - CUT[k]) / 30).toFixed(2);   // segundos dentro do plano para o quadro f (palavra)
const Y = '#ffd23c', GREEN = '#8ac04a';
const ZE = { tie: true, hair: 'tuft' }, ZEH = { ...ZE, hat: 'helmet' }, ZEB = { ...ZE, hat: 'helmet', beard: true }, ZEG = { ...ZE, skin: '#d4e8a8' };
const GER = { outfit: 'green', tie: true, hair: 'short', hairColor: '#3a2a20', hat: 'cap', hatColor: '#1f8a4a' };
const ze = (pos, anim, p, extra = {}) => ({ type: 'bean', opts: ZE, pos, anim, p, ...extra });
const MER = (mood = 'day') => ({ type: 'mercado', mood }), ENT = (mood = 'day') => ({ type: 'entrada', mood });
const shot = (id, o) => ({ id, a: A(id), b: B(id), ...o });
const dayStamp = (id, n, f, bg = '#d6252e') => ({ a: f, b: B(id), text: 'DIA ' + n, y: 0.25, size: 150, rot: -7, bg });
const fly = (x, y, z, ph = 0) => ({ type: 'mosquito', pos: [x, y, z], scale: 3, path: [{ at: 0.7, pos: [x + 0.4, y + 0.2, z + 0.1] }, { at: 1.4, pos: [x - 0.2, y - 0.1, z - 0.1] }, { at: 2.2, pos: [x + 0.3, y + 0.1, z] }], smooth: true, bob: 0.06 + ph * 0.02 });

// calendário de 30 dias (plano "trinta")
const pCalendario = (g, api) => { const { W, H, t } = api, cols = 6, sz = 122, gap = 16, x0 = (W - (cols * sz + (cols - 1) * gap)) / 2, y0 = H * 0.33;
  for (let i = 0; i < 30; i++) { const df = t * 30 - 4 - i * 0.7; if (df < 0) continue; const s = api.popScale(df, 0.6, 7), x = x0 + (i % cols) * (sz + gap) + sz / 2, y = y0 + Math.floor(i / cols) * (sz + gap) + sz / 2;
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#ffffff'; g.strokeStyle = api.INK; g.lineWidth = 7; g.beginPath(); g.roundRect(-sz / 2, -sz / 2, sz, sz, 14); g.fill(); g.stroke(); g.fillStyle = '#d6252e'; g.fillRect(-sz / 2 + 4, -sz / 2 + 4, sz - 8, 24);
    g.fillStyle = api.INK; g.font = `44px ${api.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 0, 14);
    if (i === 0 && t > 0.6) { g.strokeStyle = '#d6252e'; g.lineWidth = 12; g.lineCap = 'round'; const k = api.clamp((t - 0.6) / 0.2); g.beginPath(); g.moveTo(-40, -30); g.lineTo(-40 + 80 * k, -30 + 80 * k); g.stroke(); if (k >= 1) { g.beginPath(); g.moveTo(40, -30); g.lineTo(40 - 80 * api.clamp((t - 0.8) / 0.2), -30 + 80 * api.clamp((t - 0.8) / 0.2)); g.stroke(); } }
    g.restore(); } };

export const HUD = { captions: true,
  caption: { size: 78, emph: /^(trancado|biscoito|pagar\.?|trinta|férias\.?|lasanha|congelada,?|azeitona\.?|forte|fraldas\.?|lixo\.?|açougue|ruim\.?|gás,?|arde|vermelha|robô|capacete,?|engradados\.?|Jurandir\.?|pudim\.?|desculpa\.?|abre\.?|crachá\.?|débito|crédito\??)$/i },
  titles: [
    { a: 2, b: B('trancado'), text: 'PRESO 30 DIAS', sub: 'NO SUPERMERCADO', y: 0.075, size: 100, subSize: 66 },
    { a: 2793, b: TOTAL - 1, text: 'DÉBITO', sub: 'OU CRÉDITO?', y: 0.08, size: 120, subSize: 80 },
  ],
  stamps: [
    { a: 5, b: B('gancho'), text: 'DIA 1', y: 0.25, size: 130, rot: -7 },
    { a: 512, b: B('ferias'), text: 'FÉRIAS!', y: 0.12, size: 140, bg: '#1f8a4a', rot: -6 },
    dayStamp('dia3', 3, 556), dayStamp('dia5', 5, 778), dayStamp('dia9', 9, 1024, '#5a7a1a'), dayStamp('dia12', 12, 1479, '#3a3a8a'),
    { a: 1506, b: B('tres'), text: '03:00', y: 0.25, size: 180, rot: 0, bg: '#120a14', color: '#ff3a3a' },
    dayStamp('dia20', 20, 1964, '#6a5aa8'), dayStamp('dia28', 28, 2292), dayStamp('dia30', 30, 2509, '#1f8a4a'),
  ],
  numbers: [
    { a: 274, b: B('trinta'), from: 0, to: 30, frames: 26, curve: 'out', label: 'DIAS', y: 0.17, size: 220 },
    { a: 430, b: B('produtos'), from: 0, to: 30000, frames: 36, curve: 'out', label: 'PRODUTOS', y: 0.2, size: 170 },
    { a: 648, b: B('cafe'), from: 0, to: -18, frames: 16, curve: 'out', suffix: '°C', label: 'LASANHA', y: 0.2, size: 170, endColor: '#8fd0ff' },
    { a: 2384, b: B('pudim'), from: 30000, to: 1, frames: 24, curve: 'in', label: 'NO ESTOQUE', y: 0.2, size: 170, endColor: '#ff5a4a' },
  ],
  labels: [
    { a: 944, b: B('papel'), x: 0.24, y: 0.2, lines: ['PAPEL', 'HIGIÊNICO'], size: 52, target: { prop: 1, name: 'top' } },
    { a: 981, b: B('papel'), x: 0.78, y: 0.2, lines: ['FRALDAS'], size: 52, target: { prop: 2, name: 'top' } },
    { a: 2152, b: B('jurandir'), x: 0.5, y: 0.2, lines: ['JURANDIR'], size: 70, color: Y, target: { prop: 1, name: 'top' } },
    { a: 2716, b: B('cracha'), x: 0.68, y: 0.2, lines: ['FUNCIONÁRIO', 'DO MÊS'], size: 52, color: Y, target: { prop: 1, name: 'face' } },
  ],
  boxes: [
    { a: 1660, b: B('luz'), x: 0.5, y: 0.1, lines: [{ t: 'CORREDOR DOS', s: 34 }, { t: 'ENLATADOS', s: 56, c: '#ff5a4a' }] },
  ],
};

const robo = (pos, extra = {}) => ({ type: 'robo', pos, opts: { light: 4 }, ...extra });
export const SHOTS = [
  // ---- dia 1 ----
  shot('gancho', { scene: ENT('emerg'), bgBlur: 3, captionY: 0.74,
    actors: [ze([0, 0, 0], 'hold', { eyes: 'happy', mouth: 'grin', brow: 0.3, look: [0.2, 0.1], blush: true }, { seq: [{ at: 0.42, anim: 'hold', p: { eyes: 'shock', mouth: 'o', brow: 0.6, look: [0, 0], sweat: true } }], deform: [{ at: 0.42, type: 'stretch' }] })],
    props: [{ type: 'biscoito', attach: { actor: 0, name: 'handR', depth: 0.1 } }, { type: 'portaAco', pos: [0, 0, -3.06], opts: { sign: ['FECHADO'] } }],
    vfx: [{ type: 'emote', at: 0.45, text: '?', anchor: { actor: 0, name: 'head', off: [0.45, -0.05] }, dur: 1.0 }, { type: 'dust', at: 0.05, repeat: 0.3, anchor: { actor: 0, name: 'mouth' }, size: 0.35, color: '#c8904a' }],
    cam: { from: { pos: [0.35, 1.4, 3.6], look: [0, 1.15, 0], fov: 42 }, slowPush: true, punch: { at: 0.43, scale: 1.2, hold: 0.5, release: 8 } } }),
  shot('trancado', { scene: ENT('emerg'),
    actors: [ze([0, 0, -2.2], 'panic', { eyes: 'shock', mouth: 'scream', brow: -0.5, sweat: true, worry: true }, { seq: [{ at: 1.5, anim: 'facepalm', p: { eyes: 'lids', mouth: 'frown', brow: -0.3 } }] })],
    props: [{ type: 'portaAco', pos: [0, 0, -3.06], opts: { sign: ['FECHADO'] } }],
    vfx: [{ type: 'shock', at: 0.05, anchor: { actor: 0, name: 'face' } }],
    cam: { from: { pos: [0.3, 1.3, 0.7], look: [0, 1.2, -2.2], fov: 44 }, to: { pos: [1.6, 2.3, 4.8], look: [0, 1.6, -2.4], fov: 46 }, ease: 'inOut' } }),
  shot('biscoito', { scene: ENT('emerg'), bgBlur: 2,
    actors: [ze([1.1, 0, 0.3], 'sit', { eyes: 'squint', mouth: 'smirk', brow: 0.5, look: [-0.5, 0] }, { seq: [{ at: T('biscoito', 154), anim: 'raise', p: { eyes: 'happy', mouth: 'grin', brow: 0.4 } }] })],
    props: [{ type: 'biscoito', attach: { actor: 0, name: 'handR', depth: 0.1 } }],
    vfx: [{ type: 'glint', at: T('biscoito', 156), anchor: { prop: 0 }, size: 1.1 }, { type: 'dust', at: T('biscoito', 175), repeat: 0.3, anchor: { actor: 0, name: 'mouth' }, size: 0.35, color: '#c8904a' }],
    cam: { from: { pos: [0.1, 1.0, 3.5], look: [1.1, 0.7, 0.3], fov: 42 }, slowPush: true } }),
  shot('sempagar', { scene: ENT('emerg'), bgBlur: 3, captionY: 0.76,
    actors: [ze([1.1, 0, 0.3], 'sit', { eyes: 'happy', mouth: 'grin', brow: 0.3 }, { seq: [{ at: 0.08, anim: 'hold', p: { eyes: 'shock', mouth: 'flat', brow: -0.4, look: [0.8, 0.4], sweat: true } }, { at: 0.9, anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', brow: 0.6, look: [-0.8, 0.1], sweat: true } }], deform: [{ at: 0.08, type: 'stretch' }] })],
    props: [{ type: 'biscoito', attach: { actor: 0, name: 'handR', depth: 0.1 } }, { type: 'placa', pos: [2.0, 1.5, -0.6], swing: 6, opts: { lines: ['R$ 7,99'], bg: '#ffd23c', w: 0.6 } }],
    vfx: [{ type: 'emote', at: 0.1, text: '!', anchor: { actor: 0, name: 'head', off: [0.4, 0] }, dur: 0.8 }],
    cam: { from: { pos: [1.7, 1.1, 2.9], look: [1.15, 0.95, 0.3], fov: 40 }, punch: { at: 0.08, scale: 1.15, hold: 0.6, release: 10 } } }),
  shot('porta', { scene: ENT('emerg'), out: 'zoomIn',
    actors: [ze([-0.9, 0, -1.7], 'think', { eyes: 'lids', mouth: 'flat', turn: 0.6, look: [0.7, 0.6] }, { seq: [{ at: T('porta', 255), anim: 'facepalm', p: { eyes: 'line', mouth: 'frown' } }] })],
    props: [{ type: 'portaAco', pos: [0, 0, -3.06], opts: { sign: ['FÉRIAS COLETIVAS', 'VOLTAMOS EM 30 DIAS'] } }],
    cam: { from: { pos: [0.6, 0.5, 2.4], look: [0.2, 1.6, -3], fov: 46 }, to: { pos: [0.3, 0.9, 0.9], look: [0.1, 1.7, -3], fov: 44 }, ease: 'out' } }),
  shot('trinta', { scene: { type: 'card', bg: 0x1f2a6a }, transition: 'zoomIn', captionY: 0.82, paint: pCalendario, cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('comida', { scene: MER('day'),
    actors: [ze([0, 0, -5], 'run', { eyes: 'happy', mouth: 'grin', brow: 0.6 }, { move: [0, 0, -1.6], ease: 'linear' })],
    props: [{ type: 'carrinho', pos: [0, 0, -4.2], move: [0, 0, -0.8], ease: 'linear', front: true }],
    vfx: [{ type: 'glint', at: 0.5, anchor: [1.5, 1.6, -3], size: 1.2 }, { type: 'glint', at: 0.9, anchor: [-1.5, 1.2, -2], size: 1.0 }],
    cam: { from: { pos: [0.7, 1.5, 0.7], look: [0, 0.9, -5], fov: 46 }, to: { pos: [0.7, 1.5, 2.7], look: [0, 0.9, -1.6], fov: 46 }, ease: 'linear' } }),
  shot('colchao', { scene: MER('day'), out: 'whip', outDir: 'left',
    actors: [ze([-1.3, 0, 0.3], 'jump', { eyes: 'happy', mouth: 'open', brow: 0.6 }, { path: [{ at: 0.45, pos: [0.2, 0.25, 0.2], arc: 0.9 }], seq: [{ at: 0.47, anim: 'cheer', p: { eyes: 'happy', mouth: 'grin' } }, { at: T('colchao', 405), anim: 'point', p: { eyes: 'big', mouth: 'smile', turn: -0.5, look: [-0.6, 0.3] } }] })],
    props: [{ type: 'colchao', pos: [0.2, 0, 0], deform: [{ at: 0.45, type: 'squash', amp: 0.3 }] }, { type: 'barraca', pos: [-1.2, 0, -2.0] }, { type: 'placa', pos: [-0.6, 2.9, -2.4], opts: { lines: ['CAMPING'], bg: '#4fb060', color: '#ffffff', w: 1.1 }, swing: 3 }],
    vfx: [{ type: 'dust', at: 0.45, anchor: [0.2, 0.25, 0.2], size: 1.0 }],
    cam: { from: { pos: [0.3, 1.4, 4.4], look: [-0.2, 0.9, 0], fov: 44 }, slowPush: true, impacts: [{ at: 0.46, amp: 0.03 }] } }),
  shot('produtos', { scene: MER('day'), transition: 'whip', whipDir: 'left',
    actors: [ze([0, 0, -3], 'cheer', { eyes: 'happy', mouth: 'open' })],
    cam: { from: { pos: [2.0, 6.2, 5.5], look: [0, 0.4, -10], fov: 46 }, orbit: { deg: -24, around: [0, 0, -8] } } }),
  shot('ferias', { scene: MER('day'), out: 'whip', outDir: 'right',
    actors: [{ type: 'bean', opts: { ...ZE, hold: { R: 'cup' } }, pos: [0, 0.25, 0.2], anim: 'sit', p: { eyes: 'happy', mouth: 'smile', brow: 0.3 }, seq: [{ at: T('ferias', 509), anim: 'cheer', p: { eyes: 'happy', mouth: 'open' } }], deform: [{ at: T('ferias', 510), type: 'bounce' }] }],
    props: [{ type: 'colchao', pos: [0, 0, 0] }],
    vfx: [{ type: 'confetti', at: T('ferias', 511), anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [0.5, 1.35, 4.0], look: [0, 1.0, 0], fov: 42 }, slowPush: true, punch: { at: T('ferias', 510), scale: 1.12 } } }),
  // ---- dia 3: café da manhã ----
  shot('dia3', { scene: MER('day'), transition: 'whip', whipDir: 'right',
    actors: [ze([0, 0, -0.5], 'hips', { eyes: 'happy', mouth: 'grin', brow: 0.4 }, { seq: [{ at: 0.9, anim: 'point', p: { eyes: 'big', mouth: 'smile', turn: 0.3, look: [0.2, -0.4] } }] })],
    props: [{ type: 'table', pos: [0, 0, 0.2] }, { type: 'lasanha', pos: [-0.4, 0.84, 0.2] }, { type: 'sorvete', pos: [0.12, 0.84, 0.3] }, { type: 'azeitona', pos: [0.5, 0.84, 0.15] }],
    cam: { from: { pos: [0.2, 1.7, 4.8], look: [0, 0.9, 0], fov: 44 }, to: { pos: [0.6, 1.4, 3.8], look: [0, 0.9, 0], fov: 44 } } }),
  shot('cafe', { scene: MER('day'), bgBlur: 2,
    actors: [ze([0, 0, -0.5], 'hold', { eyes: 'happy', mouth: 'open', brow: 0.4 }, { seq: [{ at: T('cafe', 646), anim: 'shiver', p: { eyes: 'squint', mouth: 'wobble', brow: -0.5, tears: true } }], deform: [{ at: T('cafe', 647), type: 'hit' }] })],
    props: [{ type: 'table', pos: [0, 0, 0.2] }, { type: 'lasanha', attach: { actor: 0, name: 'handR', depth: 0.12 } }],
    vfx: [{ type: 'sparks', at: T('cafe', 648), anchor: { actor: 0, name: 'mouth' }, color: '#dff4ff' }, { type: 'shock', at: T('cafe', 648), anchor: { actor: 0, name: 'face' }, color: '#8fd0ff' }],
    cam: { from: { pos: [0.6, 1.25, 2.6], look: [0, 1.0, -0.5], fov: 42 }, slowPush: true, zoom: [{ at: T('cafe', 646), to: 1.25, frames: 6 }], impacts: [{ at: T('cafe', 648), amp: 0.04 }] } }),
  shot('sorvete', { scene: MER('day'), bgBlur: 2,
    actors: [ze([0, 0, -0.5], 'hold', { eyes: 'happy', mouth: 'smile', blush: true, brow: 0.3 })],
    props: [{ type: 'sorvete', attach: { actor: 0, name: 'handR', depth: 0.12 } }, { type: 'table', pos: [0, 0, 0.2] }],
    vfx: [{ type: 'glint', at: T('sorvete', 692), anchor: { prop: 0 }, size: 1.0 }],
    cam: { from: { pos: [-1.2, 0.8, 2.6], look: [0, 1.05, -0.5], fov: 42 }, to: { pos: [-0.9, 0.9, 2.1], look: [0, 1.05, -0.5], fov: 42 } } }),
  shot('azeitona', { scene: MER('day'), out: 'whip', outDir: 'left',
    actors: [ze([0, 0, -0.5], 'raise', { eyes: 'closed', mouth: 'o', brow: 0.2 }, { seq: [{ at: T('azeitona', 733), anim: 'tired', p: { eyes: 'dizzy', mouth: 'wobble', blush: true, sweat: true } }], deform: [{ at: T('azeitona', 735), type: 'jelly' }] })],
    props: [{ type: 'azeitona', attach: { actor: 0, name: 'handR', depth: 0.12, rot: 30 } }, { type: 'table', pos: [0, 0, 0.2] }],
    vfx: [{ type: 'stars', at: T('azeitona', 735), anchor: { actor: 0, name: 'head', off: [0, 0.1] } }],
    cam: { from: { pos: [0.4, 1.3, 3.0], look: [0, 1.0, -0.5], fov: 42 }, punch: { at: T('azeitona', 735), scale: 1.2, hold: 0.5, release: 8 }, impacts: [{ at: T('azeitona', 735), amp: 0.03 }] } }),
  // ---- dia 5: forte de travesseiros ----
  shot('dia5', { scene: MER('day'), transition: 'whip', whipDir: 'left',
    actors: [ze([-1.4, 0, 0], 'walk', { eyes: 'happy', mouth: 'grin', brow: 0.3 }, { move: [0.8, 0, 0], ease: 'linear' })],
    props: [{ type: 'travesseiro', attach: { actor: 0, name: 'handR', depth: 0.15 }, opts: { color: 0xffc8dc } }, { type: 'placa', pos: [0, 3.0, -2.2], opts: { lines: ['CORREDOR 7'], bg: '#2a5ad8', color: '#ffffff', w: 1.1 }, swing: 3 }, { type: 'forte', pos: [1.6, 0, -1.6], rotY: -20 }],
    cam: { from: { pos: [-0.6, 1.6, 5.0], look: [-0.6, 1.2, -1], fov: 46 }, to: { pos: [0.6, 1.6, 4.6], look: [0.6, 1.2, -1], fov: 46 }, ease: 'linear' } }),
  shot('forte', { scene: MER('day'),
    actors: [ze([0, 0, 0], 'sit', { eyes: 'happy', mouth: 'grin', brow: 0.4 }, { enter: 'pop', enterAt: 0.3 })],
    props: [{ type: 'forte', pos: [0, 0, 0] }],
    vfx: [{ type: 'sparks', at: 0.35, anchor: { actor: 0, name: 'head' }, size: 0.8, color: Y }],
    cam: { from: { pos: [-1.6, 1.7, 4.0], look: [0, 0.6, 0], fov: 44 }, orbit: { deg: 30, around: [0, 0.6, 0] } } }),
  shot('travesseiros', { scene: MER('day'), bgBlur: 2,
    actors: [ze([0, 0, 0], 'sit', { eyes: 'happy', mouth: 'smile' }, { seq: [{ at: T('travesseiros', 898), anim: 'cheer', p: { eyes: 'happy', mouth: 'open' } }] })],
    props: [{ type: 'forte', pos: [0, 0, 0] }, { type: 'placa', pos: [0, 2.05, -1.3], opts: { lines: ['CORREDOR 7'], bg: '#2a5ad8', color: '#ffffff', w: 1.0 }, swing: 3 }],
    cam: { from: { pos: [0.3, 1.0, 2.6], look: [0, 0.95, 0], fov: 42 }, zoom: [{ at: T('travesseiros', 900), to: 0.78, frames: 14 }] } }),
  shot('papel', { scene: MER('day'),
    actors: [ze([0, 0, 0], 'sit', { eyes: 'closed', mouth: 'o', brow: 0.2 })],
    props: [{ type: 'forte', pos: [0, 0, 0] }, { type: 'pilhaPapel', pos: [-1.75, 0, -0.4] }, { type: 'pilhaFralda', pos: [1.75, 0, -0.4] }],
    vfx: [{ type: 'emote', at: 0.2, repeat: 1.1, text: 'Z', anchor: { actor: 0, name: 'head', off: [0.35, 0] }, dur: 1.0 }],
    cam: { from: { pos: [0, 1.6, 5.6], look: [0, 0.85, 0], fov: 44 }, slowPush: true } }),
  // ---- dia 9: o cheiro ----
  shot('dia9', { scene: MER('stink'), transition: 'whip', whipDir: 'right',
    actors: [ze([0, 0, 0], 'sit', { eyes: 'closed', mouth: 'flat' }, { seq: [{ at: 0.5, anim: 'sit', p: { eyes: 'squint', mouth: 'frown', brow: -0.4, look: [0.6, 0.2] } }, { at: 1.1, anim: 'crouch', p: { eyes: 'big', mouth: 'wobble', brow: -0.5, look: [0.7, 0.2], sweat: true } }] })],
    props: [{ type: 'forte', pos: [0, 0, 0] }, fly(0.5, 1.2, 0.5), fly(-0.4, 1.4, 0.3, 1)],
    vfx: [{ type: 'smoke', at: 0.1, repeat: 0.5, anchor: [1.3, 0.6, -0.4], size: 0.8, color: GREEN }, { type: 'emote', at: 1.1, text: '?!', anchor: { actor: 0, name: 'head' }, dur: 0.6 }],
    cam: { from: { pos: [0.4, 1.1, 2.8], look: [0, 0.85, 0], fov: 42 }, slowPush: true } }),
  shot('lixo', { scene: MER('stink'),
    actors: [ze([0.45, 0, 0.8], 'point', { eyes: 'squint', mouth: 'frown', brow: -0.3, turn: -0.6, look: [-0.6, 0.2] }, { seq: [{ at: T('lixo', 1096), anim: 'facepalm', p: { eyes: 'line', mouth: 'wobble', brow: -0.4 } }] })],
    props: [{ type: 'lixao', pos: [-0.45, 0, -0.9] }, fly(-0.4, 1.6, -0.3), fly(0.1, 1.3, -0.2, 1), fly(-0.8, 1.1, 0, 2)],
    vfx: [{ type: 'smoke', at: 0.05, repeat: 0.45, anchor: [-0.3, 1.5, -0.6], size: 1.0, color: GREEN }],
    cam: { from: { pos: [0, 0.7, 4.0], look: [0, 1.0, -0.2], fov: 46 }, slowPush: true } }),
  shot('acougue', { scene: MER('stink'), out: 'zoomIn',
    actors: [ze([2.0, 0, 0.5], 'walk', { eyes: 'dot', mouth: 'flat' }, { move: [0.9, 0, 0.5], u1: 0.55, seq: [{ at: T('acougue', 1153), anim: 'stand', p: { eyes: 'big', mouth: 'o', brow: -0.5, turn: -0.6, look: [-0.6, 0.2] } }] })],
    props: [{ type: 'balcao', pos: [-0.3, 0, -1.0] }, fly(-0.6, 1.5, -0.8), fly(0.1, 1.3, -0.7, 1)],
    vfx: [{ type: 'smoke', at: 0.05, repeat: 0.4, anchor: { prop: 0, name: 'top' }, size: 1.1, color: GREEN }],
    cam: { from: { pos: [0.5, 1.5, 4.6], look: [0, 1.0, -0.6], fov: 44 }, to: { pos: [0.3, 1.4, 3.7], look: [0.2, 1.0, -0.4], fov: 44 } } }),
  shot('decisao', { scene: MER('stink'), transition: 'zoomIn', bgBlur: 3, captionY: 0.76,
    actors: [{ type: 'bean', opts: ZEG, pos: [0, 0, 0], anim: 'shiver', p: { eyes: 'line', mouth: 'wobble', brow: -0.5, sweat: true }, seq: [{ at: T('decisao', 1209), anim: 'tired', p: { eyes: 'x', mouth: 'scream', brow: -0.7, tears: true } }], deform: [{ at: T('decisao', 1211), type: 'hit' }] }],
    vfx: [{ type: 'smoke', at: 0.05, repeat: 0.35, anchor: { actor: 0, name: 'face', off: [0.3, 0] }, size: 0.6, color: GREEN }],
    cam: { from: { pos: [0.2, 1.25, 3.1], look: [0, 1.1, 0], fov: 40 }, punch: { at: T('decisao', 1211), scale: 1.18 }, impacts: [{ at: T('decisao', 1211), amp: 0.05 }] } }),
  // ---- banho ----
  shot('banho', { scene: MER('day'),
    actors: [ze([0, 0, 0.2], 'raise', { eyes: 'closed', mouth: 'smile', brow: 0.3 }, { seq: [{ at: T('banho', 1302), anim: 'raise', p: { eyes: 'big', mouth: 'o', brow: -0.3 } }] })],
    props: [{ type: 'garrafa', attach: { actor: 0, name: 'handR', depth: 0.12, rot: 160 } }, { type: 'balcao', pos: [0, 0, -1.4], opts: { label: 'PADARIA', bg: '#e0a030', color: 0xb07a44, food: 0xd89a4a, loaf: true, seed: 5 } }],
    vfx: [{ type: 'bubbles', at: 0.1, repeat: 0.35, anchor: { actor: 0, name: 'handR' }, size: 0.7 }],
    cam: { from: { pos: [0.5, 1.4, 4.0], look: [0, 1.1, -0.2], fov: 44 }, slowPush: true } }),
  shot('padaria', { scene: MER('day'), transition: 'flash', hitstop: [{ at: 0.05, frames: 3 }],
    actors: [ze([0, 0, 0.2], 'spread', { eyes: 'shock', mouth: 'scream', brow: -0.6, sweat: true }, { deform: [{ at: 0.05, type: 'hit', amp: 0.3 }], seq: [{ at: 1.0, anim: 'shiver', p: { eyes: 'squint', mouth: 'wobble', brow: -0.5 } }] })],
    props: [{ type: 'garrafa', attach: { actor: 0, name: 'handR', depth: 0.12, rot: 160 } }, { type: 'balcao', pos: [0.4, 0, -1.4], opts: { label: 'PADARIA', bg: '#e0a030', color: 0xb07a44, food: 0xd89a4a, loaf: true, seed: 5 } }],
    vfx: [{ type: 'splash', at: 0.05, anchor: { actor: 0, name: 'handR' }, size: 2.2, frames: 24 }, { type: 'bubbles', at: 0.1, repeat: 0.2, anchor: { actor: 0, name: 'head' }, size: 1.0 }, { type: 'splash', at: 1.0, anchor: { actor: 0, name: 'head' }, size: 1.2 }],
    cam: { from: { pos: [-1.0, 1.25, 3.2], look: [0, 1.15, -0.2], fov: 44 }, impacts: [{ at: 0.05, amp: 0.08 }] } }),
  shot('arde', { scene: MER('day'), bgBlur: 3, captionY: 0.76,
    actors: [ze([0, 0, 0], 'shiver', { eyes: 'squint', mouth: 'scream', brow: -0.8, tears: true, blush: true }, { deform: [{ at: 0.05, type: 'jelly' }] })],
    vfx: [{ type: 'shock', at: 0.05, anchor: { actor: 0, name: 'face' }, color: '#ff5a4a' }, { type: 'smoke', at: 0.15, repeat: 0.4, anchor: { actor: 0, name: 'head' }, size: 0.6, color: '#ffffff' }],
    cam: { from: { pos: [0.2, 1.3, 3.1], look: [0, 1.15, 0], fov: 40 }, punch: { at: 0.05, scale: 1.18, hold: 0.5, release: 8 }, impacts: [{ at: 0.05, amp: 0.05 }] } }),
  shot('lugares', { scene: MER('day'),
    actors: [ze([0, 0, 0], 'think', { eyes: 'big', mouth: 'wobble', brow: -0.4, look: [0, -0.9], sweat: true, blush: true }, { seq: [{ at: T('lugares', 1439), anim: 'shrug', p: { eyes: 'lids', mouth: 'flat', brow: 0.2, look: [0, 0] } }] })],
    vfx: [{ type: 'emote', at: 0.3, text: '?!', anchor: { actor: 0, name: 'head' }, dur: 0.9 }],
    cam: { from: { pos: [0.8, 2.6, 3.4], look: [0, 0.6, 0], fov: 44 }, to: { pos: [0.6, 1.3, 3.8], look: [0, 0.95, 0], fov: 44 }, ease: 'inOut' } }),
  // ---- dia 12: 3 da manhã ----
  shot('dia12', { scene: MER('night'), transition: 'dissolve',
    actors: [ze([0, 0, 0], 'sit', { eyes: 'closed', mouth: 'o' })],
    props: [{ type: 'forte', pos: [0, 0, 0] }],
    vfx: [{ type: 'emote', at: 0.1, repeat: 1.0, text: 'Z', anchor: { actor: 0, name: 'head', off: [0.35, 0] }, dur: 0.9 }],
    cam: { from: { pos: [1.2, 2.4, 5.6], look: [0, 0.6, 0], fov: 46 }, slowPush: true } }),
  shot('tres', { scene: MER('night'), bgBlur: 2,
    actors: [ze([0, 0, 0], 'sit', { eyes: 'closed', mouth: 'o', brow: 0.2 })],
    props: [{ type: 'forte', pos: [0, 0, 0] }],
    vfx: [{ type: 'bubbles', at: 0.2, repeat: 0.8, anchor: { actor: 0, name: 'mouth', off: [0.1, 0] }, size: 0.4 }],
    cam: { from: { pos: [1.0, 1.6, 2.9], look: [0, 0.85, 0], fov: 40 }, slowPush: true } }),
  shot('algo', { scene: MER('night'), bgBlur: 2,
    actors: [ze([0, 0, 0], 'sit', { eyes: 'closed', mouth: 'o' }, { seq: [{ at: T('algo', 1567), anim: 'crouch', p: { eyes: 'shock', mouth: 'flat', brow: -0.5, look: [-0.7, 0], sweat: true } }], deform: [{ at: T('algo', 1569), type: 'stretch' }] })],
    props: [{ type: 'forte', pos: [0, 0, 0] }],
    vfx: [{ type: 'emote', at: T('algo', 1569), text: '!', anchor: { actor: 0, name: 'head' }, dur: 0.8 }],
    cam: { from: { pos: [-0.2, 1.1, 2.9], look: [0, 0.95, 0], fov: 40 }, punch: { at: T('algo', 1569), scale: 1.18, hold: 0.4, release: 8 } } }),
  shot('enlatados', { scene: MER('night'),
    props: [{ type: 'piramideLatas', pos: [0.6, 0, -3] }, { type: 'lata', pos: [0.6, 1.04, -3], path: [{ at: 0.6, pos: [0.6, 1.04, -3] }, { at: 0.95, pos: [0.95, 0, -2.4], ease: 'in' }], swing: 8, swingHz: 3 }, { type: 'placa', pos: [0, 2.9, -4.5], opts: { lines: ['ENLATADOS'], bg: '#d6252e', color: '#ffffff', w: 1.2 } }],
    vfx: [{ type: 'impact', at: 0.95, anchor: [0.95, 0.05, -2.4], size: 0.6 }],
    cam: { from: { pos: [0, 0.5, 3.0], look: [0.3, 0.8, -3], fov: 46 }, to: { pos: [0, 0.55, 1.4], look: [0.4, 0.8, -3], fov: 46 }, handheld: true, impacts: [{ at: 0.95, amp: 0.03 }] } }),
  shot('luz', { scene: MER('night'),
    props: [robo([0, 0, -16], { move: [0, 0, -7], ease: 'linear', opts: { light: 7 } })],
    vfx: [{ type: 'glint', at: T('luz', 1664), anchor: { prop: 0, name: 'led' }, size: 2.0, color: '#ff3a3a' }],
    cam: { from: { pos: [0, 0.9, 2.5], look: [0, 0.5, -10], fov: 40 }, slowPush: true } }),
  shot('direcao', { scene: MER('night'), light: { key: 0xff3a3a, keyI: 0.9, amb: 0x7a3050, ambI: 0.7, pos: [0, 1, -6] },
    actors: [ze([0, 0, 0], 'panic', { eyes: 'shock', mouth: 'scream', brow: -0.6, sweat: true, worry: true })],
    props: [{ type: 'forte', pos: [0, 0, 0] }],
    vfx: [{ type: 'shock', at: 0.1, anchor: { actor: 0, name: 'face' }, color: '#ff3a3a' }],
    cam: { from: { pos: [0.2, 1.0, 3.0], look: [0, 0.9, 0], fov: 40 }, dolly: { to: 0.55 } } }),
  shot('robo', { scene: MER('night'), transition: 'flash',
    props: [robo([0, 0, 0], { move: [0, 0, 0.45], ease: 'linear', spin: 25 })],
    vfx: [{ type: 'emote', at: 0.35, text: '...', anchor: { prop: 0, name: 'led', off: [0, 0.3] }, dur: 0.8 }],
    cam: { from: { pos: [0.4, 0.4, 1.7], look: [0, 0.12, 0], fov: 44 }, slowPush: true } }),
  shot('limpa', { scene: MER('night'),
    actors: [ze([0, 0, 0], 'stand', { eyes: 'line', mouth: 'flat', brow: 0.3 }, { deform: [0.3, 0.7, 1.1].map((at) => ({ at, type: 'hit', amp: 0.08 })) })],
    props: [robo([0.55, 0, 0.6], { path: [{ at: 0.3, pos: [0.28, 0, 0.32], ease: 'in' }, { at: 0.5, pos: [0.55, 0, 0.6] }, { at: 0.7, pos: [0.28, 0, 0.32], ease: 'in' }, { at: 0.9, pos: [0.55, 0, 0.6] }, { at: 1.1, pos: [0.28, 0, 0.32], ease: 'in' }] })],
    vfx: [{ type: 'impact', at: 0.3, repeat: 0.4, anchor: [0.2, 0.1, 0.25], size: 0.35 }],
    cam: { from: { pos: [0.3, 1.2, 3.8], look: [0, 0.8, 0], fov: 44 }, slowPush: true } }),
  shot('capacete', { scene: MER('night'), bgBlur: 2,
    actors: [{ type: 'bean', opts: { ...ZEH, hold: { R: 'stick' } }, pos: [0, 0, 0], anim: 'sit', p: { eyes: 'squint', mouth: 'flat', brow: 0.6, look: [-0.5, 0] }, seq: [{ at: T('capacete', 1848), anim: 'cross', p: { eyes: 'squint', mouth: 'frown', brow: 0.8, look: [0.6, 0] } }] }],
    props: [{ type: 'forte', pos: [0, 0, 0] }],
    vfx: [{ type: 'glint', at: T('capacete', 1850), anchor: { actor: 0, name: 'head', off: [0.1, 0.1] }, size: 1.2 }],
    cam: { from: { pos: [-0.4, 1.2, 3.1], look: [0, 1.0, 0], fov: 40 }, punch: { at: T('capacete', 1850), scale: 1.15, hold: 0.4, release: 8 } } }),
  shot('barricada', { scene: MER('night'),
    actors: [{ type: 'bean', opts: ZEH, pos: [0, 0, 0], anim: 'crouch', p: { eyes: 'squint', mouth: 'flat', brow: 0.6, look: [0.8, -0.2] }, seq: [{ at: 1.4, anim: 'crouch', p: { eyes: 'shock', mouth: 'flat', brow: -0.4, look: [-0.7, -0.3], sweat: true } }] }],
    props: [{ type: 'barricada', pos: [0, 0, 0.8] }, robo([2.6, 0, 2.0], { move: [-2.6, 0, 2.0], ease: 'linear' })],
    vfx: [{ type: 'emote', at: 1.45, text: '!', anchor: { actor: 0, name: 'head' }, dur: 0.7 }],
    cam: { from: { pos: [1.4, 1.5, 5.2], look: [0, 0.8, 0.4], fov: 44 }, orbit: { deg: 24, around: [0, 0.6, 0.6] } } }),
  // ---- dia 20: solidão ----
  shot('dia20', { scene: MER('day'), transition: 'dissolve',
    actors: [{ type: 'bean', opts: ZEB, pos: [0, 0, -2], anim: 'sit', p: { eyes: 'lids', mouth: 'flat', brow: -0.2 } }],
    props: [{ type: 'sacola', pos: [-1.8, 0, -1.2], move: [1.8, 0, -1.6], ease: 'linear', spin: 220, bob: 0.08 }],
    cam: { from: { pos: [0, 2.2, 5.0], look: [0, 0.6, -2], fov: 44 }, to: { pos: [0, 2.6, 6.4], look: [0, 0.6, -2], fov: 44 } } }),
  shot('silencio', { scene: MER('day'),
    actors: [{ type: 'bean', opts: ZEB, pos: [0, 0, -4], anim: 'sit', p: { eyes: 'lids', mouth: 'flat', brow: -0.3, look: [0, -0.4] }, seq: [{ at: 1.2, anim: 'tired', p: { eyes: 'closed', mouth: 'flat' } }] }],
    vfx: [{ type: 'emote', at: 0.7, text: '...', anchor: { actor: 0, name: 'head' }, dur: 1.0 }],
    cam: { from: { pos: [0, 8.5, 3.5], look: [0, 0, -4.5], fov: 46 }, to: { pos: [0, 10.5, 5.5], look: [0, 0, -4.5], fov: 46 } } }),
  shot('abacaxi', { scene: MER('day'), bgBlur: 2,
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.45, 0, -0.3], anim: 'hold', p: { eyes: 'squint', mouth: 'smirk', brow: 0.5, turn: 0.5, look: [0.6, -0.4] }, seq: [{ at: T('abacaxi', 2099), anim: 'cheer', p: { eyes: 'happy', mouth: 'grin' } }] }],
    props: [{ type: 'table', pos: [0, 0, 0.3] }, { type: 'abacaxi', pos: [0.3, 0.84, 0.35], scale: 1.3, exit: 'pop', exitAt: T('abacaxi', 2096) }, { type: 'abacaxi', pos: [0.3, 0.84, 0.35], scale: 1.3, opts: { face: true }, enter: 'pop', enterAt: T('abacaxi', 2097) }, { type: 'lapis', scale: 0.28, attach: { actor: 0, name: 'handR', depth: 0.15, rot: -30 } }],
    vfx: [{ type: 'sparks', at: T('abacaxi', 2097), anchor: [0.3, 1.2, 0.4], size: 0.8, color: Y }],
    cam: { from: { pos: [0.4, 1.3, 3.0], look: [0, 1.0, 0.2], fov: 40 }, slowPush: true } }),
  shot('jurandir', { scene: MER('day'), bgBlur: 2,
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.55, 0, -0.4], anim: 'cheer', p: { eyes: 'happy', mouth: 'grin', blush: true } }],
    props: [{ type: 'table', pos: [0, 0, 0.3] }, { type: 'abacaxi', pos: [0.25, 0.84, 0.4], scale: 1.4, opts: { face: true } }],
    vfx: [{ type: 'glint', at: T('jurandir', 2152), anchor: { prop: 1, name: 'top' }, size: 1.2 }, { type: 'confetti', at: T('jurandir', 2153), anchor: { prop: 1, name: 'top' }, size: 0.7 }],
    cam: { from: { pos: [0.5, 1.25, 2.6], look: [0, 1.05, 0.2], fov: 40 }, orbit: { deg: -14, around: [0.25, 1.0, 0.4] } } }),
  shot('escuta', { scene: MER('day'),
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.55, 0, 0], anim: 'sit', talk: true, p: { eyes: 'happy', mouth: 'talk', turn: 0.6, look: [0.7, 0] }, seq: [{ at: 0.7, anim: 'spread', p: { eyes: 'big', mouth: 'talk', turn: 0.6, look: [0.7, 0], tears: true } }] }],
    props: [{ type: 'engradado', pos: [0.55, 0, 0], opts: { color: '#3f8ae8' } }, { type: 'abacaxi', pos: [0.55, 0.32, 0], scale: 1.3, opts: { face: true } }],
    vfx: [{ type: 'emote', at: 0.9, text: '...', anchor: { prop: 1, name: 'top' }, dur: 0.9 }],
    cam: { from: { pos: [0, 1.1, 3.9], look: [0, 0.65, 0], fov: 42 }, orbit: { deg: 15, around: [0, 0.5, 0] } } }),
  shot('gente', { scene: MER('day'), bgBlur: 3, out: 'whip', outDir: 'right',
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.55, 0, 0], anim: 'sit', p: { eyes: 'happy', mouth: 'smile', turn: 0.6, look: [0.7, 0] }, seq: [{ at: T('gente', 2238), anim: 'point', p: { eyes: 'lids', mouth: 'smirk', brow: 0.5, look: [0, 0], turn: 0 } }] }],
    props: [{ type: 'engradado', pos: [0.55, 0, 0], opts: { color: '#3f8ae8' } }, { type: 'abacaxi', pos: [0.55, 0.32, 0], scale: 1.3, opts: { face: true } }],
    cam: { from: { pos: [-0.5, 1.15, 2.9], look: [-0.5, 0.95, 0], fov: 40 }, punch: { at: T('gente', 2240), scale: 1.15 } } }),
  // ---- dia 28: o último pudim ----
  shot('dia28', { scene: MER('day'), transition: 'whip', whipDir: 'right',
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.75, 0, -0.1], anim: 'hips', p: { eyes: 'squint', mouth: 'flat', brow: 0.8, anger: true, turn: 0.6, look: [0.8, 0] } }],
    props: [{ type: 'table', pos: [0, 0, 0] }, { type: 'pudim', pos: [0, 0.82, 0] }, { type: 'engradado', pos: [0.75, 0, -0.1], opts: { color: '#3f8ae8' } }, { type: 'abacaxi', pos: [0.75, 0.32, -0.1], scale: 1.3, rotY: -20, opts: { face: true, mad: true } }, { type: 'sacola', pos: [-2.0, 0, -1.6], move: [2.0, 0, -1.8], ease: 'linear', spin: 220, bob: 0.08 }],
    cam: { from: { pos: [0, 1.3, 5.6], look: [0, 0.85, 0], fov: 44 }, slowPush: true } }),
  shot('brigam', { scene: MER('day'), hitstop: [{ at: T('brigam', 2361), frames: 3 }],
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.3, 0, 0.1], anim: 'panic', p: { eyes: 'squint', mouth: 'scream', brow: 0.9, anger: true }, path: [{ at: 0.3, pos: [-0.1, 0, 0.15] }, { at: 0.6, pos: [-0.35, 0, 0.05] }, { at: 0.9, pos: [-0.05, 0, 0.12] }] }],
    props: [{ type: 'table', pos: [0, 0, 0] }, { type: 'pudim', pos: [0, 0.82, 0], path: [{ at: 0.4, pos: [0.1, 0.9, 0] }, { at: 0.8, pos: [-0.1, 0.86, 0] }] }, { type: 'abacaxi', pos: [0.35, 0.84, 0.1], scale: 1.3, opts: { face: true, mad: true }, path: [{ at: 0.35, pos: [0.15, 0.95, 0.1] }, { at: 0.7, pos: [0.4, 0.86, 0.1] }, { at: 1.0, pos: [0.2, 0.9, 0.1] }] }],
    vfx: [{ type: 'smoke', at: T('brigam', 2359), repeat: 0.15, anchor: [0, 1.0, 0.1], size: 2.0, color: '#f2efe8' }, { type: 'impact', at: T('brigam', 2361), repeat: 0.25, anchor: [0.1, 1.1, 0.2], size: 0.9 }, { type: 'stars', at: 0.5, anchor: [-0.2, 1.4, 0.2] }],
    cam: { from: { pos: [0, 1.2, 3.6], look: [0, 0.95, 0], fov: 44 }, punch: { at: T('brigam', 2361), scale: 1.15 }, impacts: [{ at: T('brigam', 2361), amp: 0.06 }, { at: 0.85, amp: 0.04 }] } }),
  shot('pudim', { scene: MER('day'), bgBlur: 4,
    props: [{ type: 'table', pos: [0, 0, 0] }, { type: 'pudim', pos: [0, 0.82, 0], spin: 30, scale: 1.3 }],
    vfx: [{ type: 'glint', at: T('pudim', 2394), anchor: { prop: 1, name: 'top' }, size: 1.4 }],
    cam: { from: { pos: [0, 1.45, 2.1], look: [0, 0.95, 0], fov: 40 }, slowPush: true } }),
  shot('desculpa', { scene: MER('day'), out: 'whip', outDir: 'left',
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.65, 0, 0.5], anim: 'hips', p: { eyes: 'squint', mouth: 'frown', brow: 0.9, anger: true, turn: 0.7, look: [0.8, 0] }, seq: [{ at: 1.5, anim: 'cross', p: { eyes: 'lids', mouth: 'frown', brow: 0.6, look: [-0.6, 0.2], turn: -0.3 } }] }],
    props: [{ type: 'engradado', pos: [0.5, 0, 0], opts: { color: '#3f8ae8' } }, { type: 'abacaxi', pos: [0.5, 0.32, 0], scale: 1.3, opts: { face: true, caramelo: true } }],
    vfx: [{ type: 'emote', at: T('desculpa', 2452), text: '...', anchor: { prop: 1, name: 'top' }, dur: 1.0 }],
    cam: { keys: [{ at: 0, pos: [0, 1.0, 2.9], look: [0.2, 0.6, 0], fov: 42 }, { at: 1.3, pos: [0.45, 0.75, 1.6], look: [0.5, 0.6, 0], fov: 42, roll: -4, ease: 'out' }] } }),
  // ---- dia 30 ----
  shot('dia30', { scene: ENT('day'), transition: 'whip', whipDir: 'left',
    actors: [{ type: 'bean', opts: ZEB, pos: [0, 0, -0.8], anim: 'hold', p: { eyes: 'big', mouth: 'grin', brow: 0.4 } }],
    props: [{ type: 'portaAco', pos: [0, 0, -3.06], opts: { sign: ['FECHADO'] } }, { type: 'engradado', pos: [0.65, 0, -0.5], opts: { color: '#f2a81e' } }, { type: 'abacaxi', pos: [0.65, 0.32, -0.5], scale: 1.2, opts: { face: true, cracha: true } }],
    cam: { from: { pos: [0.4, 1.5, 4.4], look: [0, 1.15, -1], fov: 44 }, slowPush: true } }),
  shot('abre', { scene: ENT('day'),
    actors: [{ type: 'bean', opts: ZEB, pos: [0.6, 0, -0.4], anim: 'hold', p: { eyes: 'big', mouth: 'o', turn: -0.6, look: [-0.6, 0.3] }, seq: [{ at: T('abre', 2574), anim: 'cheer', p: { eyes: 'happy', mouth: 'open', turn: -0.4 } }] },
      { type: 'bean', opts: GER, pos: [0, 0, -3.8], anim: 'stand', p: { eyes: 'dot', mouth: 'smile' }, enter: 'pop', enterAt: 1.35 }],
    props: [{ type: 'portaAco', pos: [0, 0, -3.06], opts: { sign: ['FECHADO'] }, path: [{ at: 0.15, pos: [0, 0, -3.06] }, { at: 1.1, pos: [0, 3.1, -3.06], ease: 'inOut' }] }],
    vfx: [{ type: 'glint', at: 0.8, anchor: [0, 1.4, -3.2], size: 3.0 }],
    cam: { from: { pos: [0.3, 1.3, 3.6], look: [0, 1.5, -3], fov: 46 }, slowPush: true } }),
  shot('gerente', { scene: ENT('day'),
    actors: [{ type: 'bean', opts: GER, pos: [0, 0, -3.6], anim: 'stand', p: { eyes: 'dot', mouth: 'smile', brow: 0.2 }, seq: [{ at: T('gerente', 2632), anim: 'spread', p: { eyes: 'shock', mouth: 'o', brow: -0.6, sweat: true } }], deform: [{ at: T('gerente', 2634), type: 'stretch' }] }],
    props: [{ type: 'barricada', pos: [-1.1, 0, -1.2], rotY: 20 }],
    vfx: [{ type: 'emote', at: T('gerente', 2634), text: '!?', anchor: { actor: 0, name: 'head' }, dur: 0.8 }],
    cam: { from: { pos: [0.7, 1.3, 0.8], look: [0, 1.2, -3.6], fov: 42 }, punch: { at: T('gerente', 2634), scale: 1.2 } } }),
  shot('cracha', { scene: ENT('day'),
    actors: [{ type: 'bean', opts: ZEB, pos: [-0.3, 0, 0], anim: 'point', p: { eyes: 'big', mouth: 'grin', brow: 0.4, turn: 0.4, look: [0.6, -0.2] } }],
    props: [{ type: 'engradado', pos: [0.5, 0, 0.2], opts: { color: '#f2a81e' } }, { type: 'abacaxi', pos: [0.5, 0.32, 0.2], scale: 1.3, opts: { face: true, cracha: true } }],
    vfx: [{ type: 'glint', at: T('cracha', 2662), anchor: { actor: 0, name: 'head', off: [0.1, 0.1] }, size: 1.1 }, { type: 'glint', at: T('cracha', 2714), anchor: { prop: 1, name: 'face' }, size: 1.3 }],
    cam: { keys: [{ at: 0, pos: [0.2, 1.3, 3.6], look: [0.1, 1.0, 0], fov: 44 }, { at: T('cracha', 2708), pos: [0.25, 1.2, 3.1], look: [0.15, 0.95, 0], fov: 44, ease: 'linear' }, { at: T('cracha', 2716), pos: [0.55, 0.7, 1.5], look: [0.5, 0.6, 0.2], fov: 42, ease: 'out' }] } }),
  shot('pergunta', { scene: ENT('day'), bgBlur: 3,
    actors: [{ type: 'bean', opts: GER, pos: [0, 0, -0.5], anim: 'hold', p: { eyes: 'lids', mouth: 'flat', brow: 0.1 }, seq: [{ at: 0.45, anim: 'hold', p: { eyes: 'lids', mouth: 'smile', brow: 0.2 } }] }],
    props: [{ type: 'maquininha', scale: 1.4, attach: { actor: 0, name: 'handR', depth: 0.12 } }],
    cam: { from: { pos: [0.3, 1.4, 2.6], look: [0, 1.2, -0.5], fov: 42 }, slowPush: true } }),
  // último plano: mesma câmera e pose do primeiro (loop)
  shot('debito', { scene: ENT('day'), bgBlur: 3, captionY: 0.74,
    actors: [ze([0, 0, 0], 'hold', { eyes: 'shock', mouth: 'o', brow: 0.6, sweat: true }, { seq: [{ at: 1.5, anim: 'hold', p: { eyes: 'happy', mouth: 'grin', brow: 0.3, look: [0.2, 0.1], blush: true } }] })],
    props: [{ type: 'biscoito', attach: { actor: 0, name: 'handR', depth: 0.1 } }, { type: 'maquininha', scale: 1.4, pos: [1.6, 1.1, 0.8], move: [0.65, 1.1, 0.8], u1: 0.3, ease: 'out', front: true }],
    vfx: [{ type: 'emote', at: 2.2, text: '?', anchor: { actor: 0, name: 'head', off: [0.45, -0.05] }, dur: 0.6 }],
    cam: { from: { pos: [0.6, 1.5, 4.4], look: [0, 1.2, 0], fov: 44 }, to: { pos: [0.35, 1.4, 3.6], look: [0, 1.15, 0], fov: 42 }, ease: 'out' } }),
];
