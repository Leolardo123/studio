#!/usr/bin/env node
// Checagem de "riqueza" de um episódio retro-crt-short (avisos, não bloqueia): aponta cenas rasas antes do render.
//   node scripts/retro_lint.mjs <slug> [--strict]      (--strict sai com código 1 se houver avisos)
// Regras (references/retro.md, "Regra de riqueza por shot"): cenário com relevo/horizonte/lugar, algo sempre se movendo,
// sem câmera tremendo (a menos que o pedido peça: "cameraShake": true no episode.json), textos dentro da área segura,
// efeitos que explicam em vídeos explicativos, trilha escolhida (MUSIC_STYLE/SECTIONS) e resolução padrão.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const slug = process.argv[2], strict = process.argv.includes("--strict");
if (!slug) { console.error("Uso: node scripts/retro_lint.mjs <slug> [--strict]"); process.exit(1); }
const web = path.join(ROOT, "retro", slug, "web");
if (!fs.existsSync(path.join(web, "story.js"))) { console.error(`Sem ${web}/story.js`); process.exit(1); }
const rj = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const ep = rj(path.join(ROOT, "episodes", slug, "episode.json"), {});
let S; try { S = await import(pathToFileURL(path.join(web, "story.js")).href + "?t=" + Date.now()); } catch (e) { console.error("retro_lint: não consegui importar o story.js:", e.message); process.exit(strict ? 1 : 0); }
let PRESETS = {}; try { PRESETS = (await import(pathToFileURL(path.join(web, "props.js")).href)).ENV_PRESETS || {}; } catch { /* motor antigo ou sem DOM: segue só com o que o story declara */ }

const W = [], warn = (shot, msg) => W.push(`${shot ? `[${shot}] ` : ""}${msg}`);
const PIX = S.PIX || 4, LW = Math.round(1080 / PIX), LH = Math.round(1920 / PIX), FPS = S.FPS || 30;
const safe = (x, y) => x >= LW * 0.06 && x <= LW * 0.94 && y >= LH * 0.04 && y <= LH * 0.93;
const call = (fn, ...a) => { try { return fn ? fn(...a) || [] : []; } catch { return []; } };
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - (b[i] ?? 0)));
if (!(S.KIT >= 2)) warn("", "story.js sem `export const KIT = 2`: o motor usa os presets antigos (chão plano). Em episódio novo, declare KIT = 2 e use os cenários vastos.");
if (!(S.KIT >= 2)) PRESETS = {};
if (PIX > 3) warn("", `PIX = ${PIX} (${LW}x${LH}): o padrão é PIX = 3 (360x640); com menos pixels os detalhes de cenário, rosto e mapas somem.`);
let anyExplain = false, anySprite = false;
for (const sh of S.SHOTS || []) {
  const fs_ = [sh.a, Math.round((sh.a + sh.b) / 2), sh.b], len = (sh.b - sh.a + 1) / FPS;
  // cenário
  const spec = typeof sh.env === "string" ? { preset: sh.env } : sh.env || {}, env = { ...(PRESETS[spec.preset] || {}), ...spec };
  const hasPlace = !!(env.terrain || env.backdrop || env.layout), nObj = (env.scatter || []).reduce((n, s) => n + (s.n || 0), 0) + (env.props || []).length;
  const mapOnly = (env.props || []).some((p) => /map/i.test(p.type || ""));
  if (!hasPlace && !mapOnly && Object.keys(PRESETS).length) warn(sh.id, "cenário sem relevo (terrain), horizonte (backdrop) nem lugar (layout): chão plano com fundo vazio. Use um preset vasto (city, village, coast, mountains...) ou acrescente esses campos.");
  if (!env.layout && !mapOnly && nObj < 12 && Object.keys(PRESETS).length) warn(sh.id, `só ${nObj} objeto(s) no cenário: acrescente scatter/props ou um layout para ter frente, meio e fundo.`);
  // câmera
  const cams = fs_.map((f) => { try { return S.camAt(f); } catch { return null; } }).filter(Boolean);
  if (cams.some((c) => c.shake > 0) && !ep.cameraShake) warn(sh.id, "câmera com shake: só use se o pedido pedir explicitamente (\"cameraShake\": true no episode.json). Mostre impacto com fx (shockwave, dust, explosion) e som.");
  if (cams.some((c) => Math.abs(c.roll || 0) > 4) && !ep.cameraShake) warn(sh.id, "câmera inclinada (roll > 4°): evite balançar o quadro.");
  const camMoves = cams.length > 1 && (dist(cams[0].pos, cams[cams.length - 1].pos) > 0.08 || dist(cams[0].look, cams[cams.length - 1].look) > 0.08 || Math.abs(cams[0].fov - cams[cams.length - 1].fov) > 0.5);
  // movimento e efeitos
  const acts = fs_.map((f) => call(S.actorsAt, f)), fx = fs_.flatMap((f) => call(S.fxAt, f)), ex = fs_.flatMap((f) => call(S.explainAt, f, sh));
  if (ex.length) anyExplain = true; if (fx.some((x) => !["burst", "float", "rain"].includes(x.type))) anySprite = true;
  const posed = acts.some((l) => l.some((a) => !a.prop && a.pose)), animProp = acts.some((l) => l.some((a) => a.prop)), envFx = !!(env.fx || env.weather || env.water || /coast|harbor|volcano|forest/.test(spec.preset || ""));
  if (len >= 3 && !camMoves && !posed && !fx.length && !ex.length && !animProp && !envFx) warn(sh.id, `${len.toFixed(1)} s sem nada se movendo (câmera parada, sem atores, sem fx, sem explainAt).`);
  if (len >= 2.5 && !posed && !fx.length && !ex.length && mapOnly) warn(sh.id, "mapa sem marcação: use explainAt (path, label, ring, measure) com mapPoint/cityPoint para mostrar o que a narração diz.");
  // textos na área segura
  for (const f of fs_) for (const h of call(S.hudAt, f)) if (h.x != null && !safe(h.x, h.y)) { warn(sh.id, `HUD "${String(h.text).slice(0, 24)}" fora da área segura (${h.x}, ${h.y}) de ${LW}x${LH}; a curvatura da TV corta as bordas.`); break; }
  for (const e of ex) { const p = e.xy || (e.n ? [e.n[0] * LW, e.n[1] * LH] : null); if (p && !safe(p[0], p[1])) { warn(sh.id, `explainAt ${e.type} fora da área segura.`); break; } }
}
const kind = String(ep.scriptKind || "");
if (!anyExplain && /explic|natur|ciencia|tutorial|historia/i.test(kind + " " + (ep.topic || ""))) warn("", "nenhum explainAt no vídeo: em roteiro explicativo, mostre o que a narração diz (callout, arrow, path, counter, bar, cutaway, inset).");
if (!anySprite && (S.SHOTS || []).length >= 4) warn("", "nenhum efeito 2D (fire, smoke, dust, sparks, rain2d, snow, leaves...) no vídeo inteiro: os cenários ficam sem vida.");
const legacy = Object.entries(S.CHARS || {}).filter(([, d]) => !d.outfit && !d.hairStyle && !d.accessories && !d.build).map(([k]) => k);
if (legacy.length > 1) warn("", `personagens sem figurino (${legacy.join(", ")}): varie outfit, hairStyle, build e accessories para diferenciar um do outro.`);
const au = (() => { try { return fs.readFileSync(path.join(ROOT, "retro", slug, "audio.py"), "utf8"); } catch { return ""; } })();
if (au && /SECTIONS\s*=/.test(au)) {
  if (/MUSIC_STYLE = os\.environ\.get\("MUSIC_STYLE", "chiptune"\)/.test(au) && !ep.music && !/8.?bit|arcade|chiptune|game|jogo/i.test((ep.topic || "") + " " + (ep.title || ""))) warn("", "audio.py com MUSIC_STYLE padrão (chiptune): escolha o estilo pelo clima do roteiro (orquestral, synthwave, misterio, aventura, lofi, tensao).");
  if (/SECTIONS = \[\(0\.0, "intro"\), \(DUR \* 0\.15, "build"\)/.test(au)) warn("", "audio.py com SECTIONS genéricas: marque os segundos de intro/build/climax/calm/stop conforme as frases do roteiro.");
}
if (W.length) { console.log(`retro_lint: ${W.length} aviso(s) em ${slug}`); for (const w of W) console.log("  - " + w); } else console.log(`retro_lint: ${slug} ok (sem avisos)`);
process.exit(strict && W.length ? 1 : 0);
