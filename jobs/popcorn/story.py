"""Why popcorn pops. Real look + Zack flow: one camera journey into and out of a kernel."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real_common import *  # noqa
import cutlib as c  # noqa

MUSIC = "none"
TITLE = "Why popcorn pops"

K = c.kernel_shape(0.42)      # macro kernel: about 1 unit tall, centre at CZ
CZ = 0.66


def hull_mat(z):
    m = z.real("#e8950f", "glossy", rough=0.2)
    p = m.node_tree.nodes["Principled BSDF"]
    N, L = m.node_tree.nodes, m.node_tree.links
    tc, sp, r = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeSeparateXYZ"), N.new("ShaderNodeValToRGB")
    mp = N.new("ShaderNodeMapRange"); mp.inputs[1].default_value = -0.62; mp.inputs[2].default_value = 0.4
    L.new(tc.outputs["Object"], sp.inputs[0]); L.new(sp.outputs["Z"], mp.inputs[0]); L.new(mp.outputs[0], r.inputs["Fac"])
    e = r.color_ramp.elements
    e[0].position = 0.02; e[0].color = (*z.rgb("#ecd3a0"), 1)
    e[1].position = 0.95; e[1].color = (*z.rgb("#c26404"), 1)
    x = e.new(0.24); x.color = (*z.rgb("#db8410"), 1)
    L.new(r.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Subsurface Weight"].default_value = 0.1
    p.inputs["Subsurface Scale"].default_value = 0.03
    p.inputs["Roughness"].default_value = 0.22
    return m


def kernel(z, loc=(0, 0, CZ), s=1.0, rot=(0, 0, 0), parent=None, m=None, name="kernel", nt=24, np_=48):
    g = z.empty(name, loc, parent)
    m = m or hull_mat(z)
    c.half(z, K, 1.0, 1, m, g, "a", nt, np_); c.half(z, K, 1.0, -1, m, g, "b", nt, np_)
    g.scale = (s,) * 3
    g.rotation_euler = tuple(math.radians(a) for a in rot)
    return g


def flake_mat(z):
    m = z.real("#fdeecb", "organic", amount=0.5)
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.6
    p.inputs["Coat Weight"].default_value = 0.0
    p.inputs["Subsurface Radius"].default_value = (1.0, 0.75, 0.45)
    return m


def room(z):
    ph.hdri("brown_photostudio_02", 1.05)
    w = z.box((40, 0.1, 24), (0, 7.0, 6), bevel=0, name="wall")
    z.assign(w, ph.material("painted_plaster_wall", 0.3, tint="#f0d3a4"))
    z.light("AREA", (-3, -4, 5), 200, "#fff0dc", 3, target=(0, 0, 0.7))


def macro_table(z):
    room(z)
    ph.texture_floor(z, "wood_table_worn", 40, 0.12)


def steam(z, at, f0, n=12, reach=(0.5, 1.0), up=0.6, seed=1, r=0.12, dur=26, spread=1.0, col="#ffffff", alpha=0.2):
    """Soft puffs of steam that swell, rise and fade away."""
    rnd = random.Random(seed)
    m = z.mat(col, 1.0, alpha=alpha, name="steam")
    for i in range(n):
        b = no_shadow(z.blob(r * rnd.uniform(0.6, 1.2), at, "#ffffff", lumpy=0.5, seed=i, name=f"steam{i}", material=m))
        a = rnd.uniform(0, 2 * math.pi)
        d = rnd.uniform(*reach) * spread
        e = (at[0] + d * math.cos(a), at[1] + 0.4 * d * math.sin(a), at[2] + up * rnd.uniform(0.5, 1.3))
        fs = f0 + rnd.randint(0, 8)
        z.key(b, 1, location=at, scale=0.001); z.key(b, fs, location=at, scale=0.001)
        z.key(b, fs + dur // 2, location=tuple((p + 2 * q) / 3 for p, q in zip(at, e)), scale=1.0)
        z.key(b, fs + dur, location=e, scale=0.001)


# ------------------------------------------------------------------ cut-open kernel
GERM = (0.0, -0.27)


def cut_kernel(z, parent, heat=None, granules=True, seed=2, soft=None):
    """Back half of a kernel with its cut face toward the camera: amber shell, glassy outer starch,
    white floury core and the germ. Returns the shell material."""
    hm = hull_mat(z)
    c.half(z, K, 1.0, 1, hm, parent, "shell", 40, 96)
    sh = z.real("#b85a06", "glossy", rough=0.25)
    glassy = z.real("#f6cf73", "organic", amount=0.4)
    core = z.real("#fff3d2", "organic", amount=0.5)
    germ = z.real("#e2c179", "organic", amount=0.6)
    c.ring(z, K, 1.0, 0.93, 0.0, sh, parent, "shell_cut")
    c.ring(z, K, 0.94, 0.0, 0.003, glassy, parent, "glassy")
    g = z.empty("germ", (GERM[0], -0.004, GERM[1]), parent)
    b = z.ball(0.15, (0, 0, 0), material=germ, parent=g, name="germ"); b.scale = (0.75, 0.12, 1.15)
    if heat:
        for m, k in ((glassy, 1.0), (core, 0.8)):
            c.heat_glow(z, m, [(f, v * k) for f, v in heat], hot="#ff7a1a", patchy=False)
    if granules:                      # starch grains packed on the cut face
        import bpy, bmesh
        from mathutils import Matrix
        rnd = random.Random(seed)
        for mat_, lo, hi, n in ((core, 0.0, 0.6, 330), (glassy, 0.62, 0.9, 330)):
            bm = bmesh.new()
            for i in range(n):
                p = rnd.uniform(0, 2 * math.pi)
                k = math.sqrt(rnd.uniform(lo * lo, hi * hi))
                x, _, zz = K((math.cos(p), 0, math.sin(p)))
                x, zz = x * k, zz * k
                if (x / 0.13) ** 2 + ((zz - GERM[1]) / 0.19) ** 2 < 1:
                    continue
                r = rnd.uniform(0.016, 0.03)
                bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r,
                                           matrix=Matrix.Translation((x, 0.006, zz)) @ Matrix.Diagonal((1, 0.75, 1, 1)))
            ob = z._mesh_obj("grains", bm, (0, 0, 0), mat_, parent=parent)
            if soft:
                z.key(ob, 1, scale=(1, 1, 1)); z.key(ob, soft[0], scale=(1, 1, 1)); z.key(ob, soft[1], scale=(1, 0.15, 1))
    return hm


def drops(z, parent, n=26, seed=4, r=(0.013, 0.024)):
    """Tiny water drops trapped between the grains. Returns [(obj, x, z)]."""
    rnd = random.Random(seed)
    m = z.real("#1f8fe8", "glossy")
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = (*z.rgb("#1f8fe8"), 1); p.inputs["Emission Strength"].default_value = 0.15
    out = []
    while len(out) < n:
        a = rnd.uniform(0, 2 * math.pi); k = math.sqrt(rnd.uniform(0.02, 0.7))
        x, _, zz = K((math.cos(a), 0, math.sin(a)))
        x, zz = x * k, zz * k
        if (x / 0.15) ** 2 + ((zz - GERM[1]) / 0.2) ** 2 < 1:
            continue
        out.append((z.ball(rnd.uniform(*r), (x, -0.026, zz), material=m, seg=20, parent=parent, name=f"drop{len(out)}"), x, zz))
    return out


def lab(z, colour="#bfe6f2"):
    c.grid_room(z, colour, hdri_strength=0.85)
    z.light("AREA", (-1.4, -2.2, 2.4), 60, "#fff4e4", 1.2, target=(0, 0, CZ))


def s01(z, F):  # Every popcorn kernel is a tiny steam bomb.
    macro_table(z)
    m = hull_mat(z)
    k = kernel(z, (0, 0, CZ - 0.02), m=m, nt=40, np_=96)
    rnd = random.Random(3)
    for i in range(16):
        a = i * 2.4
        R = 1.0 + 0.16 * i
        x, y = R * math.cos(a), 0.9 + R * math.sin(a) * 0.9
        if y < 0.1 and abs(x) < 1.0:
            continue
        kernel(z, (x, y, 0.27), rnd.uniform(0.85, 1.05), (rnd.choice((80, 95, -85)), rnd.uniform(-20, 20), rnd.uniform(0, 360)), m=m, name=f"k{i}")
    f = int(F * 0.45)
    while f < F:
        z.key(k, f, rotation=(0, rnd.uniform(-2.5, 2.5), rnd.uniform(-3, 3))); f += 2
    cam, aim = z.camera((0.7, -3.3, 1.5), (0, 0, 0.6), lens=36, dof=0.6)
    z.key(cam, 1, location=(0.9, -3.4, 1.5)); z.key(cam, F, location=(0, -1.9, 0.8))


def s02(z, F):  # Slice one open, and you'll find hard starch, with a little water trapped inside.
    macro_table(z)
    z.light("AREA", (-1.2, -2.2, 2.2), 45, "#fff4e4", 1.0, target=(0, 0, CZ))
    g = z.empty("cut", (0, 0, CZ - 0.02))
    hm = cut_kernel(z, g)
    fr = z.empty("front", (0, 0, CZ - 0.02))
    c.half(z, K, 1.0, -1, hm, fr, "front_shell", 40, 96)
    t = z.sec(0.3)
    z.key(fr, 1, location=(0, 0, CZ - 0.02), rotation=(0, 0, 0)); z.key(fr, t, location=(0, 0, CZ - 0.02), rotation=(0, 0, 0))
    z.key(fr, t + 16, location=(1.5, -0.7, CZ), rotation=(0, 20, 70))
    ds = drops(z, g)
    f1 = int(F * 0.55)
    for i, (d, x, zz) in enumerate(ds):
        z.pop_in(d, f1 + (i * 7) % 22, 7)
    cam, aim = z.camera((0, -1.9, 0.8), (0, 0, 0.6), lens=36)
    z.key(aim, 1, location=(0, 0, 0.6)); z.key(aim, F, location=(0.05, 0, 0.74))
    z.key(cam, 1, location=(0, -1.95, 0.8)); z.key(cam, int(F * .4), location=(-0.15, -1.7, 0.8)); z.key(cam, F, location=(0.05, -0.75, 0.78))


PAN = "brass_pan_01"


def s03(z, F):  # Now heat it up, and that water wants to turn into steam.
    kitchen(z, floor="wood_floor_deck", strength=1.0, wall_y=0.75, wall_tint="#f0d9b8")
    ph.model(z, "electric_stove", height=0.9, loc=(0, 0.1, 0), name="stove")
    pan_top(z, 0.9)
    m = hull_mat(z)
    rnd = random.Random(5)
    placed = []
    for i in range(400):
        a, r = rnd.uniform(0, 2 * math.pi), 0.088 * math.sqrt(rnd.random())
        q = (r * math.cos(a), r * math.sin(a))
        if len(placed) > 30 or any(math.dist(q, o) < 0.0215 for o in placed):
            continue
        placed.append(q)
        p = (PX + r * math.cos(a), PY + r * math.sin(a), 0.9 + PZ + 0.006)
        k = kernel(z, p, 0.024, (90, rnd.uniform(-20, 20), rnd.uniform(0, 360)), m=m, name=f"k{i}", nt=10, np_=20)
        for f in range(int(F * .4) + i % 3, F, 3):
            z.key(k, f, "LINEAR", location=(p[0] + rnd.uniform(-.0012, .0012), p[1] + rnd.uniform(-.0012, .0012), p[2] + rnd.uniform(0, .002)))
    steam(z, (PX, PY, 0.9 + PZ + 0.01), 4, 14, (0.03, 0.1), 0.24, 3, 0.022, 50, alpha=0.1)
    cam, aim = z.camera((0.25, -0.75, 1.5), (PX, PY, 0.95), lens=36)
    z.key(cam, 1, location=(PX + 0.16, PY - 0.3, 1.5)); z.key(cam, F, location=(PX, PY - 0.09, 1.12))


PX, PY, PZ = -0.13, -0.09, 0.008


def pan_top(z, h):
    ph.model(z, PAN, width=0.62, loc=(PX, PY + 0.176, h), name="pan")


def s04(z, F):  # But the tough shell won't let it out.
    lab(z)
    g = z.empty("cut", (0, 0, CZ))
    cut_kernel(z, g, heat=[(1, 0.0), (F, 0.12)])
    puff = z.mat("#ffffff", 0.6, alpha=0.75, name="puff")
    for i, (d, x, zz) in enumerate(drops(z, g, 30)):      # drops race outwards, turn to steam and bounce off the shell
        l = math.hypot(x, zz) or 1
        ex, _, ez = K((x / l, 0, zz / l))
        f0 = 2 + (i * 5) % int(F * 0.4)
        z.key(d, 1, location=(x, -0.026, zz)); z.key(d, f0, location=(x, -0.026, zz), scale=1)
        z.key(d, f0 + 8, location=(ex * .7, -0.03, ez * .7), scale=0.001)
        s = no_shadow(z.blob(0.045, (x, -0.04, zz), "#ffffff", lumpy=0.3, seed=i, parent=g, material=puff, name=f"p{i}"))
        z.key(s, 1, scale=0.001); z.key(s, f0, location=(x, -0.04, zz), scale=0.001)
        f = f0 + 9
        z.key(s, f, location=(ex * .84, -0.045, ez * .84), scale=1)
        j = 0
        while f < F:
            f += 5; j += 1
            q = 0.68 if j % 2 else 0.84
            z.key(s, f, location=(ex * q, -0.045, ez * q), scale=(1.15 if j % 2 else 0.95))
    cam, aim = z.camera((0.05, -0.8, 0.78), (0.05, 0, 0.76), lens=36)
    z.key(aim, 1, location=(0.05, 0, 0.76)); z.key(aim, F, location=(0, 0, 0.62))
    z.key(cam, 1, location=(0.05, -0.75, 0.78)); z.key(cam, F, location=(-0.2, -1.45, 0.72))


def s05(z, F):  # So the pressure climbs to about ten times normal, and the starch turns soft and gooey.
    lab(z)
    g = z.empty("cut", (0, 0, CZ))
    cut_kernel(z, g, heat=[(1, 0.12), (int(F * .9), 0.5)], soft=(int(F * .45), int(F * .85)))
    am = z.mat("#e02b2b", 0.35, name="arrow")
    for i in range(10):         # pressure pushing on the shell from inside
        a = i * 2 * math.pi / 10 + 0.31
        d = (math.cos(a), 0, math.sin(a))
        x, _, zz = K(d)
        ar = z.empty(f"ar{i}", (0, 0, 0), g)
        ang = math.degrees(math.atan2(d[0], d[2]))
        z.cyl(0.013, 0.13, (0, 0, -0.1), material=am, parent=ar, name="shaft")
        z.cone(0.034, 0, 0.07, (0, 0, 0), material=am, parent=ar, name="tip")
        ar.rotation_euler = (0, math.radians(ang), 0)
        for q, f in enumerate(range(3, F, 9)):
            k = 0.62 if q % 2 else 0.80
            z.key(ar, f, location=(x * k, -0.06, zz * k), scale=0.75 + 0.55 * f / F)
    bub = z.mat("#fff0c8", 0.15, alpha=0.6, name="bub")
    rnd = random.Random(8)
    for i in range(26):
        a = rnd.uniform(0, 2 * math.pi); k = rnd.uniform(0.05, 0.6)
        x, _, zz = K((math.cos(a), 0, math.sin(a)))
        b = no_shadow(z.ball(rnd.uniform(0.02, 0.05), (x * k, -0.01, zz * k), material=bub, seg=20, parent=g, name=f"bub{i}"))
        z.pop_in(b, int(F * .5) + i, 9)
    rnd = random.Random(1)
    for f in range(1, F, 2):
        q = 0.010 * (f / F) ** 2
        z.key(g, f, "LINEAR", location=(rnd.uniform(-q, q), 0, CZ + rnd.uniform(-q, q)), scale=1 + 0.07 * (f / F))
    cam, aim = z.camera((-0.2, -1.5, 0.72), (0, 0, 0.62), lens=36)
    z.key(cam, 1, location=(-0.2, -1.45, 0.72)); z.key(cam, F, location=(0.3, -1.35, 0.68))


def s06(z, F):  # At around 180 degrees Celsius, the shell finally cracks.
    macro_pan(z)
    k = kernel(z, (0, 0, CZ), nt=40, np_=96)
    rnd = random.Random(6)
    glow = z.mat("#fff3c4", emit=5.0, name="crackglow")
    f0 = int(F * 0.45)
    for i in range(6):          # bright cracks race over the shell
        a = -90 + (i - 2.5) * 24
        pts = []
        x, zz = 0.0, 0.05
        for q in range(8):
            y = -math.sqrt(max(0.02, 1 - (x / 0.42) ** 2 - (zz / 0.46) ** 2))
            l = math.sqrt(x * x + y * y * 0.18 + zz * zz) or 1
            d = (x / 0.42, y, zz / 0.45); n = math.sqrt(sum(t * t for t in d)); d = tuple(t / n for t in d)
            p = K(d); pts.append((p[0] * 1.004, p[1] * 1.004, p[2] * 1.004))
            ang = math.radians(i * 60 + 20 + rnd.uniform(-75, 75))
            x += 0.06 * math.cos(ang); zz += 0.065 * math.sin(ang)
        t = z.tube(pts, 0.0065, material=glow, parent=k, name=f"crack{i}")
        t.data.splines[0].order_u = 2
        z.grow_tube(t, f0 + i, F - 3)
    for f in range(1, F, 2):
        q = 0.004 + 0.02 * (f / F) ** 2
        z.key(k, f, "LINEAR", location=(rnd.uniform(-q, q), 0, CZ + rnd.uniform(-q, q)), rotation=(0, rnd.uniform(-1, 1) * 120 * q, 0))
    steam(z, (0.15, -0.3, CZ + 0.2), f0 + 6, 6, (0.4, 0.8), 0.6, 2, 0.06, 20)
    cam, aim = z.camera((0.3, -2.2, 1.0), (0, 0, 0.62), lens=36)
    z.key(cam, 1, location=(0.45, -2.3, 1.15)); z.key(cam, F, location=(0, -1.6, 0.75))


def macro_pan(z):
    """Giant view from inside the pan: metal floor, oil shine, other kernels around."""
    room(z)
    met = z.mat("#8f9296", 0.28, metal=1.0, name="panmetal")
    f = z.floor("#888888", 40); z.assign(f, met)
    oil = z.mat("#e8b53a", 0.03, alpha=0.35, name="oil")
    z.cyl(3.6, 0.03, (0, 1.0, 0.015), material=oil, seg=64)
    m = hull_mat(z)
    rnd = random.Random(9)
    for i, (x, y) in enumerate(((-1.2, 1.0), (1.15, 1.3), (0.15, 2.2), (-1.7, 2.4), (1.9, 2.6), (-0.9, 3.4), (0.9, 3.6), (-1.35, -0.2), (1.45, 0.1))):
        kernel(z, (x, y, 0.29), 1.0, (85, rnd.uniform(-20, 20), rnd.uniform(0, 360)), m=m, name=f"o{i}")


def s07(z, F):  # The steam blasts out, and the starch puffs up and freezes into foam.
    macro_pan(z)
    m = hull_mat(z)
    f0 = 3
    fl = c.flake(z, 0.62, 3, flake_mat(z), n=90)
    fl.location = (0, 0, CZ)
    for i, (a, b, d) in enumerate(((0.1, -0.42, 0.05), (-0.3, 0.3, -0.2), (0.25, 0.1, -0.4))):
        q = z.blob(0.13, (a * .75, b * .75, d * .75), "#c9770c", lumpy=0.5, seed=i, parent=fl, material=m, name="scrap")
    z.key(fl, 1, location=(0, 0, CZ), scale=0.45, rotation=(0, 0, 0)); z.key(fl, f0, location=(0, 0, CZ), scale=0.5, rotation=(0, 0, 0))
    z.key(fl, f0 + 7, scale=1.12, location=(0, 0, 1.15), rotation=(0, 40, 60))
    z.key(fl, f0 + 13, scale=0.98, location=(0, 0, 1.25), rotation=(0, 70, 100))
    z.key(fl, f0 + 24, scale=1.0, location=(0, 0, 0.78), rotation=(0, 90, 130))
    z.key(fl, F, scale=1.0, location=(0, 0, 0.78), rotation=(0, 90, 160))
    for side, sx in ((1, 0.5), (-1, -0.6)):
        h = z.empty(f"h{side}", (0, 0, CZ))
        c.half(z, K, 1.0, side, m, h, "hullhalf", 24, 48)
        z.key(h, 1, location=(0, 0, CZ), rotation=(0, 0, 0)); z.key(h, f0, location=(0, 0, CZ), rotation=(0, 0, 0))
        z.key(h, f0 + 9, location=(sx * 2.6, side * 0.5, 1.5), rotation=(150 * sx, 200, 90))
        z.key(h, f0 + 20, location=(sx * 4.4, side * 0.8, 0.2), rotation=(300 * sx, 330, 160))
    steam(z, (0, 0, CZ + 0.2), f0, 26, (0.9, 1.9), 0.9, 5, 0.3, 46, alpha=0.3)
    cam, aim = z.camera((0, -1.9, 0.8), (0, 0, 0.7), lens=34)
    z.key(aim, 1, location=(0, 0, 0.62)); z.key(aim, f0 + 9, location=(0, 0, 1.0)); z.key(aim, f0 + 26, location=(0, 0, 0.8))
    z.key(cam, 1, location=(0, -1.6, 0.75)); z.key(cam, f0 + 9, location=(0, -2.9, 1.1)); z.key(cam, F, location=(0.1, -1.5, 0.9))


def s08(z, F):  # Fly inside, and it's a maze of tiny bubbles.
    ph.hdri("brown_photostudio_02", 0.8, show=False, blur_colour="#fff1d6")
    fm = flake_mat(z)
    c.foam(z, (-0.95, -1.0, -1.35), (0.95, 2.7, 1.35), 0.31, 4, fm, tunnel=(0, 0, 0.13), n=190)
    b = z.box((3, 0.1, 4), (0, 2.8, 0), "#fff1d6", bevel=0)
    for i, y in enumerate((-0.4, 0.7, 1.8)):
        z.light("POINT", (0.05, y, 0.1), 2.6, "#ffcf98", target=(0, 3, 0))
    cam, aim = z.camera((0, -1.8, 0), (0, 3, 0), lens=26)
    z.light("POINT", (0.06, 0.05, 0.05), 4.0, "#ffdcb4", size=0.1, target=(0, 3, 0)).parent = cam
    z.key(aim, 1, location=(0, 3, 0)); z.key(aim, F, location=(0.5, 3, 0.35))
    z.key(cam, 1, "LINEAR", location=(0, -1.7, 0.0)); z.key(cam, F, "LINEAR", location=(0.02, 0.9, 0.02))


def bowl(z, n=26, R=0.105, seed=2, spots=None):
    fm = flake_mat(z)
    base = [c.flake(z, 0.03, k, fm, n=40, name=f"fl{k}") for k in (1, 2, 3)]
    import bpy
    rnd = random.Random(seed)
    for i in range(n):
        q = base[i % 3]
        o = bpy.data.objects.new(f"f{i}", q.data); z._link(o)
        a = i * 2.4; r = R * math.sqrt((i + 0.5) / n)
        o.location = (r * math.cos(a), r * math.sin(a), 0.055 + 0.045 * (1 - (r / R) ** 2) + rnd.uniform(-.006, .006))
        o.rotation_euler = [rnd.uniform(0, 6) for _ in range(3)]
        o.scale = (rnd.uniform(0.95, 1.25),) * 3
    for q in base:
        q.location = (0, 0, -5)
    return base


def s09(z, F):  # And the ones that never pop? Often their shell had a leak, or they had dried out.
    kitchen(z, wall_tint="#f0d9b8")
    table(z, (0, 0.2, 0), 0.78)
    top = z.empty("top", (0, 0.12, 0.78))
    ph.model(z, "wooden_bowl_01", width=0.36, loc=(0, 0.12, 0.78), name="bowl")
    before = set(o.name for o in __import__("bpy").data.objects)
    bowl(z)
    for o in __import__("bpy").data.objects:
        if o.name not in before and o.parent is None and o.location.z > -1:
            o.parent = top
    m = hull_mat(z)
    hero = (0.02, -0.13, 0.78)
    s = 0.03
    k = kernel(z, (hero[0], hero[1], 0.78 + 0.0125), s, (82, 0, 25), m=m, name="dud", nt=30, np_=60)
    dk = z.mat("#2a1204", 0.8, name="leak")
    pts = [(-0.10, -0.302, 0.12), (-0.03, -0.306, 0.06), (0.0, -0.309, 0.0), (0.07, -0.304, -0.05), (0.09, -0.298, -0.12)]
    for i, (x, y, zz) in enumerate(((-0.055, -0.13, 1), (0.075, -0.15, 2), (0.055, -0.095, 3), (-0.03, -0.17, 4))):
        kernel(z, (x, y, 0.7925), s * 0.95, (85, 10 * i, 75 * i), m=m, name=f"d{i}", nt=16, np_=32)
    f = int(F * 0.45)
    cr = [(x * s, y * s, zz * s) for x, y, zz in pts]
    import mathutils
    t = z.tube([(-0.16, 0.0, 0.18), (-0.08, 0.0, 0.08), (-0.02, 0, 0.09), (0.05, 0.0, -0.03), (0.13, 0, -0.08)], 0.012, material=dk, parent=k, name="leak")
    t.location = (0, 0.292, 0)
    z.grow_tube(t, int(F * .4), int(F * .6))
    steam(z, (hero[0], hero[1], 0.803), f, 9, (0.005, 0.02), 0.06, 4, 0.005, 34, alpha=0.3)
    cam, aim = z.camera((0, -0.62, 1.2), (0, 0.1, 0.84), lens=40)
    z.key(aim, 1, location=(0, 0.1, 0.85)); z.key(aim, int(F * .5), location=(hero[0], hero[1], 0.795))
    z.key(cam, 1, location=(0.1, -0.6, 1.2)); z.key(cam, int(F * .5), location=(0.03, -0.34, 0.95)); z.key(cam, F, location=(0.0, -0.27, 0.90))


SHOTS = [
    dict(id="s01", say="Every popcorn kernel is a tiny steam bomb.", build=s01, sfx=[("tick", 1.3, 0.4)]),
    dict(id="s02", say="Slice one open, and you'll find hard starch, with a little water trapped inside.", build=s02,
         sfx=[("whoosh", 0.35, 0.45), ("drip", 2.6, 0.6)]),
    dict(id="s03", say="Heat it up, and that water wants to turn into steam.", build=s03, sfx=[("sizzle", 0.2, 0.8)]),
    dict(id="s04", say="But the tough shell won't let it out.", build=s04, sfx=[("bubble", 0.3, 0.6)]),
    dict(id="s05", say="So the pressure climbs to about ten times normal, and the starch turns soft and gooey.", build=s05,
         sfx=[("riser", 2.4, 0.4), ("bubble", 3.0, 0.5)]),
    dict(id="s06", say="At around 180 degrees Celsius, the shell finally cracks.", build=s06, sfx=[("crack", 1.8, 0.8)], hold=0.1),
    dict(id="s07", say="The steam blasts out, and the starch puffs up and sets into foam.", build=s07,
         sfx=[("hit", 0.1, 0.9), ("pop", 0.12, 0.8)]),
    dict(id="s08", say="Fly inside, and it's a maze of tiny bubbles.", build=s08, sfx=[("whoosh", 0.3, 0.4)], hold=0.2),
    dict(id="s09", say="And the ones that never pop? Often, their shell had a leak, so the pressure never built up.", build=s09,
         sfx=[("sizzle", 2.4, 0.4)], hold=0.2),
    sub_shot("Subscribe for more crazy science facts!"),
]
