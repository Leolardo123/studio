// Motor low-poly-v4. Contrato com scripts/engine_render.mjs: canvas #c 1080x1920, window.renderFrame(f), window.ready.
// Pipeline: three.js em 360x640 (pixelScale 3) -> dither leve -> HUD pixel-art no mesmo quadro -> upscale suave a 1080x1920 -> bloom/vinheta.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { SCREEN } from './fx.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30, ST = Object.assign({ pixelScale: 3, levels: 32, dither: 0.55, bloom: 0.18, vignette: 0.15, upscale: 'linear' }, STORY.STYLE || {});
const lw = Math.round(W / ST.pixelScale), lh = Math.round(H / ST.pixelScale);
const out = document.getElementById('c'), ctx = out.getContext('2d');
const gl = document.createElement('canvas'), low = document.createElement('canvas'); low.width = lw; low.height = lh; const lc = low.getContext('2d', { willReadFrequently: true });
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(lw, lh, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 600);
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = { linear: (t) => t, inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, inOut3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {};

function build(shot) {
  if (built[shot.id]) return built[shot.id];
  const spec = typeof shot.scene === 'string' ? { type: shot.scene } : (shot.scene || {}), sc = REGISTRY.scenes[spec.type || 'void'](spec);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(spec.bg ?? sc.bg); if (sc.fog) scene.fog = new THREE.Fog(spec.bg ?? sc.bg, spec.fogNear ?? 40, sc.fog);
  const L = Object.assign({ amb: 0xb8c4e8, ambI: 0.9, sun: 0xfff0dc, sunI: 1.3, pos: [6, 10, 8], hemiG: 0x2a3050 }, STORY.LIGHT || {}, shot.light || {});
  scene.add(new THREE.HemisphereLight(L.amb, L.hemiG, L.ambI)); const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.set(...L.pos); scene.add(sun);
  scene.add(sc.g);
  const props = (shot.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return { p, o }; });
  return (built[shot.id] = { scene, sc, props });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];

// ---------- câmera: from/to (ease), keys (trajeto por keyframes), orbit, shake ----------
function camAt(c, u, f) {
  let pos, look, fov;
  if (c.keys) { const ks = c.keys, n = ks.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = (ease[c.ease || 'inOut'] || ease.inOut)(x - i); pos = lerp3(ks[i].pos, ks[i + 1].pos, t); look = lerp3(ks[i].look, ks[i + 1].look, t); fov = ks[i].fov + (ks[i + 1].fov - ks[i].fov) * t; }
  else if (c.orbit) { const o = c.orbit, a = (o.start + (o.end - o.start) * (ease[c.ease || 'inOut'](u))) * D; pos = [o.center[0] + Math.sin(a) * o.radius, o.height, o.center[2] + Math.cos(a) * o.radius]; look = o.center; fov = o.fov || 50; }
  else { const A = c.from, Z = c.to || c.from, e = (ease[c.ease || 'inOut'] || ease.inOut)(u); pos = lerp3(A.pos, Z.pos || A.pos, e); look = lerp3(A.look, Z.look || A.look, e); fov = (A.fov || 50) + (((Z.fov ?? A.fov) || 50) - (A.fov || 50)) * e; }
  if (c.shake) { const s = c.shake, t = f / FPS; pos = [pos[0] + Math.sin(t * 37) * s, pos[1] + Math.sin(t * 29 + 1) * s, pos[2] + Math.sin(t * 23 + 2) * s]; }
  return { pos, look, fov };
}

// ---------- HUD pixel-art (desenhado em 360x640) ----------
const HUD = STORY.HUD || {}, PIX = '"Press Start 2P", "Courier New", monospace', C = { cy: '#5fe0ff', or: '#ffa030', ye: '#ffd23c', gr: '#6ae070', bl: '#7ab4ff', wh: '#ffffff', navy: 'rgba(10,20,50,0.92)', edge: '#6a7ba0' };
const on = (o, f) => f >= o.a && f <= o.b;
const col = (k) => C[k] || k || '#fff';
const typed = (t, f, a, cps = 24) => t.slice(0, Math.max(0, Math.floor((f - a) / FPS * cps)));
function txt(s, x, y, size, color, o = {}) { lc.font = `bold ${size}px ${PIX}`; lc.textAlign = o.align || 'left'; lc.textBaseline = 'top'; if (o.shadow !== false) { lc.fillStyle = o.sh || 'rgba(5,8,30,0.95)'; lc.fillText(s, x + 1, y + 1); lc.fillText(s, x - 1, y + 1); lc.fillText(s, x + 1, y - 1); lc.fillText(s, x - 1, y - 1); } lc.fillStyle = col(color); lc.fillText(s, x, y); }
function panel(x, y, w, h, bd = C.edge) { lc.fillStyle = C.navy; lc.fillRect(x, y, w, h); lc.strokeStyle = bd; lc.lineWidth = 1; lc.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
function drawHUD(f) {
  lc.imageSmoothingEnabled = false;
  (HUD.tele || []).forEach((t) => { if (!on(t, f)) return; const k = clamp((f - t.a) / (t.b - t.a)), v = (key) => { const a = t[key]; return Array.isArray(a) ? a[0] + (a[1] - a[0]) * k : a; };
    panel(3, 4, lw - 6, 34); txt('SPEED', 7, 7, 3, C.edge, { shadow: false }); txt('ALTITUDE', lw - 7, 7, 3, C.edge, { align: 'right', shadow: false });
    txt(Number(v('speed')).toFixed(2), 7, 12, 12, C.wh); txt('KM/S', 72, 19, 3, C.edge, { shadow: false }); txt(Math.round(v('alt')).toLocaleString('en-US'), lw - 24, 12, 12, C.wh, { align: 'right' }); txt(t.unit || 'KM', lw - 7, 19, 3, C.edge, { align: 'right', shadow: false });
    lc.fillStyle = '#2a3560'; lc.fillRect(7, 28, lw - 14, 2); lc.fillStyle = C.wh; lc.fillRect(7, 28, (lw - 14) * clamp(v('bar')), 2); txt(t.sub || '', 7, 32, 3, C.edge, { shadow: false }); txt(t.sub2 || '', lw - 7, 32, 3, C.edge, { align: 'right', shadow: false }); });
  (HUD.title || []).forEach((t) => { if (!on(t, f)) return; const n = t.lines.length; t.lines.forEach((l, i) => txt(typed(l, f, t.a + i * 12, 30), lw / 2, t.y + i * 19, t.size || 15, t.color || 'ye', { align: 'center' })); });
  (HUD.heads || []).forEach((h) => { if (!on(h, f)) return; txt(typed(h.text, f, h.a, 30), h.x ?? lw / 2, h.y, h.size || 14, h.color || 'ye', { align: h.align || 'center' }); (h.sub || []).forEach((s, i) => txt(typed(s, f, h.a + 8, 40), h.x ?? lw / 2, h.y + (h.size || 14) + 5 + i * 8, h.subSize || 5, h.subColor || 'wh', { align: h.align || 'center' })); });
  (HUD.callouts || []).forEach((c) => { if (!on(c, f)) return; txt(typed(c.head, f, c.a, 30), c.x, c.y, 10, c.color || 'wh', { align: c.align || 'right' }); c.lines.forEach((l, i) => txt(typed(l, f, c.a + 6, 40), c.x, c.y + 14 + i * 8, 6, 'wh', { align: c.align || 'right' })); if (c.leader) { lc.strokeStyle = '#e8ecff'; lc.lineWidth = 1; lc.beginPath(); lc.moveTo(c.x - (c.align === 'left' ? 0 : 60), c.y + 14 + c.lines.length * 8 + 2); lc.lineTo(...c.leader); lc.stroke(); lc.fillStyle = '#fff'; lc.fillRect(c.leader[0] - 1, c.leader[1] - 1, 3, 3); } });
  (HUD.readout || []).forEach((r) => { if (!on(r, f)) return; panel(3, lh - 56, 80, 34); r.rows.forEach((row, i) => { txt(row[0], 8, lh - 52 + i * 11, 3, C.edge, { shadow: false }); txt(String(row[1]), 8, lh - 47 + i * 11, 8, 'wh', { shadow: false }); }); });
  (HUD.tags || []).forEach((t) => { if (!on(t, f)) return; lc.font = `bold 5px ${PIX}`; const w = lc.measureText(t.text).width + 12; lc.fillStyle = 'rgba(10,30,70,0.9)'; lc.fillRect(2, 2, w, 9); lc.fillStyle = t.color ? col(t.color) : C.bl; lc.fillRect(3, 4, 4, 5); txt(t.text, 10, 4, 5, t.color ? col(t.color) : 'wh', { shadow: false }); });
  (HUD.counter || []).forEach((c) => { if (on(c, f)) txt(c.text, lw - 6, c.y ?? 8, c.size || 10, c.color || 'wh', { align: 'right' }); });
  (HUD.big || []).forEach((b) => { if (on(b, f)) { const k = clamp((f - b.a) / (b.b - b.a)), v = b.from + (b.to - b.from) * k; txt(b.fmt === 'int' ? Math.round(v).toLocaleString('en-US') : v.toFixed(b.dec ?? 0), b.x ?? 6, b.y ?? 6, b.size || 13, b.color || 'cy', { align: b.align || 'left' }); if (b.unit) txt(b.unit, (b.x ?? 6) + (b.align === 'right' ? 4 : 52), (b.y ?? 6) + 8, 4, 'edge'); } });
  (HUD.steps || []).forEach((s) => { if (on(s, f)) { panel(3, lh - 26, s.w || 90, 12, '#e8c030'); lc.fillStyle = '#ffd23c'; lc.fillRect(3, lh - 26, 10, 12); txt(String(s.n), 8, lh - 23, 7, '#0a1230', { align: 'center', shadow: false }); txt(s.text, 17, lh - 23, 4, 'wh', { shadow: false }); } });
  (HUD.dial || []).forEach((d) => { if (!on(d, f)) return; const k = clamp((f - d.a) / (d.b - d.a)), rpm = d.from + (d.to - d.from) * k, cx = lw - 24, cy = lh - 30, r = 17; lc.fillStyle = 'rgba(10,18,44,0.95)'; lc.beginPath(); lc.arc(cx, cy, r, 0, 7); lc.fill(); lc.strokeStyle = '#cfe3ff'; lc.lineWidth = 1.2; lc.stroke(); for (let i = 0; i <= 10; i++) { const a = (135 + i * 27) * D; lc.strokeStyle = i > 8 ? '#ff6a4a' : '#cfe3ff'; lc.beginPath(); lc.moveTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); lc.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5)); lc.stroke(); } const a = (135 + clamp(rpm / (d.max || 7000)) * 270) * D; lc.strokeStyle = '#fff'; lc.beginPath(); lc.moveTo(cx, cy); lc.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5)); lc.stroke(); txt(String(Math.round(rpm)), cx, cy + 3, 5, 'cy', { align: 'center', shadow: false }); txt('RPM', cx, cy + 9, 4, 'cy', { align: 'center', shadow: false }); });
  (HUD.firing || []).forEach((q) => { if (!on(q, f)) return; const act = q.active[Math.floor((f - q.a) / q.step) % q.active.length]; panel(lw / 2 - 36, 40, 72, 16); txt('FIRING ORDER', lw / 2, 42, 3, C.edge, { align: 'center', shadow: false }); q.active.forEach((n, i) => txt((i ? ' > ' : '') , 0, 0, 1, 'wh')); for (let i = 1; i <= 4; i++) { lc.fillStyle = i === act ? '#ffa030' : '#3a3a5a'; lc.fillRect(lw / 2 - 32 + (i - 1) * 16, 49, 14, 5); } });
  txt(HUD.handle || '@seucanal', 4, lh * 0.9, 4, 'rgba(255,255,255,0.45)', { shadow: false });
}

window.renderFrame = (f) => {
  const shot = shotAt(f), B = build(shot), t = (f - shot.a) / FPS + (shot.t0 || 0), u = clamp((f - shot.a) / Math.max(1, shot.b - shot.a)), p = Object.assign({}, shot.p || {});
  if (B.sc.update) B.sc.update(t, p);
  B.props.forEach(({ p: pp, o }) => {
    if (pp.move) { const e = (ease[pp.ease || 'inOut'] || ease.inOut)(u); o.position.set(...lerp3(pp.pos || [0, 0, 0], pp.move, e)); }
    if (pp.spin) o.rotation.y = pp.spin * D * t;
    if (o.userData.update) o.userData.update(t, Object.assign({}, p, pp.p || {}, pp.anim ? pp.anim(u) : {}));
  });
  const cam = camAt(shot.cam, u, f);
  camera.fov = cam.fov; camera.position.set(...cam.pos); camera.up.set(Math.sin(((shot.cam.roll || 0) * u) * D), Math.cos(((shot.cam.roll || 0) * u) * D), 0); camera.lookAt(...cam.look); camera.updateProjectionMatrix();
  renderer.render(B.scene, camera);
  lc.drawImage(gl, 0, 0, lw, lh); SCREEN.post(lc, lw, lh, ST); drawHUD(f);
  ctx.imageSmoothingEnabled = ST.upscale !== 'nearest'; ctx.drawImage(low, 0, 0, W, H); SCREEN.glow(ctx, out, W, H, ST);
};
window.ready = true;
