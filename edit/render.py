import sys,base64,subprocess,os,pathlib
from playwright.sync_api import sync_playwright
a,b,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];sub=int(os.environ.get('SUB','4'))
url=(pathlib.Path(__file__).parent/'index.html').resolve().as_uri()
stills=os.path.isdir(o)
with sync_playwright() as p:
  br=p.chromium.launch(channel=os.environ.get('CH') or None);pg=br.new_page();pg.on('pageerror',lambda e:print('ERR',e,flush=True));pg.goto(url);pg.evaluate('ready.then(()=>1)')
  if stills:
    for n in map(float,sys.argv[4].split(',')):
      n=int(round(n*30));open(f'{o}/{n:05d}.jpg','wb').write(base64.b64decode(pg.evaluate(f'frame({n},{sub})').split(',')[1]))
  else:
    f=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','18','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','15360','tmp_'+o],stdin=subprocess.PIPE)
    for n in range(a,b):f.stdin.write(base64.b64decode(pg.evaluate(f'frame({n},{sub})').split(',')[1]))
    f.stdin.close();assert f.wait()==0;os.rename('tmp_'+o,o)
