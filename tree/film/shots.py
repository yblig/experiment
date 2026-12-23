"""shots.py - the film, shot by shot. Characters move on 2s (12 drawings/s), camera on 1s (24)."""
from chars import *; from fx import *; import bg; from bg import get,torii
import os
sin,cos,pi=math.sin,math.cos,math.pi
NL=Look((.84,.87,.97),(.0,.008,.03),(130,205,255),(5,-4),.85,(8,14,48),.38)
NLL=Look((.84,.87,.97),(.0,.008,.03),(130,205,255),(-5,-4),.85,(8,14,48),.38)
BOLT=Look((.82,.92,1.0),(.0,.018,.035),(190,245,255),(9,-5),.95,(10,20,70),.45)
FIRE=Look((1.0,.80,.80),(.05,.02,.05),(255,170,80),(8,5),.95,(60,10,40),.35)
DAWN=Look((1.0,.93,.95),(.02,.01,.03),(255,226,170),(7,-5),.95,(120,70,110),.28)
DAWNL=Look((1.0,.93,.95),(.02,.01,.03),(255,226,170),(-7,-5),.95,(120,70,110),.28)
SIL=Look((.10,.12,.26),(.01,.02,.06),(150,220,255),(6,-6),.9)
BLACK=Look((0,0,0),(.03,.03,.06))
ENV=np.load('env.npy') if os.path.exists('env.npy') else np.zeros((14,200))
VO={1:10.7,2:14.0,3:17.4,4:22.0,5:38.6,6:50.6,7:61.8,8:67.6,9:73.6,10:92.9,11:97.6,12:107.6,13:112.6}
def lip(i,T,rest='flat',loud='talk',k=1.):
    f=int((T-VO[i])*12)*2
    a=float(ENV[i][f]) if 0<=f<ENV.shape[1] else 0
    return dict(mouth=loud,mo=cl(a*k)) if a>.13 else dict(mouth=rest)
def blink(td,ts,o=1.): return o*(0 if any(abs(td-x)<.05 for x in ts) else (.45 if any(abs(td-x)<.13 for x in ts) else 1))
def close(c,ch,x,y,z,v,e,flip,look,t,w=.6,bustf=True,blur=0,rot_=0):
    LS[0]=z**-.5 if z>1 else 1
    with at(c,x,y,z*(-1 if flip else 1),z,rot_): layer(c,lambda k:(bust if bustf else head)(k,ch,v,e,w,t),look,blur)
    LS[0]=1.
def footy(p): return max(cos(math.radians(p[k][0]))*BONE['th']+cos(math.radians(p[k][1]))*BONE['sh'] for k in('nl','fl'))+46
def fig(c,ch,x,yg,s,p,flip=False,look=NL,t=0,wind=.6,e={},weapon=None,air=0,rot_=0,ghost=None,alpha=1.,fire=0,blur=0,refl=0):
    """stand the pose on ground y (air lifts it)"""
    y=yg-(footy(p)*s if rot_==0 else 480*s)-air; z=s*abs(c.getTotalMatrix().getScaleX() or 1); LS[0]=1/max(.55,z)**.45 if z>0 else 1; R={}
    if refl:
        with at(c,x,2*yg-y+8*s,(-1 if flip else 1),-1,-rot_): layer(c,lambda k:R.update(figure(k,ch,p,t,wind,e,weapon,s,fire)),Look(tuple(m*.55 for m in look.mul),(0,.02,.06)),7,refl)
    with at(c,x,y,(-1 if flip else 1),1,rot_): layer(c,lambda k:R.update(figure(k,ch,p,t,wind,e,weapon,s,fire)),look,blur,alpha,ghost)
    LS[0]=1.; f=-1 if flip else 1
    def wpt(q): a,b=rot(q[0]*1.,q[1],math.radians(rot_)*(1)); a,b=rot(f*q[0],q[1],math.radians(rot_)); return x+a,y+b
    return dict(nh=wpt(R['nh']),fh=wpt(R['fh']),body=wpt((0,-150*s)),neck=wpt(R['neck']))
def tip(h,wa,s,L=430,flip=False): a=math.radians(wa); return h[0]+(-1 if flip else 1)*sin(a)*L*s,h[1]+cos(a)*L*s
STAND=P(torso=3,na=(-8,10),fa=(8,16),nl=(5,0),fl=(-8,-10)); STANDK=P(torso=-2,na=(-6,8),fa=(12,22),nl=(9,2),fl=(-9,-10),head=-4)
def runp(ph,lean=36,sw=(-72,-64)):
    a=52*sin(ph);b=-a; k=lambda q,ph:q+14-(18+58*max(0,cos(ph)))
    return P(torso=lean,na=(sw[0],sw[1]),fa=(sw[0]+16,sw[1]+18),nl=(a+14,k(a,ph)),fl=(b+14,k(b,ph+pi)),head=-22)
GUARD=P(torso=14,na=(52,96),fa=(66,100),nl=(-34,-46),fl=(48,-8),head=-6)
SL1=P(torso=26,na=(98,92),fa=(70,96),nl=(-46,-58),fl=(62,2),head=-8); SL2=P(torso=30,na=(20,-30),fa=(60,80),nl=(-38,-60),fl=(58,-4),head=-14); UPP=P(torso=-10,na=(150,168),fa=(130,150),nl=(-20,-60),fl=(40,-20),head=-4)
WIND=P(torso=-8,na=(-120,-150),fa=(80,110),nl=(-12,-34),fl=(36,-14)); LOW=P(torso=52,na=(-48,-70),fa=(50,20),nl=(-64,-88),fl=(84,-6),head=-38,ff=0)
BLOCK=P(torso=-8,na=(62,140),fa=(70,128),nl=(-28,-40),fl=(34,-2),no=1,fo=1); PALM=P(torso=22,na=(88,90),fa=(-40,10),nl=(-42,-54),fl=(56,2),no=1); DODGE=P(torso=-30,na=(-60,-20),fa=(40,70),nl=(-4,-40),fl=(50,20),no=1,fo=1,head=14)
KICK=P(torso=-24,na=(-70,-30),fa=(60,110),nl=(96,92),fl=(-10,-14),nf=-30,no=1); RISE=P(torso=-4,na=(-128,-160),fa=(128,160),nl=(16,6),fl=(-16,-14),no=1,fo=1,head=-12); FALL=P(torso=-20,na=(120,150),fa=(150,120),nl=(40,-10),fl=(10,-50),no=1,fo=1,head=20)
IAI=P(torso=34,na=(10,58),fa=(20,40),nl=(-52,-66),fl=(66,-12),head=-20,ff=0); SIT=P(torso=-14,na=(-34,-10),fa=(40,70),nl=(74,10),fl=(88,20),no=1,fo=1,head=-14); DOWN=P(torso=30,na=(24,8),fa=(40,30),nl=(-8,-86),fl=(78,-4),head=20,no=1)
def keyed(t,K,d=.13):
    p=K[0][1]
    for i,(tk,q) in enumerate(K[1:],1):
        if t>=tk-d: p=pmix(K[i-1][1],q,eo((t-tk+d)/d,2))
        else: break
    return p
def roof(c,x=1350,y=1010,z=.86,r=0,sh=(0,0),blur=0): 
    return cam(c,x,y,z,r,sh)
def drawroof(c,blur=0):
    c.drawImage(get('roof'),0,0,SO,skia.Paint(ImageFilter=skia.ImageFilters.Blur(blur,blur)) if blur else None)
def drawstreet(c,k='night',blur=0): c.drawImage(get('street_'+k),0,0,SO,skia.Paint(ImageFilter=skia.ImageFilters.Blur(blur,blur)) if blur else None)
def dim(c,a,cc=(4,8,26)): c.drawPaint(paint(cc,a))
def bgblur(c,name,x,y,z,b,r=0):
    k='%s_b%d'%(name,b)
    if k not in bg.MAKE:
        def mk(): s=surf(bg.BW,bg.BH);s.getCanvas().drawImage(get(name),0,0,SO,skia.Paint(ImageFilter=skia.ImageFilters.Blur(b,b)));return s.makeImageSnapshot()
        bg.MAKE[k]=mk
    with cam(c,x,y,z,r): c.drawImage(get(k),0,0,SO)
FN='/usr/share/fonts/opentype/noto/'
def font(sz,f='NotoSerifCJK-Bold.ttc',i=0): return skia.Font(skia.Typeface.MakeFromFile(FN+f,i),sz)
def text(c,s,x,y,sz,cc=WH,a=1.,f='NotoSerifCJK-Bold.ttc',center=True,out=0,oc=(0,0,0),blur=0,mode=None):
    F=font(sz,f);w=F.measureText(s);X=x-w/2 if center else x
    if out: c.drawString(s,X,y,F,paint(oc,a,stroke=out))
    c.drawString(s,X,y,F,paint(cc,a,blur,mode))
def grip(c,t,dr,ch=REN,fire=0):
    """close-up: hand on the hilt; dr = how far the blade is drawn"""
    # coat behind
    cel(c,path([(-2400,-1800,1),(2400,-1800,1),(2400,1800,1),(-2400,1800,1)]),ch['coat'],ch['coats'],[path([(-1100,-700),(-300,-700),(-120,0),(-420,700),(-1100,700)]),path([(300,-700),(420,-700),(520,100),(420,700),(340,700),(400,100)])],0)
    for a in(-700,-460,560,800): ink(c,[(a,-640),(a+70,-60),(a+20,640)],13)
    cel(c,path([(-1100,150,1),(1100,40,1),(1100,190,1),(-1100,310,1)]),ch['trim'],mix(ch['trim'],INK,.5),path([(-1100,240),(1100,130),(1100,200),(-1100,320)]),7)
    c.save();c.rotate(-24)
    cel(c,path([(-1500,-46,1),(-150,-50,1),(-150,56,1),(-1500,56,1)]),(44,34,60),(22,16,38),path([(-1500,12),(-150,12),(-150,60),(-1500,60)]),7); c.drawRect(skia.Rect(-250,-52,-190,58),paint(ch['acc']))
    if dr>2:
        b=path([(-150,-34,1),(-150+dr,-34,1),(-150+dr,40,1),(-150,40,1)]);
        if fire: c.drawPath(b,paint(OR,.9,40,PLUS))
        cel(c,b,mix((222,232,248),(255,236,170),fire),mix((112,134,180),(255,130,40),fire),path([(-160,8),(400,8),(400,60),(-160,60)]),5); ink(c,[(-150,-22),(-150+dr,-22)],7,WH,1,1,1)
    c.translate(dr,0)
    cel(c,path([(-156,-100),(-118,-104),(-112,100),(-152,104)]),(206,160,84),(130,90,60),off=(16,0),lw=6)
    cel(c,path([(-114,-40,1),(560,-36,1),(576,0),(560,44,1),(-114,46,1)]),(70,46,64),(36,24,46),path([(-114,12),(580,12),(580,60),(-114,60)]),6)
    for i in range(12):
        X=-90+i*56; c.drawPath(poly([(X,-38),(X+28,-38),(X+66,44),(X+38,44)]),paint((44,40,70)));c.drawPath(poly([(X+38,-38),(X+66,-38),(X+28,44),(X,44)]),paint((58,54,88)))
    # hand
    sk,ss=ch['skin'],ch['skins']
    cel(c,path([(120,-70),(330,-110),(520,-96),(760,-190,1),(900,60,1),(560,120),(300,130),(130,80)]),sk,ss,[path([(120,20),(330,40),(560,30),(900,-20),(900,200),(100,200)])],7)
    cel(c,path([(640,-190,1),(1200,-360,1),(1300,140,1),(690,120,1)]),ch['wrap'],ch['wraps'],path([(640,20),(1300,-80),(1300,200),(640,200)]),7); [ink(c,[(690+i*120,-206-i*36),(740+i*120,-60-i*30),(740+i*110,120-i*4)],6,mix(ch['wraps'],INK,.4),1,.5,.5) for i in range(5)]
    for i in range(4):
        X=96+i*92; j=6*sin(i*2); cel(c,path([(X,-60+j),(X+42,-84+j),(X+86,-62+j),(X+90,30),(X+74,86+j),(X+30,92+j),(X+2,50)]),sk,ss,path([(X-6,20),(X+40,34),(X+94,14),(X+94,110),(X-6,110)]),6); ink(c,[(X+20,-24+j),(X+46,-32+j),(X+70,-22+j)],5,mix(ss,INK,.4));
    cel(c,path([(60,-96),(110,-126),(300,-118),(330,-84),(300,-56),(130,-52),(72,-62)]),sk,ss,path([(60,-74),(330,-78),(330,-40),(60,-40)]),6); ink(c,[(86,-92),(110,-104),(130,-90)],5,mix(ss,INK,.4))
    c.restore()
S=[]
def shot(d):
    def w(fn): S.append((d,fn)); return fn
    return w
# ================= A. RAIN
@shot(4.5)
def s01(c,t,f,T,d,td):
    y=lerp(420,880,eio(t/3.2)); fl=[2.3,2.42,3.0]
    with cam(c,1350,y,1.0+.04*t):
        c.save();c.translate(0,-420+y*.35);c.drawImage(get('sky_night'),0,0);c.restore()
        c.drawImage(get('line_dark'),0,0)
        off=lambda x:2.42+.22*int(x/330)*.5
        for i in range(9):
            if t<off(i*330): c.save();c.clipRect(skia.Rect(i*300,0,i*300+300,BH_));c.drawImage(get('line_lit'),0,0);c.restore()
        if 2.25<t<2.9: bolt(c,(1500,-100),(1420,700),d//2+3,16 if t<2.5 else 8,(150,210,255),5,1-seg(t,2.5,2.9))
    rain(c,f,170)
    return dict(flash=.75*(1-seg(t,2.25,2.5)) if t>2.25 else 0,flashc=(210,235,255),fade=1-seg(t,0,.8),bloom=.8)
BH_=1700
@shot(2.5)
def s02(c,t,f,T,d,td):
    with cam(c,1350,700,1.25+.05*t): c.drawImage(get('sky_storm'),0,0)
    dim(c,.35)
    if t<.3 or .9<t<1.0: bolt(c,(300,-50),(700,1100),d,10,(150,210,255),4);bolt(c,(1700,-50),(1300,1100),d+50,10,(150,210,255),4)
    a=seg(t,.08,.2); k=1.12-.1*eo(t/1.2)
    with at(c,W/2,H/2,k):
        r=random.Random(3)
        for i in range(26): y=r.uniform(-120,120); ink(c,[(-820*eo(t/.25)+r.uniform(-80,80),y),(0,y+r.uniform(-14,14)),(820*eo(t/.25)+r.uniform(-80,80),y)],r.uniform(20,60),(8,8,18),.96)
        c.save();c.translate(*(shake(d,2)));text(c,'雷雨ノ果テ',0,70,210,CY,.8*a,blur=16,mode=PLUS);text(c,'雷雨ノ果テ',0,70,210,WH,a);c.restore()
        ink(c,[(-560*eo(seg(t,.2,.5)),118),(0,112),(560*eo(seg(t,.2,.5)),120)],12,(226,50,56),a)
        text(c,'RAIU NO HATE',0,180,40,(190,220,255),seg(t,.3,.6),'NotoSansCJK-Black.ttc')
    return dict(grade='storm',flash=.8*(1-seg(t,0,.2)),fade=seg(t,2.2,2.5),bloom=.7)
@shot(2.0)
def s03(c,t,f,T,d,td):
    # boot into a puddle, low angle
    bgblur(c,'roof',1500-20*t,1130,1.5,9)
    dim(c,.2); y0=850; tt=td-.55
    g=skia.GradientShader.MakeLinear([(0,y0-120),(0,H)],[col((60,110,170),.0),col((40,80,140),.8)]);c.drawRect(skia.Rect(0,y0-120,W,H),skia.Paint(Shader=g))
    raindrops(c,d,y0-60,40)
    for i in range(3):
        k=max(0,tt-.05*i)*1.6
        if 0<k<1: R=900*eo(k);c.drawOval(skia.Rect(960-R,y0+50-R*.16,960+R,y0+50+R*.16),paint((190,226,255),.8*(1-k),stroke=16*(1-k)+2))
    lift=-460*(1-ei(seg(td,.1,.55),2)); 
    def leg(k):
        with at(k,900,y0+lift,2.6,2.6,14*(1-seg(td,.1,.55))):
            LS[0]=.6
            cloth(k,(-150,-420),math.radians(70),420,220,td*5,REN['coat'],REN['coats'],5,taper=.9)
            cel(k,path([(-80,-520,1),(70,-520,1),(56,-150,1),(-60,-150,1)]),REN['pant'],REN['pants'],off=(46,-10),lw=5); ink(k,[(-50,-230),(0,-206),(48,-220)],7);ink(k,[(-46,-190),(4,-172),(44,-186)],6)
            cel(k,path([(-66,-170,1),(62,-170,1),(66,-60),(120,-22),(168,6),(170,36,1),(-70,36,1),(-72,-40)]),REN['boot'],mix(REN['boot'],INK,.6),path([(-90,-200),(-10,-200),(0,-60),(60,0),(180,24),(180,50),(-90,50)]),5)
            cel(k,path([(-72,20,1),(170,18,1),(172,40,1),(-74,40,1)]),(30,30,42),(14,14,26),off=(0,-8),lw=4); 
            for i in range(4): ink(k,[(8,-146+i*28),(56,-138+i*30)],5,(150,150,176),1,1,1)
            ink(k,[(-66,-120),(62,-118)],8,REN['trim'],1,1,1);LS[0]=1
    layer(c,leg,NL); splash(c,960,y0+90,tt,7,1.5,34)
    rain(c,f,90,L=150,a=.35,w=3)
    return dict(bloom=.6)
@shot(1.7)
def s04(c,t,f,T,d,td):
    with cam(c,1350,1020,.74+.03*t):
        drawroof(c); dim(c,.12)
        fig(c,KUR,1350,1080,.42,STANDK,True,SIL,td,.8,refl=.35)
        fig(c,REN,760+60*t,1330,.72,pmix(STAND,runp(td*5,4,(-14,6)),.35),False,NL,td,.9,weapon=None,refl=.4)
    rain(c,f,190,a=.45); raindrops(c,d,640,50)
    return dict(bloom=.6,flash=.5*(1-seg(t,0,.2)),flashc=(180,220,255))
@shot(3.1)
def s05(c,t,f,T,d,td):
    bgblur(c,'roof',1560+14*t,820,1.7,9); dim(c,.25)
    rain(c,f,60,L=70,a=.25)
    close(c,KUR,1130-10*t,500,1.62+.03*t,'q',dict(angry=.55,open=.78,**{'raise':0},**lip(1,T,'smirk')),True,NLL,td,.7)
    rain(c,f,60,L=190,a=.35,w=3.5,seed=9)
    return dict(bloom=.55)
@shot(3.4)
def s06(c,t,f,T,d,td):
    bgblur(c,'roof',900-14*t,840,1.7,9); dim(c,.25); rain(c,f,60,L=70,a=.25)
    close(c,REN,770+10*t,500,1.55+.04*t,'q',dict(angry=.85,open=blink(td,[1.55],.95),**lip(2,T)),False,NL,td,.8)
    rain(c,f,60,L=190,a=.35,w=3.5,seed=9)
    return dict(bloom=.55)
@shot(4.7)
def s07(c,t,f,T,d,td):
    k=eo(seg(td,.7,1.5)); 
    with cam(c,1350,760-30*t,1.18+.02*t,-3): c.drawImage(get('roof'),0,0)
    dim(c,.35)
    p=pmix(STANDK,P(torso=-5,na=(-6,8),fa=(70,168),nl=(9,2),fl=(-9,-10),head=-6,fo=1),k); pos={}
    c.save(); r=fig(c,KUR,1050,1610,1.72,p,True,BOLT if k>.8 else NLL,td,.7,dict(angry=.5,open=.8,**lip(3,T,'smirk')));c.restore()
    hx,hy=r['fh'];hy-=70
    if td>1.3:
        R=60+50*eo(seg(td,1.3,2.4)); glow(c,hx,hy,520+40*sin(d*2.3),CY,.65); 
        if d%5==0 or td<1.6: bolt(c,(hx+random.Random(d).uniform(-300,300),-60),(hx,hy),d,12)
        c.drawCircle(hx,hy,R*.5,paint(WH,.95,14)); arcs(c,hx,hy,R*2.1,d,7,7)
        for i in range(3): bolt(c,(hx,hy),(hx+cos(d*1.7+i*2.1)*420,hy+sin(d*1.7+i*2.1)*300),d*9+i,6)
    rain(c,f,120,L=130,a=.35)
    return dict(grade='storm',bloom=.75,flash=.35 if 1.3<td<1.42 else 0,flashc=(200,245,255))
@shot(3.1)
def s08(c,t,f,T,d,td):
    bgblur(c,'roof',1150,800-10*t,1.8,9); dim(c,.4)
    o=eo(seg(td,.55,.8)); z=2.0+.1*t
    close(c,REN,960,480,z,'f',dict(angry=1,open=.15 if o<.1 else .95*o,dark=1-.75*o,glow=.7*o,**lip(4,T)),False,NL,td,.45)
    if .55<td<1.1: glow(c,960-.0*z,500,700,(255,150,60),.16)
    rain(c,f,70,L=200,a=.35,w=3.5)
    return dict(bloom=.6)
@shot(2.0)
def s09(c,t,f,T,d,td):
    dr=150*back(seg(td,.75,.95),2.2)+30*t if td>.72 else 0
    def g(k):
        with at(k,820+8*t,560,1.12+.03*t,None,0): LS[0]=.8;grip(k,td,dr);LS[0]=1
    layer(c,g,NL)
    if .8<td<1.35:
        k=seg(td,.8,1.35);x=lerp(620,960,eo(k)); y=560-(x-620)*.45+70
        glow(c,x,y,300*(1-k),WH,.9); 
        for a in(0,90): 
            with at(c,x,y,1,1,a+20): ink(c,[(-420*(1-k),0),(0,0),(420*(1-k),0)],16*(1-k),WH)
    rain(c,f,90,L=210,a=.35,w=3.5)
    return dict(bloom=.6)
@shot(1.5)
def s10(c,t,f,T,d,td):
    k=eo(t/.18);j=eo(seg(t,.35,.53)); c.drawPaint(paint((4,6,18)))
    def strip(y0,y1,ch,flip,x,look,e,cc,sd):
        c.save();c.clipPath(poly([(0,y0),(W,y0-60),(W,y1-60),(0,y1)]),skia.ClipOp.kIntersect,True);c.drawPaint(paint(mix(cc,(0,0,20),.75)));hspeed(c,d+sd,34,cc,.4,-2)
        close(c,ch,x,(y0+y1)/2-150,4.6,'f',e,flip,look,td,.3,False);c.restore()
    strip(60,530,REN,False,lerp(-900,990+40*t,k),NL,dict(angry=1.1,open=.9,glow=.5),(255,120,60),0)
    if t>.35: strip(600,1070,KUR,True,lerp(2900,930-40*t,j),BOLT,dict(angry=.7,open=.85,glow=.7),(60,190,240),50)
    for y in(60,530,600,1070): c.drawLine(0,y,W,y-60,paint(WH,.9,stroke=5))
    return dict(bloom=.5,vig=False,flash=.5*(1-seg(t,0,.12))+(.5*(1-seg(t,.35,.47)) if t>.35 else 0))
@shot(1.5)
def s11(c,t,f,T,d,td):
    with cam(c,1350,1000,.8-.02*t):
        drawroof(c);
        if .1<t<.5: c.drawPaint(paint((120,190,255),.35))
        dim(c,.3 if not .1<t<.5 else 0)
        fig(c,REN,820,1290,.66,LOW if td>.6 else GUARD,False,SIL,td*.5,.5,weapon=('near',-60 if td>.6 else 120),refl=.45); fig(c,KUR,1880,1290,.66,STANDK,True,SIL,td*.5,.5,refl=.45)
        if .1<t<.6: bolt(c,(1350,-200),(1390,900),d//2,18,(170,220,255),6)
    rain(c,f,60 if t>.7 else 160,a=.4,L=60 if t>.7 else 90,stat=1 if t>.7 else None)
    return dict(bloom=.7,flash=.6*(1-seg(t,.1,.3)) if t>.1 else 0,flashc=(220,240,255))
# ================= B. FIRST FIGHT (30 s)
@shot(1.1)
def s12(c,t,f,T,d,td):
    with cam(c,900+900*t,1110,1.25,-2+3*t,shake(d,8)): drawroof(c)
    hspeed(c,d,60,(150,205,255),.5,-3,10)
    x=lerp(420,1080,eo(t/1.0,2));r=fig(c,REN,x,1010,1.05,runp(td*19),False,NL,td*2,1,dict(angry=1,mouth='grit'),('near',-96),ghost=[(-90,6,.25,(110,170,255)),(-46,3,.3,(110,170,255))])
    for i in range(3): splash(c,x-160-i*170,1010,(td*1.0+i*.17)%.5+.02,d//5+i,.6,14,dirx=-1)
    rain(c,f,100,ang=60,L=170,a=.4)
    return dict(bloom=.5,zoomblur=.03,zc=(1500,540))
@shot(.55)
def s13(c,t,f,T,d,td):
    bgblur(c,'roof',1700,850,1.9,9);dim(c,.3);hspeed(c,d,40,(150,205,255),.45,-10)
    close(c,KUR,1240,520,2.1,'q',dict(angry=.6,open=1,wide=.5,gaze=(.05,.0),mouth='flat'),True,NLL,td,.8)
    k=seg(t,.12,.4)
    if k>0: slash(c,900,1500,1250,-150,-40,k,(200,225,255),150,1,0,d)
    return dict(bloom=.5,chroma=6*k)
def bigarm(k,ch,a,e,h,z,op,near=True):
    q=lambda p:(p[0]/z,p[1]/z); k.save();k.scale(z,z);A,E_,H_=q(a),q(e),q(h);an=math.degrees(math.atan2(H_[0]-E_[0],H_[1]-E_[1]))
    # keep natural bone lengths: put the elbow and shoulder on the drawn directions
    d=math.hypot(H_[0]-E_[0],H_[1]-E_[1]);E_=(H_[0]-(H_[0]-E_[0])/d*BONE['fa'],H_[1]-(H_[1]-E_[1])/d*BONE['fa']);d=math.hypot(E_[0]-A[0],E_[1]-A[1]);A=(E_[0]-(E_[0]-A[0])/d*BONE['ua'],E_[1]-(E_[1]-A[1])/d*BONE['ua'])
    fist(k,ch,H_[0]+sin(math.radians(an))*8,H_[1]+cos(math.radians(an))*8,-an,1.,op);_ARM(k,ch,A,E_,H_,near);k.restore()
import chars; _ARM=chars._arm
def clash(c,t,d,td,z,fire,seed,ez,ek,street=None,dawn=False):
    if street: bgblur(c,'street_night',1350,760,1.6,9);dim(c,.35,(20,4,20) if fire else (4,8,26))
    else: bgblur(c,'roof',1350,780,1.6,9);dim(c,.3)
    a,b=(OR,CY); glow(c,W/2,430,900,a if fire else (120,170,255),.3);radial(c,W/2,430,d,60,(255,200,130) if fire else (170,215,255),620,.35)
    lr=Look((.86,.76,.9),(.05,.03,.06),(255,190,110),(9,0),.95) if fire else Look((.66,.8,1.06),(.03,.05,.09),(200,235,255),(9,0),.95)
    lk=Look((.7,.88,1.08),(.03,.06,.09),(255,210,150) if fire else (200,245,255),(-9,0),.95)
    s=shake(d,5)
    close(c,KUR,1500+s[0]-20*t,420,1.7*z,'s' if ek.get('v')=='s' else 'q',{k:v for k,v in ek.items() if k!='v'},True,lk,td,.9)
    close(c,REN,430-s[0]+20*t,480,1.7*z,'s' if ez.get('v')=='s' else 'q',{k:v for k,v in ez.items() if k!='v'},False,lr,td,.9)
    def bl(k):
        LS[0]=.5
        with at(k,760+s[0],980,3.0,None,14): blade(k,0,0,180,420,fire,td)
        with at(k,s[0],s[1],1): bigarm(k,KUR,(1720,1010),(1420,1010),(1120,640),3.0,1)
        with at(k,s[0],s[1],1): bigarm(k,REN,(330,1500),(520,1420),(730,1110),3.0,0)
        LS[0]=1
    layer(c,bl,Look((.85,.88,1.05),(.03,.04,.06),(255,240,220),(6,-4),.9))
    arcs(c,1010,470,280,d,7,9);sparks(c,985,455,(td*1.7)%.5+.04,seed+d//6,46,1500,(255,190,90));glow(c,985,470,190+40*sin(d*3),WH,.8)
@shot(.35)
def s14(c,t,f,T,d,td):
    clash(c,t,d,td,1.0,0,3,dict(mouth='grit',angry=1),dict(mouth='flat',angry=.7)); 
    return dict(ink_=dict(cx=985,cy=455,seed=d,inv=(f//2)%3==1,dens=150,hole=240))
@shot(1.8)
def s15(c,t,f,T,d,td):
    clash(c,t,d,td,1.0+.05*t,0,3,dict(mouth='grit',angry=1.1,open=.95,sweat=1),dict(mouth='smirk',angry=.6,open=.8))
    return dict(bloom=.7,chroma=5*(1-seg(t,0,.5)),zoomblur=.06*(1-seg(t,0,.3)),zc=(985,455),flash=.7*(1-seg(t,0,.15)))
def topdown(c,t,k,cc=(190,226,255)):
    # roof from above: slabs, torii shadow, two tiny figures, expanding ring
    c.drawPaint(paint((18,36,76)))
    with cam(c,0,0,1.0-.10*eo(t/2),18+5*t):
        im=get('sky_night');c.drawImageRect(im,skia.Rect(-1700,-1300,1700,1300),skia.SamplingOptions(skia.FilterMode.kLinear),paint(WH,.30))
        for i in range(-12,13): c.drawLine(i*140,-1500,i*140,1500,paint((8,18,46),.55,stroke=4));c.drawLine(-1700,i*140,1700,i*140,paint((8,18,46),.55,stroke=4))
        for a in(-1,1): c.drawLine(a*900,-1500,a*900,1500,paint((226,190,70),.5,stroke=10))
        for i in range(6):
            R=1300*eo(max(0,k-i*.05))*(1-.1*i); 
            if R>10: shock(c,0,0,R,k*.9,i+5,cc,1.,120)
@shot(1.8)
def s16(c,t,f,T,d,td):
    topdown(c,t,seg(t,.02,1.9)); glow(c,W/2,H/2,420,(150,220,255),.8)
    with at(c,W/2,H/2,1): fig(c,REN,-46,70,.17,GUARD,False,NL,td,.6,weapon=('near',100));fig(c,KUR,56,70,.17,BLOCK,True,NLL,td,.6)
    arcs(c,W/2,H/2-10,70,d,5,4);debris(c,W/2,H/2,td*1.0,4,26,.5,900,200,up=False)
    # torii beam in the foreground, out of focus
    c.saveLayer(None,skia.Paint(ImageFilter=skia.ImageFilters.Blur(9,9)))
    with at(c,1500-30*t,160,1,1,24): c.drawRect(skia.Rect(-1400,-60,900,40),paint((40,10,26)));c.drawRect(skia.Rect(-1200,140,700,190),paint((40,10,26)))
    c.restore(); rain(c,f,60,a=.3)
    return dict(bloom=.7,flash=.4*(1-seg(t,0,.12)))
def exchange(c,t,d,td,KR,KK,hits,wa,street,firea=0,x0=1040,x1=1500,z=1.0,g=1360,look=(NL,NLL),drift=60):
    h=[x for x in hits if x<=t]; last=t-h[-1] if h else 9; amp=26*(1-seg(last,0,.22)) if h else 0
    X=1350+drift*(t-1.2)
    CAMS=[(0,985,.94,0),(-150,820,1.55,-5),(60,1010,1.08,5),(170,800,1.65,4),(0,1090,1.25,-8),(-60,960,1.0,3),(120,860,1.45,-4),(-190,800,1.7,6),(0,985,.9,0),(80,1040,1.2,8),(0,840,1.5,-3)]
    nn=len(h); prev=CAMS[max(0,nn-1)%11]; now=CAMS[nn%11] if last>.16 else CAMS[max(0,nn-1)%11]
    if nn and last<=.16: now=CAMS[(nn-1)%11]
    cx,cy_,cz,cr=now; mir=street and nn in(3,4,5,8,9)
    if mir: c.translate(W,0);c.scale(-1,1)
    with cam(c,X+cx,cy_,z*cz*(1+.05*(1-seg(last,0,.3))+.03*sin(t*2)),cr+1.4*sin(t*1.7),shake(d,amp)):
        (drawstreet if street else drawroof)(c); dim(c,.14)
        dx=drift*1.0*t; pr=keyed(t,KR);pk=keyed(t,KK);w=wa[0][1]
        for i in range(1,len(wa)):
            if t>=wa[i][0]-.13: w=lerp(wa[i-1][1],wa[i][1],eo((t-wa[i][0]+.13)/.13,2))
        A=fig(c,REN,x0+dx+30*sin(t*5),g,.92,pr,False,look[0],td*1.6,.9,dict(angry=1,mouth='grit' if last<.25 else 'flat'),('near',w),refl=.35,fire=firea,ghost=[(-50,10,.22,(255,150,80) if firea else (110,170,255))] if last<.13 else None)
        B=fig(c,KUR,x1+dx+26*sin(t*4+1),g,.92,pk,True,look[1],td*1.6,.9,dict(angry=.6,open=.85,mouth='grin' if last<.3 else 'smirk'),refl=.35,ghost=[(50,6,.22,(90,220,255))] if last<.13 else None)
        for i,hh in enumerate(hits):
            u=t-hh
            if 0<=u<.5:
                px,py=(x0+x1)/2+dx+[0,30,-20,40,0,10][i%6],g-560+[0,-90,130,-30,60,-60][i%6]
                sparks(c,px,py,u+.02,i+7,44,1300,(255,190,90));arcs(c,px,py,170*(1+u),d,5,7,CY)
                if u<.17: glow(c,px,py,250,WH,.85*(1-u/.17)); shock(c,px,py,120+900*u,u/.24 if u<.24 else 1,i,(220,240,255),.9,50)
            v=t-hh+.08
            if 0<=v<.3: slash(c,x0+dx+80,g-520,470,*[(-100,60),(70,-90),(-150,20),(100,-60),(-120,70),(60,-100)][i%6],v/.3,OR if firea else (190,220,255),110,.8,0,i)
            if 0<=u<.6: splash(c,x0+dx-60,g,u,i+3,.8,12,dirx=-.5);splash(c,x1+dx+60,g,u,i+30,.8,12,dirx=.5)
        if firea:
            tx=tip(A['nh'],w,.92); 
            bladefire(c,A['nh'],tx,td,d,150)
    return amp,last
@shot(3.0)
def s17(c,t,f,T,d,td):
    H_=[.42,.86,1.3,1.78,2.35]
    amp,l=exchange(c,t,d,td,[(0,GUARD),(.42,SL1),(.7,WIND),(.86,SL2),(1.1,GUARD),(1.3,UPP),(1.6,WIND),(1.78,SL1),(2.1,LOW),(2.35,UPP)],[(0,STANDK),(.42,BLOCK),(.7,DODGE),(.86,BLOCK),(1.1,WIND),(1.3,PALM),(1.6,DODGE),(1.78,BLOCK),(2.1,STANDK),(2.35,PALM)],H_,[(0,120),(.42,95),(.7,190),(.86,30),(1.1,120),(1.3,165),(1.6,215),(1.78,95),(2.1,-60),(2.35,160)],False)
    rain(c,f,120,ang=20,L=120)
    if l<.045: return dict(ink_=dict(cx=960,cy=470,seed=d,inv=len([x for x in H_ if x<=t])%2==0,dens=110,hole=330))
    return dict(bloom=.6,chroma=4*(1-seg(l,0,.2)))
@shot(3.2)
def s18(c,t,f,T,d,td):
    bgblur(c,'roof',1500,800,1.8+.05*t,9);dim(c,.32);radial(c,1000,420,d,34,(120,200,255),760,.22)
    s=shake(d,3 if t<2.3 else 9)
    e=dict(angry=.6,open=.8,**lip(5,T,'smirk','grin' if T-VO[5]>2.2 else 'talk'))
    if t>2.25: e.update(wide=.4,glow=.8,open=1)
    close(c,KUR,1130+s[0],500+s[1],1.75+.05*t+(.25*eo(seg(t,2.25,2.4))),'q',e,True,BOLT,td,.8)
    def bl(k):
        LS[0]=.5
        with at(k,-260+s[0],930,2.6,None,2*sin(t)): blade(k,0,0,107,430,0,td)
        bigarm(k,KUR,(1250,1500),(1180,1080),(800+s[0],740+s[1]),2.9,1);LS[0]=1
    layer(c,bl,BOLT); arcs(c,720,690,230,d,6,8);sparks(c,700,680,(td*1.3)%.45,d//6,26,900)
    return dict(bloom=.65,grade='storm')
@shot(1.2)
def s19(c,t,f,T,d,td):
    k=seg(t,.22,.36); 
    with cam(c,1350+300*ei(k),950,1.04,-4,shake(d,24*(1-seg(t,.25,.7)) if t>.22 else 0)):
        drawroof(c);dim(c,.18)
        fig(c,KUR,1560,1360,1.0,keyed(t,[(0,DODGE),(.24,KICK)]),True,BOLT,td*2,1,dict(angry=.8,mouth='grin'),refl=.3)
        x=1090-1500*eo(seg(t,.24,1.1),2);fig(c,REN,x,1360,1.0,pmix(GUARD,FALL,k),False,NL,td*2,1,dict(angry=1,open=.5 if k>.5 else 1,mouth='grit'),('near',120),air=130*sin(seg(t,.24,.9)*pi),rot_=-26*k,ghost=[(90,-10,.25,(110,170,255))] if t>.24 else None)
        if t>.24:
            u=t-.24;px,py=1180,880;shock(c,px,py,100+1500*u,min(1,u*1.6),3,(200,240,255),.9,110);arcs(c,px,py,260*(1+u),d,6,8);sparks(c,px,py,u,8,60,1700,CY)
    if t>.24: hspeed(c,d,50,(180,220,255),.5,0,10)
    rain(c,f,90)
    if .24<=t<.40: return dict(ink_=dict(cx=700,cy=430,seed=d,inv=(f//2)%2==1,dens=170,hole=260))
    return dict(bloom=.6,chroma=8*(1-seg(t,.3,.8)) if t>.3 else 0)
@shot(1.9)
def s20(c,t,f,T,d,td):
    k=eo(t/1.3,3); X=lerp(1500,820,k)
    with cam(c,X+240,1120,1.12+.05*t,1.5,shake(d,10*(1-seg(t,0,1)))):
        drawroof(c);dim(c,.18)
        p=pmix(LOW,P(torso=60,na=(-60,-84),fa=(38,10),nl=(-70,-90),fl=(88,-8),head=-46,ff=0),k)
        for i in range(7):
            u=t-i*.13
            if 0<u<.6: xx=lerp(1500,820,eo(i*.13/1.3,3)); splash(c,xx+130,1400,u,i,1.0*(1-i*.09),20,dirx=1.6)
        fig(c,REN,X,1400,1.05,p,False,NL,td,1-.6*k,dict(angry=1,open=.9,mouth='grit',sweat=1),('near',-74),refl=.4)
        c.drawLine(X+260,1400,1900,1400,paint((200,230,255),.5*(1-k*.5),stroke=8))
    rain(c,f,140)
    return dict(bloom=.55)
@shot(2.0)
def s21(c,t,f,T,d,td):
    k=eo(t/1.2,2); 
    with cam(c,1350,700-60*t,1.05,4-3*t): c.drawImage(get('sky_storm'),0,0)
    fl=.45<t<.75 or .85<t<.95
    if fl: c.drawPaint(paint((150,215,255),.6)); bolt(c,(1500,-80),(1100,1160),d,20,(190,230,255),7)
    x,y=lerp(560,980,k),lerp(1500,760,k)
    p=pmix(P(torso=30,na=(-90,-130),fa=(-60,-110),nl=(-50,-80),fl=(20,-30),head=-20),P(torso=-22,na=(172,196),fa=(158,186),nl=(-30,-110),fl=(62,-50),head=8),eo(seg(t,.3,.8)))
    fig(c,REN,x,y+380,1.0,p,False,BLACK if fl else SIL,td*1.6,1,dict(angry=1,mouth='shout',mo=1),('near',lerp(-60,212,eo(seg(t,.3,.8)))),rot_=1)
    rain(c,f,120,ang=-5,L=150)
    if t>1.7: hspeed(c,d,60,(200,225,255),.6,70,12)
    return dict(grade='storm',bloom=.7,flash=.5 if .45<t<.5 or .85<t<.9 else 0,flashc=(225,245,255))
@shot(2.0)
def s22(c,t,f,T,d,td):
    H_=[.15,.5,.85,1.2,1.5]; n=sum(h<=t for h in H_); last=t-H_[n-1] if n else 1
    with cam(c,1350,950,1.0,[0,-6,5,-4,7,-8][n],shake(d,16*(1-seg(last,0,.2)))):
        drawroof(c);dim(c,.25)
        xs=[1600,1500,1720,1440,1660,1560]; a,b=xs[max(0,n-1)],xs[n]; X=lerp(a,b,eo(last/.16)) if n else 1600
        P2=[STANDK,DODGE,P(torso=30,na=(-50,-20),fa=(60,100),nl=(-30,-70),fl=(70,-20),no=1,fo=1),DODGE,BLOCK,DODGE]
        G=[(int((a-b)*j*.33),0,.28-.06*j,(90,220,255)) for j in(1,2,3)] if last<.2 else None
        fig(c,KUR,X,1370,.95,P2[n],n%2==0,BOLT,td*2,1,dict(angry=.6,open=.9,mouth='smirk'),refl=.3,ghost=G)
        fig(c,REN,xs[n]-420 if n%2 else xs[n]-380,1370,.95,[WIND,SL1,SL2,UPP,SL1,SL2][n],False,NL,td*2,1,dict(angry=1,mouth='shout',mo=.8),('near',[200,95,20,165,95,10][n]),refl=.3)
        for i,h in enumerate(H_):
            u=t-h
            if 0<=u<.38: slash(c,xs[i+1]-240,900,560,*[(-120,70),(80,-110),(-160,30),(110,-70),(-130,80)][i],u/.38,(190,222,255),150,.72,[0,20,-25,10,-10][i],i); debris(c,xs[i+1]+60,1330,u,i,10,.6,700)
    rain(c,f,120,ang=25)
    if last<.042 and n in(3,5): return dict(ink_=dict(cx=960,cy=500,seed=n,inv=n==5,dens=90,hole=420))
    return dict(bloom=.6,chroma=5*(1-seg(last,0,.15)))
@shot(1.6)
def s23(c,t,f,T,d,td):
    # lightning gathers in the fist
    c.drawPaint(paint((6,12,34)));bgblur(c,'roof',1700,760,2.1,9);dim(c,.5);k=eo(t/1.1); s=shake(d,4+10*t)
    glow(c,980,520,900,CY,.35+.35*k);radial(c,980,520,d,int(50*k)+8,(140,230,255),560-120*k,.4)
    def g(q):
        LS[0]=.42
        bigarm(q,KUR,(1500,-1200),(1120+s[0],-500),(985+s[0],430+s[1]),5.6,1 if t<.5 else 0);LS[0]=1
    layer(c,g,BOLT)
    for i in range(3+int(5*k)):
        r=random.Random(d*13+i);a=r.uniform(0,6.28);bolt(c,(980+cos(a)*1200,520+sin(a)*800),(980+cos(a)*90,540+sin(a)*90),r.random(),5+8*k)
    arcs(c,980,540,300,d,9,9); 
    return dict(grade='storm',bloom=.8,flash=.8*seg(t,1.45,1.6),flashc=(210,250,255))
@shot(2.6)
def s24(c,t,f,T,d,td):
    with cam(c,1350,620,1.1+.05*t,-4,shake(d,4+8*t)): c.drawImage(get('sky_storm'),0,0)
    with cam(c,1350,700,1.0): 
        c.save();c.translate(1350,1500);c.scale(1.7,1.7);c.restore()
    e=dict(angry=1.1,open=1,wide=.35,glow=1,**lip(6,T,'grin','shout'))
    r=fig(c,KUR,1000,1900,1.62+.06*t,keyed(td,[(0,WIND),(.35,RISE)],.3),True,BOLT,td*1.4,.35+.2*sin(td*4),e)
    for h in('nh','fh'):
        x,y=r[h];glow(c,x,y,460,CY,.7);bolt(c,(x+random.Random(d).uniform(-240,240),-80),(x,y),d+len(h)*(1 if h=='nh' else 7),13);arcs(c,x,y,150,d+(h=='fh')*3,6,7)
    if t>1.2: bolt(c,r['nh'],r['fh'],d*3,15,CY,4)
    rain(c,f,100,L=140)
    return dict(grade='storm',bloom=.75,flash=.25 if d%7==0 else 0,flashc=(200,245,255))
@shot(.9)
def s25(c,t,f,T,d,td):
    with cam(c,1350,1000,.95,0,shake(d,30)):
        drawroof(c);dim(c,.3);fig(c,REN,1350,1330,.8,BLOCK,False,Look((.3,.5,.7),(.1,.2,.25),(230,255,255),(0,-12),1.),td,.8,dict(angry=1,open=1,wide=.8,mouth='shout',mo=1),('near',100))
    c.drawRect(skia.Rect(960-260,0,960+260,H),paint(CY,.55,90,PLUS));c.drawRect(skia.Rect(960-110,0,960+110,H),paint(WH,.95,30))
    for i in range(6): bolt(c,(960+random.Random(d+i).uniform(-420,420),-60),(960+random.Random(d*3+i).uniform(-160,160),820),d*7+i,20)
    if t<.5: return dict(ink_=dict(cx=960,cy=720,seed=d,inv=(f//3)%2==0,dens=210,hole=220))
    return dict(grade='storm',bloom=.9,flash=seg(t,.5,.9)*1.0)
@shot(1.9)
def s26(c,t,f,T,d,td):
    u=td*1.0; 
    with cam(c,1350,900,.72+.02*t,1.5*sin(t*3),shake(d,22*(1-seg(t,0,1.5)))):
        drawroof(c);dim(c,.15); 
        shock(c,1350,1200,200+2300*eo(t/1.6),seg(t,0,1.7),2,(190,240,255),.25,160)
        for i in range(5): smoke(c,1350+(i-2)*340,1260,max(0,u-.04*abs(i-2)),i+3,2.0,30,(96,140,196),(40,66,120),1.4,1.5,2.4)
        debris(c,1350,1220,u,9,60,1.7,1900,2000)
        for j,(a,b) in enumerate([(-1,-60),(1,50)]): # torii legs flying
            with at(c,1350+a*900*u,700-1500*u+1500*u*u,1.1,1.1,b*u*4): cel(c,path([(-20,250,1),(-17,-270,1),(17,-270,1),(20,250,1)]),(110,34,48),(60,16,36),off=(14,0),lw=4)
        with at(c,1350,430-900*u+1200*u*u,1.1,1.1,60*u): cel(c,path([(-310,-20,1),(0,20),(310,-20,1),(300,40,1),(0,76),(-300,40,1)]),(110,34,48),(60,16,36),off=(0,-26),lw=4)
        for i in range(4): bolt(c,(1350+random.Random(d+i).uniform(-900,900),1240),(1350+random.Random(d*2+i).uniform(-1100,1100),700),d*5+i,9)
        x,y=1350-1500*eo(t/1.9,1.5),900-520*sin(cl(t/1.9)*pi*.8)
        fig(c,REN,x,y+300,.6,FALL,False,NL,td*2,1,dict(open=.1,mouth='grit'),('near',130),rot_=-200*t)
    rain(c,f,60)
    return dict(grade='storm',bloom=.8,flash=1-seg(t,0,.35),flashc=(225,250,255))
@shot(1.9)
def s27(c,t,f,T,d,td):
    # over the edge: looking up the tower
    with cam(c,1350,600,1.0,0): c.drawImage(get('sky_storm'),0,0)
    tw=lambda x,y:(960+(x)*(.18+.82*(y/1080)),y)
    c.drawPath(poly([tw(-760,-10),tw(760,-10),tw(980,1090),tw(-980,1090)]),paint((20,38,78)))
    for j in range(26):
        y=1080*((j+ (t*1.2)%1)/26)**1.7; 
        for i in range(-8,8):
            r=random.Random(i*31+int(j-t*1.2//1)); a=tw(i*110+10,y);b=tw(i*110+98,y);h=12+y*.05; c.drawRect(skia.Rect(a[0],y,b[0],y+h),paint(mix((40,72,126),(96,160,214),r.random()*.8)))
        c.drawLine(*tw(-880,y-3),*tw(880,y-3),paint((10,20,48),stroke=3))
    glow(c,960,10,700,CY,.6); smoke(c,960,40,.3+td*.5,3,1.5,14,(120,170,220),(50,80,140),1.6,.4,2.4)
    k=ei(t/1.9,1.6); debris(c,960,60,td*.8,5,34,.5+t,500,900,up=False)
    fig(c,REN,960+40*sin(t*2),lerp(180,900,k),lerp(.12,.95,k),FALL,False,NL,td*2,1,dict(open=.05,mouth='flat'),None,rot_=-160+50*t)
    rain(c,f,120,ang=2,L=140)
    return dict(grade='storm',bloom=.6,fade=seg(t,1.75,1.9))
# ================= C. THE FALL (58 s)
def tower(c,t,v,z=1.,blur=1,dk=.25):
    im=get('facade');y=-(t*v)%1600
    for k in(-1,0,1): c.drawImage(im,0,y+k*1600 if False else (y+(k-0)*1600)-0,SO,skia.Paint(ImageFilter=skia.ImageFilters.Blur(0.1,blur)) if blur>1 else None)
    dim(c,dk)
@shot(3.7)
def s28(c,t,f,T,d,td):
    c.save();c.translate(W/2,H/2);c.rotate(-7);c.scale(1.18,1.18);c.translate(-W/2,-H/2);tower(c,t,1500,blur=26);
    # his reflection in the glass
    fig(c,REN,1230,900+20*sin(t),.74,FALL,True,SIL,td,1,dict(open=0),None,rot_=170,alpha=.3,blur=3);c.restore()
    r=random.Random(d)
    for _ in range(40): x=r.uniform(0,W);y=r.uniform(-300,H);L=r.uniform(200,700);c.drawLine(x,y,x+20,y+L,paint((170,214,255),.22,stroke=r.uniform(1,4)))
    p=pmix(FALL,P(torso=-26,na=(140,165),fa=(165,140),nl=(30,-24),fl=(4,-60),no=1,fo=1,head=26),.5+.5*sin(td*2))
    fig(c,REN,860+10*sin(t*1.3),800+24*sin(t*1.1),.92,p,False,NL,td*1.5,1,dict(open=0,mouth='flat',angry=.2),None,rot_=168+4*sin(t))
    # sword falls beside him
    def sw(k):
        with at(k,1420,500+30*sin(t*1.4),1.15,None,30+9*t): blade(k,0,0,20,430,0,td)
    layer(c,sw,NL); rain(c,f,70,ang=-3,L=60,a=.5,stat=1)
    return dict(bloom=.5,fade=1-seg(t,0,.3))
@shot(3.8)
def s29(c,t,f,T,d,td):
    c.save();c.translate(W/2,H/2);c.rotate(-7);c.scale(1.6,1.6);c.translate(-W/2,-H/2);tower(c,t,900,blur=34,dk=.42);c.restore()
    e=dict(open=0,angry=.15,**lip(7,T,'flat','talk',1.6))
    close(c,REN,800,470,2.15+.07*t,'q',e,False,NL,td*.6,.5+.1*sin(td*2),rot_=-58)
    r=random.Random(4) # weightless drops
    for i in range(46):
        x=r.uniform(0,W);y=(r.uniform(0,H)-t*r.uniform(10,60))%H;q=r.uniform(3,13);c.drawOval(skia.Rect(x-q,y-q,x+q,y+q),paint((120,180,235),.75));c.drawCircle(x-q*.3,y-q*.35,q*.32,paint(WH));c.drawOval(skia.Rect(x-q,y-q,x+q,y+q),paint((20,40,90),stroke=2))
    return dict(bloom=.55)
@shot(2.1)
def s30(c,t,f,T,d,td):
    c.drawPaint(paint((10,14,36))); o=0 if td<.5 else eo(seg(td,.5,.62)); z=5.6+.3*t+(.5*eo(seg(td,.5,.6)))
    lk=pmix_look(NL,FIRE,seg(td,.55,.9))
    s=shake(d,10*(1-seg(td,.5,.9)) if td>.5 else 0)
    close(c,REN,760+s[0],380+s[1],z,'q',dict(open=o,angry=1,wide=.3*o,glow=1.3*o,gaze=(.02,0)),False,lk,td,.3,False)
    if td>.5:
        k=seg(td,.5,2.1); glow(c,820,500,900,OR,.55*eo(k*4)); embers(c,td,2,int(80*k)+10)
        flame(c,860,1240,2400,360*eo(k*2),td,d); 
    return dict(bloom=.7,grade='fire' if td>.6 else 'night',flash=.6*(1-seg(t,.5,.7)) if t>.5 else 0,flashc=(255,220,170))
def pmix_look(a,b,t):
    m=lambda x,y:tuple(lerp(i,j,t) for i,j in zip(x,y)); return Look(m(a.mul,b.mul),m(a.add,b.add),m(a.rim,b.rim),m(a.rd,b.rd),lerp(a.ra,b.ra,t),m(a.grad,b.grad),lerp(a.ga,b.ga,t))
@shot(2.9)
def s31(c,t,f,T,d,td):
    if t<.55: # hand catches the hilt
        def g(k):
            with at(k,960,540,1.25,None,60): LS[0]=.8;c2=lerp(500,0,eo(t/.2)); grip(k,td,260,REN,1 if t>.3 else 0);LS[0]=1
        layer(c,g,FIRE if t>.3 else NL); 
        if t>.3: flame(c,960,1200,2600,900*eo((t-.3)/.2),td,d,a=.55)
        return dict(grade='fire' if t>.3 else 'night',bloom=.7,flash=.7*(1-seg(t,.3,.45)) if t>.3 else 0,flashc=(255,230,180))
    c.save();c.translate(W/2,H/2);c.rotate(-7);c.scale(1.18,1.18);c.translate(-W/2,-H/2);tower(c,t,2200,blur=40,dk=.1);c.restore();c.drawPaint(paint((255,110,40),.22,0,PLUS))
    u=t-.55;k=eo(u/.35)
    for i in range(5): flame(c,960+(i-2)*170,1130,420,(560+300*(2-abs(i-2)))*k,td,i+d*7,a=.95)
    e=dict(angry=1.2,open=1,glow=1,wide=.3,**lip(8,T,'grit','shout'))
    p=P(torso=8,na=(66,112),fa=(-60,-40),nl=(30,-40),fl=(70,-10),head=-8)
    r=fig(c,REN,800,1400,1.32+.06*u,p,False,FIRE,td*2,.25,e,('near',142),fire=1)
    a=r['nh'];b=tip(a,142,1.38)
    bladefire(c,a,b,td,d,260,.9,(-.8,-.6))
    embers(c,td,3,90,up=700);radial(c,960,480,d,40,(255,210,140),760,.3)
    return dict(grade='fire',bloom=.8,chroma=4,flash=.8*(1-seg(u,0,.15)),flashc=(255,236,190))
@shot(1.5)
def s32(c,t,f,T,d,td):
    with cam(c,1350,900,.9): c.drawImage(get('street_night'),0,0);dim(c,.2)
    k=ei(t/1.05,1.7); x,y=lerp(700,960,k),lerp(-200,860,k)
    if t<1.05:
        for i in range(16):
            q=max(0,k-.03*i);X,Y=lerp(700,960,q),lerp(-200,860,q);flame(c,X,Y+60,190*(1-i/20),260,td,i+d*3,a=1-i/18,lean=-.3)
        glow(c,x,y,700,OR,.9);c.drawCircle(x,y,46,paint(WH,1,12)); glow(c,960,960,900*k,OR,.6,.3)
    else:
        u=t-1.05; c.drawPaint(paint((255,240,200),1-u/.8)); 
        for i in range(9): flame(c,960+(i-4)*190,900,360,900*eo(u/.25)*(1-abs(i-4)/6),td,i+d*3)
        shock(c,960,900,200+2600*u,u/.6,4,(255,220,160),.25,150);debris(c,960,880,u,4,50,1.2,1700,1600,(150,90,90),(60,30,50))
    embers(c,td,8,50)
    return dict(grade='fire',bloom=.85,flash=.9*(1-seg(t,1.05,1.3)) if t>1.05 else 0,flashc=(255,240,210),zoomblur=.05 if t>1.05 else 0,zc=(960,880))
# ================= D. FLOODED STREET (72 s)
def street(c,x=1350,y=900,z=.95,r=0,sh=(0,0)): return cam(c,x,y,z,r,sh)
@shot(1.6)
def s33(c,t,f,T,d,td):
    with street(c,1350,900,.95+.05*t,0,shake(d,18*(1-seg(t,0,.8)))):
        drawstreet(c);dim(c,.12);c.drawPaint(paint((255,110,40),.12,0,PLUS))
        shock(c,1350,1290,300+2200*eo(t/1.4),seg(t,0,1.5),3,(255,214,160),.24,170)
        for i in range(7): flame(c,1350+(i-3)*330,1300,300,(330+90*sin(i*2))*(1-.35*seg(t,.8,1.6)),td,i+d*3,a=.95)
        r=fig(c,REN,1350,1330,1.0,pmix(LOW,GUARD,eo(seg(td,.7,1.1))),False,FIRE,td*1.4,.5,dict(angry=1.1,glow=1,mouth='grit'),('near',lerp(-74,60,eo(seg(td,.7,1.1)))),fire=1,refl=.5)
        for i in range(4): splash(c,1350+(i-1.5)*420,1330,td-.03*i,i,1.6,26,(255,226,190))
        for i in range(3): flame(c,1000+i*340,1430,260,240,td,i+d*5,a=.8)
    embers(c,td,3,80);
    return dict(grade='fire',bloom=.8,flash=.8*(1-seg(t,0,.3)),flashc=(255,236,200))
@shot(3.5)
def s34(c,t,f,T,d,td):
    with cam(c,1350,560,1.3+.03*t,3): c.drawImage(get('street_night'),0,0)
    dim(c,.3);
    if d%9<2: bolt(c,(300,-60),(500,900),d,10);bolt(c,(1650,-60),(1500,800),d+9,10)
    l=lip(9,T,'grin','grin' if T-VO[9]<1.0 else 'shout')
    close(c,KUR,960,520+(-14*abs(sin(td*9)) if T-VO[9]<1.0 else 0),1.72+.09*t,'f',dict(angry=.9,open=.95,wide=.45,glow=1,**l),False,BOLT,td,.65,rot_=-5+1.5*t)
    arcs(c,960,900,700,d,6,8);glow(c,1700,1000,700,OR,.35);embers(c,td,5,26);rain(c,f,60,L=140)
    return dict(grade='storm',bloom=.75)
@shot(1.9)
def s35(c,t,f,T,d,td):
    # split diagonal: both sprint
    def half(ch,pathp,look,flip,wc,seed,fire):
        c.save();c.clipPath(poly(pathp),skia.ClipOp.kIntersect,True)
        with cam(c,(1000+1000*t) if not flip else 1700-1000*t,1090 if not flip else 1040,1.35,0): drawstreet(c)
        c.drawPaint(paint(wc,.16,0,PLUS));hspeed(c,d+seed,46,wc,.5,-8 if not flip else -8,10);c.restore()
    k=eo(t/.2)
    A=[(0,0),(1180,0),(740,H),(0,H)];B=[(1200,0),(W,0),(W,H),(760,H)]
    half(REN,A,FIRE,False,(255,150,80),0,1);half(KUR,B,BOLT,True,(90,210,255),40,0)
    c.save();c.clipPath(poly(A),skia.ClipOp.kIntersect,True);x=lerp(-300,430+60*t,k)
    r=fig(c,REN,x,1120,1.22,runp(td*21),False,FIRE,td*2,1,dict(angry=1.1,glow=1,mouth='shout',mo=.8),('near',-100),fire=1)
    a=r['nh'];b=tip(a,-100,1.2)
    bladefire(c,a,b,td,d,190,1.,(-.6,-.8))
    for i in range(2): splash(c,x-200-i*220,1100,(td+i*.2)%.45+.03,d//5+i,.9,16,(255,220,180),-1)
    c.restore();c.save();c.clipPath(poly(B),skia.ClipOp.kIntersect,True);x=lerp(2300,1500-60*t,k)
    r=fig(c,KUR,x,1120,1.22,runp(td*21+1,40),True,BOLT,td*2,1,dict(angry=.8,glow=1,mouth='grin'))
    for i in range(5): bolt(c,(x+100+i*90,1100),(x+420+i*120,700+random.Random(d+i).uniform(-200,300)),d*5+i,8)
    c.restore();c.drawPath(poly([(1176,0),(1204,0),(764,H),(736,H)]),paint(WH))
    return dict(grade='flat',bloom=.7,vig=False,flash=.5*(1-seg(t,0,.12))+seg(t,1.8,1.9))
@shot(4.6)
def s36(c,t,f,T,d,td):
    H_=[.2,.55,.9,1.25,1.75,2.1,2.45,2.95,3.3,3.75,4.15]
    seqR=[SL1,WIND,SL2,GUARD,UPP,WIND,SL1,LOW,UPP,SL2,SL1];seqK=[BLOCK,DODGE,PALM,BLOCK,KICK,BLOCK,PALM,DODGE,BLOCK,PALM,BLOCK];wa=[95,200,20,115,165,205,95,-60,160,25,95]
    amp,l=exchange(c,t,d,td,[(0,runp(1))]+[(h,p) for h,p in zip(H_,seqR)],[(0,runp(2))]+[(h,p) for h,p in zip(H_,seqK)],H_,[(0,-90)]+list(zip(H_,wa)),True,1,1030,1510,1.05+.03*t,1390,(FIRE,BOLT),40)
    c.resetMatrix();glow(c,300,900,900,OR,.2);glow(c,1650,900,900,CY,.18);embers(c,td,4,40);rain(c,f,60,ang=20)
    n=len([x for x in H_ if x<=t])
    if l<.045 and n in(1,4,7,9,11): return dict(ink_=dict(cx=960,cy=470,seed=n*7,inv=n in(4,9),dens=130,hole=320,accent=None))
    return dict(grade='flat' if n%2 else 'storm',bloom=.75,chroma=6*(1-seg(l,0,.2)),zoomblur=.04*(1-seg(l,0,.12)),zc=(960,470))
@shot(2.3)
def s37(c,t,f,T,d,td):
    # two trails of light ricochet up between the towers
    with cam(c,1350,lerp(900,630,eio(t/2.2)),.92+.05*t,3*sin(t)): drawstreet(c);dim(c,.25)
    r=random.Random(9);pts=[(620,1120)]
    for i in range(7): pts.append((960+(-1)**i*(640-i*36)*r.uniform(.85,1.05),1000-i*150-r.uniform(0,30)))
    def trail(P0,cc,o,w):
        n=len(P0)-1;u=cl((t-o)/1.75)*n;q=[P0[0]]
        for i in range(n):
            if u>i: k=min(1,u-i);q.append((lerp(P0[i][0],P0[i+1][0],eo(k,1.5)),lerp(P0[i][1],P0[i+1][1],eo(k,1.5))))
        for i in range(len(q)-1):
            a=cl(1-(len(q)-2-i)*.15);
            if a>0: ink(c,[q[i],((q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2-40),q[i+1]],w*3,cc,.4*a,.6,1,mode=PLUS,blur=18);ink(c,[q[i],((q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2-40),q[i+1]],w,cc,a,.5,1);ink(c,[q[i],((q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2-40),q[i+1]],w*.4,WH,a,.5,1)
        return q[-1],u
    a,u=trail(pts,OR,0,26);b,_=trail([(W-x,y+20) for x,y in pts],CY,.04,26)
    glow(c,*a,190,OR,.9);glow(c,*b,190,CY,.9)
    k=u%1
    for i in range(1,int(u)+1):
        v=(u-i)*.2;m=(960,(pts[i][1]+pts[min(i+1,7)][1])/2+20)
        if 0<=v<.4: shock(c,*m,40+900*v,v/.4,i,(255,240,220),.7,34);sparks(c,*m,v,i,40,1200);glow(c,*m,170,WH,.8*(1-v/.4))
    rain(c,f,70)
    return dict(grade='storm',bloom=.95,flash=seg(t,2.15,2.3))
@shot(2.0)
def s38(c,t,f,T,d,td):
    clash(c,t,d,td,1.04+.05*t,1,9,dict(mouth='shout',mo=.7,angry=1.2,open=1,glow=1),dict(mouth='grin',angry=1,open=1,wide=.3,glow=1),True)
    for i in range(4): flame(c,-60+i*210,1200,330,420,td,i+d*3,a=.85)
    arcs(c,1650,900,360,d+3,6,9);embers(c,td,4,40)
    if t<.13: return dict(ink_=dict(cx=985,cy=455,seed=d,inv=f%4<2,dens=170,hole=230))
    return dict(grade='flat',bloom=.8,chroma=6*(1-seg(t,0,.5)),zoomblur=.05*(1-seg(t,.1,.4)),zc=(985,455),flash=seg(t,1.85,2.0))
@shot(2.0)
def s39(c,t,f,T,d,td):
    k=eo(t/1.1)
    with street(c,1350,1000,.86+.02*t,0,shake(d,8*(1-k))):
        drawstreet(c);dim(c,.12)
        a,b=1350-lerp(150,640,k),1350+lerp(150,640,k)
        for i in range(5):
            u=td-i*.12;xx=lerp(150,640,eo(i*.12/1.1)); splash(c,1350-xx+110,1350,u,i,1.1-.12*i,18,(255,224,190),1.4);splash(c,1350+xx-110,1350,u,i+9,1.1-.12*i,18,(200,240,255),-1.4)
        br=.5+.5*sin(td*7)
        fig(c,REN,a,1350,.92,pmix(LOW,P(torso=44,na=(-30,-60),fa=(40,14),nl=(-60,-84),fl=(80,-6),head=-32,ff=0),br),False,FIRE,td,.7*(1-k)+.3,dict(angry=1,glow=.8,mouth='grit',sweat=1),('near',-70),fire=1,refl=.45)
        fig(c,KUR,b,1350,.92,pmix(P(torso=34,na=(20,60),fa=(-40,-70),nl=(-50,-76),fl=(70,-6),no=1,head=-20),P(torso=28,na=(16,54),fa=(-34,-60),nl=(-50,-76),fl=(70,-6),no=1,head=-16),br),True,BOLT,td,.7*(1-k)+.3,dict(angry=1,glow=.8,mouth='grin',sweat=1),refl=.45)
        for i in range(3): flame(c,a-260+i*90,1370,130,170,td,i+d*3,a=.8)
        arcs(c,b+40,1200,220,d,4,6)
    rain(c,f,110)
    return dict(grade='flat',bloom=.7,flash=1-seg(t,0,.25))
@shot(2.4)
def s40(c,t,f,T,d,td):
    with cam(c,1350,lerp(960,680,eio(t/2)),.9,-2,shake(d,4+10*t)):
        drawstreet(c);dim(c,.3); 
        # storm eye
        for j in range(7):
            R=170+j*120; a=t*2.2+j*.7; c.save();c.translate(1350,170);c.scale(1,.3);c.rotate(math.degrees(a)); c.drawArc(skia.Rect(-R,-R,R,R),0,235,False,paint(mix((30,60,130),(150,230,255),1-j/7),.6,8,SCREEN,46));c.restore()
        glow(c,1350,170,760,CY,.8,.4)
        r=fig(c,KUR,1350,1290,.8,RISE,True,BOLT,td*1.5,.3,dict(angry=1,glow=1,mouth='grin'),refl=.4,air=80*eo(t/1.5))
        n=int(2+t*4)
        for i in range(n): bolt(c,(1350+random.Random(d+i*5).uniform(-160,160),180),(r['nh'] if i%2 else r['fh']),d*11+i,10+5*t,CY,4)
        # spear forms overhead
        k=eo(seg(t,.9,1.8)); y=300
        if k>0:
            c.drawPath(poly([(1350-620*k,y),(1350-420*k,y-46*k),(1350+420*k,y-26*k),(1350+640*k,y),(1350+420*k,y+26*k),(1350-420*k,y+46*k)]),paint(CY,.8,26,PLUS));c.drawPath(poly([(1350-600*k,y),(1350-400*k,y-22*k),(1350+600*k,y),(1350-400*k,y+22*k)]),paint(WH));
            for i in range(4): bolt(c,(1350-600*k,y),(1350+600*k,y),d*3+i,8,CY,2,1,6,.09)
        for i in range(5): sx=1350+random.Random(i).uniform(-900,900);debris(c,sx,1320,(td*.7+i*.13)%1.,i+int(td*.7+i*.13),4,.5,700,-200)
    rain(c,f,110)
    return dict(grade='storm',bloom=.9,flash=.3 if d%6==0 else 0,flashc=(200,245,255))
@shot(2.4)
def s41(c,t,f,T,d,td):
    with cam(c,1350,500,1.5+.1*t,8): c.drawImage(get('sky_storm'),0,0)
    glow(c,960,100,1200,CY,.6);radial(c,960,420,d,60,(170,240,255),640,.45); s=shake(d,8)
    close(c,KUR,980+s[0],540+s[1],1.95+.12*t,'q',dict(angry=1.2,open=1,wide=.5,glow=1.2,**lip(10,T,'grit','shout',1.3)),True,BOLT,td*1.3,.95,rot_=5)
    for i in range(4): bolt(c,(random.Random(d+i).uniform(0,W),-50),(random.Random(d*2+i).uniform(0,W),H+50),d*5+i,9,CY,3,.9)
    return dict(grade='storm',bloom=.85,chroma=4)
@shot(2.2)
def s42(c,t,f,T,d,td):
    k=eio(t/2)
    with cam(c,1350,1010,1.15+.1*k,2,shake(d,3+6*k)):
        drawstreet(c);dim(c,.38,(24,4,14));glow(c,1350,1250,1200,OR,.45+.2*k,.5)
        for i in range(9): flame(c,1350+(i-4)*230,1330,230,(130+330*k)*(1.2-abs(i-4)*.13),td,i+d*3,a=.9)
        r=fig(c,REN,1330,1390,1.12,pmix(IAI,P(torso=42,na=(4,50),fa=(14,34),nl=(-58,-72),fl=(74,-12),head=-26,ff=0),k),False,FIRE,td*1.3,.3+.2*sin(td*5),dict(angry=1.2,open=.35 if td<1.2 else 1,glow=1.2,mouth='grit',dark=.6),('near',-108),fire=k,refl=.5)
        b=tip(r['nh'],-108,1.12)
        bladefire(c,r['nh'],b,td,d,60+210*k)
        for i in range(5): flame(c,1000+i*200,1500,200,170*k,td,i+d*9,a=.8)
    embers(c,td,6,90,up=500);debris(c,960,1100,td*.5,3,14,.5,500,-300)
    return dict(grade='fire',bloom=.85)
@shot(2.3)
def s43(c,t,f,T,d,td):
    c.drawPaint(paint((40,8,20)));radial(c,960,480,d,90,(255,170,80),500,.6);s=shake(d,7)
    for i in range(7): flame(c,i*320,1180,420,560+120*sin(i),td,i+d*3)
    close(c,REN,960+s[0],520+s[1],1.95+.14*t,'f',dict(angry=1.3,open=1,wide=.25,glow=1.4,**lip(11,T,'grit','shout',1.3)),False,FIRE,td*1.3,.5)
    embers(c,td,7,80,up=900)
    for i in range(4): flame(c,-60+i*680,1260,380,420,td,i+d*5,a=.9)
    return dict(grade='fire',bloom=.8,chroma=4,flash=.5*(1-seg(t,0,.12)))
@shot(2.1)
def s44(c,t,f,T,d,td):
    n=int(t/.35); left=n%2==0; u=t-n*.35
    if t>1.4: # wide collision course
        k=ei((t-1.4)/.7,1.5)
        with street(c,1350,960,.8+.25*k,0,shake(d,14*k)):
            drawstreet(c);dim(c,.3)
            a,b=lerp(420,1240,k),lerp(2280,1460,k)
            for i in range(12): flame(c,a-i*80,1240,220*(1-i/16),260,td,i+d*3,lean=-.9,a=1-i/14)
            for i in range(8): bolt(c,(b+i*20,1000+i*30),(b+500+i*60,900+random.Random(d+i).uniform(-260,340)),d*5+i,14,CY,2)
            fig(c,REN,a,1300,.8,SL1,False,FIRE,td*2,1,dict(angry=1,mouth='shout',mo=1),('near',95),fire=1);fig(c,KUR,b,1300,.8,PALM,True,BOLT,td*2,1,dict(angry=1,mouth='shout',mo=1))
            c.drawPath(poly([(b-560,1010),(b-60,975),(b+500,1010),(b-60,1045)]),paint(CY,.9,20,PLUS));c.drawPath(poly([(b-560,1010),(b-60,995),(b+500,1010),(b-60,1025)]),paint(WH))
        hspeed(c,d,50,(255,230,210),.4,0,10)
        return dict(grade='flat',bloom=.9,zoomblur=.08*k,flash=seg(t,2.0,2.1))
    ch,lk,cc=(REN,FIRE,(255,160,80)) if left else (KUR,BOLT,(110,220,255))
    bgblur(c,'street_night',1350,800,1.6+u,9);dim(c,.4);radial(c,960,520,d,110,cc,430,.7,20)
    r=fig(c,ch,960,1330,1.15+1.0*u,runp(td*22,46),not left,lk,td*2,1,dict(angry=1.2,glow=1.2,mouth='shout',mo=1),('near',-100) if left else None,fire=1 if left else 0)
    if left:
        for i in range(7): flame(c,960-200-i*130,900+i*30,260,330,td,i+d*3,lean=-1.1,a=.9)
    else:
        for i in range(6): bolt(c,(1000+i*60,700),(1500+i*80,random.Random(d+i).uniform(100,1000)),d*3+i,14)
    return dict(grade='fire' if left else 'storm',bloom=.8,chroma=5,zoomblur=.06,flash=.6*(1-seg(u,0,.07)))
@shot(.75)
def s45(c,t,f,T,d,td):
    with street(c,1350,960,1.05,0,shake(d,20)):
        drawstreet(c);dim(c,.5);fig(c,REN,1180,1300,.95,SL1,False,BLACK,td,1,{},('near',95));fig(c,KUR,1560,1300,.95,PALM,True,BLACK,td,1,{})
        glow(c,1370,960,900,WH,1)
    return dict(ink_=dict(cx=960,cy=540,seed=d,inv=(f//2)%2==0,dens=240,hole=170,accent=(226,40,44) if (f//2)%4==3 else None))
@shot(2.0)
def s46(c,t,f,T,d,td):
    # silence: two silhouettes after the pass
    c.drawPaint(paint((250,250,252)));k=eo(t/.5); z=1.0+.02*t
    with at(c,960,540,z):
        c.translate(-960,-540); c.drawLine(0,930,W,930,paint((20,20,36),.5,stroke=3))
        fig(c,REN,1330+20*k,930,.8,P(torso=30,na=(96,84),fa=(-30,-50),nl=(-50,-64),fl=(66,-4),head=-16,ff=0),False,BLACK,td*.5,.7,{},('near',88),refl=.2);fig(c,KUR,590-20*k,930,.8,P(torso=24,na=(80,84),fa=(-40,-20),nl=(-44,-60),fl=(58,-2),no=1,head=-8),True,BLACK,td*.5,.7,{},refl=.2)
        if t<1.2: ink(c,[(120,620),(960,560),(1800,600)],lerp(34,2,eo(t/1.1)),(226,36,44),1,.2,.2)
        r=random.Random(2)
        for i in range(24): x=r.uniform(100,1800);y=r.uniform(100,900)+t*30;q=r.uniform(3,9);c.drawOval(skia.Rect(x-q,y-q*1.4,x+q,y+q*1.4),paint((20,20,40),.75))
    if t>1.35: # the lightning breaks
        with at(c,590,560,1): 
            for i in range(9): a=i*.7;ink(c,[(0,0),(cos(a)*90,sin(a)*90),(cos(a+.2)*260*eo((t-1.35)/.2),sin(a+.2)*260*eo((t-1.35)/.2))],14,(40,170,210))
    return dict(grade='flat',bloom=0,vig=False,flash=seg(t,1.75,2.0))
# ================= E. DAWN (104 s)
@shot(3.4)
def s47(c,t,f,T,d,td):
    with cam(c,1350,lerp(640,940,eio(t/3)),.94+.02*t):
        drawstreet(c,'dawn');c.drawPaint(paint((90,70,120),.22))
        k=eio(seg(td,1.6,2.3));pk=pmix(P(torso=10,na=(8,20),fa=(-8,8),nl=(8,-10),fl=(12,-20),head=10),DOWN,k)
        fig(c,REN,1080,1350,.8,STAND,True,DAWNL,td*.5,.45,dict(open=.6,mouth='flat',angry=.2),('near',-14),refl=.45)
        fig(c,KUR,1640,1350,.8,pk,False,DAWN,td*.5,.45,dict(open=.4,mouth='flat',angry=.1),refl=.45)
        if k>0: splash(c,1640,1360,td-2.1,3,.6,12,(255,236,216))
        r=random.Random(3)
        for i in range(40): # last drops and glitter on the water
            x=r.uniform(300,2400);y=r.uniform(960,1600); 
            if (d//3+i)%5==0: ink(c,[(x-26,y),(x,y),(x+26,y)],5,(255,248,226),.9)
        for i in range(5): c.save();c.translate(1350,814);c.rotate(-60+i*30+t*1.5);g=skia.GradientShader.MakeLinear([(0,0),(0,-1200)],[col((255,240,200),.28),col((255,220,170),0)]);c.drawPath(poly([(-14,0),(14,0),(110,-1200),(-110,-1200)]),skia.Paint(Shader=g,BlendMode=SCREEN));c.restore()
    return dict(grade='dawn',bloom=.16,flash=1-seg(t,0,1.0),flashc=(255,252,244))
@shot(5.0)
def s48(c,t,f,T,d,td):
    bgblur(c,'street_dawn',1500+8*t,700,1.7,9)
    q=T-VO[12]; e=dict(angry=.05,open=.35 if q<1.0 else (0 if q<2.7 else .8*blink(td,[4.2])),gaze=(.05,-.1 if q>2.7 else .06),**lip(12,T,'smile' if q>2.6 else 'sad','talk',1.6))
    close(c,KUR,820,540-8*t,1.6+.03*t,'q',e,False,DAWN,td*.6,.35,rot_=-9)
    glow(c,1750,260,900,(255,220,160),.35); r=random.Random(5)
    for i in range(22): x=(r.uniform(0,W)+t*24)%W;y=(r.uniform(0,H)-t*18)%H;c.drawCircle(x,y,r.uniform(2,6),paint((255,246,220),.7,2))
    return dict(grade='dawn',bloom=.16)
@shot(2.6)
def s49(c,t,f,T,d,td):
    bgblur(c,'street_dawn',1150-8*t,740,1.6,9)
    k=back(seg(td,.25,.7),1.1)
    close(c,REN,1150,500,1.5+.03*t,'q',dict(angry=0,open=blink(td,[1.9],.85),**{'raise':.5},**lip(13,T,'smile','talk',1.6)),True,DAWNL,td*.6,.4)
    def hnd(q):
        LS[0]=.45
        with at(q,lerp(1200,690,k),lerp(1400,880,k),1,1): 
            bigarm(q,REN,(900,420),(470,150),(60,0),3.3,1)
        LS[0]=1
    layer(c,hnd,DAWNL); glow(c,200,220,900,(255,220,160),.35)
    return dict(grade='dawn',bloom=.16)
@shot(2.4)
def s50(c,t,f,T,d,td):
    k=eio(seg(td,.5,1.5))
    with cam(c,1350,900-30*t,1.05+.03*t):
        drawstreet(c,'dawn');glow(c,1350,820,900,(255,226,170),.5)
        up=pmix(P(torso=34,na=(70,84),fa=(20,10),nl=(-8,-84),fl=(76,-4),head=-20,no=1),P(torso=4,na=(66,78),fa=(-6,8),nl=(6,0),fl=(-8,-10),head=-6,no=1),k)
        L=Look((.16,.13,.26),(.03,.01,.04),(255,226,170),(6,-6),1.)
        fig(c,REN,1185,1330,.72,P(torso=lerp(14,2,k),na=(62,78),fa=(-10,0),nl=(-12,-20),fl=(20,2),head=2,no=1),False,L,td*.6,.5,refl=.5);fig(c,KUR,1525,1330,.72,up,True,L,td*.6,.5,refl=.5)
    return dict(grade='dawn',bloom=.2)
@shot(2.9)
def s51(c,t,f,T,d,td):
    with cam(c,1350,lerp(900,640,eio(t/2.6)),1.0+.02*t):
        c.save();c.translate(0,-500);c.drawImage(get('sky_dawn'),0,0);c.restore();c.drawImage(get('line_dawn'),0,0)
        for i in range(9):
            if t>.2+.1*abs(i-4): c.save();c.clipRect(skia.Rect(i*300,0,i*300+300,1700));c.drawImage(get('line_dawnlit'),0,0);c.restore()
    a=seg(t,1.0,1.5); text(c,'終',W/2,520,240,WH,.9*a,blur=26);text(c,'終',W/2,520,240,(58,40,86),a)
    return dict(grade='dawn',bloom=.16,fade=seg(t,2.3,2.88))
_t=0;TL=[]
for D,fn in S: n=round((_t+D)*24)-round(_t*24);TL.append((fn.__name__,round(_t*24),n,fn));_t+=D
TOTAL=round(_t*24)
SUBS=[(1,'Kau terlambat... Ren.'),(2,'Kembalikan cahaya kota ini, Kuroha.'),(3,'Semua petir di kota ini milikku.'),(4,'Kalau begitu, kurebut dengan paksa.'),(5,'Cepat juga... tapi ringan!'),(6,'Tamat sudah! JATUHLAH!'),(7,'Belum... aku belum bisa berakhir di sini.'),(8,'Menyalalah! Bilah merah!'),(9,'Ya! Itu yang ingin kulihat!'),(10,'Jurus Petir: Langit Runtuh!'),(11,'Api Merah: Satu Tebasan!'),(12,'Aku kalah, ya... Pagi yang indah.'),(13,'Ayo pulang, Kuroha.')]
VDUR={1:2.9,2:3.1,3:4.4,4:2.9,5:3.0,6:2.3,7:3.4,8:2.6,9:3.4,10:1.9,11:1.9,12:4.7,13:1.9}
def subs(c,T):
    for i,s in SUBS:
        if VO[i]<=T<VO[i]+VDUR[i]+.15: text(c,s,W/2,1044,44,WH,1,'NotoSansCJK-Bold.ttc' if os.path.exists(FN+'NotoSansCJK-Bold.ttc') else 'NotoSansCJK-Black.ttc',True,9,(8,8,20))
_s=surf()
_o=surf()
def frame(name_or_i,F=None):
    """render absolute frame -> RGB array"""
    i=name_or_i
    for n,a,k,fn in TL:
        if a<=i<a+k:
            f=i-a;c=_s.getCanvas();c.restoreToCount(1);c.resetMatrix();c.clear(col((0,0,0)));LS[0]=1.;d=(i//2)
            r=fn(c,f/24,f,i/24,d,(f//2)*2/24) or {}
            im=post(img2np(_s.makeImageSnapshot()),i,**r); T=i/24
            if any(VO[j]<=T<VO[j]+VDUR[j]+.15 for j,_ in SUBS):
                q=_o.getCanvas();q.drawImage(np2img(np.ascontiguousarray(im)),0,0);subs(q,T);im=img2np(_o.makeImageSnapshot())[...,:3]
            return im
if __name__=='__main__': 
    print(TOTAL,TOTAL/24)
    for n,a,k,_ in TL: print(n,a/24,k/24)
