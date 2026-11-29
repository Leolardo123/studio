// Partículas 2D em pixel art (billboards): fogo, fumaça, faíscas, brasas, explosão, poeira, vapor, respingo, neve, chuva, folhas,
// raio, onda de choque e brilho. Tudo é função do tempo (nada de física com estado), então render parcial e cache por cena continuam valendo.
// Uso: fxAt(f) devolve itens { type, at:[x,y,z], t, n, size, spread, rise, speed, color, seed, wind:[x,z], power, once } (ver references/retro.md).
//   contínuos (t em segundos, padrão f/FPS): fire smoke steam dust embers sparks snow rain2d leaves glow
//   de uma vez (t = progresso 0..1): explosion splash lightning shockwave   (dust e sparks aceitam once:true)
// Transparência por dither ordenado (sem ordenação de profundidade, com cara de console); brilhos usam mistura aditiva.
import * as THREE from './lib/three.module.js';

const CELL = 16, AT = 256, K = CELL / AT;
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const fract = (x) => x - Math.floor(x);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const uv = (cx, cy, cw = 1, ch = 1) => [cx * K, 1 - (cy + ch) * K, cw * K, ch * K];
const WHITE = [1, 1, 1];

/** Folha de sprites 256x256 (células de 16 px), desenhada pixel a pixel. */
function buildAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = AT; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const cell = (cx, cy, fn, w = 1, h = 1) => { for (let y = 0; y < CELL * h; y++) for (let x = 0; x < CELL * w; x++) { const col = fn(x, y); if (col) px(cx * CELL + x, cy * CELL + y, col); } };
  // linha 0: nuvens de fumaça (0-3) e de poeira (4-7); tons de cinza, tingidos por instância
  for (let k = 0; k < 8; k++) {
    const dusty = k >= 4, blobs = Array.from({ length: dusty ? 4 : 5 }, (_, i) => [3.5 + rnd(k * 9 + i) * 9, (dusty ? 7 : 4) + rnd(k * 9 + i + 3) * (dusty ? 5 : 8), 2.4 + rnd(k * 9 + i + 6) * (dusty ? 2.2 : 3)]);
    cell(k, 0, (x, y) => {
      let d = 9; for (const [bx, by, br] of blobs) d = Math.min(d, Math.hypot(x + 0.5 - bx, y + 0.5 - by) / br);
      if (d > 1) return null;
      const sh = clamp(0.95 - (y / 15) * 0.55 - (x / 15) * 0.12 + (d > 0.72 ? -0.12 : 0.06));
      const v = Math.round((Math.floor(sh * 4) / 4) * 255); return `rgb(${v},${v},${v})`;
    });
  }
  // linha 1: chamas. 0-3 chama cheia (núcleo claro), 4-7 línguas menores e mais vermelhas (chama "velha")
  const RAMP = ['#fff6c8', '#ffd23a', '#ff8a1e', '#e0421a', '#8a1a12'];
  for (let k = 0; k < 8; k++) {
    const small = k >= 4, lean = (rnd(k * 5 + 1) - 0.5) * 3, wob = rnd(k * 5 + 2) * 6.28;
    cell(k, 1, (x, y) => {
      const v = 1 - y / 15;                                          // 0 na base, 1 na ponta
      const w = (small ? 3.2 : 6.2) * Math.pow(Math.sin(Math.PI * clamp(v * 0.92 + 0.08)), 0.75) * (1 - v * 0.45);
      const cxm = 7.5 + lean * v + Math.sin(v * 5 + wob) * (small ? 1.2 : 0.9) * v;
      const d = Math.abs(x + 0.5 - cxm) / Math.max(w, 0.01);
      if (d > 1 || v > (small ? 0.72 : 0.98)) return null;
      const heat = clamp(1 - d * 0.75 - v * (small ? 1.25 : 0.85) + 0.18);
      return RAMP[Math.min(4, Math.floor((1 - heat) * 5 + (small ? 1 : 0)))];
    });
  }
  // linha 2: faísca, brasa, ponto, gota, flocos (2), folhas (2), estrela
  cell(0, 2, (x, y) => (x === 7 || y === 7) && Math.abs(x - 7) + Math.abs(y - 7) < 5 ? (Math.abs(x - 7) + Math.abs(y - 7) < 2 ? '#ffffff' : '#ffe27a') : null);
  cell(1, 2, (x, y) => Math.hypot(x - 7.5, y - 7.5) < 2.6 ? (Math.hypot(x - 7.5, y - 7.5) < 1.3 ? '#ffffff' : '#ffffff') : null);
  cell(2, 2, (x, y) => x >= 6 && x <= 9 && y >= 6 && y <= 9 ? '#ffffff' : null);
  cell(3, 2, (x, y) => x >= 7 && x <= 8 ? (y > 11 ? '#ffffff' : '#c8e0ff') : null);
  cell(4, 2, (x, y) => (x === 7 || y === 7 || Math.abs(x - 7) === Math.abs(y - 7)) && Math.max(Math.abs(x - 7), Math.abs(y - 7)) < 4 ? '#ffffff' : null);
  cell(5, 2, (x, y) => Math.hypot(x - 7.5, y - 7.5) < 2.2 ? '#ffffff' : null);
  cell(6, 2, (x, y) => { const d = Math.abs(x - 7.5) / 5 + Math.abs(y - 7.5) / 2.6; return d < 1 ? (y < 8 ? '#ffffff' : '#c8c8c8') : null; });
  cell(7, 2, (x, y) => { const d = Math.abs(x - 7.5) / 2.6 + Math.abs(y - 7.5) / 5; return d < 1 ? (x < 8 ? '#ffffff' : '#c8c8c8') : null; });
  cell(8, 2, (x, y) => { const a = Math.abs(x - 7.5), b = Math.abs(y - 7.5); return a * b < 2.2 && a < 7 && b < 7 ? '#ffffff' : null; });
  // linhas 3-4: anel (onda de choque, 32x32), brilho radial (32x32), coroa de respingo (4 quadros 16x16)
  cell(0, 3, (x, y) => { const d = Math.hypot(x - 15.5, y - 15.5); return d < 15.5 && d > 12.2 ? (d > 13.6 ? '#ffffff' : '#d0d0d0') : null; }, 2, 2);
  {
    const im = g.createImageData(32, 32);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5, a = Math.pow(clamp(1 - d), 1.7), q = Math.round(a * 5) / 5, i = (y * 32 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(q * 255); }
    g.putImageData(im, 2 * CELL, 3 * CELL);
  }
  for (let k = 0; k < 4; k++) cell(4 + k, 3, (x, y) => {
    const dx = x - 7.5, col = Math.round(dx / 2.5), cx = col * 2.5, top = 13 - (2 + k * 2.6) * (1 - Math.abs(col) * 0.22) - Math.abs(col) * 0.5;
    if (Math.abs(col) <= 2 + (k > 1 ? 1 : 0) && Math.abs(dx - cx) < 0.9 && y >= top && y < 14) return y < top + 2 ? '#ffffff' : '#bfe6ff';
    return y >= 14 && Math.abs(dx) < 4 + k * 1.2 ? '#e8f6ff' : null;
  });
  // linhas 5-10: 4 raios (32x96), em zigue-zague com ramos
  for (let k = 0; k < 4; k++) {
    const pts = []; let x = 15.5;
    for (let y = 0; y < 96; y++) { if (y % 7 === 0) x += (rnd(k * 31 + y) - 0.5) * 11; x = clamp(x, 6, 25); pts.push(x); }
    const br0 = 18 + Math.floor(rnd(k + 9) * 40), dir = rnd(k + 5) > 0.5 ? 1 : -1;
    cell(k * 2, 5, (xx, yy) => {
      const d = Math.abs(xx + 0.5 - pts[yy]);
      if (d < 1.1) return '#ffffff'; if (d < 2.3) return '#bcd4ff';
      if (yy > br0 && yy < br0 + 26 && Math.abs(xx + 0.5 - (pts[br0] + dir * (yy - br0) * 0.45)) < 0.9) return '#d8e6ff';
      return null;
    }, 2, 6);
  }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
  return { tex: t, canvas: c };
}

const FR = {
  puff: [0, 1, 2, 3].map((i) => uv(i, 0)), dust: [4, 5, 6, 7].map((i) => uv(i, 0)), flame: [0, 1, 2, 3].map((i) => uv(i, 1)), wisp: [4, 5, 6, 7].map((i) => uv(i, 1)),
  spark: uv(0, 2), ember: uv(1, 2), dot: uv(2, 2), drop: uv(3, 2), snow: [uv(4, 2), uv(5, 2)], leaf: [uv(6, 2), uv(7, 2)], star: uv(8, 2),
  ring: uv(0, 3, 2, 2), glow: uv(2, 3, 2, 2), crown: [4, 5, 6, 7].map((i) => uv(i, 3)), bolt: [0, 1, 2, 3].map((i) => uv(i * 2, 5, 2, 6)),
};
export const SPRITE_TYPES = ['fire', 'smoke', 'steam', 'dust', 'embers', 'sparks', 'explosion', 'splash', 'snow', 'rain2d', 'leaves', 'lightning', 'shockwave', 'glow'];

const VERT = `attribute vec3 iPos; attribute vec2 iSz; attribute vec4 iUV; attribute vec3 iCol; attribute vec3 iPar;
varying vec2 vUv; varying vec3 vCol; varying float vA;
#include <fog_pars_vertex>
void main(){
  vUv = iUV.xy + uv * iUV.zw; vCol = iCol; vA = iPar.x;
  float c = cos(iPar.y), s = sin(iPar.y);
  vec2 p = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * iSz;
  vec4 mvPosition;
  if (iPar.z > .5) mvPosition = viewMatrix * vec4(iPos + vec3(p.x, 0., p.y), 1.);
  else { mvPosition = viewMatrix * vec4(iPos, 1.); mvPosition.xy += p; }
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `uniform sampler2D map; varying vec2 vUv; varying vec3 vCol; varying float vA;
#include <fog_pars_fragment>
float B2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
void main(){
  vec4 t = texture2D(map, vUv); float a = t.a * vA;
  #ifdef ADD
    if (a < .02) discard; gl_FragColor = vec4(t.rgb * vCol * a, 1.);
  #else
    float th = B2(.5 * gl_FragCoord.xy) * .25 + B2(gl_FragCoord.xy);
    if (a <= th * .96 + .02) discard; gl_FragColor = vec4(t.rgb * vCol, 1.);
    #include <fog_fragment>
  #endif
}`;

function layer(scene, tex, max, add) {
  const base = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index; geo.setAttribute('position', base.getAttribute('position')); geo.setAttribute('uv', base.getAttribute('uv'));
  const A = { iPos: new Float32Array(max * 3), iSz: new Float32Array(max * 2), iUV: new Float32Array(max * 4), iCol: new Float32Array(max * 3), iPar: new Float32Array(max * 3) };
  for (const [k, n] of [['iPos', 3], ['iSz', 2], ['iUV', 4], ['iCol', 3], ['iPar', 3]]) { const at = new THREE.InstancedBufferAttribute(A[k], n); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, at); }
  const mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]), vertexShader: VERT, fragmentShader: FRAG, fog: !add, defines: add ? { ADD: 1 } : {},
    side: THREE.DoubleSide, transparent: !!add, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  mat.uniforms.map.value = tex;
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = add ? 6 : 5; scene.add(mesh);
  let n = 0;
  return {
    reset() { n = 0; },
    push(p, sx, sy, u, col, a = 1, rot = 0, flat = 0) {
      if (n >= max || a <= 0.02 || sx <= 0) return;
      A.iPos.set(p, n * 3); A.iSz[n * 2] = sx; A.iSz[n * 2 + 1] = sy; A.iUV.set(u, n * 4); A.iCol.set(col, n * 3); A.iPar[n * 3] = a; A.iPar[n * 3 + 1] = rot; A.iPar[n * 3 + 2] = flat; n++;
    },
    flush() { geo.instanceCount = n; mesh.visible = n > 0; for (const k of Object.keys(A)) geo.getAttribute(k).needsUpdate = true; },
  };
}

export function makeSprites(scene) {
  const { tex, canvas } = buildAtlas();
  const D = layer(scene, tex, 1600, false), G = layer(scene, tex, 240, true);
  const col = (x, d) => hex(Array.isArray(x.color) ? x.color[0] : x.color || d);
  const cols = (x, d) => (Array.isArray(x.color) ? x.color : x.color ? [x.color] : d).map(hex);
  const at = (x, cam) => x.at || [cam.position.x, 0, cam.position.z];
  const E = {
    smoke(x, t, cam, o = {}) {
      const P = at(x, cam), n = x.n ?? 14, S = x.size ?? 0.9, R = x.spread ?? 0.35, H = x.rise ?? 4, sp = x.speed ?? 0.35, w = x.wind || [0.5, 0], sd0 = (x.seed || 1) * 17;
      const c0 = col(x, o.c0 || '#34343c'), c1 = hex(o.c1 || '#8e8e9a'), op = (x.opacity ?? 0.9) * (x.power ?? 1);
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 3.1, ph = fract(t * sp * (0.75 + 0.5 * rnd(sd)) + rnd(sd + 1)), a = rnd(sd + 2) * 6.283, r = R * (0.3 + ph * 2.2) * Math.sqrt(rnd(sd + 3));
        const s = S * (0.45 + ph * 1.5) * (0.75 + 0.5 * rnd(sd + 4)), al = (ph < 0.08 ? ph / 0.08 : Math.pow(1 - ph, o.fade ?? 0.9)) * op;
        D.push([P[0] + Math.cos(a) * r + w[0] * ph * ph * H * 0.6, P[1] + ph * H, P[2] + Math.sin(a) * r + w[1] * ph * ph * H * 0.6], s, s, FR.puff[i % 4], mix3(c0, c1, ph), al, Math.floor(rnd(sd + 5) * 4) * 1.5708);
      }
    },
    steam(x, t, cam) { E.smoke({ rise: 2.2, speed: 0.7, size: 0.5, ...x }, t, cam, { c0: '#dfe8f2', c1: '#ffffff', fade: 1.8 }); },
    dust(x, t, cam) {
      const P = at(x, cam), n = x.n ?? 12, S = x.size ?? 0.7, R = x.spread ?? 1.6, H = x.rise ?? 0.7, sp = x.speed ?? 0.5, sd0 = (x.seed || 1) * 13, c0 = col(x, '#b89a6a'), c1 = mix3(c0, WHITE, 0.35);
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 2.7, ph = x.once ? clamp(t) : fract(t * sp * (0.7 + 0.6 * rnd(sd)) + rnd(sd + 1)), a = rnd(sd + 2) * 6.283, r = R * (0.15 + easeOut(ph) * 0.85) * (0.5 + 0.5 * rnd(sd + 3));
        const s = S * (0.5 + ph * 1.1) * (0.7 + 0.6 * rnd(sd + 4));
        D.push([P[0] + Math.cos(a) * r, P[1] + 0.12 + ph * H * (0.4 + rnd(sd + 5)), P[2] + Math.sin(a) * r], s, s * 0.8, FR.dust[i % 4], mix3(c0, c1, ph), (1 - ph) * (x.opacity ?? 0.85), 0);
      }
    },
    embers(x, t, cam) {
      const P = at(x, cam), n = x.n ?? 10, S = x.size ?? 0.07, R = x.spread ?? 0.6, H = x.rise ?? 3, sp = x.speed ?? 0.3, sd0 = (x.seed || 1) * 23, C = cols(x, ['#ffe27a', '#ff8a1e', '#e0421a']);
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 4.3, ph = fract(t * sp * (0.6 + 0.8 * rnd(sd)) + rnd(sd + 1)), a = rnd(sd + 2) * 6.283, r = R * rnd(sd + 3);
        D.push([P[0] + Math.cos(a) * r + Math.sin(t * 2 + sd) * 0.18 * ph, P[1] + ph * H, P[2] + Math.sin(a) * r + Math.cos(t * 1.7 + sd) * 0.18 * ph], S, S, FR.dot, C[Math.min(C.length - 1, Math.floor(ph * C.length))], ph > 0.75 ? (1 - ph) / 0.25 : 1);
      }
    },
    sparks(x, t, cam) {
      const P = at(x, cam), n = x.n ?? 14, S = x.size ?? 0.09, V = x.speed ?? 3.2, life = x.life ?? 0.7, sd0 = (x.seed || 1) * 29, C = cols(x, ['#ffffff', '#ffe27a', '#ff9a2a']);
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 5.9, ph = x.once ? clamp(t) : fract(t / life * (0.7 + 0.6 * rnd(sd)) + rnd(sd + 1)), tt = ph * life, a = rnd(sd + 2) * 6.283, up = 0.35 + rnd(sd + 3) * 0.65, v = V * (0.4 + 0.6 * rnd(sd + 4)), h = Math.sqrt(1 - up * up) * (x.spread ?? 1);
        D.push([P[0] + Math.cos(a) * h * v * tt, Math.max(0.02, P[1] + up * v * tt - 4.9 * tt * tt), P[2] + Math.sin(a) * h * v * tt], S * (1 - ph * 0.5), S * (1 - ph * 0.5), i % 3 ? FR.dot : FR.spark, C[i % C.length], ph > 0.7 ? (1 - ph) / 0.3 : 1);
      }
    },
    fire(x, t, cam) {
      const P = at(x, cam), n = x.n ?? 16, S = x.size ?? 0.8, R = x.spread ?? 0.45, H = x.rise ?? 1.5, sp = x.speed ?? 1, pw = x.power ?? 1, sd0 = (x.seed || 1) * 11, fl = Math.floor(t * 9);
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 3.7, ph = fract(t * sp * (0.7 + 0.6 * rnd(sd)) + rnd(sd + 1)), a = rnd(sd + 2) * 6.283, r = R * Math.sqrt(rnd(sd + 3)) * (1 - ph * 0.65);
        const s = S * (1 - ph * 0.7) * (0.7 + 0.6 * rnd(sd + 4)) * pw, set = ph < 0.5 ? FR.flame : FR.wisp;
        D.push([P[0] + Math.cos(a) * r + Math.sin(t * 3 + sd) * 0.06 * ph, P[1] + s * 0.55 + ph * H * pw, P[2] + Math.sin(a) * r], s, s * 1.35, set[Math.floor(rnd(sd + 5 + fl) * 4)], WHITE, ph > 0.85 ? (1 - ph) / 0.15 : 1);
      }
      G.push([P[0], P[1] + H * 0.35, P[2]], S * 3.6 * pw, S * 3.6 * pw, FR.glow, hex('#ff8a2a'), 0.32 * pw * (0.85 + 0.15 * Math.sin(t * 17 + sd0)));
      if (x.smoke !== false) E.smoke({ at: [P[0], P[1] + H * 0.9 * pw, P[2]], n: Math.ceil(n * 0.5), size: S * 1.1 * pw, rise: H * 2.6, spread: R * 0.7, seed: (x.seed || 1) + 50, wind: x.wind, speed: 0.4 * sp, color: x.smokeColor }, t, cam);
      if (x.embers !== false) E.embers({ at: [P[0], P[1] + H * 0.5, P[2]], n: Math.ceil(n * 0.4), rise: H * 2.4, spread: R * 1.3, seed: (x.seed || 1) + 80 }, t, cam);
    },
    explosion(x, t, cam) {
      const P = at(x, cam), S = x.size ?? 1.2, n = x.n ?? 18, sd0 = (x.seed || 1) * 37; t = clamp(t);
      if (t < 0.3) G.push([P[0], P[1] + S * 0.6, P[2]], S * (3 + 9 * t), S * (3 + 9 * t), FR.glow, hex('#fff0c0'), 1 - t / 0.3);
      const c = t < 0.2 ? hex('#fff0b0') : t < 0.42 ? hex('#ffa030') : t < 0.62 ? hex('#c84818') : hex('#3a3438'), e = easeOut(t);
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 2.3, a = rnd(sd) * 6.283, up = rnd(sd + 1), h = Math.sqrt(1 - up * up * 0.8), r = S * (0.25 + 1.7 * e) * (0.5 + 0.5 * rnd(sd + 2)), s = S * (1.25 - t * 0.5) * (0.6 + 0.6 * rnd(sd + 3));
        D.push([P[0] + Math.cos(a) * h * r, P[1] + S * 0.3 + up * r * 1.1 + t * t * S * 1.6, P[2] + Math.sin(a) * h * r], s, s, FR.puff[i % 4], c, t < 0.75 ? 1 : (1 - t) / 0.25, Math.floor(rnd(sd + 4) * 4) * 1.5708);
      }
      E.sparks({ at: [P[0], P[1] + S * 0.4, P[2]], n: Math.ceil(n * 0.9), speed: 5 * S, life: 1.1, once: true, seed: (x.seed || 1) + 3, size: 0.1 * S }, t, cam);
      D.push([P[0], P[1] + 0.05, P[2]], S * (1 + 8 * e), S * (1 + 8 * e), FR.ring, hex(x.ringColor || '#ffe6b0'), (1 - t) * 0.9, 0, 1);
      if (x.dust !== false) E.dust({ at: P, n: 10, spread: S * 3.2, size: S * 0.9, once: true, seed: (x.seed || 1) + 7, color: x.dustColor }, t, cam);
    },
    splash(x, t, cam) {
      const P = at(x, cam), S = x.size ?? 0.6, n = x.n ?? 12, sd0 = (x.seed || 1) * 41, c = col(x, '#bfe6ff'); t = clamp(t);
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 3.3, a = rnd(sd) * 6.283, v = (1.6 + rnd(sd + 1) * 1.8) * S * 2, tt = t * 0.9, h = 0.4 + rnd(sd + 2) * 0.5;
        D.push([P[0] + Math.cos(a) * h * v * tt, Math.max(0.02, P[1] + v * tt - 4.9 * tt * tt), P[2] + Math.sin(a) * h * v * tt], 0.08 * S * 1.6, 0.08 * S * 1.6, FR.dot, c, 1 - t * 0.7);
      }
      if (t < 0.6) D.push([P[0], P[1] + S * 0.45, P[2]], S * 1.4, S * 0.9, FR.crown[Math.min(3, Math.floor(t / 0.6 * 4))], WHITE, 1);
      D.push([P[0], P[1] + 0.04, P[2]], S * (1 + 5 * easeOut(t)), S * (1 + 5 * easeOut(t)), FR.ring, c, (1 - t) * 0.8, 0, 1);
    },
    fall(x, t, cam, kind) {   // neve, chuva e folhas: caixa de partículas em volta de `at` (ou da câmera)
      const P = at(x, cam), R = x.spread ?? 16, H = x.rise ?? 9, sd0 = (x.seed || 1) * 53, w = x.wind || (kind === 'rain2d' ? [0.6, 0] : [0.35, 0.1]);
      const n = x.n ?? (kind === 'rain2d' ? 90 : kind === 'snow' ? 70 : 24), sp = x.speed ?? (kind === 'rain2d' ? 1.5 : kind === 'snow' ? 0.22 : 0.3), S = x.size ?? (kind === 'rain2d' ? 0.05 : kind === 'snow' ? 0.09 : 0.2);
      const C = cols(x, kind === 'leaves' ? ['#d9902a', '#b8552a', '#8a9a3a'] : kind === 'snow' ? ['#ffffff'] : ['#bcd8ff']), tilt = kind === 'rain2d' ? Math.atan2(w[0] * 0.25, 1) : 0;
      for (let i = 0; i < n; i++) {
        const sd = sd0 + i * 1.9, ph = fract(t * sp * (0.8 + 0.4 * rnd(sd)) + rnd(sd + 1)), sway = kind === 'rain2d' ? 0 : Math.sin(t * (1 + rnd(sd + 4)) + sd) * (kind === 'leaves' ? 0.6 : 0.25);
        const p = [P[0] + (rnd(sd + 2) - 0.5) * R + w[0] * ph * H * 0.5 + sway, P[1] + (1 - ph) * H, P[2] + (rnd(sd + 3) - 0.5) * R + w[1] * ph * H * 0.5];
        if (kind === 'rain2d') D.push(p, S, S * 9, FR.drop, C[0], x.opacity ?? 0.7, -tilt);
        else if (kind === 'snow') D.push(p, S * (0.7 + rnd(sd + 5)), S * (0.7 + rnd(sd + 5)), FR.snow[i % 2], C[0], 1);
        else D.push(p, S, S, FR.leaf[Math.floor(t * 4 + i) % 2], C[i % C.length], 1, Math.floor(t * 3 + rnd(sd + 6) * 4) * 0.7854);
      }
    },
    snow(x, t, cam) { E.fall(x, t, cam, 'snow'); }, rain2d(x, t, cam) { E.fall(x, t, cam, 'rain2d'); }, leaves(x, t, cam) { E.fall(x, t, cam, 'leaves'); },
    lightning(x, t, cam) {
      const P = at(x, cam), H = x.h ?? 10, k = Math.floor(rnd((x.seed || 1) * 7) * 4), c = col(x, '#dfe9ff'); t = clamp(t);
      const on = t < 0.12 || (t < 0.55 && Math.floor(t * 14) % 2 === 0);
      if (on) { G.push([P[0], P[1] + H / 2, P[2]], H / 3, H, FR.bolt[k], c, 1); G.push([P[0], P[1] + H / 2, P[2]], H / 3 * 1.02, H, FR.bolt[k], c, 0.8); }
      G.push([P[0], P[1] + 0.3, P[2]], H * 0.7, H * 0.7, FR.glow, c, (on ? 0.7 : 0.25) * (1 - t));
      G.push([P[0], P[1] + H, P[2]], H * 1.4, H * 0.7, FR.glow, c, (on ? 0.5 : 0.15) * (1 - t));
    },
    shockwave(x, t, cam) { const P = at(x, cam), S = x.size ?? 1, R = x.spread ?? 7; t = clamp(t); const s = S * (0.4 + R * easeOut(t)); D.push([P[0], P[1] + 0.05, P[2]], s, s, FR.ring, col(x, '#ffffff'), (1 - t) * (x.opacity ?? 1), 0, x.upright ? 0 : 1); },
    glow(x, t, cam) { const P = at(x, cam), S = x.size ?? 2; G.push(P, S, S, FR.glow, col(x, '#ffd98a'), (x.opacity ?? 0.5) * (x.pulse ? 0.8 + 0.2 * Math.sin(t * (x.pulse === true ? 4 : x.pulse)) : 1)); },
  };
  return {
    has: (type) => type in E && type !== 'fall',
    /** list = itens de fxAt (só os tipos de sprite); tsec = tempo do quadro em segundos (já "em degraus", se o motor quiser). */
    draw(list, tsec, camera) {
      D.reset(); G.reset();
      for (const x of list || []) { const fn = E[x.type]; if (fn && x.type !== 'fall') fn(x, x.t ?? tsec, camera); }
      D.flush(); G.flush();
    },
    canvas,
  };
}
