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
LIFTS = []   # trechos marcados [music] no transcript: cama +4 dB (troque pelos do seu roteiro)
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
# cue table (s) — o-lago-que-desapareceu: quadros iniciais dos planos (CUT do story.js) / 30
CUT = dict(gancho=0, engole=97, ilha=128, pacato=223, fundura=266, pesca=344, garca=377, embaixo=451, salao=534, quinta=613, fura=658, broca=725, trava=788, puxam=842, puxa2=937,
  furou=1048, ralo=1145, sorte=1211, azar=1331, sal=1419, cresce=1477, engPlat=1561, reboc=1630, barcacas=1695, arvores=1771, mineiros=1861, corredor=1930, vivos=2003, pergunta=2044,
  canal=2118, cachoeira=2226, banheira=2325, troca=2391, desenho=2494, local=2565, data=2627, rolha=2723, nove=2755, fundo=2858, salgado=2965, dinheiro=3010, culpa=3110, fecho=3203, loop=3296)
C = lambda k, df=0: (CUT[k] + df) / 30
FLASHES = [C(k) for k in ('trava', 'desenho', 'data')]
WHIPS = [C(k) for k in ('pacato', 'pesca', 'embaixo', 'quinta', 'sorte', 'sal', 'barcacas', 'vivos', 'canal', 'banheira', 'troca', 'dinheiro', 'fecho',
                         'fundura', 'salao', 'broca', 'furou', 'cresce', 'mineiros', 'cachoeira', 'local', 'fundo')]
POPS = [C('gancho', 2), C('gancho', 12), C('pacato', 8), C('garca', 14), C('salao', 10), C('fura', 30), C('furou', 8), C('ralo', 2), C('troca', 6), C('culpa', 12), C('local', 2), C('engPlat', 2), C('reboc', 2), C('arvores', 2), C('mineiros', 30)]
SPARKS = [C('fura', 9 + 15 * k) for k in range(4)]
GLINTS = [C('gancho', 16), C('loop', 45)]
SPLASHES = [(C('engole', 25), 0.7), (C('ilha', 30), 0.5), (C('ilha', 84), 0.8), (C('quinta', 11), 0.8), (C('puxa2', 70), 0.7), (C('engPlat', 27), 0.9), (C('reboc', 33), 0.7),
            *[(C('barcacas', 32 + 12 * i), 0.6) for i in range(4)], (C('arvores', 18), 0.5), (C('arvores', 27), 0.6), (C('arvores', 42), 0.9), *[(C('nove', 16 + 10 * i), 0.55) for i in range(3)],
            (C('corredor', 3), 0.6), (C('azar', 2), 0.5)]
THUNKS = [(C(k, d), 0.7) for k, d in (('trava', 4), ('azar', 4), ('sorte', 2), ('vivos', 4), ('canal', 40), ('desenho', 8), ('data', 2), ('salgado', 6))] + [(C('quinta', 10), 0.8), (C('trava', 3), 0.9)]
COUNTS = [(C('fundura', 6), C('fundura', 32), 6), (C('barcacas', 4), C('barcacas', 38), 11), (C('mineiros', 30), C('mineiros', 64), 12), (C('cachoeira', 14), C('cachoeira', 54), 12),
          (C('nove', 6), C('nove', 36), 9), (C('fundo', 6), C('fundo', 76), 18), (C('dinheiro', 30), C('dinheiro', 76), 14)]
# camas de água: redemoinho (cresce → árvores), cachoeira; rangido da plataforma tombando; corrida no túnel
place(sfx, water(C('arvores', 90) - C('sal')) * np.linspace(0.2, 0.9, int((C('arvores', 90) - C('sal')) * SR)).astype(np.float32), C('sal'), 0.35)
place(sfx, water(C('banheira') - C('cachoeira')) * 1.4, C('cachoeira'), 0.45)
place(sfx, rumble(1.6), C('engPlat'), 0.5); place(sfx, rumble(1.2), C('corredor'), 0.45)
place(sfx, creak(1.3, 120), C('puxa2', 20), 0.5); place(sfx, creak(0.6, 160), C('trava', 6), 0.4)
place(sfx, splash(1.5), C('banheira', 10), 0.25); place(sfx, snap(), C('fura'), 0.25)
place(sfx, cuckoo(), C('culpa', 20), 0.25)
for x in FLASHES: place(sfx, boom(), x, 0.6)
for x in WHIPS: place(sfx, whoosh(0.35), x - 0.1, 0.35)
for x in POPS: place(sfx, pop(), x, 0.4)
for x in SPARKS: place(sfx, zap(), x, 0.45)
for x in GLINTS: place(sfx, ting(), x, 0.2)
for x, g in SPLASHES: place(sfx, splash(0.9), x, g)
for x, g in THUNKS: place(sfx, thunk(80, 0.3), x, g)
for c0, c1, n in COUNTS:
    for k in range(n): place(sfx, tick(), c0 + (c1 - c0) * k / max(1, n - 1), 0.4)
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
