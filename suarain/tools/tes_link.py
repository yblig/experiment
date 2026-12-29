"""Jalanin sel kedua notebook apa adanya (jalur Cloudflare asli, mesin suara boongan di port 8001)."""
import json,os,re,sys,types
nb=json.load(open("suarain/Suarain.ipynb")); s="".join(nb["cells"][-1]["source"])
s=s.replace("/content/suarain.log","/tmp/s2.log").replace("/content/cf.log","/tmp/cf.log").replace("/content/cloudflared","/tmp/cloudflared").replace("/content/suarain","/tmp/mesin").replace("8000","8001").replace("""subprocess.run("pkill -f 'uvicorn server:app'; pkill cloudflared", shell=True)""","pass")
m=types.ModuleType("IPython.display"); m.HTML=lambda x:x; m.display=lambda x:print(re.search(r'https://\S+?/#k=[\w-]+',x)[0],flush=True)
sys.modules["IPython"]=types.ModuleType("IPython"); sys.modules["IPython.display"]=m
os.environ["SUARAIN_PALSU"]="1"; sys.stdout.reconfigure(line_buffering=True)
exec(s,{"DATA":"/tmp/data2","MODEL":"x"})
