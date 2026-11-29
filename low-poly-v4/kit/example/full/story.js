// Vitrine de 900 quadros (30 s): 6 trechos de 150 quadros mostrando os 6 modelos principais do motor low-poly-v4. Estrutura copiada do estilo, conteúdo próprio.
export const FPS = 30;
export const TOTAL = 900;
export const WORDS = [];
export const STYLE = { pixelScale: 3, levels: 32, dither: 0.55, bloom: 0.18, vignette: 0.15, upscale: 'linear' };
export const HUD = { handle: '@seucanal',
  title: [{ a: 4, b: 100, y: 8, size: 15, lines: ['HOW DOES A', 'JET ENGINE WORK?'] }],
  callouts: [{ a: 40, b: 140, x: 350, y: 70, head: 'COMPRESSOR', color: 'wh', lines: ['PRESSURE X8.2', 'TEMP 290C'] }, { a: 300, b: 440, x: 350, y: 70, head: 'GAS GENERATOR', color: 'or', lines: ['AN IGNITER LIGHTS A', 'SMALL BURNER...'] }],
  tele: [{ a: 450, b: 599, speed: [0, 7.8], alt: [0, 205], bar: [0, 0.7], sub: '0% OF ESCAPE SPEED', sub2: 'FUEL 100%' }],
  heads: [{ a: 460, b: 599, y: 48, size: 16, text: 'ORBIT!', color: 'gr', sub: ['7.8 KM/S: FALLING AROUND EARTH'] }],
  big: [{ a: 600, b: 749, from: 0, to: 500, x: 6, y: 8, size: 16, color: 'cy', unit: 'KM/H' }],
  dial: [{ a: 750, b: 899, from: 825, to: 6600, max: 7000 }],
  steps: [{ a: 750, b: 899, n: 1, text: 'FOUR STROKES', w: 80 }],
  tags: [{ a: 0, b: 299, text: 'REAL SPEED' }, { a: 300, b: 449, text: 'SLOW MOTION' }, { a: 600, b: 899, text: 'SLOW MOTION' }], counter: [{ a: 450, b: 460, text: 'T-2' }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 149, scene: { type: 'void' }, props: [{ type: 'jetEngine', pos: [0, 0, 0] }], p: { rps: 1.5 }, ease: 'inOut', cam: { from: { pos: [-12, 1, 6], look: [-4, 0, 0], fov: 48 }, to: { pos: [-2, 1.5, 7], look: [0, 0, 0], fov: 52 } } },
  { id: 'S2', a: 150, b: 299, scene: { type: 'dusk' }, props: [{ type: 'airliner', pos: [0, 2.2, 0], rotY: -18 }], p: { slow: 1 }, cam: { from: { pos: [-22, 4, 22], look: [0, 1.5, 2], fov: 46 }, to: { pos: [-6, 1.2, 16], look: [0, 1.0, 3], fov: 50 } } },
  { id: 'S3', a: 300, b: 449, scene: { type: 'void' }, props: [{ type: 'rocketEngine', pos: [0, 0, 0] }], p: { flame: 0.9, flowSpeed: 1 }, cam: { from: { pos: [0, 5, 16], look: [0, 3, 0], fov: 50 }, to: { pos: [0, 1.5, 9], look: [0, 0.5, 0], fov: 50 } } },
  { id: 'S4', a: 450, b: 599, scene: { type: 'space' }, props: [{ type: 'earth', pos: [0, -1, 0], opts: { r: 4 } }, { type: 'moon', pos: [8, 6, -12] }], cam: { from: { pos: [0, 0, 14], look: [0, -1, 0], fov: 50 }, to: { pos: [2, 1, 11], look: [0, -1, 0], fov: 50 } } },
  { id: 'S5', a: 600, b: 749, scene: { type: 'day' }, props: [{ type: 'guideway', pos: [-30, 6, 0], opts: { len: 60 } }, { type: 'maglev', pos: [-4, 7.2, 0] }], cam: { from: { pos: [-16, 9.5, 14], look: [-4, 7.5, 0], fov: 50 }, to: { pos: [-6, 8.5, 12], look: [-2, 7.5, 0], fov: 50 } } },
  { id: 'S6', a: 750, b: 899, scene: { type: 'void', bg: 0x1a2250 }, props: [{ type: 'carEngine', pos: [0, 0, 0] }], p: { rps: 13, slow: 0.1 }, cam: { from: { pos: [0, 2.5, 11], look: [0, 2, 0], fov: 48 }, to: { pos: [0, 2.6, 9], look: [0, 2, 0], fov: 48 } } },
];
