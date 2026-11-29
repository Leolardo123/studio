// TEXTURAS procedurais do motor stick-slacker: rosto (canvas redesenhado só quando a expressão muda), piso xadrez, painel de madeira, céu estrelado, planta azul, degradês.
import * as THREE from './lib/three.module.js';
let s0 = 2024; export const rnd = () => ((s0 = (s0 * 1103515245 + 12345) >>> 0) / 4294967296);
export function tex(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } return t; }
export const vgrad = (stops) => tex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
export const checker = (a = '#1f6a4a', b = '#e8e2cc', n = 8) => tex(256, 256, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } }, { rep: [1, 1] });
export const woodPanel = () => tex(128, 256, (g, w, h) => { g.fillStyle = '#7a3418'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${40 + rnd() * 40},10,0,0.25)`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(rnd() * w, 0); g.bezierCurveTo(rnd() * w, h * 0.3, rnd() * w, h * 0.7, rnd() * w, h); g.stroke(); } g.strokeStyle = '#d8a840'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); });
export const stars = () => tex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1440'); gr.addColorStop(1, '#2a3a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`; const r = rnd() < 0.08 ? 2 : 1; g.fillRect(rnd() * w, rnd() * h, r, r); } });
export const blueprint = () => tex(256, 256, (g, w, h) => { g.fillStyle = '#2050b0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,190,255,0.28)'; for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, { rep: [4, 7] });
export const ground = (a, b) => tex(128, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = rnd() > 0.5 ? b : 'rgba(0,0,0,0.06)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, { rep: [12, 12] });
export const tunic = () => tex(128, 128, (g, w, h) => { g.fillStyle = '#f2f0f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a8a8a'; g.lineWidth = 2; for (let i = -128; i < 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); } });
// rosto: olhos grandes (círculo branco + contorno + pupila), sobrancelhas, boca; variações medidas nos frames (u4/m3/m4/k5)
export function face(g, f) {
  const W = 256; g.clearRect(0, 0, W, W); g.lineCap = g.lineJoin = 'round'; const ink = '#1c1424'; g.strokeStyle = ink; g.fillStyle = ink;
  const ey = 120, dx = 50, e = f.eyes || 'big';
  for (const s of [-1, 1]) { const cx = 128 + s * dx;
    if (e === 'big' || e === 'shock') { const r = e === 'shock' ? 34 : 27; g.fillStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(cx, ey, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(cx + (f.look || 0) * 8, ey + 2, e === 'shock' ? 6 : 9, 0, 7); g.fill(); }
    else if (e === 'lids') { g.fillStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(cx, ey, 22, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(cx, ey + 9, 7, 0, 7); g.fill(); }
    else if (e === 'squint') { g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 18, ey - 10); g.lineTo(cx + 4 * s, ey); g.lineTo(cx - 18, ey + 10); g.stroke(); }
    else if (e === 'line') { g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 18, ey); g.lineTo(cx + 18, ey); g.stroke(); }
    else { g.beginPath(); g.arc(cx, ey, 8, 0, 7); g.fill(); } }
  g.lineWidth = 8; const b = f.brow ?? 0; if (f.brows !== false) for (const s of [-1, 1]) { const cx = 128 + s * dx, by = ey - (e === 'shock' ? 50 : 42); g.beginPath(); g.moveTo(cx - 20, by + s * b * 8); g.lineTo(cx + 20, by - s * b * 8); g.stroke(); }
  if (f.worry) { g.lineWidth = 4; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(128 + i * 12, 40); g.lineTo(128 + i * 12 + 4, 52); g.stroke(); } }
  const m = f.mouth || 'flat', my = 190; g.lineWidth = 7;
  if (m === 'flat') { g.beginPath(); g.moveTo(112, my); g.lineTo(144, my); g.stroke(); }
  else if (m === 'o') { g.fillStyle = '#8a1c2a'; g.beginPath(); g.ellipse(128, my, 13, 18, 0, 0, 7); g.fill(); g.stroke(); }
  else if (m === 'scream') { g.fillStyle = '#8a1c2a'; g.beginPath(); g.ellipse(128, my + 4, 28, 30, 0, 0, 7); g.fill(); g.stroke(); }
  else if (m === 'wobble') { g.beginPath(); for (let x = 104; x <= 152; x += 4) g.lineTo(x, my + Math.sin(x * 0.5) * 5); g.stroke(); }
  else if (m === 'grin') { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(94, my - 16, 68, 32, 10); g.fill(); g.stroke(); g.lineWidth = 3; for (let x = 108; x < 160; x += 13) { g.beginPath(); g.moveTo(x, my - 16); g.lineTo(x, my + 16); g.stroke(); } g.beginPath(); g.moveTo(94, my); g.lineTo(162, my); g.stroke(); }
  else if (m === 'smile') { g.beginPath(); g.arc(128, my - 18, 24, 0.35, Math.PI - 0.35); g.stroke(); }
  if (f.sweat) { g.fillStyle = '#9fd8ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(204, 70); g.quadraticCurveTo(220, 100, 204, 108); g.quadraticCurveTo(188, 100, 204, 70); g.fill(); g.stroke(); }
  if (f.blush) { g.fillStyle = 'rgba(240,120,130,0.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 80, 165, 16, 10, 0, 0, 7); g.fill(); } }
}
