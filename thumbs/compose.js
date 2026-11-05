// Renderizador de miniaturas em canvas 2D. UMA fonte de verdade: o app (prévia ao vivo) e studio/scripts/thumb_studio.mjs
// (arquivo final) rodam este mesmo código. Cópia sincronizada em studio/thumbs/compose.js pelo app ao iniciar.
//
// Especificação (thumbnail.json):
//  { version:1,
//    background:{ type:"frame"|"image"|"color"|"gradient", at:<s>, src:<caminho>, color, gradient:[c1,c2], zoom, pan:[x,y], blur, brightness, contrast, saturate, dim, vignette },
//    layers:[ { id, type:"text"|"badge"|"shape"|"image", x,y (centro, 0-1), w (0-1), rotation(°), opacity, z, hidden, ... } ],
//    variants:{ portrait:{ background:{…}, overrides:{ <id>:{ x,y,w,size,rotation,hidden,… } } }, landscape:{ … } } }
// Tamanhos: texto/selo em fração do MENOR lado do canvas (size); x,y,w em fração da largura/altura.
(function (root) {
  const SIZES = { portrait: [1080, 1920], landscape: [1280, 720] };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  function hexRgb(h) { h = String(h || "#000").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); const n = parseInt(h.slice(0, 6), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

  /** Aplica os overrides da orientação: devolve { background, layers } prontos para desenhar. */
  function resolve(spec, orient) {
    const v = (spec.variants && spec.variants[orient]) || {}, ov = v.overrides || {};
    const layers = (spec.layers || []).map((L) => ({ ...L, ...(ov[L.id] || {}) })).filter((L) => !L.hidden).sort((a, b) => (a.z || 0) - (b.z || 0));
    return { background: { ...(spec.background || {}), ...(v.background || {}) }, layers };
  }

  const rich = (line) => { const out = []; line.split(/(\*[^*]+\*)/).forEach((p) => { if (!p) return; if (/^\*[^*]+\*$/.test(p)) out.push({ t: p.slice(1, -1), a: true }); else out.push({ t: p, a: false }); }); return out; };
  const fontStr = (L, px) => `${L.weight || 800} ${Math.round(px)}px "${L.font || "Inter"}", sans-serif`;

  function wrap(ctx, text, maxW, L, px) {
    ctx.font = fontStr(L, px);
    const out = [];
    for (const para of String(text || "").replace(/\|/g, "\n").split("\n")) {
      const words = para.split(/\s+/).filter(Boolean); let cur = "";
      const width = (s) => ctx.measureText(s.replace(/\*/g, "")).width;
      for (const w of words) { const t = cur ? cur + " " + w : w; if (width(t) > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
      out.push(cur);
    }
    return out;
  }

  function drawBackground(ctx, cw, ch, bg, img) {
    ctx.save();
    ctx.fillStyle = "#101418"; ctx.fillRect(0, 0, cw, ch);
    if ((bg.type === "frame" || bg.type === "image") && img) {
      const s = Math.max(cw / img.width, ch / img.height) * (bg.zoom || 1), w = img.width * s, h = img.height * s;
      const px = (bg.pan?.[0] || 0) * cw * 0.5, py = (bg.pan?.[1] || 0) * ch * 0.5;
      const f = []; if (bg.blur) f.push(`blur(${bg.blur}px)`); if (bg.brightness != null && bg.brightness !== 1) f.push(`brightness(${bg.brightness})`); if (bg.contrast != null && bg.contrast !== 1) f.push(`contrast(${bg.contrast})`); if (bg.saturate != null && bg.saturate !== 1) f.push(`saturate(${bg.saturate})`);
      ctx.filter = f.join(" ") || "none";
      ctx.drawImage(img, (cw - w) / 2 + px, (ch - h) / 2 + py, w, h);
      ctx.filter = "none";
    } else if (bg.type === "gradient") {
      const g = ctx.createLinearGradient(0, 0, cw * (bg.angle === 90 ? 1 : 0.3), ch); const c = bg.gradient || ["#1d2b64", "#f8cdda"]; g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    } else if (bg.type === "color") { ctx.fillStyle = bg.color || "#111"; ctx.fillRect(0, 0, cw, ch); }
    if (bg.dim) { ctx.fillStyle = `rgba(0,0,0,${clamp(bg.dim, 0, 1)})`; ctx.fillRect(0, 0, cw, ch); }
    if (bg.vignette) { const g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.75); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${clamp(bg.vignette, 0, 1)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); }
    ctx.restore();
  }

  function textLayer(ctx, L, cw, ch, measureOnly) {
    const m = Math.min(cw, ch), px = (L.size || 0.1) * m, maxW = (L.w || 0.9) * cw;
    const text = L.upper ? String(L.text || "").toUpperCase() : String(L.text || "");
    const lines = wrap(ctx, text, maxW, L, px), lh = px * (L.lineHeight || 1.05);
    const bw = Math.max(...lines.map((l) => ctx.measureText(l.replace(/\*/g, "")).width), 1), bh = lines.length * lh;
    const cx = (L.x ?? 0.5) * cw, cy = (L.y ?? 0.5) * ch;
    const box = { id: L.id, x: cx, y: cy, w: bw + px * 0.4, h: bh + px * 0.2, rot: L.rotation || 0 };
    if (measureOnly) return box;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(((L.rotation || 0) * Math.PI) / 180); ctx.globalAlpha = L.opacity ?? 1;
    ctx.textBaseline = "middle"; ctx.font = fontStr(L, px); ctx.lineJoin = "round"; ctx.miterLimit = 2;
    if (L.plate?.color) { const pad = (L.plate.pad ?? 0.25) * px; ctx.fillStyle = L.plate.color; ctx.beginPath(); ctx.roundRect(-bw / 2 - pad, -bh / 2 - pad * 0.6, bw + pad * 2, bh + pad * 1.2, (L.plate.radius ?? 0.2) * px); ctx.fill(); }
    lines.forEach((line, i) => {
      const y = -bh / 2 + lh * (i + 0.5), segs = rich(line);
      const total = segs.reduce((n, s) => n + ctx.measureText(s.t).width, 0);
      let x = L.align === "left" ? -bw / 2 : L.align === "right" ? bw / 2 - total : -total / 2;
      for (const s of segs) {
        const w = ctx.measureText(s.t).width;
        if (L.shadow) { ctx.shadowColor = L.shadow.color || "rgba(0,0,0,.6)"; ctx.shadowBlur = (L.shadow.blur ?? 0.1) * px; ctx.shadowOffsetX = (L.shadow.x ?? 0.04) * px; ctx.shadowOffsetY = (L.shadow.y ?? 0.06) * px; }
        if (L.stroke?.width) { ctx.lineWidth = L.stroke.width * px; ctx.strokeStyle = L.stroke.color || "#000"; ctx.textAlign = "left"; ctx.strokeText(s.t, x, y); }
        ctx.shadowColor = "transparent"; ctx.fillStyle = s.a ? (L.accent || "#ffd400") : (L.fill || "#fff"); ctx.textAlign = "left"; ctx.fillText(s.t, x, y);
        if (L.shadow && !L.stroke?.width) { ctx.shadowColor = L.shadow.color || "rgba(0,0,0,.6)"; ctx.fillText(s.t, x, y); ctx.shadowColor = "transparent"; }
        x += w;
      }
    });
    ctx.restore();
    return box;
  }

  function badgeLayer(ctx, L, cw, ch) {
    const m = Math.min(cw, ch), r = (L.size || 0.16) * m * 0.5, cx = (L.x ?? 0.85) * cw, cy = (L.y ?? 0.15) * ch;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(((L.rotation || 0) * Math.PI) / 180); ctx.globalAlpha = L.opacity ?? 1;
    ctx.beginPath();
    if (L.shape === "star") { for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, rr = i % 2 ? r * 0.78 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
    else if (L.shape === "pill") ctx.roundRect(-r * 1.5, -r * 0.7, r * 3, r * 1.4, r * 0.7);
    else ctx.arc(0, 0, r, 0, Math.PI * 2);
    if (L.shadow !== false) { ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = r * 0.25; ctx.shadowOffsetY = r * 0.1; }
    ctx.fillStyle = L.fill || "#e11d48"; ctx.fill(); ctx.shadowColor = "transparent";
    if (L.stroke?.width) { ctx.lineWidth = L.stroke.width * r; ctx.strokeStyle = L.stroke.color || "#fff"; ctx.stroke(); }
    const lines = String(L.text || "").replace(/\|/g, "\n").split("\n"), px = r * (L.shape === "pill" ? 0.8 : lines.length > 1 ? 0.62 : 0.9);
    ctx.fillStyle = L.color || "#fff"; ctx.font = fontStr({ font: L.font, weight: L.weight || 900 }, px); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    lines.forEach((t, i) => ctx.fillText(t, 0, (i - (lines.length - 1) / 2) * px * 1.05));
    ctx.restore();
    return { id: L.id, x: cx, y: cy, w: r * (L.shape === "pill" ? 3 : 2), h: r * (L.shape === "pill" ? 1.4 : 2), rot: L.rotation || 0 };
  }

  function shapeLayer(ctx, L, cw, ch) {
    const w = (L.w || 0.3) * cw, h = (L.h || 0.1) * ch, cx = (L.x ?? 0.5) * cw, cy = (L.y ?? 0.5) * ch;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(((L.rotation || 0) * Math.PI) / 180); ctx.globalAlpha = L.opacity ?? 1;
    ctx.fillStyle = L.fill || "#ffd400"; ctx.strokeStyle = L.stroke?.color || "#000"; ctx.lineWidth = (L.stroke?.width || 0) * Math.min(cw, ch); ctx.lineJoin = "round";
    ctx.beginPath();
    if (L.shape === "ellipse") ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if (L.shape === "arrow") { const t = h * 0.38, hd = Math.min(w * 0.42, h * 1.2); ctx.moveTo(-w / 2, -t / 2); ctx.lineTo(w / 2 - hd, -t / 2); ctx.lineTo(w / 2 - hd, -h / 2); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2 - hd, h / 2); ctx.lineTo(w / 2 - hd, t / 2); ctx.lineTo(-w / 2, t / 2); ctx.closePath(); }
    else if (L.shape === "burst") { for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, k = i % 2 ? 0.72 : 1; ctx.lineTo(Math.cos(a) * (w / 2) * k, Math.sin(a) * (h / 2) * k); } ctx.closePath(); }
    else ctx.roundRect(-w / 2, -h / 2, w, h, (L.radius || 0) * Math.min(w, h));
    ctx.fill(); if (L.stroke?.width) ctx.stroke();
    ctx.restore();
    return { id: L.id, x: cx, y: cy, w, h, rot: L.rotation || 0 };
  }

  function imageLayer(ctx, L, cw, ch, img) {
    const cx = (L.x ?? 0.5) * cw, cy = (L.y ?? 0.5) * ch;
    if (!img) return { id: L.id, x: cx, y: cy, w: 100, h: 100, rot: 0, missing: true };
    const w = (L.w || 0.4) * cw, h = w * img.height / img.width;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(((L.rotation || 0) * Math.PI) / 180); ctx.globalAlpha = L.opacity ?? 1;
    if (L.shadow) { ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = w * 0.04; ctx.shadowOffsetY = w * 0.02; }
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, (L.radius || 0) * Math.min(w, h)); ctx.save(); ctx.clip(); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
    if (L.border?.width) { ctx.lineWidth = L.border.width * w; ctx.strokeStyle = L.border.color || "#fff"; ctx.stroke(); }
    ctx.restore();
    return { id: L.id, x: cx, y: cy, w, h, rot: L.rotation || 0 };
  }

  function regionLum(tmp, canvas, box) {
    const t = tmp.getContext("2d"); t.clearRect(0, 0, 8, 8);
    t.drawImage(canvas, clamp(box.x - box.w / 2, 0, canvas.width - 1), clamp(box.y - box.h / 2, 0, canvas.height - 1), Math.max(1, Math.min(box.w, canvas.width)), Math.max(1, Math.min(box.h, canvas.height)), 0, 0, 8, 8);
    const d = t.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4; return lum(r / n, g / n, b / n);
  }

  /** Desenha tudo. res = { bg: <img|null>, images: { <src>: <img> } }. Devolve { boxes, warnings }. */
  function render(canvas, spec, orient, res = {}) {
    const [cw, ch] = SIZES[orient]; canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext("2d"), r = resolve(spec, orient);
    drawBackground(ctx, cw, ch, r.background, res.bg);
    const boxes = [], warnings = [];
    const tmp = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(8, 8) : Object.assign(document.createElement("canvas"), { width: 8, height: 8 });
    for (const L of r.layers) {
      let box;
      if (L.type === "text") {
        const pre = textLayer(ctx, L, cw, ch, true);
        if (!L.stroke?.width && !L.shadow && !L.plate?.color) { const cr = (Math.max(lum(...hexRgb(L.fill || "#fff")), regionLum(tmp, canvas, pre)) + 0.05) / (Math.min(lum(...hexRgb(L.fill || "#fff")), regionLum(tmp, canvas, pre)) + 0.05); if (cr < 3) warnings.push(`Texto "${String(L.text || "").slice(0, 24)}": pouco contraste com o fundo (${cr.toFixed(1)}:1). Use contorno, sombra, placa ou escureça o fundo.`); }
        box = textLayer(ctx, L, cw, ch, false);
      } else if (L.type === "badge") box = badgeLayer(ctx, L, cw, ch);
      else if (L.type === "shape") box = shapeLayer(ctx, L, cw, ch);
      else if (L.type === "image") box = imageLayer(ctx, L, cw, ch, res.images && res.images[L.src]);
      if (box) { box.type = L.type; boxes.push(box); if (box.missing) warnings.push(`Imagem "${L.src}" não encontrada.`); }
    }
    return { boxes, warnings };
  }

  let seq = 0;
  const uid = () => "l" + Date.now().toString(36) + (seq++).toString(36);
  /** Camada nova com padrões sensatos. */
  function newLayer(type) {
    const base = { id: uid(), type, x: 0.5, y: 0.5, rotation: 0, opacity: 1, z: 10 };
    if (type === "text") return { ...base, text: "SEU *GANCHO* AQUI", y: 0.78, w: 0.92, size: 0.11, font: "Archivo Black", weight: 400, fill: "#ffffff", accent: "#ffd400", stroke: { color: "#000000", width: 0.14 }, shadow: { color: "rgba(0,0,0,.55)" }, align: "center", upper: true };
    if (type === "badge") return { ...base, text: "NOVO", x: 0.84, y: 0.14, size: 0.2, fill: "#e11d48", color: "#ffffff", shape: "circle", stroke: { color: "#ffffff", width: 0.06 }, rotation: 8, font: "Inter", weight: 900 };
    if (type === "shape") return { ...base, shape: "arrow", w: 0.3, h: 0.1, fill: "#ffd400", stroke: { color: "#000000", width: 0.006 }, rotation: -20 };
    return { ...base, src: "", w: 0.4, radius: 0.06, border: { color: "#ffffff", width: 0.02 }, shadow: true };
  }
  const defaultSpec = (title) => ({
    version: 1,
    background: { type: "frame", at: 1, zoom: 1.05, pan: [0, 0], blur: 0, brightness: 0.95, contrast: 1.08, saturate: 1.15, dim: 0.12, vignette: 0.35 },
    layers: [{ ...newLayer("text"), id: "titulo", text: String(title || "SEU *GANCHO* AQUI") }],
    variants: { portrait: { overrides: {} }, landscape: { overrides: { titulo: { x: 0.5, y: 0.8, size: 0.14, w: 0.9 } } } },
  });

  const api = { SIZES, resolve, render, newLayer, defaultSpec, hexRgb, lum };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ThumbCompose = api;
})(typeof window !== "undefined" ? window : globalThis);
