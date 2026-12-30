import numpy as np, time
from kalimat import *
import subprocess
SR=48000
def ff(*a):
    r=subprocess.run(["ffmpeg","-y","-v","error",*a],capture_output=True)
    if r.returncode: raise RuntimeError("audionya gak kebaca")
def ke_wav(s,d,sr=16000): ff("-t","600","-i",s,"-vn","-ac","1","-ar",str(sr),"-af","highpass=f=60,loudnorm=I=-20:TP=-2",d)
def potong(t,m=220): return [t] if t.strip() else []
class Mesin:
    def muat(s): time.sleep(1)
    def lepas(s): pass
    def bicara(s,t,lapor=lambda x:0,**k):
        for i in range(4): time.sleep(.3); lapor((i+1)/4)
        n=SR*3; x=np.arange(n)/SR
        return (np.sin(x*2*np.pi*180)*.3*np.abs(np.sin(x*7))).astype("float32")
    def dengar(s,w,b=None):
        import server
        return [{"a":0,"b":2,"t":list(server.frasa.values())[-1]["teks"] if server.frasa else "halo tes satu dua"}],"id"
