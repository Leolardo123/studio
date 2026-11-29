// Motor stick-curiosidades. Contrato: canvas #c 1080x1920, window.renderFrame(f), window.ready.
// Pipeline: three.js (cor + profundidade) -> DOF -> bloom/vinheta -> HUD: legenda palavra a palavra (branca, contorno preto), caixas de informação, números, contadores, setas.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { SCREEN } from './fx.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30, ST = Object.assign({ sat: 1.12, contrast: 1.04, bloom: 0.1, vignette: 0.22, dof: true, blur: 12, maxBlur: 1 }, STORY.STYLE || {});
const out = document.getElementById('c'), ctx = out.getContext('2d');
const mkc = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, gl = mkc(), cC = mkc(), cD = mkc(), cB = mkc();
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const camera = new THREE.PerspectiveCamera(40, W / H, 0.3, 400), depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking });
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = { linear: (t) => t, inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {};
function build(shot) {
  if (built[shot.id]) return built[shot.id];
  const spec = typeof shot.scene === 'string' ? { type: shot.scene } : (shot.scene || {}), sc = REGISTRY.scenes[spec.type || 'void'](spec);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(spec.bg ?? sc.bg); if (sc.fog) scene.fog = new THREE.Fog(spec.bg ?? sc.bg, 30, sc.fog);
  const L = Object.assign({ amb: 0xdde8ff, ambI: 0.95, sun: 0xfff2d8, sunI: 1.6, pos: [6, 12, 8], hemiG: 0x806a50 }, STORY.LIGHT || {}, shot.light || {});
  scene.add(new THREE.HemisphereLight(L.amb, L.hemiG, L.ambI)); const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.set(...L.pos); scene.add(sun); scene.add(sc.g);
  const actors = (shot.actors || []).map((a) => { const r = REGISTRY.actors[a.type || 'stick'](a.opts || {}); const h = new THREE.Group(); h.add(r.root); h.position.set(...(a.pos || [0, 0, 0])); h.rotation.y = (a.rotY || 0) * D; scene.add(h); return { a, r, h }; });
  const props = (shot.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return { p, o }; });
  return (built[shot.id] = { scene, sc, actors, props });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];
function camAt(c, u, f) {
  let pos, look, fov;
  if (c.keys) { const ks = c.keys, n = ks.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = (ease[c.ease || 'inOut'] || ease.inOut)(x - i); pos = lerp3(ks[i].pos, ks[i + 1].pos, t); look = lerp3(ks[i].look, ks[i + 1].look, t); fov = lerp(ks[i].fov, ks[i + 1].fov, t); }
  else if (c.orbit) { const o = c.orbit, a = lerp(o.start, o.end, (ease[c.ease || 'inOut'])(u)) * D; pos = [o.center[0] + Math.sin(a) * o.radius, o.height, o.center[2] + Math.cos(a) * o.radius]; look = o.look || o.center; fov = o.fov || 40; }
  else { const A = c.from, Z = c.to || c.from, e = (ease[c.ease || 'inOut'] || ease.inOut)(u); pos = lerp3(A.pos, Z.pos || A.pos, e); look = lerp3(A.look, Z.look || A.look, e); fov = lerp(A.fov || 40, (Z.fov ?? A.fov) || 40, e); }
  const hh = c.handheld ?? 0, t = f / FPS; if (hh) pos = [pos[0] + Math.sin(t * 1.1) * hh, pos[1] + Math.sin(t * 1.7 + 1) * hh, pos[2]];
  return { pos, look, fov, roll: (c.roll || 0) * u };
}
const toScreen = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; };
function anchorOf(an, B) { if (!an) return null; if (Array.isArray(an)) return new THREE.Vector3(...an); const e = an.actor !== undefined ? B.actors[an.actor] : B.props[an.prop || 0]; if (!e) return null; const loc = (e.r ? e.r.root : e.o).userData.anchors, v = (loc && loc[an.name || 'head']) ? loc[an.name || 'head'].clone() : new THREE.Vector3(0, 2, 0); if (an.off) v.add(new THREE.Vector3(...an.off)); return (e.h || e.o).localToWorld(v); }

// ---------- HUD ----------
const HUD = STORY.HUD || {}, on = (o, f) => f >= o.a && f <= o.b, ARIAL = '"Arial Black", "Helvetica Neue", Arial, "DejaVu Sans", sans-serif';
const pop = (o, f) => { const k = clamp((f - o.a) / 6), e = ease.back(k); const out2 = clamp((o.b - f) / 5); return { s: lerp(0.6, 1, e) * (0.9 + 0.1 * out2), a: Math.min(k * 2, out2 * 1.5, 1) }; };
function captionChunks() { const Ws = STORY.WORDS || [], ch = []; let cur = []; Ws.forEach((w, i) => { cur.push(w); if (/[.,;:!?]$/.test(w.w) || cur.length >= 3 || (Ws[i + 1] && Ws[i + 1].s - w.e > 0.35)) { ch.push(cur); cur = []; } }); if (cur.length) ch.push(cur); return ch.map((c) => ({ s: c[0].s, e: c[c.length - 1].e, text: c.map((x) => x.w).join(' ') })); }
const CHUNKS = captionChunks();
function caption(f) {
  if (HUD.captions === false) return; const t = f / FPS, c = CHUNKS.find((x, i) => t >= x.s - 0.02 && t < (CHUNKS[i + 1] ? CHUNKS[i + 1].s : x.e + 0.4)); if (!c) return;
  const st = Object.assign({ y: 0.705, size: 62, color: '#ffffff', stroke: '#000000' }, HUD.caption || {}); ctx.save(); ctx.font = `bold ${st.size}px ${ARIAL}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = st.size * 0.2; ctx.strokeStyle = st.stroke; ctx.strokeText(c.text, W / 2, H * st.y); ctx.fillStyle = st.color; ctx.fillText(c.text, W / 2, H * st.y); ctx.restore();
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function infobox(b, f, B) {
  const { s, a } = pop(b, f); let cx = (b.x ?? 0.5) * W, cy = (b.y ?? 0.2) * H; if (b.anchor) { const p = anchorOf(b.anchor, B); if (p) { const q = toScreen(p); if (q[2] > 1) return; cx = q[0] + (b.dx || 0); cy = q[1] + (b.dy || -120); } }
  const lines = b.lines || [{ t: b.title, c: '#fff', s: 38 }, ...(b.sub ? [{ t: b.sub, c: '#ffd23c', s: 32 }] : [])]; ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(s, s);
  const ws = lines.map((l) => { ctx.font = `bold ${l.s}px ${ARIAL}`; return ctx.measureText(l.t).width; }), w = Math.max(...ws) + 56, h = lines.reduce((a2, l) => a2 + l.s * 1.2, 0) + 26;
  if (b.kind !== 'plain') { rr(-w / 2, -h / 2, w, h, 16); ctx.fillStyle = 'rgba(24,32,62,0.96)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = b.border || '#c89a3a'; ctx.stroke(); }
  let y = -h / 2 + 13; lines.forEach((l) => { ctx.font = `bold ${l.s}px ${ARIAL}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; if (b.kind === 'plain') { ctx.lineWidth = l.s * 0.18; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(l.t, 0, y); } ctx.fillStyle = l.c || '#fff'; ctx.fillText(l.t, 0, y); y += l.s * 1.2; }); ctx.restore();
  if (b.anchor && b.leader) { const p = anchorOf(b.anchor, B); const q = toScreen(p); ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(cx, cy + h / 2 * s); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.restore(); }
}
function counters(c, f) { const n = c.n || 3, act = Math.min(n, 1 + Math.floor((f - c.a) / Math.max(1, (c.b - c.a) / (c.steps ?? n)))); ctx.save(); for (let i = 0; i < n; i++) { const x = W / 2 + (i - (n - 1) / 2) * 96, y = H * 0.063, on2 = i + 1 <= (c.active ?? act); ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fillStyle = on2 ? '#ffd23c' : '#2a3558'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#8a6a1a'; ctx.stroke(); ctx.fillStyle = on2 ? '#2a1a00' : '#aab4d0'; ctx.font = `bold 40px ${ARIAL}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1 === n && c.last ? c.last : String(i + 1), x, y + 2); } ctx.restore(); }
function bignum(n, f) { const k = clamp((f - n.a) / Math.max(1, n.b - n.a)), v = n.from === undefined ? n.value : lerp(n.from, n.to, k), { s, a } = pop(n, f); ctx.save(); ctx.globalAlpha = a; ctx.translate((n.x ?? 0.5) * W, (n.y ?? 0.4) * H); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (n.label) { ctx.font = `bold 36px ${ARIAL}`; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(n.label, 0, -44); ctx.fillStyle = n.labelColor || '#fff'; ctx.fillText(n.label, 0, -44); } ctx.font = `bold ${n.size || 96}px ${ARIAL}`; const t = (n.fmt === 'int' ? Math.round(v).toLocaleString('en-US') : v.toFixed(n.dec ?? 0)) + (n.unit || ''); ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.strokeText(t, 0, 30); ctx.fillStyle = n.color || '#fff'; ctx.fillText(t, 0, 30); ctx.restore(); }

window.renderFrame = (f) => {
  const shot = shotAt(f), B = build(shot), t = (f - shot.a) / FPS + (shot.t0 || 0), u = clamp((f - shot.a) / Math.max(1, shot.b - shot.a)), p = Object.assign({}, shot.p || {});
  if (B.sc.update) B.sc.update(t, p);
  B.actors.forEach(({ a, r, h }) => { let cur = { anim: a.anim || 'stand', p: Object.assign({}, a.p || {}) }; (a.seq || []).forEach((s) => { if (t >= s.at) cur = { anim: s.anim ?? cur.anim, p: Object.assign({}, cur.p, s.p || {}) }; }); if (a.move) h.position.set(...lerp3(a.pos || [0, 0, 0], a.move, (ease[a.ease || 'inOut'])(u))); if (a.rotTo !== undefined) h.rotation.y = lerp(a.rotY || 0, a.rotTo, u) * D; r.pose(cur.anim, t, cur.p); });
  B.props.forEach(({ p: pp, o }) => { if (pp.move) o.position.set(...lerp3(pp.pos || [0, 0, 0], pp.move, (ease[pp.ease || 'inOut'])(clamp((u - (pp.t0 || 0)) / ((pp.t1 ?? 1) - (pp.t0 || 0)))))); if (pp.rotSpin) o.rotation.x = pp.rotSpin * D * t; if (pp.visible) o.visible = u >= pp.visible[0] && u <= pp.visible[1]; if (o.userData.update) o.userData.update(t, Object.assign({}, p, pp.p || {})); });
  const cam = camAt(shot.cam, u, f); camera.fov = cam.fov; camera.position.set(...cam.pos); camera.up.set(Math.sin(cam.roll * D), Math.cos(cam.roll * D), 0); camera.lookAt(...cam.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); B.scene.updateMatrixWorld(true);
  renderer.render(B.scene, camera); cC.getContext('2d').drawImage(gl, 0, 0);
  const dof = shot.dof || {};
  if (ST.dof && dof.off !== true) { B.scene.overrideMaterial = depthMat; renderer.render(B.scene, camera); B.scene.overrideMaterial = null; cD.getContext('2d').drawImage(gl, 0, 0); const bc = cB.getContext('2d'); bc.filter = `blur(${dof.blur ?? ST.blur}px)`; bc.drawImage(cC, 0, 0); bc.filter = 'none';
    const fo = dof.focus ?? Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]); ctx.filter = 'none'; SCREEN.dof(ctx, W, H, cC, cD, cB, { near: 0.3, far: 400, focus: fo, range: dof.range ?? 6, maxBlur: dof.max ?? ST.maxBlur }); }
  else ctx.drawImage(cC, 0, 0);
  const tmp = cB.getContext('2d'); tmp.filter = `saturate(${ST.sat}) contrast(${ST.contrast})`; tmp.clearRect(0, 0, W, H); tmp.drawImage(out, 0, 0); tmp.filter = 'none'; ctx.drawImage(cB, 0, 0);
  SCREEN.finish(ctx, W, H, ST);
  (HUD.counters || []).forEach((c) => on(c, f) && counters(c, f)); (HUD.boxes || []).forEach((b) => on(b, f) && infobox(b, f, B)); (HUD.nums || []).forEach((n) => on(n, f) && bignum(n, f)); caption(f);
  (HUD.fades || []).forEach((q) => { if (on(q, f)) { ctx.fillStyle = `rgba(0,0,0,${lerp(q.from, q.to, (f - q.a) / Math.max(1, q.b - q.a))})`; ctx.fillRect(0, 0, W, H); } });
};
window.ready = true;
