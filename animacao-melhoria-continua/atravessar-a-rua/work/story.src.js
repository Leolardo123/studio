// atravessar-a-rua — melhoria contínua da travessia: pedras → faixa → semáforo → refúgio → túnel → passarela.
// Gerado por work/build_story.py (WORDS e TOTAL vêm de work/words.json). Edite ESTE arquivo, não web/story.js.
export const FPS = 30;
export const TOTAL = /*TOTAL*/0;
export const WORDS = /*WORDS*/[];
export const STYLE = { sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12 };

// ---------- ajudantes ----------
const EZ = { lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t, io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) };
// caminho por chaves [[t, x, ease]] (ease do trecho que termina na chave)
const path = (keys) => (t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) { const [t1, x1, e] = keys[i], [t0, x0] = keys[i - 1]; if (t <= t1) return x0 + (x1 - x0) * EZ[e || 'lin']((t - t0) / Math.max(1e-6, t1 - t0)); } return keys[keys.length - 1][1]; };
const sec = (shotA, frame) => (frame - shotA) / FPS;          // segundos dentro do plano
const lanes = (RW, n, speed, kinds, cab) => { const nl = RW > 10 ? 3 : 1, w = RW / (2 * nl), out = []; for (let i = 0; i < nl; i++) { out.push({ z: w * (i + 0.5), dir: 1, n, speed, kinds, cab, off: i * 7 }); out.push({ z: -w * (i + 0.5), dir: -1, n, speed: speed * 0.95, kinds, cab, off: 3 + i * 5 }); } return out; };
const traffic = (RW, n = 6, speed = 16, kinds, extra = {}) => ({ type: 'traffic', pos: [0, 0, 0], opts: { lanes: lanes(RW, n, speed, kinds, extra.cab), xmin: extra.xmin ?? -70, xmax: extra.xmax ?? 70 }, ...(extra.tt ? { anim: extra.tt } : {}) });
const car = (z, dir, xs, o = {}) => ({ type: o.type || 'car', pos: [0, 0, z], rotY: dir > 0 ? 90 : -90, opts: { color: o.color, kind: o.kind }, anim: (u, t) => ({ x: xs(t), ...(o.extra ? o.extra(t) : {}) }) });
const WALLET = { type: 'box', pos: [-0.7, 0.24, 5.7], rotY: 25, opts: { size: [0.42, 0.1, 0.3], color: 0x8a4a1a } };
const ME = (pos, extra = {}) => ({ type: 'boneco', pos, rotY: 180, anim: 'stand', p: { eyes: 'dot', mouth: 'flat' }, ...extra });
const Y = 0.18;   // altura da calçada

// ---------- HUD ----------
const RED = '#e83a3a', GRN = '#2ab060', BLU = '#2a6ae0', AMB = '#f2b020';
export const HUD = {
  captions: true,
  labels: [
    { a: 467, b: 505, lines: ['TRAVESSIA', 'ELEVADA'], x: 0.5, y: 0.24 },
    { a: 901, b: 932, lines: ['FAIXA DE', 'PEDESTRES'], x: 0.5, y: 0.22 },
    { a: 1466, b: 1485, lines: ['SEMÁFORO'], x: 0.5, y: 0.2, size: 80 },
    { a: 2099, b: 2136, lines: ['REFÚGIO DE', 'PEDESTRES'], x: 0.5, y: 0.22 },
    { a: 2459, b: 2496, lines: ['PASSAGEM', 'SUBTERRÂNEA'], x: 0.5, y: 0.2 },
    { a: 2689, b: 2724, lines: ['PASSARELA DE', 'PEDESTRES'], x: 0.5, y: 0.2 },
  ],
  pills: [
    { a: 62, b: 106, text: 'SEM BRECHA', dot: RED, border: RED, x: 0.5, y: 0.26 },
    { a: 368, b: 420, text: 'MAIS ALTA', dot: BLU, border: BLU, x: 0.5, y: 0.26 },
    { a: 420, b: 439, text: 'FREIA!', dot: RED, border: RED, x: 0.5, y: 0.33 },
    { a: 506, b: 600, text: 'POMPEIA · ANO 79', dot: BLU, border: BLU, x: 0.5, y: 0.2 },
    { a: 570, b: 600, text: 'QUASE 2.000 ANOS', dot: AMB, border: AMB, x: 0.5, y: 0.27 },
    { a: 647, b: 681, text: 'NEM FREOU', dot: RED, border: RED, x: 0.5, y: 0.26 },
    { a: 992, b: 1064, text: '1951', dot: BLU, border: BLU, x: 0.5, y: 0.2 },
    { a: 1041, b: 1064, text: 'INGLATERRA', dot: BLU, border: BLU, x: 0.5, y: 0.27 },
    { a: 1088, b: 1158, text: 'RUA MOVIMENTADA', dot: RED, border: RED, x: 0.5, y: 0.22 },
    { a: 1327, b: 1361, text: 'PARE', dot: RED, border: RED, x: 0.5, y: 0.2 },
    { a: 1360, b: 1397, text: 'SIGA', dot: GRN, border: GRN, x: 0.5, y: 0.2 },
    { a: 1397, b: 1448, text: 'ATENÇÃO', dot: AMB, border: AMB, x: 0.5, y: 0.2 },
    { a: 1508, b: 1611, text: 'LONDRES · 1868', dot: BLU, border: BLU, x: 0.5, y: 0.2 },
    { a: 1598, b: 1611, text: 'A GÁS', dot: AMB, border: AMB, x: 0.5, y: 0.27 },
    { a: 1696, b: 1726, text: 'VAZAMENTO', dot: RED, border: RED, x: 0.5, y: 0.22 },
    { a: 1834, b: 1944, text: 'LARGA DEMAIS', dot: RED, border: RED, x: 0.5, y: 0.2 },
    { a: 2140, b: 2273, text: 'LONDRES · 1864', dot: BLU, border: BLU, x: 0.5, y: 0.14 },
    { a: 2314, b: 2365, text: 'LOTADA', dot: RED, border: RED, x: 0.5, y: 0.2 },
    { a: 2771, b: 2897, text: 'PEDRAS', dot: GRN, border: GRN, x: 0.27, y: 0.1 },
    { a: 2798, b: 2897, text: 'FAIXA', dot: GRN, border: GRN, x: 0.73, y: 0.1 },
    { a: 2809, b: 2897, text: 'SEMÁFORO', dot: GRN, border: GRN, x: 0.27, y: 0.155 },
    { a: 2823, b: 2897, text: 'REFÚGIO', dot: GRN, border: GRN, x: 0.73, y: 0.155 },
    { a: 2830, b: 2897, text: 'TÚNEL', dot: GRN, border: GRN, x: 0.27, y: 0.21 },
    { a: 2847, b: 2897, text: 'PASSARELA', dot: GRN, border: GRN, x: 0.73, y: 0.21 },
  ],
  bubbles: [{ a: 2137, b: 2200, lines: ['DIZ A LENDA...'], x: 0.5, y: 0.24 }],
  countdowns: [{ a: 1865, b: 1944, steps: [[1865, '5'], [1877, '4'], [1889, '3'], [1901, '2'], [1913, '1'], [1925, '0']] }],
  arrows: [{ a: 2545, b: 2571, x: 0.5, y: 0.4, dir: -90 }, { a: 3010, b: 3064, x: 0.5, y: 0.36, dir: 90 }],
  flashes: [{ a: 233, b: 241 }, { a: 1725, b: 1735 }, { a: 2209, b: 2214 }],
};

// ---------- planos ----------
const AV = { type: 'avenue', width: 8 }, AVW = { type: 'avenue', width: 24, lanes: 3, tall: true };
export const SHOTS = [
  // GANCHO: o boneco travado na calçada, carros rasgando a frente; a carteira já está no chão (detalhe do replay)
  { id: 'S01', a: 0, b: 48, scene: AV, actors: [ME([0, Y, 4.9], { rotY: 125, p: { eyes: 'wide', mouth: 'o', brow: 0.6, look: -30 } })], props: [traffic(8, 7, 18), WALLET],
    cam: { from: { pos: [3.4, 1.35, 9.2], look: [-0.3, 1.2, 4.6], fov: 45 }, to: { pos: [2.7, 1.35, 8.1], look: [-0.3, 1.25, 4.6], fov: 45 } } },
  { id: 'S02', a: 49, b: 107, scene: AV, props: [traffic(8, 8, 21)],
    cam: { from: { pos: [7, 0.55, 3.7], look: [-20, 0.9, 1.4], fov: 42 }, to: { pos: [6.4, 0.5, 3.7], look: [-20, 0.8, 1.4], fov: 40 }, shake: [{ at: 0.6, amp: 0.05 }, { at: 1.4, amp: 0.05 }] } },
  // PROMESSA 1: a travessia vai passar por cima do asfalto (passarela vista do alto)
  { id: 'S03', a: 108, b: 212, scene: AV, actors: [ME([0, 5.6, 3.2], { move: [0, 5.6, -3.2], anim: 'walk', ease: 'linear', p: { eyes: 'dot', mouth: 'smile' } })], props: [traffic(8, 7, 16), { type: 'footbridge', pos: [0, 0, 0], opts: { road: 8, walk: 3.5 } }],
    cam: { keys: [{ pos: [3, 26, 22], look: [0, 2, 0], fov: 45 }, { pos: [9, 11, 15], look: [0, 4, 0], fov: 45 }, { pos: [8, 8.5, 12], look: [0, 4.8, 0], fov: 45 }], fly: true, flyDir: [0, 1] } },
  // PROMESSA 2: uma das peças explode (teaser do semáforo a gás)
  { id: 'S04', a: 213, b: 255, scene: { type: 'london' }, props: [{ type: 'semaforo', pos: [0, 0.2, 5], opts: { old: true }, anim: (u, t) => ({ arms: 1, gone: t > sec(213, 235) }) }, { type: 'explosion', pos: [0, 6.2, 5], opts: { s: 1.2 }, p: { boom: sec(213, 233) } }],
    cam: { from: { pos: [4.5, 4.2, 13], look: [0, 5.6, 5], fov: 45 }, to: { pos: [5.5, 4.6, 15.5], look: [0, 5.8, 5], fov: 45 }, shake: [{ at: sec(213, 233), amp: 0.5 }] } },
  // PEÇA 1: pedras no meio da rua (volta ao problema com rebobinar)
  { id: 'S05', a: 256, b: 332, scene: AV, transition: 'rewind', actors: [ME([-2.2, Y, 5.0], { rotY: 160, anim: 'point', p: { eyes: 'dot', mouth: 'grin', brow: -0.2 } })], props: [{ type: 'stones', pos: [0, 0, 0], opts: { n: 6, span: 8 }, p: { b0: sec(256, 291) } }, WALLET],
    cam: { from: { pos: [7, 6.4, 13], look: [0, 0.4, 0.5], fov: 45 }, to: { pos: [5.6, 5.2, 10.6], look: [0, 0.4, 0.5], fov: 45 } } },
  // passagem mais alta → quem chega precisa frear
  { id: 'S06', a: 333, b: 439, key: 0.72, scene: AV, props: [{ type: 'stones', pos: [0, 0, 0], opts: { n: 6, span: 8 } }, car(2, 1, path([[0, -48], [1.6, -20, 'lin'], [2.75, -3.4, 'out'], [3.0, -3.4], [3.56, -1.2, 'in']]), { color: 0x2a6ae0, extra: (t) => ({ pitch: t > 1.7 && t < 2.9 ? 0.07 * Math.sin(Math.PI * (t - 1.7) / 1.2) : 0 }) })],
    cam: { from: { pos: [3.2, 0.9, 7.4], look: [-3, 0.6, 1.5], fov: 45 }, to: { pos: [2.6, 0.85, 6.6], look: [-2.6, 0.6, 1.5], fov: 45 } } },
  // nome: travessia elevada (tilt + pisca nas pedras)
  { id: 'S07', a: 440, b: 505, scene: AV, props: [{ type: 'stones', pos: [0, 0, 0], opts: { n: 6, span: 8 }, blink: { part: 'stones', at: sec(440, 465) } }, car(2, 1, path([[0, -1.2], [2.2, 7, 'io']]), { color: 0x2a6ae0, extra: (t) => ({ bump: t < 1.1 ? 0.25 * Math.sin(Math.PI * t / 1.1) : 0 }) })],
    cam: { from: { pos: [2.4, 3.2, 7.5], look: [0, 0.6, 0], fov: 45 }, to: { pos: [1.4, 2.2, 5.2], look: [0, 0.4, 0], fov: 45 } } },
  // Pompeia: carroça passa entre as pedras
  { id: 'S08', a: 506, b: 600, scene: { type: 'ancient', width: 4.2 }, transition: 'fade', props: [{ type: 'stones', pos: [0, 0.05, 0], opts: { n: 3, span: 4.2, r: 0.42, color: 0xd8ccb0 } }, car(0, 1, path([[0, -16], [3.2, 9, 'lin']]), { type: 'cart' })],
    cam: { from: { pos: [6.5, 6.5, 9], look: [0, 0.6, 0], fov: 45 }, to: { pos: [5.4, 3.4, 8.2], look: [0, 0.8, 0], fov: 45 } } },
  // novo problema: motorista passa direto e voa nas pedras
  { id: 'S09', a: 601, b: 681, scene: AV, transition: 'rewind', actors: [ME([2.4, Y, 5.0], { rotY: 200, anim: 'stand', p: { eyes: 'wide', mouth: 'o', brow: 0.7 }, seq: [{ at: 1.6, anim: 'cover' }] })], props: [{ type: 'stones', pos: [0, 0, 0], opts: { n: 6, span: 8 } }, WALLET,
    car(2, 1, path([[0, -36], [2.7, 24, 'lin']]), { color: 0xe83a3a, extra: (t) => { const x = -36 + 60 * t / 2.7; return { bump: Math.abs(x) < 4 ? 1.1 * Math.cos(Math.PI * x / 8) : 0, pitch: Math.abs(x) < 4 ? -0.12 * Math.sin(Math.PI * x / 4) : 0 }; } })],
    cam: { from: { pos: [8.5, 2.4, 11], look: [0, 0.9, 1], fov: 45 }, to: { pos: [7.6, 2.2, 10], look: [0, 0.9, 1], fov: 45 }, shake: [{ at: 1.75, amp: 0.12 }] } },
  // PEÇA 2: duas linhas brancas pintadas → voo até o ponto de vista do motorista, de longe
  { id: 'S10', a: 682, b: 873, scene: AV, transition: 'cut', actors: [ME([-3.2, Y, 5.0], { rotY: 160, anim: 'point', p: { eyes: 'dot', mouth: 'smile' } })], props: [
      { type: 'paint', pos: [-1.8, 0, 0], opts: { len: 8 }, anim: (u, t) => ({ grow: EZ.io(Math.min(1, Math.max(0, (t - 0.55) / 1.3))) }) },
      { type: 'paint', pos: [1.8, 0, 0], opts: { len: 8 }, anim: (u, t) => ({ grow: EZ.io(Math.min(1, Math.max(0, (t - 1.7) / 1.3))) }) }, WALLET,
      car(2, 1, path([[0, -90], [4.6, -90], [6.4, -14, 'out']]), { color: 0xf2f2ee })],
    cam: { keys: [{ pos: [6, 9.5, 10.5], look: [0, 0, 0], fov: 45 }, { pos: [4.6, 7.6, 8.4], look: [0, 0, 0], fov: 45 }, { pos: [-30, 1.5, 2.2], look: [0, 0.2, 1.4], fov: 32 }, { pos: [-26, 1.4, 2.1], look: [0, 0.2, 1.4], fov: 30 }] } },
  // nome: faixa de pedestres (listras entram uma a uma)
  { id: 'S11', a: 874, b: 932, scene: AV, props: [{ type: 'paint', pos: [-1.8, 0, 0], opts: { len: 8 } }, { type: 'paint', pos: [1.8, 0, 0], opts: { len: 8 } }, { type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 }, p: { b0: sec(874, 878) }, blink: { part: 'stripes', at: sec(874, 900) } }, WALLET],
    cam: { from: { pos: [0.6, 12, 6.5], look: [0, 0, 0.3], fov: 45 }, to: { pos: [0.4, 9.5, 5], look: [0, 0, 0.3], fov: 45 } } },
  // 1951, Inglaterra: postes de globo laranja nas pontas da faixa (órbita baixa)
  { id: 'S12', a: 933, b: 1064, scene: AV, transition: 'blur', props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, { type: 'beacon', pos: [-2.1, Y, 4.5] }, { type: 'beacon', pos: [2.1, Y, -4.5] }, { type: 'beacon', pos: [2.1, Y, 4.5] }, { type: 'beacon', pos: [-2.1, Y, -4.5] }, traffic(8, 3, 9)],
    cam: { keys: [{ pos: [-7, 1.6, 9], look: [0, 1.2, 1], fov: 45 }, { pos: [-1, 1.8, 10], look: [0, 1.2, 0.5], fov: 45 }, { pos: [6, 2.2, 9], look: [0, 1.2, 0], fov: 45 }] } },
  // novo problema: rua movimentada (rebobinar) — a faixa não segura ninguém
  { id: 'S13', a: 1065, b: 1158, scene: AV, transition: 'rewind', actors: [ME([0, Y, 4.9], { p: { eyes: 'wide', mouth: 'flat', brow: 0.5 } })], props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, traffic(8, 10, 19, ['car', 'truck', 'car', 'bus']), WALLET],
    cam: { from: { pos: [11, 13, 15], look: [0, 0, 0], fov: 45 }, to: { pos: [9, 11, 13], look: [0, 0, 0.5], fov: 45 } } },
  // pé no asfalto → quase vira enfeite de para-choque
  { id: 'S14', a: 1159, b: 1259, scene: AV, actors: [ME([0.3, Y, 4.9], { move: [0.3, 0.02, 3.55], u0: 0.12, u1: 0.3, p: { eyes: 'dot', mouth: 'flat', look: 0 }, seq: [{ at: 0.2, anim: 'walk' }, { at: 0.9, anim: 'stand', p: { look: -45 } }, { at: sec(1159, 1214), anim: 'cover', p: { eyes: 'wide', mouth: 'o', brow: 0.8, look: -20 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, car(2, 1, path([[0, -70], [sec(1159, 1222), 0, 'lin'], [3.4, 44, 'lin']]), { type: 'truck', color: 0xc8282a }), WALLET],
    key: 0.5, cam: { from: { pos: [3.6, 1.3, 8.2], look: [-0.6, 1.0, 3.4], fov: 45 }, to: { pos: [3.1, 1.25, 7.5], look: [-0.5, 1.0, 3.4], fov: 43 }, shake: [{ at: sec(1159, 1222), amp: 0.22 }] } },
  // PEÇA 3: poste com luzes; vermelho para, verde segue, amarelo avisa
  { id: 'S15', a: 1260, b: 1448, scene: AV, props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, WALLET,
      { type: 'semaforo', pos: [-2.8, Y, 4.6], at: sec(1260, 1295), anim: (u, t) => { const f = 1260 + t * FPS; return { light: f >= 1397 ? 'y' : f >= 1360 ? 'g' : f >= 1327 ? 'r' : 'g' }; } },
      car(2, 1, path([[0, -60], [2.2, -24, 'lin'], [3.05, -6.2, 'out'], [3.4, -6.2], [5.4, 30, 'in']]), { color: 0x2a6ae0 }),
      car(2, 1, path([[0, -76], [2.2, -40, 'lin'], [3.15, -12.4, 'out'], [3.5, -12.4], [5.8, 20, 'in']]), { color: 0xf08a2a }),
      car(-2, -1, path([[0, 60], [2.2, 24, 'lin'], [3.05, 6.2, 'out'], [3.4, 6.2], [5.4, -30, 'in']]), { color: 0x2ab060 }),
      car(-2, -1, path([[0, 80], [2.3, 40, 'lin'], [3.2, 12.4, 'out'], [3.5, 12.4], [6.0, -20, 'in']]), { type: 'bus' })],
    cam: { keys: [{ pos: [-0.6, 1.0, 8.2], look: [-2.8, 2.6, 4.2], fov: 45 }, { pos: [4.5, 3.4, 11.5], look: [-1.5, 2.0, 2], fov: 45 }, { pos: [5.4, 3.8, 12.6], look: [-1.2, 2.0, 1.6], fov: 45 }] } },
  // nome: semáforo (tilt + pisca)
  { id: 'S16', a: 1449, b: 1485, scene: AV, props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, { type: 'semaforo', pos: [-2.8, Y, 4.6], p: { light: 'y' }, anim: (u, t) => ({ light: t > 0.7 ? 'r' : 'y' }), blink: { part: 'housing', at: sec(1449, 1464) } }],
    cam: { from: { pos: [0.2, 2.0, 8.4], look: [-2.8, 2.9, 3.5], fov: 45 }, to: { pos: [-1.0, 2.9, 6.9], look: [-2.8, 3.1, 3.5], fov: 45 } } },
  // Londres, 1868: semáforo a gás com policial na alavanca
  { id: 'S17', a: 1486, b: 1611, scene: { type: 'london' }, transition: 'fade', actors: [{ type: 'boneco', opts: { hat: 'police', shirt: 0x1c2448, pants: 0x1c2448, shoes: 0x1a1a1e }, pos: [1.3, 0.2, 5.6], rotY: -40, anim: 'hold', p: { eyes: 'dot', mouth: 'flat', brow: -0.3 } }],
    props: [{ type: 'semaforo', pos: [0, 0.2, 5], opts: { old: true }, p: { arms: 0 } }, traffic(9, 3, 6, ['cart'], { cab: true })],
    cam: { from: { pos: [8.5, 3.2, 15], look: [0.5, 3.4, 4], fov: 45 }, to: { pos: [6.6, 3.6, 12.4], look: [0.4, 3.8, 4.5], fov: 45 } } },
  // por sorte obedeciam / por azar: vazamento → explosão em cima do policial
  { id: 'S18', a: 1612, b: 1797, scene: { type: 'london' }, actors: [{ type: 'boneco', opts: { hat: 'police', shirt: 0x1c2448, pants: 0x1c2448, shoes: 0x1a1a1e }, pos: [1.3, 0.2, 5.6], rotY: -40, anim: 'hold', p: { eyes: 'dot', mouth: 'smile' },
      seq: [{ at: 0.5, anim: 'cheer', p: { mouth: 'grin' } }, { at: sec(1612, 1678), anim: 'stand', p: { eyes: 'wide', mouth: 'o', look: 30, nod: -20 } }, { at: sec(1612, 1727), anim: 'fall', p: { eyes: 'closed', mouth: 'o', nod: 0, look: 0 } }] }],
    props: [{ type: 'semaforo', pos: [0, 0.2, 5], opts: { old: true }, anim: (u, t) => ({ arms: Math.min(1, Math.max(0, (t - 0.1) / 0.4)), gone: t > sec(1612, 1728) }) },
      car(2.25, 1, path([[0, -30], [1.3, -5.5, 'out'], [6.2, -5.5]]), { type: 'cart', kind: 'cab' }),
      { type: 'explosion', pos: [0, 6.2, 5], opts: { s: 1.3 }, p: { boom: sec(1612, 1726) } }],
    cam: { keys: [{ pos: [7.5, 2.6, 13], look: [0, 2.6, 3.5], fov: 45 }, { pos: [4.2, 4.6, 10.5], look: [0.4, 5.4, 5], fov: 45 }, { pos: [8.5, 4.4, 15.5], look: [0.4, 4.2, 4.5], fov: 45 }], shake: [{ at: sec(1612, 1726), amp: 0.6, frames: 10 }] } },
  // novo problema: rua larga demais — o verde acaba no meio do caminho
  { id: 'S19', a: 1798, b: 1944, scene: AVW, transition: 'rewind', actors: [ME([1.0, Y, 12.8], { move: [1.0, 0.02, 0.2], u0: 0.47, u1: 0.95, ease: 'linear', p: { eyes: 'dot', mouth: 'flat' }, seq: [{ at: sec(1798, 1866), anim: 'walk' }, { at: sec(1798, 1922), anim: 'run', p: { eyes: 'wide', mouth: 'o' } }, { at: sec(1798, 1937), anim: 'cover', p: { brow: 0.8 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'semaforo', pos: [-2.8, Y, 12.6], p: { light: 'r' } }, { type: 'semaforo', pos: [2.8, Y, -12.6], rotY: 180, p: { light: 'r' } },
      ...[2, 6, 10].flatMap((z, i) => [car(z, 1, path([[0, -6 - i], [sec(1798, 1926), -6 - i], [4.9, 22 - i * 3, 'in']]), { color: [0xe83a3a, 0x2a6ae0, 0xf2f2ee][i] }), car(z, 1, path([[0, -13 - i], [sec(1798, 1930), -13 - i], [4.9, 10 - i * 3, 'in']]), { type: i === 1 ? 'truck' : 'car', color: 0x2ab060 }),
        car(-z, -1, path([[0, 6 + i], [sec(1798, 1926), 6 + i], [4.9, -22 + i * 3, 'in']]), { color: [0xf08a2a, 0x8a4ac8, 0x3a3a44][i] })])],
    cam: { from: { pos: [16, 30, 30], look: [0, 0, 1], fov: 45 }, to: { pos: [12, 22, 24], look: [0, 0, 2], fov: 45 } } },
  // PEÇA 4: a ilha brota debaixo dele no meio da pista
  { id: 'S20', a: 1945, b: 2079, scene: AVW, actors: [ME([0.4, 0.02, 0], { move: [0.4, 0.25, 0], u0: 0.31, u1: 0.37, rotY: 160, anim: 'cover', p: { eyes: 'wide', mouth: 'o', brow: 0.8 }, seq: [{ at: 1.7, anim: 'wave', p: { eyes: 'dot', mouth: 'grin', brow: -0.2 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'island', pos: [0, 0, 0], opts: { len: 4.5, w: 1.8 }, at: sec(1945, 1986) }, traffic(24, 6, 15)],
    cam: { from: { pos: [6, 10.5, 8.5], look: [0, 0.6, 0], fov: 45 }, to: { pos: [4.6, 8.6, 6.8], look: [0, 0.7, 0], fov: 45 } } },
  // nome: refúgio de pedestres
  { id: 'S21', a: 2080, b: 2136, scene: AVW, actors: [ME([0.4, 0.25, 0], { rotY: 160, anim: 'stand', p: { eyes: 'dot', mouth: 'smile' } })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'island', pos: [0, 0, 0], opts: { len: 4.5, w: 1.8 }, blink: { part: 'island', at: sec(2080, 2097) } }, traffic(24, 6, 15)],
    cam: { from: { pos: [-3.2, 7.2, 4.2], look: [0, 0.8, 0], fov: 45 }, to: { pos: [-2.4, 6.0, 3.3], look: [0, 0.9, 0], fov: 45 } } },
  // a lenda do coronel atropelado indo admirar a própria ilha (Londres, 1864)
  { id: 'S22', a: 2137, b: 2273, scene: { type: 'london' }, transition: 'fade', actors: [{ type: 'boneco', opts: { hat: 'top', shirt: 0xb82a2a, pants: 0x2a2a30, shoes: 0x1a1a1e }, pos: [0.3, 0.2, 5.4], rotY: 180, anim: 'stand', p: { eyes: 'dot', mouth: 'grin', brow: -0.3 },
      keys: [{ u: 0, pos: [0.3, 0.2, 5.4] }, { u: 0.33, pos: [0.3, 0.2, 5.4] }, { u: 0.55, pos: [0.3, 0.02, 2.3], ease: 'linear' }, { u: 0.63, pos: [0.9, 0.24, 0.1], ease: 'out' }, { u: 1, pos: [0.9, 0.24, 0.1] }],
      seq: [{ at: sec(2137, 2183), anim: 'run' }, { at: sec(2137, 2211), anim: 'fall', p: { eyes: 'closed', mouth: 'o' } }] }],
    props: [{ type: 'island', pos: [0, 0, 0], opts: { len: 3.6, w: 1.6 } }, car(2.25, 1, path([[0, -46], [sec(2137, 2211), -1.6, 'lin'], [4.6, 30, 'lin']]), { type: 'cart', kind: 'cab' })],
    cam: { from: { pos: [6.5, 5.6, 12], look: [1, 0.8, 1.8], fov: 45 }, to: { pos: [5.4, 4.8, 10], look: [1.2, 0.8, 1.6], fov: 45 }, shake: [{ at: sec(2137, 2211), amp: 0.25 }] } },
  // novo problema: avenida tão cheia que nem a ilha resolve
  { id: 'S23', a: 2274, b: 2365, scene: AVW, transition: 'rewind', actors: [ME([0.4, 0.25, 0], { rotY: 160, anim: 'cover', p: { eyes: 'wide', mouth: 'sad', brow: 0.8 } })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'island', pos: [0, 0, 0], opts: { len: 4.5, w: 1.8 } }, traffic(24, 9, 13, ['truck', 'bus', 'car'])],
    cam: { from: { pos: [2, 34, 22], look: [0, 0, 0], fov: 45 }, to: { pos: [4, 24, 17], look: [0, 0, 0], fov: 45 } } },
  // PEÇA 5: túnel por baixo da rua (corte do chão) → passagem subterrânea
  { id: 'S24', a: 2366, b: 2496, key: 0.86, scene: { type: 'plain', bg: 0x9ac8f0 }, transition: 'cut',
    actors: [ME([-1.6, -3.24, 5.6], { move: [-1.6, -3.24, -5.6], u0: 0.62, u1: 1, ease: 'linear', anim: 'walk', p: { eyes: 'dot', mouth: 'smile' } })],
    props: [{ type: 'underpass', pos: [0, 0, 0], opts: { road: 10, walk: 3.6 }, anim: (u, t) => ({ dig: EZ.io(Math.min(1, Math.max(0, (t - 0.7) / 1.1))), b0: 1.5 }), blink: { part: 'tunnel', at: sec(2366, 2457) } },
      { type: 'traffic', pos: [0, 0, 0], opts: { lanes: [{ z: 2.5, dir: -1, n: 4, speed: 10 }, { z: -2.5, dir: -1, n: 4, speed: 11, off: 6 }], xmin: -60, xmax: -3 } },
      { type: 'cloud', pos: [-30, 14, -20], opts: { s: 2 } }, { type: 'cloud', pos: [-40, 18, 12], opts: { s: 2.4 } }],
    cam: { keys: [{ pos: [14, 6, 1.5], look: [-8, 0.8, 0], fov: 45 }, { pos: [12, 0.2, 1], look: [-2, -1.6, 0], fov: 45 }, { pos: [10.5, -0.9, 0.8], look: [-1.6, -2.0, 0], fov: 45 }] } },
  // OU o contrário: grua do chão para o alto
  { id: 'S25', a: 2497, b: 2571, scene: AVW, transition: 'blur', props: [traffic(24, 8, 14, ['car', 'truck', 'car', 'bus'])],
    cam: { from: { pos: [6, 1.0, 15], look: [0, 1.4, 0], fov: 45 }, to: { pos: [8, 15, 20], look: [0, 6, 0], fov: 45 } } },
  // PEÇA 6: passarela montada peça a peça por cima dos carros → nome
  { id: 'S26', a: 2572, b: 2724, scene: AVW, actors: [ME([0, 5.6, 12.6], { move: [0, 5.6, -12.6], u0: 0.72, u1: 1, ease: 'linear', anim: 'walk', p: { eyes: 'dot', mouth: 'grin' } })],
    props: [{ type: 'footbridge', pos: [0, 0, 0], opts: { road: 24, walk: 3.5 }, p: { b0: sec(2572, 2578) }, blink: { part: 'deck', at: sec(2572, 2687) } }, traffic(24, 7, 14, ['car', 'truck', 'bus', 'car'])],
    cam: { keys: [{ pos: [9, 16, 30], look: [0, 3, 0], fov: 45 }, { pos: [7, 12, 26], look: [0, 4, 0], fov: 45 }, { pos: [5.5, 10, 23], look: [0, 4.5, 0], fov: 45 }] } },
  // FECHO: recuo aéreo com o sistema inteiro na mesma avenida
  { id: 'S27', a: 2725, b: 2897, scene: AVW, transition: 'fade', props: [
      { type: 'stones', pos: [-34, 0, 0], opts: { n: 16, span: 24 } },
      { type: 'zebra', pos: [-16, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'semaforo', pos: [-18.8, Y, 12.6], p: { light: 'g' } }, { type: 'island', pos: [-16, 0, 0], opts: { len: 4.5, w: 1.8 } },
      { type: 'box', pos: [-4, 0.2, 13.8], opts: { size: [3, 0.1, 1.6], color: 0x1a1a1e } }, { type: 'box', pos: [-4, 0.7, 12.95], opts: { size: [3, 1.0, 0.08], color: 0xf2c230 } }, { type: 'box', pos: [-4, 0.7, 14.65], opts: { size: [3, 1.0, 0.08], color: 0xf2c230 } },
      { type: 'footbridge', pos: [14, 0, 0], opts: { road: 24, walk: 3.5 } }, traffic(24, 6, 8, ['car', 'truck', 'car'], { xmin: -29, xmax: 80 })],
    cam: { keys: [{ pos: [-30, 7, 22], look: [-34, 0, 0], fov: 45 }, { pos: [-12, 11, 28], look: [-16, 1, 0], fov: 45 }, { pos: [16, 14, 32], look: [14, 4, 0], fov: 45 }, { pos: [-6, 70, 58], look: [-6, 0, -4], fov: 45 }], fly: true, flyDir: [1, 0] } },
  // chega do outro lado... e percebe que esqueceu a carteira
  { id: 'S28', a: 2898, b: 3003, scene: AV, transition: 'cut', actors: [ME([0.2, 0.02, -3.2], { rotY: 180, move: [0.2, Y, -5.0], u0: 0, u1: 0.3, anim: 'walk', p: { eyes: 'dot', mouth: 'smile' },
      seq: [{ at: 1.0, anim: 'cheer', p: { mouth: 'grin', eyes: 'closed' } }, { at: sec(2898, 2966), anim: 'hold', p: { eyes: 'wide', mouth: 'flat', nod: 25, brow: 0.4 } }, { at: sec(2898, 2995), anim: 'cover', p: { eyes: 'wide', mouth: 'o', nod: 0, brow: 0.9 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, { type: 'semaforo', pos: [2.8, Y, -4.6], rotY: 180, p: { light: 'r' } }, WALLET],
    cam: { from: { pos: [-2.2, 1.7, -10.5], look: [0.2, 1.3, -5], fov: 45 }, to: { pos: [-1.4, 1.6, -8.4], look: [0.2, 1.35, -5], fov: 45 } } },
  { id: 'S29', a: 3004, b: 3064, scene: AV, actors: [ME([0.2, Y, -5.0], { anim: 'cover', p: { eyes: 'wide', mouth: 'o', brow: 0.9 } })], props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, WALLET, traffic(8, 7, 17)],
    cam: { keys: [{ pos: [0.5, 4, -1], look: [-0.7, 0.3, 5.7], fov: 45 }, { pos: [0.2, 1.4, 8.4], look: [-0.7, 0.25, 5.7], fov: 40 }, { pos: [-0.1, 1.0, 7.4], look: [-0.7, 0.25, 5.7], fov: 36 }], fly: true, flyDir: [0, 1] } },
];
