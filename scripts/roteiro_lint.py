"""Auditoria de roteiro: vícios de texto de IA, ritmo e tamanho.

Uso (a partir de studio/):
    python scripts/roteiro_lint.py <slug>            # lê episodes/<slug>/episode.json
    python scripts/roteiro_lint.py <slug> --write    # grava "lint": {errors, warnings} no episode.json
    python scripts/roteiro_lint.py --text "frase..." # testa um texto solto

Saída: um achado por linha (ERRO ou AVISO) com o beat e o trecho. Código de saída 1 se houver ERRO.
Regras e alternativas: references/roteiro-retencao.md (Parte 2).
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (id, nível, regex, mensagem). Regex roda em texto minúsculo e sem acento nos termos marcados com ~
def _n(s):
    return (s.lower().replace("á", "a").replace("à", "a").replace("â", "a").replace("ã", "a")
            .replace("é", "e").replace("ê", "e").replace("í", "i").replace("ó", "o").replace("ô", "o")
            .replace("õ", "o").replace("ú", "u").replace("ç", "c"))

SUBJ = r"(?:e|foi|era|sao|eram|seria|sera|esta|estava|ficou|tem|tinha|aconteceu|existe)"
RULES = [
    ("nao-e-x-e-y", "ERRO", r"\bnao (?:e|foi|era|sao|eram|seria|se trata de|ha)\b[^.!?;]{1,60}[,;.!?:]\s*(?:mas |e |foi |era |sao |eh )?(?:(?:isso|ele|ela|aquilo|aquele|aquela|esse|essa|isto)\s+)?(?:e|foi|era|sao|eram|mas|de)\b",
     "contraste negado 'não é X, é Y'"),
    ("nao-e-so", "ERRO", r"\bnao (?:e|foi|era|sao)\s+(?:so|apenas|somente|meramente|simplesmente)\b|\bnao apenas\b[^.!?]{1,60}\bmas (?:tambem|ainda)\b",
     "'não é só X' / 'não apenas X, mas Y'"),
    ("isso-nao-e", "ERRO", r"\b(?:isso|isto|aquilo|ele|ela)\s+nao\s+(?:e|foi|era)\b[^.!?]{0,50}[.!?]\s*(?:isso|isto|aquilo|ele|ela)\s+(?:e|foi|era)\b",
     "'Isso não é X. Isso é Y.'"),
    ("mais-do-que", "AVISO", r"\bmais do que (?:um|uma|apenas|so)\b[^.!?]{0,40},",
     "'mais do que um X, Y'"),
    ("nao-se-trata", "ERRO", r"\bnao se trata d[eoa]s?\b|\bo problema nao (?:era|e|foi)\b|\ba questao nao (?:e|era)\b",
     "'não se trata de X' / 'o problema não era X'"),
    ("x-nao-y", "AVISO", r"\b\w+\?\s*nao\.\s+\w+", "'X? Não. Y.'"),
    ("anuncio", "ERRO", r"\b(?:mas )?(?:aqui|agora) (?:vem|esta) (?:a parte|o (?:melhor|pior|ponto|detalhe|mais))|\bo mais (?:curioso|interessante|louco|surpreendente|assustador)\b[^.]{0,6}[?:]|\bprepare-?se\b|\bspoiler\b|\be e (?:aqui|ai) que\b|\bmas (?:calma|espera),? tem mais\b",
     "anúncio do que vem ('aqui vem a parte…', 'o mais curioso?')"),
    ("convite-ia", "ERRO", r"\b(?:mergulh\w+|vamos (?:explorar|descobrir|mergulhar)|descubra|neste video|nesse video|neste short|ao longo deste|nao perca)\b",
     "convite/muleta de IA ('mergulhe', 'neste vídeo', 'descubra')"),
    ("abertura-cliche", "ERRO", r"^\s*(?:imagine|voce ja parou|voce sabia|em um mundo|ja imaginou|e se eu te dissesse|bem[- ]vindos?|ola|oi gente)\b",
     "abertura clichê"),
    ("moral-final", "ERRO", r"\b(?:no fim das contas|no final das contas|a licao (?:e|foi)|isso nos ensina|isso nos mostra que|a natureza sempre|e assim que|a verdade e que|no fundo,)\b",
     "moral/fecho filosófico"),
    ("palco", "AVISO", r"\b(?:jornada|sinfonia|espetaculo|danca (?:da|do|de)|palco|um mundo a parte|tapecaria|reino de)\b",
     "metáfora de palco/épica"),
    ("adjetivo-muleta", "AVISO", r"\b(?:incrivel|fascinante|impressionante|surpreendente|revolucionari[oa]|extraordinari[oa]|inacreditavel|simplesmente|literalmente|verdadeir[oa] (?:obra|maestr|espetac))\b",
     "adjetivo-muleta (troque por um fato)"),
    ("hedge", "AVISO", r"\b(?:de certa forma|podemos dizer que|vale (?:ressaltar|destacar|lembrar)|e importante (?:notar|destacar|ressaltar)|cabe destacar)\b",
     "hedge vazio"),
    ("resposta-imediata", "AVISO", r"(?:\b(?:o resultado|a resposta|o motivo|o problema|a causa|o segredo|a explicacao|o culpado)\?\s+\w+)|(?:\be sabe o que\b)|(?:\bsabe (?:por que|o que|quem)\?)",
     "pergunta retórica com resposta imediata"),
    ("fecho-generico", "ERRO", r"\b(?:e voce,? o que acha|qual (?:e )?(?:o )?seu favorito|deixe (?:seu|nos) comentario|conta pra gente|me conta nos comentarios|nos vemos|ate a proxima|espero que (?:tenham|tenha) gostado|se inscreva|siga para mais)\b",
     "fecho genérico/despedida"),
    ("travessao", "AVISO", r"[—–]", "travessão (não existe na fala)"),
]

TRIPLET = re.compile(r"\b(\w{3,}),\s+(\w{3,})\s+e\s+(\w{3,})\b")
FRAG = re.compile(r"(?:^|[.!?]\s+)(\w+)\.\s+(\w+)\.\s+(\w+)\.(?=\s|$)")


def sentences(text):
    parts = re.split(r"(?<=[.!?…])\s+", text.strip())
    return [p for p in parts if p]


def words(s):
    return re.findall(r"[\wÀ-ÿ'-]+", s)


def lint_blocks(blocks, length=None, kind=None):
    out = []  # (nível, beat, trecho, mensagem)
    allsent = []
    for b in blocks:
        beat, text = b.get("beat", "?"), b.get("text", "")
        norm = _n(text)
        for rid, level, rx, msg in RULES:
            for m in re.finditer(rx, norm):
                a, e = m.start(), m.end()
                out.append((level, beat, text[max(0, a - 10):e + 20].strip(), f"{msg} [{rid}]"))
        for m in TRIPLET.finditer(text):
            out.append(("AVISO", beat, m.group(0), "lista de três com ritmo igual [regra-de-tres]"))
        for m in FRAG.finditer(text):
            out.append(("AVISO", beat, m.group(0), "fragmentos dramáticos em série [fragmentos]"))
        for s in sentences(text):
            allsent.append((beat, s))

    # ritmo: tamanhos e aberturas
    lens = [len(words(s)) for _, s in allsent]
    for i in range(2, len(lens)):
        if max(lens[i - 2:i + 1]) - min(lens[i - 2:i + 1]) <= 1 and lens[i] >= 5:
            out.append(("AVISO", allsent[i][0], allsent[i][1][:60], "3 frases seguidas do mesmo tamanho [ritmo]"))
            break
    firsts = [_n(words(s)[0]) if words(s) else "" for _, s in allsent]
    for i in range(2, len(firsts)):
        if firsts[i] and firsts[i] == firsts[i - 1] == firsts[i - 2] and firsts[i] not in ("o", "a"):
            out.append(("AVISO", allsent[i][0], allsent[i][1][:60], f"3 frases seguidas abrindo com '{firsts[i]}' [abertura-repetida]"))
            break
    # cadeias de ações filmáveis (natureza, história, explicativo) toleram frases mais longas
    short_kind = kind in ("comedia", "tutorial")
    err_max, warn_max = (20, 16) if short_kind else (26, 22)
    for beat, s in allsent:
        n = len(words(s))
        if n > err_max:
            out.append(("ERRO", beat, s[:70], f"frase com {n} palavras (máx. {err_max}) [longa]"))
        elif n > warn_max:
            out.append(("AVISO", beat, s[:70], f"frase com {n} palavras (ideal até {warn_max}) [longa]"))

    # perguntas
    qs = [(b, s) for b, s in allsent if s.rstrip().endswith("?")]
    if len(qs) > 3:
        out.append(("AVISO", qs[3][0], qs[3][1][:70], f"{len(qs)} perguntas no roteiro (use poucas) [perguntas]"))
    if len([1 for b, s in qs if b not in ("gancho", "fecho", "abertura")]) > 1:
        out.append(("AVISO", qs[-1][0], qs[-1][1][:70], "mais de uma pergunta retórica no meio [perguntas]"))

    # frases duplicadas
    seen = {}
    for beat, s in allsent:
        k = _n(re.sub(r"\W+", " ", s)).strip()
        if k in seen and len(k) > 12:
            out.append(("AVISO", beat, s[:60], "frase repetida (só vale se for callback proposital) [repeticao]"))
        seen[k] = 1

    # tamanho
    total = sum(len(words(b.get("text", ""))) for b in blocks)
    return out, total


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    if args[0] == "--text":
        blocks, ep, path = [{"beat": "texto", "text": " ".join(args[1:])}], {}, None
    else:
        path = ROOT / "episodes" / args[0] / "episode.json"
        if not path.exists():
            sys.exit(f"Episódio não encontrado: {path}")
        ep = json.loads(path.read_text(encoding="utf-8"))
        blocks = ep.get("script") or []
        if not blocks:
            sys.exit("episode.json sem 'script'.")
    findings, total = lint_blocks(blocks, ep.get("length"), ep.get("scriptKind"))
    for level, beat, frag, msg in findings:
        print(f"{level:5} [{beat}] {msg}\n      «{frag}»")
    errors = sum(1 for f in findings if f[0] == "ERRO")
    warnings = len(findings) - errors
    wps = {"historia": 3.7, "comedia": 3.3, "tutorial": 3.0}.get(ep.get("scriptKind"), 2.6)
    print(f"\n{total} palavras ≈ {total / wps:.0f} s ({wps} palavras/s) · {errors} erro(s) · {warnings} aviso(s)")
    if ep.get("scriptKind") in ("comedia", "tutorial") and not ep.get("retention"):
        print("AVISO campo 'retention' ausente (preencha os dispositivos R1–R10).")
    if "--write" in args and path:
        ep["lint"] = {"errors": errors, "warnings": warnings}
        path.write_text(json.dumps(ep, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("lint gravado no episode.json")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
