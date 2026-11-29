#!/usr/bin/env python3
"""Áudio final + entrega: voz + efeitos (audio/cues.json) + música (abaixa sob a voz), -14 LUFS, mux com o vídeo.

Uso (cwd = studio/doc-parallax/, .venv/bin/python):
  python tools/finish.py <slug> [--music <arquivo> --credit "faixa – autor · licença"] [--no-music] [--video <mp4>] [--music-db -15] [--sfx-db -9]
Lê:   projects/<slug>/video.mp4 (render mudo), audio/voice.wav (se houver), audio/cues.json, kit/sfx/*.wav
Grava: audio/mix.wav e, em studio/out/<slug>/: edit.mp4 + credits.md (imagens de credits.json + música).
Sem voz (exemplo do estilo): só efeitos + música, na duração do vídeo.
"""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

E = Path(__file__).resolve().parents[1]
STUDIO = E.parent
SR = 48000
db = lambda d: 10 ** (d / 20)


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else default


def decode(path, ch=1):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).reshape(-1, ch)


def dur(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout or 0)


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--") and x not in [opt(k) for k in ("--music", "--credit", "--video", "--music-db", "--sfx-db")]]
    if len(a) != 1:
        sys.exit(__doc__)
    slug = a[0]; p = E / "projects" / slug; ad = p / "audio"
    video = Path(opt("--video") or p / "video.mp4")
    if not video.exists(): sys.exit(f"sem vídeo: {video} (node doc-parallax/tools/render.mjs {slug} video doc-parallax/projects/{slug}/video.mp4)")
    T = dur(video); n = int(T * SR)
    mix = np.zeros((n, 2))
    vp = ad / "voice.wav"; voice = None
    if vp.exists():
        v = decode(vp)[:, 0]; v = v / (np.abs(v).max() + 1e-9) * db(-1.5); voice = np.zeros(n); voice[:min(n, len(v))] = v[:n]
        mix += voice[:, None]
    # efeitos
    cues = json.loads((ad / "cues.json").read_text()) if (ad / "cues.json").exists() else []
    lib = {}; sfx_db = float(opt("--sfx-db", -9 if voice is not None else -4))
    for c in cues:
        f = E / "kit" / "sfx" / f"{c['name']}.wav"
        if not f.exists(): print("aviso: sem som", c["name"]); continue
        if c["name"] not in lib: lib[c["name"]] = decode(f)[:, 0]
        s = lib[c["name"]] * db(sfx_db) * c.get("vol", 1.0); i = int(max(0, c["t"]) * SR)
        if i >= n: continue
        s = s[: n - i]; mix[i:i + len(s), 0] += s; mix[i:i + len(s), 1] += s
    # música (abaixa ~10 dB enquanto a voz fala)
    mus = opt("--music")
    if mus and "--no-music" not in sys.argv:
        m = decode(mus, 2); m = m / (np.abs(m).max() + 1e-9) * db(float(opt("--music-db", -15)))
        if len(m) < n: m = np.concatenate([m] * (n // len(m) + 1))
        m = m[:n].copy()
        if voice is not None:
            hop = 480; k = n // hop; e = np.sqrt((voice[:k * hop].reshape(k, hop) ** 2).mean(1)); on = (e > db(-38)).astype(float)
            g = np.zeros(k); s = 0.0
            for i in range(k): s += (on[i] - s) * (0.3 if on[i] > s else 0.02); g[i] = s
            gain = np.interp(np.arange(n), np.arange(k) * hop, 1 - (1 - db(-10)) * g)
            m *= gain[:, None]
        fi, fo = int(1.0 * SR), int(min(3.0, T / 4) * SR)
        m[:fi] *= np.linspace(0, 1, fi)[:, None]; m[-fo:] *= np.linspace(1, 0, fo)[:, None]
        mix += m
    raw = ad / "mix_raw.wav"; out_wav = ad / "mix.wav"
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), str(out_wav)], check=True)
    raw.unlink()
    od = STUDIO / "out" / slug; od.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(video), "-i", str(out_wav), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", str(od / "edit.mp4")], check=True)
    # créditos
    L = [f"# Créditos — {slug}", "", "## Imagens"]
    cj = p / "credits.json"
    for c in (json.loads(cj.read_text()) if cj.exists() else []):
        L.append(f"- {c.get('credit')}" + (f" — {c['page']}" if c.get("page") else ""))
    if mus and opt("--credit"): L += ["", "## Música", f"- {opt('--credit')}"]
    L += ["", "## Efeitos sonoros", "- sintetizados pelo motor (sem direitos de terceiros)"]
    (od / "credits.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"ok: {od / 'edit.mp4'} ({T:.1f}s) + credits.md")


if __name__ == "__main__":
    main()
