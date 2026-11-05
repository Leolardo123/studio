#!/usr/bin/env python3
"""Level-locked mix: python3 mix.py voice.mp3 music.wav sfx.wav [--out mix_raw.wav]
Music = 50 % of the voice gated RMS (-6 dB). SFX = 50 % of it too, peaks capped at 0.7x voice peak.
Voice is untouched; only one linear gain per stem plus a peak limiter on the sum."""
import sys, subprocess, wave, numpy as np
SR = 48000
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def gated_rms(x, win=0.4, gate_db=-40):
    n = int(win * SR); blocks = [x[i:i + n] for i in range(0, len(x) - n, n // 2)]
    r = np.array([np.sqrt(np.mean(b ** 2)) for b in blocks]) if blocks else np.array([np.sqrt(np.mean(x ** 2))])
    keep = r[r > r.max() * 10 ** (gate_db / 20)]
    return float(np.sqrt(np.mean(keep ** 2))) if len(keep) else 1e-9
db = lambda a, b: 20 * np.log10(max(a, 1e-9) / max(b, 1e-9))
a = [x for x in sys.argv[1:] if not x.startswith("--")]
out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "mix_raw.wav"
if out in a: a.remove(out)
voice, music, sfx = (load(p) for p in a[:3])
vr, vp = gated_rms(voice), float(np.abs(voice).max())
N = max(len(voice), len(music), len(sfx))   # keep the tail after the voice (stems are as long as the picture)
fit = lambda x: np.pad(x, (0, max(0, N - len(x))))[:N]
voice, music, sfx = fit(voice), fit(music), fit(sfx)
music *= 0.5 * vr / gated_rms(music)
sg = 0.5 * vr / gated_rms(sfx); sfx *= sg
cap = 0.7 * vp
if np.abs(sfx).max() > cap: sfx *= cap / np.abs(sfx).max()
mix = voice + music + sfx
pk = np.abs(mix).max()
if pk > 0.97: mix *= 0.97 / pk
fade = int(0.04 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
with wave.open(out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print(f"music {db(gated_rms(music), vr):+.1f} dB vs voice | sfx {db(gated_rms(sfx), vr):+.1f} dB (peak {np.abs(sfx).max() / vp:.2f}x voice) | wrote {out}")
