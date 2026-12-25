import os,base64,sys
from playwright.sync_api import sync_playwright
s,n=int(sys.argv[1]),int(sys.argv[2]);FPS=24;films={'intro':13.0,'mid':13.6,'end':14.0,'cont':12.2,'fin':13.0,'fix':12.4,'take':11.43,'tamat':17.0}
jobs=[(k,i) for k,l in films.items() for i in range(round(l*FPS))][s::n]
os.makedirs('fr',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle'])
    pg=b.new_page();pg.goto('http://localhost:8123/page.html');pg.wait_for_function('window.ready',timeout=300000)
    for k,i in jobs:
        d=pg.evaluate('([n,t])=>frame(n,t,.96)',[k,i/FPS]);open(f'fr/{k}_{i:04d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
    b.close()
