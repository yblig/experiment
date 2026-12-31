import * as T from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
export const tex=(c,near=1)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.magFilter=near?T.NearestFilter:T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;return t};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const shade=(hex,k)=>{const c=new T.Color(hex);if(k>0)c.lerp(new T.Color('#fff'),k);else c.lerp(new T.Color('#000'),-k);return '#'+c.getHexString()};
const BN=['hips','spine','chest','neck','head','uaL','faL','hL','uaR','faR','hR','thL','shL','ftL','thR','shR','ftR'];
const B=Object.fromEntries(BN.map((n,i)=>[n,i]));
const BP={hips:[0,.94,0,-1],spine:[0,1.08,0,0],chest:[0,1.26,0,1],neck:[0,1.47,-.01,2],head:[0,1.55,0,3],uaL:[.178,1.415,0,2],faL:[.212,1.145,0,5],hL:[.224,.9,.0,6],uaR:[-.178,1.415,0,2],faR:[-.212,1.145,0,8],hR:[-.224,.9,0,9],thL:[.088,.9,0,0],shL:[.092,.49,0,11],ftL:[.092,.085,0,12],thR:[-.088,.9,0,0],shR:[-.092,.49,0,14],ftR:[-.092,.085,0,15]};
class Buf{constructor(){this.g={}}
 m(k){return this.g[k]??={p:[],u:[],si:[],sw:[],i:[]}}
 loft(k,rings,{seg=14,ax='y',v0=0,v1=1}={}){const g=this.m(k),o=g.p.length/3,n=rings.length;
  rings.forEach((r,ri)=>{const e=2/(r.sq||2);for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
    const S=Math.sign(s)*Math.abs(s)**e,C=Math.sign(c)*Math.abs(c)**e;let x,y,z;
    if(ax=='y'){x=r.c[0]+S*r.rx;y=r.c[1]+(r.dy?r.dy(a):0);z=r.c[2]-C*r.rz;if(r.fr&&C<0)z+=r.fr*Math.exp(-(((Math.abs(x)-(r.fx||0))/(r.fs||.05))**2))*Math.min(1,-C*1.5)}
    else{x=r.c[0]+S*r.rx;y=r.c[1]+C*r.rz;z=r.c[2]}
    g.p.push(x,y,z);g.u.push(1-j/seg,v0+(v1-v0)*ri/(n-1));const b=r.b;g.si.push(B[b[0]],B[b[1]||b[0]],0,0);const w=b[2]??0;g.sw.push(1-w,w,0,0)}});
  for(let r=0;r<n-1;r++)for(let j=0;j<seg;j++){const a=o+r*(seg+1)+j,b=a+seg+1;g.i.push(a,b,a+1,b,b+1,a+1)}}
 build(mats){const geo=new T.BufferGeometry(),p=[],u=[],si=[],sw=[],ix=[],ml=[];let s=0;
  for(const k in this.g){const g=this.g[k],o=p.length/3;for(const x of g.p)p.push(x);for(const x of g.u)u.push(x);for(const x of g.si)si.push(x);for(const x of g.sw)sw.push(x);for(const x of g.i)ix.push(x+o);geo.addGroup(s,g.i.length,ml.length);s+=g.i.length;ml.push(mats[k])}
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));geo.setIndex(ix);smooth(geo);return[geo,ml]}}
function smooth(geo){geo.computeVertexNormals();const p=geo.attributes.position,n=geo.attributes.normal,m={};
 for(let i=0;i<p.count;i++){const k=(p.getX(i)*2e3|0)+'_'+(p.getY(i)*2e3|0)+'_'+(p.getZ(i)*2e3|0);(m[k]??=[]).push(i)}
 const v=new T.Vector3,w=new T.Vector3;for(const k in m){const l=m[k];if(l.length<2)continue;v.set(0,0,0);for(const i of l)v.add(w.fromBufferAttribute(n,i));v.normalize();for(const i of l)n.setXYZ(i,v.x,v.y,v.z)}}
// ---------- kepala
const HW=.074,HH=.118,HD=.096,E=1.55,EY=.012,EX=.0305,MY=-.054;
const gs=(x,y,a,b,sx,sy)=>Math.exp(-(((x-a)/sx)**2)-((y-b)/sy)**2);
const jawX=(yn,f)=>1-(.27-.12*f.fat-.05*(f.g=='m'))*ss(-.15,-.95,yn);
function surf(a,t,f,jaw=0){const ph=(t-.5)*Math.PI,yn=Math.sin(ph),r=Math.cos(ph);let x=r*Math.sin(a)*HW,y=yn*HH,z=-r*Math.cos(a)*HD;
 const e=.86;{const rr=Math.abs(r)**e;x=x/(r||1)*rr;z=z/(r||1)*rr}
 x*=jawX(yn,f)*(1+.07*f.fat*gs(0,y,0,-.045,1,.04));if(z<0)z*=1-.42*ss(-.1,-.9,yn);else z*=1-.06*ss(.1,.9,yn);
 if(z>0){const w=ss(0,.03,z),N=f.nose||1,A=Math.abs(x);
  z+=w*(-.0135*gs(A,y,EX,EY,.0155,.0115)+.005*gs(x,y,0,.034,.045,.009)+.0165*N*gs(x,y,0,-.022,.0085,.0115)+.0105*N*gs(x,y,0,.004,.0068,.022)+.0065*N*gs(A,y,.0112,-.0255,.0065,.0065)
   +.0052*gs(x,y,0,MY,.02,.0088)-.0028*gs(x,y,0,MY-.0145,.018,.006)+.0075*gs(x,y,0,-.09,.021,.015)+.0042*gs(A,y,.044,-.012,.016,.018)-.0035*f.age*gs(A,y,.042,-.045,.014,.02)+.003*gs(A,y,.026,-.03,.006,.02)*f.age)}
 if(jaw)y-=.04*jaw*ss(MY+.004,MY-.012,y)*ss(-.05,.03,z);return[x,y,z]}
const s2a=s=>Math.PI+Math.PI*Math.sign(s)*Math.abs(s)**1.6,inv=(x,y,f)=>{const yn=Math.max(-.999,Math.min(.999,y/HH)),t=Math.asin(yn)/Math.PI+.5,X=HW*Math.cos((t-.5)*Math.PI)**.86*jawX(yn,f),q=Math.asin(Math.max(-1,Math.min(1,x/X)));return{t,a:Math.PI-q,s:-Math.sign(q)*(Math.abs(q)/Math.PI)**(1/1.6)}};
const COL=44,ROW=46;
function headGeo(f,off,cut){const g=new T.BufferGeometry(),mk=j=>{const p=[];for(let r=0;r<=ROW;r++)for(let c=0;c<=COL;c++){const s=c/COL*2-1,a=s2a(s),q=surf(a,r/ROW,f,j);
   if(off){let o=off(q[0],q[1],q[2],a);if(cut&&cut(q[0],q[1],q[2]))o=-.012;const l=Math.hypot(q[0],q[1]*.7,q[2])||1;q[0]+=q[0]/l*o;q[1]+=q[1]/l*o*.8;q[2]+=q[2]/l*o}p.push(...q)}return p};
 const u=[],ix=[];for(let r=0;r<=ROW;r++)for(let c=0;c<=COL;c++)u.push(c/COL,r/ROW);
 for(let r=0;r<ROW;r++)for(let c=0;c<COL;c++){const a=r*(COL+1)+c,b=a+COL+1;ix.push(a,b,a+1,b,b+1,a+1)}
 const p0=mk(0);g.setAttribute('position',new T.Float32BufferAttribute(p0,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);smooth(g);
 if(!off){const p1=mk(1);g.morphAttributes.position=[new T.Float32BufferAttribute(p1.map((v,i)=>v-p0[i]),3)];g.morphTargetsRelative=true}return g}
function patch(f,x0,x1,y0,y1,nx,ny,off,jawM){const mk=j=>{const p=[];for(let r=0;r<=ny;r++)for(let c=0;c<=nx;c++){const x=x0+(x1-x0)*c/nx,y=y0+(y1-y0)*r/ny,i=inv(x,y,f),q=surf(i.a,i.t,f,0),o=typeof off=='function'?off(x,y):off,l=Math.hypot(q[0],q[2]);
   if(j){const up=ss(.45,.55,r/ny);q[1]-=.042*(1-up)*(1-.75*Math.abs(x/x1)**2)}p.push(q[0]+q[0]/l*o,q[1],q[2]+q[2]/l*o)}return p};
 const g=new T.BufferGeometry(),u=[],ix=[];for(let r=0;r<=ny;r++)for(let c=0;c<=nx;c++)u.push(c/nx,r/ny);
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const a=r*(nx+1)+c,b=a+nx+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const p0=mk(0);g.setAttribute('position',new T.Float32BufferAttribute(p0,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
 if(jawM){const p1=mk(1);g.morphAttributes.position=[new T.Float32BufferAttribute(p1.map((v,i)=>v-p0[i]),3)];g.morphTargetsRelative=true}return g}
function faceTex(f,blank){const W=768,H=512,c=cv(W,H),x=c.getContext('2d'),R=rnd(f.seed*7+3),sk=f.skin;x.fillStyle=sk;x.fillRect(0,0,W,H);
 const P=(px,py)=>{const i=inv(px,py,f);return[(i.s+1)/2*W,(1-i.t)*H]},U=(P(.01,0)[0]-P(-.01,0)[0])/.02;const sc=Math.abs(U);
 const blob=(px,py,rx,ry,col,al)=>{const[q,w]=P(px,py);x.save();x.translate(q,w);x.scale(rx*sc,ry*H/.37);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col+'00');x.globalAlpha=al;x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()};
 for(let i=0;i<2600;i++){x.globalAlpha=.05;x.fillStyle=R()<.5?shade(sk,-.5):shade(sk,.4);x.fillRect(R()*W,R()*H,3+R()*7,3+R()*7)}x.globalAlpha=1;
 const dk=shade(sk,-.55),red='#b0402e';
 blob(0,-.115,.09,.03,dk,.5);for(const s of[-1,1]){blob(s*.045,-.02,.022,.02,red,.22);blob(s*.066,-.03,.02,.06,dk,.3)}
 if(blank)return c;
 for(const s of[-1,1]){blob(s*EX,EY,.021,.015,dk,.6);blob(s*EX,EY-.013,.018,.007,f.panda?'#2a1a2e':dk,f.panda?.85:.35+f.age*.4);blob(s*.0125,EY+.004,.007,.016,dk,.35);blob(s*.0105,-.031,.006,.004,'#1a0a08',.95);if(f.menor){blob(s*EX,EY+.012,.02,.009,'#7a3a7a',.7);blob(s*.045,-.02,.022,.014,'#e0506a',.5)}}
 blob(0,-.034,.017,.005,dk,.5);blob(0,.0,.006,.03,shade(sk,.5),.3);blob(0,-.021,.007,.006,shade(sk,.6),.4);blob(0,.075,.05,.03,shade(sk,.4),.25);blob(0,-.07,.018,.005,dk,.4);
 // garis
 const line=(pts,w,col,al)=>{x.globalAlpha=al;x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();pts.forEach((p,i)=>{const q=P(...p);i?x.lineTo(...q):x.moveTo(...q)});x.stroke();x.globalAlpha=1};
 const A=f.age;if(A>.25)for(const s of[-1,1]){line([[s*.018,-.026],[s*.026,-.04],[s*.03,-.056]],3,dk,A*.75);line([[s*.05,EY],[s*.057,EY+.004]],2,dk,A*.7);line([[s*.05,EY-.003],[s*.057,EY-.006]],2,dk,A*.7);line([[s*.018,EY-.018],[s*.03,EY-.022],[s*.042,EY-.017]],3,dk,A*.6)}
 if(A>.4)for(let k=0;k<3;k++)line([[-.035,.058+k*.012],[0,.061+k*.012],[.035,.058+k*.012]],2.5,dk,A*.5);
 const hc=f.age>.8?'#9a958c':(f.g=='m'||!f.hair?'#16100d':'#2a1a14');
 // alis
 for(const s of[-1,1])for(let k=0;k<60;k++){const q=k/60,bx=.013+q*.034,by=.031+Math.sin(q*2.4)*.0065-(q>.75?(q-.75)*.012:0),th=(f.g=='m'?.0055:.003)*(1-q*.6);line([[s*bx,by-th/2+R()*th],[s*(bx+.005),by+R()*th]],2,hc,.75)}
 // bulu mata & bibir dasar
 for(const s of[-1,1]){line([[s*.0165,EY+.002],[s*.024,EY+.0095],[s*.034,EY+.0105],[s*.045,EY+.003]],f.g=='f'?5:3.4,'#1a0f0c',.9);line([[s*.018,EY-.004],[s*.031,EY-.0105],[s*.044,EY-.002]],2,'#3a1f18',.6)}
 const stub=(n,test)=>{for(let k=0;k<n;k++){const px=(R()-.5)*.13,py=-.115+R()*.1;if(test(px,py))line([[px,py],[px+(R()-.5)*.003,py-.004]],1.8,hc,.55)}};
 if(f.must)stub(1500*f.must|0,(a,b)=>Math.abs(a)<.027&&b<-.034-.09*Math.abs(a)&&b>-.0475-.12*Math.abs(a));
 if(f.jenggot)stub(3200*f.jenggot|0,(a,b)=>b<-.068||(Math.abs(a)>.036&&b<-.02));else if(f.g=='m')stub(260,(a,b)=>b<-.06||Math.abs(a)>.04&&b<-.04);
 if(f.seed%3==0){const q=P(.034,-.032);x.fillStyle='#2a140c';x.beginPath();x.arc(...q,3,0,7);x.fill()}return c}
function mouthTex(f,st){const W=256,H=128,c=cv(W,H),x=c.getContext('2d'),lip=f.menor?'#c02848':f.g=='f'?new T.Color(f.skin).lerp(new T.Color('#b03a40'),.55).getStyle():new T.Color(f.skin).lerp(new T.Color('#6a2a24'),.42).getStyle(),cx=W/2,cy=H/2,dk='#1c0607';
 const lips=(w,op,cu,th=8)=>{x.fillStyle=lip;x.beginPath();x.moveTo(cx-w,cy-cu);x.quadraticCurveTo(cx-w*.35,cy-op-th*1.15,cx,cy-op-th*.6);x.quadraticCurveTo(cx+w*.35,cy-op-th*1.15,cx+w,cy-cu);x.quadraticCurveTo(cx,cy+op*1.6+th*2.2+cu*.6,cx-w,cy-cu);x.fill();
  x.fillStyle=dk;x.beginPath();x.moveTo(cx-w*.92,cy-cu);x.quadraticCurveTo(cx,cy-op*1.6+cu*.7,cx+w*.92,cy-cu);x.quadraticCurveTo(cx,cy+op*2+cu*.7+2,cx-w*.92,cy-cu);x.fill();
  if(op>3){x.save();x.clip();x.fillStyle='#e4d8c0';x.fillRect(cx-w*.7,cy-op-6,w*1.4,6+op*.5);x.fillStyle='#8a2a30';x.beginPath();x.ellipse(cx,cy+op+4,w*.5,op*.7,0,0,7);x.fill();x.restore()}};
 const cu=f.senyum?5:0;if(st=='tutup')lips(40,.4,cu);else if(st=='dikit')lips(38,5,cu);else if(st=='buka')lips(35,12,cu);
 else{const R=rnd(f.seed*13+5),w=st=='senyum'?112:122,op=st=='senyum'?15:26,cu=st=='senyum'?30:20;
  const path=(k,o)=>{x.beginPath();x.moveTo(cx-w*k,cy-cu);x.quadraticCurveTo(cx,cy-o+cu*.9,cx+w*k,cy-cu);x.quadraticCurveTo(cx,cy+o*1.7+cu*.9,cx-w*k,cy-cu);x.closePath()};
  if(st=='robek'){for(let k=0;k<90;k++){x.globalAlpha=.5;x.fillStyle=R()<.5?'#7a0e10':'#4a0508';const q=(R()*2-1)*w,yy=cy+cu*.5-(q/w)**2*cu*1.4;x.beginPath();x.ellipse(cx+q,yy+(R()-.5)*34,2+R()*7,2+R()*9,0,0,7);x.fill()}x.globalAlpha=1;for(let k=0;k<9;k++){x.fillStyle='#6a090c';const q=(R()*2-1)*w*.8;x.fillRect(cx+q,cy+8,2+R()*2,20+R()*36)}}
  x.fillStyle=st=='robek'?'#8e1416':lip;path(1,op+7);x.fill();x.fillStyle='#120203';path(.95,op);x.fill();x.save();x.clip();
  const n=st=='robek'?15:16;for(let k=0;k<n;k++){const q=((k+.5)/n*2-1),px=cx+q*w,top=cy-cu*q*q*1.1+cu*.35-op*.55*(1-q*q),th=w*2/n;x.fillStyle=R()<.3?'#b9a878':'#ddd0ae';const h=op*(.95-.3*Math.abs(q));
   if(st=='robek'){x.beginPath();x.moveTo(px-th*.48,top-6);x.lineTo(px+th*.48,top-6);x.lineTo(px+(R()-.5)*3,top+h*.8);x.fill();x.beginPath();x.moveTo(px-th*.48,top+op*2.4);x.lineTo(px+th*.48,top+op*2.4);x.lineTo(px+(R()-.5)*3,top+op*1.1);x.fill()}else{x.fillRect(px-th*.44,top-8,th*.88,h+6);x.fillRect(px-th*.44,top+h+.5,th*.88,h+8)}}x.restore()}return c}
function clothTex(o,f,kind){const W=256,H=256,c=cv(W,H),x=c.getContext('2d'),R=rnd(f.seed*31+kind.length*7+1),b=o.c,k=o.k||shade(b,-.4),t=o.t;x.fillStyle=b;x.fillRect(0,0,W,H);
 const cx=W/2;
 if(t=='flanel'){for(let i=0;i<W;i+=32){x.fillStyle=k;x.globalAlpha=.5;x.fillRect(i,0,14,H);x.fillRect(0,i,W,14);x.fillStyle='#e8d8b0';x.globalAlpha=.35;x.fillRect(i+22,0,2,H);x.fillRect(0,i+22,W,2)}}
 if(t=='sarung'){for(let i=0;i<W;i+=26){x.fillStyle=k;x.globalAlpha=.45;x.fillRect(i,0,9,H);x.fillRect(0,i,W,9);x.globalAlpha=.8;x.fillRect(i+17,0,1.5,H);x.fillRect(0,i+17,W,1.5)}}
 if(t=='batik'||t=='daster'||(kind=='bot'&&o.k&&t=='rok')){for(let yy=0;yy<H+30;yy+=30)for(let xx=(yy/30%2)*15;xx<W+30;xx+=30){x.globalAlpha=.85;x.strokeStyle=k;x.lineWidth=2;for(let q=0;q<4;q++){x.beginPath();x.ellipse(xx+Math.cos(q*1.57)*5,yy+Math.sin(q*1.57)*5,6,3,q*1.57,0,7);x.stroke()}x.fillStyle=k;x.fillRect(xx-1.5,yy-1.5,3,3);x.fillRect(xx+13,yy+13,2,2)}}
 x.globalAlpha=1;
 if(kind=='top'){const btn=(n=6,col='#e8e0d0')=>{x.fillStyle=shade(b,-.25);x.fillRect(cx-7,0,1.5,H);x.fillRect(cx+6,0,1.5,H);for(let i=0;i<n;i++){x.fillStyle=col;x.beginPath();x.arc(cx,18+i*(H-30)/n+10,2.6,0,7);x.fill()}},pocket=(px,py,s=1)=>{x.strokeStyle=shade(b,-.4);x.lineWidth=2;x.strokeRect(px,py,24*s,28*s);x.beginPath();x.moveTo(px,py+7);x.lineTo(px+24*s,py+7);x.stroke()},zip=()=>{x.fillStyle='#b8b8b8';x.fillRect(cx-1.5,0,3,H);for(let i=0;i<H;i+=4){x.fillStyle='#555';x.fillRect(cx-2.5,i,5,1.3)}};
  if(t=='kemeja'){btn();pocket(cx+22,70);if(f.g=='m'){x.fillStyle=k;x.beginPath();x.moveTo(cx-6,14);x.lineTo(cx+6,14);x.lineTo(cx+9,150);x.lineTo(cx,166);x.lineTo(cx-9,150);x.fill();x.fillStyle=shade(k,.25);for(let i=30;i<150;i+=14)x.fillRect(cx-8,i,16,3)}else{x.fillStyle=k;x.fillRect(0,0,cx-24,H);x.fillRect(cx+24,0,W,H)}}
  if(t=='koko'||t=='safari'){btn(5);pocket(cx+20,70);if(t=='safari')pocket(cx-44,70);x.fillStyle=k;x.fillRect(cx-12,0,3,140);x.fillRect(cx+9,0,3,140)}
  if(t=='batik')btn(6,'#2a1a10');if(t=='flanel'){btn(6);pocket(cx+22,68)}
  if(t=='kaos'){x.fillStyle=k;if(f.id=='bejo'){x.font='bold 17px sans-serif';x.textAlign='center';x.fillText('WARGA',cx,96);x.fillText('TELADAN',cx,114);x.font='9px sans-serif';x.fillText('17 AGUSTUS',cx,128)}else if(f.id=='asep'){x.font='bold 18px sans-serif';x.textAlign='center';x.fillText('BAKSO',cx,92);x.fillText('ASEP',cx,112);x.beginPath();x.arc(cx-9,130,7,0,7);x.arc(cx+9,130,7,0,7);x.arc(cx,140,7,0,7);x.fill()}else{x.beginPath();for(let i=0;i<10;i++){const r=i%2?9:22,a=i*.628-1.57;x.lineTo(cx+Math.cos(a)*r,105+Math.sin(a)*r)}x.fill()}}
  if(t=='ojol'){zip();x.fillStyle=k;x.fillRect(0,0,W,46);x.fillRect(0,190,W,14);x.fillStyle='#e8e8e8';x.fillRect(0,46,W,5);x.font='bold 15px sans-serif';x.textAlign='center';const m=o.m||'OJEK';x.fillText(m,cx+30,84);x.font='bold 24px sans-serif';x.fillText(m,0,112);x.fillText(m,W,112)}
  if(t=='perawat'){x.strokeStyle=k;x.lineWidth=4;x.beginPath();x.moveTo(cx-26,0);x.lineTo(cx,44);x.lineTo(cx+26,0);x.stroke();pocket(cx+16,92);x.fillStyle='#d03038';x.fillRect(cx+25,66,4,14);x.fillRect(cx+20,71,14,4);x.fillStyle='#f4f4f4';x.fillRect(cx-46,72,28,18);x.fillStyle='#246';x.fillRect(cx-43,76,22,3);x.fillRect(cx-43,82,16,2)}
  if(t=='hoodie'){x.fillStyle=shade(b,-.18);x.beginPath();x.moveTo(cx-44,170);x.lineTo(cx-30,130);x.lineTo(cx+30,130);x.lineTo(cx+44,170);x.lineTo(cx+44,206);x.lineTo(cx-44,206);x.fill();x.fillStyle=k;x.fillRect(cx-14,20,2.5,46);x.fillRect(cx+12,20,2.5,40);x.font='bold 20px sans-serif';x.textAlign='center';x.fillText(f.id=='gilang'?'GG EZ':'cape',cx,104)}
  if(t=='jaket'){zip();x.fillStyle=k;x.fillRect(cx-34,0,20,60);x.fillRect(cx+14,0,20,60);pocket(cx-52,130);pocket(cx+28,130)}
  if(t=='polisi'){btn(6,k);pocket(cx-48,66);pocket(cx+24,66);x.fillStyle=k;x.beginPath();for(let i=0;i<10;i++){const r=i%2?3:8,a=i*.628-1.57;x.lineTo(cx-36+Math.cos(a)*r,56+Math.sin(a)*r)}x.fill();x.fillStyle='#1a1a1a';x.fillRect(cx+22,54,30,9);x.fillStyle='#fff';x.font='bold 7px sans-serif';x.textAlign='center';x.fillText(f.id.toUpperCase().slice(0,6),cx+37,61);x.fillStyle='#14100c';x.fillRect(0,232,W,14);x.fillStyle=k;x.fillRect(cx-10,230,20,18)}
  if(t=='jas'){btn(5,'#222');for(let i=0;i<120;i++){x.globalAlpha=.4;x.fillStyle='#fff8d0';x.fillRect(R()*W,R()*H,2,4+R()*9)}x.globalAlpha=1}
  if(t=='seragam'){x.fillStyle=k;x.fillRect(0,150,W,22);x.fillStyle='#fff';x.fillRect(0,146,W,4);x.fillRect(cx-3,0,6,60);x.fillStyle=k;x.beginPath();x.moveTo(cx-30,0);x.lineTo(cx,34);x.lineTo(cx+30,0);x.fill();x.fillStyle='#fff';x.fillRect(cx+16,78,36,20);x.fillStyle='#c8202a';x.font='bold 9px sans-serif';x.textAlign='center';x.fillText('KASIR',cx+34,88);x.fillStyle='#fff';x.font='bold 22px sans-serif';const mm=o.m||'KEDIP';x.font=`bold ${mm.length>6?17:22}px sans-serif`;x.fillText(mm,0,90);x.fillText(mm,W,90)}
  if(t=='kebaya'){x.strokeStyle=k;x.lineWidth=5;x.beginPath();x.moveTo(cx-30,0);x.lineTo(cx,70);x.lineTo(cx+30,0);x.moveTo(cx,70);x.lineTo(cx,H);x.stroke();x.lineWidth=1.5;x.globalAlpha=.75;for(let a=0;a<9;a++)for(let b=0;b<9;b++){const X=a*30+(b%2)*15,Y=b*30;for(let q=0;q<5;q++){x.beginPath();x.arc(X+Math.cos(q*1.256)*5,Y+Math.sin(q*1.256)*5,3,0,7);x.stroke()}}x.globalAlpha=1;x.fillStyle=k;x.fillRect(0,232,W,24)}
  if(t=='dokter'){x.fillStyle=k;x.beginPath();x.moveTo(cx-22,0);x.lineTo(cx,110);x.lineTo(cx+22,0);x.fill();x.strokeStyle='#c8ccd0';x.lineWidth=3;x.beginPath();x.moveTo(cx,110);x.lineTo(cx,H);x.stroke();pocket(cx+22,150,1.2);pocket(cx-50,150,1.2);x.strokeStyle='#2a2e34';x.lineWidth=4;x.beginPath();x.moveTo(cx-24,6);x.quadraticCurveTo(cx-34,90,cx-8,104);x.moveTo(cx+24,6);x.quadraticCurveTo(cx+36,70,cx+26,120);x.stroke();x.fillStyle='#8a9098';x.beginPath();x.arc(cx+26,124,7,0,7);x.fill()}
  if(t=='montir'){zip();pocket(cx+20,70);x.fillStyle=k;x.fillRect(cx-50,70,34,14);x.fillStyle='#222';x.font='bold 11px sans-serif';x.textAlign='center';x.fillText('JONI',cx-33,81);for(let i=0;i<16;i++){x.globalAlpha=.6;x.fillStyle='#0e0c0a';x.beginPath();x.ellipse(R()*W,R()*H,4+R()*13,3+R()*8,R()*3,0,7);x.fill()}x.globalAlpha=1}
  if(t=='kurir'){zip();x.fillStyle=k;x.fillRect(0,120,W,13);x.fillRect(0,176,W,13);x.fillStyle='#1a1a1a';x.font='bold 24px sans-serif';x.textAlign='center';x.fillText(o.m,0,106);x.fillText(o.m,W,106);x.font='bold 13px sans-serif';x.fillText(o.m,cx+34,84)}
  if(t=='santa'){btn(4,'#e8c040');x.fillStyle=k;x.fillRect(cx-9,0,18,H);x.fillRect(0,228,W,28);x.fillStyle='#17110c';x.fillRect(0,176,W,18);x.fillStyle='#e8c040';x.fillRect(cx-13,173,26,24);x.fillStyle='#17110c';x.fillRect(cx-7,179,14,12)}
  if(t=='tulang'){x.fillStyle=k;for(const q of[cx,0,W]){x.fillRect(q-4,20,8,200);for(let i=0;i<6;i++){x.strokeStyle=k;x.lineWidth=6;x.beginPath();x.ellipse(q,52+i*20,40-i*2.5,9,0,.15,Math.PI-.15);x.stroke()}x.beginPath();x.ellipse(q,204,26,13,0,0,7);x.fill()}}}
 else{x.strokeStyle=shade(b,-.35);if(t=='celana'){x.lineWidth=2;x.beginPath();x.moveTo(W/4,0);x.lineTo(W/4,H);x.moveTo(W*3/4,0);x.lineTo(W*3/4,H);x.stroke();}}
 for(let i=0;i<34;i++){const px=R()*W,py=R()*H,l=30+R()*90;const g=x.createLinearGradient(px-7,0,px+7,0);g.addColorStop(0,'#0000');g.addColorStop(.5,R()<.6?'#0003':'#fff2');g.addColorStop(1,'#0000');x.fillStyle=g;x.save();x.translate(px,py);x.rotate((R()-.5)*.7);x.translate(-px,-py);x.fillRect(px-7,py,14,l);x.restore()}
 for(let i=0;i<900;i++){x.globalAlpha=.06;x.fillStyle=R()<.5?'#000':'#fff';x.fillRect(R()*W,R()*H,3,3)}x.globalAlpha=1;
 const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0000');g.addColorStop(1,'#0005');x.fillStyle=g;x.fillRect(0,0,W,H);return c}
function hairTex(col,s){const c=cv(128,128),x=c.getContext('2d'),R=rnd(s+9);x.fillStyle=col;x.fillRect(0,0,128,128);for(let i=0;i<420;i++){x.globalAlpha=.35;x.strokeStyle=R()<.55?shade(col,-.6):shade(col,.1);x.lineWidth=1+R();const a=R()*128;x.beginPath();x.moveTo(a,0);x.bezierCurveTo(a+6*R(),40,a-6*R(),80,a+(R()-.5)*14,128);x.stroke()}return c}
function eyeTex(black,old){const c=cv(128,64),x=c.getContext('2d');x.fillStyle=black?'#050304':old?'#c4b8a4':'#cfc8be';x.fillRect(0,0,128,64);if(black){x.fillStyle='#fff';x.fillRect(58,24,3,3);return c}
 x.strokeStyle='#b0504866';for(let i=0;i<14;i++){x.beginPath();x.moveTo(40+Math.random()*50,10+Math.random()*44);x.lineTo(64,32);x.stroke()}
 x.fillStyle='#2c170c';x.beginPath();x.arc(64,32,14,0,7);x.fill();x.fillStyle=old?'#6a6058':'#5a3218';x.beginPath();x.arc(64,32,12,0,7);x.fill();x.fillStyle='#070403';x.beginPath();x.arc(64,32,6,0,7);x.fill();x.fillStyle='#fff';x.fillRect(65,25,4,4);return c}
const L=(m,o={})=>new T.MeshLambertMaterial({map:tex(m),...o});
let SEED=1;
export function makeHuman(ch,opt={}){
 const f={fat:0,age:0,g:'m',...ch,seed:[...ch.id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)&0xffff||SEED++},b=new Buf,fem=f.g=='f',F=f.fat,hair=f.hair||{t:'rapi',c:'#1a1210'};
 f.nose=(fem?.82:1.02)+((f.seed%7)-3)*.05;
 const X=fem?.9:1,top=f.top,long=['kemeja','flanel','koko','ojol','hoodie','jaket','jas','batik','santa','tulang','kebaya','dokter','montir','kurir','polos'].includes(top.t),loose=['hoodie','jas','ojol','jaket'].includes(top.t)?1.12:1.03;
 const bel=F*.055,R=(y,rx,rz,bo,o={})=>({c:[0,y,o.z||0],rx,rz,b:bo,sq:2.35,...o});
 const jl=top.t=='jas'?.6:.0;
 b.loft('top',[R(.875-jl*.35,(fem?.176:.17)*loose+F*.03+jl*.07,(.122+bel*.7)*loose+jl*.05,['hips','spine',0],{z:bel*.35}),R(.95,(fem?.175:.168)*loose+F*.03,(.12+bel*.8)*loose,['hips','spine',.2],{z:bel*.4}),R(1.04,(fem?.142:.155)*loose+F*.045,(.104+bel)*loose,['hips','spine',.7],{z:bel*.55}),R(1.13,(fem?.137:.158)*loose+F*.045,(.104+bel)*loose,['spine','chest',.25],{z:bel*.5}),R(1.215,(fem?.15:.17)*loose+F*.03,(.112+bel*.6)*loose,['spine','chest',.75],{z:.004+bel*.2,fr:fem?.02:0,fx:.062,fs:.045}),R(1.275,(fem?.155:.179)*loose+F*.02,(.113+bel*.3)*loose,['chest'],{z:.002,fr:fem?.034:.006,fx:.064,fs:.045}),R(1.33,(fem?.156:.184)*loose,.106*loose,['chest'],{fr:fem?.018:.006,fx:.062,fs:.05}),R(1.385,(fem?.152:.178)*loose,.092*loose,['chest'],{z:-.006}),R(1.425,(fem?.118:.138)*loose,.08*loose,['chest'],{z:-.01}),R(1.455,.082,.07,['chest','neck',.4],{z:-.012}),R(1.475,.061,.062,['chest','neck',.7],{z:-.01}),R(1.468,.052,.053,['chest','neck',.7],{z:-.01})],{seg:26});
 // leher
 b.loft('skin',[[1.42,.055],[1.47,.05],[1.51,.048+F*.008],[1.56,.05+F*.008],[1.6,.054]].map(([y,r],i)=>({c:[0,y,-.012+i*.002],rx:r*(fem?.86:1.05),rz:r*(fem?.9:1.05),b:['neck','head',[0,.1,.45,.9,1][i]]})),{seg:14,v0:.42,v1:.5});
 for(const s of[1,-1]){const q=s>0?'L':'R',ua='ua'+q,fa='fa'+q,h='h'+q,m=1+F*.35,k=(fem?.84:1)*m,sl=long?loose*1.08:1;
  const arm=[[1.452,.132*X,.02,'c'],[1.443,.155*X,.046,'c',.5],[1.41,.18*X,.0575,ua],[1.35,.193*X,.055,ua],[1.28,.2*X,.05,ua],[1.21,.206*X,.0455,ua,fa,.12],[1.165,.21*X,.0425,ua,fa,.4],[1.125,.212*X,.0425,ua,fa,.7],[1.07,.216*X,.043,fa],[1.0,.22*X,.0375,fa],[.94,.222*X,.031,fa],[.905,.224*X,.0265,fa,h,.4]];
  const conv=(a,kk)=>({c:[a[1]*s,a[0],-.004+(a[0]<1.15?(1.15-a[0])*.05:0)],rx:a[2]*kk*.95,rz:a[2]*kk*1.05,b:a[3]=='c'?['chest',ua,a[4]||.2]:[a[3],a[4],a[5]]});
  const n=long?11:5;b.loft('sleeve',arm.slice(0,n+1).map(a=>conv(a,k*sl*(long?1.05:1.13))).reverse(),{seg:12});
  if(!long)b.loft('skin',arm.slice(3).map(a=>conv(a,k)).reverse(),{seg:12,v0:.42,v1:.5});
  // tangan + jari
  const hx=.224*X*s,hz=.008,hk=fem?.88:1.04,H=(y,z,rx,rz)=>({c:[hx,y,hz+z],rx:rx*hk,rz:rz*hk,b:[h]});
  b.loft('skin',[H(.822,.004,.011,.034),H(.84,.004,.014,.04),H(.87,.002,.0155,.038),H(.9,0,.017,.028),H(.925,0,.018,.022)],{seg:10,v0:.42,v1:.5});
  const nf=opt.jari||4;for(let i=0;i<nf;i++){const z=(-.028+i*(.075/nf))*hk+.006,l=[.058,.07,.074,.064,.06,.055][i]*hk,cu=-s*.012;const fg=(t,r)=>({c:[hx+cu*t*t*1.6,.832-l*t,hz+z],rx:r*hk,rz:r*hk*.95,b:[h]});b.loft('skin',[fg(1.05,.001),fg(1,.0055),fg(.7,.0074),fg(.5,.0078),fg(.25,.008),fg(0,.0085)],{seg:7,v0:.42,v1:.5})}
  const th=(t,r)=>({c:[hx-s*.012*t,.885-.055*t,hz+.03+.02*Math.sin(t*1.6)],rx:r,rz:r,b:[h]});b.loft('skin',[th(1.06,.001),th(1,.007),th(.6,.0088),th(.2,.011),th(0,.012)],{seg:7,v0:.42,v1:.5});
  // kaki
  const thb='th'+q,sh='sh'+q,ft='ft'+q,G=1+F*.22,pant=f.bot.t=='celana',leg=[[.075,.041,sh,ft,.35],[.13,.043,sh],[.25,.05,sh],[.35,.0585,sh],[.43,.052,thb,sh,.8],[.49,.0535,thb,sh,.5],[.55,.058,thb,sh,.15],[.68,.07,thb],[.8,.081,thb],[.89,.087,thb,'hips',.4],[.93,.075,thb,'hips',.8]],lx=y=>s*(.092-(y>.8?.006:0));
  const lr=(kk,add)=>leg.map(a=>({c:[lx(a[0]),a[0],a[0]<.45&&a[0]>.2?-.012:0],rx:a[1]*kk*G+add,rz:a[1]*kk*G*1.05+add,b:[a[2],a[3],a[4]]}));
  if(pant)b.loft('bot',lr(1.06,.011),{seg:14});else b.loft('skin',lr(fem?.92:1,0).slice(0,8),{seg:12,v0:.42,v1:.5});
  const S=(z,cy,rx,ry)=>({c:[s*.094+s*(z>.05?.004:0),cy,z],rx,rz:ry,b:[ft],sq:2.6}),sm=f.sandal?'skin':'shoe',e=f.sandal?.9:1;
  b.loft(sm,[S(-.072,.04,.003,.003),S(-.068,.042,.026*e,.034),S(-.04,.05,.035*e,.05),S(0,.052,.037*e,.052),S(.05,.042,.041*e,.041),S(.1,.032,.044*e,.031),S(.15,.026,.038*e,.0245),S(.178,.022,.02*e,.016),S(.183,.02,.002,.002)],{seg:12,ax:'z',...(f.sandal?{v0:.42,v1:.5}:{})});
  b.loft('sol',[S(-.08,.008,.002,.008),S(-.076,.008,.034,.009),S(0,.008,.041,.009),S(.1,.008,.048,.009),S(.165,.008,.04,.009),S(.192,.008,.002,.008)],{seg:10,ax:'z'});
  if(f.sandal)b.loft('sol',[S(.045,.045,.05,.047),S(.1,.034,.052,.037)],{seg:12,ax:'z'})}
 const bt=f.bot.t;if(bt=='celana')b.loft('bot',[R(.82,.13,.09,['hips']),R(.86,.17+F*.03,.112+bel*.5,['hips'],{z:bel*.3}),R(.97,.163+F*.03,.115+bel*.7,['hips'],{z:bel*.4})],{seg:20,v0:.9,v1:1});
 else{const sp=bt=='rokspan',y0=sp?.47:.09,w=sp?.145:bt=='sarung'?.17:.2,rr=[];for(let i=0;i<=9;i++){const t=i/9,y=y0+(.98-y0)*t;rr.push({c:[0,y,bel*.4*t],rx:w+(.172+F*.03-w)*t**.7,rz:w*.72+(.12+bel*.7-w*.72)*t**.7,b:['hips','hips',0],sq:2.3,sk:1-t,dy:a=>0})}
  b.loft('bot',rr,{seg:26});const g=b.g.bot,off=g.p.length/3-rr.length*27;for(let r=0;r<rr.length;r++)for(let j=0;j<=26;j++){const i=off+r*27+j,x=g.p[i*3],y=g.p[i*3+1],w2=ss(.92,.6,y)*.75*Math.min(1,.35+Math.abs(x)/.12),L2=x>0;const sh=ss(.5,.4,y);g.si[i*4]=B.hips;g.sw[i*4]=1-w2;g.si[i*4+1]=B[L2?(sh>.5?'shL':'thL'):(sh>.5?'shR':'thR')];g.sw[i*4+1]=w2}}
 if(hair.t=='jilbab')b.loft('hair',[[1.2,.2,.135],[1.27,.205,.14],[1.35,.2,.13],[1.42,.165,.115],[1.48,.112,.098],[1.54,.086,.094],[1.6,.08,.095]].map(([y,rx,rz],i)=>({c:[0,y,i<4?.006:.002],rx:rx*X*(1+F*.08),rz,b:[i>4?'head':'chest',i>4?'head':'neck',i==4?.6:0],sq:2.2,dy:i==0?a=>-.05*Math.cos(a)*-1*Math.sign(-Math.cos(a)>0?1:.3)*Math.max(0,-Math.cos(a)):0})),{seg:24});
 if(hair.t=='hood')b.loft('hair',[[1.4,.15,.115],[1.46,.118,.105],[1.52,.098,.1],[1.6,.09,.098]].map(([y,rx,rz],i)=>({c:[0,y,-.01],rx,rz,b:['chest','head',[0,.3,.8,1][i]]})),{seg:20});
 if(hair.t=='panjang'||hair.t=='gondrong'||hair.t=='bob'){const y0=hair.t=='panjang'?1.22:hair.t=='bob'?1.52:1.5,rr=[];for(let i=0;i<=8;i++){const t=i/8,y=y0+(1.68-y0)*t;rr.push({c:[0,y,-.052+.012*t-(1-t)*(hair.t=='panjang'?.045:0)],rx:(.05+.034*Math.min(1,t*2.2))*(hair.t=='panjang'?1.05:1),rz:.03+.022*Math.min(1,t*2),b:['head','chest',hair.t=='panjang'?(1-ss(.35,.75,t))*.8:0]})}b.loft('hair',rr,{seg:18})}
 if(hair.t=='sanggul'){const rr=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI;rr.push({c:[0,1.625-Math.cos(a)*.05,-.125],rx:.004+.058*Math.sin(a),rz:.004+.04*Math.sin(a),b:['head']})}b.loft('hair',rr,{seg:14})}
 if(hair.t=='ikat'){const rr=[];for(let i=0;i<=8;i++){const t=i/8;rr.push({c:[0,1.42+t*.26,-.135+.035*t*t-.0*t],rx:.006+.026*Math.sin(Math.min(1,t*1.1+.05)*2.7),rz:.006+.024*Math.sin(Math.min(1,t*1.1+.05)*2.7),b:['head']})}b.loft('hair',rr,{seg:10})}
 const skinCv=cv(64,64);{const x=skinCv.getContext('2d'),r=rnd(5);x.fillStyle=f.skin;x.fillRect(0,0,64,64);for(let i=0;i<260;i++){x.globalAlpha=.07;x.fillStyle=r()<.5?'#000':'#fff';x.fillRect(r()*64,r()*64,4,4)}}
 const sol=c=>{const q=cv(16,16),x=q.getContext('2d');x.fillStyle=c;x.fillRect(0,0,16,16);x.fillStyle='#0003';x.fillRect(0,0,16,3);return q};
 const M={skin:L(skinCv),top:L(clothTex(f.top,f,'top')),sleeve:L(clothTex(f.top.t=='kemeja'&&f.g=='f'?{c:f.top.k,t:'x'}:f.top,f,'sl')),bot:L(clothTex(f.bot,f,'bot')),shoe:L(sol(f.shoe||'#222')),sol:L(sol('#1c1a18')),hair:L(['jilbab','hood'].includes(hair.t)?clothTex({c:hair.c,t:'x'},f,'jl'):hairTex(hair.t=='topi'||hair.t=='peci'||hair.t=='helm'||hair.t=='udeng'?(f.age>.8?'#b8b2a8':'#17110f'):hair.c,f.seed),{side:T.DoubleSide})};
 const[geo,ml]=b.build(M);const bones=BN.map(n=>{const o=new T.Bone;o.name=n;return o});BN.forEach((n,i)=>{const p=BP[n],par=p[3];let x=p[0]*(Math.abs(p[0])>.15?X:1);if(par<0){bones[i].position.set(x,p[1],p[2])}else{const q=BP[BN[par]],qx=q[0]*(Math.abs(q[0])>.15?X:1);bones[i].position.set(x-qx,p[1]-q[1],p[2]-q[2]);bones[par].add(bones[i])}});
 const mesh=new T.SkinnedMesh(geo,ml);mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;
 const g=new T.Group;g.add(mesh);const bo=Object.fromEntries(BN.map((n,i)=>[n,bones[i]])),HB=bo.head,head=new T.Group;head.position.set(0,.075,.014);head.scale.setScalar(f.g=='f'?1.13:1.1);HB.add(head);
 const fm=L(faceTex(f)),fb=opt.lite?null:L(faceTex(f,1)),hm=new T.Mesh(headGeo(f),fm);hm.morphTargetInfluences=[0];head.add(hm);
 const add=(geo,mat,x=0,y=0,z=0,par=head)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);return m};
 const eyes=[],lids=[],eg=new T.SphereGeometry(.0128,16,12);eg.rotateY(-Math.PI/2);const em=new T.MeshLambertMaterial({map:tex(eyeTex(0,f.age>.8)),emissive:'#fff',emissiveIntensity:.02}),bm=new T.MeshBasicMaterial({map:tex(eyeTex(1))}),wm=new T.MeshBasicMaterial({color:'#e9e4da'});
 const lm=new T.MeshLambertMaterial({color:shade(f.skin,f.menor?-.35:-.14)}),lg=new T.SphereGeometry(.0138,14,8,0,Math.PI*2,0,Math.PI/2);
 for(const s of[1,-1]){const i=inv(s*EX,EY,f),z=surf(i.a,i.t,f)[2]-.0058;eyes.push(add(eg,em,s*EX,EY,z));const l=add(lg,lm,s*EX,EY,z);l.rotation.x=-.42;lids.push(l);
  const er=add(new T.SphereGeometry(1,10,8),M.skin,s*(HW*.99),-.004,-.006);er.scale.set(.009,.029,.017);er.rotation.set(.15,s*.35,s*-.12);const ei=add(new T.SphereGeometry(1,8,6),new T.MeshLambertMaterial({color:shade(f.skin,-.35)}),s*(HW*.99+.0045),-.003,-.001);ei.scale.set(.006,.018,.009)}
 const MT={},mt=s=>MT[s]??=new T.MeshLambertMaterial({map:tex(mouthTex(f,s)),transparent:true,alphaTest:.25,polygonOffset:true,polygonOffsetFactor:-2});
 const mouth=add(patch(f,-.053,.053,MY-.0265,MY+.0265,22,10,.0012,1),mt('tutup'));mouth.morphTargetInfluences=[0];
 // rambut / penutup kepala
 const ht=hair.t,noise=(x,y,z)=>Math.sin(x*190+z*120)*Math.sin(y*160+z*90)*.0016;
 const line=(x,y,z)=>{const fr=z>0?ss(.0,.07,z):0;const sideY=z>-.01&&z<.03?.022:-.035;return z>.02?(.058+(fem?-.002:.004)-Math.abs(x)*.32*(ht=='gondrong'?1.2:.4)+(ht=='botak'?.06:0)):z>-.02?(ht=='botak'?.01:.012+(z+.02)*.9):-.066};
 let th=ht=='cepak'?.004:ht=='botak'?.003:ht=='gondrong'||ht=='panjang'||ht=='bob'?.015:.009;const capd=['topi','peci','helm','udeng'].includes(ht);if(capd)th=.004;
 if(!['jilbab','hood','helm'].includes(ht)){const cut=(x,y,z)=>y<line(x,y,z)||(ht=='botak'&&y>.055);add(headGeo(f,(x,y,z)=>th*(ht=='rapi'?1+.5*ss(.02,.1,y)*(z>0?1.4:1):1)+noise(x,y,z)*(th>.005?1.4:.5)+(y>.06&&!capd?.003:0),cut),M.hair)}
 if((ht=='panjang'||ht=='bob')&&!opt.nofringe){for(const s of[1,-1]){const e=ht=='bob'?-.085:-.13,pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push(new T.Vector3(s*(.03+.05*Math.sin(t*1.7)),.085-t*(.085-e),.068-.055*t))}const m=add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.0125,7),M.hair);m.scale.z=1}}
 if(ht=='gondrong'){for(let k=-3;k<=3;k++){const x=k*.017,pts=[[x*.8,.105,.05],[x*1.05,.082,.088],[x*1.3+.006,.05-.006*Math.abs(k%2),.098-Math.abs(k)*.009]].map(p=>new T.Vector3(...p));add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),7,.0105,6),M.hair).scale.set(1,1,1)}}
 const shell=(o,cx,cy,rx,ry,mat)=>add(headGeo(f,(x,y,z)=>o+(z<0&&y<0?.012:0),(x,y,z)=>z>.0&&((x/rx)**2+((y-cy)/ry)**2<1)),mat);
 if(ht=='jilbab')shell(.0105,0,-.012,.054,.074,M.hair);if(ht=='hood')shell(.02,0,-.01,.058,.082,M.hair);
 const cm=c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide});
 if(ht=='peci')add(new T.CylinderGeometry(.079,.0845,.062,22),cm('#141216'),0,.088,-.006).scale.z=1.17;
 if(ht=='topi'){const d=add(new T.SphereGeometry(.086,22,10,0,7,0,1.5),cm(hair.c),0,.052,-.004);d.scale.set(1,.92,1.18);const br=add(new T.CylinderGeometry(.07,.07,.005,20,1,false,-Math.PI/2,Math.PI),cm(shade(hair.c,-.25)),0,.054,.078);br.scale.set(1.0,1,1.15);br.rotation.x=.14;const bd=add(new T.BoxGeometry(.034,.022,.004),cm(f.id=='surya'?'#d8b84a':'#e8e0d0'),0,.085,.092);bd.rotation.x=-.3}
 if(ht=='udeng'){const w=cm(hair.c);const t=add(new T.CylinderGeometry(.078,.083,.034,22,1,true),w,0,.07,-.004);t.scale.z=1.2;const k=add(new T.ConeGeometry(.026,.07,8),w,.006,.108,.082);k.scale.z=.45;k.rotation.z=-.2;const t2=add(new T.TorusGeometry(.081,.007,6,22),cm('#c8a030'),0,.056,-.004);t2.rotation.x=Math.PI/2;t2.scale.set(1,1.18,1)}
 let helm=null;if(ht=='helm'){helm=new T.Group;head.add(helm);const hmM=new T.MeshLambertMaterial({color:hair.c,side:T.DoubleSide,emissive:hair.c,emissiveIntensity:.08});const s=add(headGeo(f,(x,y,z)=>.034,(x,y,z)=>z>0&&y<.046&&Math.abs(x)<.062&&y>-.2),hmM,0,.004,0,helm);const st=add(new T.TorusGeometry(.118,.004,6,24,Math.PI),cm('#eee'),0,.02,-.0,helm);const v=add(new T.CylinderGeometry(.114,.114,.045,18,1,true,-1.05,2.1),new T.MeshLambertMaterial({color:'#223',transparent:true,opacity:.5,side:T.DoubleSide}),0,.075,.016,helm);v.rotation.x=-.25;const tl=add(new T.BoxGeometry(.05,.018,.003),cm('#fff'),0,.112,.108,helm);tl.rotation.x=-.5}
 if(hair.bunga)for(let i=0;i<9;i++){const a=-1.5+i*.375;add(new T.SphereGeometry(.0105,7,5),new T.MeshLambertMaterial({color:i%2?'#fff6e8':'#e8c84a'}),Math.sin(a)*.083,.098+Math.cos(a)*.012,-.012)}
 if(f.kaca){const m=cm('#1a1614');for(const s of[1,-1]){const t=add(new T.TorusGeometry(.0205,.0019,6,18),m,s*EX,EY-.002,.099);t.rotation.y=s*.2;const l=add(new T.CircleGeometry(.0195,14),new T.MeshLambertMaterial({color:'#cfe0ea',transparent:true,opacity:.17}),s*EX,EY-.002,.0985);l.rotation.y=s*.2;const g=add(new T.BoxGeometry(.002,.003,.1),m,s*.068,EY,.045);g.rotation.y=s*-.16}add(new T.BoxGeometry(.018,.002,.002),m,0,EY+.002,.103)}
 let mask=null;if(opt.mask||f.mask&&opt.mask!==false){mask=new T.Group;head.add(mask);const c=cv(128,96),x=c.getContext('2d');x.fillStyle='#8fc0d0';x.fillRect(0,0,128,96);x.fillStyle='#d8ecf0';x.fillRect(0,0,128,7);x.fillRect(0,88,128,8);x.fillStyle='#6a9cb0';for(let i=20;i<84;i+=17){x.fillRect(4,i,120,3);x.fillStyle='#a8d4e0';x.fillRect(4,i+3,120,2);x.fillStyle='#6a9cb0'}
  add(patch(f,-.0535,.0535,-.098,-.004,18,14,(x,y)=>.006+.006*Math.exp(-((x/.03)**2)-(((y+.045)/.035)**2)),0),L(c,{side:T.DoubleSide}),0,0,.001,mask);for(const s of[1,-1])for(const y of[-.012,-.085]){const q=new T.CatmullRomCurve3([new T.Vector3(s*.053,y,.05),new T.Vector3(s*.071,y*.6-.004,.02),new T.Vector3(s*.079,y>-.05?.012:-.02,-.008)]);add(new T.TubeGeometry(q,6,.0014,4),cm('#e8f0f2'),0,0,0,mask)}}
 g.scale.setScalar(f.h||1);
 const H={fm,skin:M.skin,topM:M.top,g,mesh,bo,head,eyes,lids,mouth,mask,helm,f,ph:Math.random()*9,t:Math.random()*9,blinkT:2,talk:0,speed:0,rev:0,kind:null,jaw:0,hand:0,ms:'',look:new T.Vector2,lookT:new T.Vector2,maskOff:0,helmOff:0,nod:0,carry:0,
  setMouth(s){if(s!=this.ms){this.ms=s;mouth.material=mt(s)}},
  update(dt){this.t+=dt;const t=this.t,o=bo,r=this.rev,k=this.kind,w=Math.min(1,this.speed/1.1);this.ph+=dt*(3.2+this.speed*3.4)*Math.min(1,this.speed*3);const p=this.ph,S=Math.sin(p),C=Math.cos(p),bk=f.bungkuk||0;
   const A=w*.55;o.thL.rotation.x=-S*A;o.thR.rotation.x=S*A;o.shL.rotation.x=Math.max(0,C)*A*1.75+.04;o.shR.rotation.x=Math.max(0,-C)*A*1.75+.04;o.ftL.rotation.x=-.25*S*w*.5;o.ftR.rotation.x=.25*S*w*.5;o.ftL.rotation.y=o.ftR.rotation.y=this.kb?Math.PI:0;o.faL.scale.y=o.faR.scale.y=this.pj?1.65:1;
   const br=Math.sin(t*1.7)*.012;o.hips.position.y=.94-Math.abs(S)*.022*w;o.hips.rotation.y=S*.09*w;o.hips.rotation.z=C*.025*w+Math.sin(t*.6)*.012*(1-w);o.spine.rotation.set(.02+bk*.7+br,-S*.12*w,-Math.sin(t*.6)*.012);o.chest.rotation.set(bk*.7+br,0,0);
   const lean=k=='lean'?r*.85:0;o.spine.rotation.x+=lean*.6;o.chest.rotation.x+=lean*.4;
   const ar=(U,Fa,s,sw)=>{const cr=this.carry;U.rotation.set(sw*A*.75-.03-cr*.75,0,s*(.075+f.fat*.09)+s*cr*-.12);Fa.rotation.set(-.16-.25*w-cr*.95,0,0)};ar(o.uaL,o.faL,1,S);ar(o.uaR,o.faR,-1,-S);
   if(this.talk>0&&w<.1){const q=Math.sin(t*3.1)*.5+.5;o.uaR.rotation.x-=.25*q;o.faR.rotation.x-=.75*q+.3}
   const h=this.hand;if(h>0){o.uaR.rotation.x+=(-.95-o.uaR.rotation.x)*h;o.uaR.rotation.z+=(.12-o.uaR.rotation.z)*h;o.faR.rotation.x+=(-2.25-o.faR.rotation.x)*h;o.faR.rotation.y=.5*h}else o.faR.rotation.y=0;
   this.look.lerp(this.lookT,1-Math.exp(-dt*7));const lx=T.MathUtils.clamp(this.look.x,-1.1,1.1),ly=T.MathUtils.clamp(this.look.y,-.6,.6);o.neck.rotation.set(-bk*.6-lean*.45+ly*.3,lx*.35,0);o.head.rotation.set(-bk*.6-lean*.5+ly*.6+Math.sin(t*.9)*.015+(this.talk>0?Math.sin(t*6.3)*.035:0),lx*.55,Math.sin(t*.7)*.015);
   if(k=='twist'){o.head.rotation.z+=r*1.75;o.neck.rotation.z=r*.45}else if(k=='putar'){o.head.rotation.y+=r*2.6;o.neck.rotation.z=0}else o.neck.rotation.z=0;
   o.head.position.y=.08+(k=='leher'?r*.42:0);o.chest.position.y=.18+(k=='jangkung'?r*.42:0);head.scale.setScalar((fem?1.13:1.1)*(1+(k=='kepala'?r*.75:0)));if(k=='bengkok'){o.spine.rotation.z+=r*1.05;o.neck.rotation.z-=r*.5}for(const e of eyes)e.scale.setScalar(1+(k=='melotot'?r*.75:0));if(k=='leher')o.head.rotation.z+=Math.sin(t*2)*.25*r;
   this.blinkT-=dt;if(this.blinkT<-.13)this.blinkT=1.5+Math.random()*4;const bl=this.blinkT<0&&!r?1:0;for(const l of lids){const T2=k&&r>.3?-1.0:bl?.95:-.2+f.age*.18+(f.panda?.22:0);l.rotation.x+=(T2-l.rotation.x)*Math.min(1,dt*30)}
   const sac=Math.sin(t*.37)>.8?.2:0;for(const e of eyes)e.rotation.set(T.MathUtils.clamp(this.look.y-ly*.9,-.3,.3)*.8,T.MathUtils.clamp((this.look.x-lx*.9)*1.2+sac,-.55,.55),0);
   const on=r>.35;const em2=k=='hitam'&&on?bm:k=='abu'&&on?wm:em;eyes.forEach(e=>{e.material=em2;e.visible=!(k=='blank'&&on)});lids.forEach(e=>e.visible=!(k=='blank'&&on));hm.material=k=='blank'&&on&&fb?fb:fm;const gr=k=='abu'?r:0;fm.color.setRGB(1-gr*.5,1-gr*.42,1-gr*.4);M.skin.color.copy(fm.color);
   let ms='tutup';if(this.talk>0){this.talk-=dt;const q=Math.sin(t*17)+Math.sin(t*11.3);ms=q>.7?'buka':q>-.5?'dikit':'tutup'}if(f.senyum&&0)ms='tutup';let J=0;
   if(on){if(k=='robek'){ms='robek';J=.25+.15*Math.sin(t*3)}else if(k=='senyum'){ms='senyum'}else if(k=='gigi'||k=='scare'){ms='robek';J=.6}}
   if(k=='scare'&&r){J=1.1+Math.sin(t*50)*.1}mouth.visible=!(k=='blank'&&on);this.setMouth(ms);this.jaw+=(J-this.jaw)*Math.min(1,dt*14);hm.morphTargetInfluences[0]=mouth.morphTargetInfluences[0]=this.jaw;
   if(mask){const d=Math.max(this.maskOff,k=='robek'?r:0,k=='scare'?1:0);mask.position.set(0,-.062*d,.006*d-.004*Math.sin(d*3.14));mask.scale.set(1-.1*d,1-.45*d,1-.02*d);mask.rotation.x=.35*d}
   if(helm){helm.position.y=this.helmOff*.05;helm.rotation.x=-this.helmOff*.75}},
  dispose(){g.traverse(o=>{o.geometry?.dispose();for(const m of[o.material].flat())if(m){m.map?.dispose();m.dispose()}});for(const s in MT){MT[s].map.dispose();MT[s].dispose()}for(const m of[em,bm])m.map.dispose();mesh.skeleton.dispose()}};
 H.update(.016);return H}
