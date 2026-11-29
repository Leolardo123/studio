// Motor animacao-melhoria-continua. Contrato: canvas #c 1080x1920, window.renderFrame(f), window.ready. Constantes medidas: anim.js / motion.md.
// Pipeline: three.js com sombras (sol + céu) -> grade (bloom leve, tinta de calor, vinheta) -> transição do plano (corte | fade | blur | rewind | fly) -> HUD.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import './models_rua.js';
import { SCREEN } from './fx.js';
import { M, ease, clamp, popScale, blinkOn } from './anim.js';
import * as HK from './hud.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30, ST = Object.assign({ sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12 }, STORY.STYLE || {});
const out = document.getElementById('c'), ctx = out.getContext('2d');
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, glc = mk(), prevC = mk(), pctx = prevC.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = !!(STORY.STYLE && STORY.STYLE.shadows); renderer.shadowMap.type = THREE.BasicShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 500);
const D = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {}, HUD = STORY.HUD || {}, WORDS = STORY.WORDS || [];
function build(s) {
  if (built[s.id]) return built[s.id];
  const spec = typeof s.scene === 'string' ? { type: s.scene } : (s.scene || {}), sc = REGISTRY.scenes[spec.type || 'field'](spec), scene = new THREE.Scene(); scene.background = new THREE.Color(spec.bg ?? sc.bg);
  const L = Object.assign(sc.night ? { sky: 0x6a7ab8, ground: 0x2a2030, hemiI: 0.6, sun: 0xffc890, sunI: 0.6, pos: [3, 6, 5] } : { sky: 0xdfeeff, ground: 0x8cc84a, hemiI: 1.0, sun: 0xfff2dc, sunI: 2.2, pos: [8, 16, 10] }, STORY.LIGHT || {}, s.light || {});
  scene.add(new THREE.HemisphereLight(L.sky, L.ground, L.hemiI)); const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.set(...L.pos); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc2 = sun.shadow.camera; sc2.left = sc2.bottom = -20; sc2.right = sc2.top = 20; sc2.far = 80; sun.shadow.bias = -0.0005; scene.add(sun); scene.add(sc.g);
  const actors = (s.actors || []).map((a) => { const r = REGISTRY.actors[a.type || 'boneco'](a.opts || {}), h = new THREE.Group(); h.add(r.root); if (!renderer.shadowMap.enabled) { const bl = new THREE.Mesh(new THREE.CircleGeometry(0.55 * ((a.opts || {}).scale || 1), 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })); bl.rotation.x = -Math.PI / 2; bl.position.y = 0.02; h.add(bl); } /* sombra em blob: o mapa de sombras falha no ANGLE/Vulkan desta máquina */ h.position.set(...(a.pos || [0, 0, 0])); h.rotation.y = (a.rotY || 0) * D; scene.add(h); return { a, r, h }; });
  const props = (s.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); o.userData.baseScale = p.scale || 1; o.scale.setScalar(o.userData.baseScale); scene.add(o); return { p, o }; });
  return (built[s.id] = { scene, sc, actors, props });
}
const idx = (f) => { const i = STORY.SHOTS.findIndex((s) => f >= s.a && f <= s.b); return i < 0 ? STORY.SHOTS.length - 1 : i; };
function camera(c, u, f, s) {
  let pos, look, fov; if (c.keys) { const ks = c.keys, n = ks.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = ease[c.ease || 'inOut'](x - i); pos = lerp3(ks[i].pos, ks[i + 1].pos, t); look = lerp3(ks[i].look, ks[i + 1].look, t); fov = lerp(ks[i].fov, ks[i + 1].fov, t); }
  else { const A = c.from, Z = c.to || c.from; let e = ease[c.ease || 'inOut'](u); if (c.fly) e = ease.inOut(clamp((f - s.a) / M.WHIP_FLY_FRAMES)); pos = lerp3(A.pos, Z.pos || A.pos, e); look = lerp3(A.look, Z.look || A.look, e); fov = lerp(A.fov || 45, (Z.fov ?? A.fov) || 45, e); }
  (c.shake || []).forEach((k) => { const df = f - s.a - Math.round(k.at * FPS), n = k.frames || M.SHAKE_FRAMES; if (df >= 0 && df < n) { const a = (k.amp ?? 0.25) * (1 - df / n) * (df % 2 ? 1 : -1); pos = [pos[0] + a, pos[1] - a * 0.6, pos[2]]; look = [look[0] + a, look[1] - a * 0.6, look[2]]; } });   // impacto: tremida que troca de sinal a cada quadro e some em SHAKE_FRAMES
  return { pos, look, fov };
}
const scr = (v) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; };
function anchor(an, B) { if (!an) return null; const e = an.actor !== undefined ? B.actors[an.actor] : B.props[an.prop || 0]; if (!e) return null; const obj = e.r ? e.r.root : e.o, l = obj.userData.anchors && obj.userData.anchors[an.name]; const v = l ? l.clone() : new THREE.Vector3(); if (an.off) v.add(new THREE.Vector3(...an.off)); return scr((e.h || e.o).localToWorld(v)); }
const YEL = new THREE.Color(0xffd23c);
function draw3d(s, f, target) {
  const B = build(s), t = (f - s.a) / FPS, u = clamp((f - s.a) / Math.max(1, s.b - s.a)), P = s.p || {};
  B.actors.forEach(({ a, r, h }) => { let cur = { anim: a.anim || 'stand', p: { ...(a.p || {}) } }; (a.seq || []).forEach((q) => { if (t >= q.at) cur = { anim: q.anim ?? cur.anim, p: { ...cur.p, ...(q.p || {}) } }; }); if (a.keys) { const K = a.keys; let j = K.length - 1; for (let q = 1; q < K.length; q++) if (u <= K[q].u) { j = q; break; } const k0 = K[j - 1] || K[0], k1 = K[j], w = ease[k1.ease || 'inOut'](clamp((u - k0.u) / Math.max(1e-6, k1.u - k0.u))); h.position.set(...lerp3(k0.pos, k1.pos, w)); } else if (a.move) h.position.set(...lerp3(a.pos || [0, 0, 0], a.move, ease[a.ease || 'inOut'](clamp((u - (a.u0 || 0)) / ((a.u1 ?? 1) - (a.u0 || 0)))))); r.pose(cur.anim, t, cur.p); });
  B.props.forEach(({ p, o }) => { if (p.move) o.position.set(...lerp3(p.pos || [0, 0, 0], p.move, ease[p.ease || 'inOut'](clamp((u - (p.u0 || 0)) / ((p.u1 ?? 1) - (p.u0 || 0)))))); const base = o.userData.baseScale; if (p.at !== undefined) { const df = f - s.a - Math.round(p.at * FPS); o.visible = df >= 0; o.scale.setScalar(base * (df >= 0 ? popScale(df) : 0)); }
    if (o.userData.update) o.userData.update(t, { ...P, ...(p.p || {}), ...(p.anim ? p.anim(u, t) : {}) });
    const bl = p.blink; if (bl && o.userData.parts) { const on = blinkOn(f - s.a - Math.round(bl.at * FPS)); (o.userData.parts[bl.part] || []).forEach((m) => { if (!m.userData.c0) m.userData.c0 = m.material.color.clone(); m.material.color.copy(on ? YEL : m.userData.c0); }); } });   // f3: pisca amarelo 6 on / 3 off ×2
  const c = camera(s.cam, u, f, s); cam.fov = c.fov; cam.position.set(...c.pos); cam.lookAt(...c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); B.scene.updateMatrixWorld(true);
  renderer.render(B.scene, cam); target.filter = `saturate(${ST.sat}) contrast(${ST.contrast})`; target.drawImage(glc, 0, 0); target.filter = 'none';
  return { B, c };
}
window.renderFrame = (f) => {
  const i = idx(f), s = STORY.SHOTS[i], df = f - s.a, tr = s.transition || 'cut';
  if ((tr === 'fade' || tr === 'blur') && i > 0 && df < (tr === 'fade' ? M.FADE_FRAMES : M.BLUR_DISSOLVE_FRAMES)) draw3d(STORY.SHOTS[i - 1], f, pctx);   // plano anterior continua por baixo da transição
  const { B } = draw3d(s, f, ctx);
  SCREEN.grade(ctx, W, H, ST, s.tint);
  if (s.cam.fly) SCREEN.motionBlur(ctx, W, H, Math.sin(Math.PI * clamp(df / M.WHIP_FLY_FRAMES)), s.cam.flyDir || [0, 1]);
  if (tr === 'fade' && i > 0) SCREEN.fade(ctx, prevC, df); if (tr === 'blur' && i > 0) SCREEN.blurDissolve(ctx, prevC, df);
  const on = (o) => f >= o.a && f <= o.b, at = (o) => (o.anchor ? (() => { const q = anchor(o.anchor, B); return q && [q[0] + (o.dx || 0), q[1] + (o.dy ?? -90)]; })() : null);
  (HUD.grids || []).forEach((o) => on(o) && HK.grid(ctx, W, H, o, f));
  (HUD.highlights || []).forEach((o) => on(o) && HK.highlight(ctx, W, H, o, f)); (HUD.arrows || []).forEach((o) => on(o) && HK.arrow2d(ctx, W, H, o, f));
  (HUD.thermos || []).forEach((o) => on(o) && HK.thermo(ctx, W, H, o, f)); (HUD.panels || []).forEach((o) => on(o) && HK.panels(ctx, W, H, o, f)); (HUD.timers || []).forEach((o) => on(o) && HK.timer(ctx, W, H, o, f, FPS)); (HUD.countdowns || []).forEach((o) => on(o) && HK.countdown(ctx, W, H, o, f)); (HUD.bars || []).forEach((o) => on(o) && HK.bar(ctx, W, H, o, f));
  (HUD.labels || []).forEach((o) => on(o) && HK.label3d(ctx, W, H, o, f, at(o))); (HUD.pills || []).forEach((o) => on(o) && HK.pill(ctx, W, H, o, f, at(o))); (HUD.bubbles || []).forEach((o) => on(o) && HK.bubble(ctx, W, H, o, f, at(o)));
  (HUD.flashes || []).forEach((o) => on(o) && HK.flash(ctx, W, H, o, f));
  if (tr === 'rewind') SCREEN.rewind(ctx, W, H, df);
  if (HUD.captions !== false && !(HUD.grids || []).some(on)) HK.caption(ctx, W, H, WORDS, f, FPS, HUD.keywords, s.captionY ?? M.CAPTION_Y);
};
window.ready = true;
