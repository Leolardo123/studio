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

# ---------------- music ----------------
music = np.zeros(N, np.float32)
BPM = 104; beat = 60 / BPM
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62]), (52, [52, 56, 59])]  # Am F G E
def pluck(f, dur=0.35, bright=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)
def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)
def drum(kind):
    if kind == "kick":
        n = int(0.35 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 30)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)).astype(np.float32)
    n = int(0.18 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 28) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 20) * 0.5
    return hp_fast(s.astype(np.float32), 300)

MUSIC_END = 2440 / 30   # a música para na dúvida ("esses números vêm do relatório dele")
bar = 0; tt = 0.0
while tt < MUSIC_END:
    root, ch = prog[bar % 4]
    place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.10)
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_END: break
        place(music, drum("kick" if b % 2 == 0 else "snare"), tb, 0.55 if b % 2 == 0 else 0.32)
        place(music, pluck(midi(root - 12), 0.4, 0.4), tb, 0.35)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.6), tb + beat / 2, 0.13)
    if bar % 2 == 1:  # little fanfare figure
        for k, m in enumerate([ch[0] + 12, ch[1] + 12, ch[2] + 12]):
            place(music, brass([midi(m)], beat * 0.45), tt + 2 * beat + k * beat * 0.5, 0.07)
    bar += 1; tt += beat * 4
# fade the bed at the stop
i0 = int((MUSIC_END - 0.08) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 8
# optional: a low drone after the music stops (place(music, drone, MUSIC_END, 0.09))

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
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

F = lambda f: f / 30
def squawk(d=0.45, f0=520):
    n = int(d * SR); t = np.arange(n) / SR
    fr = f0 * (1 + 0.5 * np.sin(2 * np.pi * 7 * t) * 0.2) * (1 - 0.35 * t / d)
    ph = np.cumsum(fr) / SR; s = (np.mod(ph, 1) * 2 - 1) * 0.5 + np.sin(2 * np.pi * ph) * 0.5
    return (lp_fast(s.astype(np.float32), 2600) * np.minimum(1, t / 0.01) * np.exp(-t * 4.5) * 1.3).astype(np.float32)
def gunburst(n_shots=12, gap=0.075):
    out = np.zeros(int((n_shots * gap + 0.35) * SR), np.float32)
    for k in range(n_shots):
        sh = (hp_fast(noise(0.12), 500) * np.exp(-np.arange(int(0.12 * SR)) / SR * 45) * 1.2 + thunk(140, 0.12)[: int(0.12 * SR)] * 0.5).astype(np.float32)
        i = int(k * gap * SR); out[i:i + len(sh)] += sh
    return out
def engine(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast((np.mod(np.cumsum(38 + 6 * np.sin(2 * np.pi * 3 * t)) / SR, 1) < 0.35).astype(np.float32) * 0.6 + noise(d) * 0.1, 450)
    return (s * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.5) * 2.0).astype(np.float32)
def stamp():
    d = 0.35; n = int(d * SR); t = np.arange(n) / SR
    return (thunk(80, d) * 1.3 + hp_fast(noise(d), 900) * np.exp(-t * 40) * 0.5).astype(np.float32)
def pagar_hoof(d):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for k in np.arange(0, d, 0.12):
        g = thunk(110 + 30 * np.sin(k * 40), 0.08) * 0.5; i = int(k * SR); j = min(n, i + len(g)); s[i:j] += g[: j - i]
    return s
# Cue table do "guerra-dos-emus" (quadros de web/story.js)
place(sfx, squawk(0.5, 520), F(18), 0.5)                  # ema encara a câmera
place(sfx, whoosh(0.5), F(66), 0.4)
place(sfx, squawk(0.4, 600), F(120), 0.4); place(sfx, squawk(0.45, 480), F(150), 0.35)   # frente a frente
place(sfx, ting(), F(205), 0.45)                          # "E não venceu" (chapéu na ema)
place(sfx, squawk(0.6, 450), F(190), 0.4)
place(sfx, thunk(100, 0.3), F(260), 0.4)                  # caixas de munição
place(sfx, ting(), F(330), 0.35)
place(sfx, leaves(3.0), F(440), 0.4)                      # vento no trigal
place(sfx, rumble(3.5), F(580), 0.55); place(sfx, pagar_hoof(4.5), F(582), 0.7)   # estouro das emas
for k, t0 in enumerate([600, 640, 690]): place(sfx, squawk(0.4, 560 - 40 * k), F(t0), 0.35)
place(sfx, stamp(), F(740), 0.55)                         # governo: carimbo
place(sfx, stamp(), F(790), 0.5)
place(sfx, engine(3.2), F(818), 0.8)                      # comboio
place(sfx, thunk(100, 0.3), F(1004), 0.4)                 # metralhadoras
place(sfx, scrape(0.8), F(1020), 0.45)
place(sfx, ting(), F(1110), 0.35)
place(sfx, sting(), F(1243), 0.5)                         # "elas se dividiram"
place(sfx, pagar_hoof(4.0), F(1262), 0.7); place(sfx, squawk(0.4, 600), F(1300), 0.4); place(sfx, squawk(0.5, 500), F(1340), 0.4)
place(sfx, gunburst(14), F(1380), 0.6); place(sfx, gunburst(10), F(1440), 0.55)
place(sfx, engine(3.0), F(1490), 0.8); place(sfx, pagar_hoof(3.0), F(1490), 0.6)
place(sfx, gunburst(8), F(1578), 0.6); place(sfx, snap(), F(1606), 0.8); place(sfx, creak(0.9, 130), F(1620), 0.45)
place(sfx, engine(4.5), F(1690), 0.7); place(sfx, squawk(0.6, 470), F(1760), 0.45)
place(sfx, stamp(), F(1860), 0.5)                         # governo manda de volta
place(sfx, engine(3.0), F(1900), 0.5)
place(sfx, ting(), F(1985), 0.4); place(sfx, ting(), F(2100), 0.4); place(sfx, ting(), F(2170), 0.45)   # contas do relatório
place(sfx, engine(3.8), F(2320), 0.6)
place(sfx, leaves(3.0), F(2370), 0.35); place(sfx, squawk(0.5, 540), F(2400), 0.3)
place(sfx, whoosh(0.5), F(2440), 0.3); place(sfx, ting(), F(2530), 0.3)
place(sfx, squawk(0.7, 500), F(2640), 0.55)               # a ema vitoriosa
place(sfx, ting(), F(2690), 0.5); place(sfx, squawk(0.9, 430), F(2706), 0.6)

def save(name, x):
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
save("music.wav", music); save("sfx.wav", sfx)   # levels are locked by: python3 mix.py voice.mp3 music.wav sfx.wav
print("ok stems", N / SR)
