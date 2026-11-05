#!/usr/bin/env python3
"""Corpo humano a partir de uma MALHA real (glTF), no esqueleto de 14 juntas do app.

Duas etapas:
  python scripts/meshbody.py bake <pasta-com-scene.gltf> <id>   -> bible/models/<id>.base.json (malha normalizada, 1 unidade = 1 m)
  (gen_models.py chama build(base, opções) para montar partes `mesh` já divididas por junta e pintadas por região)

A malha de referência vem em A-pose; cada segmento (braço, antebraço, coxa, canela) é "endireitado" em torno da sua junta
para que as poses do rig (rotações relativas ao membro pendurado) funcionem sem mudar.
Só as formas são aproveitadas; respeite a licença do modelo (ex.: CC-BY pede crédito do autor).
"""
import json, math, pathlib, struct, sys
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
MODELS = HERE.parent / "bible" / "models"
HEIGHT = 1.85

# Esqueleto de referência medido no modelo "Proportional Low Poly Man", em fração da altura (x lado esq., y altura).
# (Outro modelo humano: edite esta tabela, ou passe `skel` em bake.)
SKEL = {
    "hip": (0.068, 0.50), "knee": (0.135, 0.28), "ankle": (0.15, 0.065), "toe_y": 0.012, "toe_z": 0.10,
    "shoulder": (0.105, 0.815), "elbow": (0.175, 0.66), "wrist": (0.248, 0.52), "tip": (0.268, 0.455),
    "waist": 0.52, "neck": 0.84,
}


def load_gltf(folder):
    folder = pathlib.Path(folder)
    g = json.loads((folder / "scene.gltf").read_text())
    b = (folder / "scene.bin").read_bytes()
    acc = g["accessors"]; bvs = g["bufferViews"]
    prim = g["meshes"][0]["primitives"][0]
    def read(i, fmt, n):
        a = acc[i]; bv = bvs[a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        return struct.unpack_from(f"<{a['count'] * n}{fmt}", b, off)
    pos = np.array(read(prim["attributes"]["POSITION"], "f", 3)).reshape(-1, 3)
    ct = acc[prim["indices"]]["componentType"]
    idx = np.array(read(prim["indices"], "I" if ct == 5125 else "H", 1)).reshape(-1, 3)
    # transformação dos nós (coluna-maior); só a rotação/escala acumulada importa
    nodes = g["nodes"]; W = np.eye(4)
    def M(a): return np.array(a).reshape(4, 4).T
    for n in nodes:
        if "matrix" in n: W = W @ M(n["matrix"])
    return pos, idx, W


def bake(folder, mid):
    pos, idx, W = load_gltf(folder)
    p = (np.c_[pos, np.ones(len(pos))] @ W.T)[:, :3]
    # normaliza: pés em y=0, centrado em x/z, altura = HEIGHT; +z = frente (testa o nariz: lado com mais massa na cabeça)
    p[:, 1] -= p[:, 1].min()
    s = HEIGHT / p[:, 1].max(); p *= s
    p[:, 0] -= (p[:, 0].max() + p[:, 0].min()) / 2
    head = p[p[:, 1] > HEIGHT * 0.9]
    zc = (p[:, 2].max() + p[:, 2].min()) / 2
    # frente = lado onde a ponta dos pés avança (pés pequenos, longe do centro de massa do corpo)
    feet = p[p[:, 1] < HEIGHT * 0.03]
    if feet[:, 2].mean() < np.median(p[:, 2]): p[:, 2] *= -1; idx = idx[:, ::-1]
    p[:, 2] -= np.median(p[p[:, 1] < HEIGHT * .6][:, 2])
    MODELS.mkdir(parents=True, exist_ok=True)
    out = {"id": mid, "height": HEIGHT, "v": np.round(p, 4).tolist(), "t": idx.tolist(), "skel": SKEL}
    (MODELS / f"{mid}.base.json").write_text(json.dumps(out))
    print(f"{mid}: {len(p)} vértices, {len(idx)} triângulos, altura {p[:,1].max():.2f}")


def _seg_dist(P, a, b):
    a = np.array(a, float); b = np.array(b, float); ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)


def _rot_z(P, ang):
    c, s = math.cos(ang), math.sin(ang)
    return np.c_[P[:, 0] * c - P[:, 1] * s, P[:, 0] * s + P[:, 1] * c, P[:, 2]]


def build(base, o):
    """Devolve (joints, parts) para o personagem. o: top, pants, shoe, hair, belt, short, boots, coat, bare, baredlegs, barefoot, topcol."""
    H = base["height"]; V = np.array(base["v"]); T = np.array(base["t"]); K = base["skel"]
    f = lambda x, y, z=0: np.array([x * H, y * H, z * H])
    side = lambda s, key: f(s * K[key][0], K[key][1])
    cen = V[T].mean(axis=1)                                  # centróide de cada triângulo
    sx = np.sign(cen[:, 0] + 1e-9)
    # --- atribuição de triângulo -> osso (menor distância à cápsula, descontado o raio)
    names = ["hips", "torso", "head"] + [n + s for n in ("arm", "fore", "hand", "leg", "shin", "foot") for s in "LR"]
    score = np.full((len(T), len(names)), 9.0)
    def put(name, d, r, mask=None):
        i = names.index(name); v = d - r * H
        if mask is not None: v = np.where(mask, v, 9.0)
        score[:, i] = np.minimum(score[:, i], v)
    put("hips", _seg_dist(cen, f(0, .47), f(0, .53)), .125)
    put("torso", _seg_dist(cen, f(0, K["waist"]), f(0, .81)), .105)
    put("head", _seg_dist(cen, f(0, K["neck"] + .01), f(0, .97)), .085)
    for s, S in ((-1, "L"), (1, "R")):
        m = (sx == s)
        put("arm" + S, _seg_dist(cen, side(s, "shoulder"), side(s, "elbow")), .045, m)
        put("fore" + S, _seg_dist(cen, side(s, "elbow"), side(s, "wrist")), .036, m)
        put("hand" + S, _seg_dist(cen, side(s, "wrist"), side(s, "tip")), .032, m)
        hp = side(s, "hip"); kn = side(s, "knee"); an = side(s, "ankle")
        put("leg" + S, _seg_dist(cen, hp, kn), .06, m)
        put("shin" + S, _seg_dist(cen, kn, an), .042, m)
        toe = np.array([an[0], K["toe_y"] * H, K["toe_z"] * H])
        put("foot" + S, _seg_dist(cen, an, toe), .05, m & (cen[:, 1] < K["ankle"][1] * H + .05))
    # a pélvis só vale acima da virilha; abaixo disso é perna
    own = score.argmin(axis=1)
    # --- esqueleto endireitado: posição mundial original de cada junta (para as partes) e relativa (para o rig)
    W = {"root": f(0, 0), "hips": f(0, K["hip"][1]), "torso": f(0, K["waist"]), "head": f(0, K["neck"])}
    for s, S in ((-1, "L"), (1, "R")):
        W["arm" + S] = side(s, "shoulder"); W["fore" + S] = side(s, "elbow"); W["hand" + S] = side(s, "wrist")
        W["leg" + S] = side(s, "hip"); W["shin" + S] = side(s, "knee"); W["foot" + S] = side(s, "ankle")
    end = {}
    for s, S in ((-1, "L"), (1, "R")):
        end["arm" + S] = W["fore" + S]; end["fore" + S] = W["hand" + S]; end["hand" + S] = side(s, "tip")
        end["leg" + S] = W["shin" + S]; end["shin" + S] = W["foot" + S]
    ang, ln = {}, {}
    for n, e in end.items():
        d = e - W[n]; ang[n] = math.atan2(d[0], -d[1]); ln[n] = float(np.hypot(d[0], d[1]))
    joints = {"root": {"parent": None, "pos": [0, 0, 0]}}
    parent = {"hips": "root", "torso": "hips", "head": "torso"}
    for S in "LR":
        parent.update({"arm" + S: "torso", "fore" + S: "arm" + S, "hand" + S: "fore" + S, "leg" + S: "hips", "shin" + S: "leg" + S, "foot" + S: "shin" + S})
    # o pé encosta no chão depois de endireitar a perna
    L = ln["legL"] + ln["shinL"]
    dy = K["ankle"][1] * H - (K["hip"][1] * H - L)           # quanto subir o corpo
    for n, par in parent.items():
        rel = W[n] - W[par]
        if n.startswith(("shin", "fore", "hand")) and not n.startswith("foot"):
            rel = np.array([0, -ln[par], 0])
        if n.startswith("foot"):
            rel = np.array([0, -ln[par], 0])
        if n == "hips": rel = rel + np.array([0, dy, 0])
        joints[n] = {"parent": par, "pos": [round(float(x), 4) for x in rel]}
    # --- partes por junta: vértices no sistema local da junta, membro endireitado
    # cores por triângulo
    top = o["top"]; pants = o["pants"]; shoe = o["shoe"]; skin = "$skin"
    hair = o.get("hair"); belt = o.get("belt"); short = o.get("short", False); bare = o.get("bare", False)
    cols = []
    def ci(c):
        if c not in cols: cols.append(c)
        return cols.index(c)
    cy = cen[:, 1] / H
    head_mask = own == names.index("head")
    zc = V[T][head_mask].mean(axis=1)[:, 2].mean() if head_mask.any() else 0
    parts = []
    for i, n in enumerate(names):
        tri = np.where(own == i)[0]
        if not len(tri): continue
        verts = V[T[tri]].reshape(-1, 3)
        local = verts - W[n]
        if n in ang: local = _rot_z(local, -ang[n])
        c = []
        for t in tri:
            y = cy[t]; z = cen[t, 2]
            if n == "head":
                col = skin
                if hair and (y > .955 or (y > .90 and z < zc - .02 * H)): col = hair
            elif n == "torso":
                col = skin if bare else top
                if y > .83 and not bare: col = skin if y > .835 else top
            elif n == "hips":
                col = pants
                if belt and .505 < y < .545: col = belt
                if bare: col = pants
            elif n.startswith("arm"):
                col = top if (not bare and (not short and True or y > .70)) else skin
                if short and not bare: col = top if y > .72 else skin
            elif n.startswith("fore"):
                col = skin if (bare or short) else top
            elif n.startswith("hand"): col = skin
            elif n.startswith("leg"): col = skin if o.get("baredlegs") else pants
            elif n.startswith("shin"):
                col = skin if o.get("baredlegs") else (shoe if (o.get("boots") and y < .27) else pants)
            else: col = skin if o.get("barefoot") else shoe
            c.append(ci(col))
        # reindexa
        uniq, inv = np.unique(np.round(verts, 4), axis=0, return_inverse=True)
        tris = inv.reshape(-1, 3)
        # recompõe vértices locais únicos
        lv = np.zeros((len(uniq), 3)); lv[inv] = np.round(local, 4)
        parts.append({"joint": n, "geo": "mesh", "color": "#ffffff",
                      "mesh": {"v": [round(float(x), 4) for x in lv.ravel()], "t": tris.ravel().tolist(), "cols": cols, "ci": c}})
    for p in parts: p["mesh"]["cols"] = cols
    # --- medidas da cabeça para o rosto (olhos, sobrancelhas, boca, orelhas) no sistema da junta da cabeça
    hv = V[T[head_mask]].reshape(-1, 3) - W["head"]
    top_y = float(hv[:, 1].max()); chin = float(hv[:, 1].min()); half = float(np.abs(hv[:, 0]).max())
    def front(yy):
        m = (np.abs(hv[:, 1] - yy) < .012) & (np.abs(hv[:, 0]) < .02)
        return float(hv[m][:, 2].max()) if m.any() else float(hv[:, 2].max())
    face = {"top": top_y, "chin": chin, "half": half, "zf": front}
    return joints, parts, face


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "bake": bake(sys.argv[2], sys.argv[3])
    else: print(__doc__)
