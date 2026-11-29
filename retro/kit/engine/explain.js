// Camada "explicadora" em pixel art, desenhada no canvas do HUD (resolução interna LW x LH) e ancorada em pontos 3D da cena.
// story.js: export const explainAt = (f) => [ {type, ...}, ... ]   (opcional). Catálogo em references/retro.md, seção "Efeitos que explicam".
// Âncoras: at:[x,y,z] (mundo, projetado pela câmera do quadro) | xy:[px,py] (pixels do HUD) | n:[0..1, 0..1] (fração da tela).
// Quase todo item aceita t (0..1) = progresso da entrada (linha crescendo, texto digitando); padrão 1.
// Também exporta a fonte bitmap 5x7 com acentos (drawText / textWidth), usada pelo HUD.
import * as THREE from './lib/three.module.js';

// ---------------------------------------------------------------- fonte bitmap 5x7 (maiúsculas; acentos em 2 linhas acima, cedilha abaixo)
const G = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F', H: '1111111F111111',
  I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11191513111111', O: '0E11111111110E', P: '1E11111E101010',
  Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '1111111515151B', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F',
  0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '0E11010601110E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808',
  8: '0E11110E11110E', 9: '0E11110F01020C',
  ' ': '00000000000000', '.': '00000000000C0C', ',': '000000000C0408', '!': '04040404040004', '?': '0E110102040004', ':': '000C0C000C0C00', ';': '000C0C000C0408',
  '-': '0000001F000000', '+': '0004041F040400', '/': '01010204081010', '%': '18190204081303', '(': '02040808080402', ')': '08040202020408', "'": '04040800000000',
  '"': '0A0A0000000000', '=': '00001F001F0000', '<': '02040810080402', '>': '08040201020408', '#': '0A0A1F0A1F0A0A', '*': '0004150E150400', '~': '00000815020000',
  '°': '0C12120C000000', '$': '040F140E051E04', '×': '00110A040A1100', '→': '0004021F020400', '←': '0004081F080400', '↑': '040E1504040404', '↓': '04040404150E04',
  _: '0000000000001F', '[': '0E08080808080E', ']': '0E02020202020E', '|': '04040404040404', '&': '0C12140815120D', '•': '00000E0E0E0000', '²': '0C12040810001E', 'º': '0C12120C001E00', 'ª': '0C020E120E001E', '@': '0E11171517100E', '\\': '10100804020101',
};
const ACC = { acute: ['02', '04'], grave: ['08', '04'], circ: ['04', '0A'], tilde: ['0D', '16'], uml: ['00', '0A'] };
const DIA = { Á: ['A', 'acute'], É: ['E', 'acute'], Í: ['I', 'acute'], Ó: ['O', 'acute'], Ú: ['U', 'acute'], À: ['A', 'grave'], È: ['E', 'grave'], Â: ['A', 'circ'], Ê: ['E', 'circ'], Ô: ['O', 'circ'],
  Ã: ['A', 'tilde'], Õ: ['O', 'tilde'], Ñ: ['N', 'tilde'], Ü: ['U', 'uml'], Ö: ['O', 'uml'], Ä: ['A', 'uml'], Ç: ['C', 'ced'] };
const rows = (h) => h.match(/../g).map((x) => parseInt(x, 16));
export const FONT_H = 11, FONT_W = 6;   // célula: 2 linhas de acento + 7 do glifo + 2 (cedilha/respiro); avanço de 6 px
const glyph = (ch) => {
  const d = DIA[ch]; const base = rows(G[d ? d[0] : ch] || G['?']);
  const top = d && ACC[d[1]] ? rows(ACC[d[1]].join('')) : [0, 0], bot = d && d[1] === 'ced' ? [0x04, 0x08] : [0, 0];
  return [...top, ...base, ...bot];
};
const GC = new Map();
const glyphOf = (ch) => { if (!GC.has(ch)) GC.set(ch, glyph(ch)); return GC.get(ch); };
const norm = (s) => String(s).toUpperCase();
export const textWidth = (s, scale = 1) => Math.max(0, norm(s).length * FONT_W * scale - scale);
/** Desenha texto em pixels inteiros. o: { scale, color, shadow ('#000' | false), align: left|center|right, bg } ; y = topo da célula. */
export function drawText(c, text, x, y, o = {}) {
  const s = Math.max(1, Math.round(o.scale || 1)), str = norm(text), w = textWidth(str, s);
  let x0 = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x); const y0 = Math.round(y);
  if (o.bg) { c.fillStyle = o.bg; c.fillRect(x0 - 2 * s, y0, w + 4 * s, FONT_H * s); }
  const pass = (dx, dy, col) => {
    c.fillStyle = col; let xx = x0 + dx;
    for (const ch of str) { const R = glyphOf(ch); for (let r = 0; r < FONT_H; r++) { const b = R[r]; if (b) for (let k = 0; k < 5; k++) if (b & (16 >> k)) c.fillRect(xx + k * s, y0 + dy + r * s, s, s); } xx += FONT_W * s; }
  };
  if (o.shadow !== false) pass(1, 1, o.shadow || '#000000');
  pass(0, 0, o.color || '#ffffff');
  return w;
}

// ---------------------------------------------------------------- primitivas de pixel
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const PAT = { solid: () => 0, dots: (x, y) => ((x * 3 + y * 5) % 7 === 0 ? 1 : 0), lines: (x, y) => (y % 4 === 0 ? 1 : 0), waves: (x, y) => ((y + Math.round(Math.sin(x / 3) * 1.5)) % 5 === 0 ? 1 : 0),
  bricks: (x, y) => (y % 5 === 0 || (x + (Math.floor(y / 5) % 2) * 4) % 8 === 0 ? 1 : 0), diag: (x, y) => ((x + y) % 5 === 0 ? 1 : 0), cross: (x, y) => (x % 6 === 0 && y % 6 < 3) || (y % 6 === 1 && x % 6 < 2 || y % 6 === 1 && x % 6 === 5) ? 1 : 0,
  grains: (x, y) => ((x * 7 + y * 13) % 11 < 2 ? 1 : 0), check: (x, y) => ((x >> 1) + (y >> 1)) % 2 };

export function makeExplain(c, LW, LH) {
  const v3 = new THREE.Vector3();
  const px = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const line = (x0, y0, x1, y1, col, w = 1, dash = 0, prog = 1) => {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), n = Math.max(dx, dy, 1), lim = Math.round(n * clamp(prog)); c.fillStyle = col; const o = Math.floor(w / 2);
    for (let i = 0; i <= lim; i++) { if (dash && Math.floor(i / dash) % 2) continue; c.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, w, w); }
    return [x0 + ((x1 - x0) * lim) / n, y0 + ((y1 - y0) * lim) / n];
  };
  const circle = (cx, cy, r, col, w = 1, sweep = 1) => { const n = Math.max(12, Math.round(r * 6.3)); c.fillStyle = col; for (let i = 0; i <= n * clamp(sweep); i++) { const a = (i / n) * 6.2832 - 1.5708; c.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), w, w); } };
  const head = (x, y, ang, col, s = 4) => { c.fillStyle = col; for (let i = 0; i <= s; i++) for (let j = -i; j <= i; j++) { const lx = -i, ly = j * 0.7; c.fillRect(Math.round(x + lx * Math.cos(ang) - ly * Math.sin(ang)), Math.round(y + lx * Math.sin(ang) + ly * Math.cos(ang)), 1, 1); } };
  const box = (x, y, w, h, bg = '#0a0f1e', edge = '#ffffff') => { x = Math.round(x); y = Math.round(y); c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = edge; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h); };
  const typed = (s, t) => (t == null || t >= 1 ? String(s) : String(s).slice(0, Math.max(0, Math.round(String(s).length * clamp(t)))));
  let cam = null, used = [];
  /** âncora -> [px, py] ou null (atrás da câmera). */
  const P = (a) => {
    if (!a) return null;
    if (a.xy) return a.xy; if (a.n) return [a.n[0] * LW, a.n[1] * LH];
    const w = Array.isArray(a) ? a : a.at; if (!w) return a.x != null ? [a.x, a.y] : null;
    if (w.length === 2) return w;
    v3.set(w[0], w[1], w[2]).project(cam); if (v3.z > 1 || v3.z < -1) return null;
    return [(v3.x * 0.5 + 0.5) * LW, (1 - (v3.y * 0.5 + 0.5)) * LH];
  };
  const keep = (x, w) => clamp(x, 6, LW - w - 6);

  const T = {
    /** rótulo simples preso a um ponto (nomes em mapas, legendas de objetos). */
    label(it) { const p = P(it); if (!p) return; const tw = textWidth(it.text, it.scale || 1), al = it.align || 'center', lx = clamp(p[0] + (it.dx || 0), al === 'center' ? tw / 2 + 5 : al === 'right' ? tw + 5 : 5, al === 'center' ? LW - tw / 2 - 5 : al === 'right' ? LW - 5 : LW - tw - 5);
      let ly = p[1] + (it.dy ?? -FONT_H - 2); const x0 = al === 'center' ? lx - tw / 2 : al === 'right' ? lx - tw : lx, hh = FONT_H * (it.scale || 1);   // desvia de rótulos já desenhados neste quadro
      for (let k = 0; k < 4 && used.some((r) => x0 < r[0] + r[2] + 2 && x0 + tw + 2 > r[0] && ly < r[1] + r[3] && ly + hh > r[1]); k++) ly -= hh + 1;
      used.push([x0, ly, tw, hh]);
      drawText(c, typed(it.text, it.t), lx, ly, { scale: it.scale, color: it.color || '#ffffff', align: al, bg: it.bg === undefined ? '#0a0f1ecc' : it.bg }); if (it.dot !== false) { px(p[0] - 1, p[1] - 1, it.dotColor || it.color || '#ffd93b', 3, 3); } },
    /** ponto + linha quebrada + caixa de texto: "isto aqui é X". */
    callout(it) {
      const p = P(it); if (!p) return; const t = it.t ?? 1, col = it.color || '#ffd93b', s = it.scale || 1, txt = String(it.text || ''), lines = txt.split('\n');
      const w = Math.max(...lines.map((l) => textWidth(l, s))) + 8, h = lines.length * (FONT_H * s + 1) + 5;
      const side = it.side || (p[0] > LW / 2 ? 'left' : 'right'), dx = it.dx ?? (side === 'left' ? -34 : 34), dy = it.dy ?? -38;
      const ex = p[0] + dx, ey = p[1] + dy, bx = keep(side === 'left' ? ex - w : ex, w), by = clamp(ey - h / 2, 6, LH - h - 6);
      circle(p[0], p[1], 3, col, 1); px(p[0], p[1], col);
      const a = clamp(t / 0.5); const e1 = line(p[0], p[1], p[0] + dx * 0.55, ey, col, 1, 0, a); if (a >= 1) line(e1[0], e1[1], side === 'left' ? bx + w : bx, ey, col, 1, 0, 1);
      if (t > 0.45) { box(bx, by, w, h, it.bg || '#0a0f1e', col); lines.forEach((l, i) => drawText(c, typed(l, (t - 0.45) / 0.55), bx + 4, by + 2 + i * (FONT_H * s + 1), { scale: s, color: it.textColor || '#ffffff', shadow: false })); }
    },
    /** seta de um ponto a outro (tela ou mundo), com ponta. curve > 0 arqueia. */
    arrow(it) {
      const a = P(it.from), b = P(it.to); if (!a || !b) return; const t = clamp(it.t ?? 1), col = it.color || '#ffd93b', w = it.w || 2, n = 18, cv = it.curve || 0;
      const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * cv, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * cv; let prev = a, last = a, pl = a;
      const q = (u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * my + u * u * b[1]];
      for (let i = 1; i <= n; i++) { const u = (i / n) * t, pt = q(u); if (it.outline !== false) line(prev[0] + 1, prev[1] + 1, pt[0] + 1, pt[1] + 1, '#000000', w); pl = prev; prev = pt; last = pt; }
      prev = a; for (let i = 1; i <= n; i++) { const pt = q((i / n) * t); line(prev[0], prev[1], pt[0], pt[1], col, w, it.dash || 0); prev = pt; }
      if (t > 0.05) head(last[0], last[1], Math.atan2(last[1] - pl[1], last[0] - pl[0]), col, it.head || 5 + w);
      if (it.text) drawText(c, it.text, mx, my - FONT_H - 3, { align: 'center', color: col, bg: '#0a0f1ecc', scale: it.scale });
    },
    /** anel de destaque em volta de um ponto. rw = raio em unidades do mundo; r = raio em pixels. pulse anima. */
    ring(it, f) {
      const p = P(it); if (!p) return; let r = it.r || 12;
      if (it.rw && it.at) { const e = P([it.at[0] + it.rw, it.at[1], it.at[2]]); if (e) r = Math.max(4, Math.hypot(e[0] - p[0], e[1] - p[1])); }
      const col = it.color || '#ffd93b', t = clamp(it.t ?? 1);
      circle(p[0], p[1], r, col, it.w || 1, t); if (it.w !== 1) circle(p[0], p[1], r + 1, col, 1, t);
      if (it.pulse) { const k = ((f / 30) * (it.pulse === true ? 1 : it.pulse)) % 1; circle(p[0], p[1], r + k * r * 0.9, col, 1, 1); }
    },
    /** rota/trilha que avança por vários pontos (mundo ou tela). */
    path(it) {
      const pts = (it.pts || []).map((q) => P(q)).filter(Boolean); if (pts.length < 2) return; const col = it.color || '#ff4a5a', t = clamp(it.t ?? 1);
      const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0) || 1; let go = tot * t, end = pts[0], dir = 0;
      for (let i = 0; i < seg.length && go > 0; i++) { const k = Math.min(1, go / seg[i]); end = line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, it.w || 2, it.dash || 0, k); dir = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]); go -= seg[i]; }
      if (it.head !== false) head(end[0], end[1], dir, col, 5); if (it.dotStart !== false) px(pts[0][0] - 1, pts[0][1] - 1, col, 3, 3);
    },
    /** régua entre dois pontos, com tracinhos nas pontas e o valor no meio. */
    measure(it) {
      const a = P(it.from), b = P(it.to); if (!a || !b) return; const col = it.color || '#ffffff', t = clamp(it.t ?? 1), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang) * 4, ny = Math.cos(ang) * 4;
      const e = line(a[0], a[1], b[0], b[1], col, 1, 3, t); line(a[0] - nx, a[1] - ny, a[0] + nx, a[1] + ny, col, 1); if (t >= 1) line(e[0] - nx, e[1] - ny, e[0] + nx, e[1] + ny, col, 1);
      if (it.text && t > 0.5) drawText(c, it.text, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - FONT_H - 3, { align: 'center', color: it.textColor || '#ffd93b', bg: '#0a0f1ecc', scale: it.scale });
    },
    /** número grande que sobe de from a to. */
    counter(it) {
      const p = P(it) || [LW / 2, LH * 0.2], t = clamp(it.t ?? 1), v = (it.from || 0) + ((it.to ?? it.value ?? 0) - (it.from || 0)) * (1 - Math.pow(1 - t, 3)), s = it.scale || 3;
      const txt = (it.prefix || '') + (it.decimals ? v.toFixed(it.decimals) : Math.round(v).toLocaleString('pt-BR')) + (it.suffix || '');
      drawText(c, txt, p[0], p[1], { scale: s, align: it.align || 'center', color: it.color || '#ffd93b', bg: it.bg });
      if (it.label) drawText(c, it.label, p[0], p[1] + FONT_H * s + 1, { scale: Math.max(1, s - 2), align: it.align || 'center', color: it.labelColor || '#ffffff', bg: it.bg });
    },
    /** medidor/barra (v de 0 a max). dir: 'h' | 'v'. */
    bar(it) {
      const p = P(it) || [20, 60], w = it.w || 120, h = it.h || 10, v = clamp((it.v ?? 0) / (it.max || 1)), col = it.color || '#3ff0ff';
      box(p[0], p[1], w, h, it.bg || '#0a0f1e', it.edge || '#ffffff');
      if (it.dir === 'v') px(p[0] + 2, p[1] + h - 2 - Math.round((h - 4) * v), col, w - 4, Math.round((h - 4) * v)); else px(p[0] + 2, p[1] + 2, col, Math.round((w - 4) * v), h - 4);
      for (let i = 1; i < (it.ticks || 0); i++) it.dir === 'v' ? px(p[0] + w - 4, p[1] + (h * i) / it.ticks, '#ffffff', 3, 1) : px(p[0] + (w * i) / it.ticks, p[1] + h - 4, '#ffffff', 1, 3);
      if (it.label) drawText(c, it.label, p[0], p[1] - FONT_H - 1, { color: it.labelColor || '#ffffff', scale: it.scale });
      if (it.text) drawText(c, it.text, p[0] + w, p[1] - FONT_H - 1, { color: col, align: 'right', scale: it.scale });
    },
    /** caixa de informação: título + linhas (digitadas com t). */
    panel(it) {
      const s = it.scale || 1, lines = it.lines || [], w = it.w || Math.max(textWidth(it.title || '', s), ...lines.map((l) => textWidth(l, s))) + 10, h = it.h || (lines.length + (it.title ? 1 : 0)) * (FONT_H * s + 1) + 6;
      const p = P(it) || [(LW - w) / 2, 40], x = keep(it.align === 'center' ? p[0] - w / 2 : p[0], w), t = it.t ?? 1; box(x, p[1], w, h, it.bg || '#0a0f1e', it.color || '#ffd93b'); let y = p[1] + 3;
      if (it.title) { drawText(c, it.title, x + 5, y, { scale: s, color: it.color || '#ffd93b', shadow: false }); y += FONT_H * s + 1; }
      lines.forEach((l, i) => { drawText(c, typed(l, t * lines.length - i), x + 5, y, { scale: s, color: it.textColor || '#ffffff', shadow: false }); y += FONT_H * s + 1; });
    },
    /** comparação: barras horizontais com rótulo e valor (items: [{label, v, text, color}]). */
    versus(it) {
      const items = it.items || [], w = it.w || LW - 60, p = P(it) || [30, LH * 0.25], max = it.max || Math.max(...items.map((i) => i.v), 1), t = clamp(it.t ?? 1), rh = 26;
      if (it.title) drawText(c, it.title, p[0], p[1] - FONT_H - 4, { color: '#ffffff', bg: '#0a0f1ecc' });
      items.forEach((q, i) => { const y = p[1] + i * rh, k = clamp(t * items.length - i * 0.6), bw = Math.round((w - 4) * (q.v / max) * (1 - Math.pow(1 - k, 3)));
        drawText(c, q.label, p[0], y, { color: '#ffffff', bg: '#0a0f1ecc' }); box(p[0], y + FONT_H + 1, w, 9, '#0a0f1e', '#ffffff'); px(p[0] + 2, y + FONT_H + 3, q.color || '#3ff0ff', bw, 5);
        if (k > 0.6 && q.text) drawText(c, q.text, p[0] + w, y, { color: q.color || '#3ff0ff', align: 'right', bg: '#0a0f1ecc' }); });
    },
    /** corte transversal: camadas empilhadas com textura, rótulos e (opcional) uma falha que desloca o bloco da direita. */
    cutaway(it) {
      const p = P(it) || [20, LH * 0.45], w = it.w || LW - 40, h = it.h || 150, layers = it.layers || [], t = clamp(it.t ?? 1), sp = it.split, sx = sp ? Math.round(w * (sp.at ?? 0.5)) : w, tot = layers.reduce((a, l) => a + (l.h || 1), 0) || 1;
      const off = sp ? Math.round((sp.shift || 0) * clamp(sp.t ?? 1)) : 0, lat = sp ? Math.round((sp.slide || 0) * clamp(sp.t ?? 1)) : 0;
      box(p[0] - 2, p[1] - 2, w + 4, h + 4 + Math.abs(off), '#05070f', it.color || '#ffffff');
      let y = 0;
      for (const l of layers) {
        const lh = Math.round((h * (l.h || 1)) / tot), vis = Math.round(lh * clamp(t * layers.length - layers.indexOf(l) * 0.5)), pat = PAT[l.pattern] || PAT.solid;
        for (let yy = 0; yy < vis; yy++) for (let xx = 0; xx < w; xx++) { const right = xx >= sx, oy = right ? off : 0, ox = right ? lat : 0; px(p[0] + xx, p[1] + y + yy + oy + (off < 0 && !right ? 0 : 0), pat(xx + ox, yy) ? l.color2 || '#000000' : l.color || '#888888'); }
        if (l.label && vis >= FONT_H) drawText(c, l.label, p[0] + 4, p[1] + y + Math.max(1, (lh - FONT_H) / 2), { color: l.textColor || '#ffffff', bg: '#0a0f1ecc' });
        y += lh;
      }
      if (sp) { for (let yy = -2; yy < h + Math.abs(off) + 2; yy++) px(p[0] + sx + Math.round(((sp.lean || 0) * (yy - h / 2)) / h), p[1] + yy, sp.color || '#ff4a5a', 2, 1);
        if (sp.label) drawText(c, sp.label, p[0] + sx, p[1] - FONT_H - 5, { align: 'center', color: sp.color || '#ff4a5a', bg: '#0a0f1ecc' });
        if (sp.arrows) { const ay = p[1] + h * 0.5; T.arrow({ from: [p[0] + sx - 14, ay + 22], to: [p[0] + sx - 14, ay - 22], color: '#ffd93b', outline: true }); T.arrow({ from: [p[0] + sx + 16, ay - 22], to: [p[0] + sx + 16, ay + 22], color: '#ffd93b', outline: true }); } }
      if (it.title) drawText(c, it.title, p[0], p[1] - FONT_H - 5, { color: it.color || '#ffffff', bg: '#0a0f1ecc' });
    },
    /** foco: escurece (em xadrez) tudo fora de um círculo em volta do ponto. */
    spot(it) {
      const p = P(it); if (!p) return; let r = it.r || 40; if (it.rw && it.at) { const e = P([it.at[0] + it.rw, it.at[1], it.at[2]]); if (e) r = Math.max(8, Math.hypot(e[0] - p[0], e[1] - p[1])); }
      const k = clamp(it.t ?? 1), dark = it.color || '#05070f'; c.fillStyle = dark; r = r + (1 - k) * LH;
      for (let y = 0; y < LH; y++) for (let x = (y & 1); x < LW; x += 2) if ((x - p[0]) ** 2 + (y - p[1]) ** 2 > r * r) c.fillRect(x, y, 1, 1);
      circle(p[0], p[1], r, it.edge || '#ffd93b', 1);
    },
    /** lupa: amplia a região em volta de um ponto 3D numa janela (precisa do callback grab do motor). */
    inset(it, f, grab) {
      const p = P(it); if (!p || !grab) return; const z = it.zoom || 3, w = it.w || 110, h = it.h || 110, sw = Math.round(w / z), sh = Math.round(h / z), x = keep(it.x ?? (p[0] > LW / 2 ? 10 : LW - w - 10), w), y = it.y ?? 70;
      const data = grab(Math.round(p[0] - sw / 2), Math.round(p[1] - sh / 2), sw, sh); if (!data) return;
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const k = (j * sw + i) * 4; c.fillStyle = `rgb(${data[k]},${data[k + 1]},${data[k + 2]})`; c.fillRect(x + i * z, y + j * z, z, z); }
      const col = it.color || '#ffd93b'; box(Math.round(p[0] - sw / 2) - 1, Math.round(p[1] - sh / 2) - 1, sw + 2, sh + 2, 'rgba(0,0,0,0)', col);
      c.fillStyle = col; c.fillRect(x - 1, y - 1, w + 2, 1); c.fillRect(x - 1, y + h, w + 2, 1); c.fillRect(x - 1, y - 1, 1, h + 2); c.fillRect(x + w, y - 1, 1, h + 2);
      line(p[0], p[1] - sh / 2, x + w / 2, y + h, col, 1, 2);
      if (it.text) drawText(c, it.text, x + w / 2, y + h + 3, { align: 'center', color: col, bg: '#0a0f1ecc' });
    },
  };
  return {
    types: Object.keys(T),
    /** desenha por cima do HUD atual (não limpa o canvas). grab(x, y, w, h) -> Uint8Array RGBA de cima para baixo, ou null. */
    draw(items, f, camera, grab) { cam = camera; used = []; for (const it of items || []) { const fn = T[it.type]; if (fn && (it.t === undefined || it.t > 0)) fn(it, f, grab); } },
  };
}
