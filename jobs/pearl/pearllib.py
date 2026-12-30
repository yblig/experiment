"""Oysters, nacre, sea light, boring worm."""
import math, random
import bpy, bmesh
import numpy as np


def nacre(z, base="#f4ece4", rough=.16, bump=.0, name="nacre"):
    """Mother-of-pearl: cream with soft pink / green shifting with the viewing angle."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N["Principled BSDF"]
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = .45
    tc = N.new("ShaderNodeTexCoord"); ns = N.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 3.0
    L.new(tc.outputs["Object"], ns.inputs["Vector"])
    ad = N.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = .45; ad.inputs[2].default_value = -.22
    L.new(ns.outputs["Fac"], ad.inputs[0])
    ad2 = N.new("ShaderNodeMath"); ad2.operation = "ADD"; L.new(lw.outputs["Facing"], ad2.inputs[0]); L.new(ad.outputs[0], ad2.inputs[1])
    r = N.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    e[0].position = 0; e[0].color = (*z.rgb(base), 1); e[1].position = 1; e[1].color = (*z.rgb("#b3c2f2"), 1)
    for pos, col in ((.25, "#f9c9cc"), (.45, "#cfeecb"), (.65, "#f2b2d6"), (.82, "#9fdfe2")):
        q = e.new(pos); q.color = (*z.rgb(col), 1)
    L.new(ad2.outputs[0], r.inputs["Fac"]); L.new(r.outputs["Color"], p.inputs["Base Color"])
    for k, v in (("Roughness", rough), ("Coat Weight", .8), ("Coat Roughness", .06), ("Subsurface Weight", .15), ("Subsurface Scale", .02), ("Metallic", .15)):
        p.inputs[k].default_value = v
    if bump:
        b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump
        L.new(ns.outputs["Fac"], b.inputs["Height"]); L.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def grid_mesh(z, name, co, mat, parent=None, closed=True):
    """co: (rows, cols, 3) array; cols wrap round when closed."""
    nr, nc = co.shape[:2]
    idx = np.arange(nr * nc).reshape(nr, nc)
    j2 = np.roll(idx, -1, 1) if closed else idx[:, 1:]
    a = idx if closed else idx[:, :-1]
    f = np.stack([a[:-1], j2[:-1], j2[1:], a[1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name)
    me.from_pydata(co.reshape(-1, 3).tolist(), [], f.tolist()); me.update()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); z._link(o); me.materials.append(mat)
    if parent: o.parent = parent
    return o


def outline(a):
    return 1 + .16 * np.sin(a) + .05 * np.sin(2 * a + 1) + .035 * np.sin(3 * a + .5) + .02 * np.sin(7 * a) + .012 * np.sin(13 * a + 2)


_mesh_cache = {}


def valve(z, R=.1, parent=None, seed=0, up=True, mats=None, nr=44, na=150):
    """One half of an oyster shell: rough layered outside, pearly inside. Rim in z=0, hinge at -Y (a=-90)."""
    q = np.linspace(0, 1, nr)[:, None]; a = np.linspace(0, 2 * np.pi, na, endpoint=False)[None]
    w = outline(a)
    x, y = q * w * np.cos(a), q * w * np.sin(a)
    ruff = .045 * q ** 5 * np.sin(8 * a + seed) + .02 * q ** 4 * np.sin(17 * a + 2 * seed)
    dome = .30 * (1 - q ** 2.4) ** .8
    steps = 9 * q + .35 * np.sin(5 * a + seed) + .2 * np.sin(11 * a + 2)
    fr = steps - np.floor(steps)
    ridge = .035 * (1 - fr) * q ** .5 * (1 - q ** 14) + .012 * np.sin(21 * a + 7 * q) * q
    s = 1 if up else -1
    out = np.stack([x, y, s * (dome + ridge + .03) + ruff], -1) * R
    inn = np.stack([x * .985, y * .985, s * (dome * .86 + .002 * np.sin(9 * q)) + ruff], -1) * R
    return grid_mesh(z, "shell_out", out, mats[0], parent), grid_mesh(z, "shell_in", inn, mats[1], parent)


def shell_mats(z, R=.1):
    import ph
    return ph.material("rock_boulder_dry", 5 * .1 / R, tint="#c9bfae", bump=1.6, name="shellrough"), nacre(z, bump=.08)


def body(z, R=.1, parent=None, seed=0):
    """Soft body: creamy lump with a frilly dark mantle edge."""
    q = np.linspace(0, 1, 40)[:, None]; a = np.linspace(0, 2 * np.pi, 180, endpoint=False)[None]
    w = outline(a) * .84
    h = -.15 + .13 * (1 - q ** 3) + .02 * np.sin(4 * a + 5 * q) * q + .016 * np.sin(9 * q + 2 * np.sin(a))
    fr = .05 * q ** 8 * np.sin(34 * a + 3 * np.sin(5 * a)) + .05 * q ** 8
    co = np.stack([q * w * np.cos(a), q * w * np.sin(a), h + fr], -1) * R
    m = z.real("#e0bd95", "organic", amount=.5)
    p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Subsurface Scale"].default_value = .1 * R
    o = grid_mesh(z, "flesh", co, m, parent)
    k = 31; dark = z.real("#5a4a48", "organic", amount=.6)
    grid_mesh(z, "mantle_edge", co[k:] + np.array([0, 0, .006 * R]), dark, parent)
    return o


def oyster(z, R=.1, loc=(0, 0, 0), rot=0, opening=0, parent=None, seed=0, flesh=True, mats=None, tilt=0):
    """Returns (pivot, lid). The lid turns round the hinge (back, +Y after placing): key lid rotation x."""
    piv = z.empty("oyster", loc, parent); piv.rotation_euler = (math.radians(tilt), 0, math.radians(rot))
    mats = mats or shell_mats(z, R)
    valve(z, R, piv, seed, False, mats)
    if flesh:
        body(z, R, piv, seed)
    lid = z.empty("lid", (0, .98 * R, 0), piv)
    for o in valve(z, R, lid, seed + 1, True, mats):
        o.location = (0, -.98 * R, .004 * R)
    lid.rotation_euler = (math.radians(-opening), 0, 0)
    return piv, lid


def fog(z, colour="#2b86a6", near=1.0, far=9.0, top=.97, skip=()):
    """Everything fades into blue water with distance (cheap underwater haze)."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.startswith(skip or ("~",)) or m.get("fog"):
            continue
        N, L = m.node_tree.nodes, m.node_tree.links
        out = next((n for n in N if n.type == "OUTPUT_MATERIAL"), None)
        if not out or not out.inputs["Surface"].links: continue
        src = out.inputs["Surface"].links[0].from_socket
        cd = N.new("ShaderNodeCameraData"); mr = N.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = near; mr.inputs["From Max"].default_value = far; mr.inputs["To Max"].default_value = top
        mr.interpolation_type = "SMOOTHSTEP"
        lp = N.new("ShaderNodeLightPath"); mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"
        em = N.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*z.rgb(colour), 1)
        mx = N.new("ShaderNodeMixShader")
        L.new(cd.outputs["View Distance"], mr.inputs["Value"]); L.new(mr.outputs["Result"], mu.inputs[0]); L.new(lp.outputs["Is Camera Ray"], mu.inputs[1])
        L.new(mu.outputs[0], mx.inputs["Fac"]); L.new(src, mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs["Surface"])
        m["fog"] = 1


def sea(z, colour="#2b86a6", floor=True, size=60, strength=.9):
    import ph
    ph.hdri("brown_photostudio_02", strength, show=False, blur_colour=colour)
    s = z.light("SUN", (1.5, -2, 6), 3.2, "#d9f6ff", target=(0, 0, 0)); s.data.angle = .12
    if floor:
        n = 260
        x = np.linspace(-1, 1, n); x = np.sign(x) * (np.abs(x) ** 2.2) * size / 2
        X, Y = np.meshgrid(x, x)
        H = .012 * np.sin(9 * X + 2 * np.sin(4 * Y)) + .02 * np.sin(2.3 * X + 1) * np.cos(3.1 * Y) + .006 * np.sin(23 * Y + 3 * np.sin(6 * X))
        o = grid_mesh(z, "seabed", np.stack([X, Y, H - .02], -1), ph.material("coast_sand_01", 1.6, tint="#e8efe4", bump=1.4), closed=False)
        return o


def motes(z, F, n=40, box=(1, 1, 1), c=(0, 0, 0), r=.002, seed=4):
    q = random.Random(seed); m = z.mat("#e6fbff", .3, emit=.6, name="mote")
    for i in range(n):
        p = [c[k] + q.uniform(-1, 1) * box[k] for k in range(3)]
        b = z.ball(r * q.uniform(.4, 1.2), p, material=m, seg=8, name="mote")
        z.key(b, 1, "LINEAR", location=tuple(p)); z.key(b, F, "LINEAR", location=(p[0] + q.uniform(-.1, .1) * box[0], p[1], p[2] + .12 * box[2]))


class Worm:
    """Segmented parasite. path: fn(s) -> (x, y, z), s in metres from the head backwards along its route."""

    def __init__(self, z, n=22, r=.07, gap=.055, colour="#c4473c"):
        self.z, self.n, self.gap = z, n, gap
        self.m = z.real(colour, "organic", amount=.5); band = z.real("#8f2a28", "organic", amount=.5)
        self.seg = []
        for i in range(n):
            t = i / (n - 1)
            k = r * (.62 + .38 * math.sin(math.pi * min(1, .25 + t * 1.0)) ** .7) * (1 if t < .8 else 1 - (t - .8) * 3.4)
            self.seg.append(z.ball(max(.01, k), (0, 0, 0), material=self.m if i % 3 else band, seg=24, name="worm"))
        h = self.seg[0]
        for sx in (-1, 1):
            z.ball(r * .16, (sx * r * .42, -r * .62, -r * .1), material=z.real("#120808", "glossy"), seg=16, parent=h, name="eye")

    def crawl(self, F, head, path, wig=.02, every=3):
        """head(f) -> distance travelled at frame f. path(d) -> point."""
        for f in range(1, F + every, every):
            d = head(f)
            for i, s in enumerate(self.seg):
                p = path(d - i * self.gap)
                w = wig * math.sin(f * .45 - i * .7)
                self.z.key(s, f, "LINEAR", location=(p[0] + w, p[1] + .4 * w, p[2]))


def layer(z, name, top, bot, mat, x=(-6, 6), depth=5.0, n=160, m2=None):
    """Slab with wavy top / bottom (functions of x, y), its cut face at y=0. Closed mesh, ready for booleans."""
    xs = np.linspace(*x, n); ys = np.linspace(0, 1, 26) ** 1.6 * depth
    bm = bmesh.new()
    T = [[bm.verts.new((a, b, top(a, b))) for a in xs] for b in ys]
    B = [[bm.verts.new((a, b, bot(a, b))) for a in xs] for b in ys]
    nx, ny = len(xs), len(ys)
    for j in range(ny - 1):
        for i in range(nx - 1):
            bm.faces.new((T[j][i], T[j][i + 1], T[j + 1][i + 1], T[j + 1][i])).smooth = True
            bm.faces.new((B[j][i], B[j + 1][i], B[j + 1][i + 1], B[j][i + 1])).smooth = True
    for i in range(nx - 1):
        bm.faces.new((B[0][i], B[0][i + 1], T[0][i + 1], T[0][i])); bm.faces.new((B[-1][i], T[-1][i], T[-1][i + 1], B[-1][i + 1]))
    for j in range(ny - 1):
        bm.faces.new((B[j][0], T[j][0], T[j + 1][0], B[j + 1][0])); bm.faces.new((B[j][-1], B[j + 1][-1], T[j + 1][-1], T[j][-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); z._link(o); me.materials.append(mat)
    return o


def cutter(z, objs, cut):
    cut.hide_render = True
    for o in objs:
        b = o.modifiers.new("cut", "BOOLEAN"); b.object = cut; b.operation = "DIFFERENCE"; b.solver = "EXACT"


def rings(z, r0, r1, n, parent=None, y=-.004, f0=None, step=3, dur=16, seg=96):
    """Cut pearl: n nested discs seen from -Y, smallest in front. f0: they appear one after the other. Returns discs."""
    cols = ["#f6ede2", "#e2c9c2", "#eef0e2", "#d8c6d6", "#f3e3d2", "#c9d6d6"]
    out = []
    for i in range(n):
        r = r0 + (r1 - r0) * (i + 1) / n
        k = nacre(z, cols[i % 6], rough=.25)
        N, L = k.node_tree.nodes, k.node_tree.links
        for l in list(N["Principled BSDF"].inputs["Base Color"].links): L.remove(l)
        N["Principled BSDF"].inputs["Base Color"].default_value = (*z.rgb(cols[i % 6]), 1)
        d = z.cyl(r, .010, (0, y * (n - i), 0), material=k, seg=seg, rot=(90, 0, 0), parent=parent, name=f"ring{i}")
        if f0 is not None:
            s = f0 + i * step; q = (r - (r1 - r0) / n) / r
            z.key(d, 1, scale=.001); z.key(d, max(2, s), scale=.001 if i == 0 else q * .98); z.key(d, max(2, s) + dur, scale=1)
            if i: z.show_at(d, max(2, s))
        out.append(d)
    return out
