#!/usr/bin/env python3
"""Gera a narração (ElevenLabs ou Cartesia, com tempos por palavra) e escreve words.json + public/<slug>/voice.wav.

Uso: python scripts/voice.py <slug> [--force]
Voz: perfil em bible/voices/<id>.json (episode.json "voice": {"profile": "<id>"} ou voice.default.json); sem perfil usa o bloco "voice" antigo (ElevenLabs).
Chaves: keys.json (várias por provedor, na ordem; a que ficar sem crédito é marcada como esgotada e a próxima assume) + ELEVENLABS_API_KEY / CARTESIA_API_KEY do .env.
A resposta é cacheada por hash do texto+voz: mudar só pausas/shots não gasta créditos; mudar uma palavra do roteiro gera uma nova chamada.
"""
import base64, hashlib, json, subprocess, sys, time
from common import add_cost, episode_dir, load_config, load_episode, load_keys, mark_key, out_dir, public_dir, resolve_profile
from tts import TTSError
import tts.elevenlabs as eleven
import tts.cartesia as cartesia

PROVIDERS = {"elevenlabs": eleven, "cartesia": cartesia}
EXHAUST_HOURS = 12     # tempo que uma chave sem crédito fica de fora antes de ser tentada de novo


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


def cache_hash(text, prof):
    if prof["provider"] == "elevenlabs":      # mesma fórmula de antes: caches antigos continuam valendo (0 créditos)
        return hashlib.sha1(json.dumps([text, prof["voiceId"], prof.get("model"), prof.get("stability"), prof.get("similarity"), prof.get("style"), prof.get("speed")]).encode()).hexdigest()[:12]
    keys = ["provider", "voiceId", "model", "language", "speed", "volume", "emotion"]
    return hashlib.sha1(json.dumps([text] + [prof.get(k) for k in keys]).encode()).hexdigest()[:12]


def synthesize_with_failover(text, prof):
    """Percorre as chaves do provedor do perfil. Não troca de provedor sozinho (a voz mudaria)."""
    mod = PROVIDERS.get(prof["provider"])
    if not mod:
        sys.exit(f"Provedor de voz desconhecido: {prof['provider']}")
    keys = load_keys(prof["provider"])
    if not keys:
        sys.exit(f"Nenhuma chave de {prof['provider']} disponível (keys.json / .env). Cadastre uma no app (Voz e chaves) ou veja .env.example. Chaves esgotadas voltam após {EXHAUST_HOURS} h ou ao reativá-las no app.")
    last = None
    for k in keys:
        for attempt in (1, 2):
            try:
                print(f"voz: {prof['provider']} com a chave '{k['label']}'" + (" (nova tentativa)" if attempt == 2 else ""))
                res = mod.synthesize(text, prof, k["key"])
                mark_key(k["id"], lastUsed=int(time.time()), lastError="")
                return res, k
            except TTSError as e:
                last = e
                if e.kind == "rate" and attempt == 1:
                    time.sleep(4)
                    continue
                if e.kind == "quota" or e.kind == "rate":
                    mark_key(k["id"], exhaustedUntil=int(time.time() + EXHAUST_HOURS * 3600), lastError=e.kind)
                    print(f"  chave '{k['label']}' sem crédito/limite ({e.kind}); tentando a próxima")
                elif e.kind == "auth":
                    mark_key(k["id"], disabled=True, lastError="auth")
                    print(f"  chave '{k['label']}' recusada (inválida); desativada")
                else:
                    sys.exit(f"{e}")
                break
    sys.exit(f"Todas as chaves de {prof['provider']} falharam ({last}). Adicione outra chave no app (Voz e chaves).")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug, force = sys.argv[1], "--force" in sys.argv
    cfg, ep = load_config(), load_episode(slug)
    text = full_text(ep)
    prof = resolve_profile(ep, cfg)
    if not prof.get("voiceId"):
        sys.exit("Defina a voz: perfil de voz (bible/voices), voice.id no episode.json ou ELEVENLABS_VOICE_ID no .env")
    cache = out_dir(slug) / f"voice-{cache_hash(text, prof)}.json"
    used, key_label = 0, ""
    if cache.exists() and not force:
        resp = json.loads(cache.read_text())
        print(f"voz em cache ({cache.name}): 0 créditos")
    else:
        resp, k = synthesize_with_failover(text, prof)
        key_label = k["label"]
        cache.write_text(json.dumps(resp))
        used = round(len(text) * float(prof.get("creditsPerChar", 1.0)))
        add_cost(slug, "voz", used, f"{prof['provider']} (chave '{key_label}'); estimativa: caracteres x creditsPerChar; confira o saldo real na conta")

    pub = public_dir(slug)
    raw = base64.b64decode(resp["audio_base64"])
    if resp.get("format", "").startswith("pcm_s16le"):      # Cartesia: PCM cru
        src = pub / "voice.pcm"; src.write_bytes(raw)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", "44100", "-ac", "1", "-i", str(src), "-ar", "44100", "-ac", "2", str(pub / "voice.wav")], check=True)
        words = resp["words"]
    else:
        src = pub / "voice.mp3"; src.write_bytes(raw)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-ar", "44100", "-ac", "2", str(pub / "voice.wav")], check=True)
        words = build_words(text, resp["alignment"])
    src.unlink()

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
