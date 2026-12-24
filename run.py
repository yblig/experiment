import json, subprocess, sys, os, time, urllib.request
c = json.load(open("job.json")); j = int(sys.argv[1]); fr = list(range(c["start"], c["end"], c["step"]))[j::c["n"]]
if c.get("frames"): fr = c["frames"][j::c["n"]]
def status(txt, st="pending"):
    try:
        u = f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/statuses/{os.environ['GITHUB_SHA']}"
        urllib.request.urlopen(urllib.request.Request(u, json.dumps(dict(state=st, context=f"render/{j:02d}", description=txt)).encode(), {"Authorization": "Bearer "+os.environ["GH_TOKEN"], "Accept": "application/vnd.github+json"}), timeout=20)
    except Exception as e: print("status", e)
status(f"0/{len(fr)}"); done = 0; last = time.time()
p = subprocess.Popen([sys.executable, "-u", "rumah/render.py", "--frames", ",".join(map(str, fr)), "--w", str(c["w"]), "--h", str(c["h"]), "--spp", str(c["spp"]), "--out", "out"]+(["--pano"] if c.get("pano") else []), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
for l in p.stdout:
    if l.startswith("FRAME"):
        done += 1; print(l, end="", flush=True)
        if time.time()-last > 75: last = time.time(); status(f"{done}/{len(fr)}")
    elif "Error" in l or "Traceback" in l or "File " in l: print(l, end="", flush=True)
ok = p.wait() == 0 and done == len(fr); status(f"{done}/{len(fr)}", "success" if ok else "failure"); sys.exit(not ok)
