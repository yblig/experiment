#!/usr/bin/env python3
"""Bikin app/src/main/assets/suara. Rekaman switch dari ../ketak-ketik/public/suara (kbsim MIT, Mechvibes CC BY 4.0).
Sisanya: SFX library (CC0) di /tmp/sfx, Earshot di /tmp/es/s, dan sintesis numpy. Hasilnya udah ada di repo, ini cuma buat bikin ulang."""
import json,os,subprocess,wave,numpy as np
SR=48000; A=os.path.dirname(os.path.abspath(__file__))+'/..'; K=A+'/../ketak-ketik/public/suara'; O=A+'/app/src/main/assets/suara'
def baca(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def tajam(x,ms):  # mulai pas di hentakan
    e=abs(x); p=e.argmax(); i=max(0,p-int(.006*SR)); j=i+int(np.argmax(e[i:p+1]>e[p]*.12)); j=max(0,j-int(.001*SR)); y=x[j:j+int(ms/1000*SR)].copy()
    n=min(len(y)//3,int(.02*SR)); y[-n:]*=np.linspace(1,0,n)**2; y[:24]*=np.linspace(0,1,24); return y
def kuat(x): w=int(.03*SR); return np.sqrt(np.convolve(x**2,np.ones(w)/w).max())
def geser(x,r): return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
def t(ms): return np.arange(int(ms/1000*SR))/SR
def bandul(f,ms,d): q=t(ms); return np.sin(2*np.pi*f*q)*np.exp(-q/d)*np.minimum(1,q/.0004)
rng=np.random.default_rng(4)
def desis(ms,d,lo): q=t(ms); n=rng.standard_normal(len(q)); n=np.convolve(n,np.ones(lo)/lo,'same'); return n*np.exp(-q/d)
hasil={}
peta=json.load(open(K+'/peta.json'))
for n in 'biru cokelat merah hitam topre oreo kristal krim panda navy pegas alps alpaka tinta toska'.split():
    x=baca(f'{K}/{n}.wav'); hasil[n]={k:[x[int(a*SR):int((a+b)*SR)] for a,b in v] for k,v in peta[n].items()}
acuan=np.median([np.median([kuat(y) for y in v['h']]) for v in hasil.values()])
L=lambda k,n:baca(f'/tmp/sfx/{k}/{n}.ogg'); E=lambda n:baca(f'/tmp/es/s/{n}.wav')
B={}
# Layar sentuh ala iPhone: tok kecil kering, tiga nada (huruf, hapus, spasi/enter). Bikinan sendiri, bukan file Apple.
def tok(f,d,s): 
    y=bandul(f,45,d)+.5*bandul(f*2.31,45,d*.5)+.22*bandul(f*.5,45,d*1.3); z=desis(12,.0014,3); y[:len(z)]+=s*z; return y
B['iphone']={'h':[tok(f,.0052,.5) for f in (1480,1500,1465)],'b':[tok(1150,.006,.45)],'s':[tok(960,.0068,.4)],'e':[tok(1010,.0068,.42)]}
B['laptop']={'h':[tajam(L('keyboard','keyboard-letter-'+q),90) for q in('soft','medium','firm')],'s':[tajam(L('keyboard','keyboard-space-medium'),110)],'e':[tajam(L('keyboard','keyboard-return-medium'),100)],'b':[tajam(L('keyboard','keyboard-letter-soft'),90)]}
tik=[tajam(E(f'tik{i}'),170) for i in(1,2,3,4)]
bel=sum(a*bandul(f,700,d) for f,a,d in((2093,1,.22),(4215,.5,.12),(6300,.25,.07)))
kr=np.concatenate([geser(tajam(E('tik3'),60),1.25)[:2300]*.5 for _ in range(4)]); ent=np.zeros(int(.8*SR)); ent[:len(tik[0])]+=tik[0]; ent[1500:1500+len(kr)]+=kr; ent[3000:3000+len(bel)]+=bel*.28*abs(tik[0]).max()
B['mesintik']={'h':tik,'s':[geser(tik[2],.8)],'b':[geser(tik[1],1.15)],'e':[ent]}
B['gelembung']={'h':[geser(tajam(L('pops','pop-small-bubble'),90),r) for r in(.9,1,1.12,1.25)]+[tajam(L('pops','pop-medium-bubble'),110)],'s':[tajam(L('pops','pop-large-bubble'),190)],'b':[tajam(L('pops','pop-small-out'),60)],'e':[tajam(L('pops','pop-large-in'),110)]}
B['tetes']={'h':[tajam(E(f'air{i}'),190) for i in(1,2,4,5)],'s':[tajam(E('air3'),260)],'b':[tajam(E('air5'),120)],'e':[geser(tajam(E('air3'),260),.8)]}
ky=tajam(L('impacts','impact-light-firm'),100)
B['kayu']={'h':[geser(ky,r) for r in(.92,1,1.08,1.17)],'s':[tajam(L('impacts','impact-medium-firm'),150)],'b':[geser(ky,1.35)],'e':[tajam(L('foley','foley-wood-touch'),130)]}
def mar(m): f=440*2**((m-69)/12); return bandul(f,420,.13)+.28*bandul(f*3.93,420,.03)+.08*bandul(f*9.2,420,.012)
B['marimba']={'h':[mar(m) for m in(60,62,64,67,69,72,74,76,79,81)],'s':[mar(48)],'b':[mar(55)],'e':[(lambda a,b:np.concatenate([a[:3400]+0,b+np.pad(a[3400:],(0,3400))[:len(b)]]))(mar(72),mar(84))]}
def bit(f0,f1,ms): q=t(ms); f=np.linspace(f0,f1,len(q)); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-q/(ms/2600))*np.minimum(1,(ms/1000-q)/.004)
B['retro']={'h':[bit(f,f,45) for f in(523,587,659,784,880)],'s':[bit(262,330,70)],'b':[bit(520,200,70)],'e':[np.concatenate([bit(659,659,55),bit(988,988,110)])]}
B['kamera']={'h':[geser(tajam(E('kd'),110),r) for r in(.95,1,1.06)],'s':[tajam(E('ks'),200)],'b':[geser(tajam(E('kd'),110),1.25)],'e':[geser(tajam(E('ks'),220),.9)]}
for n,v in B.items():
    g=acuan/np.median([kuat(y) for y in v['h']]); hasil[n]={k:[y*min(g,1.8*acuan/kuat(y)) for y in q] for k,q in v.items()}
os.system(f'rm -rf {O}'); ind={}
for n,v in hasil.items():
    m=max(abs(y).max() for q in v.values() for y in q); g=min(1,.97/m); os.makedirs(f'{O}/{n}'); ind[n]={k:len(q) for k,q in v.items()}
    for k,q in v.items():
        for i,y in enumerate(q):
            with wave.open(f'{O}/{n}/{k}{i}.wav','wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y*g,-1,1)*32767).astype('<i2').tobytes())
    h=v['h'][0]; S=abs(np.fft.rfft(h*g,8192)); f=np.fft.rfftfreq(8192,1/SR); print(f"{n:10} puncak {m*g:.2f} rms {np.median([kuat(y*g) for y in v['h']]):.3f} pusat {int((S*f).sum()/S.sum())} Hz {len(h)/SR*1000:.0f} ms",ind[n])
json.dump(ind,open(O+'/peta.json','w'),separators=(',',':'))
