// Alat bikin geometri: semua bentuk dikumpulkan per material lalu digabung biar ringan di tablet.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const Y=V(0,1,0),tmpQ=new THREE.Quaternion(),tmpM=new THREE.Matrix4();
export const TX={},opt={tx:0};
// tekstur dikecilin buat HP: bitmap aslinya langsung dibuang biar memorinya gak penuh
export function kecilin(t,m=opt.tx){const i=t?.image;if(!m||!i||t.userData.kc||!(i.width>m||i.height>m))return t;t.userData.kc=1;const s=m/Math.max(i.width,i.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*s));c.height=Math.max(1,Math.round(i.height*s));c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c;i.close?.();t.needsUpdate=true;return t}
const loader=new THREE.TextureLoader();
export function tex(name,rep=1,srgb=true){
  const k=name+rep;if(TX[k])return TX[k];
  const t=loader.load('tx/'+name+'.jpg',t=>kecilin(t));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=4;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;return TX[k]=t;
}
export function param(fn,nu,nv){ // permukaan bebas: fn(u,v)->Vector3
  const p=[],uv=[],ix=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const q=fn(i/nu,j/nv);p.push(q.x,q.y,q.z);uv.push(i/nu,j/nv)}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
export class Kit{
  constructor(){this.b={}}
  add(m,g,mat){
    if(mat)g.applyMatrix4(mat);
    if(!g.index){const n=g.attributes.position.count;g.setIndex([...Array(n).keys()])}
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k);
    (this.b[m]??=[]).push(g);return g;
  }
  at(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){
    tmpQ.setFromEuler(new THREE.Euler(rx,ry,rz));
    return this.add(m,g,tmpM.compose(V(x,y,z),tmpQ,Array.isArray(s)?V(...s):V(s,s,s)));
  }
  tube(m,a,b,r,r2=r,seg=12){
    const d=b.clone().sub(a),l=d.length(),g=new THREE.CylinderGeometry(r2,r,l,seg,1);
    tmpQ.setFromUnitVectors(Y,d.normalize());
    return this.add(m,g,tmpM.compose(a.clone().add(b).multiplyScalar(.5),tmpQ,V(1,1,1)));
  }
  curve(m,pts,r,n=24,seg=10,closed=false){
    const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,closed),n,r,seg,closed);this.add(m,g);
    if(!closed)for(const p of[pts[0],pts[pts.length-1]])this.at(m,new THREE.SphereGeometry(r,seg,6),p.x,p.y,p.z);
    return g;
  }
  box(m,w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0){return this.at(m,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)}
  rbox(m,w,h,d,r,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const s=new THREE.Shape(),a=w/2-r,b=h/2-r;
    s.absarc(a,b,r*.5,0,Math.PI/2);s.absarc(-a,b,r*.5,Math.PI/2,Math.PI);s.absarc(-a,-b,r*.5,Math.PI,1.5*Math.PI);s.absarc(a,-b,r*.5,1.5*Math.PI,2*Math.PI);
    const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-r),bevelEnabled:true,bevelSize:r*.5,bevelThickness:r*.5,bevelSegments:2,curveSegments:4});
    g.translate(0,0,-(d-r)/2);return this.at(m,g,x,y,z,rx,ry,rz);
  }
  cyl(m,r,h,x=0,y=0,z=0,rx=0,ry=0,rz=0,seg=20,r2=r){return this.at(m,new THREE.CylinderGeometry(r2,r,h,seg),x,y,z,rx,ry,rz)}
  sph(m,r,x=0,y=0,z=0,s=1,seg=16){return this.at(m,new THREE.SphereGeometry(r,seg,Math.ceil(seg*.65)),x,y,z,0,0,0,s)}
  tor(m,R,r,x=0,y=0,z=0,rx=0,ry=0,rz=0,a=10,b=40,arc=Math.PI*2){return this.at(m,new THREE.TorusGeometry(R,r,a,b,arc),x,y,z,rx,ry,rz)}
  lathe(m,pts,x=0,y=0,z=0,rx=0,ry=0,rz=0,seg=28){return this.at(m,new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),seg),x,y,z,rx,ry,rz)}
  ext(m,pts,depth,bevel=0,x=0,y=0,z=0,rx=0,ry=0,rz=0,curve=8){ // pts: array [x,y] atau Shape
    const s=pts instanceof THREE.Shape?pts:new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));
    const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:curve});
    g.translate(0,0,-depth/2);return this.at(m,g,x,y,z,rx,ry,rz);
  }
  group(mats,{shadow=true,parent=new THREE.Group()}={}){
    for(const k in this.b){const g=mergeGeometries(this.b[k],false);if(!g){console.warn('gagal gabung',k);continue}
      const mt=mats[k.split('@')[0]];if(!mt)console.warn('material?',k);
      const me=new THREE.Mesh(g,mt);me.name=k;me.castShadow=shadow;me.receiveShadow=shadow;parent.add(me)}
    return parent;
  }
  geom(k){return mergeGeometries(this.b[k],false)}
}
// UV dunia (triplanar kasar) biar tekstur gak melar
export function worldUV(g,s=1){
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
    if(ay>ax&&ay>az&&ay>.9)u.setXY(i,p.getX(i)*s,p.getZ(i)*s);else if(ax>az)u.setXY(i,p.getZ(i)*s,p.getY(i)*s);else u.setXY(i,p.getX(i)*s,p.getY(i)*s)}
  return g;
}
