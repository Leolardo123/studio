#!/usr/bin/env python3
"""Renderiza o vídeo, normaliza o áudio para -14 LUFS (pico < -1 dBTP) e escreve report.json.

Uso: python scripts/master.py <slug> [--draft]   (--draft: 540p rápido, sem masterização)
"""
import json, os, re, shutil, signal, subprocess, sys, threading, time
from common import ROOT, episode_dir, load_config, load_episode, out_dir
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


def _video_info(path):
    """(largura, altura, duração em s) do 1º stream de vídeo, ou None se ilegível."""
    try:
        wh = probe(path, "stream=width,height").splitlines()[0].split(",")
        return int(wh[0]), int(wh[1]), float(probe(path, "format=duration"))
    except Exception:
        return None


def drop_raw(raw, final):
    """O final é o raw com o áudio masterizado (vídeo copiado sem recodificar): depois de conferir o final, o raw é duplicado.
    Só remove se o final existe e bate com o raw (resolução e duração). KEEP_RAW=1 mantém o arquivo. Devolve True se removeu."""
    if os.environ.get("KEEP_RAW", "").lower() in ("1", "true", "yes", "sim"):
        print("raw.mp4 mantido (KEEP_RAW).")
        return False
    try:
        if not (raw.exists() and final.exists() and final.stat().st_size > 0.5 * raw.stat().st_size):
            print("raw.mp4 mantido: o final parece incompleto.")
            return False
        a, b = _video_info(raw), _video_info(final)
        if not a or not b or a[:2] != b[:2] or abs(a[2] - b[2]) > 0.5:
            print(f"raw.mp4 mantido: o final não confere com o raw ({a} x {b}).")
            return False
        size = raw.stat().st_size
        raw.unlink()
        print(f"raw.mp4 removido ({size / 1e6:.1f} MB): o vídeo está no final. Use KEEP_RAW=1 para mantê-lo.")
        return True
    except Exception as e:  # nunca derruba o render por causa da limpeza
        print("raw.mp4 mantido:", e)
        return False


def build_cartoon(slug, draft, raw, kind="cartoon"):
    """Motor de cartoon (cartoon/<slug>): áudio (stems sintetizados + mix a 50% da voz) -> quadros -> encode -> raw.mp4 / draft.mp4."""
    proj = ROOT / kind / slug
    v = subprocess.run(["node", "scripts/scenes_validate.mjs", slug], cwd=ROOT, capture_output=True, text=True)
    if v.returncode != 0:  # falha cedo, com a lista de problemas, em vez de um render quebrado
        sys.exit(v.stderr.strip() or "cenas inválidas")
    if not (proj / "web" / "story.js").exists():
        sys.exit(f"Sem {kind}/{slug}/web/story.js: rode python scripts/{'retro_new' if kind == 'retro' else 'cartoon_new'}.py {slug}")
    timing = json.loads((proj / "timing.json").read_text())
    total, fps = timing["total"], timing["fps"]
    voice = ROOT / "public" / slug / "voice.wav"
    if not voice.exists():
        sys.exit("Sem voz: rode python scripts/voice.py " + slug)
    if kind == "retro":   # personagens, cenários e modelos do story.js vão para a bible (aba Assets)
        subprocess.run(["node", "scripts/retro_bible.mjs", "save", slug], cwd=ROOT, capture_output=True, timeout=120)
        try:   # avisos de cena rasa (cenário vazio, câmera tremendo, texto fora da área segura); não bloqueia o render
            lint = subprocess.run(["node", "scripts/retro_lint.mjs", slug], cwd=ROOT, capture_output=True, text=True, timeout=120)
            if lint.stdout.strip():
                print(lint.stdout.strip(), flush=True)
        except Exception:
            pass
    write_progress(slug, stage="audio", label="Montando o áudio (música e SFX a 50% da voz)", pct=0, state="running", draft=draft)
    # áudio em 3 camadas (narração / música / efeitos): stems em out/<slug>/audio e mix.json aplicado por scripts/audio_mix.py
    run([sys.executable, "scripts/audio_mix.py", slug] + (["--remix"] if os.environ.get("REMIX_ONLY") else []))
    frames = out_dir(slug) / ("frames-draft" if draft else "frames")
    if draft or not os.environ.get("RESUME") and not frames.exists():
        shutil.rmtree(frames, ignore_errors=True)
    frames.mkdir(parents=True, exist_ok=True)
    only = os.environ.get("SCENES", "")
    if draft:   # rascunho: sempre completo e sem cache
        cmd = ["node", "scripts/cartoon_render.mjs", slug, "frames", f"0-{total - 1}", "--out", str(frames), "--q", "0.8"]
        run_render(cmd, slug, True)
    else:       # final: só as cenas que mudaram (impressão digital de 5 quadros por cena) ou as pedidas em SCENES / --full
        write_progress(slug, stage="bundle", label="Conferindo quais cenas mudaram", pct=0, state="running", draft=False)
        dcmd = ["node", "scripts/cartoon_render.mjs", slug, "delta", "--out", str(frames)]
        if only:
            dcmd += ["--scenes", only]
        if os.environ.get("FULL_RENDER"):
            dcmd += ["--full"]
        d = subprocess.run(dcmd, cwd=ROOT, capture_output=True, text=True)
        plan = next((json.loads(l[5:]) for l in d.stdout.splitlines() if l.startswith("PLAN ")), None)
        if d.returncode != 0 or not plan:
            sys.exit("Falha ao conferir as cenas: " + (d.stderr or d.stdout)[-400:])
        print(f"cenas a renderizar: {len(plan['dirty'])} ({plan['frames']}/{plan['total']} quadros) " + ", ".join(f"{k}:{v}" for k, v in plan["why"].items()), flush=True)
        if plan["ranges"]:
            run_render(["node", "scripts/cartoon_render.mjs", slug, "frames", plan["ranges"], "--out", str(frames), "--q", "0.95"], slug, False)
        nxt = frames / "manifest.next.json"
        if nxt.exists():
            os.replace(nxt, frames / "manifest.json")
        (proj / "work" / "dirty.json").write_text("[]")
    write_progress(slug, stage="encode", label="Codificando o vídeo", pct=100, state="running", draft=draft)
    vf = ["-vf", "scale=540:-2"] if draft else []
    run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(frames / "f%05d.jpg"), "-i", str(proj / "mix_raw.wav"),
         "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-preset", "veryfast" if draft else "slow", "-crf", "30" if draft else ("24" if kind == "retro" else "17"), "-pix_fmt", "yuv420p", *vf,
         "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(raw)])
    if draft or os.environ.get("CLEAN_FRAMES") or (kind == "retro" and not os.environ.get("KEEP_FRAMES")):   # o cache de quadros (~2 GB no retro) só fica com KEEP_FRAMES=1; sem ele cada render final refaz tudo
        shutil.rmtree(frames, ignore_errors=True)


BUILTIN_ENGINES = {"lowpoly", "explainer", "cartoon", "cartoon70", "retro", "imported"}


def custom_engine(e):
    return bool(e) and e not in BUILTIN_ENGINES and (ROOT / e / "kit").is_dir()


def build_ps2(slug, draft, raw, engine="ps2"):
    """Motor próprio (<engine>/<slug>; ps2 e os criados pela engenharia reversa): áudio -> quadros -> encode -> raw.mp4 / draft.mp4. Independente de cartoon/retro/lowpoly."""
    proj = ROOT / engine / slug
    if not (proj / "web" / "story.js").exists():
        sys.exit(f"Sem {engine}/{slug}/web/story.js: rode python scripts/engine_new.py {engine} {slug}")
    timing = json.loads((proj / "timing.json").read_text())
    total, fps = timing["total"], timing["fps"]
    if not (ROOT / "public" / slug / "voice.wav").exists():
        sys.exit("Sem voz: rode python scripts/voice.py " + slug)
    lint_js = ROOT / engine / "kit" / "tools" / "lint.mjs"
    if lint_js.exists():   # verificação própria do motor (colisões, boneco de costas…); só imprime, não bloqueia
        try:
            r = subprocess.run(["node", str(lint_js), slug], cwd=ROOT, capture_output=True, text=True, timeout=900)
            if r.stdout.strip():
                print(r.stdout.strip(), flush=True)
        except Exception:
            pass
    write_progress(slug, stage="audio", label="Montando o áudio (música e SFX a 50% da voz)", pct=0, state="running", draft=draft)
    run([sys.executable, "scripts/audio_mix.py", slug] + (["--remix"] if os.environ.get("REMIX_ONLY") else []))
    frames = out_dir(slug) / ("frames-draft" if draft else "frames")
    shutil.rmtree(frames, ignore_errors=True)
    frames.mkdir(parents=True, exist_ok=True)
    run_render(["node", "scripts/engine_render.mjs", engine, slug, "frames", f"0-{total - 1}", "--out", str(frames), "--q", "0.8" if draft else "0.95"], slug, draft)
    write_progress(slug, stage="encode", label="Codificando o vídeo", pct=100, state="running", draft=draft)
    vf = ["-vf", "scale=540:-2"] if draft else []
    run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(frames / "f%05d.jpg"), "-i", str(proj / "mix_raw.wav"),
         "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-preset", "veryfast" if draft else "slow", "-crf", "30" if draft else "17", "-pix_fmt", "yuv420p", *vf,
         "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(raw)])
    shutil.rmtree(frames, ignore_errors=True)


def refresh_scenes(slug):
    """Mantém episodes/<slug>/scenes.json (usado pelo painel Cenas) em dia; nunca derruba o render."""
    try:
        subprocess.run(["node", "scripts/scenes_index.mjs", slug], cwd=ROOT, capture_output=True, timeout=120)
    except Exception:
        pass


def main():
    slug, draft = sys.argv[1], "--draft" in sys.argv
    if "--scenes" in sys.argv:          # re-render só destas cenas (cartoon): --scenes id1,id2
        os.environ["SCENES"] = sys.argv[sys.argv.index("--scenes") + 1]
    if "--full" in sys.argv:
        os.environ["FULL_RENDER"] = "1"
    cfg, ep = load_config(), load_episode(slug)
    if "--no-music-fetch" not in sys.argv:      # trilha de uso livre (fetch_music.py): baixa uma faixa se o episódio não tiver e o modo for "free"
        from fetch_music import ensure as ensure_music
        ensure_music(slug); ep = load_episode(slug)
    out = out_dir(slug)
    eng = ep.get("engine")
    ps2 = custom_engine(eng)     # motores próprios (ps2 e os de skills reversas) usam o mesmo ramo, cada um na sua pasta
    cartoon = eng in ("cartoon", "retro") or ps2
    if not cartoon:
        run(["node", "scripts/sync.mjs"])
    gl = pick_gl()
    print("modo gl:", gl)
    raw = out / ("draft.mp4" if draft else "raw.mp4")
    if ps2:
        build_ps2(slug, draft, raw, eng)
    elif cartoon:
        build_cartoon(slug, draft, raw, ep.get("engine"))
    else:
        cmd = ["npx", "remotion", "render", "src/index.ts", slug, str(raw), "--props", json.dumps({"slug": slug}), "--codec", "h264", "--crf", "20" if not draft else "30", "--gl", gl]
        if os.environ.get("REMOTION_CONCURRENCY"):
            cmd += ["--concurrency", os.environ["REMOTION_CONCURRENCY"]]
        if draft:
            cmd += ["--scale", "0.5"]
        use_stems = (episode_dir(slug) / "mix.json").exists() or bool(ep.get("music"))   # 3 camadas ou trilha: renderiza sem áudio e mixa por fora (música -15 dB vs narração)
        if use_stems:
            run([sys.executable, "scripts/audio_mix.py", slug])
            silent = out / "video_silent.mp4"
            cmd[cmd.index(str(raw))] = str(silent); cmd += ["--muted"]
        run_render(cmd, slug, draft)
        if use_stems:
            run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(silent), "-i", str(out / "mix_raw.wav"), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(raw)])
            silent.unlink(missing_ok=True)
    if draft:
        refresh_scenes(slug)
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
    report["raw_removed"] = drop_raw(raw, final)
    # validação global quadro a quadro (todas as skills): saltos, piscas, tremor, congelado, preto -> out/<slug>/validacao/
    # só mede e imprime; o veredito é do agente validador (references/validador.md)
    refresh_scenes(slug)   # antes da medição: ela usa os limites de cena de scenes.json (se ficar velho, todo corte vira "salto")
    try:
        write_progress(slug, stage="validate", label="Validando o vídeo quadro a quadro", pct=100, state="running", draft=False)
        v = subprocess.run([sys.executable, "scripts/validate_video.py", slug], cwd=ROOT, capture_output=True, text=True, timeout=1800)
        line = (v.stdout.strip().splitlines() or [""])[-1]
        if line:
            print(line, flush=True)
        vr = json.loads((out / "validacao" / "report.json").read_text())
        report["validacao"] = {"ocorrencias": len(vr["ocorrencias"]), "bloqueia": vr["bloqueia"], "relatorio": f"out/{slug}/validacao/report.md"}
    except Exception as e:
        print("aviso: validação quadro a quadro falhou:", e, flush=True)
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
