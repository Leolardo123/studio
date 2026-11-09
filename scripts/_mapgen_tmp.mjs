import fs from 'node:fs';
import { feature } from 'topojson-client';
import { geoConicConformal, geoPath, geoEquirectangular } from 'd3-geo';
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json', 'utf8'));
const fc = feature(topo, topo.objects.countries);
const pick = (names) => fc.features.filter((f) => names.includes(f.properties.name));
const out = {};
const view = (id, W, H, lon0, lat0, lonA, latA, lonB, latB, countries) => {
  const proj = geoConicConformal().parallels([33, 45]).rotate([-(lon0), 0]).center([0, lat0]);
  // fit to box defined by two corner points (SW, NE) by scale search
  const A = proj([lonA, latA]), B = proj([lonB, latB]);
  proj.scale(1).translate([0, 0]);
  const p1 = proj([lonA, latB]), p2 = proj([lonB, latA]), p3 = proj([lonA, latA]), p4 = proj([lonB, latB]);
  const xs = [p1[0], p2[0], p3[0], p4[0]], ys = [p1[1], p2[1], p3[1], p4[1]];
  const s = Math.min(W / (Math.max(...xs) - Math.min(...xs)), H / (Math.max(...ys) - Math.min(...ys)));
  proj.scale(s).translate([W / 2 - s * (Math.max(...xs) + Math.min(...xs)) / 2, H / 2 - s * (Math.max(...ys) + Math.min(...ys)) / 2]);
  const rings = {};
  for (const c of countries) {
    const geo = c.geometry; const polys = geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates;
    rings[c.properties.name] = polys.map((poly) => poly.map((ring) => {
      const pts = []; let last = null;
      for (const [lo, la] of ring) { if (lo < lonA - 12 || lo > lonB + 12 || la < latA - 8 || la > latB + 8) continue; const q = proj([lo, la]); if (!q) continue; const r = [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; if (!last || Math.hypot(r[0] - last[0], r[1] - last[1]) > 0.35) { pts.push(r); last = r; } }
      return pts;
    }).filter((r) => r.length > 2));
  }
  const pts = {}; return { W, H, rings, proj };
};
const cs = pick(['United States of America', 'Canada', 'Mexico']);
const cs2 = cs;
const usa = view('usa', 384, 256, -96, 38, -128, 22, -64, 52, cs);
const reg = view('reg', 288, 384, -82, 41.5, -88.6, 37.6, -75.4, 44.8, cs);
const oh = view('oh', 288, 384, -82.5, 40, -85.6, 38.0, -79.4, 42.4, cs);
const C = { Cleveland: [-81.6954, 41.4995], Akron: [-81.519, 41.0814], Columbus: [-82.9988, 39.9612], Toledo: [-83.5379, 41.6528], Cincinnati: [-84.512, 39.1031], Detroit: [-83.0458, 42.3314], Pittsburgh: [-79.9959, 40.4406], Buffalo: [-78.8784, 42.8864], Chicago: [-87.6298, 41.8781], 'Nova York': [-74.006, 40.7128], Washington: [-77.0369, 38.9072], Toronto: [-79.3832, 43.6532], Dayton: [-84.19, 39.76], Youngstown: [-80.65, 41.1] };
const OHIO = [[-84.82, 41.70], [-83.45, 41.73], [-82.9, 41.5], [-82.5, 41.4], [-81.7, 41.5], [-81.0, 41.85], [-80.52, 41.98], [-80.52, 40.64], [-80.9, 40.1], [-81.7, 39.5], [-82.2, 38.6], [-82.6, 38.4], [-83.7, 38.63], [-84.5, 39.1], [-84.82, 39.1]];
const RIVER = [[-81.08, 41.55], [-81.2, 41.4], [-81.38, 41.25], [-81.48, 41.14], [-81.55, 41.2], [-81.62, 41.3], [-81.67, 41.4], [-81.7, 41.495]];
const LAKES = {
  Superior: [[-92.1, 46.75], [-90.8, 46.9], [-90.4, 46.55], [-89.2, 46.85], [-88.0, 47.4], [-87.5, 46.5], [-86.0, 46.65], [-84.9, 46.9], [-84.6, 46.5], [-84.8, 47.2], [-86.6, 48.5], [-88.3, 48.9], [-89.5, 48.0], [-91.0, 47.4]],
  Michigan: [[-87.8, 41.8], [-87.4, 41.65], [-86.6, 41.9], [-86.3, 42.9], [-86.2, 44.0], [-85.6, 44.9], [-85.0, 45.7], [-84.8, 45.85], [-85.8, 46.0], [-86.8, 45.8], [-87.5, 45.1], [-87.9, 44.5], [-87.6, 44.0], [-87.8, 43.0]],
  Huron: [[-84.8, 45.8], [-84.0, 46.0], [-82.0, 46.1], [-80.5, 45.8], [-79.9, 44.9], [-81.3, 44.3], [-81.7, 44.0], [-81.8, 43.2], [-82.4, 43.0], [-82.5, 43.6], [-83.4, 43.9], [-83.9, 44.0], [-83.4, 44.5], [-83.3, 45.1], [-84.0, 45.5]],
  Erie: [[-83.45, 41.7], [-82.7, 41.52], [-81.7, 41.55], [-80.5, 41.98], [-79.0, 42.8], [-78.88, 42.88], [-79.3, 42.85], [-80.6, 42.62], [-81.8, 42.65], [-82.6, 42.0], [-83.2, 42.05]],
  Ontario: [[-79.8, 43.3], [-79.05, 43.27], [-77.5, 43.3], [-76.3, 43.5], [-76.3, 44.1], [-77.5, 44.0], [-78.5, 43.85], [-79.4, 43.7]],
};
const LABELS = { MICHIGAN: [-84.6, 43.3], INDIANA: [-86.2, 40.3], OHIO: [-82.8, 40.4], PENSILVANIA: [-77.9, 41.0], KENTUCKY: [-84.9, 37.7], 'W. VIRGINIA': [-80.7, 38.9], 'NOVA YORK': [-75.9, 42.8], ONTARIO: [-80.4, 44.4], 'LAGO ERIE': [-81.2, 42.3], 'LAGO HURON': [-82.4, 45.0], 'LAGO MICHIGAN': [-87.2, 43.6], 'LAGO ONTARIO': [-77.7, 43.7], 'LAGO SUPERIOR': [-88.2, 47.5], 'OCEANO ATLANTICO': [-69.5, 35.5], 'OCEANO PACIFICO': [-125.5, 33], CANADA: [-100, 50.5], 'ESTADOS UNIDOS': [-101, 38.6], MEXICO: [-102, 24.5], 'GOLFO DO MEXICO': [-90, 26.3], 'RIO CUYAHOGA': [-81.1, 41.0] };
for (const [id, v] of [['usa', usa], ['reg', reg], ['oh', oh]]) {
  const P = (arr) => arr.map(([lo, la]) => { const q = v.proj([lo, la]); return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; });
  out[id] = { W: v.W, H: v.H, rings: v.rings, cities: Object.fromEntries(Object.entries(C).map(([k, [lo, la]]) => [k, P([[lo, la]])[0]])), labels: Object.fromEntries(Object.entries(LABELS).map(([k, ll]) => [k, P([ll])[0]])), ohio: P(OHIO), river: P(RIVER), lakes: Object.fromEntries(Object.entries(LAKES).map(([k, a]) => [k, P(a)])) };
}
fs.writeFileSync('/tmp/gen/mapdata.json', JSON.stringify(out));
fs.writeFileSync('retro/rio-que-pegou-fogo/web/mapdata.js', 'export const MAPS = ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out), JSON.stringify(out).length);
