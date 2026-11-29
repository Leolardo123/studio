#!/usr/bin/env python3
"""Trilha sonora de USO LIVRE (gravações reais, não música sintética/IA), com autor e licença para a descrição do vídeo.

Fontes automáticas (sem chave):
  incompetech  Kevin MacLeod, CC BY 4.0 (~2 000 faixas instrumentais; a mais usada no YouTube)        [padrão]
  openverse    agregador Creative Commons (Jamendo, Freesound, ccMixter…), só CC0 / domínio público / CC BY
  commons      Wikimedia Commons, só CC0 / domínio público / CC BY
Fontes manuais (não têm API pública; baixe no site e registre com `use`):
  Biblioteca de áudio do YouTube (studio.youtube.com → Biblioteca de áudio), Pexels, Pixabay Music, Free Music Archive…

Uso:
  python scripts/fetch_music.py search "engraçado animado" [--source incompetech|openverse|commons|all] [--n 8] [--min 45] [--json]
  python scripts/fetch_music.py add "upbeat quirky" [--source ...] [--pick 0]         baixa para library/music e registra na biblioteca
  python scripts/fetch_music.py add --cand '<json de uma candidata do search --json>'  (usado pelo app)
  python scripts/fetch_music.py <slug> ["busca"] [--source ...] [--pick 0]             baixa e define como trilha do episódio
        sem "busca": usa episode.musicQuery, senão music.defaultQuery de studio.config.json
  python scripts/fetch_music.py use <slug> <arquivo|library/music/x.mp3> --credit "Faixa – Artista" [--license "Biblioteca de áudio do YouTube"]
  python scripts/fetch_music.py mode [free|synth]                                      trilha padrão do estúdio (free = música livre; synth = sintética do motor)

Grava: library/music/<id>.mp3, library/index.json (crédito/licença), episode.json {"music", "musicCredit"} e a seção "Música" de out/<slug>/credits.md.
O master.py chama ensure(slug): se o episódio não tem "music" e o modo é "free", busca uma faixa sozinho; sem internet, cai na trilha sintética e avisa.
Só aceita licenças que permitem uso em vídeo monetizado: CC0, domínio público e CC BY (CC BY exige o crédito na descrição).
"""
import json, re, shutil, subprocess, sys, time, unicodedata, urllib.parse, urllib.request
from common import ROOT, episode_dir, load_config, load_episode, out_dir

UA = "studio-music-fetch/1.0"
LIB = ROOT / "library" / "music"
CACHE = ROOT / "library" / ".cache"
OK_LICENSES = {"cc0", "pdm", "by"}
DEFAULT_QUERY = "quirky comedic upbeat"
# humor em português → vocabulário dos bancos (em inglês)
PT = {"engracado": "funny comedic quirky", "engracada": "funny comedic quirky", "comedia": "comedic funny", "animado": "upbeat bright", "animada": "upbeat bright", "alegre": "happy bright upbeat", "feliz": "happy bright",
      "tenso": "tense suspense", "tensa": "tense suspense", "suspense": "suspense mysterious", "misterioso": "mysterious", "misterio": "mysterious", "calmo": "calm relaxed", "calma": "calm relaxed", "relaxante": "relaxed calming",
      "epico": "epic driving", "epica": "epic driving", "acao": "action driving", "triste": "somber sad", "sombrio": "dark eerie", "terror": "horror eerie dark", "curioso": "quirky mysterious", "curiosidade": "quirky bouncy",
      "infantil": "bouncy humorous", "ciencia": "quirky mysterious", "tecnologia": "electronic driving", "historia": "epic mystical", "natureza": "calm uplifting", "militar": "epic intense", "rapido": "driving bouncing", "rapida": "driving bouncing",
      "lento": "calm slow", "eletronica": "electronic", "piano": "piano", "violao": "guitar", "jazz": "jazz", "rock": "rock", "orquestra": "orchestra epic", "medieval": "medieval", "retro": "8bit electronic", "divertido": "funny bouncy humorous", "divertida": "funny bouncy humorous"}


def norm(s):
    return re.sub(r"[^a-z0-9 ]+", " ", unicodedata.normalize("NFD", str(s or "").lower()).encode("ascii", "ignore").decode()).strip()


def terms(query):
    out = []
    for w in norm(query).split():
        out += PT.get(w, w).split()
    return [w for w in dict.fromkeys(out) if len(w) > 1]


def http(url, timeout=40):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=timeout)


def get_json(url):
    with http(url) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def hms(s):
    p = [int(x) for x in str(s or "0").split(":") if x.isdigit()]
    return sum(v * 60 ** i for i, v in enumerate(reversed(p)))


def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", str(s or ""))).strip()


# ------------------------------------------------------------------ fontes
def incompetech_search(query, n=8, min_s=45):
    CACHE.mkdir(parents=True, exist_ok=True); f = CACHE / "incompetech.json"
    if not f.exists() or time.time() - f.stat().st_mtime > 7 * 86400:
        with http("https://incompetech.com/music/royalty-free/pieces.json", 60) as r:
            f.write_bytes(r.read())
    T = terms(query); res = []
    for p in json.loads(f.read_text("utf-8", "replace")):
        dur = hms(p.get("length"))
        if dur < min_s or not p.get("filename"):
            continue
        feel, title, rest = norm(p.get("feel")), norm(p.get("title")), norm(f"{p.get('description')} {p.get('instruments')}")
        score = sum(3 * (t in feel.split()) + 2 * (t in title.split()) + (t in rest.split()) for t in T)
        if score <= 0:
            continue
        res.append((score, p.get("uploaded") or "", {
            "source": "incompetech", "title": p["title"], "author": "Kevin MacLeod", "duration": dur, "bpm": int(p["bpm"]) if str(p.get("bpm") or "").isdigit() else None,
            "tags": clean(p.get("feel")), "url": "https://incompetech.com/music/royalty-free/mp3-royaltyfree/" + urllib.parse.quote(p["filename"]),
            "page": "https://incompetech.com/music/royalty-free/music.html", "license": "CC BY 4.0", "license_url": "https://creativecommons.org/licenses/by/4.0/",
            "credit": f"\"{p['title']}\" Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0 · https://creativecommons.org/licenses/by/4.0/"}))
    res.sort(key=lambda x: (-x[0], x[1]), reverse=False)
    return [r[2] for r in res[:n]]


def openverse_search(query, n=8, min_s=45):
    q = " ".join(terms(query)) or query
    j = get_json("https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode({"q": q, "license": ",".join(sorted(OK_LICENSES)), "category": "music", "page_size": min(20, n * 3)}))
    out = []
    for r in j.get("results", []):
        dur = (r.get("duration") or 0) / 1000
        if r.get("license") not in OK_LICENSES or dur < min_s or not r.get("url") or r.get("mature"):
            continue
        lic = {"cc0": "CC0 1.0", "pdm": "Domínio público"}.get(r["license"], f"CC BY {r.get('license_version') or ''}".strip())
        who = clean(r.get("creator")) or r.get("source") or "autor desconhecido"
        out.append({"source": "openverse", "provider": r.get("source"), "title": clean(r.get("title"))[:90], "author": who[:60], "duration": round(dur), "bpm": None,
                    "tags": ", ".join(t["name"] for t in (r.get("tags") or [])[:6] if t.get("name")), "url": r["url"], "page": r.get("foreign_landing_url"), "license": lic, "license_url": r.get("license_url"),
                    "credit": f"\"{clean(r.get('title'))[:90]}\" {who[:60]} ({r.get('source')}) · {lic}" + (f" · {r.get('license_url')}" if r.get("license_url") else "")})
        if len(out) >= n:
            break
    return out


def commons_search(query, n=8, min_s=45):
    q = " ".join(terms(query)) or query
    j = get_json("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "format": "json", "generator": "search", "gsrsearch": f"filetype:audio {q} music", "gsrnamespace": 6, "gsrlimit": min(30, n * 4),
                                                                                    "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime"}))
    out = []
    for p in sorted((j.get("query") or {}).get("pages", {}).values(), key=lambda x: x.get("index", 0)):
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata") or {}
        lic = clean((md.get("LicenseShortName") or {}).get("value")); low = lic.lower()
        ok = low.startswith("cc0") or "public domain" in low or low.startswith("pd") or (low.startswith("cc by") and "sa" not in low and "nc" not in low and "nd" not in low)
        if not ok or (ii.get("duration") or 0) < min_s or not str(ii.get("mime", "")).startswith(("audio/", "application/ogg")):
            continue
        who = clean((md.get("Artist") or {}).get("value"))[:60] or "Wikimedia Commons"; title = re.sub(r"\.\w+$", "", p["title"].replace("File:", ""))[:90]
        out.append({"source": "commons", "title": title, "author": who, "duration": round(ii["duration"]), "bpm": None, "tags": "", "url": ii["url"].split("?")[0], "page": ii.get("descriptionurl"), "license": lic,
                    "license_url": clean((md.get("LicenseUrl") or {}).get("value")) or None, "credit": f"\"{title}\" {who} (Wikimedia Commons) · {lic}"})
        if len(out) >= n:
            break
    return out


SOURCES = {"incompetech": incompetech_search, "openverse": openverse_search, "commons": commons_search}


def search(query, source="incompetech", n=8, min_s=45):
    names = list(SOURCES) if source in ("all", "", None) else [source]
    out, errs = [], []
    for s in names:
        if s not in SOURCES:
            sys.exit(f"fonte desconhecida: {s} (use incompetech, openverse, commons ou all)")
        try:
            out += SOURCES[s](query, n, min_s)
        except Exception as e:
            errs.append(f"{s}: {e}")
    return out, errs


# ------------------------------------------------------------------ biblioteca
def slug_id(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", norm(s))).strip("-")[:60] or "musica"


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def register(file_id, meta):
    f = ROOT / "library" / "index.json"
    try:
        idx = json.loads(f.read_text())
    except Exception:
        idx = {"version": 1, "items": {}}
    cur = idx.setdefault("items", {}).get(f"audio/{file_id}", {})
    idx["items"][f"audio/{file_id}"] = {"skills": ["all"], "tags": [], **cur, **meta}
    f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(idx, indent=1, ensure_ascii=False))


def download(c):
    """Baixa a candidata para library/music/<id>.mp3 (converte se não for mp3) e registra crédito/licença. Devolve o caminho relativo a studio/."""
    LIB.mkdir(parents=True, exist_ok=True)
    fid = slug_id(f"{c['title']} {c['author']}"); dest = LIB / f"{fid}.mp3"
    if not dest.exists() or probe(dest) < 5:
        tmp = LIB / f".{fid}.part"
        with http(c["url"], 120) as r, open(tmp, "wb") as o:
            shutil.copyfileobj(r, o)
        if probe(tmp) < 5:
            tmp.unlink(missing_ok=True); raise RuntimeError("o arquivo baixado não é um áudio válido")
        head = tmp.read_bytes()[:3]
        if head == b"ID3" or head[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xfa"):
            tmp.replace(dest)
        else:
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-vn", "-c:a", "libmp3lame", "-q:a", "2", str(dest)], check=True); tmp.unlink(missing_ok=True)
    register(fid, {"title": f"{c['title']} – {c['author']}", "credit": c["credit"], "license": c["license"], "source": c.get("source"), "page": c.get("page"), "bpm": c.get("bpm"), "duration": round(probe(dest), 1)})
    return f"library/music/{fid}.mp3"


def write_credits(slug, ep):
    """Seção "Música" de out/<slug>/credits.md (o app cola na descrição do vídeo)."""
    mc = ep.get("musicCredit") or {}
    f = out_dir(slug) / "credits.md"; f.parent.mkdir(parents=True, exist_ok=True)
    old = f.read_text("utf-8") if f.exists() else ""
    body = re.sub(r"\n*## Música\n.*?(?=\n## |\Z)", "", old, flags=re.S).rstrip()
    if mc.get("credit"):
        body = (body + "\n\n" if body else "") + f"## Música\n- {mc['credit']}"
    f.write_text(body + "\n", encoding="utf-8")


def set_episode(slug, rel, credit, license_, extra=None):
    f = episode_dir(slug) / "episode.json"; ep = json.loads(f.read_text("utf-8"))
    ep["music"] = rel; ep["musicCredit"] = {"credit": credit, "license": license_, **(extra or {})}
    f.write_text(json.dumps(ep, indent=1, ensure_ascii=False), encoding="utf-8"); write_credits(slug, ep)
    return ep


def music_cfg():
    return {"mode": "free", "source": "incompetech", "defaultQuery": DEFAULT_QUERY, **(load_config().get("music") or {})}


def ensure(slug):
    """Chamado pelo master.py: garante a trilha de uso livre quando o modo é "free". Nunca derruba o render."""
    try:
        ep = load_episode(slug); cfg = music_cfg(); mode = ep.get("musicMode") or cfg["mode"]
        if ep.get("music") and (ROOT / ep["music"]).exists():
            write_credits(slug, ep); return ep["music"]
        if mode != "free":
            return None
        q = ep.get("musicQuery") or cfg["defaultQuery"]
        res, errs = search(q, ep.get("musicSource") or cfg["source"], 6)
        if not res and (ep.get("musicSource") or cfg["source"]) != "all":
            res, e2 = search(q, "all", 6); errs += e2
        if not res:
            print(f"AVISO música: nada de uso livre para \"{q}\" ({'; '.join(errs) or 'sem resultados'}). Usando a trilha sintética do motor."); return None
        # varia a faixa entre episódios: escolhe entre as 4 melhores pelo slug (estável para o mesmo episódio)
        c = res[sum(map(ord, slug)) % min(4, len(res))]
        rel = download(c); set_episode(slug, rel, c["credit"], c["license"], {"title": c["title"], "author": c["author"], "source": c["source"], "page": c.get("page"), "query": q, "auto": True})
        print(f"música livre: {c['title']} – {c['author']} ({c['license']}) -> {rel}"); return rel
    except Exception as e:
        print(f"AVISO música: falha ao buscar trilha livre ({e}). Usando a trilha sintética do motor."); return None


# ------------------------------------------------------------------ CLI
def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else default


def positional():
    out, skip = [], False
    for a in sys.argv[1:]:
        if skip:
            skip = False
        elif a.startswith("--"):
            skip = a != "--json"
        else:
            out.append(a)
    return out


def show(res):
    for i, c in enumerate(res):
        print(f"[{i}] {c['title']} – {c['author']}  ({c['duration'] // 60}:{c['duration'] % 60:02d}" + (f", {c['bpm']} bpm" if c.get("bpm") else "") + f")  {c['license']}  [{c['source']}]")
        if c.get("tags"):
            print(f"     {c['tags']}")
        print(f"     {c['url']}")


def main():
    P = positional()
    if not P:
        sys.exit(__doc__)
    src, n, min_s, pick = opt("--source"), int(opt("--n", 8)), int(opt("--min", 45)), int(opt("--pick", 0))
    cmd = P[0]
    if cmd == "mode":
        f = ROOT / "studio.config.json"; cfg = json.loads(f.read_text("utf-8"))
        if len(P) > 1:
            if P[1] not in ("free", "synth"):
                sys.exit("use: mode free|synth")
            cfg["music"] = {**music_cfg(), "mode": P[1]}; f.write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(json.dumps({**music_cfg(), **(cfg.get("music") or {})}, ensure_ascii=False)); return
    if cmd == "search":
        res, errs = search(P[1] if len(P) > 1 else DEFAULT_QUERY, src or "incompetech", n, min_s)
        if "--json" in sys.argv:
            print(json.dumps({"results": res, "errors": errs}, ensure_ascii=False)); return
        show(res); [print("aviso:", e) for e in errs]
        if not res:
            print("Nada encontrado. Tente palavras de humor em inglês (upbeat, funny, tense, calm, epic…) ou --source all.")
        return
    if cmd == "add":
        if opt("--cand"):
            c = json.loads(opt("--cand"))
            if not str(c.get("url", "")).startswith("https://") or not c.get("credit") or not c.get("license"):
                sys.exit("candidata inválida")
        else:
            res, errs = search(P[1] if len(P) > 1 else DEFAULT_QUERY, src or "incompetech", max(n, pick + 1), min_s)
            if len(res) <= pick:
                sys.exit("Nada encontrado. " + "; ".join(errs))
            c = res[pick]
        rel = download(c); print(json.dumps({"ok": True, "file": rel, "credit": c["credit"], "license": c["license"]}, ensure_ascii=False)); return
    if cmd == "use":
        if len(P) < 3 or not opt("--credit"):
            sys.exit('use: fetch_music.py use <slug> <arquivo> --credit "Faixa – Artista" [--license "..."]')
        slug, src_file = P[1], P[2]; p = ROOT / src_file if (ROOT / src_file).exists() else __import__("pathlib").Path(src_file).expanduser()
        if not p.exists() or probe(p) < 5:
            sys.exit(f"arquivo de áudio não encontrado ou inválido: {src_file}")
        LIB.mkdir(parents=True, exist_ok=True)
        if LIB not in p.resolve().parents:
            dst = LIB / (slug_id(p.stem) + p.suffix.lower()); shutil.copy(p, dst); p = dst
        lic = opt("--license", "Uso livre (confirmado pelo usuário)")
        register(p.stem, {"title": p.stem, "credit": opt("--credit"), "license": lic, "source": "manual"})
        rel = str(p.relative_to(ROOT)); set_episode(slug, rel, opt("--credit"), lic, {"source": "manual"})
        print(f"trilha do episódio {slug}: {rel} ({lic})"); return
    # <slug> ["busca"]
    slug = cmd; ep = load_episode(slug); cfg = music_cfg()
    q = P[1] if len(P) > 1 else ep.get("musicQuery") or cfg["defaultQuery"]
    res, errs = search(q, src or cfg["source"], max(n, pick + 1), min_s)
    if len(res) <= pick:
        sys.exit(f"Nada de uso livre para \"{q}\". " + "; ".join(errs) + " Tente outra busca ou --source all.")
    c = res[pick]; rel = download(c)
    set_episode(slug, rel, c["credit"], c["license"], {"title": c["title"], "author": c["author"], "source": c["source"], "page": c.get("page"), "query": q})
    print(f"trilha do episódio {slug}: {c['title']} – {c['author']} ({c['license']}) -> {rel}\ncrédito (vai na descrição): {c['credit']}")


if __name__ == "__main__":
    main()
