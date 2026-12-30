"""Blok stud: semua geometri dibuat dari kode. 1 unit = 1 stud."""
import bpy, math, random, numpy as np
from mathutils import Vector, noise
FOG=dict(col=(.95,.62,.45),den=.0035)
MATS={}; DYN=[]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); DYN.clear()
def srgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def mat(h,emit=0,fog=True,haze=0,rough=.32,metal=0,hazecol=None):
    k=(h,emit,fog,haze,rough,metal)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new(str(k)); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    n.clear(); out=n.new('ShaderNodeOutputMaterial'); p=n.new('ShaderNodeBsdfPrincipled')
    c=srgb(h); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if emit: p.inputs['Emission Color'].default_value=(*c,1); p.inputs['Emission Strength'].default_value=emit
    last=p.outputs[0]
    if fog or haze:
        e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(*(hazecol or FOG['col']),1)
        mix=n.new('ShaderNodeMixShader'); lp=n.new('ShaderNodeLightPath'); mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'
        if haze: mu.inputs[0].default_value=haze
        else:
            cd=n.new('ShaderNodeCameraData'); a=n.new('ShaderNodeMath'); a.operation='MULTIPLY'; a.inputs[1].default_value=-FOG['den']
            ex=n.new('ShaderNodeMath'); ex.operation='EXPONENT'; s=n.new('ShaderNodeMath'); s.operation='SUBTRACT'; s.inputs[0].default_value=1
            l.new(cd.outputs['View Distance'],a.inputs[0]); l.new(a.outputs[0],ex.inputs[0]); l.new(ex.outputs[0],s.inputs[1]); l.new(s.outputs[0],mu.inputs[0])
        l.new(lp.outputs['Is Camera Ray'],mu.inputs[1]); l.new(mu.outputs[0],mix.inputs[0]); l.new(last,mix.inputs[1]); l.new(e.outputs[0],mix.inputs[2]); last=mix.outputs[0]
    l.new(last,out.inputs[0]); MATS[k]=m; return m
NS=10; RING=[(math.cos(2*math.pi*i/NS),math.sin(2*math.pi*i/NS)) for i in range(NS)]
class Buf:
    def __init__(s): s.v=[]; s.f=[]; s.m=[]; s.mats=[]
    def mi(s,m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def box(s,x,y,z,w,d,h,m,studs=False):
        """x,y pusat; z dasar"""
        i=len(s.v); a,b=w/2,d/2; k=s.mi(m)
        s.v+=[(x-a,y-b,z),(x+a,y-b,z),(x+a,y+b,z),(x-a,y+b,z),(x-a,y-b,z+h),(x+a,y-b,z+h),(x+a,y+b,z+h),(x-a,y+b,z+h)]
        s.f+=[(i,i+3,i+2,i+1),(i+4,i+5,i+6,i+7),(i,i+1,i+5,i+4),(i+1,i+2,i+6,i+5),(i+2,i+3,i+7,i+6),(i+3,i,i+4,i+7)]; s.m+=[k]*6
        if False:
            nx,ny=max(1,round(w)),max(1,round(d))
            for p in range(nx):
                for q in range(ny): s.cyl(x-a+(p+.5)*w/nx,y-b+(q+.5)*d/ny,z+h,.3,.2,m)
    def cyl(s,x,y,z,r,h,m,axis='z'):
        i=len(s.v); k=s.mi(m)
        f=(lambda a,b,c:(x+a,y+b,z+c)) if axis=='z' else ((lambda a,b,c:(x+c,y+a,z+b)) if axis=='x' else (lambda a,b,c:(x+b,y+c,z+a)))
        s.v+=[f(a*r,b*r,0) for a,b in RING]+[f(a*r,b*r,h) for a,b in RING]
        s.f+=[(i+j,i+(j+1)%NS,i+NS+(j+1)%NS,i+NS+j) for j in range(NS)]+[tuple(range(i+NS,i+2*NS)),tuple(range(i+NS-1,i-1,-1))]; s.m+=[k]*(NS+2)
    def obj(s,name='o',col=None,bevel=0,link=True):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m); me.update()
        o=bpy.data.objects.new(name,me)
        if link: (col or bpy.context.scene.collection).objects.link(o)
        if bevel:
            b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=1.0
        return o
def empty(name='e',col=None):
    o=bpy.data.objects.new(name,None); (col or bpy.context.scene.collection).objects.link(o); return o
def dyn(o): DYN.append(o); o.rotation_mode='XYZ'; return o

PAL_A=dict(g1='4FA83D',g2='5DB848',road='4A4E57',walk='B9BDC4',line='F2E7B8',b=['E4572E','F3A712','3C91E6','F7F3E3','A8C686','D77A61','7FB7BE','EFC7C2'],trunk='7A4B2A',leaf=['3E8E3A','58A83F','2F7A44'],trim='FFFFFF')
PAL_B=dict(g1='A46BD6',g2='B47CE4',road='F0DFC0',walk='6C5B8C',line='E0607E',b=['2EC4B6','FF9FB2','6A4C93','FFE066','F25F5C','70C1B3','C6D8FF','4D9DE0'],trunk='E8E1EF',leaf=['FF8C42','FFB347','F2643D'],trim='3B2C59')
def building(B,rng,P,x,y,w,d,n,face):
    c=rng.choice(P['b']); m1=mat(c,rough=.55); z=.2; tr=mat(P['trim'],rough=.5); H=z+n*5
    B.box(x,y,z,w,d,n*5,m1); B.box(x,y,z,w+.5,d+.5,.8,tr); B.box(x,y,H,w+.8,d+.8,.7,tr)
    glass=mat('9BD7F0',rough=.08); lit=mat('FFD98A',emit=1.4)
    for f in range(n):
        for sx in (-1,1):
            k=max(1,int(d//5))
            for j in range(k):
                yy=y-d/2+(j+.5)*d/k; zz=z+f*5+1.4
                if f==0 and sx==face and j==k//2: B.box(x+sx*w/2,yy,z,.6,3,4.2,tr); B.box(x+sx*w/2,yy,z,.8,2.4,3.8,mat('5B3A29')); continue
                B.box(x+sx*w/2,yy,zz,.3,3.2,2.7,lit if rng.random()<.3 else glass)
        k=max(1,int(w//5))
        for sy in (-1,1):
            for j in range(k): B.box(x-w/2+(j+.5)*w/k,y+sy*d/2,z+f*5+1.4,3.2,.3,2.7,lit if rng.random()<.3 else glass)
    if rng.random()<.6: B.box(x+face*(w/2+1.3),y,5,2.6,d-1,.35,mat(rng.choice(P['b']),rough=.5))
    return H+.7
ICO=None
def ico(sub):
    import bmesh
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); v=[tuple(q.co) for q in b.verts]; f=[tuple(q.index for q in p.verts) for p in b.faces]; b.free(); return v,f
def ball(B,x,y,z,r,m,sq=1):
    global ICO
    ICO=ICO or ico(2); i=len(B.v); B.v+=[(x+a*r,y+b*r,z+c*r*sq) for a,b,c in ICO[0]]; B.f+=[tuple(i+q for q in p) for p in ICO[1]]; B.m+=[B.mi(m)]*len(ICO[1])
def tree(B,rng,P,x,y,s=1):
    t=mat(P['trunk'],rough=.7); c=mat(rng.choice(P['leaf']),rough=.7); h=rng.choice([4,5,6])*s
    B.box(x,y,.2,1,1,h,t); ball(B,x,y,h+1.6,2.7,c,.9); ball(B,x+1.1,y+.7,h+3,1.7,c)
def lamp(B,x,y,sx):
    m=mat('2D3142'); B.box(x,y,.2,.5,.5,9,m); B.box(x+sx*1.2,y,9,3,.5,.4,m); B.box(x+sx*2.3,y,8.6,1.1,.8,.4,mat('FFE9B0',emit=4))
def chunk(P,c,studs=True):
    B=Buf(); B.box(0,0,-1,8,8,1.2,mat(c,rough=.75)); return B.obj('chunk',link=False).data
def town(P,seed,name):
    """satu petak kota 160x160; jalan utama sejajar Y di x=0, jalan silang di y=0"""
    col=bpy.data.collections.new(name); rng=random.Random(seed)
    g=[chunk(P,P['g1'])]*2; rd=chunk(P,P['road'],False); wk=chunk(P,P['walk'])
    for i in range(20):
        for j in range(20):
            x,y=-76+8*i,-76+8*j
            r=abs(x)<8 or abs(y)<8; s=(abs(x)<16 or abs(y)<16) and not r
            o=bpy.data.objects.new('g',rd if r else wk if s else g[(i+j)%2]); o.location=(x,y,0); col.objects.link(o)
    B=Buf(); L=mat(P['line'])
    for k in range(-78,80,6):
        if abs(k)>9: B.box(0,k,.2,.5,3,.05,L); B.box(k,0,.2,3,.5,.05,L)
    for sx in (-1,1):
        for sy in (-1,1):
            for q in range(-7,8,2): B.box(q,sy*11,.2,1.1,3.4,.05,mat(P['trim'])) if sx==1 else B.box(sy*11,q,.2,3.4,1.1,.05,mat(P['trim']))
    roofs=[]
    for sx in (-1,1):
        for ys in (-1,1):
            y=17
            while y<74:
                d=rng.choice([12,14,16]); 
                if y+d>79: break
                w=rng.choice([12,14,16]); n=rng.choice([2,3,3,4]); 
                if sx==1 and y==17: w=16;d=16;n=3
                x=sx*(17+w/2); Y=ys*(y+d/2)
                roofs.append((x,Y,w,d,building(B,rng,P,x,Y,w,d,n,-sx)))
                y+=d+rng.choice([1,2,4])
            y=18
            while y<72:
                w=rng.choice([14,16,18]); n=rng.choice([3,4,5,7]); x=sx*(42+rng.choice([8,10,24,26])); Y=ys*(y+8)
                building(B,rng,P,x,Y,w,14,n,-sx); y+=18
            for k in range(4):
                lamp(B,sx*9,ys*(20+k*16),-sx); tree(B,rng,P,sx*13.6,ys*(28+k*16),.8)
            for k in range(6): tree(B,rng,P,sx*rng.uniform(36,41),ys*rng.uniform(20,76))
    B.obj('town',col); col['roofs']=str(roofs); return col
def openground(*cols):
    for c in cols:
        for o in c.objects:
            if o.name.startswith('g'): o.visible_shadow=False; o.visible_diffuse=False
def upsun(e,col='FFB9D8'):
    return sun((180-50,0,-50),e,col)
def place(col,loc=(0,0,0),flip=False):
    e=empty('inst'); e.instance_type='COLLECTION'; e.instance_collection=col; e.location=loc; e.rotation_mode='XYZ'
    if flip: e.rotation_euler=(math.pi,0,0)
    return e
def planet(R,cols,seed,haze=0,hazecol=None,fog=False,parts=1,sub=6):
    """bola low poly, daratan nongol; parts>1 = pecahan buat ledakan"""
    V,Fc=ico(sub); ms=[mat(c,fog=fog,haze=haze,hazecol=hazecol,rough=(.22 if i==0 else .75)) for i,c in enumerate(cols)]
    rock=mat('4A2A26',fog=False,rough=.9); lava=mat('FF4A08',emit=1.5,fog=False)
    r=random.Random(seed); sd=[Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized() for _ in range(parts)]
    info=[]; edge={}
    for i,f in enumerate(Fc):
        u=(Vector(V[f[0]])+Vector(V[f[1]])+Vector(V[f[2]])).normalized(); n=noise.fractal(u*1.6+Vector((seed,seed*2,7)),1,2,5)
        mi=0 if n<.02 else 3 if n<.06 else 1 if n<.36 else 2
        if abs(u.z)>.93: mi=4
        g=max(range(parts),key=lambda q:sd[q].dot(u)+.10*noise.noise(u*5+sd[q]*9)) if parts>1 else 0
        info.append((mi,R*(1 if mi==0 else 1.012 if mi==3 else 1.028 if mi in(1,4) else 1.05),g))
        for a in range(3): edge.setdefault(frozenset((f[a],f[(a+1)%3])),[]).append(i)
    Bs=[Buf() for _ in range(parts)]; inn=R*.5
    for i,f in enumerate(Fc):
        mi,h,g=info[i]; B=Bs[g]; s=len(B.v); B.v+=[tuple(c*h for c in V[q]) for q in f]; B.f.append((s,s+1,s+2)); B.m.append(B.mi(ms[mi]))
        if parts>1: s=len(B.v); B.v+=[tuple(c*inn for c in V[q]) for q in f]; B.f.append((s+2,s+1,s)); B.m.append(B.mi(lava))
        for a in range(3):
            p,q=f[a],f[(a+1)%3]; o=[j for j in edge[frozenset((p,q))] if j!=i][0]
            if info[o][2]!=g:
                for lo,hi,mm in((R*.86,h,rock),(inn,R*.86,lava)):
                    s=len(B.v); B.v+=[tuple(c*lo for c in V[p]),tuple(c*lo for c in V[q]),tuple(c*hi for c in V[q]),tuple(c*hi for c in V[p])]; B.f.append((s,s+1,s+2,s+3)); B.m.append(B.mi(mm))
            elif info[o][1]<h:
                lo=info[o][1]; s=len(B.v); B.v+=[tuple(c*lo for c in V[p]),tuple(c*lo for c in V[q]),tuple(c*h for c in V[q]),tuple(c*h for c in V[p])]; B.f.append((s,s+1,s+2,s+3)); B.m.append(B.mi(ms[mi]))
    if parts==1: return Bs[0].obj('planet')
    return [(B.obj('pecahan'),d) for B,d in zip(Bs,sd) if B.v]
EARTH=['2F7FD6','4FA83D','2F8A4A','F0D58A','FFFFFF']; OTHER=['7B4FC9','FF9A4D','F2647E','FFE7A8','D8FFF6']
def halo(R,col,strength):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=R); o=bpy.context.object
    for p in o.data.polygons: p.use_smooth=True
    m=bpy.data.materials.new('halo'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    out=n.new('ShaderNodeOutputMaterial'); mix=n.new('ShaderNodeMixShader'); tr=n.new('ShaderNodeBsdfTransparent'); e=n.new('ShaderNodeEmission'); lw=n.new('ShaderNodeLayerWeight'); r=n.new('ShaderNodeValToRGB')
    e.inputs[0].default_value=(*srgb(col),1); e.inputs[1].default_value=strength; lw.inputs[0].default_value=.5
    r.color_ramp.elements[0].position=.25; r.color_ramp.elements[0].color=(0,0,0,1); r.color_ramp.elements[1].position=1; r.color_ramp.elements[1].color=(0,0,0,1); q=r.color_ramp.elements.new(.62); q.color=(.55,.55,.55,1)
    l.new(lw.outputs['Facing'],r.inputs[0]); l.new(r.outputs[0],mix.inputs[0]); l.new(tr.outputs[0],mix.inputs[1]); l.new(e.outputs[0],mix.inputs[2]); l.new(mix.outputs[0],out.inputs[0])
    o.data.materials.append(m); o.visible_shadow=False; return o

class Guy:
    """avatar balok: badan 2x1x2, tangan kaki 1x1x2, kepala balok bulat. depan = +Y"""
    def __init__(s,skin,shirt,pants,hair='cap',hc='2B2B2B',mouth='o',stripe='FFFFFF',flip=False,fog=True):
        sk,sh,pa,hm,bk=[mat(c,fog=fog,rough=.4) for c in (skin,shirt,pants,hc,'16161A')]; st=mat(stripe,fog=fog); wh=mat('FFFFFF',fog=fog)
        s.root=dyn(empty('guy')); s.body=dyn(empty('body')); s.body.parent=s.root
        def part(f,loc,bev=.09):
            B=Buf(); f(B); o=B.obj('p',bevel=bev); o.parent=s.body; o.location=loc; return dyn(o)
        def tor(B): B.box(0,0,0,1.98,.98,1.98,sh); B.box(0,.5,.9,1.98,.04,.4,st); B.box(0,-.5,.9,1.98,.04,.4,st); B.box(0,.5,.2,1.1,.06,.45,sh)
        s.torso=part(tor,(0,0,2))
        def leg(B): B.box(0,0,-1.55,.96,.96,1.55,pa); B.box(0,.05,-2,.98,1.1,.45,wh)
        def arm(B): B.box(0,0,-1.2,.96,.96,1.7,sh); B.box(0,0,-1.5,.9,.9,.45,sk)
        s.lL=part(leg,(-.5,0,2)); s.lR=part(leg,(.5,0,2)); s.aL=part(arm,(-1.5,0,3.5)); s.aR=part(arm,(1.5,0,3.5))
        B=Buf(); B.box(0,0,0,1.3,1.2,1.25,sk); s.head=B.obj('head',bevel=.28); s.head.parent=s.body; s.head.location=(0,0,4); dyn(s.head)
        F=Buf()
        for x in (-.27,.27): ball(F,x,.6,.72,.105,bk,1.55); ball(F,x+.035,.69,.80,.035,wh)
        s.F=F.obj('eyes'); s.F.parent=s.head; s.F.data.shade_smooth()
        s.mo={}
        def arc(M,r,a0,a1,cz,th=.035):
            for q in range(9):
                a=math.radians(a0+(a1-a0)*q/8); ball(M,r*math.cos(a),.605,cz+r*math.sin(a),th,bk)
        for key in ('o','s','f','x'):
            M=Buf()
            if key=='o': ball(M,0,.57,.33,.13,bk,1.2); ball(M,0,.63,.27,.075,mat('E8505B',fog=fog),.7)
            elif key=='s': arc(M,.21,200,340,.42)
            elif key=='x': arc(M,.17,25,155,.22)
            else: M.box(0,.6,.3,.3,.04,.05,bk)
            o=M.obj('m'); o.parent=s.head; o.data.shade_smooth(); s.mo[key]=o
        s.mouth(mouth)
        for x in (-.27,.27):
            W=Buf(); W.box(0,0,0,.24,.04,.055,bk); w=W.obj('brow',bevel=.02); w.parent=s.head; w.location=(x,.62,1.0); w.rotation_euler=(0,-.35 if x<0 else .35,0)
        T=Buf(); tb=mat('7FD4FF',fog=fog,rough=.05,emit=.35)
        for x in (-.27,.27): T.box(x,.61,.18,.09,.03,.36,tb); ball(T,x,.63,.16,.075,tb,1.2)
        s.tears=T.obj('air mata',bevel=.012); s.tears.parent=s.head; s.tears.hide_render=True
        T=Buf()
        if hair=='beanie': T.box(0,-.02,.92,1.46,1.38,.72,hm); H2=Buf(); H2.box(0,-.02,.9,1.54,1.46,.24,st); q=H2.obj('lipat',bevel=.09); q.parent=s.head; s.lip=q; ball(T,0,-.02,1.76,.22,st)
        elif hair=='cap': T.box(0,-.02,.98,1.44,1.36,.46,hm); T.box(0,.85,.98,1.1,.6,.1,hm)
        elif hair=='long': T.box(0,-.04,1.0,1.48,1.38,.45,hm); T.box(0,-.62,-.5,1.42,.34,1.8,hm); T.box(-.74,-.2,0,.22,.9,1.3,hm); T.box(.74,-.2,0,.22,.9,1.3,hm)
        elif hair=='spike':
            ball(T,0,-.05,1.05,.76,hm,.62)
            for a in range(5): ball(T,-.44+a*.22,.38,1.24+.08*(a%2),.2,hm)
        elif hair=='bun': T.box(0,-.04,1.0,1.46,1.36,.46,hm); ball(T,0,-.35,1.62,.36,hm)
        s.hat=T.obj('hair',bevel=.17 if hair=='beanie' else .1); s.hat.parent=s.head; s.tag=None; s.says=[]
        s.root.rotation_euler=(math.pi if flip else 0,0,0); s.flip=flip
        s.ph=random.random()*6.28
    def mouth(s,k):
        for q,o in s.mo.items(): o.hide_render=o.hide_viewport=(q!=k)
    def cry(s,on=True): s.tears.hide_render=not on
    def set(s,pos,head=0,run=0,t=0,sp=11,arms=None,pitch=0,yaw=0,lean=0,bob=1,legs=None):
        p=s.ph+t*sp; s.root.location=pos; s.root.rotation_euler=(math.pi if s.flip else 0,0,-head if s.flip else head)
        a=math.sin(p)*run; s.lL.rotation_euler=(a,0,0); s.lR.rotation_euler=(-a,0,0)
        if legs is not None: s.lL.rotation_euler=(legs,0,0); s.lR.rotation_euler=(legs,0,0)
        if arms is None: s.aL.rotation_euler=(-a,0,0); s.aR.rotation_euler=(a,0,0)
        else: s.aL.rotation_euler=(arms[0],-(arms[2] if len(arms)>2 else 0),0); s.aR.rotation_euler=(arms[1],(arms[2] if len(arms)>2 else 0),0)
        s.body.location=(0,0,abs(math.cos(p))*.28*run*bob); s.body.rotation_euler=(-lean,0,0); s.head.rotation_euler=(pitch,0,yaw)
SK=['F2C9A0','C98B5A','8D5A3A','FFDCB8','6B4226','E8B07A']; SH=['E4572E','3C91E6','F3A712','7FB069','EE6C9D','6A4C93','F7F3E3','2EC4B6']; PN=['2D3142','4A5A8A','6B4F3A','3D405B','22577A']
def crowd(n,seed,mouth='o'):
    r=random.Random(seed); random.seed(seed)
    return [Guy(r.choice(SK),r.choice(SH),r.choice(PN),r.choice(['cap','long','spike','bun','beanie']),r.choice(['2B1D14','5A3A22','D9A441','B23A48','2D3142','F2F2F2']),mouth,r.choice(['FFFFFF','2D3142','FFE066'])) for _ in range(n)]
def hero(**k): return Guy('E8B07A','FF7A1A','2D3E73','beanie','13A89E','o','FFF3D6',**k)
def twin(**k): return Guy('B9A7E8','19C3B2','5A2A6B','beanie','FF5C8A','s','FFE066',**k)
def car(c,taxi=False,fog=True):
    B=Buf(); m=mat(c,fog=fog,rough=.2); g=mat('1C2833',rough=.08,fog=fog); k=mat('17181C',fog=fog)
    B.box(0,0,.9,5,11,1.7,m); B.box(0,4,2.6,4.8,2.8,.1,m,True); B.box(0,-.8,2.6,4.6,5.4,1.7,g); B.box(0,-.8,4.3,4.8,5.6,.4,m,True)
    for x in (-2.35,2.35):
        for y in (-3.6,1.9): B.box(x,y,2.6,.3,.4,1.7,m)
        for y in (-3.4,3.4): B.cyl(x-.35,y,1.05,1.05,.7,k,'x'); B.cyl(x-.4,y,1.05,.5,.8,mat('C9CDD2',fog=fog),'x')
    for x in (-1.7,1.7): B.box(x,5.5,1.5,1,.15,.6,mat('FFF1C1',emit=6,fog=fog)); B.box(x,-5.5,1.5,1,.15,.6,mat('FF2E2E',emit=4,fog=fog))
    return dyn(B.obj('car',bevel=.08))
def cloud(rng,scale=1):
    B=Buf(); m=mat('FFF4EA',emit=.15)
    for i in range(5): B.box(rng.uniform(-8,8),rng.uniform(-4,4),rng.uniform(0,2),rng.choice([6,8,10]),rng.choice([5,6,8]),2.4,m,True)
    o=B.obj('cloud'); o.scale=(scale,)*3; return o
class Debris:
    def __init__(s,n,seed,area,z,cols=None,size=1,up=6,spin=1.5):
        r=random.Random(seed); s.q=[]; s.up=up; s.z=z
        ms=[]
        for c in (cols or PAL_A['b']+['4FA83D','B9BDC4']):
            for w,d,h in ((2,4,1.2),(2,2,1.2),(1,2,1.2),(4,4,.6)):
                B=Buf(); B.box(0,0,-h/2,w,d,h,mat(c),True); ms.append(B.obj('b',link=False).data)
        for i in range(n):
            o=bpy.data.objects.new('deb',r.choice(ms)); bpy.context.scene.collection.objects.link(o); dyn(o); k=size*r.uniform(.5,1.6); o.scale=(k,)*3
            s.q.append((o,r.uniform(area[0],area[1]),r.uniform(area[2],area[3]),r.random(),r.uniform(.5,1.5),[r.uniform(-spin,spin) for _ in range(3)],[r.uniform(0,6) for _ in range(3)]))
    def set(s,t):
        z0,z1=s.z
        for o,x,y,u,v,w,a in s.q:
            o.location=(x+math.sin(t*.7+a[0]),y+math.cos(t*.6+a[1]),z0+((u*(z1-z0)+s.up*v*t)%(z1-z0))); o.rotation_euler=[a[i]+w[i]*t for i in range(3)]
def sky(top,mid,bot,strength=1):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; n.clear()
    out=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); mr=n.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value=-1; l.new(tc.outputs['Generated'],sx.inputs[0]); l.new(sx.outputs[2],mr.inputs[0]); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); l.new(b.outputs[0],out.inputs[0])
    e=r.color_ramp.elements; e[0].position=.42; e[0].color=(*srgb(bot),1); e[1].position=.8; e[1].color=(*srgb(top),1); q=e.new(.53); q.color=(*srgb(mid),1); b.inputs[1].default_value=strength
def sun(rot,energy,col='FFD2A0',angle=2):
    d=bpy.data.lights.new('sun','SUN'); d.energy=energy; d.color=srgb(col); d.angle=math.radians(angle); o=bpy.data.objects.new('sun',d); o.rotation_euler=[math.radians(a) for a in rot]; bpy.context.scene.collection.objects.link(o); return o
def point(loc,e,col,r=2):
    d=bpy.data.lights.new('p','POINT'); d.energy=e; d.color=srgb(col); d.shadow_soft_size=r; o=bpy.data.objects.new('p',d); o.location=loc; bpy.context.scene.collection.objects.link(o); return o
class Cam:
    def __init__(s,fov=72):
        d=bpy.data.cameras.new('c'); d.sensor_fit='VERTICAL'; d.lens_unit='FOV'; d.angle=math.radians(fov); d.clip_end=5000; d.clip_start=.05
        s.o=bpy.data.objects.new('c',d); s.d=d; bpy.context.scene.collection.objects.link(s.o); bpy.context.scene.camera=s.o; s.o.rotation_mode='QUATERNION'; DYN.append(s.o); s.last=None
    def look(s,p,to,roll=0,up=(0,0,1)):
        p,to=Vector(p),Vector(to); f=(to-p).normalized(); r=f.cross(Vector(up)).normalized(); u=r.cross(f)
        from mathutils import Matrix
        M=Matrix((r,u,-f)).transposed(); q=M.to_quaternion() @ Matrix.Rotation(roll,3,'Z').to_quaternion()
        if s.last and s.last.dot(q)<0: q.negate()
        s.last=q.copy(); s.o.location=p; s.o.rotation_quaternion=q
    def ang(s,p,yaw,pitch,roll=0):
        """yaw 0 = lihat +Y, pitch + = ke atas"""
        d=(-math.sin(yaw)*math.cos(pitch),math.cos(yaw)*math.cos(pitch),math.sin(pitch)); u=(math.sin(yaw)*math.sin(pitch),-math.cos(yaw)*math.sin(pitch),math.cos(pitch))
        s.look(p,Vector(p)+Vector(d),roll,u)
def fparm(cam,skin,shirt,side,fog=False):
    """tangan orang pertama, nempel di kamera; origin di siku"""
    B=Buf(); sh,sk=mat(shirt,fog=fog,rough=.4),mat(skin,fog=fog,rough=.4)
    B.box(0,0,-1.6,.9,.9,2.6,sh); B.box(0,0,-2.15,.84,.84,.6,sk); o=B.obj('arm',bevel=.07); o.parent=cam.o; dyn(o); o.scale=(.62,.62,.8); return o
def aim(o,elbow,hand,roll=0):
    """arah tangan di ruang kamera (x kanan, y atas, z minus = depan)"""
    d=(Vector(hand)-Vector(elbow)).normalized(); q=d.to_track_quat('-Z','Y'); from mathutils import Quaternion
    o.rotation_euler=(q@Quaternion((0,0,1),roll)).to_euler(); o.location=Vector(hand)-d*2.15*o.scale[2]
def ss(a,b,t):
    x=max(0,min(1,(t-a)/(b-a))); return x*x*(3-2*x)
def shake(t,a,s=0):
    n=lambda k:noise.noise(Vector((t*9+k*13.7+s,k*3.1,0))); return a*n(1),a*n(2),a*n(3)
