import math, random, bpy
from kit import *
import kit
from mathutils import Vector,Matrix
FPS=24
TAGS=[]
CUTS=[('you',0),('cctv',3.5),('dash',5.4167),('cat',7.7917),('pilot',9.5),('space',11.8333),('drone',14.125),('other',15.9167),('face',18.25),('hug',19.9583),('boom',22.0),('end',24.5),(None,27.5)]
def day(late=0):
    if late: sky('4B3A78','FF9A6B','FFD9A0',1.0); sun((47,0,-50),4.6,'FFD0A0')
    else: sky('4C9BE8','BFE3F5','FFE9C9',.95); sun((44,0,-50),4.6,'FFE2B8')
def fog(c,d): kit.FOG['col']=srgb(c); kit.FOG['den']=d
def skyplanet(R,loc,haze=.15):
    o=planet(20,OTHER,3,sub=5,haze=haze,hazecol=kit.FOG['col']); s=R/20; o.scale=(s,)*3; o.location=loc; dyn(o); return o

def you():
    fog('F6D9BE',.0028); day(); place(town(PAL_A,4,'A')); P=skyplanet(100,(6,250,175)); c=Cam(80)
    G=crowd(9,2); pos=[(-4,-26),(3.5,-22),(-1,-14),(6,-8),(-7,-10),(1.5,-2),(-10.5,-20),(10,-15),(-3,6)]
    rng=random.Random(3); wave=car('F3A712'); wave.location=(-4.6,-34,0.2); wave.rotation_euler=(0,0,.12)
    a=fparm(c,'E8B07A','FF7A1A',1); I=Buf(); I.box(0,0,0,.42,.42,.9,mat('D9964A',fog=False)); I.box(0,0,.9,.85,.85,.6,mat('FFB3CC',fog=False),False); I.box(0,0,1.5,.6,.6,.35,mat('FFF6EA',fog=False)); I.cyl(0,0,1.85,.16,.16,mat('E4572E',fog=False)); ice=dyn(I.obj('ice',bevel=.05))
    D=Debris(26,5,(-14,14,-30,40),(6,60),size=.7,up=5)
    TAGS[:]=[(G[1],'kiwi_07',[('bro what is THAT',.9,2.2)]),(G[7],'momo.exe',[]),(G[2],'jeje_22',[('is this a glitch??',2.2,3.5)]),(G[8],'noodle',[])]
    def f(t):
        y=-52+3.6*min(t,1.7)-.5*ss(1.6,2.4,t); w=math.sin(t*9)*.09*(1-ss(1.5,1.9,t)); s=shake(t,.05*ss(2,3,t))
        k=ss(1.45,2.3,t); p=(1.2+w+s[0],y,4.7+abs(w)+s[1]); c.ang(p,-.02+s[2],.0+.5*k,s[0]*.4)
        P.location=(6,250-20*t,175-9*t); P.rotation_euler=(.3,t*.05,.4)
        for i,(g,q) in enumerate(zip(G,pos)):
            d=ss(.5+i*.09,1.1+i*.09,t); walk=(1-d); h=(math.pi if i%2 else .3)*(1-d)+.0*d
            g.set((q[0],q[1]+(1 if i%2==0 else -1)*2.2*min(t,.9),.2),h,.6*walk,t,pitch=.75*d,arms=(2.4*d,.1,0) if i in(1,5) and d>.1 else None)
        dr=max(0,t-2.35); drop=2.6*ss(2.2,2.5,t)
        aim(a,(1.5,-3.2,-1.5),(.72,-1.0-.9*drop,-3.3))
        cp=Vector((.70,-.92,-3.25)); 
        c.o.matrix_basis; bpy.context.view_layer.update(); M=c.o.matrix_world.copy()
        if t<2.35: ice.location=M@cp; f.l=ice.location.copy(); ice.rotation_euler=(0,.1,0)
        else: ice.location=f.l+Vector((-.5*dr,2.0*dr,1.0*dr-6*dr*dr)); ice.rotation_euler=(-4*dr,2*dr,0)
        D.set(t); 
        for o,*_ in D.q: o.hide_render=t<1.4
    f.l=Vector(); return f
def cctv():
    fog('E6DDD3',.0022); day(); place(town(PAL_A,4,'A')); c=Cam(70); G=crowd(17,9); rng=random.Random(1)
    q=[(rng.uniform(-13,13),rng.uniform(6,42),rng.uniform(13,18)) for _ in G]; cs=[car(x) for x in('3C91E6','E4572E','F7F3E3','F3A712')]; D=Debris(40,8,(-15,15,-14,44),(.5,34),size=.8,up=7)
    B=Buf(); B.box(0,0,0,6,6,4.8,mat('A8C686'),True); B.box(0,0,.5,6.3,2,2.6,mat('9BD7F0')); blk=dyn(B.obj('jatuh'))
    TAGS[:]=[(G[0],'zaza_',[('RUN',.1,1.9)]),(G[4],'pip_12',[]),(G[9],'kiwi_07',[('RUNNN',.7,1.9)])]
    def f(t):
        s=shake(t,.25+.9*max(0,1-abs(t-1.0)*3)); c.look((12.5,-19,19),(-2+s[0],14+s[1],0),s[2]*.03)
        for g,(x,y,v) in zip(G,q): g.set((x+math.sin(y)*t,y-v*t,.2),math.pi+.15*math.sin(y),1.0,t,sp=17,arms=(2.9+.3*math.sin(t*20+x),2.9+.3*math.cos(t*19+y),.35),lean=.12)
        for i,(k,p) in enumerate(zip(cs,[(4,12,.3),(-4,22,-.2),(4.5,30,.1),(-4.5,6,2.9)])):
            u=max(0,t-.35-i*.12); k.location=(p[0],p[1],.2+2.6*u*u); k.rotation_euler=(.25*u*(1 if i%2 else -1),.35*u,p[2]+.2*u)
        z=max(.2,46-46*(t/1.0)**2) if t<1 else .2+1.6*abs(math.sin((t-1)*6))*math.exp(-(t-1)*4); blk.location=(-1,18,z); blk.rotation_euler=(.2*(1-min(t,1)),.3*(1-min(t,1)),.4)
        D.set(t)
    return f
def dash():
    fog('F4C6A0',.003); day(1); A=town(PAL_A,4,'A'); place(A); place(A,(0,160,0)); c=Cam(66); P=skyplanet(165,(0,420,215),.2)
    B=Buf(); r=mat('D7263D',fog=False,rough=.2); B.box(0,2.6,2.0,4.8,3.4,.5,r,True); B.box(0,.75,2.35,5.6,.5,.3,mat('15161A',fog=False)); hood=dyn(B.obj('kap',bevel=.05))
    G=crowd(9,21); rng=random.Random(6); q=[(rng.choice([-11,-9.8,10,11.5]),-40+i*13,rng.uniform(5,8)) for i in range(9)]; cs=[car(x) for x in('F3A712','3C91E6','7FB069')]
    B=Buf(); w=mat('E4572E')
    for i in range(6): B.box(0,0,i*1.25,9,7,1.19,w)
    B.box(0,0,7.5,9.6,7.6,.7,mat('FFFFFF'),True); B.box(-1.8,-3.5,2.5,2.4,.5,2.6,mat('9BD7F0')); B.box(1.8,-3.5,2.5,2.4,.5,2.6,mat('FFD98A',emit=1.4)); H=dyn(B.obj('rumah'))
    D=Debris(60,3,(-16,16,-50,130),(0.4,70),size=.9,up=-9)
    def f(t):
        v=34; y=-66+v*t; x=3.6-7.6*ss(1.15,1.65,t)+1.5*ss(1.9,2.3,t); dx=(-7.6 if 1.15<t<1.65 else 0); yaw=.38*math.exp(-((t-1.38)/.2)**2)-.2*math.exp(-((t-1.95)/.2)**2); s=shake(t,.12)
        c.ang((x,y,4.1+s[1]*.6),yaw,.17+s[0]*.12,yaw*.25+s[2]*.05); hood.location=(x,y,.25+s[1]*.4); hood.rotation_euler=(0,0,yaw)
        P.location=(0,420+y*.2,215-12*t); P.rotation_euler=(.6,.1,.03*t)
        z=max(.2,60-62*(t/1.0)**2); H.location=(4.2,17,z if t<1 else .2); H.rotation_euler=(.12*(t<1),.25*(1-min(1,t)),.25)
        for g,(gx,gy,gv) in zip(G,q): g.set((gx,gy-gv*t,.2),math.pi,1,t,sp=17,arms=(2.9,2.8,.3),lean=.1)
        for i,k in enumerate(cs): k.location=(-4.4 if i!=1 else 4.8,[-30,58,40][i]-6*t,.2); k.rotation_euler=(0,0,math.pi+[.1,.5,-.3][i])
        D.set(t)
    return f
def cat():
    fog('F4C6A0',.003); day(1); place(town(PAL_A,4,'A')); P=skyplanet(170,(30,330,215),.2); c=Cam(84); H=hero(); G=crowd(6,31)
    point((-9.5,-24,5),700,'FFDDB8',2)
    def paw(sd):
        B=Buf(); m=mat('F08A24',fog=False); B.box(0,0,-1.1,.34,.34,1.3,m); B.box(0,.06,-1.25,.42,.5,.26,mat('FFF6EA',fog=False)); o=B.obj('paw',bevel=.05); o.scale=(.8,.8,.8); return dyn(o)
    L,R=paw(0),paw(1); D=Debris(24,3,(-16,-6,-30,20),(.4,25),size=.45,up=4)
    B=Buf(); fur=mat('F08A24',fog=False); B.box(0,0,0,.5,.5,.12,fur)
    TAGS[:]=[(H,'you',[('come here buddy',.75,1.7)])]
    def f(t):
        d=ss(0,1.25,t); y=-46+25*(t/1.25 if t<1.0 else .8+.2*ss(1.0,1.5,t)*1.0); bo=abs(math.sin(t*13))*.16*(1-ss(1,1.3,t)); s=shake(t,.04)
        up=ss(.95,1.4,t); c.ang((-11.6,y,1.35+bo),.0+s[0],.1+.42*up,math.sin(t*13)*.05*(1-up))
        for o,sd,ph in((L,-1,0),(R,1,1.3)):
            k=math.sin(t*15+ph)*(1-ss(1,1.25,t)); o.location=(-11.6+sd*.42,y+1.25+.55*k,1.25+max(0,k)*.35); o.rotation_euler=(.35*k+.1,0,0)
        H.set((-11.4,-19.2+1.4,-.1-.75*0+.2),math.pi,0,t,arms=(1.35*ss(.5,1.0,t),1.35*ss(.5,1.0,t),.18),pitch=-.42*ss(.6,1,t),legs=0); H.mouth('s' if t>1.0 else 'o')
        for i,g in enumerate(G): g.set(((-15.6,-7.6,-5)[i%3],-34+i*7-13*t+8,.2),math.pi,1,t,sp=17,arms=(2.9,2.9,.3),lean=.1)
        P.rotation_euler=(.5,0,.05*t); D.set(t)
    return f
def pilot():
    fog('FFD9BC',.0013); day(1); A=town(PAL_A,4,'A'); O=town(PAL_B,11,'B'); openground(A,O); upsun(4.2)
    for i in(-1,0,1):
        for j in range(-1,4): place(A,(160*i,160*j,0)); place(O,(160*i,160*j,150),True)
    c=Cam(74); rng=random.Random(2); cl=[cloud(rng,rng.uniform(.8,1.4)) for _ in range(9)]
    for i,o in enumerate(cl): o.location=(rng.uniform(-90,90),60+i*38,rng.choice([rng.uniform(52,62),rng.uniform(88,98)]))
    B=Buf(); d=mat('2B303B',fog=False); g=mat('4B5363',fog=False); B.box(0,1.9,-2.9,7,1.6,1.2,d); B.box(0,2.2,-1.7,7,.9,.3,g,True)
    for i in range(9): B.box(-1.6+i*.4,1.08,-2.15+.3*(i%2),.24,.06,.2,mat(['FF3B3B','FFC93C','3BE477','4AC6FF'][i%4],emit=5,fog=False))
    for x in(-1.55,1.55): B.box(x,2.2,-1.2,.28,.3,5,g)
    B.box(0,2.2,2.55,7,.3,.6,g); ck=dyn(B.obj('kokpit',bevel=.04)); ck.parent=c.o; ck.rotation_euler=(-math.pi/2,0,0)
    W=Buf(); W.box(0,0,0,1.5,.22,.26,mat('16181D',fog=False)); W.box(-.7,0,.1,.26,.24,.6,mat('16181D',fog=False)); W.box(.7,0,.1,.26,.24,.6,mat('16181D',fog=False)); yk=dyn(W.obj('setir',bevel=.05)); yk.parent=c.o
    a=[fparm(c,'8D5A3A','F7F3E3',s) for s in(-1,1)]; D=Debris(130,4,(-70,70,0,330),(8,142),size=1.5,up=9); point((0,0,0),1,'FFFFFF')
    B=Buf(); w=mat('3C91E6')
    for i in range(12): B.box(0,0,i*1.25,14,12,1.19,w)
    B.box(0,0,15,14.6,12.6,.7,mat('FFFFFF'),True); B.box(0,0,-2,18,16,2,mat('4FA83D'),True); T=dyn(B.obj('gedung'))
    def f(t):
        s=shake(t,.10); r=-.42*math.exp(-((t-1.25)/.38)**2); x=16*ss(.7,1.7,t); y=-20+72*t
        c.ang((x,y,72+3*math.sin(t)+s[1]),-r*.35+s[0]*.1,.05+.05*math.sin(t*2),-r*1.1+s[2]*.1)
        T.location=(-1,122,52+11*t); T.rotation_euler=(.3+.2*t,.25*t,.5)
        yk.scale=(.62,.62,.62); yk.location=(0,-1.05,-1.85); yk.rotation_euler=(-1.2,0,0); yk.rotation_euler=(-math.pi/2,-r*1.2,0)
        for o,sd in zip(a,(-1,1)): o.scale=(.36,.36,.6); aim(o,(sd*1.1,-2.2,-.8),(sd*.46,-.93-sd*r*.45,-1.72))
        D.set(t)
    return f
def stars():
    B=Buf(); r=random.Random(1); m=[mat(c,emit=e,fog=False) for c,e in(('FFFFFF',5),('BFD9FF',7),('FFE3B0',4))]
    for i in range(900):
        v=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()*1400; s=r.choice([1.6,2,2.6,4]); B.box(*v,s,s,s,r.choice(m))
    return B.obj('bintang')
def spaceset(snap=False):
    kit.FOG['den']=0; sky('05060F','0A0B1C','05060F',.6); sun((60,0,-50),4.5,'FFF0DA',1); stars()
    a=planet(26,EARTH,1); b=planet(26,OTHER,3); 
    for o in(a,b): dyn(o)
    ha,hb=dyn(halo(28.2,'6FC3FF',1.6)),dyn(halo(28.2,'FFA0E0',1.6)); return a,b,ha,hb
def space():
    a,b,ha,hb=spaceset(); c=Cam(54); D=Debris(170,9,(-15,15,-15,15),(-14,14),size=.62,up=3); L=dyn(point((0,0,0),60000,'FFB070',4)); L2=point((60,-160,50),90000,'9FC4FF',20)
    B=Buf(); m=mat('E9ECF2',fog=False); pn=mat('27408B',fog=False,rough=.15); B.cyl(0,0,-9,1.6,18,m)
    for z in(-6,4):
        for i in range(4): B.box(5+i*4.2,0,z,4,.25,5,pn,False); B.box(5+i*4.2,-.2,z+2.4,4,.1,.15,m)
    st=dyn(B.obj('stasiun',bevel=.05)); ar=[fparm(c,'E9ECF2','F7F3E3',s) for s in(-1,1)]
    def f(t):
        g=76-14*ss(0,2.3,t); a.location=(0,0,-g/2-3); b.location=(0,0,g/2-3); ha.location=a.location; hb.location=b.location
        a.rotation_euler=(.2,.1,.5+t*.05); b.rotation_euler=(math.pi+.3,.2,.2-t*.05); L.location=(0,-6,-3); L.data.energy=40000+90000*ss(0,2.2,t)
        r=.10*t-.1; c.look((10-5*t,-142+7*t,8),(0,0,-3),r); st.location=(-25-1.2*t,-88,-17); st.rotation_euler=(.35,.5+.03*t,.5)
        for o,s in zip(ar,(-1,1)): aim(o,(s*1.7,-2.9,-1.4),(s*.75,-1.05+.12*math.sin(t*2+s),-2.9))
        D.set(t)
        for o,*_ in D.q: o.location.z-=3
    return f
def drone():
    fog('FFD5B5',.0020); day(1); A=town(PAL_A,4,'A'); O=town(PAL_B,11,'B'); openground(A,O); upsun(4.2)
    for i in(-1,0,1):
        for j in(-1,0,1): place(A,(160*i,160*j,0)); place(O,(160*i,160*j,84),True)
    c=Cam(80); G=crowd(12,5); rng=random.Random(4); q=[(rng.uniform(-7,7),rng.uniform(-30,30),rng.uniform(0,6.3)) for _ in G]; D=Debris(120,6,(-40,40,-40,60),(1,83),size=1,up=16); cs=[car('F3A712'),car('3C91E6')]
    B=Buf(); k=mat('1B1D22',fog=False)
    for s in(-1,1): B.box(s*1.35,1.9,1.55,1.5,.16,.14,k); B.cyl(s*1.9,1.9,1.6,.22,.3,k)
    dr=dyn(B.obj('dron')); dr.parent=c.o; dr.rotation_euler=(-math.pi/2,0,0)
    D.q=[d for d in D.q if not(abs(d[1]-1.5)<9 and -48<d[2]<8) or d[0].hide_set(False) or setattr(d[0],'hide_render',True)]
    def f(t):
        s=shake(t,.12); u=t/1.8; z=9+36*ss(-.3,1.9,t); c.ang((1.5+s[0],-34+16*t,z),.25-.55*ss(0,1.8,t),-.75+1.45*ss(.15,1.6,t),.25*math.sin(t*2)+s[2]*.2)
        for g,(x,y,h) in zip(G,q): g.set((x+2*math.sin(-h)*-t*3,y+9*math.cos(h)*t,.2),h,1,t,sp=17,arms=(2.9,2.9,.3))
        for i,o in enumerate(cs): o.location=((-1)**i*5,4+i*9,3+9*t+i*4); o.rotation_euler=(.6*t+i,.4*t,.5*i)
        D.set(t)
    return f
RA=(25,25); ZA=.2+15+.7+.2     # atap gedung hero (gedung 16x16 lantai 3)
def rooftops(H):
    A=town(PAL_A,4,'A'); O=town(PAL_B,11,'B'); openground(A,O); upsun(4.2); a=[];b=[]
    for i in(-1,0,1):
        for j in(-1,0,1): a.append(place(A,(160*i,160*j,0))); b.append((place(O,(160*i,-160*j,H),True),160*i,-160*j))
    # gedung cermin: di kota B yang dibalik X, atapnya ada di (25,-(-25))
    for e,_,_ in b: dyn(e)
    def setH(h):
        for e,x,y in b: e.location=(x,y,h)
    return setH
# kota B dibalik di sumbu X: (x,y,z)->(x,-y,-z). atap (25,25) dunia = (25,-25) lokal
def other():
    fog('F6CFE6',.0024); sky('5E4BA8','FFB0A0','FFE0C0',1.0); sun((44,0,-50),4.4,'FFD0B0')
    O=town(PAL_B,11,'B'); A=town(PAL_A,4,'A'); openground(A,O); upsun(4.4,'FFE6C8')
    for i in(-1,0,1):
        for j in(-1,0,1): place(O,(160*i,160*j,0))
    fl=[place(A,(160*i,160*j,70),True) for i in(-1,0,1) for j in(-1,0,1)]; [dyn(e) for e in fl]; bs=[(e.location.x,e.location.y) for e in fl]
    c=Cam(76); G=crowd(9,14); E=[Guy(SK[i%6],SH[(i*3)%8],PN[i%5],['cap','long','spike'][i%3],'2B1D14','o',flip=True) for i in range(10)]; rng=random.Random(8); q=[(rng.uniform(-7,7),rng.uniform(-4,40),rng.uniform(5,9)) for _ in E]; q2=[(rng.uniform(-7,7),rng.uniform(-20,20)) for _ in G]
    H=hero(flip=True); D=Debris(90,16,(-30,30,-30,60),(2,60),cols=PAL_B['b']+['4FA83D'],size=.9,up=6); a=fparm(c,'B9A7E8','19C3B2',1)
    TAGS[:]=[(H,'you',[('hi',1.5,2.4)])]
    def f(t):
        h=47-9*ss(0,2.4,t)
        for e,(x,y) in zip(fl,bs): e.location=(x,y,h)
        s=shake(t,.08); k=ss(.25,1.0,t); z=ss(1.15,1.7,t); c.d.angle=math.radians(76-42*z); e=(1+s[0],-26+1.5*t,4.7+s[1]); pt=math.atan2(h-3.6-e[2],8-e[1]); c.ang(e,-.02+.04*z+s[2]*.1,.1+(pt-.1)*k,s[0]*.2)
        for g,(x,y) in zip(G,q2): g.set((x,y,.2),.5*x,0,t,pitch=.85*ss(0,.5,t),arms=(2.6,.1,.1))
        for g,(x,y,v) in zip(E,q): g.set((x,y+(v*t if v>7 else -v*t),h-.2),0 if v<7 else math.pi,1,t,sp=17,arms=(2.9,2.9,.3))
        H.set((0.2,8,h-.2),0,0,t,pitch=.45,arms=(2.9,.2,.5*math.sin(t*13)+.1)); H.mouth('s')
        aim(a,(1.4,-3.0,-1.6),(.75+.22*math.sin(t*12),-.35-2.4*z,-3.0)); D.set(t)
    return f
def face():
    fog('FFD0B0',.0030); day(1); A=town(PAL_A,4,'A'); Ob=town(PAL_B,11,'B'); openground(A,Ob); upsun(4); place(A); O=place(Ob,(0,0,60),True); dyn(O); c=Cam(66); H=hero(); B=buddy(); B.mouth('x'); B.cry(); G=crowd(8,41); rng=random.Random(2); q=[((-1)**i*rng.uniform(3.6,8),-40+i*4,rng.uniform(9,13)) for i in range(8)]; D=Debris(70,12,(-12,12,-40,-2),(.3,16),size=.45,up=3.5); point((2.5,9,6.5),900,'FF9EDB',2); point((-3,8,3),260,'FFD9A8',2)
    c.d.dof.use_dof=True; c.d.dof.aperture_fstop=.22
    TAGS[:]=[(H,'you',[]),(B,'bestie',[("i'm scared",.55,1.75)])]
    def f(t):
        s=shake(t,.035); c.look((2.0-.4*t+s[0],9.8-1.3*t,4.4+s[1]),(1.3,0,4.5),s[2]*.3); c.d.dof.focus_distance=8.6-1.6*t
        H.set((0,0,.2),-.06,0,t,pitch=.10+.42*ss(.25,.85,t),yaw=.05*math.sin(t*2),arms=(.1,.05)); H.mouth('o' if t<.7 else 'x'); H.cry(t>.7)
        for g,(x,y,v) in zip(G,q): g.set((x,y+v*t,.2),0,1,t,sp=17,arms=(2.9,2.9,.3))
        O.location=(0,0,60-6*t); D.set(t); B.set((2.55,.2,.2),.25,0,t,pitch=.1+.3*ss(.2,.7,t),yaw=.5*ss(.8,1.2,t),arms=(.75*ss(.6,1.1,t),.05,.15))
    return f
def buddy(**k): return Guy('F6CFA8','FFD23F','3B6FB5','long','7A3B1E','x','FFFFFF',**k)
def buddy2(**k): return Guy('9FD8C8','FF8FB1','44356B','long','F4F0FF','x','FFFFFF',**k)
def hug():
    fog('FFD9C0',.0028); sky('5B4AA8','FF9E7A','FFE0B0',1.0); sun((48,0,-50),4.4,'FFCB98'); S=rooftops(60); c=Cam(50); X,Y=25,24
    A=[hero(),buddy(),twin(flip=True),buddy2(flip=True)]
    for g in A: g.mouth('x'); g.cry()
    A[0].mouth('s'); A[2].mouth('s')
    D=Debris(70,17,(0,50,34,90),(4,54),size=.8,up=10); L=dyn(point((X,Y+7,ZA+6),0,'FFE6C0',3))
    TAGS[:]=[(A[0],'you',[("it's ok. i'm here",.8,2.1)]),(A[1],'bestie',[])]
    def f(t):
        k=ss(0,.62,t); top=ZA+13.4-1.6*ss(0,2.04,t); S(top+ZA); s=shake(t,.05+.10*ss(1.2,2,t)); rn=1-ss(.5,.68,t); br=.03*math.sin(t*9)
        c.look((X-.9+.7*t+s[0],Y-17+3.4*ss(.2,2.04,t),(ZA+top)/2+s[1]),(X,Y,(ZA+top)/2),s[2]*.2)
        for a,z,o,yw in((0,ZA,0,-1),(2,top,.1,1)):
            hx=X-.62-5.0*(1-k)*.35; A[a].set((hx,Y,z),-math.pi/2+.18,0,t,arms=(1.25+.35*k+br,1.25+.35*k+br,-.12*k),pitch=-.12*k,yaw=.62*k*yw)
            A[a+1].set((X+.62+6.5*(1-k),Y,z),math.pi/2-.18,rn,t+o,sp=17,arms=(1.35-.25*k,1.35-.25*k,-.1*k),pitch=-.1*k,yaw=-.75*k*yw)
        D.set(t); L.data.energy=26000*ss(1.25,2.04,t)**2
    return f
def boom():
    kit.FOG['den']=0; sky('05060F','0A0B1C','05060F',.6); sun((60,0,-50),4.0,'FFF0DA',1); stars(); c=Cam(54); R=26
    pa=planet(R,EARTH,1,parts=46,sub=5); pb=planet(R,OTHER,3,parts=46,sub=5); r=random.Random(5); q=[]
    for ps,sg in((pa,-1),(pb,1)):
        for o,d in ps:
            dyn(o); e=(Matrix.Rotation(.3+math.pi*(sg>0),3,'X') if sg>0 else Matrix.Rotation(.2,3,'X')); w=e@d; near=max(0,-w.z*sg); q.append((o,sg,w,near,r.uniform(.7,1.35),Vector([r.uniform(-1,1) for _ in range(3)]),e.to_euler()))
    core=[]; 
    for col,e in(('FFD27A',5),('FF8A1E',2.4),('F03A0A',1.3)):
        B=Buf(); m=mat(col,emit=e,fog=False)
        for i in range(16): v=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.7))).normalized()*r.uniform(.3,1); ball(B,*v,r.uniform(.22,.5),m)
        o=B.obj('api'); o.data.shade_smooth(); core.append(dyn(o))
    bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.018,major_segments=128,minor_segments=6); ring=dyn(bpy.context.object); ring.data.materials.append(mat('BFE8FF',emit=7,fog=False)); L=dyn(point((0,-10,0),0,'FFB066',6))
    D=Debris(260,9,(-1,1,-1,1),(-1,1),cols=['4A2A26','FF6A1A','4FA83D','2F7FD6','FF9A4D','7B4FC9'],size=1.0,up=0,spin=5); dv=[(Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.8))).normalized(),r.uniform(20,95)) for _ in D.q]
    def f(t):
        t=max(t,0); u=1-math.exp(-t*1.25); s=shake(t,3.2*math.exp(-t*1.6)); c.look((8-3*t+s[0],-150-6*t,10+s[1]),(0,0,2),.03+s[2]*.01)
        for o,sg,w,near,v,sp,e in q:
            a=u*(1-.55*math.exp(-t*5*(.3+near))); p=Vector((0,0,sg*(R-2)))
            d=(w*.75+Vector((0,0,sg*.45))+Vector((w.x,w.y,0))*near*1.1); o.location=p+d*62*a*v; o.rotation_euler=(e.x+sp.x*2.2*a,e.y+sp.y*2.2*a,e.z+sp.z*2.2*a)
        for i,o in enumerate(core):
            g=(12,19,26)[i]*(1-math.exp(-t*5))*(1.0+.5*t)*max(.001,1-ss(.9+.35*i,2.2+.3*i,t)); o.scale=(g,g,g*.8); o.rotation_euler=(t*.4,t*.3*i,t*.5)
        g=6+150*(1-math.exp(-t*1.1)); ring.scale=(g,g,g*(1-.75*u)); ring.rotation_euler=(.28,.12,0); L.data.energy=2.2e5*math.exp(-t*.8)
        for (o,*_,wv,av),(d,v) in zip(D.q,dv): o.location=d*v*u*1.3; o.rotation_euler=[av[i]+wv[i]*t for i in range(3)]
    return f
def end():
    kit.FOG['den']=0; sky('070816','10122B','0A0818',.9); sun((50,0,-30),5.5,'FFE2BE',1); stars(); c=Cam(40); H=[]
    for ho,x in((hero(fog=False),-1),(twin(fog=False),1)):
        e=dyn(empty('topi')); 
        for o in(ho.hat,ho.lip): o.parent=e; o.location=(0,0,-1.25)
        for o in[ho.root]+list(ho.root.children_recursive): o.hide_render=True
        H.append((e,x))
    D=Debris(60,31,(-22,22,6,60),(-26,26),cols=['4A2A26','4FA83D','2F7FD6','FF9A4D','7B4FC9'],size=.7,up=.25,spin=.4); point((0,8,-6),2600,'FF8A4A',4); point((-4,-7,5),1500,'DCE6FF',3)
    def f(t):
        c.look((0,-15+.6*t,.4),(0,0,.75),.02*t); k=.92+1.0*math.exp(-t*1.5)
        for (e,x) in H: e.location=(x*k,0,-.35+.10*math.sin(t*1.2+x)-x*.12); e.rotation_euler=(.25+.05*t,x*(.30-.12*t*.3),x*.35+.18*t*x)
        D.set(t)
    return f
SHOTS=dict(you=you,cctv=cctv,dash=dash,cat=cat,pilot=pilot,space=space,drone=drone,other=other,face=face,hug=hug,boom=boom,end=end)
def frange(n):
    i=[c[0] for c in CUTS].index(n); return round(CUTS[i][1]*FPS),round(CUTS[i+1][1]*FPS)
TOTAL=round(CUTS[-1][1]*FPS)
def which(f):
    for (n,t),(m,u) in zip(CUTS,CUTS[1:]):
        if round(t*FPS)<=f<round(u*FPS): return n
