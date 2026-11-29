#!/usr/bin/env python3
"""Narração → audio/voice.wav + words.json (tempo de cada palavra DO ROTEIRO), base de todo o timing.

Uso (cwd = studio/doc-parallax/, .venv/bin/python):
  python tools/voice.py <slug> --audio <arquivo>          áudio próprio (gravado/gerado por fora)
  python tools/voice.py <slug> --tts [--profile <id>]     gera pelo perfil de voz do app (studio/scripts/tts_say.py; VoiceStudio aberto)
  python tools/voice.py <slug>                            reusa audio/raw.* já presente
  python tools/voice.py <slug> --index                    só imprime as palavras numeradas (para planejar as cenas)
Saídas: audio/voice.wav (48 kHz mono, silêncio das pontas aparado), words.json [{i, w, start, end}], words.txt (índices por frase).
As palavras são as do script.txt (linhas com # ignoradas); o faster-whisper só dá os tempos (alinhamento por difflib,
acentos e caixa ignorados; palavras não ouvidas são interpoladas entre as vizinhas).
Modelo: deepdml/faster-whisper-large-v3-turbo-ct2 (cache do Hugging Face), CPU int8. Idioma: "lang" do project.json.
"""
import difflib, json, re, shutil, subprocess, sys, unicodedata
from pathlib import Path

E = Path(__file__).resolve().parents[1]
STUDIO = E.parent
MODEL = "deepdml/faster-whisper-large-v3-turbo-ct2"
AUDIO_EXT = (".wav", ".mp3", ".m4a", ".ogg", ".flac", ".opus", ".aac", ".webm", ".mp4")


def fold(w):
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", w.lower()).encode("ascii", "ignore").decode())


def script_words(p):
    txt = "\n".join(l for l in (p / "script.txt").read_text(encoding="utf-8").splitlines() if l.strip() and not l.lstrip().startswith("#"))
    return txt, [w for w in re.split(r"\s+", txt) if fold(w) or re.search(r"\d", w)]


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else default


def write_index(p, words):
    lines, cur, t0 = [], [], 0.0
    for w in words:
        if not cur: t0 = w["start"]
        cur.append(f"[{w['i']}]{w['w']}")
        if re.search(r"[.!?…:]$", w["w"]): lines.append(f"{t0:7.2f}s  " + " ".join(cur)); cur = []
    if cur: lines.append(f"{t0:7.2f}s  " + " ".join(cur))
    (p / "words.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return lines


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--") and x not in (opt("--audio"), opt("--profile"))]
    if len(a) != 1:
        sys.exit(__doc__)
    p = E / "projects" / a[0]; ad = p / "audio"; ad.mkdir(exist_ok=True)
    if "--index" in sys.argv:
        print("\n".join(write_index(p, json.loads((p / "words.json").read_text())))); return
    txt, sw = script_words(p)
    if len(sw) < 3:
        sys.exit("script.txt vazio: escreva o roteiro antes")
    if opt("--audio"):
        src = Path(opt("--audio")).expanduser()
        if not src.exists(): sys.exit(f"áudio não existe: {src}")
        for f in ad.glob("raw.*"): f.unlink()
        raw = ad / ("raw" + src.suffix.lower()); shutil.copyfile(src, raw)
    elif "--tts" in sys.argv:
        tf = ad / "narracao.txt"; tf.write_text(txt, encoding="utf-8")
        cmd = [str(STUDIO / ".venv" / "bin" / "python"), "scripts/tts_say.py", str(tf), str(ad / "raw.wav")] + (["--profile", opt("--profile")] if opt("--profile") else [])
        r = subprocess.run(cmd, cwd=STUDIO, capture_output=True, text=True)
        print(r.stdout.strip()[-400:], r.stderr.strip()[-600:])
        if r.returncode: sys.exit("TTS falhou: abra o VoiceStudio ou envie o áudio (--audio). Não troque de voz/provedor.")
        raw = ad / "raw.wav"
    else:
        c = [f for f in ad.glob("raw.*") if f.suffix.lower() in AUDIO_EXT]
        if not c: sys.exit("sem áudio: use --audio <arquivo> ou --tts")
        raw = c[0]
    wav = ad / "voice.wav"
    # 48 kHz mono, apara silêncio das pontas (deixa 0,15 s)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-ac", "1", "-ar", "48000", "-af",
                    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.25,areverse",
                    str(wav)], check=True)
    pj = json.loads((p / "project.json").read_text())
    from faster_whisper import WhisperModel
    print(f"transcrevendo ({MODEL}, cpu)…", flush=True)
    m = WhisperModel(MODEL, device="cpu", compute_type="int8")
    # decodifica com ffmpeg (as versões novas do PyAV quebram o carregador de arquivo do faster-whisper)
    import numpy as np
    pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(wav), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout, np.float32).copy()
    segs, info = m.transcribe(pcm, language=(pj.get("lang") or None), word_timestamps=True, vad_filter=False, beam_size=5)
    heard = [{"w": w.word.strip(), "s": float(w.start), "e": float(w.end)} for s in segs for w in (s.words or []) if fold(w.word)]
    A, B = [fold(w) for w in sw], [fold(h["w"]) for h in heard]
    times = [None] * len(sw)
    for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            h = heard[blk.b + k]; times[blk.a + k] = (h["s"], h["e"])
    matched = sum(1 for t in times if t)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)], capture_output=True, text=True).stdout or 0)
    # interpola as não ouvidas
    k = 0
    while k < len(times):
        if times[k] is None:
            j = k
            while j < len(times) and times[j] is None: j += 1
            t0 = times[k - 1][1] if k > 0 else 0.0
            t1 = times[j][0] if j < len(times) else dur
            n = j - k
            for q in range(n): times[k + q] = (t0 + (t1 - t0) * q / n, t0 + (t1 - t0) * (q + 1) / n)
            k = j
        else: k += 1
    words = [{"i": i, "w": w, "start": round(t[0], 3), "end": round(t[1], 3)} for i, (w, t) in enumerate(zip(sw, times))]
    (p / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=0))
    lines = write_index(p, words)
    wpm = len(words) / max(dur, 1) * 60
    print(f"ok: {len(words)} palavras, {matched} alinhadas ({matched / len(words):.0%}), {dur:.1f}s, {wpm:.0f} palavras/min -> words.json, words.txt")
    if matched / len(words) < 0.8: print("aviso: alinhamento baixo: o áudio segue o script.txt? (o texto da tela vem do roteiro)")


if __name__ == "__main__":
    main()
