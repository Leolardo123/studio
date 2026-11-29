// Demo (150 quadros) do motor low-poly-v4: turbofan em corte com fluxos (0-74) e foguete em decolagem (75-149).
export const FPS = 30;
export const TOTAL = 150;
export const WORDS = [];
export const STYLE = { pixelScale: 3, levels: 32, dither: 0.55, bloom: 0.18, vignette: 0.15, upscale: 'linear' };
export const HUD = { handle: '@seucanal',
  title: [{ a: 4, b: 70, y: 8, size: 11, lines: ['HOW DOES A', 'JET ENGINE WORK?'] }],
  callouts: [{ a: 20, b: 74, x: 350, y: 60, head: 'FAN', color: 'wh', lines: ['PULLS IN A HUGE', 'GULP OF AIR'] }],
  tags: [{ a: 0, b: 149, text: 'REAL SPEED' }], counter: [{ a: 90, b: 149, text: 'T-2' }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 74, scene: { type: 'void' }, props: [{ type: 'jetEngine', pos: [0, 0, 0], rotZ: 0 }], p: { rps: 1.5 },
    cam: { from: { pos: [-12, 1, 6], look: [-4, 0, 0], fov: 48 }, to: { pos: [-2, 1.5, 7], look: [0, 0, 0], fov: 52 } } },
  { id: 'S2', a: 75, b: 149, scene: { type: 'pad' }, props: [{ type: 'pad', pos: [0, 0, 0] }, { type: 'rocket', pos: [0, 2.9, 0], p: { thrust: 0.8 } }, { type: 'tower', pos: [-3.2, 0, 0] }, { type: 'puffs', pos: [0, 0, 0], opts: { n: 22, spread: 5, r: 1.2 } }],
    cam: { from: { pos: [0, 4, 14], look: [0, 4, 0], fov: 46 }, to: { pos: [0, 5, 10], look: [0, 6, 0], fov: 50 } } },
];
