// Motor próprio (ponto de partida neutro). Contrato com o driver (scripts/engine_render.mjs): canvas #c 1080x1920, window.renderFrame(f), window.ready.
// A skill reescreve livremente (render, câmera, filtros, legendas, transições); o que fica é o contrato acima e o story.js (FPS, TOTAL, WORDS, SHOTS).
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { FX, SCREEN } from './fx.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30;
const out = document.getElementById('c'), ctx = out.getContext('2d');
const PS = (STORY.STYLE && STORY.STYLE.pixelScale) || 1;
const gl = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: PS === 1, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W / PS), Math.round(H / PS), false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 200);
const D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = { linear: (t) => t, inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const built = {};

function build(shot) {
  if (built[shot.id]) return built[shot.id];
  const sc = REGISTRY.scenes[(shot.scene && shot.scene.type) || shot.scene || Object.keys(REGISTRY.scenes)[0]]((typeof shot.scene === 'object' && shot.scene) || {});
  const scene = new THREE.Scene(); scene.background = new THREE.Color(sc.bg); scene.fog = new THREE.Fog(sc.bg, 8, sc.fog);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.0)); const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(4, 8, 5); scene.add(sun);
  scene.add(sc.g);
  const actors = (shot.actors || []).map((a) => { const rig = REGISTRY.actors[a.type](a.opts || {}); const holder = new THREE.Group(); holder.add(rig.root); scene.add(holder); return { a, rig, holder }; });
  const props = (shot.props || []).map((p) => { const o = REGISTRY.props[p.type](p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.y = (p.rotY || 0) * D; if (p.scale) o.scale.setScalar(p.scale); scene.add(o); return o; });
  const fx = (shot.fx || []).map((f) => { const o = FX[f.type](f.opts || {}); o.position.set(...(f.pos || [0, 0, 0])); scene.add(o); return { f, o }; });
  return (built[shot.id] = { scene, actors, props, fx });
}
const shotAt = (f) => STORY.SHOTS.find((s) => f >= s.a && f <= s.b) || STORY.SHOTS[STORY.SHOTS.length - 1];

function drawCaptions(f) {
  const t = f / FPS, w = (STORY.WORDS || []).find((x) => t >= x.s && t < x.e + 0.04);
  const st = Object.assign({ color: '#ffffff', stroke: '#000000', size: 90, y: 0.7, font: 'bold %spx sans-serif' }, STORY.CAPTION || {});
  if (w && !new URLSearchParams(location.search).has('nocap')) {
    ctx.font = st.font.replace('%s', st.size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = st.size * 0.2; ctx.strokeStyle = st.stroke; ctx.strokeText(w.w, W / 2, H * st.y); ctx.fillStyle = st.color; ctx.fillText(w.w, W / 2, H * st.y);
  }
}

window.renderFrame = (f) => {
  const shot = shotAt(f), B = build(shot), t = (f - shot.a) / FPS, u = clamp((f - shot.a) / Math.max(1, shot.b - shot.a));
  const eu = (ease[shot.ease || 'inOut'] || ease.inOut)(u);
  B.actors.forEach(({ a, rig, holder }) => {
    const e = (ease[a.ease || 'inOut'])(u), pos = a.to && a.to.pos ? lerp3(a.pos || [0, 0, 0], a.to.pos, e) : (a.pos || [0, 0, 0]);
    holder.position.set(...pos); holder.rotation.y = (a.rotY || 0) * D; holder.scale.setScalar(a.scale || 1);
    rig.pose(a.anim || 'idle', t + (a.t0 || 0), a.p || {});
  });
  B.fx.forEach(({ f: ff, o }) => { if (o.userData.update) o.userData.update(t); });
  const c = shot.cam || { from: { pos: [0, 1.5, 4], look: [0, 0.5, 0], fov: 50 } }, A = c.from, Z = c.to || c.from;
  const pos = lerp3(A.pos, Z.pos || A.pos, eu), look = lerp3(A.look, Z.look || A.look, eu), fov = (A.fov || 50) + (((Z.fov ?? A.fov) || 50) - (A.fov || 50)) * eu;
  camera.fov = fov; camera.position.set(...pos); camera.lookAt(...look); camera.updateProjectionMatrix();
  renderer.render(B.scene, camera);
  ctx.imageSmoothingEnabled = true; SCREEN.grade(ctx); ctx.drawImage(gl, 0, 0, W, H); ctx.filter = 'none';
  drawCaptions(f);
};
window.ready = true;
