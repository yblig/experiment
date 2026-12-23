"""face.py - hand-drawn face art, projected onto the head"""
import sys;sys.path.insert(0,'/home/claude/film')
import skia,numpy as np,math
from core import ink,crv,poly,path,paint,col,mix,lerp,PLUS,LS
from human import BI
Z=1024;K=Z/.24
INKC=(26,24,40)
class Face:
    def __init__(s,f):
        b=f.b;e=b.H[BI['eye.L']];s.k=f.k;s.fy=e[1];s.ex=e[0]*K;s.px=lambda P:(P[0]*K+Z/2,(s.fy+.13-P[1])*K)
        V=b.V0[f.u];m=np.array([n=='head' or n.startswith(('jaw','special','oris','levator','risor','oculi','orbic','tempor')) for n in f.dom[f.u]]);H=V[m];s.nose=s.px(H[H[:,2].argmax()]);s.mouth=((Z/2),s.px((b.H[BI['oris05']]+b.H[BI['oris01']])/2)[1]);s.chin=s.px([0,H[np.abs(H[:,0])<.02][:,1].min(),0]);s.eye=s.px(e);s.c={}
    def __call__(s,**e):
        q=tuple(sorted((k,round(v,1) if isinstance(v,float) else v) for k,v in e.items()))
        if q not in s.c:
            if len(s.c)>40: s.c.clear()
            s.c[q]=s.draw(**dict(q))
        return s.c[q]
    def draw(s,open=1.,angry=.6,mouth='flat',mo=.5,gaze=0.,gy=0.,glow=0.,wide=0.,sad=0.,blood=0,wink=0):
        S=skia.Surface(Z,Z);c=S.getCanvas();c.clear(0);LS[0]=1.;ren=s.k=='ren';ey=s.eye[1]
        ic=(255,150,40) if ren else (70,225,245);ic2=(255,220,130) if ren else (205,255,255);br=(112,116,140) if ren else (24,26,42);skl=(150,118,128)
        for sd in(-1,1):
            c.save();c.translate(Z/2+sd*s.ex,ey);c.scale(sd*1.12,1.26 if ren else 1.08);o=open; g=gaze*sd
            hU=(30 if ren else 25)*o*(1+.35*wide);hL=(24 if ren else 19)*(.55+.45*o)*(1-.25*(mouth in('grin','smirk')));an=angry
            U=[(-90,16),(-54,-hU*.60+9*an),(-4,-hU*1.02+5*an),(50,-hU*.92-2*an),(98,-6-5*an+8*sad)]
            Lw=[(98,-6-5*an+8*sad),(62,hL*.62),(6,hL),(-46,hL*.88),(-90,16)]
            if o>.12:
                p=path([U[0]+(1,)]+U[1:4]+[U[4]+(1,)]+Lw[1:4]);c.drawPath(p,paint((236,240,248)));c.save();c.clipPath(p,skia.ClipOp.kIntersect,True)
                gx=2+g*26;gy_=-3+gy*14;r=(41 if ren else 38)*(1-.24*wide)
                c.drawOval(skia.Rect(gx-r*.86,gy_-r*1.12,gx+r*.86,gy_+r*1.12),paint(mix(ic,INKC,.78)))
                q=r*.84;sh=skia.GradientShader.MakeLinear([(0,gy_-r),(0,gy_+r)],[col(mix(ic,INKC,.55)),col(ic),col(ic2)],[0,.55,1]);c.drawOval(skia.Rect(gx-q*.86,gy_-q*1.1,gx+q*.86,gy_+q*1.1),skia.Paint(AntiAlias=True,Shader=sh))
                c.drawOval(skia.Rect(gx-r*.27,gy_-r*.46,gx+r*.27,gy_+r*.46),paint((16,14,26)))
                c.drawPath(path([(x,y+13) for x,y in U]+[(120,-120),(-120,-120)]),paint((70,78,120),.45))
                c.drawOval(skia.Rect(gx-16*sd-7,gy_-15,gx-16*sd+7,gy_-3),paint((255,255,255)))
                if glow: c.drawCircle(gx,gy_,r*1.1,paint(ic,.55*glow,12,PLUS))
                c.restore();up=U
            else: up=[(-90,18),(-50,24),(0,28),(50,22),(100,8)]
            A=crv(up,9);n=len(A);th=lambda u:(3.5+13*min(1,u*1.5)**1.2*(1 if u<.86 else (1-u)/.14*.85+.15))*(.75 if o<=.12 else 1)
            B=[(q[0]+(5 if i/n>.8 else 0),q[1]-th(i/n)) for i,q in enumerate(A)];c.drawPath(poly(A+[(112,-14-6*an+8*sad)]+B[::-1]),paint((20,18,32)))
            if o>.12: ink(c,[(94,0),(62,hL*.72+2),(16,hL+3)],5,(70,52,72),1,.8,0);ink(c,[(q[0]+3,q[1]-20-3*o) for q in up[1:4]]+[(92,-22-8*an)],4.2,skl)
            # tired lines under the eye, inner corner
            ink(c,[(-80,30),(-48,44),(-14,50)],3.6,skl,.85);ink(c,[(-92,18),(-101,24)],4,(70,52,72))
            ba=an;yB=-52-4*wide+10*(1-o)*.4
            P=[(-104,yB+24*ba-22*sad),(-52,yB+4*ba-12*sad),(24,yB-15+2*sad),(116,yB+3+14*sad)];A=crv(P,7);n=len(A);B=[(q[0],q[1]+(17 if ren else 21)*(1-(i/n)**1.6)+3) for i,q in enumerate(A)];c.drawPath(poly(A+B[::-1]),paint(br))
            if ba>.75: ink(c,[(-112,yB+30),(-106,yB+4)],4,skl,.8)
            c.restore()
        # nose: one side plane, tip shadow, nostrils
        nx,ny=s.nose;c.save();c.translate(nx,ny+8);c.scale(.82,.78);c.translate(-nx,-ny-8);c.drawPath(path([(nx-15,ny+11,1),(nx-2,ny+7),(nx+14,ny+11,1),(nx+8,ny+21),(nx-1,ny+18),(nx-9,ny+21)]),paint((168,150,168),.85));ink(c,[(nx+11,ny-30),(nx+17,ny-6),(nx+19,ny+8),(nx+9,ny+14)],4.2,(96,66,84));ink(c,[(nx-16,ny+13),(nx-9,ny+17)],4,(96,66,84))
        c.restore()
        # mouth
        mx,my=s.mouth;c.save();c.translate(mx,my+2);c.scale(1.95,1.25);dk=(96,34,44);lp,lp2=((206,126,120),(180,98,100)) if ren else ((196,140,138),(168,112,116))
        if mouth in('flat','sad','smile','smirk'):
            c.drawPath(path([(-48,3,1),(-26,-6),(-8,-9),(0,-7),(8,-9),(26,-6),(50,3,1),(0,4)]),paint(lp2,.6,1));c.drawPath(path([(-44,3,1),(0,2),(46,3,1),(28,11),(0,15),(-28,11)]),paint(lp,.55,1))
        def under(y): ink(c,[(-20,y),(0,y+5),(20,y)],4,skl,.9);c.drawPath(path([(-17,y+3),(0,y+6),(17,y+3),(0,y+13)]),paint((170,140,150),.45))
        if mouth=='flat': ink(c,[(-50,3),(-22,-1),(0,2),(24,-1),(52,2)],6.5,dk,1,.5,.5);under(24)
        elif mouth=='sad': ink(c,[(-46,7),(-20,-1),(0,1),(22,-1),(46,6)],6,dk);under(24)
        elif mouth=='smile': ink(c,[(-50,-5),(-24,4),(2,5),(28,3),(52,-7)],6,dk);under(26)
        elif mouth=='smirk': ink(c,[(-46,5),(-10,5),(30,-2),(66,-18)],7,dk,1,.4,.8);ink(c,[(62,-30),(76,-14),(72,0)],4,skl);under(26)
        else:
            m=mo
            if mouth=='talk': W_,up_,dn=36+6*m,-3-3*m,10+26*m;P=[(-W_,1,1),(-14,up_),(0,up_+2),(14,up_),(W_,1,1),(20,dn*.8),(0,dn),(-20,dn*.8)]
            elif mouth=='grin': W_=66;dn=16+20*m;P=[(-W_,-17,1),(-30,0),(0,3),(30,0),(W_+4,-20,1),(40,dn*.72),(0,dn),(-40,dn*.76)]
            elif mouth=='shout': W_=46+8*m;dn=34+52*m;P=[(-W_,-2,1),(-22,-13),(0,-10),(22,-13),(W_,-2,1),(W_*.86,dn*.6),(18,dn),(-18,dn),(-W_*.86,dn*.6)]
            else: W_=54;dn=24;P=[(-W_,-6,1),(-20,-9),(0,-7),(20,-9),(W_,-6,1),(W_*.88,dn*.7,1),(0,dn),(-W_*.88,dn*.7,1)]
            p=path(P);c.drawPath(p,paint(lp,.7,stroke=9));c.drawPath(p,paint((92,28,46)));c.save();c.clipPath(p,skia.ClipOp.kIntersect,True)
            if mouth=='grit' or (mouth=='grin' and m<.5):
                c.drawPaint(paint((238,240,246)));ink(c,[(-70,dn*.36-2),(0,dn*.44),(70,dn*.36-2)],4,(96,80,104),1,1,1);[c.drawLine(x,-30,x*.94,60,paint((160,152,178),.7,stroke=1.6)) for x in range(-60,61,12)]
            else:
                c.drawOval(skia.Rect(-26,dn*.52,26,dn*1.6),paint((196,84,96)));c.drawRect(skia.Rect(-90,-30,90,(7 if mouth=='shout' else 5)+3*m),paint((244,244,250)));
                if mouth=='grin': [c.drawPath(poly([(x-6,6),(x+6,6),(x,18)]),paint((244,244,250))) for x in(-34,34)]
                if mouth=='shout': c.drawRect(skia.Rect(-90,dn-9,90,dn+20),paint((230,230,240)))
            c.restore();c.drawPath(p,paint((44,20,34),stroke=4.2))
            if mouth in('shout','grin','grit'):
                for q in(-1,1): ink(c,[(q*(W_+18),-46),(q*(W_+25),-14),(q*(W_+14),14)],4,skl,.9)
            under(dn+13)
        c.restore()
        if ren: ink(c,[(Z/2-s.ex-46,ey+62),(Z/2-s.ex-4,ey+84)],6,(186,112,118));ink(c,[(Z/2-s.ex-34,ey+82),(Z/2-s.ex-18,ey+60)],4,(186,112,118))
        if blood: ink(c,[(mx+40,my+6),(mx+46,my+34),(mx+42,my+62)],7,(168,30,44));ink(c,[(Z/2+s.ex+70,ey-96),(Z/2+s.ex+82,ey-40),(Z/2+s.ex+74,ey+30)],8,(168,30,44))
        return np.ascontiguousarray(S.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType,alphaType=skia.kPremul_AlphaType))
