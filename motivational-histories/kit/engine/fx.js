// EFEITOS de tela do motor motivational-histories (todos em 1280x720):
//  dof(ctx, colorCv, depthCv, blurCv, st)  profundidade de campo: mistura a imagem nítida e a borrada pelo "círculo de confusão" lido do mapa de profundidade;
//  finish(ctx, st)                          vinheta forte, grão e grade de cor (tint multiplicativo + saturação/contraste).
export const SCREEN = {
  dof(ctx, W, H, color, depth, blur, st) {
    const near = st.near ?? 0.5, far = st.far ?? 80, focus = st.focus ?? 4, range = st.range ?? 2.5, maxk = st.maxBlur ?? 1;
    const a = color.getContext('2d').getImageData(0, 0, W, H), b = blur.getContext('2d').getImageData(0, 0, W, H), d = depth.getContext('2d').getImageData(0, 0, W, H);
    for (let i = 0; i < W * H; i++) {
      const z = 1 - d.data[i * 4] / 255, lin = near * far / (far - z * (far - near)), coc = Math.min(maxk, Math.abs(lin - focus) / range * (lin > focus ? 1 : 1.3)), j = i * 4;
      a.data[j] += (b.data[j] - a.data[j]) * coc; a.data[j + 1] += (b.data[j + 1] - a.data[j + 1]) * coc; a.data[j + 2] += (b.data[j + 2] - a.data[j + 2]) * coc;
    }
    ctx.putImageData(a, 0, 0);
  },
  finish(ctx, W, H, st, f) {
    const g = st.grade || {}; if (g.tint) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g.tint; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    if (g.lift) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g.lift; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    const v = st.vignette ?? 0.55, gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.95); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, `rgba(0,0,0,${v * 0.35})`); gr.addColorStop(1, `rgba(0,0,0,${v})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const n = st.grain ?? 0.04; if (n) { ctx.save(); ctx.globalAlpha = n; for (let i = 0; i < 700; i++) { const x = Math.random() * W, y = Math.random() * H, l = Math.random() * 255 | 0; ctx.fillStyle = `rgb(${l},${l},${l})`; ctx.fillRect(x, y, 2, 2); } ctx.restore(); }
  },
};
