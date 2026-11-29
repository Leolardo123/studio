// retro-crt-short engine: low-poly 3D at LW x LH (nearest) -> HUD overlay -> transition -> dither -> CRT pass -> canvas 1080x1920.
// Contract with the renderer (scripts/cartoon_render.mjs): window.renderFrame(f), window.TOTAL, window.ready.
import * as THREE from './lib/three.module.js';
import * as S from './story.js';
import { makeCrt, TRANSITIONS, CRT_DEFAULTS } from './crt.js';
import { buildEnv, PROPS, registerBible, ENV_PRESETS } from './props.js';
import { BIBLE } from './bible.js';
import { makeCaptions, CAP_DEFAULTS } from './captions.js';
import { makeView } from './edits.js';
let WORDS = []; try { WORDS = (await import('./words.js')).WORDS || []; } catch { /* episódio sem words.js: sem legenda */ }
import { makeChar, poseChar, setFace, isProgressPose } from './chars.js';
import { faceSheet, FACE_NAMES } from './faces.js';
import { texSheet } from './pixeltex.js';
import { makeSprites } from './sprites.js';
import { makeExplain, drawText } from './explain.js';

registerBible(BIBLE);
THREE.ColorManagement.enabled = false;   // retro: colours are used exactly as written, no sRGB round trips
const NOCAP = new URLSearchParams(location.search).has('nocap');   // ?nocap=1: quadro sem legenda (fundo de miniatura)
const V = makeView(S);   // story.js + edits.json (overlay do editor; nada do story.js é alterado)
try { const r = await fetch('edits.json', { cache: 'no-store' }); if (r.ok) V.set(await r.json()); } catch { /* sem edits */ }
const W = 1080, H = 1920, PIX = S.PIX || 4, LW = Math.round(W / PIX), LH = Math.round(H / PIX);
const FPS = S.FPS || 30;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;

const rt = new THREE.WebGLRenderTarget(LW, LH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false });
const crt = makeCrt(renderer, LW, LH, W, H);
const caps = makeCaptions();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, LW / LH, 0.1, 400);
const amb = new THREE.AmbientLight('#ffffff', 1), sun = new THREE.DirectionalLight('#ffffff', 1);
scene.add(amb, sun, sun.target);

// ---------- sky (gradient + optional stars), follows the camera ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, stars: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 16, 8), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, hor; uniform float stars; varying vec3 vP;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ float y = clamp(vP.y, 0., 1.); vec3 c = mix(hor, top, floor(pow(y, .6) * 6.) / 6.);
      if (stars > 0. && vP.y > .05) { vec2 q = floor(vec2(atan(vP.x, vP.z) * 40., vP.y * 80.)); c += step(.985, h(q)) * stars; }
      gl_FragColor = vec4(c, 1.); }`,
}));
sky.renderOrder = -1; scene.add(sky);

// ---------- environments (built lazily, shown per shot) ----------
const envs = new Map();
const envFor = (spec) => {
  const key = typeof spec === 'string' ? spec : JSON.stringify(spec);
  if (!envs.has(key)) { const e = buildEnv(typeof spec === 'string' && BIBLE.scenarios[spec] ? (BIBLE.scenarios[spec].env || spec) : spec, { legacy: !(S.KIT >= 2) }); e.group.visible = false; scene.add(e.group); envs.set(key, e); }
  return envs.get(key);
};
let curEnv = null;
const useEnv = (spec) => {
  const e = envFor(spec || 'meadow');
  if (curEnv && curEnv !== e) curEnv.group.visible = false;
  e.group.visible = true; curEnv = e;
  skyU.top.value.set(e.sky[0]); skyU.hor.value.set(e.sky[1]); skyU.stars.value = e.stars ?? 0;
  scene.fog = new THREE.Fog(e.fog[0], e.fog[1], e.fog[2]); scene.background = null;
  amb.color.set(e.light.col || '#ffffff'); amb.intensity = e.light.amb * 1.3; sun.color.set(e.light.col || '#ffffff'); sun.intensity = e.light.sun;
  sun.position.set(...(e.light.dir || [3, 6, 4]));
  return e;
};

// ---------- actors (characters + props), pooled by id ----------
const pool = new Map();
const actorFor = (a) => {
  let o = pool.get(a.id);
  if (!o) {
    const g = a.prop ? (PROPS[a.prop] || PROPS.crate)({ color: a.color, h: a.h }) : makeChar((S.CHARS || {})[a.char || a.id] || BIBLE.characters[a.char || a.id] || {});
    scene.add(g); o = { g, prop: !!a.prop }; pool.set(a.id, o);
  }
  return o;
};
// Mistura de poses SEM estado (o render pode pular para qualquer quadro): olha até BLEND_F quadros para trás dentro do mesmo shot e,
// se a pose do ator mudou, interpola da pose antiga (que continua a se mover) para a nova com um leve overshoot.
const BLEND_F = S.POSE_BLEND ?? 7;
const easeBack = (u) => { const s = 0.8, x = Math.max(0, Math.min(1, u)) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
const stepT = (t, step) => (step ? Math.floor(t * step) / step : t);
const blendInfo = (a, ff, hist) => {
  if (!BLEND_F || !a.pose || a.prop) return null;
  const sa = V.shotAt(ff).a;
  for (let g = 1; g <= BLEND_F; g++) {
    const fp = ff - g; if (fp < sa) return null;
    const pl = (hist[g] ||= V.actorsAt(fp)), pa = pl.find((x) => x.id === a.id);
    if (!pa || !pa.pose || pa.prop) return null;
    if (pa.pose !== a.pose) {
      const age = g - 0.5, step = a.step ?? S.ANIM_STEP ?? 10;
      const t0 = (pa.t ?? fp / FPS) + (isProgressPose(pa.pose) ? 0 : age / FPS);
      return { from: { pose: pa.pose, t: stepT(t0, step), speed: pa.speed }, mix: easeBack(age / BLEND_F) };
    }
  }
  return null;
};
let actorFx = [];   // efeitos 2D presos a props (ex.: prop 'fire'): userData.fx = { type, at:[dx,dy,dz], ... }
const drawActors = (list, f) => {
  const hist = []; actorFx = [];
  for (const o of pool.values()) o.g.visible = false;
  for (const a of list || []) {
    const o = actorFor(a), g = o.g; g.visible = a.hidden ? false : true;
    g.position.set(...(a.at || [0, 0, 0])); g.rotation.set(0, ((a.rot || 0) * Math.PI) / 180, 0);
    const s = (a.scale || 1) * (o.prop ? 1 : (g.userData.def?.scale || 1)); g.scale.set(s * (a.flip ? -1 : 1), s * (a.sy || 1), s);
    if (!o.prop) {
      const step = a.step ?? S.ANIM_STEP ?? 10;                     // pixel-art animation: poses update at ~10 fps
      const t = step ? Math.floor((a.t ?? f / FPS) * step) / step : a.t ?? f / FPS;
      const bl = blendInfo(a, f, hist);
      poseChar(g, a.pose || 'idle', t, { speed: a.speed, height: a.height, look: a.look, ...(bl || {}) });
      setFace(g, a.face || 'neutral');
    } else {
      if (g.userData.spin) g.userData.spin.rotation.z = (f / FPS) * 3;
      if (g.userData.update) { const st = a.step ?? S.FX_STEP ?? 20, tt = a.t ?? f / FPS; g.userData.update(st ? Math.floor(tt * st) / st : tt, a); }   // vórtices de partículas
      if (g.userData.fx && g.visible) for (const e of [].concat(g.userData.fx)) actorFx.push({ ...e, ...(a.fx || {}), at: [g.position.x + (e.at?.[0] || 0) * s, g.position.y + (e.at?.[1] || 0) * s, g.position.z + (e.at?.[2] || 0) * s], size: (e.size ?? 0.8) * s, rise: (e.rise ?? 1.5) * s, spread: (e.spread ?? 0.45) * s, power: a.power ?? e.power, seed: e.seed ?? (a.id.length * 7 + a.id.charCodeAt(0)) });
      if (g.userData.fill) { const h = a.fill ?? 1; g.userData.fill.scale.y = h; g.userData.fill.position.y = 0.3 + h * 0.5; }
    }
  }
};

// ---------- fx: pooled cubes (burst / float / rain) ----------
const FXN = 400, fxGeo = new THREE.BoxGeometry(1, 1, 1);
const fxMesh = Array.from({ length: FXN }, () => { const m = new THREE.Mesh(fxGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' })); m.visible = false; scene.add(m); return m; });
const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sprites = makeSprites(scene);
const drawFx = (list, f) => {
  let n = 0; const sp = [], st = S.FX_STEP ?? 20, ts = st ? Math.floor((f / FPS) * st) / st : f / FPS;
  for (const m of fxMesh) m.visible = false;
  for (const x of list || []) {
    if (sprites.has(x.type)) { sp.push(x); continue; }
    const cols = Array.isArray(x.color) ? x.color : [x.color || '#ffd93b'];
    const count = Math.min(x.n || 12, FXN - n);
    for (let i = 0; i < count && n < FXN; i++, n++) {
      const m = fxMesh[n], sd = (x.seed || 1) * 31 + i * 7.3, t = x.t ?? 0;
      let px = 0, py = 0, pz = 0, sc = x.size || 0.12, vis = true;
      if (x.type === 'burst') { const a = rnd(sd) * Math.PI * 2, b = (rnd(sd + 1) - 0.3) * Math.PI, sp = (x.speed || 3) * (0.4 + rnd(sd + 2)); px = Math.cos(a) * Math.cos(b) * sp * t; pz = Math.sin(a) * Math.cos(b) * sp * t; py = Math.sin(b) * sp * t - 4.5 * t * t; sc *= Math.max(0, 1 - t); }
      else if (x.type === 'float') { px = (rnd(sd) - 0.5) * (x.spread || 1); pz = (rnd(sd + 1) - 0.5) * (x.spread || 1); const ph = (t * (x.speed || 1) + rnd(sd + 2)) % 1; py = ph * (x.rise || 2); sc *= Math.sin(ph * Math.PI); }
      else if (x.type === 'rain') { px = (rnd(sd) - 0.5) * (x.spread || 14); pz = (rnd(sd + 1) - 0.5) * (x.spread || 14); const ph = (t * (x.speed || 1.4) + rnd(sd + 2)) % 1; py = (1 - ph) * (x.rise || 10); m.scale.set(sc * 0.4, sc * 3, sc * 0.4); m.position.set(...(x.at || [0, 0, 0]).map((v, k) => v + [px, py, pz][k])); m.material.color.set(cols[i % cols.length]); m.visible = true; continue; }
      else vis = false;
      m.visible = vis && sc > 0.004; m.scale.setScalar(sc); m.position.set(x.at[0] + px, x.at[1] + py, x.at[2] + pz); m.material.color.set(cols[i % cols.length]);
    }
  }
  sprites.draw(sp, ts, camera);
};

// ---------- HUD (pixel text at low res, overlaid before the transition) ----------
const hud = document.createElement('canvas'); hud.width = LW; hud.height = LH;
const hx = hud.getContext('2d'); hx.imageSmoothingEnabled = false;
const hudTex = new THREE.CanvasTexture(hud); hudTex.magFilter = hudTex.minFilter = THREE.NearestFilter; hudTex.generateMipmaps = false; hudTex.colorSpace = THREE.NoColorSpace;
const drawHud = (items, f) => {
  hx.clearRect(0, 0, LW, LH);
  for (const it of items || []) {
    if (it.blink && Math.floor(f / it.blink) % 2) continue;
    const size = it.size || 10;
    if (it.font !== 'sys') {   // fonte bitmap 5x7 com acentos (padrão): nítida em qualquer máquina. font:'sys' usa a monoespaçada do sistema (episódios antigos)
      const txt = it.chars != null ? String(it.text).slice(0, Math.max(0, Math.floor(it.chars))) : String(it.text);
      drawText(hx, txt, it.x, it.y, { scale: it.scale ?? Math.max(1, Math.round(size / 9)), color: it.color || '#ffffff', align: it.align || 'left', bg: it.bg, shadow: it.shadow === false ? false : '#000000' });
      continue;
    }
    hx.font = `bold ${size}px monospace`; hx.textBaseline = 'top'; hx.textAlign = it.align || 'left';
    const txt = it.chars != null ? String(it.text).slice(0, Math.max(0, Math.floor(it.chars))) : String(it.text);
    if (it.bg) { const w = hx.measureText(txt).width; const x0 = it.align === 'center' ? it.x - w / 2 : it.align === 'right' ? it.x - w : it.x; hx.fillStyle = it.bg; hx.fillRect(Math.round(x0) - 2, it.y - 1, Math.ceil(w) + 4, size + 3); }
    if (it.shadow !== false) { hx.fillStyle = '#000'; hx.fillText(txt, Math.round(it.x) + 1, it.y + 1); }
    hx.fillStyle = it.color || '#ffffff'; hx.fillText(txt, Math.round(it.x), it.y);
  }
};
// ---------- camada explicadora (explain.js): setas, rótulos, anéis, rotas, réguas, contadores, medidores, corte transversal, lupa ----------
const explain = makeExplain(hx, LW, LH);
const grabBuf = new Uint8Array(160 * 160 * 4);
const grabFrom = (target) => (x, y, w, h) => {   // região da cena já renderizada (lupa); devolve RGBA de cima para baixo
  w = Math.min(w, 160); h = Math.min(h, 160); x = Math.max(0, Math.min(LW - w, x)); y = Math.max(0, Math.min(LH - h, y));
  renderer.readRenderTargetPixels(target, x, LH - y - h, w, h, grabBuf);
  const out = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) out.set(grabBuf.subarray((h - 1 - j) * w * 4, (h - j) * w * 4), j * w * 4);
  return out;
};

// ---------- transitions: each shot may declare tin / tout (+ tinF / toutF frames, tcol) ----------
const shotAt = (f) => V.shotAt(f);
const shotIdx = (s) => V.shotIndex(s);
const transAt = (f, sh) => {
  const i = shotIdx(sh), first = i === 0, last = i === V.shots().length - 1;
  // mesmo ambiente que o shot vizinho => transição 'soft' (dip suave e mais longa), a não ser que o shot declare tsoft:false
  const SH = V.shots(), prev = SH[i - 1], next = SH[i + 1], soft = sh.tsoft !== false;
  const sameIn = soft && prev && prev.env === sh.env, sameOut = soft && next && next.env === sh.env;
  const tin = sameIn ? 'soft' : sh.tin ?? (first ? 'tvon' : null), tout = sameOut ? 'soft' : sh.tout ?? (last ? 'tvoff' : null);
  const inF = sameIn ? sh.tinF ?? 16 : sh.tinF ?? (tin === 'tvon' ? 10 : 9), outF = sameOut ? sh.toutF ?? 16 : sh.toutF ?? (tout === 'tvoff' ? 12 : 9);
  const seed = i * 1.37;
  // crossfade real e CONTÍNUO, centrado na emenda: L quadros no total (metade no fim do shot que sai, metade no início do que entra).
  // A parte da cena nova cresce sem voltar (0 → 50% no shot que sai, 50% → 100% no que entra); o vizinho aparece congelado
  // no quadro da emenda só enquanto pesa menos que o shot vivo. (Antes: cada lado fazia um fade inteiro e a emenda piscava
  // entre os dois quadros congelados, como se travasse.)
  const half = (L, x, y) => Math.max(1, Math.min(Math.round(L / 2), Math.floor((x.b - x.a + 1) / 2), Math.floor((y.b - y.a + 1) / 2)));
  if (sameIn) { const H = half(sh.tinF ?? prev.toutF ?? 16, prev, sh); if (f - sh.a < H) return { kind: 0, xf: 1 - (H + f - sh.a + 0.5) / (2 * H), other: prev.b, seed }; }
  if (sameOut) { const H = half(next.tinF ?? sh.toutF ?? 16, sh, next); if (sh.b - f < H) return { kind: 0, xf: (f - (sh.b - H + 1) + 0.5) / (2 * H), other: next.a, seed }; }
  if (tin && TRANSITIONS[tin] && f - sh.a < inF) return { kind: TRANSITIONS[tin], t: 1 - (f - sh.a + 0.5) / inF, seed, color: sh.tcol };
  if (tout && TRANSITIONS[tout] && sh.b - f < outF) return { kind: TRANSITIONS[tout], t: (f - (sh.b - outF) + 0.5) / outF, seed: seed + 0.5, color: sh.tcol };
  return null;
};

// ---------- main entry ----------
const rx = (a) => (a * Math.PI) / 180;
// Motion blur por sub-quadros (S.MBLUR = nº de amostras, 2..4; S.MBLUR_SPAN = abertura do obturador em quadros, padrão 0,5 = 180°).
// Cada amostra renderiza a cena num instante um pouco anterior (nunca antes do início do shot) e o composite tira a média: movimento suave, sem estado entre quadros.
const MB = Math.min(4, Math.max(1, S.MBLUR | 0)), MB_SPAN = S.MBLUR_SPAN ?? 0.5;
const rtS = MB > 1 ? Array.from({ length: MB }, () => new THREE.WebGLRenderTarget(LW, LH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false })) : [];
const mbMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t0: { value: null }, t1: { value: null }, t2: { value: null }, t3: { value: null }, n: { value: MB } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: 'uniform sampler2D t0, t1, t2, t3; uniform float n; varying vec2 vU; void main(){ vec3 c = texture2D(t0, vU).rgb + texture2D(t1, vU).rgb; if (n > 2.5) c += texture2D(t2, vU).rgb; if (n > 3.5) c += texture2D(t3, vU).rgb; gl_FragColor = vec4(c / n, 1.); }' });
const mbScene = new THREE.Scene(), mbCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mbScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mbMat));
const rtOpt = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false };
const rtB = new THREE.WebGLRenderTarget(LW, LH, rtOpt), rtC = new THREE.WebGLRenderTarget(LW, LH, rtOpt);
const xfMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, w: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: 'uniform sampler2D a, b; uniform float w; varying vec2 vU; void main(){ gl_FragColor = vec4(mix(texture2D(a, vU).rgb, texture2D(b, vU).rgb, w), 1.); }' });
const xfScene = new THREE.Scene(); xfScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), xfMat));
// Profundidade de campo (foco da gramática cartoon, motion.js camShots): lente fina em uma passada sobre a cena em baixa resolução.
// Raio do disco (px em 1080x1920) = dof x |1 - foco / profundidade| (x1,2 na frente do foco), limitado a 24; escala por LH/1920.
// Amostra só conta se o próprio disco alcança o pixel; fundo nunca vaza sobre o que está mais perto (silhueta limpa);
// coleta extra do primeiro plano desfocado por cima. Padrão fixo (Vogel), sem ruído: não cintila entre quadros.
const rtZ = new THREE.WebGLRenderTarget(LW, LH, { ...rtOpt, depthTexture: new THREE.DepthTexture(LW, LH) });
const dofMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
  uniforms: { tCol: { value: rtZ.texture }, tDep: { value: rtZ.depthTexture }, near: { value: 0.1 }, far: { value: 400 }, focus: { value: 5 }, cInf: { value: 0 }, sc: { value: LH / 1920 }, texel: { value: new THREE.Vector2(1 / LW, 1 / LH) } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tCol, tDep; uniform float near, far, focus, cInf, sc; uniform vec2 texel; varying vec2 vU;
#define GOLDEN 2.39996323
float dist(vec2 uv){ float d = texture2D(tDep, uv).x; return near * far / (far - d * (far - near)); }
float coc(float d){ float c = cInf * sc * (1. - focus / max(d, 1e-3)); if (c < 0.) c *= 1.2; return clamp(c, -24. * sc, 24. * sc); }
void main(){
  vec3 base = texture2D(tCol, vU).rgb; float d0 = dist(vU), R = abs(coc(d0)) * 0.96;
  vec3 acc = base; float ws = 1.;
  if (R > 0.5) for (int i = 0; i < 48; i++) {
    float rr = sqrt((float(i) + .5) / 48.) * R, a = float(i) * GOLDEN; vec2 su = vU + vec2(cos(a), sin(a)) * rr * texel;
    float ds = dist(su), rs = abs(coc(ds)) * 0.96; if (ds > d0) rs = min(rs, R);
    float w = clamp(rs - rr + .5, 0., 1.); acc += texture2D(tCol, su).rgb * w; ws += w;
  }
  vec3 col = acc / ws; float M = 24. * sc; vec3 fg = vec3(0.); float fw = 0., cov = 0.;
  for (int i = 0; i < 24; i++) {
    float rr = sqrt((float(i) + .5) / 24.) * M; if (rr <= R) continue;
    float a = float(i) * GOLDEN + 1.; vec2 su = vU + vec2(cos(a), sin(a)) * rr * texel; float ds = dist(su); if (ds >= d0 * .97) continue;
    float rs = abs(coc(ds)), w = clamp(rs - rr + .5, 0., 1.); fg += texture2D(tCol, su).rgb * w; fw += w; cov += w * M * M / max(rs * rs, 1.);
  }
  if (fw > 0.) col = mix(col, fg / fw, clamp(cov / 24., 0., 1.));
  gl_FragColor = vec4(col, 1.);
}` });
const dofScene = new THREE.Scene(); dofScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat));
const _v = new THREE.Vector3(), _d = new THREE.Vector3();
const drawAt = (ff, f0, target) => {      // ff = instante (pode ser fracionário); f0 = quadro real (define env/shot)
  const sh = shotAt(f0);
  for (const a of curEnv.anim) { if (a.userData.spin) a.userData.spin.rotation.z = (ff / FPS) * 3; a.userData.envAnim?.(ff / FPS); }
  const C = V.camAt(ff), sk = C.shake ? [Math.sin(ff * 7.1) * C.shake, Math.cos(ff * 9.3) * C.shake, 0] : [0, 0, 0];
  camera.position.set(C.pos[0] + sk[0], C.pos[1] + sk[1], C.pos[2]); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = Math.min(100, (C.fov || 45) * 1.3); camera.updateProjectionMatrix();  // campo de visão ampliado (bordas legíveis)
  sky.position.copy(camera.position);
  for (const o of curEnv.follow || []) { const u = o.userData, k = u.follow ?? 1; if (u.off) o.position.set(camera.position.x + u.off[0], u.off[1], camera.position.z + u.off[2]); else o.position.set(camera.position.x * k, u.y0 ?? 0, camera.position.z * k); }   // horizonte, sol e nuvens seguem a câmera
  drawActors(V.actorsAt(ff), ff);
  drawFx([...(curEnv.fx || []).map((e) => (typeof e === 'function' ? e(ff / FPS) : e)).filter(Boolean), ...actorFx, ...(V.fxAt(ff) || [])], ff);
  const blur = (C.dof || 0) > 0.25;
  renderer.setRenderTarget(blur ? rtZ : target); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  if (blur) {   // foco: distância ao longo do eixo da câmera até C.focus (padrão = look)
    camera.getWorldDirection(_d); const fz = _v.set(...(C.focus || C.look)).sub(camera.position).dot(_d);
    const u = dofMat.uniforms; u.focus.value = Math.max(0.2, fz); u.cInf.value = C.dof; u.near.value = camera.near; u.far.value = camera.far;
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(dofScene, mbCam);
  }
  void sh;
};
window.renderFrame = (f) => {
  const sh = shotAt(f), env = useEnv(S.envAt ? S.envAt(V.orig(f), sh) : sh.env); void env;
  if (MB > 1) {
    for (let i = 0; i < MB; i++) drawAt(Math.max(sh.a, f - MB_SPAN * (MB - 1 - i) / (MB - 1)), f, rtS[i]);
    rtS.forEach((r, i) => { mbMat.uniforms['t' + i].value = r.texture; }); for (let i = MB; i < 4; i++) mbMat.uniforms['t' + i].value = rtS[0].texture;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(mbScene, mbCam);
  } else drawAt(f, f, rt);
  const tr = transAt(f, sh);
  let sceneTex = rt.texture;
  if (tr && tr.xf != null) {   // crossfade: 'other' é desenhado primeiro (os atores do pool seguem o quadro desenhado por último), depois o shot atual de novo
    drawAt(tr.other, tr.other, rtB);
    if (MB > 1) { for (let i = 0; i < MB; i++) drawAt(Math.max(sh.a, f - MB_SPAN * (MB - 1 - i) / (MB - 1)), f, rtS[i]); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(mbScene, mbCam); } else drawAt(f, f, rt);
    xfMat.uniforms.a.value = rt.texture; xfMat.uniforms.b.value = rtB.texture; xfMat.uniforms.w.value = tr.xf * tr.xf * (3 - 2 * tr.xf);
    renderer.setRenderTarget(rtC); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(xfScene, mbCam); sceneTex = rtC.texture;
  }
  drawHud(V.hudAt(f), f);
  if (S.explainAt) explain.draw(S.explainAt(V.orig(f), sh), f, camera, grabFrom(sceneTex === rtC.texture ? rtC : rt));
  hudTex.needsUpdate = true;
  const P = V.crt(f, sh, CRT_DEFAULTS);
  const capOpt = NOCAP ? { ...V.captions(f, sh), on: false } : V.captions(f, sh);
  caps.draw(f / FPS, WORDS, capOpt); const showCap = caps.tex;
  crt.render(sceneTex, hudTex, P, tr && tr.xf != null ? null : tr, f / FPS, WORDS.length && (capOpt.on ?? CAP_DEFAULTS.on) !== false ? showCap : null);
  return true;
};

// ---------- preview helpers (used by scripts/retro_sheets.mjs) ----------
window.sheet = (what) => { const c = what === 'tex' ? texSheet() : faceSheet(); return c.toDataURL('image/png'); };
window.drawTransition = (kind, t) => { // render the current look with a forced transition (for contact sheets)
  const sh = shotAt(V.shots()[0].a); const e = useEnv(sh.env); void e;
  const P = { ...CRT_DEFAULTS, ...(S.CRT || {}) };
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  crt.render(rt.texture, hudTex, P, { kind: TRANSITIONS[kind], t, seed: 1 }, 1);
};
// ---- foto de um modelo da bible (scripts/retro_preview.mjs): kind = characters | props | scenarios ----
const PV_CACHE = { key: '' };
// view (opcional, janela de prévia do app): { yaw, pitch } em graus em volta do modelo, zoom (1 = enquadramento padrão), T (tempo da pose, s)
window.previewModel = (kind, id, view) => {
  for (const o of pool.values()) o.g.visible = false;
  for (const m of fxMesh) m.visible = false;
  hx.clearRect(0, 0, LW, LH); hudTex.needsUpdate = true;
  const T = view?.T ?? 2.4;
  let focus = new THREE.Vector3(0, 1, 0), dist = 6, height = 1.6, fov = 38, grp = null, tmp = null;
  if (kind === 'scenarios') {
    useEnv(BIBLE.scenarios[id]?.env || id); camera.position.set(0, 1.9, 1.5); focus.set(0, 2.3, -9); fov = 64; dist = 0;
  } else {
    useEnv({ preset: 'meadow', scatter: [], terrain: null, backdrop: null, clouds: false, sun: false, sky: ['#6aaaf0', '#cfe8ff'], fog: ['#cfe8ff', 40, 120] });
    // com view (chamado a cada quadro pela janela de prévia) o modelo e o enquadramento são reaproveitados: nada de recriar malhas por quadro
    const key = kind + '/' + id, hit = view && PV_CACHE.key === key ? PV_CACHE : null;
    if (kind === 'characters') { const c = hit?.obj || makeChar(BIBLE.characters[id] || (S.CHARS || {})[id] || {}); poseChar(c, 'wave', T, { speed: 1 }); setFace(c, 'happy'); scene.add(c); tmp = c; }
    else { const mk = PROPS[id]; if (!mk) return false; const p = hit?.obj || mk({}); p.userData.update?.(T, { grow: 1, power: 1 }); scene.add(p); tmp = p; }
    const bb = hit ? null : new THREE.Box3().setFromObject(tmp), size = hit ? hit.size : bb.getSize(new THREE.Vector3()), ctr = hit ? hit.ctr : bb.getCenter(new THREE.Vector3());
    if (view && !hit) Object.assign(PV_CACHE, { key, obj: tmp, size, ctr });
    const w = Math.max(size.x, size.z, 0.3), hh = Math.max(size.y, 0.3), vf = (fov * Math.PI) / 360;
    const dH = (hh / 2 / 0.40) / Math.tan(vf), dW = (w / 2 / 0.78) / (Math.tan(vf) * (LW / LH));
    dist = Math.max(dH, dW, 1.5); focus.copy(ctr);
    if (hh < 0.3 * Math.max(w, size.z)) { const dz = (Math.max(size.z, 0.3) / 2 / 0.40 / 0.9) / Math.tan(vf), dd = Math.max(dW, dz, 1.5); camera.position.set(ctr.x, ctr.y + dd * 0.93, ctr.z + dd * 0.36); }   // props deitados (mapa, furacão): vistos de cima
    else camera.position.set(ctr.x + dist * 0.35, ctr.y + hh * 0.12 + 0.3, ctr.z + dist * 0.94);
  }
  if (view) {
    const rad = Math.PI / 180, zoom = Math.max(0.2, Math.min(5, view.zoom || 1));
    if (kind === 'scenarios') {   // cenário: a câmera fica parada e olha em volta
      const sp = new THREE.Spherical().setFromVector3(focus.clone().sub(camera.position));
      sp.theta += (view.yaw || 0) * rad; sp.phi = Math.max(0.25, Math.min(Math.PI - 0.25, sp.phi - (view.pitch || 0) * rad));
      focus.copy(camera.position).add(new THREE.Vector3().setFromSpherical(sp)); fov = Math.max(20, Math.min(100, fov / zoom));
    } else {                      // modelo: órbita em volta do centro
      const sp = new THREE.Spherical().setFromVector3(camera.position.clone().sub(focus));
      sp.theta += (view.yaw || 0) * rad; sp.phi = Math.max(0.05, Math.min(Math.PI * 0.62, sp.phi - (view.pitch || 0) * rad)); sp.radius /= zoom;
      camera.position.copy(focus).add(new THREE.Vector3().setFromSpherical(sp));
    }
  }
  camera.up.set(0, 1, 0); camera.lookAt(focus); camera.fov = fov; camera.updateProjectionMatrix(); sky.position.copy(camera.position);
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  crt.render(rt.texture, hudTex, { ...CRT_DEFAULTS, curve: 0.03, scan: 0.22, noise: 0.02, vig: 0.2, roll: 0, flicker: 0, levels: 24 }, null, 0);
  if (tmp) scene.remove(tmp);
  return true;
};
// ---- uma pose de um personagem, num ângulo (scripts/retro_sheets.mjs -> poses.png) ----
window.previewPose = (pose, yawDeg, face = 'neutral') => {
  for (const o of pool.values()) o.g.visible = false;
  for (const m of fxMesh) m.visible = false;
  hx.clearRect(0, 0, LW, LH); hudTex.needsUpdate = true;
  useEnv({ preset: 'meadow', scatter: [], terrain: null, backdrop: null, clouds: false, sun: false, sky: ['#6aaaf0', '#cfe8ff'], fog: ['#cfe8ff', 40, 120] });
  const c = makeChar({ skin: '#f5c9a0', body: '#d94a3c', legs: '#2f3f8f', hat: 'cap', accent: '#ffd93b' });
  poseChar(c, pose, pose === 'jump' || pose === 'punch' || pose === 'hurt' ? 0.5 : 0.35, {}); setFace(c, face);
  c.rotation.y = (yawDeg * Math.PI) / 180; scene.add(c);
  camera.position.set(0, 1.2, 5.6); camera.up.set(0, 1, 0); camera.lookAt(0, 0.95, 0); camera.fov = 34; camera.updateProjectionMatrix(); sky.position.copy(camera.position);
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  crt.render(rt.texture, hudTex, { ...CRT_DEFAULTS, curve: 0.0, scan: 0.15, noise: 0.0, vig: 0.1, roll: 0, flicker: 0, levels: 24 }, null, 0);
  scene.remove(c); return true;
};
// ---- folhas de conferência (scripts/retro_sheets.mjs): sprites, cenários e personagens ----
window.spriteSheet = () => { const c = document.createElement('canvas'); c.width = c.height = 768; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#20242c'; x.fillRect(0, 0, 768, 768); x.drawImage(sprites.canvas, 0, 0, 768, 768); return c.toDataURL('image/png'); };
const followCam = () => { sky.position.copy(camera.position); for (const o of curEnv.follow || []) { const u = o.userData, k = u.follow ?? 1; if (u.off) o.position.set(camera.position.x + u.off[0], u.off[1], camera.position.z + u.off[2]); else o.position.set(camera.position.x * k, u.y0 ?? 0, camera.position.z * k); } };
const snapScene = (P) => { hx.clearRect(0, 0, LW, LH); hudTex.needsUpdate = true; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera); crt.render(rt.texture, hudTex, { ...CRT_DEFAULTS, curve: 0.01, scan: 0.12, noise: 0.01, vig: 0.1, roll: 0, flicker: 0, levels: 32, ...P }, null, 0); };
window.ENV_NAMES = Object.keys(ENV_PRESETS);
window.previewEnv = (spec) => {
  for (const o of pool.values()) o.g.visible = false; for (const m of fxMesh) m.visible = false;
  useEnv(spec); camera.position.set(0.6, 2.3, 11); camera.up.set(0, 1, 0); camera.lookAt(0, 2.6, -12); camera.fov = 60; camera.updateProjectionMatrix(); followCam();
  for (const a of curEnv.anim) a.userData.envAnim?.(2.4);
  sprites.draw((curEnv.fx || []).map((e) => (typeof e === 'function' ? e(2.4) : e)).filter(Boolean), 2.4, camera); snapScene(); return true;
};
window.previewChar = (def, pose = 'idle', face = 'happy', yaw = 20) => {
  for (const o of pool.values()) o.g.visible = false; for (const m of fxMesh) m.visible = false; sprites.draw([], 0, camera);
  useEnv({ preset: 'meadow', scatter: [], terrain: null, backdrop: null, clouds: false, sun: false, sky: ['#6aaaf0', '#cfe8ff'], fog: ['#cfe8ff', 40, 120] });
  const c = makeChar(def || {}); poseChar(c, pose, 0.4, {}); setFace(c, face); c.rotation.y = (yaw * Math.PI) / 180; scene.add(c);
  camera.position.set(0, 1.15, 4.6); camera.up.set(0, 1, 0); camera.lookAt(0, 0.95, 0); camera.fov = 34; camera.updateProjectionMatrix(); followCam(); snapScene(); scene.remove(c); return true;
};
// ---- API para o editor (iframe): window.__retro ----
window.setEdits = (e) => { V.set(e); };
window.__retro = { V, S, FPS, TOTAL: S.TOTAL, WORDS, FACE_NAMES, TRANSITIONS: Object.keys(TRANSITIONS).filter((k) => k !== 'none'), CRT_DEFAULTS, CAP_DEFAULTS, BIBLE_SCENARIOS: Object.keys(BIBLE.scenarios), PROPS: Object.keys(PROPS) };
window.FACE_NAMES = FACE_NAMES;
window.TOTAL = S.TOTAL;
window.ready = true;
