#!/usr/bin/env python3
"""Procedural soundtrack for pixel-engineering shorts (numpy only, no samples).
usage: python3 audio.py cues.json out.wav
cues.json comes from render.js: {info:{duration,bpm,music}, cues:[{t,name,gain,...}], tracks:{name:[per-frame values]}}

Mix recipe measured from the references (≈ -14 LUFS integrated, music bed + diegetic SFX, no voice):
  * chiptune bed at the scene BPM (kick on every beat, offbeat hats, square bass on 8ths, 16th arp);
  * "SLOWING" = tape-stop of the whole bed (pitch falls to 0 in ~0.8 s), slow-mo sections keep only a sparse bed;
  * every on-screen event has a sound: caption pop + typewriter ticks, label pops, chapter arpeggio, X2 riser,
    mechanical bangs exactly on the beat, big booms with sub-bass on explosions, white flashes.
"""
import json, sys, numpy as np
SR = 44100
rng = np.random.default_rng(3)

def env(n, a=0.002, d=0.1, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / max(d, 1e-4))
    return e
# filtros Butterworth (resposta em magnitude) aplicados por FFT: só numpy, sem scipy
def _filt(x, mag):
    x = np.asarray(x); X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * mag(np.maximum(f, 1e-9)), len(x)).astype(x.dtype if x.dtype.kind == 'f' else np.float64)
def lp(x, f, o=2): fc = min(f, SR/2-100); return _filt(x, lambda q: 1 / np.sqrt(1 + (q / fc) ** (2 * o)))
def hp(x, f, o=2): return _filt(x, lambda q: (q / f) ** o / np.sqrt(1 + (q / f) ** (2 * o)))
def bp(x, f1, f2, o=2):
    f2 = min(f2, SR/2-100)
    return _filt(x, lambda q: (q / f1) ** o / np.sqrt(1 + (q / f1) ** (2 * o)) / np.sqrt(1 + (q / f2) ** (2 * o)))
def sweep(f0, f1, dur, wave='sine', duty=.5):
    n = int(dur*SR); f = np.geomspace(max(f0,1), max(f1,1), n); ph = np.cumsum(f)/SR
    if wave == 'sine': return np.sin(2*np.pi*ph)
    if wave == 'square': return np.where((ph % 1) < duty, 1.0, -1.0)
    if wave == 'tri': return 2*np.abs(2*(ph % 1)-1)-1
    if wave == 'saw': return 2*(ph % 1)-1
def tone(f, dur, wave='square', duty=.5): return sweep(f, f, dur, wave, duty)
def noise(dur): return rng.uniform(-1, 1, int(dur*SR))
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- SFX library ----------------
def sfx_bang(o):     # piston / mechanical combustion hit
    d=.35; n=int(d*SR); x = .9*sweep(110, 38, d)*env(n,.001,.14,3) + .7*lp(noise(d),1800)*env(n,.0005,.06,5) + .25*bp(noise(d),2500,7000)*env(n,.0005,.015,6)
    return np.tanh(1.6*x)
def sfx_boom(o):     # explosion / interception / nuke
    d=o.get('dur',2.2); n=int(d*SR); x = 1.0*sweep(70, 22, d)*env(n,.005,.9,2.2) + .9*lp(noise(d),900,3)*env(n,.003,.7,2.5)
    cr = bp(noise(d), 1500, 6000)*(rng.random(n) > .985)*env(n,.01,.8,2) * 3
    return np.tanh(1.4*(x+cr))
def sfx_tick(o):     # typewriter character
    d=.018; return tone(1900+rng.integers(-150,150), d, 'square', .25)*env(int(d*SR),.0005,.008,4)*.5
def sfx_pop(o):      # box / label appears
    d=.07; return sweep(520, 1100, d, 'square', .25)*env(int(d*SR),.001,.04,3)*.6
def sfx_title(o):    # title stab (minor chord, square, short)
    d=.55; n=int(d*SR); x=sum(tone(NOTE(m), d, 'square', .25) for m in (57, 60, 64, 69))/4
    return lp(x, 3500)*env(n,.003,.35,3)
def sfx_chapter(o):  # chapter tag: 3-note arpeggio up
    out=np.zeros(int(.3*SR))
    for i,m in enumerate((72, 76, 79)):
        s=int(i*.06*SR); y=tone(NOTE(m), .12, 'square', .125)*env(int(.12*SR),.001,.08,3); out[s:s+len(y)]+=y*.5
    return out
def sfx_speedup(o):  # X2 badge: riser + whoosh
    d=.35; n=int(d*SR); return .5*sweep(300, 1400, d, 'square', .25)*env(n,.01,.3,2)*np.linspace(.3,1,n) + .5*bp(noise(d),800,5000)*np.sin(np.linspace(0,np.pi,n))
def sfx_tapestop(o): # audible pitch-fall layer (the bed itself is warped separately)
    d=o.get('dur',.9); n=int(d*SR); return .5*lp(sweep(420, 30, d, 'saw'),1200)*np.linspace(1,0,n)**.7
def sfx_tapestart(o):
    d=.35; n=int(d*SR); return .35*lp(sweep(40, 500, d, 'saw'),1500)*np.linspace(0,1,n)*np.exp(-np.linspace(0,3,n))
def sfx_whoosh(o):
    d=o.get('dur',.6); n=int(d*SR); return bp(noise(d), 300, 4000)*np.sin(np.linspace(0,np.pi,n))**2 * .8
def sfx_beep(o):     # radar / lock-on
    d=.09; return tone(o.get('freq',1320), d, 'square', .5)*env(int(d*SR),.001,.08,1)*.35
def sfx_launch(o):   # rocket launch roar
    d=o.get('dur',1.4); n=int(d*SR); return lp(noise(d), 2500)*np.minimum(1,np.linspace(0,6,n))*np.exp(-np.linspace(0,2.5,n)) + .4*sweep(60,140,d)*env(n,.05,1,1.5)
def sfx_zap(o):
    d=.16; return sweep(1600, 180, d, 'square', .3)*env(int(d*SR),.001,.12,2)*.5
def sfx_spark(o):
    d=.06; n=int(d*SR); return hp(noise(d), 3000)*(rng.random(n) > .7)*env(n,.0005,.04,3)
def sfx_clank(o):
    d=.4; n=int(d*SR); return sum(np.sin(2*np.pi*f*np.arange(n)/SR)*env(n,.0005,.25,3)/(i+1) for i,f in enumerate((523, 1187, 1873, 2711)))*.5
def sfx_hiss(o):     # exhaust blow-down / steam / pneumatic release
    d=o.get('dur',.45); n=int(d*SR); return hp(noise(d), 2500)*env(n,.01,.3,2.5)*.7
def sfx_hit(o):      # generic accent on the beat (thud)
    d=.25; n=int(d*SR); return np.tanh(2*sweep(140, 50, d)*env(n,.001,.12,3))
def sfx_magnet(o):   # electric hum swell
    d=o.get('dur',.5); n=int(d*SR); return (tone(110,d,'saw')*.4+tone(220,d,'square',.3)*.2)*np.sin(np.linspace(0,np.pi,n))
SFX = {k[4:]: v for k, v in globals().items() if k.startswith('sfx_')}

# ---------------- Music bed ----------------
def music(dur, bpm, key=57, level=.5, layers=None):
    """Chiptune loop. layers: [[t, intensity 0..3], ...] (0 = pad only, 1 + kick/bass, 2 + hats/snare, 3 + arp)."""
    n = int(dur*SR)+SR; out = np.zeros(n); beat = 60/bpm
    prog = [0, -4, 3, -2]          # i  VI  III  VII  (minor) relative semitones
    lay = lambda t: np.interp(t, [p[0] for p in layers], [p[1] for p in layers]) if layers else 3
    def put(t, y, g=1.):
        s = int(t*SR); e = min(n, s+len(y));
        if s < n: out[s:e] += y[:e-s]*g
    nb = int(dur/beat)+2
    kick = np.tanh(2.2*sweep(150, 42, .22)*env(int(.22*SR),.001,.12,2.5))
    snare = .6*bp(noise(.2),1200,6000)*env(int(.2*SR),.001,.08,3)+.4*tone(190,.2,'tri')*env(int(.2*SR),.001,.05,3)
    hat = hp(noise(.05),7000)*env(int(.05*SR),.0005,.02,3)
    for b in range(nb):
        t = b*beat; L = lay(t); bar = (b//4) % 4; root = key + prog[bar] - 12
        if L >= 1: put(t, kick, .9)
        if L >= 2:
            put(t+beat/2, hat, .35)
            if b % 4 in (1, 3): put(t, snare, .55)
        if L >= .5:  # bass 8ths (octave bounce)
            for k in range(2):
                m = root - 12 + (12 if k else 0); y = tone(NOTE(m), beat/2*.9, 'square', .5)*env(int(beat/2*.9*SR),.002,.2,2)
                put(t+k*beat/2, lp(y, 900), .35)
        if L >= 3:  # 16th arp
            for k in range(4):
                m = root + 12 + (0, 3, 7, 12)[k]; y = tone(NOTE(m), beat/4*.8, 'square', .125)*env(int(beat/4*.8*SR),.001,.06,3)
                put(t+k*beat/4, y, .13)
        if b % 4 == 0:  # pad (always, quiet)
            y = sum(tone(NOTE(root+12+i), 4*beat, 'tri') for i in (0, 3, 7))/3
            y *= np.minimum(1, np.linspace(0, 8, len(y)))*np.minimum(1, np.linspace(8, 0, len(y)))
            put(t, lp(y, 1600), .12)
    return out[:int(dur*SR)]*level

def tapewarp(x, drops):
    """drops: [[t_start, t_resume, stop_len]] → pitch falls to zero over stop_len, silence until t_resume, then spins up."""
    y = x.copy()
    for d in drops:
        a, b = d[0], d[1]; L = d[2] if len(d) > 2 else .8
        sa, sb, sl = int(a*SR), int(b*SR), int(L*SR)
        r = (1 - np.linspace(0, 1, sl))**1.5          # playback rate
        pos = sa + np.cumsum(r); seg = np.interp(pos, np.arange(len(x)), x)
        y[sa:sa+sl] = seg[:len(y[sa:sa+sl])]; y[sa+sl:sb] = 0
        f = min(int(.25*SR), len(y)-sb); y[sb:sb+f] *= np.linspace(0, 1, f)
    return y

def engine_drone(tracks, fps, dur):
    """Optional: tracks.rpm (+ tracks.fast gain 0..1) → buzzing combustion pulse train at rpm/120 Hz (4-stroke, 1 cyl)."""
    if 'rpm' not in tracks: return np.zeros(int(dur*SR))
    rpm = np.array([v if v is not None else 0 for v in tracks['rpm']], float); g = np.array([v if v is not None else 0 for v in tracks.get('fast', [1]*len(rpm))], float)
    cyl = tracks.get('cylinders', [1])[0] if isinstance(tracks.get('cylinders'), list) else 1
    tt = np.arange(int(dur*SR))/SR; fr = np.interp(tt*fps, np.arange(len(rpm)), rpm)/120*cyl; gg = np.interp(tt*fps, np.arange(len(g)), g)
    ph = np.cumsum(fr)/SR; pulse = np.exp(-(ph % 1)*9)
    x = lp(pulse*(1+.4*rng.uniform(-1,1,len(tt))), 900, 3) + .3*lp(rng.uniform(-1,1,len(tt)), 300)
    return np.tanh(2*x)*gg*.55

def main(cues_path, out_path):
    J = json.load(open(cues_path)); info = J['info']; dur = info['duration']; fps = info['fps']; m = info.get('music', {}) or {}
    bpm = m.get('bpm', info.get('bpm', 120)); start = J.get('from', 0)
    N = int(dur*SR); mix = np.zeros(N); duck = np.zeros(N)
    bed = music(dur, bpm, m.get('key', 57), m.get('level', .5), m.get('layers'))
    bed = tapewarp(bed, m.get('drop', []))
    for c in J['cues']:
        f = SFX.get(c['name']);
        if f is None or c.get('gain', 1) <= 0: continue
        y = f(c) * c.get('gain', .8); s = int(c['t']*SR); e = min(N, s+len(y))
        if s < N: mix[s:e] += y[:e-s]
        if c['name'] in ('bang', 'boom', 'hit'):
            k = min(N-s, int(.25*SR)); duck[s:s+k] = np.maximum(duck[s:s+k], np.linspace(1, 0, k)*c.get('gain', .8)) if k > 0 else None
    eng = engine_drone(J.get('tracks', {}), fps, dur)
    out = bed*(1-.45*duck) + mix + eng
    out = np.tanh(out*1.1)*.9
    st = np.stack([out, np.roll(out, 9)*.96 + out*.04], 1)   # tiny stereo width
    st = st[int(start*SR):]
    import wave
    w = wave.open(out_path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st, -1, 1)*32000).astype('<i2').tobytes()); w.close()
    print('audio ok', out_path, f'{len(st)/SR:.2f}s', len(J['cues']), 'cues')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
