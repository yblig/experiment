#!/usr/bin/env python3
"""Render What If Lab shots on GitHub Actions, one runner per shot, and bring the clips back.

  python3 gh_render.py ID [ID2 ...] [--batch /home/claude/batch] [--only s01,s04]

Needs <batch>/<ID>/story.py and <batch>/<ID>/work/timings.json (from voice.py).
Run it from a clone of yblig/experiment on branch whatif-render. It pushes the kit's
render code and the stories (never the song, narration or MP4s: the repo is public),
waits for the run, retries failed shots once, and puts every clip in
<batch>/<ID>/work/shots/<shot>.mp4, where make_video.py --skip-render picks it up.
Exit code 0 = all clips are there; 1 = the missing ones are listed.
"""
import argparse, glob, importlib.metadata, json, os, shutil, subprocess, sys, tempfile, time, zipfile

REPO, BRANCH = "yblig/experiment", "whatif-render"
HERE = os.path.dirname(os.path.abspath(__file__))
KIT = ["body_common.py", "coffee_common.py", "lab_common.py", "real_common.py",
       "tools/zd3d.py", "tools/ph.py", "tools/render_shots.py"]


def git(*a, check=True):
    return subprocess.run(["git", "-C", HERE, *a], check=check, capture_output=True, text=True).stdout.strip()


def api(path, *extra, raw=False, tries=5):
    for i in range(tries):
        r = subprocess.run(["gh", "api", f"repos/{REPO}/{path}", *extra], capture_output=True)
        if r.returncode == 0:
            return r.stdout if raw else (json.loads(r.stdout) if r.stdout.strip() else None)
        if i == tries - 1:
            raise RuntimeError(r.stderr.decode()[-500:])
        time.sleep(5 + 5 * i)


def wait(run_id, attempt):
    last = ""
    while True:
        r = api(f"actions/runs/{run_id}")
        if r["run_attempt"] >= attempt and r["status"] == "completed":
            return r["conclusion"]
        jobs = api(f"actions/runs/{run_id}/jobs?per_page=100")["jobs"]
        msg = f"{sum(j['status'] == 'completed' for j in jobs)}/{len(jobs)} jobs finished"
        if msg != last:
            print(msg, flush=True)
            last = msg
        time.sleep(20)


def fetch(run_id, batch, shots):
    """Download clips; returns the shots that are still missing."""
    arts = {}
    page = 1
    while True:
        got = api(f"actions/runs/{run_id}/artifacts?per_page=100&page={page}")["artifacts"]
        for a in got:
            arts[a["name"]] = a["id"]
        if len(got) < 100:
            break
        page += 1
    missing = []
    for s in shots:
        i, sh = s["id"], s["shot"]
        ok = False
        if f"{i}--{sh}" in arts:
            data = api(f"actions/artifacts/{arts[f'{i}--{sh}']}/zip", raw=True)
            with tempfile.TemporaryDirectory() as t:
                z = os.path.join(t, "a.zip")
                open(z, "wb").write(data)
                with zipfile.ZipFile(z) as zf:
                    zf.extractall(t)
                for ext, sub in (("mp4", "shots"), ("log", "logs")):
                    for f in glob.glob(f"{t}/**/{sh}.{ext}", recursive=True):
                        d = os.path.join(batch, i, "work", sub)
                        os.makedirs(d, exist_ok=True)
                        shutil.copy(f, os.path.join(d, f"{sh}.{ext}"))
                        ok = ok or ext == "mp4"
        if not ok:
            missing.append(s)
    return missing


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="+")
    ap.add_argument("--batch", default="/home/claude/batch")
    ap.add_argument("--only", default="", help="comma-separated shot ids")
    a = ap.parse_args()
    t0 = time.time()
    git("fetch", "-q", "origin", f"+refs/heads/{BRANCH}:refs/remotes/origin/{BRANCH}")
    git("reset", "-q", "--hard", f"origin/{BRANCH}")
    for f in KIT:
        os.makedirs(os.path.dirname(os.path.join(HERE, "kit", f)), exist_ok=True)
        shutil.copy(os.path.join(a.batch, f), os.path.join(HERE, "kit", f))
    shutil.rmtree(os.path.join(HERE, "jobs"), ignore_errors=True)
    shots = []
    for i in a.ids:
        src, dst = os.path.join(a.batch, i), os.path.join(HERE, "jobs", i)
        os.makedirs(os.path.join(dst, "work"))
        for f in glob.glob(os.path.join(src, "*.py")):
            shutil.copy(f, dst)
        shutil.copy(os.path.join(src, "work", "timings.json"), os.path.join(dst, "work"))
        for sh in json.load(open(os.path.join(src, "work", "timings.json")))["shots"]:
            if not a.only or sh in a.only.split(","):
                shots.append({"id": i, "shot": sh})
                old = os.path.join(src, "work", "shots", f"{sh}.mp4")   # never mistake an old clip for a new one
                if os.path.exists(old):
                    os.remove(old)
    try:
        bpy = importlib.metadata.version("bpy")   # same Blender as the one the stills were checked with
    except importlib.metadata.PackageNotFoundError:
        bpy = ""
    json.dump({"stamp": int(time.time()), "bpy": bpy, "shots": shots},
              open(os.path.join(HERE, "jobs", "job.json"), "w"), indent=1)
    git("add", "-A", "kit", "jobs")
    git("commit", "-q", "-m", "Render " + ", ".join(a.ids))
    git("push", "-q", "origin", f"HEAD:{BRANCH}")
    sha = git("rev-parse", "HEAD")
    print(f"pushed {len(shots)} shots ({sha[:7]})", flush=True)
    run = None
    for _ in range(30):
        runs = api(f"actions/runs?head_sha={sha}&per_page=5")["workflow_runs"]
        if runs:
            run = runs[0]
            break
        time.sleep(6)
    if not run:
        print("FAILED: GitHub Actions did not start a run")
        sys.exit(1)
    print("run:", run["html_url"], flush=True)
    concl = wait(run["id"], 1)
    if concl != "success":
        print(f"run ended '{concl}', retrying the failed shots once", flush=True)
        api(f"actions/runs/{run['id']}/rerun-failed-jobs", "-X", "POST")
        concl = wait(run["id"], 2)
    missing = fetch(run["id"], a.batch, shots)
    print(f"{len(shots) - len(missing)}/{len(shots)} clips back in {time.time() - t0:.0f}s", flush=True)
    if missing:
        print("MISSING:", " ".join(f"{m['id']}/{m['shot']}" for m in missing), "(logs in <id>/work/logs)")
        sys.exit(1)


if __name__ == "__main__":
    main()
