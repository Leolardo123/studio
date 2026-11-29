#!/usr/bin/env python3
"""Build do motor pixel-engineering: cena .js -> final.mp4 (1080x1920, 30 fps, H.264+AAC, -14 LUFS/-1 dBTP). Isolado: só usa este kit.
uso: python3 build.py <cena.js> <pasta_saida> [--stills 1,4.5,9 | --check | --from s --to s]"""
import os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
scene, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
r = subprocess.run(['node', os.path.join(here, 'render.mjs'), scene, out] + sys.argv[3:])
if r.returncode == 2: print('!! incoerencia mecanica detectada - veja check.json'); sys.exit(2)
if r.returncode != 0: sys.exit(r.returncode)
if '--stills' in sys.argv or '--check' in sys.argv: sys.exit(0)
subprocess.run([sys.executable, os.path.join(here, 'audio.py'), os.path.join(out, 'cues.json'), os.path.join(out, 'audio.wav')], check=True)
final = os.path.join(out, 'final.mp4')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(out, 'video_silent.mp4'), '-i', os.path.join(out, 'audio.wav'),
                '-af', 'loudnorm=I=-14:TP=-1:LRA=11', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', final], check=True)
print('FINAL ->', final)
