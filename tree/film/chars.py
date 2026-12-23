"""chars.py - the two original fighters: heads (front / q / side), body rig, clothes"""
from core import *
SK=(246,222,205);SKs=(196,156,160)
REN=dict(n='ren',skin=SK,skins=SKs,hair=(236,238,246),hairs=(158,168,204),eye=(255,150,40),eye2=(255,214,120),brow=(120,128,160),
  coat=(52,60,98),coats=(30,34,64),inn=(34,36,52),inns=(20,20,34),pant=(64,66,86),pants=(36,38,58),boot=(40,38,48),acc=(222,44,52),accs=(140,20,44),trim=(206,160,84))
KUR=dict(n='kur',skin=(240,226,226),skins=(176,160,190),hair=(38,42,66),hairs=(20,22,42),eye=(60,220,240),eye2=(190,255,255),brow=(26,28,48),
  coat=(236,240,250),coats=(150,166,206),inn=(40,42,62),inns=(22,24,42),pant=(58,60,84),pants=(32,34,56),boot=(34,34,48),acc=(40,190,210),accs=(20,110,150),trim=(40,190,210))
def eye(c,ch,x,y,w,s=1,op=1.,gaze=(0,0),angry=.5,glow=0,wide=0,h=1.):
    """s=1: outer corner on the left"""
    with at(c,x,y,w*s,w):
        o=op*(1+.35*wide); L=.022
        ty=lambda u:(-.27*o*h*(1-abs(u+.12)**1.8*3.2)+(.09*angry*(u+.5)))+.14*(1-op)
        up=[(-.52,.02),(-.36,ty(-.36)),(-.1,ty(-.1)),(.2,ty(.2)),(.5,.15)]
        lo=[(.5,.15),(.24,.2*h+.02),(-.12,.21*h),(-.4,.13),(-.52,.02)]
        if op>.12:
            p=path([up[0]+(1,)]+up[1:4]+[up[4]+(1,)]+lo[1:4])
            c.drawPath(p,paint((238,242,250))); c.save(); c.clipPath(p,skia.ClipOp.kIntersect,True)
            gx,gy=-.02+gaze[0],.0+gaze[1]; r=.215*(1-.22*wide)
            c.drawOval(skia.Rect(gx-r*.88,gy-r*1.12,gx+r*.88,gy+r*1.12),paint(mix(ch['eye'],INK,.72)))
            r2=r*.86;g=skia.GradientShader.MakeLinear([(0,gy-r),(0,gy+r)],[col(mix(ch['eye'],INK,.45)),col(ch['eye']),col(ch['eye2'])],[0,.5,1])
            c.drawOval(skia.Rect(gx-r2*.88,gy-r2*1.12,gx+r2*.88,gy+r2*1.12),skia.Paint(AntiAlias=True,Shader=g))
            c.drawOval(skia.Rect(gx-r*.3,gy-r*.45,gx+r*.3,gy+r*.45),paint((14,12,26)))
            c.drawPath(path([(q[0],q[1]+.075) for q in up]+[(.6,-.6),(-.6,-.6)]),paint((60,70,120),.42))
            c.drawCircle(gx-.07,gy-.1,.05,paint((255,255,255))); c.drawCircle(gx+.07,gy+.1,.026,paint((255,255,255),.8))
            if glow: c.drawCircle(gx,gy,r*1.1,paint(ch['eye'],.6*glow,.12,PLUS))
            c.restore()
        else:
            up=[(-.52,.06),(-.3,.16),(0,.2),(.28,.19),(.5,.14)]
        # lash: thick, flicked at the outer end
        A=crv([(-.6,-.03)]+up[1:],8);n=len(A)
        B=[(q[0],q[1]-(.085*(1-(i/n))**.6+.018)*(1 if op>.12 else .6)) for i,q in enumerate(A)]
        c.drawPath(poly([(-.66,-.07)]+A+B[::-1]),paint((18,16,34)))
        if op>.12:
            ink(c,lo[1:4]+[(-.5,.05)],.028,(90,60,80))
            ink(c,[(q[0]+.02,q[1]-.13) for q in up[1:4]]+[(.42,.02)],.022,(120,70,90))
def brow(c,ch,x,y,w,s=1,ang=.5,raise_=0):
    with at(c,x,y,w*s,w):
        a=-.42-.1*raise_
        pts=[(-.6,a+.02-.02*ang),(-.25,a-.09),(.2,a-.0+.1*ang),(.55,a+.06+.2*ang)]
        A=crv(pts,6);n=len(A);B=[(q[0],q[1]+.012+.085*(i/n)**.8) for i,q in enumerate(A)]
        c.drawPath(poly(A+B[::-1]),paint(ch['brow']))
def mouth(c,x,y,w,kind='flat',op=.5,sk=0):
    """sk: slant of the far side"""
    with at(c,x,y,w):
        if kind=='flat': ink(c,[(-.5,.02),(-.1,-.03),(.45,.03)],.07,(70,30,50)); ink(c,[(-.14,.24),(.2,.24)],.04,(150,100,110))
        elif kind=='sad': ink(c,[(-.5,.1),(0,-.03),(.45,.08)],.07,(70,30,50)); ink(c,[(-.14,.26),(.2,.26)],.04,(150,100,110))
        elif kind=='smirk':
            ink(c,[(-.62,-.16),(-.35,.04),(.1,.07),(.48,-.02)],.08,(60,24,44)); ink(c,[(-.7,-.24),(-.62,-.1)],.05,(60,24,44)); ink(c,[(-.14,.26),(.2,.26)],.04,(150,100,110))
        elif kind=='smile': ink(c,[(-.55,-.1),(-.2,.06),(.2,.06),(.5,-.06)],.07,(70,30,50))
        else:
            hh=dict(talk=.34,grin=.42,shout=.95,grit=.4)[kind]*(op if kind in('talk',) else lerp(.55,1,op)); up=-.14 if kind in('grin','grit') else (-.05 if kind=='shout' else 0)
            ww=.5 if kind!='talk' else .36+.08*op
            if kind=='grin': P=[(-ww-.12,-.24,1),(-.2,-.05),(.2,-.05),(ww,-.16,1),(.26,hh*.7),(-.22,hh*.75)]
            elif kind=='shout': P=[(-ww,-.02,1),(-.2,-.2),(.22,-.2),(ww,.0,1),(ww*.86,hh*.62),(.18,hh),(-.24,hh),(-ww*.9,hh*.6)]
            elif kind=='grit': P=[(-ww,-.08,1),(0,-.14),(ww,-.06,1),(ww*.92,hh*.6,1),(0,hh*.72),(-ww*.92,hh*.6,1)]
            else: P=[(-ww,0,1),(0,-.06),(ww,.01,1),(.2,hh*.8),(-.16,hh*.85)]
            p=path(P); c.drawPath(p,paint((96,24,44))); c.save(); c.clipPath(p,skia.ClipOp.kIntersect,True)
            if kind=='grit':
                c.drawPaint(paint((240,242,250)));ink(c,[(-.6,.1),(0,.13),(.6,.1)],.05,(90,70,100),1,1,1)
                for i in range(-4,5): c.drawLine(i*.11,-.3,i*.105,.5,paint((150,140,170),.7,stroke=.018))
            else:
                c.drawOval(skia.Rect(-.3,hh*.5,.3,hh*1.5),paint((200,80,90)))
                c.drawRect(skia.Rect(-1,-.4,1,(.09 if kind!='shout' else .0)),paint((246,246,252)))
                if kind=='shout': c.drawRect(skia.Rect(-1,hh*.86,1,hh*2),paint((236,236,246)))
            c.restore(); c.drawPath(p,paint((50,18,38),stroke=.05))
def features(c,ch,v,e):
    g=e.get('gaze',(0,0));op=e.get('open',1.);an=e.get('angry',.6);m=e.get('mouth','flat');mo=e.get('mo',.5);gl=e.get('glow',0);wd=e.get('wide',0);h=.74 if ch['n']=='kur' else .86
    if v=='q':
        eye(c,ch,81,20,47,-1,op,(-g[0]*.8,g[1]),an,gl,wd,h*1.15);eye(c,ch,14,22,76,1,op,g,an,gl,wd,h)
        ink(c,[(84,40),(91,62),(82,70),(72,69)],5,(110,60,70)); mouth(c,60,104,48,m,mo)
    elif v=='f':
        for s in(-1,1): eye(c,ch,-50*s,20,74,s,op,(g[0]*s,g[1]),an,gl,wd,h)
        ink(c,[(4,44),(9,64),(-2,70)],5,(110,60,70)); mouth(c,0,105,54,m,mo)
    else:
        with at(c,79,22,.74,1): eye(c,ch,0,0,52,1,op,(.17+g[0],g[1]),an,gl,wd,h*1.15)
        mouth(c,94,104,38,m,mo)
def brows(c,ch,v,e):
    an=e.get('angry',.6);ra=e.get('raise',0)
    if v=='q': brow(c,ch,80,20,44,-1,an,ra);brow(c,ch,14,22,70,1,an,ra)
    elif v=='f':
        for s in(-1,1): brow(c,ch,-50*s,20,68,s,an,ra)
    else: brow(c,ch,80,20,46,1,an,ra)
FACE=dict(
 q=[(-105,-60),(-60,-135),(20,-150),(85,-115),(109,-55),(108,-8),(99,16),(107,46),(100,84),(80,130),(56,160),(30,160),(-22,134),(-66,86),(-84,20)],
 f=[(0,-150),(80,-125),(112,-50),(109,20),(99,76),(66,130),(24,161),(-24,161),(-66,130),(-99,76),(-109,20),(-112,-50),(-80,-125)],
 s=[(-120,-40),(-70,-135),(10,-150),(80,-120),(104,-60),(104,-14),(95,10),(112,40),(133,66,1),(113,77),(112,87),(119,97),(107,104),(112,114),(103,130),(106,149),(84,164),(40,156),(-18,128),(-44,76),(-50,30)])
SHADE=dict( # face shadow: forehead under the bangs + cheek plane + neck side
 q=[[(-120,-170),(120,-170),(120,-34),(96,-14),(70,-34),(44,-8),(18,-32),(-14,-6),(-44,-30),(-58,40),(-30,90),(10,130),(40,170),(-120,170)]],
 f=[[(-130,-170),(130,-170),(130,-24),(96,-10),(66,-34),(34,-10),(4,-36),(-30,-8),(-62,-34),(-88,0),(-84,60),(-52,116),(-20,170),(-130,170)]],
 s=[[(-130,-170),(120,-170),(116,-34),(92,-16),(70,-36),(46,-10),(20,-30),(0,20),(6,80),(40,128),(60,170),(-130,170)]])
def neck(c,ch,v,x=0,L=95):
    a={'q':[(-46,80),(-50,150),(-62,150+L),(48,150+L),(26,150),(34,120)],'f':[(-48,90),(-50,150),(-60,150+L),(60,150+L),(50,150),(48,90)],'s':[(-46,60),(-56,150),(-70,150+L),(34,150+L),(24,150),(40,120)]}[v]
    p=path(a); cel(c,p,ch['skin'],ch['skins'],path([(-90,60),(90,60),(70,150),(20,178),(-10,200+L),(-90,200+L)]),5)
def ear(c,ch,x,y,s=1):
    with at(c,x,y,s,1):
        cel(c,path([(14,-34),(-8,-36),(-20,-14),(-14,14),(-4,34),(8,34),(14,18)]),ch['skin'],ch['skins'],path([(10,-24),(-6,-22),(-10,0),(0,20),(12,14)]),4)
        if ch['n']=='kur': c.drawPath(poly([(-2,38),(5,58),(-2,80),(-9,58)]),paint(ch['acc']));c.drawPath(poly([(-2,38),(5,58),(-2,80),(-9,58)]),paint(INK,stroke=2.5))
def hair_back(c,ch,v,w,t):
    b,s=ch['hair'],ch['hairs']; W_=lambda k,p=0: w*k+4*math.sin(t*7+p)
    if ch['n']=='ren':
        L={'q':[(-60,60,70,-128,128,8),(-92,10,80,-196,66,-10),(-100,-50,86,-222,-26,-14),(-76,-108,86,-186,-128,-10),(-24,-138,84,-98,-216,-8),(38,-140,76,18,-226,8),(84,-112,62,112,-186,12)],
           'f':[(-84,40,70,-150,112,8),(84,40,70,150,112,-8),(-104,-20,84,-206,18,-8),(104,-20,84,206,18,8),(-94,-84,84,-190,-112,-8),(94,-84,84,190,-112,8),(-48,-132,80,-104,-214,-6),(48,-132,80,104,-214,6),(0,-142,74,8,-232,0)],
           's':[(-66,60,70,-120,124,8),(-104,6,84,-208,58,-8),(-112,-56,86,-228,-44,-12),(-82,-112,86,-186,-150,-10),(-22,-140,84,-86,-226,-8),(38,-142,72,24,-226,6)]}[v]
        L=[(x*.97,y*.97,ww*.86,lerp(x,tx,.70)-(8 if v!='f' else 0),lerp(y,ty,.66)+6,bd) for x,y,ww,tx,ty,bd in L]
        c.drawPath(path([(-96,40),(-118,-40),(-84,-124),(0,-162),(84,-126),(112,-50),(90,20)]),paint(s))
        for i,(x,y,ww,tx,ty,bd) in enumerate(L): lock(c,x,y,ww,tx+W_(-14,i),ty+3*math.sin(t*6+i),bd,mix(b,s,.6),mix(s,INK,.12),3.4)
        for i in range(len(L)-1):
            a,d=L[i],L[i+1]
            if v=='f' : a=(a[0]*.96,a[1]-26,46,a[3]*.86,a[4]-54,-a[5]);d=a
            m=[(a[k]+d[k])/2 for k in range(6)]; lock(c,m[0]*.9,m[1]*.9,56,m[3]*.93+W_(-16,i+9),m[4]*.93+3*math.sin(t*7+i),-m[5],b,s,3.4)
    else:
        # long tied hair streaming behind
        ox={'q':-92,'f':-30,'s':-108}[v]
        for i,(dy,L,wd) in enumerate([(-66,430,74),(-54,500,56),(-74,370,44)]):
            cloth(c,(ox,dy),math.radians(158-26*(1-w)+i*7),L*(.7+.3*w),wd,t*5+i*1.1,b,s,3.4,amp=.32,taper=.1,curl=-.5*(1-w))
        p={'q':[(-60,74),(-104,30),(-122,-40),(-92,-128),(-10,-172),(76,-148),(116,-70),(100,-20)],'f':[(-104,60),(-124,-30),(-100,-126),(0,-174),(100,-126),(124,-30),(104,60)],'s':[(-52,60),(-112,20),(-134,-44),(-96,-138),(0,-172),(84,-140),(110,-70),(60,-20)]}[v]
        cel(c,path(p),b,s,path([(q[0]*.98-16,q[1]+44) for q in p]),6)
        c.drawPath(path([(ox-16,-84),(ox+14,-88),(ox+16,-46),(ox-12,-42)]),paint(ch['acc']))
def hair_front(c,ch,v,w,t):
    b,s=ch['hair'],ch['hairs']; q=lambda i: (w*-9+4*math.sin(t*7+i),2*math.sin(t*6+i*2))
    if ch['n']=='ren':
        cap={'q':[(-108,20),(-116,-60),(-70,-138),(20,-164),(94,-126),(118,-50),(96,-62),(40,-84),(-30,-60),(-70,-20)],
             'f':[(-116,10),(-116,-66),(-66,-140),(0,-164),(66,-140),(116,-66),(116,10),(84,-50),(20,-84),(-20,-84),(-84,-50)],
             's':[(-112,40),(-124,-50),(-76,-138),(10,-164),(84,-130),(112,-60),(80,-70),(20,-70),(-30,-10),(-60,40)]}[v]
        c.drawPath(path(cap),paint(b))
        L={'q':[(-78,-30,52,-88,72,8,-1),(-48,-70,56,-52,34,10,-1),(-14,-88,56,-22,8,8,1),(94,-76,40,122,26,-12,1),(70,-92,48,96,14,-8,1),(28,-98,58,36,20,6,-1),(50,-104,40,62,-8,4,1),(-30,-120,60,-110,-60,-14,1),(40,-134,60,110,-96,14,-1)],
           'f':[(-100,-40,48,-116,70,8,-1),(100,-40,48,116,70,-8,1),(-74,-78,54,-86,24,8,-1),(74,-78,54,86,24,-8,1),(-40,-96,56,-44,14,8,1),(40,-96,56,38,12,-8,-1),(0,-102,60,6,34,6,1),(-20,-126,50,-76,-60,-10,-1),(24,-126,50,80,-62,10,1)],
           's':[(-54,-30,56,-64,84,10,-1),(-22,-66,56,-26,40,8,-1),(16,-84,56,14,16,8,1),(88,-86,40,120,8,-10,1),(56,-92,52,78,8,-6,-1),(-10,-120,60,-86,-70,-12,1),(40,-130,54,104,-100,12,-1)]}[v]
    else:
        cap={'q':[(-104,10),(-122,-50),(-88,-134),(0,-170),(80,-142),(116,-64),(100,-52),(62,-100),(10,-96),(-50,-50),(-80,0)],
             'f':[(-112,20),(-122,-50),(-90,-134),(0,-172),(90,-134),(122,-50),(112,20),(92,-50),(30,-108),(-10,-100),(-70,-60),(-94,-10)],
             's':[(-60,36),(-128,-20),(-104,-124),(-10,-170),(78,-140),(108,-66),(86,-64),(30,-86),(-20,-40),(-46,20)]}[v]
        c.drawPath(path(cap),paint(b))
        L={'q':[(-74,-44,44,-70,150,16,-1),(-46,-78,44,-40,60,14,-1),(96,-80,34,116,96,-10,1),(66,-108,44,104,20,-16,1),(24,-112,50,-6,6,14,-1),(48,-116,40,70,-20,-8,1)],
           'f':[(-102,-40,42,-108,150,10,-1),(102,-40,42,108,150,-10,1),(-70,-86,46,-84,40,12,-1),(76,-84,46,82,56,-12,1),(-26,-112,50,-52,10,12,1),(20,-116,50,52,2,-14,1),(2,-116,34,-8,-16,4,-1)],
           's':[(-44,-20,48,-46,160,12,-1),(-8,-60,46,-10,66,12,-1),(86,-92,36,112,30,-12,1),(48,-104,48,66,2,-8,-1),(16,-100,44,22,-10,6,1)]}[v]
    for i,(x,y,ww,tx,ty,bd,sd) in enumerate(L): lock(c,x,y,ww,tx+q(i)[0],ty+q(i)[1],bd,b,s,3.2,side=sd)
    # shine band
    c.save(); hi=mix(b,(255,255,255),.9) if ch['n']=='ren' else (92,110,160)
    up_=[];dn=[]
    for i in range(15):
        u=i/14; x=-82+u*166; y=-104-34*math.sin(u*math.pi); up_.append((x,y-(10 if i%2 else 0)));dn.append((x+2,y+(20 if i%2 else 7)))
    if ch['n']=='kur': c.drawPath(poly(up_+dn[::-1]),paint(hi,.55))
    rr=random.Random(5)
    for i in range(16): # loose strand lines from the crown
        a=rr.uniform(-1.25,1.25); x0,y0=math.sin(a)*46-8,-150+14*abs(a); L=rr.uniform(34,78); ink(c,[(x0,y0),(x0+math.sin(a)*L*.7+3,y0+L*.5),(x0+math.sin(a*1.1)*L,y0+L)],3.2,mix(s,INK,.35),.85)
    c.restore()
def head(c,ch,v='q',e={},w=.6,t=0,neck_=True):
    """v: q three-quarter, f front, s side - all face right. w wind 0..1"""
    hair_back(c,ch,v,w,t)
    if neck_: neck(c,ch,v)
    jd=(20*e.get('mo',.5) if e.get('mouth')=='shout' else (7*e.get('mo',.5) if e.get('mouth')=='talk' else 0))
    f=path([(x,y+jd*cl((y-70)/70)) for x,y,*_ in FACE[v]]); cel(c,f,ch['skin'],ch['skins'],[path(s) for s in SHADE[v]],3.8)
    if v!='f': ear(c,ch,{'q':-74,'s':-34}[v],34)
    else: ear(c,ch,-112,34);ear(c,ch,112,34,-1)
    if ch['n']=='ren':   # small scar over the cheek
        x={'q':30,'f':-56,'s':60}[v]; ink(c,[(x-14,64),(x+16,74)],5,(176,96,104)); ink(c,[(x-4,60),(x+4,80)],3.5,(176,96,104))
    if e.get('dark'):
        c.save();c.clipPath(f,skia.ClipOp.kIntersect,True);g=skia.GradientShader.MakeLinear([(0,-60),(0,90)],[col((20,20,48),.95*e['dark']),col((20,20,48),0)]);c.drawPaint(skia.Paint(Shader=g));c.restore()
    ns=mix(ch['skin'],ch['skins'],.75)
    c.save();c.clipPath(f,skia.ClipOp.kIntersect,True)
    if v=='q': c.drawPath(path([(62,14),(72,20),(76,46),(73,68),(56,72),(62,54)]),paint(ns)); c.drawPath(path([(40,124),(58,121),(74,124),(60,133)]),paint(ns)); ink(c,[(98,56),(92,86),(80,106)],4,mix(ch['skins'],INK,.3),.6)
    elif v=='f': c.drawPath(path([(-12,12),(-3,18),(-4,46),(5,70),(-14,72),(-11,50)]),paint(ns)); c.drawPath(path([(-16,126),(0,123),(16,126),(0,134)]),paint(ns)); ink(c,[(92,50),(84,84),(66,112)],4,mix(ch['skins'],INK,.3),.6);ink(c,[(-92,50),(-84,84),(-66,112)],4,mix(ch['skins'],INK,.3),.6)
    c.restore()
    features(c,ch,v,e); hair_front(c,ch,v,w,t); brows(c,ch,v,e)
    if e.get('sweat'):
        c.drawPath(path([(96,70),(103,86),(96,94),(89,86)]),paint((220,240,255),.9))
# ------------------------------------------------------------------ body rig (height about 1000, origin = pelvis)
BONE=dict(torso=285,ua=150,fa=140,th=225,sh=225)
def d2(a,L): a=math.radians(a); return math.sin(a)*L,math.cos(a)*L   # 0 = down, + = towards facing
POSE0=dict(torso=0,head=0,na=(10,20),fa=(-10,10),nl=(8,-4),fl=(-8,-12),view='q',hs=1.)
def P(**k): d=dict(POSE0);d.update(k);return d
def pmix(a,b,t):
    r={}
    for k in a:
        x,y=a[k],b.get(k,a[k])
        r[k]=tuple(lerp(i,j,t) for i,j in zip(x,y)) if isinstance(x,tuple) else (lerp(x,y,t) if isinstance(x,(int,float)) else (x if t<.5 else y))
    return r
def fist_old(c,ch,x,y,ang,s=1,open_=0):
    with at(c,x,y,s,s,ang):
        sk,ss=ch['skin'],ch['skins']
        if open_:
            for i,(a,L) in enumerate([(-34,44),(-14,56),(4,58),(22,50)]):
                r=math.radians(a);tx,ty=math.sin(r)*L,18+math.cos(r)*L; cel(c,path([(math.sin(r)*12-7,16),(tx-6,ty-4),(tx,ty+5),(tx+7,ty-4),(math.sin(r)*12+8,18)]),sk,ss,None,3)
            cel(c,path([(16,2),(38,18),(42,34),(32,36),(16,24)]),sk,ss,None,3)
            cel(c,path([(-19,-8),(18,-8),(22,16),(12,32),(-14,32),(-23,14)]),sk,ss,off=(7,-6),lw=3.5)
        else:
            cel(c,path([(-20,-8),(18,-10),(28,10),(24,34),(4,44),(-18,38),(-26,16)]),sk,ss,off=(8,-7),lw=4)
            for i in range(3): ink(c,[(-13+i*12,40),(-11+i*12,24)],3.5)
            ink(c,[(24,8),(8,14),(4,26)],4)
def blade(c,x,y,ang,L=430,fire=0,t=0,s=1,line=5):
    """katana from the hand, ang as limb angle"""
    with at(c,x,y,s,s,-ang):
        cel(c,path([(-9,-62,1),(9,-62,1),(10,34,1),(-10,34,1)]),(60,40,56),(34,22,40),off=(5,0),lw=4)
        for i in range(5): ink(c,[(-9,-54+i*18),(9,-44+i*18)],5,(206,160,84),1,1,1)
        cel(c,path([(-24,30),(24,30),(26,42),(-26,42)]),(206,160,84),(130,90,60),off=(6,0),lw=4)
        b=path([(-10,42,1),(-9,L*.5),(4,L*.9),(16,L,1),(20,L*.86),(13,L*.45),(11,42,1)])
        if fire: c.drawPath(b,paint((255,110,30),.9*fire,26,PLUS))
        cel(c,b,mix((226,234,248),(255,236,170),fire),mix((120,140,184),(255,130,40),fire),path([(-14,30),(-12,L*.5),(3,L*.92),(6,L*.9),(1,L*.5),(1,30)]),line*.8)
        ink(c,[(8,60),(11,L*.5),(17,L*.9)],4,(255,255,255),.95)
def figure_old(c,ch,po,t=0,wind=.6,e={},weapon=None,scale=1.,fire=0,shock=0):
    """full body, faces right, origin at the pelvis"""
    c.save();c.scale(scale,scale)
    ta=po['torso']; nk=d2(180+ta,BONE['torso']) ; nk=(-nk[0]*-1,nk[1]); nk=(math.sin(math.radians(ta))*BONE['torso'],-math.cos(math.radians(ta))*BONE['torso'])
    up=lambda u,side=0:(nk[0]*u+math.cos(math.radians(ta))*side,nk[1]*u+math.sin(math.radians(ta))*side)
    shN=up(.86,-34);shF=up(.88,40)
    def arm(s,a,l=1):
        d=d2(a[0],BONE['ua']*l);e_=(s[0]+d[0],s[1]+d[1]);d=d2(a[1],BONE['fa']*l);return s,e_,(e_[0]+d[0],e_[1]+d[1])
    def leg(s,a):
        d=d2(a[0],BONE['th']);k=(s[0]+d[0],s[1]+d[1]);d=d2(a[1],BONE['sh']);return s,k,(k[0]+d[0],k[1]+d[1])
    lw=4
    wa=math.radians(180-18*wind) # wind direction: behind
    A=lambda deg: math.radians(deg)
    def draw_leg(L,near,fa):
        a,k,f=L; sh=ch['pants'] ; b=ch['pant'] if near else mix(ch['pant'],ch['pants'],.7)
        an=math.atan2(f[0]-k[0],f[1]-k[1]); fx=fa if fa is not None else math.degrees(an)*.55
        with at(c,f[0],f[1],1,1,-fx):
            cel(c,path([(-27,-52,1),(27,-52,1),(30,2),(60,20),(84,36),(82,48,1),(-34,48,1),(-34,10)]),ch['boot'],mix(ch['boot'],INK,.6),path([(-40,-60),(-4,-60),(0,10),(40,34),(90,42),(90,60),(-40,60)]),lw)
            ink(c,[(-26,-26),(28,-22)],5)
        cel(c,limb(a,k,f,(56,62,46,48,36)),b,sh,off=(20,-10) if near else (12,-6),lw=lw)
        nx=math.sin(an);ink(c,[(k[0]-30,k[1]-20),(k[0]-4,k[1]+4),(k[0]+26,k[1]+2)],7);ink(c,[(k[0]-24,k[1]+22),(k[0]+6,k[1]+22)],5)
        ink(c,[(a[0]+18,a[1]+50),(k[0]+14,k[1]-70)],5,INK,.7)
    def draw_arm(S,near,op,wp=False):
        a,e_,h=S; b=ch['coat'] if near else mix(ch['coat'],ch['coats'],.6)
        ang=math.degrees(math.atan2(h[0]-e_[0],h[1]-e_[1]))
        hx,hy=h[0]+math.sin(A(ang))*18,h[1]+math.cos(A(ang))*18
        if wp: blade(c,hx,hy,weapon[1],fire=fire,t=t)
        fist(c,ch,h[0],h[1],-ang,1.12,op)
        cel(c,limb(a,e_,h,(48,46,40,44,40)),b,ch['coats'],off=(16,-9) if near else (9,-5),lw=lw)
        n=(math.cos(A(ang)),-math.sin(A(ang)))
        ink(c,[(h[0]-n[0]*39-math.sin(A(ang))*16,h[1]-n[1]*39-math.cos(A(ang))*16),(h[0]+n[0]*39-math.sin(A(ang))*16,h[1]+n[1]*39-math.cos(A(ang))*16)],9,ch['trim'],1,1,1)
        ink(c,[(e_[0]-22,e_[1]-20),(e_[0]+2,e_[1]),(e_[0]+22,e_[1]-4)],6)
    nl=leg((-16,8),po['nl']);fl=leg((20,4),po['fl']);na=arm(shN,po['na']);fa=arm(shF,po['fa'])
    if weapon and weapon[0]=='back': pass
    # behind: coat tails, scarf, hair
    tl=430 if ch['n']=='kur' else 330
    for i,(x,an) in enumerate([(-44,100+64*wind),(10,92+46*wind)]):
        cloth(c,(x,-18),A(an+ta*.3),tl,150,t*6+i*1.3,mix(ch['coat'],ch['coats'],.75),mix(ch['coats'],INK,.35),lw,amp=.3,taper=.75)
    if ch['n']=='ren':
        for i in range(2): cloth(c,up(.97,-30),A(172-14*wind+i*16+22*(1-wind)*-1),430-70*i,62,t*7+i*1.7,ch['acc'],ch['accs'],lw,amp=.42,taper=.7)
    draw_arm(fa,False,po.get('fo',0),bool(weapon and weapon[0]=='far'))
    draw_leg(fl,False,po.get('ff')); draw_leg(nl,True,po.get('nf'))
    # torso
    B=lambda u,s:up(u,s)
    inn=path([B(1.0,-30),B(1.0,34),B(.72,66),B(.4,54),B(0,56),B(-.06,-50),B(.4,-52),B(.75,-62)]); cel(c,inn,ch['inn'],ch['inns'],off=(24,-6),lw=lw)
    cel(c,path([B(.13,-56,)+(1,),B(.13,60)+(1,),B(.0,62)+(1,),B(.0,-58)+(1,)]),ch['acc'] if ch['n']=='kur' else ch['trim'],mix(ch['accs'] if ch['n']=='kur' else ch['trim'],INK,.35),off=(26,0),lw=5)
    # open coat, near + far panel
    far=path([B(.99,30)+(1,),B(.9,66),B(.6,76),B(.2,66),B(-.3,84+30*wind*-1),B(-.32,40)+(1,),B(.2,42),B(.6,38)]); cel(c,far,mix(ch['coat'],ch['coats'],.45),ch['coats'],off=(10,0),lw=lw)
    near=path([B(1.02,-26)+(1,),B(.98,-52),B(.86,-84),B(.5,-74),B(.15,-66),B(-.42,-96-40*wind)+(1,),B(-.4,0-20*wind)+(1,),B(.1,-8),B(.5,-2),B(.84,8)])
    cel(c,near,ch['coat'],ch['coats'],[path([B(1.05,-60),B(.9,-100),B(.4,-92),B(-.5,-150),B(-.5,-70-20*wind),B(.1,-46),B(.55,-44),B(.8,-40)]),path([B(.2,-2),B(.3,-20),B(-.4,-30),B(-.45,10)])],lw=lw)
    ink(c,[B(.84,8),B(.5,-2),B(.1,-8),B(-.4,-20*wind)],7,ch['trim'],1,1,1); ink(c,[B(.12,-60),B(.0,-30),B(-.2,-46)],6)
    # head
    hx,hy=up(1.0,4);ha=ta*.55+po['head'];hs=.46*po.get('hs',1)
    c.save();c.translate(hx,hy);c.rotate(ha);c.scale(hs,hs);c.translate(0,-196)
    head(c,ch,po['view'],e,wind,t); c.restore()
    # collar / scarf wrap
    if ch['n']=='ren':
        cel(c,path([B(1.13,-46),B(1.2,0),B(1.12,48),B(.96,60),B(.88,6),B(.94,-58)]),ch['acc'],ch['accs'],off=(12,-14),lw=lw); ink(c,[B(1.08,-40),B(1.0,4),B(1.06,46)],7); ink(c,[B(1.0,-48),B(.94,0),B(.99,40)],5)
    else:
        cel(c,path([B(1.2,-50)+(1,),B(1.02,-26),B(.94,2)+(1,),B(.86,-40),B(.94,-70)]),ch['coat'],ch['coats'],off=(10,-6),lw=lw); cel(c,path([B(1.2,46)+(1,),B(1.03,28),B(.92,16)+(1,),B(.9,50),B(1.0,64)]),ch['coat'],ch['coats'],off=(8,-6),lw=lw)
    draw_arm(na,True,po.get('no',0),bool(weapon and weapon[0]=='near'))
    c.restore()
    return dict(nh=(na[2][0]*scale,na[2][1]*scale),fh=(fa[2][0]*scale,fa[2][1]*scale),nf=nl[2],ff=fl[2],neck=(hx*scale,hy*scale))
def bust_old(c,ch,v='q',e={},w=.6,t=0):
    """head + shoulders for close-ups, head units, neck base near y=245"""
    if ch['n']=='ren':
        for i in range(2): cloth(c,(-70,215),math.radians(170-16*w+i*14),560,96,t*6+i*1.7,ch['acc'],ch['accs'],4.5,amp=.36,taper=.7)
    hair=ch['n']=='kur'
    if hair: hair_back(c,ch,v,w,t)
    cel(c,path([(-70,215),(-190,262),(-300,330),(-370,620,1),(360,620,1),(290,340),(180,266),(70,215)]),ch['coat'],ch['coats'],[path([(-80,200),(-260,280),(-420,640),(-150,640),(-120,420),(-60,300)]),path([(60,300),(130,420),(110,640),(210,640),(200,430),(150,300)])],4.5)
    cel(c,path([(-66,190),(0,250),(72,190),(120,300),(60,620,1),(-70,620,1),(-110,300)]),ch['inn'],ch['inns'],off=(30,0),lw=4)
    ink(c,[(-112,268),(-84,420),(-72,620)],9,ch['trim'],1,1,1);ink(c,[(118,268),(84,420),(62,620)],9,ch['trim'],1,1,1)
    ink(c,[(-250,330),(-216,440),(-226,560)],4.5);ink(c,[(250,340),(222,470),(232,560)],4.5)
    head(c,ch,v,e,w,t)
    if not hair:
        cel(c,path([(-112,150),(-60,196),(10,214),(76,192),(116,148),(134,214),(96,276),(8,306),(-86,284),(-136,222)]),ch['acc'],ch['accs'],[path([(-140,200),(-40,250),(60,250),(140,200),(120,320),(-140,320)])],4.5)
        ink(c,[(-120,196),(-40,240),(40,242),(122,190)],8);ink(c,[(-104,244),(-20,276),(70,262)],6);ink(c,[(-90,170),(-60,214)],5)
    else:
        cel(c,path([(-126,120,1),(-86,190),(-14,268,1),(-96,330),(-170,262)]),ch['coat'],ch['coats'],off=(22,-12),lw=4.5);cel(c,path([(116,130,1),(78,196),(22,268,1),(92,326),(160,262)]),ch['coat'],ch['coats'],off=(16,-12),lw=4.5)
        ink(c,[(-122,130),(-80,204),(-18,262)],7,ch['trim'],1,1,1);ink(c,[(112,138),(72,206),(24,262)],7,ch['trim'],1,1,1)

# ================================================================== BODY v2: real proportions and muscle planes
REN.update(coat=(50,60,104),coats=(26,32,66),inn=(46,50,72),inns=(22,24,42),pant=(206,212,230),pants=(124,136,176),boot=(48,46,62),wrap=(226,222,220),wraps=(150,146,176))
KUR.update(coat=(238,241,250),coats=(146,160,204),pant=(70,74,104),pants=(34,37,64),boot=(38,40,60),wrap=(44,48,74),wraps=(22,24,44))
BONE.update(torso=280,ua=146,fa=136,th=232,sh=232)
def _nrm(p,q): L=math.hypot(q[0]-p[0],q[1]-p[1]) or 1; return ((q[0]-p[0])/L,(q[1]-p[1])/L),L
def _tube(a,b,d,up_,lo_,flex=None):
    """two bones with separate front / back widths. up_, lo_: lists of (u, front, back). returns front pts, back pts, sampler"""
    (d1,L1),(d2_,L2)=_nrm(a,b),_nrm(b,d); cr=d1[0]*d2_[1]-d1[1]*d2_[0]; dt=d1[0]*d2_[0]+d1[1]*d2_[1]; bend=math.atan2(cr,dt)
    sg=flex if flex else (1 if bend>=0 else -1)
    n1=(-d1[1]*sg,d1[0]*sg);n2=(-d2_[1]*sg,d2_[0]*sg); th=abs(bend) if (bend>=0)==(sg>0) else 0
    F=[];K=[]
    def P(j,u,w):
        o,dd,L,n=(a,d1,L1,n1) if j==0 else (b,d2_,L2,n2); return (o[0]+dd[0]*L*u+n[0]*w,o[1]+dd[1]*L*u+n[1]*w)
    for u,f,k in up_:
        if not(th>.7 and u>.72): F.append(P(0,u,f))
        K.append(P(0,u,-k))
    if th>.7:
        bs=(n1[0]+n2[0],n1[1]+n2[1]);l=math.hypot(*bs) or 1; w=up_[-1][1]*(1/max(.42,math.cos(min(th,2.2)/2))); F.append((b[0]+bs[0]/l*w,b[1]+bs[1]/l*w,1))
    for u,f,k in lo_:
        if not(th>.7 and u<.2): F.append(P(1,u,f))
        K.append(P(1,u,-k))
    return F,K,P,sg,th
ARMU=[(-.12,20,24),(.0,34,38),(.16,40,43),(.36,34,36),(.44,29,31),(.62,33,32),(.82,28,27),(1.0,23,25)]
ARML=[(.12,29,29),(.28,33,29),(.5,27,23),(.74,19,17),(1.0,16,15)]
def fist(c,ch,x,y,ang,s=1,open_=0):
    """hand in line with the forearm (+y). open_: 0 closed .. 1 open"""
    sk,ss=ch['skin'],ch['skins']; ln=mix(ss,INK,.55)
    with at(c,x,y,s,s,ang):
        if open_>=.5:
            F=[(-20,30,-24,24,27,20),(-8,36,-9,28,31,8),(5,37,3,27,30,-6),(17,32,16,22,24,-18)]
            def fing(px,py,a,l1,l2,cu):
                j=math.radians(a);k=math.radians(a+cu); m=(px+math.sin(j)*l1,py+math.cos(j)*l1);e=(m[0]+math.sin(k)*l2,m[1]+math.cos(k)*l2)
                p=limb((px,py),m,e,(8,7.4,7,6.4,4.6)); q=skia.Path(p); q.addCircle(e[0],e[1],4.8); 
                c.drawPath(q,paint(INK,1,0,None,5)); cel(c,p,sk,ss,off=(4,-1),lw=0); c.drawCircle(e[0],e[1],4.8,paint(sk)); ink(c,[(m[0]-5,m[1]),(m[0]+5,m[1])],2,ln)
            for f in F: fing(*f)
            fing(20,12,62,22,20,-26)
            p=path([(-16,-14),(15,-14),(23,4),(26,22),(20,38),(0,43),(-21,37),(-26,20),(-21,2)]); cel(c,p,sk,ss,[path([(-30,-20),(-8,-20),(-12,10),(-10,44),(-34,44)])],lw=3.4)
            ink(c,[(17,10),(8,20),(7,34)],3,ln);ink(c,[(-18,26),(0,22),(14,27)],2.4,ln);c.drawPath(path([(16,-2),(23,4),(24,18),(14,14)]),paint(sk))
        else:
            p=path([(-15,-14),(15,-14),(22,2),(28,18),(29,34),(24,50),(8,56),(-12,55),(-25,46),(-27,28),(-22,8)])
            cel(c,p,sk,ss,[path([(-32,-20),(-8,-20),(-12,14),(-8,34),(-12,60),(-34,60)]),path([(-30,40),(0,45),(30,40),(30,62),(-30,62)])],lw=3.4)
            for i,xx in enumerate((-13,0,13)): ink(c,[(xx,30+abs(i-1)*1.5),(xx+1,42),(xx,54)],3.2,ln,1,.4,.6)
            for i in range(4): xx=-20+i*13; ink(c,[(xx,31),(xx+6,27),(xx+11,31)],2.6,ln)
            cel(c,path([(12,-2),(26,8),(33,24),(27,40),(12,46),(4,41),(12,34),(17,26),(10,14)]),sk,ss,off=(4,-5),lw=3); ink(c,[(24,26),(18,33)],2.4,ln)
def _arm(c,ch,a,e,h,near,lw=4):
    k=0 if near else .45; sk=mix(ch['skin'],ch['skins'],k); ss=mix(ch['skins'],INK,.0 if near else .22); ln=mix(ss,INK,.6)
    F,K,P,sg,th=_tube(a,e,h,ARMU,ARML); p=path([F[0]]+F[1:]+[F[-1]+(1,) if False else F[-1]]+K[::-1]); 
    (d1,_),(d2_,_)=_nrm(a,e),_nrm(e,h)
    # which side is away from the light (light: up and ahead)
    def away(d): n=(-d[1]*sg,d[0]*sg); return -1 if n[0]*.45-n[1]*.9>0 else 1   # -1: back side dark
    s1,s2=away(d1),away(d2_); sh=[]
    w1=lambda u,m:P(0,u,m*s1);w2=lambda u,m:P(1,u,m*s2)
    sh.append(path([w1(-.1,52),w1(-.1,24),w1(.12,14),w1(.33,2)+(1,),w1(.42,20),w1(.6,8),w1(.8,12),w1(1.02,16),w1(1.02,60)]))
    sh.append(path([w2(-.06,60),w2(-.02,14),w2(.2,6),w2(.42,10),w2(.7,3),w2(1.05,4),w2(1.05,60)]))
    sh.append(path([w1(.36,-60),w1(.34,-14),w1(.4,0)+(1,),w1(.47,-18),w1(.46,-60)]))   # under the deltoid
    if th>.7: sh.append(path([P(0,.78,40),P(0,.86,10),P(0,1.0,2),P(1,.12,12),P(1,.2,44)]))
    cel(c,p,sk,ss,sh,lw)
    ink(c,[P(0,.02,-30),P(0,.24,-26),P(0,.41,-4),P(0,.3,18),P(0,.12,30)],3.2,ln,.85)       # deltoid
    ink(c,[P(0,.46,-4),P(0,.64,-6),P(0,.86,-2)],3,ln,.8)                                  # biceps / triceps split
    ink(c,[P(1,-.02,16),P(1,.1,4),P(1,.34,2)],3,ln,.8); ink(c,[P(0,.95,-14),P(1,.05,-10)],3,ln,.7)
    # wraps / glove on the lower half
    W0=.36
    fw=[P(1,W0,27),P(1,.5,29),P(1,.74,21),P(1,1.0,18),P(1,1.0,-17),P(1,.74,-19),P(1,.5,-25),P(1,W0,-26)]
    q=path([fw[0]+(1,)]+fw[1:3]+[fw[3]+(1,),fw[4]+(1,)]+fw[5:7]+[fw[7]+(1,)]); wr,ws=mix(ch['wrap'],ch['wraps'],k),mix(ch['wraps'],INK,0 if near else .25)
    cel(c,q,wr,ws,[path([w2(W0-.05,50),w2(W0-.05,8),w2(.7,4),w2(1.05,4),w2(1.05,50)])],lw)
    if ch['n']=='ren':
        for i in range(5): u=W0+.07+i*.125; ink(c,[P(1,u,27-i*2),P(1,u+.05,0),P(1,u-.02,-25+i*2)],2.8,mix(ws,INK,.35),.9,.6,.6)
    else:
        ink(c,[P(1,W0+.05,27),P(1,W0+.05,-26)],6,ch['trim'],1,1,1);ink(c,[P(1,W0+.05,4),P(1,.7,0),P(1,.96,2)],4,ch['trim'],1,1,1)
LEGU=[(-.06,48,54),(.1,64,70),(.35,74,72),(.65,73,62),(.88,66,55),(1.0,60,55)]
LEGL=[(.12,60,60),(.32,56,69),(.52,50,68),(.66,37,51),(.75,26,30)]
def _leg(c,ch,a,k_,f,near,fa=None,lw=4):
    dk=0 if near else .5; b=mix(ch['pant'],ch['pants'],dk); sh=mix(ch['pants'],INK,.0 if near else .3); ln=mix(sh,INK,.55)
    (d2_,L2)=_nrm(k_,f); an=math.degrees(math.atan2(d2_[0],d2_[1])); fx=fa if fa is not None else an*.45
    bt=mix(ch['boot'],INK,.0 if near else .35);bs=mix(ch['boot'],INK,.55)
    # shin and calf in a tall boot, then the foot
    n=(d2_[1],-d2_[0]); Q=lambda u,w:(k_[0]+d2_[0]*L2*u+n[0]*w,k_[1]+d2_[1]*L2*u+n[1]*w)   # +w = shin side (ahead)
    with at(c,f[0],f[1],1,1,-fx):
        cel(c,path([(-21,-34),(20,-34),(23,-12),(42,4),(70,17),(92,28),(96,39),(92,46,1),(-27,46,1),(-33,30),(-27,8)]),bt,bs,[path([(-40,-40),(-2,-40),(2,-4),(30,24),(98,38),(98,60),(-40,60)])],lw); c.drawPath(path([(-30,39,1),(95,39,1),(93,49,1),(-29,49,1)]),paint(mix(bs,INK,.5)));ink(c,[(30,2),(44,-4)],3,mix(bt,WH_,.35));ink(c,[(42,8),(57,2)],3,mix(bt,WH_,.35))
    cel(c,path([Q(.62,25),Q(.8,23),Q(1.02,21),Q(1.1,20),Q(1.1,-20),Q(1.0,-21),Q(.85,-28),Q(.62,-36)]),bt,bs,[path([Q(.6,-2),Q(.85,-4),Q(1.12,-2),Q(1.12,-60),Q(.6,-60)])],lw)
    for i in range(3): ink(c,[Q(.8+i*.09,-26+i*2),Q(.83+i*.09,0),Q(.79+i*.09,22)],3,mix(bt,WH_,.28),1,.5,.5)
    F,K,P,sg,th=_tube(a,k_,f,LEGU,LEGL,flex=1)   # flex=1: back of the knee is the inner side
    # flex side is behind for legs, so F is the back
    p=path(F+K[::-1]); r=random.Random(3)
    S=[]; zz=[]                                   # fold shadow with torn, triangular edges along the back
    for j,(u,w) in enumerate([(-.1,26),(.2,34),(.27,18),(.5,34),(.57,12),(.78,36),(.86,14),(.98,30)]): zz.append(P(0,u,w)+((1,) if j%2==0 else ()))
    for j,(u,w) in enumerate([(.06,10),(.26,34),(.33,14),(.5,36),(.56,12),(.76,16)]): zz.append(P(1,u,w)+((1,) if j%2==0 else ()))
    S.append(path(zz+[P(1,.8,90),P(1,.3,100),P(0,.6,110),P(0,-.1,90)]))
    cel(c,p,b,sh,S,lw)
    c.save();c.clipPath(p,skia.ClipOp.kIntersect,True);o_=LS[0];LS[0]=1.
    for pts,w_ in (([P(0,1.0,-84),P(0,.95,-40),P(0,.88,2)],17),([P(1,.05,-84),P(1,.10,-36),P(1,.08,6)],15),([P(1,.56,-80),P(1,.62,-34),P(1,.70,4)],14),([P(0,.0,-84),P(0,.13,-46),P(0,.30,-22)],15)): ink(c,pts,w_,mix(b,sh,.62),1,1.,0)
    LS[0]=o_;c.restore()
    for pts in ([P(0,.96,-52),P(0,.9,-24),P(0,.8,10)],[P(1,.04,-54),P(1,.1,-20),P(1,.08,16)],[P(1,.16,40),P(1,.3,22),P(1,.52,20)],[P(0,.06,-40),P(0,.2,-22),P(0,.42,-14)],[P(1,.58,-34),P(1,.62,0),P(1,.72,20)],[P(1,.74,-24),P(1,.77,0),P(1,.74,28)]): ink(c,pts,3.6,ln)
WH_=(255,255,255)
def figure(c,ch,po,t=0,wind=.6,e={},weapon=None,scale=1.,fire=0,shock=0):
    """full body, faces right, origin at the pelvis, about 7.6 heads tall"""
    c.save();c.scale(scale,scale); ta=po['torso'];ra=math.radians(ta);nk=(math.sin(ra)*BONE['torso'],-math.cos(ra)*BONE['torso'])
    B=lambda u,s:(nk[0]*u+math.cos(ra)*s,nk[1]*u+math.sin(ra)*s); A=math.radians; ren=ch['n']=='ren'; lw=4
    # shoulders follow a raised arm
    li=lambda a:.05*max(0,-math.cos(A(a[0])))
    shN=B(.875+li(po['na']),-60);shF=B(.895+li(po['fa']),58)
    def arm(s,a): d=d2(a[0],BONE['ua']);q=(s[0]+d[0],s[1]+d[1]);d=d2(a[1],BONE['fa']);return s,q,(q[0]+d[0],q[1]+d[1])
    def leg(s,a): d=d2(a[0],BONE['th']);k=(s[0]+d[0],s[1]+d[1]);d=d2(a[1],BONE['sh']);return s,k,(k[0]+d[0],k[1]+d[1])
    nl=leg((-22,10),po['nl']);fl=leg((24,6),po['fl']);na=arm(shN,po['na']);fa=arm(shF,po['fa'])
    def hand(S,op,wp):
        a,q,h=S;an=math.degrees(math.atan2(h[0]-q[0],h[1]-q[1])); hx,hy=h[0]+math.sin(A(an))*26,h[1]+math.cos(A(an))*26
        if wp: blade(c,hx,hy,weapon[1],fire=fire,t=t)
        fist(c,ch,h[0]+math.sin(A(an))*8,h[1]+math.cos(A(an))*8,-an,1.0,op)
    tl=300 if ren else 430
    for i,(x,an) in enumerate([(-46,104+60*wind),(8,94+44*wind)]): cloth(c,(x,-14),A(an+ta*.3),tl,150,t*6+i*1.3,mix(ch['coat'],ch['coats'],.7),mix(ch['coats'],INK,.3),lw,amp=.3,taper=.8)
    if ren:
        for i in range(2): cloth(c,B(.99,-34),A(172-14*wind+i*16-22*(1-wind)),440-70*i,56,t*7+i*1.7,ch['acc'],ch['accs'],lw,amp=.42,taper=.75)
    if po.get('fb'): pass
    hand(fa,po.get('fo',0),bool(weapon and weapon[0]=='far')); _arm(c,ch,*fa,False,lw)
    _leg(c,ch,*fl,False,po.get('ff'),lw); _leg(c,ch,*nl,True,po.get('nf'),lw)
    # ---- neck
    sk,ss=ch['skin'],ch['skins'];lnk=mix(ss,INK,.6)
    cel(c,path([B(.93,-52),B(1.02,-34),B(1.1,-27),B(1.26,-25),B(1.26,20),B(1.12,23),B(1.03,30),B(.95,54)]),sk,ss,[path([B(1.3,-30),B(1.13,-30),B(1.12,30),B(1.06,8),B(.98,-6),B(.94,-60),B(1.0,-60)])],lw)
    ink(c,[B(1.16,16),B(1.04,8),B(.97,14)],3,lnk)
    # ---- torso
    T=path([B(1.03,-34),B(.985,-58),B(.93,-88),B(.8,-92),B(.68,-86),B(.5,-73),B(.3,-56),B(.18,-52),B(.02,-60),B(-.08,-56),B(-.08,56),B(.02,58),B(.2,49),B(.34,53),B(.5,66),B(.62,82),B(.74,90),B(.86,86),B(.95,70),B(1.0,48),B(1.03,32)])
    tb,ts=(ch['inn'],ch['inns']) if ren else (sk,ss); ln=mix(ts,INK,.6)
    sd=[path([B(1.0,-100),B(.86,-64),B(.72,-52),B(.6,-46)+(1,),B(.54,-26),B(.42,-34),B(.3,-20),B(.12,-26),B(-.1,-24),B(-.1,-100)]),   # flank
        path([B(.71,-54)+(1,),B(.63,-28),B(.605,0),B(.63,27)+(1,),B(.585,8),B(.575,-20),B(.6,-46)]), path([B(.64,33)+(1,),B(.61,54),B(.66,84)+(1,),B(.585,66),B(.58,46)]),   # under the pecs
        path([B(.49,28)+(1,),B(.4,20),B(.2,18),B(.02,22)+(1,),B(.2,30),B(.4,32)]), path([B(1.06,-40),B(1.0,-10),B(.93,20),B(1.0,50),B(1.08,40)])]
    for u in(.47,.36,.25): sd+= [path([B(u,-14)+(1,),B(u-.022,6),B(u,24)+(1,),B(u-.045,8)]),path([B(u,30)+(1,),B(u-.02,42),B(u,52)+(1,),B(u-.045,44)])]
    cel(c,T,tb,ts,sd,lw)
    for q in ([B(.965,-62),B(.935,-24),B(.95,12)],[B(.965,54),B(.94,34),B(.95,22)],[B(.92,20),B(.78,27),B(.64,30)],[B(.72,-56),B(.625,-24),B(.61,6),B(.64,28)],[B(.65,33),B(.605,54),B(.67,82)],[B(.56,29),B(.36,27),B(.1,24)]): ink(c,q,3.6,ln)
    for i in range(3): ink(c,[B(.58-i*.075,-70+i*5),B(.555-i*.075,-54+i*4),B(.565-i*.075,-40+i*3)],3.4,ln)
    # ---- waist
    cel(c,path([B(.15,-58)+(1,),B(.16,0),B(.15,54)+(1,),B(-.085,60)+(1,),B(-.1,0),B(-.085,-62)+(1,)]),ch['trim'] if ren else (40,44,72),mix(ch['trim'],INK,.4) if ren else (20,22,42),[path([B(.2,-70),B(.2,-20),B(-.05,-26),B(-.05,-70)]),path([B(.03,-70),B(.02,0),B(.03,70),B(-.05,70),B(-.05,-70)])],lw)
    ink(c,[B(.09,-56),B(.085,0),B(.09,54)],3)
    if not ren: ink(c,[B(.06,-60),B(.055,0),B(.06,58)],5,ch['trim'],1,1,1)
    if ren: # half cape knotted at the hip
        cel(c,path([B(.1,-66)+(1,),B(.13,-20),B(.04,26)+(1,),B(-.12,4),B(-.36,-18-30*wind),B(-.62,-40-70*wind)+(1,),B(-.56,-100-60*wind),B(-.3,-100-20*wind),B(-.04,-78)]),ch['coat'],ch['coats'],[path([B(.1,-70),B(-.05,-52),B(-.3,-64-20*wind),B(-.6,-80-60*wind),B(-.6,-200),B(.1,-140)]),path([B(.02,20)+(1,),B(-.12,-14),B(-.4,-40-30*wind)+(1,),B(-.14,-4)])],lw); ink(c,[B(.06,10),B(-.1,-24),B(-.4,-56-40*wind)],3.4); ink(c,[B(.04,26),B(-.12,4),B(-.36,-18-30*wind),B(-.62,-40-70*wind)],5,ch['trim'],1,1,1)
    else:   # long open sleeveless coat
        cel(c,path([B(1.03,34)+(1,),B(.97,62),B(.88,84),B(.72,92),B(.5,72),B(.24,58),B(-.32,86-30*wind)+(1,),B(-.34,52-24*wind)+(1,),B(.14,42),B(.44,50),B(.68,60),B(.9,38)]),mix(ch['coat'],ch['coats'],.4),ch['coats'],off=(9,0),lw=lw)
        cel(c,path([B(1.05,-30)+(1,),B(.99,-60),B(.92,-86),B(.76,-94),B(.5,-80),B(.2,-66),B(-.2,-92-20*wind),B(-.52,-112-60*wind)+(1,),B(-.5,-30-44*wind)+(1,),B(-.1,-34),B(.2,-26),B(.5,-28),B(.76,-26),B(.95,-14)]),ch['coat'],ch['coats'],[path([B(.9,-110),B(.78,-70),B(.5,-62),B(.3,-44)+(1,),B(.2,-54),B(-.1,-62),B(-.55,-90-50*wind),B(-.55,-240),B(.5,-140)]),path([B(.62,-30)+(1,),B(.42,-44),B(.3,-28)+(1,)]),path([B(.1,-30)+(1,),B(-.2,-56-10*wind),B(-.5,-50-44*wind),B(-.5,-28-44*wind)])],lw)
        ink(c,[B(.95,-14),B(.76,-26),B(.5,-28),B(.2,-26),B(-.1,-34),B(-.5,-30-44*wind)],6,ch['trim'],1,1,1); ink(c,[B(.12,-60),B(.0,-50),B(-.2,-62)],3.6)
    # ---- head
    hx,hy=B(1.0,0);ha=ta*.55+po['head'];hs=.395*po.get('hs',1)
    c.save();c.translate(hx,hy);c.rotate(ha);c.scale(hs,hs);c.translate(6,-226); head(c,ch,po['view'],e,wind,t,False); c.restore()
    if ren:
        cel(c,path([B(1.10,-50),B(1.075,-20),B(1.06,14),B(1.075,48),B(.99,66),B(.86,20),B(.89,-46),B(1.0,-68)]),ch['acc'],ch['accs'],[path([B(1.01,-72),B(.96,-30),B(.94,20),B(1.0,70),B(.82,70),B(.82,-72)])],lw); ink(c,[B(1.06,-50),B(.985,0),B(1.03,52)],5); ink(c,[B(.99,-60),B(.92,-4),B(.96,54)],4)
    else:
        cel(c,path([B(1.2,-54)+(1,),B(1.08,-34),B(.93,-12)+(1,),B(.9,-46),B(.98,-74)]),ch['coat'],ch['coats'],off=(9,-6),lw=lw); cel(c,path([B(1.13,60)+(1,),B(1.03,40),B(.88,36)+(1,),B(.9,62),B(1.0,72)]),ch['coat'],ch['coats'],off=(8,-6),lw=lw); ink(c,[B(1.19,-52),B(1.07,-32),B(.93,-12)],5,ch['trim'],1,1,1)
    hand(na,po.get('no',0),bool(weapon and weapon[0]=='near')); _arm(c,ch,*na,True,lw)
    c.restore()
    return dict(nh=(na[2][0]*scale,na[2][1]*scale),fh=(fa[2][0]*scale,fa[2][1]*scale),nf=nl[2],ff=fl[2],neck=(hx*scale,hy*scale))
BUSTP=dict(POSE0);BUSTP.update(torso=2,na=(-12,6),fa=(12,16))
def bust(c,ch,v='q',e={},w=.6,t=0,po=None):
    """the same body, framed for close-ups: head centre at 0,0"""
    p=dict(po or BUSTP);p['view']=v;p['head']=p.get('head',0)-p['torso']*.55
    s=1/.395;o=LS[0];LS[0]=o*.45
    ra=math.radians(p['torso']); c.save();c.translate(-math.sin(ra)*BONE['torso']*s-6,226+math.cos(ra)*BONE['torso']*s); figure(c,ch,p,t,w,e,None,s); c.restore(); LS[0]=o
