// HUD do motor stick-slacker: legenda (trechos de 1–3 palavras, troca seca, altura por plano), caixas azul-marinho com borda dourada, rótulos com linha-guia,
// título fixo com subtítulo escalonado, contadores ①②?, números que contam com easing, cartão de texto escuro com push lento. Tempos de anim.js.
import { M, ease, clamp, popScale } from './anim.js';
const FONT = '"Arial Black", "Arial Bold", Arial, "DejaVu Sans", sans-serif';
export function chunks(words) { const out = []; let c = []; words.forEach((w, i) => { c.push(w); const nx = words[i + 1]; if (/[.,;:!?]$/.test(w.w) || c.length >= 3 || (nx && nx.s - w.e > 0.3)) { out.push(c); c = []; } }); if (c.length) out.push(c); return out.map((c) => ({ s: c[0].s, e: c[c.length - 1].e, t: c.map((x) => x.w).join(' ') })); }
function stroked(ctx, text, x, y, size, fill, stroke, lw, align = 'center') { ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); }
export function caption(ctx, W, H, CH, f, fps, y, st = {}) {
  const t = f / fps, c = CH.find((x, i) => t >= x.s - 0.03 && t < Math.min(x.e + 0.3, CH[i + 1] ? CH[i + 1].s - 0.03 : x.e + 0.3)); if (!c) return; // some no silêncio (k4)
  stroked(ctx, c.t, W / 2, H * y, st.size || 64, '#ffffff', '#000000', (st.size || 64) * 0.22);
}
function pop(ctx, x, y, s, a, draw) { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s); draw(); ctx.restore(); }
const fadeOut = (o, f) => clamp((o.b - f) / M.EXIT_FADE_FRAMES);
export function box(ctx, W, H, o, f, at) {
  const df = f - o.a, s = popScale(df, M.POP_BOX_FROM), a = o.cut ? 1 : fadeOut(o, f); const [x, y] = at || [(o.x ?? 0.5) * W, (o.y ?? 0.1) * H];
  pop(ctx, x, y, s * (o.k ?? 1.45), a, () => { const L = o.lines.map((l) => ({ ...l, s: l.s || 40 })); ctx.font = `bold 44px ${FONT}`; const w = Math.max(...L.map((l) => { ctx.font = `bold ${l.s}px ${FONT}`; return ctx.measureText(l.t).width; })) + 60, h = L.reduce((q, l) => q + l.s * 1.15, 0) + 28;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 18); ctx.fillStyle = 'rgba(26,30,58,0.97)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#d8a840'; ctx.stroke();
    if (o.tail) { ctx.beginPath(); ctx.moveTo(-16, h / 2); ctx.lineTo(0, h / 2 + 22); ctx.lineTo(16, h / 2); ctx.closePath(); ctx.fillStyle = 'rgba(26,30,58,0.97)'; ctx.fill(); }
    let yy = -h / 2 + 14; L.forEach((l) => { ctx.font = `bold ${l.s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = l.c || '#fff'; ctx.fillText(l.t, 0, yy); yy += l.s * 1.15; }); });
}
export function label(ctx, W, H, o, f, at, target) {
  const df = f - o.a, s = popScale(df, M.POP_LABEL_FROM); const [x, y] = at || [(o.x ?? 0.5) * W, (o.y ?? 0.5) * H];
  if (target) { ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y + 40); ctx.quadraticCurveTo(x, target[1], target[0], target[1]); ctx.stroke(); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
  pop(ctx, x, y, s, 1, () => (o.lines || [o.text]).forEach((t, i, arr) => stroked(ctx, t, 0, (i - (arr.length - 1) / 2) * 66, o.size || 64, o.color || '#fff', '#000', 14)));
}
export function title(ctx, W, H, o, f) { const s = popScale(f - o.a, o.pop ? M.POP_LABEL_FROM : 1); pop(ctx, W / 2, H * (o.y ?? 0.07), s, 1, () => { stroked(ctx, o.text, 0, 0, o.size || 100, '#ffffff', '#141a48', 20); }); if (o.sub && f - o.a >= M.STAGGER_SUB_FRAMES) stroked(ctx, o.sub, W / 2, H * (o.y ?? 0.07) + (o.size || 100) * 0.72, o.subSize || 40, '#ffffff', '#141a48', 10); }
export function counters(ctx, W, H, o, f) { const n = o.n || 3; for (let i = 0; i < n; i++) { const x = W / 2 + (i - (n - 1) / 2) * 128, y = H * (o.y ?? 0.065), act = (o.steps || []).filter((t) => f >= t).length, on = i < act, df = on ? f - o.steps[i] : -1; ctx.save();
    if (on && df < M.COUNTER_ACTIVE_GLOW_FRAMES) { ctx.shadowColor = 'rgba(255,220,120,0.95)'; ctx.shadowBlur = 40; }
    ctx.beginPath(); ctx.arc(x, y, 50, 0, 7); ctx.fillStyle = on ? '#ffd23c' : '#24284a'; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = 5; ctx.strokeStyle = '#e8c070'; ctx.stroke(); ctx.fillStyle = on ? '#1a1a2a' : '#c8cce0'; ctx.font = `bold 56px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i === n - 1 && o.last && !on ? o.last : String(i + 1), x, y + 2); ctx.restore(); } }
export function number(ctx, W, H, o, f) {
  const dur = o.frames || (o.curve === 'out' ? M.COUNT_UP_FRAMES_OUT : M.COUNT_UP_FRAMES_INOUT), e = (o.curve === 'out' ? ease.outQuad : o.curve === 'in' ? ease.in : ease.inOut)(clamp((f - o.a) / dur)), v = o.from + (o.to - o.from) * e;
  const done = f - o.a - dur, s = done >= 0 && done < 8 ? 1 + (M.COUNT_END_POP - 1) * (1 - done / 8) : 1, x = (o.x ?? 0.5) * W, y = (o.y ?? 0.12) * H;
  pop(ctx, x, y, s, 1, () => { stroked(ctx, Math.round(v).toLocaleString('en-US'), 0, 0, o.size || 150, '#ffffff', '#141a48', 22); if (o.label) stroked(ctx, o.label, 0, (o.size || 150) * 0.68, o.labelSize || 52, o.labelColor || '#ffd23c', '#141a48', 12); });
}
export function card(ctx, W, H, o, f, fps) { ctx.fillStyle = o.bg || '#0c0a1e'; ctx.fillRect(0, 0, W, H); const s = 1 + M.CARD_PUSH_PER_S * (f - o.a) / fps; pop(ctx, W / 2, H * (o.y ?? 0.5), s, 1, () => { let y = -(o.lines.length - 1) * 62; o.lines.forEach((l) => { const sz = (l.s || 64) * 1.3; stroked(ctx, l.t, 0, y, sz, '#ffffff', '#000000', 4); if (l.rule) { ctx.fillStyle = '#fff'; ctx.fillRect(-160, y + sz * 0.62, 320, 4); } y += sz * 1.3; }); }); }
