// espirro-que-dobra — stick-slacker, canal Ze Insanidades (pt-BR, voz Edge Antonio, 30 fps)
// Cenários (avenida, cratera, cosmos) e objetos do episódio ficam em EXTRA (nada vai para o kit).
// story.src.js é a fonte; build.py injeta WORDS/TOTAL e grava story.js.
import * as THREE from './lib/three.module.js';
import { box, cyl, sph, ink, REGISTRY } from './models.js';
import { tex, sky, speck, rnd, reseed } from './tex.js';

export const FPS = 30; export const TOTAL = 3993;
export const WORDS = [{"w": "A", "s": 0.1, "e": 0.213}, {"w": "partir", "s": 0.225, "e": 0.637}, {"w": "de", "s": 0.65, "e": 0.788}, {"w": "hoje,", "s": 0.8, "e": 1.163}, {"w": "cada", "s": 1.363, "e": 1.588}, {"w": "espirro", "s": 1.6, "e": 1.988}, {"w": "seu", "s": 2.0, "e": 2.212}, {"w": "tem", "s": 2.225, "e": 2.363}, {"w": "o", "s": 2.375, "e": 2.438}, {"w": "dobro", "s": 2.45, "e": 2.8}, {"w": "da", "s": 2.812, "e": 2.938}, {"w": "força", "s": 2.95, "e": 3.35}, {"w": "do", "s": 3.362, "e": 3.475}, {"w": "anterior.", "s": 3.487, "e": 4.0}, {"w": "E", "s": 4.862, "e": 4.962}, {"w": "o", "s": 4.975, "e": 5.025}, {"w": "seu", "s": 5.037, "e": 5.237}, {"w": "nariz", "s": 5.25, "e": 5.612}, {"w": "começou", "s": 5.625, "e": 6.037}, {"w": "a", "s": 6.05, "e": 6.1}, {"w": "coçar", "s": 6.112, "e": 6.575}, {"w": "no", "s": 6.588, "e": 6.688}, {"w": "meio", "s": 6.7, "e": 6.987}, {"w": "da", "s": 7.0, "e": 7.075}, {"w": "avenida.", "s": 7.088, "e": 7.562}, {"w": "O", "s": 8.425, "e": 8.55}, {"w": "primeiro", "s": 8.562, "e": 8.975}, {"w": "sai", "s": 8.988, "e": 9.238}, {"w": "normal.", "s": 9.25, "e": 9.738}, {"w": "Um", "s": 10.6, "e": 10.8}, {"w": "joule,", "s": 10.812, "e": 11.213}, {"w": "a", "s": 11.438, "e": 11.525}, {"w": "força", "s": 11.537, "e": 11.887}, {"w": "de", "s": 11.9, "e": 11.975}, {"w": "levantar", "s": 11.988, "e": 12.475}, {"w": "uma", "s": 12.488, "e": 12.613}, {"w": "maçã.", "s": 12.625, "e": 13.062}, {"w": "A", "s": 13.925, "e": 14.013}, {"w": "nuvem", "s": 14.025, "e": 14.4}, {"w": "chega", "s": 14.412, "e": 14.662}, {"w": "a", "s": 14.675, "e": 14.725}, {"w": "oito", "s": 14.738, "e": 14.95}, {"w": "metros,", "s": 14.963, "e": 15.425}, {"w": "alguém", "s": 15.55, "e": 15.825}, {"w": "fala", "s": 15.838, "e": 16.087}, {"w": "saúde,", "s": 16.1, "e": 16.638}, {"w": "você", "s": 16.887, "e": 17.188}, {"w": "agradece.", "s": 17.2, "e": 17.863}, {"w": "Só", "s": 18.725, "e": 19.038}, {"w": "que", "s": 19.05, "e": 19.15}, {"w": "você", "s": 19.163, "e": 19.438}, {"w": "tem", "s": 19.45, "e": 19.637}, {"w": "rinite.", "s": 19.65, "e": 20.15}, {"w": "A", "s": 21.012, "e": 21.1}, {"w": "recordista", "s": 21.113, "e": 21.788}, {"w": "mundial,", "s": 21.8, "e": 22.325}, {"w": "Donna", "s": 22.587, "e": 22.85}, {"w": "Griffiths,", "s": 22.863, "e": 23.463}, {"w": "espirrou", "s": 23.762, "e": 24.2}, {"w": "por", "s": 24.212, "e": 24.362}, {"w": "novecentos", "s": 24.375, "e": 24.962}, {"w": "e", "s": 24.975, "e": 25.062}, {"w": "setenta", "s": 25.075, "e": 25.387}, {"w": "e", "s": 25.4, "e": 25.425}, {"w": "seis", "s": 25.438, "e": 25.675}, {"w": "dias", "s": 25.688, "e": 25.95}, {"w": "seguidos.", "s": 25.962, "e": 26.537}, {"w": "Você", "s": 27.4, "e": 27.75}, {"w": "vai", "s": 27.762, "e": 27.887}, {"w": "precisar", "s": 27.9, "e": 28.4}, {"w": "de", "s": 28.413, "e": 28.5}, {"w": "bem", "s": 28.512, "e": 28.762}, {"w": "menos.", "s": 28.775, "e": 29.262}, {"w": "No", "s": 30.125, "e": 30.312}, {"w": "décimo", "s": 30.325, "e": 30.712}, {"w": "espirro,", "s": 30.725, "e": 31.2}, {"w": "a", "s": 31.387, "e": 31.5}, {"w": "força", "s": 31.512, "e": 31.925}, {"w": "já", "s": 31.938, "e": 32.1}, {"w": "é", "s": 32.112, "e": 32.225}, {"w": "de", "s": 32.237, "e": 32.325}, {"w": "uma", "s": 32.337, "e": 32.487}, {"w": "bala", "s": 32.5, "e": 32.775}, {"w": "de", "s": 32.788, "e": 32.875}, {"w": "pistola.", "s": 32.888, "e": 33.4}, {"w": "O", "s": 34.263, "e": 34.375}, {"w": "carrinho", "s": 34.388, "e": 34.85}, {"w": "de", "s": 34.862, "e": 34.95}, {"w": "pipoca", "s": 34.962, "e": 35.462}, {"w": "vira", "s": 35.475, "e": 35.712}, {"w": "chuva", "s": 35.725, "e": 36.138}, {"w": "de", "s": 36.15, "e": 36.237}, {"w": "pipoca.", "s": 36.25, "e": 36.763}, {"w": "No", "s": 37.625, "e": 37.788}, {"w": "vigésimo", "s": 37.8, "e": 38.35}, {"w": "primeiro,", "s": 38.362, "e": 38.812}, {"w": "é", "s": 39.138, "e": 39.213}, {"w": "um", "s": 39.225, "e": 39.363}, {"w": "carro", "s": 39.375, "e": 39.7}, {"w": "batendo", "s": 39.712, "e": 40.087}, {"w": "a", "s": 40.1, "e": 40.15}, {"w": "cento", "s": 40.163, "e": 40.513}, {"w": "e", "s": 40.525, "e": 40.575}, {"w": "trinta", "s": 40.587, "e": 40.862}, {"w": "por", "s": 40.875, "e": 41.025}, {"w": "hora.", "s": 41.038, "e": 41.312}, {"w": "O", "s": 42.175, "e": 42.325}, {"w": "ônibus", "s": 42.337, "e": 42.712}, {"w": "do", "s": 42.725, "e": 42.837}, {"w": "ponto", "s": 42.85, "e": 43.225}, {"w": "sai", "s": 43.237, "e": 43.5}, {"w": "andando", "s": 43.513, "e": 43.925}, {"w": "de", "s": 43.938, "e": 44.025}, {"w": "ré,", "s": 44.038, "e": 44.3}, {"w": "com", "s": 44.55, "e": 44.787}, {"w": "todo", "s": 44.8, "e": 45.137}, {"w": "mundo", "s": 45.15, "e": 45.475}, {"w": "dentro.", "s": 45.487, "e": 45.875}, {"w": "Dobrar", "s": 46.737, "e": 47.2}, {"w": "engana.", "s": 47.212, "e": 47.737}, {"w": "Uma", "s": 48.6, "e": 48.875}, {"w": "folha", "s": 48.888, "e": 49.213}, {"w": "de", "s": 49.225, "e": 49.312}, {"w": "papel", "s": 49.325, "e": 49.675}, {"w": "dobrada", "s": 49.688, "e": 50.2}, {"w": "quarenta", "s": 50.212, "e": 50.6}, {"w": "e", "s": 50.612, "e": 50.65}, {"w": "duas", "s": 50.663, "e": 50.975}, {"w": "vezes", "s": 50.987, "e": 51.35}, {"w": "chegaria", "s": 51.362, "e": 51.812}, {"w": "até", "s": 51.825, "e": 52.05}, {"w": "a", "s": 52.062, "e": 52.1}, {"w": "Lua.", "s": 52.112, "e": 52.487}, {"w": "Espirro", "s": 53.35, "e": 53.812}, {"w": "trinta", "s": 53.825, "e": 54.075}, {"w": "e", "s": 54.087, "e": 54.137}, {"w": "três,", "s": 54.15, "e": 54.525}, {"w": "uma", "s": 54.862, "e": 55.075}, {"w": "tonelada", "s": 55.087, "e": 55.65}, {"w": "de", "s": 55.663, "e": 55.775}, {"w": "dinamite.", "s": 55.788, "e": 56.375}, {"w": "Todos", "s": 57.237, "e": 57.575}, {"w": "os", "s": 57.587, "e": 57.675}, {"w": "alarmes", "s": 57.688, "e": 58.225}, {"w": "de", "s": 58.237, "e": 58.35}, {"w": "carro", "s": 58.362, "e": 58.65}, {"w": "da", "s": 58.663, "e": 58.75}, {"w": "cidade", "s": 58.763, "e": 59.238}, {"w": "disparam", "s": 59.25, "e": 59.712}, {"w": "juntos.", "s": 59.725, "e": 60.263}, {"w": "Você", "s": 61.125, "e": 61.45}, {"w": "tenta", "s": 61.462, "e": 61.837}, {"w": "segurar.", "s": 61.85, "e": 62.325}, {"w": "Segurar", "s": 63.188, "e": 63.75}, {"w": "espirro", "s": 63.763, "e": 64.163}, {"w": "piora", "s": 64.175, "e": 64.575}, {"w": "tudo.", "s": 64.588, "e": 64.913}, {"w": "Espirro", "s": 65.775, "e": 66.275}, {"w": "cinquenta", "s": 66.287, "e": 66.762}, {"w": "e", "s": 66.775, "e": 66.8}, {"w": "nove,", "s": 66.812, "e": 67.213}, {"w": "a", "s": 67.463, "e": 67.562}, {"w": "força", "s": 67.575, "e": 67.938}, {"w": "da", "s": 67.95, "e": 68.075}, {"w": "Tsar", "s": 68.088, "e": 68.35}, {"w": "Bomba,", "s": 68.362, "e": 68.775}, {"w": "a", "s": 69.037, "e": 69.112}, {"w": "maior", "s": 69.125, "e": 69.5}, {"w": "bomba", "s": 69.513, "e": 69.9}, {"w": "que", "s": 69.912, "e": 70.012}, {"w": "já", "s": 70.025, "e": 70.225}, {"w": "explodiu.", "s": 70.237, "e": 70.825}, {"w": "A", "s": 71.688, "e": 71.8}, {"w": "cidade", "s": 71.812, "e": 72.3}, {"w": "vira", "s": 72.312, "e": 72.55}, {"w": "uma", "s": 72.562, "e": 72.7}, {"w": "cratera.", "s": 72.713, "e": 73.275}, {"w": "Felizmente,", "s": 74.138, "e": 74.888}, {"w": "você", "s": 75.188, "e": 75.537}, {"w": "é", "s": 75.55, "e": 75.638}, {"w": "indestrutível.", "s": 75.65, "e": 76.575}, {"w": "Infelizmente,", "s": 77.438, "e": 78.312}, {"w": "só", "s": 78.537, "e": 78.737}, {"w": "você.", "s": 78.75, "e": 79.225}, {"w": "Continua", "s": 80.088, "e": 80.65}, {"w": "ali,", "s": 80.662, "e": 80.925}, {"w": "de", "s": 81.188, "e": 81.325}, {"w": "pé,", "s": 81.338, "e": 81.65}, {"w": "com", "s": 81.938, "e": 82.138}, {"w": "o", "s": 82.15, "e": 82.188}, {"w": "lenço", "s": 82.2, "e": 82.562}, {"w": "na", "s": 82.575, "e": 82.663}, {"w": "mão,", "s": 82.675, "e": 82.975}, {"w": "no", "s": 83.3, "e": 83.425}, {"w": "fundo", "s": 83.438, "e": 83.825}, {"w": "do", "s": 83.838, "e": 83.925}, {"w": "buraco.", "s": 83.938, "e": 84.438}, {"w": "Espirro", "s": 85.3, "e": 85.75}, {"w": "oitenta,", "s": 85.763, "e": 86.263}, {"w": "o", "s": 86.6, "e": 86.688}, {"w": "asteroide", "s": 86.7, "e": 87.312}, {"w": "dos", "s": 87.325, "e": 87.55}, {"w": "dinossauros.", "s": 87.562, "e": 88.338}, {"w": "Você", "s": 89.2, "e": 89.525}, {"w": "espirra", "s": 89.537, "e": 90.012}, {"w": "pra", "s": 90.025, "e": 90.175}, {"w": "baixo", "s": 90.188, "e": 90.662}, {"w": "e", "s": 90.675, "e": 90.725}, {"w": "o", "s": 90.737, "e": 90.812}, {"w": "coice", "s": 90.825, "e": 91.175}, {"w": "te", "s": 91.188, "e": 91.287}, {"w": "joga", "s": 91.3, "e": 91.638}, {"w": "direto", "s": 91.65, "e": 92.05}, {"w": "pro", "s": 92.062, "e": 92.2}, {"w": "espaço.", "s": 92.213, "e": 92.763}, {"w": "Lá", "s": 93.625, "e": 93.875}, {"w": "de", "s": 93.888, "e": 94.025}, {"w": "cima,", "s": 94.037, "e": 94.438}, {"w": "você", "s": 94.763, "e": 95.05}, {"w": "vê", "s": 95.062, "e": 95.225}, {"w": "a", "s": 95.237, "e": 95.337}, {"w": "Terra", "s": 95.35, "e": 95.587}, {"w": "inteira", "s": 95.6, "e": 95.975}, {"w": "e", "s": 95.987, "e": 96.037}, {"w": "sente", "s": 96.05, "e": 96.388}, {"w": "a", "s": 96.4, "e": 96.438}, {"w": "coceira.", "s": 96.45, "e": 96.963}, {"w": "Tenta", "s": 97.825, "e": 98.138}, {"w": "virar", "s": 98.15, "e": 98.438}, {"w": "o", "s": 98.45, "e": 98.513}, {"w": "rosto.", "s": 98.525, "e": 98.988}, {"w": "Não", "s": 99.85, "e": 100.112}, {"w": "dá", "s": 100.125, "e": 100.275}, {"w": "tempo.", "s": 100.287, "e": 100.725}, {"w": "Espirro", "s": 101.588, "e": 102.062}, {"w": "cento", "s": 102.075, "e": 102.438}, {"w": "e", "s": 102.45, "e": 102.487}, {"w": "nove,", "s": 102.5, "e": 102.875}, {"w": "a", "s": 103.15, "e": 103.225}, {"w": "energia", "s": 103.237, "e": 103.775}, {"w": "pra", "s": 103.787, "e": 103.962}, {"w": "desmontar", "s": 103.975, "e": 104.537}, {"w": "o", "s": 104.55, "e": 104.587}, {"w": "planeta.", "s": 104.6, "e": 105.125}, {"w": "A", "s": 105.987, "e": 106.112}, {"w": "Terra", "s": 106.125, "e": 106.5}, {"w": "vira", "s": 106.513, "e": 106.737}, {"w": "uma", "s": 106.75, "e": 106.875}, {"w": "nuvem", "s": 106.888, "e": 107.25}, {"w": "de", "s": 107.263, "e": 107.4}, {"w": "pedra.", "s": 107.412, "e": 107.825}, {"w": "Seu", "s": 108.688, "e": 108.987}, {"w": "lenço", "s": 109.0, "e": 109.412}, {"w": "também", "s": 109.425, "e": 109.8}, {"w": "não", "s": 109.812, "e": 110.013}, {"w": "sobreviveu.", "s": 110.025, "e": 110.725}, {"w": "A", "s": 111.588, "e": 111.713}, {"w": "partir", "s": 111.725, "e": 112.125}, {"w": "daí,", "s": 112.138, "e": 112.5}, {"w": "você", "s": 112.812, "e": 113.112}, {"w": "vira", "s": 113.125, "e": 113.35}, {"w": "problema", "s": 113.362, "e": 113.862}, {"w": "do", "s": 113.875, "e": 113.975}, {"w": "Sistema", "s": 113.987, "e": 114.487}, {"w": "Solar.", "s": 114.5, "e": 114.9}, {"w": "No", "s": 115.763, "e": 115.925}, {"w": "cento", "s": 115.938, "e": 116.325}, {"w": "e", "s": 116.338, "e": 116.375}, {"w": "vinte", "s": 116.388, "e": 116.588}, {"w": "e", "s": 116.6, "e": 116.637}, {"w": "dois,", "s": 116.65, "e": 117.0}, {"w": "Júpiter.", "s": 117.112, "e": 117.638}, {"w": "No", "s": 118.5, "e": 118.662}, {"w": "cento", "s": 118.675, "e": 119.05}, {"w": "e", "s": 119.062, "e": 119.082}, {"w": "quarenta,", "s": 119.088, "e": 119.575}, {"w": "a", "s": 119.838, "e": 119.9}, {"w": "energia", "s": 119.912, "e": 120.45}, {"w": "pra", "s": 120.463, "e": 120.6}, {"w": "espalhar", "s": 120.612, "e": 121.037}, {"w": "o", "s": 121.05, "e": 121.112}, {"w": "próprio", "s": 121.125, "e": 121.537}, {"w": "Sol.", "s": 121.55, "e": 121.875}, {"w": "Você", "s": 122.737, "e": 123.075}, {"w": "fica", "s": 123.088, "e": 123.35}, {"w": "flutuando", "s": 123.362, "e": 123.888}, {"w": "no", "s": 123.9, "e": 123.963}, {"w": "escuro,", "s": 123.975, "e": 124.438}, {"w": "com", "s": 124.737, "e": 124.888}, {"w": "o", "s": 124.9, "e": 124.925}, {"w": "nariz", "s": 124.938, "e": 125.287}, {"w": "finalmente", "s": 125.3, "e": 125.825}, {"w": "limpo.", "s": 125.838, "e": 126.213}, {"w": "Aí", "s": 127.075, "e": 127.4}, {"w": "coça", "s": 127.412, "e": 127.8}, {"w": "de", "s": 127.812, "e": 127.925}, {"w": "novo.", "s": 127.938, "e": 128.325}, {"w": "E", "s": 129.188, "e": 129.3}, {"w": "não", "s": 129.312, "e": 129.55}, {"w": "sobrou", "s": 129.562, "e": 129.925}, {"w": "ninguém", "s": 129.938, "e": 130.35}, {"w": "pra", "s": 130.363, "e": 130.513}, {"w": "dizer", "s": 130.525, "e": 130.838}, {"w": "saúde.", "s": 130.85, "e": 131.45}];
export const STYLE = { bloom: 0.22, vignette: 0.16, progress: true, motionBlur: 0.6 };

// ======================= cenários e objetos =======================
const D = Math.PI / 180;
const put = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
const cache = {}; const once = (k, f) => cache[k] || (cache[k] = f());
const SIGN = REGISTRY.props.sign, CARRO = REGISTRY.props.carro, TREE = REGISTRY.props.tree, ROCK = REGISTRY.props.rock;

// avenida: cidade do kit + asfalto, faixa, calçada, meio-fio, postes, árvores e carros parados
function avenida(sp = {}) {
  const base = REGISTRY.scenes.city({ time: sp.time }), g = base.g;
  const road = put(plane(220, 10, lam(0x3a3a4a)), 0, 0.01, -7, -90 * D); g.add(road);
  for (let i = 0; i < 40; i++) g.add(put(plane(2.2, 0.18, basic(0xffd23c)), -60 + i * 3.4, 0.02, -7, -90 * D));
  for (let i = 0; i < 7; i++) g.add(put(plane(0.55, 8, basic(0xf2efe8)), 7 + i * 0.95, 0.021, -7, -90 * D));
  const walk = put(plane(220, 9, lam(0xffffff, { map: once('calc', () => speck('#d8d0c4', 'rgba(120,100,90,0.18)', { rep: [60, 3] })) })), 0, 0.015, 2.5, -90 * D); g.add(walk);
  g.add(put(box(220, 0.16, 0.3, 0xb8b0a8, 0.008), 0, 0.08, -2));
  for (const x of [-6, 5, 16]) { g.add(put(cyl(0.06, 0.08, 4.2, 0x5a5f74, 8, 0.008), x, 2.1, -1.6), put(box(0.9, 0.08, 0.12, 0x5a5f74, 0.006), x + 0.4, 4.2, -1.6), put(sph(0.14, 0xfff3b0, 10, 0.004), x + 0.8, 4.1, -1.6)); }
  for (const x of [-10, -3, 10]) { const t = TREE({ s: 0.9 }); t.position.set(x, 0, -1.3); g.add(t); }
  const cars = [];
  for (const [x, c] of [[-8, 0xd6252e], [-2.5, 0x3f8ae8], [3.5, 0xffd23c], [9.5, 0x4fb060], [15, 0xf2efe8]]) {
    const car = CARRO({ color: c }); car.position.set(x, 0, -4.2); g.add(car);
    const L = []; for (const dx of [-1.25, 1.25]) { const l = sph(0.13, dx < 0 ? 0xff3a2a : 0xffb020, 10, 0.004, { emissive: dx < 0 ? 0xff2010 : 0xffa000, emissiveIntensity: 1 }); l.position.set(x + dx, 0.75, -3.6); l.visible = false; g.add(l); L.push(l); }
    cars.push(L);
  }
  const bs = SIGN({ lines: ['PONTO'], bg: '#3f8ae8', color: '#ffffff', w: 0.8, post: 1.9 }); bs.position.set(12.5, 2.6, -1.7); g.add(bs);
  const up = base.update;
  return { ...base, update: (t, p) => { if (up) up(t, p); if (sp.alarm) cars.forEach((L, i) => L.forEach((l, j) => { l.visible = Math.floor(t * 7 + i * 0.5 + j) % 2 === 0; })); } };
}

// cratera: chão queimado, borda de pedras, tocos de prédio, céu de fumaça laranja
function cratera(sp = {}) {
  const g = new THREE.Group();
  g.add(put(plane(260, 260, lam(0x7a5238)), 0, 0, 0, -90 * D));
  g.add(put(new THREE.Mesh(new THREE.CircleGeometry(16, 40), lam(0x4a3024)), 0, 0.01, -2, -90 * D));
  g.add(put(new THREE.Mesh(new THREE.CircleGeometry(6, 32), lam(0x2e1e18)), 0, 0.02, -1, -90 * D));
  reseed(12); for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = 15 + rnd() * 3, k = ROCK({ r: 0.9 + rnd() * 1.6, color: rnd() > 0.5 ? 0x6a4a36 : 0x8a6a4a }); k.position.set(Math.cos(a) * r, 0, -2 + Math.sin(a) * r); k.scale.y = 1 + rnd(); g.add(k); }
  for (let i = 0; i < 12; i++) { const h = 1 + rnd() * 4, b = box(2 + rnd() * 2, h, 2, 0x3a3446, 0.02); b.position.set(-40 + i * 7 + rnd() * 3, h / 2, -36 - rnd() * 10); b.rotation.z = (rnd() - 0.5) * 0.3; g.add(b); }
  return { g, sky: sky([[0, '#3a2a40'], [0.45, '#a8523a'], [0.8, '#e88a3a'], [1, '#ffc070']], { clouds: 4, cloudColor: 'rgba(80,60,70,0.55)' }), light: { amb: 0xffc8a0, ambI: 0.85, key: 0xffa060, keyI: 1.2, pos: [4, 6, 6] } };
}

// cosmos: só estrelas (sp.dark = quase preto, poucas estrelas)
function cosmos(sp = {}) {
  const g = new THREE.Group();
  const s = sp.dark ? sky([[0, '#020208'], [1, '#080a1c']], { stars: 90, starsTo: 1 }) : sky([[0, '#03040f'], [0.65, '#0c1448'], [1, '#22307a']], { stars: 360, starsTo: 1 });
  return { g, sky: s, light: { amb: 0xd8e0ff, ambI: 1.0, key: 0xfff0d8, keyI: 1.0, pos: [6, 4, 8] } };
}

const P = {};
// planeta: 'earth' | 'jupiter' | 'sun'; o.breakAt (s) = se desfaz em pedaços que voam
const pTex = (kind) => once('pl' + kind, () => tex(512, 256, (c, w, h) => {
  reseed(kind.length * 7);
  if (kind === 'earth') { c.fillStyle = '#3f8ae8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = '#4fb060'; c.beginPath(); c.ellipse(rnd() * w, 30 + rnd() * (h - 60), 20 + rnd() * 50, 10 + rnd() * 28, rnd() * 3, 0, 7); c.fill(); } for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 16 + rnd() * 40, 4 + rnd() * 8, 0, 0, 7); c.fill(); } c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14); }
  else if (kind === 'jupiter') { const cols = ['#e8c89a', '#c8885a', '#f2e0c0', '#b8704a', '#e8d0a8', '#a8603a']; for (let y = 0; y < h; y += 16) { c.fillStyle = cols[(y / 16) % cols.length]; c.fillRect(0, y, w, 16); } c.fillStyle = '#c84a2a'; c.beginPath(); c.ellipse(w * 0.6, h * 0.62, 34, 16, 0, 0, 7); c.fill(); }
  else { c.fillStyle = '#ffb020'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = rnd() > 0.5 ? '#ffe060' : '#ff8a10'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 4 + rnd() * 12, 0, 7); c.fill(); } }
}));
const halo = once.bind(null, 'halo', () => tex(256, 256, (c, w) => { const gr = c.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(255,220,120,0.9)'); gr.addColorStop(0.5, 'rgba(255,160,40,0.35)'); gr.addColorStop(1, 'rgba(255,120,20,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }));
P.planeta = (o = {}) => {
  const g = new THREE.Group(), r = o.r || 3, kind = o.kind || 'earth', sun = kind === 'sun';
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20), sun ? basic(0xffffff, { map: pTex(kind) }) : lam(0xffffff, { map: pTex(kind) }));
  if (!sun) ink(ball, 0.02 / r * 3); g.add(ball);
  let glow = null; if (sun || kind === 'earth') { glow = new THREE.Mesh(new THREE.PlaneGeometry(r * (sun ? 4.2 : 2.6), r * (sun ? 4.2 : 2.6)), new THREE.MeshBasicMaterial({ map: sun ? halo() : once('eh', () => tex(256, 256, (c, w) => { const gr = c.createRadialGradient(128, 128, 90, 128, 128, 128); gr.addColorStop(0, 'rgba(140,210,255,0.6)'); gr.addColorStop(1, 'rgba(140,210,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); })), transparent: true, depthWrite: false, blending: sun ? THREE.AdditiveBlending : THREE.NormalBlending })); glow.position.z = -r * 0.2; g.add(glow); }
  const ch = []; const cc = sun ? [0xffe060, 0xffa020, 0xff7010] : kind === 'jupiter' ? [0xe8c89a, 0xc8885a, 0xb8704a] : [0x8a6a4a, 0x4fb060, 0x6a5a5a, 0x3f8ae8];
  reseed(r * 13 | 0); for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * (0.08 + rnd() * 0.14), 0), sun ? basic(cc[i % cc.length]) : lam(cc[i % cc.length], { flatShading: true })); if (!sun) ink(m, 0.01); const u = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u); m.userData.d = new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a)); m.userData.v = 0.6 + rnd() * 1.4; m.userData.sp = [rnd() * 4, rnd() * 4]; m.visible = false; g.add(m); ch.push(m); }
  g.userData.anchors = { center: new THREE.Vector3(0, 0, r), top: new THREE.Vector3(0, r, 0) };
  g.userData.update = (t) => {
    ball.rotation.y = t * (o.spin ?? 0.15);
    const at = o.breakAt ?? 1e9, k = t - at;
    if (k < 0) { const sh = k > -0.35 ? (0.35 + k) * 0.08 * r : 0; ball.position.set(Math.sin(t * 90) * sh, Math.cos(t * 77) * sh, 0); return; }
    ball.visible = false; if (glow) glow.material.opacity = Math.max(0, 1 - k * 1.5);
    const e = 1 - Math.exp(-k * 1.6);
    ch.forEach((m) => { m.visible = true; const d = r * (0.5 + m.userData.v * e * 3.2); m.position.copy(m.userData.d).multiplyScalar(d); m.rotation.set(k * m.userData.sp[0], k * m.userData.sp[1], 0); m.scale.setScalar(Math.max(0.05, 1 - k * (sun ? 0.5 : 0.15))); });
  };
  return g;
};
// carrinho de pipoca; o.burstAt = explode em chuva de pipoca (função pura de t)
P.pipoca = (o = {}) => {
  const g = new THREE.Group(), body = new THREE.Group();
  const st = once('pst', () => tex(128, 64, (c, w, h) => { for (let x = 0; x < w; x += 16) { c.fillStyle = (x / 16) % 2 ? '#ffffff' : '#d6252e'; c.fillRect(x, 0, 16, h); } }));
  body.add(put(box(1.3, 0.7, 0.75, lam(0xffffff, { map: st }), 0.012), 0, 0.75, 0));
  body.add(put(box(1.1, 0.6, 0.65, lam(0xfff6d0, { transparent: true, opacity: 0.55 }), 0.008), 0, 1.4, 0));
  reseed(3); for (let i = 0; i < 26; i++) body.add(put(sph(0.06, 0xfff4d8, 8, 0.004), (rnd() - 0.5) * 0.9, 1.15 + rnd() * 0.25, (rnd() - 0.5) * 0.5));
  for (const x of [-0.45, 0.45]) { const w = cyl(0.17, 0.17, 0.08, 0x231a38, 14, 0.006); w.rotation.x = 90 * D; w.position.set(x, 0.18, 0.38); body.add(w); }
  body.add(put(cyl(0.03, 0.03, 1.3, 0x8f96aa, 8, 0.004), 0.5, 2.1, 0));
  const um = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.4, 8), lam(0xffffff, { map: st })); ink(um, 0.01); um.position.set(0.5, 2.8, 0); body.add(um);
  body.add(put(SIGN({ lines: ['PIPOCA'], bg: '#ffd23c', color: '#d6252e', post: false, w: 0.9 }), 0, 0.78, 0.39));
  g.add(body);
  const ks = []; reseed(8); for (let i = 0; i < 90; i++) { const m = sph(0.07 + rnd() * 0.04, i % 7 ? 0xfff4d8 : 0xffd060, 8, 0.004); m.userData.v = [(rnd() - 0.5) * 6, 5 + rnd() * 6, (rnd() - 0.3) * 4]; m.userData.dl = rnd() * 0.12; m.visible = false; g.add(m); ks.push(m); }
  g.userData.anchors = { top: new THREE.Vector3(0, 1.4, 0.3) };
  g.userData.update = (t) => {
    const at = o.burstAt ?? 1e9, k = t - at; body.visible = k < 0;
    ks.forEach((m) => { const kk = k - m.userData.dl; m.visible = kk >= 0; if (kk < 0) return; const [vx, vy, vz] = m.userData.v, y = 1.3 + vy * kk - 4.9 * kk * kk * 0.6; m.position.set(vx * kk * 0.7, Math.max(0.06, y), vz * kk * 0.7); });
  };
  return g;
};
// ônibus azul com passageiros nas janelas
P.onibus = (o = {}) => {
  const g = new THREE.Group(); g.add(put(box(7, 2.4, 2.4, 0x2a7ad8, 0.016), 0, 1.6, 0), put(box(7.02, 0.3, 2.42, 0xf2efe8, 0.006), 0, 1.0, 0), put(box(7.02, 0.18, 2.42, 0xffd23c, 0.006), 0, 2.85, 0));
  for (let i = 0; i < 6; i++) { const x = -2.8 + i * 1.05; g.add(put(plane(0.85, 0.8, basic(0xbfe6ff)), x, 2.05, 1.21)); g.add(put(sph(0.2, 0xf3ebe1, 12, 0.006), x, 1.95, 1.0)); g.add(put(sph(0.035, 0x231a38, 6, 0), x - 0.07, 2.0, 1.2), put(sph(0.035, 0x231a38, 6, 0), x + 0.07, 2.0, 1.2)); }
  for (const x of [-2.4, 2.4]) { const w = cyl(0.45, 0.45, 0.3, 0x231a38, 16, 0.008); w.rotation.x = 90 * D; w.position.set(x, 0.45, 1.1); g.add(w); }
  g.add(put(SIGN({ lines: ['CENTRO'], bg: '#231a38', color: '#ffd23c', post: false, w: 1.4 }), 2.6, 2.62, 1.22));
  return g;
};
// maçã
P.maca = () => { const g = new THREE.Group(); const m = sph(0.16, 0xd6252e, 16, 0.008); m.scale.y = 0.92; g.add(m, put(cyl(0.012, 0.012, 0.1, 0x6a3a1e, 6, 0), 0, 0.17, 0)); const l = sph(0.05, 0x4fb060, 8, 0.004); l.scale.set(1.6, 0.4, 0.8); l.position.set(0.06, 0.2, 0); g.add(l); return g; };
// lenço de papel solto
P.lenco = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3, 3, 3), lam(0xffffff, { side: THREE.DoubleSide })); ink(m, 0.004); m.rotation.set(0.4, 0.3, 0.2); g.add(m); g.userData.update = (t) => { g.rotation.z = t * 1.4; g.rotation.x = Math.sin(t * 2) * 0.6; }; return g; };

export const EXTRA = { props: P, scenes: { avenida, cratera, cosmos } };

// ======================= cortes (pelo índice da palavra) =======================
const F = (i) => Math.round(WORDS[i].s * 30);
const CI = { gancho: 0, dobro: 9, nariz: 14, cocar: 20, primeiro: 25, joule: 29, nuvem: 37, saude: 43, rinite: 48, donna: 53, espirrou: 58, menos: 67,
  decimo: 73, bala: 82, pipoca: 85, vigesimo: 93, carro: 98, onibus: 106, dentro: 114, engana: 118, folha: 120, quarenta: 125, t33: 133, tnt: 137,
  alarmes: 141, segurar: 150, piora: 153, tsar: 157, bomba: 166, cratera: 172, felizmente: 177, infelizmente: 181, continua: 184, fundo: 193,
  asteroide: 197, espirra: 203, coice: 209, espaco: 215, sente: 223, virar: 227, naoda: 231, t109: 234, energia: 238, planeta: 244, lenco: 251,
  sistema: 256, jupiter: 265, sol: 272, espalhar: 276, escuro: 283, limpo: 288, coca: 293, saude2: 297 };
const CUT = {}; for (const k in CI) CUT[k] = CI[k] === 0 ? 0 : F(CI[k]) - 2;
const K = Object.keys(CUT), A = (k) => CUT[k], B = (k) => (K.indexOf(k) + 1 < K.length ? CUT[K[K.indexOf(k) + 1]] - 1 : TOTAL - 1);
const T = (k, i) => +((F(i) - CUT[k]) / 30).toFixed(2);
const Y = '#ffd23c', RED = '#ff4a3a', SNOT = '#dff6ff';
const ZE = { tie: true, hair: 'tuft' };
const ze = (pos, anim, p = {}, extra = {}) => ({ type: 'bean', opts: { ...ZE, ...(extra.opts || {}) }, pos, anim, ...extra, p: { ...p }, opts: { ...ZE, ...(extra.opts || {}) } });
const PED = { outfit: 'green', hair: 'short', hairColor: '#4a3020' }, DONNA = { outfit: 'red', hair: 'long', hairColor: '#8a4a26' }, PIPO = { outfit: 'white', hat: 'cap', hatColor: '#d6252e', beard: true };
const AV = { type: 'avenida' }, CR = { type: 'cratera' }, CO = { type: 'cosmos' };
const shot = (id, o) => ({ id, a: A(id), b: B(id), ...o });
const BP = { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true };
const HOOKCAM = { pos: [0.35, 1.42, 3.2], look: [0, 1.22, 0], fov: 42 };

// ---- espirro: inspira (raise) → ATCHIM (spread) → pose depois; pow 1..10 escala efeitos e tremor ----
export const CUES = { SNEEZES: [], BOOMS: [], ALARMS: [], RISE: [], CRUMBLE: [] };
const abs = (id, at) => +(A(id) / 30 + at).toFixed(3);
const sneezer = (id, pos, sAt, pow, after = { anim: 'stand', p: { eyes: 'lids', mouth: 'flat' } }, extra = {}) => {
  CUES.SNEEZES.push([abs(id, sAt), pow]);
  const turn = extra.turn ?? 0.55;
  return ze(pos, 'raise', { eyes: 'squint', mouth: 'o', brow: -0.4, look: [turn * 0.6, 0.6], turn, tilt: -8, ...(extra.p0 || {}) }, {
    seq: [{ at: sAt, anim: 'spread', p: { eyes: 'closed', mouth: 'scream', brow: 0.6, turn, tilt: 14 } }, { at: sAt + 0.55, anim: after.anim, p: { turn: turn * 0.5, ...after.p } }, ...(extra.seq || [])],
    deform: [{ at: Math.max(0, sAt - 0.4), type: 'stretch', amp: 0.14 }, { at: sAt, type: 'recoil', amp: Math.min(0.32, 0.14 + pow * 0.02) }],
    ...(extra.actor || {}) });
};
const sneezeFx = (sAt, pow, side = 1) => {
  const m = { actor: 0, name: 'mouth', off: [0.18 * side, 0] }, f = [
    { type: 'smoke', at: sAt, anchor: m, size: 0.35 + pow * 0.12, color: '#ffffff' },
    { type: 'splash', at: sAt, anchor: m, size: 0.3 + pow * 0.1, color: SNOT, frames: 18 },
    { type: 'shock', at: sAt, anchor: { actor: 0, name: 'face' }, size: 0.6 + pow * 0.15, color: '#ffffff' }];
  if (pow >= 3) f.push({ type: 'impact', at: sAt, anchor: { actor: 0, name: 'mouth', off: [0.75 * side, -0.05] }, size: Math.min(0.75, 0.3 + pow * 0.05) });
  if (pow >= 5) f.push({ type: 'explosion', at: sAt + 0.03, anchor: { actor: 0, name: 'mouth', off: [1.1 * side, 0.1] }, size: Math.min(0.6, 0.3 + pow * 0.04), frames: 20 });
  return f;
};
const sneezeCam = (sAt, pow) => ({ impacts: [{ at: sAt, amp: Math.min(0.1, 0.012 + pow * 0.009), roll: pow > 4 ? 3 : 0 }], punch: { at: sAt, scale: 1.08 + Math.min(0.3, pow * 0.03), hold: 0.25, release: 8 } });

// ======================= diagramas 2D =======================
const txt = (g, api, t, x, y, size, col = '#fff', align = 'center') => { g.font = `${size}px ${api.FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = '#141a48'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
// barras que dobram: 1 2 4 8 16 32, uma a cada `step` s
const pDobra = (at = 0.2, step = 0.22) => (g, api) => { const { W, H, t } = api, base = H * 0.62, top = H * 0.18, n = 6, bw = 110, gap = 34, x0 = W / 2 - (n * bw + (n - 1) * gap) / 2;
  g.lineJoin = 'round'; for (let i = 0; i < n; i++) { const k = api.clamp((t - at - i * step) / 0.25); if (k <= 0) continue; const v = 2 ** i, h = (base - top) * v / 32 * api.ease.out(k), x = x0 + i * (bw + gap);
    g.fillStyle = i === n - 1 ? RED : i > 3 ? '#ff9a30' : Y; g.strokeStyle = '#141a48'; g.lineWidth = 10; g.beginPath(); g.roundRect(x, base - Math.max(8, h), bw, Math.max(8, h), 14); g.fill(); g.stroke();
    txt(g, api, v + '×', x + bw / 2, base + 70, 56, '#fff'); }
  g.strokeStyle = '#eaf7ff'; g.lineWidth = 8; g.beginPath(); g.moveTo(x0 - 30, base); g.lineTo(W - x0 + 30, base); g.stroke(); };
// folha dobrando até a Lua (altura em escala log; rótulo com a espessura real)
const thick = (n) => { const mm = 0.1 * 2 ** n; if (mm < 10) return mm.toFixed(1).replace('.', ',') + ' mm'; if (mm < 1000) return Math.round(mm / 10) + ' cm'; if (mm < 1e6) return Math.round(mm / 1000) + ' m'; const km = mm / 1e6; return km < 1000 ? Math.round(km) + ' km' : Math.round(km / 1000) + ' mil km'; };
const pFolha = (n0, n1, at, dur) => (g, api) => { const { W, H, t } = api, k = api.ease.inOut(api.clamp((t - at) / dur)), n = Math.round(api.lerp(n0, n1, k)), bot = H * 0.7, top = H * 0.2, x = W * 0.42;
  g.fillStyle = '#4fb060'; g.strokeStyle = '#141a48'; g.lineWidth = 12; g.beginPath(); g.ellipse(W / 2, bot + 420, W * 0.9, 440, 0, Math.PI, 2 * Math.PI); g.fill(); g.stroke();
  const mk = api.clamp((n - 36) / 6), mr = 110; g.globalAlpha = 0.35 + 0.65 * mk; g.fillStyle = '#eef0f6'; g.beginPath(); g.arc(W * 0.42, top - 30, mr, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#c8ccd8'; for (const [dx, dy, r] of [[-40, -20, 22], [30, 30, 16], [20, -50, 12]]) { g.beginPath(); g.arc(W * 0.42 + dx, top - 30 + dy, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  txt(g, api, 'LUA', W * 0.42 - mr - 40, top - 30, 54, '#eaf7ff', 'right');
  const h = (bot - top) * (n / 42); g.fillStyle = '#ffffff'; g.lineWidth = 8; g.beginPath(); g.rect(x - 34, bot - Math.max(10, h), 68, Math.max(10, h)); g.fill(); g.stroke();
  for (let i = 1; i < Math.min(n, 14); i++) { const yy = bot - (h / Math.min(n, 14)) * i; g.strokeStyle = '#9aa8c8'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 30, yy); g.lineTo(x + 30, yy); g.stroke(); }
  txt(g, api, n + ' DOBRAS', W * 0.5 + 60, bot - Math.max(10, h) + 10, 64, Y, 'left'); txt(g, api, thick(n), W * 0.5 + 60, bot - Math.max(10, h) + 85, 52, '#fff', 'left'); };
// sistema solar: planetas em órbita; o 3º virou poeira, carinha do herói no lugar
const pSistema = (g, api) => { const { W, H, t } = api, cx = W / 2, cy = H * 0.42;
  g.fillStyle = '#ffb020'; g.strokeStyle = '#141a48'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, 70, 0, 7); g.fill(); g.stroke();
  const pl = [[120, 14, '#c8b8a8', 1.6], [175, 20, '#f0c080', 1.2], [240, 0, null, 1.0], [300, 16, '#e0603a', 0.8], [390, 46, '#e8c89a', 0.45], [470, 38, '#e8d8a0', 0.33]];
  pl.forEach(([r, s, c, w], i) => { g.strokeStyle = 'rgba(234,247,255,0.35)'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, r, r * 0.55, 0, 0, 7); g.stroke(); const a = t * w + i * 1.7, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.55;
    if (c) { g.fillStyle = c; g.strokeStyle = '#141a48'; g.lineWidth = 8; g.beginPath(); g.arc(px, py, s, 0, 7); g.fill(); g.stroke(); }
    else { for (let k = 0; k < 40; k++) { const b = a + (k - 20) * 0.03, rr = r + Math.sin(k * 7.3) * 10; g.fillStyle = '#8a7a6a'; g.beginPath(); g.arc(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr * 0.55, 4, 0, 7); g.fill(); }
      g.fillStyle = '#f3ebe1'; g.strokeStyle = '#231a38'; g.lineWidth = 7; g.beginPath(); g.ellipse(px, py - 6, 30, 34, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#231a38'; g.beginPath(); g.arc(px - 10, py - 10, 4.5, 0, 7); g.arc(px + 10, py - 10, 4.5, 0, 7); g.fill();
      txt(g, api, '!', px + 46, py - 50, 70, RED); } });
  txt(g, api, 'VOCÊ', cx, cy + 330, 60, Y); };

// ======================= HUD =======================
const cnt = (id, from, to, o = {}) => ({ a: A(id) + (o.d ?? 2), b: o.b ?? B(id), from, to, frames: o.frames ?? 14, curve: 'out', prefix: 'ESPIRRO Nº ', y: o.y ?? 0.065, size: o.size ?? 84, endColor: o.end ?? Y });
const en = (id, at, text, o = {}) => ({ a: A(id) + Math.round(at * 30), b: o.b ?? B(id), text, x: 0.5, y: o.y ?? 0.17, size: o.size ?? 110, rot: o.rot ?? -7, bg: o.bg });
export const HUD = { captions: true,
  caption: { size: 78, emph: /^(dobro|nariz|coçar|joule,?|maçã\.?|oito|metros,?|saúde[.,]?|rinite\.?|Donna|Griffiths,?|novecentos|setenta|seis|dias|décimo|bala|pistola\.?|pipoca\.?|vigésimo|primeiro,?|carro|cento|trinta|ré,?|quarenta|duas|Lua\.?|três,?|tonelada|dinamite\.?|alarmes|segurar\.?|piora|cinquenta|nove,?|Tsar|Bomba,?|cratera\.?|indestrutível\.?|Infelizmente,?|Felizmente,?|lenço|oitenta,?|asteroide|dinossauros\.?|coice|espaço\.?|Terra|coceira\.?|planeta\.?|pedra\.?|sobreviveu\.?|Júpiter\.?|vinte|Sol\.?|limpo\.?|coça|ninguém)$/i },
  titles: [
    { a: 3, b: B('dobro'), text: 'ESPIRRO ×2', sub: 'A CADA VEZ?', y: 0.08, size: 116, subSize: 66 },
    { a: A('donna') + 4, b: B('espirrou'), text: 'DONNA GRIFFITHS', sub: 'RECORDE MUNDIAL', y: 0.08, size: 90, subSize: 50 },
    { a: A('bomba') + 2, b: B('bomba'), text: 'TSAR BOMBA', sub: '50 MEGATONS · 1961', y: 0.08, size: 110, subSize: 50 },
    { a: A('sistema') + 4, b: B('sistema'), text: 'SISTEMA SOLAR', sub: 'TEMOS UM PROBLEMA', y: 0.08, size: 100, subSize: 50 },
  ],
  boxes: [
    { a: F(44) - 2, b: B('saude'), anchor: { actor: 1, name: 'head' }, dy: -170, tail: true, k: 1.3, lines: [{ t: 'SAÚDE!', s: 58, c: Y }] },
    { a: F(46) - 1, b: B('saude'), anchor: { actor: 0, name: 'head' }, dy: -170, tail: true, k: 1.3, lines: [{ t: 'VALEU!', s: 52 }] },
    { a: F(69) - 2, b: B('menos'), x: 0.5, y: 0.12, lines: [{ t: 'VOCÊ:', s: 44 }, { t: 'BEM MENOS', s: 66, c: Y }] },
    { a: F(155) - 2, b: B('piora'), x: 0.5, y: 0.12, lines: [{ t: 'SEGURAR', s: 46 }, { t: 'PIORA TUDO', s: 66, c: RED }] },
    { a: F(240) - 2, b: B('energia'), x: 0.5, y: 0.13, lines: [{ t: 'ENERGIA PRA', s: 44 }, { t: 'DESMONTAR A TERRA', s: 56, c: Y }] },
    { a: F(278) - 2, b: B('espalhar'), x: 0.5, y: 0.13, lines: [{ t: 'ENERGIA PRA', s: 44 }, { t: 'ESPALHAR O SOL', s: 60, c: Y }] },
    { a: F(299) - 2, b: B('saude2'), anchor: { actor: 0, name: 'head' }, dy: -190, tail: true, k: 1.3, lines: [{ t: 'SAÚDE...?', s: 54, c: Y }] },
  ],
  counters: [],
  numbers: [
    cnt('primeiro', 0, 1, { frames: 6 }), cnt('joule', 1, 1, { frames: 1 }),
    { a: F(30) - 2, b: B('joule'), from: 0, to: 1, frames: 16, curve: 'out', suffix: ' J', label: 'ESPIRRO NORMAL', y: 0.14, size: 200, endColor: Y },
    { a: F(41) - 2, b: B('nuvem'), from: 0, to: 8, frames: 22, curve: 'out', suffix: ' m', label: 'ALCANCE', y: 0.13, size: 180, endColor: Y },
    { a: A('espirrou') + 3, b: B('espirrou'), from: 0, to: 976, frames: 40, curve: 'out', suffix: ' DIAS', label: 'ESPIRRANDO SEM PARAR', y: 0.2, size: 170, endColor: Y },
    cnt('decimo', 1, 10), cnt('bala', 10, 10, { frames: 1 }),
    { a: F(82) - 2, b: B('bala'), from: 1, to: 512, frames: 20, curve: 'out', suffix: ' J', label: '= BALA DE PISTOLA', y: 0.15, size: 190, endColor: RED },
    cnt('vigesimo', 10, 21), cnt('carro', 21, 21, { frames: 1 }),
    { a: F(101) - 2, b: B('carro'), from: 0, to: 130, frames: 22, curve: 'out', suffix: ' km/h', label: 'CARRO BATENDO', y: 0.15, size: 170, endColor: RED },
    cnt('t33', 21, 33), cnt('tnt', 33, 33, { frames: 1 }),
    cnt('tsar', 33, 59, { end: RED }),
    cnt('asteroide', 59, 80, { end: RED }),
    cnt('t109', 80, 109, { end: RED }), cnt('energia', 109, 109, { frames: 1, end: RED }),
    { a: F(268) - 2, b: B('jupiter'), from: 109, to: 122, frames: 14, curve: 'out', prefix: 'ESPIRRO Nº ', y: 0.065, size: 84, endColor: RED },
    { a: F(273) - 2, b: B('espalhar'), from: 122, to: 140, frames: 14, curve: 'out', prefix: 'ESPIRRO Nº ', y: 0.065, size: 84, endColor: RED },
  ],
  stamps: [
    en('rinite', T('rinite', 52), 'RINITE', { bg: '#1f8a4a', y: 0.2 }),
    en('pipoca', T('pipoca', 89), 'POC!', { size: 150, rot: 8, bg: '#e0a020' }),
    en('dentro', T('dentro', 115), 'DE RÉ', { size: 140, rot: -6, bg: '#2a7ad8' }),
    en('tnt', T('tnt', 138) - 0.1, '1 TONELADA DE TNT', { size: 92, rot: -6 }),
    en('felizmente', T('felizmente', 180), 'INDESTRUTÍVEL', { size: 110, bg: '#1f8a4a', y: 0.16 }),
    en('infelizmente', T('infelizmente', 182), 'SÓ VOCÊ', { size: 150, rot: 6, bg: '#d6252e', y: 0.16 }),
    en('lenco', T('lenco', 254), 'RIP LENÇO', { size: 130, rot: -8, bg: '#1a1e3a', y: 0.16 }),
    en('jupiter', T('jupiter', 271), 'JÚPITER', { size: 140, rot: -6, bg: '#c8703a', y: 0.16 }),
  ],
  cards: [],
};

// ======================= planos =======================
const SHOTS0 = [
  // 0–3 s: close na calçada, nariz tremendo, título-pergunta e "?"
  shot('gancho', { scene: AV, bgBlur: 3, captionY: 0.76,
    actors: [ze([0, 0, 0], 'stand', { eyes: 'big', mouth: 'wobble', brow: -0.5, look: [0, -0.4], blush: true }, { seq: [{ at: T('gancho', 9), anim: 'raise', p: { eyes: 'squint', mouth: 'o', brow: -0.6, tilt: -8, look: [0.2, 0.6], blush: true } }], deform: [{ at: T('gancho', 9), type: 'stretch' }] })],
    vfx: [{ type: 'emote', at: 0.35, text: '?', anchor: { actor: 0, name: 'head', off: [0.45, -0.05] }, dur: 1.3 }, { type: 'shock', at: T('gancho', 9), anchor: { actor: 0, name: 'face' }, size: 0.6 }],
    cam: { from: HOOKCAM, slowPush: true, punch: { at: T('gancho', 9), scale: 1.2, hold: 0.5, release: 9 } } }),
  shot('dobro', { scene: 'blueprint', transition: 'zoomIn', captionY: 0.8, paint: pDobra(0.15, 0.22), cam: { ...BP, shake: 0.004 } }),
  // andando na calçada; o nariz começa a coçar
  shot('nariz', { scene: AV, transition: 'whip', actors: [ze([-2.2, 0, 0.4], 'walk', { eyes: 'dot', mouth: 'smile', hold: { R: 'phone' } }, { move: [1.2, 0, 0.4], ease: 'linear' }), { type: 'bean', opts: PED, pos: [3.5, 0, -0.6], anim: 'walk', p: { eyes: 'dot', mouth: 'flat' }, move: [1.5, 0, -0.6], ease: 'linear' }],
    cam: { from: { pos: [-1.6, 1.4, 6.2], look: [-1.2, 1.1, 0], fov: 46 }, follow: { actor: 0, y: 1.1, lag: 0.12, truck: 1 } } }),
  shot('cocar', { scene: AV, bgBlur: [0, 5], actors: [ze([0, 0, 0], 'stand', { eyes: 'dot', mouth: 'flat', look: [0, -0.6], hold: { R: 'phone' } }, { seq: [{ at: T('cocar', 20), anim: 'stand', p: { eyes: 'squint', mouth: 'wobble', brow: -0.6, look: [0, -0.7], hold: { R: 'phone' } } }], deform: [{ at: T('cocar', 20), type: 'jelly', amp: 0.12 }] })],
    vfx: [{ type: 'emote', at: T('cocar', 20), text: '!', color: RED, anchor: { actor: 0, name: 'head' }, dur: 1.0 }, { type: 'glint', at: T('cocar', 21), repeat: 0.4, anchor: { actor: 0, name: 'face' }, size: 0.5 }],
    cam: { keys: [{ at: 0, pos: [0.2, 1.35, 4.4], look: [0, 1.15, 0], fov: 44, ease: 'linear' }, { at: 1.5, pos: [0.1, 1.38, 2.3], look: [0, 1.3, 0], fov: 40, roll: -3, ease: 'out' }] } }),
  // 1º espirro: fofinho
  shot('primeiro', { scene: AV, transition: 'flash', actors: [sneezer('primeiro', [0, 0, 0], T('primeiro', 27), 1, { anim: 'stand', p: { eyes: 'happy', mouth: 'smile' } })],
    vfx: sneezeFx(T('primeiro', 27), 1), cam: { from: { pos: [-0.6, 1.4, 4.6], look: [0, 1.15, 0], fov: 44 }, to: { pos: [-0.3, 1.4, 4.1], look: [0, 1.15, 0], fov: 44 }, ...sneezeCam(T('primeiro', 27), 1) } }),
  shot('joule', { scene: { type: 'warm' }, transition: 'whip', actors: [ze([-0.8, 0, 0], 'pointUp', { eyes: 'big', mouth: 'smile', turn: 0.5, look: [0.5, 0.6] }, { seq: [{ at: T('joule', 34), anim: 'cheer', p: { eyes: 'happy', mouth: 'grin' } }] })],
    props: [{ type: 'maca', pos: [0.7, 0.9, 0.2], scale: 1.6, path: [{ at: T('joule', 34) - 0.1, pos: [0.7, 0.9, 0.2] }, { at: T('joule', 34) + 0.7, pos: [0.7, 1.9, 0.2], ease: 'out' }] }],
    vfx: [{ type: 'arrow', at: T('joule', 34), anchor: [1.25, 0.9, 0.2], to: [1.25, 1.9, 0.2], color: Y }, { type: 'glint', at: T('joule', 35) + 0.4, anchor: [0.7, 1.95, 0.3], size: 1 }],
    cam: { from: { pos: [0, 1.35, 4.6], look: [0, 1.15, 0], fov: 44 }, orbit: { deg: 14, around: [0, 1.1, 0] } } }),
  // a nuvem de 8 m (o espirro anterior visto de lado), pedestre atravessando a nuvem
  shot('nuvem', { scene: AV, transition: 'whip', actors: [ze([-2.6, 0, 0], 'stand', { eyes: 'happy', mouth: 'smile', turn: 0.7 })],
    vfx: [0, 0.25, 0.5, 0.75, 1.0].map((d, i) => ({ type: 'smoke', at: 0.1 + d * 0.6, anchor: [-2.0 + i * 1.3, 1.3 - i * 0.05, 0.2], size: 0.7 + i * 0.25, color: '#ffffff' })).concat([{ type: 'arrow', at: T('nuvem', 41) - 0.1, anchor: [-2.0, 0.4, 0.5], to: [4.0, 0.4, 0.5], color: Y }]),
    cam: { from: { pos: [0.4, 1.6, 9.0], look: [0.4, 1.1, 0], fov: 46 }, to: { pos: [0.8, 1.5, 8.2], look: [0.6, 1.1, 0], fov: 46 } } }),
  shot('saude', { scene: AV, actors: [ze([-0.9, 0, 0], 'stand', { eyes: 'dot', mouth: 'smile', turn: 0.4 }, { seq: [{ at: T('saude', 46), anim: 'wave', p: { eyes: 'happy', mouth: 'grin', turn: 0.4 } }] }),
      { type: 'bean', opts: PED, pos: [1.0, 0, 0.2], anim: 'stand', p: { eyes: 'dot', mouth: 'flat', turn: -0.5 }, seq: [{ at: T('saude', 45) - 0.15, anim: 'raise', p: { eyes: 'happy', mouth: 'open', turn: -0.5 } }] }],
    cam: { from: { pos: [0, 1.4, 4.8], look: [0, 1.15, 0], fov: 44 }, slowPush: true } }),
  shot('rinite', { scene: AV, transition: 'flash', bgBlur: 3, actors: [ze([0, 0, 0], 'stand', { eyes: 'big', mouth: 'o', look: [0, -0.6] }, { seq: [{ at: T('rinite', 52) - 0.1, anim: 'facepalm', p: { eyes: 'line', mouth: 'frown', blush: true } }], deform: [{ at: T('rinite', 52), type: 'squash' }] })],
    cam: { from: { pos: [0.3, 1.4, 3.2], look: [0, 1.25, 0], fov: 42 }, punch: { at: T('rinite', 52), scale: 1.18, hold: 0.3, release: 8 } } }),
  // Donna Griffiths espirrando sem parar
  shot('donna', { scene: { type: 'cool' }, transition: 'whip', actors: [{ type: 'bean', opts: DONNA, pos: [0, 0, 0], anim: 'stand', p: { eyes: 'squint', mouth: 'o', brow: -0.4, hold: { R: 'paper' } }, seq: [0.5, 1.1, 1.7, 2.3].flatMap((t) => [{ at: t, anim: 'spread', p: { eyes: 'closed', mouth: 'scream', tilt: 12, hold: { R: 'paper' } } }, { at: t + 0.3, anim: 'raise', p: { eyes: 'squint', mouth: 'o', tilt: -6, hold: { R: 'paper' } } }]), deform: [0.5, 1.1, 1.7, 2.3].map((t) => ({ at: t, type: 'recoil', amp: 0.18 })) }],
    vfx: [{ type: 'smoke', at: 0.5, repeat: 0.6, anchor: { actor: 0, name: 'mouth', off: [0.2, 0] }, size: 0.5, color: '#ffffff' }],
    cam: { from: { pos: [0, 1.35, 4.4], look: [0, 1.15, 0], fov: 44 }, slowPush: true, impacts: [0.5, 1.1, 1.7, 2.3].map((at) => ({ at, amp: 0.02 })) } }),
  shot('espirrou', { scene: { type: 'cool' }, actors: [{ type: 'bean', opts: DONNA, pos: [0, 0, 0], anim: 'tired', p: { eyes: 'lids', mouth: 'wobble', blush: true, hold: { R: 'paper' } }, seq: [0.6, 1.4, 2.2, 3.0].map((t, i) => ({ at: t, anim: i % 2 ? 'tired' : 'spread', p: { eyes: i % 2 ? 'lids' : 'closed', mouth: i % 2 ? 'wobble' : 'scream', blush: true, hold: { R: 'paper' } } })) }],
    props: [{ type: 'lenco', pos: [-0.9, 0.3, 0.3] }, { type: 'lenco', pos: [1.0, 0.25, 0.1] }, { type: 'lenco', pos: [0.6, 0.15, 0.8] }],
    cam: { from: { pos: [0.5, 2.6, 5.2], look: [0, 0.9, 0], fov: 44 }, to: { pos: [-0.4, 2.0, 4.4], look: [0, 0.9, 0], fov: 44 } } }),
  shot('menos', { scene: AV, transition: 'whip', bgBlur: 3, actors: [ze([0, 0, 0], 'stand', { eyes: 'lids', mouth: 'flat', brow: 0.3, hold: { R: 'paper' } }, { seq: [{ at: T('menos', 71), anim: 'cross', p: { eyes: 'line', mouth: 'frown', brow: 0.5 } }] })],
    vfx: [{ type: 'emote', at: T('menos', 70), text: '...', color: '#ffffff', anchor: { actor: 0, name: 'head' }, dur: 1.0 }],
    cam: { from: { pos: [-0.3, 1.38, 3.0], look: [0, 1.25, 0], fov: 40 }, slowPush: true } }),
  // 10º: bala de pistola; o carrinho de pipoca explode
  shot('decimo', { scene: AV, transition: 'flash', actors: [sneezer('decimo', [-0.45, 0, 0.3], T('decimo', 75), 3, { anim: 'stand', p: { eyes: 'big', mouth: 'o' } }), { type: 'bean', opts: PIPO, pos: [2.1, 0, -0.9], anim: 'stand', p: { eyes: 'dot', mouth: 'smile', turn: -0.4 }, seq: [{ at: T('decimo', 75) + 0.1, anim: 'spread', p: { eyes: 'shock', mouth: 'scream', turn: -0.4 } }] }],
    props: [{ type: 'pipoca', pos: [1.15, 0, -0.5] }],
    vfx: sneezeFx(T('decimo', 75), 3), cam: { from: { pos: [-0.1, 1.5, 6.6], look: [0.55, 1.15, 0], fov: 48 }, slowPush: true, ...sneezeCam(T('decimo', 75), 3) } }),
  shot('bala', { scene: 'blueprint', transition: 'zoomIn', captionY: 0.8, actors: [ze([0, 0, 0], 'spread', { eyes: 'shock', mouth: 'o' }, { shadow: false, enter: 'pop' })],
    speed: { dir: 'right', alpha: 0.35 }, vfx: [{ type: 'impact', at: 0.25, anchor: { actor: 0, name: 'chest', off: [0.9, 0] }, size: 0.9 }], cam: { ...BP, punch: { at: 0.25, scale: 1.12, hold: 0.3, release: 8 } } }),
  shot('pipoca', { scene: AV, transition: 'whip', actors: [{ type: 'bean', opts: PIPO, pos: [2.2, 0, 0.3], anim: 'stand', p: { eyes: 'dot', mouth: 'flat', turn: -0.4 }, seq: [{ at: T('pipoca', 89), anim: 'spread', p: { eyes: 'x', mouth: 'scream' } }], deform: [{ at: T('pipoca', 89), type: 'hit' }] }],
    props: [{ type: 'pipoca', pos: [0.2, 0, -0.3], opts: { burstAt: T('pipoca', 89) } }],
    vfx: [{ type: 'explosion', at: T('pipoca', 89), anchor: [0.2, 1.2, 0], size: 0.9, frames: 20 }, { type: 'confetti', at: T('pipoca', 89) + 0.1, anchor: [0.2, 2.2, 0], size: 1.4 }],
    hitstop: [{ at: T('pipoca', 89), frames: 3 }],
    cam: { from: { pos: [0.6, 1.6, 6.0], look: [0.6, 1.3, 0], fov: 46 }, to: { pos: [0.6, 2.2, 6.6], look: [0.6, 1.8, 0], fov: 46 }, impacts: [{ at: T('pipoca', 89), amp: 0.06 }] } }),
  // 21º: carro a 130 km/h; o ônibus sai de ré
  shot('vigesimo', { scene: AV, transition: 'flash', actors: [sneezer('vigesimo', [0, 0, 0], T('vigesimo', 95), 4, { anim: 'stand', p: { eyes: 'big', mouth: 'o', blush: true } }, { turn: -0.55 })],
    vfx: sneezeFx(T('vigesimo', 95), 4, -1), cam: { from: { pos: [0.4, 1.3, 3.6], look: [0, 1.2, 0], fov: 42 }, slowPush: true, ...sneezeCam(T('vigesimo', 95), 4) } }),
  shot('carro', { scene: AV, transition: 'whip', speed: { dir: 'left', alpha: 0.4 },
    props: [{ type: 'carro', path: [{ at: 0, pos: [8, 0, -4.2] }, { at: 1.2, pos: [-10, 0, -4.2], ease: 'in' }], opts: { color: 0xd6252e, spin: 20 } }, { type: 'carro', pos: [3.5, 0, -6.8], opts: { color: 0x3f8ae8 }, path: [{ at: 0, pos: [3.5, 0, -6.8] }, { at: 1.6, pos: [-12, 0, -6.8], ease: 'in' }] }],
    cam: { from: { pos: [0, 1.2, 4.5], look: [0, 0.9, -4], fov: 50 }, shake: 0.012 } }),
  shot('onibus', { scene: AV, transition: 'whip', props: [{ type: 'onibus', pos: [11.5, 0, -4.6], path: [{ at: T('onibus', 110), pos: [11.5, 0, -4.6] }, { at: T('onibus', 113) + 0.8, pos: [17, 0, -4.6], ease: 'inOut' }] }],
    actors: [ze([8.2, 0, 0.5], 'stand', { eyes: 'big', mouth: 'o', turn: 0.6 }, { seq: [{ at: T('onibus', 110), anim: 'point', p: { eyes: 'shock', mouth: 'open', turn: 0.6 } }] })],
    vfx: [{ type: 'dust', at: T('onibus', 110), repeat: 0.4, anchor: [11, 0.3, -3.4], size: 1.2 }],
    cam: { from: { pos: [10.4, 1.9, 8.8], look: [11, 1.4, -3], fov: 46 }, to: { pos: [11.8, 1.8, 8.0], look: [12.8, 1.4, -3], fov: 46 } } }),
  shot('dentro', { scene: AV, bgBlur: 2, props: [{ type: 'onibus', path: [{ at: 0, pos: [-0.5, 0, -2.4] }, { at: 2.0, pos: [3.5, 0, -2.4], ease: 'linear' }] }],
    cam: { from: { pos: [-0.6, 2.2, 8.0], look: [0.4, 1.8, -2.4], fov: 44 }, to: { pos: [0.6, 2.2, 7.2], look: [1.4, 1.8, -2.4], fov: 44 }, shake: 0.008 } }),
  // dobrar engana: folha até a Lua
  shot('engana', { scene: { type: 'cool' }, transition: 'whip', actors: [ze([0, 0, 0], 'think', { eyes: 'squint', mouth: 'smirk', brow: 0.5, hold: { R: 'paper' } }, { enter: 'pop' })],
    vfx: [{ type: 'emote', at: T('engana', 119), text: '!?', color: Y, anchor: { actor: 0, name: 'head' }, dur: 0.9 }],
    cam: { from: { pos: [0.3, 1.35, 3.4], look: [0, 1.15, 0], fov: 42 }, punch: { at: T('engana', 119), scale: 1.15, hold: 0.3, release: 8 } } }),
  shot('folha', { scene: 'blueprint', transition: 'zoomIn', captionY: 0.82, paint: pFolha(0, 10, 0.3, 3.0), cam: BP }),
  shot('quarenta', { scene: 'blueprint', captionY: 0.82, paint: pFolha(10, 42, 0.1, Math.max(1, T('quarenta', 131) - 0.1)), vfx: [{ type: 'sparks', at: T('quarenta', 132), anchor: [-0.3, 3.0, 0], size: 1.2 }], cam: { ...BP, static: false, from: BP.from, to: { pos: [0, 1.3, 4.7], look: [0, 1.1, 0], fov: 40 }, impacts: [{ at: T('quarenta', 132), amp: 0.03 }] } }),
  // 33º: dinamite; alarmes
  shot('t33', { scene: AV, transition: 'flash', actors: [sneezer('t33', [0, 0, 0], T('t33', 134), 5, { anim: 'stand', p: { eyes: 'big', mouth: 'o', blush: true } })],
    vfx: sneezeFx(T('t33', 134), 5), cam: { from: { pos: [-0.8, 1.2, 5.2], look: [0, 1.2, 0], fov: 46 }, orbit: { deg: 16, around: [0, 1.1, 0] }, ...sneezeCam(T('t33', 134), 5) } }),
  shot('tnt', { scene: AV, actors: [ze([0, 0, 0], 'stand', { eyes: 'shock', mouth: 'o', blush: true }, { seq: [{ at: T('tnt', 140), anim: 'shrug', p: { eyes: 'lids', mouth: 'wobble' } }] })],
    vfx: [{ type: 'smoke', at: 0, repeat: 0.5, anchor: { actor: 0, name: 'head', off: [1.2, 0.3] }, size: 1.4, color: '#c8c0d0' }, { type: 'fire', at: 0, anchor: [2.4, 0, -1.2], size: 1.2 }],
    cam: { from: { pos: [0.6, 1.5, 5.4], look: [0.6, 1.3, 0], fov: 46 }, to: { pos: [0.2, 1.4, 4.4], look: [0.2, 1.2, 0], fov: 46 }, shake: 0.006 } }),
  shot('alarmes', { scene: { type: 'avenida', alarm: true }, transition: 'whip', actors: [ze([0, 0, 1.2], 'panic', { eyes: 'shock', mouth: 'scream' }, { scale: 0.9 })],
    vfx: [{ type: 'emote', at: T('alarmes', 148), text: '!!!', color: RED, anchor: { actor: 0, name: 'head' }, dur: 1.0 }, { type: 'shock', at: T('alarmes', 148), anchor: [-2.5, 1.2, -4], size: 1.6, color: RED }],
    cam: { from: { pos: [0, 4.5, 13], look: [2, 1.0, -4], fov: 50 }, to: { pos: [1.5, 3.6, 11], look: [2, 1.0, -4], fov: 50 }, shake: 0.01, impacts: [{ at: T('alarmes', 148), amp: 0.04 }] } }),
  // segurar o espirro: incha
  shot('segurar', { scene: AV, transition: 'whip', bgBlur: 3, actors: [ze([0, 0, 0], 'facepalm', { eyes: 'squint', mouth: 'flat', brow: -0.6, blush: true }, { seq: [{ at: T('segurar', 152), anim: 'facepalm', p: { eyes: 'big', mouth: 'flat', brow: -0.8, blush: true } }], deform: [{ at: T('segurar', 152), type: 'pop', amp: 0.2 }] })],
    cam: { from: { pos: [0.2, 1.38, 3.0], look: [0, 1.25, 0], fov: 40 }, slowPush: true, shake: 0.004 } }),
  shot('piora', { scene: AV, bgBlur: 4, actors: [ze([0, 0, 0], 'facepalm', { eyes: 'shock', mouth: 'flat', brow: -0.9, blush: true, sweat: true }, { deform: [0.1, 0.5, 0.9, 1.3].map((at, i) => ({ at, type: 'pop', amp: 0.12 + i * 0.05 })) })],
    vfx: [{ type: 'smoke', at: 0.3, repeat: 0.35, anchor: { actor: 0, name: 'head', off: [0.3, 0.2] }, size: 0.5, color: '#ffffff' }],
    cam: { from: { pos: [0, 1.32, 2.6], look: [0, 1.3, 0], fov: 40 }, zoom: [{ at: 0.2, to: 1.15, frames: 30 }, { at: 1.4, to: 1.35, frames: 10 }], shake: 0.012 } }),
  // 59º: Tsar Bomba, a cidade vira cratera
  shot('tsar', { scene: AV, transition: 'flash', actors: [sneezer('tsar', [0, 0, 0], T('tsar', 158), 8, { anim: 'stand', p: { eyes: 'big', mouth: 'o' } }, { p0: { eyes: 'big', mouth: 'o', blush: true } })],
    vfx: sneezeFx(T('tsar', 158), 8), hitstop: [{ at: T('tsar', 158), frames: 4 }],
    cam: { from: { pos: [0.4, 1.3, 3.8], look: [0, 1.2, 0], fov: 42 }, slowPush: true, ...sneezeCam(T('tsar', 158), 8) } }),
  shot('bomba', { scene: AV, transition: 'flash', speed: { dir: 'radial', alpha: 0.35 },
    vfx: [{ type: 'explosion', at: 0, anchor: [0, 4, -30], size: 10, frames: 50 }, { type: 'explosion', at: 0.4, anchor: [0, 12, -30], size: 13, frames: 50 }, { type: 'smoke', at: 0.8, anchor: [0, 20, -30], size: 12, color: '#8a7a8a' }],
    cam: { from: { pos: [0, 3, 30], look: [0, 10, -20], fov: 50 }, to: { pos: [0, 2, 38], look: [0, 12, -20], fov: 52 }, shake: 0.02 } }),
  shot('cratera', { scene: CR, transition: 'flash', actors: [ze([0, 0, -1], 'stand', { eyes: 'dot', mouth: 'flat', hold: { R: 'paper' } }, { scale: 1 })],
    vfx: [{ type: 'smoke', at: 0, repeat: 0.8, anchor: [-6, 0.5, -10], size: 4, color: '#8a7a8a' }, { type: 'smoke', at: 0.4, repeat: 0.8, anchor: [7, 0.5, -12], size: 5, color: '#8a7a8a' }],
    cam: { from: { pos: [0, 16, 22], look: [0, 0, -2], fov: 46 }, to: { pos: [3, 12, 18], look: [0, 0.5, -2], fov: 46 } } }),
  // virada
  shot('felizmente', { scene: CR, transition: 'whip', actors: [ze([0, 0, -1], 'cheer', { eyes: 'happy', mouth: 'grin', hold: { R: 'paper' } }, { deform: [{ at: T('felizmente', 180), type: 'bounce' }] })],
    vfx: [{ type: 'stars', at: 0, anchor: { actor: 0, name: 'head', off: [0, 0.3] } }, { type: 'sparks', at: T('felizmente', 180), anchor: { actor: 0, name: 'chest' }, size: 1.0 }],
    cam: { from: { pos: [0, 1.3, 3.2], look: [0, 1.2, -1], fov: 44 }, punch: { at: T('felizmente', 180), scale: 1.15, hold: 0.4, release: 9 } } }),
  shot('infelizmente', { scene: CR, transition: 'whip', whipDir: 'left', actors: [ze([0, 0, -1], 'stand', { eyes: 'lids', mouth: 'flat', hold: { R: 'paper' } }, { seq: [{ at: T('infelizmente', 183), anim: 'stand', p: { eyes: 'line', mouth: 'frown', hold: { R: 'paper' } } }] })],
    cam: { from: { pos: [0, 2.4, 9], look: [0, 1.0, -1], fov: 46 }, to: { pos: [0, 5, 16], look: [0, 0.6, -1], fov: 46 }, ease: 'inOut' } }),
  shot('continua', { scene: CR, transition: 'dissolve', match: true, actors: [ze([0, 0, -1], 'stand', { eyes: 'dot', mouth: 'flat', brow: 0.2, hold: { R: 'paper' } }, { seq: [{ at: T('continua', 190), anim: 'hold', p: { eyes: 'lids', mouth: 'smirk', hold: { R: 'paper' } } }] })],
    vfx: [{ type: 'smoke', at: 0.2, repeat: 0.7, anchor: { actor: 0, name: 'head', off: [0.4, 0.4] }, size: 0.5, color: '#b8a8b0' }],
    cam: { from: { pos: [0.5, 1.5, 4.0], look: [0, 1.15, -1], fov: 44 }, slowPush: true } }),
  shot('fundo', { scene: CR, out: 'zoomOut', actors: [ze([0, 0, -1], 'hold', { eyes: 'lids', mouth: 'flat', hold: { R: 'paper' } })],
    cam: { from: { pos: [0, 3, 8], look: [0, 1, -1], fov: 46 }, dolly: { to: 0.6 } } }),
  // 80º: asteroide dos dinossauros, o coice leva ao espaço
  shot('asteroide', { scene: CR, transition: 'zoomOut', actors: [sneezer('asteroide', [0, 0, -1], T('asteroide', 198), 9, { anim: 'stand', p: { eyes: 'big', mouth: 'o' } }, { turn: 0 })],
    vfx: sneezeFx(T('asteroide', 198), 9), hitstop: [{ at: T('asteroide', 198), frames: 4 }],
    cam: { from: { pos: [0.5, 1.6, 5.0], look: [0, 1.2, -1], fov: 46 }, slowPush: true, ...sneezeCam(T('asteroide', 198), 9) } }),
  shot('espirra', { scene: CR, transition: 'whip', actors: [ze([0, 0, -1], 'crouch', { eyes: 'squint', mouth: 'o', look: [0, -0.8], tilt: 10 }, { seq: [{ at: T('espirra', 206), anim: 'crouch', p: { eyes: 'closed', mouth: 'scream', look: [0, -0.8] } }], deform: [{ at: T('espirra', 206), type: 'squash', amp: 0.3 }] })],
    vfx: [{ type: 'explosion', at: T('espirra', 206), anchor: [0, 0.1, -1], size: 0.75, frames: 20 }, { type: 'dust', at: T('espirra', 206), anchor: [0, 0, -1], size: 3 }],
    cam: { from: { pos: [0, 1.4, 7.5], look: [0, 0.9, -1], fov: 46 }, impacts: [{ at: T('espirra', 206), amp: 0.09, roll: 4 }] } }),
  shot('coice', { scene: CR, speed: { dir: 'down', alpha: 0.5 }, actors: [ze([0, 0, -1], 'fall', { eyes: 'shock', mouth: 'scream' }, { path: [{ at: 0, pos: [0, 0.2, -1] }, { at: 2.0, pos: [0, 40, -1], ease: 'in' }] })],
    vfx: [{ type: 'smoke', at: 0, repeat: 0.2, anchor: { actor: 0, name: 'feet' }, size: 1.0, color: '#ffd8a0' }],
    cam: { from: { pos: [0, 0.8, 6], look: [0, 1.5, -1], fov: 48 }, follow: { actor: 0, y: 1.0, lag: 0, truck: 1 }, shake: 0.015 } }),
  // espaço
  shot('espaco', { scene: CO, transition: 'whip', whipDir: 'up', actors: [ze([-0.6, 0.6, 0], 'float', { eyes: 'big', mouth: 'o', hold: { R: 'paper' } }, { shadow: false })],
    props: [{ type: 'planeta', pos: [1.5, -9, -26], opts: { r: 10, kind: 'earth', spin: 0.08 } }],
    cam: { from: { pos: [0, 2.4, 5.4], look: [0, 0, -10], fov: 50 }, to: { pos: [0.4, 1.8, 4.6], look: [0, 0, -10], fov: 50 } } }),
  shot('sente', { scene: CO, bgBlur: 3, actors: [ze([0, 0, 0], 'float', { eyes: 'dot', mouth: 'flat', look: [0, -0.6], hold: { R: 'paper' } }, { shadow: false, seq: [{ at: T('sente', 226) - 0.1, anim: 'float', p: { eyes: 'squint', mouth: 'wobble', brow: -0.7, hold: { R: 'paper' } } }], deform: [{ at: T('sente', 226), type: 'jelly', amp: 0.12 }] })],
    props: [{ type: 'planeta', pos: [2.5, -7, -22], opts: { r: 9, kind: 'earth', spin: 0.08 } }],
    vfx: [{ type: 'emote', at: T('sente', 226), text: '!', color: RED, anchor: { actor: 0, name: 'head' }, dur: 1.0 }],
    cam: { keys: [{ at: 0, pos: [0.3, 1.4, 4.2], look: [0, 1.1, 0], fov: 44, ease: 'linear' }, { at: 1.4, pos: [0.1, 1.38, 2.4], look: [0, 1.3, 0], fov: 40, roll: 3, ease: 'out' }] } }),
  shot('virar', { scene: CO, actors: [ze([0, 0, 0], 'float', { eyes: 'squint', mouth: 'o', turn: 0, hold: { R: 'paper' } }, { shadow: false, seq: [{ at: 0.3, anim: 'float', p: { eyes: 'squint', mouth: 'o', turn: 0.9, tilt: -8, hold: { R: 'paper' } } }, { at: 0.9, anim: 'float', p: { eyes: 'squint', mouth: 'o', turn: -0.9, tilt: 8, hold: { R: 'paper' } } }] })],
    props: [{ type: 'planeta', pos: [-2.5, -6, -20], opts: { r: 8, kind: 'earth' } }],
    cam: { from: { pos: [-0.6, 1.6, 4.0], look: [0, 1.0, 0], fov: 46 }, orbit: { deg: -18, around: [0, 1.0, 0] } } }),
  shot('naoda', { scene: CO, bgBlur: 4, actors: [ze([0, 0, 0], 'float', { eyes: 'shock', mouth: 'o', brow: -0.8, hold: { R: 'paper' } }, { shadow: false, deform: [{ at: T('naoda', 232), type: 'stretch' }] })],
    cam: { from: { pos: [0, 1.4, 2.6], look: [0, 1.3, 0], fov: 38 }, punch: { at: T('naoda', 232), scale: 1.3, hold: 0.5, release: 6 } } }),
  // 109º: a Terra se desfaz
  shot('t109', { scene: CO, transition: 'flash', actors: [sneezer('t109', [-1.2, 0.6, 2], T('t109', 235), 10, { anim: 'float', p: { eyes: 'big', mouth: 'o', hold: { R: 'paper' } } }, { turn: 0.5, actor: { shadow: false } })],
    props: [{ type: 'planeta', pos: [2, -4, -18], opts: { r: 8, kind: 'earth' } }],
    vfx: sneezeFx(T('t109', 235), 10), hitstop: [{ at: T('t109', 235), frames: 4 }],
    cam: { from: { pos: [-0.4, 2.0, 7.5], look: [0, 0, -8], fov: 50 }, slowPush: true, ...sneezeCam(T('t109', 235), 10) } }),
  shot('energia', { scene: CO, transition: 'whip', props: [{ type: 'planeta', pos: [0, 0.5, -12], opts: { r: 4.2, kind: 'earth', breakAt: T('energia', 243) + 0.9 } }],
    vfx: [{ type: 'shock', at: 0.2, anchor: [0, 0.5, -12], size: 6, color: '#ffffff', dur: 0.8 }],
    cam: { from: { pos: [0, 1, 8], look: [0, 0.5, -12], fov: 46 }, to: { pos: [0, 0.9, 5], look: [0, 0.5, -12], fov: 46 }, shake: 0.008 } }),
  shot('planeta', { scene: CO, props: [{ type: 'planeta', pos: [0, 0.5, -12], opts: { r: 4.2, kind: 'earth', breakAt: T('planeta', 246) - 0.05 } }],
    vfx: [{ type: 'explosion', at: T('planeta', 246) - 0.05, anchor: [0, 0.5, -12], size: 1.6, frames: 16 }],
    hitstop: [{ at: T('planeta', 246), frames: 3 }],
    cam: { from: { pos: [0, 1, 6], look: [0, 0.5, -12], fov: 46 }, to: { pos: [0, 1.4, 9], look: [0, 0.5, -12], fov: 50 }, impacts: [{ at: T('planeta', 246), amp: 0.08, roll: 4 }] } }),
  shot('lenco', { scene: CO, transition: 'whip', bgBlur: 3, actors: [ze([0, 0, 0], 'float', { eyes: 'dot', mouth: 'flat', look: [0, -0.4] }, { shadow: false, seq: [{ at: T('lenco', 254), anim: 'float', p: { eyes: 'line', mouth: 'frown' } }] })],
    props: [{ type: 'lenco', pos: [0.6, 0.9, 0.4], scale: 1.4, path: [{ at: 0, pos: [0.4, 1.0, 0.4] }, { at: 2.5, pos: [1.6, 1.8, -0.6], ease: 'out' }] }],
    vfx: [{ type: 'fire', at: 0.3, anchor: { prop: 0 }, size: 0.35 }, { type: 'smoke', at: 0.5, repeat: 0.4, anchor: { prop: 0 }, size: 0.3, color: '#8a8a9a' }],
    cam: { from: { pos: [0.4, 1.35, 3.0], look: [0.2, 1.2, 0], fov: 42 }, slowPush: true } }),
  // Sistema Solar, Júpiter, Sol
  shot('sistema', { scene: 'blueprint', transition: 'zoomOut', captionY: 0.8, paint: pSistema, cam: { ...BP, static: false, from: BP.from, to: { pos: [0, 1.2, 4.8], look: [0, 1.0, 0], fov: 40 } } }),
  shot('jupiter', { scene: CO, transition: 'whip', actors: [ze([-1.6, 0.8, 2.5], 'float', { eyes: 'squint', mouth: 'o', turn: 0.6 }, { shadow: false, seq: [{ at: T('jupiter', 268), anim: 'spread', p: { eyes: 'closed', mouth: 'scream', turn: 0.6 } }] })],
    props: [{ type: 'planeta', pos: [2.2, 0, -14], opts: { r: 6, kind: 'jupiter', spin: 0.25, breakAt: T('jupiter', 271) - 0.05 } }],
    vfx: [{ type: 'smoke', at: T('jupiter', 268), anchor: { actor: 0, name: 'mouth', off: [0.2, 0] }, size: 1.2, color: '#ffffff' }, { type: 'explosion', at: T('jupiter', 271) - 0.05, anchor: [2.2, 0, -14], size: 2, frames: 16 }],
    cam: { from: { pos: [-0.5, 1.4, 9], look: [1, 0.3, -12], fov: 50 }, impacts: [{ at: T('jupiter', 268), amp: 0.05 }, { at: T('jupiter', 271), amp: 0.08 }] } }),
  shot('sol', { scene: CO, transition: 'flash', actors: [sneezer('sol', [-1.4, 0.4, 3.5], T('sol', 273), 10, { anim: 'float', p: { eyes: 'big', mouth: 'o' } }, { actor: { shadow: false } })],
    props: [{ type: 'planeta', pos: [2, 1, -22], opts: { r: 7, kind: 'sun', spin: 0.1 } }],
    vfx: sneezeFx(T('sol', 273), 10),
    cam: { from: { pos: [-0.6, 1.6, 9], look: [0.5, 0.8, -12], fov: 50 }, slowPush: true, ...sneezeCam(T('sol', 273), 10) } }),
  shot('espalhar', { scene: CO, props: [{ type: 'planeta', pos: [0, 0.5, -14], opts: { r: 5, kind: 'sun', spin: 0.1, breakAt: T('espalhar', 279) } }],
    vfx: [{ type: 'explosion', at: T('espalhar', 279), anchor: [0, 0.5, -14], size: 2.2, frames: 18 }, { type: 'shock', at: T('espalhar', 279), anchor: [0, 0.5, -14], size: 10, color: '#ffe060', dur: 0.8 }],
    hitstop: [{ at: T('espalhar', 279), frames: 3 }],
    cam: { from: { pos: [0, 1, 6], look: [0, 0.5, -14], fov: 46 }, to: { pos: [0, 1.4, 10], look: [0, 0.5, -14], fov: 50 }, impacts: [{ at: T('espalhar', 279), amp: 0.09, roll: 5 }] } }),
  // fecho
  shot('escuro', { scene: { type: 'cosmos', dark: true }, transition: 'flash', flashTail: 10, actors: [ze([0, 0, 0], 'float', { eyes: 'dot', mouth: 'flat', look: [0.3, 0.2] }, { shadow: false })],
    cam: { from: { pos: [0, 2.5, 10], look: [0, 1.0, 0], fov: 44 }, to: { pos: [0, 1.8, 7], look: [0, 1.0, 0], fov: 44 } } }),
  shot('limpo', { scene: { type: 'cosmos', dark: true }, actors: [ze([0, 0, 0], 'float', { eyes: 'closed', mouth: 'smile', brow: 0.3 }, { shadow: false, seq: [{ at: T('limpo', 291), anim: 'float', p: { eyes: 'happy', mouth: 'smile' } }] })],
    vfx: [{ type: 'glint', at: T('limpo', 291), anchor: { actor: 0, name: 'face' }, size: 0.8 }],
    cam: { from: { pos: [-0.4, 1.4, 4.0], look: [0, 1.15, 0], fov: 44 }, orbit: { deg: 14, around: [0, 1.1, 0] } } }),
  shot('coca', { scene: { type: 'cosmos', dark: true }, bgBlur: 3, actors: [ze([0, 0, 0], 'float', { eyes: 'happy', mouth: 'smile' }, { shadow: false, seq: [{ at: T('coca', 294) - 0.1, anim: 'float', p: { eyes: 'shock', mouth: 'wobble', brow: -0.7 } }], deform: [{ at: T('coca', 294), type: 'jelly', amp: 0.14 }] })],
    vfx: [{ type: 'emote', at: T('coca', 294), text: '!', color: RED, anchor: { actor: 0, name: 'head' }, dur: 1.0 }],
    cam: { from: { pos: [0.2, 1.38, 3.0], look: [0, 1.28, 0], fov: 40 }, punch: { at: T('coca', 294), scale: 1.25, hold: 0.4, release: 8 } } }),
  // último plano: mesma câmera e pose do gancho (loop)
  shot('saude2', { scene: { type: 'cosmos', dark: true }, bgBlur: 3, captionY: 0.76, actors: [ze([0, 0, 0], 'stand', { eyes: 'lids', mouth: 'flat', look: [-0.5, 0] }, { shadow: false, seq: [{ at: T('saude2', 300), anim: 'stand', p: { eyes: 'dot', mouth: 'flat', look: [0.5, 0] } }, { at: T('saude2', 303), anim: 'stand', p: { eyes: 'big', mouth: 'wobble', brow: -0.5, look: [0, -0.4], blush: true } }] })],
    vfx: [{ type: 'emote', at: T('saude2', 303) + 0.4, text: '?', anchor: { actor: 0, name: 'head', off: [0.45, -0.05] }, dur: 1.2 }],
    cam: { from: { pos: [0.6, 1.5, 4.0], look: [0, 1.2, 0], fov: 42 }, to: HOOKCAM, ease: 'out' } }),
];
// toda entrada whip/zoomIn/zoomOut ganha a saída correspondente no plano anterior
SHOTS0.forEach((s, i) => { if (i && ['whip', 'zoomIn', 'zoomOut'].includes(s.transition) && !SHOTS0[i - 1].out) { SHOTS0[i - 1].out = s.transition; if (s.whipDir) SHOTS0[i - 1].outDir = s.whipDir; } });
// SFX extras exportados (audio.py lê work/cues.json)
CUES.ALARMS.push([+(A('alarmes') / 30).toFixed(3), +((B('alarmes') + 1) / 30).toFixed(3)]);
CUES.RISE.push(abs('coice', 0));
CUES.BOOMS.push(abs('pipoca', T('pipoca', 89)), abs('bomba', 0), abs('bomba', 0.4), abs('espirra', T('espirra', 206)), abs('planeta', T('planeta', 246)), abs('jupiter', T('jupiter', 271)), abs('espalhar', T('espalhar', 279)));
CUES.CRUMBLE.push(abs('planeta', T('planeta', 246)), abs('jupiter', T('jupiter', 271)));
export const SHOTS = SHOTS0;
