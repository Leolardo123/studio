// Demo (150 quadros) do motor motivational-histories: cozinha à noite, boneco com contorno laranja de raiva e termômetro, legenda em balão.
export const FPS = 30;
export const TOTAL = 150;
export const WORDS = [];
export const STYLE = { vignette: 0.55, grain: 0.04, dof: true, blur: 7, grade: { tint: '#dfe6ff' } };
export const HUD = {
  thermo: [{ a: 20, b: 149, anchor: { actor: 1, name: 'head' }, dx: 130, dy: 30, from: 0.2, to: 0.85 }],
  subs: [{ a: 30, b: 140, text: 'Look what you did!', color: '#ff9a3c', anchor: { actor: 1, name: 'head' }, dx: -20, dy: -70 }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 149, scene: 'kitchen', dof: { focus: 4.2, range: 2.5 },
    actors: [{ type: 'stick', opts: { scale: 0.7, goggles: true }, pos: [-1.0, 0.0, -0.3], anim: 'desk', seq: [{ at: 1.5, anim: 'slump' }] }, { type: 'stick', opts: { clothes: 0x15151a }, pos: [0.6, 0, -0.8], anim: 'stand', seq: [{ at: 1.0, anim: 'hip', p: { glow: 0xff8a2a, brow: -1 } }] }],
    props: [{ type: 'box', pos: [-0.2, 1.0, -2.3], opts: { size: [0.15, 0.25, 0.15], color: 0xcc9a60 } }],
    cam: { from: { pos: [0.2, 1.6, 4.4], look: [-0.1, 1.5, -0.8], fov: 30 }, to: { pos: [0.4, 1.8, 3.2], look: [0.5, 1.8, -0.9], fov: 28 } } },
];
