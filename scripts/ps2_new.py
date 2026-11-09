#!/usr/bin/env python3
"""Cria (ou atualiza) o projeto do motor ps2 de um episódio: ps2/<slug>/ a partir do kit (ps2/kit). Independente de cartoon/retro/lowpoly.

Uso: python scripts/ps2_new.py <slug> [--force] [--demo] [--update-engine]
  --demo           não exige voz: usa o story de exemplo (150 quadros) para testar o motor
  --update-engine  copia o motor atual do kit (engine/*.js) para ps2/<slug>/web/ sem tocar no story.js
Requer voice.py antes (episodes/<slug>/words.json e public/<slug>/voice.wav), exceto com --demo.
Cria ps2/<slug>/{web/, audio.py, timing.json, work/words.json, work/phrases.json}; o story.js recebe WORDS e TOTAL gerados pela voz.
"""
import json, re, shutil, sys
from common import ROOT, episode_dir, load_config

KIT = ROOT / "ps2" / "kit"


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug, force, demo, upd = sys.argv[1], "--force" in sys.argv, "--demo" in sys.argv, "--update-engine" in sys.argv
    cfg = load_config(); fps = cfg["fps"]
    dest = ROOT / "ps2" / slug; web = dest / "web"; (dest / "work").mkdir(parents=True, exist_ok=True)
    fresh = force or not web.exists()
    if fresh:
        shutil.rmtree(web, ignore_errors=True); (web / "lib").mkdir(parents=True)
        for f in (KIT / "engine").iterdir():
            if f.is_file():
                shutil.copy(f, web / f.name)
        shutil.copy(KIT / "example/demo/story.js", web / "story.js")
        shutil.copy(KIT / "template/audio.py", dest / "audio.py")
        shutil.copy(KIT / "vendor/three.module.js", web / "lib/three.module.js")
    elif upd:
        for f in (KIT / "engine").iterdir():
            if f.is_file() and f.name != "story.js":
                shutil.copy(f, web / f.name)
    if demo:
        total, words, dur = 150, [], 5.0
    else:
        wf = episode_dir(slug) / "words.json"
        if not wf.exists():
            sys.exit("Sem words.json: rode `python scripts/voice.py <slug>` antes (a voz define a duração), ou use --demo.")
        W = json.loads(wf.read_text()); dur = W["duration"]; total = round((dur + cfg["tailSeconds"]) * fps)
        words = [{"w": w["w"], "s": w["start"], "e": w["end"]} for w in W["words"]]
    phr, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[,.;:!?…][\"”')]?$", w["w"]):
            phr.append({"text": " ".join(x["w"] for x in cur), "f0": int(cur[0]["s"] * fps), "f1": int(cur[-1]["e"] * fps)}); cur = []
    if cur:
        phr.append({"text": " ".join(x["w"] for x in cur), "f0": int(cur[0]["s"] * fps), "f1": int(cur[-1]["e"] * fps)})
    (dest / "work" / "words.json").write_text(json.dumps(words, indent=1, ensure_ascii=False))
    (dest / "work" / "phrases.json").write_text(json.dumps({"duration": dur, "fps": fps, "total": total, "phrases": phr}, indent=1, ensure_ascii=False))
    (dest / "timing.json").write_text(json.dumps({"fps": fps, "total": total, "duration": dur, "voice": f"public/{slug}/voice.wav"}))
    print(("projeto criado" if fresh else "tempos atualizados (story.js preservado)") + f": {dest}")
    print(f"TOTAL = {total} quadros ({total / fps:.1f}s). WORDS vai em web/story.js (work/words.json). Frases (base dos shots):")
    for p in phr:
        print(f"  f{p['f0']:4d}-{p['f1']:4d}  {p['text']}")


if __name__ == "__main__":
    main()
