import difflib, hmac, json, os, queue, random, re, secrets, shutil, signal, subprocess, sys, tempfile, threading, time, traceback, uuid
from pathlib import Path
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from kalimat import KALIMAT, KATA
from tag import EMOSI, otomatis, urai

ROOT = Path(__file__).parent
DATA = Path(os.environ.get("SUARAIN_DATA", ROOT / "data"))
VOICES, HASIL, TMP = DATA / "suara", DATA / "hasil", Path(tempfile.gettempdir()) / "suarain"
for d in (VOICES, HASIL, TMP): d.mkdir(parents=True, exist_ok=True)
KEY = os.environ.get("SUARAIN_KEY", "")
MIN_KLIP = int(os.environ.get("SUARAIN_MIN_KLIP", 20))
BASIS = ROOT / "lora_id"; BASIS = BASIS if (BASIS / "lora_weights.safetensors").exists() else None

if os.environ.get("SUARAIN_PALSU"):
    from palsu import Mesin, ff, ke_wav, potong, SR
else:
    from mesin import Mesin, ff, ke_wav, potong, SR
import soundfile as sf
mesin = Mesin(); app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
kunci = threading.Lock(); jobs = {}; antri = queue.Queue(); frasa = {}; latih = {}; siap = {"s": "loading"}

GAYA = {"": (None, ""), **{k: (k, v[0]) for k, v in EMOSI.items()}, "tenang": (None, "calm and gentle"), "narator": (None, "deep dramatic movie trailer narrator, intense"), "berita": (None, "professional news anchor, clear and steady")}

def baca(p, d=None):
    try: return json.loads(Path(p).read_text("utf-8"))
    except Exception: return d
def tulis(p, o):
    t = Path(str(p) + ".tmp"); t.write_text(json.dumps(o, ensure_ascii=False), "utf-8"); os.replace(t, p)
def aman(i):
    if not re.fullmatch(r"[a-z0-9_]{3,32}", i or ""): raise HTTPException(404, "gak ketemu")
    return i
def folder(i):
    aman(i)
    for b in (VOICES, ROOT / "bawaan"):
        if (b / i / "info.json").exists(): return b / i
    raise HTTPException(404, "suaranya gak ketemu")
def milik(i):
    d = folder(i)
    if d.parent != VOICES: raise HTTPException(400, "suara bawaan gak bisa diubah")
    return d
def info(d):
    x = baca(d / "info.json", {}); x["id"] = d.name; x["bawaan"] = d.parent != VOICES
    x["klip"] = len(list((d / "klip").glob("*.wav"))) if (d / "klip").exists() else 0
    x["dilatih"] = (d / "lora" / "lora_weights.safetensors").exists()
    x.pop("teks", None); return x

@app.middleware("http")
async def jaga(req: Request, nxt):
    if KEY and req.url.path.startswith("/api/") and req.url.path != "/api/masuk":
        if not hmac.compare_digest(req.cookies.get("suarain", "").encode(), KEY.encode()): return JSONResponse({"detail": "kuncinya salah, buka lagi link dari Colab"}, 401)
    if req.headers.get("content-length", "0").isdigit() and int(req.headers.get("content-length", 0)) > 80_000_000:
        return JSONResponse({"detail": "filenya kegedean, maksimal 80 MB"}, 413)
    r = await nxt(req); r.headers["Referrer-Policy"] = "no-referrer"; return r

@app.get("/")
def index(): return FileResponse(ROOT / "index.html", headers={"Cache-Control": "no-store"})
@app.get("/bunyi/{n}.mp3")
def bunyi(n: str):
    p = ROOT / "bunyi" / f"{aman(n)}.mp3"
    if not p.exists(): raise HTTPException(404, "gak ada")
    return FileResponse(p, headers={"Cache-Control": "max-age=86400"})
@app.post("/api/masuk")
async def masuk(req: Request):
    k = str((await req.json()).get("k", ""))
    if KEY and not hmac.compare_digest(k.encode(), KEY.encode()): raise HTTPException(401, "kuncinya salah")
    r = JSONResponse({"ok": 1}); r.set_cookie("suarain", k, httponly=True, samesite="lax", secure=req.headers.get("x-forwarded-proto") == "https"); return r

# ---------- antrian kerja: satu thread pegang modelnya ----------
def pekerja():
    try: mesin.muat(); siap["s"] = "ready"
    except Exception as e: traceback.print_exc(); siap.update(s="error", e=str(e)[:300])
    while True:
        j, fn = antri.get()
        if j.get("batal"): continue
        j["state"] = "jalan"
        try: j["hasil"] = fn(j); j["state"] = "beres"; siap["s"] = "ready"
        except Exception as e:
            traceback.print_exc()
            penuh = "out of memory" in str(e).lower()
            if penuh: mesin.lepas()
            j.update(state="gagal", error="memori GPU penuh, coba lagi pake teks lebih pendek" if penuh else str(e)[:300] or "gagal")
def kerja(fn, jenis):
    if sum(j["state"] in ("antri", "jalan") for j in jobs.values()) >= 20: raise HTTPException(429, "antriannya penuh, tunggu bentar")
    for k in list(jobs)[:-200]:
        if jobs[k]["state"] in ("beres", "gagal"): jobs.pop(k)
    j = {"id": uuid.uuid4().hex[:12], "state": "antri", "maju": 0, "jenis": jenis}; jobs[j["id"]] = j; antri.put((j, fn)); return j
@app.get("/api/job/{i}")
def job(i: str):
    if i not in jobs: raise HTTPException(404, "kerjaannya gak ketemu")
    return jobs[i]

def simpan(w, meta, cepat=1.0):
    i = uuid.uuid4().hex[:12]; t = TMP / f"{i}.wav"; sf.write(t, w, SR)
    af = [] if abs(cepat - 1) < .01 else ["-af", f"atempo={cepat}"]
    tag = ["-metadata", "comment=AI generated voice - Suarain"]
    ff("-i", str(t), *af, *tag, str(HASIL / f"{i}.wav")); ff("-i", str(HASIL / f"{i}.wav"), "-b:a", "192k", *tag, str(HASIL / f"{i}.mp3")); t.unlink()
    m = {"id": i, "waktu": time.time(), "durasi": round(len(w) / SR / cepat, 1), **meta}; tulis(HASIL / f"{i}.json", m); return m
def siapkan(v):
    d = folder(v); x = baca(d / "info.json"); L = d / "lora"
    lora = L if (L / "lora_weights.safetensors").exists() else BASIS
    return dict(ref=str(d / "ref.wav"), ref_teks=x.get("teks"), lora=str(lora) if lora else None), x["nama"]

def contoh_emosi(d, x, e, kw):
    """Rekaman contoh tiap emosi. Suara rancangan dibikinin otomatis sekali, suara clone dari rekaman orangnya."""
    f = d / "emosi" / f"{e}.wav"
    if not f.exists() and x.get("deskripsi") and d.parent == VOICES:
        w = mesin.bicara(EMOSI[e][1], gaya=f"{x['deskripsi']}, {EMOSI[e][0]}", lora=kw["lora"])
        t = TMP / f"{uuid.uuid4().hex}.wav"; sf.write(t, w, SR); f.parent.mkdir(exist_ok=True)
        try: ke_wav(str(t), str(f))
        finally: t.unlink(missing_ok=True)
    return str(f) if f.exists() else None
def ngomong(j, teks, gaya, suara, mirip=2.0, **o):
    """Bikin satu teks yang mungkin ada tag [..]. Bunyi benda yang belum bisa dicatat, gak dibaca keras."""
    import numpy as np
    kw, nama = siapkan(suara); d = folder(suara); x = baca(d / "info.json"); em, gy = gaya
    b = urai(teks, gy, em); lewat = [q["efek"] for q in b if "efek" in q]; bag = []
    for q in b:
        for t in potong(q["teks"]) if "teks" in q else []:
            g, e = (q["gaya"], q["emosi"]) if q["gaya"] or q["emosi"] else otomatis(t)
            if e == "teriak" and t.isupper(): t = t.capitalize()
            if e == "teriak" and t[-1] not in "!?": t = t.rstrip(".,") + "!"
            bag.append((t, g, e))
    if not bag: raise RuntimeError("bunyi ini belum bisa dibikin: " + ", ".join(lewat) if lewat else "gak ada yang bisa dibaca")
    hasil = []
    for i, (t, g, e) in enumerate(bag):
        c = contoh_emosi(d, x, e, kw) if e else None
        w = mesin.bicara(t, gaya=g, mirip=mirip if c or not e else min(3, mirip + .7), lapor=lambda m: j.update(maju=(i + m) / len(bag)), ref=c or kw["ref"], lora=kw["lora"], **o)
        hasil += [w * (.6 if e == "bisik" else 1), np.zeros(int(SR * .15), np.float32)]
    return np.concatenate(hasil[:-1]), lewat, nama

@app.get("/api/status")
def status():
    return {"siap": siap["s"], "error": siap.get("e"), "latih": status_latih(), "gaya": list(GAYA), "antri": antri.qsize(), "min_klip": MIN_KLIP}

@app.post("/api/tts")
async def tts(req: Request):
    b = await req.json(); teks = str(b.get("teks", "")).strip()
    if not teks: raise HTTPException(400, "teksnya masih kosong")
    if len(teks) > 5000: raise HTTPException(400, "maksimal 5000 huruf")
    cek_latih(); siapkan(b.get("suara")); g = GAYA.get(b.get("gaya", ""), GAYA[""])
    cepat = min(1.6, max(.6, float(b.get("cepat", 1)))); mirip = min(3, max(1.2, float(b.get("mirip", 2)))); lk = min(25, max(4, int(b.get("langkah", 10))))
    def f(j):
        w, lewat, nama = ngomong(j, teks, g, b["suara"], mirip=mirip, langkah=lk)
        return simpan(w, {"jenis": "tts", "lewat": lewat, "teks": teks[:300], "suara": nama}, cepat)
    return kerja(f, "tts")

@app.post("/api/dialog")
async def dialog(req: Request):
    import numpy as np
    baris = [(str(x.get("suara")), GAYA.get(x.get("gaya", ""), GAYA[""]), str(x.get("teks", "")).strip()) for x in (await req.json()).get("baris", [])]
    baris = [x for x in baris if x[2]]
    if not baris: raise HTTPException(400, "dialognya masih kosong")
    if len(baris) > 40 or sum(len(x[2]) for x in baris) > 5000: raise HTTPException(400, "kepanjangan, maksimal 40 baris")
    cek_latih(); [siapkan(x[0]) for x in baris]
    def f(j):
        o = []; nm = []; lewat = []
        for i, (v, g, t) in enumerate(baris):
            w, l, nama = ngomong(j, t, g, v); nm.append(nama); lewat += l; o += [w, np.zeros(int(SR * .35), np.float32)]; j["maju"] = (i + 1) / len(baris)
        return simpan(np.concatenate(o[:-1]), {"jenis": "dialog", "lewat": lewat, "teks": " / ".join(x[2] for x in baris)[:300], "suara": ", ".join(dict.fromkeys(nm))})
    return kerja(f, "dialog")

@app.post("/api/desain")
async def desain(req: Request):
    b = await req.json(); desk = re.sub(r"[()（）]", " ", str(b.get("deskripsi", ""))).strip()[:300]
    teks = str(b.get("teks") or "Halo, ini suara baru yang dibuat dari nol. Gimana menurut kamu, enak didengar gak?").strip()[:300]
    if len(desk) < 5: raise HTTPException(400, "jelasin dulu suaranya kayak gimana")
    cek_latih()
    def f(j):
        w = mesin.bicara(teks, gaya=desk, lapor=lambda x: j.update(maju=x), seed=random.randrange(1 << 30))
        return {**simpan(w, {"jenis": "desain", "teks": teks, "suara": desk}), "deskripsi": desk}
    return kerja(f, "desain")
def nama_ok(n):
    n = re.sub(r"[<>]", "", str(n or "")).strip()[:40]
    if not n: raise HTTPException(400, "kasih nama dulu")
    return n
@app.post("/api/desain/simpan")
async def desain_simpan(req: Request):
    b = await req.json(); n = nama_ok(b.get("nama")); h = aman(b.get("hasil")); m = baca(HASIL / f"{h}.json")
    if not m or m["jenis"] != "desain": raise HTTPException(404, "hasilnya gak ketemu")
    i = "v" + uuid.uuid4().hex[:10]; d = VOICES / i; d.mkdir(); ke_wav(str(HASIL / f"{h}.wav"), str(d / "ref.wav"))
    tulis(d / "info.json", {"nama": n, "jenis": "desain", "ket": m["suara"], "teks": m["teks"], "deskripsi": m["suara"], "waktu": time.time()}); return info(d)

@app.get("/api/suara")
def suara():
    ds = [p.parent for b in (VOICES, ROOT / "bawaan") if b.exists() for p in b.glob("*/info.json")]
    return sorted((info(d) for d in ds), key=lambda x: (x["bawaan"], -x.get("waktu", 0)))
@app.get("/api/suara/{i}/contoh")
def contoh(i: str): return FileResponse(folder(i) / "ref.wav")
@app.delete("/api/suara/{i}")
def hapus(i: str):
    d = milik(i)
    if latih.get("suara") == i and latih_jalan(): raise HTTPException(400, "lagi dilatih, stop dulu")
    shutil.rmtree(d); return {"ok": 1}

# ---------- clone: orangnya sendiri baca kalimat acak di mic ----------
@app.post("/api/clone/frasa")
def buat_frasa():
    for k in [k for k, v in frasa.items() if time.time() - v["t"] > 1200]: frasa.pop(k)
    kode = secrets.SystemRandom().sample(KATA, 3); i = uuid.uuid4().hex[:12]
    t = f"Halo! Ini suara aku sendiri, dan aku setuju suaraku dipakai di Suarain. Kata rahasianya {kode[0]}, {kode[1]}, sama {kode[2]}. Eh, serius deh, ini keren banget! Kira kira nanti hasilnya mirip gak ya?"
    frasa[i] = {"teks": t, "kode": kode, "t": time.time()}; return {"id": i, "teks": t}
def polos(t): return re.sub(r"[^a-z0-9 ]", "", t.lower())
def cocok(a, b): return difflib.SequenceMatcher(None, polos(a).split(), polos(b).split()).ratio()
async def terima(f: UploadFile):
    b = await f.read()
    if len(b) < 2000: raise HTTPException(400, "rekamannya kosong")
    p = TMP / (uuid.uuid4().hex + ".bin"); p.write_bytes(b); return p
@app.post("/api/clone")
async def clone(audio: UploadFile = File(...), nama: str = Form(...), frasa_id: str = Form(...)):
    n = nama_ok(nama); fr = frasa.get(frasa_id)
    if not fr: raise HTTPException(400, "kalimatnya udah basi, ambil yang baru")
    cek_latih(); src = await terima(audio)
    def f(j):
        w = TMP / f"{j['id']}.wav"
        try:
            ke_wav(str(src), str(w)); dur = sf.info(str(w)).duration
            if dur < 5: raise RuntimeError("rekamannya kependekan, baca sampe abis")
            if dur > 40: raise RuntimeError("rekamannya kepanjangan, maksimal 40 detik")
            j["maju"] = .4; seg, _ = mesin.dengar(str(w), "id"); t = " ".join(s["t"] for s in seg)
            kata = polos(t).split(); kena = sum(bool(difflib.get_close_matches(k, kata, 1, .6)) for k in fr["kode"])
            mirip = cocok(t, fr["teks"])
            if kena < 1 or mirip < .35: raise RuntimeError(f'yang kedengeran: "{t[:120] or "kosong"}". Baca kalimat yang di layar, deketin mic nya')
            i = "v" + uuid.uuid4().hex[:10]; d = VOICES / i; d.mkdir(); shutil.move(str(w), d / "ref.wav")
            tulis(d / "info.json", {"nama": n, "jenis": "clone", "teks": fr["teks"], "waktu": time.time()}); frasa.pop(frasa_id, None); return info(d)
        finally: src.unlink(missing_ok=True); w.unlink(missing_ok=True)
    return kerja(f, "clone")

# ---------- ekspresi: orangnya rekam sendiri tiap emosi ----------
@app.get("/api/emosi/{i}")
def emosi(i: str):
    d = milik(i) / "emosi"; return [{"k": k, "teks": v[1], "ada": (d / f"{k}.wav").exists()} for k, v in EMOSI.items()]
@app.post("/api/emosi/{i}/{k}")
async def emosi_rekam(i: str, k: str, audio: UploadFile = File(...)):
    d = milik(i)
    if k not in EMOSI: raise HTTPException(404, "emosinya gak ada")
    if baca(d / "info.json")["jenis"] != "clone": raise HTTPException(400, "cuma buat suara clone")
    (d / "emosi").mkdir(exist_ok=True); src = await terima(audio); t = d / "emosi" / f"{k}.tmp.wav"
    try:
        try: ke_wav(str(src), str(t))
        except RuntimeError as e: raise HTTPException(400, str(e))
        if not 1 <= sf.info(str(t)).duration <= 20: raise HTTPException(400, "durasinya aneh, rekam ulang")
        os.replace(t, d / "emosi" / f"{k}.wav")
    finally: src.unlink(missing_ok=True); t.unlink(missing_ok=True)
    return {"ok": 1}

# ---------- training ----------
@app.get("/api/latih/{i}/kalimat")
def kalimat(i: str):
    d = milik(i) / "klip"; return [{"n": n, "teks": t, "ada": (d / f"{n:03d}.wav").exists()} for n, t in enumerate(KALIMAT)]
@app.post("/api/latih/{i}/klip/{n}")
async def klip(i: str, n: int, audio: UploadFile = File(...)):
    d = milik(i)
    if baca(d / "info.json")["jenis"] != "clone": raise HTTPException(400, "cuma suara clone yang bisa dilatih")
    if not 0 <= n < len(KALIMAT): raise HTTPException(404, "kalimatnya gak ada")
    (d / "klip").mkdir(exist_ok=True); src = await terima(audio); t = d / "klip" / f"{n:03d}.tmp.wav"
    try:
        try: ke_wav(str(src), str(t))
        except RuntimeError as e: raise HTTPException(400, str(e))
        s = sf.info(str(t)).duration
        if not .8 <= s <= 15: raise HTTPException(400, "durasinya aneh, rekam ulang")
        os.replace(t, d / "klip" / f"{n:03d}.wav")
    finally: src.unlink(missing_ok=True); t.unlink(missing_ok=True)
    return {"ok": 1, "detik": round(s, 1)}
def latih_jalan(): p = latih.get("p"); return latih.get("state") == "siap" or bool(p and p.poll() is None)
def cek_latih():
    if latih_jalan(): raise HTTPException(409, "GPU lagi dipake latihan, tunggu kelar")
def status_latih():
    if not latih: return None
    x = baca(latih["out"] / "progress.json", {"state": "loading", "step": 0}) or {}
    if not latih_jalan() and x.get("state") in ("loading", "training"): x["state"] = "error"
    return {**x, "suara": latih["suara"], "nama": latih["nama"], "jalan": latih_jalan()}
@app.post("/api/latih/{i}/mulai")
async def mulai(i: str, req: Request):
    d = milik(i); b = await req.json()
    ks = sorted((d / "klip").glob("[0-9][0-9][0-9].wav")) if (d / "klip").exists() else []
    if len(ks) < MIN_KLIP: raise HTTPException(400, f"rekam minimal {MIN_KLIP} kalimat dulu, sekarang baru {len(ks)}")
    with kunci:
        cek_latih()
        if any(j["state"] in ("antri", "jalan") for j in jobs.values()): raise HTTPException(409, "masih ada kerjaan lain, tunggu kelar")
        out = d / "lora_baru"; shutil.rmtree(out, ignore_errors=True); out.mkdir()
        latih.clear(); latih.update(suara=i, nama=baca(d / "info.json")["nama"], out=out, state="siap")
    steps = min(1500, max(int(os.environ.get("SUARAIN_MIN_STEP", 100)), int(b.get("steps", 300))))
    r = random.Random(0); r.shuffle(ks); nv = max(2, len(ks) // 8)
    def rows(x): return [json.dumps({"audio": str(k), "text": KALIMAT[int(k.stem)], "ref_audio": str(r.choice([q for q in ks[nv:] if q != k]))}, ensure_ascii=False) for k in x]
    (out / "val.jsonl").write_text("\n".join(rows(ks[:nv]))); (out / "train.jsonl").write_text("\n".join(rows(ks[nv:])))
    def f(j):
        try:
            mesin.lepas()
            from mesin_model import lokasi
            cmd = [sys.executable, str(ROOT / "train.py"), "--model", lokasi(), "--manifest", str(out / "train.jsonl"), "--val", str(out / "val.jsonl"), "--out", str(out), "--steps", str(steps), "--val_every", str(max(1, steps // 6))]
            if BASIS: cmd += ["--init", str(BASIS)]
            latih["p"] = subprocess.Popen(cmd, stdout=open(out / "log.txt", "w"), stderr=subprocess.STDOUT)
        finally: latih["state"] = "jalan"
        latih["p"].wait(); st = baca(out / "progress.json", {}).get("state")
        if (out / "lora_weights.safetensors").exists():
            shutil.rmtree(d / "lora", ignore_errors=True); (d / "lora").mkdir()
            for n in ("lora_weights.safetensors", "lora_config.json"): shutil.copy(out / n, d / "lora" / n)
        siap["s"] = "loading"; mesin.muat()
        if st not in ("done", "no_gain"): raise RuntimeError("latihannya berhenti, cek log.txt")
        return {"state": st}
    return kerja(f, "latih")
@app.post("/api/latih/stop")
def stop():
    if latih.get("p") and latih["p"].poll() is None: latih["p"].send_signal(signal.SIGTERM)
    return {"ok": 1}

# ---------- transkrip + riwayat ----------
@app.post("/api/transkrip")
async def transkrip(audio: UploadFile = File(...)):
    cek_latih(); src = await terima(audio)
    def f(j):
        w = TMP / f"{j['id']}.wav"
        try: ke_wav(str(src), str(w)); j["maju"] = .3; seg, b = mesin.dengar(str(w)); return {"seg": seg, "bahasa": b, "teks": " ".join(s["t"] for s in seg)}
        finally: src.unlink(missing_ok=True); w.unlink(missing_ok=True)
    return kerja(f, "transkrip")
@app.get("/api/riwayat")
def riwayat(): return sorted((x for x in (baca(p) for p in HASIL.glob("*.json")) if x), key=lambda x: -x["waktu"])[:60]
@app.get("/api/hasil/{i}.{ext}")
def ambil(i: str, ext: str, unduh: int = 0):
    p = HASIL / f"{aman(i)}.{ext}"
    if ext not in ("mp3", "wav") or not p.exists(): raise HTTPException(404, "filenya gak ada")
    return FileResponse(p, filename=f"suarain_{i}.{ext}" if unduh else None)
@app.delete("/api/riwayat/{i}")
def hapus_r(i: str):
    for e in ("json", "mp3", "wav"): (HASIL / f"{aman(i)}.{e}").unlink(missing_ok=True)
    return {"ok": 1}

@app.on_event("startup")
def nyala(): threading.Thread(target=pekerja, daemon=True).start()
