"""stage.py - directing layer: acting from mocap, IK, sword, 2D effects over 3D, post"""
from world import *;from fighter import *;from face import Face
import skia,fx;from fx import *
import core
from core import seg,eo,ei,eio,back,lerp,cl,shake,at,np2img,img2np,paint,ink,poly,path,mix,PLUS,SCREEN
sin,cos,pi=math.sin,math.cos,math.pi
ENV=np.load('/home/claude/film/env.npy')
VO={1:10.7,2:14.0,3:17.4,4:22.0,5:38.6,6:50.6,7:61.8,8:67.6,9:73.6,10:92.9,11:97.6,12:107.6,13:112.6}
def lip(i,T,rest='flat',loud='talk',k=1.):
    f=int((T-VO[i])*12)*2;a=float(ENV[i][f]) if 0<=f<ENV.shape[1] else 0
    return dict(mouth=loud,mo=float(cl(a*k))) if a>.13 else dict(mouth=rest)
def blink(td,ts,o=1.): return o*(0. if any(abs(td-x)<.05 for x in ts) else (.45 if any(abs(td-x)<.13 for x in ts) else 1.))
n_=len(ORDER);DESC=np.zeros((n_,n_),bool)
for i in range(n_):
    j=i
    while j>=0: DESC[j,i]=True;j=PAR[j]
def turn(GR,Pp,bone,R):
    i=BI[bone] if isinstance(bone,str) else bone;m=DESC[i];J=Pp[i].copy();GR[m]=np.einsum('ij,njk->nik',R,GR[m]);Pp[m]=(Pp[m]-J)@R.T+J;Pp[i]=J
def ik(GR,Pp,sd,tgt,pole):
    a,e,w=[Pp[BI[n+sd]].copy() for n in('upperarm01','lowerarm01','wrist')];l1=np.linalg.norm(e-a);l2=np.linalg.norm(w-e);d=np.array(tgt,float)-a;D=min(np.linalg.norm(d),(l1+l2)*.995);d/=np.linalg.norm(d);x=(l1*l1-l2*l2+D*D)/(2*D);h=math.sqrt(max(0,l1*l1-x*x));pl=np.array(pole,float);pl=pl-(pl@d)*d;pl/=np.linalg.norm(pl)+1e-9;E=a+d*x+pl*h
    turn(GR,Pp,'upperarm01'+sd,rotv(e-a,E-a));e=Pp[BI['lowerarm01'+sd]];w=Pp[BI['wrist'+sd]];turn(GR,Pp,'lowerarm01'+sd,rotv(w-e,a+d*D-e))
class Actor:
    def __init__(s,k): s.f=Fighter(k);make_extra(s.f);s.face=Face(s.f);s.k=k;s.rt={};s.hand={};H=s.f.H
    def grip(s,GR,Pp,sd='.R'):
        H=s.f.H;w=H[BI['wrist'+sd]];mid=H[BI['finger3-1'+sd]];ac=H[BI['finger5-1'+sd]]-H[BI['finger2-1'+sd]];ac/=np.linalg.norm(ac);fw=(mid-w);L_=np.linalg.norm(fw);fw/=L_;pn=np.cross(fw,ac);pn*=np.sign(pn@b_palm(s.f,sd));G=GR[BI['wrist'+sd]];W=Pp[BI['wrist'+sd]]
        c=W+G@(fw*L_*.98+pn*.030);y=G@(-ac*.94+fw*.34);y/=np.linalg.norm(y);x=G@fw;x-=(x@y)*y;x/=np.linalg.norm(x);return c,np.stack([x,y,np.cross(x,y)],1)
    def clip(s,name):
        if name not in s.rt: s.rt[name]=Retarget(s.f.b,BVH(f'/home/claude/v3/bvh/{name}.bvh'))
        return s.rt[name]
AC={}
def actor(k):
    if k not in AC: AC[k]=Actor(k)
    return AC[k]
def yawm(a): return ax([0,1,0],a)
def headg(R): d=R@np.array([0,0,1.]);return math.degrees(math.atan2(d[0],d[2]))
class Act:
    """a piece of motion placed in the scene. yaw: heading of the chest at frame f0 (0 = +z)"""
    def __init__(s,k,clip,f0,sp=1.,pos=(0,0,0),yaw=0.,travel=1.,ground=True):
        s.a=actor(k);s.r=s.a.clip(clip);s.f0,s.sp,s.pos,s.travel,s.ground=f0,sp,np.array(pos,float),travel,ground;g,q=s.r(f0);d=(g['spine01']+g['root'])@np.array([0,0,1.]);s.Y=yawm(yaw-math.degrees(math.atan2(d[0],d[2])));s.q0=q
    def __call__(s,t,hands=(.35,.35),over=None,lift=0,arms=(),aim=None,look=None,lean=None,rot=None,off=(0,0,0),twist=0,frame=None,elbow=None,thumb=(.5,.5),two=False,pose=None):
        a=s.a;F=a.f
        if pose is not None: g=pose[0];q=np.array([s.q0[0],pose[1],s.q0[2]])
        else: g,q=s.r(s.f0+t*120*s.sp if frame is None else frame);g={k:s.Y@v for k,v in g.items()}
        d=(q-s.q0)*[1,0,1]*s.travel;r=s.pos+s.Y@d+np.array(off,float);o=F.hands(hands[0],hands[1],*thumb)
        if over: o.update(over)
        GR,Pp=compose(F.b,g,np.array([0,q[1],0]),o)
        if s.ground: lo=min(Pp[BI[n+sd]][1]-F.H[BI[n+sd]][1] for n in('foot','toe2-1') for sd in('.L','.R'));Pp[:,1]-=lo
        Pp+=[r[0],r[1]+lift,r[2]]
        if lean is not None: turn(GR,Pp,'spine05',ax(lean[0],lean[1]))
        if twist: turn(GR,Pp,'spine05',yawm(twist))
        for sd,tg,pole in arms: ik(GR,Pp,sd,tg,pole)
        if aim is not None: # point the blade
            c,R=a.grip(GR,Pp);turn(GR,Pp,'wrist.R',rotv(R[:,1],np.array(aim,float)))
        if two: c,R=a.grip(GR,Pp);ik(GR,Pp,'.L',c-R[:,1]*.10+R[:,0]*-.05+R[:,2]*0,(0,-1,0) if elbow is None else elbow)
        if look is not None:
            h=BI['head'];d=np.array(look,float)-Pp[h];cur=GR[h]@np.array([0,0,1.]);d/=np.linalg.norm(d);an=math.degrees(math.acos(max(-1,min(1,cur@d))));v=np.cross(cur,d);k=min(1,62/max(an,1e-3))
            if np.linalg.norm(v)>1e-4: turn(GR,Pp,'neck02',ax(v,an*k*.4));turn(GR,Pp,'head',ax(v,an*k*.6))
            up=GR[h]@np.array([0,1.,0]) # take out most of the tilt
        if rot is not None: # whole body about the pelvis
            c=Pp[0].copy();Q=ax(rot[0],rot[1]);GR=np.einsum('ij,njk->nik',Q,GR);Pp=(Pp-c)@Q.T+c
        return GR,Pp
BLUEW=(.75,.85,1.)
def NIGHT(**k): d=dict(key=(.86,.90,.98),shade=(.66,.78,1.0),amb=(.24,.31,.48),fog=.0035,fogc=(.09,.15,.29),sh=.35,rimc=(.62,.82,1.),rim=.75);d.update(k);return d
def TRAIN(on=1.,**k): d=dict(key=(.90,.92,.98),shade=(.74,.82,1.0),amb=(.34*on+.06,.38*on+.07,.50*on+.10),fog=.030,fogc=(.06*on+.03,.085*on+.04,.15*on+.07),sh=.22,rimc=(.78,.88,1.),rim=.7,pts=[((0,2.12,z),(.80*on,.90*on,1.06*on),4.6,0) for z in range(-20,21,4)]);d.update(k);return d
def DAWNL_(**k): d=dict(key=(1.04,.98,.92),shade=(1.0,.88,.96),amb=(.62,.54,.60),fog=.022,fogc=(.86,.64,.56),sh=.5,rimc=(1.,.88,.66),rim=.95,thr=.18);d.update(k);return d
FPS=30
Cam.K=.86
class Stage:
    def __init__(s): s.cache={}
    def begin(s,T,f):
        s.T=T;s.f=f;s.m=[];s.B=[];s.Fr=[];s.L=None;s.mirror=None;s.focus=np.zeros(3);s.sr=2.2;s.nc=0;s.line=1.;s.tex=None;s.skyim=None;s.dofb=0;s.fgz=0;s.blurbg=None;s.texk=None;s.linec=(.05,.055,.11)
        s.d=int(f*.4);s.texs={};s.two=None
    def act(s,*a,**k):
        q=('a',a,tuple(sorted((x,str(y)) for x,y in k.items())))
        if q not in s.cache: s.cache[q]=Act(*a,**k)
        return s.cache[q]
    def memo(s,k,fn):
        if k not in s.cache: s.cache[k]=fn()
        return s.cache[k]
    def put(s,act,GRP,e=None,sword='hand',fire=0.,wind=(0,0,0),t=0.,floor=0.,cloth=True,wound=0,carry=None):
        """add an actor for this frame"""
        a=act.a if isinstance(act,Act) else act;F=a.f;GR,Pp=GRP;F.wound=wound;F.sagk=1.6 if carry is not None else 7.5
        nf=round(s.T*FPS);new=s.first or getattr(a,'nf',-9) not in(nf,nf-1);a.nf=nf   # just entered: settle hair and cloth first
        if carry is not None and not new and F.state:   # the camera falls with him: move the simulation along
            dv=np.array(carry,float);F.hp=F.hp+dv;F.hT0=F.hT0+dv
            for z in F.state: z[0][:]+=f32(dv);z[1][:]+=f32(dv);z[2]=z[2]+dv
        if new or cloth:
            if new: F.reset()
            for _ in range(18 if new else 1):
                if new: F.step(GR,Pp,1/12.,wind,4,floor)
                else: F.step(GR,Pp,1/FPS,wind,2,floor)
        v=np.zeros(3)
        if getattr(a,'lastP',None) is not None and not new: v=np.clip((a.lastP-Pp[BI['head']])*10,-1.6,1.6)
        a.lastP=Pp[BI['head']].copy()
        ms=F.meshes(GR,Pp,t,sway=v*1.0+np.array(wind)*.05)
        if a.k=='ren':
            if sword=='hand':
                c,R=a.grip(GR,Pp);bl=xf(SWORD[0],R,c)
                if fire>.5: bl.M=np.full_like(bl.M,M.n['bladef'])
                ms+=[bl,xf(SWORD[1],R,c)];s.hilt,s.tip=c+R[:,1]*.16,c+R[:,1]*.92
            hp=BI['root'];q=F.H[hp];o=np.array([.185,F.yw-.03,.03]);Rr=GR[hp];Rs=Rr@ax([1,0,0],-112)@ax([0,0,1],10);c=Pp[hp]+Rr@(o-q);ms.append(xf(SAYA,Rs,c))
            if sword=='hip': ms+=[xf(SWORD[0],Rs,c),xf(SWORD[1],Rs,c)];s.hilt=c
        off=0 if a.k=='ren' else .5
        for q in ms[:2]: q.A=q.A.copy();q.A[:,0]=np.where(q.A[:,1]>-1,np.clip(q.A[:,0],.002,.998)*.5+off,q.A[:,0])
        s.m+=ms;s.texs[a.k]=a.face(**(e or {}))
        s.focus=s.focus+Pp[BI['spine03']];s.nc+=1;s.last=dict(GR=GR,P=Pp,head=Pp[BI['head']]+GR[BI['head']]@np.array([0,.07,.02]),hR=Pp[BI['finger3-1.R']],hL=Pp[BI['finger3-1.L']],chest=Pp[BI['spine02']],fR=Pp[BI['foot.R']],fL=Pp[BI['foot.L']],root=Pp[0]);return s.last
    def key(s,side=1,up=.78,front=.42,**pre):
        d=s.cam.R[0]*side*.6+np.array([0,up,0])-s.cam.R[2]*front;s.L=Light(dir=tuple(d),**pre)
    def pt(s,p): return s.cam.proj(p)
    def px(s,p): return s.cam.fl/max(.05,s.cam.proj(p)[2])   # pixels per metre there
_at=np.zeros((1024,2048,4),np.uint8)
def atlas(d):
    _at[:]=0
    for k,o in(('ren',0),('kur',1024)):
        if k in d: _at[:,o:o+1024]=d[k]
    return _at
S=Stage()
_cs=core.surf()
def finish(S,r):
    """render the 3D, lay the 2D effects behind and in front, grade"""
    T=S.T;S.cam.pos=S.cam.pos+S.cam.R[0]*.012*sin(T*1.1+.4)*1.+S.cam.R[1]*.010*sin(T*1.7+2)
    c0=S.focus/max(1,S.nc);im,dp,cm=render(S.m,S.cam,S.L,S.skyim,atlas(S.texs),shadow_c=c0,shadow_r=S.sr,line=S.line,linec=S.linec,mirror=S.mirror) if not S.two else S.two
    m=cm.astype(np.float32)/252.
    if S.dofb or S.blurbg:
        inv=1-m;b=im.astype(np.float32)*inv[...,None]
        q=2;b=cv2.resize(b,(W//q,H//q),interpolation=cv2.INTER_AREA);w=cv2.resize(inv,(W//q,H//q),interpolation=cv2.INTER_AREA)
        def bl(x):
            if S.dofb: x=cv2.GaussianBlur(x,(0,0),S.dofb/q)
            if S.blurbg:
                k=S.blurbg
                if k[0]=='dir':
                    n=max(3,int(k[1]/q));K=np.zeros((n,n),np.float32);cv2.line(K,(int(n/2-n/2*cos(k[2])),int(n/2-n/2*sin(k[2]))),(int(n/2+n/2*cos(k[2])),int(n/2+n/2*sin(k[2]))),1);x=cv2.filter2D(x,-1,K/K.sum())
                else:
                    o=x.copy();cx,cy=k[2]/q,k[3]/q
                    for i in range(1,8): z=1+k[1]*i/7;o+=cv2.warpAffine(x,np.float32([[z,0,cx*(1-z)],[0,z,cy*(1-z)]]),(W//q,H//q),borderMode=cv2.BORDER_REPLICATE)
                    x=o/8
            return x
        b=bl(b)/(bl(w)[...,None]+1e-3);b=cv2.resize(b,(W,H));im=(im*m[...,None]+b*(1-m[...,None])).clip(0,255).astype(np.uint8)
    if S.fgz: # soft foreground
        k=(dp<S.fgz).astype(np.float32);k2=cv2.GaussianBlur(k,(0,0),13);b=cv2.GaussianBlur(im.astype(np.float32)*k[...,None],(0,0),13)/(k2[...,None]+1e-3);im=(im*(1-k2[...,None])+b*k2[...,None]).clip(0,255).astype(np.uint8)
    c=_cs.getCanvas();c.restoreToCount(1);c.resetMatrix();LS=core.LS;LS[0]=1.
    if S.B:
        c.drawImage(np2img(im),0,0)
        for fn in S.B: fn(c)
        b=img2np(_cs.makeImageSnapshot())[...,:3];im=(im*m[...,None]+b*(1-m[...,None])).astype(np.uint8)
    if S.Fr:
        c.drawImage(np2img(im),0,0)
        for fn in S.Fr: fn(c)
        im=img2np(_cs.makeImageSnapshot())[...,:3]
    r=dict(r or {});r.setdefault('bloom',.42);r.setdefault('grade','ref');S.dbg=(dp,cm)
    if r.get('ink_'): r['ink_']=dict(r['ink_'])
    return post(np.ascontiguousarray(im),S.f,**r)
fx.GRADE['ref']=lut((.012,.018,.042),(1.02,1.02,1.),(.985,1.,1.01));fx.GRADE['warm']=lut((.04,.02,.04),(1.0,1.04,1.06),(1.04,.985,.95));fx.GRADE['sun']=lut((.035,.025,.05),(1.02,1.06,1.08),(1.03,.985,.95))
