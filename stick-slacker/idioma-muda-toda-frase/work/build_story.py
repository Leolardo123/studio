"""Monta web/story.js = work/story.body.js + cabeçalho (FPS, TOTAL, WORDS, SPK) a partir de work/words.json e dos speakers do episódio.
Uso (na pasta do projeto): python3 work/build_story.py"""
import json
W = json.load(open('work/words.json')); E = json.load(open('../../episodes/idioma-muda-toda-frase/words.json'))['words']
T = json.load(open('timing.json'))['total']
assert len(W) == len(E)
spk, prev = {}, None
for w, e in zip(W, E):
    s = e['speaker']
    if s != prev: spk.setdefault(s, []).append([w['s'], w['e']])
    else: spk[s][-1][1] = w['e']
    prev = s
spk = {k: [[round(a - 0.05, 2), round(b + 0.05, 2)] for a, b in v] for k, v in spk.items()}
words = json.dumps([{'w': w['w'], 's': w['s'], 'e': w['e']} for w in W], ensure_ascii=False)
hdr = f"export const FPS = 30; export const TOTAL = {T};\nexport const WORDS = {words};\n// falas por personagem (s, para a boca: talk)\nexport const SPK = {json.dumps(spk)};"
open('web/story.js', 'w').write(open('work/story.body.js').read().replace('/*HEADER*/', hdr)); print('story.js ok', T)
