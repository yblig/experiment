// logika host: satu-satunya yang ngubah S
import{CH,LINES}from'./chars.js';import{PR,KAT}from'./products.js';import{SEC,secFor,front,path,POS}from'./world.js';import{dur}from'./audio.js';
export const G={S:null,ev:()=>{},pl:{}};let tm=[],uid=1,R=Math.random;
const pick=a=>a[R()*a.length|0],shuf=a=>{for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const after=(t,f)=>tm.push({t,f}),ev=(e,o={})=>G.ev({e,...o});
export const chr=id=>CH.find(c=>c.id==id);
const ANOM=['senyum','hitam','leher','twist','blank','gigi','abu','putar','lean','robek'];
const BUL=['JAN','FEB','MAR','APR','MEI','JUN','JUL','AGU','SEP','OKT','NOV','DES'];
export function newShift(n,total=0){tm=[];const N=Math.min(12,4+n),cs=shuf([...CH]),k=Math.max(2,Math.min(N-2,Math.round(N*(.34+R()*.16+n*.012))));let q=cs.slice(0,N).map(c=>({ch:c.id,an:null,mask:!!c.mask||(c.hair.t!='helm'&&!c.must&&R()<.13)}));
 const bad=n==1?[1,3]:shuf([...Array(N).keys()]).slice(0,k);if(n==1){q=q.filter(x=>!['rina','bejo'].includes(x.ch));q.unshift({ch:'rina',an:null,mask:true});q.unshift({ch:'bejo',an:null,mask:false});q.length=N}
 bad.forEach((i,j)=>{const x=q[i],kind=n==1?(i==1?'robek':'senyum'):pick(ANOM),c=n>6?.42:n>3?.55:.75;if(kind=='robek')x.mask=true;x.an={k:kind,ktp:R()<c?pick(['nama','lahir','foto','exp']):0,sh:R()<.3?1:0,cam:R()<.25?1:0,jari:R()<.25?1:0,seram:R()<(n==1?1:n>6?.45:.7)?1:0};if(n==1)x.an.ktp=i==3?'lahir':0});
 const st=SEC.map(s=>R()<.08+n*.014?R()*2|0:3+(R()*2|0));G.S={shift:n,total,phase:'buka',N,done:0,clock:0,q,npc:[],stock:st,fall:[],uang:0,nyawa:3,komplain:0,benar:0,salah:0,cart:null,lock:0,lamp:1,mati:0,next:n==1?17:7,isi:0,t:0,tema:G.tema||0,smp:[{id:uid++,x:-1.35,z:3.2}],std:0,sr:2.6,tong:0,_js:n==1?55:32,_mcb:0,_st:20};
 for(let i=0;i<2+n/3;i++)jatuh();if(n==1){after(2,()=>ev('tel'));after(4,()=>{ev('bos',{k:'b1'});after(dur('b1')+.5,()=>{ev('bos',{k:'b2'});after(dur('b2')+.5,()=>ev('bos',{k:'b3'}))})})}else if(n>=4&&n%2==0){after(2,()=>ev('tel'));after(4,()=>ev('bos',{k:'b7'}))}return G.S}
const SPOT=[[1.45,3.75],[4.9,3.4],[.45,-3.3],[4.2,-2.2],[-2.45,-3.3],[5.3,-4.95],[1.1,-5.2],[4.6,5.6],[-2.5,.95],[5,2.6]];export{SPOT};
const lihat=(x,z,c=.55)=>Object.values(G.pl).some(p=>{if(!p)return false;const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);return d<1.4||(-Math.sin(p.ry)*dx-Math.cos(p.ry)*dz)/d>c});
const zona=p=>p.z<-4.55?'gudang':p.z>4.6?'luar':p.x<-1.7&&p.z>2.7?'kasir':'toko';
function kaget(){const S=G.S,ids=Object.keys(G.pl).filter(k=>G.pl[k]);if(!ids.length)return;const id=pick(ids),p=G.pl[id],z=zona(p),o=[];if(S.phase=='tutup'&&S.lock)o.push('gedor');if(z=='gudang')o.push('dus','tikuslari');if(z=='toko')o.push('kucing','kucing','balon','tikuslari');if(z=='kasir')o.push('rt','telp','balon');if(z=='luar')o.push('mobil','mobil');if(S.shift>1&&!S._mcb&&S.lamp&&z!='luar')o.push('mcb');if(!o.length)return;const k=pick(o.filter(x=>x!=S._lk).length?o.filter(x=>x!=S._lk):o);S._lk=k;if(k=='mcb'){S._mcb=1;S.mati=1;ev('mcb');return}ev('kaget',{k,id,x:p.x,z:p.z,ry:p.ry})}
function jatuh(){const S=G.S,s=pick(SEC.filter(s=>s.type=='rak')),[x,z]=front(s,.55+R()*.5);S.fall.push({id:uid++,p:pick(s.tiers),x:x+(R()-.5)*.5,z:z+(R()-.5)*.5,r:R()*6.3})}
function spawn(){const S=G.S,q=S.q.shift(),c=chr(q.ch),n={u:uid++,...q,items:c.items.slice(0,1+(R()*c.items.length|0)),got:[],st:'belanja',x:POS.luar[0]+(R()-.5),z:POS.luar[1],ry:Math.PI,sp:0,rev:0,_w:0,tm:0,m:0,ktp:0,_seen:0,_un:0};S.npc.push(n);goItem(n);after(3.2,()=>ev('snd',{n:'bell',p:[3,2,4.4]}))}
function goto(n,x,z){n._p=path(n.x,n.z,x,z)}
function goItem(n){const S=G.S,p=n.items[n.got.length+(n._skip||0)];if(!p){if(!n.got.length){n.st='pergi';S.komplain++;S.done++;ev('msg',{t:chr(n.ch).nama+' pergi, barangnya habis',b:1});goto(n,...POS.luar);cek();return}n.st='antri';n._p=null;return}const L=secFor(p),A=L.filter(s=>S.stock[s.id]>0),s=pick(A.length?A:L);n._s=s.id;goto(n,...front(s))}
const lineBusy=n=>n.busy>0;
function sayN(n,k,seram){n.talk=dur(k);n.busy=dur(k)+.3;ev('say',{k:k,u:n.u,s:seram?1:0})}
function serang(n,why){const S=G.S;if(n.st=='serang')return;n.st='serang';n.sp=0;S.cart=null;S.nyawa--;S.salah++;ev('scare',{u:n.u,ch:n.ch,mask:n.mask,why});after(1.6,()=>{S.npc=S.npc.filter(x=>x!=n);S.done++;if(S.nyawa<=0){S.phase='mati';S.why=why}cek()})}
function cek(){const S=G.S;if(S.phase!='buka')return;if(S.komplain>=3){S.phase='mati';S.why='Tiga komplain. Kamu dipecat lewat chat.';return}}
function tutup(){const S=G.S;S.phase='tutup';S.clock=360;ev('tel');for(let i=0;i<3+S.shift*.7;i++)jatuh();after(1.8,()=>{const bad=S.salah+S.komplain>=3;ev('bos',{k:bad?'b6':'b4'});after(dur(bad?'b6':'b4')+.5,()=>ev('bos',{k:'b5'}))})}
export const kosong=S=>S.stock.filter(x=>x<=1).length;
export function tick(dt){const S=G.S;if(!S||!['buka','tutup'].includes(S.phase))return;S.t+=dt;for(let i=tm.length-1;i>=0;i--){tm[i].t-=dt;if(tm[i].t<=0){const f=tm[i].f;tm.splice(i,1);f()}}
 if(S.phase=='buka'){S.next-=dt;const act=S.npc.filter(n=>!['pergi','lenyap'].includes(n.st)).length;if(S.q.length&&S.next<=0&&act<(S.shift>4?3:2)){spawn();S.next=Math.max(9,24-S.shift*1.4)+R()*8}else if(S.q.length&&!act&&S.next>5)S.next=5;
  const tg=Math.min(355,360*(S.done+Math.min(.8,S.t/45%1*.5))/S.N);if(S.clock<tg)S.clock=Math.min(tg,S.clock+dt*(1.2+(tg-S.clock)*.05));if(!S.q.length&&!S.npc.length)tutup();
  const bg=1+Math.floor(S.done/3);if((S._bg||1)<bg&&S.q.length){S._bg=bg;S.smp.push({id:uid++,x:-1.35+(bg%2)*.45,z:3.2+(bg%3)*.25})}S._j=(S._j||30)-dt;if(S._j<0){S._j=26+R()*30;if(S.fall.length<4){jatuh();const f=S.fall.at(-1);ev('snd',{n:'box',p:[f.x,.2,f.z],v:1.3})}}}
 for(const n of[...S.npc]){n.talk=Math.max(0,(n.talk||0)-dt);n.busy=Math.max(0,(n.busy||0)-dt);n.tm+=dt;n.buka=Math.max(0,(n.buka||0)-dt);move(n,dt);
  if(n.st=='belanja'&&!n._p?.length){const s=SEC[n._s];n.ry=s.ry+Math.PI;n._w+=dt;n.ambil=n._w>.6&&n._w<1.7?1:0;if(n._w>1.9){n._w=0;const p=n.items[n.got.length+(n._skip||0)];if(S.stock[s.id]>0){if(R()<.5)S.stock[s.id]--;n.got.push(p);ev('snd',{n:'plastic',p:[s.x,1,s.z]})}else{n._skip=(n._skip||0)+1;S.stock[s.id]=0;ev('msg',{t:PR[p].nama+' habis di rak'})}goItem(n)}}
  if(n.st=='antri'){const Q=S.npc.filter(x=>['antri','kasir'].includes(x.st)).sort((a,b)=>(a._q??=S.t)-(b._q??=S.t)),i=Q.indexOf(n);const at=i==0?POS.kasir:[-3.4+i*1.0,1.2-(i%2)*.1];if(n._qi!=i){n._qi=i;goto(n,...at)}if(!n._p?.length){n.ry=0;if(i==0&&!S.cart){n.st='kasir';n.x=POS.kasir[0];n.z=POS.kasir[1];n.tm=0;S.cart={u:n.u,it:n.got.map(p=>({p,ok:0})),pay:null};ev('snd',{n:'plastic',p:[-3.4,1,2.3]});after(.4,()=>n.st=='kasir'&&sayN(n,n.ch+'_a'))}}}
  if(n.st=='kasir'){if(n.an){n._e??=16+R()*14;if(n.tm>n._e&&n.an.seram&&!n._se&&!lineBusy(n)&&!S._pb){n._se=1;sayN(n,n.ch+'_e',1)}if(n.tm>95&&!lineBusy(n))serang(n,'Kamu nyuekin dia kelamaan. Dia gak suka dicuekin.')}else if(n.tm>120){n.st='pergi';S.cart=null;S.komplain++;S.done++;ev('msg',{t:chr(n.ch).nama+' ngambek, kelamaan nunggu',b:1});goto(n,...POS.luar);cek()}}
  if(n.st=='pergi'&&!n._p?.length)S.npc=S.npc.filter(x=>x!=n);
  // ngintip: berubah kalau gak ada yang lihat
  if(n.an&&n.z<4.2&&!['lenyap','serang'].includes(n.st)){let seen=false;for(const k in G.pl){const p=G.pl[k];if(!p)continue;const dx=n.x-p.x,dz=n.z-p.z,d=Math.hypot(dx,dz);const f=[-Math.sin(p.ry),-Math.cos(p.ry)];if(d<13&&(dx*f[0]+dz*f[1])/d>(d<2.4?.7:.8)&&Math.abs(p.rx||0)<.95)seen=true}
   if(seen){n._un=0;n._seen+=dt;if(n.rev&&n._seen>Math.max(.28,.75-S.shift*.045)){n.rev=0;n.tutup=.5}}else{n._seen=0;n._un+=dt;if(!n.rev&&n._un>.7+R()*.5&&!n._no){n.rev=1;ev('snd',{n:'cloth',p:[n.x,1.5,n.z],v:.35})}}}
  n.tutup=Math.max(0,(n.tutup||0)-dt);if(n.st=='lenyap'){n.sp=0;n.rev=1;if(n.tm>1.3)S.npc=S.npc.filter(x=>x!=n)}}
 S._js-=dt;if(S._js<0){S._js=34+R()*36;kaget()}S._st-=dt;if(S._st<0){const q=SPOT[S.std],ls=SPOT.map((_,i)=>i).filter(i=>i!=S.std&&!(S.lock&&SPOT[i][1]>4.4)&&!lihat(...SPOT[i],.45));if(!lihat(...q)&&ls.length){S.std=pick(ls);const a=SPOT[S.std],p=Object.values(G.pl).filter(Boolean).sort((m,n)=>Math.hypot(m.x-a[0],m.z-a[1])-Math.hypot(n.x-a[0],n.z-a[1]))[0];S.sr=p?Math.atan2(p.x-a[0],p.z-a[1]):0;S._st=Math.max(14,38-S.shift*2)+R()*12}else S._st=1}}
function move(n,dt){const p=n._p;if(!p||!p.length){n.sp=Math.max(0,n.sp-dt*4);return}const[tx,tz]=p[0],dx=tx-n.x,dz=tz-n.z,d=Math.hypot(dx,dz),v=(n._lari?2.6:1.15-chr(n.ch).age*.4);if(d<.09){p.shift();return}n.sp=Math.min(v,n.sp+dt*3);const s=Math.min(d,n.sp*dt);n.x+=dx/d*s;n.z+=dz/d*s;const a=Math.atan2(dx,dz);let q=a-n.ry;q=Math.atan2(Math.sin(q),Math.cos(q));n.ry+=q*Math.min(1,dt*7)}
export function act(id,t,a={}){const S=G.S;if(!S)return;const n=S.cart&&S.npc.find(x=>x.u==S.cart.u),pl=G.pl[id];
 if(t=='tanya'&&n&&n.st=='kasir'&&!lineBusy(n)&&!S._pb){const K={dari:'k5',nama:'k6',ktp:'k3',muka:'k4',pulsa:'k2'}[a.k];if(!K)return;S._pb=1;const D=dur(K);ev('say',{k:K,pl:id});after(D+.25,()=>{S._pb=0;if(n.st!='kasir')return;const h=n.ch+'_';
   if(a.k=='dari')sayN(n,h+'b');if(a.k=='nama')sayN(n,h+'c');if(a.k=='ktp'){n.ktp=1;ev('ktp',{u:n.u});ev('snd',{n:'paper',p:[-3.4,1,2]})}
   if(a.k=='muka'){if(n.an&&n.an.k=='robek'){sayN(n,h+'e',1);n._se=1}else{sayN(n,h+'d');after(dur(h+'d')*.4,()=>{n.buka=3.2;ev('snd',{n:'cloth',p:[n.x,1.6,n.z]})})}}
   if(a.k=='pulsa'){if(n.an&&n.an.seram&&(!n._se||R()<.5)){n._se=1;sayN(n,h+'e',1)}else{ev('sub',{t:'(geleng kepala)',w:chr(n.ch).nama});n.geleng=1.2;after(1.2,()=>n.geleng=0)}}})}
 if(t=='scan'&&S.cart&&!S.cart.pay){const i=S.cart.it[a.i];if(i&&!i.ok){i.ok=1;ev('snd',{n:'beep',p:[-2.6,1.1,2.4],v:.6});if(S.cart.it.every(q=>q.ok)){const T=S.cart.it.reduce((s,q)=>s+PR[q.p].harga,0),u=[20000,50000,100000].filter(x=>x>T),b=R()<.6?u[0]:pick(u),k=b-T,o=new Set([k]);while(o.size<3){const f=k+pick([-5000,-2000,-1000,-500,500,1000,2000,5000,10000]);if(f>0)o.add(f)}S.cart.pay={T,b,o:shuf([...o])};ev('snd',{n:'register',p:[-2.35,1.1,2.4]})}}}
 if(t=='bayar'&&n&&S.cart.pay&&n.st=='kasir'){const P=S.cart.pay,ok=a.v==P.b-P.T;if(n.an){serang(n,'Kamu ngasih kembalian ke yang bukan orang.');return}ev('snd',{n:'coins',p:[-3,1,2.3]});if(ok){S.uang+=8000+P.T*.1;S.benar++}else{S.uang-=Math.min(15000,Math.abs(a.v-(P.b-P.T))+2000);ev('msg',{t:'Kembaliannya salah, gaji dipotong',b:1})}ev('say',{k:'k7',pl:id});S.cart=null;S.done++;n.st='pergi';goto(n,...POS.luar)}
 if(t=='usir'&&n&&n.st=='kasir'){ev('say',{k:'k8',pl:id});ev('usir');if(n.an){n.st='lenyap';n.tm=0;S.benar++;S.uang+=20000;ev('lenyap',{u:n.u});ev('msg',{t:'Bener, itu bukan orang. +Rp20.000'})}else{S.komplain++;S.salah++;S.uang-=20000;n.st='pergi';n._lari=1;goto(n,...POS.luar);ev('msg',{t:'Itu orang beneran bego. Komplain +1',b:1})}S.cart=null;S.done++;cek()}
 if(t=='isi'&&S.stock[a.s]<4){S.stock[a.s]=4;S.isi++;S.uang+=2500;ev('snd',{n:'box',p:[SEC[a.s].x,1,SEC[a.s].z]})}
 if(t=='ambil'&&S.stock[a.s]>0){}
 if(t=='pungut'){const f=S.fall.findIndex(x=>x.id==a.f);if(f>=0){S.fall.splice(f,1);ev('snd',{n:'plastic',p:[pl?.x||0,.5,pl?.z||0]})}}
 if(t=='rapi'){S.uang+=1000;ev('snd',{n:'plastic',p:[SEC[a.s].x,1,SEC[a.s].z]})}
 if(t=='buang'){S.fall.push({id:uid++,p:a.p,x:a.x,z:a.z,r:R()*6})}
 if(t=='smp'){const f=S.smp.findIndex(x=>x.id==a.f);if(f>=0){S.smp.splice(f,1);ev('snd',{n:'plastic',p:[pl?.x||0,.5,pl?.z||0],v:1.3})}}
 if(t=='smpT')S.smp.push({id:uid++,x:+a.x||0,z:+a.z||0});
 if(t=='tong'){S.tong++;S.uang+=4000;ev('tong',{id,r:S.tong==1||R()<.5?(S.tong>1&&R()<.4?'kucing':'tikus'):''})}
 if(t=='mcb'&&S.mati){S.mati=0;ev('snd',{n:'switch',p:[5.8,1.8,-7],v:1.8});ev('msg',{t:'Listrik nyala lagi'})}
 if(t=='minum'&&['kopi','petir'].includes(a.p)){S.uang-=PR[a.p].harga;ev('snd',{n:'drip',p:[pl?.x||0,1.4,pl?.z||0]})}
 if(S.phase=='tutup'){if(t=='kunci'&&!S.lock){if(S.smp.length||Object.values(G.pl).some(p=>p?.c?.t=='smp')){ev('msg',{t:'Sampahnya buang dulu ke tong depan',b:1});return}S.lock=1;ev('snd',{n:'ratchet',p:[3,1.5,4.3],v:1.4});ev('roll')}
  if(t=='lampu'&&S.lock){if(beres(S)){S.lamp=0;S._js=5;ev('snd',{n:'switch',p:[5.9,1.4,-3.9],v:1.6});ev('snd',{n:'pdown'})}else ev('msg',{t:'Rapiin dulu bro baru matiin lampu',b:1})}
  if(t=='pulang'&&!S.lamp){S.phase='rekap';S.gaji=100000+S.uang+(S.salah+S.komplain==0?50000:0);S.total+=S.gaji;ev('snd',{n:'lock'});if(S.shift>=10)after(0,()=>{});}}
 if(t=='lanjut'&&S.phase=='rekap'&&S.shift<10)newShift(S.shift+1,S.total);if(t=='ulang'&&S.phase=='mati')newShift(S.shift,S.total)}
export const beres=S=>S.fall.length==0&&S.stock.every(x=>x>0)&&!Object.values(G.pl).some(p=>p?.c?.t=='prod');
export function ktpData(n){const c=chr(n.ch),k=n.an?.ktp,o={nama:c.nama,lahir:c.lahir,foto:n.ch,exp:'SEUMUR HIDUP',no:'KDP-'+(1000+CH.indexOf(c)*373)};const al=CH.filter(x=>x.g==c.g&&x.id!=c.id&&x.hair.t!=c.hair.t),alt=al[(n.u*3)%al.length];if(k=='nama')o.nama=alt.nama;if(k=='foto')o.foto=alt.id;if(k=='lahir')o.lahir=['31-02-1890','00-13-2031','12-08-1797','30-02-1985'][n.u%4];if(k=='exp')o.exp='MENINGGAL 2009';const[d,m,y]=o.lahir.split('-');o.lahir=d+' '+(BUL[m-1]||'???')+' '+y;return o}
