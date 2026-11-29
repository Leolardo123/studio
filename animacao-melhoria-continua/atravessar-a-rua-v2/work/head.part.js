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

