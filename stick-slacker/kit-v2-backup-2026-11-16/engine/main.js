// Motor stick-slacker v2. Contrato: canvas #c 1080x1920, window.renderFrame(f), window.ready. Todo quadro é função pura de f (render fora de ordem / em paralelo).
// Pipeline por quadro: cena 3D de fundo (three.js, nítida; desfoque de fundo opcional por plano) → personagens 2D vetoriais (rig.js) ordenados por profundidade
// → objetos 3D de primeiro plano (camada 1, com alfa) → pintura 2D do plano (shot.paint) → brilho/vinheta → transição → VFX → HUD → legenda → barra de progresso.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { RIGS, actorState, INK, SKIN, RED, flame } from './rig.js';
import { SCREEN, VFX } from './fx.js';
import { M, ease, clamp, lerp, hash, noise, popScale } from './anim.js';
import * as HUDK from './hud.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30, TOTAL = STORY.TOTAL || 1, LIGHT_K = 2.1;
const ST = Object.assign({ sat: 1.08, contrast: 1.03, bloom: 0.22, vignette: 0.16, progress: true }, STORY.STYLE || {});
const X = STORY.EXTRA || {}, PROPS = { ...REGISTRY.props, ...(X.props || {}) }, SCENES = { ...REGISTRY.scenes, ...(X.scenes || {}) }, RIG = { ...RIGS, ...(X.rigs || {}) };
const out = document.getElementById('c'), ctx = out.getContext('2d'), glc = document.createElement('canvas'); glc.width = W; glc.height = H;
const dummy = document.createElement('canvas').getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false; // mapas de sombra quebram o pipeline no ANGLE/Vulkan; personagens usam sombra de bolha
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 400); cam.layers.enable(1);
const D = Math.PI / 180, lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const built = {}, HUD = STORY.HUD || {}, CH = HUDK.chunks(STORY.WORDS || [], (HUD.caption || {}).max || 3), WORDS = STORY.WORDS || [];
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, 'rgba(20,10,40,0.5)'); gr.addColorStop(1, 'rgba(20,10,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

function build(s) {
  if (built[s.id]) return built[s.id];
  const spec = typeof s.scene === 'string' ? { type: s.scene } : (s.scene || {}), sc = (SCENES[spec.type || 'card'] || SCENES.card)(spec), scene = new THREE.Scene(); scene.background = sc.sky || new THREE.Color(spec.bg ?? sc.bg ?? 0x101020);
  const L = Object.assign({ amb: 0xf2ecff, ambI: 1.0, key: 0xfff2dc, keyI: 1.2, pos: [4, 8, 6], ground: 0x8a7a90 }, STORY.LIGHT || {}, sc.light || {}, s.light || {});
  const hemi = new THREE.HemisphereLight(L.amb, L.ground, L.ambI * LIGHT_K), key = new THREE.DirectionalLight(L.key, L.keyI * LIGHT_K); key.position.set(...L.pos); 
  hemi.layers.enableAll(); key.layers.enableAll(); scene.add(hemi, key, sc.g); sc.g.traverse((o) => { if (o.isLight) { o.layers.enableAll(); if (o.isPointLight) o.intensity *= LIGHT_K; } });
  const actors = (s.actors || []).map((a, i) => { const o = a.opts || {}, rig = (RIG[a.type || 'bean'] || RIG.bean)(o), sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.visible = a.shadow !== false && !sc.flat; scene.add(sh); return { a, rig, sh, i, scale: (o.scale || 1) * (a.scale || 1) }; });
  const props = (s.props || []).map((p) => { const o = (PROPS[p.type] || PROPS.box)(p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); if (p.scale) o.scale.setScalar(p.scale); o.traverse((m) => { if (m.isLight) { m.layers.enableAll(); if (m.isPointLight) m.intensity *= LIGHT_K; } }); scene.add(o); return { p, o, base: o.quaternion.clone() }; });
  return (built[s.id] = { scene, sc, actors, props, flat: !!sc.flat });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];
function camera(c, u, f, s) {
  const A = c.from, Z = c.to || c.from, e = (ease[c.ease || 'inOut'])(u), t = (f - s.a) / FPS; let pos = lerp3(A.pos, Z.pos || A.pos, e), look = lerp3(A.look, Z.look || A.look, e), fov = lerp(A.fov || 40, (Z.fov ?? A.fov) || 40, e);
  if (c.punch) [].concat(c.punch).forEach((p) => { const df = f - s.a - Math.round(p.at * FPS); if (df >= 0) fov /= lerp(1, p.scale ?? M.PUNCH_IN_SCALE, ease.back(clamp(df / (p.frames ?? M.PUNCH_IN_FRAMES)))); });
  if (!c.static) fov /= 1 + (c.slowPush ? M.CLOSE_PUSH_PER_S : c.to ? 0 : M.SLOW_PUSH_PER_S) * t;       // nenhum plano fica parado
  let sx = 0, sy = 0; if (c.shake) { sx += noise(t * 19, 1) * c.shake; sy += noise(t * 23, 2) * c.shake; }
  (c.impacts || []).forEach((im) => { const dt = t - im.at; if (dt >= 0 && dt < 0.5) { const k = (im.amp ?? 0.08) * Math.exp(-dt * 9); sx += Math.sin(dt * 70) * k; sy += Math.cos(dt * 83) * k; } });
  if (c.handheld !== false && !c.static) { sx += noise(t * 0.7, 5) * 0.012; sy += noise(t * 0.6, 6) * 0.012; }                // respiração de câmera na mão, quase imperceptível
  return { pos: [pos[0] + sx, pos[1] + sy, pos[2]], look: [look[0] + sx * 0.6, look[1] + sy * 0.6, look[2]], fov, roll: lerp(c.roll || 0, c.rollTo ?? c.roll ?? 0, e) };
}
// posição do ator/objeto no mundo: pos → move (ease, u0..u1), ou path [{ at(s), pos, ease }], + arc (altura de salto)
function place(o, t, u) {
  let p = o.pos || [0, 0, 0];
  if (o.path) { const P = [{ at: 0, pos: p }, ...o.path]; let i = 0; while (i + 1 < P.length && t >= P[i + 1].at) i++; p = i + 1 < P.length ? lerp3(P[i].pos, P[i + 1].pos, ease[P[i + 1].ease || 'inOut'](clamp((t - P[i].at) / Math.max(0.001, P[i + 1].at - P[i].at)))) : P[i].pos; }
  else if (o.move) { const k = clamp((u - (o.u0 || 0)) / ((o.u1 ?? 1) - (o.u0 || 0))); p = lerp3(p, o.move, ease[o.ease || 'inOut'](k)); if (o.arc) p = [p[0], p[1] + Math.sin(Math.PI * k) * o.arc, p[2]]; }
  return p;
}
const R = new THREE.Vector3(), U = new THREE.Vector3(), Fw = new THREE.Vector3(), tmpV = new THREE.Vector3();
const proj = (v) => { const p = tmpV.copy(v).project(cam); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; };
const pxPerM = (v) => { const a = proj(v), b = proj(v.clone().add(U)); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
const on = (o, f) => f >= o.a && f <= o.b;
const setLayer = (o, n) => o.traverse((m) => { if (!m.isLight) m.layers.set(n); });

window.renderFrame = (f) => {
  const s = shotAt(f), B = build(s), t = (f - s.a) / FPS, u = clamp((f - s.a) / Math.max(1, s.b - s.a)), P = s.p || {}, tg = f / FPS;
  const c = camera(s.cam, u, f, s); cam.fov = c.fov; cam.position.set(...c.pos); cam.up.set(Math.sin(c.roll * D), Math.cos(c.roll * D), 0); cam.lookAt(...c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  R.setFromMatrixColumn(cam.matrixWorld, 0); U.setFromMatrixColumn(cam.matrixWorld, 1); Fw.setFromMatrixColumn(cam.matrixWorld, 2);
  const roll = Math.atan2(U.x * 0 + R.y, R.x) * 0 - c.roll * D;
  // ---- atores: estado, posição, tela ----
  const speaking = WORDS.some((w) => tg >= w.s && tg < w.e);
  const A = B.actors.map((ac) => { const a = ac.a, st = actorState(a, t), wp = v3(place(a, t, u)), wp0 = v3(place(a, Math.max(0, t - 2 / FPS), clamp((f - 2 - s.a) / Math.max(1, s.b - s.a)))), dv = wp.clone().sub(wp0).multiplyScalar(FPS / 2), mv = a.move ? v3(a.move).sub(v3(a.pos || [0, 0, 0])).dot(R) : 0;
    const p = { ...st.p, seed: ac.i * 1.37 }, ry = a.rotY || 0; p.drag = [dv.dot(R), dv.dot(U)];
    if (p.dir === undefined && Math.abs(mv) > 0.2) p.dir = Math.sign(mv);
    if (p.turn === undefined) p.turn = a.face === 'left' ? -0.75 : a.face === 'right' ? 0.75 : ry ? clamp(Math.sin(ry * D)) * 0.9 || 0 : /run|walk|swim/.test(st.anim) ? (p.dir ?? 1) * 0.75 : 0;
    if (Math.abs(ry) > 120) p.back = true; if (a.talk && speaking) p.talkOpen = 0.25 + 0.75 * Math.abs(Math.sin(tg * 21));
    st.p = p; const [x, y, z] = proj(wp), k = pxPerM(wp) * ac.scale;
    // entrada do ator no plano: 'pop' (escala com overshoot), 'drop' (cai e amassa), 'left'/'right' (desliza)
    let ex = 0, ey = 0, es = 1, sqx = 1, sqy = 1; const et = t - (a.enterAt || 0), en = a.enter;
    if (en && et < 0) es = 0; else if (en === 'pop') es = popScale(Math.round(et * FPS), 0.3, 9); else if (en === 'drop') { const q = clamp(et / 0.3); ey = -(1 - ease.in(q)) * H * 0.9; if (q >= 1) { const b = Math.exp(-(et - 0.3) * 9) * Math.cos((et - 0.3) * 26); sqy = 1 - 0.22 * b; sqx = 1 + 0.2 * b; } } else if (en === 'left' || en === 'right') ex = (en === 'left' ? -1 : 1) * (1 - ease.back(clamp(et / 0.36))) * W * 0.9;
    const toS = (q) => { const X0 = q[0] * k * sqx * es, Y0 = -q[1] * k * sqy * es, cr = Math.cos(roll), sr = Math.sin(roll); return [x + ex + X0 * cr - Y0 * sr, y + ey + X0 * sr + Y0 * cr]; };
    const toWorld = (q) => wp.clone().addScaledVector(R, q[0] * ac.scale).addScaledVector(U, q[1] * ac.scale);
    dummy.setTransform(1, 0, 0, 1, 0, 0); const an = ac.rig.draw(dummy, st, t);
    const hy = Math.max(0, wp.y); ac.sh.position.set(wp.x, 0.015, wp.z); const ss = ac.scale * 0.95 / (1 + hy * 0.8); ac.sh.scale.set(ss, ss * 0.55, 1); ac.sh.material.opacity = es > 0 && a.shadow !== false && wp.y > -0.3 ? 1 / (1 + hy) : 0;
    return { ac, st, wp, x: x + ex, y: y + ey, z, k, es, sqx, sqy, toS, toWorld, an, depth: tmpV.copy(wp).sub(cam.position).dot(Fw) * -1 }; });
  const minDepth = A.length ? Math.min(...A.map((q) => q.depth)) : -1;
  // ---- objetos 3D ----
  let anyFront = false;
  B.props.forEach(({ p, o, base }) => { const pp = { ...P, ...(p.p || {}) };
    if (p.attach && A[p.attach.actor || 0]) { const q = A[p.attach.actor || 0], an = q.an[p.attach.name || 'handR'] || [0, 0]; o.position.copy(q.toWorld([an[0] + (p.attach.off || [0, 0])[0], an[1] + (p.attach.off || [0, 0])[1]])).addScaledVector(Fw, p.attach.depth ?? 0.06); o.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (p.attach.rot || 0) * D + (p.attach.follow ? (q.an.handAngR ?? 0) - Math.PI / 2 : 0))).multiply(base); }
    else { o.position.set(...place(p, t, u)); if (p.spin) o.rotation.y = (p.rotY || 0) * D + p.spin * D * t; if (p.swing) o.rotation.z = (p.rotZ || 0) * D + Math.sin(t * (p.swingHz || 1) * 6.283) * p.swing * D; if (p.bob) o.position.y += Math.sin(t * 2.2 + (p.pos || [0])[0]) * p.bob; }
    if (p.enter === 'pop') o.scale.setScalar((p.scale || 1) * (t < (p.enterAt || 0) ? 0.0001 : popScale(Math.round((t - (p.enterAt || 0)) * FPS), 0.3, 9)));
    if (o.userData.update) o.userData.update(t, pp);
    const front = p.front ?? (p.attach ? true : minDepth > 0 && tmpV.copy(o.position).sub(cam.position).dot(Fw) * -1 < minDepth - 0.02); setLayer(o, front ? 1 : 0); anyFront = anyFront || front; });
  if (B.sc.update) B.sc.update(t, P);
  B.scene.updateMatrixWorld(true);
  // ---- passe de fundo ----
  cam.layers.set(0); renderer.setClearColor(0x000000, 1); renderer.render(B.scene, cam);
  const blur = s.bgBlur ?? (s.dof && s.dof.blur) ?? 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = `saturate(${ST.sat}) contrast(${ST.contrast})` + (blur ? ` blur(${blur}px)` : ''); if (blur) { ctx.drawImage(glc, -blur * 2, -blur * 2, W + blur * 4, H + blur * 4); } else ctx.drawImage(glc, 0, 0); ctx.filter = 'none';
  // ---- personagens (de trás para a frente) ----
  [...A].sort((p, q) => q.depth - p.depth).forEach((q) => { if (q.es <= 0 || q.z > 1) return; ctx.save(); if (q.ac.a.waterline !== undefined) { ctx.beginPath(); ctx.rect(0, 0, W, proj(v3([q.wp.x, q.ac.a.waterline, q.wp.z]))[1]); ctx.clip(); } ctx.translate(q.x, q.y); ctx.rotate(roll); if (q.ac.a.rotZ) ctx.rotate(-q.ac.a.rotZ * D); ctx.scale(q.k * q.sqx * q.es, -q.k * q.sqy * q.es); if (q.ac.a.alpha !== undefined) ctx.globalAlpha = q.ac.a.alpha; q.ac.rig.draw(ctx, q.st, t); ctx.restore(); });
  // ---- passe de primeiro plano (objetos na frente dos personagens) ----
  if (anyFront) { const bg = B.scene.background; B.scene.background = null; cam.layers.set(1); renderer.setClearColor(0x000000, 0); renderer.render(B.scene, cam); B.scene.background = bg; ctx.filter = `saturate(${ST.sat}) contrast(${ST.contrast})`; ctx.drawImage(glc, 0, 0); ctx.filter = 'none'; }
  // ---- âncoras → tela ----
  const anchor = (an) => { if (!an) return null; if (Array.isArray(an)) { const v = v3(an), q = proj(v); return { x: q[0], y: q[1], s: pxPerM(v) }; }
    if (an.actor !== undefined) { const q = A[an.actor]; if (!q) return null; const r = q.an[an.name || 'head'] || [0, 0], o = an.off || [0, 0], sc = q.toS([r[0] + o[0], r[1] + o[1]]); return { x: sc[0], y: sc[1], s: q.k }; }
    const e = B.props[an.prop || 0]; if (!e) return null; const l = e.o.userData.anchors && e.o.userData.anchors[an.name], v = l ? l.clone() : new THREE.Vector3(); if (an.off) v.add(v3(an.off)); e.o.localToWorld(v); const q = proj(v); return { x: q[0], y: q[1], s: pxPerM(v) }; };
  // ---- pintura 2D do plano (diagramas próprios do episódio) ----
  if (s.paint) { ctx.save(); s.paint(ctx, { W, H, t, u, f, ease, clamp, lerp, hash, noise, popScale, anchor, INK, SKIN, RED, flame, FONT: HUDK.FONT, project: (p) => anchor(p) }); ctx.restore(); }
  SCREEN.bloom(ctx, W, H, s.bloom ?? ST.bloom); SCREEN.vignette(ctx, W, H, s.vignette ?? ST.vignette);
  if (s.speed) SCREEN.speed(ctx, W, H, f, s.speed.dir || s.speed, s.speed.alpha ?? 0.5, s.speed.color);
  if (s.transition === 'whip') SCREEN.whip(ctx, W, H, f - s.a, s.whipDir || 1); if (s.transition === 'flash') SCREEN.flash(ctx, W, H, f - s.a);
  (s.vfx || []).forEach((v) => { const q = anchor(v.anchor); if (!q || !VFX[v.type]) return; const df = f - s.a - Math.round((v.at || 0) * FPS); if (v.dur && df > v.dur * FPS && !/emote|shock/.test(v.type)) return; if (v.to) { const w = anchor(v.to); v._to = w ? [w.x, w.y] : null; }
    const n = v.repeat ? Math.floor(Math.max(0, df) / (v.repeat * FPS)) : 0; ctx.save(); VFX[v.type](ctx, q.x + (v.dx || 0), q.y + (v.dy || 0), q.s, v.repeat ? df - n * Math.round(v.repeat * FPS) : df, v.repeat ? { ...v, seed: n * 7.1 } : v); ctx.restore(); });
  // ---- HUD ----
  (HUD.cards || []).forEach((o) => on(o, f) && HUDK.card(ctx, W, H, o, f, FPS));
  (HUD.titles || []).forEach((o) => on(o, f) && HUDK.title(ctx, W, H, o, f)); (HUD.counters || []).forEach((o) => on(o, f) && HUDK.counters(ctx, W, H, o, f)); (HUD.numbers || []).forEach((o) => on(o, f) && HUDK.number(ctx, W, H, o, f));
  (HUD.boxes || []).forEach((o) => { if (!on(o, f)) return; let at = null; if (o.anchor) { const q = anchor(o.anchor); if (q) at = [q.x + (o.dx || 0), q.y + (o.dy ?? -110)]; } HUDK.box(ctx, W, H, o, f, at); });
  (HUD.labels || []).forEach((o) => { if (!on(o, f)) return; const q = o.target ? anchor(o.target) : null; HUDK.label(ctx, W, H, o, f, null, q ? [q.x, q.y] : null); });
  (HUD.stamps || []).forEach((o) => on(o, f) && HUDK.stamp(ctx, W, H, o, f));
  if (HUD.captions !== false && !/nocap=1/.test(location.search)) HUDK.caption(ctx, W, H, CH, f, FPS, s.captionY ?? M.CAPTION_Y_DEFAULT, HUD.caption);
  if (ST.progress) HUDK.progress(ctx, W, H, f / Math.max(1, TOTAL - 1), typeof ST.progress === 'object' ? ST.progress : {});
};
const fonts = [['archivo-black.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'], ['archivo-black-ext.woff2', 'U+0100-024F, U+0259, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF']];
Promise.all(fonts.map(([n, r]) => new FontFace('Archivo Black', `url(assets/fonts/${n})`, { unicodeRange: r }).load().then((ff) => document.fonts.add(ff)).catch(() => null))).then(() => { window.ready = true; });
