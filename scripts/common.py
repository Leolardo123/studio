"""Utilidades comuns: raiz do studio, config, .env, chaves de API (keys.json), leitura/escrita de episódios."""
import json, os, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_config():
    return json.loads((ROOT / "studio.config.json").read_text(encoding="utf-8"))


def episode_dir(slug):
    d = ROOT / "episodes" / slug
    if not (d / "episode.json").exists():
        sys.exit(f"Episódio não encontrado: {d / 'episode.json'}")
    return d


def load_episode(slug):
    return json.loads((episode_dir(slug) / "episode.json").read_text(encoding="utf-8"))


def out_dir(slug):
    d = ROOT / "out" / slug
    d.mkdir(parents=True, exist_ok=True)
    return d


def public_dir(slug):
    d = ROOT / "public" / slug
    d.mkdir(parents=True, exist_ok=True)
    return d


def load_env_key(name):
    """Lê a chave do ambiente ou de um .env no studio ou acima dele. Nunca imprime o valor."""
    if os.environ.get(name):
        return os.environ[name]
    for base in [ROOT, *ROOT.parents]:
        f = base / ".env"
        if f.exists():
            for line in f.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                if k.strip() == name and v.strip():
                    return v.strip().strip('"').strip("'")
    return None


def add_cost(slug, item, credits, note=""):
    f = out_dir(slug) / "costs.json"
    data = json.loads(f.read_text()) if f.exists() else {"items": []}
    data["items"] = [i for i in data["items"] if i["item"] != item] + [{"item": item, "credits": credits, "note": note}]
    data["total_credits"] = sum(i["credits"] for i in data["items"])
    f.write_text(json.dumps(data, indent=2, ensure_ascii=False))


def format_size(cfg, ep):
    fmt = ep.get("format") or cfg["defaultFormat"][ep.get("length", "curto")]
    w, h = cfg["formats"][fmt]
    return fmt, w, h


# ----------------------------------------------------------------------------- chaves de API (várias por provedor) e perfis de voz
KEYS_FILE = ROOT / "keys.json"
ENV_KEY_NAMES = {"elevenlabs": "ELEVENLABS_API_KEY", "cartesia": "CARTESIA_API_KEY"}


def read_keys():
    try:
        j = json.loads(KEYS_FILE.read_text(encoding="utf-8"))
        return j if isinstance(j, list) else []
    except Exception:
        return []


def write_keys(keys):
    KEYS_FILE.write_text(json.dumps(keys, indent=1, ensure_ascii=False), encoding="utf-8")
    try:
        os.chmod(KEYS_FILE, 0o600)
    except OSError:
        pass


def load_keys(provider):
    """Chaves utilizáveis do provedor, na ordem do keys.json (sem desativadas nem esgotadas), mais a chave do .env/ambiente como último recurso.
    Cada item: {id, label, key}. Nunca imprima o campo key."""
    now = time.time()
    out = [{"id": k["id"], "label": k.get("label") or k["id"], "key": k["key"]} for k in read_keys()
           if k.get("provider") == provider and k.get("key") and not k.get("disabled") and (k.get("exhaustedUntil") or 0) <= now]
    env = load_env_key(ENV_KEY_NAMES.get(provider, ""))
    if env and not any(k["key"] == env for k in out) and not any(k.get("key") == env for k in read_keys()):
        out.append({"id": "env", "label": ".env", "key": env})
    return out


def mark_key(key_id, **fields):
    """Atualiza campos de uma chave do keys.json (exhaustedUntil, disabled, lastError, lastUsed...). Chaves do .env não têm estado."""
    keys = read_keys()
    for k in keys:
        if k.get("id") == key_id:
            k.update(fields)
            write_keys(keys)
            return True
    return False


def resolve_profile(ep, cfg):
    """Perfil de voz do episódio: episode.voice.profile -> bible/voices/<id>.json; senão voice.default.json; senão o bloco `voice` antigo (ElevenLabs).
    Campos do episode.voice (speed, model, id...) sobrescrevem o perfil. Retorna dict com provider, voiceId, model, ..., creditsPerChar e `legacy` (True = formato antigo)."""
    ev = dict(ep.get("voice") or {})
    if ev.get("provider") == "proprio":      # áudio próprio: o usuário grava/gera a narração e envia o arquivo (voice.py só alinha as palavras)
        return {"provider": "proprio", "voiceId": "audio-proprio", "legacy": False, "creditsPerChar": 0}
    pid = ev.pop("profile", None)
    if not pid:
        try:
            d = json.loads((ROOT / "voice.default.json").read_text(encoding="utf-8"))
            pid = d.get("profile") if isinstance(d, dict) else None
        except Exception:
            pid = None
    base = cfg.get("voice", {})
    if pid:
        f = ROOT / "bible" / "voices" / f"{pid}.json"
        if not f.exists():
            sys.exit(f"Perfil de voz '{pid}' não existe em bible/voices/")
        prof = json.loads(f.read_text(encoding="utf-8"))
        prof = {**prof, **{k: v for k, v in ev.items() if k not in ("id", "override")}}
        # trocar a voz do perfil exige "override": true no episode.voice (evita a IA substituir a voz escolhida por uma genérica sem o usuário saber)
        if ev.get("id") and ev["id"] != prof.get("voiceId"):
            if ev.get("override") is True:
                prof["voiceId"] = ev["id"]
                print(f"voz: o episódio troca a voz do perfil '{pid}' por {ev['id']} (override)", file=sys.stderr)
            else:
                print(f"voz: AVISO: episode.voice.id={ev['id']} ignorado; usando a voz do perfil '{pid}' ({prof.get('voiceId')}). Para trocar de voz, troque o perfil no app.", file=sys.stderr)
        prof["profile"] = pid
        prof["legacy"] = False
    else:
        prof = {"provider": "elevenlabs", "voiceId": ev.get("id") or base.get("id") or load_env_key("ELEVENLABS_VOICE_ID"), "legacy": True,
                **{k: base.get(k) for k in ("model", "stability", "similarity", "style", "speed")}, **{k: v for k, v in ev.items() if k != "id"}}
    prof.setdefault("provider", "elevenlabs")
    pc = (base.get("providers") or {}).get(prof["provider"], {})
    for k, v in pc.items():
        prof.setdefault(k, v)
    prof.setdefault("creditsPerChar", base.get("creditsPerChar", 1.0))
    return prof
