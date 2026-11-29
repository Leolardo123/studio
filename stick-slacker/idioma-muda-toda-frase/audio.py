"""Synthesized music bed + SFX stems (music.wav, sfx.wav). Template: rewrite the cue table at the bottom for the story."""
import numpy as np, subprocess, wave, json, os

SR = 48000
# run by scripts/master.py with cwd = cartoon/<slug>; timing.json is written by scripts/cartoon_new.py
_T = json.load(open("timing.json")) if os.path.exists("timing.json") else {"total": 592}
DUR = _T["total"] / 30
VOICE = os.environ.get("VOICE", "voice.mp3")
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", VOICE, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy()
    out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out

def env(n, a=0.005, r=0.2, sus=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e

def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y

def lp_fast(x, cutoff):
    # FFT brick-ish low-pass (fast, fine for beds)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))
    return s.astype(np.float32)
def crash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for k in range(14):
        tk = rng.uniform(0, d * 0.6); i = int(tk * SR); g = thunk(rng.uniform(60, 160), 0.35) * rng.uniform(0.3, 0.9)
        s[i:i + len(g)] += g[: n - i]
    s += lp_fast(noise(d), 2500) * np.exp(-t * 3) * 0.25
    return s
def cuckoo():
    out = []
    for f, d in [(740, 0.16), (587, 0.24)]:
        n = int(d * SR); t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 6)); out.append(np.zeros(int(0.06 * SR)))
    return np.concatenate(out).astype(np.float32)
def scrape(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d)
    s = hp_fast(lp_fast(s, 5000), 1500)
    ring = np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2
    return (s * 0.6 + ring).astype(np.float32)
def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    rate = f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))
    ph = np.cumsum(rate) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    s = lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d)
    return hp_fast(s, 200) * 2.5
def snap():
    d = 0.5; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 800) * np.exp(-t * 18) * 1.4 + np.pad(thunk(120, 0.4), (0, n - int(0.4 * SR))) * 0.6).astype(np.float32)
def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01)) + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5
    return s.astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def snore(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    buzz = (np.mod(np.cumsum(60 + 25 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(buzz * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)
def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)
def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)



# ---------------- áudio (stick-slacker) ----------------
# Medido nos 5 originais: −14,1 / −14,1 / −14,0 / −13,9 / −14,1 LUFS; LRA 1,1–1,9 (voz comprimida domina); pico −1,6…−1,9 dBTP; volume médio −17,2…−17,4 dB; NENHUM silêncio.
# Narração em inglês contínua (3,4–4,0 palavras/s); as legendas marcam [music] em poucos pontos (ex.: 0:47 e 1:01 do USx; 0:03, 0:14, 0:42, 0:47 do tzN) → cama musical baixa
# com subidas pontuais (inferido). SFX inferidos dos eventos visíveis (faíscas, impacto, flash, contador).
music = np.zeros(N, np.float32)
BPM = 96; beat = 60 / BPM
def pluck(f, d=0.4):
    n = int(d * SR); t = np.arange(n) / SR
    return ((np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 8) * np.minimum(1, t / 0.004)).astype(np.float32)
def low(f, d):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) * np.exp(-t * 3) * 0.8).astype(np.float32)
CH = [[45, 52, 57], [41, 48, 53], [43, 50, 55], [40, 47, 52]]
tt = 0.0; bar = 0
while tt < DUR:
    ch = CH[bar % 4]
    for k in range(8):
        tb = tt + k * beat / 2
        if tb >= DUR: break
        place(music, pluck(midi(ch[k % 3] + 12)), tb, 0.09)
        if k % 4 == 0: place(music, low(midi(ch[0] - 12), beat * 2), tb, 0.12)
    bar += 1; tt += beat * 4
LIFTS = [(14.0, 17.0), (47.0, 50.0)]   # trechos marcados [music] no transcript: cama +4 dB (troque pelos do seu roteiro)
for a0, a1 in LIFTS:
    i0, i1 = int(a0 * SR), min(N, int(a1 * SR))
    if i0 < N: music[i0:i1] *= 1.6
music[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))
sfx = np.zeros(N, np.float32)
def zap(d=0.6):   # faísca metálica (k5): ruído agudo que decai em ~0,6 s (18 q)
    n = int(d * SR); t = np.arange(n) / SR; return (hp_fast(noise(d), 3000) * np.exp(-t * 7) * 0.5 + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 12) * 0.25).astype(np.float32)
def pop(f0=900, d=0.1):   # entrada de caixa/rótulo (pop de 3 q)
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * (f0 + 1200 * t) * t) * np.exp(-t * 35) * 0.4).astype(np.float32)
def tick(d=0.03):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 2000 * t) * np.exp(-t * 120) * 0.3).astype(np.float32)
def boom(d=1.0):   # flash/explosão (u2)
    n = int(d * SR); t = np.arange(n) / SR; return (lp_fast(noise(d), 600) * np.exp(-t * 4) * 1.3 + np.sin(2 * np.pi * 50 * t) * np.exp(-t * 5)).astype(np.float32)
# cue table (s = quadro / 30) — idioma-muda-toda-frase. Música fica muda (musicMode none); só voz + SFX.
_WP = json.load(open('warp.json')) if os.path.exists('warp.json') else None   # voz nova (2026-11-27): tempos remapeados da voz antiga
def TW(t):
    return float(np.interp(t, _WP['old'], _WP['new'])) if _WP else t
F = lambda *fr: [round(TW(x / 30), 2) for x in fr]
LANGS = F(48, 217, 594, 738, 1091, 1152, 1347, 1676, 1734, 1997, 2468, 2544, 2736, 3045, 3108, 3340, 3396, 3500)   # troca de idioma (bandeira)
BACK_PT = F(165, 499, 699, 1020, 1322, 1601, 1936, 2357, 2711, 2981, 3284)                                     # volta ao português
FLASHES = F(779, 1556, 2759)
WHIPS = F(428, 855, 1474, 1733, 2125)
ZOOMS = F(498, 940, 2083, 2283, 1996)
POPS = F(2, 401, 600, 1408, 1410, 1567, 2376, 2400, 2440, 2650, 2762, 3247, 1020, 1091, 1152, 3286)
PINGS = F(1786, 1820, 1845, 1873, 1905)
THUNKS = [(TW(x), g) for x, g in [(26.07, 1.0), (92.07, 0.8), (108.23, 0.5), (110.37, 0.45), (78.17, 0.5)]]
COUNTS = [(TW(51.93), TW(52.93), 16)]
def beep(f=1300, d=0.12):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sign(np.sin(2 * np.pi * f * t)) * 0.12 * np.minimum(1, (d - t) / 0.02)).astype(np.float32)
def blip(up=True, d=0.16):   # troca de idioma: dois tons rápidos
    n = int(d * SR); t = np.arange(n) / SR; f = np.where(t < d / 2, 880 if up else 1320, 1320 if up else 880)
    return (np.sin(2 * np.pi * f * t) * np.exp(-((t % (d / 2)) * 30)) * 0.35).astype(np.float32)
def rain(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 7000), 1500) * 0.22 * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6)).astype(np.float32)
def bird(d=0.25, f0=3200):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * (f0 + 900 * np.sin(2 * np.pi * 18 * t)) * t) * np.sin(np.pi * t / d) * 0.12).astype(np.float32)
def zipper(d=0.45):
    n = int(d * SR); t = np.arange(n) / SR; clicks = (np.mod(t * 60, 1) < 0.15).astype(np.float32)
    return (hp_fast(noise(d) * clicks, 2500) * 0.6 * np.minimum(1, (d - t) / 0.05)).astype(np.float32)
for x in LANGS: place(sfx, blip(True), x, 0.55)
for x in BACK_PT: place(sfx, blip(False), x, 0.3)
for x in FLASHES: place(sfx, boom(), x, 0.5)
for x in WHIPS: place(sfx, whoosh(0.35), x - 0.1, 0.4)
for x in ZOOMS: place(sfx, whoosh(0.25), x - 0.05, 0.3)
for x in POPS: place(sfx, pop(), x, 0.4)
for x in PINGS: place(sfx, pop(1500, 0.08), x, 0.45)
for x, g in THUNKS: place(sfx, thunk(80, 0.3), x, g)
for c0, c1, n in COUNTS:
    for k in range(n): place(sfx, tick(), c0 + (c1 - c0) * k / max(1, n - 1), 0.4)
for x in F(10, 40, 70, 3300, 3360): place(sfx, bird(), x, 0.8)          # manhã na cozinha (início e loop)
place(sfx, ting(), TW(16.6), 0.25)                                           # sininho da porta da padaria
place(sfx, rain(TW(109.4) - TW(93.1)), TW(93.1), 1.0)                                        # chuva na calçada (noite)
place(sfx, ting(), TW(106.8), 0.35)                                          # ideia
place(sfx, zipper(), TW(108.33), 0.9)                                        # zíper na boca
place(sfx, beep(), TW(53.4), 0.6)                                            # REC do celular
place(sfx, ting(), TW(116.67), 0.3)                  # pensamento em alemão
music[:] = 0
_MF = os.environ.get("MUSIC_FILE")
if _MF and os.path.exists(_MF):
    _raw = subprocess.run(["ffmpeg", "-v", "error", "-stream_loop", "-1", "-i", _MF, "-t", f"{DUR:.3f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    _m = np.frombuffer(_raw, np.float32).copy(); music[:] = 0; music[:min(N, len(_m))] = _m[:N]

def save(name, x):
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
save("music.wav", music); save("sfx.wav", sfx)   # levels are locked by: python3 mix.py voice.mp3 music.wav sfx.wav
print("ok stems", N / SR)
