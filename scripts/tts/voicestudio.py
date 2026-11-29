"""VoiceStudio (local, sem chave, sem créditos): TTS pela API local do app VoiceStudio (http://127.0.0.1:3900, OmniVoice etc.).

synthesize(text, prof, key=None) -> {"audio_base64", "format": "wav", "words": [{w, start, end}], "timing": <origem>}
Perfil (bible/voices/<id>.json): provider "voicestudio", voiceId = id do perfil no VoiceStudio, model = engine (padrão: engine ativo),
language (pt, pt-BR...), speed, emotion (vira "instruct", ex.: "male, low pitch").
Tempos por palavra, na ordem: 1) ASR do próprio VoiceStudio (/v1/audio/transcriptions); 2) faster-whisper do venv do VoiceStudio
com um modelo já baixado no cache do Hugging Face; 3) estimativa por sílabas + pausas detectadas (ffmpeg silencedetect).
As palavras do ASR são alinhadas ao texto do roteiro, então a legenda sempre mostra o texto escrito.
Variáveis: VOICESTUDIO_URL (padrão http://127.0.0.1:3900), VOICESTUDIO_PYTHON, VOICESTUDIO_WHISPER (repo do modelo).
"""
import base64, difflib, json, os, re, subprocess, tempfile, unicodedata, urllib.error, urllib.request, uuid
from pathlib import Path
from . import TTSError

API = os.environ.get("VOICESTUDIO_URL", "http://127.0.0.1:3900").rstrip("/")
VENV_PY = os.environ.get("VOICESTUDIO_PYTHON", str(Path.home() / ".config/VoiceStudio/runtime/project/.venv/bin/python"))
HF_HUB = Path(os.environ.get("HF_HUB_CACHE") or Path(os.environ.get("HF_HOME", Path.home() / ".cache/huggingface")) / "hub")
WHISPERS = [os.environ.get("VOICESTUDIO_WHISPER", ""), "Systran/faster-whisper-large-v3", "deepdml/faster-whisper-large-v3-turbo-ct2",
            "Systran/faster-whisper-medium", "Systran/faster-whisper-small"]


def _req(path, data=None, headers=None, method=None, timeout=600):
    req = urllib.request.Request(API + path, data=data, headers=headers or {}, method=method or ("POST" if data is not None else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read(), r.headers.get("Content-Type", "")
    except urllib.error.HTTPError as e:
        b = e.read().decode("utf-8", "replace")
        raise TTSError("other", f"VoiceStudio HTTP {e.code}: {b[:300]}", e.code)
    except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
        raise TTSError("other", f"VoiceStudio não respondeu em {API} ({e}). Abra o app VoiceStudio (~/.local/bin/VoiceStudio) e tente de novo.")


def health():
    return json.loads(_req("/health", timeout=5)[0])


def lang2(prof):
    return (prof.get("language") or "pt").split("-")[0].lower()[:2]


def _speech(text, prof):
    body = {"input": text, "voice": prof["voiceId"], "response_format": "wav", "speed": float(prof.get("speed") or 1.0), "language": lang2(prof)}
    if prof.get("model"):
        body["model"] = prof["model"]
    if prof.get("emotion"):
        body["instruct"] = prof["emotion"]
    audio, ct = _req("/v1/audio/speech", json.dumps(body).encode(), {"Content-Type": "application/json"})
    if not audio[:4] == b"RIFF":
        raise TTSError("other", f"VoiceStudio devolveu algo que não é WAV ({ct}): {audio[:200]!r}")
    return audio


def synthesize(text, prof, key=None):
    """VoiceStudio limita 4096 caracteres por pedido: textos maiores são divididos em frases e concatenados."""
    parts = _chunks(text, int(os.environ.get("VOICESTUDIO_CHUNK", "3500")))   # VOICESTUDIO_CHUNK menor = menos memória de GPU por pedido
    with tempfile.TemporaryDirectory() as td:
        files = []
        for i, part in enumerate(parts):
            if len(parts) > 1:
                print(f"  voicestudio: trecho {i + 1}/{len(parts)}")
            f = Path(td) / f"p{i}.wav"; f.write_bytes(_speech(part, prof)); files.append(f)
        wav = Path(td) / "voice.wav"
        if len(files) == 1:
            wav = files[0]
        else:
            lst = Path(td) / "list.txt"; lst.write_text("".join(f"file '{f}'\n" for f in files))
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(wav)], check=True)
        words, origin = word_times(text, wav, prof)
        return {"audio_base64": base64.b64encode(wav.read_bytes()).decode(), "format": "wav", "words": words, "timing": origin}


def _chunks(text, limit):
    if len(text) <= limit:
        return [text]
    out, cur = [], ""
    for s in re.split(r"(?<=[.!?…])\s+", text):
        if cur and len(cur) + len(s) + 1 > limit:
            out.append(cur); cur = s
        else:
            cur = (cur + " " + s).strip()
    return out + ([cur] if cur else [])


# ------------------------------------------------------------------ tempos por palavra
def word_times(text, wav, prof):
    lang = lang2(prof)
    for name, fn in (("ASR do VoiceStudio", _asr_api), ("faster-whisper local", _asr_local)):
        try:
            asr = fn(wav, lang)
            if asr:
                print(f"  tempos por palavra: {name}")
                return align(text, asr, _duration(wav)), name
        except Exception as e:
            print(f"  tempos por palavra: {name} indisponível ({str(e)[:160]})")
    print("  tempos por palavra: estimativa (sílabas + pausas). Para tempos exatos instale um modelo Whisper no VoiceStudio (Model Catalogue).")
    return estimate(text, wav), "estimativa"


def _asr_api(wav, lang):
    b = "----vs" + uuid.uuid4().hex
    fields = [("model", "whisper-1"), ("response_format", "verbose_json"), ("timestamp_granularities[]", "word"), ("language", lang)]
    body = b"".join(f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode() for k, v in fields)
    body += f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"voice.wav\"\r\nContent-Type: audio/wav\r\n\r\n".encode() + Path(wav).read_bytes() + f"\r\n--{b}--\r\n".encode()
    raw, _ = _req("/v1/audio/transcriptions", body, {"Content-Type": f"multipart/form-data; boundary={b}"})
    d = json.loads(raw)
    words = d.get("words") or [w for s in d.get("segments") or [] for w in s.get("words") or []]
    return [{"w": w["word"].strip(), "start": float(w["start"]), "end": float(w["end"])} for w in words if w.get("word", "").strip()]


LOCAL_ASR = r"""
import json, sys
from faster_whisper import WhisperModel
path, wav, lang, dev = sys.argv[1:5]
m = WhisperModel(path, device=dev, compute_type="float16" if dev == "cuda" else "int8")
segs, _ = m.transcribe(wav, language=lang, word_timestamps=True, beam_size=5, vad_filter=False)
print(json.dumps([{"w": w.word.strip(), "start": w.start, "end": w.end} for s in segs for w in (s.words or [])]))
"""


def _local_model():
    for repo in filter(None, WHISPERS):
        snaps = HF_HUB / ("models--" + repo.replace("/", "--")) / "snapshots"
        for s in sorted(snaps.glob("*")) if snaps.exists() else []:
            if (s / "model.bin").exists():
                return s
    return None


def _asr_local(wav, lang):
    model = _local_model()
    if not Path(VENV_PY).exists() or not model:
        raise RuntimeError("sem python do VoiceStudio ou sem modelo faster-whisper no cache")
    site = next(Path(VENV_PY).parent.parent.glob("lib/python3*/site-packages"), None)
    libs = [site / p for p in ("cudnn8_compat/nvidia/cudnn/lib", "nvidia/cublas/lib", "nvidia/cuda_runtime/lib")] if site else []
    env = {**os.environ, "LD_LIBRARY_PATH": ":".join([str(p) for p in libs if p.exists()] + [os.environ.get("LD_LIBRARY_PATH", "")])}
    err = ""
    for dev in ("cuda", "cpu"):                  # processo separado por dispositivo: falha de lib CUDA derruba o processo, não dá para capturar
        r = subprocess.run([VENV_PY, "-I", "-c", LOCAL_ASR, str(model), str(wav), lang, dev], capture_output=True, text=True, timeout=1800, env=env)
        if r.returncode == 0 and r.stdout.strip():
            return json.loads(r.stdout.strip().splitlines()[-1])
        err = (r.stderr.strip().splitlines() or [f"saída {r.returncode}"])[-1]
    raise RuntimeError(err)


def _norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return "".join(c for c in w if c.isalnum())


def align(text, asr, dur):
    """Tempos do ASR aplicados às palavras do roteiro (difflib); palavras sem par são interpoladas entre vizinhas."""
    script = text.split()
    a, b = [_norm(w) for w in script], [_norm(w["w"]) for w in asr]
    times = [None] * len(script)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                times[i1 + k] = (asr[j1 + k]["start"], asr[j1 + k]["end"])
        elif tag == "replace" and j2 > j1:       # ex.: "1945" vs "mil novecentos..." -> divide o trecho do ASR por tamanho
            s0, e0 = asr[j1]["start"], asr[j2 - 1]["end"]
            lens = [max(len(x), 1) for x in a[i1:i2]]; tot, acc = sum(lens), 0
            for k, L in enumerate(lens):
                times[i1 + k] = (s0 + (e0 - s0) * acc / tot, s0 + (e0 - s0) * (acc + L) / tot); acc += L
    i = 0
    while i < len(times):                       # lacunas: interpola entre o fim anterior e o início seguinte
        if times[i] is None:
            j = i
            while j < len(times) and times[j] is None:
                j += 1
            lo = times[i - 1][1] if i else 0.0
            hi = times[j][0] if j < len(times) else dur
            n = j - i
            for k in range(n):
                times[i + k] = (lo + (hi - lo) * k / n, lo + (hi - lo) * (k + 1) / n)
            i = j
        else:
            i += 1
    return [{"w": w, "start": round(s, 3), "end": round(max(e, s + 0.02), 3)} for w, (s, e) in zip(script, times)]


def _duration(wav):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)]).decode().strip())


def _syl(w):
    return max(1, len(re.findall(r"[aeiouyáéíóúâêôãõàü]+", w.lower())))


def estimate(text, wav):
    """Sem ASR: distribui a fala entre as pausas detectadas, palavra a palavra pelo número de sílabas."""
    dur = _duration(wav)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", "silencedetect=noise=-35dB:d=0.18", "-f", "null", "-"], capture_output=True, text=True)
    sil = [(float(a), float(b)) for a, b in zip(re.findall(r"silence_start: ([\d.]+)", r.stderr), re.findall(r"silence_end: ([\d.]+)", r.stderr))]
    speech, t = [], 0.0
    for s, e in sil:
        if s - t > 0.05:
            speech.append((t, s))
        t = e
    if dur - t > 0.05:
        speech.append((t, dur))
    speech = speech or [(0.0, dur)]
    words = text.split(); syl = [_syl(w) for w in words]; total = sum(syl)
    span = sum(e - s for s, e in speech)
    out, acc = [], 0.0

    def at(x):                                   # posição x (0..span) na fala -> tempo real pulando silêncios
        for s, e in speech:
            if x <= e - s:
                return s + x
            x -= e - s
        return dur
    for w, n in zip(words, syl):
        a0 = acc; acc += span * n / total
        out.append({"w": w, "start": round(at(a0), 3), "end": round(at(acc), 3)})
    return out
