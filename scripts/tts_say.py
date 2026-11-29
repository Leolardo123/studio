"""Narração avulsa com um perfil de voz do app, para skills AUTÔNOMAS (sem episode.json).

    python scripts/tts_say.py <texto.txt> <saida.wav|.mp3> [--profile <id>]
    python scripts/tts_say.py --falas <falas.json> <saida.wav> [--profile <id do narrador>]

--falas (vídeo com elenco): falas.json = {"cast": {"<id>": {"name", "profile"}}, "lines": [{"speaker": "<id>|narrador", "text"}]}.
Cada fala sai com a voz do seu personagem (cache por trecho em out/.tts-cache), concatenadas com um respiro; imprime JSON
{"file", "segments": [{speaker, start, end, text}], "words": "<saida>.words.json"} para sincronizar boca/câmera.

Sem --profile vale o perfil padrão (voice.default.json). Usa as mesmas chaves/failover do scripts/voice.py
(VoiceStudio local: sem chave; o app VoiceStudio precisa estar aberto). Imprime JSON {"file", "provider", "profile"}.
Gasta créditos quando o perfil é de provedor pago: só rode quando a skill/usuário pedir a narração."""
import base64, json, subprocess, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import load_config, resolve_profile  # noqa: E402
from common import ROOT  # noqa: E402
from voice import synthesize_with_failover, synthesize_lines, group_lines  # noqa: E402

a = [x for x in sys.argv[1:]]
pid = None
if "--profile" in a:
    i = a.index("--profile"); pid = a[i + 1]; del a[i:i + 2]
falas = "--falas" in a
if falas:
    a.remove("--falas")
if len(a) != 2:
    sys.exit(__doc__)
if falas:
    fj = json.loads(Path(a[0]).read_text(encoding="utf-8"))
    out = Path(a[1]).resolve()
    narr = resolve_profile({"voice": {"profile": pid}} if pid else {}, load_config())
    if narr.get("provider") == "proprio" and any((l.get("speaker") or "narrador") == "narrador" for l in fj.get("lines", [])):
        sys.exit("Narrador = áudio próprio: não há o que sintetizar para o narrador; peça o áudio ao usuário.")
    lines = group_lines(fj.get("lines") or [])
    if not lines:
        sys.exit("falas.json sem falas (lines vazio).")
    wav = out if out.suffix.lower() == ".wav" else out.with_suffix(".tmp.wav")
    words, segs, _used = synthesize_lines(lines, fj.get("cast") or {}, load_config(), narr, ROOT / "out" / ".tts-cache", wav)
    if wav != out:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), str(out)], check=True); wav.unlink()
    wf = out.with_suffix(".words.json")
    wf.write_text(json.dumps({"words": words, "segments": segs}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({"file": str(out), "segments": segs, "words": str(wf)}, ensure_ascii=False))
    sys.exit(0)
text = Path(a[0]).read_text(encoding="utf-8").strip()
out = Path(a[1]).resolve()
prof = resolve_profile({"voice": {"profile": pid}} if pid else {}, load_config())
if prof.get("provider") == "proprio":
    sys.exit("Perfil = áudio próprio: não há o que sintetizar, peça o áudio ao usuário.")
res, _k = synthesize_with_failover(text, prof)
raw = base64.b64decode(res["audio_base64"])
out.parent.mkdir(parents=True, exist_ok=True)
fmt = res.get("format", "mp3")
if out.suffix.lstrip(".").lower() == fmt:
    out.write_bytes(raw)
else:
    with tempfile.NamedTemporaryFile(suffix="." + fmt) as t:
        t.write(raw); t.flush()
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", t.name, str(out)], check=True)
print(json.dumps({"file": str(out), "provider": prof.get("provider"), "profile": prof.get("profile") or prof.get("voiceId")}))
