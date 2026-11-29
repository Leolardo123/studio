#!/usr/bin/env python3
"""Gera um mapa REAL para um episódio retro-crt-short a partir do Natural Earth (domínio público, naturalearthdata.com).

Uso (a partir de studio/):
  python scripts/retro_map.py <slug> --id california --bbox -125,32,-113.5,42.5 --highlight California
  python scripts/retro_map.py <slug> --id brasil --bbox -75,-35,-33,6 --highlight Brazil --layers coast,borders,states,rivers,cities --cities 10
  python scripts/retro_map.py --list-cache

  --bbox lon0,lat0,lon1,lat1   (oeste, sul, leste, norte; graus decimais)
  --highlight "Nome[,Nome2]"   país(es) ou estado(s)/província(s) a destacar (nome em inglês, como no Natural Earth)
  --layers                     coast,borders,states,rivers,lakes,cities  (padrão: coast,borders,rivers,lakes,cities; "states" liga as divisas internas)
  --cities N                   nº de cidades (as mais populosas dentro do recorte; padrão 8)
  --scale 110m|50m|10m         detalhe da base (padrão: escolhido pelo tamanho do recorte)

Saída: retro/<slug>/web/maps/<id>.json e retro/<slug>/web/maps.js (índice que o motor importa: engine/geomap.js).
Os dados ficam em cache em studio/tools/geo/. Sem internet e sem cache, sai com código 2 (use então os mapas antigos do kit).
No story.js: props: [{ type: 'geomap', map: '<id>', pos: [0, 0, -4], w: 9 }] e mapPoint('<id>', lon, lat, {pos, w}) para marcadores, rotas e rótulos."""
import argparse, json, math, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "tools" / "geo"
BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
FILES = {"countries": "ne_{s}_admin_0_countries.geojson", "states": "ne_{s}_admin_1_states_provinces.geojson", "rivers": "ne_{s}_rivers_lake_centerlines.geojson",
         "lakes": "ne_{s}_lakes.geojson", "cities": "ne_{s}_populated_places_simple.geojson"}


def fetch(kind, scale):
    name = FILES[kind].format(s=scale)
    f = CACHE / name
    if not f.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        print(f"baixando {name} (Natural Earth)…", flush=True)
        try:
            req = urllib.request.Request(BASE + name, headers={"User-Agent": "retro-map"})
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            f.write_bytes(data)
        except Exception as e:   # sem internet ou arquivo inexistente nessa escala
            print(f"  falhou ({e})", flush=True)
            return None
    try:
        return json.loads(f.read_text(encoding="utf-8"))
    except Exception:
        f.unlink(missing_ok=True)
        return None


def rings_of(geom):
    """-> lista de anéis externos/internos [[lon, lat], ...] de Polygon/MultiPolygon."""
    if not geom:
        return []
    t, c = geom["type"], geom["coordinates"]
    if t == "Polygon":
        return [c[0]]            # só o contorno externo (buracos são raros e pequenos nessa escala)
    if t == "MultiPolygon":
        return [p[0] for p in c]
    return []


def lines_of(geom):
    if not geom:
        return []
    t, c = geom["type"], geom["coordinates"]
    return [c] if t == "LineString" else list(c) if t == "MultiLineString" else []


def box_of(pts):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def hits(pts, bb, m=0.0):
    x0, y0, x1, y1 = box_of(pts)
    return not (x1 < bb[0] - m or x0 > bb[2] + m or y1 < bb[1] - m or y0 > bb[3] + m)


def simplify(pts, tol):
    """Douglas-Peucker iterativo."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a][0], pts[a][1]; bx, by = pts[b][0], pts[b][1]
        dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy
        best, bi = 0.0, -1
        for i in range(a + 1, b):
            px, py = pts[i][0] - ax, pts[i][1] - ay
            if L == 0:
                d = math.hypot(px, py)
            else:
                t = max(0.0, min(1.0, (px * dx + py * dy) / L)); d = math.hypot(px - t * dx, py - t * dy)
            if d > best:
                best, bi = d, i
        if best > tol and bi > 0:
            keep[bi] = True; stack.append((a, bi)); stack.append((bi, b))
    return [p for p, k in zip(pts, keep) if k]


def rnd(pts):
    return [[round(p[0], 3), round(p[1], 3)] for p in pts]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("slug", nargs="?"); ap.add_argument("--id"); ap.add_argument("--bbox"); ap.add_argument("--highlight", default="")
    ap.add_argument("--layers", default="coast,borders,rivers,lakes,cities"); ap.add_argument("--cities", type=int, default=8); ap.add_argument("--scale", default="")
    ap.add_argument("--list-cache", action="store_true")
    a = ap.parse_args()
    if a.list_cache:
        for f in sorted(CACHE.glob("*.geojson")):
            print(f.name, f"{f.stat().st_size / 1e6:.1f} MB")
        return
    if not (a.slug and a.id and a.bbox):
        sys.exit(__doc__)
    bb = [float(x) for x in a.bbox.split(",")]
    if len(bb) != 4 or bb[0] >= bb[2] or bb[1] >= bb[3]:
        sys.exit("--bbox precisa ser lon0,lat0,lon1,lat1 com oeste < leste e sul < norte")
    span = max(bb[2] - bb[0], bb[3] - bb[1])
    scale = a.scale or ("10m" if span < 9 else "50m" if span < 100 else "110m")
    layers = set(x.strip() for x in a.layers.split(",") if x.strip())
    tol = span / 700.0
    want = [x.strip().lower() for x in a.highlight.split(",") if x.strip()]
    margin = span * 0.15

    C = fetch("countries", scale) or (fetch("countries", "50m") if scale != "50m" else None)
    if not C:
        print("Sem dados do Natural Earth (sem internet e sem cache em tools/geo). Use os mapas antigos do kit.")
        sys.exit(2)
    out = {"id": a.id, "bbox": bb, "source": f"Natural Earth {scale} (domínio público)", "countries": [], "states": [], "rivers": [], "lakes": [], "cities": [], "highlight": []}
    names = lambda p: [str(p.get(k, "")).lower() for k in ("NAME", "ADMIN", "NAME_LONG", "NAME_EN", "name", "admin", "name_en", "SOVEREIGNT", "ISO_A3", "iso_a2", "postal")]
    found = set()
    for ft in C["features"]:
        p = ft["properties"]; rs = [simplify(r, tol) for r in rings_of(ft["geometry"]) if hits(r, bb, margin)]
        rs = [rnd(r) for r in rs if len(r) >= 4]
        if not rs:
            continue
        nm = p.get("NAME") or p.get("ADMIN") or p.get("name") or ""
        hl = any(w in names(p) for w in want)
        if hl:
            found.add(nm.lower()); out["highlight"].append({"name": nm, "rings": rs})
        out["countries"].append({"name": nm, "rings": rs, **({"hl": True} if hl else {})})
    need_states = "states" in layers or (want and len(out["highlight"]) < len(want))
    if need_states:
        S = fetch("states", "10m" if scale == "10m" else "50m") or fetch("states", "10m")
        for ft in (S or {"features": []})["features"]:
            p = ft["properties"]; rs = [simplify(r, tol) for r in rings_of(ft["geometry"]) if hits(r, bb, margin)]
            rs = [rnd(r) for r in rs if len(r) >= 4]
            if not rs:
                continue
            nm = p.get("name") or p.get("NAME") or ""
            hl = any(w in names(p) for w in want) and not any(w in [c["name"].lower() for c in out["highlight"]] for w in [nm.lower()])
            if hl:
                out["highlight"].append({"name": nm, "rings": rs})
            if "states" in layers:
                out["states"].append({"name": nm, "admin": p.get("admin", ""), "rings": rs})
    if "rivers" in layers:
        R = fetch("rivers", scale if scale != "110m" else "110m") or fetch("rivers", "50m")
        for ft in (R or {"features": []})["features"]:
            for ln in lines_of(ft["geometry"]):
                if len(ln) >= 2 and hits(ln, bb):
                    s = simplify(ln, tol)
                    if len(s) >= 2:
                        out["rivers"].append({"name": ft["properties"].get("name") or "", "line": rnd(s)})
    if "lakes" in layers:
        L = fetch("lakes", scale) or fetch("lakes", "50m")
        for ft in (L or {"features": []})["features"]:
            for r in rings_of(ft["geometry"]):
                if hits(r, bb):
                    s = simplify(r, tol)
                    if len(s) >= 4:
                        out["lakes"].append(rnd(s))
    if "cities" in layers and a.cities > 0:
        P = fetch("cities", scale if scale != "110m" else "110m") or fetch("cities", "50m")
        cs = []
        for ft in (P or {"features": []})["features"]:
            p = ft["properties"]; g = ft.get("geometry") or {}
            if g.get("type") != "Point":
                continue
            lon, lat = g["coordinates"][:2]
            if bb[0] <= lon <= bb[2] and bb[1] <= lat <= bb[3]:
                cs.append({"name": p.get("name") or p.get("NAME") or "", "lon": round(lon, 3), "lat": round(lat, 3), "pop": int(p.get("pop_max") or p.get("POP_MAX") or 0), "capital": bool(p.get("adm0cap") or p.get("ADM0CAP"))})
        cs.sort(key=lambda c: -c["pop"]); out["cities"] = cs[: a.cities]
    missing = [w for w in want if not any(w == h["name"].lower() or w in h["name"].lower() for h in out["highlight"])]
    if missing:
        print("AVISO: não encontrei para destacar:", ", ".join(missing), "(use o nome em inglês do Natural Earth, ex.: Brazil, California, São Paulo)")

    web = ROOT / "retro" / a.slug / "web"
    if not web.exists():
        sys.exit(f"Sem {web}: rode `python scripts/retro_new.py {a.slug}` antes.")
    mdir = web / "maps"; mdir.mkdir(exist_ok=True)
    (mdir / f"{a.id}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    allm = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in sorted(mdir.glob("*.json"))}
    (web / "maps.js").write_text("// Gerado por scripts/retro_map.py (Natural Earth, domínio público). Não edite à mão.\nexport const MAPS = " + json.dumps(allm, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    kb = (mdir / f"{a.id}.json").stat().st_size / 1024
    print(f"mapa '{a.id}': {len(out['countries'])} países, {len(out['states'])} estados, {len(out['rivers'])} rios, {len(out['lakes'])} lagos, {len(out['cities'])} cidades, destaque: {', '.join(h['name'] for h in out['highlight']) or '-'}  ({kb:.0f} KB, base {scale})")
    if out["cities"]:
        print("cidades (lon, lat):", "; ".join(f"{c['name']} ({c['lon']}, {c['lat']})" for c in out["cities"]))
    print(f"use no story.js: props: [{{ type: 'geomap', map: '{a.id}', pos: [0, 0, -4], w: 9 }}]  e  mapPoint('{a.id}', lon, lat, {{ pos: [0, 0, -4], w: 9 }})")


if __name__ == "__main__":
    main()
