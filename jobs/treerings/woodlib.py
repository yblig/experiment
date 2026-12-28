"""A cut tree trunk with real-looking growth rings, and wood cells up close."""
import math, random
import bpy
import numpy as np

WOOD, BARK = 1.0, 1.13          # wood ends / bark ends (fractions of the trunk radius)


def warp(a):
    return .028 * np.sin(2 * a + .6) + .018 * np.sin(3 * a + 2) + .009 * np.sin(5 * a + 1) + .004 * np.sin(9 * a)


def widths(kind="normal", n=30, seed=3):
    r = random.Random(seed)
    w = [r.uniform(.65, 1.35) for _ in range(n)]
    if kind == "story":                      # wide good years, then a drought
        w = [r.uniform(.8, 1.2) for _ in range(9)] + [2.6, 3.0, 2.8, 2.5] + [.42, .34, .38, .3, .4] + [1.2, 1.0, 1.3, 1.1, .9, 1.0]
    b = np.cumsum([0] + w)
    return b / b[-1]


def profile(rho, b, light=(.79, .635, .385), dark=(.43, .255, .11), seed=1):
    """Ring colour for every value of rho (0 pith .. 1 cambium)."""
    i = np.clip(np.searchsorted(b, rho, side="right") - 1, 0, len(b) - 2)
    t = (rho - b[i]) / (b[i + 1] - b[i])
    rnd = np.random.default_rng(seed)
    tone = rnd.uniform(.9, 1.07, len(b))[i]
    k = np.clip((t - .55) / .43, 0, 1) ** 2.2           # late wood darkens, then stops sharply
    k = k * np.clip((1.0 - t) / .025, 0, 1)
    if len(b) > 60:                                     # very old tree: good and bad decades
        g = np.convolve(rnd.normal(0, 1, len(b) + 12), np.ones(9) / 3, "same")[:len(b)]
        tone = tone * (1 + .13 * np.clip(g, -1.6, 1.0))[i]
    heart = np.clip((.62 - rho) / .1, 0, 1)
    out = []
    for c in range(3):
        L = light[c] * (1 - heart * (.09 + .06 * c)) * tone
        out.append(L * (1 - k) + dark[c] * k)
    return np.stack(out, -1)


def _fine(shape, seed, sx=1, sy=1):
    r = np.random.default_rng(seed)
    a = r.normal(0, 1, (shape[0] // sy + 2, shape[1] // sx + 2))
    a = np.repeat(np.repeat(a, sy, 0), sx, 1)[:shape[0], :shape[1]]
    return a


def smooth1(x, step, seed):
    """Smooth random curve through values every `step`."""
    r = np.random.default_rng(seed).normal(0, 1, 4096)
    u = np.asarray(x) / step + 1500
    i = np.floor(u).astype(int) % 4000; f = u - np.floor(u); f = f * f * (3 - 2 * f)
    return r[i] * (1 - f) + r[i + 1] * f


def end_grain(b, N=2600, S=1.2, scar=None, seed=1):
    v = np.linspace(-S, S, N, dtype=np.float32)
    X, Y = np.meshgrid(v, v)
    R = np.hypot(X, Y); A = np.arctan2(Y, X)
    rho = R / (1 + warp(A)) + .0016 * np.sin(23 * A + 9 * R) + .001 * np.sin(61 * A - 30 * R)
    char = np.zeros_like(R)
    if scar:                                             # (angle, rho where the fire hit, half width in rad)
        a0, r0, hw = scar
        da = (A - a0 + math.pi) % (2 * math.pi) - math.pi
        inside = np.exp(-(da / hw) ** 4)
        # later rings bend in over the wound from both sides
        pull = np.clip((rho - r0) / .3, 0, 1)
        bend = inside * np.clip(1 - pull, 0, 1) * (rho > r0)
        rho = rho - bend * .055 * np.cos(da / hw * 1.5)
        q0 = R / (1 + warp(A))
        lens = np.sqrt(np.clip(1 - (da / hw) ** 2, 0, 1))
        n1 = smooth1(da, .05, 5) + .6 * smooth1(da, .017, 6) + .15 * smooth1(da, .006, 7)
        n2 = smooth1(da, .06, 8) + .6 * smooth1(da, .02, 9) + .15 * smooth1(da, .007, 10)
        lo, hi = r0 - lens * (.03 + .007 * n1), r0 + lens * (.045 + .010 * n2)
        char = 1 / (1 + np.exp(-(q0 - lo) / .003)) / (1 + np.exp((q0 - hi) / .003)) * (lens > 0)
        stain = np.exp(-(np.clip(np.maximum(lo - q0, q0 - hi), 0, 1) / .03) ** 1.3) * np.clip(lens * 1.6, 0, 1) * .6
        off = .012 * smooth1(R, .03, 11) + .005 * smooth1(R, .01, 12)
        wd = np.clip((r0 + .27 - q0) / .25, 0, 1)
        slit = np.exp(-np.abs((da * R - off) / (.0085 * wd + 1e-5)) ** 2.5) * (q0 > r0) * (wd > 0)
        char = np.maximum(char, slit)
        stain = np.maximum(stain, .5 * np.exp(-((da * R - off) / .02) ** 2) * (q0 > r0) * np.clip(wd * 2, 0, 1))
    col = profile(np.clip(rho, 0, .99999), b, seed=seed)
    ray = np.sin(A * 420 + 3 * np.sin(A * 37)) * .5 + np.sin(A * 757 + 2 * np.sin(A * 19)) * .5
    col = col * (1 + .035 * ray * np.clip(R * 2, 0, 1) + .03 * _fine(R.shape, 3) + .03 * _fine(R.shape, 4, 3, 3))[..., None]
    r = random.Random(seed + 4)                          # drying cracks from the pith
    for k in range(7):
        a0 = r.uniform(-math.pi, math.pi); L = r.uniform(.18, .55)
        if scar and abs((a0 - scar[0] + math.pi) % (2 * math.pi) - math.pi) < .7:
            continue
        da = (A - a0 - .03 * np.sin(14 * R + k) + math.pi) % (2 * math.pi) - math.pi
        c = np.exp(-(da * R / (.0045 * np.clip(1 - R / L, 0, 1) + 1e-5)) ** 2) * (R < L)
        col = col * (1 - .85 * c)[..., None]
    col = col * (1 - .4 * np.exp(-(R / .012) ** 2))[..., None]
    if scar:
        col = col * (1 - stain[..., None] * np.array([.45, .62, .75]))
    col = col * (1 - char)[..., None] + np.array([.018, .015, .013]) * char[..., None]
    q = R / (1 + warp(A))
    cam = (q > WOOD) & (q <= 1.013)
    inner = (q > 1.013)
    n = np.clip(.5 + .3 * smooth1(q + .004 * smooth1(A, .03, 21), .006, 22) + .2 * smooth1(A + .3 * q, .012, 23), 0, 1)
    bk = np.stack([.27 + .11 * n, .19 + .08 * n, .125 + .05 * n], -1) * (1 + .12 * _fine(R.shape, 9, 4, 4))[..., None]
    col = np.where(inner[..., None], bk, col)
    col = np.where(cam[..., None], np.array([.55, .60, .26]) * (1 + .05 * _fine(R.shape, 5, 2, 2))[..., None], col)
    return np.clip(col, 0, 1)


def long_grain(b, N=2400, H=900, S=1.2, a=0.0, seed=1):
    x = np.linspace(-S, S, N); zz = np.linspace(0, 1, H)
    X, Z = np.meshgrid(x, zz)
    wv = .008 * np.sin(5 * Z + 1) + .004 * np.sin(13 * Z + 6 * X)
    q = np.abs(X + wv) / (1 + np.where(X > 0, warp(0.0), warp(math.pi)))
    col = profile(np.clip(q, 0, .99999), b, seed=seed)
    col = col * (1 + .05 * _fine(X.shape, 2, 2, 60) + .04 * _fine(X.shape, 6, 1, 25))[..., None]
    n = np.clip(.5 + .3 * smooth1(q + .003 * smooth1(Z, .05, 21), .006, 22), 0, 1)
    bk = np.stack([.27 + .11 * n, .19 + .08 * n, .125 + .05 * n], -1)
    col = np.where((q > 1.013)[..., None], bk, col)
    col = np.where(((q > WOOD) & (q <= 1.013))[..., None], np.array([.55, .60, .26]), col)
    return np.clip(col, 0, 1)


def image_mat(arr, name, S, R, plane="XY", height=1.0, rough=.62, bump=.25):
    """arr rows go up in Y (or Z); mapped from object coordinates."""
    h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h)
    px = np.ones((h, w, 4), np.float32); px[..., :3] = arr
    im.pixels.foreach_set(px.ravel()); im.update(); im.pack()
    m = bpy.data.materials.new(name); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); cmb = N.new("ShaderNodeCombineXYZ")
    L.new(tc.outputs["Object"], sep.inputs[0])

    def lin(out, k, add, dst):
        a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"
        a.inputs[1].default_value = k; a.inputs[2].default_value = add
        L.new(out, a.inputs[0]); L.new(a.outputs[0], dst)
    lin(sep.outputs["X"], 1 / (2 * S * R), .5, cmb.inputs[0])
    if plane == "XY":
        lin(sep.outputs["Y"], 1 / (2 * S * R), .5, cmb.inputs[1])
    else:
        lin(sep.outputs["Z"], 1 / height, 1.0, cmb.inputs[1])
    t = N.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Cubic"; t.extension = "EXTEND"
    L.new(cmb.outputs[0], t.inputs["Vector"]); L.new(t.outputs["Color"], p.inputs["Base Color"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .01 * R
    L.new(t.outputs["Color"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], p.inputs["Normal"])
    p.inputs["Roughness"].default_value = rough
    return m


def trunk(z, R=.5, H=.7, kind="normal", n=30, scar=None, half=False, parent=None, bark="bark_brown_02", flare=.25, N=2600, seed=3):
    """Cut trunk: top at z=0, going down H. half=True slices it at y=0 (long grain on the cut face)."""
    import ph
    b = widths(kind, n, seed)
    piv = z.empty("trunk", (0, 0, 0), parent)
    a0, a1 = (0, math.pi) if half else (0, 2 * math.pi)
    na, nz = (200 if half else 400), 70
    A = np.linspace(a0, a1, na); T = np.linspace(0, 1, nz)
    AA, TT = np.meshgrid(A, T)
    ridge = .022 * np.abs(np.sin(17 * AA + 1.5 * np.sin(5 * TT) + .8 * np.sin(3 * AA))) + .012 * np.sin(41 * AA + 6 * TT) * np.sin(9 * TT + 5 * AA)
    fl = flare * TT ** 3 * (1 + .5 * np.sin(5 * AA + 1))
    rr = R * (1 + warp(AA)) * (BARK + ridge * np.clip(TT * 14, .25, 1) + fl)
    co = np.stack([rr * np.cos(AA), rr * np.sin(AA), -H * TT], -1).reshape(-1, 3)
    ix = np.arange(na * nz).reshape(nz, na)
    F = np.stack([ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:], ix[:-1, :-1]], -1).reshape(-1, 4)
    _mesh(z, "bark", co, F.tolist(), ph.material(bark, 1.6 / (R / .5), bump=1.4), piv)
    # top
    m = image_mat(end_grain(b, N, scar=scar, seed=seed), "end", 1.2, R)
    top = rr[0]
    co = [(0, 0, 0)] + [(float(q * math.cos(a)), float(q * math.sin(a)), 0) for q, a in zip(top, A)]
    _mesh(z, "top", np.array(co), [(0, i, i + 1) for i in range(1, na)], m, piv, False)
    if half:
        lm = image_mat(long_grain(b, seed=seed), "long", 1.2, R, "XZ", H)
        L, Rr = rr[:, -1], rr[:, 0]
        co, f = [], []
        for i in range(nz):
            co += [(-float(L[i]), 0, -H * float(T[i])), (float(Rr[i]), 0, -H * float(T[i]))]
        for i in range(nz - 1):
            f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        _mesh(z, "cut", np.array(co), f, lm, piv, False)
    return piv, b


def _mesh(z, name, co, faces, mat, parent=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in co], [], [tuple(f) for f in faces]); me.update()
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
    o = bpy.data.objects.new(name, me); z._link(o)
    if parent:
        o.parent = parent
    if mat:
        me.materials.append(mat)
    return o


def ring_line(z, rho, R, r=.004, mat=None, parent=None, name="ringline"):
    n = 160
    A = np.linspace(0, 2 * math.pi, n + 1)
    q = R * rho * (1 + warp(A))
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp = cu.splines.new("POLY"); sp.points.add(n - 1); sp.use_cyclic_u = True
    for p, a, k in zip(sp.points, A, q):
        p.co = (k * math.cos(a), k * math.sin(a), .001, 1)
    o = bpy.data.objects.new(name, cu); z._link(o); cu.materials.append(mat)
    if parent:
        o.parent = parent
    return o


# ------------------------------------------------------------------ cells
def cell_row(z, zb, h, wall, mat, x=(-2.2, 2.2), w=.34, off=0.0, depth=3.0, seed=0, name="row"):
    """One row of hollow wood cells (tubes along Y, open towards the camera at y=0). Origin at its bottom."""
    r = random.Random(seed)
    V, F = [], []
    xx = x[0] - off * w
    K = 20
    while xx < x[1]:
        ww = w * r.uniform(.85, 1.15)
        cx, cz = xx + ww / 2, h / 2
        o = len(V)
        out, inn = [], []
        for k in range(K):
            a = 2 * math.pi * (k + .5) / K
            c, s = math.cos(a), math.sin(a)
            m = max(abs(c), abs(s))
            out.append((cx + c / m * ww / 2, cz + s / m * h / 2))
            e = 2 / 3.4
            c2, s2 = math.copysign(abs(c) ** e, c), math.copysign(abs(s) ** e, s)
            inn.append((cx + c2 * (ww / 2 - wall), cz + s2 * (h / 2 - wall)))
        mid = [((a[0] * .35 + b[0] * .65), (a[1] * .35 + b[1] * .65)) for a, b in zip(out, inn)]
        V += [(p[0], .02, p[1]) for p in out] + [(p[0], 0, p[1]) for p in mid] + [(p[0], .035, p[1]) for p in inn] + [(p[0], depth, p[1]) for p in inn]
        for ring in range(3):
            for k in range(K):
                k2 = (k + 1) % K
                a, b = o + ring * K, o + (ring + 1) * K
                F.append((a + k, a + k2, b + k2, b + k))
        xx += ww
    ob = _mesh(z, name, V, F, mat)
    ob.location = (0, 0, zb)
    return ob


def cells(z, rows, mats, grow=None, start=0.0, w=.34):
    """rows: list of (height, wall, mat index). grow: list of (f0, f1) or None per row. Returns top z."""
    zb = start
    for i, (h, wall, mi) in enumerate(rows):
        o = cell_row(z, zb, h, wall, mats[mi], off=.5 * (i % 2), seed=i, w=w)
        if grow and grow[i]:
            f0, f1 = grow[i]
            z.show_at(o, f0); z.key(o, 1, scale=(1, 1, .001)); z.key(o, f0, scale=(1, 1, .001)); z.key(o, f1, scale=(1, 1, 1))
        zb += h
    return zb
