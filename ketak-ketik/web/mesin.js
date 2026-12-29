'use strict';
/* Mesin: pegas, suara, kursor lentur, kotak ketik, keyboard. Widgetnya ada di widget.js */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const acak=(a,b)=>a+Math.random()*(b-a), jepit=(v,a,b)=>Math.min(b,Math.max(a,v));
const tenang=matchMedia('(prefers-reduced-motion:reduce)').matches;
const PEGAS=CSS.supports('transition-timing-function','linear(0,1)')
  ?'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)'
  :'cubic-bezier(.3,1.6,.5,1)';
document.documentElement.style.setProperty('--pegas',PEGAS);
const anim=(el,kf,op)=>tenang?{finished:Promise.resolve(),cancel(){}}:el.animate(kf,op);

/* Satu putaran frame buat semuanya. Fungsi yang balikin false berhenti sendiri, jadi pas diam gak makan baterai. */
const detak=new Set();let jalan=0,lalu=0,berat=16,hemat=false; /* hemat: perangkat keteteran, riak antar tombol dimatiin */
function putar(t){const dt=jepit((t-lalu)/1000,.004,.034);if(t-lalu<200){berat+=(t-lalu-berat)*.03;if(berat>31)hemat=true}lalu=t;for(const f of [...detak])if(f(dt,t)===false)detak.delete(f);jalan=detak.size?requestAnimationFrame(putar):0}
function hidup(f){detak.add(f);if(!jalan){lalu=performance.now()-16;jalan=requestAnimationFrame(putar)}}

class Pegas{
  constructor(x=0,k=300,c=26){this.x=this.t=x;this.v=0;this.k=k;this.c=c}
  langkah(dt){const n=Math.ceil(dt/.007),h=dt/n;for(let i=0;i<n;i++){this.v+=((this.t-this.x)*this.k-this.v*this.c)*h;this.x+=this.v*h}
    if(Math.abs(this.v)<.02&&Math.abs(this.t-this.x)<.01){this.x=this.t;this.v=0;return false}return true}
  lompat(x){this.x=this.t=x;this.v=0}
}

/* Yang diingat antar kunjungan */
const S={sw:'topre',vol:80,bisu:false,gaya:'halus',lampu:null,catatan:null,rekor:0,coba:[]};
try{Object.assign(S,JSON.parse(localStorage.getItem('ketak-ketik')||'{}'))}catch(e){}
let tSimpan;const simpan=()=>{clearTimeout(tSimpan);tSimpan=setTimeout(()=>{try{localStorage.setItem('ketak-ketik',JSON.stringify(S))}catch(e){}},250)};

/* Suara. Satu file WAV per switch, diambil pas dibutuhin. peta.json nyimpen posisi tiap ketukan. */
const Suara={ctx:null,peta:null,mentah:{},jadi:{},antre:null,
  async siap(){this.peta=await(await fetch('suara/peta.json')).json();this.ambil(S.sw);this.ambil('widget')},
  ambil(n){return this.mentah[n]??=fetch('suara/'+n+'.wav').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{delete this.mentah[n];throw e})},
  async muat(n){if(this.jadi[n])return this.jadi[n];if(!this.ctx)return null;const b=await this.ambil(n);return this.jadi[n]??=await this.ctx.decodeAudioData(b.slice(0))},
  buka(){if(this.ctx){if(this.ctx.state!=='running')this.ctx.resume();return}
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    const c=this.ctx=new A({latencyHint:'interactive'});c.resume();
    this.induk=c.createGain();this.volume();const l=c.createDynamicsCompressor();l.threshold.value=-8;l.ratio.value=8;l.attack.value=.002;l.release.value=.09;this.induk.connect(l).connect(c.destination);
    const t=performance.now();for(const n of [S.sw,'widget'])this.muat(n).then(()=>{const a=this.antre;if(a&&a.n===n&&performance.now()-t<350){this.antre=null;this.main(...a.p)}}).catch(()=>{})},
  volume(){if(this.induk)this.induk.gain.setTargetAtTime(S.bisu?0:(S.vol/100)**1.6*1.25,this.ctx.currentTime,.015)},
  main(n,klip,{g=1,r=1,pan=0,tunda=0}={}){
    if(!this.ctx||!klip||S.bisu)return;const b=this.jadi[n];if(!b){this.antre={n,p:[n,klip,{g,r,pan}]};this.muat(n).catch(()=>{});return}
    const c=this.ctx,s=c.createBufferSource(),v=c.createGain();s.buffer=b;s.playbackRate.value=r;v.gain.value=g;let u=s.connect(v);
    if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;u=v.connect(p)}
    u.connect(this.induk);s.start(c.currentTime+tunda,klip[0],klip[1])},
  /* jenis: h huruf, s spasi, e enter, b hapus. Tiap tombol punya rekaman tetap, pitch sama kerasnya geser dikit biar gak kayak mesin. */
  tombol(jenis,naik,no,pan,tenaga=1,sw=S.sw){const p=this.peta?.[sw];if(!p)return;let d=naik?(p['u'+(jenis==='h'||jenis==='b'?'':jenis)]||p.u):p[jenis]||p.h;if(!d)return;
    this.main(sw,d[no%d.length],{g:tenaga*acak(.86,1.06),r:acak(.965,1.035),pan})},
  efek(n,o){const w=this.peta?.widget[n];this.main(w?'widget':'puas',w||this.peta?.puas[n],o)},
  /* suara gesekan yang nyambung terus: dipanggil tiap frame, berhenti sendiri kalo gak dipanggil lagi */
  lup:{},gesek(n,g,r=1){const k=this.peta?.puas[n],c=this.ctx;if(!c||!k||S.bisu)return;const b=this.jadi.puas;if(!b){this.muat('puas').catch(()=>{});return}const t=c.currentTime;let o=this.lup[n];
    if(!o){const s=c.createBufferSource(),v=c.createGain();s.buffer=b;s.loop=true;s.loopStart=k[0];s.loopEnd=k[0]+k[1];s.playbackRate.value=r;v.gain.value=0;s.connect(v).connect(this.induk);s.start(0,k[0]+Math.random()*k[1]);o=this.lup[n]={s,v}}
    o.v.gain.cancelScheduledValues(t);o.v.gain.setTargetAtTime(Math.min(1,g),t,.03);o.v.gain.setTargetAtTime(0,t+.09,.07);o.s.playbackRate.setTargetAtTime(r,t,.05);clearTimeout(o.t);o.t=setTimeout(()=>{o.s.stop();delete this.lup[n]},1200)}
};
Suara.siap().catch(()=>{});
for(const e of ['pointerdown','keydown','touchend'])addEventListener(e,()=>Suara.buka(),{capture:true,passive:true});

/* Kursor lentur: empat sudut, tiap sudut pegasnya sendiri. Sudut yang searah gerakan jalan duluan, sisanya nyusul, jadi melar pas ngebut. */
const GAYA={halus:{dpn:[1000,1],blk:[300,1]},karet:{dpn:[620,.38],blk:[330,.3]},ekor:{dpn:[1300,1],blk:[75,1]},balok:{dpn:[900,.8],blk:[330,.75]}};
class Kursor{
  constructor(wadah){const n='http://www.w3.org/2000/svg';this.svg=document.createElementNS(n,'svg');this.svg.setAttribute('class','kur');this.p=this.svg.appendChild(document.createElementNS(n,'path'));wadah.append(this.svg);
    this.s=[0,1,2,3].map(()=>({x:new Pegas(),y:new Pegas()}));this.ada=false;this.f=dt=>this.gambar(dt)}
  ke(x,y,w,h,snap){const s=this.s,T=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    if(!this.ada||snap||tenang){s.forEach((q,i)=>{q.x.lompat(T[i][0]);q.y.lompat(T[i][1])});this.ada=true}
    else{const cx=s.reduce((a,q)=>a+q.x.x,0)/4,cy=s.reduce((a,q)=>a+q.y.x,0)/4;let dx=x+w/2-cx,dy=y+h/2-cy;const d=Math.hypot(dx,dy);
      if(d>.5){dx/=d;dy/=d;const G=GAYA[S.gaya];s.forEach((q,i)=>{const ax=i===1||i===2?1:-1,ay=i>1?1:-1,m=jepit((ax*dx+ay*dy)/1.42/2+.5,0,1);
        const k=G.blk[0]+(G.dpn[0]-G.blk[0])*m*m,z=G.blk[1]+(G.dpn[1]-G.blk[1])*m;q.x.k=q.y.k=k*acak(.9,1.1);q.x.c=q.y.c=2*z*Math.sqrt(k);
        if(S.gaya==='karet')q.y.v-=acak(60,170)*(i<2?1:.35)})}
      s.forEach((q,i)=>{q.x.t=T[i][0];q.y.t=T[i][1]})}
    this.svg.classList.remove('diam');clearTimeout(this.d);this.d=setTimeout(()=>this.svg.classList.add('diam'),650);hidup(this.f)}
  gambar(dt){let a=false,d='';this.s.forEach((q,i)=>{a=q.x.langkah(dt)|q.y.langkah(dt)|a;d+=(i?'L':'M')+q.x.x.toFixed(1)+' '+q.y.x.toFixed(1)});this.p.setAttribute('d',d+'Z');return !!a}
}

/* Kotak ketik: bungkus <input>/<textarea> asli. Isinya tetap punya browser, tampilannya kita gambar ulang per huruf. */
const pisah=(()=>{const g=window.Intl&&Intl.Segmenter?new Intl.Segmenter('id',{granularity:'grapheme'}):null;return v=>g&&/[^\x00-\x7f]/.test(v)?[...g.segment(v)].map(x=>x.segment):Array.from(v)})();
class Ladang{
  static semua=[];static aktif=null;static saatKetik=[];
  constructor(el){this.el=el;this.multi=el.tagName==='TEXTAREA';const b=document.createElement('span');b.className='lad'+(this.multi?' multi':'');el.before(b);b.append(el);this.b=b;
    const buat=(c,p)=>{const d=document.createElement('div');d.className=c;p.append(d);return d};
    this.mir=buat('mir',b);this.mir.setAttribute('aria-hidden','true');this.gul=buat('gul',this.mir);this.kur=new Kursor(this.gul);this.hrf=buat('hrf',this.gul);this.lapis=buat('lapis',this.gul);
    this.ujung=document.createElement('span');this.ujung.textContent='\u200b';this.hrf.append(this.ujung);this.sp=[];this.ar=[];
    el.addEventListener('input',e=>{this.sinkron();if(e.isTrusted)Papan.dariInput(e,this)});
    el.addEventListener('focus',()=>{Ladang.pilih(this);this.letak()});el.addEventListener('blur',()=>{if(Ladang.aktif!==utama||this!==utama)this.b.classList.remove('aktif')});
    for(const n of ['keydown','pointerup','select','click'])el.addEventListener(n,()=>requestAnimationFrame(()=>this.letak()));
    el.addEventListener('scroll',()=>this.gulir());let lebar=0;new ResizeObserver(()=>{if(b.clientWidth!==lebar){lebar=b.clientWidth;this.letak(true)}}).observe(b);
    Ladang.semua.push(this);this.sinkron(true)}
  static pilih(l){Ladang.aktif=l;for(const o of Ladang.semua)o.b.classList.toggle('aktif',o===l)}
  gulir(){this.gul.style.transform=`translate(${-this.el.scrollLeft}px,${-this.el.scrollTop}px)`}
  kotak(s){return{x:s.offsetLeft,y:s.offsetTop,w:s.offsetWidth,h:s.offsetHeight}}
  hantu(t,k){const i=document.createElement('i');i.textContent=t;i.style.cssText=`left:${k.x}px;top:${k.y}px;line-height:${k.h}px;height:${k.h}px`;this.lapis.append(i);return i}
  sinkron(cepat){const a=this.ar,b=pisah(this.el.value);let p=0,s=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;while(s<a.length-p&&s<b.length-p&&a[a.length-1-s]===b[b.length-1-s])s++;
    const buang=this.sp.slice(p,a.length-s),masuk=b.slice(p,b.length-s),hid=!cepat&&!tenang;
    if(hid&&buang.length){const banyak=buang.length>1;buang.slice(0,60).forEach((x,i)=>{if(!x.textContent.trim())return;const h=this.hantu(x.textContent,this.kotak(x)),d=banyak?acak(420,700):230;
      h.animate(banyak?[{transform:'none',opacity:1},{transform:`translate(${acak(-18,18)}px,-10px) rotate(${acak(-12,12)}deg)`,opacity:1,offset:.22,easing:'cubic-bezier(.5,0,.9,.5)'},{transform:`translate(${acak(-50,50)}px,${acak(90,170)}px) rotate(${acak(-110,110)}deg)`,opacity:0}]
        :[{transform:'none',opacity:1},{transform:`translate(${acak(4,12)}px,.35em) rotate(${acak(10,34)}deg) scale(.5)`,opacity:0}],{duration:d,delay:banyak?i*7:0,easing:'ease-out',fill:'both'}).finished.then(()=>h.remove(),()=>h.remove())})}
    buang.forEach(x=>x.remove());
    const ref=this.sp[a.length-s]||this.ujung,baru=masuk.map(c=>{const x=document.createElement('span');x.textContent=c;ref.before(x);return x});
    this.sp.splice(p,a.length-s-p,...baru);this.ar=b;
    if(hid&&baru.length<=24)baru.forEach((x,i)=>{if(!x.textContent.trim())return;x.className='h';const h=this.hantu(x.textContent,this.kotak(x));
      const z=()=>{h.remove();x.classList.remove('h')};h.animate([{transform:`translateY(.5em) rotate(${acak(-26,26)}deg) scale(.3)`,opacity:0},{opacity:1,offset:.12},{transform:'none',opacity:1}],{duration:430,delay:i*14,easing:PEGAS,fill:'both'}).finished.then(z,z)});
    this.letak(cepat);return masuk}
  letak(snap){const {selectionStart:m,selectionEnd:n,selectionDirection:arah,value:v}=this.el;let j=0;const di=q=>{let i=0,c=0;while(c<q&&i<this.ar.length)c+=this.ar[i++].length;return i};
    const i0=di(m??v.length),i1=di(n??v.length);this.sp.forEach((x,i)=>x.classList.toggle('s',i>=i0&&i<i1));const i=arah==='backward'?i0:i1,s=this.sp[i]||this.ujung,k=this.kotak(s);
    const u=parseFloat(getComputedStyle(this.hrf).fontSize),h=u*1.02,lb=this.hrf.clientWidth;let w=Math.max(2,u*.055),x=k.x-w/2-1.5;
    if(S.gaya==='balok'){w=s===this.ujung||s.textContent==='\n'?u*.5:k.w-3;x=k.x+1.5}
    if(this.multi)x=Math.min(x,lb-w-2);
    this.kur.svg.style.setProperty('--o',S.gaya==='balok'?.42:1);
    if(document.activeElement!==this.el){if(this.multi){const y0=k.y,y1=k.y+k.h,H=this.el.clientHeight;if(y1>this.el.scrollTop+H)this.el.scrollTop=y1-H+6;else if(y0<this.el.scrollTop)this.el.scrollTop=y0-4}else{const cs=getComputedStyle(this.el),W=this.el.clientWidth-parseFloat(cs.paddingLeft)*2;if(k.x>this.el.scrollLeft+W)this.el.scrollLeft=k.x-W+20;else if(k.x<this.el.scrollLeft)this.el.scrollLeft=Math.max(0,k.x-20)}}
    this.gulir();this.kur.ke(x,k.y+(k.h-h)/2,w,h,snap)}
  ketik(c){const e=this.el;if(e.maxLength>0&&e.value.length-(e.selectionEnd-e.selectionStart)+c.length>e.maxLength)return this.tolak();e.setRangeText(c,e.selectionStart,e.selectionEnd,'end');e.dispatchEvent(new Event('input',{bubbles:true}));terketik(c)}
  mundur(){const e=this.el;let a=e.selectionStart,b=e.selectionEnd;if(a===b){if(!a)return;let c=0;for(const x of this.ar){if(c+x.length>=a)break;c+=x.length}a=c}e.setRangeText('',a,b,'end');e.dispatchEvent(new Event('input',{bubbles:true}))}
  geser(n,pilih){const e=this.el;let p=e.selectionEnd;if(typeof n==='string'){const k=this.kotak(this.sp[Math.min(p,this.sp.length)]||this.ujung),y=k.y+(n==='atas'?-k.h*.8:k.h*1.6);let t=null,d=1e9;[...this.sp,this.ujung].forEach((s,i)=>{const q=this.kotak(s);if(y>=q.y-4&&y<=q.y+q.h*1.25&&Math.abs(q.x-k.x)<d){d=Math.abs(q.x-k.x);t=i}});p=t??(n==='atas'?0:e.value.length)}else p=jepit(p+n,0,e.value.length);e.setSelectionRange(p,p);this.letak()}
  isi(v,cepat){this.el.value=v;this.el.setSelectionRange(v.length,v.length);this.sinkron(cepat)}
  tolak(){anim(this.b,[{transform:'none'},{transform:'translateX(7px)'},{transform:'translateX(-5px)'},{transform:'none'}],{duration:220})}
}
const terketik=c=>{for(const f of Ladang.saatKetik)f(c)};

/* Keyboard di layar */
const BARIS=[
 ['Backquote|`|~|1|x','Digit1|1|!||x','Digit2|2|@||x','Digit3|3|#||x','Digit4|4|$||x','Digit5|5|%||x','Digit6|6|^||x','Digit7|7|&||x','Digit8|8|*||x','Digit9|9|(||x','Digit0|0|)||x','Minus|-|_||x','Equal|=|+||x','Backspace|Hapus||2|x b'],
 ['Tab|Tab||1.5|x b',...'QWERTYUIOP'.split('').map(c=>`Key${c}|${c}`),'BracketLeft|[|{||x','BracketRight|]|}||x','Backslash|\\|||1.5|x'],
 ['CapsLock|Caps||1.75|x b',...'ASDFGHJKL'.split('').map(c=>`Key${c}|${c}`),"Semicolon|;|:||x","Quote|'|\"||x",'Enter|Enter||2.25|x t'],
 ['ShiftLeft|Shift||2.25|x b','ShiftLeft|shiftHP||1.5|m b',...'ZXCVBNM'.split('').map(c=>`Key${c}|${c}`),'Comma|,|<||x','Period|.|>||x','Slash|/|?||x','ShiftRight|Shift||2.75|x b','Backspace|hapusHP||1.5|m b'],
 ['ControlLeft|Ctrl||1.5|x b','AltLeft|Alt||1.5|x b','Comma|,|<|1.2|m b','Space||| 8|','Period|.|>|1.2|m b','ArrowLeft|kiri||1|x b','ArrowUp|atas||1|x b','ArrowDown|bawah||1|x b','ArrowRight|kanan||1|x b','Enter|Enter||2|m t']];
const PANAH={hapusHP:'M9 6h11v12H9l-6-6zM12.500 9.500l4 5M16.500 9.500l-4 5',shiftHP:'M12 5l7 7h-4v6H9v-6H5z',kiri:'M14 5l-7 7 7 7',kanan:'M10 5l7 7-7 7',atas:'M5 14l7-7 7 7',bawah:'M5 10l7 7 7-7'};
const Papan={el:$('#papan'),peta:{},data:{},shift:false,caps:false,tekanKe:new Map(),terakhir:0,hw:0,
  bikin(){BARIS.forEach((b,y)=>{const r=document.createElement('div');r.className='baris'+(y===2?' dua':'');b.forEach(d=>{let [kode,l,g,u,kl='']=d.split('|');if(kode==='Backslash')[l,g,u,kl]=['\\','|','1.5','x'];
      const k=document.createElement('button');k.type='button';k.tabIndex=-1;k.className='k '+kl;k.dataset.k=kode;k.style.setProperty('--u',(u||'1').trim()||1);k.setAttribute('aria-label',{hapusHP:'Hapus',shiftHP:'Shift'}[l]||l||'Spasi');
      const t=document.createElement('span');t.className='tup';const h=document.createElement('b');if(PANAH[l])h.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="${PANAH[l]}"/></svg>`;else h.textContent=l;t.append(h);
      if(g&&g.trim()){const s=document.createElement('small');s.textContent=g;t.append(s)}k.append(t);r.append(k);(this.peta[kode]??=[]).push(k);this.data[kode]??={l,g,y}});this.el.append(r)});
    this.el.addEventListener('pointerdown',e=>{const k=e.target.closest('.k');if(!k||e.button)return;e.preventDefault();Otomatis.henti(true);const c=k.dataset.k;this.jari.set(e.pointerId,c);this.turun(c);this.isi(c);
      if(/Back|Arrow/.test(c)){clearTimeout(this.ul);const u=()=>{this.isi(c);this.ul=setTimeout(u,55)};this.ul=setTimeout(u,420)}});
    for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{const c=this.jari.get(e.pointerId);if(c){this.jari.delete(e.pointerId);clearTimeout(this.ul);this.naik(c)}});
    this.el.addEventListener('click',e=>{const k=e.target.closest('.k');if(k&&!e.detail){this.ketuk(k.dataset.k);this.isi(k.dataset.k)}});this.el.addEventListener('contextmenu',e=>e.preventDefault())},
  jari:new Map(),
  jenis:c=>c==='Space'?'s':c==='Enter'||c==='NumpadEnter'?'e':c==='Backspace'?'b':'h',
  no:c=>{let n=0;for(const h of c)n=n*7+h.charCodeAt(0);return n},
  posisi(k){if(!this.lebar||this.lebarW!==innerWidth){this.lebarW=innerWidth;const p=this.el.getBoundingClientRect();this.lebar=p.width;for(const q of $$('.k',this.el)){const r=q.getBoundingClientRect();q._x=r.left-p.left+r.width/2;q._y=r.top-p.top+r.height/2;q._ada=r.width>0}}return k},
  /* makin cepat jeda antar ketukan, makin dangkal dan keras. Jadi gerakannya gak pernah persis sama. */
  turun(c,diam){const now=performance.now(),jeda=now-this.terakhir;this.terakhir=now;const kk=this.peta[c],k=kk?.find(q=>(this.posisi(q),q._ada))||kk?.[0];const pan=k?jepit((k._x/this.lebar-.5)*.8,-.4,.4):0;
    if(k){k.style.setProperty('--dlm',(jeda<110?acak(3.5,5):acak(5,7)).toFixed(1)+'px');kk.forEach(q=>q.classList.add('d'));this.riak(k)}
    if(!diam)Suara.tombol(this.jenis(c),false,this.no(c),pan,jeda<110?1.05:acak(.82,1));this.tekanKe.set(c,pan)},
  naik(c,diam){if(!this.tekanKe.has(c))return;const pan=this.tekanKe.get(c);this.tekanKe.delete(c);this.peta[c]?.forEach(q=>q.classList.remove('d'));if(!diam)Suara.tombol(this.jenis(c),true,this.no(c),pan,.8)},
  ketuk(c,diam,lama=acak(55,105)){this.turun(c,diam);setTimeout(()=>this.naik(c,diam),lama)},
  riak(k){if(tenang||hemat||!this.tampak)return;const R=this.lebar*.115;for(const q of this.semua??=$$('.k',this.el)){if(q===k||!q._ada||q.classList.contains('d'))continue;const d=Math.hypot(q._x-k._x,(q._y-k._y)*1.1);if(d>R)continue;const a=(1-d/R)*3.2+.4;q.firstChild.animate([{transform:'none'},{transform:`translateY(${a}px)`,offset:.3},{transform:`translateY(${-a*.3}px)`,offset:.65},{transform:'none'}],{duration:acak(240,320),delay:d*.35,easing:'ease-out'})}},
  huruf(c){const d=this.data[c];if(!d||!d.l)return c==='Space'?' ':null;if(c.startsWith('Key'))return this.shift!==this.caps?d.l:d.l.toLowerCase();if(d.l.length>1)return null;return this.shift&&d.g?d.g:d.l},
  tuju(){const a=Ladang.aktif;if(a&&a!==utama&&document.activeElement===a.el)return a;return utama},
  isi(c){const f=this.tuju();if(c==='Backspace')return f.mundur();if(c==='Enter'){if(f.multi)return f.ketik('\n');return f.el.form?.requestSubmit()}
    if(c==='ArrowLeft')return f.geser(-1);if(c==='ArrowRight')return f.geser(1);if(c==='ArrowUp')return f.geser('atas');if(c==='ArrowDown')return f.geser('bawah');
    if(c==='CapsLock'){this.caps=!this.caps;return this.tanda()}if(/^Shift/.test(c)){this.shift=!this.shift;return this.tanda()}
    const h=this.huruf(c);if(h){f.ketik(h);if(this.shift){this.shift=false;this.tanda()}}},
  tanda(){this.peta.CapsLock.forEach(k=>k.classList.toggle('kunci',this.caps));for(const c of ['ShiftLeft','ShiftRight'])this.peta[c].forEach(k=>k.classList.toggle('kunci',this.shift))},
  kodeDari(ch){if(!ch)return null;if(ch===' '||ch==='\u00a0')return 'Space';if(ch==='\n')return 'Enter';const u=ch.toUpperCase();if(/^[A-Z]$/.test(u))return 'Key'+u;return Object.keys(this.data).find(c=>this.data[c].l===ch||this.data[c].g===ch)||'KeyG'},
  /* keyboard HP gak ngirim nama tombol, jadi bunyinya ditebak dari huruf yang masuk */
  dariInput(e){if(e.inputType?.startsWith('insert')&&e.data)terketik(e.data.slice(-1));if(performance.now()-this.hw<90)return;this.ketuk(e.inputType?.startsWith('delete')?'Backspace':this.kodeDari(e.inputType==='insertLineBreak'?'\n':(e.data||'').slice(-1))||'KeyG')}
};
addEventListener('keydown',e=>{if(!e.code||e.key==='Unidentified'||e.key==='Process'){if(e.key!=='Enter')return}const c=e.code||'Enter';Papan.hw=performance.now();if(e.repeat)return;
  const a=document.activeElement,bebas=!a||a===document.body;
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&bebas&&Papan.tampak&&(e.key.length===1&&e.key!==' '||e.key==='Backspace')){Otomatis.henti(true);utama.el.focus({preventScroll:true})}
  if(e.key==='CapsLock')setTimeout(()=>{Papan.caps=e.getModifierState('CapsLock');Papan.tanda()});
  Papan.turun(c)},true);
addEventListener('keyup',e=>{if(e.code||e.key==='Enter')Papan.naik(e.code||'Enter')},true);
addEventListener('blur',()=>{for(const c of [...Papan.tekanKe.keys()])Papan.naik(c,true)});

/* Ngetik sendiri dengan irama orang: jeda beda-beda, mikir habis spasi, kadang typo terus dibenerin */
const Otomatis={id:0,demo:false,
  jeda(a,b){let t=88*Math.exp(acak(-.45,.5));if(a===b)t*=.75;if(a===' ')t*=acak(1,1.9);if(/[,.!?]/.test(a))t*=acak(2.5,4.5);if(Math.random()<.05)t+=acak(150,380);return t},
  tetangga:{a:'s',i:'o',e:'r',n:'m',t:'y',k:'l',u:'i',r:'t',s:'d',o:'p'},
  async mulai(kal,demo){const id=++this.id,tunggu=t=>new Promise(r=>setTimeout(r,t)),mati=()=>id!==this.id;this.demo=demo;Ladang.pilih(utama);$('#auto').setAttribute('aria-pressed',!demo);$('#auto').textContent=demo?'Ketik sendiri':'Berhenti';
    if(!demo)utama.isi('');const ket=(c)=>{Papan.ketuk(Papan.kodeDari(c),demo);if(demo){const e=utama.el;e.setRangeText(c,e.value.length,e.value.length,'end');utama.sinkron()}else utama.ketik(c)},hap=()=>{Papan.ketuk('Backspace',demo);utama.mundur()};
    for(let n=0;;n++){const s=kal[n%kal.length];let a='';await tunggu(500);if(mati())return;
      for(const c of s){await tunggu(this.jeda(a,c));if(mati())return;while(!Papan.tampak||document.hidden){await tunggu(300);if(mati())return}
        if(this.tetangga[c]&&Math.random()<.035){ket(this.tetangga[c]);await tunggu(acak(200,360));if(mati())return;hap();await tunggu(acak(90,170));if(mati())return}
        ket(c);a=c}
      await tunggu(1700);if(mati())return;
      if(Math.random()<.5)utama.isi('');else while(utama.el.value){hap();await tunggu(acak(26,62));if(mati())return}}},
  henti(bersih){if(!this.id||this.stop)return;const d=this.demo,nyala=d||$('#auto').getAttribute('aria-pressed')==='true';if(!nyala)return;this.id++;this.demo=false;$('#auto').setAttribute('aria-pressed',false);$('#auto').textContent='Ketik sendiri';if(d&&bersih)utama.isi('')}
};
