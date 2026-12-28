// Semua sepeda dibikin dari kode: rangka, jari-jari, rantai, sadel, roket, sayap. Maju = +Z, atas = +Y, kanan pengendara = -X.
import * as THREE from 'three';
import {V,Kit,param,tex,worldUV} from './geo.js';
import {aksesoris,velgBaru,motif,warna} from './modif.js';
const PI=Math.PI,C=(...a)=>a;

// Ontel 20: model BMX karya stealth86 di Sketchfab (CC BY 4.0), dipecah per bagian biar bisa dimodif
let OD=null;export async function muatSepeda(){if(OD)return;const b=await(await fetch('m/ontel20.bin')).arrayBuffer(),n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n+(4-n%4)%4;OD={};const al=x=>x+(4-x%4)%4;
  for(const[k,v,i]of h){const P=new Int16Array(b,o,v*3);o=al(o+v*6);const N=new Int8Array(b,o,v*3);o=al(o+v*3);const I=new Uint16Array(b,o,i);o=al(o+i*2);const g=new THREE.BufferGeometry(),p=new Float32Array(v*3),q=new Float32Array(v*3);for(let j=0;j<v*3;j++){p[j]=P[j]/20000;q[j]=N[j]/127}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(v*2).map((_,j)=>j%2?p[(j>>1)*3+1]*6:p[(j>>1)*3+2]*6),2));g.setIndex(new THREE.BufferAttribute(I,1));g.userData.tetap=1;const[a,m]=k.split('|');(OD[a]??={})[m]=g}}
const pasang=(par,a,M,mt)=>{const O=OD[a];for(const m in O){let g=O[m];if(mt){g=g.clone();g.applyMatrix4(mt)}const e=new THREE.Mesh(g,M[m]);e.name=m;e.castShadow=e.receiveShadow=true;par.add(e)}};
export const BIKES={
  ontel20:{nama:'Ontel 20',desc:'Ontel anak kampung ukuran 20. Paling enak buat standing.',harga:0,glb:1,R:.255,tire:.027,ra:-.479,fa:.463,bb:[.308,-.12],seat:[.632,-.222],ht:[.655,.303],hb:[.495,.346],style:'bmx',setang:'asli',guard:0,chain:'none',rack:0,cl:.196,warna:['#d81e2c','#ffc21a','#17171a','#16181d'],spd:12,acc:6.2,jump:5.4,turn:1.25},
  nakal:{nama:'Nakal BMX',desc:'BMX balap. Lompat sama muternya paling jago.',harga:4000,glb:1,R:.255,tire:.024,ra:-.479,fa:.463,bb:[.308,-.12],seat:[.632,-.222],ht:[.655,.303],hb:[.495,.346],style:'bmx',setang:'asli',guard:0,chain:'none',rack:0,cl:.196,warna:['#101114','#ff5a1f','#1a1a1a','#ff5a1f'],spd:12.6,acc:7,jump:6.2,turn:1.35},
  petir:{nama:'Petir Race 20',desc:'BMX race rangka gendut dua warna, garpu item, ban tipis.',harga:3000,race:1,R:.255,tire:.0185,ra:-.44,fa:.55,bb:[.295,-.03],seat:[.6,-.225],ht:[.635,.3],hb:[.52,.342],style:'bmx',setang:'bmx',guard:0,chain:'open',rack:0,warna:['#d3141c','#15161a','#1a1a1c','#17181b'],spd:13.2,acc:7.3,jump:5.9,turn:1.34},
  meteor:{nama:'Meteor Race 24',desc:'Versi gede dari BMX race. Kenceng di sirkuit sama trek tanah.',harga:7500,race:1,R:.305,tire:.02,ra:-.46,fa:.62,bb:[.315,-.02],seat:[.68,-.235],ht:[.735,.325],hb:[.61,.37],style:'bmx',setang:'bmx',guard:0,chain:'open',rack:0,warna:['#173a9e','#15161a','#1a1a1c','#17181b'],spd:14.4,acc:6.9,jump:5.6,turn:1.22},
  gahar:{nama:'Gahar Jump 24',desc:'Sepeda loncat rangka pendek, sadel rendah, suspensi depan.',harga:7000,R:.315,tire:.032,ra:-.395,fa:.665,bb:[.305,0],seat:[.665,-.2],ht:[.8,.345],hb:[.695,.385],style:'dj',setang:'riser',guard:0,chain:'open',rack:0,warna:['#a3e635','#111214','#16171a','#15161a'],spd:13,acc:6.8,jump:6,turn:1.25},
  badak:{nama:'Badak Trail 27',desc:'Sepeda trail ban gede. Stabil di tanah sama turunan.',harga:8500,R:.35,tire:.034,ra:-.435,fa:.735,bb:[.31,0],seat:[.86,-.235],ht:[.9,.375],hb:[.785,.42],style:'dj',setang:'riser',guard:0,chain:'open',rack:0,warna:['#ff5a1f','#111214','#16171a','#15161a'],spd:14,acc:6.5,jump:5.5,turn:1.18},
  rajawali:{nama:'Rajawali Enduro',desc:'Sepeda gunung dobel suspensi. Mendarat dari mana aja aman.',harga:9000,R:.345,tire:.034,ra:-.54,fa:.7,bb:[.33,0],seat:[.86,-.23],ht:[.88,.37],hb:[.74,.425],style:'dh',setang:'riser',guard:0,chain:'open',rack:0,warna:['#0d6efd','#151515','#151515','#101010'],spd:13.5,acc:6.4,jump:5.6,turn:1.15},
  kilat:{nama:'Kilat Fixie',desc:'Velg tebal, badan tipis. Ngebut banget.',harga:12000,R:.34,tire:.014,ra:-.46,fa:.56,bb:[.275,0],seat:[.94,-.2],ht:[.86,.37],hb:[.72,.415],style:'fixie',setang:'drop',guard:0,chain:'open',rack:0,warna:['#f5f5f5','#e11d48','#111111','#e8c9a0'],spd:16,acc:6,jump:4.8,turn:1.1},
  raja:{nama:'Raja Santai',desc:'Sepeda lowrider panjang. Santai, gagah, gampang standing.',harga:15000,R:.33,tire:.03,ra:-.52,fa:.98,bb:[.27,.02],seat:[.7,-.27],ht:[.86,.42],hb:[.7,.5],style:'chop',setang:'gantung',guard:1,chain:'open',rack:0,warna:['#4c1d95','#d4af37','#111111','#2a0f0a'],spd:14,acc:6.8,jump:4.6,turn:.9},
};
export const PARTS={
  setang:{label:'Setang',opsi:{asli:['Bawaan',0],riser:['Lebar',500],bmx:['BMX',600],drop:['Balap',800],gantung:['Tinggi',1200],lurus:['Lurus',450],kupu:['Kupu kupu',900],tanduk:['Tanduk kerbau',1100]}},
  sadel:{label:'Sadel',opsi:{asli:['Bawaan',0],kulit:['Kulit per',400],balap:['Balap',300],pisang:['Pisang',500],kursi:['Kursi plastik',1500],bantal:['Bantal empuk',600],sofa:['Sofa ruang tamu',2500],kayu:['Bangku kayu',700]}},
  roda:{label:'Velg',opsi:{bintang:['Bintang lima',0],jari:['Jari-jari',0],palang:['Palang tiga',900],cakram:['Cakram',1300],delapan:['Palang delapan',1000],turbin:['Turbin',1600],bunga:['Bunga',1400],gerobak:['Kayu gerobak',1200],pizza:['Pizza',2000]}},
  tapak:{label:'Jenis ban',opsi:{biasa:['Biasa',0],pacul:['Pacul',900,'Tarikan sama belok lebih gigit'],licin:['Licin',1100,'Lebih ngebut, belok lebih licin'],gendut:['Gendut',1500,'Mendarat lebih empuk']}},
  pedal:{label:'Pedal',opsi:{asli:['Bawaan',0],duri:['Duri',400],bintang:['Bintang emas',800],sandal:['Sandal jepit',500]}},
  garis:{label:'Garis ban',opsi:{tidak:['Polos',0],neon:['Garis neon',200],putih:['Lis putih',300]}},
  roket:{label:'Roket',opsi:{tidak:['Tanpa',0],petasan:['Petasan',800],kembar:['Kembar',4000],antariksa:['Antariksa',11000],botol:['Roket botol',2000],turbo:['Turbo enam',7000]}},
  sayap:{label:'Sayap',opsi:{tidak:['Tanpa',0],spoiler:['Spoiler',700],bambu:['Bambu',3000],jet:['Jet delta',8000],capung:['Capung',4500,'Ngepak pas di udara'],kelelawar:['Kelelawar',5500,'Ngepak pas di udara'],baling:['Baling baling',9000,'Turun paling pelan']}},
  depan:{label:'Depan',opsi:{tidak:['Kosong',0],keranjang:['Keranjang',400],tameng:['Tameng',900],nomor:['Plat nomor',250],bebek:['Bebek karet',350],toa:['Toa',800],hiu:['Moncong hiu',1300]}},
  spion:{label:'Di setang',opsi:{tidak:['Kosong',0],bulat:['Spion bulat',300],panjang:['Spion panjang',500],hp:['HP',600],kincir:['Kincir kertas',350],boneka:['Boneka beruang',700]}},
  belakang:{label:'Belakang',opsi:{tidak:['Kosong',0],boncengan:['Boncengan',500],boks:['Boks antar',900],tas:['Tas kulit',800],kardus:['Tumpukan kardus',400],galon:['Dua galon',600],kandang:['Kandang ayam',1200],salon:['Speaker gede',2500],payung:['Payung',1500,'Turun lebih pelan'],balon:['Balon',2200,'Turun lebih pelan']}},
  knalpot:{label:'Knalpot',opsi:{tidak:['Tanpa',0],botol:['Botol di ban',200,'Bunyi tretetet'],racing:['Racing',1500],kembar:['Racing kembar',2600],naga:['Corong emas',3200]}},
  buntut:{label:'Efek di belakang',opsi:{tidak:['Tanpa',0],asap:['Asap',400],warna:['Asap warna',900],api:['Api',1800],bintang:['Bintang',1200],gelembung:['Gelembung',700],hati:['Hati',700],nada:['Nada',700],pelangi:['Pelangi',2500]}},
  lampu:{label:'Lampu',opsi:{dinamo:['Senter kecil',0],ganda:['Mata ganda',700],led:['Batang LED',1600],bulat:['Bulat gede',900],sorot:['Sorot empat',2200]}},
  klakson:{label:'Klakson',opsi:{bel:['Bel kring',0],telolet:['Telolet',800],ayam:['Ayam jago',600],sirine:['Sirine',900],siul:['Siulan',300],peluit:['Peluit wasit',400],pegas:['Pegas boing',500],bebek:['Bebek',350],kucing:['Kucing',400],kambing:['Kambing',400],kodok:['Kodok',350],gajah:['Gajah',800],gong:['Gong',900],kapal:['Kapal laut',1500]}},
  hiasan:{label:'Hiasan',opsi:{tidak:['Polos',0],gelas:['Gelas di jari-jari',150],papan:['Papan nama',200],rumbai:['Rumbai',250],bendera:['Bendera',300],balap:['Bendera balap',300],bajak:['Bendera bajak laut',500],ekor:['Ekor rubah',600],bunga:['Rangkaian bunga',450],lampion:['Lampu warna warni',900]}},
  topi:{label:'Topi',opsi:{tidak:['Tanpa',0],helm:['Helm',300],caping:['Caping',0],peci:['Peci',200],fullface:['Helm full',900],blangkon:['Blangkon',500],koboi:['Koboi',600],kupluk:['Kupluk',300],mahkota:['Mahkota',3000],ultah:['Topi ultah',250],kucing:['Kuping kucing',400],semangka:['Kulit semangka',350]}},
  muka:{label:'Muka',opsi:{tidak:['Polos',0],hitam:['Kacamata hitam',300],bulat:['Kacamata bulat',400],renang:['Kacamata renang',250],masker:['Masker',100],kumis:['Kumis palsu',200]}},
  punggung:{label:'Punggung',opsi:{tidak:['Kosong',0],ransel:['Ransel',500],jubah:['Jubah',1800],kupu:['Sayap kupu kupu',2000],bidadari:['Sayap putih',3500]}},
};
export const FINISH={kilap:'Kilap',doff:'Doff',metalik:'Metalik',krom:'Krom',bunglon:'Bunglon',emas:'Emas',glitter:'Glitter',karbon:'Karbon',menyala:'Nyala',loreng:'Loreng',macan:'Belang macan',polkadot:'Polkadot',batik:'Batik',karat:'Karatan'};
export function defaultCfg(m='ontel20'){const w=BIKES[m].warna;return{model:m,cat:w[0],aks:{petir:'#ffb400',meteor:'#19c8e8'}[m]||'#f5f5f5',velg:w[1],ban:w[2],jok:w[3],neon:'#00e5ff',neonOn:0,stg:{petir:'#17181b',meteor:'#17181b',ontel20:'#ffc21a',nakal:'#ff5a1f',gahar:'#17181b',badak:'#17181b',rajawali:'#17181b'}[m]||'#dfe3e8',garis:m=='ontel20'?'neon':'tidak',finish:m=='nakal'?'doff':'metalik',stiker:{petir:'PETIR',meteor:'METEOR'}[m]||'',setang:'asli',sadel:m=='ontel20'?'asli':m=='raja'?'pisang':m=='nakal'?'asli':'balap',roda:m=='ontel20'?'bintang':'jari',roket:'tidak',sayap:'tidak',depan:'tidak',lampu:'dinamo',klakson:'bel',hiasan:'tidak',topi:m=='ontel20'?'caping':'tidak',...AWAL}}
// kelompok barang yang bawaannya selalu pilihan pertama
export const AWAL={tapak:'biasa',pedal:'asli',spion:'tidak',belakang:'tidak',knalpot:'tidak',buntut:'tidak',muka:'tidak',punggung:'tidak'};
export function stats(c,up={}){
  const b=BIKES[c.model],r={tidak:0,petasan:9,kembar:16,antariksa:26,botol:12,turbo:21}[c.roket]||0,w={tidak:0,spoiler:.1,bambu:.5,jet:.38,capung:.42,kelelawar:.44,baling:.6}[c.sayap]||0,tp=c.tapak,pk=Math.max({payung:.24,balon:.3}[c.belakang]||0,c.punggung=='jubah'?.08:0),kn={racing:1.02,kembar:1.03,naga:1.03}[c.knalpot]||1;
  return{flip:1+.06*(up.lentur||0),max:b.spd*(1+.07*(up.gir||0))*(tp=='licin'?1.04:tp=='gendut'?.98:1),acc:b.acc*(1+.1*(up.dengkul||0))*(tp=='pacul'?1.05:1)*kn,jump:b.jump*(1+.07*(up.per||0)),turn:b.turn*(1+.03*(up.ban||0))*(tp=='pacul'?1.05:tp=='licin'?.95:1),rocket:r,rocketMax:r?b.spd+r*.9:0,fuel:r?2.2+(up.tangki||0)*.7:0,glide:Math.min(.7,Math.max(w,pk)),soft:(b.style=='dh'?1.4:1)*(1+.06*(up.sok||0))*(tp=='gendut'?1.15:1)}
}

let shared;
function mats(){
  if(shared)return shared;const S=THREE.MeshStandardMaterial;
  const spring=new S({color:0xb8bcc2,metalness:1,roughness:.28});
  return shared={
    chrome:new S({color:0xdfe3e8,metalness:1,roughness:.13}),steel:spring,
    black:new S({color:0x17181a,metalness:.35,roughness:.45}),
    dark:new S({color:0x0c0c0d,roughness:.9}),
    rubber:new S({color:0x1b1b1c,roughness:.92}),
    chainm:new S({color:0x6d675c,metalness:.9,roughness:.45}),
    brass:new S({color:0xd8a63a,metalness:1,roughness:.25}),
    glass:new S({color:0xffffff,metalness:.1,roughness:.05,emissive:0xffe9b0,emissiveIntensity:.25}),
    red:new S({color:0xd01818,roughness:.25,emissive:0xff1a00,emissiveIntensity:.35}),
    amber:new S({color:0xff9a1f,roughness:.3,emissive:0xff7a00,emissiveIntensity:.2}),
    white:new S({color:0xf2f0ea,roughness:.45}),
    wood:new S({map:tex('planks',1),color:0xe6c08a,roughness:.7}),
    bamboo:new S({color:0xc9a15b,roughness:.55}),
    cloth:new S({color:0xf0e3c4,roughness:.9,side:2,map:tex('plaster',1)}),
    wicker:new S({color:0xb98a4c,roughness:.8,side:2}),
    plastik:new S({color:0xd8232a,roughness:.42,side:2}),
    nozzle:new S({color:0x55504a,metalness:1,roughness:.35,side:2}),
    hot:new S({color:0x2a1208,emissive:0xff5a10,emissiveIntensity:.15,side:2}),
    carbon:new S({color:0x1d2024,metalness:.5,roughness:.3}),
    clear:new S({color:0xbfe3f2,roughness:.05,metalness:0,transparent:true,opacity:.38,side:2}),
  };
}
export function paintMat(hex,fin,hq){
  const c=new THREE.Color(hex);
  if(fin=='emas')return new THREE.MeshStandardMaterial({color:new THREE.Color('#ffc247').lerp(c,.12),metalness:1,roughness:.17});
  if(fin=='menyala')return new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.55,roughness:.5});
  if(['glitter','karbon','loreng','macan','polkadot','batik','karat'].includes(fin))return new THREE.MeshStandardMaterial({color:fin=='karbon'?c.lerp(new THREE.Color('#fff'),.45):c.lerp(new THREE.Color('#fff'),.12),map:motif(fin),metalness:{glitter:.75,karbon:.45}[fin]||.05,roughness:{glitter:.3,karbon:.28,karat:.95,batik:.75}[fin]||.55});
  if(fin=='krom')return new THREE.MeshStandardMaterial({color:c.lerp(new THREE.Color('#fff'),.35),metalness:1,roughness:.06});
  if(fin=='doff')return new THREE.MeshStandardMaterial({color:c,metalness:.05,roughness:.78});
  if(fin=='metalik')return hq?new THREE.MeshPhysicalMaterial({color:c,metalness:.72,roughness:.34,clearcoat:1,clearcoatRoughness:.06}):new THREE.MeshStandardMaterial({color:c,metalness:.6,roughness:.26});
  if(fin=='bunglon')return new THREE.MeshPhysicalMaterial({color:c,metalness:.85,roughness:.22,iridescence:1,iridescenceIOR:1.9,iridescenceThicknessRange:[180,620],clearcoat:1});
  return hq?new THREE.MeshPhysicalMaterial({color:c,metalness:.08,roughness:.3,clearcoat:1,clearcoatRoughness:.04}):new THREE.MeshStandardMaterial({color:c,metalness:.1,roughness:.2});
}

function wheel(b,cfg,rear,M){
  const k=new Kit(),R=b.R,tp=cfg.tapak,t=Math.min(.046,b.tire*(tp=='gendut'?1.65:tp=='pacul'?1.18:1)),rim=R-t*1.35,Q=PI/2,dh=b.style=='dh'||b.style=='dj',bmx=b.style=='bmx',alus=b.race;
  k.tor('ban',R-t,t,0,0,0,0,Q,0,12,56);
  // tapak ban
  if(tp=='pacul'){for(let i=0;i<44;i++){const a=i/44*2*PI;for(const s of[-1,0,1]){const rr=R-(s?t*.22:-.003),aa=a+(s?PI/44:0);k.at('ban',new THREE.BoxGeometry(t*.62,.014,.021),s*t*.68,Math.cos(aa)*rr,Math.sin(aa)*rr,aa,0,0)}}}
  else if(tp=='licin');
  else if((dh||bmx)&&!alus){const n=dh?46:60;for(let i=0;i<n;i++){const a=i/n*2*PI;for(const s of[-1,0,1]){const off=s*t*.62,rr=R-(s?t*.24:-.001),aa=a+(s?PI/n:0);
    k.at('ban',new THREE.BoxGeometry(t*.5,dh?.011:.005,.018),off,Math.cos(aa)*rr,Math.sin(aa)*rr,aa,0,0)}}}
  else for(const s of[-.35,0,.35])k.tor('ban',R-t*.03-Math.abs(s)*t*.35,t*.13,s*t,0,0,0,Q,0,5,56);
  const deep=b.style=='fixie'?.045:alus?.024:.014,w=t*.82;
  k.lathe('velg',[C(rim-deep,-.004),C(rim-deep,.004),C(rim-.004,w),C(rim+.008,w),C(rim+.008,w*.72),C(rim-.002,w*.4),C(rim-.002,-w*.4),C(rim+.008,-w*.72),C(rim+.008,-w),C(rim-.004,-w),C(rim-deep,-.004)],0,0,0,0,0,Q,56);
  // as roda
  const hw=rear?.05:.042;
  k.lathe(alus?'aks':'chrome',[C(0,-hw-.014),C(.008,-hw-.014),C(.009,-hw),C(.026,-hw),C(.026,-hw+.005),C(.014,-hw+.014),C(.014,hw-.014),C(.026,hw-.005),C(.026,hw),C(.009,hw),C(.008,hw+.014),C(0,hw+.014)],0,0,0,0,0,Q,20);
  if(rear&&b.glb)k.lathe('steel',[C(.014,0),C(.026,0),C(.027,.004),C(.014,.006)],-.04,0,0,0,0,Q,16);else if(rear)k.lathe('chainm',[C(.014,0),C(.036,0),C(.036,.008),C(.03,.01),C(.03,.016),C(.014,.016)],hw*-1-.004,0,0,0,0,Q,18);
  if(cfg.garis=='neon')for(const s of[-1,1])k.tor('garis',R-t*1.02,t*.13,s*t*.86,0,0,0,Q,0,6,56);
  if(cfg.garis=='putih')for(const s of[-1,1])k.tor('white',R-t*1.15,t*.3,s*t*.74,0,0,0,Q,0,6,56);
  if(velgBaru(k,cfg,rim,deep,w,M));
  else if(cfg.roda=='bintang'){const O=rim-.012,hr=.03;k.lathe('velg',[C(O-.02,-.014),C(O-.02,.014),C(O+.004,w),C(O+.004,-w),C(O-.02,-.014)],0,0,0,0,0,Q,56);k.lathe('velg',[C(0,-.026),C(.034,-.024),C(.042,-.012),C(.042,.012),C(.034,.024),C(0,.026)],0,0,0,0,0,Q,30);
    for(let i=0;i<5;i++)for(const e of[-1,1]){const a=i/5*2*PI,b0=a+e*.42,b1=a+e*.1;k.add('velg',param((u,v)=>{const r=hr+u*(O-.012-hr),g=b0+(b1-b0)*Math.pow(u,.8)+0,q=v*2*PI,wd=.0125-.004*u,th=.0125-.003*u,n=Math.sin(q)*th,m=Math.sign(Math.cos(q))*Math.pow(Math.abs(Math.cos(q)),.5)*wd;return V(n,Math.cos(g)*r-Math.sin(g)*m,Math.sin(g)*r+Math.cos(g)*m)},9,12))}
    for(let i=0;i<5;i++){const a=i/5*2*PI;k.at('chrome',new THREE.CylinderGeometry(.005,.005,.056,6),0,Math.cos(a)*.026,Math.sin(a)*.026,0,0,Q)}
    const X=(hw+.0)*1;k.lathe('steel',[C(.048,X),C(.078,X),C(.078,X+.003),C(.048,X+.003),C(.048,X)],0,0,0,0,0,Q,40);for(let i=0;i<6;i++){const a=i/6*2*PI;k.tube('steel',V(X+.0015,Math.cos(a)*.02,Math.sin(a)*.02),V(X+.0015,Math.cos(a+.5)*.05,Math.sin(a+.5)*.05),.0035,.0035,5)}for(let i=0;i<18;i++){const a=i/18*2*PI;k.at('dark',new THREE.CylinderGeometry(.0032,.0032,.0038,6),X+.0015,Math.cos(a)*.064,Math.sin(a)*.064,0,0,Q)}}
  else if(cfg.roda=='cakram'){for(const s of[-1,1])k.lathe('cat',[C(.02,s*.03),C(.09,s*.027),C(rim-.01,s*.006)],0,0,0,0,0,Q,48);
    k.tor('velg',rim*.62,.004,.013,0,0,0,Q,0,6,48);k.tor('velg',rim*.62,.004,-.013,0,0,0,Q,0,6,48)}
  else if(cfg.roda=='palang'){for(let i=0;i<3;i++){const a=i*2*PI/3;k.at('velg',param((u,v)=>{const r=.018+u*(rim-.024),wd=(.05-.045*Math.sin(u*PI)*.55)*(1-.2*u),th=.016*(1-.45*u),q=v*2*PI;return V(Math.sin(q)*th,r,Math.cos(q)*wd)},10,14),0,0,0,a,0,0)}}
  else{const n=bmx?48:36;for(let i=0;i<n;i++){const s=i%2?1:-1,cr=(i>>1)%2?1:-1,a=i/n*2*PI,ah=a+cr*.95;
    k.tube('spoke',V(s*hw*.94,Math.cos(ah)*.024,Math.sin(ah)*.024),V(0,Math.cos(a)*(rim-deep+.002),Math.sin(a)*(rim-deep+.002)),.0013,.0013,3);
    k.at('brass',new THREE.CylinderGeometry(.0024,.0024,.012,4),0,Math.cos(a)*(rim-deep-.006),Math.sin(a)*(rim-deep-.006),a,0,0)}}
  if(dh)k.lathe('steel',[C(.05,0),C(.092,0),C(.092,.003),C(.05,.003)],hw+.004,0,0,0,0,Q,28);
  // pentil + mata kucing
  k.tube('brass',V(0,rim-deep,0),V(0,rim-deep-.035,0),.003,.002,6);
  if(!dh&&!bmx&&cfg.roda=='jari')k.rbox('amber',.012,.03,.07,.006,0,rim*.62,0);
  if(cfg.hiasan=='gelas'&&rear&&cfg.roda!='cakram')for(let i=0;i<3;i++){const a=i*2.1+.4;k.at('clear',new THREE.CylinderGeometry(.032,.024,.075,14,1,true),.0,Math.cos(a)*rim*.6,Math.sin(a)*rim*.6,a,0,0)}
  const g=new THREE.Group();k.group({...M,spoke:M.steel},{parent:g});return g;
}
function guard(k,R,y,z,a0,a1,w=.034,m='cat'){ // spakbor melengkung
  k.add(m,param((u,v)=>{const a=a0+(a1-a0)*u,s=(v-.5)*2,taper=Math.min(1,Math.min(u,1-u)*9+.45),r=R+.03-Math.pow(Math.abs(s),2.4)*.024;return V(s*w*taper,y+Math.cos(a)*r,z+Math.sin(a)*r)},36,10));
}
function saddle(k,cfg,x,y,z){
  const s=cfg.sadel;
  if(s=='kursi'){ // kursi plastik warung
    const K=(f,a,b)=>k.add('plastik',param(f,a,b));
    K((u,v)=>V((u-.5)*.4*(1-.12*v),y+.05-.018*Math.sin(u*PI)*Math.sin(v*PI),z-.21+(1-v)*.4-.0),8,8);
    K((u,v)=>V((u-.5)*(.37+.02*Math.sin(v*PI)),y+.05+v*.42,z-.2-v*.09-.05*Math.sin(u*PI)*Math.sin(v*PI)),10,10);
    for(const sx of[-1,1]){k.curve('plastik',[V(sx*.2,y+.05,z+.18),V(sx*.225,y+.24,z+.16),V(sx*.225,y+.27,z+.05),V(sx*.19,y+.28,z-.24)],.014,18,8);
      for(const sz of[-1,1])k.tube('plastik',V(sx*.18,y+.04,z+sz*.17),V(sx*.215,y-.12,z+sz*.2),.018,.013,8)}
    k.cyl('chrome',.013,.14,x,y-.03,z);return .06;
  }
  if(s=='bantal'){k.add('pink',param((u,v)=>{const a=v*2*PI,q=u*PI,p=.62,c=x=>Math.sign(x)*Math.pow(Math.abs(x),p);return V(c(Math.cos(a))*Math.sin(q)**.6*.15,y+.05+Math.cos(q)*.05,z-.02+c(Math.sin(a))*Math.sin(q)**.6*.14)},14,28));for(const a of[-1,1])for(const q of[-1,1])k.sph('kuning',.016,a*.14,y+.05,z-.02+q*.13,1,8);k.cyl('chrome',.013,.1,0,y-.03,z);return .07}
  if(s=='kayu'){k.rbox('wood',.27,.03,.25,.008,0,y+.035,z-.02);for(const a of[-1,1])k.rbox('wood',.03,.07,.22,.006,a*.09,y-.01,z-.02);k.cyl('chrome',.013,.12,0,y-.04,z);return .035}
  if(s=='sofa'){k.rbox('jok',.42,.1,.34,.035,0,y+.04,z-.06);k.rbox('jok',.44,.36,.09,.04,0,y+.2,z-.25,-.15);for(const a of[-1,1]){k.rbox('jok',.075,.17,.33,.035,a*.215,y+.09,z-.06);for(const q of[-1,1])k.cyl('wood',.014,.06,a*.17,y-.035,z-.06+q*.13,0,0,0,8,.02)}for(let i=0;i<6;i++)k.sph('emas',.008,-.12+(i%3)*.12,y+.16+(i/3|0)*.11,z-.192-(i/3|0)*.017,1,8);return .085}
  const L=s=='pisang'?.6:s=='balap'?.27:.29,W=s=='pisang'?.095:s=='balap'?.066:.112,T=s=='pisang'?.055:s=='balap'?.026:.03,zc=s=='pisang'?z-.12:z+.02;
  k.add('jok',param((u,v)=>{const a=v*2*PI,tt=u,w=s=='pisang'?W*(.55+.45*Math.min(1,(1-tt)*2.4))*Math.pow(Math.sin(Math.min(1,Math.min(tt,1-tt)*9)*PI/2),.5):W*(.2+.8*Math.pow(Math.max(0,1-tt*1.12),.85))*Math.pow(Math.sin(Math.min(1,Math.min(tt,1-tt)*8)*PI/2),.5);
    const lift=s=='pisang'?.16*Math.pow(1-tt,3):.018*Math.pow(1-tt,2)+.01*tt*tt,c=Math.cos(a),sn=Math.sin(a);
    return V(c*w,y+.03+lift+(sn>0?sn*T*.7:sn*T*(s=='kulit'?1.25:.5)*(Math.abs(c)>.3?1:.4)),zc+(tt-.45)*L)},26,20));
  if(s=='kulit'){for(let i=0;i<5;i++)k.sph('brass',.0055,(i-2)*.034,y+.052-Math.abs(i-2)*.005,zc-.118+Math.abs(i-2)*.005,1,8);
    for(const sx of[-1,1]){const p=[];for(let i=0;i<=56;i++){const a=i/56*PI*2*5;p.push(V(sx*.062+Math.cos(a)*.017,y-.052+i/56*.068,zc-.085+Math.sin(a)*.017))}k.curve('chrome',p,.0035,110,5)}}
  if(s=='pisang'){k.curve('chrome',[V(-.07,y+.12,zc-.27),V(-.075,y+.42,zc-.33),V(0,y+.52,zc-.35),V(.075,y+.42,zc-.33),V(.07,y+.12,zc-.27)],.008,30,8);k.tube('chrome',V(.05,y+.03,zc-.2),V(.045,y-.36,zc-.33),.007);k.tube('chrome',V(-.05,y+.03,zc-.2),V(-.045,y-.36,zc-.33),.007)}
  for(const sx of[-1,1])k.curve('chrome',[V(sx*.012,y+.012,zc+.12),V(sx*.022,y-.03,zc+.04),V(sx*.024,y-.03,zc-.05),V(sx*.05,y-.01,zc-.09)],.0038,14,6);
  k.rbox('chrome',.05,.022,.034,.006,0,y-.03,z);return .03;
}
const BARS={ // titik setang relatif ke stem (0,0,0); [titik kanan], pegangan
  ontel:{p:[[0,.02,.03],[.1,.045,.09],[.24,.06,.07],[.29,.04,-.06],[.285,.0,-.22]],grip:3.05},
  riser:{p:[[0,.0,.04],[.07,.0,.045],[.14,.06,.035],[.38,.075,-.01]],grip:2.3},
  bmx:{p:[[0,.0,.03],[.07,.0,.03],[.17,.2,.02],[.33,.225,-.05]],grip:2.3,cross:1},
  drop:{p:[[0,.0,.07],[.17,.0,.075],[.215,-.005,.12],[.22,-.05,.165],[.22,-.12,.13],[.22,-.13,.03]],grip:3.6},
  lurus:{p:[[0,0,.04],[.1,0,.036],[.22,.005,.015],[.35,.012,-.02]],grip:2.3},
  kupu:{p:[[0,0,.03],[.1,.03,.1],[.24,.07,.1],[.33,.06,-.02],[.27,.03,-.13]],grip:3.4},
  tanduk:{p:[[0,0,.03],[.12,0,.035],[.22,.0,.05],[.26,.04,.13],[.25,.13,.2]],grip:3.4},
  gantung:{p:[[0,.0,.02],[.08,.02,.02],[.13,.34,-.03],[.2,.45,-.09],[.33,.43,-.2]],grip:3.0},
};

export function buildBike(cfg,{hq=true}={}){
  const b=BIKES[cfg.model]||BIKES.ontel20,S=mats(),paint=paintMat(cfg.cat,cfg.finish,hq);
  const M={...S,...warna(),cat:paint,velg:new THREE.MeshStandardMaterial({color:cfg.velg,metalness:.85,roughness:.2}),
    ban:new THREE.MeshStandardMaterial({color:cfg.ban,roughness:.88}),
    jok:new THREE.MeshStandardMaterial({color:new THREE.Color(cfg.jok).lerp(new THREE.Color('#fff'),.25),map:tex('leather',2),normalMap:tex('leather_n',2,false),roughness:.55}),
    lampuDepan:S.glass.clone(),lampuBelakang:S.red.clone(),hot:S.hot.clone()};
  M.garis=new THREE.MeshStandardMaterial({color:cfg.neon,emissive:cfg.neon,emissiveIntensity:.75,roughness:.4});M.aks=paintMat(cfg.aks||'#ffffff',cfg.finish,hq);M.stang=new THREE.MeshStandardMaterial({color:cfg.stg||'#dfe3e8',metalness:.7,roughness:.22});
  const GL=b.glb&&OD,root=new THREE.Group(),frame=new THREE.Group(),steer=new THREE.Group(),fork=new THREE.Group();root.add(frame,steer);
  let k=new Kit(),f=new Kit();const k0=k,f0=f;if(GL){k=new Kit();f=new Kit();pasang(frame,'frame',M)}
  const RA=V(0,b.R,b.ra),FA=V(0,b.R,b.fa),BB=V(0,...b.bb),ST=V(0,b.seat[0]-.1,b.seat[1]+.02),HT=V(0,...b.ht),HB=V(0,...b.hb),st=b.style;
  const tr={ontel:.0155,jengki:.017,bmx:.019,dh:.03,dj:.027,fixie:.0145,chop:.018}[st];
  const lerp=(p,q,t)=>p.clone().lerp(q,t);
  // === RANGKA ===
  k.tube('cat',HB,HT,tr*1.28,tr*1.28,18);
  for(const p of[HT,HB]){const d=HT.clone().sub(HB).normalize();k.tube('chrome',p.clone().addScaledVector(d,-.008),p.clone().addScaledVector(d,.01),tr*1.6,tr*1.5,18)}
  const seatBase=lerp(BB,ST,1);
  if(st=='dh'){
    k.curve('cat',[HB,lerp(HB,BB,.35).add(V(0,-.02,.03)),lerp(HB,BB,.75).add(V(0,-.02,.0)),BB],.034,28,14);
    k.curve('cat',[HT.clone().add(V(0,-.02,0)),lerp(HT,ST,.5).add(V(0,-.075,0)),lerp(BB,ST,.72)],.027,24,14);
    k.tube('cat',BB,ST,.026,.02,14);
    for(const s of[-1,1]){k.curve('cat',[V(s*.03,BB.y+.05,BB.z-.04),V(s*.058,BB.y+.05,BB.z-.2),V(s*.066,RA.y,RA.z)],.0145,18,10);
      k.curve('cat',[V(s*.035,ST.y-.14,ST.z+.02),V(s*.06,ST.y-.2,ST.z-.13),V(s*.066,RA.y+.01,RA.z)],.0115,18,10);
      k.ext('black',[[0,0],[.1,.03],[.06,.09]],.008,.002,s*.034,BB.y+.2,BB.z-.02,0,-PI/2,0)}
    // per belakang
    const a=lerp(BB,HB,.42).add(V(0,.03,0)),c=V(0,ST.y-.16,ST.z+.07);k.tube('black',a,c,.012);k.tube('chrome',lerp(a,c,.3),c,.016);
    const p=[],d=c.clone().sub(a);for(let i=0;i<=90;i++){const q=i/90*PI*14,o=a.clone().addScaledVector(d,.12+.76*i/90);p.push(V(o.x+Math.cos(q)*.029,o.y+Math.sin(q)*.029*.75,o.z+Math.sin(q)*.029*.6))}k.curve('velg',p,.0048,170,6);
    k.box('steel',.028,.05,.05,.06,RA.y+.085,RA.z+.05,.4);
  }else if(st=='dj'){
    // hardtail modern: pipa lurus gendut, segitiga belakang pendek
    const DT0=HB.clone().add(V(0,.012,0)),DT1=BB.clone().add(V(0,.008,.012)),TT0=HT.clone().add(V(0,-.028,-.004)),TT1=lerp(BB,ST,.78);
    k.curve('cat',[DT0,lerp(DT0,DT1,.12).add(V(0,-.006,.012)),lerp(DT0,DT1,.5).add(V(0,-.004,.004)),DT1],.0305,30,18);k.tube('cat',TT0,TT1,.0225,.0185,18);k.tube('cat',BB,ST,.0205,.0175,16);
    k.tube('stang',lerp(DT0,DT1,.3).add(V(0,-.001,0)),lerp(DT0,DT1,.33),.0318,.0318,18);k.tube('stang',lerp(DT0,DT1,.8),lerp(DT0,DT1,.83),.0318,.0318,18);
    k.ext('cat',[[0,0],[.085,-.05],[.012,-.085]],.012,.004,0,HB.y+.052,HB.z-.018,0,PI/2,0);
    for(const s of[-1,1]){const A=lerp(BB,ST,.72);k.curve('cat',[V(s*.03,BB.y,BB.z-.02),V(s*.046,BB.y-.004,BB.z-.12),V(s*.066,RA.y+.004,RA.z+.05),V(s*.067,RA.y,RA.z)],.0125,22,12);k.curve('cat',[V(s*.018,A.y,A.z-.004),V(s*.05,A.y-.05,A.z-.085),V(s*.066,RA.y+.03,RA.z+.018)],.0098,20,10);k.ext('black',[[-.022,-.022],[.036,-.016],[.03,.022],[-.008,.04]],.009,.002,s*.067,RA.y,RA.z,0,-PI/2,0)}
    k.rbox('black',.024,.05,.044,.008,.064,RA.y+.078,RA.z+.05,.5);k.curve('dark',[V(.022,HB.y-.01,HB.z),V(.034,lerp(HB,BB,.5).y,lerp(HB,BB,.5).z+.01),V(.034,BB.y+.02,BB.z-.02),V(.064,RA.y+.07,RA.z+.06)],.003,30,6);
    k.rbox('black',.04,.018,.05,.005,0,BB.y-.05,BB.z+.02); // pelindung gir
  }else if(st=='jengki'){
    k.curve('cat',[HT.clone().add(V(0,-.03,0)),lerp(HT,BB,.35).add(V(0,-.09,-.03)),lerp(BB,ST,.45).add(V(0,-.02,.1)),lerp(BB,ST,.42)],tr*.95,26,12);
    k.curve('cat',[HB.clone().add(V(0,.01,0)),lerp(HB,BB,.4).add(V(0,-.09,-.0)),BB],tr,24,12);k.tube('cat',BB,ST,tr*.95);
  }else if(st=='chop'){
    k.curve('cat',[HT.clone().add(V(0,-.02,0)),lerp(HT,ST,.5).add(V(0,.0,0)),ST],tr,24,12);
    k.curve('cat',[HB,lerp(HB,BB,.5).add(V(0,-.12,.04)),BB],tr,24,12);
    k.curve('cat',[HT.clone().add(V(0,-.07,0)),lerp(HT,BB,.45).add(V(0,.06,-.02)),lerp(BB,ST,.35)],tr*.8,24,10);k.tube('cat',BB,ST,tr);
  }else{
    k.tube('cat',HT.clone().add(V(0,-.025,0)),ST.clone().add(V(0,st=='bmx'?-.02:-.01,0)),b.race?.012:tr);
    if(st=='ontel')k.tube('cat',HT.clone().add(V(0,-.095,.016)),lerp(BB,ST,.86),tr*.92);
    if(b.race){ // pipa bawah gendut dibentuk, separo bawah warna kedua
      const A=HB.clone().add(V(0,.03,-.004)),B=BB.clone().add(V(0,.012,.012)),d=B.clone().sub(A),n=V(0,d.z,-d.y).normalize();if(n.y<0)n.negate();const sp=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
      const at=(u,q,o)=>{const h=.049-.011*u,w=.0215+.004*u,p=A.clone().addScaledVector(d,u).addScaledVector(n,sp(Math.sin(q),.62)*(h+o));p.x=sp(Math.cos(q),.55)*(w+o);return p};
      k.add('cat',param((u,v)=>at(u,v*2*PI,0),16,36));k.add('aks',param((u,v)=>{const e=.95-1.25*u,a=-PI-Math.min(1.2,Math.max(-1.2,-e)),b2=Math.min(1.2,Math.max(-1.2,-e));return at(u,a+(b2-a)*v,.0007)},24,36));
      k.tube('cat',HT.clone().add(V(0,-.02,0)),ST.clone().add(V(0,-.02,0)),.021,.0165,18);k.tube('cat',BB,ST,.018,.0165,16);k.ext('cat',[[0,0],[.06,-.035],[.0,-.07]],.012,.004,0,HT.y-.025,HT.z-.012,0,PI/2,0);k.tor('aks',.0285,.004,0,(HB.y+HT.y)/2,(HB.z+HT.z)/2,PI/2-Math.atan2(HT.z-HB.z,HT.y-HB.y)*-1,0,0,6,24);
    }else{k.tube('cat',HB.clone().add(V(0,.015,0)),BB,tr*1.12);k.tube('cat',BB,ST,tr)}
  }
  if(st!='dh'&&st!='dj')for(const s of[-1,1]){
    k.curve('cat',[V(s*.012,BB.y,BB.z-.03),V(s*.045,lerp(BB,RA,.3).y,lerp(BB,RA,.35).z),V(s*.058,RA.y,RA.z)],tr*.62,16,8);
    k.curve('cat',[V(s*.014,ST.y-.02,ST.z-.01),V(s*.045,lerp(ST,RA,.3).y,lerp(ST,RA,.3).z),V(s*.058,RA.y,RA.z)],tr*.5,16,8);
    k.ext('chrome',[[-.018,-.014],[.024,-.012],[.024,.012],[-.012,.024]],.006,.001,s*.058,RA.y,RA.z,0,-PI/2,0)}
  // lug / sambungan
  if(st!='dh'&&st!='dj')for(const[p,d]of[[ST,BB],[lerp(BB,ST,.04),ST]]){const n=d.clone().sub(p).normalize();k.tube('cat',p.clone().addScaledVector(n,-.012),p.clone().addScaledVector(n,.045),tr*1.22,tr*1.12,14)}
  k.cyl('chrome',tr*1.35,.082,0,BB.y,BB.z,0,0,PI/2,18);
  // tiang sadel
  const SP=V(0,b.seat[0],b.seat[1]);k.tube('chrome',lerp(ST,SP,-.2),SP.clone().add(V(0,-.02,0)),.0125,.0125,14);k.tube('chrome',ST.clone().add(V(0,-.004,0)),ST.clone().add(V(0,.022,0)),tr*1.3,tr*1.3,14);
  k=k0;let seatUp=.03;if(cfg.sadel=='asli'&&GL)pasang(frame,'seat',M);else{if(GL)k.tube('chrome',V(0,.52,-.2),SP.clone().add(V(0,-.02,0)),.0115);seatUp=saddle(k,{...cfg,sadel:cfg.sadel=='asli'?'balap':cfg.sadel},0,SP.y,SP.z)}
  if(b.guard){
    if(st=='chop')guard(k,b.R,RA.y,RA.z,-2.0,.35,.045);else guard(k,b.R,RA.y,RA.z,-2.1,.62);
    for(const s of[-1,1]){k.tube('chrome',V(s*.056,RA.y,RA.z),V(s*.036,RA.y+Math.cos(-1.75)*(b.R+.02),RA.z+Math.sin(-1.75)*(b.R+.02)),.0028,.0028,6);k.tube('chrome',V(s*.056,RA.y,RA.z),V(s*.036,RA.y+Math.cos(-.9)*(b.R+.02),RA.z+Math.sin(-.9)*(b.R+.02)),.0028,.0028,6)}
    const a=-1.55;k.sph('lampuBelakang',.021,0,RA.y+Math.cos(a)*(b.R+.045),RA.z+Math.sin(a)*(b.R+.045),[1.2,1.2,.7]);k.tor('chrome',.024,.004,0,RA.y+Math.cos(a)*(b.R+.04),RA.z+Math.sin(a)*(b.R+.04));
  }else{k.rbox('lampuBelakang',.036,.022,.014,.005,0,SP.y-.075,SP.z-.03);k.box('black',.012,.02,.02,0,SP.y-.075,SP.z-.017)}
  // boncengan
  const ry=RA.y+b.R+.075,rz=RA.z;
  if(b.rack){
    for(const s of[-1,1]){k.curve('black',[V(s*.02,ry-.0,ST.z-.05),V(s*.062,ry,rz+.1),V(s*.062,ry,rz-.17),V(s*.03,ry,rz-.23)],.0062,20,8);for(const d of[.05,-.12])k.tube('black',V(s*.06,ry,rz+d),V(s*.058,RA.y+.01,RA.z),.005,.005,8)}
    k.tube('black',V(-.03,ry,rz-.23),V(.03,ry,rz-.23),.0062);for(let i=0;i<5;i++)k.tube('black',V(-.06,ry,rz+.1-i*.065),V(.06,ry,rz+.1-i*.065),.004,.004,6);
    k.tube('black',V(0,ry+.004,rz+.12),V(0,ry+.004,rz-.22),.004);k.curve('steel',[V(-.045,ry+.02,rz+.1),V(-.045,ry+.024,rz-.12),V(0,ry+.026,rz-.16),V(.045,ry+.024,rz-.12),V(.045,ry+.02,rz+.1)],.0035,26,6);
  }
  // rantai / tutup rantai (sisi kanan = -X)
  const cx=-.062,cr=b.chain=='case'?.08:st=='bmx'?.075:.088,sr=.034;
  if(b.chain=='none');else if(b.chain=='case'){
    const s=new THREE.Shape(),dz=BB.z-RA.z,dy=BB.y-RA.y;s.absarc(dz,dy,cr+.02,-PI/2+.05,PI/2-.02,false);s.absarc(0,0,sr+.026,PI/2,1.5*PI,false);s.closePath();
    k.ext('cat',s,.026,.006,cx-.008,RA.y,RA.z,0,-PI/2,0,20);
    k.tor('brass',cr*.72,.0025,cx-.027,BB.y,BB.z,0,PI/2,0,6,30);
  }else{
    const d=BB.clone().sub(RA),L=d.length(),a=Math.atan2(d.y,d.z),p=[];const P=(o,r,q)=>V(cx,o.y+Math.cos(q)*r,o.z+Math.sin(q)*r);
    for(let i=0;i<=10;i++)p.push(P(BB,cr,-a+i/10*PI));for(let i=0;i<=10;i++)p.push(P(RA,sr,-a+PI+i/10*PI));
    k.add('chainm',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p,true,'centripetal'),120,.0052,5,true));
    for(let i=0;i<2;i++)for(let j=0;j<26;j++){const t=j/26,q=-a+(i?PI:0),u=P(BB,cr,q).lerp(P(RA,sr,q),t);k.box('steel',.013,.0075,.009,u.x,u.y,u.z,-a)}
    if(st=='dh'||st=='dj'){k.ext('black',[[0,0],[.03,0],[.02,-.1],[.005,-.1]],.008,.002,cx+.004,RA.y-.02,RA.z,0,-PI/2,0);k.cyl('black',.022,.008,cx,RA.y-.11,RA.z+.012,0,0,PI/2)}
  }
  // standar samping, pompa, dinamo
  if(b.guard)k.tube('chrome',V(.055,RA.y-.01,RA.z+.1),V(.075,RA.y-.05,RA.z-.2),.007,.006);
  if(st=='ontel'){k.tube('black',lerp(BB,ST,.18).add(V(0,.02,.035)),lerp(BB,ST,.82).add(V(0,.0,.035)),.0095);k.rbox('brass',.034,.044,.004,.004,0,lerp(HB,HT,.55).y,lerp(HB,HT,.55).z+tr*1.35,.25)}
  // stiker nama
  let stiker;
  if(cfg.stiker&&b.race){const c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d');x.font='italic 900 150px "Bungee","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=16;const gl=new THREE.Color(cfg.aks||'#fff').getHSL({}).l<.3;x.fillStyle=gl?'#fff':cfg.aks;x.strokeStyle=gl?cfg.aks:'#0d0e10';x.lineWidth=22;x.strokeText(cfg.stiker,512,86,980);x.fillText(cfg.stiker,512,86,980);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.35,side:2,polygonOffset:true,polygonOffsetFactor:-2});const A=HB.clone().add(V(0,.03,-.004)),B=BB.clone().add(V(0,.012,.012)),d=B.clone().sub(A),L=d.length()*.8,ang=Math.atan2(-d.y,-d.z);
    for(const s of[-1,1]){const me=new THREE.Mesh(new THREE.PlaneGeometry(L,L*.156),m);me.rotation.set(0,s*PI/2,0);const g=new THREE.Group();g.add(me);g.position.copy(A).addScaledVector(d,.52);g.position.x=s*.0262;g.rotation.x=-ang;frame.add(g)}
  }else if(cfg.stiker){const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.font='900 italic 74px "Bungee","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=12;x.lineJoin='round';
    const lum=new THREE.Color(cfg.cat).getHSL({}).l;x.strokeStyle=lum>.55?'#fff':'#111';x.fillStyle=lum>.55?'#111':'#fff';x.strokeText(cfg.stiker,256,50,490);x.fillText(cfg.stiker,256,50,490);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.4,polygonOffset:true,polygonOffsetFactor:-2});
    const HS=GL?V(0,.585,.3):HB,d=HS.clone().sub(BB),L=d.length()*.62,r=(st=='dh'?.036:st=='dj'?.034:tr*1.12)+.0025,ang=Math.atan2(d.y,d.z),mid=lerp(HS,BB,.5);if(st=='jengki')mid.y-=.06;if(st=='chop')mid.y-=.07;
    for(const s of[-1,1]){const g=param((u,v)=>{const q=(v-.5)*2.1;return V(s*Math.cos(q)*r,Math.sin(q)*r*(st=='dh'?1:1.25),0).add(V(0,0,(s>0?.5-u:u-.5)*L))},1,8);const me=new THREE.Mesh(g,m);m.side=2;me.position.copy(mid);if(st=='dh'||st=='dj')me.position.y-=.022;me.rotation.x=-ang;frame.add(me)}}

  // === GARPU, SETANG (berputar di poros kepala) ===
  steer.position.copy(HB);const ax=HT.clone().sub(HB),tilt=Math.atan2(ax.z,ax.y);steer.rotation.x=tilt;steer.add(fork);
  const inv=new THREE.Matrix4().makeRotationX(-tilt),L=p=>p.clone().sub(HB).applyMatrix4(inv),fa=L(FA),ht=L(HT).y;
  if(st=='dh'){
    for(const s of[-1,1]){f.tube('brass',V(s*.066,ht+.05,.03),V(s*.066,-.2,.032),.0165,.0165,14);f.tube('cat',V(s*.066,-.14,.032),V(s*.066,fa.y-.02,fa.z),.024,.021,14);f.tor('black',.021,.005,s*.066,-.142,.032,PI/2,0,0,6,18)}
    for(const y of[ht+.03,-.03])f.rbox('black',.18,.024,.07,.01,0,y,.018);f.curve('cat',[V(-.066,-.2,.045),V(-.05,-.12,.09),V(.05,-.12,.09),V(.066,-.2,.045)],.011,18,8);
    f.box('steel',.03,.05,.045,.06,fa.y+.08,fa.z-.05,-.3);
  }else if(st=='dj'){
    f.rbox('black',.165,.036,.05,.012,0,-.032,.012);for(const s of[-1,1]){f.tube('chrome',V(s*.062,-.03,.024),V(s*.062,-.19,.026),.0145,.0145,16);f.tube('black',V(s*.062,-.13,.026),V(s*.062,fa.y-.015,fa.z),.0215,.019,16);f.tor('velg',.0205,.0035,s*.062,-.136,.026,PI/2,0,0,6,20);f.cyl('velg',.012,.012,s*.062,-.008,.024)}
    f.curve('black',[V(-.062,-.2,.038),V(-.045,-.125,.075),V(.045,-.125,.075),V(.062,-.2,.038)],.0115,20,10);f.box('steel',.03,.05,.045,.06,fa.y+.075,fa.z-.05,-.3);
  }else if(b.race){
    f.rbox('black',.115,.034,.046,.013,0,-.03,.002);for(const s of[-1,1]){f.curve('black',[V(s*.05,-.025,.0),V(s*.053,fa.y*.35,.004),V(s*.054,fa.y*.75,fa.z*.55),V(s*.054,fa.y,fa.z)],.0165,22,14);f.cyl('chrome',.012,.012,s*.054,-.006,0);f.ext('black',[[-.02,-.018],[.02,-.018],[.02,.03],[-.02,.03]],.009,.002,s*.054,fa.y,fa.z,0,-PI/2,0)}
  }else{
    f.rbox('chrome',.12,.026,.04,.01,0,-.028,.004);
    for(const s of[-1,1])f.curve(st=='chop'?'chrome':'cat',st=='chop'?[V(s*.055,-.02,.0),V(s*.06,fa.y*.5,fa.z*.45),V(s*.06,fa.y,fa.z)]:[V(s*.045,-.03,0),V(s*.052,fa.y*.55,fa.z*.12),V(s*.053,fa.y*.85,fa.z*.55),V(s*.053,fa.y,fa.z)],st=='bmx'?.016:.0125,20,10);
    if(st=='chop')for(const s of[-1,1])f.tube('chrome',V(s*.055,-.02,0),V(s*.055,ht+.05,0),.013);
  }
  f=f0;const mL=new THREE.Matrix4().makeRotationX(-tilt).multiply(new THREE.Matrix4().makeTranslation(-HB.x,-HB.y,-HB.z)),asB=GL&&cfg.setang=='asli';if(GL){pasang(fork,'fork',M,mL);if(asB)pasang(fork,'bars',M,mL)}
  if(!asB)f.tube('chrome',V(0,-.03,0),V(0,ht+(st=='bmx'?.05:.085),0),.0125);
  if(b.guard){guard(f,b.R,fa.y,fa.z,-1.35+tilt*0,.75,.034);for(const s of[-1,1])f.tube('chrome',V(s*.054,fa.y,fa.z),V(s*.034,fa.y+Math.cos(-1.1)*(b.R+.02),fa.z+Math.sin(-1.1)*(b.R+.02)),.0028,.0028,6)}
  const bt=cfg.setang=='asli'?(b.glb?'bmx':b.setang):cfg.setang,B=BARS[bt],sy=ht+(st=='bmx'?.05:.085);
  const f1=f;if(asB)f=new Kit();f.rbox('chrome',.036,.034,.06,.008,0,sy,.018);
  const pts=B.p.map(p=>V(p[0],p[1]+sy,p[2])),full=[...pts.slice(1).reverse().map(p=>V(-p.x,p.y,p.z)),...pts];
  const bc=new THREE.CatmullRomCurve3(full,false,'centripetal');f.add('stang',new THREE.TubeGeometry(bc,70,.0112,10));
  if(B.cross)f.tube('chrome',V(-.135,sy+.14,.024),V(.135,sy+.14,.024),.009);
  const u=B.grip/(pts.length-1),half=t=>.5+t/2; // ambil titik pegangan di ujung
  const g1=bc.getPointAt(1-.004),g0=bc.getPointAt(1-(bt=='drop'?.13:.12)),grips=[];
  for(const s of[1,-1]){const a=V(s*g0.x,g0.y,g0.z),c=V(s*g1.x,g1.y,g1.z);f.tube('jok',a,c,.0165,.0165,14);for(let i=0;i<5;i++){const m=a.clone().lerp(c,.12+i*.19),d=c.clone().sub(a).normalize();f.tube('jok',m,m.clone().addScaledVector(d,.007),.019,.019,12)}
    f.sph('black',.0175,c.x,c.y,c.z,1,10);grips.push(a.clone().lerp(c,.5));
    if(st!='bmx'){const o=a.clone().lerp(c,-.15);f.curve('chrome',[o.clone().add(V(0,-.004,.012)),a.clone().lerp(c,.2).add(V(0,-.02,.052)),a.clone().lerp(c,.75).add(V(0,-.03,.05))],.0045,14,6);
      f.curve('dark',[o.clone().add(V(0,0,.015)),V(o.x*.55,sy+.03,.15),V(0,sy-.06,.07),V(s*.03,-.02,.03)],.003,24,5)}
    if(cfg.hiasan=='rumbai')for(let i=0;i<9;i++){const q=i/9*6.28;f.curve(['velg','cat','amber'][i%3],[c,c.clone().add(V(s*(.03+.02*Math.cos(q)),-.05,-.03+.03*Math.sin(q))),c.clone().add(V(s*(.04+.04*Math.cos(q)),-.17,-.05+.05*Math.sin(q)))],.0022,8,4)}}
  if(asB){f=f1;grips.length=0;for(const s of[1,-1])grips.push(L(V(s*.262,.874,.26)));if(cfg.hiasan=='rumbai')for(const g of grips){const s=Math.sign(g.x);for(let i=0;i<9;i++){const q=i/9*6.28;f.curve(['velg','cat','amber'][i%3],[g.clone().add(V(s*.02,0,0)),g.clone().add(V(s*(.05+.02*Math.cos(q)),-.05,-.03+.03*Math.sin(q))),g.clone().add(V(s*(.06+.04*Math.cos(q)),-.17,-.05+.05*Math.sin(q)))],.0022,8,4)}}}
  if(cfg.hiasan=='papan'){const c=document.createElement('canvas');c.width=512;c.height=320;const x=c.getContext('2d');x.fillStyle='#f7f3e6';x.fillRect(0,0,512,320);x.fillStyle=cfg.cat;x.fillRect(0,0,512,64);x.fillRect(0,284,512,36);x.fillStyle='#16110e';x.font='900 150px "Bungee","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText((cfg.stiker||'07').slice(0,8),256,178,470);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:t,roughness:.6,side:2}),e=new THREE.Mesh(new THREE.PlaneGeometry(.2,.125),m);e.position.set(0,sy+.1,.085);e.rotation.x=-tilt-.12;fork.add(e);const z=new THREE.Mesh(new THREE.PlaneGeometry(.2,.11),m);z.position.copy(lerp(lerp(HB,BB,.5),ST,.38));z.rotation.set(0,PI/2,0);z.position.x=.001;frame.add(z)}
  // bel
  f.lathe('chrome',[C(0,.03),C(.014,.028),C(.026,.017),C(.029,.004),C(.027,0),C(0,0)],-.075,sy+.022,.045);f.cyl('brass',.004,.006,-.075,sy+.054,.045);
  // lampu
  const lampPos=asB?V(0,sy-.045,.085):V(0,sy-.09,.1);
  const lamp=(x,y,z,r)=>{f.lathe('chrome',[C(0,-r*1.5),C(r*.45,-r*1.35),C(r*.9,-r*.5),C(r*1.05,0),C(r*1.05,r*.12)],x,y,z,PI/2-tilt*0,0,0);f.sph('lampuDepan',r*.98,x,y,z+r*.05,[1,1,.32]);f.tor('chrome',r*1.03,r*.09,x,y,z+r*.1);f.tube('black',V(x,y-.01,z-r),V(x*.4,y-.02,.01),.006)};
  if(cfg.lampu=='ganda'){lamp(.062,lampPos.y,lampPos.z,.042);lamp(-.062,lampPos.y,lampPos.z,.042)}
  else if(cfg.lampu=='led'){f.rbox('black',.24,.044,.04,.012,0,lampPos.y+.01,lampPos.z);for(let i=0;i<8;i++)f.rbox('lampuDepan',.022,.026,.008,.004,-.0945+i*.027,lampPos.y+.01,lampPos.z+.021);f.box('black',.02,.05,.09,0,lampPos.y+.01,.05)}
  else if(st=='chop')lamp(0,lampPos.y,lampPos.z,.052);else{f.rbox('black',.05,.034,.06,.01,0,lampPos.y+.012,lampPos.z-.015);f.rbox('lampuDepan',.038,.022,.008,.006,0,lampPos.y+.012,lampPos.z+.017);f.tube('black',V(0,lampPos.y+.02,lampPos.z-.03),V(0,sy-.03,.01),.007)}
  if(cfg.lampu=='dinamo'&&b.guard){f.cyl('chrome',.015,.062,.075,fa.y+b.R-.06,fa.z-.05,.2);f.cyl('black',.009,.02,.075,fa.y+b.R-.02,fa.z-.045,.2)}
  if(cfg.depan=='keranjang'){const y0=sy-.13,z0=.23,W=.17,D=.13,H=.21;
    for(let i=0;i<=5;i++){const t=i/5,w=W*(.72+.28*t),d=D*(.72+.28*t),y=y0-.05+t*H;f.curve('wicker',[V(-w,y,z0-d),V(w,y,z0-d),V(w,y,z0+d),V(-w,y,z0+d)].flatMap((p,j,a)=>[p,p.clone().lerp(a[(j+1)%4],.5)]),i==5?.009:.0045,40,6,true)}
    for(let i=0;i<20;i++){const q=i/20*4,j=q|0,t=q%1,cs=[[-1,-1],[1,-1],[1,1],[-1,1]],x=cs[j][0]+(cs[(j+1)%4][0]-cs[j][0])*t,z=cs[j][1]+(cs[(j+1)%4][1]-cs[j][1])*t;f.tube('wicker',V(x*W*.72,y0-.05,z0+z*D*.72),V(x*W,y0-.05+H,z0+z*D),.004,.004,5)}
    f.box('wicker',W*1.4,.008,D*1.4,0,y0-.05,z0)}
  if(cfg.depan=='tameng'){f.add('clear',param((u,v)=>{const x=(u-.5)*2;return V(x*.19*(1-.35*v*v),sy+.02+v*.32,.17-.07*x*x-v*.11)},14,12));f.rbox('cat',.3,.06,.03,.012,0,sy+.02,.135)}
  if(cfg.depan=='keranjang'||0)lampPos.z+=.0;

  // === ROKET, SAYAP, BENDERA ===
  const flames=[];
  const rocket=(x,y,z,r,l,big)=>{const o=PI/2; // hidung ke +Z
    k.lathe('cat',[C(0,l*.5+r*2.3),C(r*.28,l*.5+r*2),C(r*.68,l*.5+r*1.2),C(r*.95,l*.5+r*.35),C(r,l*.5)],x,y,z,o);
    k.lathe('white',[C(r,l*.5),C(r*1.02,l*.2),C(r*1.02,-l*.25),C(r*.92,-l*.5)],x,y,z,o);
    for(const q of[.5,.12,-.28])k.lathe('chrome',[C(r*1.0,l*q),C(r*1.07,l*q-.004),C(r*1.07,l*q-.014),C(r*1.0,l*q-.018)],x,y,z,o);
    k.lathe('cat',[C(r*1.03,-l*.02),C(r*1.035,-l*.2)],x,y,z,o);
    k.lathe('nozzle',[C(r*.92,-l*.5),C(r*.55,-l*.5-r*.35),C(r*.5,-l*.5-r*.5),C(r*.86,-l*.5-r*1.3),C(r*.8,-l*.5-r*1.3),C(r*.42,-l*.5-r*.5)],x,y,z,o);
    k.lathe('hot',[C(r*.42,-l*.5-r*.5),C(0,-l*.5-r*.42)],x,y,z,o);
    const n=big?4:3;for(let i=0;i<n;i++){const a=i/n*2*PI+(big?PI/4:PI/6);const g=new THREE.ExtrudeGeometry(new THREE.Shape([[r*.9,-l*.15],[r*2.1,-l*.5],[r*2.1,-l*.5-r*.8],[r*.85,-l*.48]].map(p=>new THREE.Vector2(...p))),{depth:r*.1,bevelEnabled:true,bevelSize:r*.03,bevelThickness:r*.03,bevelSegments:1});
      g.translate(0,0,-r*.05);g.rotateY(a);g.rotateX(o);g.translate(x,y,z);k.add('cat',g)}
    if(big){k.sph('clear',r*.42,x,y+r*.95,z+l*.28,[1,.6,1.2]);k.tor('chrome',r*.4,r*.06,x,y+r*.95,z+l*.28,PI/2)}
    flames.push({p:V(x,y,z-l*.5-r*1.25),r})};
  const topY=Math.max(ry,b.rack?0:RA.y+b.R+.06);
  if(cfg.roket=='petasan'){rocket(0,topY+.075,rz+.0,.055,.36);k.box('black',.07,.02,.18,0,topY+.015,rz)}
  if(cfg.roket=='kembar')for(const s of[-1,1]){rocket(s*.185,RA.y+.12,rz-.02,.068,.46);k.tube('black',V(s*.06,RA.y+.03,RA.z),V(s*.14,RA.y+.1,rz),.011);k.tube('black',V(s*.045,topY-.02,rz+.03),V(s*.15,RA.y+.17,rz+.03),.008)}
  if(cfg.roket=='antariksa'){rocket(0,topY+.17,rz-.24,.125,.72,true);for(const s of[-1,1]){rocket(s*.2,topY+.05,rz-.22,.055,.42);k.tube('black',V(s*.055,RA.y+.03,RA.z),V(s*.1,topY+.09,rz),.011)}k.rbox('black',.16,.03,.4,.01,0,topY+.035,rz)}
  const wing=(m,shape,rib)=>{};
  if(cfg.sayap=='spoiler'){k.at('carbon',param((u,v)=>{const a=v*2*PI;return V((u-.5)*.62,Math.sin(a)*.011+.02*Math.cos(a)*.3,Math.cos(a)*.062)},8,14),0,topY+.3,rz-.2,-.2);for(const s of[-1,1]){k.ext('cat',[[-.08,-.03],[.07,-.03],[.05,.06],[-.09,.075]],.008,.002,s*.312,topY+.3,rz-.2,0,-PI/2,0);k.tube('black',V(s*.05,topY,rz-.1),V(s*.09,topY+.29,rz-.2),.008)}}
  if(cfg.sayap=='bambu'){for(const s of[-1,1]){const w=(u,v)=>{const x=.08+u*1.35,ch=.52*(1-.45*u);return V(s*x,topY+.16+.16*Math.sin(u*1.4)+.05*Math.sin(v*PI)*(1-u*.4),rz+.32-u*.12-v*ch)};
      k.add('cloth',param(w,14,8));k.curve('bamboo',[0,.33,.66,1].map(u=>w(u,0)),.011,18,8);k.curve('bamboo',[0,.33,.66,1].map(u=>w(u,1)),.006,18,6);for(const u of[.02,.25,.5,.75,.98])k.curve('bamboo',[0,.3,.6,1].map(v=>w(u,v).add(V(0,.004,0))),.0055,10,6);
      k.tube('bamboo',V(s*.05,RA.y+.05,RA.z),w(.42,.2),.007)}}
  if(cfg.sayap=='jet'){for(const s of[-1,1]){const sh=[[0,.34],[.12,.2],[.86,-.3],[.9,-.42],[.55,-.36],[0,-.3]];const g=new THREE.ExtrudeGeometry(new THREE.Shape((s>0?sh:sh.map(([a,c])=>[-a,c]).reverse()).map(p=>new THREE.Vector2(...p))),{depth:.012,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2});g.rotateX(PI/2);g.rotateZ(s*.12);g.translate(s*.07,topY+.03,rz+.02);k.add('cat',g);
      k.ext('carbon',[[-.12,0],[.1,0],[-.05,.2],[-.16,.22]],.01,.003,s*.93,topY+.13,rz-.36,0,-PI/2,s*.15);k.sph(s>0?'lampuBelakang':'lampuDepan',.014,s*.95,topY+.145,rz-.28)}}
  if(cfg.hiasan=='bendera'){k.tube('white',V(.05,topY,rz-.2),V(.06,topY+1.05,rz-.26),.005,.003,8)}

  if(cfg.roket=='botol')for(const s of[-1,1]){const l=.3,r=.05,z=rz-.02;k.lathe('air',[C(0,l*.5+.09),C(.014,l*.5+.08),C(.016,l*.5+.05),C(r,l*.5-.02),C(r*.94,.04),C(r,-.02),C(r,-l*.5),C(0,-l*.5-.01)],s*.13,topY+.03,z,PI/2);k.cyl('merah',.018,.026,s*.13,topY+.03,z+l*.5+.08,PI/2);k.lathe('nozzle',[C(.02,-l*.5),C(.036,-l*.5-.06),C(.03,-l*.5-.06)],s*.13,topY+.03,z,PI/2);k.tube('black',V(0,topY-.01,z),V(s*.13,topY+.01,z),.009);flames.push({p:V(s*.13,topY+.03,z-l*.5-.07),r:.045})}
  if(cfg.roket=='turbo'){for(let i=0;i<6;i++){const a=i/6*2*PI,x=Math.cos(a)*.1,y=topY+.15+Math.sin(a)*.1;k.lathe('white',[C(0,.24),C(.03,.2),C(.044,.12),C(.044,-.16),C(.036,-.2)],x,y,rz-.12,PI/2);k.lathe('merah',[C(.0445,.06),C(.0455,.0),C(.0445,-.0)],x,y,rz-.12,PI/2);k.lathe('nozzle',[C(.03,-.2),C(.042,-.25),C(.036,-.25)],x,y,rz-.12,PI/2);flames.push({p:V(x,y,rz-.4),r:.036})}k.tor('chrome',.148,.009,0,topY+.15,rz-.06);k.tor('chrome',.148,.009,0,topY+.15,rz-.22);k.tube('black',V(0,topY-.02,rz),V(0,topY+.02,rz-.12),.014)}
  const gerakA=aksesoris(cfg,k,f,M,{topY,rz,RA,HB,BB,ST,sy,frame,fork,b,lampPos});
  if(cfg.lampu=='bulat'||cfg.lampu=='sorot')lampPos.z+=.03;
  if(cfg.hiasan=='balap'||cfg.hiasan=='bajak')k.tube('white',V(.05,topY,rz-.2),V(.06,topY+1.05,rz-.26),.005,.003,8);
  k0.group(M,{parent:frame});f0.group(M,{parent:fork});
  let flag;if(['bendera','balap','bajak'].includes(cfg.hiasan)){const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');x.fillStyle='#d01020';x.fillRect(0,0,64,32);x.fillStyle='#fff';x.fillRect(0,32,64,32);if(cfg.hiasan=='balap')for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*8,j*8,8,8)}if(cfg.hiasan=='bajak'){x.fillStyle='#101114';x.fillRect(0,0,64,64);x.strokeStyle='#fff';x.lineWidth=5;x.beginPath();x.moveTo(12,46);x.lineTo(52,58);x.moveTo(52,46);x.lineTo(12,58);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(32,25,14,0,7);x.fill();x.fillRect(24,34,16,9);x.fillStyle='#101114';x.beginPath();x.arc(26,26,4,0,7);x.arc(38,26,4,0,7);x.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const g=new THREE.PlaneGeometry(.34,.22,10,3);g.translate(-.17,0,0);g.rotateY(-PI/2);flag=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,side:2,roughness:.8}));flag.position.set(.06,topY+.92,rz-.26);flag.userData.b=g.attributes.position.array.slice();frame.add(flag)}
  // roda
  const rw=wheel(b,cfg,true,M),fw=wheel(b,cfg,false,M);rw.position.copy(RA);frame.add(rw);fw.position.copy(fa);fork.add(fw);
  // engkol + pedal
  const crank=new THREE.Group();crank.position.copy(BB);frame.add(crank);const q=new Kit(),cl=b.cl||(st=='bmx'?.155:.165);if(GL)pasang(crank,'crank',M);else{
  if(b.chain!='case'){q.tor('chainm',cr-.004,.004,cx,0,0,0,PI/2,0,6,40);for(let i=0;i<36;i++){const a=i/36*2*PI;q.at('chainm',new THREE.BoxGeometry(.003,.012,.006),cx,Math.cos(a)*(cr+.002),Math.sin(a)*(cr+.002),a)}for(let i=0;i<5;i++){const a=i/5*2*PI;q.tube('velg',V(cx,0,0),V(cx,Math.cos(a)*cr,Math.sin(a)*cr),.009,.006,8)}}
  for(const s of[1,-1]){const x=s*(s<0?.098:.07);q.tube(st=='dh'||st=='dj'||st=='bmx'?'black':'chrome',V(x,0,0),V(x+s*.008,s*-cl,0),.0125,.0085,10);q.cyl('chrome',.017,.02,x,0,0,0,0,PI/2,14)}
  q.tube('chrome',V(-.1,0,0),V(.075,0,0),.009);q.group(M,{parent:crank})}
  const pedals=[1,-1].map(s=>{const p=new THREE.Group(),n=new Kit();if(GL){pasang(p,s>0?'pedL':'pedR',M);p.position.set(0,s*-cl,0);p.userData.x=.14;crank.add(p);return p}n.tube('chrome',V(0,0,0),V(s*.1,0,0),.005);
    if(st=='dh'||st=='dj'||st=='bmx'){n.rbox('velg',.095,.016,.09,.008,s*.06,0,0);for(const a of[-1,1])for(const c of[-1,1])n.cyl('chrome',.002,.024,s*.06+a*.036,0,c*.034,0,0,0,5)}
    else{for(const z of[-1,1]){n.rbox('rubber',.086,.022,.024,.006,s*.058,0,z*.027)}n.box('chrome',.004,.02,.075,s*.014,0,0);n.box('chrome',.004,.02,.075,s*.102,0,0)}
    n.group(M,{parent:p});p.position.set(s*(s<0?.106:.078),s*-cl,0);crank.add(p);return p});
  if(cfg.pedal!='asli'&&cfg.pedal)pedals.forEach((p,i)=>{const s=i?-1:1,n=new Kit(),X=GL?s*.03:s*.058;if(cfg.pedal=='duri'){n.rbox('black',.1,.02,.1,.008,X,0,0);for(const a of[-1,0,1])for(const q of[-1,1])n.cyl('chrome',.003,.036,X+a*.034,0,q*.038,0,0,0,5)}
    if(cfg.pedal=='bintang'){const P=[];for(let j=0;j<10;j++){const a=j/10*2*PI,r=j%2?.03:.066;P.push([Math.cos(a)*r,Math.sin(a)*r])}n.ext('emas',P,.018,.003,X,0,0,PI/2)}
    if(cfg.pedal=='sandal'){n.add('biru',param((u,v)=>{const a=v*2*PI;return V(X+Math.cos(a)*u*(.044+.008*Math.sin(a)),.014,Math.sin(a)*u*.1)},4,24));n.add('white',param((u,v)=>{const a=v*2*PI;return V(X+Math.cos(a)*(.044+.008*Math.sin(a)),.014-u*.02,Math.sin(a)*.1)},1,24));for(const q of[-1,1])n.curve('biru',[V(X,.016,.06),V(X+q*.026,.04,.02),V(X+q*.042,.016,-.02)],.005,10,6)}n.group(M,{parent:p})});
  // neon kolong
  let neon;if(cfg.neonOn){const m=new THREE.MeshBasicMaterial({color:cfg.neon,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,map:glowTex()});neon=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2.6),m);neon.rotation.x=-PI/2;neon.position.y=.025;neon.renderOrder=2;root.add(neon);
    const n=new Kit();n.tube('n',lerp(HB,BB,.12).add(V(0,-tr*1.5,.012)),lerp(HB,BB,.88).add(V(0,-tr*1.5,0)),.005);n.group({n:new THREE.MeshBasicMaterial({color:cfg.neon})},{parent:frame,shadow:false})}
  // kerucut cahaya lampu
  const cone=new THREE.Mesh(coneGeo(),new THREE.MeshBasicMaterial({color:cfg.lampu=='led'?0xdff1ff:0xffe2a0,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:2,vertexColors:true}));cone.position.copy(lampPos).add(V(0,0,.05));cone.rotation.x=-tilt+.09;fork.add(cone);cone.visible=false;
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:cfg.lampu=='led'?0xe5f4ff:0xffdc90,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));halo.scale.setScalar(.55);halo.position.copy(lampPos).add(V(0,0,.07));halo.visible=false;fork.add(halo);
  const hipSeat=V(0,SP.y+seatUp,SP.z+(cfg.sadel=='kursi'?-.02:-.01));
  return{root,frame,steer,fork,rw,fw,crank,pedals,grips,cl,BB,RA,FA,hipSeat,flames,M,lampPos,cone,halo,flag,neon,b,cfg,topY,gerakA,
    light(on){M.lampuDepan.emissiveIntensity=on?4:.2;M.lampuBelakang.emissiveIntensity=on?3:.35;cone.visible=halo.visible=on},
    dispose(){const keep=new Set([...Object.values(S),...Object.values(warna())]);root.traverse(o=>{if(o.isMesh){o.geometry!==_cg&&!o.geometry.userData.tetap&&o.geometry.dispose();if(!keep.has(o.material))o.material.dispose()}})}};
}
let _g,_cg;
export function glowTex(){if(_g)return _g;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);_g=new THREE.CanvasTexture(c);return _g}
function coneGeo(){if(_cg)return _cg;const g=param((u,v)=>{const a=v*2*PI,r=.04+u*1.5;return V(Math.cos(a)*r,Math.sin(a)*r*.8,u*7)},8,24),c=[];for(let i=0;i<=8;i++)for(let j=0;j<=24;j++){const f=(1-i/8)**2;c.push(f,f,f)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return _cg=g}
