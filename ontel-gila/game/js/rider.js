// Orang: model rig gratis (CC0 Quaternius), kulit rambut baju diganti, posenya dihitung IK tiap frame.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SK from 'three/addons/utils/SkeletonUtils.js';
import {V,Kit,param,kecilin} from './geo.js';
import {GAYA} from './gaya.js';
import {topiBaru} from './modif.js';
export const gl=new GLTFLoader();gl.register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'gambar'}});const cache={};
export const glb=n=>cache[n]??=gl.loadAsync('m/'+n+'.glb').then(g=>{const S=new Set();g.scene.traverse(o=>{for(const m of[].concat(o.material||[]))for(const k in m)if(m[k]?.isTexture&&!S.has(m[k])){S.add(m[k]);kecilin(m[k])}});return g.scene});
// Orang asli hasil scan (Microsoft Rocketbox, lisensi MIT), dipotong jadi kepala, atasan, bawahan biar bisa tuker baju
export const ORANG={
  dito:{nama:'Rian',g:'l',k:'l10',a:'j1',b:'j1'},bagas:{nama:'Bagas',g:'l',k:'l17',a:'l17',b:'l09'},rafi:{nama:'Rafi',g:'l',k:'l01',a:'l01',b:'l01'},
  pantai:{nama:'Mas Yono',g:'l',k:'l09',a:'l09',b:'l01'},montir:{nama:'Bang Udin',g:'l',k:'l20',a:'l20',b:'l09'},joko:{nama:'Pak Joko',g:'l',k:'l05',a:'l05',b:'l05',topi:'caping'},rt:{nama:'Pak RT',g:'l',k:'l14',a:'l14',b:'l14',topi:'peci'},
  sari:{nama:'Sari',g:'p',k:'p12',a:'p12',b:'p12'},ayu:{nama:'Ayu',g:'p',k:'p05',a:'p05',b:'p05'},dewi:{nama:'Dewi',g:'p',k:'p07',a:'p07',b:'p05'},rina:{nama:'Rina',g:'p',k:'p03',a:'p03',b:'p09'},maya:{nama:'Maya',g:'p',k:'p14',a:'p14',b:'p09'},gilang:{nama:'Gilang',g:'l',k:'l04',a:'l04',b:'l04'},yusuf:{nama:'Yusuf',g:'l',k:'l12',a:'l12',b:'l09'},arif:{nama:'Arif',g:'l',k:'l16',a:'l16',b:'l09'},hendra:{nama:'Hendra',g:'l',k:'l02',a:'l02',b:'l05'},tono:{nama:'Tono',g:'l',k:'l07',a:'l07',b:'l06'},ibu:{nama:'Bu Tini',g:'p',k:'p06',a:'p06',b:''}};
export const BAJU={l:{j1:['Jersey merah',0],l10:['Jaket olahraga',0],l09:['Kaos hitam',400],l01:['Kaos garis',400],l06:['Kaos panjang merah',500],l08:['Kemeja biru',600],l17:['Hoodie biru',900],l20:['Hoodie cokelat',900],l05:['Rompi',1000],j2:['Jersey biru',1500],l16:['Kaos biru tua',500],l02:['Sweater krem',700],l04:['Jaket hoodie abu',900],l12:['Jaket jeans',1100],l07:['Kemeja flanel',900]},p:{p12:['Hoodie hitam',0],p08:['Kaos abu',400],p05:['Blazer pink',900],p03:['Atasan ungu',600],p07:['Jaket cokelat',900],p14:['Blazer krem',1000]}};
export const CELANA={l:{j1:['Celana jersey',0],l10:['Training',0],l01:['Pendek krem',300],l09:['Jeans terang',500],l06:['Jeans gelap',500],l14:['Celana krem',600],l04:['Celana kargo',700]},p:{p12:['Pendek denim',0],p05:['Jeans',400],p09:['Panjang hitam',500]}};
// warna rata rata tekstur di titik tertentu, buat nyamain kulit leher sama celana
const wCache=new Map();function warnaDi(m,cek,kulit=1){const k=m.geometry.uuid;if(wCache.has(k))return wCache.get(k);const im=m.material.map?.image,c=new THREE.Color(.45,.24,.13);if(im?.width){const N=128,cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,N,N);const d=x.getImageData(0,0,N,N).data,u=m.geometry.attributes.uv,L=[];for(const i of cek){const a=((u.getX(i)%1+1)%1*N)|0,b=((u.getY(i)%1+1)%1*N)|0,o=(b*N+a)*4;const R=d[o],B=d[o+2];if(kulit&&!(R>B*1.3&&R>70))continue;L.push([R,d[o+1],B])}L.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);const q=L[L.length>>1];if(q)c.setRGB(q[0]/255,q[1]/255,q[2]/255,THREE.SRGBColorSpace)}wCache.set(k,c);return c}
// tabung penyambung: leher ke dada, sama pinggang ke celana. Ikut tulang, jadi gak pernah bolong pas nunduk
function sambungan(r,s,rings,bones,col,rough=.8){const n=18,p=[],ix=[],si=[],sw=[];for(const R of rings)for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push((R.x+Math.cos(a)*R.rx)*s,R.y*s,(R.z+Math.sin(a)*R.rz)*s);si.push(0,1,2,0);sw.push(R.w[0],R.w[1],R.w[2],0)}for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({color:col,roughness:rough,side:2,envMapIntensity:.7}));m.material.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmvPosition.xyz+=normalize(mvPosition.xyz)*.075;gl_Position=projectionMatrix*mvPosition;')};m.material.customProgramCacheKey=()=>'sbg';m.name='sambungan';m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;r.root.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones,bones.map(b=>b.matrixWorld.clone().invert())),new THREE.Matrix4());return m}
const lingkar=(m,L)=>{const p=m.geometry.attributes.position;let a=9,b=-9,c=9,d=-9;for(const i of L){const x=p.getX(i),z=p.getZ(i);a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}return{x:(a+b)/2,z:(c+d)/2,rx:(b-a)/2,rz:(d-c)/2}};
function tambal(r,s,kepala,atasan,bawahan){const B=r.B;
  if(kepala){const p=kepala.geometry.attributes.position;let y=9;for(let i=0;i<p.count;i++)y=Math.min(y,p.getY(i));const L=[];for(let i=0;i<p.count;i++)if(p.getY(i)<y+.03)L.push(i);const o=lingkar(kepala,L),J=kepala.skeleton.bones,sk=kepala.geometry.attributes.skinIndex,sw=kepala.geometry.attributes.skinWeight,w=[0,0,0];for(const i of L)for(let q=0;q<4;q++){const n=J[sk.getComponent(i,q)]?.name,v=sw.getComponent(i,q);w[n=='Head'?2:n=='Neck'?1:0]+=v}const t=w[0]+w[1]+w[2]||1,W=w.map(v=>v/t),ring=(dy,kx,kz,m,dz=0)=>({x:o.x,z:o.z+dz,y:y+dy,rx:o.rx*kx,rz:o.rz*kz,w:[W[0]*m+1-m,W[1]*m,W[2]*m]});
    sambungan(r,s,[ring(.035,.93,.93,1),ring(.012,.985,.985,1),ring(.002,1.25,1.12,.8),ring(-.014,1.75,1.25,.45),ring(-.045,2.1,1.35,.15),ring(-.1,2.2,1.2,0)],[B.Chest,B.Neck,B.Head],warnaDi(kepala,L),.7)}
  if(atasan&&bawahan){const p=atasan.geometry.attributes.position,J=atasan.skeleton.bones,sk=atasan.geometry.attributes.skinIndex,sw=atasan.geometry.attributes.skinWeight,inti=i=>{let b=0,v=-1;for(let q=0;q<4;q++)if(sw.getComponent(i,q)>v){v=sw.getComponent(i,q);b=sk.getComponent(i,q)}return/Hips|Abdomen|Torso|UpperLeg/.test(J[b]?.name)};const C=[];let y=9;for(let i=0;i<p.count;i++)if(inti(i)){C.push(i);y=Math.min(y,p.getY(i))}const L=C.filter(i=>p.getY(i)<y+.05);const o=lingkar(atasan,L),bp=bawahan.geometry.attributes.position;let by=-9;for(let i=0;i<bp.count;i++)by=Math.max(by,bp.getY(i));const T=[];for(let i=0;i<bp.count;i++)if(bp.getY(i)>by-.09)T.push(i);
    const g=(yy,k,w)=>({x:o.x,z:o.z,y:yy,rx:o.rx*k,rz:o.rz*k,w}),pt=by-.13;sambungan(r,s,[g(Math.max(y,pt)+.1,.84,[0,.4,.6]),g(Math.max(y,pt)+.035,.93,[.4,.5,.1]),g(Math.min(y,pt)+.0,.94,[.85,.15,0]),g(Math.min(y,pt)-.03,.86,[1,0,0]),g(Math.min(y,pt)-.045,.05,[1,0,0])],[B.Hips,B.Abdomen,B.Torso],new THREE.Color(0x1b1c20),.9)}}
const dirs=(o,c)=>c.getWorldPosition(new THREE.Vector3()).sub(o.getWorldPosition(new THREE.Vector3())).normalize();
// lengan doang, buat kamera mata: segitiga baju yang ikut tulang lengan
const LG=new WeakMap();export function lengan(r){if(r.lengan)return r.lengan;r.lengan=[];for(const[,m]of r.baduk){const g=m.geometry;let h=LG.get(g);if(h===undefined){const J=m.skeleton.bones,k=g.attributes.skinIndex,w=g.attributes.skinWeight,n=g.attributes.position.count,L=new Uint8Array(n);let ada=0;for(let i=0;i<n;i++){let a=0;for(let q=0;q<4;q++)if(/Arm|Hand|Wrist|Index|Middle|Ring|Pinky|Thumb/.test(J[k.getComponent(i,q)]?.name||''))a+=w.getComponent(i,q);if(a>.62){L[i]=1;ada++}}h=null;if(ada>20&&g.index){const x=g.index.array,y=[];for(let i=0;i<x.length;i+=3)if(L[x[i]]&&L[x[i+1]]&&L[x[i+2]])y.push(x[i],x[i+1],x[i+2]);h=new THREE.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);h.setIndex(y)}LG.set(g,h)}if(!h)continue;const n=new THREE.SkinnedMesh(h,m.material);n.bind(m.skeleton,m.bindMatrix);n.frustumCulled=false;n.receiveShadow=true;n.visible=false;r.o.add(n);r.lengan.push([m,n])}return r.lengan}
export async function makePerson(id,{topi,tinggi,baju,celana}={}){
  const P=ORANG[id]||ORANG.dito,ba=BAJU[P.g][baju]?baju:P.a,ce=CELANA[P.g][celana]?celana:P.b;tinggi??=P.g=='p'?1.62:1.72;
  const [src,...pt]=await Promise.all(['k_'+P.k,'a_'+ba,ce&&P.b?'b_'+ce:''].filter(Boolean).map(n=>glb('o/'+n))),o=SK.clone(src),root=new THREE.Group();root.add(o);const B={},mats=[];
  const kepala=[],baduk=[];o.traverse(x=>{if(x.isBone)B[x.name]=x;if(x.isMesh)kepala.push(x)});const bag=[];for(const s of pt)s.traverse(m=>{if(!m.isSkinnedMesh)return;bag.push(m);const n=new THREE.SkinnedMesh(m.geometry,m.material);n.name=m.name;n.bind(new THREE.Skeleton(m.skeleton.bones.map(b=>B[b.name]),m.skeleton.boneInverses),new THREE.Matrix4());o.add(n);baduk.push([bag.length,n])});
  o.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;x.frustumCulled=false;x.material.metalness=0;x.material.roughness=.82;x.material.envMapIntensity=.7;mats.push(x.material)}});
  o.updateMatrixWorld(true);
  const bb=new THREE.Vector3(),hd=B.Head_end||B.Head;let top=0,low=9;for(const n in B){B[n].getWorldPosition(bb);top=Math.max(top,bb.y);low=Math.min(low,bb.y)}
  const box=new THREE.Box3().setFromObject(o);const s=tinggi/(box.max.y-box.min.y);o.scale.multiplyScalar(s);root.updateMatrixWorld(true);
  const r={id,P,root,o,B,kepala,baduk,bind:{},mats,baju:ba,celana:ce,B};
  {let kp=null;src.traverse(x=>{if(x.isSkinnedMesh&&!x.material.transparent&&!(x.material.alphaTest>0)&&(!kp||x.geometry.attributes.position.count>kp.geometry.attributes.position.count))kp=x});tambal(r,s,kp,bag[0],bag[1])}
  // data pose awal
  for(const n in B)r.bind[n]={q:B[n].quaternion.clone(),p:B[n].position.clone()};
  const wp=n=>B[n].getWorldPosition(new THREE.Vector3()),wq=n=>B[n].getWorldQuaternion(new THREE.Quaternion());
  r.hip0=wp('Hips');r.hipq=wq('Hips');
  r.len={};for(const S of['L','R']){r.len['a'+S]=[wp('UpperArm'+S).distanceTo(wp('LowerArm'+S)),wp('LowerArm'+S).distanceTo(wp('Hand'+S))];r.len['l'+S]=[wp('UpperLeg'+S).distanceTo(wp('LowerLeg'+S)),wp('LowerLeg'+S).distanceTo(wp('Foot'+S))]}
  r.ankle=wp('FootL').y;r.shoulderUp=wp('UpperArmL').y-r.hip0.y;r.headY=wp('Head').y;
  // basis tangan & kaki
  r.handQ={};for(const S of['L','R']){const f=dirs(B['Hand'+S],B['Middle2'+S]),t=dirs(B['Hand'+S],B['Thumb2'+S]);const n=f.clone().cross(t).normalize();if(S=='R')n.negate();
    const m=new THREE.Matrix4().makeBasis(n.clone().cross(f).normalize(),n,f);r.handQ[S]=new THREE.Quaternion().setFromRotationMatrix(m).invert().multiply(wq('Hand'+S));
    // jari ngegenggam
    const axis=f.clone().cross(n).normalize();r['curl'+S]=[];for(const fn of['Index','Middle','Ring','Pinky'])for(const j of[2,3,4]){const b=B[fn+j+S];if(!b)continue;const pq=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();r['curl'+S].push([b,axis.clone().applyQuaternion(pq),b.quaternion.clone()])}}
  r.footQ={};for(const S of['L','R'])r.footQ[S]=wq('Foot'+S);r.headQ=wq('Head');r.neckQ=wq('Neck');r.chestQ=wq('Chest');
  const head=B.Head,hs=1/(head.getWorldScale(new THREE.Vector3()).x);r.hat=new THREE.Group();r.hat.scale.setScalar(hs);head.add(r.hat);r.hat.quaternion.copy(r.headQ).invert();
  {const inv=new THREE.Matrix4().copy(head.matrixWorld).invert();r.hat.position.set(0,box.max.y*s-.03,wp('Head').z+.022).applyMatrix4(inv)}
  setHat(r,topi||P.topi);
  curl(r,'L',.95);curl(r,'R',.95);
  return r;
}
export function curl(r,S,a){for(const[b,ax,q]of r['curl'+S])b.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(ax,a)).multiply(q)}
export function setHat(r,t,hijab){
  r.hat.clear();const k=new Kit(),St=THREE.MeshStandardMaterial;const M={a:new St({color:'#c2a05a',roughness:.85,side:2}),b:new St({color:'#101014',roughness:.95}),c:new St({color:'#d6202a',roughness:.18,metalness:.1}),d:new St({color:'#0b0b0d',roughness:.1,metalness:.4}),h:new St({color:hijab||'#fff',roughness:.92,side:2}),w:new St({color:'#fff',roughness:.4}),e:new St({color:'#ffc64a',metalness:1,roughness:.2}),g:new St({color:'#2f8f4e',roughness:.5,side:2}),h2:new St({color:'#15502a',roughness:.6,side:2}),p:new St({color:'#ff9cc4',roughness:.7})};
  if(hijab){const f=(u,v)=>{const a=-Math.PI*.5+(v-.5)*Math.PI*1.62,th=u*1.95,open=1;const R=.152;let y=.012-R+Math.cos(Math.min(th,1.7))*R,rad=Math.sin(Math.min(th,1.62))*R;if(th>1.62){y-=(th-1.62)*.62;rad+=(th-1.62)*.16}return V(Math.cos(a)*rad*1.02,y,-Math.sin(a)*-rad*1.1-.012)};
    k.add('h',param(f,18,26));k.add('h',param((u,v)=>{const a=(v-.5)*2.6+Math.PI/2;return V(Math.cos(a)*(.115+.1*u),-.235-u*.14,Math.sin(a)*(.1+.07*u)-.01)},8,18))}
  if(t=='caping'){k.lathe('a',[[0,.13],[.1,.075],[.31,-.06],[.315,-.068],[.1,.06],[0,.115]],0,.0,.01);for(let i=1;i<7;i++)k.tor('a',.05*i,.003,0,.116-i*.0285,.01,Math.PI/2,0,0,5,30)}
  if(t=='peci')k.lathe('b',[[0,.045],[.1,.045],[.118,.035],[.134,-.075],[.128,-.075]],0,0,.005,0,0,0,30);
  if(t=='helm'){k.at('c',new THREE.SphereGeometry(.172,28,18,0,6.283,0,1.95),0,-.145,-.0,.0,0,0,[1,1.04,1.12]);k.at('d',new THREE.SphereGeometry(.176,24,10,Math.PI*.18,Math.PI*.64,1.2,.62),0,-.145,0,0,0,0,[1,1.02,1.13]);k.box('w',.035,.012,.3,0,.036,-.01,.02)}
  topiBaru(k,t);
  if(Object.keys(k.b).length)k.group(M,{parent:r.hat});
}
// ---- IK ----
const a1=new THREE.Vector3(),a2=new THREE.Vector3(),a3=new THREE.Vector3(),a4=new THREE.Vector3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion();
function aim(b,c,target){ // putar tulang b supaya anak c ngarah ke target (dunia)
  b.getWorldPosition(a3);c.getWorldPosition(a4).sub(a3).normalize();a3.subVectors(target,a3).normalize();q1.setFromUnitVectors(a4,a3);
  b.getWorldQuaternion(q2);q1.multiply(q2);b.parent.getWorldQuaternion(q3).invert();b.quaternion.copy(q3.multiply(q1));b.updateMatrixWorld(true);
}
const t1=new THREE.Vector3(),kn=new THREE.Vector3(),pl=new THREE.Vector3(),dr=new THREE.Vector3();
export function limb(r,U,L,E,target,pole,len){
  const u=r.B[U],l=r.B[L],e=r.B[E];u.quaternion.copy(r.bind[U].q);l.quaternion.copy(r.bind[L].q);u.updateMatrixWorld(true);
  u.getWorldPosition(a1);dr.subVectors(target,a1);let d=dr.length();const[x,y]=len;d=Math.min(d,(x+y)*.998);dr.normalize();
  const c=(x*x+d*d-y*y)/(2*x*d),h=x*Math.sqrt(Math.max(0,1-c*c));pl.copy(pole).addScaledVector(dr,-pole.dot(dr)).normalize();
  kn.copy(a1).addScaledVector(dr,x*c).addScaledVector(pl,h);t1.copy(a1).addScaledVector(dr,d);aim(u,l,kn);aim(l,e,t1);
}
function setWQ(b,q){b.parent.getWorldQuaternion(q3).invert();b.quaternion.copy(q3.multiply(q));b.updateMatrixWorld(true)}
const X=V(1,0,0),tq=new THREE.Quaternion(),rq=new THREE.Quaternion(),hp=new THREE.Vector3(),w1=new THREE.Vector3(),mat=new THREE.Matrix4(),e1=new THREE.Euler();
// p: {hip:Vector3 lokal, lean, yaw, twist, hands:[L,R] lokal, handDir, feet:[L,R] lokal, footPitch, headPitch, headYaw, kneeOut, elbow}
export function pose(r,p){
  const B=r.B,R=r.root;R.updateWorldMatrix(true,false);R.getWorldQuaternion(rq);
  const h=B.Hips;tq.setFromEuler(e1.set(p.lean*.55+(p.tilt||0),p.yaw||0,p.roll||0,'YXZ')).multiply(r.hipq);
  hp.copy(p.hip).applyMatrix4(R.matrixWorld);h.parent.updateWorldMatrix(true,false);h.position.copy(h.parent.worldToLocal(hp));setWQ(h,q2.copy(rq).multiply(tq));
  for(const n of['Abdomen','Torso','Chest','Neck'])if(B[n])B[n].quaternion.copy(r.bind[n].q);
  for(const n of['Abdomen','Torso']){const b=B[n];b.updateMatrixWorld(true);b.getWorldQuaternion(q1);w1.copy(X).applyQuaternion(rq);tq.setFromAxisAngle(w1,p.lean*.25);if(p.twist){w1.set(0,1,0).applyQuaternion(rq);tq.multiply(q2.setFromAxisAngle(w1,p.twist))}setWQ(b,tq.multiply(q1))}
  h.updateMatrixWorld(true);
  tq.setFromEuler(e1.set((p.headPitch||0)+Math.max(0,p.lean-.85)*.5,p.headYaw||0,p.headRoll||0,'YXZ'));if(B.Neck&&r.neckQ){B.Neck.getWorldQuaternion(q1);q2.copy(rq).multiply(tq).multiply(r.neckQ);setWQ(B.Neck,q1.slerp(q2,.5))}setWQ(B.Head,q1.copy(rq).multiply(tq).multiply(r.headQ));
  let i=0;for(const S of['L','R']){const s=S=='L'?1:-1;
    pl.set(0,0,0);w1.copy(p.feet[i]).applyMatrix4(R.matrixWorld);const pole=new THREE.Vector3(s*(p.kneeOut??.18),p.kneeUp??.35,p.kneeFwd??1).applyQuaternion(rq);
    limb(r,'UpperLeg'+S,'LowerLeg'+S,'Foot'+S,w1,pole,r.len['l'+S]);
    tq.setFromEuler(e1.set(Array.isArray(p.footPitch)?p.footPitch[i]:p.footPitch||0,p.footYaw||0,0,'YXZ'));setWQ(B['Foot'+S],q1.copy(rq).multiply(tq).multiply(r.footQ[S]));
    w1.copy(p.hands[i]).applyMatrix4(R.matrixWorld);const el=i&&p.el1&&p.ikut?.[1]>.3?p.el1:p.elbow||[.6,-.7,-.25];pole.set(s*el[0],el[1],el[2]).applyQuaternion(rq);
    limb(r,'UpperArm'+S,'LowerArm'+S,'Hand'+S,w1,pole,r.len['a'+S]);
    if(p.handDir){const hd=i&&p.handDir1||p.handDir,f=a1.set(s*hd[0],hd[1],hd[2]).normalize();if(p.ikut?.[i]>.05){B['LowerArm'+S].getWorldPosition(w1);B['Hand'+S].getWorldPosition(w2b);w2b.sub(w1).normalize().applyQuaternion(q2.copy(rq).invert());f.lerp(w2b,Math.min(1,p.ikut[i]*1.6)).normalize()}const n=a2.set(s*(p.palm?p.palm[0]:0),p.palm?p.palm[1]:-1,p.palm?p.palm[2]:0);n.addScaledVector(f,-n.dot(f)).normalize();a3.crossVectors(n,f);mat.makeBasis(a3,n,f);setWQ(B['Hand'+S],q1.copy(rq).multiply(tq.setFromRotationMatrix(mat)).multiply(r.handQ[S]))}
    i++}
}
const mix=(a,b,t)=>a+(b-a)*t;
// pose naik sepeda, dipakai pemain sendiri, bot, sama teman online
const camp=(a,b,w)=>{a.hip.lerp(b.hip,w);for(const i of[0,1]){a.hands[i].lerp(b.hands[i],w);a.feet[i].lerp(b.feet[i],w);a.fp[i]=mix(a.fp[i],b.fp[i],w);a.elbow[i]=mix(a.elbow[i],b.elbow[i],w)}a.elbow[2]=mix(a.elbow[2],b.elbow[2],w);for(const k of['lean','headPitch','headYaw','headRoll','twist','yaw','roll','kneeOut','free','fr0','fr1','fy'])a[k]=mix(a[k],b[k],w)};
const salin=o=>({...o,hip:o.hip.clone(),hands:o.hands.map(v=>v.clone()),feet:o.feet.map(v=>v.clone()),fp:[...o.fp],elbow:[...o.elbow]});
export class BikeRider{
  constructor(r,bk){this.r=r;this.k={sup:0,whl:0,lep:0,diri:0,sprint:0,air:0,cheer:0,land:0,diam:0,menang:0,tuck:0,miring:0,rem:0,siap:0,endo:0,mundur:0,hop:0,tolak:0};this.t=Math.random()*9;this.g=0;this.gw=0;this.gt=0;this.A=0;this.sy=this.sv=0;this.sx=this.sxv=0;this.set(bk)}
  set(bk){this.bk=bk;bk.frame.add(this.r.root);this.r.root.position.set(0,0,0);this.r.root.rotation.set(0,0,0);
    // cari condong badan biar tangan pas sampai setang
    bk.root.updateMatrixWorld(true);const g=this.grip(0,new THREE.Vector3()),r=this.r,L=(r.len.aL[0]+r.len.aL[1])*.9;let best=9;this.lean=.2;for(let a=-.2;a<1.15;a+=.02){const y=bk.hipSeat.y+.07+Math.cos(a)*r.shoulderUp,z=bk.hipSeat.z+Math.sin(a)*r.shoulderUp,d=Math.abs(Math.hypot(g.y+.04-y,g.z-z,.09)-L);if(d<best){best=d;this.lean=a}}}
  grip(i,out){const b=this.bk;out.copy(b.grips[i]);b.steer.updateWorldMatrix(true,true);out.applyMatrix4(b.fork.matrixWorld);return this.r.root.worldToLocal(out)}
  putar(dt,g){ // gaya yang muter: jalan terus selama ditahan, pas dilepas dituntasin satu putaran
    const T=Math.PI*2,q=GAYA[g]?.put;let sel=0;if(q&&this.want==g){const a=Math.floor(this.A/T);this.A+=q*dt;sel=Math.floor(this.A/T)-a}else if(this.A>.001){const n=Math.ceil(this.A/T-.02)*T,a=Math.floor(this.A/T+1e-6);this.A=Math.min(n,this.A+13*dt);if(this.A>=n-.001){sel=Math.floor(n/T+.01)-a;this.A=0}}this.selesai=(this.selesai||0)+Math.max(0,sel)}
  update(dt,s){ // s:{sup,whl,lep,diri,sprint,air,crank,steer,cheer,g}
    this.t+=dt;const k=this.k,e=1-Math.exp(-dt*9);for(const n in k)k[n]+=((s[n]||0)-k[n])*(n=='land'||n=='siap'||n=='tolak'?1-Math.exp(-dt*20):e);
    // gaya baru: pindah gaya lewat pose dasar biar gak kedip
    this.want=s.g||0;if(this.want!=this.g){if(this.gw<.12&&this.A<.01){this.g=this.want;this.gt=0;this.gw=Math.min(this.gw,.12)}}this.putar(dt,this.g);const on=this.g&&(this.want==this.g||this.A>.01);this.gw+=((on?1:0)-this.gw)*(1-Math.exp(-dt*(on?11:14)));this.gt+=dt;
    // badan ikut mantul: pegas dari guncangan jalan sama belokan
    const ay=clamp(s.guncang||0,-1,1);this.sv+=(-this.sy*170-this.sv*13-ay*26)*dt;this.sy=clamp(this.sy+this.sv*dt,-.09,.07);this.sxv+=((k.miring*.5-this.sx)*60-this.sxv*9)*dt;this.sx+=this.sxv*dt;
    const b=this.bk,t=this.t,c=s.crank,cs=[Math.cos(c),Math.cos(c+Math.PI)],sn=[Math.sin(c),Math.sin(c+Math.PI)];
    const sp=k.sprint*(1-k.sup)*(1-k.diri)*(1-this.gw),sup=k.sup,di=k.diri,L=this.r.len,kaki=L.lL[0]+L.lL[1],nap=Math.sin(t*1.9);
    const hip=hp.copy(b.hipSeat).add(w1.set(0,.075,0)).clone();
    hip.y+=sp*.1+k.air*.07+this.sy;hip.z+=sp*.14-k.air*.04-k.rem*.05;hip.x+=Math.sin(c)*(.012+sp*.055);
    hip.z-=k.whl*.04;hip.y+=-k.land*.13-k.siap*.08-k.tuck*.05+k.whl*.03;hip.z-=k.land*.07+k.siap*.05;if(k.mundur>.01){const ph=(s.jarak||0)*4.2;hip.y-=k.mundur*(.05-.02*Math.abs(Math.cos(ph)));hip.x+=k.mundur*Math.cos(ph)*.03;hip.z+=k.mundur*.05}hip.z+=k.tolak*.07;hip.y-=k.tolak*.035;hip.x+=this.sx*.18*(1-di)+k.whl*Math.sin(t*2.3)*.025;hip.y+=k.air*Math.sin(t*5)*.012+k.endo*.13+k.hop*.06;hip.z-=k.endo*.1;
    hip.y=mix(hip.y,b.hipSeat.y+.34,sup);hip.z=mix(hip.z,b.hipSeat.z-.24,sup);
    hip.y=mix(hip.y,b.hipSeat.y+kaki*(.88-.08*Math.min(1,Math.abs(this.sx)*3)-k.land*.2)+.05,di);hip.x+=di*Math.sin(t*2.2)*.012;hip.z+=di*.02;
    let lean=this.lean+k.land*.3+k.siap*.22+k.tuck*.35+Math.abs(k.miring)*.1+sp*(.28+.04*Math.sin(c*2))+k.air*.16+k.whl*.2-k.rem*.12+nap*.012;lean=mix(lean,1.42,sup);lean=mix(lean,.16+Math.sin(t*2.2)*.03+k.land*.3,di);lean+=k.endo*.18;lean=mix(lean,Math.max(0,this.lean-.25),k.lep*(1-sup));
    const G=[0,1].map(i=>{const g=this.grip(i,new THREE.Vector3());g.y+=.028;g.z-=.05;return g}),ay2=Math.sin(t*4);
    const hands=[0,1].map(i=>{const g=G[i].clone(),x=i?-1:1;
      const f=Math.max(k.lep,di);if(f>.01)g.lerp(new THREE.Vector3(x*.78,hip.y+.52+Math.sin(t*4+i*2)*.07-x*this.sx*.6,hip.z+.12),f);
      if(k.cheer>.01&&i==0)g.lerp(new THREE.Vector3(.34,hip.y+.98+Math.sin(t*11)*.05,hip.z+.1),k.cheer);if(k.menang>.01)g.lerp(new THREE.Vector3(x*(.34+.05*Math.sin(t*6)),hip.y+.98+Math.sin(t*9+i*1.6)*.09,hip.z+.12),k.menang);return g});
    const feet=[0,1].map(i=>{const p=b.pedals[i].position,x=i?-1:1,v=new THREE.Vector3(x*(b.pedals[i].userData?.x||Math.abs(p.x)+.055),b.BB.y-cs[i]*b.cl+this.r.ankle+.012,b.BB.z+(-sn[i])*b.cl-.075);
      if(sup>.01)v.lerp(new THREE.Vector3(x*(.1+.03*Math.sin(t*3+i)),hip.y+.03+Math.sin(t*7+i*3)*.05,hip.z-.84),sup);
      if(k.mundur>.01){const ph=(s.jarak||0)*4.2+(i?Math.PI:0),up=Math.max(0,Math.sin(ph));v.lerp(new THREE.Vector3(x*.25,this.r.ankle+.012+up*.12,b.BB.z+.12-Math.cos(ph)*.24),k.mundur)}if(k.tolak>.01&&i==1){const q=1-(s.tolak||0);v.lerp(new THREE.Vector3(-.25,this.r.ankle+.012+Math.max(0,q-.75)*.5,b.BB.z+.3-Math.min(1,q*1.25)*.72),Math.min(1,k.tolak*2.2))}if(k.diam>.01&&i==1)v.lerp(new THREE.Vector3(-.27,this.r.ankle+.012,b.BB.z+.06),k.diam*(1-sup)*(1-di));if(k.tuck>.01){v.y+=k.tuck*.03}if(di>.01)v.lerp(new THREE.Vector3(x*.11,b.hipSeat.y+this.r.ankle+.0,b.hipSeat.z+(i?-.02:.03)),di);return v});
    const lihat=clamp((s.steer||0)*.5+k.miring*.55,-.7,.7),o={hip,lean,hands,feet,fp:[0,1].map(i=>mix(.12+sn[i]*.22,1.35,sup)),headPitch:mix(-.02,-.25,sup)+k.whl*.62-k.endo*.55+k.land*.12+k.rem*.06+this.sy*.8,headYaw:lihat+k.diam*.25*Math.sin(t*.7)-k.mundur*.95,headRoll:-this.sx*.55,twist:-k.mundur*.18+Math.sin(c)*.03*(1+sp*2.4)+k.miring*.16+k.lep*Math.sin(t*2)*.12,yaw:0,roll:-this.sx*.35-Math.sin(c)*sp*.05,kneeOut:.2+di*.18,elbow:[.75,-.55,-.2],free:Math.max(k.lep,di,k.menang),fr0:k.cheer,fr1:0,fy:0,by:0,br:0,wh:0};
    if(o.free>0){const w=Math.min(1,o.free*2);o.elbow=[mix(.75,.2,w),mix(-.55,-1,w),mix(-.2,-.3,w)]}
    if(this.gw>.01&&GAYA[this.g]){const T=salin(o);GAYA[this.g].f(T,{T:(x,y,z)=>{const v=new THREE.Vector3(x,y,z+(b.b?.ra?0:0));b.root.updateWorldMatrix(true,false);const w=b.root.parent?b.root.parent.localToWorld(v):v;return this.r.root.worldToLocal(w)},t:this.gt+3,sd:b.hipSeat,g:G,an:this.r.ankle,kaki,b,A:this.A,sr:s.sisi||1,air:s.air});camp(o,T,smooth(this.gw));const w=smooth(this.gw);o.by=GAYA[this.g].put?T.by:T.by*w;o.wh=T.wh;o.br=T.br*w}
    // sepeda ikut gaya: setang muter, badan sepeda muter, sepeda dimiringin
    this.by=o.by;this.br=o.br;const wh=o.wh,F=b.frame,P=b.steer.position,Q=this.r.root;if(wh||this.wh0){F.rotation.y=wh;const cw=Math.cos(wh),sw=Math.sin(wh);F.position.set(P.x-(P.x*cw+P.z*sw),0,P.z-(-P.x*sw+P.z*cw));Q.rotation.y=-wh;Q.position.set(P.x*cw-P.z*sw,0,P.x*sw+P.z*cw).multiplyScalar(-1).add(w2.set(P.x,0,P.z));this.wh0=wh}
    const hd=i=>{const f=Math.max(o.free,i?o.fr1:o.fr0);return f>.5?[1,.1,.2]:[.05,-.42,1]};
    // kamera mata: bahu ditaro persis di bawah mata, gaya apa pun badannya gak nongol di depan kamera
    if(this.r.fpP>0&&this.r.fpC){const[c,a]=this.r.fpC,L=a+.08,u=this.r.shoulderUp;o.lean=L;o.roll=o.yaw=o.twist=0;o.hip=new THREE.Vector3(c.x,c.y-Math.cos(L)*u,c.z-Math.sin(L)*u)}
    pose(this.r,{...o,ikut:[Math.max(o.free,o.fr0),Math.max(o.free,o.fr1)],footPitch:o.fp,footYaw:o.fy,handDir:hd(0),handDir1:hd(1)});
  }
}
const w2=new THREE.Vector3(),w2b=new THREE.Vector3(),smooth=x=>x*x*(3-2*x),clamp=THREE.MathUtils.clamp;
export function idle(r,t,o={}){ // berdiri: ngobrol, dadah, goyang
  const h=r.hip0,s=Math.sin(t*1.7),w=o.wave||0,tk=o.talk||0;
  pose(r,{hip:hp.set(s*.012,h.y-.012,h.z).clone(),lean:.02+.015*Math.sin(t*2),yaw:o.yaw||0,twist:s*.02,headYaw:(o.look||0)+.12*Math.sin(t*.7),headPitch:.04*Math.sin(t*2.3)*(1+tk),
    feet:[V(.1,r.ankle,h.z*0+.0),V(-.1,r.ankle,.02)],kneeOut:.1,
    hands:[V(.23+.02*s,mix(h.y-.04,h.y+.28+.09*Math.sin(t*6),tk),mix(.05,.32,tk)),V(-.23-.1*w,mix(mix(h.y-.04,h.y+.2+.07*Math.sin(t*5+1),tk*.8),h.y+.86,w),mix(mix(.05,.3,tk),.12,w)).add(V(w*.09*Math.sin(t*9),0,0))],elbow:[.5,-.6,-.5],handDir:[.05*(1-tk),-1+w*1.9+tk*.9,.25+tk*.8],palm:[-1,0,0]});
}
