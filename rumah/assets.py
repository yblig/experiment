#!/usr/bin/env python3
"""
Real-world assets for the film: photoscanned HDRI skies, PBR textures and 3D models from
Poly Haven (all CC0, free for any use, no credit required), plus a few rigged + animated
characters (three.js examples / Khronos samples).

CLI
  python3 assets.py search hdri "night city"        # best matching ids, with tags
  python3 assets.py search texture "wet asphalt"
  python3 assets.py search model "lantern"
  python3 assets.py get hdri kloppenheim_06 --res 2k
  python3 assets.py get texture rocky_terrain_02 --res 2k
  python3 assets.py get model Lantern_01 --res 1k
  python3 assets.py characters                       # list the animated characters
  python3 assets.py get character Soldier
  python3 assets.py preview hdri kloppenheim_06      # downloads the thumbnail to look at

Inside Blender (cine.py uses these): get_hdri(), get_texture(), get_model(), get_character()
Everything is cached in ~/.cache/hollywood3d/ so a second shot reuses the download.
"""
import json, os, re, signal, sys, urllib.request, urllib.parse
if hasattr(signal, "SIGPIPE"):
    signal.signal(signal.SIGPIPE, signal.SIG_DFL)

API = "https://api.polyhaven.com"
CACHE = os.path.expanduser(os.environ.get("H3D_CACHE", "~/.cache/hollywood3d"))
UA = {"User-Agent": "hollywood-3d-film-skill/1.0"}
TYPES = {"hdri": "hdris", "texture": "textures", "model": "models"}

# Rigged, animated characters with free licences. clips = animation names inside the file.
TJS = "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/"
KHR = "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/"
CHARACTERS = {
    "Soldier":  dict(url=TJS + "Soldier.glb", height=1.8, clips=["Idle", "Walk", "Run", "TPose"],
                     note="realistic soldier, Mixamo rig (human hero / soldier / survivor)"),
    "Michelle": dict(url=TJS + "Michelle.glb", height=1.7, clips=["SambaDance"],
                     note="realistic woman in casual clothes, one dance clip; pose her or use the dance"),
    "Xbot":     dict(url=TJS + "Xbot.glb", height=1.8, clips=["idle", "walk", "run", "agree", "headShake", "sad_pose", "sneak_pose"],
                     note="sleek grey/white mannequin-robot, many clips (android, test pilot, sci-fi)"),
    "Robot":    dict(url=TJS + "RobotExpressive/RobotExpressive.glb", height=2.0,
                     clips=["Idle", "Walking", "Running", "Dance", "Death", "Jump", "Punch", "Wave", "Yes", "No", "ThumbsUp", "Sitting", "Standing"],
                     note="cartoon robot (lighter tone)"),
    "Horse":    dict(url=TJS + "Horse.glb", height=1.6, clips=["horse_A_"], note="low-poly galloping horse (shape keys)"),
    "Fox":      dict(url=KHR + "Fox/glTF-Binary/Fox.glb", height=0.7, clips=["Survey", "Walk", "Run"], note="low-poly fox"),
    "Parrot":   dict(url=TJS + "Parrot.glb", height=0.4, clips=["parrot_A_"], note="flying bird (shape keys)"),
    "Flamingo": dict(url=TJS + "Flamingo.glb", height=0.6, clips=["flamingo_flyA_"], note="flying bird (shape keys)"),
}


def _get(url, dest=None):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    if dest:
        os.makedirs(os.path.dirname(os.path.abspath(dest)), exist_ok=True)
        tmp = dest + ".part"
        with open(tmp, "wb") as f:
            f.write(data)
        os.replace(tmp, dest)
        return dest
    return data


def _json(url, cache_name=None):
    if cache_name:
        p = os.path.join(CACHE, "api", cache_name)
        if os.path.exists(p):
            return json.load(open(p))
    d = json.loads(_get(url))
    if cache_name:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        json.dump(d, open(p, "w"))
    return d


def listing(kind):
    return _json(f"{API}/assets?t={TYPES[kind]}", f"list_{kind}.json")


def search(kind, query, limit=12):
    """Rank assets by how many query words hit the id, name, tags and categories."""
    words = [w for w in re.split(r"\W+", query.lower()) if w]
    out = []
    for aid, a in listing(kind).items():
        hay_id = aid.lower().replace("_", " ")
        name = (a.get("name") or "").lower()
        tags = " ".join(a.get("tags", [])).lower()
        cats = " ".join(a.get("categories", [])).lower()
        s = 0
        for w in words:
            s += 3 * (w in hay_id) + 2 * (w in name) + 2 * (w in tags) + 1.5 * (w in cats)
        if s:
            out.append((s + a.get("download_count", 0) / 5e6, aid, a))
    out.sort(key=lambda x: -x[0])
    return [(aid, a) for _, aid, a in out[:limit]]


def _files(aid):
    return _json(f"{API}/files/{aid}", f"files_{aid}.json")


def _pick_res(d, res):
    order = ["1k", "2k", "4k", "8k"]
    if res in d:
        return res
    for r in order[order.index(res) if res in order else 0:] + order[::-1]:
        if r in d:
            return r
    return next(iter(d))


def get_hdri(aid, res="2k"):
    f = _files(aid)["hdri"]
    r = _pick_res(f, res)
    url = f[r]["hdr"]["url"]
    return _cached(url, f"hdri/{aid}_{r}.hdr")


def _cached(url, rel):
    p = os.path.join(CACHE, rel)
    if not os.path.exists(p):
        print("download", url, flush=True)
        _get(url, p)
    return p


MAPS = {  # our name -> Poly Haven map keys to try, in order
    "diff": ["Diffuse", "diff", "albedo", "Color"],
    "nor": ["nor_gl", "Normal"],
    "rough": ["Rough", "rough", "Roughness"],
    "metal": ["Metal", "metal", "Metalness"],
    "disp": ["Displacement", "disp"],
    "ao": ["AO", "ao"],
}


def get_texture(aid, res="2k", want=("diff", "nor", "rough", "metal", "disp")):
    """Download a PBR set. Returns {"diff": path, "nor": path, ...} (only maps that exist)."""
    f = _files(aid)
    out = {}
    for ours in want:
        for key in MAPS[ours]:
            if key in f:
                r = _pick_res(f[key], res)
                fmt = "jpg" if "jpg" in f[key][r] else ("png" if "png" in f[key][r] else next(iter(f[key][r])))
                if fmt == "exr" and "png" in f[key][r]:
                    fmt = "png"
                url = f[key][r][fmt]["url"]
                out[ours] = _cached(url, f"tex/{aid}/{os.path.basename(urllib.parse.urlparse(url).path)}")
                break
    return out


def get_model(aid, res="1k"):
    """Download a Poly Haven model as glTF (+ .bin + textures). Returns the .gltf path."""
    f = _files(aid)["gltf"]
    r = _pick_res(f, res)
    g = f[r]["gltf"]
    base = os.path.join(CACHE, "models", f"{aid}_{r}")
    main = os.path.join(base, os.path.basename(urllib.parse.urlparse(g["url"]).path))
    if not os.path.exists(main):
        for rel, inc in g.get("include", {}).items():
            if ".." in rel or rel.startswith("/"):
                continue
            p = os.path.join(base, rel)
            if not os.path.exists(p):
                print("download", inc["url"], flush=True)
                _get(inc["url"], p)
        print("download", g["url"], flush=True)
        _get(g["url"], main)
    return main


def get_character(name):
    c = CHARACTERS[name]
    return _cached(c["url"], f"characters/{os.path.basename(urllib.parse.urlparse(c['url']).path)}")


def preview(kind, aid, dest=None):
    url = f"https://cdn.polyhaven.com/asset_img/thumbs/{aid}.png?width=512"
    dest = dest or f"preview_{aid}.png"
    _get(url, dest)
    return dest


def main(argv):
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return
    cmd = argv[0]
    if cmd == "search":
        kind, q = argv[1], " ".join(argv[2:])
        for aid, a in search(kind, q):
            extra = ""
            if kind == "model":
                d = a.get('dimensions') or []
                extra = "  size_m=" + "x".join(f"{v/1000:.2f}" for v in d)
            print(f"{aid:32s} {', '.join(a.get('categories', [])[:3]):40s} tags: {', '.join(a.get('tags', [])[:6])}{extra}")
    elif cmd == "characters":
        for k, c in CHARACTERS.items():
            print(f"{k:9s} clips={c['clips']}  {c['note']}")
    elif cmd == "get":
        kind, aid = argv[1], argv[2]
        res = argv[argv.index("--res") + 1] if "--res" in argv else ("1k" if kind == "model" else "2k")
        fn = dict(hdri=get_hdri, texture=get_texture, model=get_model, character=lambda a, r: get_character(a))[kind]
        print(fn(aid, res))
    elif cmd == "preview":
        print(preview(argv[1], argv[2]))
    else:
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
