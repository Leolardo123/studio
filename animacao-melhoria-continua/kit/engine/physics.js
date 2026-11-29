// FÍSICA SIMPLES do motor animacao-melhoria-continua (v2): chão, apoio, trânsito sem sobreposição e checagem de colisão.
// 1) Chão: cada cenário pode devolver ground(x, z) (calçada, meio-fio, ilha…); props sólidos somam userData.heightAt(lx, lz) (local).
// 2) Veículos: userData.axles = { front, rear } (z local dos eixos); o main mede o chão sob cada eixo e inclina/levanta a carroceria.
// 3) Trânsito (flow): modelo IDM (Intelligent Driver Model) por faixa, determinístico (passo fixo de 1/30 s desde o início do shot):
//    distância mínima entre carros, frenagem suave antes de linhas de parada (stops) e de pedestres na faixa (obstáculos), mergulho na frenagem.
// 4) collide(): caixas de colisão (userData.solidBox local) → pares que se interpenetram mais que TOL.
import * as THREE from './lib/three.module.js';

export const TOL = 0.03;          // 3 cm: abaixo disso é contato, não colisão
export const LEN = { car: 4.3, sedan: 4.5, hatch: 3.9, van: 5.0, truck: 8.6, bus: 10.6, cart: 5.2, cab: 5.2, bike: 1.9 };

// ---------- trânsito IDM ----------
// lane: { z, dir: 1|-1, n, speed (m/s), kinds:['car',…], gap (m, espaço inicial extra), off (m), stops:[{ x, from, to }] }
// stops também podem vir de opts.stops (todas as faixas) com { x (linha de parada no sentido +X; espelhada para dir −1 se mirror), from, to (s) }
export function idmLane(lane, o, obstaclesAt) {
  const x0 = o.xmin ?? -70, x1 = o.xmax ?? 70, L = x1 - x0, kinds = lane.kinds || ['car'], v0 = lane.speed ?? 14;
  const A = lane.acc ?? 2.2, B = lane.brake ?? 4.5, S0 = lane.s0 ?? 2.2, T = lane.headway ?? 1.1, DT = 1 / 30;
  // carros iniciais: espaçados ao longo do anel, sem sobreposição
  const cars = []; let s = (lane.off || 0);
  const n = lane.n ?? 6, slot = L / n;
  for (let i = 0; i < n; i++) { const kind = kinds[i % kinds.length], len = LEN[kind] || 4.3; cars.push({ kind, len, s: s + i * slot + (lane.jit ?? 0.25) * slot * ((((i * 7919 + (lane.seed || 1) * 104729) % 1000) / 1000) - 0.5), v: lane.v0 ?? v0, a: 0 }); }
  // remove carros que não cabem
  for (let i = cars.length - 1; i > 0; i--) { const gap = cars[i].s - cars[i - 1].s - cars[i].len; if (gap < S0) cars.splice(i, 1); }
  cars.sort((p, q) => p.s - q.s);
  const stops = [...(lane.stops || []), ...(o.stops || []).map((q) => ({ ...q, x: lane.dir > 0 || !q.mirror ? q.x : -q.x }))];
  let step = 0;
  const toX = (sv) => { const d = ((sv % L) + L) % L; return lane.dir > 0 ? x0 + d : x1 - d; };
  const sOf = (x, ref) => { const d = lane.dir > 0 ? x - x0 : x1 - x; let sv = d; while (sv < ref - L / 2) sv += L; while (sv > ref + L / 2) sv -= L; return sv; };
  const advance = () => {
    const t = step * DT, obs = obstaclesAt ? obstaclesAt(t) : [];
    const N = cars.length;
    for (let i = 0; i < N; i++) {
      const c = cars[i], lead = cars[(i + 1) % N], leadS = i + 1 < N ? lead.s : lead.s + L;
      let gap = N > 1 ? leadS - lead.len / 2 - (c.s + c.len / 2) : 1e9, dv = N > 1 ? c.v - lead.v : 0;
      // linhas de parada ativas e pedestres à frente viram "carros parados"
      const front = c.s + c.len / 2;
      for (const q of stops) if (t >= (q.from ?? -1e9) && t <= (q.to ?? 1e9)) { const sq = sOf(q.x, front); const g = sq - front; if (g > -0.5 && g < gap) { gap = Math.max(0.01, g); dv = c.v; } }
      for (const ob of obs) { if ((ob.y ?? 0) > 2) continue; if (Math.abs(ob.z - lane.z) > (lane.width ?? 1.9) + (ob.r ?? 0.5)) continue; const so = sOf(ob.x, front) - (ob.r ?? 0.5) - 0.8; const g = so - front; if (g > -0.3 && g < gap) { gap = Math.max(0.01, g); dv = c.v; } }
      const sStar = S0 + Math.max(0, c.v * T + (c.v * dv) / (2 * Math.sqrt(A * B)));
      c.a = A * (1 - Math.pow(c.v / Math.max(0.1, v0), 4) - Math.pow(sStar / Math.max(0.05, gap), 2));
      c.a = Math.max(-9, Math.min(A, c.a));
    }
    for (let i = 0; i < N; i++) { const c = cars[i]; c.v = Math.max(0, c.v + c.a * DT); c.s += c.v * DT; }
    // garantia dura: nunca encosta no da frente
    for (let i = N - 2; i >= 0; i--) { const c = cars[i], l = cars[i + 1], lim = l.s - l.len / 2 - c.len / 2 - 0.4; if (c.s > lim) { c.s = lim; c.v = Math.min(c.v, l.v); } }
    step++;
  };
  // estado no instante t (s): avança a simulação; volta ao começo se pedirem um instante anterior
  const init = cars.map((c) => ({ ...c }));
  return {
    cars,
    at(t) {
      const target = Math.max(0, Math.round(t * 30));
      if (target < step) { cars.forEach((c, i) => Object.assign(c, init[i])); step = 0; }
      while (step < target) advance();
      return cars.map((c) => ({ kind: c.kind, x: toX(c.s), v: c.v, a: c.a, dist: c.s }));
    },
  };
}

// ---------- caixas de colisão ----------
const _b = new THREE.Box3(), _v = new THREE.Vector3();
export function worldBox(o, out = new THREE.Box3()) {
  const sb = o.userData.solidBox; out.makeEmpty(); if (!sb) return out;
  for (let i = 0; i < 8; i++) { _v.set(i & 1 ? sb.max[0] : sb.min[0], i & 2 ? sb.max[1] : sb.min[1], i & 4 ? sb.max[2] : sb.min[2]).applyMatrix4(o.matrixWorld); out.expandByPoint(_v); }
  return out;
}
export function solidsOf(scene) { const out = []; scene.traverse((o) => { if (o.userData.solidBox && o.visible !== false) { let vis = true, p = o; while (p) { if (p.visible === false) { vis = false; break; } p = p.parent; } if (vis) out.push(o); } }); return out; }
// polígono XZ (4 cantos de baixo da caixa local, no mundo) + faixa Y: caixa orientada (veículos giram só em Y)
function obb(o) {
  const sb = o.userData.solidBox, P = [], ys = [];
  for (let i = 0; i < 8; i++) { _v.set(i & 1 ? sb.max[0] : sb.min[0], i & 2 ? sb.max[1] : sb.min[1], i & 4 ? sb.max[2] : sb.min[2]).applyMatrix4(o.matrixWorld); ys.push(_v.y); if (!(i & 2)) P.push([_v.x, _v.z]); }
  return { P: [P[0], P[1], P[3], P[2]], y0: Math.min(...ys), y1: Math.max(...ys) };
}
// profundidade de sobreposição por eixos separadores (0 se separados)
function satDepth(A, B) {
  let best = Infinity;
  for (const Q of [A, B]) for (let i = 0; i < 4; i++) {
    const p = Q[i], q = Q[(i + 1) % 4], ax = [-(q[1] - p[1]), q[0] - p[0]], L = Math.hypot(ax[0], ax[1]) || 1; ax[0] /= L; ax[1] /= L;
    const pr = (R) => { let lo = Infinity, hi = -Infinity; for (const r of R) { const d = r[0] * ax[0] + r[1] * ax[1]; lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; };
    const [a0, a1] = pr(A), [b0, b1] = pr(B), ov = Math.min(a1, b1) - Math.max(a0, b0); if (ov <= 0) return 0; best = Math.min(best, ov);
  }
  return best;
}
/** pares que se interpenetram (> TOL no plano e em Y). kind: 'actor-vehicle' | 'vehicle-vehicle' | 'actor-actor' | 'static-vehicle'… */
export function collide(scene) {
  const S = solidsOf(scene).map((o) => ({ o, b: obb(o), k: o.userData.isActor ? 'actor' : o.userData.isVehicle ? 'vehicle' : 'static' }));
  const hits = [];
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const A = S[i], B = S[j]; if (A.k === 'static' && B.k === 'static') continue; if (A.o.userData.ghost || B.o.userData.ghost) continue;
    const dy = Math.min(A.b.y1, B.b.y1) - Math.max(A.b.y0, B.b.y0); if (dy <= TOL) continue;
    const d = Math.min(dy, satDepth(A.b.P, B.b.P)); if (d > TOL) hits.push({ kind: [A.k, B.k].sort().join('-'), a: A.o.userData.label || A.o.name || A.k, b: B.o.userData.label || B.o.name || B.k, depth: +d.toFixed(2) });
  }
  return hits;
}
/** câmera dentro de um sólido (veículo, prédio): devolve o rótulo ou null */
export function camInside(scene, p) { for (const o of solidsOf(scene)) { worldBox(o, _b); if (_b.containsPoint(p)) return o.userData.label || o.name || 'sólido'; } return null; }
