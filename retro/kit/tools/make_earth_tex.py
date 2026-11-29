#!/usr/bin/env python3
"""Gera engine/earthmap.js: mapa-múndi em pixel art (equiretangular 512x256) a partir do Natural Earth (domínio público,
cache em studio/tools/geo), com oceano em 3 tons, costa rasa, biomas por latitude, desertos, florestas tropicais, gelo e nuvens.
Uso (de studio/): python3 retro/kit/tools/make_earth_tex.py"""
import json, math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
ROOT = Path(__file__).resolve().parents[3]
W, H = 512, 256
PAL = ['#14306e', '#1d4a9a', '#2c66c4', '#4a90dc',          # 0-3 oceano fundo/médio/raso/costa
       '#f4f8ff', '#cfdcf0',                                  # 4-5 gelo
       '#7a8a6a', '#5c7a52',                                  # 6-7 tundra
       '#2a5e32', '#3a7a3c',                                  # 8-9 floresta boreal
       '#4f9a44', '#6cb452',                                  # 10-11 temperado
       '#1f6e2e', '#2e8a36',                                  # 12-13 tropical úmido
       '#d6b46a', '#b88c4a']                                  # 14-15 deserto
ll = lambda lon, lat: ((lon + 180) / 360 * W, (90 - lat) / 180 * H)
land = Image.new('L', (W, H), 0); d = ImageDraw.Draw(land); green = Image.new('L', (W, H), 0); dg = ImageDraw.Draw(green)
gj = json.load(open(ROOT / 'tools/geo/ne_50m_admin_0_countries.geojson'))
for ft in gj['features']:
    g = ft['geometry']; polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    isg = ft['properties'].get('NAME') == 'Greenland'
    for poly in polys:
        ring = [ll(x, y) for x, y in poly[0]]
        if len(ring) > 2: d.polygon(ring, fill=255);  (dg.polygon(ring, fill=255) if isg else None)
lk = ROOT / 'tools/geo/ne_50m_lakes.geojson'
if lk.exists():
    for ft in json.load(open(lk))['features']:
        g = ft['geometry']; polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for poly in polys:
            ring = [ll(x, y) for x, y in poly[0]]
            if len(ring) > 2: d.polygon(ring, fill=0)
coast = land.filter(ImageFilter.MaxFilter(3)); coast2 = land.filter(ImageFilter.GaussianBlur(4)).point(lambda v: 255 if v > 40 else 0)
L, C1, C2, GL = land.load(), coast.load(), coast2.load(), green.load()
DES = [(8, 23, 26, 8), (47, 22, 13, 9), (62, 30, 9, 5), (88, 40, 13, 4), (104, 43, 10, 4), (132, -25, 13, 6), (19, -24, 6, 5), (-111, 31, 7, 6), (-70, -23, 2.5, 6), (-68, -45, 3, 5)]
RAIN = [(-62, -5, 15, 9), (20, 0, 10, 6), (115, 0, 22, 8), (-85, 13, 7, 5)]
inbox = (lambda B, lon, lat, n=0: any(((lon - a) / rx) ** 2 + ((lat - b) / ry) ** 2 + n * 0.45 < 1 for a, b, rx, ry in B))
random.seed(7)
def noise(x, y, s):  # ruído suave barato (soma de senos) para manchas e nuvens
    return (math.sin(x * 0.09 * s + 1.3) * math.cos(y * 0.13 * s + 0.7) + math.sin((x + y) * 0.05 * s + 2.1) + math.sin(x * 0.031 * s - y * 0.07 * s)) / 3
B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
dith = lambda v, x, y: v * 16 > B4[y % 4][x % 4]
px = []
for y in range(H):
    lat = 90 - (y + 0.5) / H * 180
    for x in range(W):
        lon = (x + 0.5) / W * 360 - 180; n = noise(x, y, 1); n2 = noise(x * 1.7 + 40, y * 1.7, 1)
        if L[x, y] > 127:
            if lat < -60 or GL[x, y] > 127 or lat > 80: c = 4 if dith(0.6 + n * 0.3, x, y) else 5
            elif inbox(DES, lon, lat, n2): c = 14 if dith(0.55 + n * 0.4, x, y) else 15
            elif abs(lat) + n * 4 > 62: c = 6 if dith(0.5 + n * 0.5, x, y) else 7
            elif abs(lat) + n * 5 > 48: c = 8 if dith(0.5 + n * 0.5, x, y) else 9
            elif abs(lat) + n2 * 5 < 18 or inbox(RAIN, lon, lat, n): c = 12 if dith(0.5 + n * 0.5, x, y) else 13
            else: c = 10 if dith(0.55 + n * 0.45, x, y) else 11
            if abs(lat) > 40 and abs(lat) < 62 and n2 > 0.55: c = 4 if lat > 0 and dith(0.3, x, y) else c   # neve nas montanhas
        else:
            if lat > 78 or lat < -68: c = 4 if dith(0.7 + n * 0.3, x, y) else 5
            elif C1[x, y] > 127: c = 3
            elif C2[x, y] > 127: c = 2
            else: c = 1 if dith(0.55 + n * 0.35, x, y) else 0
        cl = noise(x * 0.8 + 100, y * 1.6, 1.3) + 0.35 * math.cos(math.radians(lat) * 3) * 0 + (0.25 if 40 < abs(lat) < 65 or abs(lat) < 8 else 0)
        if cl > 0.62 and dith(min(1, (cl - 0.62) * 3), x, y): c = 4
        px.append(c)
import base64
packed = bytes((px[k] << 4) | px[k + 1] for k in range(0, len(px), 2))
js = '// Gerado por retro/kit/tools/make_earth_tex.py (Natural Earth, domínio público). Mapa-múndi equiretangular em pixel art.\n'
js += 'export const EARTH = { w: %d, h: %d, pal: %s, b64: "%s" };\n' % (W, H, json.dumps(PAL), base64.b64encode(packed).decode())
(ROOT / 'retro/kit/engine/earthmap.js').write_text(js)
img = Image.new('RGB', (W, H)); img.putdata([tuple(int(PAL[c][k:k + 2], 16) for k in (1, 3, 5)) for c in px]); img.save(ROOT / 'retro/kit/tools/earth_preview.png')
print('earthmap.js', len(js) // 1024, 'KB')
