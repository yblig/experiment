"""core.py - ink + cel drawing toolkit (skia). Units are free; every helper takes a skia canvas."""
import skia, math, random, numpy as np, cv2
W,H,FPS=1920,1080,24
INK=(16,18,38)
LS=[1.]  # line scale: set below 1 in extreme close-ups so ink stays thin
def col(c,a=1.0):
    if len(c)==4: a=c[3]*a
    return skia.Color(int(max(0,min(255,c[0]))),int(max(0,min(255,c[1]))),int(max(0,min(255,c[2]))),int(255*max(0,min(1,a))))
def mix(a,b,t): return tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def lerp(a,b,t): return a+(b-a)*t
def cl(x,a=0.,b=1.): return max(a,min(b,x))
def seg(t,a,b): return cl((t-a)/(b-a)) if b!=a else float(t>=a)
def eo(t,p=3): return 1-(1-cl(t))**p
def ei(t,p=3): return cl(t)**p
def eio(t): t=cl(t); return t*t*(3-2*t)
def back(t,s=1.7): t=cl(t)-1; return t*t*((s+1)*t+s)+1
def rot(x,y,a): s,c=math.sin(a),math.cos(a); return x*c-y*s,x*s+y*c
def paint(c,a=1.0,blur=0,mode=None,stroke=0,cap=True):
    p=skia.Paint(AntiAlias=True,Color=col(c,a))
    if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,blur))
    if mode: p.setBlendMode(mode)
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(stroke*LS[0]); p.setStrokeJoin(skia.Paint.kRound_Join)
        if cap: p.setStrokeCap(skia.Paint.kRound_Cap)
    return p
PLUS=skia.BlendMode.kPlus; SCREEN=skia.BlendMode.kScreen; MUL=skia.BlendMode.kMultiply; ATOP=skia.BlendMode.kSrcATop
def path(pts,closed=True,k=1/6.):
    """smooth path through points; a point with a third item is a hard corner"""
    n=len(pts); p=skia.Path(); g=lambda i: pts[i%n] if closed else pts[max(0,min(n-1,i))]
    p.moveTo(*g(0)[:2])
    for i in range(n if closed else n-1):
        p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2)
        c1=(p1[0]+(p2[0]-p1[0])/3,p1[1]+(p2[1]-p1[1])/3) if len(p1)>2 else (p1[0]+(p2[0]-p0[0])*k,p1[1]+(p2[1]-p0[1])*k)
        c2=(p2[0]-(p2[0]-p1[0])/3,p2[1]-(p2[1]-p1[1])/3) if len(p2)>2 else (p2[0]-(p3[0]-p1[0])*k,p2[1]-(p3[1]-p1[1])*k)
        p.cubicTo(*c1,*c2,p2[0],p2[1])
    if closed: p.close()
    return p
def poly(pts):
    p=skia.Path(); p.moveTo(*pts[0][:2])
    for q in pts[1:]: p.lineTo(*q[:2])
    p.close(); return p
def crv(pts,n=10):
    """sample a smooth open curve"""
    out=[];m=len(pts)
    for i in range(m-1):
        p0,p1,p2,p3=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(m-1,i+2)]
        for j in range(n):
            t=j/n; a=[]
            for d in (0,1):
                a.append(.5*(2*p1[d]+(p2[d]-p0[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t*t+(3*p1[d]-p0[d]-3*p2[d]+p3[d])*t**3))
            out.append(tuple(a))
    out.append(pts[-1][:2]); return out
def ink(c,pts,w=5,color=INK,a=1.,t0=0.,t1=0.,smooth=True,mode=None,blur=0):
    """tapered brush line. t0,t1: width share kept at the start/end"""
    q=crv(pts) if smooth and len(pts)>2 else (crv(pts,6) if len(pts)==2 else pts)
    n=len(q);L=[];R=[]
    for i,(x,y) in enumerate(q):
        x0,y0=q[max(0,i-1)];x1,y1=q[min(n-1,i+1)];d=math.hypot(x1-x0,y1-y0) or 1
        nx,ny=-(y1-y0)/d,(x1-x0)/d; u=i/(n-1)
        s=math.sin(math.pi*u)**.6; ww=w*LS[0]*.5*max(s,(t0*(1-u) if u<.5 else 0),(t1*u if u>=.5 else 0))
        L.append((x+nx*ww,y+ny*ww));R.append((x-nx*ww,y-ny*ww))
    c.drawPath(poly(L+R[::-1]),paint(color,a,blur,mode))
def cel(c,p,base,shade=None,shp=None,lw=5,line=INK,off=None,hi=None,hip=None):
    """flat fill + hard shadow (path, or the shape's own path pushed by off) + outline"""
    c.drawPath(p,paint(base))
    if shade is not None and (shp is not None or off is not None):
        c.save(); c.clipPath(p,skia.ClipOp.kIntersect,True)
        if off is not None:
            c.saveLayer(None,None); c.drawPath(p,paint(shade)); q=skia.Path(p); q.offset(*off)
            c.drawPath(q,skia.Paint(AntiAlias=True,BlendMode=skia.BlendMode.kDstOut)); c.restore()
        if shp is not None:
            for s in (shp if isinstance(shp,list) else [shp]): c.drawPath(s,paint(shade))
        c.restore()
    if hip is not None:
        c.save(); c.clipPath(p,skia.ClipOp.kIntersect,True); c.drawPath(hip,paint(hi)); c.restore()
    if lw: c.drawPath(p,paint(line,stroke=lw))
def lock(c,x,y,w,tx,ty,bend=0,base=(230,232,240),shade=(150,160,190),lw=4,line=INK,side=1,fill=True):
    """one hair spike: root centre x,y width w -> tip"""
    dx,dy=tx-x,ty-y;L=math.hypot(dx,dy) or 1;nx,ny=-dy/L,dx/L
    a=(x+nx*w/2,y+ny*w/2);b=(x-nx*w/2,y-ny*w/2);bx,by=nx*bend,ny*bend
    ca=(x+dx*.5+nx*w*.42+bx,y+dy*.5+ny*w*.42+by);cb=(x+dx*.5-nx*w*.36+bx,y+dy*.5-ny*w*.36+by)
    p=skia.Path();p.moveTo(*a);p.quadTo(*ca,tx,ty);p.quadTo(*cb,*b);p.close()
    c.drawPath(p,paint(base))
    m=(x+dx*.45+bx+nx*w*.02*side,y+dy*.45+by+ny*w*.02*side)
    s=skia.Path(); e,ce=(a,ca) if side>0 else (b,cb)
    s.moveTo(x+nx*w*.12*side,y+ny*w*.12*side);s.quadTo(*m,tx,ty);s.quadTo(*ce,*e);s.close();c.drawPath(s,paint(shade))
    o=skia.Path();o.moveTo(*a);o.quadTo(*ca,tx,ty);o.quadTo(*cb,*b);c.drawPath(o,paint(line,stroke=lw))
def limb(a,b,d,r):
    """outline of a two-bone limb; r = 5 half widths (root, mid1, joint, mid2, end)"""
    def nn(p,q): L=math.hypot(q[0]-p[0],q[1]-p[1]) or 1; return -(q[1]-p[1])/L,(q[0]-p[0])/L
    n1=nn(a,b);n2=nn(b,d);nb=(n1[0]+n2[0],n1[1]+n2[1]);L=math.hypot(*nb) or 1;nb=(nb[0]/L,nb[1]/L)
    m=lambda p,q,t:(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
    P=[(a,n1,r[0]),(m(a,b,.42),n1,r[1]),(b,nb,r[2]),(m(b,d,.38),n2,r[3]),(d,n2,r[4])]
    l=[(p[0]+n[0]*w,p[1]+n[1]*w) for p,n,w in P];q=[(p[0]-n[0]*w,p[1]-n[1]*w) for p,n,w in P]
    l[-1]+=(1,);q[-1]+=(1,)
    return path(l+q[::-1])
def ribbon(o,ang,L,w,ph,n=7,amp=.35,curl=0,taper=.45):
    """flowing cloth strip -> (left pts, right pts, centre). ang rad, deterministic wave"""
    x,y=o;C=[o];a=ang
    for i in range(n):
        a=ang+curl*(i/n)+amp*math.sin(ph-i*.95)*(.25+i/n); x+=math.cos(a)*L/n;y+=math.sin(a)*L/n;C.append((x,y))
    A=[];B=[]
    for i,(x,y) in enumerate(C):
        x0,y0=C[max(0,i-1)];x1,y1=C[min(n,i+1)];d=math.hypot(x1-x0,y1-y0) or 1
        ww=w*.5*lerp(1,taper,i/n)*(1+.22*math.sin(ph*1.3+i*1.4))
        A.append((x-(y1-y0)/d*ww,y+(x1-x0)/d*ww));B.append((x+(y1-y0)/d*ww,y-(x1-x0)/d*ww))
    return A,B,C
def cloth(c,o,ang,L,w,ph,base,shade,lw=4,**k):
    A,B,C=ribbon(o,ang,L,w,ph,**k)
    A[-1]+=(1,);B[-1]+=(1,)
    p=path(A+B[::-1]); s=path(C[:-1]+[C[-1]+(1,)]+B[::-1])
    cel(c,p,base,shade,s,lw)
    ink(c,[C[1],C[len(C)//2],C[-2]],lw*.8)
# ---------- images / layers
def surf(w=W,h=H): return skia.Surface(w,h)
def np2img(a):
    a=np.ascontiguousarray(a); 
    if a.shape[2]==3: a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    return skia.Image.fromarray(a,colorType=skia.kRGBA_8888_ColorType)
def img2np(im): return im.toarray(colorType=skia.kRGBA_8888_ColorType)
SO=skia.SamplingOptions(skia.FilterMode.kLinear)
def tintf(m,add=(0,0,0)):
    """multiply colour m (0-1.x) + add (0-1)"""
    return skia.ColorFilters.Matrix([m[0],0,0,0,add[0], 0,m[1],0,0,add[1], 0,0,m[2],0,add[2], 0,0,0,1,0])
class Look:
    """lighting of a character layer"""
    def __init__(s,mul=(1,1,1),add=(0,0,0),rim=None,rd=(10,-6),ra=.9,grad=None,ga=.5,g0=0,g1=H):
        s.mul,s.add,s.rim,s.rd,s.ra,s.grad,s.ga,s.g0,s.g1=mul,add,rim,rd,ra,grad,ga,g0,g1
_pool=[]
def layer(c,fn,look,blur=0,alpha=1.,ghost=None):
    """draw fn(canvas) into its own layer with the same matrix, then light it"""
    s=_pool.pop() if _pool else surf(); k=s.getCanvas(); k.save(); k.clear(0); k.setMatrix(c.getTotalMatrix()); fn(k); k.restore()
    im=s.makeImageSnapshot()
    c.save(); c.resetMatrix()
    if ghost:
        for dx,dy,a,cc in ghost:
            p=skia.Paint(Alphaf=a,ColorFilter=skia.ColorFilters.Blend(col(cc),skia.BlendMode.kSrcIn)); c.drawImage(im,dx,dy,SO,p)
    p0=skia.Paint(Alphaf=alpha)
    if blur: p0.setImageFilter(skia.ImageFilters.Blur(blur,blur))
    c.saveLayer(None,p0)
    c.drawImage(im,0,0,SO,skia.Paint(ColorFilter=tintf(look.mul,look.add)))
    if look.grad:
        g=skia.GradientShader.MakeLinear([(0,look.g0),(0,look.g1)],[col(look.grad,0),col(look.grad,look.ga)]); c.drawPaint(skia.Paint(Shader=g,BlendMode=ATOP))
    if look.rim:
        c.saveLayer(None,skia.Paint(BlendMode=ATOP))
        c.drawImage(im,0,0,SO,skia.Paint(ColorFilter=skia.ColorFilters.Blend(col(look.rim,look.ra),skia.BlendMode.kSrcIn)))
        c.drawPaint(skia.Paint(Shader=im.makeShader(skia.TileMode.kClamp,skia.TileMode.kClamp,SO,skia.Matrix.Translate(-look.rd[0],-look.rd[1])),BlendMode=skia.BlendMode.kDstOut)); c.restore()   # clamp: no rim along the frame edge
    c.restore(); c.restore(); del im; _pool.append(s)
class cam:
    """with cam(c,x,y,zoom,rot): world point x,y sits at the screen centre"""
    def __init__(s,c,x=W/2,y=H/2,z=1,r=0,sh=(0,0)): s.c,s.a=c,(x,y,z,r,sh)
    def __enter__(s):
        x,y,z,r,sh=s.a;c=s.c;c.save();c.translate(W/2+sh[0],H/2+sh[1]);c.rotate(r);c.scale(z,z);c.translate(-x,-y)
    def __exit__(s,*a): s.c.restore()
class at:
    def __init__(s,c,x,y,sx=1,sy=None,r=0): s.c,s.a=c,(x,y,sx,sx if sy is None else sy,r)
    def __enter__(s): x,y,sx,sy,r=s.a;s.c.save();s.c.translate(x,y);s.c.rotate(r);s.c.scale(sx,sy)
    def __exit__(s,*a): s.c.restore()
def shake(f,amp,seed=0):
    r=random.Random(f*7919+seed); return (r.uniform(-1,1)*amp,r.uniform(-1,1)*amp)
