// Efeitos de edição estilo Sims do motor ps2: linhas de cheiro, tapete/objeto em destaque verde, balão de pensamento, feixe de atenção.
import * as THREE from './lib/three.module.js';
const D = Math.PI / 180;

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** Linhas verdes ondulantes subindo (cheiro). Anima em update(t). */
export function scent({ n = 5, width = 0.8, height = 1.1, color = '#b6ff3c' } = {}) {
  const g = new THREE.Group(), lines = [];
  for (let i = 0; i < n; i++) {
    const geo = new THREE.PlaneGeometry(0.07, height, 1, 14), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set((i / (n - 1) - 0.5) * width, height / 2, 0); g.add(m); lines.push({ m, base: geo.attributes.position.array.slice(), ph: i * 1.3 });
  }
  g.userData.update = (t) => lines.forEach(({ m, base, ph }) => { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const y = base[k * 3 + 1]; p.array[k * 3] = base[k * 3] + Math.sin(y * 5 + t * 3 + ph) * 0.05; } p.needsUpdate = true; m.material.opacity = 0.4 + 0.2 * Math.sin(t * 2 + ph); });
  return g;
}
/** Retângulo no chão em verde-néon com listras brancas (destaca o tapete: "olhe aqui"). */
export function glow({ w = 1.6, d = 3, color = '#33ff22' } = {}) {
  const tex = canvasTex(128, 128, (x, W, H) => { x.fillStyle = color; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; for (let i = -H; i < W; i += 14) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H, 0); x.stroke(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w * 2, d * 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; return m;
}
/** Balão de pensamento (billboard) com um pictograma: keyboard | heart | zzz | exclaim | box | fish. */
export function cloud({ icon = 'heart', size = 0.9 } = {}) {
  const tex = canvasTex(256, 256, (x, W, H) => {
    x.fillStyle = '#ffffff'; x.strokeStyle = 'rgba(190,200,215,.9)'; x.lineWidth = 8;
    for (const [cx, cy, r] of [[128, 118, 62], [78, 130, 46], [178, 130, 48], [104, 90, 44], [156, 90, 44]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
    for (const [cx, cy, r] of [[70, 200, 15], [48, 232, 9]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.stroke(); }
    x.translate(128, 118);
    if (icon === 'keyboard') { x.fillStyle = '#2a2640'; x.fillRect(-60, -26, 120, 52); for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { x.fillStyle = ['#8a4fff', '#c46aff', '#6a3fe0'][(r + c) % 3]; x.fillRect(-54 + c * 14, -20 + r * 14, 11, 11); } }
    else if (icon === 'heart') { x.fillStyle = '#e8305a'; x.beginPath(); x.moveTo(0, 38); x.bezierCurveTo(-70, -10, -34, -56, 0, -20); x.bezierCurveTo(34, -56, 70, -10, 0, 38); x.fill(); }
    else if (icon === 'zzz') { x.fillStyle = '#4a6ad8'; x.font = 'bold 70px sans-serif'; x.textAlign = 'center'; x.fillText('Z z z', 0, 20); }
    else if (icon === 'exclaim') { x.fillStyle = '#e83030'; x.fillRect(-9, -48, 18, 60); x.beginPath(); x.arc(0, 32, 11, 0, 7); x.fill(); }
    else if (icon === 'fish') { x.fillStyle = '#3aa0e8'; x.beginPath(); x.ellipse(-6, 0, 44, 24, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(34, 0); x.lineTo(62, -24); x.lineTo(62, 24); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-30, -6, 5, 0, 7); x.fill(); }
    else { x.fillStyle = '#c89a5a'; x.fillRect(-44, -30, 88, 60); x.fillStyle = '#e8c88a'; x.fillRect(-44, -30, 88, 14); }
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(size, size, 1); return sp;
}
/** Feixe translúcido verde saindo de um ponto (olhar de atenção). Aponta para -Y local; rotacione o grupo. */
export function beam({ len = 1.4, r0 = 0.04, r1 = 0.5, color = '#6aff3a' } = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 14, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })); m.position.y = -len / 2; const g = new THREE.Group(); g.add(m); return g;
}
export const FX = { scent, glow, cloud, beam };
