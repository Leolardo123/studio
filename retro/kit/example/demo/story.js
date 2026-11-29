// retro-crt-short example story (12 s). Copy to retro/<slug>/web/story.js and rewrite: SHOTS follow the voice (words.json),
// everything else is data/functions of the frame number f. Frames are inclusive; 30 fps; canvas 1080x1920 (internal 360x640 with PIX = 3).
// Mostra o kit "vasto": cenários com relevo e horizonte, personagens PS1, partículas 2D (fxAt) e efeitos que explicam (explainAt).
import { camShots } from './motion.js';

export const KIT = 2;                    // versão do kit: 2 = presets vastos (relevo, horizonte, lugares). Sem esta linha o motor usa os presets antigos.
export const FPS = 30, TOTAL = 360, PIX = 3;   // PIX 3 = 360x640 (padrão). HUD e explainAt usam pixels dessa resolução (ou n:[0..1, 0..1]).
export const ANIM_STEP = 0;             // 0 = poses contínuas (padrão fluido); 10 = "de duas/três" pixel-art, só se o pedido for esse estilo
export const POSE_BLEND = 7;            // quadros de mistura entre poses (com overshoot leve)
export const MBLUR = 3;                 // motion blur por sub-quadros (1 = desliga)

// global CRT look; each shot may override with `crt`. See references/retro.md for every knob.
export const CRT = { curve: 0.008, scan: 0.1, mask: 0.05, chroma: 0.3, bloom: 0.15, noise: 0.015, vig: 0.1, roll: 0, levels: 32, dither: 0.3 };

// cenários próprios (id -> env). Um env herda um preset e sobrescreve o que quiser: terrain, backdrop, layout, time, weather, props, fx...
// Entram na aba Assets > Retro · Cenários (retro_bible.mjs save, automático no stills/master).
export const ENVS = {
  'vila-demo': { name: 'Vila do demo', description: 'Vila entre colinas, com floresta e serra ao fundo.', preset: 'village' },
  'cidade-entardecer': { name: 'Cidade ao entardecer', description: 'Rua comercial ao pôr do sol.', preset: 'city', time: 'dusk' },
  'vulcao-demo': { name: 'Vulcão do demo', description: 'Campo de basalto com vulcão ativo.', preset: 'volcano' },
};
// tin / tout = transition name (tvon tvoff dither wipe diag blocks mosaic iris glitch blinds static scan rain), tinF / toutF = frames
export const SHOTS = [
  { id: 'hook',    a: 0,   b: 89,  env: ENVS['vila-demo'],         tin: 'tvon',   tout: 'blocks', key: 0.6 },
  { id: 'city',    a: 90,  b: 179, env: ENVS['cidade-entardecer'], tin: 'blocks', tout: 'wipe',   key: 0.7 },
  { id: 'volcano', a: 180, b: 269, env: ENVS['vulcao-demo'],       tin: 'wipe',   tout: 'iris',   tcol: '#1a0a12', key: 0.7 },
  { id: 'end',     a: 270, b: 359, env: 'arcade',                  tin: 'iris',   tout: 'tvoff' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// personagens PS1: skin body legs hair accent shoes, build slim|average|strong|chubby|kid, outfit, hairStyle, hat, accessories (catálogo em references/retro.md)
export const CHARS = {
  hero: { skin: '#f5c9a0', body: '#d94a3c', legs: '#2f3f8f', hat: 'cap', accent: '#ffd93b', hair: '#5a3418' },
  sci: { skin: '#c98a5a', outfit: 'labcoat', body: '#3f8a6a', legs: '#30343c', hairStyle: 'bun', hair: '#3a2418', accessories: ['glasses'] },
};
// modelos próprios declarativos (id -> partes). Entram na aba Assets > Retro · Modelos 3D e valem como prop:'totem' em actorsAt.
export const MODELS = {
  totem: { name: 'Totem', description: 'Totem de três blocos com olhos brilhantes.', parts: [
    { shape: 'box', size: [0.7, 0.6, 0.7], pos: [0, 0.3, 0], color: '#8a5530', tex: 'wood' }, { shape: 'box', size: [0.6, 0.6, 0.6], pos: [0, 0.9, 0], color: '#a87442', tex: 'wood' },
    { shape: 'cone', size: [0.4, 0.5, 4], pos: [0, 1.45, 0], color: '#d94a3c' }, { shape: 'box', size: [0.12, 0.12, 0.05], pos: [-0.14, 0.95, 0.31], color: '#ffd93b', basic: true }, { shape: 'box', size: [0.12, 0.12, 0.05], pos: [0.14, 0.95, 0.31], color: '#ffd93b', basic: true }] },
};
const ramp = (f, a, b) => Math.max(0, Math.min(1, (f - a) / (b - a)));
// câmera (gramática cartoon, motion.js camShots): enquadramentos-chave; glide suave de 18-40 quadros centrado na palavra (at),
// corte seco para reenquadramento grande (cut), push-in contínuo nos holds (push; punch na palavra forte), roll só em ênfase.
// Foco: dof > 0 desfoca o fundo atrás de focus (padrão = look). Use em CU/MS (10-16); planos gerais ficam nítidos (dof 0).
// SEM shake/kicks (só com "cameraShake": true no episode.json); impacto se mostra com fx (shockwave, dust) e som.
const eyes = (x, z) => [x, 1.45, z];
const CAMS = {
  hook: [
    { f: 0, pos: [0.4, 1.7, 6.4], look: [0, 1.25, 0], fov: 40, push: 0.002 },                                       // plano geral da vila
    { at: 45, dur: 30, pos: [0.9, 1.55, 3.6], look: [0, 1.35, 0], fov: 34, dof: 12, focus: eyes(-0.45, 0), punch: 0.006 },  // MS no herói, fundo desfocado
  ],
  city: [
    { f: 90, pos: [-2.2, 2.1, 9], look: [0, 2.6, -8], fov: 46, push: 0.0015 },
    { at: 150, dur: 34, pos: [1.2, 1.7, 6.2], look: [1.5, 4.5, -9], fov: 42, roll: 2.5 },                                  // tilt para o prédio em chamas
  ],
  volcano: [
    { f: 180, pos: [-1.5, 1.8, 8.5], look: [0, 4.5, -30], fov: 48, push: 0.002 },
    { f: 212, cut: true, pos: [1.15, 1.95, 4.9], look: [0.2, 2.6, -30], fov: 36, dof: 12, focus: [0.9, 1.5, 2.6], push: 0.003 },  // corte sobre o ombro da cientista: ela nítida, vulcão macio
    { at: 236, dur: 26, pos: [-0.6, 2.0, 9.5], look: [0, 6, -30], fov: 46, dof: 0 },                                       // abre de volta para a erupção
  ],
  end: [
    { f: 270, pos: [0, 1.5, 5.6], look: [0, 1.15, 0], fov: 36, push: 0.003, dof: 8 },
  ],
};
export const camAt = (f) => camShots(CAMS[shotAt(f).id], f);

export const actorsAt = (f) => {
  const s = shotAt(f).id, t = f / FPS, A = [];
  if (s === 'hook') {
    A.push({ id: 'hero', at: [-0.45, 0, 0], rot: 12, pose: f < 40 ? 'idle' : 'wave', t, face: f < 20 ? 'neutral' : f < 60 ? 'happy' : 'joy' });
    A.push({ id: 'sci', at: [0.6, 0, -0.2], rot: -18, pose: f < 45 ? 'think' : 'talk', t, face: f < 45 ? 'thinking' : 'smug' });
  }
  if (s === 'city') {
    const x = -2.4 + ramp(f, 90, 150) * 2.0;
    A.push({ id: 'hero', at: [x, 0, 1.5], rot: 90 * (1 - ramp(f, 140, 155)), pose: f < 150 ? 'walk' : 'look_up', t, face: f < 150 ? 'happy' : 'surprised' });
    A.push({ id: 'fogo', prop: 'fire', at: [3.6, 6.6, -9.5], scale: 2.2 });                          // incêndio num prédio: sprites 2D presos a um prop
  }
  if (s === 'volcano') {
    A.push({ id: 'sci', at: [0.9, 0, 2.6], rot: 150 + 20 * ramp(f, 200, 240), pose: f < 225 ? 'point' : 'shock', t, face: f < 225 ? 'determined' : 'shocked' });
    A.push({ id: 'hero', at: [-0.7, 0, 3], rot: 185, pose: f < 230 ? 'idle' : 'crouch', t, face: f < 230 ? 'worried' : 'scared' });
  }
  if (s === 'end') {
    A.push({ id: 'hero', at: [-0.5, 0, 0], rot: 8, pose: f < 330 ? 'dance' : 'cheer', t, face: f < 300 ? 'starstruck' : 'hype' });
    A.push({ id: 'sci', at: [0.6, 0, -0.1], rot: -10, pose: 'shrug', t, face: 'relieved' });
    A.push({ id: 'totem', prop: 'totem', at: [2.0, 0, -1.2], rot: -20 });
  }
  return A;
};
// partículas: cubinhos (burst, float, rain) e sprites 2D (fire smoke steam dust embers sparks explosion splash snow rain2d leaves lightning shockwave glow)
export const fxAt = (f) => {
  const s = shotAt(f).id, F = [];
  if (s === 'hook') F.push({ type: 'leaves', n: 10 }, { type: 'smoke', at: [-4.6, 4.2, -5.5], n: 8, size: 0.5, rise: 3 });
  if (s === 'volcano' && f >= 226) { F.push({ type: 'explosion', at: [0, 19, -62], t: ramp(f, 226, 262), size: 7, n: 26 }); F.push({ type: 'shockwave', at: [0, 0.2, -50], t: ramp(f, 230, 262), size: 3, spread: 8, color: '#ffb060' }); }
  if (s === 'end') F.push({ type: 'float', at: [0, 0, 0], t: f / FPS, n: 20, color: ['#ffd93b', '#3ff0ff', '#ff3fa0'], size: 0.1, spread: 5, rise: 3, seed: 2 });
  return F;
};
// efeitos que explicam (pixel art ancorada em pontos 3D): callout arrow ring path measure counter bar panel versus cutaway spot inset label
export const explainAt = (f) => {
  const s = shotAt(f).id, E = [];
  if (s === 'city' && f >= 150) E.push({ type: 'callout', at: [3.6, 8, -9.5], text: 'INCÊNDIO\n3º ANDAR', t: ramp(f, 150, 168), color: '#ff4a5a', side: 'left' });
  if (s === 'volcano') {
    E.push({ type: 'arrow', from: { n: [0.2, 0.3] }, to: [0, 19.5, -62], t: ramp(f, 188, 206), text: 'CRATERA' });
    E.push({ type: 'bar', n: [0.08, 0.14], w: 150, h: 10, v: ramp(f, 190, 226), label: 'PRESSÃO DO MAGMA', color: '#ff7a1a', ticks: 5 });
    if (f >= 226) E.push({ type: 'counter', n: [0.5, 0.2], to: 1200, t: ramp(f, 226, 262), suffix: ' °C', color: '#ffd93b', scale: 3 });
  }
  return E;
};
export const hudAt = (f) => {
  const H = [];
  if (f >= 4 && f < 70) H.push({ text: 'PLAYER 1', x: 26, y: 30, size: 10, color: '#ffd93b' });   // fique fora dos 6% das bordas (a curvatura da TV corta)
  if (f >= 330) H.push({ text: 'YOU WIN!', x: 180, y: 250, size: 27, color: '#ffd93b', align: 'center', blink: 6 });
  return H;
};
