"""Why the Moon's craters are round, whatever angle the rock came from. One camera journey."""
import math, os, random, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real_common import *  # noqa
import cutlib as c  # noqa
import moonlib as m  # noqa

MUSIC = "none"
TITLE = "Why Moon craters are always round"
C0 = (0, 0, -0.42)                       # where the blast happens
BIG = dict(cx=0, cy=0, R=1.6, depth=.72, rim=.2)
HOLE = dict(cx=-.05, cy=0, R=.3, depth=.5, rim=.05)


def rock(z, h=.26, loc=(0, 0, 0), aid="moon_rock_03"):
    return ph.model(z, aid, height=h, loc=loc, on_floor=False, name="rock")


def s01(z, F):  # Almost every crater on the Moon is a near perfect circle.
    m.space(z)
    m.ground(z, m.field(80, 4, keep=2.4) + [(0, 0, 1.6)], n=560, fine=True)
    cam, aim = z.camera((2.4, -9.5, 3.2), (0, 0, 0), lens=34)
    z.key(aim, 1, location=(0, 1.5, .4)); z.key(aim, F, location=(0, 0, -.2))
    z.key(cam, 1, location=(2.6, -10.5, 2.6)); z.key(cam, F, location=(0, -4.6, 4.2))


def s02(z, F):  # But space rocks come in from every angle. So why aren't craters stretched out?
    m.space(z)
    m.ground(z, m.field(80, 4, keep=2.4) + [(0, 0, 1.6)], n=560, fine=True)
    lm = z.mat("#ffb35c", emit=2.5)
    for i, (s, e) in enumerate((((-1.7, .3, 3.6), (-.75, .1, .5)), ((.1, .9, 4.4), (.05, .2, .5)), ((1.9, .2, 2.2), (.55, 0, .5)))):
        p = rock(z, .3, s, ("moon_rock_03", "moon_rock_01", "moon_rock_05")[i])
        f0 = 4 + 9 * i
        z.key(p, 1, "LINEAR", location=s); z.key(p, F, "LINEAR", location=e)
        z.spin(p, 1, F, .4 * (-1) ** i)
        far = tuple(a + (a - b) * 1.6 for a, b in zip(s, e))
        t = z.tube([far, tuple((a + b) / 2 for a, b in zip(far, e)), e], .011, material=lm, name="path")
        no_shadow(t)
        z.grow_tube(t, f0, f0 + 24)
    cam, aim = z.camera((0, -4.6, 4.2), (0, 0, 0), lens=34)
    z.key(aim, 1, location=(0, 0, -.2)); z.key(aim, int(F * .35), location=(0, 0, 1.15)); z.key(aim, F, location=(-.5, 0, 1.0))
    z.key(cam, 1, location=(0, -4.6, 4.2)); z.key(cam, int(F * .35), location=(.8, -6.2, 2.4)); z.key(cam, F, location=(-1.3, -4.2, 1.9))


def s03(z, F):  # Each rock arrives about ten times faster than a bullet.
    m.space(z)
    m.ground(z, m.field(420, 9, area=(-16, 28), keep=.8), x=(-20, 32), y=(-9, 45), n=640)
    a, b = (-11.5, 0, 6.2), (-.5, 0, .8)
    p = rock(z, .5, a)
    z.key(p, 1, "LINEAR", location=a); z.key(p, F, "LINEAR", location=b)
    r0 = 0
    z.spin(p, 1, F, .8, axis=1)
    cam, aim = z.camera((0, 0, 0), (0, 0, 0), lens=34)
    z.key(aim, 1, "LINEAR", location=(a[0] + .15, 0, a[2] - .1)); z.key(aim, F, "LINEAR", location=(b[0] + .1, 0, b[2] - .1))
    z.key(cam, 1, "LINEAR", location=(a[0] - 1.5, -1.5, a[2] + 1.0)); z.key(cam, F, "LINEAR", location=(b[0] - .2, -1.7, b[2] + .45))


def cutaway(z, F, small=None, full=None, craters=()):
    m.space(z, sun=(-3.5, -6, 5), energy=3.6, fill=.12)
    g = m.ground(z, craters or [(4.6, 3.2, .8), (-4.4, 4.2, 1.0), (2.6, 6.5, .7), (-2.2, 7.5, .5), (-3.4, 1.6, .3)],
                 [BIG], x=(-9, 9), y=(0, 12), n=520, cut=True, small=[HOLE], fine=True)
    m.morph(g, "small", small or [(1, 0)]); m.morph(g, "full", full or [(1, 0)])
    return g


def s04(z, F):  # It punches under the surface, and stops almost instantly.
    hit, stop = int(F * .38), int(F * .55)
    cutaway(z, F, small=[(1, 0), (hit, 0), (stop, 1), (F, 1)])
    p = rock(z, .26)
    z.key(p, 1, "LINEAR", location=(-1.75, 0, 1.55)); z.key(p, hit, "LINEAR", location=(-.35, 0, .12))
    z.key(p, stop, location=C0); z.key(p, F, location=C0)
    z.key(p, 1, "LINEAR", rotation=(0, 0, 0)); z.key(p, stop, rotation=(0, 160, 40))
    m.debris(z, hit, 26, (-.15, .05, .05), (.3, 1.1), (.3, 1.0), (16, 30), seed=5, size=(.01, .03), mat=m.moon_mat(z))
    cam, aim = z.camera((-.6, -3.2, .8), (0, 0, 0), lens=34)
    z.key(aim, 1, location=(-.75, 0, .5)); z.key(aim, stop, location=(0, 0, -.3)); z.key(aim, F, location=C0)
    z.key(cam, 1, location=(-.9, -3.1, .9)); z.key(cam, stop, location=(-.1, -2.2, -.1)); z.key(cam, F, location=(0, -1.35, -.35))


def fireball(z, r=1.0, glow=2.6):
    fm = z.mat("#050200", 1.0, name="fire")
    z._mat_cache.clear()
    c.heat_glow(z, fm, [(1, glow)], scale=5.0)
    N = fm.node_tree.nodes
    N["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    for n in N:                                    # orange to yellow, no pink
        if n.type == "VALTORGB" and len(n.color_ramp.elements) == 3:
            for e, (p, col) in zip(n.color_ramp.elements, ((.36, "#8a1c00"), (.52, "#ff7000"), (.68, "#ffc338"))):
                e.position = p; e.color = (*z.rgb(col), 1)
    g = z.empty("fireball", C0)
    rr = random.Random(7)
    pts = [((0, 0, 0), .66)]
    for i in range(30):                            # billowing lobes melted into one surface
        cz = 1 - 2 * (i + .5) / 30; a = i * 2.4; s = math.sqrt(1 - cz * cz); d = rr.uniform(.6, .72)
        pts.append(((d * s * math.cos(a), d * s * math.sin(a), d * cz), rr.uniform(.17, .32)))

    def f(X, Y, Z):
        out = None
        for (px, py, pz), q in pts:
            dd = np.sqrt((X - px) ** 2 + (Y - py) ** 2 + (Z - pz) ** 2) - q
            out = dd if out is None else c.smin(out, dd, .07)
        return out + .028 * np.sin(13 * X + 2 * np.sin(6 * Z)) * np.sin(12 * Y + 1) * np.sin(14 * Z + 2 * np.sin(5 * X)) + .012 * np.sin(31 * X) * np.sin(29 * Y) * np.sin(33 * Z)
    c.surface(z, f, (-1.15,) * 3, (1.15,) * 3, 110, fm, g, "fire").scale = (r, r, r)
    z.spin(g, 1, 120, .08, axis=1)
    return g


def s05(z, F):  # All that speed has to go somewhere, so the rock explodes.
    t = int(F * .55)
    cutaway(z, F, small=[(1, 1), (F, 1)], full=[(1, 0), (t, 0), (F, .22)])
    p = rock(z, .26, C0); p.rotation_euler = (0, math.radians(160), math.radians(40))
    for o in p.children_recursive:
        if o.type == "MESH":
            for mt in o.data.materials:
                c.heat_glow(z, mt, [(1, 0.0), (int(t * .4), .25), (t, 1.8)], hot="#ff9a10", patchy=False)
    z.wobble(p, int(t * .5), t, .012, 2)
    z.key(p, t, scale=1.0); z.key(p, t + 4, scale=.001)
    fb = fireball(z, 1.0, 3.0)
    z.key(fb, 1, scale=.001); z.key(fb, t - 1, scale=.001); z.key(fb, t + 4, scale=.2); z.key(fb, F, scale=.42)
    L = z.light("POINT", (0, -.9, .1), 0, "#ff8a3a")
    for f, e in ((1, 1), (t - 1, 14), (t + 2, 130), (F, 60)):
        L.data.energy = e; L.data.keyframe_insert("energy", frame=f)
    hot = z.mat("#ff9a3c", emit=5)
    r = random.Random(2)
    for i in range(34):
        a = r.uniform(0, 2 * math.pi); d = r.uniform(.5, 1.2)
        s = z.blob(r.uniform(.008, .024), C0, "#ff9a3c", lumpy=.6, seed=i % 7, material=hot, name="spark")
        z.key(s, 1, location=C0, scale=.001); z.key(s, t, "LINEAR", location=C0, scale=1)
        z.key(s, F, location=(d * math.cos(a), -.12 - .3 * r.random(), C0[2] + d * math.sin(a)), scale=.5)
    cam, aim = z.camera((0, -1.35, -.35), C0, lens=34)
    z.key(cam, 1, location=(0, -1.35, -.35)); z.key(cam, t, location=(.12, -.95, -.32)); z.key(cam, F, location=(0, -1.9, -.2))


def s06(z, F):  # The blast pushes out equally in every direction.
    cutaway(z, F, small=[(1, 1), (int(F * .5), 0)], full=[(1, .22), (F, .62)])
    fb = fireball(z, 1.0, 2.6)
    z.key(fb, 1, scale=.42); z.key(fb, F, scale=.6)
    L = z.light("POINT", (0, -1.1, .2), 50, "#ff8a3a")
    wm = z.mat("#ffa040", emit=2.2)
    k = 0
    f = -84
    while f < F - 8:
        pts = [(math.cos(a), 0, math.sin(a)) for a in [math.radians(197 + i * (146 / 24)) for i in range(25)]]
        w = z.tube(pts, .022, material=wm, name=f"wave{k}")
        w.location = (0, -.012, C0[2])
        z.key(w, 1, scale=.001)
        z.key(w, f, "LINEAR", scale=.35); z.key(w, f + 110, "LINEAR", scale=(4.2, 1.2, 4.2))
        f += 15; k += 1
    m.debris(z, 1, 60, (0, .1, .1), (.8, 3.0), (1.0, 2.6), (30, 60), seed=8, size=(.012, .04), mat=m.moon_mat(z))
    cam, aim = z.camera((0, -1.9, -.2), C0, lens=34)
    z.key(aim, 1, location=C0); z.key(aim, F, location=(0, 0, -.45))
    z.key(cam, 1, location=(0, -1.9, -.2)); z.key(cam, F, location=(.5, -4.1, .35))


def s07(z, F):  # So the crater isn't a dent from the rock. It's the hole left by an explosion.
    e = int(F * .45)
    cutaway(z, F, full=[(1, .62), (e, 1), (F, 1)])
    fb = fireball(z, 1.0, 2.6)
    z.key(fb, 1, scale=.6); z.key(fb, int(e * .7), scale=.001)
    L = z.light("POINT", (0, -1.1, .4), 50, "#ff8a3a")
    L.data.keyframe_insert("energy", frame=1); L.data.energy = 0; L.data.keyframe_insert("energy", frame=e)
    m.debris(z, -12, 130, (0, .2, .1), (1.7, 4.8), (1.2, 3.4), (45, 85), seed=3, mat=m.moon_mat(z))
    cam, aim = z.camera((.5, -4.1, .35), (0, 0, -.45), lens=34)
    z.key(aim, 1, location=(0, 0, -.45)); z.key(aim, int(F * .5), location=(0, .3, -.1)); z.key(aim, F, location=(0, .8, -.3))
    z.key(cam, 1, location=(.5, -4.1, .35)); z.key(cam, int(F * .5), location=(-.4, -5.4, 2.3)); z.key(cam, F, location=(0, -5.6, 3.7))


def s08(z, F):  # And that hole can be ten to fifteen times wider than the rock itself.
    m.space(z)
    m.ground(z, m.field(80, 4, keep=2.4) + [(0, 0, 1.6)], n=560, fine=True)
    N = 13
    for i in range(N):
        x = -1.5 + 3.0 * i / (N - 1)
        r = ph.model(z, "moon_rock_03", width=.23, loc=(x, -.1, .24), on_floor=False)
        for o in r.children_recursive:
            no_shadow(o)
        r.rotation_euler = (0, 0, (i % 2) * math.pi)
        z.pop_in(r, 3 + int(i * F * .5 / N), 6)
    cam, aim = z.camera((0, -4.2, 4.4), (0, 0, 0), lens=34)
    z.key(aim, 1, location=(-.5, 0, 0)); z.key(aim, F, location=(.1, 0, -.1))
    z.key(cam, 1, location=(-1.2, -3.4, 3.0)); z.key(cam, F, location=(.4, -5.2, 5.4))


def s09(z, F):  # Only a rock that barely skims the ground leaves a stretched one.
    m.space(z, sun=(-7, 1.5, 4))
    g = m.ground(z, m.field(80, 6, keep=3.4), [dict(cx=0, cy=0, R=.62, depth=.3, rim=.1, sx=1.0, sy=3.1)], n=560, fine=True)
    h, e = int(F * .3), int(F * .52)
    m.morph(g, "full", [(1, 0), (h, 0), (e, 1), (F, 1)])
    p = rock(z, .34)
    z.key(p, 1, "LINEAR", location=(-.1, -4.6, .95)); z.key(p, h, "LINEAR", location=(0, -1.7, .22))
    z.key(p, e, "LINEAR", location=(0, 1.6, .25)); z.key(p, F, "LINEAR", location=(.2, 9, 1.6))
    z.spin(p, 1, F, 1.6, axis=0)
    m.debris(z, h + 3, 60, (0, .3, .1), (.8, 3.4), (.4, 1.6), (24, 46), half=True, seed=6, size=(.015, .045), mat=m.moon_mat(z))
    cam, aim = z.camera((.4, -6.4, 1.6), (0, 0, 0), lens=32)
    z.key(aim, 1, location=(0, -2, .5)); z.key(aim, F, location=(0, .1, -.05))
    z.key(cam, 1, location=(.5, -6.6, 1.5)); z.key(cam, F, location=(0, -3.9, 3.9))


SHOTS = [
    dict(id="s01", say="Almost every crater on the Moon is a near perfect circle.", build=s01),
    dict(id="s02", say="But space rocks come in from every angle. So why aren't craters stretched out?", build=s02,
         sfx=[("whoosh", .3, .5), ("whoosh", .9, .5)]),
    dict(id="s03", say="Each rock arrives about ten times faster than a bullet.", build=s03, sfx=[("riser", 1.0, .6)]),
    dict(id="s04", say="It punches under the surface, and stops almost instantly.", build=s04, sfx=[("impact", 1.2, .9), ("rock", 1.3, .9)]),
    dict(id="s05", say="All that speed has to go somewhere, so the rock explodes.", build=s05, sfx=[("impact", 1.8, 1.0), ("explosion", 1.8, 1.0)]),
    dict(id="s06", say="The blast pushes out equally in every direction.", build=s06, sfx=[("rumble", .2, .8)]),
    dict(id="s07", say="So a crater isn't a dent from the rock. It's the hole left by an explosion.", build=s07,
         sfx=[("gravel_sliding", 1.4, .9)]),
    dict(id="s08", say="And that hole can be ten to fifteen times wider than the rock itself.", build=s08,
         sfx=[("tick", .2, .5), ("tick", .8, .5), ("tick", 1.4, .5)]),
    dict(id="s09", say="Only a rock that barely skims the ground leaves a stretched one.", build=s09,
         sfx=[("whoosh", .7, .7), ("rock", 1.1, .8)], hold=.3),
    sub_shot("Subscribe for more crazy facts about space!"),
]
