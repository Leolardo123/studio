// Modelos do motor ps2 (próprios; nada vem da bible do lowpoly): gato, humano, cenários e props.
// Cada ator é um rig de THREE.Group; `pose(rig, anim, t, p)` escreve as rotações como função PURA do tempo (render de qualquer quadro sem estado).
import * as THREE from './lib/three.module.js';
import * as TX from './tex.js';

const L = (c) => new THREE.MeshLambertMaterial({ color: 0xffffff, map: c });
const LC = (col) => new THREE.MeshLambertMaterial({ color: col });
const ell = (rx, ry, rz, mat, seg = 12, alongZ = false) => { const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg - 4)); if (alongZ) g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, mat); m.scale.set(rx, ry, rz); return m; };
const cyl = (r0, r1, h, mat, seg = 8) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, seg), mat); m.position.y = -h / 2; return m; };   // pendura para baixo da junta
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent && parent.add(g); return g; };
const D = Math.PI / 180;
const sm = (a, b, t) => a + (b - a) * (t < 0 ? 0 : t > 1 ? 1 : t);
const sw = (t, per, ph = 0) => Math.sin(((t / per) + ph) * Math.PI * 2);

const faceCache = {};
const faceMat = (o) => { const k = JSON.stringify(o); return faceCache[k] || (faceCache[k] = L(TX.faceTex(o))); };

// ------------------------------------------------------------------ gato
export function makeCat(o = {}) {
  const { base = '#c98a3c', light = '#ecd09a', dark = '#6e3f18', belly = '#f0dcb4', seed = 1, size = 1, eye = '#c8d24a' } = o;
  const fur = L(TX.furTex({ base, light, dark, belly, seed })), furL = L(TX.furTex({ base: light, light: '#ffffff', dark: base, stripe: 0.2, seed: seed + 5 }));
  const eyeMat = L(TX.catEyeTex({ iris: eye, seed }));
  const R = { root: new THREE.Group() }; const s = 0.42 * size;
  const body = R.body = grp(R.root, 0, 0.30 * s / 0.42, 0);
  const chest = ell(0.13 * s / .42, 0.125 * s / .42, 0.16 * s / .42, fur, 12, true); chest.position.set(0, 0.0, 0.13 * s / .42); body.add(chest);
  const hip = ell(0.125 * s / .42, 0.12 * s / .42, 0.16 * s / .42, fur, 12, true); hip.position.set(0, -0.005, -0.15 * s / .42); body.add(hip);
  const mid = ell(0.12 * s / .42, 0.115 * s / .42, 0.2 * s / .42, fur, 12, true); body.add(mid);
  const bel = ell(0.1 * s / .42, 0.06 * s / .42, 0.22 * s / .42, furL, 12, true); bel.position.set(0, -0.07 * s / .42, 0.0); body.add(bel);
  const k = s / .42;
  const neck = R.neck = grp(body, 0, 0.05 * k, 0.24 * k);
  const head = R.head = grp(neck, 0, 0.06 * k, 0.06 * k);
  const skull = ell(0.115 * k, 0.1 * k, 0.1 * k, fur, 14); head.add(skull);
  const cheek = ell(0.1 * k, 0.07 * k, 0.07 * k, furL); cheek.position.set(0, -0.04 * k, 0.045 * k); head.add(cheek);
  const snout = ell(0.04 * k, 0.03 * k, 0.04 * k, furL); snout.position.set(0, -0.035 * k, 0.1 * k); head.add(snout);
  const nose = ell(0.016 * k, 0.012 * k, 0.012 * k, LC(0xc97a7a), 8); nose.position.set(0, -0.022 * k, 0.138 * k); head.add(nose);
  R.eyes = [];
  for (const sx of [-1, 1]) {
    const e = ell(0.05 * k, 0.055 * k, 0.04 * k, eyeMat, 14); e.position.set(sx * 0.055 * k, 0.015 * k, 0.07 * k); e.rotation.y = 0; head.add(e);
    e.rotation.y = -Math.PI / 2 + 0;       // u = 0.25 (frente) -> +Z
    e.rotation.y = 0; e.userData.base = e.scale.y; R.eyes.push(e);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045 * k, 0.09 * k, 4), fur); ear.position.set(sx * 0.07 * k, 0.1 * k, -0.01 * k); ear.rotation.z = -sx * 0.25; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.028 * k, 0.06 * k, 4), LC(0xe8a0a0)); inner.position.set(sx * 0.07 * k, 0.095 * k, 0.003 * k); inner.rotation.z = -sx * 0.25; head.add(inner);
  }
  // bigodes: 3 por lado, finos e claros, saindo do focinho
  const wm = new THREE.MeshLambertMaterial({ color: 0xf6f2ea });
  R.whiskers = [];
  for (const sx of [-1, 1]) for (const ang of [-18, 0, 18]) {
    const g = new THREE.CylinderGeometry(0.0035 * k, 0.0012 * k, 0.2 * k, 4); g.rotateZ(Math.PI / 2); g.translate(sx * 0.1 * k, 0, 0);
    const w = new THREE.Mesh(g, wm); w.position.set(sx * 0.035 * k, -0.03 * k, 0.1 * k); w.rotation.z = sx * ang * Math.PI / 180 * 0.9; w.rotation.y = -sx * 0.25; head.add(w); R.whiskers.push(w);
  }
  // pernas: [ombro/quadril] > coxa > canela > pata
  R.legs = {};
  for (const [id, lx, lz, front] of [['FL', 1, 0.15, 1], ['FR', -1, 0.15, 1], ['BL', 1, -0.15, 0], ['BR', -1, -0.15, 0]]) {
    const hipj = grp(body, lx * 0.085 * k, -0.06 * k, lz * k), up = front ? 0.15 * k : 0.16 * k, lo = front ? 0.15 * k : 0.15 * k;
    hipj.add(cyl(0.062 * k, 0.045 * k, up, fur, 8));
    const knee = grp(hipj, 0, -up, 0); knee.add(cyl(0.045 * k, 0.034 * k, lo, front ? fur : furL, 8));
    const paw = grp(knee, 0, -lo, 0); const pw = ell(0.05 * k, 0.032 * k, 0.07 * k, furL, 8); pw.position.set(0, -0.01 * k, 0.025 * k); paw.add(pw);
    R.legs[id] = { hip: hipj, knee, paw, len: up + lo };
  }
  R.tail = [];
  let prev = grp(body, 0, 0.03 * k, -0.3 * k);
  for (let i = 0; i < 5; i++) { const seg = prev; seg.add(ell(0.03 * k * (1 - i * 0.05), 0.03 * k, 0.065 * k, fur, 8, true).translateZ(-0.05 * k)); R.tail.push(seg); prev = grp(seg, 0, 0, -0.1 * k); }
  R.k = k; R.legLen = R.legs.FL.len + 0.06 * k;
  R.root.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
  return R;
}
/** Poses do gato. anim: idle | walk | sit | lie | knead | look | pounce. p: { look:[yaw,pitch], tail:0..1, blink:0..1 }. */
export function poseCat(R, anim = 'idle', t = 0, p = {}) {
  const k = R.k, B = R.body, H = R.legLen;
  const resetL = (id, a = 0, b = 0, c = 0) => { const l = R.legs[id]; l.hip.rotation.x = a * D; l.knee.rotation.x = b * D; l.paw.rotation.x = c * D; };
  let by = H, bx = 0, tailLift = 0.5, tailSway = 8, neckX = -10, headX = 10, breath = sw(t, 3.2) * 0.012;
  if (anim === 'walk') {
    const ph = t * 1.5;       // ciclos por segundo
    const a = (o) => Math.sin((ph + o) * Math.PI * 2);
    resetL('FL', 28 * a(0), -10 + 12 * Math.max(0, -a(0)), 0); resetL('BR', 28 * a(0), 12 + 14 * Math.max(0, -a(0)), 0);
    resetL('FR', 28 * a(0.5), -10 + 12 * Math.max(0, -a(0.5)), 0); resetL('BL', 28 * a(0.5), 12 + 14 * Math.max(0, -a(0.5)), 0);
    by = H + Math.abs(a(0.25)) * 0.012 * k; bx = 3 * a(0.25); tailSway = 14; neckX = -12;
  } else if (anim === 'sit') {
    by = H * 0.62; bx = -42; resetL('FL', 38, 0, 0); resetL('FR', 38, 0, 0); resetL('BL', -95, 130, -40); resetL('BR', -95, 130, -40); neckX = 34; headX = 8; tailLift = 0.1;
  } else if (anim === 'lie') {     // "meatloaf" / deitado de lado do corpo
    by = H * 0.38; resetL('FL', -80, 120, 20); resetL('FR', -80, 120, 20); resetL('BL', -70, 130, -30); resetL('BR', -70, 130, -30); neckX = 8; headX = -6; tailLift = 0; tailSway = 3;
  } else if (anim === 'knead') {   // amassa: patas dianteiras alternam, traseira parada
    by = H * 0.82; const a1 = sw(t, 0.9), a2 = sw(t, 0.9, 0.5);
    resetL('FL', -20 + 30 * Math.max(0, a1), 20 + 40 * Math.max(0, a1), 20); resetL('FR', -20 + 30 * Math.max(0, a2), 20 + 40 * Math.max(0, a2), 20);
    resetL('BL', 5, 15, 0); resetL('BR', 5, 15, 0); bx = -4 + 3 * a1; neckX = 20; headX = -14; tailLift = 0.2; breath *= 2;
  } else if (anim === 'look') {
    resetL('FL', 4, 4, 0); resetL('FR', 4, 4, 0); resetL('BL', -8, 10, 0); resetL('BR', -8, 10, 0); neckX = -40; headX = 25; tailLift = 0.6;
  } else if (anim === 'pounce') {
    const u = p.u ?? ((t * 1.2) % 1); const air = Math.sin(Math.min(1, u) * Math.PI);
    by = H + air * 0.28 * k; bx = -22 * air; resetL('FL', -50 * air, 40, 0); resetL('FR', -50 * air, 40, 0); resetL('BL', 40 * air, 20, 0); resetL('BR', 40 * air, 20, 0); neckX = 20; tailLift = 0.3;
  } else { resetL('FL', 3, 3, 0); resetL('FR', 3, 3, 0); resetL('BL', -6, 10, 0); resetL('BR', -6, 10, 0); }
  B.position.y = by + breath; B.rotation.x = bx * D;
  R.neck.rotation.x = neckX * D; R.head.rotation.x = headX * D;
  const lk = p.look || [0, 0]; R.neck.rotation.y = lk[0] * D; R.head.rotation.x += (lk[1] || 0) * D;
  R.tail.forEach((s, i) => { s.rotation.x = (sm(10, -90, tailLift * (p.tail ?? 1)) + (anim === 'sit' ? 40 : 0)) * D / 3 + (i ? -0.12 : 0.9 * (1 - tailLift)); s.rotation.y = Math.sin(t * 2.2 - i * 0.7) * tailSway * D * (0.4 + 0.15 * i); });
  const blink = p.blink ?? (Math.pow(Math.max(0, Math.sin(t * 2.1)), 40) > 0.6 ? 1 : 0);
  R.eyes.forEach((e) => { e.scale.y = e.userData.base * (1 - 0.9 * blink); });
}

// ------------------------------------------------------------------ humano
export function makeHuman(o = {}) {
  const { skin = '#e6ae88', shirt = '#4a8a8a', shirtAlt = '#2a5a6a', check = 8, pants = '#233f7a', hair = '#7a3a1a', hairStyle = 'short', female = false, shoe = '#d8d8d8', size = 1, seed = 20, stubble = 0, eye = '#4a7a9a', brow = '#4a2f1c' } = o;
  const R = { root: new THREE.Group(), o: { skin, eye, brow, stubble, seed } };
  const sk = L(TX.skinTex({ skin, seed })), sh = L(TX.clothTex({ base: shirt, alt: shirtAlt, check, seed: seed + 1 })), pa = L(TX.clothTex({ base: pants, seed: seed + 2 })), ha = L(TX.paintTex({ base: hair, streak: 60, seed: seed + 3 })), sho = LC(shoe);
  const s = size, legL = 0.46 * s, torsoH = 0.5 * s;
  const hips = R.hips = grp(R.root, 0, legL + 0.46 * s, 0); hips.add(ell(0.17 * s * (female ? 1.1 : 1), 0.12 * s, 0.11 * s, pa));
  const torso = R.torso = grp(hips, 0, 0.08 * s, 0);
  const pr = female ? [0.115, 0.125, 0.138, 0.15, 0.145, 0.11, 0.05] : [0.13, 0.15, 0.172, 0.19, 0.185, 0.14, 0.055];
  const pts = pr.map((r, i) => new THREE.Vector2(r * s, (i / (pr.length - 1)) * torsoH)); const tg = new THREE.LatheGeometry(pts, 14);
  const t = new THREE.Mesh(tg, sh); t.scale.set(1.08, 1, 0.66); torso.add(t);
  const neck = grp(torso, 0, torsoH, 0); neck.add(cyl(0.05 * s, 0.045 * s, 0.1 * s, sk, 8).translateY(0.05 * s));
  const head = R.head = grp(neck, 0, 0.14 * s, 0.01 * s);
  const faceM = (emo) => faceMat({ skin, eye, brow, emo, stubble, seed });
  R.faceMesh = ell(0.105 * s, 0.125 * s, 0.11 * s, faceM('neutral'), 16); head.add(R.faceMesh); R.faceM = faceM;
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, hairStyle === 'bun' ? 1.55 : 1.35), ha); hairCap.scale.set(0.118 * s, 0.135 * s, 0.123 * s); hairCap.position.set(0, 0.012 * s, -0.01 * s); hairCap.rotation.x = -0.18; head.add(hairCap);
  if (hairStyle === 'bun') { const bun = ell(0.07 * s, 0.07 * s, 0.07 * s, ha, 10); bun.position.set(0, 0.13 * s, -0.07 * s); head.add(bun); }
  if (hairStyle === 'messy') for (let i = 0; i < 7; i++) { const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.03 * s, 0.07 * s, 4), ha); const a = i / 7 * Math.PI * 2; tuft.position.set(Math.cos(a) * 0.08 * s, 0.12 * s, Math.sin(a) * 0.08 * s - 0.01 * s); tuft.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); head.add(tuft); }
  const arm = (sx) => {
    const sj = grp(torso, sx * (female ? 0.165 : 0.205) * s, torsoH - 0.045 * s, 0), up = 0.3 * s, lo = 0.28 * s;
    sj.add(ell(0.058 * s, 0.058 * s, 0.058 * s, sh, 8)); sj.add(cyl(0.052 * s, 0.043 * s, up, sh, 8)); const el = grp(sj, 0, -up, 0); el.add(cyl(0.04 * s, 0.032 * s, lo, sk, 8));
    const hand = grp(el, 0, -lo, 0); const hm = ell(0.04 * s, 0.055 * s, 0.025 * s, sk, 8); hm.position.y = -0.04 * s; hand.add(hm); return { sh: sj, el, hand };
  };
  R.arms = { L: arm(1), R: arm(-1) };
  const leg = (sx) => {
    const hj = grp(hips, sx * 0.085 * s, -0.02 * s, 0), up = 0.45 * s, lo = 0.44 * s;
    hj.add(cyl(0.075 * s, 0.055 * s, up, pa, 8)); const kn = grp(hj, 0, -up, 0); kn.add(cyl(0.055 * s, 0.045 * s, lo, pa, 8));
    const ft = grp(kn, 0, -lo, 0); const fm = ell(0.05 * s, 0.04 * s, 0.1 * s, sho, 8); fm.position.set(0, -0.02 * s, 0.04 * s); ft.add(fm); return { hip: hj, knee: kn, foot: ft };
  };
  R.legs = { L: leg(1), R: leg(-1) }; R.s = s; R.legH = legL + 0.46 * s;
  R.root.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
  return R;
}
/** anim: idle | walk | lie (de bruços apoiando o rosto) | lieback (deitado de costas) | hold (embala algo) | wave | reach. p.emo = neutral|happy|surprised|angry|sleepy. */
export function poseHuman(R, anim = 'idle', t = 0, p = {}) {
  const A = R.arms, G = R.legs, s = R.s;
  const arms = (l, r) => { A.L.sh.rotation.set(...l.map((v) => v * D)); A.R.sh.rotation.set(...r.map((v) => v * D)); };
  const elbows = (l, r) => { A.L.el.rotation.x = l * D; A.R.el.rotation.x = r * D; };
  const legs = (l, r, kl = 0, kr = 0) => { G.L.hip.rotation.x = l * D; G.R.hip.rotation.x = r * D; G.L.knee.rotation.x = kl * D; G.R.knee.rotation.x = kr * D; };
  R.root.rotation.x = 0; R.hips.position.y = R.legH; R.torso.rotation.set(0, 0, 0); R.head.rotation.set(0, 0, 0);
  const br = sw(t, 3.4) * 0.006 * s;
  if (anim === 'walk') { const a = sw(t, 1.0); arms([40 * a, 0, 6], [-40 * a, 0, -6]); elbows(-15, -15); legs(-30 * a, 30 * a, 5 + 25 * Math.max(0, a), 5 + 25 * Math.max(0, -a)); R.hips.position.y = R.legH + Math.abs(a) * 0.02 * s; R.torso.rotation.y = a * 0.08; }
  else if (anim === 'lie') { R.root.rotation.x = Math.PI / 2; R.hips.position.y = 0.22 * s; arms([-20, 0, 8], [-20, 0, -8]); arms([-170, 10, 20], [-170, -10, -20]); elbows(-120, -120); legs(5, 5); R.head.rotation.x = -Math.PI / 2 + 0.35; R.torso.rotation.x = -0.15; }
  else if (anim === 'lieback') { R.root.rotation.x = -Math.PI / 2; R.hips.position.y = 0.2 * s; arms([-5, 0, 10], [-5, 0, -10]); elbows(-10, -10); legs(0, 2); R.head.rotation.x = 0.2; }
  else if (anim === 'hold') { arms([-70, 0, -18], [-55, 0, 20]); elbows(-80, -75); legs(2, -2); R.head.rotation.x = 0.4; R.torso.rotation.x = 0.08; }
  else if (anim === 'wave') { arms([-170 + sw(t, 0.7) * 18, 0, 12], [2, 0, -4]); elbows(-40 + sw(t, 0.7) * 20, -8); legs(1, -1); }
  else if (anim === 'reach') { arms([-95, 0, 6], [-95, 0, -6]); elbows(-10, -10); legs(2, -2); R.torso.rotation.x = 0.2; }
  else { arms([4 + br * 20, 0, 7], [4 - br * 20, 0, -7]); elbows(-8, -8); legs(1, -1); R.torso.rotation.z = Math.sin(t * 0.8) * 0.015; }
  if (p.look) { R.head.rotation.y = p.look[0] * D; R.head.rotation.x += (p.look[1] || 0) * D; }
  R.torso.position.y = 0.08 * s + br;
  if (R.emo !== (p.emo || 'neutral')) { R.emo = p.emo || 'neutral'; R.faceMesh.material = R.faceM(R.emo); }
}

// ------------------------------------------------------------------ cenários e props
export function ground({ size = 60, rx = 14, a = '#5a9a22', b = '#8cc43a' } = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), L(TX.grassTex({ a, b, rx, ry: rx }))); m.rotation.x = -Math.PI / 2; return m; }
export function rug({ w = 2.4, d = 3.6, a = '#1d4f9a', b = '#0f2f66', border = true } = {}) {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), L(TX.carpetTex({ a, b, rx: w * 2, ry: d * 2 }))); m.position.y = 0.012; g.add(m);
  if (border) { const bt = TX.paintTex({ base: '#f2f2f2', streak: 0 }); for (const [bw, bd, x, z] of [[w + 0.08, 0.08, 0, d / 2 + 0.04], [w + 0.08, 0.08, 0, -d / 2 - 0.04], [0.08, d, w / 2 + 0.04, 0], [0.08, d, -w / 2 - 0.04, 0]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.024, bd), L(bt)); e.position.set(x, 0.012, z); g.add(e); } }
  return g;
}
export function book({ w = 0.5, d = 0.36 } = {}) {
  const g = new THREE.Group(), pt = TX.paintTex; const tex = L(TX.paperTex({ seed: 8 }));
  for (const sx of [-1, 1]) { const pg = new THREE.Mesh(new THREE.BoxGeometry(w / 2, 0.015, d), tex); pg.position.set(sx * w / 4, 0.02, 0); pg.rotation.z = -sx * 0.06; g.add(pg); }
  const cover = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.01, d + 0.02), LC(0x2a3a6a)); cover.position.y = 0.008; g.add(cover); return g;
}
export function bed({ w = 1.1, l = 2.1 } = {}) {
  const g = new THREE.Group(), wood = L(TX.woodTex({ base: '#c08a4e' })), sheet = L(TX.clothTex({ base: '#efefee', weave: true })), blanket = L(TX.clothTex({ base: '#d8c85a', seed: 31 }));
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.25, l + 0.1), wood); frame.position.y = 0.125; g.add(frame);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, l), sheet); mat.position.y = 0.35; g.add(mat);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.06, l * 0.55), blanket); bl.position.set(0, 0.47, l * 0.2); g.add(bl);
  const head = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.7, 0.08), wood); head.position.set(0, 0.5, -l / 2 - 0.02); g.add(head);
  return g;
}
export function house({ w = 8, h = 3.4, d = 6 } = {}) {
  const g = new THREE.Group(), sid = L(TX.sidingTex({ rx: w / 2.2, ry: h / 2.2 })), win = new THREE.MeshLambertMaterial({ color: 0x9fc6e6 }), trim = LC(0xf4f4f0);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), sid); wall.position.y = h / 2; g.add(wall);
  for (const x of [-w * 0.28, w * 0.28]) { const f = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 0.05), trim); f.position.set(x, h * 0.6, 0.17); g.add(f); const gl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 0.06), win); gl.position.set(x, h * 0.6, 0.2); g.add(gl); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.06), LC(0x3a3a40)); door.position.set(0, 1.1, 0.17); g.add(door);
  for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.5 - i * 0.15), LC(0xe2e0da)); st.position.set(0, 0.09 + i * 0.18, 0.4 + i * 0.12); g.add(st); }
  return g;
}
export function room({ w = 6, d = 6, h = 3, wall = '#e8e090', floor = 'carpet' } = {}) {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floor === 'carpet' ? L(TX.carpetTex({ a: '#c9ccd2', b: '#9aa0aa', rx: w, ry: d, seed: 12 })) : L(TX.woodTex({ rx: w / 2, ry: d / 2 }))); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const wm = L(TX.paintTex({ base: wall, rx: 2, ry: 1, grainAmt: 10 }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm); back.position.set(0, h / 2, -d / 2); g.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wm); left.position.set(-w / 2, h / 2, 0); left.rotation.y = Math.PI / 2; g.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wm); right.position.set(w / 2, h / 2, 0); right.rotation.y = -Math.PI / 2; g.add(right);
  const wf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 0.06), LC(0xdfe9ee)); wf.position.set(0, 1.7, -d / 2 + 0.04); g.add(wf);
  const wg = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 0.07), new THREE.MeshBasicMaterial({ color: 0x6f8fa8 })); wg.position.set(0, 1.7, -d / 2 + 0.06); g.add(wg);
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.9), L(TX.clothTex({ base: '#f2ecd0', alt: '#d85a5a', check: 16, weave: false, seed: 40 }))); cur.position.set(-1.35, 1.75, -d / 2 + 0.09); g.add(cur);
  return g;
}
/** sombra de blob sob os personagens (o PS2 usava isso em vez de shadow map). */
export function chair({ s = 1 } = {}) {
  const g = new THREE.Group(), wood = L(TX.woodTex({ base: '#a8743a', seed: 14 }));
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.05 * s, 0.5 * s), wood); seat.position.y = 0.45 * s; g.add(seat);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05 * s, 0.45 * s, 0.05 * s), wood); l.position.set(x * 0.22 * s, 0.225 * s, z * 0.22 * s); g.add(l); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.5 * s, 0.05 * s), wood); back.position.set(0, 0.72 * s, -0.22 * s); g.add(back); return g;
}
export function crate({ s = 1 } = {}) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.5 * s, 0.5 * s), L(TX.woodTex({ base: '#c9a064', seed: 15 }))); m.position.y = 0.25 * s; const g = new THREE.Group(); g.add(m); return g; }
export function blob(r = 0.3) { const [c] = [document.createElement('canvas')]; c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; return m; }
