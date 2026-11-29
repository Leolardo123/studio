"""Gera web/story.js a partir de work/story.src.js + work/words.json (marca os termos-chave em amarelo)."""
import json, pathlib, re
H = pathlib.Path(__file__).resolve().parent
W = json.load(open(H / "words.json")); T = json.load(open(H.parent / "timing.json"))["total"]
KEYS = {"amador", "ionosfera", "satélites", "gps", "órbita", "genéticas", "solar"}
out = []
for i, w in enumerate(W):
    d = {"w": w["w"], "s": w["s"], "e": w["e"]}
    base = re.sub(r"[.,;:!?…]+$", "", w["w"]).lower()
    nxt = re.sub(r"[.,;:!?…]+$", "", W[i + 1]["w"]).lower() if i + 1 < len(W) else ""
    if base in KEYS or (base == "rádio" and nxt == "amador") or (base == "painel" and nxt == "solar"):
        d["k"] = True
    out.append(d)
src = (H / "story.src.js").read_text()
src = src.replace("/*TOTAL*/0", str(T)).replace("/*WORDS*/[]", json.dumps(out, ensure_ascii=False))
(H.parent / "web" / "story.js").write_text(src)
print("story.js:", len(out), "palavras,", sum(1 for x in out if x.get("k")), "termos-chave, TOTAL", T)
