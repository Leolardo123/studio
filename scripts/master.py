#!/usr/bin/env python3
"""Renderiza o vídeo, normaliza o áudio para -14 LUFS (pico < -1 dBTP) e escreve report.json.

Uso: python scripts/master.py <slug> [--draft]   (--draft: 540p rápido, sem masterização)
"""
import json, os, re, shutil, signal, subprocess, sys, threading, time
from common import ROOT, load_config, load_episode, out_dir
from gpu import pick_gl


def run(cmd, **kw):
    print("$", " ".join(map(str, cmd)))
    return subprocess.run(cmd, cwd=ROOT, check=True, **kw)


def write_progress(slug, **kw):
    """Estado do render em out/<slug>/progress.json (o app lê e mostra a barra de progresso)."""
    f = out_dir(slug) / "progress.json"
    tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps({"slug": slug, "updated": time.time(), **kw}, ensure_ascii=False))
    os.replace(tmp, f)


def gpu_stats():
    """Temperatura (°C), potência (W) e uso (%) da GPU NVIDIA; None se não houver nvidia-smi."""
    if not shutil.which("nvidia-smi"):
        return None
    try:
        r = subprocess.run(["nvidia-smi", "--query-gpu=temperature.gpu,power.draw,utilization.gpu", "--format=csv,noheader,nounits"],
                           capture_output=True, text=True, timeout=5)
        t, w, u = [float(x) for x in r.stdout.strip().splitlines()[0].split(",")]
        return {"temp": t, "power": w, "util": u}
    except Exception:
        return None


def kill_tree(p):
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/pid", str(p.pid), "/T", "/F"], capture_output=True)
        else:
            os.killpg(p.pid, signal.SIGTERM)
    except Exception:
        p.terminate()


def run_render(cmd, slug, draft):
    """Roda o `remotion render` lendo o progresso (Bundling %, Rendered N/T), gravando progress.json e
    vigiando a temperatura da GPU: acima de GPU_TEMP_MAX (padrão 88 °C; 0 desliga) o render é interrompido."""
    print("$", " ".join(map(str, cmd)), flush=True)
    tmax = float(os.environ.get("GPU_TEMP_MAX", "88") or 0)
    label = "Rascunho" if draft else "Render"
    st = {"stage": "bundle", "label": f"{label}: preparando", "pct": 0, "frame": 0, "total": 0, "eta": "", "draft": draft, "state": "running"}
    gpu, guard = {}, {"abort": False, "stop": False}
    lock = threading.Lock()

    def push():
        with lock:
            write_progress(slug, **st, gpu=gpu or None)

    def watchdog():
        while not guard["stop"]:
            g = gpu_stats()
            if g:
                gpu.update(g)
                if tmax > 0 and g["temp"] >= tmax and not guard["abort"]:
                    guard["abort"] = True
                    print(f"\nGPU a {g['temp']:.0f} °C (limite {tmax:.0f} °C): render interrompido por segurança. "
                          "Reduza a carga (perfil 'Leve' ou 'Sem GPU' no app, ou REMOTION_CONCURRENCY=1) e rode de novo.", flush=True)
                    kill_tree(p)
                    return
                push()
            for _ in range(30):
                if guard["stop"]:
                    return
                time.sleep(0.1)

    p = subprocess.Popen(cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1,
                         **({} if os.name == "nt" else {"start_new_session": True}))
    push()
    threading.Thread(target=watchdog, daemon=True).start()
    last_push, last_print = 0.0, -1
    for line in p.stdout:  # modo texto: \r e \n separam linhas
        line = line.strip()
        if not line or line.startswith(("Copying public", "npm notice")):
            continue
        m = re.match(r"Bundling (\d+)%", line)
        if m:
            st.update(stage="bundle", label=f"{label}: preparando", pct=int(m.group(1)))
        else:
            m = re.match(r"Rendered (\d+)/(\d+)(?:, time remaining: (.+))?", line)
            if m:
                fr, tot = int(m.group(1)), int(m.group(2))
                st.update(stage="render", label=f"{label}: renderizando", frame=fr, total=tot, pct=int(100 * fr / max(tot, 1)), eta=m.group(3) or "")
                if st["pct"] // 10 != last_print:
                    last_print = st["pct"] // 10
                    print(f"  {st['pct']}%  {fr}/{tot} quadros" + (f"  restam {st['eta']}" if st["eta"] else "") + (f"  GPU {gpu.get('temp', 0):.0f}°C {gpu.get('power', 0):.0f}W" if gpu else ""), flush=True)
            elif not re.match(r"(Getting compositions|Composition|Codec|Output|Concurrency|Bundled)", line):
                print(line, flush=True)
        if time.time() - last_push > 0.4:
            last_push = time.time()
            push()
    code = p.wait()
    guard["stop"] = True
    if guard["abort"]:
        st.update(state="aborted", label=f"{label}: interrompido (GPU quente)")
        push()
        sys.exit(3)
    if code != 0:
        st.update(state="error", label=f"{label}: falhou (código {code})")
        push()
        sys.exit(code)
    st.update(stage="render", pct=100, frame=st["total"], eta="")
    push()
    return gpu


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
    run_render(cmd, slug, draft)
    if draft:
        write_progress(slug, stage="done", label="Rascunho pronto", pct=100, state="done", draft=True, file=str(raw))
        print("rascunho:", raw)
        return
    write_progress(slug, stage="audio", label="Masterizando o áudio (-14 LUFS)", pct=100, state="running", draft=False)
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
    write_progress(slug, stage="done", label="Vídeo final pronto", pct=100, state="done", draft=False, file=str(final))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as e:  # ffmpeg etc.: o app precisa saber que falhou
        if len(sys.argv) > 1 and (out_dir(sys.argv[1]) / "progress.json").exists():
            write_progress(sys.argv[1], stage="error", label=f"Falhou: {os.path.basename(str(e.cmd[0]))}", pct=0, state="error")
        raise
