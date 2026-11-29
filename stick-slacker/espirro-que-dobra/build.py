"""Gera web/story.js a partir de web/story.src.js (injeta WORDS e TOTAL de work/words.json e timing.json) e exporta work/cues.json."""
import json, subprocess, os
here = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(f"{here}/work/words.json")); T = json.load(open(f"{here}/timing.json"))["total"]
words = json.dumps([{"w": w["w"], "s": round(w["s"], 3), "e": round(w["e"], 3)} for w in W], ensure_ascii=False)
src = open(f"{here}/web/story.src.js").read().replace("/*TOTAL*/0", str(T)).replace("/*WORDS*/[]", words)
open(f"{here}/web/story.js", "w").write(src)
subprocess.run(["node", f"{here}/cues.mjs"], check=True, cwd=here)
