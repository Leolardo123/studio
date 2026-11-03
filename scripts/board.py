#!/usr/bin/env python3
"""Monta out/<slug>/storyboard.jpg: um still legendado por shot (requer Pillow)."""
import json, sys
from PIL import Image, ImageDraw
from common import load_config, load_episode, out_dir, episode_dir


def main():
    slug = sys.argv[1]
    ep, tl = load_episode(slug), json.loads((episode_dir(slug) / "timeline.json").read_text())
    board = out_dir(slug) / "board"
    cells = []
    for s in tl["shots"]:
        f = board / f"{s['id']}.jpg"
        if f.exists():
            note = next((x.get("note", "") for x in ep["shots"] if x["id"] == s["id"]), "")
            cells.append((Image.open(f).convert("RGB"), f"{s['id']}  {s['from']/tl['fps']:.1f}s  {note}"))
    if not cells:
        sys.exit("Nenhum still em out/<slug>/board: rode node scripts/stills.mjs <slug>")
    tw = 360
    th = int(tw * cells[0][0].height / cells[0][0].width)
    cols = min(len(cells), 6 if tl["width"] > tl["height"] else 6)
    rows = (len(cells) + cols - 1) // cols
    cap = 54
    sheet = Image.new("RGB", (cols * tw, rows * (th + cap)), (18, 18, 24))
    d = ImageDraw.Draw(sheet)
    for i, (im, label) in enumerate(cells):
        x, y = (i % cols) * tw, (i // cols) * (th + cap)
        sheet.paste(im.resize((tw, th)), (x, y))
        d.text((x + 6, y + th + 4), label[:60], fill=(235, 235, 235))
    out = out_dir(slug) / "storyboard.jpg"
    sheet.save(out, quality=88)
    print("storyboard:", out)


if __name__ == "__main__":
    main()
