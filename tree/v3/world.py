"""world.py - the 3D places: rooftop shrine, glass tower, night city, commuter train; plus props"""
from engine import *;import cv2,math,sys
sys.path.insert(0,'/home/claude/film')
from human import ax,rotv
def col255(*a): return tuple(a)
def env(n,c,noise=.05,ns=2.,spec=0,line=.55,refl=0,alt=-1,sh=None): return M.add(n,1,c,sh if sh else c,c,alt=alt,noise=noise,ns=ns,spec=spec,line=line,refl=refl)
def emi(n,c): return M.add(n,2,c,c,c,line=0)
class Geo:
    def __init__(s): s.V=[];s.N=[];s.T=[];s.M=[];s.G=[];s.nv=0;s.g=200
    def quad(s,a,b,c,d,m,g=None):
        P=np.array([a,b,c,d],float);n=np.cross(P[1]-P[0],P[3]-P[0]);n/=np.linalg.norm(n)+1e-9;s.V.append(P);s.N.append(np.tile(n,(4,1)));k=s.nv;s.T.append([[k,k+1,k+2],[k,k+2,k+3]]);s.M+=[M.n[m]]*2;s.G+=[g or s.g]*2;s.nv+=4
    def box(s,c,z,m,R=None,g=None,top=None):
        c=np.array(c,float);h=np.array(z,float)/2;s.g=200+(s.g-199)%3000;R=np.eye(3) if R is None else R
        for axs,sg in((0,1),(0,-1),(1,1),(1,-1),(2,1),(2,-1)):
            u,v=[(1,2),(2,0),(0,1)][axs];n=np.zeros(3);n[axs]=sg;eu=np.zeros(3);eu[u]=1;ev=np.zeros(3);ev[v]=1
            if sg<0: eu,ev=ev,eu
            q=[R@((n+a*eu+b*ev)*h)+c for a,b in((-1,-1),(1,-1),(1,1),(-1,1))];s.quad(*q,top if (top and axs==1 and sg>0) else m,g)
    def cyl(s,a,b,r,m,n=10,r2=None,g=None):
        a=np.array(a,float);b=np.array(b,float);r2=r if r2 is None else r2;d=b-a;d/=np.linalg.norm(d)+1e-9;u=np.cross(d,[.3,.9,.2]);u/=np.linalg.norm(u);v=np.cross(d,u);s.g=200+(s.g-199)%3000;t=np.arange(n)/n*2*math.pi;o=np.outer(np.cos(t),u)+np.outer(np.sin(t),v);s.V.append(np.concatenate([a+o*r,b+o*r2]));s.N.append(np.concatenate([o,o]));k=s.nv
        i=np.arange(n);j=(i+1)%n;s.T.append(np.concatenate([np.stack([k+i,k+j,k+n+i],1),np.stack([k+j,k+n+j,k+n+i],1)]).tolist());s.M+=[M.n[m]]*(2*n);s.G+=[g or s.g]*(2*n);s.nv+=2*n
    def mesh(s,cast=1,floor=0,cull=2):
        q=Mesh(np.concatenate(s.V),np.concatenate([np.array(t) for t in s.T]),np.concatenate(s.N),np.array(s.M),np.array(s.G),cast=cast,cull=cull);q.floor=floor;return q
def xf(me,R,t): 
    q=Mesh.__new__(Mesh);q.__dict__.update(me.__dict__);q.V=f32(me.V@R.T+t);q.N=f32(me.N@R.T);return q
env('conc',(92,104,128),.10,1.3);env('concd',(58,68,92),.10,1.6);env('roofw',(70,84,112),.22,.8,refl=.95,spec=.2,line=.35);env('metal',(110,124,150),.05,3,spec=.5);env('dark',(30,36,54),.05,3);env('red',(156,40,46),.10,2.);env('redd',(104,26,38),.1,2);env('black',(28,28,42),.05,2);env('rope',(206,186,140),.1,6);env('paper',(232,236,246),.0,1)
env('bld',(44,56,86),.06,.05,alt=-3,line=.35,sh=(38,60,104));M.r[M.n['bld']][12]=3.2;M.r[M.n['bld']][13]=.0
env('bldl',(44,56,86),.06,.05,alt=-3,line=.35,sh=(38,60,104));M.r[M.n['bldl']][12]=3.2;M.r[M.n['bldl']][13]=.42
env('glass',(24,38,70),.05,.3,alt=-3,line=.3,sh=(70,120,184));M.r[M.n['glass']][12]=1.9;M.r[M.n['glass']][13]=.02
env('floor',(118,122,134),.10,.9,refl=.75,spec=.35,line=.4);env('wall',(168,178,196),.04,1.5,spec=.12);env('wall2',(136,148,172),.04,1.5,spec=.12);env('ceil',(176,186,204),.03,1.4);env('seat',(30,58,150),.10,9,spec=.05);env('seatd',(20,38,104),.08,9);env('steel',(186,196,214),.02,3,spec=.9);env('frame',(74,84,106),.03,3,spec=.3);env('door',(150,162,184),.03,1.5,spec=.25);env('vent',(70,80,100),.05,4);env('strap',(226,232,244),0,3);env('ad1',(90,120,170),.35,5);env('ad2',(170,130,120),.35,5)
env('trainb',(170,184,206),.03,.7,spec=.3);env('trains',(34,72,160),.03,.7,spec=.2)
emi('lamp',(236,244,255));emi('lampd',(70,86,120));emi('lampw',(255,236,206));emi('win',(196,222,255));emi('sun',(255,246,220));emi('neon',(80,220,250));emi('ember',(255,170,80));emi('white',(255,255,255))
# ---------------------------------------------------------------- night city around everything
def city(seed=1,lit=False,n=150,r0=45,r1=420,base=-110,keep=None):
    g=Geo();r=np.random.RandomState(seed);m='bldl' if lit else 'bld'
    for i in range(n):
        a=r.rand()*6.2832;d=r0+(r1-r0)*r.rand()**.75;w,l=r.uniform(16,38,2);x,z=math.sin(a)*d,math.cos(a)*d
        if keep and keep(x,z,w,l): continue
        h=-base+r.uniform(-70,46)*(.5+.5*min(1,d/160))+(40 if r.rand()<.08 else 0)-14
        g.box((x,base+h/2,z),(w,h,l),m,top='dark')
        if r.rand()<.5: g.box((x+w*.2,base+h+2,z),(5,4,6),'dark')
        if r.rand()<.3: g.cyl((x,base+h,z),(x,base+h+14,z),.25,'dark',5)
    q=g.mesh(cast=0);return q
def torii(g,x,y,z,s=1.):
    for sx in(-1,1): g.cyl((x+sx*1.75*s,y,z),(x+sx*1.6*s,y+4.6*s,z),.19*s,'red',14,.16*s);g.cyl((x+sx*1.75*s,y,z),(x+sx*1.75*s,y+.45*s,z),.24*s,'black',14)
    g.box((x,y+3.75*s,z),(4.3*s,.30*s,.20*s),'red');g.box((x,y+4.2*s,z),(.34*s,.62*s,.22*s),'black')
    n=9
    for i in range(n):
        u0=i/n*2-1;u1=(i+1)/n*2-1;c=lambda u:4.72*s+.30*s*abs(u)**2.4;um=(u0+u1)/2;R=ax([0,0,1],math.degrees(math.atan2(c(u1)-c(u0),2.75*s*(u1-u0))));g.box((x+um*2.75*s,y+c(um),z),(5.62*s/n,.30*s,.34*s),'red',R);g.box((x+um*2.95*s,y+c(um)+.24*s,z),(6.05*s/n,.17*s,.5*s),'black',R)
    pt=[(x-1.62*s+3.24*s*i/14,y+3.42*s-.42*s*(1-((i-7)/7)**2),z+.02) for i in range(15)]
    for a,b in zip(pt[:-1],pt[1:]): g.cyl(a,b,.075*s,'rope',8)
    for i in(3,6,8,11): p=pt[i];g.box((p[0],p[1]-.24*s,p[2]+.02),(.12*s,.2*s,.01),'paper');g.box((p[0]+.05*s,p[1]-.44*s,p[2]+.02),(.12*s,.22*s,.01),'paper')
def rooftop():
    g=Geo();f=Geo();f.quad((-14,0,12),(14,0,12),(14,0,-12),(-14,0,-12),'roofw')
    fl=f.mesh(cast=0,floor=1)
    for x in np.arange(-14,14.1,2.0): g.box((x,.004,0),(.03,.008,24),'concd')
    for z in np.arange(-12,12.1,2.0): g.box((0,.004,z),(28,.008,.03),'concd')
    for a,b,c in(((0,.35,-12),(28,.7,.35),0),((0,.35,12),(28,.7,.35),0),((-14,.35,0),(.35,.7,24),1),((14,.35,0),(.35,.7,24),1)):
        g.box(a,b,'conc')
        n=14 if c==0 else 12
        for i in range(n+1): p=(-14+28*i/n,.7,a[2]) if c==0 else (a[0],.7,-12+24*i/n);g.cyl(p,(p[0],1.75,p[2]),.03,'dark',6)
        for y in(1.2,1.75): g.cyl((-14,y,a[2]),(14,y,a[2]),.035,'metal',6) if c==0 else g.cyl((a[0],y,-12),(a[0],y,12),.035,'metal',6)
    torii(g,0,0,-6.5,1.15)
    def tank(x,z,k=1.):
        for sx in(-1,1):
            for sz in(-1,1): g.cyl((x+sx*.9*k,0,z+sz*.9*k),(x+sx*.75*k,2.4*k,z+sz*.75*k),.07,'dark',6)
        g.cyl((x,2.4*k,z),(x,4.9*k,z),1.25*k,'concd',20);g.cyl((x,4.9*k,z),(x,5.7*k,z),1.35*k,'dark',20,.05)
        for y in(2.8,3.6,4.4): g.cyl((x,y*k,z),(x,y*k+.07,z),1.28*k,'dark',20)
    tank(9.5,-8.5);tank(-11,7.5,.8)
    for x,z in((-9,-9.5),(-7.2,-9.5),(-5.4,-9.7),(11,3),(11,5)):
        g.box((x,.6,z),(1.4,1.2,.9),'conc');g.cyl((x,.62,z+.46),(x,.62,z+.50),.42,'dark',16);g.box((x,.05,z),(1.5,.1,1.),'dark')
    g.box((6,1.5,-10),(3.2,3,2.6),'concd');g.box((6,1.05,-8.68),(1,2.1,.06),'metal');g.box((6,2.4,-8.55),(.5,.12,.2),'lampd')
    for p in((-3,10),(4,-11)): g.cyl((p[0],0,p[1]),(p[0],6,p[1]),.04,'metal',6);[g.cyl((p[0]-.6,y,p[1]),(p[0]+.6,y,p[1]),.02,'metal',4) for y in(4.6,5.1,5.6)]
    b=Geo();b.box((0,-60.1,0),(28.6,120,24.6),'glass');return [fl,g.mesh(),b.mesh(cast=0)]
def tower(): g=Geo();g.box((-14,-200,0),(20,420,60),'glass');return g.mesh(cast=0)
HL=22
def train(hole=None,lit=True,warm=False,broken=False):
    f=Geo();g=Geo();r=np.random.RandomState(5);L_=2*HL;f.quad((-1.42,0,HL),(1.42,0,HL),(1.42,0,-HL),(-1.42,0,-HL),'floor');lp='lampw' if warm else 'lamp'
    g.box((0,.004,0),(.5,.008,L_),'vent')
    zs=np.arange(-HL,HL,5.5)
    for sx in(-1,1):
        X=sx*1.44
        for z0 in zs:
            dz=z0+.9;  # door at z0+.25 .. z0+1.55
            g.box((X,1.02,dz-.36),(.05,2.04,.70),'door');g.box((X,1.02,dz+.36),(.05,2.04,.70),'door')
            sw='frame'
            for q in(-.36,.36):   # door glass openings: dark frame round a see-through hole is faked with a raised pane
                g.box((X-sx*.03,1.35,dz+q),(.02,.98,.48),'frame');g.box((X-sx*.042,1.35,dz+q),(.012,.88,.38),'pane')
            g.box((X-sx*.03,1.0,dz),(.03,2.04,.03),'frame');g.box((X-sx*.02,2.10,dz),(.12,.14,1.6),'wall2');g.box((X-sx*.085,2.12,dz),(.01,.09,.5),'ad1' if r.rand()<.5 else 'lampd')
            z1,z2=z0+1.75,z0+5.55;zm=(z1+z2)/2;ln=z2-z1
            g.box((X,.42,zm),(.06,.84,ln),'wall');g.box((X,1.98,zm),(.06,.5,ln),'wall');
            for zz in(z1+.02,zm,z2-.02): g.box((X,1.3,zz),(.06,1.0,.16),'wall')
            g.box((X-sx*.03,.86,zm),(.06,.05,ln),'steel');g.box((X-sx*.03,1.72,zm),(.05,.04,ln),'frame')
            # bench
            g.box((sx*1.17,.40,zm),(.52,.13,ln-.12),'seat');g.box((sx*1.38,.70,zm),(.10,.50,ln-.12),'seat',ax([0,0,1],sx*-7));g.box((sx*1.27,.18,zm),(.30,.34,ln-.2),'vent')
            for k in range(1,7): g.box((sx*1.165,.468,z1+.06+(ln-.12)*k/7),(.50,.006,.014),'seatd')
            for zz in(z1+.03,z2-.03):
                g.cyl((sx*.93,0,zz),(sx*.93,2.2,zz),.018,'steel',8);g.cyl((sx*1.4,.95,zz),(sx*.93,.95,zz),.016,'steel',6);g.box((sx*1.17,.66,zz),(.46,.56,.02),'wall2')
            # rack
            for x in(1.02,1.12,1.22,1.32): g.cyl((sx*x,1.80,z1),(sx*x,1.80,z2),.011,'steel',5)
            for zz in np.linspace(z1+.1,z2-.1,4): g.cyl((sx*1.4,1.94,zz),(sx*1.0,1.80,zz),.012,'steel',5)
        for za,zb in(((-HL,hole[0]-.5),(hole[1]+.5,HL)) if hole else ((-HL,HL),)): g.cyl((sx*.60,1.93,za),(sx*.60,1.93,zb),.016,'steel',8)
        for z in np.arange(-HL,HL,1.2):
            if hole and hole[0]<z<hole[1]: continue
            g.cyl((sx*.60,1.93,z),(sx*.60,2.26,z),.012,'steel',5)
    # ceiling
    def inhole(z): return hole and hole[0]<z<hole[1]
    st=.55
    for z in np.arange(-HL,HL,st):
        zm=z+st/2
        if inhole(zm): continue
        for sx in(-1,1):
            a,b=((sx*.78,2.30),(sx*1.44,2.16));q=[(a[0],a[1],z),(a[0],a[1],z+st),(b[0],b[1],z+st),(b[0],b[1],z)];g.quad(*(q if sx>0 else q[::-1]),'ceil')
        g.quad((-.78,2.30,z),(-.78,2.30,z+st),(.78,2.30,z+st),(.78,2.30,z),'ceil');g.box((0,2.29,zm),(.42,.03,st*.9),'vent')
        if int((z+HL)/st)%4!=3:
            ok=lit and (not broken or r.rand()<.55)
            for sx in(-1,1): g.box((sx*.50,2.275,zm),(.13,.05,st*1.01),lp if ok else 'lampd')
        else: [g.box((sx*.50,2.28,zm),(.16,.05,st*.96),'frame') for sx in(-1,1)]
        if int((z+HL)/st)%8==5 and not hole: g.box((0,2.02,zm),(.62,.40,.012),'ad1' if r.rand()<.5 else 'ad2')
    if hole:
        for i in range(26):  # torn metal round the hole
            z=r.choice(hole)+r.uniform(-.2,.2);x=r.uniform(-1.4,1.4);R=ax([1,0,0],r.uniform(-70,70))@ax([0,0,1],r.uniform(-50,50));g.box((x,2.28+r.uniform(-.25,.35),z),(r.uniform(.1,.45),.02,r.uniform(.3,.9)),'wall2',R)
        for i in range(18): g.box((r.uniform(-1.2,1.2),.05,r.uniform(hole[0]-1,hole[1]+1)),(r.uniform(.05,.3),r.uniform(.02,.1),r.uniform(.05,.4)),'wall2',ax([0,1,0],r.uniform(0,180))@ax([1,0,0],r.uniform(-30,30)))
    for z in(-HL,HL): g.box((0,1.15,z),(2.9,2.3,.08),'wall2');g.box((0,1.02,z-np.sign(z)*.05),(.86,2.04,.04),'door');g.box((0,1.4,z-np.sign(z)*.08),(.5,.8,.02),'pane')
    return [f.mesh(cast=0,floor=1),g.mesh()]
env('pane',(26,40,72),.0,1,spec=.8,line=.3)
_st=None
def straps(sw,hole=None):
    """hanging straps swung by sw (radians)"""
    global _st
    if _st is None:
        g=Geo();g.box((0,-.13,0),(.012,.26,.035),'strap')
        a=[(0,-.26,0),(0,-.40,-.075),(0,-.40,.075)]
        for i in range(3): g.cyl(a[i],a[(i+1)%3],.012,'strap',6)
        _st=g.mesh(cast=0)
    V=[];N=[];T=[];k=0;n=len(_st.V);r=np.random.RandomState(2)
    for sx in(-1,1):
        for z in np.arange(-HL+.4,HL,.62):
            if hole and hole[0]<z<hole[1]: r.rand();continue
            j=r.rand();R=ax([0,0,1],math.degrees(sw)*(.8+.4*j)+4*math.sin(z*3+sw*9))@ax([1,0,0],6*math.sin(z*5));V.append(_st.V@R.T+[sx*.60,1.93,z]);N.append(_st.N@R.T);T.append(_st.T+k);k+=n
    m=len(T);return Mesh(np.concatenate(V),np.concatenate(T),np.concatenate(N),np.tile(_st.M,m),np.tile(_st.G,m)+np.repeat(np.arange(m)*4,len(_st.T)),cast=0,cull=2)
def train_out():
    """train from outside, along z at x 0, on a viaduct"""
    g=Geo()
    for c in range(-3,4):
        z=c*20.5;g.box((0,1.15,z),(3,2.6,20),'trainb');g.box((0,.35,z),(3.02,.5,20.02),'trains');g.box((0,2.15,z),(3.02,.12,20.02),'trains');g.box((0,2.62,z),(2.4,.36,19),'conc')
        for sx in(-1,1):
            for i in range(4):
                zz=z-7.5+i*5;g.box((sx*1.505,1.35,zz+.0),(.03,1.02,2.5),'frame');g.box((sx*1.52,1.35,zz),(.03,.86,2.34),'win')
                for q in(-.36,.36): g.box((sx*1.505,1.15,zz+2.5+q),(.03,1.95,.66),'door');g.box((sx*1.525,1.42,zz+2.5+q),(.02,.9,.4),'win')
            for i in(-8,-6,6,8): g.box((sx*.9,-.35,z+i),(.4,.7,.9),'black')
    q=g.mesh(cast=0);v=Geo();v.box((0,-1.3,0),(6,.9,400),'concd');[v.box((sx*2.9,-.55,0),(.2,.7,400),'conc') for sx in(-1,1)]
    for z in range(-200,201,25): v.box((0,-31,z),(3.4,60,2.4),'concd')
    for z in range(-200,201,20): v.cyl((3.4,-1,z),(3.4,6.4,z),.12,'dark',6);v.box((1.6,6.2,z),(3.8,.12,.12),'dark')
    v.cyl((0,5.6,-200),(0,5.6,200),.02,'dark',4);return q,v.mesh(cast=0)
def sword():
    """katana along +y from the grip centre: (blade, fittings)"""
    b=Geo();n=16;P=[]
    for i in range(n+1):
        u=i/n;y=.135+.74*u;x=.050*u*u;w=.030*(1-.28*u);P.append((np.array([x+w*.55,y,0]),np.array([x-w*.05,y,.0042]),np.array([x-w*.45,y,0]),np.array([x-w*.05,y,-.0042])))
    P.append(tuple([np.array([.050+.012,.135+.74+.045,0])]*4))
    for a,c in zip(P[:-1],P[1:]):
        for j in range(4): k=(j+1)%4;b.quad(a[j],c[j],c[k],a[k],'blade' if j in(1,2) else 'bladee',g=199)
    h=Geo();h.cyl((0,.115,0),(0,.135,0),.040,'gold',16);h.cyl((0,-.13,0),(0,.115,0),.0165,'wrapk',10)
    for i in range(7): h.cyl((0,-.115+i*.033,0),(0,-.105+i*.033,0),.0185,'gold' if i in(0,6) else 'wrapl',10)
    return b.mesh(),h.mesh()
M.add('blood',0,(158,20,32),(98,10,26),(70,6,20),spec=.5,line=.5);M.add('cutc',0,(74,6,18),(50,4,14),(40,2,10),line=0);M.add('blade',0,(226,234,246),(120,138,176),(90,104,146),spec=.9);M.add('bladee',0,(250,252,255),(190,206,232),(150,166,200),spec=1.);M.add('gold',0,(212,170,92),(136,96,62),(96,64,52));M.add('wrapk',0,(52,48,70),(28,26,44),(20,18,32));M.add('wrapl',0,(92,88,116),(52,50,74),(34,32,50))
M.add('bladef',2,(255,244,196),(255,244,196));M.add('saya',0,(40,38,58),(22,20,36),(16,14,28),spec=.6)
SWORD=sword()
def saya():
    g=Geo();n=12
    for i in range(n): u,v=i/n,(i+1)/n;g.cyl((.05*u*u,.13+.80*u,0),(.05*v*v,.13+.80*v,0),.0175,'saya',10,g=198)
    g.cyl((0,.10,0),(0,.14,0),.020,'gold',10);return g.mesh()
SAYA=saya()
def chunks(P0,Vv,t,seed,n=40,s=(.08,.5),m=('conc','concd','metal'),grav=9.8,spin=8,floor=None):
    """tumbling 3D debris"""
    r=np.random.RandomState(seed);g=Geo()
    for i in range(n):
        v=np.array(Vv(r));p=np.array(P0)+r.uniform(-1,1,3)*[1.2,.3,1.2]+v*t+np.array([0,-grav*t*t/2,0]);z=r.uniform(*s)*np.array([1,r.uniform(.3,.9),r.uniform(.5,1)])
        if floor is not None and p[1]<floor+z[1]/2: p[1]=floor+z[1]/2
        a=r.normal(size=3);g.box(p,z,m[i%len(m)],ax(a,r.uniform(-1,1)*spin*57*t+r.uniform(0,360)))
    q=g.mesh(cast=0);return q
# ---------------------------------------------------------------- sky
import bg as _bg
def pano(kind):
    f=f'/home/claude/v3/cache/pano_{kind}.png'
    if not os.path.exists(f):
        k='dawn' if 'dawn' in kind else ('storm' if kind=='storm' else 'night');w,h=4096,1400;a=_bg.sky(w,h,k,{'night':3,'storm':14}.get(kind,8));
        b=int(w*.12);t=np.linspace(0,1,b)[None,:,None];a=a.astype(np.float32);a[:,-b:]=a[:,-b:]*(1-t)+a[:,b-1::-1]*t if False else a[:,-b:]*(1-t)+a[:,:b][:,::-1]*t;a=a.astype(np.uint8)
        im=_bg.np2img(a);s=_bg.surf(w,h);c=s.getCanvas();c.drawImage(im,0,0)
        if kind!='storm': c.drawImage(_bg.skyline(w,h,930,kind in('nightlit','dawnlit'),'dawn' if 'dawn' in kind else 'night',5),0,-10)
        s.makeImageSnapshot().save(f,_bg.skia.kPNG)
    return cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB)
_p={}
def sky(cam,kind,shift=0.,dark=1.,blur=0,hz=930,el=70.):
    if kind not in _p: _p[kind]=pano(kind)
    P=_p[kind];h,w=P.shape[:2];q=4;W2,H2=cam.w//q,cam.h//q;y,x=np.mgrid[0:H2,0:W2].astype(np.float32);x=((x+.5)*q-cam.w/2)/cam.fl;y=-((y+.5)*q-cam.h/2)/cam.fl;R=cam.R.astype(np.float32)
    d=x[...,None]*R[0]+y[...,None]*R[1]+R[2];az=np.arctan2(d[...,0],d[...,2])/6.2832+.5+shift;e=np.degrees(np.arctan2(d[...,1],np.hypot(d[...,0],d[...,2])))
    # unwrap so the interpolation never crosses the seam
    c=az[H2//2,W2//2];az=az-np.round(az-c);mx=cv2.resize((az*w).astype(np.float32),(cam.w,cam.h));my=cv2.resize((hz-e/el*hz).astype(np.float32),(cam.w,cam.h));o=cv2.remap(P,np.mod(mx,w-1).astype(np.float32),np.clip(my,0,h-1),cv2.INTER_LINEAR)
    if blur: o=cv2.blur(o,(int(blur),1))
    return o if dark==1. else cv2.convertScaleAbs(o,alpha=dark)
