"""Gera a narração (TTS gratuito, edge-tts) dos exemplos de cada skill de roteiro.

Uso (a partir de studio/):  python scripts/exemplos_tts.py [--voice f|m] [skill-id ...]
Lê skills/<id>/exemplo/episode.json e grava skills/<id>/exemplo/narracao.mp3.
Requer: pip install edge-tts (e internet)."""
import json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts import TTSError
from tts import edge

SKILLS = Path(__file__).resolve().parent.parent.parent / "skills"


def main():
    args = sys.argv[1:]
    voice = edge.VOICES["m"]
    if "--voice" in args:
        i = args.index("--voice"); voice = edge.VOICES.get(args[i + 1], args[i + 1]); del args[i:i + 2]
    ids = args or sorted(p.parent.parent.name for p in SKILLS.glob("roteiro-*/exemplo/episode.json"))
    ok = 0
    for sid in ids:
        d = SKILLS / sid / "exemplo"
        try:
            ep = json.loads((d / "episode.json").read_text(encoding="utf8"))
            text = " ".join(b["text"] for b in ep["script"])
            edge.synth(text, d / "narracao.mp3", voice=voice)
            print("ok  ", sid); ok += 1
        except (TTSError, OSError, KeyError, ValueError) as e:
            print("ERRO", sid, "-", e)
    sys.exit(0 if ok == len(ids) else 1)


if __name__ == "__main__":
    main()
