// Low-poly puppet characters (flat-shaded, ~1.4 units tall) whose face is a swappable pixel decal from faces.js.
// makeChar(def) -> group; poseChar(c, pose, t, opts) animates it; setFace(c, name) swaps the expression.
import * as THREE from './lib/three.module.js';
import { faceTexture, FW, FH } from './faces.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; };
const rad = (d) => (d * Math.PI) / 180;

/** def: { skin, body, legs, hair, hat:'none|cap|cone|horns|crown|helmet|hair|beanie', head:'round|box|tall', torso:'box|cone|round', scale, accent } */
export function makeChar(def = {}) {
  const d = { skin: '#f5c9a0', body: '#d94a3c', legs: '#2f3f8f', hair: '#3a2418', hat: 'hair', head: 'round', torso: 'box', scale: 1, accent: '#ffd93b', ...def };
  const g = new THREE.Group(); const rig = new THREE.Group(); g.add(rig); g.userData.rig = rig; g.userData.def = d;
  const skin = lam(d.skin), body = lam(d.body), legs = lam(d.legs), hair = lam(d.hair), acc = lam(d.accent);
  // legs (pivot at hip)
  const mkLeg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.5, 0); rig.add(p); mesh(new THREE.BoxGeometry(0.2, 0.5, 0.22), legs, 0, -0.25, 0, p); mesh(new THREE.BoxGeometry(0.24, 0.1, 0.32), lam('#222'), 0, -0.5, 0.04, p); return p; };
  g.userData.legL = mkLeg(-0.14); g.userData.legR = mkLeg(0.14);
  // torso
  const tg = new THREE.Group(); tg.position.y = 0.5; rig.add(tg); g.userData.torso = tg;
  if (d.torso === 'cone') mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.55, 6), body, 0, 0.28, 0, tg);
  else if (d.torso === 'round') mesh(new THREE.IcosahedronGeometry(0.34, 0), body, 0, 0.28, 0, tg).scale.y = 0.85;
  else mesh(new THREE.BoxGeometry(0.5, 0.55, 0.3), body, 0, 0.28, 0, tg);
  mesh(new THREE.BoxGeometry(0.52, 0.08, 0.32), acc, 0, 0.04, 0, tg); // belt
  // arms (pivot at shoulder)
  // arms: shoulder pivot -> upper arm -> elbow pivot -> forearm + hand (so "think", "wave" and "point" bend instead of sticking out)
  // joint balls (shoulder, elbow) hide the gap between segments when the arm bends or lifts; arms are 12% thicker than before
  const mkArm = (x, key) => { const p = new THREE.Group(); p.position.set(x, 0.5, 0); tg.add(p); mesh(new THREE.IcosahedronGeometry(0.105, 0), body, 0, 0, 0, p); mesh(new THREE.BoxGeometry(0.16, 0.25, 0.18), body, 0, -0.125, 0, p);
    const e = new THREE.Group(); e.position.y = -0.24; p.add(e); mesh(new THREE.IcosahedronGeometry(0.092, 0), body, 0, 0, 0, e); mesh(new THREE.BoxGeometry(0.14, 0.21, 0.16), body, 0, -0.105, 0, e); mesh(new THREE.BoxGeometry(0.165, 0.11, 0.175), skin, 0, -0.245, 0, e);
    g.userData[key] = p; g.userData[key + 'e'] = e; return p; };
  mkArm(-0.34, 'armL'); mkArm(0.34, 'armR');
  // head
  const hg = new THREE.Group(); hg.position.y = 0.58; tg.add(hg); g.userData.head = hg;
  let hz = 0.36;
  if (d.head === 'box') { mesh(new THREE.BoxGeometry(0.62, 0.52, 0.52), skin, 0, 0.3, 0, hg); hz = 0.265; }
  else if (d.head === 'tall') { mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.62, 8), skin, 0, 0.32, 0, hg); hz = 0.3; }
  else { const h = mesh(new THREE.IcosahedronGeometry(0.4, 1), skin, 0, 0.3, 0, hg); h.scale.set(1.05, 0.92, 0.95); hz = 0.37; }
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTexture('neutral'), transparent: true, alphaTest: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const fw = d.head === 'box' ? 0.56 : d.head === 'tall' ? 0.5 : 0.62;
  const face = mesh(new THREE.PlaneGeometry(fw, fw * (FH / FW)), faceMat, 0, 0.3, hz + 0.012, hg); face.renderOrder = 2; g.userData.face = face; g.userData.faceName = 'neutral';
  // ears
  mesh(new THREE.BoxGeometry(0.06, 0.12, 0.1), skin, -0.42, 0.28, 0, hg); mesh(new THREE.BoxGeometry(0.06, 0.12, 0.1), skin, 0.42, 0.28, 0, hg);
  // hats / hair
  const top = d.head === 'box' ? 0.56 : d.head === 'tall' ? 0.63 : 0.6;
  switch (d.hat) {
    case 'hair': { const rr = d.head === 'box' ? 0.33 : 0.41, yy = d.head === 'box' ? 0.5 : d.head === 'tall' ? 0.62 : 0.5; const h = mesh(new THREE.SphereGeometry(rr, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), hair, 0, yy, -0.05, hg); h.scale.set(1.08, 0.75, 1.02); mesh(new THREE.BoxGeometry(rr * 2.1, 0.34, 0.14), hair, 0, yy - 0.14, -rr * 0.82, hg); break; }
    case 'cap': { const yy = d.head === 'tall' ? 0.62 : 0.52; mesh(new THREE.SphereGeometry(0.42, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), acc, 0, yy, -0.02, hg); mesh(new THREE.BoxGeometry(0.5, 0.04, 0.26), acc, 0, yy + 0.02, 0.38, hg); break; }
    case 'beanie': { const yy = d.head === 'tall' ? 0.62 : 0.5; mesh(new THREE.SphereGeometry(0.43, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), acc, 0, yy, -0.02, hg); mesh(new THREE.SphereGeometry(0.07, 5, 4), lam('#fff'), 0, yy + 0.42, 0, hg); break; }
    case 'cone': { mesh(new THREE.ConeGeometry(0.34, 0.8, 6), acc, 0, top + 0.35, 0, hg); mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 7), acc, 0, top, 0, hg); break; }
    case 'horns': { mesh(new THREE.ConeGeometry(0.09, 0.32, 5), lam('#eee'), -0.3, top, 0, hg).rotation.z = 0.5; mesh(new THREE.ConeGeometry(0.09, 0.32, 5), lam('#eee'), 0.3, top, 0, hg).rotation.z = -0.5; break; }
    case 'crown': { const c = mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.2, 5), lam('#ffd93b'), 0, top + 0.08, 0, hg); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(new THREE.ConeGeometry(0.06, 0.14, 4), lam('#ffd93b'), Math.sin(a) * 0.28, top + 0.24, Math.cos(a) * 0.28, hg); } break; }
    case 'helmet': { mesh(new THREE.SphereGeometry(0.45, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), lam('#8b93a8'), 0, 0.5, -0.02, hg); mesh(new THREE.BoxGeometry(0.08, 0.3, 0.5), acc, 0, 0.62, 0, hg); break; }
    default: break;
  }
  g.scale.setScalar(d.scale);
  return g;
}

export function setFace(c, name) {
  const u = c.userData; if (u.faceName === name) return; u.faceName = name;
  u.face.material.map = faceTexture(name); u.face.material.needsUpdate = true;
}

// Rotation about Z swings the hanging arm sideways: tip = (sin a, -cos a). The left arm sits at x<0, so "outward" is a NEGATIVE angle there and positive on the right.
// out('L'|'R', a) takes a >= 0 as "degrees of lift away from the body" for either side (the old code used the same sign for both and crossed the arms through the torso).
const out = (side, a) => (side === 'L' ? -a : a);
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Poses: idle walk run jump wave point cheer fall shock sleep dance punch hurt think sit. t = seconds (jump/fall/punch use t as 0..1 progress).
 *  Cada pose já traz "sobreposição" (overlapping action): cabeça e antebraço atrasam em relação ao tronco, o peso do corpo troca de lado
 *  e a respiração nunca para, então nada congela entre um gesto e outro. */
const PROGRESS_POSES = new Set(['jump', 'punch', 'hurt']);   // pose cujo t é progresso 0..1 (não segundos)
function poseRaw(c, pose = 'idle', t = 0, o = {}) {
  const u = c.userData, rig = u.rig; const S = o.speed || 1;
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); u.torso.rotation.set(0, 0, 0); u.torso.scale.set(1, 1, 1); u.head.rotation.set(0, 0, 0);
  u.legL.rotation.set(0, 0, 0); u.legR.rotation.set(0, 0, 0); u.armL.rotation.set(0, 0, 0); u.armR.rotation.set(0, 0, 0); u.armLe.rotation.set(-0.12, 0, 0); u.armRe.rotation.set(-0.12, 0, 0); u.head.position.y = 0.58;
  const w = t * S;
  switch (pose) {
    case 'idle': {
      const sh = Math.sin(w * 0.9);                                  // troca de peso lenta entre as pernas
      rig.position.x = sh * 0.025; rig.rotation.z = sh * 0.012; u.torso.rotation.z = -sh * 0.03; u.torso.rotation.y = Math.sin(w * 0.55) * 0.06;
      u.head.rotation.z = Math.sin(w * 1.1 - 0.7) * 0.045; u.head.rotation.y = Math.sin(w * 0.55 - 0.6) * 0.09; u.head.rotation.x = Math.sin(w * 0.8 - 1.2) * 0.025;
      u.legL.rotation.z = out('L', Math.max(0, sh) * 0.04); u.legR.rotation.z = out('R', Math.max(0, -sh) * 0.04);
      u.armL.rotation.z = out('L', 0.1 + Math.sin(w * 1.1 - 1.0) * 0.035); u.armR.rotation.z = out('R', 0.1 + Math.sin(w * 1.1 - 1.4) * 0.035);
      u.armL.rotation.x = Math.sin(w * 0.9 + 0.4) * 0.05; u.armR.rotation.x = -Math.sin(w * 0.9 + 0.4) * 0.05; break; }
    case 'walk': case 'run': {
      const run = pose === 'run', k = run ? 9 : 6, a = run ? 0.95 : 0.55, s = Math.sin(w * k), c2 = Math.cos(w * k);
      u.legL.rotation.x = s * a; u.legR.rotation.x = -s * a;
      u.armL.rotation.x = -Math.sin(w * k - 0.35) * a * 0.9; u.armR.rotation.x = Math.sin(w * k - 0.35) * a * 0.9;   // braços atrasados em relação às pernas
      u.armLe.rotation.x = -(run ? 1.1 : 0.3) * (0.4 + 0.6 * sm(0.5 + 0.5 * Math.sin(w * k - 0.35))); u.armRe.rotation.x = -(run ? 1.1 : 0.3) * (0.4 + 0.6 * sm(0.5 - 0.5 * Math.sin(w * k - 0.35)));
      rig.position.y = Math.abs(c2) * (run ? 0.1 : 0.05); rig.position.x = Math.sin(w * k) * (run ? 0.02 : 0.03);
      u.torso.rotation.x = run ? 0.22 : 0.05; u.torso.rotation.z = s * 0.04; u.torso.rotation.y = -s * (run ? 0.2 : 0.12);   // quadril e ombros giram em contrafase
      u.head.rotation.y = s * (run ? 0.2 : 0.12); u.head.rotation.x = -(run ? 0.16 : 0.03) + Math.abs(c2) * 0.02; u.head.rotation.z = -s * 0.03; break; }   // cabeça se estabiliza
    case 'jump': { const p = Math.max(0, Math.min(1, t)); const air = Math.sin(Math.PI * sm(p)); const crouch = p < 0.18 ? sm(p / 0.18) : p > 0.9 ? sm((1 - p) / 0.1) : 0;
      rig.position.y = air * (o.height ?? 1.2) - crouch * 0.15; u.legL.rotation.x = u.legR.rotation.x = crouch * -0.6 + air * 0.5; u.armL.rotation.z = u.armR.rotation.z = 0; u.armL.rotation.x = u.armR.rotation.x = lerp(0.4, -2.6, air); u.torso.rotation.x = crouch * 0.25 - air * 0.1; break; }
    case 'wave': { const sw = Math.sin(w * 9);
      u.armR.rotation.z = out('R', 2.35 + Math.sin(w * 4.5 - 0.5) * 0.06); u.armRe.rotation.x = 0; u.armRe.rotation.z = out('R', 0.55 + sw * 0.5);   // antebraço balança, ombro quase parado
      u.armL.rotation.z = out('L', 0.1 + Math.sin(w * 1.1) * 0.03); u.head.rotation.z = -0.06 + Math.sin(w * 4.5 - 0.9) * 0.03; u.head.rotation.y = -0.1;
      u.torso.rotation.z = -0.02 + Math.sin(w * 4.5 - 0.3) * 0.015; u.torso.rotation.y = -0.08; rig.position.y = Math.abs(sw) * 0.01; break; }
    case 'point': { const br = Math.sin(w * 1.6); u.armR.rotation.x = -1.5 + br * 0.02; u.armR.rotation.z = out('R', 0.1); u.armRe.rotation.x = 0; u.armL.rotation.z = out('L', 0.1 + br * 0.02); u.torso.rotation.y = -0.2; u.head.rotation.y = 0.12 + Math.sin(w * 0.9) * 0.03; u.head.rotation.x = Math.sin(w * 0.8 - 1) * 0.02; break; }
    case 'cheer': { const b = Math.abs(Math.sin(w * 7)), sw = Math.sin(w * 7); u.armL.rotation.z = out('L', 2.7 + sw * 0.1); u.armR.rotation.z = out('R', 2.7 - sw * 0.1); u.armLe.rotation.z = out('L', 0.3 + b * 0.25); u.armRe.rotation.z = out('R', 0.3 + b * 0.25); rig.position.y = b * 0.18;
      u.legL.rotation.z = out('L', 0.12); u.legR.rotation.z = out('R', 0.12); u.torso.scale.y = 1 + (1 - b) * 0.03; u.head.rotation.x = -0.1 - b * 0.06; u.head.rotation.z = sw * 0.04; break; }   // agacha um pouco ao pousar
    case 'fall': u.armL.rotation.z = out('L', 2.4 + Math.sin(w * 20) * 0.2); u.armR.rotation.z = out('R', 2.4 - Math.sin(w * 20) * 0.2); u.legL.rotation.x = 0.5 + Math.sin(w * 18) * 0.3; u.legR.rotation.x = -0.4 - Math.sin(w * 18) * 0.3; rig.rotation.z = Math.sin(w * 4) * 0.2; break;
    case 'shock': u.armL.rotation.z = out('L', 0.5); u.armR.rotation.z = out('R', 0.5); u.armL.rotation.x = -0.5; u.armR.rotation.x = -0.5; u.armLe.rotation.x = -1.3; u.armRe.rotation.x = -1.3; rig.position.x = Math.sin(w * 60) * 0.015; u.head.position.y = 0.58 + 0.04; u.torso.rotation.x = -0.12; u.torso.scale.y = 1 + Math.sin(w * 6) * 0.012; break;
    case 'sleep': rig.rotation.z = Math.PI / 2; rig.position.y = 0.3; rig.position.x = 0.1; u.torso.scale.y = 1 + Math.sin(w * 1.6) * 0.03; u.head.rotation.z = -0.1; break;
    case 'dance': { const s = Math.sin(w * 8), s2 = Math.sin(w * 8 - 0.5); rig.position.y = Math.abs(s) * 0.12; rig.position.x = Math.sin(w * 4) * 0.08; u.armL.rotation.z = out('L', 1.3 + s * 0.8); u.armR.rotation.z = out('R', 1.3 - s * 0.8); u.armLe.rotation.z = out('L', 0.3 + s2 * 0.3); u.armRe.rotation.z = out('R', 0.3 - s2 * 0.3);
      u.torso.rotation.z = s * 0.15; u.torso.rotation.y = Math.sin(w * 4) * 0.25; u.legL.rotation.x = s * 0.5; u.legR.rotation.x = -s * 0.5; u.head.rotation.z = -s2 * 0.15; u.head.rotation.y = -Math.sin(w * 4 - 0.4) * 0.15; break; }
    case 'punch': { const p = sm(Math.min(1, t * 2)) * (1 - sm(Math.max(0, t * 2 - 1))); u.armR.rotation.x = -1.57 * p; u.armRe.rotation.x = -0.12 - 1.2 * (1 - p); u.torso.rotation.y = -0.4 * p; u.armL.rotation.x = 0.5 * p; u.legL.rotation.x = 0.4 * p; rig.position.z = 0.1 * p; break; }
    case 'hurt': { const p = Math.max(0, 1 - t); u.torso.rotation.x = -0.5 * p; rig.position.z = -0.25 * p; u.armL.rotation.z = out('L', 0.6 * p); u.armR.rotation.z = out('R', 0.6 * p); u.head.rotation.x = -0.3 * p; break; }
    case 'think': { const br = Math.sin(w * 1.5); u.armR.rotation.x = -0.75; u.armR.rotation.z = -0.28; u.armRe.rotation.x = -2.25 + br * 0.03; u.armRe.rotation.z = 0.2; u.armL.rotation.z = out('L', 0.1 + Math.sin(w * 1.1 - 1) * 0.03);
      u.head.rotation.z = 0.1 + Math.sin(w * 0.8) * 0.03; u.head.rotation.x = 0.05 + Math.sin(w * 1.2) * 0.025; u.head.rotation.y = Math.sin(w * 0.6 - 0.5) * 0.1; u.torso.rotation.y = Math.sin(w * 0.6) * 0.04; rig.position.x = Math.sin(w * 0.9) * 0.015; break; }
    case 'sit': { const br = Math.sin(w * 1.6); rig.position.y = -0.22; u.armLe.rotation.x = u.armRe.rotation.x = -0.5; u.legL.rotation.x = u.legR.rotation.x = -1.5; u.armL.rotation.z = out('L', 0.1 + br * 0.015); u.armR.rotation.z = out('R', 0.1 + br * 0.015);
      u.head.rotation.y = Math.sin(w * 0.5 - 0.6) * 0.1; u.head.rotation.z = Math.sin(w * 0.9 - 0.8) * 0.03; u.torso.rotation.y = Math.sin(w * 0.5) * 0.04; break; }
    default: break;
  }
  if (pose !== 'idle' && pose !== 'cheer' && pose !== 'shock' && pose !== 'sleep' && !PROGRESS_POSES.has(pose)) u.torso.scale.y = 1 + Math.sin(w * 2.4) * 0.012;   // respiração contínua em todas as poses de tempo
  if (pose === 'idle') u.torso.scale.y = 1 + Math.sin(w * 2.4) * 0.018;
  if (o.look != null) u.head.rotation.y = o.look;
}

// ---- mistura entre poses (sem estado): o story troca de pose de um quadro para o outro; sem isto o boneco "teleporta". ----
const jointsOf = (c) => { const u = c.userData; return [u.rig.position, u.rig.rotation, u.torso.rotation, u.torso.scale, u.head.rotation, u.head.position, u.legL.rotation, u.legR.rotation, u.armL.rotation, u.armR.rotation, u.armLe.rotation, u.armRe.rotation]; };
const snap = (c) => jointsOf(c).map((j) => [j.x, j.y, j.z]);
/** poseChar(c, pose, t, {speed, height, look, from:{pose,t,speed}, mix}) — com `from` e `mix` (0..1, pode passar de 1 para dar o "overshoot") mistura a pose anterior com a atual. */
export function poseChar(c, pose = 'idle', t = 0, o = {}) {
  if (!o.from || o.mix == null || Math.abs(o.mix - 1) < 1e-4) { poseRaw(c, pose, t, o); return; }
  poseRaw(c, o.from.pose, o.from.t, { ...o, speed: o.from.speed ?? o.speed }); const A = snap(c);
  poseRaw(c, pose, t, o);
  const m = o.mix, J = jointsOf(c);
  J.forEach((j, i) => { j.x = lerp(A[i][0], j.x, m); j.y = lerp(A[i][1], j.y, m); j.z = lerp(A[i][2], j.z, m); });
  if (o.look != null) c.userData.head.rotation.y = o.look;
}
export const isProgressPose = (p) => PROGRESS_POSES.has(p);
export const POSES = ['idle', 'walk', 'run', 'jump', 'wave', 'point', 'cheer', 'fall', 'shock', 'sleep', 'dance', 'punch', 'hurt', 'think', 'sit'];
