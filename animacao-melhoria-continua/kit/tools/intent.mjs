#!/usr/bin/env node
// Efeitos INTENCIONAIS do episódio (para o validador global scripts/validate_video.py não confundir estilo com glitch).
// Uso (a partir de studio/): node animacao-melhoria-continua/kit/tools/intent.mjs <slug>
// Imprime JSON [{ q0, q1, motivo }]: transições, voos, piscas de destaque (blink 6/3 q), postes Belisha, explosões/faíscas,
// flashes do HUD e cortes secos planejados (camShots cut: true). Contrato genérico: qualquer motor pode ter kit/tools/intent.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ENGINE_DIR = path.resolve(HERE, '../..');
const slug = process.argv[2];
if (!slug) { console.error('Uso: node animacao-melhoria-continua/kit/tools/intent.mjs <slug>'); process.exit(1); }
const story = path.join(ENGINE_DIR, slug, 'web', 'story.js');
if (!fs.existsSync(story)) { console.log('[]'); process.exit(0); }
const S = await import(pathToFileURL(story).href);
const M = { BLINK: (6 + 3) * 2, FADE: 12, BLUR: 6, REWIND: 6, FLY: 9 };   // anim.js deste motor
const FPS = S.FPS || 30, out = [];
const add = (q0, q1, motivo) => out.push({ q0: Math.round(q0), q1: Math.round(q1), motivo });
for (const s of S.SHOTS) {
  const tr = s.transition || 'cut';
  if (tr === 'fade') add(s.a - 2, s.a + M.FADE, 'transição fade');
  if (tr === 'blur') add(s.a - 2, s.a + M.BLUR + 2, 'transição blur');
  if (tr === 'rewind') add(s.a - 2, s.a + M.REWIND + 2, 'transição rebobinar');
  if (s.cam?.fly) add(s.a, s.a + M.FLY + 2, 'voo de câmera (fly)');
  for (const m of s.mblur || []) add(s.a + m.at * FPS - 2, s.a + m.to * FPS + 2, 'passagem rápida com borrão de movimento (mblur)');
  for (const k of s.cam?.shots || []) if (k.cut) { const f = k.f !== undefined ? s.a + k.f : s.a + (k.t ?? k.at ?? 0) * FPS; add(f - 2, f + 2, 'corte seco planejado (camShots cut)'); }
  for (const o of [...(s.props || []), ...(s.actors || [])]) {
    if (!o || typeof o !== 'object') continue;
    if (o.blink) add(s.a + (o.blink.at || 0) * FPS - 1, s.a + (o.blink.at || 0) * FPS + M.BLINK + 1, `destaque piscando (${o.blink.part})`);
    if (o.type === 'beacon') add(s.a, s.b, 'poste Belisha piscando');
    if (o.type === 'explosion') add(s.a, s.b, 'explosão');
  }
  for (const e of s.fx || []) if (['explosion', 'sparks', 'fire', 'puff'].includes(e.type)) add(s.a + (e.at || 0) * FPS - 1, s.a + ((e.to ?? e.at ?? 0) + 0.6) * FPS, `efeito ${e.type}`);
}
for (const o of S.HUD?.flashes || []) add(o.a - 1, o.b + 1, 'flash do HUD');
console.log(JSON.stringify(out));
