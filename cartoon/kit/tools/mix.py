#!/usr/bin/env python3
"""Level-locked 3-layer mix (voice / music / sfx).

CLI:  python3 mix.py voice.wav music.wav sfx.wav [--out mix_raw.wav] [--music-ratio 0.1778] [--sfx-ratio 0.1778]
                     [--voice-db 0] [--music-db 0] [--sfx-db 0] [--mute voice,music,sfx] [--music-fixed 0.12] [--sfx-cap 0.7] [--levels levels.json]
Library: compute(voice, music, sfx, cfg) -> (mix, gains) (used by scripts/audio_mix.py).

Music/SFX are locked to a ratio of the voice's A-weighted gated RMS (A-weighting, because 4-bit square waves are far more piercing than their plain RMS says).
SFX peaks are capped at `sfx_cap` x the voice peak BEFORE the user's dB trim (so a boost is honoured). Voice trim changes the balance (references use the original voice).
`gains` are linear factors for the RAW stems, so a browser preview (WebAudio GainNodes) reproduces the exact same mix."""
import sys, json, subprocess, wave, numpy as np
SR = 48000

def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def _aw(n):  # A-weighting curve for an rfft of length n
    f = np.fft.rfftfreq(n, 1 / SR); f2 = f ** 2
    ra = (12194 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2))
    return ra / max(ra.max(), 1e-9)

def gated_rms(x, win=0.4, gate_db=-40, weighted=True):
    n = int(win * SR); step = n // 2
    if len(x) < n: x = np.pad(x, (0, n - len(x)))
    w = _aw(n) if weighted else None; r = []
    for i in range(0, len(x) - n + 1, step):
        b = x[i:i + n]
        if weighted: b = np.fft.irfft(np.fft.rfft(b * np.hanning(n)) * w, n)
        r.append(float(np.sqrt(np.mean(b ** 2))))
    r = np.array(r) if r else np.array([1e-9])
    keep = r[r > r.max() * 10 ** (gate_db / 20)]
    return float(np.sqrt(np.mean(keep ** 2))) if len(keep) else 1e-9

db = lambda a, b: 20 * np.log10(max(a, 1e-9) / max(b, 1e-9))
lin = lambda d: 10 ** (d / 20)

def compute(voice, music, sfx, cfg):
    """cfg: music_ratio, sfx_ratio, music_fixed (linear gain instead of a ratio), voice_db, music_db, sfx_db, mute (set), sfx_cap."""
    N = max(len(voice), len(music), len(sfx)); fit = lambda x: np.pad(x, (0, max(0, N - len(x))))[:N]
    voice, music, sfx = fit(voice), fit(music), fit(sfx)
    wt = cfg.get("weighted", True)
    vr, vp = gated_rms(voice, weighted=wt), float(np.abs(voice).max()) or 1.0
    mute = set(cfg.get("mute") or [])
    g = {"voice": lin(cfg.get("voice_db", 0)), "music": 0.0, "sfx": 0.0}
    if cfg.get("music_fixed") is not None: g["music"] = float(cfg["music_fixed"])
    elif np.abs(music).max() > 1e-4: g["music"] = cfg.get("music_ratio", 0.1778) * vr / gated_rms(music, weighted=wt)
    if np.abs(sfx).max() > 1e-4:
        sg = cfg.get("sfx_ratio", 0.1778) * vr / gated_rms(sfx, weighted=wt); pk = float(np.abs(sfx).max()) * sg; cap = cfg.get("sfx_cap", 0.7) * vp
        g["sfx"] = sg * (cap / pk if pk > cap else 1.0)
    g["music"] *= lin(cfg.get("music_db", 0)); g["sfx"] *= lin(cfg.get("sfx_db", 0))
    for k in mute: g[k] = 0.0
    mix = voice * g["voice"] + music * g["music"] + sfx * g["sfx"]
    pk = float(np.abs(mix).max()); lim = 0.97 / pk if pk > 0.97 else 1.0
    mix *= lim
    fade = int(0.04 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
    gains = {k: float(v * lim) for k, v in g.items()}
    info = {"music_db_vs_voice": round(db(gated_rms(music * g["music"], weighted=wt), vr), 1), "sfx_db_vs_voice": round(db(gated_rms(sfx * g["sfx"], weighted=wt), vr), 1), "sfx_peak_vs_voice_peak": round(float(np.abs(sfx * g["sfx"]).max()) / vp, 2), "limiter": round(lim, 3)}
    return mix, gains, info, N

def write_wav(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())

def main():
    argv = sys.argv[1:]; opts = {}; pos = []; i = 0
    while i < len(argv):
        if argv[i].startswith("--"): opts[argv[i][2:]] = argv[i + 1]; i += 2
        else: pos.append(argv[i]); i += 1
    cfg = {"music_ratio": float(opts.get("music-ratio", 0.1778)), "sfx_ratio": float(opts.get("sfx-ratio", 0.1778)), "voice_db": float(opts.get("voice-db", 0)), "music_db": float(opts.get("music-db", 0)), "sfx_db": float(opts.get("sfx-db", 0)),
           "mute": [m for m in opts.get("mute", "").split(",") if m], "sfx_cap": float(opts.get("sfx-cap", 0.7)), "music_fixed": float(opts["music-fixed"]) if "music-fixed" in opts else None}
    voice, music, sfx = (load(p) for p in pos[:3])
    mix, gains, info, N = compute(voice, music, sfx, cfg)
    out = opts.get("out", "mix_raw.wav"); write_wav(out, mix)
    if "levels" in opts: json.dump({"gains": gains, **info, "duration": N / SR}, open(opts["levels"], "w"), indent=1)
    print(f"music {info['music_db_vs_voice']:+.1f} dB vs voice | sfx {info['sfx_db_vs_voice']:+.1f} dB (peak {info['sfx_peak_vs_voice_peak']}x voice) | wrote {out}")

if __name__ == "__main__":
    main()
