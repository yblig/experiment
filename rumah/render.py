import sys, os, math, time, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene as S, act as X, bpy
a = argparse.ArgumentParser(); a.add_argument("--frames"); a.add_argument("--w", type=int, default=1600); a.add_argument("--h", type=int, default=900); a.add_argument("--spp", type=int, default=12)
a.add_argument("--out", default="fr"); a.add_argument("--pano", action="store_true"); a.add_argument("--budget", type=float, default=1e9); a.add_argument("--fov", type=float); a.add_argument("--look"); a = a.parse_args()
fr = []
for p in a.frames.split(","):
    if ":" in p: q = [int(x) for x in p.split(":")]; fr += range(*q)
    else: fr.append(int(p))
os.makedirs(a.out, exist_ok=True); d, c, P = S.build(1.0); X.init(); cam = S.camera(); S.settings(a.w, a.h, a.spp); T0 = time.time(); s = bpy.context.scene
if a.pano: cam.data.type = "PANO"; cam.data.panorama_type = "EQUIRECTANGULAR"
for f in fr:
    fn = os.path.abspath(f"{a.out}/{f:05d}.jpg")
    if os.path.exists(fn): continue
    t = f/X.FPS; t1 = time.time(); X.apply(t, d, c, P); pos, yaw, pit, roll, fov = X.cam_at(t); cam.location = pos
    if a.look: yaw, pit = X.dir_ang([float(v) for v in a.look.split(',')]); fov = a.fov
    if a.pano: cam.rotation_euler = (math.pi/2+(roll*.5 if t < 3.7 else 0), 0, math.radians(-46)+(yaw-X.cam_at(4.5)[1] if t < 3.7 else 0))
    else: cam.rotation_mode = "QUATERNION"; cam.rotation_quaternion = (S.Matrix.Rotation(yaw-math.pi/2, 4, "Z") @ S.Matrix.Rotation(math.pi/2+pit, 4, "X") @ S.Matrix.Rotation(roll, 4, "Z")).to_quaternion(); cam.data.angle = math.radians(fov)
    if a.pano:
        full = f % 24 == 0 or t < 4.2; s.render.use_border = not full; s.render.use_crop_to_border = False
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = .19, .81, .13, .73
    s.render.filepath = fn+".tmp.jpg"; bpy.ops.render.render(write_still=True); os.replace(fn+".tmp.jpg", fn); print("FRAME", f, round(time.time()-t1, 1), flush=True)
