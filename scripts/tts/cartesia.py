"""Cartesia (Sonic): POST /tts/sse com add_timestamps -> PCM s16le 44,1 kHz + tempos por palavra.
Auth: Bearer (documentação atual) com fallback X-API-Key. A versão da API vem de studio.config.json voice.providers.cartesia.version."""
import base64, json, urllib.error, urllib.request
from . import TTSError

import os
API = os.environ.get("CARTESIA_API_BASE", "https://api.cartesia.ai")
DEFAULT_VERSION = "2026-03-01"
SR = 44100


def classify(status, body):
    low = (body or "").lower()
    if "quota_exceeded" in low or "insufficient" in low and "credit" in low or status == 402:
        return "quota"
    if "concurrency_limited" in low or status == 429:
        return "rate"
    if status in (401, 403):
        return "auth"
    return "other"


def headers(key, version, mode):
    h = {"Cartesia-Version": version or DEFAULT_VERSION, "Content-Type": "application/json", "Accept": "text/event-stream"}
    h["Authorization" if mode == "bearer" else "X-API-Key"] = f"Bearer {key}" if mode == "bearer" else key
    return h


def _events(resp):
    for raw in resp:
        line = raw.decode("utf-8", "replace").strip()
        if line.startswith("data:"):
            d = line[5:].strip()
            if d and d != "[DONE]":
                try:
                    yield json.loads(d)
                except ValueError:
                    continue


def _request(body, key, version, mode):
    req = urllib.request.Request(f"{API}/tts/sse", data=json.dumps(body).encode(), headers=headers(key, version, mode), method="POST")
    pcm, words, last_end, offset = bytearray(), [], 0.0, 0.0
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            for ev in _events(r):
                t = ev.get("type")
                if t == "chunk" and ev.get("data"):
                    pcm += base64.b64decode(ev["data"])
                elif t == "timestamps":
                    wt = ev.get("word_timestamps") or {}
                    ws, ss, es = wt.get("words") or [], wt.get("start") or [], wt.get("end") or []
                    if ws and ss and ss[0] + offset < last_end - 0.05:       # tempos reiniciaram a cada bloco: acumula
                        offset = last_end
                    for w, s, e in zip(ws, ss, es):
                        words.append({"w": w, "start": round(s + offset, 3), "end": round(e + offset, 3)}); last_end = e + offset
                elif t == "error":
                    msg = json.dumps(ev)[:300]
                    raise TTSError(classify(ev.get("status_code"), msg), f"Cartesia: {msg}", ev.get("status_code"))
    except urllib.error.HTTPError as e:
        b = e.read().decode("utf-8", "replace")
        raise TTSError(classify(e.code, b), f"Cartesia HTTP {e.code}: {b[:240]}", e.code)
    except (urllib.error.URLError, TimeoutError) as e:
        raise TTSError("other", f"Cartesia sem resposta: {e}")
    return bytes(pcm), words


def synthesize(text, prof, key):
    gc = {k: v for k, v in {"speed": prof.get("speed"), "volume": prof.get("volume"), "emotion": prof.get("emotion")}.items() if v not in (None, "")}
    if "speed" in gc:
        gc["speed"] = max(0.6, min(1.5, float(gc["speed"])))
    body = {"model_id": prof.get("model") or "sonic-3", "transcript": text, "voice": {"mode": "id", "id": prof["voiceId"]},
            "output_format": {"container": "raw", "encoding": "pcm_s16le", "sample_rate": SR}, "add_timestamps": True, "use_normalized_timestamps": False}
    if prof.get("language"):
        body["language"] = prof["language"][:2]
    if gc:
        body["generation_config"] = gc
    version = prof.get("version") or DEFAULT_VERSION
    try:
        pcm, words = _request(body, key, version, "bearer")
    except TTSError as e:
        if e.kind != "auth":
            raise
        pcm, words = _request(body, key, version, "xapikey")   # a documentação mistura Bearer e X-API-Key
    if not pcm:
        raise TTSError("other", "Cartesia não devolveu áudio")
    if not words:
        raise TTSError("other", "Cartesia não devolveu timestamps por palavra (add_timestamps)")
    return {"audio_base64": base64.b64encode(pcm).decode(), "format": "pcm_s16le_44100_mono", "words": words}
