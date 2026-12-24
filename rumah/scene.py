"""Rumah cozy: set, bebek, ayam. Semua satuan meter."""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, Euler, noise
HERE = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault("H3D_CACHE", os.path.join(HERE, "cache"))
sys.path.insert(0, HERE)
import assets as A

X0, X1, Y0, Y1, H = -3.0, 3.2, -2.7, 2.7, 3.0
CAM = Vector((-2.62, -2.34, 2.28))
FIRE = Vector((0.6, 0.6, 0))
rnd = random.Random(7)

# ---------------------------------------------------------------- material
def nt(m):
    m.use_nodes = True
    return m.node_tree, m.node_tree.nodes, m.node_tree.links

def mat(name, col=(.8, .8, .8), rough=.6, metal=0, emit=None, es=0, sheen=0, trans=0, coat=0, bump=0, bscale=60, sss=0):
    m = bpy.data.materials.new(name); t, n, l = nt(m)
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Transmission Weight"].default_value = trans
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = es
    if bump:
        tc = n.new("ShaderNodeTexCoord"); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = bscale
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .01
        l.new(tc.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    if emit and es < 26: m.cycles.emission_sampling = 'NONE'
    return m

def texmat(name, aid, scale=1.0, tint=None, rot=0, bright=1.0, sat=1.0, bump=1.0, rough=None, col=None):
    """tekstur asli Poly Haven, box mapping pakai koordinat dunia"""
    f = A.get_texture(aid, "1k"); m = bpy.data.materials.new(name); t, n, l = nt(m); b = n["Principled BSDF"]
    tc = n.new("ShaderNodeNewGeometry"); mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1/scale,)*3; mp.inputs["Rotation"].default_value = rot if isinstance(rot, tuple) else (0, 0, rot)
    l.new(tc.outputs["Position"], mp.inputs["Vector"])
    def img(k, cs):
        i = n.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f[k], check_existing=True); i.image.colorspace_settings.name = cs
        i.projection = "BOX"; i.projection_blend = .1; l.new(mp.outputs[0], i.inputs[0]); return i
    if "diff" in f and not col:
        d = img("diff", "sRGB"); hs = n.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = sat; hs.inputs["Value"].default_value = bright
        l.new(d.outputs[0], hs.inputs["Color"]); out = hs.outputs[0]
        if tint:
            mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
            l.new(out, mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1); out = mx.outputs[2]
        l.new(out, b.inputs["Base Color"])
    elif col: b.inputs["Base Color"].default_value = (*col, 1)
    if rough is None and "rough" in f: l.new(img("rough", "Non-Color").outputs[0], b.inputs["Roughness"])
    else: b.inputs["Roughness"].default_value = rough or .8
    k = "disp" if "disp" in f else None
    if k and bump:
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .6*bump; bp.inputs["Distance"].default_value = .02
        l.new(img(k, "Non-Color").outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    return m

# ---------------------------------------------------------------- mesh helpers
def add(ob, parent=None, m=None, smooth=False):
    bpy.context.scene.collection.objects.link(ob)
    if parent: ob.parent = parent
    if m: ob.data.materials.clear(); ob.data.materials.append(m)
    if smooth and ob.type == "MESH": ob.data.shade_smooth()
    return ob

def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; return add(o, parent)

def box(c, s, m, bevel=.008, rot=(0, 0, 0), parent=None, name="box"):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges, offset=min(bevel, min(s)*.4), segments=2, affect="EDGES")
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = c; o.rotation_euler = rot
    return add(o, parent, m)

def ball(c, s, m, parent=None, rot=(0, 0, 0), name="ball", seg=32, fn=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2, radius=1)
    if fn:
        for v in bm.verts: v.co = fn(v.co.copy())
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = c; o.scale = s if hasattr(s, "__len__") else (s,)*3; o.rotation_euler = rot
    return add(o, parent, m, True)

def cyl(a, b, r, m, r2=None, parent=None, seg=24, name="cyl", smooth=True):
    a, b = Vector(a), Vector(b); d = b-a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = (a+b)/2; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
    add(o, parent, m)
    if smooth: me.shade_smooth();
    if smooth and hasattr(me, "set_sharp_from_angle"): me.set_sharp_from_angle(angle=.7)
    return o

def torus(c, R, r, m, parent=None, scale=(1, 1, 1), rot=(0, 0, 0), name="torus"):
    vs, fs = [], []; N, M = 40, 14
    for i in range(N):
        for j in range(M):
            u, v = 2*math.pi*i/N, 2*math.pi*j/M
            vs.append(((R+r*math.cos(v))*math.cos(u), (R+r*math.cos(v))*math.sin(u), r*math.sin(v)))
            fs.append((i*M+j, ((i+1) % N)*M+j, ((i+1) % N)*M+(j+1) % M, i*M+(j+1) % M))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); o = bpy.data.objects.new(name, me)
    o.location = c; o.scale = scale; o.rotation_euler = rot
    return add(o, parent, m, True)

def model(aid, loc, rz=0, scale=1.0, sit=True, name=None, parent=None):
    """model scan Poly Haven, dasarnya didudukin di z loc"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=A.get_model(aid, "1k"))
    new = [o for o in bpy.data.objects if o not in before]
    e = empty(name or aid)
    bpy.context.view_layer.update()
    lo = Vector((9e9,)*3); hi = -lo
    for o in new:
        if o.type == "MESH":
            for c in o.bound_box:
                w = o.matrix_world @ Vector(c)
                lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    piv = empty(e.name+"_piv", parent=e); piv.location = (-(lo.x+hi.x)/2, -(lo.y+hi.y)/2, -lo.z if sit else -(lo.z+hi.z)/2)
    for o in new:
        if o.parent is None: o.parent = piv
    e.location = loc; e.rotation_euler = (0, 0, rz); e.scale = (scale,)*3
    if parent: e.parent = parent
    e["size"] = list(hi-lo)
    return e

# ---------------------------------------------------------------- rumah
W = {}   # benda yang dianimasikan

def wall(axis, pos, lo, hi, holes, m, trim, out):
    """dinding dengan lubang. axis 'x' = dinding di x=pos (membentang y)"""
    th = .16
    cuts = sorted({lo, hi, *[h[0] for h in holes], *[h[1] for h in holes]})
    for a, b in zip(cuts, cuts[1:]):
        hs = [h for h in holes if h[0] <= a+1e-6 and h[1] >= b-1e-6]
        zs = [(0, H)] if not hs else [(0, hs[0][2]), (hs[0][3], H)]
        for z0, z1 in zs:
            if z1-z0 < .01: continue
            c = (a+b)/2; p = pos+out*th/2
            if axis == "x": box((p, c, (z0+z1)/2), (th, b-a, z1-z0), m, 0)
            else: box((c, p, (z0+z1)/2), (b-a, th, z1-z0), m, 0)
    for h in holes:
        for (u0, u1, z0, z1) in [(h[0]-.07, h[0]+.01, h[2]-.07, h[3]+.07), (h[1]-.01, h[1]+.07, h[2]-.07, h[3]+.07),
                                 (h[0]-.07, h[1]+.07, h[3]-.01, h[3]+.08), (h[0]-.12, h[1]+.12, h[2]-.09, h[2]+.01)]:
            if z1 < .05: continue
            c, d = (u0+u1)/2, .22 if z1 > h[2]+.05 else .3
            if axis == "x": box((pos+out*.06, c, (z0+z1)/2), (d, u1-u0, z1-z0), trim)
            else: box((c, pos+out*.06, (z0+z1)/2), (u1-u0, d, z1-z0), trim)

def window(axis, pos, h, trim, glass, out):
    u0, u1, z0, z1 = h; p = pos+out*.08
    def b(u, z, su, sz):
        if axis == "x": box((p, u, z), (.045, su, sz), trim)
        else: box((u, p, z), (su, .045, sz), trim)
    n = max(2, round((u1-u0)/.7))
    for i in range(1, n): b(u0+(u1-u0)*i/n, (z0+z1)/2, .04, z1-z0)
    b((u0+u1)/2, z0+(z1-z0)*.66, u1-u0, .035)
    if axis == "x": g = box((p, (u0+u1)/2, (z0+z1)/2), (.004, u1-u0, z1-z0), glass, 0)
    else: g = box(((u0+u1)/2, p, (z0+z1)/2), (u1-u0, .004, z1-z0), glass, 0)
    g.visible_shadow = False; g.visible_diffuse = False
    return g

def rainglass():
    m = bpy.data.materials.new("kaca hujan"); t, n, l = nt(m); n.clear()
    out = n.new("ShaderNodeOutputMaterial"); tr = n.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.93, .96, .97, 1)
    gl = n.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .03
    rf = n.new("ShaderNodeBsdfRefraction"); rf.inputs["IOR"].default_value = 1.33; rf.inputs["Roughness"].default_value = .0
    g = n.new("ShaderNodeNewGeometry"); sep = n.new("ShaderNodeSeparateXYZ"); l.new(g.outputs["Position"], sep.inputs[0])
    def math_(op, a, b=None, c=None):
        k = n.new("ShaderNodeMath"); k.operation = op
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if hasattr(v, "links"): l.new(v, k.inputs[i])
            else: k.inputs[i].default_value = v
        return k.outputs[0]
    u = math_("ADD", sep.outputs[0], sep.outputs[1])
    drift = n.new("ShaderNodeValue"); drift.name = "drift"; W["drift"] = drift
    def drops(sx, sz, speed, thr):
        co = n.new("ShaderNodeCombineXYZ"); l.new(math_("MULTIPLY", u, sx), co.inputs[0])
        l.new(math_("ADD", math_("MULTIPLY", sep.outputs[2], sz), math_("MULTIPLY", drift.outputs[0], speed*sz)), co.inputs[1])
        v = n.new("ShaderNodeTexVoronoi"); v.voronoi_dimensions = "2D"; l.new(co.outputs[0], v.inputs["Vector"]); v.inputs["Scale"].default_value = 1
        return math_("MAXIMUM", math_("SUBTRACT", thr, v.outputs["Distance"]), 0)
    a = drops(30, 25, .0, .17); b = drops(13, 2.6, .28, .10); c = drops(70, 60, .0, .13)
    hgt = math_("MAXIMUM", math_("MAXIMUM", a, math_("MULTIPLY", b, 1.6)), math_("MULTIPLY", c, .6))
    bp = n.new("ShaderNodeBump"); bp.inputs["Distance"].default_value = .06; l.new(hgt, bp.inputs["Height"])
    l.new(bp.outputs[0], rf.inputs["Normal"]); l.new(bp.outputs[0], gl.inputs["Normal"])
    mx = n.new("ShaderNodeMixShader"); l.new(math_("MINIMUM", math_("MULTIPLY", hgt, 14), 1), mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(rf.outputs[0], mx.inputs[2])
    m2 = n.new("ShaderNodeMixShader"); m2.inputs[0].default_value = .06; l.new(mx.outputs[0], m2.inputs[1]); l.new(gl.outputs[0], m2.inputs[2])
    l.new(m2.outputs[0], out.inputs[0]); return m

def flame_mat(seed):
    m = bpy.data.materials.new(f"api{seed}"); t, n, l = nt(m); n.clear()
    out = n.new("ShaderNodeOutputMaterial"); tc = n.new("ShaderNodeTexCoord"); sep = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["UV"], sep.inputs[0])
    val = n.new("ShaderNodeValue"); val.name = "t"; W.setdefault("flame_t", []).append((val, seed))
    amp = n.new("ShaderNodeValue"); amp.name = "amp"; W.setdefault("flame_amp", []).append(amp)
    def M(op, a, b=None, c=None, clamp=False):
        k = n.new("ShaderNodeMath"); k.operation = op; k.use_clamp = clamp
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if hasattr(v, "links"): l.new(v, k.inputs[i])
            else: k.inputs[i].default_value = v
        return k.outputs[0]
    u, v = sep.outputs[0], sep.outputs[1]
    co = n.new("ShaderNodeCombineXYZ"); l.new(M("MULTIPLY", u, 3.2), co.inputs[0]); l.new(M("SUBTRACT", M("MULTIPLY", v, 2.0), val.outputs[0]), co.inputs[1]); l.new(M("ADD", M("MULTIPLY", val.outputs[0], .25), seed*7.3), co.inputs[2])
    no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1.3; no.inputs["Detail"].default_value = 3; no.inputs["Distortion"].default_value = .5; l.new(co.outputs[0], no.inputs[0])
    nz = M("SUBTRACT", no.outputs[0], .5)
    uu = M("ABSOLUTE", M("ADD", M("SUBTRACT", u, .5), M("MULTIPLY", M("MULTIPLY", nz, v), .9)))
    width = M("MULTIPLY", M("POWER", M("SUBTRACT", 1.02, v, clamp=True), .8), M("MINIMUM", M("ADD", M("MULTIPLY", v, 5), .35), 1))
    d = M("SUBTRACT", M("MULTIPLY", width, .40), uu)
    d = M("ADD", d, M("SUBTRACT", M("MULTIPLY", nz, .75), M("MULTIPLY", v, .10)))
    a = M("MULTIPLY", d, 5.0, clamp=True); a = M("MULTIPLY", a, amp.outputs[0], clamp=True)
    edge = M("MULTIPLY", M("MULTIPLY", M("SUBTRACT", .5, M("ABSOLUTE", M("SUBTRACT", u, .5))), 8, clamp=True), M("MULTIPLY", M("SUBTRACT", 1, v), 6, clamp=True), clamp=True)
    a = M("MULTIPLY", a, edge)
    cr = n.new("ShaderNodeValToRGB"); e = cr.color_ramp.elements; e[0].color = (.9, .06, .0, 1); e[1].color = (1, .72, .28, 1); e[1].position = .85
    x = e.new(.4); x.color = (1, .25, .02, 1)
    l.new(M("MULTIPLY", d, 3.4, clamp=True), cr.inputs[0])
    em = n.new("ShaderNodeEmission"); l.new(cr.outputs[0], em.inputs[0]); em.inputs[1].default_value = 2.6
    tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader"); l.new(a, mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
    return m

def cloth(name, cx, cy, sx, sy, z, fn, m, n=48, thick=.03, parent=None):
    vs, fs = [], []
    for i in range(n+1):
        for j in range(n+1):
            u, v = i/n, j/n; x, y = cx+(u-.5)*sx, cy+(v-.5)*sy
            vs.append((x, y, z+fn(u, v, x, y)))
            if i < n and j < n: k = i*(n+1)+j; fs.append((k, k+n+1, k+n+2, k+1))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); o = add(bpy.data.objects.new(name, me), parent, m, True)
    s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = thick; s.offset = 1
    return o

def plaid(name, c1, c2, c3, scale=6.0, obj=False):
    """kain kotak-kotak pakai normal kain asli"""
    f = A.get_texture("fabric_pattern_07", "1k"); m = bpy.data.materials.new(name); t, n, l = nt(m); b = n["Principled BSDF"]
    if obj: src = n.new("ShaderNodeTexCoord").outputs["Object"]
    else: src = n.new("ShaderNodeNewGeometry").outputs["Position"]
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(src, sep.inputs[0])
    def M(op, a, b=None):
        k = n.new("ShaderNodeMath"); k.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if hasattr(v, "links"): l.new(v, k.inputs[i])
            else: k.inputs[i].default_value = v
        return k.outputs[0]
    def stripe(s, w): return M("LESS_THAN", M("FRACT", M("MULTIPLY", s, scale)), w)
    a = stripe(sep.outputs[0], .5); c = stripe(sep.outputs[2] if obj else sep.outputs[1], .5)
    s = M("MULTIPLY", M("ADD", a, c), .5)
    cr = n.new("ShaderNodeValToRGB"); cr.color_ramp.interpolation = "CONSTANT"; e = cr.color_ramp.elements
    e[0].color = (*c1, 1); e[1].position = .25; e[1].color = (*c2, 1); x = e.new(.75); x.color = (*c3, 1)
    l.new(s, cr.inputs[0]); l.new(cr.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .95; b.inputs["Sheen Weight"].default_value = .08
    no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 160; bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .4; bp.inputs["Distance"].default_value = .01
    l.new(src, no.inputs[0]); l.new(no.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    return m

def house():
    w_wall = texmat("dinding", "oak_wood_planks", 1.6, bright=.75, sat=1.1, rot=(math.pi/2, 0, 0))
    w_floor = texmat("lantai", "wooden_floor_01", 2.0, bright=.8, sat=1.15)
    w_dark = texmat("balok", "dark_wooden_planks", 1.4, bright=.75, sat=1.2)
    w_raw = texmat("kayu", "raw_wooden_floor_01", 1.0, bright=.95, sat=1.15)
    stone = texmat("batu", "rustic_stone_wall_02", 1.3)
    bark = texmat("kulit kayu", "bark_brown_02", .7, bright=.8)
    iron = mat("besi", (.03, .03, .032), .45, .8, bump=.15, bscale=40)
    brass = mat("kuningan", (.75, .5, .2), .3, 1)
    cream = mat("krem", (.86, .8, .68), .85, sheen=.3, bump=.3, bscale=120)
    W.update(wood=w_raw, dark=w_dark, iron=iron, brass=brass, cream=cream)
    box(((X0+X1)/2, (Y0+Y1)/2, -.05), (X1-X0+.4, Y1-Y0+.4, .1), w_floor, 0)
    box(((X0+X1)/2, (Y0+Y1)/2, H+.05), (X1-X0+.4, Y1-Y0+.4, .1), w_wall, 0)
    winB, winR, winL, door = (-.55, 1.55, .62, 2.25), (-.15, 1.45, 1.05, 2.25), (-.9, .5, 1.0, 2.2), (-2.45, -1.55, 0, 1.75)
    wall("y", Y1, X0, X1, [winB], w_wall, w_dark, 1)
    wall("x", X1, Y0, Y1, [door, winR], w_wall, w_dark, 1)
    wall("x", X0, Y0, Y1, [winL], w_wall, w_dark, -1)
    wall("y", Y0, X0, X1, [], w_wall, w_dark, -1)
    g = rainglass()
    window("y", Y1, winB, w_dark, g, 1); window("x", X1, winR, w_dark, g, 1); window("x", X0, winL, w_dark, g, -1)
    for y in (-1.8, -.6, .6, 1.8): box(((X0+X1)/2, y, H-.1), (X1-X0, .16, .2), w_dark, .015)
    for x in (X0+.03, X1-.03): box((x, 0, .06), (.04, Y1-Y0, .12), w_dark)
    for y in (Y0+.03, Y1-.03): box((0.1, y, .06), (X1-X0, .04, .12), w_dark)
    # pintu engsel
    d = empty("pintu", (X1+.06, door[0]+.02, 0)); W["door"] = d
    dm = texmat("pintu", "oak_wood_planks", 1.0, tint=(.25, .55, .55), bright=1.0, rot=(0, math.pi/2, 0))
    box((0, .43, .87), (.06, .86, 1.72), dm, .01, parent=d)
    for z in (.35, 1.4): box((-.035, .43, z), (.03, .8, .1), w_dark, parent=d)
    ball((-.06, .76, .85), .032, brass, d)
    # hearth api unggun di tengah
    for i in range(15):
        a = 2*math.pi*i/15; r = .56
        ball((FIRE.x+r*math.cos(a), FIRE.y+r*math.sin(a), .085), (.125+.02*rnd.random(), .1, .1+.03*rnd.random()), stone, rot=(rnd.random()*.3, 0, a+math.pi/2),
             fn=lambda p, s=i: p*(1+.35*noise.noise(p*1.3+Vector((s*3.1, 0, 0)))), name="batu")
    cyl((FIRE.x, FIRE.y, 0), (FIRE.x, FIRE.y, .035), .54, mat("abu", (.05, .045, .04), .95, bump=1, bscale=25), smooth=False)
    ember = mat("bara", (.03, .012, .008), .9, bump=.6, bscale=20); t, n, l = nt(ember); b = n["Principled BSDF"]
    no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 14; cr = n.new("ShaderNodeValToRGB"); e = cr.color_ramp.elements; e[0].position = .48; e[0].color = (0, 0, 0, 1); e[1].position = .68; e[1].color = (1, .16, .02, 1)
    l.new(no.outputs[0], cr.inputs[0]); l.new(cr.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 6; W["ember"] = b.inputs["Emission Strength"]
    for i in range(7):
        a = 2*math.pi*i/7+.3; r = .34
        p = (FIRE.x+r*math.cos(a), FIRE.y+r*math.sin(a), .07); q = (FIRE.x-.04*math.cos(a), FIRE.y-.04*math.sin(a), .34)
        cyl(p, q, .045, bark, .04, name="kayu"); cyl(Vector(p).lerp(q, .55), Vector(q)*1, .049, ember, .043)
    for i in range(26):
        a, r = rnd.random()*6.28, .28*rnd.random()**.5
        ball((FIRE.x+r*math.cos(a), FIRE.y+r*math.sin(a), .05), .03+.02*rnd.random(), ember, seg=10)
    right = Vector((CAM.y-FIRE.y, FIRE.x-CAM.x, 0)).normalized()*-1; back = Vector((FIRE.x-CAM.x, FIRE.y-CAM.y, 0)).normalized()
    W["flames"] = []
    for i, (dx, dz, sx, sy) in enumerate([(0, .1, .62, .8), (-.13, -.04, .45, .55), (.13, -.08, .46, .5), (.02, -.16, .5, .4)]):
        c = FIRE+right*dx-back*(dz*-1); me = bpy.data.meshes.new("api")
        vs = [c-right*sx/2, c+right*sx/2, c+right*sx/2+Vector((0, 0, sy)), c-right*sx/2+Vector((0, 0, sy))]
        me.from_pydata([(v.x, v.y, v.z+.06) for v in vs], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new()
        for k, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[k].uv = q
        o = add(bpy.data.objects.new("api", me), m=flame_mat(i)); o.visible_shadow = o.visible_diffuse = False; W["flames"].append(o)
    spark = mat("percik", (1, .4, .1), emit=(1, .35, .06), es=25); W["sparks"] = []
    for i in range(22):
        o = ball((0, 0, -1), .005, spark, seg=8); o.visible_shadow = o.visible_diffuse = False; W["sparks"].append(o)
    # cerobong gantung
    cyl((FIRE.x, FIRE.y, 1.78), (FIRE.x, FIRE.y, 2.12), .5, iron, .11, seg=48); cyl((FIRE.x, FIRE.y, 2.1), (FIRE.x, FIRE.y, H), .1, iron)
    torus((FIRE.x, FIRE.y, 1.78), .5, .015, brass)
    # karpet bulat
    rug = texmat("karpet", "quatrefoil_jacquard_fabric", .5, tint=(.85, .55, .45), bright=.75, sat=.85, rough=.95)
    cyl((FIRE.x, FIRE.y, .0), (FIRE.x, FIRE.y, .012), 1.18, rug, seg=64); torus((FIRE.x, FIRE.y, .01), 1.18, .02, cream, scale=(1, 1, .6))
    # kasur
    bx, by = -1.95, 1.78
    for o in bpy.data.objects:
        pass
    for x, h in ((X0+.06, .95), (-.92, .5)):
        box((x, by, h/2), (.08, 1.62, h), w_raw, .02)
        for y in (by-.8, by+.8): cyl((x, y, 0), (x, y, h+.05), .05, w_raw); ball((x, y, h+.08), .06, w_raw)
    for y in (by-.78, by+.78): box((bx, y, .24), (2.0, .06, .2), w_raw, .02)
    box((bx, by, .36), (1.9, 1.46, .2), cream, .06)
    for y in (by-.36, by+.36): ball((X0+.36, y, .52), (.2, .3, .09), cream, fn=lambda p: Vector((math.copysign(abs(p.x)**.6, p.x), math.copysign(abs(p.y)**.6, p.y), p.z)))
    quilt = plaid("selimut", (.42, .045, .035), (.62, .43, .25), (.035, .10, .13), 3.4); W["quilt_m"] = quilt
    W["quilt"] = quilt_obj = cloth("selimut", -1.62, by, 1.36, 1.62, .485, lambda u, v, x, y: .0, quilt, n=56, thick=.035)
    W["quilt_rest"] = [v.co.copy() for v in quilt_obj.data.vertices]
    # sofa, jam, rak
    s = model("sofa_02", (2.62, .62, 0), -math.pi/2); W["sofa"] = s
    cl = model("vintage_grandfather_clock_01", (2.93, -.82, 0), -math.pi/2, .95); W["clock"] = cl
    for mm in bpy.data.materials:
        if mm.name.startswith("vintage_grandfather_clock_01_glass"):
            t_, n_, l_ = nt(mm); n_.clear(); o_ = n_.new("ShaderNodeOutputMaterial"); a_ = n_.new("ShaderNodeBsdfTransparent"); g_ = n_.new("ShaderNodeBsdfGlossy"); g_.inputs["Roughness"].default_value = .05; m_ = n_.new("ShaderNodeMixShader"); m_.inputs[0].default_value = .05
            l_.new(a_.outputs[0], m_.inputs[1]); l_.new(g_.outputs[0], m_.inputs[2]); l_.new(m_.outputs[0], o_.inputs[0])
    light("POINT", "Lclock", (2.62, -.82, 1.95), (1, .8, .55), 1.6, .05)
    model("Shelf_01", (2.45, 2.52, 0), 0)
    for i, z in enumerate((.42, .82, 1.22, 1.62)):
        model("book_encyclopedia_set_01", (2.25+.12*(i % 2), 2.5, z), 0, .95)
    model("potted_plant_01", (-.72, 2.42, 0), .5, .8); model("potted_plant_02", (2.75, 2.0, 0), 1, .7) ; model("potted_plant_04", (.2, 2.62, .63), 0, 1)
    model("vintage_oil_lamp", (-2.75, .72, .55), 0, .55); model("side_table_01", (-2.72, .7, 0), 0, 1)
    model("wicker_basket_01", (-2.72, -.42, .6), 1.4); model("cassette_player", (-2.7, .05, .6), 1.2, 1.1)
    box((-2.72, -.2, .3), (.46, 1.0, .58), w_raw, .02);
    for y in (-.44, .04): box((-2.48, y, .3), (.02, .42, .44), w_dark); ball((-2.46, y+.12, .32), .018, brass)
    for aid, p, r in [("fancy_picture_frame_01", (X1-.03, -1.25, 1.75), -math.pi/2), ("hanging_picture_frame_02", (-1.95, Y1-.03, 1.75), 0), ("fancy_picture_frame_02", (-1.2, Y1-.05, 1.6), 0), ("fancy_picture_frame_01", (-.85, Y0+.03, 1.55), math.pi), ("fancy_picture_frame_02", (-1.6, Y0+.05, 1.5), math.pi), ("hanging_picture_frame_02", (X0+.03, 1.7, 1.7), math.pi/2)]:
        model(aid, p, r, .85, sit=False)
    for (cx, cy, cz, rz) in [(-1.95, Y1-.05, 1.75, 0), (X0+.05, 1.7, 1.7, math.pi/2)]:
        me = bpy.data.meshes.new("foto"); a, b_ = .255, .15; me.from_pydata([(-a, 0, -b_), (a, 0, -b_), (a, 0, b_), (-a, 0, b_)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new()
        for k, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[k].uv = q
        fm = mat("foto", rough=.4); t_, n_, l_ = nt(fm); im = n_.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(os.path.join(HERE, "foto.jpg"), check_existing=True); l_.new(im.outputs[0], n_["Principled BSDF"].inputs["Base Color"])
        o = add(bpy.data.objects.new("foto", me), m=fm); o.location = (cx, cy, cz); o.rotation_euler = (0, 0, rz)
    # dapur sepanjang dinding depan
    box((.95, Y0+.29, .3), (2.5, .54, .56), w_raw, .01); box((.95, Y0+.3, .6), (2.56, .6, .05), w_dark, .012)
    for i in range(5): box((-.05+.5*i, Y0+.57, .3), (.45, .02, .48), dm, .01); ball((.1+.5*i, Y0+.59, .42), .015, brass)
    model("electric_stove", (-.75, Y0+.33, 0), math.pi, .95) if False else None
    model("wooden_cutting_board", (.5, Y0+.3, .63), .3); model("wicker_basket_01", (1.6, Y0+.3, .63), .2); model("pot_enamel_01", (1.1, Y0+.28, .63), 1)
    for z in (1.35, 1.75): box((.95, Y0+.14, z), (2.3, .24, .04), w_raw)
    pal = [(.75, .2, .12), (.9, .75, .5), (.2, .4, .42), (.85, .5, .12), (.3, .42, .2)]
    for i in range(16):
        x = -.05+.133*i; z = 1.37 if i % 2 else 1.77; h = .1+.08*rnd.random()
        cyl((x, Y0+.14, z), (x, Y0+.14, z+h), .045, mat("toples", rnd.choice(pal), .25, coat=.5)); cyl((x, Y0+.14, z+h), (x, Y0+.14, z+h+.02), .047, w_raw)
    # tangga lipat
    W["ladder"] = model("wooden_ladder", (-2.12, -1.84, 0), math.radians(42), .8)
    # meja makan + bangku
    T = (.62, -1.5); W["T"] = T
    cyl((*T, .44), (*T, .48), .5, w_raw, seg=48); cyl((*T, 0), (*T, .44), .06, w_dark); cyl((*T, 0), (*T, .03), .26, w_dark)
    for p in ((.62, -.78), (1.36, -1.5)): cyl((*p, .22), (*p, .27), .17, w_raw, seg=32); [cyl((p[0]+.11*math.cos(a), p[1]+.11*math.sin(a), .22), (p[0]+.15*math.cos(a), p[1]+.15*math.sin(a), 0), .018, w_dark) for a in (0.5, 2.6, 4.7)]
    # lampu gantung + lampu tumblr
    W["bulbm"] = bm_ = mat("bohlam", (1, .8, .5), emit=(1, .62, .28), es=20)
    model("modern_ceiling_lamp_01", (T[0], T[1], 2.42), 0, .62)
    small = mat("tumblr", (1, .8, .5), emit=(1, .55, .2), es=14); W["fairy"] = nt(small)[1]["Principled BSDF"].inputs["Emission Strength"]
    def string(a, b, n, sag):
        a, b = Vector(a), Vector(b); prev = None
        for i in range(n+1):
            t = i/n; p = a.lerp(b, t)-Vector((0, 0, sag*4*t*(1-t)))
            if prev is not None: cyl(prev, p, .004, iron, seg=5)
            if 0 < i < n: ball(p-Vector((0, 0, .03)), .017, small, seg=10).visible_shadow = False
            prev = p
    for i in range(4): string((X0+.1+1.52*i, Y1-.1, 2.72), (X0+.1+1.52*(i+1), Y1-.1, 2.72), 9, .22)
    for i in range(3): string((X1-.1, Y1-.1-1.76*i, 2.72), (X1-.1, Y1-.1-1.76*(i+1), 2.72), 10, .22)
    string((X0+.1, Y1-.1, 2.72), (X0+.1, .3, 2.72), 12, .25)
    # korden
    cur = mat("korden", (.62, .2, .12), .95, sheen=.5, bump=.3, bscale=150)
    def curtain(axis, u, pos, z0, z1, w=.34):
        vs, fs = [], []; N = 40
        for i in range(N+1):
            for j in range(9):
                s = i/N; z = z0+(z1-z0)*j/8; k = 1-.35*math.exp(-((j/8-.35)/.16)**2); q = u+(s-.5)*w*k; dd = pos+.03*math.sin(s*30)
                vs.append((dd, q, z) if axis == "x" else (q, dd, z))
                if i < N and j < 8: a = i*9+j; fs.append((a, a+9, a+10, a+1))
        me = bpy.data.meshes.new("korden"); me.from_pydata(vs, [], fs); add(bpy.data.objects.new("korden", me), m=cur, smooth=True)
    for u in (winB[0]-.14, winB[1]+.14): curtain("y", u, Y1-.09, .5, 2.4)
    for u in (winR[0]-.12, winR[1]+.12): curtain("x", u, X1-.09, .95, 2.4, .28)
    for u in (winL[0]-.12, winL[1]+.12): curtain("x", u, X0+.09, .9, 2.35, .28)
    cyl((winB[0]-.4, Y1-.09, 2.42), (winB[1]+.4, Y1-.09, 2.42), .014, brass); cyl((X1-.09, winR[0]-.35, 2.42), (X1-.09, winR[1]+.35, 2.42), .014, brass)
    # bantal sofa
    pil = plaid("bantal", (.8, .5, .15), (.85, .75, .55), (.5, .16, .1), 9)
    for y, r in ((-.02, .3), (1.28, -.3)): ball((2.62, y, .52), (.07, .17, .17), pil, rot=(0, .35, r), fn=lambda p: Vector((p.x*(1-.5*max(abs(p.y), abs(p.z))**4), math.copysign(abs(p.y)**.6, p.y), math.copysign(abs(p.z)**.6, p.z))))
    # luar
    gr = texmat("tanah", "forest_ground_04", 2.2, bright=.55, rough=.35)
    for c, s in [((0, 7.9, -.12), (24, 10, .1)), ((9.4, -2, -.12), (12, 12, .1)), ((-8.2, -2, -.12), (10, 12, .1))]: box(c, s, gr, 0)
    puddle = mat("genangan", (.02, .025, .03), .03)
    ball((.55, 4.35, -.075), (.9, .6, .012), puddle); ball((4.2, -2, -.075), (.6, .7, .012), puddle)
    for i in range(16):
        a = rnd.uniform(-4.5, 6); r = rnd.uniform(6.5, 11)
        cyl((a, r, -.2), (a+rnd.uniform(-.3, .3), r, 7), rnd.uniform(.12, .24), bark, .1, seg=14)
    # hujan
    rm = bpy.data.materials.new("hujan"); t, n, l = nt(rm); n.clear(); o_ = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission"); tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .3
    l.new(tr.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o_.inputs[0]); W["rain_em"] = em
    vs, fs = [], []; W["rain"] = []
    zones = [((-3, 3.05), (6, 6.0), 520), ((3.55, -4), (6, 4), 260), ((-6, -3), (-3.4, 3), 200)]
    for (x0, y0), (x1, y1), cnt in zones:
        for _ in range(cnt):
            x, y, z0 = rnd.uniform(x0, x1), rnd.uniform(y0, y1), rnd.uniform(0, 5); dvec = Vector((x-CAM.x, y-CAM.y, 0)).normalized(); s = Vector((-dvec.y, dvec.x, 0))*.0035
            L = rnd.uniform(.14, .3); k = len(vs); p = Vector((x, y, 0))
            W["rain"].append((x, y, z0, L, s, rnd.uniform(6.5, 9)))
            vs += [p-s, p+s, p+s+Vector((0, 0, L)), p-s+Vector((0, 0, L))]; fs.append((k, k+1, k+2, k+3))
    me = bpy.data.meshes.new("hujan"); me.from_pydata(vs, [], fs); o = add(bpy.data.objects.new("hujan", me), m=rm); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; W["rain_o"] = o

def light(kind, name, loc, col, power, size=.1, rot=None, sx=None, sy=None):
    d = bpy.data.lights.new(name, kind); d.color = col; d.energy = power
    if kind == "AREA": d.shape = "RECTANGLE"; d.size, d.size_y = sx, sy
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new(name, d); o.location = loc
    if rot: o.rotation_euler = rot
    add(o); o.visible_camera = False; o.visible_glossy = kind == "AREA" and False; W[name] = d; W[name+"_o"] = o; return o

def lights():
    light("POINT", "Lfire", (FIRE.x, FIRE.y, .42), (1, .42, .13), 60, .16)
    light("POINT", "Lfire2", (FIRE.x-.1, FIRE.y-.1, .75), (1, .5, .2), 25, .2)
    light("AREA", "Lwinb", (.5, Y1-.02, 1.45), (.7, .85, 1), 60, rot=(-math.pi/2, 0, 0), sx=2.0, sy=1.55)
    light("AREA", "Lwinr", (X1-.02, .65, 1.65), (.7, .85, 1), 40, rot=(0, math.pi/2, 0), sx=1.1, sy=1.5)
    light("AREA", "Lwinl", (X0+.02, -.2, 1.6), (.7, .85, 1), 30, rot=(0, -math.pi/2, 0), sx=1.1, sy=1.3)
    light("POINT", "Llamp", (W["T"][0], W["T"][1], 2.36), (1, .70, .42), 35, .12)
    light("POINT", "Loil", (-2.75, .72, .98), (1, .55, .2), 6, .04)
    light("AREA", "Lfairy", (0, 0, H-.25), (1, .6, .28), 14, rot=(0, 0, 0), sx=5, sy=4.4)
    light("AREA", "Lfill", (-2.2, -2.3, 2.75), (1, .78, .55), 12, rot=(math.radians(48), 0, math.radians(-45)), sx=1.6, sy=1.0)
    light("POINT", "Lout", (4.5, 5.5, 7), (.75, .85, 1), 0, 1.2)
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    e = n.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(A.get_hdri("niederwihl_forest", "2k")); mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
    l.new(e.outputs[0], mx.inputs[6]); l.new(mx.outputs[2], n["Background"].inputs[0]); W["sky_tint"] = mx.inputs[7]; W["sky"] = n["Background"].inputs[1]
    w.cycles_visibility.diffuse = True

# ---------------------------------------------------------------- karakter
def fur(ob, m_idx, length, count, seed, bend=.35, dens=None, lenf=None):
    """bulu halus: helai dibuat jadi satu mesh curves ikut objeknya"""
    me = ob.data; me.calc_loop_triangles(); r = random.Random(seed); sc = ob.scale; k_ = 1
    tris = [t for t in me.loop_triangles]; ar = [t.area for t in tris]; cu = bpy.data.hair_curves.new(ob.name+"_bulu")
    pts = [];
    picks = r.choices(tris, ar, k=count)
    for t in picks:
        a, b = r.random(), r.random()
        if a+b > 1: a, b = 1-a, 1-b
        v = [me.vertices[i] for i in t.vertices]; p = v[0].co*(1-a-b)+v[1].co*a+v[2].co*b; nn = (v[0].normal*(1-a-b)+v[1].normal*a+v[2].normal*b).normalized()
        if dens and r.random() > dens(p): continue
        down = Vector((0, .0, -1)); tdir = (down-nn*down.dot(nn)); L = length*r.uniform(.6, 1.15)*(lenf(p) if lenf else 1); j = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)))*.25
        d0 = (nn+j*.6).normalized(); d1 = (nn*(1-bend)+tdir*bend*1.6+j).normalized(); S = Vector((1/sc[0], 1/sc[1], 1/sc[2]))
        q1 = p+d0*L*.5*S; q2 = q1+d1*L*.5*S
        pts.append((p, q1, q2))
    cu.add_curves([3]*len(pts));
    flat = [c for tr in pts for p in tr for c in p]
    cu.attributes["position"].data.foreach_set("vector", flat)
    ra = cu.attributes.get("radius") or cu.attributes.new("radius", "FLOAT", "POINT")
    ra.data.foreach_set("value", [x for _ in pts for x in (.0008/k_, .0006/k_, .0002/k_)])
    cu.update_tag(); o = bpy.data.objects.new(ob.name+"_bulu", cu); add(o, ob); cu.materials.append(m_idx); return o

class Bird:
    def __init__(s, kind, nfur=1.0):
        duck = s.duck = kind == "bebek"; s.kind = kind
        body = (1.0, .70, .10) if duck else (.93, .88, .80)
        mb = mat(kind+" bulu", body, .8, sheen=.6);
        org = mat(kind+" paruh", (1, .33, .03) if duck else (1, .55, .08), .35, coat=.3)
        blk = mat("mata", (.008, .006, .006), .05, coat=1); wht = mat("kilau", (1, 1, 1), .2, emit=(1, 1, 1), es=1.2); mouthm = mat("mulut", (.45, .05, .05), .5); red = mat("jengger", (.8, .03, .03), .4, coat=.2, bump=.2, bscale=40)
        blush = mat("pipi", (1, .32, .18) if duck else (1, .45, .38), .9)
        s.root = empty(kind); s.hip = empty(kind+"_hip", (0, 0, .3), s.root)
        # badan (menghadap +Y lokal)
        def pear(p): k = 1-.22*max(p.z, 0); return Vector((p.x*k, p.y*k+.10*max(-p.z, 0)*0, p.z))
        s.body = ball((0, -.02, .03), (.25, .255, .27), mb, s.hip, fn=pear, name=kind+"_badan", seg=48)
        s.head = empty(kind+"_kepala", (0, .01, .27), s.hip)
        hs = (.245, .235, .225) if duck else (.225, .22, .235)
        s.skull = ball((0, 0, .17), hs, mb, s.head, name=kind+"_tengkorak", seg=48)
        if duck:
            def bill(p): return Vector((p.x*(1-.18*max(p.y, 0)), p.y, p.z*(1-.45*max(p.y, 0))+.35*max(p.y, 0)**2))
            s.bill = ball((0, .2, .135), (.115, .135, .038), org, s.head, name="paruh", fn=bill); s.jaw = empty("rahang", (0, .16, .115), s.head)
            ball((0, .035, -.006), (.095, .1, .022), org, s.jaw); ball((0, .04, .006), (.075, .08, .016), mouthm, s.jaw)
            for i, (x, a) in enumerate(((-.02, .5), (.0, .1), (.025, -.45))): ball((x, -.03, .41), (.018, .022, .06), mb, s.head, rot=(.5, a, 0))
            tail = [((0, -.24, .06), (.09, .12, .05), (.7, 0, 0)), ((0, -.3, .13), (.05, .07, .035), (1.0, 0, 0))]
        else:
            def bk(p): return Vector((p.x*(1-.75*max(p.y, 0)), p.y, p.z*(1-.7*max(p.y, 0))-.2*max(p.y, 0)))
            s.bill = ball((0, .2, .165), (.05, .1, .035), org, s.head, name="paruh", fn=bk); s.jaw = empty("rahang", (0, .19, .14), s.head)
            ball((0, .03, 0), (.036, .06, .018), org, s.jaw, fn=bk); ball((0, .205, .075), (.026, .022, .045), red, s.jaw.parent)
            for y, z, r in ((.09, .405, .05), (.02, .435, .062), (-.06, .415, .052)): ball((0, y, z), (.026, r*.9, r*1.15), red, s.head)
            tail = [((x, -.27, .13), (.035, .05, .15), (.55, x*4, 0)) for x in (-.07, -.035, 0, .035, .07)]
        s.tail = empty("ekor", (0, 0, 0), s.hip)
        for c, sc, r in tail: ball(c, sc, mb, s.tail, rot=r)
        s.lids = []; s.eyes = []
        ex, ez = (.098, .215) if duck else (.09, .225); ey = hs[1]*math.sqrt(1-(ex/hs[0])**2-((ez-.17)/hs[2])**2)-.008
        for sx in (-1, 1):
            e = empty("mata", (sx*ex, ey, ez), s.head); e.rotation_euler = (0, 0, -sx*.42); s.eyes.append(e)
            op = empty("melek", (0, 0, 0), e); cl_ = empty("merem", (0, 0, 0), e); s.eyes[-1] = (op, cl_)
            ball((0, 0, 0), (.036, .024, .046), blk, op); ball((-.010*1, .021, .018), .0095, wht, op, seg=12); ball((.011, .021, -.014), .005, wht, op, seg=10)
            lid = ball((0, .003, .05), (.043, .032, .05), mat("kelopak", tuple(c*.9 for c in body), .8), e, seg=24); s.lids.append(lid)
            for q in range(9):
                a0, a1 = math.pi*(1.1+.8*q/9), math.pi*(1.1+.8*(q+1)/9)
                cyl((.036*math.cos(a0), .024, .036*math.sin(a0)+.018), (.036*math.cos(a1), .024, .036*math.sin(a1)+.018), .0055, blk, parent=cl_, seg=8); ball((.036*math.cos(a1), .024, .036*math.sin(a1)+.018), .0055, blk, cl_, seg=8)
            ball((sx*(ex+.05), ey-.035, ez-.075), (.034, .013, .022), blush, s.head, rot=(0, 0, -sx*.75))
        # sayap
        s.wing = []
        for sx in (-1, 1):
            w = empty("bahu", (sx*.205, .03, .17), s.hip); s.wing.append(w)
            def wf(p): return Vector((p.x, p.y*(1-.25*p.z), p.z))
            ww = ball((sx*.02, 0, -.13), (.042, .085, .16), mb, w, fn=wf, name=kind+"_sayap")
            for k in (-1, 0, 1): ball((sx*.02, k*.042, -.265), (.026, .032, .055), mb, w, rot=(-k*.3, 0, 0))
            tip = empty("tangan", (sx*.02, .02, -.28), w); w["tip"] = tip.name
            if nfur: fur(ww, mb, .015, int(11000*nfur), 3+sx)
        # kaki
        s.leg = []
        for sx in (-1, 1):
            g = empty("paha", (sx*.105, 0, -.13), s.hip); s.leg.append(g)
            cyl((0, 0, 0), (0, 0, -.15), .026, org, parent=g); f = empty("telapak", (0, 0, -.15), g)
            def foot(p): return Vector((p.x*(.65+.5*(p.y+1)/2), p.y, p.z))
            if duck: ball((0, .05, 0), (.085, .115, .02), org, f, fn=foot); [ball((k*.05, .15, 0), (.022, .03, .018), org, f) for k in (-1, 0, 1)]
            else: [ball((k*.035, .06, 0), (.018, .075, .016), org, f, rot=(0, 0, -k*.45)) for k in (-1, 0, 1)]; ball((0, -.04, 0), (.016, .04, .014), org, f)
            g["foot"] = f.name
        # baju
        if duck:
            sc = mat("syal", (.03, .27, .30), .95, sheen=.6, bump=.9, bscale=90)
            torus((0, .0, .245), .165, .052, sc, s.hip, scale=(1.05, 1.05, .85)); s.scarf = empty("ujungsyal", (.11, .16, .24), s.hip)
            box((0, .02, -.1), (.085, .03, .2), sc, .012, parent=s.scarf); [box((k*.022, .02, -.215), (.012, .012, .04), sc, .003, parent=s.scarf) for k in (-1, 0, 1)]
        else:
            ap = plaid("celemek", (.65, .06, .05), (.9, .8, .7), (.35, .03, .03), 4.2, obj=True)
            def shell(p): return pear(p)
            a = ball((0, -.02, .03), (.262, .268, .24), ap, s.hip, fn=shell, seg=48); bm = bmesh.new(); bm.from_mesh(a.data)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .52 or v.co.z < -.80], context="VERTS"); bm.to_mesh(a.data); bm.free()
            torus((0, 0, .245), .15, .035, mat("kerah", (.88, .78, .62), .95, sheen=.5, bump=.8, bscale=90), s.hip); s.scarf = None
        if nfur:
            fur(s.skull, mb, .02, int(42000*nfur), 1, lenf=lambda p: 1-.78*max(0, min(1, (p.y-.35)/.4)))
            fur(s.body, mb, .02, int((36000 if duck else 40000)*nfur), 2, dens=(None if duck else (lambda p: 1 if p.z < -.78 or p.z > .48 else 0)))

    def tip(s, i): return bpy.data.objects[s.wing[i]["tip"]]

    def pose(s, P):
        g = P.get
        s.root.location = (P["x"], P["y"], P["z"]); s.root.rotation_euler = (g("lay", 0), g("roll", 0), P["yaw"]); q = 1+g("sq", 0); s.root.scale = (1/math.sqrt(q), 1/math.sqrt(q), q)
        sit = g("sit", 0)
        s.hip.location = (0, 0, .3-.13*sit+g("bob", 0)); s.hip.rotation_euler = (g("lean", 0), g("sway", 0), g("twist", 0))
        s.head.rotation_euler = (g("hp", 0), g("hr", 0), g("hy", 0))
        for i, sx in enumerate((-1, 1)):
            k = "LR"[i]; s.wing[i].rotation_euler = (g("f"+k, 0), -sx*(.16+g("o"+k, 0)), sx*g("t"+k, 0))
            sw = g("step", 0)*sx; s.leg[i].rotation_euler = (sw+sit*1.45, 0, -sx*.12*sit); bpy.data.objects[s.leg[i]["foot"]].rotation_euler = (-sw*.6, 0, 0)
            b = max(0, min(1, g("blink", 0))); shut = b > .82; s.eyes[i][0].scale = (.001,)*3 if shut else (1, 1, 1); s.eyes[i][1].scale = (1, 1, 1) if shut else (.001,)*3; k = 0.001 if shut or b < .06 else min(1, b*2.5); s.lids[i].scale = (.043*k, .032*k, .05*k); s.lids[i].location = (0, .004, .062-.045*b)
        s.jaw.rotation_euler = (-.6*g("mouth", 0), 0, 0); s.tail.rotation_euler = (0, 0, g("tw", 0))
        if s.scarf: s.scarf.rotation_euler = (g("sc", 0)+.12, 0, 0)

def props():
    p = {}; wood, dark, iron = W["wood"], W["dark"], W["iron"]
    wh = mat("keramik", (.85, .82, .76), .2, coat=.6); teal = mat("keramik2", (.12, .36, .38), .2, coat=.6)
    # panci: wajan
    e = p["pan"] = empty("wajan"); cyl((0, 0, 0), (0, 0, .035), .1, iron, .125, e, 36); cyl((0, -.1, .025), (0, -.36, .05), .013, dark, parent=e); cyl((0, 0, .03), (0, 0, .0352), .117, mat("dalam", (.012, .012, .012), .3), parent=e)
    pc = mat("pancake", (.80, .46, .16), .7, bump=.3, bscale=40); e = p["cake"] = empty("pancake"); ball((0, 0, .0), (.085, .085, .014), pc, e)
    for i, c in enumerate(((.36, -1.32), (.88, -1.38))):
        e = p[f"plate{i}"] = empty("piring", (c[0]+.12*(1-i), c[1]-.0, .48)); cyl((0, 0, 0), (0, 0, .012), .07, wh, .115, e, 40); q = p[f"stack{i}"] = empty("tumpuk", parent=e)
        for k in range(3): ball((.004*k, .003*k, .025+.02*k), (.083, .083, .0125), pc, q)
        box((.01, .005, .082), (.03, .03, .012), mat("mentega", (1, .85, .35), .4), .004, parent=q)
    for i in range(2):
        e = p[f"mug{i}"] = empty("gelas"); cyl((0, 0, 0), (0, 0, .085), .036, teal if i == 0 else mat("merah", (.6, .1, .07), .25, coat=.5), .04, e); torus((.048, 0, .043), .022, .006, teal, e, rot=(math.pi/2, 0, 0)); cyl((0, 0, .078), (0, 0, .0855), .035, mat("coklat", (.12, .045, .015), .2), parent=e)
    e = p["broom"] = empty("sapu"); cyl((0, 0, -.12), (0, 0, .75), .013, wood, parent=e); st = mat("jerami", (.78, .55, .2), .9, bump=1, bscale=60); cyl((0, 0, -.33), (0, 0, -.1), .10, st, .03, e, 14); cyl((0, 0, -.14), (0, 0, -.11), .037, mat("tali", (.6, .08, .06), .8), parent=e)
    e = p["towel"] = empty("handuk"); cloth("handuk", 0, 0, .42, .34, 0, lambda u, v, x, y: .02*math.sin(u*9)+.015*math.sin(v*11)-.12*((u-.5)**2+(v-.5)**2)*2, mat("handuk", (.85, .82, .9), 1, sheen=.7, bump=1, bscale=140), n=24, thick=.018, parent=e)
    e = p["book"] = empty("buku"); pg = mat("kertas", (.9, .85, .74), .9); cv = mat("sampul", (.1, .22, .4), .6)
    for sx in (-1, 1): box((sx*.075, 0, 0), (.15, .21, .012), cv, .003, rot=(0, -sx*.25, 0), parent=e); box((sx*.072, 0, .015), (.138, .195, .018), pg, .004, rot=(0, -sx*.25, 0), parent=e)
    e = p["page"] = empty("lembar", parent=p["book"]); box((.066, 0, 0), (.132, .19, .0015), pg, 0, parent=e); e.location = (0, 0, .02)
    p["uke"] = model("Ukulele_01", (0, 0, 0), 0, 1.0, sit=False, name="ukulele")
    for i in range(2):
        e = p[f"stick{i}"] = empty("tusuk"); cyl((0, 0, 0), (0, .5, 0), .006, dark, parent=e, seg=8); mm = mat(f"marsh{i}", (.95, .9, .84), .8, sheen=.3); cyl((0, .46, 0), (0, .53, 0), .028, mm, parent=e, seg=20); p[f"mm{i}"] = nt(mm)[1]["Principled BSDF"].inputs["Base Color"]
    bl = plaid("selimut sofa", (.02, .075, .085), (.36, .25, .13), (.26, .05, .015), 7); p["throw"] = cloth("selimutsofa", 2.24, .62, .74, 1.12, .55, lambda u, v, x, y: -.45*max(0, .42-u)**1.0*1.35+.09*math.exp(-((v-.27)/.16)**2)+.09*math.exp(-((v-.73)/.16)**2)-.25*max(0, abs(v-.5)-.42)*2+.012*math.sin(v*23+u*6), bl, thick=.025)
    e = p["note"] = empty("musik"); nm = mat("not", (1, .7, .25), .5, emit=(1, .55, .15), es=1.5)
    for i in range(5):
        q = p[f"n{i}"] = empty("n"); ball((0, 0, 0), (.022, .012, .017), nm, q, seg=14); cyl((.018, 0, 0), (.018, 0, .075), .004, nm, parent=q, seg=6); ball((.03, 0, .068), (.016, .004, .009), nm, q, seg=10)
    zm = mat("zzz", (.75, .85, 1), .5, emit=(.55, .7, 1), es=1.6)
    for i in range(6):
        cu = bpy.data.curves.new("z", "FONT"); cu.body = "z"; cu.size = .16; cu.extrude = .008; cu.align_x = "CENTER"; q = p[f"z{i}"] = add(bpy.data.objects.new("z", cu)); cu.materials.append(zm); q.visible_shadow = False
    dm = mat("air", (.8, .9, 1), .05, emit=(.6, .75, .9), es=.35)
    for i in range(26): p[f"d{i}"] = ball((0, 0, -5), .012, dm, seg=8)
    for i in range(9): e = p[f"wet{i}"] = ball((0, 0, -5), (.075, .06, .003), mat("basah", (.05, .035, .025), .04), seg=18)
    return p

def build(nfur=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    house(); lights()
    return Bird("bebek", nfur), Bird("ayam", nfur), props()

def camera():
    d = bpy.data.cameras.new("cam"); o = add(bpy.data.objects.new("cam", d)); d.clip_start = .02; bpy.context.scene.camera = o; return o

def settings(w, h, spp, threads=0):
    s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; c.device = "CPU"; c.samples = spp; c.use_adaptive_sampling = False
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.denoising_prefilter = "FAST"
    try: c.denoising_quality = "BALANCED"
    except Exception: pass
    c.max_bounces = 3; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 10; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 20; c.caustics_reflective = c.caustics_refractive = False
    s.render.use_persistent_data = True; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .8
    s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = 95
