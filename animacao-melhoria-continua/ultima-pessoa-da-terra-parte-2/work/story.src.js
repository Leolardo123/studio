// ultima-pessoa-da-terra-parte-2 — alguém bate na porta → população dobra → 2 não bastam → missão: achar gente → sem celular →
// rádio amador no telhado com painel solar → satélites caindo / GPS errando → ionosfera à noite → alguém responde numa língua desconhecida.
// Motor animacao-melhoria-continua, KIT 2. Modelos e cenários próprios em web/models_ep.js (casa, porta, rádio, painel, Terra com ionosfera…).
// Gerado por work/build_story.py (WORDS e TOTAL vêm de work/words.json). Edite work/story.src.js, não web/story.js.
if (typeof document !== 'undefined') await import('./models_ep.js');
export const FPS = 30;
export const TOTAL = /*TOTAL*/0;
export const KIT = 2;
export const STYLE = { sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12, crt: true };
export const WORDS = /*WORDS*/[];

// ---------- ajudantes ----------
const sec = (a, f) => (f - a) / FPS;
const ramp = (a, f0, f1, t, e = (x) => x) => e(Math.max(0, Math.min(1, ((a + t * FPS) - f0) / Math.max(1, f1 - f0))));
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const ME_O = { outfit: 'tshirt', shirt: 0xf2c230, pants: 0x2c4a8c, hair: 'short', hairColor: 0x3a2418, beard: true, scale: 0.85 };
const ELA_O = { outfit: 'jacket', shirt: 0x3ab060, pants: 0x3a3a44, shoes: 0x6a4a2a, hair: 'pony', hairColor: 0x8a3a1a, skin: 0xc8865a, scale: 0.85 };
const ME = (pos, x = {}) => ({ type: 'pessoa', label: 'você', pos, anim: 'stand', ...x, opts: { ...ME_O, ...(x.opts || {}) }, p: { face: 'neutral', ...(x.p || {}) } });
const ELA = (pos, x = {}) => ({ type: 'pessoa', label: 'ela', pos, anim: 'stand', ...x, opts: { ...ELA_O, ...(x.opts || {}) }, p: { face: 'neutral', ...(x.p || {}) } });
const ARMADA = { holdR: 'lata', holdL: 'pe' };
const DOOR_X = 1.6, ZB = -3.5;                      // sala: porta na parede do fundo
const SALA = { type: 'sala', doorX: DOOR_X };
const PORTA = (x = {}) => ({ type: 'porta', pos: [DOOR_X, 0, ZB], ...x });
const POMBOS = [-2.75, -2.2, -1.65].map((x, i) => ({ type: 'pombo', pos: [x, 1.1, ZB + 0.18], rotY: [20, -10, 35][i], opts: { seed: i + 1 } }));
const CASA = (x = {}) => ({ type: 'casa', pos: [0, 0, -3], ...x });
const PORTA_EXT = (x = {}) => ({ type: 'porta', pos: [0, 0, 0.02], ...x });
const DIA = { type: 'bairro' }, NOITE = { type: 'bairro', night: true };
const ROOF = 3.42;                                   // altura da laje da casa
const RED = '#e83a3a', GRN = '#2ab060', BLU = '#2a6ae0', AMB = '#f2b020';

// ---------- HUD (legenda superior = dado da cena; legenda inferior = narração) ----------
export const HUD = {
  captions: true,
  labels: [
    { a: 54, b: 89, lines: ['TOC TOC TOC'], x: 0.66, y: 0.3, rot: -8, size: 72 },
    { a: 452, b: 529, lines: ['PROBLEMA Nº 1'], x: 0.5, y: 0.15 },
    { a: 943, b: 1018, lines: ['NOVA MISSÃO:', 'ACHAR GENTE'], x: 0.5, y: 0.16 },
    { a: 1414, b: 1454, lines: ['RÁDIO', 'AMADOR'], x: 0.5, y: 0.16, size: 80 },
    { a: 1706, b: 1740, lines: ['SATÉLITES'], x: 0.5, y: 0.16, size: 80 },
    { a: 1952, b: 2007, lines: ['GPS'], x: 0.5, y: 0.15, size: 90 },
    { a: 2561, b: 2602, lines: ['IONOSFERA'], x: 0.5, y: 0.15, size: 84 },
    { a: 2677, b: 2761, lines: ['SINAL', 'DETECTADO'], x: 0.5, y: 0.14 },
    { a: 2877, b: 2904, lines: ['PARTE 3?'], x: 0.5, y: 0.3, size: 90 },
    { a: 2906, b: 3013, lines: ['GOSTOU?', 'NOS SIGA'], x: 0.5, y: 0.15, size: 80 },
  ],
  pills: [
    { a: 2, b: 52, text: 'PARTE 2', dot: AMB, border: AMB, x: 0.5, y: 0.1 },
    { a: 16, b: 52, text: 'ANOS SOZINHO', dot: BLU, border: BLU, x: 0.5, y: 0.16 },
    { a: 114, b: 133, text: 'UMA MULHER?!', dot: RED, border: RED, x: 0.5, y: 0.14 },
    { a: 146, b: 222, text: 'LATA DE FEIJÃO', dot: AMB, border: AMB, x: 0.3, y: 0.08 },
    { a: 190, b: 222, text: 'PÉ DE CABRA', dot: RED, border: RED, x: 0.7, y: 0.14 },
    { a: 262, b: 295, text: 'SOBREVIVENTES: 2', dot: GRN, border: GRN, x: 0.5, y: 0.14 },
    { a: 358, b: 369, text: '+100%', dot: GRN, border: GRN, x: 0.5, y: 0.3 },
    { a: 486, b: 529, text: '2 NÃO BASTAM', dot: RED, border: RED, x: 0.5, y: 0.22 },
    { a: 593, b: 705, text: 'PARENTES DOS PARENTES', dot: AMB, border: AMB, x: 0.5, y: 0.1 },
    { a: 630, b: 705, text: 'DOENÇAS GENÉTICAS ↑', dot: RED, border: RED, x: 0.5, y: 0.16 },
    { a: 708, b: 870, text: 'NAVE DE GERAÇÃO', dot: BLU, border: BLU, x: 0.5, y: 0.1 },
    { a: 891, b: 941, text: 'MARIN & BELUFFI, 2018: 98', dot: GRN, border: GRN, x: 0.5, y: 0.2 },
    { a: 919, b: 941, text: 'SMITH, 2014: 44.000', dot: AMB, border: AMB, x: 0.5, y: 0.26 },
    { a: 1030, b: 1134, text: 'SEM SERVIÇO', dot: RED, border: RED, x: 0.5, y: 0.12 },
    { a: 1072, b: 1134, text: 'INTERNET: OFF', dot: RED, border: RED, x: 0.5, y: 0.62 },
    { a: 1143, b: 1203, text: 'POR SORTE: SEM COBRANÇA', dot: GRN, border: GRN, x: 0.5, y: 0.12 },
    { a: 1211, b: 1256, text: 'POR AZAR: SEM NINGUÉM', dot: RED, border: RED, x: 0.5, y: 0.12 },
    { a: 1318, b: 1413, text: 'ANTENA', dot: AMB, border: AMB, x: 0.27, y: 0.12 },
    { a: 1375, b: 1413, text: 'RÁDIO', dot: BLU, border: BLU, x: 0.73, y: 0.12 },
    { a: 1389, b: 1413, text: 'PAINEL SOLAR', dot: GRN, border: GRN, x: 0.5, y: 0.18 },
    { a: 1506, b: 1558, text: '−0,5% POR ANO', dot: GRN, border: GRN, x: 0.5, y: 0.25 },
    { a: 1561, b: 1621, text: 'GELADEIRA: PODRE', dot: RED, border: RED, x: 0.5, y: 0.12 },
    { a: 1651, b: 1705, text: 'PONTINHOS SE MEXENDO', dot: AMB, border: AMB, x: 0.5, y: 0.14 },
    { a: 1808, b: 1914, text: 'SEM CORREÇÃO DE ÓRBITA', dot: RED, border: RED, x: 0.5, y: 0.1 },
    { a: 1859, b: 1914, text: 'STARLINK: ~5 ANOS', dot: AMB, border: AMB, x: 0.5, y: 0.16 },
    { a: 1972, b: 2007, text: '~20.000 KM DE ALTURA', dot: BLU, border: BLU, x: 0.5, y: 0.22 },
    { a: 2029, b: 2127, text: 'ESTAÇÃO DE CONTROLE: OFF', dot: RED, border: RED, x: 0.5, y: 0.1 },
    { a: 2091, b: 2127, text: 'ERRO ↑ A CADA DIA', dot: RED, border: RED, x: 0.5, y: 0.16 },
    { a: 2151, b: 2199, text: 'VOCÊ: NO MEIO DO MAR', dot: BLU, border: BLU, x: 0.5, y: 0.12 },
    { a: 2265, b: 2296, text: 'SEM RESPOSTA', dot: RED, border: RED, x: 0.5, y: 0.2 },
    { a: 2309, b: 2362, text: 'ONDAS CURTAS · 7 MHz', dot: AMB, border: AMB, x: 0.5, y: 0.12 },
    { a: 2407, b: 2558, text: 'CAMADA CARREGADA', dot: BLU, border: BLU, x: 0.5, y: 0.1 },
    { a: 2510, b: 2558, text: 'OUTRO CONTINENTE', dot: GRN, border: GRN, x: 0.5, y: 0.16 },
    { a: 2626, b: 2675, text: 'MADRUGADA · 03:12', dot: BLU, border: BLU, x: 0.5, y: 0.07 },
    { a: 2651, b: 2675, text: 'SILÊNCIO', dot: AMB, border: AMB, x: 0.5, y: 0.5 },
    { a: 2711, b: 2761, text: 'IDIOMA: ???', dot: RED, border: RED, x: 0.5, y: 0.24 },
    { a: 2766, b: 2836, text: 'DE ONDE?', dot: RED, border: RED, x: 0.5, y: 0.12 },
  ],
  bubbles: [{ a: 2690, b: 2761, lines: ['"KALO VERESH', 'TUN AMARI?"'], x: 0.5, y: 0.36 }],
  panels: [
    { a: 297, b: 369, y: 0.06, items: [{ label: 'SOBREVIVENTES', unit: 'PESSOAS', color: '#2ab060', from: 1, to: 2, frames: 50, curve: 'in' }, { label: 'MUNDO', unit: '%', color: '#ffd23c', from: 100, to: 200, frames: 60, curve: 'in' }] },
    { a: 382, b: 449, y: 0.06, items: [{ label: 'VENCIDAS', unit: 'DISCUSSÕES', color: '#2ab060', from: 1826, to: 1826, frames: 10 }, { label: 'PERDIDAS', unit: 'DISCUSSÕES', color: '#e83a3a', from: 0, to: 1, frames: 45, curve: 'in' }] },
    { a: 871, b: 941, y: 0.06, items: [{ label: 'MÍNIMO', unit: 'PESSOAS', color: '#2ab060', from: 98, to: 98, frames: 10 }, { label: 'MÁXIMO', unit: 'PESSOAS', color: '#ffd23c', from: 98, to: 44000, frames: 55, curve: 'in' }] },
    { a: 1461, b: 1558, y: 0.06, items: [{ label: 'ANOS', unit: 'NO TELHADO', color: '#2a6ae0', from: 0, to: 30, frames: 80, curve: 'linear' }, { label: 'FORÇA', unit: '%', color: '#2ab060', from: 100, to: 86, frames: 80, curve: 'linear' }] },
    { a: 2209, b: 2296, y: 0.06, items: [{ label: 'CHAMADAS', unit: 'NO RÁDIO', color: '#ffd23c', from: 1, to: 112, frames: 70, curve: 'in' }, { label: 'RESPOSTAS', unit: '', color: '#e83a3a', from: 0, to: 0, frames: 10 }] },
  ],
  bars: [{ a: 2838, b: 2904, fillAt: 2845, title: 'META', inner: '1.000 COMENTÁRIOS', sub: 'E SAI A PARTE 3', y: 0.12 }],
  arrows: [{ a: 2151, b: 2199, x: 0.62, y: 0.33, dir: 90, color: '#ffd23c' }],
  flashes: [{ a: 2677, b: 2685 }],
};

// ---------- planos ----------
export const SHOTS = [
  // GANCHO: sala à noite, você de frente em primeiro plano; a porta do fundo treme nas batidas
  { id: 'S01', a: 0, b: 89, scene: SALA, actors: [ME([0.75, 0, 0.5], { rotY: 10, p: { face: 'tired', look: 0 }, seq: [{ at: sec(0, 60), anim: 'shock', p: { face: 'shocked', look: 45 } }] })],
    props: [PORTA({ p: { knocks: [sec(0, 62), sec(0, 70), sec(0, 79)] } }), { type: 'sofa', pos: [-2.6, 0, -1.6], rotY: 25 }, ...POMBOS],
    cam: { shots: [{ t: 0, pos: [0.85, 1.6, 4.3], look: [0.95, 1.35, -1.5], fov: 42, dof: 9, focus: [0.75, 1.6, 0.5], push: 0.003 }, { at: 66, dur: 24, pos: [1.0, 1.65, 4.0], look: [1.2, 1.45, -2.6], fov: 42, dof: 8, focus: [DOOR_X, 1.4, ZB] }] } },
  // você abre: porta gira para dentro e revela a mulher com a lanterna
  { id: 'S02', a: 90, b: 133, scene: SALA, actors: [ME([2.7, 0, -2.3], { rotY: 205, back: true, anim: 'point', p: { face: 'neutral' } }), ELA([DOOR_X + 0.1, 0, -4.7], { rotY: 0, opts: ARMADA, anim: 'hold', p: { face: 'suspicious' } })],
    props: [PORTA({ anim: (u, t) => ({ open: io(Math.min(1, Math.max(0, (t - sec(90, 100)) / 0.45))) }) }), ...POMBOS],
    cam: { shots: [{ t: 0, pos: [0.4, 1.6, 0.9], look: [DOOR_X, 1.35, -3.8], fov: 44, push: 0.004 }] } },
  // a mulher no batente: lata de feijão numa mão, pé de cabra na outra
  { id: 'S03', a: 134, b: 222, scene: SALA, actors: [ELA([DOOR_X, 0, -3.9], { rotY: 0, anim: 'hold', opts: ARMADA, p: { face: 'suspicious' }, seq: [{ at: sec(134, 190), p: { face: 'stern' } }] })],
    props: [PORTA({ p: { open: 1 } })],
    cam: { shots: [{ t: 0, pos: [DOOR_X + 0.2, 1.5, -0.2], look: [DOOR_X, 1.3, -3.9], fov: 44, dof: 10, focus: [DOOR_X, 1.5, -3.9], push: 0.003 }, { at: 196, dur: 26, pos: [DOOR_X - 0.25, 1.4, -0.6], look: [DOOR_X - 0.05, 1.15, -3.9], fov: 44, dof: 10, focus: [DOOR_X, 1.2, -3.9], push: 0.002 }] } },
  // ela também achava que era a última: os dois se apontam, chocados
  { id: 'S04', a: 223, b: 295, scene: SALA, actors: [ME([1.0, 0, -2.1], { rotY: 60, anim: 'point', p: { face: 'shocked' } }), ELA([2.55, 0, -2.1], { rotY: -60, anim: 'point', opts: ARMADA, p: { face: 'shocked' } })],
    props: [PORTA({ p: { open: 1 } }), ...POMBOS],
    cam: { shots: [{ t: 0, pos: [1.6, 1.55, 3.6], look: [1.8, 1.3, -2.0], fov: 44, push: 0.003 }, { t: 1.0, dur: 40, pos: [1.2, 1.6, 2.9], look: [1.75, 1.35, -2.1], fov: 44, push: 0.003 }] } },
  // população dobrou: grua do degrau da porta até o bairro abandonado ao luar
  { id: 'S05', a: 296, b: 369, scene: NOITE, transition: 'fade', actors: [ME([-0.6, 0, 0.9], { rotY: 10, anim: 'cheer', p: { face: 'joy' } }), ELA([0.6, 0, 0.9], { rotY: -10, anim: 'shrug', opts: ARMADA, p: { face: 'smirk' } })],
    props: [CASA({ opts: { lit: true } }), PORTA_EXT({ p: { open: 1 } }), { type: 'carroVelho', pos: [-6, 0, 8.5], rotY: 80 }, { type: 'carroVelho', pos: [7, 0, 9.6], rotY: -95, opts: { color: 0x4a6a8a, seed: 7 } }],
    fx: [{ type: 'sparks', at: sec(296, 358), pos: [0, 2.4, 1.2], s: 1.0, n: 18 }],
    cam: { keys: [{ pos: [0.4, 1.5, 5.6], look: [0, 1.3, 0.8], fov: 44 }, { pos: [3, 5, 11], look: [0, 1.2, 0], fov: 45 }, { pos: [6, 14, 20], look: [0, 0.5, -3], fov: 45 }] } },
  // você perde a primeira discussão (pombos de plateia)
  { id: 'S06', a: 370, b: 449, scene: SALA, actors: [ELA([-1.0, 0, -2.0], { rotY: 25, anim: 'talk', opts: ARMADA, p: { face: 'smug' } }), ME([0.0, 0, -1.3], { rotY: -40, anim: 'stand', p: { face: 'annoyed' }, seq: [{ at: sec(370, 422), anim: 'shrug', p: { face: 'sulk' } }] })],
    props: [PORTA({ p: { open: 1 } }), ...POMBOS, { type: 'sofa', pos: [-3.2, 0, -0.6], rotY: 70 }],
    cam: { shots: [{ t: 0, pos: [1.4, 1.5, 2.6], look: [-1.4, 1.3, -2.6], fov: 44, dof: 7, focus: [-1.0, 1.5, -2.0], push: 0.003 }, { at: 425, dur: 24, pos: [1.0, 1.55, 1.6], look: [-0.3, 1.4, -1.5], fov: 44, dof: 9, focus: [0.0, 1.6, -1.3] }] } },
  // PROBLEMA Nº 1: dois pontinhos num bairro vazio (recuo de revelação, manhã seguinte)
  { id: 'S07', a: 450, b: 529, scene: DIA, transition: 'blur', actors: [ME([-0.6, 0, 1.2], { rotY: 10, p: { face: 'worried' } }), ELA([0.6, 0, 1.2], { rotY: -10, opts: ARMADA, p: { face: 'worried' } })],
    props: [CASA(), PORTA_EXT({ p: { open: 1 } }), { type: 'carroVelho', pos: [-6, 0, 8.5], rotY: 80 }, { type: 'carroVelho', pos: [7, 0, 9.6], rotY: -95, opts: { color: 0x4a6a8a, seed: 7 } }],
    cam: { shots: [{ t: 0, pos: [0.3, 1.6, 5.6], look: [0, 1.4, 1.0], fov: 42, push: 0 }, { t: 0.5, dur: 70, pos: [2, 9, 24], look: [0, 1.0, -2], fov: 45, push: 0.001 }] } },
  // árvore genealógica que se enrosca (corte técnico em fundo azul-marinho)
  { id: 'S08', a: 530, b: 705, scene: { type: 'plain', bg: 0x1c2440 }, props: [{ type: 'arvoreGen', pos: [0, -0.6, 0], anim: (u, t) => ({ grow: 0.3 + 0.7 * ramp(530, 531, 600, t), tangle: ramp(530, 593, 625, t), sick: ramp(530, 630, 690, t) }) }],
    cam: { shots: [{ t: 0, pos: [0.6, 2.4, 10.5], look: [0, 1.8, 0], fov: 45, push: 0.0015 }, { at: 640, dur: 40, pos: [-2.2, 1.4, 8.6], look: [0, 0.7, 0], fov: 45, push: 0.0015 }] } },
  // nave de geração: figurantes em fila até a rampa
  { id: 'S09', a: 706, b: 870, scene: { type: 'field' }, transition: 'fade', actors: [0, 1, 2, 3, 4, 5].map((i) => ({ type: 'boneco', label: 'tripulante ' + i, pos: [-9 - i * 1.6, 0, 3.2 + (i % 2) * 0.9], opts: { variant: i + 3, outfit: 'uniform', shirt: 0xf4f4f0, scale: 0.85 }, walk: { path: [[-9 - i * 1.6, 3.2 + (i % 2) * 0.9], [-3.8 - i * 0.2, 3.2 + (i % 2) * 0.9]], speed: 1.2, at: 0.1 + i * 0.25 }, anim: 'stand', p: { face: 'happy' } })),
    props: [{ type: 'nave', pos: [0, 0, -1] }],
    cam: { keys: [{ pos: [-4, 1.3, 13], look: [-5, 1.4, 3], fov: 44 }, { pos: [6, 4, 17], look: [-1, 4, 0], fov: 45 }, { pos: [10, 12, 20], look: [0, 7, -1], fov: 45 }] } },
  // de cem a quarenta e quatro mil: vista de cima, a multidão cresce em volta da nave
  { id: 'S10', a: 871, b: 941, scene: { type: 'field' }, actors: Array.from({ length: 14 }, (_, i) => { const a = 0.3 + i * 0.42, r = 4.4 + (i % 3) * 1.2; return { type: 'boneco', label: 'tripulante ' + i, from: i < 2 ? 0 : sec(871, 900 + i * 2), pos: [Math.cos(a) * r, 0, -1 + Math.sin(a) * r], rotY: (Math.atan2(-Math.cos(a), -Math.sin(a)) * 180) / Math.PI, opts: { variant: i + 11, outfit: 'uniform', shirt: 0xf4f4f0, scale: 0.85 }, anim: i % 3 ? 'stand' : 'wave', p: { face: 'happy' } }; }),
    props: [{ type: 'nave', pos: [0, 0, -1] }],
    cam: { shots: [{ t: 0, pos: [1, 26, 18], look: [0, 2, 1], fov: 45, push: 0.002 }] } },
  // nova missão: na rua de mato, ela aponta o horizonte
  { id: 'S11', a: 942, b: 1018, scene: DIA, transition: 'fade', actors: [ELA([0.7, 0, 8.4], { rotY: 25, anim: 'point', opts: ARMADA, p: { face: 'determined' } }), ME([-0.7, 0, 8.6], { rotY: -10, anim: 'stand', p: { face: 'determined' }, seq: [{ at: sec(942, 980), anim: 'cheer', p: { face: 'brave' } }] })],
    props: [CASA(), { type: 'carroVelho', pos: [-6, 0, 8.5], rotY: 80 }],
    cam: { shots: [{ t: 0, pos: [0.4, 1.0, 14.2], look: [0, 1.5, 8.4], fov: 42, dof: 9, focus: [0, 1.6, 8.5], push: 0.004 }] } },
  // celular sem sinal, roteador apagado (dolly até o aparelho)
  { id: 'S12', a: 1019, b: 1134, scene: SALA, transition: 'fade', actors: [ME([0.1, 0, -2.0], { rotY: 0, p: { face: 'worried' }, seq: [{ at: sec(1019, 1088), anim: 'shrug', p: { face: 'disappointed' } }] })],
    props: [{ type: 'mesa', pos: [0, 0, -0.9] }, { type: 'celular', pos: [-0.15, 0.81, -0.75], rotX: -12, scale: 0.42 }, { type: 'roteador', pos: [0.45, 0.81, -0.95], rotY: -15, scale: 0.45 }, PORTA({ p: { open: 0 } })],
    cam: { shots: [{ t: 0, pos: [-0.1, 1.45, 1.9], look: [-0.05, 1.15, -1.0], fov: 42, dof: 9, focus: [-0.15, 1.1, -0.75], push: 0.004 }, { at: 1074, dur: 28, pos: [0.5, 1.4, 1.4], look: [0.4, 1.15, -1.0], fov: 42, dof: 9, focus: [0.45, 0.9, -0.95], push: 0.003 }] } },
  // por sorte / por azar
  { id: 'S13', a: 1135, b: 1256, scene: SALA, actors: [ME([-0.2, 0, -1.0], { rotY: 0, anim: 'stand', p: { face: 'relieved' }, seq: [{ at: sec(1135, 1143), anim: 'cheer', p: { face: 'joy' } }, { at: sec(1135, 1211), anim: 'stand', p: { face: 'sad' } }] })],
    props: [PORTA({ p: { open: 0 } }), ...POMBOS],
    cam: { shots: [{ t: 0, pos: [0.4, 1.55, 2.2], look: [-0.2, 1.45, -1.0], fov: 42, dof: 10, focus: [-0.2, 1.7, -1.0], push: 0.003 }, { f: 1206, cut: true, pos: [-0.1, 1.75, 0.9], look: [-0.2, 1.65, -1.0], fov: 38, dof: 12, focus: [-0.2, 1.7, -1.0], push: 0.004 }] } },
  // telhado: antena no cabo de vassoura, rádio e painel solar entram com mola
  { id: 'S14', a: 1257, b: 1413, scene: DIA, transition: 'blur', actors: [ME([-0.4, ROOF, -2.0], { rotY: 25, anim: 'stand', p: { face: 'determined' }, seq: [{ at: sec(1257, 1305), anim: 'point', p: { face: 'grin' } }] }), ELA([2.4, 0, 1.6], { rotY: -20, anim: 'look_up', opts: ARMADA, p: { face: 'skeptical' } })],
    props: [CASA(), PORTA_EXT({ p: { open: 1 } }), { type: 'antena', pos: [1.6, ROOF, -4.2], at: sec(1257, 1318) }, { type: 'radio', pos: [0.6, ROOF, -2.2], rotY: -20, opts: { s: 1.3 }, at: sec(1257, 1375), p: { on: 1, mode: 'static' } }, { type: 'painel', pos: [-2.4, ROOF, -4.3], rotY: 10, at: sec(1257, 1389) }],
    fx: [{ type: 'puff', at: sec(1257, 1318), pos: [1.6, ROOF + 0.3, -4.2], s: 0.8 }, { type: 'puff', at: sec(1257, 1375), pos: [0.6, ROOF + 0.2, -2.2], s: 0.6 }, { type: 'puff', at: sec(1257, 1389), pos: [-2.4, ROOF + 0.4, -4.3], s: 0.9 }],
    cam: { keys: [{ pos: [9, 13, 15], look: [0, 3, -3], fov: 45 }, { pos: [6, 7.5, 8], look: [0, 3.6, -3], fov: 45 }, { pos: [3.6, 5.6, 3.4], look: [-0.2, 4.0, -3.2], fov: 45 }], fly: true, flyDir: [0, 1] } },
  // ESSE É O RÁDIO AMADOR: tilt para o rádio + pisca
  { id: 'S15', a: 1414, b: 1454, scene: DIA, actors: [ME([-1.5, ROOF, -2.9], { rotY: 50, anim: 'talk', p: { face: 'grin' } })],
    props: [CASA(), { type: 'antena', pos: [1.6, ROOF, -4.2], p: { tx: 1 } }, { type: 'radio', pos: [0.6, ROOF, -2.2], rotY: -20, opts: { s: 1.3 }, p: { on: 1, mode: 'static' }, blink: { part: 'radio', at: sec(1414, 1431) } }, { type: 'painel', pos: [-2.4, ROOF, -4.3], rotY: 10 }],
    cam: { shots: [{ t: 0, pos: [2.0, 5.6, 1.2], look: [0.3, 4.4, -2.6], fov: 44 }, { t: 0.2, dur: 18, pos: [1.6, 4.5, 0.3], look: [0.5, 3.75, -2.2], fov: 42, dof: 10, focus: [0.6, 3.8, -2.2] }] } },
  // painel solar perde só 0,5% por ano (órbita em volta do painel)
  { id: 'S16', a: 1455, b: 1558, scene: DIA, props: [CASA(), { type: 'painel', pos: [-2.4, ROOF, -4.3], rotY: 10, blink: { part: 'painel', at: sec(1455, 1461) } }, { type: 'antena', pos: [1.6, ROOF, -4.2], p: { tx: 1 } }, { type: 'radio', pos: [0.6, ROOF, -2.2], rotY: -20, opts: { s: 1.3 }, p: { on: 1, mode: 'static' } }],
    cam: { keys: [{ pos: [-0.2, 4.8, -1.2], look: [-2.4, 3.9, -4.3], fov: 42 }, { pos: [-1.0, 4.6, -0.6], look: [-2.4, 3.9, -4.3], fov: 42 }, { pos: [-2.2, 4.4, -0.4], look: [-2.4, 3.9, -4.3], fov: 42 }] } },
  // vai durar mais que a geladeira (cozinha à noite, moscas)
  { id: 'S17', a: 1559, b: 1621, scene: SALA, actors: [ME([0.6, 0, -1.6], { rotY: -30, anim: 'cover', p: { face: 'disgust' } })],
    props: [{ type: 'geladeira', pos: [-0.9, 0, -2.6], rotY: 15 }],
    fx: [{ type: 'smoke', at: 0.1, to: 2.2, pos: [-0.8, 1.2, -2.0], s: 0.6, color: 0x7a9a3a }],
    cam: { shots: [{ t: 0, pos: [0.3, 1.5, 1.6], look: [-0.4, 1.2, -2.2], fov: 42, dof: 9, push: 0.004 }] } },
  // à noite: pontinhos cruzando a Via Láctea
  { id: 'S18', a: 1622, b: 1740, scene: NOITE, transition: 'fade', actors: [ME([-0.5, 0, 3.0], { rotY: 10, anim: 'look_up', p: { face: 'surprised' } }), ELA([0.6, 0, 3.2], { rotY: -15, anim: 'look_up', p: { face: 'surprised' } })],
    props: [CASA({ opts: { lit: true } }), { type: 'antena', pos: [1.6, ROOF, -4.2] }, { type: 'satDots', pos: [0, 0, 0], opts: { n: 8 } }],
    cam: { shots: [{ t: 0, pos: [0.3, 0.9, 8.6], look: [0, 2.6, 0], fov: 50, push: 0.002 }, { t: 1.4, dur: 50, pos: [0.4, 0.6, 8.0], look: [0, 3.6, 0], fov: 52, push: 0.0015 }] } },
  // os mais baixos caem: Starlink espirala e pega fogo na atmosfera
  { id: 'S19', a: 1741, b: 1914, scene: { type: 'espaco' }, transition: 'blur', props: [{ type: 'terra', pos: [0, 0, 0], anim: (u, t) => ({ spin: -20 + u * 30 }) },
      { type: 'sat', pos: [0, 0, 0], scale: 0.9, opts: { kind: 'low' }, anim: (u, t) => { const k = ramp(1741, 1790, 1905, t); return { ang: -40 + u * 120, rad: 8.2 - 2.0 * k, inc: 25, burn: Math.max(0, (k - 0.55) / 0.45) }; } },
      { type: 'sat', pos: [0, 0, 0], scale: 0.7, opts: { kind: 'low' }, anim: (u, t) => ({ ang: 140 + u * 110, rad: 8.4, inc: -15 }) }],
    cam: { shots: [{ t: 0, pos: [4, 7, 27], look: [0, 2.5, 0], fov: 45, push: 0.001 }, { at: 1862, dur: 36, pos: [10, 5, 22], look: [1, 2, 2], fov: 45, push: 0.001 }] } },
  // os mais altos (GPS) continuam lá em cima: recuo para a órbita alta
  { id: 'S20', a: 1915, b: 2007, scene: { type: 'espaco' }, props: [{ type: 'terra', pos: [0, 0, 0], anim: (u) => ({ spin: 10 + u * 15 }) },
      ...[0, 120, 240].map((a0, i) => ({ type: 'sat', pos: [0, 0, 0], scale: 1.5, opts: { kind: 'gps' }, anim: (u) => ({ ang: a0 + u * 25, rad: 15, inc: 35 - i * 20 }), blink: { part: 'sat', at: sec(1915, 1952) } }))],
    cam: { shots: [{ t: 0, pos: [4, 6, 22], look: [0, 0, 0], fov: 45, push: 0 }, { t: 0.3, dur: 50, pos: [8, 10, 40], look: [0, 0, 0], fov: 45, push: 0.0008 }] } },
  // estação de controle abandonada, tomada pelo mato
  { id: 'S21', a: 2008, b: 2127, scene: DIA, transition: 'fade', actors: [ME([3.6, 0, 1.6], { rotY: -25, anim: 'look_up', p: { face: 'worried' }, seq: [{ at: sec(2008, 2091), anim: 'shrug', p: { face: 'confused' } }] })],
    props: [{ type: 'estacao', pos: [0, 0, -5] }],
    cam: { shots: [{ t: 0, pos: [6, 1.4, 11], look: [0.5, 4.5, -5], fov: 45, push: 0.002 }, { at: 2080, dur: 30, pos: [6.2, 1.8, 6.4], look: [3.4, 1.6, 1.6], fov: 42, dof: 9, focus: [3.6, 1.7, 1.6] }] } },
  // segundo o GPS, você mora no meio do mar
  { id: 'S22', a: 2128, b: 2199, scene: SALA, actors: [ME([0.1, 0, -1.9], { rotY: 0, anim: 'shock', p: { face: 'shocked' } })],
    props: [{ type: 'mesa', pos: [0, 0, -0.9] }, { type: 'gps', pos: [0, 1.25, -0.75], rotX: -8, scale: 0.8, anim: (u, t) => ({ drift: ramp(2128, 2140, 2192, t, io) }) }],
    cam: { shots: [{ t: 0, pos: [0, 1.45, 1.3], look: [0, 1.3, -0.8], fov: 42, dof: 10, focus: [0, 1.25, -0.75], push: 0.004 }] } },
  // dia após dia chamando no rádio
  { id: 'S23', a: 2200, b: 2296, scene: SALA, transition: 'blur', actors: [ME([0.2, 0, -1.65], { rotY: 0, anim: 'talk', p: { face: 'hopeful' }, seq: [{ at: sec(2200, 2265), anim: 'stand', p: { face: 'tired' } }] }), ELA([-1.6, 0, -1.4], { rotY: 30, anim: 'stand', p: { face: 'bored' } })],
    props: [{ type: 'mesa', pos: [0, 0, -0.9] }, { type: 'radio', pos: [0.2, 0.81, -0.85], rotY: 0, opts: { s: 1.0 }, p: { on: 1, mode: 'static' } }],
    cam: { shots: [{ t: 0, pos: [0.9, 1.4, 1.8], look: [-0.2, 1.2, -1.2], fov: 42, dof: 8, push: 0.003 }] } },
  // então você espera a noite: casa acesa, antena no telhado, lua
  { id: 'S24', a: 2297, b: 2362, scene: NOITE, transition: 'fade', props: [CASA({ opts: { lit: true } }), PORTA_EXT({ p: { open: 0 } }), { type: 'antena', pos: [1.6, ROOF, -4.2], p: { tx: 1 } }, { type: 'painel', pos: [-2.4, ROOF, -4.3], rotY: 10 }, { type: 'carroVelho', pos: [-6, 0, 8.5], rotY: 80 }],
    cam: { shots: [{ t: 0, pos: [7, 2.2, 15], look: [0, 3, -3], fov: 45, push: 0.003 }, { t: 0.5, dur: 50, pos: [4, 3.2, 11], look: [0.5, 3.6, -3.5], fov: 45, push: 0.002 }] } },
  // ondas curtas batem na camada carregada e voltam: a onda quica até outro continente
  { id: 'S25', a: 2363, b: 2558, scene: { type: 'espaco' }, transition: 'blur', props: [{ type: 'terra', pos: [0, 0, 0], opts: { from: [-15, -20], to: [30, 70], hops: 3 }, anim: (u, t) => ({ spin: 10 - u * 45, iono: ramp(2363, 2400, 2440, t), wave: ramp(2363, 2440, 2540, t) }) }],
    cam: { shots: [{ t: 0, pos: [0, 6, 28], look: [0, 2.5, 0], fov: 45, push: 0.0008 }, { at: 2470, dur: 60, pos: [-9, 9, 25], look: [0, 2.5, 0], fov: 45, push: 0.0008 }] } },
  // ESSA É A IONOSFERA: pisca
  { id: 'S26', a: 2559, b: 2602, scene: { type: 'espaco' }, props: [{ type: 'terra', pos: [0, 0, 0], opts: { from: [-15, -20], to: [30, 70], hops: 3 }, p: { iono: 1, wave: 1 }, anim: (u) => ({ spin: -35 - u * 6 }), blink: { part: 'ionosfera', at: sec(2559, 2580) } }],
    cam: { shots: [{ t: 0, pos: [-6, 8, 17], look: [0, 4, 0], fov: 44, push: 0.003 }] } },
  // madrugada: você cochila diante do rádio; o chiado para
  { id: 'S27', a: 2603, b: 2675, scene: SALA, transition: 'fade', actors: [ME([0.2, 0, -1.65], { rotY: 0, anim: 'stand', until: sec(2603, 2651), p: { face: 'sleeping', nod: 22 } }), ELA([-1.6, 0, -1.4], { rotY: 30, anim: 'stand', until: sec(2603, 2651), p: { face: 'sleeping', nod: 18 } })],
    props: [{ type: 'mesa', pos: [0, 0, -0.9] }, { type: 'radio', pos: [0.2, 0.81, -0.85], opts: { s: 1.0 }, anim: (u, t) => ({ on: 1, mode: t < sec(2603, 2651) ? 'static' : 'flat' }) }],
    cam: { shots: [{ t: 0, pos: [0.3, 1.5, 2.6], look: [0.1, 1.3, -1.1], fov: 44, dof: 9, focus: [0.2, 1.0, -0.85], push: 0.0015 }, { f: 2651, cut: true, pos: [0.2, 1.65, -0.2], look: [0.2, 0.9, -0.85], fov: 40, dof: 12, focus: [0.2, 1.0, -0.85] }] } },
  // alguém responde numa língua desconhecida: os dois acordam num susto
  { id: 'S28', a: 2676, b: 2761, scene: SALA, actors: [ME([0.2, 0, -1.65], { rotY: 0, anim: 'shock', p: { face: 'gasp' } }), ELA([-1.25, 0, -1.6], { rotY: 25, anim: 'shock', p: { face: 'shocked' }, seq: [{ at: sec(2676, 2724), anim: 'think', p: { face: 'confused' } }] })],
    props: [{ type: 'mesa', pos: [0, 0, -0.9] }, { type: 'radio', pos: [0.2, 0.81, -0.85], opts: { s: 1.0 }, p: { on: 1, mode: 'voice' } }],
    cam: { shots: [{ t: 0, pos: [-0.2, 1.55, 3.6], look: [-0.55, 1.3, -1.4], fov: 44, push: 0.003 }] } },
  // de onde veio o sinal? a onda chega de um ponto desconhecido do globo
  { id: 'S29', a: 2762, b: 2904, scene: { type: 'espaco' }, transition: 'blur', props: [{ type: 'terra', pos: [0, 0, 0], opts: { from: [-15, -20], to: [55, 150], hops: 5 }, anim: (u, t) => ({ spin: 20 - u * 60, iono: 1, wave: ramp(2762, 2766, 2860, t) }) }],
    cam: { shots: [{ t: 0, pos: [7, 4, 27], look: [0, 2.5, 0], fov: 45, push: 0.001 }, { at: 2850, dur: 50, pos: [-7, 10, 25], look: [0, 3, 0], fov: 45, push: 0.001 }] } },
  // CTA: os dois no telhado, antena transmitindo, acenam
  { id: 'S30', a: 2905, b: 3013, scene: NOITE, transition: 'fade', actors: [ME([-0.6, ROOF, -2.0], { rotY: 10, anim: 'wave', p: { face: 'joy' } }), ELA([0.6, ROOF, -2.1], { rotY: -10, anim: 'wave', p: { face: 'happy' } })],
    props: [CASA({ opts: { lit: true } }), PORTA_EXT({ p: { open: 0 } }), { type: 'antena', pos: [1.8, ROOF, -4.2], p: { tx: 1 } }, { type: 'painel', pos: [-2.4, ROOF, -4.3], rotY: 10 }, { type: 'radio', pos: [-1.5, ROOF, -3.2], rotY: 20, opts: { s: 1.3 }, p: { on: 1, mode: 'voice' } }],
    cam: { shots: [{ t: 0, pos: [0.6, 4.6, 3.4], look: [0, 4.6, -2.4], fov: 44, push: 0.002 }, { t: 1.2, dur: 50, pos: [2.5, 7.5, 7.5], look: [0, 4.4, -2.6], fov: 45, push: 0.001 }] } },
];
SHOTS.forEach((s) => { if (s.captionY === undefined) s.captionY = 0.8; });
// miniatura (conceito "reação"): os dois em choque com o rádio respondendo de madrugada
export const THUMB = { from: 'S28', at: 0.6,
  actors: { 0: { pos: [0.45, 0, -1.65], rotY: -10, anim: 'shock', p: { face: 'shocked' } }, 1: { pos: [-0.75, 0, -1.6], rotY: 20, anim: 'shock', p: { face: 'gasp' }, seq: undefined } },
  cam: { pos: [-0.1, 1.55, 2.6], look: [-0.15, 1.35, -1.3], fov: 44 },
  camLandscape: { pos: [-0.1, 1.5, 3.2], look: [-0.15, 1.3, -1.3], fov: 40 } };
