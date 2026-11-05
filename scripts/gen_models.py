#!/usr/bin/env python3
"""Gera os modelos detalhados da bible: humanos em esqueleto de 14 juntas e a nau.

Uso: python scripts/gen_models.py
Identidade (id, nome, descrição, paleta) dos personagens existentes é preservada; só o rig muda.
Para um humano novo, acrescente uma entrada em HUMANS.
"""
import json, math, pathlib

BIBLE = pathlib.Path(__file__).resolve().parent.parent / "bible" / "characters"

JOINTS = {
    "root": (None, [0, 0, 0]), "hips": ("root", [0, 0.95, 0]), "torso": ("hips", [0, 0.06, 0]), "head": ("torso", [0, 0.56, 0]),
    "armL": ("torso", [-0.235, 0.47, 0]), "foreL": ("armL", [0, -0.29, 0]), "handL": ("foreL", [0, -0.27, 0]),
    "armR": ("torso", [0.235, 0.47, 0]), "foreR": ("armR", [0, -0.29, 0]), "handR": ("foreR", [0, -0.27, 0]),
    "legL": ("hips", [-0.1, -0.03, 0]), "shinL": ("legL", [0, -0.44, 0]), "footL": ("shinL", [0, -0.43, 0]),
    "legR": ("hips", [0.1, -0.03, 0]), "shinR": ("legR", [0, -0.44, 0]), "footR": ("shinR", [0, -0.43, 0]),
}


def body(o):
    """Malha do corpo. o: dict com cores e opções de roupa."""
    P = []
    def add(joint, **k): P.append({"joint": joint, **k})
    top, pants, shoe, skin = o["top"], o["pants"], o["shoe"], "$skin"
    bare = o.get("bare")
    add("hips", geo="loft", sides=6, sq=.8, tex="cloth", color=pants, rings=[[-.12, .16, .115], [0, .175, .125], [.1, .16, .115]])
    add("torso", geo="loft", sides=8, sq=.8, tex="skin" if bare else "cloth", color="$skin" if bare else top,
        rings=[[-.02, .155, .11], [.16, .165, .115, 0, .004], [.34, .205, .135, 0, .012], [.47, .215, .125], [.52, .13, .09]])
    if o.get("coat"):
        add("hips", geo="loft", sides=8, sq=.8, tex="cloth", color=top, rings=[[-.44, .25, .19], [-.2, .215, .165], [.1, .17, .125]])
        add("torso", geo="box", size=[.34, .055, .24], pos=[0, .03, 0], color=o["trim"])
    if o.get("belt"):
        add("torso", geo="box", size=[.33, .05, .24], pos=[0, 0.0, 0], color=o["belt"])
    if o.get("sash"):
        add("hips", geo="loft", sides=8, sq=.8, tex="cloth", color=o["sash"], rings=[[-.3, .25, .2], [-.1, .225, .175], [.08, .178, .132]])
    if o.get("skirt"):
        add("hips", geo="loft", sides=8, sq=.85, tex="cloth", color=o.get("skirtc") or top, rings=[[-.87, .22, .155], [-.6, .26, .185], [-.3, .29, .26], [-.02, .26, .22]])
    if o.get("apron"):
        add("hips", geo="box", size=[.3, .52, .025], pos=[0, -.53, .185], color=o.get("apronc") or "#e8e0cc", tex="cloth")
        add("torso", geo="box", size=[.26, .26, .02], pos=[0, .16, .145], color=o.get("apronc") or "#e8e0cc", tex="cloth")
    if o.get("collar"):
        add("torso", geo="loft", sides=6, color=o["collar"], rings=[[.5, .12, .09], [.57, .1, .085]])
    add("torso", geo="loft", sides=6, tex="skin", color="$skin", rings=[[.5, .055, .055], [.6, .05, .05]])
    # cabeça: mandíbula, maçãs, crânio
    add("head", geo="loft", sides=7, tex="skin", color=skin, sq=.9,
        rings=[[.0, .065, .07, 0, .02], [.05, .095, .105, 0, .02], [.13, .115, .125, 0, .015], [.2, .115, .13], [.25, .085, .1, 0, -.005], [.275, .03, .04, 0, -.01]])
    add("head", geo="loft", sides=4, color=skin, rings=[[.09, .02, .03, 0, .135], [.145, .012, .012, 0, .13]])  # nariz
    for sx in (-1, 1):
        add("head", geo="box", size=[.042, .03, .014], pos=[sx * .05, .155, .118], color="#f3ece0")
        add("head", geo="box", size=[.022, .03, .016], pos=[sx * .05, .155, .123], color="$eye", blink=True)
        add("head", geo="box", size=[.06, .014, .016], pos=[sx * .052, .187, .118], color=o.get("brow", "#2a1c12"))
        add("head", geo="box", size=[.02, .05, .03], pos=[sx * .116, .135, .005], color=skin)  # orelha
    add("head", geo="box", size=[.06, .01, .012], pos=[0, .058, .112], color="#6b3a2c", talk=True)  # boca
    hair = o.get("hair")
    if hair:
        add("head", geo="loft", sides=7, sq=.9, color=hair, rings=[[.1, .12, .125, 0, -.03], [.2, .125, .135, 0, -.012], [.255, .092, .108, 0, -.008], [.295, .03, .04, 0, -.012]])
    if o.get("bun"):
        add("head", geo="ico", size=[.085, 0], pos=[0, .18, -.085], color=hair or "#2a1c12")
    if o.get("beard"):
        add("head", geo="loft", sides=6, color=o["beard"], rings=[[-.07, .03, .03, 0, .06], [.0, .085, .085, 0, .045], [.07, .105, .105, 0, .03]])
    hat = o.get("hat")
    if hat == "cap":
        add("head", geo="loft", sides=7, tex="cloth", color=o["hatc"], rings=[[.2, .127, .137], [.27, .118, .125, 0, -.01], [.33, .085, .09, -.02, -.03], [.37, .03, .03, -.04, -.05]])
    if hat == "wide":
        add("head", geo="loft", sides=8, color=o["hatc"], rings=[[.205, .25, .25], [.225, .24, .24], [.235, .13, .13], [.36, .115, .115], [.385, .08, .08]])
    if hat == "tall":
        add("head", geo="loft", sides=8, color=o["hatc"], rings=[[.205, .2, .2], [.225, .19, .19], [.235, .12, .12], [.42, .1, .1], [.44, .05, .05]])
        add("head", geo="box", size=[.03, .1, .02], pos=[.07, .3, .1], color="$trim")
    if hat == "wrap":
        add("head", geo="loft", sides=8, tex="cloth", color=o["hatc"], rings=[[.17, .128, .138], [.23, .135, .145], [.285, .1, .11], [.31, .04, .05]])
    if hat == "band":
        add("head", geo="box", size=[.25, .04, .27], pos=[0, .205, 0], color=o["hatc"])
    sleeve = "$skin" if bare or o.get("short") else top
    for s, sx in (("L", -1), ("R", 1)):
        add(f"arm{s}", geo="loft", sides=6, tex="skin" if bare else "cloth", color=sleeve, rings=[[-.3, .052, .052], [-.14, .066, .07], [-.02, .08, .08], [.04, .058, .06]])
        if o.get("short") and not bare:
            add(f"arm{s}", geo="loft", sides=6, tex="cloth", color=top, rings=[[-.14, .074, .078], [-.02, .086, .086], [.05, .065, .066]])
        add(f"fore{s}", geo="loft", sides=6, tex="skin" if bare or o.get("short") else "cloth", color=sleeve, rings=[[-.27, .038, .04], [-.14, .05, .052], [.02, .054, .054]])
        add(f"hand{s}", geo="loft", sides=5, sq=.8, color="$skin", rings=[[-.13, .03, .02, .0], [-.07, .05, .024], [.0, .036, .03]])
        add(f"hand{s}", geo="box", size=[.022, .06, .022], pos=[-sx * .045, -.05, .018], rot=[0, 0, sx * 22], color="$skin")
        add(f"leg{s}", geo="loft", sides=6, tex="cloth", color=pants, rings=[[-.45, .07, .075], [-.25, .092, .1, 0, .006], [-.05, .105, .115], [.04, .09, .1]])
        leg = "$skin" if o.get("baredlegs") else pants
        add(f"shin{s}", geo="loft", sides=6, tex="skin" if o.get("baredlegs") else "cloth", color=leg, rings=[[-.43, .05, .055], [-.26, .066, .082, 0, -.012], [-.04, .068, .075], [.03, .07, .074]])
        if o.get("boots"):
            add(f"shin{s}", geo="loft", sides=6, color=shoe, rings=[[-.43, .06, .065], [-.2, .078, .09, 0, -.008], [-.14, .085, .095, 0, -.006]])
        add(f"foot{s}", geo="loft", sides=6, sq=.85, color="$skin" if o.get("barefoot") else shoe, rings=[[-.08, .06, .135, 0, .055], [-.03, .062, .13, 0, .05], [.04, .056, .08, 0, .0], [.08, .05, .056]])
    if o.get("prop") == "spear":
        add("handR", geo="cyl", size=[.014, .018, 2.1, 5], pos=[0, -.08, .25], rot=[80, 0, 0], color="#6e4a2a")
        add("handR", geo="cone", size=[.04, .2, 4], pos=[0, .13, 1.28], rot=[80, 0, 0], color="#c9ccd0")
    if o.get("prop") == "shield":
        add("foreL", geo="box", size=[.04, .68, .32], pos=[-.1, -.16, .02], tex="planks", color="#7a5230")
    if o.get("prop") == "sword":
        add("handR", geo="box", size=[.02, .1, .02], pos=[0, -.08, .04], rot=[90, 0, 0], color="#2a2118")
        add("handR", geo="box", size=[.14, .02, .025], pos=[0, -.08, .1], color="#c9a24a")
        add("handR", geo="box", size=[.032, .012, .76], pos=[0, -.08, .48], color="#d4d8de")
    if o.get("armor"):
        add("torso", geo="loft", sides=8, sq=.8, color="#8f96a0", rings=[[.03, .178, .13], [.3, .215, .146, 0, .012], [.46, .226, .136]])
    if o.get("prop") == "iron":
        add("handR", geo="box", size=[.15, .028, .3], pos=[-.02, -.11, .06], rot=[6, 0, 0], color=IRON_BASE)
        add("handR", geo="loft", sides=5, sq=.8, rings=[[.02, .055, .1], [.06, .075, .115], [.1, .085, .11], [.13, .05, .06]], pos=[-.02, -.08, .06], color=IRON_TOP)
        add("handR", geo="box", size=[.016, .09, .03], pos=[-.02, .0, .02], rot=[14, 0, 0], color="#3a2a1c")
        add("handR", geo="box", size=[.1, .022, .032], pos=[-.02, .045, .005], rot=[6, 0, 0], color="#6e4a2a", tex="planks")
    return P


# fase da perna: (coxa, canela, pé). Índice 0 = contato do calcanhar.
WALK_LEG = [(-27, 5, 14), (-19, 24, -6), (-3, 9, -3), (13, 6, -9), (25, 20, -20), (18, 50, -10), (-14, 64, 9), (-31, 26, 12)]
RUN_LEG = [(-40, 18, 10), (-24, 40, -8), (0, 22, -4), (24, 14, -18), (42, 30, -28), (30, 88, -12), (-16, 104, 8), (-46, 54, 12)]
IRON_BASE, IRON_TOP = "#5c6168", "#787e86"


def cycle(leg, lift, armk, fore, lean, twist):
    poses = []
    for i in range(8):
        l, r = leg[i], leg[(i + 4) % 8]
        p = {"legL": [l[0], 0, 0], "shinL": [l[1], 0, 0], "footL": [l[2], 0, 0],
             "legR": [r[0], 0, 0], "shinR": [r[1], 0, 0], "footR": [r[2], 0, 0]}
        p["armL"] = [-r[0] * armk * -1 * -1, 0, -3]  # braço oposto à perna
        p["armR"] = [-l[0] * armk * -1 * -1, 0, 3]
        p["armL"][0] = r[0] * armk
        p["armR"][0] = l[0] * armk
        p["foreL"] = [fore + min(0, r[0] * armk) * .5, 0, 0]
        p["foreR"] = [fore + min(0, l[0] * armk) * .5, 0, 0]
        tw = math.cos(i / 8 * math.tau)
        bob = math.cos(i / 4 * math.tau)
        p["hips"] = [lean * .3, -tw * twist * .6, tw * 2.2]
        p["torso"] = [lean + bob * .8, tw * twist, -tw * 1.5]
        p["head"] = [-lean * .6, -tw * twist * .5, 0]
        p["@hips"] = [tw * .012, -bob * lift - lift, 0]
        poses.append(p)
    return poses


IDLE = {"hips": [0, 2, 2], "@hips": [.012, -.008, 0], "torso": [1, -2, -1.5], "head": [0, 3, 0], "armL": [3, 0, -5], "armR": [1, 0, 6], "foreL": [-10, 0, 0], "foreR": [-13, 0, 0],
        "legL": [-3, 0, -2], "shinL": [4, 0, 0], "footL": [0, 0, 2], "legR": [2, 0, 4], "shinR": [3, 0, 0], "footR": [-2, 0, -2]}
IDLE2 = {**IDLE, "hips": [0, -2, -2], "@hips": [-.012, -.012, 0], "torso": [2, 3, 1.5], "head": [1, -5, 0], "legL": [1, 0, -4], "shinL": [5, 0, 0], "legR": [-4, 0, 2], "shinR": [8, 0, 0]}


def humanpose():
    b = {"idle": IDLE, "idle2": IDLE2}
    for i, p in enumerate(cycle(WALK_LEG, .017, .75, -14, 3, 7)): b[f"walk_{i}"] = p
    for i, p in enumerate(cycle(RUN_LEG, .03, 1.0, -68, 13, 13)): b[f"run_{i}"] = p
    b["walk_a"], b["walk_b"] = b["walk_0"], b["walk_4"]
    S = lambda **k: {**IDLE, **k}
    b["point"] = S(armR=[-86, 8, 6], foreR=[-5, 0, 0], torso=[0, -14, 0], head=[0, 12, 0], armL=[6, 0, -8])
    b["point2"] = S(armR=[-92, 0, 6], foreR=[-14, 0, 0], torso=[-3, -20, 0], head=[-3, 16, 0], armL=[10, 0, -10])
    b["wave_a"] = S(armR=[-150, 0, 26], foreR=[-32, 0, 0], handR=[0, 0, 14], torso=[0, 4, -5], head=[-4, 0, 3])
    b["wave_b"] = S(armR=[-150, 0, 44], foreR=[-6, 0, 0], handR=[0, 0, -14], torso=[0, 4, -7], head=[-4, 0, 3])
    b["amazed"] = S(armL=[-30, 0, -20], armR=[-30, 0, 20], foreL=[-85, 0, 0], foreR=[-85, 0, 0], torso=[-7, 0, 0], head=[-9, 0, 0], **{"@hips": [0, .02, 0]})
    b["salute"] = S(armR=[-58, 0, 42], foreR=[-122, 0, 0], handR=[0, 0, 0], torso=[-3, 0, 0], head=[-3, 0, 0], armL=[3, 0, -3])
    b["look_up"] = S(head=[-36, 6, 0], torso=[-8, 0, 0], armL=[6, 0, -7], armR=[-32, 0, 16], foreR=[-122, 0, 0])
    b["crouch"] = S(legL=[-62, 0, -6], shinL=[92, 0, 0], footL=[-28, 0, 0], legR=[-20, 0, 6], shinR=[88, 0, 0], footR=[-66, 0, 0], torso=[28, 0, 0], head=[-22, 0, 0], armL=[-20, 0, -8], armR=[-28, 0, 8], foreL=[-44, 0, 0], foreR=[-44, 0, 0], **{"@hips": [0, -.32, 0]})
    b["kneel"] = S(legL=[-84, 0, -4], shinL=[86, 0, 0], footL=[0, 0, 0], legR=[8, 0, 4], shinR=[96, 0, 0], footR=[-48, 0, 0], torso=[16, 0, 0], head=[22, 0, 0], armL=[8, 0, -6], armR=[8, 0, 6], foreL=[-18, 0, 0], foreR=[-18, 0, 0], **{"@hips": [0, -.41, 0]})
    b["haul_a"] = S(armL=[-158, 0, 4], armR=[-164, 0, -4], foreL=[-12, 0, 0], foreR=[-12, 0, 0], torso=[-8, 6, 0], head=[-20, 0, 0], legL=[-18, 0, 0], shinL=[8, 0, 0], legR=[14, 0, 0], shinR=[8, 0, 0], **{"@hips": [0, -.01, 0]})
    b["haul_m"] = S(armL=[-112, 0, 6], armR=[-124, 0, -6], foreL=[-44, 0, 0], foreR=[-44, 0, 0], torso=[8, -4, 0], head=[-8, 0, 0], legL=[-30, 0, 0], shinL=[30, 0, 0], footL=[-6, 0, 0], legR=[14, 0, 0], shinR=[26, 0, 0], **{"@hips": [0, -.07, 0]})
    b["haul_b"] = S(armL=[-46, 0, 8], armR=[-60, 0, -8], foreL=[-94, 0, 0], foreR=[-94, 0, 0], torso=[26, -8, 0], head=[-18, 0, 0], legL=[-52, 0, 0], shinL=[58, 0, 0], footL=[-6, 0, 0], legR=[12, 0, 0], shinR=[48, 0, 0], footR=[-18, 0, 0], **{"@hips": [0, -.2, 0]})
    b["faint"] = S(root=[86, 0, 8], **{"@root": [0, .13, -.2]}, armL=[-150, 0, -24], armR=[-112, 0, 34], foreL=[-14, 0, 0], legL=[6, 0, 0], legR=[-6, 0, 0], shinL=[16, 0, 0], head=[-34, 22, 0])
    b["fall"] = b["faint"]
    b["hit"] = S(torso=[-22, 14, 6], head=[-26, 0, 8], armL=[-40, 0, -46], armR=[-30, 0, 52], foreL=[-40, 0, 0], foreR=[-30, 0, 0], legL=[-20, 0, 0], shinL=[20, 0, 0], legR=[22, 0, 0], shinR=[8, 0, 0], **{"@hips": [0, -.06, -.1]})
    # luta: guarda, armar, estocada
    b["guard"] = S(legL=[-26, 0, -4], shinL=[32, 0, 0], footL=[-6, 0, 0], legR=[22, 0, 4], shinR=[30, 0, 0], footR=[-12, 0, 0], torso=[8, -18, 0], head=[-4, 16, 0], armR=[-46, 0, 16], foreR=[-58, 0, 0], armL=[-52, 0, -14], foreL=[-74, 0, 0], **{"@hips": [0, -.09, 0]})
    b["windup"] = {**b["guard"], "torso": [-6, 26, 0], "armR": [-128, 0, 42], "foreR": [-74, 0, 0], "head": [-4, -20, 0], "@hips": [0, -.06, -.06]}
    b["thrust"] = {**b["guard"], "torso": [20, -34, 0], "head": [-16, 30, 0], "armR": [-92, 0, 4], "foreR": [-4, 0, 0], "legL": [-52, 0, -4], "shinL": [54, 0, 0], "footL": [-2, 0, 0], "legR": [38, 0, 4], "shinR": [12, 0, 0], "@hips": [0, -.15, .2]}
    b["shove_a"] = S(armL=[-74, 0, 0], armR=[-74, 0, 0], foreL=[-58, 0, 0], foreR=[-58, 0, 0], torso=[6, 6, 0], legL=[-24, 0, 0], shinL=[20, 0, 0], legR=[18, 0, 0], shinR=[14, 0, 0], **{"@hips": [0, -.05, -.05]})
    b["shove_b"] = {**b["shove_a"], "armL": [-92, 0, 0], "armR": [-92, 0, 0], "foreL": [-4, 0, 0], "foreR": [-4, 0, 0], "torso": [18, -6, 0], "@hips": [0, -.08, .14]}
    b["cheer_a"] = S(armL=[-168, 0, -22], armR=[-168, 0, 22], foreL=[-16, 0, 0], foreR=[-16, 0, 0], head=[-14, 0, 0], torso=[-6, 0, 0], legL=[-10, 0, 0], shinL=[22, 0, 0], legR=[-6, 0, 0], shinR=[22, 0, 0], **{"@hips": [0, -.05, 0]})
    b["cheer_b"] = {**b["cheer_a"], "armL": [-150, 0, -34], "armR": [-150, 0, 34], "@hips": [0, .025, 0], "legL": [-2, 0, 0], "shinL": [3, 0, 0], "legR": [-2, 0, 0], "shinR": [3, 0, 0]}
    b["carry_a"] = {**b["walk_0"], "armL": [-44, 0, -6], "armR": [-44, 0, 6], "foreL": [-62, 0, 14], "foreR": [-62, 0, -14], "torso": [-4, 0, 0]}
    b["carry_b"] = {**b["walk_4"], "armL": [-44, 0, -6], "armR": [-44, 0, 6], "foreL": [-62, 0, 14], "foreR": [-62, 0, -14], "torso": [-4, 0, 0]}
    # passar roupa: braço que segura o ferro empurra e recolhe, tronco acompanha
    b["iron_a"] = S(armR=[-38, 0, 20], foreR=[-10, 0, 0],
                    **{"@armR": [0, 0, .1]}, torso=[10, 0, 4], head=[10, 14, 0],
                    armL=[16, 0, -14], legL=[-14, 0, 0], shinL=[10, 0, 0], legR=[6, 0, 0], shinR=[4, 0, 0], **{"@hips": [0, -.04, 0]})
    b["iron_b"] = S(armR=[-46, 0, 8], foreR=[-4, 0, 0],
                    **{"@armR": [0, 0, .18]}, torso=[20, 0, -2], head=[12, 6, 0],
                    armL=[16, 0, -14], legL=[-16, 0, 0], shinL=[12, 0, 0], footL=[-8, 0, 0], legR=[4, 0, 0], shinR=[2, 0, 0], **{"@hips": [0, -.07, .06]})
    b["slump"] = S(torso=[18, 0, 4], head=[30, 0, 6], armL=[10, 0, -2], armR=[8, 0, 2], foreL=[-6, 0, 0], foreR=[-6, 0, 0], legL=[-4, 0, 0], shinL=[10, 0, 0], legR=[-2, 0, 0], shinR=[10, 0, 0], **{"@hips": [0, -.03, 0]})
    return b


def clips():
    seqf = lambda name, n, step: [{"f": i * step, "pose": f"{name}_{i}"} for i in range(n)]
    loop = lambda *ps, step: {"loop": step * len(ps), "keys": [{"f": i * step, "pose": p} for i, p in enumerate(ps)]}
    return {
        "idle": {"loop": 180, "keys": [{"f": 0, "pose": "idle"}, {"f": 90, "pose": "idle2"}]},
        "walk": {"loop": 32, "keys": seqf("walk", 8, 4)},
        "run": {"loop": 20, "keys": [{"f": int(i * 2.5), "pose": f"run_{i}"} for i in range(8)]},
        "wave": loop("wave_a", "wave_b", step=11),
        "haul": loop("haul_a", "haul_m", "haul_b", "haul_m", step=9),
        "fight": {"loop": 44, "keys": [{"f": 0, "pose": "guard"}, {"f": 14, "pose": "windup"}, {"f": 22, "pose": "thrust"}, {"f": 30, "pose": "guard"}]},
        "shove": loop("shove_a", "shove_b", step=12),
        "cheer": loop("cheer_a", "cheer_b", step=10),
        "carry": loop("carry_a", "carry_b", step=16),
        "point": loop("point", "point2", step=30),
        "iron": loop("iron_a", "iron_b", step=12),
        "collapse": {"loop": 0, "keys": [{"f": 0, "pose": "hit", "ease": "out"}, {"f": 12, "pose": "kneel", "ease": "inOut"}, {"f": 30, "pose": "kneel", "ease": "linear"}, {"f": 48, "pose": "fall", "ease": "in"}]},
    }


def line(a, b, r, color):
    d = [b[i] - a[i] for i in range(3)]
    L = math.sqrt(sum(x * x for x in d))
    dx, dy, dz = (x / L for x in d)
    phi = math.asin(max(-1, min(1, -dx)))
    theta = math.atan2(dz, dy)
    return {"geo": "cyl", "size": [r, r, round(L, 3), 4], "pos": [round((a[i] + b[i]) / 2, 3) for i in range(3)], "rot": [round(math.degrees(theta), 2), 0, round(math.degrees(phi), 2)], "color": color}


def ship():
    P = []
    add = lambda j, **k: P.append({"joint": j, **k})
    add("hull", geo="hull", tex="planks", texRep=1, color="$hull", stations=[[-1.72, .3, .1, .98], [-1.45, .44, -.1, .86], [-1.05, .53, -.2, .6], [-.5, .57, -.25, .44], [0, .58, -.26, .41], [.5, .56, -.25, .43], [1.0, .47, -.18, .56], [1.4, .3, -.07, .74], [1.72, .05, .08, .92]])
    add("hull", geo="box", size=[.98, .03, 2.0], pos=[0, .36, 0], tex="planks", color="$deck")
    add("hull", geo="box", size=[.86, .03, .9], pos=[0, .8, -1.22], tex="planks", color="$deck")  # tolda
    add("hull", geo="box", size=[.8, .44, .05], pos=[0, .58, -.76], tex="planks", color="$hull")  # antepara
    add("hull", geo="box", size=[.16, .28, .02], pos=[0, .51, -.73], color="#2a1a10")  # porta
    add("hull", geo="box", size=[.62, .03, .6], pos=[0, .66, 1.08], tex="planks", color="$deck")  # castelo de proa
    add("hull", geo="box", size=[.62, .28, .04], pos=[0, .51, .78], tex="planks", color="$hull")
    for sx in (-1, 1):
        add("hull", geo="box", size=[.03, .1, 1.5], pos=[sx * .51, .5, 0], tex="planks", color="$trim")   # amurada
        add("hull", geo="box", size=[.03, .08, .9], pos=[sx * .44, .86, -1.22], color="$trim")
        add("hull", geo="box", size=[.03, .07, .6], pos=[sx * .33, .71, 1.08], color="$trim")
        add("hull", geo="box", size=[.04, .05, 2.7], pos=[sx * .575, .18, 0.0], color="#2c1a10")          # cinta
        for z in (-.5, -.05, .4):
            add("hull", geo="box", size=[.02, .12, .13], pos=[sx * .582, .3, z], color="#120b07")         # portinhola
            add("hull", geo="cyl", size=[.02, .028, .2, 5], pos=[sx * .63, .3, z], rot=[0, 0, 90], color="#30343a")
    for x in (-.2, 0, .2):
        add("hull", geo="box", size=[.1, .1, .02], pos=[x, .72, -1.71], color="#ffcf6a", emissive=True)  # janelas de popa
    add("hull", geo="box", size=[.03, .3, .1], pos=[0, .15, -1.78], color="#2c1a10")                    # leme
    add("hull", geo="loft", sides=6, color="#ffcf6a", emissive=True, pos=[0, 1.04, -1.68], rings=[[-.05, .03, .03], [0, .05, .05], [.05, .02, .02]])  # lanterna
    add("hull", geo="cyl", size=[.012, .012, .2, 4], pos=[0, .94, -1.68], color="$trim")
    for z, (rx, h) in ((-.2, (.2, .22)), (.3, (.14, .16))):
        add("hull", geo="loft", sides=6, tex="canvas", color="#a58c60", pos=[.2, .38, z], rings=[[0, rx, rx], [h, rx, rx], [h + .04, .03, .03]])  # carga
    P.append({"joint": "hull", **line([0, .7, 1.55], [0, 1.15, 2.5], .018, "$trim")})                    # gurupés
    # mastro grande
    add("mastF", geo="cyl", size=[.03, .05, 2.5, 6], pos=[0, 1.25, 0], color="$trim")
    add("mastF", geo="cyl", size=[.018, .018, 1.5, 5], pos=[0, 1.85, 0], rot=[0, 0, 90], color="$trim")
    add("mastF", geo="cyl", size=[.016, .016, 1.05, 5], pos=[0, .75, 0], rot=[0, 0, 90], color="$trim")
    add("mastF", geo="loft", sides=7, tex="planks", color="$hull", pos=[0, 2.05, 0], rings=[[0, .09, .09], [.12, .13, .13]])  # gávea
    add("sailF", geo="cloth", size=[1.42, 1.02, 8, 6], pin="top", bulge=.2, wave=.022, tex="canvas", color="$sail")
    add("sailF", geo="box", size=[.1, .9, .012], pos=[0, 0, .2], color="$flag")      # cruz na vela
    add("sailF", geo="box", size=[.7, .1, .012], pos=[0, .08, .2], color="$flag")
    # traquete (proa)
    add("mastB", geo="cyl", size=[.024, .04, 1.9, 6], pos=[0, .95, 0], color="$trim")
    add("mastB", geo="cyl", size=[.015, .015, 1.0, 5], pos=[0, 1.5, 0], rot=[0, 0, 90], color="$trim")
    add("sailB", geo="cloth", size=[.92, .78, 6, 5], pin="top", bulge=.14, wave=.018, tex="canvas", color="$sail")
    # mezena (popa)
    add("mastA", geo="cyl", size=[.02, .034, 1.5, 6], pos=[0, .75, 0], color="$trim")
    add("mastA", geo="cyl", size=[.012, .012, 1.3, 4], pos=[0, 1.0, .05], rot=[0, 0, 58], color="$trim")
    add("sailA", geo="cloth", size=[.62, .78, 5, 5], pin="top", bulge=.09, wave=.016, tex="canvas", color="$sail")
    add("flag", geo="cloth", size=[.46, .25, 7, 3], pin="left", wave=.05, pos=[.23, 0, 0], color="$flag")
    # cordame
    tops = [([0, 2.55, .3], .3), ([0, 1.95, 1.15], 1.15), ([0, 1.6, -.95], -.95)]
    for top, z in tops:
        for sx in (-1, 1):
            for dz in (-.28, -.1, .1):
                P.append({"joint": "hull", **line([sx * .52, .5 if abs(z) < .9 else .68, z + dz], top, .005, "#2a2118")})
    P.append({"joint": "hull", **line([0, 2.55, .3], [0, 1.15, 2.45], .005, "#2a2118")})
    P.append({"joint": "hull", **line([0, 2.55, .3], [0, 1.95, 1.15], .005, "#2a2118")})
    P.append({"joint": "hull", **line([0, 2.45, .3], [0, 1.6, -.95], .005, "#2a2118")})
    d = json.loads((BIBLE / "nau-victoria.json").read_text())
    d["description"] = "Nau de três mastros: casco curvo de tábuas com cinta escura, tolda e castelo de proa, canhões em portinholas, velas de lona com cruz vermelha, gávea, lanterna de popa, cordame e bandeira vermelha. A origem é a linha d'água (pos.y do ator = nível do mar). Convés: y local 0,37. Tripulação a bordo: scale ~0.3 e \"ride\" com o índice da nau."
    d["joints"] = {"root": {"parent": None, "pos": [0, 0, 0]}, "hull": {"parent": "root", "pos": [0, 0, 0]},
                   "mastF": {"parent": "hull", "pos": [0, .36, .3]}, "sailF": {"parent": "mastF", "pos": [0, 1.32, .03]},
                   "mastB": {"parent": "hull", "pos": [0, .66, 1.15]}, "sailB": {"parent": "mastB", "pos": [0, 1.1, .03]},
                   "mastA": {"parent": "hull", "pos": [0, .82, -.95]}, "sailA": {"parent": "mastA", "pos": [0, .62, .05]},
                   "flag": {"parent": "mastF", "pos": [0, 2.42, 0]}}
    d["parts"] = P
    d["palette"]["sail"] = "#e8dcc0"
    d["poses"] = {"idle": {}, "rock_a": {"root": [1.6, 0, 2.4], "@root": [0, .025, 0]}, "rock_m": {"root": [-1.2, 0, .6], "@root": [0, -.02, 0]},
                  "rock_b": {"root": [-1.9, 0, -2.6], "@root": [0, .018, 0]}, "rock_n": {"root": [1.0, 0, -.8], "@root": [0, -.024, 0]},
                  "storm_a": {"root": [-8, 2, 7], "@root": [0, .08, 0]}, "storm_b": {"root": [7, -2, -6], "@root": [0, -.06, 0]}, "storm_c": {"root": [-4, 1, -9], "@root": [0, .05, 0]}, "storm_d": {"root": [9, 0, 8], "@root": [0, -.08, 0]}, "storm": {"root": [-7, 0, 7]}}
    d["clips"] = {"sail": {"loop": 160, "keys": [{"f": i * 40, "pose": p} for i, p in enumerate(["rock_a", "rock_m", "rock_b", "rock_n"])]},
                  "storm": {"loop": 80, "keys": [{"f": i * 20, "pose": p} for i, p in enumerate(["storm_a", "storm_b", "storm_c", "storm_d"])]}}
    (BIBLE / "nau-victoria.json").write_text(json.dumps(d, ensure_ascii=False, indent=1))


def proporcional(parts):
    """Aplica a linha do modelo de referência `ex/` (Proportional Low Poly Man): ombros largos e cintura fina (tronco em V),
    tórax raso de lado, cabeça pequena (~7,5 cabeças de altura), membros longos e finos e facetas grandes (poucos lados).
    Mede-se tudo em fração da altura (ver references/estilo-modelo.md); o esqueleto e as poses continuam os mesmos."""
    TORSO = [[-.02, .165, .112], [.12, .14, .098], [.26, .185, .104, 0, .006], [.4, .222, .108], [.47, .225, .1], [.52, .12, .075]]
    def scale(rings, kx, kz): return [[r[0], round(r[1] * kx, 4), round(r[2] * kz, 4), *r[3:]] for r in rings]
    out = []
    for q in parts:
        q = json.loads(json.dumps(q))
        j, rings = q["joint"], q.get("rings")
        if q.get("geo") == "loft" and rings:
            if j == "torso" and rings[0][0] < 0 and len(rings) == 5:      # o tronco principal
                q["rings"], q["sides"] = TORSO, 6
            elif j == "head":
                q["rings"] = scale(rings, .86, .86); q["sides"] = min(q.get("sides", 7), 6)
            elif j.startswith(("arm", "fore")):
                q["rings"] = scale(rings, .88, .88); q["sides"] = 5
            elif j.startswith(("leg", "shin")):
                q["rings"] = scale(rings, .92, .9); q["sides"] = 5
        if q.get("geo") == "box" and j == "head": # olhos, sobrancelhas, boca e orelhas acompanham a cabeça menor
            q["pos"] = [round(c * .86, 4) for c in q["pos"]]; q["size"] = [round(c * .86, 4) for c in q["size"]]
        out.append(q)
    return out


def meshchar(o):
    """Humano a partir de uma malha real (ver scripts/meshbody.py): corpo dividido por junta e pintado por região;
    rosto, chapéu, barba, saia do casaco e adereços continuam peças paramétricas, ajustadas à cabeça da malha."""
    import meshbody
    base = json.loads((BIBLE.parent / "models" / f"{o.get('base', 'homem-ex')}.base.json").read_text())
    joints, parts, face = meshbody.build(base, o)
    old = body(o)
    top, chin, hw, zf = face["top"], face["chin"], face["half"], face["zf"]
    ky, kw = (top - chin) / .275, hw / .12
    def head_ring(r): return [round(chin + r[0] * ky, 4), round(r[1] * kw, 4), round(r[2] * kw, 4), *[round(c * kw, 4) for c in r[3:]]]
    eye_y = chin + .56 * (top - chin)
    for sx in (-1, 1):
        ex = sx * hw * .48
        parts.append({"joint": "head", "geo": "box", "size": [.036, .026, .012], "pos": [ex, eye_y, round(zf(eye_y) - .002, 4)], "color": "#f3ece0"})
        parts.append({"joint": "head", "geo": "box", "size": [.019, .026, .014], "pos": [ex, eye_y, round(zf(eye_y) + .002, 4)], "color": "$eye", "blink": True})
        parts.append({"joint": "head", "geo": "box", "size": [.05, .012, .014], "pos": [ex * 1.05, round(eye_y + .032, 4), round(zf(eye_y + .032), 4)], "color": o.get("brow", "#2a1c12")})
        parts.append({"joint": "head", "geo": "box", "size": [.018, .045, .028], "pos": [sx * (hw + .004), round(eye_y - .02, 4), -.01], "color": "$skin"})
    ny = eye_y - .05
    parts.append({"joint": "head", "geo": "box", "size": [.024, .045, .03], "pos": [0, round(ny, 4), round(zf(ny) + .004, 4)], "color": "$skin"})
    my = chin + .2 * (top - chin)
    parts.append({"joint": "head", "geo": "box", "size": [.05, .009, .01], "pos": [0, round(my, 4), round(zf(my) + .001, 4)], "color": "#6b3a2c", "talk": True})
    for q in old:
        j, c = q["joint"], q.get("color")
        if j == "head" and q.get("geo") == "loft" and (c == o.get("hatc") or c == o.get("beard")) and c:
            q = json.loads(json.dumps(q)); q["rings"] = [head_ring(r) for r in q["rings"]]; parts.append(q)
        elif j == "head" and q.get("geo") == "box" and c in (o.get("hatc"), o.get("trim")) and c:
            q = json.loads(json.dumps(q)); q["pos"] = [round(q["pos"][0] * kw, 4), round(chin + q["pos"][1] * ky, 4), round(q["pos"][2] * kw, 4)]; parts.append(q)
        elif j == "hips" and q.get("geo") == "loft" and q["rings"][0][0] < -.3:
            q = json.loads(json.dumps(q)); q["rings"] = [[r[0], round(r[1] * .82, 4), round(r[2] * .82, 4)] for r in q["rings"]]; parts.append(q)
        elif j in ("handR", "foreL") and q.get("color") != "$skin" and q.get("geo") in ("cyl", "cone", "box"):
            parts.append(q)
    return joints, parts


HUMANS = {
    "marinheiro": dict(top="$jacket", pants="$pants", shoe="$shoe", hat="cap", hatc="$cap", belt="#3b2a1c", hair="#2a1c12"),
    "capitao": dict(top="$coat", pants="$pants", shoe="$shoe", hat="tall", hatc="$hat", coat=True, trim="$trim", beard="$beard", hair="$beard", brow="$beard", boots=True, collar="#d8d0c0", armor=False, prop="sword", shape="prop"),
    "explorador": dict(top="$jacket", pants="$pants", shoe="$shoe", hat="wide", hatc="$hat", belt="#3b2a1c", hair="#4a2f1c", boots=True),
    "enrique": dict(top="$jacket", pants="$pants", shoe="$shoe", hat="wrap", hatc="$wrap", short=True, sash="$wrap", barefoot=True),
    "guerreiro-mactan": dict(top="$skin", pants="$pants", shoe="$shoe", hat="band", hatc="$band", bare=True, sash="$band", hair="#14100c", barefoot=True, baredlegs=True, prop="spear"),
    "lavadeira": dict(top="$dress", pants="$dress", shoe="$shoe", hair="#241811", bun=True, skirt=True),
    "homem-proporcional": dict(top="$shirt", pants="$pants", shoe="$shoe", belt="#3b2a1c", hair="$hair", short=True, shape="mesh", base="homem-ex"),
}
NEW = {
    "homem-proporcional": {"name": "Homem proporcional", "kind": "biped", "description": "Personagem de referência de estilo (original; proporções medidas no modelo `ex/`): ombros largos, cintura fina, cabeça pequena, membros longos e finos, facetas grandes. Camiseta azul-acinzentada de manga curta, calça escura, tênis escuros, cabelo castanho curto. Serve de base para humanos novos em `shape: prop`.",
                           "palette": {"skin": "#d9a679", "shirt": "#4f6f8f", "pants": "#2c303a", "shoe": "#1c1c22", "hair": "#4a2f1c", "eye": "#161212"}},
    "enrique": {"name": "Enrique", "kind": "biped", "description": "Intérprete de Malaca, representação genérica sem retrato conhecido: pele morena, turbante e faixa cor de açafrão, túnica curta azul-escura, descalço. Cores e turbante NÃO mudam entre episódios.",
                "palette": {"skin": "#9a6a42", "jacket": "#27405e", "pants": "#3a2c22", "shoe": "#2b2118", "wrap": "#d99a2b", "eye": "#161212"}},
    "guerreiro-mactan": {"name": "Guerreiro de Mactan", "kind": "biped", "description": "Guerreiro visaia genérico do séc. XVI: torso nu, tanga e faixa vermelhas, lança de ferro, descalço. Cores e lança NÃO mudam entre episódios.",
                         "palette": {"skin": "#8a5a36", "pants": "#6b2a22", "shoe": "#2b2118", "band": "#b5362a", "eye": "#161212"}},
    "lavadeira": {"name": "Lavadeira", "kind": "biped", "description": "Agente genérico de roupa lavada e passada, do séc. XIX em diante: vestido longo verde-petróleo, avental claro de duas peças, cabelo escuro num coque, sem chapéu. Vestido, avental, coque e cores NÃO mudam entre episódios; em close, pele tom #c98d5e.",
                  "palette": {"skin": "#c98d5e", "dress": "#2e6b62", "apron": "#e8e0cc", "shoe": "#2b2118", "eye": "#161212"}},
}


def main():
    poses, cl = humanpose(), clips()
    joints = {k: {"parent": v[0], "pos": v[1]} for k, v in JOINTS.items()}
    for cid, o in HUMANS.items():
        f = BIBLE / f"{cid}.json"
        d = json.loads(f.read_text()) if f.exists() else {"id": cid, **NEW[cid]}
        if o.get("shape") == "mesh": jt, parts = meshchar(o)
        else:
            jt, parts = joints, body(o)
            if o.get("shape") == "prop": parts = proporcional(parts)
        d.update(joints=jt, parts=parts, poses=poses, clips=cl)
        f.write_text(json.dumps(d, ensure_ascii=False, indent=1))
        print(cid, len(d["parts"]), "peças")
    ship()
    print("nau ok")


main()
