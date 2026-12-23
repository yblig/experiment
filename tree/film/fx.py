"""fx.py - effects animation (all seeded by drawing number, so every drawing is new) + camera post"""
from core import *
CY=(90,220,255); OR=(255,130,40); WH=(255,255,255)
def bolt_pts(a,b,r,rough=.22,n=6):
    P=[a,b]; d=math.hypot(b[0]-a[0],b[1]-a[1])*rough
    for _ in range(n):
        Q=[P[0]]
        for i in range(len(P)-1):
            p,q=P[i],P[i+1];L=math.hypot(q[0]-p[0],q[1]-p[1]) or 1;o=r.uniform(-1,1)*d
            Q+=[((p[0]+q[0])/2-(q[1]-p[1])/L*o,(p[1]+q[1])/2+(q[0]-p[0])/L*o),q]
        P=Q;d*=.52
    return P
def bolt(c,a,b,seed,w=9,cc=CY,branch=3,a_=1.,n=6,rough=.22):
    r=random.Random(seed);P=bolt_pts(a,b,r,rough,n); pp=skia.Path();pp.moveTo(*P[0]);[pp.lineTo(*q) for q in P[1:]]
    c.drawPath(pp,paint(cc,.35*a_,w*2.4,PLUS,w*3.6)); c.drawPath(pp,paint(cc,.9*a_,w*.5,PLUS,w*1.5))
    m=len(P);L=[];R=[]
    for i,(x,y) in enumerate(P):
        k=w*.5*(.55+.45*math.sin(math.pi*i/m)+r.uniform(-.2,.35)); L.append((x-k,y-k*.4));R.append((x+k,y+k*.4))
    c.drawPath(poly(L+R[::-1]),paint(WH,a_))
    for _ in range(branch):
        i=r.randrange(m//5,m-2);x,y=P[i];d=math.hypot(b[0]-a[0],b[1]-a[1])*r.uniform(.12,.34);an=math.atan2(b[1]-a[1],b[0]-a[0])+r.choice((-1,1))*r.uniform(.4,1.)
        bolt(c,(x,y),(x+math.cos(an)*d,y+math.sin(an)*d),r.random(),w*.45,cc,0,a_,5)
def arcs(c,x,y,R,seed,n=6,w=5,cc=CY):
    r=random.Random(seed)
    for _ in range(n):
        a=r.uniform(0,6.28);b=a+r.uniform(.6,1.9);k=r.uniform(.4,1.);bolt(c,(x+math.cos(a)*R*k,y+math.sin(a)*R*k),(x+math.cos(b)*R,y+math.sin(b)*R),r.random(),w*r.uniform(.5,1),cc,0,1,5,.35)
def glow(c,x,y,R,cc,a=.8,sy=1.):
    with at(c,x,y,1,sy):
        g=skia.GradientShader.MakeRadial((0,0),R,[col(cc,a),col(cc,a*.35),col(cc,0)],[0,.35,1]);c.drawCircle(0,0,R,skia.Paint(Shader=g,BlendMode=PLUS))
def sparks(c,x,y,t,seed,n=40,sp=900,cc=(255,190,90),g=900,life=.6,w=5,ang=None,spread=3.14):
    r=random.Random(seed)
    for _ in range(n):
        a=r.uniform(0,6.28) if ang is None else ang+r.uniform(-spread,spread); v=sp*r.uniform(.2,1);l=life*r.uniform(.4,1)
        if t>l or t<0: continue
        f=lambda u:(x+math.cos(a)*v*u,y+math.sin(a)*v*u+g*u*u/2)
        p,q=f(t),f(max(0,t-.045)); k=1-t/l; c.drawLine(*p,*q,paint(cc,.8,w*.8,PLUS,w*1.4*k+1));c.drawLine(*p,*q,paint((255,250,226),1,stroke=w*.6*k+1))
def splash(c,x,y,t,seed,s=1.,n=26,cc=(214,236,255),dirx=0,up=1.):
    r=random.Random(seed); T=.62
    if t<0 or t>T: return
    k=t/T
    hh=math.sin(min(1,k*1.3+.1)*math.pi)**.75
    for i in range(7 if s>=1 else 5): # separate curling sheets of water, thrown outwards
        u=(i+.5)/(7 if s>=1 else 5)*2-1+r.uniform(-.12,.12);h=s*170*hh*up*r.uniform(.45,1.1)*(1-.3*abs(u));x0=x+u*s*(46+150*eo(k));lean=(u*.9+dirx*.9)*h;w=s*r.uniform(16,34)*(1-.45*k)
        p=path([(x0-w,y+4,1),(x0-w*.5+lean*.35,y-h*.5),(x0+lean,y-h,1),(x0+w*.55+lean*.42,y-h*.42),(x0+w*1.1,y+4,1)]);c.drawPath(p,paint(mix(cc,(120,170,220),.35*(i%2)),.8*(1-.6*k)));c.drawPath(p,paint((40,76,130),.45,stroke=1.6))
    for i in range(n):
        a=-math.pi/2+r.uniform(-1.2,1.2)+dirx*.5;v=s*r.uniform(300,950)*up;X=x+math.cos(a)*v*t;Y=y+math.sin(a)*v*t+1500*s*t*t
        if Y>y+10: continue
        q=s*r.uniform(3,11)*(1-.5*k);c.drawOval(skia.Rect(X-q,Y-q*1.5,X+q,Y+q*1.5),paint(cc));c.drawOval(skia.Rect(X-q,Y-q*1.5,X+q,Y+q*1.5),paint((30,60,110),stroke=1.6))
    for i in range(2):
        R=s*(90+420*eo(max(0,k-i*.15)));c.drawOval(skia.Rect(x-R,y-R*.2,x+R,y+R*.2),paint(cc,.7*(1-k),stroke=s*9*(1-k)+1))
def shock(c,x,y,R,k,seed,cc=(190,226,255),sy=.32,w=60):
    """brushy ring"""
    r=random.Random(seed);a=(1-k)**.8
    for j in range(3):
        out=[];inn=[]
        for i in range(73):
            an=i/72*6.2832;q=R*(1-.09*j)*(1+.035*math.sin(an*9+j*2)+.02*r.random());h=w*(1-k*.6)*(.35+.65*abs(math.sin(an*2.5+j+seed)))/(1+j)
            out.append((x+math.cos(an)*q,y+math.sin(an)*q*sy));inn.append((x+math.cos(an)*(q-h),y+math.sin(an)*(q-h)*sy))
        c.drawPath(poly(out),paint(cc,0));p=poly(out+inn[::-1]);c.drawPath(p,paint(cc,a*(.9-.25*j),0 if j<1 else 6,SCREEN))
def smoke(c,x,y,t,seed,s=1.,n=14,base=(120,150,196),shade=(56,80,130),spread=1.,up=1.,life=1.2,ln=(26,40,80)):
    r=random.Random(seed);B=[]
    for i in range(n):
        a=r.uniform(-math.pi,0);v=r.uniform(60,420)*s*spread;d=r.uniform(0,.12);u=max(0,t-d);k=u/life
        if k>=1 or u<=0: continue
        q=s*r.uniform(50,120)*eo(k*1.6)*(1-ei(k,3)); B.append((x+math.cos(a)*v*eo(k),y+math.sin(a)*v*.6*eo(k)*up-60*k*s*up,q,r.random()))
    for X,Y,q,_ in B: c.drawCircle(X,Y,q+2.6,paint(ln))
    for X,Y,q,_ in B: c.drawCircle(X,Y,q,paint(shade))
    for X,Y,q,_ in B: c.drawCircle(X-q*.16,Y-q*.2,q*.8,paint(base))
def debris(c,x,y,t,seed,n=30,s=1.,v=900,g=1500,base=(70,96,146),shade=(24,38,76),up=True,rng=6.28):
    r=random.Random(seed)
    for i in range(n):
        a=-math.pi/2+r.uniform(-1.3,1.3) if up else r.uniform(0,rng);V=v*r.uniform(.25,1);X=x+math.cos(a)*V*t*1.2+r.uniform(-80,80)*s;Y=y+math.sin(a)*V*t+g*t*t/2;q=s*r.uniform(8,46);m=r.randint(4,6);R=t*r.uniform(-9,9)
        P=[(X+q*math.cos(R+j/m*6.28)*r.uniform(.6,1.1),Y+q*math.sin(R+j/m*6.28)*r.uniform(.6,1.1),1) for j in range(m)];cel(c,path(P),base,shade,off=(-q*.5,-q*.4),lw=3)
def flame(c,x,y,w,h,t,seed,pal=((226,54,30),(255,136,36),(255,232,150)),lean=0,a=1.):
    """cel flame: three nested tongue shapes, redrawn every drawing"""
    c.drawOval(skia.Rect(x-w*.9,y-h*.9,x+w*.9,y+h*.2),paint(OR,.22*a,w*.3,PLUS))
    for L,(cc,k) in enumerate(zip(pal,(1.,.72,.42))):
        r=random.Random(seed*31+L);n=7;P=[(x-w*.5*k,y,1)]
        for i in range(n):
            u=(i+.5)/n;env=math.sin(math.pi*u)**.7;th=h*k*env*(.72+.42*math.sin(t*17+i*2.3+L+seed)*.6+.2*r.random())
            X=x+(u-.5)*w*k; tip=(X+lean*th*.7+w*.05*math.sin(t*13+i),y-th,1); P+=[(X-w*k*.055,y-th*.42),tip,(X+w*k*.06,y-th*.36)]
        P+=[(x+w*.5*k,y,1),(x,y+h*.07*k)];c.drawPath(path(P),paint(cc,a))
def slash(c,x,y,R,a0,a1,k,cc=CY,w=90,sy=1.,r_=0,seed=0):
    """crescent sword trail; k 0..1 life"""
    with at(c,x,y,1,sy,r_):
        n=40;A0=lerp(a0,a1,ei(max(0,k*1.3-.3),2));A1=lerp(a0,a1,eo(min(1,k*2.6)));al=1-ei(k,3)
        for j,(ww,q,al2,m) in enumerate([(1.5,cc,.5,1),(1.,cc,1,0),(.55,WH,1,0)]):
            O=[];I=[]
            for i in range(n+1):
                u=i/n;an=math.radians(lerp(A0,A1,u));th=w*ww*math.sin(math.pi*u**1.6)*(1-.7*k);O.append((math.cos(an)*(R+th*.12),math.sin(an)*(R+th*.12)));I.append((math.cos(an)*(R-th),math.sin(an)*(R-th)))
            c.drawPath(poly(O+I[::-1]),paint(q,al*al2,w*.3 if m else 0,PLUS if m else None))
        rr=random.Random(seed)
        for _ in range(7):
            q=R-w*rr.random();u=rr.random()*.6+.1;ink(c,[(math.cos(math.radians(lerp(A0,A1,u+z*.1)))*q,math.sin(math.radians(lerp(A0,A1,u+z*.1)))*q) for z in range(4)],5,mix(cc,INK,.55),al*.8)
def radial(c,x,y,seed,n=90,cc=WH,r0=420,a=.9,w=16,sy=.75):
    r=random.Random(seed)
    for _ in range(n):
        an=r.uniform(0,6.283);q=r0*r.uniform(.85,1.7);k=w*r.uniform(.2,1);ca,sa=math.cos(an),math.sin(an);L=2400
        c.drawPath(poly([(x+ca*q,y+sa*q*sy),(x+ca*L-sa*k,y+sa*L+ca*k),(x+ca*L+sa*k,y+sa*L-ca*k)]),paint(cc,a*r.uniform(.4,1)))
def hspeed(c,seed,n=46,cc=(170,210,255),a=.55,ang=0,w=7,off=0):
    r=random.Random(seed);c.save();c.translate(W/2,H/2);c.rotate(ang)
    for _ in range(n):
        y=r.uniform(-1200,1200);x=r.uniform(-1500,900);L=r.uniform(300,1500);k=w*r.uniform(.2,1);c.drawPath(poly([(x,y),(x+L*.3,y-k),(x+L,y),(x+L*.3,y+k)]),paint(cc,a*r.uniform(.3,1)))
    c.restore()
def rain(c,f,n=150,ang=12,L=90,a=.4,seed=0,w=2.2,cc=(170,206,245),stat=None):
    r=random.Random((f if stat is None else 0)*131+seed);p=paint(cc,a,stroke=w);dx=math.tan(math.radians(ang))
    for _ in range(n):
        x=r.uniform(-200,W+200);y=r.uniform(-120,H);l=L*r.uniform(.5,1.3);c.drawLine(x,y,x-dx*l,y+l,p)
def raindrops(c,f,y0,n=40,seed=5,cc=(170,210,250)):
    r=random.Random(f*17+seed)
    for _ in range(n):
        u=r.random();y=lerp(y0,H+40,u**.8);x=r.uniform(0,W);q=(3+16*u)*r.uniform(.5,1.2);c.drawOval(skia.Rect(x-q,y-q*.28,x+q,y+q*.28),paint(cc,.5,stroke=1.6));c.drawLine(x,y,x,y-q*.9,paint(cc,.6,stroke=1.6))
def embers(c,t,seed=0,n=60,cc=(255,160,70),up=260,x0=0,x1=W,y1=H+60):
    r=random.Random(seed)
    for _ in range(n):
        x=r.uniform(x0,x1);v=up*r.uniform(.4,1.5);y=y1-((r.random()*1300+v*t*2)%1300);x+=40*math.sin(t*3+r.random()*6);q=r.uniform(2,6);c.drawCircle(x,y,q*2.6,paint(cc,.35,q*2,PLUS));c.drawCircle(x,y,q*.8,paint((255,240,190)))
def sheetflash(c,cc,a): c.drawPaint(paint(cc,a))
# ---------------- post
_yy,_xx=np.mgrid[0:H,0:W].astype(np.float32); _d=np.sqrt(((_xx-W/2)/(W*.62))**2+((_yy-H/2)/(H*.72))**2)
VIG=cv2.merge([np.clip(255*(1-.5*np.clip(_d-.45,0,1)**1.4),0,255).astype(np.uint8)]*3)
_r=np.random.RandomState(1); GR=[cv2.merge([np.clip(cv2.GaussianBlur(_r.normal(128,17,(H,W)).astype(np.float32),(0,0),.8)*1.,0,255).astype(np.uint8)]*3) for _ in range(5)]
def lut(lift,gamma,gain):
    x=np.linspace(0,1,256);return np.dstack([np.clip((lift[i]+(gain[i]-lift[i])*x**gamma[i])*255,0,255) for i in range(3)]).astype(np.uint8)
GRADE=dict(night=lut((.006,.016,.05),(1.14,1.08,1.0),(1.0,1.,1.04)),fire=lut((.05,.02,.05),(.92,1.03,1.02),(1.08,1.,.92)),dawn=lut((.04,.03,.07),(1.12,1.16,1.12),(1.03,.98,.95)),flat=lut((0,0,0),(1,1,1),(1,1,1)),
  storm=lut((.02,.014,.065),(1.1,1.06,.97),(.98,1.02,1.08)))
def post(a,f,grade='night',bloom=.55,vig=True,grain=True,chroma=0,flash=0,flashc=(255,255,255),zoomblur=0,zc=(W/2,H/2),ink_=None,sat=1.,fade=0,**k):
    im=a[...,:3]
    if zoomblur:
        o=im.astype(np.uint16)
        for i in range(1,5):
            z=1+zoomblur*i/4; o+=cv2.warpAffine(im,np.float32([[z,0,zc[0]*(1-z)],[0,z,zc[1]*(1-z)]]),(W,H),borderMode=cv2.BORDER_REFLECT)
        im=(o//5).astype(np.uint8)
    if ink_: return inkframe(im,**ink_)
    if bloom:
        s=cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA);s=cv2.subtract(s,np.full_like(s,196));s=cv2.GaussianBlur(s,(0,0),6);s2=cv2.GaussianBlur(cv2.resize(s,(W//16,H//16)),(0,0),7)
        s=cv2.addWeighted(s,1.,cv2.resize(s2,(W//4,H//4)),1.2,0);im=cv2.addWeighted(im,1.,cv2.resize(s,(W,H)),bloom,0)
    if chroma:
        k_=int(chroma);r,g,b=cv2.split(im);M=np.float32([[1,0,k_],[0,1,0]]);r=cv2.warpAffine(r,M,(W,H),borderMode=cv2.BORDER_REPLICATE);M[0,2]=-k_;b=cv2.warpAffine(b,M,(W,H),borderMode=cv2.BORDER_REPLICATE);im=cv2.merge([r,g,b])
    im=cv2.LUT(im,GRADE[grade])
    if vig: im=cv2.multiply(im,VIG,scale=1/255)
    if grain: im=cv2.addWeighted(im,1.,GR[f//2%5],.32,-41)
    if flash>0: im=cv2.addWeighted(im,1-flash,np.full_like(im,flashc),flash,0)
    if fade>0: im=cv2.convertScaleAbs(im,alpha=1-fade)
    return im
def inkframe(im,cx=W/2,cy=H/2,seed=0,inv=False,accent=None,thr=.0,dens=130,hole=300):
    """black and white brush impact frame, made from the drawing under it"""
    g=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY); g=cv2.GaussianBlur(g,(0,0),2.2); loc=cv2.GaussianBlur(g,(0,0),46)
    dark=(g.astype(np.int16)<loc.astype(np.int16)-14+thr*100)
    s=surf();c=s.getCanvas();c.clear(col(WH));r=random.Random(seed)
    for _ in range(dens):
        an=r.uniform(0,6.283);q=hole*r.uniform(.8,2.2);L=q+r.uniform(120,900);k=r.uniform(3,26);ca,sa=math.cos(an),math.sin(an);j=r.uniform(-.05,.05)
        P=[(cx+ca*q,cy+sa*q),(cx+math.cos(an+j)*(q+L)/2,cy+math.sin(an+j)*(q+L)/2),(cx+ca*L,cy+sa*L)];ink(c,P,k,(10,10,16))
        if r.random()<.5:
            for z in range(3): ink(c,[(p[0]+r.uniform(-16,16),p[1]+r.uniform(-16,16)) for p in P],k*.25,(10,10,16))
    st=img2np(s.makeImageSnapshot())[...,0]<128
    m=dark^st if False else (dark|st); o=np.where(m,12,250).astype(np.uint8)
    if inv: o=255-o
    o=cv2.cvtColor(o,cv2.COLOR_GRAY2RGB)
    if accent is not None: o[(o[...,0]>128)]=accent if inv is False else accent
    return o

def bladefire(c,a,b,t,d,h=130,al=1.,back_=(0,-1)):
    """one continuous flame riding the blade from hand a to tip b"""
    L=math.hypot(b[0]-a[0],b[1]-a[1]) or 1;ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; nx,ny=-uy,ux
    if nx*back_[0]+ny*back_[1]<0: nx,ny=-nx,-ny
    hx,hy=nx*.55+back_[0]*.75,ny*.55+back_[1]*.75
    ink(c,[a,((a[0]+b[0])/2,(a[1]+b[1])/2),b],h*.9,OR,.30*al,1,1,mode=PLUS,blur=h*.22)
    for j,(cc,k) in enumerate(zip(((232,58,30),(255,140,40),(255,236,160)),(1.,.62,.3))):
        r=random.Random(d*17);n=6;P=[(a[0]-nx*6,a[1]-ny*6,1)]
        for i in range(n):
            u=(i+.35+.5*r.random())/n;g=h*k*r.uniform(.3,1.25)*(.45+.7*math.sin(math.pi*min(1,u*.85+.1)));q=(a[0]+ux*L*u,a[1]+uy*L*u);bk=-g*(.7+.5*r.random())
            P+=[(q[0]-ux*L*.05+hx*g*.16,q[1]-uy*L*.05+hy*g*.16),(q[0]+hx*g*.62+ux*bk*.35,q[1]+hy*g*.62+uy*bk*.35),(q[0]+hx*g+ux*bk,q[1]+hy*g+uy*bk,1),(q[0]+hx*g*.5+ux*L*.02,q[1]+hy*g*.5+uy*L*.02)]
        P+=[(b[0]+ux*16*k,b[1]+uy*16*k,1),(b[0]-nx*9*k,b[1]-ny*9*k),(a[0]-nx*12*k,a[1]-ny*12*k)];c.drawPath(path(P),paint(cc,al))
