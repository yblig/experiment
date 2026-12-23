"""Real-look helpers (render with --engine CYCLES): Poly Haven models/textures/HDRIs + glass and water.

    from real_common import *      # also gives everything from body_common / lab_common / coffee_common
    kitchen(z)                     # real interior HDRI + wooden floor
    table(z, (0, 0.3, 0))          # real wooden table, returns its top height
    tank(z, (0, 0, 0.78), (0.5, 0.35, 0.4), level=0.3)  -> water object
    bob(z, obj, f0, f1, z0, amp)   # floating motion
    ph.model(z, "lemon", height=0.08, loc=...)  # any Poly Haven model by id (ph.search to find ids)
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tools"))
from body_common import *  # noqa
import ph  # noqa


def _fresh(z, color, rough, name):
    m = z.mat(color, rough, name=name)
    for k, v in list(z._mat_cache.items()):
        if v is m:
            z._mat_cache.pop(k)
    return m


def water_mat(z, tint="#a9dbff", rough=0.0):
    m = _fresh(z, tint, rough, "water")
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Transmission Weight"].default_value = 1.0
    p.inputs["IOR"].default_value = 1.333
    p.inputs["Roughness"].default_value = rough
    m.diffuse_color = (*z.rgb(tint), 0.35)
    return m


def glass_mat(z, tint="#f4fbff", alpha=0.04):
    """See-through glass that stays bright (alpha-style, no refraction darkening)."""
    m = z.mat(tint, 0.03, alpha=alpha, name="glass")
    for k, v in list(z._mat_cache.items()):
        if v is m:
            z._mat_cache.pop(k)
    p = m.node_tree.nodes.get("Principled BSDF")
    try:
        p.inputs["Coat Weight"].default_value = 1.0
        p.inputs["Coat Roughness"].default_value = 0.02
    except Exception:
        pass
    return m


def kitchen(z, hdri="brown_photostudio_02", floor="wood_floor_deck", strength=1.0, rotate=0,
            wall="painted_plaster_wall", wall_tint="#f3e9dc", wall_y=1.6):
    """Real interior: HDRI light, real floor texture and a real back wall (so glass and water
    have something bright to show through). wall=None leaves the HDRI visible behind."""
    ph.hdri(hdri, strength, rotate=rotate)
    if floor:
        ph.texture_floor(z, floor, 30, repeat=0.5)
    if wall:
        w = z.box((12, 0.1, 6), (0, wall_y, 3), bevel=0, name="back_wall")
        z.assign(w, ph.material(wall, 1.5, tint=wall_tint))


def photo_studio(z, colour="#e9e4dc", hdri="brown_photostudio_02", strength=1.0):
    """Clean product-shot look: real studio HDRI lighting on a plain curved backdrop."""
    ph.hdri(hdri, strength, show=False, blur_colour=colour)
    b = z.backdrop(colour)
    z.detail(b.active_material, "cloth", 0.2)
    return b


def table(z, loc=(0, 0.3, 0), height=0.78, aid="wooden_table_02"):
    ph.model(z, aid, height=height, loc=loc)
    return loc[2] + height


def tank(z, loc=(0, 0, 0.78), size=(0.5, 0.35, 0.4), level=0.3, wall=0.01, tint="#cfeaff"):
    """Glass tank standing on loc (bottom centre), filled with water to `level` metres.
    Returns the water object (animate its scale z to fill/drain)."""
    x, y, zz = loc
    w, d, h = size
    g = glass_mat(z)
    z.box((w, d, wall), (x, y, zz + wall / 2), material=g, bevel=0.004, name="tank_floor")
    for sx in (-1, 1):
        z.box((wall, d, h), (x + sx * (w - wall) / 2, y, zz + h / 2), material=g, bevel=0.003, name="tank_side")
        z.box((w, wall, h), (x, y + sx * (d - wall) / 2, zz + h / 2), material=g, bevel=0.003, name="tank_front")
    wat = z.box((w - 2 * wall - 0.002, d - 2 * wall - 0.002, level), (x, y, zz + wall + level / 2),
                material=water_mat(z, tint), bevel=0.002, name="water")
    no_shadow(wat)
    return wat


def no_shadow(obj):
    """Water/glass objects: let light through to what's inside (no caustics on CPU)."""
    try:
        obj.visible_shadow = False
    except Exception:
        pass
    return obj


def bob(z, obj, f0, f1, z0, amp=0.008, every=24):
    """Gentle float on a water surface at height z0."""
    x, y = obj.location.x, obj.location.y
    f, up = f0, True
    while f <= f1:
        z.key(obj, f, location=(x, y, z0 + (amp if up else -amp)))
        f += every // 2
        up = not up


def drop_into(z, obj, f0, start, surface, end, splash=True, sink_frames=40, float_=False):
    """Drop obj from `start` (x,y,z) into water at `surface` height, then sink to `end` z
    or float (float_=True, ends bobbing at `end` z)."""
    x, y, z_start = start
    z.key(obj, 1, location=start)
    z.key(obj, f0, location=start)
    z.key(obj, f0 + 7, location=(x, y, surface), interp="LINEAR")
    z.key(obj, f0 + 7 + sink_frames, location=(x, y, end))
    if splash:
        splash_at(z, (x, y, surface), f0 + 7, seed=int(abs(x) * 100) % 9)


def splash_at(z, at, f0, n=16, r=0.007, height=0.12, reach=0.1, seed=1):
    """Water droplets jump up from `at` and fall back (a small splash)."""
    import random
    rnd = random.Random(seed)
    m = water_mat(z, "#e6f6ff", 0.0)
    for i in range(n):
        d = no_shadow(z.ball(r * rnd.uniform(0.6, 1.5), at, material=m, seg=12, name=f"splash{i}"))
        a = rnd.uniform(0, 2 * math.pi)
        dist = rnd.uniform(0.3, 1.0) * reach
        top = height * rnd.uniform(0.5, 1.0)
        end = (at[0] + dist * math.cos(a), at[1] + dist * math.sin(a), at[2])
        mid = (at[0] + 0.6 * dist * math.cos(a), at[1] + 0.6 * dist * math.sin(a), at[2] + top)
        fs = f0 + rnd.randint(0, 2)
        z.key(d, 1, location=at, scale=0.001)
        z.key(d, fs, location=at, scale=0.001)
        z.key(d, fs + 1, location=at, scale=1)
        z.key(d, fs + 7, location=mid, scale=1)
        z.key(d, fs + 14, location=end, scale=0.6)
        z.key(d, fs + 15, location=end, scale=0.001)
