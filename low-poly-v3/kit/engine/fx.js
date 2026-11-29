// Filtros de tela do motor low-poly-v3: pós em 360×640 (dither Bayer 4×4 + quantização + saturação) e brilho (bloom + vinheta) em 1080×1920.
export const FX = {};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
export const SCREEN = {
  post(ctx, w, h, st = {}) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data, L = (st.levels ?? 24) - 1, dz = st.dither ?? 0.9, sat = st.sat ?? 1.12;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2]; const m = (r + g + b) / 3; r = m + (r - m) * sat; g = m + (g - m) * sat; b = m + (b - m) * sat;
      const o = BAYER[(y & 3) * 4 + (x & 3)] * dz * 255 / L;
      d[i] = Math.round((r + o) / 255 * L) / L * 255; d[i + 1] = Math.round((g + o) / 255 * L) / L * 255; d[i + 2] = Math.round((b + o) / 255 * L) / L * 255;
    }
    ctx.putImageData(img, 0, 0);
  },
  glow(ctx, W, H, st = {}) {
    const b = st.bloom ?? 0.22; if (b > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = b; ctx.filter = 'blur(18px) brightness(1.2)'; ctx.drawImage(ctx.canvas, 0, 0); ctx.restore(); ctx.filter = 'none'; }
    const v = st.vignette ?? 0.25; if (v > 0) { const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${v})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  },
};
