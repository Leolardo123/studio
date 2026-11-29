// TEXTURAS procedurais do motor animacao-melhoria-continua: rosto do boneco (canvas por expressão), degradê de céu, terra/brita/asfalto, telhas, céu noturno.
import * as THREE from './lib/three.module.js';
let sd = 1717; export const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
export function tex(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } return t; }
export const vgrad = (stops) => tex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
export const speckle = (base, dots, n = 900, rep = [8, 8], sz = 3) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * sz, 0, 7); g.fill(); } }, { rep });
export const nightSky = () => tex(256, 256, (g, w, h) => { g.fillStyle = '#16204a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { g.fillStyle = '#ffffff'; g.fillRect(rnd() * w, rnd() * h * 0.8, 2, 2); } g.fillStyle = '#e8eefc'; g.beginPath(); g.arc(60, 50, 22, 0, 7); g.fill(); g.fillStyle = '#16204a'; g.beginPath(); g.arc(72, 42, 20, 0, 7); g.fill(); });
// rosto: olhos pretos com brilho, sobrancelhas, boca (expressões vistas: neutra, susto 'o', sorriso, triste, careta)
export function face(g, f) {
  const W = 256; g.clearRect(0, 0, W, W); g.fillStyle = '#2a1a14'; g.strokeStyle = '#2a1a14'; g.lineCap = 'round';
  const ey = 118, dx = 44; for (const s of [-1, 1]) { const cx = 128 + s * dx; if (f.eyes === 'closed') { g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 12, ey); g.lineTo(cx + 12, ey); g.stroke(); } else { const r = f.eyes === 'wide' ? 20 : 15; g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(cx, ey, r * 0.85, r, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx + 4, ey - 4, r * 0.3, 0, 7); g.fill(); }
    g.lineWidth = 6; const b = f.brow || 0; g.beginPath(); g.moveTo(cx - 15, ey - 26 + s * b * 6); g.lineTo(cx + 15, ey - 26 - s * b * 6); g.stroke(); }
  g.lineWidth = 6; const m = f.mouth || 'smile', my = 172; g.fillStyle = '#7a2a20';
  if (m === 'smile') { g.beginPath(); g.arc(128, my - 14, 20, 0.3, Math.PI - 0.3); g.stroke(); }
  else if (m === 'grin') { g.beginPath(); g.moveTo(104, my - 6); g.quadraticCurveTo(128, my + 26, 152, my - 6); g.closePath(); g.fill(); g.stroke(); }
  else if (m === 'o') { g.beginPath(); g.ellipse(128, my, 10, 14, 0, 0, 7); g.fill(); g.stroke(); }
  else if (m === 'sad') { g.beginPath(); g.arc(128, my + 16, 18, Math.PI + 0.4, -0.4); g.stroke(); }
  else { g.beginPath(); g.moveTo(114, my); g.lineTo(142, my); g.stroke(); }
}
