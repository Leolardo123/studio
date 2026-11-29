// Motor stick-slacker. Contrato: canvas #c 1080x1920, window.renderFrame(f), window.ready. Constantes de movimento: anim.js (medidas em motion.md).
// Pipeline: three.js (cor + profundidade) -> DOF leve -> bloom/vinheta/grade -> transição do corte (seco | flash | whip) -> VFX 2D (faíscas, brilho) -> HUD.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { SCREEN } from './fx.js';
import { M, ease, clamp } from './anim.js';
import * as HUDK from './hud.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30, ST = Object.assign({ sat: 1.12, contrast: 1.05, bloom: 0.16, vignette: 0.24, dof: true, blur: 10 }, STORY.STYLE || {});
const out = document.getElementById('c'), ctx = out.getContext('2d');
const cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, glc = cv(), half = () => { const c = document.createElement('canvas'); c.width = W >> 1; c.height = H >> 1; return c.getContext('2d', { willReadFrequently: true }); };
const hC = half(), hD = half(), hB = half();
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.2, 300), depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking });
const D = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {}, CH = HUDK.chunks(STORY.WORDS || []), HUD = STORY.HUD || {};
function build(s) {
  if (built[s.id]) return built[s.id];
  const spec = typeof s.scene === 'string' ? { type: s.scene } : (s.scene || {}), sc = REGISTRY.scenes[spec.type || 'card'](spec), scene = new THREE.Scene(); scene.background = new THREE.Color(spec.bg ?? sc.bg);
  const L = Object.assign({ amb: 0xe8e0ff, ambI: 0.9, key: 0xfff0d8, keyI: 1.5, pos: [4, 8, 6], ground: 0x6a4a30 }, STORY.LIGHT || {}, s.light || {});
  scene.add(new THREE.HemisphereLight(L.amb, L.ground, L.ambI)); const k = new THREE.DirectionalLight(L.key, L.keyI); k.position.set(...L.pos); scene.add(k); scene.add(sc.g);
  const actors = (s.actors || []).map((a) => { const r = REGISTRY.actors[a.type || 'bean'](a.opts || {}), h = new THREE.Group(); h.add(r.root); h.position.set(...(a.pos || [0, 0, 0])); h.rotation.y = (a.rotY || 0) * D; if (a.rotZ) h.rotation.z = a.rotZ * D; scene.add(h); return { a, r, h }; });
  const props = (s.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return { p, o }; });
  return (built[s.id] = { scene, sc, actors, props, flat: !!sc.flat });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];
function camera(c, u, f, s) {
  const A = c.from, Z = c.to || c.from, e = (ease[c.ease || 'inOut'])(u); let pos = lerp3(A.pos, Z.pos || A.pos, e), look = lerp3(A.look, Z.look || A.look, e), fov = lerp(A.fov || 40, (Z.fov ?? A.fov) || 40, e);
  if (c.punch) { const df = f - s.a - Math.round(c.punch.at * FPS); if (df >= 0) fov /= lerp(1, c.punch.scale ?? M.PUNCH_IN_SCALE, ease.out(clamp(df / (c.punch.frames ?? M.PUNCH_IN_FRAMES)))); }  // m3: punch-in
  if (c.slowPush) fov /= 1 + M.SLOW_PUSH_PER_S * (f - s.a) / FPS;  // u4/u6: +11%/s
  if (c.shake) { const t = f / FPS; pos = [pos[0] + Math.sin(t * 41) * c.shake, pos[1] + Math.sin(t * 33 + 1) * c.shake, pos[2]]; }
  return { pos, look, fov, roll: lerp(c.roll || 0, c.rollTo ?? c.roll ?? 0, e) };
}
function anchor(an, B) { if (!an) return null; if (Array.isArray(an)) return new THREE.Vector3(...an); const e = an.actor !== undefined ? B.actors[an.actor] : B.props[an.prop || 0]; if (!e) return null; const obj = e.r ? e.r.root : e.o, l = obj.userData.anchors && obj.userData.anchors[an.name]; const v = l ? l.clone() : new THREE.Vector3(); if (an.off) v.add(new THREE.Vector3(...an.off)); return (e.h || e.o).localToWorld(v); }
const scr = (v) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; };
const on = (o, f) => f >= o.a && f <= o.b;
window.renderFrame = (f) => {
  const s = shotAt(f), B = build(s), t = (f - s.a) / FPS, u = clamp((f - s.a) / Math.max(1, s.b - s.a)), P = s.p || {};
  B.actors.forEach(({ a, r, h }) => { let cur = { anim: a.anim || 'stand', p: { ...(a.p || {}) } }; (a.seq || []).forEach((q) => { if (t >= q.at) cur = { anim: q.anim ?? cur.anim, p: { ...cur.p, ...(q.p || {}) } }; }); if (a.move) h.position.set(...lerp3(a.pos || [0, 0, 0], a.move, ease[a.ease || 'inOut'](u))); r.pose(cur.anim, t, cur.p); });
  B.props.forEach(({ p, o }) => { if (p.move) o.position.set(...lerp3(p.pos || [0, 0, 0], p.move, ease[p.ease || 'inOut'](clamp((u - (p.u0 || 0)) / ((p.u1 ?? 1) - (p.u0 || 0)))))); if (p.spin) o.rotation.y = p.spin * D * t; if (o.userData.update) o.userData.update(t, { ...P, ...(p.p || {}) }); });
  if (B.sc.update) B.sc.update(t, P);   // cenas animadas (ex.: água do lago)
  const c = camera(s.cam, u, f, s); cam.fov = c.fov; cam.position.set(...c.pos); cam.up.set(Math.sin(c.roll * D), Math.cos(c.roll * D), 0); cam.lookAt(...c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); B.scene.updateMatrixWorld(true);
  renderer.render(B.scene, cam); ctx.filter = `saturate(${ST.sat}) contrast(${ST.contrast})`; ctx.drawImage(glc, 0, 0); ctx.filter = 'none';
  const dof = s.dof || {}; if (ST.dof && !B.flat && !dof.off) { hC.drawImage(out, 0, 0, W >> 1, H >> 1); B.scene.overrideMaterial = depthMat; renderer.render(B.scene, cam); B.scene.overrideMaterial = null; hD.drawImage(glc, 0, 0, W >> 1, H >> 1); hB.filter = `blur(${(dof.blur ?? ST.blur) / 2}px)`; hB.drawImage(hC.canvas, 0, 0); hB.filter = 'none';
    SCREEN.dof(ctx, W, H, hC, hD, hB, { near: 0.2, far: 300, focus: dof.focus ?? Math.hypot(...c.look.map((v, i) => v - c.pos[i])), range: dof.range ?? 3, max: dof.max ?? 1 }); }
  SCREEN.bloom(ctx, W, H, s.bloom ?? ST.bloom); SCREEN.vignette(ctx, W, H, ST.vignette);
  if (s.transition === 'whip' && f - s.a < M.WHIP_FRAMES) SCREEN.whip(ctx, W, H); if (s.transition === 'flash') SCREEN.flash(ctx, W, H, f - s.a);
  (s.vfx || []).forEach((v) => { const p = anchor(v.anchor, B); if (!p) return; const q = scr(p), df = f - s.a - Math.round(v.at * FPS); if (v.type === 'sparks') SCREEN.sparks(ctx, q[0], q[1], df, v.size || 1); else SCREEN.glint(ctx, q[0], q[1], df, v.size || 1); });
  (HUD.cards || []).forEach((o) => on(o, f) && HUDK.card(ctx, W, H, o, f, FPS));
  (HUD.titles || []).forEach((o) => on(o, f) && HUDK.title(ctx, W, H, o, f)); (HUD.counters || []).forEach((o) => on(o, f) && HUDK.counters(ctx, W, H, o, f)); (HUD.numbers || []).forEach((o) => on(o, f) && HUDK.number(ctx, W, H, o, f));
  (HUD.boxes || []).forEach((o) => { if (!on(o, f)) return; let at = null; if (o.anchor && shotAt(f) === s) { const p = anchor(o.anchor, B); if (p) { const q = scr(p); at = [q[0] + (o.dx || 0), q[1] + (o.dy ?? -140)]; } } HUDK.box(ctx, W, H, o, f, at); });
  (HUD.labels || []).forEach((o) => { if (!on(o, f)) return; let tg = null; if (o.target) { const p = anchor(o.target, B); if (p) tg = scr(p); } HUDK.label(ctx, W, H, o, f, null, tg); });
  if (HUD.captions !== false) HUDK.caption(ctx, W, H, CH, f, FPS, s.captionY ?? M.CAPTION_Y_DEFAULT, HUD.caption);
};
window.ready = true;
