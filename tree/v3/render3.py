"""python render3.py JOB JOBS [PROCS]  - one mp4 per shot into out3/"""
import os,sys,subprocess
os.makedirs('out3',exist_ok=True)
if sys.argv[1]=='-w':
    import cv2;cv2.setNumThreads(1);from shots3 import TL,frame
    for name in sys.argv[2:]:
        a,k=next((a,k) for n,a,k,_ in TL if n==name);tmp=f'out3/_{name}.mp4'
        p=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 24 -i - -c:v libx264 -preset medium -crf 20 -threads 2 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -g 48 {tmp}',shell=True,stdin=subprocess.PIPE)
        for F in range(a,a+k): p.stdin.write(frame(F,F-1).tobytes())
        p.stdin.close();assert p.wait()==0;os.replace(tmp,f'out3/{name}.mp4');print(name,k,flush=True)
else:
    J,N=int(sys.argv[1]),int(sys.argv[2]);P=int(sys.argv[3]) if len(sys.argv)>3 else os.cpu_count()
    import re;L=[(float(d),n) for d,n in re.findall(r"@shot\(([\d.]+)\)\ndef (s\d+)",open('shots3.py').read()) if n!='s02'];only=os.environ.get('ONLY','').split()
    if only: L=[x for x in L if x[1] in only]
    B=[[0,[]] for _ in range(N*P)]
    for d,n in sorted(L,reverse=True): b=min(B,key=lambda b:b[0]);b[0]+=d+.6;b[1].append(n)
    from concurrent.futures import ThreadPoolExecutor
    def one(b):   # a stuck shot is killed and tried again
        r=0
        for n in b[1]:
            for _ in range(3):
                try: r1=subprocess.run([sys.executable,'render3.py','-w',n],timeout=420).returncode
                except subprocess.TimeoutExpired: r1=9
                if r1==0: break
            r|=r1
        return r
    with ThreadPoolExecutor(P) as X: sys.exit(max(X.map(one,B[J*P:(J+1)*P])))
