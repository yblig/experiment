"""face.py - hand-drawn face art, projected onto the head"""
import sys;sys.path.insert(0,'/home/claude/film')
import skia,numpy as np,math
from core import ink,crv,poly,path,paint,col,mix,lerp,PLUS,LS
from human import BI
Z=1024;K=Z/.24
INKC=(26,24,40)
SK=(196,150,146)
class Face:
    def __init__(s,f):
        ey,fw,D=f.b.anime;s.k=f.k;s.fy=f.b.H[BI['eye.L']][1];s.u=fw*K/205;s.v=D*K/320;s.y0=(s.fy+.13-ey)*K;s.c={}
    def __call__(s,**e):
        q=tuple(sorted((k,round(v,1) if isinstance(v,float) else v) for k,v in e.items()))
        if q not in s.c:
            if len(s.c)>40: s.c.clear()
            s.c[q]=s.draw(**dict(q))
        return s.c[q]
    def draw(s,open=1.,angry=.6,mouth='flat',mo=.5,gaze=0.,gy=0.,glow=0.,wide=0.,sad=0.,blood=0,wink=0):
        S=skia.Surface(Z,Z);c=S.getCanvas();c.clear(0);LS[0]=1.;ren=s.k=='ren';c.translate(Z/2,s.y0);c.scale(s.u,s.v)
        ic=(255,150,40) if ren else (60,205,235);ic2=(255,214,120) if ren else (190,250,255);br=(104,108,136) if ren else (22,24,40);sh=(150,112,128);dk=(24,20,34);an=angry;o=open
        # soft shade the fringe throws on the forehead
        r=[-230,-190,-150,-118,-80,-44,-8,30,66,104,140,178,230];P=[(-240,-420)]
        for i,x in enumerate(r): P+=[(x,-52+(i%2)*34-(18 if abs(x)<60 else 0))]
        c.drawPath(poly(P+[(240,-420)]),paint(sh,.30,2))
        for sd in(-1,1):
            c.save();c.translate(sd*102,0);c.scale(sd*1.03,1.03);g=gaze*sd;w=1+.10*wide;hU=(21 if ren else 17.5)*o*(1+.28*wide);hL=(19 if ren else 16)*(.45+.55*o)*(1-.2*(mouth in('grin','smirk')))
            # inner corner -, outer corner +
            U=[(-56,8+5*an),(-40,-hU*.50+7*an),(-8,-hU*.98+4*an),(28,-hU*1.0),(58,-10-5*an+6*sad)]
            Lw=[(58,-10-5*an+6*sad),(46,hL*.55),(14,hL),(-24,hL*.92),(-56,8+5*an)]
            if o>.12:
                p=path([U[0]+(1,)]+U[1:4]+[U[4]+(1,)]+Lw[1:4]);c.drawPath(p,paint((240,242,248)));c.save();c.clipPath(p,skia.ClipOp.kIntersect,True)
                gx=-3+g*15;gy_=-1+gy*8;R=(24.5 if ren else 22.5)*(1-.16*wide)
                c.drawOval(skia.Rect(gx-R*.94,gy_-R*1.10,gx+R*.94,gy_+R*1.10),paint(mix(ic,INKC,.80)));q=R*.86
                G=skia.GradientShader.MakeLinear([(0,gy_-R),(0,gy_+R)],[col(mix(ic,INKC,.72)),col(mix(ic,INKC,.12)),col(ic2)],[0,.5,1]);c.drawOval(skia.Rect(gx-q*.92,gy_-q*1.08,gx+q*.92,gy_+q*1.08),skia.Paint(AntiAlias=True,Shader=G))
                c.drawOval(skia.Rect(gx-R*.36,gy_-R*.46,gx+R*.36,gy_+R*.46),paint((14,12,24)))
                c.drawPath(path([(x,y+9) for x,y in U]+[(80,-90),(-80,-90)]),paint((70,74,112),.42))
                c.drawOval(skia.Rect(gx-sd*10-5,gy_-R*.62,gx-sd*10+5,gy_-R*.16),paint((255,255,255)))
                if glow: c.drawCircle(gx,gy_,R*1.1,paint(ic,.55*glow,7,PLUS))
                c.restore();up=U
            else: up=[(-56,12),(-30,17),(0,19),(30,15),(60,4)]
            A=crv(up,9);n=len(A);th=lambda u:(2.0+6.6*min(1,u*1.7)**1.1*(1 if u<.88 else (1-u)/.12*.8+.2))*(.7 if o<=.12 else 1)
            B=[(q_[0],q_[1]-th(i/n)) for i,q_ in enumerate(A)];c.drawPath(poly(A+[(69,-14-5*an+5*sad)]+B[::-1]),paint(dk))
            if o>.12:
                ink(c,[(55,-4),(40,hL*.72),(12,hL+1)],2.6,(84,56,72),1,.7,0)
                ink(c,[(-44,-hU*.62-6+5*an),(-6,-hU-13+3*an),(34,-hU-12),(62,-20-4*an)],2.2,SK)          # lid fold
            yB=-41-6*wide;P=[(-64,yB+20*an-10*sad+4),(-34,yB+6*an-6*sad),(12,yB-9+1*sad),(72,yB+2+8*sad)];A=crv(P,7);n=len(A);t0=(12 if ren else 13)
            B=[(q_[0],q_[1]+t0*(1-(i/n)**1.35)+1) for i,q_ in enumerate(A)];c.drawPath(poly(A+B[::-1]),paint(br))
            c.restore()
        if angry>.75: ink(c,[(-15,-22),(-11,2)],2.4,SK,.9);ink(c,[(14,-24),(11,-4)],2.0,SK,.7)
        c.save();c.translate(0,-8);ink(c,[(2,70),(3,96),(1,122)],3.2,(255,246,240),.55);ink(c,[(15,52),(17,78)],1.8,SK,.55)
        ink(c,[(-27,148),(-19,154),(-10,154)],3.0,(92,62,74));ink(c,[(25,147),(17,154),(8,154)],3.0,(92,62,74));c.drawPath(path([(-15,154,1),(0,151),(14,154,1),(1,166)]),paint(sh,.62))
        c.restore();c.save();c.translate(0,211);ml=(70,34,44)
        def under(y,a=.9): ink(c,[(-28,y),(0,y+3),(28,y)],2.8,(150,104,106),a)
        if mouth=='flat': ink(c,[(-62,4),(-34,-1),(0,2),(34,-1),(62,4)],4.2,ml,1,.45,.45);under(19)
        elif mouth=='sad': ink(c,[(-50,8),(-22,0),(0,2),(22,0),(50,8)],4.0,ml,1,.5,.5);under(20)
        elif mouth=='smile': ink(c,[(-58,-6),(-28,4),(0,6),(28,4),(58,-7)],4.0,ml,1,.4,.4);under(22)
        elif mouth=='smirk': ink(c,[(-56,4),(-14,6),(34,-1),(72,-17)],4.6,ml,1,.35,.7);ink(c,[(70,-27),(80,-15),(77,-4)],2.6,SK);under(22)
        else:
            m=mo
            if mouth=='talk': W_=40+12*m;P=[(-W_,0,1),(-16,-4-4*m),(0,-3-3*m),(16,-4-4*m),(W_,0,1),(24,10+24*m),(0,13+30*m),(-24,10+24*m)]
            elif mouth=='grin': W_=74;dn=18+24*m;P=[(-W_,-18,1),(-34,-2),(0,1),(34,-2),(W_+3,-21,1),(48,dn*.70),(0,dn),(-48,dn*.72)]
            elif mouth=='shout': W_=52+10*m;dn=36+42*m;P=[(-W_,-6,1),(-26,-17),(0,-14),(26,-17),(W_,-6,1),(W_*.80,dn*.62),(18,dn),(-18,dn),(-W_*.80,dn*.62)]
            else: W_=58;dn=24;P=[(-W_,-7,1),(-24,-11),(0,-9),(24,-11),(W_,-7,1),(W_*.88,dn*.72,1),(0,dn),(-W_*.88,dn*.72,1)]
            p=path(P);ys=[q[1] for q in P];lo,hi=min(ys),max(ys);c.drawPath(p,paint((96,30,46)));c.save();c.clipPath(p,skia.ClipOp.kIntersect,True)
            if mouth=='grit' or (mouth=='grin' and m<.5):
                c.drawPaint(paint((240,241,247)));ink(c,[(-90,(lo+hi)/2),(0,(lo+hi)/2+4),(90,(lo+hi)/2)],2.4,(110,92,112),1,1,1);[c.drawLine(x,lo-5,x*.95,hi+5,paint((170,162,186),.6,stroke=1.1)) for x in range(-70,71,14)]
            else:
                c.drawOval(skia.Rect(-30,hi*.55,30,hi*1.7),paint((206,92,100)));c.drawRect(skia.Rect(-100,lo-20,100,lo+10+5*m),paint((246,246,251)))
                if mouth=='shout': c.drawRect(skia.Rect(-100,hi-6,100,hi+20),paint((232,232,241)))
            c.restore();c.drawPath(p,paint((52,24,36),stroke=2.8));under(hi+10,.8)
            if mouth in('shout','grin','grit'): [ink(c,[(q*(W_+16),-46),(q*(W_+24),-18),(q*(W_+15),8)],2.4,SK,.9) for q in(-1,1)]
        c.restore()
        if blood:
            B=(170,22,34);mx=54
            ink(c,[(mx-8,212),(mx+4,222),(mx+7,246),(mx+3,276),(mx+5,300)],13,B,1,.85,.45);c.drawOval(skia.Rect(mx-1,290,mx+11,310),paint(B));ink(c,[(mx+2,222),(mx+4,250)],2.2,(228,96,100),.8)
            ink(c,[(-20,226),(-22,246),(-19,262)],8.0,B,1,.8,.4);ink(c,[(-46,214),(0,219),(50,213)],3.4,B,.9)
        if ren: ink(c,[(-150,52),(-118,70)],3.4,(190,112,112));ink(c,[(-142,70),(-128,50)],2.4,(190,112,112))
        return np.ascontiguousarray(S.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType,alphaType=skia.kPremul_AlphaType))
