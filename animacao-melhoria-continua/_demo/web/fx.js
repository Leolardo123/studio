// PÓS-PROCESSO e TRANSIÇÕES do motor animacao-melhoria-continua (1080x1920). Tempos em anim.js.
import { M, clamp, ease } from './anim.js';
export const SCREEN = {
  grade(ctx, W, H, st, tint) { if (st.bloom) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = st.bloom; ctx.filter = 'blur(16px)'; ctx.drawImage(ctx.canvas, 0, 0); ctx.restore(); ctx.filter = 'none'; }
    if (tint) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, tint); g.addColorStop(0.6, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }   // r6: tinta vermelha de calor vinda do topo
    const v = st.vignette ?? 0.12, gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.82); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${v})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); },
  // l2: dissolve — mistura o plano anterior por cima, alfa 1 → 0 em FADE_FRAMES
  fade(ctx, prev, df) { if (df < 0 || df >= M.FADE_FRAMES) return; ctx.save(); ctx.globalAlpha = 1 - ease.sine(df / M.FADE_FRAMES); ctx.drawImage(prev, 0, 0); ctx.restore(); },
  // p4: dissolve borrado de 6 q
  blurDissolve(ctx, prev, df) { if (df < 0 || df >= M.BLUR_DISSOLVE_FRAMES) return; const k = 1 - df / M.BLUR_DISSOLVE_FRAMES; ctx.save(); ctx.filter = `blur(${12 * k}px)`; ctx.globalAlpha = k; ctx.drawImage(prev, 0, 0); ctx.restore(); ctx.filter = 'none'; },
  // r2: voo rápido — borrão de movimento vertical/horizontal enquanto a câmera voa (WHIP_FLY_FRAMES)
  motionBlur(ctx, W, H, k, dir = [0, 1]) { if (k <= 0.02) return; const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(ctx.canvas, 0, 0); ctx.save(); for (let i = 1; i <= 5; i++) { ctx.globalAlpha = 0.18 * k; ctx.drawImage(c, dir[0] * i * 14 * k, dir[1] * i * 14 * k); } ctx.restore(); },
  // r4/Rjx: rebobinar — ícone ◀◀ branco no alto + linhas horizontais brancas por REWIND_FRAMES
  rewind(ctx, W, H, df) { if (df < 0 || df >= M.REWIND_FRAMES) return; ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 14; i++) { const y = ((i * 137 + df * 61) % H); ctx.fillRect(0, y, W, 3 + (i % 3) * 2); } ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 10; const x = W / 2, y = H * 0.12; for (const o of [0, 60]) { ctx.beginPath(); ctx.moveTo(x - o + 30, y - 40); ctx.lineTo(x - o - 30, y); ctx.lineTo(x - o + 30, y + 40); ctx.closePath(); ctx.fill(); } ctx.restore(); },
};
