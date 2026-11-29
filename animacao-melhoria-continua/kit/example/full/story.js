// Verificação de 480 quadros do motor animacao-melhoria-continua: cada trecho reproduz uma janela medida (motion.md) para comparar pilha contra pilha.
export const FPS = 30;
export const TOTAL = 480;
const w = (t, s, d = 0.3, k) => ({ w: t, s, e: s + d, k });
export const WORDS = [w('Se', 0.1, 0.15), w('chover', 0.3, 0.35), w('granizo,', 0.7, 0.45), w('sem', 1.2, 0.15), w('comida.', 1.4, 0.5), w('Então', 2.3, 0.3), w('você', 2.6, 0.25), w('cobre', 2.9, 0.3), w('tudo', 3.2, 0.3), w('com', 3.5, 0.2), w('policarbonato.', 3.7, 0.8, true),
  w('A', 5.2, 0.1), w('temperatura', 5.3, 0.6), w('cai', 5.95, 0.3), w('demais.', 6.3, 0.5), w('Esse', 8.2, 0.3), w('é', 8.5, 0.15), w('o', 8.65, 0.1), w('motor.', 8.8, 0.5, true), w('O', 10.2, 0.1), w('fio', 10.3, 0.3), w('esquenta', 10.6, 0.5), w('e', 11.1, 0.1), w('brilha.', 11.2, 0.5)];
export const STYLE = { sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12 };
export const HUD = {
  pills: [{ a: 20, b: 56, text: 'GRANIZO', dot: '#e83a3a', border: '#e83a3a', x: 0.5, y: 0.3 }, { a: 300, b: 359, text: 'TRAVOU!', dot: '#2ab060', border: '#2ab060', x: 0.5, y: 0.32 }],
  labels: [{ a: 110, b: 149, lines: ['COBERTURA DE', 'POLICARBONATO'], x: 0.45, y: 0.3 }],
  thermos: [{ a: 150, b: 239, steps: [[150, 11], [163, 6], [176, 0], [189, -2]], mark: { value: 0, label: 'GEADA' }, x: 0.06, y: 0.05 }],
  bubbles: [{ a: 360, b: 419, lines: ['Você chama isso', 'de esquentar?'], x: 0.55, y: 0.33 }],
  highlights: [{ a: 300, b: 359, x: 0.5, y: 0.5, w: 0.45, h: 0.2, rot: -8 }], arrows: [{ a: 300, b: 359, x: 0.22, y: 0.5, dir: 0 }, { a: 300, b: 359, x: 0.78, y: 0.5, dir: 180 }],
  bars: [{ a: 420, b: 479, fillAt: 432, title: '5% BETUME', inner: '95% AGREGADOS', sub: 'AREIA · PEDRA · PÓ', y: 0.12 }],
  panels: [{ a: 300, b: 359, y: 0.82, items: [{ label: 'ALTURA', unit: 'metros', color: '#5ae8a0', from: 49, to: 13, curve: 'in' }, { label: 'VELOCIDADE', unit: 'km/h', color: '#ffd23c', from: 22, to: 95, curve: 'linear' }] }],
};
export const SHOTS = [
  { id: 'S1', a: 0, b: 89, scene: 'farm', actors: [{ type: 'boneco', pos: [0.4, 0, 2.2], rotY: -15, anim: 'stand', p: { eyes: 'wide', mouth: 'o', brow: 0.5 }, seq: [{ at: 1.6, anim: 'cover' }] }], props: [{ type: 'cropRows', pos: [-3, 0, -2] }], cam: { from: { pos: [2.6, 2.0, 7.2], look: [0, 1.3, 0], fov: 45 }, to: { pos: [2.0, 1.9, 6.0], look: [0, 1.4, 0], fov: 45 } } },
  { id: 'S2', a: 90, b: 149, scene: 'farm', actors: [{ type: 'boneco', pos: [1.5, 0, 0], anim: 'wave', p: { eyes: 'dot', mouth: 'smile' } }], props: [{ type: 'cropRows', pos: [-3, 0, -2] }, { type: 'greenhouse', pos: [-0.6, 0, -2], at: 0.3, opts: { len: 9, w: 6.5 } }], cam: { from: { pos: [2, 20, 14], look: [0, 0, -2], fov: 45 }, to: { pos: [8, 8, 10.5], look: [0, 1, -2], fov: 45 }, fly: true } },
  { id: 'S3', a: 150, b: 239, scene: 'farm', transition: 'cut', light: { sky: 0x5a6aa8, hemiI: 0.6, sunI: 0.8 }, actors: [{ type: 'boneco', pos: [0.4, 0, 1.5], anim: 'cover', p: { eyes: 'closed', mouth: 'sad' } }], props: [{ type: 'greenhouse', pos: [0, 0, -1], opts: { len: 9, w: 6.5 } }], cam: { from: { pos: [1.5, 1.8, 6], look: [0, 1.4, 0], fov: 45 } } },
  { id: 'S3b', a: 240, b: 299, scene: 'field', transition: 'rewind', props: [{ type: 'pad', pos: [0, 0, 0] }, { type: 'rocketBox', pos: [0, 0.08, 0], opts: { tanks: true }, blink: { part: 'nozzle', at: 0.3 } }], cam: { from: { pos: [0, 2.4, 5.5], look: [0, 1.6, 0], fov: 45 } } },
  { id: 'S4', a: 300, b: 359, scene: 'street', actors: [{ type: 'boneco', opts: { hat: 'hard' }, pos: [2.4, 0, 2], anim: 'point', p: { eyes: 'dot', mouth: 'grin' } }], props: [{ type: 'roller', pos: [-0.5, 0, -3] }], cam: { from: { pos: [0, 6, 10], look: [0, 0.5, -2], fov: 45 }, to: { pos: [0, 5, 8.5], look: [0, 0.5, -2], fov: 45 } } },
  { id: 'S5', a: 360, b: 419, scene: 'room', transition: 'fade', props: [{ type: 'bulb', pos: [0, 1.58, -0.8], p: { glow: 0.8 } }, { type: 'steelWool', pos: [-1.2, 1.6, -0.6], opts: { hot: true } }], cam: { from: { pos: [0, 2.6, 3.2], look: [0, 2.2, -0.8], fov: 45 }, to: { pos: [0, 2.5, 2.6], look: [0, 2.3, -0.8], fov: 45 } } },
  { id: 'S6', a: 420, b: 479, scene: 'street', transition: 'blur', props: [{ type: 'layers', pos: [0, 0, -4] }], actors: [{ type: 'boneco', opts: { hat: 'hard' }, pos: [-1.6, 0.0, 1.5], anim: 'hold' }], cam: { from: { pos: [0, 2.5, 7], look: [0, 1.2, -3], fov: 45 } } },
];
