{
const $=i=>document.getElementById(i),cv=$('cv'),cx=cv.getContext('2d');
const diam=matchMedia('(prefers-reduced-motion:reduce)').matches;
const tidur=ms=>new Promise(r=>setTimeout(r,ms*(window.CEPAT||1)));
// ---------------------------------------------------------------- suara
let ac=null,induk,gMus,gVo,ana,td,suaraOn=true;const buf={},raw={},jalanLoop={};
// semua suara digabung di suara.mp3; ini posisi tiap potongannya [mulai, panjang] dalam byte
const POTONG={"boing":[0,9762],"chat":[9762,7881],"d1":[17643,29511],"d10":[47154,16345],"d11":[63499,21987],"d12":[85486,24182],"d13":[109668,16972],"d14":[126640,17285],"d15":[143925,28884],"d16":[172809,23555],"d2":[196364,31391],"d3":[227755,21987],"d4":[249742,19793],"d5":[269535,27003],"d6":[296538,23555],"d7":[320093,32645],"d8":[352738,19793],"d9":[372531,25436],"geser":[397967,6627],"hujan":[404594,253118],"jam":[657712,48946],"k1":[706658,45811],"k2":[752469,19480],"kain":[771949,6941],"kertas":[778890,6000],"kirim":[784890,7881],"klik":[792771,1925],"langkah":[794696,3493],"langkah2":[798189,3493],"listrik":[801682,26063],"lofi":[827745,189797],"malam":[1017542,192828],"meow":[1210370,14151],"meow2":[1224521,17599],"meow3":[1242120,16345],"misteri":[1258465,840821],"petir":[2099286,84681],"pintu":[2183967,24809],"pohon":[2208776,83741],"purr":[2292517,72769],"r1":[2365286,34840],"r10":[2400126,23555],"r11":[2423681,19480],"r12":[2443161,31705],"r13":[2474866,25749],"r2":[2500615,23868],"r3":[2524483,13837],"r4":[2538320,18226],"r5":[2556546,17285],"r6":[2573831,27943],"r7":[2601774,27316],"r8":[2629090,33899],"r9":[2662989,34840],"retak":[2697829,9449],"senter":[2707278,3179],"ting":[2710457,27316],"wus":[2737773,4120]};
async function muat(){for(let c=0;c<3;c++){try{const r=await fetch('suara.mp3');if(!r.ok)throw 0;const total=2741893,rd=r.body.getReader(),isi=new Uint8Array(total);let n=0;for(;;){const{done,value}=await rd.read();if(done)break;isi.set(value,n);n+=value.length;$('mulai').textContent='memuat '+Math.round(n/total*100)+'%'}for(const k in POTONG){const[a,p]=POTONG[k];raw[k]=isi.slice(a,a+p).buffer}return}catch(e){await new Promise(r=>setTimeout(r,500))}}}
async function nyalain(){if(ac){ac.resume();return}try{ac=new (window.AudioContext||window.webkitAudioContext)();ac.resume();induk=ac.createGain();const cp=ac.createDynamicsCompressor();cp.threshold.value=-10;cp.ratio.value=4;induk.connect(cp);cp.connect(ac.destination);gMus=ac.createGain();gMus.connect(induk);gVo=ac.createGain();gVo.gain.value=1.25;ana=ac.createAnalyser();ana.fftSize=512;td=new Float32Array(512);gVo.connect(ana);ana.connect(induk);
 await Promise.all(Object.keys(raw).map(k=>new Promise(r=>ac.decodeAudioData(raw[k].slice(0),b=>{buf[k]=b;r()},()=>r()))));induk.gain.value=suaraOn?1:0}catch(e){ac=null}}
function bunyi(k,v=.6,o={}){if(!ac||!buf[k])return null;const s=ac.createBufferSource(),q=ac.createGain();s.buffer=buf[k];s.playbackRate.value=o.r||1;q.gain.value=v;s.connect(q);if(ac.createStereoPanner&&o.pan){const p=ac.createStereoPanner();p.pan.value=o.pan;q.connect(p);p.connect(o.ke||induk)}else q.connect(o.ke||induk);s.start(ac.currentTime+(o.d||0));return{s,q}}
function putar(k,v,ke=null){if(!ac||!buf[k])return;if(jalanLoop[k]){jalanLoop[k].q.gain.setTargetAtTime(v,ac.currentTime,.5);return}const n=bunyi(k,0,{ke:ke||(k=='lofi'||k=='misteri'?gMus:induk)});if(!n)return;n.s.loop=true;n.q.gain.setTargetAtTime(v,ac.currentTime,.6);jalanLoop[k]=n}
function stop(k,t=.6){const n=jalanLoop[k];if(!n)return;delete jalanLoop[k];n.q.gain.setTargetAtTime(0,ac.currentTime,t/3);try{n.s.stop(ac.currentTime+t*2)}catch(e){}}
function hening(){Object.keys(jalanLoop).forEach(k=>stop(k,.4))}
let vo=null;
function ngomong(k){diamVo();if(!ac||!buf[k])return Promise.resolve(0);gMus.gain.setTargetAtTime(.45,ac.currentTime,.12);const s=ac.createBufferSource();s.buffer=buf[k];s.connect(gVo);s.start();const v={s};vo=v;v.p=new Promise(r=>{s.onended=()=>{if(vo==v){vo=null;gMus.gain.setTargetAtTime(1,ac.currentTime,.4)}r()}});return v.p}
function diamVo(){if(vo){try{vo.s.stop()}catch(e){}vo=null;gMus&&gMus.gain.setTargetAtTime(1,ac.currentTime,.4)}}
function kenceng(){if(!vo||!ana)return 0;ana.getFloatTimeDomainData(td);let s=0;for(const a of td)s+=a*a;return Math.sqrt(s/td.length)}
// ---------------------------------------------------------------- gambar yang disimpan (3 versi garis biar goyang)
const simpan=new Map();
function dariSimpan(k,w,h,ox,oy,fn,stiker){let c=simpan.get(k);if(c){simpan.delete(k);simpan.set(k,c);return c}
 const a=document.createElement('canvas');a.width=w;a.height=h;const lama=g;g=a.getContext('2d');g.translate(ox,oy);fn();c=a;
 if(stiker){c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');for(let i=0;i<20;i++)q.drawImage(a,Math.cos(i/20*TAU)*stiker,Math.sin(i/20*TAU)*stiker);q.globalCompositeOperation='source-in';q.fillStyle=WH;q.fillRect(0,0,w,h);q.globalCompositeOperation='source-over';q.drawImage(a,0,0)}
 g=lama;simpan.set(k,c);if(simpan.size>64)simpan.delete(simpan.keys().next().value);return c}
const latar={
 judul:()=>ruang({judul:1}),ruang:()=>ruang({}),gelap:()=>{ruang({mati:1,jamMati:1});jejak();kalung(905,640)},pagi:()=>ruang({pagi:1,lakban:1,miring:1}),
 pintu:()=>pintu({}),pintuBuka:()=>pintu({buka:1}),
 foto:()=>{g.fillStyle='#6b3f2c';g.fillRect(0,0,1600,900);soft(800,400,800,'#a8693f',.9);for(let i=0;i<9;i++)lin([[-10,60+i*104],[800,54+i*104],[1610,62+i*104]],4,'#4a281c',0,.6)},
 rumah:()=>{langitMalam();fil([[-10,640],[1610,640],[1610,910],[-10,910]],'#77739c');rumah(960,{pohon:1,gelap:1,pintu:1});malamKelabu(.4)},
 ambruk:()=>{langitMalam();fil([[-10,640],[1610,640],[1610,910],[-10,910]],'#77739c');rumah(960,{tumbang:1,gelap:1,pintu:1});malamKelabu(.4)},
 langit:()=>{langitMalam();malamKelabu(.35)}};
// ---------------------------------------------------------------- keadaan adegan
let S={bg:'ruang',d:null,r:null,kucing:{pose:'loaf',x:800,y:540,eyes:'merem',s:1},gelap:0,senter:null,foto:null,jalan:null,zoom:1,zx:800,zy:450,gmr:0,putih:0,hitam:0,siapa:null,seru:null};
const anim=[];
function ke(o,k,v,ms){if(diam)ms=Math.min(ms,1);return new Promise(r=>anim.push({o,k,a:o[k],b:v,t0:performance.now(),ms:ms*(window.CEPAT||1)+1,r}))}
let kedip={d:0,r:0},tKedip={d:1500,r:2600};
function bust(w,A,t,bo){const mulut=S.siapa==w&&vo?(q=>q>.085?2:q>.018?1:0)(kenceng()):0,bl=t<kedip[w]+130&&t>=kedip[w];
 const F=w=='d'?dito:rara,k=[w,A.face,A.prop||'',mulut,bl?1:0,bo].join();seedB=bo;
 const c=dariSimpan(k,720,860,360,290,()=>F({face:A.face,prop:A.prop,talk:mulut,blink:bl}),9);
 const s=A.s||1,n=S.siapa==w?1:0;A.h=(A.h||0)+(n-(A.h||0))*.16;const y=A.y+Math.sin(t/900+(w=='d'?0:2))*3-A.h*9;
 cx.save();cx.translate(A.x,y);cx.scale(s,s);cx.drawImage(c,-360,-290);cx.restore()}
function gambarKucing(K,t,bo){const kd=K.pose=='loaf'?Math.round(Math.sin(t/700)*1.4):0,o={pose:K.pose,eyes:K.eyes,glow:K.glow,ngomong:K.ngomong&&vo&&kenceng()>.02,hp:K.hp,nengok:K.nengok,ph:K.pose=='jalan'?(K.lari?Math.floor(t/55)%8*.785:K.gerak?Math.floor(t/95)%8*.785:.4):0,br:kd};
 const c=dariSimpan('c'+JSON.stringify(o)+bo,500,440,240,240,()=>{seedB=bo;cat(o)},7);cx.save();cx.translate(K.x,K.y);cx.scale((K.flip?-1:1)*K.s,K.s);cx.drawImage(c,-240,-240);cx.restore()}
const gelapC=document.createElement('canvas');gelapC.width=800;gelapC.height=450;const gx=gelapC.getContext('2d');
let bEf=0;
function gambar(now){requestAnimationFrame(gambar);const t=now;
 for(let i=anim.length;i--;){const a=anim[i],p=Math.min(1,(t-a.t0)/a.ms),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;a.o[a.k]=a.a+(a.b-a.a)*e;if(p>=1){anim.splice(i,1);a.r()}}
 for(const w of['d','r'])if(t>tKedip[w]){kedip[w]=t;tKedip[w]=t+1800+Math.random()*3200}
 const bo=diam?0:Math.floor(t/210)%3;cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=1;
 const gm=diam?0:S.gmr,sx=gm*Math.sin(t*.09),sy=gm*Math.cos(t*.117);
 cx.translate(S.zx+sx,S.zy+sy);cx.scale(S.zoom,S.zoom);cx.translate(-S.zx,-S.zy);
 if(S.jalan)gambarJalan(t,bo);else{
  cx.drawImage(dariSimpan('bg'+S.bg+bo,1600,900,0,0,()=>{seedB=bo;latar[S.bg]()}),0,0);
  if(S.foto)gambarFoto(t,bo);
  if(S.kucing)gambarKucing(S.kucing,t,bo);
  if(S.seru)S.seru(t,bo);
  if(S.gelap>.01){gx.globalCompositeOperation='source-over';gx.clearRect(0,0,800,450);gx.fillStyle=`rgba(20,16,48,${S.gelap})`;gx.fillRect(0,0,800,450);if(S.senter){const x=S.senter.x/2,y=S.senter.y/2,r=S.senter.r/2*(1+.012*Math.sin(t/80));gx.globalCompositeOperation='destination-out';const m=gx.createRadialGradient(x,y,r*.25,x,y,r);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.72,'rgba(0,0,0,.92)');m.addColorStop(1,'rgba(0,0,0,0)');gx.fillStyle=m;gx.beginPath();gx.arc(x,y,r,0,TAU);gx.fill()}
   cx.drawImage(gelapC,0,0,1600,900);if(S.senter){const m=cx.createRadialGradient(S.senter.x,S.senter.y,10,S.senter.x,S.senter.y,S.senter.r);m.addColorStop(0,'rgba(255,214,120,.26)');m.addColorStop(1,'rgba(255,190,90,0)');cx.fillStyle=m;cx.fillRect(0,0,1600,900);kilau(t)}
   if(S.kucing&&S.kucing.mataGelap){g=cx;seedB=bo;for(const s of[-1,1]){soft(S.kucing.x+s*27,S.kucing.y-84,60,'#ffe36b',.8);fil(ell(S.kucing.x+s*27,S.kucing.y-84,14,13),'#fff27a');fil(ell(S.kucing.x+s*27,S.kucing.y-84,4,11),'#241318')}}}
  if(S.d)bust('d',S.d,t,bo);if(S.r)bust('r',S.r,t,(bo+1)%3)}
 cx.setTransform(1,0,0,1,0,0);
 if(S.putih>.01){cx.fillStyle=`rgba(255,253,244,${S.putih})`;cx.fillRect(0,0,1600,900)}
 if(S.hitam>.01){cx.fillStyle=`rgba(38,18,20,${S.hitam})`;cx.fillRect(0,0,1600,900)}}
// ---------------------------------------------------------------- foto kakek
function gambarFoto(t,bo){const f=S.foto,b=f.balik<.5,w=Math.abs(Math.cos(f.balik*Math.PI));const c=dariSimpan('foto'+b+bo,760,860,380,430,()=>{seedB=bo;shp([[-300,-370],[300,-372],[302,370],[-298,372]],b?'#fff8e8':'#f0dfbf',6,LN);if(b){fotoIsi(0,-34,2.5);loopInk([[-250,-334],[250,-334],[250,266],[-250,266]],4,LN);g.fillStyle=LN;g.font='700 46px Caveat, cursive';g.textAlign='center';g.fillText('Kakek & Senin, 1967',0,330)}else{g.fillStyle='#4a3a6a';g.font='700 58px Caveat, cursive';g.textAlign='center';['Buat cucu-cucuku:','','Kalau Senin datang,','jangan ditanya.','Ikut saja.'].forEach((s,i)=>g.fillText(s,0,-170+i*76));g.save();g.translate(150,250);g.rotate(.3);fil(ell(0,0,24,20),'#6b5560',.5);for(let k=0;k<3;k++)fil(ell(-22+k*22,-32,9,11),'#6b5560',.5);g.restore()}},8);
 cx.save();cx.translate(800,f.y);cx.rotate(-.03+Math.sin(t/1300)*.008);cx.scale(Math.max(.02,w)*.8,.8);cx.drawImage(c,-380,-430);cx.restore()}
// ---------------------------------------------------------------- dialog
let maju=null,oto=false;
function tekan(){if(maju)maju()}
async function kata(siapa,teks,o={}){ // o: v suara, f muka
 const A=siapa=='d'||siapa=='r'?S[siapa]:null;if(A&&o.f)A.face=o.f;
 $('dlg').hidden=false;$('dlg').className='goyang'+(siapa?'':' narasi');$('nama').hidden=!siapa;$('nama').className=siapa||'';$('nama').textContent={d:'Dito',r:'Kak Rara',k:'Kakek',s:'Senin'}[siapa]||'';
 $('lanjut').style.visibility='hidden';$('teks').textContent='';S.siapa=siapa;
 const suara=o.v?ngomong(o.v):Promise.resolve(),lama=o.v&&buf[o.v]?buf[o.v].duration*1000*.82:teks.length*26;let lewat=false,habis=false;
 await new Promise(sel=>{const t0=performance.now();let iv;const penuh=()=>{clearInterval(iv);$('teks').textContent=teks;habis=true;$('lanjut').style.visibility='visible'};
  iv=setInterval(()=>{const n=Math.ceil((performance.now()-t0)/(lama*(window.CEPAT||1))*teks.length);if(n>=teks.length)penuh();else $('teks').textContent=teks.slice(0,n)},30);
  const udah=()=>{if(lewat)return;lewat=true;clearInterval(iv);maju=null;sel()};
  maju=()=>{if(!habis)penuh();else{bunyi('klik',.35);udah()}};
  suara.then(async()=>{while(!habis)await tidur(60);if(window.CEPAT){udah();return}for(;;){if(lewat)return;if(oto){await tidur(o.v?450:1500);if(oto){udah();return}}await tidur(120)}})});
 diamVo();S.siapa=null}
const tutup=()=>{$('dlg').hidden=true};
function pilihan(arr){tutup();return new Promise(r=>{const p=$('pilih');p.innerHTML='';arr.forEach((a,i)=>{const b=document.createElement('button');b.className='goyang';b.textContent=a;b.style.animationDelay=i*.07+'s';b.onclick=()=>{bunyi('klik',.5);p.hidden=true;p._=null;r(i)};p.append(b)});p.hidden=false;p._=arr.length})}
async function chat(arr){tutup();$('isi').innerHTML='';$('chat').hidden=false;bunyi('geser',.4);await tidur(500);for(const[w,t,j]of arr){await tidur(j||900);const d=document.createElement('div');d.className='b '+w;d.textContent=t;$('isi').append(d);bunyi(w=='ibu'?'chat':'kirim',.5)}await tidur(1500);$('chat').hidden=true}
const tugas=s=>{$('tugas').hidden=!s;$('tugas').textContent=s||''};
async function gelapkan(ms=500){await ke(S,'hitam',1,ms)}
async function terangkan(ms=600){await ke(S,'hitam',0,ms)}
const kosong=()=>{S.d=S.r=S.kucing=S.foto=S.jalan=S.senter=S.seru=null;S.gelap=0;S.zoom=1;S.zx=800;S.zy=450;S.gmr=0;S.putih=0};
const luar=c=>document.documentElement.style.setProperty('--luar',c);
async function getar(n,ms){S.gmr=n;await ke(S,'gmr',0,ms)}
async function sorot(x,y,z,ms){S.zx=x;S.zy=y;await ke(S,'zoom',z,ms)}
// ---------------------------------------------------------------- nyari pakai senter
const TITIK=[
 {k:'jejak',x:790,y:838,w:370,h:46,ada:1},{k:'kalung',x:905,y:650,w:70,h:46,ada:1},{k:'jam',x:800,y:130,w:72,h:72,ada:1},{k:'foto',x:1452,y:250,w:96,h:112,ada:1},
 {k:'jendela',x:195,y:280,w:150,h:170,t:'Hujannya mulai reda.'},{k:'daun',x:110,y:640,w:120,h:150,t:'Tanaman Ibu. Masih hidup. Keajaiban.'},{k:'buku',x:1150,y:125,w:140,h:60,t:'Buku yang katanya mau dibaca tahun ini.'},{k:'lampu',x:1500,y:560,w:66,h:250,t:'Lampunya mati. Ya iyalah, kan mati lampu.'},{k:'sofa',x:640,y:480,w:330,h:200,t:'Masih hangat. Tadi dia tidur di sini.'}];
let nemu={},klikDunia=null,tahanLampu=null;
function kilau(t){if(!klikDunia)return;g=cx;for(const q of TITIK)if(q.ada&&!nemu[q.k]){const d=Math.hypot(q.x-S.senter.x,q.y-S.senter.y);if(d<S.senter.r+q.w*.3){const a=.5+.5*Math.sin(t/160+q.x);for(let i=0;i<4;i++){const an=i*TAU/4,L=16+a*16;ink([[q.x+40+Math.cos(an)*4,q.y-30+Math.sin(an)*4],[q.x+40+Math.cos(an)*L,q.y-30+Math.sin(an)*L]],8,'#fff7c9',2)}}}}
async function nyari(){nemu={};S.senter={x:800,y:420,r:235};const lines={
 async jejak(){S.d=mk('d',330,'mikir');await kata('d','Jejaknya basah. Padahal pintu dikunci.',{v:'d7'})},
 async kalung(){S.r=mk('r',1270,'mikir');await kata('r','Kalungnya ada namanya. "Senin"?',{v:'r7'})},
 async jam(){S.d=mk('d',330,'sadar');await kata('d','Jamnya berhenti di jam dua.',{v:'d8'})},
 async foto(){tutup();S.senter=null;S.gelap=0;const bg=S.bg;S.bg='foto';S.foto={balik:0,y:1400};bunyi('kertas',.7);await ke(S.foto,'y',345,500);S.d=mk('d',250,'sadar',.86,470);await kata('d','Ini foto Kakek, waktu masih muda.',{v:'d9'});S.r=mk('r',1350,'kaget',.86,470);bunyi('petir',.35);await kata('r','Kucing di pangkuannya... itu kucing yang sama.',{v:'r8'});tutup();S.d.face='takut';bunyi('kertas',.7);await ke(S.foto,'balik',1,600);await kata('k','Kalau Senin datang, jangan ditanya. Ikut saja.',{v:'k1'});tutup();await ke(S.foto,'y',1500,400);S.foto=null;S.bg=bg;S.gelap=.94;S.senter={x:1452,y:300,r:235}}};
 for(;;){const n=Object.keys(nemu).length;if(n>=4)break;tugas('Cari petunjuk '+n+'/4');const q=await new Promise(r=>klikDunia=r);klikDunia=null;if(q.ada){if(nemu[q.k])continue;nemu[q.k]=1;bunyi('ting',.4);tugas('Cari petunjuk '+Object.keys(nemu).length+'/4');await lines[q.k]()}else await kata('',q.t);tutup();S.d=S.r=null}
 tugas('')}
const mk=(w,x,f,s=1,y=430,prop)=>({x,y,face:f,s,prop});
function dunia(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*1600,(e.clientY-r.top)/r.height*900]}
function cek(x,y){let b=null,bd=1e9;for(const q of TITIK){const dx=Math.abs(x-q.x)/q.w,dy=Math.abs(y-q.y)/q.h;if(dx<1.05&&dy<1.05){const d=Math.max(dx,dy)+(q.ada&&!nemu[q.k]?0:.6)+(q.k=='sofa'?1:0);if(d<bd){bd=d;b=q}}}return b}
let turun=null;
cv.addEventListener('pointerdown',e=>{const[x,y]=dunia(e);turun=[x,y];if(S.senter&&klikDunia&&e.pointerType!='mouse'){S.senter.x=x;S.senter.y=y}if(!klikDunia&&!S.jalan)tekan()});
cv.addEventListener('pointermove',e=>{if(S.senter&&klikDunia){const[x,y]=dunia(e);S.senter.x=x;S.senter.y=y}});
cv.addEventListener('pointerup',e=>{const[x,y]=dunia(e);if(klikDunia&&turun&&Math.hypot(x-turun[0],y-turun[1])<40){const q=cek(x,y);if(q)klikDunia(q)}turun=null});
// ---------------------------------------------------------------- ngikutin kucing
let tahan=false;
function gambarJalan(t,bo){const J=S.jalan,dt=Math.min(.05,(t-(J.t||t))/1000);J.t=t;
 if(J.main){const boleh=tahan;J.gerak=boleh;
  if(boleh){J.p+=dt*.075;J.ph+=dt*10;if(Math.floor(J.ph/Math.PI)!=J.lk){J.lk=Math.floor(J.ph/Math.PI);bunyi(J.lk%2?'langkah':'langkah2',.28,{pan:-.3})}}
  J.w-=dt;if(J.w<=0){if(J.m=='jalan'){J.m='awas';J.w=.62;bunyi('meow',.22,{pan:.4,r:1.15})}else if(J.m=='awas'){J.m='nengok';J.w=.9+Math.random()*.9;J.gr=.3;J.kena=false;bunyi('wus',.3,{pan:.4})}else{J.m='jalan';J.w=1.3+Math.random()*2}}
  if(J.m=='nengok'){J.gr-=dt;if(J.gr<0&&boleh&&!J.kena){J.kena=true;J.p=Math.max(0,J.p-.09);J.n++;tahan=false;$('tahan').classList.remove('on');bunyi('meow2',.6,{pan:.4});getar(12,400);if(J.n<=2){S.siapa=null;ngomong('d13')}J.w=1.1}}
  $('rel').firstElementChild.style.width=Math.min(100,J.p*100)+'%';if(J.p>=1){J.main=false;J.gerak=false;J.m='jalan';J.selesai()}}
 J.nk=(J.nk||0)+(($('dlg').hidden||innerWidth<innerHeight*1.1?0:1)-(J.nk||0))*.12;cx.fillStyle='#64618f';cx.fillRect(0,0,1600,900);const cam=J.p*2050;cx.drawImage(dariSimpan('bglangit'+bo,1600,900,0,0,()=>{seedB=bo;latar.langit()}),0,0);cx.save();cx.translate(0,-215*J.nk);
 const jl=dariSimpan('jalan',3700,900,0,0,()=>{seedB=0;jalan();g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=.3;g.fillStyle='#33357c';g.fillRect(0,0,3700,900);g.restore();lampuJalan()});cx.drawImage(jl,cam,0,1600,900,0,0,1600,900);
 const f=J.gerak?Math.floor(J.ph*1.3)%8*.785:0,mini1=(w,x,y,ph)=>{const c=dariSimpan('m'+w+(J.gerak?ph:'x')+(J.kena&&J.m=='nengok'?'k':'')+bo,300,420,130,350,()=>{seedB=bo;mini(w,{ph:ph*1,mv:J.gerak,face:J.kena&&J.m=='nengok'?'kaget':w=='r'?'takut':'sadar'})},6);cx.drawImage(c,x-130,y-350)};
 mini1('r',330,800,(f+1.57)%6.28);mini1('d',480,826,f);
 const K={pose:'jalan',x:1040+Math.sin(t/900)*6,y:726,s:1.05,gerak:J.m=='jalan'&&(J.main||J.pergi),eyes:'lebar',nengok:J.m=='nengok',hp:J.hp};gambarKucing(K,t,bo);
 if(J.m=='awas'||J.m=='nengok'){g=cx;seedB=bo;const y=J.m=='awas'?500+Math.sin(t/50)*4:494;cx.font='800 110px "Baloo 2",sans-serif';cx.textAlign='center';cx.lineWidth=22;cx.lineJoin='round';cx.strokeStyle=WH;cx.fillStyle=J.m=='awas'?'#f0a04b':'#e23f3f';const s=J.m=='awas'?'?':'!';cx.strokeText(s,1190,y);cx.fillText(s,1190,y)}cx.fillStyle='#64618f';cx.fillRect(0,898,1600,240);cx.restore()}
const mulaiT=e=>{if(!S.jalan||!S.jalan.main)return;e&&e.preventDefault();tahan=true;$('tahan').classList.add('on')},akhirT=()=>{tahan=false;$('tahan').classList.remove('on')};
$('tahan').addEventListener('pointerdown',mulaiT);cv.addEventListener('pointerdown',e=>{if(S.jalan)mulaiT(e)});addEventListener('pointerup',akhirT);addEventListener('pointercancel',akhirT);addEventListener('blur',akhirT);$('tahan').addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('contextmenu',e=>e.preventDefault());
// ---------------------------------------------------------------- cerita
const AKHIR=[['Kucing Kita','Nggak ada yang tahu Senin datang dari mana. Nggak ada yang nanya juga.','Percaya sama Kakek'],['HP Retak','Layarnya pecah jadi empat. Dito tetep bilang itu HP terbaik yang pernah dia punya.','Bandel dikit'],['Udah Dibilangin','Mereka nggak pernah cerita ke siapa-siapa kalau kucingnya bisa ngomong.','Usir dia, terus tetap bandel']];
const baca=()=>{try{return JSON.parse(localStorage.getItem('kucingsiapa')||'[]')}catch(e){return[]}};
function tamat(i){const p=baca();if(!p.includes(i)){p.push(i);try{localStorage.setItem('kucingsiapa',JSON.stringify(p))}catch(e){}}tutup();const T=$('tamat');T.querySelector('h2').textContent=AKHIR[i][0];T.querySelector('p').textContent=AKHIR[i][1];$('daftar').innerHTML='';AKHIR.forEach((a,j)=>{const l=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span');b.textContent=p.includes(j)?a[0]:'???';s.textContent=p.includes(j)?'ketemu':'petunjuk: '+a[2].toLowerCase();if(p.includes(j))l.className='ok';l.append(b,s);$('daftar').append(l)});T.hidden=false;bunyi('ting',.5);return new Promise(r=>$('ulang').onclick=()=>{bunyi('klik',.5);T.hidden=true;r()})}
async function cerita(){const f={};
 // 1. sofa
 await gelapkan(300);kosong();S.bg='ruang';luar('#e9b57c');S.kucing={pose:'loaf',x:800,y:540,eyes:'merem',s:1};S.d=mk('d',430,'biasa',1,420,'hp');S.r=mk('r',1170,'ngantuk',1,430,'bantal');putar('hujan',.28);putar('lofi',.5);await terangkan(800);
 await kata('','Jam setengah dua malam. Hujannya belum berhenti dari sore.');
 await kata('d','Kak, kucing kita makin gendut ya.',{v:'d1',f:'biasa'});
 await kata('r','Iya. Kebanyakan makan ikan.',{v:'r1',f:'ngantuk'});tutup();
 stop('lofi',1);putar('jam',.5);await tidur(1700);S.d.face='mikir';await tidur(1200);S.d.face='sadar';
 await kata('d','Kak... Kita kan nggak punya kucing.',{v:'d2',f:'sadar'});tutup();S.r.face='sadar';await tidur(700);
 stop('jam',.1);bunyi('boing',.35);S.r.face='kaget';S.d.face='takut';getar(14,500);S.r.prop='';
 await kata('r','Hah? Terus itu kucing siapa?!',{v:'r2',f:'kaget'});tutup();
 putar('misteri',.55);sorot(740,560,2.1,700);await tidur(900);S.kucing.eyes='satu';bunyi('meow',.5);await tidur(1300);S.kucing.eyes='merem';await tidur(700);await sorot(740,560,1,500);
 const a=await pilihan(['Elus kucingnya','Usir kucingnya','Tanya Ibu dulu']);
 if(a==0){await kata('d','Halo, pus. Kamu dari mana?',{v:'d3',f:'senyum'});await kata('r','Jangan dipegang, Dit!',{v:'r3',f:'takut'});const p=bunyi('purr',.8);S.d.face='seneng';await kata('','Kucingnya mendengkur. Bulunya dingin, kayak habis kehujanan.');if(p)try{p.s.stop()}catch(e){}}
 if(a==1){f.usir=1;await kata('r','Hus! Hus! Pulang sana!',{v:'r4',f:'teriak'});tutup();S.kucing.eyes='dua';await tidur(700);S.kucing.eyes='merem';await tidur(260);S.kucing.eyes='dua';bunyi('klik',.4);await tidur(600);await kata('d','Dia cuma ngedip, Kak.',{v:'d4',f:'biasa'});S.r.face='kesel';await kata('','Kucing itu kelihatan agak tersinggung.');S.kucing.eyes='merem'}
 if(a==2){S.d.prop='hp';await chat([['aku','bu',300],['aku','kita punya kucing ga?'],['ibu','ngga. ibu kan alergi',1500],['ibu','kenapa?'],['aku','gapapa',1100]]);await kata('d','Kata Ibu, kita nggak punya kucing.',{v:'d5',f:'takut'});S.r.face='takut'}
 // 2. mati lampu
 tutup();S.r.prop='';S.d.prop='';await tidur(500);hening();bunyi('listrik',.9);bunyi('petir',.7,{d:.1});S.bg='gelap';S.gelap=.95;S.kucing=null;luar('#1d1836');S.d.face=S.r.face='kaget';getar(10,500);putar('hujan',.18);
 await tidur(600);await kata('r','Aduh, mati lampu!',{v:'r5',f:'kaget'});await kata('d','Kak, kucingnya hilang.',{v:'d6',f:'takut'});await kata('r','Cari pakai senter. Pelan-pelan.',{v:'r6',f:'bisik'});tutup();S.d=S.r=null;bunyi('senter',.9);putar('misteri',.5);S.gelap=.94;
 await nyari();
 // 3. pintu
 S.senter=null;S.gelap=.96;bunyi('meow3',.55,{pan:.6});await tidur(1300);await gelapkan(300);kosong();S.bg='pintu';stop('hujan',2);S.kucing={pose:'duduk',x:800,y:596,eyes:'dua',s:.95,glow:1};S.d=mk('d',240,'takut',.94,450);S.r=mk('r',1360,'takut',.94,450);await terangkan(500);
 await kata('d','Dia nunggu di pintu.',{v:'d10',f:'bisik'});await kata('r','Kita ikutin kucing jam dua malam? Serius?',{v:'r9',f:'kesel'});
 const b=await pilihan(['Ikutin Senin','Nggak, tidur aja']);
 if(b==0){await kata('d','Ayo, Kak. Percaya sama Kakek.',{v:'d11',f:'senyum'});tutup();S.r.face='sedih';bunyi('pintu',.7);S.bg='pintuBuka';S.kucing.eyes='merem';putar('malam',.4);await tidur(900)}
 else{f.tetap=1;await kata('r','Nggak. Kita tidur aja.',{v:'r10',f:'ngantuk'});tutup();S.d.prop='hp';S.d.face='biasa';await tidur(500);bunyi('wus',.7);bunyi('pintu',.6,{d:.25});S.kucing={pose:'jalan',x:420,y:690,s:.95,eyes:'dua',hp:1,lari:1};S.d.prop='';S.d.face='kaget';S.bg='pintuBuka';putar('malam',.4);ke(S.kucing,'x',860,520).then(()=>{const K=S.kucing;if(!K)return;ke(K,'s',.25,420);ke(K,'y',610,420)});await kata('d','Woi! HP-ku dibawa kabur!',{v:'d12',f:'teriak'});S.kucing=null}
 // 4. ngikutin
 tutup();await gelapkan(400);kosong();luar('#4a4a7c');S.jalan={p:0,ph:0,lk:0,m:'jalan',w:1.8,n:0,main:false,pergi:1,hp:f.tetap};S.kucing=null;await terangkan(500);
 await kata('','Hujannya udah berhenti. Senin jalan pelan di depan.');await kata('r','Jalan pas dia nggak lihat.',{v:'r11'});tutup();$('jalanHUD').hidden=false;tugas('Berhenti kalau dia nengok');
 await new Promise(r=>{S.jalan.selesai=r;S.jalan.main=true});akhirT();$('jalanHUD').hidden=true;tugas('');bunyi('ting',.4);S.jalan.pergi=0;await tidur(500);
 // 5. pohon
 stop('misteri',1);await kata('','Senin berhenti. Dia nengok ke arah rumah.');tutup();await gelapkan(350);kosong();S.bg='rumah';S.kucing={pose:'duduk',x:250,y:740,eyes:'dua',s:.8};await terangkan(350);
 bunyi('pohon',1);S.gmr=2.5;await tidur(1500);S.gmr=5;await tidur(1650);S.bg='ambruk';S.putih=1;ke(S,'putih',0,500);S.gmr=34;await ke(S,'gmr',0,1500);await tidur(1300);
 S.r=mk('r',1300,'kaget',.94,470);S.kucing=null;await kata('r','Itu... tadi kita duduk di situ.',{v:'r12',f:'kaget'});
 if(!f.tetap){S.d=mk('d',300,'sedih',.94,460);await kata('d','Dia nyelametin kita, Kak.',{v:'d14',f:'senyum'});await kata('','Waktu mereka nengok lagi, kucingnya udah nggak ada.');
  tutup();await gelapkan(700);hening();kosong();S.bg='pagi';luar('#f3c988');S.d=mk('d',430,'biasa',1,420,'hp');S.r=mk('r',1170,'senyum',1,430,'bantal');await tidur(500);await terangkan(900);putar('lofi',.55);
  await kata('','Tiga minggu kemudian. Atapnya udah bener. Sofanya dilakban.');tutup();await tidur(500);bunyi('kain',.5);S.kucing={pose:'loaf',x:800,y:540,eyes:'merem',s:1};bunyi('purr',.6);await tidur(1100);
  await kata('r','Dit, kucing kita makin gendut ya.',{v:'r13',f:'senyum'});tutup();S.d.face='mikir';await tidur(900);S.d.face='seneng';await kata('d','Iya, Kak. Kucing kita.',{v:'d16',f:'seneng'});tutup();sorot(740,560,1.8,1600);await tidur(1000);S.kucing.eyes='satu';bunyi('meow',.45);await tidur(1500);await tamat(0)}
 else if(f.usir){S.d=mk('d',300,'takut',.94,460);await kata('d','HP-ku retak. Tapi kepalaku nggak.',{v:'d15',f:'biasa'});tutup();S.d=S.r=null;S.kucing={pose:'duduk',x:420,y:600,eyes:'dua',s:1.15,ngomong:1,glow:1};bunyi('meow3',.4);await sorot(420,760,1.7,900);await tidur(500);await kata('s','Udah dibilangin.',{v:'k2'});tutup();await sorot(420,760,1,300);S.d=mk('d',860,'kaget',.94,460);S.r=mk('r',1330,'kaget',.94,470);bunyi('boing',.4);getar(12,500);await tidur(1500);await tamat(2)}
 else{S.d=mk('d',300,'sedih',.94,460);bunyi('retak',.6);await tidur(300);await kata('d','HP-ku retak. Tapi kepalaku nggak.',{v:'d15',f:'senyum'});await kata('','Senin naruh HP itu di aspal, terus jilatin kakinya. Kayak nggak ada apa-apa.');tutup();S.kucing={pose:'duduk',x:800,y:720,eyes:'dua',s:1};bunyi('meow',.5);await tidur(1300);await tamat(1)}
 hening()}
// ---------------------------------------------------------------- mulai
function layarJudul(){kosong();S.bg='judul';S.hitam=0;luar('#e9b57c');S.kucing={pose:'loaf',x:812,y:500,eyes:'merem',s:1.55};$('judul').hidden=false;$('oto').hidden=true}
$('mulai').addEventListener('pointerenter',()=>{if(S.kucing)S.kucing.eyes='satu'});$('mulai').addEventListener('pointerleave',()=>{if(S.kucing)S.kucing.eyes='merem'});
$('mulai').onclick=async()=>{$('mulai').disabled=true;await nyalain();bunyi('meow',.5);$('judul').hidden=true;$('oto').hidden=false;for(;;){await cerita();await gelapkan(300);kosong()}};
$('dlg').onclick=tekan;
$('oto').onclick=()=>{oto=!oto;$('oto').setAttribute('aria-pressed',oto)};
$('bisu').onclick=()=>{suaraOn=!suaraOn;$('bisu').setAttribute('aria-pressed',suaraOn);if(ac)induk.gain.value=suaraOn?1:0};
const kunci={};
addEventListener('keydown',e=>{const k=e.key;kunci[k]=1;if(!$('pilih').hidden&&k>='1'&&k<=String($('pilih')._)){$('pilih').children[+k-1].click();return}
 if(S.jalan&&S.jalan.main&&(k==' '||k=='ArrowRight'||k=='d')){mulaiT(e);return}
 if(klikDunia&&S.senter){if(k=='Enter'||k==' '){e.preventDefault();const q=cek(S.senter.x,S.senter.y);if(q)klikDunia(q)}return}
 if((k==' '||k=='Enter')&&maju&&!e.repeat&&!(document.activeElement&&document.activeElement.closest('#atas'))){e.preventDefault();tekan()}});
addEventListener('keyup',e=>{delete kunci[e.key];if(e.key==' '||e.key=='ArrowRight'||e.key=='d')akhirT()});
setInterval(()=>{if(klikDunia&&S.senter){const v=16;S.senter.x=Math.max(0,Math.min(1600,S.senter.x+((kunci.ArrowRight||0)-(kunci.ArrowLeft||0))*v));S.senter.y=Math.max(0,Math.min(900,S.senter.y+((kunci.ArrowDown||0)-(kunci.ArrowUp||0))*v))}},16);
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
layarJudul();requestAnimationFrame(gambar);
if(document.fonts)document.fonts.load('700 40px Caveat');
muat().then(()=>{$('mulai').disabled=false;$('mulai').textContent='Mulai'});
window.__S=()=>S;window.__cari=k=>{const q=TITIK.find(a=>a.k==k);if(klikDunia)klikDunia(q)};
}
