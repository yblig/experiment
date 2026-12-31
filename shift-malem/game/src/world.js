import * as T from 'three';import{mergeGeometries}from'three/examples/jsm/utils/BufferGeometryUtils.js';
import{tex,rnd,shade}from'./human.js';import{PR,KAT,byKat,DIM,geo,mat,RP}from'./products.js';import{A}from'./assets.js';import{TEMA}from'./skins.js';import{motor}from'./aktor.js';let TH=TEMA[0];
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export const COL=[];const col=(x0,x1,z0,z1,tag)=>{const c={x0,x1,z0,z1,tag,on:true};COL.push(c);return c};
export const SEC=[];
export const POS={kasir:[-3.4,1.7],pintu:[3,4.3],luar:[3.2,9]};
{let id=0;const gx=[-3.9,-1,1.9],faces=[['snack','biskuit'],['mie','dapur'],['mandi','snack']];gx.forEach((x,g)=>[-1,1].forEach((s,f)=>{for(let k=0;k<3;k++){const kat=faces[g][f],L=byKat(kat);SEC.push({id:id++,kat,type:'rak',x:x+s*.24,z:-2.17+k*1.07,ry:s*Math.PI/2,w:1.05,tiers:[0,1,2,3].map(t=>L[(k*4+t+(L.length%4?0:k)+(g==2&&f?2:0))%L.length].id)})}}));
 const M=byKat('minum');for(let k=0;k<6;k++)SEC.push({id:id++,kat:'minum',type:'kulkas',x:-4.95+k*1.3,z:-4.05,ry:0,w:1.2,tiers:[0,1,2,3,4].map(t=>M[(k*5+t+k)%M.length].id)});
 SEC.push({id:id++,kat:'es',type:'freezer',x:5.5,z:-.6,ry:-Math.PI/2,w:1.9,tiers:['cone','mochi','semangka','kacang','vanila']});SEC.push({id:id++,kat:'es',type:'freezer',x:5.5,z:1.55,ry:-Math.PI/2,w:1.2,tiers:['esbatu','esbatu']})}
export const secFor=p=>SEC.filter(s=>s.tiers.includes(p));
export const front=(s,d=.75)=>[s.x+Math.sin(s.ry)*(s.type=='freezer'?.95:d),s.z+Math.cos(s.ry)*(s.type=='freezer'?0:d)];
export const TIERY=[.16,.52,.88,1.22],KY=[.28,.62,.94,1.26,1.58];
export function buildWorld(scene){
 const W={},img=n=>{const t=new T.TextureLoader().load(A.tex[n]);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;return t},M={},lam=(k,o)=>M[k]=new T.MeshLambertMaterial(o);
 lam('lantai',{map:img('floor_tiles_06'),color:'#f4f2ea'});lam('tembok',{map:img('white_plaster_02'),color:'#ffffff'});lam('beton',{map:img('concrete_wall_008'),color:'#b0aca4'});lam('seng',{map:img('corrugated_iron_02'),color:'#b8bcc0',side:T.DoubleSide});lam('aspal',{map:img('asphalt_02'),color:'#8a8c94'});
 lam('putih',{color:'#dcdcd4'});lam('abu',{color:'#8e9296'});lam('gelap',{color:'#33363c'});lam('merah',{color:'#c01c24'});lam('kuning',{color:'#f0c020'});lam('kayu',{color:'#8a6440'});lam('hitam',{color:'#121316'});lam('hijau',{color:'#2f6a48'});M.lampu=new T.MeshBasicMaterial({color:'#f4fbff'});M.kaca=new T.MeshLambertMaterial({color:'#9fc0cc',transparent:true,opacity:.13,depthWrite:false});M.gedung=new T.MeshBasicMaterial({color:'#0b0f1c',fog:false});M.neon=new T.MeshBasicMaterial({color:'#dff2ff'});
 const G={},put=(k,g)=>(G[k]??=[]).push(g.index?g.toNonIndexed():g);
 const box=(k,x,y,z,w,h,d,uv=0,ry=0)=>{const g=new T.BoxGeometry(w,h,d);if(uv){const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));u.setXY(i,u.getX(i)*(nx>.5?d:w)/uv,u.getY(i)*(ny>.5?d:h)/uv)}}if(ry)g.rotateY(ry);g.translate(x,y,z);put(k,g)};
 // bangunan
 box('lantai',0,-.05,0,12,.1,9,1.6);box('beton',3,-.05,-6.8,6,.1,4.6,2);box('aspal',0,-.12,14,44,.1,19,3);box('beton',0,-.07,5.1,12.6,.12,1.2,1.5);
 box('tembok',0,2.95,0,12.2,.1,9.2,2);box('beton',3,2.95,-6.8,6.2,.1,4.7,2);
 box('tembok',-6.05,1.45,0,.1,2.9,9.1,2);box('tembok',6.05,1.45,0,.1,2.9,9.1,2);box('tembok',-1.2,1.45,-4.55,9.6,2.9,.1,2);box('tembok',5.3,1.45,-4.55,1.4,2.9,.1,2);box('tembok',4.1,2.5,-4.55,1.1,.8,.1,2);
 box('merah',-6.0,.75,0,.03,.14,9);box('merah',6.0,.75,0,.03,.14,9);box('kuning',-6.0,.62,0,.028,.06,9);box('kuning',6.0,.62,0,.028,.06,9);box('gelap',-6,.05,0,.04,.1,9);box('gelap',6,.05,0,.04,.1,9);
 box('beton',0,1.45,-6.8,.1,2.9,4.6,2);box('beton',6.05,1.45,-6.8,.1,2.9,4.6,2);box('beton',3,1.45,-9.1,6.1,2.9,.1,2);
 // depan kaca
 box('tembok',-2,.3,4.5,8,.6,.12,2);box('tembok',5,.3,4.5,2,.6,.12,2);box('merah',0,2.68,4.52,12.1,.46,.16);for(const x of[-6,-4,-2,0,2.05,3.95,6])box('gelap',x,1.45,4.5,.08,2.9,.1);box('kaca',-2,1.52,4.5,8,1.86,.02);box('kaca',5,1.52,4.5,2,1.86,.02);
 col(-6.2,-5.95,-9,5);col(5.95,6.2,-9,5);col(-6,3.55,-4.7,-4.4);col(4.65,6,-4.7,-4.4);col(-6,2.1,4.4,4.6);col(3.9,6,4.4,4.6);col(-.1,.1,-9.2,-4.5);col(0,6,-9.2,-9);W.cPintu=col(2,4,4.4,4.6,'pintu');W.cPintu.on=false;
 col(-9.3,-9,4,14);col(9,9.3,4,14);col(-9,9,12.2,12.6);col(6,9,4.1,4.5);col(-9,-6,4.1,4.5);col(6.55,8.25,7.25,8.35);col(-5.3,-4.7,6.3,8);
 box('tembok',7.5,1.2,4.4,3,2.6,.12,2);box('tembok',-7.5,1.2,4.4,3,2.6,.12,2);for(const x of[-9,9])box('beton',x,.6,8.5,.12,1.4,8.2,2);box('beton',0,-.02,12.4,18,.16,.4,2);
 box('hijau',7.4,.5,7.8,1.7,1,.9);box('gelap',7.4,.06,7.8,1.75,.12,.95);for(const a of[-.5,0,.5])box('gelap',7.4+a,.52,7.335,.05,.9,.03);box('kayu',8.4,.35,6.3,.7,.7,.7);box('kayu',8.35,.95,6.25,.5,.5,.5);
 box('gelap',5.9,1.75,-7,.12,.5,.36);
 // meja kasir
 box('putih',-3.45,.48,2.4,3.1,.96,.6);box('merah',-3.45,.7,2.095,3.12,.16,.02);box('kuning',-3.45,.58,2.095,3.12,.05,.02);box('gelap',-3.45,.98,2.4,3.2,.05,.68);col(-5.02,-1.88,2.06,2.74);
 box('hitam',-2.35,1.09,2.42,.34,.16,.3);box('gelap',-2.35,1.29,2.44,.3,.24,.05);box('hitam',-4.72,1.05,2.38,.2,.08,.16);box('gelap',-4.72,1.32,2.36,.52,.42,.07);box('abu',-3.05,1.01,2.62,.13,.03,.1);
 // rak belakang kasir + kursi
 box('kayu',-5.7,.9,3.6,.5,1.8,1.4);col(-6,-5.42,2.88,4.32);
 // gondola
 for(const x of[-3.9,-1,1.9]){box('putih',x,.76,-1.1,.05,1.5,3.24);box('gelap',x,.06,-1.1,.86,.12,3.24);for(const y of TIERY.slice(1))box('putih',x,y-.02,-1.1,.84,.022,3.24);box('putih',x,.135,-1.1,.86,.02,3.24);for(const z of[-2.73,.53]){box('merah',x,.76,z,.86,1.5,.03)}box('merah',x,1.54,-1.1,.1,.08,3.26);col(x-.45,x+.45,-2.76,.56)}
 // kulkas
 box('gelap',-1.7,1.03,-4.42,7.9,2.06,.1);box('gelap',-1.7,2.12,-4.08,7.9,.24,.72);box('gelap',-1.7,.12,-4.08,7.9,.24,.72);for(let k=0;k<=6;k++)box('gelap',-5.6+k*1.3,1.1,-3.96,.06,1.9,.56);for(const y of KY)box('abu',-1.7,y-.02,-4.1,7.8,.014,.5);for(let k=0;k<6;k++){box('neon',-4.95+k*1.3,1.98,-3.86,1.1,.03,.04);box('kaca',-4.95+k*1.3,1.12,-3.72,1.2,1.75,.015);box('abu',-4.42+k*1.3,1.12,-3.69,.025,.5,.03)}col(-5.7,2.3,-4.5,-3.7);
 // freezer es krim
 for(const[z,w]of[[-.6,1.9],[1.55,1.2]]){box('putih',5.5,.12,z,.85,.24,w);box('putih',5.08,.45,z,.05,.8,w);box('putih',5.92,.45,z,.05,.8,w);box('putih',5.5,.45,z-w/2,.88,.8,.05);box('putih',5.5,.45,z+w/2,.88,.8,.05);box('merah',5.05,.6,z,.02,.16,w);box('kaca',5.5,.86,z,.8,.012,w);box('abu',5.5,.87,z,.03,.03,w);col(5.02,6,z-w/2,z+w/2)}
 // gudang
 for(const z of[-8.55]){for(const y of[.1,.85,1.6])box('abu',3.2,y,z,5.2,.04,.75);for(const x of[.6,2.3,4,5.8])for(const q of[-.35,.35])box('abu',x,1.1,z+q,.05,2.2,.05);col(.5,5.9,-9,-8.12)}
 box('kayu',5.6,.05,-5.6,.7,.1,1);box('hitam',.09,1.05,-6.4,.06,2.1,1);box('merah',.13,2.3,-6.4,.03,.2,.5);
 // lampu
 W.lampM=M.lampu;for(const x of[-4,-1,2,4.7])for(const z of[-2.4,1.2]){box('gelap',x,2.88,z,.24,.04,1.5);box('lampu',x,2.85,z,.14,.03,1.4)}box('hitam',3,2.6,-6.8,.02,.6,.02);
 // luar
 for(let i=0;i<5;i++)box('putih',-5+i*2,-.065,8.4,.08,.01,3.4);box('gelap',-1.8,2.3,11.9,.12,4.8,.12);box('gelap',-1.5,4.7,11.2,.1,.08,1.5);box('neon',-1.5,4.64,10.6,.2,.05,.5);const R=rnd(77);for(let i=0;i<16;i++)box('gedung',-20+i*2.7,1.8+R()*1.5,21+R()*2,2.6,3.6+R()*3.5,2);
 for(let i=0;i<12;i++){const x=-18+i*3.4;box('gelap',x,1.5,18.6,.1,3.1,.1)}
 for(const k in G){const m=new T.Mesh(mergeGeometries(G[k]),M[k]);if(k=='kaca')m.renderOrder=5;scene.add(m)}
 // papan-papan gambar
 const SG=[];const sign=(w,h,pw,ph,fn,x,y,z,ry=0,basic,rx=0)=>{const c=cv(pw,ph);fn(c.getContext('2d'),pw,ph);const m=new T.Mesh(new T.PlaneGeometry(w,h),new(basic?T.MeshBasicMaterial:T.MeshLambertMaterial)({map:tex(c,0),side:basic==2?T.DoubleSide:T.FrontSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');scene.add(m);SG.push([c,fn,m.material.map]);return m};
 const tx=(x,t,cx,y,s,c,f='900')=>{x.font=`${f} ${s}px Arial`;x.textAlign='center';x.fillStyle=c;x.fillText(t,cx,y)};
 const papan=(x,w,h)=>{x.fillStyle=TH.c1;x.fillRect(0,0,w,h);x.fillStyle=TH.c2;x.fillRect(0,h-16,w,16);tx(x,TH.n,w*.42,h*.68,h*.55,'#fff');if(TH.onde){const r=rnd(8);x.fillStyle='#d08a38';x.beginPath();x.arc(w*.86,h*.45,h*.4,0,7);x.fill();x.fillStyle='#e8ac58';x.beginPath();x.arc(w*.85,h*.38,h*.27,0,7);x.fill();for(let i=0;i<46;i++){const a=r()*6.3,d=h*.38*Math.sqrt(r());x.fillStyle=i%3?'#fff3d0':'#5a3010';x.beginPath();x.ellipse(w*.86+Math.cos(a)*d,h*.45+Math.sin(a)*d,h*.035,h*.02,a*3,0,7);x.fill()}}x.fillStyle='#fff';x.beginPath();x.ellipse(w*.86,h*.44,h*(TH.onde?.26:.42),h*(TH.onde?.16:.26),0,0,7);x.fill();x.fillStyle='#1a1a1a';x.beginPath();x.arc(w*.86,h*.44,h*(TH.onde?.12:.2),0,7);x.fill();if(!TH.onde){x.fillStyle='#fff';x.fillRect(w*.875,h*.3,8,8)}};
 sign(6,.62,1024,106,papan,-1,3.35,4.75,0,1);box;sign(3.6,.4,768,86,papan,0,2.7,4.42,Math.PI,1);
 sign(2.6,.32,512,64,(x,w,h)=>{x.fillStyle='#0d4a8a';x.fillRect(0,0,w,h);tx(x,'MINUMAN DINGIN',w/2,46,40,'#fff')},-3.6,2.13,-3.71,0,1);sign(2.6,.32,512,64,(x,w,h)=>{x.fillStyle='#0d4a8a';x.fillRect(0,0,w,h);tx(x,'BRRR SEGER',w/2,46,40,'#9fe4ff')},.2,2.13,-3.71,0,1);
 [['SNACK','BISKUIT'],['MIE','DAPUR'],['MANDI','SNACK']].forEach((n,i)=>{const q=(x,w,h)=>{x.fillStyle=TH.c2;x.fillRect(0,0,w,h);x.fillStyle=TH.c1;x.fillRect(0,0,w,8);x.fillRect(0,h-8,w,8);tx(x,n.join(' | '),w/2,h*.66,40,TH.ink)};for(const s of[1,-1])sign(1.15,.3,384,100,q,[-3.9,-1,1.9][i],2.3,-1.1+s*.02+.9,s>0?0:Math.PI,1)});
 sign(1.5,.28,384,72,(x,w,h)=>{x.fillStyle='#e8f6ff';x.fillRect(0,0,w,h);tx(x,'ES KRIM',w/2,54,52,'#d0306a')},5.98,1.5,-.6,-Math.PI/2,1);sign(1,.25,256,64,(x,w,h)=>{x.fillStyle='#e8f6ff';x.fillRect(0,0,w,h);tx(x,'ES BATU',w/2,48,46,'#1a5ab0')},5.98,1.45,1.55,-Math.PI/2,1);
 sign(.8,1.1,256,352,(x,w,h)=>{x.fillStyle='#f4efe0';x.fillRect(0,0,w,h);tx(x,'SOP SHIFT MALAM',w/2,34,24,'#b01018');x.textAlign='left';x.fillStyle='#222';x.font='bold 15px Arial';['1. Senyum','2. Cek muka','3. Cek KTP','4. Tanya nama dan asal','5. Kalau dia berubah pas','    kamu nengok, itu bukan','    orang','6. Lihat CCTV. Kamera','    nggak bisa dibohongin','7. Tombol merah = USIR','8. Rak kosong? Gudang','9. Jangan kedip'].forEach((t,i)=>x.fillText(t,16,66+i*23))},-5.98,1.75,1.7,Math.PI/2);
 sign(.62,.86,256,352,(x,w,h)=>{x.fillStyle='#eee8d8';x.fillRect(0,0,w,h);tx(x,'HILANG',w/2,48,46,'#c01018');x.fillStyle='#8a8478';x.fillRect(58,64,140,160);x.fillStyle='#4a4038';x.beginPath();x.ellipse(128,140,36,48,0,0,7);x.fill();x.fillRect(74,192,108,32);x.fillStyle='#c01c24';x.fillRect(80,198,96,26);tx(x,'KASIR SHIFT MALAM',w/2,254,20,'#222');tx(x,'terakhir terlihat: di sini',w/2,280,16,'#222','bold');tx(x,'pakai seragam toko',w/2,302,16,'#222','bold')},-1.6,1.55,4.42,Math.PI);
 sign(1.1,.8,384,280,(x,w,h)=>{x.fillStyle='#ffe21a';x.fillRect(0,0,w,h);tx(x,'PROMO SEDIH',w/2,58,50,'#c01018');tx(x,'BELI 2 MIE SEDIH',w/2,120,36,'#1a1a1a');tx(x,'GRATIS PELUKAN',w/2,170,38,'#1a1a1a');tx(x,'*pelukan habis',w/2,220,20,'#555')},5.98,1.7,-2.9,-Math.PI/2);
 sign(.9,.5,256,140,(x,w,h)=>{x.fillStyle='#1a6a3a';x.fillRect(0,0,w,h);tx(x,'GUDANG',w/2,64,46,'#fff');tx(x,'KHUSUS KARYAWAN',w/2,104,22,'#fff')},4.1,2.45,-4.48);
 sign(.5,.2,128,50,(x,w,h)=>{x.fillStyle='#0a7a3a';x.fillRect(0,0,w,h);tx(x,'PULANG',w/2,36,28,'#fff')},.15,2.3,-6.4,Math.PI/2,1);
 W.tanda=[1,0].map(o=>sign(.46,.2,128,56,(x,w,h)=>{x.fillStyle=o?'#0a7a3a':'#b01018';x.fillRect(0,0,w,h);tx(x,o?'BUKA':'TUTUP',w/2,42,36,'#fff')},1.55,1.7,4.44,0,2));
 // label harga
 {const n=Object.keys(PR).length,c=cv(512,Math.ceil(n/4)*40),x=c.getContext('2d');Object.values(PR).forEach((p,i)=>{const a=i%4*128,b=(i/4|0)*40;x.fillStyle=i%5==0?'#ffe21a':'#fff';x.fillRect(a,b,127,39);x.fillStyle='#111';x.textAlign='left';x.font='bold 11px Arial';x.fillText(p.nama.slice(0,15),a+5,b+13);x.font='900 20px Arial';x.fillStyle=i%5==0?'#c01018':'#111';x.fillText(RP(p.harga),a+5,b+33)});const gs=[],H=c.height;
  for(const s of SEC)s.tiers.forEach((p,t)=>{for(let k=0;k<2;k++){if(s.type=='freezer'&&k)continue;const g=new T.PlaneGeometry(.14,.045),i=PR[p].i,u=g.attributes.uv;for(let q=0;q<4;q++)u.setXY(q,(i%4*128+u.getX(q)*127)/512,1-((i/4|0)*40+(1-u.getY(q))*39)/H);const lx=s.type=='freezer'?(t-(s.tiers.length-1)/2)*s.w/s.tiers.length:(k-.5)*s.w*.5;const y=s.type=='rak'?TIERY[t]-.035:s.type=='kulkas'?KY[t]-.03:.79;const d=s.type=='rak'?.2:s.type=='kulkas'?.27:.455;g.translate(lx,y,d);g.rotateY(s.ry);g.translate(s.x,0,s.z);gs.push(g)}});
  scene.add(new T.Mesh(mergeGeometries(gs),new T.MeshLambertMaterial({map:tex(c,0),emissive:'#444'})))}
 // barang (instanced)
 const slots={};for(const s of SEC)s.tiers.forEach((p,t)=>{const d=DIM[PR[p].b],a=slots[p]??=[];const L=[],o=new T.Object3D,r=rnd(s.id*31+t*7+3);
  if(s.type=='freezer'){const cw=s.w/s.tiers.length,nx=Math.max(1,Math.floor((cw-.04)/(d[0]+.015))),nz=Math.floor(.76/Math.max(.1,d[1]*.62));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)L.push([(t-(s.tiers.length-1)/2)*cw+(i-(nx-1)/2)*(d[0]+.015),.66-(d[1]>.3?.12:.0),.32-j*(.72/nz),-1.0])}
  else{const n=Math.floor(s.w/(d[0]+(s.type=='kulkas'?.035:.014)));for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(s.w/n);L.push([x,s.type=='rak'?TIERY[t]-.008:KY[t]-.012,s.type=='rak'?.13:.17,0]);if(d[2]<.1&&s.type=='rak'&&i%2==0)L.push([x,TIERY[t]-.008,.03,0])}}
  L.forEach(([x,y,z,rx],i)=>{o.position.set(s.x+x*Math.cos(s.ry)+z*Math.sin(s.ry),y,s.z-x*Math.sin(s.ry)+z*Math.cos(s.ry));o.rotation.set(rx,s.ry+(r()-.5)*.16,0,'YXZ');o.updateMatrix();a.push({m:o.matrix.clone(),s:s.id,k:(i*7+3)%L.length/L.length})})});
 const inst={};for(const p in slots){const m=new T.InstancedMesh(geo(PR[p].b),mat(p),slots[p].length);m.frustumCulled=false;scene.add(m);inst[p]=m}
 W.stock=st=>{for(const p in slots){let n=0;for(const q of slots[p])if(q.k<st[q.s]/4)inst[p].setMatrixAt(n++,q.m);inst[p].count=n;inst[p].instanceMatrix.needsUpdate=true}};
 // kardus gudang
 W.dus=[];const dusG=new T.BoxGeometry(.5,.38,.42);W.dusMesh=k=>{const c=cv(256,192),x=c.getContext('2d'),r=rnd(k.length*9+k.charCodeAt(0));x.fillStyle='#b98a58';x.fillRect(0,0,256,192);for(let i=0;i<500;i++){x.globalAlpha=.12;x.fillStyle=r()<.5?'#7a5430':'#e0b888';x.fillRect(r()*256,r()*192,20*r(),1.5)}x.globalAlpha=1;x.fillStyle='#d8c090aa';x.fillRect(0,84,256,22);x.fillStyle='#fff';x.fillRect(28,24,200,56);tx(x,KAT[k].split(' ')[0],128,64,34,'#111');tx(x,'STOK GUDANG',128,136,16,'#4a2a10');tx(x,'^^  JANGAN DIBANTING',128,164,15,'#4a2a10');return new T.Mesh(dusG,new T.MeshLambertMaterial({map:tex(c,0)}))};
 Object.keys(KAT).forEach((k,i)=>{const a=.95+(i%4)*1.38,y=i<4?1.06:.31;for(let j=0;j<2;j++){const m=W.dusMesh(k);m.position.set(a+j*.53-.2+(i>3?.4:0),y,-8.5);m.rotation.y=(j-.5)*.12;scene.add(m);if(j==0)W.dus.push({kat:k,x:a+.06+(i>3?.4:0),y,z:-8.5})}});
 // pintu, rolling door, lampu merah
 W.pintu=[-1,1].map(s=>{const g=new T.Group,a=new T.Mesh(new T.BoxGeometry(.93,2.4,.03),new T.MeshLambertMaterial({color:'#bcd8e0',transparent:true,opacity:.2,depthWrite:false}));g.add(a);for(const x of[-.45,.45]){const f=new T.Mesh(new T.BoxGeometry(.05,2.4,.05),M.gelap);f.position.x=x;g.add(f)}g.position.set(3+s*.47,1.2,4.5);g.userData.s=s;scene.add(g);return g});
 {const t=M.seng.map.clone();t.repeat.set(9,2.2);t.rotation=Math.PI/2;t.repeat.set(2.2,9);t.needsUpdate=true;W.roll=new T.Mesh(new T.PlaneGeometry(12,2.5),new T.MeshLambertMaterial({map:t,color:'#a8acb0',side:T.DoubleSide}));W.roll.position.set(0,3.9,4.36);W.roll.visible=false;scene.add(W.roll)}
 W.tombol=new T.Mesh(new T.CylinderGeometry(.045,.05,.04,14),new T.MeshLambertMaterial({color:'#ff1a1a',emissive:'#a00',emissiveIntensity:.7}));W.tombol.position.set(-3.05,1.04,2.62);scene.add(W.tombol);
 W.saklar=new T.Mesh(new T.BoxGeometry(.03,.16,.11),M.putih);W.saklar.position.set(5.97,1.35,-3.9);scene.add(W.saklar);
 W.tema=i=>{TH=TEMA[i]||TEMA[0];M.merah.color.set(TH.c1);M.kuning.color.set(TH.c2);for(const[c,fn,t]of SG){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);fn(x,c.width,c.height);t.needsUpdate=true}};
 // cahaya
 W.hemi=new T.HemisphereLight('#e8f2f4','#7a7468',1.35);scene.add(W.hemi);W.pl=[[-3.1,2.35,2.9,10],[-1,2.5,-1.6,10],[3.8,2.5,.2,10]].map(([x,y,z,i])=>{const l=new T.PointLight('#e6f4ff',i,11,1.5);l.position.set(x,y,z);l.userData.i=i;scene.add(l);return l});
 W.gl=new T.PointLight('#ffc98a',9,7,1.5);W.gl.position.set(3,2.3,-6.7);scene.add(W.gl);W.bulb=new T.Mesh(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial({color:'#ffe0a8'}));W.bulb.position.set(3,2.3,-6.8);scene.add(W.bulb);
 W.ol=new T.PointLight('#ffa860',26,17,1.25);W.ol.position.set(-1,4.4,9.4);scene.add(W.ol);
 // pantulan lampu di lantai
 {const c=cv(32,64),x=c.getContext('2d'),g=x.createRadialGradient(16,32,1,16,32,30);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,32,64);const m=new T.MeshBasicMaterial({map:tex(c,0),transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}),gs=[];for(const a of[-4,-2.4,.45,4])for(const b of[-2.4,1.3]){const g=new T.PlaneGeometry(.9,2.4);g.rotateX(-Math.PI/2);g.translate(a,.006,b);gs.push(g)}W.refl=new T.Mesh(mergeGeometries(gs),m);scene.add(W.refl)}
 W.shadowT=(()=>{const c=cv(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'#000c');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.MeshBasicMaterial({map:tex(c,0),transparent:true,depthWrite:false})})();W.shadow=()=>{const m=new T.Mesh(new T.PlaneGeometry(.95,.85),W.shadowT);m.rotation.x=-Math.PI/2;m.position.y=.012;m.renderOrder=1;return m};
 {const m=motor();m.position.set(-5,-.07,7.2);m.rotation.y=.25;scene.add(m)}
 W.tutup=new T.Group;W.tutup.position.set(7.4,1.02,8.25);{const m=new T.Mesh(new T.BoxGeometry(1.72,.06,.92),new T.MeshLambertMaterial({color:'#245438'}));m.position.z=-.45;W.tutup.add(m)}scene.add(W.tutup);
 sign(.9,.3,256,86,(x,w,h)=>{x.fillStyle='#f0ece0';x.fillRect(0,0,w,h);tx(x,'SAMPAH',w/2,58,50,'#1d4a30')},7.4,.62,7.325,Math.PI,0);sign(.3,.2,128,86,(x,w,h)=>{x.fillStyle='#ffd21a';x.fillRect(0,0,w,h);tx(x,'LISTRIK',w/2,38,28,'#111');tx(x,'naikin saklar',w/2,66,17,'#111')},5.835,2.12,-7,-Math.PI/2,1);
 W.mcb=new T.Mesh(new T.BoxGeometry(.05,.12,.06),new T.MeshLambertMaterial({color:'#e02020',emissive:'#600'}));W.mcb.position.set(5.82,1.8,-7);scene.add(W.mcb);
 W.balon=[0,1,2,3,4].map(i=>{const g=new T.Group,b=new T.Mesh(new T.SphereGeometry(.13,12,10),new T.MeshLambertMaterial({color:['#e03a4a','#f0c020','#3a8ae0','#40b060','#d060c0'][i],emissive:'#222'}));b.scale.y=1.2;const s=new T.Mesh(new T.CylinderGeometry(.003,.003,1,4),M.putih);s.position.y=-.62;g.add(b,s);g.position.set(5.75-(i%2)*.2,2.05+(i%3)*.16,.55+i*.09);scene.add(g);return g});
 // monitor cctv
 W.cam2=new T.PerspectiveCamera(30,1.3,.1,20);W.cam2.position.set(-2.1,2.15,3.5);W.cam2.lookAt(-3.4,1.42,1.7);W.cctv=new T.WebGLRenderTarget(132,100,{magFilter:T.NearestFilter,minFilter:T.NearestFilter});
 const sm=new T.ShaderMaterial({uniforms:{m:{value:W.cctv.texture},t:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D m;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}void main(){vec3 c=texture2D(m,v).rgb;float g=dot(c,vec3(.3,.6,.1));g=pow(g*1.25,.85)*1.25;g+=(h(floor(v*vec2(132.,100.))+t)-.5)*.13;g*=.86+.14*sin(v.y*314.);gl_FragColor=vec4(vec3(.55,1.,.68)*g,1.);}'});
 W.layar=new T.Mesh(new T.PlaneGeometry(.47,.36),sm);W.layar.position.set(-4.72,1.325,2.398);scene.add(W.layar);return W}
// jalan orang
const CS=.2,GX=-6,GZ=-4.4,NX=60,NZ=72;let GR;
export function grid(){GR=new Uint8Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=GX+(i+.5)*CS,z=GZ+(j+.5)*CS;for(const c of COL)if(c!=null&&c.tag!='pintu'&&x>c.x0-.24&&x<c.x1+.24&&z>c.z0-.24&&z<c.z1+.24)GR[j*NX+i]=1}for(let i=0;i<NX;i++){const x=GX+(i+.5)*CS;if(x<-1.6)for(let j=0;j<NZ;j++){const z=GZ+(j+.5)*CS;if(z>2.5&&z<4.6)GR[j*NX+i]=1}}}
const cell=(x,z)=>[Math.min(NX-1,Math.max(0,(x-GX)/CS|0)),Math.min(NZ-1,Math.max(0,(z-GZ)/CS|0))];
const near=(i,j)=>{if(!GR[j*NX+i])return[i,j];for(let r=1;r<9;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const x=i+a,y=j+b;if(x>=0&&y>=0&&x<NX&&y<NZ&&!GR[y*NX+x])return[x,y]}return[i,j]};
const los=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1);for(let k=0;k<=n;k++){const[i,j]=cell(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);if(GR[j*NX+i])return false}return true};
export function path(x0,z0,x1,z1){if(!GR)grid();const s=near(...cell(x0,z0)),e=near(...cell(x1,z1)),S=s[1]*NX+s[0],E=e[1]*NX+e[0],from=new Int32Array(NX*NZ).fill(-1),q=[S];from[S]=S;for(let h=0;h<q.length;h++){const c=q[h];if(c==E)break;const i=c%NX,j=c/NX|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b,n=y*NX+x;if(x<0||y<0||x>=NX||y>=NZ||GR[n]||from[n]>=0)continue;from[n]=c;q.push(n)}}
 if(from[E]<0)return[[x1,z1]];let p=[];for(let c=E;c!=S;c=from[c])p.push([GX+(c%NX+.5)*CS,GZ+((c/NX|0)+.5)*CS]);p.reverse();const o=[];let cur=[x0,z0],k=0;while(k<p.length){let f=k;for(let q=k;q<p.length;q++)if(los(cur,p[q]))f=q;o.push(cur=p[f]);k=f+1}return o.length?o:[[x1,z1]]}
