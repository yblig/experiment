"""
zd3d - a small toolkit for building Zack-D-Films-style 3D shots in Blender (bpy).

Every shot in a story file is a function `build(z, F)` where `z` is this module and
`F` is the number of frames in the shot. The function builds the scene, animates it
with the helpers below and must leave a camera set (z.camera(...) does that).

Conventions
  * Units are metres, Z is up, the "front" of the world faces -Y (cameras usually sit
    at negative Y looking toward +Y).
  * Frames start at 1. Use z.sec(t) to convert seconds -> frame inside the shot.
  * Colours are hex strings ("#e8b89a") or RGB tuples 0-1.
"""
import bpy, bmesh, math, random
from mathutils import Vector, Euler

FPS = 30
ENGINE = "WORKBENCH"   # set by setup(): "WORKBENCH" (fast) or "CYCLES" (pretty, slow)

# --------------------------------------------------------------------------- utils

def sec(t):
    """Seconds (from shot start) -> frame number."""
    return int(round(t * FPS)) + 1


def rgb(c):
    if isinstance(c, str):
        c = c.lstrip("#")
        v = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        # sRGB -> linear, so hex colours look like they do on screen
        return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in v)
    return tuple(c[:3])


def _link(obj, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    return obj


def _set_interp(kind):
    try:
        bpy.context.preferences.edit.keyframe_new_interpolation_type = kind
    except Exception:
        pass


def key(obj, frame, interp="BEZIER", **props):
    """Keyframe properties at a frame. key(o, 10, location=(0,0,1), rotation=(0,0,90), scale=1.2)
    rotation is in DEGREES. scale may be a number. interp: BEZIER (eased), LINEAR, CONSTANT."""
    _set_interp(interp)
    for name, val in props.items():
        if name in ("rotation", "rot"):
            obj.rotation_euler = [math.radians(a) for a in val]
            obj.keyframe_insert("rotation_euler", frame=frame)
        elif name in ("location", "loc"):
            obj.location = val
            obj.keyframe_insert("location", frame=frame)
        elif name == "scale":
            obj.scale = (val, val, val) if isinstance(val, (int, float)) else val
            obj.keyframe_insert("scale", frame=frame)
        else:
            setattr(obj, name, val)
            obj.keyframe_insert(name, frame=frame)
    _set_interp("BEZIER")


def pop_in(obj, frame, dur=8, final=None):
    """Object scales up from nothing with a little overshoot (the classic 'appear')."""
    final = final or tuple(obj.scale)
    s = lambda k: tuple(x * k for x in final)
    key(obj, frame, scale=s(0.001))
    key(obj, frame + int(dur * 0.65), scale=s(1.12))
    key(obj, frame + dur, scale=s(1.0))


def pop_out(obj, frame, dur=6):
    final = tuple(obj.scale)
    key(obj, frame, scale=final)
    key(obj, frame + dur, scale=tuple(x * 0.001 for x in final))


def move(obj, f0, f1, to, interp="BEZIER"):
    """Ease an object from where it is (at f0) to `to` (at f1)."""
    key(obj, f0, interp, location=tuple(obj.location))
    key(obj, f1, interp, location=to)


def spin(obj, f0, f1, turns=1.0, axis=2):
    r0 = [math.degrees(a) for a in obj.rotation_euler]
    r1 = list(r0); r1[axis] += 360 * turns
    key(obj, f0, "LINEAR", rotation=r0)
    key(obj, f1, "LINEAR", rotation=r1)


def wobble(obj, f0, f1, amount=0.05, every=3, seed=1):
    """Jitter location (shivering, vibrating, an earthquake...)."""
    rnd = random.Random(seed)
    base = Vector(obj.location)
    for f in range(f0, f1 + 1, every):
        off = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * amount
        key(obj, f, "LINEAR", location=tuple(base + off))
    key(obj, f1 + every, location=tuple(base))


def _vis(obj, frame, hidden):
    for o in [obj] + list(obj.children_recursive):
        o.hide_render = hidden
        o.hide_viewport = hidden
        o.keyframe_insert("hide_render", frame=frame)
        o.keyframe_insert("hide_viewport", frame=frame)


def hide(obj, frame):
    """Visible until `frame`, then gone (hard cut; children too)."""
    _vis(obj, max(1, frame - 1), False)
    _vis(obj, frame, True)


def show_at(obj, frame):
    """Invisible until `frame`, then there (hard cut; children too)."""
    _vis(obj, 1, True)
    _vis(obj, frame, False)

# ------------------------------------------------------------------- materials

_mat_cache = {}


def mat(color="#cccccc", rough=0.5, metal=0.0, emit=0.0, alpha=1.0, glass=False, name=None):
    """A material that looks right in both Workbench and Cycles."""
    k = (color if isinstance(color, str) else tuple(color), rough, metal, emit, alpha, glass)
    if k in _mat_cache and _mat_cache[k].name in bpy.data.materials:
        return _mat_cache[k]
    c = rgb(color)
    m = bpy.data.materials.new(name or "m")
    m.diffuse_color = (*c, alpha)          # Workbench uses these
    m.roughness = rough
    m.metallic = metal
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*c, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emit:
        p.inputs["Emission Color"].default_value = (*c, 1)
        p.inputs["Emission Strength"].default_value = emit
    if glass:
        p.inputs["Transmission Weight"].default_value = 1.0
        p.inputs["Roughness"].default_value = 0.05
    if alpha < 1:
        p.inputs["Alpha"].default_value = alpha
        for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
            try:
                setattr(m, attr, val)
            except Exception:
                pass
    _mat_cache[k] = m
    return m


def detail(m, kind="cloth", amount=1.0):
    """Add real-material detail to a material (procedural, no downloads): micro bump,
    subsurface, sheen or gloss. kind: skin, cloth, denim, hair, leather, glossy, organic, eye.
    Visible in CYCLES; harmless in WORKBENCH. Returns the same material."""
    if getattr(m, "_detail", None) == kind or m.get("detail") == kind:
        return m
    m["detail"] = kind
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    p = N.get("Principled BSDF")
    tc = N.new("ShaderNodeTexCoord")
    bump = N.new("ShaderNodeBump")
    L.new(bump.outputs["Normal"], p.inputs["Normal"])

    def noise(scale, detail=6.0, rough=0.6):
        n = N.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        L.new(tc.outputs["Object"], n.inputs["Vector"])
        return n

    def setin(name, v):
        try:
            p.inputs[name].default_value = v
        except Exception:
            pass

    if kind == "skin":
        n = noise(260, 8, 0.7)
        L.new(n.outputs["Fac"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.12 * amount
        setin("Subsurface Weight", 0.35)
        setin("Subsurface Radius", (1.0, 0.35, 0.2))
        setin("Subsurface Scale", 0.015)
        setin("Roughness", 0.42)
        setin("Specular IOR Level", 0.45)
    elif kind in ("cloth", "denim"):
        w = N.new("ShaderNodeTexWave")
        w.wave_type = "BANDS"
        w.inputs["Scale"].default_value = 260 if kind == "cloth" else 180
        w.inputs["Distortion"].default_value = 2.0
        L.new(tc.outputs["Object"], w.inputs["Vector"])
        n = noise(90, 4, 0.5)
        mx = N.new("ShaderNodeMath"); mx.operation = "ADD"
        L.new(w.outputs["Fac"], mx.inputs[0]); L.new(n.outputs["Fac"], mx.inputs[1])
        L.new(mx.outputs[0], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = (0.25 if kind == "cloth" else 0.4) * amount
        setin("Roughness", 0.88)
        setin("Sheen Weight", 0.6)
        setin("Sheen Roughness", 0.4)
        setin("Specular IOR Level", 0.25)
    elif kind == "hair":
        w = N.new("ShaderNodeTexWave")
        w.wave_type = "BANDS"; w.bands_direction = "Z"
        w.inputs["Scale"].default_value = 120
        w.inputs["Distortion"].default_value = 6.0
        w.inputs["Detail"].default_value = 4.0
        L.new(tc.outputs["Object"], w.inputs["Vector"])
        L.new(w.outputs["Fac"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.5 * amount
        setin("Roughness", 0.38)
        setin("Coat Weight", 0.25)
    elif kind == "leather":
        n = noise(180, 10, 0.75)
        L.new(n.outputs["Fac"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.2 * amount
        setin("Roughness", 0.4)
        setin("Coat Weight", 0.4)
    elif kind == "organic":
        n = noise(14, 6, 0.6)
        n2 = noise(90, 4, 0.5)
        mx = N.new("ShaderNodeMath"); mx.operation = "ADD"
        L.new(n.outputs["Fac"], mx.inputs[0]); L.new(n2.outputs["Fac"], mx.inputs[1])
        L.new(mx.outputs[0], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.35 * amount
        setin("Subsurface Weight", 0.5)
        setin("Subsurface Radius", (1.0, 0.3, 0.25))
        setin("Subsurface Scale", 0.05)
        setin("Roughness", 0.3)
        setin("Coat Weight", 0.6)
        setin("Coat Roughness", 0.08)
    elif kind in ("glossy", "eye"):
        n = noise(400, 2, 0.5)
        L.new(n.outputs["Fac"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.02
        setin("Roughness", 0.08 if kind == "glossy" else 0.25)
        setin("Coat Weight", 1.0)
        setin("Coat Roughness", 0.02)
    return m


def real(color="#cccccc", kind="cloth", rough=None, alpha=1.0, amount=1.0):
    """Shortcut: a new coloured material with real-material detail(kind)."""
    m = mat(color, 0.5 if rough is None else rough, alpha=alpha, name=f"{kind}")
    _mat_cache.pop(next((k for k, v in _mat_cache.items() if v is m), None), None)
    return detail(m, kind, amount)


SKIN = ["#f1c7a5", "#e0ac84", "#c68863", "#9a6644", "#6e4630"]


def assign(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj


def ghost(obj, alpha=0.25, color=None):
    """Make an object (and its children) see-through: the x-ray/cutaway look used to show
    what happens INSIDE something (a body, an engine, a wall)."""
    for o in [obj] + list(obj.children_recursive):
        if o.type == "MESH" and o.data.materials:
            base = o.data.materials[0]
            col = color or tuple(base.diffuse_color[:3])
            assign(o, mat(col, rough=0.3, alpha=alpha))

# ------------------------------------------------------------------- primitives

def _mesh_obj(name, bm, loc=(0, 0, 0), material=None, smooth=True, parent=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    if smooth:
        for poly in me.polygons:
            poly.use_smooth = True
    o = bpy.data.objects.new(name, me)
    _link(o)
    o.location = loc
    if parent:
        o.parent = parent
    if material:
        assign(o, material if not isinstance(material, (str, tuple)) else mat(material))
    return o


def empty(name="pivot", loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    _link(o)
    o.location = loc
    o.empty_display_size = 0.1
    if parent:
        o.parent = parent
    return o


def ball(r=0.5, loc=(0, 0, 0), color="#cccccc", seg=32, parent=None, name="ball", material=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    return _mesh_obj(name, bm, loc, material or mat(color), parent=parent)


def capsule(r=0.1, length=0.4, loc=(0, 0, 0), color="#cccccc", down=False, parent=None, name="capsule", material=None):
    """Pill shape along Z. down=True: origin at the top, body hangs to -Z (limbs)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=r)
    for v in bm.verts:
        if v.co.z > 1e-5:
            v.co.z += length / 2
        elif v.co.z < -1e-5:
            v.co.z -= length / 2
        if down:
            v.co.z -= length / 2 + r
    return _mesh_obj(name, bm, loc, material or mat(color), parent=parent)


def box(size=(1, 1, 1), loc=(0, 0, 0), color="#cccccc", bevel=0.03, parent=None, name="box", material=None):
    if isinstance(size, (int, float)):
        size = (size, size, size)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    o = _mesh_obj(name, bm, loc, material or mat(color), smooth=False, parent=parent)
    if bevel:
        m = o.modifiers.new("bev", "BEVEL"); m.width = bevel; m.segments = 3
        try:
            o.data.shade_smooth_by_angle() if hasattr(o.data, "shade_smooth_by_angle") else None
        except Exception:
            pass
    return o


def cyl(r=0.3, depth=1.0, loc=(0, 0, 0), color="#cccccc", seg=32, parent=None, name="cyl", material=None, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=depth)
    o = _mesh_obj(name, bm, loc, material or mat(color), smooth=True, parent=parent)
    m = o.modifiers.new("bev", "BEVEL"); m.width = min(r, depth) * 0.08; m.segments = 2
    try:
        m.harden_normals = True
    except Exception:
        pass
    if rot:
        o.rotation_euler = [math.radians(a) for a in rot]
    return o


def cone(r1=0.3, r2=0.0, depth=1.0, loc=(0, 0, 0), color="#cccccc", parent=None, name="cone", material=None, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=r1, radius2=r2, depth=depth)
    o = _mesh_obj(name, bm, loc, material or mat(color), parent=parent)
    if rot:
        o.rotation_euler = [math.radians(a) for a in rot]
    return o


def torus(R=0.5, r=0.1, loc=(0, 0, 0), color="#cccccc", parent=None, name="torus", material=None, rot=None):
    bm = bmesh.new()
    seg, ring = 48, 16
    verts = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        row = []
        for j in range(ring):
            b = 2 * math.pi * j / ring
            row.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        verts.append(row)
    for i in range(seg):
        for j in range(ring):
            bm.faces.new((verts[i][j], verts[(i + 1) % seg][j], verts[(i + 1) % seg][(j + 1) % ring], verts[i][(j + 1) % ring]))
    o = _mesh_obj(name, bm, loc, material or mat(color), parent=parent)
    if rot:
        o.rotation_euler = [math.radians(a) for a in rot]
    return o


def tube(points, r=0.05, color="#cc3333", parent=None, name="tube", material=None):
    """A smooth tube through a list of 3D points (veins, wires, pipes, intestines, cables).
    Animate growth with grow_tube()."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    cu.twist_mode = "MINIMUM"   # no twisted 'fins' on curvy paths
    cu.resolution_u = 24
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1)
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(points))
    o = bpy.data.objects.new(name, cu)
    _link(o)
    if parent:
        o.parent = parent
    o.data.materials.append(material or mat(color))
    return o


def grow_tube(tube_obj, f0, f1):
    """Animate a tube drawing itself along its path (blood flowing, a wire extending)."""
    cu = tube_obj.data
    cu.bevel_factor_end = 0.0
    cu.keyframe_insert("bevel_factor_end", frame=f0)
    cu.bevel_factor_end = 1.0
    cu.keyframe_insert("bevel_factor_end", frame=f1)


def blob(r=0.5, loc=(0, 0, 0), color="#d86a6a", lumpy=0.25, scale=1.0, seed=0, parent=None, name="blob", material=None):
    """Organic lumpy shape: organs, germs, cells, food, rocks, fat deposits..."""
    o = ball(r, loc, color, seg=48, parent=parent, name=name, material=material)
    tex = bpy.data.textures.new(name + "_n", "CLOUDS")
    tex.noise_scale = scale * r
    try:
        tex.noise_basis = "BLENDER_ORIGINAL"
    except Exception:
        pass
    d = o.modifiers.new("disp", "DISPLACE")
    d.texture = tex
    d.strength = lumpy * r
    d.texture_coords = "OBJECT"
    tgt = empty(name + "_seed", loc=(seed * 3.1, seed * 1.7, seed * 2.3))
    d.texture_coords_object = tgt
    return o


def text(body, loc=(0, 0, 0), size=0.4, color="#ffffff", depth=0.04, rot=(90, 0, 0), emit=0.0, parent=None, name="text", align="CENTER"):
    """3D text standing up facing the camera (-Y). Good for labels, numbers, signs."""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.size = size
    cu.extrude = depth
    cu.bevel_depth = depth * 0.25
    cu.align_x = align
    cu.align_y = "CENTER"
    o = bpy.data.objects.new(name, cu)
    _link(o)
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    if parent:
        o.parent = parent
    o.data.materials.append(mat(color, emit=emit))
    return o


def scatter(make, n, center=(0, 0, 0), spread=(1, 1, 1), seed=0):
    """Make n copies by calling make(i, loc) at random spots. Returns the list.
    Example: z.scatter(lambda i, p: z.blob(0.08, p, '#7bd36b', seed=i), 30, (0,0,1), (1,1,1))"""
    rnd = random.Random(seed)
    out = []
    for i in range(n):
        p = tuple(c + rnd.uniform(-s, s) for c, s in zip(center, spread))
        out.append(make(i, p))
    return out

# ------------------------------------------------------------------- the character

class Person:
    """A stylized posable human (about 1.75 m). Joints are empties you can rotate:
        p.root (hips; move this to walk around), p.chest, p.neck, p.head,
        p.shoulder_l/r, p.elbow_l/r, p.hip_l/r, p.knee_l/r
    Rotations are degrees (x, y, z). The character faces -Y (toward a default camera).
      shoulder x: -90 = arm straight forward, +40 = swung back
      shoulder y: left arm -80 / right arm +80 = arm raised out to the side
      shoulder z: left arm negative / right arm positive = swing inward across the body
      elbow x:   -90 = forearm bent forward/up
      hip x:     -90 = thigh forward (sitting), knee x: +90 = shin bent back
      chest/neck/head x: + = lean/look down, - = lean back; z = turn
    """

    def __init__(self, loc=(0, 0, 0), skin=None, shirt="#3d7bd9", pants="#2b2f3a", shoes="#1e1e1e",
                 hair="#3a2a1e", height=1.0, female=False, bald=False, facing=0, name="person", eyes="#5a3a22"):
        skin = skin or SKIN[0]
        ms, mt, mp, mo, mh = (real(skin, "skin"), real(shirt, "cloth"), real(pants, "denim"),
                              real(shoes, "leather"), real(hair, "hair"))
        self.parts = {}
        self.root = empty(name + "_root", loc)
        self.root.scale = (height,) * 3
        self.root.rotation_euler = (0, 0, math.radians(facing))
        self.hips = empty(name + "_hips", (0, 0, 0.95), self.root)
        capsule(0.14, 0.08, (0, 0, 0.02), material=mp, parent=self.hips, name=name + "_pelvis").scale = (1.15, 0.8, 1)
        self.chest = empty(name + "_chest", (0, 0, 0.08), self.hips)
        torso = capsule(0.16, 0.26, (0, 0, 0.25), material=mt, parent=self.chest, name=name + "_torso")
        torso.scale = (1.2 if not female else 1.08, 0.72, 1)
        self.neck = empty(name + "_neck", (0, 0, 0.5), self.chest)
        capsule(0.05, 0.06, (0, 0, 0.03), material=ms, parent=self.neck, name=name + "_neckmesh")
        self.head = empty(name + "_head", (0, 0, 0.08), self.neck)
        h = ball(0.115, (0, 0, 0.11), material=ms, parent=self.head, name=name + "_skull")
        h.scale = (0.9, 0.95, 1.08)
        self.brows = []
        for sx in (-1, 1):
            ball(0.027, (sx * 0.042, -0.083, 0.122), material=real("#f4f1ea", "eye"), seg=24, parent=self.head, name=name + "_eyewhite")
            ball(0.0145, (sx * 0.042, -0.1015, 0.122), material=real(eyes, "glossy"), seg=20, parent=self.head, name=name + "_iris").scale = (1, 0.45, 1)
            ball(0.0075, (sx * 0.042, -0.1075, 0.122), material=real("#0b0b0b", "glossy"), seg=16, parent=self.head, name=name + "_pupil").scale = (1, 0.4, 1)
            lid = ball(0.029, (sx * 0.042, -0.081, 0.14), material=ms, seg=20, parent=self.head, name=name + "_lid")
            lid.scale = (1.02, 1.0, 0.45)
            ball(0.022, (sx * 0.112, 0.0, 0.1), material=ms, seg=16, parent=self.head, name=name + "_ear").scale = (0.5, 1, 1.2)
            br = capsule(0.008, 0.032, (sx * 0.045, -0.103, 0.165), material=mh, parent=self.head, name=name + "_brow")
            br.rotation_euler = (0, math.radians(90), 0)
            self.brows.append(br)
        ball(0.02, (0, -0.114, 0.09), material=ms, seg=16, parent=self.head, name=name + "_nose").scale = (0.8, 1, 1.2)
        self.mouth = capsule(0.009, 0.045, (0, -0.1, 0.045), material=real("#5a1f1f", "glossy"), parent=self.head, name=name + "_mouth")
        self.mouth.rotation_euler = (0, math.radians(90), 0)
        if not bald:
            self._hair(mh, female, name)
        self.shoulder_l, self.shoulder_r = None, None
        for side, sx in (("l", 1), ("r", -1)):
            sh = empty(f"{name}_shoulder_{side}", (sx * 0.2, 0, 0.42), self.chest)
            ball(0.06, material=mt, parent=sh, name=f"{name}_delt_{side}")
            capsule(0.05, 0.2, material=mt, down=True, parent=sh, name=f"{name}_uarm_{side}")
            el = empty(f"{name}_elbow_{side}", (0, 0, -0.3), sh)
            ball(0.043, material=ms, parent=el, name=f"{name}_elbowball_{side}")
            capsule(0.041, 0.2, material=ms, down=True, parent=el, name=f"{name}_farm_{side}")
            hand = ball(0.05, (0, 0, -0.31), material=ms, parent=el, name=f"{name}_hand_{side}")
            hand.scale = (0.75, 0.5, 1.0)
            for fi in range(4):  # fingers + thumb, so hands read as hands up close
                fx = (fi - 1.5) * 0.017
                fg = capsule(0.0085, 0.045 - abs(fi - 1.5) * 0.006, (fx, -0.004, -0.355), material=ms, down=True,
                             parent=el, name=f"{name}_finger{fi}_{side}")
            th = capsule(0.01, 0.03, (-sx * 0.034, -0.018, -0.3), material=ms, down=True, parent=el, name=f"{name}_thumb_{side}")
            th.rotation_euler = (math.radians(-20), math.radians(-sx * 35), 0)
            hp = empty(f"{name}_hip_{side}", (sx * 0.095, 0, -0.02), self.hips)
            capsule(0.072, 0.3, material=mp, down=True, parent=hp, name=f"{name}_thigh_{side}")
            kn = empty(f"{name}_knee_{side}", (0, 0, -0.44), hp)
            ball(0.062, material=mp, parent=kn, name=f"{name}_kneeball_{side}")
            capsule(0.058, 0.32, material=mp, down=True, parent=kn, name=f"{name}_shin_{side}")
            ft = box((0.11, 0.26, 0.08), (0, -0.05, -0.45), material=mo, bevel=0.03, parent=kn, name=f"{name}_foot_{side}")
            setattr(self, f"shoulder_{side}", sh); setattr(self, f"elbow_{side}", el)
            setattr(self, f"hip_{side}", hp); setattr(self, f"knee_{side}", kn)
            setattr(self, f"hand_{side}", hand); setattr(self, f"foot_{side}", ft)
        self.pose(None, "stand")

    def _hair(self, mh, female, name):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=0.123)
        # keep only the top/back: the cut line sits high at the forehead, low at the nape
        drop = [v for v in bm.verts if v.co.z < 0.035 + 0.55 * (-v.co.y) - (0.07 if female else 0.0) * (v.co.y > 0)]
        bmesh.ops.delete(bm, geom=drop, context="VERTS")
        o = _mesh_obj(name + "_hair", bm, (0, 0.004, 0.118), mh, parent=self.head)
        o.scale = (0.95, 1.0, 1.05)
        try:
            sol = o.modifiers.new("thick", "SOLIDIFY"); sol.thickness = 0.012
        except Exception:
            pass
        if female:
            capsule(0.085, 0.14, (0, 0.06, 0.03), material=mh, parent=self.head, name=name + "_hairback").scale = (1.15, 0.8, 1)

    EXPRESSIONS = {  # brow lift (m), brow tilt (deg, + = inner ends up), mouth (open, wide)
        "neutral": (0.0, 0, 1.0, 1.0),
        "happy": (0.006, 0, 1.0, 1.35),
        "surprised": (0.018, 0, 3.6, 0.8),
        "scared": (0.014, 18, 2.6, 1.1),
        "sad": (0.0, 20, 1.0, 0.85),
        "angry": (-0.006, -22, 1.4, 1.1),
        "disgusted": (-0.004, -12, 1.2, 0.7),
        "pain": (0.004, 22, 2.0, 1.3),
    }

    def expression(self, frame, kind="neutral"):
        """Face: neutral, happy, surprised, scared, sad, angry, disgusted, pain."""
        lift, tilt, opn, wide = self.EXPRESSIONS[kind]
        for br, sx in zip(self.brows, (-1, 1)):
            key(br, frame, location=(sx * 0.045, -0.103, 0.165 + lift),
                rotation=(0, 90 + sx * -tilt, 0))
        key(self.mouth, frame, scale=(opn, 1, wide))

    JOINTS = ["chest", "neck", "head", "shoulder_l", "shoulder_r", "elbow_l", "elbow_r",
              "hip_l", "hip_r", "knee_l", "knee_r"]

    POSES = {
        "stand": dict(shoulder_l=(0, -8, 0), shoulder_r=(0, 8, 0), elbow_l=(-10, 0, 0), elbow_r=(-10, 0, 0)),
        "arms_up": dict(shoulder_l=(0, -165, 0), shoulder_r=(0, 165, 0), head=(-15, 0, 0)),
        "wave": dict(shoulder_r=(0, 100, 0), elbow_r=(0, 70, 0), shoulder_l=(0, -8, 0), head=(0, 0, 8)),
        "point": dict(shoulder_r=(-85, 10, 0), elbow_r=(-5, 0, 0), shoulder_l=(0, -8, 0)),
        "think": dict(shoulder_r=(-40, 15, 0), elbow_r=(-130, 0, 0), shoulder_l=(-30, -10, 0), elbow_l=(-90, 0, 0), head=(8, 0, -12)),
        "shrug": dict(shoulder_l=(-20, -35, 0), shoulder_r=(-20, 35, 0), elbow_l=(-90, 0, 40), elbow_r=(-90, 0, -40), head=(0, 12, 0)),
        "scared": dict(shoulder_l=(-60, -30, 0), shoulder_r=(-60, 30, 0), elbow_l=(-110, 0, 0), elbow_r=(-110, 0, 0), chest=(-12, 0, 0), head=(-10, 0, 0)),
        "hands_on_belly": dict(shoulder_l=(-25, -12, 0), shoulder_r=(-25, 12, 0), elbow_l=(-80, 0, -45), elbow_r=(-80, 0, 45), chest=(10, 0, 0), head=(15, 0, 0)),
        "hands_on_head": dict(shoulder_l=(-40, -120, 0), shoulder_r=(-40, 120, 0), elbow_l=(0, -110, 0), elbow_r=(0, 110, 0), head=(10, 0, 0)),
        "sit": dict(hip_l=(-90, 0, 0), hip_r=(-90, 0, 0), knee_l=(90, 0, 0), knee_r=(90, 0, 0), shoulder_l=(-20, -8, 0), shoulder_r=(-20, 8, 0), elbow_l=(-50, 0, 0), elbow_r=(-50, 0, 0)),
        "lie": dict(chest=(0, 0, 0)),
        "drink": dict(shoulder_r=(-40, 10, 0), elbow_r=(-140, 0, 0), head=(-20, 0, 0)),
        "eat": dict(shoulder_r=(-35, 15, 0), elbow_r=(-135, 0, 0), head=(5, 0, 0)),
        "hands_together": dict(shoulder_l=(-50, -5, -30), shoulder_r=(-50, 5, 30), elbow_l=(-75, 0, 0), elbow_r=(-75, 0, 0), head=(15, 0, 0)),
        "cross_arms": dict(shoulder_l=(-35, -5, -40), shoulder_r=(-35, 5, 40), elbow_l=(-100, 0, 0), elbow_r=(-100, 0, 0)),
        "lean_in": dict(chest=(20, 0, 0), head=(10, 0, 0), shoulder_l=(-15, -8, 0), shoulder_r=(-15, 8, 0)),
    }

    def pose(self, frame, name=None, interp="BEZIER", **joints):
        """Set a named pose and/or individual joints, keyframed at `frame` (None = just set).
        Unmentioned joints go back to neutral when a named pose is given."""
        target = {}
        if name:
            target = {j: (0, 0, 0) for j in self.JOINTS}
            target.update(self.POSES[name])
        target.update(joints)
        for j, r in target.items():
            ob = getattr(self, j)
            if frame is None:
                ob.rotation_euler = [math.radians(a) for a in r]
            else:
                key(ob, frame, interp, rotation=r)

    def hold(self, frame):
        """Keyframe the current pose again (to hold still between two pose changes)."""
        for j in self.JOINTS:
            getattr(self, j).keyframe_insert("rotation_euler", frame=frame)

    def walk(self, f0, f1, to, stride_frames=16, swing=28):
        """Walk from the current root location to `to` (x, y, z) between f0 and f1, facing
        the direction of travel."""
        start = Vector(self.root.location)
        end = Vector(to)
        d = end - start
        ang = math.degrees(math.atan2(-d.x, -d.y)) if d.length > 1e-4 else math.degrees(self.root.rotation_euler.z)
        key(self.root, f0, rotation=(0, 0, ang))
        key(self.root, f0, "LINEAR", location=tuple(start))
        key(self.root, f1, "LINEAR", location=tuple(end))
        step = max(2, stride_frames // 4)
        for i, f in enumerate(range(f0, f1 + 1, step)):
            ph = math.sin(2 * math.pi * (f - f0) / stride_frames)
            key(self.hip_l, f, rotation=(-swing * ph, 0, 0))
            key(self.hip_r, f, rotation=(swing * ph, 0, 0))
            key(self.knee_l, f, rotation=(max(0, swing * 1.4 * ph), 0, 0))
            key(self.knee_r, f, rotation=(max(0, -swing * 1.4 * ph), 0, 0))
            key(self.shoulder_l, f, rotation=(swing * 0.8 * ph, -8, 0))
            key(self.shoulder_r, f, rotation=(-swing * 0.8 * ph, 8, 0))
            key(self.elbow_l, f, rotation=(-20, 0, 0))
            key(self.elbow_r, f, rotation=(-20, 0, 0))
            key(self.hips, f, location=(0, 0, 0.95 + 0.025 * abs(math.cos(2 * math.pi * (f - f0) / stride_frames))))
        self.pose(f1 + step, "stand")

    def talk(self, f0, f1):
        """Mouth flaps open/closed (for on-screen dialogue)."""
        for i, f in enumerate(range(f0, f1, 4)):
            key(self.mouth, f, scale=(1, 1, 1) if i % 2 else (3.2, 1, 0.9))
        key(self.mouth, f1, scale=(1, 1, 1))

    def fall(self, f0, f1, backward=True):
        """Tip over and land flat (fainting, slipping)."""
        s = 1 if backward else -1
        key(self.root, f0, rotation=tuple(math.degrees(a) for a in self.root.rotation_euler))
        r = [math.degrees(a) for a in self.root.rotation_euler]
        r[0] = 85 * s
        loc = Vector(self.root.location)
        key(self.root, f0, location=tuple(loc))
        key(self.root, f1, "BEZIER", rotation=tuple(r), location=tuple(loc + Vector((0, 0.9 * s, 0.12))))

    def ghost_body(self, alpha=0.18):
        """See-through skin and clothes so organs placed inside can be seen (x-ray look)."""
        ghost(self.root, alpha, color=rgb("#e8b89a"))

    def anchor(self, part="chest", offset=(0, 0, 0)):
        """An empty parented to a body part: put organs/props here so they follow the body.
        part: chest, hips, head, hand_l, hand_r ... (offset in that part's space)."""
        return empty("anchor", offset, getattr(self, part))

# ------------------------------------------------------------------- environments

def world(color="#1c1f26", strength=1.0):
    w = bpy.data.worlds.new("world")
    bpy.context.scene.world = w
    c = rgb(color)
    w.color = c
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (*c, 1)
    bg.inputs[1].default_value = strength
    return w


def floor(color="#d9d4cc", size=60, z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2)
    return _mesh_obj("floor", bm, (0, 0, z), mat(color, 0.9), smooth=False)


def backdrop(color="#d9d4cc", width=40, depth=20, height=12, y=6.0):
    """Curved infinite studio backdrop (cyclorama): clean product/explainer look."""
    bm = bmesh.new()
    rows = []
    prof = []
    for i in range(0, 11):
        prof.append((-depth + i * depth / 10, 0.0))
    R = 3.0
    for i in range(1, 13):
        a = (math.pi / 2) * i / 12
        prof.append((R * math.sin(a), R - R * math.cos(a)))
    prof.append((R, height))
    for x in (-width / 2, width / 2):
        rows.append([bm.verts.new((x, y + py, pz)) for py, pz in prof])
    for j in range(len(prof) - 1):
        bm.faces.new((rows[0][j], rows[1][j], rows[1][j + 1], rows[0][j + 1]))
    return _mesh_obj("backdrop", bm, (0, 0, 0), mat(color, 0.9), smooth=True)


def room(wall="#e9e2d6", floor_color="#b98a5e", size=(8, 8, 3.2), open_front=True):
    """A simple interior: floor + back/side walls (front left open for the camera)."""
    w, d, h = size
    g = [floor(floor_color, max(w, d) * 2)]
    g.append(box((w, 0.15, h), (0, d / 2, h / 2), wall, bevel=0, name="wall_back"))
    g.append(box((0.15, d, h), (-w / 2, 0, h / 2), wall, bevel=0, name="wall_l"))
    g.append(box((0.15, d, h), (w / 2, 0, h / 2), wall, bevel=0, name="wall_r"))
    return g


def env(style="studio"):
    """One-call environment + lights. styles:
      studio  - warm grey cyclorama, soft key/fill/rim (default, products & people)
      dark    - near-black void with strong rim light (dramatic / "what happens if")
      medical - deep blue-teal void, cool light (inside the body, x-ray scenes)
      outdoor - green ground, blue sky, sun
      room    - furnished-feeling interior walls, warm light
    """
    if style == "studio":
        world("#d6cfc4", 0.6); backdrop("#e6dccd"); lights("soft")
    elif style == "dark":
        world("#07080a", 0.2); floor("#16181c"); lights("rim")
    elif style == "medical":
        world("#06222b", 0.4); backdrop("#0b3440"); lights("cool")
    elif style == "outdoor":
        world("#8ec5ef", 1.0); floor("#6fa457", 200); lights("sun")
    elif style == "room":
        world("#d8cfc2", 0.5); room(); lights("warm")
    _workbench_look(style)


def light(kind="AREA", loc=(3, -3, 5), energy=500, color="#ffffff", size=3.0, target=(0, 0, 1)):
    ld = bpy.data.lights.new("light", kind)
    ld.energy = energy
    ld.color = rgb(color)
    if kind == "AREA":
        ld.size = size
    o = bpy.data.objects.new("light", ld)
    _link(o)
    o.location = loc
    look_at(o, target)
    return o


def lights(preset="soft"):
    if preset == "soft":
        light("AREA", (3.5, -4, 5), 900, "#fff3e6", 4)
        light("AREA", (-4, -3, 3), 300, "#e6f0ff", 4)
        light("AREA", (0, 4, 5), 500, "#ffffff", 3)
    elif preset == "rim":
        light("AREA", (2.5, -3, 4), 500, "#ffe9d6", 2)
        light("AREA", (-3, 3, 3), 900, "#8fb8ff", 2)
        light("AREA", (3, 3, 3), 700, "#ffb07a", 2)
    elif preset == "cool":
        light("AREA", (3, -4, 4), 700, "#cfefff", 4)
        light("AREA", (-3, 2, 3), 600, "#4fd1c5", 3)
    elif preset == "sun":
        s = light("SUN", (5, -5, 10), 4, "#fff4e0")
        light("AREA", (-4, -4, 3), 200, "#cfe3ff", 6)
    elif preset == "warm":
        light("AREA", (2, -3, 2.8), 600, "#ffd9b0", 3)
        light("AREA", (-2.5, -1, 2.8), 250, "#ffffff", 3)


def _workbench_look(style):
    sc = bpy.context.scene
    if sc.render.engine != "BLENDER_WORKBENCH":
        return
    sh = sc.display.shading
    sh.light = "STUDIO"
    sh.color_type = "MATERIAL"
    sh.show_shadows = True
    sh.shadow_intensity = 0.55 if style not in ("dark", "medical") else 0.7
    sh.show_cavity = True
    sh.cavity_type = "BOTH"
    sh.cavity_ridge_factor = 0.6
    sh.cavity_valley_factor = 1.0
    sh.curvature_ridge_factor = 0.4
    sh.curvature_valley_factor = 0.6
    sh.show_specular_highlight = True
    try:
        sh.studio_light = {"dark": "rim.sl", "medical": "rim.sl"}.get(style, "outdoor.sl")
    except Exception:
        pass
    try:
        sh.use_dof = True
    except Exception:
        pass
    sc.display.light_direction = (0.45, -0.55, 0.7) if style != "dark" else (0.2, 0.6, 0.75)
    sc.display.shadow_shift = 0.05
    sc.display.shadow_focus = 0.6

# ------------------------------------------------------------------- camera

def look_at(obj, target):
    d = Vector(target) - Vector(obj.location)
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(loc=(0, -6, 1.6), target=(0, 0, 1.2), lens=35, dof=None):
    """Create the shot camera aimed at `target` (an (x,y,z) point or an object).
    Returns (cam, aim) - animate either one with key()/move() for camera moves.
    dof: f-stop number for background blur (e.g. 2.8); focus follows the aim point.
         Costs ~2x render time in WORKBENCH, so use it for a hero shot or two only."""
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.clip_start = 0.01
    cd.clip_end = 500
    cam = bpy.data.objects.new("cam", cd)
    _link(cam)
    cam.location = loc
    aim = empty("aim", target if not hasattr(target, "location") else (0, 0, 0))
    if hasattr(target, "location"):
        aim.parent = target
    c = cam.constraints.new("TRACK_TO")
    c.target = aim
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"
    if dof:
        cd.dof.use_dof = True
        cd.dof.focus_object = aim
        cd.dof.aperture_fstop = dof
    bpy.context.scene.camera = cam
    return cam, aim


def view_size(cam, distance):
    """(width, height) in metres of what a portrait camera sees at `distance`.
    Use it to check a subject or label actually fits the 9:16 frame."""
    sc = bpy.context.scene
    rx, ry = sc.render.resolution_x, sc.render.resolution_y
    big = distance * cam.data.sensor_width / cam.data.lens
    if rx >= ry:
        return big, big * ry / rx
    return big * rx / ry, big


def screen_text(body, cam, x=0.0, y=0.32, size=0.07, color="#ffd23f", emit=0.0, name="stext"):
    """Text glued to the camera, so it always sits at the same spot on screen whatever the
    camera does. x, y in screen units: (0,0) centre, y=+0.5 top edge, x=+-0.28 side edges.
    size = letter height as a fraction of the frame height. Keep y between -0.1 and 0.42
    (the lower part of the frame is where captions go)."""
    d = 0.3  # very close to the lens so scene objects never cover it
    w, h = view_size(cam, d)
    t = text(body, (x * h, y * h, -d), size * h, color, depth=0.012 * h, rot=(0, 0, 0), emit=emit, name=name)
    t.parent = cam
    return t


def dolly(cam, f0, f1, to, interp="BEZIER"):
    """Move the camera (push in / pull out / slide)."""
    move(cam, f0, f1, to, interp)


def orbit(cam, center, f0, f1, radius=5.0, height=1.6, start_deg=-90, end_deg=-30, steps=8):
    """Swing the camera around `center` (degrees: -90 = in front, at -Y)."""
    cx, cy, cz = center
    for i in range(steps + 1):
        t = i / steps
        a = math.radians(start_deg + (end_deg - start_deg) * t)
        f = int(f0 + (f1 - f0) * t)
        key(cam, f, "LINEAR" if 0 < i < steps else "BEZIER",
            location=(cx + radius * math.cos(a), cy + radius * math.sin(a), height))


def shake(cam, f0, f1, amount=0.03, every=2, seed=3):
    """Handheld/impact camera shake."""
    wobble(cam, f0, f1, amount, every, seed)


def zoom(cam, f0, f1, lens_to):
    """Animate focal length (snap zoom / slow zoom)."""
    cam.data.keyframe_insert("lens", frame=f0)
    cam.data.lens = lens_to
    cam.data.keyframe_insert("lens", frame=f1)

# ------------------------------------------------------------------- scene setup

def setup(width=1080, height=1920, fps=30, engine="WORKBENCH", samples=16):
    """Fresh empty scene. Called by render_shots.py before each shot's build()."""
    global FPS, ENGINE, _mat_cache
    FPS, ENGINE, _mat_cache = fps, engine, {}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.resolution_percentage = 100
    sc.render.fps = fps
    sc.render.film_transparent = False
    if engine == "CYCLES":
        sc.render.engine = "CYCLES"
        c = sc.cycles
        c.device = "CPU"
        c.samples = samples
        c.use_adaptive_sampling = True
        c.use_denoising = True
        try:
            c.denoiser = "OPENIMAGEDENOISE"
        except Exception:
            pass
        c.max_bounces = 4
        c.diffuse_bounces = 2
        c.glossy_bounces = 2
        c.transmission_bounces = 4
        c.transparent_max_bounces = 8
        c.volume_bounces = 0
        c.caustics_reflective = False
        c.caustics_refractive = False
        c.adaptive_threshold = 0.05
        c.sample_clamp_indirect = 5.0
        try:
            c.use_light_tree = True
        except Exception:
            pass
        sc.render.use_persistent_data = True
        try:
            sc.view_settings.view_transform = "AgX"
            sc.view_settings.look = "AgX - Medium High Contrast"
        except Exception:
            pass
    else:
        sc.render.engine = "BLENDER_WORKBENCH"
        sc.display.render_aa = "5"  # 8 is ~35% slower for little visible gain
        try:  # punchier, brighter than the flat default workbench look
            sc.view_settings.view_transform = "AgX"
            sc.view_settings.look = "AgX - Medium High Contrast"
            sc.view_settings.exposure = 0.9
        except Exception:
            pass
    return sc
