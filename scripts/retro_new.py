#!/usr/bin/env python3
"""Cria (ou atualiza) o projeto retro-crt-short de um episódio: retro/<slug>/ a partir do kit (retro/kit).

Uso: python scripts/retro_new.py <slug> [--force] [--update-engine]
  --update-engine: copia o motor atual do kit (engine/*.js) para retro/<slug>/web/ sem tocar no story.js (traz props/personagens/bugfixes novos para um episódio antigo)
Requer que voice.py já tenha rodado (episodes/<slug>/words.json e public/<slug>/voice.wav).
Cria retro/<slug>/{web/, audio.py, timing.json, work/words.json, work/phrases.json}.
Sem --force, se web/ já existe só atualiza timing.json e work/*.json (o story.js e o mundo não são sobrescritos).
"""
import json, re, shutil, subprocess, sys
from common import ROOT, episode_dir, load_config, load_episode

KIT = ROOT / "retro" / "kit"


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug, force, upd = sys.argv[1], "--force" in sys.argv, "--update-engine" in sys.argv
    cfg, ep = load_config(), load_episode(slug)
    wf = episode_dir(slug) / "words.json"
    if not wf.exists():
        sys.exit("Sem words.json: rode `python scripts/voice.py <slug>` antes (a voz define a duração).")
    W = json.loads(wf.read_text())
    fps = cfg["fps"]
    total = round((W["duration"] + cfg["tailSeconds"]) * fps)
    dest = ROOT / "retro" / slug
    web = dest / "web"
    (dest / "work").mkdir(parents=True, exist_ok=True)
    fresh = force or not web.exists()
    if fresh:
        shutil.rmtree(web, ignore_errors=True)
        (web / "lib").mkdir(parents=True)
        for f in (KIT / "engine").iterdir():
            if f.is_file():
                shutil.copy(f, web / f.name)
        shutil.copy(KIT / "example/demo/story.js", web / "story.js")
        shutil.copy(KIT / "template/audio.py", dest / "audio.py")
        shutil.copy(KIT / "vendor/three.module.js", web / "lib/three.module.js")
    if upd and web.exists():
        # Os arquivos do motor dentro de web/ podem ter sido alterados à mão ou pela IA (props/personagens do episódio).
        # Antes de sobrescrever, guarda os que mudam em web/.engine-backup/<data>/ e avisa quais foram.
        import datetime
        bak = web / ".engine-backup" / datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
        changed = []
        for f in (KIT / "engine").iterdir():
            if not f.is_file() or f.name in ("story.js", "bible.js", "maps.js"):   # story.js é do episódio; bible.js e maps.js (retro_map.py) são gerados
                continue
            dst = web / f.name
            if dst.exists() and dst.read_bytes() != f.read_bytes():
                bak.mkdir(parents=True, exist_ok=True)
                shutil.copy(dst, bak / f.name)
                changed.append(f.name)
            shutil.copy(f, dst)
        print("motor atualizado em", web)
        if changed:
            print("  substituídos (cópia em %s): %s" % (bak.relative_to(ROOT), ", ".join(changed)))
            print("  se algum tinha código só do episódio (props/personagens próprios), recupere-o da cópia e mova para MODELS/CHARS no story.js ou para o kit.")
    try:   # modelos da bible (aba Assets) disponíveis no episódio: web/bible.js
        subprocess.run(["node", "scripts/retro_bible.mjs", "build", slug], cwd=ROOT, capture_output=True, timeout=60)
    except Exception:
        pass
    words = [{"w": w["w"], "s": w["start"], "e": w["end"]} for w in W["words"]]
    phr, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[,.;:!?…][\"”')]?$", w["w"]):
            phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"], "f0": int(cur[0]["s"] * fps), "f1": int(cur[-1]["e"] * fps)})
            cur = []
    if cur:
        phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"], "f0": int(cur[0]["s"] * fps), "f1": int(cur[-1]["e"] * fps)})
    if web.exists():   # legendas do motor retro (engine/captions.js lê ./words.js)
        (web / "words.js").write_text("// Gerado por scripts/retro_new.py a partir de words.json. Não edite à mão.\nexport const WORDS = " + json.dumps(words, ensure_ascii=False) + ";\n")
    (dest / "work" / "words.json").write_text(json.dumps(words, indent=1, ensure_ascii=False))
    (dest / "work" / "phrases.json").write_text(json.dumps({"duration": W["duration"], "fps": fps, "total": total, "phrases": phr}, indent=1, ensure_ascii=False))
    (dest / "timing.json").write_text(json.dumps({"fps": fps, "total": total, "duration": W["duration"], "voice": f"public/{slug}/voice.wav"}))
    print(("projeto criado" if fresh else "tempos atualizados (story.js preservado)") + f": {dest}")
    print(f"TOTAL = {total} quadros ({total / fps:.1f}s). Frases (use como base dos shots):")
    for p in phr:
        print(f"  f{p['f0']:4d}-{p['f1']:4d}  {p['text']}")
    subprocess.run(["node", "scripts/scenes_index.mjs", slug], cwd=ROOT, capture_output=True)   # painel Cenas do app
    if fresh:
        print("Próximo: reescreva web/story.js (SHOTS, TOTAL, CHARS, câmeras, atores, faces, transições, HUD) e a cue table do audio.py.")


if __name__ == "__main__":
    main()
