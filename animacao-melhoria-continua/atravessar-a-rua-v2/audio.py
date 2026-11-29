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



# ---------------- áudio (animacao-melhoria-continua) ----------------
# Medido nos 5 originais: −14,1 / −14,1 / −13,9 / −14,7 / −14,1 LUFS; LRA 1,4–2,9 (voz comprimida domina); pico −1,0…−3,7 dBTP; volume médio −16,8…−17,8 dB;
# silêncio só 0,48 s no fim (P337) e 0,55 s em 10,4 s (Rjx). Narração contínua 3,8–4,1 palavras/s; legendas do YouTube marcam [música] só 2 vezes em 1 vídeo →
# cama musical leve e alegre (inferido) + SFX de UI e de cena (inferidos dos eventos visíveis).
music = np.zeros(N, np.float32)
BPM = 112; beat = 60 / BPM
def mallet(f, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR; return ((np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 4 * f * t)) * np.exp(-t * 11) * np.minimum(1, t / 0.003)).astype(np.float32)
def bassn(f, d):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) * np.exp(-t * 4) * 0.8).astype(np.float32)
CH = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]   # C Am F G
tt = 0.0; bar = 0
while tt < DUR:
    ch = CH[bar % 4]
    for k in range(8):
        tb = tt + k * beat / 2
        if tb >= DUR: break
        place(music, mallet(midi(ch[(k * 2) % 3] + 12)), tb, 0.07)
        if k % 2 == 0: place(music, bassn(midi(ch[0] - 24), beat), tb, 0.10)
    bar += 1; tt += beat * 4
music[-int(0.5 * SR):] = 0   # P337: 0,48 s de silêncio no fim
sfx = np.zeros(N, np.float32)
def pop(f0=700, d=0.12):   # pílula/rótulo/balão (mola de 6 q)
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * (f0 + 1500 * t) * t) * np.exp(-t * 30) * 0.45).astype(np.float32)
def rewind(d=0.25):   # ◀◀ fita voltando
    n = int(d * SR); t = np.arange(n) / SR; f = 2400 - 6000 * t; return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.12 * np.exp(-t * 3) + hp_fast(noise(d), 3000) * 0.2).astype(np.float32)
def ding(f0=1320, d=0.5):
    n = int(d * SR); t = np.arange(n) / SR; return ((np.sin(2 * np.pi * f0 * t) + 0.5 * np.sin(2 * np.pi * 2 * f0 * t)) * np.exp(-t * 7) * 0.3).astype(np.float32)
def hiss(d):
    n = int(d * SR); t = np.arange(n) / SR; return (hp_fast(noise(d), 1500) * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.3).clip(0) * 0.25).astype(np.float32)
# ---------- cue table: atravessar-a-rua (quadros do story.js / 30) ----------
F = lambda f: f / 30.0
music[:] = 0   # musicMode "none": trilha escolhida depois no app (sem cama sintética)
def horn(d=0.55):
    n = int(d * SR); t = np.arange(n) / SR; s = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (392, 494)) * 0.12
    return (lp_fast(s.astype(np.float32), 2500) * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.05).clip(0)).astype(np.float32)
def carpass(d=0.9):   # carro passando: ruído + motor com doppler
    n = int(d * SR); t = np.arange(n) / SR; env_ = np.exp(-((t - d / 2) / (d / 5)) ** 2); f = 95 * (1 + 0.18 * np.tanh((d / 2 - t) * 8))
    eng = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return ((lp_fast(noise(d), 1800) * 0.7 + eng * 0.25) * env_).astype(np.float32)
def boom(d=2.6):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 700) * np.exp(-t * 2.2) * 2.2 + np.sin(2 * np.pi * 48 * t * (1 + 0.5 * np.exp(-t * 6))) * np.exp(-t * 2.5) * 1.4
    s[: int(1.2 * SR)] += crash(1.2) * 0.8; return s.astype(np.float32)
def brake(d=0.7):
    n = int(d * SR); t = np.arange(n) / SR; f = 2300 - 500 * t / d
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.18 * np.sin(np.pi * t / d) + hp_fast(noise(d), 2000) * 0.12 * np.sin(np.pi * t / d)).astype(np.float32)
def spray(d):
    n = int(d * SR); t = np.arange(n) / SR; return (hp_fast(noise(d), 3500) * 0.35 * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.1).clip(0)).astype(np.float32)
def click():
    n = int(0.06 * SR); t = np.arange(n) / SR; return (hp_fast(noise(0.06), 1500) * np.exp(-t * 120) * 0.9).astype(np.float32)
def bonk():
    n = int(0.4 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * (300 - 400 * t) * t) * np.exp(-t * 12) * 0.9).astype(np.float32)
def clop():
    return (thunk(420, 0.08) * 0.5).astype(np.float32)
# pílulas / rótulos / balões (pop de 6 q)
POPS = [62, 368, 420, 467, 506, 570, 647, 901, 992, 1041, 1088, 1297, 1327, 1360, 1397, 1466, 1508, 1598, 1696, 1834, 1988, 2099, 2137, 2140, 2314, 2459, 2689, 2771, 2798, 2809, 2823, 2830, 2847]
for f in POPS: place(sfx, pop(), F(f), 0.4)
# pedras e peças que entram com mola (batida seca), listras e barras da passarela
for i in range(6): place(sfx, thunk(150, 0.25), F(291 + i * 6), 0.5)
for i in range(8): place(sfx, pop(500, 0.08), F(878 + i * 3), 0.25)
for i in range(9): place(sfx, thunk(110, 0.3), F(2578 + i * 12), 0.45)
for i in range(5): place(sfx, thunk(130, 0.25), F(1986 + i * 6), 0.45)
# rebobinar
for f in [256, 601, 1065, 1798, 2274]: place(sfx, rewind(), F(f), 0.5)
# pisca da peça nomeada (ding ×2)
for f in [465, 900, 1464, 2097, 2457, 2687]: place(sfx, ding(), F(f), 0.3); place(sfx, ding(), F(f + 9), 0.3)
# voos de câmera e cortes
for f in [108, 760, 2725, 3004]: place(sfx, whoosh(0.35), F(f), 0.5)
for f in [49, 213, 333, 440, 506, 874, 933, 1159, 1260, 1449, 1486, 1612, 1945, 2080, 2137, 2366, 2497, 2572, 2898]: place(sfx, whoosh(0.25), F(f) - 0.05, 0.15)
# trânsito: carros passando (gancho, rua movimentada, avenida cheia, final)
for f in list(range(4, 48, 14)) + list(range(52, 106, 10)) + list(range(1070, 1158, 12)) + list(range(2280, 2365, 11)) + list(range(2500, 2571, 13)) + list(range(3010, 3064, 14)):
    place(sfx, carpass(), F(f), 0.35)
# freada antes das pedras / pulo sem frear / quase atropelamento
place(sfx, brake(0.9), F(333 + 52), 0.6); place(sfx, carpass(1.0), F(601 + 30), 0.5); place(sfx, thunk(70, 0.4), F(601 + 54), 0.9); place(sfx, horn(), F(640), 0.6)
place(sfx, horn(0.8), F(1205), 0.8); place(sfx, carpass(0.8), F(1210), 0.9)
# pintura das linhas
place(sfx, spray(1.3), F(682 + 17), 0.5); place(sfx, spray(1.3), F(682 + 51), 0.5)
# semáforo: entra, cliques de troca de cor, carros freiam e saem
place(sfx, thunk(120, 0.3), F(1295), 0.6)
for f in [1327, 1360, 1397, 1470]: place(sfx, click(), F(f), 0.5)
place(sfx, brake(0.8), F(1260 + 70), 0.45); place(sfx, carpass(1.2), F(1260 + 115), 0.45)
# Londres: cascos, chiado do vazamento, EXPLOSÃO (gancho e payoff)
for f in range(1490, 1700, 9): place(sfx, clop(), F(f), 0.35)
place(sfx, hiss(1.5), F(1680), 0.55); place(sfx, hiss(0.6), F(222), 0.4)
place(sfx, boom(), F(233), 0.95); place(sfx, boom(), F(1726), 1.0); place(sfx, thunk(42, 1.4), F(1728), 0.6)
# rua larga: semáforo de pedestre apitando na contagem; carros arrancam no zero
for f in [1865, 1877, 1889, 1901, 1913]: place(sfx, ding(1760, 0.15), F(f), 0.25)
place(sfx, horn(0.4), F(1927), 0.55); place(sfx, carpass(1.2), F(1932), 0.5)
# ilha brota; coronel: corrida, cascos e atropelamento
for f in range(2140, 2260, 8): place(sfx, clop(), F(f), 0.35)
place(sfx, bonk(), F(2210), 0.9); place(sfx, crash(0.6), F(2211), 0.4)
# túnel: escavação
place(sfx, rumble(2.0), F(2387), 0.8)
for i in range(6): place(sfx, thunk(90, 0.2), F(2390 + i * 9), 0.4)
# carteira: ding triste
place(sfx, ding(660, 0.6), F(3006), 0.4); place(sfx, ding(523, 0.8), F(3016), 0.4)
_MF = os.environ.get("MUSIC_FILE")
if False and _MF and os.path.exists(_MF):
    _raw = subprocess.run(["ffmpeg", "-v", "error", "-stream_loop", "-1", "-i", _MF, "-t", f"{DUR:.3f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    _m = np.frombuffer(_raw, np.float32).copy(); music[:] = 0; music[:min(N, len(_m))] = _m[:N]

def save(name, x):
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
save("music.wav", music); save("sfx.wav", sfx)   # levels are locked by: python3 mix.py voice.mp3 music.wav sfx.wav
print("ok stems", N / SR)
