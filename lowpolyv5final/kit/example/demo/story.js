// Demo (150 quadros) do motor lowpolyv5final: tanque em diorama diurno com etiquetas, painel de medidores e legenda por palavras.
export const FPS = 30;
export const TOTAL = 150;
export const WORDS = [{ w: 'Se', s: 0.1, e: 0.4 }, { w: 'você', s: 0.4, e: 0.8 }, { w: 'quer', s: 0.8, e: 1.1 }, { w: 'mirar', s: 1.1, e: 1.6 }, { w: 'de', s: 1.7, e: 1.9 }, { w: 'cima', s: 1.9, e: 2.4 }, { w: 'do', s: 2.6, e: 2.8 }, { w: 'tanque', s: 2.8, e: 3.4 }];
export const STYLE = { sat: 1.08, contrast: 1.03, bloom: 0.06, vignette: 0 };
export const HUD = { handle: '@seucanal',
  gauges: [{ a: 0, b: 149, rows: [{ label: 'CASCO', n: 20, from: 0.3, to: 0.7, hot: 0.5 }, { label: 'CANHÃO', n: 20, from: 0.3, to: 0.9 }] }],
  chips: [{ a: 20, b: 149, kind: 'yellow', text: ['TANQUE EXEMPLO', 'EXÉRCITO'], x: 6, y: 78 }, { a: 60, b: 149, kind: 'red', text: 'NARIZ SOBE', anchor: { prop: 0, name: 'gun' }, dx: -20, dy: -40 }] };
export const SHOTS = [
  { id: 'S1', a: 0, b: 149, scene: { type: 'dia', dirt: true }, props: [{ type: 'tank', pos: [0, 0, 0], rotY: -25, p: { gunPitch: 4 }, anim: (u) => ({ hullPitch: Math.sin(u * 6.28) * 5, hullBounce: Math.sin(u * 12.5) * 0.12, gunPitch: 4 - Math.sin(u * 6.28) * 5 }) }, { type: 'pine', pos: [-12, 0, -14] }, { type: 'pine', pos: [14, 0, -18], opts: { h: 5 } }, { type: 'hangar', pos: [0, 0, -45], rotY: 90 }],
    cam: { from: { pos: [-16, 3.4, 24], look: [0, 1.4, 0], fov: 40 }, to: { pos: [-11, 2.8, 22], look: [0, 1.4, 0], fov: 38 } } },
];
