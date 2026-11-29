export const FPS = 30; export const TOTAL = 480; export const WORDS = []; export const KIT = 2;
export const STYLE = { sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12 };
export const HUD = { captions: false };
const lanes = [{ z: 2, dir: 1, n: 6, speed: 13, kinds: ['car', 'van', 'car', 'truck', 'hatch', 'bus'] }, { z: -2, dir: -1, n: 6, speed: 12, kinds: ['hatch', 'car', 'bus', 'car', 'van'] }];
export const SHOTS = [
  { id: 'rua', a: 0, b: 149, scene: { type: 'avenue', width: 8 }, actors: [{ type: 'boneco', pos: [0, 0, 5.2], walk: { path: [[0, 5.2], [0, -5.2]], speed: 1.3, at: 1.0 }, p: { mouth: 'grin' } }],
    props: [{ type: 'zebra', pos: [0, 0, 0], opts: { span: 8, n: 8, len: 3.2 } }, { type: 'traffic', pos: [0, 0, 0], opts: { lanes } }],
    cam: { shots: [{ t: 0, pos: [7, 5, 13], look: [0, 0.8, 0], fov: 45 }, { t: 2.5, dur: 30, pos: [5, 3, 10], look: [0, 1, 0], fov: 45 }] } },
  { id: 'carros', a: 150, b: 209, scene: { type: 'avenue', width: 8 }, props: [{ type: 'car', pos: [-3, 0, 2], rotY: 60, opts: { color: 0xe83a3a } }, { type: 'truck', pos: [4, 0, -1.6], rotY: -120 }, { type: 'bus', pos: [-6, 0, -2.2], rotY: 90, opts: {} }, { type: 'van', pos: [1.2, 0, 2.2], rotY: 30, opts: { color: 0xf2f2ee } }],
    cam: { from: { pos: [3, 2.6, 10], look: [-0.5, 1.0, 0], fov: 45 } } },
  { id: 'pedras', a: 210, b: 329, scene: { type: 'avenue', width: 8 }, props: [{ type: 'stones', pos: [0, 0, 0], opts: { n: 6, span: 8, r: 0.6 } }, { type: 'car', pos: [-30, 0, 2], rotY: 90, opts: { color: 0x2a6ae0 }, anim: (u, t) => ({ x: -18 + t * 7 }) }],
    cam: { from: { pos: [5, 1.4, 8], look: [-1, 0.6, 1.5], fov: 45 } } },
  { id: 'londres', a: 330, b: 389, scene: { type: 'london' }, actors: [{ type: 'boneco', pos: [1.5, 0, 6], opts: { hat: 'police' }, anim: 'hold', face: 'cam' }], props: [{ type: 'traffic', pos: [0, 0, 0], opts: { lanes: [{ z: 2.2, dir: 1, n: 3, speed: 4, kinds: ['cart', 'cab'] }] } }], fx: [{ type: 'smoke', at: 0, to: 2, pos: [-3, 0.2, 5], s: 0.8 }],
    cam: { from: { pos: [6, 3, 14], look: [0, 2, 2], fov: 45 } } },
  { id: 'pompeia', a: 390, b: 479, scene: { type: 'ancient', width: 4.2 }, actors: [{ type: 'boneco', pos: [-1, 0, 3], opts: { outfit: 'dress', shirt: 0xf0e8d8, hair: 'curly' }, face: 'cam' }], props: [{ type: 'stones', pos: [0, 0, 0], opts: { n: 3, span: 4.2, r: 0.42, color: 0xd8ccb0 } }], fx: [{ type: 'explosion', at: 1.5, pos: [3, 3, -3], s: 1 }],
    cam: { from: { pos: [6.5, 4.5, 9], look: [0, 0.8, 0], fov: 45 } } },
];
