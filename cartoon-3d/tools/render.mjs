// Render do motor cartoon-3d (Linux, Chromium do Remotion, GL de out/gl.json ou REMOTION_GL).
// Uso (cwd = studio/):
//   node cartoon-3d/tools/render.mjs <slug> stills <outPrefix> <f,f,...> [scale=0.5]   quadros soltos (jpg) para conferir o visual
//   node cartoon-3d/tools/render.mjs <slug> video <out.mp4> [scale=1.3333] [from-to]    vídeo (H.264, faixa de áudio muda: faça o mux depois)
// Cada projeto tem a própria entrada (cartoon-3d/projects/<slug>/index.tsx) e o public/ do motor (cartoon-3d/public, só os modelos Kenney),
// então o bundle é pequeno. Os bundles ficam em cartoon-3d/.tmp e são apagados no início de cada execução.
import fs from "node:fs";
import path from "node:path";
const ROOT = process.cwd(), E = path.join(ROOT, "cartoon-3d"), TMP = path.join(E, ".tmp");
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.env.TMPDIR = process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, renderMedia, selectComposition } = await import("@remotion/renderer");

const [slug, mode, out, a4, a5] = process.argv.slice(2);
const entry = path.join(E, "projects", slug || "_", "index.tsx");
if (!slug || !["stills", "video"].includes(mode) || !out || !fs.existsSync(entry)) {
  console.error("uso: node cartoon-3d/tools/render.mjs <slug> stills <outPrefix> <f,f,...> [scale] | video <out.mp4> [scale] [from-to]"); process.exit(1);
}
const gl = process.env.REMOTION_GL || (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();
const chromiumOptions = { gl };
// Remotion exige largura/altura inteiras: 0.6667 → 2/3 (720x1280), 1.3333 → 4/3 (1440x2560)
const snap = (s) => [1, 2, 3, 4, 6, 8, 12].map((d) => Math.round(s * d) / d).find((x) => x > 0 && Number.isInteger(1080 * x) && Number.isInteger(1920 * x) && Math.abs(x - s) < 0.01) ?? s;
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: entry, publicDir: path.join(E, "public") });
const composition = await selectComposition({ serveUrl, id: "BridgeShort", chromiumOptions, timeoutInMilliseconds: 180000 });
console.log(`bundle ${((Date.now() - t0) / 1000).toFixed(1)}s, ${composition.durationInFrames} quadros, gl=${gl}`);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
if (mode === "stills") {
  const scale = snap(Number(a5 || 0.5));
  for (const f of String(a4 || "0").split(",").map(Number)) {
    const t = Date.now();
    await renderStill({ composition, serveUrl, frame: f, output: `${out}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale, chromiumOptions, timeoutInMilliseconds: 180000, onBrowserLog });
    console.log("still", f, ((Date.now() - t) / 1000).toFixed(1) + "s");
  }
} else {
  const scale = snap(Number(a4 || 1.3333));
  const fr = a5 ? a5.split("-").map(Number) : null;
  let last = -1;
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, outputLocation: out, scale, chromiumOptions, concurrency: 1, timeoutInMilliseconds: 180000, onBrowserLog,
    ...(fr ? { frameRange: [fr[0], fr[1]] } : {}),
    onProgress: ({ progress }) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; console.log(`render ${Math.round(progress * 100)}%`); } } });
  console.log("ok:", out);
}
fs.rmSync(TMP, { recursive: true, force: true });
