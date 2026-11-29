// idioma-muda-toda-frase — stick-slacker, canal Zé Insanidades (comédia). 30 fps, 1080×1920.
// Cenários (cozinha, padaria, consultório, quarto, escritório) e objetos do episódio ficam em EXTRA (nada vai para o kit).
// Bandeirinha sobre a cabeça do protagonista = idioma da frase atual (troca 2 q antes da palavra).
import * as THREE from './lib/three.module.js';
import { box, cyl, sph, ink, REGISTRY } from './models.js';
import { tex, vgrad, checker, wood, signTex, rnd, reseed } from './tex.js';
import HERO_C from './character.js';   // Personagem Principal do canal (não redesenhar nem trocar cores)

export const FPS = 30; export const TOTAL = 2795;
export const WORDS = [{"w": "Bom", "s": 0.0, "e": 0.42}, {"w": "dia,", "s": 0.42, "e": 0.6}, {"w": "mãe!", "s": 0.78, "e": 0.9}, {"w": "Good", "s": 1.22, "e": 1.34}, {"w": "morning!", "s": 1.34, "e": 1.6}, {"w": "Ué?", "s": 2.06, "e": 2.3}, {"w": "Tá", "s": 2.54, "e": 2.66}, {"w": "falando", "s": 2.66, "e": 2.94}, {"w": "inglês", "s": 2.94, "e": 3.26}, {"w": "por", "s": 3.26, "e": 3.44}, {"w": "quê?", "s": 3.44, "e": 3.58}, {"w": "Eu", "s": 3.9, "e": 4.12}, {"w": "não", "s": 4.12, "e": 4.22}, {"w": "sei,", "s": 4.22, "e": 4.56}, {"w": "mãe!", "s": 4.7, "e": 4.86}, {"w": "Je", "s": 5.12, "e": 5.24}, {"w": "ne", "s": 5.24, "e": 5.34}, {"w": "comprends", "s": 5.34, "e": 5.8}, {"w": "pas!", "s": 5.8, "e": 5.98}, {"w": "Você", "s": 6.3, "e": 6.56}, {"w": "tá", "s": 6.56, "e": 6.68}, {"w": "passando", "s": 6.68, "e": 7.02}, {"w": "mal?", "s": 7.02, "e": 7.26}, {"w": "No", "s": 7.48, "e": 7.78}, {"w": "começo,", "s": 7.78, "e": 8.16}, {"w": "parece", "s": 8.18, "e": 8.54}, {"w": "só", "s": 8.54, "e": 8.86}, {"w": "uma", "s": 8.86, "e": 9.02}, {"w": "confusão", "s": 9.02, "e": 9.52}, {"w": "passageira.", "s": 9.52, "e": 10.08}, {"w": "Então", "s": 10.26, "e": 10.52}, {"w": "você", "s": 10.54, "e": 10.82}, {"w": "sai", "s": 10.82, "e": 11.06}, {"w": "pra", "s": 11.06, "e": 11.2}, {"w": "comprar", "s": 11.2, "e": 11.5}, {"w": "pão.", "s": 11.5, "e": 11.74}, {"w": "Bom", "s": 12.08, "e": 12.24}, {"w": "dia,", "s": 12.24, "e": 12.44}, {"w": "me", "s": 12.62, "e": 12.8}, {"w": "vê", "s": 12.8, "e": 12.88}, {"w": "dois", "s": 12.88, "e": 13.08}, {"w": "pães,", "s": 13.08, "e": 13.36}, {"w": "por", "s": 13.44, "e": 13.5}, {"w": "favor.", "s": 13.5, "e": 13.76}, {"w": "Ich", "s": 14.1, "e": 14.26}, {"w": "möchte", "s": 14.26, "e": 14.5}, {"w": "zwei", "s": 14.5, "e": 14.82}, {"w": "Brote!", "s": 14.82, "e": 15.18}, {"w": "Como", "s": 15.52, "e": 15.84}, {"w": "é", "s": 15.84, "e": 16.0}, {"w": "que", "s": 16.0, "e": 16.12}, {"w": "é?", "s": 16.12, "e": 16.32}, {"w": "Dois", "s": 16.58, "e": 16.98}, {"w": "pães!", "s": 16.98, "e": 17.52}, {"w": "Dos", "s": 17.72, "e": 17.84}, {"w": "panes!", "s": 17.84, "e": 18.36}, {"w": "Irmão,", "s": 18.7, "e": 19.18}, {"w": "é", "s": 19.26, "e": 19.34}, {"w": "padaria", "s": 19.34, "e": 19.74}, {"w": "brasileira!", "s": 19.74, "e": 20.44}, {"w": "Desesperado,", "s": 21.74, "e": 22.22}, {"w": "você", "s": 22.32, "e": 22.58}, {"w": "corre", "s": 22.58, "e": 22.9}, {"w": "pro", "s": 22.9, "e": 23.06}, {"w": "médico.", "s": 23.06, "e": 23.36}, {"w": "Pode", "s": 23.54, "e": 23.82}, {"w": "me", "s": 23.82, "e": 23.96}, {"w": "explicar", "s": 23.96, "e": 24.26}, {"w": "o", "s": 24.26, "e": 24.4}, {"w": "que", "s": 24.4, "e": 24.46}, {"w": "você", "s": 24.46, "e": 24.7}, {"w": "está", "s": 24.7, "e": 24.86}, {"w": "sentindo?", "s": 24.86, "e": 25.28}, {"w": "Eu", "s": 25.46, "e": 25.76}, {"w": "não", "s": 25.76, "e": 25.86}, {"w": "consigo", "s": 25.86, "e": 26.24}, {"w": "controlar", "s": 26.24, "e": 26.7}, {"w": "minha", "s": 26.7, "e": 26.92}, {"w": "fala.", "s": 26.92, "e": 27.26}, {"w": "I", "s": 27.5, "e": 27.66}, {"w": "cannot", "s": 27.66, "e": 27.88}, {"w": "control", "s": 27.88, "e": 28.28}, {"w": "my", "s": 28.28, "e": 28.46}, {"w": "speech.", "s": 28.46, "e": 28.86}, {"w": "Je", "s": 28.86, "e": 29.24}, {"w": "ne", "s": 29.24, "e": 29.36}, {"w": "peux", "s": 29.36, "e": 29.52}, {"w": "pas", "s": 29.52, "e": 29.68}, {"w": "contrôler", "s": 29.68, "e": 30.1}, {"w": "ma", "s": 30.1, "e": 30.24}, {"w": "voix!", "s": 30.24, "e": 30.48}, {"w": "Algum", "s": 30.74, "e": 31.24}, {"w": "histórico", "s": 31.24, "e": 31.64}, {"w": "de", "s": 31.64, "e": 31.78}, {"w": "problema", "s": 31.78, "e": 32.14}, {"w": "neurológico?", "s": 32.14, "e": 32.78}, {"w": "Não!", "s": 32.98, "e": 33.3}, {"w": "No!", "s": 33.66, "e": 33.84}, {"w": "Tá,", "s": 34.28, "e": 34.5}, {"w": "mas", "s": 34.7, "e": 34.94}, {"w": "precisa", "s": 34.94, "e": 35.32}, {"w": "escolher", "s": 35.32, "e": 35.7}, {"w": "um", "s": 35.7, "e": 35.84}, {"w": "idioma,", "s": 35.84, "e": 36.22}, {"w": "meu", "s": 36.32, "e": 36.38}, {"w": "querido.", "s": 36.38, "e": 36.72}, {"w": "Então", "s": 37.52, "e": 38.02}, {"w": "você", "s": 38.04, "e": 38.32}, {"w": "grava", "s": 38.32, "e": 38.64}, {"w": "um", "s": 38.64, "e": 38.74}, {"w": "vídeo", "s": 38.74, "e": 39.02}, {"w": "pedindo", "s": 39.02, "e": 39.38}, {"w": "ajuda.", "s": 39.38, "e": 39.7}, {"w": "Ele", "s": 39.88, "e": 40.1}, {"w": "viraliza.", "s": 40.1, "e": 40.62}, {"w": "Pessoal,", "s": 40.86, "e": 41.28}, {"w": "eu", "s": 41.4, "e": 41.56}, {"w": "preciso", "s": 41.56, "e": 41.94}, {"w": "de", "s": 41.94, "e": 42.12}, {"w": "ajuda!", "s": 42.12, "e": 42.48}, {"w": "Please,", "s": 42.74, "e": 43.08}, {"w": "I", "s": 43.26, "e": 43.4}, {"w": "need", "s": 43.4, "e": 43.56}, {"w": "help!", "s": 43.56, "e": 43.9}, {"w": "Necesito", "s": 44.24, "e": 44.782}, {"w": "ayuda!", "s": 44.782, "e": 45.12}, {"w": "Socorro,", "s": 45.98, "e": 46.48}, {"w": "o", "s": 46.56, "e": 46.7}, {"w": "cara", "s": 46.7, "e": 46.86}, {"w": "é", "s": 46.86, "e": 46.96}, {"w": "um", "s": 46.96, "e": 47.0}, {"w": "tradutor", "s": 47.0, "e": 47.42}, {"w": "bugado.", "s": 47.42, "e": 47.92}, {"w": "Fala", "s": 48.08, "e": 48.34}, {"w": "japonês", "s": 48.34, "e": 48.82}, {"w": "aí", "s": 48.82, "e": 49.0}, {"w": "então.", "s": 49.08, "e": 49.24}, {"w": "Não", "s": 49.48, "e": 49.7}, {"w": "sei", "s": 49.7, "e": 50.0}, {"w": "falar", "s": 50.0, "e": 50.3}, {"w": "japonês!", "s": 50.3, "e": 50.86}, {"w": "Watashi", "s": 50.86, "e": 51.34}, {"w": "wa", "s": 51.34, "e": 51.82}, {"w": "nihongo", "s": 51.82, "e": 52.3}, {"w": "ga", "s": 52.3, "e": 52.78}, {"w": "hanasemasen!", "s": 52.78, "e": 53.26}, {"w": "Semanas", "s": 53.26, "e": 53.76}, {"w": "depois,", "s": 53.76, "e": 54.02}, {"w": "você", "s": 54.28, "e": 54.48}, {"w": "consegue", "s": 54.48, "e": 54.88}, {"w": "uma", "s": 54.88, "e": 55.04}, {"w": "entrevista", "s": 55.04, "e": 55.5}, {"w": "de", "s": 55.5, "e": 55.64}, {"w": "emprego.", "s": 55.64, "e": 56.0}, {"w": "E", "s": 56.08, "e": 56.26}, {"w": "decide", "s": 56.26, "e": 56.62}, {"w": "que", "s": 56.62, "e": 56.84}, {"w": "agora", "s": 56.84, "e": 57.16}, {"w": "vai", "s": 57.16, "e": 57.34}, {"w": "dar", "s": 57.34, "e": 57.52}, {"w": "tudo", "s": 57.52, "e": 57.76}, {"w": "certo.", "s": 57.76, "e": 58.08}, {"w": "Por", "s": 58.08, "e": 58.54}, {"w": "que", "s": 58.54, "e": 58.64}, {"w": "deveríamos", "s": 58.64, "e": 59.18}, {"w": "contratar", "s": 59.18, "e": 59.68}, {"w": "você?", "s": 59.68, "e": 59.96}, {"w": "Porque", "s": 60.16, "e": 60.48}, {"w": "sou", "s": 60.48, "e": 60.66}, {"w": "dedicado,", "s": 60.66, "e": 61.2}, {"w": "pontual", "s": 61.32, "e": 61.74}, {"w": "e", "s": 61.74, "e": 61.94}, {"w": "trabalho", "s": 61.94, "e": 62.26}, {"w": "bem", "s": 62.26, "e": 62.52}, {"w": "em", "s": 62.52, "e": 62.66}, {"w": "equipe.", "s": 62.66, "e": 63.0}, {"w": "Because", "s": 63.18, "e": 63.4}, {"w": "I", "s": 63.4, "e": 63.6}, {"w": "am", "s": 63.6, "e": 63.72}, {"w": "dedicated", "s": 63.72, "e": 64.04}, {"w": "and", "s": 64.04, "e": 64.46}, {"w": "hardworking.", "s": 64.46, "e": 65.06}, {"w": "Isshoukenmei", "s": 65.38, "e": 66.06}, {"w": "hatarakimasu!", "s": 66.06, "e": 66.68}, {"w": "Você", "s": 66.9, "e": 67.32}, {"w": "sabe", "s": 67.32, "e": 67.6}, {"w": "que", "s": 67.6, "e": 67.76}, {"w": "a", "s": 67.76, "e": 67.88}, {"w": "vaga", "s": 67.88, "e": 68.12}, {"w": "é", "s": 68.12, "e": 68.2}, {"w": "pra", "s": 68.2, "e": 68.34}, {"w": "atendimento", "s": 68.34, "e": 68.82}, {"w": "ao", "s": 68.82, "e": 69.02}, {"w": "público,", "s": 69.02, "e": 69.34}, {"w": "né?", "s": 69.46, "e": 69.54}, {"w": "Sim!", "s": 69.72, "e": 70.14}, {"w": "Da!", "s": 70.38, "e": 70.56}, {"w": "Próximo!", "s": 71.06, "e": 71.54}, {"w": "Aí", "s": 71.82, "e": 72.06}, {"w": "você", "s": 72.06, "e": 72.3}, {"w": "percebe", "s": 72.3, "e": 72.8}, {"w": "uma", "s": 72.8, "e": 72.94}, {"w": "coisa.", "s": 72.94, "e": 73.26}, {"w": "Não", "s": 73.42, "e": 73.58}, {"w": "importa", "s": 73.58, "e": 74.0}, {"w": "o", "s": 74.0, "e": 74.12}, {"w": "que", "s": 74.12, "e": 74.22}, {"w": "tente", "s": 74.22, "e": 74.46}, {"w": "dizer,", "s": 74.46, "e": 74.8}, {"w": "o", "s": 74.94, "e": 75.08}, {"w": "idioma", "s": 75.08, "e": 75.42}, {"w": "muda", "s": 75.42, "e": 75.76}, {"w": "na", "s": 75.76, "e": 75.88}, {"w": "frase", "s": 75.88, "e": 76.14}, {"w": "seguinte.", "s": 76.14, "e": 76.5}, {"w": "Eu", "s": 76.74, "e": 76.96}, {"w": "só", "s": 76.96, "e": 77.12}, {"w": "queria", "s": 77.12, "e": 77.44}, {"w": "voltar", "s": 77.44, "e": 77.78}, {"w": "ao", "s": 77.78, "e": 77.96}, {"w": "normal.", "s": 77.96, "e": 78.28}, {"w": "I", "s": 78.58, "e": 78.76}, {"w": "just", "s": 78.76, "e": 78.96}, {"w": "want", "s": 78.96, "e": 79.12}, {"w": "to", "s": 79.12, "e": 79.2}, {"w": "be", "s": 79.2, "e": 79.34}, {"w": "normal.", "s": 79.34, "e": 79.7}, {"w": "Solo", "s": 80.02, "e": 80.28}, {"w": "quiero", "s": 80.28, "e": 80.58}, {"w": "ser", "s": 80.58, "e": 80.82}, {"w": "normal.", "s": 80.82, "e": 81.14}, {"w": "Então", "s": 81.14, "e": 81.94}, {"w": "você", "s": 82.2, "e": 82.22}, {"w": "tem", "s": 82.22, "e": 82.44}, {"w": "uma", "s": 82.44, "e": 82.6}, {"w": "ideia", "s": 82.6, "e": 82.84}, {"w": "genial.", "s": 82.84, "e": 83.32}, {"w": "Parar", "s": 83.58, "e": 83.9}, {"w": "de", "s": 83.9, "e": 83.96}, {"w": "falar.", "s": 83.96, "e": 84.28}, {"w": "Finalmente,", "s": 84.65, "e": 85.35}, {"w": "paz.", "s": 85.55, "e": 86.05}, {"w": "Finalmente,", "s": 86.3, "e": 87.1}, {"w": "paz.", "s": 87.3, "e": 87.8}, {"w": "Finalmente...", "s": 88.1, "e": 88.85}, {"w": "Até", "s": 89.02, "e": 89.4}, {"w": "descobrir", "s": 89.4, "e": 89.86}, {"w": "que", "s": 89.86, "e": 90.1}, {"w": "agora", "s": 90.1, "e": 90.42}, {"w": "você", "s": 90.42, "e": 90.72}, {"w": "também", "s": 90.72, "e": 91.02}, {"w": "pensa", "s": 91.02, "e": 91.44}, {"w": "em", "s": 91.44, "e": 91.58}, {"w": "outro", "s": 91.58, "e": 91.76}, {"w": "idioma.", "s": 91.76, "e": 92.16}];
// falas por personagem (s, para a boca: talk)
export const SPK = {"voce": [[0.05, 1.65], [3.87, 6.0], [12.04, 15.29], [16.55, 18.44], [25.44, 30.49], [32.96, 33.9], [40.83, 45.37], [49.46, 53.29], [60.14, 66.74], [69.7, 70.62], [76.72, 81.2], [84.62, 88.87]], "mae": [[2.01, 3.61], [6.28, 7.28]], "narrador": [[7.46, 11.77], [21.6, 23.38], [37.44, 40.64], [53.35, 58.11], [71.79, 76.52], [81.3, 84.31], [88.99, 92.19]], "atendente": [[15.43, 16.35], [18.62, 20.56]], "medico": [[23.52, 25.3], [30.73, 32.8], [34.22, 36.8]], "comentario": [[45.75, 49.26]], "entrevistador": [[58.38, 59.98], [66.85, 69.56], [71.0, 71.57]]};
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
const CUT = { gancho: 0, ue: 59, naosei: 116, frances: 152, passando: 188, comeco: 223, passageira: 269, pao: 306,
  pedido: 361, alemao: 420, comoe: 459, doispaes: 496, dospanes: 530, irmao: 555, desesperado: 644,
  pode: 705, fala: 763, cannot: 823, voix: 868, historico: 922, nao: 988, escolher: 1024,
  grava: 1120, viraliza: 1195, pessoal: 1224, please: 1280, necesito: 1319, socorro: 1363, japones: 1441,
  naosei2: 1483, watashi: 1530, semanas: 1600, entrevista: 1625, decide: 1682, porque: 1750, dedicado: 1803,
  because: 1894, isshou: 1955, vaga: 2004, sim: 2091, da: 2109, proximo: 2128, percebe: 2153, importa: 2201,
  muda: 2247, normal: 2301, normal2: 2355, normal3: 2394, ideia: 2437, parar: 2505, paz1: 2537, paz2: 2587, paz3: 2637, tag: 2669 };
const K = Object.keys(CUT), A = (k) => CUT[k], B = (k) => (K.indexOf(k) + 1 < K.length ? CUT[K[K.indexOf(k) + 1]] - 1 : TOTAL - 1);
const T = (k, f) => +((f - CUT[k]) / 30).toFixed(2);   // segundos dentro do plano para o quadro global f
const shot = (id, o) => ({ id, a: A(id), b: B(id), ...o });
const Y = '#ffd23c';

// ======================= pinturas 2D =======================
// idioma de cada frase do protagonista (quadro de troca = 2 q antes da 1ª palavra)
const LANG = [[0, 'BR'], [35, 'EN'], [116, 'BR'], [152, 'FR'], [361, 'BR'], [421, 'DE'], [496, 'BR'], [530, 'ES'], [763, 'BR'], [824, 'EN'], [869, 'FR'], [988, 'BR'], [1008, 'EN'],
  [1225, 'BR'], [1280, 'EN'], [1321, 'ES'], [1483, 'BR'], [1530, 'JP'], [1804, 'BR'], [1895, 'EN'], [1957, 'JP'], [2091, 'BR'], [2110, 'RU'], [2301, 'BR'], [2356, 'EN'], [2396, 'ES'], [2538, 'BR'], [2588, 'ES'], [2639, 'IT']];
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
  { f: 1373, user: '@marcia.lima', text: ['SOCORRO, O CARA É UM', 'TRADUTOR BUGADO KKKKK'], c: '#e85a9a' },
  { f: 1402, user: '@prof.idiomas', text: ['O SOTAQUE DO ALEMÃO', 'TÁ ÓTIMO'], c: '#4fb060' },
  { f: 1420, user: '@tia.neide', text: ['MEU SOBRINHO', 'TAMBÉM É ASSIM'], c: '#f2a81e' },
  { f: 1442, user: '@joao_games', text: ['FALA JAPONÊS AÍ', 'ENTÃO'], c: '#3f8ae8' },
  { f: 1467, user: '@duda.s', text: ['FALA, FALA, FALA!'], c: '#8a5ad8' },
];
const feedP = (g, api) => { const { W, H, f } = api; g.save(); const px = 70, pw = W - 140, top = 150;
  g.fillStyle = '#16142a'; g.beginPath(); g.roundRect(px, top, pw, H - 300, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = INKC; g.stroke();
  const vh = 520; const gr = g.createLinearGradient(0, top + 40, 0, top + 40 + vh); gr.addColorStop(0, '#fff1c8'); gr.addColorStop(1, '#f2a81e'); g.fillStyle = gr; g.beginPath(); g.roundRect(px + 30, top + 40, pw - 60, vh, 30); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(W / 2 - 50, top + 40 + vh / 2 - 60); g.lineTo(W / 2 + 70, top + 40 + vh / 2); g.lineTo(W / 2 - 50, top + 40 + vh / 2 + 60); g.fill(); g.strokeStyle = INKC; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#ffffff'; g.font = `44px ${api.FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('"SOCORRO, ME AJUDEM"', px + 40, top + vh + 100);
  const views = Math.round(api.lerp(3.9, 4.6, api.clamp((f - 1363) / 150)) * 10) / 10; g.fillStyle = '#b8b4d8'; g.font = `36px ${api.FONT}`; g.fillText(`${views.toFixed(1).replace('.', ',')} MI DE VISUALIZAÇÕES`, px + 40, top + vh + 160);
  const vis = COMMENTS.filter((c) => f >= c.f), rowH = 190, y0 = top + vh + 230, maxRows = 4, shift = Math.max(0, vis.length - maxRows);
  vis.forEach((c, i) => { const row = i - shift; if (row < 0) return; const df = f - c.f, s = api.popScale(df, 0.5, 8), slide = (1 - api.clamp(df / 6)) * 80, y = y0 + row * rowH + slide;
    g.save(); g.translate(px + 40, y); g.scale(1, s); g.fillStyle = c.c; g.beginPath(); g.arc(46, 46, 46, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
    g.fillStyle = '#b8b4d8'; g.font = `34px ${api.FONT}`; g.fillText(c.user, 120, 20); g.fillStyle = '#ffffff'; g.font = `44px ${api.FONT}`; c.text.forEach((tl, j) => g.fillText(tl, 120, 72 + j * 52)); g.restore(); });
  g.restore(); };
// ícone de celular com número subindo (viralizou)
const viralP = (g, api) => { const { W, H, f } = api, k = api.clamp((f - 1196) / 20); g.save(); g.translate(W / 2, H * 0.58); g.rotate(-0.08 + Math.sin(f * 0.3) * 0.02); const s = api.popScale(f - 900, 0.4, 10); g.scale(s, s);
  g.fillStyle = '#231a38'; g.beginPath(); g.roundRect(-190, -330, 380, 660, 50); g.fill(); g.fillStyle = '#6ab8ff'; g.beginPath(); g.roundRect(-160, -290, 320, 560, 26); g.fill();
  g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(0, -40, 90, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-30, -90); g.lineTo(50, -40); g.lineTo(-30, 10); g.fill(); g.restore();
  for (let i = 0; i < 14; i++) { const ff = f - 1199 - i * 2.2; if (ff < 0) continue; const a = api.hash(i) * 6.283, r = 260 + ff * 18, x = W / 2 + Math.cos(a) * r, y = H * 0.58 + Math.sin(a) * r * 0.9; g.save(); g.globalAlpha = api.clamp(1 - ff / 30); g.fillStyle = i % 2 ? '#ff4a6a' : Y; g.font = `80px ${api.FONT}`; g.textAlign = 'center'; g.fillText(i % 2 ? '♥' : '▲', x, y); g.restore(); } };
// várias bandeiras girando em volta da cabeça (o idioma muda sempre)
const roletaP = (f0, speed = 1) => (g, api) => { const q = api.anchor({ actor: 0, name: 'head' }); if (!q) return; const df = api.f - f0; if (df < 0) return; const codes = ['EN', 'FR', 'DE', 'ES', 'JP', 'RU', 'IT', 'BR'];
  codes.forEach((c, i) => { const a = (i / codes.length) * 6.283 + df * 0.06 * speed, rx = q.s * 0.85, ry = q.s * 0.3, x = q.x + Math.cos(a) * rx, y = q.y - q.s * 0.3 + Math.sin(a) * ry, s = api.popScale(df - i * 2, 0.2, 8); if (df - i * 2 < 0) return; g.save(); g.translate(x, y); g.scale(s, s); drawFlag(g, c, 120, 80); g.restore(); }); };

export const HUD = { captions: true,
  caption: { size: 78, emph: /^(good|morning!?|je|ne|comprends|pas!?|peux|contrôler|ma|voix!?|ich|möchte|zwei|brote!?|dos|panes!?|i|cannot|control|my|speech\.?|no!|please,?|need|help!?|necesito|ayuda!?|watashi|wa|nihongo|ga|hanasemasen!?|because|am|dedicated|and|hardworking\.?|isshoukenmei|hatarakimasu!?|da!|just|want|to|be|normal\.?|solo|quiero|ser|brasileira!?|idioma,?|idioma\.?|viraliza\.?|japonês!?)$/i },
  titles: [
    { a: 2, b: 57, text: 'E SE SEU IDIOMA', sub: 'MUDASSE A CADA FRASE?', y: 0.075, size: 96, subSize: 60 },
  ],
  stamps: [
    { a: 286, b: B('passageira'), text: 'PASSAGEIRA?', y: 0.2, size: 120, rot: -7, bg: '#2a5ad8' },
    { a: 425, b: B('alemao'), text: 'ALEMÃO?!', y: 0.16, size: 130, rot: 6, bg: '#1a1a1a', color: '#ffcc00' },
    { a: 1060, b: B('escolher'), text: 'RECEITA', y: 0.16, size: 120, rot: -6, bg: '#d6252e' },
    { a: 1204, b: B('viraliza'), text: 'VIRALIZOU!', y: 0.17, size: 140, rot: -8, bg: '#ff2a5a' },
    { a: 2132, b: B('proximo'), text: 'REPROVADO', y: 0.2, size: 140, rot: -9, bg: '#d6252e' },
    { a: 2509, b: B('parar'), text: 'MODO SILÊNCIO', y: 0.17, size: 110, rot: -5, bg: '#231a38' },
  ],
  numbers: [
    { a: 1196, b: B('viraliza'), from: 12, to: 4000000, frames: 30, curve: 'in', label: 'VISUALIZAÇÕES', locale: 'pt-BR', y: 0.28, size: 130, endColor: Y },
  ],
  counters: [
    { a: 763, b: B('voix'), n: 3, steps: [763, 824, 869], y: 0.065 },
  ],
  boxes: [
    { a: 1062, b: B('escolher'), x: 0.5, y: 0.27, lines: [{ t: 'ESCOLHER UM IDIOMA', s: 50, c: Y }, { t: 'USO CONTÍNUO', s: 34 }] },
    { a: 1820, b: B('dedicado'), x: 0.27, y: 0.2, lines: [{ t: 'DEDICADO', s: 46 }] },
    { a: 1839, b: B('dedicado'), x: 0.7, y: 0.36, lines: [{ t: 'PONTUAL', s: 46 }] },
    { a: 1876, b: B('dedicado'), x: 0.32, y: 0.32, lines: [{ t: 'EM EQUIPE', s: 46 }] },
    { a: 2051, b: B('vaga'), x: 0.5, y: 0.13, lines: [{ t: 'VAGA', s: 34 }, { t: 'ATENDIMENTO', s: 56, c: Y }, { t: 'AO PÚBLICO', s: 56, c: Y }] },
  ],
  cards: [
    { a: 1600, b: B('semanas'), bg: '#0c1440', bg2: '#2a3a8a', y: 0.42, lines: [{ t: 'SEMANAS', s: 150, c: Y }, { t: 'DEPOIS', s: 150 }, { t: 'E 6 IDIOMAS', s: 56, c: '#b8c4ff', rule: true }] },
  ],
};

const COZ = { type: 'cozinha' }, PAD = { type: 'padaria' }, CON = { type: 'consultorio' }, QUA = { type: 'quarto' }, ESC = { type: 'escritorio' };
const RUA = { type: 'rua' }, RUAN = { type: 'rua', night: true };
const CLOSE = { pos: [0.35, 1.42, 3.3], look: [0, 1.3, 0], fov: 42 };     // close do gancho (e do último plano: loop)
export const SHOTS = [
  // ---- casa: bom dia ----
  shot('gancho', { scene: COZ, bgBlur: 3, captionY: 0.76, paint: flagP({}),
    actors: [hero([0, 0, 0], 'wave', { eyes: 'happy', mouth: 'grin', brow: 0.4 }, { seq: [{ at: T('gancho', 36), anim: 'hold', p: { eyes: 'shock', mouth: 'o', brow: 0.7, sweat: true } }], deform: [{ at: T('gancho', 36), type: 'stretch' }] })],
    vfx: [{ type: 'emote', at: T('gancho', 37), text: '?', anchor: { actor: 0, name: 'head', off: [-0.42, -0.2] }, dur: 1.0 }],
    cam: { from: CLOSE, slowPush: true, punch: { at: T('gancho', 36), scale: 1.2, hold: 0.5, release: 8 } } }),
  shot('ue', { scene: COZ, bgBlur: 2,
    actors: [tn({ ...MAE, hold: { R: 'cup' } }, 'mae', [0.3, 0, -0.6], 'hold', { eyes: 'big', mouth: 'o', brow: 0.6, turn: -0.4, look: [-0.5, 0] }, { seq: [{ at: T('ue', 75), anim: 'hips', p: { eyes: 'squint', mouth: 'talk', brow: -0.5, turn: -0.3, look: [-0.6, 0] } }], deform: [{ at: T('ue', 61), type: 'stretch' }] }),
      hero([-1.5, 0, 1.6], 'stand', { eyes: 'big', mouth: 'flat', turn: 0.6, look: [0.6, 0] }, { talk: false })],
    vfx: [{ type: 'emote', at: T('ue', 63), text: '?!', anchor: { actor: 0, name: 'head', off: [0.45, 0] }, dur: 0.9 }],
    cam: { from: { pos: [-0.4, 1.5, 4.6], look: [0.2, 1.25, -0.6], fov: 42 }, to: { pos: [-0.2, 1.45, 3.7], look: [0.25, 1.3, -0.6], fov: 42 }, ease: 'inOut' } }),
  shot('naosei', { scene: COZ, bgBlur: 2, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'shrug', { eyes: 'big', mouth: 'talk', brow: -0.6, worry: true, sweat: true })],
    cam: { from: { pos: [0.8, 1.2, 4.4], look: [0, 1.1, 0], fov: 44 }, to: { pos: [0.5, 1.3, 3.8], look: [0, 1.2, 0], fov: 44 }, ease: 'out' } }),
  shot('frances', { scene: COZ, bgBlur: [2, 5], captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'facepalm', { eyes: 'shock', mouth: 'o', brow: 0.7, sweat: true }, { seq: [{ at: T('frances', 179), anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.8, sweat: true } }], deform: [{ at: T('frances', 154), type: 'stretch' }] })],
    vfx: [{ type: 'shock', at: T('frances', 154), anchor: { actor: 0, name: 'face' } }],
    cam: { keys: [{ at: 0, pos: [0.5, 1.35, 3.6], look: [0, 1.25, 0], fov: 44 }, { at: 1.15, pos: [0.25, 1.45, 2.7], look: [0, 1.35, 0], fov: 42, roll: -4, ease: 'out' }], impacts: [{ at: T('frances', 154), amp: 0.04 }] } }),
  shot('passando', { scene: COZ, bgBlur: 1.5,
    actors: [tn({ ...MAE }, 'mae', [1.6, 0, -0.4], 'walk', { eyes: 'big', mouth: 'talk', brow: -0.7, worry: true }, { move: [0.55, 0, -0.1], u1: 0.55, ease: 'out', seq: [{ at: 0.9, anim: 'point', p: { eyes: 'big', mouth: 'talk', brow: -0.7, worry: true, turn: -0.5, look: [-0.6, 0.2] } }] }),
      hero([-0.6, 0, 0], 'stand', { eyes: 'line', mouth: 'wobble', brow: -0.4, sweat: true, turn: 0.4, look: [0.5, 0] }, { talk: false })],
    paint: flagP({ actor: 1 }),
    cam: { from: { pos: [0.2, 1.35, 5.2], look: [0.1, 1.05, -0.2], fov: 44 }, orbit: { deg: 14, around: [0, 1, -0.2] } } }),
  shot('comeco', { scene: COZ,
    actors: [hero([-0.2, 0, 0.1], 'sit', { eyes: 'lids', mouth: 'flat', brow: 0.1, look: [0.3, -0.3] }, { seq: [{ at: T('comeco', 245), anim: 'shrug', p: { eyes: 'happy', mouth: 'smile', brow: 0.3 } }] })],
    props: [{ type: 'mesa', pos: [0.2, 0, 0.6], opts: { w: 1.4, color: 0xe8b060 }, front: true }, { type: 'tigela', pos: [0.0, 0.82, 0.7], front: true }],
    cam: { from: { pos: [2.6, 2.2, 4.4], look: [0, 0.8, 0], fov: 44 }, to: { pos: [1.4, 1.6, 3.6], look: [0, 0.9, 0.2], fov: 44 }, ease: 'inOut' } }),
  shot('passageira', { scene: COZ, out: 'whip', outDir: 'right', bgBlur: 3,
    actors: [hero([-0.2, 0, 0.1], 'sit', { eyes: 'happy', mouth: 'smile', brow: 0.3 }, { seq: [{ at: T('passageira', 289), anim: 'raise', p: { eyes: 'squint', mouth: 'smirk', brow: 0.6 } }] })],
    props: [{ type: 'mesa', pos: [0.2, 0, 0.6], opts: { w: 1.4, color: 0xe8b060 }, front: true }, { type: 'tigela', pos: [0.0, 0.82, 0.7], front: true }],
    vfx: [{ type: 'glint', at: T('passageira', 290), anchor: { actor: 0, name: 'head', off: [0.3, 0.2] }, size: 1.0 }],
    cam: { from: { pos: [0.6, 1.1, 3.0], look: [-0.1, 0.95, 0.1], fov: 42 }, slowPush: true } }),
  // ---- padaria ----
  shot('pao', { scene: RUA, transition: 'whip', whipDir: 'right', out: 'zoomIn', speed: { dir: 'left', alpha: 0.25 },
    actors: [hero([-6.5, 0, -2.4], 'walk', { eyes: 'happy', mouth: 'smile', brow: 0.3 }, { move: [-2.2, 0, -3.6], ease: 'linear', talk: false })],
    vfx: [{ type: 'glint', at: T('pao', 345), anchor: [-1.6, 3.4, -4.8], size: 2.0 }],
    cam: { follow: { actor: 0, y: 1.2, lag: 0.1, truck: 1 }, from: { pos: [-5.0, 1.6, 3.2], look: [-6.5, 1.2, -2.4], fov: 46 }, to: { pos: [-1.2, 1.8, 2.6], look: [-1.8, 1.6, -4.4], fov: 44 }, ease: 'inOut' } }),
  shot('pedido', { scene: PAD, transition: 'zoomIn', bgBlur: 1.5, captionY: 0.78, paint: flagP({ actor: 1 }),
    actors: [{ type: 'toon', scale: CAST_SCALE, opts: ATEND, pos: [0.9, 0, -1.45], anim: 'stand', p: { eyes: 'dot', mouth: 'smile', brow: 0.2 }, talk: SPK.atendente },
      hero([-0.75, 0, 0.6], 'point', { eyes: 'happy', mouth: 'talk', brow: 0.4, turn: 0.4, look: [0.5, 0.1] }, { seq: [{ at: T('pedido', 387), anim: 'raise', p: { eyes: 'happy', mouth: 'talk', brow: 0.4, turn: 0.4 } }] })],
    props: [{ type: 'balcao', pos: [0.9, 0, -1.0], opts: { w: 2.0 }, front: true }],
    cam: { from: { pos: [-0.3, 1.9, 5.6], look: [0, 1.15, -0.6], fov: 46 }, to: { pos: [-0.1, 1.85, 5.0], look: [0.05, 1.15, -0.6], fov: 46 }, ease: 'inOut' } }),
  shot('alemao', { scene: PAD, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'raise', { eyes: 'shock', mouth: 'talk', brow: 0.8, sweat: true }, { deform: [{ at: T('alemao', 423), type: 'stretch' }] })],
    cam: { from: { pos: [0.3, 1.4, 3.4], look: [0, 1.3, 0], fov: 42 }, zoom: [{ at: T('alemao', 423), to: 1.3, frames: 6 }], impacts: [{ at: T('alemao', 423), amp: 0.035 }] } }),
  shot('comoe', { scene: PAD, bgBlur: 3, captionY: 0.78,
    actors: [{ type: 'toon', scale: CAST_SCALE, opts: ATEND, pos: [0, 0, -0.3], anim: 'hips', p: { eyes: 'squint', mouth: 'talk', brow: -0.7, tilt: 8 }, talk: SPK.atendente }],
    props: [{ type: 'balcao', pos: [0, 0, 0.4], opts: { w: 2.0 }, front: true }],
    cam: { from: { pos: [0.4, 1.95, 3.3], look: [0, 1.4, -0.3], fov: 42 }, slowPush: true, rollTo: 4 } }),
  shot('doispaes', { scene: PAD, bgBlur: 3, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'raise', { eyes: 'big', mouth: 'talk', brow: -0.4, worry: true })],
    cam: { from: { pos: [-0.5, 1.3, 3.6], look: [0, 1.2, 0], fov: 42 }, to: { pos: [-0.3, 1.35, 3.2], look: [0, 1.25, 0], fov: 42 }, ease: 'out' } }),
  shot('dospanes', { scene: PAD, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'raise', { eyes: 'shock', mouth: 'talk', brow: 0.8, sweat: true }, { seq: [{ at: T('dospanes', 542), anim: 'facepalm', p: { eyes: 'line', mouth: 'frown', brow: -0.4 } }], deform: [{ at: T('dospanes', 531), type: 'stretch' }] })],
    cam: { from: { pos: [0.4, 1.4, 3.0], look: [0, 1.3, 0], fov: 42 }, punch: { at: T('dospanes', 531), scale: 1.25, hold: 0.4, release: 8 }, impacts: [{ at: T('dospanes', 531), amp: 0.03 }] } }),
  shot('irmao', { scene: PAD, transition: 'flash', out: 'whip', outDir: 'left', hitstop: [{ at: T('irmao', 560), frames: 3 }],
    actors: [{ type: 'toon', scale: CAST_SCALE, opts: ATEND, pos: [0, 0, -1.3], anim: 'spread', p: { eyes: 'shock', mouth: 'scream', brow: -0.9, anger: true }, talk: SPK.atendente, deform: [{ at: T('irmao', 560), type: 'stretch' }], seq: [{ at: T('irmao', 580), anim: 'pointUp', p: { eyes: 'squint', mouth: 'scream', brow: -0.9, anger: true, look: [0.3, 0.8] } }] }],
    props: [{ type: 'balcao', pos: [0, 0, -0.9], opts: { w: 2.2 }, front: true, deform: [{ at: T('irmao', 560), type: 'squash', amp: 0.15 }] }],
    vfx: [{ type: 'impact', at: T('irmao', 560), anchor: [0, 0.9, -0.9], size: 1.4 }, { type: 'glint', at: T('irmao', 593), anchor: [3.1, 2.4, -2.9], size: 2.2 }],
    cam: { keys: [{ at: 0, pos: [0, 2.0, 3.6], look: [0, 1.35, -1.4], fov: 44 }, { at: T('irmao', 578), pos: [0.2, 2.0, 3.4], look: [0, 1.4, -1.4], fov: 44, ease: 'linear' }, { at: T('irmao', 591), pos: [1.0, 1.9, 2.6], look: [2.6, 2.3, -2.9], fov: 42, ease: 'out' }], impacts: [{ at: T('irmao', 560), amp: 0.07, roll: 3 }] } }),
  // ---- médico ----
  shot('desesperado', { scene: RUA, transition: 'whip', whipDir: 'left', out: 'zoomIn', speed: { dir: 'left', alpha: 0.35 },
    actors: [hero([-1.6, 0, -2.4], 'run', { eyes: 'shock', mouth: 'scream', brow: 0.8, sweat: true, worry: true }, { move: [3.0, 0, -3.8], ease: 'linear', talk: false })],
    vfx: [{ type: 'dust', at: 0.2, repeat: 0.25, anchor: { actor: 0, name: 'footL' }, size: 0.6 }, { type: 'glint', at: T('desesperado', 692), anchor: [3.0, 3.4, -4.8], size: 2.0 }],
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
    actors: [hero([0, 0, 0], 'panic', { eyes: 'shock', mouth: 'talk', brow: 0.8, sweat: true }, { deform: [{ at: T('cannot', 826), type: 'stretch' }] })],
    cam: { from: { pos: [0.5, 1.45, 3.1], look: [0, 1.35, 0], fov: 42 }, punch: { at: T('cannot', 826), scale: 1.2, hold: 0.5, release: 10 }, rollTo: -3 } }),
  shot('voix', { scene: CON, bgBlur: [3, 6], captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'facepalm', { eyes: 'shock', mouth: 'talk', brow: 0.9, sweat: true, tears: true }, { deform: [{ at: T('voix', 872), type: 'jelly' }], seq: [{ at: T('voix', 913), anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.9, sweat: true, tears: true } }] })],
    vfx: [{ type: 'stars', at: T('voix', 913), anchor: { actor: 0, name: 'head', off: [0, 0.3] }, size: 1 }],
    cam: { keys: [{ at: 0, pos: [-0.6, 1.0, 3.6], look: [0, 1.25, 0], fov: 44, roll: 6 }, { at: 1.75, pos: [-0.3, 1.2, 2.8], look: [0, 1.35, 0], fov: 42, roll: 9, ease: 'inOut' }], impacts: [{ at: T('voix', 872), amp: 0.03 }] } }),
  shot('historico', { scene: CON, bgBlur: 3, captionY: 0.78,
    actors: [tn({ ...MED, hold: { R: 'paper' } }, 'medico', [0, 0, -0.3], 'think', { eyes: 'lids', mouth: 'talk', brow: 0.3, look: [-0.3, -0.2] }, { seq: [{ at: T('historico', 965), anim: 'hold', p: { eyes: 'squint', mouth: 'talk', brow: -0.3 } }] })],
    vfx: [{ type: 'glint', at: T('historico', 967), anchor: { actor: 0, name: 'face', off: [-0.1, 0.05] }, size: 0.8 }],
    cam: { from: { pos: [0.6, 1.5, 3.4], look: [0, 1.35, -0.3], fov: 42 }, to: { pos: [0.2, 1.45, 2.9], look: [0, 1.35, -0.3], fov: 42 }, ease: 'inOut' } }),
  shot('nao', { scene: CON, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0, 0], 'spread', { eyes: 'big', mouth: 'scream', brow: -0.8, sweat: true }, { seq: [{ at: T('nao', 1010), anim: 'cross', p: { eyes: 'shock', mouth: 'o', brow: 0.8, sweat: true } }], deform: [{ at: T('nao', 989), type: 'stretch' }, { at: T('nao', 1010), type: 'hit' }] })],
    cam: { from: { pos: [0.3, 1.4, 3.3], look: [0, 1.3, 0], fov: 42 }, zoom: [{ at: T('nao', 989), to: 1.18, frames: 5 }, { at: T('nao', 1010), to: 1.42, frames: 5 }], impacts: [{ at: T('nao', 989), amp: 0.03 }, { at: T('nao', 1010), amp: 0.045 }] } }),
  shot('escolher', { scene: CON, out: 'whip', outDir: 'right', bgBlur: 1.5,
    actors: [tn({ ...MED, hold: { R: 'paper' } }, 'medico', [0.8, 0, -1.2], 'hold', { eyes: 'lids', mouth: 'talk', brow: 0.1, turn: -0.3 }, { seq: [{ at: T('escolher', 1088), anim: 'point', p: { eyes: 'lids', mouth: 'smile', brow: 0.3, turn: -0.4, look: [-0.5, 0] } }] }),
      hero([-1.0, 0, 0.3], 'stand', { eyes: 'line', mouth: 'flat', brow: -0.2, turn: 0.4, look: [0.5, 0] }, { talk: false, seq: [{ at: T('escolher', 1080), anim: 'tired', p: { eyes: 'lids', mouth: 'frown', brow: -0.5 } }] })],
    props: [{ type: 'mesa', pos: [0.8, 0, -0.6], opts: { w: 1.6, color: 0xf2f2f8, laptop: 0.4, papers: -0.4 }, front: true }],
    cam: { keys: [{ at: 0, pos: [0.2, 1.45, 4.4], look: [0.1, 1.2, -0.5], fov: 44 }, { at: T('escolher', 1058), pos: [0.25, 1.45, 4.2], look: [0.1, 1.2, -0.5], fov: 44, ease: 'linear' }, { at: T('escolher', 1078), pos: [0.6, 1.5, 3.0], look: [0.6, 1.35, -1.2], fov: 42, ease: 'out' }] } }),
  // ---- vídeo viral ----
  shot('grava', { scene: QUA, transition: 'whip', whipDir: 'right', bgBlur: 1.5,
    actors: [hero([0, 0, -0.6], 'point', { eyes: 'big', mouth: 'flat', brow: 0.3, turn: 0.4, look: [0.4, -0.2] }, { talk: false, seq: [{ at: T('grava', 1182), anim: 'raise', p: { eyes: 'happy', mouth: 'smile', brow: 0.4 } }] })],
    props: [{ type: 'tripe', pos: [0.7, 0, 0.5] }, { type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    vfx: [{ type: 'glint', at: T('grava', 1163), anchor: { prop: 0, name: 'phone' }, size: 1.0 }],
    cam: { from: { pos: [2.0, 1.6, 4.4], look: [0.2, 1.1, -0.3], fov: 44 }, orbit: { deg: -18, around: [0.2, 1, -0.3] } } }),
  shot('viraliza', { scene: { type: 'card', bg: 0x2a0a3a }, transition: 'flash', out: 'blur', paint: viralP, captionY: 0.86, cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('pessoal', { scene: QUA, transition: 'land', captionY: 0.74, paint: both(recP, flagP({})),
    actors: [hero([0, 0, 0], 'wave', { eyes: 'big', mouth: 'talk', brow: -0.5, worry: true }, { seq: [{ at: T('pessoal', 1262), anim: 'spread', p: { eyes: 'big', mouth: 'talk', brow: -0.7, worry: true } }] })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    cam: { from: { pos: [0.15, 1.5, 2.7], look: [0, 1.35, 0], fov: 46 }, handheld: 0.6, slowPush: true } }),
  shot('please', { scene: QUA, captionY: 0.74, paint: both(recP, flagP({})),
    actors: [hero([0, 0, 0], 'spread', { eyes: 'shock', mouth: 'talk', brow: 0.7, sweat: true }, { deform: [{ at: T('please', 1282), type: 'stretch' }] })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    cam: { from: { pos: [-0.1, 1.5, 2.5], look: [0, 1.38, 0], fov: 46 }, handheld: 0.8, punch: { at: T('please', 1282), scale: 1.15, hold: 0.5, release: 10 } } }),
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
  shot('watashi', { scene: QUA, captionY: 0.74, out: 'zoomOut', paint: both(recP, flagP({})), hitstop: [{ at: T('watashi', 1583), frames: 3 }],
    actors: [hero([0, 0, 0], 'cross', { eyes: 'happy', mouth: 'talk', brow: 0.4 }, { seq: [{ at: T('watashi', 1547), anim: 'facepalm', p: { eyes: 'shock', mouth: 'talk', brow: 0.9, sweat: true } }, { at: T('watashi', 1590), anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.9, sweat: true } }], deform: [{ at: T('watashi', 1532), type: 'stretch' }, { at: T('watashi', 1583), type: 'jelly' }] })],
    props: [{ type: 'ringLight', pos: [-0.9, 0, -1.2] }],
    vfx: [{ type: 'shock', at: T('watashi', 1532), anchor: { actor: 0, name: 'face' } }, { type: 'emote', at: T('watashi', 1584), text: '!!', anchor: { actor: 0, name: 'head', off: [0.5, 0] }, dur: 1.0 }],
    cam: { keys: [{ at: 0, pos: [0.3, 1.5, 2.8], look: [0, 1.35, 0], fov: 46 }, { at: T('watashi', 1579), pos: [0.15, 1.48, 2.2], look: [0, 1.4, 0], fov: 44, ease: 'inOut' }], impacts: [{ at: T('watashi', 1583), amp: 0.05, roll: 3 }] } }),
  // ---- entrevista ----
  shot('semanas', { scene: { type: 'card', bg: 0x0c1440 }, transition: 'zoomOut', cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('entrevista', { scene: RUA, transition: 'slide', whipDir: 'left',
    actors: [hero([5.0, 0, -2.2], 'walk', { eyes: 'happy', mouth: 'smile', brow: 0.5 }, { opts: HERO_T, move: [7.4, 0, -3.6], ease: 'linear', talk: false })],
    vfx: [{ type: 'glint', at: T('entrevista', 1651), anchor: [7.6, 3.4, -4.8], size: 2.0 }],
    cam: { follow: { actor: 0, y: 1.2, lag: 0.12, truck: 1 }, from: { pos: [4.0, 1.5, 2.8], look: [5.0, 1.2, -2.2], fov: 46 }, to: { pos: [6.4, 1.9, 2.4], look: [7.5, 1.7, -4.4], fov: 44 }, ease: 'inOut' } }),
  shot('decide', { scene: RUA, out: 'zoomIn', bgBlur: 3,
    actors: [hero([7.4, 0, -3.4], 'hips', { eyes: 'squint', mouth: 'smirk', brow: 0.6 }, { opts: HERO_T, talk: false, seq: [{ at: T('decide', 1726), anim: 'cheer', p: { eyes: 'happy', mouth: 'grin', brow: 0.6 } }], deform: [{ at: T('decide', 1726), type: 'bounce' }] })],
    vfx: [{ type: 'glint', at: T('decide', 1706), anchor: { actor: 0, name: 'chest' }, size: 1.1 }, { type: 'confetti', at: T('decide', 1727), anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [7.9, 1.1, -0.4], look: [7.4, 1.25, -3.4], fov: 42 }, slowPush: true, punch: { at: T('decide', 1726), scale: 1.12 } } }),
  shot('porque', { scene: ESC, transition: 'zoomIn', bgBlur: 2,
    actors: [tn(ENTR, 'entrevistador', [0, 0, -1.4], 'cross', { eyes: 'lids', mouth: 'talk', brow: -0.2 })],
    props: [{ type: 'mesa', pos: [0, 0, -0.7], opts: { w: 2.0, color: 0x5a3a2a, laptop: -0.5, papers: 0.4, cafe: 0.75 }, front: true }],
    cam: { from: { pos: [0.5, 1.4, 3.2], look: [0, 1.25, -1.2], fov: 42 }, to: { pos: [0.3, 1.4, 2.7], look: [0, 1.3, -1.3], fov: 42 }, ease: 'inOut' } }),
  shot('dedicado', { scene: ESC, bgBlur: 2.5, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'hips', { eyes: 'happy', mouth: 'talk', brow: 0.5 }, { opts: HERO_T, seq: [{ at: T('dedicado', 1839), anim: 'point', p: { eyes: 'happy', mouth: 'talk', brow: 0.5, turn: -0.3 } }, { at: T('dedicado', 1876), anim: 'cheer', p: { eyes: 'happy', mouth: 'talk', brow: 0.6 } }] })],
    vfx: [{ type: 'glint', at: T('dedicado', 1822), anchor: { actor: 0, name: 'head', off: [0.3, 0.2] }, size: 0.9 }],
    cam: { from: { pos: [-0.8, 1.2, 4.2], look: [0, 1.1, 0], fov: 44 }, orbit: { deg: 20, around: [0, 1.1, 0] } } }),
  shot('because', { scene: ESC, bgBlur: 1.5, paint: flagP({ actor: 1 }),
    actors: [tn(ENTR, 'entrevistador', [1.0, 0, -1.4], 'cross', { eyes: 'lids', mouth: 'flat', brow: 0.6, turn: -0.4, look: [-0.5, 0] }, { seq: [{ at: T('because', 1912), anim: 'think', p: { eyes: 'squint', mouth: 'flat', brow: 0.8, turn: -0.4 } }] }),
      hero([-0.7, 0, 0.2], 'hips', { eyes: 'happy', mouth: 'talk', brow: 0.4, turn: 0.4, look: [0.5, 0] }, { opts: HERO_T })],
    props: [{ type: 'mesa', pos: [1.0, 0, -0.7], opts: { w: 1.8, color: 0x5a3a2a, laptop: -0.4, papers: 0.4 }, front: true }],
    cam: { from: { pos: [-0.2, 1.6, 5.4], look: [0.1, 1.15, -0.6], fov: 46 }, to: { pos: [0.1, 1.55, 4.9], look: [0.15, 1.15, -0.6], fov: 46 }, ease: 'inOut' } }),
  shot('isshou', { scene: ESC, bgBlur: 3, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'crouch', { eyes: 'closed', mouth: 'talk', brow: 0.5 }, { opts: HERO_T, deform: [{ at: T('isshou', 1961), type: 'squash' }], seq: [{ at: T('isshou', 1992), anim: 'stand', p: { eyes: 'shock', mouth: 'o', brow: 0.8, sweat: true } }] })],
    vfx: [{ type: 'emote', at: T('isshou', 1993), text: '?!', anchor: { actor: 0, name: 'head', off: [0.5, 0] }, dur: 0.6 }],
    cam: { from: { pos: [0.5, 1.2, 3.6], look: [0, 1.0, 0], fov: 44 }, zoom: [{ at: T('isshou', 1961), to: 1.2, frames: 8 }], impacts: [{ at: T('isshou', 1961), amp: 0.025 }] } }),
  shot('vaga', { scene: ESC, bgBlur: 3, captionY: 0.8,
    actors: [tn(ENTR, 'entrevistador', [0, 0, -1.4], 'hold', { eyes: 'lids', mouth: 'talk', brow: 0.7, tilt: -6 }, { seq: [{ at: T('vaga', 2051), anim: 'point', p: { eyes: 'lids', mouth: 'talk', brow: 0.7, turn: 0.2 } }] })],
    props: [{ type: 'mesa', pos: [0, 0, -0.7], opts: { w: 2.0, color: 0x5a3a2a, laptop: -0.5, papers: 0.4, cafe: 0.75 }, front: true }],
    cam: { from: { pos: [-0.4, 1.3, 2.6], look: [0, 1.3, -1.4], fov: 42 }, slowPush: true, rollTo: -4 } }),
  shot('sim', { scene: ESC, bgBlur: 4, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'cheer', { eyes: 'happy', mouth: 'talk', brow: 0.6 }, { opts: HERO_T, deform: [{ at: T('sim', 2092), type: 'bounce' }] })],
    cam: { from: { pos: [0.3, 1.4, 3.2], look: [0, 1.3, 0], fov: 42 }, slowPush: true } }),
  shot('da', { scene: ESC, bgBlur: 5, captionY: 0.8, paint: flagP({}),
    actors: [hero([0, 0, 0], 'cheer', { eyes: 'shock', mouth: 'talk', brow: 0.9, sweat: true }, { opts: HERO_T, deform: [{ at: T('da', 2111), type: 'stretch' }] })],
    vfx: [{ type: 'shock', at: T('da', 2111), anchor: { actor: 0, name: 'face' } }],
    cam: { from: { pos: [0.3, 1.45, 3.7], look: [0, 1.32, 0], fov: 42 }, zoom: [{ at: T('da', 2111), to: 1.22, frames: 4 }], impacts: [{ at: T('da', 2111), amp: 0.05 }] } }),
  shot('proximo', { scene: ESC, transition: 'flash', out: 'blur',
    actors: [tn(ENTR, 'entrevistador', [0.9, 0, -1.4], 'point', { eyes: 'squint', mouth: 'scream', brow: -0.8, turn: 0.6, look: [0.8, 0] }, { deform: [{ at: T('proximo', 2132), type: 'stretch' }] }),
      hero([-0.55, 0, 0.3], 'panic', { eyes: 'shock', mouth: 'scream', brow: 0.8, sweat: true }, { opts: HERO_T, talk: false, exit: 'right', exitAt: T('proximo', 2142) })],
    props: [{ type: 'mesa', pos: [0.9, 0, -0.7], opts: { w: 1.8, color: 0x5a3a2a, laptop: -0.4, papers: 0.4 }, front: true }],
    vfx: [{ type: 'impact', at: T('proximo', 2132), anchor: { actor: 0, name: 'handR' }, size: 1.0 }],
    cam: { from: { pos: [0.1, 1.6, 5.3], look: [0.15, 1.15, -0.5], fov: 46 }, impacts: [{ at: T('proximo', 2132), amp: 0.06, roll: 3 }] } }),
  // ---- noite: o idioma sempre muda ----
  shot('percebe', { scene: RUAN, transition: 'land', bgBlur: 1.5, light: { amb: 0x7a8ae0, ambI: 0.8, keyI: 0.55 },
    actors: [hero([0.5, 0.2, -2.3], 'sit', { eyes: 'lids', mouth: 'frown', brow: -0.4, look: [-0.2, -0.4] }, { talk: false })],
    props: [{ type: 'meioFio', pos: [0.5, 0, -2.3] }, { type: 'chuva', pos: [0.5, 0, -1.5], opts: { w: 6, h: 5, n: 140 } }],
    cam: { from: { pos: [2.6, 1.0, 3.2], look: [0.5, 0.8, -2.3], fov: 44 }, to: { pos: [1.6, 0.9, 1.6], look: [0.5, 0.85, -2.3], fov: 44 }, ease: 'inOut' } }),
  shot('importa', { scene: RUAN, bgBlur: 4, captionY: 0.8, paint: roletaP(2205, 1),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'flat', brow: -0.3, look: [0.4, 0.5] }, { talk: false, seq: [{ at: T('importa', 2227), anim: 'think', p: { eyes: 'big', mouth: 'flat', brow: -0.5, look: [-0.4, 0.5] } }] })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    cam: { from: { pos: [0.4, 1.3, 3.2], look: [0, 1.0, 0], fov: 42 }, orbit: { deg: 16, around: [0, 1, 0] } } }),
  shot('muda', { scene: RUAN, bgBlur: 6, captionY: 0.8, paint: roletaP(2205, 4),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'dizzy', mouth: 'wobble', brow: -0.6, sweat: true }, { talk: false })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    vfx: [{ type: 'stars', at: T('muda', 2263), anchor: { actor: 0, name: 'head', off: [0, 0.3] } }],
    cam: { from: { pos: [0.3, 1.2, 2.8], look: [0, 1.05, 0], fov: 42 }, dolly: { to: 0.6 }, rollTo: 6 } }),
  shot('normal', { scene: RUAN, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'talk', brow: -0.7, tears: true, worry: true })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    cam: { from: { pos: [-0.5, 1.1, 3.0], look: [0, 1.0, 0], fov: 42 }, slowPush: true } }),
  shot('normal2', { scene: RUAN, bgBlur: 4, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'talk', brow: -0.8, tears: true, worry: true }, { seq: [{ at: T('normal2', 2357), anim: 'sit', p: { eyes: 'big', mouth: 'talk', brow: -0.9, tears: true, worry: true } }] })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 5, h: 5, n: 120 } }],
    cam: { from: { pos: [0.5, 1.05, 2.6], look: [0, 1.0, 0], fov: 42 }, slowPush: true } }),
  shot('normal3', { scene: RUAN, bgBlur: 2, captionY: 0.78, paint: flagP({}),
    actors: [hero([0, 0.2, 0], 'tired', { eyes: 'line', mouth: 'talk', brow: -0.8, tears: true })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }, { type: 'chuva', pos: [0, 0, 1], opts: { w: 6, h: 5, n: 140 } }],
    cam: { from: { pos: [0.2, 2.8, 3.4], look: [0, 0.9, 0], fov: 46 }, to: { pos: [0.2, 3.4, 4.4], look: [0, 0.8, 0], fov: 46 }, ease: 'inOut' } }),
  shot('ideia', { scene: RUAN, bgBlur: 2,
    actors: [hero([0, 0.2, 0], 'sit', { eyes: 'lids', mouth: 'frown', brow: -0.5 }, { talk: false, seq: [{ at: T('ideia', 2476), anim: 'pointUp', p: { eyes: 'big', mouth: 'grin', brow: 0.7 } }], path: [{ at: T('ideia', 2476), pos: [0, 0.2, 0] }, { at: T('ideia', 2482), pos: [0, 0, 0], land: true }], deform: [{ at: T('ideia', 2476), type: 'stretch' }] })],
    props: [{ type: 'meioFio', pos: [0, 0, 0] }],
    vfx: [{ type: 'emote', at: T('ideia', 2477), text: '!', anchor: { actor: 0, name: 'head', off: [0.45, 0.05] }, dur: 1.0 }, { type: 'glint', at: T('ideia', 2478), anchor: { actor: 0, name: 'head', off: [0.2, 0.55] }, size: 1.6 }],
    cam: { from: { pos: [0.5, 1.2, 3.6], look: [0, 1.1, 0], fov: 44 }, punch: { at: T('ideia', 2477), scale: 1.18, hold: 0.6, release: 10 } } }),
  shot('parar', { scene: RUAN, bgBlur: 5, captionY: 0.8, paint: zipP(2512, 12),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'squint', mouth: 'flat', brow: 0.6 }, { talk: false, seq: [{ at: T('parar', 2523), anim: 'hips', p: { eyes: 'happy', mouth: 'flat', brow: 0.4 } }] })],
    cam: { from: { pos: [0.25, 1.5, 2.4], look: [0, 1.42, 0], fov: 40 }, slowPush: true } }),
  // ---- manhã seguinte, cozinha: pensamento (mesmo enquadramento do gancho: loop) ----
  shot('paz1', { scene: COZ, transition: 'dissolve', bgBlur: 3, captionY: 0.8, paint: both(zipP(2318, 1), thoughtP('FINALMENTE, PAZ.', 'BR', 2539)),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'closed', mouth: 'flat', brow: 0.3 }, { talk: false })],
    cam: { from: { pos: [0.6, 1.25, 4.6], look: [0, 1.38, 0], fov: 44 }, slowPush: true } }),
  shot('paz2', { scene: COZ, bgBlur: 3, captionY: 0.8, paint: both(zipP(2318, 1), thoughtP('FINALMENTE, PAZ.', 'ES', 2589)),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'closed', mouth: 'flat', brow: 0.2 }, { talk: false, seq: [{ at: T('paz2', 2604), anim: 'stand', p: { eyes: 'lids', mouth: 'flat', brow: -0.2, look: [0.4, 0.5] } }] })],
    cam: { from: { pos: [0.5, 1.3, 4.4], look: [0, 1.4, 0], fov: 44 }, zoom: [{ at: T('paz2', 2589), to: 1.08, frames: 10 }] } }),
  shot('paz3', { scene: COZ, bgBlur: 3, captionY: 0.8, paint: both(zipP(2318, 1), thoughtP('FINALMENTE...', 'IT', 2643)),
    actors: [hero([0, 0, 0], 'stand', { eyes: 'big', mouth: 'flat', brow: -0.4, look: [0.4, 0.6], sweat: true }, { talk: false })],
    cam: { from: { pos: [0.45, 1.3, 4.2], look: [0, 1.4, 0], fov: 43 }, zoom: [{ at: T('paz3', 2643), to: 1.1, frames: 8 }] } }),
  shot('tag', { scene: COZ, bgBlur: 3, captionY: 0.78, paint: both(zipP(2318, 1), (g, api) => (api.f < 2731 ? thoughtP('FINALMENTE...', 'IT', 2639) : thoughtP('WAS?!', 'DE', 2731))(g, api)),
    actors: [hero([0, 0, 0], 'hold', { eyes: 'big', mouth: 'flat', brow: -0.3, look: [0.4, 0.6], sweat: true }, { talk: false, seq: [{ at: T('tag', 2731), anim: 'hold', p: { eyes: 'shock', mouth: 'flat', brow: 0.7, sweat: true, look: [0, 0] } }], deform: [{ at: T('tag', 2731), type: 'stretch' }] })],
    vfx: [{ type: 'emote', at: T('tag', 2735), text: '?', anchor: { actor: 0, name: 'head', off: [-0.4, -0.25] }, dur: 1.5 }],
    cam: { keys: [{ at: 0, pos: [0.45, 1.3, 4.3], look: [0, 1.4, 0], fov: 43 }, { at: T('tag', 2731), pos: [0.4, 1.32, 4.0], look: [0, 1.38, 0], fov: 42, ease: 'linear' }, { at: T('tag', 2778), pos: CLOSE.pos, look: CLOSE.look, fov: CLOSE.fov, ease: 'out' }], impacts: [{ at: T('tag', 2731), amp: 0.03 }] } }),
];
