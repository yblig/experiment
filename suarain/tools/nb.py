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
sh("pip install -q argbind tensorboardX inflect addict wetext simplejson sortedcontainers faster-whisper python-multipart fastapi uvicorn librosa soundfile datasets einops safetensors gradio")
sh("wget -qO /content/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x /content/cloudflared")
zipfile.ZipFile(io.BytesIO(base64.b64decode(ISI))).extractall("/content/suarain")
print("download model suara, sekitar 5 GB...")
from huggingface_hub import snapshot_download
MODEL = snapshot_download("openbmb/VoxCPM2")
print("beres")'''.replace("SHA_",SHA)
c2='''#@title 2. Buka Suarain (biarin sel ini jalan terus)
import os, re, secrets, subprocess, sys, time, urllib.request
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
def nyampe(u):
    try: return b"Suarain" in urllib.request.urlopen(urllib.request.Request(u + "/", headers={"User-Agent": "Mozilla/5.0"}), timeout=10).read()
    except Exception: return False
def program(cmd, pola, lama):
    t = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=open("/content/cf.log", "w"), stderr=subprocess.STDOUT)
    for _ in range(lama):
        time.sleep(2); m = re.search(pola, open("/content/cf.log").read())
        if m and nyampe(m[0]): return m[0], t.terminate
        if t.poll() is not None: break
    t.terminate(); return None, None
def gradio():
    from gradio import networking, tunneling
    u = networking.setup_tunnel(local_host="127.0.0.1", local_port=8000, share_token=secrets.token_urlsafe(32), share_server_address=None, share_server_tls_certificate=None)
    t = tunneling.CURRENT_TUNNELS[-1]
    for _ in range(10):
        if nyampe(u): return u, t.kill
        time.sleep(2)
    t.kill(); return None, None
JALUR = [("Gradio", gradio),
    ("localhost.run", lambda: program(["ssh", "-T", "-o", "StrictHostKeyChecking=accept-new", "-o", "ServerAliveInterval=30", "-o", "ExitOnForwardFailure=yes", "-R", "80:127.0.0.1:8000", "nokey@localhost.run"], r"https://[a-z0-9.-]+\\.lhr\\.life", 20)),
    ("Cloudflare", lambda: program(["/content/cloudflared", "tunnel", "--no-autoupdate", "--url", "http://127.0.0.1:8000"], r"https://[a-z0-9]+(?:-[a-z0-9]+)+\\.trycloudflare\\.com", 30))]
def sambung():
    for _ in range(3):
        for nama, f in JALUR:
            # linknya baru dikasih kalo udah beneran bisa dibuka dari luar
            try: u, tutup = f()
            except Exception as e: u = None; print(nama, "error:", str(e)[:150])
            if u:
                display(HTML(f'<a href="{u}/#k={KUNCI}" target="_blank" style="font:700 20px sans-serif;background:#ff5a1f;color:#14181f;padding:14px 22px;border-radius:12px;display:inline-block;text-decoration:none">Buka Suarain</a><p>Di tablet: pencet tombolnya terus <b>Buka di aplikasi</b>, atau salin link ini terus <b>Tempel link</b> di aplikasi.</p><input readonly onclick="this.select()" value="{u}/#k={KUNCI}" style="width:95%;font-size:15px;padding:8px"><p>Link ini isinya kunci kamu, jangan dibagiin.</p>'))
                print("linknya udah dites, bisa dibuka. lewat", nama); return u, tutup
            print("jalur", nama, "gagal, coba yang lain...")
    raise SystemExit("semua jalur gagal, screenshot ini ke Claude")
U, tutup = sambung(); gagal = 0
while srv.poll() is None:
    time.sleep(15); gagal = 0 if nyampe(U) else gagal + 1
    if gagal >= 6:
        print("link lama putus, bikin yang baru. tempel lagi di aplikasi"); tutup(); U, tutup = sambung(); gagal = 0
print("servernya mati, ini lognya:"); print(open("/content/suarain.log").read()[-2500:])'''
def cell(s): return {"cell_type":"code","metadata":{"cellView":"form"},"execution_count":None,"outputs":[],"source":s.splitlines(True)}
nb={"nbformat":4,"nbformat_minor":0,"metadata":{"accelerator":"GPU","colab":{"provenance":[],"gpuType":"T4"},"kernelspec":{"name":"python3","display_name":"Python 3"}},
"cells":[{"cell_type":"markdown","metadata":{},"source":["# Suarain\n","Pencet **Runtime > Run all**, izinin Google Drive kalo diminta, terus tunggu tombol **Buka Suarain** muncul di bawah.\n\n","Clone cuma suara sendiri atau orang yang setuju. Modelnya VoxCPM2 (Apache 2.0)."]},cell("#@title 0. Isi aplikasi\nISI = \""+b+"\"\nprint('oke')"),cell(c1),cell(c2)]}
import ast
for c in (c1,c2): ast.parse(c)
json.dump(nb,open(T+"/Suarain.ipynb","w")); print(os.path.getsize(T+"/Suarain.ipynb")/1e6,"MB")
