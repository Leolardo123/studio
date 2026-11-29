#!/usr/bin/env python3
"""Áudio em 3 camadas (narração / música / efeitos) para TODAS as skills.

  python scripts/audio_mix.py <slug> [--remix]     --remix: não regera música/SFX sintéticos (só aplica o mix.json; segundos)

Saídas:
  out/<slug>/audio/{voice,music,sfx}.wav   stems brutos (48 kHz mono, mesmo comprimento do vídeo)
  out/<slug>/audio/levels.json             ganhos lineares por stem (a prévia do app aplica os mesmos) + dB vs voz
  <retro|cartoon>/<slug>/mix_raw.wav  ou  out/<slug>/mix_raw.wav   a mistura que o master.py codifica
Entrada do usuário: episodes/<slug>/mix.json = {"voice":{"db":0,"mute":false},"music":{...},"sfx":{...}}  (db = ajuste sobre o padrão da skill; 0 = padrão)."""
import json, os, subprocess, sys, shutil, importlib.util
from common import ROOT, out_dir, load_episode, episode_dir

SR = 48000
MUSIC_DB = -15.0          # PADRÃO DO USUÁRIO (2026-11-21): música sempre -15 dB vs narração (RMS com gate); o "db" do mix.json ajusta por cima
MUSIC_RATIO = 10 ** (MUSIC_DB / 20)   # 0.1778
# padrão de cada skill (0 dB de ajuste = estes valores)
BASE = {"retro": {"music_ratio": MUSIC_RATIO, "sfx_ratio": 0.1778}, "cartoon": {"music_ratio": MUSIC_RATIO, "sfx_ratio": 0.1778, "weighted": False}, "ps2": {"music_ratio": MUSIC_RATIO, "sfx_ratio": 0.1778, "weighted": False}}   # cartoon: mesma medição (RMS simples) de antes


def _mixlib(engine):
    """Cada motor mixa com a cópia da lib no seu próprio kit (kit/tools/mix.py); lowpoly/explainer usam scripts/lib/mix.py."""
    p = ROOT / engine / "kit" / "tools" / "mix.py"
    if not p.exists(): p = ROOT / "scripts" / "lib" / "mix.py"
    spec = importlib.util.spec_from_file_location("kitmix", p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


def load_mix(slug):
    f = episode_dir(slug) / "mix.json"
    try: j = json.loads(f.read_text())
    except Exception: j = {}
    return {k: {"db": float((j.get(k) or {}).get("db", 0)), "mute": bool((j.get(k) or {}).get("mute", False))} for k in ("voice", "music", "sfx")}


def ff(*a):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *a], check=True)


def is_own(engine):
    return engine in ("retro", "cartoon") or (engine not in ("lowpoly", "explainer", "imported") and (ROOT / engine / "kit").is_dir())


def duration_frames(slug, engine):
    if is_own(engine):
        t = json.loads((ROOT / engine / slug / "timing.json").read_text()); return t["total"] / t["fps"]
    tl = json.loads((episode_dir(slug) / "timeline.json").read_text()); return tl["durationInFrames"] / tl["fps"]


def main():
    slug = sys.argv[1]; remix = "--remix" in sys.argv
    ep = load_episode(slug); engine = ep.get("engine") or "lowpoly"
    own = is_own(engine)
    dur = duration_frames(slug, engine)
    A = out_dir(slug) / "audio"; A.mkdir(parents=True, exist_ok=True)
    voice_src = ROOT / "public" / slug / "voice.wav"
    if not voice_src.exists(): sys.exit("Sem voz: rode python scripts/voice.py " + slug)
    ff("-i", str(voice_src), "-ac", "1", "-ar", str(SR), "-af", f"apad=whole_dur={dur:.3f}", "-t", f"{dur:.3f}", str(A / "voice.wav"))
    music_file = ep.get("music"); music_file = str(ROOT / music_file) if music_file and (ROOT / music_file).exists() else None
    if music_file:      # trilha de arquivo (uso livre): pula o silêncio inicial (ou começa em musicStart), repete até o fim do vídeo, fade de entrada e de saída
        pre = A / "music_src.wav"; st = float(ep.get("musicStart") or 0)
        head = ["-ss", f"{st:.3f}"] if st > 0 else []
        trim = "" if st > 0 else "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,"
        ff("-stream_loop", "-1", *head, "-i", music_file, "-t", f"{dur:.3f}", "-ac", "1", "-ar", str(SR), "-af", f"{trim}afade=t=in:d=0.25,afade=t=out:st={max(0, dur - 1.5):.3f}:d=1.5", str(pre))
        music_file = str(pre)
    if own:
        proj = ROOT / engine / slug
        if not (remix and (proj / "music.wav").exists() and (proj / "sfx.wav").exists()):
            env = {**os.environ, "VOICE": str(voice_src)}
            if music_file: env["MUSIC_FILE"] = music_file
            subprocess.run([sys.executable, "audio.py"], cwd=proj, env=env, check=True)
        shutil.copy(proj / "music.wav", A / "music.wav"); shutil.copy(proj / "sfx.wav", A / "sfx.wav")
        base = BASE.get(engine, BASE["ps2"]); mix_out = proj / "mix_raw.wav"; fixed = None
    else:
        if music_file: ff("-stream_loop", "-1", "-i", music_file, "-t", f"{dur:.3f}", "-ac", "1", "-ar", str(SR), "-af", f"afade=t=out:st={max(0, dur - 1.5):.3f}:d=1.5", str(A / "music.wav"))
        else: ff("-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", f"{dur:.3f}", str(A / "music.wav"))
        ff("-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=mono", "-t", f"{dur:.3f}", str(A / "sfx.wav"))      # lowpoly/Vox: ainda sem biblioteca de SFX
        base = {"music_ratio": MUSIC_RATIO, "sfx_ratio": 0.0}; fixed = float(ep["musicVolume"]) if ep.get("musicVolume") is not None else None; mix_out = out_dir(slug) / "mix_raw.wav"
    m = load_mix(slug); lib = _mixlib(engine)
    cfg = {**base, "music_fixed": fixed, "voice_db": m["voice"]["db"], "music_db": m["music"]["db"], "sfx_db": m["sfx"]["db"], "mute": [k for k in m if m[k]["mute"]]}
    voice, music, sfx = (lib.load(str(A / f"{n}.wav")) for n in ("voice", "music", "sfx"))
    mix, gains, info, N = lib.compute(voice, music, sfx, cfg)
    lib.write_wav(mix_out, mix)
    unit_cfg = {**cfg, "voice_db": 0, "music_db": 0, "sfx_db": 0, "mute": []}          # ganhos "neutros" (0 dB, sem mudo): a prévia do editor aplica o ajuste do usuário por cima
    _, unit, _, _ = lib.compute(voice, music, sfx, unit_cfg)
    json.dump({"gains": gains, "base": unit, "duration": N / SR, "engine": engine, "mix": m, **info}, open(A / "levels.json", "w"), indent=1)
    print(f"áudio ({engine}): música {info['music_db_vs_voice']:+.1f} dB, efeitos {info['sfx_db_vs_voice']:+.1f} dB vs narração -> {mix_out}")


if __name__ == "__main__":
    main()
