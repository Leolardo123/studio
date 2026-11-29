// Vitrine de 810 quadros (27 s) do motor motivational-histories: cartão de citação, cozinha (raiva), loja (calma), celular, quadra, quarto, rua à noite, campo, cartão final.
export const FPS = 30;
export const TOTAL = 810;
export const WORDS = [];
export const STYLE = { vignette: 0.55, grain: 0.04, dof: true, blur: 7, maxBlur: 1, grade: { tint: '#e4e8ff' } };
const S = (s) => Math.round(s * FPS);
export const HUD = {
  cards: [{ a: 0, b: 89, kind: 'quote', lines: ['A vida está cheia de coisas', 'que nos deixam com raiva.'] }, { a: 720, b: 809, kind: 'title', lines: ['1 MINUTO'], sub: 'Comece. Veja aonde isso leva você.' }],
  thermo: [{ a: 100, b: 179, anchor: { actor: 1, name: 'head' }, dx: 130, dy: 30, from: 0.2, to: 0.9 }],
  subs: [{ a: 110, b: 175, text: 'Olha o que você fez!', color: '#ff9a3c', anchor: { actor: 1, name: 'head' }, dy: -80 }, { a: 190, b: 265, text: 'Só um minuto. Em qualquer lugar.', lines: ['Só um minuto.', 'Em qualquer lugar.'], color: '#ffffff', x: 0.5, y: 0.14 }, { a: 450, b: 520, text: 'Já tive minha hora.', color: '#7ab4ff', anchor: { actor: 0, name: 'head' }, dy: -80 }],
  clocks: [{ a: 540, b: 629, text: '2:14 AM', x: 0.08, y: 0.16, size: 60 }] };
export const SHOTS = [
  { id: 'S0', a: 0, b: 89, scene: 'void', cam: { from: { pos: [0, 1, 6], look: [0, 1, 0], fov: 30 } } },
  { id: 'S1', a: 90, b: 179, scene: 'kitchen', actors: [{ type: 'stick', opts: { scale: 0.7, goggles: true }, pos: [-1.0, 0, -0.3], anim: 'desk' }, { type: 'stick', pos: [0.6, 0, -0.8], anim: 'stand', seq: [{ at: 0.8, anim: 'hip', p: { glow: 0xff8a2a, brow: -1 } }] }],
    cam: { from: { pos: [0.2, 1.6, 4.4], look: [-0.1, 1.5, -0.8], fov: 30 }, to: { pos: [0.4, 1.8, 3.2], look: [0.5, 1.8, -0.9], fov: 28 } } },
  { id: 'S2', a: 180, b: 269, scene: 'store', light: { amb: 0xdfe6f0, ambI: 1.0, key: 0xffffff, keyI: 1.0 }, actors: [{ type: 'stick', opts: { ponytail: true, headband: 0xf2f2f2 }, pos: [0.4, 0, -2.1], anim: 'stand' }, { type: 'stick', pos: [-1.9, 0, 0.6], rotY: 20, anim: 'stand', p: { blink: 0 } }], props: [{ type: 'shoebox', pos: [-0.3, 1.1, -1.7] }],
    dof: { focus: 4.6, range: 2 }, grade: { tint: '#f4f4f8' }, cam: { from: { pos: [0.5, 1.7, 3.4], look: [0.3, 1.5, -2], fov: 30 }, to: { pos: [0.4, 1.7, 2.8], look: [0.3, 1.5, -2], fov: 28 } } },
  { id: 'S3', a: 270, b: 359, scene: 'void', bg: 0x1a1d2c, props: [{ type: 'phone', pos: [0, 0, 0], opts: { time: '5:30', sub: 'CORRER 1 MIN', btn: 'ADIAR' } }], dof: { off: true }, cam: { from: { pos: [0, 0.1, 1.6], look: [0, 0, 0], fov: 30 }, to: { pos: [0, 0.05, 1.2], look: [0, 0, 0], fov: 30 } } },
  { id: 'S4', a: 360, b: 449, scene: 'gym', actors: [{ type: 'stick', opts: { cap: 0xb4232f }, pos: [-1.2, 0, -1], anim: 'run' }, { type: 'stick', opts: { headband: 0xc42a3a, clothes: 0x9a9aa4 }, pos: [1.0, 0, -0.4], anim: 'point', rotY: -25 }],
    grade: { tint: '#fff2e0' }, light: { amb: 0xffe8d0, ambI: 0.9 }, cam: { from: { pos: [-0.5, 1.5, 5.2], look: [0, 1.3, -0.6], fov: 32 }, to: { pos: [0.2, 1.4, 4.2], look: [0.2, 1.4, -0.6], fov: 30 } } },
  { id: 'S5', a: 450, b: 539, scene: 'bedroom', actors: [{ type: 'stick', opts: { clothes: 0xb4232f }, pos: [-1.6, 0.75, -0.2], anim: 'lie', rotY: 90 }], props: [{ type: 'phone', pos: [-1.0, 1.2, 0.3], rotY: 30, opts: { time: '2:06', sub: '', btn: '' } }],
    grade: { tint: '#cfd8ff' }, cam: { from: { pos: [1.5, 1.8, 4.6], look: [-1.2, 0.8, -0.2], fov: 32 }, to: { pos: [0.5, 1.5, 3.8], look: [-1.3, 0.8, -0.2], fov: 30 } } },
  { id: 'S6', a: 540, b: 629, scene: 'street', actors: [{ type: 'stick', opts: { clothes: 0xe8b020 }, pos: [-2, 0, 0.5], move: [1.5, 0, 0.5], anim: 'walk' }], dof: { focus: 5, range: 3 }, grade: { tint: '#cfd6ff' }, cam: { from: { pos: [0.5, 1.2, 6], look: [-0.5, 1.2, 0.5], fov: 32 }, to: { pos: [0.8, 1.3, 5.2], look: [0.2, 1.2, 0.5], fov: 32 } } },
  { id: 'S7', a: 630, b: 719, scene: 'meadow', actors: [{ type: 'stick', pos: [0, 0, 0], anim: 'walk', move: [0, 0, -14], ease: 'linear', rotY: 180 }], dof: { focus: 9, range: 8 }, grade: { tint: '#fff8ec' }, light: { amb: 0xfff0d8, ambI: 1.0, key: 0xfff4e0, keyI: 1.4 }, cam: { from: { pos: [0.4, 1.5, 4.5], look: [0, 1.2, -6], fov: 40 }, to: { pos: [0.8, 3.5, 6.5], look: [0, 1, -10], fov: 42 } } },
  { id: 'S8', a: 720, b: 809, scene: 'void', cam: { from: { pos: [0, 1, 6], look: [0, 1, 0], fov: 30 } } },
];
