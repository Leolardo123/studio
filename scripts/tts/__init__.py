"""Provedores de TTS (elevenlabs, cartesia, voicestudio = local, sem chave): synthesize(text, prof, key) -> dict(audio=bytes, ext, words|alignment, ...). Erros viram TTSError(kind)."""


class TTSError(Exception):
    """kind: quota (créditos acabaram) | auth (chave inválida) | rate (limite de requisições/concorrência) | other"""

    def __init__(self, kind, message, status=None):
        super().__init__(message)
        self.kind, self.status = kind, status
