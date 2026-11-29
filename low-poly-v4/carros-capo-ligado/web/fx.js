// EFEITOS do motor low-poly-v4.
// FX3D (modelos.js usa): flow() = fluxo de partículas ao longo de um caminho (ar, combustível, gás quente, fumaça), flame() = chama de escape em cones aditivos, puffs() = nuvens/fumaça de blocos esféricos.
// SCREEN: post (dither Bayer leve + quantização, no quadro 360x640) e glow (bloom + vinheta, em 1080x1920).
import * as THREE from './lib/three.module.js';
import { spriteDisc } from './tex.js';
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// flow(path:[Vector3...], {n, speed, spread, colors:[[t,hex]...], size, loop, pointsPerSec}) -> Points com userData.update(t)
// Cada partícula anda pelo caminho com velocidade `speed` (unid/s), deslocamento lateral fixo `spread` e cor dada pela posição t (0..1) no caminho (gradiente).
export function flow(path, o = {}) {
  const n = o.n || 300, curve = new THREE.CatmullRomCurve3(path, false, 'centripetal'), len = curve.getLength();
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stops = (o.colors || [[0, 0x8fd4ff], [1, 0xffffff]]).map(([p, c]) => [p, new THREE.Color(c)]), tmp = new THREE.Color();
  const mat = new THREE.PointsMaterial({ size: o.size || 3, sizeAttenuation: false, vertexColors: true, map: o.round ? spriteDisc() : null, transparent: true, depthWrite: false, alphaTest: 0.05 });
  const pts = new THREE.Points(geo, mat), sp = o.spread || 0.3, v = new THREE.Vector3(), off = Array.from({ length: n }, (_, i) => [hash(i, 1) - 0.5, hash(i, 2) - 0.5, hash(i, 3), hash(i, 4)]);
  pts.frustumCulled = false;
  pts.userData.update = (t, p = {}) => {
    const spd = (o.speed || 3) * (p.flowSpeed ?? 1);
    for (let i = 0; i < n; i++) {
      const u = (off[i][2] + t * spd / len * (0.7 + off[i][3] * 0.6)) % 1, c = curve.getPointAt(u);
      const k = o.taper ? o.taper(u) : 1;
      v.set(c.x + off[i][0] * sp * k, c.y + off[i][1] * sp * k, c.z + (off[i][3] - 0.5) * sp * k * (o.flat ? 0.2 : 1)); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      let a = stops[0], b = stops[stops.length - 1]; for (let s = 0; s < stops.length - 1; s++) if (u >= stops[s][0] && u <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; }
      tmp.copy(a[1]).lerp(b[1], b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0])))); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  pts.userData.update(0); return pts;
}
// flame(len, r, {core, mid, out}) -> Group: 3 cones aditivos empilhados que "tremem" (escala em y com ruído a ~12 Hz); y negativo = abaixo da origem.
export function flame(len = 4, r = 0.5, o = {}) {
  const g = new THREE.Group(), cols = [o.out ?? 0xff6a1a, o.mid ?? 0xffb030, o.core ?? 0xfff3b0], cones = cols.map((c, i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r * (1 - i * 0.3), len * (1 - i * 0.22), 10, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 - i * 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = Math.PI; m.position.y = -len * (1 - i * 0.22) / 2; g.add(m); return m; });
  g.userData.update = (t, p = {}) => { const th = p.thrust ?? 1; cones.forEach((m, i) => { const sy = th * (1 + 0.12 * Math.sin(t * 75 + i * 2) + 0.06 * Math.sin(t * 31)); m.scale.set(1, sy, 1); m.position.y = -len * (1 - i * 0.22) * sy / 2; }); g.visible = th > 0.02; };
  return g;
}
// puffs(n, spread, r, color): nuvem/fumaça de esferas baixas que crescem e sobem (liftoff). userData.update(t,{puff:0..1})
export function puffs(n = 24, spread = 4, r = 1, color = 0xffffff) {
  const g = new THREE.Group(), ms = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (0.6 + hash(i, 9) * 0.8), 1), new THREE.MeshLambertMaterial({ color, flatShading: true, transparent: true, opacity: 0.96 })); m.userData = { a: hash(i, 5) * 6.283, d: hash(i, 6), h: hash(i, 7) }; g.add(m); ms.push(m); }
  g.userData.update = (t, p = {}) => { const k = p.puff ?? 1; ms.forEach((m) => { const { a, d, h } = m.userData; const q = Math.min(1, k * (0.4 + d)); m.position.set(Math.cos(a) * spread * d * q, r * 0.5 + h * r * 1.2 * q, Math.sin(a) * spread * d * q); m.scale.setScalar(0.2 + q * 0.7); m.material.opacity = 0.96 * (1 - 0.5 * Math.max(0, k - 1)); m.visible = k > 0.01; }); };
  return g;
}
export const FX = { flow, flame, puffs };

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
export const SCREEN = {
  post(ctx, w, h, st = {}) { // dither Bayer 4x4 leve (pontos nos degradês de céu/escuro) + quantização
    const lv = st.levels ?? 32, d = st.dither ?? 0.55, step = 255 / lv, im = ctx.getImageData(0, 0, w, h), a = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, th = B4[(y & 3) * 4 + (x & 3)] * step * d; for (let c = 0; c < 3; c++) a[i + c] = Math.max(0, Math.min(255, Math.round((a[i + c] + th) / step) * step)); }
    ctx.putImageData(im, 0, 0);
  },
  glow(ctx, src, W, H, st = {}) {
    const k = st.bloom ?? 0.18; if (k) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.filter = 'blur(12px) brightness(1.1)'; ctx.drawImage(src, 0, 0, W, H); ctx.restore(); ctx.filter = 'none'; }
    const v = st.vignette ?? 0.15, gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.78); gr.addColorStop(0, 'rgba(0,0,8,0)'); gr.addColorStop(1, `rgba(0,0,8,${v})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  },
};
