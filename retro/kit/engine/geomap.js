// Mapas reais em pixel art: prop 'geomap' desenhado a partir dos dados do Natural Earth que scripts/retro_map.py grava em web/maps.js.
//   props: [{ type: 'geomap', map: 'california', pos: [0, 0, -4], w: 9 }]            (deitado no chão; stand: true = em pé, como mapa de parede)
//   mapPoint('california', lon, lat, { pos: [0, 0, -4], w: 9 }) -> [x, y, z] do mundo  (marcadores, rotas e rótulos do explainAt na coordenada certa)
//   cityPoint('california', 'Los Angeles', place) -> [x, y, z] | null ;  mapCities('california') -> [{ name, lon, lat, pop }]
// Projeção: equirretangular com correção de cos(latitude central), norte para "longe" (-z) quando deitado.
import * as THREE from './lib/three.module.js';
let MAPS = {}; try { MAPS = (await import('./maps.js')).MAPS || {}; } catch { /* episódio sem mapas */ }

const STYLES = {
  atlas: { sea: ['#0e2a66', '#163c86', '#1f4f9e'], shallow: '#2f6cc0', grid: '#2a62b4', land: '#b8a868', landDot: '#d8c890', hl: '#2f9a3a', hlDot: ['#1f6a2a', '#5ac04a'], border: '#6a5a32', hlBorder: '#ffd93b', state: '#efe6c0', river: '#3a8ae0', lake: '#2f6cc0', city: '#ffffff', ink: '#1b1424', cap: '#ff4a5a' },
  dark: { sea: ['#05081a', '#0a1030', '#101a44'], shallow: '#1c2c66', grid: '#18245a', land: '#2a3350', landDot: '#3a4668', hl: '#1f8a7a', hlDot: ['#136a5e', '#3fc8b0'], border: '#55607e', hlBorder: '#3ff0ff', state: '#6a7698', river: '#3a78d0', lake: '#1c2c66', city: '#ffe58a', ink: '#05081a', cap: '#ff3fa0' },
  paper: { sea: ['#a8c4d8', '#b8d0e0', '#c8dce8'], shallow: '#d8e8f0', grid: '#98b4c8', land: '#e8dcc0', landDot: '#d8c8a4', hl: '#e8a85a', hlDot: ['#c8843a', '#f4c88a'], border: '#8a7a5a', hlBorder: '#a8322a', state: '#b8a888', river: '#5a8ab8', lake: '#a8c4d8', city: '#3a2a20', ink: '#f4ecd8', cap: '#a8322a' },
};
const proj = (m) => { const [x0, y0, x1, y1] = m.bbox, kx = Math.cos(((y0 + y1) / 2) * Math.PI / 180), wd = (x1 - x0) * kx, hd = y1 - y0; return { x0, y1, kx, wd, hd, aspect: hd / wd }; };
/** [lon, lat] -> [u, v] (0..1; v = 0 no norte). */
const uvOf = (m, lon, lat) => { const p = proj(m); return [((lon - p.x0) * p.kx) / p.wd, (p.y1 - lat) / p.hd]; };
export const mapCities = (id) => (MAPS[id]?.cities || []);
export function mapPoint(id, lon, lat, place = {}) {
  const m = MAPS[id]; if (!m) return [0, 0, 0];
  const [u, v] = uvOf(m, lon, lat), w = (place.w ?? 8) * (place.s ?? 1), h = w * proj(m).aspect, pos = place.pos || [0, 0, 0];
  return place.stand ? [pos[0] + (u - 0.5) * w, pos[1] + (1 - v) * h, pos[2] + 0.04] : [pos[0] + (u - 0.5) * w, pos[1] + 0.06, pos[2] + (v - 0.5) * h];
}
export const cityPoint = (id, name, place) => { const c = mapCities(id).find((x) => x.name.toLowerCase() === String(name).toLowerCase()); return c ? mapPoint(id, c.lon, c.lat, place) : null; };
export const hasMap = (id) => !!MAPS[id];

export function makeGeomap(o = {}) {
  const g = new THREE.Group(), m = MAPS[o.map];
  if (!m) { const c = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: '#163c86' })); c.rotation.x = -Math.PI / 2; c.position.y = 0.02; g.add(c); return g; }   // mapa não gerado: quadrado azul (rode retro_map.py)
  const P = proj(m), S = STYLES[o.style] || STYLES.atlas, W = o.px || 288, H = Math.max(32, Math.min(640, Math.round(W * P.aspect)));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
  const X = ([lon, lat]) => [((lon - P.x0) * P.kx) / P.wd * W, (P.y1 - lat) / P.hd * H];
  const path = (ring) => { x.beginPath(); ring.forEach((p, i) => { const [a, b] = X(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); };
  const px = (a, b, col) => { if (a >= 0 && b >= 0 && a < W && b < H) { x.fillStyle = col; x.fillRect(a, b, 1, 1); } };
  const line = (pts, col, w = 1, dash = 0) => { let k = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = X(pts[i - 1]), [bx, by] = X(pts[i]), n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))); if (Math.max(ax, bx) < -4 || Math.min(ax, bx) > W + 4 || Math.max(ay, by) < -4 || Math.min(ay, by) > H + 4) { k += n; continue; }
    for (let j = 0; j <= n; j++, k++) { if (dash && Math.floor(k / dash) % 2) continue; const qx = Math.round(ax + ((bx - ax) * j) / n), qy = Math.round(ay + ((by - ay) * j) / n); for (let u = 0; u < w; u++) for (let v = 0; v < w; v++) px(qx + u, qy + v, col); } } };
  // mar: faixas com dither + grade de coordenadas
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) px(i, j, S.sea[Math.min(2, Math.floor((j / H) * 2.4 + ((i * 3 + j * 5) % 4) * 0.2))]);
  const span = Math.max(m.bbox[2] - m.bbox[0], m.bbox[3] - m.bbox[1]), step = span > 60 ? 10 : span > 25 ? 5 : span > 10 ? 2 : 1;
  for (let lon = Math.ceil(m.bbox[0] / step) * step; lon <= m.bbox[2]; lon += step) { const [a] = X([lon, 0]); for (let j = 0; j < H; j += 3) px(Math.round(a), j, S.grid); }
  for (let lat = Math.ceil(m.bbox[1] / step) * step; lat <= m.bbox[3]; lat += step) { const [, b] = X([0, lat]); for (let i = 0; i < W; i += 3) px(i, Math.round(b), S.grid); }
  // terra: halo de águas rasas, preenchimento, pontilhado
  const lands = (m.countries || []).flatMap((q) => q.rings);
  x.lineJoin = 'round'; x.strokeStyle = S.shallow; x.lineWidth = 5; for (const r of lands) { path(r); x.stroke(); }
  x.fillStyle = S.land; for (const r of lands) { path(r); x.fill(); }
  { const im = x.getImageData(0, 0, W, H).data, L = new THREE.Color(S.land), lr = Math.round(L.r * 255); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((i + j * 3) % 7 === 0 && Math.abs(im[(j * W + i) * 4] - lr) < 6) px(i, j, S.landDot); }
  // destaque
  const hl = (m.highlight || []).flatMap((q) => q.rings);
  if (hl.length) { x.fillStyle = S.hl; for (const r of hl) { path(r); x.fill(); } x.save(); x.beginPath(); for (const r of hl) { r.forEach((p, i) => { const [a, b] = X(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); } x.clip(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((i * 5 + j * 3) % 11 === 0) px(i, j, S.hlDot[(i + j) % 2]); x.restore(); }
  x.fillStyle = S.lake; for (const r of m.lakes || []) { path(r); x.fill(); }
  for (const r of m.rivers || []) line(r.line, S.river, 1);
  for (const st of m.states || []) for (const r of st.rings) line([...r, r[0]], S.state, 1, 2);
  for (const r of lands) line([...r, r[0]], S.border, 1);
  for (const r of hl) line([...r, r[0]], S.hlBorder, 2);
  if (o.cities !== false) for (const ct of m.cities || []) { const [a, b] = X([ct.lon, ct.lat]).map(Math.round), k = ct.capital ? 2 : 1; x.fillStyle = S.ink; x.fillRect(a - k - 1, b - k - 1, 2 * k + 3, 2 * k + 3); x.fillStyle = S.city; x.fillRect(a - k, b - k, 2 * k + 1, 2 * k + 1); if (ct.capital) { x.fillStyle = S.cap; x.fillRect(a, b, 1, 1); } }
  // quantiza para a paleta (remove as bordas suavizadas do canvas)
  const pal = [...S.sea, S.shallow, S.grid, S.land, S.landDot, S.hl, ...S.hlDot, S.border, S.hlBorder, S.state, S.river, S.lake, S.city, S.ink, S.cap].map((h) => { const q = new THREE.Color(h); return [q.r * 255, q.g * 255, q.b * 255]; });
  const im = x.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) { let b = 0, bd = 1e9; for (let k = 0; k < pal.length; k++) { const q = pal[k], e = (d[i] - q[0]) ** 2 + (d[i + 1] - q[1]) ** 2 + (d[i + 2] - q[2]) ** 2; if (e < bd) { bd = e; b = k; } } d[i] = pal[b][0]; d[i + 1] = pal[b][1]; d[i + 2] = pal[b][2]; d[i + 3] = 255; }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace;
  const w = o.w ?? 8, h = w * P.aspect, mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  if (o.stand) { mesh.position.y = h / 2; const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.12), new THREE.MeshLambertMaterial({ color: '#5a3a22', flatShading: true })); fr.position.set(0, h / 2, -0.08); g.add(fr); }
  else { mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.03; if (o.sea !== false) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(w * 12, h * 12), new THREE.MeshBasicMaterial({ color: S.sea[1] })); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.015; g.add(sea); } }
  g.add(mesh); g.userData.keep = true; g.userData.map = { id: o.map, w, h };
  return g;
}
