// Texturas procedurais "fotográficas" do motor ps2: pelo, pele, rosto, tecido, tapete, grama, papel, madeira, tábuas.
// Tudo é gerado em <canvas> (sem arquivos): mesma semente = mesma textura. Filtro bilinear (LinearFilter), como no PS2.
import * as THREE from './lib/three.module.js';

export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const mix = (a, b, t) => { const A = new THREE.Color(a), B = new THREE.Color(b); return '#' + A.lerp(B, t).getHexString(); };
const shade = (c, k) => { const C = new THREE.Color(c); C.multiplyScalar(k); return '#' + C.getHexString(); };

function toTex(c, { repeat = false, rx = 1, ry = 1 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  return t;
}
/** ruído de grão fino por cima (quebra a cor lisa: dá o aspecto de foto). */
function grain(ctx, w, h, amt, r) {
  const d = ctx.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  ctx.putImageData(d, 0, 0);
}
function blur(ctx, c, px) { const [c2, x2] = mk(c.width, c.height); x2.filter = `blur(${px}px)`; x2.drawImage(c, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(c2, 0, 0); }

/** Pelo: fios direcionais (vertical = ao longo do corpo) + listras de tabby + barriga clara na parte de baixo (v baixo). */
export function furTex({ base = '#c98a3c', light = '#e8c27a', dark = '#7a4a1c', stripe = 0.55, belly = null, seed = 1 } = {}) {
  const [c, x] = mk(256, 256), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  if (belly) { const g = x.createLinearGradient(0, 160, 0, 256); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, belly); x.fillStyle = g; x.fillRect(0, 140, 256, 116); }
  for (let i = 0; i < 1400; i++) {            // fios
    const px = r() * 256, py = r() * 256, len = 10 + r() * 30, a = (r() - 0.5) * 0.35;
    x.strokeStyle = r() < 0.5 ? mix(base, light, r()) : mix(base, dark, r() * 0.7); x.globalAlpha = 0.22 + r() * 0.3; x.lineWidth = 0.8 + r() * 1.4;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * len, py + Math.cos(a) * len); x.stroke();
  }
  x.globalAlpha = 1;
  for (let i = 0; i < 7; i++) {               // manchas/listras irregulares do tabby (largas, suaves, descontínuas)
    const y0 = 20 + i * 34 + r() * 14; x.fillStyle = dark;
    for (let k = 0; k < 256; k += 20 + r() * 30) { x.globalAlpha = (0.10 + 0.22 * r()) * stripe; x.beginPath(); x.ellipse(k, y0 + r() * 8, 14 + r() * 24, 5 + r() * 9, (r() - 0.5) * 0.5, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1; blur(x, c, 1.1); for (let i = 0; i < 900; i++) { const px = r() * 256, py = r() * 256, len = 6 + r() * 16; x.strokeStyle = r() < 0.5 ? mix(base, light, 0.8) : mix(base, dark, 0.5); x.globalAlpha = 0.25; x.lineWidth = 0.7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py + len); x.stroke(); } x.globalAlpha = 1; grain(x, 256, 256, 16, r);
  return toTex(c, { repeat: true });
}
/** Cor lisa com textura de tecido (xadrez opcional, como a camisa verde-água dos vídeos). */
export function clothTex({ base = '#3a6a8a', alt = null, check = 0, seed = 2, weave = true } = {}) {
  const [c, x] = mk(256, 256), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  if (check) for (let j = 0; j < 256 / check; j++) for (let i = 0; i < 256 / check; i++) { x.fillStyle = mix(base, alt || shade(base, 0.6), r()); x.fillRect(i * check, j * check, check, check); }
  if (weave) for (let i = 0; i < 256; i += 4) { x.fillStyle = `rgba(0,0,0,${0.03 + 0.03 * ((i / 4) % 2)})`; x.fillRect(i, 0, 2, 256); x.fillRect(0, i, 256, 2); }
  grain(x, 256, 256, 22, r);
  return toTex(c, { repeat: true });
}
export function skinTex({ skin = '#e9b99a', blush = '#d98a7a', seed = 3 } = {}) {
  const [c, x] = mk(128, 128), r = rng(seed);
  x.fillStyle = skin; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) { x.fillStyle = mix(skin, blush, 0.3 + r() * 0.4); x.globalAlpha = 0.15; x.beginPath(); x.arc(r() * 128, r() * 128, 8 + r() * 18, 0, 7); x.fill(); }
  x.globalAlpha = 1; blur(x, c, 1); grain(x, 128, 128, 16, r);
  return toTex(c);
}
/** Rosto pintado (equirretangular: o centro do rosto fica em u = 0.25, que é +Z na esfera do three). emo: neutral|happy|surprised|angry|sleepy. */
export function faceTex({ skin = '#e9b99a', eye = '#4a7a9a', brow = '#4a2f1c', emo = 'neutral', stubble = 0, seed = 4 } = {}) {
  const [c, x] = mk(512, 256), r = rng(seed);
  x.fillStyle = skin; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) { x.fillStyle = mix(skin, '#c9806a', r() * 0.5); x.globalAlpha = 0.12; x.beginPath(); x.arc(r() * 512, r() * 256, 10 + r() * 24, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  const cx = 128, cy = 128;                      // centro do rosto
  const eyeW = emo === 'surprised' ? 30 : 24, eyeH = emo === 'sleepy' ? 4 : emo === 'surprised' ? 24 : emo === 'angry' ? 11 : 14;
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 36, ey = cy - 10;
    x.fillStyle = '#f4f1ea'; x.beginPath(); x.ellipse(ex, ey, eyeW, eyeH, 0, 0, 7); x.fill();
    x.fillStyle = eye; x.beginPath(); x.ellipse(ex, ey + (emo === 'sleepy' ? 0 : 1), Math.min(eyeH, 11), Math.min(eyeH, 11), 0, 0, 7); x.fill();
    x.fillStyle = '#0c0c10'; x.beginPath(); x.arc(ex, ey, Math.min(eyeH, 5), 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(ex - 3, ey - 3, 2.2, 0, 7); x.fill();
    x.strokeStyle = 'rgba(70,40,30,.55)'; x.lineWidth = 3; x.beginPath(); x.ellipse(ex, ey, eyeW, eyeH, 0, Math.PI, 2 * Math.PI); x.stroke();   // pálpebra
    x.strokeStyle = brow; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath();
    const by = ey - eyeH - (emo === 'surprised' ? 16 : emo === 'angry' ? 4 : 11);
    if (emo === 'angry') { x.moveTo(ex - sx * 26, by + 10); x.lineTo(ex + sx * 22, by - 6); } else if (emo === 'happy') { x.moveTo(ex - 22, by + 2); x.quadraticCurveTo(ex, by - 8, ex + 22, by + 2); } else { x.moveTo(ex - 22, by); x.lineTo(ex + 22, by - (emo === 'surprised' ? 2 : 0)); }
    x.stroke();
  }
  x.strokeStyle = 'rgba(120,70,55,.5)'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, cy - 6); x.lineTo(cx - 6, cy + 24); x.lineTo(cx + 4, cy + 26); x.stroke();       // nariz
  const my = cy + 54;
  if (emo === 'happy') { x.fillStyle = '#7a2a2a'; x.beginPath(); x.moveTo(cx - 34, my - 4); x.quadraticCurveTo(cx, my + 34, cx + 34, my - 4); x.fill(); x.fillStyle = '#f6f2ea'; x.fillRect(cx - 28, my - 3, 56, 7); }
  else if (emo === 'surprised') { x.fillStyle = '#5a1f22'; x.beginPath(); x.ellipse(cx, my + 4, 12, 17, 0, 0, 7); x.fill(); }
  else if (emo === 'angry') { x.strokeStyle = '#8a4a40'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 24, my + 6); x.lineTo(cx + 24, my + 2); x.stroke(); }
  else { x.strokeStyle = '#a65a52'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 22, my); x.quadraticCurveTo(cx, my + 7, cx + 22, my); x.stroke(); }
  if (stubble) for (let i = 0; i < 900 * stubble; i++) { x.fillStyle = `rgba(60,40,30,${0.1 + r() * 0.2})`; x.fillRect(cx - 62 + r() * 124, cy + 28 + r() * 70, 1.5, 1.5); }
  blur(x, c, 0.8); grain(x, 512, 256, 14, r);
  return toTex(c);
}
/** Olho de gato (esfera): íris verde/amarela com pupila vertical e brilho; u=0.25 = frente. */
export function catEyeTex({ iris = '#c8d24a', rim = '#6a7a1e', seed = 5 } = {}) {
  const [c, x] = mk(256, 128), r = rng(seed);
  x.fillStyle = '#f2efe4'; x.fillRect(0, 0, 256, 128);
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 44); g.addColorStop(0, iris); g.addColorStop(0.75, mix(iris, rim, 0.5)); g.addColorStop(1, rim);
  x.fillStyle = g; x.beginPath(); x.ellipse(64, 64, 44, 44, 0, 0, 7); x.fill();
  x.strokeStyle = 'rgba(40,40,10,.35)'; x.lineWidth = 1; for (let i = 0; i < 40; i++) { const a = r() * 6.28; x.beginPath(); x.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12); x.lineTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); x.stroke(); }
  x.fillStyle = '#0a0a08'; x.beginPath(); x.ellipse(64, 64, 11, 30, 0, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(52, 48, 6, 0, 7); x.fill(); x.beginPath(); x.arc(78, 78, 3, 0, 7); x.fill();
  return toTex(c);
}
export function carpetTex({ a = '#1d4f9a', b = '#0f2f66', seed = 6, rx = 4, ry = 4 } = {}) {
  const [c, x] = mk(256, 256), r = rng(seed);
  x.fillStyle = a; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3500; i++) { x.strokeStyle = r() < 0.5 ? mix(a, b, r()) : mix(a, '#6fa0e0', r() * 0.5); x.globalAlpha = 0.5; x.lineWidth = 1; const px = r() * 256, py = r() * 256, an = r() * 6.28; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * 7, py + Math.sin(an) * 7); x.stroke(); }
  x.globalAlpha = 1; grain(x, 256, 256, 24, r);
  return toTex(c, { repeat: true, rx, ry });
}
export function grassTex({ a = '#5a9a22', b = '#8cc43a', seed = 7, rx = 10, ry = 10 } = {}) {
  const [c, x] = mk(256, 256), r = rng(seed);
  x.fillStyle = a; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) { x.strokeStyle = mix(a, r() < 0.5 ? b : '#2f6a14', r()); x.globalAlpha = 0.6; x.lineWidth = 1.2; const px = r() * 256, py = r() * 256; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 5, py - 5 - r() * 9); x.stroke(); }
  x.globalAlpha = 1; grain(x, 256, 256, 20, r);
  return toTex(c, { repeat: true, rx, ry });
}
export function paperTex({ seed = 8 } = {}) {
  const [c, x] = mk(256, 256), r = rng(seed);
  x.fillStyle = '#f3efe4'; x.fillRect(0, 0, 256, 256);
  for (let col = 0; col < 2; col++) for (let ln = 0; ln < 38; ln++) { const y = 10 + ln * 6.2; let xx = 14 + col * 124; while (xx < 118 + col * 124) { const w = 3 + r() * 12; x.fillStyle = `rgba(30,30,30,${0.55 + r() * 0.3})`; x.fillRect(xx, y, w, 2.2); xx += w + 2.5; } }
  grain(x, 256, 256, 12, r);
  return toTex(c);
}
export function woodTex({ base = '#b8864a', seed = 9, rx = 2, ry = 2 } = {}) {
  const [c, x] = mk(256, 256), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { x.strokeStyle = mix(base, '#4a2a10', r() * 0.6); x.globalAlpha = 0.35; x.lineWidth = 1 + r() * 2; const y = r() * 256; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + r() * 12 - 6, 170, y + r() * 12 - 6, 256, y + r() * 8 - 4); x.stroke(); }
  x.globalAlpha = 1; grain(x, 256, 256, 18, r);
  return toTex(c, { repeat: true, rx, ry });
}
/** Casa de tábuas brancas (clapboard). */
export function sidingTex({ base = '#eceae2', seed = 10, rx = 3, ry = 3 } = {}) {
  const [c, x] = mk(256, 256), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) { const y = i * 16; const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,60,50,.45)'); x.fillStyle = g; x.fillRect(0, y, 256, 16); }
  grain(x, 256, 256, 12, r);
  return toTex(c, { repeat: true, rx, ry });
}
/** Tinta simples com grão (parede, janela, cabelo etc.). */
export function paintTex({ base = '#e8e090', seed = 11, grainAmt = 14, rx = 1, ry = 1, streak = 0 } = {}) {
  const [c, x] = mk(128, 128), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < streak; i++) { x.strokeStyle = mix(base, r() < 0.5 ? '#000000' : '#ffffff', 0.18 * r()); x.globalAlpha = 0.5; x.lineWidth = 1 + r() * 2; const px = r() * 128; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (r() - 0.5) * 14, 128); x.stroke(); }
  x.globalAlpha = 1; grain(x, 128, 128, grainAmt, r);
  return toTex(c, { repeat: true, rx, ry });
}
export { hex, mix, shade };
