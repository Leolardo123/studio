#!/usr/bin/env python3
"""Gera a narração com ElevenLabs (com timestamps por caractere) e escreve words.json + public/<slug>/voice.wav.

Uso: python scripts/voice.py <slug> [--force]
A chave vem de ELEVENLABS_API_KEY (ambiente ou .env). A resposta é cacheada por hash do texto+voz:
mudar só pausas/shots não gasta créditos; mudar uma palavra do roteiro gera uma nova chamada.
"""
import base64, hashlib, json, re, subprocess, sys, urllib.error, urllib.request
from common import ROOT, add_cost, episode_dir, load_config, load_env_key, load_episode, out_dir, public_dir


def full_text(ep):
    return " ".join(b["text"].strip() for b in ep["script"])


def build_words(text, alignment):
    """Agrupa caracteres alinhados em palavras com início/fim (s)."""
    chars, starts, ends = alignment["characters"], alignment["character_start_times_seconds"], alignment["character_end_times_seconds"]
    words, cur, s0, e0 = [], "", None, None
    for ch, s, e in zip(chars, starts, ends):
        if ch.isspace():
            if cur:
                words.append({"w": cur, "start": round(s0, 3), "end": round(e0, 3)})
            cur, s0 = "", None
            continue
        if s0 is None:
            s0 = s
        cur += ch
        e0 = e
    if cur:
        words.append({"w": cur, "start": round(s0, 3), "end": round(e0, 3)})
    return words


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug, force = sys.argv[1], "--force" in sys.argv
    cfg, ep = load_config(), load_episode(slug)
    text = full_text(ep)
    vc = {**cfg["voice"], **ep.get("voice", {})}
    voice_id = vc.get("id") or load_env_key("ELEVENLABS_VOICE_ID")
    if not voice_id:
        sys.exit("Defina a voz: voice.id no episode.json ou ELEVENLABS_VOICE_ID no .env")
    key = load_env_key("ELEVENLABS_API_KEY")
    h = hashlib.sha1(json.dumps([text, voice_id, vc["model"], vc["stability"], vc["similarity"], vc["style"], vc["speed"]]).encode()).hexdigest()[:12]
    cache = out_dir(slug) / f"voice-{h}.json"

    if cache.exists() and not force:
        resp = json.loads(cache.read_text())
        print(f"voz em cache ({cache.name}): 0 créditos")
        used = 0
    else:
        if not key:
            sys.exit("ELEVENLABS_API_KEY não encontrada (ambiente ou .env). Veja .env.example")
        body = {
            "text": text, "model_id": vc["model"],
            "voice_settings": {"stability": vc["stability"], "similarity_boost": vc["similarity"], "style": vc["style"], "speed": vc["speed"], "use_speaker_boost": True},
        }
        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128",
            data=json.dumps(body).encode(), headers={"xi-api-key": key, "Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                resp = json.loads(r.read())
        except urllib.error.HTTPError as e:
            sys.exit(f"ElevenLabs respondeu HTTP {e.code}: {e.read().decode()[:300]}")
        cache.write_text(json.dumps(resp))
        used = round(len(text) * vc.get("creditsPerChar", 1.0))
        add_cost(slug, "voz", used, "estimativa: caracteres x creditsPerChar; confira o saldo real na conta")

    pub = public_dir(slug)
    mp3 = pub / "voice.mp3"
    mp3.write_bytes(base64.b64decode(resp["audio_base64"]))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ar", "44100", "-ac", "2", str(pub / "voice.wav")], check=True)
    mp3.unlink()

    words = build_words(text, resp["alignment"])
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(pub / "voice.wav")]).decode().strip())
    (episode_dir(slug) / "words.json").write_text(json.dumps({"duration": round(dur, 3), "words": words}, ensure_ascii=False, indent=1))

    rule = cfg["lengthRules"][ep.get("length", "curto")]
    total = dur + cfg["tailSeconds"]
    print(f"{len(words)} palavras, voz {dur:.1f}s (+{cfg['tailSeconds']}s final = {total:.1f}s). Faixa '{ep.get('length','curto')}': {rule['min']}-{rule['max']}s")
    if total < rule["min"] or total > rule["max"]:
        print("AVISO: duração fora da faixa. Ajuste o roteiro (curto ≈ 52-150 palavras; longo > 150).")
    if used:
        print(f"créditos (estimados): {used}")


if __name__ == "__main__":
    main()
