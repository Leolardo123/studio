#!/usr/bin/env python3
"""Gera a narração (ElevenLabs, Cartesia ou VoiceStudio local, com tempos por palavra) e escreve words.json + public/<slug>/voice.wav.

Uso: python scripts/voice.py <slug> [--force] [--audio <arquivo>]
Áudio próprio: episode.json com "voice": {"provider": "proprio"} + a narração do usuário em episodes/<slug>/voice.user.<ext> (o app envia; ou
--audio <arquivo>, que copia o arquivo e grava o provider). Nada é sintetizado: o áudio vira voice.wav e as palavras do roteiro são alinhadas a ele.
Voz: perfil em bible/voices/<id>.json (episode.json "voice": {"profile": "<id>"} ou voice.default.json); sem perfil usa o bloco "voice" antigo (ElevenLabs).
Chaves: keys.json (várias por provedor, na ordem; a que ficar sem crédito é marcada como esgotada e a próxima assume) + ELEVENLABS_API_KEY / CARTESIA_API_KEY do .env.
Elenco (multivoz): episode.json "cast": {"<id>": {"name", "profile"}} + script[].speaker ("narrador" = perfil do episódio). Cada trecho é sintetizado
com a voz do seu personagem (cache por trecho), concatenado com um respiro, e as palavras do words.json ganham "speaker".
A resposta é cacheada por hash do texto+voz: mudar só pausas/shots não gasta créditos; mudar uma palavra do roteiro gera uma nova chamada.
"""
import base64, difflib, hashlib, json, shutil, subprocess, sys, time
from pathlib import Path
from common import add_cost, episode_dir, load_config, load_episode, load_keys, mark_key, out_dir, public_dir, resolve_profile
from tts import TTSError
import tts.elevenlabs as eleven
import tts.cartesia as cartesia
import tts.voicestudio as voicestudio
import tts.edge as edge

PROVIDERS = {"elevenlabs": eleven, "cartesia": cartesia, "voicestudio": voicestudio, "edge": edge}
LOCAL = {"voicestudio", "edge"}   # sem chave nem créditos (voicestudio = local; edge = voz grátis da Microsoft, pela internet)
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
    if prof["provider"] in LOCAL:
        print(f"voz: {prof['provider']} ({'grátis pela internet' if prof['provider'] == 'edge' else 'local'}, sem chave; voz {prof['voiceId']})")
        try:
            return mod.synthesize(text, prof, None), {"label": "local"}
        except TTSError as e:
            sys.exit(str(e))
    keys = load_keys(prof["provider"])
    if not keys:
        sys.exit(f"Nenhuma chave de {prof['provider']} disponível (keys.json / .env). Cadastre uma no app (Voz e chaves) ou veja .env.example. Chaves esgotadas voltam após {EXHAUST_HOURS} h ou ao reativá-las no app.")
    last, plan_refused = None, []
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
                elif e.kind == "plan":   # a chave funciona, mas a conta é grátis e a voz é da Voice Library: tenta outra conta (pode ser paga)
                    mark_key(k["id"], lastError="plan")
                    plan_refused.append(k["label"])
                    print(f"  chave '{k['label']}': a voz {prof['voiceId']} é da Voice Library e exige plano pago nesta conta; tentando a próxima")
                elif e.kind == "auth":
                    mark_key(k["id"], disabled=True, lastError="auth")
                    print(f"  chave '{k['label']}' recusada (inválida); desativada")
                else:
                    sys.exit(f"{e}")
                break
    if plan_refused and len(plan_refused) == len(keys):
        sys.exit(f"VOZ BLOQUEADA PELO PLANO: a voz '{prof.get('profile') or prof['voiceId']}' ({prof['voiceId']}) é da Voice Library da ElevenLabs e todas as contas cadastradas "
                 f"({', '.join(plan_refused)}) são grátis: a API só libera vozes da biblioteca em plano pago. NÃO troque por outra voz por conta própria: "
                 "avise o usuário para assinar um plano (Starter ou acima), escolher no app um perfil com voz própria/premade, ou usar o VoiceStudio local.")
    sys.exit(f"Todas as chaves de {prof['provider']} falharam ({last}). Adicione outra chave no app (Voz e chaves).")


AUDIO_EXT = (".wav", ".mp3", ".m4a", ".ogg", ".flac", ".opus", ".aac", ".webm", ".mp4")


def user_audio(slug):
    return next((f for f in sorted(episode_dir(slug).glob("voice.user.*")) if f.suffix.lower() in AUDIO_EXT), None)


def set_user_audio(slug, src):
    """Copia a narração do usuário para episodes/<slug>/voice.user.<ext> e marca o episódio como áudio próprio."""
    src = Path(src)
    if not src.is_file() or src.suffix.lower() not in AUDIO_EXT:
        sys.exit(f"Áudio inválido: {src} (aceitos: {', '.join(AUDIO_EXT)})")
    d = episode_dir(slug)
    for old in d.glob("voice.user.*"):
        old.unlink()
    shutil.copyfile(src, d / ("voice.user" + src.suffix.lower()))
    f = d / "episode.json"
    ep = json.loads(f.read_text(encoding="utf-8"))
    if (ep.get("voice") or {}).get("provider") != "proprio":
        ep["voice"] = {"provider": "proprio"}
        f.write_text(json.dumps(ep, ensure_ascii=False, indent=1), encoding="utf-8")


def own_audio(slug, ep, text, force):
    """Narração enviada pelo usuário -> public/<slug>/voice.wav + palavras do roteiro com os tempos do áudio (Whisper; sem ele, estimativa)."""
    src = user_audio(slug)
    if not src:
        sys.exit(f"ÁUDIO PENDENTE: este episódio usa áudio próprio e o usuário ainda não enviou a narração (episodes/{slug}/voice.user.<ext>). "
                 "NÃO gere voz por TTS nem troque o provedor: pare na etapa do roteiro e peça o áudio (no app: Enviar áudio; ou voice.py <slug> --audio <arquivo>).")
    wav = public_dir(slug) / "voice.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-vn", "-ar", "44100", "-ac", "2", str(wav)], check=True)
    lang = voicestudio.lang2({"language": ep.get("lang")})
    cache = out_dir(slug) / f"voice-user-{hashlib.sha1((text + lang).encode() + hashlib.sha1(src.read_bytes()).digest()).hexdigest()[:12]}.json"
    if cache.exists() and not force:
        print(f"áudio próprio já alinhado ({cache.name})")
        return json.loads(cache.read_text())["words"]
    words, origin = None, "estimativa"
    for name, fn in (("ASR do VoiceStudio", voicestudio._asr_api), ("faster-whisper local", voicestudio._asr_local)):
        try:
            asr = fn(wav, lang)
            if asr:
                a, b = [voicestudio._norm(w) for w in text.split()], [voicestudio._norm(w["w"]) for w in asr]
                ratio = difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
                print(f"áudio próprio: tempos por palavra pelo {name}; {ratio:.0%} do áudio bate com o roteiro")
                if ratio < 0.75:
                    print("AVISO: o áudio enviado diverge do roteiro (texto diferente, trecho faltando ou idioma errado). As legendas seguem o roteiro escrito: confira ou ajuste o script do episode.json.")
                words, origin = voicestudio.align(text, asr, voicestudio._duration(wav)), name
                break
        except Exception as e:
            print(f"  tempos por palavra: {name} indisponível ({str(e)[:160]})")
    if words is None:
        print("AVISO: sem Whisper disponível; tempos por palavra ESTIMADOS (sílabas + pausas): a legenda pode sair fora de sincronia.")
        words = voicestudio.estimate(text, wav)
    cache.write_text(json.dumps({"words": words, "timing": origin, "source": src.name}, ensure_ascii=False))
    return words


def decode_to_wav(resp, text, wav):
    """Resposta de qualquer provedor -> WAV 44.1 kHz estéreo em `wav`; devolve as palavras com tempos (s) relativos ao início do áudio."""
    wav = Path(wav); wav.parent.mkdir(parents=True, exist_ok=True)
    raw = base64.b64decode(resp["audio_base64"])
    fmt = resp.get("format", "")
    if fmt == "wav":                                       # VoiceStudio: WAV pronto + palavras já alinhadas ao roteiro
        src, pre = wav.with_suffix(".src.wav"), []
    elif fmt.startswith("pcm_s16le"):                      # Cartesia: PCM cru
        src, pre = wav.with_suffix(".pcm"), ["-f", "s16le", "-ar", "44100", "-ac", "1"]
    else:                                                  # ElevenLabs / Edge: mp3
        src, pre = wav.with_suffix(".src.mp3"), []
    src.write_bytes(raw)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *pre, "-i", str(src), "-ar", "44100", "-ac", "2", str(wav)], check=True)
    src.unlink()
    if fmt == "wav" or fmt.startswith("pcm_s16le") or ("words" in resp and "alignment" not in resp):
        return resp["words"]
    return build_words(text, resp["alignment"])


# ---------------------------------------------------------------- multivoz (elenco)
NARRATOR = "narrador"
GAP_S = 0.25          # respiro entre falas de personagens diferentes


def spk(b):
    return (b.get("speaker") or NARRATOR).strip() if isinstance(b, dict) else NARRATOR


def is_multi(blocks):
    """Vídeo com elenco: algum bloco tem `speaker` que não é o narrador."""
    return any(spk(b) != NARRATOR for b in blocks)


def group_lines(blocks):
    """Blocos seguidos do mesmo personagem viram um trecho só (uma chamada de TTS). Devolve [{speaker, text, blocks:[i...]}]."""
    out = []
    for i, b in enumerate(blocks):
        t = ((b.get("text") or "") if isinstance(b, dict) else str(b)).strip()
        if not t:
            continue
        s = spk(b)
        if out and out[-1]["speaker"] == s:
            out[-1]["text"] += " " + t; out[-1]["blocks"].append(i)
        else:
            out.append({"speaker": s, "text": t, "blocks": [i]})
    return out


def cast_profile(cast, s, cfg, narr):
    """Perfil de voz do personagem `s` (cast = {id: {"name", "profile"}}). O narrador usa o perfil do episódio/canal."""
    if s == NARRATOR:
        return narr
    c = (cast or {}).get(s)
    if c is None:
        sys.exit(f"FALA SEM PERSONAGEM: o speaker '{s}' não está em \"cast\" ({', '.join(cast or {}) or 'cast vazio'}). "
                 "Corrija o speaker do bloco ou acrescente o personagem ao cast com o perfil de voz do elenco do canal. NÃO invente uma voz.")
    pid = c.get("profile") if isinstance(c, dict) else str(c)
    if not pid:
        sys.exit(f"PERSONAGEM SEM VOZ: '{s}' não tem perfil de voz no cast. Peça ao usuário para escolher a voz no elenco do canal; não troque por outra.")
    prof = resolve_profile({"voice": {"profile": pid}}, cfg)
    if prof["provider"] == "proprio":
        sys.exit(f"O personagem '{s}' está com áudio próprio: no modo multivoz só o vídeo inteiro pode ser áudio próprio.")
    return prof


def _dur(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)]).decode().strip())


def synthesize_lines(lines, cast, cfg, narr, cache_dir, out_wav, force=False):
    """Sintetiza cada trecho com a voz do seu personagem (cache por trecho), concatena em `out_wav` com um respiro entre personagens.
    lines = [{speaker, text}] (já agrupadas ou não). Devolve (words com "speaker", segments [{speaker, start, end, text}], créditos usados)."""
    import tempfile
    cache_dir = Path(cache_dir); cache_dir.mkdir(parents=True, exist_ok=True)
    words, segs, used, parts = [], [], 0, []
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        gap = td / "gap.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", str(GAP_S), "-c:a", "pcm_s16le", str(gap)], check=True)
        t0 = 0.0
        for i, ln in enumerate(lines):
            s, text = (ln.get("speaker") or NARRATOR).strip(), ln["text"].strip()
            prof = cast_profile(cast, s, cfg, narr)
            if not prof.get("voiceId"):
                sys.exit(f"Perfil de voz de '{s}' sem voiceId.")
            cache = cache_dir / f"voice-{cache_hash(text, prof)}.json"
            if cache.exists() and not force:
                resp = json.loads(cache.read_text()); print(f"fala {i + 1}/{len(lines)} [{s}]: em cache")
            else:
                print(f"fala {i + 1}/{len(lines)} [{s}]: perfil {prof.get('profile') or prof['voiceId']}")
                resp, _k = synthesize_with_failover(text, prof)
                cache.write_text(json.dumps(resp))
                if prof["provider"] not in LOCAL:
                    used += round(len(text) * float(prof.get("creditsPerChar", 1.0)))
            seg = td / f"s{i:03d}.wav"
            ws = decode_to_wav(resp, text, seg)
            if i and s != (lines[i - 1].get("speaker") or NARRATOR).strip():
                parts.append(gap); t0 += GAP_S
            d = _dur(seg)
            words += [{**w, "start": round(w["start"] + t0, 3), "end": round(w["end"] + t0, 3), "speaker": s} for w in ws]
            segs.append({"speaker": s, "start": round(t0, 3), "end": round(t0 + d, 3), "text": text})
            parts.append(seg); t0 += d
        lst = td / "list.txt"
        lst.write_text("".join(f"file '{p}'\n" for p in parts))
        Path(out_wav).parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", str(out_wav)], check=True)
    return words, segs, used


def label_words(words, blocks):
    """Áudio único (próprio/voz só): marca o speaker em cada palavra pela ordem dos blocos, quando a contagem bate."""
    tags = [spk(b) for b in blocks for _ in (((b.get("text") or "") if isinstance(b, dict) else str(b))).split()]
    if len(tags) == len(words):
        for w, t in zip(words, tags):
            w["speaker"] = t
    return words


def finish(slug, cfg, ep, words, used=0):
    pub = public_dir(slug)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(pub / "voice.wav")]).decode().strip())
    (episode_dir(slug) / "words.json").write_text(json.dumps({"duration": round(dur, 3), "words": words}, ensure_ascii=False, indent=1))

    rule = cfg["lengthRules"][ep.get("length", "curto")]
    total = dur + cfg["tailSeconds"]
    print(f"{len(words)} palavras, voz {dur:.1f}s (+{cfg['tailSeconds']}s final = {total:.1f}s). Faixa '{ep.get('length','curto')}': {rule['min']}-{rule['max']}s")
    if total < rule["min"] or total > rule["max"]:
        print("AVISO: duração fora da faixa. Ajuste o roteiro (curto ≈ 52-150 palavras; longo > 150).")
    if used:
        print(f"créditos (estimados): {used}")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug, force = sys.argv[1], "--force" in sys.argv
    if "--audio" in sys.argv:
        set_user_audio(slug, sys.argv[sys.argv.index("--audio") + 1])
    cfg, ep = load_config(), load_episode(slug)
    text = full_text(ep)
    prof = resolve_profile(ep, cfg)
    multi = is_multi(ep["script"])
    if prof["provider"] == "proprio":
        w = own_audio(slug, ep, text, force)
        return finish(slug, cfg, ep, label_words(w, ep["script"]) if multi else w)
    if multi:      # elenco: cada fala com a voz do seu personagem (episode.cast + script[].speaker)
        lines = group_lines(ep["script"])
        print(f"multivoz: {len(lines)} trechos, personagens: {', '.join(dict.fromkeys(l['speaker'] for l in lines))}")
        words, _segs, used = synthesize_lines(lines, ep.get("cast") or {}, cfg, prof, out_dir(slug), public_dir(slug) / "voice.wav", force)
        if used: add_cost(slug, "voz", used, "multivoz (vários perfis); estimativa: caracteres x creditsPerChar; confira o saldo real na conta")
        return finish(slug, cfg, ep, words, used)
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
        used = 0 if prof["provider"] in LOCAL else round(len(text) * float(prof.get("creditsPerChar", 1.0)))
        if used: add_cost(slug, "voz", used, f"{prof['provider']} (chave '{key_label}'); estimativa: caracteres x creditsPerChar; confira o saldo real na conta")

    words = decode_to_wav(resp, text, public_dir(slug) / "voice.wav")
    finish(slug, cfg, ep, words, used)


if __name__ == "__main__":
    main()
