// Extrai os tempos de SFX (s) do web/story.js -> work/cues.json (lido por audio.py).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
const here = path.dirname(fileURLToPath(import.meta.url));
const st = await import(pathToFileURL(path.join(here, 'web/story.js')).href);
const C = { flash: [], whip: [], zoom: [], pop: [], thumbUp: [], thumbDown: [], thunk: [], glint: [], spark: [], confetti: [], count: [], impact: [], dust: [] };
const r = (x) => +x.toFixed(3);
for (const s of st.SHOTS) {
  const t0 = s.a / 30;
  if (s.transition === 'flash') C.flash.push(r(t0));
  if (s.transition === 'whip') C.whip.push(r(t0));
  if (s.transition === 'zoomIn' || s.transition === 'zoomOut') C.zoom.push(r(t0));
  for (const v of s.vfx || []) { const t = t0 + (v.at || 0); const k = { impact: 'impact', glint: 'glint', sparks: 'spark', confetti: 'confetti', emote: 'pop', shock: 'pop', stars: 'spark', dust: 'dust', splash: 'dust' }[v.type]; if (k) C[k].push(r(t)); }
  for (const p of s.props || []) {
    if (p.type === 'thumb') C[p.opts?.up === false ? 'thumbDown' : 'thumbUp'].push(r(t0 + (p.enterAt || 0)));
    if (p.type === 'score') for (const k of p.opts?.keys || []) C.count.push([r(t0 + k.at), r(t0 + k.at + (k.frames ?? 12) / 30)]);
    if (p.enter) C.pop.push(r(t0 + (p.enterAt || 0)));
  }
  for (const a of s.actors || []) { if (a.enter) C.pop.push(r(t0 + (a.enterAt || 0))); if (a.exit) C.dust.push(r(t0 + (a.exitAt ?? 0))); for (const d of a.deform || []) if (/hit|squash|land/.test(d.type)) C.thunk.push(r(t0 + d.at)); }
}
const H = st.HUD;
for (const x of H.stamps || []) C.thunk.push(r(x.a / 30));
for (const x of H.numbers || []) C.count.push([r(x.a / 30), r((x.a + (x.frames || 20)) / 30)]);
for (const x of [...(H.boxes || []), ...(H.labels || []), ...(H.titles || [])]) C.pop.push(r(x.a / 30));
for (const x of H.counters || []) for (const f of x.steps) C.pop.push(r(f / 30));
// polegares em rajada: no máximo 1 som a cada 0,05 s
for (const k of ['thumbUp', 'thumbDown', 'pop']) { C[k].sort((a, b) => a - b); C[k] = C[k].filter((t, i, A) => i === 0 || t - A[i - 1] > 0.05); }
fs.writeFileSync(path.join(here, 'work/cues.json'), JSON.stringify(C));
console.log('cues:', Object.entries(C).map(([k, v]) => `${k}=${v.length}`).join(' '));
