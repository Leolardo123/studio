#!/usr/bin/env python3
"""Busca e baixa imagens REAIS (Wikimedia Commons e NASA) com autor e licença, para os vídeos do modo explicativo.

Buscar candidatas (não baixa nada):
  python scripts/fetch_assets.py search "Ibirapuera aerial view" [--n 10] [--source commons|nasa|pexels] [--png]
  python scripts/fetch_assets.py search "tornado timelapse" --video [--source commons|nasa|pexels]   # CLIPES de vídeo

Baixar tudo que o episódio pede (campo "assets" do episode.json) e que ainda não existe:
  python scripts/fetch_assets.py <slug> [--refresh id1 id2]

Cada entrada de "assets":
  {"id": "tornado", "query": "tornado funnel Kansas", "source": "commons", "pick": 0}      # pick = nº da candidata (0 = melhor)
  {"id": "mapa-x",  "file": "File:Nome exato.jpg"}                                          # arquivo específico do Commons
  {"id": "foto",    "url": "https://...", "credit": "Autor · licença"}                       # URL direta (você confirma a licença)
  {"id": "video",   "path": "C:/meus/clip.mp4", "credit": "Arquivo próprio"}                # arquivo local (foto ou vídeo)
  {"id": "clip-x",  "query": "tornado", "source": "commons|nasa|pexels", "kind": "clip", "pick": 0}   # clipe de banco livre
Clipes entram no vídeo com o overlay {"type":"clip","src":"clip-x","in":1,"out":4,"startAt":0,"muted":true} (veja references/shots.md).
Pexels exige PEXELS_API_KEY (grátis) em studio/.env; Commons e NASA não precisam de chave.
Só aceita licenças livres (CC0, domínio público, CC BY, CC BY-SA). Grava public/<slug>/assets/, episodes/<slug>/assets.json
(usado pelo vídeo, inclusive o crédito na tela) e out/<slug>/credits.md (cole na descrição do vídeo).
"""
import html, json, os, re, shutil, subprocess, sys, urllib.parse, urllib.request
from common import ROOT, episode_dir, load_episode, out_dir, public_dir

VIDEO_EXT = (".mp4", ".webm", ".mov", ".m4v", ".mkv")
MAX_CLIP_MB = 120


def is_video(path):
    return str(path).lower().endswith(VIDEO_EXT)


def probe_video(path):
    """(largura, altura, duração em s) via ffprobe; zeros se não houver ffprobe."""
    try:
        o = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", str(path)],
                           capture_output=True, text=True, timeout=60).stdout
        j = json.loads(o)
        st = (j.get("streams") or [{}])[0]
        return st.get("width", 0), st.get("height", 0), round(float((j.get("format") or {}).get("duration") or 0), 2)
    except Exception:
        return 0, 0, 0


def to_mp4(path):
    """Converte para H.264/AAC (.mp4) se não for mp4/webm: o Remotion lê mp4 e webm com segurança."""
    p = __import__("pathlib").Path(path)
    if p.suffix.lower() in (".mp4", ".webm"):
        return p
    out = p.with_suffix(".mp4")
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(p), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", str(out)], capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("ffmpeg não conseguiu converter o clipe: " + r.stderr[-200:])
    p.unlink(missing_ok=True)
    return out


def env_key(name):
    if os.environ.get(name):
        return os.environ[name]
    try:
        for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
            if line.startswith(name + "="):
                return line.split("=", 1)[1].strip().strip("\"'")
    except OSError:
        pass
    return ""

UA = "lowpoly-studio-explainer/1.0 (ferramenta educacional de video; uso nao comercial de teste)"
OK_LICENSE = re.compile(r"^(cc0|public domain|pd|cc[ -]by(?![- ]n[cd])|cc[ -]by[- ]sa|attribution|nasa|no restrictions)", re.I)
BAD_LICENSE = re.compile(r"(\bnc\b|\bnd\b|-nc|-nd|fair use|non-?commercial|no derivatives)", re.I)


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read())


def download(url, dest):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        shutil.copyfileobj(r, f)


def clean(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def commons_search(query, n=10, png=False, file=None):
    q = urllib.parse.quote
    if file:
        title = file if file.lower().startswith("file:") else "File:" + file
        url = ("https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime|extmetadata"
               f"&iiurlwidth=1800&titles={q(title)}")
    else:
        url = ("https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6"
               f"&gsrsearch={q(query + ' filetype:bitmap')}&gsrlimit={max(n * 3, 20)}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1800")
    pages = (get_json(url).get("query") or {}).get("pages") or {}
    out = []
    for p in sorted(pages.values(), key=lambda p: p.get("index", 0)):
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata") or {}
        lic = clean((md.get("LicenseShortName") or {}).get("value"))
        if not lic or BAD_LICENSE.search(lic) or not OK_LICENSE.search(lic):
            continue
        if ii.get("mime") not in ("image/jpeg", "image/png", "image/webp"):
            continue
        if png and ii.get("mime") != "image/png":
            continue
        w, h = ii.get("width", 0), ii.get("height", 0)
        if w < 900 and not file:
            continue
        author = clean((md.get("Artist") or {}).get("value"))
        if not author or "unknown" in author.lower() or "not provided" in author.lower():
            author = "autor desconhecido"
        out.append({"source": "commons", "title": p["title"].replace("File:", ""), "url": ii.get("thumburl") or ii["url"], "page": ii.get("descriptionurl"),
                    "mime": ii["mime"], "width": ii.get("thumbwidth") or w, "height": ii.get("thumbheight") or h, "license": lic, "author": author[:80],
                    "credit": f"{author[:60]} · {lic} · Wikimedia Commons"})
    return out[:n]


def nasa_search(query, n=10):
    data = get_json("https://images-api.nasa.gov/search?media_type=image&q=" + urllib.parse.quote(query))
    out = []
    for it in (data.get("collection", {}).get("items") or [])[:n]:
        d = (it.get("data") or [{}])[0]
        links = it.get("links") or []
        if not links:
            continue
        thumb = links[0]["href"]
        big = re.sub(r"~(thumb|small|medium)\.", "~large.", thumb)
        out.append({"source": "nasa", "title": d.get("title", "")[:90], "url": big, "page": f"https://images.nasa.gov/details/{d.get('nasa_id')}", "mime": "image/jpeg",
                    "width": 0, "height": 0, "license": "NASA (uso geral permitido; confira a página)", "author": (d.get("photographer") or d.get("secondary_creator") or d.get("center") or "NASA")[:60],
                    "credit": f"{(d.get('photographer') or d.get('center') or 'NASA')[:50]} · NASA"})
    return out


def commons_video_search(query, n=10):
    q = urllib.parse.quote
    url = ("https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6"
           f"&gsrsearch={q(query + ' filetype:video')}&gsrlimit={max(n * 3, 20)}&prop=imageinfo&iiprop=url|size|mime|extmetadata|mediatype")
    pages = (get_json(url).get("query") or {}).get("pages") or {}
    out = []
    for p in sorted(pages.values(), key=lambda p: p.get("index", 0)):
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata") or {}
        lic = clean((md.get("LicenseShortName") or {}).get("value"))
        if not lic or BAD_LICENSE.search(lic) or not OK_LICENSE.search(lic):
            continue
        if ii.get("mime") not in ("video/webm", "video/mp4"):
            continue
        if (ii.get("size") or 0) > MAX_CLIP_MB * 1_000_000:
            continue
        author = clean((md.get("Artist") or {}).get("value"))
        if not author or "unknown" in author.lower() or "not provided" in author.lower():
            author = "autor desconhecido"
        out.append({"source": "commons", "title": p["title"].replace("File:", ""), "url": ii["url"], "page": ii.get("descriptionurl"), "mime": ii["mime"],
                    "width": ii.get("width", 0), "height": ii.get("height", 0), "license": lic, "author": author[:80], "credit": f"{author[:60]} · {lic} · Wikimedia Commons"})
    return out[:n]


def nasa_video_search(query, n=10):
    data = get_json("https://images-api.nasa.gov/search?media_type=video&q=" + urllib.parse.quote(query))
    out = []
    for it in (data.get("collection", {}).get("items") or [])[:n]:
        d = (it.get("data") or [{}])[0]
        try:
            files = get_json(it["href"])
        except Exception:
            continue
        mp4s = [u for u in files if isinstance(u, str) and u.lower().endswith(".mp4") and "~orig" not in u]
        pick = next((u for u in mp4s if "~medium" in u), None) or next((u for u in mp4s if "~mobile" not in u and "~small" not in u), None) or (mp4s[0] if mp4s else None)
        if not pick:
            continue
        pick = pick.replace("http://", "https://")
        out.append({"source": "nasa", "title": d.get("title", "")[:90], "url": urllib.parse.quote(pick, safe=":/%"), "page": f"https://images.nasa.gov/details/{d.get('nasa_id')}", "mime": "video/mp4",
                    "width": 0, "height": 0, "license": "NASA (uso geral permitido; confira a página)", "author": (d.get("secondary_creator") or d.get("center") or "NASA")[:60],
                    "credit": f"{(d.get('secondary_creator') or d.get('center') or 'NASA')[:50]} · NASA"})
    return out


def pexels_video_search(query, n=10):
    key = env_key("PEXELS_API_KEY")
    if not key:
        raise RuntimeError("Pexels exige PEXELS_API_KEY (grátis, pexels.com/api) em studio/.env")
    req = urllib.request.Request("https://api.pexels.com/videos/search?per_page=%d&query=%s" % (n, urllib.parse.quote(query)), headers={"Authorization": key, "User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        data = json.loads(r.read())
    out = []
    for v in data.get("videos", []):
        files = [f for f in v.get("video_files", []) if f.get("file_type") == "video/mp4" and (f.get("width") or 0) <= 1920]
        if not files:
            continue
        f = sorted(files, key=lambda f: f.get("width") or 0, reverse=True)[0]
        who = (v.get("user") or {}).get("name", "Pexels")
        out.append({"source": "pexels", "title": (v.get("url") or "").rstrip("/").split("/")[-1][:90], "url": f["link"], "page": v.get("url"), "mime": "video/mp4",
                    "width": f.get("width", 0), "height": f.get("height", 0), "license": "Licença Pexels (uso livre, crédito opcional)", "author": who[:60], "credit": f"{who[:60]} · Pexels"})
    return out


def find_video(entry):
    src = entry.get("source", "commons")
    if src == "nasa":
        return nasa_video_search(entry["query"])
    if src == "pexels":
        return pexels_video_search(entry["query"])
    return commons_video_search(entry["query"], 12)


def find(entry):
    src = entry.get("source", "commons")
    if entry.get("file"):
        c = commons_search("", file=entry["file"])
    elif src == "nasa":
        c = nasa_search(entry["query"])
    else:
        c = commons_search(entry["query"], 12, png=entry.get("kind") == "cutout")
    return c


def save_image(c, dest_noext):
    ext = ".png" if c["mime"] == "image/png" else ".webp" if c["mime"] == "image/webp" else ".jpg"
    dest = dest_noext.with_suffix(ext)
    download(c["url"], dest)
    w, h = c["width"], c["height"]
    try:
        from PIL import Image
        with Image.open(dest) as im:
            w, h = im.size
    except Exception:
        pass
    return dest, w, h


def cmd_search(args):
    n = int(args[args.index("--n") + 1]) if "--n" in args else 10
    source = args[args.index("--source") + 1] if "--source" in args else "commons"
    query = " ".join(a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or args[i - 1] not in ("--n", "--source")))
    if "--video" in args:
        res = {"nasa": nasa_video_search, "pexels": pexels_video_search}.get(source, commons_video_search)(query, n)
    else:
        res = nasa_search(query, n) if source == "nasa" else commons_search(query, n, png="--png" in args)
    if not res:
        print("nenhuma candidata livre encontrada; tente outros termos (em inglês costuma render mais).")
    for i, c in enumerate(res):
        print(f"[{i}] {c['title']}\n    {c['width']}x{c['height']}  {c['license']}  ·  {c['author']}\n    {c['page']}")


def cmd_episode(slug, args):
    ep = load_episode(slug)
    wanted = ep.get("assets") or sys.exit("episode.json não tem o campo 'assets'")
    refresh = set(args[args.index("--refresh") + 1:]) if "--refresh" in args else set()
    meta_f = episode_dir(slug) / "assets.json"
    meta = json.loads(meta_f.read_text(encoding="utf-8")) if meta_f.exists() else {}
    pub = public_dir(slug) / "assets"
    pub.mkdir(parents=True, exist_ok=True)
    failed = 0
    for e in wanted:
        aid = e["id"]
        have = meta.get(aid)
        if have and (pub / have["file"]).exists() and aid not in refresh:
            print(f"ok (já existe) {aid}")
            continue
        try:
            if e.get("path"):
                src = (ROOT / e["path"]) if not re.match(r"^([A-Za-z]:|/)", e["path"]) else __import__("pathlib").Path(e["path"])
                dest = pub / (aid + src.suffix.lower())
                shutil.copy(src, dest)
                w = h = 0
                dur = 0
                if is_video(dest):
                    dest = to_mp4(dest)
                    w, h, dur = probe_video(dest)
                else:
                    try:
                        from PIL import Image
                        with Image.open(dest) as im:
                            w, h = im.size
                    except Exception:
                        pass
                meta[aid] = {"file": dest.name, "width": w, "height": h, "credit": e.get("credit", ""), "license": "arquivo próprio", "source": str(src), **({"kind": "clip", "duration": dur} if dur else {})}
            elif e.get("url"):
                ext = re.search(r"\.(jpe?g|png|webp|mp4|webm)(\?|$)", e["url"], re.I)
                dest = pub / (aid + ("." + ext.group(1).lower() if ext else ".jpg"))
                download(e["url"], dest)
                w = h = 0
                dur = 0
                if is_video(dest):
                    w, h, dur = probe_video(dest)
                else:
                    try:
                        from PIL import Image
                        with Image.open(dest) as im:
                            w, h = im.size
                    except Exception:
                        pass
                meta[aid] = {"file": dest.name, "width": w, "height": h, "credit": e.get("credit", ""), "license": e.get("license", "informado pelo autor do roteiro"), "source": e["url"], **({"kind": "clip", "duration": dur} if dur else {})}
            elif e.get("kind") == "clip":
                cands = find_video(e)
                if not cands:
                    raise RuntimeError("nenhum clipe livre encontrado (tente outra 'query', em inglês, outro 'source', ou use 'path'/'url')")
                c = cands[min(e.get("pick", 0), len(cands) - 1)]
                dest = pub / (aid + (".webm" if c["mime"] == "video/webm" else ".mp4"))
                download(c["url"], dest)
                w, h, dur = probe_video(dest)
                meta[aid] = {"file": dest.name, "width": w or c["width"], "height": h or c["height"], "duration": dur, "kind": "clip", "credit": c["credit"], "license": c["license"], "author": c["author"], "title": c["title"], "source": c["page"]}
            else:
                cands = find(e)
                if not cands:
                    raise RuntimeError("nenhuma candidata livre (tente outra 'query', em inglês, ou use 'file'/'url')")
                c = cands[min(e.get("pick", 0), len(cands) - 1)]
                dest, w, h = save_image(c, pub / aid)
                meta[aid] = {"file": dest.name, "width": w, "height": h, "credit": c["credit"], "license": c["license"], "author": c["author"], "title": c["title"], "source": c["page"]}
            print(f"baixada {aid}: {meta[aid]['file']} {meta[aid]['width']}x{meta[aid]['height']}" + (f" {meta[aid]['duration']}s" if meta[aid].get("duration") else "") + f"  {meta[aid]['credit']}")
        except Exception as ex:  # noqa: BLE001
            failed += 1
            print(f"FALHOU {aid}: {ex}")
    meta_f.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    lines = [f"# Créditos das imagens: {ep.get('title', slug)}", ""]
    for aid, m in meta.items():
        lines.append(f"- **{aid}**: {m.get('credit') or '(sem crédito)'}" + (f" ({m['source']})" if str(m.get("source", "")).startswith("http") else ""))
    mc = (load_episode(slug).get("musicCredit") or {}).get("credit")      # seção de música (fetch_music.py) sobrevive à regravação
    if mc:
        lines += ["", "## Música", f"- {mc}"]
    (out_dir(slug) / "credits.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"assets.json e out/{slug}/credits.md escritos." + (f" {failed} falha(s)." if failed else ""))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if sys.argv[1] == "search":
        cmd_search(sys.argv[2:])
    else:
        cmd_episode(sys.argv[1], sys.argv[2:])
