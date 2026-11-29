// MODELAGEM do motor stick-curiosidades: bonecos de cartum 3D (cabeça grande bege com rosto desenhado, tronco pequeno colorido, braços/pernas finos pretos), contorno preto em tudo,
// adereços temáticos (bola, gol, arquibancada com multidão, espadas, escudo, bigorna, fogueira, armaduras, balança) e cenários (estádio, fiorde ao pôr do sol, planta azul, forja, arena de castelo).
// Contrato: REGISTRY.actors.stick(o)->{root,pose(anim,t,p)}, REGISTRY.props[type](o)->Group (userData.update(t,p), userData.anchors), REGISTRY.scenes[type](o)->{g,bg,fog,update}.
// Escala: 1 u = 1 m; boneco ≈ 1,9 m com cabeça de 0,72 m; frente = +Z. Contorno: casco invertido de cor `#14100e` com espessura em metros (outline()).
import * as THREE from './lib/three.module.js';
import { gradTex, grassTex, dirtTex, blueprintTex, ballTex, netTex, crowdTex, damascusTex, drawFace, canvasTex, rnd } from './tex.js';
export const PAL = { skin: 0xf8e6c4, ink: 0x14100e, red: 0xd8362f, blue: 0x2a4fb8, navy: 0x1c2748, orange: 0xf08a2a, yellow: 0xffd23c, steel: 0xc8ced8, steelDark: 0x6a7388, gold: 0xe0b040, grass: 0x44b23e, wood: 0xa8744a, brick: 0xb8523a, sand: 0xf0d8a0, white: 0xf4f4f6 };
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.05, ...o });
const OUTM = new THREE.ShaderMaterial({ uniforms: { t: { value: 0.02 } }, side: THREE.BackSide, vertexShader: 'uniform float t; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * t, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.078,0.063,0.055,1.0); }' });
export function outline(mesh, t = 0.02) { const m = OUTM.clone(); m.uniforms = { t: { value: t } }; const o = new THREE.Mesh(mesh.geometry, m); o.userData.outline = true; mesh.add(o); return mesh; }
const mk = (geo, c, o = {}, ot = 0.02) => { const m = new THREE.Mesh(geo, c && c.isMaterial ? c : mat(c, o)); if (ot) outline(m, ot); return m; };
export const box = (w, h, d, c, o, ot = 0.015) => mk(new THREE.BoxGeometry(w, h, d), c, o, ot);
export const cyl = (rt, rb, h, c, seg = 18, o, ot = 0.015) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), c, o, ot);
export const ball = (r, c, seg = 24, o, ot = 0.015) => mk(new THREE.SphereGeometry(r, seg, seg / 2 | 0), c, o, ot);
const at = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const grp = (...cs) => { const g = new THREE.Group(); cs.forEach((c) => c && g.add(c)); return g; };

// ---------- Boneco ----------
// opts: { scale, shirt, shorts, shirtTop (lista de listras), hair: 'brown'|'black'|'topknot'|'none', cap, gloves, socks, shoes, armor: 'plate'|'chain'|null, helmet: 'knight'|'sallet', plume, beard, skin, number }
const POSES = {   // [ombro frente(+)/trás(-), abertura, cotovelo] ; perna [quadril, joelho]
  stand: { a: [[0, 8, 6], [0, -8, 6]], l: [[0, 0], [0, 0]], lean: 0, y: 0 },
  idle: { a: [[0, 8, 6], [0, -8, 6]], l: [[0, 0], [0, 0]], lean: 0, y: 0 },
  hold: { a: [[55, 12, 95], [55, -12, 95]], l: [[0, 0], [0, 0]], lean: 2, y: 0 },
  ready: { a: [[30, 40, 70], [30, -40, 70]], l: [[18, 28], [-12, 18]], lean: 8, y: -0.1 },
  arms_up: { a: [[170, 20, 10], [170, -20, 10]], l: [[0, 0], [0, 0]], lean: -4, y: 0 },
  point: { a: [[0, 8, 6], [88, -8, 0]], l: [[0, 0], [0, 0]], lean: 3, y: 0 },
  kick: { a: [[-30, 30, 20], [40, -30, 20]], l: [[-60, 10], [35, 40]], lean: -10, y: 0 },
  run: { a: [[0, 8, 85], [0, -8, 85]], l: [[0, 0], [0, 0]], lean: 14, y: 0, cyc: 1 },
  walk: { a: [[0, 8, 12], [0, -8, 12]], l: [[0, 0], [0, 0]], lean: 3, y: 0, cyc: 0.5 },
  sit: { a: [[20, 12, 60], [20, -12, 60]], l: [[-90, 90], [-90, 90]], lean: 2, y: -0.55 },
  hammer: { a: [[95, 10, 20], [95, -10, 20]], l: [[0, 0], [0, 0]], lean: 6, y: 0, cyc: 0.4, arm: true },
  sword_up: { a: [[0, 8, 6], [165, -10, 20]], l: [[0, 0], [0, 0]], lean: -3, y: 0 },
  guard: { a: [[70, 20, 90], [80, -20, 80]], l: [[14, 20], [-14, 14]], lean: 6, y: -0.06 },
  slide: { a: [[40, 40, 30], [40, -40, 30]], l: [[0, 0], [0, 0]], lean: -20, y: -0.1 },
};
export function stick(o = {}) {
  const S = o.scale || 1, root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(S); root.add(body);
  const skin = mat(o.skin ?? PAL.skin, { roughness: 0.7 }), ink = mat(PAL.ink), shirt = mat(o.shirt ?? PAL.red), shorts = mat(o.shorts ?? PAL.navy), plate = o.armor ? mat(PAL.steel, { metalness: 0.7, roughness: 0.3 }) : null;
  const pelvis = new THREE.Group(); pelvis.position.y = 0.95; body.add(pelvis);
  const torso = new THREE.Group(); pelvis.add(torso);
  torso.add(at(mk(new THREE.CapsuleGeometry(0.14, 0.26, 6, 14), plate || shirt, {}, 0.018), 0, 0.28, 0), at(mk(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 14), plate || shorts, {}, 0.015), 0, -0.02, 0));
  if (o.number) { const t = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.font = 'bold 48px Arial'; g.textAlign = 'center'; g.fillText(String(o.number), 32, 50); }); const n = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: t, transparent: true })); n.position.set(0, 0.34, 0.15); torso.add(n); }
  const head = new THREE.Group(); head.position.y = 0.72; torso.add(head);
  const skull = mk(new THREE.SphereGeometry(0.36, 36, 24), o.helmet ? (o.helmet === 'knight' ? mat(0x1c2748, { metalness: 0.6, roughness: 0.3 }) : mat(PAL.steel, { metalness: 0.7, roughness: 0.3 })) : skin, {}, 0.02); skull.scale.set(1, 1.0, 0.96); skull.position.y = 0.22; head.add(skull);
  const faceCv = document.createElement('canvas'); faceCv.width = faceCv.height = 256; const faceTex = new THREE.CanvasTexture(faceCv); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false })); face.position.set(0, 0.2, 0.346); head.add(face); if (o.helmet === 'knight') face.visible = false;
  if (o.helmet === 'knight') { const visor = box(0.44, 0.12, 0.05, 0xe8f0ff, { emissive: 0xaabbd8, emissiveIntensity: 0.6 }); visor.position.set(0, 0.28, 0.34); head.add(visor); const grille = box(0.3, 0.2, 0.03, 0x0a0e1c); grille.position.set(0, 0.06, 0.35); head.add(grille); for (let i = -2; i <= 2; i++) head.add(at(box(0.012, 0.16, 0.012, 0xf0f4ff), i * 0.05, 0.06, 0.37)); }
  const hairC = { brown: 0x4a2c1c, black: 0x1a1412, topknot: 0x1a1412 }[o.hair || 'none']; if (hairC !== undefined && !o.helmet && !o.cap) { const hp = new THREE.Mesh(new THREE.SphereGeometry(0.372, 28, 14, 0, 6.283, 0, 0.95), mat(hairC)); hp.position.y = 0.22; hp.rotation.x = -0.35; outline(hp, 0.018); head.add(hp); if (o.hair === 'topknot') head.add(at(ball(0.09, hairC, 10), 0, 0.65, -0.02)); }
  if (o.cap) { const cp = new THREE.Mesh(new THREE.SphereGeometry(0.385, 28, 14, 0, 6.283, 0, 1.15), mat(o.cap)); cp.position.y = 0.23; cp.scale.set(1.04, 0.95, 1.0); outline(cp, 0.018); head.add(cp); head.add(at(ball(0.04, o.cap, 8), 0, 0.6, 0)); }
  if (o.plume) { const pl = mk(new THREE.ConeGeometry(0.08, 0.5, 8), o.plume, {}, 0.012); pl.position.set(0, 0.7, -0.05); pl.rotation.x = -0.4; head.add(pl); }
  if (o.beard) { const bd = new THREE.Mesh(new THREE.SphereGeometry(0.372, 24, 12, 0, 6.283, 2.1, 0.95), mat(0x4a2c1c)); bd.position.set(0, 0.22, 0.02); outline(bd, 0.016); head.add(bd); }
  const limb = (len, r, m) => { const g = new THREE.Group(); const c = mk(new THREE.CylinderGeometry(r, r, len, 8), m, {}, 0.012); c.position.y = -len / 2; g.add(c); return g; };
  const arm = (s) => { const sh = new THREE.Group(); sh.position.set(s * 0.17, 0.46, 0); torso.add(sh); const up = limb(0.34, 0.03, plate || ink); sh.add(up); const el = new THREE.Group(); el.position.y = -0.34; up.add(el); const lo = limb(0.34, 0.028, plate || ink); el.add(lo); const hand = at(ball(o.gloves ? 0.065 : 0.045, o.gloves ?? PAL.skin, 10, {}, 0.014), 0, -0.36, 0); lo.add(hand); return { sh, el, lo, hand }; };
  const leg = (s) => { const hp = new THREE.Group(); hp.position.set(s * 0.09, -0.06, 0); pelvis.add(hp); const up = limb(0.42, 0.032, plate || ink); hp.add(up); const kn = new THREE.Group(); kn.position.y = -0.42; up.add(kn); const lo = limb(0.42, 0.03, plate || ink); kn.add(lo); if (o.socks) lo.add(at(cyl(0.04, 0.04, 0.26, o.socks, 8, {}, 0.01), 0, -0.2, 0)); lo.add(at(box(0.1, 0.07, 0.2, o.shoes ?? PAL.ink, {}, 0.012), 0, -0.45, 0.05)); return { hp, kn }; };
  const A = [arm(-1), arm(1)], Lg = [leg(-1), leg(1)];
  let name = 'stand', t0 = 0, cur = POSES.stand, from = POSES.stand; const lerp = (a, b, k) => a + (b - a) * k, fcache = {};
  const pose = (anim, t, p = {}) => {
    const tgt = POSES[anim] || POSES.stand; if (anim !== name) { from = { ...cur, a: cur.a, l: cur.l }; name = anim; t0 = t; cur = tgt; }
    const k = Math.min(1, (t - t0) / 0.3), e = k * k * (3 - 2 * k), c = tgt, f = from, cyc = c.cyc ? Math.sin(t * (anim === 'run' ? 10 : 6)) * c.cyc : 0, hm = c.arm ? Math.sin(t * 8) * 25 : 0;
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, a = f.a[i].map((v, j) => lerp(v, c.a[i][j], e)); A[i].sh.rotation.set(-a[0] * D + (i ? -1 : 1) * cyc * 0.8 - hm * D, 0, -a[1] * D); A[i].el.rotation.x = -a[2] * D; const l = f.l[i].map((v, j) => lerp(v, c.l[i][j], e)); Lg[i].hp.rotation.x = -l[0] * D + (i ? 1 : -1) * cyc * 0.9; Lg[i].kn.rotation.x = l[1] * D; }
    torso.rotation.x = lerp(f.lean, c.lean, e) * D; torso.rotation.z = (p.tilt || 0) * D; pelvis.position.y = 0.95 + lerp(f.y, c.y, e) + Math.sin(t * 1.8) * 0.01 + Math.abs(cyc) * 0.03; head.rotation.y = (p.lookX || 0) * D; head.rotation.x = (p.lookY || 0) * D; head.rotation.z = (p.headTilt || 0) * D;
    const key = [p.eyes, p.mouth, p.brow, p.blush, p.sweat, p.lookX && Math.round(p.lookX / 10)].join('|'); if (!o.helmet && fcache.key !== key) { fcache.key = key; drawFace(faceCv.getContext('2d'), { eyes: p.eyes || 'dot', mouth: p.mouth || 'flat', brow: p.brow || 0, blush: p.blush, sweat: p.sweat, lookX: p.lookX ? Math.sign(p.lookX) : 0 }); faceTex.needsUpdate = true; }
    root.userData.anchors = { head: V(0, 1.95 * S, 0), chest: V(0, 1.4 * S, 0), handR: V(0.5 * S, 1.2 * S, 0.3 * S), feet: V(0, 0.05, 0) };
  };
  root.userData.parts = { A, Lg, head, torso, pelvis }; return { root, pose };
}

// ---------- Objetos ----------
export function football(o = {}) { const m = mk(new THREE.SphereGeometry(o.r || 0.11, 20, 14), new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.5 }), {}, 0.006); const g = grp(m); g.userData.spin = m; g.userData.update = (t, p = {}) => { m.rotation.x = t * (p.spin ?? 6); }; return g; }
export function goal(o = {}) { const g = new THREE.Group(), w = o.w || 7.3, h = o.h || 2.44, white = mat(0xffffff); g.add(at(cyl(0.06, 0.06, h, white, 10, {}, 0.01), -w / 2, h / 2, 0), at(cyl(0.06, 0.06, h, white, 10, {}, 0.01), w / 2, h / 2, 0)); const bar = cyl(0.06, 0.06, w, white, 10, {}, 0.01); bar.rotation.z = Math.PI / 2; bar.position.y = h; g.add(bar);
  const nt = netTex(); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(10, 3.5); const net = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false })); net.position.set(0, h / 2, -2); g.add(net); for (const s of [-1, 1]) { const sn = new THREE.Mesh(new THREE.PlaneGeometry(2, h), new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false })); sn.rotation.y = Math.PI / 2; sn.position.set(s * w / 2, h / 2, -1); g.add(sn); } g.userData.anchors = { line: V(0, 0, 0), crossbar: V(0, h, 0) }; return g; }
export function stands(o = {}) { const g = new THREE.Group(), n = 7; for (let i = 0; i < n; i++) { const tier = new THREE.Mesh(new THREE.BoxGeometry(o.w || 80, 1.2, 1.8), new THREE.MeshBasicMaterial({ map: crowdTex() })); tier.material.map.repeat.set((o.w || 80) / 6, 1); tier.position.set(0, 0.6 + i * 1.2, -i * 1.8); g.add(tier); } for (let i = 0; i < 3; i++) g.add(at(box(o.w || 80, 1.0, 0.2, i % 2 ? 0xd83a3a : 0x2a4fb8, {}, 0), 0, 0.5, 2.0)); g.add(at(box(o.w || 80, 1.0, 0.2, 0x2a4fb8, {}, 0), 0, 0.5, 1.95)); return g; }
export function pitch(o = {}) { const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.PlaneGeometry(o.w || 200, o.d || 200), new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.9 })); f.rotation.x = -Math.PI / 2; g.add(f); for (const [x, z, w, d] of [[0, 0, 0.12, 60], [0, -5.5, 18, 0.12], [-9, -2.7, 0.12, 5.5], [9, -2.7, 0.12, 5.5], [0, -16.5, 40, 0.12]]) g.add(at(box(w, 0.02, d, 0xffffff, {}, 0), x, 0.015, z)); return g; }
export function blade(o = {}) { // lâmina reta com padrão damasquinado, guarda e pomo. Eixo +Y para cima, comprimento len.
  const g = new THREE.Group(), len = o.len || 1.0, w = o.w || 0.07, steel = new THREE.MeshStandardMaterial({ map: o.pattern === false ? null : damascusTex(), color: o.pattern === false ? PAL.steel : 0xffffff, metalness: 0.6, roughness: 0.3 });
  const bl = mk(new THREE.BoxGeometry(w, len, 0.012), steel, {}, 0.008); bl.position.y = len / 2 + 0.1; g.add(bl); const tip = mk(new THREE.ConeGeometry(w * 0.72, w * 1.6, 4), steel, {}, 0.006); tip.position.y = len + 0.1 + w * 0.8; tip.rotation.y = Math.PI / 4; tip.scale.z = 0.2; g.add(tip);
  g.add(at(box(o.guard || 0.3, 0.035, 0.05, PAL.steelDark, {}, 0.008), 0, 0.1, 0), at(cyl(0.018, 0.018, 0.2, 0x5a3a24, 8, {}, 0.006), 0, 0.0, 0), at(ball(0.035, PAL.gold, 8, {}, 0.006), 0, -0.1, 0)); g.userData.anchors = { tip: V(0, len + 0.2, 0), hilt: V(0, 0, 0), mid: V(0, len / 2, 0) }; return g; }
export function katana(o = {}) { const g = new THREE.Group(), len = o.len || 0.95; const steel = mat(0xe8eef8, { metalness: 0.6, roughness: 0.25 }); for (let i = 0; i < 6; i++) { const seg = mk(new THREE.BoxGeometry(0.045, len / 6, 0.01), steel, {}, 0.006); seg.position.set(Math.sin(i * 0.11) * 0.03 * i * 0.15, 0.12 + (i + 0.5) * len / 6, 0); seg.rotation.z = -i * 0.04; g.add(seg); } g.add(at(cyl(0.02, 0.02, 0.26, 0x2a2e44, 8, {}, 0.006), 0, 0.0, 0), at(cyl(0.05, 0.05, 0.015, PAL.gold, 12, {}, 0.005), 0, 0.12, 0)); g.userData.anchors = { tip: V(0.06, len + 0.12, 0), hilt: V(0, 0, 0) }; return g; }
export function shield(o = {}) { const g = new THREE.Group(); const d = mk(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 28), PAL.red, {}, 0.015); d.rotation.x = Math.PI / 2; g.add(d); for (const [r, c] of [[0.3, 0xf4f4f6], [0.2, PAL.red], [0.1, 0xf4f4f6]]) { const rg = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.056, 28), mat(c)); rg.rotation.x = Math.PI / 2; g.add(rg); } return g; }
export function anvil(o = {}) { const g = new THREE.Group(); g.add(at(cyl(0.38, 0.42, 0.7, PAL.wood, 14, {}, 0.02), 0, 0.35, 0), at(box(0.7, 0.18, 0.3, 0x5a6070, { metalness: 0.5 }, 0.015), 0, 0.8, 0), at(box(0.3, 0.2, 0.2, 0x5a6070, { metalness: 0.5 }, 0.015), 0, 0.64, 0)); return g; }
export function fire(o = {}) { const g = new THREE.Group(), ts = []; for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16 - i * 0.012, 0.65 - i * 0.04, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffc030 : 0xff7a1a })); c.position.set((i - 2) * 0.13, 0.3, 0); g.add(c); ts.push(c); } g.userData.update = (t) => ts.forEach((c, i) => { c.scale.set(1, 1 + 0.35 * Math.sin(t * 9 + i * 2), 1); c.position.y = 0.3 * c.scale.y; }); return g; }
export function forge(o = {}) { const g = new THREE.Group(); g.add(at(box(0.9, 0.7, 0.8, PAL.brick, {}, 0.02), 0, 0.35, 0)); for (let y = 0; y < 3; y++) g.add(at(box(0.92, 0.015, 0.82, 0x6a2a1a, {}, 0), 0, 0.12 + y * 0.22, 0)); return g; }
export function bar(o = {}) { const g = new THREE.Group(); const len = o.len || 1.4, c = o.color ?? 0xc8ccd4; g.add(box(len, o.h || 0.07, o.d || 0.12, mat(c, { metalness: 0.5, roughness: 0.4, emissive: o.glow ? 0xff5a10 : 0x000000, emissiveIntensity: o.glow ? 0.9 : 0 }), {}, 0.01)); return g; }
export function cherryTree(o = {}) { const g = new THREE.Group(); const tr = cyl(0.14, 0.2, 2.6, 0x5a3a28, 8, {}, 0.02); tr.position.y = 1.3; tr.rotation.z = 0.2; g.add(tr); for (let i = 0; i < 14; i++) { const b = ball(0.5 + rnd() * 0.5, i % 3 ? 0xf0a0c0 : 0xf8c0d8, 10, {}, 0.015); b.position.set(-1 + rnd() * 3, 2.5 + rnd() * 1.1, -0.8 + rnd() * 1.6); g.add(b); } return g; }
export function scale(o = {}) { const g = new THREE.Group(); g.add(at(cyl(0.05, 0.05, 2.0, 0xd0a040, 8, {}, 0.01), 0, 1.0, 0), at(cyl(0.35, 0.4, 0.06, 0xd0a040, 14, {}, 0.01), 0, 0.03, 0)); const beam = grp(at(box(2.0, 0.06, 0.06, 0xd0a040, {}, 0.01), 0, 0, 0)); beam.position.y = 2.0; g.add(beam); for (const s of [-1, 1]) { const pan = grp(at(cyl(0.3, 0.3, 0.03, 0xe0b848, 16, {}, 0.01), 0, 0, 0), at(cyl(0.005, 0.005, 0.6, 0x333333, 4, {}, 0), -0.0, 0.3, 0)); pan.position.set(s * 1.0, 1.35, 0); g.add(pan); g.userData['pan' + s] = pan; } g.userData.update = (t, p = {}) => { beam.rotation.z = (p.tilt || 0) * D; }; return g; }
export function arrow(o = {}) { const g = new THREE.Group(); g.add(at(box(0.9, 0.18, 0.04, o.color ?? PAL.yellow, { emissive: 0x4a3a00, emissiveIntensity: 0.4 }, 0.02), -0.2, 0, 0)); const h = mk(new THREE.ConeGeometry(0.32, 0.5, 3), o.color ?? PAL.yellow, { emissive: 0x4a3a00, emissiveIntensity: 0.4 }, 0.02); h.rotation.z = -Math.PI / 2; h.position.x = 0.5; h.scale.z = 0.15; g.add(h); g.userData.update = (t) => { g.position.x += 0; }; return g; }
export function magnifier(o = {}) { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 10, 28), mat(0x5a3a28)); g.add(r); g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.33, 24), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.35 })), 0, 0, 0)); g.add(at(cyl(0.04, 0.04, 0.5, 0x5a3a28, 8, {}, 0.01), 0.3, -0.5, 0)).rotation.z = 0.6; return g; }
export function sky(o = {}) { return new THREE.Mesh(new THREE.SphereGeometry(300, 16, 12), new THREE.MeshBasicMaterial({ map: gradTex(o.stops || [[0, '#e0a0c0'], [0.5, '#f0c090'], [1, '#f8e0b0']]), side: THREE.BackSide, fog: false, depthWrite: false })); }

// ---------- Cenários ----------
const ground = (tex, color, w = 400) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }) : mat(color)); m.rotation.x = -Math.PI / 2; return m; };

// ---------- lago: água azul com ondulação, margem gramada, árvores e montanhas ao pôr do sol ----------
function lagoScene() {
  const g = new THREE.Group(); g.add(sky({ stops: [[0, '#5a8ae0'], [0.45, '#9cc8f0'], [0.7, '#f8d8a8'], [1, '#fbe8c0']] }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 40, 40), mat(0x2f7ad0, { roughness: 0.25, metalness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.y = 0; g.add(water);
  const shore = ground(grassTex(), 0, 300); shore.position.set(0, 0.02, -170); g.add(shore);
  for (let i = 0; i < 14; i++) { const t = new THREE.Group(); t.add(at(cyl(0.25, 0.3, 2.4, 0x6a4a30), 0, 1.2, 0)); t.add(at(ball(1.5, i % 2 ? 0x3f9a3a : 0x4fb04a), 0, 3.2, 0)); t.position.set(-40 + i * 6 + rnd() * 3, 0, -24 - rnd() * 10); g.add(t); }
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(34, 40, 5), mat(i % 2 ? 0x7a8ac8 : 0x9aa0d0)); m.position.set(-100 + i * 40, 14, -120); g.add(m); }
  const pos = water.geometry.attributes.position, base = Float32Array.from(pos.array);
  return { g, bg: 0x9cc8f0, fog: 260, update: (t) => { for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 2] = base[i * 3 + 2] + Math.sin(base[i * 3] * 0.4 + t * 1.6) * 0.05 + Math.cos(base[i * 3 + 1] * 0.5 + t * 1.2) * 0.04; pos.needsUpdate = true; } };
}
// ---------- basilisco (lagarto que corre na água): corpo verde, crista, cauda longa, pernas que giram (p.run 0..1) ----------
export function basilisco(o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const G = 0x4aa83a, D = 0x2f7a2a;
  const tr = ball(0.18, G); tr.scale.set(1.6, 0.9, 0.9); tr.position.set(0, 0.42, 0); body.add(tr);
  const head = ball(0.11, G); head.scale.set(1.4, 0.9, 0.9); head.position.set(0.32, 0.55, 0); body.add(head);
  for (const z of [0.07, -0.07]) { body.add(at(ball(0.035, 0xffffff, 10), 0.38, 0.6, z)); body.add(at(ball(0.018, 0x111111, 8), 0.4, 0.6, z * 1.25)); }
  const crest = cyl(0, 0.06, 0.16, D, 4); crest.position.set(0.22, 0.68, 0); body.add(crest); for (let i = 0; i < 4; i++) body.add(at(box(0.08, 0.12 - i * 0.02, 0.02, D), 0.05 - i * 0.12, 0.6, 0));
  const tail = cyl(0.07, 0.01, 0.9, G, 10); tail.rotation.z = Math.PI / 2 + 0.25; tail.position.set(-0.6, 0.32, 0); body.add(tail);
  const legs = []; for (const z of [0.09, -0.09]) { const L = new THREE.Group(); L.position.set(-0.02, 0.38, z); L.add(at(cyl(0.025, 0.02, 0.36, D, 8), 0, -0.18, 0)); L.add(at(box(0.14, 0.02, 0.07, D), 0.04, -0.36, 0)); body.add(L); legs.push(L); }
  for (const z of [0.1, -0.1]) body.add(at(cyl(0.015, 0.015, 0.16, D, 6), 0.2, 0.36, z));
  body.rotation.z = 0.35;
  g.userData.anchors = { head: new THREE.Vector3(0.32, 0.65, 0), feet: new THREE.Vector3(0, 0.02, 0) };
  g.userData.update = (t, p = {}) => { const r = p.run ?? 1; legs.forEach((L, i) => { L.rotation.z = Math.sin(t * 22 + i * Math.PI) * 1.1 * r; }); body.position.y = Math.abs(Math.sin(t * 22)) * 0.04 * r; };
  return g;
}
// ---------- respingo: anéis e gotas animados na água ----------
export function respingo(o = {}) {
  const g = new THREE.Group(), rings = [], drops = [];
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 24), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true })); r.rotation.x = Math.PI / 2; r.position.y = 0.03; g.add(r); rings.push(r); }
  for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(d); drops.push(d); }
  g.userData.update = (t) => { const k = o.size ?? 1;
    rings.forEach((r, i) => { const u = ((t * 1.4 + i / 3) % 1); r.scale.setScalar((0.4 + u * 2.4) * k); r.material.opacity = 1 - u; });
    drops.forEach((d, i) => { const u = ((t * 2 + i / 14) % 1), a = i * 2.4; d.position.set(Math.cos(a) * u * 0.6 * k, Math.sin(u * Math.PI) * 0.7 * k, Math.sin(a) * u * 0.6 * k); }); };
  return g;
}
export const REGISTRY = {
  actors: { stick },
  props: { basilisco, respingo, football, goal, stands, pitch, blade, katana, shield, anvil, fire, forge, bar, cherryTree, scale, arrow, magnifier, box: (o) => box(...(o.size || [1, 1, 1]), o.color ?? PAL.steel), ball: (o) => ball(o.r || 0.3, o.color ?? 0xffffff), cylinder: (o) => cyl(o.r || 0.3, o.r || 0.3, o.h || 1, o.color ?? PAL.steel) },
  scenes: {
    stadium: () => { const g = new THREE.Group(); g.add(pitch({ w: 300, d: 300 })); const st = stands({ w: 120 }); st.position.set(0, 0, -34); g.add(st); const st2 = stands({ w: 120 }); st2.position.set(-40, 0, -6); st2.rotation.y = Math.PI / 2; g.add(st2); const st3 = stands({ w: 120 }); st3.position.set(40, 0, -6); st3.rotation.y = -Math.PI / 2; g.add(st3); g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(300, 60), new THREE.MeshBasicMaterial({ map: gradTex([[0, '#9ac0f0'], [1, '#d8e8f8']]) })), 0, 25, -70)); return { g, bg: 0x9ac0f0, fog: 220 }; },
    fjord: () => { const g = new THREE.Group(); g.add(sky({ stops: [[0, '#6a5aa8'], [0.45, '#e098b8'], [0.65, '#f8c488'], [1, '#fbe3b0']] })); const sea = ground(null, 0xf0b890, 600); sea.position.y = -0.2; g.add(sea); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(30 + rnd() * 20, 38 + rnd() * 20, 5), mat(i % 2 ? 0x8a78b8 : 0xa88ac0)); m.position.set(-90 + i * 36, 12, -90); g.add(m); } const sun = ball(6, 0xfff0c0, 16, { emissive: 0xffe0a0 }, 0); sun.position.set(10, 12, -100); g.add(sun); return { g, bg: 0xf0c090, fog: 300 }; },
    blueprint: () => { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), new THREE.MeshBasicMaterial({ map: blueprintTex() })); w.position.set(0, 0, -2); g.add(w); return { g, bg: 0x1f4aa8, fog: 0 }; },
    sand: (o = {}) => { const g = new THREE.Group(); g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.MeshBasicMaterial({ map: gradTex(o.stops || [[0, '#f4d89a'], [1, '#e8b878']]) })), 0, 4, -4)); const fl = ground(null, 0xd9a868, 60); g.add(fl); return { g, bg: 0xf0d090, fog: 80 }; },
    smithy: () => { const g = new THREE.Group(); const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.9 })); wall.position.set(0, 5, -4); g.add(wall); for (let i = -6; i < 7; i++) g.add(at(box(0.25, 12, 0.3, 0x5a3a24, {}, 0), i * 1.5, 5, -3.8)); g.add(at(ground(null, 0x6a4a30, 40), 0, 0, 0)); g.add(at(new THREE.PointLight(0xff9a3a, 2.5, 14), 1, 1.5, 0.5)); return { g, bg: 0x4a2a1a, fog: 40 }; },
    arena: () => { const g = new THREE.Group(); g.add(sky({ stops: [[0, '#4a8ae0'], [0.7, '#8cc0f0'], [1, '#cfe6f8']] })); const f = ground(dirtTex(), 0, 200); g.add(f); const wall = new THREE.Mesh(new THREE.PlaneGeometry(120, 10), new THREE.MeshStandardMaterial({ color: 0xc0925a, roughness: 0.9 })); wall.position.set(0, 5, -14); g.add(wall); for (let i = -10; i < 11; i++) g.add(at(box(2.2, 2.2, 1.2, 0xc0925a, {}, 0.01), i * 6, 11, -14)); for (let i = -8; i < 9; i++) { const st = box(2.0, 0.9, 0.12, i % 2 ? 0xd83a3a : 0xf2f2f2, {}, 0); st.position.set(i * 2.4, 0.6, -6); st.rotation.z = 0.5; g.add(st); } return { g, bg: 0x8cc0f0, fog: 160 }; },
    meadow: () => { const g = new THREE.Group(); g.add(sky({ stops: [[0, '#7a6ab8'], [0.4, '#e8a0c0'], [0.6, '#f8c898'], [1, '#fbe3b8']] })); const gr = ground(grassTex(), 0, 300); g.add(gr); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(34, 40, 5), mat(i % 2 ? 0x8a78b8 : 0xa88ac0)); m.position.set(-100 + i * 40, 14, -110); g.add(m); } return { g, bg: 0xf0c090, fog: 280 }; },
    lago: lagoScene,
    void: (o = {}) => ({ g: new THREE.Group(), bg: o.bg ?? 0x000000, fog: 0 }),
  },
};
