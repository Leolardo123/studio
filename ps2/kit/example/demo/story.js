// Exemplo mínimo do motor ps2. Copiado para ps2/<slug>/web/story.js; reescreva SHOTS/WORDS conforme o roteiro.
export const FPS = 30;
export const TOTAL = 150;
export const WATERMARK = '@seucanal';
export const STYLE = { pixelScale: 3 };
export const WORDS = [{ w: 'cat', s: 0.2, e: 0.7 }, { w: 'paws', s: 0.8, e: 1.4 }, { w: 'knead', s: 1.6, e: 2.2 }];
export const SHOTS = [
  { id: 'S1', a: 0, b: 59, scene: { type: 'room' },
    actors: [{ id: 'cat', type: 'cat', opts: { seed: 3 }, pos: [0, 0, 0.6], rotY: 160, anim: 'idle' }],
    cam: { from: { pos: [0.1, 0.45, 1.6], look: [0, 0.35, 0.6], fov: 62 }, to: { pos: [0.05, 0.4, 1.2], look: [0, 0.35, 0.6], fov: 60 } } },
  { id: 'S2', a: 60, b: 149, scene: { type: 'bedroom' },
    actors: [{ id: 'cat', type: 'cat', pos: [0, 0.5, -0.6], rotY: 180, anim: 'knead' }, { id: 'h', type: 'human', pos: [0, 0.4, -1.6], rotY: 0, anim: 'lieback', p: { emo: 'happy' } }],
    cam: { from: { pos: [1.2, 1.4, 1.2], look: [0, 0.5, -0.8], fov: 70 } } },
];
