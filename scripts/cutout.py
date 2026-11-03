#!/usr/bin/env python3
"""Recorta o fundo de uma imagem baixada (vira PNG transparente para usar com kind "cutout").

Uso: python scripts/cutout.py <slug> <id>
Requer: pip install "rembg[cpu]"  (na primeira vez baixa um modelo de ~170 MB). Opcional: sem isso, use fotos com
frame "paper"/"torn" (borda de papel), que não precisam de recorte.
"""
import json, sys
from common import episode_dir, public_dir

if len(sys.argv) < 3:
    sys.exit(__doc__)
slug, aid = sys.argv[1], sys.argv[2]
try:
    from rembg import remove
    from PIL import Image
except ImportError:
    sys.exit('Falta o rembg: pip install "rembg[cpu]"')
meta_f = episode_dir(slug) / "assets.json"
meta = json.loads(meta_f.read_text(encoding="utf-8"))
src = public_dir(slug) / "assets" / meta[aid]["file"]
out = src.with_name(aid + "-cutout.png")
with Image.open(src) as im:
    res = remove(im.convert("RGBA"))
    bbox = res.getbbox()
    if bbox:
        res = res.crop(bbox)
    res.save(out)
meta[aid].update({"file": out.name, "width": res.width, "height": res.height})
meta_f.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
print("recorte salvo:", out.name, f"{res.width}x{res.height}")
