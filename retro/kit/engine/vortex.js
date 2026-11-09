// Particle vortices (instanced low-poly cubes, deterministic in t): tornado funnel, hurricane/cyclone spiral and a dust devil.
// Registered as props: tornado, hurricane (alias: storm), dustdevil. Animated by main.js through g.userData.update(t, actor).
// Actor params (story.js actorsAt): { prop:'tornado', at, scale, grow:0..1 (funnel descends from the cloud), power:0.5..2 (speed), dir:1|-1 (spin),
//   flash:true (lightning), seed, life:0..1 (whole life cycle: wall cloud lowers -> funnel descends -> touchdown + dust -> mature wedge -> rope-out), wide, rope }.   Hurricane: { prop:'hurricane', scale, power, dir (-1 = clockwise, southern hemisphere), tilt }.
import * as THREE from './lib/three.module.js';

const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TAU = Math.PI * 2;
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

function inst(n, geo, flat = true) {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: flat }), n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
  m.setColorAt(0, new THREE.Color('#fff')); m.instanceColor.setUsage(THREE.StaticDrawUsage);
  return m;
}
const paint = (m, i, hex) => m.setColorAt(i, new THREE.Color(hex));
const pick = (arr, r) => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
const D = new THREE.Object3D();
const put = (m, i, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(sx, sy ?? sx, sz ?? sx); D.updateMatrix(); m.setMatrixAt(i, D.matrix); };
const finish = (...ms) => ms.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });

const GREYS = ['#f2f4fb', '#c9d0e4', '#a2abc8', '#7d88aa', '#5a6486'];
const DARK = ['#8c94b2', '#6a7394', '#4b5373', '#343b57', '#252a40'];
const DUST = ['#e0c99a', '#c9b283', '#a8946a', '#8a7850'];
const FUNNEL = ['#4a5270', '#5f6a8c', '#7d88aa', '#a2abc8', '#c9d0e4'];
const DEBRIS = ['#7a4a2a', '#b8402a', '#3a3a44', '#d9a441', '#5a3a20', '#e8e0d0'];

// ------------------------------------------------------------------ tornado
// The body is a stack of nested HOLLOW, upside-down cone shells (narrow end on the ground, trumpet-flared at the cloud): seen from below you look
// up a spiralling tunnel. Pixel-art cloud textures scroll around each shell (inner shells faster); particles add wisps, dust, debris, cloud and rain.
// Life cycle (actor param `life` 0..1, or pass grow/wide/rope yourself):
//   0.00-0.22 wall cloud lowers and starts to rotate    0.15-0.50 funnel cloud descends (short, narrow cone)    0.45-0.62 touchdown: dust whirl under the tip
//   0.55-0.80 mature, widening (wedge)                  0.80-1.00 rope-out: narrows, leans, snakes and lifts back into the cloud
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const seg = (x, a, b) => ease((x - a) / (b - a));
export function lifeCycle(life) {
  const l = Math.max(0, Math.min(1, life)), desc = seg(l, 0.15, 0.5), rope = seg(l, 0.8, 0.97);
  return { grow: desc * (1 - 0.45 * rope) * (l > 0.97 ? 1 - seg(l, 0.97, 1) : 1), wide: (0.35 + 0.65 * seg(l, 0.1, 0.5)) * (1 + 0.45 * seg(l, 0.55, 0.8)) * (1 - 0.68 * rope), rope,
    dust: seg(l, 0.42, 0.62) * (1 - seg(l, 0.9, 1)), debris: seg(l, 0.5, 0.7) * (1 - seg(l, 0.88, 1)), cloudLow: seg(l, 0, 0.22) * (1 - 0.6 * seg(l, 0.85, 1)), spin: 0.5 + 1.2 * seg(l, 0, 0.5) };
}

const vn = (x, y, sd) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (i, j) => rnd(i * 17.3 + j * 91.7 + sd * 5.1); return (h(x0, y0) * (1 - u) + h(x0 + 1, y0) * u) * (1 - v) + (h(x0, y0 + 1) * (1 - u) + h(x0 + 1, y0 + 1) * u) * v; };
function cloudTexture(seed, density, tone) {   // chunky pixel-art cloud bands: coarse swirling streaks, mostly solid with ragged holes (alpha cut-out), tiles around the cone
  const w = 32, h = 16, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const wrap = (i0) => (i0 + w) % w, big = vn((i * 0.22), j * 0.5 + i * 0.09, seed) * 0.6 + vn(wrap(i) * 0.5, j * 0.9, seed + 3) * 0.4;          // swirl-skewed coarse noise
    const band = 0.5 + 0.5 * Math.sin(i * 0.9 + j * 1.5 + seed * 2);                                                                                         // diagonal streaks = visible rotation
    const a = density * 0.55 + big * 0.45 + band * 0.18 + (B4[j & 3][i & 3] / 16 - 0.5) * 0.12 - (j < 2 ? 0.05 : 0);
    if (a < 0.42) continue;
    const k = Math.min(tone.length - 1, Math.floor(Math.max(0, (a - 0.42) / 0.5) * tone.length));
    x.fillStyle = tone[k]; x.fillRect(i, j, 1, 1);
  }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}

/** Open-ended cone shell whose rings are re-positioned every frame (trumpet profile, lean, snake). */
function makeShell(radial, rings, mat) {
  const pos = new Float32Array((radial + 1) * (rings + 1) * 3), uv = new Float32Array((radial + 1) * (rings + 1) * 2), idx = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= radial; i++) { const k = j * (radial + 1) + i; uv[k * 2] = i / radial; uv[k * 2 + 1] = j / rings; }
  for (let j = 0; j < rings; j++) for (let i = 0; i < radial; i++) { const a = j * (radial + 1) + i, b = a + 1, c = a + radial + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData = { radial, rings }; return m;
}
function shapeShell(m, rad, axis, yAt, rot) {   // rad(v): radius, axis(v): [dx, dz] centre offset, yAt(v): height
  const { radial, rings } = m.userData, p = m.geometry.attributes.position.array;
  for (let j = 0; j <= rings; j++) { const v = j / rings, r = rad(v), [cx, cz] = axis(v), y = yAt(v);
    for (let i = 0; i <= radial; i++) { const th = (i / radial) * TAU + rot, k = (j * (radial + 1) + i) * 3; p[k] = cx + Math.cos(th) * r; p[k + 1] = y; p[k + 2] = cz + Math.sin(th) * r; } }
  m.geometry.attributes.position.needsUpdate = true; m.geometry.computeBoundingSphere();
}

export function makeTornado(o = {}) {
  const H = o.height ?? 6, R = o.radius ?? 1.5, r0 = o.base ?? 0.16, seed = o.seed ?? 1, hasCloud = o.cloud !== false;
  const NW = o.n ?? 650, ND = 42, NU = 150, NC = 110, NR = 30, LAYERS = o.layers ?? 6;
  const g = new THREE.Group(), cube = new THREE.BoxGeometry(1, 1, 1);
  const wisp = inst(NW, cube), deb = inst(ND, cube), dust = inst(NU, cube), cloud = inst(NC, new THREE.IcosahedronGeometry(1, 0)), rain = inst(NR, cube);
  g.add(wisp, deb, dust, cloud, rain);
  // nested hollow cones: outer = light, ragged; inner = darker, denser. Each has its own scroll speed so the funnel visibly spins in layers.
  const TONES = [['#6a7394', '#8c94b2', '#a9b2cc', '#c9d0e4'], ['#59607f', '#767f9f', '#98a1bd', '#b9c1d8'], ['#4b5373', '#646d8e', '#8089a9', '#a2abc8'], ['#3d4462', '#535b7b', '#6b7494', '#8790ae'], ['#30364f', '#434a66', '#585f7c', '#6d7592'], ['#232840', '#30364f', '#3d4462', '#4b5373']];
  const shells = Array.from({ length: LAYERS }, (_, L) => {
    const f = L / (LAYERS - 1), tex = cloudTexture(seed * 7 + L * 3.3, 0.98 - 0.22 * (1 - f), TONES[Math.min(L, TONES.length - 1)]);
    tex.repeat.set(2, 1.5);
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, flatShading: true });
    const sh = makeShell(14, 12, mat); sh.userData.tex = tex; sh.userData.f = f; g.add(sh); return sh;
  });
  const core = makeShell(10, 6, new THREE.MeshBasicMaterial({ color: '#12162a', side: THREE.BackSide })); g.add(core);   // dark throat so looking up the cone reads as depth
  const PW = Array.from({ length: NW }, (_, i) => ({ v0: rnd(i * 1.7 + seed), th: rnd(i * 3.1 + seed) * TAU, j: rnd(i * 5.3 + seed), k: rnd(i * 7.9 + seed), s: rnd(i * 9.1 + seed) }));
  PW.forEach((p, i) => paint(wisp, i, p.v0 < 0.3 && p.k < 0.7 ? pick(DUST.slice(1), p.k / 0.7) : pick(FUNNEL.slice(2), p.k)));
  const PD = Array.from({ length: ND }, (_, i) => ({ v0: rnd(i * 2.3 + seed), th: rnd(i * 4.7) * TAU, k: rnd(i * 6.1), s: rnd(i * 8.3) })); PD.forEach((p, i) => paint(deb, i, pick(DEBRIS, p.k)));
  const PU = Array.from({ length: NU }, (_, i) => ({ v0: rnd(i * 1.3 + seed), th: rnd(i * 3.7) * TAU, k: rnd(i * 5.9), s: rnd(i * 7.1) })); PU.forEach((p, i) => paint(dust, i, pick(DUST, p.k)));
  const PC = Array.from({ length: NC }, (_, i) => ({ ring: i % 3, th: rnd(i * 2.9 + seed) * TAU, rr: rnd(i * 4.1), k: rnd(i * 6.7), s: rnd(i * 8.9) })); PC.forEach((p, i) => paint(cloud, i, pick(DARK, p.k * 0.7 + p.ring * 0.1)));
  for (let i = 0; i < NR; i++) paint(rain, i, '#9fb4e8');
  const bolt = new THREE.Group(), boltM = new THREE.MeshBasicMaterial({ color: '#fff7c8' });
  for (let i = 0; i < 7; i++) bolt.add(new THREE.Mesh(cube, boltM)); bolt.visible = false; g.add(bolt);

  g.userData.update = (t, a = {}) => {
    const L = a.life != null ? lifeCycle(a.life) : null;
    const grow = a.grow ?? L?.grow ?? 1, wide = (a.wide ?? L?.wide ?? 1), rope = a.rope ?? L?.rope ?? 0, dustAmt = a.dustAmt ?? L?.dust ?? 1, debAmt = a.debrisAmt ?? L?.debris ?? 1, cLow = a.cloudLow ?? L?.cloudLow ?? 0;
    const pw = (a.power ?? 1) * (L ? L.spin : 1), dir = a.dir ?? 1, top = H - cLow * 0.45, sway = (a.sway ?? 1) * (1 + 2.6 * rope);
    const rad = (v) => (r0 * (1 - 0.35 * rope) + (R * wide - r0) * Math.pow(v, 1.7 - 0.55 * rope)) * (0.15 + 0.85 * Math.min(1, grow * 4 + v));   // trumpet: narrow at the ground, flaring to the cloud
    const tipY = top * (1 - grow), yAt = (v) => tipY + v * (top - tipY);
    const axis = (v) => { const s = Math.pow(1 - v, 1.4) * H * 0.2 * sway; return [Math.sin(v * 3.1 + t * 0.9 + seed) * 0.12 * v * H * 0.22 * sway + s * Math.sin(seed + 1) * 0.55 * rope, Math.sin(v * 2.3 - t * 0.7) * 0.08 * v * H * 0.18 * sway + s * Math.cos(seed + 1) * 0.35 * rope]; };
    const show = grow > 0.02;
    shells.forEach((sh, k) => {
      sh.visible = show; if (!show) return;
      const f = sh.userData.f, sc = 1 - 0.13 * k - 0.03;                               // nested: each inner shell a bit narrower
      shapeShell(sh, (v) => rad(v) * sc * (1 + 0.08 * Math.sin(v * 9 + k * 2 + t * 1.7)), axis, yAt, 0);
      sh.userData.tex.offset.x = (dir * (t * pw * (0.22 + 0.2 * f)) + k * 0.31) % 1;   // swirl around the axis; inner shells spin faster
      sh.userData.tex.offset.y = (-t * pw * 0.12 * (0.6 + f)) % 1;                     // and drift upward
    });
    core.visible = show; if (show) shapeShell(core, (v) => rad(v) * 0.5, axis, yAt, 0);
    for (let i = 0; i < NW; i++) {                                                     // loose wisps hugging the outside of the cone
      const p = PW[i], v = (p.v0 + t * (0.08 + 0.1 * p.s) * pw) % 1, rr = rad(v) * (1.02 + 0.3 * p.j) + 0.03, w = (1.6 + 4 * (1 - v)) * pw * (1 + 0.5 * (p.s - 0.5)) * (R / Math.max(rr, 0.1)) ** 0.3;
      const th = p.th + dir * w * t, [cx, cz] = axis(v), sz = (0.05 + 0.08 * p.k) * (0.6 + 0.6 * rr / R) * ease(grow * 3);
      put(wisp, i, cx + Math.cos(th) * rr, yAt(v), cz + Math.sin(th) * rr, sz * 1.5, sz * 0.8, sz, 0, th, 0.3 * (p.j - 0.5));
    }
    const widen = 0.5 + 0.5 * wide;
    for (let i = 0; i < ND; i++) {                                                     // debris: houses, planks, trees flung around the base
      const p = PD[i], v = (p.v0 + t * 0.05 * pw) % 1, rr = (rad(Math.min(1, 0.1 + v * 0.8)) * 1.25 + 0.35 + 0.9 * p.s) * (0.5 + 0.5 * ease(grow)), y = 0.05 + v * H * 0.7 * (0.4 + 0.6 * p.s);
      const th = p.th + dir * (3.2 - 2.0 * v) * pw * t * (0.6 + p.k * 0.8), sz = (0.07 + 0.12 * p.s) * ease(grow * 2.5) * debAmt, [cx, cz] = axis(Math.min(1, y / H));
      put(deb, i, cx + Math.cos(th) * rr, y, cz + Math.sin(th) * rr, sz * 1.6, sz * 0.6, sz, t * 3 * p.k, th * 2, t * 4 * p.s);
    }
    const [bx, bz] = axis(0);
    for (let i = 0; i < NU; i++) {                                                     // dust skirt on the ground (appears at touchdown)
      const p = PU[i], life = (p.v0 + t * 0.35 * pw) % 1, rr = (r0 * 2 + life * R * 2.4 * widen) * (0.5 + 0.5 * dustAmt), th = p.th + dir * (3 - 2 * life) * pw * t;
      const sz = (0.2 + 0.22 * p.s) * (1 - life * 0.75) * dustAmt * ease(grow * 4) * (grow > 0.9 || a.dustAmt != null || L ? 1 : 0.35);
      put(dust, i, bx + Math.cos(th) * rr, 0.05 + life * 0.5 * p.k, bz + Math.sin(th) * rr, sz * 1.5, sz * 0.6, sz * 1.5, 0, th, 0);
    }
    const cy = top + 0.35;                                                             // mother cloud: three slow rotating layers; the wall cloud lowers and spins up
    if (hasCloud) for (let i = 0; i < NC; i++) {
      const p = PC[i], rr = R * (0.3 + 1.5 * p.rr) * (1 - 0.15 * p.ring) * (1 - 0.18 * cLow), th = p.th + dir * (0.18 + 0.1 * p.ring) * pw * t, sz = (0.27 + 0.3 * p.s) * (R / 1.5) ** 0.5 * (1.1 - 0.25 * p.ring);
      put(cloud, i, Math.cos(th) * rr + axis(1)[0], cy + p.ring * 0.38 - rr * 0.07 + 0.2 * Math.sin(th * 3 + t) - cLow * 0.25 * (1 - p.rr), Math.sin(th) * rr + axis(1)[1], sz * 1.35, sz * 0.55, sz * 1.35, 0, th, 0);
    } else for (let i = 0; i < NC; i++) put(cloud, i, 0, -9, 0, 0.001);
    const rainOn = (a.rain ?? 1) > 0 && hasCloud;
    for (let i = 0; i < NR; i++) { const ph = (t * 1.6 * pw + rnd(i * 3.3)) % 1, th = rnd(i * 5.1) * TAU, rr = R * (1.2 + 1.4 * rnd(i * 7.7)); put(rain, i, Math.cos(th) * rr, rainOn ? (1 - ph) * top : -9, Math.sin(th) * rr, 0.03, 0.7, 0.03); }
    const fl = a.flash !== false && hasCloud && rnd(Math.floor(t * 4) + seed * 3) > 0.9 && (t * 4) % 1 < 0.35;
    bolt.visible = fl;
    if (fl) { let x = (rnd(Math.floor(t * 4)) - 0.5) * R * 2.4, z = (rnd(Math.floor(t * 4) + 9) - 0.5) * R * 2.4; bolt.children.forEach((b, k) => { const sg = (top + 0.3) / 7; const nx = x + (rnd(k * 3 + Math.floor(t * 4)) - 0.5) * 0.7; b.position.set((x + nx) / 2, top - sg * (k + 0.5), z); b.scale.set(0.08, sg * 1.15, 0.08); b.rotation.z = Math.atan2(nx - x, sg); x = nx; }); }
    finish(wisp, deb, dust, cloud, rain);
  };
  g.userData.update(0);
  return g;
}

// ------------------------------------------------------------------ hurricane / tropical cyclone (looks best from above or at a low tilt)
export function makeHurricane(o = {}) {
  const R = o.radius ?? 3.2, eye = o.eye ?? 0.55, arms = o.arms ?? 3, seed = o.seed ?? 2;
  const NA = o.n ?? 2600, NW = 110, NB = 120;
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); g.userData.tilt = tilt;
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const arm = inst(NA, cube), wall = inst(NW, cube), bits = inst(NB, cube);
  tilt.add(arm, wall, bits);
  const PA = Array.from({ length: NA }, (_, i) => ({ k: i % arms, s: Math.pow(rnd(i * 1.7 + seed), 0.8), j: rnd(i * 3.1 + seed) - 0.5, h: rnd(i * 5.7 + seed), c: rnd(i * 7.1 + seed) }));
  PA.forEach((p, i) => paint(arm, i, pick(GREYS, Math.min(0.999, p.s * 0.55 + p.c * 0.5))));
  const PW = Array.from({ length: NW }, (_, i) => ({ th: (i / NW) * TAU, h: rnd(i * 2.3), c: rnd(i * 4.9) })); PW.forEach((p, i) => paint(wall, i, pick(GREYS.slice(0, 3), p.c)));
  const PB = Array.from({ length: NB }, (_, i) => ({ s: rnd(i * 1.9 + seed), th: rnd(i * 3.3) * TAU, c: rnd(i * 5.1) })); PB.forEach((p, i) => paint(bits, i, p.c > 0.5 ? '#bfe8ff' : '#ffffff'));
  g.userData.update = (t, a = {}) => {
    const dir = a.dir ?? -1, pw = a.power ?? 1, grow = a.grow ?? 1, sc = 0.15 + 0.85 * smooth(grow);
    tilt.rotation.x = ((a.tilt ?? 0) * Math.PI) / 180;
    const om = 0.9 * pw;
    for (let i = 0; i < NA; i++) {
      const p = PA[i], s0 = (p.s - t * 0.045 * pw) % 1, ss = s0 < 0 ? s0 + 1 : s0, rho = (eye + ss * (R - eye)) * sc;   // particles flow inward along the arms
      const th = (p.k / arms) * TAU + dir * (3.4 * Math.log(1 + ss * 3.4) + om * t) + p.j * (0.12 + 0.55 * ss);            // logarithmic spiral, rigid rotation
      const lift = Math.pow(1 - ss, 2.4) * (a.lift ?? 0.9) + p.h * 0.1;
      const fade = smooth(ss * 7) * smooth((1 - ss) * 5);
      const sz = (0.07 + 0.1 * (1 - ss * 0.5) * (0.4 + p.h)) * sc * (0.7 + 0.5 * R / 3.2) * fade;
      put(arm, i, Math.cos(th) * rho, lift * sc, Math.sin(th) * rho, sz * 1.5, sz * 0.5, sz * 1.5, 0, -th, 0);
    }
    for (let i = 0; i < NW; i++) {                                                     // bright, towering eye wall
      const p = PW[i], rho = (eye * (1.0 + 0.3 * p.h)) * sc, th = p.th + dir * om * 1.6 * t, sz = (0.1 + 0.08 * p.h) * sc * (0.7 + 0.5 * R / 3.2);
      put(wall, i, Math.cos(th) * rho, (0.25 + 0.7 * p.c) * sc, Math.sin(th) * rho, sz, sz * (1.2 + p.c * 1.4), sz, 0, -th, 0);
    }
    for (let i = 0; i < NB; i++) {                                                     // sparkles: spray / droplets thrown outward
      const p = PB[i], life = (rnd(i * 1.1) + t * 0.25 * pw) % 1, rho = (eye + (R - eye) * (0.15 + life * 0.95)) * sc, th = p.th + dir * (1.6 - life) * pw * t * 0.8;
      const sz = 0.06 * (1 - life) * sc; put(bits, i, Math.cos(th) * rho, 0.15 + life * 0.35, Math.sin(th) * rho, sz);
    }
    finish(arm, wall, bits);
  };
  g.userData.update(0);
  return g;
}

// ------------------------------------------------------------------ small dust devil (cheap, for calm scenes)
export function makeDustDevil(o = {}) {
  const g = makeTornado({ ...o, height: o.height ?? 2.6, radius: o.radius ?? 0.55, base: 0.07, n: 260, layers: 3, cloud: false, seed: o.seed ?? 5 });
  const upd = g.userData.update; g.userData.update = (t, a = {}) => upd(t, { ...a, flash: false, rain: 0 });
  return g;
}
