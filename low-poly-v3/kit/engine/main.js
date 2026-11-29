// Motor low-poly-v3: render 3D a 360×640 → dither Bayer → HUD pixel-art no mesmo quadro → ampliação linear ×3 → bloom/vinheta.
// Contrato com o driver (scripts/engine_render.mjs): canvas #c 1080×1920, window.renderFrame(f), window.ready. story.js: FPS, TOTAL, WORDS, SHOTS, STYLE, LIGHT, HUD.
import * as THREE from './lib/three.module.js';
import { REGISTRY, preload } from './models.js';
import { SCREEN } from './fx.js';
import * as STORY from './story.js';
await preload();
const W = 1080, H = 1920, FPS = STORY.FPS || 30, ST = Object.assign({ pixelScale: 3 }, STORY.STYLE || {}), lw = Math.round(W / ST.pixelScale), lh = Math.round(H / ST.pixelScale);
const out = document.getElementById('c'), ctx = out.getContext('2d');
const gl = document.createElement('canvas'), low = document.createElement('canvas'); low.width = lw; low.height = lh; const lc = low.getContext('2d', { willReadFrequently: true });
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(lw, lh, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 400);
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ease = { linear: (t) => t, inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t };
const HUD = STORY.HUD || {}, PIX = '"Press Start 2P", "Courier New", monospace', CY = '#5fe0ff', OR = '#ffa030', NV = 'rgba(6,14,27,0.9)';
const built = {};
function build(shot) {
  if (built[shot.id]) return built[shot.id];
  const spec = typeof shot.scene === 'string' ? { type: shot.scene } : (shot.scene || {}), sc = REGISTRY.scenes[spec.type || Object.keys(REGISTRY.scenes)[0]](spec);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(sc.bg); scene.fog = new THREE.Fog(sc.bg, 10, sc.fog);
  const L = Object.assign({ amb: 0x8f98d8, ambI: 0.95, sun: 0xffe6d0, sunI: 1.25, pos: [4, 9, 6], hemiG: 0x1a1e40 }, STORY.LIGHT || {}, shot.light || {});
  scene.add(new THREE.HemisphereLight(L.amb, L.hemiG, L.ambI)); const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.set(...L.pos); scene.add(sun);
  const flash = new THREE.PointLight(0xffd090, 0, 30); scene.add(flash); scene.add(sc.g);
  const props = (shot.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.rotation.y = (p.rotY || 0) * D; if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return { p, o }; });
  return (built[shot.id] = { scene, sc, props, flash });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];
const keyVal = (keys, f, def = 0) => { if (!keys || !keys.length) return def; if (f <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) { const [f0, v0] = keys[i - 1], [f1, v1] = keys[i]; return v0 + (v1 - v0) * (f - f0) / Math.max(1, f1 - f0); } return keys[keys.length - 1][1]; };
const on = (o, f) => f >= o.a && f <= o.b;
function panel(x, y, w, h, border = CY) { lc.fillStyle = NV; lc.fillRect(x, y, w, h); lc.strokeStyle = border; lc.lineWidth = 1; lc.strokeRect(x + .5, y + .5, w - 1, h - 1); }
function hud(f) {
  lc.textBaseline = 'top';
  (HUD.boxes || []).forEach((b) => { if (!on(b, f)) return; const sz = b.size || 8, lines = b.lines, w = b.w || 200, x = Math.round((lw - w) / 2), h = lines.length * (sz + 5) + 9, grow = clamp((f - b.a) / 3);
    panel(x, b.y, w, Math.max(3, h * grow)); if (grow < 1) return; let left = Math.floor((f - b.a - 2) * 20 / FPS);
    lines.forEach(([txt, col], i) => { const s = txt.slice(0, Math.max(0, left)); left -= txt.length; lc.font = `bold ${sz}px ${PIX}`; lc.textAlign = 'center'; lc.fillStyle = col || '#fff'; lc.fillText(s, lw / 2, b.y + 5 + i * (sz + 5)); }); });
  (HUD.tags || []).forEach((t) => { if (!on(t, f)) return; const c = t.kind === 'slow' ? CY : OR; lc.font = `bold 7px ${PIX}`; lc.textAlign = 'left'; const w = lc.measureText(t.text).width + 8; panel(4, 4, w, 13, c); lc.fillStyle = c; lc.fillText(t.text, 8, 7); });
  (HUD.speed || []).forEach((t) => { if (!on(t, f)) return; lc.font = `bold 10px ${PIX}`; lc.textAlign = 'right'; lc.fillStyle = OR; lc.fillText(t.text, lw - 5, 6); });
  (HUD.steps || []).forEach((s) => { if (!on(s, f)) return; const w = s.w || 90; panel(4, lh - 24, w, 16); lc.fillStyle = CY; lc.fillRect(4, lh - 24, 16, 16); lc.fillStyle = '#081028'; lc.font = `bold 9px ${PIX}`; lc.textAlign = 'center'; lc.fillText(String(s.n), 12, lh - 20); lc.fillStyle = '#fff'; lc.font = `bold 6px ${PIX}`; lc.textAlign = 'left'; lc.fillText(s.text, 24, lh - 19); });
  (HUD.labels || []).forEach((l) => { if (!on(l, f)) return; lc.strokeStyle = '#fff'; lc.beginPath(); lc.moveTo(l.x, l.y); lc.lineTo(l.tx, l.ty); lc.stroke(); lc.fillStyle = '#fff'; lc.fillRect(l.x - 1, l.y - 1, 3, 3); lc.font = `bold 6px ${PIX}`; lc.textAlign = 'left'; const w = lc.measureText(l.text).width + 6; panel(l.tx, l.ty - 6, w, 12, '#fff'); lc.fillStyle = '#fff'; lc.fillText(l.text, l.tx + 3, l.ty - 3); });
  // mostrador de RPM (sempre)
  { const r = 15, cx = lw - r - 6, cy = lh - r - 8, rpm = keyVal(HUD.rpmKeys, f, HUD.rpm || 102), mx = HUD.rpmMax || 3000; lc.fillStyle = NV; lc.beginPath(); lc.arc(cx, cy, r, 0, 7); lc.fill(); lc.strokeStyle = CY; lc.stroke();
    const a = (135 + clamp(rpm / mx) * 270) * D; lc.strokeStyle = '#fff'; lc.beginPath(); lc.moveTo(cx, cy); lc.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); lc.stroke();
    lc.font = `bold 5px ${PIX}`; lc.textAlign = 'center'; lc.fillStyle = OR; lc.fillText(Math.round(rpm) + ' RPM', cx, cy + r + 1); }
  lc.font = `6px ${PIX}`; lc.textAlign = 'left'; lc.fillStyle = 'rgba(255,255,255,0.55)'; lc.fillText(HUD.handle || '@seucanal', 4, Math.round(lh * 0.708));
}
window.renderFrame = (f) => {
  const shot = shotAt(f), B = build(shot), t = (f - shot.a) / FPS + (shot.t0 || 0), u = clamp((f - shot.a) / Math.max(1, shot.b - shot.a)), eu = (ease[shot.ease || 'inOut'] || ease.inOut)(u);
  let fl = 0;
  B.props.forEach(({ p, o }) => {
    const e = (ease[p.ease || 'linear'] || ease.linear)(u); o.position.set(...(p.move ? lerp3(p.pos || [0, 0, 0], p.move, e) : (p.pos || [0, 0, 0])));
    const pp = {}; for (const [k, v] of Object.entries(p.anim || {})) pp[k] = keyVal(v, f - shot.a); if (p.follow) { const tg = B.props[p.follow].o; o.position.add(tg.position); }
    if (o.userData.update) o.userData.update(t, Object.assign({}, shot.p || {}, p.p || {}, pp)); if (pp.flash) fl = Math.max(fl, pp.flash);
  });
  B.flash.intensity = fl * 60; if (shot.flashAt) B.flash.position.set(...shot.flashAt);
  const c = shot.cam, A = c.from, Z = c.to || c.from, sh = keyVal(shot.shake, f - shot.a, 0);
  const pos = lerp3(A.pos, Z.pos, eu), look = lerp3(A.look, Z.look, eu); camera.fov = A.fov + (Z.fov - A.fov) * eu;
  camera.position.set(pos[0] + Math.sin(f * 7.1) * sh, pos[1] + Math.cos(f * 9.3) * sh, pos[2]); camera.lookAt(...look); camera.rotation.z += (c.roll || 0) * D; camera.updateProjectionMatrix();
  renderer.render(B.scene, camera);
  lc.imageSmoothingEnabled = false; lc.drawImage(gl, 0, 0, lw, lh); SCREEN.post(lc, lw, lh, ST); hud(f);
  ctx.imageSmoothingEnabled = ST.upscale !== 'nearest'; ctx.drawImage(low, 0, 0, W, H); SCREEN.glow(ctx, W, H, ST);
  if (fl > .6) { ctx.fillStyle = `rgba(252,255,216,${(fl - .6) * .5})`; ctx.fillRect(0, 0, W, H); }
};
window.ready = true;
