// Motor animacao-melhoria-continua (v2). Contrato: canvas #c 1080x1920, window.renderFrame(f), window.ready. Constantes medidas: anim.js / motion.md.
// Pipeline: estado determinístico (atores, props, trânsito, chão) → three.js (sol + céu, sombras opcionais) → foco (dof) → grade (bloom leve, tinta, vinheta)
// → transição do plano (corte | fade | blur | rewind | fly) → HUD. Extras: window.collisionReport(step) e window.lintReport() para a verificação.
// Compatível com story.js v1 (cam from/to/keys, move/keys/seq, props com at/anim/blink). Com `export const KIT = 2`: chão automático (snap),
// trânsito IDM, suspensão dos veículos pelo chão, cenários ricos (places.js) e o boneco virado para onde anda.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import './models_rua.js';
import './vehicles.js';
import './places.js';
import { SCREEN } from './fx.js';
import { M, ease, clamp, popScale, blinkOn } from './anim.js';
import { camShots } from './motion.js';
import { idmLane, collide, camInside, worldBox } from './physics.js';
import { FX2D } from './sprites.js';
import { makeCrt, CRT_DEFAULTS } from './crt.js';
import * as HK from './hud.js';
import * as STORY from './story.js';

const KIT = STORY.KIT || 1;
const W = 1080, H = 1920, FPS = STORY.FPS || 30, ST = Object.assign({ sat: 1.1, contrast: 1.04, bloom: 0.08, vignette: 0.12 }, STORY.STYLE || {});
const out = document.getElementById('c'), ctx = out.getContext('2d');
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, glc = mk(), prevC = mk(), pctx = prevC.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.localClippingEnabled = true; renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = !!ST.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 600);
const D = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {}, HUD = STORY.HUD || {}, WORDS = STORY.WORDS || [];
const VEH = new Set(['car', 'truck', 'bus', 'cart', 'van', 'hatch', 'sedan', 'bike']);
const typeOf = (p) => (p.type === 'traffic' && KIT >= 2 && !(p.opts && p.opts.legacy) ? 'flow' : p.type);

// ---------- contorno (casco invertido, como no stick-slacker, mais fino) ----------
// STYLE.outline (padrão: ligado no KIT 2), STYLE.outlineK (espessura, padrão 0.0055; stick-slacker usa 0.012), STYLE.outlineColor.
// Normais suavizadas por posição: o casco não abre frestas nos cantos das peças facetadas. Pula céu, chão gigante, planos, decalques, sprites e transparentes.
const OUTLINE = (ST.outline ?? KIT >= 2) !== false && (ST.outline ?? KIT >= 2), OK_ = ST.outlineK ?? 0.0055, OC = new THREE.Color(ST.outlineColor ?? 0x1c1a2a);
const inkMat = new THREE.ShaderMaterial({ uniforms: { k: { value: OK_ }, c: { value: OC } }, side: THREE.BackSide,
  vertexShader: 'uniform float k; attribute vec3 onormal; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * onormal); p.xyz += n * k * (0.35 + 0.16 * -p.z); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }' });
const smoothN = new Map();
function onormal(geo) {
  if (geo.attributes.onormal) return true; const P = geo.attributes.position, N = geo.attributes.normal; if (!P || !N) return false;
  const acc = new Map(), key = (i) => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i), v = acc.get(k) || [0, 0, 0]; v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i); acc.set(k, v); }
  const arr = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const v = acc.get(key(i)), L = Math.hypot(...v) || 1; arr[i * 3] = v[0] / L; arr[i * 3 + 1] = v[1] / L; arr[i * 3 + 2] = v[2] / L; }
  geo.setAttribute('onormal', new THREE.BufferAttribute(arr, 3)); return true;
}
function addOutline(root) {
  if (!OUTLINE) return; const list = [];
  root.traverse((o) => { if (!o.isMesh || o.userData.ink || o.userData.noInk) return; const m = o.material, g = o.geometry; if (!g || Array.isArray(m) && !m.length) return;
    const mm = Array.isArray(m) ? m[0] : m; if (!mm || mm.transparent || mm.isMeshBasicMaterial || mm.isShaderMaterial || mm.side === THREE.BackSide || mm.blending === THREE.AdditiveBlending) return;
    if (g.type === 'PlaneGeometry' || g.type === 'CircleGeometry' || g.type === 'ShapeGeometry') return; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius > 60) return;
    if (mm.clippingPlanes && mm.clippingPlanes.length) return;   // peça recortada (diorama em corte): o casco não recorta e viraria silhueta preta
    if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (Math.min(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) < 0.03) return;   // marcas de chão e chapas finas: contorno viraria traço preto ao longe
    let p = o.parent; while (p) { if (p.userData.noInk) return; p = p.parent; } list.push(o); });
  for (const o of list) { if (!onormal(o.geometry)) continue;
    const h = new THREE.Mesh(o.geometry, inkMat); h.userData.ink = true; h.castShadow = false; h.receiveShadow = false; h.raycast = () => {}; o.add(h); }
}

// ---------- construção do shot ----------
function build(s) {
  if (built[s.id]) return built[s.id];
  const spec = typeof s.scene === 'string' ? { type: s.scene } : (s.scene || {}), stype = spec.type || 'field';
  const mkScene = (KIT >= 2 && REGISTRY.scenes2 && REGISTRY.scenes2[stype]) || REGISTRY.scenes[stype];
  const sc = mkScene(spec), scene = new THREE.Scene(); scene.background = new THREE.Color(spec.bg ?? sc.bg);
  if (sc.fog) scene.fog = new THREE.Fog(sc.fog[0], sc.fog[1], sc.fog[2]);
  const L = Object.assign(sc.night ? { sky: 0x6a7ab8, ground: 0x2a2030, hemiI: 0.6, sun: 0xffc890, sunI: 0.6, pos: [3, 6, 5] } : { sky: 0xdfeeff, ground: 0x8cc84a, hemiI: 1.0, sun: 0xfff2dc, sunI: 2.2, pos: [8, 16, 10] }, sc.light || {}, STORY.LIGHT || {}, s.light || {});
  scene.add(new THREE.HemisphereLight(L.sky, L.ground, L.hemiI)); const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.set(...L.pos); scene.add(sun, sun.target);
  if (renderer.shadowMap.enabled) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; }
  scene.add(sc.g);
  // luz de preenchimento que segue a câmera (KIT 2): personagem contra o sol não fica escuro/oliváceo
  let fill = null; if (KIT >= 2 && !sc.night) { fill = new THREE.DirectionalLight(0xfff8ee, L.fillI ?? 0.75); scene.add(fill, fill.target); }
  const actors = (s.actors || []).map((a, i) => {
    const r = REGISTRY.actors[a.type || 'boneco']({ seed: i + 1, ...(a.opts || {}) }), h = new THREE.Group(); h.add(r.root); r.root.userData.label = a.label || `ator ${i}`;
    if (!renderer.shadowMap.enabled || a.blob) { const bl = new THREE.Mesh(new THREE.CircleGeometry(0.5 * ((a.opts || {}).scale || 1), 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false })); bl.rotation.x = -Math.PI / 2; bl.position.y = 0.015; h.add(bl); h.userData.blob = bl; }
    scene.add(h); return { a, r, h, i };
  });
  const props = (s.props || []).map((p, i) => {
    const ty = typeOf(p), o = REGISTRY.props[ty](p.opts || {}); if (!o) throw new Error('prop desconhecido: ' + p.type);
    o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); o.userData.baseScale = p.scale || 1; o.scale.setScalar(o.userData.baseScale);
    if (o.userData.solidBox && !o.userData.label) o.userData.label = p.label || `${p.type} ${i}`; if (p.ghost) o.userData.ghost = true;
    scene.add(o); return { p, o, ty, i };
  });
  const fx = FX2D.build(scene, s.fx || []);
  addOutline(scene);
  // sombra: caixa do sol acompanha o centro de interesse
  return (built[s.id] = { scene, sc, actors, props, sun, fx, L, fill });
}
const idx = (f) => { const i = STORY.SHOTS.findIndex((s) => f >= s.a && f <= s.b); return i < 0 ? STORY.SHOTS.length - 1 : i; };

// ---------- câmera ----------
function camera(s, f) {
  const c = s.cam, u = clamp((f - s.a) / Math.max(1, s.b - s.a));
  if (c.shots) { const r = camShots(c.shots, f, s.a); return r; }
  let pos, look, fov; if (c.keys && KIT >= 2 && c.spline !== false && c.keys.length > 2) { const ks = c.keys, n = ks.length - 1, x = ease[c.ease || 'inOut'](clamp(u)) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
    // KIT 2: curva contínua pelas chaves (Catmull-Rom) com UMA aceleração no começo e UMA desaceleração no fim: a câmera não para em cada chave (sem tranco)
    const K = (j) => ks[Math.max(0, Math.min(n, j))], cr = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (-a + 3 * b - 3 * c2 + d) * t * t * t);
    const cr3 = (k) => [0, 1, 2].map((q) => cr(K(i - 1)[k][q], K(i)[k][q], K(i + 1)[k][q], K(i + 2)[k][q]));
    pos = cr3('pos'); look = cr3('look'); fov = lerp(K(i).fov ?? 45, K(i + 1).fov ?? 45, t * t * (3 - 2 * t)); }
  else if (c.keys) { const ks = c.keys, n = ks.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = ease[c.ease || 'inOut'](x - i); pos = lerp3(ks[i].pos, ks[i + 1].pos, t); look = lerp3(ks[i].look, ks[i + 1].look, t); fov = lerp(ks[i].fov ?? 45, ks[i + 1].fov ?? 45, t); }
  else { const A = c.from, Z = c.to || c.from; let e = ease[c.ease || 'inOut'](u); if (c.fly) e = ease.inOut(clamp((f - s.a) / M.WHIP_FLY_FRAMES)); pos = lerp3(A.pos, Z.pos || A.pos, e); look = lerp3(A.look, Z.look || A.look, e); fov = lerp(A.fov || 45, (Z.fov ?? A.fov) || 45, e); }
  if (KIT < 2 || STORY.CAMERA_SHAKE) (c.shake || []).forEach((k) => { const df = f - s.a - Math.round(k.at * FPS), n = k.frames || M.SHAKE_FRAMES; if (df >= 0 && df < n) { const a = (k.amp ?? 0.25) * (1 - df / n) * (df % 2 ? 1 : -1); pos = [pos[0] + a, pos[1] - a * 0.6, pos[2]]; look = [look[0] + a, look[1] - a * 0.6, look[2]]; } });
  return { pos, look, fov, roll: c.roll || 0, dof: c.dof || 0, focus: c.focus || look };
}

// ---------- estado determinístico dos atores ----------
// posição "bruta" (sem chão) no instante t do shot
function rawPos(a, s, t) {
  const u = clamp((t * FPS) / Math.max(1, s.b - s.a));
  if (a.walk) { const P = a.walk.path, sp = a.walk.speed ?? 1.3, t0 = a.walk.at ?? 0; let d = Math.max(0, t - t0) * sp; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], L = Math.hypot(B[0] - A[0], B[B.length - 1] - A[A.length - 1]); if (d <= L || i === P.length - 1) { const k = clamp(d / Math.max(1e-6, L)); return [lerp(A[0], B[0], k), a.pos ? a.pos[1] : 0, lerp(A[A.length - 1], B[B.length - 1], k)]; } d -= L; } }
  if (a.keys) { const K = a.keys; let j = K.length - 1; for (let q = 1; q < K.length; q++) if (u <= K[q].u) { j = q; break; } const k0 = K[j - 1] || K[0], k1 = K[j], w = ease[k1.ease || 'inOut'](clamp((u - k0.u) / Math.max(1e-6, k1.u - k0.u))); return lerp3(k0.pos, k1.pos, w); }
  if (a.move) return lerp3(a.pos || [0, 0, 0], a.move, ease[a.ease || 'inOut'](clamp((u - (a.u0 || 0)) / ((a.u1 ?? 1) - (a.u0 || 0)))));
  return a.pos || [0, 0, 0];
}
function animAt(a, t) {
  let cur = { anim: a.anim || 'stand', p: { ...(a.p || {}) } }, prev = cur.anim, since;
  (a.seq || []).forEach((q) => { if (t >= q.at) { const nxt = q.anim ?? cur.anim; if (nxt !== cur.anim) { prev = cur.anim; since = t - q.at; } cur = { anim: nxt, p: { ...cur.p, ...(q.p || {}) } }; } });
  if (a.walk && !(a.seq || []).length) { const t0 = a.walk.at ?? 0, P = a.walk.path; let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][P[i].length - 1] - P[i - 1][P[i - 1].length - 1]); const t1 = t0 + L / (a.walk.speed ?? 1.3), moving = t >= t0 && t < t1;
    const want = moving ? ((a.walk.speed ?? 1.3) > 2.6 ? 'run' : 'walk') : (a.anim || 'stand'); if (want !== cur.anim) { prev = cur.anim; } cur.anim = want; since = moving ? t - t0 : t - t1; if (t < t0) since = undefined; }
  return { anim: cur.anim, p: cur.p, prev, since };
}
function distAt(a, s, t) { let d = 0, p0 = rawPos(a, s, 0); const n = Math.max(1, Math.round(t * FPS)); for (let i = 1; i <= n; i++) { const p1 = rawPos(a, s, (i / n) * t); d += Math.hypot(p1[0] - p0[0], p1[2] - p0[2]); p0 = p1; } return d; }
function headingAt(a, s, t) {   // direção do movimento (graus, rotY) ou null se parado
  for (const dt of [0.06, 0.2, 0.5]) { const p0 = rawPos(a, s, Math.max(0, t - dt)), p1 = rawPos(a, s, t + dt); const dx = p1[0] - p0[0], dz = p1[2] - p0[2]; if (Math.hypot(dx, dz) > 0.01) return Math.atan2(dx, dz) / D; }
  return null;
}

// ---------- chão ----------
const _ray = new THREE.Vector3(), _l = new THREE.Vector3();
// chão sob (x, z): o cenário + superfícies de props (pedras, lombada, ilha, passarela). Só conta superfície até STEP acima da referência
// (ref = chão do cenário, ou a altura pedida pelo ator): carro embaixo da passarela não "sobe" no tabuleiro a 5,6 m.
const STEP = 0.7;
function groundAt(B, x, z, skip, ref) {
  const base = B.sc.ground ? B.sc.ground(x, z) : 0, lim = Math.max(base, ref ?? base) + STEP; let y = base;
  for (const { o } of B.props) { if (o === skip || !o.visible || !o.userData.heightAt) continue; _l.set(x, 0, z); o.worldToLocal(_l); const h = o.userData.heightAt(_l.x, _l.z); if (h > -1e5) { _ray.set(_l.x, h, _l.z); o.localToWorld(_ray); if (_ray.y <= lim) y = Math.max(y, _ray.y); } }
  return y;
}

// ---------- atualização de um quadro (sem render) ----------
const YEL = new THREE.Color(0xffd23c);
function update3d(s, f) {
  const B = build(s), t = (f - s.a) / FPS, u = clamp((f - s.a) / Math.max(1, s.b - s.a)), P = s.p || {};
  const C = camera(s, f);
  // props primeiro (o chão dos atores depende das ilhas/pedras); trânsito recebe os atores como obstáculos
  const obstacles = (tt) => B.actors.filter(({ a }) => !a.ghost).map(({ a }) => { const p = rawPos(a, s, tt); return { x: p[0], y: p[1], z: p[2], r: 0.5 }; });
  B.props.forEach(({ p, o }) => {
    if (p.move) o.position.set(...lerp3(p.pos || [0, 0, 0], p.move, ease[p.ease || 'inOut'](clamp((u - (p.u0 || 0)) / ((p.u1 ?? 1) - (p.u0 || 0))))));
    const base = o.userData.baseScale; if (p.at !== undefined) { const df = f - s.a - Math.round(p.at * FPS); o.visible = df >= 0; o.scale.setScalar(base * (df >= 0 ? popScale(df) : 0.0001)); }
    if (p.until !== undefined) o.visible = o.visible && t < p.until;
    if (o.userData.update) o.userData.update(t, { ...P, ...(p.p || {}), ...(p.anim ? p.anim(u, t) : {}), _obstacles: obstacles, _f: f });
    const bl = p.blink; if (bl && o.userData.parts) { const on = blinkOn(f - s.a - Math.round(bl.at * FPS)); (o.userData.parts[bl.part] || []).forEach((m) => { if (!m.userData.c0) { m.material = m.material.clone(); m.userData.c0 = m.material.color.clone(); } m.material.color.copy(on ? YEL : m.userData.c0); if (m.material.emissive) m.material.emissive.setHex(on ? 0x6a5200 : 0x000000); }); }
  });
  B.scene.updateMatrixWorld(true);
  // suspensão: veículos sentam no chão (pedras, lombada, ilha) pelos dois eixos
  // chão sob cada roda (o maior de cada eixo): pedras, lombada, meio-fio
  const ride = (veh) => { const ax = veh.userData.axles; if (!ax || veh.userData.manualRide) return; veh.updateMatrixWorld(true); const tr = ax.track ?? 0.8;
    const gy = (x, z) => { const w = veh.localToWorld(_l.set(x, 0, z)); return groundAt(B, w.x, w.z, veh); };
    const yf = Math.max(gy(-tr, ax.front), gy(tr, ax.front)), yr = ax.front === ax.rear ? yf : Math.max(gy(-tr, ax.rear), gy(tr, ax.rear));
    const base = veh.getWorldPosition(_ray).y - (veh.userData.rideY || 0); veh.userData.setRide && veh.userData.setRide((yf + yr) / 2 - base, ax.front === ax.rear ? 0 : Math.atan2(yr - yf, ax.front - ax.rear)); };
  if (KIT >= 2) { B.props.forEach(({ o, ty }) => { if (VEH.has(ty)) ride(o); else if (o.userData.vehicles) o.userData.vehicles.forEach(ride); }); B.scene.updateMatrixWorld(true); }
  // atores
  B.actors.forEach(({ a, r, h }) => {
    const pos = rawPos(a, s, t), st = animAt(a, t), snap = a.snap ?? KIT >= 2;
    let y = pos[1]; if (snap) y = groundAt(B, pos[0], pos[2], null, a.pos ? a.pos[1] : 0) + (a.lift || 0);
    h.position.set(pos[0], y, pos[2]); h.visible = (a.from === undefined || t >= a.from) && (a.until === undefined || t < a.until);
    let ry = a.rotY ?? 0; const face = a.face ?? (KIT >= 2 && (a.walk || a.move || a.keys) ? 'move' : null);
    if (face === 'move') { let hd = headingAt(a, s, t);
      if (hd === null) { const T1 = (s.b - s.a) / FPS; for (let k = 1; k <= 40 && hd === null; k++) hd = headingAt(a, s, Math.max(0, t - k * 0.25)); for (let k = 1; k <= 40 && hd === null; k++) hd = headingAt(a, s, Math.min(T1, t + k * 0.25)); }   // parado: mantém o último rumo (ou o próximo), nunca volta ao rotY padrão
      if (hd !== null) ry = hd; }
    else if (face === 'cam') ry = Math.atan2(C.pos[0] - pos[0], C.pos[2] - pos[2]) / D;
    else if (typeof face === 'number') ry = face;
    h.rotation.y = ry * D;
    const p = { ...st.p, _prev: st.prev, _since: st.since, dist: distAt(a, s, t) };
    if (p.lookAt === 'cam') { const want = Math.atan2(C.pos[0] - pos[0], C.pos[2] - pos[2]) / D - ry; p.look = Math.max(-60, Math.min(60, ((want + 540) % 360) - 180)); }
    r.pose(st.anim, t, p);
    if (h.userData.blob) h.userData.blob.position.y = (snap ? 0 : -y + (a.pos ? a.pos[1] : 0)) + 0.015;
  });
  FX2D.update(B.fx, t, cam); if (B.sc.update) B.sc.update(t);
  // câmera
  cam.fov = C.fov; cam.position.set(...C.pos); cam.up.set(0, 1, 0); cam.lookAt(...C.look); if (C.roll) cam.rotateZ(C.roll * D); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (B.fill) { B.fill.position.set(C.pos[0], C.pos[1] + 2, C.pos[2]); B.fill.target.position.set(...C.look); B.fill.target.updateMatrixWorld(); }
  // sombra segue o ponto olhado
  if (renderer.shadowMap.enabled) { const lk = new THREE.Vector3(...C.look), dist = Math.min(60, Math.max(12, cam.position.distanceTo(lk) * 1.4)); const sc2 = B.sun.shadow.camera; sc2.left = sc2.bottom = -dist; sc2.right = sc2.top = dist; sc2.near = 1; sc2.far = 200; sc2.updateProjectionMatrix(); const dir = new THREE.Vector3(...B.L.pos).normalize(); B.sun.position.copy(lk).addScaledVector(dir, 80); B.sun.target.position.copy(lk); B.sun.target.updateMatrixWorld(); }
  B.scene.updateMatrixWorld(true);
  return { B, C };
}

// ---------- foco (profundidade de campo, lente fina em uma passada) ----------
const rtOpt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, generateMipmaps: false, samples: 4, type: THREE.HalfFloatType };   // linear: tone mapping e sRGB aplicados no shader de foco
let rtZ = null, dofMat = null, dofScene = null; const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function dofSetup() {
  rtZ = new THREE.WebGLRenderTarget(W, H, { ...rtOpt, depthTexture: new THREE.DepthTexture(W, H) });
  dofMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { tCol: { value: rtZ.texture }, tDep: { value: rtZ.depthTexture }, near: { value: 0.1 }, far: { value: 600 }, focus: { value: 5 }, cInf: { value: 0 }, texel: { value: new THREE.Vector2(1 / W, 1 / H) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tCol, tDep; uniform float near, far, focus, cInf; uniform vec2 texel; varying vec2 vU;
#define GOLDEN 2.39996323
float dist(vec2 uv){ float d = texture2D(tDep, uv).x; return near * far / (far - d * (far - near)); }
float coc(float d){ float c = cInf * (1. - focus / max(d, 1e-3)); if (c < 0.) c *= 1.2; return clamp(c, -24., 24.); }
void main(){
  vec3 base = texture2D(tCol, vU).rgb; float d0 = dist(vU), R = abs(coc(d0)) * 0.96; vec3 acc = base; float ws = 1.;
  if (R > 0.5) for (int i = 0; i < 48; i++) { float rr = sqrt((float(i) + .5) / 48.) * R, a = float(i) * GOLDEN; vec2 su = vU + vec2(cos(a), sin(a)) * rr * texel;
    float ds = dist(su), rs = abs(coc(ds)) * 0.96; if (ds > d0) rs = min(rs, R); float w = clamp(rs - rr + .5, 0., 1.); acc += texture2D(tCol, su).rgb * w; ws += w; }
  vec3 col = acc / ws; float Mx = 24.; vec3 fg = vec3(0.); float fw = 0., cov = 0.;
  for (int i = 0; i < 24; i++) { float rr = sqrt((float(i) + .5) / 24.) * Mx; if (rr <= R) continue; float a = float(i) * GOLDEN + 1.; vec2 su = vU + vec2(cos(a), sin(a)) * rr * texel; float ds = dist(su); if (ds >= d0 * .97) continue;
    float rs = abs(coc(ds)), w = clamp(rs - rr + .5, 0., 1.); fg += texture2D(tCol, su).rgb * w; fw += w; cov += w * Mx * Mx / max(rs * rs, 1.); }
  if (fw > 0.) col = mix(col, fg / fw, clamp(cov / 24., 0., 1.));
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  dofScene = new THREE.Scene(); dofScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat));
}
const _d = new THREE.Vector3(), _fp = new THREE.Vector3();
function draw3d(s, f, target) {
  const { B, C } = update3d(s, f);
  const blur = (C.dof || 0) > 0.25;
  if (blur) {
    if (!rtZ) dofSetup();
    renderer.setRenderTarget(rtZ); renderer.render(B.scene, cam);
    cam.getWorldDirection(_d); const fz = _fp.set(...(C.focus || C.look)).sub(cam.position).dot(_d);
    const U = dofMat.uniforms; U.focus.value = Math.max(0.2, fz); U.cInf.value = C.dof; U.near.value = cam.near; U.far.value = cam.far;
    renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  } else { renderer.setRenderTarget(null); renderer.render(B.scene, cam); }
  target.filter = `saturate(${ST.sat}) contrast(${ST.contrast})`; target.drawImage(glc, 0, 0); target.filter = 'none';
  return { B, C };
}
window.renderFrame = (f) => {
  const i = idx(f), s = STORY.SHOTS[i], df = f - s.a, tr = s.transition || 'cut';
  if ((tr === 'fade' || tr === 'blur') && i > 0 && df < (tr === 'fade' ? M.FADE_FRAMES : M.BLUR_DISSOLVE_FRAMES)) draw3d(STORY.SHOTS[i - 1], f, pctx);   // plano anterior continua por baixo da transição
  const { B } = draw3d(s, f, ctx);
  SCREEN.grade(ctx, W, H, ST, s.tint);
  if (s.cam.fly) SCREEN.motionBlur(ctx, W, H, Math.sin(Math.PI * clamp(df / M.WHIP_FLY_FRAMES)), s.cam.flyDir || [0, 1]);
  // borrão de movimento numa passagem rápida perto da câmera (shot.mblur: [{ at, to, amt = 1, dir = [1, 0] }], s): objeto que cruza o quadro em 1–2 q vira um "vush", não um salto
  (s.mblur || []).forEach((m) => { const t = df / FPS; if (t < m.at || t > m.to) return; const e = Math.min(1, (t - m.at) / 0.1, (m.to - t) / 0.1); SCREEN.motionBlur(ctx, W, H, Math.max(0, e) * (m.amt ?? 1), m.dir || [1, 0]); });
  if (tr === 'fade' && i > 0) SCREEN.fade(ctx, prevC, df); if (tr === 'blur' && i > 0) SCREEN.blurDissolve(ctx, prevC, df);
  const on = (o) => f >= o.a && f <= o.b, at = (o) => (o.anchor ? (() => { const q = anchor(o.anchor, B); return q && [q[0] + (o.dx || 0), q[1] + (o.dy ?? -90)]; })() : null);
  (HUD.grids || []).forEach((o) => on(o) && HK.grid(ctx, W, H, o, f));
  (HUD.highlights || []).forEach((o) => on(o) && HK.highlight(ctx, W, H, o, f)); (HUD.arrows || []).forEach((o) => on(o) && HK.arrow2d(ctx, W, H, o, f));
  (HUD.thermos || []).forEach((o) => on(o) && HK.thermo(ctx, W, H, o, f)); (HUD.panels || []).forEach((o) => on(o) && HK.panels(ctx, W, H, o, f)); (HUD.timers || []).forEach((o) => on(o) && HK.timer(ctx, W, H, o, f, FPS)); (HUD.countdowns || []).forEach((o) => on(o) && HK.countdown(ctx, W, H, o, f)); (HUD.bars || []).forEach((o) => on(o) && HK.bar(ctx, W, H, o, f));
  (HUD.labels || []).forEach((o) => on(o) && HK.label3d(ctx, W, H, o, f, at(o))); (HUD.pills || []).forEach((o) => on(o) && HK.pill(ctx, W, H, o, f, at(o))); (HUD.bubbles || []).forEach((o) => on(o) && HK.bubble(ctx, W, H, o, f, at(o)));
  (HUD.flashes || []).forEach((o) => on(o) && HK.flash(ctx, W, H, o, f));
  if (tr === 'rewind') SCREEN.rewind(ctx, W, H, df);
  const capOk = HUD.captions !== false && !(HUD.grids || []).some(on);
  if (CRT) { capx.clearRect(0, 0, W, H); if (capOk) HK.caption(capx, W, H, WORDS, f, FPS, HUD.keywords, captionYFor(s, B)); crtPass(ctx, f, capOk); }
  else if (capOk) HK.caption(ctx, W, H, WORDS, f, FPS, HUD.keywords, captionYFor(s, B));
};
// legenda desvia de rosto: tenta a altura do shot (ou 0,69), depois 0,84 e 0,56; fica na primeira sem cabeça de personagem na faixa
function headPos(r, h, up = 0) { const hb = r.root.userData.headBone; if (hb) return hb.localToWorld(new THREE.Vector3(0, 0.17 + up, 0)); return h.localToWorld(new THREE.Vector3(0, (r.height || 2.2) - 0.25 + up, 0)); }   // cabeça de verdade (também deitado)
function headsOnScreen(B) { const out = []; B.actors.forEach(({ a, r, h }) => { if (!h.visible || a.ghost) return; const H0 = r.height || 2.2, C = scr(headPos(r, h)), T = scr(h.localToWorld(new THREE.Vector3(0, H0 + 0.08, 0))), F = scr(h.localToWorld(new THREE.Vector3(0, 0, 0))); if (C[2] < 1) out.push({ x: C[0], y: C[1], hgt: Math.abs(F[1] - T[1]) / H }); }); return out; }
function captionYFor(s, B) { const heads = headsOnScreen(B).filter((q) => q.hgt > 0.1 && q.x > W * 0.18 && q.x < W * 0.82); for (const y of [s.captionY ?? M.CAPTION_Y, 0.84, 0.56]) if (!heads.some((q) => Math.abs(q.y - y * H) < 95 + q.hgt * H * 0.04)) return y; return s.captionY ?? M.CAPTION_Y; }
// ---------- filtro CRT (cópia do da retro-crt; última camada) ----------
// STYLE.crt: true | { pix: 3, curve, scan, scanPx, mask, chroma, bloom, noise, vig, flicker, roll, glitch, levels, dither, tint } (padrões = CRT_DEFAULTS da retro).
// O quadro inteiro (3D + grade + transição + HUD) desce para W/pix × H/pix e passa pelo filtro (paleta com dither, curvatura, scanlines,
// máscara RGB, aberração, bloom, ruído, vinheta); a legenda entra nítida por cima, dentro do filtro, como na retro.
const CRT_ON = ST.crt ?? KIT >= 2, CRT = CRT_ON ? { ...CRT_DEFAULTS, ...(typeof CRT_ON === 'object' ? CRT_ON : {}) } : null;   // padrão no KIT 2 (pedido do usuário); STYLE.crt: false desliga
let crtFx = null, lowC = null, lowX = null, lowTex = null, capC = null, capx = null, capTex = null, emptyTex = null;
if (CRT) {
  const pix = CRT.pix || 3, LW = Math.round(W / pix), LH = Math.round(H / pix);
  lowC = document.createElement('canvas'); lowC.width = LW; lowC.height = LH; lowX = lowC.getContext('2d');
  lowTex = new THREE.CanvasTexture(lowC); lowTex.magFilter = lowTex.minFilter = THREE.NearestFilter; lowTex.generateMipmaps = false; lowTex.colorSpace = THREE.NoColorSpace;
  capC = document.createElement('canvas'); capC.width = W; capC.height = H; capx = capC.getContext('2d');
  capTex = new THREE.CanvasTexture(capC); capTex.generateMipmaps = false; capTex.minFilter = THREE.LinearFilter; capTex.colorSpace = THREE.NoColorSpace;
  emptyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); emptyTex.needsUpdate = true;
  crtFx = makeCrt(renderer, LW, LH, W, H);
}
function crtPass(target, f, cap) {
  lowX.imageSmoothingEnabled = true; lowX.imageSmoothingQuality = 'high'; lowX.drawImage(target.canvas, 0, 0, lowC.width, lowC.height); lowTex.needsUpdate = true; capTex.needsUpdate = true;
  renderer.setRenderTarget(null); crtFx.render(lowTex, emptyTex, CRT, null, f / FPS, cap ? capTex : null);
  target.drawImage(glc, 0, 0);
}
const scr = (v) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; };
function anchor(an, B) { if (!an) return null; const e = an.actor !== undefined ? B.actors[an.actor] : B.props[an.prop || 0]; if (!e) return null; const obj = e.r ? e.r.root : e.o, l = obj.userData.anchors && obj.userData.anchors[an.name]; const v = l ? l.clone() : new THREE.Vector3(); if (an.off) v.add(new THREE.Vector3(...an.off)); return scr((e.h || e.o).localToWorld(v)); }

// ---------- verificação ----------
// colisões: pares de sólidos que se interpenetram, pé fora do chão, câmera dentro de sólido. step = quadros entre amostras.
window.collisionReport = (step = 3, only) => {
  const out = [];
  for (const s of STORY.SHOTS) {
    if (only && !only.includes(s.id)) continue;
    for (let f = s.a; f <= s.b; f += step) {
      const { B } = update3d(s, f);
      for (const h of collide(B.scene)) out.push({ shot: s.id, f, ...h });
      B.actors.forEach(({ a, r, h }) => { const st = animAt(a, (f - s.a) / FPS); if (['fall', 'flip', 'jump', 'sit'].includes(st.anim) || a.lift || a.snap === false) return; const g = groundAt(B, h.position.x, h.position.z, null, a.pos ? a.pos[1] : 0); const d = h.position.y - g; if (Math.abs(d) > 0.05) out.push({ shot: s.id, f, kind: d > 0 ? 'pe-no-ar' : 'pe-enterrado', a: r.root.userData.label, b: 'chão', depth: +d.toFixed(2) }); });
      const ci = camInside(B.scene, cam.position); if (ci) out.push({ shot: s.id, f, kind: 'camera-dentro', a: 'câmera', b: ci, depth: 0 });
    }
  }
  // junta ocorrências seguidas do mesmo par
  const merged = [], last = {}; for (const o of out) { const k = [o.shot, o.kind, o.a, o.b].join('|'), l = last[k]; if (l && o.f - l.f1 <= step) { l.f1 = o.f; l.depth = Math.max(l.depth, Math.abs(o.depth)); } else { const m = { ...o, f0: o.f, f1: o.f, depth: Math.abs(o.depth) }; merged.push(m); last[k] = m; } }
  return merged.map(({ f, ...o }) => o);
};
// lint: boneco de costas em plano fechado, texto fora da área segura, shot sem nada se movendo
window.lintReport = () => {
  const out = [];
  for (const s of STORY.SHOTS) {
    const fm = Math.round(lerp(s.a, s.b, s.key ?? 0.55)), { B } = update3d(s, fm);
    B.actors.forEach(({ a, r, h }) => {
      if (a.back) return; const top = scr(h.localToWorld(new THREE.Vector3(0, 2.25, 0))), bot = scr(h.localToWorld(new THREE.Vector3(0, 0, 0))), hgt = Math.abs(bot[1] - top[1]) / H;
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(h.quaternion), toCam = cam.position.clone().sub(h.position).setY(0).normalize(), ang = Math.acos(clamp(fwd.setY(0).normalize().dot(toCam), -1, 1)) / D;
      const visible = top[0] > -100 && top[0] < W + 100 && top[2] < 1;
      if (visible && hgt > 0.3 && ang > 110) out.push({ shot: s.id, kind: 'de-costas', msg: `${r.root.userData.label} de costas para a câmera (${ang.toFixed(0)}°, ${(hgt * 100).toFixed(0)}% da altura); use face:'cam', lookAt:'cam' ou back:true se for de propósito` });
    });
    const moving = (s.actors || []).some((a) => a.move || a.keys || a.walk || (a.seq || []).length || ['walk', 'run', 'wave'].includes(a.anim)) || (s.props || []).some((p) => p.move || p.anim || p.at !== undefined || ['traffic', 'flow'].includes(p.type)) || (s.fx || []).length || (s.cam.shots && s.cam.shots.length > 1) || s.cam.to || s.cam.keys;
    if (!moving) out.push({ shot: s.id, kind: 'parado', msg: 'nada se move no shot (nem câmera)' });
  }
  for (const k of ['pills', 'labels', 'bubbles']) (HUD[k] || []).forEach((o) => { if (!o.anchor && (o.y < 0.07 || o.y > 0.86 || o.x < 0.08 || o.x > 0.92)) out.push({ shot: '-', kind: 'area-segura', msg: `${k} "${o.text || (o.lines || []).join(' ')}" fora da área segura (x ${o.x}, y ${o.y})` }); });
  return out;
};
// QA visual quadro a quadro (amostra a cada `step` q): cabeça cortada pela borda, legenda/HUD sobre o rosto, personagem escondido atrás
// de sólido, veículo teleportando ou dando salto brusco de suspensão entre dois quadros seguidos. Devolve ocorrências agrupadas por shot.
const _inv = new THREE.Matrix4(), _r = new THREE.Ray(), _bx = new THREE.Box3(), _hp = new THREE.Vector3();
function hiddenBy(B, actorRoot, head) {
  const dist = cam.position.distanceTo(head);
  for (const o of solidsList(B.scene)) {
    if (o === actorRoot || o.userData.ghost) continue; let p = actorRoot.parent; if (o === p) continue;
    const sb = o.userData.solidBox; _inv.copy(o.matrixWorld).invert(); _r.origin.copy(cam.position).applyMatrix4(_inv); _r.direction.copy(head).applyMatrix4(_inv).sub(_r.origin).normalize();
    _bx.min.set(...sb.min); _bx.max.set(...sb.max); const hit = _r.intersectBox(_bx, _hp);
    if (hit) { hit.applyMatrix4(o.matrixWorld); if (cam.position.distanceTo(hit) < dist - 0.35) return o.userData.label || (o.userData.isVehicle ? 'veículo' : 'objeto'); }
  }
  return null;
}
function solidsList(scene) { const out = []; scene.traverse((o) => { if (o.userData.solidBox && !o.userData.isActor) { let v = true, p = o; while (p) { if (p.visible === false) { v = false; break; } p = p.parent; } if (v) out.push(o); } }); return out; }
const capOn = (f) => WORDS.some((w) => f >= Math.round(w.s * FPS) && f <= Math.round(w.e * FPS) + 2);
window.qaReport = (step = 3, only) => {
  const out = [];
  for (const s of STORY.SHOTS) {
    if (only && !only.includes(s.id)) continue;
    for (let f = s.a; f <= s.b; f += step) {
      const { B } = update3d(s, f);
      B.actors.forEach(({ a, r, h }) => {
        if (!h.visible || a.ghost) return; const H0 = r.height || 2.2, lab = r.root.userData.label;
        const top = headPos(r, h, 0.3), hc = headPos(r, h), ft = h.localToWorld(new THREE.Vector3(0, 0, 0));
        const T = scr(top), C = scr(hc), F = scr(ft); if (C[2] > 1 || T[2] > 1) return;
        const hgt = Math.abs(F[1] - T[1]) / H, bodyIn = (F[1] > 0 && T[1] < H) && C[0] > -60 && C[0] < W + 60;
        if (hgt > 0.12 && bodyIn && !a.crop && (T[1] < 4 || C[0] < W * 0.04 || C[0] > W * 0.96)) out.push({ shot: s.id, f, kind: 'cortado', what: lab, msg: 'cabeça cortada pela borda do quadro' });
        if (hgt > 0.1 && C[0] > 0 && C[0] < W && C[1] > 0 && C[1] < H) {
          const capY = captionYFor(s, B) * H; if (HUD.captions !== false && capOn(f) && Math.abs(C[1] - capY) < 95 + hgt * H * 0.04 && C[0] > W * 0.18 && C[0] < W * 0.82) out.push({ shot: s.id, f, kind: 'legenda-no-rosto', what: lab, msg: 'legenda por cima do rosto' });
          for (const k of ['pills', 'labels', 'bubbles']) (HUD[k] || []).forEach((o) => { if (o.anchor || f < o.a || f > o.b) return; const x = o.x * W, y = o.y * H, hw = k === 'pills' ? 230 : 330, hh = k === 'pills' ? 45 : 110; if (Math.abs(C[0] - x) < hw && Math.abs(C[1] - y) < hh + 60) out.push({ shot: s.id, f, kind: 'hud-no-rosto', what: lab, msg: `${k} "${o.text || (o.lines || []).join(' ')}" por cima do rosto` }); });
          if (hgt > 0.08) { const by = hiddenBy(B, r.root, hc); if (by) out.push({ shot: s.id, f, kind: 'oculto', what: lab, msg: `rosto escondido atrás de ${by}` }); }
        }
      });
      // veículos: compara com o quadro seguinte
      const V0 = new Map(); B.scene.traverse((o) => { if (o.userData.isVehicle) { const rd = o.children[0]; V0.set(o, { p: o.getWorldPosition(new THREE.Vector3()), y: rd.position.y, px: rd.rotation.x, vis: o.visible, sc: scr(o.getWorldPosition(new THREE.Vector3())) }); } });
      if (f + 1 <= s.b) { update3d(s, f + 1); V0.forEach((v, o) => { if (!v.vis || !o.visible) return; const p1 = o.getWorldPosition(new THREE.Vector3()), rd = o.children[0], on = (q) => p1.distanceTo(cam.position) < 120 && q[2] < 1 && q[0] > -200 && q[0] < W + 200 && q[1] > -200 && q[1] < H + 200, s1 = scr(p1);
        if (p1.distanceTo(v.p) > 3 && (on(v.sc) || on(s1))) out.push({ shot: s.id, f, kind: 'teleporte', what: o.userData.label || 'veículo', msg: `veículo pulou ${p1.distanceTo(v.p).toFixed(1)} m de um quadro para o outro` });
        else if ((Math.abs(rd.position.y - v.y) > 0.15 || Math.abs(rd.rotation.x - v.px) > 0.08) && (on(v.sc) || on(s1))) out.push({ shot: s.id, f, kind: 'salto', what: o.userData.label || 'veículo', msg: `suspensão saltou (Δy ${(rd.position.y - v.y).toFixed(2)} m, Δpitch ${(rd.rotation.x - v.px).toFixed(2)} rad)` }); }); }
    }
  }
  const merged = [], last = {}; for (const o of out) { const k = [o.shot, o.kind, o.what].join('|'), l = last[k]; if (l && o.f - l.f1 <= step) { l.f1 = o.f; l.n++; } else { const m = { ...o, f0: o.f, f1: o.f, n: 1 }; merged.push(m); last[k] = m; } }
  // personagem escondido só conta se durar >= 0,4 s; o resto conta sempre
  return merged.filter((m) => m.kind !== 'oculto' || (m.f1 - m.f0) >= 12).map(({ f, ...o }) => o);
};
// MINIATURA renderizada pelo motor (fundo do Estúdio de Miniaturas): export const THUMB = {
//   from: 'S28', at: 2.2 (s dentro do shot: pose/trânsito/fx daquele instante), cam: { pos, look, fov, dof, focus }, camLandscape: { … } (16:9),
//   actors: { 0: { anim, p, face, rotY, … } } (sobrescreve o ator i, sem seq), props: [...] (substitui), extraProps: [...], fx: [...], scene, light }
// Sem legenda nem HUD; deixe espaço limpo para o título (terço de baixo no 9:16, um lado no 16:9). Devolve PNG (data URL).
window.renderThumb = (orient = 'portrait') => {
  const T = STORY.THUMB; if (!T) throw new Error('story.js sem export const THUMB');
  const base = STORY.SHOTS.find((s) => s.id === T.from) || STORY.SHOTS[0], land = orient === 'landscape';
  const c0 = (land ? T.camLandscape || T.cam : T.cam) || null;
  const s2 = { ...base, id: '__thumb_' + orient, transition: 'cut', scene: T.scene || base.scene, light: { ...(base.light || {}), ...(T.light || {}) },
    actors: (base.actors || []).map((a, i) => (T.actors && T.actors[i] ? { ...a, ...T.actors[i], seq: T.actors[i].seq || [] } : a)),
    props: T.props || [...(base.props || []), ...(T.extraProps || [])], fx: T.fx || base.fx,
    cam: c0 ? { shots: [{ t: 0, push: 0, ...c0, dof: land ? 0 : c0.dof || 0 }] } : base.cam };
  const f = base.a + Math.round((T.at || 0) * FPS), w = land ? 1920 : W, h = land ? 1080 : H;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  renderer.setSize(w, h, false); cam.aspect = w / h;
  try { draw3d(s2, f, c); SCREEN.grade(c, w, h, ST, s2.tint);
    if (CRT) {   // miniatura com o mesmo filtro do vídeo (filtro próprio para o tamanho do 16:9)
      const pix = CRT.pix || 3, lw = Math.round(w / pix), lh = Math.round(h / pix), lc = document.createElement('canvas'); lc.width = lw; lc.height = lh; const lx = lc.getContext('2d'); lx.imageSmoothingQuality = 'high'; lx.drawImage(cv, 0, 0, lw, lh);
      const lt = new THREE.CanvasTexture(lc); lt.magFilter = lt.minFilter = THREE.NearestFilter; lt.generateMipmaps = false; lt.colorSpace = THREE.NoColorSpace;
      const fx = land ? makeCrt(renderer, lw, lh, w, h) : crtFx; fx.render(lt, emptyTex, { ...CRT, noise: 0, flicker: 0, roll: 0 }, null, 0, null); c.drawImage(glc, 0, 0);
    }
    return cv.toDataURL('image/png'); }
  finally { renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
};
window.ready = true;
