"""Extra shared props for the second What If Lab batch (space, lightning, gum, sneeze, vaccine)."""
import math
from coffee_common import *  # noqa  (studio, inside, night, brain, xray_person, heartbeat, wall_clock, sub_shot...)

SKY = "#0b1026"
PINK = "#f28cb1"
LUNG = "#f08a8a"
YELLOW = "#ffe14a"
VIRUS = "#d9534a"
ANTI = "#4fb3e8"
CELL = "#f2e6c8"


def space(z, stars_n=120):
    z.world("#05070f", 0.4)
    z.lights("rim")
    z._workbench_look("dark")
    z.scatter(lambda i, p: z.ball(0.02 + (i % 4) * 0.008, p, "#e8f0ff", seg=8), stars_n, (0, 7, 2), (6, 1.5, 6), seed=2)


def storm(z):
    z.world("#1a2033", 0.6)
    z.backdrop("#2a3148")
    z.lights("rim")
    z._workbench_look("night")
    z.floor("#2f4a2f", 30)


def station(z, loc=(0, 1.5, 1.6)):
    piv = z.empty("station", loc)
    z.box((2.2, 1.0, 1.0), (0, 0, 0), "#c9ced8", bevel=0.08, parent=piv)
    z.cyl(0.35, 0.12, (0, -0.52, 0), "#3a3f4a", parent=piv, rot=(90, 0, 0))
    for sx in (-1, 1):
        z.box((1.4, 0.05, 0.6), (sx * 1.9, 0, 0), "#2b4a8a", bevel=0.01, parent=piv)
    return piv


def lungs(z, parent=None, loc=(0, 0, 0), s=1.0, name="lung"):
    out = []
    for sx in (-1, 1):
        b = z.blob(0.07 * s, (loc[0] + sx * 0.085 * s, loc[1], loc[2]), LUNG, lumpy=0.15, seed=2 + sx,
                   parent=parent, name=f"{name}{sx}")
        b.scale = (0.8, 0.8, 1.3)
        out.append(b)
    return out


def virus(z, loc, r=0.25, color=VIRUS, name="virus", alpha=None):
    piv = z.empty(name, loc)
    m = z.mat(color, alpha=alpha) if alpha else None
    z.ball(r, (0, 0, 0), color, material=m, parent=piv)
    for k in range(14):
        th = math.acos(1 - 2 * (k + 0.5) / 14)
        ph = math.pi * (1 + 5 ** 0.5) * k
        d = (math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th))
        z.ball(r * 0.18, tuple(x * r * 1.25 for x in d), "#ffd23f" if not alpha else color, material=m, parent=piv)
        z.tube([tuple(x * r * 0.95 for x in d), tuple(x * r * 1.2 for x in d)], r * 0.05, "#ffd23f", parent=piv)
    return piv


def antibody(z, loc, s=1.0, name="ab", color=ANTI):
    """Y-shaped antibody, standing in the XZ plane facing camera."""
    piv = z.empty(name, loc)
    z.tube([(0, 0, -0.25 * s), (0, 0, 0)], 0.04 * s, color, parent=piv)
    z.tube([(0, 0, 0), (-0.16 * s, 0, 0.2 * s)], 0.04 * s, color, parent=piv)
    z.tube([(0, 0, 0), (0.16 * s, 0, 0.2 * s)], 0.04 * s, color, parent=piv)
    for sx in (-1, 1):
        z.ball(0.05 * s, (sx * 0.17 * s, 0, 0.22 * s), "#ffffff", parent=piv)
    return piv


def immune_cell(z, loc, r=0.35, color="#9ad38a", name="cell"):
    c = z.blob(r, loc, color, lumpy=0.25, seed=hash(name) % 50, name=name)
    z.ball(r * 0.35, (loc[0], loc[1] - r * 0.6, loc[2]), "#5a8a4a", name=name + "_n")
    return c


def bolt(z, top=(0.0, 0.4, 4.5), bottom=(0.0, 0.0, 1.9), seed=3, r=0.06, color=YELLOW, name="bolt"):
    import random
    rnd = random.Random(seed)
    n = 7
    pts = []
    for i in range(n + 1):
        t = i / n
        x = top[0] + (bottom[0] - top[0]) * t + (rnd.uniform(-0.35, 0.35) if 0 < i < n else 0)
        y = top[1] + (bottom[1] - top[1]) * t
        zz = top[2] + (bottom[2] - top[2]) * t
        pts.append((x, y, zz))
    return z.tube(pts, r, color, name=name)


def flash(z, obj, frames):
    """Blink an object on/off at the given frames list (on, off, on, off...)."""
    z.hide(obj, 1)
    for i, f in enumerate(frames):
        if i % 2 == 0:
            z.show_at(obj, f)
        else:
            z.hide(obj, f)


def syringe(z, loc, s=1.0, rot=(0, 0, 0), name="syringe"):
    piv = z.empty(name, loc)
    piv.rotation_euler = tuple(math.radians(a) for a in rot)
    z.cyl(0.08 * s, 0.6 * s, (0, 0, 0.3 * s), material=z.mat("#e8f4ff", alpha=0.5), parent=piv)
    z.cyl(0.06 * s, 0.4 * s, (0, 0, 0.22 * s), "#7bc8f0", parent=piv, name=name + "_liq")
    z.cyl(0.012 * s, 0.35 * s, (0, 0, -0.17 * s), "#cccccc", parent=piv)
    z.cyl(0.11 * s, 0.03 * s, (0, 0, 0.62 * s), "#888888", parent=piv)
    return piv


def stomach(z, loc=(0, 0.2, 1.8), s=1.0, alpha=0.55):
    st = z.blob(0.6 * s, loc, "#e6a07a", lumpy=0.2, seed=6, material=z.mat("#e6a07a", alpha=alpha), name="stomach")
    st.scale = (1.0, 0.7, 0.8)
    return st


GUT_PTS = [(0.7, 0.2, 0.3), (0.75, 0.2, 1.3), (0.55, 0.2, 1.9), (0.0, 0.2, 2.05), (-0.55, 0.2, 1.9),
           (-0.75, 0.2, 1.3), (-0.55, 0.2, 0.6), (-0.15, 0.2, 0.25)]


def gut(z, alpha=0.55, r=0.2):
    return z.tube(GUT_PTS, r, material=z.mat("#e89a8a", alpha=alpha), name="gut")


def follow_path(z, obj, pts, f0, step):
    for j, p in enumerate(pts):
        z.key(obj, f0 + j * step, location=p)


def countdown(z, cam, n0, f0, f1, y=0.4, size=0.1, color="#ffffff"):
    n = n0 + 1
    step = max(2, (f1 - f0) // n)
    for k in range(n):
        t = z.screen_text(str(n0 - k), cam, 0, y, size, color, name=f"cd{k}")
        z.hide(t, 1)
        z.show_at(t, f0 + k * step)
        z.hide(t, f0 + (k + 1) * step)
