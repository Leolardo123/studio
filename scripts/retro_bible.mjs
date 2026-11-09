#!/usr/bin/env node
// Biblioteca de modelos do motor retro (aba Assets): bible/retro-characters, bible/retro-props, bible/retro-scenarios.
//   node scripts/retro_bible.mjs save <slug> [--force]   salva CHARS, ENVS e MODELS do story.js do episódio na bible (automático no stills/master)
//   node scripts/retro_bible.mjs builtins                cadastra os props e cenários que já vêm no kit (tornado, furacão, casa, árvore…)
//   node scripts/retro_bible.mjs build [slug]            escreve retro/<slug>/web/bible.js (ou em todos os episódios) com tudo da bible
// Convenção do story.js:  export const CHARS = {id: {skin, body, legs, hair, hat, ...}};  export const ENVS = {id: {preset, sky, ground, scatter, props...}};
//   export const MODELS = {id: {name, description, parts:[{shape:'box|cyl|cone|ico|oct|sphere|plane', size:[...], pos:[x,y,z], rot:[gx,gy,gz], color, tex, tile, basic}]}}
process.emitWarning = () => {};
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BIB = path.join(ROOT, "bible");
const DIRS = { characters: "retro-characters", props: "retro-props", scenarios: "retro-scenarios" };
const HEX = /^#[0-9a-fA-F]{6}$/;
const rj = (f, fb = null) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return fb; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const slugId = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const titleOf = (id) => id.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
function write(kind, id, obj, force) {
  const dir = path.join(BIB, DIRS[kind]); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `${id}.json`), old = rj(f);
  if (old && same(old, obj)) return "igual";
  if (old && !force && old.source && old.source !== obj.source) return "conflito";
  if (old && old.userEdited && !force) return "editado";
  fs.writeFileSync(f, JSON.stringify(obj, null, 1));
  return old ? "atualizado" : "novo";
}
const colors = (o, keys) => Object.fromEntries(keys.filter((k) => HEX.test(o?.[k] || "")).map((k) => [k, o[k]]));
const palChar = (d) => colors(d, ["skin", "body", "legs", "hair", "accent"]);
const palEnv = (e) => ({ ...(e.sky ? { sky: e.sky[0], horizon: e.sky[1] } : {}), ...(e.fog ? { fog: e.fog[0] } : {}), ...(e.light?.col ? { light: e.light.col } : {}) });

async function save(slug, force) {
  const web = path.join(ROOT, "retro", slug, "web", "story.js");
  if (!fs.existsSync(web)) throw new Error(`sem ${web}`);
  const st = await import(pathToFileURL(web).href + "?t=" + Date.now());
  const out = [], src = `episodio:${slug}`;
  for (const [key, def] of Object.entries(st.CHARS || {})) {
    let id = slugId(key), r = write("characters", id, { id, name: def.name || titleOf(key), description: def.description || `Personagem low poly do episódio ${slug}: chapéu/cabelo ${def.hat || "hair"}, cabeça ${def.head || "round"}, corpo ${def.torso || "box"}. Usa as 60 expressões 2D e as 15 poses do kit.`, palette: palChar(def), source: src, def }, force);
    if (r === "conflito") { id = slugId(`${slug}-${key}`); r = write("characters", id, { id, name: def.name || titleOf(key), description: `Personagem do episódio ${slug}.`, palette: palChar(def), source: src, def }, force); }
    out.push(["personagem", id, r]);
  }
  for (const [key, env] of Object.entries(st.ENVS || {})) {
    let id = slugId(key), mk = (i) => ({ id: i, name: env.name || titleOf(key), description: env.description || `Cenário do episódio ${slug} (${env.preset || "personalizado"}${env.ground ? ", chão " + env.ground.tex : ""}).`, palette: palEnv(env), source: src, env });
    let r = write("scenarios", id, mk(id), force);
    if (r === "conflito") { id = slugId(`${slug}-${key}`); r = write("scenarios", id, mk(id), force); }
    out.push(["cenário", id, r]);
  }
  for (const [key, m] of Object.entries(st.MODELS || {})) {
    let id = slugId(key), mk = (i) => ({ id: i, name: m.name || titleOf(key), description: m.description || `Modelo do episódio ${slug}.`, palette: colors({ ...Object.fromEntries((m.parts || []).slice(0, 5).map((p, k) => [k, p.color])) }, [0, 1, 2, 3, 4].map(String)), source: src, ...(m.parts ? { parts: m.parts } : { type: m.type, options: m.options || {} }) });
    let r = write("props", id, mk(id), force);
    if (r === "conflito") { id = slugId(`${slug}-${key}`); r = write("props", id, mk(id), force); }
    out.push(["modelo", id, r]);
  }
  for (const [k, id, r] of out) console.log(`bible ${r}: ${k} ${id}`);
  return out;
}

async function builtins() {
  const cat = await import(pathToFileURL(path.join(ROOT, "retro", "kit", "engine", "catalog.js")).href);
  const props = (await import(pathToFileURL(path.join(ROOT, "retro", "kit", "engine", "props.js")).href).catch(() => null));
  void props;
  const n = [];
  for (const [type, [name, description]] of Object.entries(cat.PROP_INFO)) n.push(write("props", type, { id: type, name, description, palette: {}, source: "kit", builtin: true, type, options: {} }, false));
  const presets = {
    meadow: { sky: ["#4aa8ff", "#bfe8ff"], fog: ["#bfe8ff"], light: { col: "#fff3d0" } }, desert: { sky: ["#ff9a4a", "#ffe0a0"], fog: ["#ffe0a0"], light: { col: "#ffd9a0" } }, snow: { sky: ["#6a88c8", "#dfe9fb"], fog: ["#dfe9fb"], light: { col: "#e8f0ff" } },
    cave: { sky: ["#0a0614", "#1a0f2a"], fog: ["#120a1e"], light: { col: "#9a8aff" } }, night: { sky: ["#05051a", "#2a1a5a"], fog: ["#1a1040"], light: { col: "#9ab0ff" } }, arcade: { sky: ["#12002a", "#5a0a6a"], fog: ["#3a0a5a"], light: { col: "#ffb0ff" } },
  };
  for (const [id, [name, description]] of Object.entries(cat.ENV_INFO)) n.push(write("scenarios", id, { id, name, description, palette: palEnv(presets[id] || {}), source: "kit", builtin: true, env: { preset: id } }, false));
  console.log(`bible: ${n.filter((x) => x === "novo").length} novos, ${n.filter((x) => x === "atualizado").length} atualizados (kit)`);
}

function bundle() {
  const B = { characters: {}, props: {}, scenarios: {} };
  for (const [kind, dir] of Object.entries(DIRS)) {
    const d = path.join(BIB, dir); let files = []; try { files = fs.readdirSync(d).filter((f) => f.endsWith(".json") && !f.startsWith("_")); } catch {}
    for (const f of files) {
      const j = rj(path.join(d, f)); if (!j) continue; const id = j.id || path.basename(f, ".json");
      if (kind === "characters") B.characters[id] = j.def || {};
      else if (kind === "scenarios") B.scenarios[id] = { env: j.env };
      else B.props[id] = { builtin: !!j.builtin, ...(j.parts ? { parts: j.parts } : { type: j.type, options: j.options || {} }) };
    }
  }
  return B;
}
const bibleJs = () => `// Gerado por scripts/retro_new.py / retro_bible.mjs a partir de studio/bible/retro-*/ (modelos salvos na aba Assets). Não edite à mão.\nexport const BIBLE = ${JSON.stringify(bundle())};\n`;
export function writeBibleJs(webDir) { fs.writeFileSync(path.join(webDir, "bible.js"), bibleJs()); }
function build(slug) {
  const slugs = slug ? [slug] : fs.existsSync(path.join(ROOT, "retro")) ? fs.readdirSync(path.join(ROOT, "retro")).filter((d) => d !== "kit") : [];
  for (const s of slugs) { const w = path.join(ROOT, "retro", s, "web"); if (fs.existsSync(w)) { writeBibleJs(w); console.log("bible.js:", s); } }
}

const [cmd, arg] = process.argv.slice(2), force = process.argv.includes("--force");
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (cmd === "save") { await save(arg, force); build(arg); }
    else if (cmd === "builtins") await builtins();
    else if (cmd === "build") build(arg);
    else { console.error("Uso: node scripts/retro_bible.mjs save <slug> | builtins | build [slug]"); process.exit(1); }
  } catch (e) { console.error("retro_bible:", e.message); process.exit(1); }
}
