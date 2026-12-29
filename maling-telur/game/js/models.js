import * as THREE from 'three';
import {generate,eggExtra,simplify} from './modelgen.js';import {NU} from './noise.js';export {NU};
import {PETS,BIOMES,RAR,MUT} from './data.js';
export const T={value:0};           // waktu global
export const rimCol={value:new THREE.Color(0xcfe8ff)};
const cache=new Map(),wait=new Map();let W=null,res=36,q=[],busy=0;
export function setRes(r){res=r}
try{W=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});W.onmessage=e=>{busy--;const{id,g,err}=e.data;done(id,err?null:g);pump()};W.onerror=()=>{W=null;const k=[...wait.keys()];k.forEach(id=>{const w=wait.get(id);if(w)done(id,generate(w.spec,res))})}}catch(e){W=null}
function toGeo(g){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(g.pos,3));G.setAttribute('normal',new THREE.BufferAttribute(g.nor,3));G.setAttribute('color',new THREE.BufferAttribute(g.col,3));G.setAttribute('aPiv',new THREE.BufferAttribute(g.piv,3));G.setAttribute('aAni',new THREE.BufferAttribute(g.ani,4));G.setAttribute('aMat',new THREE.BufferAttribute(g.mat,4));G.setIndex(new THREE.BufferAttribute(g.pos.length/3<65536?new Uint16Array(g.idx):g.idx,1));G.computeBoundingSphere();G.boundingSphere.radius*=1.25;G.userData={h:g.h,r:g.r};if(g.l)G.userData.l=g.l.map(toGeo);return G}
export function lods(G,raw){return G.userData.l||(G.userData.l=[.3,.09].map(k=>toGeo(simplify(raw||G.userData.raw,k))))}
function done(id,g){const w=wait.get(id);wait.delete(id);if(!w||!g)return;const G=toGeo(g);cache.set(id,G);w.cb.forEach(f=>f(G))}
function pump(){while(W&&busy<2&&q.length){const j=q.shift();if(!wait.has(j.id))continue;busy++;W.postMessage(j)}}
export function getGeo(id,spec,cb,prio){if(cache.has(id)){cb&&cb(cache.get(id));return cache.get(id)}let w=wait.get(id);if(w){cb&&w.cb.push(cb);if(prio){const i=q.findIndex(j=>j.id===id);if(i>0)q.unshift(q.splice(i,1)[0])}return null}
 if(!W){const G=toGeo(generate(spec,res));cache.set(id,G);cb&&cb(G);return G}
 wait.set(id,{cb:cb?[cb]:[],spec});prio?q.unshift({id,spec,res}):q.push({id,spec,res});pump();return null}
// tingkat hemat (0 penuh, 1 ringan, 2 potato), stud, warna: dipasang jadi #define di semua shader
export const CF={low:0,stud:1};export const ck=n=>()=>n+CF.low+CF.stud+(CF.gr||'');export const fresh=()=>{};export const defs=()=>`#define LOW ${CF.low}\n#define STUD ${CF.stud}\n`;
export const studT={value:null};export function loadStud(ani){const t=new THREE.TextureLoader().load(new URL('../tex/stud.png',import.meta.url).href);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ani;studT.value=t}
export const Std=(o,phys)=>{if(CF.low>1){const{roughness,metalness,envMapIntensity,clearcoat,clearcoatRoughness,...r}=o;return new THREE.MeshLambertMaterial(r)}return phys&&!CF.low?new THREE.MeshPhysicalMaterial(o):(({clearcoat,clearcoatRoughness,...r})=>new THREE.MeshStandardMaterial(r))(o)};
export const STUDF=`uniform sampler2D tS;float stc(float t){return clamp(1.+(t*2.-1.)*1.75,.35,1.75);}float stud(vec3 p,vec3 n,float s){
#if STUD>0
vec3 a=abs(n);
#if LOW>0
vec2 q=a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;return stc(texture2D(tS,q*s*.25).r);
#else
a=pow(a,vec3(7.));a/=a.x+a.y+a.z;return stc(texture2D(tS,p.zy*s*.25).r*a.x+texture2D(tS,p.xz*s*.25).r*a.y+texture2D(tS,p.xy*s*.25).r*a.z);
#endif
#else
return 1.;
#endif
}`;
export const NOISE=`
#ifndef LOW
#define LOW 1
#endif
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
uniform sampler3D tN3,tF3,tC3;
float ns3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(tN3,(i+f+.5)/32.).r;}
float fb3(vec3 p){return texture(tF3,p/16.+.0078).r;}
vec2 celT(vec3 p){return texture(tC3,p/8.+.0104).rg*1.5;}
vec2 cel(vec3 p){vec3 i=floor(p-.5);float a=9.,b=9.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=i+vec3(x,y,z),r=g+.2+.6*vec3(h31(g),h31(g+17.),h31(g+31.))-p;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
vec3 hue(float h){return .5+.5*cos(6.2831*(h+vec3(0.,.33,.67)));}`;
// satu shader buat semua hewan dan pemain
export function petMat(mut=0,skin=0){const m=Std({vertexColors:true,roughness:1,metalness:1,envMapIntensity:.75});
 const u=m.userData.u={uMove:{value:0},uPh:{value:Math.random()*9},uCarry:{value:0},uMut:{value:mut},uFly:{value:0},uSkin:{value:skin},uFlash:{value:0},uSil:{value:0},uGait:{value:9},uNap:{value:0},uTilt:{value:0},uSt:{value:5.4}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,NU,{uT:T,uRim:rimCol,tS:studT});
  s.vertexShader=`varying vec3 vNo;attribute vec3 aPiv;attribute vec4 aAni;attribute vec4 aMat;uniform float uT,uMove,uPh,uCarry,uFly,uGait,uNap,uTilt;varying vec4 vMat;varying vec3 vO;
  mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
  mat3 aniM(out vec3 off){float t=uT+uPh,ty=aAni.x,w=aAni.y,f=aAni.z;off=vec3(0.);mat3 M=mat3(1.);float g=t*uGait;
   if(ty<.5)return M;
   if(ty<1.5)M=rx(sin(g+f)*.78*uMove*w);
   else if(ty<2.5)M=rz((sin(t*(3.+uFly*7.))*(.16+uFly*.5)+.08)*w);
   else if(ty<3.5)M=ry((sin(t*2.6+f)*.32+sin(g)*.18*uMove)*w)*rx(sin(t*1.7+f)*.1*w);
   else if(ty<4.5||ty>8.5){if(ty>8.5)w=1.;M=rz(uTilt*w)*ry(sin(t*.7+f)*.2*w*(1.-uMove*.7)*(1.-uNap))*rx((sin(t*1.9+f)*.055+sin(g*2.)*.05*uMove+uNap*.32)*w);}
   else if(ty<5.5)M=rx(mix(sin(g+f)*.85*uMove+sin(t*1.6)*.05,-2.85+sin(g*2.)*.06*uMove,uCarry)*w);
   else if(ty<6.5){float z=position.z/max(aAni.w,.01),k=clamp(.55-z*.55,0.,2.);off.x=sin(z*3.2+t*(2.4+uMove*6.))*.13*k*aAni.w*w;off.y=sin(z*2.1+t*1.8)*.05*aAni.w*w;M=ry(cos(z*3.2+t*(2.4+uMove*6.))*.3*k*w);M=mat3(1.);}
   else if(ty<7.5){vec3 d=(position-aPiv)/max(aAni.w,.01);float l=length(d);off=vec3(sin(t*2.1+f+l*3.),sin(t*1.7+f)*.35,cos(t*1.8+f*1.3+l*3.))*.15*l*w*aAni.w;}
   else M=ry(t*1.3);return M;}
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`vec3 aOff;mat3 aM=aniM(aOff);vec3 objectNormal=aM*normal;`)
   .replace('#include <begin_vertex>',`vMat=aMat;vO=position;vNo=normal;vec3 P0=position;if(aAni.x>8.5){float bt=fract((uT+uPh)*.27);float bl=max(uNap,smoothstep(.035,.012,abs(bt-.5))+smoothstep(.03,.01,abs(bt-.58))*step(.5,fract(uPh*3.7)));P0.y=mix(P0.y,aAni.y,min(bl,1.)*.9);}vec3 transformed=aM*(P0-aPiv)+aPiv+aOff;transformed.y+=abs(sin((uT+uPh)*uGait))*.045*uMove;float brt=sin((uT+uPh)*2.2)*.012;transformed.xz*=1.+brt*(1.-uMove);`);
  s.fragmentShader=defs()+`uniform float uT,uMut,uSkin,uFlash,uSil,uSt;uniform vec3 uRim;varying vec4 vMat;varying vec3 vO,vNo;${NOISE}${STUDF}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float em=vMat.z,mic=.5;
   #if STUD>0
   float sd=vMat.x>.2&&em<.9?stud(vO,vNo,uSt):1.;diffuseColor.rgb*=sd;
   #elif LOW<1
   float fur=ns3(vO*vec3(70.,26.,70.));mic=mix(fur,ns3(vO*46.),.35);if(vMat.x>.5)diffuseColor.rgb*=.8+.4*mic;else if(vMat.x>.2){vec2 cc=cel(vO*17.);diffuseColor.rgb*=.86+.28*smoothstep(.0,.35,cc.y-cc.x);}
   #endif
  
   diffuseColor.rgb*=vMat.w;vec3 bc=diffuseColor.rgb;vec3 mEm=vec3(0.);float mR=vMat.x,mM=vMat.y;float lum=dot(bc,vec3(.3,.55,.15));
   diffuseColor.rgb=min(diffuseColor.rgb,vec3(.74));if(uMut>.5&&uMut<1.5){diffuseColor.rgb=mix(vec3(.75,.8,.88),vec3(1.),lum)*(.55+lum*.7);mR=.22;mM=.95;}
   else if(uMut>1.5&&uMut<2.5){diffuseColor.rgb=vec3(1.,.66,.16)*(.6+lum*.9);mR=.2;mM=.95;mEm=vec3(.16,.08,.0)*(1.+pow(ns3(vO*30.+uT*2.),8.)*20.);}
   else if(uMut>2.5&&uMut<3.5){vec3 r=hue(vO.y*.7+vO.z*.35-uT*.35);diffuseColor.rgb=mix(bc,r*(.35+lum),.82);mEm=r*.16;mR=.3;}
   else if(uMut>3.5&&uMut<4.5){float l=abs(fb3(vO*4.+vec3(0,uT*1.5,uT))-.5);float k=smoothstep(.035,.0,l)*step(.35,h31(floor(vec3(uT*9.))));diffuseColor.rgb=mix(bc,vec3(.12,.25,.6),.4);mEm=vec3(.35,.85,1.)*k*5.+vec3(.02,.07,.16);}
   else if(uMut>4.5&&uMut<5.5){vec2 c=cel(vO*6.);diffuseColor.rgb=mix(vec3(.55,.83,1.),vec3(1.),smoothstep(.1,.0,c.y-c.x))*(.55+lum*.6);mR=.12;mEm=vec3(.05,.13,.2);}
   else if(uMut>5.5&&uMut<6.5){vec2 c=cel(vO*5.+ns3(vO*8.)*.4);float k=smoothstep(.12,.0,c.y-c.x);diffuseColor.rgb=mix(bc*.25,vec3(.05,.02,.02),.5);mEm=mix(vec3(1.,.16,.01),vec3(1.,.75,.2),k)*k*(2.4+sin(uT*3.)*.7);}
   else if(uMut>6.5){float n=fb3(vO*3.+uT*.12);float st=pow(ns3(vO*38.),22.)*9.;diffuseColor.rgb=mix(vec3(.05,.02,.16),vec3(.32,.08,.55),n);mEm=vec3(.45,.12,.95)*pow(n,2.)*.9+vec3(st)+hue(n+uT*.1)*.08;mR=.25;}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mR+(mic-.5)*.2,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mM;')
   .replace('#include <emissivemap_fragment>',`float fr=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),3.);totalEmissiveRadiance+=bc*em*(.9+.18*sin(uT*3.))+mEm+uRim*fr*.22*(.3+lum)+vec3(uFlash);`)
   .replace('#include <opaque_fragment>','if(uSil>.5){outgoingLight=vec3(.012,.016,.03)+fr*vec3(.06,.08,.14);}\n#include <opaque_fragment>');};
 m.customProgramCacheKey=ck('pet');return m}
// bayangan pake model ringan yang gak ikut digambar di layar
export const ACT=new Set();const shM=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});export const shD=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:2});
export function shadowOf(G){const s=new THREE.Mesh(G,shM);s.castShadow=true;s.onBeforeShadow=()=>{G.drawRange.count=Infinity};s.onAfterShadow=()=>{};s.onBeforeRender=()=>{G.drawRange.count=0};s.onAfterRender=()=>{G.drawRange.count=Infinity};return s}
const _w=new THREE.Vector3();export function lodTick(x,y,z,k){for(const a of ACT){const m=a.body||a.mesh,g=a.gl;if(!m||!g)continue;_w.setFromMatrixPosition(m.matrixWorld);const d=Math.hypot(_w.x-x,_w.y-y,_w.z-z)*k/Math.max(.6,a.scale.x*(a.h>2.6?a.h*.42:1)),i=d<13?0:d<34?1:2;if(a.li!==i){a.li=i;m.geometry=g[Math.min(i,g.length-1)]}}}
export class Actor extends THREE.Group{constructor(id,spec,mut=0,prio){super();this.mat=petMat(mut);this.u=this.mat.userData.u;this.h=1;this.ready=false;if(['fish','serpent','ray','jelly'].includes(spec.b)||spec.hv)this.u.uFly.value=spec.hv?.75:.2;
  this.u.uSt.value=5.4/Math.max(1,(spec.s||1)*.62);getGeo(id,spec,G=>{this.mesh=new THREE.Mesh(G,this.mat);const l=G.userData.l;this.mesh.receiveShadow=CF.low<1;if(l&&CF.low<2){this.gl=[G,...l];ACT.add(this);this.add(shadowOf(l[1].index.count>1500?l[1]:l[0]))}else this.mesh.castShadow=true;this.h=G.userData.h;this.r=G.userData.r;this.add(this.mesh);this.ready=true;this.onready&&this.onready()},prio)}
 dispose(){ACT.delete(this);this.mat.dispose();this.removeFromParent()}}
export {toGeo};
export const petActor=(p,prio)=>new Actor(p.id,PETS[p.id].spec,p.m&&p.m.length?MUT[p.m[p.m.length-1]].i:0,prio);
// ---------- telur ----------
let eggG;const eggL=[];export const freshEgg=()=>{eggG=null;eggL.length=0;cache.clear()};function eggGeo(l=0){if(l?eggL[l]:eggG)return l?eggL[l]:eggG;const g=l?new THREE.SphereGeometry(.5,[0,26,14][l],[0,20,10][l]):new THREE.SphereGeometry(.5,CF.low>1?22:CF.low?32:48,CF.low>1?16:CF.low?24:36),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=y*2,k=1-.17*t-.06*t*t;p.setXYZ(i,x*.8*k,y*1.12+.56,z*.8*k)}g.computeVertexNormals();return l?eggL[l]=g:eggG=g}
const pal=(b,r)=>{const ps=BIOMES[b].pets.filter(p=>p[2]===r),p=ps[0]||BIOMES[b].pets[0],o=p[3].o||{};const n=x=>new THREE.Color(x);const a=n(o.c1??0x3b6fae),c=n(o.c2??0xffffff),d=n(o.pat?.c??o.mane??o.tuft??o.fc??o.wt??o.hc??o.spk?.c??o.shell??RAR[r].c);const L=q=>q.r*.3+q.g*.6+q.b*.1;if(L(a)>.6&&L(c)>.6)a.lerp(n(RAR[r].c),.6);if(Math.abs(L(d)-L(a))<.07)d.lerp(n(RAR[r].c),.7);return[a,c,d]};
export function eggMat(b,r,mut=0){const m=Std({roughness:.34,metalness:0,clearcoat:.65,clearcoatRoughness:.18,envMapIntensity:.9},1);const[a,c,d]=pal(b,r);
 const u=m.userData.u={uA:{value:a},uB:{value:c},uC:{value:d},uR:{value:new THREE.Color(RAR[r].c)},uPat:{value:b},uTier:{value:r},uCr:{value:0},uMut:{value:mut},uFlash:{value:0},uSd:{value:b*13.7+r*5.1},uBeat:{value:0}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,NU,{uT:T,tS:studT});s.vertexShader='varying vec3 vO,vNo;uniform float uBeat;\n'+s.vertexShader.replace('#include <begin_vertex>','vO=position;vNo=normal;vec3 transformed=position+normal*uBeat*(.02+.03*sin(position.y*9.));');
  s.fragmentShader=defs()+`uniform vec3 uA,uB,uC,uR;uniform float uPat,uTier,uCr,uMut,uFlash,uSd,uT,uBeat;varying vec3 vO,vNo;${NOISE}${STUDF}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 p=vO+uSd;vec3 q=vO;vec3 eEm=vec3(0.);float eR=.34,eM=0.;float an=atan(q.x,q.z);float n=fb3(p*4.);vec3 col=mix(uB,uA,smoothstep(.15,1.0,q.y+(n-.5)*.35));
   if(uPat<.5){vec2 c=cel(p*7.);col=mix(uC*.75,col,smoothstep(.28,.36,c.x));col=mix(col,uA*.6,smoothstep(.6,.7,ns3(p*22.))*.6);}
   else if(uPat<1.5){float w=sin(q.y*26.+sin(an*4.+uSd)*1.8);col=mix(col,uC,smoothstep(.25,.5,w));col=mix(col,vec3(1.),smoothstep(.9,1.,w)*.6);eR=.15;}
   else if(uPat<2.5){float z=abs(fract(an*1.9099+.5)-.5)*2.;float w=fract(q.y*6.+z*.55);col=mix(col,uC,step(.62,w));col=mix(col,uB,step(.93,w));eR=.55;}
   else if(uPat<3.5){float l=sin(an*6.+q.y*13.)*sin(an*6.-q.y*13.);col=mix(col,uC,smoothstep(.1,.25,l));col=mix(col,uB,smoothstep(.75,.85,l));}
   else if(uPat<4.5){vec2 c=cel(p*5.);float e=smoothstep(.09,.0,c.y-c.x);col=mix(mix(uA,vec3(.8,.94,1.),.35),vec3(1.),e);col=mix(col,uC,smoothstep(.2,.1,c.x)*.6);eR=.1;eEm=vec3(.3,.7,1.)*e*.12;}
   else if(uPat<5.5){vec2 c=cel(p*4.6+n*.6);float e=smoothstep(.1,.0,c.y-c.x);col=mix(uA*.35,vec3(.04,.03,.03),.45);eEm=mix(vec3(1.,.15,.0),vec3(1.,.7,.15),e)*e*(1.6+.6*sin(uT*2.+q.y*8.));eR=.7;}
   else if(uPat<6.5){vec2 c=cel(vec3(an*2.2,q.y*8.,uSd));col=mix(uA,uB,smoothstep(.2,.75,c.x));col=mix(col,uC,smoothstep(.16,.1,c.x));eEm=uC*smoothstep(.16,.05,c.x)*(1.+sin(uT*2.+c.x*9.))*.6;eR=.12;}
   else if(uPat<7.5){col=mix(uA,uB,smoothstep(.45,.55,n));vec2 c=cel(p*9.);col*=.7+.35*smoothstep(.0,.25,c.y-c.x);col=mix(col,uC,smoothstep(.58,.66,ns3(p*6.+9.)));eR=.75;}
   else if(uPat<8.5){float l=abs(fb3(p*3.2+vec3(0,uT*.35,0))-.5);float k=smoothstep(.03,.0,l);col=mix(uA*.6,uB*.7,n);eEm=vec3(.4,.85,1.)*k*2.6*(.5+.5*step(.4,h31(floor(vec3(uT*7.)))));eR=.2;}
   else if(uPat<9.5){float g=fb3(p*3.+uT*.1);float st=pow(ns3(vO*44.+uSd),20.)*12.;col=mix(vec3(.03,.01,.12),mix(uA,uC,g),g*g*1.4);eEm=mix(uA,uC,g)*pow(g,2.5)*1.3+vec3(st);eR=.12;}
   else if(uPat<10.5){vec2 c=cel(vec3(an*2.4,q.y*7.,uSd));float pt=cos(5.*atan(fract(an*2.4)-.5,fract(q.y*7.)-.5))*.12;col=mix(col,uC,smoothstep(.34,.28,c.x+pt));col=mix(col,vec3(1.,.95,.6),smoothstep(.1,.07,c.x));}
   else if(uPat>14.5){vec2 g=vec2(an*1.9099*2.,q.y*7.);g.x+=step(1.,mod(g.y,2.))*.5;vec2 f=abs(fract(g)-.5);float id=h31(vec3(floor(g),uSd));col=id<.25?vec3(.9,.12,.14):id<.5?vec3(1.,.78,.05):id<.75?vec3(.05,.4,.9):vec3(.1,.68,.25);col*=1.-.55*smoothstep(.44,.5,max(f.x,f.y));eR=.2;}
   else if(uPat>13.5){vec2 g=vec2(an*2.5465,q.y*8.);vec2 f=fract(g)-.5;float id=h31(vec3(floor(g),uSd));float l=id<.5?abs(f.x):abs(f.y);float k=smoothstep(.07,.03,l)+smoothstep(.16,.1,length(f))*step(.6,id);col=mix(vec3(.05,.06,.12),uA*.4,n);eEm=mix(vec3(.05,1.,.9),vec3(1.,.1,.55),step(.5,h31(vec3(floor(g),3.))))*k*(1.+.8*sin(uT*4.+g.y*1.5+id*6.));eM=.6;eR=.25;}
   else if(uPat>12.5){float g=fb3(p*3.+vec3(0.,-uT*.35,0.));col=mix(vec3(.05,.03,.09),uA*.45,g);eEm=vec3(.15,1.,.6)*pow(g,3.)*1.7;vec2 e1=vec2(abs(fract(an*.9549+.5)-.5)*2.2-.32,q.y-.68);float ey=smoothstep(.13,.1,length(e1*vec2(1.,1.25)));eEm+=vec3(.4,1.,.7)*ey*1.8;eR=.4;}
   else if(uPat>11.5){float w=sin(an*3.+q.y*15.);col=mix(vec3(1.,.95,.97),mix(uA,vec3(1.,.25,.45),.45),smoothstep(-.12,.12,w));vec2 c=cel(p*9.);col=mix(col,hue(h31(floor(p*9.)))*.9,smoothstep(.2,.14,c.x)*.9);eR=.12;}
   else{float w=sin(an*8.)*.5+sin(q.y*22.+sin(an*4.)*2.);col=mix(vec3(1.,.97,.9),uA,.35);float k=smoothstep(.75,1.,w);col=mix(col,vec3(1.,.72,.2),k);eM=k*.9;eR=.18;eEm=vec3(1.,.7,.25)*k*.35+uC*.05;}
   
#if STUD>0
col*=stud(vO,vNo,5.2);
#elif LOW<1
col*=.9+.2*ns3(p*40.);
#endif
col*=mix(.62,1.,smoothstep(0.,.28,q.y));
   if(uTier>5.5){float bnd=smoothstep(.035,.02,abs(q.y-.5-.03*sin(an*6.+uT)));col=mix(col,uR,bnd);eEm+=uR*bnd*1.4;}
   if(uMut>.5&&uMut<1.5){col=vec3(.82,.87,.94)*(.6+.5*dot(col,vec3(.33)));eM=.95;eR=.2;}else if(uMut>1.5&&uMut<2.5){col=vec3(1.,.68,.17)*(.6+.6*dot(col,vec3(.33)));eM=.95;eR=.18;}
   else if(uMut>2.5&&uMut<3.5){vec3 h=hue(q.y+an*.16-uT*.3);col=mix(col,h,.75);eEm+=h*.22;}else if(uMut>3.5&&uMut<4.5){float l=abs(fb3(vO*5.+vec3(0,uT*1.6,uT))-.5);eEm+=vec3(.35,.85,1.)*smoothstep(.04,.0,l)*4.;}
   else if(uMut>4.5&&uMut<5.5){col=mix(col,vec3(.75,.93,1.),.65);eR=.08;eEm+=vec3(.04,.12,.18);}else if(uMut>5.5&&uMut<6.5){vec2 c=cel(vO*5.);eEm+=vec3(1.,.3,.03)*smoothstep(.13,.0,c.y-c.x)*3.;col*=.4;}
   else if(uMut>6.5){float g=fb3(vO*4.+uT*.15);col=mix(col,vec3(.12,.04,.3),.7);eEm+=vec3(.5,.15,1.)*g*g+vec3(pow(ns3(vO*40.),20.)*9.);}
   float hb=uCr;if(hb>.02){vec2 c=cel(vO*5.2+n*.7);float e=smoothstep(.055*min(1.,hb*1.6),.0,c.y-c.x)*smoothstep(1.02-hb*.95,.9-hb*.95,abs(q.y-.62)*1.2+ns3(vO*3.)*.35-.1);col=mix(col,vec3(.02),e*.6);eEm+=mix(uR,vec3(1.,.95,.75),.45)*e*(1.4+uBeat*3.);}
   diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=eR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=eM;')
   .replace('#include <emissivemap_fragment>',`float fr=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),2.6);totalEmissiveRadiance+=eEm+uR*fr*(.12+uTier*.07)+vec3(uFlash);`)};
 m.customProgramCacheKey=ck('egg');return m}
const exG=new Map();
export class Egg extends THREE.Group{constructor(b,r,mut=0,z=0){super();this.mat=eggMat(b,r,mut);this.u=this.mat.userData.u;this.body=new THREE.Mesh(eggGeo(),this.mat);this.add(this.body);if(CF.low>1)this.body.castShadow=true;else{this.gl=[eggGeo(),eggGeo(1),eggGeo(2)];ACT.add(this);this.add(shadowOf(eggGeo(2)))}this.tier=r;const k=b*20+r;if(!exG.has(k)){const p=pal(b,r).map(c=>c.getHex());const g=eggExtra(r,new THREE.Color(RAR[r].c).getHex(),p[2]);exG.set(k,g?toGeo(g):null)}const g=exG.get(k);if(g){this.xm=petMat(0);this.xm.userData.u.uFly.value=.1;this.x=new THREE.Mesh(g,this.xm);this.add(this.x)}this.base=1}
 tick(t){if(this.x){this.x.rotation.y=t*.7;this.x.position.y=Math.sin(t*1.6)*.025}}
 dispose(){ACT.delete(this);this.mat.dispose();this.xm&&this.xm.dispose();this.removeFromParent()}}
// ---------- gambar indeks ----------
let IR,IS,IC,IL;const icons=new Map();
export function iconInit(renderer,env){IR=renderer;IS=new THREE.Scene();IS.environment=env;IS.environmentIntensity=.5;IC=new THREE.PerspectiveCamera(26,1,.1,60);const k=new THREE.DirectionalLight(0xfff2dd,2.5);k.position.set(3,5,5);const b=new THREE.DirectionalLight(0x9ac8ff,1.6);b.position.set(-4,2,-3);IS.add(k,b,new THREE.HemisphereLight(0xffffff,0x887766,.6))}
let RT,cv;
export function shot(obj,h,r,size=160,yaw=.62){if(!RT){RT=new THREE.WebGLRenderTarget(size*2,size*2,{samples:4,colorSpace:THREE.SRGBColorSpace});cv=document.createElement('canvas');cv.width=cv.height=size*2}
 const S=size*2;IS.add(obj);obj.rotation.y=yaw;const R=Math.max(h*.56,r*.92),d=R/Math.tan(13*Math.PI/180)*1.02;IC.position.set(0,h*.5+d*.2,d);IC.lookAt(0,h*.49,0);const oc=IR.getClearColor(new THREE.Color()).clone(),oa=IR.getClearAlpha(),ot=IR.getRenderTarget(),tm=IR.toneMapping,sh=IR.shadowMap.enabled;IR.setRenderTarget(RT);IR.setClearColor(0,0);IR.clear();IR.render(IS,IC);const px=new Uint8Array(S*S*4);IR.readRenderTargetPixels(RT,0,0,S,S,px);IR.setRenderTarget(ot);IR.setClearColor(oc,oa);IS.remove(obj);
 const x=cv.getContext('2d'),im=x.createImageData(S,S);const g=v=>v>255?255:v;for(let y=0;y<S;y++){for(let i=0;i<S;i++){const a=((S-1-y)*S+i)*4,b=(y*S+i)*4,al=px[a+3]/255||1;im.data[b]=g(px[a]/al);im.data[b+1]=g(px[a+1]/al);im.data[b+2]=g(px[a+2]/al);im.data[b+3]=px[a+3]}}x.putImageData(im,0,0);const o=document.createElement('canvas');o.width=o.height=size;const y=o.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(cv,0,0,size,size);return o.toDataURL('image/webp',.85)}
export const peek=k=>icons.get(k);
export function petIcon(id,mut,cb){const k=id+'|'+(mut||0);if(icons.has(k)){cb(icons.get(k));return}getGeo(id,PETS[id].spec,G=>{if(icons.has(k))return cb(icons.get(k));const m=petMat(mut||0);m.userData.u.uPh.value=.4;const M=new THREE.Mesh(G,m);const t=T.value;const u=shot(M,G.userData.h,G.userData.r);m.dispose();icons.set(k,u);cb(u)})}
export function eggIcon(b,r,mut,cb){const k='e'+b+'_'+r+'|'+(mut||0);if(icons.has(k)){cb(icons.get(k));return}const e=new Egg(b,r,mut||0);const u=shot(e,r>=9?1.55:1.12,r>=8?.85:r>=6?.72:.5,160,.4);e.dispose();icons.set(k,u);cb(u)}

export function skinIcon(k,spec,cb){const id='sk'+k;if(icons.has(id))return cb(icons.get(id));getGeo('pl'+k,spec,G=>{const m=petMat(0),M=new THREE.Mesh(G,m);const u=shot(M,G.userData.h,G.userData.r);m.dispose();icons.set(id,u);cb(u)})}
