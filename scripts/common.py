"""Utilidades comuns: raiz do studio, config, .env, leitura/escrita de episódios."""
import json, os, sys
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
