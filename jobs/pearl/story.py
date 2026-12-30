"""What is inside a pearl: an intruder, walled in with layers of shell. One camera journey."""
import math, os, random, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real_common import *  # noqa
import cutlib as c  # noqa
import pearllib as p  # noqa

MUSIC = "none"
TITLE = "What's really inside a pearl"
SEA = "#2b86a6"
PC = (.02, -.03, .090)                    # the pearl in the open oyster
POD = (0, -1.25)                          # x, z of the pocket in the soft body


def rocks(z):
    ph.model(z, "coast_rocks_05", width=1.6, loc=(-1.0, 1.7, -.08), rot=(0, 0, 40))
    ph.model(z, "coast_rocks_05", width=1.1, loc=(1.05, 1.5, -.08), rot=(0, 0, 190))


def s01(z, F):  # This pearl might have something buried inside it.
    p.sea(z); rocks(z)
    ov, lid = p.oyster(z, .14, (0, 0, .075), rot=-8, opening=62, tilt=14)
    z.key(lid, 1, rotation=(-30, 0, 0)); z.key(lid, int(F * .5), rotation=(-66, 0, 0))
    z.ball(.026, PC, material=p.nacre(z), seg=64, name="pearl")
    p.motes(z, F, 60, (.6, .8, .5), (0, .1, .35), .0025)
    p.fog(z, SEA, .55, 3.0)
    cam, aim = z.camera((0, -1, .4), PC, lens=38)
    z.key(aim, 1, location=(0, 0, .13)); z.key(aim, F, location=PC)
    z.key(cam, 1, location=(.35, -1.05, .5)); z.key(cam, F, location=(PC[0] + .02, PC[1] - .15, PC[2] + .055))


def pearl_half(z, side, R=1.0, parent=None):
    return c.half(z, lambda d: tuple(R * k for k in d), 1, side, p.nacre(z), parent, "half", 48, 120)


def dead_worm(z, r=.17, parent=None, y=-.13):
    m = z.real("#7a2f28", "organic", amount=.6)
    pts = [(r * (1 - .75 * i / 15) * math.cos(i * .62), y - .015 * i / 15, r * (1 - .75 * i / 15) * math.sin(i * .62)) for i in range(16)]
    return z.tube(pts, .042, material=m, parent=parent, name="core")


def s02(z, F):  # And it's usually not a grain of sand.
    ph.hdri("brown_photostudio_02", 1.0, show=False, blur_colour="#17485c")
    z.light("AREA", (-2.5, -4, 3.5), 260, "#ffffff", 2.2); z.light("AREA", (3, 1, 2), 180, "#9fe0ff", 2)
    R = 1.0
    back = z.empty("back"); pearl_half(z, 1, R, back)
    p.rings(z, .24, R * .995, 14, back, y=-.0045)
    z.assign(z.cyl(.24, .01, (0, -.07, 0), rot=(90, 0, 0), parent=back, seg=64), z.real("#5b3a2c", "organic"))
    dead_worm(z, .17, back)
    fr = z.empty("front", (0, 0, 0)); pearl_half(z, -1, R, fr)
    c.ring(z, lambda d: d, 1, 0, 0, p.nacre(z), fr, "lid")
    fr.location = (0, -.10, 0)
    t0, t1 = int(F * .18), int(F * .62)
    z.key(fr, 1, location=(0, -.10, 0), rotation=(0, 0, 0)); z.key(fr, t0, location=(0, -.10, 0), rotation=(0, 0, 0)); z.key(fr, t1, location=(2.6, -1.4, .3), rotation=(0, 0, 80))
    cam, aim = z.camera((0, -5, 1), (0, 0, 0), lens=38)
    z.key(cam, 1, location=(.5, -5.6, 1.5)); z.key(cam, F, location=(-.15, -1.9, .15))


def flesh_scene(z, pocket=None, burrow=None, worm_cut=True):
    """Slice through shell, mantle and soft body, with the sea above. y >= 0 is solid."""
    ph.hdri("brown_photostudio_02", .8, show=False, blur_colour=SEA)
    s = z.light("SUN", (-2, -5, 5), 2.6, "#eafaff", target=(0, 0, 0)); s.data.angle = .3
    top = lambda x, y: .95 + .10 * math.sin(1.7 * x + .4 * y) + .07 * math.sin(4.3 * x + 2 * y) + .035 * math.sin(11 * x + 5 * y) + .02 * math.sin(23 * x - 7 * y)
    m1 = lambda x, y: .34 + .02 * math.sin(3 * x)
    m2 = lambda x, y: .10 + .015 * math.sin(2.2 * x + 1)
    m3 = lambda x, y: -.16 + .03 * math.sin(2.7 * x + .5)
    A = p.layer(z, "crust", top, m1, ph.material("rock_boulder_dry", .7, tint="#cbbfa9", bump=1.6))
    nm = p.nacre(z, "#f6eee2")
    B = p.layer(z, "nacre", m1, m2, nm)
    C = p.layer(z, "mantle", m2, m3, z.real("#d9735f", "organic", amount=.35))
    D = p.layer(z, "soft", m3, lambda x, y: -7.0, z.real("#eebf92", "organic", amount=.25))
    for i in range(1, 7):                      # growth lines in the shell
        zz = .10 + .24 * i / 7
        z.tube([(x, -.002, zz + .02 * math.sin(3 * x) * i / 7) for x in np.linspace(-4, 4, 40)], .0045, material=z.mat("#c9b7a4", .4), name="line")
    cm = z.real("#5f8fd8", "organic", amount=.2)
    cells = []
    for i in range(41):                        # shell-building cells, right under the shell
        x = -2.6 + 5.2 * i / 40
        if burrow and abs(x) < .16: continue
        b = z.ball(.052, (x, -.012, m2(x, 0) - .062), material=cm, seg=24, name="cell"); b.scale = (1, .8, 1.15)
        cells.append(b)
    if burrow:
        k = z.cyl(.135, 3, (0, 0, 0), seg=40, name="burrow"); k.modifiers.clear()
        p.cutter(z, (A, B, C, D), k)
        for f, zz in burrow: z.key(k, int(f), "LINEAR", location=(0, 0, zz + 1.5))
    if pocket:
        k = z.ball(pocket, (POD[0], 0, POD[1]), seg=64, name="pocket")
        p.cutter(z, (D,), k)
    return cells, cm


def s03(z, F):  # It often starts when a parasite drills through an oyster's shell.
    a, b = 1.05, -.05
    head = lambda f: (a - b) * max(0, min(1, (f - 1) / (F * .97)))
    flesh_scene(z, burrow=[(1, a - .02), (int(F * .97), b - .1), (F + 1, b - .1)])
    w = p.Worm(z, 24, .115, .075)
    w.crawl(F, head, lambda d: (0 if d > -.15 else .28 * math.sin(3.2 * (d + .15)), -.03, a - d), wig=.018)
    m = z.mat("#d9ccb4", .8); r = random.Random(3)
    for i in range(46):                        # drilled dust
        q = z.blob(r.uniform(.012, .035), (0, -.05, 1), "#d9ccb4", lumpy=.5, seed=i % 6, material=m, name="dust")
        s = r.randint(1, int(F * .8)); zz = a - head(s) + .05
        z.key(q, 1, location=(0, -.05, zz), scale=.001); z.key(q, s + 1, location=(0, -.05, zz), scale=.001); z.key(q, s + 3, scale=1, location=(0, -.08, zz + .05))
        z.key(q, s + 30, scale=.8, location=(r.uniform(-.8, .8), r.uniform(-.7, -.2), max(1.25, zz) + r.uniform(.1, .8)))
    p.motes(z, F, 40, (2, .5, 1), (0, 1, 2.2), .012)
    cam, aim = z.camera((0, -4, 1.6), (0, 0, .8), lens=36)
    z.key(aim, 1, location=(0, 0, 1.25)); z.key(aim, F, location=(0, 0, .1))
    z.key(cam, 1, location=(1.2, -4.8, 2.3)); z.key(cam, F, location=(.1, -2.3, .35))


def s04(z, F):  # It drags a few shell-building cells down into the soft body.
    a, b = .0, POD[1] + .05
    e = int(F * .8)
    ease = lambda f: .5 - .5 * math.cos(math.pi * max(0, min(1, (f - 1) / e)))
    keys = [(f, a + (b - a) * ease(f) - .1) for f in range(1, F + 4, 3)]
    cells, cm = flesh_scene(z, burrow=keys)
    w = p.Worm(z, 24, .115, .075)
    w.crawl(F, lambda f: (a - b) * ease(f), lambda d: (.03 * math.sin(4 * d), -.03, a - d), wig=.015)
    for i in range(7):                         # torn-off cells ride along
        ang = i * 6.283 / 7
        q = z.ball(.052, (0, 0, 0), material=cm, seg=24, name="rider")
        ox, lag = .125 * math.cos(ang), .06 + .045 * i
        for f in range(1, F + 4, 3):
            d = (a - b) * max(0, ease(f) - lag * .35)
            z.key(q, f, "LINEAR", location=(ox + .01 * math.sin(f * .3 + i), -.13 - .02 * math.sin(ang), a - d - .02 + lag * .4))
    cam, aim = z.camera((0, -2.3, .3), (0, 0, 0), lens=36)
    z.key(aim, 1, location=(0, 0, .1)); z.key(aim, F, location=(0, 0, POD[1] + .12))
    z.key(cam, 1, location=(.1, -2.4, .4)); z.key(cam, F, location=(-.15, -2.2, POD[1] + .25))


def coil(z, k=1.0, loc=(0, -.05, POD[1])):
    g = z.empty("coil", loc)
    m = z.real("#c4473c", "organic", amount=.5); band = z.real("#8f2a28", "organic", amount=.5)
    for i in range(26):
        t = i / 25; r = .19 * (1 - .8 * t); a = 5.6 * t * 1.35
        z.ball(.072 * (1 - .45 * abs(t - .45)), (r * math.cos(a), -.05 * t, r * math.sin(a)), material=m if i % 3 else band, seg=24, parent=g, name="seg")
    g.scale = (k,) * 3
    return g


def sphere_pts(n):
    out = []
    for i in range(n * 2):
        y = 1 - 2 * (i + .5) / (2 * n); s = math.sqrt(1 - y * y); a = 2.39996 * i
        if y > .02: out.append((s * math.cos(a), y, s * math.sin(a)))
    return out


def s05(z, F):  # There, those cells multiply, and wrap around the intruder like a bag.
    cells, cm = flesh_scene(z, pocket=.50)
    g = coil(z); z.key(g, 1, rotation=(0, 0, 0)); z.key(g, int(F * .5), rotation=(0, 35, 0)); z.key(g, F, rotation=(0, 45, 0))
    ring = [(math.cos(i * 6.283 / 30), .0, math.sin(i * 6.283 / 30)) for i in range(30)]
    pts = ring + sphere_pts(95)
    for i, d in enumerate(pts):                # spread from the top round to the bottom
        o = (POD[0] + .47 * d[0], .47 * d[1], POD[1] + .47 * d[2])
        q = z.ball(.056, o, material=cm, seg=20, name="sac")
        t = 1 + int(F * .72 * (math.acos(max(-1, min(1, d[2]))) / math.pi) ** .9)
        if t > 3: z.pop_in(q, t, 9)
    z.light("POINT", (0, -1.2, POD[1] + .5), 14, "#fff0e0").data.shadow_soft_size = .4
    cam, aim = z.camera((0, -2.2, POD[1]), (0, 0, POD[1]), lens=36)
    z.key(cam, 1, location=(-.15, -2.2, POD[1] + .25)); z.key(cam, F, location=(.3, -1.75, POD[1] + .05))


def s06(z, F):  # Then they do the only job they know. They build shell, layer after layer.
    cells, cm = flesh_scene(z, pocket=.50)
    ring = [(math.cos(i * 6.283 / 30), .0, math.sin(i * 6.283 / 30)) for i in range(30)]
    for i, d in enumerate(ring + sphere_pts(95)):
        z.ball(.056, (POD[0] + .47 * d[0], .47 * d[1], POD[1] + .47 * d[2]), material=cm, seg=20, name="sac")
    pv = z.empty("pearl", (0, .06, POD[1]))
    p.rings(z, .10, .405, 13, pv, y=-.006, f0=int(F * .16), step=max(3, int(F * .7 / 13)), dur=14)
    g = coil(z, 1.0, (0, -.06, POD[1])); g.rotation_euler = (0, math.radians(45), 0)
    z.key(g, 1, scale=1.0); z.key(g, int(F * .45), scale=.55); z.key(g, F, scale=.5)
    z.light("POINT", (-.4, -1.3, POD[1] + .5), 14, "#fff0e0").data.shadow_soft_size = .4
    cam, aim = z.camera((0, -2, POD[1]), (0, 0, POD[1]), lens=36)
    z.key(aim, 1, location=(0, 0, POD[1])); z.key(aim, int(F * .6), location=(0, 0, POD[1])); z.key(aim, F, location=(.27, 0, POD[1] + .1))
    z.key(cam, 1, location=(.3, -1.75, POD[1] + .05)); z.key(cam, int(F * .6), location=(-.1, -1.65, POD[1] + .1)); z.key(cam, F, location=(.27, -.62, POD[1] + .1))


def tablets(z, F, rows=9, falling=True):
    """Nacre seen up close: flat mineral tablets stacked like bricks."""
    ph.hdri("brown_photostudio_02", .9, show=False, blur_colour="#dfeef2")
    z.light("AREA", (-3, -5, 5), 330, "#fff4ea", 2.5); z.light("AREA", (4, -2, 1), 120, "#bfe9ff", 2)
    r = random.Random(6)
    mats = [p.nacre(z, k, rough=.12) for k in ("#f7ece0", "#f0e2e4", "#e6efe4", "#e4e6f3")]
    glue = z.real("#b98a63", "organic", amount=.3)
    H = .34
    for j in range(rows):
        zz = (j - rows / 2) * H
        z.box((13, 6, .05), (0, 3, zz - H / 2), material=glue, bevel=0, name="glue")
        for i in range(-5, 6):
            for k in range(3):
                x = i * 1.02 + (.5 if (j + k) % 2 else 0) + r.uniform(-.06, .06)
                b = z.box((.98, .98, H - .055), (x, .5 + k * 1.0 + r.uniform(-.05, .05), zz), material=mats[r.randrange(4)], bevel=.045, name="tablet")
                b.rotation_euler = (0, 0, r.uniform(-.05, .05))
                if falling and j >= rows - 3:      # new layers settling on top
                    t = int((j - rows + 3) * F * .22) + r.randint(0, 14)
                    loc = tuple(b.location)
                    t = max(2, t); up = (loc[0], loc[1], loc[2] + .55)
                    z.key(b, 1, location=up, scale=.001); z.key(b, t, location=up, scale=.001); z.key(b, t + 9, location=up, scale=1); z.key(b, t + 27, location=loc)
    return (rows - 1 - rows / 2) * H + H / 2


def s07(z, F):  # Each layer is far thinner than a hair, and a pearl has thousands of them.
    top = tablets(z, F)
    cam, aim = z.camera((0, -6, 0), (0, 0, 0), lens=34)
    z.key(aim, 1, location=(0, 0, 0)); z.key(aim, F, location=(.2, .5, .75))
    z.key(cam, 1, location=(-.4, -2.0, -.4)); z.key(cam, int(F * .55), location=(-1.4, -5.4, 1.9)); z.key(cam, F, location=(.5, -4.0, 1.7))


def s08(z, F):  # Light bounces between those layers, and that's what makes a pearl glow.
    top = tablets(z, F, falling=False)
    cols = ("#ff5f7a", "#ffc23c", "#4fd68a", "#4aa8ff", "#b57bff")
    for i, k in enumerate(cols):
        m = z.mat(k, emit=1.1, name="ray"); wm = z.mat("#fff7dc", emit=5, name="sun")
        x = -1.3 + .16 * i; d = .34 * i
        hitz = top - d
        s0 = 3 + 5 * i; run = int(F * .28)
        y = -.03
        a = z.tube([(x - 1.4 - .55 * d, y - .3, top + 2.4), (x - .55 * d * .5, y - .06, top + .02), (x + .05, y, hitz)], .016, material=wm, name="ray_in")
        b = z.tube([(x + .05, y, hitz), (x + .1 + .55 * d, y - .06, top + .02), (x + 1.6 + .55 * d + .12 * i, y - .3, top + 2.4)], .022, material=m, name="ray_out")
        for t in (a, b): no_shadow(t)
        z.grow_tube(a, s0, s0 + run); z.show_at(b, s0 + run); z.grow_tube(b, s0 + run, s0 + 2 * run)
    pv = z.ball(.62, (.75, .7, top + .60), material=p.nacre(z), seg=96, name="pearl")
    z.key(pv, 1, location=(.75, .7, top + 3.8)); z.key(pv, int(F * .45), location=(.75, .7, top + 3.8)); z.key(pv, int(F * .72), location=(.75, .7, top + .62))
    cam, aim = z.camera((0, -5, 1.5), (0, 0, 1), lens=34)
    z.key(aim, 1, location=(-.6, 0, top - .3)); z.key(aim, F, location=(.6, .5, top + .55))
    z.key(cam, 1, location=(-.4, -4.0, top + .6)); z.key(cam, F, location=(.2, -3.7, top + 1.2))


def s09(z, F):  # But in the wild, you might open hundreds of oysters to find just one.
    p.sea(z)
    R = .14
    src, lid = p.oyster(z, R, (0, 0, 0), opening=0)
    parts = [(o, o.parent is lid) for o in list(src.children) + list(lid.children) if o.type == "MESH"]
    r = random.Random(5)
    import bpy
    for ix in range(-6, 7):
        for iy in range(-3, 15):
            x, y = ix * .33 + (.165 if iy % 2 else 0), iy * .33
            hero = ix == 0 and iy == 0
            pv = z.empty("oy", (x + (0 if hero else r.uniform(-.03, .03)), y + (0 if hero else r.uniform(-.03, .03)), .05))
            pv.rotation_euler = (math.radians(12), 0, math.radians(-8 if hero else r.uniform(-25, 25)))
            k = 1 if hero else r.uniform(.85, 1.05); pv.scale = (k,) * 3
            ld = z.empty("ld", (0, .98 * R, 0), pv)
            for o, isl in parts:
                n = bpy.data.objects.new("i", o.data); z._link(n); n.parent = ld if isl else pv
                n.location = o.location
            t = int(F * .10 + (math.hypot(x, y) if False else (4.6 - y) / 5.6) * F * .42) + r.randint(0, 6)
            z.key(ld, 1, rotation=(0, 0, 0)); z.key(ld, max(2, t), rotation=(0, 0, 0)); z.key(ld, max(2, t) + 13, rotation=(-r.uniform(58, 72), 0, 0))
    for o, _ in parts: o.hide_render = True
    z.ball(.026, (.01, -.03, .066), material=p.nacre(z), seg=64, name="pearl")
    p.motes(z, F, 60, (1.2, 1.6, .5), (0, .8, .5), .004)
    p.fog(z, SEA, .8, 4.6)
    cam, aim = z.camera((0, -2, 1.5), (0, 0, 0), lens=36)
    z.key(aim, 1, location=(0, 1.9, .05)); z.key(aim, int(F * .5), location=(0, .7, .05)); z.key(aim, F, location=(.01, -.02, .068))
    z.key(cam, 1, location=(.1, -.55, 1.75)); z.key(cam, int(F * .5), location=(.05, -.95, 1.35)); z.key(cam, F, location=(.02, -.32, .30))


SHOTS = [
    dict(id="s01", say="This pearl might have something buried inside it.", build=s01, sfx=[("bubble", .3, .6)]),
    dict(id="s02", say="And no, it's usually not a grain of sand.", build=s02, sfx=[("rock", .5, .6)]),
    dict(id="s03", say="It can start when a parasite drills through an oyster's shell.", build=s03, sfx=[("rock", .7, .6), ("rock", 1.7, .6)]),
    dict(id="s04", say="It drags a few shell-building cells down into the soft body.", build=s04, sfx=[("whoosh", .6, .5)]),
    dict(id="s05", say="There, those cells multiply, and wrap around the intruder like a bag.", build=s05, sfx=[("pop", .8, .5), ("pop", 1.6, .5), ("pop", 2.4, .5)]),
    dict(id="s06", say="Then they do the only job they know. They build shell, layer after layer.", build=s06, sfx=[("tick", 1.0, .5), ("tick", 1.8, .5), ("tick", 2.6, .5)]),
    dict(id="s07", say="Each layer is far thinner than a hair, and a pearl can have thousands of them.", build=s07, sfx=[("click", 1.2, .5), ("click", 2.1, .5)]),
    dict(id="s08", say="Light bounces between those layers, and that's what makes a pearl glow.", build=s08, sfx=[("riser", 1.4, .5)]),
    dict(id="s09", say="But in the wild, you might open hundreds of oysters to find just one.", build=s09, sfx=[("whoosh", .4, .5), ("ding", 3.2, .5)], hold=.3),
    sub_shot("Subscribe for more crazy ocean facts!"),
]
