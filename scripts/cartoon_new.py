#!/usr/bin/env python3
"""Cria (ou atualiza) o projeto de cartoon de um episódio: cartoon/<slug>/ a partir do kit (cartoon/kit).

Uso: python scripts/cartoon_new.py <slug> [--force] [--style 70]
--style 70 (ou "look": "70s" no episode.json, skill cartoon-anos-70) liga o filtro de filme anos 70 (`export const FILM` no story.js).
Requer que voice.py já tenha rodado (episodes/<slug>/words.json e public/<slug>/voice.wav).
Cria cartoon/<slug>/{web/, audio.py, timing.json, work/words.json, work/phrases.json}.
Sem --force, se web/ já existe só atualiza timing.json e work/*.json (o story.js e o mundo não são sobrescritos).
"""
import json, re, shutil, subprocess, sys
from common import ROOT, episode_dir, load_config, load_episode

KIT = ROOT / "cartoon" / "kit"


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug, force = sys.argv[1], "--force" in sys.argv
    cfg, ep = load_config(), load_episode(slug)
    wf = episode_dir(slug) / "words.json"
    if not wf.exists():
        sys.exit("Sem words.json: rode `python scripts/voice.py <slug>` antes (a voz define a duração).")
    W = json.loads(wf.read_text())
    fps = cfg["fps"]
    total = round((W["duration"] + cfg["tailSeconds"]) * fps)
    dest = ROOT / "cartoon" / slug
    web = dest / "web"
    (dest / "work").mkdir(parents=True, exist_ok=True)
    look70 = ("--style" in sys.argv and sys.argv[sys.argv.index("--style") + 1:][:1] == ["70"]) or ep.get("look") == "70s"
    fresh = force or not web.exists()
    if fresh:
        shutil.rmtree(web, ignore_errors=True)
        (web / "lib").mkdir(parents=True)
        for f in (KIT / "engine").iterdir():
            if f.is_file():
                shutil.copy(f, web / f.name)
        shutil.copy(KIT / "example/soldier/story.js", web / "story.js")
        if look70:
            with open(web / "story.js", "a") as fh:
                fh.write("\n// Look filme anos 70 (skill cartoon-anos-70): MANTENHA esta linha ao reescrever o story.js. Knobs: grain, weave (px), vig, warm, fade, dust (0-1).\nexport const FILM = { on: true, grain: 0.05, weave: 0.4, vig: 0.2, warm: 0.5, fade: 0.5, dust: 0.5 };\n")
        shutil.copy(KIT / "template/audio.py", dest / "audio.py")
        shutil.copy(KIT / "vendor/three.module.js", web / "lib/three.module.js")
        js = subprocess.run(["node", "-e", "const m=require('node:module'),fs=require('fs');process.stdout.write(m.stripTypeScriptTypes(fs.readFileSync(process.argv[1],'utf8'),{mode:'transform'}))", str(KIT / "vendor/toon.ts")],
                            capture_output=True, text=True)
        if js.returncode != 0:
            sys.exit("Falha ao remover tipos de toon.ts (precisa de Node 22.6+): " + js.stderr[:300])
        (web / "toonbase.js").write_text(js.stdout)
        (web / "toon.js").write_text(js.stdout + "\n" + (web / "roman.js").read_text())
    words = [{"w": w["w"], "s": w["start"], "e": w["end"]} for w in W["words"]]
    phr, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[,.;:!?…][\"”')]?$", w["w"]):
            phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"], "f0": int(cur[0]["s"] * fps), "f1": int(cur[-1]["e"] * fps)})
            cur = []
    if cur:
        phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"], "f0": int(cur[0]["s"] * fps), "f1": int(cur[-1]["e"] * fps)})
    (dest / "work" / "words.json").write_text(json.dumps(words, indent=1, ensure_ascii=False))
    (dest / "work" / "phrases.json").write_text(json.dumps({"duration": W["duration"], "fps": fps, "total": total, "phrases": phr}, indent=1, ensure_ascii=False))
    (dest / "timing.json").write_text(json.dumps({"fps": fps, "total": total, "duration": W["duration"], "voice": f"public/{slug}/voice.wav"}))
    print(("projeto criado" if fresh else "tempos atualizados (story.js preservado)") + f": {dest}")
    print(f"TOTAL = {total} quadros ({total / fps:.1f}s). Frases (use como base dos shots):")
    for p in phr:
        print(f"  f{p['f0']:4d}-{p['f1']:4d}  {p['text']}")
    subprocess.run(["node", "scripts/scenes_index.mjs", slug], cwd=ROOT, capture_output=True)   # painel Cenas do app
    if fresh:
        print("Próximo: reescreva web/story.js (SHOTS, TOTAL, câmeras, atores), o mundo em web/main.js e audio.py (cue table).")


if __name__ == "__main__":
    main()
