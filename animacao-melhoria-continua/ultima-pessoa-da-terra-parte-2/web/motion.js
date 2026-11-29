// CÂMERA v2 do motor animacao-melhoria-continua: gramática de enquadramentos com glide suave (adaptada da câmera "cartoon"; código deste kit).
// cam: { shots: [ chave, … ] } dentro de um SHOT. Cada chave é um enquadramento; a câmera DESLIZA entre eles com smootherstep simétrico
// de 18–40 q centrado na palavra (at), ou CORTA seco (cut: true) quando o reenquadramento é grande. Nos holds empurra devagar (push-in).
//   chave: { t | f | at, dur = 24, cut, pos, look, fov = 45, roll = 0, push = 0.0025, punch, punchN = 35, zoom, dof, focus }
//     t = segundos desde o início do shot; f = quadro absoluto onde o movimento começa; at = quadro absoluto da METADE do movimento
//     dof = raio do desfoque (px em 1080×1920, 0 = tudo nítido; CU 12–16, MS 10–12, geral 0); focus = ponto 3D (padrão = look)
//     pos/look/focus podem ser funções de f (seguir um ator)
// Sem tremida nem deriva de mão (pedido do canal). fly (9 q com borrão) continua no main.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const pushK = (f, f0, rate = 0.0025, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0); let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos, look, k) => look.map((v, i) => v + (pos[i] - v) * k);
const zoomFov = (fov, k) => (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k);
const val = (x, f) => (typeof x === 'function' ? x(f) : x);
const keyStart = (k, a0) => (k.t != null ? a0 + Math.round(k.t * 30) : k.at != null ? k.at - (k.dur ?? 24) / 2 : k.f ?? a0);
const frameKey = (k, f, a0) => {
  const f0 = keyStart(k, a0), pos = val(k.pos, f), look = val(k.look, f), K = pushK(f, f0, k.push ?? 0.0025, k.punch || 0, k.punchN ?? 35), fov0 = k.fov ?? 45;
  return { pos: k.zoom ? pos : dolly(pos, look, K), look, fov: k.zoom ? zoomFov(fov0, K) : fov0, roll: k.roll || 0, dof: k.dof || 0, focus: k.focus != null ? val(k.focus, f) : look };
};
const mixCam = (a, b, k) => ({ pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k), dof: lerp(a.dof, b.dof, k), focus: lerp3(a.focus, b.focus, k) });
/** câmera no quadro f para as chaves de um shot que começa em a0 → { pos, look, fov, roll, dof, focus } */
export const camShots = (keys, f, a0 = 0) => {
  const K = [...keys].sort((a, b) => keyStart(a, a0) - keyStart(b, a0));
  // a primeira chave vale desde o começo do shot (sem push antes dela)
  let c = frameKey(K[0], Math.max(f, keyStart(K[0], a0)), a0);
  for (let i = 1; i < K.length; i++) {
    const k = K[i], f0 = keyStart(k, a0);
    if (f < f0) break;
    c = k.cut ? frameKey(k, f, a0) : mixCam(c, frameKey(k, f, a0), smooth((f - f0) / (k.dur ?? 24)));
  }
  return c;
};
