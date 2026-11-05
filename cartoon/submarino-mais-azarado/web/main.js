import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world ----------
const DECK = 3.0; // sub deck height (cards stand here); interior floors sit at y = 100
const world = new THREE.Group(); scene.add(world);
// sea
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*vec2(.22,.22) + vec2(t*.12, -t*.18);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4;
      vec3 c = mix(deep, shal, .25 + .5*n);
      float streak = smoothstep(.74, .8, noise(vW.xz*vec2(.5,.35) + vec2(t*.3, -t*.5)));
      c = mix(c, glint, streak*.7);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = 0;
water.userData.nd = waterNd; water.receiveShadow = false; scene.add(water);
// extra toon materials
M.hull = toon({ color: '#4d5a68' }); M.hullDark = toon({ color: '#33404c' }); M.hullTop = toon({ color: '#6c7a88' });
M.deckW = texM(P.planks(5), 1, 1, '#9b8a78'); M.rust = toon({ color: '#9a5a38' });
M.steel = toon({ color: '#8c98a3' }); M.steelDark = toon({ color: '#5b6672' }); M.gold = toon({ color: '#e8b53a' });
M.porcelain = toon({ color: '#f4efe3' }); M.pipe = toon({ color: '#9a7c4a' }); M.pipeBlue = toon({ color: '#4b7aa8' });
M.batt = toon({ color: '#3b4a5c' }); M.battCap = toon({ color: '#e0c23a' });
M.floorM = toon({ color: '#58636e' }); M.wallM = toon({ color: '#7d8995' }); M.ceilM = toon({ color: '#66717c' });
M.lampOn = new THREE.MeshBasicMaterial({ color: '#ffe9b0' });
M.flag = toon({ color: '#c9c9c9' }); M.dinghy = toon({ color: '#f2b533' }); M.shipHull = toon({ color: '#6d7b86' }); M.shipUp = toon({ color: '#cfd6dc' });
M.planeBody = toon({ color: '#8d9a78' }); M.paper = toon({ color: '#f1e6c9' }); M.desk = texM(P.planks(3), 1, 1, '#a07a50');
M.waterIn = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#3f86a8', transparent: true, opacity: 0.82 });
M.jet = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#8cc8e8', transparent: true, opacity: 0.9 });
M.gas = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#9fd96a', transparent: true, opacity: 0.38, depthWrite: false });
M.swirl = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#dff4fa', transparent: true, opacity: 0.8 });

// ---- the U-boat (long axis = x, bow at +x) ----
const sub = new THREE.Group(); world.add(sub);
{
  const hullG = new THREE.CylinderGeometry(2.6, 2.6, 22, 24); hullG.rotateZ(Math.PI / 2);
  add(hullG, M.hull, 0, 0, 0, sub);
  const bow = add(new THREE.SphereGeometry(2.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.hull, 11, 0, 0, sub); bow.rotation.z = -Math.PI / 2;
  const stern = add(new THREE.ConeGeometry(2.6, 6, 24), M.hull, -14, 0, 0, sub); stern.rotation.z = Math.PI / 2;
  add(tbox(24, 0.25, 3.2, 1.2), M.deckW, -1, 2.55, 0, sub);           // casing deck
  add(tbox(8, 0.5, 2.2, 1.5), M.hullTop, 8, 2.65, 0, sub);
  add(tbox(4.8, 3.6, 2.6, 2), M.hullDark, -1.6, 4.4, 0, sub);         // conning tower
  add(tbox(5.2, 0.35, 3.0, 2), M.hullTop, -1.6, 6.3, 0, sub);
  add(tbox(4.4, 0.7, 0.18, 2), M.hullTop, -1.6, 6.8, 1.45, sub); add(tbox(4.4, 0.7, 0.18, 2), M.hullTop, -1.6, 6.8, -1.45, sub);
  add(new THREE.CylinderGeometry(0.1, 0.1, 3, 8), M.steel, 0.2, 7.9, 0.4, sub);   // periscope
  add(tbox(0.7, 0.18, 0.18, 1), M.steel, 0.5, 9.2, 0.4, sub);
  const gunB = add(new THREE.CylinderGeometry(0.6, 0.7, 0.5, 12), M.steelDark, 6.5, 3.0, 0, sub);
  add(new THREE.CylinderGeometry(0.1, 0.1, 3, 8), M.steelDark, 8.0, 3.3, 0, sub).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.05, 0.05, 5, 6), M.wood, -11, 4.3, 0, sub);   // flag mast
  add(new THREE.PlaneGeometry(1.6, 1), M.flag, -11.8, 6.4, 0, sub).material = new THREE.MeshToonMaterial({ gradientMap: grad, color: '#d6d6d6', side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 10), M.steelDark, 2.5 + i * 1.8, 2.82, 1.0 * (i % 2 ? 1 : -1), sub);
  // rust streaks
  for (let i = 0; i < 7; i++) add(tbox(0.25, 1.4, 0.04, 1), M.rust, -9 + i * 3.2, 1.2, 2.58, sub);
  sub.userData.fresh = M.hull.color.clone();
}
// ---- dinghies (liferafts) + a white flag ----
const dinghies = [];
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); world.add(g);
  const ring = add(new THREE.TorusGeometry(1.7, 0.42, 8, 18), M.dinghy, 0, 0.1, 0, g); ring.rotation.x = Math.PI / 2; ring.scale.set(1.25, 1, 1);
  add(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 6), M.wood, 0, 1.7, 0, g);
  add(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshToonMaterial({ gradientMap: grad, color: '#ffffff', side: THREE.DoubleSide }), 0.78, 2.9, 0, g);
  dinghies.push(g);
}
// ---- British ships and plane ----
const ships = [];
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); world.add(g);
  add(tbox(24, 3, 5, 2), M.shipHull, 0, 1.5, 0, g);
  add(new THREE.ConeGeometry(2.5, 6, 4), M.shipHull, 14.5, 1.5, 0, g).rotation.z = -Math.PI / 2;
  add(tbox(8, 3.2, 4, 2), M.shipUp, -2, 4.6, 0, g); add(tbox(4, 2.4, 3.4, 2), M.shipUp, -2, 7.4, 0, g);
  add(new THREE.CylinderGeometry(0.5, 0.6, 3, 8), M.steelDark, -6.4, 6.4, 0, g);
  add(new THREE.CylinderGeometry(0.2, 0.2, 4, 6), M.steelDark, 5, 3.6, 0, g).rotation.z = Math.PI / 2;
  ships.push(g);
}
const plane = new THREE.Group(); world.add(plane);
{ const fus = add(new THREE.CylinderGeometry(0.55, 0.4, 7, 10), M.planeBody, 0, 0, 0, plane); fus.rotation.z = Math.PI / 2;
  add(tbox(1.6, 0.14, 9, 1), M.planeBody, 0.3, 0, 0, plane); add(tbox(1.0, 0.12, 3.2, 1), M.planeBody, -3.2, 0.1, 0, plane);
  add(tbox(0.9, 1.4, 0.12, 1), M.planeBody, -3.2, 0.7, 0, plane); add(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 6), M.steelDark, 3.6, 0, 0, plane).rotation.z = Math.PI / 2;
  const roundel = add(new THREE.CircleGeometry(0.4, 12), toon({ color: '#c93030' }), 0.3, 0.09, 1.2, plane); roundel.rotation.x = -Math.PI / 2; }
// ---- bubbles + swirl (sinking) ----
const bubbles = [];
for (let i = 0; i < 26; i++) bubbles.push(add(new THREE.SphereGeometry(0.35, 8, 6), M.swirl, 0, 0, 0, world, { cast: false }));
const swirlG = new THREE.Group(); world.add(swirlG);
for (let i = 0; i < 4; i++) { const r = add(new THREE.TorusGeometry(3 + i * 2.4, 0.22, 6, 40), M.swirl, 0, 0.12, 0, swirlG, { cast: false }); r.rotation.x = Math.PI / 2; r.userData.k = i; }
const cap = add(new THREE.CylinderGeometry(0.5, 0.55, 0.28, 12), toon({ color: '#1f2a3c' }), 0, 0.15, 0, world); cap.visible = false;

// ---- interior (toilet bay), floor at y = 100, centre x = 300 ----
const IX = 300, IY = 100;
const inter = new THREE.Group(); inter.position.set(IX, IY, 0); world.add(inter);
add(tbox(8, 0.3, 11, 1.5), M.floorM, 0, -0.15, 0, inter);
add(tbox(8, 0.3, 11, 1.5), M.ceilM, 0, 3.15, 0, inter);
add(tbox(0.3, 3.4, 11, 1.5), M.wallM, -4, 1.5, 0, inter); add(tbox(0.3, 3.4, 11, 1.5), M.wallM, 4, 1.5, 0, inter);
add(tbox(8, 3.4, 0.3, 1.5), M.wallM, 0, 1.5, -5.4, inter); add(tbox(8, 3.4, 0.3, 1.5), M.wallM, 0, 1.5, 5.6, inter);
for (let i = -4; i <= 4; i++) { add(tbox(0.18, 3.1, 0.24, 1), M.steelDark, -3.82, 1.5, i * 1.2, inter); add(tbox(0.18, 3.1, 0.24, 1), M.steelDark, 3.82, 1.5, i * 1.2, inter); }
for (let i = 0; i < 6; i++) add(tbox(7.8, 0.14, 0.2, 1), M.steelDark, 0, 3.0, -4.6 + i * 1.8, inter);
for (let i = 0; i < 12; i++) { const x = -3.4 + (i % 6) * 1.36, z = i < 6 ? -5.2 : 5.4; add(new THREE.SphereGeometry(0.06, 6, 4), M.steel, x, 1 + (i % 3) * 0.7, z + (i < 6 ? 0.18 : -0.18), inter); }
// ceiling pipes
add(new THREE.CylinderGeometry(0.14, 0.14, 10.5, 10), M.pipe, -2.8, 2.75, 0, inter).rotation.x = Math.PI / 2;
add(new THREE.CylinderGeometry(0.1, 0.1, 10.5, 10), M.pipeBlue, 2.6, 2.8, 0, inter).rotation.x = Math.PI / 2;
add(new THREE.CylinderGeometry(0.1, 0.1, 10.5, 10), M.pipe, -2.2, 2.6, 0, inter).rotation.x = Math.PI / 2;
// the toilet (gold, state of the art)
const toilet = new THREE.Group(); toilet.position.set(0, 0, -4.2); inter.add(toilet);
add(new THREE.CylinderGeometry(0.42, 0.3, 0.55, 14), M.gold, 0, 0.28, 0.1, toilet);
add(new THREE.TorusGeometry(0.4, 0.07, 8, 18), M.gold, 0, 0.58, 0.1, toilet).rotation.x = Math.PI / 2;
add(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 14), M.porcelain, 0, 0.6, 0.1, toilet);
add(tbox(0.8, 0.7, 0.3, 1), M.gold, 0, 1.0, -0.38, toilet);
const flushH = add(tbox(0.28, 0.07, 0.07, 1), M.steel, 0.5, 1.28, -0.38, toilet);
add(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), M.steel, -0.3, 1.7, -0.5, toilet);
// valve wheel on the right wall
const valve = new THREE.Group(); valve.position.set(3.7, 1.5, -1.2); inter.add(valve);
add(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), M.steel, -0.2, 0, 0, valve).rotation.z = Math.PI / 2;
const wheel = new THREE.Group(); wheel.position.set(-0.5, 0, 0); valve.add(wheel);
{ const t = add(new THREE.TorusGeometry(0.5, 0.07, 8, 20), M.rust, 0, 0, 0, wheel); t.rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const sp = add(tbox(0.08, 0.08, 1.0, 1), M.rust, 0, 0, 0, wheel); sp.rotation.x = i * Math.PI / 4; } }
const jet = add(new THREE.CylinderGeometry(0.12, 0.2, 1, 8), M.jet, 0, 0, 0, inter, { cast: false }); jet.visible = false;
// batteries under the left wall
for (let i = 0; i < 6; i++) { add(tbox(1.1, 0.8, 0.9, 1), M.batt, -3.2, 0.4, -3.6 + i * 1.5, inter); add(tbox(0.25, 0.14, 0.25, 1), M.battCap, -3.2, 0.87, -3.6 + i * 1.5, inter); }
add(tbox(0.2, 0.5, 4, 1), toon({ color: '#e0c23a' }), -3.7, 1.6, 0, inter);
// hanging lamp
const lampB = add(new THREE.SphereGeometry(0.22, 10, 8), M.lampOn, 0, 2.6, 0.5, inter, { cast: false });
const lampL = new THREE.PointLight('#ffd9a0', 0, 14, 1.4); lampL.position.set(IX, IY + 2.5, 0.5); scene.add(lampL);
// flood water inside
const flood = add(new THREE.PlaneGeometry(7.6, 10.6), M.waterIn, 0, 0.02, 0, inter, { cast: false }); flood.rotation.x = -Math.PI / 2; flood.visible = false; flood.userData.ndSkip = true;
// gas puffs
const gasP = []; for (let i = 0; i < 16; i++) gasP.push(add(new THREE.SphereGeometry(1, 10, 8), M.gas, 0, 0, 0, inter, { cast: false }));
gasP.forEach((g) => { g.userData.ndSkip = true; });
const sparkG = add(new THREE.OctahedronGeometry(0.2), toon({ color: '#fff08a' }), 0, 0, 0, inter, { cast: false }); sparkG.visible = false;

// ---- study (historians), centre x = 500 ----
const SX = 500;
const study = new THREE.Group(); study.position.set(SX, IY, 0); world.add(study);
add(tbox(10, 0.3, 10, 2), M.desk, 0, -0.15, 0, study);
add(tbox(10, 0.3, 10, 2), M.ceilM, 0, 4.5, 0, study);
add(tbox(0.3, 5, 10, 2), M.plaster2, -5, 2.3, 0, study); add(tbox(0.3, 5, 10, 2), M.plaster2, 5, 2.3, 0, study);
add(tbox(10, 5, 0.3, 2), M.plaster2, 0, 2.3, -5, study); add(tbox(10, 5, 0.3, 2), M.plaster2, 0, 2.3, 6, study);
add(tbox(5.2, 0.2, 2.2, 1.2), M.wood, 0, 0.95, -2.2, study); for (const [x, z] of [[-2.4, -1.3], [2.4, -1.3], [-2.4, -3.1], [2.4, -3.1]]) add(tbox(0.2, 0.95, 0.2, 1), M.wood, x, 0.47, z, study);
const paperTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 360; const g = c.getContext('2d');
  g.fillStyle = '#f3e9cf'; g.fillRect(0, 0, 512, 360); g.fillStyle = '#7a6a4a'; for (let i = 0; i < 6; i++) g.fillRect(40, 40 + i * 14, 300 - (i % 3) * 40, 5);
  g.fillStyle = '#1b1b24'; g.font = 'bold 74px sans-serif'; g.textAlign = 'center'; g.fillText('VAZAMENTO', 256, 235);
  g.strokeStyle = '#b8282b'; g.lineWidth = 8; g.strokeRect(24, 170, 464, 90);
  g.fillStyle = '#7a6a4a'; for (let i = 0; i < 3; i++) g.fillRect(40, 290 + i * 16, 330 - i * 50, 5); return P.tex(c); })();
const paper = add(new THREE.PlaneGeometry(2.6, 1.82), new THREE.MeshToonMaterial({ gradientMap: grad, map: paperTex }), 0, 1.06, -2.0, study); paper.rotation.x = -Math.PI / 2 + 0.55; paper.rotation.z = 0; paper.position.y = 1.12; paper.position.z = -2.05; paper.position.y = 1.5; paper.position.z = -2.9;
paper.rotation.set(-0.12, 0, 0); paper.scale.set(0.62, 0.62, 1);
add(new THREE.CylinderGeometry(0.15, 0.2, 0.35, 8), M.gold, -2.2, 1.18, -2.0, study);
const studyL = add(new THREE.SphereGeometry(0.28, 10, 8), M.lampOn, 0, 3.4, -1, study, { cast: false });
for (let i = 0; i < 4; i++) add(tbox(1.6, 3.4, 0.5, 1), M.plank, -3.4 + i * 2.3, 1.7, -4.7, study);

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

const gasBase = gasP.map((g, i) => ({ x: -1.5 + (i % 4) * 1.0, z: -3 + Math.floor(i / 4) * 1.5, y: 0.6 + (i % 3) * 0.5 }));
function worldState(S, f) {
  // submarine pose
  sub.position.set(S.subX, -S.sink * 11 + S.subY, 0); sub.rotation.set(0, 0, S.pitch + Math.sin(f * 0.05) * 0.012); sub.rotation.x = Math.sin(f * 0.043) * 0.012;
  sub.visible = S.subVisible !== false;
  M.hull.color.set(S.fresh ? '#5d7186' : '#4d5a68'); M.hullTop.color.set(S.fresh ? '#8a9db0' : '#6c7a88');
  // dinghies
  dinghies.forEach((g, i) => { const d = S.dinghy[i]; g.visible = !!d; if (d) { g.position.set(d[0], Math.sin(f * 0.07 + i) * 0.1, d[1]); g.rotation.set(0, d[2] || 0, Math.sin(f * 0.06 + i * 2) * 0.05); } });
  ships.forEach((g, i) => { const d = S.ships[i]; g.visible = !!d; if (d) { g.position.set(d[0], Math.sin(f * 0.04 + i) * 0.15, d[1]); g.rotation.y = d[2] || 0; } });
  plane.visible = !!S.plane; if (S.plane) { plane.position.set(...S.plane); plane.rotation.set(0.05, S.planeYaw || 0, Math.sin(f * 0.1) * 0.05); }
  // bubbles + swirl
  bubbles.forEach((b, i) => { const on = S.bubbles > 0; b.visible = on; if (!on) return; const t = ((f * 0.02 + i * 0.131) % 1), a = i * 2.4; const R = 1 + (i % 5) * 1.6;
    b.position.set(Math.cos(a) * R, 0.1 + t * 0.6, Math.sin(a) * R * 0.9); b.scale.setScalar((0.2 + 0.5 * ((i * 7) % 5) / 5) * Math.min(1, S.bubbles) * (1 - t * 0.5)); });
  swirlG.visible = S.swirl > 0; swirlG.rotation.y = f * 0.12; swirlG.children.forEach((r) => { const k = r.userData.k, sc = 0.3 + S.swirl * (1 - k * 0.12); r.scale.set(sc, sc, 1); r.position.y = 0.1 + Math.sin(f * 0.1 + k) * 0.03; });
  cap.visible = !!S.cap; if (S.cap) { cap.position.set(S.cap[0], 0.12 + Math.sin(f * 0.08) * 0.06, S.cap[1]); cap.rotation.z = 0.2; }
  // interior
  wheel.rotation.x = S.valve;
  flood.visible = S.flood > 0; flood.position.y = 0.02 + S.flood * 1.3;
  jet.visible = S.jet > 0; if (S.jet > 0) { jet.scale.set(1 + Math.sin(f * 0.8) * 0.1, 1, 1); jet.position.set(3.0, 0.75, -1.2); jet.scale.set(1, 1.5, 1); jet.rotation.z = Math.PI / 2.6; jet.position.set(2.9, 1.1, -1.2); jet.scale.y = 2 + Math.sin(f) * 0.1; }
  gasP.forEach((g, i) => { const b = gasBase[i], k = S.gas; g.visible = k > 0; if (k <= 0) return; const w = Math.sin(f * 0.07 + i * 1.7);
    g.position.set(b.x + w * 0.4, b.y + k * 0.8 + Math.sin(f * 0.05 + i) * 0.2, b.z + Math.cos(f * 0.06 + i) * 0.4); g.scale.setScalar((0.9 + (i % 4) * 0.25) * Math.min(1, k * 1.3)); });
  sparkG.visible = S.spark > 0; if (S.spark > 0) { sparkG.position.set(-3.1, 1.2 + Math.sin(f * 1.3) * 0.2, -1.5 + Math.cos(f * 1.7) * 0.8); sparkG.rotation.set(f, f * 0.7, 0); }
  lampL.intensity = S.lampI; lampL.color.set(S.lampC || '#ffd9a0'); M.lampOn.color.set(S.lampC || '#ffe9b0');
  const flick = S.lampFlick ? (f % 6 < 2 ? 0.25 : 1) : 1; lampL.intensity = S.lampI * flick;
  waterU.t.value = f / 30;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}



const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
