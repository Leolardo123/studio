import fs from 'node:fs';
import { feature } from 'topojson-client';
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json', 'utf8'));
const fc = feature(topo, topo.objects.land);
const W = 560, H = 160, lon0 = 110, lon1 = 290, lat0 = -40, lat1 = 40; // lon em 0..360 (110E..70W)
const X = (lo) => { let l = lo < 0 ? lo + 360 : lo; return (l - lon0) / (lon1 - lon0) * W; }, Y = (la) => (lat1 - la) / (lat1 - lat0) * H;
const polys = []; const geoms = fc.type === 'FeatureCollection' ? fc.features.map((f) => f.geometry) : [fc.geometry];
for (const g of geoms) for (const poly of (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)) for (const ring of poly.slice(0, 1)) {
  const pts = ring.map(([lo, la]) => [X(lo), Y(la)]);
  const xs = pts.map((p) => p[0]); if (Math.max(...xs) < -5 || Math.min(...xs) > W + 5) continue;
  if (Math.max(...xs) - Math.min(...xs) > W * 0.95) continue; // atravessa a linha de data
  polys.push(pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));
}
fs.writeFileSync('retro/super-el-nino-2026/web/mapdata.js', 'export const PAC = ' + JSON.stringify({ W, H, polys }) + ';\n');
console.log(polys.length);
