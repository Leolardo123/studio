// Motor stick-slacker v3. Contrato: canvas #c 1080x1920, window.renderFrame(f), window.ready. Todo quadro é função pura de f (render fora de ordem / em paralelo).
// Pipeline por quadro: cena 3D de fundo (three.js, nítida; desfoque de fundo opcional por plano) → personagens 2D vetoriais (rig.js) ordenados por profundidade
// → objetos 3D de primeiro plano (camada 1, com alfa) → pintura 2D do plano (shot.paint) → brilho/vinheta → borrão de movimento (só em quadro rápido) → transição (pode desenhar 2 planos) → VFX → HUD → legenda → barra de progresso.
// v3: câmera com keys/órbita/dolly/follow/zoom, saída (shot.out) e entrada (shot.transition) como movimento de câmera, apertar/esticar (deform), hitstop, exit.
import * as THREE from './lib/three.module.js';
import { REGISTRY } from './models.js';
import { RIGS, actorState, INK, SKIN, RED, flame } from './rig.js';
import { SCREEN, VFX } from './fx.js';
import { M, ease, clamp, lerp, hash, noise, popScale, catmull3, deform } from './anim.js';
import * as HUDK from './hud.js';
import * as STORY from './story.js';

const W = 1080, H = 1920, FPS = STORY.FPS || 30, TOTAL = STORY.TOTAL || 1, LIGHT_K = 2.1;
const ST = Object.assign({ sat: 1.08, contrast: 1.03, bloom: 0.22, vignette: 0.16, progress: true, motionBlur: 0.6 }, STORY.STYLE || {});
const X = STORY.EXTRA || {}, PROPS = { ...REGISTRY.props, ...(X.props || {}) }, SCENES = { ...REGISTRY.scenes, ...(X.scenes || {}) }, RIG = { ...RIGS, ...(X.rigs || {}) };
const out = document.getElementById('c'), ctx = out.getContext('2d'), glc = document.createElement('canvas'); glc.width = W; glc.height = H;
const dummy = document.createElement('canvas').getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false; // mapas de sombra quebram o pipeline no ANGLE/Vulkan; personagens usam sombra de bolha
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 400), cam2 = new THREE.PerspectiveCamera(40, W / H, 0.1, 400); cam.layers.enable(1);
const aux = document.createElement('canvas'); aux.width = W; aux.height = H; const auxg = aux.getContext('2d'); // plano anterior nas transições de dois planos
const D = Math.PI / 180, lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const built = {}, HUD = STORY.HUD || {}, CH = HUDK.chunks(STORY.WORDS || [], (HUD.caption || {}).max || 3), WORDS = STORY.WORDS || [];
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 62); gr.addColorStop(0, 'rgba(20,10,40,0.5)'); gr.addColorStop(1, 'rgba(20,10,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

function build(s) {
  if (built[s.id]) return built[s.id];
  const spec = typeof s.scene === 'string' ? { type: s.scene } : (s.scene || {}), sc = (SCENES[spec.type || 'card'] || SCENES.card)(spec), scene = new THREE.Scene(); scene.background = sc.sky || new THREE.Color(spec.bg ?? sc.bg ?? 0x101020);
  const L = Object.assign({ amb: 0xf2ecff, ambI: 1.0, key: 0xfff2dc, keyI: 1.2, pos: [4, 8, 6], ground: 0x8a7a90 }, STORY.LIGHT || {}, sc.light || {}, s.light || {});
  const hemi = new THREE.HemisphereLight(L.amb, L.ground, L.ambI * LIGHT_K), key = new THREE.DirectionalLight(L.key, L.keyI * LIGHT_K); key.position.set(...L.pos); 
  hemi.layers.enableAll(); key.layers.enableAll(); scene.add(hemi, key, sc.g); sc.g.traverse((o) => { if (o.isLight) { o.layers.enableAll(); if (o.isPointLight) o.intensity *= LIGHT_K; } });
  const actors = (s.actors || []).map((a, i) => { const o = a.opts || {}, rig = (RIG[a.type || 'bean'] || RIG.bean)(o), sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.visible = a.shadow !== false && !sc.flat; scene.add(sh); return { a, rig, sh, i, scale: (o.scale || 1) * (a.scale || 1) }; });
  const props = (s.props || []).map((p) => { const o = (PROPS[p.type] || PROPS.box)(p.opts || {}); o.position.set(...(p.pos || [0, 0, 0])); o.rotation.set((p.rotX || 0) * D, (p.rotY || 0) * D, (p.rotZ || 0) * D); if (p.scale) o.scale.setScalar(p.scale); o.traverse((m) => { if (m.isLight) { m.layers.enableAll(); if (m.isPointLight) m.intensity *= LIGHT_K; } }); scene.add(o); return { p, o, base: o.quaternion.clone() }; });
  return (built[s.id] = { scene, sc, actors, props, flat: !!sc.flat });
}
const SH = STORY.SHOTS, shotIdx = (f) => { const i = SH.findIndex((s) => f >= s.a && f <= s.b); return i < 0 ? SH.length - 1 : i; };
const dirOf = (d) => (typeof d === 'number' ? [Math.sign(d) || 1, 0] : d === 'left' ? [-1, 0] : d === 'right' ? [1, 0] : d === 'up' ? [0, 1] : d === 'down' ? [0, -1] : Array.isArray(d) ? d : [1, 0]);
const durOf = (s) => Math.max(1, s.b - s.a) / FPS;
// hitstop: congela a AÇÃO por n quadros no impacto (o que vem depois atrasa n quadros). Devolve o quadro de ação e se está congelado.
const stopF = (s, f) => { let fe = f, frozen = false; for (const h of s.hitstop || []) { const F0 = s.a + Math.round(h.at * FPS), n = h.frames ?? M.HITSTOP_FRAMES; if (fe >= F0 + n) fe -= n; else if (fe > F0) { fe = F0; frozen = true; } } return [fe, frozen]; };
// valor por plano que pode variar: número | [de, para] | [{ at, v|blur, ease }]
const keyed = (v, t, u) => { if (typeof v === 'number') return v; if (!Array.isArray(v) || !v.length) return 0; if (typeof v[0] === 'number') return lerp(v[0], v[1] ?? v[0], ease.inOut(u)); let i = 0; while (i + 1 < v.length && t >= v[i + 1].at) i++; const a = v[i], b = v[i + 1], va = a.blur ?? a.v ?? 0; if (!b || t <= a.at) return va; return lerp(va, b.blur ?? b.v ?? 0, ease[b.ease || 'inOut'](clamp((t - a.at) / Math.max(1e-3, b.at - a.at)))); };
const seg = (o, u) => clamp((u - (o.u0 || 0)) / Math.max(1e-4, (o.u1 ?? 1) - (o.u0 || 0)));
const AN = 0.14; // fração do 'move' gasta na antecipação (anticip: true): recua um pouco antes de partir
const moveE = (o, k) => (o.anticip ? (k < AN ? -0.07 * Math.sin(Math.PI * k / AN) : ease[o.ease || 'inOut']((k - AN) / (1 - AN))) : ease[o.ease || 'inOut'](k));
// posição do ator/objeto no mundo: pos → move (ease, u0..u1, arc, anticip), ou path [{ at(s), pos, ease, arc, land }] (smooth: true = curva contínua)
function place(o, t, u) {
  let p = o.pos || [0, 0, 0];
  if (o.path) { const P = [{ at: 0, pos: p }, ...o.path]; let i = 0; while (i + 1 < P.length && t >= P[i + 1].at) i++;
    if (i + 1 >= P.length) p = P[i].pos; else { const k = clamp((t - P[i].at) / Math.max(0.001, P[i + 1].at - P[i].at)), e = ease[P[i + 1].ease || (o.smooth ? 'linear' : 'inOut')](k);
      p = o.smooth ? catmull3(P[Math.max(0, i - 1)].pos, P[i].pos, P[i + 1].pos, P[Math.min(P.length - 1, i + 2)].pos, e) : lerp3(P[i].pos, P[i + 1].pos, e); if (P[i + 1].arc) p = [p[0], p[1] + Math.sin(Math.PI * k) * P[i + 1].arc, p[2]]; } }
  else if (o.move) { const k = seg(o, u); p = lerp3(p, o.move, moveE(o, k)); if (o.arc) p = [p[0], p[1] + Math.sin(Math.PI * k) * o.arc, p[2]]; }
  return p;
}
// distância já percorrida no chão [feita, total]: a fase de walk/run vem daqui (pé não escorrega)
function travel(o, t, u) { const h = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]), p0 = o.pos || [0, 0, 0];
  if (o.path) { const P = [{ at: 0, pos: p0 }, ...o.path]; let d = 0, tot = 0, i = 0; for (let j = 0; j + 1 < P.length; j++) tot += h(P[j].pos, P[j + 1].pos); while (i + 1 < P.length && t >= P[i + 1].at) { d += h(P[i].pos, P[i + 1].pos); i++; }
    if (i + 1 < P.length) d += h(P[i].pos, P[i + 1].pos) * clamp(ease[P[i + 1].ease || (o.smooth ? 'linear' : 'inOut')](clamp((t - P[i].at) / Math.max(0.001, P[i + 1].at - P[i].at)))); return [d, tot]; }
  if (o.move) { const tot = h(p0, o.move); return [tot * moveE(o, seg(o, u)), tot]; } return null; }
// momentos de pouso (s): fim de salto (move + arc), chaves de path com arc/land, entrada 'drop' → amassa sozinho
const lands = (o, dur) => { const L = []; if (o.move && o.arc) L.push((o.u1 ?? 1) * dur); (o.path || []).forEach((k) => (k.land || k.arc) && L.push(k.at)); if (o.enter === 'drop') L.push((o.enterAt || 0) + 0.3); return L; };
// entrada/saída de ator e objeto: { s: escala, dx, dy: deslocamento (fração da tela / do mundo), sq: [sx, sy] }
function inOut(o, t, dur) { let s = 1, dx = 0, dy = 0, sx = 1, sy = 1; const en = o.enter, et = t - (o.enterAt || 0);
  if (en) { if (et < 0) s = 0; else if (en === 'pop') s = 0.3 + 0.7 * ease.spring(et / 0.42); else if (en === 'grow') { sy = Math.max(0.02, ease.spring(et / 0.5)); sx = 0.55 + 0.45 * ease.out(clamp(et / 0.2)); }
    else if (en === 'drop') { const q = clamp(et / 0.3); dy = 1 - ease.in(q); if (q < 1) { sx = 0.9; sy = 1.14; } } else if (en === 'left' || en === 'right') { const q = clamp(et / 0.36); dx = (en === 'left' ? -1 : 1) * (1 - ease.back(q)); if (q < 0.6) { sx = 1.12; sy = 0.92; } } }
  if (o.exit) { const xt = t - (o.exitAt ?? dur - 0.25), ex = o.exit; if (xt >= 0) {
    if (ex === 'pop') s *= xt < 0.07 ? 1 + 0.15 * xt / 0.07 : xt < 0.2 ? 1.15 * (1 - ease.in((xt - 0.07) / 0.13)) : 0;
    else if (ex === 'left' || ex === 'right') { const q = clamp(xt / 0.4), d = ex === 'left' ? -1 : 1; if (q < 0.2) { dx -= d * 0.035 * Math.sin(Math.PI * q / 0.2); sx *= 0.92; sy *= 1.06; } else { dx += d * ease.in((q - 0.2) / 0.8) * 1.3; sx *= 1.16; sy *= 0.9; } if (q >= 1) s = 0; }
    else if (ex === 'up') { const q = clamp(xt / 0.4); if (q < 0.25) { sx *= 1.14; sy *= 0.8; } else { dy += ease.in((q - 0.25) / 0.75) * 1.4; sx *= 0.84; sy *= 1.28; } if (q >= 1) s = 0; }
    else if (ex === 'drop') { const q = clamp(xt / 0.35); dy -= ease.in(q) * 1.3; sy *= 1 + 0.2 * q; sx *= 1 - 0.1 * q; if (q >= 1) s = 0; } } }
  return { s, dx, dy, sq: [sx, sy] }; }
const squashOf = (o, t, dur, io) => { let sx = io.sq[0], sy = io.sq[1]; const m = (d) => { sx *= d[0]; sy *= d[1]; }; (o.deform || []).forEach((d) => m(deform(d.type, (t - (d.at || 0)) * FPS, d.amp, d.dur ? d.dur * FPS : undefined))); if (o.land !== false) lands(o, dur).forEach((tl) => m(deform('land', (t - tl) * FPS))); return [sx, sy]; };

// ---------- câmera (pura em f) ----------
// cam: { from, to, ease } ou keys: [{ at(s), pos, look, fov, roll, ease }] · orbit: { deg, around } · dolly: { to } · follow: { actor, y, lag, truck }
//      zoom: [{ at, to, frames, ease }] · punch: { at, scale, frames, hold, release } · shake, impacts, roll/rollTo, slowPush, static, calm
// shot.out ('blur'|'whip'|'zoomIn'|'zoomOut'|'push') e shot.transition ('whip'|'zoomIn'|'zoomOut'|'land') também são movimento de câmera: o borrão vem da velocidade.
function camera(s, f, o = {}) {
  const c = s.cam || {}, dur = durOf(s), t = (f - s.a) / FPS, u = clamp(t / dur), A = c.from || { pos: [0, 1.3, 6.2], look: [0, 1, 0], fov: 44 }; let pos, look, fov, roll;
  if (c.keys) { const K = [{ at: 0, ...A, roll: A.roll ?? c.roll ?? 0 }]; c.keys.forEach((k) => K.push({ ...K[K.length - 1], ...k, ease: k.ease })); let i = 0; while (i + 1 < K.length && t >= K[i + 1].at) i++;
    const a = K[i], b = K[i + 1] || a, k = b === a ? 0 : clamp((t - a.at) / Math.max(1e-3, b.at - a.at)), e = ease[b.ease || 'inOut'](k), a0 = K[Math.max(0, i - 1)], b1 = K[Math.min(K.length - 1, i + 2)], cr = c.smooth !== false;
    pos = cr ? catmull3(a0.pos, a.pos, b.pos, b1.pos, e) : lerp3(a.pos, b.pos, e); look = cr ? catmull3(a0.look, a.look, b.look, b1.look, e) : lerp3(a.look, b.look, e); fov = lerp(a.fov || 40, b.fov || 40, e); roll = lerp(a.roll || 0, b.roll || 0, e); }
  else { const Z = c.to || A, e = ease[c.ease || 'inOut'](u); pos = lerp3(A.pos, Z.pos || A.pos, e); look = lerp3(A.look, Z.look || A.look, e); fov = lerp(A.fov || 40, (Z.fov ?? A.fov) || 40, e); roll = lerp(c.roll || 0, c.rollTo ?? c.roll ?? 0, e); }
  if (c.follow) { const F = c.follow, a = (s.actors || [])[F.actor || 0]; if (a) { const tt = Math.max(0, t - (F.lag ?? 0.12)), p1 = place(a, tt, clamp(tt / dur)), p0 = place(a, 0, 0), y = F.y ?? 1.1, tg = [p1[0], p1[1] + y, p1[2]], k = F.k ?? 1; look = lerp3(look, tg, k); if (F.truck) pos = pos.map((v, i) => v + (p1[i] - p0[i]) * F.truck); } }
  if (c.orbit) { const O = c.orbit, ar = O.around || look, an = (O.deg || 0) * D * ease[O.ease || 'inOut'](seg(O, u)), dx = pos[0] - ar[0], dz = pos[2] - ar[2]; pos = [ar[0] + dx * Math.cos(an) + dz * Math.sin(an), pos[1], ar[2] - dx * Math.sin(an) + dz * Math.cos(an)]; }
  if (c.dolly) { const m = lerp(1, c.dolly.to ?? 0.6, ease[c.dolly.ease || 'inOut'](seg(c.dolly, u))); pos = pos.map((v, i) => look[i] + (v - look[i]) * m); fov = 2 * Math.atan(Math.tan(fov * D / 2) / m) / D; } // dolly-zoom: chega perto abrindo a lente (o fundo "estica")
  let z = 1; (c.zoom ? [].concat(c.zoom) : []).forEach((q) => { const df = f - s.a - Math.round((q.at || 0) * FPS); if (df >= 0) z = lerp(z, q.to ?? 1.3, ease[q.ease || 'out'](clamp(df / (q.frames ?? 10)))); }); fov /= z;
  if (c.punch) [].concat(c.punch).forEach((p) => { const df = f - s.a - Math.round(p.at * FPS), n = p.frames ?? M.PUNCH_IN_FRAMES; if (df < 0) return; let k = ease.back(clamp(df / n)); if (p.hold !== undefined) { const r = df - n - p.hold * FPS; if (r > 0) k *= 1 - ease.inOut(clamp(r / (p.release ?? 10))); } fov /= lerp(1, p.scale ?? M.PUNCH_IN_SCALE, k); });
  if (!c.static) { const rate = c.slowPush ? M.CLOSE_PUSH_PER_S : c.to || c.keys ? 0 : M.SLOW_PUSH_PER_S, cc = Math.min(M.CALM_FRAMES / FPS, dur / 3), tc = clamp(t, 0, dur);       // nenhum plano fica parado, mas parte e chega suave
    fov /= 1 + rate * (c.calm === false ? t : tc < cc ? tc * tc / (2 * cc) : tc <= dur - cc ? tc - cc / 2 : dur - cc - (dur - tc) * (dur - tc) / (2 * cc)); }
  // saída e entrada do plano
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dist = Math.hypot(...sub(pos, look)) || 1, fw = sub(look, pos).map((v) => v / dist), rl = Math.hypot(fw[2], fw[0]) || 1, rt = [-fw[2] / rl, 0, fw[0] / rl];
  const pan = (d, k) => { const q = dist * Math.tan(M_WHIP * D) * k; look = [look[0] + rt[0] * d[0] * q, look[1] + d[1] * q, look[2] + rt[2] * d[0] * q]; };
  if (s.out) { const N = s.outFrames ?? M.BLUR_OUT_FRAMES, r = clamp((f - (s.b - N)) / N, 0, 1.3), e = r * r * r, d = dirOf(s.outDir ?? 1);
    if (s.out === 'whip') pan(d, e); else if (s.out === 'zoomIn') fov /= 1 + 0.9 * e; else if (s.out === 'zoomOut') fov *= 1 + 0.7 * e; else if (s.out === 'push') pos = [pos[0] + rt[0] * d[0] * dist * 0.5 * e, pos[1] + d[1] * dist * 0.5 * e, pos[2] + rt[2] * d[0] * dist * 0.5 * e]; }
  const tr = s.transition; if (tr === 'whip' || tr === 'zoomIn' || tr === 'zoomOut' || tr === 'land') { const N = s.transFrames ?? (tr === 'whip' ? M.WHIP_FRAMES : tr === 'land' ? M.LAND_FRAMES : M.ZOOM_IN_FRAMES), k = 1 - ease.out(clamp((f - s.a) / N, -0.2, 1));
    if (tr === 'whip') pan(dirOf(s.whipDir ?? 1), -k); else if (tr === 'zoomIn') fov *= 1 + 0.9 * k; else if (tr === 'zoomOut') fov /= 1 + 0.9 * k;
    else { const d = s.landDir || [0, 0.15, 1], m = (s.land ?? 1.8) * k; pos = [pos[0] + (rt[0] * d[0] - fw[0] * d[2]) * m, pos[1] + d[1] * m, pos[2] + (rt[2] * d[0] - fw[2] * d[2]) * m]; fov *= 1 + 0.1 * k; } }
  let sx = 0, sy = 0;
  if (!o.noShake) { if (c.shake) { sx += noise(t * 19, 1) * c.shake; sy += noise(t * 23, 2) * c.shake; }
    (c.impacts || []).forEach((im) => { const dt = t - im.at; if (dt >= 0 && dt < 0.5) { const k = (im.amp ?? 0.08) * Math.exp(-dt * 9); sx += Math.sin(dt * 70) * k; sy += Math.cos(dt * 83) * k; roll += Math.sin(dt * 61) * k * (im.roll ?? 14); } });
    if (c.handheld !== false && !c.static) { sx += noise(t * 0.7, 5) * 0.012; sy += noise(t * 0.6, 6) * 0.012; }                // respiração de câmera na mão, quase imperceptível
    if (o.jit !== undefined) { sx += (hash(o.jit * 3.1) - 0.5) * 0.03; sy += (hash(o.jit * 7.7) - 0.5) * 0.03; } }           // tremor seco durante o hitstop
  return { pos: [pos[0] + sx, pos[1] + sy, pos[2]], look: [look[0] + sx * 0.6, look[1] + sy * 0.6, look[2]], fov: clamp(fov, 4, 150), roll };
}
const M_WHIP = 38; // graus que a câmera gira no chicote
const setCam = (k, c) => { k.fov = c.fov; k.position.set(...c.pos); k.up.set(Math.sin(c.roll * D), Math.cos(c.roll * D), 0); k.lookAt(...c.look); k.updateProjectionMatrix(); k.updateMatrixWorld(true); };
const R = new THREE.Vector3(), U = new THREE.Vector3(), Fw = new THREE.Vector3(), tmpV = new THREE.Vector3();
const projW = (k, v) => { const p = tmpV.copy(v).project(k); return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H, p.z]; }, proj = (v) => projW(cam, v);
const pxPerM = (v) => { const a = proj(v), b = proj(v.clone().add(U)); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
const on = (o, f) => f >= o.a && f <= o.b;
const setLayer = (o, n) => o.traverse((m) => { if (!m.isLight) m.layers.set(n); });
const PV = 0.6; // pivô (m acima dos pés) do esticar por velocidade

// Desenha UM plano inteiro em g (fundo 3D, personagens, frente, pintura, brilho, borrão de movimento). f pode passar de s.b (plano anterior numa transição).
function drawShot(s, f0, g) {
  const [f, frozen] = stopF(s, f0), B = build(s), dur = durOf(s), t = (f - s.a) / FPS, u = clamp(t / dur), P = s.p || {}, tg = f0 / FPS, uAt = (tt) => clamp(tt / dur);
  const c = camera(s, f, frozen ? { jit: f0 } : {}); setCam(cam, c);
  R.setFromMatrixColumn(cam.matrixWorld, 0); U.setFromMatrixColumn(cam.matrixWorld, 1); Fw.setFromMatrixColumn(cam.matrixWorld, 2);
  const roll = -c.roll * D, vel = (o, tt) => { const a = place(o, tt, uAt(tt)), b = place(o, tt - 2 / FPS, uAt(tt - 2 / FPS)); return new THREE.Vector3((a[0] - b[0]) * FPS / 2, (a[1] - b[1]) * FPS / 2, (a[2] - b[2]) * FPS / 2); };
  // ---- atores: estado, posição, tela ----
  const speaking = WORDS.some((w) => tg >= w.s && tg < w.e);
  const A = B.actors.map((ac) => { const a = ac.a, st = actorState(a, t), wp = v3(place(a, t, u)), v1 = vel(a, t), v0 = vel(a, t - 0.12), d1 = [v1.dot(R), v1.dot(U)], d0 = [v0.dot(R), v0.dot(U)], mv = a.move ? v3(a.move).sub(v3(a.pos || [0, 0, 0])).dot(R) : 0;
    const p = { ...st.p, seed: ac.i * 1.37 }, ry = a.rotY || 0; p.drag = d1; p.sway = [d1[0] + 0.8 * (d1[0] - d0[0]), d1[1] + 0.8 * (d1[1] - d0[1])];   // sway: arrasta ao partir e passa do ponto ao parar (cabelo, gravata, chapéu, objeto na mão)
    if (p.dir === undefined && Math.abs(mv) > 0.2) p.dir = Math.sign(mv);
    if (p.dir === undefined && a.path && Math.abs(d1[0]) > 0.3) p.dir = Math.sign(d1[0]);
    if (p.speed === undefined && /walk|run/.test(st.anim)) { const tv = travel(a, t, u); if (tv && tv[1] > 0.5) p.dist = tv[0] / ac.scale; }
    if (p.turn === undefined) p.turn = a.face === 'left' ? -0.75 : a.face === 'right' ? 0.75 : ry ? clamp(Math.sin(ry * D)) * 0.9 || 0 : /run|walk|swim/.test(st.anim) ? (p.dir ?? 1) * 0.75 : 0;
    if (Math.abs(ry) > 120) p.back = true; if (a.talk && speaking && (a.talk === true || (Array.isArray(a.talk) && a.talk.some(([s0, e0]) => tg >= s0 && tg < e0)))) p.talkOpen = 0.25 + 0.75 * Math.abs(Math.sin(tg * 21));
    st.p = p; const [x, y, z] = proj(wp), k = pxPerM(wp) * ac.scale;
    // entrada/saída ('pop' | 'drop' | 'left' | 'right' | 'grow' · exit: 'pop' | 'left' | 'right' | 'up' | 'drop') + apertar/esticar (deform, pouso, velocidade)
    const io = inOut(a, t, dur), es = io.s, ex = io.dx * W * 0.9, ey = -io.dy * H * 0.9, [sqx, sqy] = squashOf(a, t, dur, io), rr = roll - (a.rotZ || 0) * D;
    const sp = Math.hypot(d1[0], d1[1]), ks = a.stretch === false ? 0 : clamp((sp - M.STRETCH_FROM) * M.STRETCH_K, 0, M.STRETCH_MAX), th = Math.atan2(d1[1], d1[0]), ca = Math.cos(th), sa = Math.sin(th), l1 = 1 + ks, l2 = 1 / (1 + ks), m00 = ca * ca * l1 + sa * sa * l2, m01 = ca * sa * (l1 - l2), m11 = sa * sa * l1 + ca * ca * l2;
    const toS = (q) => { const x0 = q[0], y0 = q[1] - PV, X0 = (m00 * x0 + m01 * y0) * sqx * k * es, Y0 = -(m01 * x0 + m11 * y0 + PV) * sqy * k * es, cr = Math.cos(rr), sr = Math.sin(rr); return [x + ex + X0 * cr - Y0 * sr, y + ey + X0 * sr + Y0 * cr]; };
    const toWorld = (q) => wp.clone().addScaledVector(R, q[0] * ac.scale).addScaledVector(U, q[1] * ac.scale);
    dummy.setTransform(1, 0, 0, 1, 0, 0); const an = ac.rig.draw(dummy, st, t);
    const hy = Math.max(0, wp.y); ac.sh.position.set(wp.x, 0.015, wp.z); const ss = ac.scale * 0.95 / (1 + hy * 0.8) * sqx; ac.sh.scale.set(ss, ss * 0.55, 1); ac.sh.material.opacity = es > 0 && a.shadow !== false && wp.y > -0.3 && !io.dx && Math.abs(io.dy) < 0.02 ? 1 / (1 + hy) : 0;
    return { ac, st, wp, x: x + ex, y: y + ey, z, k, es, sqx, sqy, rr, mm: [m00, m01, m11], toS, toWorld, an, depth: tmpV.copy(wp).sub(cam.position).dot(Fw) * -1 }; });
  const minDepth = A.length ? Math.min(...A.map((q) => q.depth)) : -1;
  // ---- objetos 3D ----
  let anyFront = false;
  B.props.forEach(({ p, o, base }) => { const pp = { ...P, ...(p.p || {}) };
    if (p.attach && A[p.attach.actor || 0]) { const q = A[p.attach.actor || 0], an = q.an[p.attach.name || 'handR'] || [0, 0]; o.position.copy(q.toWorld([an[0] + (p.attach.off || [0, 0])[0], an[1] + (p.attach.off || [0, 0])[1]])).addScaledVector(Fw, p.attach.depth ?? 0.06); o.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (p.attach.rot || 0) * D + (p.attach.follow ? (q.an.handAngR ?? 0) - Math.PI / 2 : 0))).multiply(base); }
    else { o.position.set(...place(p, t, u)); if (p.spin) o.rotation.y = (p.rotY || 0) * D + p.spin * D * t; if (p.swing) o.rotation.z = (p.rotZ || 0) * D + Math.sin(t * (p.swingHz || 1) * 6.283) * p.swing * D; if (p.bob) o.position.y += Math.sin(t * 2.2 + (p.pos || [0])[0]) * p.bob; }
    if (p.enter || p.exit || p.deform || p.stretch || p.arc || p.path) { const io = inOut(p, t, dur); let [sx, sy] = squashOf(p, t, dur, io); const S = (p.scale || 1) * io.s;
      if (io.dx || io.dy) { o.position.addScaledVector(R, io.dx * 6); o.position.y += io.dy * 7; }
      if (p.stretch) { const k = 1 + clamp(Math.abs(vel(p, t).y) * 0.04 * (p.stretch === true ? 1 : p.stretch), 0, 0.35); sy *= k; sx /= Math.sqrt(k); }
      o.scale.set(Math.max(1e-4, S * sx), Math.max(1e-4, S * sy), Math.max(1e-4, S * sx)); }
    if (o.userData.update) o.userData.update(t, pp);
    const front = p.front ?? (p.attach ? true : minDepth > 0 && tmpV.copy(o.position).sub(cam.position).dot(Fw) * -1 < minDepth - 0.02); setLayer(o, front ? 1 : 0); anyFront = anyFront || front; });
  if (B.sc.update) B.sc.update(t, P);
  B.scene.updateMatrixWorld(true);
  // ---- borrão de movimento SELETIVO: só quando a câmera anda/zoom acima do limiar neste quadro. Câmera que acompanha o ator borra só o FUNDO (o ator fica nítido);
  //      na saída/entrada do plano (chicote, zoom) borra o quadro inteiro. Plano calmo nunca borra. ----
  const NO = s.outFrames ?? M.BLUR_OUT_FRAMES, outR = s.out ? clamp((f - (s.b - NO)) / NO) : 0, inT = /^(whip|zoomIn|zoomOut|land)$/.test(s.transition || '') && f - s.a < 16, MB = { k: Math.max(s.motionBlur ?? ST.motionBlur, outR > 0 || inT ? 0.75 : 0), dx: 0, dy: 0, zz: 0, all: outR > 0 || inT };
  if (MB.k > 0 && !frozen) { const c0 = camera(s, f - 1, { noShake: true }), c1 = camera(s, f, { noShake: true }), lk = v3(c1.look); setCam(cam2, c0); const p0 = projW(cam2, lk).slice(); setCam(cam2, c1); const p1 = projW(cam2, lk), dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy);
    const dd = (q) => Math.hypot(q.pos[0] - q.look[0], q.pos[1] - q.look[1], q.pos[2] - q.look[2]) * Math.tan(q.fov * D / 2); MB.zz = dd(c0) / dd(c1) - 1;
    if (L > M.MB_MIN_PX) { const m = Math.min(L * MB.k, M.MB_MAX_PX) / L; MB.dx = dx * m; MB.dy = dy * m; } }
  // ---- passe de fundo (bgBlur: número | [de, para] | [{ at, blur }] — foco que muda dentro do plano) ----
  cam.layers.set(0); renderer.setClearColor(0x000000, 1); renderer.render(B.scene, cam);
  const blur = Math.max(0, keyed(s.bgBlur ?? (s.dof && s.dof.blur) ?? 0, t, u)); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = `saturate(${ST.sat}) contrast(${ST.contrast})` + (blur > 0.3 ? ` blur(${blur.toFixed(2)}px)` : ''); if (blur > 0.3) { g.drawImage(glc, -blur * 2, -blur * 2, W + blur * 4, H + blur * 4); } else g.drawImage(glc, 0, 0); g.filter = 'none';
  if (!MB.all) SCREEN.dirBlur(g, W, H, MB.dx, MB.dy);
  // ---- personagens (de trás para a frente) ----
  [...A].sort((p, q) => q.depth - p.depth).forEach((q) => { if (q.es <= 0 || q.z > 1) return; g.save(); if (q.ac.a.waterline !== undefined) { g.beginPath(); g.rect(0, 0, W, proj(v3([q.wp.x, q.ac.a.waterline, q.wp.z]))[1]); g.clip(); } g.translate(q.x, q.y); g.rotate(q.rr); g.scale(q.k * q.sqx * q.es, -q.k * q.sqy * q.es); g.translate(0, PV); g.transform(q.mm[0], q.mm[1], q.mm[1], q.mm[2], 0, 0); g.translate(0, -PV); if (q.ac.a.alpha !== undefined) g.globalAlpha = q.ac.a.alpha; q.ac.rig.draw(g, q.st, t); g.restore(); });
  // ---- passe de primeiro plano (objetos na frente dos personagens) ----
  if (anyFront) { const bg = B.scene.background; B.scene.background = null; cam.layers.set(1); renderer.setClearColor(0x000000, 0); renderer.render(B.scene, cam); B.scene.background = bg; g.filter = `saturate(${ST.sat}) contrast(${ST.contrast})`; g.drawImage(glc, 0, 0); g.filter = 'none'; }
  // ---- âncoras → tela ----
  const anchor = (an) => { if (!an) return null; if (Array.isArray(an)) { const v = v3(an), q = proj(v); return { x: q[0], y: q[1], s: pxPerM(v) }; }
    if (an.actor !== undefined) { const q = A[an.actor]; if (!q) return null; const r = q.an[an.name || 'head'] || [0, 0], o = an.off || [0, 0], sc = q.toS([r[0] + o[0], r[1] + o[1]]); return { x: sc[0], y: sc[1], s: q.k }; }
    const e = B.props[an.prop || 0]; if (!e) return null; const l = e.o.userData.anchors && e.o.userData.anchors[an.name], v = l ? l.clone() : new THREE.Vector3(); if (an.off) v.add(v3(an.off)); e.o.localToWorld(v); const q = proj(v); return { x: q[0], y: q[1], s: pxPerM(v) }; };
  // ---- pintura 2D do plano (diagramas próprios do episódio) ----
  if (s.paint) { g.save(); s.paint(g, { W, H, t, u, f, ease, clamp, lerp, hash, noise, popScale, deform, anchor, INK, SKIN, RED, flame, FONT: HUDK.FONT, project: (p) => anchor(p) }); g.restore(); }
  SCREEN.bloom(g, W, H, s.bloom ?? ST.bloom); SCREEN.vignette(g, W, H, s.vignette ?? ST.vignette);
  if (s.speed) SCREEN.speed(g, W, H, f, s.speed.dir || s.speed, s.speed.alpha ?? 0.5, s.speed.color);
  // ---- borrão de zoom (punch, zoom brusco, smash zoom): quadro inteiro, radial a partir do centro ----
  if (Math.abs(MB.zz) > M.MB_MIN_ZOOM) SCREEN.zoomBlur(g, W, H, clamp(MB.zz * MB.k * 1.3, -0.22, 0.22));
  if (MB.all) SCREEN.dirBlur(g, W, H, MB.dx, MB.dy);   // saída/entrada do plano: o chicote borra tudo
  if (s.out === 'blur' && outR > 0) { const d = dirOf(s.outDir ?? 1), L = 120 * outR * outR; SCREEN.dirBlur(g, W, H, d[0] * L, -d[1] * L); }
  return { anchor, A, f };
}

const TWO = { dissolve: M.DISSOLVE_FRAMES, slide: M.SLIDE_FRAMES, push: M.SLIDE_FRAMES, iris: M.IRIS_FRAMES };
window.renderFrame = (f) => {
  const i = shotIdx(f), s = SH[i], df = f - s.a, tr = s.transition, N = TWO[tr] ? s.transFrames ?? TWO[tr] : 0, prev = SH[i - 1], two = N && prev && df < N;
  const pv = two ? drawShot(prev, f, auxg) : null, pvA = pv && tr === 'dissolve' && s.match !== undefined ? pv.anchor(s.match === true ? { actor: 0, name: 'chest' } : s.match) : null;
  const cur = drawShot(s, f, ctx), anchor = cur.anchor, fe = cur.f; let shift = [0, 0];
  // ---- transições de dois planos: dissolve (match trava o ator no mesmo ponto), slide (o novo entra por cima), push (os dois deslizam), iris ----
  if (two) { const k = (df + 1) / (N + 1), e = ease.inOut(k), d = dirOf(s.whipDir ?? 1); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (tr === 'dissolve') { let ox = 0, oy = 0; if (pvA) { const q = anchor(s.match === true ? { actor: 0, name: 'chest' } : s.match); if (q) { ox = (q.x - pvA.x) * e; oy = (q.y - pvA.y) * e; } } ctx.globalAlpha = 1 - e; ctx.drawImage(aux, ox, oy); }
    else if (tr === 'iris') { const q = anchor(s.irisAt || { actor: 0, name: 'face' }) || { x: W / 2, y: H / 2 }, c = SCREEN.snap(ctx), r = ease.in(k) * Math.hypot(W, H) * 0.75 + 4; ctx.drawImage(aux, 0, 0); ctx.save(); ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.clip(); ctx.drawImage(c, 0, 0); ctx.restore(); ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke(); }
    else { const c = SCREEN.snap(ctx), eo = ease.out(k); shift = [d[0] * W * (1 - eo), -d[1] * H * (1 - eo)]; ctx.drawImage(aux, tr === 'push' ? -d[0] * W * eo : -d[0] * W * eo * 0.25, tr === 'push' ? d[1] * H * eo : d[1] * H * eo * 0.25); if (tr === 'slide') { ctx.fillStyle = `rgba(20,10,40,${0.35 * eo})`; ctx.fillRect(0, 0, W, H); } ctx.drawImage(c, shift[0], shift[1]); }
    ctx.restore(); }
  if (tr === 'flash') SCREEN.flash(ctx, W, H, df, s.flashTail);
  (s.vfx || []).forEach((v) => { const q = anchor(v.anchor); if (!q || !VFX[v.type]) return; const dv = fe - s.a - Math.round((v.at || 0) * FPS); if (v.dur && dv > v.dur * FPS && !/emote|shock/.test(v.type)) return; if (v.to) { const w = anchor(v.to); v._to = w ? [w.x, w.y] : null; }
    const n = v.repeat ? Math.floor(Math.max(0, dv) / (v.repeat * FPS)) : 0; ctx.save(); ctx.translate(shift[0], shift[1]); VFX[v.type](ctx, q.x + (v.dx || 0), q.y + (v.dy || 0), q.s, v.repeat ? dv - n * Math.round(v.repeat * FPS) : dv, v.repeat ? { ...v, seed: n * 7.1 } : v); ctx.restore(); });
  // ---- HUD (sempre nítido, por cima de qualquer borrão) ----
  (HUD.cards || []).forEach((o) => on(o, f) && HUDK.card(ctx, W, H, o, f, FPS));
  (HUD.titles || []).forEach((o) => on(o, f) && HUDK.title(ctx, W, H, o, f)); (HUD.counters || []).forEach((o) => on(o, f) && HUDK.counters(ctx, W, H, o, f)); (HUD.numbers || []).forEach((o) => on(o, f) && HUDK.number(ctx, W, H, o, f));
  (HUD.boxes || []).forEach((o) => { if (!on(o, f)) return; let at = null; if (o.anchor) { const q = anchor(o.anchor); if (q) at = [q.x + (o.dx || 0), q.y + (o.dy ?? -110)]; } HUDK.box(ctx, W, H, o, f, at); });
  (HUD.labels || []).forEach((o) => { if (!on(o, f)) return; const q = o.target ? anchor(o.target) : null; HUDK.label(ctx, W, H, o, f, null, q ? [q.x, q.y] : null); });
  (HUD.stamps || []).forEach((o) => on(o, f) && HUDK.stamp(ctx, W, H, o, f));
  if (HUD.captions !== false && !/nocap=1/.test(location.search)) HUDK.caption(ctx, W, H, CH, f, FPS, s.captionY ?? M.CAPTION_Y_DEFAULT, HUD.caption);
  if (ST.progress) HUDK.progress(ctx, W, H, f / Math.max(1, TOTAL - 1), typeof ST.progress === 'object' ? ST.progress : {});
};
const fonts = [['archivo-black.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'], ['archivo-black-ext.woff2', 'U+0100-024F, U+0259, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF']];
Promise.all(fonts.map(([n, r]) => new FontFace('Archivo Black', `url(assets/fonts/${n})`, { unicodeRange: r }).load().then((ff) => document.fonts.add(ff)).catch(() => null))).then(() => { window.ready = true; });
