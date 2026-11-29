// idioma-muda-toda-frase — stick-slacker, canal Zé Insanidades (comédia). 30 fps, 1080×1920.
// Cenários (cozinha, padaria, consultório, quarto, escritório) e objetos do episódio ficam em EXTRA (nada vai para o kit).
// Bandeirinha sobre a cabeça do protagonista = idioma da frase atual (troca 2 q antes da palavra).
import * as THREE from './lib/three.module.js';
import { box, cyl, sph, ink, REGISTRY } from './models.js';
import { tex, vgrad, checker, wood, signTex, rnd, reseed } from './tex.js';
import HERO_C from './character.js';   // Personagem Principal do canal (não redesenhar nem trocar cores)

export const FPS = 30; export const TOTAL = 3589;
export const WORDS = [{"w": "Bom", "s": 0.1, "e": 0.425}, {"w": "dia,", "s": 0.438, "e": 0.787}, {"w": "mãe!", "s": 0.988, "e": 1.3}, {"w": "Good", "s": 1.68, "e": 1.972}, {"w": "morning!", "s": 1.987, "e": 2.57}, {"w": "Ué?", "s": 3.017, "e": 3.329}, {"w": "Tá", "s": 3.709, "e": 3.834}, {"w": "falando", "s": 3.847, "e": 4.259}, {"w": "inglês", "s": 4.271, "e": 4.622}, {"w": "por", "s": 4.634, "e": 4.822}, {"w": "quê?", "s": 4.834, "e": 5.071}, {"w": "Eu", "s": 5.571, "e": 5.771}, {"w": "não", "s": 5.783, "e": 5.984}, {"w": "sei,", "s": 5.996, "e": 6.371}, {"w": "mãe!", "s": 6.558, "e": 6.908}, {"w": "Je", "s": 7.288, "e": 7.413}, {"w": "ne", "s": 7.42, "e": 7.545}, {"w": "comprends", "s": 7.552, "e": 8.115}, {"w": "pas!", "s": 8.144, "e": 8.395}, {"w": "Você", "s": 9.338, "e": 9.663}, {"w": "tá", "s": 9.676, "e": 9.8}, {"w": "passando", "s": 9.813, "e": 10.288}, {"w": "mal?", "s": 10.3, "e": 10.613}, {"w": "No", "s": 11.113, "e": 11.3}, {"w": "começo,", "s": 11.313, "e": 11.863}, {"w": "parece", "s": 12.113, "e": 12.513}, {"w": "só", "s": 12.525, "e": 12.675}, {"w": "uma", "s": 12.688, "e": 12.825}, {"w": "confusão", "s": 12.838, "e": 13.35}, {"w": "passageira.", "s": 13.363, "e": 14.0}, {"w": "Então", "s": 14.38, "e": 14.83}, {"w": "você", "s": 14.842, "e": 15.118}, {"w": "sai", "s": 15.13, "e": 15.355}, {"w": "pra", "s": 15.368, "e": 15.505}, {"w": "comprar", "s": 15.517, "e": 15.892}, {"w": "pão.", "s": 15.905, "e": 16.192}, {"w": "Bom", "s": 16.692, "e": 17.017}, {"w": "dia,", "s": 17.03, "e": 17.354}, {"w": "me", "s": 17.592, "e": 17.705}, {"w": "vê", "s": 17.717, "e": 17.892}, {"w": "dois", "s": 17.904, "e": 18.229}, {"w": "pães,", "s": 18.242, "e": 18.667}, {"w": "por", "s": 18.892, "e": 19.054}, {"w": "favor.", "s": 19.067, "e": 19.492}, {"w": "Ich", "s": 19.872, "e": 20.162}, {"w": "möchte", "s": 20.177, "e": 20.758}, {"w": "zwei", "s": 20.788, "e": 21.175}, {"w": "Brote!", "s": 21.195, "e": 21.776}, {"w": "Como", "s": 21.947, "e": 22.297}, {"w": "é", "s": 22.31, "e": 22.435}, {"w": "que", "s": 22.447, "e": 22.634}, {"w": "é?", "s": 22.647, "e": 22.859}, {"w": "Dois", "s": 23.359, "e": 23.747}, {"w": "pães!", "s": 23.759, "e": 24.297}, {"w": "Dos", "s": 24.677, "e": 25.072}, {"w": "panes!", "s": 25.093, "e": 25.882}, {"w": "Irmão,", "s": 26.077, "e": 26.502}, {"w": "é", "s": 26.864, "e": 26.939}, {"w": "padaria", "s": 26.952, "e": 27.452}, {"w": "brasileira!", "s": 27.465, "e": 28.102}, {"w": "Desesperado,", "s": 28.602, "e": 29.44}, {"w": "você", "s": 29.727, "e": 30.002}, {"w": "corre", "s": 30.014, "e": 30.327}, {"w": "pro", "s": 30.339, "e": 30.477}, {"w": "médico.", "s": 30.49, "e": 30.964}, {"w": "Pode", "s": 31.464, "e": 31.751}, {"w": "me", "s": 31.764, "e": 31.827}, {"w": "explicar", "s": 31.839, "e": 32.314}, {"w": "o", "s": 32.327, "e": 32.364}, {"w": "que", "s": 32.376, "e": 32.464}, {"w": "você", "s": 32.477, "e": 32.714}, {"w": "está", "s": 32.727, "e": 32.926}, {"w": "sentindo?", "s": 32.939, "e": 33.564}, {"w": "Eu", "s": 34.064, "e": 34.214}, {"w": "não", "s": 34.227, "e": 34.376}, {"w": "consigo", "s": 34.389, "e": 34.876}, {"w": "controlar", "s": 34.889, "e": 35.402}, {"w": "minha", "s": 35.414, "e": 35.652}, {"w": "fala.", "s": 35.664, "e": 36.039}, {"w": "I", "s": 36.419, "e": 36.499}, {"w": "cannot", "s": 36.503, "e": 36.982}, {"w": "control", "s": 37.007, "e": 37.566}, {"w": "my", "s": 37.596, "e": 37.755}, {"w": "speech.", "s": 37.764, "e": 38.322}, {"w": "Je", "s": 38.461, "e": 38.607}, {"w": "ne", "s": 38.615, "e": 38.761}, {"w": "peux", "s": 38.769, "e": 39.062}, {"w": "pas", "s": 39.077, "e": 39.297}, {"w": "contrôler", "s": 39.308, "e": 39.967}, {"w": "ma", "s": 40.002, "e": 40.148}, {"w": "voix!", "s": 40.156, "e": 40.522}, {"w": "Algum", "s": 41.523, "e": 41.848}, {"w": "histórico", "s": 41.861, "e": 42.373}, {"w": "de", "s": 42.386, "e": 42.473}, {"w": "problema", "s": 42.485, "e": 42.885}, {"w": "neurológico?", "s": 42.898, "e": 43.648}, {"w": "Não!", "s": 44.148, "e": 44.573}, {"w": "No!", "s": 44.953, "e": 45.409}, {"w": "Tá,", "s": 45.778, "e": 45.99}, {"w": "mas", "s": 46.315, "e": 46.528}, {"w": "precisa", "s": 46.541, "e": 46.928}, {"w": "escolher", "s": 46.94, "e": 47.303}, {"w": "um", "s": 47.315, "e": 47.428}, {"w": "idioma,", "s": 47.44, "e": 47.866}, {"w": "meu", "s": 48.103, "e": 48.278}, {"w": "querido.", "s": 48.29, "e": 48.74}, {"w": "Então", "s": 49.24, "e": 49.702}, {"w": "você", "s": 49.715, "e": 49.99}, {"w": "grava", "s": 50.003, "e": 50.315}, {"w": "um", "s": 50.328, "e": 50.415}, {"w": "vídeo", "s": 50.428, "e": 50.74}, {"w": "pedindo", "s": 50.753, "e": 51.14}, {"w": "ajuda.", "s": 51.153, "e": 51.59}, {"w": "Ele", "s": 51.97, "e": 52.208}, {"w": "viraliza.", "s": 52.22, "e": 52.933}, {"w": "Pessoal,", "s": 53.433, "e": 54.083}, {"w": "eu", "s": 54.283, "e": 54.408}, {"w": "preciso", "s": 54.42, "e": 54.92}, {"w": "de", "s": 54.933, "e": 55.021}, {"w": "ajuda!", "s": 55.033, "e": 55.57}, {"w": "Please,", "s": 55.95, "e": 56.664}, {"w": "I", "s": 56.701, "e": 56.803}, {"w": "need", "s": 56.808, "e": 57.216}, {"w": "help!", "s": 57.238, "e": 57.747}, {"w": "Necesito", "s": 57.88, "e": 58.721}, {"w": "ayuda!", "s": 58.766, "e": 59.397}, {"w": "Socorro,", "s": 59.58, "e": 60.217}, {"w": "o", "s": 60.48, "e": 60.593}, {"w": "cara", "s": 60.605, "e": 60.88}, {"w": "é", "s": 60.893, "e": 60.955}, {"w": "um", "s": 60.968, "e": 61.08}, {"w": "tradutor", "s": 61.093, "e": 61.592}, {"w": "bugado.", "s": 61.605, "e": 62.118}, {"w": "Fala", "s": 62.498, "e": 62.86}, {"w": "japonês", "s": 62.873, "e": 63.348}, {"w": "aí", "s": 63.36, "e": 63.648}, {"w": "então.", "s": 63.66, "e": 64.11}, {"w": "Não", "s": 64.61, "e": 64.873}, {"w": "sei", "s": 64.885, "e": 65.122}, {"w": "falar", "s": 65.135, "e": 65.485}, {"w": "japonês!", "s": 65.498, "e": 66.248}, {"w": "Watashi", "s": 66.628, "e": 67.238}, {"w": "wa", "s": 67.27, "e": 67.444}, {"w": "nihongo", "s": 67.454, "e": 68.064}, {"w": "ga", "s": 68.096, "e": 68.27}, {"w": "hanasemasen!", "s": 68.279, "e": 69.325}, {"w": "Semanas", "s": 69.528, "e": 70.141}, {"w": "depois,", "s": 70.153, "e": 70.703}, {"w": "você", "s": 70.916, "e": 71.216}, {"w": "consegue", "s": 71.228, "e": 71.74}, {"w": "uma", "s": 71.753, "e": 71.866}, {"w": "entrevista", "s": 71.878, "e": 72.441}, {"w": "de", "s": 72.453, "e": 72.54}, {"w": "emprego.", "s": 72.553, "e": 73.028}, {"w": "E", "s": 73.408, "e": 73.495}, {"w": "decide", "s": 73.507, "e": 74.007}, {"w": "que", "s": 74.02, "e": 74.108}, {"w": "agora", "s": 74.12, "e": 74.482}, {"w": "vai", "s": 74.495, "e": 74.633}, {"w": "dar", "s": 74.645, "e": 74.82}, {"w": "tudo", "s": 74.833, "e": 75.182}, {"w": "certo.", "s": 75.195, "e": 75.708}, {"w": "Por", "s": 76.208, "e": 76.408}, {"w": "que", "s": 76.42, "e": 76.595}, {"w": "deveríamos", "s": 76.608, "e": 77.183}, {"w": "contratar", "s": 77.195, "e": 77.733}, {"w": "você?", "s": 77.745, "e": 78.146}, {"w": "Porque", "s": 78.646, "e": 78.958}, {"w": "sou", "s": 78.971, "e": 79.183}, {"w": "dedicado,", "s": 79.196, "e": 79.771}, {"w": "pontual", "s": 80.008, "e": 80.546}, {"w": "e", "s": 80.559, "e": 80.596}, {"w": "trabalho", "s": 80.608, "e": 81.071}, {"w": "bem", "s": 81.084, "e": 81.334}, {"w": "em", "s": 81.346, "e": 81.471}, {"w": "equipe.", "s": 81.484, "e": 81.946}, {"w": "Because", "s": 82.326, "e": 82.801}, {"w": "I", "s": 82.826, "e": 82.894}, {"w": "am", "s": 82.898, "e": 83.033}, {"w": "dedicated", "s": 83.041, "e": 83.652}, {"w": "and", "s": 83.684, "e": 83.887}, {"w": "hardworking.", "s": 83.898, "e": 84.713}, {"w": "Isshoukenmei", "s": 84.868, "e": 85.781}, {"w": "hatarakimasu!", "s": 85.829, "e": 86.819}, {"w": "Você", "s": 87.019, "e": 87.319}, {"w": "sabe", "s": 87.331, "e": 87.631}, {"w": "que", "s": 87.644, "e": 87.719}, {"w": "a", "s": 87.731, "e": 87.794}, {"w": "vaga", "s": 87.806, "e": 88.082}, {"w": "é", "s": 88.094, "e": 88.144}, {"w": "pra", "s": 88.157, "e": 88.306}, {"w": "atendimento", "s": 88.319, "e": 88.894}, {"w": "ao", "s": 88.907, "e": 89.006}, {"w": "público,", "s": 89.019, "e": 89.444}, {"w": "né?", "s": 89.656, "e": 89.931}, {"w": "Sim!", "s": 90.431, "e": 90.894}, {"w": "Da!", "s": 91.274, "e": 91.651}, {"w": "Próximo!", "s": 92.074, "e": 92.699}, {"w": "Aí", "s": 93.199, "e": 93.524}, {"w": "você", "s": 93.537, "e": 93.799}, {"w": "percebe", "s": 93.812, "e": 94.287}, {"w": "uma", "s": 94.299, "e": 94.474}, {"w": "coisa.", "s": 94.486, "e": 94.861}, {"w": "Não", "s": 95.241, "e": 95.453}, {"w": "importa", "s": 95.466, "e": 95.904}, {"w": "o", "s": 95.916, "e": 95.941}, {"w": "que", "s": 95.953, "e": 96.078}, {"w": "tente", "s": 96.091, "e": 96.328}, {"w": "dizer,", "s": 96.341, "e": 96.728}, {"w": "o", "s": 97.016, "e": 97.104}, {"w": "idioma", "s": 97.116, "e": 97.491}, {"w": "muda", "s": 97.504, "e": 97.816}, {"w": "na", "s": 97.829, "e": 97.954}, {"w": "frase", "s": 97.966, "e": 98.353}, {"w": "seguinte.", "s": 98.366, "e": 98.928}, {"w": "Eu", "s": 99.428, "e": 99.591}, {"w": "só", "s": 99.603, "e": 99.828}, {"w": "queria", "s": 99.84, "e": 100.178}, {"w": "voltar", "s": 100.191, "e": 100.578}, {"w": "ao", "s": 100.59, "e": 100.678}, {"w": "normal.", "s": 100.691, "e": 101.191}, {"w": "I", "s": 101.571, "e": 101.666}, {"w": "just", "s": 101.671, "e": 102.049}, {"w": "want", "s": 102.069, "e": 102.448}, {"w": "to", "s": 102.467, "e": 102.657}, {"w": "be", "s": 102.667, "e": 102.856}, {"w": "normal.", "s": 102.866, "e": 103.528}, {"w": "Solo", "s": 103.676, "e": 104.053}, {"w": "quiero", "s": 104.073, "e": 104.638}, {"w": "ser", "s": 104.667, "e": 104.95}, {"w": "normal.", "s": 104.965, "e": 105.624}, {"w": "Então", "s": 105.802, "e": 106.239}, {"w": "você", "s": 106.252, "e": 106.54}, {"w": "tem", "s": 106.552, "e": 106.74}, {"w": "uma", "s": 106.752, "e": 106.865}, {"w": "ideia", "s": 106.877, "e": 107.227}, {"w": "genial.", "s": 107.24, "e": 107.79}, {"w": "Parar", "s": 108.17, "e": 108.532}, {"w": "de", "s": 108.545, "e": 108.645}, {"w": "falar.", "s": 108.658, "e": 109.045}, {"w": "Finalmente,", "s": 109.545, "e": 110.357}, {"w": "paz.", "s": 110.558, "e": 111.02}, {"w": "Finalmente,", "s": 111.4, "e": 112.618}, {"w": "paz.", "s": 112.682, "e": 113.125}, {"w": "Finalmente...", "s": 113.255, "e": 114.292}, {"w": "Até", "s": 114.63, "e": 114.942}, {"w": "descobrir", "s": 114.955, "e": 115.53}, {"w": "que", "s": 115.542, "e": 115.63}, {"w": "agora", "s": 115.643, "e": 115.968}, {"w": "você", "s": 115.98, "e": 116.267}, {"w": "também", "s": 116.28, "e": 116.642}, {"w": "pensa", "s": 116.655, "e": 117.005}, {"w": "em", "s": 117.017, "e": 117.142}, {"w": "outro", "s": 117.155, "e": 117.455}, {"w": "idioma.", "s": 117.468, "e": 117.955}];
// falas por personagem (s, para a boca: talk)
export const SPK = {"voce": [[0.05, 2.62], [5.52, 8.45], [16.64, 21.83], [23.31, 25.93], [34.01, 40.57], [44.1, 45.46], [53.38, 59.45], [64.56, 69.38], [78.6, 86.87], [90.38, 91.7], [99.38, 105.67], [109.5, 114.34]], "mae": [[2.97, 5.12], [9.29, 10.66]], "narrador": [[11.06, 16.24], [28.55, 31.01], [49.19, 52.98], [69.48, 75.76], [93.15, 98.98], [105.75, 109.09], [114.58, 118.0]], "atendente": [[21.9, 22.91], [26.03, 28.15]], "medico": [[31.41, 33.61], [41.47, 43.7], [45.73, 48.79]], "comentario": [[59.53, 64.16]], "entrevistador": [[76.16, 78.2], [86.97, 89.98], [92.02, 92.75]]};
export const STYLE = { bloom: 0.2, vignette: 0.16, progress: true };

// ======================= cenários e objetos do episódio =======================
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const put = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
const INKC = '#231a38';
const cache = {}; const once = (k, f) => cache[k] || (cache[k] = f());
const SIGN = REGISTRY.props.sign;
const tileTex = (a, b, rep) => tex(256, 256, (g, w) => { g.fillStyle = a; g.fillRect(0, 0, w, w); g.strokeStyle = b; g.lineWidth = 8; for (let i = 0; i <= w; i += w / 2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, { rep });
const LIGHTS = {
  manha: { amb: 0xfff4e4, ambI: 1.05, key: 0xffe8c8, keyI: 0.9, pos: [3, 8, 6], ground: 0xc8a888 },
  dia: { amb: 0xffffff, ambI: 1.05, key: 0xffffff, keyI: 0.85, pos: [2, 9, 6], ground: 0xb8b0a0 },
  clinica: { amb: 0xf0fffc, ambI: 1.1, key: 0xffffff, keyI: 0.8, pos: [2, 9, 6], ground: 0xa8c8c0 },
  quarto: { amb: 0xe8e4ff, ambI: 0.95, key: 0xfff0e0, keyI: 0.9, pos: [-3, 7, 5], ground: 0x8a88b8 },
};
// sala genérica: chão, parede do fundo (z = -3) e paredes laterais
function sala(o) { const g = new THREE.Group();
  g.add(put(plane(16, 16, lam(0xffffff, { map: o.floor })), 0, 0, 2, -90 * D));
  g.add(put(plane(16, 7, lam(0xffffff, { map: o.wall })), 0, 3.5, -3));
  for (const s of [-1, 1]) g.add(put(plane(16, 7, lam(0xffffff, { map: o.wall })), s * 5.5, 3.5, 3, 0, -s * 90 * D, 0));
  g.add(put(box(16, 0.14, 0.06, 0xffffff, 0.006), 0, 0.07, -2.97));
  return g; }
const janela = (w, h, stops, extra) => { const g = new THREE.Group(); g.add(put(plane(w, h, basic(0xffffff, { map: vgrad(stops) })), 0, 0, 0));
  if (extra) extra(g, w, h);
  g.add(put(box(w + 0.16, 0.08, 0.1, 0xffffff, 0.008), 0, h / 2, 0.03), put(box(w + 0.16, 0.08, 0.1, 0xffffff, 0.008), 0, -h / 2, 0.03), put(box(0.08, h, 0.1, 0xffffff, 0.008), -w / 2, 0, 0.03), put(box(0.08, h, 0.1, 0xffffff, 0.008), w / 2, 0, 0.03), put(box(0.05, h, 0.06, 0xffffff, 0), 0, 0, 0.03));
  return g; };
const NASCER = [[0, '#8ac8ff'], [0.55, '#ffd6a0'], [1, '#ff9a6a']];
function cozinha() { const g = sala({ floor: checker('#e8402e', '#f6efe2', 10), wall: tileTex('#fff1c8', '#f2dfa8', [8, 4]) });
  g.add(put(box(2.6, 0.95, 0.65, 0x6ab8a8), 1.9, 0.475, -2.6), put(box(2.7, 0.07, 0.72, 0xf2efe8), 1.9, 0.98, -2.6), put(box(2.6, 0.7, 0.36, 0x6ab8a8), 1.9, 2.35, -2.8));
  for (let i = 0; i < 4; i++) g.add(put(box(0.04, 0.5, 0.02, 0xffffff, 0), 0.85 + i * 0.7, 0.5, -2.26));
  g.add(put(box(0.9, 2.0, 0.75, 0xf2f2f8), -1.9, 1.0, -2.55), put(box(0.06, 0.5, 0.06, 0x9aa0b0, 0.004), -1.55, 1.25, -2.15), put(box(0.92, 0.03, 0.02, 0x9aa0b0, 0), -1.9, 1.38, -2.17));
  g.add(put(janela(1.4, 1.1, NASCER, (w) => { const s = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), basic(0xfff2a8)); s.position.set(0.25, -0.2, 0.01); w.add(s); }), -0.35, 1.95, -2.97));
  g.add(put(cyl(0.12, 0.1, 0.22, 0xd6252e, 14, 0.008), 1.1, 1.12, -2.55), put(sph(0.18, 0x4fb060, 12, 0.008), 2.9, 1.26, -2.6), put(cyl(0.12, 0.09, 0.18, 0xd8905a, 12, 0.008), 2.9, 1.08, -2.6));
  g.add(put(cyl(0.18, 0.18, 0.04, 0x3a3e50, 16, 0.006), 2.2, 1.03, -2.55), put(cyl(0.18, 0.18, 0.04, 0x3a3e50, 16, 0.006), 2.7, 1.03, -2.4));
  const rel = REGISTRY.props.gauge({ r: 0.22 }); g.add(put(rel, 0.8, 2.8, -2.95));
  return { g, bg: 0xfff1c8, light: LIGHTS.manha, update: (t) => rel.userData.update && rel.userData.update(t, { gauge: 0.25 }) }; }
const pao = (c = 0xd08a3a) => { const s = sph(0.12, c, 12, 0.006); s.scale.set(1.5, 0.75, 1); return s; };
function padaria() { const g = sala({ floor: wood('#b8804a', { planks: 8 }), wall: tileTex('#f8dca8', '#ecc890', [8, 4]) });
  g.add(put(box(4.4, 2.3, 0.45, 0x8a4a26), 0, 1.15, -2.75));
  for (let r = 0; r < 3; r++) { g.add(put(box(4.3, 0.05, 0.4, 0x6a3a1a, 0.004), 0, 0.55 + r * 0.6, -2.5)); reseed(5 + r);
    for (let i = 0; i < 11; i++) { const p = r === 1 && i % 3 === 0 ? (() => { const b = cyl(0.06, 0.06, 0.5, 0xe0a050, 10, 0.006); b.rotation.z = 90 * D; return b; })() : pao(r === 2 ? 0xb8702a : 0xd8954a); g.add(put(p, -1.9 + i * 0.38, 0.66 + r * 0.6, -2.45 + (rnd() - 0.5) * 0.06)); } }
  g.add(put(SIGN({ lines: ['PADARIA'], bg: '#d6252e', color: '#ffffff', post: false, w: 2.4 }), 0, 3.15, -2.9));
  g.add(put(SIGN({ lines: ['PADARIA', 'BRASILEIRA'], bg: '#1f9a4a', color: '#ffd23c', post: false, w: 1.5 }), 3.1, 2.4, -2.9));
  g.add(put(SIGN({ lines: ['PÃO FRANCÊS', 'R$ 0,90'], bg: '#ffd23c', color: '#231a38', post: false, w: 1.2 }), -3.0, 2.3, -2.9));
  return { g, bg: 0xf8dca8, light: LIGHTS.dia }; }
const olhoTex = () => once('olho', () => tex(256, 384, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = INKC; c.textAlign = 'center'; const L = ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D']; L.forEach((s, i) => { c.font = `900 ${90 - i * 16}px sans-serif`; c.fillText(s, w / 2, 90 + i * 66); }); }));
function consultorio() { const g = sala({ floor: checker('#cfe8f0', '#f4fbff', 10), wall: tileTex('#d6f0ea', '#c4e4dc', [6, 3]) });
  g.add(put(box(2.0, 0.6, 0.75, 0x8fa0b0), -2.2, 0.3, -2.2), put(box(1.96, 0.12, 0.7, 0xf6f6ff, 0.008), -2.2, 0.665, -2.2), put(box(0.6, 0.14, 0.7, 0xf6f6ff, 0.008), -3.0, 0.78, -2.2));
  g.add(put(plane(0.9, 1.35, basic(0xffffff, { map: olhoTex() })), 2.3, 1.9, -2.93));
  const cruz = new THREE.Group(); cruz.add(put(box(0.5, 0.16, 0.04, 0xd6252e, 0.006), 0, 0, 0), put(box(0.16, 0.5, 0.04, 0xd6252e, 0.006), 0, 0, 0)); g.add(put(cruz, -0.2, 2.9, -2.95));
  for (const [x, c] of [[-1.0, 0xe0b048], [0.6, 0x4a8ae8]]) g.add(put(box(0.7, 0.5, 0.04, c, 0.008), x, 2.2, -2.95), put(plane(0.58, 0.38, basic(0xfaf6ea)), x, 2.2, -2.92));
  g.add(put(box(1.0, 1.8, 0.4, 0xf2f2f8), 3.6, 0.9, -2.7)); for (let i = 0; i < 5; i++) g.add(put(cyl(0.06, 0.06, 0.18, [0xd86a6a, 0x6aa8d8, 0x8ad86a][i % 3], 10, 0.006), 3.25 + i * 0.17, 1.9, -2.7));
  return { g, bg: 0xd6f0ea, light: LIGHTS.clinica }; }
function quarto() { const g = sala({ floor: wood('#a8784a', { planks: 7 }), wall: tileTex('#b4c4f4', '#a6b6ea', [6, 3]) });
  g.add(put(REGISTRY.props.cama({ color: 0xe8402e }), -2.6, 0, -1.6));
  for (const [x, y, c, cc] of [[-0.6, 2.3, 0xffd23c, 0xe8402e], [0.5, 2.6, 0x4fb060, 0xffffff], [2.6, 2.2, 0xe85a9a, 0x231a38]]) { g.add(put(box(0.8, 1.05, 0.03, c, 0.008), x, y, -2.96)); g.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), basic(cc)), x, y + 0.1, -2.94)); }
  g.add(put(box(1.4, 0.06, 0.35, 0x6a3a1a, 0.006), 1.8, 1.4, -2.8), put(sph(0.16, 0x4fb060, 10, 0.006), 1.4, 1.6, -2.8), put(box(0.3, 0.36, 0.22, 0xe8402e, 0.006), 2.1, 1.61, -2.8));
  return { g, bg: 0xb4c4f4, light: LIGHTS.quarto }; }
const cidadeJanela = (w) => { reseed(17); for (let i = 0; i < 7; i++) { const h = 0.3 + rnd() * 0.6; w.add(put(plane(0.3, h, basic([0x5a6ab0, 0x7a6ab8, 0x4a5a98][i % 3])), -0.95 + i * 0.32, -0.6 + h / 2, 0.005)); } };
function escritorio() { const g = sala({ floor: tileTex('#8a8ab0', '#7a7aa0', [10, 10]), wall: tileTex('#eceaf6', '#dcd8ec', [6, 3]) });
  g.add(put(janela(2.4, 1.5, [[0, '#6ab4f0'], [1, '#d8eeff']], cidadeJanela), -1.4, 2.0, -2.97));
  g.add(put(SIGN({ lines: ['RH', 'ENTREVISTAS'], bg: '#2a5ad8', color: '#ffffff', post: false, w: 1.2 }), 1.4, 2.5, -2.9));
  const d = new THREE.Group(); d.add(put(box(1.05, 2.1, 0.08, 0xc88a4a), 0, 1.05, 0), put(box(0.08, 0.08, 0.1, 0xe0b048, 0.004), 0.4, 1.0, 0.06)); g.add(put(d, 3.4, 0, -2.92));
  g.add(put(cyl(0.22, 0.18, 0.4, 0xd8905a, 14, 0.008), -3.4, 0.2, -2.4), put(sph(0.42, 0x3f9a4a, 12, 0.01), -3.4, 0.8, -2.4));
  const rel = REGISTRY.props.gauge({ r: 0.2 }); g.add(put(rel, 0.1, 2.9, -2.95));
  return { g, bg: 0xeceaf6, light: LIGHTS.dia, update: (t) => rel.userData.update && rel.userData.update(t, { gauge: 0.6 }) }; }
// rua: cidade do kit + fachadas
const CITY = REGISTRY.scenes.city;
function rua(sp = {}) { const base = CITY({ time: sp.night ? 'night' : 'day' }), g = base.g;
  g.add(put(box(40, 0.16, 3, sp.night ? 0x4a4a6a : 0xc8c0b0), 0, 0.08, -3.2));
  const fach = (x, w, c, lines, bg, fg) => { const f = new THREE.Group(); f.add(put(box(w, 4.2, 0.6, c), 0, 2.1, 0), put(box(1.1, 2.1, 0.08, sp.night ? 0x1a1a34 : 0x5a3a2a), 0, 1.05, 0.32), put(plane(w * 0.3, 1.1, basic(sp.night ? 0xffd890 : 0xbfe4ff)), w * 0.3, 1.9, 0.34), put(plane(w * 0.3, 1.1, basic(sp.night ? 0xffd890 : 0xbfe4ff)), -w * 0.3, 1.9, 0.34));
    f.add(put(SIGN({ lines, bg, color: fg, post: false, w: w * 0.6 }), 0, 3.4, 0.36)); g.add(put(f, x, 0, -5.2)); };
  fach(-6, 4.2, 0xe8c070, ['FARMÁCIA'], '#1f9a4a', '#ffffff'); fach(-1.6, 4.4, 0xf2a0a0, ['PADARIA'], '#d6252e', '#ffffff'); fach(3.0, 4.4, 0xbfe0f6, ['CLÍNICA', '+'], '#ffffff', '#d6252e'); fach(7.6, 4.2, 0xc8b8f0, ['EMPRESA', 'S.A.'], '#2a5ad8', '#ffffff');
  if (sp.night) for (const x of [-4, 1.5, 6]) { g.add(put(cyl(0.06, 0.08, 3.6, 0x3a3e50, 8, 0.006), x, 1.8, -2.4), put(sph(0.18, 0xffe8a0, 10, 0, { basic: true }), x, 3.7, -2.4)); }
  return { ...base, g }; }

// ---- objetos ----
const P = {};
P.balcao = (o = {}) => { const g = new THREE.Group(), w = o.w || 2.2; g.add(put(box(w, 0.85, 0.7, o.color ?? 0xf2e2c4), 0, 0.425, 0), put(box(w + 0.06, 0.06, 0.74, 0x8a4a26), 0, 0.87, 0), put(box(w, 0.16, 0.04, 0xbfe4ff, 0.006, { transparent: true, opacity: 0.5 }), 0, 0.97, 0.34));
  reseed(9); for (let i = 0; i < Math.floor(w / 0.32); i++) g.add(put(pao(), -w / 2 + 0.2 + i * 0.32, 0.96, 0.1 + (rnd() - 0.5) * 0.1)); g.userData.anchors = { top: V(0, 0.9, 0) }; return g; };
P.mesa = (o = {}) => { const g = new THREE.Group(), w = o.w || 1.8, c = o.color ?? 0x8a5a34; g.add(put(box(w, 0.07, 0.8, c), 0, 0.78, 0), put(box(w - 0.1, 0.72, 0.06, c), 0, 0.4, -0.34));
  for (const x of [-1, 1]) g.add(put(box(0.07, 0.75, 0.75, c), x * (w / 2 - 0.05), 0.38, 0));
  if (o.laptop) { const l = new THREE.Group(); l.add(put(box(0.5, 0.03, 0.34, 0x5a5f74, 0.006), 0, 0, 0), put(box(0.5, 0.32, 0.03, 0x5a5f74, 0.006), 0, 0.16, -0.17, -0.2), put(plane(0.44, 0.26, basic(0x9fe0ff)), 0, 0.165, -0.15, -0.2)); g.add(put(l, o.laptop, 0.83, -0.05, 0, Math.PI, 0)); }
  if (o.papers) { g.add(put(box(0.36, 0.02, 0.26, 0xffffff, 0.004), o.papers, 0.83, 0.12, 0, 0.2, 0)); g.add(put(box(0.36, 0.02, 0.26, 0xf6f0e0, 0.004), o.papers + 0.05, 0.85, 0.1, 0, -0.15, 0)); }
  if (o.cafe) g.add(put(cyl(0.06, 0.05, 0.12, 0xffffff, 12, 0.006), o.cafe, 0.87, 0.15));
  g.userData.anchors = { top: V(0, 0.82, 0) }; return g; };
P.tigela = () => { const g = new THREE.Group(); g.add(put(cyl(0.16, 0.09, 0.1, 0xffffff, 16, 0.006, { side: THREE.DoubleSide }), 0, 0.05, 0), put(cyl(0.135, 0.135, 0.01, 0xf2d070, 16, 0), 0, 0.075, 0)); return g; };
P.tripe = () => { const g = new THREE.Group(); for (const a of [0, 120, 240]) { const l = cyl(0.015, 0.015, 1.3, 0x231a38, 6, 0.004); l.position.set(Math.cos(a * D) * 0.2, 0.62, Math.sin(a * D) * 0.2); l.rotation.set(Math.sin(a * D) * 0.3, 0, -Math.cos(a * D) * 0.3); g.add(l); }
  g.add(put(REGISTRY.props.celular(), 0, 1.38, 0, 0, Math.PI, 0)); g.userData.anchors = { phone: V(0, 1.38, 0) }; return g; };
P.ringLight = () => { const g = new THREE.Group(); g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 32), basic(0xfffbe8)), 0, 1.6, 0), put(cyl(0.015, 0.02, 1.4, 0x231a38, 6, 0.004), 0, 0.7, 0)); const L = new THREE.PointLight(0xfff4e0, 2.5, 6, 1.4); L.position.set(0, 1.6, 0.4); g.add(L); return g; };
P.meioFio = () => { const g = new THREE.Group(); g.add(put(box(6, 0.2, 0.5, 0x6a6a8a), 0, 0.1, 0)); return g; };
P.placa = (o) => SIGN({ post: false, ...o });
export const EXTRA = { props: P, scenes: { cozinha, padaria, consultorio, quarto, escritorio, rua }, rigs: { ...(HERO_C.rig ? { [HERO_C.type]: HERO_C.rig } : {}) } };

// ======================= personagens =======================
const HERO = { ...HERO_C.opts };
const HERO_T = HERO;   // protagonista do canal: mesma roupa em todo o vídeo
const MAE = { skin: '#efc6a4', hands: 'skin', limbs: '#efc6a4', shirt: '#e85a9a', sleeves: 'long', pants: '#5a3a7a', pantsShape: 'straight', shoes: 'shoe', shoeColor: '#7a3a2a', hair: 'bun', hairColor: '#9a8c8c', glasses: 'round' };
const MED = { skin: '#b97a52', hands: 'skin', limbs: '#b97a52', shirt: 'lab', sleeves: 'long', pants: '#2f6a6a', pantsShape: 'straight', shoes: 'shoe', shoeColor: '#f2f2f8', hair: 'short', hairColor: '#d8d8e0', glasses: 'round', tie: true };
const ENTR = { skin: '#f2cfb4', hands: 'skin', limbs: '#f2cfb4', shirt: '#4a5a7a', sleeves: 'long', tie: true, pants: '#22222e', pantsShape: 'straight', shoes: 'shoe', shoeColor: '#3a2418', hair: 'bald', beard: true, glasses: 'round' };
const ATEND = { skin: '#d9a27a', hands: 'skin', limbs: '#d9a27a', shirt: 'white', sleeves: 'short', pants: '#3a3a4a', pantsShape: 'straight', shoes: 'shoe', hair: 'curly', hairColor: '#2a1a10', beard: true, hat: 'band', hatColor: '#ffffff' };
const hero = (pos, anim, p, extra = {}) => ({ type: HERO_C.type, pos, anim, p, talk: SPK.voce, ...extra, opts: { ...HERO, ...(extra.hold ? { hold: extra.hold } : {}) } });
const CAST_SCALE = 1.15;   // coadjuvantes na mesma altura do protagonista do canal
const tn = (opts, who, pos, anim, p, extra = {}) => ({ type: 'toon', opts, pos, anim, p, talk: SPK[who], scale: CAST_SCALE, ...extra });

// ======================= cortes =======================
const CUT = { gancho: 0, ue: 88, naosei: 165, frances: 216, passando: 277, comeco: 330, passageira: 383, pao: 428,
  pedido: 498, alemao: 593, comoe: 655, doispaes: 698, dospanes: 737, irmao: 779, desesperado: 855,
  pode: 940, fala: 1019, cannot: 1090, voix: 1151, historico: 1243, nao: 1321, escolher: 1370,
  grava: 1474, viraliza: 1556, pessoal: 1600, please: 1675, necesito: 1733, socorro: 1784, japones: 1872,
  naosei2: 1935, watashi: 1996, semanas: 2083, entrevista: 2125, decide: 2199, porque: 2283, dedicado: 2356,
  because: 2467, isshou: 2543, vaga: 2608, sim: 2710, da: 2735, proximo: 2759, percebe: 2793, importa: 2854,
  muda: 2907, normal: 2980, normal2: 3044, normal3: 3107, ideia: 3171, parar: 3242, paz1: 3283, paz2: 3339, paz3: 3395, tag: 3436 };
const K = Object.keys(CUT), A = (k) => CUT[k], B = (k) => (K.indexOf(k) + 1 < K.length ? CUT[K[K.indexOf(k) + 1]] - 1 : TOTAL - 1);
const T = (k, f) => +((f - CUT[k]) / 30).toFixed(2);   // segundos dentro do plano para o quadro global f
const shot = (id, o) => ({ id, a: A(id), b: B(id), ...o });
const Y = '#ffd23c';

// ======================= pinturas 2D =======================
// idioma de cada frase do protagonista (quadro de troca = 2 q antes da 1ª palavra)
const LANG = [[0, 'BR'], [48, 'EN'], [165, 'BR'], [217, 'FR'], [499, 'BR'], [594, 'DE'], [699, 'BR'], [738, 'ES'], [1020, 'BR'], [1091, 'EN'], [1152, 'FR'], [1322, 'BR'], [1347, 'EN'],
  [1601, 'BR'], [1676, 'EN'], [1734, 'ES'], [1936, 'BR'], [1997, 'JP'], [2357, 'BR'], [2468, 'EN'], [2544, 'JP'], [2711, 'BR'], [2736, 'RU'], [2981, 'BR'], [3045, 'EN'], [3108, 'ES'], [3284, 'BR'], [3340, 'ES'], [3396, 'IT']];
const langAt = (f) => { let i = 0; while (i + 1 < LANG.length && LANG[i + 1][0] <= f) i++; return { code: LANG[i][1], f0: LANG[i][0] }; };
const LABEL = { BR: 'PT', EN: 'EN', FR: 'FR', DE: 'DE', ES: 'ES', JP: 'JP', RU: 'RU', IT: 'IT' };
function drawFlag(g, code, w, h) { const x = -w / 2, y = -h / 2; g.save(); g.beginPath(); g.roundRect(x, y, w, h, h * 0.12); g.clip();
  const bandsV = (cs) => cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(x + (w / cs.length) * i, y, w / cs.length + 1, h); });
  const bandsH = (cs, ws) => { let yy = y; const tot = ws.reduce((a, b) => a + b, 0); cs.forEach((c, i) => { const hh = (h * ws[i]) / tot; g.fillStyle = c; g.fillRect(x, yy, w, hh + 1); yy += hh; }); };
  if (code === 'BR') { g.fillStyle = '#1f9a4a'; g.fillRect(x, y, w, h); g.fillStyle = '#ffd23c'; g.beginPath(); g.moveTo(0, y + h * 0.1); g.lineTo(x + w * 0.92, 0); g.lineTo(0, y + h * 0.9); g.lineTo(x + w * 0.08, 0); g.fill(); g.fillStyle = '#1f3a9a'; g.beginPath(); g.arc(0, 0, h * 0.24, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = h * 0.04; g.beginPath(); g.arc(0, h * 0.18, h * 0.3, -2.3, -0.84); g.stroke(); }
  else if (code === 'EN') { g.fillStyle = '#1f3a8a'; g.fillRect(x, y, w, h); g.lineCap = 'butt'; g.strokeStyle = '#ffffff'; g.lineWidth = h * 0.22; g.beginPath(); g.moveTo(x, y); g.lineTo(-x, -y); g.moveTo(-x, y); g.lineTo(x, -y); g.stroke(); g.strokeStyle = '#d6252e'; g.lineWidth = h * 0.08; g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(x, -h * 0.16, w, h * 0.32); g.fillRect(-h * 0.16, y, h * 0.32, h); g.fillStyle = '#d6252e'; g.fillRect(x, -h * 0.09, w, h * 0.18); g.fillRect(-h * 0.09, y, h * 0.18, h); }
  else if (code === 'FR') bandsV(['#1f3a9a', '#ffffff', '#d6252e']);
  else if (code === 'IT') bandsV(['#1f9a4a', '#ffffff', '#d6252e']);
  else if (code === 'DE') bandsH(['#1a1a1a', '#d6252e', '#ffcc00'], [1, 1, 1]);
  else if (code === 'RU') bandsH(['#ffffff', '#1f4ac8', '#d6252e'], [1, 1, 1]);
  else if (code === 'ES') bandsH(['#d6252e', '#ffcc00', '#d6252e'], [1, 2, 1]);
  else if (code === 'JP') { g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h); g.fillStyle = '#d6252e'; g.beginPath(); g.arc(0, 0, h * 0.3, 0, 7); g.fill(); }
  g.restore(); g.lineWidth = Math.max(4, h * 0.07); g.strokeStyle = INKC; g.beginPath(); g.roundRect(x, y, w, h, h * 0.12); g.stroke(); }
// bandeira que pula sobre a cabeça do ator (o = { actor, size, dy, code })
const flagAt = (g, api, o = {}) => { const q = api.anchor({ actor: o.actor ?? 0, name: 'head' }); if (!q) return; const L = o.code ? { code: o.code, f0: o.f0 ?? -99 } : langAt(api.f), df = api.f - L.f0;
  const w = api.clamp(q.s * (o.size || 0.42), 90, 230), h = w * 0.66, s = api.popScale(df, 0.3, 9), rot = Math.sin(df * 0.55) * Math.exp(-df * 0.12) * 0.35;
  let fx = q.x + (o.dx || 0) * q.s, fy = q.y - q.s * (o.dy ?? 0.62) - h / 2; if (fy < api.H * 0.19 + h / 2) { fy = api.H * 0.19 + h / 2; fx = q.x + q.s * 0.62; } fx = api.clamp(fx, w / 2 + 40, api.W - w / 2 - 40);
  g.save(); g.translate(fx, fy); g.rotate(rot - 0.06); g.scale(s, s);
  g.fillStyle = 'rgba(20,10,40,0.25)'; g.beginPath(); g.roundRect(-w / 2 + 6, -h / 2 + 8, w, h, h * 0.12); g.fill(); drawFlag(g, L.code, w, h);
  g.font = `${Math.round(h * 0.36)}px ${api.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = h * 0.12; g.strokeStyle = INKC; g.fillStyle = '#ffffff'; g.strokeText(LABEL[L.code], 0, h / 2 + h * 0.3); g.fillText(LABEL[L.code], 0, h / 2 + h * 0.3);
  g.restore();
  if (df >= 0 && df < 7 && L.f0 > 0) { g.save(); g.globalAlpha = 1 - df / 7; g.strokeStyle = Y; g.lineWidth = 8; g.lineCap = 'round'; const cx = fx, cy = fy; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, r0 = w * 0.6 + df * 9, r1 = r0 + 26; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.8); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.8); g.stroke(); } g.restore(); } };
const flagP = (o) => (g, api) => flagAt(g, api, o);
const both = (...fs) => (g, api) => fs.forEach((fn) => fn(g, api));
// balão de pensamento com bandeira e texto
const thoughtP = (text, code, f0) => (g, api) => { const q = api.anchor({ actor: 0, name: 'head' }); if (!q) return; const df = api.f - f0, s = api.popScale(df, 0.2, 10); if (df < 0) return;
  const w = 760, h = 230, cx = api.clamp(q.x + q.s * 0.15, w / 2 + 30, api.W - w / 2 - 30), cy = Math.max(q.y - q.s * 0.95, api.H * 0.13 + h / 2); g.save(); g.lineWidth = 9; g.strokeStyle = INKC; g.fillStyle = '#ffffff';
  for (const [k, r] of [[0.3, 20], [0.62, 30]]) { const hx = q.x + q.s * 0.3, hy = q.y - q.s * 0.3; g.beginPath(); g.arc(api.lerp(hx, cx, k), api.lerp(hy, cy + h * 0.4, k), r * s, 0, 7); g.fill(); g.stroke(); }
  g.translate(cx, cy); g.scale(s, s); g.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.ellipse(Math.cos(a) * w * 0.4, Math.sin(a) * h * 0.38, w * 0.16, h * 0.24, 0, 0, 7); } g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, 0, w * 0.44, h * 0.42, 0, 0, 7); g.fill();
  g.save(); g.translate(-w * 0.3, 0); drawFlag(g, code, 110, 74); g.restore();
  g.fillStyle = INKC; g.font = `52px ${api.FONT}`; const tw = g.measureText(text).width, fs = Math.min(52, 52 * (w * 0.6) / tw); g.font = `${Math.floor(fs)}px ${api.FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, -w * 0.2, 4); g.restore(); };
// zíper na boca (fecha entre f0 e f0+zf quadros)
const zipP = (f0, zf = 12) => (g, api) => { const q = api.anchor({ actor: 0, name: 'mouth' }); if (!q) return; const k = api.clamp((api.f - f0) / zf), w = q.s * 0.3; if (api.f < f0 - 1) return;
  g.save(); g.translate(q.x, q.y); g.lineWidth = 6; g.strokeStyle = INKC; g.fillStyle = '#c8ccd8'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2 + w * k, 0); g.stroke();
  for (let i = 0; i <= 8 * k; i++) { const x = -w / 2 + (w / 8) * i; g.beginPath(); g.moveTo(x, -9); g.lineTo(x, 9); g.stroke(); }
  const px = -w / 2 + w * k; g.fillStyle = '#e0b048'; g.beginPath(); g.roundRect(px - 9, -4, 18, 34, 5); g.fill(); g.stroke(); g.restore(); };
// moldura de gravação do celular
const recP = (g, api) => { const { W, H, f } = api, m = 60, L = 120; g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.lineCap = 'round';
  for (const [x, y, dx, dy] of [[m, m + 40, 1, 1], [W - m, m + 40, -1, 1], [m, H - m - 260, 1, -1], [W - m, H - m - 260, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * L); g.lineTo(x, y); g.lineTo(x + dx * L, y); g.stroke(); }
  if (Math.floor(f / 15) % 2 === 0) { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(m + 70, m + 120, 20, 0, 7); g.fill(); }
  g.fillStyle = '#ffffff'; g.font = `48px ${api.FONT}`; g.textBaseline = 'middle'; g.fillText('REC', m + 104, m + 122); g.restore(); };
// feed de comentários (tela de celular)
const COMMENTS = [
  { f: 1786, user: '@marcia.lima', text: ['SOCORRO, O CARA É UM', 'TRADUTOR BUGADO KKKKK'], c: '#e85a9a' },
  { f: 1820, user: '@prof.idiomas', text: ['O SOTAQUE DO ALEMÃO', 'TÁ ÓTIMO'], c: '#4fb060' },
  { f: 1845, user: '@tia.neide', text: ['MEU SOBRINHO', 'TAMBÉM É ASSIM'], c: '#f2a81e' },
  { f: 1873, user: '@joao_games', text: ['FALA JAPONÊS AÍ', 'ENTÃO'], c: '#3f8ae8' },
  { f: 1905, user: '@duda.s', text: ['FALA, FALA, FALA!'], c: '#8a5ad8' },
];
const feedP = (g, api) => { const { W, H, f } = api; g.save(); const px = 70, pw = W - 140, top = 150;
  g.fillStyle = '#16142a'; g.beginPath(); g.roundRect(px, top, pw, H - 300, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = INKC; g.stroke();
  const vh = 520; const gr = g.createLinearGradient(0, top + 40, 0, top + 40 + vh); gr.addColorStop(0, '#fff1c8'); gr.addColorStop(1, '#f2a81e'); g.fillStyle = gr; g.beginPath(); g.roundRect(px + 30, top + 40, pw - 60, vh, 30); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(W / 2 - 50, top + 40 + vh / 2 - 60); g.lineTo(W / 2 + 70, top + 40 + vh / 2); g.lineTo(W / 2 - 50, top + 40 + vh / 2 + 60); g.fill(); g.strokeStyle = INKC; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#ffffff'; g.font = `44px ${api.FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('"SOCORRO, ME AJUDEM"', px + 40, top + vh + 100);
  const views = Math.round(api.lerp(3.9, 4.6, api.clamp((f - 1784) / 150)) * 10) / 10; g.fillStyle = '#b8b4d8'; g.font = `36px ${api.FONT}`; g.fillText(`${views.toFixed(1).replace('.', ',')} MI DE VISUALIZAÇÕES`, px + 40, top + vh + 160);
  const vis = COMMENTS.filter((c) => f >= c.f), rowH = 190, y0 = top + vh + 230, maxRows = 4, shift = Math.max(0, vis.length - maxRows);
  vis.forEach((c, i) => { const row = i - shift; if (row < 0) return; const df = f - c.f, s = api.popScale(df, 0.5, 8), slide = (1 - api.clamp(df / 6)) * 80, y = y0 + row * rowH + slide;
    g.save(); g.translate(px + 40, y); g.scale(1, s); g.fillStyle = c.c; g.beginPath(); g.arc(46, 46, 46, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
    g.fillStyle = '#b8b4d8'; g.font = `34px ${api.FONT}`; g.fillText(c.user, 120, 20); g.fillStyle = '#ffffff'; g.font = `44px ${api.FONT}`; c.text.forEach((tl, j) => g.fillText(tl, 120, 72 + j * 52)); g.restore(); });
  g.restore(); };
// ícone de celular com número subindo (viralizou)
const viralP = (g, api) => { const { W, H, f } = api, k = api.clamp((f - 1558) / 20); g.save(); g.translate(W / 2, H * 0.58); g.rotate(-0.08 + Math.sin(f * 0.3) * 0.02); const s = api.popScale(f - 1556, 0.4, 10); g.scale(s, s);
  g.fillStyle = '#231a38'; g.beginPath(); g.roundRect(-190, -330, 380, 660, 50); g.fill(); g.fillStyle = '#6ab8ff'; g.beginPath(); g.roundRect(-160, -290, 320, 560, 26); g.fill();
  g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(0, -40, 90, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-30, -90); g.lineTo(50, -40); g.lineTo(-30, 10); g.fill(); g.restore();
  for (let i = 0; i < 14; i++) { const ff = f - 1562 - i * 2.2; if (ff < 0) continue; const a = api.hash(i) * 6.283, r = 260 + ff * 18, x = W / 2 + Math.cos(a) * r, y = H * 0.58 + Math.sin(a) * r * 0.9; g.save(); g.globalAlpha = api.clamp(1 - ff / 30); g.fillStyle = i % 2 ? '#ff4a6a' : Y; g.font = `80px ${api.FONT}`; g.textAlign = 'center'; g.fillText(i % 2 ? '♥' : '▲', x, y); g.restore(); } };
// várias bandeiras girando em volta da cabeça (o idioma muda sempre)
const roletaP = (f0, speed = 1) => (g, api) => { const q = api.anchor({ actor: 0, name: 'head' }); if (!q) return; const df = api.f - f0; if (df < 0) return; const codes = ['EN', 'FR', 'DE', 'ES', 'JP', 'RU', 'IT', 'BR'];
  codes.forEach((c, i) => { const a = (i / codes.length) * 6.283 + df * 0.06 * speed, rx = q.s * 0.85, ry = q.s * 0.3, x = q.x + Math.cos(a) * rx, y = q.y - q.s * 0.3 + Math.sin(a) * ry, s = api.popScale(df - i * 2, 0.2, 8); if (df - i * 2 < 0) return; g.save(); g.translate(x, y); g.scale(s, s); drawFlag(g, c, 120, 80); g.restore(); }); };

export const HUD = { captions: true,
  caption: { size: 78, emph: /^(good|morning!?|je|ne|comprends|pas!?|peux|contrôler|ma|voix!?|ich|möchte|zwei|brote!?|dos|panes!?|i|cannot|control|my|speech\.?|no!|please,?|need|help!?|necesito|ayuda!?|watashi|wa|nihongo|ga|hanasemasen!?|because|am|dedicated|and|hardworking\.?|isshoukenmei|hatarakimasu!?|da!|just|want|to|be|normal\.?|solo|quiero|ser|brasileira!?|idioma,?|idioma\.?|viraliza\.?|japonês!?)$/i },
  titles: [
    { a: 2, b: 86, text: 'E SE SEU IDIOMA', sub: 'MUDASSE A CADA FRASE?', y: 0.075, size: 96, subSize: 60 },
  ],
  stamps: [
    { a: 401, b: B('passageira'), text: 'PASSAGEIRA?', y: 0.2, size: 120, rot: -7, bg: '#2a5ad8' },
    { a: 600, b: B('alemao'), text: 'ALEMÃO?!', y: 0.16, size: 130, rot: 6, bg: '#1a1a1a', color: '#ffcc00' },
    { a: 1408, b: B('escolher'), text: 'RECEITA', y: 0.16, size: 120, rot: -6, bg: '#d6252e' },
    { a: 1567, b: B('viraliza'), text: 'VIRALIZOU!', y: 0.17, size: 140, rot: -8, bg: '#ff2a5a' },
    { a: 2762, b: B('proximo'), text: 'REPROVADO', y: 0.2, size: 140, rot: -9, bg: '#d6252e' },
    { a: 3247, b: B('parar'), text: 'MODO SILÊNCIO', y: 0.17, size: 110, rot: -5, bg: '#231a38' },
  ],
  numbers: [
    { a: 1558, b: B('viraliza'), from: 12, to: 4000000, frames: 30, curve: 'in', label: 'VISUALIZAÇÕES', locale: 'pt-BR', y: 0.28, size: 130, endColor: Y },
  ],
  counters: [
    { a: 1019, b: B('voix'), n: 3, steps: [1020, 1091, 1152], y: 0.065 },
  ],
  boxes: [
    { a: 1410, b: B('escolher'), x: 0.5, y: 0.27, lines: [{ t: 'ESCOLHER UM IDIOMA', s: 50, c: Y }, { t: 'USO CONTÍNUO', s: 34 }] },
    { a: 2376, b: B('dedicado'), x: 0.27, y: 0.2, lines: [{ t: 'DEDICADO', s: 46 }] },
    { a: 2400, b: B('dedicado'), x: 0.7, y: 0.36, lines: [{ t: 'PONTUAL', s: 46 }] },
    { a: 2440, b: B('dedicado'), x: 0.32, y: 0.32, lines: [{ t: 'EM EQUIPE', s: 46 }] },
    { a: 2650, b: B('vaga'), x: 0.5, y: 0.13, lines: [{ t: 'VAGA', s: 34 }, { t: 'ATENDIMENTO', s: 56, c: Y }, { t: 'AO PÚBLICO', s: 56, c: Y }] },
  ],
  cards: [
    { a: 2083, b: B('semanas'), bg: '#0c1440', bg2: '#2a3a8a', y: 0.42, lines: [{ t: 'SEMANAS', s: 150, c: Y }, { t: 'DEPOIS', s: 150 }, { t: 'E 6 IDIOMAS', s: 56, c: '#b8c4ff', rule: true }] },
  ],
};

const COZ = { type: 'cozinha' }, PAD = { type: 'padaria' }, CON = { type: 'consultorio' }, QUA = { type: 'quarto' }, ESC = { type: 'escritorio' };
const RUA = { type: 'rua' }, RUAN = { type: 'rua', night: true };
const CLOSE = { pos: [0.35, 1.42, 3.3], look: [0, 1.3, 0], fov: 42 };     // close do gancho (e do último plano: loop)
export const SHOTS = [
  // ---- casa: bom dia ----
  shot('gancho', { scene: COZ, bgBlur: 3, captionY: 0.76, paint: flagP({}),
    actors: [hero([0, 0, 0], 'wave', { eyes: 'happy', mouth: 'grin', brow: 0.4 }, { seq: [{ at: T('gancho', 50), anim: 'hold', p: { eyes: 'shock', mouth: 'o', brow: 0.7, sweat: true } }], deform: [{ at: T('gancho', 50), type: 'stretch' }] })],
    vfx: [{ type: 'emote', at: T('gancho', 52), text: '?', anchor: { actor: 0, name: 'head', off: [-0.42, -0.2] }, dur: 1.0 }],
    cam: { from: CLOSE, slowPush: true, punch: { at: T('gancho', 50), scale: 1.2, hold: 0.5, release: 8 } } }),
  shot('ue', { scene: COZ, bgBlur: 2,
    actors: [tn({ ...MAE, hold: { R: 'cup' } }, 'mae', [0.3, 0, -0.6], 'hold', { eyes: 'big', mouth: 'o', brow: 0.6, turn: -0.4, look: [-0.5, 0] }, { seq: [{ at: T('ue', 110), anim: 'hips', p: { eyes: 'squint', mouth: 'talk', brow: -0.5, turn: -0.3, look: [-0.6, 0] } }], deform: [{ at: T('ue', 90), type: 'stretch' }] }),
      hero([-1.5, 0, 1.6], 'stand', { eyes: 'big', mouth: 'flat', turn: 0.6, look: [0.6, 0] }, { talk: false })],
    vfx: [{ type: 'emote', at: T('ue', 92), text: '?!', anchor: { actor: 0, name: 'head', off: [0.45, 0] }, dur: 0.9 }],
    cam: { from: { pos: [-0.4, 1.5, 4.6], look: [0.2, 1.25, -0.6], fov: 42 }, to: { pos: [-0.2, 1.45, 3.7], look: [0.25, 1.3, -0.6], fov: 42 }, ease: 'inOut' } }),
  shot('naosei', { scene: COZ, bgBlur: 2, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'shrug', { eyes: 'big', mouth: 'talk', brow: -0.6, worry: true, sweat: true })],
    cam: { from: { pos: [0.8, 1.2, 4.4], look: [0, 1.1, 0], fov: 44 }, to: { pos: [0.5, 1.3, 3.8], look: [0, 1.2, 0], fov: 44 }, ease: 'out' } }),
  shot('frances', { scene: COZ, bgBlur: [2, 5], captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'facepalm', { eyes: 'shock', mouth: 'o', brow: 0.7, sweat: true }, { seq: [{ at: T('frances', 252), anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.8, sweat: true } }], deform: [{ at: T('frances', 219), type: 'stretch' }] })],
    vfx: [{ type: 'shock', at: T('frances', 219), anchor: { actor: 0, name: 'face' } }],
    cam: { keys: [{ at: 0, pos: [0.5, 1.35, 3.6], look: [0, 1.25, 0], fov: 44 }, { at: 1.9, pos: [0.25, 1.45, 2.7], look: [0, 1.35, 0], fov: 42, roll: -4, ease: 'out' }], impacts: [{ at: T('frances', 219), amp: 0.04 }] } }),
  shot('passando', { scene: COZ, bgBlur: 1.5,
    actors: [tn({ ...MAE }, 'mae', [1.6, 0, -0.4], 'walk', { eyes: 'big', mouth: 'talk', brow: -0.7, worry: true }, { move: [0.55, 0, -0.1], u1: 0.55, ease: 'out', seq: [{ at: 0.9, anim: 'point', p: { eyes: 'big', mouth: 'talk', brow: -0.7, worry: true, turn: -0.5, look: [-0.6, 0.2] } }] }),
      hero([-0.6, 0, 0], 'stand', { eyes: 'line', mouth: 'wobble', brow: -0.4, sweat: true, turn: 0.4, look: [0.5, 0] }, { talk: false })],
    paint: flagP({ actor: 1 }),
    cam: { from: { pos: [0.2, 1.35, 5.2], look: [0.1, 1.05, -0.2], fov: 44 }, orbit: { deg: 14, around: [0, 1, -0.2] } } }),
  shot('comeco', { scene: COZ,
    actors: [hero([-0.2, 0, 0.1], 'sit', { eyes: 'lids', mouth: 'flat', brow: 0.1, look: [0.3, -0.3] }, { seq: [{ at: T('comeco', 363), anim: 'shrug', p: { eyes: 'happy', mouth: 'smile', brow: 0.3 } }] })],
    props: [{ type: 'mesa', pos: [0.2, 0, 0.6], opts: { w: 1.4, color: 0xe8b060 }, front: true }, { type: 'tigela', pos: [0.0, 0.82, 0.7], front: true }],
    cam: { from: { pos: [2.6, 2.2, 4.4], look: [0, 0.8, 0], fov: 44 }, to: { pos: [1.4, 1.6, 3.6], look: [0, 0.9, 0.2], fov: 44 }, ease: 'inOut' } }),
  shot('passageira', { scene: COZ, out: 'whip', outDir: 'right', bgBlur: 3,
    actors: [hero([-0.2, 0, 0.1], 'sit', { eyes: 'happy', mouth: 'smile', brow: 0.3 }, { seq: [{ at: T('passageira', 405), anim: 'raise', p: { eyes: 'squint', mouth: 'smirk', brow: 0.6 } }] })],
    props: [{ type: 'mesa', pos: [0.2, 0, 0.6], opts: { w: 1.4, color: 0xe8b060 }, front: true }, { type: 'tigela', pos: [0.0, 0.82, 0.7], front: true }],
    vfx: [{ type: 'glint', at: T('passageira', 406), anchor: { actor: 0, name: 'head', off: [0.3, 0.2] }, size: 1.0 }],
    cam: { from: { pos: [0.6, 1.1, 3.0], look: [-0.1, 0.95, 0.1], fov: 42 }, slowPush: true } }),
  // ---- padaria ----
  shot('pao', { scene: RUA, transition: 'whip', whipDir: 'right', out: 'zoomIn', speed: { dir: 'left', alpha: 0.25 },
    actors: [hero([-6.5, 0, -2.4], 'walk', { eyes: 'happy', mouth: 'smile', brow: 0.3 }, { move: [-2.2, 0, -3.6], ease: 'linear', talk: false })],
    vfx: [{ type: 'glint', at: T('pao', 477), anchor: [-1.6, 3.4, -4.8], size: 2.0 }],
    cam: { follow: { actor: 0, y: 1.2, lag: 0.1, truck: 1 }, from: { pos: [-5.0, 1.6, 3.2], look: [-6.5, 1.2, -2.4], fov: 46 }, to: { pos: [-1.2, 1.8, 2.6], look: [-1.8, 1.6, -4.4], fov: 44 }, ease: 'inOut' } }),
  shot('pedido', { scene: PAD, transition: 'zoomIn', bgBlur: 1.5, captionY: 0.78, paint: flagP({ actor: 1 }),
    actors: [{ type: 'toon', scale: CAST_SCALE, opts: ATEND, pos: [0.9, 0, -1.45], anim: 'stand', p: { eyes: 'dot', mouth: 'smile', brow: 0.2 }, talk: SPK.atendente },
      hero([-0.75, 0, 0.6], 'point', { eyes: 'happy', mouth: 'talk', brow: 0.4, turn: 0.4, look: [0.5, 0.1] }, { seq: [{ at: T('pedido', 537), anim: 'raise', p: { eyes: 'happy', mouth: 'talk', brow: 0.4, turn: 0.4 } }] })],
    props: [{ type: 'balcao', pos: [0.9, 0, -1.0], opts: { w: 2.0 }, front: true }],
    cam: { from: { pos: [-0.3, 1.9, 5.6], look: [0, 1.15, -0.6], fov: 46 }, to: { pos: [-0.1, 1.85, 5.0], look: [0.05, 1.15, -0.6], fov: 46 }, ease: 'inOut' } }),
  shot('alemao', { scene: PAD, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'raise', { eyes: 'shock', mouth: 'talk', brow: 0.8, sweat: true }, { deform: [{ at: T('alemao', 596), type: 'stretch' }] })],
    cam: { from: { pos: [0.3, 1.4, 3.4], look: [0, 1.3, 0], fov: 42 }, zoom: [{ at: T('alemao', 596), to: 1.3, frames: 6 }], impacts: [{ at: T('alemao', 596), amp: 0.035 }] } }),
  shot('comoe', { scene: PAD, bgBlur: 3, captionY: 0.78,
    actors: [{ type: 'toon', scale: CAST_SCALE, opts: ATEND, pos: [0, 0, -0.3], anim: 'hips', p: { eyes: 'squint', mouth: 'talk', brow: -0.7, tilt: 8 }, talk: SPK.atendente }],
    props: [{ type: 'balcao', pos: [0, 0, 0.4], opts: { w: 2.0 }, front: true }],
    cam: { from: { pos: [0.4, 1.95, 3.3], look: [0, 1.4, -0.3], fov: 42 }, slowPush: true, rollTo: 4 } }),
  shot('doispaes', { scene: PAD, bgBlur: 3, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'raise', { eyes: 'big', mouth: 'talk', brow: -0.4, worry: true })],
    cam: { from: { pos: [-0.5, 1.3, 3.6], look: [0, 1.2, 0], fov: 42 }, to: { pos: [-0.3, 1.35, 3.2], look: [0, 1.25, 0], fov: 42 }, ease: 'out' } }),
  shot('dospanes', { scene: PAD, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'raise', { eyes: 'shock', mouth: 'talk', brow: 0.8, sweat: true }, { seq: [{ at: T('dospanes', 762), anim: 'facepalm', p: { eyes: 'line', mouth: 'frown', brow: -0.4 } }], deform: [{ at: T('dospanes', 740), type: 'stretch' }] })],
    cam: { from: { pos: [0.4, 1.4, 3.0], look: [0, 1.3, 0], fov: 42 }, punch: { at: T('dospanes', 740), scale: 1.25, hold: 0.4, release: 8 }, impacts: [{ at: T('dospanes', 740), amp: 0.03 }] } }),
  shot('irmao', { scene: PAD, transition: 'flash', out: 'whip', outDir: 'left', hitstop: [{ at: T('irmao', 782), frames: 3 }],
    actors: [{ type: 'toon', scale: CAST_SCALE, opts: ATEND, pos: [0, 0, -1.3], anim: 'spread', p: { eyes: 'shock', mouth: 'scream', brow: -0.9, anger: true }, talk: SPK.atendente, deform: [{ at: T('irmao', 782), type: 'stretch' }], seq: [{ at: T('irmao', 808), anim: 'pointUp', p: { eyes: 'squint', mouth: 'scream', brow: -0.9, anger: true, look: [0.3, 0.8] } }] }],
    props: [{ type: 'balcao', pos: [0, 0, -0.9], opts: { w: 2.2 }, front: true, deform: [{ at: T('irmao', 782), type: 'squash', amp: 0.15 }] }],
    vfx: [{ type: 'impact', at: T('irmao', 782), anchor: [0, 0.9, -0.9], size: 1.4 }, { type: 'glint', at: T('irmao', 824), anchor: [3.1, 2.4, -2.9], size: 2.2 }],
    cam: { keys: [{ at: 0, pos: [0, 2.0, 3.6], look: [0, 1.35, -1.4], fov: 44 }, { at: T('irmao', 805), pos: [0.2, 2.0, 3.4], look: [0, 1.4, -1.4], fov: 44, ease: 'linear' }, { at: T('irmao', 822), pos: [1.0, 1.9, 2.6], look: [2.6, 2.3, -2.9], fov: 42, ease: 'out' }], impacts: [{ at: T('irmao', 782), amp: 0.07, roll: 3 }] } }),
  // ---- médico ----
  shot('desesperado', { scene: RUA, transition: 'whip', whipDir: 'left', out: 'zoomIn', speed: { dir: 'left', alpha: 0.35 },
    actors: [hero([-1.6, 0, -2.4], 'run', { eyes: 'shock', mouth: 'scream', brow: 0.8, sweat: true, worry: true }, { move: [3.0, 0, -3.8], ease: 'linear', talk: false })],
    vfx: [{ type: 'dust', at: 0.2, repeat: 0.25, anchor: { actor: 0, name: 'footL' }, size: 0.6 }, { type: 'glint', at: T('desesperado', 915), anchor: [3.0, 3.4, -4.8], size: 2.0 }],
    cam: { follow: { actor: 0, y: 1.1, lag: 0.1, truck: 1 }, from: { pos: [-1.0, 1.4, 2.8], look: [-1.6, 1.1, -2.4], fov: 46 }, to: { pos: [3.4, 1.7, 2.6], look: [3.0, 1.6, -4.4], fov: 44 }, shake: 0.012 } }),
  shot('pode', { scene: CON, transition: 'zoomIn', bgBlur: 1.5,
    actors: [tn({ ...MED, hold: { R: 'paper' } }, 'medico', [0.9, 0, -1.2], 'hold', { eyes: 'lids', mouth: 'smile', brow: 0.2, turn: -0.4, look: [-0.5, 0] }),
      hero([-1.0, 0, 0.3], 'stand', { eyes: 'big', mouth: 'wobble', brow: -0.5, sweat: true, turn: 0.4, look: [0.5, 0] }, { talk: false })],
    props: [{ type: 'mesa', pos: [0.9, 0, -0.6], opts: { w: 1.6, color: 0xf2f2f8, laptop: 0.4, papers: -0.4 }, front: true }],
    cam: { from: { pos: [-0.2, 1.5, 4.9], look: [0, 1.15, -0.5], fov: 44 }, to: { pos: [0.3, 1.45, 4.2], look: [0.2, 1.15, -0.5], fov: 44 }, ease: 'inOut' } }),
  shot('fala', { scene: CON, bgBlur: 2.5, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'spread', { eyes: 'big', mouth: 'talk', brow: -0.6, worry: true, sweat: true })],
    cam: { from: { pos: [-0.6, 1.3, 4.0], look: [0, 1.15, 0], fov: 44 }, to: { pos: [-0.3, 1.4, 3.4], look: [0, 1.25, 0], fov: 42 }, ease: 'inOut' } }),
  shot('cannot', { scene: CON, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'panic', { eyes: 'shock', mouth: 'talk', brow: 0.8, sweat: true }, { deform: [{ at: T('cannot', 1093), type: 'stretch' }] })],
    cam: { from: { pos: [0.5, 1.45, 3.1], look: [0, 1.35, 0], fov: 42 }, punch: { at: T('cannot', 1093), scale: 1.2, hold: 0.5, release: 10 }, rollTo: -3 } }),
  shot('voix', { scene: CON, bgBlur: [3, 6], captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'facepalm', { eyes: 'shock', mouth: 'talk', brow: 0.9, sweat: true, tears: true }, { deform: [{ at: T('voix', 1154), type: 'jelly' }], seq: [{ at: T('voix', 1213), anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.9, sweat: true, tears: true } }] })],
    vfx: [{ type: 'stars', at: T('voix', 1214), anchor: { actor: 0, name: 'head', off: [0, 0.3] }, size: 1 }],
    cam: { keys: [{ at: 0, pos: [-0.6, 1.0, 3.6], look: [0, 1.25, 0], fov: 44, roll: 6 }, { at: 3.0, pos: [-0.3, 1.2, 2.8], look: [0, 1.35, 0], fov: 42, roll: 9, ease: 'inOut' }], impacts: [{ at: T('voix', 1154), amp: 0.03 }] } }),
  shot('historico', { scene: CON, bgBlur: 3, captionY: 0.78,
    actors: [tn({ ...MED, hold: { R: 'paper' } }, 'medico', [0, 0, -0.3], 'think', { eyes: 'lids', mouth: 'talk', brow: 0.3, look: [-0.3, -0.2] }, { seq: [{ at: T('historico', 1287), anim: 'hold', p: { eyes: 'squint', mouth: 'talk', brow: -0.3 } }] })],
    vfx: [{ type: 'glint', at: T('historico', 1290), anchor: { actor: 0, name: 'face', off: [-0.1, 0.05] }, size: 0.8 }],
    cam: { from: { pos: [0.6, 1.5, 3.4], look: [0, 1.35, -0.3], fov: 42 }, to: { pos: [0.2, 1.45, 2.9], look: [0, 1.35, -0.3], fov: 42 }, ease: 'inOut' } }),
  shot('nao', { scene: CON, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'spread', { eyes: 'big', mouth: 'scream', brow: -0.8, sweat: true }, { seq: [{ at: T('nao', 1349), anim: 'cross', p: { eyes: 'shock', mouth: 'o', brow: 0.8, sweat: true } }], deform: [{ at: T('nao', 1324), type: 'stretch' }, { at: T('nao', 1349), type: 'hit' }] })],
    cam: { from: { pos: [0.3, 1.4, 3.3], look: [0, 1.3, 0], fov: 42 }, zoom: [{ at: T('nao', 1324), to: 1.18, frames: 5 }, { at: T('nao', 1349), to: 1.42, frames: 5 }], impacts: [{ at: T('nao', 1324), amp: 0.03 }, { at: T('nao', 1349), amp: 0.045 }] } }),
  shot('escolher', { scene: CON, out: 'whip', outDir: 'right', bgBlur: 1.5,
    actors: [tn({ ...MED, hold: { R: 'paper' } }, 'medico', [0.8, 0, -1.2], 'hold', { eyes: 'lids', mouth: 'talk', brow: 0.1, turn: -0.3 }, { seq: [{ at: T('escolher', 1440), anim: 'point', p: { eyes: 'lids', mouth: 'smile', brow: 0.3, turn: -0.4, look: [-0.5, 0] } }] }),
      hero([-1.0, 0, 0.3], 'stand', { eyes: 'line', mouth: 'flat', brow: -0.2, turn: 0.4, look: [0.5, 0] }, { talk: false, seq: [{ at: T('escolher', 1428), anim: 'tired', p: { eyes: 'lids', mouth: 'frown', brow: -0.5 } }] })],
    props: [{ type: 'mesa', pos: [0.8, 0, -0.6], opts: { w: 1.6, color: 0xf2f2f8, laptop: 0.4, papers: -0.4 }, front: true }],
    cam: { keys: [{ at: 0, pos: [0.2, 1.45, 4.4], look: [0.1, 1.2, -0.5], fov: 44 }, { at: T('escolher', 1406), pos: [0.25, 1.45, 4.2], look: [0.1, 1.2, -0.5], fov: 44, ease: 'linear' }, { at: T('escolher', 1426), pos: [0.6, 1.5, 3.0], look: [0.6, 1.35, -1.2], fov: 42, ease: 'out' }] } }),
  // ---- vídeo viral ----
  shot('grava', { scene: QUA, transition: 'whip', whipDir: 'right', bgBlur: 1.5,
    actors: [hero([0, 0, -0.6], 'point', { eyes: 'big', mouth: 'flat', brow: 0.3, turn: 0.4, look: [0.4, -0.2] }, { talk: false, seq: [{ at: T('grava', 1535), anim: 'raise', p: { eyes: 'happy', mouth: 'smile', brow: 0.4 } }] })],
    props: [{ type: 'tripe', pos: [0.7, 0, 0.5] }, { type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    vfx: [{ type: 'glint', at: T('grava', 1513), anchor: { prop: 0, name: 'phone' }, size: 1.0 }],
    cam: { from: { pos: [2.0, 1.6, 4.4], look: [0.2, 1.1, -0.3], fov: 44 }, orbit: { deg: -18, around: [0.2, 1, -0.3] } } }),
  shot('viraliza', { scene: { type: 'card', bg: 0x2a0a3a }, transition: 'flash', out: 'blur', paint: viralP, captionY: 0.86, cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('pessoal', { scene: QUA, transition: 'land', captionY: 0.74, paint: both(recP, flagP({})),
    actors: [hero([0, 0, 0], 'wave', { eyes: 'big', mouth: 'talk', brow: -0.5, worry: true }, { seq: [{ at: T('pessoal', 1650), anim: 'spread', p: { eyes: 'big', mouth: 'talk', brow: -0.7, worry: true } }] })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    cam: { from: { pos: [0.15, 1.5, 2.7], look: [0, 1.35, 0], fov: 46 }, handheld: 0.6, slowPush: true } }),
  shot('please', { scene: QUA, captionY: 0.74, paint: both(recP, flagP({})),
    actors: [hero([0, 0, 0], 'spread', { eyes: 'shock', mouth: 'talk', brow: 0.7, sweat: true }, { deform: [{ at: T('please', 1678), type: 'stretch' }] })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    cam: { from: { pos: [-0.1, 1.5, 2.5], look: [0, 1.38, 0], fov: 46 }, handheld: 0.8, punch: { at: T('please', 1678), scale: 1.15, hold: 0.5, release: 10 } } }),
  shot('necesito', { scene: QUA, captionY: 0.74, out: 'push', outDir: 'up', paint: both(recP, flagP({})),
    actors: [hero([0, 0, 0], 'panic', { eyes: 'shock', mouth: 'talk', brow: 0.8, sweat: true, tears: true })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    cam: { from: { pos: [0.1, 1.45, 2.2], look: [0, 1.38, 0], fov: 46 }, zoom: [{ at: 0.4, to: 0.8, frames: 14 }], handheld: 0.8 } }),
  shot('socorro', { scene: { type: 'card', bg: 0x0c0a1e }, transition: 'push', whipDir: 'up', paint: feedP, captionY: 0.9, cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('japones', { scene: { type: 'card', bg: 0x0c0a1e }, out: 'blur', paint: feedP, captionY: 0.9, cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true, zoom: [{ at: 0.05, to: 1.12, frames: 20 }] } }),
  shot('naosei2', { scene: QUA, transition: 'land', captionY: 0.74, paint: both(recP, flagP({})),
    actors: [hero([0, 0, 0], 'cross', { eyes: 'squint', mouth: 'talk', brow: 0.5 })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    cam: { from: { pos: [0.3, 1.5, 2.8], look: [0, 1.35, 0], fov: 46 }, handheld: 0.5, slowPush: true } }),
  shot('watashi', { scene: QUA, captionY: 0.74, out: 'zoomOut', paint: both(recP, flagP({})), hitstop: [{ at: T('watashi', 2048), frames: 3 }],
    actors: [hero([0, 0, 0], 'cross', { eyes: 'happy', mouth: 'talk', brow: 0.4 }, { seq: [{ at: T('watashi', 2020), anim: 'facepalm', p: { eyes: 'shock', mouth: 'talk', brow: 0.9, sweat: true } }, { at: T('watashi', 2062), anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.9, sweat: true } }], deform: [{ at: T('watashi', 2000), type: 'stretch' }, { at: T('watashi', 2048), type: 'jelly' }] })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    vfx: [{ type: 'shock', at: T('watashi', 2000), anchor: { actor: 0, name: 'face' } }, { type: 'emote', at: T('watashi', 2050), text: '!!', anchor: { actor: 0, name: 'head', off: [0.5, 0] }, dur: 1.0 }],
    cam: { keys: [{ at: 0, pos: [0.3, 1.5, 2.8], look: [0, 1.35, 0], fov: 46 }, { at: T('watashi', 2046), pos: [0.15, 1.48, 2.2], look: [0, 1.4, 0], fov: 44, ease: 'inOut' }], impacts: [{ at: T('watashi', 2048), amp: 0.05, roll: 3 }] } }),
  // ---- entrevista ----
  shot('semanas', { scene: { type: 'card', bg: 0x0c1440 }, transition: 'zoomOut', cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('entrevista', { scene: RUA, transition: 'slide', whipDir: 'left',
    actors: [hero([5.0, 0, -2.2], 'walk', { eyes: 'happy', mouth: 'smile', brow: 0.5 }, { opts: HERO_T, move: [7.4, 0, -3.6], ease: 'linear', talk: false })],
    vfx: [{ type: 'glint', at: T('entrevista', 2156), anchor: [7.6, 3.4, -4.8], size: 2.0 }],
    cam: { follow: { actor: 0, y: 1.2, lag: 0.12, truck: 1 }, from: { pos: [4.0, 1.5, 2.8], look: [5.0, 1.2, -2.2], fov: 46 }, to: { pos: [6.4, 1.9, 2.4], look: [7.5, 1.7, -4.4], fov: 44 }, ease: 'inOut' } }),
  shot('decide', { scene: RUA, out: 'zoomIn', bgBlur: 3,
    actors: [hero([7.4, 0, -3.4], 'hips', { eyes: 'squint', mouth: 'smirk', brow: 0.6 }, { opts: HERO_T, talk: false, seq: [{ at: T('decide', 2245), anim: 'cheer', p: { eyes: 'happy', mouth: 'grin', brow: 0.6 } }], deform: [{ at: T('decide', 2245), type: 'bounce' }] })],
    vfx: [{ type: 'glint', at: T('decide', 2224), anchor: { actor: 0, name: 'chest' }, size: 1.1 }, { type: 'confetti', at: T('decide', 2247), anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [7.9, 1.1, -0.4], look: [7.4, 1.25, -3.4], fov: 42 }, slowPush: true, punch: { at: T('decide', 2245), scale: 1.12 } } }),
  shot('porque', { scene: ESC, transition: 'zoomIn', bgBlur: 2,
    actors: [tn(ENTR, 'entrevistador', [0, 0, -1.4], 'cross', { eyes: 'lids', mouth: 'talk', brow: -0.2 })],
    props: [{ type: 'mesa', pos: [0, 0, -0.7], opts: { w: 2.0, color: 0x5a3a2a, laptop: -0.5, papers: 0.4, cafe: 0.75 }, front: true }],
    cam: { from: { pos: [0.5, 1.4, 3.2], look: [0, 1.25, -1.2], fov: 42 }, to: { pos: [0.3, 1.4, 2.7], look: [0, 1.3, -1.3], fov: 42 }, ease: 'inOut' } }),
  shot('dedicado', { scene: ESC, bgBlur: 2.5, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'hips', { eyes: 'happy', mouth: 'talk', brow: 0.5 }, { opts: HERO_T, seq: [{ at: T('dedicado', 2400), anim: 'point', p: { eyes: 'happy', mouth: 'talk', brow: 0.5, turn: -0.3 } }, { at: T('dedicado', 2440), anim: 'cheer', p: { eyes: 'happy', mouth: 'talk', brow: 0.6 } }] })],
    vfx: [{ type: 'glint', at: T('dedicado', 2378), anchor: { actor: 0, name: 'head', off: [0.3, 0.2] }, size: 0.9 }],
    cam: { from: { pos: [-0.8, 1.2, 4.2], look: [0, 1.1, 0], fov: 44 }, orbit: { deg: 20, around: [0, 1.1, 0] } } }),
  shot('because', { scene: ESC, bgBlur: 1.5, paint: flagP({ actor: 1 }),
    actors: [tn(ENTR, 'entrevistador', [1.0, 0, -1.4], 'cross', { eyes: 'lids', mouth: 'flat', brow: 0.6, turn: -0.4, look: [-0.5, 0] }, { seq: [{ at: T('because', 2491), anim: 'think', p: { eyes: 'squint', mouth: 'flat', brow: 0.8, turn: -0.4 } }] }),
      hero([-0.7, 0, 0.2], 'hips', { eyes: 'happy', mouth: 'talk', brow: 0.4, turn: 0.4, look: [0.5, 0] }, { opts: HERO_T })],
    props: [{ type: 'mesa', pos: [1.0, 0, -0.7], opts: { w: 1.8, color: 0x5a3a2a, laptop: -0.4, papers: 0.4 }, front: true }],
    cam: { from: { pos: [-0.2, 1.6, 5.4], look: [0.1, 1.15, -0.6], fov: 46 }, to: { pos: [0.1, 1.55, 4.9], look: [0.15, 1.15, -0.6], fov: 46 }, ease: 'inOut' } }),
  shot('isshou', { scene: ESC, bgBlur: 3, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'crouch', { eyes: 'closed', mouth: 'talk', brow: 0.5 }, { opts: HERO_T, deform: [{ at: T('isshou', 2546), type: 'squash' }], seq: [{ at: T('isshou', 2590), anim: 'stand', p: { eyes: 'shock', mouth: 'o', brow: 0.8, sweat: true } }] })],
    vfx: [{ type: 'emote', at: T('isshou', 2592), text: '?!', anchor: { actor: 0, name: 'head', off: [0.5, 0] }, dur: 0.6 }],
    cam: { from: { pos: [0.5, 1.2, 3.6], look: [0, 1.0, 0], fov: 44 }, zoom: [{ at: T('isshou', 2546), to: 1.2, frames: 8 }], impacts: [{ at: T('isshou', 2546), amp: 0.025 }] } }),
  shot('vaga', { scene: ESC, bgBlur: 3, captionY: 0.8,
    actors: [tn(ENTR, 'entrevistador', [0, 0, -1.4], 'hold', { eyes: 'lids', mouth: 'talk', brow: 0.7, tilt: -6 }, { seq: [{ at: T('vaga', 2650), anim: 'point', p: { eyes: 'lids', mouth: 'talk', brow: 0.7, turn: 0.2 } }] })],
    props: [{ type: 'mesa', pos: [0, 0, -0.7], opts: { w: 2.0, color: 0x5a3a2a, laptop: -0.5, papers: 0.4, cafe: 0.75 }, front: true }],
    cam: { from: { pos: [-0.4, 1.3, 2.6], look: [0, 1.3, -1.4], fov: 42 }, slowPush: true, rollTo: -4 } }),
  shot('sim', { scene: ESC, bgBlur: 4, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'cheer', { eyes: 'happy', mouth: 'talk', brow: 0.6 }, { opts: HERO_T, deform: [{ at: T('sim', 2713), type: 'bounce' }] })],
    cam: { from: { pos: [0.3, 1.4, 3.2], look: [0, 1.3, 0], fov: 42 }, slowPush: true } }),
  shot('da', { scene: ESC, bgBlur: 5, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'cheer', { eyes: 'shock', mouth: 'talk', brow: 0.9, sweat: true }, { opts: HERO_T, deform: [{ at: T('da', 2738), type: 'stretch' }] })],
    vfx: [{ type: 'shock', at: T('da', 2738), anchor: { actor: 0, name: 'face' } }],
    cam: { from: { pos: [0.3, 1.45, 3.7], look: [0, 1.32, 0], fov: 42 }, zoom: [{ at: T('da', 2738), to: 1.22, frames: 4 }], impacts: [{ at: T('da', 2738), amp: 0.05 }] } }),
  shot('proximo', { scene: ESC, transition: 'flash', out: 'blur',
    actors: [tn(ENTR, 'entrevistador', [0.9, 0, -1.4], 'point', { eyes: 'squint', mouth: 'scream', brow: -0.8, turn: 0.6, look: [0.8, 0] }, { deform: [{ at: T('proximo', 2762), type: 'stretch' }] }),
      hero([-0.55, 0, 0.3], 'panic', { eyes: 'shock', mouth: 'scream', brow: 0.8, sweat: true }, { opts: HERO_T, talk: false, exit: 'right', exitAt: T('proximo', 2775) })],
    props: [{ type: 'mesa', pos: [0.9, 0, -0.7], opts: { w: 1.8, color: 0x5a3a2a, laptop: -0.4, papers: 0.4 }, front: true }],
    vfx: [{ type: 'impact', at: T('proximo', 2763), anchor: { actor: 0, name: 'handR' }, size: 1.0 }],
    cam: { from: { pos: [0.1, 1.6, 5.3], look: [0.15, 1.15, -0.5], fov: 46 }, impacts: [{ at: T('proximo', 2762), amp: 0.06, roll: 3 }] } }),
  // ---- noite: o idioma sempre muda ----
  shot('percebe', { scene: RUAN, transition: 'land', bgBlur: 1.5, light: { amb: 0x7a8ae0, ambI: 0.8, keyI: 0.55 },
    actors: [hero([0.5, 0.2, -2.3], 'sit', { eyes: 'lids', mouth: 'frown', brow: -0.4, look: [-0.2, -0.4] }, { talk: false })],
    props: [{ type: 'meioFio', pos: [0.5, 0, -2.3] }, { type: 'chuva', pos: [0.5, 0, -1.5], opts: { w: 6, h: 5, n: 140 } }],
    cam: { from: { pos: [2.6, 1.0, 3.2], look: [0.5, 0.8, -2.3], fov: 44 }, to: { pos: [1.6, 0.9, 1.6], look: [0.5, 0.85, -2.3], fov: 44 }, ease: 'inOut' } }),
  shot('importa', { scene: RUAN, bgBlur: 4, captionY: 0.8, paint: roletaP(2860, 1),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'flat', brow: -0.3, look: [0.4, 0.5] }, { talk: false, seq: [{ at: T('importa', 2883), anim: 'think', p: { eyes: 'big', mouth: 'flat', brow: -0.5, look: [-0.4, 0.5] } }] })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    cam: { from: { pos: [0.4, 1.3, 3.2], look: [0, 1.0, 0], fov: 42 }, orbit: { deg: 16, around: [0, 1, 0] } } }),
  shot('muda', { scene: RUAN, bgBlur: 6, captionY: 0.8, paint: roletaP(2860, 4),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'dizzy', mouth: 'wobble', brow: -0.6, sweat: true }, { talk: false })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    vfx: [{ type: 'stars', at: T('muda', 2925), anchor: { actor: 0, name: 'head', off: [0, 0.3] } }],
    cam: { from: { pos: [0.3, 1.2, 2.8], look: [0, 1.05, 0], fov: 42 }, dolly: { to: 0.6 }, rollTo: 6 } }),
  shot('normal', { scene: RUAN, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'talk', brow: -0.7, tears: true, worry: true })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    cam: { from: { pos: [-0.5, 1.1, 3.0], look: [0, 1.0, 0], fov: 42 }, slowPush: true } }),
  shot('normal2', { scene: RUAN, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'talk', brow: -0.8, tears: true, worry: true }, { seq: [{ at: T('normal2', 3047), anim: 'sit', p: { eyes: 'big', mouth: 'talk', brow: -0.9, tears: true, worry: true } }] })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    cam: { from: { pos: [0.5, 1.05, 2.6], look: [0, 1.0, 0], fov: 42 }, slowPush: true } }),
  shot('normal3', { scene: RUAN, bgBlur: 2, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0.2, 0], 'tired', { eyes: 'line', mouth: 'talk', brow: -0.8, tears: true })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 6, h: 5, n: 140 } }],
    cam: { from: { pos: [0.2, 2.8, 3.4], look: [0, 0.9, 0], fov: 46 }, to: { pos: [0.2, 3.4, 4.4], look: [0, 0.8, 0], fov: 46 }, ease: 'inOut' } }),
  shot('ideia', { scene: RUAN, bgBlur: 2,
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'frown', brow: -0.5 }, { talk: false, seq: [{ at: T('ideia', 3204), anim: 'pointUp', p: { eyes: 'big', mouth: 'grin', brow: 0.7 } }], path: [{ at: T('ideia', 3204), pos: [0, 0.2, 0] }, { at: T('ideia', 3212), pos: [0, 0, 0], land: true }], deform: [{ at: T('ideia', 3204), type: 'stretch' }] })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }],
    vfx: [{ type: 'emote', at: T('ideia', 3205), text: '!', anchor: { actor: 0, name: 'head', off: [0.45, 0.05] }, dur: 1.0 }, { type: 'glint', at: T('ideia', 3206), anchor: { actor: 0, name: 'head', off: [0.2, 0.55] }, size: 1.6 }],
    cam: { from: { pos: [0.5, 1.2, 3.6], look: [0, 1.1, 0], fov: 44 }, punch: { at: T('ideia', 3205), scale: 1.18, hold: 0.6, release: 10 } } }),
  shot('parar', { scene: RUAN, bgBlur: 5, captionY: 0.8, paint: zipP(3250, 12),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'squint', mouth: 'flat', brow: 0.6 }, { talk: false, seq: [{ at: T('parar', 3264), anim: 'hips', p: { eyes: 'happy', mouth: 'flat', brow: 0.4 } }] })],
    cam: { from: { pos: [0.25, 1.5, 2.4], look: [0, 1.42, 0], fov: 40 }, slowPush: true } }),
  // ---- manhã seguinte, cozinha: pensamento (mesmo enquadramento do gancho: loop) ----
  shot('paz1', { scene: COZ, transition: 'dissolve', bgBlur: 3, captionY: 0.8, paint: both(zipP(3000, 1), thoughtP('FINALMENTE, PAZ.', 'BR', 3286)),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'closed', mouth: 'flat', brow: 0.3 }, { talk: false })],
    cam: { from: { pos: [0.6, 1.25, 4.6], look: [0, 1.38, 0], fov: 44 }, slowPush: true } }),
  shot('paz2', { scene: COZ, bgBlur: 3, captionY: 0.8, paint: both(zipP(3000, 1), thoughtP('FINALMENTE, PAZ.', 'ES', 3342)),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'closed', mouth: 'flat', brow: 0.2 }, { talk: false, seq: [{ at: T('paz2', 3365), anim: 'stand', p: { eyes: 'lids', mouth: 'flat', brow: -0.2, look: [0.4, 0.5] } }] })],
    cam: { from: { pos: [0.5, 1.3, 4.4], look: [0, 1.4, 0], fov: 44 }, zoom: [{ at: T('paz2', 3342), to: 1.08, frames: 10 }] } }),
  shot('paz3', { scene: COZ, bgBlur: 3, captionY: 0.8, paint: both(zipP(3000, 1), thoughtP('FINALMENTE...', 'IT', 3398)),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'big', mouth: 'flat', brow: -0.4, look: [0.4, 0.6], sweat: true }, { talk: false })],
    cam: { from: { pos: [0.45, 1.3, 4.2], look: [0, 1.4, 0], fov: 43 }, zoom: [{ at: T('paz3', 3398), to: 1.1, frames: 8 }] } }),
  shot('tag', { scene: COZ, bgBlur: 3, captionY: 0.78, paint: both(zipP(3000, 1), (g, api) => (api.f < 3500 ? thoughtP('FINALMENTE...', 'IT', 3396) : thoughtP('WAS?!', 'DE', 3500))(g, api)),
    actors: [hero([0, 0, 0], 'hold', { eyes: 'big', mouth: 'flat', brow: -0.3, look: [0.4, 0.6], sweat: true }, { talk: false, seq: [{ at: T('tag', 3500), anim: 'hold', p: { eyes: 'shock', mouth: 'flat', brow: 0.7, sweat: true, look: [0, 0] } }], deform: [{ at: T('tag', 3500), type: 'stretch' }] })],
    vfx: [{ type: 'emote', at: T('tag', 3503), text: '?', anchor: { actor: 0, name: 'head', off: [-0.4, -0.25] }, dur: 1.5 }],
    cam: { keys: [{ at: 0, pos: [0.45, 1.3, 4.3], look: [0, 1.4, 0], fov: 43 }, { at: T('tag', 3500), pos: [0.4, 1.32, 4.0], look: [0, 1.38, 0], fov: 42, ease: 'linear' }, { at: T('tag', 3560), pos: CLOSE.pos, look: CLOSE.look, fov: CLOSE.fov, ease: 'out' }], impacts: [{ at: T('tag', 3500), amp: 0.03 }] } }),
];
