import subprocess,re,sys
f,prefix,n=sys.argv[1],sys.argv[2],int(sys.argv[3])
e=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','silencedetect=noise=-40dB:d=1.5','-f','null','-'],capture_output=True,text=True).stderr
s=[float(x) for x in re.findall(r'silence_start: (-?[\d.]+)',e)];en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',e)]
seg=[];p=0
for a,b in zip(s,en):
    if a>p+.15: seg.append((p,a))
    p=b
print(len(seg),'potong; harus',n)
if len(seg)!=n:
    for i,x in enumerate(seg): print(i+1,x)
    sys.exit(1)
for i,(a,b) in enumerate(seg):
    subprocess.run(['ffmpeg','-y','-v','error','-ss',str(max(0,a-.06)),'-to',str(b+.12),'-i',f,'-af','loudnorm=I=-17:TP=-1.5','-ar','24000','-ac','1','-b:a','40k',f'assets/v/{prefix}{i+1}.mp3'],check=True)
print(' '.join(f'{i+1}:{b-a:.1f}' for i,(a,b) in enumerate(seg)))
