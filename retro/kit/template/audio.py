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

# ---------------- music: estilos por clima, com seções ligadas ao roteiro ----------------
# MUSIC_STYLE: escolha pelo tema (tabela em references/retro.md):
#   chiptune (jogo 8-bit, comédia, arcade) · orquestral (guerra, desastre, épico) · synthwave (tecnologia, futuro, noite)
#   misterio (enigma, espaço, fundo do mar) · aventura (viagem, descoberta, natureza) · lofi (explicação calma, cotidiano) · tensao (perigo, contagem regressiva)
MUSIC_STYLE = os.environ.get("MUSIC_STYLE", "chiptune")
MUSIC_END = DUR - 3.0 if DUR > 8 else DUR   # TODO: o segundo em que a música para (a frase da reviravolta)
# TODO: seções na ordem do roteiro (segundo, nome). intro = só clima; build = entra base e cresce; climax = tudo, com tema; calm = respira; stop = silêncio.
SECTIONS = [(0.0, "intro"), (DUR * 0.15, "build"), (DUR * 0.5, "climax"), (max(DUR * 0.5 + 4, MUSIC_END - 7.0), "calm")]
MUSIC_SEED = 7                               # muda a melodia do tema sem mudar o estilo

music = np.zeros(N, np.float32)
_nz = np.random.default_rng(21)
SCALES = {"minor": [0, 2, 3, 5, 7, 8, 10], "major": [0, 2, 4, 5, 7, 9, 11], "dorian": [0, 2, 3, 5, 7, 9, 10], "phrygian": [0, 1, 3, 5, 7, 8, 10], "harmonic": [0, 2, 3, 5, 7, 8, 11]}

def adsr(n, a=0.01, d=0.1, s=0.7, r=0.1):
    t = np.arange(n) / SR; T = n / SR
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    return (e * np.clip((T - t) / max(r, 1e-4), 0, 1)).astype(np.float32)
def sine(f, d):
    n = int(d * SR); return np.sin(2 * np.pi * _phase(f, n)).astype(np.float32)
def _vib(f, d, depth=0.006, rate=5.5):
    n = int(d * SR); t = np.arange(n) / SR; return f * (1 + depth * np.sin(2 * np.pi * rate * t) * np.minimum(1, t / 0.25))

# vozes: cada uma recebe (frequência em Hz, duração em s) e devolve o som já com envelope
def v_pulse(f, d, duty=0.25): w = pulse(f, d, duty); return crush(w * amp(len(w), "decay", 0.002, d * 1.2), 4)
def v_pulse50(f, d): return v_pulse(f, d, 0.5)
def v_tri(f, d): w = tri(f, d); return crush(w * amp(len(w), "gate"), 4)
def v_strings(f, d): w = (saw(f * 0.994, d) + saw(f, d) + saw(f * 1.007, d)) / 3; return lp_fast(w, 2600) * adsr(len(w), min(0.12, d * 0.3), 0.2, 0.85, min(0.25, d * 0.4))
def v_lowstr(f, d): w = (saw(f * 0.996, d) + saw(f * 1.004, d) + sine(f * 0.5, d)) / 3; return lp_fast(w, 1100) * adsr(len(w), min(0.05, d * 0.2), 0.15, 0.85, min(0.12, d * 0.3))
def v_stacc(f, d): w = (saw(f * 0.996, d) + saw(f * 1.004, d)) / 2; return lp_fast(w, 3200) * adsr(len(w), 0.008, 0.07, 0.25, 0.04)
def v_brass(f, d): w = saw(f, d) * 0.6 + pulse(f, d, 0.4) * 0.4; return lp_fast(w, 2400) * adsr(len(w), 0.05, 0.15, 0.8, 0.12)
def v_pad(f, d): w = (tri(f * 0.997, d) + tri(f * 1.003, d) + saw(f * 0.5, d) * 0.3) / 2.3; return lp_fast(w, 1500) * adsr(len(w), min(0.4, d * 0.4), 0.3, 0.9, min(0.5, d * 0.4))
def v_sawpad(f, d): w = (saw(f * 0.992, d) + saw(f * 1.008, d) + saw(f * 2.006, d) * 0.4) / 2.4; return lp_fast(w, 2200) * adsr(len(w), min(0.15, d * 0.3), 0.3, 0.85, min(0.4, d * 0.4))
def v_pluck(f, d): w = saw(f, d) * 0.7 + pulse(f, d, 0.3) * 0.3; n = len(w); return lp_fast(w, 3500) * (np.exp(-np.arange(n) / SR / 0.11) * np.minimum(1, np.arange(n) / (0.003 * SR))).astype(np.float32)
def v_bell(f, d):
    n = int(d * SR); t = np.arange(n) / SR
    w = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.12) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.06)
    return (w * np.exp(-t / 0.6) * np.minimum(1, t / 0.002) / 1.5).astype(np.float32)
def v_epiano(f, d):
    n = int(d * SR); t = np.arange(n) / SR
    w = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.25) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.1)
    return (w * (1 + 0.08 * np.sin(2 * np.pi * 5 * t)) * np.exp(-t / 0.9) * np.minimum(1, t / 0.004) / 1.4).astype(np.float32)
def v_sub(f, d): w = sine(f, d); return w * adsr(len(w), 0.01, 0.1, 0.9, 0.06)
def v_sawbass(f, d): w = saw(f, d) * 0.7 + pulse(f * 0.5, d, 0.5) * 0.3; return lp_fast(w, 900) * adsr(len(w), 0.005, 0.1, 0.7, 0.04)
def v_lead(f, d): v = _vib(f, d); w = saw(v, d) * 0.6 + pulse(v, d, 0.5) * 0.4; return lp_fast(w, 3800) * adsr(len(w), 0.02, 0.1, 0.8, 0.1)
def v_flute(f, d): v = _vib(f, d, 0.008, 5); w = tri(v, d) * 0.75 + sine(v * 2, d) * 0.2; n = len(w); return (w + _nz.standard_normal(n).astype(np.float32) * 0.03) * adsr(n, 0.06, 0.1, 0.85, 0.12)

# bateria (acústica/sintetizada; o kit "chip" usa kick/snare/hat de console, abaixo)
def _dec(d, k): n = int(d * SR); return n, np.arange(n) / SR, np.exp(-np.arange(n) / SR * k)
def d_kick(): n, t, e = _dec(0.28, 9); f = 45 + 110 * np.exp(-t * 28); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * e + 0.3 * _nz.standard_normal(n) * np.exp(-t * 200)).astype(np.float32)
def d_snare(): n, t, e = _dec(0.2, 22); return (hp_fast(_nz.standard_normal(n).astype(np.float32), 1500) * e * 0.8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.5).astype(np.float32)
def d_hat(open_=False): n, t, e = _dec(0.25 if open_ else 0.05, 12 if open_ else 70); return (hp_fast(_nz.standard_normal(n).astype(np.float32), 7000) * e * 0.4).astype(np.float32)
def d_taiko(): n, t, e = _dec(0.7, 5.5); f = 60 + 70 * np.exp(-t * 18); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * e + lp_fast(_nz.standard_normal(n).astype(np.float32), 400) * np.exp(-t * 30) * 0.5).astype(np.float32)
def d_rim(): n, t, e = _dec(0.06, 60); return (np.sin(2 * np.pi * 820 * t) * e * 0.6 + _nz.standard_normal(n) * np.exp(-t * 300) * 0.3).astype(np.float32)
def d_crash(): n, t, e = _dec(1.8, 2.2); return (hp_fast(_nz.standard_normal(n).astype(np.float32), 4000) * e * 0.5).astype(np.float32)
def d_riser(d): n = int(d * SR); t = np.arange(n) / SR; x = _nz.standard_normal(n).astype(np.float32); return (hp_fast(x, 1200) * (t / d) ** 2 * 0.5 + sine(200 + 900 * (t / d) ** 2, d)[:n] * (t / d) ** 2 * 0.2).astype(np.float32)
def kick():
    d = 0.16; f = 150 * np.exp(-np.arange(int(d * SR)) / SR * 22) + 40
    return crush(tri(f, d) * amp(int(d * SR), "lin"), 4)
def snare():
    d = 0.13; return crush(lfsr(14000, d) * amp(int(d * SR), "decay", 0.001, 0.04), 4) * 0.7
def hat():
    d = 0.04; return crush(lfsr(40000, d, True) * amp(int(d * SR), "lin"), 3) * 0.35
KITS = {"chip": (kick, snare, hat), "synth": (d_kick, d_snare, d_hat), "orch": (d_taiko, d_snare, d_rim), "lofi": (lambda: lp_fast(d_kick(), 900), d_rim, lambda: d_hat() * 0.6), "none": (None, None, None)}

# estilo: bpm, tônica (midi), escala, progressão (graus da escala), vozes e padrões (16 semicolcheias por compasso; x = toca)
STYLES = {
    "chiptune":   dict(bpm=144, root=57, scale="minor",    prog=[0, 5, 2, 6], pad=None,      arp=(v_pulse, "arp8"),     bass=(v_tri, "root8"),      lead=v_pulse50, kit="chip",  kick="x...x...x...x...", snare="....x.......x...", hat="x.x.x.x.x.x.x.x.", lp=0,    verb=0.0),
    "orquestral": dict(bpm=104, root=50, scale="harmonic", prog=[0, 5, 3, 4], pad=v_strings, arp=(v_stacc, "ost16"),    bass=(v_lowstr, "root4"),   lead=v_brass,   kit="orch",  kick="x.....x.x.......", snare="....x..x....x.xx", hat="",                 lp=7000, verb=0.35),
    "synthwave":  dict(bpm=100, root=52, scale="minor",    prog=[0, 5, 2, 6], pad=v_sawpad,  arp=(v_pluck, "up16"),     bass=(v_sawbass, "octave8"), lead=v_lead,   kit="synth", kick="x...x...x...x...", snare="....x.......x...", hat="..x...x...x...x.", lp=9000, verb=0.25),
    "misterio":   dict(bpm=76,  root=49, scale="phrygian", prog=[0, 1, 0, 6], pad=v_pad,     arp=(v_bell, "sparse"),    bass=(v_sub, "pedal"),      lead=v_bell,    kit="orch",  kick="x...............", snare="",                 hat="",                 lp=6000, verb=0.5),
    "aventura":   dict(bpm=126, root=55, scale="major",    prog=[0, 4, 5, 3], pad=v_strings, arp=(v_pluck, "updown8"),  bass=(v_lowstr, "octave8"), lead=v_flute,   kit="orch",  kick="x.......x.......", snare="....x.x.....x.x.", hat="x.x.x.x.x.x.x.x.", lp=8000, verb=0.3),
    "lofi":       dict(bpm=78,  root=53, scale="dorian",   prog=[1, 4, 0, 5], pad=v_epiano,  arp=(v_epiano, "sparse"),  bass=(v_sub, "lofi"),       lead=v_epiano,  kit="lofi",  kick="x.....x..x......", snare="....x.......x...", hat="x.x.x.x.x.x.x.x.", lp=5200, verb=0.2, swing=0.16, seventh=True, crackle=True),
    "tensao":     dict(bpm=132, root=45, scale="phrygian", prog=[0, 0, 1, 0], pad=v_lowstr,  arp=(v_stacc, "pulse16"),  bass=(v_pulse50, "root8"),  lead=v_strings, kit="orch",  kick="x..x............", snare="",                 hat="x.x.x.x.x.x.x.x.", lp=6500, verb=0.3),
}
LAYER = {"intro": dict(pad=0.9, arp=0.45, bass=0.0, drums=0.0, lead=0.0), "build": dict(pad=0.9, arp=0.8, bass=0.8, drums=0.55, lead=0.35),
         "climax": dict(pad=1.0, arp=1.0, bass=1.0, drums=1.0, lead=1.0), "calm": dict(pad=0.8, arp=0.3, bass=0.5, drums=0.0, lead=0.0), "stop": dict(pad=0, arp=0, bass=0, drums=0, lead=0)}

def _compose():
    S = STYLES.get(MUSIC_STYLE, STYLES["chiptune"]); sc = SCALES[S["scale"]]; beat = 60 / S["bpm"]; six = beat / 4; bar_d = beat * 4
    deg = lambda k, octv=0: S["root"] + sc[k % 7] + 12 * (k // 7) + 12 * octv                       # grau da escala -> nota midi
    secs = sorted(SECTIONS); sec_at = lambda t: [nm for (t0, nm) in secs if t0 <= t + 1e-6][-1] if secs and secs[0][0] <= t + 1e-6 else "intro"
    mr = np.random.default_rng(MUSIC_SEED + sum(map(ord, MUSIC_STYLE)))
    rhythms = ["x..x..x.x...x...", "x...x.x...x.x...", "x.x...x...x..x..", "x.....x.x.x....."]
    motif = []                                                                                      # tema: 4 compassos (ritmo + passos na escala), repetido com variação
    cur = 4
    for b in range(4):
        r = rhythms[int(mr.integers(len(rhythms)))]; notes = []
        for i, ch in enumerate(r):
            if ch == "x":
                cur = int(np.clip(cur + mr.choice([-2, -1, -1, 1, 1, 2]), 0, 9)); notes.append((i, cur))
        if b == 3 and notes: notes[-1] = (notes[-1][0], 4 if mr.random() > 0.5 else 7)                 # fecha a frase numa nota do acorde
        motif.append(notes)
    K, Sn, H = KITS[S["kit"]]; swing = S.get("swing", 0.0)
    drum = {"k": K() if K else None, "s": Sn() if Sn else None, "h": H() if H else None}
    bar = 0; tb = 0.0; prev = None
    while tb < MUSIC_END:
        sec = sec_at(tb); L = dict(LAYER.get(sec, LAYER["build"]))
        if S["pad"] is None and sec == "intro": L["arp"], L["bass"] = 0.8, 0.6                      # estilos sem pad não começam vazios
        if sec == "climax" and prev not in ("climax", None):                                        # virada: subida de ruído no compasso anterior + prato na entrada
            place(music, d_riser(min(bar_d, tb)), max(0, tb - bar_d), 0.5); place(music, d_crash(), tb, 0.5)
        prev = sec
        d0 = S["prog"][bar % len(S["prog"])]; chord = [deg(d0), deg(d0 + 2), deg(d0 + 4)] + ([deg(d0 + 6)] if S.get("seventh") else [])
        T = lambda step: tb + step * six + (swing * six * 2 if step % 4 == 2 else 0)
        if S["pad"] and L["pad"]:
            if S["pad"] is v_epiano:
                for st in (0, 6, 10):
                    for n in chord: place(music, v_epiano(midi(n), beat * 1.6), T(st), 0.11 * L["pad"])
            else:
                for n in chord: place(music, S["pad"](midi(n), bar_d * 1.02), tb, 0.13 * L["pad"])
        voice, pat = S["arp"]
        if L["arp"]:
            for st in range(16):
                n = None; g = 0.2
                if pat == "arp8" and st % 2 == 0: e = st // 2; n = chord[(e + (bar % 2)) % 3] + 12 * (1 + (e // 3 % 2)); d = six * 1.9
                elif pat == "ost16": n = chord[[0, 2, 1, 2][st % 4]] + 12; d = six * 0.9; g = 0.2 if st % 4 else 0.3
                elif pat == "up16": n = chord[st % 3] + 12 * (1 + (st // 3) % 2); d = six * 1.5; g = 0.17
                elif pat == "updown8" and st % 2 == 0: n = chord[[0, 1, 2, 1][(st // 2) % 4]] + 12; d = six * 1.8
                elif pat == "sparse" and st in (0, 6, 10): n = chord[(st // 3 + bar) % 3] + 24; d = beat * 2.2; g = 0.2
                elif pat == "pulse16": n = chord[0] + 12 + (1 if st in (7, 15) else 0); d = six * 0.7; g = 0.24 if st % 4 == 0 else 0.13
                if n is not None and T(st) < MUSIC_END: place(music, voice(midi(n), d), T(st), g * L["arp"])
        bv, bp = S["bass"]; rt = deg(d0, -2)
        if L["bass"]:
            if bp == "root8":
                for e in range(8): place(music, bv(midi(rt + (7 if e % 4 == 3 else 0)), six * 1.9), T(e * 2), 0.42 * L["bass"])
            elif bp == "root4":
                for q in range(4): place(music, bv(midi(rt + (7 if q == 3 else 0)), beat * 0.98), T(q * 4), 0.4 * L["bass"])
            elif bp == "octave8":
                for e in range(8): place(music, bv(midi(rt + (12 if e % 2 else 0)), six * 1.9), T(e * 2), 0.36 * L["bass"])
            elif bp == "pedal": place(music, bv(midi(rt), bar_d * 1.02), tb, 0.5 * L["bass"])
            elif bp == "lofi":
                for st, iv, ln in ((0, 0, 5), (6, 7, 3), (10, 0, 2), (13, 5, 3)): place(music, bv(midi(rt + 12 + iv), six * ln), T(st), 0.45 * L["bass"])
        if L["drums"]:
            for st in range(16):
                for key, pt, g in (("k", S["kick"], 0.6), ("s", S["snare"], 0.42), ("h", S["hat"], 0.2)):
                    if drum[key] is not None and st < len(pt) and pt[st] == "x" and T(st) < MUSIC_END: place(music, drum[key], T(st), g * L["drums"])
        if L["lead"] and (sec == "climax" or bar % 4 >= 2):                                         # no "build" o tema só responde (meio a meio)
            ns = motif[bar % 4]
            for i, (st, k) in enumerate(ns):
                nxt = ns[i + 1][0] if i + 1 < len(ns) else 16; d = min((nxt - st) * six * 0.98, beat * 1.5)
                place(music, S["lead"](midi(deg(d0 + k - 4, 1)), d), T(st), 0.2 * L["lead"])   # o tema acompanha o acorde do compasso
        bar += 1; tb += bar_d
    out = music
    if S["lp"]: out = lp_fast(out, S["lp"])
    if S["verb"]:
        wet = np.zeros_like(out)
        for dly, g in ((0.031, 0.5), (0.047, 0.4), (0.071, 0.32), (0.113, 0.25), (0.171, 0.18), (0.251, 0.12)):
            k = int(dly * SR); wet[k:] += out[:-k] * g
        out = out + lp_fast(wet, 3500) * S["verb"]
    if S.get("crackle"):
        cr = np.zeros(N, np.float32); idx = _nz.integers(0, N, int(DUR * 9)); cr[idx] = _nz.uniform(-1, 1, len(idx)); out = out + lp_fast(cr, 5000) * 0.25 + _nz.standard_normal(N).astype(np.float32) * 0.004
    return out.astype(np.float32)

music = _compose()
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

# ---- sons de ambiente para os efeitos 2D (fogo, vento, água, trovão) ----
def fire_loop(d=3.0):
    n = int(d * SR); x = lp_fast(_nz.standard_normal(n).astype(np.float32), 900) * 0.6; pops = np.zeros(n, np.float32); idx = _nz.integers(0, n, int(d * 14)); pops[idx] = _nz.uniform(0.3, 1, len(idx))
    return ((x * (0.7 + 0.3 * np.sin(np.arange(n) / SR * 7)) + hp_fast(pops, 1500) * 0.8) * np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.2 * SR))).astype(np.float32)
def rumble(d=2.0):
    n = int(d * SR); t = np.arange(n) / SR; x = lp_fast(_nz.standard_normal(n).astype(np.float32), 90) * 2.5 + np.sin(2 * np.pi * 38 * t) * 0.4
    return (x * np.sin(np.pi * t / d) ** 0.6).astype(np.float32)
def wind(d=3.0):
    n = int(d * SR); t = np.arange(n) / SR; x = lp_fast(hp_fast(_nz.standard_normal(n).astype(np.float32), 300), 1400)
    return (x * (0.5 + 0.5 * np.sin(2 * np.pi * 0.45 * t + 1)) * np.sin(np.pi * t / d) * 1.2).astype(np.float32)
def splash():
    n, t, e = _dec(0.6, 7); return (hp_fast(_nz.standard_normal(n).astype(np.float32), 1800) * e * 0.8 + np.sin(2 * np.pi * (300 - 180 * t) * t) * np.exp(-t * 16) * 0.4).astype(np.float32)
def spark():
    n, t, e = _dec(0.09, 45); return (hp_fast(_nz.standard_normal(n).astype(np.float32), 5000) * e).astype(np.float32)
def thunder(d=2.6):
    n = int(d * SR); t = np.arange(n) / SR; x = lp_fast(_nz.standard_normal(n).astype(np.float32), 220) * 3
    return (x * np.exp(-t * 1.6) + hp_fast(_nz.standard_normal(n).astype(np.float32), 2500) * np.exp(-t * 40) * 0.6).astype(np.float32)
def rain_loop(d=4.0):
    n = int(d * SR); return (hp_fast(_nz.standard_normal(n).astype(np.float32), 2500) * 0.35 * np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.3 * SR))).astype(np.float32)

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
