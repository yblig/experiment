"""shots3.py - the film in 3D space, drawn flat. Same timing as the sound."""
from stage import *
SH=[]
def shot(d):
    def w(fn): SH.append((d,fn));return fn
    return w
CITY=lambda:S.memo('city',lambda:city(3)); CITYL=lambda:S.memo('cityl',lambda:city(3,True)); ROOF=lambda:S.memo('roof',rooftop)
HOLE=(-3.6,2.6)
def TR(**k): return S.memo('tr'+str(sorted(k.items())),lambda:train(**k))
def roof(cam,dark=1.,kind='night',**k):
    S.cam=cam;S.m+=ROOF()+[CITY()];S.skyim=sky(cam,kind,dark=dark);S.mirror=0.
    S.key(**{**dict(side=k.pop('side',1)),**NIGHT(**k)})
def rail(cam,on=1.,hole=False,sw=.12,side=1,kind='nightlit',spd=1.,**k):
    S.cam=cam;S.m+=TR(hole=HOLE,broken=True) if hole else TR();S.m.append(straps(sw,HOLE if hole else None));S.skyim=sky(cam,kind if not hole else 'nightlit',shift=(S.f/FPS)*.0384*spd,dark=.85,blur=70);S.mirror=0.;S.key(side=side,**TRAIN(on,**k))
def rrain(n=120,**k): S.Fr.append(lambda c:rain(c,S.f,n,**k))
def sp(p): x,y,d=S.pt(p);return x,y,S.cam.fl/max(.05,d)
def orbit(c,r,a,h,fov,roll=0): a=math.radians(a);return Cam((c[0]+r*sin(a),c[1]+h,c[2]+r*cos(a)),c,fov,roll)
def jit(cam,amp,sd=0):
    q=shake(S.f,amp,sd);cam.pos=cam.pos+cam.R[0]*q[0]*.01+cam.R[1]*q[1]*.01;return cam
def zap(p,q,sd,w=.03,cc=CY,br=3):
    def f(c): a=sp(p);b=sp(q);bolt(c,a[:2],b[:2],sd,max(2.5,w*(a[2]+b[2])/2),cc,br)
    return f
def orb(p,r=.1,cc=CY,n=6,sd=0):
    def f(c): x,y,k=sp(p);glow(c,x,y,r*k*5,cc,.6);c.drawCircle(x,y,r*k*.8,paint(WH,.95,max(1,r*k*.2)));arcs(c,x,y,r*k*2.6,S.d+sd,n,max(3,r*k*.10))
    return f
def hit(p,u,sd=0,cc=(200,225,255),s=1.,sparksc=(255,190,90)):
    def f(c):
        if not 0<=u<.5: return
        x,y,k=sp(p);k*=s
        sparks(c,x,y,u+.02,sd+7,46,k*3.2,sparksc,k*3,.5,max(3,k*.014))
        if u<.15: glow(c,x,y,k*.9,WH,.9*(1-u/.15));radial(c,x,y,S.d+sd,26,WH,k*.35,.7*(1-u/.15),k*.05)
        if u<.3: shock(c,x,y,k*(.25+3.2*u),u/.3,sd,cc,.9,k*.13)
    return f
def fireb(h,t,s=1.,a=1.):
    hh,tt=h.copy(),t.copy()
    def f(c): x,y,k=sp(hh);x2,y2,k2=sp(tt);bladefire(c,(x,y),(x2,y2),S.d/12.,S.d,.26*s*(k+k2)/2,a)
    return f
def flames(ps,w=.5,h=.7,a=.95):
    def f(c):
        for i,p in enumerate(ps): x,y,k=sp(p);flame(c,x,y,w*k,h*k*(.8+.4*((i*7)%5)/5),S.d/12.,i+S.d*7,a=a)
    return f
def wspl(p,u,sd,s=.4,dirx=0,cc=(200,226,250)):
    def f(c):
        if 0<=u<.62: x,y,k=sp(p);splash(c,x,y,u,sd,k*s/200,26,cc,dirx)
    return f
def arc3(c0,ax_u,ax_v,r,a0,a1,k,cc=(190,222,255),w=.16):
    """sword trail in 3D"""
    c0,ax_u,ax_v=[np.array(q,float) for q in(c0,ax_u,ax_v)]
    def f(c):
        if not 0<=k<1: return
        A1=lerp(a0,a1,eo(min(1,k*2.6)));A0=lerp(a0,a1,ei(max(0,k*1.3-.3),2));al=1-ei(k,3);O=[];I=[]
        for i in range(37):
            u=i/36;an=math.radians(lerp(A0,A1,u));th=w*sin(pi*u**1.6)*(1-.7*k);d=ax_u*cos(an)+ax_v*sin(an);p=S.cam.proj(c0+d*r);q=S.cam.proj(c0+d*(r-th))
            if p[2]<.08 or q[2]<.08: return
            O.append(p[:2]);I.append(q[:2])
        P=poly(O+I[::-1]);c.drawPath(P,paint(cc,.55*al,16,PLUS));c.drawPath(P,paint(cc,al));c.drawPath(poly([((o[0]*2+i_[0])/3,(o[1]*2+i_[1])/3) for o,i_ in zip(O,I)]+[((o[0]+i_[0]*2)/3,(o[1]+i_[1]*2)/3) for o,i_ in zip(O,I)][::-1]),paint(WH,al))
    return f
def flash_(a): S.Fr.append(lambda c:sheetflash(c,WH,a))
N8=(0,0,0)
# ================================================================ A. ROOF
@shot(4.5)
def s01(t,f,td):
    k=eio(t/4.2);p=np.array([lerp(38,5,k),lerp(30,3.2,k),lerp(88,15,k)]);cam=Cam(p,(lerp(0,0,k),lerp(-14,2.4,k),lerp(0,-6,k)),lerp(44,50,k),lerp(8,0,k));lit=t<2.4 or (2.52<t<2.6)
    S.cam=cam;S.m+=ROOF()+[CITYL() if lit else CITY()];S.skyim=sky(cam,'nightlit' if lit else 'night');S.key(side=1,**NIGHT(amb=(.24,.31,.48) if not 2.25<t<2.5 else (.6,.75,1.)));S.mirror=0.;S.focus=np.array([0,0,0.]);S.nc=1;S.sr=16
    if 2.25<t<2.85: S.B.append(lambda c:bolt(c,(W*.62,-80),(W*.52,H*.42),S.d+3,18*(1-seg(t,2.5,2.85))+4,(150,210,255),6))
    rrain(170);return dict(flash=.7*(1-seg(t,2.25,2.5)) if t>2.25 else 0,flashc=(210,235,255),fade=1-seg(t,0,.8),bloom=.7)
@shot(2.5)
def s02(t,f,td): return 'old'
@shot(2.0)
def s03(t,f,td):
    a=S.act('ren','82_08',1240,.95,(0,0,3.1),180);G=a(td,(.5,.75));roof(Cam((.85,.12,1.05+.05*t),(-.02,.40,2.75-.55*t),46,-4),side=-1);S.put(a,G,{},'hip',wind=(1.5,0,2.5),t=td);S.sr=1.3
    for i,(tt,s_) in enumerate(((.50,'fL'),(1.05,'fR'),(1.6,'fL'))): S.Fr.append(wspl(S.last[s_]*[1,0,1],t-tt,i+4,.32))
    S.Fr.append(lambda c:raindrops(c,S.d,H*.62,46));rrain(80,L=170,w=3);S.dofb=5;return {}
@shot(1.7)
def s04(t,f,td):
    a=S.act('ren','82_08',1600,.9,(1.05,0,3.4),180);b=S.act('kur','82_08',120,.6,(0,0,-6.1),0);roof(Cam((1.75,1.55,6.0-.2*t),(-.1,1.5,-6),42),side=-1);S.put(a,a(td,(.5,.8)),{},'hip',wind=(2,0,3),t=td);S.put(b,b(td,(.4,.4)),dict(mouth='smirk'),wind=(3,0,1),t=td);S.focus=np.array([.6,1,-1.]);S.nc=1;S.sr=9
    S.fgz=3.4;rrain(170,a=.45);S.Fr.append(lambda c:raindrops(c,S.d,H*.6,50));return dict(flash=.5*(1-seg(t,0,.2)),flashc=(180,220,255))
@shot(3.1)
def s05(t,f,td):
    b=S.act('kur','82_08',120,.6,(0,0,-5.2),0);G=b(td,(.4,.4),look=(1.4,1.5,0));h=G[1][BI['head']]+[0,.06,0];roof(orbit(h+[-.02,-.05,0],1.02-.05*t,28+3*t,-.08,30),side=-1);S.put(b,G,dict(angry=.45,open=blink(td,[2.2],.85),gaze=.15,**lip(1,S.T,'smirk')),wind=(3,0,1.5),t=td);S.dofb=11;S.sr=.8;rrain(60,L=70,a=.25);rrain(40,L=200,a=.35,w=3.5,seed=9);return {}
@shot(3.4)
def s06(t,f,td):
    a=S.act('ren','82_08',300,.6,(0,0,2.2),180);G=a(td,(.4,.6),look=(-.9,1.6,-4));h=G[1][BI['head']]+[0,.05,0];roof(orbit(h+[0,-.06,0],1.0-.04*t,146-3*t,-.06,30),side=1);S.put(a,G,dict(angry=.85,open=blink(td,[1.55],1.),gaze=-.1,**lip(2,S.T)),'hip',wind=(4,0,-1),t=td);S.dofb=11;S.sr=.8;rrain(60,L=70,a=.25);rrain(40,L=200,a=.35,w=3.5,seed=9);return {}
@shot(4.7)
def s07(t,f,td):
    b=S.act('kur','82_08',120,.6,(0,0,-5.2),0);k=eo(seg(td,.7,1.4));B=b(td);sh=B[1][BI['upperarm01.L']];tg=lerp(B[1][BI['wrist.L']],sh+np.array([.26,.33,.22]),k);G=b(td,(.18*k+.35*(1-k),.35),arms=[('.L',tg,(1,-.7,-.3))],look=(-.2,1.45,2) if td>1.2 else sh+np.array([.4,.4,.4]),over=None)
    turn(G[0],G[1],'wrist.L',ax([0,0,1],10*k));p=G[1][BI['finger3-1.L']]+np.array([0,.10,.02]);on=td>1.3
    roof(orbit(np.array([.12,1.55,-5.2]),2.35-.10*t,-22+9*t,-.62,44,-5),side=1,rim=1. if on else .75,rimc=(.6,.95,1.),shade=(.72,.88,1.05) if on else (.80,.88,1.),pts=[(tuple(p),(.25,.75,.95),3.2,.55)] if on else [])
    S.put(b,G,dict(angry=.5,open=.9,gaze=.1,glow=.6 if on else 0.,**lip(3,S.T,'smirk')),wind=(3,1.5 if on else 0,1),t=td);S.dofb=5;S.sr=1.5
    if on:
        S.Fr.append(orb(p,.07+.03*seg(td,1.3,2.2)));r_=np.random.RandomState(S.d)
        if S.d%4==0 or td<1.6: S.Fr.append(zap(p+[r_.uniform(-1,1),3.5,0],p,S.d,.035))
        for i in range(2): S.Fr.append(zap(p,p+r_.uniform(-1,1,3)*[.7,.5,.3],S.d*9+i,.016,CY,1))
    rrain(110,L=130,a=.35);return dict(flash=.35 if 1.3<td<1.42 else 0,flashc=(200,245,255),bloom=.6)
@shot(3.1)
def s08(t,f,td):
    a=S.act('ren','82_08',300,.6,(0,0,2.2),180);o=eo(seg(td,.55,.8));G=a(td,(.4,.6),look=(0,1.45,-1.5));h=G[1][BI['head']]+[0,.05,0];roof(orbit(h+[0,-.05,0],1.0-.07*t,180,-.04,28),side=-1);S.put(a,G,dict(angry=1.,open=.0 if o<.1 else .95*o,glow=.7*o,**lip(4,S.T)),'hip',wind=(3,0,2),t=td);S.dofb=12;S.sr=.8;rrain(60,L=200,a=.35,w=3.5);return {}
@shot(2.0)
def s09(t,f,td):
    a=S.act('ren','82_08',300,.5,(0,0,2.2),180);G0=a(td);F=a.a.f;hp=G0[1][0];Rr=G0[0][0];o=hp+Rr@(np.array([.185,F.yw-.03,.03])-F.H[0]);d=Rr@ax([1,0,0],-112)@ax([0,0,1],10)@np.array([0,1.,0]);k=eo(seg(td,.1,.5));dr=.10*back(seg(td,.75,.95),2.) if td>.72 else 0;base=.13;gp=o-d*(base-.035+dr);far=gp-d*.22+np.array([0,.16,0])+Rr@np.array([-.10,0,.05]);tg=lerp(far,gp,k);w=tg.copy();look=None
    for _ in range(9):
        G=a(td,(.5,.30+.56*k),arms=[('.R',w,(-1,-.35,.25)),('.L',o+d*.03+np.array([0,.09,0])+Rr@np.array([.03,0,0]),(1,-.4,-.5))],aim=d,thumb=(.6,.6),twist=16*k,lean=((1,0,0),7*k));c,_r=a.a.grip(*G);w=w+(tg-c)
    roof(orbit(gp+d*.04+[0,.03,0],1.0-.07*t,150+4*t,.16,31,6),side=-1);S.put(a,G,{},'hip',wind=(2,0,2),t=td);S.dofb=9;S.sr=.8;S.line=.9
    for q in S.m:
        if q.V.shape in(SWORD[0].V.shape,SWORD[1].V.shape): q.V=f32(q.V-d*(base-.035+dr))
    if .8<td<1.35:
        u=seg(td,.8,1.35);g_=o-d*(.03+dr*.5)
        def fl(c):
            x,y,z=sp(g_);glow(c,x,y,200*(1-u),WH,.9)
            for an in(20,110):
                with at(c,x,y,1,1,an): ink(c,[(-420*(1-u),0),(0,0),(420*(1-u),0)],16*(1-u),WH)
        S.Fr.append(fl)
    rrain(80,L=210,a=.35,w=3.5);return {}
@shot(1.5)
def s10(t,f,td):
    # two strips
    T=S.T;ims=[]
    for i,(k,cl_,yaw,look,e,sd) in enumerate((('ren',300,180,(0,1.46,-1.5),dict(angry=1.,open=1.,glow=.5),-1),('kur',120,0,(0,1.46,1.5),dict(angry=.7,open=.9,glow=.7),1))):
        S.begin(T,f);a=S.act(k,'82_08',cl_,.6,(0,0,0),yaw);G=a(td,look=look);h=G[1][BI['head']]+G[0][BI['head']]@np.array([0,.004,0]);S.cam=orbit(h,.47-.03*t,yaw+(7-6*t)*(1 if i else -1),0,24);S.skyim=np.full((H,W,3),(46,12,14) if i==0 else (8,30,52),np.uint8);S.key(side=sd,**NIGHT());S.put(a,G,e,'hip',wind=(2,0,0),t=td);S.sr=.6
        S.B.append(lambda c,i=i:hspeed(c,S.d+i*50,30,((255,120,70),(80,210,250))[i],.45,-2));ims.append(finish(S,dict(vig=False,bloom=.4)))
    S.begin(T,f);k=eo(t/.18);j=eo(seg(t,.35,.53))
    def dr(c):
        c.clear(core.col((4,6,18)))
        for im,(y0,y1),x,on in((ims[0],(100,500),lerp(-1900,0,k),1),(ims[1],(555,955),lerp(1900,0,j),t>.35)):
            if on: c.save();c.clipPath(poly([(0,y0+40),(W,y0-30),(W,y1-30),(0,y1+40)]),skia.ClipOp.kIntersect,True);c.drawImage(np2img(im),x,(y0+y1)/2-H/2);c.restore()
        for y in(100,500,555,955): c.drawLine(0,y+40,W,y-30,paint(WH,.95,stroke=5))
    S.raw=dr;return dict(vig=False,bloom=.2,grade='flat',flash=.5*(1-seg(t,0,.12))+(.5*(1-seg(t,.35,.47)) if t>.35 else 0))
@shot(1.5)
def s11(t,f,td):
    a=S.act('ren','135_04',900,.15,(0,0,2.6),180);b=S.act('kur','135_04',50,.2,(0,0,-3.6),0);fl=.1<t<.45;roof(Cam((5.6-.3*t,.45,-.4),(0,1.25,-.5),52),side=1,amb=(.24,.31,.48) if not fl else (.8,.95,1.2),key=(1,1,1) if fl else (.42,.48,.66),shade=(.45,.55,.85))
    S.put(a,a(td,(.6,.75),arms=()),dict(angry=1.),'hand',wind=(0,0,4),t=td);S.put(b,b(td),dict(mouth='smirk'),wind=(0,0,4),t=td);S.focus=np.array([0,1,-.5]);S.nc=1;S.sr=5
    if .1<t<.6: S.B.append(lambda c:bolt(c,(W*.5,-200),(W*.53,H*.56),S.d+18,16,(170,220,255),6))
    rrain(60 if t>.7 else 160,a=.4,L=60 if t>.7 else 90,stat=1 if t>.7 else None);return dict(flash=.6*(1-seg(t,.1,.3)) if t>.1 else 0,flashc=(220,240,255))
# ================================================================ B. FIRST FIGHT
@shot(1.1)
def s12(t,f,td):
    a=S.act('ren','104_56',6,1.35,(0,0,5.5),180,travel=1.35);G=a(td,(.8,.75),aim=(-.2,-.25,1),look=(0,1.4,-9));r=G[1][0];roof(jit(Cam(r+[2.3,-.35+.1*t,-1.5+.9*t],r+[0,.18,-.25],46,6),1.2),side=-1);S.put(a,G,dict(angry=1.,mouth='grit'),wind=(0,0,9),t=td);S.blurbg=('dir',110,.05);S.sr=1.8
    S.B.append(lambda c:hspeed(c,S.d,46,(150,205,255),.4,3,10))
    for s_ in('fL','fR'):
        p=S.last[s_]
        if p[1]<.12: S.Fr.append(wspl(p*[1,0,1],.12+.08*(S.d%2),S.d,.40,-.8))
    rrain(90,ang=60,L=170,a=.4);return {}
@shot(.55)
def s13(t,f,td):
    b=S.act('kur','82_08',300,.6,(0,0,-3.6),0);G=b(td,look=(0,1.5,0));h=G[1][BI['head']]+[0,.05,0];roof(orbit(h,.95-.3*t,-18,0,30,8),side=-1);S.put(b,G,dict(angry=.6,open=1.,wide=.5),wind=(0,0,-4),t=td);S.dofb=10;S.sr=.7;k=seg(t,.14,.42)
    S.Fr.append((lambda c:slash(c,W*.52,H*.62,900,-200,-20,k,(200,225,255),150)) if 0<k<1 else (lambda c:None));return dict(chroma=6*k)
def clash(t,td,ang,r=1.75,h=.0,fov=36,fire=0.,loc='roof',er=None,ek=None,pr=.0,zk=-.62):
    """blade against forearm, close"""
    c0=(0,0,0) if loc=='roof' else (0,0,-1.)
    a=S.act('ren','135_09',470,.05,(0,0,c0[2]+.62),180);b=S.act('kur','135_04',860,.05,(0,0,c0[2]-.58),0);X=np.array([.02,1.27+.012*sin(td*40),c0[2]-.02])
    Ga=a(td,(.75,.75),arms=[('.R',X+np.array([.10,-.20,.30]),(-.6,-.9,.5))],aim=(-.35,.92,-.36),look=(0,1.55,c0[2]-.7),two=True,elbow=(.8,-.7,.2),lean=((1,0,0),-6))
    Gb=b(td,(.2,.95),arms=[('.L',X+np.array([.02,.10,-.16]),(1,-.4,-.4)),('.R',np.array([-.34,1.10,c0[2]-.42]),(-1,-.3,-.5))],look=(0,1.55,c0[2]+.7))
    cam=jit(orbit(np.array([0,1.44+h,c0[2]]),r,ang,.02+pr,fov,3*sin(t*2)),.9);lt=[(tuple(X+[0,.05,0]),(1.,.55,.22) if fire else (.35,.7,.95),1.6,.5)]
    if loc=='roof': roof(cam,side=1,pts=lt)
    else: rail(cam,.45,True,.25,side=1,pts=TRAIN(.45)['pts']+lt)
    S.put(a,Ga,er or dict(angry=1.,mouth='grit'),fire=fire,wind=(0,0,5),t=td);tp,hl=S.tip,S.hilt;S.put(b,Gb,ek or dict(angry=.6,mouth='smirk'),wind=(0,0,-5),t=td);S.dofb=7;S.sr=1.1
    if fire: S.Fr.append(fireb(hl,tp,.8,.95))
    S.Fr.append(lambda c:(lambda q:(glow(c,q[0],q[1],q[2]*.15,WH,.9),arcs(c,q[0],q[1],q[2]*.24,S.d,6,q[2]*.008),sparks(c,q[0],q[1],(td*1.7)%.42+.04,S.d//5,46,q[2]*2.6,(255,190,90),q[2]*2,.5,q[2]*.012)))(sp(X+[0,.06,-.02])));return X
@shot(.35)
def s14(t,f,td):
    clash(t,td,84);x,y,_=S.pt((0,1.5,0));return dict(ink_=dict(cx=x,cy=y,seed=S.d,inv=(f//2)%3==1,dens=150,hole=240))
@shot(1.8)
def s15(t,f,td):
    clash(t,td,104-44*eio(t/1.8),1.85-.12*t,er=dict(angry=1.,mouth='grit',wide=.2),ek=dict(angry=.6,open=.9,mouth='smirk'));x,y,_=S.pt((0,1.5,0));return dict(chroma=5*(1-seg(t,0,.5)),flash=.7*(1-seg(t,0,.15)),bloom=.5)
@shot(1.8)
def s16(t,f,td):
    a=S.act('ren','135_09',470,.05,(0,0,.62),180);b=S.act('kur','135_04',860,.05,(0,0,-.58),0);roof(Cam((1.2+.5*t,13.5-1.5*t,.6),(0,0,-.2),46,20+9*t),side=1);S.mirror=None
    S.put(a,a(td,(.7,.7),arms=[('.R',(.1,1.2,.3),(-1,-.5,.3))],aim=(-.3,.8,-.5)),{},wind=(0,0,6),t=td);S.put(b,b(td,arms=[('.L',(0,1.5,-.16),(1,-.4,-.4))]),{},wind=(0,0,-6),t=td);S.sr=3;S.focus=np.zeros(3);S.nc=1;x,y,k=sp((0,1,0))
    S.B.append(lambda c:[shock(c,x,y,k*8*eo(max(0,t/1.8-i*.05))*(1-.1*i)+4,min(1,t/1.8+.05),i+5,(190,226,255),.96,90) for i in range(5)])
    S.m.append(chunks((0,.2,0),lambda r:r.normal(size=3)*[4,2,4]+[0,3,0],td,4,34,(.05,.22),('conc','concd')));S.Fr.append(lambda c:(glow(c,x,y,260,(150,220,255),.8),arcs(c,x,y,70,S.d,5,4)));rrain(50,a=.3);return dict(flash=.4*(1-seg(t,0,.12)))
SW=dict(A=('02_07',107,164,206),B=('02_07',221,266,312),C=('02_07',1073,1106,1151),D=('02_07',827,881,929),E=('02_07',1424,1463,1493),F=('02_09',692,767,815),G=('02_09',420,500,545),H=('02_08',1238,1280,1319))
SEQ='CADFAHDGCAFD'
def swing_at(hits,seq,yaw,t):
    """timeline of cuts -> (act, frame) now, blended between the end of one cut and the wind-up of the next"""
    A=[S.act('ren',SW[c][0],SW[c][1],0.,(0,0,0),yaw,0) for c in seq[:len(hits)]];P=[SW[c] for c in seq[:len(hits)]]
    i=len([h for h in hits if h-.075<=t])-1
    def cut(i,t):
        _,a,m,b=P[i];u=t-hits[i]
        if u<0: return a+(m-a)*cl((u+.075)/.075)**1.6
        if u<.055: return m+(b-m)*.06
        if u<.115: return m+(b-m)*(.06+.94*eo((u-.055)/.06,2))
        return b+6*eo((u-.115)/.4)
    if i<0: j=0;_,a,m,b=P[0];return A[0],a-14*eio(cl((hits[0]-.075-t)/.25)),None,0,0.
    f=cut(i,t);
    if i+1<len(hits):
        t0=hits[i]+.13;t1=hits[i+1]-.085;L_=t1-t0
        if t>t0: 
            k=eio(cl((t-t0-L_*.25)/(L_*.60)));return A[i],f,(A[i+1],P[i+1][1]),k,0.
    return A[i],f,None,0,1.
def ren_pose(hits,seq,yaw,t,**k):
    a,f,nx,u,_=swing_at(hits,seq,yaw,t);g,q=a.r(f);g={b:a.Y@v for b,v in g.items()};y=q[1]
    if nx and u>0:
        g2,q2=nx[0].r(nx[1]);y=y+(q2[1]-y)*u
        for b in g: 
            U,_,V=np.linalg.svd(g[b]*(1-u)+(nx[0].Y@g2[b])*u);g[b]=U@np.diag([1,1,np.linalg.det(U@V)])@V
    return a(0,pose=(g,y),**k)
def arc_trail(fn,cc,n=9,dt=.085):
    """the path of the blade over the last moments, from the pose itself"""
    act=actor('ren');q=[]
    for i in range(n):
        G=fn(S.lt-dt*(1-i/(n-1)));c,R=act.grip(*G);q.append((c+R[:,1]*.16,c+R[:,1]*.92))
    if sum(np.linalg.norm(q[i+1][1]-q[i][1]) for i in range(n-1))>.45: S.Fr.append(trail(q,cc))
def duel(t,td,hits,cams,ra,kb,loc,fire=0.,wr=(0,0,4)):
    """two performances played against each other; new camera set-up on hits"""
    h=[x for x in hits if x<=t];last=t-h[-1] if h else 9;n=len(h);cz=0. if loc=='roof' else -.6
    slow=lambda x:x
    S.lt=t;rp=lambda tt,off=(0,0,0):ren_pose(hits,SEQ if loc=='roof' else SEQ[4:]+SEQ,180,tt,hands=(.9,.9),look=(0,1.5,cz-1.),off=off);a=actor('ren');b=S.act('kur',*kb[0],pos=(0,0,cz-kb[1]),yaw=0,travel=kb[2]);Ga=rp(t);Ga[1][:]+=np.array([0,0,cz+ra[1]]);pk=Ga[1][0];rk=max(0,1-last/.22) if h else 0;Gb=b(td,(.9,.9),look=pk+np.array([0,.55,0]),lean=((1,0,0),-15*rk*rk),off=(0,0,-.10*rk))
    # keep them at arm's length
    d=(Ga[1][0]-Gb[1][0])*[1,0,1];L_=np.linalg.norm(d)+1e-6;want=1.42;mid=(Ga[1][0]+Gb[1][0])/2*[1,0,1];fix=d/L_*(want-L_)/2;shift_=np.array([0,0,cz+ra[1]])+fix;Ga[1][:]+=fix;Gb[1][:]-=fix
    if loc!='roof':
        sx=np.clip(mid[0],-.25,.25)-mid[0];Ga[1][:,0]+=sx;shift_=shift_+[sx,0,0];Gb[1][:,0]+=sx;mid[0]+=sx
    ang,r,hh,fov,rl=cams[min(n,len(cams)-1)] if last>.12 or not h else cams[min(n-1,len(cams)-1)]
    if h and last>.12: pass
    cam=orbit(mid+[0,1.20+hh*.10,0],r+.15-.12*min(1,last),ang+10*(t-(h[-1] if h else 0)),hh,fov+4,rl)
    if loc!='roof': cam=Cam(np.array([np.clip(cam.pos[0],-1.0,1.0),np.clip(cam.pos[1],.35,2.05),cam.pos[2]]),mid+[0,1.24,0],fov+6,rl)
    cam=jit(cam,1.+5*(1-seg(last,0,.22)))
    X=(Ga[1][BI['wrist.R']]+Gb[1][BI['wrist.L']])/2*.5+(mid+[0,1.35,0])*.5;lt=[(tuple(X),(1.,.5,.2) if fire else (.4,.7,1.),2.2,.5*(1-seg(last,0,.25)))]
    if loc=='roof': roof(cam,side=1 if n%2 else -1,pts=lt)
    else: rail(cam,.5,True,.3*sin(t*5),side=1 if n%2 else -1,pts=TRAIN(.5)['pts']+lt)
    S.put(a,Ga,dict(angry=1.,mouth='shout' if last<.2 else 'grit',mo=.6),fire=fire,wind=wr,t=td);tp,hl=S.tip.copy(),S.hilt.copy();S.put(b,Gb,dict(angry=.7,mouth='grin' if last<.3 else 'smirk',mo=.4),wind=(-wr[0],0,-wr[2]),t=td);S.sr=1.9;S.dofb=3 if fov>40 else 6
    if fire: S.Fr.append(fireb(hl,tp,.75))
    if any(-.075<=t-x<=.20 for x in hits): arc_trail(lambda tt:(lambda G:(G[0],G[1]+shift_))(rp(tt)),(255,140,50) if fire else (200,226,255))
    for i,x in enumerate(hits):
        u=t-x
        if 0<=u<.5: S.Fr.append(hit(X,u,i,s=.8))
    S.n=n;S.last_=last;S.X=X;return n,last
def f_even(): return True
def trail(q,cc):
    def f(c):
        try: A=[S.cam.proj(b) for a,b in q];B=[S.cam.proj(a*.45+b*.55) for a,b in q]
        except Exception: return
        if min(p[2] for p in A+B)<.1: return
        A=core.crv([p[:2] for p in A],6);B=core.crv([p[:2] for p in B],6);n=len(A);B=[(lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)) for i,(a,b) in enumerate(zip(A,B))]
        P=poly(A+B[::-1]);c.drawPath(P,paint(cc,.45,14,PLUS));c.drawPath(P,paint(cc,.75));C=[(a[0]*.7+b[0]*.3,a[1]*.7+b[1]*.3) for a,b in zip(A,B)];c.drawPath(poly(A+C[::-1]),paint(WH,.95))
    return f
@shot(3.0)
def s17(t,f,td):
    H_=[.42,.86,1.3,1.78,2.35];n,l=duel(t,td,H_,[(80,3.1,.0,44,0),(35,2.5,-.45,48,-7),(115,2.6,.5,46,6),(150,2.2,-.2,50,-8),(60,2.9,.9,44,4),(95,2.4,-.6,50,8)],(('02_08',170,1.9),.6,.4),(('14_02',400,1.9),.6,.3),'roof')
    rrain(110,ang=20,L=120)
    if l<.045 and n in(1,3,5): x,y,_=S.pt(S.X);return dict(ink_=dict(cx=x,cy=y,seed=S.d,inv=n==3,dens=110,hole=300))
    return dict(chroma=4*(1-seg(l,0,.2)),bloom=.5)
@shot(3.2)
def s18(t,f,td):
    b=S.act('kur','135_04',860,.05,(0,0,-.58),0);k=eo(seg(t,2.25,2.4));X=np.array([.27,1.44,-.10]);Gb=b(td,(.62,.9),arms=[('.L',X+[.02,-.05,-.06],(1,-.6,-.3))],look=(.15,1.5,1.2));h=Gb[1][BI['head']]+[0,.04,0]
    roof(jit(orbit(h*.55+X*.45,1.30-.05*t-.18*k,14-4*t,-.10,36,-4*k),.4 if t<2.25 else 1.5),side=-1,pts=[(tuple(X+[0,.05,.1]),(.12,.35,.45),1.1,.3)],rimc=(.6,.95,1.));T=S.T
    e=dict(angry=.6,open=1. if t>2.25 else .8,**lip(5,T,'smirk','grin' if T-VO[5]>2.2 else 'talk'))
    if t>2.25: e.update(wide=.4,glow=.8)
    S.put(b,Gb,e,wind=(0,1,-3),t=td);R=np.stack([(0,-1.,.05),(-.45,.05,-.9),(0,0,0)],1);y=np.array([-.10,.18,-.97]);y/=np.linalg.norm(y);x=np.array([0,-1.,0]);x-=(x@y)*y;x/=np.linalg.norm(x);R=np.stack([x,y,np.cross(x,y)],1);c=X-y*.58+[.0,.03,0];S.m+=[xf(SWORD[0],R,c),xf(SWORD[1],R,c)];S.dofb=11;S.sr=.9
    S.Fr.append(lambda c:(lambda q:(arcs(c,q[0],q[1],q[2]*.20,S.d,6,q[2]*.008),sparks(c,q[0],q[1],(td*1.3)%.45,S.d//6,26,q[2]*1.6,(255,190,90),q[2],.5,q[2]*.008)))(sp(X)));rrain(40,L=180,a=.3,w=3);return dict(bloom=.5)
@shot(1.2)
def s19(t,f,td):
    b=S.act('kur','135_07',92+ (0),1.25,(0,0,-.5),0,travel=.4);a=S.act('ren','90_18',70,.55,(0,0,.55),180,travel=.0);k=seg(t,.24,1.2);z=4.2*eo(k,2);u=max(0,t-.24)
    Gb=b(td,(.9,.9));Ga=a(max(0,td-.24),(.3,.8),off=(0,0,z),lift=.55*sin(min(1,k*1.15)*pi));m=np.array([0,1.05,.1+z*.48])
    roof(jit(orbit(m,3.2+1.5*eo(k),72,-.35,54,-6),1.5+6*(1-seg(t,.25,.7)) if t>.22 else .5),side=1);S.put(b,Gb,dict(angry=.8,mouth='grin'),wind=(0,0,-3),t=td);S.put(a,Ga,dict(angry=1.,open=.5,mouth='grit'),wind=(0,0,-7) if t>.24 else (0,0,3),t=td);S.sr=3;X=np.array([0,1.2,.35])
    if t>.24: S.Fr+=[hit(X,u,3,s=1.3,sparksc=CY),lambda c:arcs(c,*sp(X)[:2],sp(X)[2]*.5*(1+u),S.d,6,8)];S.blurbg=('dir',60,.02)
    rrain(80)
    if .24<=t<.40: x,y,_=S.pt(X);return dict(ink_=dict(cx=x,cy=y,seed=S.d,inv=(f//2)%2==1,dens=170,hole=240))
    return dict(chroma=8*(1-seg(t,.3,.8)) if t>.3 else 0)
@shot(1.9)
def s20(t,f,td):
    a=S.act('ren','77_16',395,.18,(0,0,3.),180,travel=0);k=eo(t/1.3,3);z=lerp(-1.6,2.6,k);G=a(td,(.05,.8),off=(0,0,z-0),look=(0,1.4,-6),aim=(-.9,.12,.6));r=G[1][0]
    roof(jit(Cam(r+[1.9-.2*t,-.30,-2.0+.5*k],r+[0,.24,.05],43,3),1.6*(1-seg(t,0,1))),side=-1);S.put(a,G,dict(angry=1.,mouth='grit'),wind=(0,0,-6*(1-k)),t=td);S.sr=1.6;S.dofb=3
    for i in range(8):
        u=t-i*.12
        if 0<u<.6: zz=lerp(-1.6,2.6,eo(i*.12/1.3,3))-3+3.0;S.Fr.append(wspl((r[0]+.15*(-1)**i,0,3.+zz-3.0-.35+0),u,i,.62*(1-i*.08),-.9))
    rrain(120);return {}
@shot(2.0)
def s21(t,f,td):
    k=eo(t/1.3,2);a=S.act('ren','02_08',820,.62,(0,0,0),180,travel=0,ground=False);G=a(td,(.75,.75),lift=1.2+2.6*k,off=(0,0,1.5-1.3*k),lean=((1,0,0),10),look=(0,1,-6),aim=(.1,.75,.66),two=True)
    turn(G[0],G[1],'upperleg01.L',ax([1,0,0],62*k));turn(G[0],G[1],'lowerleg01.L',ax([1,0,0],-98*k));turn(G[0],G[1],'upperleg01.R',ax([1,0,0],-12*k));turn(G[0],G[1],'lowerleg01.R',ax([1,0,0],-52*k));fl=.45<t<.75 or .85<t<.95;r=G[1][0]
    cam=Cam(r+[-.9+.35*t,-1.9+.35*t,-2.0],r+[0,.42,0],46,9-6*t);S.cam=cam;S.m+=ROOF()+[CITY()];S.skyim=sky(cam,'storm',dark=1.25 if not fl else 1.9,el=80);S.key(side=1,**NIGHT(key=(.5,.6,.85),shade=(.38,.46,.78),rim=1.,rimc=(.85,.96,1.)));S.put(a,G,dict(angry=1.,mouth='shout',mo=1.),wind=(0,-3,3),t=td,floor=-9);S.sr=2
    if fl: S.B.append(lambda c:(c.drawPaint(paint((150,215,255),.35)),bolt(c,(W*.75,-80),(W*.35,H+60),S.d,20,(190,230,255),7)))
    rrain(110,ang=-5,L=150);return dict(flash=.5 if .45<t<.5 or .85<t<.9 else 0,flashc=(225,245,255),bloom=.6)
@shot(2.0)
def s22(t,f,td):
    H_=[.15,.5,.85,1.2,1.5];n,l=duel(t,td,H_,[(70,2.8,-.3,50,0),(110,2.4,.4,50,-10),(40,2.6,-.5,50,10),(140,2.5,.8,48,-6),(65,2.2,-.6,54,12),(100,2.6,.2,48,-10)],(('02_09',150,2.6),.6,.4),(('14_01',2400,2.4),.6,.5),'roof')
    for i,h in enumerate(H_):
        u=t-h
        if 0<=u<.16: S.Fr.append(arc3(S.X+[0,-.1,.35],[(1,.2,0),(.9,-.5,0),(1,0,.3),(.2,1,0),(1,.6,0)][i],[(0,1,-.4),(.4,.9,-.5),(0,.2,-1),(0,.2,-1),(-.4,.8,-.4)][i],1.05,-70,130,u/.16,w=.20))
    rrain(110,ang=25)
    if l<.042 and n in(3,5): x,y,_=S.pt(S.X);return dict(ink_=dict(cx=x,cy=y,seed=n,inv=n==5,dens=90,hole=380))
    return dict(chroma=5*(1-seg(l,0,.15)),bloom=.5)
@shot(1.6)
def s23(t,f,td):
    b=S.act('kur','82_08',120,.3,(0,0,0),0);k=eo(seg(t,.35,.75));tg=np.array([.30,1.32,.42]);G=b(td,(.10+.92*k,.3),arms=[('.L',tg,(1,-.8,-.2))],look=(.2,1.4,1),thumb=(.2+.7*k,.4));turn(G[0],G[1],'wrist.L',ax([1,0,0],-34));p=(G[1][BI['finger3-1.L']]+G[1][BI['finger3-3.L']])/2;cam=jit(orbit(p+[0,-.02,0],1.0-.10*t,30-8*t,.10,30,8),.3+1.2*t);roof(cam,side=-1,pts=[(tuple(p+[0,.05,.05]),(.2,.55,.65),1.0,.5)],shade=(.55,.74,1.));S.put(b,G,dict(angry=.9,mouth='grin',glow=1.),wind=(0,3,0),t=td);S.dofb=13;S.sr=.6;S.line=.9
    def fxs(c):
        x,y,q=sp(p);glow(c,x,y,q*.26,CY,.25+.15*k);radial(c,x,y,S.d,int(40*k)+8,(140,230,255),q*.28,.3)
        for i in range(2+int(3*k)):
            r=random.Random(S.d*13+i);a=r.uniform(0,6.28);bolt(c,(x+cos(a)*1200,y+sin(a)*800),(x+cos(a)*150,y+sin(a)*150),r.random(),4+5*k)
        arcs(c,x,y,q*.13,S.d,8,8)
    S.Fr.append(fxs);return dict(bloom=.6,flash=.8*seg(t,1.45,1.6),flashc=(210,250,255))
@shot(2.6)
def s24(t,f,td):
    b=S.act('kur','82_08',120,.4,(0,0,-5.2),0);k=eo(seg(td,.05,.35));g=lambda s_:np.array([s_*lerp(.35,.52,k),lerp(1.0,2.02,k)+.02*sin(td*30),-5.2+.12]);G=b(td,(.12,.12),arms=[('.L',g(1),(1,.1,-.6)),('.R',g(-1),(-1,.1,-.6))],lean=((1,0,0),-8*k),look=(0,1.0,0))
    cam=jit(orbit(np.array([0,1.62,-5.2]),2.05-.1*t,-14+8*t,-1.0,44,-4),.8+1.2*t);S.cam=cam;S.m+=ROOF()+[CITY()];S.skyim=sky(cam,'storm',dark=1.2,el=80);P=G[1];hs=[P[BI['finger3-1'+s_]]+[0,.09,0] for s_ in('.L','.R')];S.key(side=1,**NIGHT(shade=(.62,.80,1.05),rim=1.,rimc=(.6,.95,1.),pts=[(tuple(h),(.3,.85,1.),2.4,.55) for h in hs]));S.put(b,G,dict(angry=1.,wide=.35,glow=1.,**lip(6,S.T,'grin','shout')),wind=(0,5,0),t=td);S.sr=1.5
    r_=np.random.RandomState(S.d)
    for i,h in enumerate(hs): S.Fr+=[orb(h,.08,sd=i*3),zap(h+[r_.uniform(-.8,.8),3.,0],h,S.d+i*7,.04)]
    if t>1.2: S.Fr.append(zap(hs[0],hs[1],S.d*3,.035))
    rrain(90,L=140);return dict(bloom=.6,flash=.25 if S.d%7==0 else 0,flashc=(200,245,255))
@shot(.9)
def s25(t,f,td):
    a=S.act('ren','135_04',860,.05,(0,0,2.5),180);roof(jit(Cam((2.2,.5,-1.6),(0,1.3,2.2),50,8),7),side=1,key=(.8,.95,1.1),rim=1.,rimc=(.9,1.,1.));S.put(a,a(td,(.3,.75),arms=[('.L',(-.12,1.75,2.2),(-1,0,.2)),('.R',(.14,1.6,2.15),(1,0,.2))],look=(0,3,1.5)),dict(angry=1.,wide=.8,mouth='shout',mo=1.),wind=(0,-6,0),t=td);S.sr=2
    def col_(c):
        x,y,k=sp((0,1.2,2.5));c.drawRect(skia.Rect(x-260,0,x+260,H),paint(CY,.55,90,PLUS));c.drawRect(skia.Rect(x-90,0,x+90,H),paint(WH,.95,30))
        for i in range(6): bolt(c,(x+random.Random(S.d+i).uniform(-420,420),-60),(x+random.Random(S.d*3+i).uniform(-160,160),H*.85),S.d*7+i,20)
    S.B.append(col_);x,y,_=S.pt((0,1.3,2.5))
    if t<.5: return dict(ink_=dict(cx=x,cy=y,seed=S.d,inv=(f//3)%2==0,dens=200,hole=200))
    return dict(bloom=.7,flash=seg(t,.5,.9)*1.)
@shot(1.9)
def s26(t,f,td):
    a=S.act('ren','90_12',470,.6,(0,0,0),180,travel=0,ground=False);cam=jit(Cam((9-.6*t,5.2,12),(0,1.6+.6*t,1),50,3*sin(t*3)),5*(1-seg(t,0,1.5)));u=td
    S.cam=cam;R=ROOF();S.m+=R+[CITY()];S.skyim=sky(cam,'storm',dark=1.1);S.key(side=1,**NIGHT(amb=(.4,.55,.8),pts=[((0,2.,1.),(.5,.9,1.2),11*(1-.5*t/1.9),0)]));S.put(a,a(td,(.2,.7),off=(-5.5*eo(t/1.9,1.5),1.6+2.8*sin(cl(t/1.9)*pi*.8),2.+3.*t),rot=((1,.2,.4),-160*t)),dict(open=0.,mouth='grit'),wind=(3,0,-3),t=td,floor=-9);S.focus=np.array([0,1.,1]);S.nc=1;S.sr=9
    S.m.append(chunks((0,.2,1.5),lambda r:r.normal(size=3)*[4.2,1.5,4.2]+[0,8.5,0],u,9,90,(.12,.75),('conc','concd','red','dark')))
    def smk(c):
        for i in range(6): x,y,k=sp((-3.2+i*1.3,.1,1.+.6*(i%2)));smoke(c,x,y,max(0,u-.03*i),i+3,k*.011,22,(78,106,158),(40,62,112),1.1,1.3,2.4,(24,40,80))
    S.B.append(smk);S.Fr.append(lambda c:shock(c,*sp((0,.1,1.5))[:2],200+2300*eo(t/1.6),seg(t,0,1.7),2,(190,240,255),.30,150));[S.Fr.append(zap((random.Random(S.d+i).uniform(-5,5),0,1),(random.Random(S.d*2+i).uniform(-6,6),4,0),S.d*5+i,.09)) for i in range(4)];rrain(50);return dict(bloom=.6,flash=1-seg(t,0,.35),flashc=(225,250,255))
@shot(1.9)
def s27(t,f,td):
    k=ei(t/1.9,1.7);y=lerp(-7,-20.5,k);a=S.act('ren','90_12',510,.3,(0,0,0),0,travel=0,ground=False);cam=Cam((2.4,-22,15.2),(.5,-8+1*t,14.6),62,5*t);S.cam=cam;S.m+=ROOF()+[CITY()];S.skyim=sky(cam,'storm',dark=1.4,el=95);S.key(side=1,**NIGHT(amb=(.30,.40,.62),shade=(.6,.74,1.)));G=a(td,(.15,.2),off=(.9,y-.9,15.0),rot=((1,.3,0),-20+38*t));S.put(a,G,dict(open=0.),'none',wind=(0,9,0),t=td,floor=-999);S.sr=2
    S.m.append(chunks((0,-1,13.6),lambda r:r.normal(size=3)*[2,1,1]+[0,-9,1.8],td*.9+.1,5,46,(.12,.6),('conc','concd','dark')));S.B.append(lambda c:(lambda q:(glow(c,q[0],q[1],600,CY,.6)))(sp((0,1,12))));rrain(90,ang=2,L=140);return dict(fade=seg(t,1.75,1.9))
# ================================================================ C. THE FALL
def fall(t,cam_rel,look_rel,fov,roll,v=24.,amb=(.26,.35,.56),c=None,**k):
    if c is None: S.fy=-30-v*t;c=np.array([0,S.fy,14.2])
    S.cam=Cam(c+cam_rel,c+look_rel,fov,roll);S.m+=[S.memo('tow',lambda:(lambda g:(g.box((0,-400,0),(28.6,900,24.6),'glass'),g.mesh(cast=0))[1])(Geo())),CITY()];S.skyim=sky(S.cam,'night');S.key(side=1,**NIGHT(amb=amb,**k));S.blurbg=('dir',90,pi/2+math.radians(roll));return c
@shot(3.7)
def s28(t,f,td):
    S.fy=-30-24*t;a=S.act('ren','90_12',500,.05,(0,0,0),90,travel=0,ground=False);G=a(td,(.12+.05*sin(td*3),.15),off=(0,S.fy-.92,14.2),rot=((0,0,1),12+4*sin(t*1.1)));turn(G[0],G[1],'upperleg01.L',ax([0,0,1],14*sin(td*2)));c=fall(t,np.array([1.5-.3*t,-.10,1.9]),np.array([0,-.05,0]),44,-9+2*t,c=G[1][BI['spine03']]);S.put(a,G,dict(open=0.,angry=.2),'none',wind=(0,16,0),t=td,floor=-9999)
    R=ax([0,1,.3],30+30*t)@ax([1,0,0],160);p=c+np.array([.35,.75,-.35]);S.m+=[xf(SWORD[0],R,p),xf(SWORD[1],R,p)];S.sr=1.8;S.Fr.append(lambda c_:[c_.drawLine(x,y,x+8,y+L_,paint((170,214,255),.22,stroke=w)) for x,y,L_,w in [(random.Random(S.d*40+i).uniform(0,W),random.Random(S.d*41+i).uniform(-300,H),random.Random(i).uniform(200,700),random.Random(i*3).uniform(1,4)) for i in range(34)]]);rrain(60,ang=-3,L=60,a=.5,stat=1);return dict(fade=1-seg(t,0,.3))
@shot(3.8)
def s29(t,f,td):
    y0=S.fy if False else 0;a=S.act('ren','90_12',500,.03,(0,0,0),90,travel=0,ground=False);S.fy=-120-24*t;G=a(td,(.1,.1),off=(0,S.fy-.92,14.2),rot=((0,0,1),12));hd=G[1][BI['head']]+G[0][BI['head']]@np.array([0,.05,.03]);n_=G[0][BI['head']]
    d=n_@np.array([.42,.10,.90]);cam=Cam(hd+d*(1.12-.04*t),hd,30);up=cam.R[1];cam=Cam(hd+d*(1.12-.04*t),hd,30,-62+3*t+math.degrees(math.atan2((n_@np.array([0,1.,0]))@cam.R[0],(n_@np.array([0,1.,0]))@cam.R[1]))*-1);S.cam=cam;S.m+=[S.memo('tow',lambda:(lambda g:(g.box((0,-400,0),(28.6,900,24.6),'glass'),g.mesh(cast=0))[1])(Geo())),CITY()];S.skyim=sky(cam,'night');S.key(side=1,**NIGHT());S.blurbg=('dir',120,1.2);S.dofb=9
    S.put(a,G,dict(open=0.,angry=.15,**lip(7,S.T,'flat','talk',1.6)),'none',wind=tuple(-d*1.2+n_@np.array([0,1.3,0])),t=td,floor=-9999,carry=(0,-24/FPS,0));S.sr=.7
    def dr(c):
        r=random.Random(4)
        for i in range(46):
            x=r.uniform(0,W);y=(r.uniform(0,H)-t*r.uniform(10,60))%H;q=r.uniform(3,13);c.drawOval(skia.Rect(x-q,y-q,x+q,y+q),paint((120,170,220),.7));c.drawCircle(x-q*.3,y-q*.35,q*.32,paint(WH));c.drawOval(skia.Rect(x-q,y-q,x+q,y+q),paint((20,40,90),stroke=1.6))
    S.Fr.append(dr);return {}
@shot(2.1)
def s30(t,f,td):
    a=S.act('ren','82_08',300,.0,(0,0,0),0);o=0. if td<.5 else eo(seg(td,.5,.62));G=a(td,look=(0,1.46,2));n_=G[0][BI['head']];h=G[1][BI['head']]+n_@np.array([.028,.045,.09]);on=seg(td,.55,.9);S.cam=jit(Cam(h+n_@np.array([-.10+.02*t,.0,.42-.03*t]),h,26,-9),1.0*(1-seg(td,.5,.9)) if td>.5 else 0)
    S.skyim=np.full((H,W,3),(12,16,34),np.uint8);S.key(side=-1,**NIGHT(key=(lerp(.88,1,on),lerp(.92,.90,on),lerp(1,.80,on)),shade=(lerp(.8,1.,on),lerp(.88,.70,on),lerp(1.,.72,on)),rimc=(1.,.72,.4) if on>.3 else (.6,.8,1.)));S.put(a,G,dict(open=round(o,1),angry=1.,wide=.3*o,glow=round(1.2*o,1)),'none',wind=(0,4,0),t=td);S.sr=.4;S.line=1.2
    if td>.5: k=seg(td,.5,2.1);S.Fr.append(lambda c:(embers(c,td,2,int(80*k)+10),flame(c,900,1260,2600,380*eo(k*2),td,S.d)));S.B.append(lambda c:glow(c,900,900,1300,OR,.5*eo(k*3)))
    return dict(bloom=.5,grade='warm' if td>.6 else 'ref',flash=.6*(1-seg(t,.5,.7)) if t>.5 else 0,flashc=(255,220,170))
FIREL=dict(key=(1.04,.90,.78),shade=(1.02,.70,.70),rim=1.,rimc=(1.,.70,.34))
@shot(2.9)
def s31(t,f,td):
    c=fall(t+3,np.array([-1.35+.2*t,-.55,1.75]) if t>.55 else np.array([-.55,.25,.85]),np.array([-.10,.62,.1]) if t>.55 else np.array([.0,.62,.1]),46 if t>.55 else 34,10-3*t,amb=(.55,.36,.32),**FIREL);a=S.act('ren','135_09',470,.03,(0,0,0),20,travel=0,ground=False);u=max(0,t-.55);on=t>.3
    b0=np.array([0,S.fy-.95,14.2]);hand=b0+np.array([-.42,1.62 if t>.55 else 1.50,.42]);G=a(td,(.8,.25+.5*eo(seg(td,.1,.25))),off=b0,arms=[('.R',hand,(-1,-.5,0)),('.L',b0+np.array([.45,1.0,-.1]),(1,-.2,-.6))],aim=(-.62,.60,-.20),look=c+np.array([-1.2,.2,2.5]));turn(G[0],G[1],'upperleg01.L',ax([1,0,0],-35));turn(G[0],G[1],'lowerleg01.L',ax([1,0,0],60))
    S.put(a,G,dict(angry=1.,glow=1.,wide=.3,**lip(8,S.T,'grit','shout')),fire=1. if on else 0.,wind=(0,14,0),t=td,floor=-9999);S.sr=1.8
    if on:
        S.Fr.append(fireb(S.hilt,S.tip,1.25+.4*eo(u*2)));k=eo((t-.3)/.35)
        S.B.append(lambda q:(q.drawPaint(paint((255,110,40),.16,0,PLUS)),[flame(q,W/2+(i-2)*420,H+90,620,(640+360*(2-abs(i-2)))*k,td,i+S.d*7,a=.9) for i in range(5)]));S.Fr.append(lambda q:embers(q,td,3,90,up=700))
    return dict(grade='warm' if on else 'ref',bloom=.5,flash=.8*(1-seg(t,.3,.45)) if t>.3 else 0,flashc=(255,236,190))
def viaduct(cam,sp_=22.,kind='nightlit',**k):
    S.cam=cam;q,v=S.memo('trout',train_out);S.m+=[v,S.memo('cityv',lambda:city(4,True,150,60,keep=lambda x,z,w,l:abs(x)<34)),q];S.skyim=sky(cam,kind);S.key(side=1,**NIGHT(**k));return q
@shot(1.5)
def s32(t,f,td):
    cam=jit(Cam((13-1.5*t,7.2,15),(0,2.6,-4),50,-4),0 if t<1.05 else 7);viaduct(cam,amb=(.30,.36,.50) if t<1.05 else (.85,.58,.42));S.focus=np.array([0,2.,-4]);S.nc=1;S.sr=10;k=ei(t/1.05,1.6);A=np.array([-5,17.,-24]);B_=np.array([0,2.6,-4.]);P=lambda q:A+(B_-A)*q;u=t-1.05
    if u<0:
        def com(c):
            for i in range(18):
                q=max(0,k-.035*i);x,y,z=sp(P(q));flame(c,x,y+z*.8,z*3.*(1-i/20),z*4.4,td,i+S.d*3,a=1-i/19,lean=-.3)
            x,y,z=sp(P(k));glow(c,x,y,420,OR,.9);c.drawCircle(x,y,18+z*.4,paint(WH,1,8))
        S.Fr.append(com)
    else:
        S.m.append(chunks(B_,lambda r:r.normal(size=3)*[6,3,6]+[0,9,0],u,4,80,(.2,1.2),('trainb','trains','dark','steel')));S.Fr.append(lambda c:(lambda q:([flame(c,q[0]+(i-4)*130,q[1]+70,300,720*eo(u/.25)*(1-abs(i-4)/6),td,i+S.d*3) for i in range(9)],shock(c,q[0],q[1],200+2600*u,u/.6,4,(255,220,160),.3,150)))(sp(B_)));S.blurbg=('zoom',.05,*S.pt(B_)[:2])
    S.Fr.append(lambda c:embers(c,td,8,40));return dict(grade='warm' if u>0 else 'ref',bloom=.6,flash=.9*(1-seg(t,1.05,1.3)) if t>1.05 else 0,flashc=(255,240,210))
# ================================================================ D. THE TRAIN
@shot(1.6)
def s33(t,f,td):
    a=S.act('ren','77_16',430,.35,(0,0,.4),180,travel=0);k=eo(seg(td,.7,1.1));G=a(td,(.05,.8),look=(0,1.4,-5),aim=lerp(np.array([-.95,.1,.3]),np.array([-.6,.75,-.3]),k));rail(jit(Cam((.75,.42,-2.5+.25*t),(0,.85,.3),52,-6),5*(1-seg(t,0,.8))),.5,True,.7*(1-t/1.6)*sin(t*9),side=-1,**{**FIREL,'pts':TRAIN(.45)['pts']+[((0,.5,.8),(1.3,.62,.25),4.5,.35)]});S.put(a,G,dict(angry=1.,glow=1.,mouth='grit'),fire=1.,wind=(0,5,0),t=td);S.sr=2
    S.B.append(flames([(x,0,z) for x,z in((-1.,1.6),(-.4,2.2),(.4,2.),(1.,1.5),(-.9,.5),(.95,.2))],.8,1.25*(1-.3*t/1.6)));S.Fr.append(fireb(S.hilt,S.tip,.8));S.m.append(chunks((0,2.2,.4),lambda r:r.normal(size=3)*[1.2,1,2.2],td,6,46,(.03,.15),('wall2','steel','vent'),floor=0));S.Fr.append(lambda c:embers(c,td,3,70));return dict(grade='warm',bloom=.5,flash=.8*(1-seg(t,0,.3)),flashc=(255,236,200))
@shot(3.5)
def s34(t,f,td):
    b=S.act('kur','82_08',300,.6,(0,0,-6.6),0);lg=S.T-VO[9]<1.;G=b(td,(.3,.3),look=(0,1.42,-3.),off=(0,(.012*abs(sin(td*19)) if lg else 0),0),lean=((1,0,0),(-9 if lg else 5)));h=G[1][BI['head']]+[0,.03,0];rail(orbit(h+[0,-.04,0],1.12-.075*t,-6+4*t,-.12,32,-5+1.5*t),.45,True,.15*sin(t*4),side=1,rimc=(.6,.95,1.),rim=1.);S.put(b,G,dict(angry=.9,open=1.,wide=.45,glow=1.,**lip(9,S.T,'grin','grin' if lg else 'shout')),wind=(0,2,2),t=td);S.dofb=9;S.sr=.8;S.B.append(lambda c:(arcs(c,W/2,H*.9,700,S.d,6,8),bolt(c,(W*.2,-60),(W*.3,H*.9),S.d,9) if S.d%9<2 else None));S.Fr.append(lambda c:embers(c,td,5,22));return dict(bloom=.5)
@shot(1.9)
def s35(t,f,td):
    a=S.act('ren','104_56',6,1.4,(0,0,7.6),180,travel=1.0);b=S.act('kur','104_56',34,1.4,(0,0,-10.),0,travel=1.0);Ga=a(td,(.8,.8),aim=(-.25,-.2,.95),look=(0,1.35,-9));Gb=b(td,(.9,.9),look=(0,1.4,9))
    if t<.95: r=Ga[1][0];cam=jit(Cam((.42,1.28,r[2]+2.1),(-.05,1.12,r[2]-4),58,-5),1.6);bl=('zoom',.16,W/2,H*.48)
    else: r=Ga[1][0];cam=jit(Cam((-.35,.95,r[2]-2.0+.2*t),(.0,1.28,r[2]),58,7),1.6);bl=('zoom',.16,W/2,H*.48)
    rail(cam,.55,True,.35*sin(t*7),side=1);S.put(a,Ga,dict(angry=1.,glow=1.,mouth='shout',mo=.8),fire=1.,wind=(0,0,10),t=td);S.Fr.append(fireb(S.hilt,S.tip,.9));p=S.last['root'].copy();S.put(b,Gb,dict(angry=.9,glow=1.,mouth='grin'),wind=(0,0,-10),t=td);q=S.last;S.focus=p+[0,0,-1.];S.nc=1;S.sr=3;S.blurbg=bl
    if S.pt(q['chest'])[2]>.3: S.B.append(lambda c:[bolt(c,sp(q['chest'])[:2],(sp(q['chest'])[0]+random.Random(S.d+i).uniform(-600,600),random.Random(S.d*2+i).uniform(0,H)),S.d*5+i,7) for i in range(4)]);S.Fr.append(orb(q['hL'],.06))
    return dict(bloom=.5,flash=.5*(1-seg(t,0,.12))+seg(t,1.8,1.9)+(.5*(1-seg(t,.95,1.02)) if t>.95 else 0))
@shot(4.6)
def s36(t,f,td):
    H_=[.2,.55,.9,1.25,1.75,2.1,2.45,2.95,3.3,3.75,4.15];C=[(20,2.2,-.2,60,0),(-28,1.9,.3,62,-9),(160,2.0,-.5,62,8),(35,1.7,-.6,64,-12),(-15,2.4,.5,56,6),(195,2.1,.1,60,-7),(-40,1.7,-.5,64,14),(12,2.6,.6,54,0),(170,1.9,-.55,64,-14),(-25,2.2,.35,60,9),(30,1.8,-.4,64,-6),(5,2.4,.0,56,4)]
    n,l=duel(t,td,H_,C,(('02_08' if t<2.1 else '02_09',620 if t<2.1 else 150,2.1),.6,.15),(('14_02' if t<2.1 else '14_01',1450 if t<2.1 else 2900,2.0),.6,.15),'train',1.,(0,0,5));S.Fr.append(lambda c:embers(c,td,4,34))
    if S.d%3==0: S.Fr.append(zap((-1.3,2.1,S.X[2]-1),S.X,S.d,.02))
    for i,h in enumerate(H_):
        if 0<=t-h<.5 and i%2: S.m.append(chunks(S.X+[(.9 if i%4==1 else -.9),.3,0],lambda r,i=i:r.normal(size=3)*[1.2,1.2,1.6]+[(-1.5 if i%4==1 else 1.5),1.5,0],t-h,i,24,(.02,.12),('pane','steel','wall2')))
    if l<.045 and n in(1,4,7,9,11): x,y,_=S.pt(S.X);return dict(ink_=dict(cx=x,cy=y,seed=n*7,inv=n in(4,9),dens=130,hole=300))
    return dict(bloom=.5,chroma=6*(1-seg(l,0,.2)))
@shot(2.3)
def s37(t,f,td):
    z=6*t;q,v=S.memo('trout',train_out);cam=Cam((8.8-.3*t,1.8,-3+1.2*t),(0,1.25,-1+1.2*t),44,1.5);S.cam=cam;S.skyim=sky(cam,'nightlit',shift=t*.02,blur=90);S.m+=[q];S.key(side=1,**NIGHT());S.focus=np.array([0,1.,0]);S.nc=1;S.sr=9;H_=[.25*(i+1) for i in range(8)];n=len([x for x in H_ if x<=t]);l=t-H_[n-1] if n else 1
    im,dp,cm=render(S.m,S.cam,S.L,S.skyim,None,shadow_c=S.focus,shadow_r=S.sr,line=S.line,linec=S.linec);keep=S.m;S.m=[];zc=-1.2+1.2*t
    a=S.act('ren','02_08',620,2.1,(.75,0,zc+.6),180,travel=.3);b=S.act('kur','14_02',1450,2.0,(.75,0,zc-.6),0,travel=.3)
    for x_,sg in((a,1),(b,-1)):
        G=x_(td,(.8,.8));G[1][:]+=np.array([.75,0,zc+sg*(.58+.12*sin(t*13))])-G[1][0]*[1,0,1];S.put(x_,G,{},wind=(0,0,3*sg),t=td)
    S.focus=np.array([.75,1,zc]);S.nc=1;w=np.zeros((H,W,3),np.uint8);_,_,a2=render(S.m,S.cam,S.L,w,None,shadow_c=S.focus,shadow_r=2.,line=0.);win=(im.min(2)>150)&(np.arange(H)[:,None]>H*.25);k_=(a2/255.*win)[...,None];im=(im*(1-k_)+np.array([26,40,74])*k_).astype(np.uint8);S.two=(np.ascontiguousarray(im),dp,cm);S.m=keep
    def ins(c):
        if n: 
            zz=-5+((n*5.3)%13);cc=OR if n%2 else CY;x,y,k=sp((1.5,1.35,zz));glow(c,x,y,k*2.6,cc,.95*(1-seg(l,0,.24)));sparks(c,x,y,l,n,40,k*6,(255,190,90) if n%2 else CY,k*4,.4,5);
            if l<.12: slash(c,x,y,k*1.0,-120+n*70,30+n*70,l/.12*.8,cc,k*.30)
        for i in range(5): x0,y0,k=sp((3.2,0,((i*20-t*46)%100)-50));c.drawRect(skia.Rect(x0-k*.12,-50,x0+k*.12,H+50),paint((10,14,30),.92,k*.10))
    S.Fr.append(ins);S.Fr.append(lambda c:hspeed(c,S.d,26,(170,200,240),.22,0));return dict(bloom=.6,flash=seg(t,2.15,2.3))
@shot(2.0)
def s38(t,f,td):
    clash(t,td,64+50*eio(t/2.),1.5,fire=1.,loc='train',er=dict(angry=1.,mouth='shout',mo=.7,glow=1.),ek=dict(angry=1.,wide=.3,glow=1.,mouth='grin'),pr=-.12);S.Fr.append(lambda c:embers(c,td,4,40));x,y,_=S.pt((0,1.5,-1.))
    if t<.13: return dict(ink_=dict(cx=x,cy=y,seed=S.d,inv=f%4<2,dens=170,hole=230))
    return dict(bloom=.5,chroma=6*(1-seg(t,0,.5)),flash=seg(t,1.85,2.))
@shot(2.0)
def s39(t,f,td):
    k=eo(t/1.1);a=S.act('ren','77_16',430,.12,(0,0,0),180,travel=0);b=S.act('kur','135_04',860,.1,(0,0,0),0,travel=0);za,zb=-1+lerp(.8,3.3,k),-1-lerp(.8,3.1,k);rail(jit(Cam((-.55,.60,za-2.1+.15*t),(.20,1.08,za),56,-3),2.5*(1-k)),.42,True,.4*(1-k)*sin(t*8),side=1);S.put(a,a(td,(.05,.8),off=(.28,0,za),look=(0,1.4,-5),aim=(-.8,.15,.55)),dict(angry=1.,mouth='grit'),fire=1.,wind=(0,0,-5*(1-k)),t=td);S.Fr.append(fireb(S.hilt,S.tip,.7));S.put(b,b(td,(.3,.8),off=(0,0,zb),look=(0,1.3,3)),dict(angry=1.,glow=.8,mouth='grin'),wind=(0,0,5*(1-k)),t=td);hL=S.last['hL'];S.focus=np.array([0,.9,0]);S.nc=1;S.sr=4
    S.Fr.append(orb(hL,.05));S.Fr.append(lambda c:[sparks(c,*sp((.28+s_*.15,.03,za-.2))[:2],(td*2)%.4,S.d//3+s_,30,900,(255,180,80),900,.4,5,math.pi+.6,.5) for s_ in(0,1)] if t<1. else None);S.Fr.append(lambda c:embers(c,td,3,24));return dict(flash=1-seg(t,0,.25))
@shot(2.4)
def s40(t,f,td):
    b=S.act('kur','82_08',120,.4,(0,0,-1.),0);g=lambda s_:np.array([s_*.42,1.98+.02*sin(td*30),-.9]);k=eo(seg(td,0,.3));G=b(td,(.12,.12),arms=[('.L',g(1),(1,.1,-.6)),('.R',g(-1),(-1,.1,-.6))],lean=((1,0,0),-10),look=(0,3,1),lift=.35*eo(t/1.5));cam=jit(Cam((.45,.45,1.5-.2*t),(0,1.72,-1.05),60,-7+4*t),1+3*t);S.cam=cam;S.m+=TR(hole=HOLE,broken=True)+[straps(.5*sin(t*8),HOLE)];S.skyim=sky(cam,'storm',shift=t*.03,dark=1.3,el=80);hs=[G[1][BI['finger3-1'+s_]]+[0,.09,0] for s_ in('.L','.R')];S.key(side=1,**TRAIN(.35,shade=(.62,.80,1.05),rim=1.,rimc=(.6,.95,1.),pts=TRAIN(.3)['pts']+[(tuple(h),(.35,.95,1.15),3.4,.5) for h in hs]));S.mirror=0.
    S.put(b,G,dict(angry=1.,glow=1.,mouth='grin'),wind=(0,6,0),t=td);S.sr=2;r_=np.random.RandomState(S.d);n=int(2+t*1.2)
    for i in range(n): S.Fr.append(zap((r_.uniform(-1.,1.),5.5,-1+r_.uniform(-1.5,1.5)),hs[i%2],S.d*11+i,.03+.02*t,CY,4))
    for i,h in enumerate(hs): S.Fr.append(orb(h,.07+.03*t,sd=i))
    S.m.append(chunks((0,.1,-1),lambda r:r.normal(size=3)*[.6,.3,.9]+[0,.7,0],td,3,26,(.03,.16),('wall2','vent'),grav=-.6));return dict(bloom=.6,flash=.3 if S.d%6==0 else 0,flashc=(200,245,255))
@shot(2.4)
def s41(t,f,td):
    b=S.act('kur','82_08',300,.5,(0,0,-1.),0);G=b(td,(.12,.9),look=(0,1.45,2),lean=((1,0,0),8),arms=[('.L',np.array([.52,1.55,-.55]),(1,-.2,-.6))]);h=G[1][BI['head']]+[0,.03,0];rail(jit(orbit(h,1.0-.05*t,14-5*t,-.09,33,6),1.4),.35,True,.5*sin(t*8),side=1,shade=(.60,.80,1.08),rim=1.,rimc=(.6,.95,1.),pts=TRAIN(.3)['pts']+[(tuple(h+[.6,.1,.4]),(.2,.55,.65),2.,.3)]);S.put(b,G,dict(angry=1.,open=1.,wide=.5,glow=1.,**lip(10,S.T,'grit','shout',1.3)),wind=(0,4,3),t=td);S.sr=.9;S.dofb=8;S.B.append(lambda c:(glow(c,W/2,200,1200,CY,.4),radial(c,W/2,H*.42,S.d,46,(170,240,255),620,.35)));S.Fr.append(lambda c:[bolt(c,(random.Random(S.d+i).choice((-1,1))*W*.5*random.Random(S.d+i).uniform(.5,1)+W/2,-50),(random.Random(S.d*2+i).choice((-1,1))*W*.5+W/2,H+50),S.d*5+i,8,CY,3,.9) for i in range(3)]);return dict(bloom=.5,chroma=4)
@shot(2.2)
def s42(t,f,td):
    a=S.act('ren','135_01',4014,.02,(0,0,3.6),180,travel=0);k=eio(t/2);G=a(td,(.8,.8),look=(0,1.3,-4),lean=((1,0,0),-10-8*k),arms=[('.R',np.array([-.10,.98,3.75]),(-1,-.2,.5)),('.L',np.array([.05,1.0,3.62]),(1,-.4,0))],aim=(-.35,.05,.94));rail(jit(Cam((-.72+.08*t,.48,1.55+.1*t),(.02,1.10,3.7),58,5),.5+1.*k),.35,True,.3*sin(t*6),side=-1,**{**FIREL,'pts':TRAIN(.3)['pts']+[((0,.4,4.2),(1.3,.6,.22),4.,.35)]});S.put(a,G,dict(angry=1.,open=.3 if td<1.2 else 1.,glow=1.2,mouth='grit'),fire=1.,wind=(0,4*k,0),t=td);S.sr=1.7;S.B.append(flames([(x,0,z) for x,z in((-1.,4.6),(-.5,5.2),(0,5.5),(.5,5.2),(1.,4.6),(-1.1,3.6),(1.1,3.5))],.7,.35+1.2*k));S.Fr.append(fireb(S.hilt,S.tip,.5+.8*k));S.Fr.append(flames([(-.5,-.02,2.7),(.45,-.02,2.6)],.35,.35*k));S.Fr.append(lambda c:embers(c,td,6,80,up=500));return dict(grade='warm',bloom=.5)
@shot(2.3)
def s43(t,f,td):
    a=S.act('ren','82_08',300,.4,(0,0,.4),180);G=a(td,(.8,.8),look=(0,1.44,-3),lean=((1,0,0),-7));h=G[1][BI['head']]+[0,.03,0];rail(jit(orbit(h,1.02-.06*t,180-8+5*t,-.10,32,-4),1.2),.3,True,.3,side=-1,**{**FIREL,'pts':TRAIN(.2)['pts']+[(tuple(h+[0,-.8,.6]),(1.4,.62,.22),3.,.35)]});S.put(a,G,dict(angry=1.,open=1.,wide=.25,glow=1.4,**lip(11,S.T,'grit','shout',1.3)),'none',wind=(2.5,1.5,3),t=td);S.sr=.9;S.dofb=8;S.B.append(lambda c:([flame(c,i*320,H+110,460,620+140*sin(i),td,i+S.d*3) for i in range(7)],radial(c,W/2,H*.42,S.d,50,(255,170,80),620,.35)));S.Fr.append(lambda c:(embers(c,td,7,80,up=900),[flame(c,-60+i*680,H+190,380,400,td,i+S.d*5,a=.9) for i in range(4)]));return dict(grade='warm',bloom=.5,chroma=4,flash=.5*(1-seg(t,0,.12)))
@shot(2.1)
def s44(t,f,td):
    n=int(t/.35);u=t-n*.35;k=ei(cl((t-1.4)/.7),1.4)
    if t<1.4:
        left=n%2==0;w,yw,z0=('ren',180,5.5) if left else('kur',0,-7.5);a=S.act(w,'104_56',6 if left else 34,1.5,(0,0,z0),yw,travel=1.);tt=td;G=a(tt,(.85,.85),look=(0,1.3,z0+(-9 if left else 9)),aim=(-.3,-.1,.95) if left else None);r=G[1][0];sg=-1 if left else 1
        rail(jit(Cam((.32*sg,1.0,r[2]+sg*(1.9-1.5*u)),(0,1.30,r[2]),58,8*sg),2.5),.4,True,.4,side=sg,**(FIREL if left else dict(shade=(.62,.80,1.05),rimc=(.6,.95,1.),rim=1.)));S.put(a,G,dict(angry=1.,glow=1.2,mouth='shout',mo=1.),fire=1.,wind=(0,0,-sg*11),t=td);S.blurbg=('zoom',.2,W/2,H*.5);S.sr=1.8
        if left: S.Fr.append(fireb(S.hilt,S.tip,1.1));S.B.append(flames([(x,0,r[2]+z) for x,z in((-.8,1.),(-.2,1.4),(.4,1.2),(.9,.9))],.8,1.5))
        else: q=S.last;S.Fr.append(orb(q['hL'],.09));S.B.append(lambda c:[bolt(c,sp(q['chest'])[:2],(random.Random(S.d+i).uniform(0,W),random.Random(S.d*3+i).uniform(0,H)),S.d*3+i,12) for i in range(6)])
        return dict(grade='warm' if left else 'ref',bloom=.5,chroma=5,flash=.6*(1-seg(u,0,.07)))
    a=S.act('ren','104_56',6,1.5,(0,0,3.),180,travel=.0);b=S.act('kur','104_56',34,1.5,(0,0,-5.),0,travel=.0);za,zb=lerp(.9,-.35,k),lerp(-4.2,-1.65,k);rail(jit(Cam((-.95,1.30,2.5-1.2*k),(.15,1.15,-1.3),64,-6),2+5*k),.4,True,.4,side=1,pts=TRAIN(.35)['pts']+[((0,1.3,-1),(1.,.8,.9),3.*k+.1,.4)]);S.put(a,a(td,(.8,.8),off=(0,0,za-3.),look=(0,1.4,-9),aim=(-.2,.3,.9)),dict(angry=1.,mouth='shout',mo=1.),fire=1.,wind=(0,0,10),t=td);S.Fr.append(fireb(S.hilt,S.tip,1.2));S.put(b,b(td,(.1,.9),off=(0,0,zb+5.),look=(0,1.4,9),arms=[('.L',np.array([.12,1.4,zb+.62]),(1,-.4,0))]),dict(angry=1.,mouth='shout',mo=1.),wind=(0,0,-10),t=td);hL=S.last['hL'];S.Fr.append(orb(hL,.14));S.B.append(lambda c:[bolt(c,sp(hL)[:2],(random.Random(S.d+i).uniform(0,W),random.Random(S.d*3+i).uniform(0,H)),S.d*3+i,10) for i in range(5)]);S.focus=np.array([0,1.,-1.]);S.nc=1;S.sr=3.5;S.blurbg=('zoom',.12+.1*k,W/2,H*.5);return dict(bloom=.6,flash=seg(t,2.,2.1))
@shot(.75)
def s45(t,f,td):
    clash(t,td,60+60*t,1.4,fire=1.,loc='train',er=dict(angry=1.,mouth='shout',mo=1.),ek=dict(angry=1.,mouth='shout',mo=1.));x,y,_=S.pt((0,1.45,-1.));return dict(ink_=dict(cx=x,cy=y,seed=S.d,inv=(f//2)%2==0,dens=240,hole=170,accent=(226,40,44) if (f//2)%4==3 else None))
@shot(2.0)
def s46(t,f,td):
    a=S.act('ren','135_09',470,.03,(1.35+.1*eo(t),0,0),90,travel=0);b=S.act('kur','135_09',604,.03,(-1.35-.1*eo(t),0,0),-90,travel=0);S.cam=Cam((0,.95,6.2-.1*t),(0,1.0,0),34);S.skyim=np.full((H,W,3),250,np.uint8);S.L=Light(dir=(.2,.8,.5),key=(.0,.0,.0),shade=(.0,.0,.0),rim=0,fog=0,fogc=(1,1,1));S.linec=(.03,.03,.06);S.put(a,a(td,(.8,.8),aim=(.95,.12,.1)),{},wind=(-3*(1-t/2),0,0),t=td);S.put(b,b(td),{},wind=(3*(1-t/2),0,0),t=td);S.m=[q for q in S.m];S.sr=3;g=S.pt((0,0,0))[1]
    def fr(c):
        c.drawLine(0,g,W,g,paint((20,20,36),.45,stroke=3))
        if t<1.2: ink(c,[(120,620),(960,540),(1800,580)],lerp(34,2,eo(t/1.1)),(226,36,44),1,.2,.2)
        r=random.Random(2)
        for i in range(24): x=r.uniform(100,1800);y=r.uniform(100,900)+t*30;q=r.uniform(3,9);c.drawOval(skia.Rect(x-q,y-q*1.4,x+q,y+q*1.4),paint((20,20,40),.75))
        if t>1.35:
            x,y,_=sp((-1.36,1.12,0));u=t-1.35;RD=(196,20,34);ink(c,[(x+70,y-70),(x,y),(x-74,y+58)],15*min(1,u/.05),RD,1,.3,.3);r=random.Random(8)
            for i in range(70):
                a=r.uniform(-2.5,-.35);v=r.uniform(200,1250);q=r.uniform(3,17)*(1-.35*u);px,py=x+cos(a)*v*u*(1-.35*u),y+sin(a)*v*u*.8+1250*u*u*r.uniform(.6,1.1);vx,vy=cos(a)*v,sin(a)*v*.8+2500*u;L_=min(70,q*3.2);n_=math.hypot(vx,vy)+1e-6
                if py<g: ink(c,[(px-vx/n_*L_,py-vy/n_*L_),(px,py)],q*1.5,RD,1,.1,.9)
                else: c.drawOval(skia.Rect(px-q*1.6,g-2,px+q*1.6,g+5),paint(RD))
            for k in range(5): an=-2.3+k*.42;e=eo(cl(u/.16));ink(c,[(x,y),(x+cos(an)*110*e,y+sin(an)*90*e),(x+cos(an+.12)*300*e,y+sin(an+.12)*215*e)],24*(1-.5*cl(u/.6)),RD,1,.9,.05)
    S.Fr.append(fr);return dict(grade='flat',bloom=0,vig=False,flash=seg(t,1.75,2.))
# ================================================================ E. DAWN
def dawn(cam,side=1,**k):
    S.cam=cam;S.m+=TR(hole=HOLE,broken=True,lit=False);S.m.append(straps(.03*sin(S.T*1.3),HOLE));S.skyim=sky(cam,'dawn',shift=.0);S.mirror=0.;S.L=Light(dir=(.75,.55,.35 if cam.R[2][2]<0 else -.35),**DAWNL_(**k))
def motes(t,n=30):
    def f(c):
        r=random.Random(5)
        for i in range(n): x=(r.uniform(0,W)+t*22)%W;y=(r.uniform(0,H)-t*16)%H;c.drawCircle(x,y,r.uniform(2,6),paint((255,246,220),.6,2))
    return f
def rays(c):
    for i in range(5): x=W*(.95-.22*i);c.drawPath(poly([(x,-20),(x+150,-20),(x-420,H+20),(x-700,H+20)]),paint((255,226,170),.10,30,SCREEN))
@shot(3.4)
def s47(t,f,td):
    k=eio(seg(td,1.55,2.25));st=eo(seg(td,.25,.7));a=S.act('ren','82_08',300,.4,(.85,0,-2.6),195);b=S.act('kur','82_08',120,.4,(-.05,0,.2),12);dawn(Cam((-.55+.12*t,1.12-.12*k,3.15-.22*t),(.06,1.12-.30*k,0),46));S.put(a,a(td,(.4,.75),aim=(.1,-.9,-.3)),dict(angry=.2,open=.6),wind=(1,0,.6),t=td)
    kw=dict(lift=-.52*k,lean=((1,0,0),9*st+15*k+1.2*sin(td*7)*st),look=(.1,1.0-.55*k,2.2));G0=b(td,(.3,.3),**kw);bp=G0[1][BI['spine04']]+G0[0][BI['spine04']]@np.array([.055,.045,.165]);Gb=b(td,(.35,.4),arms=[('.L',lerp(G0[1][BI['wrist.L']],bp+G0[0][0]@np.array([.075,.015,.03]),st),(1,-.35,-.2))],**kw)
    for sd in('.L','.R'): turn(Gb[0],Gb[1],'upperleg01'+sd,Gb[0][0]@ax([1,0,0],-(74 if sd=='.L' else 12)*k)@Gb[0][0].T);turn(Gb[0],Gb[1],'lowerleg01'+sd,Gb[0][0]@ax([1,0,0],(84 if sd=='.L' else 92)*k)@Gb[0][0].T)
    co=td>1.2;S.put(b,Gb,dict(angry=.7,open=.35 if co else .7,sad=.5,mouth='grit' if td<1.15 else ('shout' if td<1.5 else 'grit'),mo=.5,blood=int(co)),wind=(1,0,.6),t=td,wound=1);m=S.last['head']+Gb[0][BI['head']]@np.array([0,-.075,.10])
    if 1.2<t<2.:
        def cough(c):
            x,y,z=sp(m);u=t-1.2;r=random.Random(3)
            for i in range(26): vx,vy=r.uniform(-.5,.8),r.uniform(-.1,.9);px,py=x+z*vx*u,y+z*(vy*u*.6+2.6*u*u);q=r.uniform(3,9)*(1-u*.6);ink(c,[(px-vx*14,py-20),(px,py)],q,(170,22,34),1,.1,.9)
        S.Fr.append(cough)
    S.focus=np.array([0,.9,.2]);S.nc=1;S.sr=3.2;S.Fr+=[rays,motes(t)];return dict(grade='sun',bloom=.22,flash=1-seg(t,0,.8),flashc=(255,252,244))
@shot(5.0)
def s48(t,f,td):
    b=S.act('kur','82_08',120,.4,(.1,0,-.4),40);q=S.T-VO[12];G=b(td,(.3,.3),look=(1.6,1.12 if q>2.6 else .75,1.),lift=-.50,lean=((1,0,.0),7));h=G[1][BI['head']]+[0,.03,0];w=G[1][BI['spine04']]+[0,.06,0];k=eio(seg(t,.55,1.75));cc=lerp(w,h+np.array([0,-.10,0]),k);dawn(orbit(cc,lerp(1.18,1.10,k)-.02*t,26+2*t,lerp(.02,-.03,k),34))
    S.put(b,G,dict(angry=.05,open=.4 if q<1. else (0. if q<2.7 else .8*blink(td,[4.2])),sad=.6 if q<2.6 else .3,gaze=.1 if q>2.7 else 0.,blood=1,**lip(12,S.T,'smile' if q>2.6 else 'sad','talk',1.6)),wind=(1.2,0,.4),t=td,wound=1);S.dofb=9;S.sr=.9;S.Fr+=[rays,motes(t)];return dict(grade='sun',bloom=.2)
@shot(2.6)
def s49(t,f,td):
    a=S.act('ren','82_08',300,.4,(-.2,0,.2),160);k=back(seg(td,.25,.7),1.1);c=np.array([.05,1.05,-1.35]);G0=a(td);tg=lerp(G0[1][BI['wrist.L']],np.array([-.28,1.16,-.44]),k);G=a(td,(.16*k+.35*(1-k),.5),arms=[('.L',tg,(-1,-.7,.2))],look=(.1,1.05,-2.),thumb=(.15,.5));turn(G[0],G[1],'wrist.L',G[0][BI['lowerarm01.L']]@ax([0,1,0],0)@G[0][BI['lowerarm01.L']].T);h=G[1][BI['head']];dawn(Cam((.62,1.36,-1.75+.1*t),(-.02,1.47,.1),45,-3),1);S.put(a,G,dict(angry=0.,open=blink(td,[1.9],.95),sad=.2,**lip(13,S.T,'smile','talk',1.6)),'hip',wind=(1.2,0,.4),t=td);S.dofb=8;S.sr=1.1;S.Fr+=[rays,motes(t)];return dict(grade='sun',bloom=.2)
@shot(2.4)
def s50(t,f,td):
    k=eio(seg(td,.4,1.4));a=S.act('ren','82_08',300,.3,(0,0,.55),180);b=S.act('kur','82_08',120,.3,(0,0,-.62),0);X=np.array([0,1.02+.06*k,-.02]);cam=Cam((-1.05,.95,-.05),(1.2,1.08+.05*t,-.03),70);cam=Cam((-1.25,1.12,-.03),(1.,1.14,-.03),80);S.cam=cam;S.m+=TR(hole=HOLE,broken=True,lit=False);S.skyim=sky(cam,'dawn');S.L=Light(dir=(.9,.35,.1),**DAWNL_(key=(.30,.22,.34),shade=(.26,.20,.36),rim=1.,sh=.3));S.mirror=0.
    S.put(a,a(td,(.5,.5),arms=[('.R',X+[0,0,.05],(-.4,-1,.3))],look=(0,1.4,-1)),{},'hip',wind=(0,0,1),t=td);G=b(td,(.5,.5),lift=-.38*(1-k),lean=((1,0,0),22*(1-k)),arms=[('.R',X-[0,0,.05],(-.4,-1,-.3))],look=(0,1.5,1))
    for sd in('.L','.R'): turn(G[0],G[1],'upperleg01'+sd,ax([1,0,0],-(62 if sd=='.L' else 20)*(1-k)));turn(G[0],G[1],'lowerleg01'+sd,ax([1,0,0],(70 if sd=='.L' else 78)*(1-k)))
    S.put(b,G,dict(blood=1),wind=(0,0,1),t=td,wound=1);S.B.append(lambda c:(glow(c,W*.5,H*.42,900,(255,232,180),.75),c.drawCircle(W*.5,H*.42,70,paint((255,250,232)))));S.sr=2;S.Fr+=[motes(t)];return dict(grade='sun',bloom=.35)
@shot(2.9)
def s51(t,f,td):
    cam=Cam((14-2*t,10+2.4*t,30),(-4,15+1.6*t,-30),50);S.cam=cam;q,v=S.memo('trout',train_out);C=S.memo('cd',lambda:city(4,t<9,150,60,keep=lambda x,z,w,l:abs(x)<34));S.m+=[q,v,C];S.skyim=sky(cam,'dawnlit' if t>.4 else 'dawn');S.L=Light(dir=(.7,.5,-.4),**DAWNL_(amb=(.95,.86,.92),fog=.0042,fogc=(.98,.78,.68)));S.focus=np.zeros(3);S.nc=1;S.sr=20;a=seg(t,1.,1.5)
    sub(np.zeros((H,W,3),np.uint8),0)
    def tx(c):
        o=_old
        o.text(c,'終',W/2,470,240,WH,.9*a,blur=26);o.text(c,'終',W/2,470,240,(58,40,86),a)
    S.Fr.append(tx);return dict(grade='sun',bloom=.2,fade=seg(t,2.3,2.88))
_t=0;TL=[]
for D,fn in SH: n=round((_t+D)*FPS)-round(_t*FPS);TL.append((fn.__name__,round(_t*FPS),n,fn));_t+=D
TOTAL=round(_t*FPS)
S.raw=None
def frame(i,run=None):
    """render film frame i. run: previous frame rendered in order (keeps cloth alive)"""
    for n,a,k,fn in TL:
        if a<=i<a+k: break
    f=i-a;seq=run==i-1 and f>0;S.first=not seq;S.raw=None;S.begin(i/FPS,f)
    r=fn(f/FPS,f,f/FPS)
    if r=='old': return 'old'
    if S.raw: 
        c=_cs2.getCanvas();S.raw(c);im=post(img2np(_cs2.makeImageSnapshot()),i,**r)
    else: im=finish(S,r)
    S.first=False;return sub(cine(im),i/FPS)
_cs2=core.surf()
BAR=104
def cine(im):
    """2.2:1 frame, long blue streaks from the brightest lights"""
    q=cv2.resize(im,(480,270),interpolation=cv2.INTER_AREA);l=q.min(2);k=cv2.subtract(q,np.full_like(q,205))
    if l.mean()<150: k=cv2.blur(cv2.blur(k,(121,1)),(61,3));k=cv2.multiply(k,np.array([.55,.85,1.25,0.]),scale=1.7);im=cv2.add(im,cv2.resize(k,(W,H)))
    im=np.ascontiguousarray(im);im[:BAR]=0;im[-BAR:]=0;return im
import importlib.util
def sub(im,T):
    global _old
    if '_old' not in globals():
        import os;cwd=os.getcwd();os.chdir('/home/claude/film');import shots as _o;os.chdir(cwd);globals()['_old']=_o
    o=_old
    if any(o.VO[j]<=T<o.VO[j]+o.VDUR[j]+.15 for j,_ in o.SUBS): c=_cs2.getCanvas();c.drawImage(np2img(np.ascontiguousarray(im)),0,0);o.subs(c,T);im=img2np(_cs2.makeImageSnapshot())[...,:3]
    return im
