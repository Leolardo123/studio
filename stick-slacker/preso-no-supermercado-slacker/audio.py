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
# cue table (s = quadro / 30) — preso-no-supermercado-slacker. Música fica muda (musicMode none); só voz + SFX.
F = lambda *fr: [round(x / 30, 2) for x in fr]
FLASHES = F(1319, 1742)
WHIPS = F(270, 421, 554, 776, 1022, 1179, 1477, 1962, 2290, 2507)
POPS = F(2, 5, 274, 430, 512, 556, 648, 778, 944, 981, 1024, 1136, 1479, 1506, 1660, 1964, 2152, 2292, 2384, 2509, 2716, 2793, 1569, 1153, 2634)
SPARKS = F(648, 2097); GLINTS = F(156, 692, 1850, 2152, 2394, 2662, 2714, 2580)
SPLASHES = [(44.02, 0.8), (44.97, 0.4)]
THUNKS = [(x, 0.5) for x in F(735, 1626, 1784, 1796, 1808, 2361, 2369, 2376, 2384)] + [(x, 0.35) for x in F(84, 96, 108, 120)]
COUNTS = [(9.13, 10.0, 12), (14.33, 15.53, 14), (21.6, 22.13, 8), (79.47, 80.27, 10)]
for x in FLASHES: place(sfx, boom(), x, 0.6)
for x in WHIPS: place(sfx, whoosh(0.35), x - 0.1, 0.35)
for x in POPS: place(sfx, pop(), x, 0.4)
for x in SPARKS: place(sfx, zap(), x, 0.45)
for x in GLINTS: place(sfx, ting(), x, 0.2)
for x, g in SPLASHES: place(sfx, splash(0.9), x, g)
for x, g in THUNKS: place(sfx, thunk(80, 0.3), x, g)
for c0, c1, n in COUNTS:
    for k in range(n): place(sfx, tick(), c0 + (c1 - c0) * k / max(1, n - 1), 0.4)
def crunch(d=0.18):
    n = int(d * SR); t = np.arange(n) / SR; return (hp_fast(noise(d), 1800) * np.exp(-t * 28) * 0.7).astype(np.float32)
def boing(d=0.6):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * (180 + 140 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)) * t) * np.exp(-t * 5) * 0.6).astype(np.float32)
def buzz(d):
    n = int(d * SR); t = np.arange(n) / SR; ph = np.cumsum(220 + 30 * np.sin(2 * np.pi * 3 * t)) / SR
    return (lp_fast(np.sign(np.sin(2 * np.pi * ph)).astype(np.float32), 2500) * 0.12 * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.2)).astype(np.float32)
def fizz(d):
    n = int(d * SR); t = np.arange(n) / SR; return (hp_fast(noise(d), 4000) * (rng.random(n) < 0.02) * 2.0 * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.2)).astype(np.float32)
def beep(f=1300, d=0.12):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sign(np.sin(2 * np.pi * f * t)) * 0.12 * np.minimum(1, (d - t) / 0.02)).astype(np.float32)
def kaching():
    a = ting(); b = np.zeros(int(0.25 * SR) + len(a), np.float32); b[:len(a)] += a * 0.8; b[int(0.12 * SR):int(0.12 * SR) + len(a)] += a; return b
for x in F(2, 11, 20, 175, 184, 193, 202): place(sfx, crunch(), x, 0.5)     # mordidas de biscoito
place(sfx, boing(), 12.52, 0.6)                                               # pulo no colchão
place(sfx, buzz(4.0), 34.2, 1.0); place(sfx, buzz(3.2), 37.9, 0.8)            # moscas (dia 9)
place(sfx, fizz(2.4), 41.6, 0.9); place(sfx, fizz(1.6), 44.0, 1.2)            # água com gás
for x in F(1664, 1680, 1696, 1712, 1728, 1752, 1768): place(sfx, beep(), x, 0.7)   # luz/bipe do robô
place(sfx, rumble(1.4), 78.55, 0.8)                                           # nuvem de briga
place(sfx, scrape(1.2), 85.4, 0.7)                                            # porta de aço subindo
place(sfx, kaching(), 93.1, 0.8)                                              # maquininha
for x in F(1500, 1532): place(sfx, snore(1.0), x, 0.35)                       # ronco (dia 12)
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
