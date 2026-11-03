#!/usr/bin/env python3
"""Gera os animais quadrúpedes da bible (corpo em anéis `loft`, pernas de 3 segmentos, ciclos de marcha).

Uso: python scripts/gen_animals.py
Identidade (id, nome, descrição, paleta) de animais já existentes é preservada; só o rig muda.
Animal novo = uma entrada em SPECIES (proporções e cores) e outra em NEW (nome, descrição, paleta).

Convenções: +z frente, +y cima, +x esquerda do animal. Rotação X negativa leva um membro pendurado
para a frente. A altura do `body` é calculada por cinemática direta para a sola tocar y = 0.
"""
import json, math, pathlib

BIBLE = pathlib.Path(__file__).resolve().parent.parent / "bible" / "characters"
SOLE = 0.035  # distância da articulação da pata até a sola

# ---------------------------------------------------------------- espécies
BASE = dict(
    sc=1.0, bodyL=1.0, legU=0.19, legS=0.18, hindU=0.19, hindS=0.18, neckL=0.17, haunch=1.0,
    snout=1.0, snoutW=1.0, earH=0.14, earW=0.045, earTilt=10, tail1=0.2, tail2=0.26, tailR=1.0, tailRest=14,
    cheeks=True, tailTip=True, hindBend=(-22, 40, -18), frontBend=(-4, 8, -4), neckRest=-38,
)
SPECIES = {
    "raposa-guia": dict(BASE),
    "lobo-cinzento": dict(BASE, sc=1.4, legU=0.21, legS=0.2, hindU=0.21, hindS=0.2, earH=0.1, earW=0.04, snout=1.25, snoutW=1.15,
                          tail2=0.2, tailR=0.85, tailRest=-38, neckRest=-30),
    "lebre": dict(BASE, sc=0.62, legU=0.12, legS=0.12, hindU=0.2, hindS=0.19, neckL=0.1, haunch=1.45, snout=0.55, snoutW=0.85, earH=0.34, earW=0.042,
                  earTilt=14, tail1=0.05, tail2=0.0, tailR=0.55, tailRest=30, cheeks=False, tailTip=False, hindBend=(-38, 66, -28), frontBend=(-8, 14, -6),
                  neckRest=-26),
}
NEW = {
    "lobo-cinzento": {"name": "Lobo-cinzento", "kind": "quadruped",
                      "description": "Lobo-cinzento de poucos polígonos: pelagem cinza, barriga e bochechas claras, patas escuras, orelhas curtas, cauda longa caída com ponta escura. Cores e proporções NÃO mudam entre episódios.",
                      "palette": {"fur": "#8c9096", "belly": "#dcd8d0", "leg": "#4a4d52", "white": "#e6e3dc", "tip": "#2a2c30", "nose": "#16181a", "eye": "#d9a431"}},
    "lebre": {"name": "Lebre", "kind": "quadruped",
              "description": "Lebre de poucos polígonos: pelagem castanha, barriga clara, orelhas muito longas com ponta escura, patas traseiras grandes, rabo curto branco. Cores e proporções NÃO mudam entre episódios.",
              "palette": {"fur": "#b08a5e", "belly": "#efe3cf", "leg": "#8a6a46", "white": "#fbf7ef", "tip": "#3a2c20", "nose": "#2b2018", "eye": "#161212"}},
}
FOX_TIP = "#1d1613"


# ---------------------------------------------------------------- geometria
def tube(joint, rings, color, sides=6, sq=0.85, pos=(0, 0, 0), axis="z+", **extra):
    """Loft deitado. rings: (distância ao longo do eixo, meia-largura, meia-altura, deslocamento vertical)."""
    if axis == "z+":
        rot, R = [90, 0, 0], [[z, w, h, 0, -dy] for z, w, h, dy in rings]
    else:  # "z-": cresce para trás (cauda)
        rot, R = [-90, 0, 0], [[z, w, h, 0, dy] for z, w, h, dy in rings]
    return {"joint": joint, "geo": "loft", "sides": sides, "sq": sq, "rings": R, "pos": list(pos), "rot": rot, "color": color, **extra}


def column(joint, rings, color, sides=6, sq=0.9, pos=(0, 0, 0), rot=None, **extra):
    """Loft em pé (y cresce). rings: (y, rx, rz, ox, oz)."""
    p = {"joint": joint, "geo": "loft", "sides": sides, "sq": sq, "rings": [list(r) for r in rings], "pos": list(pos), "color": color, **extra}
    if rot: p["rot"] = rot
    return p


def box(joint, size, pos, color, **extra):
    return {"joint": joint, "geo": "box", "size": size, "pos": pos, "color": color, **extra}


def build(S):
    """Retorna (joints, parts, rest, H) em escala 1; a escala `sc` é aplicada depois."""
    L = S["bodyL"]
    J = {"root": (None, [0, 0, 0]), "body": ("root", [0, 0, 0]), "chest": ("body", [0, 0.03, 0.28 * L]),
         "neck": ("chest", [0, 0.07, 0.15]), "head": ("neck", [0, 0, S["neckL"]]),
         "earL": ("head", [0.05, 0.05, -0.035]), "earR": ("head", [-0.05, 0.05, -0.035]),
         "tail1": ("body", [0, 0.05, -0.27 * L])}
    if S["tail2"] > 0: J["tail2"] = ("tail1", [0, 0, -S["tail1"]])
    for sd, sx in (("L", 1), ("R", -1)):
        J["legF" + sd] = ("chest", [sx * 0.085, -0.06, 0.0]); J["shinF" + sd] = ("legF" + sd, [0, -S["legU"], 0]); J["pawF" + sd] = ("shinF" + sd, [0, -S["legS"], 0])
        J["legB" + sd] = ("body", [sx * 0.085 * S["haunch"] ** 0.5, -0.02, -0.12 * L]); J["shinB" + sd] = ("legB" + sd, [0, -S["hindU"], 0]); J["pawB" + sd] = ("shinB" + sd, [0, -S["hindS"], 0])

    P, hs = [], S["haunch"]
    # tronco (traseira + peito) e faixa clara da barriga
    P.append(tube("body", [(-0.30 * L, .045, .055, .0), (-0.24 * L, .09, .1, .0), (-0.1 * L, .104 * hs ** .5, .112, .0), (0.06 * L, .098, .112, .0), (0.17 * L, .09, .105, .0)], "$fur"))
    P.append(tube("body", [(-0.2 * L, .07, .05, -.06), (0.0, .075, .055, -.06), (0.14 * L, .07, .052, -.058)], "$belly"))
    P.append(tube("chest", [(-.17, .088, .1, 0), (-.06, .1, .122, .005), (.06, .095, .125, 0), (.15, .066, .09, .005)], "$fur"))
    P.append(tube("chest", [(.0, .05, .05, -.08), (.1, .056, .055, -.08), (.16, .03, .034, -.056)], "$white"))
    P.append(tube("neck", [(-.04, .058, .065, 0), (.08, .05, .055, 0), (S["neckL"] + .03, .045, .05, 0)], "$fur"))
    # cabeça: crânio + focinho em um loft só; mandíbula clara por baixo
    m, w = S["snout"], S["snoutW"]
    z = lambda v: .04 + (v - .04) * m if v > .04 else v
    P.append(tube("head", [(-.07, .04, .045, .005), (-.02, .07, .066, 0), (.04, .062, .058, -.002), (z(.09), .04 * w, .042, -.008), (z(.15), .028 * w, .03, -.012), (z(.205), .018 * w, .02, -.014)], "$fur", sq=.9))
    P.append(tube("head", [(.02, .045, .03, -.036), (z(.1), .034 * w, .025, -.034), (z(.172), .022 * w, .016, -.03)], "$belly", sq=.9))
    P.append(box("head", [.026 * w, .02, .024], [0, -.014, z(.212)], "$nose"))
    for sx in (-1, 1):
        P.append(box("head", [.014, .026, .032], [sx * .05, .02, .068], "$eye", blink=True))
        P.append(box("head", [.012, .008, .028], [sx * .052, .042, .07], "$leg", rot=[0, 0, -sx * 18]))  # sobrancelha escura: dá olhar
    # orelhas (ponta escura + interior claro)
    eh, ew = S["earH"], S["earW"]
    for sd, sx in (("L", 1), ("R", -1)):
        rot = [-8, 0, -sx * S["earTilt"]]
        P.append(column("ear" + sd, [(0, ew, ew * .45, 0, 0), (eh, ew * .1, ew * .1, 0, 0)], "$fur", sides=4, sq=1, rot=rot))
        P.append(column("ear" + sd, [(eh * .55, ew * .5, ew * .27, 0, 0), (eh, ew * .1, ew * .1, 0, 0)], "$tip", sides=4, sq=1, rot=rot, pos=[0, .001, .001]))
        P.append(column("ear" + sd, [(eh * .06, ew * .62, ew * .2, 0, ew * .5), (eh * .85, ew * .09, ew * .06, 0, ew * .3)], "$belly", sides=4, sq=1, rot=rot))
        if S["cheeks"]:
            P.append(column("head", [(0, .03, .016, 0, 0), (.05, .004, .004, 0, 0)], "$white", sides=4, sq=1, pos=[sx * .055, -.02, .01], rot=[-25, 0, -sx * 100]))
    # cauda
    tr = S["tailR"]
    P.append(tube("tail1", [(-.03, .035 * tr, .035 * tr, 0), (.08, .06 * tr, .06 * tr, 0), (S["tail1"] + .01, .075 * tr, .075 * tr, 0)], "$fur", axis="z-"))
    if S["tail2"] > 0:
        t2 = S["tail2"]
        P.append(tube("tail2", [(0, .075 * tr, .075 * tr, 0), (t2 * .27, .082 * tr, .082 * tr, 0), (t2 * .5, .07 * tr, .07 * tr, 0)], "$fur", axis="z-"))
        P.append(tube("tail2", [(t2 * .46, .069 * tr, .069 * tr, 0), (t2 * .6, .062 * tr, .062 * tr, 0), (t2 * .8, .04 * tr, .04 * tr, 0), (t2, .008, .008, 0)], "$white" if S["tailTip"] else "$fur", axis="z-"))
    elif not S["tailTip"]:
        P.append({"joint": "tail1", "geo": "ico", "size": [.06 * tr + .02, 0], "pos": [0, 0, -S["tail1"]], "color": "$white"})  # rabo-pompom
    # pernas: coxa (pelo) > canela (escura) > pata
    for sd, sx in (("L", 1), ("R", -1)):
        U, Sv, hU, hS = S["legU"], S["legS"], S["hindU"], S["hindS"]
        P.append(column("legF" + sd, [(-U, .026, .026, 0, 0), (-U * .55, .036, .042, 0, 0), (0, .048, .058, 0, 0)], "$fur"))
        P.append(column("shinF" + sd, [(-Sv, .018, .018, 0, 0), (-Sv * .4, .024, .024, 0, 0), (0, .034, .034, 0, 0)], "$leg"))
        P.append(column("legB" + sd, [(-hU, .026, .026, 0, 0), (-hU * .5, .05 * hs ** .5, .06, 0, 0), (.012, .064 * hs ** .5, .08 * hs ** .35, 0, 0)], "$fur"))
        P.append(column("shinB" + sd, [(-hS, .018, .018, 0, 0), (-hS * .45, .023, .023, 0, 0), (0, .032, .034, 0, 0)], "$leg"))
        for pj in ("pawF" + sd, "pawB" + sd):
            P.append(tube(pj, [(-.03, .016, .015, -.02), (.0, .021, .018, -.017), (.05, .019, .015, -.02), (.09, .013, .011, -.024)], "$leg" if S["cheeks"] else "$fur", sq=.85))

    # posição de descanso (graus): [x, y, z] por articulação
    fb, hb = S["frontBend"], S["hindBend"]
    rest = {"neck": [S["neckRest"], 0, 0], "head": [-S["neckRest"], 0, 0], "tail1": [S["tailRest"], 0, 0], "tail2": [10, 0, 0] if S["tail2"] else [0, 0, 0]}
    for sd in "LR":
        for pre, b in (("F", fb), ("B", hb)):
            rest["leg" + pre + sd], rest["shin" + pre + sd], rest["paw" + pre + sd] = [b[0], 0, 0], [b[1], 0, 0], [b[2], 0, 0]
    # cinemática direta (plano y-z) para a sola encostar em y = 0
    def foot_y(attach, u, s, b):
        a1 = math.radians(b[0]); a2 = a1 + math.radians(b[1]); a3 = a2 + math.radians(b[2])
        return attach - u * math.cos(a1) - s * math.cos(a2) - SOLE * math.cos(a3)
    low = min(foot_y(0.03 - 0.06, S["legU"], S["legS"], fb), foot_y(-0.02, S["hindU"], S["hindS"], hb))
    return J, P, rest, -low


# ---------------------------------------------------------------- poses e ciclos
def make_poses(rest, S):
    def pose(**d):
        out = {k: list(v) for k, v in rest.items()}
        for k, v in d.items():
            k = k.replace("__", "@")
            if k.startswith("@") or k not in out: out[k] = list(v)
            else: out[k] = [out[k][i] + v[i] for i in range(3)]
        return out

    def legs(d, which="FB"):
        return {f"{j}{p}{s}": d.get(j, [0, 0, 0]) for p in which for s in "LR" for j in ("leg", "shin", "paw")}

    P = {}
    P["idle"] = pose()
    P["idle2"] = pose(**{"@body": [0, .01, 0], "tail1": [0, 9, 0], "head": [3, 4, 0], "neck": [-3, 0, 0], "chest": [-1.5, 0, 0]})
    P["alert"] = pose(head=[-10, 0, 0], neck=[-6, 0, 0], legFL=[-6, 0, 0])
    P["look_up"] = pose(head=[-18, 0, 0], neck=[-14, 0, 0], body=[-6, 0, 0])
    P["sniff"] = pose(head=[22, 0, 0], neck=[22, 0, 0], body=[6, 0, 0], legFL=[10, 0, 0], legFR=[10, 0, 0])
    P["crouch"] = pose(body=[10, 0, 0], head=[-8, 0, 0], tail1=[-10, 0, 0], **{"@body": [0, -.16, 0]},
                       **legs({"leg": [-34, 0, 0], "shin": [62, 0, 0], "paw": [-28, 0, 0]}, "F"),
                       **{k: v for k, v in legs({"leg": [30, 0, 0], "shin": [40, 0, 0], "paw": [-30, 0, 0]}, "B").items()})
    P["pounce_up"] = pose(body=[-30, 0, 0], head=[10, 0, 0], tail1=[-25, 0, 0], **{"@root": [0, .7, 0]},
                          **legs({"leg": [-56, 0, 0], "shin": [30, 0, 0]}, "F"), **legs({"leg": [40, 0, 0], "shin": [-10, 0, 0], "paw": [10, 0, 0]}, "B"))
    P["pounce_dive"] = pose(body=[55, 0, 0], head=[20, 0, 0], tail1=[-30, 0, 0], **{"@root": [0, .35, 0]},
                            **legs({"leg": [-20, 0, 0]}, "F"), **legs({"leg": [30, 0, 0]}, "B"))
    P["sit"] = pose(body=[-34, 0, 0], head=[18, 0, 0], tail1=[-30, 0, 0], **{"@body": [0, -.14, 0]},
                    **legs({"leg": [30, 0, 0], "shin": [-4, 0, 0], "paw": [4, 0, 0]}, "F"), **legs({"leg": [-72, 0, 0], "shin": [96, 0, 0], "paw": [-30, 0, 0]}, "B"))

    def leg_cycle(u, A, lift, front, duty):
        if u < duty: th, lf = -A + 2 * A * (u / duty), 0.0
        else:
            t = (u - duty) / (1 - duty); th, lf = A - 2 * A * t, math.sin(math.pi * t)
        k = 1.0 if front else 1.15
        return [th, 0, 0], [lift * lf * k, 0, 0], [-lift * lf * .6 + (6 if (u < duty and u > duty * .8) else 0), 0, 0]

    def cycle(name, phases, A, lift, duty, bob, pitch, flex, sway, n=8):
        for i in range(n):
            d = {}
            for j, (p, front) in zip(("FL", "FR", "BL", "BR"), ((phases[0], 1), (phases[1], 1), (phases[2], 0), (phases[3], 0))):
                th, sh, pw = leg_cycle((i / n + p) % 1, A, lift, front, duty)
                d["leg" + ("F" if front else "B") + j[1]], d["shin" + ("F" if front else "B") + j[1]], d["paw" + ("F" if front else "B") + j[1]] = th, sh, pw
            ph = i / n * math.tau
            d["body"] = [pitch * math.sin(ph * 2 if name != "run" else ph), sway * .4 * math.sin(ph), 0]
            d["chest"] = [-flex * math.sin(ph * 2 if name != "run" else ph + .6), -sway * math.sin(ph), 0]
            d["head"] = [-pitch * .6 * math.sin(ph * 2), sway * math.sin(ph) * .8, 0]
            d["tail1"] = [0, 12 * math.sin(ph + 1), 0]
            d["@body"] = [0, bob * (1 - math.cos(ph * 2 if name != "run" else ph)) / 2 - bob / 2, 0]
            P[f"{name}_{i}"] = pose(**d)

    cycle("walk", (0, .5, .75, .25), 24, 34, .68, .008, 1.2, 1.5, 3)
    cycle("trot", (0, .5, .5, 0), 30, 44, .56, .02, 1.5, 2, 2.5)
    cycle("run", (0, .08, .5, .58), 42, 62, .5, .05, 9, 10, 2)
    P["trot_a"], P["trot_b"] = P["trot_0"], P["trot_4"]  # nomes antigos
    return P


def make_clips():
    seq = lambda name, step: [{"f": i * step, "pose": f"{name}_{i}"} for i in range(8)]
    return {
        "idle": {"loop": 90, "keys": [{"f": 0, "pose": "idle"}, {"f": 45, "pose": "idle2"}]},
        "walk": {"loop": 40, "keys": seq("walk", 5)},
        "trot": {"loop": 24, "keys": seq("trot", 3)},
        "run": {"loop": 16, "keys": seq("run", 2)},
    }


# ---------------------------------------------------------------- saída
def scale_all(J, P, poses, sc):
    f = lambda v: [round(x * sc, 4) for x in v]
    J = {k: {"parent": p, "pos": f(pos)} for k, (p, pos) in J.items()}
    for part in P:
        if "pos" in part: part["pos"] = f(part["pos"])
        if "size" in part: part["size"] = [round(x * sc, 4) if isinstance(x, (int, float)) else x for x in part["size"]]
        if "rings" in part: part["rings"] = [[round(x * sc, 4) for x in r] for r in part["rings"]]
    for pose in poses.values():
        for k, v in list(pose.items()):
            if k.startswith("@"): pose[k] = f(v)
            else: pose[k] = [round(x, 2) for x in v]
    return J, P, poses


def main():
    for cid, S in SPECIES.items():
        J, P, rest, H = build(S)
        J["body"] = ("root", [0, round(H, 4), 0])
        poses, clips = make_poses(rest, S), make_clips()
        J, P, poses = scale_all(J, P, poses, S["sc"])
        f = BIBLE / f"{cid}.json"
        d = json.loads(f.read_text()) if f.exists() else {"id": cid, **NEW[cid]}
        pal = d.get("palette", {})
        pal.setdefault("tip", FOX_TIP)
        d.update(palette=pal, joints=J, parts=P, poses=poses, clips=clips)
        f.write_text(json.dumps(d, ensure_ascii=False, indent=1))
        print(f"{cid}: {len(P)} peças, altura do corpo {H * S['sc']:.2f}")


main()
