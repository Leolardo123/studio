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
# ---------- cue table: ultima-pessoa-da-terra-parte-2 (quadros do story.js / 30); SFX 8 bits (canal PaoCinza), sem música ----------
F = lambda f: f / 30.0
music[:] = 0   # musicMode "none": trilha escolhida depois no app
def sq(f, d, duty=0.5, dec=8.0, vol=0.22):   # onda quadrada (chip)
    n = int(d * SR); t = np.arange(n) / SR; s = np.where(np.mod(t * f, 1) < duty, 1.0, -1.0)
    return (s * np.exp(-t * dec) * np.minimum(1, t / 0.002) * vol).astype(np.float32)
def blip(f0=880, d=0.09): return sq(f0, d, 0.25, 25, 0.25)
def arp(notes, step=0.06, d=0.12, vol=0.22):
    out = np.zeros(int((step * len(notes) + d) * SR), np.float32)
    for i, m in enumerate(notes): s = sq(midi(m), d, 0.5, 10, vol); j = int(i * step * SR); out[j:j + len(s)] += s
    return out
def chip_noise(d, dec=6.0, vol=0.3, hold=8):   # ruído 8 bits (amostra-e-segura)
    n = int(d * SR); x = np.repeat(rng.choice([-1.0, 1.0], n // hold + 1), hold)[:n]; t = np.arange(n) / SR
    return (x * np.exp(-t * dec) * vol).astype(np.float32)
def static(d, vol=0.12):
    n = int(d * SR); t = np.arange(n) / SR; x = np.repeat(rng.choice([-1.0, 1.0], n // 3 + 1), 3)[:n]
    return (hp_fast(x.astype(np.float32), 900) * vol * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.08).clip(0)).astype(np.float32)


def busy(d=1.0):   # tom de ocupado 425 Hz (chip)
    out = np.zeros(int(d * SR), np.float32)
    for k in range(int(d / 0.4)): s = sq(425, 0.2, 0.5, 2, 0.16); j = int(k * 0.4 * SR); out[j:j + len(s)] += s[: len(out) - j]
    return out
def buzz(d):   # moscas
    n = int(d * SR); t = np.arange(n) / SR; f = 210 + 40 * np.sin(2 * np.pi * 3.1 * t) + 20 * np.sin(2 * np.pi * 7.3 * t)
    return (np.where(np.mod(np.cumsum(f) / SR, 1) < 0.3, 1.0, -1.0) * 0.06 * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.2).clip(0)).astype(np.float32)
def garble(d):   # voz estranha no rádio: bipes de altura aleatória
    out = np.zeros(int(d * SR), np.float32); tt = 0.0
    while tt < d - 0.1:
        dd = rng.uniform(0.05, 0.14); s = sq(rng.uniform(260, 620), dd, 0.5, 6, 0.12); j = int(tt * SR); out[j:j + len(s)] += s[: len(out) - j]; tt += dd + rng.uniform(0.0, 0.05)
    return lp_fast(out, 2500)
def sweep(f0, f1, d, vol=0.18):
    n = int(d * SR); t = np.arange(n) / SR; f = f0 + (f1 - f0) * t / d
    return (np.where(np.mod(np.cumsum(f) / SR, 1) < 0.5, 1.0, -1.0) * vol * np.minimum(1, (d - t) / 0.03).clip(0)).astype(np.float32)
sfx = np.zeros(N, np.float32)
# pílulas, rótulos e painéis (blip 8 bits)
POPS = [2, 16, 54, 114, 146, 190, 262, 297, 382, 452, 486, 593, 630, 708, 871, 891, 919, 943, 1030, 1072, 1143, 1211, 1318, 1375, 1389, 1414, 1461, 1506, 1561,
        1651, 1706, 1808, 1859, 1952, 1972, 2029, 2091, 2151, 2209, 2265, 2309, 2407, 2510, 2561, 2626, 2677, 2690, 2711, 2766, 2838, 2877, 2906]
for f in POPS: place(sfx, blip(988), F(f), 0.5); place(sfx, blip(1319), F(f) + 0.05, 0.4)
# batidas na porta e porta abrindo
for f in [62, 70, 79]: place(sfx, thunk(150, 0.2), F(f), 1.0); place(sfx, chip_noise(0.06, 50, 0.3), F(f), 0.6)
place(sfx, creak(0.7, 160), F(100), 0.7)
# população dobra: arpejo de moeda; discussão perdida: buzina descendente
place(sfx, arp([72, 76, 79, 84, 88]), F(358), 0.8); place(sfx, chip_noise(0.4, 6, 0.15), F(358), 0.4)
place(sfx, sweep(330, 140, 0.6), F(422), 0.7)
# problema nº 1: acorde menor
place(sfx, arp([57, 60, 64], 0.08, 0.3), F(452), 0.6)
# árvore: nós aparecendo e ligações vermelhas
for i in range(10): place(sfx, blip(660 + i * 40, 0.06), F(531 + i * 7), 0.3)
for i in range(6): place(sfx, blip(330, 0.07), F(593 + i * 5), 0.35)
for f in range(640, 700, 15): place(sfx, sq(110, 0.2, 0.5, 6, 0.2), F(f), 0.4)
# nave: zumbido grave; contador 98 → 44.000 sobe
place(sfx, lp_fast(sq(55, 5.0, 0.5, 0.3, 0.12), 400), F(706), 0.6)
place(sfx, sweep(200, 1600, 1.8, 0.12), F(880), 0.5)
# celular: ocupado; internet: desliga
place(sfx, busy(1.2), F(1043), 0.7); place(sfx, sweep(600, 80, 0.4), F(1088), 0.5)
place(sfx, arp([67, 72, 76], 0.05), F(1143), 0.6); place(sfx, arp([64, 60, 55], 0.09, 0.2), F(1211), 0.6)
# telhado: voo, peças entram com mola, rádio liga
place(sfx, whoosh(0.4), F(1257), 0.6)
for f in [1318, 1375, 1389]: place(sfx, thunk(160, 0.22), F(f), 0.6)
place(sfx, static(2.6, 0.08), F(1378), 0.6)
# pisca da peça nomeada (ding ×2)
for f in [1431, 1461, 1952, 2580]: place(sfx, ding(), F(f), 0.35); place(sfx, ding(), F(f + 9), 0.35)
# geladeira: moscas
place(sfx, buzz(2.0), F(1561), 0.9)
# satélites: bipes; queda pegando fogo
for f in [1651, 1680, 1714]: place(sfx, blip(1760, 0.05), F(f), 0.25)
place(sfx, rumble(1.8), F(1862), 0.8); place(sfx, chip_noise(1.6, 1.5, 0.12), F(1866), 0.6)
# estação OFF; GPS escorrega para o mar
place(sfx, sweep(500, 90, 0.5), F(2029), 0.5)
place(sfx, sweep(900, 300, 1.6, 0.1), F(2140), 0.5)
# rádio chamando: chiado; esperar a noite
place(sfx, static(3.2, 0.07), F(2200), 0.7)
for f in [2240, 2262]: place(sfx, blip(523, 0.12), F(f), 0.35)
# ionosfera: onda quicando
for f in [2473, 2506, 2540]: place(sfx, arp([79, 86], 0.04, 0.1), F(f), 0.5)
# madrugada: chiado e SILÊNCIO no "o chiado para"; alguém responde
place(sfx, static(1.6, 0.08), F(2603), 0.7)
place(sfx, arp([84, 91], 0.04, 0.15), F(2677), 0.7); place(sfx, garble(2.4), F(2690), 0.6)
# de onde veio: onda com 5 saltos; barra de comentários enche; CTA
for i in range(5): place(sfx, blip(1046 + i * 120, 0.08), F(2770 + i * 18), 0.35)
place(sfx, sweep(300, 1200, 0.7, 0.12), F(2845), 0.5); place(sfx, arp([72, 76, 79, 84], 0.07, 0.15), F(2870), 0.6)
place(sfx, arp([67, 72, 76, 79, 84, 88], 0.07, 0.2), F(2906), 0.6)
# transições (whoosh leve)
for f in [296, 450, 706, 942, 1019, 1622, 1741, 2008, 2200, 2297, 2363, 2603, 2762, 2905]: place(sfx, whoosh(0.3), F(f) - 0.08, 0.25)
sfx[-int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR)).astype(np.float32)

def save(name, x):
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
save("music.wav", music); save("sfx.wav", sfx)
print("ok stems", N / SR)
