// Contrato universal do editor: qualquer skill vira { engine, fps, total, scenes[], words[], caps } e aceita cortes (fim de cada cena).
// Skill nova = acrescentar um adaptador em ADAPTERS (como ler o cut-list e como gravar). A tela do editor não muda.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { buildScenes, validateScenes, ROOT, loadEpisode, engineOf } from "./scenes.mjs";

const P = (...a) => path.join(ROOT, ...a);
const rj = (f, fb = null) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return fb; } };
export const MIN_FRAMES = 6;

/** Remotion (low-poly / Vox): cortes mudam timeline.json (duração dos shots) e episode.json (shots[i].at = {t}), depois sync.mjs. */
const remotion = {
  caps: { cut: true, preview: "remotion", advanced: false },
  apply(slug, ends, fps) {
    const tf = P("episodes", slug, "timeline.json"), ef = P("episodes", slug, "episode.json");
    const tl = rj(tf), ep = rj(ef); if (!tl || !ep) throw new Error("sem timeline.json (rode voz + plan.py)");
    fs.copyFileSync(tf, tf + ".bak"); fs.copyFileSync(ef, ef + ".bak");
    let from = 0;
    tl.shots.forEach((s, i) => {
      const end = i === tl.shots.length - 1 ? tl.durationInFrames : ends[i] + 1;
      const was = s.from; s.from = from; s.dur = end - from; from = end;
      const e = ep.shots.find((x) => x.id === s.id);
      if (e && i > 0 && was !== s.from) e.at = { t: +(s.from / fps).toFixed(3) };
    });
    fs.writeFileSync(tf, JSON.stringify(tl, null, 1)); fs.writeFileSync(ef, JSON.stringify(ep, null, 1));
    execFileSync(process.execPath, [P("scripts", "sync.mjs")], { cwd: ROOT, stdio: "ignore" });
  },
};
/** Retro: cortes vão para web/edits.json (o motor reescala o tempo de cada shot; o story.js não é alterado). */
const retro = {
  caps: { cut: true, preview: "engine", advanced: true },
  apply(slug, ends, fps, scenes) {
    const f = P("retro", slug, "web", "edits.json"), E = rj(f, {}) || {}; E.cuts = {};
    let from = 0;
    scenes.forEach((s, i) => {
      const a = from, b = i === scenes.length - 1 ? s.b : ends[i]; from = b + 1;
      const a0 = s.a0 ?? s.a, b0 = s.b0 ?? s.b;
      if (a !== a0 || b !== b0) E.cuts[s.id] = { a, b };
    });
    if (!Object.keys(E.cuts).length) delete E.cuts;
    fs.writeFileSync(f, JSON.stringify(E, null, 1));
  },
};
/** Cartoon: o motor ainda não lê edits.json; edição de cortes fica desligada (correção por IA e áudio funcionam). */
const cartoon = { caps: { cut: false, preview: "engine", advanced: false }, apply() { throw new Error("o cartoon ainda não aceita cortes pelo editor (use Corrigir cena)"); } };
const ADAPTERS = { lowpoly: remotion, explainer: remotion, retro, cartoon, imported: { caps: { cut: false, preview: "none", advanced: false }, apply() { throw new Error("vídeo importado não tem cenas editáveis"); } } };
export const adapterOf = (engine) => ADAPTERS[engine] || remotion;

export async function loadProject(slug) {
  const ep = loadEpisode(slug); if (!ep) throw new Error("episódio não existe");
  const r = await buildScenes(slug), errors = validateScenes(r), engine = r.engine, ad = adapterOf(engine);
  const w = rj(P("episodes", slug, "words.json"), { words: [] });
  return { slug, title: ep.title || slug, engine, fps: r.fps, total: r.total, scenes: r.scenes.map((s) => ({ id: s.id, a: s.a, b: s.b, a0: s.a0 ?? s.a, b0: s.b0 ?? s.b, dur: s.dur, line: s.line, note: s.note, status: s.status, cut: s.a0 != null })), errors, warnings: r.warnings || [],
    size: engine === "lowpoly" || engine === "explainer" ? (() => { const t = rj(P("episodes", slug, "timeline.json"), {}); return [t.width || 1080, t.height || 1920]; })() : [1080, 1920],
    words: (w.words || []).map((x) => ({ w: x.w, s: x.start, e: x.end })), caps: ad.caps, hasVoice: fs.existsSync(P("public", slug, "voice.wav")) };
}

/** ends: fim (quadro, inclusivo) de cada cena na ordem; a última sempre termina no total. Valida e grava pelo adaptador. */
export async function applyCuts(slug, ends) {
  const r = await buildScenes(slug), ad = adapterOf(r.engine);
  if (!ad.caps.cut) throw new Error("esta skill não aceita cortes pelo editor");
  const n = r.scenes.length; if (!Array.isArray(ends) || ends.length < n - 1) throw new Error("lista de cortes incompleta");
  let prev = -1;
  for (let i = 0; i < n - 1; i++) { const e = Math.round(+ends[i]); if (!(e >= prev + MIN_FRAMES) || !(e <= r.total - 1 - MIN_FRAMES * (n - 1 - i))) throw new Error(`corte inválido na cena ${r.scenes[i].id} (mín. ${MIN_FRAMES} quadros por cena)`); ends[i] = e; prev = e; }
  ad.apply(slug, ends, r.fps, r.scenes);
  return loadProject(slug);
}
