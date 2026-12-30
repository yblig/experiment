"""Cheese with real carved holes (animated booleans), hay, milk."""
import math, random
import bpy, bmesh
from mathutils import Vector


def cheese_mat(z, colour="#f3bd42", name="cheese"):
    m = z.real(colour, "organic", amount=.10)
    m.name = name
    p = m.node_tree.nodes["Principled BSDF"]
    for k, v in (("Roughness", .42), ("Coat Weight", .18), ("Coat Roughness", .3), ("Subsurface Weight", .35), ("Subsurface Scale", .03),
                 ("Subsurface Radius", (1, .6, .25))):
        p.inputs[k].default_value = v
    return m


def wedge(z, R=.24, h=.13, a0=-28, a1=28, parent=None, colour="#f3bd42", rind="#b9803a", bevel=.004, n=40):
    """Slice of a wheel. Its tip is at the origin and it opens towards +X; bottom at z=0."""
    bm = bmesh.new()
    pts = [(0, 0)] + [(R * math.cos(math.radians(a0 + (a1 - a0) * i / n)), R * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
    lo = [bm.verts.new((x, y, 0)) for x, y in pts]; hi = [bm.verts.new((x, y, h)) for x, y in pts]
    k = len(pts)
    bm.faces.new(lo[::-1]).material_index = 1; bm.faces.new(hi).material_index = 1
    for i in range(k):
        j = (i + 1) % k
        f = bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
        f.material_index = 1 if 1 <= i < k - 1 else 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = z._mesh_obj("wedge", bm, (0, 0, 0), cheese_mat(z, colour), smooth=False, parent=parent)
    rm = z.real(rind, "leather"); o.data.materials.append(rm)
    b = o.modifiers.new("bev", "BEVEL"); b.width = bevel; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = .7
    return o


def block(z, size, loc, colour="#f3bd42", parent=None):
    o = z.box(size, loc, bevel=0, material=cheese_mat(z, colour), parent=parent, name="block")
    return o


def carve(z, obj, holes, parent=None, colour="#e9b849", seg=40):
    """holes: [(x, y, z, r)] in the object's parent space. Returns the cutters: key their scale to grow a hole."""
    col = bpy.data.collections.new("cutters")
    bpy.context.scene.collection.children.link(col)
    m = cheese_mat(z, colour, "holewall")
    m.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = .55
    out = []
    for i, (x, y, zz, r) in enumerate(holes):
        c = z.ball(r, (x, y, zz), material=m, seg=seg, parent=parent, name=f"cut{i}")
        q = random.Random(i)
        c.scale = tuple(q.uniform(.94, 1.06) for _ in range(3))
        c["s"] = list(c.scale)
        bpy.context.scene.collection.objects.unlink(c); col.objects.link(c)
        c.hide_render = True; c.display_type = "WIRE"
        out.append(c)
    b = obj.modifiers.new("holes", "BOOLEAN")
    b.operation = "DIFFERENCE"; b.operand_type = "COLLECTION"; b.collection = col; b.solver = "EXACT"
    b.material_mode = "TRANSFER"
    try:
        b.use_self = True
    except Exception:
        pass
    return out


def grow(z, c, keys):
    for f, v in keys:
        z.key(c, int(f), scale=tuple(max(.002, v) * s for s in c["s"]))


def straw_mat(z, colour="#c9a24a"):
    m = z.real(colour, "leather", amount=.8)
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Coat Weight"].default_value = .1; p.inputs["Roughness"].default_value = .6
    return m


def hay(z, L=.05, r=.0012, seed=0, loc=(0, 0, 0), mat=None, parent=None):
    q = random.Random(seed)
    b = q.uniform(-.18, .18) * L
    t = z.tube([(-L / 2, 0, 0), (-L / 6, b, b * .6), (L / 6, b * .8, -b * .4), (L / 2, 0, b * .3)], r, material=mat, name="hay", parent=parent)
    t.location = loc
    t.rotation_euler = [q.uniform(0, 6.3) for _ in range(3)]
    return t


def milk_mat(z):
    m = z.real("#fbf6ea", "glossy")
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Subsurface Weight"].default_value = .4; p.inputs["Subsurface Scale"].default_value = .02
    p.inputs["Roughness"].default_value = .14
    return m


def ripples(z, centre, f0, r, mat, n=3, rad=.0012):
    for i in range(n):
        t = z.torus(1, rad / r, centre, material=mat, name="ripple")
        t.scale = (.001,) * 3
        z.key(t, 1, scale=.001); z.key(t, f0 + 5 * i, "LINEAR", scale=.001)
        z.key(t, f0 + 5 * i + 1, "LINEAR", scale=.12 * r); z.key(t, f0 + 5 * i + 40, "LINEAR", scale=(r, r, r * .15))


def bubble_mat(z, tint="#ffffff"):
    """Clear bubble: see-through in the middle, bright at the edge."""
    m = bpy.data.materials.new("bubble"); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*z.rgb(tint), 1); p.inputs["Roughness"].default_value = .04
    p.inputs["Emission Color"].default_value = (*z.rgb(tint), 1); p.inputs["Emission Strength"].default_value = .12
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = .35
    r = N.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = .05; r.inputs["To Max"].default_value = .85
    L.new(lw.outputs["Facing"], r.inputs["Value"]); L.new(r.outputs["Result"], p.inputs["Alpha"])
    return m
