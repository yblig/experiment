"""Shared 3D props for the coffee shorts (cup, caffeine molecule, brain, lock & key, organs)."""
import math

COFFEE = "#5a3420"
CUP = "#f4efe6"
BRAIN = "#f2a7c3"
GOLD = "#ffd23f"
CAF = "#8a5cf0"      # caffeine = purple
ADEN = "#4fb3e8"     # adenosine = blue
RED = "#e8504a"
GREEN = "#6fcf6a"


def studio(z):
    z.env("studio")


def inside(z, world="#0f3a4a", back="#155066"):
    z.world(world, 0.6)
    z.backdrop(back)
    z.lights("soft")
    z._workbench_look("night")


def night(z):
    z.world("#1d1838", 0.6)
    z.backdrop("#2a2250")
    z.lights("soft")
    z._workbench_look("night")


def cup(z, loc, s=1.0, steam=True, F=200):
    piv = z.empty("cup", loc)
    z.cyl(0.32 * s, 0.7 * s, (0, 0, 0.35 * s), CUP, parent=piv)
    z.cyl(0.29 * s, 0.05 * s, (0, 0, 0.66 * s), COFFEE, parent=piv)
    z.torus(0.15 * s, 0.04 * s, (0.34 * s, 0, 0.38 * s), CUP, parent=piv, rot=(90, 0, 0))
    if steam:
        for i in range(3):
            pts = [(0.1 * s * (i - 1) + 0.05 * math.sin(k * 1.4 + i), 0, (0.8 + k * 0.14) * s) for k in range(7)]
            t = z.tube(pts, 0.025 * s, "#ffffff", parent=piv)
            z.grow_tube(t, 1 + i * 6, min(F, 50 + i * 6))
    return piv


def caffeine(z, loc, s=1.0, name="caffeine", parent=None):
    """Purple 'molecule': hexagon of balls + a pentagon + little side groups."""
    piv = z.empty(name, loc, parent)
    pts6 = [(0.22 * s * math.cos(a), 0, 0.22 * s * math.sin(a)) for a in [math.pi / 3 * k + math.pi / 6 for k in range(6)]]
    for p in pts6:
        z.ball(0.07 * s, p, CAF, seg=12, parent=piv)
    for i in range(6):
        a, b = pts6[i], pts6[(i + 1) % 6]
        z.tube([a, b], 0.02 * s, "#d9c8ff", parent=piv)
    for p in [(0.42 * s, 0, 0.12 * s), (0.42 * s, 0, -0.12 * s), (-0.1 * s, 0, 0.42 * s)]:
        z.ball(0.055 * s, p, "#ffffff", seg=10, parent=piv)
    return piv


def adenosine(z, loc, s=1.0, name="adenosine", parent=None):
    """Blue 'key'."""
    piv = z.empty(name, loc, parent)
    z.torus(0.12 * s, 0.04 * s, (0, 0, 0.2 * s), ADEN, parent=piv, rot=(90, 0, 0))
    z.box((0.06 * s, 0.06 * s, 0.35 * s), (0, 0, -0.08 * s), ADEN, bevel=0.01, parent=piv)
    z.box((0.1 * s, 0.06 * s, 0.05 * s), (0.06 * s, 0, -0.2 * s), ADEN, bevel=0.01, parent=piv)
    return piv


def receptor(z, loc, s=1.0, name="receptor"):
    """A brain-cell bump with a keyhole on top."""
    piv = z.empty(name, loc)
    z.blob(0.5 * s, (0, 0, 0), "#e7b8d6", lumpy=0.15, seed=4, parent=piv).scale = (1.2, 0.8, 0.6)
    z.cyl(0.13 * s, 0.1 * s, (0, -0.25 * s, 0.25 * s), "#7a3a63", parent=piv, rot=(90, 0, 0))
    return piv


def brain(z, loc, r=0.8, alpha=None, parent=None):
    m = z.mat(BRAIN, alpha=alpha) if alpha else None
    b = z.blob(r, loc, BRAIN, lumpy=0.35, seed=3, material=m, parent=parent, name="brain")
    b.scale = (1.1, 0.85, 0.8)
    return b


def xray_person(z, loc=(0, 0, 0), pose="stand", shirt="#2f6fd6"):
    p = z.Person(loc, shirt=shirt, pants="#2b2f3a")
    p.pose(1, pose)
    p.expression(1, "neutral")
    p.ghost_body(0.17)
    ch, hp, hd = p.anchor("chest"), p.anchor("hips"), p.anchor("head")
    o = {}
    o["brain"] = z.blob(0.08, (0, 0.01, 0.13), BRAIN, lumpy=0.35, seed=3, parent=hd)
    o["heart"] = z.blob(0.05, (0.04, -0.02, 0.32), "#c0392b", lumpy=0.2, seed=1, parent=ch)
    o["liver"] = z.blob(0.075, (-0.06, -0.01, 0.13), "#8e3b2f", lumpy=0.2, seed=5, parent=ch)
    o["liver"].scale = (1.4, 0.8, 0.7)
    o["stomach"] = z.blob(0.06, (0.06, -0.01, 0.09), "#e6a07a", lumpy=0.2, seed=6, parent=ch)
    o["gut"] = z.blob(0.1, (0, -0.01, 0.08), "#e89a8a", lumpy=0.4, seed=7, parent=hp)
    o["gut"].scale = (1.1, 0.7, 0.8)
    return p, o


def heartbeat(z, obj, f0, f1, every=14, amt=1.18):
    base = tuple(obj.scale)
    for f in range(f0, f1, every):
        z.key(obj, f, scale=base)
        z.key(obj, f + every // 3, scale=tuple(x * amt for x in base))


def wall_clock(z, loc, r=0.35, label=None, speed=0.0, F=100):
    piv = z.empty("clock", loc)
    z.cyl(r, 0.08, (0, 0, 0), "#ffffff", parent=piv, rot=(90, 0, 0))
    z.torus(r, 0.03, (0, 0, 0), "#333333", parent=piv, rot=(90, 0, 0))
    hp = z.empty("hand", (0, -0.06, 0), piv)
    z.box((0.03, 0.02, r * 0.8), (0, 0, r * 0.35), "#222222", bevel=0.005, parent=hp)
    if speed:
        z.spin(hp, 1, F, -speed, axis=1)
    if label:
        z.text(label, (loc[0], loc[1] - 0.05, loc[2] - r - 0.2), 0.18, "#ffffff", depth=0.03)
    return piv, hp


SUB_LINE = "Subscribe for more crazy facts!"


def subscribe_end(z, F):
    """House ending: SUBSCRIBE button gets clicked, bell rings, channel name."""
    z.world("#060b1c", 0.4)
    z.lights("rim")
    z._workbench_look("dark")
    z.scatter(lambda i, p: z.ball(0.02 + (i % 4) * 0.008, p, "#e8f0ff", seg=8), 90, (0, 6, 2), (5, 1.5, 6), seed=1)
    btn = z.box((1.7, 0.15, 0.45), (0, 0, 1.3), "#e02b2b", bevel=0.14, name="subbtn")
    z.text("SUBSCRIBE", (0, -0.1, -0.01), 0.2, "#ffffff", depth=0.03, parent=btn)
    z.pop_in(btn, 4, 8)
    grey = z.box((1.7, 0.15, 0.45), (0, 0.01, 1.3), "#6b6b78", bevel=0.14, name="subbed")
    z.text("SUBSCRIBED", (0, -0.1, -0.01), 0.18, "#ffffff", depth=0.03, parent=grey)
    fc = max(20, F // 2)
    z.hide(grey, 1); z.show_at(grey, fc)
    z.hide(btn, fc)
    for o in list(btn.children):
        z.hide(o, fc)
    cur = z.cone(0.08, 0, 0.22, (0.9, -0.4, 0.4), "#ffffff", name="cursor")
    cur.rotation_euler = (math.radians(20), math.radians(-30), 0)
    z.key(cur, 1, location=(0.9, -0.4, 0.4))
    z.key(cur, fc - 12, location=(0.9, -0.4, 0.4))
    z.key(cur, fc - 2, location=(0.35, -0.25, 1.15))
    bell = z.empty("bell", (0, 0, 2.2))
    z.cone(0.28, 0.09, 0.4, (0, 0, 0), GOLD, parent=bell)
    z.ball(0.06, (0, 0, -0.24), "#c9a227", parent=bell)
    z.ball(0.05, (0, 0, 0.24), GOLD, parent=bell)
    z.pop_in(bell, fc + 4, 8)
    for f in range(fc + 12, F - 6, 10):
        z.key(bell, f, rotation=(0, 18, 0)); z.key(bell, f + 5, rotation=(0, -18, 0))
    logo = z.text("WHAT IF LAB", (0, -0.05, 0.15), 0.26, "#ffffff", depth=0.05)
    z.pop_in(logo, 10, 8)
    cam, aim = z.camera((0, -5.2, 1.5), (0, 0, 1.45), lens=40)
    z.dolly(cam, 1, F, (0, -4.6, 1.5))
    z.pop_in(z.screen_text("FOLLOW FOR MORE", cam, 0, 0.42, 0.045, GOLD, emit=1.2), 6, 8)


def sub_shot(line=None):
    return dict(id="s99", say=line or SUB_LINE, build=subscribe_end,
                sfx=[("pop", 0.15), ("tick", 1.2), ("ding", 1.4, 0.6), ("ding", 1.8, 0.4)], hold=1.2)
