#!/usr/bin/env python3
"""Confere o texto da tela contra o roteiro e os fatos (o LLM às vezes inventa datas, números e nomes).

Uso (cwd = studio/doc-parallax/):  python tools/check_text.py <slug>      (o build.py também chama)
Regra: todo NÚMERO (ano, data, valor, contagem) e todo NOME PRÓPRIO (palavra com maiúscula que não começa frase)
que aparece num texto de cena precisa existir em script.txt ou facts.md. Número ausente = ERRO; nome ausente = aviso.
Formas equivalentes aceitas: "1.102.890" = "1,102,890" = "1102890"; "US$ 1,65 bilhão" bate com "1,65"; acentos e caixa ignorados.
"""
import json, re, sys, unicodedata
from pathlib import Path

E = Path(__file__).resolve().parents[1]


def fold(s):
    return unicodedata.normalize("NFKD", str(s).lower()).encode("ascii", "ignore").decode()


def nums(s):
    out = set()
    for m in re.finditer(r"\d[\d.,]*\d|\d", s):
        raw = m.group(0)
        out.add(re.sub(r"[.,]", "", raw))
    return out


def check(p, scenes):
    src = ""
    for f in ("script.txt", "facts.md"):
        if (p / f).exists(): src += "\n" + (p / f).read_text(encoding="utf-8")
    if not src.strip():
        raise FileNotFoundError
    fs = fold(src); src_nums = nums(src)
    # números por extenso mais comuns também valem (ex.: "mil novecentos e vinte e nove" não, mas anos no roteiro geralmente vêm em dígitos)
    errs, warns = [], []
    for s in scenes:
        for it in s.get("text", []):
            txt = f"{it.get('text', '')} {it.get('sub', '') or ''}"
            for n in nums(txt):
                if n not in src_nums and not (len(n) <= 2 and n.lstrip("0") in {"", "1", "2", "3"}):
                    errs.append(f"cena {s['id']}: número \"{n}\" do texto \"{it['text']}\" não está no roteiro nem em facts.md")
            for w in re.findall(r"(?<![.!?]\s)(?<!^)\b[A-ZÀ-Ý][\wÀ-ÿ'-]{2,}", txt):
                if fold(w) not in fs and it.get("kind") not in ("keyword", "chapter"):
                    warns.append(f"cena {s['id']}: nome \"{w}\" (texto \"{it['text']}\") não aparece no roteiro/fatos")
    return errs, warns


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    p = E / "projects" / sys.argv[1]
    tl = json.loads((p / "timeline.json").read_text())
    e, w = check(p, tl["scenes"])
    for x in w: print("aviso:", x)
    for x in e: print("ERRO:", x)
    print("ok" if not e else f"{len(e)} erro(s)")
    sys.exit(1 if e else 0)


if __name__ == "__main__":
    main()
