// Vitrine de 750 quadros (25 s): 5 trechos de 150 quadros com os modelos/cenários do motor lowpolyv5final (tanque, turboélice, drone, estação, esquema). Estrutura do estilo; conteúdo próprio.
export const FPS = 30;
export const TOTAL = 750;
export const WORDS = [];
export const STYLE = { sat: 1.08, contrast: 1.03, bloom: 0.06, vignette: 0 };
export const HUD = { handle: '@seucanal',
  gauges: [{ a: 0, b: 149, rows: [{ label: 'CASCO', n: 20, from: 0.2, to: 0.8, hot: 0.5 }, { label: 'CANHÃO', n: 20, from: 0.2, to: 0.95 }] }],
  bars: [{ a: 450, b: 599, label: 'ALTITUDE', from: 0, to: 18.3, max: 18.3, valueText: (v) => v.toFixed(1) + ' KM', sub: 'AVIÕES DE PASSAGEIROS' }],
  xmarks: [{ a: 100, b: 149, anchor: { prop: 0, name: 'gun' }, size: 16 }],
  icons: [{ a: 380, b: 449, x: 6, y: 88, w: 40, kind: 'heat' }],
  chips: [
    { a: 6, b: 149, kind: 'yellow', text: ['TANQUE EXEMPLO', 'EXÉRCITO'], x: 6, y: 52 }, { a: 60, b: 149, kind: 'red', text: 'NARIZ SOBE', anchor: { prop: 0, name: 'gun' }, dx: -30, dy: -50 },
    { a: 160, b: 299, kind: 'yellow', text: ['A-29 SUPER TUCANO', '11,38 M · 1.600 SHP'], anchor: { prop: 0, name: 'cockpit' }, dx: -60, dy: -70 }, { a: 220, b: 299, kind: 'green', text: 'COM FUMAÇA', anchor: { prop: 0, name: 'exhaust' }, dx: 10, dy: -60 },
    { a: 310, b: 449, kind: 'red', text: 'CALOR', anchor: { prop: 0, name: 'exhaust' }, dx: -30, dy: -60 }, { a: 310, b: 449, kind: 'blue', text: 'ÓLEO', anchor: { prop: 0, name: 'tank' }, dx: 10, dy: -50 },
    { a: 460, b: 599, kind: 'yellow', text: ['RQ-4 GLOBAL HAWK'], anchor: { prop: 0, name: 'nose' }, dx: 12, dy: -40 }, { a: 610, b: 749, kind: 'white', text: 'ESQUEMÁTICO', x: 6, y: 6 }, { a: 640, b: 749, kind: 'green', text: 'TAXI ✓', x: 6, y: 80 }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 149, scene: { type: 'dia', dirt: true }, props: [{ type: 'tank', pos: [0, 0, 0], rotY: -25, anim: (u) => ({ hullPitch: Math.sin(u * 6.28) * 5, hullBounce: Math.sin(u * 12.5) * 0.12, gunPitch: 4 - Math.sin(u * 6.28) * 5, speed: 1 }) }, { type: 'soldier', pos: [-3, 0, 4] }, { type: 'pine', pos: [-14, 0, -14] }, { type: 'pine', pos: [14, 0, -18], opts: { h: 5 } }, { type: 'hangar', pos: [0, 0, -45], rotY: 90 }, { type: 'flagPole', pos: [8, 0, -10] }],
    cam: { from: { pos: [-16, 3.4, 24], look: [0, 1.4, 0], fov: 40 }, to: { pos: [-11, 2.8, 22], look: [0, 1.4, 0], fov: 38 } } },
  { id: 'S2', a: 150, b: 299, scene: { type: 'dia' }, props: [{ type: 'turboprop', pos: [0, 12, 0], rotY: 20, rotZ: -8 }, { type: 'runway', pos: [10, 0.02, -30], rotY: 30 }, { type: 'cloud', pos: [-30, 20, -40], opts: { scale: 2 } }],
    cam: { from: { pos: [-16, 17, 20], look: [0, 11.5, 0], fov: 40 }, to: { pos: [-11, 14, 17], look: [0, 11.5, 0], fov: 40 } } },
  { id: 'S3', a: 300, b: 449, scene: { type: 'ceu' }, props: [{ type: 'turboprop', pos: [0, 0, 0], rotY: 0 }, { type: 'puffs', pos: [4.6, -0.35, 0.5], opts: { n: 36, len: 14, dir: [-1, 0, 0.1], size: 1.1 } }],
    cam: { from: { pos: [16, 4, 36], look: [2, 0, 0], fov: 38 }, to: { pos: [9, 2, 30], look: [2, 0, 0], fov: 38 } } },
  { id: 'S4', a: 450, b: 599, scene: { type: 'noite' }, light: { ambI: 1.3, sunI: 1.4 }, props: [{ type: 'highDrone', pos: [0, 0, 0], rotY: 20 }, { type: 'cloud', pos: [-18, -7, -6], opts: { color: 0x5a6aa8, scale: 2 } }, { type: 'cloud', pos: [20, -9, 6], opts: { color: 0x5a6aa8, scale: 2.5 } }],
    cam: { from: { pos: [-44, 10, 52], look: [0, 0, 0], fov: 40 }, to: { pos: [-32, 6, 44], look: [0, 0, 0], fov: 40 } } },
  { id: 'S5', a: 600, b: 749, scene: { type: 'sala' }, light: { ambI: 1.4, sunI: 1.2 }, props: [{ type: 'station', pos: [0, 0, 0], rotY: 0 }],
    cam: { from: { pos: [0, 3.4, 12], look: [0, 1.4, 0], fov: 40 }, to: { pos: [2, 2.8, 9], look: [0, 1.4, 0], fov: 40 } } },
];
