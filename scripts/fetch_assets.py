#!/usr/bin/env python3
"""Busca e baixa imagens REAIS (Wikimedia Commons e NASA) com autor e licença, para os vídeos do modo explicativo.

Buscar candidatas (não baixa nada):
  python scripts/fetch_assets.py search "Ibirapuera aerial view" [--n 10] [--source commons|nasa] [--png]

Baixar tudo que o episódio pede (campo "assets" do episode.json) e que ainda não existe:
  python scripts/fetch_assets.py <slug> [--refresh id1 id2]

Cada entrada de "assets":
  {"id": "tornado", "query": "tornado funnel Kansas", "source": "commons", "pick": 0}      # pick = nº da candidata (0 = melhor)
  {"id": "mapa-x",  "file": "File:Nome exato.jpg"}                                          # arquivo específico do Commons
  {"id": "foto",    "url": "https://...", "credit": "Autor · licença"}                       # URL direta (você confirma a licença)
  {"id": "video",   "path": "C:/meus/clip.mp4", "credit": "Arquivo próprio"}                # arquivo local (foto ou vídeo)
Só aceita licenças livres (CC0, domínio público, CC BY, CC BY-SA). Grava public/<slug>/assets/, episodes/<slug>/assets.json
(usado pelo vídeo, inclusive o crédito na tela) e out/<slug>/credits.md (cole na descrição do vídeo).
"""
import html, json, re, shutil, sys, urllib.parse, urllib.request
from common import ROOT, episode_dir, load_episode, out_dir, public_dir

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
                try:
                    from PIL import Image
                    with Image.open(dest) as im:
                        w, h = im.size
                except Exception:
                    pass
                meta[aid] = {"file": dest.name, "width": w, "height": h, "credit": e.get("credit", ""), "license": "arquivo próprio", "source": str(src)}
            elif e.get("url"):
                ext = re.search(r"\.(jpe?g|png|webp|mp4|webm)(\?|$)", e["url"], re.I)
                dest = pub / (aid + ("." + ext.group(1).lower() if ext else ".jpg"))
                download(e["url"], dest)
                w = h = 0
                try:
                    from PIL import Image
                    with Image.open(dest) as im:
                        w, h = im.size
                except Exception:
                    pass
                meta[aid] = {"file": dest.name, "width": w, "height": h, "credit": e.get("credit", ""), "license": e.get("license", "informado pelo autor do roteiro"), "source": e["url"]}
            else:
                cands = find(e)
                if not cands:
                    raise RuntimeError("nenhuma candidata livre (tente outra 'query', em inglês, ou use 'file'/'url')")
                c = cands[min(e.get("pick", 0), len(cands) - 1)]
                dest, w, h = save_image(c, pub / aid)
                meta[aid] = {"file": dest.name, "width": w, "height": h, "credit": c["credit"], "license": c["license"], "author": c["author"], "title": c["title"], "source": c["page"]}
            print(f"baixada {aid}: {meta[aid]['file']} {meta[aid]['width']}x{meta[aid]['height']}  {meta[aid]['credit']}")
        except Exception as ex:  # noqa: BLE001
            failed += 1
            print(f"FALHOU {aid}: {ex}")
    meta_f.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    lines = [f"# Créditos das imagens: {ep.get('title', slug)}", ""]
    for aid, m in meta.items():
        lines.append(f"- **{aid}**: {m.get('credit') or '(sem crédito)'}" + (f" ({m['source']})" if str(m.get("source", "")).startswith("http") else ""))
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
