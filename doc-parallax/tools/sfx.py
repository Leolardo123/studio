#!/usr/bin/env python3
"""Biblioteca de efeitos SINTETIZADOS do motor (numpy), gravada em kit/sfx/*.wav (48 kHz mono). Roda uma vez; o mix usa.

Uso: python tools/sfx.py [--force]
Sons: whoosh_in, whoosh_out, whip, smoke, low_boom, flash, water, glass, paper_tear, film_roll, pop_hit, stamp, tick, click, marker, riser.
Cada transição/texto do build.py vira um "cue" com um desses nomes (audio/cues.json).
"""
import sys, wave
from pathlib import Path
import numpy as np

E = Path(__file__).resolve().parents[1]
OUT = E / "kit" / "sfx"
SR = 48000
rng = np.random.default_rng(7)


def t(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.standard_normal(int(SR * d))
def env(n, a, r, curve=2.0):
    x = np.ones(n); A = max(1, int(a * SR)); R = max(1, int(r * SR))
    x[:A] = np.linspace(0, 1, A) ** curve; x[-R:] *= np.linspace(1, 0, R) ** curve; return x


def bandpass(x, f0, f1, q=0.7):
    """Filtro passa-faixa variável no tempo (f0 → f1), biquad simples."""
    n = len(x); y = np.zeros(n); f = np.geomspace(max(f0, 20), max(f1, 20), n)
    z1 = z2 = 0.0
    for i in range(0, n, 64):
        w0 = 2 * np.pi * f[i] / SR; al = np.sin(w0) / (2 * q); cw = np.cos(w0)
        b0, b2, a0, a1, a2 = al, -al, 1 + al, -2 * cw, 1 - al
        for j in range(i, min(i + 64, n)):
            v = x[j] - (a1 / a0) * z1 - (a2 / a0) * z2
            y[j] = (b0 / a0) * v + (b2 / a0) * z2; z2 = z1; z1 = v
    return y


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y


def norm(x, peak=0.85): return x / (np.abs(x).max() + 1e-9) * peak


def save(name, x):
    OUT.mkdir(parents=True, exist_ok=True)
    x = np.clip(norm(x), -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())


def make():
    d = 1.3; n = noise(d); e = np.sin(np.pi * np.clip(t(d) / d, 0, 1)) ** 2.2
    save("whoosh_in", bandpass(n, 300, 3500, 0.9) * e * np.linspace(0.6, 1, len(n)))
    save("whoosh_out", bandpass(n, 3000, 250, 0.9) * e)
    d = 0.5; n = noise(d); save("whip", bandpass(n, 600, 5000, 1.2) * np.sin(np.pi * t(d) / d) ** 3)
    d = 1.6; n = noise(d); save("smoke", lowpass(n, 900) * env(len(n), 0.5, 0.9) + bandpass(noise(d), 200, 600, 0.5) * 0.4 * env(len(n), 0.6, 0.8))
    d = 2.2; x = t(d); boom = np.sin(2 * np.pi * (48 * x - 6 * x * x)) * np.exp(-x * 2.2) + lowpass(noise(d), 160) * np.exp(-x * 3) * 0.8
    save("low_boom", boom)
    d = 0.9; x = t(d); save("flash", bandpass(noise(d), 2500, 9000, 0.8) * np.exp(-x * 7) + np.sin(2 * np.pi * 1800 * x) * np.exp(-x * 25) * 0.3)
    d = 1.6; x = t(d); bub = sum(np.sin(2 * np.pi * (400 + 600 * rng.random()) * (x - s0)) * np.exp(-np.clip(x - s0, 0, None) * 30) * (x > s0) for s0 in rng.random(14) * 1.2)
    save("water", lowpass(noise(d), 1200) * env(len(x), 0.3, 0.8) * 0.7 + bub * 0.25)
    d = 1.5; x = t(d); glass = bandpass(noise(d), 4000, 9000, 2.0) * np.exp(-x * 4)
    for s0 in rng.random(22) * 0.9:
        f = 2500 + 5000 * rng.random(); glass += np.sin(2 * np.pi * f * (x - s0)) * np.exp(-np.clip(x - s0, 0, None) * 18) * (x > s0) * 0.35
    save("glass", glass + lowpass(noise(d), 300) * np.exp(-x * 8) * 0.6)
    d = 0.8; x = t(d); tear = bandpass(noise(d), 1200, 3500, 0.6) * (0.6 + 0.4 * (rng.random(len(x)) > 0.6)) * env(len(x), 0.05, 0.25)
    save("paper_tear", tear)
    d = 0.9; x = t(d); clicks = np.zeros(len(x))
    for k in range(int(d * 24)): i = int(k / 24 * SR); clicks[i:i + 200] += np.exp(-np.arange(min(200, len(x) - i)) / 30) * (0.6 + 0.4 * rng.random())
    save("film_roll", bandpass(clicks + noise(d) * 0.05, 1500, 1500, 0.8) * env(len(x), 0.08, 0.3, 1.0))
    d = 0.5; x = t(d); save("pop_hit", np.sin(2 * np.pi * (110 * x)) * np.exp(-x * 9) + lowpass(noise(d), 2500) * np.exp(-x * 40) * 0.8)
    d = 0.45; x = t(d); save("stamp", lowpass(noise(d), 600) * np.exp(-x * 22) + np.sin(2 * np.pi * 75 * x) * np.exp(-x * 14) * 0.9)
    d = 0.12; x = t(d); save("tick", np.sin(2 * np.pi * 2200 * x) * np.exp(-x * 60) + bandpass(noise(d), 3000, 3000, 2) * np.exp(-x * 80) * 0.5)
    d = 0.08; x = t(d); save("click", bandpass(noise(d), 2500, 2500, 1.5) * np.exp(-x * 120))
    d = 0.5; x = t(d); save("marker", bandpass(noise(d), 2200, 3200, 1.0) * env(len(x), 0.03, 0.15) * (0.7 + 0.3 * np.sin(2 * np.pi * 30 * x)))
    d = 2.0; x = t(d); save("riser", bandpass(noise(d), 200, 6000, 1.0) * (x / d) ** 2 + np.sin(2 * np.pi * (200 + 300 * x / d) * x) * (x / d) ** 3 * 0.3)


if __name__ == "__main__":
    if (OUT / "riser.wav").exists() and "--force" not in sys.argv:
        print("ok: kit/sfx já existe (--force para refazer)")
    else:
        make(); print(f"ok: {len(list(OUT.glob('*.wav')))} sons em {OUT.relative_to(E)}")
