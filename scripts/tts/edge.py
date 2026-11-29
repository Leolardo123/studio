"""Voz GRÁTIS (sem chave, sem créditos): vozes neurais do Microsoft Edge via o pacote `edge-tts` (no .venv do studio).
São as vozes "Antonio", "Francisca", "Christopher"… que muitos canais usam. Precisa de internet só na hora de gerar.

synthesize(text, prof, key=None) -> {"audio_base64", "format": "mp3", "words": [{w, start, end}], "timing": "edge"}
Perfil (bible/voices/<id>.json): provider "edge", voiceId = ShortName (ex.: pt-BR-AntonioNeural), speed (1 = normal; vira rate ±%),
emotion opcional = tom em Hz (ex.: "-2Hz" mais grave). Tempos por palavra: eventos WordBoundary do próprio Edge, alinhados ao texto do roteiro.

CLI (cwd = studio/, .venv/bin/python -m tts.edge … a partir de scripts/):
  voices [locale-prefixo]              JSON com as vozes (ShortName, Gender, Locale)
  sample <voz> <saida.mp3> [speed] [texto]
"""
import asyncio, base64, json, re, subprocess, sys, tempfile
from pathlib import Path
from . import TTSError

VOICES = {"m": "pt-BR-AntonioNeural", "f": "pt-BR-FranciscaNeural"}
SAMPLE = "Olá! Esta é uma amostra da voz grátis que vai narrar o próximo vídeo."


def _rate(speed):
    try: s = float(speed or 1)
    except ValueError: s = 1.0
    return f"{round((s - 1) * 100):+d}%"


def _run(text, voice, rate="+0%", pitch="+0Hz"):
    try:
        import edge_tts
    except ImportError:
        raise TTSError("other", "edge-tts não instalado: studio/.venv/bin/pip install edge-tts")

    async def go():
        c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
        audio, wb = bytearray(), []
        async for ch in c.stream():
            if ch["type"] == "audio": audio += ch["data"]
            elif ch["type"] == "WordBoundary": wb.append((ch["text"], ch["offset"] / 1e7, ch["duration"] / 1e7))
        return bytes(audio), wb
    try:
        return asyncio.run(go())
    except Exception as e:  # rede, voz inexistente…
        raise TTSError("other", f"Voz grátis (Edge) falhou: {e}. Precisa de internet; confira o nome da voz.")


def _asr_like(wb):
    """WordBoundary às vezes junta palavras ("Em 1929"): divide o intervalo entre elas pelo tamanho."""
    out = []
    for txt, s, d in wb:
        ws = txt.split() or [txt]; tot = sum(max(len(w), 1) for w in ws); acc = 0
        for w in ws:
            L = max(len(w), 1); out.append({"w": w, "start": s + d * acc / tot, "end": s + d * (acc + L) / tot}); acc += L
    return out


def _chunks(text, limit=700):
    """O serviço do Edge corta o áudio de textos longos (~70 s). Divide por frase em blocos de até `limit` caracteres."""
    sents = re.findall(r"[^.!?…]+[.!?…]+[\"')\]]*\s*|[^.!?…]+$", text)
    out, cur = [], ""
    for s in sents:
        if cur and len(cur) + len(s) > limit:
            out.append(cur.strip()); cur = ""
        cur += s
    if cur.strip(): out.append(cur.strip())
    return out or [text]


def _run_long(text, voice, rate, pitch):
    """Gera bloco a bloco e emenda: mp3 do Edge (CBR) concatena direto; marcas de palavra deslocadas pela duração real."""
    from .voicestudio import _duration
    parts = _chunks(text)
    if len(parts) == 1:
        return _run(text, voice, rate, pitch)
    audio, wb, off = bytearray(), [], 0.0
    with tempfile.TemporaryDirectory() as td:
        for i, p in enumerate(parts):
            a, w = _run(p, voice, rate, pitch)
            if not a:
                raise TTSError("other", f"Voz grátis (Edge) não devolveu áudio no bloco {i + 1}")
            f = Path(td) / f"c{i}.mp3"; f.write_bytes(a)
            wb += [(t, s + off, d) for t, s, d in w]
            audio += a; off += _duration(f)
    return bytes(audio), wb


def synthesize(text, prof, key=None):
    from .voicestudio import align, _duration
    voice = prof.get("voiceId") or VOICES["m"]
    pitch = prof.get("emotion") if re.fullmatch(r"[+-]\d+Hz", str(prof.get("emotion") or "")) else "+0Hz"
    audio, wb = _run_long(text, voice, _rate(prof.get("speed")), pitch)
    if not audio:
        raise TTSError("other", "Voz grátis (Edge) não devolveu áudio")
    with tempfile.TemporaryDirectory() as td:
        f = Path(td) / "v.mp3"; f.write_bytes(audio)
        words = align(text, _asr_like(wb), _duration(f)) if wb else []
    print(f"  voz grátis (Edge): {voice}, {len(wb)} marcas de palavra")
    return {"audio_base64": base64.b64encode(audio).decode(), "format": "mp3", "words": words, "timing": "edge"}


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["voices"]:
        import edge_tts
        vs = asyncio.run(edge_tts.list_voices())
        pre = a[1] if len(a) > 1 else ""
        print(json.dumps([{"id": v["ShortName"], "gender": v["Gender"], "locale": v["Locale"]} for v in vs if v["Locale"].startswith(pre)]))
    elif a[:1] == ["sample"] and len(a) >= 3:
        audio, _ = _run(a[4] if len(a) > 4 else SAMPLE, a[1], _rate(a[3] if len(a) > 3 else 1))
        Path(a[2]).write_bytes(audio); print(a[2])
    else:
        sys.exit(__doc__)
