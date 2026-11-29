// Motor ps2 (estilo "PS2/Sims": modelos simples com TEXTURA fotográfica, filtro bilinear borrado, FOV largo, câmera POV, efeitos de edição estilo Sims).
// Contrato com o driver (scripts/engine_render.mjs): canvas #c 1080x1920, window.renderFrame(f), window.ready. Independente dos motores lowpoly/cartoon/retro.
import * as THREE from './lib/three.module.js';
import * as M from './models.js';
import { FX } from './fx.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30;
const out = document.getElementById('c'), ctx = out.getContext('2d');
const PS = (STORY.STYLE && STORY.STYLE.pixelScale) || 3;               // 3 => render interno 360x640, ampliado com filtro bilinear (o "borrado" do original)
const gl = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W / PS), Math.round(H / PS), false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(70, W / H, 0.05, 200);
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = { linear: (t) => t, inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const SCENES = {
  yard: (o) => { const g = new THREE.Group(); g.add(M.ground({ rx: 14 })); const h = M.house(); h.position.set(0, 0, -7); g.add(h); const bg = o.bg || 0x8ec5f0; return { g, bg, fog: 60 }; },
  room: (o) => { const g = new THREE.Group(); g.add(M.room({ wall: o.wall || '#e8e090' })); return { g, bg: 0xdfe3ea, fog: 40 }; },
  bedroom: (o) => { const g = new THREE.Group(); g.add(M.room({ wall: o.wall || '#cfe3a8' })); const b = M.bed(); b.position.set(0, 0, -1.2); g.add(b); return { g, bg: 0xdfe3ea, fog: 40 }; },
};
const PROPS = { chair: M.chair, crate: M.crate, rug: M.rug, book: M.book, bed: M.bed, house: M.house, ground: M.ground };
const built = {};

function build(shot) {
  if (built[shot.id]) return built[shot.id];
  const sc = SCENES[(shot.scene && shot.scene.type) || shot.scene || 'room']((typeof shot.scene === 'object' && shot.scene) || {});
  const scene = new THREE.Scene(); scene.background = new THREE.Color(sc.bg); scene.fog = new THREE.Fog(sc.bg, 8, sc.fog);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb89a70, 1.05)); const sun = new THREE.DirectionalLight(0xfff1d6, 1.15); sun.position.set(4, 8, 5); scene.add(sun); scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  scene.add(sc.g);
  const actors = (shot.actors || []).map((a) => { const rig = a.type === 'human' ? M.makeHuman(a.opts) : M.makeCat(a.opts); const b = M.blob((a.type === 'human' ? 0.45 : 0.32) * (a.opts?.size || 1)); const holder = new THREE.Group(); holder.add(rig.root); holder.add(b); scene.add(holder); return { a, rig, holder, blobM: b }; });
  const props = (shot.props || []).map((p) => { const o = PROPS[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.y = (p.rotY || 0) * D; if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return o; });
  const fx = (shot.fx || []).map((f) => { const o = FX[f.type](f.opts || {}); o.position.set(...(f.pos || [0, 0, 0])); if (f.rot) o.rotation.set(...f.rot.map((v) => v * D)); scene.add(o); return { f, o }; });
  return (built[shot.id] = { scene, actors, props, fx });
}

function shotAt(f) { return STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1]; }
function hand(t, a) { return [Math.sin(t * 1.7) * a, Math.sin(t * 2.3 + 1) * a, Math.sin(t * 1.3 + 2) * a * 0.6]; }

function drawCaptions(f) {
  const t = f / FPS, words = STORY.WORDS || [];
  const w = words.find((x) => t >= x.s && t < x.e + 0.04) || null;
  const st = Object.assign({ color: '#ffd52a', stroke: '#6a0a12', size: 92, y: 0.665, font: 'bold %spx "Courier New", Courier, monospace' }, STORY.CAPTION || {});
  if (w && !new URLSearchParams(location.search).has('nocap')) {
    ctx.font = st.font.replace('%s', st.size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = st.size * 0.2; ctx.strokeStyle = st.stroke; ctx.strokeText(w.w.toLowerCase(), W / 2, H * st.y); ctx.fillStyle = st.color; ctx.fillText(w.w.toLowerCase(), W / 2, H * st.y);
  }
  if (STORY.WATERMARK) { ctx.font = 'bold 44px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.fillText(STORY.WATERMARK, W / 2, H * 0.72); }
}

window.renderFrame = (f) => {
  const shot = shotAt(f), B = build(shot), t = (f - shot.a) / FPS, dur = Math.max(1, shot.b - shot.a), u = clamp((f - shot.a) / dur);
  const eu = (ease[shot.ease || 'inOut'] || ease.inOut)(u);
  B.actors.forEach(({ a, rig, holder }) => {
    const e = (ease[a.ease || 'inOut'])(u), pos = a.to && a.to.pos ? lerp3(a.pos || [0, 0, 0], a.to.pos, e) : (a.pos || [0, 0, 0]);
    holder.position.set(...pos); holder.rotation.y = ((a.rotY || 0) + ((a.to && a.to.rotY !== undefined) ? (a.to.rotY - (a.rotY || 0)) * e : 0)) * D; holder.scale.setScalar(a.scale || 1);
    const anim = a.anim || 'idle', tt = t + (a.t0 || 0); (a.type === 'human' ? M.poseHuman : M.poseCat)(rig, anim, tt, a.p || {});
    if (a.lift) rig.root.position.y = a.lift;
  });
  B.fx.forEach(({ f: ff, o }) => { if (o.userData.update) o.userData.update(t); if (ff.bob) o.position.y = (ff.pos?.[1] || 0) + Math.sin(t * 3) * ff.bob; if (ff.in !== undefined) o.visible = t >= ff.in && t <= (ff.out ?? 1e9); });
  const c = shot.cam || { from: { pos: [0, 1.2, 3], look: [0, 0.5, 0], fov: 70 } }, A = c.from, Z = c.to || c.from;
  const pos = lerp3(A.pos, Z.pos || A.pos, eu), look = lerp3(A.look, Z.look || A.look, eu), fov = (A.fov || 70) + (((Z.fov ?? A.fov) || 70) - (A.fov || 70)) * eu, hh = hand(f / FPS, c.hand ?? 0.012);
  camera.fov = fov; camera.up.set(0, 1, 0); camera.position.set(pos[0] + hh[0], pos[1] + hh[1], pos[2] + hh[2]); camera.lookAt(look[0], look[1], look[2]); if (c.roll) camera.rotateZ(c.roll * D); camera.updateProjectionMatrix();
  renderer.render(B.scene, camera);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'saturate(1.22) contrast(1.06) brightness(1.03)'; ctx.drawImage(gl, 0, 0, W, H); ctx.filter = 'none';
  drawCaptions(f);
};
window.ready = true;
