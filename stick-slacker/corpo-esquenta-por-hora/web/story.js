// corpo-esquenta-por-hora — stick-slacker, canal Ze Insanidades (pt-BR, áudio próprio, 3535 quadros, 30 fps)
// Cenário de banheiro e objetos do episódio ficam em EXTRA (nada vai para o kit).
import * as THREE from './lib/three.module.js';
import { box, cyl, sph, ink, REGISTRY } from './models.js';
import { tex, signTex, rnd, reseed } from './tex.js';

export const FPS = 30; export const TOTAL = 3535;
export const WORDS = [{"w": "Seu", "s": 0.0, "e": 0.24}, {"w": "corpo", "s": 0.24, "e": 0.52}, {"w": "agora", "s": 0.52, "e": 0.8}, {"w": "esquenta", "s": 0.8, "e": 1.26}, {"w": "0,1", "s": 1.26, "e": 2.28}, {"w": "grau", "s": 2.28, "e": 2.56}, {"w": "a", "s": 2.56, "e": 2.82}, {"w": "cada", "s": 2.82, "e": 3.0}, {"w": "hora.", "s": 3.0, "e": 3.28}, {"w": "Toda", "s": 3.58, "e": 3.86}, {"w": "hora.", "s": 3.86, "e": 4.1}, {"w": "Sem", "s": 4.34, "e": 4.64}, {"w": "botão", "s": 4.64, "e": 4.98}, {"w": "de", "s": 4.98, "e": 5.1}, {"w": "desligar.", "s": 5.1, "e": 5.56}, {"w": "Parece", "s": 5.76, "e": 6.14}, {"w": "pouco.", "s": 6.14, "e": 6.48}, {"w": "Dá", "s": 6.7, "e": 6.92}, {"w": "uns", "s": 6.92, "e": 7.08}, {"w": "6", "s": 7.08, "e": 7.36}, {"w": "watts", "s": 7.36, "e": 7.62}, {"w": "a", "s": 7.62, "e": 7.82}, {"w": "mais,", "s": 7.82, "e": 8.04}, {"w": "menos", "s": 8.2, "e": 8.6}, {"w": "que", "s": 8.6, "e": 8.72}, {"w": "uma", "s": 8.72, "e": 8.86}, {"w": "lâmpada", "s": 8.86, "e": 9.2}, {"w": "de", "s": 9.2, "e": 9.32}, {"w": "LED.", "s": 9.32, "e": 9.54}, {"w": "Só", "s": 9.74, "e": 9.98}, {"w": "que", "s": 9.98, "e": 10.1}, {"w": "essa", "s": 10.1, "e": 10.3}, {"w": "lâmpada", "s": 10.3, "e": 10.7}, {"w": "mora", "s": 10.7, "e": 11.02}, {"w": "dentro", "s": 11.02, "e": 11.36}, {"w": "de", "s": 11.36, "e": 11.52}, {"w": "você", "s": 11.52, "e": 11.82}, {"w": "e", "s": 11.96, "e": 12.22}, {"w": "ninguém", "s": 12.22, "e": 12.5}, {"w": "sabe", "s": 12.5, "e": 12.94}, {"w": "onde", "s": 12.94, "e": 13.1}, {"w": "fica", "s": 13.1, "e": 13.36}, {"w": "o", "s": 13.36, "e": 13.44}, {"w": "interruptor.", "s": 13.44, "e": 13.96}, {"w": "Hora", "s": 14.32, "e": 14.54}, {"w": "zero,", "s": 14.54, "e": 14.86}, {"w": "37", "s": 15.08, "e": 15.46}, {"w": "graus.", "s": 15.46, "e": 15.96}, {"w": "Hora", "s": 16.18, "e": 16.44}, {"w": "dez,", "s": 16.44, "e": 16.7}, {"w": "38.", "s": 16.94, "e": 17.28}, {"w": "Parabéns,", "s": 17.78, "e": 18.3}, {"w": "você", "s": 18.38, "e": 18.66}, {"w": "tem", "s": 18.66, "e": 18.84}, {"w": "febre", "s": 18.84, "e": 19.2}, {"w": "e", "s": 19.2, "e": 19.44}, {"w": "um", "s": 19.44, "e": 19.56}, {"w": "atestado.", "s": 19.56, "e": 20.04}, {"w": "Você", "s": 20.28, "e": 20.64}, {"w": "tenta", "s": 20.64, "e": 20.92}, {"w": "tomar", "s": 20.92, "e": 21.16}, {"w": "um", "s": 21.16, "e": 21.32}, {"w": "banho", "s": 21.32, "e": 21.58}, {"w": "gelado.", "s": 21.58, "e": 22.02}, {"w": "Parabéns.", "s": 22.32, "e": 22.84}, {"w": "Agora", "s": 22.94, "e": 23.3}, {"w": "está", "s": 23.3, "e": 23.5}, {"w": "quente", "s": 23.5, "e": 23.9}, {"w": "e", "s": 23.9, "e": 24.16}, {"w": "molhado.", "s": 24.16, "e": 24.54}, {"w": "O", "s": 24.68, "e": 24.96}, {"w": "culpado", "s": 24.96, "e": 25.42}, {"w": "mora", "s": 25.42, "e": 25.82}, {"w": "no", "s": 25.82, "e": 25.96}, {"w": "seu", "s": 25.96, "e": 26.12}, {"w": "cérebro.", "s": 26.12, "e": 26.54}, {"w": "É", "s": 26.66, "e": 26.88}, {"w": "o", "s": 26.88, "e": 26.96}, {"w": "hipotálamo,", "s": 26.96, "e": 27.56}, {"w": "o", "s": 27.68, "e": 27.8}, {"w": "termostato", "s": 27.8, "e": 28.42}, {"w": "do", "s": 28.42, "e": 28.54}, {"w": "corpo,", "s": 28.54, "e": 28.82}, {"w": "e", "s": 28.82, "e": 29.18}, {"w": "ele", "s": 29.18, "e": 29.36}, {"w": "subiu", "s": 29.36, "e": 29.7}, {"w": "a", "s": 29.7, "e": 29.8}, {"w": "meta.", "s": 29.8, "e": 30.02}, {"w": "A", "s": 30.24, "e": 30.44}, {"w": "água", "s": 30.44, "e": 30.66}, {"w": "te", "s": 30.66, "e": 30.8}, {"w": "esfria,", "s": 30.8, "e": 31.18}, {"w": "ele", "s": 31.34, "e": 31.54}, {"w": "acha", "s": 31.54, "e": 31.78}, {"w": "que", "s": 31.78, "e": 31.92}, {"w": "é", "s": 31.92, "e": 32.0}, {"w": "frio", "s": 32.0, "e": 32.3}, {"w": "e", "s": 32.4, "e": 32.58}, {"w": "manda", "s": 32.58, "e": 32.84}, {"w": "você", "s": 32.84, "e": 33.12}, {"w": "tremer", "s": 33.12, "e": 33.48}, {"w": "até", "s": 33.48, "e": 33.7}, {"w": "esquentar.", "s": 33.7, "e": 34.22}, {"w": "Agora", "s": 34.44, "e": 34.82}, {"w": "você", "s": 34.82, "e": 35.1}, {"w": "está", "s": 35.1, "e": 35.32}, {"w": "quente,", "s": 35.32, "e": 35.7}, {"w": "molhado", "s": 35.84, "e": 36.32}, {"w": "e", "s": 36.32, "e": 36.56}, {"w": "tremendo.", "s": 36.56, "e": 37.0}, {"w": "Então", "s": 37.22, "e": 37.56}, {"w": "você", "s": 37.56, "e": 37.84}, {"w": "toma", "s": 37.84, "e": 38.1}, {"w": "remédio", "s": 38.2, "e": 38.58}, {"w": "de", "s": 38.58, "e": 38.7}, {"w": "febre.", "s": 38.7, "e": 39.02}, {"w": "Funciona!", "s": 39.36, "e": 39.84}, {"w": "O", "s": 39.96, "e": 40.18}, {"w": "termostato", "s": 40.18, "e": 40.78}, {"w": "desce", "s": 40.78, "e": 41.12}, {"w": "um", "s": 41.12, "e": 41.22}, {"w": "pouco", "s": 41.22, "e": 41.48}, {"w": "e", "s": 41.56, "e": 41.74}, {"w": "você", "s": 41.74, "e": 41.98}, {"w": "ganha", "s": 41.98, "e": 42.26}, {"w": "algumas", "s": 42.26, "e": 42.52}, {"w": "horas.", "s": 42.52, "e": 42.8}, {"w": "Ele", "s": 43.04, "e": 43.32}, {"w": "usa", "s": 43.32, "e": 43.58}, {"w": "essas", "s": 43.58, "e": 43.8}, {"w": "horas", "s": 43.8, "e": 44.14}, {"w": "para", "s": 44.14, "e": 44.38}, {"w": "subir", "s": 44.38, "e": 44.68}, {"w": "de", "s": 44.68, "e": 44.86}, {"w": "volta.", "s": 44.86, "e": 45.1}, {"w": "Hora", "s": 45.44, "e": 45.7}, {"w": "trinta.", "s": 45.7, "e": 46.111}, {"w": "Quarenta", "s": 46.111, "e": 46.66}, {"w": "graus.", "s": 46.66, "e": 47.06}, {"w": "Nos", "s": 47.28, "e": 47.52}, {"w": "livros", "s": 47.52, "e": 47.84}, {"w": "de", "s": 47.84, "e": 47.96}, {"w": "medicina,", "s": 47.96, "e": 48.48}, {"w": "isso", "s": 48.62, "e": 48.84}, {"w": "já", "s": 48.84, "e": 49.0}, {"w": "tem", "s": 49.0, "e": 49.18}, {"w": "nome", "s": 49.18, "e": 49.42}, {"w": "de", "s": 49.42, "e": 49.64}, {"w": "insolação.", "s": 49.64, "e": 50.38}, {"w": "Você", "s": 50.56, "e": 50.9}, {"w": "fica", "s": 50.9, "e": 51.14}, {"w": "confuso", "s": 51.14, "e": 51.68}, {"w": "e", "s": 51.68, "e": 51.84}, {"w": "começa", "s": 51.84, "e": 52.24}, {"w": "a", "s": 52.24, "e": 52.36}, {"w": "discutir", "s": 52.36, "e": 52.8}, {"w": "com", "s": 52.8, "e": 52.96}, {"w": "o", "s": 52.96, "e": 53.06}, {"w": "ventilador.", "s": 53.06, "e": 53.54}, {"w": "O", "s": 53.78, "e": 53.94}, {"w": "ventilador", "s": 53.94, "e": 54.46}, {"w": "ganha.", "s": 54.46, "e": 54.8}, {"w": "Tem", "s": 55.0, "e": 55.22}, {"w": "uma", "s": 55.22, "e": 55.38}, {"w": "notícia", "s": 55.38, "e": 55.78}, {"w": "boa.", "s": 55.78, "e": 56.1}, {"w": "Banheira", "s": 56.3, "e": 56.78}, {"w": "de", "s": 56.78, "e": 56.96}, {"w": "gelo", "s": 56.96, "e": 57.26}, {"w": "funciona", "s": 57.26, "e": 57.72}, {"w": "de", "s": 57.72, "e": 57.86}, {"w": "verdade.", "s": 57.86, "e": 58.24}, {"w": "Ela", "s": 58.24, "e": 58.72}, {"w": "esfria", "s": 58.72, "e": 59.1}, {"w": "um", "s": 59.1, "e": 59.22}, {"w": "corpo", "s": 59.22, "e": 59.58}, {"w": "uns", "s": 59.58, "e": 60.312}, {"w": "0,2", "s": 60.312, "e": 60.8}, {"w": "grau", "s": 60.8, "e": 61.08}, {"w": "por", "s": 61.08, "e": 61.26}, {"w": "minuto.", "s": 61.26, "e": 61.66}, {"w": "É", "s": 61.88, "e": 62.08}, {"w": "cento", "s": 62.08, "e": 62.335}, {"w": "e", "s": 62.335, "e": 62.385}, {"w": "vinte", "s": 62.385, "e": 62.64}, {"w": "vezes", "s": 62.64, "e": 63.16}, {"w": "o", "s": 63.16, "e": 63.38}, {"w": "seu", "s": 63.38, "e": 63.5}, {"w": "ritmo.", "s": 63.5, "e": 63.88}, {"w": "Então", "s": 64.06, "e": 64.42}, {"w": "você", "s": 64.42, "e": 64.7}, {"w": "passa", "s": 64.7, "e": 65.06}, {"w": "a", "s": 65.06, "e": 65.14}, {"w": "morar", "s": 65.14, "e": 65.42}, {"w": "na", "s": 65.42, "e": 65.54}, {"w": "banheira.", "s": 65.54, "e": 65.9}, {"w": "Dorme", "s": 66.1, "e": 66.54}, {"w": "na", "s": 66.54, "e": 66.62}, {"w": "banheira.", "s": 66.62, "e": 67.0}, {"w": "Faz", "s": 67.2, "e": 67.5}, {"w": "reunião", "s": 67.5, "e": 67.88}, {"w": "de", "s": 67.88, "e": 68.06}, {"w": "vídeo", "s": 68.06, "e": 68.28}, {"w": "na", "s": 68.28, "e": 68.42}, {"w": "banheira,", "s": 68.42, "e": 68.82}, {"w": "com", "s": 68.9, "e": 69.2}, {"w": "a", "s": 69.2, "e": 69.3}, {"w": "câmera", "s": 69.3, "e": 69.6}, {"w": "desligada.", "s": 69.6, "e": 70.16}, {"w": "Só", "s": 70.38, "e": 70.62}, {"w": "que", "s": 70.62, "e": 70.76}, {"w": "o", "s": 70.76, "e": 70.86}, {"w": "gelo", "s": 70.86, "e": 71.14}, {"w": "derrete.", "s": 71.14, "e": 71.54}, {"w": "O", "s": 71.7, "e": 71.9}, {"w": "posto", "s": 71.9, "e": 72.2}, {"w": "de", "s": 72.2, "e": 72.3}, {"w": "gasolina", "s": 72.3, "e": 72.72}, {"w": "fecha", "s": 72.72, "e": 73.16}, {"w": "às", "s": 73.16, "e": 73.3}, {"w": "duas", "s": 73.3, "e": 73.48}, {"w": "da", "s": 73.48, "e": 73.64}, {"w": "manhã.", "s": 73.64, "e": 73.9}, {"w": "E", "s": 74.02, "e": 74.26}, {"w": "o", "s": 74.26, "e": 74.38}, {"w": "seu", "s": 74.38, "e": 74.46}, {"w": "termostato", "s": 74.46, "e": 75.08}, {"w": "trabalha", "s": 75.08, "e": 75.56}, {"w": "de", "s": 75.56, "e": 75.66}, {"w": "madrugada.", "s": 75.66, "e": 76.16}, {"w": "Hora", "s": 76.48, "e": 76.7}, {"w": "cinquenta.", "s": 76.7, "e": 77.24}, {"w": "Quarenta", "s": 77.24, "e": 77.72}, {"w": "e", "s": 77.72, "e": 77.78}, {"w": "dois", "s": 77.78, "e": 78.02}, {"w": "graus.", "s": 78.02, "e": 78.54}, {"w": "Daqui", "s": 78.84, "e": 79.14}, {"w": "para", "s": 79.14, "e": 79.28}, {"w": "cima,", "s": 79.28, "e": 79.62}, {"w": "as", "s": 79.78, "e": 79.92}, {"w": "suas", "s": 79.92, "e": 80.1}, {"w": "células", "s": 80.1, "e": 80.5}, {"w": "começam", "s": 80.5, "e": 81.06}, {"w": "a", "s": 81.06, "e": 81.14}, {"w": "morrer.", "s": 81.14, "e": 81.44}, {"w": "Você", "s": 81.6, "e": 81.98}, {"w": "chega", "s": 81.98, "e": 82.24}, {"w": "no", "s": 82.24, "e": 82.38}, {"w": "hospital", "s": 82.38, "e": 82.8}, {"w": "abraçado", "s": 82.8, "e": 83.46}, {"w": "em", "s": 83.46, "e": 83.6}, {"w": "cinco", "s": 83.6, "e": 83.94}, {"w": "sacos", "s": 83.94, "e": 84.4}, {"w": "de", "s": 84.4, "e": 84.54}, {"w": "gelo.", "s": 84.54, "e": 84.84}, {"w": "Em", "s": 84.84, "e": 85.26}, {"w": "julho", "s": 85.26, "e": 85.58}, {"w": "de", "s": 85.58, "e": 85.7}, {"w": "1980,", "s": 85.7, "e": 86.7}, {"w": "em", "s": 86.7, "e": 87.16}, {"w": "Atlanta,", "s": 87.16, "e": 87.46}, {"w": "Willie", "s": 87.8, "e": 88.02}, {"w": "Jones", "s": 88.02, "e": 88.38}, {"w": "chegou", "s": 88.38, "e": 88.78}, {"w": "ao", "s": 88.78, "e": 88.92}, {"w": "hospital", "s": 88.92, "e": 89.3}, {"w": "com", "s": 89.3, "e": 89.6}, {"w": "46,5", "s": 89.6, "e": 91.2}, {"w": "graus.", "s": 91.2, "e": 91.56}, {"w": "E", "s": 91.68, "e": 91.94}, {"w": "sobreviveu.", "s": 91.94, "e": 92.54}, {"w": "Até", "s": 92.72, "e": 93.02}, {"w": "hoje", "s": 93.02, "e": 93.32}, {"w": "é", "s": 93.36, "e": 93.52}, {"w": "o", "s": 93.52, "e": 93.6}, {"w": "recorde", "s": 93.6, "e": 94.02}, {"w": "do", "s": 94.02, "e": 94.12}, {"w": "Guinness.", "s": 94.12, "e": 94.46}, {"w": "No", "s": 94.64, "e": 94.86}, {"w": "seu", "s": 94.86, "e": 95.02}, {"w": "ritmo,", "s": 95.02, "e": 95.38}, {"w": "você", "s": 95.6, "e": 95.74}, {"w": "passa", "s": 95.74, "e": 96.04}, {"w": "dele", "s": 96.04, "e": 96.3}, {"w": "na", "s": 96.3, "e": 96.48}, {"w": "hora", "s": 96.48, "e": 96.66}, {"w": "noventa", "s": 96.66, "e": 96.94}, {"w": "e", "s": 96.94, "e": 96.98}, {"w": "cinco.", "s": 96.98, "e": 97.18}, {"w": "Ninguém", "s": 97.52, "e": 98.0}, {"w": "entrega", "s": 98.0, "e": 98.4}, {"w": "certificado", "s": 98.4, "e": 99.1}, {"w": "dentro", "s": 99.1, "e": 99.4}, {"w": "de", "s": 99.4, "e": 99.56}, {"w": "uma", "s": 99.56, "e": 99.66}, {"w": "banheira.", "s": 99.66, "e": 100.04}, {"w": "E", "s": 100.18, "e": 100.42}, {"w": "o", "s": 100.42, "e": 100.5}, {"w": "relógio", "s": 100.5, "e": 100.92}, {"w": "continua.", "s": 100.92, "e": 101.38}, {"w": "Lá", "s": 101.68, "e": 101.9}, {"w": "pelo", "s": 101.9, "e": 102.12}, {"w": "décimo", "s": 102.12, "e": 102.54}, {"w": "dia,", "s": 102.54, "e": 102.8}, {"w": "você", "s": 102.94, "e": 103.2}, {"w": "passa", "s": 103.2, "e": 103.54}, {"w": "de", "s": 103.54, "e": 103.68}, {"w": "62", "s": 103.68, "e": 104.36}, {"w": "graus.", "s": 104.36, "e": 104.78}, {"w": "Nessa", "s": 105.02, "e": 105.32}, {"w": "temperatura,", "s": 105.32, "e": 105.8}, {"w": "a", "s": 106.04, "e": 106.26}, {"w": "clara", "s": 106.26, "e": 106.5}, {"w": "do", "s": 106.5, "e": 106.64}, {"w": "ovo", "s": 106.64, "e": 106.9}, {"w": "começa", "s": 106.9, "e": 107.3}, {"w": "a", "s": 107.3, "e": 107.4}, {"w": "endurecer.", "s": 107.4, "e": 107.84}, {"w": "Em", "s": 108.06, "e": 108.26}, {"w": "uma", "s": 108.26, "e": 108.42}, {"w": "semana", "s": 108.42, "e": 108.78}, {"w": "e", "s": 108.78, "e": 108.9}, {"w": "meia,", "s": 108.9, "e": 109.14}, {"w": "você", "s": 109.36, "e": 109.52}, {"w": "foi", "s": 109.52, "e": 109.74}, {"w": "de", "s": 109.74, "e": 109.86}, {"w": "paciente", "s": 109.86, "e": 110.42}, {"w": "a", "s": 110.42, "e": 110.68}, {"w": "café", "s": 110.68, "e": 110.94}, {"w": "da", "s": 110.94, "e": 111.08}, {"w": "manhã.", "s": 111.08, "e": 111.34}, {"w": "Então", "s": 111.34, "e": 111.88}, {"w": "você", "s": 112.12, "e": 112.18}, {"w": "tenta", "s": 112.18, "e": 112.54}, {"w": "mais", "s": 112.54, "e": 112.8}, {"w": "um", "s": 112.8, "e": 112.96}, {"w": "banho", "s": 112.96, "e": 113.24}, {"w": "gelado.", "s": 113.24, "e": 113.7}, {"w": "Parabéns.", "s": 114.02, "e": 114.52}, {"w": "Agora", "s": 114.6, "e": 114.96}, {"w": "você", "s": 114.96, "e": 115.28}, {"w": "é", "s": 115.28, "e": 115.4}, {"w": "um", "s": 115.4, "e": 115.52}, {"w": "ovo", "s": 115.52, "e": 115.76}, {"w": "cozido", "s": 115.76, "e": 116.24}, {"w": "e", "s": 116.24, "e": 116.48}, {"w": "molhado.", "s": 116.48, "e": 116.88}];
export const STYLE = { bloom: 0.2, vignette: 0.16, progress: true };

// ======================= cenário e objetos do episódio =======================
const D = Math.PI / 180;
const put = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
const cache = {}; const once = (k, f) => cache[k] || (cache[k] = f());
const tileTex = (a, b, rep) => tex(256, 256, (g, w) => { g.fillStyle = a; g.fillRect(0, 0, w, w); g.fillStyle = b; g.fillRect(0, 0, w / 2, w / 2); g.fillRect(w / 2, w / 2, w / 2, w / 2); g.strokeStyle = 'rgba(40,30,60,0.35)'; g.lineWidth = 6; g.strokeRect(0, 0, w / 2, w / 2); g.strokeRect(w / 2, w / 2, w / 2, w / 2); g.strokeRect(w / 2, 0, w / 2, w / 2); g.strokeRect(0, w / 2, w / 2, w / 2); }, { rep });
const SIGN = REGISTRY.props.sign;

// banheiro: azulejo azul-claro, chão xadrez, toalha, espelho, luz quente
function banheiro(sp = {}) { const g = new THREE.Group(), night = sp.mood === 'night';
  g.add(put(plane(10, 10, lam(0xffffff, { map: once('tf', () => tileTex('#e8f0f6', '#b8d4e6', [8, 8])) })), 0, 0, 0, -90 * D));
  const wall = lam(0xffffff, { map: once('tw', () => tileTex('#bfe6ee', '#9fd2e2', [7, 4])) });
  g.add(put(plane(10, 5, wall), 0, 2.5, -2.4), put(plane(8, 5, wall), -3.2, 2.5, 1.6, 0, 90 * D), put(plane(8, 5, wall), 3.2, 2.5, 1.6, 0, -90 * D));
  g.add(put(box(10, 0.12, 0.08, 0x3f8ae8, 0.006), 0, 1.2, -2.36));
  g.add(put(box(1.0, 1.2, 0.05, 0xdff4ff, 0.01), -1.9, 2.1, -2.36), put(box(1.12, 1.32, 0.03, 0xe0b048, 0.008), -1.9, 2.1, -2.38));
  g.add(put(box(0.06, 0.06, 0.9, 0xc8ccd8, 0.006), 2.2, 1.7, -2.3), put(box(0.7, 1.0, 0.06, 0xe8402e, 0.008), 2.2, 1.2, -2.25));
  g.add(put(new THREE.PointLight(0xffe2b0, 1.6, 10, 1.4), 0, 3.4, 1.2));
  return { g, bg: night ? 0x1a2050 : 0x9fd2e2, light: night ? { amb: 0x8a9ae8, ambI: 0.7, keyI: 0.5, pos: [2, 5, 5] } : { amb: 0xf6fbff, ambI: 1.05, key: 0xfff0d8, keyI: 0.9, pos: [2, 6, 6] } }; }

const P = {};
// chuveiro: cano na parede + crivo; água = fios que caem em laço (função pura de t)
P.chuveiro = (o = {}) => { const g = new THREE.Group(), h = o.h ?? 2.55; g.add(put(box(0.07, 1.1, 0.07, 0xc8ccd8, 0.006), 0, h - 0.2, -0.55), put(box(0.07, 0.07, 0.5, 0xc8ccd8, 0.006), 0, h + 0.33, -0.33));
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 20, 1, true), lam(0xd8dce6, { side: THREE.DoubleSide })); ink(head, 0.008); put(head, 0, h + 0.24, -0.08); g.add(head);
  const drops = []; if (!o.off) { const m = basic(0x9fe0ff, { transparent: true, opacity: 0.75 }); reseed(9); for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), m); d.userData.x = (rnd() - 0.5) * 0.38; d.userData.z = -0.08 + (rnd() - 0.5) * 0.3; d.userData.ph = rnd(); g.add(d); drops.push(d); } }
  g.userData.anchors = { head: new THREE.Vector3(0, h + 0.15, -0.08) };
  g.userData.update = (t) => { for (const d of drops) { const k = (t * 1.7 + d.userData.ph) % 1; d.position.set(d.userData.x * (1 + k * 0.6), h + 0.1 - k * (h + 0.1), d.userData.z); } };
  return g; };
// banheira branca com água; gelo opcional (o.ice = nº de cubos); o.melt = segundos até derreter
P.banheira = (o = {}) => { const g = new THREE.Group(); g.add(put(box(2.0, 0.62, 0.95, 0xf6f4ee, 0.014), 0, 0.31, 0), put(box(2.08, 0.08, 1.02, 0xffffff, 0.01), 0, 0.64, 0));
  g.add(put(plane(1.85, 0.8, basic(o.water ?? 0x8fd8f8)), 0, 0.66, 0, -90 * D)); for (const x of [-0.85, 0.85]) g.add(put(sph(0.07, 0xe0b048, 10, 0.006), x, 0.03, 0.4));
  const ice = []; const im = lam(0xe6fbff, { transparent: true, opacity: 0.9, emissive: 0x6ac8e8, emissiveIntensity: 0.25 }); reseed(5); for (let i = 0; i < (o.ice || 0); i++) { const c = box(0.17, 0.15, 0.17, im, 0.006); c.userData.p = [(rnd() - 0.5) * 1.6, 0.7, (rnd() - 0.5) * 0.7]; c.rotation.set(rnd(), rnd(), rnd()); put(c, ...c.userData.p, rnd(), rnd(), rnd()); g.add(c); ice.push(c); }
  g.userData.anchors = { water: new THREE.Vector3(0, 0.7, 0.2), rim: new THREE.Vector3(0.7, 0.7, 0.45) };
  g.userData.update = (t) => { if (!o.melt) return; const s = Math.max(0.02, 1 - t / o.melt); ice.forEach((c, i) => { const ss = Math.max(0.02, s - (i % 3) * 0.06); c.scale.setScalar(ss); c.position.y = 0.66 + 0.06 * ss; }); };
  return g; };
// lâmpada de LED acesa
P.lampada = (o = {}) => { const g = new THREE.Group(), s = o.s || 1; g.add(put(sph(0.3 * s, 0xfff3b0, 24, 0.012, { emissive: 0xffd860, emissiveIntensity: 0.9 }), 0, 0.5 * s, 0), put(cyl(0.13 * s, 0.13 * s, 0.22 * s, 0xb8bccc, 14, 0.01), 0, 0.12 * s, 0));
  for (let i = 0; i < 3; i++) g.add(put(cyl(0.135 * s, 0.135 * s, 0.025 * s, 0x6a6f84, 14, 0), 0, 0.05 * s + i * 0.07 * s, 0));
  g.userData.anchors = { glow: new THREE.Vector3(0, 0.5 * s, 0.1) }; return g; };
// saco de gelo (para abraçar)
P.sacoGelo = () => { const g = new THREE.Group(); g.add(put(box(0.32, 0.4, 0.16, lam(0xcff2ff, { transparent: true, opacity: 0.85 }), 0.008), 0, 0, 0), put(box(0.33, 0.07, 0.17, 0x3f8ae8, 0.004), 0, 0.1, 0)); return g; };
// ovo frito (vai na testa)
P.ovo = (o = {}) => { const g = new THREE.Group(), e = new THREE.Group(), s = o.s || 1.3; const w = cyl(0.2 * s, 0.22 * s, 0.03 * s, 0xffffff, 18, 0.006); w.scale.z = 0.8; e.add(w); const y = sph(0.075 * s, 0xffb51e, 14, 0.006); y.scale.y = 0.6; y.position.set(0.03 * s, 0.03 * s, 0); e.add(y); e.rotation.x = 80 * D; g.add(e); return g; };
// prato grande
P.pratao = () => { const g = new THREE.Group(); g.add(put(cyl(1.3, 1.05, 0.12, 0xffffff, 32, 0.014), 0, 0.06, 0), put(cyl(1.0, 1.0, 0.01, 0xeef0f4, 32, 0), 0, 0.125, 0)); return g; };
// notebook aberto (reunião de vídeo)
P.notebook = (o = {}) => { const g = new THREE.Group(); g.add(put(box(0.5, 0.03, 0.34, 0x6a6f84, 0.006), 0, 0, 0)); const sc = new THREE.Group(); sc.add(put(box(0.5, 0.34, 0.02, 0x3a3e50, 0.006), 0, 0.17, 0));
  sc.add(put(plane(0.44, 0.28, basic(o.off ? 0x141826 : 0x4a8ae8)), 0, 0.17, 0.012)); if (!o.off) for (const x of [-0.1, 0.1]) sc.add(put(sph(0.04, 0xf3ebe1, 10, 0.004), x, 0.2, 0.02)); put(sc, 0, 0.015, -0.16, -12 * D); g.add(sc); return g; };
// caixa de remédio
P.remedio = () => { const g = new THREE.Group(); g.add(put(box(0.36, 0.22, 0.12, 0xffffff, 0.008), 0, 0, 0)); g.add(put(box(0.06, 0.16, 0.002, 0xd6252e, 0), 0, 0, 0.062), put(box(0.16, 0.06, 0.002, 0xd6252e, 0), 0, 0, 0.062)); return g; };
// relógio de parede que gira (o.speed = voltas do ponteiro grande por segundo)
P.relogio = (o = {}) => { const g = new THREE.Group(), r = o.r || 0.6; const f = cyl(r, r, 0.08, new THREE.MeshBasicMaterial({ map: once('rel', () => tex(256, 256, (c, w) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.fillStyle = '#231a38'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.save(); c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.rotate(a); c.fillRect(-5, -14, 10, 28); c.restore(); } })) }), 32, 0.012); f.rotation.x = 90 * D; g.add(f);
  g.add(put(cyl(r * 1.08, r * 1.08, 0.06, 0xd6252e, 32, 0.01), 0, 0, -0.03, 90 * D));
  const hm = put(box(0.05, r * 0.5, 0.02, 0x231a38, 0), 0, 0, 0.06), mm = put(box(0.035, r * 0.8, 0.02, 0x231a38, 0), 0, 0, 0.07); const H = new THREE.Group(), Mn = new THREE.Group(); hm.position.y = r * 0.25; mm.position.y = r * 0.4; H.add(hm); Mn.add(mm); g.add(H, Mn);
  g.userData.update = (t) => { const sp = o.speed ?? 0.05; Mn.rotation.z = -t * sp * 6.283; H.rotation.z = -t * sp * 6.283 / 12; }; return g; };
// posto de gasolina (cobertura, bombas, placa)
P.posto = () => { const g = new THREE.Group(); g.add(put(box(5, 0.35, 3, 0xd6252e, 0.014), 0, 3.4, 0)); for (const x of [-2.2, 2.2]) g.add(put(box(0.22, 3.4, 0.22, 0xf2efe8, 0.008), x, 1.7, 0));
  for (const x of [-1, 1]) g.add(put(box(0.5, 1.3, 0.4, 0xffd23c, 0.01), x, 0.65, 0), put(box(0.36, 0.3, 0.02, 0x231a38, 0), x, 1.0, 0.21));
  g.add(put(SIGN({ lines: ['POSTO 24H?'], bg: '#ffd23c', color: '#d6252e', post: false, w: 1.8 }), 0, 4.2, 0)); return g; };
// prédio do hospital
P.hospital = () => { const g = new THREE.Group(); g.add(put(box(6, 5, 3, 0xf2efe8, 0.016), 0, 2.5, 0)); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.add(put(box(0.8, 0.8, 0.02, 0x9fd0f8, 0.006), -2.1 + i * 1.4, 2.4 + j * 1.4, 1.51));
  g.add(put(box(1.4, 1.8, 0.04, 0x5a9ae8, 0.008), 0, 0.9, 1.51), put(box(0.9, 0.3, 0.04, 0xd6252e, 0), 0, 4.55, 1.52), put(box(0.3, 0.9, 0.04, 0xd6252e, 0), 0, 4.55, 1.53));
  g.add(put(SIGN({ lines: ['HOSPITAL'], bg: '#ffffff', color: '#d6252e', post: false, w: 2.2 }), 2.0, 4.4, 1.6)); return g; };
export const EXTRA = { props: P, scenes: { banheiro } };

// ======================= cortes (pelo índice da palavra) =======================
const F = (i) => Math.round(WORDS[i].s * 30);
const CI = { gancho: 0, toda: 9, botao: 11, pouco: 15, watts: 17, led: 23, mora: 29, interruptor: 37, hora0: 44, hora10: 48, febre: 51, banho: 58, parabens: 64,
  cerebro: 70, hipotalamo: 76, meta: 83, esfria: 88, tremer: 92, tremendo: 103, remedio: 110, funciona: 116, desce: 117, sobe: 127, hora30: 135, insolacao: 139,
  confuso: 149, ganha: 159, boa: 162, banheira: 166, rate: 172, vezes: 181, morar: 189, dorme: 196, reuniao: 199, derrete: 209, posto: 214, madrugada: 223,
  hora50: 230, celulas: 236, hospital: 245, ano: 255, jones: 261, sobreviveu: 269, recorde: 271, ritmo: 278, certificado: 289, relogio: 296, dia10: 300,
  ovo: 309, cafe: 318, final: 331, parabens2: 338 };
const CUT = {}; for (const k in CI) CUT[k] = CI[k] === 0 ? 0 : F(CI[k]) - 2;
const K = Object.keys(CUT), A = (k) => CUT[k], B = (k) => (K.indexOf(k) + 1 < K.length ? CUT[K[K.indexOf(k) + 1]] - 1 : TOTAL - 1);
const T = (k, i) => +((F(i) - CUT[k]) / 30).toFixed(2);          // segundos dentro do plano até a palavra i
const Y = '#ffd23c', RED = '#ff4a3a', ICE = '#bfeaff';
const ZE = { tie: true, hair: 'tuft' };
const ze = (pos, anim, p, extra = {}) => ({ type: 'bean', opts: { ...ZE, ...(extra.opts || {}) }, pos, anim, p: { sweat: true, ...p }, ...extra, opts: { ...ZE, ...(extra.opts || {}) } });
const JONES = { outfit: 'blue', hair: 'short', hairColor: '#231a20', skin: '#a8754e', beard: true };
const JUIZ = { outfit: 'black', tie: true, hair: 'short', hairColor: '#6a5a4a' };
const BAN = { type: 'banheiro' }, BANN = { type: 'banheiro', mood: 'night' };
const shot = (id, o) => ({ id, a: A(id), b: B(id), ...o });
const BP = { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true };
const HOOKCAM = { pos: [0.35, 1.42, 3.3], look: [0, 1.18, 0], fov: 42 };

// ======================= diagramas 2D =======================
const txt = (g, api, t, x, y, size, col = '#fff', align = 'center') => { g.font = `${size}px ${api.FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = '#141a48'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
const MARKS = [37, 38, 40, 42, 46.5, 62];
const tcol = (c) => (c < 38.5 ? '#ffa030' : c < 41.5 ? '#ff6a30' : '#ff2a2a');
// termômetro gigante: sobe de `from` a `to` entre at e at+dur (s); marcas fixas em escala por degraus
const pTermo = (from, to, at = 0.15, dur = 0.9) => (g, api) => { const { W, H, t } = api, k = api.ease.inOut(api.clamp((t - at) / dur)), c = api.lerp(from, to, k);
  const x = W * 0.5, top = H * 0.2, bot = H * 0.55, n = MARKS.length - 1;
  const yOf = (v) => { let i = 0; while (i < n - 1 && v > MARKS[i + 1]) i++; const f = api.clamp((v - MARKS[i]) / (MARKS[i + 1] - MARKS[i])); return bot - ((i + f) / n) * (bot - top) * (v < MARKS[0] ? 0 : 1); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = '#141a48'; g.strokeStyle = '#eaf7ff'; g.lineWidth = 12; g.beginPath(); g.roundRect(x - 55, top - 80, 110, bot - top + 140, 55); g.fill(); g.stroke(); g.beginPath(); g.arc(x, bot + 120, 100, 0, 7); g.fill(); g.stroke();
  const col = tcol(c), y = yOf(c); g.fillStyle = col; g.beginPath(); g.roundRect(x - 30, y, 60, bot + 120 - y, 20); g.fill(); g.beginPath(); g.arc(x, bot + 120, 78, 0, 7); g.fill();
  g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 9); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 26, bot + 96, 16, 0, 7); g.fill(); g.globalAlpha = 1;
  MARKS.forEach((m) => { const my = yOf(m), on = c >= m - 0.01; g.strokeStyle = on ? Y : '#eaf7ff'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 62, my); g.lineTo(x + 110, my); g.stroke(); txt(g, api, String(m).replace('.', ',') + '°', x + 130, my, 60, on ? Y : '#eaf7ff', 'left'); });
  for (let i = 0; i < 3; i++) { const kk = (t * 0.7 + i / 3) % 1; g.globalAlpha = Math.sin(Math.PI * kk) * (c > 39 ? 1 : 0.5); g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); for (let s = 0; s <= 1; s += 0.1) { const yy = y - 40 - kk * 160 - s * 120; g.lineTo(x - 180 + i * 18 + Math.sin(s * 9 + t * 4) * 16, yy); } g.stroke(); } g.globalAlpha = 1; };
// cérebro com o termostato (hipotálamo): ponteiro de `from` a `to` (0..1)
const pCerebro = (o = {}) => (g, api) => { const { W, H, t } = api, cx = W * 0.5, cy = H * 0.4, gr = api.ease.back ? api.clamp(t / 0.3) : 1;
  g.save(); g.translate(cx, cy); g.scale(0.6 + 0.4 * api.ease.out(gr), 0.6 + 0.4 * api.ease.out(gr));
  g.fillStyle = '#f29ab8'; g.strokeStyle = '#141a48'; g.lineWidth = 14; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 330 + Math.sin(a * 9) * 18; g.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.85); } g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#c86a8e'; g.lineWidth = 10; for (let i = 0; i < 6; i++) { g.beginPath(); for (let s = 0; s <= 1; s += 0.1) g.lineTo(-300 + s * 600, -170 + i * 60 + Math.sin(s * 12 + i) * 22); g.stroke(); } g.restore();
  const dx = cx, dy = cy + 120, R = 120, k = api.ease.inOut(api.clamp((t - (o.at ?? 0.3)) / (o.dur ?? 0.8))), v = api.lerp(o.from ?? 0.3, o.to ?? 0.3, k), an = (-210 + v * 240) * Math.PI / 180;
  g.fillStyle = '#fffaf0'; g.strokeStyle = '#141a48'; g.lineWidth = 12; g.beginPath(); g.arc(dx, dy, R, 0, 7); g.fill(); g.stroke();
  for (let i = 0; i <= 8; i++) { const a = (-210 + i * 30) * Math.PI / 180, hot = i >= 6; g.strokeStyle = hot ? RED : '#141a48'; g.lineWidth = 8; g.beginPath(); g.moveTo(dx + Math.cos(a) * R * 0.72, dy + Math.sin(a) * R * 0.72); g.lineTo(dx + Math.cos(a) * R * 0.9, dy + Math.sin(a) * R * 0.9); g.stroke(); }
  g.strokeStyle = RED; g.lineWidth = 14; g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + Math.cos(an) * R * 0.8, dy + Math.sin(an) * R * 0.8); g.stroke(); g.fillStyle = '#141a48'; g.beginPath(); g.arc(dx, dy, 18, 0, 7); g.fill();
  if (o.label) txt(g, api, o.label, dx, dy + R + 70, 64, Y);
  if (o.arrow) { const up = o.arrow === 'up', s = api.ease.out(api.clamp((t - (o.at ?? 0.3)) / 0.4)); g.globalAlpha = s; txt(g, api, up ? '▲' : '▼', dx + R + 110, dy, 120, up ? RED : ICE); g.globalAlpha = 1; } };
// células que estouram uma a uma a partir de `at`
const pCelulas = (at = 0.5) => (g, api) => { const { W, H, t } = api; for (let i = 0; i < 20; i++) { const cx = W * (0.17 + (i % 4) * 0.22) + ((i / 4 | 0) % 2) * 40, cy = H * (0.2 + (i / 4 | 0) * 0.1), tk = t - at - ((i * 7) % 20) * 0.045, k = api.clamp(tk / 0.2);
  const r = 70 * (1 - 0.35 * k); g.fillStyle = k > 0 ? '#8a8aa0' : '#ff9ab0'; g.strokeStyle = '#141a48'; g.lineWidth = 9; g.beginPath(); g.ellipse(cx, cy, r, r * 0.86, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = k > 0 ? '#5a5a70' : '#c8466a'; g.beginPath(); g.arc(cx + 10, cy - 6, r * 0.32, 0, 7); g.fill();
  if (k > 0 && k < 1) { g.strokeStyle = '#ffffff'; g.lineWidth = 6; for (let s = 0; s < 6; s++) { const a = s * 1.047; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 1.1); g.lineTo(cx + Math.cos(a) * r * (1.3 + k * 0.5), cy + Math.sin(a) * r * (1.3 + k * 0.5)); g.stroke(); } } } };
// ondas de calor saindo de um corpo
const pCalor = (g, api) => { const { W, H, t } = api; for (let i = 0; i < 5; i++) { const kk = (t * 0.6 + i / 5) % 1; g.globalAlpha = Math.sin(Math.PI * kk); g.strokeStyle = i % 2 ? '#ffa030' : '#ff5a30'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); for (let s = 0; s <= 1; s += 0.08) g.lineTo(W * (0.22 + i * 0.14) + Math.sin(s * 10 + t * 5 + i) * 22, H * (0.62 - kk * 0.18 - s * 0.16)); g.stroke(); } g.globalAlpha = 1; };
// relógio gigante acelerando
const pRelogio = (g, api) => { const { W, H, t } = api, cx = W * 0.5, cy = H * 0.42, R = 330, sp = 0.4 + t * t * 2.2;
  g.fillStyle = '#fffaf0'; g.strokeStyle = '#141a48'; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.lineWidth = 12; g.beginPath(); g.moveTo(cx + Math.sin(a) * R * 0.8, cy - Math.cos(a) * R * 0.8); g.lineTo(cx + Math.sin(a) * R * 0.92, cy - Math.cos(a) * R * 0.92); g.stroke(); }
  const am = t * sp * 6.283, ah = am / 12; g.lineCap = 'round'; g.lineWidth = 22; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ah) * R * 0.5, cy - Math.cos(ah) * R * 0.5); g.stroke();
  g.strokeStyle = RED; g.lineWidth = 14; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(am) * R * 0.78, cy - Math.cos(am) * R * 0.78); g.stroke();
  g.globalAlpha = 0.35; g.strokeStyle = RED; g.lineWidth = 40; g.beginPath(); g.arc(cx, cy, R * 0.6, am - Math.PI / 2 - 0.5, am - Math.PI / 2); g.stroke(); g.globalAlpha = 1; };

// ======================= HUD =======================
const num = (id, from, to, o = {}) => ({ a: A(id) + (o.d ?? 4), b: B(id), from, to, frames: o.frames ?? 26, curve: 'out', decimals: o.dec ?? 0, locale: 'pt-BR', suffix: o.suffix ?? ' °C', label: o.label, y: o.y ?? 0.1, size: o.size ?? 170, endColor: o.end });
export const HUD = { captions: true,
  caption: { size: 78, emph: /^(0,1|6|watts|LED\.?|37|38\.?|febre|atestado\.?|gelado\.?|molhado\.?|hipotálamo,?|termostato|tremer|tremendo\.?|remédio|Funciona!|trinta\.?|Quarenta|insolação\.?|ventilador\.?|gelo|0,2|vinte|banheira[.,]?|derrete\.?|madrugada\.?|cinquenta\.?|dois|morrer\.?|hospital|1980,?|46,5|sobreviveu\.?|Guinness\.?|noventa|cinco\.?|62|ovo|cozido|Parabéns[.,]?)$/i },
  titles: [
    { a: 3, b: B('gancho'), text: '+0,1 °C', sub: 'A CADA HORA?', y: 0.08, size: 120, subSize: 70 },
    { a: F(148) - 2, b: B('insolacao'), text: 'INSOLAÇÃO', sub: 'ACIMA DE 40 °C', y: 0.08, size: 110, subSize: 52 },
    { a: A('jones') + 4, b: B('sobreviveu'), text: 'WILLIE JONES', sub: 'ATLANTA, 1980', y: 0.08, size: 96, subSize: 52 },
    { a: F(78) - 1, b: B('hipotalamo'), text: 'HIPOTÁLAMO', sub: 'O TERMOSTATO DO CORPO', y: 0.08, size: 100, subSize: 44 },
  ],
  boxes: [
    { a: A('botao') + 6, b: B('botao'), anchor: { actor: 0, name: 'head' }, dy: -170, tail: true, k: 1.3, lines: [{ t: 'CADÊ O BOTÃO?', s: 46, c: Y }] },
    { a: F(23) - 1, b: B('led'), x: 0.5, y: 0.1, lines: [{ t: 'MENOS QUE', s: 40 }, { t: '1 LÂMPADA LED', s: 58, c: Y }] },
    { a: F(65) - 2, b: B('parabens'), x: 0.5, y: 0.12, lines: [{ t: 'QUENTE', s: 60, c: RED }, { t: '+ MOLHADO', s: 60, c: ICE }] },
    { a: F(85) - 2, b: B('meta'), x: 0.5, y: 0.1, lines: [{ t: 'A META', s: 44 }, { t: 'SUBIU', s: 70, c: RED }] },
    { a: F(106) - 2, b: B('tremendo'), x: 0.5, y: 0.1, lines: [{ t: 'QUENTE + MOLHADO', s: 46 }, { t: '+ TREMENDO', s: 62, c: ICE }] },
    { a: F(123) - 2, b: B('desce'), x: 0.5, y: 0.1, lines: [{ t: '+ ALGUMAS HORAS', s: 54, c: Y }] },
    { a: F(205) - 2, b: B('reuniao'), x: 0.5, y: 0.14, lines: [{ t: 'CÂMERA OFF', s: 56, c: Y }] },
    { a: F(239) - 2, b: B('celulas'), x: 0.5, y: 0.08, lines: [{ t: 'ACIMA DE 42 °C', s: 50, c: RED }, { t: 'DANO NAS CÉLULAS', s: 40 }] },
    { a: F(311) - 2, b: B('ovo'), x: 0.5, y: 0.1, lines: [{ t: 'CLARA DO OVO', s: 50 }, { t: 'COMEÇA A FIRMAR', s: 42, c: Y }] },
  ],
  counters: [{ a: A('banho'), b: B('derrete'), n: 4, last: '?', steps: [F(62) - 1, F(112) - 1, F(155) - 1, F(166) - 1], y: 0.04 }],
  numbers: [
    num('gancho', 37.0, 37.1, { d: F(4) - 2, dec: 1, y: 0.6, size: 130, frames: 20 }),
    num('watts', 0, 6, { d: F(19) - A('watts') - 2, suffix: ' W', label: 'A MAIS', size: 220, y: 0.14 }),
    num('hora0', 37, 37, { label: 'HORA 0', frames: 2 }),
    num('hora10', 37, 38, { d: F(50) - A('hora10') - 4, label: 'HORA 10', frames: 18 }),
    num('hora30', 38, 40, { d: F(137) - A('hora30') - 3, label: 'HORA 30', frames: 16, end: RED }),
    { a: F(177) - 2, b: B('rate'), from: 0, to: 0.2, frames: 24, curve: 'out', decimals: 1, locale: 'pt-BR', suffix: ' °C', label: 'POR MINUTO', y: 0.14, size: 200 },
    { a: F(182) - 2, b: B('vezes'), from: 1, to: 120, frames: 30, curve: 'out', suffix: '×', label: 'MAIS RÁPIDO', y: 0.14, size: 230, endColor: Y },
    num('hora50', 40, 42, { d: F(232) - A('hora50') - 2, label: 'HORA 50', frames: 16, end: RED }),
    num('ritmo', 42, 46.5, { d: F(285) - A('ritmo') - 4, dec: 1, label: 'HORA 95', frames: 20, end: RED }),
    num('jones', 37, 46.5, { d: F(267) - A('jones') - 8, dec: 1, frames: 30, end: RED, y: 0.2, size: 140 }),
    num('dia10', 46.5, 62, { d: F(307) - A('dia10') - 4, label: 'DIA 10', frames: 22, end: RED }),
    { a: A('relogio') + 4, b: B('relogio'), from: 4, to: 10, frames: 34, curve: 'in', prefix: 'DIA ', y: 0.1, size: 150 },
  ],
  stamps: [
    { a: F(57) - 2, b: B('febre'), text: 'ATESTADO', y: 0.2, size: 140, rot: -8, bg: '#1f8a4a' },
    { a: F(116) - 1, b: B('funciona'), text: 'FUNCIONA!', y: 0.18, size: 140, rot: -6, bg: '#1f8a4a' },
    { a: F(132) - 2, b: B('sobe'), text: 'SUBIU DE VOLTA', y: 0.12, size: 100, rot: 5 },
    { a: F(161) - 2, b: B('ganha'), text: 'VENTILADOR 1 × 0', y: 0.16, size: 96, rot: -5 },
    { a: F(218) - 1, b: B('posto'), text: 'FECHADO', y: 0.2, size: 150, rot: -9 },
    { a: F(229) - 4, b: B('madrugada'), text: '3:00', y: 0.12, size: 150, rot: 0, bg: '#1a1e3a' },
    { a: F(258) - 2, b: B('ano'), text: '1980', y: 0.26, size: 210, rot: -6, bg: '#1a1e3a' },
    { a: F(275) - 2, b: B('recorde'), text: 'RECORDE', y: 0.16, size: 150, rot: -7, bg: '#e0a020' },
    { a: F(291) - 2, b: B('certificado'), text: 'SEM CERTIFICADO', y: 0.14, size: 100, rot: 6 },
    { a: F(328) - 2, b: B('cafe'), text: 'CAFÉ DA MANHÃ', y: 0.16, size: 120, rot: -6, bg: '#e0a020' },
    { a: F(338) - 1, b: B('parabens2'), text: 'PARABÉNS', y: 0.15, size: 140, rot: -7, bg: '#d6252e' },
  ],
  cards: [{ a: A('boa'), b: B('boa'), lines: [{ t: 'TEM UMA', s: 70 }, { t: 'NOTÍCIA BOA', s: 100, rule: true, c: Y }] }],
};

// ======================= planos =======================
const SHOTS0 = [
  // 0–3,5 s: close no banheiro, suando, título-pergunta e "?"
  shot('gancho', { scene: BAN, bgBlur: 3, captionY: 0.76,
    actors: [ze([0, 0, 0], 'stand', { eyes: 'big', mouth: 'o', brow: -0.4, look: [0.2, 0.3], blush: true }, { seq: [{ at: T('gancho', 3), anim: 'spread', p: { eyes: 'shock', mouth: 'scream', brow: -0.6, blush: true } }, { at: T('gancho', 7), anim: 'think', p: { eyes: 'big', mouth: 'wobble', brow: -0.3, blush: true } }], deform: [{ at: T('gancho', 3), type: 'stretch' }] })],
    props: [{ type: 'chuveiro', pos: [0.9, 0, -0.6], opts: { off: true } }],
    vfx: [{ type: 'emote', at: T('gancho', 4), text: '?', anchor: { actor: 0, name: 'head', off: [0.45, -0.05] }, dur: 1.2 }, { type: 'smoke', at: 0.3, repeat: 0.7, anchor: { actor: 0, name: 'head' }, size: 0.5, color: '#ffffff' }],
    cam: { from: HOOKCAM, slowPush: true, punch: { at: T('gancho', 3), scale: 1.22, hold: 0.5, release: 9 } } }),
  shot('toda', { scene: BAN, bgBlur: 2, actors: [ze([-0.5, 0, 0], 'point', { eyes: 'dot', mouth: 'flat', turn: 0.6, look: [0.6, 0.3] }, { seq: [{ at: T('toda', 10), anim: 'facepalm', p: { eyes: 'lids', mouth: 'frown' } }] })],
    props: [{ type: 'relogio', pos: [0.8, 2.0, -2.2], opts: { speed: 1.2 } }],
    cam: { from: { pos: [0.6, 1.5, 4.4], look: [0.2, 1.4, -0.5], fov: 44 }, orbit: { deg: -14, around: [0, 1.2, 0] } } }),
  shot('botao', { scene: BAN, actors: [ze([0, 0, 0], 'shrug', { eyes: 'big', mouth: 'o', look: [0, -0.8] }, { seq: [{ at: 0.6, anim: 'hips', p: { eyes: 'squint', mouth: 'frown', look: [-0.5, -0.5] } }] })],
    vfx: [{ type: 'emote', at: 0.25, text: '?', anchor: { actor: 0, name: 'chest' }, dur: 0.9 }],
    cam: { from: { pos: [0, 1.3, 5.0], look: [0, 0.95, 0], fov: 44 }, to: { pos: [0.3, 1.3, 4.4], look: [0, 1.0, 0], fov: 44 } } }),
  shot('pouco', { scene: { type: 'cool' }, transition: 'flash', actors: [ze([0, 0, 0], 'hips', { eyes: 'lids', mouth: 'smirk', brow: 0.4 }, { enter: 'pop', seq: [{ at: 0.45, anim: 'shrug', p: { eyes: 'lids', mouth: 'smirk', brow: 0.5 } }] })],
    cam: { from: { pos: [0.2, 1.35, 3.4], look: [0, 1.15, 0], fov: 42 }, punch: { at: 0.45, scale: 1.15, hold: 0.2, release: 8 } } }),
  shot('watts', { scene: 'blueprint', transition: 'whip', paint: pCalor, actors: [ze([0, 0, 0], 'stand', { eyes: 'dot', mouth: 'flat', blush: true }, { shadow: false })], cam: BP }),
  shot('led', { scene: { type: 'warm' }, actors: [ze([-0.7, 0, 0], 'point', { eyes: 'big', mouth: 'smile', turn: 0.6 }, { seq: [{ at: T('led', 28), anim: 'pointUp', p: { eyes: 'happy', mouth: 'grin' } }] })],
    props: [{ type: 'lampada', pos: [0.75, 0.9, 0], opts: { s: 1.4 }, enter: 'drop', deform: [{ at: 0.3, type: 'land' }] }],
    vfx: [{ type: 'glint', at: T('led', 26), anchor: { prop: 0, name: 'glow' }, size: 1.3 }],
    cam: { from: { pos: [0, 1.4, 4.6], look: [0, 1.1, 0], fov: 44 }, slowPush: true } }),
  shot('mora', { scene: { type: 'warm' }, transition: 'zoomIn', bgBlur: 3, actors: [ze([0, 0, 0], 'stand', { eyes: 'big', mouth: 'o', look: [0, -0.7] }, { seq: [{ at: T('mora', 33), anim: 'spread', p: { eyes: 'shock', mouth: 'wobble', look: [0, -0.7] } }] })],
    props: [{ type: 'lampada', attach: { actor: 0, name: 'chest', depth: 0.12 }, opts: { s: 0.55 } }],
    vfx: [{ type: 'glint', at: 0.3, repeat: 1.0, anchor: { actor: 0, name: 'chest' }, size: 1.0 }],
    cam: { from: { pos: [0, 1.15, 3.2], look: [0, 0.95, 0], fov: 42 }, to: { pos: [0.3, 1.25, 2.7], look: [0, 1.05, 0], fov: 42 } } }),
  shot('interruptor', { scene: { type: 'warm' }, actors: [ze([-1.2, 0, 0], 'panic', { eyes: 'shock', mouth: 'scream', brow: -0.5 }, { move: [1.2, 0, 0], ease: 'inOut', seq: [{ at: T('interruptor', 43), anim: 'tired', p: { eyes: 'line', mouth: 'frown' } }] })],
    props: [{ type: 'lampada', attach: { actor: 0, name: 'chest', depth: 0.12 }, opts: { s: 0.5 } }],
    vfx: [{ type: 'emote', at: T('interruptor', 39), text: '???', anchor: { actor: 0, name: 'head' }, dur: 1.0 }, { type: 'dust', at: 0.1, repeat: 0.3, anchor: { actor: 0, name: 'feet' }, size: 0.6 }],
    cam: { from: { pos: [-0.6, 1.3, 5.2], look: [-0.6, 1.0, 0], fov: 44 }, to: { pos: [0.7, 1.3, 5.0], look: [0.7, 1.0, 0], fov: 44 }, ease: 'inOut' } }),
  shot('hora0', { scene: 'blueprint', transition: 'whip', captionY: 0.82, paint: pTermo(36.6, 37, 0.1, 0.4), cam: BP }),
  shot('hora10', { scene: 'blueprint', captionY: 0.82, paint: pTermo(37, 38, T('hora10', 50) - 0.15, 0.5), cam: { ...BP, static: false, from: BP.from, to: { pos: [0, 1.2, 4.8], look: [0, 1.0, 0], fov: 40 } } }),
  shot('febre', { scene: BAN, transition: 'flash', actors: [ze([0, 0.55, 0.2], 'sit', { eyes: 'squint', mouth: 'wobble', brow: -0.5, blush: true }, { seq: [{ at: T('febre', 57) - 0.1, anim: 'cheer', p: { eyes: 'happy', mouth: 'grin', blush: true } }] })],
    props: [{ type: 'cama', pos: [0, 0, -0.4], rotY: 90 }],
    vfx: [{ type: 'confetti', at: T('febre', 57), anchor: { actor: 0, name: 'head' }, size: 0.8 }],
    cam: { from: { pos: [0.4, 1.5, 4.4], look: [0, 1.2, 0], fov: 44 }, slowPush: true } }),
  shot('banho', { scene: BAN, transition: 'whip', actors: [ze([0, 0, 0], 'raise', { eyes: 'closed', mouth: 'smile', brow: 0.3 }, { seq: [{ at: T('banho', 63), anim: 'spread', p: { eyes: 'shock', mouth: 'scream', brow: -0.6 } }], deform: [{ at: T('banho', 63), type: 'stretch' }] })],
    props: [{ type: 'chuveiro', pos: [0, 0, -0.1] }],
    vfx: [{ type: 'splash', at: T('banho', 62), repeat: 0.3, anchor: { actor: 0, name: 'head', off: [0, 0.15] }, size: 0.6, frames: 14 }],
    cam: { from: { pos: [0, 1.6, 5.0], look: [0, 1.3, 0], fov: 46 }, to: { pos: [0.4, 1.5, 4.3], look: [0, 1.3, 0], fov: 46 }, impacts: [{ at: T('banho', 63), amp: 0.04 }] } }),
  shot('parabens', { scene: BAN, bgBlur: 3, captionY: 0.78, actors: [ze([0, 0, 0], 'stand', { eyes: 'lids', mouth: 'flat', brow: 0.2 }, { seq: [{ at: T('parabens', 67), anim: 'cross', p: { eyes: 'line', mouth: 'frown', brow: 0.5 } }] })],
    props: [{ type: 'chuveiro', pos: [0, 0, -0.1] }],
    vfx: [{ type: 'smoke', at: 0.1, repeat: 0.45, anchor: { actor: 0, name: 'head' }, size: 0.7, color: '#ffffff' }],
    cam: { from: { pos: [0.2, 1.35, 3.0], look: [0, 1.2, 0], fov: 40 }, punch: { at: T('parabens', 67), scale: 1.15 } } }),
  shot('cerebro', { scene: { type: 'cool' }, out: 'zoomIn', actors: [ze([0, 0, 0], 'think', { eyes: 'dot', mouth: 'flat', look: [0.3, 0.6] }, {})],
    vfx: [{ type: 'arrow', at: T('cerebro', 75) - 0.2, anchor: [0.9, 2.2, 0], to: [0.15, 1.5, 0], color: Y }],
    cam: { keys: [{ at: 0, pos: [0, 1.3, 4.6], look: [0, 1.1, 0], fov: 44, ease: 'linear' }, { at: 1.8, pos: [0, 1.45, 2.2], look: [0, 1.4, 0], fov: 40, ease: 'out' }] } }),
  shot('hipotalamo', { scene: 'blueprint', transition: 'zoomIn', captionY: 0.8, paint: pCerebro({ from: 0.3, to: 0.3, label: 'META' }), cam: BP }),
  shot('meta', { scene: 'blueprint', captionY: 0.8, paint: pCerebro({ from: 0.3, to: 0.85, at: T('meta', 85) - 0.1, dur: 0.6, label: 'META', arrow: 'up' }), cam: { ...BP, shake: 0.006 } }),
  shot('esfria', { scene: BAN, transition: 'whip', actors: [ze([0, 0, 0], 'stand', { eyes: 'closed', mouth: 'smile' }, { seq: [{ at: T('esfria', 91), anim: 'stand', p: { eyes: 'happy', mouth: 'smile', blush: false } }] })],
    props: [{ type: 'chuveiro', pos: [0, 0, -0.1] }],
    vfx: [{ type: 'splash', at: 0.1, repeat: 0.35, anchor: { actor: 0, name: 'head', off: [0, 0.15] }, size: 0.5, frames: 14 }],
    cam: { from: { pos: [-0.6, 1.4, 4.2], look: [0, 1.2, 0], fov: 44 }, orbit: { deg: 18, around: [0, 1.2, 0] } } }),
  shot('tremer', { scene: BAN, bgBlur: 3, actors: [ze([0, 0, 0], 'stand', { eyes: 'big', mouth: 'o' }, { seq: [{ at: T('tremer', 100) - 0.1, anim: 'shiver', p: { eyes: 'squint', mouth: 'wobble', brow: -0.6, blush: true } }], deform: [{ at: T('tremer', 100), type: 'jelly' }] })],
    props: [{ type: 'chuveiro', pos: [0, 0, -0.1] }],
    vfx: [{ type: 'shock', at: T('tremer', 100), anchor: { actor: 0, name: 'face' }, color: ICE }],
    cam: { from: { pos: [0.3, 1.35, 3.1], look: [0, 1.2, 0], fov: 40 }, slowPush: true, shake: 0.004, punch: { at: T('tremer', 100), scale: 1.2, hold: 0.4, release: 8 } } }),
  shot('tremendo', { scene: BAN, actors: [ze([0, 0, 0], 'shiver', { eyes: 'line', mouth: 'wobble', brow: 0.4, blush: true }, {})],
    props: [{ type: 'chuveiro', pos: [0, 0, -0.1] }],
    vfx: [{ type: 'smoke', at: 0.1, repeat: 0.5, anchor: { actor: 0, name: 'head' }, size: 0.6, color: '#ffffff' }, { type: 'splash', at: 0.2, repeat: 0.4, anchor: { actor: 0, name: 'head' }, size: 0.4, frames: 12 }],
    cam: { from: { pos: [0, 1.5, 5.4], look: [0, 1.1, 0], fov: 44 }, to: { pos: [0, 1.4, 4.6], look: [0, 1.1, 0], fov: 44 } } }),
  shot('remedio', { scene: { type: 'warm' }, transition: 'whip', actors: [ze([0, 0, 0], 'hold', { eyes: 'squint', mouth: 'smirk', brow: 0.6, hold: { L: 'cup' } }, { seq: [{ at: T('remedio', 113), anim: 'raise', p: { eyes: 'closed', mouth: 'open', hold: { L: 'cup' } } }] })],
    props: [{ type: 'remedio', attach: { actor: 0, name: 'handR', depth: 0.12 } }],
    cam: { from: { pos: [0.4, 1.35, 3.6], look: [0, 1.15, 0], fov: 42 }, slowPush: true } }),
  shot('funciona', { scene: { type: 'warm' }, actors: [ze([0, 0, 0], 'cheer', { eyes: 'happy', mouth: 'grin', sweat: false }, { deform: [{ at: 0.05, type: 'bounce' }] })],
    vfx: [{ type: 'confetti', at: 0.05, anchor: { actor: 0, name: 'head' } }, { type: 'stars', at: 0.1, anchor: { actor: 0, name: 'head' } }],
    cam: { from: { pos: [0, 1.4, 4.4], look: [0, 1.15, 0], fov: 44 }, punch: { at: 0.05, scale: 1.2, hold: 0.3, release: 8 } } }),
  shot('desce', { scene: 'blueprint', transition: 'whip', captionY: 0.8, paint: pCerebro({ from: 0.85, to: 0.55, at: T('desce', 119), dur: 0.6, label: 'META', arrow: 'down' }), cam: BP }),
  shot('sobe', { scene: 'blueprint', captionY: 0.8, paint: pCerebro({ from: 0.55, to: 0.95, at: T('sobe', 132) - 0.1, dur: 0.5, label: 'META', arrow: 'up' }), cam: { ...BP, impacts: [{ at: T('sobe', 132) + 0.3, amp: 0.03 }] } }),
  shot('hora30', { scene: 'blueprint', transition: 'flash', captionY: 0.82, paint: pTermo(38, 40, T('hora30', 137) - 0.1, 0.5), cam: { ...BP, shake: 0.006 } }),
  shot('insolacao', { scene: 'sunset', actors: [ze([0, 0, 0], 'tired', { eyes: 'dizzy', mouth: 'wobble', brow: -0.4, blush: true }, { seq: [{ at: T('insolacao', 147), anim: 'tired', p: { eyes: 'x', mouth: 'open', blush: true } }] })],
    vfx: [{ type: 'stars', at: T('insolacao', 148), anchor: { actor: 0, name: 'head', off: [0, 0.15] } }],
    cam: { from: { pos: [-0.5, 1.0, 4.8], look: [0, 1.0, 0], fov: 44 }, to: { pos: [0.5, 1.2, 4.2], look: [0, 1.1, 0], fov: 44 }, roll: -4 } }),
  shot('confuso', { scene: 'cabin', transition: 'whip', actors: [ze([-0.9, 0, 0.6], 'point', { eyes: 'dizzy', mouth: 'talk', brow: 0.8, anger: true, turn: 0.7 }, { talk: true, seq: [{ at: T('confuso', 155), anim: 'raise', p: { eyes: 'squint', mouth: 'scream', anger: true, brow: 0.9, turn: 0.7 } }] })],
    props: [{ type: 'ventilador', pos: [0.9, 0, -0.2], scale: 0.6, opts: { spin: 6, off: true } }],
    vfx: [{ type: 'emote', at: T('confuso', 155), text: '!', color: RED, anchor: { actor: 0, name: 'head' }, dur: 0.8 }],
    cam: { from: { pos: [0.1, 1.4, 6.0], look: [0.1, 1.1, 0], fov: 44 }, slowPush: true } }),
  shot('ganha', { scene: 'cabin', actors: [ze([-0.9, 0, 0.6], 'raise', { eyes: 'squint', mouth: 'scream', anger: true }, { path: [{ at: 0.25, pos: [-0.9, 0, 0.6] }, { at: 0.7, pos: [-2.6, 0, 0.6], arc: 0.5, land: true }], seq: [{ at: 0.25, anim: 'fall', p: { eyes: 'shock', mouth: 'scream' } }, { at: 0.75, anim: 'splat', p: { eyes: 'x', mouth: 'flat' } }], deform: [{ at: 0.25, type: 'hit' }] })],
    props: [{ type: 'ventilador', pos: [0.9, 0, -0.2], scale: 0.6, opts: { spin: 14, off: true } }],
    speed: { dir: 'left', alpha: 0.35 },
    vfx: [{ type: 'impact', at: 0.25, anchor: { actor: 0, name: 'chest' } }, { type: 'dust', at: 0.75, anchor: [-2.6, 0, 0.6], size: 1.0 }],
    hitstop: [{ at: 0.25, frames: 3 }],
    cam: { from: { pos: [-0.7, 1.3, 6.6], look: [-0.7, 1.0, 0], fov: 46 }, impacts: [{ at: 0.25, amp: 0.06 }, { at: 0.75, amp: 0.05 }] } }),
  shot('boa', { scene: 'card', transition: 'whip', cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true } }),
  shot('banheira', { scene: BAN, transition: 'flash', actors: [ze([0, 0.1, 0], 'sit', { eyes: 'happy', mouth: 'smile', sweat: false }, { waterline: 0.66, seq: [{ at: T('banheira', 169), anim: 'cheer', p: { eyes: 'happy', mouth: 'grin', sweat: false } }] })],
    props: [{ type: 'banheira', pos: [0, 0, 0.1], opts: { ice: 14 }, front: true }],
    vfx: [{ type: 'sparks', at: T('banheira', 169), anchor: { prop: 0, name: 'water' }, size: 1.0 }, { type: 'ripple', at: 0.1, anchor: [0, 0.66, 0.2], size: 0.9 }],
    cam: { from: { pos: [0, 2.0, 4.6], look: [0, 0.8, 0], fov: 44 }, to: { pos: [0.4, 1.7, 3.8], look: [0, 0.85, 0], fov: 44 } } }),
  shot('rate', { scene: 'blueprint', transition: 'whip', captionY: 0.82, paint: pTermo(40, 37, T('rate', 177), 1.0), cam: BP }),
  shot('vezes', { scene: 'blueprint', transition: 'flash', captionY: 0.8, actors: [ze([0, 0, 0], 'cheer', { eyes: 'happy', mouth: 'grin', sweat: false }, { shadow: false, enter: 'pop' })],
    vfx: [{ type: 'confetti', at: 0.5, anchor: { actor: 0, name: 'head' } }], cam: { ...BP, punch: { at: 0.6, scale: 1.12, hold: 0.3, release: 8 } } }),
  shot('morar', { scene: BAN, transition: 'whip', actors: [ze([0, 0.1, 0], 'sit', { eyes: 'closed', mouth: 'smile', sweat: false, hold: { R: 'cup' } }, { waterline: 0.66 })],
    props: [{ type: 'banheira', pos: [0, 0, 0.1], opts: { ice: 10 }, front: true }],
    vfx: [{ type: 'ripple', at: 0.2, repeat: 0.8, anchor: [0, 0.66, 0.2], size: 0.8 }],
    cam: { from: { pos: [-1.8, 1.6, 4.0], look: [0, 0.8, 0], fov: 44 }, orbit: { deg: 22, around: [0, 0.8, 0] } } }),
  shot('dorme', { scene: BANN, transition: 'dissolve', match: true, actors: [ze([0, 0.1, 0], 'sit', { eyes: 'closed', mouth: 'flat', sweat: false, tilt: 10 }, { waterline: 0.66 })],
    props: [{ type: 'banheira', pos: [0, 0, 0.1], opts: { ice: 8 }, front: true }],
    vfx: [{ type: 'emote', at: 0.3, text: 'Z', color: '#ffffff', anchor: { actor: 0, name: 'head' }, dur: 0.6 }],
    cam: { from: { pos: [0, 1.7, 3.6], look: [0, 0.9, 0], fov: 44 }, slowPush: true } }),
  shot('reuniao', { scene: BAN, transition: 'dissolve', match: true, actors: [ze([0, 0.1, 0], 'sit', { eyes: 'dot', mouth: 'talk', sweat: false, look: [0.6, -0.2] }, { waterline: 0.66, talk: true, seq: [{ at: T('reuniao', 207), anim: 'sit', p: { eyes: 'lids', mouth: 'smirk', look: [0, 0] } }] })],
    props: [{ type: 'banheira', pos: [0, 0, 0.1], opts: { ice: 8 }, front: true }, { type: 'notebook', pos: [0.65, 0.68, 0.45], rotY: -25 }],
    vfx: [{ type: 'emote', at: T('reuniao', 207), text: '...', color: '#ffffff', anchor: { actor: 0, name: 'head' }, dur: 0.8 }],
    cam: { from: { pos: [0.8, 1.4, 3.0], look: [0.2, 0.95, 0], fov: 42 }, slowPush: true } }),
  shot('derrete', { scene: BAN, transition: 'whip', actors: [ze([0, 0.1, 0], 'sit', { eyes: 'big', mouth: 'o', look: [0, -0.8], blush: true }, { waterline: 0.66, seq: [{ at: T('derrete', 213), anim: 'sit', p: { eyes: 'shock', mouth: 'wobble', brow: -0.5, look: [0, -0.8], blush: true } }] })],
    props: [{ type: 'banheira', pos: [0, 0, 0.1], opts: { ice: 10, melt: 1.3 }, front: true }],
    vfx: [{ type: 'smoke', at: 0.2, repeat: 0.4, anchor: { prop: 0, name: 'water' }, size: 0.6, color: '#ffffff' }],
    cam: { from: { pos: [0, 2.6, 2.6], look: [0, 0.6, 0], fov: 44 }, to: { pos: [0, 2.3, 2.2], look: [0, 0.6, 0], fov: 44 } } }),
  shot('posto', { scene: { type: 'city', time: 'night' }, transition: 'whip', actors: [ze([-1.6, 0, 2], 'run', { eyes: 'shock', mouth: 'scream', brow: -0.4 }, { move: [0.2, 0, 2], ease: 'out', seq: [{ at: T('posto', 218), anim: 'tired', p: { eyes: 'line', mouth: 'frown' } }] })],
    props: [{ type: 'posto', pos: [0.6, 0, -1.5] }],
    cam: { from: { pos: [-0.4, 1.8, 8.2], look: [0, 1.6, 0], fov: 46 }, to: { pos: [0.2, 1.6, 7.0], look: [0.1, 1.5, 0], fov: 46 }, impacts: [{ at: T('posto', 218), amp: 0.03 }] } }),
  shot('madrugada', { scene: 'blueprint', transition: 'whip', captionY: 0.8, paint: pCerebro({ from: 0.6, to: 1.0, at: T('madrugada', 227), dur: 0.9, label: 'TURNO DA NOITE', arrow: 'up' }), cam: BP }),
  shot('hora50', { scene: 'blueprint', transition: 'flash', captionY: 0.82, paint: pTermo(40, 42, T('hora50', 232) - 0.1, 0.5), cam: { ...BP, shake: 0.012, impacts: [{ at: T('hora50', 234), amp: 0.05 }] } }),
  shot('celulas', { scene: 'blueprint', captionY: 0.82, paint: pCelulas(T('celulas', 241)), cam: { ...BP, shake: 0.006 } }),
  shot('hospital', { scene: 'city', transition: 'land', actors: [ze([-2.4, 0, 3], 'walk', { eyes: 'line', mouth: 'wobble', brow: -0.3, blush: true }, { move: [0.2, 0, 3], ease: 'linear' })],
    props: [{ type: 'hospital', pos: [1.5, 0, -3] }, { type: 'sacoGelo', attach: { actor: 0, name: 'chest', depth: 0.12 } }, { type: 'sacoGelo', attach: { actor: 0, name: 'handR', depth: 0.14 } }, { type: 'sacoGelo', attach: { actor: 0, name: 'handL', depth: 0.14 } }],
    vfx: [{ type: 'smoke', at: 0.2, repeat: 0.6, anchor: { actor: 0, name: 'head' }, size: 0.5, color: '#ffffff' }],
    cam: { from: { pos: [-1.5, 1.5, 9.0], look: [-1.0, 1.4, 0], fov: 46 }, to: { pos: [0.4, 1.5, 8.4], look: [0.4, 1.5, 0], fov: 46 } } }),
  shot('ano', { scene: { type: 'cool' }, transition: 'whip', actors: [{ type: 'bean', opts: JUIZ, pos: [0, 0, 0], anim: 'hold', p: { eyes: 'dot', mouth: 'smirk', brow: 0.3, hold: { R: 'paper' } }, enter: 'drop' }],
    vfx: [{ type: 'dust', at: 0.3, anchor: { actor: 0, name: 'feet' } }], cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.15, 0], fov: 44 }, impacts: [{ at: 0.3, amp: 0.05 }] } }),
  shot('jones', { scene: 'city', actors: [{ type: 'bean', opts: JONES, pos: [0, 0, 0], anim: 'tired', p: { eyes: 'dizzy', mouth: 'wobble', sweat: true, blush: true }, seq: [{ at: T('jones', 267), anim: 'tired', p: { eyes: 'x', mouth: 'open', sweat: true, blush: true } }] }],
    props: [{ type: 'hospital', pos: [0.5, 0, -4] }],
    vfx: [{ type: 'smoke', at: 0.3, repeat: 0.5, anchor: { actor: 0, name: 'head' }, size: 0.6, color: '#ffffff' }],
    cam: { from: { pos: [0.3, 1.4, 4.4], look: [0, 1.3, 0], fov: 44 }, slowPush: true } }),
  shot('sobreviveu', { scene: 'city', transition: 'flash', actors: [{ type: 'bean', opts: JONES, pos: [0, 0, 0], anim: 'cheer', p: { eyes: 'happy', mouth: 'grin' }, deform: [{ at: 0.05, type: 'bounce' }] }],
    props: [{ type: 'hospital', pos: [0.5, 0, -4] }],
    vfx: [{ type: 'confetti', at: 0.1, anchor: { actor: 0, name: 'head' } }], cam: { from: { pos: [0, 1.3, 3.8], look: [0, 1.2, 0], fov: 44 }, punch: { at: 0.1, scale: 1.15, hold: 0.3, release: 8 } } }),
  shot('recorde', { scene: { type: 'warm' }, actors: [{ type: 'bean', opts: JONES, pos: [-0.7, 0, 0], anim: 'hips', p: { eyes: 'lids', mouth: 'smirk', brow: 0.4 } }],
    props: [{ type: 'medalha', pos: [0.6, 1.2, 0.2], enter: 'drop', spin: 1.2 }],
    vfx: [{ type: 'glint', at: T('recorde', 275), anchor: { prop: 0 }, size: 1.4 }, { type: 'sparks', at: T('recorde', 277), anchor: { prop: 0 }, size: 1.0 }],
    cam: { from: { pos: [0, 1.3, 4.2], look: [0, 1.15, 0], fov: 44 }, orbit: { deg: 16, around: [0, 1.1, 0] } } }),
  shot('ritmo', { scene: 'blueprint', transition: 'whip', captionY: 0.82, paint: pTermo(42, 46.5, T('ritmo', 285) - 0.1, 0.6), cam: BP }),
  shot('certificado', { scene: BAN, actors: [ze([-0.4, 0.1, 0], 'sit', { eyes: 'dot', mouth: 'flat', blush: true }, { waterline: 0.66, seq: [{ at: T('certificado', 292), anim: 'sit', p: { eyes: 'line', mouth: 'frown', blush: true } }] }),
      { type: 'bean', opts: JUIZ, pos: [1.5, 0, 0.6], anim: 'hold', p: { eyes: 'dot', mouth: 'o', hold: { R: 'paper' }, turn: -0.6 }, enter: 'right', seq: [{ at: T('certificado', 291), anim: 'shrug', p: { eyes: 'lids', mouth: 'frown', turn: -0.6 } }], exit: 'right', exitAt: T('certificado', 295) }],
    props: [{ type: 'banheira', pos: [-0.4, 0, 0.1], opts: { ice: 4 }, front: true }],
    cam: { from: { pos: [0.4, 1.6, 4.4], look: [0.3, 1.0, 0], fov: 44 }, slowPush: true } }),
  shot('relogio', { scene: 'blueprint', transition: 'whip', paint: pRelogio, cam: { ...BP, shake: 0.006 } }),
  shot('dia10', { scene: 'blueprint', captionY: 0.82, paint: pTermo(46.5, 62, T('dia10', 307) - 0.1, 0.7), cam: { ...BP, impacts: [{ at: T('dia10', 308), amp: 0.04 }] } }),
  shot('ovo', { scene: { type: 'warm' }, transition: 'flash', bgBlur: 3, actors: [ze([0, 0, 0], 'stand', { eyes: 'big', mouth: 'o', look: [0, 0.8], blush: true }, { seq: [{ at: T('ovo', 317), anim: 'stand', p: { eyes: 'shock', mouth: 'wobble', look: [0, 0.8], blush: true } }] })],
    props: [{ type: 'ovo', attach: { actor: 0, name: 'head', off: [0.04, 0.06], depth: 0.12 }, enter: 'drop', enterAt: T('ovo', 314) - 0.2 }],
    vfx: [{ type: 'smoke', at: T('ovo', 314), repeat: 0.35, anchor: { actor: 0, name: 'head', off: [0, 0.2] }, size: 0.5, color: '#ffffff' }],
    cam: { from: { pos: [0, 1.45, 2.9], look: [0, 1.3, 0], fov: 40 }, slowPush: true } }),
  shot('cafe', { scene: { type: 'warm' }, actors: [ze([0, 0.13, 0], 'sit', { eyes: 'line', mouth: 'flat', blush: true }, { seq: [{ at: T('cafe', 328), anim: 'shrug', p: { eyes: 'lids', mouth: 'frown', blush: true } }] })],
    props: [{ type: 'pratao', pos: [0, 0, 0] }, { type: 'ovo', attach: { actor: 0, name: 'head', off: [0.04, 0.06], depth: 0.12 } }, { type: 'garfo', pos: [-1.6, 0.9, 0.2], rotZ: -15, enter: 'left' }],
    cam: { from: { pos: [0, 2.6, 4.2], look: [0, 0.8, 0], fov: 44 }, to: { pos: [0, 2.2, 3.7], look: [0, 0.8, 0], fov: 44 } } }),
  shot('final', { scene: BAN, transition: 'whip', actors: [ze([0, 0, 0], 'raise', { eyes: 'lids', mouth: 'flat', blush: true }, { seq: [{ at: T('final', 337), anim: 'stand', p: { eyes: 'line', mouth: 'frown', blush: true } }] })],
    props: [{ type: 'chuveiro', pos: [0, 0, -0.1] }, { type: 'ovo', attach: { actor: 0, name: 'head', off: [0.04, 0.06], depth: 0.12 } }],
    vfx: [{ type: 'splash', at: T('final', 336), repeat: 0.3, anchor: { actor: 0, name: 'head', off: [0, 0.15] }, size: 0.6, frames: 14 }, { type: 'smoke', at: T('final', 337), repeat: 0.4, anchor: { actor: 0, name: 'head' }, size: 0.6, color: '#ffffff' }],
    cam: { from: { pos: [0, 1.6, 5.0], look: [0, 1.3, 0], fov: 46 }, to: { pos: [0.3, 1.5, 4.2], look: [0, 1.25, 0], fov: 46 } } }),
  // fecho: mesma câmera do gancho (loop)
  shot('parabens2', { scene: BAN, bgBlur: 3, captionY: 0.76, actors: [ze([0, 0, 0], 'stand', { eyes: 'dot', mouth: 'flat', blush: true }, { seq: [{ at: T('parabens2', 343), anim: 'cross', p: { eyes: 'line', mouth: 'frown', brow: 0.5, blush: true } }] })],
    props: [{ type: 'chuveiro', pos: [0, 0, -0.1] }, { type: 'ovo', attach: { actor: 0, name: 'head', off: [0.04, 0.06], depth: 0.12 } }],
    vfx: [{ type: 'smoke', at: 0.1, repeat: 0.45, anchor: { actor: 0, name: 'head' }, size: 0.7, color: '#ffffff' }],
    cam: { from: { pos: [0.5, 1.5, 3.9], look: [0, 1.2, 0], fov: 42 }, to: HOOKCAM, ease: 'out', punch: { at: T('parabens2', 344), scale: 1.12, hold: 0.4, release: 10 } } }),
];
// toda entrada whip/zoomIn ganha a saída correspondente no plano anterior
SHOTS0.forEach((s, i) => { if (i && (s.transition === 'whip' || s.transition === 'zoomIn') && !SHOTS0[i - 1].out) SHOTS0[i - 1].out = s.transition; });
export const SHOTS = SHOTS0;
