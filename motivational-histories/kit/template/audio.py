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



# ---------------- áudio (motivational-histories) ----------------
# Medido nos 3 originais (sem narração; as legendas só têm [music], [sighs], [panting], "Ah", "Haa"): −18,1 / −18,0 / −18,0 LUFS, LRA 17 / 10,3 / 13 (MUITO dinâmico),
# volume médio −20,4…−21,7 dB, pico −0,5…−2,1 dBTP; silêncios de 0,6–1,4 s nos cartões de citação e 0,67–1,36 s no fim. Logo: cama musical emocional contínua (inferido: piano/pad lento)
# que some nos cartões, mais SFX de respiração/suspiro, celular, passos e ambiente. Alvo de render: −18 LUFS (não −14).
music = np.zeros(N, np.float32)
BPM = 72; beat = 60 / BPM
def pianoNote(f, d=1.6):
    n = int(d * SR); t = np.arange(n) / SR
    return ((np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t)) * np.exp(-t * 2.2) * np.minimum(1, t / 0.005)).astype(np.float32)
def pad(fs, d):
    n = int(d * SR); t = np.arange(n) / SR; s = sum(np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.01 * t) for f in fs) / len(fs)
    return (lp_fast(s.astype(np.float32), 1100) * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.2).clip(0)).astype(np.float32)
CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]   # Am F C G
tt = 0.0; bar = 0
while tt < DUR:
    ch = CH[bar % 4]; place(music, pad([midi(m - 12) for m in ch], beat * 8), tt, 0.10)
    for k in range(8): place(music, pianoNote(midi(ch[k % 3] + (12 if k % 2 else 0)), 1.8), tt + k * beat, 0.13)
    bar += 1; tt += beat * 8
CARDS = [(0, 5.3), (21.8, 26.0), (89.5, 91.7), (197.8, 204.0), (223.8, 230.0), (315.8, 323.9)]   # (início, fim) dos cartões de citação/título, s: troque pelos do seu story.js
for a0, a1 in CARDS:
    i0, i1 = int(a0 * SR), min(N, int(a1 * SR))
    if i0 < N: music[i0:i1] *= np.linspace(1, 0.0, max(1, i1 - i0)) ** 0.5 * 0.35
sfx = np.zeros(N, np.float32)
def sigh(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1800) * np.sin(np.pi * t / d) ** 2 * 0.5).astype(np.float32)
def breath(d=0.45):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 3500), 500) * np.sin(np.pi * t / d) ** 2 * 0.45).astype(np.float32)
def beep(f0=1760, d=0.12):
    n = int(d * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f0 * t) * np.minimum(1, (d - t) / 0.01).clip(0) * 0.3).astype(np.float32)
def step():
    n = int(0.09 * SR); t = np.arange(n) / SR; return (lp_fast(noise(0.09), 700) * np.exp(-t * 40) * 0.8).astype(np.float32)
# cue table (s): inferidos de eventos visíveis (nada foi ouvido): suspiro/ofegar quando o boneco desaba ou corre; beeps do alarme do celular; passos em caminhada;
# whoosh curto em corte para close; tick suave em cada legenda nova; ping de notificação no celular.
SIGHS = [12.0, 41.0, 70.0, 120.0, 160.0]; PANT = [100.0, 101.0, 102.0]; ALARM = [30.0, 30.4, 30.8]; WALK = [140.0 + k * 0.55 for k in range(10)]; SUBS = [14.0, 19.0, 33.0, 45.0, 56.0, 77.0]
for s0 in SIGHS: place(sfx, sigh(), s0, 0.5)
for p0 in PANT: place(sfx, breath(), p0, 0.5)
for a0 in ALARM: place(sfx, beep(), a0, 0.5)
for w0 in WALK: place(sfx, step(), w0, 0.35)
for s0 in SUBS: place(sfx, thunk(1500, 0.03), s0, 0.12)
place(sfx, ting(), 28.0, 0.25)
music[-int(1.0 * SR):] *= np.linspace(1, 0, int(1.0 * SR))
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
