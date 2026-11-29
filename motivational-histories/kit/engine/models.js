// MODELAGEM do motor motivational-histories: bonecos "stickman 3D" de silhueta preta (cabeça esférica grande, olhos brancos, membros finos) com contorno luminoso por emoção,
// objetos de cena minimalistas (celular, calendário, papel, tênis, caixa) e cenários de interior/exterior low-poly com luz de abajur.
// Contrato: REGISTRY.actors[type](o)->{root,pose(anim,t,p)}, REGISTRY.props[type](o)->Group (userData.update(t,p), userData.anchors), REGISTRY.scenes[type](o)->{g,bg,fog,update}.
// Escala: 1 u = 1 m; personagens têm ≈ 1,9 m (cabeça ≈ 0,56 m de diâmetro, proporção "chibi"); frente do personagem = +Z.
import * as THREE from './lib/three.module.js';
import { gradTex, woodTex, courtTex, shelfTex, calendarTex, phoneTex, paperTex } from './tex.js';
export const PAL = { skin: 0x0b0b10, wall: 0x9aa0b4, wallDark: 0x3a4262, counter: 0xb59070, red: 0xc42a3a, orange: 0xff8a2a, blue: 0x4a86ff, white: 0xf2f2ee, lamp: 0xffd890, floorDark: 0x222638, wood: 0xc9954a, grass: 0x8ac060, sky: 0xbfd8f0 };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });
const mbasic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
export const box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c && c.isMaterial ? c : mat(c, o));
export const cyl = (rt, rb, h, c, seg = 18, o) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c && c.isMaterial ? c : mat(c, o));
export const ball = (r, c, seg = 20, o) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg / 2 | 0), c && c.isMaterial ? c : mat(c, o));
const at = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const grp = (...cs) => { const g = new THREE.Group(); cs.forEach((c) => c && g.add(c)); return g; };
const D = Math.PI / 180;

// ---------- Stickman (ator) ----------
// opts: { scale, clothes (cor da roupa do tronco/braços, null = preto), cap, headband, goggles, ponytail, skin }
// pose(anim, t, p): anim = nome da pose; p = { glow: hex|null, glowK: 0..1, brow: -1 raiva|0|1 triste, blink, lookX, lookY, talk }
const POSES = {   // ângulos em graus: braço [ombro(frente+/trás-), abertura lateral, cotovelo], perna [quadril, joelho], tronco inclina, cabeça inclina, y da pelve
  idle: { aL: [0, 8, 5], aR: [0, -8, 5], lL: [0, 0], lR: [0, 0], lean: 0, head: 0, y: 0 },
  stand: { aL: [0, 6, 4], aR: [0, -6, 4], lL: [0, 0], lR: [0, 0], lean: 0, head: 0, y: 0 },
  slump: { aL: [10, 6, 10], aR: [10, -6, 10], lL: [0, 0], lR: [0, 0], lean: 12, head: 18, y: -0.03 },
  hip: { aL: [-10, 38, 105], aR: [-10, -38, 105], lL: [0, 0], lR: [0, 0], lean: 0, head: 0, y: 0 },
  point: { aL: [0, 6, 4], aR: [85, -10, 0], lL: [0, 0], lR: [0, 0], lean: 4, head: -4, y: 0 },
  raise: { aL: [0, 6, 4], aR: [160, -10, 10], lL: [0, 0], lR: [0, 0], lean: 0, head: -6, y: 0 },
  wave: { aL: [0, 6, 4], aR: [150, -20, 40], lL: [0, 0], lR: [0, 0], lean: 0, head: 0, y: 0 },
  sit: { aL: [30, 8, 40], aR: [30, -8, 40], lL: [-90, 90], lR: [-90, 90], lean: 4, head: 6, y: -0.42 },
  desk: { aL: [70, 8, 60], aR: [70, -8, 60], lL: [-90, 90], lR: [-90, 90], lean: 10, head: 14, y: -0.42 },
  phone: { aL: [30, 8, 40], aR: [55, -15, 100], lL: [0, 0], lR: [0, 0], lean: 8, head: 20, y: 0 },
  run: { aL: [0, 6, 90], aR: [0, -6, 90], lL: [0, 0], lR: [0, 0], lean: 12, head: 0, y: 0, cyc: true },
  walk: { aL: [0, 6, 10], aR: [0, -6, 10], lL: [0, 0], lR: [0, 0], lean: 3, head: 0, y: 0, cyc: true, amp: 0.45 },
  lie: { aL: [0, 8, 5], aR: [0, -8, 5], lL: [0, 0], lR: [0, 0], lean: 0, head: 0, y: 0, lie: true },
  clap: { aL: [60, 20, 90], aR: [60, -20, 90], lL: [0, 0], lR: [0, 0], lean: 0, head: -4, y: 0 },
};
export function stick(o = {}) {
  const S = o.scale || 1, root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(S);
  const sk = mat(o.skin ?? PAL.skin, { roughness: 0.6 }), cl = o.clothes != null ? mat(o.clothes) : sk, glowMats = [];
  const glowOf = (m, k = 1.07) => { const g = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: 0xff8a2a, side: THREE.BackSide, transparent: true, opacity: 0 })); g.scale.setScalar(k); glowMats.push(g.material); return g; };
  const part = (geo, m, k) => { const me = new THREE.Mesh(geo, m); const g = new THREE.Group(); g.add(me); g.add(glowOf(me, k || 1.09)); return g; };
  const pelvis = new THREE.Group(); pelvis.position.y = 0.95; body.add(pelvis);
  const torso = new THREE.Group(); pelvis.add(torso); torso.add(at(part(new THREE.CapsuleGeometry(0.2, 0.42, 6, 14), cl, 1.07), 0, 0.3, 0));
  const head = new THREE.Group(); head.position.set(0, 0.92, 0); torso.add(head); head.add(at(part(new THREE.SphereGeometry(0.29, 28, 20), sk, 1.06), 0, 0.2, 0));
  const eyeM = mbasic(0xffffff), eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), eyeM); e.scale.set(1, 1.5, 0.4); e.position.set(s * 0.1, 0.24, 0.27); head.add(e); return e; });
  const browM = mbasic(0xb8b8c0), brows = [-1, 1].map((s) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.01), browM); b.position.set(s * 0.1, 0.33, 0.275); head.add(b); b.visible = false; return b; });
  if (o.ponytail) { head.add(at(ball(0.12, sk, 12), -0.24, 0.3, -0.12)); head.add(at(cyl(0.06, 0.1, 0.28, sk, 8), -0.3, 0.14, -0.14)); }
  if (o.headband) { const hb = cyl(0.3, 0.3, 0.07, o.headband, 24); hb.position.y = 0.32; head.add(hb); }
  if (o.cap) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 10, 0, 6.283, 0, 1.2), mat(o.cap)); cap.position.y = 0.22; head.add(cap); head.add(at(box(0.3, 0.03, 0.2, o.cap), 0, 0.37, 0.3)); }
  if (o.goggles) { for (const s of [-1, 1]) head.add(at(cyl(0.07, 0.07, 0.04, 0x9aa8c0, 14), s * 0.1, 0.4, 0.2)).rotation.x = Math.PI / 2; }
  const limb = (len, r, m) => { const g = new THREE.Group(); const c = at(part(new THREE.CapsuleGeometry(r, len, 5, 10), m, 1.12), 0, -len / 2 - r, 0); g.add(c); return g; };
  const arm = (side) => { const sh = new THREE.Group(); sh.position.set(side * 0.27, 0.62, 0); torso.add(sh); const up = limb(0.27, 0.058, cl); sh.add(up); const el = new THREE.Group(); el.position.y = -0.45; up.add(el); const lo = limb(0.27, 0.052, sk); el.add(lo); return { sh, el }; };
  const leg = (side) => { const hp = new THREE.Group(); hp.position.set(side * 0.1, -0.05, 0); pelvis.add(hp); const up = limb(0.34, 0.07, sk); hp.add(up); const kn = new THREE.Group(); kn.position.y = -0.55; up.add(kn); const lo = limb(0.34, 0.065, sk); kn.add(lo); const ft = at(box(0.1, 0.06, 0.2, sk), 0, -0.52, 0.06); lo.add(ft); return { hp, kn }; };
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
  let cur = POSES.idle, from = POSES.idle, t0 = 0, name = 'idle'; const lerp = (a, b, k) => a + (b - a) * k;
  const pose = (anim, t, p = {}) => {
    const tgt = POSES[anim] || POSES.idle; if (anim !== name) { from = cur; name = anim; t0 = t; cur = tgt; }
    const k = Math.min(1, (t - t0) / 0.35), e = k * k * (3 - 2 * k), P = (a, b) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], e)) : lerp(a, b, e));
    const c = POSES[anim] || POSES.idle, f = from, br = Math.sin(t * 1.8) * 0.012, cyc = c.cyc ? Math.sin(t * (anim === 'run' ? 9 : 5)) * (c.amp ?? 1) : 0;
    const a1 = P(f.aL, c.aL), a2 = P(f.aR, c.aR), l1 = P(f.lL, c.lL), l2 = P(f.lR, c.lR);
    aL.sh.rotation.set(-a1[0] * D + cyc * 0.8, 0, -a1[1] * D); aL.el.rotation.x = -a1[2] * D; aR.sh.rotation.set(-a2[0] * D - cyc * 0.8, 0, -a2[1] * D); aR.el.rotation.x = -a2[2] * D;
    lL.hp.rotation.x = -l1[0] * D - cyc * 0.9; lL.kn.rotation.x = l1[1] * D; lR.hp.rotation.x = -l2[0] * D + cyc * 0.9; lR.kn.rotation.x = l2[1] * D;
    torso.rotation.x = P(f.lean, c.lean) * D; head.rotation.z = P(f.head, c.head) * D; head.rotation.y = (p.lookX || 0) * D; head.rotation.x = (p.lookY || 0) * D;
    pelvis.position.y = 0.95 + P(f.y, c.y) + br + Math.abs(cyc) * 0.03; body.rotation.x = c.lie ? -Math.PI / 2 : 0; body.position.y = c.lie ? 0.25 : 0;
    const bl = (p.blink ?? 1) * (((t % 3.4) > 3.3) ? 0.1 : 1); eyes.forEach((e2) => (e2.scale.y = 1.5 * bl)); const b = p.brow || 0;
    brows.forEach((bw, i) => { bw.visible = b !== 0; bw.rotation.z = (i ? 1 : -1) * -b * 0.4; bw.position.y = 0.33 + (b > 0 ? 0.01 : -0.01); });
    const gk = p.glowK ?? (p.glow ? 1 : 0); glowMats.forEach((m) => { m.color.set(p.glow ?? 0xff8a2a); m.opacity = 0.95 * gk * (1 + 0.1 * Math.sin(t * 6)); });
    root.userData.anchors = { head: V(0, 2.0 * S, 0), chest: V(0, 1.5 * S, 0), hand: V(0.4 * S, 1.1 * S, 0.3) };
  };
  root.userData.parts = { aR, aL, head, torso }; return { root, pose };
}

// ---------- Objetos ----------
export function phone(o = {}) { const g = new THREE.Group(); g.add(box(0.36, 0.74, 0.04, 0x15171e)); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.7), new THREE.MeshBasicMaterial({ map: phoneTex(o.time || '5:30', o.sub || 'RUN 1 MIN', o.btn || 'SNOOZE', o.bg || '#1c2748') })); sc.position.z = 0.022; g.add(sc); g.add(at(new THREE.PointLight(0x9fb4ff, o.glow ?? 0.8, 3), 0, 0, 0.4)); return g; }
export function calendar(o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w || 1.1, o.w || 1.1), new THREE.MeshBasicMaterial({ map: calendarTex(o.xs ?? 0, o.title || '10K EVERY DAY', o.ok) })); return m; }
export function paper(o = {}) { return new THREE.Mesh(new THREE.PlaneGeometry(o.w || 0.8, o.h || 1.0), new THREE.MeshBasicMaterial({ map: paperTex(o.lines || ['1 MIN'], o.bg, o.fg) })); }
export function sneaker(o = {}) { const g = new THREE.Group(), c = o.color ?? 0x6a86a8; g.add(at(box(0.5, 0.12, 0.18, 0xe8ecf0), 0, 0, 0), at(box(0.46, 0.14, 0.17, c), 0, 0.12, 0), at(box(0.22, 0.2, 0.16, c), -0.12, 0.2, 0), at(box(0.12, 0.03, 0.12, 0xffffff), -0.06, 0.28, 0)); return g; }
export function shoebox(o = {}) { const g = new THREE.Group(); g.add(box(0.7, 0.22, 0.4, 0xdfe4ea), at(box(0.72, 0.06, 0.42, 0xc8ced6), 0, 0.14, 0)); return g; }
export function lamp(o = {}) { const g = new THREE.Group(); g.add(cyl(0.01, 0.01, o.drop || 1.2, 0x222222, 6), at(cyl(0.2, 0.34, 0.2, 0x202432, 18), 0, -(o.drop || 1.2) / 2 - 0.1, 0), at(cyl(0.2, 0.2, 0.01, 0xfff0c0, 18, { emissive: 0xffe0a0 }), 0, -(o.drop || 1.2) / 2 - 0.2, 0)); const l = new THREE.PointLight(PAL.lamp, o.i ?? 1.4, 9, 1.6); l.position.y = -(o.drop || 1.2) / 2 - 0.4; g.add(l); return g; }
export function thermometerPos() { return null; }

// ---------- Cenários (g: grupo com paredes/piso/móveis) ----------
const plane = (w, h, map, color) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), map ? new THREE.MeshBasicMaterial({ map }) : mat(color));
function room(o) { // sala genérica: parede de fundo, piso, rodapé; cor/gradiente configuráveis
  const g = new THREE.Group(); const wall = plane(o.w || 24, o.h || 8, o.wallTex || gradTex(o.wallGrad || [[0, '#8a90a8'], [1, '#5a6280']]), 0); wall.position.set(0, (o.h || 8) / 2, o.z ?? -4); g.add(wall);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(o.w || 24, 20), o.floorTex ? new THREE.MeshStandardMaterial({ map: o.floorTex, roughness: 0.8 }) : mat(o.floor ?? PAL.floorDark)); fl.rotation.x = -Math.PI / 2; fl.position.z = 4; g.add(fl); return g;
}
const winTex = (a, b) => gradTex([[0, a], [1, b]]);
export const REGISTRY = {
  actors: { stick },
  props: { phone, calendar, paper, sneaker, shoebox, lamp, box: (o) => box(...(o.size || [1, 1, 1]), o.color ?? PAL.wall), plane: (o) => plane(o.w || 1, o.h || 1, null, o.color ?? 0xffffff) },
  scenes: {
    void: (o = {}) => ({ g: new THREE.Group(), bg: o.bg ?? 0x000000, fog: 0 }),
    kitchen: (o = {}) => { const g = room({ wallGrad: [[0, o.night === false ? '#c8c0b0' : '#4a5270'], [1, o.night === false ? '#a89c88' : '#2e3550']], floor: 0x1e2336, z: -3.2 });
      g.add(at(box(14, 0.12, 1.4, 0xc9a07a), 0, 0.92, -2.6), at(box(14, 0.9, 1.3, 0x3a4468), 0, 0.46, -2.62), at(box(10, 0.9, 0.5, 0x2c3552), -2, 2.8, -3.0));
      g.add(at(box(2.2, 1.5, 0.05, 0xd8c8a0, { emissive: 0xf0c880, emissiveIntensity: 0.3 }), 2.4, 2.4, -3.1)); g.add(at(lamp({ drop: 1.0, i: 1.6 }), 1.0, 3.4, -1.6)); return { g, bg: 0x2a3050, fog: 40 }; },
    store: () => { const g = room({ wallTex: shelfTex(6, 12), floor: 0x8a8f98, z: -3.4, w: 26, h: 7.5 }); g.add(at(box(14, 1.05, 1.0, 0xe8eaee), 0, 0.52, -1.6), at(box(14.2, 0.1, 1.1, 0xf4f4f6), 0, 1.08, -1.6)); const front = box(14, 1.0, 0.04, 0xc8ccd2); front.position.set(0, 0.5, -1.08); g.add(front); g.add(at(new THREE.PointLight(0xffffff, 2.2, 20), 0, 4, 1)); return { g, bg: 0xdfe3e8, fog: 60 }; },
    bedroom: () => { const g = room({ wallGrad: [[0, '#38405a'], [1, '#222840']], floor: 0x2a2018, z: -3.2 }); g.add(at(box(2.2, 0.5, 4.5, 0xcfd2da), -1.6, 0.35, -0.2), at(box(2.3, 0.18, 0.4, 0x8a8a98), -1.6, 0.7, -2.2), at(box(1.4, 2, 0.04, 0x6a789a, { emissive: 0x3a4a78, emissiveIntensity: 0.4 }), 3.6, 2.2, -3.1), at(box(1.6, 0.06, 0.8, 0x6a4a34), 1.2, 0.8, -2.8)); return { g, bg: 0x1a2038, fog: 40 }; },
    gym: () => { const g = room({ wallGrad: [[0, '#c8c0b8'], [1, '#e0d0c0']], floorTex: courtTex(), z: -7, w: 40, h: 10 }); g.add(at(box(40, 5, 0.3, 0x8a1c2a), 0, 2.5, -6.9), at(box(1.2, 0.8, 0.05, 0xe8e8e8), 6, 4.2, -6.7), at(box(0.8, 0.5, 0.05, 0xd84a2a), 6, 3.6, -6.5)); for (let i = 0; i < 6; i++) g.add(at(box(1.0, 1.4, 0.04, i % 2 ? 0x4a6a9a : 0x2a8a5a), -10 + i * 3.5, 6.2, -6.8)); g.add(at(new THREE.PointLight(0xfff0d8, 2.5, 40), 0, 7, 0)); return { g, bg: 0xd8c8b8, fog: 80 }; },
    street: () => { const g = new THREE.Group(); const gr = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(0x1c2234)); gr.rotation.x = -Math.PI / 2; g.add(gr); g.add(at(box(80, 0.02, 6, 0x2a3044), 0, 0.02, -4)); for (let i = 0; i < 6; i++) { const h = box(4, 3 + (i % 3), 3, 0x30384e); h.position.set(-18 + i * 7, 1.6, -12); g.add(h); g.add(at(box(0.9, 0.7, 0.05, 0xffd890, { emissive: 0xffc860, emissiveIntensity: 1 }), -18 + i * 7, 1.8, -10.45)); } g.add(at(cyl(0.05, 0.06, 4.5, 0x2a2e3a, 8), 3, 2.25, -2)); const l = at(new THREE.PointLight(0xffc870, 3, 14, 1.4), 3, 4.4, -2); g.add(l); g.add(at(ball(0.18, 0xffe8a8, 10, { emissive: 0xffe0a0 }), 3, 4.5, -2)); return { g, bg: 0x10162c, fog: 50 }; },
    meadow: () => { const g = new THREE.Group(); const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(0x86c25a)); gr.rotation.x = -Math.PI / 2; g.add(gr); for (let i = 0; i < 10; i++) { const h = ball(14 + (i % 4) * 5, 0x78b450, 12); h.scale.y = 0.3; h.position.set(-60 + i * 14, -1, -50 - (i % 3) * 10); g.add(h); } g.add(at(plane(300, 100, gradTex([[0, '#9fd0f0'], [1, '#e8f4fc']]), 0), 0, 30, -90)); return { g, bg: 0xbfdcf4, fog: 140 }; },
    paper: (o = {}) => ({ g: grp(at(plane(30, 20, null, o.color ?? 0xdcdcdc), 0, 5, -3)), bg: o.color ?? 0xdcdcdc, fog: 0 }),
  },
};
