"""Why lemons float but limes sink. (real-look demo: render with --engine CYCLES)"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from real_common import *  # noqa

MUSIC = "none"
TITLE = "Lemons float, limes sink"

TOP = 0.78                      # table top height
LEVEL = 0.24                    # water depth in the tank
SURF = TOP + 0.01 + LEVEL       # water surface height
LEMON_H, LIME_H = 0.075, 0.06


def scene(z, hdri_strength=1.1):
    kitchen(z, strength=hdri_strength)
    table(z, (0, 0.15, 0), TOP)
    return tank(z, (0, 0, TOP), (0.42, 0.28, 0.32), LEVEL)


def lemon(z, loc):
    return ph.model(z, "lemon", height=LEMON_H, loc=loc, name="lemon")


def lime(z, loc):
    return ph.model(z, "food_lime_01", height=LIME_H, loc=loc, name="lime")


FLOAT_Z = SURF - LEMON_H * 0.8      # lemon bottom when floating (most of it under water)
BOTTOM_Z = TOP + 0.011


def s01(z, F):  # Drop a lemon and a lime into water, and something strange happens.
    scene(z)
    a = lemon(z, (-0.08, 0, 1.4))
    b = lime(z, (0.08, 0, 1.4))
    drop_into(z, a, 10, (-0.08, 0, 1.4), SURF - 0.02, FLOAT_Z - 0.03, sink_frames=10)
    z.key(a, 30, location=(-0.08, 0, FLOAT_Z))
    bob(z, a, 34, F, FLOAT_Z, 0.006)
    drop_into(z, b, 18, (0.08, 0, 1.4), SURF - 0.02, BOTTOM_Z, sink_frames=34)
    z.spin(a, 10, F, 0.15)
    z.spin(b, 18, F, 0.25)
    cam, aim = z.camera((0, -0.95, 1.1), (0, 0, 0.99), lens=40)
    z.dolly(cam, 1, F, (0, -0.8, 1.07))


def s02(z, F):  # The lemon floats.
    scene(z)
    a = lemon(z, (-0.05, 0, FLOAT_Z))
    bob(z, a, 1, F, FLOAT_Z, 0.006)
    z.spin(a, 1, F, 0.12)
    lime(z, (0.1, 0.02, BOTTOM_Z))
    cam, aim = z.camera((-0.05, -0.6, SURF + 0.06), (-0.05, 0, SURF - 0.02), lens=45)
    z.dolly(cam, 1, F, (-0.05, -0.48, SURF + 0.05))
    z.pop_in(z.screen_text("FLOATS", cam, 0, 0.42, 0.07, "#ffd23f"), 6, 7)


def s03(z, F):  # But the lime sinks right to the bottom.
    scene(z)
    lemon(z, (-0.1, 0.03, FLOAT_Z))
    b = lime(z, (0.05, 0, SURF - 0.03))
    z.key(b, 1, location=(0.05, 0, SURF - 0.03))
    z.key(b, int(F * 0.75), location=(0.05, 0, BOTTOM_Z))
    z.spin(b, 1, F, 0.3)
    cam, aim = z.camera((0.05, -0.62, SURF), (0.05, 0, SURF - 0.04), lens=45)
    z.key(aim, 1, location=(0.05, 0, SURF - 0.04))
    z.key(aim, int(F * 0.8), location=(0.05, 0, TOP + 0.06))
    z.dolly(cam, 1, F, (0.05, -0.55, TOP + 0.1))
    z.pop_in(z.screen_text("SINKS", cam, 0, 0.42, 0.07, "#7fe07a"), z.sec(0.9), 7)


def s04(z, F):  # They're almost the same size. So what's going on?
    photo_studio(z, "#efe6d6")
    ph.model(z, "wooden_cutting_board", width=0.42, loc=(0, 0, 0.0))
    piv = z.empty("turn", (0, 0, 0.02))
    a = lemon(z, (-0.06, 0, 0)); a.parent = piv
    b = lime(z, (0.06, 0, 0)); b.parent = piv
    z.spin(piv, 1, F, 0.25)
    cam, aim = z.camera((0, -0.55, 0.3), (0, 0, 0.05), lens=45)
    z.dolly(cam, 1, F, (0, -0.45, 0.25))
    z.pop_in(z.screen_text("SAME SIZE...", cam, 0, 0.42, 0.055, "#333333"), 6, 7)
    z.pop_in(z.screen_text("???", cam, 0, 0.35, 0.07, "#e8504a"), z.sec(1.8), 6)


def s05(z, F):  # It all comes down to density: how much stuff is packed into a space.
    photo_studio(z, "#dfe9f2")
    import random
    rnd = random.Random(4)
    g = glass_mat(z, alpha=0.2)
    for cx, n, col, lab in ((-0.2, 9, "#ffd23f", "LESS"), (0.2, 40, "#3fae4a", "MORE")):
        z.box((0.34, 0.34, 0.34), (cx, 0, 0.18), material=g, bevel=0.02, name="cube")
        for i in range(n):
            b = z.ball(0.04, (cx + rnd.uniform(-0.11, 0.11), rnd.uniform(-0.11, 0.11), 0.06 + rnd.uniform(0, 0.24)),
                       material=z.real(col, "glossy"), seg=20, name="bit")
            z.pop_in(b, 4 + i, 5)
    cam, aim = z.camera((0, -2.1, 0.55), (0, 0, 0.25), lens=40)
    z.dolly(cam, 1, F, (0, -1.85, 0.5))
    z.pop_in(z.screen_text("DENSITY", cam, 0, 0.42, 0.075, "#2f6fd6"), z.sec(0.5), 7)
    z.pop_in(z.screen_text("LESS STUFF", cam, -0.13, -0.1, 0.032, "#a07a00"), z.sec(1.6), 6)
    z.pop_in(z.screen_text("MORE STUFF", cam, 0.13, -0.1, 0.032, "#2a7d34"), z.sec(2.2), 6)


def s06(z, F):  # Anything denser than water sinks. Anything less dense floats.
    scene(z)
    r = ph.model(z, "rock_09", height=0.06, loc=(0.08, 0, SURF + 0.25), name="rock")
    z.key(r, 1, location=(0.08, 0, SURF + 0.25))
    z.key(r, 8, location=(0.08, 0, SURF + 0.25))
    z.key(r, 14, location=(0.08, 0, SURF - 0.02), interp="LINEAR")
    z.key(r, 34, location=(0.08, 0, BOTTOM_Z))
    splash_at(z, (0.08, 0, SURF), 14, seed=3)
    w = ph.model(z, "wooden_bowl_01", width=0.11, loc=(-0.09, 0, SURF - 0.012), name="bowl")
    bob(z, w, 1, F, SURF - 0.012, 0.005)
    z.spin(w, 1, F, 0.1)
    cam, aim = z.camera((0, -1.1, 1.08), (0, 0, 0.95), lens=40)
    z.dolly(cam, 1, F, (0, -0.95, 1.05))
    z.pop_in(z.screen_text("DENSER: SINKS", cam, 0, 0.42, 0.05, "#e8504a"), 14, 6)
    z.pop_in(z.screen_text("LIGHTER: FLOATS", cam, 0, 0.36, 0.05, "#2f6fd6"), z.sec(2.0), 6)


def s07(z, F):  # The lime packs just a little more into the same size, so it's a bit denser than water.
    photo_studio(z, "#e6efe2")
    wood = ph.material("wood_table_worn", 2.0)
    z.cone(0.07, 0.0, 0.16, (0, 0, 0.08), material=wood, name="fulcrum")
    beam = z.empty("beam", (0, 0, 0.165))
    z.box((0.62, 0.08, 0.025), (0, 0, 0), material=wood, bevel=0.005, parent=beam, name="plank")
    lm = lime(z, (-0.24, 0, 0.0125)); lm.parent = beam
    lm.scale = (2.2, 2.2, 2.2)
    wb = no_shadow(z.ball(0.066, (0.24, 0, 0.078), material=water_mat(z), parent=beam, name="water_ball"))
    tip = z.sec(1.2)
    z.key(beam, 1, rotation=(0, 0, 0))
    z.key(beam, tip, rotation=(0, 0, 0))
    z.key(beam, tip + 14, rotation=(0, -7, 0))
    cam, aim = z.camera((0, -1.75, 0.45), (0, 0, 0.22), lens=40)
    z.dolly(cam, 1, F, (0, -1.55, 0.42))
    z.pop_in(z.screen_text("LIME", cam, -0.13, 0.1, 0.04, "#3fae4a"), 6, 6)
    z.pop_in(z.screen_text("WATER", cam, 0.13, 0.1, 0.04, "#2f6fd6"), 9, 6)
    z.pop_in(z.screen_text("SLIGHTLY DENSER", cam, 0, 0.42, 0.05, "#3fae4a"), tip + 6, 7)


def s08(z, F):  # Lemons seem to hold more tiny pockets of air, which helps them stay up.
    photo_studio(z, "#f3ead2")
    a = lemon(z, (0, 0, 0.0))
    a.scale = (1.4, 1.4, 1.4)
    z.spin(a, 1, F, 0.15)
    # cross-section slice of a lemon: rind ring, pith, juicy segments, air pockets
    sl = z.empty("slice", (0, -0.02, 0.24))
    sl.rotation_euler = (math.radians(90), 0, 0)
    z.cyl(0.068, 0.02, (0, 0, 0), material=z.real("#f2c21b", "glossy"), seg=48, parent=sl, name="rind")
    z.cyl(0.06, 0.022, (0, 0, 0), material=z.real("#f7efcf", "organic", amount=0.4), seg=48, parent=sl, name="pith")
    for i in range(9):
        a_ = i * 2 * math.pi / 9
        seg = z.blob(0.024, (0.03 * math.cos(a_), 0.03 * math.sin(a_), 0.012), "#f7d84a", lumpy=0.15, seed=i,
                     parent=sl, name="segment")
        seg.scale = (1.0, 0.7, 0.25)
        seg.rotation_euler = (0, 0, a_)
        z.assign(seg, z.real("#f5d33a", "organic", amount=0.5))
    import random
    rnd = random.Random(2)
    for i in range(22):
        ang = rnd.uniform(0, 2 * math.pi)
        rr = rnd.uniform(0.058, 0.066)
        b = z.ball(0.0045, (rr * math.cos(ang), rr * math.sin(ang), 0.0115), material=z.mat("#ffffff", 0.1, alpha=0.55),
                   seg=10, parent=sl, name="air")
        z.pop_in(b, z.sec(1.2) + i, 4)
    z.spin(sl, 1, F, 0.05, axis=2)
    cam, aim = z.camera((0, -0.75, 0.2), (0, 0, 0.15), lens=45)
    z.dolly(cam, 1, F, (0, -0.65, 0.19))
    z.pop_in(z.screen_text("AIR POCKETS", cam, 0, 0.42, 0.06, "#2f6fd6"), z.sec(1.2), 7)


def s09(z, F):  # So next time you mix them up, just ask a glass of water.
    scene(z)
    lemon(z, (-0.08, 0, FLOAT_Z))
    lime(z, (0.08, 0.02, BOTTOM_Z))
    p = z.Person((0.45, 0.4, 0), shirt="#f2c21b", pants="#2b2f3a", facing=-35)
    p.pose(1, "stand")
    p.pose(z.sec(0.6), "point")
    p.expression(1, "happy")
    cam, aim = z.camera((0.2, -2.2, 1.35), (0.22, 0.2, 1.12), lens=40)
    z.dolly(cam, 1, F, (0.2, -1.9, 1.3))
    z.pop_in(z.screen_text("ASK THE WATER", cam, 0, 0.42, 0.055, "#2f6fd6"), z.sec(1.4), 7)


SHOTS = [
    dict(id="s01", say="Drop a lemon and a lime into water, and something strange happens.", build=s01,
         sfx=[("whoosh", 0.2, 0.3), ("splat", 0.6, 0.6), ("splat", 0.85, 0.6)]),
    dict(id="s02", say="The lemon floats.", build=s02, sfx=[("pop", 0.2, 0.5)], hold=0.2),
    dict(id="s03", say="But the lime sinks right to the bottom.", build=s03,
         sfx=[("glug", 0.3, 0.5), ("impact", 1.6, 0.3)]),
    dict(id="s04", say="They're almost the same size. So what's going on?", build=s04,
         sfx=[("whoosh", 0.3, 0.3), ("ding", 1.8, 0.4)]),
    dict(id="s05", say="It all comes down to density. How much stuff is packed into a space.", build=s05,
         sfx=[("pop", 0.2, 0.3), ("pop", 0.6, 0.3), ("pop", 1.0, 0.3), ("ding", 2.2, 0.4)]),
    dict(id="s06", say="Anything denser than water sinks. Anything less dense floats.", build=s06,
         sfx=[("splat", 0.45, 0.6), ("impact", 1.1, 0.3), ("pop", 2.0, 0.4)]),
    dict(id="s07", say="A lime packs just a little more into the same size, so it's slightly denser than water.", build=s07,
         sfx=[("pop", 0.2, 0.3), ("tick", 1.2, 0.5), ("impact", 1.6, 0.4)]),
    dict(id="s08", say="And lemons seem to hold more tiny pockets of air, which helps them stay up.", build=s08,
         sfx=[("sizzle", 1.2, 0.3), ("ding", 2.4, 0.4)]),
    dict(id="s09", say="So next time you mix them up, just ask a glass of water.", build=s09,
         sfx=[("whoosh", 0.4, 0.3), ("ding", 1.4, 0.5)], hold=0.4),
    sub_shot("Subscribe for more crazy science facts!"),
]
