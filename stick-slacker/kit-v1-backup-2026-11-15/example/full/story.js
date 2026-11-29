// Vitrine/verificação de 390 quadros do motor stick-slacker: cada trecho reproduz uma janela medida (motion.md) para comparar pilha contra pilha.
export const FPS = 30;
export const TOTAL = 390;
const w = (t, s, d = 0.3) => ({ w: t, s, e: s + d });
export const WORDS = [w('Could', 0.1), w('you', 0.4), w('survive', 0.6, 0.4), w('a', 1.1, 0.1), w('falling', 1.2, 0.35), w('elevator?', 1.55, 0.5), w('The', 2.3, 0.15), w('keeper', 2.45, 0.35), w('caught', 2.9, 0.4), w('it.', 3.3, 0.3),
  w('It', 4.2, 0.15), w('starts', 4.35, 0.35), w('as', 4.7, 0.15), w('thin', 4.9, 0.3), w('strips.', 5.2, 0.5), w('Glass', 7.1, 0.35), w('sword.', 7.45, 0.5), w('At', 9.1, 0.15), w('sunrise,', 9.25, 0.6), w('it', 10.0, 0.15), w('charges.', 10.15, 0.6)];
export const STYLE = { sat: 1.12, contrast: 1.05, bloom: 0.16, vignette: 0.24, dof: true, blur: 10 };
export const HUD = {
  boxes: [{ a: 126, b: 205, x: 0.5, y: 0.08, lines: [{ t: 'COLOURS AS THEY LOOK', s: 34 }, { t: 'AFTER ETCHING', s: 34 }] }],
  labels: [{ a: 160, b: 205, x: 0.3, y: 0.62, lines: ['HARD', 'EDGE'], target: { prop: 0, name: 'tip' } }],
  numbers: [{ a: 135, b: 205, from: 0, to: 7, frames: 70, curve: 'out', label: 'LAYERS', y: 0.8, size: 120 }],
  titles: [{ a: 210, b: 269, text: 'GLASS SWORD', sub: 'MEXICO, 1519', y: 0.07 }],
  counters: [{ a: 270, b: 329, n: 3, last: '?', steps: [285] }],
  cards: [{ a: 330, b: 389, lines: [{ t: 'BETTY LOU OLIVER', s: 60 }, { t: '1945', s: 80, rule: true }, { t: '75 FLOORS', s: 66 }, { t: 'SURVIVED', s: 66 }] }],
};
export const SHOTS = [
  { id: 'S1', a: 0, b: 59, scene: 'elevator', transition: 'flash', actors: [{ type: 'bean', opts: { tie: true }, pos: [0, 0, -0.2], anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.6, sweat: true, worry: true } }], props: [{ type: 'cup', pos: [0.55, 2.0, 0.1] }], cam: { from: { pos: [0, 1.4, 3.6], look: [0, 1.5, 0], fov: 46 }, to: { pos: [0, 1.5, 3.2], look: [0, 1.6, 0], fov: 46 }, shake: 0.03 } },
  { id: 'S2', a: 60, b: 119, scene: 'elevator', captionY: 0.24, actors: [{ type: 'bean', opts: { tie: true }, pos: [0, 0, -0.2], anim: 'stand', p: { eyes: 'dot', mouth: 'flat', brow: -0.3 } }], cam: { from: { pos: [0, 1.6, 4.2], look: [0, 1.8, 0], fov: 44 }, punch: { at: 0.0 } } },
  { id: 'S3', a: 120, b: 209, scene: 'blueprint', captionY: 0.70, props: [{ type: 'strip', pos: [0, 4, 0], move: [0, 1.4, 0], ease: 'out', u0: 0.10, u1: 0.23, opts: { color: 0xe8eaf2 } }, { type: 'strip', pos: [0, 4, 0], move: [0, 1.15, 0], ease: 'out', u0: 0.3, u1: 0.43, opts: { color: 0x8a90a8 } }, { type: 'strip', pos: [0.2, 0.9, 0], move: [0, 0.9, 0], ease: 'out', u0: 0.6, u1: 0.63, opts: { color: 0xe8eaf2 } }, { type: 'strip', pos: [0, 0.65, 0], opts: { color: 0x8a90a8 } }],
    cam: { from: { pos: [0, 1.0, 5.2], look: [0, 1.0, 0], fov: 40 } } },
  { id: 'S4', a: 210, b: 269, scene: 'bonfire', transition: 'whip', actors: [], props: [{ type: 'fireWall', pos: [0, 0, -3] }, { type: 'obsidianSword', pos: [0, 0.6, 1.2], rotZ: -25, opts: { len: 1.2 } }], vfx: [{ type: 'glint', at: 0.6, anchor: { prop: 1, name: 'edge' }, size: 1.2 }, { type: 'sparks', at: 1.2, anchor: { prop: 1, name: 'tip' } }], cam: { from: { pos: [0.3, 1.3, 4.0], look: [0.2, 1.2, 0.5], fov: 42 }, to: { pos: [0.1, 1.3, 3.4], look: [0.2, 1.2, 0.5], fov: 42 } } },
  { id: 'S5', a: 270, b: 329, scene: 'sunset', captionY: 0.70, props: [{ type: 'rider', pos: [-3, 0, 0], move: [1.5, 0, 0], ease: 'linear', p: { gallop: 1 } }], dof: { off: true }, cam: { from: { pos: [0, 1.6, 9], look: [0, 1.8, 0], fov: 42 } } },
  { id: 'S6', a: 330, b: 389, scene: 'card', cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 } } },
];
