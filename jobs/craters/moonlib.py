"""Moon ground with craters (whole or sliced open), shock waves and ejecta."""
import math, random
import bpy
import numpy as np


def crater_h(X, Y, cx, cy, R, depth=None, rim=None, sx=1.0, sy=1.0, seed=0.0):
    """Averaged over a few radii, so the rim is rounded instead of a sharp crest."""
    ks = (.90, .95, 1.0, 1.05, 1.10)
    return sum(_crater(X, Y, cx, cy, R * k, depth or R * .42, rim or R * .12, sx, sy, seed) for k in ks) / len(ks)


def _crater(X, Y, cx, cy, R, depth, rim, sx, sy, seed):
    dx, dy = (X - cx) / sx, (Y - cy) / sy
    a = np.arctan2(dy, dx)
    q = np.sqrt(dx * dx + dy * dy) / R / (1 + 0.01 * np.sin(5 * a + seed) + 0.006 * np.sin(11 * a + 2 * seed))
    inside = -depth + (depth + rim) * np.clip(q, 0, 1) ** 2.4
    out = rim * np.clip(q, 1, None) ** -3.6
    rays = 1 + 0.22 * np.sin(17 * a + seed) * np.exp(-((q - 1.7) / 0.7) ** 2)
    return np.where(q < 1, inside, out * rays)


def rough(X, Y):
    v = 0
    for f, amp, p in ((0.55, .05, 0), (1.3, .025, 1), (3.1, .012, 2), (7.3, .005, 3), (15.1, .0025, 5)):
        v = v + amp * (np.sin(f * X + 1.7 * p + 0.8 * np.sin(f * .7 * Y + p)) * np.cos(f * 1.13 * Y + 2.1 * p))
    return v


def field(n=70, seed=4, area=(-11, 11), keep=3.0, rmin=.1, rmax=.9):
    r = random.Random(seed)
    out = []
    while len(out) < n:
        x, y = r.uniform(*area), r.uniform(*area)
        R = rmin + (rmax - rmin) * r.random() ** 3
        if math.hypot(x, y) < keep + R * 1.4 or any(math.hypot(x - a, y - b) < (R + q) * 1.1 for a, b, q in out):
            continue
        out.append((x, y, R))
    return out


def moon_mat(z, repeat=.45):
    import ph
    m = ph.material("moon_dusted_05", repeat, tint="#dfe6f2", bump=1.3)
    return m


def ground(z, craters=(), main=(), x=(-12, 12), y=(-12, 12), n=420, cut=False, depth=9.0, small=None, fine=None):
    """Moon surface. `craters` are always there; `main` (list of crater_h kwargs) goes in shape key 'full',
    `small` in key 'small' (animate their value). cut=True: slab sliced at y[0] with a visible cut face."""
    import ph
    def axis(a, b, n):
        if not fine:
            return np.linspace(a, b, n)
        t = np.linspace(-1, 1, n)
        lo, hi = a, b                       # denser near 0
        s = np.sign(t) * (0.3 * abs(t) + 0.7 * abs(t) ** 3)
        g = np.where(s < 0, -s * lo, s * hi)
        return np.unique(g)
    xs = axis(*x, n)
    ys = np.linspace(0, 1, n // 2) ** 1.8 * y[1] if cut else axis(*y, n)
    X, Y = np.meshgrid(xs, ys)
    H = rough(X, Y)
    for cx, cy, R in craters:
        H = H + crater_h(X, Y, cx, cy, R, seed=cx * 9)
    ny, nx = X.shape
    idx = np.arange(nx * ny).reshape(ny, nx)
    F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)

    def co(h):
        return np.stack([X, Y, h], -1).reshape(-1, 3)
    objs = [_mesh(z, "ground", co(H), F, moon_mat(z))]
    deltas = {}
    for key, lst in (("small", small), ("full", main)):
        if lst:
            d = 0
            for kw in lst:
                d = d + crater_h(X, Y, **kw)
            deltas[key] = d
    for k, d in deltas.items():
        _key(objs[0], k, co(H + d))
    if cut:
        soil = ph.material("moon_dusted_05", .9, tint="#a3a7ae", bump=1.5, name="soil")
        rock = ph.material("rock_boulder_dry", .8, tint="#74777e", bump=1.7, name="bed")
        for nm, mat, t0, t1 in (("soil", soil, 0.0, .5), ("bed", rock, .5, depth)):
            rows = 14
            def strip(h):
                top = h[0]
                wob = .05 * np.sin(2.1 * xs) + .03 * np.sin(5.3 * xs + 1)
                a = np.minimum(top, 9) if t0 == 0 else np.minimum(-t0 + wob, top - .02)
                b = np.minimum(-t1 + (wob if nm == "soil" else 0), top - .02)
                k = np.linspace(0, 1, rows)[:, None]
                zz = a * (1 - k) + b * k
                return np.stack([np.tile(xs, (rows, 1)), np.zeros((rows, nx)), zz], -1).reshape(-1, 3)
            ii = np.arange(nx * rows).reshape(rows, nx)
            f = np.stack([ii[:-1, :-1], ii[1:, :-1], ii[1:, 1:], ii[:-1, 1:]], -1).reshape(-1, 4)
            o = _mesh(z, nm, strip(H), f, mat, smooth=False)
            for k, d in deltas.items():
                _key(o, k, strip(H + d))
            objs.append(o)
    return objs


def _mesh(z, name, co, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(co)); me.vertices.foreach_set("co", co.astype(np.float32).ravel())
    me.loops.add(faces.size); me.loops.foreach_set("vertex_index", faces.astype(np.int32).ravel())
    me.polygons.add(len(faces)); me.polygons.foreach_set("loop_start", np.arange(0, faces.size, 4, dtype=np.int32))
    me.update(calc_edges=True); me.validate()
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me)
    z._link(o); me.materials.append(mat)
    return o


def _key(o, name, co):
    if not o.data.shape_keys:
        o.shape_key_add(name="Basis")
    k = o.shape_key_add(name=name)
    k.data.foreach_set("co", co.astype(np.float32).ravel())
    k.value = 0


def morph(objs, name, vals):
    for o in objs:
        k = o.data.shape_keys.key_blocks[name]
        for f, v in vals:
            k.value = v; k.keyframe_insert("value", frame=int(f))


def space(z, sun=(-6, -4, 4.5), energy=4.2, fill=.05, stars=True):
    z.world("#0a0c12", 1.0)
    import bpy as b
    s = z.light("SUN", sun, energy * 1.9, "#fff6ea", target=(0, 0, 0)); s.data.angle = .01
    f = z.light("SUN", (3, -8, 5), energy * fill * 3, "#b9cbff", target=(0, 0, 0)); f.data.angle = 1.0
    if stars:
        r = random.Random(3)
        m = z.mat("#eef3ff", emit=2.2)
        for i in range(260):
            a, e = r.uniform(0, 2 * math.pi), r.uniform(.02, 1.4)
            d = 90
            z.ball(r.uniform(.05, .16), (d * math.cos(e) * math.cos(a), d * math.cos(e) * math.sin(a), d * math.sin(e)), material=m, seg=8, name="star")


def debris(z, f0, n=120, c=(0, 0, 0), reach=(1.6, 4.5), up=(1.0, 3.2), dur=(28, 55), half=True, seed=2, size=(.012, .05), mat=None, ax=1.0):
    r = random.Random(seed)
    for i in range(n):
        a = r.uniform(0.05, math.pi - .05) if half else r.uniform(0, 2 * math.pi)
        L, H, D = r.uniform(*reach), r.uniform(*up), r.randint(*dur)
        s = f0 + r.randint(0, 5)
        o = z.blob(r.uniform(*size), c, "#8a847c", lumpy=.7, seed=i % 9, material=mat, name=f"eject{i}")
        z.key(o, 1, location=c, scale=.001); z.key(o, s, "LINEAR", location=c, scale=.001)
        for k in range(1, 8):
            t = k / 7
            z.key(o, s + int(D * t), "LINEAR", location=(c[0] + L * t * math.cos(a) * ax, c[1] + L * t * math.sin(a), c[2] + 4 * H * t * (1 - t) + .03 * t), scale=1)
