#!/usr/bin/env python3
"""
Render the shots of a story file to one .mp4 per shot (Blender via `import bpy`).

  python3 render_shots.py STORY.py --work WORK [--engine WORKBENCH|CYCLES] [--jobs 2]
                          [--only s01,s04] [--stills 0.5] [--scale 1.0]

  --stills T   render ONE frame per shot at fraction T of the shot (0..1) to
               WORK/stills/<id>.png and a contact sheet WORK/stills/sheet.png - use
               this to check framing before the full render.
  --scale S    render size relative to 1080x1920 (default 0.667 = 720x1280, upscaled on
               encode; 1.0 is ~2.5x slower, 0.5 for quick drafts).

Shot length comes from WORK/timings.json (written by voice.py); a shot without
narration uses its "dur" (seconds).
"""
import argparse, importlib.util, json, os, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1080, 1920, 30


def load_story(path):
    spec = importlib.util.spec_from_file_location("story", path)
    m = importlib.util.module_from_spec(spec)
    sys.path.insert(0, os.path.dirname(os.path.abspath(path)))
    spec.loader.exec_module(m)
    return m


def shot_frames(shot, timings):
    t = (timings or {}).get("shots", {}).get(shot["id"])
    secs = t["dur"] if t else shot.get("dur", 3.0)
    return max(2, int(round(secs * FPS)))


def flow_camera(cam, F, first=False):
    """Zack D style 'one take' feel: a slow constant push-in through the shot, a quick
    push INTO the subject in the last frames, and (after the first shot) a pull-out from
    close in the first frames. assemble.py dissolves across each cut, so the push-in of
    one shot melts into the pull-out of the next. Leaves shots alone whose lens is animated."""
    def lens_curves():
        ad = cam.data.animation_data
        if not (ad and ad.action):
            return []
        try:
            from bpy_extras.anim_utils import action_get_channelbag_for_slot
            bag = action_get_channelbag_for_slot(ad.action, ad.action_slot)
            fcs = bag.fcurves if bag else []
        except Exception:
            fcs = getattr(ad.action, "fcurves", [])
        return [fc for fc in fcs if fc.data_path == "lens"]
    if lens_curves():
        return
    L = cam.data.lens
    keys = []
    a = min(10, max(2, F // 5))
    if first:
        keys.append((1, L))
    else:
        keys += [(1, L * 1.28), (a, L * 1.0)]
    keys += [(max(a + 1, F - 9), L * 1.12), (F, L * 1.38)]
    for f, v in keys:
        cam.data.lens = v
        cam.data.keyframe_insert("lens", frame=f)
    for fc in lens_curves():
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.easing = "EASE_IN_OUT"
    cam.data.lens = L


def render_one(story_path, sid, work, engine, stills, scale, samples):
    """Runs inside a child process: build + render one shot."""
    sys.path.insert(0, HERE)
    import bpy  # noqa
    import zd3d as z
    story = load_story(story_path)
    timings = json.load(open(os.path.join(work, "timings.json"))) if os.path.exists(os.path.join(work, "timings.json")) else None
    shot = next(s for s in story.SHOTS if s["id"] == sid)
    F = shot_frames(shot, timings)
    w, h = int(W * scale) // 2 * 2, int(H * scale) // 2 * 2
    sc = z.setup(w, h, FPS, engine, samples)
    shot["build"](z, F)
    sc.frame_start, sc.frame_end = 1, F
    if sc.camera is None:
        raise SystemExit(f"{sid}: build() made no camera - call z.camera(...)")
    # ZACK LOOK (v3): no pop-up 3D titles, and a camera that never stops moving.
    is_sub = sid == "s99" or shot.get("sub")
    if not is_sub and not getattr(story, "SCREEN_TEXT", False):
        for o in bpy.data.objects:
            if o.name.startswith("stext"):
                o.hide_render = True
                o.hide_viewport = True
    if not is_sub and getattr(story, "FLOW", True) and shot.get("flow", True):
        order = [s["id"] for s in story.SHOTS]
        flow_camera(sc.camera, F, first=order.index(sid) == 0)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.compression = 15
    if stills is not None:
        os.makedirs(os.path.join(work, "stills"), exist_ok=True)
        sc.frame_set(max(1, min(F, int(round(F * stills)))))
        sc.render.filepath = os.path.join(work, "stills", f"{sid}.png")
        bpy.ops.render.render(write_still=True)
        return
    fdir = os.path.join(work, "frames", sid)
    shutil.rmtree(fdir, ignore_errors=True)
    os.makedirs(fdir)
    # WHATIF_STEP=2 renders every 2nd frame (half the render time) and motion-interpolates
    # the missing ones back to 30 fps with ffmpeg.
    step = max(1, int(os.environ.get("WHATIF_STEP", "1")))
    sc.frame_step = step
    sc.render.filepath = os.path.join(fdir, "f_")
    bpy.ops.render.render(animation=True)
    files = sorted(f for f in os.listdir(fdir) if f.startswith("f_") and f.endswith(".png"))
    for i, f in enumerate(files, 1):
        os.rename(os.path.join(fdir, f), os.path.join(fdir, f"g_{i:04d}.png"))
    os.makedirs(os.path.join(work, "shots"), exist_ok=True)
    tmp = os.path.join(work, "shots", f"{sid}.part.mp4")
    out = os.path.join(work, "shots", f"{sid}.mp4")
    vf = f"scale={W}:{H}:flags=lanczos,format=yuv420p"
    rate = FPS
    if step > 1:
        rate = FPS / step
        vf = (f"minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,"
              f"tpad=stop_mode=clone:stop_duration=1," + vf)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(rate), "-start_number", "1",
           "-i", os.path.join(fdir, "g_%04d.png"),
           "-vf", vf, "-frames:v", str(F),
           "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p",
           "-r", str(FPS), tmp]
    subprocess.run(cmd, check=True)
    os.replace(tmp, out)
    shutil.rmtree(fdir, ignore_errors=True)


def contact_sheet(work, ids):
    from PIL import Image, ImageDraw
    ims = [(i, Image.open(os.path.join(work, "stills", f"{i}.png")).convert("RGB")) for i in ids
           if os.path.exists(os.path.join(work, "stills", f"{i}.png"))]
    if not ims:
        return
    tw = 270
    th = int(tw * ims[0][1].height / ims[0][1].width)
    cols = min(5, len(ims))
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 22)), "white")
    d = ImageDraw.Draw(sheet)
    for k, (i, im) in enumerate(ims):
        x, y = (k % cols) * tw, (k // cols) * (th + 22)
        sheet.paste(im.resize((tw, th)), (x, y + 22))
        d.text((x + 6, y + 4), i, fill="black")
    sheet.save(os.path.join(work, "stills", "sheet.png"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("story")
    ap.add_argument("--work", default="work")
    ap.add_argument("--engine", default="WORKBENCH", choices=["WORKBENCH", "CYCLES"])
    ap.add_argument("--jobs", type=int, default=0, help="parallel shots (default: CPU count for WORKBENCH, 1 for CYCLES)")
    ap.add_argument("--only", default="")
    ap.add_argument("--stills", type=float, default=None)
    ap.add_argument("--scale", type=float, default=0.667, help="render size vs 1080x1920; output is always upscaled to 1080x1920")
    ap.add_argument("--samples", type=int, default=16)
    ap.add_argument("--fresh", action="store_true", help="re-render shots that already exist")
    ap.add_argument("--timeout", type=int, default=600, help="restart a shot that runs longer than this (s)")
    ap.add_argument("--_one", default=None, help=argparse.SUPPRESS)
    a = ap.parse_args()
    story_path = os.path.abspath(a.story)
    work = os.path.abspath(a.work)
    os.makedirs(work, exist_ok=True)

    if a._one:
        render_one(story_path, a._one, work, a.engine, a.stills, a.scale, a.samples)
        return

    story = load_story(story_path)
    ids = [s["id"] for s in story.SHOTS]
    if len(set(ids)) != len(ids):
        raise SystemExit("shot ids must be unique")
    todo = [i for i in ids if not a.only or i in a.only.split(",")]
    if a.stills is None and not a.fresh and not a.only:
        done = [i for i in todo if os.path.exists(os.path.join(work, "shots", f"{i}.mp4"))]
        if done:
            print(f"skipping {len(done)} shots already rendered (use --fresh to redo)", flush=True)
        todo = [i for i in todo if i not in done]
    tries = {}
    jobs = a.jobs or ((os.cpu_count() or 2) if a.engine == "WORKBENCH" else 1)
    log_dir = os.path.join(work, "logs")
    os.makedirs(log_dir, exist_ok=True)
    running, failed, t0 = [], [], time.time()
    queue = list(todo)
    while queue or running:
        while queue and len(running) < jobs:
            sid = queue.pop(0)
            args = [sys.executable, os.path.abspath(__file__), story_path, "--work", work, "--engine", a.engine,
                    "--scale", str(a.scale), "--samples", str(a.samples), "--_one", sid]
            if a.stills is not None:
                args += ["--stills", str(a.stills)]
            log = open(os.path.join(log_dir, f"{sid}.log"), "w")
            running.append((sid, subprocess.Popen(args, stdout=log, stderr=subprocess.STDOUT), time.time()))
        time.sleep(0.5)
        for item in list(running):
            sid, p, ts = item
            if p.poll() is None and time.time() - ts > a.timeout:
                p.kill(); p.wait()
                running.remove(item)
                tries[sid] = tries.get(sid, 0) + 1
                if tries[sid] <= 2:
                    print(f"STUCK {sid} after {a.timeout}s - restarting (try {tries[sid] + 1})", flush=True)
                    queue.insert(0, sid)
                else:
                    print(f"FAILED {sid} (stuck 3 times)", flush=True)
                    failed.append(sid)
                continue
            if p.poll() is not None:
                running.remove(item)
                ok = p.returncode == 0
                print(f"{'done' if ok else 'FAILED'} {sid} ({time.time() - ts:.0f}s)", flush=True)
                if not ok:
                    failed.append(sid)
                    tail = open(os.path.join(log_dir, f"{sid}.log")).read().splitlines()
                    print("\n".join(l for l in tail if "EGL" not in l and "vulkan" not in l.lower())[-1500:])
    if a.stills is not None:
        contact_sheet(work, todo)
        print("stills:", os.path.join(work, "stills"))
    print(f"total {time.time() - t0:.0f}s, failed: {failed or 'none'}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
