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
const DECK = 0; // chão do outback (cartões ficam em y = 0); interiores em y = 100
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, glint: { value: new THREE.Color() } };
// materiais extras
M.sand = texM(P.dirt(7), 30, 30, '#e3b878'); M.road = texM(P.dirt(11), 4, 40, '#c99a62');
M.wheat = toon({ color: '#e2b84a' }); M.wheatHead = toon({ color: '#f1cf63' });
M.gum = toon({ color: '#7b9255' }); M.gumTrunk = toon({ color: '#c9bba5' }); M.redHill = toon({ color: '#b5603a' }); M.redHill2 = toon({ color: '#a05434' });
M.tin = toon({ color: '#aeb6bb' }); M.wall = toon({ color: '#dccaa2' }); M.khaki = toon({ color: '#7f8148' }); M.khakiD = toon({ color: '#5b5d33' });
M.tyre = toon({ color: '#26262a' }); M.glass = toon({ color: '#9ec3d6' }); M.crate = texM(P.planks(3), 1, 1, '#a58558'); M.metal = toon({ color: '#434a52' }); M.metalL = toon({ color: '#7d868f' });
M.emuB = toon({ color: '#8c7358' }); M.emuD = toon({ color: '#5d4a38' }); M.emuNeck = toon({ color: '#7a8aa0' }); M.beak = toon({ color: '#d9b36a' }); M.eye = toon({ color: '#16131a' }); M.eyeW = toon({ color: '#ffd45a' });
M.leg = toon({ color: '#c7a98a' }); M.gold = toon({ color: '#e8b53a' }); M.red2 = toon({ color: '#b8282b' }); M.wood2 = toon({ color: '#8a6238' });
M.paper = toon({ color: '#f1e6c9' }); M.desk = texM(P.planks(3), 1, 1, '#a07a50'); M.floorM = texM(P.planks(5), 1, 1, '#9b8a78'); M.wallM = texM(P.plaster(18, 28), 1, 1); M.ceilM = toon({ color: '#66717c' });
M.lampOn = new THREE.MeshBasicMaterial({ color: '#ffe9b0' }); M.hatM = toon({ color: '#7b6b3a' });
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return P.tex(c); };
const textBoard = (lines, bg = '#f3e9cf', fg = '#1b1b24', accent = '#b8282b') => canvasTex(640, 420, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a6a4a'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
  g.textAlign = 'center'; const n = lines.length;
  lines.forEach((l, i) => { const big = l.big; g.font = `bold ${big ? 110 : 56}px sans-serif`; g.fillStyle = l.c || (big ? accent : fg); g.fillText(l.t, w / 2, 90 + i * (h - 130) / Math.max(1, n - 1) * (n > 1 ? 1 : 0) + (n === 1 ? 130 : 0)); });
});
// chão, estrada e colinas vermelhas
const ground = add(new THREE.PlaneGeometry(1600, 1600), M.sand, 0, 0, 0, world, { cast: false }); ground.rotation.x = -Math.PI / 2;
const road = add(new THREE.PlaneGeometry(900, 7), M.road, 0, 0.02, 9, world, { cast: false }); road.rotation.x = -Math.PI / 2;
{ const r = P.rng(5); for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = 240 + r() * 220; const h = add(new THREE.SphereGeometry(45 + r() * 50, 18, 10), i % 2 ? M.redHill : M.redHill2, Math.cos(a) * d, -10, Math.sin(a) * d - 80, world, { cast: false }); h.scale.y = 0.45 + r() * 0.3; } }
// árvores (eucaliptos)
{ const r = P.rng(21); for (let i = 0; i < 16; i++) { const x = (r() - 0.5) * 140, z = -48 - r() * 40;
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); add(new THREE.CylinderGeometry(0.22, 0.34, 4.2, 6), M.gumTrunk, 0, 2.1, 0, g).rotation.z = 0.07;
  for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(1.8 + r(), 8, 6), M.gum, (k - 1) * 1.5, 4.8 + (k % 2) * 0.8, (r() - 0.5) * 1.2, g).scale.y = 0.65; } }
// campo de trigo (instanciado) -- x:-26..26, z:-34..3
const WN = 5200; const wheatGeo = new THREE.BoxGeometry(0.045, 1, 0.045); wheatGeo.translate(0, 0.5, 0);
const wheatI = new THREE.InstancedMesh(wheatGeo, M.wheat, WN); wheatI.castShadow = false; wheatI.receiveShadow = true; wheatI.userData.ndSkip = true; world.add(wheatI);
const wheatPos = []; { const r = P.rng(33); for (let i = 0; i < WN; i++) { wheatPos.push({ x: -26 + r() * 52, z: -34 + r() * 37, h: 0.85 + r() * 0.5, rz: r() * 6.28, k: r() }); wheatI.setColorAt(i, new THREE.Color().setHSL(0.115 + r() * 0.02, 0.62, 0.5 + r() * 0.12)); } }
const dummy = new THREE.Object3D();
// cerca
for (let x = -30; x <= 30; x += 3) add(tbox(0.14, 1.1, 0.14, 1), M.wood2, x, 0.55, 4.0, world);
for (const y of [0.45, 0.85]) add(tbox(60, 0.05, 0.05, 1), M.metalL, 0, y, 4.0, world, { cast: false });
// casa da fazenda
const hut = new THREE.Group(); hut.position.set(-27, 0, -9); hut.rotation.y = 0.5; world.add(hut);
add(tbox(7, 3.2, 5, 2), M.wall, 0, 1.6, 0, hut);
for (const s of [-1, 1]) { const rf = add(tbox(4.6, 0.18, 6, 2), M.tin, s * 2.0, 3.8, 0, hut); rf.rotation.z = -s * 0.5; }
add(box(1, 2, 0.12), M.wood2, 1, 1, 2.52, hut); add(box(0.9, 0.9, 0.1), M.glass, -1.8, 1.8, 2.52, hut); add(tbox(0.7, 1.6, 0.7, 1), M.wall, -2.4, 4.4, 0, hut);
add(tbox(6, 0.2, 2, 1), M.wood2, 0, 0.1, 3.6, hut);
// placa da estrada
const sign = new THREE.Group(); sign.position.set(11, 0, 13); world.add(sign);
add(tbox(0.2, 3.2, 0.2, 1), M.wood2, -2, 1.6, 0, sign); add(tbox(0.2, 3.2, 0.2, 1), M.wood2, 2, 1.6, 0, sign);
add(new THREE.PlaneGeometry(5.0, 1.8), new THREE.MeshToonMaterial({ gradientMap: grad, map: canvasTex(1000, 360, (g, w, h) => { g.fillStyle = '#6b4a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1e2b0'; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#3a2a1a'; g.textAlign = 'center'; g.font = 'bold 118px sans-serif'; g.fillText('AUSTRÁLIA', w / 2, 140); g.fillText('OCIDENTAL', w / 2, 290); }), side: THREE.DoubleSide }), 0, 2.5, 0.12, sign);
// caixas de munição
const crates = new THREE.Group(); crates.position.set(6, 0, 7.0); world.add(crates);
for (const [x, y, z] of [[0, 0.3, 0], [0.7, 0.3, 0.1], [1.4, 0.3, 0], [0.35, 0.9, 0.05], [1.05, 0.9, 0.05], [0.7, 1.5, 0.05]]) add(tbox(0.65, 0.6, 0.6, 0.6), M.crate, x, y, z, crates);
add(new THREE.PlaneGeometry(1.5, 0.7), new THREE.MeshToonMaterial({ gradientMap: grad, map: canvasTex(600, 280, (g, w, h) => { g.fillStyle = '#d7c490'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a1f1f'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#7a1f1f'; g.textAlign = 'center'; g.font = 'bold 110px sans-serif'; g.fillText('10.000', w / 2, 130); g.font = 'bold 66px sans-serif'; g.fillText('BALAS', w / 2, 225); }) }), 0.7, 1.15, 0.33, crates);
// metralhadora Lewis (modelo grande para close-ups)
const makeGun = () => { const g = new THREE.Group();
  for (const [x, z] of [[-0.35, -0.2], [0.35, -0.2], [0, 0.45]]) { const l = add(new THREE.CylinderGeometry(0.03, 0.04, 0.85, 6), M.metal, x * 0.6, 0.38, z * 0.6, g); l.rotation.set(z > 0 ? -0.5 : 0.25, 0, -x * 0.9); }
  add(tbox(0.18, 0.2, 1.0, 0.5), M.metal, 0, 0.86, 0, g);
  const jacket = add(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 10), M.metalL, 0, 0.9, 0.9, g); jacket.rotation.x = Math.PI / 2;
  const bar = add(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), M.metal, 0, 0.9, 1.65, g); bar.rotation.x = Math.PI / 2;
  const drum = add(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 16), M.metalL, 0, 1.12, 0.1, g);
  add(tbox(0.12, 0.28, 0.12, 0.4), M.wood2, 0, 0.72, -0.62, g); add(tbox(0.1, 0.1, 0.5, 0.4), M.wood2, 0, 0.78, -0.45, g);
  return g; };
const guns = [makeGun(), makeGun()]; guns.forEach((g) => world.add(g));
// caminhões
const makeTruck = () => { const g = new THREE.Group();
  add(tbox(4.2, 0.3, 2.1, 1), M.khakiD, -0.6, 1.0, 0, g);                   // caçamba
  for (const z of [-1.05, 1.05]) add(tbox(4.2, 0.5, 0.1, 1), M.khaki, -0.6, 1.32, z, g);
  add(tbox(0.1, 0.5, 2.1, 1), M.khaki, -2.7, 1.32, 0, g);
  add(tbox(1.5, 1.5, 2.0, 1), M.khaki, 1.9, 1.7, 0, g); add(tbox(1.0, 0.6, 1.8, 1), M.glass, 2.35, 2.1, 0, g);
  add(tbox(1.4, 0.8, 1.9, 1), M.khakiD, 3.1, 1.2, 0, g);
  const wheels = [];
  for (const [x, z] of [[-1.8, 1.1], [-1.8, -1.1], [2.4, 1.1], [2.4, -1.1]]) { const w = add(new THREE.CylinderGeometry(0.55, 0.55, 0.38, 14), M.tyre, x, 0.55, z, g); w.rotation.x = Math.PI / 2; wheels.push(w); }
  g.userData.wheels = wheels; return g; };
const trucks = [makeTruck(), makeTruck()]; trucks.forEach((t) => world.add(t));
// emas (3D)
const makeEmu = () => { const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const bd = add(new THREE.SphereGeometry(0.5, 12, 9), M.emuB, 0, 1.0, 0, body); bd.scale.set(0.95, 0.9, 1.5);
  add(new THREE.SphereGeometry(0.4, 10, 8), M.emuD, 0, 0.98, -0.62, body).scale.set(1, 0.9, 1.1);
  const neckG = new THREE.Group(); neckG.position.set(0, 1.12, 0.62); body.add(neckG);
  const nk = add(new THREE.CylinderGeometry(0.075, 0.1, 0.95, 7), M.emuNeck, 0, 0.45, 0.12, neckG); nk.rotation.x = 0.22;
  const head = new THREE.Group(); head.position.set(0, 0.92, 0.22); neckG.add(head);
  add(new THREE.SphereGeometry(0.13, 10, 8), M.emuNeck, 0, 0, 0.02, head).scale.set(1, 1, 1.15);
  const bk = add(new THREE.ConeGeometry(0.06, 0.2, 6), M.beak, 0, -0.02, 0.2, head); bk.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.045, 8, 6), M.eyeW, s * 0.1, 0.04, 0.07, head); add(new THREE.SphereGeometry(0.025, 6, 4), M.eye, s * 0.125, 0.04, 0.085, head); }
  const hat = new THREE.Group(); hat.position.set(0, 0.1, 0.0); head.add(hat); hat.visible = false;
  add(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 14), M.hatM, 0, 0, 0, hat); add(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 12), M.hatM, 0, 0.08, 0, hat); hat.scale.setScalar(0.62);
  const legs = []; for (const s of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(s * 0.2, 0.78, -0.05); body.add(lg);
    add(new THREE.CylinderGeometry(0.045, 0.05, 0.8, 6), M.leg, 0, -0.4, 0, lg); add(tbox(0.16, 0.05, 0.3, 0.5), M.leg, 0, -0.8, 0.1, lg); legs.push(lg); }
  g.userData = { body, neckG, head, hat, legs }; return g; };
const emus = []; for (let i = 0; i < 40; i++) { const e = makeEmu(); e.visible = false; world.add(e); emus.push(e); }
// pódio final + medalha
const podium = new THREE.Group(); podium.position.set(0, 0, 0); world.add(podium); podium.visible = false;
add(tbox(3.2, 0.9, 2.4, 1), M.metalL, 0, 0.45, 0, podium); add(tbox(1.4, 0.5, 2.0, 1), M.gold, 0, 1.15, 0, podium); add(tbox(1.2, 0.3, 2.2, 1), M.red2, -2.0, 0.15, 0, podium).visible = false;
const medal = add(new THREE.TorusGeometry(0.2, 0.05, 6, 14), M.gold, 0, 2.2, 0.5, world); medal.visible = false;
// poster/cavalete para relatório
const easel = new THREE.Group(); easel.position.set(0, 0, 8); world.add(easel);
for (const [x, z] of [[-0.9, -0.2], [0.9, -0.2], [0, -0.8]]) { const l = add(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 6), M.wood2, x, 1.2, z, easel); l.rotation.set(z < -0.5 ? 0.25 : 0.05, 0, -x * 0.12); }
const boardTex = { a: textBoard([{ t: 'RELATÓRIO', c: '#3a2a1a' }, { t: '986', big: true }, { t: 'EMAS', c: '#3a2a1a' }]), b: textBoard([{ t: '9.860 BALAS', c: '#3a2a1a' }, { t: '÷ 986 EMAS', c: '#3a2a1a' }, { t: '≈ 10 POR EMA', big: false, c: '#b8282b' }]), c: textBoard([{ t: 'DEZEMBRO', c: '#3a2a1a' }, { t: '1932', big: true }, { t: 'FIM DA OPERAÇÃO', c: '#3a2a1a' }]) };
const boardMat = new THREE.MeshToonMaterial({ gradientMap: grad, map: boardTex.a });
const board = add(new THREE.PlaneGeometry(2.1, 1.4), boardMat, 0, 1.8, 0.12, easel); board.userData.noInk = true;
// nuvens
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 10; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }
// escritório do governo, centro x = 500, y = 100
const IX = 500, IY = 100;
const office = new THREE.Group(); office.position.set(IX, IY, 0); world.add(office);
add(tbox(10, 0.3, 10, 2), M.floorM, 0, -0.15, 0, office); add(tbox(10, 0.3, 10, 2), M.ceilM, 0, 4.5, 0, office);
add(tbox(0.3, 5, 10, 2), M.wallM, -5, 2.3, 0, office); add(tbox(0.3, 5, 10, 2), M.wallM, 5, 2.3, 0, office);
add(tbox(10, 5, 0.3, 2), M.wallM, 0, 2.3, -5, office); add(tbox(10, 5, 0.3, 2), M.wallM, 0, 2.3, 6, office);
add(tbox(5.4, 0.22, 2.2, 1.2), M.desk, 0, 0.98, -2.4, office); for (const [x, z] of [[-2.5, -1.4], [2.5, -1.4], [-2.5, -3.4], [2.5, -3.4]]) add(tbox(0.2, 0.95, 0.2, 1), M.wood2, x, 0.47, z, office);
const paperOff = add(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshToonMaterial({ gradientMap: grad, map: textBoard([{ t: 'SOCORRO!', big: true }, { t: 'EMAS NO TRIGO', c: '#3a2a1a' }]) }), 0.0, 1.13, -1.7, office); paperOff.rotation.x = -1.5; paperOff.scale.set(0.6, 0.6, 1);
const paperOff2 = add(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshToonMaterial({ gradientMap: grad, map: textBoard([{ t: 'RELATÓRIO DO MAJOR', c: '#3a2a1a' }, { t: '986 ?', big: true }, { t: 'E SE FOSSEM MENOS?', c: '#3a2a1a' }]) }), 0.0, 1.13, -1.7, office); paperOff2.rotation.x = -1.5; paperOff2.scale.set(0.6, 0.6, 1);
for (let i = 0; i < 4; i++) add(tbox(1.6, 3.4, 0.5, 1), M.crate, -3.4 + i * 2.3, 1.7, -4.7, office);
const lampO = add(new THREE.SphereGeometry(0.3, 10, 8), M.lampOn, 0, 3.4, -1, office, { cast: false });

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
  
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

const _c = new THREE.Color();
function worldState(S, f) {
  // trigo (pisoteado por uma frente que anda em x)
  for (let i = 0; i < WN; i++) { const w = wheatPos[i];
    const flat = S.trample > 0 ? THREE.MathUtils.smoothstep(w.x - S.trampleX, -2.5, 2.5) * Math.min(1, S.trample * (0.45 + 0.55 * w.k)) * 0 + (w.x > S.trampleX ? 1 : 0) * S.trample * (0.35 + 0.65 * w.k) : 0;
    const eaten = S.eat ? Math.max(0, w.k - 0.55) * 1.2 : 0;
    const h = w.h * (1 - 0.88 * Math.min(1, flat) - 0.5 * eaten);
    dummy.position.set(w.x, 0, w.z); dummy.rotation.set(flat > 0.4 ? 1.1 * flat * Math.sin(w.rz) : Math.sin(f * 0.05 + w.x * 0.5) * 0.04, w.rz, flat > 0.4 ? 1.2 * flat * Math.cos(w.rz) : 0); dummy.scale.set(1, Math.max(0.1, h), 1); dummy.updateMatrix(); wheatI.setMatrixAt(i, dummy.matrix); }
  wheatI.instanceMatrix.needsUpdate = true;
  // caminhões
  trucks.forEach((t, i) => { const d = S.trucks[i]; t.visible = !!d; if (d) { t.position.set(d[0], 0 + Math.sin(f * 0.6 + i) * 0.015, d[1]); t.rotation.y = d[2]; t.userData.wheels.forEach((w) => { w.rotation.z = -(d[0] * 1.8); }); } });
  guns.forEach((g, i) => { const d = S.guns[i]; g.visible = !!d; if (d) { g.position.set(d[0], d[1], d[2]); g.rotation.y = d[3]; g.scale.setScalar(d[4]); } });
  crates.visible = S.crates;
  // emas
  emus.forEach((e, i) => { const d = S.emus[i]; e.visible = !!d; if (!d) return; const u = e.userData;
    e.position.set(d.x, d.y || 0, d.z); e.rotation.set(0, d.ry, 0); e.scale.setScalar(d.s || 1);
    const ph = d.ph || 0, run = d.run || 0;
    u.legs[0].rotation.x = Math.sin(ph) * 0.95 * run; u.legs[1].rotation.x = -Math.sin(ph) * 0.95 * run;
    u.body.position.y = Math.abs(Math.sin(ph)) * 0.12 * run + Math.sin(f * 0.07 + i) * 0.01; u.body.rotation.x = run * 0.12;
    u.neckG.rotation.x = (d.neck ?? 0) - run * 0.15; u.neckG.rotation.y = d.look || 0; u.head.rotation.z = d.tilt || 0; u.head.rotation.x = (d.headX || 0) + Math.sin(ph * 2) * 0.15 * run;
    u.hat.visible = !!d.hat; u.hat.rotation.z = d.hatTilt || 0.15; });
  podium.visible = !!S.podium; medal.visible = !!S.medal; if (S.medal) medal.position.set(S.medal[0], S.medal[1], S.medal[2]);
  easel.visible = !!S.board; if (S.board) { easel.position.set(S.board[0], 0, S.board[1]); boardMat.map = boardTex[S.board[2]]; boardMat.needsUpdate = true; }
  paperOff.visible = S.paper === 'a'; paperOff2.visible = S.paper === 'b';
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
