// atravessar-a-rua-v2 — melhoria contínua da travessia (pedras → faixa → semáforo → refúgio → túnel → passarela) no motor v2 (KIT 2):
// cenários ricos, boneco novo, trânsito IDM que para no sinal e diante de pedestres, chão automático, câmera camShots com foco, sem tremida.
// Mesmos cortes, eventos e HUD do atravessar-a-rua original (o audio.py do original continua sincronizado).
// Gerado por work/build_story.py (WORDS e TOTAL vêm de work/words.json). Edite work/*.part.js, não web/story.js.
export const FPS = 30;
export const TOTAL = /*TOTAL*/0;
export const WORDS = /*WORDS*/[];
export const KIT = 2;
export const STYLE = { sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12, crt: true };   // filtro CRT da retro como última camada (pedido do usuário)

// ---------- ajudantes ----------
const EZ = { lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t, io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) };
const path = (keys) => (t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) { const [t1, x1, e] = keys[i], [t0, x0] = keys[i - 1]; if (t <= t1) return x0 + (x1 - x0) * EZ[e || 'lin']((t - t0) / Math.max(1e-6, t1 - t0)); } return keys[keys.length - 1][1]; };
const sec = (shotA, frame) => (frame - shotA) / FPS;
// trânsito IDM: faixas por sentido (mão direita: +X perto da câmera)
// avenida larga: as faixas começam 0,4 m depois do eixo para caminhão/ônibus não rasparem na ilha (canteiro de 1,8 m)
const lanes = (RW, n, speed, kinds, extra = {}) => { const nl = RW > 10 ? 3 : 1, c0 = nl > 1 ? 0.4 : 0, w = (RW / 2 - c0) / nl, out = []; for (let i = 0; i < nl; i++) { out.push({ z: c0 + w * (i + 0.5), dir: 1, n, speed, kinds, off: i * 7, seed: i * 2 + 1, ...extra }); out.push({ z: -(c0 + w * (i + 0.5)), dir: -1, n, speed: speed * 0.95, kinds, off: 3 + i * 5, seed: i * 2 + 2, ...extra }); } return out; };
const traffic = (RW, n = 6, speed = 16, kinds = ['car', 'hatch', 'van', 'car', 'truck', 'car', 'bus'], o = {}) => ({ type: 'traffic', pos: [0, 0, 0], opts: { lanes: lanes(RW, n, speed, kinds), xmin: o.xmin ?? -75, xmax: o.xmax ?? 75, stops: o.stops } });
const car = (z, dir, xs, o = {}) => ({ type: o.type || 'car', pos: [0, 0, z], rotY: dir > 0 ? 90 : -90, opts: { color: o.color, kind: o.kind }, anim: (u, t) => ({ x: xs(t), ...(o.extra ? o.extra(t) : {}) }) });
const WALLET = { type: 'wallet', pos: [-0.7, 0.18, 5.7], rotY: 25 };
const ME = (pos, extra = {}) => ({ type: 'boneco', label: 'você', pos, anim: 'stand', p: { eyes: 'dot', mouth: 'flat' }, ...extra });
const STONES = (o = {}) => ({ type: 'stones', pos: [0, 0, 0], opts: { n: 8, span: 8, r: 0.5, flat: 0.62, detail: 1, ...o } });
// hoje: travessia elevada (lombada larga com faixa em cima), não pedras soltas — pedras só em Pompeia
// antes da faixa (1951) a travessia elevada é calçada de pedra, sem listras: "pedras no meio da rua" em forma de lombada
const RAISED = (o = {}) => ({ type: 'raised', pos: [0, 0, 0], opts: { span: 8, top: 3, ramp: 1.4, h: 0.16, paved: true, ...o } });
const AV = { type: 'avenue', width: 8 }, AVW = { type: 'avenue', width: 24, lanes: 3, tall: true };

// ---------- HUD ----------
const RED = '#e83a3a', GRN = '#2ab060', BLU = '#2a6ae0', AMB = '#f2b020';
export const HUD = {
  captions: true,
  labels: [
    { a: 467, b: 505, lines: ['TRAVESSIA', 'ELEVADA'], x: 0.5, y: 0.24 },
    { a: 901, b: 932, lines: ['FAIXA DE', 'PEDESTRES'], x: 0.5, y: 0.22 },
    { a: 1466, b: 1485, lines: ['SEMÁFORO'], x: 0.5, y: 0.2, size: 80 },
    { a: 2099, b: 2136, lines: ['REFÚGIO DE', 'PEDESTRES'], x: 0.5, y: 0.12 },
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
export const SHOTS = [
  // GANCHO: você travado na calçada, de frente para nós, olhando os carros que vêm da esquerda; a carteira já está no chão (detalhe do replay)
  { id: 'S01', a: 0, b: 48, scene: AV, actors: [ME([0, 0, 5.0], { rotY: 28, p: { eyes: 'wide', mouth: 'o', brow: 0.6, look: -55 } })], props: [traffic(8, 7, 17), WALLET],
    cam: { shots: [{ t: 0, pos: [2.2, 1.6, 9.4], look: [0, 1.5, 4.8], fov: 42, dof: 10, push: 0.004 }] } },
  // carros rasgando em ângulo baixo, sem brecha
  { id: 'S02', a: 49, b: 107, scene: AV, props: [traffic(8, 8, 20)],
    cam: { shots: [{ t: 0, pos: [7, 0.6, 3.9], look: [-20, 0.9, 1.4], fov: 42, push: 0.003 }] } },
  // PROMESSA 1: a travessia vai passar por cima do asfalto (passarela vista do alto, voo)
  { id: 'S03', a: 108, b: 212, scene: AV, actors: [ME([0, 5.6, 3.2], { walk: { path: [[0, 3.2], [0, -3.2]], speed: 1.2, at: 0.2 }, p: { eyes: 'dot', mouth: 'smile' } })], props: [traffic(8, 7, 16), { type: 'footbridge', pos: [0, 0, 0], opts: { road: 8, walk: 3.5 } }],
    cam: { keys: [{ pos: [3, 26, 22], look: [0, 2, 0], fov: 45 }, { pos: [9, 11, 15], look: [0, 4, 0], fov: 45 }, { pos: [8, 8.5, 12], look: [0, 4.8, 0], fov: 45 }], fly: true, flyDir: [0, 1] } },
  // PROMESSA 2: uma das peças explode (teaser do semáforo a gás)
  { id: 'S04', a: 213, b: 255, scene: { type: 'london' }, props: [{ type: 'semaforo', pos: [0, 0.2, 5], opts: { old: true }, anim: (u, t) => ({ arms: 1, gone: t > sec(213, 234) }) }],
    fx: [{ type: 'explosion', at: sec(213, 233), pos: [0, 6.2, 5], s: 1.2, floor: 0.2 }, { type: 'smoke', at: sec(213, 236), to: sec(213, 260), pos: [0, 5.6, 5], s: 1.2, color: 0x5a5a60 }, { type: 'fire', at: sec(213, 236), to: sec(213, 260), pos: [0, 5.5, 5], s: 0.9 }],
    cam: { shots: [{ t: 0, pos: [4.5, 4.2, 13], look: [0, 5.6, 5], fov: 45, push: 0 }, { t: 0.6, dur: 30, pos: [5.5, 4.6, 15.5], look: [0, 5.8, 5], fov: 45 }] } },
  // PEÇA 1: pedras no meio da rua (volta ao problema com rebobinar); você aponta, de frente para a câmera
  { id: 'S05', a: 256, b: 332, scene: AV, transition: 'rewind', actors: [ME([-1.3, 0, 5.0], { rotY: 55, anim: 'point', p: { eyes: 'dot', mouth: 'grin', brow: -0.2, look: -10 } })], props: [RAISED(), WALLET],
    cam: { shots: [{ t: 0, pos: [-0.6, 4.6, 13.5], look: [-0.2, 0.8, 2.6], fov: 45 }, { t: 1.2, dur: 40, pos: [-0.4, 3.8, 12.4], look: [-0.1, 0.8, 2.6], fov: 45 }] }, p: { b0: sec(256, 291) } },
  // passagem mais alta → quem chega perto precisa frear (o carro para na linha e sobe devagar nas pedras)
  { id: 'S06', a: 333, b: 439, key: 0.72, scene: { ...AV, clearNear: 14 }, props: [RAISED(), { type: 'traffic', pos: [0, 0, 0], opts: { xmin: -80, xmax: 80, lanes: [{ z: 2, dir: 1, n: 1, speed: 13, off: 52, kinds: ['car'], colors: [0x2a6ae0], s0: 0.7, stops: [{ x: -2.9, from: 0, to: 3.0 }] }] } }],
    cam: { shots: [{ t: 0, pos: [-4.0, 3.0, 15.0], look: [-4.4, 0.4, 1.8], fov: 45, push: 0.0015 }] } },
  // nome: travessia elevada (tilt + pisca nas pedras); o carro termina de passar
  { id: 'S07', a: 440, b: 505, scene: AV, props: [{ ...RAISED(), blink: { part: 'raised', at: sec(440, 465) } }, car(2, 1, path([[0, -0.6], [2.2, 8, 'io']]), { color: 0x2a6ae0 })],
    cam: { shots: [{ t: 0, pos: [2.6, 2.6, 8.0], look: [0, 0.3, 0.5], fov: 45 }, { t: 0.4, dur: 36, pos: [4.2, 0.75, 6.2], look: [0, 0.15, 1.5], fov: 45 }] } },
  // Pompeia: a carroça passa com as rodas ENTRE as pedras (bitola medida)
  { id: 'S08', a: 506, b: 600, scene: { type: 'ancient', width: 4.2 }, transition: 'fade', actors: [{ type: 'boneco', label: 'romana', pos: [-2.6, 0, 2.6], rotY: 40, anim: 'stand', opts: { outfit: 'dress', shirt: 0xf0e4c8, hair: 'curly', hairColor: 0x2a1a10, skin: 0xc8865a }, p: { mouth: 'smile', lookAt: 'cam' } }],
    props: [STONES({ zs: [-1.45, 1.45], r: 0.4, flat: 0.9, color: 0xd8ccb0 }), car(0, 1, path([[0, -16], [3.2, 9, 'lin']]), { type: 'cart' })],
    cam: { shots: [{ t: 0, pos: [6.5, 6.5, 9], look: [0, 0.6, 0], fov: 45 }, { t: 0.5, dur: 60, pos: [5.4, 3.4, 8.2], look: [0, 0.8, 0], fov: 45 }] } },
  // novo problema: motorista passa direto e pula nas pedras; você assiste da calçada
  { id: 'S09', a: 601, b: 681, scene: AV, transition: 'rewind', actors: [ME([2.6, 0, 5.2], { rotY: 25, p: { eyes: 'wide', mouth: 'o', brow: 0.7, look: -60 }, seq: [{ at: 1.6, anim: 'cover', p: { look: -20 } }] })], props: [RAISED(), WALLET,
    car(2, 1, path([[0, -36], [2.7, 24, 'lin']]), { color: 0xe83a3a })],
    fx: [{ type: 'dust', at: 1.62, pos: [0, 0.1, 2], s: 1.2, color: 0xd8d0c0 }, { type: 'sparks', at: 1.66, pos: [0.6, 0.2, 2], s: 0.8, n: 14 }],
    cam: { shots: [{ t: 0, pos: [8.5, 2.4, 11], look: [0.6, 0.9, 1.8], fov: 45 }, { t: 1.4, dur: 20, pos: [7.6, 2.2, 10], look: [0.8, 1.0, 2.2], fov: 45 }] } },
  // PEÇA 2: duas linhas brancas pintadas → voo até o ponto de vista do motorista, de longe
  { id: 'S10', a: 682, b: 873, scene: AV, actors: [ME([-3.6, 0, 5.1], { rotY: 60, anim: 'point', p: { eyes: 'dot', mouth: 'smile', look: 5 } })], props: [
      { type: 'paint', pos: [-1.8, 0, 0], opts: { len: 8 }, anim: (u, t) => ({ grow: EZ.io(Math.min(1, Math.max(0, (t - 0.55) / 1.3))) }) },
      { type: 'paint', pos: [1.8, 0, 0], opts: { len: 8 }, anim: (u, t) => ({ grow: EZ.io(Math.min(1, Math.max(0, (t - 1.7) / 1.3))) }) }, WALLET,
      car(2, 1, path([[0, -90], [4.6, -90], [6.4, -14, 'out']]), { color: 0xf2f2ee })],
    cam: { keys: [{ pos: [6, 9.5, 10.5], look: [0, 0, 0], fov: 45 }, { pos: [4.6, 7.6, 8.4], look: [0, 0, 0], fov: 45 }, { pos: [-30, 1.6, -0.8], look: [0, 0.2, 0.2], fov: 32 }, { pos: [-26, 1.5, -0.8], look: [0, 0.2, 0.2], fov: 30 }] } },
  // nome: faixa de pedestres (listras entram uma a uma)
  { id: 'S11', a: 874, b: 932, scene: AV, props: [{ type: 'paint', pos: [-1.8, 0, 0], opts: { len: 8 } }, { type: 'paint', pos: [1.8, 0, 0], opts: { len: 8 } }, { type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 }, p: { b0: sec(874, 878) }, blink: { part: 'stripes', at: sec(874, 900) } }, WALLET],
    cam: { shots: [{ t: 0, pos: [0.6, 12, 6.5], look: [0, 0, 0.3], fov: 45 }, { t: 0.3, dur: 50, pos: [0.4, 9.5, 5], look: [0, 0, 0.3], fov: 45 }] } },
  // 1951, Inglaterra: postes de globo laranja nas pontas da faixa; carros param para um pedestre que atravessa
  { id: 'S12', a: 933, b: 1064, scene: AV, transition: 'blur', actors: [{ type: 'boneco', label: 'pedestre 1951', from: 0.6, pos: [0.4, 0, -5.0], opts: { outfit: 'suit', hat: 'top', shirt: 0x3a3a44 }, walk: { path: [[0.4, -5.0], [0.4, 5.6]], speed: 1.15, at: 0.3 }, anim: 'stand' }],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, { type: 'beacon', pos: [-2.1, 0.18, 4.5] }, { type: 'beacon', pos: [2.1, 0.18, -4.5] }, { type: 'beacon', pos: [2.1, 0.18, 4.5] }, { type: 'beacon', pos: [-2.1, 0.18, -4.5] }, traffic(8, 4, 9, ['car', 'hatch', 'van'])],
    cam: { keys: [{ pos: [-7, 1.6, 9], look: [0, 1.2, 1], fov: 45 }, { pos: [-1, 1.8, 10], look: [0, 1.2, 0.5], fov: 45 }, { pos: [6, 2.2, 9], look: [0, 1.2, 0], fov: 45 }] } },
  // novo problema: rua movimentada (rebobinar) — a faixa não segura ninguém
  { id: 'S13', a: 1065, b: 1158, scene: AV, transition: 'rewind', actors: [ME([0, 0, 5.0], { rotY: 20, p: { eyes: 'wide', mouth: 'flat', brow: 0.5, look: -50 } })], props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, traffic(8, 9, 19, ['car', 'truck', 'car', 'bus', 'van']), WALLET],
    cam: { shots: [{ t: 0, pos: [11, 13, 15], look: [0, 0, 0.8], fov: 45 }, { t: 0.2, dur: 60, pos: [9, 11, 13], look: [0, 0, 1.8], fov: 45 }] } },
  // pé no asfalto → quase vira enfeite de para-choque: câmera na linha do meio, de frente para você; o caminhão passa entre nós
  { id: 'S14', a: 1159, b: 1259, scene: AV, actors: [ME([0.3, 0, 5.0], { rotY: -150, face: 180, keys: [{ u: 0, pos: [0.3, 0, 5.0] }, { u: 0.14, pos: [0.3, 0, 5.0] }, { u: 0.3, pos: [0.3, 0, 3.95], ease: 'out' }, { u: 0.66, pos: [0.3, 0, 3.95] }, { u: 0.78, pos: [0.3, 0, 5.1], ease: 'out' }, { u: 1, pos: [0.3, 0, 5.1] }],
      p: { eyes: 'dot', mouth: 'flat', look: 0 }, seq: [{ at: 0.45, anim: 'walk' }, { at: 0.95, anim: 'stand', p: { look: 50, eyes: 'wide', mouth: 'o', brow: 0.6 } }, { at: sec(1159, 1203), anim: 'brace', p: { eyes: 'closed', mouth: 'shout', brow: 0.8 } }, { at: sec(1159, 1232), anim: 'cover', p: { eyes: 'wide', mouth: 'o', look: 30 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, car(2, 1, path([[0, -36], [sec(1159, 1222), 0, 'lin'], [3.4, 22, 'lin']]), { type: 'truck', color: 0xc8282a }), WALLET],
    fx: [{ type: 'dust', at: sec(1159, 1221), pos: [0.3, 0.05, 3.4], s: 1.0, color: 0xc8c0b0 }],
    mblur: [{ at: sec(1159, 1209), to: sec(1159, 1230), amt: 1.4, dir: [-1, 0] }],
    key: 0.4, cam: { shots: [{ t: 0, pos: [-2.6, 1.5, -1.9], look: [0.2, 1.3, 4.4], fov: 40, dof: 9, focus: [0.3, 1.6, 4.0], push: 0.002 }] } },
  // PEÇA 3: poste com luzes; vermelho para, verde segue, amarelo avisa (os carros obedecem de verdade)
  { id: 'S15', a: 1260, b: 1448, scene: AV, props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, WALLET,
      { type: 'semaforo', pos: [-2.8, 0.18, 4.6], at: sec(1260, 1295), anim: (u, t) => { const f = 1260 + t * FPS; return { light: f >= 1397 ? 'y' : f >= 1360 ? 'g' : f >= 1327 ? 'r' : 'g' }; } },
      traffic(8, 5, 12, ['car', 'hatch', 'van', 'car', 'bus'], { stops: [{ x: -2.6, from: sec(1260, 1327), to: sec(1260, 1360), mirror: true }] })],
    cam: { keys: [{ pos: [-0.6, 1.3, 8.6], look: [-2.8, 2.0, 4.2], fov: 45 }, { pos: [4.5, 3.4, 11.5], look: [-1.5, 2.0, 2], fov: 45 }, { pos: [5.4, 3.8, 12.6], look: [-1.2, 2.0, 1.6], fov: 45 }] } },
  // nome: semáforo (tilt + pisca)
  { id: 'S16', a: 1449, b: 1485, scene: AV, props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, { type: 'semaforo', pos: [-2.8, 0.18, 4.6], anim: (u, t) => ({ light: t > 0.7 ? 'r' : 'y' }), blink: { part: 'housing', at: sec(1449, 1464) } }],
    cam: { from: { pos: [0.2, 2.0, 8.4], look: [-2.8, 2.9, 3.5], fov: 45 }, to: { pos: [-1.0, 2.9, 6.9], look: [-2.8, 3.1, 3.5], fov: 45 } } },
  // Londres, 1868: semáforo a gás com o policial na alavanca
  { id: 'S17', a: 1486, b: 1611, scene: { type: 'london' }, transition: 'fade', actors: [{ type: 'boneco', label: 'policial', opts: { hat: 'police' }, pos: [1.3, 0, 5.9], rotY: 25, anim: 'hold', p: { eyes: 'dot', mouth: 'flat', brow: -0.3 } }],
    props: [{ type: 'semaforo', pos: [0, 0.2, 5], opts: { old: true }, p: { arms: 0 } }, { type: 'traffic', pos: [0, 0, 0], opts: { xmin: -60, xmax: 60, lanes: [{ z: 2.25, dir: 1, n: 3, speed: 5, kinds: ['cab', 'cart'] }, { z: -2.25, dir: -1, n: 2, speed: 4.5, kinds: ['cart', 'cab'] }] } }],
    cam: { shots: [{ t: 0, pos: [8.5, 3.0, 16.5], look: [0.6, 3.0, 4.5], fov: 45 }, { t: 0.5, dur: 70, pos: [6.8, 3.0, 14.2], look: [0.6, 3.1, 4.8], fov: 45 }] } },
  // por sorte obedeciam (o cab para) / por azar: vazamento → explosão em cima do policial
  { id: 'S18', a: 1612, b: 1797, scene: { type: 'london' }, actors: [{ type: 'boneco', label: 'policial', opts: { hat: 'police' }, pos: [1.3, 0, 5.9], rotY: 25, anim: 'hold', p: { eyes: 'dot', mouth: 'smile' },
      seq: [{ at: 0.5, anim: 'cheer', p: { mouth: 'grin', eyes: 'happy' } }, { at: sec(1612, 1678), anim: 'stand', p: { eyes: 'wide', mouth: 'o', look: -30, nod: -20 } }, { at: sec(1612, 1727), anim: 'fall', p: { eyes: 'closed', mouth: 'o', nod: 0, look: 0 } }] }],
    props: [{ type: 'semaforo', pos: [0, 0.2, 5], opts: { old: true }, anim: (u, t) => ({ arms: Math.min(1, Math.max(0, (t - 0.1) / 0.4)), gone: t > sec(1612, 1728) }) },
      car(2.25, 1, path([[0, -30], [1.3, -7.5, 'out'], [6.2, -7.5]]), { type: 'cart', kind: 'cab' })],
    fx: [{ type: 'steam', at: sec(1612, 1680), to: sec(1612, 1726), pos: [0.2, 6.0, 5], s: 0.7, color: 0xd8e0d0 }, { type: 'explosion', at: sec(1612, 1726), pos: [0, 6.2, 5], s: 1.3, floor: 0.2 }, { type: 'smoke', at: sec(1612, 1730), to: sec(1612, 1797), pos: [0, 5.8, 5], s: 1.3, color: 0x55555c }, { type: 'fire', at: sec(1612, 1729), to: sec(1612, 1797), pos: [0, 5.6, 5], s: 1.0 }],
    cam: { keys: [{ pos: [7.5, 2.8, 15], look: [0.6, 2.8, 4.5], fov: 45 }, { pos: [6.0, 3.4, 15.0], look: [0.6, 3.6, 5], fov: 45 }, { pos: [7.5, 4.6, 15.0], look: [0.8, 2.2, 5.2], fov: 45 }] } },
  // novo problema: rua larga demais — o verde dos pedestres acaba no meio; os carros esperam você (agora param de verdade)
  { id: 'S19', a: 1798, b: 1944, scene: AVW, transition: 'rewind', actors: [ME([1.0, 0, 13.4], { move: [1.0, 0, 2.6], u0: 0.47, u1: 0.95, ease: 'linear', face: 'move', p: { eyes: 'dot', mouth: 'flat' }, seq: [{ at: sec(1798, 1866), anim: 'walk' }, { at: sec(1798, 1922), anim: 'run', p: { eyes: 'wide', mouth: 'o' } }, { at: sec(1798, 1937), anim: 'cover', p: { brow: 0.8 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'semaforo', pos: [-2.8, 0.18, 12.6], p: { light: 'r' } }, { type: 'semaforo', pos: [2.8, 0.18, -12.6], rotY: 180, p: { light: 'r' } },
      traffic(24, 5, 13, ['car', 'hatch', 'van', 'truck', 'car'], { stops: [{ x: -2.6, from: 0, to: sec(1798, 1926), mirror: true }] })],
    cam: { shots: [{ t: 0, pos: [16, 30, 30], look: [0, 0, 1], fov: 45 }, { t: 0.2, dur: 120, pos: [12, 22, 24], look: [0, 0, 2.5], fov: 45 }] } },
  // PEÇA 4: a ilha brota debaixo de você no meio da pista
  { id: 'S20', a: 1945, b: 2079, scene: AVW, actors: [ME([0.4, 0, 0], { rotY: 25, anim: 'cover', p: { eyes: 'wide', mouth: 'o', brow: 0.8 }, seq: [{ at: 1.7, anim: 'wave', p: { eyes: 'happy', mouth: 'grin', brow: -0.2 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'island', pos: [0, 0, 0], opts: { len: 4.5, w: 1.8 }, at: sec(1945, 1986) }, traffic(24, 6, 15)],
    fx: [{ type: 'puff', at: sec(1945, 1986), pos: [0, 0.1, 0], s: 1.6 }],
    cam: { shots: [{ t: 0, pos: [6, 10.5, 8.5], look: [0, 0.6, 0], fov: 45 }, { t: 0.4, dur: 80, pos: [4.6, 8.6, 6.8], look: [0, 0.8, 0], fov: 45 }] } },
  // nome: refúgio de pedestres
  { id: 'S21', a: 2080, b: 2136, scene: AVW, actors: [ME([0.4, 0, 0], { rotY: -30, anim: 'stand', p: { eyes: 'dot', mouth: 'smile', lookAt: 'cam' } })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'island', pos: [0, 0, 0], opts: { len: 4.5, w: 1.8 }, blink: { part: 'island', at: sec(2080, 2097) } }, traffic(24, 6, 15)],
    cam: { shots: [{ t: 0, pos: [-3.2, 7.2, 4.2], look: [0, 0.8, 0], fov: 45 }, { t: 0.2, dur: 50, pos: [-2.4, 6.0, 3.3], look: [0, 0.9, 0], fov: 45 }] } },
  // a lenda do coronel atropelado indo admirar a própria ilha (Londres, 1864): o cab freia no contato e ele cai sobre a ilha
  { id: 'S22', a: 2137, b: 2273, scene: { type: 'london' }, transition: 'fade', actors: [{ type: 'boneco', label: 'coronel', opts: { hat: 'top', outfit: 'suit', shirt: 0xb82a2a, pants: 0x2a2a30 }, pos: [0.3, 0, 5.6], rotY: 180, anim: 'stand', p: { eyes: 'dot', mouth: 'grin', brow: -0.3 },
      keys: [{ u: 0, pos: [0.3, 0, 5.6] }, { u: 0.33, pos: [0.3, 0, 5.6] }, { u: 0.544, pos: [0.3, 0, 2.6], ease: 'linear' }, { u: 0.57, pos: [0.35, 0, 0.3], ease: 'out' }, { u: 1, pos: [0.35, 0, 0.3] }],
      seq: [{ at: sec(2137, 2183), anim: 'run' }, { at: sec(2137, 2211), anim: 'fall', p: { eyes: 'closed', mouth: 'o' } }] }],
    props: [{ type: 'island', pos: [0, 0, 0], opts: { len: 3.6, w: 1.6 } }, car(2.25, 1, path([[0, -40], [1.87, -6.6, 'lin'], [sec(2137, 2211), -3.33, 'out'], [4.6, -3.33]]), { type: 'cart', kind: 'cab' })],
    fx: [{ type: 'dust', at: sec(2137, 2212), pos: [0.3, 0.3, 1.0], s: 1 }],
    cam: { shots: [{ t: 0, pos: [3.0, 7.5, 16.0], look: [-1.6, 1.0, 2.2], fov: 45 }, { t: 0.5, dur: 100, pos: [2.4, 6.6, 14.2], look: [-1.4, 0.9, 2.0], fov: 45 }] } },
  // novo problema: avenida tão cheia que nem a ilha resolve
  { id: 'S23', a: 2274, b: 2365, scene: AVW, transition: 'rewind', actors: [ME([0.4, 0, 0], { rotY: 20, anim: 'cover', p: { eyes: 'wide', mouth: 'sad', brow: 0.8 } })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'island', pos: [0, 0, 0], opts: { len: 4.5, w: 1.8 } }, traffic(24, 9, 13, ['truck', 'bus', 'car', 'van'])],
    cam: { shots: [{ t: 0, pos: [2, 34, 22], look: [0, 0, 0], fov: 45 }, { t: 0.2, dur: 70, pos: [4, 24, 17], look: [0, 0, 0], fov: 45 }] } },
  // PEÇA 5: túnel por baixo da rua (corte do chão) → passagem subterrânea
  { id: 'S24', a: 2366, b: 2496, key: 0.86, scene: { type: 'plain', bg: 0x9ac8f0, sky: true }, transition: 'cut',
    actors: [ME([-1.6, -3.24, 2.2], { from: 2.4, snap: false, opts: { scale: 0.82 }, move: [-1.6, -3.24, -2.4], u0: 0.62, u1: 1, ease: 'linear', anim: 'walk', face: 'move', p: { eyes: 'dot', mouth: 'smile' } })],
    props: [{ type: 'underpass', pos: [0, 0, 0], opts: { road: 10, walk: 3.6 }, anim: (u, t) => ({ dig: EZ.io(Math.min(1, Math.max(0, (t - 0.7) / 1.1))), b0: 1.5 }), blink: { part: 'tunnel', at: sec(2366, 2457) } },
      { type: 'traffic', pos: [0, 0, 0], opts: { clipX: 0, lanes: [{ z: 2.5, dir: -1, n: 9, speed: 10, kinds: ['car', 'van', 'hatch'] }, { z: -2.5, dir: -1, n: 9, speed: 11, off: 6, kinds: ['hatch', 'car'] }], xmin: -220, xmax: 50 } },
      { type: 'cloud2', pos: [-30, 14, -20], opts: { s: 2 } }, { type: 'cloud2', pos: [-40, 18, 12], opts: { s: 2.4 } }],
    fx: [{ type: 'dust', at: 0.8, pos: [-1.6, -1.2, 3], s: 1.4, color: 0xa87a4a }, { type: 'dust', at: 1.3, pos: [-1.6, -1.2, -3], s: 1.4, color: 0xa87a4a }],
    cam: { keys: [{ pos: [14, 6, 1.5], look: [-8, 0.8, 0], fov: 45 }, { pos: [12, 0.2, 1], look: [-2, -1.6, 0], fov: 45 }, { pos: [10.5, -0.9, 0.8], look: [-1.6, -2.0, 0], fov: 45 }] } },
  // OU o contrário: grua do chão para o alto
  { id: 'S25', a: 2497, b: 2571, scene: AVW, transition: 'blur', props: [traffic(24, 8, 14, ['car', 'truck', 'car', 'bus', 'van'])],
    cam: { from: { pos: [6, 1.0, 17.5], look: [0, 1.4, 0], fov: 45 }, to: { pos: [8, 15, 21], look: [0, 6, 0], fov: 45 } } },
  // PEÇA 6: passarela montada peça a peça por cima dos carros → nome; você atravessa lá em cima
  { id: 'S26', a: 2572, b: 2724, scene: AVW, actors: [ME([0, 5.6, 7.0], { from: 3.0, walk: { path: [[0, 7.0], [0, -12.6]], speed: 1.4, at: 3.6 }, p: { eyes: 'dot', mouth: 'grin' } })],
    props: [{ type: 'footbridge', pos: [0, 0, 0], opts: { road: 24, walk: 3.5 }, p: { b0: sec(2572, 2578) }, blink: { part: 'deck', at: sec(2572, 2687) } }, traffic(24, 7, 14, ['car', 'truck', 'bus', 'car', 'van'])],
    cam: { keys: [{ pos: [9, 16, 30], look: [0, 3, 0], fov: 45 }, { pos: [7, 12, 26], look: [0, 4, 0], fov: 45 }, { pos: [5.5, 10, 23], look: [0, 4.5, 0], fov: 45 }] } },
  // FECHO: recuo aéreo com o sistema inteiro na mesma avenida
  { id: 'S27', a: 2725, b: 2897, scene: AVW, transition: 'fade', props: [
      { ...RAISED({ span: 24, n: 20 }), pos: [-34, 0, 0] }, { type: 'zebra', pos: [-16, 0, 0], opts: { span: 24, n: 20, len: 3.6 } }, { type: 'semaforo', pos: [-18.8, 0.18, 12.6], p: { light: 'g' } }, { type: 'island', pos: [-16, 0, 0], opts: { len: 4.5, w: 1.8 } },
      { type: 'box', pos: [-4, 0.23, 13.8], opts: { size: [3, 0.1, 1.6], color: 0x1a1a1e } }, { type: 'box', pos: [-4, 0.7, 12.95], opts: { size: [3, 1.0, 0.08], color: 0xf2c230 } }, { type: 'box', pos: [-4, 0.7, 14.65], opts: { size: [3, 1.0, 0.08], color: 0xf2c230 } },
      { type: 'footbridge', pos: [14, 0, 0], opts: { road: 24, walk: 3.5 } }, traffic(24, 8, 8, ['car', 'truck', 'car', 'van'], { xmin: -130, xmax: 130 })],
    cam: { keys: [{ pos: [-30, 7, 22], look: [-34, 0, 0], fov: 45 }, { pos: [-12, 11, 28], look: [-16, 1, 0], fov: 45 }, { pos: [16, 14, 32], look: [14, 4, 0], fov: 45 }, { pos: [-6, 70, 58], look: [-6, 0, -4], fov: 45 }], fly: true, flyDir: [1, 0] } },
  // chega do outro lado (andando até nós)... e percebe que esqueceu a carteira
  { id: 'S28', a: 2898, b: 3003, scene: AV, transition: 'cut', actors: [ME([0.2, 0, -3.0], { walk: { path: [[0.2, -3.0], [0.2, -5.0]], speed: 1.3, at: 0 }, face: 'move', p: { eyes: 'dot', mouth: 'smile' },
      seq: [{ at: 0, anim: 'walk' }, { at: 1.5, anim: 'cheer', p: { mouth: 'grin', eyes: 'happy' } }, { at: sec(2898, 2966), anim: 'hold', p: { eyes: 'wide', mouth: 'flat', nod: 25, brow: 0.4 } }, { at: sec(2898, 2995), anim: 'cover', p: { eyes: 'wide', mouth: 'o', nod: 0, brow: 0.9 } }] })],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, { type: 'semaforo', pos: [2.8, 0.18, -4.6], rotY: 180, p: { light: 'r' } }, WALLET],
    cam: { shots: [{ t: 0, pos: [-2.0, 1.65, -8.9], look: [0.2, 1.4, -4.6], fov: 45, dof: 10, focus: [0.2, 1.6, -5] }, { t: 1.8, dur: 40, pos: [-1.3, 1.6, -7.7], look: [0.2, 1.5, -4.8], fov: 45, dof: 12, focus: [0.2, 1.7, -5] }] } },
  { id: 'S29', a: 3004, b: 3064, scene: AV, actors: [ME([0.2, 0, -5.0], { rotY: 180, back: true, anim: 'cover', p: { eyes: 'wide', mouth: 'o', brow: 0.9 } })], props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, WALLET, traffic(8, 7, 17)],
    cam: { keys: [{ pos: [0.5, 4, -1], look: [-0.7, 0.3, 5.7], fov: 45 }, { pos: [0.2, 1.4, 8.4], look: [-0.7, 0.25, 5.7], fov: 40 }, { pos: [-0.1, 1.0, 7.4], look: [-0.7, 0.25, 5.7], fov: 36 }], fly: true, flyDir: [0, 1] } },
];

// ---------- miniatura (fundo renderizado pelo motor; título vai no Estúdio de Miniaturas) ----------
// o instante do caminhão rasgando a sua frente (S14): você grande, de frente, assustado; caminhão vermelho no meio; terço de baixo limpo para o título
export const THUMB = { from: 'S14', at: 1.82,
  actors: { 0: { keys: undefined, pos: [0.3, 0, 3.95], face: 'cam', anim: 'brace', p: { eyes: 'wide', mouth: 'shout', brow: 0.9 } } },
  cam: { pos: [5.0, 1.15, 3.0], look: [-6.0, 1.8, 3.7], fov: 52, dof: 4, focus: [0.3, 1.9, 3.95] },
  camLandscape: { pos: [4.2, 1.5, 0.2], look: [-2.6, 1.5, 3.0], fov: 42 } };
