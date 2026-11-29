// Motor lowpolyv5final. Contrato com scripts/engine_render.mjs: canvas #c 1080x1920, window.renderFrame(f), window.ready.
// Pipeline: three.js em 1080x1920 (bordas lisas, cel shading) -> grade/bloom leve -> HUD e legendas em pixel-art desenhados a 360x640 e ampliados SEM suavização.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { SCREEN } from './fx.js';
import { drawText, textWidth } from './font.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30, ST = Object.assign({ sat: 1.08, contrast: 1.03, bloom: 0.06, vignette: 0 }, STORY.STYLE || {});
const lw = 360, lh = 640, K = W / lw;
const out = document.getElementById('c'), ctx = out.getContext('2d');
const gl = document.createElement('canvas'), hud = document.createElement('canvas'); hud.width = lw; hud.height = lh; const hc = hud.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 1500);
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = { linear: (t) => t, inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {};

function build(shot) {
  if (built[shot.id]) return built[shot.id];
  const spec = typeof shot.scene === 'string' ? { type: shot.scene } : (shot.scene || {}), sc = REGISTRY.scenes[spec.type || 'dia'](spec);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(spec.bg ?? sc.bg); if (sc.fog) scene.fog = new THREE.Fog(spec.bg ?? sc.bg, spec.fogNear ?? 120, sc.fog);
  const night = spec.type === 'noite' || spec.type === 'sala', L = Object.assign(night ? { amb: 0x6a7ab8, ambI: 0.75, sun: 0xaab8ff, sunI: 0.9, pos: [-6, 12, 8], hemiG: 0x1a2040 } : { amb: 0xdbeeff, ambI: 0.85, sun: 0xfff4dc, sunI: 1.5, pos: [10, 18, 12], hemiG: 0x7aa84a }, STORY.LIGHT || {}, shot.light || {});
  scene.add(new THREE.HemisphereLight(L.amb, L.hemiG, L.ambI)); const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.set(...L.pos); scene.add(sun);
  scene.add(sc.g);
  const props = (shot.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return { p, o }; });
  return (built[shot.id] = { scene, sc, props });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];
function camAt(c, u, f) {
  let pos, look, fov;
  if (c.keys) { const ks = c.keys, n = ks.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = (ease[c.ease || 'inOut'] || ease.inOut)(x - i); pos = lerp3(ks[i].pos, ks[i + 1].pos, t); look = lerp3(ks[i].look, ks[i + 1].look, t); fov = ks[i].fov + (ks[i + 1].fov - ks[i].fov) * t; }
  else if (c.orbit) { const o = c.orbit, a = (o.start + (o.end - o.start) * (ease[c.ease || 'inOut'](u))) * D; pos = [o.center[0] + Math.sin(a) * o.radius, o.height, o.center[2] + Math.cos(a) * o.radius]; look = o.look || o.center; fov = o.fov || 45; }
  else { const A = c.from, Z = c.to || c.from, e = (ease[c.ease || 'inOut'] || ease.inOut)(u); pos = lerp3(A.pos, Z.pos || A.pos, e); look = lerp3(A.look, Z.look || A.look, e); fov = (A.fov || 45) + (((Z.fov ?? A.fov) || 45) - (A.fov || 45)) * e; }
  if (c.shake) { const s = c.shake, t = f / FPS; pos = [pos[0] + Math.sin(t * 37) * s, pos[1] + Math.sin(t * 29 + 1) * s, pos[2] + Math.sin(t * 23 + 2) * s]; }
  return { pos, look, fov };
}

// ---------- HUD (pixel-art 360x640) ----------
const HUD = STORY.HUD || {}, on = (o, f) => f >= o.a && f <= o.b;
const CHIP = { yellow: ['#ffd23c', '#1a1200', '#6a5000'], red: ['#d83a2a', '#ffffff', '#4a0a05'], green: ['#3aa860', '#ffffff', '#0a3a1a'], blue: ['#2f6fd0', '#ffffff', '#0a1f4a'], white: ['#f2f4f8', '#1a1a22', '#555a66'], dark: ['#0e1430', '#ffd23c', '#ffd23c'] };
const toScreen = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * lw, (-p.y * 0.5 + 0.5) * lh, p.z]; };
function anchorPos(a, B) { if (!a) return null; if (Array.isArray(a)) return new THREE.Vector3(...a); const e = B.props[a.prop ?? 0]; if (!e) return null; const l = e.o.userData.anchors && e.o.userData.anchors[a.name]; const v = (l ? l.clone() : new THREE.Vector3()); if (a.off) v.add(new THREE.Vector3(...a.off)); return e.o.localToWorld(v); }
function chip(c, f, B) {
  const [bg, fg, bd] = CHIP[c.kind || 'yellow'], lines = Array.isArray(c.text) ? c.text : [c.text], sc = c.size || 1, shown = lines.map((l, i) => l.slice(0, Math.max(0, Math.floor((f - c.a) / FPS * 40) - (i ? lines[0].length : 0))));
  const w = Math.max(...lines.map((l) => textWidth(l, sc))) + 6, h = lines.length * 9 * sc + 3; let x = c.x, y = c.y, tgt = null; const p = anchorPos(c.anchor, B);
  if (p) { const s = toScreen(p); if (s[2] > 1) return; tgt = [s[0], s[1]]; if (c.x === undefined) { x = s[0] + (c.dx ?? 12) - (c.align === 'right' ? w : 0); y = s[1] + (c.dy ?? -30); } }
  x = Math.round(clamp(x, 2, lw - w - 2)); y = Math.round(y);
  if (tgt && c.leader !== false) { hc.strokeStyle = c.leaderColor || '#ffd23c'; hc.lineWidth = 1; hc.beginPath(); hc.moveTo(Math.round(x + w / 2) + 0.5, y + h + (y < tgt[1] ? 0 : -h) + 0.5); hc.lineTo(Math.round(tgt[0]) + 0.5, Math.round(tgt[1]) + 0.5); hc.stroke(); hc.fillStyle = c.leaderColor || '#ffd23c'; hc.fillRect(Math.round(tgt[0]) - 1, Math.round(tgt[1]) - 1, 3, 3); }
  hc.fillStyle = bd; hc.fillRect(x - 1, y - 1, w + 2, h + 2); hc.fillStyle = bg; hc.fillRect(x, y, w, h); shown.forEach((t, i) => drawText(hc, t, x + 3, y + 2 + i * 9 * sc, sc, fg));
}
function gaugePanel(g, f) {
  const x = g.x ?? 3, y = g.y ?? 4, w = g.w ?? 112, h = 10 + g.rows.length * 14 + 3; hc.fillStyle = '#05080f'; hc.fillRect(x - 1, y - 1, w + 2, h + 2); hc.fillStyle = '#0c1228'; hc.fillRect(x, y, w, h);
  g.rows.forEach((r, i) => { const yy = y + 5 + i * 14, k = clamp((f - g.a) / Math.max(1, g.b - g.a)); drawText(hc, r.label, x + 4, yy, 1, '#aab4d0'); const n = r.n || 20, bx = x + 4, bw = (w - 8) / n; const fill = r.from !== undefined ? r.from + (r.to - r.from) * k : (r.fill ?? 0); for (let j = 0; j < n; j++) { const lit = j < Math.round(fill * n); hc.fillStyle = lit ? (j / n > (r.hot ?? 2) ? '#e84a3a' : (r.color || '#3ad05a')) : '#2a3250'; hc.fillRect(Math.round(bx + j * bw), yy + 9, Math.max(1, Math.floor(bw) - 1), 3); } });
}
function barPanel(b, f) {
  const x = b.x ?? 3, y = b.y ?? 4, w = b.w ?? 150, k = clamp((f - b.a) / Math.max(1, b.b - b.a)), v = b.from + (b.to - b.from) * k; hc.fillStyle = '#ffd23c'; hc.fillRect(x - 1, y - 1, w + 2, 36); hc.fillStyle = '#0c1228'; hc.fillRect(x, y, w, 34);
  drawText(hc, b.label, x + 4, y + 4, 1, '#aab4d0'); drawText(hc, b.valueText ? b.valueText(v) : v.toFixed(1), x + w - 4, y + 4, 1, '#ffd23c', { align: 'right' });
  const n = 24; for (let j = 0; j < n; j++) { hc.fillStyle = j < Math.round(clamp(v / b.max) * n) ? '#ffd23c' : '#2a3250'; hc.fillRect(x + 4 + j * ((w - 8) / n), y + 14, Math.floor((w - 8) / n) - 1, 8); } drawText(hc, b.sub || '', x + w / 2, y + 26, 1, '#aab4d0', { align: 'center' });
}
function xmark(m, B) { const p = anchorPos(m.anchor, B); if (!p) return; const s = toScreen(p); if (s[2] > 1) return; const r = m.size || 18; hc.strokeStyle = '#d83a2a'; hc.lineWidth = 3; hc.beginPath(); hc.moveTo(s[0] - r, s[1] - r); hc.lineTo(s[0] + r, s[1] + r); hc.moveTo(s[0] + r, s[1] - r); hc.lineTo(s[0] - r, s[1] + r); hc.stroke(); }
function icon(i) { hc.fillStyle = '#fff'; hc.fillRect(i.x - 1, i.y - 1, i.w + 2, i.w + 2); hc.fillStyle = '#f2f4f8'; hc.fillRect(i.x, i.y, i.w, i.w); hc.fillStyle = '#1a1a22'; if (i.kind === 'heat') { hc.fillRect(i.x + 6, i.y + 20, 28, 5); for (let k = 0; k < 3; k++) hc.fillRect(i.x + 10 + k * 8, i.y + 8, 2, 8); } else hc.fillRect(i.x + 8, i.y + 8, 24, 24); }
function captions(f) {
  const t = f / FPS, W2 = STORY.WORDS || []; if (!W2.length || HUD.captions === false) return;
  const i = W2.findIndex((x) => t >= x.s && t < x.e + 0.05); if (i < 0) return; // palavra atual -> trecho de até 3 palavras (quebra em pontuação ou >18 caracteres)
  let a = i; while (a > 0 && !/[.,;:!?]$/.test(W2[a - 1].w) && i - a < 2 && (W2[a - 1].w + ' ' + W2[a].w).length < 18 && W2[a].s - W2[a - 1].e < 0.5) a--; const b = Math.min(W2.length - 1, a + 2); let e = a; while (e < b && !/[.,;:!?]$/.test(W2[e].w) && (W2.slice(a, e + 2).map((x) => x.w).join(' ')).length < 20) e++;
  const text = W2.slice(a, e + 1).map((x) => x.w.replace(/[.,;:!?]$/, '')).join(' ').toUpperCase(), c = Object.assign({ y: 0.68, scale: 2, color: '#ffd23c', outline: '#241600' }, HUD.caption || {});
  drawText(hc, text, lw / 2, lh * c.y - 7, c.scale, c.color, { align: 'center', outline: 1, outlineColor: c.outline });
}
function drawHUD(f, B) {
  hc.clearRect(0, 0, lw, lh); hc.imageSmoothingEnabled = false;
  (HUD.xmarks || []).forEach((m) => on(m, f) && xmark(m, B)); (HUD.gauges || []).forEach((g) => on(g, f) && gaugePanel(g, f)); (HUD.bars || []).forEach((b) => on(b, f) && barPanel(b, f)); (HUD.icons || []).forEach((i) => on(i, f) && icon(i));
  (HUD.chips || []).forEach((c) => on(c, f) && chip(c, f, B)); captions(f);
  if (HUD.handle) drawText(hc, HUD.handle, lw - 4, lh - 10, 1, 'rgba(255,255,255,0.5)', { align: 'right' });
}

window.renderFrame = (f) => {
  const shot = shotAt(f), B = build(shot), t = (f - shot.a) / FPS + (shot.t0 || 0), u = clamp((f - shot.a) / Math.max(1, shot.b - shot.a)), p = Object.assign({}, shot.p || {});
  if (B.sc.update) B.sc.update(t, p);
  B.props.forEach(({ p: pp, o }) => {
    if (pp.move) { const e = (ease[pp.ease || 'linear'] || ease.linear)(u); o.position.set(...lerp3(pp.pos || [0, 0, 0], pp.move, e)); }
    if (pp.spin) o.rotation.y = pp.spin * D * t; if (pp.rotTo) { const e = (ease[pp.ease || 'inOut'])(u); o.rotation.set(...lerp3([(pp.rotX || 0), (pp.rotY || 0), (pp.rotZ || 0)], pp.rotTo, e).map((v) => v * D)); }
    if (o.userData.update) o.userData.update(t, Object.assign({}, p, pp.p || {}, pp.anim ? pp.anim(u, t) : {}));
  });
  const cam = camAt(shot.cam, u, f);
  camera.fov = cam.fov; camera.position.set(...cam.pos); camera.up.set(Math.sin(((shot.cam.roll || 0) * u) * D), Math.cos(((shot.cam.roll || 0) * u) * D), 0); camera.lookAt(...cam.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  B.scene.updateMatrixWorld(true); renderer.render(B.scene, camera);
  SCREEN.grade(ctx, ST); ctx.drawImage(gl, 0, 0, W, H); ctx.filter = 'none'; SCREEN.glow(ctx, out, W, H, ST);
  drawHUD(f, B); ctx.imageSmoothingEnabled = false; ctx.drawImage(hud, 0, 0, W, H);
};
window.ready = true;
