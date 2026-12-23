"""Shared props for the Nov 29 batch: gum, sneeze, knuckles, goosebumps, hiccups."""
import math
from lab_common import *  # noqa

GUM = "#ff7eb6"
BONE = "#f3ead2"
SKIN_T = "#f2c7a5"
DERMIS = "#e89a8a"
MUSCLE = "#c94a4a"
NERVE = "#ffe14a"
FLUID = "#7fd6ff"


def cold(z):
    z.world("#cfe6ff", 0.8)
    z.backdrop("#bcd8f5")
    z.lights("soft")
    z.floor("#e8f2ff", 30)


def snow(z, F, n=40, seed=4, w=2.2, top=3.2):
    import random
    rnd = random.Random(seed)
    for i in range(n):
        x, y = rnd.uniform(-w / 2, w / 2), rnd.uniform(-1.2, 0.8)
        f = z.ball(0.025, (x, y, top), "#ffffff", name=f"snow{i}")
        off = rnd.uniform(0, top)
        z.key(f, 1, "LINEAR", location=(x, y, top - off))
        z.key(f, F, "LINEAR", location=(x + rnd.uniform(-0.2, 0.2), y, top - off - 1.6))


def gum_ball(z, loc, r=0.1, name="gum", parent=None):
    g = z.blob(r, loc, GUM, lumpy=0.18, seed=2, parent=parent, name=name)
    return g


def calendar(z, loc=(0, 0, 1.5), F=100, flips=6, f0=6):
    piv = z.empty("cal", loc)
    z.box((1.1, 0.08, 1.2), (0, 0.04, 0), "#ffffff", bevel=0.04, parent=piv)
    z.box((1.1, 0.12, 0.25), (0, 0.0, 0.55), "#e8504a", bevel=0.04, parent=piv)
    z.text("YEARS", (0, -0.03, -0.35), 0.16, "#333333", parent=piv)
    num = z.text("7", (0, -0.03, -0.05), 0.55, "#e8504a", parent=piv)
    for i in range(flips):
        hinge = z.empty(f"hinge{i}", (0, -0.06 - 0.004 * i, 0.43), piv)
        z.box((1.0, 0.01, 0.85), (0, 0, -0.43), "#f4f4f4", bevel=0.005, parent=hinge)
        fa = f0 + i * max(3, (F - f0 - 10) // flips)
        z.key(hinge, 1, rotation=(0, 0, 0))
        z.key(hinge, fa, rotation=(0, 0, 0))
        z.key(hinge, fa + 6, rotation=(-175, 0, 0))
    return piv, num


def trash_can(z, loc, s=1.0):
    piv = z.empty("trash", loc)
    z.cyl(0.28 * s, 0.6 * s, (0, 0, 0.3 * s), "#6d7a88", parent=piv)
    z.torus(0.28 * s, 0.03 * s, (0, 0, 0.6 * s), "#5a6672", parent=piv)
    z.cyl(0.25 * s, 0.02 * s, (0, 0, 0.6 * s), "#2b2f3a", parent=piv)
    return piv


# ---------------------------------------------------------------- knuckles
def joint(z, loc=(0, 0, 1.5), s=1.0, gap=0.12, name="joint"):
    """Two finger bones meeting at a joint, wrapped in a see-through capsule of fluid."""
    piv = z.empty(name, loc)
    low = z.capsule(0.16 * s, 0.7 * s, (0, 0, -(0.5 * s + gap / 2)), BONE, parent=piv, name="bone_lo")
    top_piv = z.empty("top", (0, 0, 0), piv)
    top = z.capsule(0.15 * s, 0.6 * s, (0, 0, 0.45 * s + gap / 2), BONE, parent=top_piv, name="bone_hi")
    cap = z.ball(0.32 * s, (0, 0, 0), material=z.mat(FLUID, 0.1, alpha=0.28), parent=piv, name="capsule")
    cap.scale = (1.05, 1.05, 1.25)
    return piv, top_piv, cap


def trophy(z, loc, s=1.0):
    piv = z.empty("trophy", loc)
    gold = z.mat("#f2b632", 0.25, metal=0.6)
    z.box((0.4 * s, 0.4 * s, 0.12 * s), (0, 0, 0.06 * s), "#3a2a1e", parent=piv)
    z.cyl(0.05 * s, 0.25 * s, (0, 0, 0.24 * s), material=gold, parent=piv)
    z.cone(0.12 * s, 0.24 * s, 0.35 * s, (0, 0, 0.53 * s), material=gold, parent=piv)
    for sx in (-1, 1):
        z.torus(0.09 * s, 0.02 * s, (sx * 0.25 * s, 0, 0.55 * s), material=gold, parent=piv, rot=(90, 0, 0))
    return piv


# ---------------------------------------------------------------- goosebumps
def skin_section(z, loc=(0, 0, 1.0), w=2.4, hairs=(0.0,), tilt=40, name="skin", s=0.75):
    """Cut-away block of skin: surface layer, dermis, follicles, hairs and the tiny muscles."""
    piv = z.empty(name, loc)
    z.box((w, 1.0, 0.18), (0, 0, 0.0), SKIN_T, bevel=0.03, parent=piv)
    z.box((w, 1.0, 0.9), (0, 0, -0.55), DERMIS, bevel=0.03, parent=piv)
    z.box((w, 1.0, 0.35), (0, 0, -1.15), "#f7e3a6", bevel=0.03, parent=piv)  # fat
    parts = []
    for i, x in enumerate(hairs):
        hp = z.empty(f"hairpiv{i}", (x, -0.53, -0.4), piv)
        z.capsule(0.08, 0.3, (0, 0, -0.02), "#b5675e", parent=hp, name=f"foll{i}")
        z.capsule(0.026, 0.95, (0, 0, 0.6), "#3a2a1e", parent=hp, name=f"hair{i}")
        hp.rotation_euler = (0, math.radians(tilt), 0)
        mus = z.capsule(0.05, 0.36, (x + 0.2, -0.56, -0.4), MUSCLE, parent=piv, name=f"musc{i}")
        mus.rotation_euler = (0, math.radians(-45), 0)
        bump = z.blob(0.16, (x, -0.1, 0.06), SKIN_T, lumpy=0.05, seed=i, parent=piv, name=f"bump{i}")
        bump.scale = (1.0, 2.5, 0.05)
        parts.append(dict(hair=hp, muscle=mus, bump=bump))
    piv.scale = (s, s, s)
    return piv, parts


def critter(z, loc, r=0.5, color="#a87a52", fur_n=220, name="critter", seed=3):
    """Round furry animal. Scale `fur` (the pivot) from ~0.9 to ~1.3 to puff the fur up."""
    import random
    rnd = random.Random(seed)
    piv = z.empty(name, loc)
    body = z.ball(r, (0, 0, 0), color, parent=piv, name=name + "_body")
    fur = z.empty(name + "_fur", (0, 0, 0), piv)
    for i in range(fur_n):
        u, v = rnd.uniform(-1, 1), rnd.uniform(0, 2 * math.pi)
        s = math.sqrt(1 - u * u)
        d = (s * math.cos(v), s * math.sin(v), u)
        if d[1] < -0.55 and abs(d[0]) < 0.6 and d[2] > -0.2:
            continue  # keep the face clear
        z.tube([tuple(c * r * 0.9 for c in d), tuple(c * r * 1.22 for c in d)], 0.016 * r / 0.5, color, parent=fur)
    for sx in (-1, 1):
        z.ball(0.11 * r / 0.5, (sx * 0.17 * r / 0.5, -r * 0.9, 0.12 * r / 0.5), "#ffffff", parent=piv)
        z.ball(0.06 * r / 0.5, (sx * 0.17 * r / 0.5, -r * 0.98, 0.12 * r / 0.5), "#111111", parent=piv)
        z.cone(0.12 * r / 0.5, 0, 0.22 * r / 0.5, (sx * 0.3 * r / 0.5, 0, r * 0.95), color, parent=piv)
    z.ball(0.06 * r / 0.5, (0, -r * 1.0, -0.02), "#e58aa0", parent=piv)
    return piv, fur


def mouse(z, loc, s=1.0):
    piv = z.empty("mouse", loc)
    b = z.ball(0.35 * s, (0, 0, 0), "#b9b2aa", parent=piv)
    b.scale = (0.8, 1.3, 0.75)
    z.ball(0.2 * s, (0, -0.48 * s, 0.05 * s), "#b9b2aa", parent=piv)
    for sx in (-1, 1):
        z.cyl(0.11 * s, 0.03 * s, (sx * 0.14 * s, -0.42 * s, 0.25 * s), "#e7a7b0", parent=piv, rot=(90, 0, 0))
        z.ball(0.035 * s, (sx * 0.08 * s, -0.64 * s, 0.1 * s), "#111111", parent=piv)
    z.ball(0.035 * s, (0, -0.68 * s, 0.02 * s), "#e58aa0", parent=piv)
    z.tube([(0, 0.4 * s, -0.05 * s), (0.15 * s, 0.75 * s, 0.0), (0.05 * s, 1.0 * s, 0.15 * s)], 0.025 * s, "#e7a7b0", parent=piv)
    return piv


# ---------------------------------------------------------------- hiccups / sneeze
def diaphragm(z, parent=None, loc=(0, 0.01, 0.1), s=1.0, name="diaphragm"):
    d = z.blob(0.16 * s, loc, MUSCLE, lumpy=0.05, seed=2, parent=parent, name=name)
    d.scale = (1.25, 0.9, 0.28)
    return d


def jolt(z, obj, frames, dz=0.03, base=None):
    """Quick upward hiccup jerk of an object at each frame in `frames`."""
    b = tuple(obj.location) if base is None else base
    z.key(obj, 1, location=b)
    for f in frames:
        z.key(obj, f, location=b)
        z.key(obj, f + 2, location=(b[0], b[1], b[2] + dz))
        z.key(obj, f + 6, location=b)


def droplet_burst(z, src, f0, n=50, reach=(1.5, 3.0), spread=0.9, seed=2, dur=16, r=0.025, dir_y=-1):
    import random
    rnd = random.Random(seed)
    for i in range(n):
        d = z.ball(r * rnd.uniform(0.6, 1.4), src, material=z.mat("#cfeaff", 0.1, alpha=0.75), name=f"drop{i}")
        L = rnd.uniform(*reach)
        end = (src[0] + rnd.uniform(-spread, spread) * L * 0.5, src[1] + dir_y * L,
               src[2] + rnd.uniform(-spread, spread) * L * 0.35)
        fs = f0 + rnd.randint(0, 4)
        z.key(d, 1, location=src, scale=0.001)
        z.key(d, fs, location=src, scale=0.001)
        z.key(d, fs + 1, location=src, scale=1)
        z.key(d, fs + dur, location=end, scale=1)


def signal(z, pts, f0, step, color=NERVE, r=0.06):
    s = z.ball(r, pts[0], material=z.mat(color, emit=1.5), name="signal")
    z.key(s, 1, location=pts[0], scale=0.001)
    z.key(s, f0, location=pts[0], scale=1)
    follow_path(z, s, pts[1:], f0 + step, step)
    return s
