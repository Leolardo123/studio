"""Gera web/story.js a partir de work/{head,hud,shots}.part.js + work/words.json (marca os termos-chave em amarelo)."""
import json, pathlib
H = pathlib.Path(__file__).resolve().parent
W = json.load(open(H / "words.json")); T = json.load(open(H.parent / "timing.json"))["total"]
KEY = {467, 485, 506, 901, 914, 961, 994, 1468, 1527, 1600, 236, 1728, 2099, 2116, 2459, 2476, 2689, 2707, 3006}
out = []
for w in W:
    d = {"w": w["w"], "s": w["s"], "e": w["e"]}
    if round(w["s"] * 30) in KEY: d["k"] = True
    out.append(d)
src = "".join((H / f).read_text() for f in ("head.part.js", "hud.part.js", "shots.part.js"))
(H / "story.src.js").write_text(src)
src = src.replace("/*TOTAL*/0", str(T)).replace("/*WORDS*/[]", json.dumps(out, ensure_ascii=False))
(H.parent / "web" / "story.js").write_text(src)
print("story.js:", len(out), "palavras,", sum(1 for x in out if x.get("k")), "termos-chave, TOTAL", T)
