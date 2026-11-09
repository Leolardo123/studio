"""retro-crt-short audio: chiptune music bed + 8-bit SFX stems (music.wav, sfx.wav), pure numpy.
Template: rewrite the cue table at the bottom for the story. Run by scripts/master.py with cwd = retro/<slug>
(timing.json comes from scripts/retro_new.py). Levels are locked afterwards by retro/kit/tools/mix.py.

Voices of the "console": pulse (12.5/25/50/75 % duty), triangle, saw, LFSR noise (long / short "metallic" mode),
all optionally bit-crushed (4-bit amplitude) and sample-rate-reduced, like an NES/Game Boy channel."""
import numpy as np, subprocess, wave, json, os

SR = 48000
_T = json.load(open("timing.json")) if os.path.exists("timing.json") else {"total": 360}
DUR = _T["total"] / 30
VOICE = os.environ.get("VOICE", "voice.mp3")
N = int(DUR * SR)
rng = np.random.default_rng(8)

midi = lambda m: 440.0 * 2 ** ((m - 69) / 12)
F = lambda f: f / 30                      # frame -> seconds

# ---------------- oscillators ----------------
def _phase(f, n):
    f = np.broadcast_to(np.asarray(f, np.float64), (n,)) if np.ndim(f) == 0 else np.asarray(f, np.float64)
    return np.cumsum(f) / SR

def pulse(f, d, duty=0.5):
    n = int(d * SR); ph = _phase(f, n) % 1.0
    return np.where(ph < duty, 1.0, -1.0).astype(np.float32)

def tri(f, d):
    n = int(d * SR); ph = _phase(f, n) % 1.0
    return (4 * np.abs(ph - 0.5) - 1).astype(np.float32)

def saw(f, d):
    n = int(d * SR); ph = _phase(f, n) % 1.0
    return (2 * ph - 1).astype(np.float32)

def lfsr(rate, d, short=False):
    """NES-style noise: a bit stream held for SR/rate samples. rate may be an array (pitch sweep)."""
    n = int(d * SR); r = np.broadcast_to(np.asarray(rate, np.float64), (n,)) if np.ndim(rate) == 0 else np.asarray(rate, np.float64)
    steps = np.floor(np.cumsum(r) / SR).astype(np.int64); m = int(steps[-1]) + 2
    reg, bits = 1, np.empty(m, np.float32)
    for i in range(m):
        tap = (reg ^ (reg >> (6 if short else 1))) & 1
        reg = (reg >> 1) | (tap << 14); bits[i] = 1.0 if reg & 1 else -1.0
    return bits[steps]

def amp(n, shape="decay", a=0.002, r=0.15, steps=0):
    t = np.arange(n) / SR
    if shape == "decay": e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    elif shape == "lin": e = np.clip(1 - t / (n / SR), 0, 1)
    elif shape == "gate": e = np.minimum(1, t / max(a, 1e-4)) * np.clip((n / SR - t) / 0.01, 0, 1)
    else: e = np.ones(n)
    if steps: e = np.floor(e * steps) / steps          # stepped volume like a hardware envelope
    return e.astype(np.float32)

def crush(x, bits=4, hold=1):
    """bit-depth reduction + zero-order-hold sample-rate reduction"""
    if hold > 1: x = np.repeat(x[::hold], hold)[: len(x)]
    q = 2 ** (bits - 1); return (np.round(x * q) / q).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(len(buf), i + len(sig))
    if 0 <= i < len(buf) and j > i: buf[i:j] += sig[: j - i] * gain

def seq(notes, kind="pulse", step=0.08, duty=0.25, gain=1.0, r=None, bits=4):
    """play a list of midi notes (None = rest) one per `step` seconds, as one phrase"""
    out = np.zeros(int(len(notes) * step * SR) + int(0.2 * SR), np.float32)
    for k, m in enumerate(notes):
        if m is None: continue
        d = step * 1.05
        w = pulse(midi(m), d, duty) if kind == "pulse" else tri(midi(m), d)
        place(out, crush(w * amp(len(w), "decay", 0.002, r or step * 1.4), bits), k * step, gain)
    return out

# ---------------- music: chiptune loop ----------------
music = np.zeros(N, np.float32)
BPM = 144; beat = 60 / BPM; eighth = beat / 2
PROG = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]   # Am F C G
MUSIC_END = DUR - 3.0 if DUR > 8 else DUR   # TODO: the second the music stops (the twist line)

def kick():
    d = 0.16; f = 150 * np.exp(-np.arange(int(d * SR)) / SR * 22) + 40
    return crush(tri(f, d) * amp(int(d * SR), "lin"), 4)
def snare():
    d = 0.13; return crush(lfsr(14000, d) * amp(int(d * SR), "decay", 0.001, 0.04), 4) * 0.7
def hat():
    d = 0.04; return crush(lfsr(40000, d, True) * amp(int(d * SR), "lin"), 3) * 0.35

bar = 0; tt = 0.0
while tt < MUSIC_END:
    root, ch = PROG[bar % 4]
    for e in range(8):                                   # 8 eighths per 4/4 bar
        te = tt + e * eighth
        if te >= MUSIC_END: break
        n = ch[(e + (bar % 2)) % 3] + 12 * (1 + (e // 3 % 2))   # arpeggio, jumps an octave now and then
        w = pulse(midi(n), eighth * 0.95, 0.25) * amp(int(eighth * 0.95 * SR), "decay", 0.002, eighth * 1.2)
        place(music, crush(w, 4), te, 0.30)
        place(music, crush(tri(midi(root - 12 + (7 if e % 4 == 3 else 0)), eighth * 0.95), 4), te, 0.55)   # bass
        if e % 4 == 0: place(music, kick(), te, 0.6)
        if e % 4 == 2: place(music, snare(), te, 0.5)
        place(music, hat(), te, 0.35 if e % 2 else 0.2)
    if bar % 2 == 1:                                     # lead answer phrase
        lead = [ch[2] + 24, None, ch[1] + 24, ch[2] + 24, None, ch[0] + 24, None, None]
        place(music, seq(lead, "pulse", eighth, 0.5, 1.0, bits=4), tt, 0.16)
    bar += 1; tt += beat * 4
i0 = max(0, int((MUSIC_END - 0.06) * SR)); music[i0:] *= np.linspace(1, 0, N - i0)

# optional user track (episode.json "music"): mix.py still locks it to the music ratio
_MF = os.environ.get("MUSIC_FILE")
if _MF and os.path.exists(_MF):
    _raw = subprocess.run(["ffmpeg", "-v", "error", "-stream_loop", "-1", "-i", _MF, "-t", f"{DUR:.3f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    _m = np.frombuffer(_raw, np.float32).copy(); music[:] = 0; music[:min(N, len(_m))] = _m[:N]
    _f = min(N, SR); music[-_f:] *= np.linspace(1, 0, _f)

# ---------------- 8-bit SFX library (each returns a float32 array) ----------------
def sweep(f0, f1, d, kind="pulse", duty=0.25, curve=1.0, r=None, bits=4, hold=1):
    t = np.linspace(0, 1, int(d * SR)) ** curve; f = f0 + (f1 - f0) * t
    w = pulse(f, d, duty) if kind == "pulse" else tri(f, d) if kind == "tri" else saw(f, d)
    return crush(w * amp(len(w), "decay" if r else "lin", 0.002, r or 0.1), bits, hold)

def jump():       return sweep(260, 760, 0.20, "pulse", 0.25)
def big_jump():   return sweep(180, 900, 0.32, "pulse", 0.5, 0.8)
def coin():       return np.concatenate([crush(pulse(988, 0.07, 0.5) * amp(int(0.07 * SR), "gate"), 4), crush(pulse(1319, 0.38, 0.5) * amp(int(0.38 * SR), "decay", 0.002, 0.12), 4)])
def hit():        return crush(lfsr(np.linspace(9000, 1500, int(0.16 * SR)), 0.16) * amp(int(0.16 * SR), "lin"), 4) * 0.8 + np.pad(sweep(190, 60, 0.16, "tri"), (0, 0))[: int(0.16 * SR)] * 0.7
def powerup():    return seq([60, 64, 67, 72, 76, 79, 84, 88, 91, 96], "pulse", 0.045, 0.5, 0.9)
def oneup():      return seq([76, 79, 88, 84, 86, 91], "pulse", 0.09, 0.5, 0.9)
def laser():      return sweep(2400, 150, 0.30, "pulse", 0.125, 1.3)
def blip():       return sweep(880, 880, 0.05, "pulse", 0.5)
def select():     return np.concatenate([sweep(660, 660, 0.05, "pulse", 0.5), sweep(990, 990, 0.09, "pulse", 0.5)])
def error():      return np.concatenate([sweep(150, 150, 0.11, "pulse", 0.5), np.zeros(int(0.04 * SR), np.float32), sweep(120, 120, 0.2, "pulse", 0.5)])
def tick():       return crush(lfsr(float(rng.uniform(9000, 16000)), 0.025, True) * amp(int(0.025 * SR), "lin"), 3) * 0.7
def step_():      return crush(lfsr(7000, 0.04) * amp(int(0.04 * SR), "lin"), 3) * 0.5
def explosion(d=0.9):
    n = int(d * SR); r = np.linspace(14000, 600, n); w = lfsr(r, d) * amp(n, "decay", 0.002, d * 0.35)
    return crush(w, 4) + np.pad(sweep(110, 35, 0.4, "tri"), (0, max(0, n - int(0.4 * SR))))[:n] * 0.8
def gameover():   return seq([67, 66, 65, 64, 62, 60, 55, 48], "tri", 0.2, 0, 1.0, r=0.4)
def fall(d=0.8): return sweep(1200, 120, d, "pulse", 0.5, 1.6)
def whoosh8(d=0.45):
    n = int(d * SR); w = lfsr(np.linspace(30000, 6000, n), d) * np.sin(np.pi * np.arange(n) / n) ** 2; return crush(w, 3) * 0.6
def tv_on():
    d = 0.5; n = int(d * SR); w = lfsr(40000, d) * np.minimum(1, np.arange(n) / SR / 0.08) * np.exp(-np.arange(n) / SR * 5) * 0.8
    z = sweep(60, 15000, 0.12, "saw", curve=3, bits=6) * 0.5
    w[: len(z)] += z; return crush(w, 5)
def tv_off():
    d = 0.5; n = int(d * SR); z = sweep(5200, 30, 0.35, "saw", curve=0.4, bits=6) * 0.7
    w = np.zeros(n, np.float32); w[: len(z)] = z; w[int(0.33 * SR): int(0.4 * SR)] += lfsr(40000, 0.07)[: int(0.07 * SR)] * 0.5
    return crush(w, 5)
def glitch(d=0.35):
    n = int(d * SR); out = np.zeros(n, np.float32); t = 0
    while t < n:
        L = int(rng.uniform(0.01, 0.06) * SR); r = float(rng.uniform(1500, 30000)); seg = lfsr(r, L / SR + 0.001)[:L]
        if rng.random() < 0.4: seg = pulse(float(rng.uniform(100, 3000)), L / SR + 0.001, 0.5)[:L]
        out[t:t + L] = seg[: n - t]; t += L
    return crush(out * amp(n, "lin"), 3, hold=3) * 0.8
def sting8():     return seq([45, 48, 51, 54, 57, 60, 63, 66, 69, 72], "pulse", 0.07, 0.5, 0.8) + np.pad(sweep(70, 30, 1.2, "tri", r=0.5), (0, int(0.2 * SR)))[: int(0.07 * 10 * SR + 0.2 * SR)] * 0.9
def fanfare():    return seq([72, 72, 72, None, 68, 70, 72, None, 70, 72, 77], "pulse", 0.11, 0.5, 0.9) + 0
def zap():        return sweep(1500, 3200, 0.07, "pulse", 0.125) + 0
def boing():      return sweep(180, 520, 0.25, "tri", curve=0.5)
def alert():      return np.concatenate([sweep(880, 880, 0.1, "pulse", 0.5), np.zeros(int(0.06 * SR), np.float32), sweep(880, 880, 0.1, "pulse", 0.5)])

# ---------------- cue table: place(sfx, sound, seconds, gain) ----------------
sfx = np.zeros(N, np.float32)
# TODO: rewrite for the story (frame numbers from story.js; each transition and each big expression change deserves a cue).
place(sfx, tv_on(), F(0), 0.8)
place(sfx, powerup(), F(40), 0.7)
place(sfx, whoosh8(), F(82), 0.6); place(sfx, hit(), F(150), 0.9); place(sfx, explosion(), F(152), 0.7)
place(sfx, glitch(), F(172), 0.7); place(sfx, alert(), F(184), 0.6)
place(sfx, coin(), F(290), 0.7); place(sfx, coin(), F(300), 0.7); place(sfx, fanfare(), F(330), 0.7)
place(sfx, tv_off(), F(max(0, TOTAL_F := int(DUR * 30) - 14)), 0.8)

def save(name, x):
    pk = float(np.abs(x).max())
    if pk > 0.95: x = x * (0.95 / pk)      # stems are level-locked later by mix.py; never clip here
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
save("music.wav", music); save("sfx.wav", sfx)   # levels: python3 mix.py voice.mp3 music.wav sfx.wav
print("ok stems", N / SR)
