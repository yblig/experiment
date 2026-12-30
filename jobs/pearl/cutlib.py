"""Cut-open (cross-section) shapes, crystals and foam for What If Lab stories."""
import math, random
import bpy, bmesh
import numpy as np


def lump(d, seed=0.0, amp=0.06):
    x, y, z = d
    s = seed
    v = (math.sin(2.3 * x + 1.7 * y + s) + math.sin(3.1 * y - 2.2 * z + 2 * s) + math.sin(2.7 * z + 1.9 * x + 3 * s)) / 3
    v += 0.45 * (math.sin(6.1 * x + 5 * z + s) + math.sin(7.3 * y + 4 * x - s) + math.sin(6.7 * z - 5 * y + 2 * s)) / 3
    v += 0.18 * (math.sin(15 * x + 11 * y + s) + math.sin(17 * z + 13 * x) + math.sin(14 * y - 12 * z + s)) / 3
    return 1 + amp * v


def geode_shape(R=0.5, seed=1.3, amp=0.09):
    return lambda d: tuple(R * lump(d, seed, amp) * c * k for c, k in zip(d, (1.0, 0.95, 0.95)))


def kernel_shape(R=0.42):
    def f(d):
        x, y, z = d
        r = R * (1 + 0.55 * max(0, -z) ** 3.2 - 0.10 * max(0, z) ** 5) * lump(d, 0.7, 0.025)
        return (r * x * 1.0, r * y * 0.72, r * z)
    return f


def _finish(z, bm, name, mat, parent, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return z._mesh_obj(name, bm, (0, 0, 0), mat, smooth=smooth, parent=parent)


def half(z, shape, k=1.0, side=1, mat=None, parent=None, name="half", nt=40, np_=96):
    """Curved half surface of `shape` scaled by k. side=+1: the half away from the camera (y>0)."""
    bm = bmesh.new()
    pole = bm.verts.new(tuple(k * c for c in shape((0, side, 0))))
    prev = None
    for i in range(1, nt + 1):
        t = math.pi / 2 * i / nt
        row = []
        for j in range(np_):
            p = 2 * math.pi * j / np_
            d = (math.sin(t) * math.cos(p), side * math.cos(t), math.sin(t) * math.sin(p))
            row.append(bm.verts.new(tuple(k * c for c in shape(d))))
        for j in range(np_):
            j2 = (j + 1) % np_
            if prev is None:
                bm.faces.new((pole, row[j], row[j2]))
            else:
                bm.faces.new((prev[j], row[j], row[j2], prev[j2]))
        prev = row
    return _finish(z, bm, name, mat, parent)


def ring(z, shape, a, b, y=0.0, mat=None, parent=None, name="ring", np_=144, outer=None, wob=0.0):
    """Flat cut face (y = const) between fractions a > b of the outline (b=0 fills it).
    outer: absolute radius for the outside edge instead (a big slab with a hole)."""
    bm = bmesh.new()
    A, B = [], []
    for j in range(np_):
        p = 2 * math.pi * j / np_
        d = (math.cos(p), 0, math.sin(p))
        s = shape(d)
        w = 1 + wob * math.sin(5 * p + 9 * b) * 0.5 + wob * math.sin(11 * p + 5 * a) * 0.4
        A.append(bm.verts.new((outer * d[0], y, outer * d[2]) if outer else (a * s[0], y, a * s[2])))
        if b > 0:
            B.append(bm.verts.new((b * w * s[0], y, b * w * s[2])))
    if b > 0:
        for j in range(np_):
            j2 = (j + 1) % np_
            bm.faces.new((A[j], A[j2], B[j2], B[j]))
    else:
        bm.faces.new(A)
    return _finish(z, bm, name, mat, parent, smooth=False)


def crystal_mat(z, base="#b67ad8", tip="#520f86", purple=1.0, glow=0.0):
    """Quartz: pale at the root, coloured at the tip. Returns (material, value node to key 0..1)."""
    m = bpy.data.materials.new("crystal")
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N.get("Principled BSDF")
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "tip"
    ramp = N.new("ShaderNodeMix"); ramp.data_type = "RGBA"
    ramp.inputs[6].default_value = (*z.rgb(base), 1); ramp.inputs[7].default_value = (*z.rgb(tip), 1)
    L.new(at.outputs["Fac"], ramp.inputs["Factor"])
    white = N.new("ShaderNodeMix"); white.data_type = "RGBA"
    val = N.new("ShaderNodeValue"); val.outputs[0].default_value = purple
    L.new(val.outputs[0], white.inputs["Factor"])
    white.inputs[6].default_value = (*z.rgb("#eef0f4"), 1)
    L.new(ramp.outputs[2], white.inputs[7])
    L.new(white.outputs[2], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.09
    p.inputs["Transmission Weight"].default_value = 0.35
    p.inputs["IOR"].default_value = 1.54
    p.inputs["Coat Weight"].default_value = 0.8
    p.inputs["Coat Roughness"].default_value = 0.03
    if glow:
        L.new(white.outputs[2], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = glow
    return m, val


def key_value(node, frame, v):
    node.outputs[0].default_value = v
    node.outputs[0].keyframe_insert("default_value", frame=frame)


def crystals(z, shape, k, n=900, lmin=0.05, lmax=0.13, mat=None, parent=None, side=1, seed=5, grow=None):
    """Hexagonal points standing on the inside of the half cavity `shape`*k, aiming inwards.
    grow=(f0, f1): they grow from the wall between those frames."""
    rnd = random.Random(seed)
    from mathutils import Vector
    verts, faces, tips, flat = [], [], [], []
    ga = math.pi * (3 - 5 ** 0.5)
    for i in range(n):
        u = 0.1 + 0.9 * (i + 0.5) / n
        cy = u                       # cos(angle from the pole): even spread over the half sphere
        s = math.sqrt(1 - cy * cy)
        p = ga * i + rnd.uniform(-0.15, 0.15)
        d = (s * math.cos(p), side * cy, s * math.sin(p))
        b = Vector(shape(d)) * k
        ax = (-b.normalized() + Vector([rnd.uniform(-0.38, 0.38) for _ in range(3)])).normalized()
        if ax.y * side < -0.55:
            ax.y *= 0.4; ax.normalize()
        ln = rnd.uniform(lmin, lmax) * (1.25 if rnd.random() < 0.12 else 1)
        ln *= 0.55 + 0.45 * min(1, u / 0.45)      # smaller points near the cut edge
        r = ln * rnd.uniform(0.2, 0.3)
        e1 = ax.orthogonal().normalized(); e2 = ax.cross(e1)
        o = len(verts)
        for h, rr, t in ((-0.25, 1.0, 0.0), (0.62, 0.92, 0.6)):
            for q in range(6):
                a = q * math.pi / 3
                verts.append(b + ax * ln * h + (e1 * math.cos(a) + e2 * math.sin(a)) * r * rr * (1 + 0.15 * math.cos(3 * a + i)))
                tips.append(t); flat.append(b - ax * ln * 0.3)
        verts.append(b + ax * ln + (e1 * rnd.uniform(-.3, .3) + e2 * rnd.uniform(-.3, .3)) * r); tips.append(1.0)
        flat.append(b - ax * ln * 0.3)
        for q in range(6):
            q2 = (q + 1) % 6
            faces.append((o + q, o + q2, o + 6 + q2, o + 6 + q))
            faces.append((o + 6 + q, o + 6 + q2, o + 12))
    me = bpy.data.meshes.new("crystals")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    at = me.attributes.new("tip", "FLOAT", "POINT")
    at.data.foreach_set("value", tips)
    me.update()
    ob = bpy.data.objects.new("crystals", me)
    z._link(ob)
    if parent:
        ob.parent = parent
    me.materials.append(mat)
    if grow:
        ob.shape_key_add(name="Basis")
        sk = ob.shape_key_add(name="flat")
        sk.data.foreach_set("co", [c for v in flat for c in v])
        for f, v in ((1, 1.0), (grow[0], 1.0), (grow[1], 0.0)):
            sk.value = v
            sk.keyframe_insert("value", frame=f)
    return ob


# ------------------------------------------------------------ implicit surfaces (foam, popcorn flakes)

def surface(z, field, lo, hi, n=80, mat=None, parent=None, name="surf"):
    """Mesh of field(X, Y, Z) < 0 (numpy arrays), made with surface nets."""
    lo, hi = np.array(lo, float), np.array(hi, float)
    h = (hi - lo).max() / n
    dims = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(dims[i]) for i in range(3)]
    G = np.meshgrid(*ax, indexing="ij")
    V = field(*G).astype(np.float32)
    S = V < 0
    cd = dims - 1
    acc = np.zeros((*cd, 3)); cnt = np.zeros(cd)
    corner = lambda a, o: a[o[0]:o[0] + cd[0], o[1]:o[1] + cd[1], o[2]:o[2] + cd[2]]
    for axis in range(3):
        o1, o2 = [i for i in range(3) if i != axis]
        for a in (0, 1):
            for b in (0, 1):
                p = [0, 0, 0]; p[o1] = a; p[o2] = b
                q = list(p); q[axis] = 1
                v0, v1 = corner(V, p), corner(V, q)
                c = (v0 < 0) != (v1 < 0)
                t = np.where(c, v0 / np.where(c, v0 - v1, 1), 0)
                pos = np.zeros((*cd, 3)); pos[..., o1] = a; pos[..., o2] = b; pos[..., axis] = t
                acc += pos * c[..., None]; cnt += c
    act = cnt > 0
    idx = -np.ones(cd, int); idx[act] = np.arange(act.sum())
    I = np.stack(np.nonzero(act), -1)
    P = lo + h * (I + acc[act] / cnt[act][:, None])
    faces = []
    for axis in range(3):
        o1, o2 = (axis + 1) % 3, (axis + 2) % 3
        sl0 = [slice(None)] * 3; sl1 = [slice(None)] * 3
        sl0[axis] = slice(0, -1); sl1[axis] = slice(1, None)
        chg = S[tuple(sl0)] != S[tuple(sl1)]
        e = np.stack(np.nonzero(chg), -1)
        ok = (e[:, o1] > 0) & (e[:, o2] > 0) & (e[:, o1] < cd[o1]) & (e[:, o2] < cd[o2])
        e = e[ok]
        fl = S[tuple(e.T)]
        quad = []
        for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)):
            c = e.copy(); c[:, o1] -= 1 - a; c[:, o2] -= 1 - b
            quad.append(idx[tuple(c.T)])
        quad = np.stack(quad, -1)
        quad[~fl] = quad[~fl][:, ::-1]
        faces.append(quad)
    faces = np.concatenate(faces)
    me = bpy.data.meshes.new(name)
    me.from_pydata(P.tolist(), [], faces.tolist())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.update()
    ob = bpy.data.objects.new(name, me)
    z._link(ob)
    if parent:
        ob.parent = parent
    if mat:
        me.materials.append(mat)
    return ob


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def flake(z, R=0.5, seed=1, mat=None, parent=None, n=64, name="flake"):
    """A popped popcorn 'butterfly': clusters of puffy lobes."""
    rnd = random.Random(seed)
    balls = [((0, 0, 0), 0.42)]
    lobes = 9
    for i in range(lobes):
        cz = 1 - 2 * (i + 0.5) / lobes
        a = i * 2.4 + rnd.uniform(-.4, .4)
        s = math.sqrt(1 - cz * cz)
        d = (s * math.cos(a), s * math.sin(a), cz)
        q = rnd.uniform(0.5, 0.7)
        r = rnd.uniform(0.2, 0.32)
        c = tuple(q * x for x in d)
        balls.append((c, r))
        for _ in range(9):
            v = [rnd.gauss(0, 1) + 0.9 * x for x in d]
            l = math.sqrt(sum(x * x for x in v))
            balls.append((tuple(ci + r * 0.75 * x / l for ci, x in zip(c, v)), r * rnd.uniform(0.32, 0.55)))

    def f(X, Y, Z):
        out = None
        for (a, b, c), r in balls:
            dd = np.sqrt((X - a * R) ** 2 + (Y - b * R) ** 2 + (Z - c * R) ** 2) - r * R
            out = dd if out is None else smin(out, dd, 0.03 * R)
        w = 22 / R
        return out + 0.02 * R * np.sin(w * X + 2) * np.sin(w * Y + 1) * np.sin(w * Z)
    e = 1.25 * R
    return surface(z, f, (-e,) * 3, (e,) * 3, n, mat, parent, name)


def foam(z, lo, hi, cell=0.3, seed=2, mat=None, tunnel=None, n=110, name="foam", parent=None):
    """Solid full of round bubbles that touch and open into each other. tunnel=(x, z, r) keeps a
    clear path along Y for the camera."""
    rnd = random.Random(seed)
    lo_, hi_ = lo, hi
    pts = []
    gx = [int((hi[i] - lo[i]) / cell) + 1 for i in range(3)]
    for i in range(gx[0] + 1):
        for j in range(gx[1] + 1):
            for k in range(gx[2] + 1):
                off = 0.5 * ((j + k) % 2)
                pts.append((lo[0] + (i + off + rnd.uniform(-.28, .28)) * cell, lo[1] + (j + rnd.uniform(-.28, .28)) * cell,
                            lo[2] + (k + rnd.uniform(-.28, .28)) * cell, cell * rnd.uniform(0.44, 0.63)))

    def f(X, Y, Z):
        out = np.full(X.shape, 9.0)
        for a, b, c, r in pts:
            out = smin(out, np.sqrt((X - a) ** 2 + (Y - b) ** 2 + (Z - c) ** 2) - r, .09 * cell)
        if tunnel:
            out = smin(out, np.sqrt((X - tunnel[0]) ** 2 + (Z - tunnel[1]) ** 2) - tunnel[2] * (1 + 0.25 * np.sin(5 * Y)), 0.06)
        return -out
    return surface(z, f, lo_, hi_, n, mat, parent, name)


def grid_room(z, colour="#bfe6f2", line="#93c9da", y=2.2, floor_z=0.0, step=0.5, hdri_strength=0.9):
    """Plain light-blue room with a faint grid (physics look), lit by a studio HDRI."""
    import ph
    ph.hdri("brown_photostudio_02", hdri_strength, show=False, blur_colour=colour)
    m, l = z.mat(colour, 0.95), z.mat(line, 0.95)
    z.box((16, 0.1, 12), (0, y + 0.05, 0), material=m, bevel=0)
    z.box((16, 16, 0.1), (0, y - 8, floor_z - 0.05), material=m, bevel=0)
    for i in range(-8, 9):
        z.box((0.012, 0.01, 12), (i * step, y - 0.003, 0), material=l, bevel=0)
        z.box((0.012, 8, 0.01), (i * step, y - 4, floor_z), material=l, bevel=0)
    for i in range(0, 14):
        z.box((8.5, 0.01, 0.012), (0, y - 0.0045, floor_z + i * step), material=l, bevel=0)
        z.box((8.5, 0.012, 0.01), (0, y - i * step, floor_z + .0015), material=l, bevel=0)


def heat_glow(z, m, f_vals, hot="#ff5a10", scale=3.0, patchy=True):
    """Add a keyframed glow (lava / heat) to any Principled material. f_vals = [(frame, strength)]."""
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N.get("Principled BSDF")
    v = N.new("ShaderNodeValue")
    if patchy:
        tc = N.new("ShaderNodeTexCoord")
        n = N.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 5; n.inputs["Distortion"].default_value = 1.2
        L.new(tc.outputs["Object"], n.inputs["Vector"])
        r = N.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position = 0.36; r.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1)
        r.color_ramp.elements[1].position = 0.66; r.color_ramp.elements[1].color = (1, 1, 1, 1)
        L.new(n.outputs["Fac"], r.inputs["Fac"])
        cr = N.new("ShaderNodeValToRGB")
        cr.color_ramp.elements[0].position = 0.38; cr.color_ramp.elements[0].color = (*z.rgb("#7a0c00"), 1)
        cr.color_ramp.elements[1].position = 0.72; cr.color_ramp.elements[1].color = (*z.rgb("#ff9a1e"), 1)
        e = cr.color_ramp.elements.new(0.55); e.color = (*z.rgb("#ff3a06"), 1)
        L.new(n.outputs["Fac"], cr.inputs["Fac"]); L.new(cr.outputs["Color"], p.inputs["Emission Color"])
        mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
        L.new(r.outputs["Color"], mul.inputs[0]); L.new(v.outputs[0], mul.inputs[1])
        L.new(mul.outputs[0], p.inputs["Emission Strength"])
    else:
        L.new(v.outputs[0], p.inputs["Emission Strength"])
    p.inputs["Emission Color"].default_value = (*z.rgb(hot), 1)
    for f, s in f_vals:
        key_value(v, f, s)
    return v
