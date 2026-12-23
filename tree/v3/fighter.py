"""fighter.py - the two original fighters as posable 3D bodies that render as flat ink drawings"""
from human import *
from engine import *
from scipy.sparse import identity, diags
import math
rng=np.random.RandomState
def lap(n,Q):
    r=np.concatenate([Q[:,j] for j in range(4)]);c=np.concatenate([Q[:,(j+1)%4] for j in range(4)]);A=coo_matrix((np.ones(len(r)),(r,c)),shape=(n,n)).tocsr();A=((A+A.T)>0).astype(np.float32);d=np.asarray(A.sum(1)).ravel();d[d==0]=1;return diags(1/d)@A
def ngrid(seed,shape=(64,64)): return rng(seed).rand(*shape)
def vnoise(g,x,y):
    n,m=g.shape;i=np.floor(x).astype(int);j=np.floor(y).astype(int);a=x-i;b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);q=lambda p,r:g[p%n,r%m];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lr(p,w): return [(p.replace('X','l'),w),(p.replace('X','r'),w)]
def body(k):
    mus=1.25 if k=='ren' else 1.1
    T=[('macrodetails/universal-male-young-maxmuscle-averageweight.target',mus),('macrodetails/asian-male-young.target',.7),('macrodetails/caucasian-male-young.target',.3),('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions.target',1),
       ('macrodetails/height/male-young-maxmuscle-averageweight-maxheight.target',.55),
       ('torso/torso-muscle-dorsi-incr.target',.8),('torso/torso-muscle-pectoral-incr.target',.9),('torso/torso-vshape-incr.target',.55),('torso/torso-scale-depth-incr.target',.35),('stomach/stomach-tone-incr.target',1.),('measure/measure-shoulder-dist-incr.target',.25),
       ('measure/measure-hips-circ-decr.target',.3),('measure/measure-upperleg-height-incr.target',.5),('measure/measure-lowerleg-height-incr.target',.5),
       # face: narrow jaw, small nose, pointed chin
       ('chin/chin-width-decr.target',.8),('chin/chin-triangle.target',.7),('chin/chin-height-incr.target',.1),('nose/nose-scale-horiz-decr.target',1.),('nose/nose-nostrils-width-decr.target',1.),('nose/nose-point-width-decr.target',1.),('nose/nose-volume-decr.target',.8),('nose/nose-flaring-decr.target',1.),('nose/nose-hump-decr.target',.4),('nose/nose-point-up.target',.4),('mouth/mouth-scale-depth-decr.target',.8),('mouth/mouth-lowerlip-volume-decr.target',1),('mouth/mouth-upperlip-volume-decr.target',1),('head/head-fat-decr.target',.8),('head/head-scale-horiz-decr.target',.25)]
    T+=lr('armslegs/X-upperarm-muscle-incr.target',.9)+lr('armslegs/X-lowerarm-muscle-incr.target',1.2)+lr('armslegs/X-upperarm-shoulder-muscle-incr.target',.3)+lr('armslegs/X-hand-scale-incr.target',.35)+lr('armslegs/X-hand-fingers-diameter-incr.target',.4)+lr('cheek/X-cheek-volume-decr.target',.8)+lr('cheek/X-cheek-bones-incr.target',.3)+lr('eyes/X-eye-bag-decr.target',1)
    return Body(T)
C_=dict(
 ren=dict(skin=((240,216,200),(168,146,162),(124,112,146)),top=((62,60,76),(36,36,52),(24,24,38)),pant=((168,176,196),(98,108,140),(68,76,108)),boot=((46,44,54),(26,26,38)),sash=((50,48,62),(28,28,42)),hair=((232,234,242),(158,166,196),(116,124,160)),scarf=((206,44,50),(122,24,42),(84,16,34)),eye=(255,150,40),wrap=((214,210,206),(134,134,160))),
 kur=dict(skin=((234,212,206),(158,142,168),(114,108,146)),top=((234,212,206),(158,142,168)),pant=((74,78,104),(42,45,68),(28,30,48)),boot=((40,42,58),(24,26,38)),sash=((38,150,172),(20,88,118)),hair=((44,48,72),(26,29,48),(18,20,34)),coat=((222,226,234),(128,140,176),(90,102,142)),eye=(70,225,245),wrap=((48,52,76),(28,31,50))))
class Fighter:
    def __init__(s,k):
        s.k=k;s.b=b=body(k);c=C_[k];o=0 if k=='ren' else 100;s.gid=10 if k=='ren' else 60
        dom=np.array(ORDER)[b.W.argmax(1)]; s.dom=dom
        isleg=lambda n:n.startswith(('upperleg','lowerleg','foot','toe','pelvis','root'));V=b.V0
        # ---- skin mesh
        mt=lambda n,t=0,key=None,**kw:M.add(k+n,t,*c[key or n],**kw)
        mt('skin',line=1.);mt('top');mt('wrap');s.m_skin=M.n[k+'skin'];s.m_bodytop=M.add(k+'bodytop',0,*c['skin'],alt=k+'top') if k=='ren' else s.m_skin
        s.m_arm=M.add(k+'arm',0,*c['skin'],alt=k+'wrap');s.m_face=M.add(k+'face',3,*c['skin'],line=.9);
        for n in('pant','boot','sash','hair'): mt(n)
        s.m_head=M.add(k+'headm',3,*c['skin'],alt=k+'hair',line=.9)
        if k=='ren': mt('scarf')
        else: mt('coat')
        s.H=b.H;H_=lambda n:b.H[BI[n]]
        s.yw=H_('spine05')[1]+.045; s.yank=.125
        u,Q=b.part(lambda g:g=='body'); vd=dom[u]
        legv=np.array([isleg(n) for n in vd]); y=V[u][:,1]
        hide=legv&(y<s.yw-.05)                          # legs and feet are covered
        keep=~hide[Q].all(1);Q=Q[keep];uu,inv=np.unique(Q,return_inverse=True);Q=inv.reshape(Q.shape);u=u[uu];vd=dom[u]
        s.u=u;s.W=csr_matrix(b.W[u]);X=V[u].copy()
        # fields
        f=np.full((len(u),3),-1.,np.float32); top=np.full(len(u),1.);wr=np.full(len(u),-1.)
        for sd in('.L','.R'):
            a,e,w=H_('upperarm01'+sd),H_('lowerarm01'+sd),H_('wrist'+sd)
            isa=np.array([n in('upperarm01'+sd,'upperarm02'+sd,'shoulder01'+sd) for n in vd]);t=((X-a)@(e-a))/((e-a)@(e-a)); top[isa]=np.minimum(top[isa],(.40-t[isa])*3)
            isf=np.array([n.startswith(('lowerarm','wrist','metac','finger')) and n.endswith(sd) for n in vd]);top[isf]=-1;t=((X-e)@(w-e))/((w-e)@(w-e)); lo=np.array([n.startswith('lowerarm') and n.endswith(sd) for n in vd]);ish=isf&~lo
            wr[lo]=np.minimum((t[lo]-.42)*3,(1.0-t[lo])*8);wr[ish]=np.minimum(-.02,(1.02-t[ish])*8)
        ny=H_('neck01')[1]+.035;hd=np.array([n.startswith('neck') or b_head(n) for n in vd]);top=np.where(hd,np.minimum(top,(ny-X[:,1]+(.03 if k=='ren' else 0))*25),top)
        front=np.clip((X[:,2]-H_('neck01')[2])/.08,0,1); top=np.minimum(top,(ny-.012*front-X[:,1])*25)
        s.lp=lap(len(u),Q); s.S,Q2,par=catmull(len(u),Q);s.T=q2t(Q2);par=np.concatenate([par,par]);s.no=NormalOp(s.T,s.S.shape[0])
        # thickness of the shirt
        n0=NormalOp(q2t(Q),len(u))(X); 
        eyc=H_('eye.L');hdm=np.array([b_head(n) or n.startswith('neck') for n in vd]);cz=H_('head')[2]+.018;az=np.degrees(np.arctan2(np.abs(X[:,0]),X[:,2]-cz))
        yl=np.interp(az,[0,18,36,52,66,78,86,92,108,118,140,180],([.082,.080,.068,.046,.026,-.012,-.014,.020,.022,-.020,-.052,-.060] if k=='ren' else [.058,.056,.046,.022,-.002,-.034,-.030,.012,.022,-.016,-.046,-.056]))
        s.hf=np.where(hdm,(X[:,1]-eyc[1]-yl)*30,-1.); vol=sm(-.1,1.2,s.hf)*(.013 if k=='ren' else .010)
        X=X+n0*vol[:,None]
        s.X=X+n0*(sm(-.05,.12,top)*(.007 if k=='ren' else 0))[:,None]+n0*(sm(-.05,.1,wr)*.003)[:,None]
        qd=np.array([ (0 if any(b_head(vd[i]) for i in q) and X[q][:,1].mean()>b.anime[0]-b.anime[2]*1.04 else (2 if any(('lowerarm' in vd[i] or 'wrist' in vd[i] or 'finger' in vd[i] or 'metac' in vd[i]) for i in q) else 1)) for q in Q]);tp=qd[par]
        s.tm=np.where(tp==0,s.m_head,np.where(tp==2,s.m_arm,s.m_bodytop)).astype(np.uint16);s.tg=np.full(len(tp),s.gid,np.uint16)
        # face projection
        s.eyec=H_('eye.L');s.fy=s.eyec[1];s.fu=lambda P:np.stack([P[:,0]/.24+.5,(s.fy+.13-P[:,1])/.24],1)
        A=np.zeros((len(u),3));A[:,:2]=s.fu(X);arm=np.array([n.startswith(('lowerarm','wrist','metac','finger')) for n in vd])
        z0=H_('head')[2]+.012; bk_=hd&(X[:,2]<z0); A[bk_,1]=-3; A[:,2]=np.where((hd&(X[:,1]>ny))|np.array([b_head(n) for n in vd]),s.hf,np.where(arm,wr,top)); s.A=s.S@A
        # face normals: a smoothed head, turned rigidly
        Xs=s.X.copy();h=np.array([b_head(n) for n in vd])
        for _ in range(26): Y=s.lp@Xs;Xs[h]=Y[h]
        s.headmask=np.asarray(s.S@(h&(X[:,1]>b.anime[0]-b.anime[2]*1.06)).astype(float)); s.headmask=sm(.4,1.,s.headmask)[:,None]; s.nh=s.no(s.S@Xs)
        XX=s.S@X;ey_,fw_,D_=b.anime;q_=(ey_-XX[:,1])/D_;tn=np.stack([XX[:,0]/fw_*.62,.10-.10*q_,np.ones(len(XX))],1);tn/=np.linalg.norm(tn,axis=1,keepdims=True);wm=sm(H_('head')[2]+.01,H_('head')[2]+.05,XX[:,2])*sm(1.06,.98,q_);s.nh=s.nh*(1-wm[:,None])+tn*wm[:,None];s.nh/=np.linalg.norm(s.nh,axis=1,keepdims=True)
        # eyeballs fill the sockets
        ue,Qe=b.part(lambda g:g in('helper-l-eye','helper-r-eye'));s.ue=ue;s.We=csr_matrix(b.W[ue]);s.Xe=V[ue]*1.;s.Te=q2t(Qe);A=np.zeros((len(ue),3))-1;A[:,:2]=s.fu(s.Xe);s.Ae=A;s.ne=np.tile([0,.1,1.],(len(ue),1));s.Ge=s.gid
        # ---- trousers
        up,Qp=b.part(lambda g:g=='body');dp=dom[up];yp=V[up][:,1];ok=np.array([isleg(n) or n in('spine05','spine04') for n in dp])&(yp>s.yank-.03)&(yp<s.yw+.03);Qp=Qp[ok[Qp].all(1)];uu,inv=np.unique(Qp,return_inverse=True);Qp=inv.reshape(Qp.shape);up=up[uu]
        X=V[up].copy();lp=lap(len(up),Qp);Xs=X.copy()
        for _ in range(10): Xs=.5*Xs+.5*(lp@Xs)
        n0=NormalOp(q2t(Qp),len(up))(Xs);yk=H_('lowerleg01.L')[1];yh=H_('upperleg01.L')[1];yy=X[:,1]
        pr=np.interp(yy,[s.yank-.03,s.yank+.0,s.yank+.045,s.yank+.12,yk-.08,yk+.05,yh-.18,yh,s.yw,s.yw+.03],[.004,.008,.062,.078,.070,.058,.055,.045,.012,.008])
        bk=np.clip(-n0[:,2],0,1);X=Xs+n0*(pr*(1+.25*bk))[:,None]; X[:,1]-=.018*sm(s.yank+.2,s.yank+.03,yy)   # hangs over the ankle
        cr=(np.abs(X[:,0])<.05)&(yy>yh-.2)&(yy<yh+.03);X[cr,1]-=.03
        S1,Q1,_=catmull(len(up),Qp);S2,Q2,_=catmull(S1.shape[0],Q1);s.pS=S2@S1;s.pT=q2t(Q2);s.pno=NormalOp(s.pT,s.pS.shape[0]);s.pX=X
        W=b.W[up].astype(np.float32)
        for _ in range(8): W=.4*W+.6*(lp@W)
        W[:,[i for i in range(len(ORDER)) if ORDER[i].startswith(('toe','foot'))]]*=.3;s.pW=csr_matrix(W/W.sum(1,keepdims=True))
        R=s.pS@X;s.pfold=np.zeros((len(R),2),np.float32);g=[ngrid(i+(3 if k=='ren' else 8)) for i in range(4)]
        for sd,i in(('.L',0),('.R',1)):
            m=(R[:,0]>0) if i==0 else (R[:,0]<=0);cx=np.interp(R[:,1],[0,yk,yh],[H_('foot'+sd)[0],H_('lowerleg01'+sd)[0],H_('upperleg01'+sd)[0]]);cz=np.interp(R[:,1],[0,yk,yh],[H_('foot'+sd)[2],H_('lowerleg01'+sd)[2],H_('upperleg01'+sd)[2]]);th=np.arctan2(R[:,0]-cx,R[:,2]-cz);h=R[:,1]
            rid=lambda gg,a,bb,w:(1-np.abs(2*vnoise(gg,a+w*vnoise(g[3],th*1.3+5,h*6),bb)-1))
            f1=rid(g[0],np.cos(th)*1.1+h*2.2+9,h*7+np.sin(th)*1.4+20,.7)**2.4;f2=rid(g[1],np.sin(th+.6)*1.3-h*2.6+9,h*4.4+np.cos(th)*1.1+7,.6)**2.6
            ak=np.exp(-((h-yk)/.13)**2);al=sm(s.yank+.26,s.yank+.05,h);ah=np.exp(-((h-yh+.05)/.12)**2);fl=(.35+.65*sm(s.yank-.01,s.yank+.04,h))*sm(s.yw+.02,s.yw-.05,h)
            s.pfold[m,0]=((f1-.3)*(.006+.020*ak+.022*al)+(f2-.3)*(.014+.014*ah))[m]*fl[m];s.pfold[m,1]=((rid(g[2],np.cos(th)*.9+3,h*11+np.abs(np.sin(th))*1.6+4,.5)**2-.4)*.030*ak*fl)[m]
        s.pA=np.zeros((len(R),3))-1
        # ---- shoes: the foot, smoothed until the toes merge
        uf,Qf=b.part(lambda g:g=='body');yf=V[uf][:,1];ok=yf<s.yank+.07;Qf=Qf[ok[Qf].all(1)];uu,inv=np.unique(Qf,return_inverse=True);Qf=inv.reshape(Qf.shape);uf=uf[uu];X=V[uf].copy();lp=lap(len(uf),Qf);toe=sm(.05,.09,X[:,2]-H_('foot.L')[2])[:,None]*sm(.07,.04,X[:,1])[:,None]
        for _ in range(40): X=X*(1-.6*toe)+.6*toe*(lp@X)
        n0=NormalOp(q2t(Qf),len(uf))(X);X+=n0*(.011+.010*toe);X[:,1]=np.maximum(X[:,1],0.);X[:,2]+=toe[:,0]*.012;s.fX=X;s.fW=csr_matrix(b.W[uf]);s.fS,Q2,_=catmull(len(uf),Qf);s.fT=q2t(Q2);s.fno=NormalOp(s.fT,s.fS.shape[0]);s.fA=np.zeros((s.fS.shape[0],3))-1
        # ---- sash
        s.ring_c=np.array([0,s.yw-.012,H_('spine05')[2]+.012]);s.tube_sash=band(b,s.yw,k)
        s.bones=dict(root=BI['root'],sp=BI['spine05'],hd=BI['head'],nk=BI['neck01'],s1=BI['spine01'])
        s.hair(k);s.cloths(k);s.state=None
    # -------------------------------------------------------------- hair
    def hair(s,k):
        hc=s.H[BI['head']];top=s.b.V0[s.u][:,1].max();s.hc=c=np.array([0,top-.097,hc[2]+.004]);r=rng(4 if k=='ren' else 9);L=[]
        def sp(az,el,k_=1.): a,e=np.radians(az),np.radians(el);return np.array([math.sin(a)*math.cos(e)*.082,math.sin(e)*.102,math.cos(a)*math.cos(e)*.100])*k_
        if k=='ren':   # short, thick, wind-blown
            for el,n,ln in((84,5,.075),(66,10,.085),(48,14,.09),(30,17,.09),(13,18,.082),(-4,14,.07),(-20,11,.06),(-34,9,.05)):
                for i in range(n):
                    az=360*i/n+r.uniform(-9,9)+el;a=(az+180)%360-180
                    if el<36 and abs(a)<50: continue
                    if el<-10 and abs(a)<112: continue
                    if el<6 and abs(a)<78: continue
                    o=sp(az,el+r.uniform(-4,4),1.06);d=o/np.linalg.norm(o);fl=np.array([np.sign(o[0])*.15,-.25 if el<40 else .25,-.95 if abs(a)>40 else .55]);dr=d*(.62 if el>40 else .42)+fl*.75
                    L.append((o,dr,ln*r.uniform(.85,1.25),.050*r.uniform(.85,1.25),(0,-.9,-.35),.0))
            for i,az in enumerate(np.linspace(-66,66,11)): # fringe
                o=sp(az*.62,58+r.uniform(-4,4),1.13);sx=np.sign(az+.1);L.append((o,np.array([az/66*.55+r.uniform(-.12,.12),-.08,1.0]),.128*r.uniform(.84,1.22),.040*r.uniform(.85,1.15),(az/66*.25,-1.9,-.62),1.))
        else:
            for el,n in((78,8),(56,18),(34,22),(12,20),(-8,15),(-24,10)):  # combed back and tied
                for i in range(n):
                    az=360*i/n+r.uniform(-6,6)+el;a=(az+180)%360-180
                    if el<40 and abs(a)<56: continue
                    if el<20 and abs(a)<74: continue
                    if el<0 and abs(a)<108: continue
                    o=sp(az,el,1.05);tie=sp(180,12,1.24);d=tie-o;tn=d-(d@o)/(o@o)*o;L.append((o,tn/ (np.linalg.norm(tn)+1e-6)+o/np.linalg.norm(o)*.18,.088,.046,tuple(-o/np.linalg.norm(o)*.8),0.))
            for i,az in enumerate(np.linspace(-66,66,17)):   # fringe down to the brows, lying on the forehead
                o=sp(az*.80,64+r.uniform(-2,2),1.07);L.append((o,np.array([math.sin(math.radians(az))*.42+r.uniform(-.08,.08)+.06,-.30,.72]),(.138 if abs(az)<40 else .135)*r.uniform(.86,1.16),.036*r.uniform(.85,1.2),(az/66*.10-.03,-1.0,-.75),1.))
            for az,ln,w,sw in((-74,.20,.036,-.04),(-64,.185,.034,-.08),(-54,.165,.032,-.10),(54,.165,.032,.10),(64,.185,.034,.08),(74,.205,.036,.04)):
                o=sp(az*.86,54,1.07);L.append((o,np.array([math.sin(math.radians(az))*.6+sw,-.5,.5]),ln,w,(sw*.2-az/400,-1.2,-.55),1.))
        Vs=[];Ns=[];Ts=[];Gs=[];Sw=[];nv=0;K=8
        for i,(o,d,ln,w,cv,fr) in enumerate(L):
            d=np.array(d,float);d/=np.linalg.norm(d);P=[o*.93];q=o*.99;dd=d.copy()
            for j in range(K): dd=dd+np.array(cv)*(1.0/K)*(1.1 if fr else 1.);dd/=np.linalg.norm(dd);q=q+dd*ln/K; 
            # keep the lock outside the skull
            q=o*.99;dd=d.copy();P=[q.copy()]
            for j in range(K):
                dd=dd+np.array(cv)/K;dd/=np.linalg.norm(dd);q=q+dd*ln/K;e=q/np.array([.093,.112,.110 if q[1]>-.06 else .102]);m=np.linalg.norm(e)
                if m<1.0 and q[1]>-.10: q=q/m*1.0
                P.append(q.copy())
            P=np.array(P)
            for j in range(K+1):
                u=j/K;t=P[min(K,j+1)]-P[max(0,j-1)];t/=np.linalg.norm(t)+1e-9;out=P[j]/np.linalg.norm(P[j]);out=out-(out@t)*t;out/=np.linalg.norm(out)+1e-9;sd=np.cross(t,out);wd=w*(1-u**1.7)*(.75+.5*u if u<.5 else 1.)
                if j==K: wd=.0004
                for a,bb in((1,0),(.0,.42),(-1,0),(0,-.25)): Vs.append(P[j]+sd*a*wd*.5+out*bb*wd*.5);n=sd*a*.75+out*(1. if bb>=0 else -1);Ns.append(.45*n/np.linalg.norm(n)+.55*P[j]/np.linalg.norm(P[j]));Sw.append((u**2,i))
            for j in range(K):
                for a in range(4): p,q_=nv+j*4+a,nv+j*4+(a+1)%4;Ts+=[(p,q_,p+4),(q_,q_+4,p+4)];Gs+=[(s.gid+8+(i%23)) if k=='ren' else s.gid+31]*2
            nv+=(K+1)*4
        s.hV=np.array(Vs)*([1.20,1.15,1.13] if k=='ren' else [1.14,1.12,1.12])+c;s.hN=np.array(Ns);s.hT=np.array(Ts);s.hG=np.array(Gs);s.hS=np.array(Sw)
        s.hS=np.array(Sw);id_=s.hS[:,1].astype(int);frn=np.array([q[5] for q in L])[id_]>0;s.hln=np.array([q[2] for q in L])*1.12
        # front surface of the head: fringes rest on it instead of floating in front
        from scipy.spatial import cKDTree
        VV=s.b.V0[s.u];hzz=s.H[BI['head']][2];ok=(VV[:,2]>hzz+.02)&(VV[:,1]>s.H[BI['jaw']][1]-.02)&(np.abs(VV[:,0])<.1);s.fpts=VV[ok];s.ftree=cKDTree(s.fpts[:,:2]);s.frn=frn
        gap=.007 if k=='kur' else .014;u_=np.sqrt(s.hS[:,0]);d_,i_=s.ftree.query(s.hV[:,:2]);z_=s.fpts[i_][:,2];on=frn&(d_<.012)&(s.hV[:,2]>hzz);pu=(sm(.12,.45,u_)*.85 if k=='kur' else u_*0);tgt=z_+gap+.018*(1-u_)*(k!='kur')+.010*(1-u_)+.0016*(id_%4);s.hV[on,2]=np.where(s.hV[on,2]>tgt[on],s.hV[on,2]+(tgt[on]-s.hV[on,2])*pu[on],np.maximum(s.hV[on,2],z_[on]+.004))
        tipi=np.array([np.where(id_==i)[0][-1] for i in range(len(L))]);s.htip=s.hV[tipi];s.hw=np.where(frn,1.,.55 if k=='ren' else .12)[tipi]
        # skull cap under the locks
        n,m=14,24;cap=[];
        for i in range(n+1):
            for j in range(m): cap.append(np.array([.085,.105,.103])*[math.sin(j/m*6.2832)*math.cos(e:=math.radians(90-i*118/n)),math.sin(e),math.cos(j/m*6.2832)*math.cos(e)])
        cap=np.array(cap);cut=np.array([ (.058-q[1])*20 if q[2]>.045 else ((-.035-q[1])*20 if q[2]>-.01 else -1) for q in cap]);T=[]
        for i in range(n):
            for j in range(m): a,b_=i*m+j,i*m+(j+1)%m;T+=[(a,b_,a+m),(b_,b_+m,a+m)]
        s.cV=cap*1.1+c;s.cN=cap/np.linalg.norm(cap,axis=1,keepdims=True);s.cT=np.array(T);s.cA=np.stack([cut*0-1,cut*0-1,cut],1)
    # -------------------------------------------------------------- simulated cloth
    def cloths(s,k):
        s.cl=[]
        def grid(fn,nu,nv,mat,bone,th=.0,stiff=1.,grav=1.):
            X=np.array([[fn(i/(nu-1),j/(nv-1)) for i in range(nu)] for j in range(nv)]).reshape(-1,3);lk=[]
            for j in range(nv):
                for i in range(nu):
                    a=j*nu+i
                    for di,dj in((1,0),(0,1),(1,1),(-1,1),(2,0),(0,2)):
                        if 0<=i+di<nu and j+dj<nv: lk.append((a,(j+dj)*nu+i+di))
            lk=np.array(lk,np.int32);T=[]
            for j in range(nv-1):
                for i in range(nu-1): a=j*nu+i;T+=[(a,a+1,a+nu),(a+1,a+nu+1,a+nu)]
            im=np.ones(nu*nv,np.float32);im[:nu]=0
            s.cl.append(dict(X0=X,lk=lk,rest=f32(np.linalg.norm(X[lk[:,0]]-X[lk[:,1]],axis=1)),im=im,T=np.array(T),nu=nu,nv=nv,mat=M.n[k+mat],bone=BI[bone],no=None,gid=s.gid+40+len(s.cl),grav=grav))
        wy=s.yw;rc=s.ring_c
        if k=='kur':
            def f(u,v):  # long open coat from the waist
                a=math.radians(180-148+296*u);r=1+.80*v;return rc+np.array([math.sin(a)*.150*r,.005-.88*v,math.cos(a)*.118*r-.02*v])
            grid(f,34,18,'coat','spine05')
            for i in range(5): # tied hair
                a=(i-2)*.32; grid(lambda u,v,a=a,i=i:s.hc+np.array([(u-.5)*.052*(1-v**2.2)+math.sin(a)*.035*(1+v),-.0+.012*math.cos(a)*2-.42*v-.0,-.125-.05*min(1,v*3)-.012*abs(a)]),3,13,'hair','head',grav=.75)
            for i in(-1,1): grid(lambda u,v,i=i:rc+np.array([.03+i*.022+(u-.5)*.045+i*.02*v,-.03-.34*v,.135+.01*v]),4,10,'sash','spine05')
        else:
            nk=s.H[BI['neck01']]
            for i in(0,1): grid(lambda u,v,i=i:nk+np.array([.045-i*.09+(u-.5)*.12*(1+.7*v),.045+.02*(u-.5)-.12*v,-.085-.86*v+(.14*i*v)]),6,20,'scarf','spine01',grav=.55)
            for i in(-1,1): grid(lambda u,v,i=i:rc+np.array([.0+i*.026+(u-.5)*.06+i*.02*v,-.02-.24*v,.140+.012*v]),4,8,'sash','spine05')
    def make_wound(s):
        """a cut across the belly with runs of blood: ribbons laid on the skin and skinned with it"""
        from scipy.spatial import cKDTree
        P=s.S@s.X;Wd=s.S@s.W;H=s.H;fz=P[:,2]>H[BI['spine05']][2]+.02;I=np.where(fz&(np.abs(P[:,0])<.13)&(P[:,1]>s.yw-.03)&(P[:,1]<s.yw+.42))[0];tr=cKDTree(P[I][:,:2])
        X=[];T=[];Mt=[];src=[];r=rng(5)
        def rib(pts,wd,mat,up):
            pts=np.array(pts);t=np.gradient(pts,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9;n=np.stack([-t[:,1],t[:,0]],1);o=len(X)
            for p,q,w in zip(pts,n,wd):
                for e in(-1,1): a=p+q*w*e;d,k=tr.query(a,k=6);wt=1/(d+1e-3);z=(P[I[k]][:,2]*wt).sum()/wt.sum();X.append([a[0],a[1],z+up]);src.append(I[k[0]])
            for i in range(len(pts)-1): a=o+2*i;T.extend([(a,a+1,a+2),(a+1,a+3,a+2)]);Mt.extend([mat]*2)
        u=np.linspace(0,1,26);cx=.088-.176*u;cy=s.yw+.245-.150*u-.018*np.sin(u*np.pi);L=np.stack([cx,cy],1);pr=np.sin(np.pi*u)**.6
        rib(L,.0125*pr*(1+.25*np.sin(u*37))+.0004,M.n['blood'],.0040);rib(L,.0050*pr+.0002,M.n['cutc'],.0058)
        for a,ln,w in((.16,.045,.0034),(.30,.105,.0046),(.42,.060,.0036),(.55,.120,.0050),(.68,.070,.0038),(.82,.050,.0034)):
            p0=np.array([np.interp(a,u,cx),np.interp(a,u,cy)]);v=np.linspace(0,1,14);q=np.stack([p0[0]+.004*np.sin(v*5+a*9),np.maximum(p0[1]-ln*v,s.yw+.012)],1);rib(q,w*(.75+.25*np.sin(v*7))*(1-v**6)*(1+.5*np.exp(-((v-.92)/.07)**2)),M.n['blood'],.0046)
        X=np.array(X);s.wnd=(X,Wd[src],np.array(T),np.array(Mt,np.uint16));s.wT=np.array(T)
    def reset(s): s.state=None;s.hdisp=np.zeros((len(s.htip),3))
    def hands(s,L_=.35,R_=.35,thL=.5,thR=.5,spL=0,spR=0):
        """local finger rotations; 0 flat .. 1 fist"""
        o={};H=s.H
        for sd,c,th,sp in(('.L',L_,thL,spL),('.R',R_,thR,spR)):
            c=float(np.interp(c,[0,.16,.35,.8,1.05],[0,.16,.84,.92,1.05]))   # relaxed means a loose fist, never limp fingers
            k1,k2=H[BI['finger2-1'+sd]],H[BI['finger5-1'+sd]];w=H[BI['wrist'+sd]];mid=H[BI['finger3-1'+sd]];across=k2-k1;across/=np.linalg.norm(across);fw=mid-w;fw/=np.linalg.norm(fw);pn=np.cross(fw,across);pn/=np.linalg.norm(pn);thb=H[BI['finger1-1'+sd]]
            if sd=='.R': pn=-pn
            # palm side: where the thumb bends to
            down=np.array([0,-1,0]) if True else pn
            if pn@(b_palm(s,sd))<0: pn=-pn
            axc=np.cross(fw,pn);axc/=np.linalg.norm(axc)
            for f in range(2,6):
                lag=(f-2)*.06
                for j,a in enumerate((78,98,66)): o[f'finger{f}-{j+1}{sd}']=ax(axc,min(1.05,c*(1+lag if c<.9 else 1)+(.06 if j else .02))*a)
                o[f'finger{f}-1{sd}']=ax(pn,(f-3.4)*(7*sp-2.2*c)*(1 if np.cross(fw,across)@pn>0 else -1))@o[f'finger{f}-1{sd}']
            tdir=H[BI['finger1-2'+sd]]-thb;tdir/=np.linalg.norm(tdir);ta=np.cross(tdir,across*.8+pn*.6);ta/=np.linalg.norm(ta)
            o['finger1-1'+sd]=ax(ta,18*th);o['finger1-2'+sd]=ax(ta,38*th);o['finger1-3'+sd]=ax(ta,48*th)
        return o
    def step(s,GR,P,dt=1/24.,wind=(0,0,0),sub=2,floor=-9):
        caps=[]
        def cap(a,b,r): caps.append([*P[BI[a]],*P[BI[b]],r])
        cap('spine05','spine02',.125);cap('spine02','neck01',.135);cap('root','spine05',.135)
        for d in('.L','.R'): cap('upperleg01'+d,'lowerleg01'+d,.115);cap('lowerleg01'+d,'foot'+d,.105);cap('upperarm01'+d,'lowerarm01'+d,.06);cap('lowerarm01'+d,'wrist'+d,.05);cap('clavicle'+d,'upperarm01'+d,.085)
        cp=f32(caps);hb=BI['head'];hcw=P[hb]+GR[hb]@(s.hc-s.H[hb]);hcap=f32([[*(hcw+[0,.01,0]),*(hcw-[0,.03,0]),.098]])
        new=s.state is None
        if new: s.state=[]
        R_=GR[hb];T_=(s.htip-s.H[hb])@R_.T+P[hb];gr=np.array([0,-1.,0]);sag=(gr-R_@gr)*getattr(s,'sagk',7.5);s.clock=0. if new else s.clock+dt;ph=np.arange(len(T_))
        if new or np.abs(T_-s.hT0).max()>.9: s.hp=T_+sag/150;s.hv=T_*0;s.hT0=T_.copy()
        for k_ in range(6):
            tk=s.hT0+(T_-s.hT0)*(k_+1)/6;h_=dt/6;gst=.62+.38*np.sin(s.clock*9+ph*.7)+.25*np.sin(s.clock*17+ph*1.9);ac=(tk-s.hp)*150-s.hv*8.5+sag+np.array(wind)[None]*2.1*gst[:,None];s.hv=s.hv+ac*h_;s.hp=s.hp+s.hv*h_
        s.hT0=T_.copy();D_=(s.hp-T_)*s.hw[:,None];ln_=np.linalg.norm(D_,axis=1,keepdims=True)+1e-9;D_*=np.minimum(1,.62*s.hln[:,None]/ln_);s.hdisp=D_@R_
        wind=np.array(wind)*(1+(.45*math.sin(s.clock*7)+.25*math.sin(s.clock*13+1))*min(1,5/(1+np.linalg.norm(wind))))+np.array([math.sin(s.clock*5)*.6,0,math.cos(s.clock*4)*.4])*min(1,np.linalg.norm(wind)/2)
        for i,q in enumerate(s.cl):
            b=q['bone'];tg=(q['X0']-s.H[b])@GR[b].T+P[b];n=len(tg)
            if new: s.state.append([f32(tg.copy()),f32(tg.copy()),tg[:q['nu']].copy()])
            x,p0,last=s.state[i];pin=tg[:q['nu']]; 
            jump=np.linalg.norm(pin-last,axis=1).max()
            if jump>.9: x[:]=tg;p0[:]=tg;last=pin.copy()
            cc=np.concatenate([cp,hcap]) if s.k=='ren' or q['nu']!=3 else np.concatenate([cp,hcap])
            for k in range(sub):
                x[:q['nu']]=last+(pin-last)*(k+1)/sub;h=dt/sub;g=-9.8*q['grav']; gust=rng(len(ORDER)+i).rand(1)[0]
                L.cloth(n,p(x),p(p0),p(q['im']),len(q['lk']),p(np.ascontiguousarray(q['lk'],np.int32)),p(q['rest']),len(cc),p(f32(cc)),ctypes.c_float(h),ctypes.c_float(wind[0]),ctypes.c_float(g+wind[1]),ctypes.c_float(wind[2]),ctypes.c_float(.965),7,ctypes.c_float(floor))
            s.state[i][2]=pin.copy()
    def meshes(s,GR,P,t=0,sway=(0,0,0)):
        mats=s.b.skinmats(GR,P);out=[];hb=BI['head'];Rh=GR[hb];hx=lambda V:(V-s.H[hb])@Rh.T+P[hb]
        V0=skin(s.X,s.W,mats);V=s.S@V0;N=s.no(V);V1=V0
        for _ in range(5): V1=.4*V1+.6*(s.lp@V1)
        N=N+(N-s.no(s.S@V1))*1.5;N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;N=N*(1-s.headmask)+(s.nh@Rh.T)*s.headmask;out.append(Mesh(V,s.T,N,s.tm,s.tg,s.A,cull=2))
        out.append(Mesh(hx(s.Xe),s.Te,s.ne@Rh.T,s.m_face,s.Ge,s.Ae))
        if getattr(s,'wound',0):
            if not hasattr(s,'wnd'): s.make_wound()
            wx,ww,wt,wm=s.wnd;Vw=skin(wx,ww,mats);nn=np.tile(GR[BI['spine03']]@np.array([0,.1,1.]),(len(Vw),1));out.append(Mesh(Vw,wt,nn,wm,s.gid+7,cull=2,cast=0))
        kb=[max(0,1-(GR[BI['upperleg01'+d]][:,1]@GR[BI['lowerleg01'+d]][:,1])) for d in('.L','.R')]
        V=s.pS@skin(s.pX,s.pW,mats);N=s.pno(V);R0=np.asarray((s.pS@s.pX)[:,0]);kk=np.where(R0>0,kb[0],kb[1]);V=V+N*(s.pfold[:,0]*(1+.5*kk)+s.pfold[:,1]*np.minimum(1.6,kk*1.8))[:,None];out.append(Mesh(V,s.pT,s.pno(V),M.n[s.k+'pant'],s.gid+1,s.pA))
        V=s.fS@skin(s.fX,s.fW,mats);out.append(Mesh(V,s.fT,s.fno(V),M.n[s.k+'boot'],s.gid+2,s.fA))
        sv=s.tube_sash;V=skin(sv['X'],sv['W'],mats);out.append(Mesh(V,sv['T'],sv['no'](V),M.n[s.k+'sash'],s.gid+3))
        sw=np.array(sway)@Rh;ph=s.hS[:,1];w2=s.hS[:,0][:,None];hv=s.hV+w2*s.hdisp[ph.astype(int)]
        d_,i_=s.ftree.query(hv[:,:2]);z_=s.fpts[i_][:,2];on=(d_<.010)&(hv[:,2]>s.H[hb][2]+.01)&s.frn;hv[on,2]=np.maximum(hv[on,2],z_[on]+.004)   # never through the face
        e_=(hv-s.hc)/np.array([.088,.108,.100]);m_=np.linalg.norm(e_,axis=1);in_=(m_<1)&(hv[:,1]>s.hc[1]-.07);hv[in_]=s.hc+(hv[in_]-s.hc)/m_[in_][:,None];hm=M.n[s.k+'hair']
        out.append(Mesh(hx(hv),s.hT,s.hN@Rh.T,hm,s.hG,cull=2))
        for x in s.extra: V=skin(x['X'],x['W'],mats);out.append(Mesh(V,x['T'],x['no'](V),x['mat'],x['gid'],x.get('A'),cut=x.get('cut',0)))
        if s.state:
            for q,st in zip(s.cl,s.state):
                x=st[0];S,T,no=smooth_grid(q);V=S@x;N=no(V);out.append(Mesh(V,T,N,q['mat'],q['gid']))
        return out
def b_palm(s,sd):
    # in the rest pose the palms look down and in towards the thighs
    return np.array([-.8 if sd=='.L' else .8,-.55,0])
def b_head(n): return n in HEADB
HEADB={b for b in ORDER if b=='head' or b.startswith(('jaw','eye','levator','oculi','orbic','oris','risor','special','tempor','tongue'))}
def smooth_grid(q):
    if q['no'] is None:
        nu,nv=q['nu'],q['nv'];Q=np.array([(j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)]);S,Q1,_=catmull(nu*nv,Q);S2,Q2,_=catmull(S.shape[0],Q1);T=q2t(Q2);q['S']=S2@S;q['T2']=T;q['no']=NormalOp(T,q['S'].shape[0])
    return q['S'],q['T2'],q['no']
def band(b,y,k):
    """sash round the waist: rings that follow the trousers"""
    V=[];n=40;Wt=[];V0=b.V0;bd=np.array([g for g in range(len(V0))]);sel=np.unique(np.concatenate([f for f,g in zip(b.F,b.G) if g=='body']))
    for j,(dy,r) in enumerate([(-.052,.046),(-.046,.056),(-.018,.054),(-.012,.046),(-.006,.052),(.024,.044),(.030,.026)]):
        ring=sel[np.abs(V0[sel][:,1]-(y+dy))<.03];ring=ring[np.abs(V0[ring][:,0])<.24];c=V0[ring].mean(0)
        for i in range(n):
            a=i/n*6.2832;d=np.array([math.sin(a),0,math.cos(a)]);h=((V0[ring]-c)@d).max();V.append(np.array([c[0]+d[0]*(h+r)*.97,y+dy-.012*math.cos(a),c[2]+d[2]*(h+r)*.97]))
    V=np.array(V);T=[]
    for j in range(6):
        for i in range(n): a,b_=j*n+i,j*n+(i+1)%n;T+=[(a,b_,a+n),(b_,b_+n,a+n)]
    W=np.zeros((len(V),len(ORDER)),np.float32);W[:,BI['spine05']]=.5;W[:,BI['root']]=.5
    return dict(X=V,T=np.array(T),W=csr_matrix(W),no=NormalOp(np.array(T),len(V)))
def make_extra(s):
    """neck scarf for Ren, coat body and collar for Kuroha"""
    s.extra=[];b=s.b;H_=lambda n:b.H[BI[n]];nk=H_('neck01')
    if s.k=='ren':
        V=[];T=[];n,m=48,10;nv=0
        for L_,(dy,rx,rz,th,tilt) in enumerate([(-.034,.108,.096,.034,.10),(-.006,.096,.088,.030,-.13),(.016,.086,.080,.024,.05)]):
            g=rng(L_+2).rand(9)*6
            for i in range(n):
                a=i/n*6.2832;c=nk+np.array([math.sin(a)*rx,dy+.03+tilt*.12*math.sin(a+.5)-.026*math.cos(a),.022+math.cos(a)*rz]);d=np.array([math.sin(a),0,math.cos(a)]);tt=th*(1+.16*math.sin(3*a+g[0])+.10*math.sin(7*a+g[1]))
                for j in range(m): q=j/m*6.2832;V.append(c+d*math.cos(q)*tt*.8+np.array([0,1,0])*math.sin(q)*tt*(1+.12*math.sin(5*a+q*2+g[2])))
            for i in range(n):
                for j in range(m): a,b_,c_,d_=nv+i*m+j,nv+((i+1)%n)*m+j,nv+((i+1)%n)*m+(j+1)%m,nv+i*m+(j+1)%m;T.append((L_,a,d_,b_));T.append((L_,b_,d_,c_))
            nv+=n*m
        T=np.array(T);V=np.array(V);W=np.zeros((len(V),len(ORDER)),np.float32);W[:,BI['spine01']]=.65;W[:,BI['neck01']]=.35
        s.extra.append(dict(X=V,T=T[:,1:],W=csr_matrix(W),no=NormalOp(T[:,1:],len(V)),mat=M.n['renscarf'],gid=(s.gid+50+T[:,0]).astype(np.uint16)))
    else:
        V0=b.V0;u,Q=b.part(lambda g:g=='body');d=s.dom[u];X=V0[u];ok=np.array([n.startswith(('spine','clav','shoulder','breast','upperarm01','root','pelvis','neck01')) for n in d])&(X[:,1]>s.yw-.06);Q=Q[ok[Q].all(1)];uu,inv=np.unique(Q,return_inverse=True);Q=inv.reshape(Q.shape);u=u[uu];X=V0[u].copy();d=s.dom[u];lp=lap(len(u),Q);Xs=X.copy()
        for _ in range(8): Xs=.5*Xs+.5*(lp@Xs)
        n0=NormalOp(q2t(Q),len(u))(Xs);cut=np.full(len(u),-1.);fr=X[:,2]>H_('spine03')[2]+.02;w=np.interp(X[:,1],[s.yw-.06,s.yw+.1,nk[1]-.12,nk[1]+.02],[.105,.085,.075,.045]);cut=np.where(fr,(w-np.abs(X[:,0]))*18,cut);cut=np.maximum(cut,(X[:,1]-nk[1]-.03)*20)
        for sd in('.L','.R'): a,e=H_('upperarm01'+sd),H_('lowerarm01'+sd);t=((X-a)@(e-a))/((e-a)@(e-a));isa=np.array([n=='upperarm01'+sd or n=='shoulder01'+sd for n in d]);cut[isa]=np.maximum(cut[isa],(t[isa]-.16)*4)
        X=Xs+n0*.021;S,Q2,_=catmull(len(u),Q);T=q2t(Q2);W=S@csr_matrix(b.W[u]);A=np.zeros((S.shape[0],3))-1;A[:,2]=S@cut
        s.extra.append(dict(X=S@X,T=T,W=csr_matrix(W),no=NormalOp(T,S.shape[0]),mat=M.n['kurcoat'],gid=s.gid+50,A=A,cut=1))
        n,m=36,6;V=[]
        for i in range(n):
            u_=i/(n-1);a=math.radians(28+304*u_);ed=abs(u_-.5)*2
            for j in range(m): v=j/(m-1);r=1+.30*v+.22*v*ed**3;V.append(nk+np.array([math.sin(a)*.082*r,.012+.105*v*(1-.12*ed**6)-.035*math.cos(a)*(1-v*.3),.010+math.cos(a)*.080*r]))
        T=[]
        for i in range(n-1):
            for j in range(m-1): a,b_=i*m+j,(i+1)*m+j;T+=[(a,b_,a+1),(b_,b_+1,a+1)]
        W=np.zeros((len(V),len(ORDER)),np.float32);W[:,BI['spine01']]=.7;W[:,BI['neck01']]=.3;s.extra.append(dict(X=np.array(V),T=np.array(T),W=csr_matrix(W),no=NormalOp(np.array(T),len(V)),mat=M.n['kurcoat'],gid=s.gid+51))
