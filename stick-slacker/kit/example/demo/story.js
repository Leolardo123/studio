// Demo (240 quadros) do motor stick-slacker v3: gancho com pânico na cabine, corrida no lago com respingo, explicação com carimbo.
export const FPS = 30;
export const TOTAL = 240;
export const WORDS = [{ w: 'Could', s: 0.1, e: 0.35 }, { w: 'you', s: 0.35, e: 0.5 }, { w: 'survive', s: 0.5, e: 0.95 }, { w: 'a', s: 1.0, e: 1.1 }, { w: 'falling', s: 1.1, e: 1.5 }, { w: 'elevator?', s: 1.5, e: 2.2 },
  { w: 'Most', s: 2.7, e: 3.0 }, { w: 'people', s: 3.0, e: 3.4 }, { w: 'just', s: 3.4, e: 3.7 }, { w: 'run.', s: 3.7, e: 4.2 }, { w: 'Wrong', s: 5.4, e: 5.8 }, { w: 'move.', s: 5.8, e: 6.3 }, { w: '120', s: 6.6, e: 7.2 }, { w: 'mph.', s: 7.2, e: 7.8 }];
export const STYLE = { bloom: 0.22, vignette: 0.16, progress: true };
export const HUD = {
  numbers: [{ a: 195, b: 239, from: 0, to: 120, frames: 30, curve: 'out', label: 'MPH', y: 0.14, size: 150 }],
  stamps: [{ a: 162, b: 192, text: 'WRONG', y: 0.2 }],
};
const ZE = { tie: true, hair: 'tuft' };
export const SHOTS = [
  { id: 'S1', a: 0, b: 79, scene: 'elevator', p: { rumble: 1 }, speed: { dir: 'up', alpha: 0.35 },
    actors: [{ type: 'bean', opts: { ...ZE, hold: { R: 'cup' } }, pos: [0, 0, -0.2], anim: 'stand', p: { eyes: 'lids', mouth: 'flat' }, seq: [{ at: 0.5, anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: 0.4, sweat: true, worry: true } }] }],
    props: [{ type: 'gauge', pos: [0, 2.3, -1.1], opts: { label: 'FLOOR' }, p: { gauge: 0.9 } }],
    vfx: [{ type: 'shock', at: 0.5, anchor: { actor: 0, name: 'face' } }, { type: 'sparks', at: 0.6, repeat: 0.5, anchor: [-1.2, 2.7, -1.0], size: 1.4 }],
    hitstop: [{ at: 0.5, frames: 3 }], bgBlur: [{ at: 0.4, blur: 0 }, { at: 0.8, blur: 7 }], out: 'whip', outDir: 'right',
    cam: { from: { pos: [0, 1.5, 3.9], look: [0, 1.4, 0], fov: 46 }, punch: { at: 0.5 }, impacts: [{ at: 0.5, amp: 0.06 }], shake: 0.012 } },
  { id: 'S2', a: 80, b: 159, scene: 'lago', transition: 'whip', whipDir: 'right', out: 'zoomIn', speed: { dir: 'left', alpha: 0.3 },
    actors: [{ type: 'bean', opts: ZE, pos: [-3.5, 0, 6], move: [2.5, 0, 6], ease: 'linear', anim: 'run', p: { eyes: 'squint', mouth: 'grin', brow: 0.6, sweat: true } }, { type: 'lizard', pos: [-5.5, 0, 4.5], move: [5, 0, 4.5], ease: 'linear', scale: 1.1 }],
    vfx: [{ type: 'splash', at: 0.2, repeat: 0.3, anchor: { actor: 1, name: 'feet' }, size: 0.6 }, { type: 'dust', at: 0.1, repeat: 0.3, anchor: { actor: 0, name: 'feet' }, size: 0.8 }],
    cam: { from: { pos: [-3, 1.5, 12], look: [-3, 1.1, 6], fov: 44 }, follow: { actor: 0, y: 1.1, truck: 1 }, orbit: { deg: 14 } } },   // a câmera acompanha o Zé: fundo borra, ele fica nítido
  { id: 'S3', a: 160, b: 239, scene: 'warm', transition: 'flash', bgBlur: 0,
    actors: [{ type: 'bean', opts: ZE, pos: [-0.7, 0, 0], anim: 'facepalm', p: { eyes: 'closed', mouth: 'frown' }, enter: 'drop', seq: [{ at: 1.2, anim: 'shrug', p: { eyes: 'big', mouth: 'o', brow: -0.3 } }], deform: [{ at: 1.2, type: 'stretch' }] }, { type: 'bean', opts: { outfit: 'black', hat: 'top', beard: true, hair: 'brown' }, pos: [0.8, 0, 0], anim: 'point', p: { eyes: 'dot', mouth: 'smirk', brow: 0.3, turn: -0.5 }, enter: 'right', enterAt: 0.3, talk: true }],
    vfx: [{ type: 'dust', at: 0.3, anchor: { actor: 0, name: 'feet' } }, { type: 'impact', at: 0.3, anchor: { actor: 0, name: 'feet' }, size: 0.8 }],
    cam: { from: { pos: [0, 1.3, 6], look: [0, 1.1, 0], fov: 44 }, impacts: [{ at: 0.3 }], zoom: [{ at: 1.2, to: 1.3, frames: 8 }] } },
];
