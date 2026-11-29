// Render do motor doc-parallax (Chromium do Remotion, GL de out/gl.json ou REMOTION_GL).
// Uso (cwd = studio/):
//   node doc-parallax/tools/render.mjs <slug> stills <outPrefix> <t,t,...> [scale=0.5]    quadros soltos (jpg) em SEGUNDOS, para conferir
//   node doc-parallax/tools/render.mjs <slug> video <out.mp4> [scale=1] [from-to]           vídeo mudo H.264 (o mux com o áudio vem depois)
// Entrada própria: doc-parallax/projects/<slug>/index.tsx; public = doc-parallax/projects/<slug>/public (imagens, camadas, fontes).
// concurrency 1: o motor guarda as cenas carregadas entre quadros seguidos. Bundles em doc-parallax/.tmp (apagados).
import fs from "node:fs";
import path from "node:path";
const ROOT = process.cwd(), E = path.join(ROOT, "doc-parallax"), TMP = path.join(E, ".tmp");
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.env.TMPDIR = process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, renderMedia, selectComposition } = await import("@remotion/renderer");

const [slug, mode, out, a4, a5] = process.argv.slice(2);
const P = path.join(E, "projects", slug || "_"), entry = path.join(P, "index.tsx");
if (!slug || !["stills", "video"].includes(mode) || !out || !fs.existsSync(entry)) {
  console.error("uso: node doc-parallax/tools/render.mjs <slug> stills <outPrefix> <t,t,...> [scale] | video <out.mp4> [scale] [from-to]"); process.exit(1);
}
const gl = process.env.REMOTION_GL || (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "out/gl.json"), "utf8")).gl; } catch { return "angle"; } })();
const chromiumOptions = { gl };
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 400)); };
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: entry, publicDir: path.join(P, "public") });
const composition = await selectComposition({ serveUrl, id: "Doc", chromiumOptions, timeoutInMilliseconds: 180000 });
console.log(`bundle ${((Date.now() - t0) / 1000).toFixed(1)}s, ${composition.durationInFrames} quadros ${composition.width}x${composition.height}, gl=${gl}`);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
if (mode === "stills") {
  const scale = Number(a5 || 0.5);
  for (const s of String(a4 || "0").split(",").map(Number)) {
    const f = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round(s * composition.fps)));
    const t = Date.now();
    await renderStill({ composition, serveUrl, frame: f, output: `${out}${s.toFixed(2)}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale, chromiumOptions, timeoutInMilliseconds: 180000, onBrowserLog });
    console.log("still", s.toFixed(2) + "s", ((Date.now() - t) / 1000).toFixed(1) + "s");
  }
} else {
  const scale = Number(a4 || 1);
  const fr = a5 ? a5.split("-").map(Number) : null;
  let last = -1;
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 19, outputLocation: out, scale, chromiumOptions, concurrency: 1, timeoutInMilliseconds: 180000, onBrowserLog, muted: true,
    ...(fr ? { frameRange: [fr[0], fr[1]] } : {}),
    onProgress: ({ progress }) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; console.log(`render ${Math.round(progress * 100)}% (${((Date.now() - t0) / 1000).toFixed(0)}s)`); } } });
  console.log("ok:", out);
}
fs.rmSync(TMP, { recursive: true, force: true });
