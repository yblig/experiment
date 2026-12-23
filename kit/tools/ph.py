"""Real CC0 assets from Poly Haven (polyhaven.com): textured 3D models, PBR textures, HDRI skies.

    import ph
    apple = ph.model(z, "food_apple_01", height=0.3, loc=(0, 0, 1))   # real scanned apple
    ph.texture_floor(z, "brown_planks_09", size=12, repeat=6)          # real wood floor
    m = ph.material("rough_plasterbrick_05", repeat=3)                  # PBR material for any object
    ph.hdri("studio_small_09", strength=1.0)                            # real sky / studio lighting
    ph.search("apple", "models")  -> ["food_apple_01", ...]            # find asset ids

Everything Poly Haven ships is CC0 (public domain): fine for monetized videos, no credit needed.
Files are cached in $WHATIF_CACHE (default /home/claude/batch/cache) so each asset downloads once,
even when several render processes ask for it at the same time.
"""
import fcntl, json, os, ssl, time, urllib.request

API = "https://api.polyhaven.com"
CACHE = os.environ.get("WHATIF_CACHE", "/home/claude/batch/cache")
UA = {"User-Agent": "WhatIfLab/1.0"}


def _ctx():
    ca = "/root/.ccr/ca-bundle.crt"
    return ssl.create_default_context(cafile=ca) if os.path.exists(ca) else ssl.create_default_context()


def _get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60, context=_ctx()) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(2 + 3 * i)


def _json(url, cache_name):
    p = os.path.join(CACHE, "_api", cache_name)
    if os.path.exists(p) and time.time() - os.path.getmtime(p) < 7 * 86400:
        return json.load(open(p))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    data = json.loads(_get(url))
    tmp = p + f".{os.getpid()}"
    json.dump(data, open(tmp, "w"))
    os.replace(tmp, p)
    return data


def _download(url, dest):
    if os.path.exists(dest):
        return dest
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest + ".lock", "w") as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        if not os.path.exists(dest):
            tmp = dest + f".{os.getpid()}"
            open(tmp, "wb").write(_get(url))
            os.replace(tmp, dest)
    return dest


def assets(kind="models"):
    """All Poly Haven assets of a kind ('models', 'textures', 'hdris') -> {id: info}."""
    return _json(f"{API}/assets?t={kind}", f"assets_{kind}.json")


def search(query, kind="models", limit=12):
    """Asset ids whose id, name, tags or categories match every word of `query`."""
    words = query.lower().split()
    out = []
    for aid, info in assets(kind).items():
        hay = " ".join([aid, info.get("name", "")] + info.get("tags", []) + info.get("categories", [])).lower()
        if all(w in hay for w in words):
            out.append((-info.get("download_count", 0), aid))
    return [a for _, a in sorted(out)[:limit]]


def files(aid):
    return _json(f"{API}/files/{aid}", f"files_{aid}.json")


# ------------------------------------------------------------------ models

def fetch_model(aid, res="1k"):
    """Download a model's glTF + textures; returns the local .gltf path."""
    f = files(aid)["gltf"]
    res = res if res in f else sorted(f, key=lambda r: int(r[:-1]))[0]
    g = f[res]["gltf"]
    base = os.path.join(CACHE, "models", aid, res)
    path = _download(g["url"], os.path.join(base, os.path.basename(g["url"])))
    for rel, inc in g.get("include", {}).items():
        _download(inc["url"], os.path.join(base, rel))
    return path


def model(z, aid, height=None, width=None, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, res="1k", name=None, on_floor=True):
    """Import a real Poly Haven model. Returns an empty (pivot) holding it, so you can
    key()/pop_in()/spin()/move() it like any toolkit object. `height` (or `width`) in metres
    rescales it; with on_floor the model's bottom sits at the pivot (otherwise its centre)."""
    import bpy
    from mathutils import Vector
    path = fetch_model(aid, res)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in new if o.parent is None or o.parent not in new]
    piv = z.empty(name or aid, (0, 0, 0))
    for o in roots:
        o.parent = piv
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    if pts:
        lo = Vector([min(p[i] for p in pts) for i in range(3)])
        hi = Vector([max(p[i] for p in pts) for i in range(3)])
        dims = hi - lo
        s = 1.0
        if height:
            s = height / max(dims.z, 1e-6)
        elif width:
            s = width / max(dims.x, dims.y, 1e-6)
        centre = (lo + hi) / 2
        off = Vector((-centre.x, -centre.y, -lo.z if on_floor else -centre.z))
        for o in roots:
            o.location = (o.location + off) * s
            o.scale = o.scale * s
    for o in new:
        if o.type == "MESH":
            for m in o.data.materials:
                if m:
                    _wb_colour(m)
    if parent is not None:
        piv.parent = parent
    piv.location = loc
    import math
    piv.rotation_euler = tuple(math.radians(a) for a in rot)
    return piv


def _wb_colour(m):
    """Give a textured material a sensible flat colour too (used if Workbench MATERIAL mode)."""
    try:
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image is not None and "diff" in n.image.name.lower() or (n.type == "TEX_IMAGE" and n.image and "color" in n.image.name.lower()):
                px = n.image.pixels
                if len(px) >= 4:
                    import random
                    rnd = random.Random(1)
                    w = len(px) // 4
                    acc = [0, 0, 0]
                    for _ in range(64):
                        i = rnd.randrange(w) * 4
                        for k in range(3):
                            acc[k] += px[i + k]
                    m.diffuse_color = (acc[0] / 64, acc[1] / 64, acc[2] / 64, 1)
                return
    except Exception:
        pass


# ------------------------------------------------------------------ textures

def fetch_texture(aid, res="1k"):
    f = files(aid)
    out = {}
    for key, role in (("Diffuse", "diff"), ("Rough", "rough"), ("nor_gl", "nor"), ("AO", "ao"), ("arm", "arm")):
        if key in f:
            r = res if res in f[key] else sorted(f[key], key=lambda x: int(x[:-1]))[0]
            fmt = "jpg" if "jpg" in f[key][r] else next(iter(f[key][r]))
            u = f[key][r][fmt]["url"]
            out[role] = _download(u, os.path.join(CACHE, "textures", aid, os.path.basename(u)))
    return out


_tex_cache = {}


def material(aid, repeat=1.0, res="1k", tint=None, bump=1.0, name=None):
    """A PBR material (colour + roughness + normal map) from a Poly Haven texture.
    `repeat` tiles it (bigger = smaller pattern). Uses box projection, so it works on any
    toolkit shape (box, ball, blob, tube...) without UVs."""
    import bpy
    k = (aid, repeat, res, tint, bump)
    if k in _tex_cache and _tex_cache[k].name in bpy.data.materials:
        return _tex_cache[k]
    t = fetch_texture(aid, res)
    m = bpy.data.materials.new(name or aid)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    p = N.get("Principled BSDF")
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (repeat, repeat, repeat)
    L.new(tc.outputs["Object"], mp.inputs["Vector"])

    def img(path, colour):
        n = N.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(path, check_existing=True)
        n.image.colorspace_settings.name = "sRGB" if colour else "Non-Color"
        n.projection = "BOX"
        n.projection_blend = 0.25
        L.new(mp.outputs["Vector"], n.inputs["Vector"])
        return n

    if "diff" in t:
        d = img(t["diff"], True)
        if tint:
            from zd3d import rgb
            mix = N.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            L.new(d.outputs["Color"], mix.inputs[6])
            mix.inputs[7].default_value = (*rgb(tint), 1)
            L.new(mix.outputs[2], p.inputs["Base Color"])
        else:
            L.new(d.outputs["Color"], p.inputs["Base Color"])
        _wb_colour(m)
        if tint:
            from zd3d import rgb
            c = m.diffuse_color
            tc_ = rgb(tint)
            m.diffuse_color = (c[0] * tc_[0], c[1] * tc_[1], c[2] * tc_[2], 1)
    if "rough" in t:
        r = img(t["rough"], False)
        L.new(r.outputs["Color"], p.inputs["Roughness"])
    if "nor" in t and bump:
        n = img(t["nor"], False)
        nm = N.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = bump
        L.new(n.outputs["Color"], nm.inputs["Color"])
        L.new(nm.outputs["Normal"], p.inputs["Normal"])
    _tex_cache[k] = m
    return m


def texture_floor(z, aid, size=20, repeat=None, z_=0.0, res="1k"):
    """A floor plane covered in a real texture (wood planks, tiles, grass, sand...)."""
    o = z.floor("#888888", size, z_)
    z.assign(o, material(aid, repeat or 1.0, res))
    return o


# ------------------------------------------------------------------ HDRI skies

def hdri(aid="studio_small_09", strength=1.0, res="1k", rotate=0.0, show=True, blur_colour=None):
    """Light the whole scene with a real HDRI (sky, studio, interior). With show=False the
    background is a flat colour (`blur_colour`) but the lighting still comes from the HDRI."""
    import bpy, math
    f = files(aid)["hdri"]
    r = res if res in f else sorted(f, key=lambda x: int(x[:-1]))[0]
    u = f[r]["hdr"]["url"]
    path = _download(u, os.path.join(CACHE, "hdris", os.path.basename(u)))
    w = bpy.data.worlds.new("hdri")
    bpy.context.scene.world = w
    w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    bg = N.get("Background")
    env = N.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(path, check_existing=True)
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(rotate))
    L.new(tc.outputs["Generated"], mp.inputs["Vector"])
    L.new(mp.outputs["Vector"], env.inputs["Vector"])
    L.new(env.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    if not show:
        from zd3d import rgb
        out = N.get("World Output")
        lp = N.new("ShaderNodeLightPath")
        flat = N.new("ShaderNodeBackground")
        flat.inputs["Color"].default_value = (*rgb(blur_colour or "#d9d4cc"), 1)
        mix = N.new("ShaderNodeMixShader")
        L.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
        L.new(bg.outputs["Background"], mix.inputs[1])
        L.new(flat.outputs["Background"], mix.inputs[2])
        L.new(mix.outputs["Shader"], out.inputs["Surface"])
    w.color = (0.5, 0.5, 0.5)
    return w
