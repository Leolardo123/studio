// PÓS-PROCESSO e VFX 2D do motor stick-slacker (1080x1920). Constantes de tempo em anim.js (medidas).
import { M, clamp } from './anim.js';
export const SCREEN = {
  // profundidade de campo leve: fundo (profundidade > foco+range) recebe a versão borrada; feita em 1/2 resolução para custo baixo
  dof(ctx, W, H, color, depth, blurred, st) {
    const w = W >> 1, h = H >> 1, a = color.getImageData(0, 0, w, h), b = blurred.getImageData(0, 0, w, h), d = depth.getImageData(0, 0, w, h), near = st.near, far = st.far;
    for (let i = 0; i < w * h; i++) { const z = 1 - d.data[i * 4] / 255, lin = near * far / (far - z * (far - near)), k = clamp((Math.abs(lin - st.focus) - st.range) / st.range) * st.max; const j = i * 4; a.data[j] += (b.data[j] - a.data[j]) * k; a.data[j + 1] += (b.data[j + 1] - a.data[j + 1]) * k; a.data[j + 2] += (b.data[j + 2] - a.data[j + 2]) * k; }
    color.putImageData(a, 0, 0); ctx.drawImage(color.canvas, 0, 0, w, h, 0, 0, W, H);
  },
  bloom(ctx, W, H, k) { if (!k) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.filter = 'blur(22px) brightness(0.9)'; ctx.drawImage(ctx.canvas, 0, 0); ctx.restore(); ctx.filter = 'none'; },
  vignette(ctx, W, H, v) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, H * 0.8); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(8,4,20,${v})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); },
  // g4: 1º quadro depois do corte com borrão direcional (whip-in)
  whip(ctx, W, H, dx = 60) { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(ctx.canvas, 0, 0); ctx.save(); for (let i = 1; i <= 6; i++) { ctx.globalAlpha = 0.22; ctx.drawImage(c, (i - 3) * dx / 3, 0); } ctx.restore(); },
  // u2: quadro branco no corte (FLASH_FRAMES), alfa 1 → 0
  flash(ctx, W, H, df) { if (df < 0 || df >= M.FLASH_FRAMES) return; ctx.fillStyle = `rgba(255,252,240,${1 - df / M.FLASH_FRAMES * 0.6})`; ctx.fillRect(0, 0, W, H); },
  // k5: estrela branca + 14 faíscas laranja que se afastam e somem em SPARK_FRAMES
  sparks(ctx, x, y, df, size = 1.6) { if (df < 0 || df >= M.SPARK_FRAMES) return; const k = df / M.SPARK_FRAMES, a = 1 - k; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const r = (90 + 60 * (1 - k)) * size; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,230,${a})`); g.addColorStop(0.3, `rgba(255,220,120,${a * 0.7})`); g.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(255,${190 + 40 * a | 0},90,${a})`; ctx.lineCap = 'round'; for (let i = 0; i < 14; i++) { const ang = i * 2.39 + 0.3, d0 = (20 + 260 * k) * size * (0.6 + (i % 3) * 0.25), d1 = d0 + 40 * size * a; ctx.lineWidth = 6 * a + 1; ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * d0, y + Math.sin(ang) * d0); ctx.lineTo(x + Math.cos(ang) * d1, y + Math.sin(ang) * d1); ctx.stroke(); } ctx.restore(); },
  // g4: brilho de 4 pontas que gira 45° e some em GLINT_FRAMES
  glint(ctx, x, y, df, s = 1) { if (df < 0 || df >= M.GLINT_FRAMES) return; const k = df / M.GLINT_FRAMES, a = Math.sin(Math.PI * (k + 0.15)), R = 70 * s * a; ctx.save(); ctx.translate(x, y); ctx.rotate(k * Math.PI / 4); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${a})`; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.12, R * 0.12); ctx.lineTo(0, R); ctx.lineTo(-R * 0.12, R * 0.12); ctx.fill(); } ctx.restore(); },
};
