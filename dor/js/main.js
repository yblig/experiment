import {GUNS} from './guns.js';import {FX} from './fx.js';import {Net,uid} from './net.js';import {wake,snd,shotSnd,pick} from './snd.js';import {best,sim,swatch} from './sig.js';
const $=i=>document.getElementById(i),now=()=>performance.now(),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),Q=new URLSearchParams(location.search);
const CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm',loc=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const ls={g(k){try{return localStorage.getItem(k)}catch{return null}},s(k,v){try{localStorage.setItem(k,v)}catch{}}},ss={g(k){try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}},s(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}}};
const cam=$('cam'),fx=new FX($('fx'));let W=1,H=1,D=1;
const me={id:uid(),n:'Kamu',j:0,look:null,hp:100,k:0,d:0,dead:false,imm:0,froz:0};
let peers=new Map,net=null,room='',solo=false,mins=5,match=null,scr='home',aiOk=false,aiErr='',camOk=false,G=GUNS[0],ammo={},relAt=0,zoom=1,scoped=false,tracks=[],fireDown=false,nextShot=0,spun=0,rec=0,recR=0,swt=0,streak=0,lastKill=0,aim=null,locked=0;
const show=s=>{scr=s;document.body.dataset.s=s;if(s!='game'){$('dead').classList.remove('on');$('frost').classList.remove('on');$('hurt').style.opacity=0;fx.clear();unscope()}};
const txt=(e,t)=>{t=String(t);if(e.textContent!=t)e.textContent=t};
let toT;const toast=t=>{txt($('toast'),t);$('toast').classList.add('on');clearTimeout(toT);toT=setTimeout(()=>$('toast').classList.remove('on'),2400)};
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch{}};
const clean=s=>String(s||'').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,12);

// ===== kamera + AI
async function startCam(){if(camOk&&cam.srcObject?.active)return true;if(!navigator.mediaDevices?.getUserMedia)throw Error('Browser ini ga bisa buka kamera. Coba pake Chrome.');
  let s;try{s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}})}catch(e){throw Error(e.name=='NotAllowedError'?'Kameranya belum diizinin. Buka izin kamera di browser terus coba lagi.':e.name=='NotFoundError'?'Kameranya ga ketemu di HP ini.':'Kameranya lagi dipake aplikasi lain.')}
  cam.srcObject=s;await cam.play().catch(()=>{});camOk=true;return true}
let wk,busy=false,fid=0,ms=60,lastDet=0,phase=0;
function startAI(){if(wk)return;wk=new Worker('js/vision.js',{type:'module'});wk.onerror=e=>{aiErr='AI kameranya gagal dimuat';lobby()};
  wk.onmessage=({data:m})=>{if(m.ready){aiOk=true;lobby();return}if(m.err){aiErr='AI kameranya gagal dimuat';console.warn(m.err);lobby();return}busy=false;ms=ms*.8+m.ms*.2;onDet(m.o,m.id)};
  wk.postMessage({init:1,wasm:loc&&Q.has('local')?location.origin+'/lib/wasm':CDN,model:new URL('lib/person.tflite',location.href).href})}
const geo=()=>{const vw=cam.videoWidth||1280,vh=cam.videoHeight||720,s=Math.max(W/vw,H/vh)*zoom;return{vw,vh,s,rw:W/(vw*s),rh:H/(vh*s)}};
const toS=(nx,ny,g=geo())=>({x:(nx-.5)*g.vw*g.s+W/2,y:(ny-.5)*g.vh*g.s+H/2});
let reg;async function detect(t){if(!aiOk||busy||!camOk||cam.readyState<2||t-lastDet<Math.max(45,ms*1.25))return;busy=true;lastDet=t;const g=geo();phase^=1;
  let w=g.rw,h=g.rh;if(phase&&scr=='game'){const q=Math.min(W,H)/g.s*.96;w=q/g.vw;h=q/g.vh}
  reg={x:.5-w/2,y:.5-h/2,w,h,sq:phase};const pw=w*g.vw,ph=h*g.vh,k=Math.min(1,416/Math.max(pw,ph));
  try{const b=await createImageBitmap(cam,reg.x*g.vw,reg.y*g.vh,pw,ph,{resizeWidth:Math.max(16,pw*k|0),resizeHeight:Math.max(16,ph*k|0),resizeQuality:'low'});wk.postMessage({bmp:b,id:++fid},[b])}catch(e){busy=false}}
const iou=(a,b)=>{const x=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),y=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)),i=x*y;return i/(a.w*a.h+b.w*b.h-i+1e-9)};
let tid=0;function onDet(o,id){const t=now(),r=reg;for(const d of o){d.cl=d.y<.012||d.y+d.h>.988;d.x=r.x+d.x*r.w;d.y=r.y+d.y*r.h;d.w*=r.w;d.h*=r.h}
  const pr=[];tracks.forEach((a,i)=>o.forEach((d,j)=>{const cx=Math.abs(a.x+a.w/2-d.x-d.w/2)/Math.max(a.w,d.w),v=iou(a,d)+(cx<.5?.3*(1-cx):0);if(v>.22)pr.push([v,i,j])}));pr.sort((a,b)=>b[0]-a[0]);const ui=new Set,uj=new Set;
  for(const[,i,j]of pr){if(ui.has(i)||uj.has(j))continue;ui.add(i);uj.add(j);const a=tracks[i],d=o[j];if(!(r.sq&&d.cl&&t-a.full<1300)){const f=.7;a.x+=(d.x-a.x)*f;a.y+=(d.y-a.y)*f;a.w+=(d.w-a.w)*f;a.h+=(d.h-a.h)*f;a.head=d.head;if(!r.sq)a.full=t}a.sig=d.sig;a.t=t;a.n++;vote(a)}
  o.forEach((d,j)=>{if(uj.has(j))return;const a={...d,k:++tid,t,n:1,full:r.sq?0:t,sc:{},hp:100,out:0};tracks.push(a);vote(a)});
  tracks=tracks.filter(a=>t-a.t<(a.n<2?260:560));assign()}
function vote(a){for(const p of peers.values())if(p.look){const v=best(a.sig,p.look);a.sc[p.id]=a.sc[p.id]==null?v:a.sc[p.id]*.72+v*.28}}
function assign(){for(const a of tracks){a.pid=null;a.sure=0}if(solo){for(const a of tracks)a.pid='solo';return}
  const en=[...peers.values()];if(en.length==1&&!en[0].look){for(const a of tracks)a.pid=en[0].id;return}
  const L=[];for(const a of tracks)for(const p of en)if(p.look)L.push([a.sc[p.id]||0,a,p]);L.sort((x,y)=>y[0]-x[0]);const u=new Set;for(const[v,a,p]of L){if(v<.75||a.pid||u.has(p.id))continue;a.pid=p.id;a.sure=v;u.add(p.id)}}
const visT=()=>{const t=now();return tracks.filter(a=>t-a.t<560)};
function box(a,g=geo()){const p=toS(a.x,a.y,g),w=a.w*g.vw*g.s,h=a.h*g.vh*g.s;return{x:p.x,y:p.y,w,h}}
function under(X,Y){const g=geo();let b=null;for(const a of visT()){const q=box(a,g),px=q.w*.03+5;if(X>q.x-px&&X<q.x+q.w+px&&Y>q.y-6&&Y<q.y+q.h){if(!b||q.h>b.q.h)b={a,q,head:Y<q.y+q.h*a.head&&Math.abs(X-q.x-q.w/2)<q.w*.34}}}return b}

// ===== room
const st=()=>({n:me.n,j:me.j,hp:me.hp,k:me.k,d:me.d,x:me.dead?1:0,l:me.look,m:match&&!match.over?{i:match.id,r:Math.round((match.end-now())/1000)}:0});
const beat=()=>net&&net.send('p',st());
const num=(v,a,b)=>Number.isFinite(v)?clamp(v,a,b):a;
const okLook=l=>Array.isArray(l)&&l.length&&l.length<4&&l.every(v=>v&&[v.t,v.l].every((h,i)=>(i&&h==null)||(Array.isArray(h)&&h.length==15&&h.every(x=>Number.isFinite(x)&&x>=0&&x<=200))))?l.map(v=>({t:v.t,l:v.l||null})):null;
function onNet(t,d,f){
  if(t=='p'){let p=peers.get(f);if(!p){if(peers.size>=24)return;p={id:f};peers.set(f,p);if(scr=='lobby'||scr=='game')snd('join',.5);setTimeout(beat,80+Math.random()*250)}
    p.n=clean(d.n)||'Temen';p.j=num(d.j,0,4e12);p.hp=num(d.hp,0,100);p.k=num(d.k,0,999);p.d=num(d.d,0,999);p.x=!!d.x;p.t=now();if(!(p.lt&&now()-p.lt<5000))p.look=okLook(d.l);
    if(d.m&&!match&&(scr=='lobby'||scr=='scan')&&d.m.r>8&&typeof d.m.i=='string'&&d.m.i!=lastMatch)begin(d.m.i,num(d.m.r,1,600),1);lobby();return}
  const p=peers.get(f);if(!p&&t!='start')return;
  if(t=='bye'){peers.delete(f);lobby()}
  if(t=='look'&&typeof d.to=='string'){const l=okLook(d.l);if(!l)return;if(d.to==me.id){me.look=l;save();toast(p.n+' udah scan baju kamu');beat()}else{const q=peers.get(d.to);if(q){q.look=l;q.lt=now()}}lobby()}
  if(t=='start'&&typeof d.i=='string'&&!(match&&!match.over))begin(d.i,num(d.s,30,900),4);
  if(t=='hit'&&d.to==me.id)gotHit(d,p);
  if(t=='dmg')onDmg(d,p);
}
const hid=new Map;
function gotHit(d,p){if(typeof d.h!='string')return;if(hid.has(d.h)){net.send('dmg',hid.get(d.h));return}
  const G=GUNS.find(g=>g.id==d.w)||GUNS[0];let r;const t=now();
  if(!match||match.over||t<match.go||me.dead||t<me.imm)r={to:p.id,h:d.h,no:me.dead?1:2};
  else{const v=num(Math.round(d.dm),1,150);me.hp=Math.max(0,me.hp-v);const kill=me.hp<=0;r={to:p.id,h:d.h,dm:v,hp:me.hp,w:G.id,hd:d.hd?1:0,kill:kill?1:0};hurt(v,G);if(G.ice&&!kill&&t>me.froz+2600){me.froz=t+1500;$('frost').classList.add('on');snd('beku',.9);setTimeout(()=>$('frost').classList.remove('on'),1500)}if(kill)die(p,G)}
  hid.set(d.h,r);if(hid.size>200)hid.delete(hid.keys().next().value);net.send('dmg',r);if(r.dm)beat()}
function onDmg(d,p){if(d.kill){const G=GUNS.find(g=>g.id==d.w)||GUNS[0],k=d.to==me.id?me:peers.get(d.to),key=p.id+d.h;if(!kf.has(key)){kf.add(key);feed(k?.n||'?',G,p.n,k==me);if(k==me)gotKill(p.n,d.hd)}p.x=true}
  if(Number.isFinite(d.hp))p.hp=num(d.hp,0,100);if(d.to==me.id){const w=wait.get(d.h);wait.delete(d.h);if(w&&d.no){if(d.no==2&&now()-lastNo>1500){lastNo=now();toast(p.n+' masih kebal')}}}}
const kf=new Set,wait=new Map,pend=new Map;let lastNo=0;
function sendHit(id,dm,hd){let e=pend.get(id);if(!e){e={dm:0,hd:0,w:G.id};pend.set(id,e);setTimeout(()=>{pend.delete(id);const m={to:id,h:uid()+uid(),dm:Math.round(e.dm),hd:e.hd,w:e.w};let n=0;wait.set(m.h,1);const go=()=>{if(!wait.has(m.h)||n++>3||!net){wait.delete(m.h);return}net.send('hit',m);setTimeout(go,650)};go()},G.auto?110:0)}e.dm+=dm;if(hd)e.hd=1;e.w=G.id}
const save=()=>room&&ss.s('dor',{room,id:me.id,look:me.look,j:me.j});
let joined=false,t0=0;async function enter(code,isSolo,j){joined=!!j;t0=now();wake();me.n=clean($('nama').value)||'Pemain'+(10+Math.random()*89|0);ls.s('dor-n',me.n);txt($('herr'),'');for(const b of['bikin','masuk','solo'])$(b).disabled=true;
  try{await startCam()}catch(e){txt($('herr'),e.message);return}finally{for(const b of['bikin','masuk','solo'])$(b).disabled=false}
  startAI();solo=isSolo;me.k=me.d=0;me.hp=100;me.dead=false;peers.clear();match=null;
  if(solo){room='';show('game');begin('solo',600,3);return}
  room=code;const o=ss.g('dor');me.j=Date.now();me.look=null;if(o&&o.room==room&&/^[a-z0-9]{6}$/.test(o.id)){me.id=o.id;me.look=okLook(o.look);me.j=num(o.j,0,4e12)||me.j}
  net=new Net(me.id,onNet,()=>{lobby();beat()});net.join(room);save();history.replaceState(0,'','?'+new URLSearchParams({r:room,...(Q.get('broker')?{broker:Q.get('broker')}:{}),...(Q.has('local')?{local:1}:{})}));show('lobby');lobby()}
function leave(){net?.leave();net=null;peers.clear();match=null;room='';ss.s('dor',null);history.replaceState(0,'',location.pathname);show('home')}
setInterval(()=>{if(!net)return;beat();const t=now();for(const[i,p]of peers)if(t-p.t>14000)peers.delete(i);if(scr=='lobby')lobby()},2000);
const host=()=>{let a=me;for(const p of peers.values())if(p.j<a.j||(p.j==a.j&&p.id<a.id))a=p;return a};
let lsig='';function lobby(){if(scr!='lobby')return;txt($('lkode'),room);const up=net?.up||0,sn=$('snet');const late=now()-t0>12000;txt(sn,up?'Online':late?'Ga bisa nyambung':'Lagi nyambung');sn.className=up?'ok':late?'bad':'';const alone=joined&&!peers.size;const sa=$('sai');txt(sa,aiErr||(aiOk?'AI kamera siap':'Nyiapin AI kamera'));sa.className=aiErr?'bad':aiOk?'ok':'';
  const all=[me,...[...peers.values()].sort((a,b)=>a.j-b.j)],h=host();txt($('cnt'),all.length);
  const s=JSON.stringify(all.map(p=>[p.id,p.n,p.look,h==p]));if(s!=lsig){lsig=s;$('list').replaceChildren(...all.map(p=>{const li=document.createElement('li'),av=document.createElement('div'),nm=document.createElement('div'),sm=document.createElement('small');av.className='av';if(p.look){for(const c of[p.look[0].t,p.look[0].l||p.look[0].t]){const i=document.createElement('i');i.style.background=swatch(c);av.append(i)}}nm.className='nm';nm.textContent=p.n+(p==me?' (kamu)':'');sm.textContent=(p==h?'Ketua room, ':'')+(p.look?'baju udah discan':'baju belum discan');nm.append(sm);li.append(av,nm);if(p!=me){const b=document.createElement('button');b.textContent=p.look?'Scan ulang':'Scan';if(p.look)b.className='re';b.onclick=()=>openScan(p);li.append(b)}return li}))}
  const no=all.filter(p=>!p.look),mir=[];for(let i=0;i<all.length;i++)for(let k=i+1;k<all.length;k++){const a=all[i].look,b=all[k].look;if(a&&b&&Math.max(...a.map(v=>best(v,b)))>.93)mir.push(all[i].n+' sama '+all[k].n)}
  txt($('lnote'),!up?(late?'Internetnya ga nyampe ke server. Coba ganti wifi atau pake kuota.':'Tunggu bentar, lagi nyambung ke server.'):alone?(now()-t0<7000?'Nyari temen di room '+room+'.':'Room '+room+' masih kosong. Cek lagi kodenya, terus pastiin temenmu masih di layar room.'):all.length<2?'Bagiin kodenya ke temen, terus mereka masuk pake HP sendiri.':all.length==2&&no.length?'Berdua aja bisa langsung main. Kalo ada orang lain lewat, mending scan baju dulu.':no.length?'Yang belum discan ga bisa ditembak: '+no.map(p=>p.n).join(', ')+'. Satu orang aja yang scan, semua HP langsung tau.':mir.length?'Baju mirip, bisa ketuker: '+mir.slice(0,3).join(', ')+'. Ganti baju atau pake jaket.':'Semua siap.');
  const m=$('mulai');m.disabled=all.length<2||h!=me||!aiOk||!up;txt(m,alone?'Nyari temen':h!=me?'Nunggu '+h.n+' mulai':'Mulai');$('dur').style.display=h==me&&!alone?'':'none'}

// ===== scan baju
let sc=null;function openScan(p){if(!aiOk){toast('AI kameranya belum siap');return}wake();sc={p,v:[]};$('ssw').replaceChildren();show('scan');scanUI();snd('klik')}
function scanUI(){txt($('sstep'),(sc.v.length+1)+' dari 2');txt($('sname'),sc.v.length?'Punggung '+sc.p.n:'Badan depan '+sc.p.n)}
function scanTick(){const g=geo();let b=null;for(const a of visT()){const q=box(a,g),cx=q.x+q.w/2;if(Math.abs(cx-W/2)<W*.3&&q.h>H*.24&&(!b||q.h>b.q.h))b={a,q}}sc.b=b;$('sjepret').disabled=!b;$('sbox')?.classList;document.querySelector('.sbox').classList.toggle('ok',!!b);txt($('shint'),b?'Pas, pencet tombolnya':'Mundur dikit sampe badannya masuk kotak')}
$('sjepret').onclick=()=>{if(!sc?.b)return;const s=sc.b.a.sig;sc.v.push({t:s.t,l:s.l});snd('jepret',.9);buzz(30);for(const h of[s.t,s.l||s.t]){const i=document.createElement('i');i.style.background=swatch(h);$('ssw').append(i)}
  if(sc.v.length<2)scanUI();else{const p=peers.get(sc.p.id);if(p){p.look=sc.v;p.lt=now();net.send('look',{to:p.id,l:sc.v});snd('scan',.9);toast(p.n+' udah kescan')}sc=null;show('lobby');lobby()}};
$('sbatal').onclick=()=>{sc=null;show('lobby');lobby()};

// ===== main
let lastMatch='',cdT=[];function begin(id,secs,cd){lastMatch=id;me.k=me.d=0;me.hp=100;me.dead=false;me.froz=0;streak=0;kf.clear();for(const p of peers.values()){p.k=p.d=0;p.hp=100;p.x=false}ammo={};relAt=0;match={id,go:now()+cd*1000,end:now()+(cd+secs)*1000,over:false};sc=null;show('game');$('feed').replaceChildren();hud();gun(G,1);full();
  cdT.forEach(clearTimeout);cdT=[];const c=$('count');c.classList.add('on');for(let i=0;i<cd;i++)cdT.push(setTimeout(()=>{txt(c,cd-i);snd('tik',.8,cd-i==1?1.3:1)},i*1000));cdT.push(setTimeout(()=>{txt(c,'DOR!');snd('mulai',.9);buzz(120);cdT.push(setTimeout(()=>c.classList.remove('on'),600))},cd*1000));beat()}
let wl;async function full(){try{wl=await navigator.wakeLock?.request('screen')}catch{}}
function finish(){match.over=true;fireDown=false;if(solo){show('home');match=null;solo=false;return}beat();const r=[me,...peers.values()].sort((a,b)=>b.k-a.k||a.d-b.d);const mk=match;match=null;show('end');
  const paint=()=>{const r=[me,...peers.values()].sort((a,b)=>b.k-a.k||a.d-b.d);txt($('win'),!r[0].k?'Seri':r[0]==me?'Kamu menang':r[0].n+' menang');$('rank').replaceChildren(...r.map((p,i)=>{const l=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span'),e=document.createElement('em');b.textContent=i+1;s.textContent=p.n+(p==me?' (kamu)':'');e.textContent=p.k+' bunuh, '+p.d+' mati';l.append(b,s,e);return l}))};paint();setTimeout(()=>scr=='end'&&paint(),1500);snd('menang',.9)}
function hud(){txt($('hpn'),Math.ceil(me.hp));const v=`scaleX(${me.hp/100})`;$('hpb').style.transform=v;$('hpg').style.transform=v;txt($('k'),me.k);txt($('d'),me.d);const a=ammo[G.id]??G.m;txt($('am'),a);txt($('mx'),G.m);$('rel').classList.toggle('bz',relAt>0)}
function gun(g,q){if(g!=G||q){G=g;relAt=0;spun=0;swt=1;unscope();if(!q)snd('switch',.7);nextShot=now()+220;$('scope').classList.toggle('v',!!g.z);[...$('guns').children].forEach((b,i)=>b.classList.toggle('on',GUNS[i]==g));$('guns').children[GUNS.indexOf(g)]?.scrollIntoView({behavior:q?'auto':'smooth',inline:'center',block:'nearest'});hud()}}
const im={};for(const g of GUNS){const i=new Image;i.src=`img/g_${g.id}.webp`;im[g.id]=i;const b=document.createElement('button'),p=document.createElement('img');p.src=`img/i_${g.id}.webp`;p.alt='';b.append(p,g.n);b.onclick=()=>gun(g);$('guns').append(b)}
function setZoom(z){zoom=z;cam.style.transform=z>1?`scale(${z})`:''}function unscope(){scoped=false;setZoom(1);$('scope').classList.remove('on')}
$('scope').onclick=()=>{if(!G.z)return;scoped=!scoped;setZoom(scoped?G.z:1);$('scope').classList.toggle('on',scoped);snd('klik',.8)};
function reload(){const a=ammo[G.id]??G.m;if(relAt||a>=G.m||me.dead)return;relAt=now()+G.rl;unscope();snd('reload',.9,clamp(1100/G.rl,.75,1.1));hud()}
const gS=()=>Math.min(H*.74,Math.max(W,H)*.74),gP=()=>{const S=gS(),k=rec;return{S,x:W/2-S*(W<H?(G.mz[0]>.34?.28:.23):.19)+S*.05*k,y:H/2-S*.12+S*.075*k+S*.8*swt+(relAt?S*.24*Math.sin(Math.PI*clamp(1-(relAt-now())/G.rl,0,1)):0)}};
const muz=()=>{if(scoped)return{x:W/2,y:H*1.02};const p=gP();return{x:p.x+p.S*G.mz[0],y:p.y+p.S*G.mz[1]}};
function shoot(t){if(!match||match.over||t<match.go||me.dead||t<me.froz||t<nextShot||relAt)return;let a=ammo[G.id]??G.m;if(a<=0){snd('kosong',.8);nextShot=t+260;reload();return}
  if(G.spin){if(!spun){spun=t;return}if(t-spun<G.spin)return}
  ammo[G.id]=--a;nextShot=t+G.r;shotSnd(G);buzz(G.big?45:14);const g=G,m=muz(),S=Math.min(W,H)*.8,sp=(scoped?.2:1)*g.s*Math.min(W,H);const X=W/2+(Math.random()*2-1)*sp,Y=H/2+(Math.random()*2-1)*sp,ang=Math.atan2(X-m.x,m.y-Y);
  if(!scoped){fx.muzzle(g,m.x,m.y,S,ang);if(g.fx=='peluru'||g.fx=='sebar')fx.shell(g,m.x+S*.34,m.y+S*.22,S)}fx.shake(g.k*.13);rec=Math.min(1.5,rec+g.k*.42);recR+=(Math.random()-.5)*g.k*.05;
  const land=()=>{const h=under(X,Y),k=S*(h?clamp(h.q.h/H,.35,1):.62);fx.impact(g,X,Y,k,!!h?.a.pid,h?.head);if(g.fx=='roket'){pick(['boom1','boom2'],1);buzz([60,30,90]);const R=Math.min(W,H)*.34,gg=geo();for(const a of visT()){const q=box(a,gg),dx=Math.max(q.x-X,0,X-q.x-q.w),dy=Math.max(q.y-Y,0,Y-q.y-q.h),ds=Math.hypot(dx,dy);if(ds<R)hitT(a,g.d*(1-ds/R*.7),0,q,g)}}
    else if(h){let d=g.d;const f=h.q.h/H;if(g.dr==2)d*=clamp(f*1.5,.2,1);if(g.dr==1)d*=clamp(.45+f,.5,1);hitT(h.a,d*(h.head?1.6:1),h.head,h.q,g,X,Y);
      if(g.fx=='petir'){const gg=geo();let n=0;for(const a of visT())if(a!=h.a&&a.pid&&n++<2){const q=box(a,gg);fx.shot(g,{x:X,y:Y},{x:q.x+q.w/2,y:q.y+q.h*.4},S);fx.impact(g,q.x+q.w/2,q.y+q.h*.4,S*.6,1);hitT(a,g.d*.5,0,q,g)}}}};
  const late='es plasma roket'.includes(g.fx);fx.shot(g,m,{x:X,y:Y},S,late?land:null);if(!late)land();if(a<=0)setTimeout(()=>G==g&&reload(),g.r*.8);hud()}
function hitT(a,dm,hd,q,g,X=q.x+q.w/2,Y=q.y+q.h*.35){if(!a.pid)return;dm=Math.max(1,Math.round(dm));
  if(solo){if(a.out>now())return;a.hp-=dm;fx.dmg(X,Y,dm,!!hd);snd(hd?'head':'hit',.75);mark=1;markH=hd;if(a.hp<=0){a.hp=100;a.out=now()+1800;me.k++;gotKill('Target',hd)}return}
  const p=peers.get(a.pid);if(!p||p.x)return;fx.dmg(X,Y,dm,!!hd);snd(hd?'head':'hit',.75);mark=1;markH=hd;sendHit(p.id,dm,hd)}
let mark=0,markH=0,hv=0;
function say(t){const m=$('msg');txt(m,t);m.classList.remove('on');void m.offsetWidth;m.classList.add('on')}
function gotKill(n,hd){if(!solo)me.k++;const t=now();streak=t-lastKill<9000?streak+1:1;lastKill=t;snd('kill',.95);buzz([40,40,120]);say(streak>=4?'Ga ada obat':streak==3?'Tiga beruntun':streak==2?'Dua sekaligus':hd?'Kepala '+n:n+' tumbang');if(streak>1)snd('streak',.6);hud();beat()}
function feed(a,g,b,mine){const l=document.createElement('li'),i=document.createElement('img');i.src=`img/i_${g.id}.webp`;i.alt=g.n;if(mine)l.className='me';l.append(a,i,b);$('feed').append(l);while($('feed').children.length>4)$('feed').firstChild.remove();setTimeout(()=>l.remove(),5000)}
function hurt(v,g){hv=Math.min(1,hv+.35+v/70);snd('kena',.95,.92+Math.random()*.16);if(v>=30){snd('kaca',.6);fx.crack(.15+Math.random()*.7,.15+Math.random()*.6,Math.min(W,H)*(.55+v/140))}else if(Math.random()<.3)fx.crack(.1+Math.random()*.8,.1+Math.random()*.7,Math.min(W,H)*.4);
  if(g.fx=='roket'||g.fx=='sebar')pick(['boom2'],.7);if(g.fx=='petir')for(let i=0;i<4;i++)fx.add('spark_01',g.c,Math.random()*W,Math.random()*H,{l:.4,a:W*.5,z:W*.7});fx.shake(clamp(v/45,.25,.9));buzz(v>=30?[120,40,120]:[70]);hud()}
let reT;function die(p,G){me.dead=true;me.d++;fireDown=false;unscope();snd('mati',1);buzz([200,60,300]);feed(p.n,G,me.n,0);txt($('dby'),p.n);txt($('dw'),'pake '+G.n);$('dead').classList.add('on');let n=5;txt($('dcd'),n);clearInterval(reT);reT=setInterval(()=>{if(!match){clearInterval(reT);return}n--;txt($('dcd'),n);if(n<=0){clearInterval(reT);me.dead=false;me.hp=100;me.imm=now()+2500;ammo={};relAt=0;$('dead').classList.remove('on');snd('hidup',.8);say('Balik main');hud();beat()}},1000);hud()}

// ===== input
const down=e=>{e.preventDefault();wake();fireDown=true;$('fire').classList.add('on');shoot(now())},up=()=>{fireDown=false;spun=0;$('fire').classList.remove('on')};
$('fire').addEventListener('pointerdown',down);addEventListener('pointerup',up);addEventListener('pointercancel',up);$('game').addEventListener('pointerdown',e=>{if(e.target==$('game'))down(e)});
$('rel').onclick=reload;addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(scr!='game'||e.repeat)return;if(e.code=='Space')down(e);if(e.code=='KeyR')reload();if(e.code=='KeyZ')$('scope').click();if(e.code=='KeyQ'||e.code=='KeyE')gun(GUNS[(GUNS.indexOf(G)+(e.code=='KeyE'?1:12))%13])});addEventListener('keyup',e=>e.code=='Space'&&up());
$('bikin').onclick=()=>enter(String(10000+Math.floor(Math.random()*89999)));$('masuk').onclick=()=>{const k=$('kode').value.replace(/\D/g,'');if(k.length!=5){txt($('herr'),'Kode room itu 5 angka.');return}enter(k,false,true)};$('solo').onclick=()=>enter('',true);
$('keluar').onclick=leave;$('udah').onclick=()=>{if(solo){match.over=true;finish()}else if(confirm('Keluar dari permainan?'))leave()};$('lagi').onclick=()=>{show('lobby');lobby()};
$('bagi').onclick=async()=>{const u=location.origin+location.pathname+'?r='+room;try{if(navigator.share)await navigator.share({title:'DOR!',text:'Ayo main DOR! Kode room '+room,url:u});else{await navigator.clipboard.writeText(u);toast('Linknya udah kesalin')}}catch{}};
$('dur').onclick=e=>{const b=e.target.closest('button');if(!b)return;mins=+b.dataset.m;[...$('dur').children].forEach(x=>x.classList.toggle('on',x==b));snd('klik')};
$('mulai').onclick=()=>{wake();const i=uid();net.send('start',{i,s:mins*60});setTimeout(()=>net?.send('start',{i,s:mins*60}),400);begin(i,mins*60,4)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){up();return}if(camOk){if(!cam.srcObject?.active){camOk=false;startCam().catch(e=>toast(e.message))}else cam.play().catch(()=>{})}if(match)full();beat()});
addEventListener('pagehide',()=>net?.send('bye'));

// ===== gambar
function size(){W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,1.5);if(W*H*D*D>1.5e6)D=Math.sqrt(1.5e6/(W*H));const c=$('fx');c.width=W*D;c.height=H*D}addEventListener('resize',size);size();
let lt=now(),hb=0;function frame(){requestAnimationFrame(frame);const t=now(),dt=Math.min(.05,(t-lt)/1000);lt=t;if(scr!='game'&&scr!='scan')return;detect(t);const g=fx.g;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
  if(scr=='scan'){scanTick();const b=sc?.b;if(b){g.strokeStyle='#4dff7c';g.lineWidth=3;g.strokeRect(b.q.x,b.q.y,b.q.w,b.q.h)}return}
  if(!match)return;if(t>=match.end){finish();return}
  if(relAt&&t>=relAt){relAt=0;ammo[G.id]=G.m;hud()}
  if(fireDown&&(G.auto||G.spin))shoot(t);
  rec*=Math.exp(-dt*11);recR*=Math.exp(-dt*9);swt=Math.max(0,swt-dt*4.5);
  const sh=fx.sh*fx.sh,sx=sh*(Math.random()-.5)*34,sy=sh*(Math.random()-.5)*34;cam.style.transform=`translate(${sx*.6}px,${sy*.6}px) scale(${zoom*(1+sh*.03)})`;
  const S=Math.min(W,H)*.8;aim=under(W/2,H/2);const p=aim?.a.pid&&(solo?{n:'Target',hp:Math.max(0,aim.a.hp)}:peers.get(aim.a.pid));
  g.save();g.translate(sx,sy);
  if(solo||p){const a=aim?.a;if(p&&a&&!(p.x||a.out>t)){const q=aim.q,L=Math.min(26,q.w*.22);g.strokeStyle='#ff4e1a';g.lineWidth=3.5;g.beginPath();for(const[x,y,i,j]of[[q.x,q.y,1,1],[q.x+q.w,q.y,-1,1],[q.x,q.y+q.h,1,-1],[q.x+q.w,q.y+q.h,-1,-1]]){g.moveTo(x+i*L,y);g.lineTo(x,y);g.lineTo(x,y+j*L)}g.stroke()}}
  fx.step(dt,W,H);
  if(!scoped&&!me.dead){const P=gP(),i=im[G.id];if(i.complete){g.globalAlpha=1;g.save();const px=P.x+P.S*.75,py=P.y+P.S*.8;g.translate(px,py);g.rotate(recR+rec*.035+Math.sin(t/900)*.006+(relAt?.22*Math.sin(Math.PI*clamp(1-(relAt-t)/G.rl,0,1)):0));const z=1+rec*.05;g.scale(z,z);g.drawImage(i,-P.S*.75+Math.sin(t/1100)*2,-P.S*.8+Math.sin(t/760)*2.5,P.S,P.S);g.restore()}
    // kilat di depan moncong digambar lagi di atas senjata biar nyala
  }
  g.restore();
  if(scoped){const r=Math.min(W,H)*.44;g.fillStyle='#0b0908';g.beginPath();g.rect(0,0,W,H);g.moveTo(W/2+r,H/2);g.arc(W/2,H/2,r,0,6.28318,true);g.fill();g.strokeStyle='#0b0908';g.lineWidth=2;g.beginPath();g.moveTo(W/2-r,H/2);g.lineTo(W/2+r,H/2);g.moveTo(W/2,H/2-r);g.lineTo(W/2,H/2+r);g.stroke();g.fillStyle='#ff4e1a';g.beginPath();g.arc(W/2,H/2,3,0,7);g.fill()}
  else cross(g,t,!!p);
  fx.nums(dt,S);fx.glass(dt,W,H);
  if(mark>0){mark-=dt*4;const r=S*.045,q=S*.085*(1+(1-mark)*.25);g.globalAlpha=Math.max(0,mark);g.strokeStyle=markH?'#ffd21f':'#fff';g.lineWidth=5;g.lineCap='round';g.beginPath();for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){g.moveTo(W/2+a*r,H/2+b*r);g.lineTo(W/2+a*q,H/2+b*q)}g.stroke();g.globalAlpha=1}
  const tn=$('tname');if(aim&&!scoped&&!(p&&(p.x||aim.a.out>t))){const q=aim.q;tn.style.display='block';tn.className=p?'':'no';txt(tn,p?p.n+' '+Math.ceil(p.hp):'Bukan pemain');tn.style.left=clamp(q.x+q.w/2,60,W-60)+'px';tn.style.top=clamp(q.y-6,130,H*.6)+'px'}else tn.style.display='none';
  hv=Math.max(0,hv-dt*1.7);const lo=me.hp<30&&!me.dead;$('hurt').style.opacity=Math.max(hv,lo?.38+.12*Math.sin(t/260):0).toFixed(2);if(lo&&t-hb>2000){hb=t;snd('jantung',.6)}
  const r=Math.max(0,Math.ceil((match.end-Math.max(t,match.go))/1000));txt($('tm'),(r/60|0)+':'+String(r%60).padStart(2,'0'));$('tm').classList.toggle('lo',r<=20)}
function cross(g,t,on){const s=9+rec*16+(G.s*Math.min(W,H)*.6),c=on?'#ff4e1a':'#fff';g.lineCap='round';for(const[w,k]of[[7,'#15110e'],[3.5,c]]){g.strokeStyle=k;g.lineWidth=w;g.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(W/2+a*s,H/2+b*s);g.lineTo(W/2+a*(s+12),H/2+b*(s+12))}g.stroke();if(G.fx=='sebar'||G.fx=='roket'){g.beginPath();g.arc(W/2,H/2,s+20,0,7);g.stroke()}}g.fillStyle=c;g.beginPath();g.arc(W/2,H/2,2.6,0,7);g.fill()}
fx.load().catch(()=>{});$('nama').value=ls.g('dor-n')||'';if(/^\d{5}$/.test(Q.get('r')||''))$('kode').value=Q.get('r');requestAnimationFrame(frame);
if(loc)window.__t={me,peers,GUNS,fx,gun,shoot,get tr(){return tracks},get m(){return match},get ms(){return ms},sim,force(){nextShot=0},hurt,hit(d){gotHit(d,{id:'x',n:'x'})}};
