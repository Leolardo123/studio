#!/usr/bin/env python3
"""Motores próprios criados pela engenharia reversa (um por skill, totalmente isolados de lowpoly/cartoon/retro e entre si).

Uso: python scripts/engine_new.py <engine> --init                     cria <engine>/kit/ a partir de engine-starter/ (neutro; a skill reescreve)
     python scripts/engine_new.py <engine> --check                    verifica o isolamento do kit (sem import/leitura de outro motor nem da bible)
     python scripts/engine_new.py <engine> <slug> [--force] [--demo] [--update-engine] [--character <id>]
  --character <id> copia library/models/<id>/character.js (personagem do canal, criado no Ateliê) para <engine>/<slug>/web/character.js
  --demo           não exige voz: usa o story de exemplo (150 quadros) para testar o motor
  --update-engine  copia o motor atual do kit (engine/*.js) para <engine>/<slug>/web/ sem tocar no story.js
Requer voice.py antes (episodes/<slug>/words.json e public/<slug>/voice.wav), exceto com --demo.
Cria <engine>/<slug>/{web/, audio.py, timing.json, work/words.json, work/phrases.json}; o story.js recebe WORDS e TOTAL gerados pela voz.
"""
import json, re, shutil, sys
from common import ROOT, episode_dir, load_config

RESERVED = {"lowpoly", "explainer", "cartoon", "cartoon70", "retro", "bible", "episodes", "out", "public", "src", "scripts", "engine-starter", "node_modules", "tools", "thumbs"}


def init(engine):
    kit = ROOT / engine / "kit"
    if kit.exists():
        sys.exit(f"{kit} já existe (o motor é desta skill; edite-o em vez de recriar).")
    st = ROOT / "engine-starter"
    shutil.copytree(st / "engine", kit / "engine"); shutil.copytree(st / "example", kit / "example"); shutil.copytree(st / "template", kit / "template"); shutil.copytree(st / "vendor", kit / "vendor")
    (kit / "assets").mkdir(); (kit / "README.md").write_text(f"# Motor {engine} (kit)\n\nIsolado: nada aqui lê studio/bible nem outro motor. Modelos, texturas, animações, efeitos, áudio e fotos de referência desta skill ficam só aqui (assets/ para arquivos).\n")
    print("motor criado:", kit)


def check(engine):
    bad, others = [], [d.name for d in ROOT.iterdir() if d.is_dir() and d.name != engine and (d / "kit").exists()] + ["bible"]
    for f in (ROOT / engine / "kit").rglob("*"):
        if f.is_file() and f.suffix in (".js", ".mjs", ".py", ".html") and "vendor" not in f.parts:
            txt = f.read_text(errors="ignore")
            for o in others:
                if re.search(r"(\.\./|/|\"|')" + re.escape(o) + r"/(kit|[a-z-]+\.json|web)", txt):
                    bad.append(f"{f.relative_to(ROOT)} referencia '{o}'")
    print("\n".join(bad) if bad else "isolamento ok"); sys.exit(1 if bad else 0)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    engine, slug = sys.argv[1], sys.argv[2]
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", engine) or engine in RESERVED:
        sys.exit(f"nome de motor inválido ou reservado: {engine}")
    if slug == "--init":
        return init(engine)
    if slug == "--check":
        return check(engine)
    KIT = ROOT / engine / "kit"
    if not KIT.exists():
        sys.exit(f"Sem {KIT}: rode python scripts/engine_new.py {engine} --init")
    force, demo, upd = "--force" in sys.argv, "--demo" in sys.argv, "--update-engine" in sys.argv
    cfg = load_config(); fps = cfg["fps"]
    dest = ROOT / engine / slug; web = dest / "web"; (dest / "work").mkdir(parents=True, exist_ok=True)
    fresh = force or not web.exists()
    if fresh:
        shutil.rmtree(web, ignore_errors=True); (web / "lib").mkdir(parents=True)
        for f in (KIT / "engine").iterdir():
            if f.is_file():
                shutil.copy(f, web / f.name)
        if (KIT / "assets").exists():
            shutil.copytree(KIT / "assets", web / "assets", dirs_exist_ok=True)
        shutil.copy(KIT / "example/demo/story.js", web / "story.js")
        shutil.copy(KIT / "template/audio.py", dest / "audio.py")
        shutil.copy(KIT / "vendor/three.module.js", web / "lib/three.module.js")
    elif upd:
        for f in (KIT / "engine").iterdir():
            if f.is_file() and f.name != "story.js":
                shutil.copy(f, web / f.name)
        if (KIT / "assets").exists():
            shutil.copytree(KIT / "assets", web / "assets", dirs_exist_ok=True)
    if "--character" in sys.argv:
        cid = sys.argv[sys.argv.index("--character") + 1] if sys.argv.index("--character") + 1 < len(sys.argv) else ""
        src = ROOT / "library" / "models" / cid / "character.js"
        if not re.fullmatch(r"[\w.-]+", cid) or not src.exists():
            sys.exit(f"Personagem não encontrado: {src}")
        shutil.copy(src, web / "character.js"); print("personagem do canal:", web / "character.js")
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
