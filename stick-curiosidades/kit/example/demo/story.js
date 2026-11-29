// Demo (150 quadros) do motor stick-curiosidades: goleiro de cartum no estádio com caixa de informação e legenda palavra a palavra.
export const FPS = 30;
export const TOTAL = 150;
export const WORDS = [{ w: 'This', s: 0.1, e: 0.4 }, { w: 'ball', s: 0.4, e: 0.8 }, { w: 'is', s: 0.8, e: 1.0 }, { w: 'going', s: 1.0, e: 1.4 }, { w: 'faster', s: 1.4, e: 1.9 }, { w: 'than', s: 1.9, e: 2.2 }, { w: 'sound.', s: 2.2, e: 2.8 }];
export const STYLE = { sat: 1.12, contrast: 1.04, bloom: 0.1, vignette: 0.22, dof: true, blur: 12 };
export const HUD = { boxes: [{ a: 20, b: 140, x: 0.5, y: 0.5, lines: [{ t: 'FASTER THAN', c: '#fff', s: 34 }, { t: 'SOUND', c: '#ffd23c', s: 52 }] }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 149, scene: 'stadium', dof: { focus: 5, range: 5 },
    actors: [{ type: 'stick', opts: { shirt: 0xf08a2a, shorts: 0x14141c, gloves: 0xc8e040, cap: 0x4a4a52, socks: 0xf0c030 }, pos: [0, 0, 0], anim: 'ready', p: { eyes: 'wide', mouth: 'open', brow: 0.6 } }, { type: 'stick', opts: { shirt: 0x2a4fb8, shorts: 0xf4f4f6, hair: 'black', number: 9 }, pos: [-1.4, 0, 4], rotY: 160, anim: 'kick', p: { eyes: 'dot', mouth: 'grit', brow: -0.6 } }],
    props: [{ type: 'football', pos: [-0.9, 0.12, 3.2], move: [0.2, 1.0, 0.5], opts: { r: 0.14 } }, { type: 'goal', pos: [0, 0, -2.4] }],
    cam: { from: { pos: [1.2, 1.3, 5.6], look: [0, 1.2, 0], fov: 36 }, to: { pos: [0.6, 1.3, 4.0], look: [0, 1.3, 0], fov: 34 } } },
];
