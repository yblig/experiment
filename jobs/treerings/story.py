"""Why trees have rings, and what they remember. One camera journey into the wood."""
import math, os, random, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real_common import *  # noqa
import woodlib as w  # noqa

MUSIC = "none"
TITLE = "Why trees have rings"
R, H = .5, .62


def forest(z, dress=True):
    ph.hdri("forest_slope", 1.1, rotate=30)
    fl = z.floor("#888888", 24)
    z.assign(fl, ph.material("forrest_ground_01", .8, tint="#a89a80"))
    for i, (x, y, h) in enumerate(((-1.6, 2.6, .7), (-.6, 3.2, .8), (.7, 2.5, .7), (1.7, 3.0, .8), (2.4, 2.2, .7), (-2.5, 3.3, .9), (0, 4.6, 1.0), (1.4, 5, 1.0), (-1.4, 5.2, 1.0))):
        ph.model(z, "fern_02", height=h, loc=(x, y, 0), rot=(0, 0, 77 * i))
    ph.model(z, "rock_moss_set_01", height=.6, loc=(-.3, 7.0, -.1))
    z.light("AREA", (-1.6, -1.6, 2.6), 60, "#fff0d8", 1.0, target=(0, 0, .5))
    if dress:
        for x, y, h, a in ((-1.05, .35, .55, 0), (1.05, .5, .6, 70), (.95, -.45, .34, 140), (-.8, -.75, .3, 200), (.1, 1.5, .6, 260)):
            ph.model(z, "fern_02", height=h, loc=(x, y, 0), rot=(0, 0, a))
        ph.model(z, "dead_tree_trunk_02", height=.35, loc=(-1.5, 1.9, 0), rot=(0, 0, 25))


def stump(z, **k):
    p, b = w.trunk(z, R, H, **k)
    p.location = (0, 0, H)
    return p, b


def s01(z, F):  # This tree has been keeping a secret diary.
    forest(z); stump(z)
    cam, aim = z.camera((1.0, -3.0, 1.0), (0, 0, .5), lens=34)
    z.key(aim, 1, location=(0, 0, .5)); z.key(aim, F, location=(0, 0, H))
    z.key(cam, 1, location=(1.1, -3.1, .95)); z.key(cam, F, location=(.15, -1.5, 1.85))


def s02(z, F):  # Every ring you see is one year of its life.
    forest(z)
    p, b = stump(z)
    m = z.mat("#ffd23f", emit=1.6)
    ids = list(range(2, 29, 2))
    st = F * .78 / len(ids)
    for i, k in enumerate(ids):
        o = w.ring_line(z, b[k], R, .0035, m, p)
        no_shadow(o)
        f0 = 5 + int(i * st)
        z.show_at(o, f0); z.hide(o, f0 + max(4, int(st * 2.2)))
        o.hide_render = True; o.keyframe_insert("hide_render", frame=1)
    cam, aim = z.camera((0, -1.3, 1.75), (0, 0, H), lens=34)
    z.key(aim, 1, location=(0, 0, H)); z.key(aim, F, location=(.18, -.05, H))
    z.key(cam, 1, location=(.15, -1.5, 1.85)); z.key(cam, F, location=(.35, -.75, 1.4))


def s03(z, F):  # The newest wood grows just under the bark, in a thin layer of living cells.
    forest(z, False)
    for x, y, h, a in ((-1.2, 1.2, .55, 0), (1.35, 1.6, .55, 70), (.1, 1.6, .6, 260)):
        ph.model(z, "fern_02", height=h, loc=(x, y, 0), rot=(0, 0, a))
    p, b = stump(z, half=True)
    xc = R * 1.011 * (1 + float(w.warp(0.0)))
    g = z.mat("#b8ff4a", emit=1.5)
    A = np.linspace(0, math.pi, 60)
    q = R * 1.011 * (1 + w.warp(A))
    pts = [(xc, -.003, -.55)] + [(xc, -.003, -.55 + .055 * i) for i in range(1, 10)] + [(xc, -.003, 0)] + [(float(k * math.cos(a)), float(k * math.sin(a)), .003) for k, a in zip(q, A)][1:]
    t = no_shadow(z.tube(pts, .0055, material=g, parent=p, name="cambium"))
    z.grow_tube(t, int(F * .3), int(F * .75))
    z.light("AREA", (.6, -1.5, 1.1), 14, "#fff4e6", .8, target=(.2, 0, .4))
    cam, aim = z.camera((.3, -1.6, 1.4), (0, 0, .4), lens=34)
    z.key(aim, 1, location=(.05, 0, .5)); z.key(aim, F, location=(xc - .02, 0, .545))
    z.key(cam, 1, location=(.25, -1.75, 1.25)); z.key(cam, F, location=(.5, -.42, .78))


def micro(z):
    ph.hdri("brown_photostudio_02", .55, show=False, blur_colour="#3a2412")
    z.light("AREA", (-1.6, -2.6, 2.8), 85, "#ffe6c0", 1.0, target=(0, 0, 1.2))
    z.light("AREA", (1.8, -2.2, .2), 22, "#ffd9a8", 1.2, target=(0, 0, 1.0))
    a = z.real("#e2b878", "organic", amount=.35); b = z.real("#9a5a22", "organic", amount=.4)
    for m in (a, b):
        q = m.node_tree.nodes["Principled BSDF"]
        q.inputs["Subsurface Scale"].default_value = .06; q.inputs["Coat Weight"].default_value = .25; q.inputs["Roughness"].default_value = .45
    return a, b


EARLY = [(.36, .022, 0)] * 6
LATE = [(.24, .035, 1), (.19, .042, 1), (.155, .046, 1), (.135, .046, 1), (.125, .046, 1), (.12, .046, 1)]
OLD = [(.34, .022, 0)] * 4 + [(.15, .046, 1), (.13, .046, 1)]


def s04(z, F):  # In spring there's plenty of water, so the tree builds big, wide cells. That's the light part.
    ms = micro(z)
    n = len(EARLY)
    gr = [None] * 7 + [(int(4 + i * F * .1), int(4 + i * F * .1 + F * .13)) for i in range(n - 1)]
    w.cells(z, OLD + EARLY, ms, gr, start=-1.36)
    cam, aim = z.camera((0, -1.6, .5), (0, 0, .5), lens=34)
    z.key(aim, 1, location=(0, 0, .35)); z.key(aim, int(F * .6), location=(0, 0, 1.45)); z.key(aim, F, location=(.05, 0, 1.62))
    z.key(cam, 1, location=(-.5, -1.25, .55)); z.key(cam, int(F * .6), location=(.35, -2.3, 1.5)); z.key(cam, F, location=(.06, -1.05, 1.64))


def s05(z, F):  # By late summer, growth slows down. The cells turn small, with thick walls. That's the dark line.
    ms = micro(z)
    top = .28 + .36 * 6
    n = len(LATE)
    gr = [None] * 12 + [(int(6 + i * F * .11), int(6 + i * F * .11 + F * .12)) for i in range(n)]
    w.cells(z, OLD + EARLY + LATE, ms, gr, start=-1.36)
    cam, aim = z.camera((0, -1.6, .5), (0, 0, .5), lens=34)
    z.light("AREA", (-.8, -1.8, 4.2), 50, "#ffe6c0", 1.0, target=(0, 0, 2.7))
    z.key(aim, 1, location=(.05, 0, 1.62)); z.key(aim, int(F * .55), location=(0, 0, top + .1)); z.key(aim, F, location=(0, 0, top + .5))
    z.key(cam, 1, location=(.06, -1.2, 1.64)); z.key(cam, int(F * .55), location=(-.35, -2.3, top + .2)); z.key(cam, F, location=(0, -1.15, top + .52))


def s06(z, F):  # Then winter comes, and growth stops.
    ph.hdri("snowy_forest", 1.1, rotate=0)
    ph.texture_floor(z, "snow_02", 40, .5)
    p, b = w.trunk(z, .42, 5.0, N=600, flare=.35)
    p.location = (0, 0, 5.0)
    sm = ph.material("snow_02", 1.0)
    for i in range(16):
        a = i * 2 * math.pi / 16
        z.blob(.2, (.62 * math.cos(a), .62 * math.sin(a), -.03), lumpy=.35, seed=i, material=sm, name="drift").scale = (1.9, 1.9, .55)
    z.light("AREA", (-2.5, -3, 4), 90, "#e8f1ff", 2.0, target=(0, 0, 1.5))
    r = random.Random(4)
    fm = z.mat("#ffffff", .6, emit=.35)
    for i in range(240):
        x, y, s = r.uniform(-1.6, 1.6), r.uniform(-2.3, .9), r.uniform(.006, .016)
        if math.hypot(x, y) < .55:
            y = -.8
        z0 = r.uniform(.1, 4.2)
        o = z.ball(s, (x, y, z0), material=fm, seg=8, name="flake")
        z.key(o, 1, "LINEAR", location=(x, y, z0)); z.key(o, F, "LINEAR", location=(x + r.uniform(-.25, .25), y, z0 - 1.2 * F / 75))
    cam, aim = z.camera((0, -.95, 1.6), (0, 0, 1.6), lens=30)
    z.key(aim, 1, location=(0, 0, 1.6)); z.key(aim, F, location=(0, 0, 1.5))
    z.key(cam, 1, location=(.1, -1.1, 1.55)); z.key(cam, F, location=(1.1, -3.3, 1.5))


def s07(z, F):  # So a wide ring means a good year. And a thin one can mean drought.
    forest(z, False)
    p, b = stump(z, kind="story", N=3600)
    a = math.radians(-60)
    pt = lambda q: (R * q * math.cos(a), R * q * math.sin(a), H)
    wide, thin = (b[9] + b[13]) / 2, (b[13] + b[18]) / 2
    z.light("AREA", (-.9, -1.0, 1.7), 9, "#fff0d8", .5, target=pt(.6))
    cam, aim = z.camera((0, -1, 1.5), pt(wide), lens=34)
    f1, f2 = int(F * .5), int(F * .68)
    z.key(aim, 1, location=(.05, -.1, H)); z.key(aim, int(F * .22), location=pt(wide)); z.key(aim, f1, location=pt(wide)); z.key(aim, f2, location=pt(thin)); z.key(aim, F, location=pt(thin))
    q = pt(wide); t = pt(thin)
    z.key(cam, 1, location=(.2, -1.1, 1.75)); z.key(cam, f1, location=(q[0] - .02, q[1] - .3, H + .42)); z.key(cam, F, location=(t[0] + .02, t[1] - .16, H + .24))


def s08(z, F):  # A black scar is a fire this tree survived.
    forest(z, False)
    sa = math.radians(-75)
    p, b = stump(z, scar=(sa, .56, .42), N=3600, n=26)
    pt = (R * .62 * math.cos(sa), R * .62 * math.sin(sa), H)
    z.light("AREA", (-.9, -1.0, 1.7), 9, "#fff0d8", .5, target=pt)
    cam, aim = z.camera((0, -1, 1.5), pt, lens=34)
    z.key(aim, 1, location=(pt[0], pt[1], H)); z.key(aim, F, location=pt)
    z.key(cam, 1, location=(pt[0] + .35, pt[1] - .55, H + .85)); z.key(cam, F, location=(pt[0] - .05, pt[1] - .22, H + .42))


def s09(z, F):  # And in one ancient pine, scientists counted over four thousand eight hundred rings.
    ph.hdri("goegap", 1.0, rotate=60)
    ph.texture_floor(z, "gravelly_sand", 60, .5)
    RR = 1.7
    p, b = w.trunk(z, RR, 2.6, n=130, N=5200, flare=.0, bark="pine_bark", seed=8)
    p.rotation_euler = (math.radians(90), 0, math.radians(0))      # felled log, cut end to the camera
    p.location = (0, 0, RR * 1.12)
    for x, y, h in ((-2.5, -.6, .5), (2.4, -.9, .4), (-2.9, 1.5, .8), (2.9, 1.3, .9)):
        ph.model(z, "rock_09", height=h, loc=(x, y, -.05), rot=(0, 0, 60 * x))
    z.light("AREA", (-2.4, -4, 4.6), 70, "#fff0d8", 1.5, target=(0, 0, 1.8))
    zc = RR * 1.12
    cam, aim = z.camera((0, -1, zc), (0, 0, zc), lens=34)
    z.key(aim, 1, location=(.45, 0, zc + .3)); z.key(aim, F, location=(0, 0, zc - .1))
    z.key(cam, 1, location=(.5, -.75, zc + .3)); z.key(cam, F, location=(-.5, -7.4, zc + .3))


SHOTS = [
    dict(id="s01", say="This tree has been keeping a secret diary.", build=s01, sfx=[("birds_in_a_forest", 0.0, .5)]),
    dict(id="s02", say="Every ring you see is one year of its life.", build=s02, sfx=[("tick", .4, .5), ("tick", 1.0, .5), ("tick", 1.6, .5)]),
    dict(id="s03", say="The newest wood grows just under the bark, in a thin layer of living cells.", build=s03, sfx=[("chime", 1.8, .5)]),
    dict(id="s04", say="In spring there's plenty of water, so the tree builds big, wide cells. That's the light part.", build=s04,
         sfx=[("drip", .4, .9), ("pop", 1.4, .5), ("pop", 2.3, .5)]),
    dict(id="s05", say="By late summer, growth slows down. The cells turn small, with thick walls. That's the dark line.", build=s05,
         sfx=[("tick", .8, .5), ("tick", 1.9, .5), ("tick", 3.0, .5)]),
    dict(id="s06", say="Then winter comes, and growth stops.", build=s06, sfx=[("wind", 0.0, 1.0)], hold=.2),
    dict(id="s07", say="So a wide ring means a good year. And a thin one can mean drought.", build=s07, sfx=[("whoosh", 1.9, .5)]),
    dict(id="s08", say="A black scar? That's a fire this tree survived.", build=s08, sfx=[("fire", .1, 1.0)]),
    dict(id="s09", say="And in one ancient pine, scientists counted more than four thousand eight hundred rings.", build=s09,
         sfx=[("riser", 1.4, .5)], hold=.4),
    sub_shot("Subscribe for more crazy science facts!"),
]
