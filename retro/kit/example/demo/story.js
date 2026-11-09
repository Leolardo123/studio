// retro-crt-short example story (12 s). Copy to retro/<slug>/web/story.js and rewrite: SHOTS follow the voice (words.json),
// everything else is data/functions of the frame number f. Frames are inclusive; 30 fps; canvas 1080x1920 (internal 270x480).
import { camFromKeys } from './motion.js';

export const FPS = 30, TOTAL = 360, PIX = 4;
export const ANIM_STEP = 0;             // 0 = poses contínuas (padrão fluido); 10 = "de duas/três" pixel-art, só se o pedido for esse estilo
export const POSE_BLEND = 7;            // quadros de mistura entre poses (com overshoot leve)
export const MBLUR = 3;                 // motion blur por sub-quadros (1 = desliga)

// global CRT look; each shot may override with `crt`. See references/retro.md for every knob.
export const CRT = { curve: 0.008, scan: 0.1, mask: 0.05, chroma: 0.3, bloom: 0.15, noise: 0.015, vig: 0.1, roll: 0, levels: 32, dither: 0.3 };

// tin / tout = transition name (tvon tvoff dither wipe diag blocks mosaic iris glitch blinds static scan rain), tinF / toutF = frames
export const SHOTS = [
  { id: 'hook',   a: 0,   b: 89,  env: 'meadow', tin: 'tvon', tout: 'blocks', key: 0.5 },
  { id: 'trouble', a: 90,  b: 179, env: 'desert', tin: 'blocks', tout: 'glitch', crt: { glitch: 0.5, chroma: 2 } },
  { id: 'chase',  a: 180, b: 269, env: 'night',  tin: 'glitch', tout: 'iris', tcol: '#12002a' },
  { id: 'end',    a: 270, b: 359, env: 'arcade', tin: 'iris', tout: 'tvoff' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// characters: skin body legs hair accent, hat none|hair|cap|beanie|cone|horns|crown|helmet, head round|box|tall, torso box|cone|round, scale
export const CHARS = {
  hero: { skin: '#f5c9a0', body: '#d94a3c', legs: '#2f3f8f', hat: 'cap', accent: '#ffd93b' },
  wiz: { skin: '#e8b88a', body: '#5a3fa8', legs: '#2a1f5a', hat: 'cone', accent: '#7a5aff', head: 'tall', torso: 'cone', scale: 1.1 },
};

// cenários próprios (id -> env). Entram na aba Assets > Retro · Cenários (retro_bible.mjs save, automático no stills/master).
export const ENVS = { 'campina-demo': { name: 'Campina do demo', description: 'Campina com flores e nuvens.', preset: 'meadow' } };
// modelos próprios declarativos (id -> partes). Entram na aba Assets > Retro · Modelos 3D e valem como prop:'totem' em actorsAt.
export const MODELS = {
  totem: { name: 'Totem', description: 'Totem de três blocos com olhos brilhantes.', parts: [
    { shape: 'box', size: [0.7, 0.6, 0.7], pos: [0, 0.3, 0], color: '#8a5530', tex: 'wood' }, { shape: 'box', size: [0.6, 0.6, 0.6], pos: [0, 0.9, 0], color: '#a87442', tex: 'wood' },
    { shape: 'cone', size: [0.4, 0.5, 4], pos: [0, 1.45, 0], color: '#d94a3c' }, { shape: 'box', size: [0.12, 0.12, 0.05], pos: [-0.14, 0.95, 0.31], color: '#ffd93b', basic: true }, { shape: 'box', size: [0.12, 0.12, 0.05], pos: [0.14, 0.95, 0.31], color: '#ffd93b', basic: true }] },
};
const ramp = (f, a, b) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const CAMS = {
  hook: [{ f: 0, pos: [0, 1.5, 6], look: [0, 1.1, 0], fov: 38 }, { f: 89, pos: [0.8, 1.3, 3.2], look: [0, 1.15, 0], fov: 30 }],
  trouble: [{ f: 90, pos: [-4, 2, 6], look: [0, 1, 0], fov: 45 }, { f: 179, pos: [3, 1.2, 5], look: [0, 1, 0], fov: 40 }],
  chase: [{ f: 180, pos: [0, 2.4, 9], look: [0, 1, -2], fov: 42 }, { f: 269, pos: [3, 1.6, 4], look: [0, 1, -1], fov: 36 }],
  end: [{ f: 270, pos: [0, 1.3, 5], look: [0, 1.1, 0], fov: 34 }, { f: 359, pos: [0, 1.5, 3.4], look: [0, 1.2, 0], fov: 26 }],
};
export const camAt = (f) => { const s = shotAt(f); return { ...camFromKeys(CAMS[s.id], f, { creep: 0.0008, drift: 1 }), shake: s.id === 'trouble' && f > 130 && f < 142 ? 0.06 : 0 }; };

export const actorsAt = (f) => {
  const s = shotAt(f).id, t = f / FPS, A = [];
  if (s === 'hook') A.push({ id: 'hero', at: [0, 0, 0], rot: -20 + 20 * ramp(f, 0, 30), pose: f < 50 ? 'idle' : 'wave', t, face: f < 20 ? 'neutral' : f < 60 ? 'happy' : 'joy' });
  if (s === 'trouble') {
    const x = -1.5 + ramp(f, 90, 140) * 1.5;
    A.push({ id: 'hero', at: [x, 0, 0], rot: 90 * (1 - ramp(f, 90, 140)) + 0, pose: f < 140 ? 'walk' : 'shock', t, face: f < 130 ? 'smug' : f < 150 ? 'shocked' : 'terror' });
    A.push({ id: 'wiz', at: [2, 0, -1], rot: -60, pose: f > 150 ? 'cheer' : 'idle', t, face: f > 150 ? 'evil' : 'mischievous' });
    A.push({ id: 'tn', prop: 'tornado', at: [3.5, 0, -8], scale: 0.7, life: 0.05 + 0.7 * ramp(f, 90, 179) });   // tornado (vortex.js): life 0..1 = ciclo inteiro (nuvem desce, funil, toque no chão, maduro, desfaz); hurricane = ciclone em espiral
  }
  if (s === 'chase') {
    const p = ramp(f, 180, 269);
    A.push({ id: 'hero', at: [0, 0, 3 - p * 6], rot: 180, pose: 'run', t, face: 'scared' });
    A.push({ id: 'wiz', at: [0, 0, 6 - p * 6], rot: 180, pose: 'run', t, face: 'rage' });
  }
  if (s === 'end') {
    A.push({ id: 'hero', at: [0, 0, 0], rot: 0, pose: f < 330 ? 'dance' : 'cheer', t, face: f < 300 ? 'starstruck' : f < 340 ? 'excited' : 'hype' });
    A.push({ id: 'totem', prop: 'totem', at: [2.2, 0, -0.5], rot: -20 });
    for (let i = 0; i < 4; i++) A.push({ id: 'coin' + i, prop: 'coin', at: [-1.2 + i * 0.8, 0.6 + Math.sin(t * 3 + i) * 0.2, 1.4] });
  }
  return A;
};
export const fxAt = (f) => (f >= 150 && f < 180 ? [{ type: 'burst', at: [0, 1.2, 0], t: (f - 150) / 30, n: 24, color: ['#ff3fa0', '#ffd93b', '#3ff0ff'], size: 0.14, seed: 3 }] : f >= 300 ? [{ type: 'float', at: [0, 0, 0], t: f / FPS, n: 20, color: ['#ffd93b', '#3ff0ff'], spread: 5, rise: 4, size: 0.12 }] : []);
export const hudAt = (f) => {
  const H = [];
  if (f >= 4 && f < 70) H.push({ text: 'PLAYER 1', x: 8, y: 8, size: 10, color: '#ffd93b' });
  if (f >= 330) H.push({ text: 'YOU WIN!', x: 135, y: 200, size: 22, color: '#ffd93b', align: 'center', blink: 6 });
  return H;
};
