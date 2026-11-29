// EFEITOS de tela do motor stick-curiosidades (1080x1920):
//  SCREEN.dof(ctx,W,H,color,depth,blur,st)  profundidade de campo (mistura nítido/borrado pelo mapa de profundidade; multidão ao fundo desfocada, boneco nítido)
//  SCREEN.finish(ctx,W,H,st)               grade quente leve (saturação por filtro de canvas feito em main.js), vinheta suave e brilho (bloom barato).
export const SCREEN = {
  dof(ctx, W, H, color, depth, blur, st) {
    const near = st.near ?? 0.3, far = st.far ?? 400, focus = st.focus ?? 5, range = st.range ?? 6, maxk = st.maxBlur ?? 1, step = st.step ?? 1;
    const a = color.getContext('2d').getImageData(0, 0, W, H), b = blur.getContext('2d').getImageData(0, 0, W, H), d = depth.getContext('2d').getImageData(0, 0, W, H), A = a.data, B = b.data, Dd = d.data;
    for (let i = 0; i < W * H; i++) { const z = 1 - Dd[i * 4] / 255, lin = near * far / (far - z * (far - near)), coc = Math.min(maxk, Math.max(0, Math.abs(lin - focus) - range * 0.35) / range * (lin > focus ? 1 : 1.5)), j = i * 4; A[j] += (B[j] - A[j]) * coc; A[j + 1] += (B[j + 1] - A[j + 1]) * coc; A[j + 2] += (B[j + 2] - A[j + 2]) * coc; }
    ctx.putImageData(a, 0, 0);
  },
  finish(ctx, W, H, st) {
    const k = st.bloom ?? 0.1; if (k) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.filter = 'blur(18px) brightness(1.05)'; ctx.drawImage(ctx.canvas, 0, 0); ctx.restore(); ctx.filter = 'none'; }
    const v = st.vignette ?? 0.22, gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.78); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(10,5,20,${v})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  },
};
