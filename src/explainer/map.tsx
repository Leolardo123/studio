import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { feature, mesh } from "topojson-client";
import { geoDistance, geoEqualEarth, geoGraticule10, geoInterpolate, geoMercator, geoNaturalEarth1, geoOrthographic, geoPath } from "d3-geo";
import world110 from "world-atlas/countries-110m.json";
import world50 from "world-atlas/countries-50m.json";
import { col, useScene } from "./ctx";
import { clamp01, easeInOut, lerp, prog } from "./anim";

const ALIASES: Record<string, string> = {
  "usa": "United States of America", "us": "United States of America", "eua": "United States of America", "estados unidos": "United States of America", "united states": "United States of America",
  "uk": "United Kingdom", "reino unido": "United Kingdom", "russia": "Russia", "rússia": "Russia", "brasil": "Brazil", "alemanha": "Germany", "frança": "France", "franca": "France",
  "espanha": "Spain", "itália": "Italy", "italia": "Italy", "japão": "Japan", "japao": "Japan", "china": "China", "índia": "India", "india": "India", "méxico": "Mexico", "mexico": "Mexico",
  "argentina": "Argentina", "chile": "Chile", "peru": "Peru", "colômbia": "Colombia", "colombia": "Colombia", "portugal": "Portugal", "canadá": "Canada", "canada": "Canada", "austrália": "Australia", "australia": "Australia",
  "egito": "Egypt", "áfrica do sul": "South Africa", "africa do sul": "South Africa", "indonésia": "Indonesia", "indonesia": "Indonesia", "filipinas": "Philippines", "turquia": "Turkey", "irã": "Iran", "ira": "Iran",
  "coreia do sul": "South Korea", "coreia do norte": "North Korea", "arábia saudita": "Saudi Arabia", "arabia saudita": "Saudi Arabia", "ucrânia": "Ukraine", "ucrania": "Ukraine", "nova zelândia": "New Zealand", "nova zelandia": "New Zealand",
};
const canon = (n: string) => ALIASES[n.trim().toLowerCase()] ?? n.trim();

const cache: Record<string, any> = {};
function geo(detail: string) {
  if (!cache[detail]) {
    const topo: any = detail === "high" ? world50 : world110;
    cache[detail] = { fc: feature(topo, topo.objects.countries) as any, borders: mesh(topo, topo.objects.countries, (a: any, b: any) => a !== b) };
  }
  return cache[detail];
}

const mkProjection = (name: string) =>
  name === "globe" ? geoOrthographic() : name === "mercator" ? geoMercator() : name === "naturalEarth" ? geoNaturalEarth1() : geoEqualEarth();

/** ponto ao longo de uma polilinha geográfica (t 0..1), seguindo grandes círculos */
function alongRoute(coords: [number, number][], t: number): [number, number] {
  const segs = coords.slice(1).map((c, i) => geoDistance(coords[i], c));
  const total = segs.reduce((a, b) => a + b, 0) || 1;
  let d = clamp01(t) * total;
  for (let i = 0; i < segs.length; i++) { if (d <= segs[i] || i === segs.length - 1) return geoInterpolate(coords[i], coords[i + 1])(segs[i] ? Math.min(1, d / segs[i]) : 1) as [number, number]; d -= segs[i]; }
  return coords[coords.length - 1];
}

export const MapLayer: React.FC<{ L: any }> = ({ L }) => {
  const { look, dur, ov } = useScene();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const W = ((L.w ?? 100) / 100) * width, H = ((L.h ?? 100) / 100) * height;
  const m = look.map ?? {};
  const sea = col(look, L.sea ?? m.sea ?? "sea", "#cfe3f2"), land = col(look, L.land ?? m.land ?? "land", "#f1ead9"), border = col(look, m.border ?? "border", "#b9b09a");
  const hiDefault = col(look, "accent");
  const ink = col(look, "ink");
  const proj = mkProjection(L.projection ?? look.mapProjection ?? "equalEarth");
  const isGlobe = (L.projection ?? look.mapProjection) === "globe";

  // câmera: from -> to ao longo do shot (ou de focusDur segundos)
  const foc = L.focus ?? {};
  const from = foc.from ?? foc, to = foc.to ?? foc;
  const total = Math.max(1, L.focusDur ? L.focusDur * fps : dur + ov);
  const p = easeInOut(clamp01(frame / total));
  const lon = lerp(from.lon ?? 0, to.lon ?? from.lon ?? 0, p), lat = lerp(from.lat ?? 15, to.lat ?? from.lat ?? 15, p);
  const zoom = Math.exp(lerp(Math.log(from.zoom ?? 1), Math.log(to.zoom ?? from.zoom ?? 1), p));

  if (isGlobe) { proj.rotate([-lon, -lat]); proj.scale((Math.min(W, H) / 2) * 0.92 * zoom).translate([W / 2, H / 2]); proj.clipAngle(90); }
  else { proj.fitWidth(W * 1.0, { type: "Sphere" } as any); const base = proj.scale(); proj.scale(base * zoom).center([lon, lat]).translate([W / 2, H / 2]); }
  const path = geoPath(proj);
  const { fc, borders } = geo(L.detail ?? "low");
  const sw = Math.max(0.5, width / 1080 * 0.8);

  const hl: Record<string, { color: string; at: number }> = {};
  (L.highlight ?? []).forEach((h: any, idx: number) => {
    const names: string[] = [].concat(h.names ?? h.name ?? []);
    names.forEach((n) => { hl[canon(n)] = { color: col(look, h.color ?? "accent", hiDefault), at: h.in != null ? Math.round(h.in * fps) + ov : idx * 8 }; });
  });

  const features = fc.features as any[];
  const labels: React.ReactNode[] = [];
  const countries = features.map((f, i) => {
    const h = hl[f.properties?.name];
    const d = path(f) ?? "";
    if (!d) return null;
    const a = h ? prog(frame, h.at, Math.round(0.5 * fps)) : 0;
    if (h && L.labels !== false && a > 0.6) {
      const c = path.centroid(f);
      if (isFinite(c[0]) && isFinite(c[1])) labels.push(<text key={`n${i}`} x={c[0]} y={c[1]} textAnchor="middle" fontFamily={look.fonts?.body} fontWeight={800} fontSize={(L.labelSize ?? 22) * width / 1080} fill={ink} stroke={sea} strokeWidth={5 * width / 1080} paintOrder="stroke" opacity={a}>{L.labelText?.[f.properties.name] ?? f.properties.name}</text>);
    }
    return <path key={i} d={d} fill={h ? h.color : land} fillOpacity={h ? lerp(1, 1, a) : 1} stroke={border} strokeWidth={sw} style={h ? { filter: "none" } : undefined} />;
  });

  const routes = (L.routes ?? []).map((r: any, i: number) => {
    const coords: [number, number][] = r.via ? [r.from, ...r.via, r.to] : [r.from, r.to];
    const st = Math.round((r.in ?? 0) * fps) + (r.in ? ov : 0), dd = Math.round((r.dur ?? 1.6) * fps);
    const q = prog(frame, st, dd, easeInOut);
    if (q <= 0) return null;
    const c = col(look, r.color ?? "accent2");
    // desenha só até q: amostra o grande círculo
    const N = 64; const pts: [number, number][] = [];
    for (let k = 0; k <= N * q; k++) pts.push(alongRoute(coords, k / N));
    pts.push(alongRoute(coords, q));
    const d = path({ type: "LineString", coordinates: pts } as any) ?? "";
    const head = proj(alongRoute(coords, q));
    return (
      <g key={`r${i}`}>
        <path d={d} fill="none" stroke={c} strokeWidth={(r.width ?? 5) * width / 1080} strokeLinecap="round" strokeDasharray={r.dashed ? `${14 * width / 1080} ${12 * width / 1080}` : undefined} />
        {head && <circle cx={head[0]} cy={head[1]} r={9 * width / 1080} fill={c} stroke="#fff" strokeWidth={3 * width / 1080} />}
      </g>
    );
  });

  const pins = (L.pins ?? []).map((pn: any, i: number) => {
    const at = Math.round((pn.in ?? 0) * fps) + (pn.in ? ov : 0);
    const a = prog(frame, at, Math.round(0.4 * fps));
    if (a <= 0) return null;
    const xy = proj([pn.lon, pn.lat]);
    if (!xy) return null;
    const c = col(look, pn.color ?? "accent2");
    const u = width / 1080;
    const pulse = ((frame - at) % 45) / 45;
    return (
      <g key={`p${i}`} transform={`translate(${xy[0]},${xy[1]})`} opacity={a}>
        <circle r={(10 + pulse * 26) * u} fill="none" stroke={c} strokeWidth={3 * u} opacity={1 - pulse} />
        <circle r={11 * u * a} fill={c} stroke="#fff" strokeWidth={3.5 * u} />
        {pn.label && (
          <g transform={`translate(${(pn.dx ?? 18) * u},${(pn.dy ?? -22) * u})`}>
            <rect x={-6 * u} y={-26 * u} width={(pn.label.length * 15.5 + 22) * u} height={38 * u} rx={8 * u} fill={ink} />
            <text x={5 * u} y={1 * u} fontFamily={look.fonts?.body} fontWeight={800} fontSize={24 * u} fill={col(look, "bg", "#fff")}>{pn.label}</text>
          </g>
        )}
      </g>
    );
  });

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, borderRadius: L.w && L.w < 100 ? 16 : 0, background: isGlobe ? "transparent" : sea, boxShadow: L.w && L.w < 100 ? "0 12px 30px rgba(0,0,0,.35)" : undefined, border: L.w && L.w < 100 ? `${4 * width / 1080}px solid ${col(look, "paper", "#fff")}` : undefined, boxSizing: "border-box" }}>
      {isGlobe && <path d={path({ type: "Sphere" } as any) ?? ""} fill={sea} stroke={border} strokeWidth={sw * 2} />}
      {(m.graticule || L.graticule) && <path d={path(geoGraticule10()) ?? ""} fill="none" stroke={border} strokeOpacity={0.4} strokeWidth={sw * 0.8} />}
      {countries}
      <path d={path(borders as any) ?? ""} fill="none" stroke={border} strokeWidth={sw} strokeLinejoin="round" />
      {labels}
      {routes}
      {pins}
    </svg>
  );
};
