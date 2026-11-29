// CÓPIA (2026-11-25) do personagem PS1 da skill retro-crt-short, a pedido do usuário ("igual o estilo crt"). Isolado: não importa nada da retro.
// 2D pixel-art expression library. A face is a 24x16 transparent canvas (eyes + brows + mouth + extras) that can be
//  - mapped on a 3D low-poly head as a decal (chars.js), or
//  - drawn as a flat 2D card / HUD portrait (drawFace(name, ctx, x, y, scale)).
// 60 presets are built from reusable parts, so new expressions are one line in PRESETS. Right eye = mirrored left eye unless the
// preset gives eyeR. Brows are [left, right] names (or one name, mirrored).
import * as THREE from './lib/three.module.js';

export const FW = 24, FH = 16;
// X dark ink, W white, H highlight (white), R red/pink, B blue, Y yellow, K black, G gray, P pink
const COL = { X: '#1b1424', W: '#ffffff', H: '#ffffff', R: '#e8433f', B: '#5ab4ff', Y: '#ffd93b', K: '#000000', G: '#8a8a99', P: '#ff8fb0', O: '#f28a30', D: '#6b2d3a', C: '#37c6c0', T: '#ff7a8a' };

// eyes: left eye patterns, anchored at (x,y) of their top-left; '.' = nothing
export const EYES = {
  open: [".XX.", "XWXX", "XXXX", "XXXX", ".XX."],
  dot: ["XX", "XX"],
  big: [".XXX.", "XWWXX", "XWXXX", "XXXXX", ".XXX."],
  wide: [".XXX.", "XWWWX", "XWXWX", "XWWWX", ".XXX."],
  tiny: ["X"],
  happy: [".XX.", "X..X"],
  closed: ["XXXX"],
  sleepy: ["XXXX", "XXXX", ".XX."],
  angry: ["XX..", "XXXX", "XXXX", ".XXX"],
  sad: ["..XX", "XXXX", "XXXX", "XXX."],
  slit: ["XXXX", "XWXX"],
  glare: ["XXXX", "XWXX", "XXXX"],
  star: ["..Y..", ".YYY.", "YYYYY", ".YYY.", "Y...Y"],
  heart: ["RR.RR", "RRRRR", "RRRRR", ".RRR.", "..R.."],
  spiral: ["XXXXX", "X...X", "X.XXX", "X...X", "XXXXX"],
  cross: ["X...X", ".X.X.", "..X..", ".X.X.", "X...X"],
  sparkle: [".XXX.", "XWXWX", "XXXXX", "XXXXX", ".XXX."],
  look_r: [".XX.", "XWWX", "XWXX", "XWWX", ".XX."],
  look_up: [".XX.", "XXXX", "XWWX", "XWWX", ".XX."],
  shades: ["KKKKK", "KGKKK", "KKKKK"],
  dollar: [".GYG.", "GYGYG", "YYGGY", "GYGYG", ".GYG."],
  hollow: [".XXX.", "X...X", "X...X", "X...X", ".XXX."],
  tear: [".XX.", "XWXX", "XXXX", "XXXX", ".XX."],
};
// brows: 3-wide pattern drawn above the eye; flip for the right side.  value = [rows from top, pattern]
export const BROWS = {
  none: null,
  flat: ["XXXX"],
  up: [".XX.", "X..X"],                 // arch
  high: ["...", ".XX.", "X..X"],        // very high arch
  angry: ["XX..", ".XXX"],              // inner end down
  sad: ["..XX", "XXX."],                 // inner end up
  worry: ["...X", "XXX."],
  slant: ["XXXX", "...."],
  one: ["XXX"],
  thick: ["XXXX", "XXXX"],
};
// mouths: drawn centered at x=12 (width given by pattern), top at y
export const MOUTHS = {
  smile: ["X....X", ".XXXX."],
  grin: ["XXXXXXXX", "XWWWWWWX", ".XXXXXX."],
  open_smile: ["XXXXXXX", "XRRRRRX", ".XRRRX.", "..XXX.."],
  laugh: ["XXXXXXXXX", "XWWWWWWWX", "XRRRRRRRX", ".XRRRRRX.", "..XXXXX.."],
  big_o: [".XXXX.", "XRRRRX", "XRRRRX", "XRRRRX", ".XXXX."],
  o: [".XX.", "X..X", ".XX."],
  tiny_o: ["XX", "XX"],
  flat: ["XXXXXX"],
  short: ["XXX"],
  frown: [".XXXX.", "X....X"],
  big_frown: ["..XXXX..", ".X....X.", "X......X"],
  smirk: ["......XX", "...XXX..", "XXX....."],
  smirk_l: ["XX......", "..XXX...", ".....XXX"],
  tongue: ["XXXXXXX", ".XXTTX.", "..XTTX."],
  wavy: ["X.X.X.X", ".X.X.X."],
  teeth: ["XXXXXXXX", "XWXWXWXX", "XXXXXXXX"],
  shout: ["XXXXXXXX", "XDDDDDDX", "XDDDDDDX", "XDDDDDDX", "XDDDDDDX", ".XXXXXX."],
  kiss: ["..XX..", ".XPPX.", "..XX.."],
  whistle: ["XX", "XX", "XX"],
  cat: ["X.X.X", ".XXX."],
  drool: ["XXXXXX", "..XBBX", "...BB."],
  gasp: [".XXXX.", "XDDDDX", "XDDDDX", ".XXXX."],
  yawn: [".XXXXX.", "XDDDDDX", "XDDTDDX", "XDDDDDX", ".XXXXX."],
  sob: ["XXXXXXX", "XDDDDDX", "X.XXX.X"],
  sick: ["X.XX.XX", ".XXGGX."],
  fang: ["XXXXXXX", "XW.X.WX", ".X...X."],
};
// extras: [name, fn(ctx)] drawn last
const E = {
  blush: (d) => { d.rect(2, 9, 3, 1, 'P'); d.rect(19, 9, 3, 1, 'P'); },
  blush2: (d) => { d.rect(1, 8, 4, 2, 'P'); d.rect(19, 8, 4, 2, 'P'); },
  sweat: (d) => { d.px(20, 1, 'B'); d.rect(20, 2, 1, 2, 'B'); d.px(19, 3, 'B'); d.px(21, 3, 'B'); d.px(20, 4, 'B'); },
  tear_l: (d) => { d.rect(4, 8, 1, 4, 'B'); d.px(4, 12, 'B'); },
  tear_r: (d) => { d.rect(19, 8, 1, 4, 'B'); d.px(19, 12, 'B'); },
  tears: (d) => { d.rect(3, 8, 2, 5, 'B'); d.rect(19, 8, 2, 5, 'B'); },
  vein: (d) => { d.px(20, 0, 'R'); d.px(21, 0, 'R'); d.px(20, 1, 'R'); d.px(22, 1, 'R'); d.px(21, 2, 'R'); d.px(22, 2, 'R'); },
  sparkles: (d) => { for (const [x, y] of [[1, 1], [22, 2], [3, 13], [21, 12]]) { d.px(x, y, 'Y'); d.px(x - 1, y, 'Y'); d.px(x + 1, y, 'Y'); d.px(x, y - 1, 'Y'); d.px(x, y + 1, 'Y'); } },
  question: (d) => { d.rect(20, 0, 3, 1, 'Y'); d.px(22, 1, 'Y'); d.px(21, 2, 'Y'); d.px(21, 3, 'Y'); d.px(21, 5, 'Y'); },
  exclaim: (d) => { d.rect(21, 0, 2, 4, 'R'); d.rect(21, 5, 2, 1, 'R'); },
  zzz: (d) => { d.rect(18, 1, 3, 1, 'C'); d.px(20, 2, 'C'); d.px(19, 3, 'C'); d.rect(18, 4, 3, 1, 'C'); d.rect(22, 0, 2, 1, 'C'); d.px(23, 1, 'C'); },
  hearts: (d) => { d.px(20, 1, 'R'); d.px(22, 1, 'R'); d.rect(20, 2, 3, 1, 'R'); d.px(21, 3, 'R'); d.px(1, 3, 'R'); d.px(3, 3, 'R'); d.rect(1, 4, 3, 1, 'R'); d.px(2, 5, 'R'); },
  dizzy: (d) => { for (const x of [1, 11, 21]) { d.px(x, 0, 'Y'); d.px(x - 1, 1, 'Y'); d.px(x + 1, 1, 'Y'); d.px(x, 2, 'Y'); } },
  gloom: (d) => { for (let i = 0; i < 5; i++) d.rect(3 + i * 4, 0, 1, 3 + (i % 2), 'D'); },
  drop2: (d) => { d.px(2, 2, 'B'); d.px(2, 3, 'B'); d.px(21, 2, 'B'); d.px(21, 3, 'B'); },
  green: (d) => { d.rect(1, 6, 22, 1, 'C'); },
  scar: (d) => { for (let i = 0; i < 4; i++) d.px(16 + i, 3 + i, 'R'); },
  bandaid: (d) => { d.rect(15, 8, 4, 2, 'Y'); d.px(16, 8, 'O'); },
  notes: (d) => { d.rect(21, 1, 1, 4, 'X'); d.rect(19, 4, 2, 2, 'X'); d.px(22, 1, 'X'); },
};

// name: [eye, brows, mouth, extra, eyeR?]
export const PRESETS = {
  neutral: ['open', 'none', 'flat'], happy: ['happy', 'none', 'smile'], joy: ['happy', 'up', 'open_smile'], laugh: ['happy', 'up', 'laugh'],
  grin: ['open', 'up', 'grin'], smug: ['slit', 'slant', 'smirk'], smirk: ['open', 'one', 'smirk'], wink: ['open', 'up', 'smile', null, 'closed'],
  kiss: ['closed', 'up', 'kiss', 'hearts'], love: ['heart', 'up', 'smile', 'hearts'], shy: ['look_r', 'worry', 'short', 'blush'],
  blush_smile: ['happy', 'none', 'smile', 'blush2'], embarrassed: ['dot', 'worry', 'wavy', 'blush2'], nervous: ['look_r', 'worry', 'wavy', 'sweat'],
  worried: ['open', 'worry', 'frown'], scared: ['wide', 'high', 'teeth', 'sweat'], terror: ['wide', 'high', 'shout', 'drop2'],
  shocked: ['wide', 'high', 'big_o'], surprised: ['big', 'up', 'o'], gasp: ['wide', 'high', 'gasp', 'exclaim'], confused: ['open', 'one', 'wavy', 'question'],
  thinking: ['look_up', 'one', 'short', 'question'], suspicious: ['slit', 'angry', 'short'], skeptical: ['open', 'one', 'flat'],
  annoyed: ['glare', 'flat', 'frown'], angry: ['angry', 'angry', 'frown', 'vein'], furious: ['angry', 'thick', 'teeth', 'vein'],
  rage: ['angry', 'angry', 'shout', 'vein'], grumpy: ['glare', 'angry', 'big_frown'], sulk: ['sad', 'flat', 'big_frown'], sad: ['sad', 'sad', 'frown'],
  cry: ['sad', 'sad', 'frown', 'tears'], sob: ['closed', 'sad', 'sob', 'tears'], tearful: ['big', 'sad', 'frown', 'tear_l'],
  disappointed: ['sleepy', 'sad', 'big_frown'], tired: ['sleepy', 'flat', 'short', 'gloom'], sleepy: ['sleepy', 'none', 'tiny_o'],
  sleeping: ['closed', 'none', 'tiny_o', 'zzz'], yawn: ['closed', 'flat', 'yawn'], dizzy: ['spiral', 'none', 'wavy', 'dizzy'],
  dead: ['cross', 'none', 'flat'], stunned: ['dot', 'high', 'tiny_o'], determined: ['angry', 'thick', 'grin'], brave: ['open', 'angry', 'smirk'],
  cool: ['shades', 'none', 'smirk'], excited: ['sparkle', 'high', 'open_smile', 'sparkles'], starstruck: ['star', 'high', 'open_smile', 'sparkles'],
  mischievous: ['slit', 'angry', 'cat'], evil: ['angry', 'angry', 'fang'], greedy: ['dollar', 'up', 'grin'], hungry: ['big', 'up', 'drool'],
  sick: ['spiral', 'worry', 'sick', 'green'], pain: ['closed', 'worry', 'teeth', 'sweat'], disgust: ['slit', 'angry', 'wavy'], hype: ['sparkle', 'up', 'shout', 'sparkles'],
  deadpan: ['dot', 'flat', 'flat'], proud: ['happy', 'up', 'smirk', 'sparkles'], relieved: ['closed', 'sad', 'smile', 'sweat'], bored: ['sleepy', 'flat', 'flat'],
  singing: ['happy', 'up', 'big_o', 'notes'], whistling: ['look_up', 'up', 'whistle', 'notes'], hurt: ['closed', 'worry', 'frown', 'bandaid'], battle: ['angry', 'thick', 'grin', 'scar'],
  hollow: ['hollow', 'none', 'flat'], silly: ['look_r', 'up', 'tongue'], stern: ['open', 'angry', 'flat'], hopeful: ['big', 'sad', 'smile', 'sparkles'],
};
export const FACE_NAMES = Object.keys(PRESETS);

const flipPat = (p) => p.map((r) => [...r].reverse().join(''));

class Painter {
  constructor(ctx, ox = 0, oy = 0, k = 1) { this.c = ctx; this.ox = ox; this.oy = oy; this.k = k; }
  px(x, y, col) { this.c.fillStyle = COL[col] || col; this.c.fillRect(this.ox + x * this.k, this.oy + y * this.k, this.k, this.k); }
  rect(x, y, w, h, col) { this.c.fillStyle = COL[col] || col; this.c.fillRect(this.ox + x * this.k, this.oy + y * this.k, w * this.k, h * this.k); }
  pat(p, x, y) { p.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && COL[ch]) this.px(x + i, y + j, ch); })); }
}
const w_ = (p) => Math.max(...p.map((r) => r.length));

/** Paint a preset (or {eye,brow,mouth,extra,eyeR}) with the painter. Eye centres: x=6.5 and 17.5, y=5. */
function paint(d, spec) {
  const [eye, brow, mouth, extra, eyeR] = Array.isArray(spec) ? spec : [spec.eye, spec.brow, spec.mouth, spec.extra, spec.eyeR];
  const L = EYES[eye] || EYES.open, R = eyeR ? EYES[eyeR] : null;
  const lw = w_(L), rpat = R || flipPat(L), rw = w_(rpat), eh = L.length;
  const ex = 6 - (lw >> 1), ey = 4, rx = 18 - (rw >> 1);
  d.pat(L, ex, ey); d.pat(rpat, rx, ey);
  const [bl, br] = Array.isArray(brow) ? brow : [brow, brow];
  const drawBrow = (name, cx, flip) => { const b = BROWS[name]; if (!b) return; const p = flip ? flipPat(b) : b; d.pat(p, cx - (w_(p) >> 1), ey - 1 - p.length); };
  drawBrow(bl, 6, false); drawBrow(br, 18, true);
  const m = MOUTHS[mouth] || MOUTHS.flat; d.pat(m, 12 - (w_(m) >> 1), 10 + (eh > 4 ? 0 : 0));
  if (extra && E[extra]) E[extra](d);
}

const cache = new Map();
/** Offscreen canvas 24x16 with the expression. Name may be a preset or a spec object. */
export function faceCanvas(name) {
  const key = typeof name === 'string' ? name : JSON.stringify(name);
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = FW; c.height = FH;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const spec = typeof name === 'string' ? (PRESETS[name] || PRESETS.neutral) : name;
  paint(new Painter(ctx), spec);
  cache.set(key, c); return c;
}
const hiCache = new Map();
/** Versão 48x32 da expressão: o desenho 24x16 ampliado com Scale2x (EPX), que arredonda diagonais sem borrar. Usada na cabeça PS1 (chars.js). */
export function faceCanvasHi(name) {
  const key = typeof name === 'string' ? name : JSON.stringify(name);
  if (hiCache.has(key)) return hiCache.get(key);
  const src = faceCanvas(name).getContext('2d').getImageData(0, 0, FW, FH), S = new Uint32Array(src.data.buffer);
  const c = document.createElement('canvas'); c.width = FW * 2; c.height = FH * 2; const ctx = c.getContext('2d'), out = ctx.createImageData(FW * 2, FH * 2), O = new Uint32Array(out.data.buffer);
  const at = (x, y) => (x < 0 || y < 0 || x >= FW || y >= FH ? 0 : S[y * FW + x]);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), o = (y * 2) * FW * 2 + x * 2;
    O[o] = C === A && C !== D && A !== B ? A : P; O[o + 1] = A === B && A !== C && B !== D ? B : P;
    O[o + FW * 2] = D === C && D !== B && C !== A ? C : P; O[o + FW * 2 + 1] = B === D && B !== A && D !== C ? D : P;
  }
  ctx.putImageData(out, 0, 0); hiCache.set(key, c); return c;
}
const texCache = new Map();
/** Nearest-filtered THREE texture for the expression (shared, do not mutate). hi = true usa a versão 48x32. */
export function faceTexture(name, hi = false) {
  const key = (typeof name === 'string' ? name : JSON.stringify(name)) + (hi ? '@2' : '');
  if (texCache.has(key)) return texCache.get(key);
  const t = new THREE.CanvasTexture(hi ? faceCanvasHi(name) : faceCanvas(name));
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  texCache.set(key, t); return t;
}
/** Draw the expression onto any 2D context at (x,y) with integer scale (flat card / HUD portrait / contact sheet). */
export function drawFace(name, ctx, x, y, scale = 4, skin = null) {
  if (skin) { ctx.fillStyle = skin; ctx.fillRect(x, y, FW * scale, FH * scale); }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(faceCanvas(name), x, y, FW * scale, FH * scale);
}
/** Transition between expressions: 'blink' goes a -> closed -> b (t in 0..1), 'cut' switches at t>=0.5. */
export function blendFace(a, b, t, mode = 'blink') {
  if (a === b || t <= 0) return a;
  if (t >= 1) return b;
  if (mode === 'blink') return t < 0.33 ? a : t < 0.66 ? 'sleepy' : b;
  return t < 0.5 ? a : b;
}
/** Contact sheet of every expression (for the catalog and the storyboard of faces). */
export function faceSheet(cols = 8, scale = 4, skin = '#f5c9a0') {
  const n = FACE_NAMES.length, rows = Math.ceil(n / cols), cw = FW * scale + 8, ch = FH * scale + 20;
  const c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch;
  const x = c.getContext('2d'); x.fillStyle = '#14101c'; x.fillRect(0, 0, c.width, c.height); x.font = '11px monospace'; x.fillStyle = '#eee';
  FACE_NAMES.forEach((nm, i) => { const px = (i % cols) * cw + 4, py = Math.floor(i / cols) * ch + 4; drawFace(nm, x, px, py, scale, skin); x.fillStyle = '#eee'; x.fillText(nm, px, py + FH * scale + 13); });
  return c;
}
