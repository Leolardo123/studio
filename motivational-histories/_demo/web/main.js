// Motor motivational-histories. Contrato com scripts/engine_render.mjs: canvas #c (aqui 1280x720, 16:9), window.renderFrame(f), window.ready.
// Pipeline: three.js (cor + mapa de profundidade) -> DOF por profundidade -> grade/vinheta/grão -> legendas em balão, cartões de citação, termômetro e relógio (2D, texto suave).
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { SCREEN } from './fx.js';
import * as STORY from './story.js';

const W = 1280, H = 720, FPS = STORY.FPS || 30, ST = Object.assign({ vignette: 0.55, grain: 0.04, dof: true, blur: 7, maxBlur: 1, grade: {} }, STORY.STYLE || {});
const out = document.getElementById('c'), ctx = out.getContext('2d');
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, gl = mk(), cC = mk(), cD = mk(), cB = mk();
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(35, W / H, 0.5, 80);
const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking });
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = { linear: (t) => t, inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {};

function build(shot) {
  if (built[shot.id]) return built[shot.id];
  const spec = typeof shot.scene === 'string' ? { type: shot.scene } : (shot.scene || {}), sc = REGISTRY.scenes[spec.type || 'void'](spec);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(spec.bg ?? sc.bg);
  const L = Object.assign({ amb: 0x8a96c8, ambI: 0.7, key: 0xffe2b8, keyI: 1.2, pos: [3, 5, 6], rim: 0x6a8aff, rimI: 0.5 }, STORY.LIGHT || {}, shot.light || {});
  scene.add(new THREE.AmbientLight(L.amb, L.ambI)); const key = new THREE.DirectionalLight(L.key, L.keyI); key.position.set(...L.pos); scene.add(key); const rim = new THREE.DirectionalLight(L.rim, L.rimI); rim.position.set(-4, 3, -3); scene.add(rim);
  scene.add(sc.g);
  const actors = (shot.actors || []).map((a) => { const r = REGISTRY.actors[a.type || 'stick'](a.opts || {}); const h = new THREE.Group(); h.add(r.root); h.position.set(...(a.pos || [0, 0, 0])); h.rotation.y = (a.rotY || 0) * D; scene.add(h); return { a, r, h }; });
  const props = (shot.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return { p, o }; });
  return (built[shot.id] = { scene, sc, actors, props });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];
function camAt(c, u, f) {
  let pos, look, fov;
  if (c.keys) { const ks = c.keys, n = ks.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = (ease[c.ease || 'inOut'] || ease.inOut)(x - i); pos = lerp3(ks[i].pos, ks[i + 1].pos, t); look = lerp3(ks[i].look, ks[i + 1].look, t); fov = lerp(ks[i].fov, ks[i + 1].fov, t); }
  else { const A = c.from, Z = c.to || c.from, e = (ease[c.ease || 'inOut'] || ease.inOut)(u); pos = lerp3(A.pos, Z.pos || A.pos, e); look = lerp3(A.look, Z.look || A.look, e); fov = lerp(A.fov || 35, (Z.fov ?? A.fov) || 35, e); }
  const hh = c.handheld ?? 0.006, t = f / FPS; if (hh) { pos = [pos[0] + Math.sin(t * 0.9) * hh, pos[1] + Math.sin(t * 1.3 + 1) * hh, pos[2] + Math.sin(t * 0.7 + 2) * hh]; }
  return { pos, look, fov };
}
const toScreen = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; };
const SANS = '"Comic Neue", "Comic Sans MS", "Chalkboard SE", "Segoe Print", "DejaVu Sans", sans-serif', SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, "DejaVu Serif", Georgia, serif';
const HUD = STORY.HUD || {}, on = (o, f) => f >= o.a && f <= o.b, fade = (o, f, fi = 15, fo = 15) => clamp(Math.min((f - o.a) / fi, (o.b - f) / fo));
function anchorOf(an, B) { if (!an) return null; if (Array.isArray(an)) return new THREE.Vector3(...an); const e = an.actor !== undefined ? B.actors[an.actor] : B.props[an.prop || 0]; if (!e) return null; const loc = (e.r ? e.r.root : e.o).userData.anchors; const v = (loc && loc[an.name || 'head']) ? loc[an.name || 'head'].clone() : new THREE.Vector3(0, 2, 0); if (an.off) v.add(new THREE.Vector3(...an.off)); return (e.h || e.o).localToWorld(v); }
function subs(f, B) {
  (HUD.subs || []).forEach((s) => { if (!on(s, f)) return; const k = fade(s, f, 6, 6), full = s.text, n = Math.min(full.length, Math.ceil((f - s.a) / FPS * 38)), text = full.slice(0, n), size = s.size || 28;
    let x = (s.x ?? 0.5) * W, y = (s.y ?? 0.15) * H; if (s.anchor) { const p = anchorOf(s.anchor, B); if (p) { const q = toScreen(p); x = q[0] + (s.dx || 0); y = q[1] + (s.dy ?? -60); } }
    ctx.save(); ctx.globalAlpha = k; ctx.font = `bold ${size}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const lines = (s.lines || [text]).length > 1 ? s.lines : [text], lh = size * 1.15, wid = Math.max(...(s.lines || [full]).map((l) => ctx.measureText(l).width)) + 40;
    if (s.smudge !== false) { ctx.filter = 'blur(14px)'; ctx.fillStyle = 'rgba(15,15,25,0.55)'; ctx.beginPath(); ctx.ellipse(x, y + (lines.length - 1) * lh / 2, wid / 2, lines.length * lh / 2 + 12, 0, 0, 7); ctx.fill(); ctx.filter = 'none'; }
    const shown = s.lines ? (() => { let left = n; return s.lines.map((l) => { const t = l.slice(0, Math.max(0, left)); left -= l.length; return t; }); })() : [text];
    shown.forEach((t, i) => { const yy = y + i * lh; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = s.outline || 'rgba(20,12,10,0.9)'; ctx.strokeText(t, x, yy); ctx.fillStyle = s.color || '#ffffff'; ctx.fillText(t, x, yy); }); ctx.restore(); });
}
function cards(f) {
  (HUD.cards || []).forEach((c) => { if (!on(c, f)) return; const k = fade(c, f, c.fi ?? 18, c.fo ?? 18); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.globalAlpha = k; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f2f2f2';
    if (c.kind === 'title') { ctx.font = `${c.size || 44}px ${SERIF}`; ctx.letterSpacing = '8px'; ctx.fillText(c.lines[0], W / 2, H / 2 - 6); ctx.letterSpacing = '0px'; if (c.sub) { ctx.font = `italic 20px ${SERIF}`; ctx.fillStyle = '#9a9aa4'; ctx.fillText(c.sub, W / 2, H / 2 + 52); } }
    else { ctx.font = `italic ${c.size || 28}px ${SERIF}`; c.lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 - 20 + i * 38 - (c.lines.length - 1) * 19)); if (c.author) { ctx.font = `15px ${SERIF}`; ctx.fillStyle = '#8a8a94'; ctx.fillText('— ' + c.author, W / 2 + 120, H / 2 + c.lines.length * 22 + 28); } } ctx.restore(); });
}
function clocks(f) { (HUD.clocks || []).forEach((c) => { if (!on(c, f)) return; ctx.save(); ctx.globalAlpha = fade(c, f, 10, 10) * (c.alpha ?? 0.95); ctx.font = `600 ${c.size || 54}px ${SANS}`; ctx.textAlign = c.align || 'left'; ctx.fillStyle = c.color || '#e8ecf8'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.fillText(c.text, c.x * W, c.y * H); ctx.restore(); }); }
function thermo(f, B) {
  (HUD.thermo || []).forEach((t) => { if (!on(t, f)) return; const p = anchorOf(t.anchor, B); if (!p) return; const q = toScreen(p), k = clamp((f - t.a) / Math.max(1, t.b - t.a)), lvl = lerp(t.from ?? 0.2, t.to ?? 0.8, k), x = q[0] + (t.dx ?? 120), y = q[1] + (t.dy ?? 40), h = t.h || 150, a = fade(t, f, 10, 10);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(240,240,244,0.92)'; ctx.beginPath(); ctx.roundRect(x - 9, y, 18, h, 9); ctx.fill(); const col = lvl > 0.66 ? '#ff6a1a' : lvl > 0.4 ? '#ff9a3c' : '#4a8cff'; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - 5, y + h * (1 - lvl), 10, h * lvl + 4, 5); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + h + 10, 17, 0, 7); ctx.fillStyle = 'rgba(240,240,244,0.92)'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y + h + 10, 12, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = 'rgba(60,60,70,0.7)'; ctx.lineWidth = 1.5; for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(x + 9, y + 10 + i * (h - 20) / 7); ctx.lineTo(x + (i % 2 ? 14 : 18), y + 10 + i * (h - 20) / 7); ctx.stroke(); } ctx.restore(); });
}

window.renderFrame = (f) => {
  const shot = shotAt(f), B = build(shot), t = (f - shot.a) / FPS + (shot.t0 || 0), u = clamp((f - shot.a) / Math.max(1, shot.b - shot.a)), p = Object.assign({}, shot.p || {});
  if (B.sc.update) B.sc.update(t, p);
  B.actors.forEach(({ a, r, h }) => { let cur = { anim: a.anim || 'idle', p: a.p || {} }; (a.seq || []).forEach((s) => { if (t >= s.at) cur = { anim: s.anim ?? cur.anim, p: Object.assign({}, cur.p, s.p || {}) }; });
    if (a.move) h.position.set(...lerp3(a.pos || [0, 0, 0], a.move, (ease[a.ease || 'inOut'])(u))); r.pose(cur.anim, t, cur.p); });
  B.props.forEach(({ p: pp, o }) => { if (pp.move) o.position.set(...lerp3(pp.pos || [0, 0, 0], pp.move, (ease[pp.ease || 'inOut'])(u))); if (o.userData.update) o.userData.update(t, p); });
  const cam = camAt(shot.cam, u, f); camera.fov = cam.fov; camera.position.set(...cam.pos); camera.lookAt(...cam.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); B.scene.updateMatrixWorld(true);
  renderer.render(B.scene, camera); cC.getContext('2d').drawImage(gl, 0, 0);
  const dof = shot.dof || {}, useDof = ST.dof && dof.off !== true;
  if (useDof) { B.scene.overrideMaterial = depthMat; renderer.render(B.scene, camera); B.scene.overrideMaterial = null; cD.getContext('2d').drawImage(gl, 0, 0);
    const bc = cB.getContext('2d'); bc.filter = `blur(${dof.blur ?? ST.blur}px)`; bc.drawImage(cC, 0, 0); bc.filter = 'none';
    const fo = dof.focusTo !== undefined ? lerp(dof.focus ?? 4, dof.focusTo, u) : (dof.focus ?? Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]));
    SCREEN.dof(ctx, W, H, cC, cD, cB, { near: 0.5, far: 80, focus: fo, range: dof.range ?? 3, maxBlur: dof.max ?? ST.maxBlur }); } else ctx.drawImage(cC, 0, 0);
  SCREEN.finish(ctx, W, H, Object.assign({}, ST, shot.grade ? { grade: shot.grade } : {}), f); thermo(f, B); subs(f, B); clocks(f); cards(f);
  (HUD.fades || []).forEach((q) => { if (on(q, f)) { ctx.fillStyle = `rgba(0,0,0,${lerp(q.from, q.to, (f - q.a) / Math.max(1, q.b - q.a))})`; ctx.fillRect(0, 0, W, H); } });
};
window.ready = true;
