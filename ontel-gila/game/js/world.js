// Dunia: kampung, sawah, sungai, kota, lapangan stunt. Tinggi tanah sama dipakai fisika dan gambar.
import * as THREE from 'three';
import {V,Kit,param,tex,worldUV} from './geo.js';
import {glb} from './rider.js';
import {glowTex} from './bike.js';
const PI=Math.PI,St=THREE.MeshStandardMaterial;
const satuSisi=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))};
let seed=7;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;export const reseed=n=>seed=n;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const hsh=(x,z)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n)};
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hsh(i,j),hsh(i+1,j),u),mix(hsh(i,j+1),hsh(i+1,j+1),u),v)*2-1}
const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1+9,z*2.1)*.28+noise(x*4.3,z*4.3+5)*.17;
import {MAP,PT,KAWAH} from './peta.js';
export const SIZE=PT.SIZE;const mk=(p,loop=true)=>new THREE.CatmullRomCurve3(p.map(q=>V(q[0],0,q[1])),loop,'centripetal');
export const ROADS={};for(const k in PT.roads){const q=PT.roads[k];ROADS[k]={c:mk(q.p,!!q.loop),w:q.w,loop:!!q.loop,bmx:q.bmx}}
export const riverX=PT.river;const low=(x,z)=>PT.low(x,z,fbm);
export const RES=PT.RES,N=Math.round(SIZE*2/RES)+1;
export const H=new Float32Array(N*N),RD=new Float32Array(N*N).fill(99),RH=new Float32Array(N*N),BH=new Float32Array(N*N);
const id=(i,j)=>j*N+i;
function samp(A,x,z){const u=clamp((x+SIZE)/RES,0,N-1.001),v=clamp((z+SIZE)/RES,0,N-1.001),i=u|0,j=v|0,f=u-i,g=v-j;return mix(mix(A[id(i,j)],A[id(i+1,j)],f),mix(A[id(i,j+1)],A[id(i+1,j+1)],f),g)}
export const ground=(x,z)=>samp(H,x,z);export const roadDist=(x,z)=>samp(RD,x,z);
export const WATER=-1.15;
const gunduk=(L,i)=>{let h=0;for(const[a,j]of L){const d=i-a;if(j=='r'){if(d>=0&&d<24)h=Math.max(h,.62*Math.pow(Math.sin(d/8*PI),2))}else if(d>=0&&d<17)h=Math.max(h,1.35*(d<6?ss(0,6,d):d>10?ss(17,10,d):1))}return h};
export function buildHeights(){
  for(const n in ROADS){const r=ROADS[n];r.len=r.c.getLength();r.c.arcLengthDivisions=600;r.c.updateArcLengths();const k=Math.ceil(r.len);r.s=[];
    for(let i=0;i<=k;i++){const p=r.c.getPointAt(Math.min(1,i/k)),t=r.c.getTangentAt(Math.min(1,i/k));r.s.push({i,x:p.x,z:p.z,tx:t.x,tz:t.z,y:low(p.x,p.z)})}
    for(let it=0;it<25;it++)for(let i=0;i<=k;i++){const a=r.s[r.loop?(i-1+k)%k:Math.max(0,i-1)].y,b=r.s[r.loop?(i+1)%k:Math.min(k,i+1)].y;r.s[i].y=(a+b+r.s[i].y*2)/4}
    for(const p of r.s){p.y=Math.max(p.y,MAP==2?.35:-.2);p.b=r.bmx?gunduk(r.bmx,p.i):0;const a=Math.round((p.x+SIZE)/RES),b=Math.round((p.z+SIZE)/RES);for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){const q=a+i,w=b+j;if(q<0||w<0||q>=N||w>=N)continue;const d=Math.hypot(q*RES-SIZE-p.x,w*RES-SIZE-p.z),o=id(q,w);if(d<RD[o]){RD[o]=d;RH[o]=p.y;BH[o]=p.b}}}if(r.bmx)for(const p of r.s)p.y+=p.b}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i*RES-SIZE,z=j*RES-SIZE,o=id(i,j);let h=low(x,z);
    const [bx,bz,br]=PT.batas,r=Math.hypot(x-bx,z-bz);if(MAP!=2)h+=ss(br-20,br+90,r)*(16+46*Math.abs(fbm(x/75,z/75)));h+=noise(x/9,z/9)*.12*ss(8,20,RD[o]);if(MAP==1){
    if(x<-122&&x>-176&&z>-55&&z<78){const t=Math.floor((x+176)/13.5);h=mix(h,-.35+(3-t)*.35,1)}// sawah
    // bukit loncat
    const hx=x-14,hz=z-232;h=mix(h,24,ss(42,14,Math.hypot(hx,hz*.8)));
    if(z>174&&z<218&&Math.abs(x-14)<9){const u=clamp((214-z)/38,0,1),f=u<.76?Math.pow(1-u/.76,1.25):0;h=mix(h,Math.min(h,24*f-.6*ss(0,.06,u)),ss(8,4.2,Math.abs(x-14)))}
    const rv=Math.abs(x-riverX(z));h=mix(h,-3.2,ss(11,5,rv));}
    const d=RD[o];if(d<16)h=mix(RH[o],h,ss(5.4,15,d))+BH[o]*ss(6,3.6,d);
    H[o]=h}
}
const surfs=[];export const solids=[],circles=[],ramps=[],loops=[];
// tinggi permukaan di bawah titik y (ramp ikut dihitung)
const kampungJ=MAP==1?(x,z)=>z<-100&&z>-175&&x>-88&&x<92:MAP==2?(x,z)=>z>205&&Math.abs(x-40)<120||x>40&&x<215&&Math.abs(z)<100:(x,z)=>z>250&&Math.abs(x)<110||x>170&&x<310&&Math.abs(z)<95,kotaJ=MAP==1?(x,z)=>x>132&&Math.abs(z)<150:()=>false,timurJ=(x,z)=>MAP==1&&x>92&&x<130&&Math.abs(z)<88;
export const trotoar=(x,z)=>{if(!(kampungJ(x,z)||kotaJ(x,z)||timurJ(x,z)))return 0;const d=roadDist(x,z);return .14*ss(3.5,3.9,d)*(kotaJ(x,z)?1:ss(6.5,6.1,d))};
export function surface(x,z,y=99){let h=ground(x,z)+trotoar(x,z),k=null;for(const r of ramps){const dx=x-r.x,dz=z-r.z;if(Math.abs(dx)>r.R||Math.abs(dz)>r.R)continue;const l=dx*r.sn+dz*r.cs,w=dx*r.cs-dz*r.sn;if(l<0||l>r.L||Math.abs(w)>r.w/2)continue;const t=r.y+r.f(l/r.L)*r.H;if(t>h&&y>t-.75){h=t;k=r}}return{h,k}}
export function rampWall(x,z,y){for(const r of ramps){const dx=x-r.x,dz=z-r.z;if(Math.abs(dx)>r.R||Math.abs(dz)>r.R)continue;const l=dx*r.sn+dz*r.cs,w=dx*r.cs-dz*r.sn;if(l<0||l>r.L||Math.abs(w)>r.w/2)continue;if(r.y+r.f(l/r.L)*r.H>y+.75)return r}return null}

function canvasTex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
export const M={};
export function initMats(){Object.assign(M,{
  wall:new St({map:tex('plaster',.35),vertexColors:true,roughness:.9}),plain:new St({vertexColors:true,roughness:.7}),
  brick:new St({map:tex('brick',.5),color:0xe8a58c,roughness:.9}),roof:new St({map:tex('roof',.28),normalMap:tex('roof_n',.28,false),roughness:.85}),
  wood:new St({map:tex('planks',.4),color:0xb98a63,roughness:.75}),dark:new St({map:tex('oldplanks',.5),color:0xc0a48c,roughness:.8}),
  iron:new St({map:tex('iron',.4),color:0xc3ccd2,roughness:.5,metalness:.5}),bamboo:new St({map:tex('bamboo',.5),roughness:.8}),
  conc:new St({map:tex('concrete',.25),color:0xd9d6cf,roughness:.95}),glass:new St({color:0x223038,metalness:.7,roughness:.08,emissive:0xffc46b,emissiveIntensity:0}),
  black:new St({color:0x1a1b1e,roughness:.6}),metal:new St({color:0xaab0b6,metalness:.9,roughness:.35}),lamp:new St({color:0xfff2cf,emissive:0xffd58a,emissiveIntensity:.1}),
  gold:new St({color:0xf0b93a,metalness:1,roughness:.22}),white:new St({color:0xf3f1ea,roughness:.6}),
  rplank:new St({map:tex('planks',.35),normalMap:tex('planks_n',.35,false),roughness:.7,side:2}),rside:new St({map:tex('oldplanks',.5),color:0xffc27a,roughness:.85,side:2}),
})}
const tint=(g,hex)=>{const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
class TKit extends Kit{ // Kit yang nyimpen warna per titik & uv dunia
  add(m,g,mat){if(mat)g.applyMatrix4(mat);if(this.X)g.applyMatrix4(this.X);if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}
    for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);if(!this.keepUV)worldUV(g,1);
    if(m=='wall'||m=='plain'||m=='cloth')tint(g,this.col||'#fff');g.computeBoundingBox();const c=g.boundingBox.getCenter(V(0,0,0));(this.b[m+'@'+Math.floor((c.x+330)/94)+'_'+Math.floor((c.z+330)/94)]??=[]).push(g);return g}
  place(x,y,z,ry){this.X=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),ry),V(1,1,1));this.ox=x;this.oy=y;this.oz=z;this.ry=ry;return this}
  solid(w,d,x=0,z=0,h=9){const c=Math.cos(this.ry),s=Math.sin(this.ry);solids.push({x:this.ox+x*c+z*s,z:this.oz-x*s+z*c,w:w/2,d:d/2,c,s,y:(this.oy||0)+h})}
}
function hipRoof(k,w,d,y,h,o=.7,m='roof'){const a=w/2+o,b=d/2+o,r=Math.max(.2,(w-d)/2+ .6),p=[[-a,y,-b],[a,y,-b],[a,y,b],[-a,y,b],[-r,y+h,0],[r,y+h,0]],q=(...i)=>{const g=new THREE.BufferGeometry(),v=[],u=[];for(let j=1;j<i.length-1;j++)for(const t of[i[0],i[j],i[j+1]])v.push(...p[t]);const e=V(...p[i[1]]).sub(V(...p[i[0]])).normalize();const nrm=V(...p[i[1]]).sub(V(...p[i[0]])).cross(V(...p[i[2]]).sub(V(...p[i[0]]))).normalize(),f=nrm.clone().cross(e);for(let j=0;j<v.length;j+=3){const s=V(v[j],v[j+1],v[j+2]);u.push(s.dot(e),s.dot(f))}g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.computeVertexNormals();const kp=k.keepUV;k.keepUV=true;k.add(m,g);k.keepUV=kp};
  q(3,2,5,4);q(1,0,4,5);q(2,1,5);q(0,3,4);k.box('dark',a*2,.14,b*2,0,y-.05,0);k.cyl(m=='roof'?'brick':'metal',.11,r*2+.2,0,y+h+.02,0,0,0,PI/2,8)}
function win(k,x,y,z,w=1.1,h=1.25,ry=0){k.col='#f6f1e4';k.box('plain',w+.2,h+.2,.1,x,y,z,0,ry);k.box('glass',w,h,.12,x,y,z,0,ry);k.box('plain',.06,h,.15,x,y,z,0,ry);k.box('plain',w,.06,.15,x,y+h*.12,z,0,ry);k.box('conc',w+.35,.09,.26,x,y-h/2-.12,z,0,ry)}
const PASTEL=['#f4e3c1','#bfe0d4','#f7c8a8','#cfe0ef','#f2d16b','#e9b7b0','#dfe8c8','#ffffff'];
function house(k,o){const{w=8.5,d=7,col=PASTEL[rnd()*8|0],h=3.1}=o;
  k.box('conc',w+1.2,.35,d+3,0,.17,.9);k.col=col;k.box('wall',w,h,d,0,h/2+.3,0);k.col=new THREE.Color(col).multiplyScalar(.55).getStyle();k.box('wall',w+.06,.7,d+.06,0,.68,0);
  hipRoof(k,w,d,h+.3,2.3);
  // teras
  for(const s of[-1,-.36,.36,1]){k.box('conc',.42,.7,.42,s*(w/2-.2),.7,d/2+1.95);k.col='#fbf7ec';k.cyl('plain',.13,h-1.2,s*(w/2-.2),h/2+.43,d/2+1.95,0,0,0,10)}
  k.at('roof',new THREE.BoxGeometry(w+1.2,.12,2.9),0,h+.12,d/2+1.15,.2);
  if(!o.garasi){k.box('dark',1.15,2.2,.12,0,1.42,d/2+.02);k.sph('gold',.04,.42,1.4,d/2+.12)}
  win(k,-w*.3,1.75,d/2+.03);if(!o.garasi)win(k,w*.3,1.75,d/2+.03);win(k,-w/2-.02,1.8,-.8,1.1,1.25,PI/2);win(k,w/2+.02,1.8,-.8,1.1,1.25,PI/2);
  for(let i=0;i<9;i++)if(Math.abs(i-4)>1)k.box('dark',.06,.6,.06,(i-4)*w/9.2,.7,d/2+1.95);k.box('dark',w*.33,.07,.1,-w*.33,1.02,d/2+1.95);k.box('dark',w*.33,.07,.1,w*.33,1.02,d/2+1.95);
  for(const s of[-1,1]){k.cyl('brick',.2,.34,s*(w/2+.1),.55,d/2+2.75,0,0,0,10,.27);k.col='#3d8b3d';for(let i=0;i<7;i++)k.at('plain',new THREE.SphereGeometry(.13,6,5),s*(w/2+.1)+(rnd()-.5)*.3,.9+rnd()*.35,d/2+2.75+(rnd()-.5)*.3,rnd()*3,0,0,[.8,1.5,.8])}
  if(o.pagar){const z=o.pagar,c=new THREE.Color(col).lerp(new THREE.Color('#fff'),.15).getStyle(),L=w/2+1.2;for(const s of[-1,1]){const a=1.15,m=s*(a+L)/2,ln=L-a;k.col=c;k.box('wall',ln,.75,.18,m,.37,z);k.box('conc',ln+.06,.07,.26,m,.78,z);for(const x of[s*a,s*L,m]){k.box('wall',.34,1.45,.34,x,.72,z);k.box('conc',.44,.09,.44,x,1.48,z)}for(let i=1;i<ln/.17;i++){const x=s*a+s*i*.17;if(Math.abs(x-m)>.2)k.box('black',.022,.55,.022,x,1.06,z)}k.box('black',ln,.03,.03,m,1.3,z);k.solid(ln+.2,.3,m,z);k.col=c;k.box('wall',.16,1.1,z+d/2,s*(L),.55,(z-d/2)/2);k.solid(.2,z+d/2,s*L,(z-d/2)/2)}
    if(rnd()<.6){for(let i=0;i<10;i++){k.box('black',.025,1.1,.025,-1.0+i*.1,.6,z-.02-.0)}k.box('black',1,.04,.04,-.55,1.15,z-.02);k.box('black',1,.04,.04,-.55,.12,z-.02)}}
  k.solid(w+.3,d+.3)}
export const NAMA=['TOKO MAJU JAYA','WARTEG BAHAGIA','FOTOKOPI KILAT','APOTEK SEHAT','BAKSO MANTAP','PULSA & KUOTA','MIE AYAM PAKDE','SALON CANTIK','ES TEH JUMBO','TOKO KAIN RAPI','WARUNG BU TINI','BENGKEL UDIN','SATE MADURA','MINIMARKET 24','TOKO BUKU ILMU','NASI PADANG'];
let signT;function sign(k,i,x,y,z,w,h){const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv,c=i%2,r=i>>1;for(let q=0;q<4;q++)u.setXY(q,(u.getX(q)+c)/2,1-(r+1-u.getY(q))/8);g.translate(x,y,z);const kp=k.keepUV;k.keepUV=true;k.add('sign',g);k.keepUV=kp;k.box('black',w+.12,h+.12,.1,x,y,z-.07)}
function ruko(k,i,fl,w=6){const d=9,f=3.5,h=fl*f,c=['#e8d5b0','#9cc9c2','#e7a977','#c7d6e6','#e2c14f','#d99a94','#c9d4a4','#efeae0'][i*5%8];
  k.col=c;k.box('wall',w,h,d,0,h/2,0);k.col='#f7f3e8';k.box('wall',w+.1,.3,d+.3,0,h+.1,0);k.box('conc',w,.2,2.4,0,.1,d/2+1.1);
  for(const s of[-1,1])k.box('wall',.3,h,.35,s*(w/2-.15),h/2,d/2+.1);
  const open=i%3!=1;if(open){k.box('black',w-.9,2.6,.1,0,1.4,d/2+.01);k.box('iron',w-.8,.5,.3,0,2.75,d/2+.12);k.box('wood',w-1.6,.95,.6,-.2,.65,d/2+.25);for(let j=0;j<8;j++){k.col=['#d7263d','#f5c518','#2e86de','#27ae60'][j%4];k.box('plain',.34,.3+rnd()*.25,.3,-w/2+1.1+j*.5,1.28,d/2+.25)}}else k.box('iron',w-.8,2.7,.12,0,1.4,d/2+.04);
  k.at('iron',new THREE.BoxGeometry(w-.1,.06,1.9),0,3.02,d/2+1.0,.16);sign(k,i%16,0,3.75,d/2+.32,w-.6,.95);
  for(let q=1;q<fl;q++){const y=q*f;for(const s of[-1,1])win(k,s*w*.24,y+1.9,d/2+.03,1.3,1.4);if(i%2){k.box('conc',w-.4,.14,1.1,0,y+.62,d/2+.5);for(let j=0;j<=12;j++)k.box('metal',.03,.8,.03,-w/2+.3+j*(w-.6)/12,y+1.08,d/2+1);k.box('metal',w-.5,.05,.05,0,y+1.5,d/2+1)}k.col='#eeeeea';k.box('plain',.8,.55,.35,w*.24*(i%2?-1:1),y+.75-(i%2?0:.0)+.0,d/2+.28);k.box('black',.42,.42,.02,w*.24*(i%2?-1:1)-.12,y+.75,d/2+.46)}
  for(let q=0;q<fl;q++)for(const s of[-1,1])win(k,s*w*.25,q*f+2,-d/2-.03,1,1.1);
  if(i%3!=2){k.col='#f07b1d';k.cyl('plain',.62,1.3,w*.22,h+1.75,-1.5,0,0,0,18);k.sph('plain',.6,w*.22,h+2.4,-1.5,[1,.35,1],14);for(const a of[-1,1])for(const b of[-1,1])k.box('metal',.06,1,.06,w*.22+a*.45,h+.6,-1.5+b*.45)}
  k.solid(w,d)}
function masjid(k){k.box('conc',17,.5,17,0,.25,0);k.col='#fbfbf5';k.box('wall',13,5.4,13,0,3.1,0);k.col='#1f8a5b';k.box('wall',13.3,.5,13.3,0,5.9,0);
  k.lathe('green',[[0,5.4],[.12,4.6],[.5,4.1],[1.8,3.5],[3.1,2.3],[3.5,1.1],[3.2,.1],[3.2,0]],0,6.1,0);k.cyl('gold',.05,1.4,0,11.9,0,0,0,0,8);k.tor('gold',.28,.06,0,12.7,0,0,0,0,6,18,4.6);
  for(let i=0;i<4;i++){const a=i*PI/2,c=Math.cos(a),s=Math.sin(a);for(const o of[-3.8,0,3.8]){const x=c*o+s*6.52,z=-s*o+c*6.52;k.box(o==0&&i==0?'dark':'glass',1.7,2.9,.12,x,2.1,z,0,a);k.at(o==0&&i==0?'dark':'glass',new THREE.CylinderGeometry(.85,.85,.12,18),x,3.55,z,PI/2,0,a)}}
  k.col='#fbfbf5';k.cyl('wall',.95,13,9.4,6.5,5,0,0,0,14,.75);k.box('conc',2.5,.3,2.5,9.4,11.2,5);k.lathe('green',[[0,2.3],[.1,1.6],[.7,1.1],[1.05,.4],[.9,0]],9.4,13,5);k.cyl('gold',.03,.9,9.4,15.4,5);k.solid(13.6,13.6);k.solid(2,2,9.4,5)}
function gapura(k){for(const s of[-1,1]){let y=0;for(const[w,h,d]of[[2.6,.6,1.9],[2.1,2.2,1.4],[2.4,.3,1.7],[1.8,1.1,1.2],[2,.25,1.4],[1.35,.9,.95],[1.5,.2,1.1],[.8,.8,.6]]){k.box(h<.35?'conc':'brick',w,h,d,s*(5.6+w/2-1.3),y+h/2,0);y+=h}k.lathe('gold',[[0,.5],[.1,.3],[.22,.12],[.12,0]],s*4.75,y,0);k.solid(2.7,2,s*5.6,0)}
  k.box('dark',11.4,.75,.22,0,5.2,0);const g=new THREE.PlaneGeometry(8.6,.7);for(const f of[1,-1]){const q=g.clone();q.rotateY(f>0?0:PI);q.translate(0,5.2,f*.13);k.keepUV=true;k.add('gap',q);k.keepUV=false}}

export async function buildWorld(scene,q,nap=async()=>{}){
  buildHeights();await nap();initMats();const g=new THREE.Group();scene.add(g);const W={g,anim:[],lamps:[],spots:{}};
  // ---- tanah ----
  const C1=new THREE.Color(.22,.42,.2),C2=new THREE.Color();W.park={x:PT.park[0],z:PT.park[1]};const PX=W.park.x,PZ=W.park.z,EB=ROADS.E.s.reduce((a,p)=>[Math.min(a[0],p.x),Math.max(a[1],p.x),Math.min(a[2],p.z),Math.max(a[3],p.z)],[9e9,-9e9,9e9,-9e9]);W.EB=EB;
  const tanahY=(x,z)=>{const d=roadDist(x,z);let y=ground(x,z)-ss(9,4,d)*(MAP==3?.32:.22);if(x>EB[0]-12&&x<EB[1]+12&&z>EB[2]-12&&z<EB[3]+12){const j=samp(BH,x,z)*ss(6,3.6,d);y-=j+ss(8,4,d)*.3}return y};
  const lembar=(X0,Z0,L,n)=>{const ge=new THREE.PlaneGeometry(L,L,n,n);ge.rotateX(-PI/2);ge.translate(X0+L/2,0,Z0+L/2);const p=ge.attributes.position,c=new Float32Array(p.count*3),b=new Float32Array(p.count),nr=ge.attributes.normal,u=ge.attributes.uv,col=new THREE.Color(),e=L/n*.6;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=roadDist(x,z),y=tanahY(x,z);p.setY(i,y);u.setXY(i,x*.22,z*.22);const nx=ground(x-e,z)-ground(x+e,z),nz=ground(x,z-e)-ground(x,z+e),l=Math.hypot(nx,2*e,nz);nr.setXYZ(i,nx/l,2*e/l,nz/l);
      const v=.8+.22*fbm(x/30,z/30)+.12*noise(x/7,z/7),pk=Math.hypot(x-PX,z-PZ);let t=ss(8.5,4.5,d)*.9+ss(-.3,-1.2,y)+.92*ss(50,42,pk);col.setRGB(.36*v,.62*v,.2*v);
      if(MAP==1){const saw=x<-122&&x>-176&&z>-55&&z<78;if(saw)col.setRGB(.5*v,.42*v,.3*v);const ht=ss(-190,-215,z);col.lerp(C1,ss(10,40,y)*.7);col.lerp(C2.setRGB(.24*v,.42*v,.13*v),ht*.75);t+=ss(.35,.62,fbm(x/22+40,z/22))*.75+(saw?1:0)+ss(24,10,Math.hypot(x-14,(z-232)*.8))*.7}
      else if(MAP==2){const ps=Math.max(ss(1.7,.9,y),ss(60,40,pk)*.8,x>EB[0]-20&&x<EB[1]+20&&z>EB[2]-20&&z<EB[3]+20?.9*ss(30,14,d):0);col.lerp(C2.setRGB(.86*v,1.42*v,.56*v),ps);t+=ps*1.1+ss(.4,.65,fbm(x/22+40,z/22))*.4}
      else{const rg=Math.hypot(x-KAWAH.x,z-KAWAH.z),ab=ss(26,50,y)*ss(200,150,rg),lh=ss(26,12,d)*(x>EB[0]-22&&x<EB[1]+22&&z>EB[2]-22&&z<EB[3]+22?1:0),h=Math.max(ab,lh);col.lerp(C2.setRGB(.22*v,.36*v,.15*v),h);col.lerp(C1,ss(8,26,y)*.5*(1-h));t+=h*1.2+ss(.36,.6,fbm(x/20+40,z/20))*.6}
      c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b;b[i]=clamp(t,0,1)}
    ge.setAttribute('color',new THREE.BufferAttribute(c,3));ge.setAttribute('dirt',new THREE.BufferAttribute(b,1));return ge};
  
  {
    const m=new St({map:tex('grass',1),normalMap:q?tex('ground_n',1,false):null,vertexColors:true,roughness:1});m.normalScale.set(.6,.6);const dt=tex('dirt',1);
    m.onBeforeCompile=s=>{s.uniforms.dm={value:dt};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float dirt;varying float vD;varying vec2 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvD=dirt;vW=position.xz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D dm;varying float vD;varying vec2 vW;').replace('#include <map_fragment>',`vec3 gA=texture2D(map,vW*.22).rgb,gB=texture2D(map,vW*.047+.3).rgb;vec3 dA=texture2D(dm,vW*.2).rgb*texture2D(dm,vW*.031).rgb*1.9;${MAP==1?'':MAP==2?'dA=vec3(mix(.055,dot(dA,vec3(.5,.35,.15)),.32))*vec3(2.8,1.2,.95);':'dA=mix(dA,vec3(dot(dA,vec3(.5,.35,.15)))*vec3(1.6,.9,1.25),smoothstep(.55,1.,vD));'}float gl=dot(gA,vec3(.33));vec3 gr=mix(gA,gB,.42)*1.55;float mk=smoothstep(.35,.65,vD+(gl-.42)*.7);diffuseColor.rgb*=mix(gr,dA*vec3(2.7,2.7,4.2)*1.75,mk);`)};
    const K=8,L=SIZE*2/K,n=Math.round(L/(q?4.2:5.6));for(let a=0;a<K;a++){for(let b=0;b<K;b++){const me=new THREE.Mesh(lembar(-SIZE+a*L,-SIZE+b*L,L,n),m);me.name='tanah@'+a+'_'+b;me.receiveShadow=true;g.add(me)}if(a%2)await nap()}}
  await nap();
  // ---- jalan ----
  const asp=new St({map:tex('asphalt',1),normalMap:tex('asphalt_n',1,false),roughness:.93,color:0xb9b9b9});W.asp=asp;
  const mark=new St({color:0xf4f1e4,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const ribbon=(r,a,b,dy,m,seg=(i)=>true,step=2)=>{const p=[],u=[],ix=[],n=r.s.length-1;let c=0;for(let i=0;i<=n;i+=step){const s=r.s[Math.min(n,i)],nx=s.tz,nz=-s.tx;p.push(s.x+nx*a,s.y+dy,s.z+nz*a,s.x+nx*b,s.y+dy,s.z+nz*b);u.push(a*.16,i*.16,b*.16,i*.16);if(i+step<=n&&seg(i))ix.push(c,c+2,c+1,c+1,c+2,c+3);c+=2}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));ge.setIndex(ix);ge.computeVertexNormals();if(ge.attributes.normal.getY(0)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];ge.setIndex(ix);ge.computeVertexNormals()}
    const me=new THREE.Mesh(ge,m);me.receiveShadow=true;g.add(me);return me};
  // kerb hitam putih + trotoar ubin
  const ubin=new St({map:canvasTex(256,256,(x,w)=>{x.fillStyle='#b9bab5';x.fillRect(0,0,w,w);const im=x.getImageData(0,0,w,w);for(let i=0;i<im.data.length;i+=4){const v=(Math.random()-.5)*26;for(let j=0;j<3;j++)im.data[i+j]+=v}x.putImageData(im,0,0);for(let i=0;i<4;i++){x.fillStyle=`rgba(${i%2?0:255},${i%2?0:255},${i%2?0:255},.05)`;x.fillRect(i%2*128,(i>>1)*128,128,128)}x.strokeStyle='#75766f';x.lineWidth=5;for(const p of[0,128,256]){x.beginPath();x.moveTo(p,0);x.lineTo(p,w);x.moveTo(0,p);x.lineTo(w,p);x.stroke()}},true),roughness:.88});
  const kerbM=new St({vertexColors:true,roughness:.75,side:2});
  const kerb=(r,e,cr)=>{const w=r.w/2,P=[[w-.05,.02],[w-.03,.15],[w+.27,.17]],p=[],c=[],n=r.s.length-1;for(let i=0;i<n;i++){if(!cr(i)||!cr(i+1))continue;const a=r.s[i],b=r.s[i+1],g=(i>>1)%2?.06:.88;for(let j=0;j<2;j++){const q=(s,t)=>[s.x+s.tz*e*t[0],s.y+t[1],s.z-s.tx*e*t[0]],A=q(a,P[j]),B=q(a,P[j+1]),C=q(b,P[j]),D=q(b,P[j+1]);p.push(...(e>0?[A,C,B,B,C,D]:[A,B,C,B,D,C]).flat());for(let h=0;h<6;h++)c.push(g,g,g)}}const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ge.setAttribute('color',new THREE.Float32BufferAttribute(c,3));ge.computeVertexNormals();const me=new THREE.Mesh(ge,kerbM);me.receiveShadow=true;g.add(me)};
  const trot=(r,e,cr)=>{const m=ribbon(r,e*(r.w/2+.25),e*(r.w/2+2.45),.168,ubin,cr,1);const u=m.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*5.2,u.getY(i)*5.2);const k=ribbon(r,e*(r.w/2+2.45),e*(r.w/2+2.62),.168,M.conc,cr,1)};
  const ujung=[];for(const n in ROADS)if(!ROADS[n].loop){const q=ROADS[n].s;ujung.push([q[0],n],[q.at(-1),n])}const lega=(s,n)=>ujung.every(([u,m])=>Math.hypot(u.x-s.x,u.z-s.z)>(m==n?6.5:7.5));
  let o=0;for(const n of['H','I','C','A','B','D','F','G'].filter(n=>ROADS[n])){const r=ROADS[n],w=r.w/2;ribbon(r,-w,w,.03+o,asp);const cr=i=>{const s=r.s[i];return lega(s,n)&&(MAP!=1||(n=='B'?!(Math.abs(s.z)<6):n!='C'||Math.abs(s.x-150)>6))};
    ribbon(r,-.08,.08,.045+o,mark,i=>i%8<4&&cr(i));for(const e of[-1,1])ribbon(r,e*(w-.3)-.06,e*(w-.3)+.06,.045+o,mark,cr);
    if(n=='D')for(const e of[-1,1]){const c1=new St({color:0xd9281c,roughness:.7}),c2=new St({color:0xf6f1e4,roughness:.7});ribbon(r,e*(w-.05),e*(w+.75),.075,c1,i=>i%6<3,1);ribbon(r,e*(w-.05),e*(w+.75),.075,c2,i=>i%6>=3,1)}
    else{const ok=i=>{const s=r.s[i];return cr(i)&&(MAP==1&&(n=='B'||n=='C')||kampungJ(s.x,s.z)||timurJ(s.x,s.z))};for(const e of[-1,1]){kerb(r,e,ok);trot(r,e,ok)}}o+=.006}
  // trek BMX tanah + bibir gundukan
  {const r=ROADS.E,w=r.w/2,tn=new St({map:tex('dirt',1),roughness:1,color:0xffcfa0});if(MAP==2)tn.color.setRGB(2.4,2.9,4);else if(MAP==3)tn.color.setRGB(.95,.85,1.15);else tn.color.multiplyScalar(1.9);W.tanah=tn;ribbon(r,-w,w,.05,tn,()=>true,1);const gl=new St({color:0xf6f1e4,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});for(const e of[-1,1]){ribbon(r,e*(w-.28)-.07,e*(w-.28)+.07,.065,gl,()=>true,1);
    const p=[],u=[],ix=[],n=r.s.length-1;for(let i=0;i<=n;i++){const s=r.s[i],nx=s.tz*e,nz=-s.tx*e;p.push(s.x+nx*w,s.y+.05,s.z+nz*w,s.x+nx*(w+1.7+s.b*.6),s.y-s.b-.75,s.z+nz*(w+1.7+s.b*.6));u.push(0,i*.16,.4,i*.16);if(i<n){const c=i*2;ix.push(...(e<0?[c,c+1,c+2,c+1,c+3,c+2]:[c,c+2,c+1,c+1,c+2,c+3]))}}const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));ge.setIndex(ix);ge.computeVertexNormals();const m2=tn.clone();m2.side=2;const me=new THREE.Mesh(ge,m2);me.receiveShadow=true;g.add(me)}}
  // zebra cross
  if(MAP==1){const k=new TKit();for(const x of[143,157,257])for(let i=0;i<6;i++)k.box('m',2.4,.012,.5,x,.062,-2.6+i*1.04);for(const z of[-8,8])for(let i=0;i<6;i++)k.box('m',.5,.012,2.4,109.4+i*1.04,.062,z);k.group({m:mark},{parent:g,shadow:false})}
  await nap();
  // ---- bangunan ----
  const k=new TKit();
  M.sign=new St({roughness:.6,emissive:0xffffff,emissiveIntensity:0,map:signT=canvasTex(1024,1024,(x,w,h)=>{const cs=[['#c81d25','#ffe66d'],['#0b6e4f','#fff'],['#1d3f8f','#fff'],['#f2a900','#3a1500'],['#fff','#c81d25'],['#5b2a86','#ffe66d'],['#10756f','#ffdf6b'],['#ff6b35','#fff']];NAMA.forEach((n,i)=>{const X=i%2*512,Y=(i>>1)*128,c=cs[i*3%8];x.fillStyle=c[0];x.fillRect(X,Y,512,128);x.strokeStyle=c[1];x.lineWidth=6;x.strokeRect(X+9,Y+9,494,110);x.fillStyle=c[1];x.font='900 54px "Bungee","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,X+256,Y+68,460)})})});M.sign.emissiveMap=signT;
  M.gap=new St({map:canvasTex(1024,84,(x)=>{x.fillStyle='#7a1414';x.fillRect(0,0,1024,84);x.fillStyle='#ffd54a';x.font='900 52px "Bungee","Arial Black",sans-serif';x.textAlign='center';x.fillText('SELAMAT DATANG KAMPUNG ONTEL',512,62,980)}),roughness:.6});
  M.redl=new St({color:0xff2a1a,emissive:0xff2010,emissiveIntensity:1.2});
  M.papan=new St({roughness:.6,map:canvasTex(512,512,(x)=>{['GG. MELATI','GG. MANGGIS','GG. RAMBUTAN','SPBU ONTEL'].forEach((t,i)=>{x.fillStyle=i==3?'#0b62a8':'#0c5a3c';x.fillRect(0,i*128,512,128);x.fillStyle=i==3?'#ffd23f':'#fff';x.font='900 60px "Bungee","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,i*128+68,480)})})});
  M.green=new St({color:0x178a58,metalness:.35,roughness:.3});
  const near=(n,f)=>{const r=ROADS[n];return r.s[Math.round(f*(r.s.length-1))]};
  const along=(n,i,off,out=0)=>{const s=ROADS[n].s[i],nx=s.tz,nz=-s.tx;return{x:s.x+nx*off,z:s.z+nz*off,ry:Math.atan2(-nx*Math.sign(off),-nz*Math.sign(off)),y:s.y,tx:s.tx,tz:s.tz}};W.along=along;
  // rumah pemain (tetap) di utara
  const A=ROADS.A.s;let hi=0,bd=1e9;A.forEach((s,i)=>{const d=Math.hypot(s.x-PT.home[0],s.z-PT.home[1]);if(d<bd){bd=d;hi=i}});
  const hp0=along('A',hi,14.5),hp1=along('A',hi,-14.5),hp=MAP==1?(hp0.z<hp1.z?hp0:hp1):Math.hypot(hp0.x,hp0.z)<Math.hypot(hp1.x,hp1.z)?hp0:hp1;const occ=[];
  k.place(hp.x,ground(hp.x,hp.z),hp.z,hp.ry);house(k,{w:12.5,d:9,col:'#f2c14e',garasi:1,h:3.3});k.box('dark',1.15,2.3,.14,1.2,1.45,4.53);k.box('iron',3.6,2.6,.14,-3.6+0,1.6,4.56);win(k,4.2,1.8,4.53,1.5,1.3);
  k.keepUV=false;sign(k,11,-3.6,3.25,4.75,3,.55);W.home={x:hp.x+Math.sin(hp.ry)*9.2,z:hp.z+Math.cos(hp.ry)*9.2,ry:hp.ry,hx:hp.x,hz:hp.z};occ.push([hp.x,hp.z,13]);
  const free=(x,z,r)=>occ.every(o=>Math.hypot(o[0]-x,o[1]-z)>o[2]+r)&&Math.abs(x-riverX(z))>15+r*.3;
  const rumah=(n,step,ok,pg)=>{const S=ROADS[n].s;for(let i=4;i<S.length-3;i+=step){const s=S[i];if(!ok(s,i))continue;for(const e of[-1,1]){const w=7.5+rnd()*2,of=14.6+rnd()*1.6,p=along(n,i,e*of);if(!free(p.x,p.z,7.2)||roadDist(p.x,p.z)<10||ground(p.x,p.z)<.4)continue;occ.push([p.x,p.z,7.2]);k.place(p.x,ground(p.x,p.z),p.z,p.ry);house(k,{w,pagar:pg&&kampungJ(s.x,s.z)?of-6.9:0})}}};
  if(MAP==1){rumah('A',17,(s,i)=>(s.z<-95&&s.x>-95&&s.x<95||s.z>120&&s.x>-60&&s.x<70&&i%2)&&!(s.z>100&&Math.abs(s.x-14)<17),1);rumah('G',30,()=>true,0)}else if(MAP==2)rumah('A',19,s=>s.z>205&&Math.abs(s.x-40)<125,1);else{rumah('A',21,s=>s.z>240&&Math.abs(s.x)<115,1);rumah('B',19,()=>true,1)}
  // kota
  let ri=0;const city=(n,from,to,off,skip=()=>false)=>{const r=ROADS[n].s;for(let i=from;i<to;i+=6.25){const p=along(n,Math.round(i),off);if(skip(p)||!free(p.x,p.z,2.9))continue;let bad=false;for(const a of[-1,1])if(roadDist(p.x+p.tx*3*a-0,p.z+p.tz*3*a)<7)bad=true;if(bad)continue;occ.push([p.x,p.z,2.9]);k.place(p.x,MAP==1?.12:ground(p.x,p.z)+.1,p.z,p.ry);ruko(k,ri++,2+(rnd()*2.4|0),6.1)}};
  const warung=(x,z,ry,n)=>{const y=ground(x,z);k.place(x,y,z,ry);k.box('conc',4.6,.2,3.6,0,.1,0);for(const a of[-1,1])for(const b of[-1,1])k.cyl('bamboo',.07,2.6,a*2,1.4,b*1.5);k.box('bamboo',4.2,2.2,.08,0,1.3,-1.5);k.box('bamboo',.08,2.2,3,-2,1.3,0);k.box('bamboo',4.2,1,.1,0,.7,1.4);k.box('wood',4.4,.07,.6,0,1.23,1.45);k.at('iron',new THREE.BoxGeometry(5.4,.07,4.9),0,2.85,.1,.13);sign(k,n,0,2.35,1.75,3,.55);for(let j=0;j<9;j++){k.col=['#c0392b','#f1c40f','#27ae60','#8e44ad'][j%4];k.cyl('plain',.09,.3,-1.7+j*.42,1.42,1.45,0,0,0,8)}for(let j=0;j<7;j++){k.col=['#e74c3c','#f39c12','#16a085'][j%3];k.box('plain',.2,.32,.03,-1.6+j*.5,2.05,1.6)}k.box('wood',3,.08,.4,0,.55,2.3);for(const a of[-1,1])k.box('wood',.08,.5,.35,a*1.3,.27,2.3);k.solid(4.6,3.4)};
  const gerobak=(x,z,ry,c)=>{k.place(x,ground(x,z)+.12,z,ry);k.col=c;k.box('plain',1.7,.75,.85,0,.95,0);k.box('glass',1.55,.65,.7,0,1.65,0);k.at('iron',new THREE.BoxGeometry(2.1,.05,1.3),0,2.25,0,.08);for(const a of[-1,1])for(const b of[-1,1])k.box('metal',.04,1.1,.04,a*.82,1.75,b*.4);for(const a of[-1,1])k.tor('black',.33,.035,a*.55,.36,.48,0,0,0,6,20);k.tube('wood',V(.85,1.1,.3),V(1.45,1.15,.3),.03);k.tube('wood',V(.85,1.1,-.3),V(1.45,1.15,-.3),.03);k.solid(2,1.1)};
  if(MAP==1){
  const cityFree=p=>Math.abs(p.z)<13||Math.hypot(p.x-207,p.z-48)<26||Math.hypot(p.x-207,p.z+48)<24;
  city('B',0,ROADS.B.s.length-3,11.8,cityFree);city('B',0,ROADS.B.s.length-3,-11.8,cityFree);city('C',46,146,11.6,p=>Math.abs(p.x-207)<16);city('C',46,146,-11.6,p=>Math.abs(p.x-207)<16);
  k.place(207,.05,50,PI);masjid(k);
  await nap();
  // gapura gang merah putih
  for(const[f,nm]of[[hi+34,'GG. MELATI'],[hi-62,'GG. MANGGIS'],[hi+88,'GG. RAMBUTAN']]){const i=(f+A.length)%A.length,p=along('A',i,7.6);k.place(p.x,ground(p.x,p.z),p.z,p.ry);for(const s of[-1,1]){for(let j=0;j<5;j++){k.col=j%2?'#f4f1ea':'#c8171e';k.box('plain',.62,.72,.62,s*1.75,.36+j*.72,0)}k.col='#c8171e';k.box('plain',.86,.14,.86,s*1.75,3.68,0);k.solid(.7,.7,s*1.75,0)}k.col='#0c5a3c';k.box('plain',2.9,.72,.2,0,3.25,0);k.keepUV=true;const g1=new THREE.PlaneGeometry(2.8,.66),u=g1.attributes.uv,ix=['GG. MELATI','GG. MANGGIS','GG. RAMBUTAN','SPBU ONTEL'].indexOf(nm);for(let q=0;q<4;q++)u.setY(q,1-(ix+1-u.getY(q))/4);for(const f2 of[1,-1]){const h=g1.clone();h.rotateY(f2>0?0:PI);h.translate(0,3.25,f2*.11);k.add('papan',h)}k.keepUV=false}
  // pom bensin
  {const x=94,z=26;k.place(x,ground(x,z)+.02,z,PI/2);k.box('conc',22,.08,20,0,.03,0);k.col='#fbfbf7';k.box('plain',15,.75,8.6,0,5.2,2.5);k.col='#e8a600';k.box('plain',15.1,.26,8.7,0,5.05,2.5);k.col='#0b62a8';k.box('plain',15.15,.2,8.75,0,5.5,2.5);for(const a of[-1,1])for(const b of[-1,1]){k.col='#0b62a8';k.cyl('plain',.24,4.9,a*5,2.45,2.5+b*2.6,0,0,0,14);k.solid(.6,.6,a*5,2.5+b*2.6)}
    for(const a of[-1,1]){k.box('conc',.9,.16,4.4,a*2.7,.12,2.5);for(const b of[-1,1]){k.col='#f3f3ee';k.box('plain',.55,1.75,.8,a*2.7,1.05,2.5+b*1.1);k.col='#e8a600';k.box('plain',.57,.3,.82,a*2.7,1.8,2.5+b*1.1);k.box('black',.58,.4,.5,a*2.7,1.4,2.5+b*1.1);k.curve('black',[V(a*2.7+.3,1.2,2.5+b*1.3),V(a*2.7+.5,.5,2.5+b*1.5),V(a*2.7+.3,.9,2.5+b*.9)],.02,10,5)}k.solid(1,4.4,a*2.7,2.5)}
    k.col='#f7f4ea';k.box('wall',12,3.4,5,0,1.7,-6.6);k.col='#0b62a8';k.box('plain',12.2,.6,5.2,0,3.5,-6.6);k.box('glass',8.6,2.2,.1,0,1.4,-4.08);for(let i=0;i<5;i++)k.box('metal',.06,2.2,.14,-4.3+i*2.15,1.4,-4.08);sign(k,13,0,3.52,-3.95,3.6,.52);k.solid(12.2,5.2,0,-6.6);
    k.col='#f7f7f2';k.box('plain',1.9,5.6,.4,-9.2,2.8,8.6);k.col='#0b62a8';k.box('plain',1.92,1.2,.42,-9.2,5,8.6);for(let i=0;i<4;i++){k.col='#e8a600';k.box('plain',1.92,.05,.42,-9.2,1.5+i*.72,8.6);k.box('black',.7,.34,.44,-8.8,1.86+i*.72,8.6)}k.keepUV=true;for(const f2 of[1,-1]){const h=new THREE.PlaneGeometry(1.8,.5),u=h.attributes.uv;for(let q=0;q<4;q++)u.setY(q,(u.getY(q))/4);h.rotateY(f2>0?0:PI);h.translate(-9.2,5,8.6+f2*.225);k.add('papan',h)}k.keepUV=false;k.solid(2,.6,-9.2,8.6);occ.push([x,z,13])}
  // gedung tua peninggalan
  {const x=88,z=-36;k.place(x,ground(x,z),z,PI/2);const w=26,d=10,cr='#ecd9a0';k.col=cr;k.box('wall',w,7.6,d,0,3.8,0);k.col='#f8f0d8';for(const y of[.4,3.8,7.5])k.box('wall',w+.3,.32,d+.3,0,y,0);hipRoof(k,w,d,7.7,2.6,.7);for(let i=0;i<9;i++){const X=-11.6+i*2.9;for(const y of[1.0,4.5]){if(i==4&&y<2)continue;k.box('glass',1.15,1.7,.1,X,y+.95,d/2+.03);k.at('glass',new THREE.CylinderGeometry(.575,.575,.1,18),X,y+1.8,d/2+.03,PI/2);k.tor('wall',.66,.08,X,y+1.8,d/2+.06,0,0,0,5,16,PI);k.col='#f8f0d8';for(const s of[-1,1])k.box('wall',.14,1.75,.14,X+s*.66,y+.92,d/2+.06);k.box('wall',1.6,.12,.26,X,y+.02,d/2+.1);k.box('dark',.05,1.9,.14,X,y+1,d/2+.03)}if(i<8)k.box('wall',.34,7.3,.16,X+1.45,3.8,d/2+.06)}k.box('dark',2,2.9,.14,0,1.5,d/2+.05);k.solid(w,d);
    for(let i=0;i<=10;i++){const X=-14+i*2.8;k.col=cr;k.box('wall',.45,1.7,.45,X,.85,11.2);k.box('conc',.58,.1,.58,X,1.74,11.2);if(i<10&&i!=4&&i!=5){k.box('wall',2.4,.5,.25,X+1.4,.25,11.2);for(let j=0;j<11;j++)k.box('black',.03,.9,.03,X+.35+j*.21,.95,11.2);k.box('black',2.4,.04,.04,X+1.4,1.38,11.2);k.solid(2.8,.4,X+1.4,11.2)}}occ.push([x,z,17])}
  // tugu & taman kota
  k.place(207,0,-48,0);for(let i=0;i<8;i++){const a=i/8*2*PI+.2,X=Math.sin(a)*12.6,Z=Math.cos(a)*12.6;k.place(207+X,0,-48+Z,a+PI);k.box('wood',1.7,.06,.42,0,.48,0);k.box('wood',1.7,.4,.05,0,.8,-.2,-.15);for(const s of[-1,1])k.box('black',.07,.5,.4,s*.7,.24,0);circles.push({x:207+X,z:-48+Z,r:.7})}
  k.place(207,0,-48,0);k.cyl('conc',9,.35,0,.2,0,0,0,0,40);k.cyl('white',4,.7,0,.7,0,0,0,0,32);k.cyl('white',2.4,.8,0,1.4,0,0,0,0,24);k.lathe('white',[[1.1,0],[.8,1],[.62,9],[.95,9.8],[.95,10.1],[0,10.1]],0,1.8,0);k.lathe('gold',[[0,2.2],[.25,1.5],[.7,.7],[.55,.15],[0,0]],0,11.9,0);circles.push({x:207,z:-48,r:4.2});
  // gapura dekat rumah
  {const i=(hi+46)%A.length,s=A[i];k.place(s.x,s.y,s.z,Math.atan2(s.tx,s.tz));gapura(k)}
  // pos ronda + warung bambu + gerobak
  const wp=along('A',(hi+22)%A.length,-9.3);warung(wp.x,wp.z,wp.ry,10);occ.push([wp.x,wp.z,4]);W.spots.warung=wp;
  gerobak(143,8.5,PI/2,'#1d7ad1');gerobak(200,-7.2,0,'#d62839');gerobak(-34,-25,1,'#2a9d8f');gerobak(236,-7.2,0,'#e9a820');
  }else{if(MAP==2){city('B',0,ROADS.B.s.length-3,11.8);city('B',0,ROADS.B.s.length-3,-11.8,p=>rnd()<.35)}else{k.place(243,ground(243,0),0,PI/2);masjid(k);occ.push([243,0,16])}
    {const i=(hi+40)%A.length,s=A[i];k.place(s.x,s.y,s.z,Math.atan2(s.tx,s.tz));gapura(k)}
    const wp=along('A',(hi+22)%A.length,-9.3);warung(wp.x,wp.z,wp.ry,10);occ.push([wp.x,wp.z,4]);W.spots.warung=wp;for(const[f,c]of[[-30,'#1d7ad1'],[60,'#d62839']]){const q=along('A',(hi+f+A.length)%A.length,-7.4);if(roadDist(q.x,q.z)>6)gerobak(q.x,q.z,q.ry,c)}}
  await nap();
  // sirkuit: gerbang start, garis kotak, tribun, tumpukan ban
  W.start={};for(const RN of MAP==3?['D','E','C']:MAP==1?['D','E','F']:['D','E']){const D=ROADS[RN].s,s=D[0],ry=Math.atan2(s.tx,s.tz);W.start[RN]={x:s.x,z:s.z,ry};k.place(s.x,s.y,s.z,ry);for(const e of[-1,1]){k.box('metal',.3,5.4,.3,e*6,2.7,0);k.box('metal',.3,5.4,.3,e*6,2.7,1);circles.push({x:s.x+Math.cos(ry)*e*6,z:s.z-Math.sin(ry)*e*6,r:.5})}
    k.box('black',12.4,1.3,1.1,0,5.2,.5);for(let i=0;i<24;i++)for(let j=0;j<2;j++)k.box((i+j)%2?'white':'black',.5,.3,.05,-5.75+i*.5,4.75+j*.3,-.08);for(let i=0;i<5;i++)k.sph('redl',.2,-1.6+i*.8,5.55,-.06,[1,1,.4],12);
    for(let i=0;i<20;i++)for(let j=0;j<3;j++)k.box((i+j)%2?'white':'black',.48,.012,.5,-4.56+i*.48,.062,-.5+j*.5);
    if(RN=='C'||RN=='F')continue;const off=e=>along(RN,4,e),t=(RN=='D'?[off(13.5),off(-13.5)].sort((a,b)=>a.z-b.z):[along(RN,16,-12),along(RN,16,12)].sort((a,b)=>roadDist(b.x,b.z)-roadDist(a.x,a.z)))[0];k.place(t.x,ground(t.x,t.z),t.z,t.ry);for(let i=0;i<5;i++){k.box('conc',20,.55*(i+1),1.1,0,.27*(i+1),-i*1.1);k.box('wood',19.6,.08,.5,0,.55*(i+1)+.18,-i*1.1-.1);for(let j=0;j<16;j++){if(rnd()<.3)continue;const x=-9.2+j*1.22+rnd()*.3,y=.55*(i+1)+.22;k.col=['#d7263d','#f5c518','#2e86de','#27ae60','#f2f2f2','#8e44ad'][rnd()*6|0];k.at('plain',new THREE.CylinderGeometry(.15,.2,.6,7),x,y+.3,-i*1.1-.1);k.col=['#8d5a37','#b37a4e','#c68e63'][rnd()*3|0];k.sph('plain',.14,x,y+.76,-i*1.1-.1,1,8);k.col='#16110e';k.sph('plain',.148,x,y+.8,-i*1.1-.13,[1,.8,1],8)}}for(const e of[-10,-3.3,3.3,10])k.box('metal',.16,6.4,.16,e,3.2,-5);k.at('iron',new THREE.BoxGeometry(21,.1,7.5),0,6.1,-2.2,.12);k.solid(20,6,0,-2.2);occ.push([t.x,t.z,12]);
    for(let i=0;i<D.length;i+=1){const a=D[i],b=D[(i+6)%(D.length-1)],tw=Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz);if(Math.abs(tw)<.32||i%2)continue;const e=Math.sign(tw)*6.6,x=a.x+a.tz*e*-1*-1,z=a.z-a.tx*e*-1*-1;if(roadDist(x,z)<ROADS[RN].w/2+.8)continue;k.place(x,ground(x,z),z,i);for(let j=0;j<3;j++)k.tor(j==1?'white':'black',.3,.13,0,.13+j*.25,0,PI/2,0,0,6,12);circles.push({x,z,r:.42})}}
  // isi khusus pulau sama gunung
  const lain=async()=>{
   if(MAP==2){const R0=(a,o)=>{let r=200;const c=Math.cos(a),n=Math.sin(a);while(ground(c*r,n*r)>o&&r<420)r+=1.5;return[c*r,n*r,r]};
    {const x=80,z=-178,y=ground(x,z);k.place(x,y,z,0);k.cyl('conc',4.6,1,0,.5,0,0,0,0,28);for(let i=0;i<6;i++){k.col=i%2?'#f6f2ea':'#cf2a27';k.cyl('plain',2.7-i*.22,3,0,2.5+i*3,0,0,0,0,24,2.7-(i+1)*.22)}k.cyl('black',2.1,.25,0,19.1,0,0,0,0,24);k.cyl('glass',1.1,1.8,0,20.1,0,0,0,0,16);k.cyl('lamp',.5,1.2,0,20.1,0,0,0,0,12);k.lathe('green',[[0,1.4],[.4,1],[1.5,.2],[1.5,0]],0,21,0);k.box('dark',1.1,2,.2,0,2,2.6);k.solid(5.4,5.4,0,0,22);W.mercu={x,z}}
    {const[x,z,r]=R0(.0,.3),L=62;W.dermaga={x:x-4,z};const pr=ramp(x-10,z,PI/2,L,1.5,5,u=>Math.min(1,u*7));k.place(x-10,pr.y,z,PI/2);for(let i=1;i<16;i++)for(const e of[-1,1])k.cyl('wood',.13,6,e*2.35,-1.2,i*L/16,0,0,0,7);k.box('dark',3.4,.1,3,0,3.9,L-3.2);for(const a of[-1,1])for(const b of[-1,1])k.cyl('bamboo',.07,2.4,a*1.5,2.7,L-3.2+b*1.3)}
    const perahu=(x,y,z,ry,c)=>{k.place(x,y,z,ry);k.col=c;k.add('cloth',param((u,v)=>{const t=u*2-1,a=(v-.5)*PI,w=.75*(1-Math.pow(Math.abs(t),2.6));return V(Math.sin(a)*w,.75-Math.cos(a)*.7*(1-.35*t*t)+Math.pow(Math.abs(t),3)*.55,t*2.9)},18,10));for(const b of[-1,.1,1.1])k.box('wood',1.1,.06,.28,0,.55,b);for(const e of[-1,1]){k.curve('bamboo',[V(0,.8,-.9),V(e*1.2,1,-.9),V(e*2,.2,-.9)],.035,10,5);k.curve('bamboo',[V(0,.8,1),V(e*1.2,1,1),V(e*2,.2,1)],.035,10,5);k.tube('bamboo',V(e*2,.15,-2.2),V(e*2,.15,2.3),.07)}};
    const cw=['#1d7ad1','#e63946','#ffb703','#2a9d8f','#f4f1ea','#fb5607'];
    for(let i=0;i<13;i++){const a=.25+i/13*6.1,[x,z]=R0(a,i%3?.35:-1.7);if(Math.abs(z)<8&&x>0)continue;perahu(x,i%3?ground(x,z)-.05:-1.55,z,a+(i%2),cw[i%6]);if(i%3)circles.push({x,z,r:1.1})}
    for(let i=0;i<34;i++){const a=i/34*6.283+.05,[x,z]=R0(a,.75+.4*(i%3));if(roadDist(x,z)<9||Math.abs(z)<9&&x>0)continue;k.place(x,ground(x,z),z,-a+(rnd()-.5)*.5);k.cyl('white',.035,2.3,0,1.15,0,0,0,0,7);for(let j=0;j<8;j++){k.col=j%2?'#fff7e6':cw[i%6];k.add('cloth',param((u,v)=>{const q=(j+v)/8*2*PI;return V(Math.sin(q)*u*1.45,2.35-u*u*.55,Math.cos(q)*u*1.45)},3,2))}for(const e of[-1,1]){k.box('wood',.62,.07,1.7,e*.95,.32,.3);k.box('wood',.62,.07,.75,e*.95,.55,-.75,-.75)}circles.push({x,z,r:.2})}
    for(let i=0;i<9;i++){const a=2.2+i*.23,x=Math.cos(a),z=Math.sin(a);let r=0;const R=R0(a,1.15);r=R[2]-7;const X=x*r,Z=z*r;if(!free(X,Z,4)||roadDist(X,Z)<9)continue;occ.push([X,Z,4]);k.place(X,ground(X,Z),Z,Math.atan2(x,z));k.box('wood',5.2,.2,4.4,0,.9,0);for(const e of[-1,1])for(const f of[-1,1])k.cyl('bamboo',.09,1.2,e*2.3,.4,f*1.9);k.box('bamboo',4.2,2.2,3,0,2.1,-.4);k.box('dark',.9,1.8,.1,0,1.9,1.12);k.col='#b98d4a';k.at('plain',new THREE.ConeGeometry(4.1,2.1,4,1),0,4.2,-.2,0,PI/4,0,[1,1,.85]);k.solid(4.6,3.6)}
   }else{
    // kawah lava + asap
    const kv=canvasTex(256,256,(x,w)=>{const im=x.createImageData(w,w);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const a=Math.abs(fbm(i/26,j/26)),v=Math.pow(1-Math.min(1,a*3.2),3);im.data.set([70+185*v,14+120*v*v,6+20*v*v,255],(j*w+i)*4)}x.putImageData(im,0,0)},true);
    const lv=new THREE.Mesh(new THREE.CircleGeometry(KAWAH.r+5,40),new THREE.MeshBasicMaterial({map:kv,fog:false}));lv.rotation.x=-PI/2;lv.position.set(KAWAH.x,KAWAH.y+1.6,KAWAH.z);kv.repeat.set(3,3);g.add(lv);W.anim.push(t=>{kv.offset.set(t*.004,t*.007)});
    const n=16,as=[...Array(n)].map((_,i)=>i/n),im=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowTex(),color:0x8d8a88,transparent:true,opacity:.3,depthWrite:false,fog:false}),n),d=new THREE.Object3D();im.frustumCulled=false;g.add(im);W.asap=(c,t)=>{for(let i=0;i<n;i++){const u=(as[i]+t*.022)%1,s=(18+u*60)*Math.min(1,u*6)*Math.min(1,(1-u)*4);d.position.set(KAWAH.x+Math.sin(i*2.4)*7+u*u*70,KAWAH.y+6+u*120,KAWAH.z+Math.cos(i*2.4)*7);d.quaternion.copy(c.quaternion);d.scale.setScalar(Math.max(.01,s));d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.instanceMatrix.needsUpdate=true};
    // patok pinggir jurang di jalan spiral
    const S=ROADS.C.s;let pr=null;for(let i=14;i<S.length-40;i+=7){const s=S[i],o=Math.hypot(s.x+s.tz*4-KAWAH.x,s.z-s.tx*4-KAWAH.z)>Math.hypot(s.x-KAWAH.x,s.z-KAWAH.z)?1:-1,x=s.x+s.tz*o*4.4,z=s.z-s.tx*o*4.4;k.place(x,s.y,z,Math.atan2(s.tx,s.tz));for(let j=0;j<3;j++){k.col=j%2?'#f4f1ea':'#d7263d';k.box('plain',.24,.3,.24,0,.15+j*.3,0)}const nw=V(x,s.y+.72,z);if(pr&&pr.distanceTo(nw)<11){k.place(0,0,0,0);k.tube('metal',pr,nw,.05,.05,6);k.tube('metal',pr.clone().add(V(0,-.3,0)),nw.clone().add(V(0,-.3,0)),.04,.04,6);k.place((pr.x+nw.x)/2,Math.min(pr.y,nw.y)-.8,(pr.z+nw.z)/2,Math.atan2(nw.x-pr.x,nw.z-pr.z));k.solid(.2,pr.distanceTo(nw)+.2,0,0,1.8)}pr=nw}
    for(let i=0;i<26;i++){const a=i*2.4,r=60+hsh(i,3)*120,x=KAWAH.x+Math.cos(a)*r,z=KAWAH.z+Math.sin(a)*r;if(roadDist(x,z)<8)continue;const q=1+hsh(i,7)*2.4;k.col=['#3a3431','#4a413c','#2d2927'][i%3];k.place(x,ground(x,z)+q*.3,z,a);k.at('plain',new THREE.DodecahedronGeometry(q,0),0,0,0,i,0,i*2);circles.push({x,z,r:q*.8})}
   }};
  // lapangan stunt
  const ramp=(x,z,ry,L,Hh,w,f,o={})=>{const y=o.y??ground(x,z),r={x,z,y,sn:Math.sin(ry),cs:Math.cos(ry),L,H:Hh,w,f,R:Math.hypot(L,w/2)+1,ry,...o};ramps.push(r);const n=Math.max(6,L*1.4|0),K=o.K||k;K.place(x,y,z,ry);K.keepUV=false;
    const top=param((u,v)=>V((v-.5)*-w,f(u)*Hh+.02,u*L),n,1);K.add('rplank',top);for(const s of[-1,1])K.add('rside',param((u,v)=>V(s*w/2,mix(o.leg?f(u)*Hh-.35:-.4,f(u)*Hh,v),u*L),n,1));if(f(1)>.05)K.add('rside',param((u,v)=>V((v-.5)*w,mix(o.leg?f(1)*Hh-.35:-.4,f(1)*Hh,u),L),1,1));
    for(const s of[-1,1]){const p=[];for(let i=0;i<=n;i++)p.push(V(s*w/2,f(i/n)*Hh+.05,i/n*L));K.col='#ffb81c';K.add('plain',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),n*2,.05,5))}
    if(o.leg)for(let i=1;i<=o.leg;i++){const t=i/o.leg,yy=f(t)*Hh;if(yy>1.2)for(const s of[-1,1]){K.cyl('bamboo',.12,yy+ (o.dy||0),s*w*.42,(yy-(o.dy||0))/2-.2,t*L,0,0,0,7);if(i>1)K.tube('bamboo',V(s*w*.42,0,(t-1/o.leg)*L),V(s*w*.42,yy-.3,t*L),.06,.06,6)}}return r};
  const kick=u=>Math.pow(u,1.75),tab=u=>u<.36?Math.pow(u/.36,1.5):u>.64?Math.pow((1-u)/.36,1.2):1,flat=u=>u,down=u=>1-u;
  if(MAP==1){
  ramp(-18,-22,0,5,1.5,3.6,kick);ramp(-18,-6,0,8,1.45,4.2,u=>1-Math.pow(u,1.2)); // loncat kecil
  ramp(-36,2,0,7,2.6,4,kick);ramp(-36,20,0,10,2.4,5,u=>1-Math.pow(u,1.1));
  ramp(2,-14,0,16,1.7,4.5,tab);ramp(14,30,PI,6,2.2,4,kick);ramp(14,13,PI,9,2,4.6,down);
  ramp(-52,36,PI/2,6,3.4,5,u=>Math.pow(u,2.1));
  // loop gila
  {const L={x:-18,z:40,r:5.2,ry:PI/2,w:3,shift:3.6};loops.push(L);k.place(L.x,ground(L.x,L.z)+.03,L.z,L.ry);const pt=(a,v)=>V((v-.5)*L.w-L.shift/2+L.shift*a/(2*PI),L.r-Math.cos(a)*L.r,Math.sin(a)*L.r);
    k.keepUV=true;k.add('rplank',(()=>{const e=param((u,v)=>pt(u*2*PI,v),72,2),t=e.attributes.uv;for(let i=0;i<t.count;i++)t.setXY(i,t.getX(i)*33,t.getY(i)*3);return e})());k.keepUV=false;for(const e of[0,1]){const p=[];for(let i=0;i<=72;i++)p.push(pt(i/72*2*PI,e));k.col='#e4312b';k.add('plain',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),140,.08,6))}
    for(let i=1;i<24;i++){const a=i/24*2*PI,b=pt(a,.5),q=b.clone();q.x+=0;for(const e of[-.1,1.1]){const s=pt(a,e),o2=s.clone();o2.y=L.r-Math.cos(a)*(L.r+.5);o2.z=Math.sin(a)*(L.r+.5);if(i%2)k.tube('metal',s,o2,.04,.04,5)}}
    for(const s of[-1,1])for(const z of[-1,1]){k.tube('metal',V(s*(L.w/2+L.shift/2+.6),0,z*5),V(s*(L.w/2+.6),L.r*2+.2,z*.6),.11,.09,8);circles.push({x:L.x+z*5*Math.sin(L.ry)+s*(L.w/2+L.shift/2+.6)*Math.cos(L.ry),z:L.z+z*5*Math.cos(L.ry)-s*(L.w/2+L.shift/2+.6)*Math.sin(L.ry),r:.25})}}
  // mega ramp dari bukit
  {const top=ground(14,222),y0=0;const L=38;ramp(14,214,PI,L,top-ground(14,176),6,u=>{const d=1-u/.76;return u<.76?Math.pow(Math.max(0,d),1.25):Math.pow((u-.76)/.24,1.7)*.17},{y:ground(14,176)+.1,leg:8,mega:1});W.mega={x:14,z:219};}
  // jembatan
  for(const RR of[A,ROADS.F.s])for(const i of RR.keys()){const s=RR[i];if(Math.abs(s.x-riverX(s.z))<11&&i%4==0)for(const e of[-1,1]){k.place(s.x+s.tz*e*4.2,s.y,s.z-s.tx*e*4.2,Math.atan2(s.tx,s.tz));k.box('conc',.35,1.1,.35,0,.5,0);k.col='#e63946';k.box('plain',.14,.14,4.2,0,.95,2);k.col='#fff';k.box('plain',.12,.12,4.2,0,.5,2);circles.push({x:s.x+s.tz*e*4.4,z:s.z-s.tx*e*4.4,r:.45})}}
  }else{const a=PX,b=PZ;
  if(MAP==2){ramp(a-22,b-16,0,5,1.6,4,kick);ramp(a-22,b,0,9,1.6,4.6,down);ramp(a+4,b-22,0,16,1.8,4.5,tab);ramp(a+24,b+22,PI,7,2.6,4,kick);ramp(a+24,b+4,PI,10,2.4,5,down);ramp(a-6,b+26,PI/2,12,1.4,4,tab);ramp(a-34,b+10,PI/2,6,3.2,5,u=>Math.pow(u,2.1))}
  else{ramp(a-20,b-26,0,9,3.6,5,kick);ramp(a-20,b+2,0,14,3.4,6,down);ramp(a+6,b-20,0,18,2.2,5,tab);ramp(a+26,b+20,PI,7,2.6,4,kick);ramp(a+26,b+2,PI,10,2.4,5,down);ramp(a-36,b+22,PI/2,6,3.6,5,u=>Math.pow(u,2.1))}
  await lain()}
  // tiang listrik + kabel + lampu jalan
  const cable=[];{let pr=null;const poles=(n,st,off,c)=>{pr=null;const r=ROADS[n].s;for(let i=6;i<r.length-3;i+=st){const p=along(n,i,off);if(roadDist(p.x,p.z)<Math.abs(off)-1||ramps.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<6)){pr=null;continue}const y=ground(p.x,p.z);k.place(p.x,y,p.z,p.ry);k.cyl('conc',.14,7.6,0,3.8,0,0,0,0,8,.1);k.box('wood',1.7,.12,.12,0,7.1,0);k.tube('metal',V(0,6.2,0),V(0,6.7,1.7),.04,.04,6);k.rbox('black',.24,.1,.6,.04,0,6.72,1.9);k.box('lamp',.18,.04,.46,0,6.66,1.9);circles.push({x:p.x,z:p.z,r:.28});
      const lx=p.x+Math.sin(p.ry)*1.9,lz=p.z+Math.cos(p.ry)*1.9;W.lamps.push(V(lx,y+6.6,lz));const q=V(p.x,y+7.2,p.z);if(pr)for(const e of[-.7,.7])for(let j=0;j<8;j++){const f=t=>{const v=pr.clone().lerp(q,t);v.y-=Math.sin(t*PI)*.7;v.x+=Math.cos(p.ry)*e;v.z-=Math.sin(p.ry)*e;return v};cable.push(f(j/8),f((j+1)/8))}pr=q}};poles('A',34,-6.2);poles('B',30,5.3);if(MAP==1)poles('G',36,-5.8);}
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cable),new THREE.LineBasicMaterial({color:0x15171a})));
  // umbul-umbul
  {const c=['#e63946','#ffb703','#219ebc','#2a9d8f','#fb5607'];for(let i=0;i<A.length;i+=9){const s=A[i];if(MAP==1?!(s.z<-100&&s.x>-60&&s.x<80||s.x>100&&Math.abs(s.z)<80):!kampungJ(s.x,s.z))continue;const p=along('A',i,MAP==1&&s.x>100?-5.2:5.4),y=ground(p.x,p.z);k.place(p.x,y,p.z,p.ry+PI/2);k.curve('bamboo',[V(0,0,0),V(0,2.4,0),V(0,4,.25),V(0,4.7,1)],.035,14,5);k.col=c[i/9%5|0];k.add('cloth',param((u,v)=>{const t=1.2+u*3.1;return V(Math.sin(u*9)*.05*v,t,(t>4?(t-4)*1.2:.04)+v*.75*(1-u*.55))},12,3))}}
  M.cloth=new St({vertexColors:true,side:2,roughness:.85});
  // pager bambu, pohon dst di bawah
  k.group(M,{parent:g});
  await nap();
  // ---- air ----
  const wt=canvasTex(256,256,(x)=>{const im=x.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){let a=0,b=0;for(const[f,h,p]of[[3,2,0],[5,-4,1],[2,7,2],[-6,3,4]]){const t=(i*f+j*h)/256*2*PI+p;a+=Math.cos(t)*f;b+=Math.cos(t)*h}im.data.set([128+a*4,128+b*4,255,255],(j*256+i)*4)}x.putImageData(im,0,0)},true);wt.colorSpace='';wt.repeat.set(40,40);
  const wm=new St({color:0x2f6f66,roughness:.08,metalness:.25,normalMap:wt,transparent:true,opacity:.86});wm.normalScale.set(.35,.35);W.water=wm;
  {const w=new THREE.Mesh(MAP==1?new THREE.PlaneGeometry(60,SIZE*2):new THREE.PlaneGeometry(1900,1900),wm);w.rotation.x=-PI/2;w.position.set(MAP==1?-112:0,WATER,0);if(MAP!=3)g.add(w);if(MAP==2){wt.repeat.set(170,170);wm.color.set(0x1c8f9c)}
    if(MAP==1){const da=new THREE.Mesh(new THREE.CircleGeometry(95,40),wm);da.rotation.x=-PI/2;da.position.set(5,WATER,-318);g.add(da)}
    if(MAP==1)for(let t=0;t<4;t++){const p=new THREE.Mesh(new THREE.PlaneGeometry(13,131),wm);p.rotation.x=-PI/2;p.position.set(-176+t*13.5+6.5,-.35+(3-t)*.35+.09,11.5);g.add(p)}}
  W.anim.push(t=>{wt.offset.set(t*.02,t*.05)});
  // ---- tanaman ----
  const inst=async(name,list,sc,o={})=>{const src=await glb(name);src.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(src),s0=sc/(box.max.y-box.min.y);const chunks={};list.forEach(p=>{const c=(p.x+SIZE)/112|0,d=(p.z+SIZE)/112|0;(chunks[c+'_'+d]??=[]).push(p)});
    src.traverse(m=>{if(!m.isMesh)return;const mt=m.material;mt.metalness=0;mt.roughness=.9;if(mt.map&&mt.alphaTest==0&&/Leav|Grass|Flow/.test(mt.name)){mt.alphaTest=.45}mt.transparent=false;if(/Leav|Grass|Flow/.test(mt.name))mt.side=2;if(o.tint&&/Leav|Green/.test(mt.name))mt.color.set(o.tint[mt.name]||o.tint.d||'#fff');if(mt.name=='Wood')mt.color.set('#8a7058');
      if(o.sway&&!mt.userData.w){mt.userData.w=1;mt.onBeforeCompile=s=>{satuSisi(s);s.uniforms.T=W.T;s.vertexShader='uniform float T;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*.31+instanceMatrix[3][2]*.17;transformed.x+=sin(T*1.6+ph)*position.y*'+o.sway.toFixed(3)+';\n#endif')}}
      for(const c in chunks){const L=chunks[c],im=new THREE.InstancedMesh(m.geometry,mt,L.length),d=new THREE.Object3D(),mm=new THREE.Matrix4();L.forEach((p,i)=>{d.position.set(p.x,p.y??ground(p.x,p.z)-.05,p.z);d.rotation.set(0,p.r??rnd()*6.28,0);d.scale.setScalar(s0*(p.s||1));d.updateMatrix();im.setMatrixAt(i,mm.multiplyMatrices(d.matrix,m.matrixWorld))});im.castShadow=!o.ns;im.receiveShadow=!!o.rs;im.computeBoundingSphere();im.userData.ch=1;g.add(im)}})};
  W.T={value:0};W.anim.push(t=>W.T.value=t);
  reseed(99);const spotOk=(x,z,r)=>roadDist(x,z)>6.5+r&&free(x,z,r)&&Math.hypot(x-PX,z-PZ)>52&&(MAP==1?!(x<-120&&x>-178&&z>-57&&z<80)&&!(Math.abs(x-14)<13&&z>70&&z<236)&&!(x>140&&x<276&&Math.abs(z)<108):MAP==2?!(x>78&&x<172&&Math.abs(z)<62)&&Math.hypot(x-80,z+178)>12:Math.hypot(x-KAWAH.x,z-KAWAH.z)>75);
  const LS=SIZE*1.72,pick=(n,r,cond=()=>true)=>{const l=[];let t=0;while(l.length<n&&t++<n*40){const x=(rnd()-.5)*LS+PT.batas[0],z=(rnd()-.5)*LS+PT.batas[1];if(ground(x,z)>WATER+.5&&spotOk(x,z,r)&&cond(x,z)&&l.every(p=>Math.hypot(p.x-x,p.z-z)>r*1.6))l.push({x,z,s:.75+rnd()*.5})}return l};
  const f=q?1:.5,hut=(x,z)=>MAP==1&&z<-195;
  const pa=pick((MAP==1?130:MAP==2?330:30)*f|0,2.4,(x,z)=>x<130&&!hut(x,z)||MAP==2),pb=pick((MAP==1?90:MAP==2?50:130)*f|0,3.4,(x,z)=>!hut(x,z)&&(MAP!=2||ground(x,z)>2.4)),bu=pick((MAP==3?190:200)*f|0,.8),pn=MAP==2?[]:pick((MAP==1?260:240)*f|0,3,(x,z)=>MAP==1?hut(x,z):ground(x,z)<62);
  for(let i=0;i<A.length;i+=13)for(const e of[-1,1]){const p=along('A',i,e*(7.6+rnd()*1.5));if(rnd()<(MAP==3?.12:.6)&&spotOk(p.x,p.z,0))pa.push({x:p.x,z:p.z,s:.8+rnd()*.4})}
  if(MAP==1)for(let z=-90;z<=90;z+=22)for(const x of[157,257])if(Math.abs(z)>14)if(roadDist(x,z)>4.7)pb.push({x,z,s:.55});
  for(const p of pa)circles.push({x:p.x,z:p.z,r:.32});for(const p of pb)circles.push({x:p.x,z:p.z,r:.4});for(const p of pn)circles.push({x:p.x,z:p.z,r:.35});
  // pinus: batang + tiga kerucut
  if(pn.length){const kk=new Kit();kk.cyl('b',.17,3,0,1.4,0,0,0,0,6,.1);for(const[y,r,h]of[[3,1.75,3],[4.7,1.35,2.6],[6.3,.9,2.3]])kk.at('d',new THREE.ConeGeometry(r,h,7,1,true),0,y,0,0,y,0);const G0=kk.group({b:new St({color:0x5a4030,roughness:.95}),d:new St({color:MAP==1?0x2f6b38:0x3c6a35,roughness:.95,side:2})}),ch={};pn.forEach(p=>(ch[((p.x+SIZE)/112|0)+'_'+((p.z+SIZE)/112|0)]??=[]).push(p));const d=new THREE.Object3D();for(const o of G0.children)for(const c in ch){const L=ch[c],im=new THREE.InstancedMesh(o.geometry,o.material,L.length);L.forEach((p,i)=>{d.position.set(p.x,ground(p.x,p.z)-.1,p.z);d.rotation.set(0,p.x*7,0);d.scale.setScalar(p.s*1.25);d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.castShadow=true;im.computeBoundingSphere();im.userData.ch=1;g.add(im)}}
  // kebun teh berbaris
  if(MAP==3){const L=[],ge=new THREE.SphereGeometry(1,7,5);ge.scale(1.05,.62,.75);for(let z=112;z<262;z+=3)for(let x=-196;x<156;x+=2.1){const X=x+Math.sin(z*.05)*6,Z=z+Math.sin(x*.045)*5;if(roadDist(X,Z)<7.5||!free(X,Z,1)||fbm(X/45,Z/45)<-.12)continue;L.push([X,Z])}const st=q?1:2,Q=L.filter((_,i)=>i%st==0),ch={};Q.forEach(p=>(ch[((p[0]+SIZE)/112|0)+'_'+((p[1]+SIZE)/112|0)]??=[]).push(p));const mt=new THREE.MeshLambertMaterial({color:0x4f8f35}),d=new THREE.Object3D();for(const c in ch){const im=new THREE.InstancedMesh(ge,mt,ch[c].length);ch[c].forEach((p,i)=>{d.position.set(p[0],ground(p[0],p[1])+.35,p[1]);d.scale.setScalar((.85+hsh(p[0],p[1])*.3)*(q?1:1.3));d.rotation.y=hsh(p[1],p[0])*.5;d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.computeBoundingSphere();im.userData.ch=1;im.userData.teh=1;im.receiveShadow=true;g.add(im)}}
  const green={Leaves_NormalTree:'#d6ff8a',d:'#b4e070',Green_Tree:'#4f8f35',DarkGreen_Tree:'#38702c'};
  const plo=[];if(MAP==1)for(const c of[[-52,-40],[24,58],[-60,52],[30,-30],[-70,0],[40,10]])plo.push({x:c[0],z:c[1],s:1.2});if(MAP==1)for(let i=0;i<9;i++){const a=i/9*2*PI+.5;plo.push({x:207+Math.sin(a)*17.5,z:-48+Math.cos(a)*15,s:.8+rnd()*.3})}for(const p of plo)circles.push({x:p.x,z:p.z,r:.5});
  await Promise.all([inst('palm4',pa.filter((_,i)=>i%2),7.5,{sway:.012,tint:green}),inst('palm3',pa.filter((_,i)=>i%2==0),6.6,{sway:.012,tint:green}),inst('tree1',[...pb.filter((_,i)=>i%2),...plo],8,{sway:.004,tint:green}),inst('tree2',pb.filter((_,i)=>i%2==0),7,{sway:.004,tint:green}),
    inst('bushf',bu,1.3,{sway:.006,tint:{d:'#8dbb58'},ns:1}),inst('plant',pick(90*f|0,.4),1.3,{tint:{d:'#7fb04d'},ns:1}),inst('rock',pick(50*f|0,.8,(x,z)=>true).concat(MAP!=1?[]:[...Array(26)].map((_,i)=>{const z=-150+i*13;return{x:riverX(z)+(i%2?7:-7),z,s:1+rnd()}})),.9,{rs:1})]);
  // padi
  if(MAP==1){const n=q?5200:2600,ge=(()=>{const p=[],c=[];for(let b=0;b<9;b++){const a=b*2.4,r=.03+.1*hsh(b,3),x=Math.cos(a)*r,z=Math.sin(a)*r,l=.12+.1*hsh(b,8),h=.6+.25*hsh(b,5),w=.018;const dx=Math.cos(a),dz=Math.sin(a);p.push(x-dz*w,0,z+dx*w,x+dz*w,0,z-dx*w,x+dx*l,h,z+dz*l, x+dx*l,h,z+dz*l,x+dx*l-dz*.012,h*.97,z+dz*l+dx*.012,x+dx*l*2.3,h*.8,z+dz*l*2.3);c.push(.13,.3,.05,.13,.3,.05,.45,.68,.16,.45,.68,.16,.3,.5,.1,.85,.68,.2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const nn=new Float32Array(p.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new THREE.BufferAttribute(nn,3));return g})();
    const mt=new THREE.MeshLambertMaterial({vertexColors:true,side:2});mt.onBeforeCompile=s=>{satuSisi(s);s.uniforms.T=W.T;s.vertexShader='uniform float T;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.22+instanceMatrix[3][2]*.13;float sw=sin(T*2.+ph)+.5*sin(T*3.3+ph*2.1);transformed.x+=sw*position.y*position.y*.14;')};
    for(let t=0;t<4;t++){const im=new THREE.InstancedMesh(ge,mt,n/4|0),d=new THREE.Object3D(),cl=Math.floor(12/.62);for(let i=0;i<(n/4|0);i++){d.position.set(-176+t*13.5+.7+(i%19)*.64+rnd()*.12,-.35+(3-t)*.35,-53+(i/19|0)*(129/((n/4)/19)));d.rotation.y=rnd()*6;d.scale.setScalar(1.15+rnd()*.5);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.computeBoundingSphere();im.receiveShadow=true;g.add(im)}}
  // rumput ngikut kamera
  {const n=q?1500:500,Rg=q?34:24,s0=.62,p=[],c=[],nn=[];for(let b=0;b<8;b++){const a=b*2.4,r=.02+.2*hsh(b,3),x=Math.cos(a)*r,z=Math.sin(a)*r,h=.45+.5*hsh(b,5),l=.1+.25*hsh(b,7),w=.022,dx=Math.cos(a+1),dz=Math.sin(a+1);const m=[x+dx*l*.35,h*.6,z+dz*l*.35],t=[x+dx*l,h,z+dz*l];p.push(x-dz*w,0,z+dx*w,x+dz*w,0,z-dx*w,m[0]+dz*w*.7,m[1],m[2]-dx*w*.7,x-dz*w,0,z+dx*w,m[0]+dz*w*.7,m[1],m[2]-dx*w*.7,m[0]-dz*w*.7,m[1],m[2]+dx*w*.7,m[0]-dz*w*.7,m[1],m[2]+dx*w*.7,m[0]+dz*w*.7,m[1],m[2]-dx*w*.7,...t);const A=[.16,.24,.05],B=[.33,.46,.11],C=[.62,.72,.24];for(const q of[A,A,B,A,B,B,B,B,C]){c.push(...q);nn.push(0,1,0)}}const ge=new THREE.BufferGeometry();for(const[k,v]of[['position',p],['color',c],['normal',nn]])ge.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
    const mt=new THREE.MeshLambertMaterial({vertexColors:true,side:2});mt.onBeforeCompile=s=>{satuSisi(s);s.uniforms.T=W.T;s.vertexShader='uniform float T;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(T*2.2+instanceMatrix[3][0]*.5+instanceMatrix[3][2]*.3)*position.y*.12;')};
    const im=new THREE.InstancedMesh(ge,mt,n),P=[...Array(n)].map(()=>[(rnd()-.5)*2*Rg,(rnd()-.5)*2*Rg,rnd()*6,.7+rnd()*.7]),d=new THREE.Object3D();im.frustumCulled=false;im.receiveShadow=true;g.add(im);W.rumput=im;let init=true;
    W.grass=(cx,cz)=>{let ch=false;for(let i=0;i<n;i++){const p=P[i];let m=init;while(p[0]-cx>Rg){p[0]-=2*Rg;m=1}while(p[0]-cx<-Rg){p[0]+=2*Rg;m=1}while(p[1]-cz>Rg){p[1]-=2*Rg;m=1}while(p[1]-cz<-Rg){p[1]+=2*Rg;m=1}
      if(m){const x=p[0],z=p[1],ok=roadDist(x,z)>5.2&&Math.hypot(x-PX,z-PZ)>49&&ground(x,z)>(MAP==2?1.5:WATER+.4)&&(MAP!=1||!(x<-122&&x>-176&&z>-55&&z<78)&&!(x>140&&x<274&&Math.abs(z)<104))&&(MAP!=3||ground(x,z)<38);d.position.set(x,ground(x,z)-.03,z);d.rotation.y=p[2];d.scale.setScalar(ok?s0*p[3]:0);d.updateMatrix();im.setMatrixAt(i,d.matrix);ch=true}}init=false;if(ch)im.instanceMatrix.needsUpdate=true}}
  // gunung latar
  {const ge=new THREE.CylinderGeometry(1,1,1,140,14,true),p=ge.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),t=p.getY(i)+.5;let h=50+70*Math.abs(noise(a*2.2+20,1))+34*Math.abs(noise(a*7,9));for(const[c,w,q]of[[2.6,.42,250],[-2.0,.36,190],[.7,.3,150]]){let d=Math.abs(Math.atan2(Math.sin(a-c),Math.cos(a-c)));if(MAP==2)h=0;else h=Math.max(h,q*Math.pow(Math.max(0,1-d/w),1.35)*(d<.035?.93:1))}const R=860-t*(230)*Math.min(1,h/160);p.setXYZ(i,Math.sin(a)*R,-12+h*Math.pow(t,1.0)+noise(a*40,t*6)*6*t,Math.cos(a)*R)}
    ge.computeVertexNormals();const m=new THREE.Mesh(ge,new THREE.MeshLambertMaterial({color:0x5d8064,side:2,fog:true}));if(MAP==2)m.scale.y=.16;m.scale.x=m.scale.z=1.25;W.mount=m;g.add(m)}
  // cahaya lampu jalan (malam)
  {const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:glowTex(),color:0xffb45a,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),W.lamps.length),d=new THREE.Object3D();d.rotation.x=-PI/2;W.lamps.forEach((l,i)=>{d.position.set(l.x,l.y-6.5+.12,l.z);d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.visible=false;im.frustumCulled=false;g.add(im);
    const pt=new THREE.Points(new THREE.BufferGeometry().setFromPoints(W.lamps),new THREE.PointsMaterial({map:glowTex(),color:0xffd08a,size:2.6,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));pt.visible=false;g.add(pt);
    W.night=on=>{im.visible=pt.visible=on;M.lamp.emissiveIntensity=on?5:.1;M.glass.emissiveIntensity=on?.75:0;M.sign.emissiveIntensity=on?.55:0;M.glass.metalness=on?.2:.7}}
  // kapi (sapi)
  if(MAP!=2)(async()=>{const src=await glb('cow');const bx=new THREE.Box3().setFromObject(src);for(const[x,z,r]of MAP==1?[[-110,40,1],[-95,-30,2.4],[-92,-24,.4],[92,-34,3]]:[[-60,275,1],[-66,270,2.4],[160,235,.4]]){const c=src.clone(true);const SK=await import('three/addons/utils/SkeletonUtils.js');const cc=SK.clone(src);cc.scale.multiplyScalar(1.5/(bx.max.y-bx.min.y));cc.position.set(x,ground(x,z),z);cc.rotation.y=r;cc.traverse(m=>{if(m.isMesh){m.castShadow=true;m.material.metalness=0}});g.add(cc);circles.push({x,z,r:.8})}})();
  {const far=q?460:230,ls=[];g.updateMatrixWorld(true);g.traverse(o=>{if(!o.isMesh||!(o.name.includes('@')||o.isInstancedMesh&&o.userData.ch))return;let s=o.boundingSphere;if(!s){o.geometry.computeBoundingSphere();s=o.geometry.boundingSphere}ls.push([o,s.center.x,s.center.z,s.radius])});W.cull=(x,z,f=1)=>{const d=far*f;for(const[o,a,b,r]of ls)o.visible=Math.hypot(a-x,b-z)-r<d}}
  g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){o.matrixAutoUpdate=false;o.updateMatrix()}});
  return W;
}
