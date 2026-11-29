"""ElevenLabs: text-to-speech com timestamps por caractere (formato de resposta preservado para o cache antigo)."""
import json, urllib.error, urllib.request
from . import TTSError

import os
API = os.environ.get("ELEVENLABS_API_BASE", "https://api.elevenlabs.io")


def classify(status, body):
    low = (body or "").lower()
    if "paid_plan_required" in low or "cannot use library voices" in low:   # voz da Voice Library: a API só libera em plano pago
        return "plan"
    if "quota_exceeded" in low or "exceeds your quota" in low or "credits" in low and status in (401, 402, 403):
        return "quota"
    if status in (401, 403) or "invalid_api_key" in low:
        return "auth"
    if status == 429 or "too_many_concurrent" in low or "rate" in low and status in (429, 503):
        return "rate"
    return "other"


def synthesize(text, prof, key):
    body = {"text": text, "model_id": prof.get("model") or "eleven_multilingual_v2",
            "voice_settings": {"stability": prof.get("stability", 0.45), "similarity_boost": prof.get("similarity", 0.75), "style": prof.get("style", 0.3), "speed": prof.get("speed", 1.05), "use_speaker_boost": True}}
    if prof.get("language"):
        body["language_code"] = prof["language"][:2]
    req = urllib.request.Request(f"{API}/v1/text-to-speech/{prof['voiceId']}/with-timestamps?output_format=mp3_44100_128",
                                 data=json.dumps(body).encode(), headers={"xi-api-key": key, "Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return json.loads(r.read())          # {audio_base64, alignment, normalized_alignment}
    except urllib.error.HTTPError as e:
        b = e.read().decode("utf-8", "replace")
        raise TTSError(classify(e.code, b), f"ElevenLabs HTTP {e.code}: {b[:240]}", e.code)
    except (urllib.error.URLError, TimeoutError) as e:
        raise TTSError("other", f"ElevenLabs sem resposta: {e}")
