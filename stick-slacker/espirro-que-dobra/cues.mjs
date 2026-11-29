// Lê web/story.js (sem DOM) e grava work/cues.json para o audio.py
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) , set: () => true }), width: 0, height: 0 }) };
const S = await import('./web/story.js');
const f2s = (f) => +(f / 30).toFixed(3);
const C = { FLASHES: [], WHIPS: [], POPS: [], SPARKS: [], GLINTS: [], SPLASHES: [], THUNKS: [], COUNTS: [], ...S.CUES };
for (const s of S.SHOTS) {
  if (s.transition === 'flash') C.FLASHES.push(f2s(s.a));
  if (['whip', 'zoomIn', 'zoomOut'].includes(s.transition)) C.WHIPS.push(f2s(s.a));
  for (const v of s.vfx || []) { const t = f2s(s.a) + v.at; if (v.type === 'sparks') C.SPARKS.push(t); if (v.type === 'glint') C.GLINTS.push(t); if (v.type === 'impact' || v.type === 'dust') C.THUNKS.push([t, 0.5]); if (v.type === 'emote') C.POPS.push(t); }
  for (const d of s.actors || []) for (const df of d.deform || []) if (['hit', 'land'].includes(df.type)) C.THUNKS.push([f2s(s.a) + df.at, 0.45]);
}
const H = S.HUD; for (const k of ['titles', 'boxes', 'stamps', 'labels', 'cards']) for (const x of H[k] || []) C.POPS.push(f2s(x.a));
for (const n of H.numbers || []) if (n.to !== n.from) C.COUNTS.push([f2s(n.a), f2s(n.a + (n.frames || 20)), Math.min(14, Math.max(3, Math.round((n.frames || 20) / 2)))]);
(await import('fs')).writeFileSync('work/cues.json', JSON.stringify(C));
console.log('cues:', Object.fromEntries(Object.entries(C).map(([k, v]) => [k, v.length])));
