import io,zipfile,base64,json,os,sys
T=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R=T+"/mesin"; z=io.BytesIO()
with zipfile.ZipFile(z,"w",zipfile.ZIP_DEFLATED) as f:
    for n in ["shim.py","train.py","kalimat.py","mesin.py","mesin_model.py","server.py","tag.py","index.html"]: f.write(f"{R}/{n}",n)
    for d in ("bawaan","bunyi","lora_id"):
        for a,_,c in sorted(os.walk(f"{R}/{d}")):
            for x in sorted(c): f.write(f"{a}/{x}",os.path.relpath(f"{a}/{x}",R))
b=base64.b64encode(z.getvalue()).decode(); SHA="300e4260b509066151d623dc9c0aa922cf82232b"
c1='''#@title 1. Pasang Suarain (sekali aja, tunggu sampe ada tulisan beres)
SIMPAN_KE_DRIVE = True #@param {type:"boolean"}
import base64, io, os, subprocess, zipfile, torch
if not torch.cuda.is_available():
    raise SystemExit("GPU belum nyala. Pencet Runtime > Change runtime type > T4 GPU, terus Run all lagi")
DATA = "/content/suarain_data"
if SIMPAN_KE_DRIVE:
    try:
        from google.colab import drive
        drive.mount("/content/drive"); DATA = "/content/drive/MyDrive/Suarain"
    except Exception as e: print("Drive gak kepasang, suara kamu ilang kalo Colab mati:", e)
os.makedirs(DATA, exist_ok=True)
def sh(c):
    r = subprocess.run(c, shell=True, capture_output=True, text=True)
    if r.returncode: raise SystemExit("Gagal pasang:\\n" + (r.stderr or r.stdout)[-1500:])
print("masang bahan, beberapa menit...")
sh('pip install -q --no-deps "git+https://github.com/OpenBMB/VoxCPM@SHA_"')
sh("pip install -q argbind tensorboardX inflect addict wetext simplejson sortedcontainers faster-whisper python-multipart fastapi uvicorn librosa soundfile datasets einops safetensors")
sh("wget -qO /content/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x /content/cloudflared")
zipfile.ZipFile(io.BytesIO(base64.b64decode(ISI))).extractall("/content/suarain")
print("download model suara, sekitar 5 GB...")
from huggingface_hub import snapshot_download
MODEL = snapshot_download("openbmb/VoxCPM2")
print("beres")'''.replace("SHA_",SHA)
c2='''#@title 2. Buka Suarain (biarin sel ini jalan terus)
import json, os, re, secrets, subprocess, sys, time, urllib.request
from IPython.display import HTML, display
KUNCI = secrets.token_urlsafe(18)
subprocess.run("pkill -f 'uvicorn server:app'; pkill cloudflared", shell=True); time.sleep(2)
env = dict(os.environ, SUARAIN_DATA=DATA, SUARAIN_KEY=KUNCI, SUARAIN_MODEL=MODEL)
srv = subprocess.Popen([sys.executable, "-m", "uvicorn", "server:app", "--port", "8000"], cwd="/content/suarain", env=env, stdout=open("/content/suarain.log", "w"), stderr=subprocess.STDOUT)
def nyala():
    try: urllib.request.urlopen("http://127.0.0.1:8000/", timeout=3); return True
    except Exception: return False
for _ in range(90):
    if nyala() or srv.poll() is not None: break
    time.sleep(2)
if not nyala(): raise SystemExit(open("/content/suarain.log").read()[-2500:])
KEPALA = {"User-Agent": "Mozilla/5.0"}
def alamat(h):
    # nanya langsung ke DNS Cloudflare, biar gak kecatet "gak ada" di sini
    try:
        r = urllib.request.Request(f"https://cloudflare-dns.com/dns-query?name={h}&type=A", headers={**KEPALA, "accept": "application/dns-json"})
        return bool(json.load(urllib.request.urlopen(r, timeout=8)).get("Answer"))
    except Exception: return False
def nyampe(u):
    try: return b"Suarain" in urllib.request.urlopen(urllib.request.Request(u + "/", headers=KEPALA), timeout=10).read()
    except Exception: return False
def terowongan():
    for coba in range(1, 7):
        t = subprocess.Popen(["/content/cloudflared", "tunnel", "--no-autoupdate", "--protocol", "http2", "--url", "http://127.0.0.1:8000"], stdout=open("/content/cf.log", "w"), stderr=subprocess.STDOUT)
        u = None
        for _ in range(45):
            time.sleep(2); log = open("/content/cf.log").read()
            m = re.search(r"https://[a-z0-9]+(?:-[a-z0-9]+)+\\.trycloudflare\\.com", log)
            if t.poll() is not None: break
            # linknya baru dikasih kalo udah beneran bisa dibuka dari luar
            if m and "Registered tunnel connection" in log and alamat(m[0][8:]) and nyampe(m[0]): u = m[0]; break
        if u:
            display(HTML(f'<a href="{u}/#k={KUNCI}" target="_blank" style="font:700 20px sans-serif;background:#ff5a1f;color:#14181f;padding:14px 22px;border-radius:12px;display:inline-block;text-decoration:none">Buka Suarain</a><p>Di tablet: pencet tombolnya terus <b>Buka di aplikasi</b>, atau salin link ini terus <b>Tempel link</b> di aplikasi.</p><input readonly onclick="this.select()" value="{u}/#k={KUNCI}" style="width:95%;font-size:15px;padding:8px"><p>Link ini isinya kunci kamu, jangan dibagiin.</p>'))
            print("linknya udah dites, bisa dibuka"); return t, u
        print(f"jalur ke-{coba} gagal, coba bikin yang lain..."); t.terminate(); t.wait(); time.sleep(5 * coba)
    print(open("/content/cf.log").read()[-1500:]); raise SystemExit("linknya gagal dibuat, screenshot ini ke Claude")
cf, U = terowongan(); gagal = 0
while srv.poll() is None:
    time.sleep(15); gagal = 0 if nyampe(U) else gagal + 1
    if cf.poll() is not None or gagal >= 6:
        print("link lama putus, bikin yang baru. tempel lagi di aplikasi"); cf.terminate(); cf, U = terowongan(); gagal = 0
print("servernya mati, ini lognya:"); print(open("/content/suarain.log").read()[-2500:])'''
def cell(s): return {"cell_type":"code","metadata":{"cellView":"form"},"execution_count":None,"outputs":[],"source":s.splitlines(True)}
nb={"nbformat":4,"nbformat_minor":0,"metadata":{"accelerator":"GPU","colab":{"provenance":[],"gpuType":"T4"},"kernelspec":{"name":"python3","display_name":"Python 3"}},
"cells":[{"cell_type":"markdown","metadata":{},"source":["# Suarain\n","Pencet **Runtime > Run all**, izinin Google Drive kalo diminta, terus tunggu tombol **Buka Suarain** muncul di bawah.\n\n","Clone cuma suara sendiri atau orang yang setuju. Modelnya VoxCPM2 (Apache 2.0)."]},cell("#@title 0. Isi aplikasi\nISI = \""+b+"\"\nprint('oke')"),cell(c1),cell(c2)]}
import ast
for c in (c1,c2): ast.parse(c)
json.dump(nb,open(T+"/Suarain.ipynb","w")); print(os.path.getsize(T+"/Suarain.ipynb")/1e6,"MB")
