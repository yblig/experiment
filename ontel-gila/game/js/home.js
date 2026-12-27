// Rumah pemain: garasi/bengkel, ruang tamu, kamar, dapur, kamar mandi. Dipakai buat menu, modif, sama room tour.
import * as THREE from 'three';
import {V,Kit,tex,worldUV,param} from './geo.js';
import {glb} from './rider.js';
const PI=Math.PI,St=THREE.MeshStandardMaterial;
export async function buildHome(scene,q){
  const H={walls:[],spots:[]};const g=new THREE.Group();scene.add(g);
  const tile=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#d8d2c4';x.fillRect(0,0,256,256);for(let i=0;i<4;i++){const X=i%2*128,Y=(i>>1)*128,r=x.createLinearGradient(X,Y,X+128,Y+128);r.addColorStop(0,'#f7f3ea');r.addColorStop(1,'#e9e2d2');x.fillStyle=r;x.fillRect(X+2,Y+2,124,124);x.fillStyle='rgba(180,140,90,.35)';x.save();x.translate(X+64,Y+64);x.rotate(PI/4);x.fillRect(-9,-9,18,18);x.restore()}const t=new THREE.CanvasTexture(c);t.colorSpace='srgb';t.wrapS=t.wrapT=1000;t.repeat.set(.9,.9);t.anisotropy=4;return t})();
  const M={lantai:new St({map:tile,roughness:.22,metalness:.05}),semen:new St({map:tex('concrete',.4),color:0xd2cdc4,roughness:.6}),t1:new St({map:tex('plaster',.4),color:0xf3dfae,roughness:.9}),t2:new St({map:tex('plaster',.4),color:0x9fd0c4,roughness:.9}),t3:new St({map:tex('plaster',.4),color:0xf4b99a,roughness:.9}),t4:new St({map:tex('plaster',.4),color:0xe8e3d6,roughness:.9}),bata:new St({map:tex('brick',.6),color:0xf2b7a0,roughness:.9}),plafon:new St({color:0xf6f3ea,roughness:.95}),kayu:new St({map:tex('planks',.6),color:0xc79a70,roughness:.6}),besi:new St({map:tex('iron',.7),color:0xc9d2d8,roughness:.45,metalness:.5}),biru:new St({color:0x4f9fb8,roughness:.25}),hitam:new St({color:0x1b1c1f,roughness:.5}),krom:new St({color:0xd9dde1,metalness:1,roughness:.18}),lampu:new St({color:0xffffff,emissive:0xfff2d8,emissiveIntensity:3}),merah:new St({color:0xd12c2c,roughness:.4}),kuning:new St({color:0xf0b429,roughness:.4}),langit:new THREE.MeshBasicMaterial({color:0xcfe9f7}),rug:new St({color:0x9c2f2a,roughness:1})};
  const k=new Kit(),add=k.add.bind(k);k.add=(m,ge,mt)=>{if(mt)ge.applyMatrix4(mt);worldUV(ge,1);return add(m,ge)};const h=3;
  const wall=(m,x0,z0,x1,z1,gap)=>{const ax=x0===x1,L=ax?z1-z0:x1-x0,seg=gap?[[0,gap[0]],[gap[1],L]]:[[0,L]];for(const[a,b]of seg){if(b-a<.02)continue;const c=(a+b)/2,l=b-a;k.box(m,ax?.14:l,h,ax?l:.14,ax?x0:x0+c,h/2,ax?z0+c:z0);k.box('kayu',ax?.18:l,.12,ax?l:.18,ax?x0:x0+c,.06,ax?z0+c:z0);H.walls.push(ax?[x0-.32,z0+a-.2,x0+.32,z0+b+.2]:[x0+a-.2,z0-.32,x0+b+.2,z0+.32])}
    if(gap){const c=(gap[0]+gap[1])/2,l=gap[1]-gap[0],t=gap[2]||2.2;k.box(m,ax?.14:l,h-t,ax?l:.14,ax?x0:x0+c,(h+t)/2,ax?z0+c:z0);for(const e of gap.slice(0,2))k.box('kayu',ax?.2:.09,t,ax?.09:.2,ax?x0:x0+e,t/2,ax?z0+e:z0);k.box('kayu',ax?.2:l+.09,.09,ax?l+.09:.2,ax?x0:x0+c,t,ax?z0+c:z0)}};
  k.box('semen',6,.1,5,-4,-.05,1.5);k.box('lantai',6.5,.1,5,2.25,-.05,1.5);k.box('lantai',12.5,.1,5,-.75,-.05,-3.5);k.box('plafon',12.6,.08,10.1,-.75,h+.04,-1);
  wall('bata',-7,-1,-7,4);wall('t4',-7,-6,-7,-1);wall('t4',-7,-6,-4,-6);wall('t3',-4,-6,.5,-6);wall('t2',.5,-6,5.5,-6);wall('t2',5.5,-6,5.5,-1);wall('t1',5.5,-1,5.5,4);
  wall('bata',-7,4,-1,4,[1.2,4.8,2.6]);wall('t1',-1,4,5.5,4,[1.5,2.6,2.2]);wall('t1',-1,-1,-1,4,[2.5,3.6]);wall('bata',-7,-1,-4,-1);wall('t3',-4,-1,.5,-1,[3.2,4.2]);wall('t1',.5,-1,5.5,-1,[1.8,2.8]);wall('t4',-4,-6,-4,-1,[2,2.9]);wall('t2',.5,-6,.5,-1);
  k.box('besi',3.6,2.6,.05,-4,1.3,4.08);H.walls.push([-6,3.6,-2,4.4]);k.box('kayu',1.05,2.15,.06,1.05,1.08,4.05);H.walls.push([0,3.6,2,4.4]);
  // garasi: papan alat, meja kerja, lampu TL
  k.box('kayu',2.6,1.2,.05,-5.2,1.75,-.9);k.box('kayu',2.6,.07,.65,-5.2,.9,-.62);for(const x of[-6.4,-4])k.box('kayu',.08,.9,.55,x,.45,-.62);
  for(let i=0;i<6;i++){const x=-6.2+i*.4;k.tube('krom',V(x,1.45,-.85),V(x,1.95-.04*(i%3),-.85),.014);k.tor('krom',.035,.012,x,2.0-.04*(i%3),-.85,0,0,.6,6,12,4.4);k.tor('krom',.022,.01,x,1.43,-.85,0,0,0,6,12)}k.tube('merah',V(-4.1,1.5,-.85),V(-4.1,1.72,-.85),.022);k.tube('krom',V(-4.1,1.72,-.85),V(-4.1,2.05,-.85),.01);
  for(const x of[-5.4,-2.7])for(const z of[1.4]){k.rbox('hitam',.14,.05,1.5,.02,x,h-.03,z);k.cyl('lampu',.025,1.35,x,h-.08,z,PI/2)}
  for(let i=0;i<3;i++)k.box('hitam',.05,.05,.5,-6.88,1.9,.8+i*1.1);
  // sepeda digantung: velg pajangan
  for(let i=0;i<3;i++){k.tor('hitam',.32,.02,-6.82,2.0,.8+i*1.1,0,PI/2,0,8,34);for(let j=0;j<12;j++){const a=j/12*2*PI;k.tube('krom',V(-6.82,2.0,.8+i*1.1),V(-6.82,2+Math.cos(a)*.31,.8+i*1.1+Math.sin(a)*.31),.002,.002,3)}}
  // panggung sepeda
  k.cyl('hitam',1.35,.06,-4,.03,1.7,0,0,0,48);k.tor('kuning',1.33,.018,-4,.062,1.7,PI/2,0,0,6,64);
  // tv + rak
  k.rbox('hitam',1.7,.95,.06,.02,5.35,1.35,1.4,0,-PI/2);k.box('kayu',.42,.5,2.1,5.2,.27,1.4);
  k.box('biru',2.9,1.1,.02,-5.5,1.6,-5.92);k.box('biru',.02,1.1,2.4,-6.92,1.6,-4.8);
  for(const[x,z]of[[2.2,1.5],[-1.7,-3.5],[3,-3.5],[-5.5,-3.5]]){k.cyl('hitam',.02,.22,x,h-.1,z);k.sph('lampu',.09,x,h-.25,z)}
  // jendela
  const win=(x,z,ry,w=1.5)=>{const c=Math.cos(ry),s=Math.sin(ry),b=(a,ww,hh,d,ox,y,oz)=>k.box(a,ww,hh,d,x+ox*c+oz*s,y,z-ox*s+oz*c,0,ry);b('langit',w,1.2,.02,0,1.7,.085);for(const e of[-1,0,1])b('kayu',.07,1.3,.06,e*w/2,1.7,.1);for(const e of[-1,1])b('kayu',w+.1,.07,.06,0,1.7+e*.62,.1)};win(4,3.9,PI);win(3,-5.92,0);win(5.42,-3.6,-PI/2);win(-1.9,-5.92,0);
  k.group(M,{parent:g});
  // karung isi rumah
  const src=await glb('interior'),put=(n,x,z,ry=0,s=.56,y=0,col)=>{const o=src.getObjectByName(n);if(!o){console.warn(n);return}const c=o.clone(true);c.position.set(x,y,z);c.rotation.set(0,ry,0);c.scale.setScalar(s);c.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.material.metalness=Math.min(m.material.metalness,.2);if(m.material.roughness<.4)m.material.roughness=.5}});g.add(c);if(y<.4){const b=new THREE.Box3().setFromObject(c);H.walls.push([b.min.x-.22,b.min.z-.22,b.max.x+.22,b.max.z+.22])}return c},rug=(n,x,z,s,ry=0)=>{const c=put(n,x,z,ry,s,.014);H.walls.pop()};
  put('Couch_Large2',2.3,3.05,PI,.5);put('Couch_Small1',.15,1.7,PI/2,.5);rug('Carpet_1',2.4,1.4,1);put('Table_RoundSmall',2.4,1.5,0,.45);put('Houseplant_7',4.9,3.4,0,1.1);put('Light_Floor1',4.95,-.4,0,1);put('Shelf_Large',4.55,-.75,0,.45);put('Houseplant_2',2.4,1.5,0,.5,.52);
  put('Bed_King',4.1,-4.8,0,.55);put('NightStand_2',2.75,-5.5,0,.55);put('Light_Desk',2.75,-5.5,0,.8,.53);put('Drawer_3',5.1,-2.1,-PI/2,.5);put('Bookshelf',.85,-3.2,PI/2,.5);rug('Carpet_Round',2.4,-2.6,.9);put('Curtains_Double',3,-5.8,0,.55);
  for(const[n,i]of[['Kitchen_Fridge',0],['Kitchen_2Drawers',1],['Kitchen_Sink',2],['Kitchen_Oven',3],['Kitchen_3Drawers',4]])put(n,-3.45+i*.6,-5.62,0,n=='Kitchen_Fridge'?.52:.57);for(let i=1;i<5;i++)if(i!=2&&i!=3)put('Kitchen_Cabinet1',-3.45+i*.6,-5.68,0,.5,1.75);put('Table_RoundLarge',-1.7,-2.9,0,.42);for(const[x,z,r]of[[-2.2,-2.25,PI],[-1.2,-2.25,PI],[-2.2,-3.55,0],[-1.2,-3.55,0]])put('Chair_1',x,z,r,.52);put('Trashcan_Small1',-.1,-5.6,0,.7);put('Houseplant_5',-1.7,-2.9,0,.7,.48);
  put('Bathroom_Toilet',-4.6,-5.45,0,.5);put('Bathroom_Sink',-5.6,-5.65,0,.55);put('Bathroom_Mirror1',-5.6,-5.88,0,.8,1.65);put('Bathroom_Shower1',-6.4,-5.4,0,.55);put('Bathroom_WashingMachine',-6.55,-1.6,PI/2,.6);
  const ph=async(n,x,z,ry,s=1,y=0)=>{const o=(await glb(n)).clone(true);o.position.set(x,y,z);o.rotation.y=ry;o.scale.multiplyScalar(s);o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});g.add(o)};
  Promise.all([ph('metal_tool_chest',-2.4,-.62,0,1),ph('spray_paint_bottles',-5.6,-.6,.3,1,.94),ph('boombox',-4.5,-.65,.2,1,.94),ph('tire_pump',-1.5,.2,.6,1),ph('old_tyre',-6.45,3.4,.4,1),ph('old_tyre',-6.42,3.35,1.2,1,.2),ph('plastic_monobloc_chair',-1.7,1.6,-1.9,1),ph('cardboard_box',-1.55,3.4,.3,1)]);
  // cahaya
  const amb=new THREE.HemisphereLight(0xfff4e2,0x8a7560,1.0);scene.add(amb);const sp=new THREE.SpotLight(0xfff1dc,42,9,.75,.6,1.6);sp.position.set(-3.1,2.92,3.3);sp.target.position.set(-4,.3,1.6);sp.castShadow=true;sp.shadow.mapSize.set(1024,1024);sp.shadow.bias=-.0006;sp.shadow.normalBias=.02;scene.add(sp,sp.target);
  const pl=(c,i,x,z)=>{const l=new THREE.PointLight(c,i,8,1.7);l.position.set(x,2.55,z);scene.add(l);return l};H.lights=q?[pl(0xffe3b8,9,2.2,1.5),pl(0xffe9c8,11,.4,-3.4),pl(0x9fd8ff,8,-6.2,2.8)]:[];if(!q){amb.intensity=1.7;sp.castShadow=false}
  H.bikeAt=V(-4,.06,1.7);
  H.tour=[{n:'Ruang tamu',p:[.0,1.55,.0],t:[3.4,.9,2.2],l:28,s:27},{n:'Kamar tidur',p:[1.3,1.6,-1.5],t:[4.2,.7,-4.7],l:29},{n:'Dapur',p:[.1,1.6,-1.5],t:[-2.4,.9,-5],l:30},{n:'Kamar mandi',p:[-3.7,1.6,-3.4],t:[-6,.9,-5],l:31},{n:'Bengkel',p:[-1.6,1.6,3.3],t:[-4.4,.7,1],l:32}];
  H.block=(x,z)=>{for(const w of H.walls)if(x>w[0]&&x<w[2]&&z>w[1]&&z<w[3])return true;return false};
  g.traverse(o=>{if(o.isMesh){o.updateMatrixWorld(true)}});return H}
