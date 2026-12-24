"""Akting + jam + cahaya. Semua fungsi waktu film t (detik)."""
import math, random, bisect
from mathutils import Vector, Matrix, Euler
import scene as S
from scene import W, FIRE, CAM
import bpy
FPS, DUR = 24, 96.0
pi = math.pi
def ss(x): x = max(0, min(1, x)); return x*x*(3-2*x)
def lerp(a, b, k): return a+(b-a)*k
def curve(keys, t):
    if t <= keys[0][0]: return keys[0][1]
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if t <= b: return lerp(x, y, (t-a)/(b-a))
    return keys[-1][1]
def bump(t, a, b, e=.25): return ss((t-a)/e)*ss((b-t)/e)

HOURS = [(0, 0), (6, 0.0), (10, .05), (14, .7), (24, 5.4), (29, 6.6), (37, 8), (43, 9.5), (51, 12), (60, 14.5), (68, 17), (76, 19.5), (83, 22.4), (90, 23.7), (95.2, 24), (97, 24)]
def hour(t): return curve(HOURS, t)

def face(p, q): return math.atan2(q[1]-p[1], q[0]-p[0])-pi/2

class Track:
    def __init__(s): s.c = {}; s.osc = []; s.P = []
    def k(s, t, **ch):
        for n, v in ch.items(): s.c.setdefault(n, []).append((t, v))
    def go(s, *pts):
        """(t,x,y[,z])"""
        for p in pts: s.P.append((p[0], Vector((p[1], p[2], p[3] if len(p) > 3 else (s.P[-1][1].z if s.P else 0)))))
    def o(s, a, b, ch, amp, f, ph=0, off=0): s.osc.append((a, b, ch, amp, f, ph, off))
    def pos(s, t):
        P = s.P
        if t <= P[0][0]: return P[0][1].copy()
        for (a, p), (b, q) in zip(P, P[1:]):
            if t <= b:
                k = (t-a)/(b-a); return p.lerp(q, k*.55+ss(k)*.45)
        return P[-1][1].copy()
    def ch(s, n, t, d=0.0):
        K = s.c.get(n)
        if not K: return d
        if t <= K[0][0]: return K[0][1]
        for (a, x), (b, y) in zip(K, K[1:]):
            if t <= b:
                w = b-a if b-a <= 1.4 else .6
                return lerp(x, y, ss((t-b+w)/w))
        return K[-1][1]
    def bake(s, seed):
        for K in s.c.values(): K.sort(key=lambda z: z[0])
        s.P.sort(key=lambda z: z[0]); N = int(DUR*FPS)+2; s.B = []; dist = 0; yaw = s.ch("yaw", 0); r = random.Random(seed)
        bl = []; t = 1.0
        while t < DUR: bl.append(t); t += r.uniform(1.6, 4)
        for f in range(N):
            t = f/FPS; p = s.pos(t); q = s.pos(t+1/FPS); v = (q-p)*FPS; sp = math.hypot(v.x, v.y); slide = s.ch("slide", t)
            dist += sp/FPS*(1-slide); w = ss((sp-.15)/.4)*(1-slide)*(1-s.ch("strafe", t)); idle = s.ch("yaw", t)
            tgt = idle
            if w > 0:
                h = math.atan2(v.y, v.x)-pi/2; d = (h-idle+pi) % (2*pi)-pi; tgt = idle+d*w
            d = (tgt-yaw+pi) % (2*pi)-pi; yaw += d*(.22 if f else 1); D = {n: s.ch(n, t) for n in s.c}
            D.update(x=p.x, y=p.y, z=p.z, yaw=yaw)
            walk = ss(sp/.5)*(1-slide); ph = dist/.13*pi/2
            D["step"] = D.get("step", 0)+.62*walk*math.sin(ph); D["sway"] = D.get("sway", 0)+.13*walk*math.sin(ph); D["bob"] = D.get("bob", 0)+.022*walk*abs(math.cos(ph)); D["tw"] = .25*walk*math.sin(ph)
            for k_, sx in (("oL", 1), ("oR", -1)): D[k_] = D.get(k_, 0)+walk*(.22+.12*math.sin(ph))
            D["lean"] = D.get("lean", 0)-.06*walk
            for a, b, ch, amp, fr, o_, off in s.osc:
                if a-.01 < t < b: D[ch] = D.get(ch, 0)+bump(t, a, b, min(.25, (b-a)/3))*(off+amp*math.sin(2*pi*fr*(t-a)+o_))
            for b in bl:
                if 0 <= t-b < .2: D["blink"] = max(D.get("blink", 0), math.sin(pi*(t-b)/.2))
            D["sq"] = D.get("sq", 0)+.012*math.sin(t*2.6+seed); D["sc"] = .25*walk*abs(math.sin(ph))+.05*math.sin(t*2)
            D["walk"] = walk; s.B.append(D)
    def at(s, t): return s.B[max(0, min(len(s.B)-1, int(round(t*FPS))))]

D, C = Track(), Track()
def jump(T, t0, t1, a, b, h):
    """lompat dari a ke b"""
    for i in range(7):
        k = i/6; T.go((t0+(t1-t0)*k, lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)+h*4*k*(1-k)))
    T.k(t0-.16, sq=0); T.k(t0-.05, sq=-.16); T.k(t0+.1, sq=.12); T.k(t1-.02, sq=.05); T.k(t1+.08, sq=-.16); T.k(t1+.28, sq=0)
SEAT_D, SEAT_C = (.62, -.78, .325), (1.36, -1.5, .325)
SOFA_D, SOFA_C = (2.44, .28, .47), (2.44, .98, .47)
BED_D, BED_C = (-1.80, 2.13, .71), (-1.80, 1.42, .71)
LAD = (-2.12, -1.84, 1.075); LAD2 = (-1.05, -2.3, 0)
EVENTS = []
def ev(t, name, g=0): EVENTS.append((t, name, g))
def toward(p, q): return face(p, q)

def script():
    d, c = D, C
    # ---- 00.00 pasang kamera
    corner = (CAM.x, CAM.y)
    d.go((0, *LAD), (4.7, *LAD)); d.k(0, yaw=toward(LAD, corner), lean=-.10, hp=.12, fL=2.0, fR=2.0, oL=-.12, oR=-.12, mouth=.1)
    d.k(1.2, hr=.25, hp=.15); d.k(2.0, hr=-.2, fL=2.35, fR=2.35, hp=.32); d.k(3.0, hr=0, hp=.42, lean=-.2, fL=2.5, fR=2.5); d.k(3.3, fL=2.2, fR=2.6, lean=-.2)
    d.o(3.05, 3.5, "fR", .15, 7); d.k(3.7, fR=1.2, fL=.3, hr=.32, mouth=.7, lean=-.14); d.k(4.0, hp=.42); d.k(4.35, fL=0, fR=0, hr=0, mouth=.2, lean=0, oL=.5, oR=.5, hp=.05)
    for t in (3.08, 3.24, 3.42): ev(t, "screw")
    ev(3.6, "click"); ev(3.95, "quack")
    p1 = (-1.45, -1.22, 0); jump(d, 4.75, 5.25, LAD, p1, .22); ev(5.25, "thud")
    d.k(5.6, yaw=toward(p1, corner)); d.go((5.7, *p1), (6.2, -1.62, -1.35, 0)); d.k(5.75, fL=0, fR=0, oL=0, oR=0); d.k(6.15, fL=1.3, fR=1.3)
    d.k(6.2, strafe=0, yaw=toward((-1.6, -1.35), (-2.1, -1.84))); d.k(6.3, strafe=1); d.go((6.4, -1.62, -1.35, 0), (7.4, -.72, -1.72, 0)); d.k(7.4, yaw=toward((-.72, -1.72), LAD2)); d.k(7.5, strafe=0)
    ev(6.4, "drag"); d.k(7.45, fL=1.3, fR=1.3); d.k(7.75, fL=0, fR=0); d.go((7.6, -.72, -1.72, 0), (8.5, -.85, -.35, 0))
    d.k(8.0, yaw=toward((-.85, -.35), corner)); d.k(8.4, oR=0, mouth=.2, hp=.1); d.k(8.7, oR=2.3, mouth=.8, hp=.2); d.o(8.7, 10.3, "oR", .4, 2.6); ev(8.9, "quack2"); d.k(10.2, oR=2.3, mouth=.7); d.k(10.6, oR=0, mouth=0)
    p = (.05, -.62, 0); c.go((0, *p)); c.k(0, yaw=toward(p, corner), hp=.18, mouth=0); c.o(0, 3.4, "hr", .14, .35); c.o(3.9, 5.1, "oL", .5, 4.5, 0, .7); c.o(3.9, 5.1, "oR", .5, 4.5, 0, .7); c.o(3.9, 5.1, "bob", .03, 4.5, 0, .03); ev(4.05, "cluck")
    c.k(8.6, oL=0); c.k(8.9, oL=2.2, mouth=.5); c.o(8.9, 10.2, "oL", .4, 2.3); c.k(10.2, oL=2.2, mouth=.5); c.k(10.5, oL=0, mouth=0)
    # ---- ngantuk, tidur
    d.k(10.7, hp=.1, mouth=0, fL=0, blink=0); d.k(11.2, hp=.42, mouth=1, blink=1, fL=2.2); d.k(11.8, hp=.35, mouth=.9, blink=1, fL=2.2); d.k(12.1, hp=0, mouth=0, blink=.45, fL=0); ev(11.0, "yawn")
    c.k(11.3, hp=.1, blink=0, mouth=0); c.k(11.8, hp=.35, blink=1, mouth=.8); c.k(12.1, hp=0, blink=.4, mouth=0)
    c.go((11.6, .05, -.62, 0), (12.5, -.7, .3, 0), (12.9, -1.25, .62, 0)); jump(c, 13.0, 13.45, (-1.25, .62, 0), (-1.5, 1.42, .5), .25)
    d.go((11.9, -.85, -.35, 0), (12.6, -.62, .5, 0), (13.1, -.62, 1.7, 0)); jump(d, 13.2, 13.65, (-.62, 1.7, 0), (-1.4, 2.13, .5), .3); ev(13.45, "bed"); ev(13.65, "bed")
    for T, b, t in ((c, BED_C, 13.5), (d, BED_D, 13.7)):
        T.go((t, T.P[-1][1].x, b[1], .5), (t+.5, *b)); T.k(t-.35, yaw=-pi/2); T.k(t-.1, lay=0, inbed=0, slide=0); T.k(t, slide=1); T.k(t+.5, lay=pi/2, inbed=1, blink=1, hp=-.15)
    c.k(9, slide=0); d.k(9, slide=0)
    d.o(15.2, 18.7, "mouth", .3, .8, 0, .3); c.o(15.2, 18.9, "sq", .03, .5)
    d.k(16.4, hr=0); d.k(16.9, hr=.5); d.k(18.4, hr=.5); d.k(18.8, hr=0)
    ev(15.3, "snore"); ev(16.6, "snore"); ev(17.8, "snore")
    # petir jam 3
    ev(19.0, "thunder"); d.k(18.95, blink=1, lay=pi/2, mouth=0, inbed=1); d.k(19.1, blink=0, lay=.35, mouth=1, inbed=.55, oL=0, oR=0); d.k(19.2, oL=1.5, oR=1.5); ev(19.25, "quack3")
    d.go((18.95, *BED_D), (19.12, -2.1, 2.13, .55), (19.9, -2.1, 2.13, .55), (20.4, -2.0, 1.82, .62), (20.9, -1.8, 1.78, .71)); d.o(19.2, 20.6, "twist", .07, 9)
    d.k(19.9, lay=.35, inbed=.55, oL=1.5, oR=1.5, mouth=.8, blink=0, hy=0); d.k(20.5, lay=pi/2, inbed=1, oL=.6, oR=.2, mouth=0, blink=.2, hy=.0); d.k(21.4, blink=1); ev(21.6, "snore"); ev(22.8, "snore")
    c.k(19.2, blink=1); c.k(19.5, blink=.5, hy=0); c.k(20.4, blink=.5); c.k(20.9, blink=1)
    # ---- 05.30 kukuruyuk
    c.go((23.9, *BED_C), (24.3, -1.75, 1.42, .52)); c.k(23.9, blink=1, lay=pi/2, inbed=1, yaw=-pi/2); c.k(24.3, blink=0, lay=0, inbed=0); c.k(24.5, hp=0, mouth=0, yaw=toward((-1.75, 1.42), corner), oL=0, oR=0); c.k(24.9, hp=-.25, sq=-.08)
    c.k(25.15, hp=.75, mouth=1, sq=.14, oL=1.7, oR=1.7); c.o(25.15, 26.9, "mouth", .15, 7); c.o(25.15, 26.9, "hr", .06, 6); c.k(26.8, hp=.7, mouth=1, sq=.12, oL=1.5, oR=1.5); c.k(27.2, hp=0, mouth=0, sq=0, oL=0, oR=0); ev(25.1, "crow")
    d.k(25.2, blink=1, lay=pi/2, inbed=1, mouth=0, oL=.6, oR=.2); d.k(25.4, blink=0, lay=1.0, inbed=.2, mouth=1, oL=2, oR=2)
    jump(d, 25.4, 25.95, (-1.8, 1.78, .71), (-.55, 1.45, .12), .55); d.k(25.95, lay=-1.35, slide=1); d.go((25.96, -.55, 1.45, .24), (26.9, -.55, 1.45, .24)); ev(25.95, "flop"); ev(25.35, "quack3")
    d.k(26.0, oL=1.4, oR=1.4, inbed=0, mouth=.3, blink=1); d.k(26.9, lay=-1.35, oL=1.4, oR=1.4, mouth=0, blink=.6, yaw=-pi/2); d.k(27.4, lay=0, oL=0, oR=0, blink=.5, slide=0, yaw=toward((-.55, 1.45), corner)); d.go((27.4, -.55, 1.45, 0)); d.o(27.5, 28.6, "hr", .3, 1.6)
    d.k(28.6, blink=.45); d.k(29.2, blink=0)
    jump(c, 27.5, 27.95, (-1.75, 1.42, .52), (-1.2, .62, 0), .2)
    # ---- 06.30 pancake
    ck = (.42, 1.62, 0); c.go((28.0, -1.2, .62, 0), (28.7, -.62, 1.2, 0), (29.3, *ck)); c.k(29.0, yaw=toward(ck, FIRE)); c.k(29.2, fR=0, hp=0); c.k(29.6, fR=1.25, hp=-.12); c.k(29.5, pan=0); c.k(29.55, pan=1)
    d.go((28.8, -.55, 1.45, 0), (29.7, -.62, 0, 0), (30.3, .1, -.72, 0), (30.45, .3, -.75, 0)); d.k(30.4, yaw=pi, sit=0); jump(d, 30.55, 30.85, (.3, -.75, 0), SEAT_D, .15); d.k(30.7, sit=0); d.k(30.95, sit=1)
    d.k(30.9, fL=.3, fR=.3); d.k(31.2, fL=1.0, fR=1.0); d.o(31.2, 34.4, "fL", .28, 2.8); d.o(31.2, 34.4, "fR", .28, 2.8, pi); d.o(31.2, 34.4, "hr", .12, 1.4)
    for x in (31.5, 32.2, 32.9, 33.6): ev(x, "tap")
    for i, t in enumerate(TOSS):
        c.k(t-.3, fR=1.25, sq=0); c.k(t-.12, fR=1.0, sq=-.1); c.k(t+.05, fR=1.75, sq=.08); c.k(t+.35, fR=1.25, sq=0); ev(t, "toss"); ev(t+.85, "splat")
    ev(29.8, "sizzle"); d.k(35.5, blink=0, hp=0); d.k(35.65, blink=1, sq=-.1); d.k(35.9, blink=0, sq=0, hp=0, fL=1, fR=1); d.o(35.95, 36.9, "hr", .1, 1.2); d.k(36.0, fL=.3, fR=.3); d.k(36.6, fL=.3, fR=.3)
    # ---- makan
    c.k(36.2, fR=1.25, hp=-.12); c.k(36.5, fR=0, hp=0); c.k(36.4, pan=1); c.k(36.42, pan=0); c.go((36.4, *ck), (37.0, 1.55, 1.5, 0), (37.7, 1.72, .2, 0), (38.3, 1.85, -1.1, 0)); jump(c, 38.4, 38.7, (1.85, -1.1, 0), SEAT_C, .12); c.k(37.8, yaw=pi/2); c.k(38.45, sit=0); c.k(38.75, sit=1)
    d.o(38.0, 42.2, "lean", .24, 1.6, 0, -.2); d.o(38.0, 42.2, "mouth", .5, 3.2, 0, .5); c.o(39.2, 42.3, "lean", .13, 1.1, 0, -.12); c.o(39.2, 42.3, "mouth", .3, 2.2, 0, .3)
    for i in range(7): ev(38.1+i*.62, "munch")
    d.o(38.0, 42.2, "fR", .3, 1.6, 0, .6); c.o(39.2, 42.3, "fL", .3, 1.1, 0, .7); ev(42.45, "burp")
    d.k(42.3, hp=0, mouth=0); d.k(42.5, hp=.3, mouth=.7); d.k(42.85, hp=0, mouth=0)
    # ---- 09.30 nyapu
    jump(c, 43.0, 43.3, SEAT_C, (1.9, -1.05, 0), .1); c.k(42.95, sit=1, yaw=pi/2); c.k(43.2, sit=0); c.go((43.35, 1.9, -1.05, 0), (43.9, 1.75, -.35, 0), (44.5, .4, -.42, 0), (45.2, -.9, -.2, 0)); c.k(44.2, broom=0); c.k(44.25, broom=1)
    jump(d, 43.1, 43.45, SEAT_D, (-.1, -.85, 0), .15); d.k(43.1, sit=1, yaw=pi); d.k(43.3, sit=0); d.go((43.5, -.1, -.85, 0), (44.0, -.95, -.95, 0)); d.k(43.8, yaw=toward((-.95, -.95), corner))
    d.k(44.2, lay=0, oL=0, oR=0, slide=0, blink=0); d.k(44.25, slide=1); d.k(44.6, lay=-1.38, oL=1.5, oR=1.5, hp=.9, blink=.3); d.go((44.2, -.95, -.95, 0), (44.6, -.95, -.95, .24)); ev(44.55, "flop")
    # sapu jalan ngedorong bebek
    c.go((46.4, -1.35, -.25, 0), (46.7, -1.6, -.4, 0)); c.k(46.2, yaw=toward((-1.6, -.4), (-.9, -1))); c.k(44.4, fL=0, fR=0); c.k(44.8, fL=1.0, fR=1.0); c.o(44.9, 46.2, "twist", .35, 1.9); 
    for t in (45.0, 45.5, 46.0, 46.8, 47.4, 48.0): ev(t, "sweep")
    c.k(46.6, strafe=0); c.k(46.7, strafe=1); c.go((47.0, -1.65, -.55, 0), (47.5, -1.5, -.75, 0), (48.0, -1.15, -.85, 0), (48.6, -.6, -.7, 0), (49.2, .3, -.45, 0), (50.0, 1.35, -.5, 0), (50.4, 1.7, -.95, 0), (50.7, 1.9, -1.2, 0)); c.k(48.1, strafe=1); c.k(48.2, strafe=0); c.o(46.9, 50.2, "twist", .4, 2.2)
    d.go((47.1, -.95, -.95, .24), (47.5, -.55, -.95, .24), (47.9, -.45, -.95, .24), (48.3, .05, -.45, .24), (49.2, 1.35, -.5, .24), (50.0, 2.05, -1.0, .24), (50.5, 2.45, -1.95, .24)); ev(47.2, "slide"); ev(48.1, "slide"); ev(49.2, "slide")
    d.k(47.0, yaw=toward((-.95, -.95), corner)); d.k(48.3, yaw=-2.0-2*pi*.5); d.k(49.4, yaw=-2.0-2*pi*1.0); d.k(50.5, yaw=-pi/2-2*pi); d.o(47.1, 50.3, "mouth", .3, 3, 0, .4); ev(47.3, "quack"); ev(49.3, "quack2")
    d.k(50.5, lay=-1.38, slide=1, oL=1.5, oR=1.5, hp=.9, blink=.0); d.k(50.9, lay=0, slide=0, oL=0, oR=0, hp=0); d.go((50.9, 2.45, -2.0, 0))
    c.k(50.6, yaw=toward((1.9, -1.2), (2.5, -2)), fL=1, fR=1); c.k(51.0, fL=0, fR=0); c.k(50.9, broom=1); c.k(50.92, broom=0); c.o(50.4, 51.5, "oL", 0, 1, 0, .9); c.o(50.4, 51.5, "oR", 0, 1, 0, .9)
    # ---- 12.00 main ujan
    d.go((51.3, 2.45, -2.0, 0), (52.0, 3.7, -2.0, -.06), (52.5, 4.3, .5, -.06), (53.0, 4.2, 3.9, -.06), (53.6, 1.2, 4.35, -.06)); ev(51.2, "door"); d.k(53.4, yaw=pi-.2)
    t = 53.7; x = 1.2
    for i in range(4):
        x2 = (.95, 1.5, .85, 1.3)[i]; jump(d, t+.08, t+.68, (x, 4.3, -.06), (x2, 4.3, -.06), .55); d.k(t+.3, oL=1.9, oR=1.9, mouth=.9); d.k(t+.7, oL=.3, oR=.3); ev(t+.68, "splash"); SPL.append((t+.68, x2, 4.25)); x = x2; t += .74
    ev(54.4, "quack4")
    c.go((51.6, 1.9, -1.2, 0), (52.3, 1.62, -.35, 0), (53.0, 1.55, 1.5, 0), (53.4, .85, 2.02, 0)); c.k(53.3, yaw=toward((.85, 2.02), (.5, 4.3))); c.o(53.8, 56.4, "hr", .15, .9); c.o(54.2, 56.4, "oR", .35, 2.4, 0, .9); ev(55.0, "cluck")
    d.go((56.75, 1.3, 4.3, -.06), (57.2, 4.2, 3.9, -.06), (57.6, 4.3, .5, -.06), (57.95, 3.7, -2.0, -.06), (58.55, 2.25, -1.95, 0)); d.k(56.8, oL=0, oR=0, mouth=.1); d.k(58.2, yaw=toward((2.25, -1.95), (1, -.9))); ev(57.8, "door")
    c.go((56.5, .85, 2.02, 0), (57.0, 1.55, 1.5, 0), (57.6, 1.65, 0, 0), (58.1, 1.75, -.95, 0)); c.k(57.9, yaw=toward((1.75, -.95), (2.25, -1.95))); c.o(58.1, 59.2, "oL", 0, 1, 0, .9); c.o(58.1, 59.2, "oR", 0, 1, 0, .9)
    d.o(58.75, 59.6, "twist", .55, 7); d.o(58.75, 59.6, "hy", .5, 7, .6); d.o(58.75, 59.6, "oL", .3, 7, 0, .6); d.o(58.75, 59.6, "oR", .3, 7, 0, .6); ev(58.8, "shake"); c.o(58.85, 59.7, "fL", 0, 1, 0, 2.2); c.o(58.85, 59.7, "fR", 0, 1, 0, 2.2); c.o(58.85, 59.7, "blink", 0, 1, 0, 1)
    c.go((59.7, 1.75, -.95, 0), (60.0, 1.95, -1.4, 0)); c.k(59.8, fL=0, fR=0, towel=0); c.k(59.95, fL=2.1, fR=2.1, towel=1); c.o(60.0, 61.4, "fL", .3, 3.5); c.o(60.0, 61.4, "fR", .3, 3.5, pi); d.o(60.0, 61.4, "hr", .22, 3.5); d.o(60.0, 61.4, "blink", 0, 1, 0, 1); c.k(61.4, towel=1, fL=2.1, fR=2.1); c.k(61.5, towel=0); c.k(61.7, fL=0, fR=0); ev(60.0, "rub")
    # ---- 15.00 gitar + baca
    d.go((61.6, 2.25, -1.95, 0), (62.1, 1.72, -.9, 0), (62.6, 1.75, .28, 0)); jump(d, 62.7, 63.0, (1.75, .28, 0), SOFA_D, .2)
    c.go((61.5, 1.95, -1.4, 0), (62.0, 1.72, -.4, 0), (62.6, 1.75, .98, 0)); jump(c, 62.75, 63.05, (1.75, .98, 0), SOFA_C, .2); ev(63.0, "bed")
    for T in (d, c): T.k(62.3, yaw=pi/2); T.k(62.75, sit=0); T.k(63.05, sit=1)
    d.k(63.0, uke=0, fL=0, fR=0, oL=0, oR=0); d.k(63.1, uke=1); d.k(63.4, fL=1.35, fR=.85, oL=-.05, oR=-.12); d.o(63.5, 67.6, "fR", .22, 4.0); d.o(63.5, 67.6, "hr", .16, 1.0); d.o(63.5, 67.6, "bob", .012, 2.0, 0, .012); d.o(64.5, 67.4, "mouth", .4, 2, 0, .4); ev(63.5, "uke")
    c.k(63.1, book=0, fL=0, fR=0); c.k(63.2, book=1); c.k(63.5, fL=1.2, fR=1.2, hp=-.22); c.o(63.6, 67.6, "hr", .08, 1.0); c.o(63.6, 67.6, "bob", .008, 2, 0, .008); ev(65.4, "page")
    d.k(67.7, fL=1.35, fR=.85, uke=1, oL=-.05, oR=-.12); d.k(67.75, uke=0); d.k(68.0, fL=0, fR=0, oL=0, oR=0); c.k(67.7, book=1, fL=1.2, fR=1.2, hp=-.22); c.k(67.75, book=0); c.k(68.0, fL=0, fR=0, hp=0)
    # ---- 17.00 marshmallow
    md, mc = (1.52, 1.12, .07), (.28, 1.66, .07)
    jump(d, 68.0, 68.3, SOFA_D, (1.8, .4, 0), .1); jump(c, 68.0, 68.3, SOFA_C, (1.8, 1.0, 0), .1)
    for T in (d, c): T.k(68.0, sit=1, yaw=pi/2); T.k(68.2, sit=0)
    c.go((68.4, 1.8, 1.0, 0), (68.8, 1.35, 1.8, 0), (69.4, mc[0], mc[1], 0), (69.7, *mc)); d.go((68.5, 1.8, .4, 0), (69.1, md[0], md[1], 0), (69.4, *md))
    c.k(69.2, yaw=toward(mc, FIRE), sit=0); c.k(69.6, sit=1); d.k(69.0, yaw=toward(md, FIRE), sit=0); d.k(69.4, sit=1)
    for T, t in ((d, 69.6), (c, 69.8)): T.k(t, stick=0, fR=0, fL=0); T.k(t+.05, stick=1); T.k(t+.4, fR=1.15, fL=1.0); T.o(t+.5, 75.0, "fR", .06, .7)
    d.o(70.2, 72.2, "hr", .14, .6); c.o(70.2, 75, "hr", .1, .5); ev(72.3, "burn"); d.k(72.3, mouth=0, blink=0, fR=1.15); d.k(72.5, mouth=1, fR=1.7); ev(72.45, "quack3"); d.o(72.5, 73.8, "fR", .3, 5); d.o(72.5, 73.8, "twist", .15, 5); d.k(73.7, mouth=1, fR=1.7); d.k(74.0, mouth=.2, fR=1.35, hp=-.15); ev(73.8, "puff"); d.k(75.0, mouth=0, hp=-.2, fR=1.3); c.k(73.2, hy=0); c.k(73.6, hy=-.7, mouth=0); c.o(73.7, 75.0, "bob", .015, 5, 0, .015); c.o(73.7, 75.0, "mouth", .3, 5, 0, .35); c.k(75, hy=-.7); c.k(75.3, hy=0); ev(73.9, "cluck")
    for T in (d, c): T.k(75.2, stick=1); T.k(75.25, stick=0); T.k(75.5, fR=0, fL=0, hp=0); T.k(75.3, sit=1); T.k(75.6, sit=0)
    # ---- 20.00 joget muter api
    ad, ac = math.atan2(md[1]-FIRE.y, md[0]-FIRE.x), math.atan2(mc[1]-FIRE.y, mc[0]-FIRE.x); R = 1.06; N = 34
    for T, a0, m in ((d, ad, md), (c, ac+.25, mc)):
        T.go((75.4, *m), (75.8, m[0], m[1], 0))
        for i in range(N+1):
            t = 76.0+6.4*i/N; k = i/N; a = a0+2*pi*1.5*k; T.go((t, FIRE.x+R*math.cos(a), FIRE.y+R*math.sin(a), 0))
        T.o(76.1, 82.4, "bob", .05, 2.5, 0, .05); T.o(76.1, 82.4, "oL", .7, 2.5, 0, 1.0); T.o(76.1, 82.4, "oR", .7, 2.5, pi, 1.0); T.o(76.1, 82.4, "hr", .22, 1.25); T.o(76.1, 82.4, "twist", .4, 1.25); T.o(76.3, 82.2, "mouth", .3, 2.5, 0, .4); T.k(76, sq=0)
    ev(76.0, "dance"); ev(78.0, "quack2"); ev(80.1, "cluck")
    # ---- 22.30 sofa selimutan
    ed, ec = d.P[-1][1], c.P[-1][1]
    d.go((82.8, ed.x, ed.y, 0), (83.4, -.45, -.1, 0), (84.0, .6, -.5, 0), (84.7, 1.72, .28, 0)); c.go((82.6, ec.x, ec.y, 0), (83.4, 1.2, -.4, 0), (84.3, 1.75, .9, 0))
    jump(d, 84.8, 85.1, (1.72, .28, 0), (2.44, .34, .47), .2); jump(c, 84.5, 84.8, (1.75, .9, 0), (2.44, .86, .47), .2); ev(84.8, "bed"); ev(85.1, "bed")
    for T, t in ((d, 84.8), (c, 84.5)): T.k(t-.4, yaw=pi/2); T.k(t, sit=0); T.k(t+.3, sit=1); T.k(t+.7, throw=0); T.k(t+1.2, throw=1)
    c.k(86.3, blink=0, hr=0, roll=0); c.k(87.4, blink=.6); c.k(88.2, blink=1, hr=-.42, roll=-.10); d.k(87.8, hy=0, hr=0); d.k(88.4, hy=.45, hr=-.1); d.k(89.2, hy=.45); d.k(89.6, hy=0, hr=0); ev(88.6, "snore"); ev(85.5, "blanket")
    d.k(89.7, hy=0, blink=0); d.k(90.0, hy=-.55); d.k(90.3, hy=0, throw=1, sit=1); d.k(90.7, throw=0); jump(d, 90.5, 90.85, (2.44, .34, .47), (1.75, .2, 0), .1); d.k(90.6, sit=1); d.k(90.8, sit=0)
    # ---- matiin kamera
    d.go((90.9, 1.75, .2, 0), (91.5, 1.2, -.5, 0), (92.2, -.2, -.65, 0), (92.7, -.95, -1.3, 0), (92.85, -.95, -1.3, 0)); d.k(92.7, yaw=toward((-.95, -1.3), LAD2), fL=0, fR=0, strafe=0); d.k(92.85, strafe=1, fL=1.3, fR=1.3)
    d.go((93.45, -1.6, -1.2, 0)); d.k(93.4, yaw=toward((-1.6, -1.2), LAD)); d.k(93.5, strafe=0); d.k(93.45, fL=1.3, fR=1.3); d.k(93.6, fL=0, fR=0); ev(92.85, "drag")
    jump(d, 93.65, 94.05, (-1.6, -1.2, 0), LAD, .25); ev(94.05, "thud"); d.k(93.9, yaw=toward(LAD, corner)-0); d.k(94.05, hp=.1, lean=0, mouth=0, hr=0); d.k(94.4, hp=.42, lean=-.18, mouth=.8, hr=.2, oL=0); d.o(94.2, 95.0, "oL", .4, 3, 0, 2.2); ev(94.35, "quack")
    d.k(94.95, fR=0, oR=0, mouth=.6, blink=0); d.k(95.35, fR=2.45, oR=-.12, mouth=.5, blink=0, lean=-.2); ev(95.4, "click")
TOSS = [31.6, 33.1, 34.65]; SPL = []
script(); D.bake(1); C.bake(2)

# ---------------------------------------------------------------- kamera operator (pan tilt)
LK = [  # t, target, fov
 (0, (-1.2, -.9, 1.35), 100), (2.6, (-1.2, -.9, 1.35), 92), (4.4, (-1.2, -.9, 1.3), 88), (5.2, (-.9, -.6, .75), 86), (8.3, (.0, -.1, .75), 78), (10.2, (-.2, -.5, .72), 60), (11.6, (-.2, -.4, .7), 58), (13.2, (-1.1, 1.4, .6), 66), (15.5, (-1.45, 1.75, .72), 52), (18.6, (-1.55, 1.75, .78), 44), (21.5, (-1.5, 1.75, .75), 46), (23.6, (-1.3, 1.6, .75), 60),
 (25, (-1.6, 1.5, .95), 52), (26.2, (-1.1, 1.4, .7), 60), (28, (-.6, 1.0, .7), 66), (30, (.35, .5, .75), 66), (34.4, (.5, .25, .8), 62), (35.7, (.62, -.5, .7), 50), (38.2, (.9, -1.0, .55), 52), (42.6, (.95, -1.2, .55), 46), (44.4, (-.3, -.7, .4), 66), (46.8, (-.8, -.7, .35), 72), (48.6, (.3, -.5, .4), 70), (50.6, (2.1, -1.5, .55), 58), (51.8, (2.5, -1.5, .7), 58),
 (53.4, (.6, 2.5, 1.0), 52), (56.6, (.55, 2.7, 1.0), 44), (58.2, (1.9, -1.2, .6), 58), (61.2, (2.0, -1.5, .6), 48), (63.2, (2.3, .55, .75), 50), (67.4, (2.45, .62, .85), 36), (69.4, (.9, .9, .65), 50), (72.2, (.95, 1.1, .6), 40), (75.0, (.95, 1.1, .6), 42), (76.6, (.5, .5, .65), 62), (82, (.55, .5, .7), 66), (85, (2.2, .5, .75), 52), (89.4, (2.45, .6, .8), 34), (91.2, (1.0, .1, .7), 60), (92.8, (-.9, -1.1, .5), 80), (94.0, (-1.2, -.9, 1.35), 88), (95.2, (-1.2, -.9, 1.0), 90), (97, (-1.2, -.9, 1.0), 90)]
def hermite(keys, t, get):
    ts = [k[0] for k in keys]; i = max(0, min(len(keys)-2, bisect.bisect_right(ts, t)-1)); a, b = keys[i], keys[i+1]; k = (t-a[0])/(b[0]-a[0]); return lerp(get(a), get(b), ss(k)*.8+max(0, min(1, k))*.2)
def dir_ang(p):
    v = Vector(p)-CAM; return math.atan2(v.y, v.x), math.atan2(v.z, math.hypot(v.x, v.y))
def cam_at(t):
    """posisi, yaw, pitch, roll, fov"""
    yaw = hermite(LK, t, lambda k: dir_ang(k[1])[0]); pit = hermite(LK, t, lambda k: dir_ang(k[1])[1]); fov = hermite(LK, t, lambda k: k[2]); roll = 0; pos = CAM.copy()
    if t < 3.75:   # lagi dipegang bebek
        k = ss((t-1.1)/2.0); a = Vector((-2.52, -2.23, 1.70)); pos = a.lerp(CAM, k)
        dvec = Vector((LAD[0], LAD[1], LAD[2]+.76))-pos; y0 = math.atan2(dvec.y, dvec.x); p0 = math.atan2(dvec.z, math.hypot(dvec.x, dvec.y)); y0 += .0
        yaw = lerp(y0, yaw, k); pit = lerp(p0+.05, pit, ss((t-1.6)/2.2)); w = 1-ss((t-2.9)/.8)
        roll = w*(.22*math.sin(t*2.3+.4)+.05*math.sin(t*9)); yaw += w*(.07*math.sin(t*3.1)+.02*math.sin(t*11)); pit += w*(.06*math.sin(t*2.7+1)+.02*math.sin(t*13)); pos += Vector((.02*math.sin(t*4), .02*math.sin(t*3.3), .025*math.sin(t*5)))*w
    for a in (3.08, 3.24, 3.42, 3.6, 94.05, 95.4):
        if t > a: e = math.exp(-(t-a)*14); roll += .03*e*math.sin((t-a)*60); pit += .018*e*math.sin((t-a)*70)
    return pos, yaw, pit, roll, fov

# ---------------------------------------------------------------- cahaya
SKY = [(0, .035), (4.6, .035), (5.6, .09), (7, .42), (9, .8), (12, 1.0), (15, .8), (17, .42), (18.3, .12), (19.2, .045), (24, .035)]
TR = [(0, .34), (4.8, .36), (6, 1.0), (7.5, .92), (10, .86), (16, .92), (17.5, 1.25), (18.4, 1.1), (19.4, .4), (24, .34)]
TB = [(0, 1.0), (4.8, 1.0), (6, 1.0), (8, 1.0), (16, 1.0), (17.5, .62), (18.4, .8), (19.4, 1.0), (24, 1.0)]
TG = [(0, .52), (4.8, .54), (6, .80), (8, .95), (16, .95), (17.5, .72), (18.4, .66), (19.4, .5), (24, .52)]
def flash(t):
    v = 0
    for a, g in ((18.97, 1), (19.09, .5), (19.28, .8), (86.6, .35), (86.75, .5)):
        if t >= a: v += g*math.exp(-(t-a)*11)
    return v
def flick(t): return 1+.10*math.sin(t*13.1)+.07*math.sin(t*21.7+1)+.06*math.sin(t*7.3+2)+.05*math.sin(t*34)
def fire_amt(t): return curve([(0, 1), (12, .95), (16, .55), (23, .42), (28, .5), (30, .95), (37, .85), (50, .7), (66, .8), (70, 1.05), (90, 1.0), (97, .85)], t)
def lamp_amt(t): return curve([(0, 1), (12.2, 1), (12.5, .0), (61, 0), (66.5, 0), (67.5, .8), (82, 1), (85.6, 1), (86.2, .12), (90.3, .12), (90.7, .7), (97, .7)], t)
def fairy_amt(t): return curve([(0, 1), (12.6, 1), (13.4, .3), (26, .3), (29, .0), (62, 0), (67, 1), (97, 1)], t)

PR = {}
def attach(o, bird, B, loc, rot=(0, 0, 0), i=1, both=False):
    """pasang benda ke tangan; loc dalam koordinat arah hadap"""
    a = bird.tip(i).matrix_world.translation.copy()
    if both: a = (a+bird.tip(0).matrix_world.translation)/2
    R = Matrix.Rotation(B["yaw"], 4, "Z"); o.matrix_world = Matrix.Translation(a) @ R @ Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
AWAY = (0, 0, -6)

def apply(t, duck, hen, P):
    d, c = D.at(t), C.at(t); duck.pose(d); hen.pose(c); h = hour(t); bpy.context.view_layer.update()
    # langit
    s = curve(SKY, h % 24.0001); tint = (curve(TR, h), curve(TG, h), curve(TB, h)); fl = flash(t)
    W["sky"].default_value = s*3.2+fl*2.5; W["sky_tint"].default_value = (*[lerp(x, y, min(1, fl*2)) for x, y in zip(tint, (.8, .88, 1))], 1)
    for n, g in (("Lwinb", 230), ("Lwinr", 130), ("Lwinl", 110)): W[n].energy = g*(s*1.0-.02+fl*.55); W[n].color = [lerp(x, y, min(1, fl*2)) for x, y in zip(tint, (.75, .85, 1))]
    W["rain_em"].inputs[0].default_value = (*[x*.9+.08 for x in tint], 1); W["rain_em"].inputs[1].default_value = .05+s*2.0+fl*3+.12
    W["Lout"].energy = 160+2600*fl
    # api + lampu
    fa = fire_amt(t); fk = flick(t); W["Lfire"].energy = (48-16*s)*fa*fk; W["Lfire2"].energy = 24*fa*flick(t+3); W["ember"].default_value = 3+3*fk
    W["Lfire_o"].location = (FIRE.x+.03*math.sin(t*9), FIRE.y+.03*math.sin(t*11), .42+.04*math.sin(t*8))
    for v, sd in W["flame_t"]: v.outputs[0].default_value = t*1.75+sd*4.1
    for a in W["flame_amp"]: a.outputs[0].default_value = min(1, .25+fa)
    for i, o in enumerate(W["flames"]): o.scale = (1, 1, lerp(.45, 1.02, fa)*(1+.06*math.sin(t*6+i*2)))
    la = lamp_amt(t); W["Lfill"].energy = 9*la+8+14*s+4*fa; W["Llamp"].energy = 34*la; W["Loil"].energy = 5*max(.25, la); g = nodes_lamp(); 
    for e, e0 in g: e.default_value = e0*la+.0
    fy = fairy_amt(t); W["fairy"].default_value = 14*fy+.15; W["Lfairy"].energy = 13*fy+2.0+6*s
    W["drift"].outputs[0].default_value = t
    # hujan
    me = W["rain_o"].data; co = []
    for x, y, z0, L, sv, sp in W["rain"]:
        z = (z0-t*sp) % 5.0-.1
        co += [x-sv.x, y-sv.y, z, x+sv.x, y+sv.y, z, x+sv.x, y+sv.y, z+L, x-sv.x, y-sv.y, z+L]
    me.vertices.foreach_set("co", co); me.update()
    for i, o in enumerate(W["sparks"]):
        r = random.Random(i*97); T_ = r.uniform(1.0, 1.9); ph = (t/T_+r.random()); n = int(ph); u = ph-n; r2 = random.Random(i*131+n); a = r2.uniform(0, 6.28)
        o.location = (FIRE.x+.16*math.cos(a)+.12*math.sin(u*7+a), FIRE.y+.16*math.sin(a)+.12*math.cos(u*6+a), .3+1.3*u) if r2.random() < .55*fa else AWAY; o.scale = (.005*(1-u)+.001,)*3
    # pintu, jam
    a = ss((t-51.25)/.3)*(1-ss((t-52.05)/.4))+ss((t-57.75)/.2)*(1-ss((t-58.5)/.35)); W["door"].rotation_euler = (0, 0, a*1.75*DOORSIGN)
    hands(h)
    # tangga
    L = W["ladder"]; r0 = math.radians(42)
    if t < 6.35: L.location = (LAD[0], LAD[1], 0); L.rotation_euler[2] = r0
    elif t < 92.86:
        k = min(1, max(0, (t-6.4)/1.0)); k = k*.55+ss(k)*.45; L.location = (lerp(LAD[0], LAD2[0], k), lerp(LAD[1], LAD2[1], k), .02*abs(math.sin(k*18))); L.rotation_euler[2] = lerp(r0, r0-.75, k)
    else: k = min(1, (t-92.85)/.6); k = k*.55+ss(k)*.45; L.location = (lerp(LAD2[0], LAD[0], k), lerp(LAD2[1], LAD[1], k), .02*abs(math.sin(k*18))); L.rotation_euler[2] = lerp(r0-.75, r0, k)
    # selimut kasur
    co = []; bods = [(b["x"], b["y"], b["z"], b.get("inbed", 0)) for b in (d, c)]; mess = ss((t-25.3)/.6)*(1-ss((t-44)/3))
    for v in W["quilt_rest"]:
        z = v.z+.006*math.sin(v.x*19+v.y*7)
        for bx, by, bz, w in bods:
            if w > 0:
                br = .012*math.sin(t*3+by*4); u = (v.x+2.36)/.95; env = ss((v.x+2.42)/.15)*(1-ss((v.x+1.62)/.5)) ; q = .29**2-(v.y-by)**2*.85
                zz = v.z+w*env*(.27+math.sqrt(max(0, q))+br) if q > 0 else v.z
                z = max(z, zz) if q > 0 else z
        z += mess*(.05*math.sin(v.x*9+1)*math.sin(v.y*8)+.05)
        co += [v.x+mess*.1*math.sin(v.y*5), v.y, z]
    # haluskan dikit
    n = 57; Z = co[2::3]; 
    for _ in range(3): Z = [(Z[i]*2+Z[i-n if i >= n else i]+Z[i+n if i+n < len(Z) else i]+Z[i-1 if i % n else i]+Z[i+1 if (i+1) % n else i])/6 for i in range(len(Z))]
    co[2::3] = Z; W["quilt"].data.vertices.foreach_set("co", co); W["quilt"].data.update()
    # selimut sofa
    th = P["throw"]
    wd, wc = d.get("throw", 0), c.get("throw", 0); on = max(wd, wc)
    th.hide_render = on < .02
    if on >= .02:
        if "throw_rest" not in PR: PR["throw_rest"] = [v.co.copy() for v in th.data.vertices]
        n = 49; co = []
        for i, v in enumerate(PR["throw_rest"]):
            u, w_ = (i//n)/48, (i % n)/48; x = lerp(2.0, 2.62, u); y = .6+(w_-.5)*1.3; z = .50+.012*math.sin(y*23+u*6)
            for by, w in ((.34, wd), (.86, wc)):
                q = 1-((y-by)/.33)**2
                if q > 0: z = max(z, .50+w*(.10+.30*math.sqrt(q)*ss((x-1.98)/.42)))
            if u < .16: z -= (.16-u)*1.7
            co += [x+.0, y, z*lerp(.6, 1, on)+(1-on)*.2]
        Z = co[2::3]
        for _ in range(3): Z = [(Z[i]*2+Z[i-n if i >= n else i]+Z[i+n if i+n < len(Z) else i]+Z[i-1 if i % n else i]+Z[i+1 if (i+1) % n else i])/6 for i in range(len(Z))]
        co[2::3] = Z; th.data.vertices.foreach_set("co", co); th.data.update()
    # alat
    for k in ("pan", "cake", "broom", "towel", "book", "uke", "stick0", "stick1", "mug0", "mug1"): P[k].matrix_world = Matrix.Translation(AWAY)
    for i in range(2): P[f"mug{i}"].location = ((.95, -1.2, .48), (.75, -1.72, .48))[i] if 36.9 < t < 90 else AWAY
    if c.get("pan", 0) > .5:
        attach(P["pan"], hen, c, (0, .36, .0), (.0, 0, 0)); bpy.context.view_layer.update()
    for i, T0 in enumerate(TOSS):
        A = T0+.04; B = T0+.86; start = 29.9 if i == 0 else TOSS[i-1]+.5
        if start < t <= A: m = P["pan"].matrix_world; P["cake"].matrix_world = Matrix.Translation(m @ Vector((0, 0, .05))); P["cake"].scale = (min(1, (t-start)/.4+.2),)*3
        elif A < t < B or (i == 2 and B <= t < 37.6):
            p0 = Vector((.42, .98, .66)); hd = duck.head.matrix_world @ Vector((0, -.01, .40)); p1 = [Vector((.88, -1.38, .56)), Vector((.48, -1.32, .56)), hd][i]
            k = min(1, (t-A)/(B-A)); q = p0.lerp(p1, k); q.z += 4*(.95 if i < 2 else .8)*k*(1-k)*.8
            q.x -= .75*math.sin(pi*k)      # muter lewat samping cerobong
            if k < 1: P["cake"].matrix_world = Matrix.Translation(q) @ Euler((k*pi*4, 0, 0)).to_matrix().to_4x4()
            else: P["cake"].matrix_world = duck.head.matrix_world @ Matrix.Translation((0, -.01, .405+.012*math.exp(-(t-B)*6)*math.sin((t-B)*30))) @ Euler((.12, .1, 0)).to_matrix().to_4x4()
    for i in range(2):
        vis = 30.6 < t < 43.6; st = P[f"stack{i}"]; land = TOSS[1 if i == 0 else 0]+.86; e = ss((t-land)/.12); eat = 1-ss((t-(38.0 if i == 0 else 39.2))/(3.6 if i == 0 else 3.1)); k = e*eat
        P[f"plate{i}"].location.z = .48 if vis else -6; st.scale = (max(.02, k**.4),)*2+(max(.02, k),); st.hide_render = k < .03
    if c.get("broom", 0) > .5: attach(P["broom"], hen, c, (0, .1, .0), (.45+.0*1, .25*math.sin((t-44.9)*2*pi*2.0), 0), both=True); m = P["broom"].matrix_world; low = (m @ Vector((0, 0, -.33))).z; P["broom"].matrix_world = Matrix.Translation((0, 0, .02-low)) @ m
    if c.get("towel", 0) > .02:
        m = duck.head.matrix_world; k = c["towel"]; P["towel"].matrix_world = m @ Matrix.Translation((.05*math.sin(t*22), .01, .40+.25*(1-k))) @ Matrix.Diagonal((1.25, 1.35, 2.3, 1)) @ Euler((0, 0, .3*math.sin(t*22))).to_matrix().to_4x4()
    if d.get("uke", 0) > .5: P["uke"].matrix_world = duck.hip.matrix_world @ Matrix.Translation((.05, .30, .02)) @ Euler((0, math.radians(-62), 0)).to_matrix().to_4x4() @ Matrix.Rotation(pi*UKEFLIP, 4, "Z")
    if c.get("book", 0) > .5:
        attach(P["book"], hen, c, (0, .06, .07), (.75, 0, 0), both=True); u = (t-65.3)/.5; P["page"].rotation_euler = (0, -.25-lerp(0, pi-.5, ss(u)), 0) if t < 66 else (0, -.25, 0)
    for i, (T, b, bird) in enumerate(((d, d, duck), (c, c, hen))):
        if b.get("stick", 0) > .5: attach(P[f"stick{i}"], bird, b, (0, 0, .0), (-.05 if i else -.05+.0, 0, 0))
    k0 = ss((t-70.5)/1.8); k1 = ss((t-72.2)/.5); W0 = [lerp(x, y, k0) for x, y in zip((.95, .9, .84), (.75, .42, .16))]; P["mm1"].default_value = (*W0, 1); P["mm0"].default_value = (*[lerp(x, y, k1) for x, y in zip(W0, (.02, .015, .012))], 1)
    # not musik
    for i in range(5):
        q = P[f"n{i}"]; T0 = 63.7+i*.36; per = 1.8; src = Vector((2.25, .3, 1.05)); on = 63.7 < t < 68.2
        if 76.2 < t < 83: src = Vector((FIRE.x+(i-2)*.35, FIRE.y+.3, 1.2)); on = True
        u = ((t-T0) % per)/per; q.location = (src.x-.25*u, src.y+.22*math.sin(u*5+i*2)+(i-2)*.09, src.z+.75*u) if on and t > T0 else AWAY; q.rotation_euler = (0, .25*math.sin(t*4+i), -math.radians(48)); sc = .95*math.sin(pi*min(1, u*1.02))+.01; q.scale = (sc,)*3
    for i in range(6):
        q = P[f"z{i}"]; k = i % 3; per = 2.4; bird = (duck, hen)[i//3]; sl = (14.6 < t < 18.8 or 21.6 < t < 24.9) if i < 3 else (14.6 < t < 19.2 or 21.2 < t < 23.7 or 88.4 < t < 95)
        u = ((t+k*.8+i*.13) % per)/per; hp = bird.head.matrix_world @ Vector((0, .05, .17)); q.location = (hp.x+.12*u-.05, hp.y-.05+.08*math.sin(u*6), hp.z+.30+.55*u) if sl else AWAY
        dv = CAM-Vector(q.location); q.rotation_euler = dv.to_track_quat("Z", "Y").to_euler(); sc = (.45+.75*u)*math.sin(pi*min(1, u*1.05))**.5 if u < .95 else .01; q.scale = (max(.01, sc),)*3
    # cipratan
    for i in range(26):
        o = P[f"d{i}"]; r = random.Random(i*53); o.location = AWAY
        for ts, x, y in SPL:
            u = t-ts
            if 0 <= u < .55: a = r.uniform(0, 6.28); v = r.uniform(.5, 1.3); o.location = (x+math.cos(a)*v*u, y+math.sin(a)*v*u*.7, .0+r.uniform(2.2, 3.9)*u-4.9*u*u)
        if 58.75 < t < 60.0:
            T0 = 58.8+.75*r.random(); u = t-T0
            if 0 <= u < .45: a = r.uniform(0, 6.28); v = r.uniform(1.0, 2.2); o.location = (d["x"]+math.cos(a)*(.25+v*u), d["y"]+math.sin(a)*(.25+v*u), .6+r.uniform(.3, 1.4)*u-4.9*u*u)
        o.scale = (.011+.007*r.random(),)*3
    for i in range(9):
        o = P[f"wet{i}"]; ts = 58.0+i*.07; k = ss((t-ts)/.1)*(1-ss((t-64)/5)); o.location = (3.0-.11*i, -1.98+(.09 if i % 2 else -.09), .001) if k > .01 else AWAY; o.scale = (.075*k, .06*k, .003)
_L = []
def nodes_lamp():
    if not _L:
        m = W["bulbm"]; _L.append((m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"], 20))
        for ob in bpy.data.objects:
            if ob.name.startswith("modern_ceiling") and ob.type == "MESH":
                for mm in ob.data.materials:
                    for n in mm.node_tree.nodes:
                        if n.type == "BSDF_PRINCIPLED": n.inputs["Emission Color"].default_value = (1, .74, .45, 1); _L.append((n.inputs["Emission Strength"], .9))
    return _L
DOORSIGN, UKEFLIP = -1, 0
def hands(h):
    for o, k in HANDS: o.rotation_euler[1] = 2*pi*(h/12 if k == "h" else h)-math.radians(313 if k == "h" else 223)
HANDS, HAX, HOFF, HS = [], 1, 0, 1
def init():
    for o in bpy.data.objects:
        n = o.name.lower()
        if "grandfather" in n and ("hour" in n or "minute" in n): o.rotation_mode = "XYZ"; HANDS.append((o, "h" if "hour" in n else "m"))
