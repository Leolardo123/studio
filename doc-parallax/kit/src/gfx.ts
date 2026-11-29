// Gráficos 2D desenhados em canvas (viram texturas): papel, molduras, tipografia, rasgado. Tudo procedural, sem assets externos.
import * as THREE from "three";

export const FONT = { sans: "DocSans", serif: "DocSerif", type: "DocType" };

/** Gerador pseudoaleatório com semente (o mesmo quadro sempre sai igual). */
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
const mk = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return [c, c.getContext("2d")!] as const; };

/** Fundo: papel cinza com fibras e manchas (opcional: símbolo ladrilhado), escuro ou na cor de destaque. */
export function background(kind: string, pattern: string | undefined, accent: string, W: number, H: number, seed: number) {
  const [c, g] = mk(W, H); const r = rng(seed);
  const base = kind === "dark" ? "#141414" : kind === "accent" ? accent : "#bdbdbd";
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // manchas grandes
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = r() * H, rad = (0.15 + r() * 0.45) * W, dark = r() < 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, dark ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.10)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  // símbolo ladrilhado (como os ícones repetidos da referência), bem discreto
  if (pattern) {
    const s = H / 9; g.font = `800 ${Math.round(s * 0.5)}px ${FONT.sans}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = kind === "paper" ? "rgba(0,0,0,0.09)" : "rgba(0,0,0,0.13)";
    const sx = Math.max(s * 1.35, g.measureText(pattern).width + s * 0.7);
    for (let y = -1; y < 11; y++) for (let x = -1; x < Math.ceil(W / sx) + 1; x++) {
      g.save(); g.translate(x * sx + (y % 2) * sx / 2, y * s); g.fillText(pattern, 0, 0); g.restore();
    }
  }
  // fibras e pontos
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * (kind === "dark" ? 14 : 22); d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  g.strokeStyle = kind === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.05)"; g.lineWidth = 1;
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, a = r() * Math.PI, l = 6 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // vinheta suave
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.45)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}

const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
/** Forma "TV" arredondada (cantos com bojo), como as molduras de vídeo da referência. */
const tvPath = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const k = 0.06; g.beginPath();
  g.moveTo(x + w * 0.12, y); g.quadraticCurveTo(x + w / 2, y - h * k, x + w * 0.88, y);
  g.quadraticCurveTo(x + w, y, x + w, y + h * 0.18); g.quadraticCurveTo(x + w + w * k * 0.6, y + h / 2, x + w, y + h * 0.82);
  g.quadraticCurveTo(x + w, y + h, x + w * 0.88, y + h); g.quadraticCurveTo(x + w / 2, y + h + h * k, x + w * 0.12, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h * 0.82); g.quadraticCurveTo(x - w * k * 0.6, y + h / 2, x, y + h * 0.18);
  g.quadraticCurveTo(x, y, x + w * 0.12, y); g.closePath();
};

/** Moldura com janela transparente. Retorna o canvas e o retângulo da janela (normalizado no canvas). Janela = aspecto do quadro. */
export function frameOverlay(kind: string, aspect: number, H: number) {
  const pad = kind === "polaroid" ? 0.07 : kind === "filmstrip" ? 0.13 : kind === "tv" ? 0.075 : 0.025;
  const winH = H, winW = H * aspect;
  const padX = kind === "filmstrip" ? winH * 0.05 : winH * pad, padTop = winH * pad, padBot = kind === "polaroid" ? winH * 0.22 : winH * pad;
  const W = winW + padX * 2, HH = winH + padTop + padBot;
  const [c, g] = mk(W, HH);
  g.save();
  if (kind === "tv") { tvPath(g, 0, 0, W, HH); g.fillStyle = "#111"; g.fill(); }
  else if (kind === "filmstrip") {
    rrect(g, 0, 0, W, HH, HH * 0.05); g.fillStyle = "#0e0e0e"; g.fill();
    g.fillStyle = "#d8d8d8"; const hw = winH * 0.055, hh = winH * 0.045, n = Math.floor(W / (hw * 1.9));
    for (let i = 0; i < n; i++) { const x = (W - (n - 1) * hw * 1.9) / 2 + i * hw * 1.9 - hw / 2; rrect(g, x, padTop * 0.3, hw, hh, hh * 0.3); g.fill(); rrect(g, x, HH - padTop * 0.3 - hh, hw, hh, hh * 0.3); g.fill(); }
  } else if (kind === "polaroid") { g.fillStyle = "#efece4"; g.fillRect(0, 0, W, HH); }
  else { g.fillStyle = "#f2f2ee"; g.fillRect(0, 0, W, HH); }
  g.restore();
  // abre a janela
  g.globalCompositeOperation = "destination-out";
  if (kind === "tv") { tvPath(g, padX, padTop, winW, winH); g.fill(); }
  else if (kind === "filmstrip") { rrect(g, padX, padTop, winW, winH, winH * 0.06); g.fill(); }
  else g.fillRect(padX, padTop, winW, winH);
  g.globalCompositeOperation = "source-over";
  return { canvas: c, win: [padX / W, padTop / HH, winW / W, winH / HH] as [number, number, number, number], aspect: W / HH };
}

/** Papel rasgado (forma irregular) atrás de uma palavra. */
const tornPath = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number) => {
  const pts: [number, number][] = []; const n = 46;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, j = 1 + (r() - 0.5) * 0.16 + (i % 2 ? 0.05 : -0.05);
    const ex = Math.cos(a), ey = Math.sin(a), sx = Math.sign(ex) * Math.pow(Math.abs(ex), 0.35), sy = Math.sign(ey) * Math.pow(Math.abs(ey), 0.35);
    pts.push([x + w / 2 + sx * w / 2 * j, y + h / 2 + sy * h / 2 * j]);
  }
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath();
};

const fit = (g: CanvasRenderingContext2D, text: string, font: (s: number) => string, size: number, maxW: number) => {
  let s = size; g.font = font(s); while (g.measureText(text).width > maxW && s > 8) { s *= 0.94; g.font = font(s); } return s;
};

/** Textura de um item de texto. `H` = altura do quadro em px (tamanhos relativos a ela). Retorna canvas + aspecto. */
export function textCanvas(it: { kind: string; text: string; sub?: string; color?: string }, accent: string, H: number, aspect: number) {
  const W = H * aspect, r = rng(hashStr(it.text + it.kind));
  const col = it.color === "accent" ? accent : it.color === "dark" ? "#111" : it.color === "white" ? "#f5f5f5" : null;
  const sans = (w: number) => (s: number) => `${w} ${Math.round(s)}px ${FONT.sans}`;
  if (it.kind === "keyword") {
    const [c, g] = mk(W * 0.8, H * 0.42); const s = fit(g, it.text.toUpperCase(), sans(900), H * 0.2, c.width * 0.78);
    g.font = sans(900)(s); const tw = g.measureText(it.text.toUpperCase()).width;
    const bw = tw + s * 1.2, bh = s * 1.55, bx = (c.width - bw) / 2, by = (c.height - bh) / 2;
    g.save(); g.shadowColor = "rgba(0,0,0,0.5)"; g.shadowBlur = s * 0.25; g.shadowOffsetY = s * 0.06;
    tornPath(g, bx, by, bw, bh, r); g.fillStyle = col === accent ? "#111" : "#0d0d0d"; g.fill(); g.restore();
    g.fillStyle = col || accent; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(it.text.toUpperCase(), c.width / 2, c.height / 2 + s * 0.04);
    return c;
  }
  if (it.kind === "date" || it.kind === "number") {
    const [c, g] = mk(W * 0.7, H * 0.42); g.textAlign = "center"; g.textBaseline = "alphabetic";
    const s = fit(g, it.text, sans(900), H * 0.19, c.width * 0.9);
    g.save(); g.shadowColor = "rgba(0,0,0,0.45)"; g.shadowBlur = s * 0.12; g.shadowOffsetY = s * 0.04;
    g.fillStyle = col || accent; g.font = sans(900)(s); g.fillText(it.text, c.width / 2, c.height * 0.5 + s * 0.38);
    if (it.sub) { const ss = fit(g, it.sub, sans(700), H * 0.055, c.width * 0.8); g.font = sans(700)(ss); g.fillStyle = col === "#111" ? "#111" : "#f2f2f2"; g.fillText(it.sub, c.width / 2, c.height * 0.5 - s * 0.7); }
    g.restore(); return c;
  }
  if (it.kind === "label" || it.kind === "name") {
    const [c, g] = mk(W * 0.6, H * 0.14); const s = fit(g, it.text, sans(800), H * 0.045, c.width * 0.86);
    g.font = sans(800)(s); const tw = g.measureText(it.text).width, bw = tw + s * 1.2, bh = s * 1.7, bx = (c.width - bw) / 2, by = (c.height - bh) / 2;
    g.fillStyle = it.kind === "name" ? accent : "#111"; g.fillRect(bx, by, bw, bh);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(it.text, c.width / 2, c.height / 2 + s * 0.05);
    if (it.sub) { const ss = s * 0.62; g.font = sans(600)(ss); const sw = g.measureText(it.sub).width + ss * 1.2; g.fillStyle = "#f2f2f2"; g.fillRect((c.width - sw) / 2, by + bh, sw, ss * 1.6); g.fillStyle = "#111"; g.fillText(it.sub, c.width / 2, by + bh + ss * 0.85); }
    return c;
  }
  if (it.kind === "quote") {
    const [c, g] = mk(W * 0.78, H * 0.5); g.textAlign = "center"; g.textBaseline = "middle";
    const words = `“${it.text}”`.split(/\s+/), lines: string[] = []; let s = H * 0.062; g.font = `italic 600 ${s}px ${FONT.serif}`;
    let cur = ""; for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > c.width * 0.9 && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
    if (lines.length > 4) { s *= 4 / lines.length; g.font = `italic 600 ${s}px ${FONT.serif}`; }
    g.fillStyle = col || "#f4f1ea"; g.shadowColor = "rgba(0,0,0,0.8)"; g.shadowBlur = s * 0.4;
    lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * s * 1.3 - (it.sub ? s * 0.5 : 0)));
    if (it.sub) { g.font = `700 ${s * 0.5}px ${FONT.sans}`; g.fillStyle = accent; g.fillText("— " + it.sub.toUpperCase(), c.width / 2, c.height / 2 + ((lines.length - 1) / 2) * s * 1.3 + s * 0.9); }
    return c;
  }
  if (it.kind === "chapter") {
    const [c, g] = mk(W * 0.9, H * 0.5); g.textAlign = "center"; g.textBaseline = "middle";
    const s = fit(g, it.text.toUpperCase(), sans(900), H * 0.15, c.width * 0.9);
    g.font = sans(900)(s); g.shadowColor = accent; g.shadowBlur = s * 0.5; g.fillStyle = "#f5f5f5";
    const lines = it.text.toUpperCase().split(/\n|\\n/);
    lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height * 0.58 + (i - (lines.length - 1) / 2) * s * 0.95));
    if (it.sub) { g.shadowBlur = 0; g.font = sans(800)(s * 0.3); g.fillStyle = "#e9e9e9"; g.fillText(it.sub.toUpperCase(), c.width / 2, c.height * 0.58 - (lines.length / 2) * s * 0.95 - s * 0.15); }
    return c;
  }
  if (it.kind === "stamp") {
    const [c, g] = mk(H * 0.6, H * 0.3); const s = fit(g, it.text.toUpperCase(), sans(900), H * 0.09, c.width * 0.8);
    g.translate(c.width / 2, c.height / 2); g.rotate(-0.12); g.strokeStyle = col || accent; g.lineWidth = s * 0.12; g.fillStyle = col || accent;
    g.font = sans(900)(s); const tw = g.measureText(it.text.toUpperCase()).width; rrect(g, -tw / 2 - s * 0.35, -s * 0.75, tw + s * 0.7, s * 1.5, s * 0.15); g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(it.text.toUpperCase(), 0, s * 0.05);
    // desgaste do carimbo
    g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; g.fillRect((r() - 0.5) * c.width, (r() - 0.5) * c.height, 1 + r() * 4, 1 + r() * 3); }
    return c;
  }
  // caption: texto simples com sombra
  const [c, g] = mk(W * 0.86, H * 0.16); const s = fit(g, it.text, sans(700), H * 0.05, c.width * 0.95);
  g.font = sans(700)(s); g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(0,0,0,0.85)"; g.shadowBlur = s * 0.35;
  g.fillStyle = col || "#f5f5f5"; g.fillText(it.text, c.width / 2, c.height / 2); return c;
}

/** Marcação vermelha (marca-texto / círculo / sublinhado) sobre documento. */
export function markCanvas(kind: string, accent: string, w: number, h: number) {
  const [c, g] = mk(w, h); const r = rng(Math.round(w * 7 + h));
  if (kind === "circle") { g.strokeStyle = accent; g.lineWidth = Math.min(w, h) * 0.06; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.46, h * 0.42, -0.05, 0.2, Math.PI * 2 + 0.5); g.stroke(); }
  else if (kind === "underline") { g.fillStyle = accent; g.beginPath(); g.moveTo(0, h * 0.8); for (let x = 0; x <= w; x += w / 20) g.lineTo(x, h * (0.82 + (r() - 0.5) * 0.06)); g.lineTo(w, h); g.lineTo(0, h); g.fill(); }
  else { g.fillStyle = accent; g.globalAlpha = 0.45; g.fillRect(0, h * 0.08, w, h * 0.84); }
  return c;
}
