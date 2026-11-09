#!/usr/bin/env node
// Imprime o renderer WebGL que o Chromium do Remotion realmente usa com --gl=<modo> (ex.: "NVIDIA GeForce RTX 3060 Ti" ou "SwiftShader").
// Uso: node scripts/glcheck.mjs <modo>   (usado por gpu.py para recusar modos que caem em software)
import { openBrowser } from "@remotion/renderer";
const gl = process.argv[2] || "angle";
const b = await openBrowser("chrome", { chromiumOptions: { gl }, logLevel: "error" });
try {
  const p = await b.newPage({ context: { logLevel: "error", indent: false, pageIndex: 0, poll: 50, scale: 1, timeoutInMilliseconds: 30000, initialFrame: 0 }, logLevel: "error", indent: false, pageIndex: 0, onBrowserLog: null, onLog: () => {} });
  const r = await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2") || document.createElement("canvas").getContext("webgl"); if (!g) return "sem webgl"; const e = g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?"; }, null);
  console.log(r);
} finally { await b.close({ silent: true }); }
process.exit(0);
