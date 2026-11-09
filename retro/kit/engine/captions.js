// Burned-in subtitles for the retro engine: a 540x960 canvas (2x the internal 270x480 so the text is crisper than the HUD but still blocky),
// composited by crt.js AFTER the transition mask (visible during blocks/glitch) and BEFORE curvature/scanlines/mask (still looks like a TV).
// Config (story.js `export const CAPTIONS`, per-episode edits.json `captions`): { on, mode:'word'|'phrase', chunk, y, size, color, active, bg, stroke, upper, maxW, lead, tail }.
import * as THREE from './lib/three.module.js';

export const CAP_DEFAULTS = { on: true, mode: 'word', chunk: 3, y: 0.865, size: 34, color: '#ffffff', active: '#ffd93b', bg: 'rgba(14,4,32,0.62)', stroke: '#000000', upper: true, maxW: 0.82, lead: 0.04, tail: 0.28 };
export const CAP_W = 540, CAP_H = 960;

export function makeCaptions() {
  const c = document.createElement('canvas'); c.width = CAP_W; c.height = CAP_H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const tex = new THREE.CanvasTexture(c); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace;
  let key = '';
  /** Group the words in chunks (N words, or whole punctuation-delimited phrases for mode 'phrase'). Cached per (words, mode, chunk). */
  const groupsCache = new Map();
  const groupsOf = (W, o) => {
    const k = `${W.length}|${o.mode}|${o.chunk}`; if (groupsCache.has(k)) return groupsCache.get(k);
    const G = []; let cur = [];
    W.forEach((w, i) => { cur.push(i); const end = o.mode === 'phrase' ? /[.!?…]["”')]?$/.test(w.w) || cur.length >= 9 || (/[,;:]$/.test(w.w) && cur.length >= 4) : cur.length >= o.chunk || /[.!?…]["”')]?$/.test(w.w); if (end) { G.push(cur); cur = []; } });
    if (cur.length) G.push(cur);
    groupsCache.set(k, G); return G;
  };
  return {
    tex, canvas: c,
    /** Draw the caption for time t (seconds). Returns false when nothing is shown. */
    draw(t, W, opt) {
      const o = { ...CAP_DEFAULTS, ...(opt || {}) };
      if (!o.on || !W || !W.length) { if (key !== 'off') { x.clearRect(0, 0, CAP_W, CAP_H); tex.needsUpdate = true; key = 'off'; } return false; }
      const G = groupsOf(W, o);
      let gi = -1; for (let i = 0; i < G.length; i++) { const a = W[G[i][0]], b = W[G[i][G[i].length - 1]], nextS = G[i + 1] ? W[G[i + 1][0]].s : 1e9; if (t >= a.s - o.lead && t < Math.min(b.e + o.tail, nextS - o.lead * 0.5 + 1e-6)) { gi = i; break; } }
      let act = -1; if (gi >= 0) for (const i of G[gi]) if (t >= W[i].s - 0.02 && t < W[i].e + 0.12) act = i; if (gi >= 0 && act < 0) act = t < W[G[gi][0]].s ? -1 : G[gi].filter((i) => W[i].s <= t).pop() ?? -1;
      const k2 = `${gi}|${act}|${o.size}|${o.y}|${o.color}|${o.active}|${o.bg}`; if (k2 === key) return gi >= 0; key = k2;
      x.clearRect(0, 0, CAP_W, CAP_H); tex.needsUpdate = true;
      if (gi < 0) return false;
      const size = o.size, lh = Math.round(size * 1.28), maxW = CAP_W * o.maxW;
      x.font = `bold ${size}px "Courier New", monospace`; x.textBaseline = 'middle'; x.textAlign = 'left';
      const words = G[gi].map((i) => ({ i, t: o.upper ? W[i].w.toUpperCase() : W[i].w })), sp = x.measureText(' ').width;
      const lines = []; let line = [], lw = 0;
      for (const w of words) { w.wd = x.measureText(w.t).width; if (line.length && lw + sp + w.wd > maxW) { lines.push({ w: line, wd: lw }); line = []; lw = 0; } line.push(w); lw += (line.length > 1 ? sp : 0) + w.wd; }
      if (line.length) lines.push({ w: line, wd: lw });
      const boxW = Math.max(...lines.map((l) => l.wd)) + 28, boxH = lines.length * lh + 14, cy = o.y * CAP_H, y0 = cy - boxH / 2;
      if (o.bg) { x.fillStyle = o.bg; x.fillRect(Math.round((CAP_W - boxW) / 2), Math.round(y0), Math.round(boxW), Math.round(boxH)); }
      lines.forEach((l, li) => {
        let px = (CAP_W - l.wd) / 2; const py = Math.round(y0 + 7 + lh * (li + 0.5));
        for (const w of l.w) {
          const col = w.i === act ? o.active : o.color;
          if (o.stroke) { x.fillStyle = o.stroke; for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2]]) x.fillText(w.t, Math.round(px) + dx, py + dy); }
          x.fillStyle = col; x.fillText(w.t, Math.round(px), py); px += w.wd + sp;
        }
      });
      return true;
    },
  };
}
