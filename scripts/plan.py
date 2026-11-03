#!/usr/bin/env python3
"""Cria timeline.json a partir de words.json + shots do episode.json, e imprime o ritmo de cortes.

Cada shot tem "at": quando ele ENTRA. Formas aceitas:
  - número inteiro N          -> começa na N-ésima palavra (0 = início)
  - "palavra" ou "duas pal."  -> começa na primeira ocorrência (ignora pontuação/caixa)
  - {"t": 3.2}                -> segundos
O primeiro shot sempre começa em 0. O último vai até o fim da voz + tailSeconds.
"""
import json, math, re, shutil, sys
from common import ROOT, episode_dir, format_size, load_config, load_episode, out_dir, public_dir

norm = lambda s: re.sub(r"[^\w]", "", s.lower())


def find_phrase(words, phrase, after=0):
    toks = [norm(t) for t in phrase.split() if norm(t)]
    for i in range(after, len(words) - len(toks) + 1):
        if all(norm(words[i + j]["w"]) == toks[j] for j in range(len(toks))):
            return i
    return None


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug = sys.argv[1]
    cfg, ep = load_config(), load_episode(slug)
    wf = episode_dir(slug) / "words.json"
    if not wf.exists():
        sys.exit("words.json não existe: rode voice.py primeiro")
    W = json.loads(wf.read_text())
    words, fps = W["words"], cfg["fps"]
    fmt, width, height = format_size(cfg, ep)
    total = W["duration"] + cfg["tailSeconds"]
    shots = ep.get("shots") or sys.exit("episode.json não tem 'shots'")

    starts, last_idx = [], 0
    for n, s in enumerate(shots):
        at = s.get("at", 0 if n == 0 else None)
        if at is None:
            sys.exit(f"shot {s['id']} sem 'at'")
        if isinstance(at, dict):
            t = float(at["t"])
        else:
            if isinstance(at, int):
                idx = at
            else:
                idx = find_phrase(words, str(at), last_idx)
                if idx is None:
                    sys.exit(f"shot {s['id']}: não achei '{at}' no texto (depois da palavra {last_idx})")
            idx = min(idx, len(words) - 1)
            last_idx = idx
            t = 0.0 if n == 0 else words[idx]["start"]
        starts.append(0.0 if n == 0 else t)

    for a, b in zip(starts, starts[1:]):
        if b <= a:
            sys.exit("Os shots precisam estar em ordem cronológica de 'at'.")

    tl_shots = []
    for i, s in enumerate(shots):
        f0 = round(starts[i] * fps)
        f1 = round((starts[i + 1] if i + 1 < len(shots) else total) * fps)
        tl_shots.append({"id": s["id"], "from": f0, "dur": max(1, f1 - f0)})

    audio = {"voice": "voice.wav"}
    music = ep.get("music")
    if music:
        src = (ROOT / music) if not music.startswith("/") else None
        if src and src.exists():
            shutil.copy(src, public_dir(slug) / ("music" + src.suffix))
            audio["music"] = "music" + src.suffix
            audio["musicVolume"] = ep.get("musicVolume", 0.12)
        else:
            print(f"AVISO: música '{music}' não encontrada; seguindo sem trilha.")

    tl = {"fps": fps, "width": width, "height": height, "format": fmt, "durationInFrames": math.ceil(total * fps), "shots": tl_shots, "audio": audio}
    (episode_dir(slug) / "timeline.json").write_text(json.dumps(tl, indent=1))

    durs = [x["dur"] / fps for x in tl_shots]
    lines = ["# Shot list", "", f"Formato {fmt} {width}x{height}, {tl['durationInFrames']/fps:.1f}s, {len(shots)} shots", ""]
    for s, x in zip(shots, tl_shots):
        lines.append(f"- {s['id']}  {x['from']/fps:5.1f}s  ({x['dur']/fps:.1f}s)  {s.get('note','')}")
    (out_dir(slug) / "shotlist.md").write_text("\n".join(lines))

    first10 = sum(1 for x in tl_shots if x["from"] / fps < 10)
    print(f"{len(shots)} shots, {tl['durationInFrames']/fps:.1f}s total. Cortes nos primeiros 10s: {first10} ({first10*6}/min)")
    for s, d in zip(shots, durs):
        if d > 5.0:
            print(f"  ! {s['id']} dura {d:.1f}s: parado demais. Divida em dois ângulos ou mova a câmera.")
    if first10 < 3:
        print("  ! Abertura lenta: o gancho pede 3+ cortes nos 10s iniciais.")
    print("timeline.json escrito.")


if __name__ == "__main__":
    main()
