"""Headless shot renderer for a studio video.
blender -b --factory-startup -P tools/render.py -- <slug> <mode> [ids] [samples]
  mode: preview  middle frame of each shot, 25% res  -> videos/<slug>/preview/shot_XX.png
        still:T   one frame at time T, 50% res       -> videos/<slug>/preview/still_XX_T.png
        final     every frame, full res              -> videos/<slug>/frames/####.png (+ blend/shot_XX.blend)
        cues      build every shot, collect sfx() cues -> videos/<slug>/audio/cues.json (no rendering)
  ids : "all" (default), "1-20", "3,5,9-12"."""
import importlib.util, json, os, sys, time, traceback
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import shotkit
from rbx.core import F, CUES

argv = sys.argv[sys.argv.index("--") + 1:]
slug, mode = argv[0], argv[1]
sel = argv[2] if len(argv) > 2 else "all"
samples = int(argv[3]) if len(argv) > 3 else None
vdir = os.path.join(shotkit.STUDIO, "videos", slug)
spec = importlib.util.spec_from_file_location("video_shots", os.path.join(vdir, "shots.py"))
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
V = mod.V
ids = sorted(V.shots)
if sel != "all":
    ids = []
    for part in sel.split(","):
        if "-" in part:
            a, b = part.split("-"); ids += [i for i in range(int(a), int(b) + 1) if i in V.shots]
        else:
            ids.append(int(part))
for d in ("preview", "frames", "blend", "audio"):
    os.makedirs(os.path.join(vdir, d), exist_ok=True)
log = open(os.path.join(vdir, f"render_log_{mode.split(':')[0]}.txt"), "a", encoding="utf-8")


SHADOW_LIGHTS = 8  # EEVEE: muitas luzes com sombra estouram o buffer ("Shadow buffer full") e cada quadro leva 10 s+


def shadow_budget():
    """Só as SHADOW_LIGHTS luzes mais fortes (que não são sol) fazem sombra; as de enfeite só iluminam."""
    sc = bpy.context.scene
    try:
        sc.eevee.shadow_pool_size = "1024"
    except Exception:
        pass
    ls = [o for o in sc.objects if o.type == "LIGHT" and o.data.type != "SUN" and o.data.use_shadow and not o.hide_render]
    ls.sort(key=lambda o: -o.data.energy)
    for o in ls[SHADOW_LIGHTS:]:
        o.data.use_shadow = False
    return len(ls) - SHADOW_LIGHTS if len(ls) > SHADOW_LIGHTS else 0


# barra de progresso do app: studio/out/<slug>/progress.json (mesmo formato do master.py)
PROG = os.path.join(os.path.dirname(shotkit.STUDIO), "out", slug, "progress.json")
_pg = {"k": 0, "n": 1, "i": 0, "f0": 0, "f1": 1}


def progress(state="running", label=None, pct=None):
    try:
        os.makedirs(os.path.dirname(PROG), exist_ok=True)
        if pct is None:
            sc = bpy.context.scene
            frac = (sc.frame_current - _pg["f0"]) / max(1, _pg["f1"] - _pg["f0"] + 1)
            pct = int(100 * (_pg["k"] + min(max(frac, 0), 1)) / _pg["n"])
        j = {"slug": slug, "updated": time.time(), "stage": "blender", "pct": pct, "state": state,
             "label": label or f"Blender: cena {_pg['i']} ({_pg['k'] + 1}/{_pg['n']})"}
        tmp = PROG + ".tmp"; json.dump(j, open(tmp, "w")); os.replace(tmp, PROG)
    except Exception:
        pass


def say(*a):
    m = " ".join(str(x) for x in a); print(m, flush=True); log.write(m + "\n"); log.flush()


probs = V.check()
for p in probs:
    say("TIMELINE:", p)
all_cues = []
for i in ids:
    t0 = time.time()
    try:
        if mode == "preview":
            S = V.build(i, samples=samples or 8, pct=25)
            off = shadow_budget()
            if off: say(f"shot {i:02d}: sombra desligada em {off} luzes fracas")
            sc = bpy.context.scene; sc.render.use_motion_blur = False
            sc.frame_set((F(S["t0"]) + F(S["t1"]) - 1) // 2)
            sc.render.filepath = os.path.join(vdir, "preview", f"shot_{i:02d}.png")
            bpy.ops.render.render(write_still=True)
        elif mode.startswith("still"):
            t = float(mode.split(":")[1])
            S = V.build(i, samples=samples or 16, pct=50)
            off = shadow_budget()
            if off: say(f"shot {i:02d}: sombra desligada em {off} luzes fracas")
            sc = bpy.context.scene; sc.frame_set(F(t))
            sc.render.filepath = os.path.join(vdir, "preview", f"still_{i:02d}_{t:.2f}.png")
            bpy.ops.render.render(write_still=True)
        elif mode == "final":
            S = V.build(i, samples=samples or 24, pct=100)
            off = shadow_budget()
            if off: say(f"shot {i:02d}: sombra desligada em {off} luzes fracas")
            sc = bpy.context.scene
            sc.render.filepath = os.path.join(vdir, "frames", "")
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(vdir, "blend", f"shot_{i:02d}.blend"), copy=True)
            _pg.update(k=ids.index(i), n=len(ids), i=i, f0=sc.frame_start, f1=sc.frame_end)
            if not _pg.get("hooked"):
                bpy.app.handlers.render_write.append(lambda *_: progress()); _pg["hooked"] = True
            progress()
            bpy.ops.render.render(animation=True)
        elif mode == "cues":
            S = V.build(i, samples=1, pct=10)
            all_cues += [dict(c, shot=i) for c in CUES]
        say(f"shot {i:02d} ok {time.time() - t0:.1f}s")
    except Exception:
        say(f"shot {i:02d} FAILED\n" + traceback.format_exc())
if mode == "final":
    progress("running", "Blender terminou: montando áudio e legendas", 100)
if mode == "cues":
    all_cues.sort(key=lambda c: c["t"])
    json.dump(all_cues, open(os.path.join(vdir, "audio", "cues.json"), "w"), indent=1)
    say(f"cues: {len(all_cues)} -> audio/cues.json")
log.close()
