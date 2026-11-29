// TEXTURAS do motor low-poly-v4 (procedurais, filtro Nearest): gradiente de céu em degraus, terra com continentes, lua com crateras, concreto, campo listrado, logo, rótulos N/S.
import * as THREE from './lib/three.module.js';
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); } return t;
}
let seed = 4242; export const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
// céu: degradê vertical em 12 faixas (topo → horizonte), cores dadas
export const skyTex = (stops) => canvasTex(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
// Terra 128x64: oceano azul, continentes verde-oliva e manchas de nuvem brancas (blocos de 4 px)
export const earthTex = () => canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#1f4f9a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { const x = rnd() * w, y = 14 + rnd() * (h - 28), r = 6 + rnd() * 18; g.fillStyle = rnd() > 0.35 ? '#5f8f3a' : '#c9b23a'; for (let k = 0; k < 14; k++) g.fillRect(Math.round((x + (rnd() - 0.5) * r * 2) / 2) * 2, Math.round((y + (rnd() - 0.5) * r) / 2) * 2, 2 + (rnd() * 6 | 0), 2); }
  for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(Math.round(rnd() * w / 2) * 2, Math.round(rnd() * h / 2) * 2, 4 + (rnd() * 10 | 0), 2); }
});
export const moonTex = () => canvasTex(64, 32, (g, w, h) => { g.fillStyle = '#b9bcc2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * 4; g.fillStyle = 'rgba(70,74,84,0.7)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(220,224,230,0.6)'; g.beginPath(); g.arc(x - 0.6, y - 0.6, r * 0.55, 0, 7); g.fill(); } });
export const fieldTex = (a, b) => canvasTex(2, 8, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i, 2, 1); } }, { repeat: [24, 24] });
export const concreteTex = () => canvasTex(16, 16, (g) => { g.fillStyle = '#b7b3ad'; g.fillRect(0, 0, 16, 16); for (let i = 0; i < 24; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'; g.fillRect(rnd() * 16 | 0, rnd() * 16 | 0, 2, 1); } });
export const letterTex = (ch, bg, fg = '#ffffff') => canvasTex(16, 16, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 16, 16); g.fillStyle = fg; g.font = 'bold 12px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 8, 9); });
export const logoTex = () => canvasTex(16, 16, (g) => { g.fillStyle = '#1c2a6a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#ffd23c'; g.fillRect(4, 2, 3, 12); g.fillRect(4, 11, 8, 3); });
export const spriteDisc = () => canvasTex(16, 16, (g) => { const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 16); });
