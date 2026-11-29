// PARTÍCULAS 2D do motor animacao-melhoria-continua (v2): fumaça, poeira, fogo, faíscas e explosão como sprites (cartões voltados à câmera),
// nunca cones ou esferas. Tudo determinístico: cada partícula tem parâmetros sorteados por semente e o estado sai da idade (sem simulação).
// Uso no SHOT: fx: [{ type: 'dust'|'smoke'|'explosion'|'sparks'|'puff'|'fire'|'steam', at (s), to (s, contínuos), pos: [x,y,z], s (escala), n, color, wind: [x,z] }]
import * as THREE from './lib/three.module.js';
import { seeded } from './geo.js';

const TX = {};
function canvasTex(key, draw, n = 128) { if (TX[key]) return TX[key]; const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (TX[key] = t); }
// nuvem de desenho: 5 círculos sobrepostos com sombra embaixo (lê como fumaça cartoon, combina com o low-poly)
const puffTex = () => canvasTex('puff', (g, n) => { const C = [[0.5, 0.55, 0.3], [0.32, 0.6, 0.2], [0.68, 0.6, 0.21], [0.42, 0.4, 0.22], [0.6, 0.42, 0.2]]; g.fillStyle = '#c8c8cc'; C.forEach(([x, y, r]) => { g.beginPath(); g.arc(x * n, y * n + 4, r * n, 0, 7); g.fill(); }); g.fillStyle = '#ffffff'; C.forEach(([x, y, r]) => { g.beginPath(); g.arc(x * n - 2, y * n - 2, r * n * 0.92, 0, 7); g.fill(); }); });
const softTex = () => canvasTex('soft', (g, n) => { const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); });
const flameTex = () => canvasTex('flame', (g, n) => { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(n * 0.5, n * 0.04); g.bezierCurveTo(n * 0.78, n * 0.38, n * 0.9, n * 0.62, n * 0.72, n * 0.86); g.quadraticCurveTo(n * 0.5, n * 1.0, n * 0.28, n * 0.86); g.bezierCurveTo(n * 0.1, n * 0.62, n * 0.24, n * 0.38, n * 0.5, n * 0.04); g.fill(); });
const sparkTex = () => canvasTex('spark', (g, n) => { g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? n * 0.14 : n * 0.48; g.lineTo(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); } g.fill(); });
const ease = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

function sprite(tex, color, additive) { const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true }); const s = new THREE.Sprite(m); s.visible = false; return s; }

// cada efeito vira { parts: [{ obj, upd(age) }] }
const MAKERS = {
  dust(e, R) { const n = e.n ?? 14, S = e.s ?? 1, c = new THREE.Color(e.color ?? 0xd8c8a8); return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + R() * 0.4, v = (0.8 + R() * 1.2) * S, life = 0.9 + R() * 0.6, sz = (0.35 + R() * 0.3) * S, o = sprite(puffTex(), c);
    return { obj: o, upd: (age, P) => { const k = age / life; o.visible = age >= 0 && k < 1; if (!o.visible) return; const d = ease(k) * v; o.position.set(P[0] + Math.cos(a) * d, P[1] + 0.15 * S + ease(k) * 0.4 * S, P[2] + Math.sin(a) * d); const z = sz * (0.6 + 1.2 * ease(k)); o.scale.set(z, z * 0.8, 1); o.material.opacity = 0.9 * (1 - k * k); } }; }); },
  puff(e, R) { return MAKERS.dust({ ...e, n: e.n ?? 8, color: e.color ?? 0xffffff, s: (e.s ?? 1) * 0.6 }, R); },
  smoke(e, R) { const S = e.s ?? 1, rate = e.rate ?? 7, dur = (e.to ?? e.at + 3) - e.at, n = Math.max(1, Math.round(dur * rate)), c = new THREE.Color(e.color ?? 0x8a8a90), wind = e.wind || [0.4, 0]; return Array.from({ length: n }, (_, i) => { const born = i / rate, life = 2.2 + R() * 1.2, sz = (0.5 + R() * 0.4) * S, jx = (R() - 0.5) * 0.5 * S, jz = (R() - 0.5) * 0.5 * S, rise = (1.0 + R() * 0.6) * S, o = sprite(puffTex(), c);
    return { obj: o, upd: (age, P) => { const a = age - born, k = a / life; o.visible = a >= 0 && k < 1; if (!o.visible) return; o.position.set(P[0] + jx + wind[0] * a, P[1] + rise * a, P[2] + jz + wind[1] * a); const z = sz * (0.5 + 1.6 * ease(k)); o.scale.set(z, z, 1); o.material.opacity = 0.85 * Math.min(1, a * 4) * (1 - k); o.material.rotation = born * 3; } }; }); },
  steam(e, R) { return MAKERS.smoke({ ...e, color: e.color ?? 0xf4f4f8, s: (e.s ?? 1) * 0.6, rate: e.rate ?? 9 }, R); },
  fire(e, R) { const S = e.s ?? 1, rate = e.rate ?? 14, dur = (e.to ?? e.at + 3) - e.at, n = Math.max(1, Math.round(dur * rate)); return Array.from({ length: n }, (_, i) => { const born = i / rate, life = 0.45 + R() * 0.3, jx = (R() - 0.5) * 0.4 * S, jz = (R() - 0.5) * 0.4 * S, sz = (0.4 + R() * 0.3) * S, o = sprite(flameTex(), new THREE.Color(0xffc040), true);
    return { obj: o, upd: (age, P) => { const a = age - born, k = a / life; o.visible = a >= 0 && k < 1; if (!o.visible) return; o.position.set(P[0] + jx * (1 - k), P[1] + k * 0.9 * S, P[2] + jz * (1 - k)); const z = sz * (1 - 0.6 * k); o.scale.set(z * 0.8, z, 1); o.material.color.setRGB(1, 0.85 - 0.5 * k, 0.3 - 0.25 * k); o.material.opacity = 0.95 * (1 - k); } }; }); },
  sparks(e, R) { const S = e.s ?? 1, n = e.n ?? 24; return Array.from({ length: n }, () => { const a = R() * Math.PI * 2, el = 0.3 + R() * 1.1, sp = (4 + R() * 5) * S, life = 0.5 + R() * 0.5, o = sprite(sparkTex(), new THREE.Color(0xffe080), true);
    const vx = Math.cos(a) * Math.cos(el) * sp, vy = Math.sin(el) * sp, vz = Math.sin(a) * Math.cos(el) * sp;
    return { obj: o, upd: (age, P) => { const k = age / life; o.visible = age >= 0 && k < 1; if (!o.visible) return; o.position.set(P[0] + vx * age, Math.max(0.05, P[1] + vy * age - 4.9 * age * age), P[2] + vz * age); const z = 0.18 * S * (1 - k * 0.7); o.scale.set(z, z, 1); o.material.opacity = 1 - k; } }; }); },
  explosion(e, R) {
    const S = e.s ?? 1, out = [];
    const flash = sprite(softTex(), new THREE.Color(0xfff4c0), true); out.push({ obj: flash, upd: (age, P) => { flash.visible = age >= 0 && age < 0.25; if (!flash.visible) return; flash.position.set(...P); const z = 6 * S * ease(age / 0.12); flash.scale.set(z, z, 1); flash.material.opacity = 1 - age / 0.25; } });
    for (let i = 0; i < 18; i++) { const a = R() * Math.PI * 2, el = (R() - 0.3) * 1.2, v = (1.6 + R() * 1.6) * S, life = 0.5 + R() * 0.4, sz = (0.9 + R() * 0.8) * S, o = sprite(puffTex(), new THREE.Color(0xffa030), false);
      out.push({ obj: o, upd: (age, P) => { const k = age / life; o.visible = age >= 0 && k < 1; if (!o.visible) return; const d = ease(k) * v; o.position.set(P[0] + Math.cos(a) * Math.cos(el) * d, P[1] + Math.sin(el) * d + k * 0.6, P[2] + Math.sin(a) * Math.cos(el) * d); const z = sz * (0.4 + ease(k)); o.scale.set(z, z, 1); o.material.color.setRGB(1, 0.75 - 0.45 * k, 0.25 - 0.2 * k); o.material.opacity = 1 - k * k; } }); }
    out.push(...MAKERS.smoke({ at: 0.15, to: 0.9, s: S * 1.6, rate: 18, color: 0x4a4a50, wind: [0.3, 0] }, R).map((p) => ({ obj: p.obj, upd: (age, P) => p.upd(age - 0.15, P) })));
    out.push(...MAKERS.sparks({ s: S * 1.2, n: 26 }, R));
    // destroços 3D (pedaços pequenos) que caem e param no chão (y = e.floor ?? 0)
    for (let i = 0; i < (e.debris ?? 12); i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14 * S, 0.1 * S, 0.18 * S), new THREE.MeshStandardMaterial({ color: e.debrisColor ?? (R() > 0.5 ? 0x2a2a30 : 0x1e4a32), flatShading: true })); m.visible = false; m.castShadow = true;
      const a = R() * Math.PI * 2, sp = (3 + R() * 5) * S, vy = (4 + R() * 5) * S, vx = Math.cos(a) * sp, vz = Math.sin(a) * sp, floor = e.floor ?? 0;
      out.push({ obj: m, upd: (age, P) => { m.visible = age >= 0 && age < 6; if (!m.visible) return; const tl = (vy + Math.sqrt(vy * vy + 19.6 * Math.max(0, P[1] - floor))) / 9.8, ta = Math.min(age, tl); m.position.set(P[0] + vx * ta, Math.max(floor + 0.05, P[1] + vy * ta - 4.9 * ta * ta), P[2] + vz * ta); m.rotation.set(ta * 9, ta * 7, 0); } }); }
    return out;
  },
};
export const FX2D = {
  build(scene, list) {
    return list.map((e, i) => { const R = seeded((e.seed ?? i) + 31), parts = (MAKERS[e.type] || MAKERS.puff)(e, R); parts.forEach((p) => scene.add(p.obj)); return { e, parts }; });
  },
  update(fx, t) { for (const { e, parts } of fx) { const age = t - (e.at ?? 0), P = e.pos || [0, 0, 0]; for (const p of parts) p.upd(age, P); } },
};
