#!/usr/bin/env python3
"""Folha de contato de stills (ordem numérica do tempo no nome). Uso: python tools/contact.py <saida.jpg> <arquivos...> [--cols 4] [--w 480]"""
import re, sys
from PIL import Image, ImageDraw
a = [x for x in sys.argv[1:] if not x.startswith("--")]
cols = int(sys.argv[sys.argv.index("--cols") + 1]) if "--cols" in sys.argv else 4
W = int(sys.argv[sys.argv.index("--w") + 1]) if "--w" in sys.argv else 480
for k in ("--cols", "--w"):
    if k in sys.argv: a.remove(sys.argv[sys.argv.index(k) + 1])
out, files = a[0], sorted(a[1:], key=lambda f: float((re.findall(r"(\d+(?:\.\d+)?)\.(?:jpg|png)$", f) or ["0"])[0]))
ims = [Image.open(f).convert("RGB") for f in files]
h = int(W * ims[0].height / ims[0].width)
sheet = Image.new("RGB", (cols * (W + 4), -(-len(ims) // cols) * (h + 4)), (0, 0, 0)); d = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * (W + 4), (i // cols) * (h + 4)
    sheet.paste(im.resize((W, h)), (x, y))
    lab = re.findall(r"(\d+(?:\.\d+)?)\.(?:jpg|png)$", f); d.rectangle([x, y, x + 70, y + 18], fill=(0, 0, 0)); d.text((x + 4, y + 3), (lab[0] + "s") if lab else str(i), fill=(255, 220, 80))
sheet.save(out, quality=86); print(out)
