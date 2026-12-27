// Orang: model rig gratis (CC0 Quaternius), kulit rambut baju diganti, posenya dihitung IK tiap frame.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SK from 'three/addons/utils/SkeletonUtils.js';
import {V,Kit,param,kecilin} from './geo.js';
export const gl=new GLTFLoader();gl.register(p=>{p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'gambar'}});const cache={};
export const glb=n=>cache[n]??=gl.loadAsync('m/'+n+'.glb').then(g=>{const S=new Set();g.scene.traverse(o=>{for(const m of[].concat(o.material||[]))for(const k in m)if(m[k]?.isTexture&&!S.has(m[k])){S.add(m[k]);kecilin(m[k])}});return g.scene});
// Orang asli hasil scan (Microsoft Rocketbox, lisensi MIT), dipotong jadi kepala, atasan, bawahan biar bisa tuker baju
export const ORANG={
  dito:{nama:'Rian',g:'l',k:'l10',a:'j1',b:'j1'},bagas:{nama:'Bagas',g:'l',k:'l17',a:'l17',b:'l09'},rafi:{nama:'Rafi',g:'l',k:'l01',a:'l01',b:'l01'},
  pantai:{nama:'Mas Yono',g:'l',k:'l09',a:'l09',b:'l01'},montir:{nama:'Bang Udin',g:'l',k:'l20',a:'l20',b:'l09'},joko:{nama:'Pak Joko',g:'l',k:'l05',a:'l05',b:'l05',topi:'caping'},rt:{nama:'Pak RT',g:'l',k:'l14',a:'l14',b:'l14',topi:'peci'},
  sari:{nama:'Sari',g:'p',k:'p12',a:'p12',b:'p12'},ayu:{nama:'Ayu',g:'p',k:'p05',a:'p05',b:'p05'},ibu:{nama:'Bu Tini',g:'p',k:'p06',a:'p06',b:''}};
export const BAJU={l:{j1:['Jersey merah',0],l10:['Jaket olahraga',0],l09:['Kaos hitam',400],l01:['Kaos garis',400],l06:['Kaos panjang merah',500],l08:['Kemeja biru',600],l17:['Hoodie biru',900],l20:['Hoodie cokelat',900],l05:['Rompi',1000],j2:['Jersey biru',1500]},p:{p12:['Hoodie hitam',0],p08:['Kaos abu',400],p05:['Blazer pink',900]}};
export const CELANA={l:{j1:['Celana jersey',0],l10:['Training',0],l01:['Pendek krem',300],l09:['Jeans terang',500],l06:['Jeans gelap',500],l14:['Celana krem',600]},p:{p12:['Pendek denim',0],p05:['Jeans',400],p09:['Panjang hitam',500]}};
const dirs=(o,c)=>c.getWorldPosition(new THREE.Vector3()).sub(o.getWorldPosition(new THREE.Vector3())).normalize();
export async function makePerson(id,{topi,tinggi,baju,celana}={}){
  const P=ORANG[id]||ORANG.dito,ba=BAJU[P.g][baju]?baju:P.a,ce=CELANA[P.g][celana]?celana:P.b;tinggi??=P.g=='p'?1.62:1.72;
  const [src,...pt]=await Promise.all(['k_'+P.k,'a_'+ba,ce&&P.b?'b_'+ce:''].filter(Boolean).map(n=>glb('o/'+n))),o=SK.clone(src),root=new THREE.Group();root.add(o);const B={},mats=[];
  o.traverse(x=>{if(x.isBone)B[x.name]=x});for(const s of pt)s.traverse(m=>{if(!m.isSkinnedMesh)return;const n=new THREE.SkinnedMesh(m.geometry,m.material);n.name=m.name;n.bind(new THREE.Skeleton(m.skeleton.bones.map(b=>B[b.name]),m.skeleton.boneInverses),new THREE.Matrix4());o.add(n)});
  o.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;x.frustumCulled=false;x.material.metalness=0;x.material.roughness=.82;x.material.envMapIntensity=.7;mats.push(x.material)}});
  o.updateMatrixWorld(true);
  const bb=new THREE.Vector3(),hd=B.Head_end||B.Head;let top=0,low=9;for(const n in B){B[n].getWorldPosition(bb);top=Math.max(top,bb.y);low=Math.min(low,bb.y)}
  const box=new THREE.Box3().setFromObject(o);const s=tinggi/(box.max.y-box.min.y);o.scale.multiplyScalar(s);root.updateMatrixWorld(true);
  const r={id,P,root,o,B,bind:{},mats,baju:ba,celana:ce,B};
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
  r.footQ={};for(const S of['L','R'])r.footQ[S]=wq('Foot'+S);r.headQ=wq('Head');r.chestQ=wq('Chest');
  const head=B.Head,hs=1/(head.getWorldScale(new THREE.Vector3()).x);r.hat=new THREE.Group();r.hat.scale.setScalar(hs);head.add(r.hat);r.hat.quaternion.copy(r.headQ).invert();
  {const inv=new THREE.Matrix4().copy(head.matrixWorld).invert();r.hat.position.set(0,box.max.y*s-.03,wp('Head').z+.022).applyMatrix4(inv)}
  setHat(r,topi||P.topi);
  curl(r,'L',.95);curl(r,'R',.95);
  return r;
}
export function curl(r,S,a){for(const[b,ax,q]of r['curl'+S])b.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(ax,a)).multiply(q)}
export function setHat(r,t,hijab){
  r.hat.clear();const k=new Kit(),St=THREE.MeshStandardMaterial;const M={a:new St({color:'#c2a05a',roughness:.85,side:2}),b:new St({color:'#101014',roughness:.95}),c:new St({color:'#d6202a',roughness:.18,metalness:.1}),d:new St({color:'#0b0b0d',roughness:.1,metalness:.4}),h:new St({color:hijab||'#fff',roughness:.92,side:2}),w:new St({color:'#fff',roughness:.4})};
  if(hijab){const f=(u,v)=>{const a=-Math.PI*.5+(v-.5)*Math.PI*1.62,th=u*1.95,open=1;const R=.152;let y=.012-R+Math.cos(Math.min(th,1.7))*R,rad=Math.sin(Math.min(th,1.62))*R;if(th>1.62){y-=(th-1.62)*.62;rad+=(th-1.62)*.16}return V(Math.cos(a)*rad*1.02,y,-Math.sin(a)*-rad*1.1-.012)};
    k.add('h',param(f,18,26));k.add('h',param((u,v)=>{const a=(v-.5)*2.6+Math.PI/2;return V(Math.cos(a)*(.115+.1*u),-.235-u*.14,Math.sin(a)*(.1+.07*u)-.01)},8,18))}
  if(t=='caping'){k.lathe('a',[[0,.13],[.1,.075],[.31,-.06],[.315,-.068],[.1,.06],[0,.115]],0,.0,.01);for(let i=1;i<7;i++)k.tor('a',.05*i,.003,0,.116-i*.0285,.01,Math.PI/2,0,0,5,30)}
  if(t=='peci')k.lathe('b',[[0,.045],[.1,.045],[.118,.035],[.134,-.075],[.128,-.075]],0,0,.005,0,0,0,30);
  if(t=='helm'){k.at('c',new THREE.SphereGeometry(.172,28,18,0,6.283,0,1.95),0,-.145,-.0,.0,0,0,[1,1.04,1.12]);k.at('d',new THREE.SphereGeometry(.176,24,10,Math.PI*.18,Math.PI*.64,1.2,.62),0,-.145,0,0,0,0,[1,1.02,1.13]);k.box('w',.035,.012,.3,0,.036,-.01,.02)}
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
  tq.setFromEuler(e1.set(p.headPitch||0,p.headYaw||0,0,'YXZ'));setWQ(B.Head,q1.copy(rq).multiply(tq).multiply(r.headQ));
  let i=0;for(const S of['L','R']){const s=S=='L'?1:-1;
    pl.set(0,0,0);w1.copy(p.feet[i]).applyMatrix4(R.matrixWorld);const pole=new THREE.Vector3(s*(p.kneeOut??.18),p.kneeUp??.35,p.kneeFwd??1).applyQuaternion(rq);
    limb(r,'UpperLeg'+S,'LowerLeg'+S,'Foot'+S,w1,pole,r.len['l'+S]);
    tq.setFromAxisAngle(X,Array.isArray(p.footPitch)?p.footPitch[i]:p.footPitch||0);setWQ(B['Foot'+S],q1.copy(rq).multiply(tq).multiply(r.footQ[S]));
    w1.copy(p.hands[i]).applyMatrix4(R.matrixWorld);const el=p.elbow||[.6,-.7,-.25];pole.set(s*el[0],el[1],el[2]).applyQuaternion(rq);
    limb(r,'UpperArm'+S,'LowerArm'+S,'Hand'+S,w1,pole,r.len['a'+S]);
    if(p.handDir){const f=a1.set(s*(p.handDir[0]),p.handDir[1],p.handDir[2]).normalize(),n=a2.set(s*(p.palm?p.palm[0]:0),p.palm?p.palm[1]:-1,p.palm?p.palm[2]:0);n.addScaledVector(f,-n.dot(f)).normalize();a3.crossVectors(n,f);mat.makeBasis(a3,n,f);setWQ(B['Hand'+S],q1.copy(rq).multiply(tq.setFromRotationMatrix(mat)).multiply(r.handQ[S]))}
    i++}
}
const mix=(a,b,t)=>a+(b-a)*t;
// pose naik sepeda, dipakai pemain sendiri, bot, sama teman online
export class BikeRider{
  constructor(r,bk){this.r=r;this.k={sup:0,whl:0,lep:0,diri:0,sprint:0,air:0,cheer:0,land:0,diam:0,menang:0,tuck:0,miring:0};this.t=Math.random()*9;this.set(bk)}
  set(bk){this.bk=bk;bk.frame.add(this.r.root);this.r.root.position.set(0,0,0);this.r.root.rotation.set(0,0,0);
    // cari condong badan biar tangan pas sampai setang
    bk.root.updateMatrixWorld(true);const g=this.grip(0,new THREE.Vector3()),r=this.r,L=(r.len.aL[0]+r.len.aL[1])*.9;let best=9;this.lean=.2;for(let a=-.2;a<1.15;a+=.02){const y=bk.hipSeat.y+.07+Math.cos(a)*r.shoulderUp,z=bk.hipSeat.z+Math.sin(a)*r.shoulderUp,d=Math.abs(Math.hypot(g.y+.04-y,g.z-z,.09)-L);if(d<best){best=d;this.lean=a}}}
  grip(i,out){const b=this.bk;out.copy(b.grips[i]);b.steer.updateMatrixWorld(true);out.applyMatrix4(b.fork.matrixWorld);return b.frame.worldToLocal(out)}
  update(dt,s){ // s:{sup,whl,lep,diri,sprint,air,crank,steer,cheer}
    this.t+=dt;const k=this.k,e=1-Math.exp(-dt*9);for(const n in k)k[n]+=((s[n]||0)-k[n])*(n=='land'?1-Math.exp(-dt*20):e);
    const b=this.bk,t=this.t,c=s.crank,cs=[Math.cos(c),Math.cos(c+Math.PI)],sn=[Math.sin(c),Math.sin(c+Math.PI)];
    const sp=k.sprint*(1-k.sup)*(1-k.diri),sup=k.sup,di=k.diri;
    const hip=hp.copy(b.hipSeat).add(w1.set(0,.075,0)).clone();
    hip.y+=sp*.1+k.air*.07;hip.z+=sp*.14-k.air*.04;hip.x+=Math.sin(c)*(.012+sp*.05);
    hip.z-=k.whl*.1;hip.y+=-k.land*.13-k.tuck*.05+k.whl*.03;hip.z-=k.land*.07;hip.x+=k.miring*.09*(1-di)+k.whl*Math.sin(t*2.3)*.025;hip.y+=k.air*Math.sin(t*5)*.012;
    hip.y=mix(hip.y,b.hipSeat.y+.34,sup);hip.z=mix(hip.z,b.hipSeat.z-.24,sup);
    hip.y=mix(hip.y,b.hipSeat.y+(this.r.len.lL[0]+this.r.len.lL[1])*.93+.05,di);hip.x+=di*Math.sin(t*3)*.03;
    let lean=this.lean+k.land*.3+k.tuck*.35+Math.abs(k.miring)*.1+sp*.28+k.air*.16-k.whl*.22;lean=mix(lean,1.42,sup);lean=mix(lean,.1+Math.sin(t*2.6)*.06,di);lean=mix(lean,Math.max(0,this.lean-.25),k.lep*(1-sup));
    const hands=[0,1].map(i=>{const g=this.grip(i,new THREE.Vector3());g.y+=.028;g.z-=.05;const x=i?-1:1;
      const f=Math.max(k.lep,di);if(f>.01)g.lerp(new THREE.Vector3(x*.78,hip.y+.52+Math.sin(t*4+i*2)*.07,hip.z+.12),f);
      if(k.cheer>.01&&i==0)g.lerp(new THREE.Vector3(.34,hip.y+.98+Math.sin(t*11)*.05,hip.z+.1),k.cheer);if(k.menang>.01)g.lerp(new THREE.Vector3(x*(.34+.05*Math.sin(t*6)),hip.y+.98+Math.sin(t*9+i*1.6)*.09,hip.z+.12),k.menang);return g});
    const feet=[0,1].map(i=>{const p=b.pedals[i].position,x=i?-1:1,v=new THREE.Vector3(x*(b.pedals[i].userData?.x||Math.abs(p.x)+.055),b.BB.y-cs[i]*b.cl+this.r.ankle+.012,b.BB.z-sn[i]*b.cl*-1*-1-.075);
      v.z=b.BB.z+(-sn[i])*b.cl-.075;
      if(sup>.01)v.lerp(new THREE.Vector3(x*(.1+.03*Math.sin(t*3+i)),hip.y+.03+Math.sin(t*7+i*3)*.035,hip.z-.84),sup);
      if(k.diam>.01&&i==1)v.lerp(new THREE.Vector3(.27,this.r.ankle+.012,b.BB.z+.03),k.diam*(1-sup)*(1-di));if(k.tuck>.01){v.y+=k.tuck*.03}if(di>.01)v.lerp(new THREE.Vector3(x*.075,b.hipSeat.y+this.r.ankle+.0,b.hipSeat.z+(i?-.05:.04)),di);return v});
    const free=Math.max(k.lep,di,k.menang);
    pose(this.r,{hip,lean,hands,feet,footPitch:[0,1].map(i=>mix(.12+sn[i]*.22,1.35,sup)),headPitch:mix(-.02,-.25,sup)-k.whl*.1,headYaw:(s.steer||0)*.5+k.miring*.45,twist:Math.sin(c)*.03*(1+sp*2)+k.miring*.16+k.lep*Math.sin(t*2)*.12,kneeOut:.2,elbow:free>.5?[.2,-1,-.3]:[.75,-.55,-.2],
      handDir:free>.5?[1,.1,.2]:[.05,-.42,1]});
  }
}
export function idle(r,t,o={}){ // berdiri: ngobrol, dadah, goyang
  const h=r.hip0,s=Math.sin(t*1.7),w=o.wave||0,tk=o.talk||0;
  pose(r,{hip:hp.set(s*.012,h.y-.012,h.z).clone(),lean:.02+.015*Math.sin(t*2),yaw:o.yaw||0,twist:s*.02,headYaw:(o.look||0)+.12*Math.sin(t*.7),headPitch:.04*Math.sin(t*2.3)*(1+tk),
    feet:[V(.1,r.ankle,h.z*0+.0),V(-.1,r.ankle,.02)],kneeOut:.1,
    hands:[V(.23+.02*s,mix(h.y-.04,h.y+.28+.09*Math.sin(t*6),tk),mix(.05,.32,tk)),V(-.23-.1*w,mix(mix(h.y-.04,h.y+.2+.07*Math.sin(t*5+1),tk*.8),h.y+.86,w),mix(mix(.05,.3,tk),.12,w)).add(V(w*.09*Math.sin(t*9),0,0))],elbow:[.5,-.6,-.5],handDir:[.05*(1-tk),-1+w*1.9+tk*.9,.25+tk*.8],palm:[-1,0,0]});
}
