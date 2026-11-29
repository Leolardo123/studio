// Modelo de Cena independente do motor. Uma cena = { id, a, b, dur, line, note, still, status }.
// Frames inclusivos, 30 fps. Adaptadores: cartoon (story.js), low-poly/Vox (timeline.json + episode.shots), imported (1 cena).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.emitWarning = () => {};  // silencia o aviso de story.js sem "type": "module"
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const rj = (f, fb = null) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return fb; } };
const P = (...a) => path.join(ROOT, ...a);

export const loadEpisode = (slug) => rj(P("episodes", slug, "episode.json"));
export const engineOf = (ep) => ep?.engine || "lowpoly";
/** Pasta do projeto de motores próprios: retro/<slug> (skill retro-crt-short) ou cartoon/<slug>. */
/** Motores próprios (<engine>/kit, ex.: ps2, animacao-melhoria-continua) usam a pasta do próprio motor, com o mesmo contrato de story.js do cartoon. */
const customEngine = (e) => !!e && !["cartoon", "retro", "lowpoly", "explainer", "imported"].includes(e) && fs.existsSync(P(e, "kit"));
export const projDir = (slug) => { const e = loadEpisode(slug)?.engine; return e === "retro" ? "retro" : customEngine(e) ? e : "cartoon"; };

/** Palavras (s) do episódio: words.json do episódio ou work/words.json do cartoon. */
function wordsOf(slug) {
  const w = rj(P("episodes", slug, "words.json"));
  if (w?.words) return w.words.map((x) => ({ w: x.w, s: x.start, e: x.end }));
  const c = rj(P(projDir(slug), slug, "work", "words.json"));
  return Array.isArray(c) ? c : [];
}
const lineFor = (words, a, b, fps) => words.filter((x) => { const f = Math.round(x.s * fps); return f >= a && f <= b + 1; }).map((x) => x.w).join(" ");

async function storyOf(slug) {
  const f = P(projDir(slug), slug, "web", "story.js");
  if (!fs.existsSync(f)) return { error: `cartoon/${slug}/web/story.js não existe (rode scripts/cartoon_new.py ${slug})` };
  try { return { mod: await import(pathToFileURL(f).href + "?t=" + Date.now()) }; }
  catch (e) { return { error: `story.js não carrega: ${String(e.message || e).split("\n")[0]}` }; }
}

/** Constrói as cenas do episódio. Devolve { engine, fps, total, scenes, errors[] }. */
export async function buildScenes(slug) {
  const ep = loadEpisode(slug);
  if (!ep) return { engine: "", fps: 30, total: 0, scenes: [], errors: [`episodes/${slug}/episode.json não existe`] };
  const engine = engineOf(ep), words = wordsOf(slug), errors = [], warnings = [];
  let fps = 30, total = 0, raw = [];
  if (engine === "cartoon" || engine === "retro" || customEngine(engine)) {
    const st = await storyOf(slug);
    if (st.error) errors.push(st.error);
    else {
      fps = st.mod.FPS || 30; total = st.mod.TOTAL || 0;
      raw = (st.mod.SHOTS || []).map((s) => ({ id: s.id, a: s.a, b: s.b, note: s.light ? `luz: ${s.light}` : "", key: s.key }));
      if (engine === "retro") {   // cortes feitos no editor (web/edits.json "cuts": {id:{a,b}}) valem sobre o story.js, que não é tocado
        const cuts = rj(P("retro", slug, "web", "edits.json"), {})?.cuts || {};
        raw = raw.map((s) => (cuts[s.id] ? { ...s, a0: s.a, b0: s.b, a: cuts[s.id].a, b: cuts[s.id].b } : s));
      }
      const tj = rj(P(projDir(slug), slug, "timing.json"));
      if (tj?.total && tj.total !== total) (Math.abs(tj.total - total) <= 2 ? warnings : errors).push(`TOTAL do story.js (${total}) difere do timing.json (${tj.total})${Math.abs(tj.total - total) <= 2 ? " (diferença de arredondamento)" : ": a voz mudou? rode scripts/cartoon_new.py " + slug}`);
    }
  } else if (engine === "imported") {
    const rep = rj(P("out", slug, "report.json"), {}), d = rep.duration_s || ep.imported?.duration || 0;
    fps = 30; total = Math.round(d * fps); raw = total ? [{ id: "video", a: 0, b: total - 1, note: "vídeo importado" }] : [];
  } else {
    const tl = rj(P("episodes", slug, "timeline.json"));
    if (!tl) errors.push("sem timeline.json (rode voz + plan.py + sync.mjs)");
    else {
      fps = tl.fps || 30; total = tl.durationInFrames || 0;
      raw = (tl.shots || []).map((s) => ({ id: s.id, a: s.from, b: s.from + s.dur - 1, note: (ep.shots || []).find((x) => x.id === s.id)?.note || "" }));
    }
  }
  const dirty = new Set(rj(P(projDir(slug), slug, "work", "dirty.json"), []));
  const scenes = raw.map((s) => {
    const still = P("out", slug, "board", `${s.id}.jpg`);
    const has = fs.existsSync(still);
    return { id: s.id, a: s.a, b: s.b, a0: s.a0, b0: s.b0, dur: s.b - s.a + 1, line: lineFor(words, s.a, s.b, fps), note: s.note || "", key: s.key ?? null,
      still: has ? path.relative(ROOT, still) : null, stillMtime: has ? Math.round(fs.statSync(still).mtimeMs) : 0,
      status: dirty.has(s.id) ? "alterada" : has ? "ok" : "sem-still" };
  });
  return { engine, fps, total, scenes, errors, warnings };
}

/** Regras que evitam render quebrado: ids únicos, a<=b, contíguas a partir de 0, fim = total. */
export function validateScenes({ scenes, total, errors = [] }) {
  const out = [...errors], seen = new Set();
  let prev = -1;
  scenes.forEach((s, i) => {
    if (!s.id || typeof s.id !== "string") out.push(`cena #${i + 1} sem id`);
    if (seen.has(s.id)) out.push(`id duplicado: ${s.id}`); seen.add(s.id);
    if (!Number.isInteger(s.a) || !Number.isInteger(s.b)) return out.push(`${s.id}: a/b precisam ser inteiros`);
    if (s.a > s.b) out.push(`${s.id}: a (${s.a}) maior que b (${s.b})`);
    if (s.a !== prev + 1) out.push(`${s.id}: começa em ${s.a}, esperado ${prev + 1} (cenas precisam ser contíguas)`);
    prev = s.b;
  });
  if (scenes.length && total && Math.abs(prev - (total - 1)) > 2) out.push(`a última cena termina em ${prev}, mas o vídeo tem ${total} quadros (esperado ${total - 1})`);
  if (!scenes.length && !out.length) out.push("nenhuma cena encontrada");
  return out;
}

/** Gera e grava episodes/<slug>/scenes.json (com a validação embutida). */
export async function writeIndex(slug) {
  const r = await buildScenes(slug);
  const errors = validateScenes(r);
  const doc = { slug, engine: r.engine, fps: r.fps, total: r.total, generated: new Date().toISOString(), valid: errors.length === 0, errors, warnings: r.warnings || [], scenes: r.scenes };
  const dir = P("episodes", slug);
  if (fs.existsSync(dir)) fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(doc, null, 1));
  return doc;
}
