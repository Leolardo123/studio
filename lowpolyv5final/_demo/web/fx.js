// EFEITOS do motor lowpolyv5final: SCREEN.grade (saturação/contraste, aplicado como filtro do canvas 2D), SCREEN.glow (bloom leve + vinheta leve, em alta resolução).
// O original NÃO tem grão, scanlines, aberração cromática nem dither visível: a imagem é limpa, de bordas lisas; só o texto/HUD é pixelado (desenhado a 360x640 sem suavização em main.js/hud).
export const SCREEN = {
  grade(ctx, st = {}) { ctx.filter = `saturate(${st.sat ?? 1.08}) contrast(${st.contrast ?? 1.03})`; },
  glow(ctx, src, W, H, st = {}) {
    const k = st.bloom ?? 0.06; if (k) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.filter = 'blur(10px)'; ctx.drawImage(src, 0, 0, W, H); ctx.restore(); ctx.filter = 'none'; }
    const v = st.vignette ?? 0.0; if (v) { const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,10,${v})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  },
};
