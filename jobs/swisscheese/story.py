"""Why Swiss cheese has holes: specks of hay. One camera journey."""
import math, os, random, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real_common import *  # noqa
import cutlib as c  # noqa
import cheeselib as ch  # noqa

MUSIC = "none"
TITLE = "Why Swiss cheese has holes"
BT = .038                                 # top of the cutting board
# hole centres in wedge space (tip at origin, opening to +X). The cut faces are at +-28 degrees.
HOLES = [(.125, -.062, .066, .030), (.06, -.036, .095, .015), (.185, -.095, .095, .019), (.19, -.098, .033, .016), (.07, -.034, .034, .014),
         (.1, .05, .06, .022), (.16, .08, .09, .02), (.14, 0, .13, .016), (.2, .03, .128, .013), (.09, -.045, .128, .010), (.155, -.085, .012, .011),
         (.215, -.112, .066, .010), (.024, -.011, .062, .008)]


def slice_(z, tilt=0, holes=HOLES, loc=(0, 0, BT), rot=62):
    """The wedge on its board, with one cut face looking at the camera (-Y)."""
    piv = z.empty("cheese", loc)
    piv.rotation_euler = (0, 0, math.radians(28 - tilt))
    w = ch.wedge(z, parent=piv)
    w.location = (-.12, .0, 0)
    cu = ch.carve(z, w, [(x - .12, y, zz, r) for x, y, zz, r in holes], parent=piv)
    return piv, w, cu


def board(z):
    ph.model(z, "wooden_cutting_board", width=.46, loc=(0, 0, 0))


def face_pt(x, y, zz):
    """wedge space -> world, for the default slice_()."""
    a = math.radians(28); x -= .12
    return (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), zz + BT)


HERO = face_pt(*HOLES[0][:3])


def s01(z, F):  # The holes in Swiss cheese are there because of dirt.
    kitchen(z, floor=None, wall_tint="#cfe0e6")
    ph.texture_floor(z, "wood_table_worn", 6, repeat=1.2, z_=0)
    board(z); slice_(z)
    cam, aim = z.camera((0, -.8, .4), HERO, lens=40)
    z.key(aim, 1, location=(0, 0, .09)); z.key(aim, F, location=HERO)
    z.key(cam, 1, location=(.34, -.72, .40)); z.key(cam, F, location=(HERO[0], HERO[1] - .16, HERO[2] + .008))


def cave(z, S, depth, colour="#f3bd42"):
    """Solid cheese (front face at y=0) with smoothly joined round holes."""
    def f(X, Y, Z):
        u = None
        for x, y, zz, q in S:
            d = np.sqrt((X - x) ** 2 + (Y - y) ** 2 + (Z - zz) ** 2) - q
            u = d if u is None else c.smin(u, d, .07)
        return -c.smin(u, Y - .0, .05) + .004 * np.sin(23 * X) * np.sin(21 * Y) * np.sin(25 * Z)
    m = ch.cheese_mat(z, colour); m.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = .5
    c.surface(z, f, (-2.6, -.3, -3.4), (2.6, depth, 3.4), 170, m, None, "cave")


def s02(z, F):  # Fly inside one, and the walls are smooth, like a frozen bubble.
    ph.hdri("brown_photostudio_02", 1.3, show=False, blur_colour="#d9ecf2")
    S = [(0, .25, 0, 1.0), (.35, 1.75, .1, .88), (-.25, 2.95, -.05, .75), (1.25, .55, -.75, .42), (-1.2, .5, .75, .5), (-1.15, .2, -.9, .3),
         (1.2, .05, 1.0, .3), (1.3, 2.1, .65, .4), (-.65, 2.0, .6, .36), (.75, 1.0, .8, .22), (-.75, .9, -.7, .24)]
    cave(z, S, 4.4)
    for p, e in (((-.5, -.1, .6), 16), ((.75, 1.6, .5), 10), ((-.1, 2.5, .3), 9)):
        L = z.light("POINT", p, e, "#ffe2ae"); L.data.shadow_soft_size = .25
    hm = ch.straw_mat(z, "#7c5a1e")
    h = ch.hay(z, .30, .013, 3, (-.3, 3.35, -.1), hm); h.rotation_euler = (.2, .5, .3)
    cam, aim = z.camera((0, -2.6, .1), (0, .3, 0), lens=30)
    z.key(aim, 1, location=(0, 1, 0)); z.key(aim, int(F * .5), location=(.3, 2.2, .05)); z.key(aim, F, location=(-.3, 3.4, -.1))
    z.key(cam, 1, location=(0, -2.4, .1)); z.key(cam, int(F * .5), location=(.08, .05, .05)); z.key(cam, F, location=(.12, 1.95, .02))


def s03(z, F):  # It starts in the barn, where tiny specks of hay fall into the fresh milk.
    ph.hdri("hayloft", 2.2, rotate=40)
    z.light("AREA", (1.2, -1.2, 2.4), 75, "#ffe9c4", 1.0, target=(0, 0, .3)); z.light("AREA", (-1.6, .8, 2.0), 45, "#ffffff", 1.2, target=(0, 0, .3))
    ph.texture_floor(z, "weathered_brown_planks", 12, repeat=.6)
    ph.model(z, "wooden_bucket_02", height=.35, loc=(0, 0, 0))
    mz = .27
    mm = ch.milk_mat(z)
    z.cyl(.262, .02, (0, 0, mz - .01), material=mm, seg=96, name="milk")
    hm = ch.straw_mat(z)
    r = random.Random(4)
    for i in range(110):                       # loose hay on the floor
        a, d = r.uniform(0, 6.3), r.uniform(.36, 1.3)
        t = ch.hay(z, r.uniform(.08, .2), .0016, i, (d * math.cos(a), d * math.sin(a), .006 + .01 * r.random()), hm)
        t.rotation_euler = (0, r.uniform(-.06, .06), r.uniform(0, 6.3))
    hit = int(F * .62)
    hero = ch.hay(z, .085, .0026, 7, (0, 0, 0), hm)
    z.key(hero, 1, "LINEAR", location=(.03, -.02, 1.0), rotation=(0, 20, 0)); z.key(hero, hit, "LINEAR", location=(0, -.03, mz + .003), rotation=(300, 180, 160))
    z.key(hero, F, location=(.006, -.034, mz + .001), rotation=(360, 180, 175))
    for i in range(34):
        x, y = r.uniform(-.2, .2), r.uniform(-.2, .2)
        if math.hypot(x, y) > .22: continue
        t = ch.hay(z, r.uniform(.012, .035), .0010, 40 + i, (x, y, 1), hm)
        f1 = r.randint(8, F - 4); rot = [r.uniform(0, 360) for _ in range(3)]
        z.key(t, 1, "LINEAR", location=(x, y, mz + .015 * f1 ** 1.0), rotation=rot)
        z.key(t, f1, "LINEAR", location=(x, y, mz + .001), rotation=(rot[0] + 200, 0, rot[2] + 150))
    ch.ripples(z, (0, -.03, mz), hit, .16, mm)
    cam, aim = z.camera((0, -1, 1.2), (0, 0, .8), lens=38)
    z.key(aim, 1, "LINEAR", location=(.03, 0, .93)); z.key(aim, int(hit * .8), location=(0, 0, .36)); z.key(aim, F, location=(0, -.032, mz))
    z.key(cam, 1, location=(.05, -.75, 1.10)); z.key(cam, int(hit * .8), location=(.05, -.80, .92)); z.key(cam, F, location=(0, -.25, .47))


def s04(z, F):  # And every speck hides tiny pockets of air.
    ph.hdri("brown_photostudio_02", 1.25, show=False, blur_colour="#f3ead6")
    r = random.Random(2)
    mm = ch.milk_mat(z)
    for i in range(46):                        # fat droplets floating in the milk
        x, zz = r.uniform(-3, 3), r.uniform(-4, 4)
        if abs(x) < 1.1 and abs(zz) < 1.1: continue
        b = z.ball(r.uniform(.05, .2), (x, r.uniform(.2, 5), zz), material=mm, seg=24)
        z.key(b, 1, "LINEAR", location=tuple(b.location)); z.key(b, F, "LINEAR", location=(x + .15, b.location.y, zz + .25))
    piv = z.empty("stem", (0, 0, 0))
    hm = ch.straw_mat(z, "#c79a3e"); inner = ch.straw_mat(z, "#e3c67c")
    st = z.cyl(.8, 4.2, (0, 2.1, 0), material=hm, seg=96, rot=(90, 0, 0), parent=piv, name="stem")
    chans = [(0, 0, .26)] + [(.52 * math.cos(k * math.pi / 4.5), .52 * math.sin(k * math.pi / 4.5), .135) for k in range(9)]
    col = bpy_col()
    for i, (x, zz, q) in enumerate(chans):
        k = z.cyl(q, 3.4, (x, 1.4, zz), material=inner, seg=40, rot=(90, 0, 0), name="chan", parent=piv)
        k.modifiers.clear(); k.hide_render = True
        __import__("bpy").context.scene.collection.objects.unlink(k); col.objects.link(k)
    st.modifiers.clear()
    for pl in st.data.polygons:
        if abs(pl.normal.z) > .9: pl.use_smooth = False
    b = st.modifiers.new("ch", "BOOLEAN"); b.operand_type = "COLLECTION"; b.collection = col; b.solver = "EXACT"; b.material_mode = "TRANSFER"
    for i in range(26):                        # ribs along the stem
        a = i * 2 * math.pi / 26
        z.tube([(.8 * math.cos(a), .02, .8 * math.sin(a)), (.8 * math.cos(a), 2, .8 * math.sin(a)), (.8 * math.cos(a), 4.2, .8 * math.sin(a))], .035, material=hm, parent=piv)
    air = ch.bubble_mat(z)
    for i, (x, zz, q) in enumerate(chans):
        bb = no_shadow(z.ball(q * .93, (x, .16 + .1 * (i % 3), zz), material=air, seg=40, parent=piv, name="air"))
        z.key(bb, 1, scale=.55); z.key(bb, int(F * .3) + 2 * i, scale=.55); z.key(bb, int(F * .3) + 2 * i + 14, scale=1)
    z.key(piv, 1, rotation=(0, 0, 38)); z.key(piv, int(F * .55), rotation=(4, 0, 6)); z.key(piv, F, rotation=(0, 0, 0))
    z.light("AREA", (1.5, -4, 2.5), 160, "#fff4dc", 2)
    cam, aim = z.camera((0, -6, .5), (0, 0, 0), lens=38)
    z.key(aim, 1, location=(0, .8, 0)); z.key(aim, F, location=(0, 0, 0))
    z.key(cam, 1, location=(-.6, -6.2, .9)); z.key(cam, F, location=(0, -1.7, 0))


def bpy_col():
    import bpy
    k = bpy.data.collections.new("cut"); bpy.context.scene.collection.children.link(k)
    return k


def s05(z, F):  # Then the milk becomes cheese, and bacteria inside it start making gas.
    ph.hdri("brown_photostudio_02", 1.1, show=False, blur_colour="#e2ab45")
    r = random.Random(11)
    cave(z, [(0, .5, 0, 1.0), (.1, 1.7, .05, .95), (-.05, 2.9, 0, .9), (1.3, .5, 1.1, .5), (-1.35, .35, -1.0, .55), (-1.25, .5, 1.05, .42), (1.35, .3, -.95, .4), (.15, .25, 1.75, .45),
             (-.1, .3, -1.75, .5), (-.95, 1.75, .55, .38), (1.0, 1.8, -.55, .4), (-.75, 2.9, -.6, .35), (-1.9, .1, .2, .3), (1.95, .15, .15, .33), (.9, .1, 2.1, .3), (-1.1, .1, 2.0, .36), (1.2, .1, -2.0, .4), (-1.3, .1, -2.1, .3)], 4.6, "#f3cf72")
    bm = z.real("#7f6bd6", "organic", amount=.4)
    air = ch.bubble_mat(z)
    spots = [(-.48, 1.0, .35), (.5, 1.25, -.05), (-.35, 1.6, -.45), (.25, 2.0, .5), (.05, 2.6, -.15), (-.55, 2.7, .3), (.55, 3.1, .3)]
    for i, p in enumerate(spots):
        g = z.empty("germ", p)
        cp = z.capsule(.11, .30, (0, 0, 0), material=bm, parent=g, name="bact")
        a0 = (r.uniform(-30, 30), r.uniform(30, 150), r.uniform(-40, 40))
        for k in range(0, F + 8, 8):
            z.key(g, 1 + k, rotation=(a0[0] + 9 * math.sin(k * .3 + i), a0[1] + 8 * math.cos(k * .25 + i), a0[2]))
        z.pop_in(g, 2 + 3 * i, 9)
        for k in range(5):
            q = r.uniform(.045, .10); s = int(F * .34) + 8 * k + 3 * i
            b = no_shadow(z.ball(q, p, material=air, seg=24, name="gas"))
            e = (p[0] * (.5 + .4 * r.random()) + r.uniform(-.2, .2), p[1] - r.uniform(.2, .5), p[2] + r.uniform(.25, .55))
            z.key(b, 1, scale=.001, location=p); z.key(b, s, scale=.001, location=p); z.key(b, s + 26, scale=1.15, location=e); z.key(b, s + 70, scale=1.3, location=(e[0], e[1], e[2] + .4))
    z.light("AREA", (.8, -3, 2.2), 90, "#fff1d0", 2); L = z.light("POINT", (0, 2.2, .1), 22, "#ffe0a0"); L.data.shadow_soft_size = .3
    cam, aim = z.camera((0, -3, 0), (0, 1.5, 0), lens=32)
    z.key(aim, 1, location=(0, 1.5, 0)); z.key(aim, F, location=(.05, 2.4, 0))
    z.key(cam, 1, location=(0, -2.9, .1)); z.key(cam, F, location=(.05, -.45, 0))


def s06(z, F):  # That gas needs somewhere to go, so it fills the air pockets in the hay.
    ph.hdri("brown_photostudio_02", 1.1, show=False, blur_colour="#d9ecf2")
    b = ch.block(z, (9, 3, 9), (0, 1.5, 0))
    k, = ch.carve(z, b, [(0, .12, 0, 1.0)], seg=72)
    t0 = int(F * .3)
    ch.grow(z, k, [(1, .13), (t0, .16), (F, .92)])
    hm = ch.straw_mat(z, "#8a6420")
    h = ch.hay(z, .62, .035, 3, (0, -.02, 0), hm); h.rotation_euler = (0, .5, 0)
    z.key(h, 1, location=(0, -.02, 0)); z.key(h, t0, location=(0, -.02, 0)); z.key(h, F, location=(.12, .62, -.56), rotation=(0, 12, 0))
    air = ch.bubble_mat(z)
    r = random.Random(8)
    for i in range(44):                        # gas drifting in from every side
        a = r.uniform(0, 6.283); d = r.uniform(1.1, 2.6)
        s = r.randint(-20, int(F * .75))
        q = no_shadow(z.ball(r.uniform(.035, .075), (0, 0, 0), material=air, seg=20, name="gas"))
        p0 = (d * math.cos(a), -.05, d * math.sin(a)); p1 = (.25 * math.cos(a), -.04, .25 * math.sin(a))
        z.key(q, 1, scale=.001, location=p0); z.key(q, max(2, s), scale=.001, location=p0); z.key(q, max(2, s) + 8, scale=1)
        z.key(q, max(2, s) + 38, location=p1, scale=.8); z.key(q, max(2, s) + 42, scale=.001)
    z.light("AREA", (-2.5, -4, 4), 260, "#fff1d6", 2)
    cam, aim = z.camera((0, -2.2, .1), (0, 0, 0), lens=36)
    z.key(cam, 1, location=(.15, -2.3, .15)); z.key(cam, F, location=(-.35, -4.0, .4))


def wheel_cut(z):
    """A whole wheel with a big slice taken out: two cut faces, in the ripening cellar."""


def s07(z, F):  # Over about four months, each bubble stretches the soft cheese wide open.
    ph.hdri("brown_photostudio_02", 1.1, show=False, blur_colour="#d9ecf2")
    ph.texture_floor(z, "wood_table_worn", 6, repeat=1.2)
    kitchen_wall(z)
    board(z)
    piv, w, cu = slice_(z)
    r = random.Random(5)
    for i, k in enumerate(cu):
        s = 0 if i == 0 else r.randint(2, int(F * .3))
        ch.grow(z, k, [(1, .35 if i == 0 else .02), (s + 1, .35 if i == 0 else .02), (min(F - 2, s + int(F * .6)), 1)])
    cam, aim = z.camera((0, -.3, .2), HERO, lens=40)
    z.key(aim, 1, location=HERO); z.key(aim, F, location=(0, 0, .098))
    z.key(cam, 1, location=(HERO[0], HERO[1] - .17, HERO[2] + .02)); z.key(cam, F, location=(-.12, -.66, .27))


def kitchen_wall(z):
    w = z.box((12, 0.1, 6), (0, 1.6, 3), bevel=0, name="back_wall")
    z.assign(w, ph.material("painted_plaster_wall", 1.5, tint="#cfe0e6"))


def s08(z, F):  # But modern milking got so clean that the holes began to disappear.
    ph.hdri("brown_photostudio_02", 1.1, show=False, blur_colour="#d9ecf2")
    ph.texture_floor(z, "wood_table_worn", 6, repeat=1.2)
    kitchen_wall(z); board(z)
    piv, w, cu = slice_(z)
    for i, k in enumerate(cu):
        s = int(F * .38) + 3 * ((i * 5) % 13)
        ch.grow(z, k, [(1, 1), (s, 1), (s + 14, .002)])
    cam, aim = z.camera((-.12, -.66, .27), (0, 0, .098), lens=40)
    z.key(cam, 1, location=(-.12, -.66, .27)); z.key(cam, int(F * .5), location=(.10, -.56, .25)); z.key(cam, F, location=(.16, -.44, .20))


def s09(z, F):  # The fix? Scientists just add a tiny pinch of hay dust back in.
    c.grid_room(z, y=1.1, step=.25)
    mm = ch.milk_mat(z); g = glass_mat(z, alpha=.14)
    X, H = -.125, .19
    no_shadow(z.cyl(.085, .235, (X, 0, .1185), material=g, seg=64, name="beaker"))
    z.cyl(.080, H, (X, 0, .004 + H / 2), material=mm, seg=64, name="milk")
    piv, w, cu = slice_(z, loc=(.13, .06, 0))
    piv.scale = (.78,) * 3
    t0 = int(F * .5)
    for i, k in enumerate(cu):
        s = t0 + 2 * ((i * 5) % 13)
        ch.grow(z, k, [(1, .002), (s, .002), (s + 14, 1)])
    hm = ch.straw_mat(z)
    r = random.Random(9)
    for i in range(70):
        a, d = r.uniform(0, 6.3), .062 * math.sqrt(r.random())
        x, y = X + d * math.cos(a), d * math.sin(a)
        t = ch.hay(z, r.uniform(.007, .018), .0010, i, (x, y, .6), hm)
        f0 = r.randint(-20, int(F * .5)); rot = [r.uniform(0, 360) for _ in range(3)]
        z.key(t, f0, "LINEAR", location=(X + (x - X) * .4, y * .4, .52), rotation=rot)
        z.key(t, f0 + 22, "LINEAR", location=(x, y, H + .006), rotation=(rot[0] + 160, 0, rot[2]))
        if f0 > 1:
            t.scale = (.001,) * 3; z.key(t, f0 - 1, scale=.001); z.key(t, f0, scale=1)
    cam, aim = z.camera((0, -1, .3), (0, 0, .12), lens=46)
    z.key(aim, 1, location=(X, 0, .24)); z.key(aim, int(F * .45), location=(-.02, 0, .16)); z.key(aim, F, location=(.125, 0, .07))
    z.key(cam, 1, location=(X, -.66, .42)); z.key(cam, int(F * .45), location=(-.04, -.95, .36)); z.key(cam, F, location=(.09, -.78, .22))


SHOTS = [
    dict(id="s01", say="The holes in Swiss cheese are there because of dirt.", build=s01),
    dict(id="s02", say="Fly inside one, and the walls are smooth, like a frozen bubble.", build=s02, sfx=[("whoosh", .5, .6)]),
    dict(id="s03", say="It starts in the barn, where tiny specks of hay fall into the fresh milk.", build=s03, sfx=[("drip", 2.4, .8)]),
    dict(id="s04", say="And every speck hides little pockets of air.", build=s04, sfx=[("pop", .9, .5), ("pop", 1.3, .5)]),
    dict(id="s05", say="Then the milk becomes cheese, and bacteria inside it start making gas.", build=s05, sfx=[("bubble", 1.4, .8)]),
    dict(id="s06", say="That gas needs somewhere to go, so it fills the pockets in the hay.", build=s06, sfx=[("riser", 1.6, .5)]),
    dict(id="s07", say="Over about four months, each bubble stretches the soft cheese wide open.", build=s07, sfx=[("pop", 1.0, .5), ("pop", 1.6, .5), ("pop", 2.2, .5)]),
    dict(id="s08", say="But modern milking got so clean, the holes began to disappear.", build=s08, sfx=[("tick", 1.6, .5), ("tick", 2.0, .5), ("tick", 2.4, .5)]),
    dict(id="s09", say="The fix? Scientists found you can just add a tiny pinch of hay dust.", build=s09, sfx=[("pop", 2.2, .5), ("ding", 2.9, .5)], hold=.3),
    sub_shot("Subscribe for more crazy food facts!"),
]
