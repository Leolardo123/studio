// PERSONAGEM do motor animacao-melhoria-continua (v2.1, 2026-11-25): corpo PS1 e rostos em pixel art do estilo CRT
// (chars_crt.js / faces_crt.js, cópias isoladas), com a API do boneco deste motor por cima:
//   boneco(o) -> { root, pose(anim, t, p), height }
//   o: { scale, outfit (tshirt shirt suit labcoat hoodie jacket overalls armor uniform vest dress robe sweater tank), shirt, pants, shoes, skin,
//        hair: 'short'|'long'|'bob'|'pony'|'bun'|'spiky'|'afro'|'mohawk'|'bald'|'curly'|false, hairColor, hat: 'hard'|'police'|'top'|'cap'|'beanie'|'helmet'|…,
//        hatColor, glasses, beard, accessories: [...], build: slim|average|strong|chubby|kid, variant (figurante sorteado), seed }
//   anim: stand wave cheer cover point tpose hold crouch think shrug sit push brace jump fall flip walk run  (+ as da CRT: talk look_up carry type dance shock hurt punch sleep)
//   p: { face: <preset CRT, ex. 'shocked'> | eyes/mouth/brow (traduzidos para um rosto CRT), nod, look (graus), dist, _prev, _since, blink: false }
// Troca de pose: antecipação + overshoot em 9 q (M.POSE_FRAMES), misturando as juntas da pose anterior; caminhada pela distância (pé não desliza).
import * as THREE from './lib/three.module.js';
import { makeChar, poseRaw, jointsOf, snap } from './chars_crt.js';
import { faceTexture } from './faces_crt.js';
import { D, V, seeded, hex } from './geo.js';
import { M } from './anim.js';

export const PAL = {
  skin: ['#f5c9a0', '#e6a86e', '#c8865a', '#9a6040', '#7a4a30', '#f2cfa8'],
  hair: ['#3a2418', '#1c1410', '#6a4024', '#c89a50', '#8a3a1a', '#2a2a30', '#d8d0c0'],
  shirt: ['#f2c230', '#e84a3a', '#2a8ae0', '#3ab060', '#f08ab0', '#f4f4f0', '#8a5ac8', '#f08a2a', '#2ac0b0'],
  pants: ['#2c4a8c', '#3a3a44', '#6a5038', '#1c2a4a', '#8a7a5a', '#4a6a8a'],
  shoes: ['#2a5ae0', '#f4f4f0', '#1a1a1e', '#c8282a', '#6a4a2a'],
};
const css = (c) => (c === undefined || c === null ? undefined : typeof c === 'number' ? hex(c) : c);
const HATMAP = { hard: 'hardhat', top: 'tophat', police: 'none' };
// pose deste motor -> pose da CRT (as que faltam são montadas em EXTRA por cima de 'idle')
const BASE = { stand: 'idle', hold: 'carry', cover: 'idle', push: 'idle', brace: 'idle', tpose: 'idle', fall: 'idle', flip: 'idle' };
const out = (side, a) => (side === 'L' ? -a : a);
const EXTRA = {
  cover: (u) => { for (const s of ['L', 'R']) { u['arm' + s].rotation.x = -2.05; u['arm' + s].rotation.z = out(s, 0.32); u['arm' + s + 'e'].rotation.x = -2.15; u['arm' + s + 'e'].rotation.z = out(s, -0.35); } u.head.rotation.x = 0.18; u.torso.rotation.x = 0.1; },
  push: (u) => { for (const s of ['L', 'R']) { u['arm' + s].rotation.x = -1.45; u['arm' + s].rotation.z = out(s, 0.08); u['arm' + s + 'e'].rotation.x = -0.15; } u.torso.rotation.x = 0.28; u.legL.rotation.x = -0.35; u.legR.rotation.x = 0.3; if (u.legLk) u.legLk.rotation.x = 0.4; },
  brace: (u) => { for (const s of ['L', 'R']) { u['arm' + s].rotation.x = -2.2; u['arm' + s].rotation.z = out(s, 0.45); u['arm' + s + 'e'].rotation.x = -1.7; } u.torso.rotation.x = -0.18; u.head.rotation.y = 0.55; u.head.rotation.x = 0.1; u.legL.rotation.x = 0.15; u.legR.rotation.x = -0.2; if (u.legLk) { u.legLk.rotation.x = 0.35; u.legRk.rotation.x = 0.35; } },
  tpose: (u) => { u.armL.rotation.z = out('L', 1.57); u.armR.rotation.z = out('R', 1.57); u.armLe.rotation.x = 0; u.armRe.rotation.x = 0; },
  fall: (u) => { u.rig.rotation.x = -Math.PI / 2; u.rig.position.y = 0.16; u.armL.rotation.z = out('L', 1.0); u.armR.rotation.z = out('R', 1.2); u.legL.rotation.z = out('L', 0.15); u.legR.rotation.z = out('R', 0.2); u.head.rotation.y = 0.3; },
  flip: (u) => { u.rig.rotation.z = Math.PI; u.rig.position.y = 1.85; u.armL.rotation.z = out('L', 2.4); u.armR.rotation.z = out('R', 2.4); },
};
const PROGRESS = { jump: 0.8 };   // poses da CRT cujo t é progresso 0..1 (duração em s)
const poseEase = (t) => { t = Math.max(0, Math.min(1, t)); if (t < 0.2) return -0.06 * Math.sin((t / 0.2) * Math.PI); const u = (t - 0.2) / 0.8 - 1, s = 1.4; return u * u * ((s + 1) * u + s) + 1; };
// expressão deste motor -> rosto CRT [olho, sobrancelha, boca, extra]
function faceSpec(p) {
  if (p.face) return p.face;
  const e = p.eyes || 'dot', m = p.mouth || 'smile', b = p.brow || 0;
  const eye = { dot: 'open', wide: 'wide', closed: 'closed', happy: 'happy', angry: 'angry', side: 'look_r' }[e] || 'open';
  const mouth = { smile: 'smile', grin: 'grin', o: e === 'wide' ? 'big_o' : 'o', sad: 'frown', flat: 'flat', shout: 'shout', teeth: 'teeth' }[m] || 'smile';
  const brow = e === 'angry' || b < -0.4 ? 'angry' : b > 0.4 ? (e === 'wide' ? 'high' : 'worry') : e === 'happy' || m === 'grin' ? 'up' : 'none';
  const extra = e === 'wide' && b > 0.6 ? 'sweat' : null;
  return [eye, brow, mouth, extra];
}

export function boneco(o = {}) {
  const R = o.variant !== undefined ? seeded(o.variant + 7) : null, pick = (arr, def) => (R ? arr[Math.floor(R() * arr.length)] : def);
  const outfit = o.outfit || (o.hat === 'police' ? 'uniform' : o.hat === 'top' ? 'suit' : 'tshirt');
  const uni = outfit === 'uniform' ? '#1c2448' : outfit === 'suit' ? '#2a2a30' : null;
  const hairStyle = o.hair === false ? 'bald' : o.hair === 'curly' ? 'afro' : (typeof o.hair === 'string' ? o.hair : (R ? ['short', 'spiky', 'bob', 'pony', 'bun', 'short', 'long'][Math.floor(R() * 7)] : 'short'));
  const acc = [...(o.accessories || [])]; if (o.glasses) acc.push('glasses'); if (o.beard) acc.push('beard'); if (outfit === 'uniform' && o.hat === 'police') acc.push('badge');
  const S = (o.scale || 1) * 1.22;
  const def = { skin: css(o.skin) ?? pick(PAL.skin, '#e6a86e'), body: css(o.shirt) ?? uni ?? pick(PAL.shirt, '#f2c230'), legs: css(o.pants) ?? uni ?? pick(PAL.pants, '#2c4a8c'),
    shoes: css(o.shoes) ?? (uni ? '#1a1a1e' : pick(PAL.shoes, '#2a5ae0')), hair: css(o.hairColor) ?? pick(PAL.hair, '#3a2418'), accent: css(o.hatColor) ?? (o.hat === 'hard' ? '#f2c230' : pick(['#ffd93b', '#e84a3a', '#2a8ae0', '#f4f4f0'], '#ffd93b')),
    outfit, hairStyle, hat: HATMAP[o.hat] ?? (o.hat || 'hair'), accessories: acc, build: o.build || 'average', scale: S, logo: o.logo };
  const c = makeChar(def), u = c.userData, root = new THREE.Group(); root.add(c);
  if (o.hat === 'police') {   // capacete de bobby (Londres, séc. XIX): não existe na CRT
    const m = new THREE.MeshLambertMaterial({ color: '#1c2448', flatShading: true }), top = 0.365;
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.32, 8), m); a.position.y = top + 0.13; u.head.add(a);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), m); b.position.y = top + 0.29; u.head.add(b);
    const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), new THREE.MeshLambertMaterial({ color: '#d8c070', flatShading: true })); k.position.set(0, top + 0.12, 0.19); u.head.add(k);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 10), m); br.position.y = top - 0.02; u.head.add(br);
  }
  const seed = (o.seed ?? o.variant ?? 3) * 1.37;
  let faceKey = '';
  const apply = (anim, t, p, dist) => {
    let tt = t + seed;
    if (anim === 'walk' || anim === 'run') tt = dist !== undefined && dist > 0.001 ? dist * (anim === 'run' ? 0.231 : 0.54) : t;
    else if (PROGRESS[anim]) tt = Math.min(1, (p._since ?? t) / PROGRESS[anim]);
    poseRaw(c, BASE[anim] || anim, tt, {});
    if (EXTRA[anim]) { EXTRA[anim](u); if (anim !== 'tpose') { const b = Math.sin(t * 2.3 + seed), w = Math.sin(t * 0.8 + seed * 2);   // vida nas poses montadas: respiração e leve balanço (nunca congela)
      u.torso.rotation.x += b * 0.025; u.head.rotation.y += w * 0.06; u.head.rotation.x += Math.sin(t * 1.3 + seed) * 0.03; for (const sd of ['L', 'R']) if (u['arm' + sd]) u['arm' + sd].rotation.x += b * 0.03; } }
  };
  const pose = (anim, t, p = {}) => {
    const k = p._since === undefined || !p._prev || p._prev === anim ? 1 : poseEase((p._since * 30) / M.POSE_FRAMES);
    if (Math.abs(k - 1) > 1e-3) { apply(p._prev, t, { ...p, _since: undefined }, p.dist); const A = snap(c); apply(anim, t, p, p.dist); jointsOf(c).forEach((j, i) => { j.x = A[i][0] + (j.x - A[i][0]) * k; j.y = A[i][1] + (j.y - A[i][1]) * k; j.z = A[i][2] + (j.z - A[i][2]) * k; }); }
    else apply(anim, t, p, p.dist);
    if (p.look !== undefined) u.head.rotation.y = p.look * D;
    if (p.nod) u.head.rotation.x += p.nod * D;
    let spec = faceSpec(p);
    if (p.blink !== false && Array.isArray(spec) && !['closed', 'happy'].includes(spec[0])) { const per = 2.6 + ((seed * 7) % 1.4), ph = (t + seed) % per; if (ph < 0.1) spec = ['closed', ...spec.slice(1)]; }
    const fk = JSON.stringify(spec); if (fk !== faceKey) { faceKey = fk; u.face.material.map = faceTexture(spec, true); u.face.material.needsUpdate = true; }
  };
  const H = 1.85 * S;
  root.userData.anchors = { head: V(0, H + 0.1, 0), chest: V(0, H * 0.6, 0.25), feet: V(0, 0.05, 0), hand: V(0.4, H * 0.5, 0.2) };
  root.userData.solidBox = { min: [-0.3 * S, 0, -0.17 * S], max: [0.3 * S, H, 0.17 * S] };
  root.userData.headBone = u.head; root.userData.isActor = true; root.userData.headY = H - 0.22 * S;
  pose('stand', 0, {});
  return { root, pose, height: H };
}
