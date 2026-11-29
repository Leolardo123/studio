// Exemplo mínimo do motor próprio. Copiado para <engine>/<slug>/web/story.js; reescreva SHOTS/WORDS conforme o roteiro.
export const FPS = 30;
export const TOTAL = 90;
export const STYLE = { pixelScale: 1 };
export const WORDS = [{ w: 'olá', s: 0.2, e: 0.7 }, { w: 'mundo', s: 0.8, e: 1.4 }];
export const SHOTS = [
  { id: 'S1', a: 0, b: 89, scene: { type: 'floor' }, actors: [{ id: 'a', type: 'dummy', pos: [0, 0, 0] }], props: [{ type: 'crate', pos: [1, 0.3, 0] }],
    cam: { from: { pos: [0, 1.4, 4], look: [0, 0.6, 0], fov: 50 }, to: { pos: [0, 1.2, 3], look: [0, 0.6, 0], fov: 46 } } },
];
