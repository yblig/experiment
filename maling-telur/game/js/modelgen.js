// Pembuat model organik: SDF smooth-union -> surface nets, plus bagian tajam (mata, tanduk, bulu).
// Tanpa Three.js, jadi bisa jalan di Web Worker.
const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
export const hex=h=>[lin((h>>16&255)/255),lin((h>>8&255)/255),lin((h&255)/255)];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const {sqrt,abs,max,min,sin,cos,PI,exp,floor,hypot}=Math;
const h3=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)};
function noise(x,y,z){const X=floor(x),Y=floor(y),Z=floor(z);let u=x-X,v=y-Y,w=z-Z;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 const l=(a,b,t)=>a+(b-a)*t;return l(l(l(h3(X,Y,Z),h3(X+1,Y,Z),u),l(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),l(l(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),l(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w)}
function cell(x,y,z){const X=floor(x),Y=floor(y),Z=floor(z);let m=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const a=X+i,b=Y+j,c=Z+k,dx=a+h3(a,b,c)-x,dy=b+h3(a+7,b,c)-y,dz=c+h3(a,b+9,c)-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d}return sqrt(m)}
function rotM([x,y,z]){const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);return[c*e,-c*f,d,a*f+b*e*d,a*e-b*f*d,-b*c,b*f-a*e*d,b*e+a*f*d,a*c]}
const mv=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[3]*p[0]+m[4]*p[1]+m[5]*p[2],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]];
const tmv=(m,x,y,z)=>[m[0]*x+m[3]*y+m[6]*z,m[1]*x+m[4]*y+m[7]*z,m[2]*x+m[5]*y+m[8]*z];
const nrm=v=>{const l=hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]},sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

export const LOD={k:1};
export class B{
 constructor(){this.P=[];this.bones=[{t:0,p:[0,0,0],f:0,a:0}];this.V=[];this.I=[];this.cb=0;this.pat=null}
 // tipe bone: 1 kaki, 2 sayap, 3 ekor, 4 kepala, 5 lengan, 6 gelombang, 7 tentakel, 8 muter
 bone(t,p,f=0,a=1){this.bones.push({t,p,f,a});return this.bones.length-1}
 use(b,fn){const o=this.cb;this.cb=b;fn();this.cb=o}
 _p(o,c,e){return Object.assign(o,{c:hex(c),k:.09,b:this.cb,m:[.72,0,0],pt:1},e||{})}
 ell(p,r,c,e){const q=this._p({t:0,p,r:typeof r=='number'?[r,r,r]:r},c,e);if(q.rot)q.M=rotM(q.rot);this.P.push(q);return this}
 cap(a,b,r1,r2,c,e){this.P.push(this._p({t:1,p:a,q:b,r1,r2,ba:sub(b,a),l2:0},c,e));const q=this.P[this.P.length-1];q.l2=q.ba[0]**2+q.ba[1]**2+q.ba[2]**2+1e-6;return this}
 chain(pts,r,c,e){for(let i=0;i<pts.length-1;i++)this.cap(pts[i],pts[i+1],typeof r=='function'?r(i/(pts.length-1)):r,typeof r=='function'?r((i+1)/(pts.length-1)):r,c,e);return this}
 _raw(v,n,idx,c,e={}){const o=this.V.length,m=e.m||[.4,0,0],cc=Array.isArray(c)?null:hex(c);for(let i=0;i<v.length;i++)this.V.push({p:v[i],n:n[i],c:cc||c[i],b:e.b??this.cb,w:e.w??1,m});for(const i of idx)this.I.push(o+i)}
 // bagian tajam
 ball(p,r,c,e={}){const R=typeof r=='number'?[r,r,r]:r,M=e.rot?rotM(e.rot):null,U=LOD.k<1?Math.max(6,Math.round((e.s||12)*LOD.k)):e.s||12,W=LOD.k<1?Math.max(4,Math.round((e.h||8)*LOD.k)):e.h||8,v=[],n=[],I=[];
  for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){const a=i/U*2*PI,b=j/W*PI,d=[sin(b)*cos(a),cos(b),sin(b)*sin(a)];let q=[d[0]*R[0],d[1]*R[1],d[2]*R[2]],k=nrm([d[0]/R[0],d[1]/R[1],d[2]/R[2]]);if(M){q=mv(M,q);k=mv(M,k)}v.push(add(p,q));n.push(k)}
  for(let j=0;j<W;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;I.push(a,a+1,b,b,a+1,b+1)}this._raw(v,n,I,c,e);return this}
 tube(pts,r,c,e={}){const S=LOD.k<1?Math.max(4,Math.round((e.s||8)*LOD.k)):e.s||8,n=pts.length,v=[],N=[],I=[],R=typeof r=='function'?r:t=>r*(1-t);let up=[0,1,.13],cs=e.c2?[]:null,c1=hex(c),c2=e.c2&&hex(e.c2);
  for(let i=0;i<n;i++){const T=nrm(sub(pts[min(n-1,i+1)],pts[max(0,i-1)]));let X=nrm(cross(T,abs(T[1])>.95?[1,0,.1]:up)),Y=cross(X,T);const t=i/(n-1),rr=max(R(t),.0008);
   for(let j=0;j<=S;j++){const a=j/S*2*PI,d=add(mul(X,cos(a)),mul(Y,sin(a)));v.push(add(pts[i],mul(d,rr)));N.push(d);if(cs)cs.push(mix(c1,c2,e.band?(floor(t*e.band)%2):t))}}
  for(let i=0;i<n-1;i++)for(let j=0;j<S;j++){const a=i*(S+1)+j,b=a+S+1;I.push(a,b,a+1,b,b+1,a+1)}this._raw(v,N,I,cs||c,e);return this}
 cone(a,b,r,c,e){return this.tube([a,add(a,mul(sub(b,a),.5)),b],t=>r*(1-t)+.002,c,e)}
 horn(a,d,len,bend,r,c,e={}){const pts=[];let p=a,D=nrm(d);const n=e.n||8;for(let i=0;i<=n;i++){pts.push(p);p=add(p,mul(D,len/n));D=nrm(add(D,mul(bend,1/n)))}return this.tube(pts,t=>r*(1-t*.96),c,e)}
 // lembaran dua sisi (sirip, selaput)
 sheet(pts,c,e={}){const v=[],n=[],I=[],cs=[],c1=hex(c),c2=hex(e.c2??c),th=e.th??.012;const k=nrm(cross(sub(pts[1],pts[0]),sub(pts[pts.length-1],pts[0])));
  for(const s of[1,-1]){const o=v.length;pts.forEach((p,i)=>{v.push(add(p,mul(k,s*th*(i?0.3:1))));n.push(mul(k,s));cs.push(i?c2:c1)});for(let i=1;i<pts.length-1;i++)s>0?I.push(o,o+i,o+i+1):I.push(o,o+i+1,o+i)}
  this._raw(v,n,I,cs,e);return this}
 feather(p,dir,len,w,c,e={}){const d=nrm(dir),mid=add(p,mul(d,len*.5));const yaw=Math.atan2(d[0],d[2]),pit=-Math.asin(max(-1,min(1,d[1])));
  const cy=cos(yaw),sy=sin(yaw),cx=cos(pit),sx=sin(pit),M=[cy,sy*sx,sy*cx,0,cx,-sx,-sy,cy*sx,cy*cx];const S=LOD.k<1?4:8,J=LOD.k<1?3:6,v=[],n=[],I=[],cs=[],c1=hex(c),c2=hex(e.tip??c);
  for(let j=0;j<=J;j++){const t=j/J,ww=w*1.45*sin(PI*min(1,t*.86+.1))*(t>.95?.35:1);for(let i=0;i<=S;i++){const a=i/S*2*PI;v.push(add(mid,mv(M,[cos(a)*ww,sin(a)*w*.16+(e.up||0)*t*t*len*.2,(t-.5)*len])));n.push(mv(M,nrm([cos(a)*.25,sin(a),0])));cs.push(mix(c1,c2,t*t))}}
  for(let j=0;j<J;j++)for(let i=0;i<S;i++){const a=j*(S+1)+i,b=a+S+1;I.push(a,a+1,b,b,a+1,b+1)}this._raw(v,n,I,cs,e);return this}
 crystal(p,d,len,r,c,e={}){const D=nrm(d),X=nrm(cross(D,abs(D[1])>.9?[1,0,0]:[0,1,0])),Y=cross(D,X),v=[],n=[],I=[],S=6;for(let j=0;j<S;j++){const a=j/S*2*PI,b=(j+1)/S*2*PI,q=(t,h,s)=>add(add(p,mul(D,h)),add(mul(X,cos(t)*r*s),mul(Y,sin(t)*r*s)));const N=nrm(add(mul(X,cos((a+b)/2)),mul(Y,sin((a+b)/2)))),o=v.length;
   v.push(q(a,0,.8),q(b,0,.8),q(b,len*.7,1),q(a,len*.7,1),add(p,mul(D,len)));n.push(N,N,N,N,nrm(add(N,D)));I.push(o,o+1,o+2,o,o+2,o+3,o+3,o+2,o+4)}this._raw(v,n,I,c,{m:[.12,.1,e.g??.6],...e});return this}
 ring(p,R,r,c,e={}){const v=[],n=[],I=[],U=e.u||32,W=8,M=e.rot?rotM(e.rot):null;for(let i=0;i<=U;i++)for(let j=0;j<=W;j++){const a=i/U*2*PI,b=j/W*2*PI,d=[cos(a)*cos(b),sin(b),sin(a)*cos(b)];let q=[cos(a)*R+d[0]*r,d[1]*r,sin(a)*R+d[2]*r],k=d;if(M){q=mv(M,q);k=mv(M,k)}v.push(add(p,q));n.push(k)}
  for(let i=0;i<U;i++)for(let j=0;j<W;j++){const a=i*(W+1)+j,b=a+W+1;I.push(a,a+1,b,b,a+1,b+1)}this._raw(v,n,I,c,e);return this}
 box(p,s,c,e={}){const v=[],n=[],I=[],M=e.rot?rotM(e.rot):null,[a,b,d]=s.map(q=>q/2);for(const[N,U,W]of[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]]){const o=v.length;for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let q=[(N[0]+U[0]*i+W[0]*j)*a,(N[1]+U[1]*i+W[1]*j)*b,(N[2]+U[2]*i+W[2]*j)*d],k=N;if(M){q=mv(M,q);k=mv(M,k)}v.push(add(p,q));n.push(k)}I.push(o,o+1,o+2,o,o+2,o+3)}this._raw(v,n,I,c,e);return this}
 eye(p,r,iris=0x3a2415,e={}){const v0=this.V.length;this._eye(p,r,iris,e);if(this.bones[this.cb].t===4)for(let i=v0;i<this.V.length;i++)this.V[i].ey=p[1];return this}
 _eye(p,r,iris,e){const s=e.dir||[Math.sign(p[0])*.45,.05,1],d=nrm(s);
  if(e.glow){this.ball(p,[r,r*(e.sq||.75),r],iris,{m:[.2,0,2.2],s:14,h:10});this.ball(add(p,mul(d,r*.72)),[r*.2,r*.6,r*.35],0x120500,{m:[.2,0,0]});}
  else{if(e.white)this.ball(p,r,0xffffff,{m:[.15,0,.04],s:16,h:12});else this.ball(p,r,0x0b0909,{m:[.08,0,0],s:16,h:12});
   this.ball(add(p,mul(d,r*.3)),r*.78,iris,{m:[.1,0,.12],s:14,h:10});this.ball(add(p,mul(d,r*.47)),r*.62,0x050404,{m:[.05,0,0],s:14,h:10});
   this.ball(add(p,add(mul(d,r*.92),[r*.22,r*.4,0])),r*.27,0xffffff,{m:[.1,0,1.1],s:8,h:6});this.ball(add(p,add(mul(d,r*.97),[-r*.28,-r*.28,0])),r*.13,0xffffff,{m:[.1,0,.8],s:6,h:5});}
  if(e.brow){const t=Math.sign(p[0]);this.tube([add(p,[t*r*1.15,r*1.35,r*.35]),add(p,[0,r*1.1,r*.85]),add(p,[-t*r*1.05,r*.55,r*.95])],()=>r*.3,e.brow,{m:[.7,0,0]})}
  return this}
 field(x,y,z,wantC){let d=1e9;const P=this.P,D=this._d;for(let i=0;i<P.length;i++){const q=P[i];let e;
   if(q.t===0){let a=x-q.p[0],b=y-q.p[1],c=z-q.p[2];if(q.M){const t=tmv(q.M,a,b,c);a=t[0];b=t[1];c=t[2]}const r=q.r,u=a/r[0],v=b/r[1],w=c/r[2],k0=sqrt(u*u+v*v+w*w);if(k0<1e-4)e=-min(r[0],r[1],r[2]);else{const u1=u/r[0],v1=v/r[1],w1=w/r[2];e=k0*(k0-1)/sqrt(u1*u1+v1*v1+w1*w1)}}
   else{const a=x-q.p[0],b=y-q.p[1],c=z-q.p[2],h=max(0,min(1,(a*q.ba[0]+b*q.ba[1]+c*q.ba[2])/q.l2)),u=a-q.ba[0]*h,v=b-q.ba[1]*h,w=c-q.ba[2]*h;e=sqrt(u*u+v*v+w*w)-(q.r1+(q.r2-q.r1)*h)}
   if(wantC)D[i]=e;const k=q.k,g=k-abs(d-e);d=min(d,e)-(g>0&&i?g*g/k*.25:0)}return d}
 build(res=40,opt={}){this._d=new Float32Array(this.P.length);const out={v:[],i:[]};
  if(this.P.length){let lo=[9,9,9],hi=[-9,-9,-9];for(const q of this.P){const s=(p,r)=>{for(let a=0;a<3;a++){lo[a]=min(lo[a],p[a]-r);hi[a]=max(hi[a],p[a]+r)}};if(q.t===0){if(q.M)s(q.p,max(...q.r));else for(let a=0;a<3;a++){lo[a]=min(lo[a],q.p[a]-q.r[a]);hi[a]=max(hi[a],q.p[a]+q.r[a])}}else{s(q.p,q.r1);s(q.q,q.r2)}}
   const ext=max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),h=ext/res;for(const q of this.P){if(q.t===0)q.r=q.r.map(r=>max(r,h*.8));else{q.r1=max(q.r1,h*.82);q.r2=max(q.r2,h*.82)}}lo=lo.map(v=>v-h*2);const nx=Math.ceil((hi[0]-lo[0])/h)+3,ny=Math.ceil((hi[1]-lo[1])/h)+3,nz=Math.ceil((hi[2]-lo[2])/h)+3;
   const F=new Float32Array(nx*ny*nz).fill(9),id=(x,y,z)=>x+nx*(y+ny*z),S=4,lim=h*S*.87+.06;
   for(let z=0;z<nz;z+=S)for(let y=0;y<ny;y+=S)for(let x=0;x<nx;x+=S){const cx=lo[0]+(x+S/2-.5)*h,cy=lo[1]+(y+S/2-.5)*h,cz=lo[2]+(z+S/2-.5)*h,d=this.field(cx,cy,cz),far=abs(d)>lim*1.25;
    for(let k=z;k<min(z+S,nz);k++)for(let j=y;j<min(y+S,ny);j++)for(let i=x;i<min(x+S,nx);i++)F[id(i,j,k)]=far?d:this.field(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h)}
   const vi=new Int32Array(nx*ny*nz).fill(-1),e=h*.35;
   for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let mask=0;const g=[];for(let c=0;c<8;c++){const f=F[id(x+(c&1),y+(c>>1&1),z+(c>>2&1))];g.push(f);if(f<0)mask|=1<<c}if(mask===0||mask===255)continue;
    let sx=0,sy=0,sz=0,n=0;for(let a=0;a<8;a++)for(const b of[1,2,4]){if(a&b)continue;const f0=g[a],f1=g[a|b];if((f0<0)===(f1<0))continue;const t=f0/(f0-f1);sx+=(a&1)+(b===1?t:0);sy+=(a>>1&1)+(b===2?t:0);sz+=(a>>2&1)+(b===4?t:0);n++}
    let p=[lo[0]+(x+sx/n)*h,lo[1]+(y+sy/n)*h,lo[2]+(z+sz/n)*h],N;
    for(let it=0;it<2;it++){N=nrm([this.field(p[0]+e,p[1],p[2])-this.field(p[0]-e,p[1],p[2]),this.field(p[0],p[1]+e,p[2])-this.field(p[0],p[1]-e,p[2]),this.field(p[0],p[1],p[2]+e)-this.field(p[0],p[1],p[2]-e)]);if(!it){const d=this.field(p[0],p[1],p[2]);p=sub(p,mul(N,max(-h*.6,min(h*.6,d))))}}
    let ao=0;for(let s=1;s<5;s++){const q=s*ext*.028;ao+=max(0,q-this.field(p[0]+N[0]*q,p[1]+N[1]*q,p[2]+N[2]*q))/q*.3/s}ao=max(.34,1-ao);
    this.field(p[0],p[1],p[2],1);const D=this._d;let dm=9;for(const d of D)dm=min(dm,d);let W=0,c=[0,0,0],m=[0,0,0],pw=0;const bd={};let d0=9;
    this.P.forEach((q,i)=>{const w=exp(-(D[i]-dm)/.012);W+=w;for(let a=0;a<3;a++){c[a]+=q.c[a]*w;m[a]+=q.m[a]*w}pw+=q.pt*w;if(q.b===0)d0=min(d0,D[i]);else bd[q.b]=min(bd[q.b]??9,D[i])});c=mul(c,1/W);m=mul(m,1/W);pw/=W;
    const pt=this.pat;if(pt&&pw>.3){let s=0;const C=hex(pt.c),f=pt.f||6;if(pt.t==='stripe'){const q=sin((p[2]*(pt.z??1)+p[1]*.35)*f*3+noise(p[0]*5,p[1]*5,p[2]*5)*3.2);s=max(0,min(1,(q-.25)*4))*max(0,min(1,N[1]*.9+.85))}
     else if(pt.t==='spot'){s=max(0,min(1,(.42-cell(p[0]*f,p[1]*f,p[2]*f))*12))}else if(pt.t==='ros'){const q=cell(p[0]*f,p[1]*f,p[2]*f);s=max(0,min(1,(.2-abs(q-.36))*9))}
     else if(pt.t==='patch'){s=max(0,min(1,(noise(p[0]*f*.5+pt.c%7,p[1]*f*.5,p[2]*f*.5)-.52)*14))}else if(pt.t==='back'){s=max(0,min(1,(N[1]-.1)*2.2+(noise(p[0]*9,p[1]*9,p[2]*9)-.5)))}
     c=mix(c,C,s*pw*(pt.a??1));if(pt.e)m[2]+=s*pt.e*pw}
    c=mul(c,(.94+.12*noise(p[0]*14,p[1]*14,p[2]*14)));
    let b=0,bw=0;for(const q in bd){const w=max(0,min(1,.5+(d0-bd[q])/.16));if(bd[q]<(b?bd[b]:9)){b=+q;bw=w}}
    vi[id(x,y,z)]=out.v.length;out.v.push({p,n:N,c,b,w:bw,m,ao})}
   for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const a=F[id(x,y,z)]<0;const Q=(p,q,r,s,f)=>{if(p<0||q<0||r<0||s<0)return;f?out.i.push(p,q,r,p,r,s):out.i.push(p,r,q,p,s,r)};
    if(a!==F[id(x+1,y,z)]<0)Q(vi[id(x,y-1,z-1)],vi[id(x,y,z-1)],vi[id(x,y,z)],vi[id(x,y-1,z)],a);
    if(a!==F[id(x,y+1,z)]<0)Q(vi[id(x-1,y,z-1)],vi[id(x-1,y,z)],vi[id(x,y,z)],vi[id(x,y,z-1)],a);
    if(a!==F[id(x,y,z+1)]<0)Q(vi[id(x-1,y-1,z)],vi[id(x,y-1,z)],vi[id(x,y,z)],vi[id(x-1,y,z)],a)}}
  const o=out.v.length;for(const v of this.V)out.v.push({...v,ao:v.ao??1});for(const i of this.I)out.i.push(i+o);
  const n=out.v.length,g={pos:new Float32Array(n*3),nor:new Float32Array(n*3),col:new Float32Array(n*3),piv:new Float32Array(n*3),ani:new Float32Array(n*4),mat:new Float32Array(n*4),idx:new Uint32Array(out.i)};
  let ly=9,hy=-9,mr=0,lz=9,hz=-9;for(const v of out.v){ly=min(ly,v.p[1]);hy=max(hy,v.p[1]);lz=min(lz,v.p[2]);hz=max(hz,v.p[2]);mr=max(mr,abs(v.p[0]))}
  const sc=opt.raw?1:(opt.size||1)/max(hy-ly,(hz-lz)*.62,mr*1.3),oy=opt.raw?0:-ly+(opt.hover||0);
  out.v.forEach((v,i)=>{const b=this.bones[v.b];g.pos.set([v.p[0]*sc,(v.p[1]+oy)*sc,v.p[2]*sc],i*3);g.nor.set(v.n,i*3);g.col.set(v.c,i*3);g.piv.set([b.p[0]*sc,(b.p[1]+oy)*sc,b.p[2]*sc],i*3);g.ani.set(v.ey!=null&&b.t===4?[9,(v.ey+oy)*sc,b.f,sc]:[b.t,v.w*b.a,b.f,sc],i*4);g.mat.set([...v.m,v.ao],i*4)});
  g.h=(hy+oy)*sc;g.r=max(mr,(hz-lz)/2)*sc;return g}
}
export {noise as noise3,cell as cell3};
const S2=f=>{f(1);f(-1)};
const G=(e,r=.4)=>({m:[r,0,e]});
function wings(b,p,o){const c=o.c,c2=o.c2??c,s=o.s||1;S2(k=>{const B0=b.bone(2,[p[0]*k,p[1],p[2]],0,k);b.use(B0,()=>{
  if(o.t==='bat'){const root=[p[0]*k,p[1],p[2]],el=[root[0]+k*.42*s,root[1]+.4*s,root[2]-.05*s],tips=[[1.15,.55,-.05],[1.1,.12,-.3],[.82,-.12,-.5],[.45,-.18,-.55]].map(t=>[root[0]+k*t[0]*s,root[1]+t[1]*s,root[2]+t[2]*s]);
   b.tube([root,el],t=>.05*s*(1-.3*t),c,{m:[.6,0,0]});tips.forEach(t=>b.tube([el,[(el[0]+t[0])/2,(el[1]+t[1])/2+.05*s,(el[2]+t[2])/2],t],q=>.03*s*(1-q*.8),c,{m:[.6,0,0]}));
   for(let i=0;i<3;i++){const m=[(tips[i][0]+tips[i+1][0])/2*.92+el[0]*.08,(tips[i][1]+tips[i+1][1])/2*.92+el[1]*.08,(tips[i][2]+tips[i+1][2])/2*.92+el[2]*.08];b.sheet([el,tips[i],m,tips[i+1]],c2,{m:[.55,0,o.e||0],c2:o.tip??c2})}
   b.sheet([el,tips[3],[root[0]+k*.1*s,root[1]-.12*s,root[2]-.42*s],root],c2,{m:[.55,0,o.e||0]});b.cone(el,[el[0]+k*.03*s,el[1]+.14*s,el[2]+.04*s],.03*s,0xf3e6c8)}
  else{const n=o.n||9;for(let i=0;i<n;i++){const t=i/(n-1),a=.62-t*1.35;b.feather([(p[0]+t*.0)*k+k*(.32-t*.28)*s,p[1]+(.16-t*.12)*s,p[2]-t*.1*s],[k*cos(a)*1.0,sin(a)*.75+.12,-.35-t*.55],(1.02-t*.5)*s,.1*s,c,{tip:o.tip??c2,m:[.55,o.me||0,o.e||0]})}
   for(let i=0;i<7;i++){const t=i/6,a=.55-t*1.1;b.feather([p[0]*k+k*(.2-t*.14)*s,p[1]+(.15-t*.1)*s,p[2]+.03*s],[k*cos(a),sin(a)*.7+.15,-.25-t*.4],(.56-t*.18)*s,.085*s,c2,{tip:c2,m:[.55,o.me||0,(o.e||0)*.6]})}
   b.tube([[p[0]*k,p[1],p[2]+.03],[p[0]*k+k*.2*s,p[1]+.17*s,p[2]+.04],[p[0]*k+k*.42*s,p[1]+.24*s,p[2]-.02]],t=>.06*s*(1-.5*t),c2,{m:[.6,0,0]})}})})}
function face(b,hp,hr,o){const er=(o.er||.24)*hr,ex=(o.ex??.52)*hr,ey=(o.ey??.12)*hr,ez=(o.ez??.76)*hr;S2(k=>b.eye([hp[0]+ex*k,hp[1]+ey,hp[2]+ez],er,o.iris??0x5b3a1e,{dir:[k*.5,.04,1],glow:o.glow,brow:o.brow,white:o.white}));
 if(o.blush)S2(k=>b.ball([hp[0]+hr*.72*k,hp[1]-hr*.22,hp[2]+hr*.62],[hr*.13,hr*.08,hr*.05],0xff8fa0,{rot:[0,k*.8,0],m:[.8,0,.05]}))}
function ears(b,hp,hr,o){const c=o.c1,i=o.inner??0xf0a9a0,H=(x,y,z)=>[hp[0]+x*hr,hp[1]+y*hr,hp[2]+z*hr];S2(k=>{switch(o.ear){
 case'round':b.ell(H(.66*k,.72,-.05),[hr*.3,hr*.3,hr*.14],c,{k:.04});b.ball(H(.67*k,.73,.06),[hr*.19,hr*.2,hr*.06],i,{m:[.8,0,0]});break;
 case'long':b.cap(H(.3*k,.7,-.1),H(.5*k,2.0,-.28),hr*.2,hr*.17,c,{k:.05});b.ball(H(.44*k,1.42,-.02),[hr*.1,hr*.52,hr*.05],i,{rot:[-.13,0,-.15*k],m:[.8,0,0]});break;
 case'point':b.cap(H(.52*k,.62,-.05),H(.76*k,1.28,-.12),hr*.25,hr*.05,c,{k:.05});b.ball(H(.64*k,.92,.08),[hr*.11,hr*.25,hr*.05],i,{rot:[0,0,-.33*k],m:[.8,0,0]});break;
 case'big':b.cap(H(.55*k,.5,-.05),H(1.05*k,1.65,-.15),hr*.34,hr*.06,c,{k:.05});b.ball(H(.82*k,1.05,.09),[hr*.17,hr*.45,hr*.06],i,{rot:[0,0,-.42*k],m:[.8,0,0]});break;
 case'flop':b.cap(H(.7*k,.5,-.05),H(1.12*k,-.35,.02),hr*.2,hr*.24,o.c3??c,{k:.05});break;
 case'side':b.cap(H(.8*k,.42,-.05),H(1.42*k,.5,-.15),hr*.17,hr*.08,c,{k:.05});break;
 case'ele':b.ell(H(1.25*k,.15,-.25),[hr*.75,hr*.85,hr*.1],c,{k:.04,rot:[0,-.5*k,0]});b.ball(H(1.27*k,.13,-.13),[hr*.55,hr*.62,hr*.05],i,{rot:[0,-.5*k,0],m:[.8,0,0]});break}})}
function horns(b,hp,hr,o){const c=o.hc??0xe9dcc0,e={m:[.35,o.hm||0,o.he||0],c2:o.hc2,band:o.hb,s:9},H=(x,y,z)=>[hp[0]+x*hr,hp[1]+y*hr,hp[2]+z*hr],s=(o.hs||1)*hr;
 switch(o.horn){
 case'antler':S2(k=>{const a=H(.35*k,.8,-.1);const tip=[];b.tube([a,H(.62*k,1.4,-.25),H(1.0*k,1.95,-.3),H(1.05*k,2.6,-.1)],t=>.1*s*(1-.75*t),c,e);b.cone(H(.6*k,1.35,-.25),H(.35*k,1.95,.2),.07*s,c,e);b.cone(H(.95*k,1.85,-.3),H(1.55*k,2.25,-.15),.065*s,c,e);b.cone(H(1.03*k,2.2,-.2),H(.65*k,2.65,.1),.055*s,c,e)});break;
 case'bull':S2(k=>b.horn(H(.6*k,.65,0),[k,.25,.1],1.25*s,[-k*.6,1.9,.5],.2*s,c,e));break;
 case'dragon':S2(k=>b.horn(H(.42*k,.72,-.2),[k*.35,.75,-.7],1.45*s,[0,.5,-.9],.19*s,c,e));break;
 case'ram':S2(k=>{const p=[];for(let i=0;i<=16;i++){const a=i/16*5.2;p.push(H(.65*k+k*i*.035,.55+sin(a+.8)*.5-.25,-.15-cos(a+.8)*.5+.2))}b.tube(p,t=>.2*s*(1-t*.8),c,{...e,band:16,c2:o.hc2??0xb59f78})});break;
 case'uni':b.tube(Array.from({length:12},(_,i)=>H(0,.8+i*.13,.55+i*.075)),t=>.15*s*(1-t*.97),c,{...e,band:11,c2:o.hc2??0xffffff});break;
 case'nose':b.horn(H(0,.05,1.25),[0,1,.45],1.0*s,[0,.3,-.6],.2*s,c,e);break;
 case'trike':S2(k=>b.horn(H(.42*k,.62,.45),[k*.12,.5,1],1.35*s,[0,.6,0],.16*s,c,e));b.horn(H(0,.1,1.25),[0,1,.6],.55*s,[0,.2,0],.14*s,c,e);break;
 case'devil':S2(k=>b.horn(H(.45*k,.75,.05),[k*.55,1,0],.95*s,[-k*1.1,.4,0],.17*s,c,e));break}}
function spikes(b,pts,o){pts.forEach((p,i)=>{const t=i/(pts.length-1||1),s=(o.s||.16)*(.55+.9*sin(PI*(.15+t*.75)));if(o.t==='plate')b.sheet([[p[0],p[1]-.05,p[2]],[p[0]+(i%2?.05:-.05),p[1]+s*.7,p[2]+s*.62],[p[0]+(i%2?.07:-.07),p[1]+s*1.7,p[2]-s*.12],[p[0]+(i%2?.05:-.05),p[1]+s*.65,p[2]-s*.72]],o.c,{c2:o.c2??o.c,th:.035,m:[.5,0,o.e||0]});
  else if(o.t==='crystal')b.crystal(p,[(i%2?.3:-.3),1,-.25],s*1.9,s*.34,o.c,{g:o.e??.7});else b.cone(p,[p[0],p[1]+s*1.35,p[2]-s*.75],s*.38,o.c,{c2:o.c2,m:[.45,0,o.e||0]})})}
function halo(b,p,r,c=0xffe27a){const k=b.bone(8,p,0,1);b.use(k,()=>{b.ring(p,r,r*.1,c,{m:[.2,.6,1.5],u:40});for(let i=0;i<8;i++){const a=i/8*2*PI;b.crystal([p[0]+cos(a)*r,p[1],p[2]+sin(a)*r],[cos(a),0,sin(a)],r*.35,r*.06,c,{g:1.4})}})}

function quad(b,o){o={L:.95,w:.29,h:.42,leg:.1,hr:.32,nk:[.34,.26],sn:.13,snr:.17,ear:'round',tail:'short',c1:0xc98d52,c2:0xf6e3c5,...o};const{L,w,h,leg,hr,c1,c2}=o,c3=o.c3??c1,by=h+w*.75,k=.12;b.pat=o.pat||null;const mt=o.mt||[.75,0,0],E={k,m:mt};
 b.ell([0,by+.01,L*.24],[w*.98,w*1.02,L*.33],c1,E).ell([0,by-.01,-L*.22],[w*(o.rump||1),w*(o.rump||1),L*.34],c1,E);b.ell([0,by-w*.42,L*.02],[w*.7,w*.66,L*.42],c2,{k:.06,pt:0,m:mt});if(o.hump)b.ell([0,by+w*.95,-L*.02],[w*.55,w*.75,L*.22],c1,E);
 if(o.wool)for(let i=0;i<26;i++){const a=i*2.4,t=(i/25-.5)*2;b.ell([cos(a)*w*.85,by+sin(a)*w*.75+w*.1,t*L*.5],w*(.42+.12*(i%3)),o.wool,{k:.05,m:[.95,0,o.we||0],pt:0})}
 [[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([sx,sz])=>{const x=w*.62*sx,z=L*.31*sz,B0=b.bone(1,[x,h+.03,z],sx*sz>0?0:PI,1);b.use(B0,()=>{b.cap([x,h+w*.12,z],[x*1.03,leg*.9,z+.01],leg*(o.th||1.35),leg*.86,o.sock?mixh(c1,c1,0):c1,{k:.08,m:mt});if(o.sock)b.cap([x*1.03,h*.42,z+.01],[x*1.03,leg*.8,z+.01],leg*.95,leg*.92,o.sock,{k:.02,pt:0,m:mt});
   if(o.hoof)b.ell([x*1.03,leg*.45,z+.015],[leg*1.02,leg*.55,leg*1.1],o.hoof,{k:.015,pt:0,m:[.4,0,o.hoofe||0]});else{b.ell([x*1.03,leg*.62,z+leg*.45],[leg*1.1,leg*.66,leg*1.35],o.paw??o.sock??c1,{k:.04,pt:0,m:mt});for(let t=-1;t<2;t++)b.ball([x*1.03+t*leg*.55,leg*.42,z+leg*1.65],[leg*.17,leg*.19,leg*.28],o.claw??0x4a3a30,{m:[.3,0,o.clawe||0],s:7,h:5})}})});
 const heads=o.heads||1;for(let q=0;q<heads;q++){const ox=heads>1?(q-1)*hr*1.45:0,oy=heads>1&&q!==1?-hr*.32:0,hp=[ox,by+o.nk[0]+oy,L*.33+o.nk[1]-(q!==1&&heads>1?.06:0)],B1=b.bone(4,[ox*.4,by+w*.2,L*.36],q*1.3,1);b.use(B1,()=>{
  b.cap([ox*.4,by+w*.12,L*.33],[hp[0],hp[1]-hr*.15,hp[2]-hr*.18],o.nr||hr*.7,(o.nr||hr*.7)*.88,c1,{k:.12,m:mt});if(o.bib)b.cap([ox*.4,by-w*.1,L*.42],[hp[0],hp[1]-hr*.5,hp[2]],hr*.52,hr*.42,o.bib,{k:.07,pt:0,m:mt});
  b.ell(hp,[hr*(o.hw||1),hr*(o.hh||.92),hr*.98],c1,{k:.08,m:mt});if(o.cheek!==0)S2(s=>b.ell([hp[0]+hr*.5*s,hp[1]-hr*.32,hp[2]+hr*.42],hr*.42,o.cheek??c2,{k:.05,pt:0,m:mt}));
  const sn=o.sn,sr=o.snr,sz=hp[2]+hr*.72+sn*.55,sy=hp[1]-hr*(o.sy??.26);b.ell([hp[0],sy,sz],[sr,sr*(o.sh||.76),sn+sr*.55],o.snc??c2,{k:.06,pt:0,m:mt});if(o.nose!==0)b.ball([hp[0],sy+sr*.42,sz+sn+sr*.36],[sr*.36,sr*.27,sr*.24],o.nose??0x2a1c1c,{m:[.15,0,0],s:12,h:8});
  if(o.trunk){const B2=b.bone(7,[hp[0],sy,sz],0,.6);b.use(B2,()=>b.chain([[0,sy+.02,sz-.02],[0,sy-.12,sz+.2],[0,sy-.36,sz+.27],[0,sy-.52,sz+.36],[0,sy-.5,sz+.5]],t=>sr*(.95-t*.5),c1,{k:.05,m:mt}));}
  else S2(s=>b.tube([[hp[0],sy-sr*.18,sz+sn+sr*.5],[hp[0]+s*sr*.35,sy-sr*.36,sz+sn+sr*.36],[hp[0]+s*sr*.68,sy-sr*.24,sz+sn*.6+sr*.1]],()=>.009,0x2a1816,{m:[.8,0,0],s:5}));
  if(o.tusk)S2(s=>b.horn([hp[0]+s*sr*.75,sy-sr*.25,sz+sn*.3],[s*.35,o.tuskd??-.35,1],o.tusk,[-s*.4,1.6,.2],.045+o.tusk*.035,0xfff4dc,{m:[.25,0,o.he||0],s:8}));
  if(o.fang)S2(s=>b.cone([hp[0]+s*sr*.45,sy-sr*.25,sz+sn+sr*.2],[hp[0]+s*sr*.42,sy-sr*.25-o.fang,sz+sn+sr*.28],.03,0xffffff,{m:[.2,0,0]}));
  if(o.mask)S2(s=>b.ell([hp[0]+hr*.48*s,hp[1]+hr*.08,hp[2]+hr*.62],[hr*.36,hr*.32,hr*.3],o.mask,{k:.03,pt:0,rot:[0,0,-s*.5],m:mt}));
  if(o.blaze)b.ell([hp[0],hp[1]+hr*.4,hp[2]+hr*.62],[hr*.17,hr*.5,hr*.3],o.blaze,{k:.03,pt:0,m:mt});
  face(b,hp,hr,o);ears(b,hp,hr,o);horns(b,hp,hr,o);if(o.wh)S2(s=>{for(let i=-1;i<2;i++)b.tube([[hp[0]+s*sr*.7,sy+i*.012,sz+sn*.6],[hp[0]+s*(sr+.28),sy+i*.055-.01,sz+sn*.4]],()=>.0045,0xffffff,{m:[.5,0,.1],s:4})});
  if(o.mane){for(let r=0;r<2;r++)for(let i=0;i<17;i++){const a=i/17*2*PI+r*.18,R=hr*(1.0+r*.08);b.feather([hp[0]+cos(a)*R*.82,hp[1]+sin(a)*R*.82,hp[2]-hr*(.02+r*.32)],[cos(a),sin(a),-.45-r*.35],hr*(.95+.25*(i%2)),hr*.24,r?o.mane2??o.mane:o.mane,{tip:o.manet??o.mane2??o.mane,m:[.8,0,o.me||0]})}}
  if(o.crest)for(let i=0;i<9;i++){const t=i/8;b.feather([hp[0],hp[1]+hr*(.95-t*1.0),hp[2]-hr*(.1+t*.85)],[(i%2?.25:-.25),.9-t*.4,-1],hr*(1.15-.25*t),hr*.2,o.crest,{tip:o.crest2??o.crest,m:[.7,0,o.ce||0]})}
  if(o.frill){for(let i=0;i<13;i++){const a=-.35+i/12*(PI+.7);b.feather([hp[0]+cos(a)*hr*.5,hp[1]+sin(a)*hr*.5,hp[2]-hr*.45],[cos(a),sin(a),-.35],hr*1.35,hr*.32,o.frill,{tip:o.frill2??c1,m:[.6,0,0]});b.cone([hp[0]+cos(a)*hr*1.65,hp[1]+sin(a)*hr*1.65,hp[2]-hr*.85],[hp[0]+cos(a)*hr*2.0,hp[1]+sin(a)*hr*2.0,hp[2]-hr*.9],hr*.12,0xf3e3c0)}}
  if(o.beard)b.feather([hp[0],sy-sr*.5,sz+sn*.3],[0,-1,.1],hr*.8,hr*.2,o.beard,{m:[.8,0,0]});
  if(o.halo&&q===(heads>1?1:0))halo(b,[hp[0],hp[1]+hr*(o.horn==='antler'?2.1:1.75),hp[2]-.05],hr*.8,o.halo)})}
 const tz=-L*.5,ty=by+w*.25,nt=o.tails||1;for(let q=0;q<nt;q++){const u=nt>1?(q/(nt-1)-.5)*2:0,T=b.bone(3,[0,ty,tz],q*.5,1);b.use(T,()=>{const tc=o.tc??c1,tt=o.tt??c2;switch(o.tail){
  case'puff':b.ell([0,ty+.02,tz-.05],o.tr||.12,o.tt??0xffffff,{k:.03,pt:0,m:[.95,0,0]});break;
  case'short':b.cap([0,ty,tz+.03],[0,ty+.05,tz-.14],.07,.04,tc,{k:.06,m:mt});break;
  case'long':b.chain([[0,ty,tz+.04],[u*.2,ty-.03,tz-.25],[u*.35,ty+.12,tz-.5],[u*.4,ty+.36,tz-.6]],t=>.065-.025*t,tc,{k:.05,m:mt});if(o.tuft)for(let i=0;i<7;i++){const a=i/7*2*PI;b.feather([u*.4,ty+.33,tz-.6],[cos(a)*.6,.9,sin(a)*.6],.26,.06,o.tuft,{tip:o.tuft2??o.tuft,m:[.8,0,o.te||0]})}break;
  case'bushy':{const s=(o.ts||1)*(nt>1?.86:1),kk=nt>1?.012:.06,p=[[u*.05,ty,tz+.04],[u*.42*s,ty+(.16-.1*abs(u))*s,tz-.22*s],[u*.92*s,ty+(.5-.28*u*u)*s,tz-.42*s],[u*1.3*s,ty+(.98-.5*u*u)*s,tz-.44*s]];const f=nt>1?.62:1;b.cap(p[0],p[1],.07*f,.13*s*f,tc,{k:kk,m:mt}).cap(p[1],p[2],.14*s*f,.16*s*f,tc,{k:kk,m:mt}).cap(p[2],p[3],.155*s*f,.035,tt,{k:kk,pt:0,m:[.8,0,o.te||0]});if(o.rings)for(let i=0;i<3;i++){const t=.2+i*.3,z=[p[1][0]*(1-t)+p[2][0]*t,p[1][1]*(1-t)+p[2][1]*t,p[1][2]*(1-t)+p[2][2]*t];b.ell(z,[.165*s,.055*s,.15*s],o.rings,{k:.02,pt:0,rot:[-.7,0,0]})}break}
  case'croc':b.chain([[0,ty-.05,tz+.1],[0,ty-.12,tz-.25],[0,ty-.22,tz-.6],[0,ty-.26,tz-.95]],t=>w*(.78-.68*t),tc,{k:.1,m:mt});if(o.club)b.ell([0,ty-.26,tz-.98],[.2,.13,.18],o.club,{k:.04,pt:0});if(o.tsp)S2(s=>{for(let i=0;i<2;i++)b.cone([s*.04,ty-.22,tz-.75-i*.14],[s*.34,ty-.02,tz-.85-i*.16],.05,0xf5e8cc)});break;
  case'horse':for(let i=0;i<9;i++)b.feather([0,ty+.02,tz+.02],[(i-4)*.07,-.55-.05*(i%3),-1+i%2*.35],.62,.075,i%2?o.tuft2??o.tuft??c3:o.tuft??c3,{tip:o.tuft2??o.tuft??c3,up:-1,m:[.7,0,o.te||0]});break;
  case'scorp':break}})}
 const top=n=>Array.from({length:n},(_,i)=>[0,by+w*.9-(abs(i/(n-1)-.5)*.1),L*.42-i/(n-1)*L*.95]);
 if(o.spk)spikes(b,top(o.spk.n||8),o.spk);
 if(o.quill){for(let i=0;i<150;i++){const t=i/150,a=i*2.399,z=L*.32-t*L*.92,r=w*(1.02-.35*abs(t-.45)),an=(a%PI);b.cone([cos(an)*r*.95,by+abs(sin(an))*r*.85,z],[cos(an)*(r+.2),by+abs(sin(an))*(r+.17)+.03,z-.17],.02,o.quill,{c2:o.quill2??0xf7e9d0,s:5,m:[.5,0,o.qe||0]})}}
 if(o.shell){b.ell([0,by+w*.4,-.02],[w*1.3,w*.95,L*.55],o.shell,{k:.02,pt:0,m:[.4,0,0]});for(let i=0;i<22;i++){const a=i*2.4,r=sqrt(i/22),x=cos(a)*r*w*1.05,z=sin(a)*r*L*.44;b.ball([x,by+w*(.4+.95*sqrt(max(0,1-r*r*.75)))-.035,z],[.095,.06,.095],o.shell2??o.shell,{m:[.35,0,o.she||0],s:7,h:5})}if(o.ssp)for(let i=0;i<14;i++){const s=i%2?1:-1,t=(i>>1)/6;b.cone([s*w*1.2,by+w*.35,L*.42-t*L*.85],[s*(w*1.2+.22),by+w*.35+.03,L*.42-t*L*.85-.06],.055,0xf4e6c8)}}
 if(o.wing)wings(b,[w*.5,by+w*.65,L*.12],o.wing);
 if(o.flame)for(let i=0;i<18;i++){const t=i/17,z=L*.45-t*L*.95;b.feather([(i%3-1)*w*.3,by+w*.8,z],[(i%3-1)*.3,1,-.65],.26+.16*(i%2),.075,o.flame,{tip:o.flame2??0xffe066,m:[.5,0,1.5]})}
 if(o.cloud)for(let i=0;i<4;i++){const s=i%2?1:-1,z=(i<2?1:-1)*L*.31;for(let j=0;j<4;j++)b.ball([w*.64*s+cos(j*1.6)*.09,.07,z+sin(j*1.6)*.1],.085,0xffffff,{m:[.9,0,.35]})}
 return{by,w,L}}
const mixh=(a)=>a;
function bird(b,o){o={r:.34,hr:.26,c1:0x9a6b43,c2:0xf3dfbf,bc:0xf2a93b,leg:.2,...o};const{r,hr,c1,c2,leg}=o,by=leg+r*.95,mt=o.mt||[.72,0,0];b.pat=o.pat||null;b.ell([0,by,-.02],[r*(o.fat||.92),r*1.04,r*1.12],c1,{k:.1,m:mt});b.ell([0,by-r*.12,r*.32],[r*.72,r*.82,r*.8],c2,{k:.05,pt:o.bp??0,m:mt});
 const nh=o.nk||0,hp=[0,by+r*.98+nh,r*.42+nh*.35],B1=b.bone(4,[0,by+r*.4,r*.2],0,1);b.use(B1,()=>{if(nh)b.chain([[0,by+r*.4,r*.3],[0,by+r*.7+nh*.35,r*.62],[0,hp[1]-hr*.3,hp[2]-.04]],t=>r*(.42-.22*t),o.nc??c1,{k:.08,m:mt});
  b.ell(hp,[hr,hr*.94,hr*.95],o.hc1??c1,{k:.09,m:mt});if(o.disk)S2(s=>{b.ell([hr*.42*s,hp[1]+hr*.02,hp[2]+hr*.55],[hr*.5,hr*.55,hr*.35],o.disk,{k:.03,pt:0,m:mt})});else if(o.fc)b.ell([0,hp[1]-hr*.12,hp[2]+hr*.4],[hr*.75,hr*.7,hr*.6],o.fc,{k:.04,pt:0,m:mt});
  const bz=hp[2]+hr*.82,yy=hp[1]-hr*.14;switch(o.beak){case'duck':b.ball([0,yy-.01,bz+.08],[hr*.42,hr*.13,hr*.5],o.bc,{m:[.35,0,0],s:14});b.ball([0,yy-.05,bz+.05],[hr*.36,hr*.08,hr*.4],o.bc,{m:[.4,0,0]});break;
   case'hook':b.horn([0,yy+hr*.08,bz-.03],[0,.12,1],hr*1.05,[0,-2.6,-.4],hr*.3,o.bc,{m:[.3,0,0],c2:o.bc2??0x2b2118});break;case'tou':b.horn([0,yy+hr*.12,bz-.05],[0,.28,1],hr*2.4,[0,-1.1,0],hr*.42,o.bc,{m:[.25,0,0],c2:o.bc2??0x1a1210,n:10});break;
   case'long':b.cone([0,yy,bz-.03],[0,yy-.03,bz+hr*2.1],hr*.17,o.bc,{m:[.35,0,0]});break;case'pter':b.cone([0,yy,bz-.05],[0,yy-.05,bz+hr*2.3],hr*.32,o.bc,{m:[.4,0,0]});b.cone([0,hp[1]+hr*.3,hp[2]-hr*.4],[0,hp[1]+hr*1.3,hp[2]-hr*2.1],hr*.34,o.crest??c1,{m:[.5,0,0]});break;
   default:b.cone([0,yy+.02,bz-.04],[0,yy-.03,bz+hr*.62],hr*.24,o.bc,{m:[.3,0,0]});b.cone([0,yy-.03,bz-.05],[0,yy-.05,bz+hr*.42],hr*.17,o.bc,{m:[.35,0,0]})}
  face(b,hp,hr,{er:.25,ex:.5,ey:.12,ez:.72,...o});if(o.tuft)S2(s=>{for(let i=0;i<3;i++)b.feather([hr*.5*s,hp[1]+hr*.7,hp[2]-i*.03],[s*(.55+i*.15),1-i*.2,-.15],hr*(1-.18*i),hr*.17,o.tuft,{})});if(o.crest&&o.beak!=='pter')for(let i=0;i<(o.cn||6);i++){const t=i/((o.cn||6)-1);b.feather([0,hp[1]+hr*(.93-t*.5),hp[2]-hr*(.05+t*.7)],[(i%2?.16:-.16),1-t*.5,-.5-t*.6],hr*(o.cl||1.25)*(1-.25*t),hr*.17,o.crest,{tip:o.crest2??o.crest,m:[.6,0,o.ce||0]})}
  if(o.halo)halo(b,[0,hp[1]+hr*1.7,hp[2]],hr*.85,o.halo);if(o.horn)horns(b,hp,hr,o)});
 if(o.flip)S2(s=>{const W=b.bone(2,[r*.8*s,by+r*.45,0],0,s*.5);b.use(W,()=>b.ell([r*1.02*s,by-r*.05,0],[r*.16,r*.75,r*.38],c1,{k:.04,rot:[0,0,s*.28],m:mt}))});
 else if(o.spread)wings(b,[r*.55,by+r*.4,.02],{c:o.wc??c1,c2:o.wc2??c1,tip:o.wt,s:o.ws||1,e:o.we,t:o.wtype,n:o.wn});
 else S2(s=>{const W=b.bone(2,[r*.75*s,by+r*.5,.05],0,s*.45);b.use(W,()=>{for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)b.feather([r*(.88+.03*j)*s,by+r*(.42-i*.17),r*(.3-j*.12)],[s*.1,-.42-i*.06,-1],r*(1.25-j*.3),r*.21,j?o.wc2??c1:o.wc??c1,{tip:o.wt??o.wc??c1,m:[.6,0,o.we||0]})})});
 const T=b.bone(3,[0,by,-r*.9],0,.7);b.use(T,()=>{const n=o.tn||5;for(let i=0;i<n;i++){const u=n>1?i/(n-1)-.5:0;b.feather([u*r*.3,by-r*.1,-r*.85],[u*1.1,o.td??.12,-1],r*(o.tl||.9)*(1-abs(u)*.3),r*.18,o.tc??c1,{tip:o.tt??o.tc??c1,up:o.tu||0,m:[.6,0,o.te||0]});if(o.teye)b.ball([u*r*.3+u*1.1*r*o.tl*.72,by-r*.1+r*o.tl*.72*(o.td??.12),-r*.85-r*o.tl*.72],[r*.12,r*.05,r*.12],o.teye,{m:[.3,.2,.8]})}});
 S2(s=>{const x=r*.42*s,L=b.bone(1,[x,leg+.1,0],s>0?0:PI,1);b.use(L,()=>{b.tube([[x,leg+.14,0],[x,.03,0]],()=>.028,o.lc??o.bc,{m:[.5,0,0]});if(o.web)b.ball([x,.025,.07],[.09,.025,.12],o.lc??o.bc,{m:[.5,0,0]});else for(let i=-1;i<2;i++)b.tube([[x,.03,0],[x+i*.06,.03,.08],[x+i*.085,.008,.14]],t=>.022*(1-.6*t),o.lc??o.bc,{m:[.5,0,0]});b.tube([[x,.03,0],[x,.015,-.08]],t=>.02*(1-.5*t),o.lc??o.bc,{m:[.5,0,0]})})})}
function fish(b,o){o={L:.62,w:.24,hg:.32,c1:0xff8a2b,c2:0xfff0d8,fc:0xffb347,...o};const{L,w,hg,c1,c2,fc}=o,y=.55,mt=o.mt||[.32,.1,0];b.pat=o.pat||null;const W=b.bone(6,[0,y,.1],0,1);const f=[.45,0,o.fe||0];b.use(W,()=>{
  b.ell([0,y,.05],[w,hg,L*.72],c1,{k:.12,m:mt});b.ell([0,y-hg*.3,.12],[w*.86,hg*.66,L*.6],c2,{k:.06,pt:0,m:mt});b.cap([0,y,-L*.4],[0,y+.02,-L*.98],hg*.5,hg*.17,c1,{k:.12,m:mt});if(o.snout)b.ell([0,y-.02,L*.78],[w*.62,hg*.4,o.snout],o.snc??c1,{k:.08,m:mt});
  const T=[0,y+.02,-L*1.0],fs=o.fs||1;for(let i=0;i<9;i++){const a=(i/8-.5)*2.5;b.feather(T,[0,sin(a),-cos(a)*(o.fork?.75+.5*abs(sin(a)):1)],(.42+.12*abs(sin(a)))*fs,.085*fs,fc,{tip:o.ft??fc,m:f})}
  const dn=o.dn??7;for(let i=0;i<dn;i++){const t=i/(dn-1);b.feather([0,y+hg*(.82-.3*abs(t-.35)),L*(.35-t*.85)],[0,1,-.75-t*.4],(.36-.18*t)*(o.dh||1)*fs,.075*fs,fc,{tip:o.ft??fc,m:f})}
  if(o.shark)b.sheet([[0,y+hg*.6,L*.25],[0,y+hg*1.75,-L*.18],[0,y+hg*1.5,-L*.26],[0,y+hg*.6,-L*.22]],c1,{th:.045,m:mt});
  S2(s=>{const p=[w*.85*s,y-hg*.25,L*.22];for(let i=0;i<6;i++){const a=.15-i*.22;b.feather(p,[s*cos(a),-.35+a*.7,-.6-i*.12],(o.pf||.36)*(1-.07*i)*fs,.065*fs,fc,{tip:o.ft??fc,m:f})}});
  const hp=[0,y+hg*.18,L*.42];S2(s=>b.eye([w*.78*s,hp[1],hp[2]],(o.er||.085),o.iris??0xd69a1d,{dir:[s,.08,.55],white:o.white??1,glow:o.glow,brow:o.brow}));
  if(o.teeth){b.ell([0,y-hg*.22,L*.74],[w*.7,hg*.12,L*.14],0x5a1220,{k:.01,pt:0});for(let i=0;i<11;i++){const a=(i/10-.5)*2.1;b.cone([sin(a)*w*.72,y-hg*.12,L*.62+cos(a)*L*.2],[sin(a)*w*.7,y-hg*.12-(o.teeth),L*.62+cos(a)*L*.21],.02,0xffffff);b.cone([sin(a+.1)*w*.7,y-hg*.36,L*.62+cos(a)*L*.19],[sin(a+.1)*w*.7,y-hg*.36+o.teeth*.8,L*.62+cos(a)*L*.2],.018,0xffffff)}}
  else b.ball([0,y-hg*.12,L*.74+(o.snout||0)*.7],[w*.28,.03,.03],0xc46a4f,{m:[.6,0,0]});
  if(o.whisk)S2(s=>{for(let i=0;i<(o.wn||1);i++)b.tube([[w*.45*s,y-hg*.15,L*.68],[w*1.3*s,y-hg*(.3+i*.5),L*.98],[w*1.9*s,y-hg*(.05+i*.75),L*.72],[w*2.1*s,y-hg*(.35+i*.7),L*.38]],t=>.022*(1-.8*t),o.whisk,{m:f})});
  if(o.lure){b.tube([[0,y+hg*.75,L*.4],[0,y+hg*1.75,L*.7],[0,y+hg*1.7,L*1.1],[0,y+hg*1.25,L*1.22]],()=>.02,c1);b.ball([0,y+hg*1.15,L*1.23],.085,o.lure,{m:[.2,0,3],s:16,h:12})}
  if(o.horn)horns(b,[0,y+hg*.2,L*.35],hg*.8,o);if(o.crys)spikes(b,Array.from({length:7},(_,i)=>[0,y+hg*.82,L*(.35-i*.14)]),{t:'crystal',c:o.crys,s:.2});if(o.wing)wings(b,[w*.7,y+hg*.35,.05],o.wing);
  if(o.bdots)for(let i=0;i<20;i++){const s=i%2?1:-1,t=(i>>1)/9;b.ball([s*w*(.98-.35*abs(t-.3)),y+sin(t*9)*.05,L*(.42-t*1.05)],.026,o.bdots,{m:[.2,0,2.4],s:7,h:5})}})}
function serpent(b,o){o={n:22,len:2.3,r:.17,c1:0x4c9a45,c2:0xe8e2a0,hr:.25,amp:.26,up:.5,...o};const{c1,c2,r,hr}=o,mt=o.mt||[.4,.05,0];b.pat=o.pat||null;const W=b.bone(6,[0,0,.3],0,o.wv??.8),pts=[],n=o.n,y0=o.fly?.75:r*.95;for(let i=0;i<=n;i++){const t=i/n;pts.push([sin(t*7.5)*o.amp*(1-t*.2)*min(1,t*4),o.fly?y0+sin(t*8+.6)*.2+o.up*(1-t)*.4:y0+o.up*max(0,1-t*4.2)**1.4,.62-t*o.len*.62])}
 const R=t=>r*(t<.12?.82+t*1.5:1-.88*((t-.12)/.88)**1.7);b.use(W,()=>{for(let i=0;i<n;i++){b.cap(pts[i],pts[i+1],R(i/n),R((i+1)/n),c1,{k:.05,m:mt});if(i%2===0)b.ell([pts[i][0],pts[i][1]-R(i/n)*.42,pts[i][2]],[R(i/n)*.72,R(i/n)*.72,.1],c2,{k:.03,pt:0,m:mt})}
  if(o.spk)spikes(b,pts.slice(2,n-2).map((p,i)=>[p[0],p[1]+R((i+2)/n)*.85,p[2]]),o.spk);if(o.mane)for(let i=1;i<n-1;i++)for(let j=0;j<2;j++)b.feather([pts[i][0],pts[i][1]+R(i/n)*.8,pts[i][2]],[(j?.35:-.35),1,-.9],.3*(1.1-.6*i/n),.075,o.mane,{tip:o.mane2??o.mane,m:[.7,0,o.me||0]});
  if(o.tailf)for(let i=0;i<9;i++){const a=(i/8-.5)*2.2;b.feather(pts[n],[sin(a)*.8,sin(a*2)*.3+.2,-1],.42,.09,o.tailf,{tip:o.mane2??o.tailf,m:[.6,0,o.me||0]})}
  if(o.legs)[.2,.56].forEach(t=>S2(s=>{const p=pts[floor(t*n)],q=[p[0]+s*r*.8,p[1]-r*.4,p[2]];b.cap(q,[q[0]+s*.12,q[1]-.2,q[2]+.08],.065,.05,c1,{k:.05,m:mt}).cap([q[0]+s*.12,q[1]-.2,q[2]+.08],[q[0]+s*.12,q[1]-.3,q[2]+.2],.05,.05,c1,{k:.03,m:mt});for(let i=-1;i<2;i++)b.cone([q[0]+s*.12+i*.04,q[1]-.3,q[2]+.22],[q[0]+s*.12+i*.07,q[1]-.36,q[2]+.34],.025,0xfff2d0)}));
  if(o.rattle)for(let i=0;i<4;i++)b.ball([pts[n][0],pts[n][1]+i*.05,pts[n][2]-i*.02],.05-.006*i,0xd9b27a);if(o.wing){const p=pts[3];wings(b,[r*.7,p[1]+r*.6,p[2]],o.wing)}
  if(o.fins)S2(s=>{for(const t of[.2,.5]){const p=pts[floor(t*n)];for(let i=0;i<6;i++)b.feather([p[0]+s*r*.7,p[1],p[2]],[s,-.25+i*.16,-.4-i*.16],.45,.08,o.fins,{tip:o.fint??o.fins,m:[.4,0,o.fe||0]})}})});
 const hp=[pts[0][0],pts[0][1]+hr*.35,pts[0][2]+hr*.35],H=b.bone(4,[pts[0][0],pts[0][1],pts[0][2]-.1],0,.8);b.use(H,()=>{b.ell(hp,[hr*.92,hr*.72,hr*1.05],c1,{k:.09,m:mt});b.ell([hp[0],hp[1]-hr*.18,hp[2]+hr*.8],[hr*(o.sw||.6),hr*.38,hr*(o.sl||.6)],o.snc??c1,{k:.08,m:mt});b.ell([hp[0],hp[1]-hr*.44,hp[2]+hr*.5],[hr*.58,hr*.22,hr*.75],c2,{k:.04,pt:0,m:mt});
  S2(s=>{b.eye([hp[0]+hr*.62*s,hp[1]+hr*.2,hp[2]+hr*.5],hr*(o.er||.22),o.iris??0xffc400,{dir:[s*.75,.1,.8],glow:o.glow,brow:o.brow??c1});b.ball([hp[0]+hr*.2*s,hp[1]+hr*.02,hp[2]+hr*(.82+(o.sl||.6)*.85)],hr*.055,0x20120c);b.cone([hp[0]+hr*.32*s,hp[1]-hr*.38,hp[2]+hr*1.05],[hp[0]+hr*.3*s,hp[1]-hr*.38-(o.fang||.1),hp[2]+hr*1.1],.025,0xffffff)});
  if(o.tongue!==0)S2(s=>b.tube([[hp[0],hp[1]-hr*.38,hp[2]+hr*1.2],[hp[0],hp[1]-hr*.42,hp[2]+hr*1.75],[hp[0]+s*.05,hp[1]-hr*.38,hp[2]+hr*2.05]],()=>.012,0xe0304a));
  if(o.hood)b.ell([hp[0],hp[1]-hr*.75,hp[2]-hr*.5],[hr*1.6,hr*1.5,hr*.24],o.hood,{k:.07,m:mt,rot:[-.18,0,0]}).ell([hp[0],hp[1]-hr*.85,hp[2]-hr*.28],[hr*.9,hr*1.05,hr*.16],c2,{k:.03,pt:0,rot:[-.18,0,0]});
  horns(b,hp,hr,o);if(o.whisk)S2(s=>b.tube([[hp[0]+hr*.45*s,hp[1]-hr*.15,hp[2]+hr*1.15],[hp[0]+hr*1.3*s,hp[1]+hr*.2,hp[2]+hr*1.5],[hp[0]+hr*2.0*s,hp[1]-hr*.35,hp[2]+hr*.95],[hp[0]+hr*2.4*s,hp[1]+hr*.25,hp[2]+hr*.2]],t=>.026*(1-.75*t),o.whisk,{m:[.4,.2,.5]}));
  if(o.mane)for(let i=0;i<14;i++){const a=i/13*PI;b.feather([hp[0]+cos(a)*hr*.75,hp[1]+sin(a)*hr*.5,hp[2]-hr*.3],[cos(a)*.9,sin(a)*.8,-.9],hr*1.5,hr*.26,o.mane,{tip:o.mane2??o.mane,m:[.7,0,o.me||0]})}
  if(o.halo)halo(b,[hp[0],hp[1]+hr*1.9,hp[2]],hr*.9,o.halo);if(o.orb){b.ball([hp[0],hp[1]-hr*.5,hp[2]+hr*2.3],hr*.42,o.orb,{m:[.05,.1,1.6],s:20,h:14})}})}
function dino(b,o){o={c1:0x6d8f3f,c2:0xe6dba0,hr:.34,w:.27,L:.9,h:.5,...o};const{c1,c2,hr,w,h}=o,y=h+.12,mt=o.mt||[.6,0,0],E={k:.13,m:mt};b.pat=o.pat||null;b.ell([0,y,0],[w,w*1.12,w*1.45],c1,E).ell([0,y-.06,.12],[w*.76,w*.88,w*1.15],c2,{k:.06,pt:0,m:mt});
 const T=b.bone(3,[0,y,-w],0,.7);b.use(T,()=>{b.chain([[0,y,-w*.8],[0,y+.02,-w*.8-.35],[0,y+.08,-w*.8-.7],[0,y+.2,-w*.8-1.0]],t=>w*(.75-.67*t),c1,{k:.12,m:mt});if(o.spk)spikes(b,Array.from({length:7},(_,i)=>[0,y+w*(.72-i*.07)+i*.02,-w*.9-i*.12]),o.spk)});
 const hp=[0,y+.52*(o.nk||1),.4];b.use(b.bone(4,[0,y+.15,.12],0,1),()=>{b.cap([0,y+.08,.1],[0,hp[1]-.06,hp[2]-.14],w*.78,hr*.62,c1,{k:.14,m:mt});b.ell(hp,[hr*.82,hr*.72,hr*.9],c1,{k:.08,m:mt});b.ell([0,hp[1]-hr*.02,hp[2]+hr*.85],[hr*.6,hr*.42,hr*(o.sl||.75)],c1,{k:.09,m:mt});b.ell([0,hp[1]-hr*.62,hp[2]+hr*.68],[hr*.52,hr*.2,hr*(o.sl||.75)*1.05],c2,{k:.05,pt:0,m:mt});b.ell([0,hp[1]-hr*.42,hp[2]+hr*.9],[hr*.46,hr*.12,hr*.62],0x7a1a28,{k:.015,pt:0});
  for(let i=0;i<13;i++){const a=(i/12-.5)*2.5,x=sin(a)*hr*.54,z=hp[2]+hr*.78+cos(a)*hr*(o.sl||.75)*.78;b.cone([x,hp[1]-hr*.26,z],[x*.97,hp[1]-hr*.5,z+.01],.024,0xfffbe8);if(i%2)b.cone([x*.92,hp[1]-hr*.56,z-.02],[x*.92,hp[1]-hr*.38,z-.01],.02,0xfffbe8)}
  S2(s=>b.ball([hr*.22*s,hp[1]+hr*.22,hp[2]+hr*(.85+(o.sl||.75)*.72)],hr*.06,0x22170f));face(b,hp,hr,{er:.21,ex:.62,ey:.3,ez:.42,iris:0xffb300,brow:c1,...o});if(o.crest)for(let i=0;i<8;i++){const t=i/7;b.feather([0,hp[1]+hr*(.68-t*.8),hp[2]-hr*(t*.85)],[(i%2?.2:-.2),1-t*.5,-.9],hr*(1.0-.2*t),hr*.18,o.crest,{tip:o.crest2??o.crest})}horns(b,hp,hr,o)});
 if(o.spk)spikes(b,Array.from({length:5},(_,i)=>[0,y+w*1.05+.18-i*.05,.16-i*.12]),o.spk);
 S2(s=>{b.use(b.bone(5,[w*.8*s,y+.16,.2],s>0?0:PI,.5),()=>{const a=o.arm||.07;b.cap([w*.75*s,y+.14,.2],[w*1.05*s,y-.02,.36],a,a*.8,c1,{k:.05,m:mt}).cap([w*1.05*s,y-.02,.36],[w*.95*s,y+.02,.48],a*.75,a*.6,c1,{k:.03,m:mt});for(let i=-1;i<2;i+=2)b.cone([w*.95*s+i*.025,y+.02,.5],[w*.95*s+i*.04,y-.04,.6],.022,0x2b211a)});
  const x=w*.78*s;b.use(b.bone(1,[x,h+.05,-.05],s>0?0:PI,1),()=>{b.ell([x,h*.92,-.04],[.14,.23,.18],c1,{k:.09,m:mt}).cap([x,h*.75,-.02],[x,h*.36,-.12],.1,.07,c1,{k:.06,m:mt}).cap([x,h*.36,-.12],[x,.08,-.02],.065,.06,c1,{k:.04,m:mt}).ell([x,.055,.06],[.095,.055,.15],c1,{k:.04,m:mt});for(let i=-1;i<2;i++)b.cone([x+i*.055,.05,.17],[x+i*.065,.015,.27],.03,0x2b211a)})});if(o.wing)wings(b,[w*.6,y+.28,-.05],o.wing)}
function jelly(b,o){o={c1:0xff9bd0,c2:0xffffff,n:8,r:.42,len:.7,...o};const{c1,c2,r,n}=o,y=.95,mt=o.mt||[.24,0,.18];b.pat=o.pat||null;b.ell([0,y,0],[r,r*(o.hh||.8),r],c1,{k:.06,m:mt});if(o.jel){b.ell([0,y-r*.42,0],[r*1.06,r*.18,r*1.06],c2,{k:.07,m:mt});for(let i=0;i<16;i++){const a=i/16*2*PI;b.ball([cos(a)*r*1.02,y-r*.45,sin(a)*r*1.02],.045,o.dot??c2,{m:[.2,0,1.4],s:8,h:6})}}
 for(let i=0;i<n;i++){const a=(i+.5)/n*2*PI,x=cos(a),z=sin(a),T=b.bone(7,[x*r*.55,y-r*.45,z*r*.55],i*1.7,1),L=o.len;b.use(T,()=>{const p=o.octo?[[x*r*.55,y-r*.42,z*r*.55],[x*r*1.0,y-r*.95,z*r*1.0],[x*r*1.45,y-r*1.55,z*r*1.45],[x*r*1.95,y-r*1.6,z*r*1.95],[x*r*2.2,y-r*1.25,z*r*2.2]]:[[x*r*.6,y-r*.4,z*r*.6],[x*r*.75,y-r*.4-L*.35,z*r*.75],[x*r*.6,y-r*.4-L*.7,z*r*.6],[x*r*.75,y-r*.4-L,z*r*.75]];
   if(o.octo){b.chain(p,t=>r*(.3-.22*t),c1,{k:.07,m:mt});p.slice(1,4).forEach((q,j)=>b.ball([q[0]+x*.0,q[1]-r*.17+.02*j,q[2]],[.05,.03,.05],c2,{m:[.4,0,0],s:8,h:5}))}else b.tube([p[0],p[1],p[2],p[3]],t=>.035*(1-t*.6),i%2?c2:c1,{m:mt,s:7})})}
 if(o.jel)for(let i=0;i<5;i++){const a=i/5*2*PI,T=b.bone(7,[0,y-r*.4,0],i*2,.8);b.use(T,()=>{for(let j=0;j<4;j++)b.ball([cos(a+j*.5)*r*.25,y-r*.5-j*.13,sin(a+j*.5)*r*.25],[.09-.012*j,.08,.09-.012*j],c2,{m:mt,s:9,h:6})})}
 face(b,[0,y-r*.02,0],r,{er:o.er||.2,ex:.4,ey:.0,ez:.86,iris:0x6b2a8a,blush:1,...o});b.ball([0,y-r*.24,r*.95],[r*.09,r*.05,.02],0x4a1530);if(o.horn)horns(b,[0,y,0],r,o);if(o.crown)for(let i=0;i<7;i++){const a=i/7*2*PI;b.crystal([cos(a)*r*.4,y+r*.68,sin(a)*r*.4],[cos(a)*.35,1,sin(a)*.35],.24,.05,o.crown,{g:1})}if(o.spk)for(let i=0;i<10;i++){const a=i*2.4;b.cone([cos(a)*r*.6,y+r*.5,sin(a)*r*.6-.05],[cos(a)*r*.95,y+r*1.05,sin(a)*r*.95-.1],.07,o.spk)}}
function crab(b,o){o={c1:0xd1552f,c2:0xf6c28b,w:.36,...o};const{c1,c2,w}=o,y=.38,mt=o.mt||[.38,.05,0];b.pat=o.pat||null;b.ell([0,y,0],[w,.2,w*(o.lz||1.05)],c1,{k:.06,m:mt}).ell([0,y-.09,.03],[w*.8,.15,w*.86],c2,{k:.04,pt:0,m:mt});if(o.seg)for(let i=0;i<4;i++)b.ell([0,y+.02-i*.01,-w*.6-i*.15],[w*(.78-i*.13),.17-i*.02,.13],i%2?c1:o.c3??c1,{k:.03,m:mt});
 S2(s=>{for(let i=0;i<4;i++){const z=.26-i*.17,L=b.bone(1,[w*.75*s,y,z],i%2?PI:0,.35);b.use(L,()=>b.tube([[w*.7*s,y,z],[(w+.22)*s,y+.2,z*1.25],[(w+.38)*s,y-.02,z*1.45],[(w+.44)*s,.01,z*1.55]],t=>.055*(1-.75*t),c1,{m:mt,s:8}))}
  const A=b.bone(5,[w*.7*s,y+.05,w*.7],s>0?0:PI,.35);b.use(A,()=>{b.cap([w*.7*s,y+.03,w*.7],[(w+.2)*s,y+.12,w+.12],.075,.075,c1,{k:.04,m:mt}).ell([(w+.2)*s,y+.16,w+.32],[.13,.12,.18],o.claw??c1,{k:.04,m:mt});b.horn([(w+.27)*s,y+.16,w+.42],[s*.35,.05,1],.3,[-s*1.6,0,.2],.075,o.claw??c1,{m:mt});b.horn([(w+.12)*s,y+.15,w+.44],[-s*.25,.05,1],.24,[s*1.3,0,.2],.06,o.claw??c1,{m:mt})})});
 if(o.sting){const T=b.bone(3,[0,y,-w*.9],0,.35);b.use(T,()=>{const p=[[0,y+.02,-w-.35],[0,y+.18,-w-.58],[0,y+.45,-w-.66],[0,y+.72,-w-.55],[0,y+.9,-w-.32]];p.forEach((q,i)=>b.ell(q,[.115-.01*i,.115-.01*i,.12],i%2?c1:o.c3??c1,{k:.03,m:mt}));for(let i=0;i<4;i++)b.cap(p[i],p[i+1],.06,.06,c1,{k:.03,m:mt});b.ball([0,y+.95,-w-.18],[.1,.1,.12],o.sting,{m:[.25,0,.8]});b.horn([0,y+.95,-w-.1],[0,.2,1],.3,[0,-2.6,0],.06,o.sting,{m:[.25,0,1]})})}
 S2(s=>{b.tube([[.11*s,y+.1,w*.75],[.13*s,y+.3,w*.85]],()=>.03,c1);b.eye([.13*s,y+.35,w*.87],.085,o.iris??0x241008,{dir:[s*.2,.05,1],glow:o.glow,white:1})});if(o.horn)horns(b,[0,y+.1,w*.5],.25,o)}
function biped(b,o){o={c1:0x7a4b2a,c2:0xe9b98c,h:.34,w:.27,bh:.34,hr:.3,arm:.085,armL:.42,leg:.1,...o};const{c1,c2,h,w,bh,hr}=o,y=h+bh*.75,mt=o.mt||[.75,0,0];b.pat=o.pat||null;b.ell([0,y,0],[w*(o.sh||1),bh,w*.85],c1,{k:.1,m:mt});if(o.belly!==0)b.ell([0,y-.03,w*.26],[w*.72,bh*.8,w*.7],c2,{k:.05,pt:0,m:mt});if(o.chest)S2(s=>b.ell([w*.42*s,y+bh*.35,w*.55],[w*.46,bh*.34,w*.4],o.chest,{k:.05,pt:0,m:mt}));
 S2(s=>{const x=w*.5*s;b.use(b.bone(1,[x,h+.04,0],s>0?0:PI,1),()=>{b.cap([x,h+.05,0],[x*1.08,.08,0],o.leg*1.2,o.leg,o.lc??c1,{k:.06,m:mt}).ell([x*1.08,.055,.05],[o.leg*1.1,.06,o.leg*1.6],o.foot??c2,{k:.03,pt:0,m:mt})});
  const sx=w*(o.sh||1)*.92*s,sy=y+bh*.55;b.use(b.bone(5,[sx,sy,0],s>0?PI:0,1),()=>{const ex=sx+s*(o.ao??.14),L=o.armL;b.cap([sx,sy,0],[ex,sy-L*.52,.03],o.arm*1.25,o.arm,o.ac??c1,{k:.07,m:mt}).cap([ex,sy-L*.52,.03],[ex*.98,sy-L,.1],o.arm*(o.fore||1.0),o.arm*(o.fore||1)*.95,o.ac??c1,{k:.04,m:mt}).ell([ex*.98,sy-L-.03,.12],[o.arm*(o.hand||1.15),o.arm*(o.hand||1.15),o.arm*(o.hand||1.2)],o.hc3??c2,{k:.03,pt:0,m:mt});if(o.claw)for(let i=-1;i<2;i++)b.cone([ex*.98+i*.045,sy-L-.06,.16],[ex*.98+i*.055,sy-L-.17,.2],.028,o.claw,{m:[.3,0,o.clawe||0]})})});
 const hp=[0,y+bh*.85+hr*.55+(o.hy||0),o.hz??.05];b.use(b.bone(4,[0,y+bh*.7,0],0,1),()=>{b.ell(hp,[hr*(o.hw||1),hr*.95,hr*.95],o.hdc??c1,{k:.07,m:mt});if(o.fc!==0)b.ell([0,hp[1]-hr*.12,hp[2]+hr*.42],[hr*.76,hr*.7,hr*.6],o.fc??c2,{k:.04,pt:0,m:mt});if(o.muz)b.ell([0,hp[1]-hr*.38,hp[2]+hr*.82],[hr*.5,hr*.36,hr*.36],o.muz,{k:.05,pt:0,m:mt}),S2(s=>b.ball([hr*.13*s,hp[1]-hr*.22,hp[2]+hr*1.17],hr*.06,0x1b1110));
  face(b,hp,hr,{er:.21,ex:.42,ey:.06,ez:.86,...o});if(!o.nomouth)b.tube([[-hr*.22,hp[1]-hr*(o.muz?.44:.38),hp[2]+hr*(o.muz?1.12:.93)],[0,hp[1]-hr*(o.muz?.5:.46),hp[2]+hr*(o.muz?1.18:.97)],[hr*.22,hp[1]-hr*(o.muz?.44:.38),hp[2]+hr*(o.muz?1.12:.93)]],()=>.012,0x3a1512,{s:5});ears(b,hp,hr,{...o,c1:o.hdc??c1});horns(b,hp,hr,o);
  if(o.tusk)S2(s=>b.cone([hr*.28*s,hp[1]-hr*.5,hp[2]+hr*1.0],[hr*.34*s,hp[1]-hr*.5+o.tusk,hp[2]+hr*1.1],.035,0xfff3d8));
  if(o.hair)for(let i=0;i<26;i++){const a=i*2.4,r=sqrt(i/26)*.95;b.feather([cos(a)*r*hr*.8,hp[1]+hr*(.95-r*.55),hp[2]-hr*.1+sin(a)*r*hr*.75],[cos(a)*r*.7,.75-r*.35,sin(a)*r*.6-.35],hr*(o.hl||.62),hr*.2,o.hair,{tip:o.hair2??o.hair,m:[.7,0,o.he2||0]})}
  if(o.halo)halo(b,[0,hp[1]+hr*1.6,hp[2]],hr*.8,o.halo);if(o.cap){b.ell([0,hp[1]+hr*.42,hp[2]-hr*.02],[hr*1.07,hr*.68,hr*1.04],o.cap,{k:.015,pt:0,m:[.7,0,0]});b.ball([0,hp[1]+hr*.38,hp[2]+hr*1.05],[hr*.72,hr*.07,hr*.5],o.cap2??o.cap,{m:[.7,0,0],s:16,h:8});b.ball([0,hp[1]+hr*1.1,hp[2]],hr*.1,o.cap2??o.cap)}});
 if(o.hat)b.use(b.bone(4,[0,y+bh*.7,0],0,1),()=>{const hx=o.hatc??0xffc93c,h2=o.hatc2??0xffffff,H=(x,Y,z)=>[x*hr,hp[1]+Y*hr,hp[2]+z*hr],gm={m:[.22,1,.15]};switch(o.hat){
  case'crown':b.tube([H(0,.62,0),H(0,.86,0)],()=>hr*.78,hx,{s:22,...gm});for(let i=0;i<8;i++){const a=i/8*2*PI;b.cone(H(cos(a)*.76,.84,sin(a)*.76),H(cos(a)*.86,1.35,sin(a)*.86),hr*.17,hx,gm);b.ball(H(cos(a)*.87,1.38,sin(a)*.87),hr*.09,i%2?0xff3a5a:0x3ad0ff,{m:[.1,.2,.8]})}break;
  case'band':b.tube([H(0,.22,0),H(0,.5,0)],()=>hr*1.02,hx,{s:22,m:[.7,0,0]});b.box(H(0,.36,1.02),[hr*.6,hr*.26,.03],0xc8d2dc,{m:[.25,.9,0]});for(const s of[1,-1])b.feather(H(0,.36,-.95),[s*.35,-.35,-1],hr*1.5,hr*.2,hx,{});break;
  case'witch':b.ball(H(0,.6,0),[hr*1.55,hr*.09,hr*1.55],hx,{s:24,h:8,m:[.8,0,0]});b.tube([H(0,.6,0),H(0,1.3,-.05),H(.12,2.0,-.25),H(.4,2.45,-.55)],t=>hr*.88*(1-t*.94),hx,{s:18,m:[.8,0,0]});b.tube([H(0,.66,0),H(0,.88,-.01)],()=>hr*.86,h2,{s:20,m:[.4,0,.2]});for(let i=0;i<6;i++){const a=i*1.9;b.crystal(H(cos(a)*.55,1.2+i*.12,sin(a)*.55),[cos(a),.3,sin(a)],hr*.18,hr*.08,0xffe27a,{g:1.4})}break;
  case'ant':for(const s of o.hat1?[0]:[1,-1]){b.tube([H(s*.3,.85,0),H(s*.45,1.45,0)],()=>hr*.05,0x9aa4b4,{m:[.3,.9,0]});b.ball(H(s*.46,1.55,0),hr*.16,hx,{m:[.1,0,2]})}break;
  case'space':b.ell(H(0,.05,-.08),[hr*1.28,hr*1.24,hr*1.2],0xf2f4f8,{k:.02,pt:0,m:[.3,0,0]});b.ball(H(0,.05,.42),[hr*.98,hr*.84,hr*.9],hx,{s:26,h:18,m:[.06,.55,.12]});b.ring(H(0,.05,.5),hr*.98,hr*.09,0xffa02a,{rot:[PI/2,0,0],m:[.35,.2,0]});for(const s of[1,-1])b.ball(H(s*1.27,0,0),[hr*.12,hr*.28,hr*.28],0xffa02a,{m:[.35,.2,0]});break;
  case'knight':b.ell(H(0,.12,-.02),[hr*1.13,hr*1.1,hr*1.1],0xaab4c4,{k:.015,pt:0,m:[.25,.9,0]});b.box(H(0,.08,1.04),[hr*1.35,hr*.26,hr*.2],0x0c0f18,{m:[.6,0,0]});for(const s of[1,-1])b.ball(H(s*.36,.08,1.13),hr*.1,0x6ae0ff,{m:[.1,0,2.4]});for(let i=0;i<9;i++)b.feather(H(0,1.12-i*.1,.35-i*.17),[(i%2?.12:-.12),1,-.7],hr*1.05,hr*.2,hx,{tip:h2});b.box(H(0,.5,1.02),[hr*.12,hr*1.1,hr*.12],0xffc93c,gm);break;
  case'hood':b.ell(H(0,.18,-.14),[hr*1.17,hr*1.1,hr*1.08],hx,{k:.02,pt:0,m:[.85,0,0]});for(const s of[1,-1]){b.ell(H(s*.55,1.12,.12),hr*.34,hx,{k:.05,pt:0});b.eye(H(s*.56,1.16,.36),hr*.23,0xffb820,{dir:[s*.2,.1,1]})}break}});
 if(o.cape)b.use(b.bone(3,[0,y+bh*.7,-w*.7],0,.35),()=>{for(let i=-3;i<4;i++)b.feather([i*w*.24,y+bh*.75,-w*.75],[i*.1,-1,-.32-.05*abs(i)],bh*2.15,w*.24,o.cape,{tip:o.cape2??o.cape,m:[.8,0,0]})});
 if(o.tail==='monkey')b.use(b.bone(3,[0,h+.1,-w*.7],0,1),()=>b.chain([[0,h+.12,-w*.6],[0,h,-w-.25],[0,h+.2,-w-.45],[0,h+.48,-w-.38],[0,h+.5,-w-.2]],t=>.05-.015*t,c1,{k:.04,m:mt}));
 if(o.wing)wings(b,[w*.45,y+bh*.45,-w*.6],o.wing);if(o.rocks)for(let i=0;i<20;i++){const a=i*2.4,t=i/20;b.crystal([cos(a)*w*.9,y-bh*.5+t*bh*1.3,sin(a)*w*.7],[cos(a),.4,sin(a)],.13+.05*(i%3),.085,o.rocks,{g:o.re||0,m:[.75,0,o.re||0]})}if(o.shoulder)S2(s=>{for(let i=0;i<4;i++)b.crystal([w*(o.sh||1)*(.85+.1*i)*s,y+bh*.72-i*.05,(i%2?.07:-.07)],[s*(.3+i*.2),1,0],.26-.03*i,.07,o.shoulder,{g:o.se??.8})});if(o.pack){b.ell([0,y+.03,-w*.95],[w*.72,bh*.75,w*.42],o.pack,{k:.015,pt:0,m:[.65,0,0]}).ell([0,y-.09,-w*1.32],[w*.48,bh*.34,w*.2],o.pack2??o.pack,{k:.015,pt:0,m:[.65,0,0]})}
 if(o.scarf){b.ring([0,y+bh*.88,.02],w*.62,.055,o.scarf,{m:[.85,0,0]});b.feather([w*.3,y+bh*.85,-w*.6],[.2,-.35,-1],.42,.09,o.scarf,{m:[.85,0,0]})}}
function frog(b,o){o={c1:0x5fc04a,c2:0xf0f2b8,...o};const{c1,c2}=o,mt=[.28,0,0];b.pat=o.pat||null;b.ell([0,.3,0],[.33,.25,.36],c1,{k:.1,m:mt}).ell([0,.22,.08],[.28,.18,.3],c2,{k:.05,pt:0,m:mt});b.use(b.bone(4,[0,.35,.1],0,.6),()=>{b.ell([0,.46,.2],[.32,.2,.26],c1,{k:.1,m:mt});S2(s=>{b.ell([.18*s,.64,.2],.115,c1,{k:.04,m:mt});b.eye([.19*s,.66,.255],.092,o.iris??0xffb820,{dir:[s*.3,.1,1]});b.ball([.24*s,.44,.42],[.05,.03,.02],0xff9a8c)});b.tube([[-.2,.44,.4],[-.1,.405,.46],[0,.395,.475],[.1,.405,.46],[.2,.44,.4]],()=>.011,0x2b4a1c,{s:5});if(o.crown)for(let i=0;i<7;i++){const a=i/7*2*PI;b.cone([cos(a)*.1,.64,.17+sin(a)*.1],[cos(a)*.13,.82,.17+sin(a)*.13],.045,o.crown,{m:[.2,1,.2]})}});
 S2(s=>{b.use(b.bone(1,[.25*s,.3,-.12],0,1),()=>{b.ell([.33*s,.23,-.12],[.13,.15,.24],c1,{k:.06,m:mt}).cap([.36*s,.12,-.25],[.4*s,.05,.02],.06,.05,c1,{k:.05,m:mt});for(let i=-1;i<2;i++)b.ball([.4*s+i*.06,.025,.1],[.035,.02,.08],c1,{m:mt})});b.use(b.bone(1,[.2*s,.25,.2],PI,.7),()=>{b.cap([.22*s,.25,.22],[.27*s,.05,.32],.06,.05,c1,{k:.05,m:mt});for(let i=-1;i<2;i++)b.ball([.27*s+i*.05,.022,.38],[.028,.018,.06],c1,{m:mt})})})}
function ray(b,o){o={c1:0x3b6fae,c2:0xeaf4ff,...o};const{c1,c2}=o,y=.6,mt=[.25,.05,0];b.pat=o.pat||null;b.ell([0,y,0],[.24,.12,.38],c1,{k:.1,m:mt}).ell([0,y-.05,.02],[.2,.09,.34],c2,{k:.04,pt:0,m:mt});S2(s=>{b.use(b.bone(2,[.12*s,y,0],0,s*.9),()=>{b.cap([.1*s,y,.05],[.62*s,y+.05,-.12],.1,.02,c1,{k:.14,m:mt}).ell([.34*s,y+.01,-.04],[.3,.05,.26],c1,{k:.08,m:mt}).ell([.32*s,y-.025,-.03],[.26,.035,.22],c2,{k:.02,pt:0,m:mt});for(let i=0;i<4;i++)b.ball([(.2+i*.1)*s,y+.075-i*.008,-.02-i*.02],[.022,.012,.022],o.dot??0x8affff,{m:[.2,0,2]})});b.eye([.15*s,y+.09,.3],.055,o.iris??0x1a2a44,{dir:[s*.5,.4,1]});b.horn([.1*s,y-.02,.34],[s*.2,-.1,1],.2,[-s*.5,0,0],.045,c1)});b.use(b.bone(3,[0,y,-.35],0,1),()=>b.tube([[0,y,-.3],[0,y+.03,-.7],[0,y+.1,-1.15]],t=>.035*(1-t*.8),c1))}
function golem(b,o){biped(b,{h:.3,w:.36,bh:.36,hr:.22,arm:.12,armL:.5,fore:1.5,hand:1.7,leg:.13,sh:1.2,ear:'none',fc:0,nomouth:1,hy:-.12,...o})}
function tardi(b,o){const c=o.c1;b.pat=o.pat||null;const mt=[.35,0,.1];for(let i=0;i<5;i++)b.ell([0,.36+.02*sin(i),.36-i*.2],[.27-.02*abs(i-2),.26-.02*abs(i-2),.16],i%2?c:o.c2,{k:.05,m:mt});for(let i=0;i<8;i++){const s=i%2?1:-1,z=.36-(i>>1)*.22;b.use(b.bone(1,[.2*s,.25,z],(i>>1)%2?PI*(s>0?1:0):PI*(s>0?0:1),1),()=>{b.cap([.2*s,.24,z],[.28*s,.06,z+.03],.085,.065,c,{k:.05,m:mt});for(let k=-1;k<2;k++)b.cone([.28*s+k*.03,.05,z+.08],[.28*s+k*.035,.01,z+.15],.018,0xf5e6ff)})}b.ell([0,.42,.55],[.2,.18,.16],c,{k:.06,m:mt});b.ring([0,.4,.7],.065,.03,o.c3,{rot:[PI/2,0,0],m:[.3,0,.3]});face(b,[0,.44,.52],.2,{er:.24,ex:.5,ey:.2,ez:.62,iris:o.iris??0x7a2bd0,blush:1});for(let i=0;i<12;i++)b.ball([sin(i*2.4)*.22,.56+cos(i*1.7)*.03,.4-i*.075],.026,o.c3,{m:[.2,0,2]})}
const BUILD={quad,bird,fish,serpent,dino,jelly,crab,biped,frog,ray,golem,tardi};
export function generate(spec,res){const b=new B();BUILD[spec.b](b,spec.o||{});return b.build(res,{size:spec.s||1,hover:spec.hv||0})}
// hiasan telur langka
export function eggExtra(tier,c,c2){const b=new B();if(tier>=4){b.ring([0,.5,0],.62,.022,c,{m:[.2,.8,.5],u:48,rot:[.28,0,.12]})}
 if(tier>=5)for(let i=0;i<6;i++){const a=i/6*2*PI;b.crystal([cos(a)*.34,.12,sin(a)*.34],[cos(a),.55,sin(a)],.3,.06,c2,{g:.8})}
 if(tier>=6)for(let i=0;i<8;i++){const a=i/8*2*PI;b.ball([cos(a)*.72,.5+sin(a*2)*.14,sin(a)*.72],.035,c,{m:[.1,0,2.2],s:8,h:6})}
 if(tier>=7)S2(s=>b.horn([.2*s,.92,0],[s*.7,1,0],.5,[-s*.9,.6,0],.07,c2,{m:[.25,.6,.4]}));if(tier>=8)wings(b,[.34,.55,-.1],{c:c,c2:0xffffff,tip:c2,s:.62,e:.5,n:7});if(tier>=9){b.ring([0,1.32,0],.26,.03,0xffe27a,{m:[.1,.7,2]});for(let i=0;i<8;i++){const a=i/8*2*PI;b.crystal([cos(a)*.26,1.32,sin(a)*.26],[cos(a),.2,sin(a)],.14,.025,0xfff3b0,{g:1.6})}}
 return b.V.length?b.build(1,{raw:1}):null}
