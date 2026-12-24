"""How a plain rock ends up full of crystals (geodes). Real look + Zack flow: one camera journey."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real_common import *  # noqa
import cutlib as c  # noqa

MUSIC = "none"
TITLE = "Why some rocks are full of crystals"

SH = c.geode_shape(0.5)
BANDS = [("#5c636b", 1.0, 0.94), ("#cfc8bd", 0.94, 0.915), ("#8a3d22", 0.915, 0.88), ("#d9b48c", 0.88, 0.86),
         ("#4d6480", 0.86, 0.82), ("#b9c4d0", 0.82, 0.795), ("#6d4a6e", 0.795, 0.765), ("#d8d2dc", 0.765, 0.70)]
CAV = 0.70


def agate(z, col):
    m = z.real(col, "organic", amount=0.6)
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Subsurface Weight"].default_value = 0.12
    p.inputs["Subsurface Scale"].default_value = 0.02
    return m


def geode_half(z, side=1, parent=None, seed=5, n=900):
    """One half of a finished geode (cut plane y = 0)."""
    rock = ph.material("rock_boulder_dry", 1.6, tint="#c9b8a4", bump=1.5)
    c.half(z, SH, 1.0, side, rock, parent, "crust", 56, 128)
    c.ring(z, SH, 1.0, 0.94, 0, ph.material("rock_boulder_dry", 2.5, tint="#8b7d70"), parent, "crust_cut")
    for i, (col, a, b) in enumerate(BANDS):
        c.ring(z, SH, a * 1.035 if i else 0.95, b, side * 0.0015 * (i + 1), agate(z, col), parent, f"band{i}", wob=0.02)
    c.half(z, SH, CAV, side, agate(z, "#cdbfe6"), parent, "bowl")
    m, _ = c.crystal_mat(z, glow=0.08)
    c.crystals(z, SH, CAV, n, mat=m, parent=parent, side=side, seed=seed)


def outdoors(z):
    ph.hdri("goegap", 1.0, rotate=60)
    ph.texture_floor(z, "gravelly_sand", 30, 0.6)
    for i, (x, y, h) in enumerate(((-1.0, 0.9, 0.42), (1.05, 1.3, 0.5), (-0.75, -0.45, 0.13), (0.8, -0.3, 0.17), (0.3, 2.2, 0.35))):
        ph.model(z, ("rock_09", "rock_07")[i % 2], height=h, loc=(x, y, -0.03), rot=(0, 0, 70 * i))


CZ = 0.44


def s01(z, F):  # This boring rock is hiding a secret.
    outdoors(z)
    g = z.empty("g", (0, 0, CZ))
    rock = ph.material("rock_boulder_dry", 1.6, tint="#c9b8a4", bump=1.5)
    c.half(z, SH, 1.0, 1, rock, g, "a", 56, 128); c.half(z, SH, 1.0, -1, rock, g, "b", 56, 128)
    cam, aim = z.camera((0.9, -3.4, 1.35), (0, 0, 0.5), lens=38)
    z.dolly(cam, 1, F, (0, -2.1, 0.95))


def s02(z, F):  # Crack it open, and it's full of purple crystals.
    outdoors(z)
    back = z.empty("back", (0, 0, CZ))
    geode_half(z, 1, back, 5)
    hinge = z.empty("hinge", (0, -0.02, 0.0))
    front = z.empty("front", (0, 0, CZ), hinge)
    geode_half(z, -1, front, 8, 700)
    t = z.sec(0.35)
    z.key(hinge, 1, rotation=(0, 0, 0)); z.key(hinge, t, rotation=(0, 0, 0))
    z.key(hinge, t + 20, rotation=(84, 0, 0), location=(0, -0.05, 0.36)); 
    z.key(hinge, 1, location=(0, -0.02, 0)); z.key(hinge, t, location=(0, -0.02, 0))
    for i in range(14):   # chips
        r = random.Random(i)
        chip = z.blob(r.uniform(0.012, 0.03), (0, 0, 0.9), "#a08f7c", lumpy=0.6, seed=i, name="chip")
        a = i * 2.4
        z.key(chip, 1, location=(0.35 * math.cos(a), -0.02, CZ + 0.45 * math.sin(a)), scale=0.001)
        z.key(chip, t, location=(0.45 * math.cos(a), -0.02, CZ + 0.45 * math.sin(a)), scale=1)
        z.key(chip, t + 9, location=(0.8 * math.cos(a), -0.5, CZ + 0.3 + 0.5 * abs(math.sin(a))), scale=1)
        z.key(chip, t + 18, location=(1.0 * math.cos(a), -0.8, 0.02), scale=1)
    z.light("AREA", (0.5, -1.4, 1.7), 25, "#fff4e6", 0.8, target=(0, 0, CZ))
    cam, aim = z.camera((0, -2.1, 0.95), (0, 0, 0.45), lens=38)
    z.key(cam, 1, location=(0, -2.1, 0.95)); z.key(cam, t + 14, location=(0.1, -2.0, 1.15))
    z.key(cam, F, location=(0, -0.95, 0.62))


# ---- the cutaway block: solid rock with one gas hole, camera looks at the cut face
def basalt(z):
    return ph.material("rock_boulder_dry", 1.1, tint="#6d6762", bump=1.6, name="basalt")


def basalt_hole(z):
    return ph.material("rock_boulder_dry", 1.3, tint="#5d5854", bump=1.6, name="hole")


def block(z, m, bowl_m=None, big=3.4):
    c.ring(z, SH, 1, 1.0, 0, m, None, "slab", outer=big)
    c.half(z, SH, 1.0, 1, bowl_m or m, None, "hole")
    ph.hdri("brown_photostudio_02", 1.0)
    z.light("AREA", (-0.9, -1.8, 1.6), 70, "#fff1e0", 1.0, target=(0, 0, 0))
    z.light("AREA", (1.2, -1.6, -0.6), 14, "#cfe0ff", 1.0, target=(0, 0, 0))


def bubbles(z, F, n=12, seed=3):
    rnd = random.Random(seed)
    m = z.mat("#ffb469", 0.12, alpha=0.38, name="gas")
    for i in range(n):
        x = rnd.choice((-1, 1)) * rnd.uniform(0.55, 1.0) * (0.6 if i % 3 else 1)
        r = rnd.uniform(0.03, 0.09)
        z0 = rnd.uniform(-1.6, 0.8)
        b = no_shadow(z.ball(r, (x, 0, z0), material=m, name=f"gas{i}"))
        z.key(b, 1, "LINEAR", location=(x, 0, z0))
        z.key(b, F, "LINEAR", location=(x + rnd.uniform(-.06, .06), 0, z0 + 0.75))


def s03(z, F):  # It starts in hot lava, with a bubble of gas.
    m = basalt(z)
    c.heat_glow(z, m, [(1, 1.9), (F, 1.7)], scale=2.4)
    hm = basalt_hole(z)
    c.heat_glow(z, hm, [(1, 0.45), (F, 0.45)], scale=1.2)
    block(z, m, hm)
    bubbles(z, F, 16)
    cam, aim = z.camera((0.25, -1.0, -1.3), (0.1, 0, -0.9), lens=34)
    z.key(aim, 1, location=(0.1, 0, -1.1)); z.key(aim, int(F * .8), location=(0, 0, 0.0))
    z.key(cam, 1, location=(0.3, -1.3, -1.35)); z.key(cam, F, location=(0, -1.75, -0.05))


def s04(z, F):  # The lava cools into solid rock, and the bubble stays behind as an empty hole.
    m = basalt(z)
    c.heat_glow(z, m, [(1, 1.7), (int(F * 0.15), 1.5), (int(F * 0.62), 0.0)], scale=2.4)
    hm = basalt_hole(z)
    c.heat_glow(z, hm, [(1, 0.45), (int(F * 0.15), 0.4), (int(F * 0.6), 0.0)], scale=1.2)
    block(z, m, hm)
    z.light("AREA", (0.2, -1.3, 0.7), 22, "#fff1e0", 0.6, target=(0, 0.3, -0.1))
    z.light("POINT", (0.1, -0.35, 0.15), 9, "#fff1e0", target=(0, 0.3, 0))
    cam, aim = z.camera((0, -1.75, -0.05), (0, 0, 0), lens=34)
    z.key(cam, 1, location=(0, -1.75, -0.05)); z.key(cam, F, location=(0.22, -0.85, 0.12))


def crack_paths():
    return [[(-0.35, 1.72), (-0.22, 1.35), (-0.3, 1.0), (-0.1, 0.72), (-0.12, 0.44)],
            [(0.4, 1.72), (0.3, 1.3), (0.42, 0.95), (0.22, 0.65), (0.2, 0.42)],
            [(-0.22, 1.35), (0.02, 1.15), (0.0, 0.85), (0.06, 0.46)]]


def s05(z, F):  # Water seeps down through the rock, carrying dissolved minerals.
    m = basalt(z)
    TOP = 1.72
    # slab with a flat top: a big ring trimmed by keeping it below the ground line
    c.ring(z, SH, 1, 1.0, 0, m, None, "slab", outer=1.70)
    for sx in (-1, 1):
        z.box((3, 0.02, 5.2), (sx * 2.65, 0.011, -0.88), material=m, bevel=0)
    z.box((8, 0.02, 2.0), (0, 0.013, 0.72 + 0.2), material=m, bevel=0) if False else None
    for sx in (-1, 1):                      # corners between the round slab and the ground line
        z.box((1.4, 0.02, 1.0), (sx * 1.18, 0.012, TOP - 0.5), material=m, bevel=0)
    c.half(z, SH, 1.0, 1, m, None, "hole")
    grass = ph.material("forest_ground_04", 0.8)
    z.box((9, 9, 0.16), (0, 4.5 - 0.02, TOP + 0.06), material=grass, bevel=0.02)
    for i in range(5):
        ph.model(z, "rock_09", height=0.16 + 0.05 * (i % 3), loc=(-0.9 + 0.5 * i, 0.5 + 0.3 * (i % 2), TOP + 0.12), rot=(0, 0, 60 * i))
    ph.hdri("goegap", 0.9, rotate=60)
    z.light("AREA", (-0.9, -2.0, 1.4), 45, "#fff1e0", 1.2, target=(0, 0, 0.4))
    wm = z.real("#0f6fd0", "glossy"); wm.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*z.rgb("#2f9fe0"), 1)
    wm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.05
    for i, p in enumerate(crack_paths()):
        rn = random.Random(i + 3)
        q = [p[0]]
        for a, b in zip(p, p[1:]):
            for k in (0.33, 0.66, 1.0):
                j = 0 if k == 1.0 else 0.035
                q.append((a[0] + (b[0] - a[0]) * k + rn.uniform(-j, j), a[1] + (b[1] - a[1]) * k))
        p = q
        z.tube([(x, 0, zz) for x, zz in p], 0.026, "#171412", name=f"crack{i}").scale = (1, 0.12, 1)
        t = z.tube([(x, 0, zz) for x, zz in p], 0.015, material=wm, name=f"seep{i}")
        t.scale = (1, 0.12, 1); t.location = (0, -0.004, 0)
        z.grow_tube(t, 1 + 6 * i, int(F * 0.62) + 5 * i)
    f = int(F * 0.6)
    k = 0
    while f < F:
        x = (-0.12, 0.2, 0.06)[k % 3]
        d = z.ball(0.022, (x, 0.05, 0.44), material=wm, name=f"d{k}")
        z.key(d, 1, location=(x, 0.05, 0.44), scale=0.001); z.key(d, f, location=(x, 0.05, 0.44), scale=0.001)
        z.key(d, f + 3, location=(x, 0.05, 0.41), scale=1)
        z.key(d, f + 13, location=(x, 0.1, -0.4), scale=1)
        f += 5; k += 1
    cam, aim = z.camera((0.1, -1.9, 2.5), (0, 0, 1.6), lens=34)
    z.key(aim, 1, location=(0, 0, 1.75)); z.key(aim, int(F * .75), location=(0, 0, 0.15))
    z.key(cam, 1, location=(0.15, -2.0, 2.35)); z.key(cam, int(F * .75), location=(0, -1.6, 0.35)); z.key(cam, F, location=(0, -1.35, 0.15))


def lined(z, F=None, bands=None):
    """Basalt block whose hole is lined with agate layers. bands=[(f0, f1), ...] animates them."""
    m = basalt(z)
    block(z, m)
    for i, (col, a, b) in enumerate(BANDS):
        lay = z.empty(f"layer{i}")
        am = agate(z, col)
        c.ring(z, SH, min(1.0, a) * 1.06, b, 0.002 * (i + 1), am, lay, f"band{i}", wob=0.015)
        c.half(z, SH, b, 1, am, lay, f"bowl{i}")
        if bands:
            f0, f1 = bands[i]
            s0 = a / b * 1.02
            if f0 > 2:                      # wait behind the bare wall, then grow in from the previous layer
                z.key(lay, 1, "CONSTANT", scale=1.12 / b)
            z.key(lay, f0, scale=s0); z.key(lay, f1, scale=1.0)


def s06(z, F):  # Layer after layer, those minerals coat the walls.
    n = len(BANDS)
    st = (F * 0.86) / n
    lined(z, F, [(int(6 + i * st), int(6 + i * st + st * 0.9)) for i in range(n)])
    cam, aim = z.camera((0, -1.35, 0.15), (0, 0, 0), lens=34)
    z.key(aim, 1, location=(0, 0, 0)); z.key(aim, F, location=(0.17, 0, 0.12))
    z.key(cam, 1, location=(0, -1.35, 0.15)); z.key(cam, F, location=(0.28, -0.72, 0.2))


def s07(z, F):  # Then crystals start to grow, all pointing at the empty middle.
    lined(z)
    m, _ = c.crystal_mat(z, purple=0.0, glow=0.1)
    c.crystals(z, SH, CAV, 900, mat=m, seed=5, grow=(4, int(F * 0.72)))
    z.light("POINT", (0, -0.12, 0.1), 2.2, "#fff6ea", target=(0, 0.3, 0))
    cam, aim = z.camera((0.28, -0.95, 0.2), (0, 0.1, 0), lens=30)
    z.key(aim, 1, location=(0.1, 0, 0.08)); z.key(aim, F, location=(0, 0.35, 0))
    z.key(cam, 1, location=(0.25, -1.0, 0.18)); z.key(cam, F, location=(0, -0.3, 0.02))


def s08(z, F):  # Traces of iron and natural radiation slowly turn them purple.
    lined(z)
    m, v = c.crystal_mat(z, purple=0.0, glow=0.08)
    c.key_value(v, 1, 0.0); c.key_value(v, int(F * 0.25), 0.05); c.key_value(v, int(F * 0.8), 1.0)
    c.crystals(z, SH, CAV, 900, mat=m, seed=5)
    z.light("POINT", (0.05, -0.15, 0.15), 2.4, "#fff6ea", target=(0, 0.3, 0))
    cam, aim = z.camera((0, -0.3, 0.02), (0, 0.35, 0), lens=30)
    z.key(aim, 1, location=(0, 0.35, 0)); z.key(aim, F, location=(-0.08, 0.35, 0.08))
    z.key(cam, 1, location=(0, -0.3, 0.02)); z.key(cam, int(F * .5), location=(0.1, -0.2, -0.05)); z.key(cam, F, location=(0.0, -0.1, -0.02))


def s09(z, F):  # Over millions of years, the rock around it wears away...
    outdoors(z)
    g = z.empty("g", (0, 0, CZ))
    rock = ph.material("rock_boulder_dry", 1.6, tint="#c9b8a4", bump=1.5)
    c.half(z, SH, 1.0, 1, rock, g, "a", 56, 128); c.half(z, SH, 1.0, -1, rock, g, "b", 56, 128)
    host = ph.material("rock_face_03", 0.7, tint="#a89a8c", bump=1.5)
    rnd = random.Random(4)
    for i in range(9):          # soft rock around it crumbles and sinks away, piece by piece
        a = i * 2.4
        p = (0.42 * math.cos(a), 0.12 + 0.3 * math.sin(a), 0.25 + 0.09 * i)
        b = z.blob(0.52, p, "#8a7d70", lumpy=0.55, seed=i, name=f"host{i}", material=host)
        f0 = int(F * (0.05 + 0.065 * (8 - i)))
        z.key(b, 1, location=p, scale=1.0); z.key(b, f0, location=p, scale=1.0)
        z.key(b, f0 + int(F * 0.3), location=(p[0] * 2.2, p[1] * 1.6, -0.35), scale=0.35)
    cam, aim = z.camera((0.6, -2.9, 1.3), (0, 0, 0.6), lens=36)
    z.key(aim, 1, location=(0, 0, 0.75)); z.key(aim, F, location=(0, 0, 0.45))
    z.orbit(cam, (0, 0, 0), 1, F, 2.9, 1.25, -115, -78)


def s10(z, F):  # So a plain gray ball on the ground could be a tiny crystal cave.
    outdoors(z)
    back = z.empty("back", (0, 0, CZ))
    geode_half(z, 1, back, 5)
    rock = ph.material("rock_boulder_dry", 1.6, tint="#c9b8a4", bump=1.5)
    fr = z.empty("front", (0, 0, CZ))
    c.half(z, SH, 1.0, -1, rock, fr, "b", 56, 128)
    t = int(F * 0.45)
    z.key(fr, 1, location=(0, 0, CZ), rotation=(0, 0, 0)); z.key(fr, t, location=(0, 0, CZ), rotation=(0, 0, 0))
    z.key(fr, t + 16, location=(-1.5, -0.5, CZ), rotation=(0, 0, -70))
    z.light("AREA", (0.5, -1.4, 1.7), 25, "#fff4e6", 0.8, target=(0, 0, CZ))
    z.light("POINT", (0, -0.1, CZ + 0.1), 2.0, "#fff6ea", target=(0, 0.3, CZ))
    cam, aim = z.camera((-0.6, -2.7, 1.1), (0, 0, 0.45), lens=36)
    z.key(cam, 1, location=(0.55, -2.8, 1.2)); z.key(cam, t, location=(0.1, -2.0, 0.8)); z.key(cam, F, location=(0, -0.45, CZ + 0.05))


SHOTS = [
    dict(id="s01", say="This boring rock is hiding a secret.", build=s01, sfx=[("wind", 0.0, 0.80)]),
    dict(id="s02", say="Crack it open, and it's full of purple crystals.", build=s02,
         sfx=[("rock", 0.35, 1.44), ("chime", 1.3, 0.64)], hold=0.2),
    dict(id="s03", say="It starts in hot lava, with a bubble of gas.", build=s03, sfx=[("bubble", 0.4, 0.96)]),
    dict(id="s04", say="The lava cools into solid rock, and the bubble stays behind as an empty hole.", build=s04,
         sfx=[("sizzle", 0.3, 0.80), ("thump", 2.4, 0.64)]),
    dict(id="s05", say="Then water seeps down through the rock, carrying dissolved minerals.", build=s05,
         sfx=[("drip", 2.2, 1.12), ("drip", 3.0, 0.96)]),
    dict(id="s06", say="Layer after layer, those minerals coat the walls.", build=s06,
         sfx=[("tick", 0.2, 0.48), ("tick", 1.1, 0.48), ("tick", 2.0, 0.48)]),
    dict(id="s07", say="Next, crystals start to grow, all pointing toward the empty middle.", build=s07,
         sfx=[("riser", 0.6, 0.56), ("chime", 2.6, 0.64)]),
    dict(id="s08", say="Traces of iron and natural radiation slowly turn them purple.", build=s08,
         sfx=[("chime", 2.4, 0.56)]),
    dict(id="s09", say="After millions of years, the rock around it wears away, and only the tough ball is left.", build=s09,
         sfx=[("gravel_sliding", 1.0, 0.96)]),
    dict(id="s10", say="So that plain gray lump on the ground could be a tiny crystal cave.", build=s10,
         sfx=[("whoosh", 1.7, 0.64), ("chime", 2.8, 0.64)], hold=0.3),
    sub_shot("Subscribe for more crazy science facts!"),
]
