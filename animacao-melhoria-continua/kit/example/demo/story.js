// Demo (150 quadros) do motor animacao-melhoria-continua: fazenda ensolarada, boneco, estufa montada com pop, rótulo 3D e pílula, termômetro.
export const FPS = 30;
export const TOTAL = 150;
const w = (t, s, d = 0.3, k) => ({ w: t, s, e: s + d, k });
export const WORDS = [w('Se', 0.1, 0.15), w('chover', 0.25, 0.4), w('granizo', 0.7, 0.5), w('a', 1.3, 0.1), w('plantação', 1.4, 0.6), w('morre.', 2.0, 0.5), w('Então', 2.8, 0.3), w('você', 3.1, 0.25), w('cobre', 3.35, 0.35), w('com', 3.7, 0.2), w('policarbonato.', 3.9, 0.8, true)];
export const STYLE = { sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12 };
export const HUD = { labels: [{ a: 100, b: 149, lines: ['COBERTURA DE', 'POLICARBONATO'], x: 0.42, y: 0.42 }], pills: [{ a: 60, b: 98, text: 'GRANIZO', dot: '#e83a3a', border: '#e83a3a', x: 0.5, y: 0.3 }], thermos: [{ a: 20, b: 149, from: 11, to: -2, frames: 60, curve: 'linear', mark: { value: 0, label: 'GEADA' }, x: 0.06, y: 0.05 }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 89, scene: 'farm', actors: [{ type: 'boneco', pos: [0.5, 0, 2], rotY: -20, anim: 'stand', p: { eyes: 'wide', mouth: 'o', brow: 0.5 }, seq: [{ at: 1.5, anim: 'cover' }] }], props: [{ type: 'cropRows', pos: [-3, 0, -2] }], cam: { from: { pos: [3, 2.2, 7.5], look: [0, 1.2, 0], fov: 45 }, to: { pos: [2.2, 1.9, 6.0], look: [0, 1.3, 0], fov: 45 } } },
  { id: 'S2', a: 90, b: 149, scene: 'farm', transition: 'cut', actors: [{ type: 'boneco', pos: [1.5, 0, 0], anim: 'wave', p: { eyes: 'dot', mouth: 'smile' } }], props: [{ type: 'cropRows', pos: [-3, 0, -2] }, { type: 'greenhouse', pos: [-0.6, 0, -2], at: 0.2, opts: { len: 9, w: 6.5 } }], cam: { from: { pos: [9, 9, 12], look: [0, 1, -2], fov: 45 }, to: { pos: [8, 8, 10.5], look: [0, 1, -2], fov: 45 } } },
];
