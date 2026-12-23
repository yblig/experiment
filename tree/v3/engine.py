"""engine.py - scene container around rast.c. world: metres, y up"""
import ctypes, numpy as np, os
L=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rast.so'))
def p(a): return None if a is None else a.ctypes.data_as(ctypes.c_void_p)
f32=lambda a:np.ascontiguousarray(a,np.float32)
W,H=1920,1080
class Mats:
    def __init__(s): s.r=[];s.n={}
    def add(s,name,typ,lit,shade=None,deep=None,alt=-1,noise=0,ns=1,spec=0,line=1.,refl=0):
        lit=np.array(lit)/255.;shade=lit*.62 if shade is None else np.array(shade)/255.;deep=shade*.72 if deep is None else np.array(deep)/255.
        row=[typ,*lit,*shade,*deep,alt if not isinstance(alt,str) else s.n[alt],noise,ns,spec,line,refl]
        if name in s.n: s.r[s.n[name]]=row
        else: s.n[name]=len(s.r);s.r.append(row)
        return s.n[name]
    def arr(s): return f32(s.r)
M=Mats()
class Mesh:
    def __init__(s,V,T,N,mat,grp,A=None,cut=0,cull=0,cast=1):
        s.V=f32(V);s.T=np.ascontiguousarray(T,np.int32);s.N=f32(N);s.A=f32(A) if A is not None else np.zeros((len(V),3),np.float32)-1
        s.M=np.ascontiguousarray(np.broadcast_to(np.asarray(mat,np.uint16),(len(T),)));s.G=np.ascontiguousarray(np.broadcast_to(np.asarray(grp,np.uint16),(len(T),)));s.cut,s.cull,s.cast=cut,cull,cast
class Cam:
    K=1.   # below 1 widens every lens (room for a letterbox)
    def __init__(s,pos,look,fov=40,roll=0,near=.03,w=W,h=H):
        s.pos=np.array(pos,float);f=np.array(look,float)-s.pos;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r)+1e-9;u=np.cross(r,f);a=np.radians(roll);r,u=r*np.cos(a)+u*np.sin(a),u*np.cos(a)-r*np.sin(a)
        s.R=np.array([r,u,f]);s.fl=h/2/np.tan(np.radians(fov)/2)*Cam.K;s.w,s.h,s.near=w,h,near;s.fov=fov
    def arr(s,k=1.): return f32([*s.R.ravel(),*s.pos,s.fl*k,s.fl*k,s.w*k/2,s.h*k/2,s.near])
    def proj(s,P):
        d=s.R@(np.asarray(P,float)-s.pos);z=max(d[2],1e-3);return s.w/2+s.fl*d[0]/z,s.h/2-s.fl*d[1]/z,d[2]
    def mirror(s,y):
        c=Cam.__new__(Cam);c.__dict__.update(s.__dict__);c.pos=s.pos*[1,-1,1]+[0,2*y,0];c.R=s.R*[1,-1,1];return c
class Light:
    def __init__(s,dir=(.4,.8,.5),key=(1,1,1),shade=(1,1,1),amb=(.3,.35,.5),fog=.02,fogc=(.03,.06,.13),rim=.7,rimc=(.6,.8,1.),thr=.12,sh=.6,pts=()):
        d=np.array(dir,float);s.d=d/np.linalg.norm(d);s.key,s.shade,s.amb,s.fog,s.fogc,s.rim,s.rimc,s.thr,s.sh,s.pts=key,shade,amb,fog,fogc,rim,rimc,thr,sh,list(pts)
    def arr(s): 
        a=[*s.d,*s.key,*s.shade,*s.amb,s.fog,*s.fogc,s.rim,*s.rimc,s.thr,s.sh,len(s.pts)]
        for q in s.pts: a+=[*q[0],*q[1],q[2],q[3]]
        return f32(a+[0]*8)
_b={}
def buf(k,shape,dt): 
    q=(k,shape,dt)
    if q not in _b: _b[q]=np.empty(shape,dt)
    return _b[q]
def gb(tag,meshes,cam,k):
    w,h=int(cam.w*k),int(cam.h*k);z=buf(tag+'z',(h,w),np.float32);z.fill(0);n=buf(tag+'n',(h,w),np.uint32);m=buf(tag+'m',(h,w),np.uint16);g=buf(tag+'g',(h,w),np.uint16);a=buf(tag+'a',(h,w,3),np.float32);C=cam.arr(k)
    for q in meshes:
        L.setcut(q.cut);L.draw(w,h,p(z),p(n),p(m),p(g),p(a),p(C),len(q.V),p(q.V),p(q.N),p(q.A),len(q.T),p(q.T),p(q.M),p(q.G),q.cull)
    return w,h,z,n,m,g,a,C
SN=2048
def render(meshes,cam,light,sky,tex=None,shadow_c=None,shadow_r=2.5,line=1.0,linec=(.05,.055,.11),mirror=None):
    """-> rgb uint8, depth, character mask. mirror: y of a reflecting floor"""
    S=None;sz=None
    if shadow_c is not None:
        d=-light.d;r=np.cross(d,[0,1,.01]);r/=np.linalg.norm(r);u=np.cross(r,d);S=f32([*r,*u,*d,*shadow_c,SN/(2*shadow_r),shadow_r*.0035]);sz=buf('sz',(SN,SN),np.float32);sz.fill(1e9)
        for q in meshes:
            if q.cast: L.shadow(SN,p(sz),p(S),len(q.V),p(q.V),len(q.T),p(q.T))
    LA=light.arr();MA=M.arr();lo=f32(linec);out=None
    def sh(tag,ms,cm,refl):
        w,h,z,n,m,g,a,C=gb(tag,ms,cm,2.);o=np.empty((h//2,w//2,3),np.uint8);zo=np.empty((h//2,w//2),np.float32);cmk=np.empty((h//2,w//2),np.uint8)
        sk=sky if sky.shape[0]==h//2 else __import__('cv2').resize(sky,(w//2,h//2))
        lw=line*(cm.h/1080.)*2
        L.shade(w,h,p(z),p(n),p(m),p(g),p(a),p(C),p(MA),p(LA),SN,p(sz),p(S),p(tex),tex.shape[1] if tex is not None else 0,tex.shape[0] if tex is not None else 0,p(refl),refl.shape[1] if refl is not None else 0,refl.shape[0] if refl is not None else 0,p(np.ascontiguousarray(sk)),ctypes.c_float(lw),p(lo),p(o),p(zo),p(cmk));return o,zo,cmk
    refl=None
    if mirror is not None:
        import cv2; mc=cam.mirror(mirror);mc.w,mc.h=cam.w//3,cam.h//3;mc.fl=cam.fl/3
        r,_,_=sh('r',[q for q in meshes if not getattr(q,'floor',0)],mc,None);refl=np.ascontiguousarray(cv2.GaussianBlur(r,(0,0),1.6,sigmaY=5))
    return sh('m',meshes,cam,refl)
