"""bg.py - painted backgrounds, drawn once and cached"""
from core import *
import os
C_='/home/claude/film/cache/'; os.makedirs(C_,exist_ok=True)
def fbm(w,h,seed,base=4,octs=6,stretch=1.):
    r=np.random.RandomState(seed);o=np.zeros((h,w),np.float32);a=1.;s=0
    for i in range(octs):
        g=r.rand(int(base*2**i*h/w*stretch)+3,int(base*2**i)+3).astype(np.float32); o+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC);s+=a;a*=.55
    return o/s
def ramp(v,stops):
    xs=[s[0] for s in stops]; return np.dstack([np.interp(v,xs,[s[1][i] for s in stops]) for i in range(3)])
def sky(w,h,kind,seed=3):
    n=fbm(w,h,seed,3,6,2.2);q=fbm(w,h,seed+9,5,5,2)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); n=cv2.remap(n,xx+(q-.5)*260,yy+(q-.5)*120,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    n=(n-n.min())/(n.max()-n.min()); v=yy/h
    m=np.clip((n-.42)/.3,0,1); m=(np.round(m*7)/7*.6+m*.4)
    if kind=='night':
        b=ramp(v,[(0,(8,14,38)),(.6,(20,44,92)),(1,(44,84,140))]);cc=ramp(n,[(.4,(16,28,62)),(.65,(40,72,124)),(.85,(96,140,190))])
    elif kind=='dawn':
        b=ramp(v,[(0,(74,136,206)),(.5,(150,194,226)),(.8,(255,214,170)),(1,(255,176,120))]);cc=ramp(n+.25*v,[(.4,(150,130,170)),(.7,(250,176,150)),(.95,(255,240,214))])
    else:
        b=ramp(v,[(0,(10,8,26)),(1,(40,50,110))]);cc=ramp(n,[(.4,(20,18,50)),(.7,(50,80,150)),(.9,(120,190,230))])
    return np.clip(b*(1-m[...,None])+cc*m[...,None],0,255).astype(np.uint8)
def building(c,r,x,y0,w,h,wall,lit,wc,kind=0,dens=.4):
    c.drawRect(skia.Rect(x,y0-h,x+w,y0),paint(wall)); c.drawRect(skia.Rect(x,y0-h,x+w*.22,y0),paint(mix(wall,(0,0,20),.25)))
    if r.random()<.5: c.drawRect(skia.Rect(x+w*.3,y0-h-18,x+w*.6,y0-h),paint(mix(wall,(0,0,20),.2)))
    if r.random()<.4: c.drawLine(x+w*.5,y0-h,x+w*.5,y0-h-60,paint(wall,stroke=4))
    gw,gh=(14,20) if kind==0 else (22,28); gx=int((w-10)//gw);gy=int(h//gh)
    for j in range(gy):
        rowlit=r.random()<.16
        for i in range(gx):
            on=r.random()<dens or rowlit; k=r.random(); X=x+7+i*gw;Y=y0-h+10+j*gh
            cc=mix(wc[0],wc[1],k) if (on and lit) else mix(wall,(150,190,240),.10+.06*k)
            c.drawRect(skia.Rect(X,Y,X+gw*.62,Y+gh*.55),paint(cc))
def skyline(w,h,horizon,lit,kind='night',seed=1,trans=True):
    s=surf(w,h);c=s.getCanvas();c.clear(0);r=random.Random(seed)
    pal=dict(night=[(40,74,126),(24,48,92),(12,26,58)],dawn=[(186,176,196),(134,140,178),(84,96,142)])[kind]
    wc=[((255,214,140),(255,240,200)),((255,190,110),(190,230,255)),((255,176,96),(255,236,190))]
    for L in range(3):
        x=-40
        while x<w:
            bw=r.randint(50,120)+L*34; bh=r.randint(110,360)*(1.1-.12*L)+(120 if r.random()<.15 else 0)
            building(c,r,x,horizon+L*46,bw,bh,mix(pal[L],pal[L-1] if L else pal[0],r.random()*.3),lit,wc[L],L>1,.42); x+=bw+r.randint(-6,16)
        c.drawRect(skia.Rect(0,horizon+L*46-1,w,h),paint(pal[L]))
        g=skia.GradientShader.MakeLinear([(0,horizon-120),(0,horizon+L*46+30)],[col(pal[0],0),col(mix(pal[0],(140,180,230) if kind=='night' else (255,214,190),.3),.55-.12*L)]);c.drawRect(skia.Rect(0,horizon-120,w,horizon+L*46+30),skia.Paint(Shader=g,BlendMode=ATOP))
    return s.makeImageSnapshot()
def cached(name,fn):
    f=C_+name+'.png'
    if not os.path.exists(f): fn().save(f,skia.kPNG)
    return skia.Image.open(f).makeRasterImage()
_m={}
def get(name):
    if name not in _m: _m[name]=cached(name,MAKE[name])
    return _m[name]
BW,BH=2700,1700
def m_sky(k,seed=3): return lambda: np2img(sky(BW,BH,k,seed))
def torii(c,x,y,s,base=(120,34,44),sh=(66,18,38),dark=0):
    b=mix(base,(10,16,40),dark);d=mix(sh,(8,12,34),dark)
    with at(c,x,y,s):
        for sx in(-1,1): cel(c,path([(sx*190-20,0,1),(sx*176-17,-520,1),(sx*176+17,-520,1),(sx*190+20,0,1)]),b,d,off=(16,0),lw=4); c.drawRect(skia.Rect(sx*190-28,-36,sx*190+28,0),paint((18,20,36)))
        cel(c,path([(-250,-430,1),(250,-430,1),(250,-396,1),(-250,-396,1)]),b,d,off=(0,-16),lw=4)
        cel(c,path([(-18,-500,1),(18,-500,1),(18,-430,1),(-18,-430,1)]),(150,126,80),(90,70,60),off=(10,0),lw=3)
        cel(c,path([(-310,-590,1),(-150,-556),(0,-548),(150,-556),(310,-590,1),(296,-524,1),(150,-502),(0,-496),(-150,-502),(-296,-524,1)]),b,d,off=(0,-24),lw=4)
        cel(c,path([(-322,-612,1),(-150,-576),(0,-568),(150,-576),(322,-612,1),(312,-588,1),(150,-552),(0,-544),(-150,-552),(-312,-588,1)]),(30,34,56),(14,16,34),off=(0,-10),lw=4)
        # rope + paper streamers
        ink(c,[(-170,-384),(-90,-346),(0,-334),(90,-346),(170,-384)],16,(196,176,130),1,.7,.7)
        for i in(-100,-34,34,100):
            yy=-342+abs(i)*.12; c.drawPath(poly([(i-10,yy),(i+10,yy),(i+16,yy+22),(i+4,yy+22),(i+12,yy+46),(i-8,yy+46),(i-2,yy+24),(i-14,yy+24)]),paint((214,222,240)))
def m_roof():
    s=surf(BW,BH);c=s.getCanvas(); c.drawImage(get('sky_night'),0,-620); c.drawImage(get('line_dark'),0,0); hz=930
    g=skia.GradientShader.MakeLinear([(0,hz),(0,BH)],[col((44,74,118)),col((18,32,64)),col((8,16,36))],[0,.35,1]);c.drawRect(skia.Rect(0,hz,BW,BH),skia.Paint(Shader=g))
    n=fbm(BW,BH-hz,21,3,6,.8); n=(n-n.min())/(n.max()-n.min()); yy=np.linspace(0,1,BH-hz)[:,None]
    pud=np.clip((n-.52)/.05,0,1); a=np.zeros((BH-hz,BW,4),np.uint8); a[...,0]=60;a[...,1]=112;a[...,2]=170;a[...,3]=(pud*120*(1-.4*yy)).astype(np.uint8)
    a[...,:3]=(a[...,:3]*(a[...,3:4]/255.)).astype(np.uint8)
    im=skia.Image.fromarray(np.ascontiguousarray(a),colorType=skia.kRGBA_8888_ColorType)
    for i in range(-26,27): c.drawLine(BW/2+i*46,hz,BW/2+i*330,BH,paint((8,16,40),.34,stroke=3))
    for i in range(1,13): y=hz+(BH-hz)*(i/13)**2; c.drawLine(0,y,BW,y,paint((8,16,40),.34,stroke=2+i*.25))
    c.drawImage(im,0,hz)
    # parapet + railing
    c.drawRect(skia.Rect(0,hz-26,BW,hz+8),paint((22,36,70)));c.drawRect(skia.Rect(0,hz-26,BW,hz-19),paint((90,136,190)))
    for x in range(0,BW,74): c.drawLine(x,hz-26,x,hz-118,paint((14,24,52),stroke=6))
    for y in(hz-118,hz-72): c.drawLine(0,y,BW,y,paint((14,24,52),stroke=6)); c.drawLine(0,y-3,BW,y-3,paint((90,136,190),.6,stroke=1.6))
    # props: water tank, AC units
    def tank(x,y,k):
        with at(c,x,y,k):
            for u in(-80,-30,30,80): c.drawLine(u,0,u*.8,-150,paint((10,18,42),stroke=10))
            cel(c,path([(-100,-150,1),(-100,-330,1),(0,-384),(100,-330,1),(100,-150,1)]),(40,62,104),(18,30,62),off=(-60,0),lw=4)
            for v in(-190,-240,-290): c.drawLine(-100,v,100,v,paint((10,18,42),stroke=4))
    tank(2260,hz+30,1.25);tank(420,hz+8,.7)
    for x,y,k in[(1890,hz+50,1.1),(2040,hz+54,1.1),(640,hz+26,.8)]:
        with at(c,x,y,k):
            cel(c,path([(-60,0,1),(-60,-96,1),(60,-96,1),(60,0,1)]),(52,78,120),(22,36,70),off=(-44,0),lw=4);c.drawCircle(-4,-48,34,paint((12,20,46)));
            for a_ in range(6): c.drawLine(-4,-48,-4+30*math.cos(a_),-48+30*math.sin(a_),paint((60,90,130),stroke=4))
    torii(c,1350,hz+70,1.12,dark=.28)
    # torii reflection smear
    c.save();c.translate(1350,hz+74);c.scale(1.12,-.42);p=skia.Paint(Alphaf=.3);p.setImageFilter(skia.ImageFilters.Blur(5,14));c.saveLayer(None,p);torii(c,0,0,1,dark=.35);c.restore();c.restore()
    return s.makeImageSnapshot()
def m_street(kind):
    def f():
        s=surf(BW,BH);c=s.getCanvas();r=random.Random(12);vx,vy=1350,900; dn=kind=='dawn'
        c.drawImage(get('sky_'+('dawn' if dn else 'night')),0,-700)
        c.save();c.translate(0,vy-930+10);c.drawImage(get('line_dawn' if dn else 'line_dark'),0,0);c.restore()
        if dn:
            g=skia.GradientShader.MakeRadial((vx,vy-60),760,[col((255,238,196),.95),col((255,190,130),.45),col((255,170,120),0)],[0,.35,1]);c.drawPaint(skia.Paint(Shader=g,BlendMode=SCREEN)); c.drawCircle(vx,vy-86,66,paint((255,250,232)))
        wallN,wallF=((92,88,128),(214,168,160)) if dn else ((14,26,58),(40,72,122))
        # side buildings: x offsets shrink toward the vanishing point. depth z 1..8
        for sd in(-1,1):
            z=8.5
            while z>.75:
                z0=max(.7,z-r.uniform(.5,1.2)); X=560; hh=r.uniform(520,1050)
                x1,x2=vx+sd*X*1.6/z,vx+sd*X*1.6/z0; t=cl((z-1)/7.5); w=mix(wallN,wallF,t**.7)
                w=mix(w,(255,190,150) if dn else (60,110,180),.10*r.random())
                q=[(x1,vy+90/z),(x1,vy-hh/z),(x2,vy-hh/z0),(x2,vy+90/z0)]; c.drawPath(poly(q),paint(w)); c.save();c.clipPath(poly(q),skia.ClipOp.kIntersect,True)
                rows=int(hh/58);cols=max(2,int((z-z0)*7))
                for j in range(rows):
                    for i in range(cols):
                        zz=lerp(z,z0,(i+.2)/cols);zz2=lerp(z,z0,(i+.8)/cols);y=hh-34-j*58
                        a=vx+sd*X*1.6/zz;b=vx+sd*X*1.6/zz2
                        wc=mix(w,(255,226,190),.55*r.random()+.1) if dn else mix(w,(130,180,235),.08+.1*r.random())
                        c.drawPath(poly([(a,vy-y/zz),(b,vy-y/zz2),(b,vy-(y-34)/zz2),(a,vy-(y-34)/zz)]),paint(wc))
                c.restore(); c.drawLine(x2,vy-hh/z0,x2,vy+90/z0,paint(mix(w,(0,0,20),.4),stroke=3))
                if r.random()<.75 and z0>.9: # hanging sign
                    zz=z0+.1;sx=vx+sd*(X*1.6-90)/zz;sy=vy-r.uniform(120,330)/zz;sw,shh=60/zz,170/zz
                    cc=r.choice([(220,60,80),(60,170,200),(240,190,90),(120,200,140)]); cc=mix(cc,(20,34,70),.15 if dn else .72)
                    c.drawRect(skia.Rect(sx-sw/2,sy-shh/2,sx+sw/2,sy+shh/2),paint(cc));c.drawRect(skia.Rect(sx-sw/2,sy-shh/2,sx+sw/2,sy+shh/2),paint(mix(cc,INK,.7),stroke=3))
                    for k in range(3): c.drawRect(skia.Rect(sx-sw*.24,sy-shh*.36+k*shh*.27,sx+sw*.24,sy-shh*.2+k*shh*.27),paint(mix(cc,(255,255,255),.7 if dn else .3)))
                z=z0
        im=s.makeImageSnapshot()
        # flooded road = blurred mirror of the city
        road=(96,104,140) if dn else (16,30,62)
        c.drawRect(skia.Rect(0,vy+18,BW,BH),paint(road))
        c.save();c.clipRect(skia.Rect(0,vy+18,BW,BH));c.translate(0,2*(vy+18));c.scale(1,-1);p=skia.Paint(Alphaf=.75);p.setImageFilter(skia.ImageFilters.Blur(4,16));c.drawImage(im,0,0,SO,p);c.restore()
        g=skia.GradientShader.MakeLinear([(0,vy),(0,BH)],[col(road,.05),col(road,.8)]);c.drawRect(skia.Rect(0,vy+18,BW,BH),skia.Paint(Shader=g))
        for k in range(9): # crosswalk
            u=(k-4)*150;z1,z2=1.55,.92
            c.drawPath(poly([(vx+(u-48)/z1,vy+200/z1+20),(vx+(u+48)/z1,vy+200/z1+20),(vx+(u+48)/z2*1.05,vy+330/z2),(vx+(u-48)/z2*1.05,vy+330/z2)]),paint((230,236,250) if dn else (110,146,196),.5))
        r2=np.random.RandomState(4)
        for _ in range(420):
            y=vy+24+(BH-vy)*r2.rand()**1.7;q=(y-vy)/(BH-vy);x=r2.rand()*BW;l=(20+170*q)*r2.rand()
            c.drawLine(x,y,x+l,y,paint((255,236,214) if dn else (120,170,226),.10+.22*r2.rand(),stroke=1+3*q))
        return s.makeImageSnapshot()
    return f
def m_facade():
    s=surf(1920,1600);c=s.getCanvas();c.clear(col((18,34,70)));r=random.Random(3)
    for j in range(10):
        for i in range(12):
            x,y=i*160,j*160; k=r.random(); a,b=(30,60,108),(70,124,180)
            g=skia.GradientShader.MakeLinear([(x,y),(x+150,y+130)],[col(mix(a,b,k)),col(mix(a,b,k*.3)),col(mix(b,(170,214,244),k*.5))],[0,.55,1]);c.drawRect(skia.Rect(x+10,y+10,x+150,y+134),skia.Paint(Shader=g))
            c.drawPath(poly([(x+30+k*30,y+10),(x+70+k*30,y+10),(x+10+k*20,y+134),(x+10,y+134),(x+10,y+80)]),paint((190,226,255),.12))
            c.drawRect(skia.Rect(x+10,y+10,x+150,y+134),paint((8,16,40),stroke=4))
        c.drawRect(skia.Rect(0,j*160+138,1920,j*160+162),paint((12,24,54)))
    return s.makeImageSnapshot()
MAKE=dict(sky_night=m_sky('night'),sky_dawn=m_sky('dawn',8),sky_storm=m_sky('storm',14),line_lit=lambda:skyline(BW,BH,930,True),line_dark=lambda:skyline(BW,BH,930,False),
  line_dawn=lambda:skyline(BW,BH,930,False,'dawn'),line_dawnlit=lambda:skyline(BW,BH,930,True,'dawn'),roof=m_roof,street_night=m_street('night'),street_dawn=m_street('dawn'),facade=m_facade)
if __name__=='__main__':
    for k in MAKE: get(k); print(k)
