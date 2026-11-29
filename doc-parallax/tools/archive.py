#!/usr/bin/env python3
"""Imagens de ARQUIVO de uso livre para o documentário (fotos históricas, documentos, mapas), com crédito.

Fontes (sem chave): Wikimedia Commons (inclui boa parte do acervo da Library of Congress, NARA, Bundesarchiv…)
e Openverse (Flickr Commons, museus…). Só licenças que permitem vídeo monetizado: domínio público, CC0, CC BY
(CC BY exige crédito: vai para credits.md). CC BY-SA/NC/ND ficam fora, como no fetch_music.py.

Uso (cwd = studio/doc-parallax/):
  python tools/archive.py search "<busca em inglês>" [--n 12] [--min 1000] [--source commons|openverse|all] [--json]
  python tools/archive.py sheet <slug> "<busca>" [--n 12]        baixa miniaturas e monta projects/<slug>/cand/<q>.jpg (olhe e escolha o índice)
  python tools/archive.py get <slug> "<busca>" --name <nome> [--pick i]   baixa a candidata i (padrão 0) para public/img/<nome>.jpg
  python tools/archive.py add <slug> <arquivo> --name <nome> --credit "texto" [--license "..."]   imagem enviada pelo usuário
Créditos: projects/<slug>/credits.json (lista) → tools/build.py escreve studio/out/<slug>/credits.md.
Dica: buscas em inglês e específicas ("1929 Wall Street crowd", "Henry Ford portrait 1919") rendem mais que temas vagos.
"""
import hashlib, io, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

E = Path(__file__).resolve().parents[1]
UA = "doc-parallax-archive/1.0 (local video tool)"
CACHE = E / ".cache" / "archive"


def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", str(s or ""))).strip()


_last = [0.0]


def http(url, timeout=60):
    """GET educado: 1 req/s para upload.wikimedia.org (miniaturas só em larguras padrão: 330/960/1280/1920) e espera no 429."""
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for k in range(4):
        if "upload.wikimedia.org" in url:
            dt = time.time() - _last[0]
            if dt < 1.1: time.sleep(1.1 - dt)
            _last[0] = time.time()
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 429 and "upload.wikimedia.org" in url:
                # limite do Commons por IP: insistir piora (o bloqueio renova). Para já e avisa.
                raise SystemExit("Commons limitou este IP (HTTP 429). Espere ~10 min e tente de novo, ou use --source openverse. Não repita em sequência.")
            if e.code in (429, 503) and k < 3:
                time.sleep(8 * (k + 1)); continue
            raise


def get_json(url):
    return json.loads(http(url).decode("utf-8"))


def lic_ok(low):
    low = low.lower()
    if any(x in low for x in ("-sa", " sa", "-nc", " nc", "-nd", " nd", "sharealike", "noncommercial", "noderiv")):
        return False
    return low.startswith("cc0") or "public domain" in low or low.startswith("pd") or "no restrictions" in low or low.startswith("cc by") or low == "cc-by"


STD_W = (330, 500, 960, 1280, 1920)


def commons_thumb(orig, width, want):
    """URL de miniatura PADRÃO do Commons (o original é limitado para clientes anônimos: 429 com retry-after 600)."""
    m = re.match(r"https://upload\.wikimedia\.org/wikipedia/commons/(\w)/(\w\w)/([^?]+)", orig)
    if not m:
        return orig
    a, ab, name = m.groups()
    w = max([x for x in STD_W if x <= min(want, width)] or [STD_W[0]])
    suf = ".jpg" if name.lower().endswith((".tif", ".tiff")) else ""
    pre = "lossy-page1-" if suf else ""
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{a}/{ab}/{name}/{pre}{w}px-{name}{suf}"


def commons(query, n, min_w):
    j = get_json("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "format": "json", "generator": "search", "gsrsearch": f"filetype:bitmap {query}", "gsrnamespace": 6,
        "gsrlimit": min(50, n * 4), "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 1920}))
    out = []
    for p in sorted((j.get("query") or {}).get("pages", {}).values(), key=lambda x: x.get("index", 0)):
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata") or {}
        lic = clean((md.get("LicenseShortName") or {}).get("value"))
        if not lic_ok(lic) or ii.get("width", 0) < min_w or not str(ii.get("mime", "")).startswith("image/") or "svg" in ii.get("mime", ""):
            continue
        who = clean((md.get("Artist") or {}).get("value"))[:80] or "autor desconhecido"
        title = re.sub(r"\.\w+$", "", p["title"].replace("File:", ""))[:100]
        date = clean((md.get("DateTimeOriginal") or {}).get("value"))[:40]
        out.append({"source": "commons", "title": title, "author": who, "date": date, "w": ii["width"], "h": ii["height"],
                    "url": commons_thumb(ii["url"], ii["width"], 1920), "orig": ii["url"],
                    "thumb": commons_thumb(ii["url"], ii["width"], 330), "page": ii.get("descriptionurl"), "license": lic,
                    "desc": clean((md.get("ImageDescription") or {}).get("value"))[:200],
                    "credit": f"\"{title}\" — {who} (Wikimedia Commons) · {lic}"})
        if len(out) >= n:
            break
    return out


def openverse(query, n, min_w):
    j = get_json("https://api.openverse.org/v1/images/?" + urllib.parse.urlencode({"q": query, "license": "pdm,cc0,by", "page_size": min(20, n * 2), "mature": "false"}))
    out = []
    for r in j.get("results", []):
        if r.get("license") not in ("pdm", "cc0", "by") or (r.get("width") and r["width"] < min_w) or not r.get("url"):
            continue
        lic = {"cc0": "CC0 1.0", "pdm": "Domínio público"}.get(r["license"], f"CC BY {r.get('license_version') or ''}".strip())
        who = clean(r.get("creator")) or r.get("source") or "autor desconhecido"
        out.append({"source": "openverse", "title": clean(r.get("title"))[:100], "author": who[:80], "date": "", "w": r.get("width") or 0, "h": r.get("height") or 0,
                    "url": r["url"], "orig": r["url"], "thumb": r.get("thumbnail"), "page": r.get("foreign_landing_url"), "license": lic, "desc": "",
                    "credit": f"\"{clean(r.get('title'))[:100]}\" — {who[:80]} ({r.get('source')}) · {lic}"})
        if len(out) >= n:
            break
    return out


def search(query, n=12, min_w=1000, source="all"):
    srcs = {"commons": commons, "openverse": openverse}
    names = list(srcs) if source == "all" else [source]
    out = []
    for s in names:
        try:
            out += srcs[s](query, n, min_w)
        except Exception as e:
            print(f"aviso: {s} falhou ({e})", file=sys.stderr)
    return out[: n * len(names)]


def cached(url):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / (hashlib.sha1(url.encode()).hexdigest()[:16] + Path(urllib.parse.urlparse(url).path).suffix[:5])
    if not f.exists():
        f.write_bytes(http(url, 120))
    return f


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else default


def proj(slug):
    p = E / "projects" / slug
    if not p.exists():
        sys.exit(f"projeto não existe: {p} (tools/new_project.py {slug})")
    return p


def save_img(src_bytes, dst):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(src_bytes))).convert("RGB")
    if max(im.size) > 3000:
        im.thumbnail((3000, 3000))
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, quality=92)
    return im.size


def credit(p, name, c):
    f = p / "credits.json"
    cur = json.loads(f.read_text()) if f.exists() else []
    cur = [x for x in cur if x.get("name") != name] + [{"name": name, **c}]
    f.write_text(json.dumps(cur, ensure_ascii=False, indent=1))


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    for k in ("--n", "--min", "--source", "--name", "--pick", "--credit", "--license"):
        if k in sys.argv:
            v = opt(k)
            if v in a: a.remove(v)
    n, min_w, src = int(opt("--n", 12)), int(opt("--min", 1000)), opt("--source", "all")
    if not a:
        sys.exit(__doc__)
    cmd = a[0]
    if cmd == "search" and len(a) == 2:
        r = search(a[1], n, min_w, src)
        if "--json" in sys.argv:
            print(json.dumps(r, ensure_ascii=False, indent=1)); return
        for i, c in enumerate(r):
            print(f"[{i}] {c['w']}x{c['h']} {c['source']:9} {c['license']:18} {c['title'][:70]}  {c['date']}")
    elif cmd == "sheet" and len(a) == 3:
        from PIL import Image, ImageDraw
        p = proj(a[1]); r = search(a[2], n, min_w, src)
        if not r:
            sys.exit("nenhuma imagem livre encontrada: tente outra busca (inglês, mais específica)")
        W, H, cols = 360, 240, 4
        sheet = Image.new("RGB", (cols * W, -(-len(r) // cols) * (H + 34)), (20, 20, 20)); d = ImageDraw.Draw(sheet)
        for i, c in enumerate(r):
            try:
                im = Image.open(cached(c.get("thumb") or c["url"])).convert("RGB"); im.thumbnail((W - 8, H - 8))
                x, y = (i % cols) * W, (i // cols) * (H + 34)
                sheet.paste(im, (x + (W - im.width) // 2, y + (H - im.height) // 2))
                d.text((x + 6, y + H + 2), f"[{i}] {c['w']}x{c['h']} {c['license'][:14]}", fill=(255, 220, 80))
                d.text((x + 6, y + H + 16), c["title"][:52], fill=(200, 200, 200))
            except SystemExit as e:
                print(f"aviso: {e} (miniaturas restantes puladas)", file=sys.stderr); break
            except Exception as e:
                print(f"aviso: miniatura {i} falhou ({e})", file=sys.stderr)
        out = p / "cand" / (re.sub(r"[^a-z0-9]+", "-", a[2].lower()).strip("-")[:50] + ".jpg")
        out.parent.mkdir(exist_ok=True); sheet.save(out, quality=85)
        (out.with_suffix(".json")).write_text(json.dumps(r, ensure_ascii=False, indent=1))
        print(out)
    elif cmd == "get" and len(a) == 3:
        p = proj(a[1]); name = opt("--name") or sys.exit("falta --name")
        cj = p / "cand" / (re.sub(r"[^a-z0-9]+", "-", a[2].lower()).strip("-")[:50] + ".json")
        r = json.loads(cj.read_text()) if cj.exists() else search(a[2], n, min_w, src)
        i = int(opt("--pick", 0))
        if i >= len(r):
            sys.exit(f"só há {len(r)} candidatas")
        c = r[i]
        size = save_img(cached(c["url"]).read_bytes(), p / "public" / "img" / f"{name}.jpg")
        credit(p, name, {k: c[k] for k in ("title", "author", "date", "page", "license", "credit", "source")})
        print(json.dumps({"file": f"img/{name}.jpg", "size": size, "credit": c["credit"]}, ensure_ascii=False))
    elif cmd == "add" and len(a) == 3:
        p = proj(a[1]); name = opt("--name") or sys.exit("falta --name")
        size = save_img(Path(a[2]).read_bytes(), p / "public" / "img" / f"{name}.jpg")
        credit(p, name, {"title": name, "author": "", "license": opt("--license", "enviada pelo usuário"), "credit": opt("--credit", "imagem enviada pelo usuário"), "source": "user"})
        print(json.dumps({"file": f"img/{name}.jpg", "size": size}))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
