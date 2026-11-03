#!/usr/bin/env python3
"""Renderiza o vídeo, normaliza o áudio para -14 LUFS (pico < -1 dBTP) e escreve report.json.

Uso: python scripts/master.py <slug> [--draft]   (--draft: 540p rápido, sem masterização)
"""
import json, os, subprocess, sys
from common import ROOT, load_config, load_episode, out_dir
from gpu import pick_gl


def run(cmd, **kw):
    print("$", " ".join(map(str, cmd)))
    return subprocess.run(cmd, cwd=ROOT, check=True, **kw)


def probe(path, entry):
    return subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", entry, "-of", "csv=p=0", str(path)]).decode().strip()


def main():
    slug, draft = sys.argv[1], "--draft" in sys.argv
    cfg, ep = load_config(), load_episode(slug)
    out = out_dir(slug)
    run(["node", "scripts/sync.mjs"])
    gl = pick_gl()
    print("modo gl:", gl)
    raw = out / ("draft.mp4" if draft else "raw.mp4")
    cmd = ["npx", "remotion", "render", "src/index.ts", slug, str(raw), "--props", json.dumps({"slug": slug}), "--codec", "h264", "--crf", "20" if not draft else "30", "--gl", gl]
    if os.environ.get("REMOTION_CONCURRENCY"):
        cmd += ["--concurrency", os.environ["REMOTION_CONCURRENCY"]]
    if draft:
        cmd += ["--scale", "0.5"]
    run(cmd)
    if draft:
        print("rascunho:", raw)
        return
    I, TP = cfg["loudnessLUFS"], cfg["truePeakdB"]
    flt = f"loudnorm=I={I}:TP={TP}:LRA=11"
    # 1ª passada: mede
    p = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", flt + ":print_format=json", "-vn", "-f", "null", "-"], capture_output=True, text=True)
    j = json.loads(p.stderr[p.stderr.rfind("{"):p.stderr.rfind("}") + 1])
    flt2 = f"loudnorm=I={I}:TP={TP}:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
    final = out / f"{slug}-final.mp4"
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-c:v", "copy", "-af", flt2, "-ar", "44100", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(final)])
    # 2ª medição do resultado final
    q = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(final), "-af", f"loudnorm=I={I}:TP={TP}:print_format=json", "-vn", "-f", "null", "-"], capture_output=True, text=True)
    k = json.loads(q.stderr[q.stderr.rfind("{"):q.stderr.rfind("}") + 1])
    costs = out / "costs.json"
    report = {
        "slug": slug, "file": str(final), "duration_s": round(float(probe(final, "format=duration")), 2),
        "resolution": subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=s=x:p=0", str(final)]).decode().strip(),
        "loudness_lufs": float(k["input_i"]), "true_peak_db": float(k["input_tp"]),
        "elevenlabs_credits": json.loads(costs.read_text())["total_credits"] if costs.exists() else 0,
    }
    (out / "report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
