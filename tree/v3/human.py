"""human.py - builds a muscular anatomical body from the CC0 MakeHuman mesh; skinning, subdivision, mocap retarget"""
import numpy as np, json, os, glob, math as math_
from scipy.sparse import csr_matrix, coo_matrix
MH='/home/claude/src/mh/makehuman/data/'
def load_obj():
    V=[];F=[];G=[];g='';names={}
    for l in open(MH+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f': F.append([int(x.split('/')[0])-1 for x in p[1:]]);G.append(g)
    return np.array(V),F,np.array(G)
def target(path):
    t=[(int(p[0]),float(p[1]),float(p[2]),float(p[3])) for p in (l.split() for l in open(MH+'targets/'+path)) if len(p)==4 and p[0][0]!='#']
    a=np.array(t); return a[:,0].astype(int),a[:,1:]
def catmull(nv,Q):
    """Catmull-Clark matrix and new quads. Q (m,4)"""
    Q=np.asarray(Q);m=len(Q); E={};fe=np.zeros((m,4),int)
    for i,q in enumerate(Q):
        for j in range(4):
            a,b=q[j],q[(j+1)%4];k=(a,b) if a<b else (b,a); fe[i,j]=E.setdefault(k,len(E))
    ev=np.array(list(E.keys()));ne=len(ev);r=[];c=[];d=[]
    F0=nv;E0=nv+m
    for j in range(4): r.append(F0+np.arange(m));c.append(Q[:,j]);d.append(np.full(m,.25))
    fc=np.bincount(fe.ravel(),minlength=ne);bd=fc==1
    # edge points
    inner=~bd
    for j in (0,1): r.append(E0+np.arange(ne));c.append(ev[:,j]);d.append(np.where(bd,.5,.25))
    for j in range(4):
        e=fe[:,j];ok=inner[e]
        for k in range(4): r.append(E0+e[ok]);c.append(Q[ok,k]);d.append(np.full(ok.sum(),.0625))
    # vertex points
    val=np.bincount(ev.ravel(),minlength=nv).astype(float);nf=np.bincount(Q.ravel(),minlength=nv).astype(float);isb=np.zeros(nv,bool);isb[ev[bd].ravel()]=True
    n=np.maximum(val,1);intr=~isb
    v=np.arange(nv);r.append(v);c.append(v);d.append(np.where(intr,(n-3)/n,.75))
    for j in (0,1): # edge midpoints: 2/n * mean(mid) = sum(mid)*2/n^2
        a=ev[:,j]
        for k in (0,1):
            o=intr[a];r.append(a[o]);c.append(ev[o,k]);d.append(1./n[a[o]]**2)
        o=isb[a]&bd;r.append(a[o]);c.append(ev[o,1-j]);d.append(np.full(o.sum(),.125))
    for j in range(4): # face points mean /n
        a=Q[:,j];o=intr[a]
        for k in range(4): r.append(a[o]);c.append(Q[o,k]);d.append(.25/n[a[o]]**2)
    S=coo_matrix((np.concatenate(d),(np.concatenate(r),np.concatenate(c))),shape=(nv+m+ne,nv)).tocsr()
    s=np.asarray(S.sum(1)).ravel();s[s==0]=1;S=csr_matrix((S.data/np.repeat(s,np.diff(S.indptr)),S.indices,S.indptr),shape=S.shape)
    NQ=[]
    for j in range(4): NQ.append(np.stack([Q[:,j],E0+fe[:,j],F0+np.arange(m),E0+fe[:,(j-1)%4]],1))
    return S,np.concatenate(NQ),np.tile(np.arange(m),4)
def q2t(Q): return np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
class NormalOp:
    def __init__(s,T,n): s.T=T;s.n=n;m=len(T);s.A=csr_matrix((np.ones(3*m,np.float32),(T.T.ravel(),np.tile(np.arange(m),3))),shape=(n,m))
    def __call__(s,V):
        a,b,c=V[s.T[:,0]],V[s.T[:,1]],V[s.T[:,2]];N=s.A@np.cross(b-a,c-a).astype(np.float32); return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
def rotv(a,b):
    """smallest rotation turning direction a into b"""
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b
    if c<-.9999: ax=np.cross(a,[1,0,0]);ax=ax if np.linalg.norm(ax)>.1 else np.cross(a,[0,0,1]);ax/=np.linalg.norm(ax);return 2*np.outer(ax,ax)-np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def ax(a,deg):
    r=np.radians(deg);a=np.asarray(a,float);a=a/np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(r)*K+(1-np.cos(r))*K@K
SK=json.load(open(MH+'rigs/default.mhskel'));WT=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
ORDER=[];_todo=dict(SK['bones'])
while _todo:
    for b in list(_todo):
        p=_todo[b]['parent']
        if p is None or p in ORDER: ORDER.append(b);_todo.pop(b)
BI={b:i for i,b in enumerate(ORDER)};PAR=np.array([-1 if SK['bones'][b]['parent'] is None else BI[SK['bones'][b]['parent']] for b in ORDER])
class Body:
    """metres, y up, faces +z"""
    def __init__(s,targets):
        V,F,G=load_obj(); 
        for p,w in targets:
            i,d=target(p); V[i]+=d*w
        V*=.1; s.V0=V;s.F=F;s.G=G
        # ---- anime head: contour and proportions of a drawn face, flat front, tiny nose
        J_=SK['joints'];pj=lambda b:V[J_[SK['bones'][b]['head']]].mean(0);ey=pj('eye.L')[1];nk=pj('neck01');hz=pj('head')[2];BB=np.unique(np.concatenate([f for f,g in zip(F,G) if g=='body']));bd=V[BB]
        ch=bd[(np.abs(bd[:,0])<.015)&(bd[:,2]>hz+.05)&(bd[:,1]<ey)&(bd[:,1]>ey-.16)];ch=ch[ch[:,2]>ch[:,2].max()-.045][:,1].min();top=bd[:,1].max()
        q=bd[(np.abs(bd[:,1]-ey)<.012)&(bd[:,2]>hz+.03)&(np.abs(bd[:,0])<.09)];fw=np.abs(q[:,0]).max()*1.10;D=.73*2*fw
        near=(np.abs(V[:,0])<.12)&(V[:,1]>nk[1]-.01);y=V[:,1].copy();of=np.interp(y,[nk[1]-.01,ch,ey,top],[0,(ey-ch)-D,0,0]);V[near,1]+=of[near];c1=ey-D
        # front contour: measured half width per height -> wanted half width
        bd=V[BB];T_=np.array([[-.35,.98],[-.12,1.0],[0,1.],[.19,.96],[.375,.90],[.5,.84],[.625,.755],[.75,.62],[.875,.42],[.96,.26],[1.02,.16]]);ys=np.linspace(ey+.05,c1-.004,40);hw=[]
        for yy in ys: w_=bd[(np.abs(bd[:,1]-yy)<.007)&(bd[:,2]>hz+.028)&(np.abs(bd[:,0])<.10)];hw.append(np.abs(w_[:,0]).max() if len(w_) else np.nan)
        hw=np.array(hw);ok=~np.isnan(hw);hw=np.interp(ys,ys[ok][::-1],hw[ok][::-1]);hw=np.convolve(np.pad(hw,3,'edge'),np.ones(7)/7,'valid');want=np.interp((ey-ys)/D,T_[:,0],T_[:,1])*fw;k_=np.clip(want/hw,.45,1.5)
        kk=np.interp(V[:,1],[nk[1]-.01,c1-.03,*ys[::-1],ey+.09,top],[1,1,*k_[::-1],1.07,1.07]);fr=np.clip((V[:,2]-hz+.045)/.04,0,1);kk=1+(kk-1)*np.where(V[:,1]<ey,fr,1);V[near,0]*=kk[near]
        # flat front: one smooth surface through brow, cheeks and chin; then a small nose ridge
        bd=V[BB];Y=lambda y:(ey-y)/D;X_=lambda x:x/fw;bas=lambda x,y:np.stack([np.ones_like(x),y,y*y,y**3,x*x,x*x*y,x*x*y*y,x**4],1)
        fz=bd[(bd[:,2]>hz+.05)&(np.abs(bd[:,0])<fw*.8)&(Y(bd[:,1])>-.5)&(Y(bd[:,1])<1.0)];xx,yy,zz=X_(fz[:,0]),Y(fz[:,1]),fz[:,2];m_=~((np.abs(xx)<.32)&(yy>.02)&(yy<.80))&~((np.abs(np.abs(xx)-.5)<.32)&(np.abs(yy)<.14))
        for _ in range(4):
            co=np.linalg.lstsq(bas(xx[m_],yy[m_]),zz[m_],rcond=None)[0];m_&=zz>bas(xx,yy)@co-.004
        x_,y_=X_(V[:,0]),Y(V[:,1]);S_=bas(x_,np.clip(y_,-.5,1.02))@co;st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
        w=st(.97,.74,np.abs(x_))*st(-.62,-.38,y_)*st(1.03,.93,y_)*np.where((V[:,2]>hz+.03)|((np.abs(x_)<.6)&(y_>.3)&(y_<.98)&(V[:,2]>hz-.03)),1.,0.)
        nose=.0125*np.exp(-(x_/.115)**2)*st(.0,.40,y_)*st(.545,.455,y_)+.0025*np.exp(-(x_/.10)**2)*st(-.1,.1,y_)*st(.5,.4,y_)
        near&=np.isin(np.arange(len(V)),BB);V[near,2]+=(w*(S_+nose-V[:,2]))[near]
        for g_ in('helper-l-eye','helper-r-eye'):
            i=np.unique(np.concatenate([f for f,g in zip(F,G) if g==g_]));c=V[i].mean(0);V[i]=c+(V[i]-c)*[1.5,1.2,.0]+[0,0,0];V[i,2]=bas(X_(V[i,0]),Y(V[i,1]))@co-.0012
        s.anime=[ey,fw,D]
        J=SK['joints'];jp=lambda k:V[J[k]].mean(0)
        s.H=np.array([jp(SK['bones'][b]['head']) for b in ORDER]);s.T_=np.array([jp(SK['bones'][b]['tail']) for b in ORDER])
        fl=V[np.unique(np.concatenate([f for f,g in zip(F,G) if g=='body']))][:,1].min(); s.V0[:,1]-=fl;s.anime[0]-=fl;s.H[:,1]-=fl;s.T_[:,1]-=fl
        W=np.zeros((len(V),len(ORDER)),np.float32)
        for b,l in WT.items():
            if b in BI:
                for i,w in l: W[int(i),BI[b]]=w
        t=W.sum(1,keepdims=True);t[t==0]=1;s.W=W/t
    def part(s,sel):
        """sub-mesh of the quads where sel(group) -> (used base vertices, quads)"""
        Q=np.array([f if len(f)==4 else f+[f[2]] for f,g in zip(s.F,s.G) if sel(g)]);u,inv=np.unique(Q,return_inverse=True);return u,inv.reshape(Q.shape)
    def fk(s,R,root):
        """R: local bone rotations in world axes about the rest pose; returns 4x4 skin matrices per bone and bone heads"""
        n=len(ORDER);GR=np.zeros((n,3,3));P=np.zeros((n,3))
        for i in range(n):
            p=PAR[i]
            if p<0: GR[i]=R[i];P[i]=s.H[i]+root
            else: GR[i]=GR[p]@R[i];P[i]=P[p]+GR[p]@(s.H[i]-s.H[p])
        return GR,P
    def skinmats(s,GR,P): return np.concatenate([GR,(P-np.einsum('nij,nj->ni',GR,s.H))[:,:,None]],2)
def skin(V,Wsp,M):
    A=(Wsp@M.reshape(len(M),12)).reshape(-1,3,4); return np.einsum('nij,nj->ni',A[:,:,:3],V)+A[:,:,3]
# ------------------------------------------------ mocap
class BVH:
    def __init__(s,f):
        tk=open(f).read().split('MOTION');s.names=[];s.par=[];s.off=[];s.ch=[];st=[];last=-1;end=False
        for l in tk[0].splitlines():
            p=l.split()
            if not p: continue
            if p[0] in('ROOT','JOINT'): s.names.append(p[1]);s.par.append(st[-1] if st else -1);s.off.append(None);s.ch.append([]);last=len(s.names)-1
            elif p[0]=='End': end=True
            elif p[0]=='{': st.append(-9 if end else last)
            elif p[0]=='}':
                if st.pop()==-9: end=False
            elif p[0]=='OFFSET' and not end: s.off[last]=[float(x) for x in p[1:]]
            elif p[0]=='CHANNELS': s.ch[last]=p[2:]
        s.off=np.array(s.off);L=tk[1].strip().splitlines();s.dt=float(L[1].split()[-1]);s.M=np.array([l.split() for l in L[2:]],float);s.I={n:i for i,n in enumerate(s.names)}
    def pose(s,f):
        """global rotations and positions at (float) frame"""
        f=max(0,min(len(s.M)-1.001,f));i0=int(f);m=s.M[i0];d_=(s.M[i0+1]-m+180)%360-180;m=m+np.where(np.abs(d_)<25,d_,0)*(f-i0);k=0;n=len(s.names);G=np.zeros((n,3,3));P=np.zeros((n,3))
        for i in range(n):
            R=np.eye(3);t=s.off[i].copy()
            for c in s.ch[i]:
                v=m[k];k+=1
                if c[1:]=='position': t['XYZ'.index(c[0])]=v if s.par[i]<0 else t['XYZ'.index(c[0])]
                else: R=R@ax([c[0]=='X',c[0]=='Y',c[0]=='Z'],v)
            p=s.par[i]
            if p<0: G[i]=R;P[i]=t
            else: G[i]=G[p]@R;P[i]=P[p]+G[p]@t
        return G,P
    def rest(s):
        P=np.zeros((len(s.names),3))
        for i in range(1,len(s.names)): P[i]=P[s.par[i]]+s.off[i]
        return P
# mocap bone -> (MakeHuman bones it drives, mocap child for the direction, MH end bone)
MAP=[('Hips',['root'],None,None),('Spine',['spine05','spine04'],None,None),('Spine1',['spine03','spine02','spine01'],None,None),('Neck1',['neck01','neck02','neck03'],None,None),('Head',['head'],None,None)]
for a,b in(('Left','.L'),('Right','.R')):
    MAP+=[(a+'Shoulder',['clavicle'+b],a+'Arm','upperarm01'+b),(a+'Arm',['upperarm01'+b,'upperarm02'+b],a+'ForeArm','lowerarm01'+b),(a+'ForeArm',['lowerarm01'+b,'lowerarm02'+b],a+'Hand','wrist'+b),(a+'Hand',['wrist'+b],None,None),
          (a+'UpLeg',['upperleg01'+b,'upperleg02'+b],a+'Leg','lowerleg01'+b),(a+'Leg',['lowerleg01'+b,'lowerleg02'+b],a+'Foot','foot'+b),(a+'Foot',['foot'+b],None,None)]
class Retarget:
    def __init__(s,body,bvh):
        s.b,s.m=body,bvh;r=bvh.rest();s.C={}
        s.scale=(body.H[BI['root']][1])/ -(r[bvh.I['LeftFoot']][1]-r[bvh.I['Hips']][1]) *.93
        al={}
        for src,tg,ch,te in MAP:
            al[src]=np.eye(3)
            if ch: al[src]=rotv(body.H[BI[te]]-body.H[BI[tg[0]]],r[bvh.I[ch]]-r[bvh.I[src]])   # rest limb onto the mocap rest limb
        for a in('Left','Right'): al[a+'Hand']=al[a+'ForeArm']
        s.al=al
    def __call__(s,f):
        G,P=s.m.pose(f); g={}
        for src,tg,ch,te in MAP:
            for t in tg: g[t]=G[s.m.I[src]]@s.al[src]
        q=P[0]*s.scale
        return s.heroic(g),q
    def heroic(s,g):
        """fighter's carriage: shoulders down and back, chest out, arms clear of the body, feet under the hips"""
        H=s.b.H;T=g['spine01'];K=g['root'];yv=lambda R:R@np.array([0,1.,0])
        for b in('spine03','spine02','spine01'): g[b]=T@ax([1,0,0],-5)@T.T@g[b]
        T=g['spine01'];up=T@np.array([0,1.,0]);lat=T@np.array([1.,0,0]);fw=T@np.array([0,0,1.])
        def sm_(a,b,x): t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
        for sd,sg in(('.L',1),('.R',-1)):
            # collar bone: the rest pose of this body, a third of the captured motion, lowered
            R0=T;R1=g['clavicle'+sd]@s.al['LeftShoulder' if sg>0 else 'RightShoulder'].T;d=R0.T@R1;an=math_.degrees(math_.acos(max(-1,min(1,(np.trace(d)-1)/2))));v=np.array([d[2,1]-d[1,2],d[0,2]-d[2,0],d[1,0]-d[0,1]])
            m=ax(v,min(an,40)*.30) if np.linalg.norm(v)>1e-4 else np.eye(3)
            au=H[BI['lowerarm01'+sd]]-H[BI['upperarm01'+sd]];lf=H[BI['wrist'+sd]]-H[BI['lowerarm01'+sd]];ua=g['upperarm01'+sd]@(au/np.linalg.norm(au));raised=sm_(-.35,.55,ua@up)
            g['clavicle'+sd]=T@ax([0,0,1],-sg*(13-15*raised))@ax([0,1,0],sg*5*(1-raised))@m
            # hanging arms: out from the ribs
            low=sm_(-.45,-.85,ua@up);Q=ax(fw,sg*9*low);[g.__setitem__(b+sd,Q@g[b+sd]) for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist')]
            fa=g['lowerarm01'+sd]@(lf/np.linalg.norm(lf));x=(fa@lat)*sg;hl=sm_(.35,-.25,fa@up)*sm_(.1,-.5,ua@up)
            if x<.04: tg=fa+lat*sg*((.04+x*.15)-x)*hl;Q=rotv(fa,tg);[g.__setitem__(b+sd,Q@g[b+sd]) for b in('lowerarm01','lowerarm02','wrist')]
            # legs: no catwalk
            fk=K@np.array([0,0,1.]);Q=ax(fk,sg*4.5);[g.__setitem__(b+sd,Q@g[b+sd]) for b in('upperleg01','upperleg02','lowerleg01','lowerleg02')]
        return g
def compose(body,g,q,over=None):
    """global target rotations g (some bones) -> all bones. over: {bone: local extra rotation}"""
    n=len(ORDER);GR=np.zeros((n,3,3));Pp=np.zeros((n,3))
    for i,b in enumerate(ORDER):
        p=PAR[i];R=g.get(b); 
        if R is None: R=GR[p] if p>=0 else np.eye(3)
        if over and b in over: R=R@over[b]
        GR[i]=R;Pp[i]=np.asarray(q,float) if p<0 else Pp[p]+GR[p]@(body.H[i]-body.H[p])
    return GR,Pp
FIST={}
def fingers(side,c,thumb=.6,spread=0):
    """local curls. c in 0 (flat) .. 1 (fist)"""
    o={};sg=1 if side=='.L' else -1
    for k in range(2,6):
        for j,a in enumerate((70,95,60)): o[f'finger{k}-{j+1}{side}']=('curl',a*c+(6 if j==0 else 8))
        o[f'finger{k}-1{side}']=('curl',70*c+5,(k-3.5)*spread*sg)
    o[f'finger1-2{side}']=('thumb',35*thumb);o[f'finger1-3{side}']=('thumb',50*thumb);return o
