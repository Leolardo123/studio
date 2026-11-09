"""TTS gratuito (sem chave): Microsoft Edge neural voices via o pacote `edge-tts` (pip install edge-tts).
Precisa de internet só na hora de gerar. Uso: synth(texto, "saida.mp3", voice="pt-BR-AntonioNeural")."""
import asyncio
from . import TTSError

VOICES = {"m": "pt-BR-AntonioNeural", "f": "pt-BR-FranciscaNeural"}


def synth(text, out_path, voice=VOICES["m"], rate="+0%", pitch="+0Hz"):
    try:
        import edge_tts
    except ImportError:
        raise TTSError("other", "Instale o edge-tts: pip install edge-tts")

    async def run():
        await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(out_path))

    try:
        asyncio.run(run())
    except Exception as e:  # rede, voz inexistente...
        raise TTSError("other", f"edge-tts falhou: {e}")
    return out_path
