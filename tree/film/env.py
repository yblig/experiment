import subprocess,numpy as np,soundfile as sf
E=np.zeros((14,200))
for i in range(1,14):
    subprocess.run(f'ffmpeg -v error -y -i ../vo/v{i:02d}.mp3 -ac 1 -ar 48000 ../vo/v{i:02d}.wav',shell=True);a,r=sf.read(f'../vo/v{i:02d}.wav')
    n=2000;e=np.array([np.sqrt((a[k:k+n]**2).mean()) for k in range(0,len(a),n)]);e=np.clip(e/np.percentile(e,92),0,1);E[i,:len(e)]=e
np.save('env.npy',E)
