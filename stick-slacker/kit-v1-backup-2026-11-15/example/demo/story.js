// Demo (150 quadros) do motor stick-slacker: cabine de elevador com personagem em pânico, punch-in, medidor, faíscas e legenda.
export const FPS = 30;
export const TOTAL = 150;
export const WORDS = [{ w: 'Could', s: 0.1, e: 0.35 }, { w: 'you', s: 0.35, e: 0.5 }, { w: 'survive', s: 0.5, e: 0.95 }, { w: 'a', s: 1.0, e: 1.1 }, { w: 'falling', s: 1.1, e: 1.5 }, { w: 'elevator?', s: 1.5, e: 2.2 }, { w: 'Seven', s: 2.6, e: 3.0 }, { w: 'seconds.', s: 3.0, e: 3.7 }];
export const STYLE = { sat: 1.12, contrast: 1.05, bloom: 0.16, vignette: 0.24, dof: true, blur: 10 };
export const HUD = { numbers: [{ a: 80, b: 149, from: 0, to: 120, curve: 'out', label: 'MPH', y: 0.12, size: 140 }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 74, scene: 'elevator', transition: 'flash', captionY: 0.70, actors: [{ type: 'bean', opts: { tie: true }, pos: [0, 0, -0.2], anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.6, sweat: true, worry: true } }], props: [{ type: 'cup', pos: [0.55, 2.0, 0.1] }],
    cam: { from: { pos: [0, 1.4, 3.4], look: [0, 1.5, 0], fov: 46 }, to: { pos: [0, 1.5, 3.0], look: [0, 1.6, 0], fov: 46 }, punch: { at: 0.8 } } },
  { id: 'S2', a: 75, b: 149, scene: 'elevator', transition: 'whip', captionY: 0.24, actors: [{ type: 'bean', opts: { tie: true }, pos: [0, 0, -0.2], anim: 'stand', p: { eyes: 'lids', mouth: 'flat', blush: true } }], props: [{ type: 'gauge', pos: [0.7, 2.3, -1.1], p: { gauge: 0.85 } }],
    vfx: [{ type: 'sparks', at: 0.6, anchor: [-1.1, 2.6, -1.0], size: 1.2 }],
    cam: { from: { pos: [0, 1.9, 2.4], look: [0, 1.9, 0], fov: 40 }, slowPush: true } },
];
