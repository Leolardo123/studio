#!/usr/bin/env python3
"""Detecta GPU e escolhe o modo --gl do Remotion que realmente funciona nesta máquina.

Uso: python scripts/gpu.py            (usa o cache de out/gl.json, ou testa se não houver)
     python scripts/gpu.py --probe    (refaz a detecção e os testes)

O modo só vale se o renderer WebGL não for SwiftShader/llvmpipe (scripts/glcheck.mjs).
Ordem de teste: com GPU visível (nvidia-smi ou /dev/dri/renderD*): egl, angle-egl, vulkan, angle, swangle.
Sem GPU: angle, swangle. O primeiro modo que renderiza um still de teste vence.
REMOTION_GL no ambiente sempre tem prioridade e dispensa o teste.

Limite honesto: o teste prova que o modo funciona, não que o Chromium está de fato usando a GPU
(o modo 'angle' pode cair em software sem avisar). Se o tempo por frame continuar alto, confira com nvidia-smi
durante o render se há uso de GPU.
"""
import glob, json, os, shutil, subprocess, sys, time
from common import ROOT

CACHE = ROOT / "out" / "gl.json"


def detect_hw():
    hw = {"nvidia": False, "dri": False, "names": []}
    if shutil.which("nvidia-smi"):
        r = subprocess.run(["nvidia-smi", "-L"], capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip():
            hw["nvidia"] = True
            hw["names"] += r.stdout.strip().splitlines()
    if glob.glob("/dev/dri/renderD*"):
        hw["dri"] = True
    if shutil.which("lspci"):
        r = subprocess.run(["lspci"], capture_output=True, text=True)
        hw["names"] += [l.split(": ", 1)[-1] for l in r.stdout.splitlines() if any(k in l for k in ("VGA", "3D controller", "Display controller"))]
    return hw


def candidates(hw):
    return ["vulkan", "egl", "angle-egl", "angle", "swangle"] if (hw["nvidia"] or hw["dri"]) else ["angle", "swangle"]


def probe(gl, timeout=240):
    out = ROOT / "out" / ".glprobe.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.unlink(missing_ok=True)
    t0 = time.time()
    try:
        r = subprocess.run(["npx", "remotion", "still", "src/index.ts", "Preview", str(out), f"--gl={gl}", "--frame=0"],
                           cwd=ROOT, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return False, timeout
    ok = r.returncode == 0 and out.exists() and out.stat().st_size > 0
    out.unlink(missing_ok=True)
    return ok, round(time.time() - t0, 1)


def is_software(gl):
    """True se o modo cai em rasterização por CPU (SwiftShader/llvmpipe), mesmo "funcionando"."""
    try:
        r = subprocess.run(["node", "scripts/glcheck.mjs", gl], cwd=ROOT, capture_output=True, text=True, timeout=120)
    except subprocess.TimeoutExpired:
        return True
    return r.returncode != 0 or any(k in r.stdout.lower() for k in ("swiftshader", "llvmpipe", "software", "sem webgl"))


def pick_gl(force=False, quiet=False):
    if os.environ.get("REMOTION_GL"):
        return os.environ["REMOTION_GL"]
    if CACHE.exists() and not force:
        return json.loads(CACHE.read_text())["gl"]
    subprocess.run(["node", "scripts/sync.mjs"], cwd=ROOT, check=True, capture_output=True)
    hw = detect_hw()
    if not quiet:
        print("GPU:", "; ".join(hw["names"]) if hw["names"] else "nenhuma detectada", f"(nvidia={hw['nvidia']}, dri={hw['dri']})")
    tried = []
    for gl in candidates(hw):
        ok, secs = probe(gl)
        tried.append({"gl": gl, "ok": ok, "seconds": secs})
        if not quiet:
            print(f"  teste --gl={gl}: {'ok' if ok else 'falhou'} ({secs}s, inclui bundle)")
        hw_gpu = hw["nvidia"] or hw["dri"]
        if ok and hw_gpu and gl not in ("angle", "swangle") and is_software(gl):
            ok = False
            if not quiet:
                print(f"  --gl={gl} cai em software (CPU): descartado")
        if ok:
            CACHE.write_text(json.dumps({"gl": gl, "hw": hw, "tried": tried}, indent=1, ensure_ascii=False))
            return gl
    sys.exit("Nenhum modo WebGL funcionou. Instale as dependências do Chromium (libnss3, libgbm1, etc.) e veja a saída de `npx remotion still ... --gl=swangle`.")


if __name__ == "__main__":
    gl = pick_gl(force="--probe" in sys.argv)
    print("modo escolhido:", gl)
