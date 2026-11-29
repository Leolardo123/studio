#!/usr/bin/env python3
"""Vídeo de exemplo (≈30 s, 3 cenas, SEM voz, só efeitos sonoros) de uma skill de ESTILO, mostrado no app em "Ver exemplo".

Uso: python scripts/exemplo_estilo.py <skill-id> [--only-audio] [--draft]
Entrada (na pasta da skill):  exemplo/preview.story.js  story.js do motor da skill (TOTAL, SHOTS, HUD…)
                              exemplo/preview.sfx.py    tabela de SFX: roda depois do template/audio.py do PRÓPRIO kit
                                                         (usa as funções dele: place, whoosh, tick…) e deve preencher `sfx`
Saída:                        exemplo/preview.mp4       (H.264 + AAC, áudio normalizado a −16 LUFS)
Motores com kit/ (engine_new.py, e o retro): o projeto temporário fica em <engine>/_exemplo/ — cada skill usa só o próprio motor.
retro: legendas opcionais em exemplo/preview.words.js (export const WORDS = [{ w, s, e }]).
"""
import json, re, shutil, subprocess, sys
from pathlib import Path
from common import ROOT

SKILLS = ROOT.parent / "skills"


def meta(skill):
    txt = (SKILLS / skill / "SKILL.md").read_text()
    m = re.search(r"^engine:\s*\"?([\w-]+)", txt, re.M)
    return m.group(1) if m else ""


def total_of(story):
    m = re.search(r"export const TOTAL\s*=\s*(\d+)", story.read_text())
    return int(m.group(1)) if m else 900


def build_audio(proj, ex, template):
    """template/audio.py do kit + tabela de SFX do exemplo → proj/sfx_preview.wav (sem voz, sem música)."""
    code = template.read_text() + "\n\n# ---------------- exemplo da skill (sem voz, sem música) ----------------\n" \
        + "sfx = np.zeros(N, np.float32)\n" + (ex / "preview.sfx.py").read_text() + "\nsave('sfx_preview.wav', sfx)\n"
    (proj / "_preview_audio.py").write_text(code)
    subprocess.run([sys.executable, "_preview_audio.py"], cwd=proj, check=True, stdout=subprocess.DEVNULL)
    return proj / "sfx_preview.wav"


def encode(frames_pattern, wav, out, fps=30, draft=False):
    out.parent.mkdir(parents=True, exist_ok=True)
    vf = ["-vf", "scale='if(gt(iw,ih),960,540)':-2" if draft else "scale='if(gt(iw,ih),1280,720)':-2"]   # prévia leve para o app (retrato ou paisagem)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(frames_pattern), "-i", str(wav),
                    "-map", "0:v:0", "-map", "1:a:0", *vf, "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-pix_fmt", "yuv420p",
                    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", str(out)], check=True)
    print("ok:", out)


def setup_retro(proj, ex):
    """retro-crt-short (motor retro, sem engine_new.py): copia o kit para retro/_exemplo/web e as legendas de exemplo/preview.words.js."""
    kit = ROOT / "retro" / "kit"; web = proj / "web"
    shutil.rmtree(web, ignore_errors=True); (web / "lib").mkdir(parents=True)
    for f in (kit / "engine").iterdir():
        if f.is_file(): shutil.copy(f, web / f.name)
    shutil.copy(kit / "vendor" / "three.module.js", web / "lib" / "three.module.js")
    if (ex / "preview.words.js").exists(): shutil.copy(ex / "preview.words.js", web / "words.js")


def kit_engine(skill, engine, ex, only_audio, draft):
    proj = ROOT / engine / "_exemplo"
    if engine == "retro":
        setup_retro(proj, ex)
    else:
        subprocess.run([sys.executable, "scripts/engine_new.py", engine, "_exemplo", "--demo", "--force"], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    shutil.copy(ex / "preview.story.js", proj / "web" / "story.js")
    total = total_of(ex / "preview.story.js")
    (proj / "timing.json").write_text(json.dumps({"fps": 30, "total": total, "duration": total / 30}))
    wav = build_audio(proj, ex, ROOT / engine / "kit" / "template" / "audio.py")
    if only_audio:
        return print("áudio:", wav)
    frames = proj / "frames"; shutil.rmtree(frames, ignore_errors=True)
    drv = ["node", "scripts/cartoon_render.mjs", "_exemplo"] if engine == "retro" else ["node", "scripts/engine_render.mjs", engine, "_exemplo"]
    subprocess.run(drv + ["frames", f"0-{total - 1}", "--out", str(frames), "--q", "0.92"], cwd=ROOT, check=True)
    encode(frames / "f%05d.jpg", wav, ex / "preview.mp4", draft=draft)
    shutil.rmtree(proj, ignore_errors=True)   # projeto temporário: não deve aparecer como episódio


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    skill = sys.argv[1]; ex = SKILLS / skill / "exemplo"
    if not (ex / "preview.story.js").exists() and not (ex / "preview.sh").exists():
        sys.exit(f"Sem {ex}/preview.story.js")
    only_audio, draft = "--only-audio" in sys.argv, "--draft" in sys.argv
    if (ex / "preview.sh").exists():   # skills com pipeline próprio (sem kit/ do engine_new): o script gera exemplo/preview.mp4
        return subprocess.run(["bash", str(ex / "preview.sh")], cwd=ROOT, check=True)
    engine = meta(skill)
    if not (ROOT / engine / "kit" / "template" / "audio.py").exists():
        sys.exit(f"Motor {engine} sem kit/template/audio.py: use exemplo/preview.sh")
    kit_engine(skill, engine, ex, only_audio, draft)


if __name__ == "__main__":
    main()
