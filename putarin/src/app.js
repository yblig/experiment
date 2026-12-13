import { native } from './lib/native.js';
import { haptics } from './lib/haptics.js';
import { storage } from './lib/storage.js';
import { Share } from '@capacitor/share';
import { registerPlugin } from '@capacitor/core';
const KeepAlive = registerPlugin('KeepAlive');
import jsmediatags from 'jsmediatags/dist/jsmediatags.min.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>!isFinite(s)?'0:00':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const el=$('au');el.crossOrigin='anonymous';
const AEV=['play','pause','ended','error','timeupdate','loadedmetadata','stalled','waiting','playing'];
// One object the whole app talks to. Plays files/streams in <audio>, or full songs in the official YouTube player.
class Player extends EventTarget{
  constructor(){super();this.mode='el';this._ys='';for(const ev of AEV)el.addEventListener(ev,()=>{if(this.mode==='el')this.dispatchEvent(new Event(ev))})}
  get src(){return this.mode==='yt'?this._ys:el.src}
  set src(v){v=String(v);if(v.startsWith('yt:')){this.mode='yt';el.pause();el.removeAttribute('src');try{el.load()}catch(e){}this._ys=v;YTW.load(v.slice(3))}else{if(this.mode==='yt')YTW.stop();this.mode='el';this._ys='';el.src=v}}
  removeAttribute(a){if(a!=='src')return;if(this.mode==='yt'){YTW.stop();this._ys='';this.mode='el'}else el.removeAttribute('src')}
  get currentTime(){return this.mode==='yt'?YTW.time():el.currentTime}set currentTime(t){if(this.mode==='yt')YTW.seek(t);else el.currentTime=t}
  get duration(){return this.mode==='yt'?YTW.dur():el.duration}
  get paused(){return this.mode==='yt'?YTW.paused:el.paused}
  get ended(){return this.mode==='yt'?YTW.ended:el.ended}
  get readyState(){return this.mode==='yt'?4:el.readyState}
  get volume(){return el.volume}set volume(v){el.volume=v;YTW.vol(v)}
  get muted(){return el.muted}set muted(m){el.muted=m;YTW.mute(m)}
  get playbackRate(){return el.playbackRate}set playbackRate(r){el.playbackRate=r;YTW.rate(r)}
  get defaultPlaybackRate(){return el.defaultPlaybackRate}set defaultPlaybackRate(r){el.defaultPlaybackRate=r}
  set crossOrigin(v){el.crossOrigin=v}
  play(){return this.mode==='yt'?YTW.play():el.play()}
  pause(){if(this.mode==='yt')YTW.pause();else el.pause()}
  load(){if(this.mode==='el')el.load()}
}
for(const ev of AEV)Object.defineProperty(Player.prototype,'on'+ev,{set(fn){const k='_h'+ev;if(this[k])this.removeEventListener(ev,this[k]);this[k]=fn;if(fn)this.addEventListener(ev,fn)},get(){return this['_h'+ev]}});
const YTW={p:null,ready:null,paused:true,ended:false,want:false,timer:0,meta:false,
  init(){if(this.ready)return this.ready;this.ready=new Promise((ok,no)=>{window.onYouTubeIframeAPIReady=()=>{this.p=new YT.Player('ytFrame',{width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,modestbranding:1,controls:1,fs:0,origin:location.origin},events:{onReady:()=>{this.vol(el.volume);ok()},onStateChange:e=>this.state(e.data),onError:e=>ytError(e.data)}})};
    const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';sc.onerror=()=>{this.ready=null;no(new Error('yt'))};document.head.appendChild(sc)});return this.ready},
  async load(id){this.ended=false;this.paused=true;this.meta=false;showYT(true);try{await this.init()}catch(e){ytError(-1);return}if(au.mode!=='yt'||au._ys!=='yt:'+id)return;if(this.want)this.p.loadVideoById(id);else this.p.cueVideoById(id);this.rate(el.playbackRate)},
  ev(n){if(au.mode==='yt')au.dispatchEvent(new Event(n))},
  state(st){if(st===1){this.ended=false;if(this.paused){this.paused=false;this.ev('play');this.ev('playing')}if(!this.meta){this.meta=true;this.ev('loadedmetadata')}this.tick()}
    else if(st===2){if(!this.paused){this.paused=true;this.ev('pause')}}
    else if(st===0){this.ended=true;if(!this.paused){this.paused=true;this.ev('pause')}this.ev('ended')}
    else if(st===3)this.ev('waiting')},
  tick(){clearInterval(this.timer);this.timer=setInterval(()=>{if(au.mode!=='yt'||this.paused){clearInterval(this.timer);return}this.ev('timeupdate')},250)},
  time(){try{return this.p&&this.p.getCurrentTime?this.p.getCurrentTime()||0:0}catch(e){return 0}},
  dur(){try{return this.p&&this.p.getDuration?this.p.getDuration()||0:0}catch(e){return 0}},
  seek(t){try{this.p&&this.p.seekTo(t,true)}catch(e){}},
  play(){this.want=true;try{if(this.p&&this.p.playVideo)this.p.playVideo()}catch(e){}return Promise.resolve()},
  pause(){this.want=false;try{this.p&&this.p.pauseVideo()}catch(e){}},
  stop(){this.want=false;try{this.p&&this.p.stopVideo()}catch(e){}this.paused=true;clearInterval(this.timer);showYT(false)},
  vol(v){try{this.p&&this.p.setVolume&&this.p.setVolume(Math.round(v*100))}catch(e){}},
  mute(m){try{this.p&&(m?this.p.mute():this.p.unMute())}catch(e){}},
  rate(r){try{this.p&&this.p.setPlaybackRate&&this.p.setPlaybackRate(r)}catch(e){}}};
const au=new Player();
function showYT(on){$('ytBox').classList.toggle('on',on);placeYT()}
function placeYT(){const b=$('ytBox');if(!b.classList.contains('on'))return;const full=$('full').classList.contains('on');b.classList.toggle('infull',full);
  if(full){const r=$('fCv').getBoundingClientRect();const w=Math.max(r.width,300),h=Math.max(w*9/16,200);b.style.cssText=`left:${r.left+r.width/2-w/2}px;top:${r.top+r.height/2-h/2}px;width:${w}px;height:${h}px`}else b.style.cssText=''}
addEventListener('resize',placeYT);
function ytError(code){const s=song(S.cur);if(!s)return;if(au.mode!=='yt'){return}
  s.ytBad=true;if(S.ytmap[s.id])S.ytmap[s.id]=null;saveKV();toast(code===-1?'Player YouTube gak kebuka, pake preview dulu':'Video YouTube nya gak bisa diputer di app, pake preview');load(s.id)}

// ---------- storage (IndexedDB, falls back to memory) ----------
let idb=null;const mem={songs:new Map(),kv:new Map()};
function openDB(){return new Promise(ok=>{try{const r=indexedDB.open('putarin',1);r.onupgradeneeded=()=>{r.result.createObjectStore('songs',{keyPath:'id'});r.result.createObjectStore('kv',{keyPath:'k'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch(e){ok(null)}})}
const tx=(st,mode,fn)=>new Promise((ok,no)=>{const t=idb.transaction(st,mode);const r=fn(t.objectStore(st));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)});
async function put(st,v){if(idb)try{return await tx(st,'readwrite',s=>s.put(v))}catch(e){toast('Penyimpanan penuh atau error')}mem[st].set(v.id||v.k,v)}
async function del(st,k){if(idb)try{return await tx(st,'readwrite',s=>s.delete(k))}catch(e){}mem[st].delete(k)}
async function all(st){if(idb)try{return await tx(st,'readonly',s=>s.getAll())}catch(e){}return [...mem[st].values()]}

// ---------- state ----------
const S={songs:new Map(),liked:[],pls:[],view:{t:'all'},ctx:null,order:[],idx:-1,uq:[],shuf:false,rep:'off',vol:.8,cur:null,sel:null,plays:{},hist:[],listen:0,rate:1,eq:{b:0,m:0,t:0,p:'normal'},norm:false,fade:true,acc:'#ff4f7b',pos:0,ab:null,sleep:null,selMode:false,picked:new Set(),nonstop:true,ytKey:'',full:true,ytmap:{},online:new Map(),omc:{},fav:[],srch:[],noExp:false,saver:false,theme:'dark',onb:false,nav:[]};
const saveKV=()=>put('kv',{k:'state',liked:S.liked,pls:S.pls,shuf:S.shuf,rep:S.rep,vol:S.vol,last:S.cur,plays:S.plays,hist:S.hist,listen:S.listen,rate:S.rate,eq:S.eq,norm:S.norm,fade:S.fade,acc:S.acc,pos:S.pos,omc:S.omc,fav:S.fav,srch:S.srch,noExp:S.noExp,saver:S.saver,theme:S.theme,onb:S.onb,nonstop:S.nonstop,ytKey:S.ytKey,full:S.full,ytmap:S.ytmap});
const urls=new Map();
const coverURL=s=>{if(!s)return null;if(!s.cover&&s.coverUrl)return S.saver&&s.coverSmall?s.coverSmall:s.coverUrl;if(!s.cover)return null;if(!urls.has(s.id))urls.set(s.id,URL.createObjectURL(s.cover));return urls.get(s.id)};
function cvHTML(s,label){const u=coverURL(s);if(u)return `<img src="${esc(u)}" alt="" loading="lazy">`;const h=hue(s?s.title:label||'x');return `<div style="width:100%;height:100%;display:grid;place-items:center;background:linear-gradient(135deg,hsl(${h} 60% 45%),hsl(${(h+50)%360} 70% 30%))"><svg class="i"><use href="#i-note"/></svg></div>`}
const isLiked=id=>S.liked.includes(id);

// ---------- upload ----------
let tagsP=null;
const loadTags=async()=>jsmediatags;
const readTags=(lib,f)=>new Promise(ok=>{if(!lib)return ok({});lib.read(f,{onSuccess:r=>ok(r.tags||{}),onError:()=>ok({})})});
const getDur=b=>new Promise(ok=>{const a=new Audio(),u=URL.createObjectURL(b);a.preload='metadata';a.onloadedmetadata=()=>{ok(a.duration);URL.revokeObjectURL(u)};a.onerror=()=>{ok(0);URL.revokeObjectURL(u)};a.src=u});
async function addFiles(files){
  const ex=[];for(const f of files){if(/\.zip$/i.test(f.name)||/zip/.test(f.type)){try{toast('Lagi buka ZIP…');const {unzipSync}=await import('fflate');const z=unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:x=>/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(x.name)&&!/__MACOSX/.test(x.name)});
    for(const [n,d] of Object.entries(z)){const nm=n.split('/').pop();ex.push(new File([d],nm,{type:/\.mp3$/i.test(nm)?'audio/mpeg':'audio/'+nm.split('.').pop().toLowerCase()}))}}catch(e){toast('ZIP nya gak kebaca')}}else ex.push(f)}
  files=ex.filter(f=>/audio|mpeg/.test(f.type)||/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name));
  if(!files.length){toast('Pilih file MP3 ya');return}
  toast('Nambahin '+files.length+' lagu…');const lib=await loadTags();const added=[];let dups=0;
  for(const f of files){
    if([...S.songs.values()].some(x=>x.blob&&x.blob.size===f.size&&(x.fname===f.name||!x.fname))){dups++;continue}
    const t=await readTags(lib,f);let title=t.title,artist=t.artist;
    if(!title){const n=f.name.replace(/\.[^.]+$/,'');const m=n.split(' - ');if(m.length>1&&!artist){artist=m[0];title=m.slice(1).join(' - ')}else title=n}
    let cover=null;if(t.picture&&t.picture.data){try{cover=new Blob([new Uint8Array(t.picture.data)],{type:t.picture.format||'image/jpeg'})}catch(e){}}
    let lyr=null;const tl=t.lyrics&&(t.lyrics.lyrics||t.lyrics);if(typeof tl==='string'&&tl.trim())lyr=parseLRC(tl,'tag');
    const s={id:uid(),fname:f.name,lyrics:lyr,title:title.trim(),artist:(artist||'Artis gak dikenal').trim(),album:(t.album||'').trim(),dur:await getDur(f),added:Date.now(),blob:f,cover};
    await put('songs',s);S.songs.set(s.id,s);added.push(s.id);
  }
  if(S.view.t==='pl'){const p=S.pls.find(p=>p.id===S.view.id);if(p){p.songs.push(...added);saveKV()}}
  toast(added.length+' lagu masuk'+(dups?', '+dups+' dilewatin karena udah ada':''));render();
}
$('fIn').onchange=e=>{addFiles(e.target.files);e.target.value=''};
let dc=0;
addEventListener('dragenter',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){dc++;$('drop').classList.add('on')}});
addEventListener('dragleave',()=>{if(--dc<=0){dc=0;$('drop').classList.remove('on')}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dc=0;$('drop').classList.remove('on');if(e.dataTransfer.files.length)addFiles(e.dataTransfer.files)});

// ---------- views ----------
function listOf(v){
  if(v.t==='liked')return S.liked.filter(id=>hasSong(id));
  if(v.t==='pl'){const p=S.pls.find(p=>p.id===v.id);return p?p.songs.filter(id=>hasSong(id)):[]}
  if(v.t==='recent')return [...new Set(S.hist.map(h=>h.id))].filter(id=>hasSong(id));
  if(v.t==='top')return Object.keys(S.plays).filter(id=>hasSong(id)&&S.plays[id]>0).sort((a,b)=>S.plays[b]-S.plays[a]);
  if(v.t==='artist')return [...S.songs.values()].filter(s=>s.artist===v.id).sort((a,b)=>a.title.localeCompare(b.title)).map(s=>s.id);
  if(v.t==='artists'||v.t==='stats'||v.t==='home'||v.t==='lib')return [];
  if(v.t==='fresh')return [...S.songs.values()].filter(s=>Date.now()-s.added<14*864e5).sort((a,b)=>b.added-a.added).map(s=>s.id);
  if(v.t==='never')return [...S.songs.values()].filter(s=>!S.plays[s.id]).sort((a,b)=>b.added-a.added).map(s=>s.id);
  if(ONLINE_T.has(v.t)||v.t==='search'){const o=OV[vKey(v)];return o&&o.ids?o.ids.filter(id=>hasSong(id)&&!(S.noExp&&song(id).explicit)):[]}
  return [...S.songs.values()].sort((a,b)=>b.added-a.added).map(s=>s.id);
}
function viewIds(){
  let ids=listOf(S.view);const q=$('q').value.trim().toLowerCase(),so=$('sort').value;
  if(q)ids=ids.filter(id=>{const s=song(id);return (s.title+' '+s.artist+' '+s.album+' '+(s.lyrics?s.lyrics.lines.map(l=>l.text).join(' '):'')).toLowerCase().includes(q)});
  const g=id=>song(id);
  if(so==='added')ids=[...ids].sort((a,b)=>g(b).added-g(a).added);
  if(so==='title')ids=[...ids].sort((a,b)=>g(a).title.localeCompare(g(b).title));
  if(so==='artist')ids=[...ids].sort((a,b)=>g(a).artist.localeCompare(g(b).artist)||g(a).title.localeCompare(g(b).title));
  if(so==='plays')ids=[...ids].sort((a,b)=>(S.plays[b]||0)-(S.plays[a]||0));
  if(so==='dur')ids=[...ids].sort((a,b)=>(g(b).dur||0)-(g(a).dur||0));
  return ids;
}
const vKey=v=>v.t+(v.id||'')+(v.t==='search'?'|'+(v.tab||'song')+'|'+(v.q||''):'');
function renderNav(){
  const arts=new Set([...S.songs.values()].map(s=>s.artist));
  const items=[{t:'home',n:'Beranda',c:'Musik buat kamu'},{t:'search',n:'Cari',c:'Jutaan lagu online'},{t:'tf',n:'Toby Fox',c:'Artis favoritmu'},{t:'all',n:'Semua lagu',c:S.songs.size+' lagu'},{t:'liked',n:'Lagu yang disukai',c:S.liked.filter(id=>hasSong(id)).length+' lagu'},{t:'recent',n:'Baru diputar',c:'Riwayat'},{t:'top',n:'Paling sering',c:'Lagu favoritmu'},{t:'artists',n:'Artis',c:arts.size+' artis'},{t:'stats',n:'Rekap',c:'Statistik dengerin'},{t:'fresh',n:'Baru ditambah',c:'Playlist pintar'},{t:'never',n:'Belum diputar',c:'Playlist pintar'}];
  const NI={tf:['i-heart','#ffd23f,#ff4f7b'],home:['i-home','#ff4f7b,#ffb347'],search:['i-search','#4fc3ff,#3ddc97'],fresh:['i-plus','#3ddc97,#4fc3ff'],never:['i-note','#8d8794,#4a4650'],all:['i-note','#ffb347,#ff4f7b'],liked:['i-heart','#ff4f7b,#7b2cbf'],recent:['i-rep','#3ddc97,#1b7f79'],top:['i-play','#ffd23f,#ff6b3d'],artists:['i-note','#4fc3ff,#3d5afe'],stats:['i-q','#b388ff,#ff4f7b']};
  $('nav1').innerHTML=items.map(i=>`<button class="nv" data-v="${i.t}" aria-current="${S.view.t===i.t||(i.t==='artists'&&S.view.t==='artist')||(i.t==='tf'&&S.view.t==='dzartist'&&String(S.view.id)==='10468691')}"><div class="cv" style="background:linear-gradient(135deg,${NI[i.t][1]})"><svg class="i"><use href="#${NI[i.t][0]}"/></svg></div><div><b>${i.n}</b><small>${i.c}</small></div></button>`).join('');
  $('nav2').innerHTML=S.pls.length?S.pls.map(p=>{const f=song(p.songs.find(id=>hasSong(id)));return `<button class="nv" data-v="pl" data-id="${esc(p.id)}" aria-current="${S.view.t==='pl'&&S.view.id===p.id}"><div class="cv">${plCv(p,f)}</div><div><b>${esc(p.name)}</b><small>Playlist · ${p.songs.filter(id=>hasSong(id)).length} lagu</small></div></button>`}).join(''):'<p style="color:var(--dim);padding:6px 12px;margin:0;font-size:14px">Belum ada playlist. Tekan + buat bikin.</p>';
}
function renderHero(){
  const v=S.view,ids=listOf(v);let title,kind,first=song(ids[0]),cv,h;
  if(ONLINE_T.has(v.t)||v.t==='home'||v.t==='search'||v.t==='lib'){heroOnline(v);renderAlt();return}
  if(v.t==='all'){title='Semua lagu';kind='Pustaka';h=28}
  else if(v.t==='fresh'){title='Baru ditambah';kind='Playlist pintar';h=190}
  else if(v.t==='never'){title='Belum pernah diputar';kind='Playlist pintar';h=250}
  else if(v.t==='liked'){title='Lagu yang disukai';kind='Playlist';h=330}
  else if(v.t==='recent'){title='Baru diputar';kind='Riwayat';h=160}
  else if(v.t==='top'){title='Paling sering diputar';kind='Favoritmu';h=40}
  else if(v.t==='artists'){title='Artis';kind='Pustaka';h=220}
  else if(v.t==='stats'){title='Rekap kamu';kind='Statistik';h=280}
  else if(v.t==='artist'){title=v.id;kind='Artis';h=hue(v.id)}
  else{const p=S.pls.find(p=>p.id===v.id);title=p?p.name:'';kind='Playlist';h=hue(title)}
  const pl=v.t==='pl'?S.pls.find(p=>p.id===v.id):null;
  cv=pl?`<div class="cv">${plCv(pl,first)}</div>`:['recent','top','artists','stats'].includes(v.t)?`<div class="cv" style="background:hsl(${h} 50% 40%)"><svg class="i"><use href="#${{recent:'i-rep',top:'i-play',artists:'i-note',stats:'i-q'}[v.t]}"/></svg></div>`:v.t==='artist'?`<div class="cv" style="border-radius:50%">${cvHTML(first,title)}</div>`:v.t==='liked'?`<div class="cv" style="background:linear-gradient(135deg,#ff4f7b,#7b2cbf)"><svg class="i"><use href="#i-heart"/></svg></div>`:`<div class="cv">${cvHTML(v.t==='all'?null:first,title)}</div>`;
  const tot=ids.reduce((a,id)=>a+(song(id).dur||0),0);
  $('main').style.setProperty('--hc',`hsl(${h} 45% 32%)`);
  $('hero').innerHTML=`${cv}<div><p>${kind}</p><h1>${esc(title)}</h1><div class="meta">${v.t==='artists'?new Set([...S.songs.values()].map(s=>s.artist)).size+' artis':v.t==='stats'?'Dari semua lagu yang kamu puter di sini':ids.length+' lagu'+(tot?', '+Math.round(tot/60)+' menit':'')}</div></div>`;
  showActs(true);$('plTools').innerHTML=v.t==='pl'?`<button class="ghostb" id="rn">Ganti nama</button> <button class="ghostb" id="pc">Ganti cover</button> <button class="ghostb" id="dup">Duplikat</button> <button class="ghostb" id="rm">Hapus playlist</button>`:'';
  const altv=v.t==='artists'||v.t==='stats';$('tbl').style.display=altv?'none':'';$('selBtn').style.display=altv?'none':'';$('playList').style.display=altv?'none':'';document.querySelector('.tool').style.display=altv?'none':'';
  $('playList').disabled=!ids.length;
  if(v.t==='pl'){$('dup').onclick=()=>{const c={id:uid(),name:pl.name+' (salinan)',songs:[...pl.songs],created:Date.now(),cover:pl.cover};S.pls.push(c);saveKV();toast('Playlist diduplikat');go({t:'pl',id:c.id})};$('rn').onclick=renamePl;$('rm').onclick=deletePl;$('pc').onclick=()=>pickImage(b=>{pl.cover=b;urls.delete('pl'+pl.id);saveKV();render()})}
  renderAlt();
}
function rowHTML(id,i){
  const s=song(id),on=S.cur===id,lk=isLiked(id);
  const lead=S.selMode?`<input type="checkbox" class="ck" data-act="ck" aria-label="Pilih ${esc(s.title)}"${S.picked.has(id)?' checked':''}>`:canDrag()?`<span class="grip" data-act="grip" aria-label="Geser buat ngatur urutan"><svg class="i" style="width:18px"><use href="#i-grip"/></svg></span>`:`<span class="num">${on&&!au.paused?'<span class="eqa"><i></i><i></i><i></i></span>':i+1}</span><svg class="i pi" style="width:18px"><use href="#i-play"/></svg>`;
  return `<div class="tr${on?' on':''}${S.sel===id?' sel':''}${S.picked.has(id)?' pick':''}" role="row" data-id="${esc(id)}" style="--d:${Math.min(i,16)*28}ms"><span class="n">${lead}</span><div class="t" data-act="play"><div class="cv">${cvHTML(s)}</div><div style="min-width:0"><b>${esc(s.title)}</b><small>${s.explicit?'<i class="ex">E</i>':''}${s.src==='deezer'?(S.ytKey&&S.full&&!s.ytBad?'<i class="tg au">Full</i>':'<i class="tg">Preview</i>'):s.src==='audius'?'<i class="tg au">Full</i>':''}${esc(s.artist)}</small></div></div><span class="al">${esc(s.album)}</span><button class="hb${lk?' lk':''}" data-act="like" aria-label="${lk?'Batal suka':'Suka'}"><svg class="i" style="width:20px"><use href="#i-heart${lk?'':'-o'}"/></svg></button><span class="d">${fmt(s.full||s.dur)}</span><button class="hb" data-act="more" aria-label="Opsi lain"><svg class="i" style="width:20px"><use href="#i-more"/></svg></button></div>`;
}
function renderRows(){
  const ids=viewIds();const o=OV[vKey(S.view)];
  if(['home','lib','artists','stats'].includes(S.view.t)){$('rows').innerHTML='';return}
  if((ONLINE_T.has(S.view.t)||S.view.t==='search')&&!ids.length){$('rows').innerHTML=S.view.t==='search'&&!S.view.q?'':`<div class="empty">${!o||o.loading?'<div class="spin"></div><p>Lagi ngambil lagu…</p>':o.err?'<h2>Gak nyambung ke internet</h2><p>Cek koneksi kamu, terus coba lagi.</p><button class="pill pr" data-retry="1">Coba lagi</button>':'<h2>Gak ada lagu</h2><p>Coba kata kunci lain.</p>'}</div>`;return}
  if(!ids.length){
    const q=$('q').value.trim();
    $('rows').innerHTML=`<div class="empty">${q?`<h2>Gak ketemu</h2><p>Gak ada lagu yang cocok sama “${esc(q)}”.</p>`:S.view.t==='liked'?'<h2>Belum ada lagu yang disukai</h2><p>Tekan ikon hati di lagu mana aja.</p>':S.view.t==='pl'?'<h2>Playlist masih kosong</h2><p>Upload MP3 di sini, atau tekan ⋯ di lagu lalu “Tambah ke playlist”.</p>':'<h2>Pustaka masih kosong</h2><p>Tekan Upload MP3 atau seret file ke sini.</p>'}</div>`;return}
  $('rows').innerHTML=ids.map(rowHTML).join('');
}
function render(){renderNav();renderHero();renderRows();renderBar();renderQueue()}

// ---------- playback ----------
function buildOrder(start){
  const ids=S.ctx.ids;let o=ids.map((_,i)=>i);
  if(S.shuf){const rest=o.filter(i=>i!==start);for(let i=rest.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]]}o=start>=0?[start,...rest]:rest}
  S.order=o;S.idx=Math.max(0,o.indexOf(start));
}
let curUrl=null,switching=false;
async function load(id,autoplay=true){
  switching=true;resumeAt=0;try{
  const s=song(id);if(!s)return;
  if(autoplay&&S.fade&&AC&&!au.paused){fadeTo(0,.15);await new Promise(r=>setTimeout(r,150))}
  if(curUrl&&curUrl.startsWith('blob:'))URL.revokeObjectURL(curUrl);
  if(s.blob)curUrl=URL.createObjectURL(s.blob);else{S.cur=id;renderBar();curUrl=await streamURL(s);if(!curUrl){toast('Lagu ini gak bisa diputar sekarang');return}}
  au.src=curUrl;au.defaultPlaybackRate=au.playbackRate=S.rate;S.cur=id;S.ab=null;curListen=0;counted=false;S.pos=0;saveKV();renderAB();
  if(autoplay)try{await softPlay()}catch(e){}
  mediaMeta(s);render();if(lMode==='view')renderLyr();tintFrom(s);
  }finally{switching=false}
}
function playFrom(ids,i,label){S.ctx={ids:[...ids],label};buildOrder(i);load(ids[i])}
function next(auto){
  if(S.uq.length){const id=S.uq.shift();load(id);return}
  if(!S.ctx||!S.order.length)return;
  if(auto&&S.rep==='one'){au.currentTime=0;au.play();return}
  let k=S.idx+1;
  if(k>=S.order.length){if(S.rep==='all'||!auto){if(S.shuf)buildOrder(-1);k=0}else if(S.nonstop&&auto){autoContinue();return}else{userPaused=true;au.pause();au.currentTime=0;renderBar();return}}
  S.idx=k;load(S.ctx.ids[S.order[k]]);
}
function prev(){
  if(au.currentTime>3||!S.ctx){au.currentTime=0;return}
  let k=S.idx-1;if(k<0)k=S.rep==='all'?S.order.length-1:0;S.idx=k;load(S.ctx.ids[S.order[k]]);
}
function toggle(){if(!S.cur){const ids=viewIds();if(ids.length)playFrom(ids,0);return}au.paused?softPlay().catch(()=>{}):softPause()}
// stream broke (expired link, network drop): reconnect and continue from the same second
let recovering=false,failN=0,failId='',failAt=0;
async function recover(){
  const s=song(S.cur);if(!s||recovering||switching)return;recovering=true;
  const t=Math.max(au.currentTime||0,resumeAt||0),id=S.cur;
  try{
    if(failId!==id){failId=id;failN=0}
    failAt=Date.now();if(++failN>4){toast('Lagu ini gak bisa diputar, lanjut berikutnya');next(true);return}
    switching=true;
    const u=s.blob?(curUrl||URL.createObjectURL(s.blob)):(s.urlAt=0,await streamURL(s));
    if(!u||S.cur!==id)return;
    resumeAt=t;au.src=s.src==='audius'?u+'&_='+Date.now():u;
    await new Promise(r=>{const ok=()=>{clearTimeout(tm);r()};const tm=setTimeout(ok,10000);au.addEventListener('loadedmetadata',ok,{once:true})});
    try{if(t>0)au.currentTime=t}catch(e){}
    switching=false;if(!userPaused)await au.play().catch(()=>{});
  }finally{switching=false;recovering=false}
}
let resumeAt=0;
au.addEventListener('timeupdate',()=>{if(!switching&&au.currentTime>0.5){resumeAt=au.currentTime;if(failN&&Date.now()-failAt>30000)failN=0}});
au.onerror=()=>{if(au.src&&S.cur&&!switching)setTimeout(recover,600)};
au.onended=()=>{const es=song(S.cur);if(es&&isPrev(es)&&!S.prevTold){S.prevTold=true;if(!S.ytKey)setTimeout(askYT,400);else toast('Preview abis, versi full nya gak ketemu')}
if(S.sleep&&S.sleep.end){S.sleep=null;userPaused=true;renderSleep();toast('Sleep timer: musik berhenti');return}next(true)};
au.onplay=au.onpause=()=>{if(!au.paused&&AC&&!fading&&fadeG.gain.value<.05)fadeTo(1,.25);if(!au.paused)userPaused=false;renderBar();renderRows();nativeNow()};
// nonstop: if something else (another app, a call, the system) pauses the music, start it again
au.addEventListener('pause',()=>{if(!S.nonstop||userPaused||switching||au.ended||!S.cur||!au.src)return;
  setTimeout(()=>{if(au.paused&&!userPaused&&!switching&&S.nonstop&&!au.ended){if(AC&&AC.state!=='running')AC.resume();au.play().catch(()=>{})}},900)});
let lastPos=-1,stuck=0;
au.addEventListener('stalled',()=>{if(!au.paused&&!userPaused)setTimeout(()=>{if(!au.paused&&au.readyState<3)recover()},5000)});
setInterval(()=>{ // nonstop watchdog: audio context suspended or stream stalled
  if(!S.nonstop||!S.cur||au.paused||userPaused)return;
  if(AC&&AC.state!=='running')AC.resume();
  if(!switching&&Math.abs(au.currentTime-lastPos)<0.01){if(++stuck>=5){stuck=0;recover()}}else stuck=0;
  lastPos=au.currentTime;
},2000);
async function autoContinue(){
  const s=song(S.cur);let ids=[];
  try{if(s&&s.src==='deezer'&&s.artistId){const d=await dz(`/artist/${s.artistId}/radio?limit=40`);ids=d.data.map(dzTrack)}
    else if(s&&s.src==='audius'){const d=await auApi('/tracks/trending?limit=40');ids=d.filter(t=>t.is_streamable!==false).map(auTrack)}}catch(e){}
  if(!ids.length)ids=[...S.songs.keys()];
  ids=ids.filter(id=>id!==S.cur&&hasSong(id)&&!(S.noExp&&song(id).explicit));
  if(!ids.length){userPaused=true;au.pause();renderBar();return}
  for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
  S.ctx={ids:[S.cur,...ids],label:'Autoplay',key:'auto'};S.order=S.ctx.ids.map((_,i)=>i);S.idx=1;
  toast('Mode nonstop: lanjut ke lagu yang mirip');load(S.ctx.ids[1]);
}
// Android: foreground service + notification controls keep the music going in the background
let lastNative='';
function nativeNow(){
  if(!native.isNative)return;const s=song(S.cur);if(!s)return;
  const st=JSON.stringify([s.id,!au.paused]);if(st===lastNative)return;lastNative=st;
  KeepAlive.update({title:s.title,artist:s.artist,playing:!au.paused,cover:s.coverBig||s.coverUrl||''}).catch(()=>{});
}
if(native.isNative){
  KeepAlive.addListener('action',({action})=>{if(action==='play')softPlay();else if(action==='pause')softPause();else if(action==='next')next(false);else if(action==='prev')prev()});
  native.onResume&&native.onResume(()=>{if(AC&&AC.state!=='running'&&!au.paused)AC.resume()});
}
au.ontimeupdate=()=>{const d=au.duration||0,c=au.currentTime,v=d?c/d*1000:0;track(c,d);$('pb').style.setProperty('--pv',(d?c/d*100:0)+'%');
  for(const [p,cu,to] of [['pos','cur','tot'],['fPos','fCur','fTot']]){if(!dragging[p]){$(p).value=v;$(p).style.setProperty('--v',v/10+'%')}$(cu).textContent=fmt(c);$(to).textContent=fmt(d)}
  try{if(d&&navigator.mediaSession.setPositionState)navigator.mediaSession.setPositionState({duration:d,position:Math.min(c,d),playbackRate:S.rate})}catch(e){}};
const dragging={};
for(const p of ['pos','fPos']){const el=$(p);el.addEventListener('input',()=>{dragging[p]=true;el.style.setProperty('--v',el.value/10+'%')});el.addEventListener('change',()=>{dragging[p]=false;if(au.duration)au.currentTime=el.value/1000*au.duration})}
function setVol(v){S.vol=v;au.volume=v;au.muted=false;$('vol').value=v*100;$('vol').style.setProperty('--v',v*100+'%');$('mute').innerHTML=`<svg class="i" style="width:20px"><use href="#i-${v?'vol':'mute'}"/></svg>`}
$('vol').oninput=e=>{setVol(e.target.value/100)};$('vol').onchange=saveKV;
let lastVol=.8;$('mute').onclick=()=>{if(S.vol){lastVol=S.vol;setVol(0)}else setVol(lastVol||.8);saveKV()};

function renderBar(){
  const s=song(S.cur),pl=!au.paused;
  $('npCv').innerHTML=s?cvHTML(s):cvHTML(null,'x');$('npT').textContent=s?s.title:'Belum ada lagu';const pv=s&&isPrev(s);$('npA').textContent=s?(pv?'Preview 30 dtk · ':au.mode==='yt'?'Full · YouTube · ':'')+s.artist:'Cari lagu atau upload MP3';$('fFull').style.display=pv?'':'none';$('fPrevNote').style.display=pv?'':'none';
  $('fCv').innerHTML=s?cvHTML(s):cvHTML(null,'x');$('fT').textContent=s?s.title:'Belum ada lagu';$('fA').textContent=s?s.artist+(s.album?' · '+s.album:''):'';
  for(const b of ['pp','fPp']){$(b).innerHTML=`<svg class="i"><use href="#i-${pl?'pause':'play'}"/></svg>`;$(b).setAttribute('aria-label',pl?'Jeda':'Putar')}
  $('full').classList.toggle('paused',!pl);$('pb').classList.toggle('playing',pl);
  for(const b of ['npLk','fLk']){const lk=s&&isLiked(s.id);$(b).classList.toggle('lk',!!lk);$(b).innerHTML=`<svg class="i"><use href="#i-heart${lk?'':'-o'}"/></svg>`;$(b).disabled=!s}
  for(const b of ['shuf','fShuf']){$(b).classList.toggle('on',S.shuf);$(b).setAttribute('aria-pressed',S.shuf)}
  for(const b of ['rep','fRep']){$(b).classList.toggle('on',S.rep!=='off');$(b).classList.toggle('one1',S.rep==='one');$(b).setAttribute('aria-label','Ulangi: '+{off:'mati',all:'semua',one:'satu lagu'}[S.rep])}
  $('playList').innerHTML=`<svg class="i"><use href="#i-${pl&&S.ctx&&S.ctx.key===vKey(S.view)?'pause':'play'}"/></svg>`;
  document.title=s&&pl?s.title+' · '+s.artist:'Putarin';renderMini(s,pl);
}
function mediaMeta(s){try{const art=coverURL(s);navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:s.artist,album:s.album,artwork:art?[{src:art,sizes:'512x512'}]:[]})}catch(e){}}
try{const ms=navigator.mediaSession;ms.setActionHandler('play',()=>softPlay());ms.setActionHandler('pause',()=>softPause());ms.setActionHandler('nexttrack',()=>next(false));ms.setActionHandler('previoustrack',prev);ms.setActionHandler('seekto',d=>{au.currentTime=d.seekTime})}catch(e){}

const toggleLike=id=>{if(!id)return;haptics.light();setTimeout(()=>['npLk','fLk'].forEach(b=>{const e=$(b);e.classList.remove('beat');void e.offsetWidth;e.classList.add('beat')}),0);ensureSaved(id);const i=S.liked.indexOf(id);if(i>=0)S.liked.splice(i,1);else S.liked.unshift(id);toast(i>=0?'Dihapus dari lagu yang disukai':'Ditambah ke lagu yang disukai');saveKV();render()};
const cycleRep=()=>{S.rep={off:'all',all:'one',one:'off'}[S.rep];toast({off:'Ulangi mati',all:'Ulangi semua lagu',one:'Ulangi 1 lagu'}[S.rep]);saveKV();renderBar()};
const toggleShuf=()=>{S.shuf=!S.shuf;if(S.ctx){const ci=S.ctx.ids.indexOf(S.cur);buildOrder(ci)}toast(S.shuf?'Acak nyala':'Acak mati');saveKV();renderBar();renderQueue()};
$('pp').onclick=$('fPp').onclick=()=>{haptics.tap();toggle()};$('next').onclick=$('fNext').onclick=()=>next(false);$('prev').onclick=$('fPrev').onclick=prev;
$('shuf').onclick=$('fShuf').onclick=toggleShuf;$('rep').onclick=$('fRep').onclick=cycleRep;
$('npLk').onclick=$('fLk').onclick=()=>toggleLike(S.cur);
$('playList').onclick=()=>{const ids=viewIds();if(!ids.length)return;if(S.ctx&&S.ctx.key===vKey(S.view)&&S.cur){toggle();return}let st=S.shuf?Math.floor(Math.random()*ids.length):0;playFrom(ids,st);S.ctx.key=vKey(S.view)};
$('npCv').onclick=()=>$('full').classList.add('on');$('npCv').onkeydown=e=>{if(e.key==='Enter')$('full').classList.add('on')};
$('fClose').onclick=()=>$('full').classList.remove('on');
document.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||$('dlg').classList.contains('on'))return;
  if(e.code==='Space'){e.preventDefault();toggle()}else if(e.key==='ArrowRight'&&e.shiftKey)next(false);else if(e.key==='ArrowLeft'&&e.shiftKey)prev();
  else if(e.key==='ArrowUp'){e.preventDefault();setVol(Math.min(1,S.vol+.05));saveKV()}else if(e.key==='ArrowDown'){e.preventDefault();setVol(Math.max(0,S.vol-.05));saveKV()}
  else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[lsrmfyb?]$/i.test(e.key)){const k=e.key.toLowerCase();if(k==='l')toggleLike(S.cur);if(k==='s')toggleShuf();if(k==='r')cycleRep();if(k==='m')$('mute').click();if(k==='f')$('full').classList.toggle('on');if(k==='y')$('lyrBtn').click();if(k==='b')abStep();if(k==='?')openSet()}
  else if(e.key==='ArrowRight')au.currentTime=Math.min(au.duration||0,au.currentTime+5);else if(e.key==='ArrowLeft')au.currentTime=Math.max(0,au.currentTime-5);else if(e.key==='Escape'){$('full').classList.remove('on');closePop();if(lMode==='view')closeLyr()}});

// ---------- queue panel ----------
function renderQueue(){
  if(!$('queue').classList.contains('on'))return;
  $('qTools').innerHTML=(S.uq.length?'<button class="chip" id="qClear">Kosongin antrean</button>':'')+(S.ctx?'<button class="chip" id="qSave">Simpen jadi playlist</button>':'');
  if($('qClear'))$('qClear').onclick=()=>{S.uq=[];toast('Antrean dikosongin');renderQueue()};
  if($('qSave'))$('qSave').onclick=async()=>{const ids=[S.cur,...S.uq,...S.order.slice(S.idx+1).map(i=>S.ctx.ids[i])].filter((x,i,a)=>x&&hasSong(x)&&a.indexOf(x)===i);const n=await ask('Simpen antrean','Nama playlist','Antrean '+new Date().toLocaleDateString('id-ID'));if(!n)return;ids.forEach(ensureSaved);const p={id:uid(),name:n,songs:ids,created:Date.now()};S.pls.push(p);saveKV();toast(ids.length+' lagu disimpen ke '+n);render()};
  const s=song(S.cur);let h='<h4>Lagi diputar</h4>'+(s?rowMini(s.id):'<p style="color:var(--dim);padding:0 10px">Belum ada.</p>');
  if(S.uq.length)h+='<h4>Antrean kamu</h4>'+S.uq.map(rowMini).join('');
  if(S.ctx){const up=S.order.slice(S.idx+1).map(i=>S.ctx.ids[i]).filter(id=>hasSong(id)).slice(0,40);if(up.length)h+='<h4>Berikutnya</h4>'+up.map(rowMini).join('')}
  $('ql').innerHTML=h;
}
const rowMini=id=>{const s=song(id);return s?`<div class="tr${S.cur===id?' on':''}" style="grid-template-columns:minmax(0,1fr)" data-id="${esc(id)}"><div class="t" data-act="jump"><div class="cv">${cvHTML(s)}</div><div style="min-width:0"><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></div></div></div>`:''};
$('qBtn').onclick=()=>{$('queue').classList.toggle('on');$('qBtn').classList.toggle('on');renderQueue()};
$('qClose').onclick=()=>{$('queue').classList.remove('on');$('qBtn').classList.remove('on')};
$('ql').onclick=e=>{const r=e.target.closest('.tr');if(!r)return;const id=r.dataset.id;const qi=S.uq.indexOf(id);if(qi>=0){S.uq.splice(qi,1);load(id);return}if(S.ctx){const k=S.order.findIndex(i=>S.ctx.ids[i]===id);if(k>=0){S.idx=k;load(id)}}};

// ---------- rows & menus ----------
$('rows').onclick=e=>{
  const r=e.target.closest('.tr');if(!r)return;const id=r.dataset.id,act=(e.target.closest('[data-act]')||{}).dataset?.act;
  S.sel=id;
  if(act==='grip')return;
  if(S.selMode&&act!=='more'&&act!=='like'){S.picked.has(id)?S.picked.delete(id):S.picked.add(id);renderRows();renderSel();return}
  if(act==='like'){toggleLike(id);return}
  if(act==='more'){openMenu(id,e.target.closest('button'));return}
  const ids=viewIds(),i=ids.indexOf(id);
  if(S.cur===id&&act!=='play'){toggle();return}
  playFrom(ids,i);S.ctx.key=vKey(S.view);
};
$('rows').ondblclick=e=>{const r=e.target.closest('.tr');if(r){const ids=viewIds();playFrom(ids,ids.indexOf(r.dataset.id));S.ctx.key=vKey(S.view)}};
function closePop(){$('pop').classList.remove('on')}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#pop')&&!e.target.closest('[data-act=more]'))closePop()});
function showPop(html,btn){const p=$('pop');p.innerHTML=html;p.classList.add('on');const r=btn.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;p.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';p.style.top=(r.bottom+h+8>innerHeight?Math.max(8,r.top-h-4):r.bottom+4)+'px'}
function openMenu(id,btn){
  const inPl=S.view.t==='pl';const s=song(id);
  let h=`<button data-m="next">Putar berikutnya</button><button data-m="queue">Tambah ke antrean</button><button data-m="addpl">Tambah ke playlist…</button><button data-m="like">${isLiked(id)?'Hapus dari lagu yang disukai':'Simpan ke lagu yang disukai'}</button>`;
  if(inPl&&$('sort').value==='custom'&&!$('q').value)h+=`<hr><button data-m="up">Naikin di playlist</button><button data-m="down">Turunin di playlist</button>`;
  if(inPl)h+=`<button data-m="rmpl">Hapus dari playlist ini</button>`;
  h+=`<hr><button data-m="rename">Edit judul &amp; artis</button>${s.src==='deezer'?'<button data-m="radio">Radio dari lagu ini</button><button data-m="dzart">Buka halaman artis</button>'+(s.albumId?'<button data-m="dzalb">Buka album</button>':''):''}${s.src!=='local'&&s.src?'':'<button data-m="cover">Ganti cover</button>'}<button data-m="art">Lihat artis ini</button><button data-m="info">Info lagu</button><button data-m="share">Bagikan</button>${s.src==='deezer'?'<button data-m="full">Dengerin versi full ↗</button>':''}<button data-m="del" style="color:#ff8fa8">Hapus dari pustaka</button>`;
  showPop(h,btn);
  $('pop').onclick=async ev=>{const m=ev.target.dataset.m;if(!m)return;
    if(m==='queue'){S.uq.push(id);toast('Masuk antrean');closePop();renderQueue()}
    if(m==='next'){S.uq.unshift(id);toast('Diputar abis lagu ini');closePop();renderQueue()}
    if(m==='radio'){closePop();go({t:'radio',id:s.artistId,name:s.artist})}
    if(m==='dzart'){closePop();go({t:'dzartist',id:s.artistId})}
    if(m==='dzalb'){closePop();go({t:'dzalbum',id:s.albumId})}
    if(m==='info'){closePop();songInfo(id)}
    if(m==='share'){closePop();shareSong(s)}
    if(m==='full'){closePop();openFull(s)}
    if(m==='cover'){closePop();pickImage(async b=>{s.cover=b;const u=urls.get(s.id);if(u)URL.revokeObjectURL(u);urls.delete(s.id);await put('songs',s);render();if(S.cur===id)mediaMeta(s)})}
    if(m==='art'){closePop();go({t:'artist',id:s.artist})}
    if(m==='like'){closePop();toggleLike(id)}
    if(m==='addpl'){showPop(`<button data-p="__new">+ Playlist baru</button>${S.pls.length?'<hr>':''}`+S.pls.map(p=>`<button data-p="${esc(p.id)}">${esc(p.name)}</button>`).join(''),btn);
      $('pop').onclick=async ev2=>{const pid=ev2.target.dataset.p;if(!pid)return;closePop();let p;if(pid==='__new'){p=await newPl(true);if(!p)return}else p=S.pls.find(x=>x.id===pid);
        if(p.songs.includes(id)){toast('Udah ada di '+p.name);return}ensureSaved(id);p.songs.push(id);saveKV();toast('Ditambah ke '+p.name);render()};return}
    if(m==='up'||m==='down'){const p=S.pls.find(p=>p.id===S.view.id),i=p.songs.indexOf(id),j=i+(m==='up'?-1:1);if(j>=0&&j<p.songs.length){[p.songs[i],p.songs[j]]=[p.songs[j],p.songs[i]];saveKV();render()}closePop()}
    if(m==='rmpl'){const p=S.pls.find(p=>p.id===S.view.id);p.songs=p.songs.filter(x=>x!==id);saveKV();closePop();toast('Dihapus dari '+p.name);render()}
    if(m==='rename'){closePop();const t=await ask('Edit judul','Judul lagu',s.title);if(t==null)return;const a=await ask('Edit artis','Nama artis',s.artist);s.title=t||s.title;if(a)s.artist=a;await put('songs',s);render();if(S.cur===id)mediaMeta(s)}
    if(m==='del'){closePop();if(!S.songs.has(id)){toast('Lagu online ini belum disimpen');return}const ok=await ask('Hapus lagu?','“'+s.title+'” bakal hilang dari pustaka dan semua playlist.',null,'Hapus');if(!ok)return;
      if(S.cur===id){au.pause();au.removeAttribute('src');S.cur=null}S.songs.delete(id);S.liked=S.liked.filter(x=>x!==id);S.pls.forEach(p=>p.songs=p.songs.filter(x=>x!==id));S.uq=S.uq.filter(x=>x!==id);
      await del('songs',id);saveKV();toast('Lagu dihapus');render()}
  };
}

// ---------- playlists ----------
function ask(h,p,val,okTxt){return new Promise(ok=>{const d=$('dlg');$('dlgH').textContent=h;$('dlgP').textContent=val==null?p:'';$('dlgI').style.display=val==null?'none':'';$('dlgI').value=val||'';$('dlgI').placeholder=p;$('dlgOk').textContent=okTxt||'Simpan';d.classList.add('on');setTimeout(()=>(val==null?$('dlgOk'):$('dlgI')).focus(),30);
  const done=v=>{d.classList.remove('on');$('dlgF').onsubmit=null;ok(v)};
  $('dlgF').onsubmit=e=>{e.preventDefault();done(val==null?true:$('dlgI').value.trim())};$('dlgNo').onclick=()=>done(null)})}
async function newPl(silent){const n=await ask('Playlist baru','Nama playlist','Playlist ku #'+(S.pls.length+1));if(!n)return null;const p={id:uid(),name:n,songs:[],created:Date.now()};S.pls.push(p);saveKV();if(!silent){go({t:'pl',id:p.id});return p}render();return p}
async function renamePl(){const p=S.pls.find(p=>p.id===S.view.id);const n=await ask('Ganti nama','Nama playlist',p.name);if(n){p.name=n;saveKV();render()}}
async function deletePl(){const p=S.pls.find(p=>p.id===S.view.id);const ok=await ask('Hapus playlist?','“'+p.name+'” bakal dihapus. Lagunya tetep ada di pustaka.',null,'Hapus');if(!ok)return;S.pls=S.pls.filter(x=>x!==p);S.view={t:'lib'};saveKV();render()}
$('newPl').onclick=()=>newPl(false);
const navClick=e=>{const b=e.target.closest('.nv');if(!b)return;haptics.tap();go(b.dataset.v==='pl'?{t:'pl',id:b.dataset.id}:{t:b.dataset.v},true);return;$('q').value='';$('sort').value='custom';$('main').scrollTop=0;render()};
$('nav1').onclick=navClick;$('nav2').onclick=navClick;
$('q').oninput=renderRows;$('sort').onchange=()=>{$('sortBtn').querySelector('span').textContent=$('sort').selectedOptions[0].textContent;enterAnim();renderRows()};
$('sortBtn').onclick=e=>{const b=e.currentTarget;showPop([...$('sort').options].map(o=>`<button data-sv="${o.value}"${o.value===$('sort').value?' class="cur"':''}>${o.textContent}</button>`).join(''),b);
  $('pop').onclick=ev=>{const v=ev.target.dataset.sv;if(!v)return;closePop();$('sort').value=v;$('sort').dispatchEvent(new Event('change'))}};

let tt;function toast(t){const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),1800)}



// ---------- audio engine: EQ, normalisation, fade, visualiser ----------
let AC=null,srcN,eqN=[],comp,mk,fadeG,anl,fading=false,fadeT=0;
function graphInit(){
  if(AC)return;
  try{AC=new (window.AudioContext||window.webkitAudioContext)();srcN=AC.createMediaElementSource(el);
    eqN=[['lowshelf',110],['peaking',1200],['highshelf',7000]].map(([t,f])=>{const b=AC.createBiquadFilter();b.type=t;b.frequency.value=f;if(t==='peaking')b.Q.value=.8;return b});
    comp=AC.createDynamicsCompressor();comp.threshold.value=-26;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.25;
    mk=AC.createGain();mk.gain.value=1.7;fadeG=AC.createGain();anl=AC.createAnalyser();anl.fftSize=256;
    srcN.connect(eqN[0]);eqN[0].connect(eqN[1]);eqN[1].connect(eqN[2]);route();fadeG.connect(anl);anl.connect(AC.destination);applyEQ();
  }catch(e){AC=null}
}
function route(){if(!AC)return;try{eqN[2].disconnect();comp.disconnect();mk.disconnect()}catch(e){}if(S.norm){eqN[2].connect(comp);comp.connect(mk);mk.connect(fadeG)}else eqN[2].connect(fadeG)}
function applyEQ(){if(!AC)return;[S.eq.b,S.eq.m,S.eq.t].forEach((g,i)=>eqN[i].gain.setTargetAtTime(g,AC.currentTime,.05))}
function fadeTo(v,sec){if(!AC)return;const g=fadeG.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+sec);fading=true;clearTimeout(fadeT);fadeT=setTimeout(()=>fading=false,sec*1000+20)}
let pTok=0;
let userPaused=false;
function softPlay(){userPaused=false;pTok++;graphInit();if(AC&&AC.state!=='running')AC.resume();if(AC){if(S.fade){fadeG.gain.cancelScheduledValues(0);fadeG.gain.value=0}else fadeG.gain.value=1}
  const p=au.play();if(AC&&S.fade)fadeTo(1,.35);return p}
function softPause(){userPaused=true;const tk=++pTok;if(AC&&S.fade&&!au.paused){fadeTo(0,.25);setTimeout(()=>{if(tk===pTok)au.pause()},260)}else au.pause()}
const fv=$('fViz'),fx=fv.getContext('2d'),fb=new Uint8Array(128);
function drawViz(){
  if(!$('full').classList.contains('on'))return;
  const W=fv.clientWidth,H=fv.clientHeight;if(fv.width!==W)fv.width=W;if(fv.height!==H)fv.height=H;fx.clearRect(0,0,W,H);
  if(AC&&!au.paused)anl.getByteFrequencyData(fb);else fb.fill(0);
  const n=56,bw=W/n,acc=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()||'#ff4f7b';
  for(let k=0;k<n;k++){const v=fb[Math.floor(k*1.7)+1]/255,h=Math.max(2,v*H);fx.fillStyle=acc;fx.globalAlpha=.3+v*.6;fx.fillRect(k*bw+2,H-h,bw-4,h)}fx.globalAlpha=1;
}

// ---------- listening stats, resume position ----------
let lastT=0,curListen=0,counted=false,lastSave=0;
function track(c,d){
  if(!au.paused){const dt=c-lastT;if(dt>0&&dt<2){S.listen+=dt;curListen+=dt}}lastT=c;
  if(S.cur&&!counted&&d&&curListen>=Math.min(30,d*.5)){counted=true;rememberOnline(S.cur);S.plays[S.cur]=(S.plays[S.cur]||0)+1;S.hist=S.hist.filter(h=>h.id!==S.cur);S.hist.unshift({id:S.cur,at:Date.now()});S.hist=S.hist.slice(0,200);saveKV();if(['recent','top','stats'].includes(S.view.t))render()}
  if(Date.now()-lastSave>5000){lastSave=Date.now();S.pos=c;saveKV()}
}

// ---------- sleep timer ----------
function renderSleep(){const s=S.sleep;let t='';if(s&&s.end)t='♪';else if(s)t=Math.max(1,Math.ceil((s.at-Date.now())/60000))+'';
  for(const [b,bd] of [['slBtn','slBdg'],['fSl','fSlBdg']]){$(b).classList.toggle('on',!!s);$(bd).textContent=t;$(b).setAttribute('aria-label','Sleep timer'+(s?(s.end?': akhir lagu':': '+t+' menit lagi'):''))}}
function sleepMenu(btn){
  const opts=[[0,'Matikan timer'],[5,'5 menit'],[15,'15 menit'],[30,'30 menit'],[45,'45 menit'],[60,'1 jam'],['end','Akhir lagu ini']];
  showPop('<p style="margin:8px 12px;color:var(--dim);font-size:13px">Musik berhenti otomatis</p>'+opts.map(([v,l])=>`<button data-sl="${v}">${l}</button>`).join(''),btn);
  $('pop').onclick=e=>{const v=e.target.dataset.sl;if(v==null)return;closePop();S.sleep=v==='0'?null:v==='end'?{end:true}:{at:Date.now()+v*60000};renderSleep();toast(S.sleep?(S.sleep.end?'Berhenti di akhir lagu ini':'Musik berhenti '+v+' menit lagi'):'Sleep timer mati')};
}
$('slBtn').onclick=e=>sleepMenu(e.currentTarget);$('fSl').onclick=e=>sleepMenu(e.currentTarget);
setInterval(()=>{if(S.sleep&&S.sleep.at){if(Date.now()>=S.sleep.at){S.sleep=null;userPaused=true;if(AC){fadeTo(0,3);setTimeout(()=>au.pause(),3000)}else au.pause();toast('Sleep timer: musik berhenti')}renderSleep()}},1000);

// ---------- A-B loop ----------
function renderAB(){const a=S.ab;const t=!a?'A-B':a.b==null?'A·':'A-B';for(const b of ['abBtn','fAb']){$(b).textContent=t;$(b).classList.toggle('on',!!a);$(b).setAttribute('aria-label',!a?'Loop A-B: pilih titik A':a.b==null?'Loop A-B: pilih titik B':'Loop A-B aktif, tekan buat matiin')}}
function abStep(){if(!S.cur)return;const c=au.currentTime;
  if(!S.ab){S.ab={a:c,b:null};toast('Titik A di '+fmt(c)+', tekan lagi buat titik B')}
  else if(S.ab.b==null){if(c<=S.ab.a+.5){toast('Titik B harus setelah A');return}S.ab.b=c;au.currentTime=S.ab.a;toast('Loop '+fmt(S.ab.a)+' – '+fmt(c))}
  else{S.ab=null;toast('Loop A-B mati')}renderAB()}
$('abBtn').onclick=abStep;$('fAb').onclick=abStep;
(function fLoop(){if(S.ab&&S.ab.b!=null&&au.currentTime>=S.ab.b)au.currentTime=S.ab.a;drawViz();requestAnimationFrame(fLoop)})();

// ---------- speed ----------
const RATES=[.5,.75,1,1.25,1.5,2];
function setRate(r){S.rate=r;au.defaultPlaybackRate=au.playbackRate=r;$('fRate').textContent=r+'x';$('fRate').classList.toggle('on',r!==1);renderSet();saveKV()}
$('fRate').onclick=()=>setRate(RATES[(RATES.indexOf(S.rate)+1)%RATES.length]);
$('fQ').onclick=()=>{$('full').classList.remove('on');$('qBtn').click()};

// ---------- swipe on full player ----------
{let sx=0,sy=0,on=false;const el=$('fCv');
  el.addEventListener('pointerdown',e=>{on=true;sx=e.clientX;sy=e.clientY});
  el.addEventListener('pointerup',e=>{if(!on)return;on=false;const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)){dx<0?next(false):prev()}else if(dy>80)$('full').classList.remove('on')});
  el.addEventListener('pointercancel',()=>on=false);}

// ---------- covers ----------
const plCv=(p,first)=>{if(p&&p.cover){if(!urls.has('pl'+p.id))urls.set('pl'+p.id,URL.createObjectURL(p.cover));return `<img src="${urls.get('pl'+p.id)}" alt="">`}return cvHTML(first,p?p.name:'x')};
function pickImage(cb){const inp=$('imgIn');inp.value='';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;
  try{const bmp=await createImageBitmap(f);const sz=512,c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d'),m=Math.min(bmp.width,bmp.height);
    x.drawImage(bmp,(bmp.width-m)/2,(bmp.height-m)/2,m,m,0,0,sz,sz);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));cb(b);toast('Cover diganti')}catch(e){toast('Gambarnya gak kebaca')}};inp.click()}

// ---------- drag to reorder playlist ----------
const canDrag=()=>S.view.t==='pl'&&!S.selMode&&$('sort').value==='custom'&&!$('q').value.trim();
$('rows').addEventListener('pointerdown',e=>{
  const g=e.target.closest('.grip');if(!g)return;e.preventDefault();
  const row=g.closest('.tr'),rows=[...$('rows').querySelectorAll('.tr')],from=rows.indexOf(row),h=row.offsetHeight,y0=e.clientY;let to=from;
  row.classList.add('drag');g.setPointerCapture(e.pointerId);
  const mv=ev=>{const dy=ev.clientY-y0;row.style.transform=`translateY(${dy}px)`;to=Math.max(0,Math.min(rows.length-1,from+Math.round(dy/h)));
    rows.forEach((r,i)=>{if(r===row)return;let sh=0;if(from<to&&i>from&&i<=to)sh=-h;if(from>to&&i<from&&i>=to)sh=h;r.style.transform=sh?`translateY(${sh}px)`:''})};
  const up=()=>{g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up);rows.forEach(r=>r.style.transform='');row.classList.remove('drag');
    if(to!==from){const p=S.pls.find(p=>p.id===S.view.id);const ids=p.songs.filter(id=>hasSong(id));const [m]=ids.splice(from,1);ids.splice(to,0,m);p.songs=ids;saveKV();render()}};
  g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);
});

// ---------- multi select ----------
function renderSel(){$('selbar').classList.toggle('on',S.selMode);$('selN').textContent=S.picked.size+' dipilih';$('selBtn').textContent=S.selMode?'Batal pilih':'Pilih'}
$('selBtn').onclick=()=>{S.selMode=!S.selMode;S.picked.clear();renderSel();renderRows()};
$('selbar').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.b,ids=[...S.picked];
  if(a==='done'){S.selMode=false;S.picked.clear();renderSel();renderRows();return}
  if(a==='all'){viewIds().forEach(id=>S.picked.add(id));renderSel();renderRows();return}
  if(!ids.length){toast('Pilih lagunya dulu');return}
  if(a==='like'){ids.forEach(id=>{ensureSaved(id);if(!isLiked(id))S.liked.unshift(id)});saveKV();toast(ids.length+' lagu disukai');render()}
  if(a==='q'){S.uq.push(...ids);toast(ids.length+' lagu masuk antrean');renderQueue()}
  if(a==='pl'){showPop(`<button data-p="__new">+ Playlist baru</button>${S.pls.length?'<hr>':''}`+S.pls.map(p=>`<button data-p="${esc(p.id)}">${esc(p.name)}</button>`).join(''),b);
    $('pop').onclick=async ev=>{const pid=ev.target.dataset.p;if(!pid)return;closePop();let p=pid==='__new'?await newPl(true):S.pls.find(x=>x.id===pid);if(!p)return;let n=0;ids.forEach(id=>{if(!p.songs.includes(id)){ensureSaved(id);p.songs.push(id);n++}});saveKV();toast(n+' lagu ditambah ke '+p.name);render()};return}
  if(a==='del'){const ok=await ask('Hapus '+ids.length+' lagu?','Lagu yang dipilih bakal hilang dari pustaka dan semua playlist.',null,'Hapus');if(!ok)return;
    for(const id of ids){if(S.cur===id){au.pause();au.removeAttribute('src');S.cur=null}S.songs.delete(id);await del('songs',id)}
    const gone=new Set(ids);S.liked=S.liked.filter(x=>!gone.has(x));S.pls.forEach(p=>p.songs=p.songs.filter(x=>!gone.has(x)));S.uq=S.uq.filter(x=>!gone.has(x));
    S.picked.clear();saveKV();toast(ids.length+' lagu dihapus');render()}
};

// ---------- artists & stats views ----------
function renderAltLib(){
  const v=S.view,el=$('alt');
  if(v.t==='artists'){
    const m=new Map();for(const s of S.songs.values()){if(!m.has(s.artist))m.set(s.artist,[]);m.get(s.artist).push(s)}
    const arr=[...m.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
    el.innerHTML=arr.length?`<div class="grid">${arr.map(([a,ss])=>`<button class="card" data-ar="${esc(a)}"><div class="cv">${cvHTML(ss.find(s=>s.cover)||ss[0],a)}</div><b>${esc(a)}</b><small>${ss.length} lagu</small></button>`).join('')}</div>`:'<div class="empty"><h2>Belum ada artis</h2><p>Upload MP3 dulu.</p></div>';
  }else if(v.t==='stats'){
    const plays=Object.entries(S.plays).filter(([id])=>hasSong(id)).sort((a,b)=>b[1]-a[1]),tot=plays.reduce((a,[,n])=>a+n,0);
    const ar={};plays.forEach(([id,n])=>{const a=song(id).artist;ar[a]=(ar[a]||0)+n});const arts=Object.entries(ar).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const hrs=Math.floor(S.listen/3600),mins=Math.round(S.listen%3600/60);
    const bars=(rows,max)=>rows.map(([l,n])=>`<div class="brow"><span>${esc(l)}</span><em>${n}x</em><div class="bar"><i style="width:${Math.max(4,n/max*100)}%"></i></div></div>`).join('');
    el.innerHTML=`<div class="stats"><div class="box"><h3>Ringkasan</h3><div class="big"><div><b>${hrs?hrs+'j '+mins+'m':mins+'m'}</b><small>Waktu dengerin</small></div><div><b>${tot}</b><small>Kali diputar</small></div><div><b>${S.songs.size}</b><small>Lagu di pustaka</small></div><div><b>${S.liked.filter(id=>hasSong(id)).length}</b><small>Lagu disukai</small></div></div></div>
      <div class="box"><h3>Lagu paling sering</h3>${plays.length?bars(plays.slice(0,5).map(([id,n])=>[song(id).title,n]),plays[0][1]):'<p style="color:var(--dim);margin:0">Belum ada. Lagu dihitung setelah diputar 30 detik.</p>'}</div>
      <div class="box"><h3>Artis paling sering</h3>${arts.length?bars(arts,arts[0][1]):'<p style="color:var(--dim);margin:0">Belum ada.</p>'}</div></div>`;
  }else el.innerHTML='';
}


// ---------- settings ----------
const PRE={normal:['Normal',0,0,0],bass:['Bass boost',8,0,-1],vocal:['Vokal',-2,4,2],treble:['Treble',-1,0,6],party:['Pesta',6,-2,4],soft:['Lembut',-3,0,-4]};
const ACC=['#ff4f7b','#ffb347','#3ddc97','#4fc3ff','#b388ff','#ff6b3d'];
function renderSet(){
  $('eqPre').innerHTML=Object.entries(PRE).map(([k,[n]])=>`<button class="chip" data-pre="${k}" aria-pressed="${S.eq.p===k}">${n}</button>`).join('');
  $('eqB').value=S.eq.b;$('eqM').value=S.eq.m;$('eqT').value=S.eq.t;$('normSw').checked=S.norm;$('fadeSw').checked=S.fade;
  $('rateC').innerHTML=RATES.map(r=>`<button class="chip" data-rate="${r}" aria-pressed="${S.rate===r}">${r}x</button>`).join('');
  $('nsSw').checked=S.nonstop;$('fullSw').checked=S.full;$('ykSet').value=S.ytKey;$('ykState').textContent=S.ytKey?'Kunci kepasang, lagu Deezer diputer full':'Belum ada kunci, lagu Deezer masih preview';$('expSw').checked=S.noExp;$('saverSw').checked=S.saver;$('hapSw').checked=haptics.isEnabled();
  $('themeC').innerHTML=[['dark','Gelap'],['light','Terang']].map(([k,n])=>`<button class="chip" data-theme="${k}" aria-pressed="${S.theme===k}">${n}</button>`).join('');
  $('accC').innerHTML=ACC.map(c=>`<button class="dot" data-acc="${c}" style="background:${c}" aria-label="Warna ${c}" aria-pressed="${S.acc===c}"></button>`).join('');
}
function openSet(){renderSet();$('set').classList.add('on')}
$('setBtn').onclick=openSet;$('setClose').onclick=()=>$('set').classList.remove('on');
$('set').onclick=e=>{if(e.target===$('set'))$('set').classList.remove('on');
  const p=e.target.closest('[data-pre]');if(p){const [,b,m,t]=PRE[p.dataset.pre];S.eq={b,m,t,p:p.dataset.pre};graphInit();applyEQ();renderSet();saveKV()}
  const r=e.target.closest('[data-rate]');if(r)setRate(+r.dataset.rate);
  const th=e.target.closest('[data-theme]');if(th){setTheme(th.dataset.theme);renderSet();saveKV()}
  const a=e.target.closest('[data-acc]');if(a){setAcc(a.dataset.acc);renderSet();saveKV()}};
for(const [id,k] of [['eqB','b'],['eqM','m'],['eqT','t']])$(id).oninput=e=>{S.eq[k]=+e.target.value;S.eq.p='custom';graphInit();applyEQ();renderSet();saveKV()};
$('fullSw').onchange=e=>{S.full=e.target.checked;saveKV();render()};
$('ykSaveS').onclick=async()=>{if(await saveKey($('ykSet').value))renderSet()};
$('ykHelp').onclick=()=>{$('set').classList.remove('on');askYT()};
$('nsSw').onchange=e=>{S.nonstop=e.target.checked;saveKV();renderNs();toast(S.nonstop?'Mode nonstop nyala':'Mode nonstop mati')};
$('fNs').onclick=()=>{S.nonstop=!S.nonstop;saveKV();renderNs();haptics.tap();toast(S.nonstop?'Mode nonstop nyala: musik gak bakal berhenti sendiri':'Mode nonstop mati')};
function renderNs(){$('fNs').classList.toggle('on',S.nonstop);$('fNs').setAttribute('aria-pressed',S.nonstop)}
$('expSw').onchange=e=>{S.noExp=e.target.checked;saveKV();render();toast(S.noExp?'Lagu explicit disembunyiin':'Lagu explicit ditampilin')};
$('saverSw').onchange=e=>{S.saver=e.target.checked;saveKV();render();toast(S.saver?'Hemat data nyala':'Hemat data mati')};
$('hapSw').onchange=e=>{haptics.setEnabled(e.target.checked);if(e.target.checked)haptics.tap()};
$('normSw').onchange=e=>{S.norm=e.target.checked;graphInit();route();saveKV();toast(S.norm?'Normalisasi nyala':'Normalisasi mati')};
$('fadeSw').onchange=e=>{S.fade=e.target.checked;saveKV()};
function setAcc(c){S.acc=c;document.documentElement.style.setProperty('--acc',c)}

// ---------- backup ----------
const skey=s=>s.title.toLowerCase()+'|'+s.artist.toLowerCase()+'|'+Math.round(s.dur||0);
async function saveFile(name,blob){
  let d=null;try{if(window.claude&&claude.use)d=await Promise.race([claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),4000))])}catch(e){}
  if(d){try{await d.save({filename:name,data:blob});toast('Backup disimpen')}catch(e){toast(e&&e.code==='declined'?'Dibatalin':e&&e.code==='host_unavailable'?'App ini gak bisa nyimpen file, buka di browser':'Gagal nyimpen')}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();toast('Backup didownload');
}
$('bkOut').onclick=()=>{
  const k=id=>{const s=song(id);return s?skey(s):null};
  const data={app:'putarin',v:1,at:new Date().toISOString(),liked:S.liked.map(k).filter(Boolean),pls:S.pls.map(p=>({name:p.name,songs:p.songs.map(k).filter(Boolean)})),
    plays:Object.fromEntries(Object.entries(S.plays).map(([id,n])=>[k(id),n]).filter(([x])=>x)),listen:S.listen,
    lyrics:Object.fromEntries([...S.songs.values()].filter(s=>s.lyrics).map(s=>[skey(s),s.lyrics])),edits:Object.fromEntries([...S.songs.values()].map(s=>[s.fname+'|'+(s.blob?s.blob.size:0),{title:s.title,artist:s.artist}])),
    settings:{eq:S.eq,norm:S.norm,fade:S.fade,acc:S.acc,rate:S.rate}};
  saveFile('putarin-backup.json',new Blob([JSON.stringify(data)],{type:'application/json'}));
};
$('bkImp').onclick=()=>{$('bkIn').value='';$('bkIn').click()};
$('bkIn').onchange=async()=>{const f=$('bkIn').files[0];if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.app!=='putarin')throw 0;
    for(const s of S.songs.values()){const e=d.edits&&d.edits[s.fname+'|'+(s.blob?s.blob.size:0)];if(e){s.title=e.title;s.artist=e.artist;await put('songs',s)}}
    const map=new Map([...S.songs.values()].map(s=>[skey(s),s.id]));const id=k=>map.get(k);
    for(const k of d.liked||[]){const i=id(k);if(i&&!S.liked.includes(i))S.liked.push(i)}
    for(const p of d.pls||[]){let ex=S.pls.find(x=>x.name===p.name);if(!ex){ex={id:uid(),name:p.name,songs:[],created:Date.now()};S.pls.push(ex)}for(const k of p.songs){const i=id(k);if(i&&!ex.songs.includes(i))ex.songs.push(i)}}
    for(const [k,n] of Object.entries(d.plays||{})){const i=id(k);if(i)S.plays[i]=Math.max(S.plays[i]||0,n)}
    for(const [k,l] of Object.entries(d.lyrics||{})){const i=id(k);if(i){const s=song(i);if(!s.lyrics){s.lyrics=l;await put('songs',s)}}}
    S.listen=Math.max(S.listen,d.listen||0);if(d.settings){Object.assign(S,{eq:d.settings.eq||S.eq,norm:!!d.settings.norm,fade:d.settings.fade!==false,rate:d.settings.rate||1});setAcc(d.settings.acc||S.acc);applyEQ();route();setRate(S.rate)}
    saveKV();render();renderSet();toast('Backup dipulihin')}catch(e){toast('File backup gak valid')}};

// ---------- lyrics ----------
function parseLRC(txt,src){
  const lines=[];
  for(const raw of String(txt).replace(/\r/g,'').split('\n')){
    const tags=[...raw.matchAll(/\[(\d{1,2}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    const text=raw.replace(/\[[^\]]*\]/g,'').trim();
    if(/^\[(ar|ti|al|by|offset|length|re|ve):/i.test(raw.trim()))continue;
    if(tags.length)for(const m of tags)lines.push({t:+m[1]*60+parseFloat(m[2].replace(':','.')),text});
    else if(text)lines.push({t:null,text});
  }
  const timed=lines.filter(l=>l.t!=null);
  if(timed.length===lines.length)lines.sort((a,b)=>a.t-b.t);
  return lines.length?{lines,src}:null;
}
const ts=t=>{const m=Math.floor(t/60),s=t-m*60;return '['+String(m).padStart(2,'0')+':'+s.toFixed(2).padStart(5,'0')+']'};
const toLRC=l=>l?l.lines.map(x=>(x.t!=null?ts(x.t)+' ':'')+x.text).join('\n'):'';
function wordsToLines(words){
  const out=[];let cur=null;
  for(const w of words){
    const tx=w.text.trim();if(!tx||/^[♪\[\(]/.test(tx))continue;
    const brk=!cur||w.start-cur.end>0.75||cur.n>=9||(/[.!?,]$/.test(cur.text)&&cur.n>=3);
    if(brk){cur={t:Math.max(0,w.start),text:tx,end:w.end,n:1};out.push(cur)}else{cur.text+=' '+tx;cur.end=w.end;cur.n++}
  }
  // drop a phrase repeated more than twice in a row (model loops)
  const res=[];for(const l of out){const k=l.text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'');const n=res.slice(-2).filter(r=>r.k===k).length;if(n<2)res.push({t:+l.t.toFixed(2),text:l.text,k})}
  return res.map(({t,text})=>({t,text}));
}
const lyrSong=()=>song(S.cur);
let lMode='view',lIdx=-1,worker=null,busy=false;
function openLyr(){if(!S.cur){toast('Putar lagu dulu');return}haptics.tap();$('full').classList.remove('on');$('lyr').classList.add('on');$('lyrBtn').classList.add('on');setLMode('view');renderLyr()}
function closeLyr(){$('lyr').classList.remove('on');$('lyrBtn').classList.remove('on');setLMode('view')}
function setLMode(m){lMode=m;$('lyr').classList.toggle('edit',m==='edit');$('lyr').classList.toggle('tapm',m==='tap')}
function renderLyr(){
  if(!$('lyr').classList.contains('on'))return;
  const s=lyrSong();if(!s){closeLyr();return}
  $('lT').textContent=s.title;$('lA').textContent=s.artist+(s.lyrics?{auto:' · lirik deteksi otomatis, cek lagi ya',tag:' · lirik dari file',edit:' · lirik kamu',lrc:' · lirik dari .lrc',net:' · lirik dari lrclib.net'}[s.lyrics.src]||'':'')+(isPrev(s)?' · preview, lirik gak sinkron':'');
  $('lAuto').disabled=busy;
  if(lMode==='edit'||lMode==='tap')return;
  const L=s.lyrics;lIdx=-2;
  if(busy){$('lb').className='lb';$('lb').innerHTML=`<div class="lempty"><h3 id="lbStage">Lagi nyiapin…</h3><div class="lprog"><i id="lbBar"></i></div><p id="lbSub">Pertama kali agak lama, modelnya sekitar 28 MB.</p></div>`;return}
  if((!L||!L.lines.length)&&!s._lrc&&!S.saver){fetchLyrics(s)}
  if(!L||!L.lines.length){$('lb').className='lb';$('lb').innerHTML=s._lrc==='busy'?`<div class="lempty"><div class="spin"></div><p>Nyari lirik di internet…</p></div>`:`<div class="lempty"><h3>Belum ada lirik</h3><p>Tekan “Cari online” buat nyari lirik di internet, “Deteksi otomatis” biar AI dengerin lagunya, atau “Edit” buat nulis sendiri.</p></div>`;return}
  const timed=L.lines.some(x=>x.t!=null)&&!isPrev(s);
  $('lb').className='lb'+(timed?'':' static');
  $('lb').innerHTML=L.lines.map((x,i)=>`<p class="lt" data-i="${i}">${esc(x.text)||'♪'}</p>`).join('');
  syncLyr();
}
function syncLyr(){
  if(!$('lyr').classList.contains('on')||lMode!=='view'||busy)return;
  const s=lyrSong();if(!s||!s.lyrics)return;const L=s.lyrics.lines,t=au.currentTime+0.15;
  let k=-1;for(let i=0;i<L.length;i++)if(L[i].t!=null&&L[i].t<=t)k=i;
  if(k>=0&&!isPrev(s)){const nx=L.slice(k+1).find(x=>x.t!=null),end=nx?nx.t:L[k].t+5,p=Math.max(0,Math.min(1,(t-L[k].t)/Math.max(.6,(end-L[k].t)*.85)));const cur=$('lb').querySelector('.lt.now');if(cur)cur.style.setProperty('--p',(p*100).toFixed(1)+'%')}
  if(k===lIdx)return;lIdx=k;
  $('lb').querySelectorAll('.lt').forEach((el,i)=>{el.classList.toggle('now',i===k);el.classList.toggle('past',i<k)});
  const el=$('lb').querySelector('.lt.now');if(el)$('lb').scrollTo({top:el.offsetTop-$('lb').clientHeight*0.3,behavior:'smooth'});
}
(function lyrLoop(){syncLyr();if(lMode==='tap')tapView();requestAnimationFrame(lyrLoop)})();
$('lb').onclick=e=>{const el=e.target.closest('.lt');if(!el)return;const s=lyrSong(),x=s&&s.lyrics&&s.lyrics.lines[+el.dataset.i];if(x&&x.t!=null){au.currentTime=x.t;if(au.paused)au.play().catch(()=>{})}};
$('lyrBtn').onclick=()=>$('lyr').classList.contains('on')?closeLyr():openLyr();
$('fLyr').onclick=openLyr;$('lClose').onclick=closeLyr;

async function detect(){
  const s=lyrSong();if(!s||busy)return;
  if(s.lyrics&&s.lyrics.src!=='auto'){const ok=await ask('Ganti lirik?','Lirik yang sekarang bakal diganti hasil deteksi.',null,'Ganti');if(!ok)return}
  busy=true;setLMode('view');renderLyr();const id=s.id,t0=performance.now();
  const stage=(h,sub,p)=>{if($('lbStage'))$('lbStage').textContent=h;if(sub!=null&&$('lbSub'))$('lbSub').textContent=sub;if(p!=null&&$('lbBar'))$('lbBar').style.width=p+'%'};
  let timer=null;
  try{
    stage('Lagi baca lagunya…',null,3);
    const ab=s.blob?await s.blob.arrayBuffer():await (await fetch(await streamURL(s))).arrayBuffer();const ac=new (window.AudioContext||window.webkitAudioContext)();const b=await ac.decodeAudioData(ab);ac.close&&ac.close();
    const oc=new OfflineAudioContext(1,Math.ceil(b.duration*16000),16000),src=oc.createBufferSource();src.buffer=b;
    const hp=oc.createBiquadFilter();hp.type='highpass';hp.frequency.value=120;const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=6500;
    src.connect(hp).connect(lp).connect(oc.destination);src.start();const audio=(await oc.startRendering()).getChannelData(0);
    let pk=0;for(let i=0;i<audio.length;i+=8)pk=Math.max(pk,Math.abs(audio[i]));if(pk>0)for(let i=0;i<audio.length;i++)audio[i]/=pk;
    if(!worker)worker=new Worker('lyrics-worker.js',{type:'module'});
    const est=b.duration*0.5;
    const words=await new Promise((ok,no)=>{
      worker.onmessage=e=>{const d=e.data;
        if(d.type==='load')stage('Lagi muat model AI…','Sekali download sekitar 28 MB.',Math.min(60,(d.progress||0)*0.6));
        else if(d.type==='stage'){const tl=performance.now();clearInterval(timer);timer=setInterval(()=>{const el=(performance.now()-tl)/1000;stage('AI lagi dengerin lagunya…','Udah '+Math.round(el)+' detik. Layarnya jangan dimatiin ya.',60+Math.min(38,el/est*38))},500)}
        else if(d.type==='done')ok(d.words);else if(d.type==='error')no(new Error(d.msg))};
      worker.onerror=e=>no(new Error(e.message||'worker'));
      worker.postMessage({id,audio,lang:$('lLang').value||null,remote:!window.claude},[audio.buffer]);
    });
    const lines=wordsToLines(words);const song=song(id);
    if(!lines.length){toast('Gak nemu suara nyanyian di lagu ini');}
    else{song.lyrics={lines,src:'auto'};await put('songs',song);toast('Lirik ketemu, cek dan edit kalau ada yang salah')}
  }catch(err){toast('Deteksi gagal: '+(err.message||err).slice(0,60))}
  finally{clearInterval(timer);busy=false;renderLyr()}
}
$('lAuto').onclick=detect;

function openEdit(){const s=lyrSong();if(!s)return;$('lTxt').value=toLRC(s.lyrics);setLMode('edit');$('lTxt').focus()}
$('lEdit').onclick=()=>{if(busy)return;lMode==='edit'?(setLMode('view'),renderLyr()):openEdit()};
$('lCancel').onclick=()=>{setLMode('view');renderLyr()};
$('lSave').onclick=async()=>{const s=lyrSong();if(!s)return;const v=$('lTxt').value.trim();s.lyrics=v?parseLRC(v,'edit'):null;await put('songs',s);setLMode('view');renderLyr();toast(v?'Lirik disimpen':'Lirik dihapus')};
$('lLrc').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const p=parseLRC(await f.text(),'lrc');if(!p){toast('File liriknya kosong');return}$('lTxt').value=toLRC(p);toast('Lirik ke-import, tekan Simpan')};
$('lStamp').onclick=()=>{const ta=$('lTxt'),v=ta.value,pos=ta.selectionStart,a=v.lastIndexOf('\n',pos-1)+1,bE=v.indexOf('\n',pos),b=bE<0?v.length:bE;
  const line=v.slice(a,b).replace(/^\s*(\[\d{1,2}:\d{1,2}(?:[.:]\d{1,3})?\]\s*)+/,'');const nl=ts(au.currentTime)+' '+line;
  ta.value=v.slice(0,a)+nl+v.slice(b);const nx=a+nl.length+1;ta.focus();ta.setSelectionRange(Math.min(nx,ta.value.length),Math.min(nx,ta.value.length))};
let tapL=[],tapI=0;
$('lTapGo').onclick=()=>{
  const p=parseLRC($('lTxt').value,'edit');if(!p){toast('Tulis liriknya dulu');return}
  tapL=p.lines.map(x=>({t:null,text:x.text}));tapI=0;setLMode('tap');au.currentTime=0;au.play().catch(()=>{});tapView();
};
function tapView(){const c=tapL[tapI],n=tapL[tapI+1];$('tapCur').textContent=c?c.text||'♪':'Udah semua!';$('tapNext').textContent=n?'Berikutnya: '+n.text:'';$('tapInfo').textContent=fmt(au.currentTime)+' · baris '+Math.min(tapI+1,tapL.length)+' dari '+tapL.length;$('tapBtn').disabled=!c}
const tapHit=()=>{if(tapI<tapL.length){tapL[tapI].t=+Math.max(0,au.currentTime-0.1).toFixed(2);tapI++;if(tapI>=tapL.length)tapDone()}};
$('tapBtn').onclick=tapHit;
$('tapBack').onclick=()=>{if(tapI>0){tapI--;tapL[tapI].t=null;au.currentTime=Math.max(0,(tapI>0?tapL[tapI-1].t:0)||0)}};
function tapDone(){$('lTxt').value=tapL.map(x=>(x.t!=null?ts(x.t)+' ':'')+x.text).join('\n');setLMode('edit');toast('Waktu kepasang, tekan Simpan lirik')}
$('tapStop').onclick=tapDone;
document.addEventListener('keydown',e=>{if(lMode==='tap'&&e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();tapHit()}},true);

// ---------- online catalog: Deezer (30s previews, legal), Audius (full free songs), lrclib (lyrics) ----------
const TF = { id: 10468691, name: 'Toby Fox', pic: 'https://api.deezer.com/artist/10468691/image' };
const TFV = { t: 'dzartist', id: '10468691' };
const ONLINE_T = new Set(['chart', 'dzartist', 'dzalbum', 'dzgenre', 'radio', 'aud', 'mix']);
const OV = {};
const AU = 'https://api.audius.co/v1';
const GENRES = [[132, 'Pop'], [116, 'Hip Hop'], [165, 'R&B'], [152, 'Rock'], [113, 'Dance'], [106, 'Electro'], [85, 'Alternatif'], [16, 'Asia & K-Pop'], [129, 'Jazz'], [169, 'Soul & Funk'], [144, 'Reggae'], [173, 'Film & Game']];
function song(id) { return S.songs.get(id) || S.online.get(id); }
function hasSong(id) { return S.songs.has(id) || S.online.has(id); }

const dzCache = new Map(); let jpN = 0;
function dz(path) {
  const hit = dzCache.get(path); if (hit && Date.now() - hit.at < 6e5) return Promise.resolve(hit.d);
  const url = 'https://api.deezer.com' + path + (path.includes('?') ? '&' : '?');
  return new Promise((ok, no) => {
    const cb = '__dz' + (++jpN), sc = document.createElement('script');
    const done = () => { clearTimeout(tm); delete window[cb]; sc.remove(); };
    const tm = setTimeout(() => { done(); no(new Error('timeout')); }, 15000);
    window[cb] = d => { done(); if (d && d.error) no(new Error(d.error.message || 'deezer')); else { dzCache.set(path, { d, at: Date.now() }); ok(d); } };
    sc.onerror = () => { done(); no(new Error('net')); };
    sc.src = url + 'output=jsonp&callback=' + cb; document.head.appendChild(sc);
  });
}
async function auApi(path) { const r = await fetch(AU + path + (path.includes('?') ? '&' : '?') + 'app_name=putarin'); if (!r.ok) throw new Error('audius'); return (await r.json()).data || []; }

function dzTrack(t) {
  const id = 'dz:' + t.id, ex = S.songs.get(id) || S.online.get(id);
  if (ex) { if (t.preview) { ex.url = t.preview; ex.urlAt = Date.now(); } return id; }
  const al = t.album || {};
  S.online.set(id, { id, src: 'deezer', rid: t.id, title: t.title, artist: t.artist ? t.artist.name : '', artistId: t.artist ? t.artist.id : null, album: al.title || '', albumId: al.id || null,
    coverUrl: al.cover_medium || al.cover || '', coverSmall: al.cover_small || al.cover_medium || '', coverBig: al.cover_xl || al.cover_big || al.cover_medium || '', dur: 30, full: t.duration || 0,
    url: t.preview || '', urlAt: Date.now(), explicit: !!t.explicit_lyrics, link: t.link || ('https://www.deezer.com/track/' + t.id), added: Date.now() });
  return id;
}
function auTrack(t) {
  const id = 'au:' + t.id; if (S.songs.has(id) || S.online.has(id)) return id;
  const art = t.artwork || {};
  S.online.set(id, { id, src: 'audius', rid: t.id, title: t.title, artist: t.user ? t.user.name : 'Audius', artistId: null, album: t.genre || 'Audius', coverUrl: art['480x480'] || art['150x150'] || '',
    coverSmall: art['150x150'] || '', coverBig: art['1000x1000'] || art['480x480'] || '', dur: t.duration, full: t.duration, url: AU + '/tracks/' + t.id + '/stream?app_name=putarin',
    explicit: false, link: t.permalink ? 'https://audius.co' + t.permalink : 'https://audius.co', added: Date.now() });
  return id;
}
async function streamURL(s) {
  if (s.src === 'deezer' && S.ytKey && S.full && !s.ytBad) { const v = await ytFind(s); if (v) return 'yt:' + v; }
  if (s.src === 'deezer') {
    if (!s.url || Date.now() - (s.urlAt || 0) > 12e5) {
      try { const t = await dz('/track/' + s.rid + '?_=' + Math.floor(Date.now() / 6e5)); s.url = t.preview || ''; s.urlAt = Date.now(); s.release = t.release_date; s.bpm = t.bpm; s.full = t.duration || s.full; } catch (e) { /* keep old url */ }
    }
    return s.url;
  }
  if (s.src === 'audius') return AU + '/tracks/' + s.rid + '/stream?app_name=putarin&_=' + Date.now();
  return s.url || '';
}
// ---------- full songs through the official YouTube player (needs the user's own free API key) ----------
const isPrev = s => s && s.src === 'deezer' && !(au.mode === 'yt' && S.cur === s.id);
const isoDur = d => { const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || '') || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const norm = t => String(t || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
async function ytFind(s) {
  if (S.ytmap[s.id] !== undefined) return S.ytmap[s.id];
  const key = encodeURIComponent(S.ytKey), q = encodeURIComponent((s.artist + ' ' + s.title).replace(/\(feat[^)]*\)/ig, ''));
  try {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=8&q=${q}&key=${key}`);
    if (!r.ok) { const j = await r.json().catch(() => ({})); const why = j.error && j.error.errors && j.error.errors[0] && j.error.errors[0].reason; toast(why === 'quotaExceeded' ? 'Jatah YouTube hari ini abis, sementara pake preview' : 'Kunci YouTube nya bermasalah, cek di Pengaturan'); return null; }
    const items = ((await r.json()).items || []).filter(i => i.id && i.id.videoId); if (!items.length) { S.ytmap[s.id] = null; saveKV(); return null; }
    const d = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${items.map(i => i.id.videoId).join(',')}&key=${key}`)).json();
    const dur = {}; (d.items || []).forEach(v => { dur[v.id] = isoDur(v.contentDetails && v.contentDetails.duration); });
    const nt = norm(s.title), na = norm(s.artist), BAD = /\b(live|cover|karaoke|slowed|sped|nightcore|8d|reaction|tutorial|instrumental|remix|lyrics? video|1 hour|loop|extended)\b/i;
    let best = null, bs = -1e9;
    for (const it of items) {
      const id = it.id.videoId, vt = norm(it.snippet.title), ch = norm(it.snippet.channelTitle), df = s.full && dur[id] ? Math.abs(dur[id] - s.full) : 20;
      let sc = 0; if (nt && vt.includes(nt)) sc += 4; if (na && (ch.includes(na) || vt.includes(na))) sc += 3; if (/ topic$/.test(ch)) sc += 3; if (/official/.test(vt)) sc += 1;
      if (BAD.test(it.snippet.title) && !BAD.test(s.title)) sc -= 6; sc -= df / 6; if (df > 60) sc -= 8;
      if (sc > bs) { bs = sc; best = id; }
    }
    if (bs < -6) best = null;
    S.ytmap[s.id] = best; saveKV(); return best;
  } catch (e) { return null; }
}
const YT_GUIDE = `<ol class="steps2"><li>Buka <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">halaman YouTube Data API</a> terus login pake akun Google kamu.</li><li>Kalo disuruh, bikin project baru. Namanya bebas, misal Putarin.</li><li>Tekan <b>Aktifkan</b> (Enable).</li><li>Buka menu <b>Kredensial</b>, tekan <b>Buat kredensial</b>, pilih <b>Kunci API</b>, terus salin kuncinya.</li><li>Tempel di bawah ini, tekan Simpan. Selesai, semua lagu jadi full.</li></ol><p class="dimp">Gratis, gak perlu kartu kredit. Jatahnya sekitar 100 lagu baru per hari, lagu yang udah pernah diputer gak makan jatah lagi. Diputer lewat player YouTube resmi, jadi kadang ada iklan dan video nya keliatan di pojok.</p>`;
async function testKey(k) { try { const r = await fetch(`https://www.googleapis.com/youtube/v3/search?part=id&type=video&maxResults=1&q=music&key=${encodeURIComponent(k)}`); return r.ok; } catch (e) { return false; } }
async function saveKey(k, from) {
  k = (k || '').trim(); if (!k) { S.ytKey = ''; saveKV(); toast('Kunci YouTube dihapus'); return true; }
  toast('Ngecek kunci…'); if (!(await testKey(k))) { toast('Kuncinya gak bisa dipake. Pastiin YouTube Data API udah diaktifin'); return false; }
  S.ytKey = k; S.full = true; for (const v of [...S.online.values(), ...S.songs.values()]) v.ytBad = false; saveKV(); haptics.success && haptics.success(); toast('Mantap, sekarang semua lagu full'); render(); return true;
}
function askYT() {
  sheet(`<h3>Mau semua lagu full?</h3><p class="dimp">Lagu dari Deezer cuma preview 30 detik. Biar full, Putarin muter versi lengkapnya lewat player YouTube resmi. Kamu cuma perlu kunci YouTube gratis, sekali aja.</p>${YT_GUIDE}<div class="sbox kbox"><input id="ykIn" placeholder="Tempel kunci API di sini" autocomplete="off" spellcheck="false"></div><div class="sbt"><button class="pill" data-close="1">Nanti</button><button class="pill pr" id="ykSave">Simpan</button></div>`);
  $('ykSave').onclick = async () => { if (await saveKey($('ykIn').value)) { closeSheet(); const c = song(S.cur); if (c && c.src === 'deezer') load(c.id); } };
}
// YouTube rules: its player only plays while the app is on screen
let bgYT = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (au.mode === 'yt' && !au.paused) { bgYT = true; userPaused = true; au.pause(); } } else if (bgYT) { bgYT = false; softPlay(); } });
new MutationObserver(placeYT).observe($('full'), { attributes: true, attributeFilter: ['class'] });
const strip = s => { const o = { ...s }; delete o.blob; delete o.cover; return o; };
function ensureSaved(id) {
  const s = song(id); if (!s || S.songs.has(id)) return;
  const rec = { ...strip(s), added: Date.now() }; S.songs.set(id, rec); S.online.delete(id); put('songs', rec);
}
function rememberOnline(id) {
  if (S.songs.has(id) || !S.online.has(id)) return;
  S.omc[id] = strip(S.online.get(id));
  const keys = Object.keys(S.omc); if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete S.omc[k];
}

// ---------- views ----------
async function fetchView(v) {
  if (v.t === 'chart') { const d = v.id === 'id' ? await dz('/playlist/1116188761/tracks?limit=100') : await dz('/chart/0/tracks?limit=100'); return { ids: d.data.map(dzTrack), title: v.id === 'id' ? 'Top Indonesia' : 'Top Global' }; }
  if (v.t === 'dzartist') {
    const [a, top, al, rel] = await Promise.all([dz('/artist/' + v.id), dz(`/artist/${v.id}/top?limit=50`), dz(`/artist/${v.id}/albums?limit=40`).catch(() => ({ data: [] })), dz(`/artist/${v.id}/related?limit=12`).catch(() => ({ data: [] }))]);
    return { ids: top.data.map(dzTrack), title: a.name, pic: a.picture_big || a.picture_medium, sub: (a.nb_fan || 0).toLocaleString('id-ID') + ' fans · ' + (a.nb_album || 0) + ' album', albums: al.data, related: rel.data, artist: { id: a.id, name: a.name, pic: a.picture_medium } };
  }
  if (v.t === 'dzalbum') {
    const a = await dz('/album/' + v.id); const alb = { id: a.id, title: a.title, cover_medium: a.cover_medium, cover_small: a.cover_small, cover_xl: a.cover_xl };
    return { ids: ((a.tracks && a.tracks.data) || []).map(t => dzTrack({ ...t, album: alb })), title: a.title, pic: a.cover_big || a.cover_medium, sub: (a.artist ? a.artist.name : '') + ' · ' + (a.release_date || '').slice(0, 4) + ' · ' + (a.nb_tracks || 0) + ' lagu', artistId: a.artist && a.artist.id };
  }
  if (v.t === 'dzgenre') { const [tr, ar] = await Promise.all([dz(`/chart/${v.id}/tracks?limit=60`), dz(`/genre/${v.id}/artists?limit=30`).catch(() => ({ data: [] }))]); return { ids: tr.data.map(dzTrack), title: v.name || 'Genre', artists: ar.data }; }
  if (v.t === 'radio') { const d = await dz(`/artist/${v.id}/radio?limit=60`); return { ids: d.data.map(dzTrack), title: 'Radio ' + (v.name || '') }; }
  if (v.t === 'aud') { const d = await auApi('/tracks/trending?limit=60'); return { ids: d.filter(t => t.is_streamable !== false).map(auTrack), title: 'Lagu full gratis' }; }
  if (v.t === 'mix') {
    const arts = mixArtists(); if (!arts.length) return { ids: [], title: 'Mix harian' };
    const res = await Promise.all(arts.slice(0, 5).map(a => dz(`/artist/${a.id}/radio?limit=25`).catch(() => ({ data: [] }))));
    const ids = [...new Set(res.flatMap(r => r.data.map(dzTrack)))]; seeded(ids, dayKey()); return { ids: ids.slice(0, 60), title: 'Mix harian' };
  }
  if (v.t === 'search') {
    const q = encodeURIComponent(v.q), tab = v.tab || 'song';
    if (tab === 'song') { const d = await dz(`/search?q=${q}&limit=60`); return { ids: d.data.map(dzTrack) }; }
    if (tab === 'artist') { const d = await dz(`/search/artist?q=${q}&limit=30`); return { ids: [], artists: d.data }; }
    if (tab === 'album') { const d = await dz(`/search/album?q=${q}&limit=30`); return { ids: [], albums: d.data }; }
    if (tab === 'audius') { const d = await auApi(`/tracks/search?query=${q}&limit=40`); return { ids: d.filter(t => t.is_streamable !== false).map(auTrack) }; }
    const qq = v.q.toLowerCase();
    return { ids: [...S.songs.values()].filter(s => (s.title + ' ' + s.artist + ' ' + s.album).toLowerCase().includes(qq)).map(s => s.id) };
  }
  return { ids: [] };
}
async function ensureView(v, force) {
  const k = vKey(v); if (!force && OV[k] && !OV[k].err && Date.now() - (OV[k].at || 0) < 6e5) return OV[k];
  OV[k] = { loading: true }; if (vKey(S.view) === k) { renderHero(); renderRows(); }
  try { OV[k] = await fetchView(v); OV[k].at = Date.now(); } catch (e) { OV[k] = { err: true }; }
  if (vKey(S.view) === k) { enterAnim(); render(); } return OV[k];
}
function go(v, root) {
  if (v.t === 'tf') v = { ...TFV };
  if (!root && S.view && vKey(S.view) !== vKey(v)) { S.nav.push(S.view); if (S.nav.length > 30) S.nav.shift(); }
  if (root) S.nav = [];
  S.view = v; $('q').value = ''; $('sort').value = 'custom'; $('main').scrollTop = 0; S.selMode = false; S.picked.clear(); renderSel();
  enterAnim(); render(); renderBnav();
  if (ONLINE_T.has(v.t) || (v.t === 'search' && v.q)) ensureView(v);
  if (v.t === 'home') loadHome();
}
function onBack() {
  if ($('pop').classList.contains('on')) { closePop(); return true; }
  if ($('dlg').classList.contains('on')) { $('dlgNo').click(); return true; }
  if ($('sheet').classList.contains('on')) { closeSheet(); return true; }
  if ($('set').classList.contains('on')) { $('set').classList.remove('on'); return true; }
  if ($('lyr').classList.contains('on')) { if (lMode !== 'view') { setLMode('view'); renderLyr(); } else closeLyr(); return true; }
  if ($('full').classList.contains('on')) { $('full').classList.remove('on'); return true; }
  if ($('queue').classList.contains('on')) { $('qClose').click(); return true; }
  if (S.selMode) { $('selBtn').click(); return true; }
  if (S.nav.length) { S.view = S.nav.pop(); enterAnim(); render(); renderBnav(); if (ONLINE_T.has(S.view.t) || (S.view.t === 'search' && S.view.q)) ensureView(S.view); return true; }
  if (S.view.t !== 'home') { go({ t: 'home' }, true); return true; }
  return false;
}
let animT = 0;
function enterAnim() { const m = $('main'); m.classList.remove('vin'); void m.offsetWidth; m.classList.add('vin'); clearTimeout(animT); animT = setTimeout(() => m.classList.remove('vin'), 1400); }
const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
const dayKey = () => new Date().toDateString();
function seeded(a, key) { let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0; for (let i = a.length - 1; i > 0; i--) { h = (h * 1664525 + 1013904223) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function mixArtists() {
  const m = new Map(); S.fav.forEach(a => m.set(a.id, a));
  Object.entries(S.plays).sort((a, b) => b[1] - a[1]).forEach(([id]) => { const s = song(id); if (s && s.src === 'deezer' && s.artistId && !m.has(s.artistId)) m.set(s.artistId, { id: s.artistId, name: s.artist }); });
  S.liked.forEach(id => { const s = song(id); if (s && s.src === 'deezer' && s.artistId && !m.has(s.artistId)) m.set(s.artistId, { id: s.artistId, name: s.artist }); });
  return [...m.values()];
}
function showActs(on, lib) {
  document.querySelector('.acts').style.display = on ? '' : 'none';
  document.querySelector('.upl').style.display = lib === false ? 'none' : '';
}
function heroOnline(v) {
  document.querySelector('.tool').style.display = v.t === 'search' ? 'none' : '';
  const o = OV[vKey(v)] || {};
  $('tbl').style.display = ['home', 'lib'].includes(v.t) || (v.t === 'search' && (!v.q || ['artist', 'album'].includes(v.tab))) ? 'none' : '';
  if (v.t === 'home') { showActs(false); $('main').style.setProperty('--hc', `hsl(${(new Date().getHours() * 15) % 360} 45% 30%)`); $('hero').innerHTML = `<div class="hg"><p>${greet()}</p><h1>Mau dengerin apa hari ini?</h1></div>`; return; }
  if (v.t === 'lib') { showActs(false); $('main').style.setProperty('--hc', 'hsl(28 45% 30%)'); $('hero').innerHTML = `<div class="hg"><p>Punya kamu</p><h1>Pustaka</h1><div class="meta">${S.songs.size} lagu · ${S.pls.length} playlist</div></div>`; return; }
  if (v.t === 'search') {
    showActs(false); $('main').style.setProperty('--hc', 'hsl(190 45% 28%)');
    if (!$('sq')) $('hero').innerHTML = `<div class="hg" style="width:100%"><h1>Cari</h1><div class="sbox"><svg class="i"><use href="#i-search"/></svg><input id="sq" type="search" placeholder="Artis, lagu, atau album" autocomplete="off" enterkeyhint="search" aria-label="Cari lagu online"></div><div class="tabs" id="stabs"></div></div>`;
    if ($('sq').value !== (v.q || '') && document.activeElement !== $('sq')) $('sq').value = v.q || '';
    $('stabs').innerHTML = [['song', 'Lagu'], ['artist', 'Artis'], ['album', 'Album'], ['audius', 'Full gratis'], ['mine', 'Pustakaku']].map(([k, n]) => `<button class="chip" data-tab="${k}" aria-pressed="${(v.tab || 'song') === k}">${n}</button>`).join('');
    if (v.q && ['song', 'audius', 'mine'].includes(v.tab || 'song')) { showActs(true, false); }
    return;
  }
  showActs(true, false);
  const h = hue(o.title || v.name || v.t); $('main').style.setProperty('--hc', `hsl(${h} 45% 30%)`);
  const kind = { chart: 'Chart', dzartist: 'Artis', dzalbum: 'Album', dzgenre: 'Genre', radio: 'Radio', aud: 'Audius · lagu lengkap', mix: 'Dibuat buat kamu' }[v.t];
  const pic = o.pic ? `<div class="cv"${v.t === 'dzartist' ? ' style="border-radius:50%"' : ''}><img src="${esc(o.pic)}" alt=""></div>` : `<div class="cv" style="background:linear-gradient(135deg,hsl(${h} 60% 45%),hsl(${(h + 60) % 360} 60% 30%))"><svg class="i"><use href="#${v.t === 'aud' ? 'i-note' : v.t === 'radio' ? 'i-rep' : 'i-play'}"/></svg></div>`;
  const followed = v.t === 'dzartist' && S.fav.some(a => String(a.id) === String(v.id));
  $('hero').innerHTML = `${pic}<div><p>${kind}</p><h1>${esc(o.title || v.name || (o.loading ? 'Memuat…' : ''))}</h1><div class="meta">${esc(o.sub || (o.ids ? o.ids.length + ' lagu' : ''))}${v.t === 'aud' ? ' · diputar penuh, gratis & legal' : v.t !== 'search' && v.t !== 'aud' ? (S.ytKey && S.full ? ' · full lewat YouTube' : ' · preview 30 detik') : ''}</div></div>`;
  $('plTools').innerHTML = v.t === 'dzartist' ? `<button class="ghostb" data-go="radio:${esc(String(v.id))}:${esc(o.title || '')}">Radio artis</button> <button class="ghostb" id="follow">${followed ? 'Diikuti ✓' : 'Ikuti'}</button>` : v.t === 'dzalbum' && o.artistId ? `<button class="ghostb" data-go="dzartist:${o.artistId}">Lihat artis</button>` : '';
  if ($('follow')) $('follow').onclick = () => { const i = S.fav.findIndex(a => String(a.id) === String(v.id)); if (i >= 0) S.fav.splice(i, 1); else S.fav.push(o.artist); saveKV(); haptics.light(); toast(i >= 0 ? 'Berhenti ngikutin' : 'Ngikutin ' + o.title); renderHero(); };
  $('playList').disabled = !(o.ids && o.ids.length);
}
const tcard = (id, key, i) => { const s = song(id); return s ? `<button class="tc" data-pl="${esc(key)}" data-i="${i}"><div class="cv">${cvHTML(s)}</div><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></button>` : ''; };
const acard = a => `<button class="tc ar" data-go="dzartist:${a.id}"><div class="cv"><img src="${esc(a.picture_medium || a.picture || '')}" alt="" loading="lazy"></div><b>${esc(a.name)}</b><small>Artis</small></button>`;
const albcard = a => `<button class="tc" data-go="dzalbum:${a.id}"><div class="cv"><img src="${esc(a.cover_medium || a.cover || '')}" alt="" loading="lazy"></div><b>${esc(a.title)}</b><small>${esc((a.release_date || '').slice(0, 4) || (a.artist ? a.artist.name : 'Album'))}</small></button>`;
const sect = (t, more, body) => `<section class="hs"><h2>${t}${more ? `<button class="more" data-go="${more}">Lihat semua</button>` : ''}</h2><div class="hrow">${body}</div></section>`;
const genreTiles = () => `<div class="gtiles">${GENRES.map(([id, n]) => `<button class="gt" data-go="dzgenre:${id}:${esc(n)}" style="--g:${hue(n) % 360}">${esc(n)}</button>`).join('')}</div>`;
function homeHTML() {
  const filt = ids => (ids || []).filter(id => !(S.noExp && song(id) && song(id).explicit));
  const rec = [...new Set(S.hist.map(h => h.id))].filter(hasSong).slice(0, 6);
  const q = rec.length ? `<div class="quick">${rec.map(id => { const s = song(id); return `<button class="qk" data-play="${esc(id)}"><div class="cv">${cvHTML(s)}</div><b>${esc(s.title)}</b></button>`; }).join('')}</div>` : '';
  const arts = mixArtists();
  const mixes = arts.length ? sect('Mix buat kamu', '', `<button class="tc" data-go="mix:day"><div class="cv mixc" style="--g:${hue(dayKey()) % 360}"><span>Mix<br>harian</span></div><b>Mix harian</b><small>${esc(arts.slice(0, 3).map(a => a.name).join(', '))}</small></button>` + arts.slice(0, 8).map(a => `<button class="tc" data-go="radio:${a.id}:${esc(a.name)}"><div class="cv mixc" style="--g:${hue(a.name) % 360}">${a.pic ? `<img src="${esc(a.pic)}" alt="">` : ''}<span>Radio</span></div><b>Radio ${esc(a.name)}</b><small>Mix tanpa henti</small></button>`).join(''))
    : `<section class="hs"><div class="onbc"><b>Pilih artis favoritmu</b><p>Biar beranda ngasih mix yang pas buat kamu.</p><button class="pill pr" id="onbGo">Pilih artis</button></div></section>`;
  const row = (key, t, more) => { const o = OV[key]; const ids = filt(o && o.ids).slice(0, 14); return sect(t, more, o && o.err ? '<p class="dimp">Gak nyambung ke internet. <button class="chip" data-retry="1">Coba lagi</button></p>' : ids.length ? ids.map((id, i) => tcard(id, key, i)).join('') : '<div class="spin"></div>'); };
  const ar = OV.homeArtists;
  const tf = OV[vKey(TFV)], tfIds = filt(tf && tf.ids).slice(0, 14);
  const tfSec = `<section class="hs tfs"><button class="tfh" data-go="dzartist:${TF.id}"><div class="cv"><img src="${esc(tf && tf.pic || TF.pic)}" alt=""></div><div><small>Artis favoritmu</small><b>Toby Fox</b><span>UNDERTALE · DELTARUNE</span></div></button><div class="hrow">${tfIds.length ? tfIds.map((id, i) => tcard(id, vKey(TFV), i)).join('') : tf && tf.err ? '<p class="dimp">Gak nyambung ke internet.</p>' : '<div class="spin"></div>'}</div>${tf && tf.albums ? `<h2 style="margin-top:18px">Soundtrack Undertale & Deltarune</h2><div class="hrow">${tf.albums.map(albcard).join('')}</div>` : ''}</section>`;
  return `<div class="home">${q}${tfSec}${mixes}${row(vKey({ t: 'chart', id: 'id' }), 'Top Indonesia', 'chart:id')}${row(vKey({ t: 'chart', id: 'gl' }), 'Top Global', 'chart:gl')}${row(vKey({ t: 'aud' }), 'Lagu full gratis · Audius', 'aud:')}${ar && ar.length ? sect('Artis populer', '', ar.map(acard).join('')) : ''}<section class="hs"><h2>Jelajah genre</h2>${genreTiles()}</section>${S.ytKey ? '' : `<p class="note" style="padding:8px 0 24px">Lagu Deezer sekarang masih preview 30 detik. <button class="chip" id="ytAsk">Bikin semua lagu full</button></p>`}</div>`;
}
let homeLoading = false;
async function loadHome() {
  if (homeLoading) return; homeLoading = true;
  const jobs = [ensureView({ ...TFV }), ensureView({ t: 'chart', id: 'id' }), ensureView({ t: 'chart', id: 'gl' }), ensureView({ t: 'aud' })];
  if (!OV.homeArtists) jobs.push(dz('/chart/0/artists?limit=20').then(d => { OV.homeArtists = d.data; }).catch(() => {}));
  await Promise.allSettled(jobs); homeLoading = false; if (S.view.t === 'home') renderAlt();
}
function libHTML() {
  const L = [['tf', 'Toby Fox', 'Artis favoritmu', 'i-heart'], ['all', 'Semua lagu', S.songs.size + ' lagu', 'i-note'], ['liked', 'Lagu yang disukai', S.liked.filter(hasSong).length + ' lagu', 'i-heart'], ['recent', 'Baru diputar', 'Riwayat', 'i-rep'], ['top', 'Paling sering', 'Favoritmu', 'i-play'], ['artists', 'Artis', 'Dari pustaka', 'i-note'], ['stats', 'Rekap', 'Statistik', 'i-q'], ['fresh', 'Baru ditambah', 'Playlist pintar', 'i-plus'], ['never', 'Belum diputar', 'Playlist pintar', 'i-note']];
  return `<div class="libl">${L.map(([t, n, c, ic]) => `<button class="nv" data-v="${t}"><div class="cv" style="background:hsl(${hue(t) % 360} 45% 38%)"><svg class="i"><use href="#${ic}"/></svg></div><div><b>${n}</b><small>${c}</small></div></button>`).join('')}
  <h3 class="lh3">Playlist <button class="chip" id="libNew">+ Playlist baru</button> <label class="chip" style="position:relative;overflow:hidden">Upload MP3<input type="file" accept="audio/mpeg,audio/*,.mp3" multiple style="position:absolute;inset:0;opacity:0" id="libUp"></label></h3>
  ${S.pls.length ? S.pls.map(p => { const f = song(p.songs.find(hasSong)); return `<button class="nv" data-v="pl" data-id="${esc(p.id)}"><div class="cv">${plCv(p, f)}</div><div><b>${esc(p.name)}</b><small>Playlist · ${p.songs.filter(hasSong).length} lagu</small></div></button>`; }).join('') : '<p class="dimp">Belum ada playlist.</p>'}</div>`;
}
function searchHTML() {
  const v = S.view, o = OV[vKey(v)];
  if (!v.q) return `<div class="home">${S.srch.length ? `<section class="hs"><h2>Pencarian terakhir <button class="more" id="clrS">Hapus</button></h2><div class="chips">${S.srch.map(t => `<button class="chip" data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div></section>` : ''}<section class="hs"><h2>Jelajah genre</h2>${genreTiles()}</section></div>`;
  if (!o || o.loading) return v.tab === 'artist' || v.tab === 'album' ? '<div class="empty"><div class="spin"></div></div>' : '';
  if (v.tab === 'artist') return o.artists && o.artists.length ? `<div class="grid2">${o.artists.map(acard).join('')}</div>` : '<div class="empty"><h2>Gak ketemu</h2></div>';
  if (v.tab === 'album') return o.albums && o.albums.length ? `<div class="grid2">${o.albums.map(albcard).join('')}</div>` : '<div class="empty"><h2>Gak ketemu</h2></div>';
  return '';
}
function renderAlt() {
  const v = S.view, el = $('alt'), el2 = $('alt2'); el2.innerHTML = '';
  if (v.t === 'home') { el.innerHTML = homeHTML(); return; }
  if (v.t === 'lib') { el.innerHTML = libHTML(); return; }
  if (v.t === 'search') { el.innerHTML = searchHTML(); return; }
  if (ONLINE_T.has(v.t)) {
    el.innerHTML = ''; const o = OV[vKey(v)] || {};
    if (v.t === 'dzartist') el2.innerHTML = (o.albums && o.albums.length ? sect('Album & single', '', o.albums.map(albcard).join('')) : '') + (o.related && o.related.length ? sect('Fans juga suka', '', o.related.map(acard).join('')) : '');
    if (v.t === 'dzgenre' && o.artists && o.artists.length) el2.innerHTML = sect('Artis ' + esc(v.name || ''), '', o.artists.map(acard).join(''));
    return;
  }
  renderAltLib();
}
let sqT = 0;
$('main').addEventListener('input', e => {
  if (e.target.id !== 'sq') return; clearTimeout(sqT);
  sqT = setTimeout(() => { const q = e.target.value.trim(); S.view = { t: 'search', q, tab: S.view.tab || 'song' }; renderAlt(); renderHero(); renderRows(); if (q.length >= 2) ensureView(S.view).then(o => { if (o && !o.err && q.length > 2) { S.srch = [q, ...S.srch.filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 12); saveKV(); } }); }, 380);
});
$('main').addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-pl],[data-play],[data-tab],[data-q],[data-retry],#onbGo,#clrS,#libNew,#ytAsk,.libl .nv');
  if (!t) return; haptics.tap();
  if (t.matches('.libl .nv')) { go(t.dataset.v === 'pl' ? { t: 'pl', id: t.dataset.id } : { t: t.dataset.v }); return; }
  if (t.id === 'onbGo') { onboard(); return; }
  if (t.id === 'ytAsk') { askYT(); return; }
  if (t.id === 'clrS') { S.srch = []; saveKV(); renderAlt(); return; }
  if (t.id === 'libNew') { newPl(false); return; }
  if (t.dataset.retry) { if (S.view.t === 'home') { for (const k of Object.keys(OV)) if (OV[k].err) delete OV[k]; loadHome(); renderAlt(); } else ensureView(S.view, true); return; }
  if (t.dataset.tab) { S.view = { t: 'search', q: S.view.q || '', tab: t.dataset.tab }; renderHero(); renderAlt(); renderRows(); if (S.view.q) ensureView(S.view); return; }
  if (t.dataset.q) { $('sq').value = t.dataset.q; S.view = { t: 'search', q: t.dataset.q, tab: 'song' }; render(); ensureView(S.view); return; }
  if (t.dataset.play) { const ids = [...new Set(S.hist.map(h => h.id))].filter(hasSong); playFrom(ids, Math.max(0, ids.indexOf(t.dataset.play))); return; }
  if (t.dataset.pl) { const o = OV[t.dataset.pl]; if (o && o.ids) { const ids = o.ids.filter(id => !(S.noExp && song(id).explicit)); playFrom(ids, +t.dataset.i); S.ctx.key = t.dataset.pl; } return; }
  const [ty, id, ...rest] = t.dataset.go.split(':'); const name = rest.join(':');
  if (ty === 'aud') go({ t: 'aud' }); else if (ty === 'chart') go({ t: 'chart', id }); else go({ t: ty, id, name });
});
$('main').addEventListener('change', e => { if (e.target.id === 'libUp') { addFiles(e.target.files); e.target.value = ''; } });
document.addEventListener('submit', e => { if (e.target.closest && e.target.closest('.hg')) e.preventDefault(); });

// bottom navigation (phones)
function renderBnav() { const t = S.view.t, sec = t === 'home' ? 'home' : t === 'search' ? 'search' : ONLINE_T.has(t) ? '' : 'lib'; document.querySelectorAll('#bnav button').forEach(b => b.setAttribute('aria-current', b.dataset.b === sec)); }
$('bnav').onclick = e => { const b = e.target.closest('button'); if (!b) return; haptics.tap(); go({ t: b.dataset.b }, true); if (b.dataset.b === 'search') setTimeout(() => $('sq') && $('sq').focus(), 60); };
function renderMini() { }

// ---------- sheets: info, share, full version, onboarding ----------
function sheet(html) { $('sheetB').innerHTML = html; $('sheet').classList.add('on'); }
function closeSheet() { $('sheet').classList.remove('on'); }
$('sheet').addEventListener('click', e => { if (e.target === $('sheet') || e.target.closest('[data-close]')) closeSheet(); });
function songInfo(id) {
  const s = song(id); if (!s) return;
  const row = (k, v) => v ? `<div class="ir"><span>${k}</span><b>${esc(String(v))}</b></div>` : '';
  sheet(`<h3>Info lagu</h3><div class="ihead"><div class="cv">${cvHTML(s)}</div><div><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></div></div>${row('Album', s.album)}${row('Durasi', fmt(s.full || s.dur))}${row('Sumber', { deezer: 'Deezer (preview 30 detik)', audius: 'Audius (lagu lengkap)' }[s.src] || 'File MP3 kamu')}${row('Rilis', s.release)}${row('BPM', s.bpm ? Math.round(s.bpm) : '')}${row('Explicit', s.explicit ? 'Ya' : '')}${row('Diputar', (S.plays[id] || 0) + ' kali')}${row('Disimpen', S.songs.has(id) ? new Date(s.added).toLocaleDateString('id-ID') : 'Belum')}${row('File', s.fname)}<div class="sbt"><button class="pill" data-close="1">Tutup</button></div>`);
  if (s.src === 'deezer' && !s.release) dz('/track/' + s.rid).then(t => { s.release = t.release_date; s.bpm = t.bpm; if ($('sheet').classList.contains('on')) songInfo(id); }).catch(() => {});
}
async function shareSong(s) {
  const text = '🎵 ' + s.title + ' · ' + s.artist, url = s.link || '';
  try { if (native.isNative) { await Share.share({ title: s.title, text, url: url || undefined }); return; } if (navigator.share) { await navigator.share({ title: s.title, text, url: url || undefined }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + (url ? ' ' + url : '')); toast('Link lagu disalin'); } catch (e) { toast(text); }
}
function openFull(s) {
  const q = encodeURIComponent(s.artist + ' ' + s.title);
  sheet(`<h3>Dengerin versi lengkap</h3><p class="dimp">Lagu ini cuma preview 30 detik di sini. Versi full ada di app resmi:</p><div class="olist"><a class="oi" href="https://music.youtube.com/search?q=${q}" target="_blank" rel="noopener">YouTube Music</a><a class="oi" href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener">Spotify</a><a class="oi" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">YouTube</a><a class="oi" href="${esc(s.link || 'https://www.deezer.com')}" target="_blank" rel="noopener">Deezer</a></div><div class="sbt"><button class="pill" data-close="1">Tutup</button></div>`);
}
$('fFull').onclick = () => { const s = song(S.cur); if (!s) return; if (!S.ytKey) askYT(); else openFull(s); };
async function onboard() {
  sheet('<h3>Pilih artis favoritmu</h3><p class="dimp">Pilih beberapa, nanti beranda bikin mix dari mereka.</p><div class="empty"><div class="spin"></div></div>');
  let arts = [];
  try {
    const [g, id] = await Promise.all([dz('/chart/0/artists?limit=24'), ensureView({ t: 'chart', id: 'id' })]);
    const m = new Map(); (id.ids || []).forEach(i => { const s = song(i); if (s && s.artistId && !m.has(s.artistId)) m.set(s.artistId, { id: s.artistId, name: s.artist }); });
    const idArts = await Promise.all([...m.values()].slice(0, 12).map(a => dz('/artist/' + a.id).then(x => ({ id: x.id, name: x.name, pic: x.picture_medium })).catch(() => null)));
    arts = [{ ...TF }, ...idArts.filter(Boolean), ...g.data.map(a => ({ id: a.id, name: a.name, pic: a.picture_medium }))].filter((a, i, arr) => arr.findIndex(b => b.id === a.id) === i);
  } catch (e) { sheet('<h3>Gak nyambung ke internet</h3><p class="dimp">Nanti bisa pilih artis dari beranda.</p><div class="sbt"><button class="pill pr" data-close="1">Oke</button></div>'); S.onb = true; saveKV(); return; }
  const pick = new Set([...S.fav.map(a => String(a.id)), String(TF.id)]);
  const draw = () => { $('sheetB').innerHTML = `<h3>Pilih artis favoritmu</h3><p class="dimp">${pick.size ? pick.size + ' dipilih' : 'Pilih beberapa, nanti beranda bikin mix dari mereka.'}</p><div class="onbg">${arts.map(a => `<button class="ob" data-a="${a.id}" aria-pressed="${pick.has(String(a.id))}"><div class="cv"><img src="${esc(a.pic || '')}" alt=""></div><b>${esc(a.name)}</b></button>`).join('')}</div><div class="sbt"><button class="pill" id="onbSkip">Lewati</button><button class="pill pr" id="onbOk">Selesai</button></div>`; };
  draw();
  $('sheetB').onclick = e => {
    const b = e.target.closest('[data-a]'); if (b) { haptics.tap(); const k = b.dataset.a; pick.has(k) ? pick.delete(k) : pick.add(k); draw(); return; }
    if (e.target.id === 'onbSkip' || e.target.id === 'onbOk') { if (e.target.id === 'onbOk') S.fav = arts.filter(a => pick.has(String(a.id))); S.onb = true; saveKV(); closeSheet(); $('sheetB').onclick = null; if (S.view.t === 'home') renderAlt(); if (S.fav.length) toast('Mix kamu udah siap di beranda'); }
  };
}

// ---------- look: theme, cover tint ----------
function setTheme(t) { S.theme = t; document.documentElement.dataset.theme = t; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#f6f3f7' : '#0e0d10'; }
function tintFrom(s) {
  const u = coverURL(s); const fallback = () => { const h = hue(s ? s.title : 'x'); $('full').style.setProperty('--hc', `hsl(${h} 45% 30%)`); $('lyr').style.setProperty('--lc', `hsl(${h} 45% 32%)`); };
  if (!u) { fallback(); return; }
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 12, 12); const d = x.getImageData(0, 0, 12, 12).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; r /= n; g /= n; b /= n;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0; if (mx !== mn) { h = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn); h = (h * 60 + 360) % 360; } const sat = mx === mn ? 10 : 50;
    $('full').style.setProperty('--hc', `hsl(${Math.round(h)} ${sat}% 30%)`); $('lyr').style.setProperty('--lc', `hsl(${Math.round(h)} ${sat}% 32%)`); } catch (e) { fallback(); } };
  img.onerror = fallback; img.src = u;
}

// ---------- online lyrics (lrclib) ----------
async function fetchLyrics(s, manual) {
  if (!s || s._lrc === 'busy') return; s._lrc = 'busy';
  try {
    const p = new URLSearchParams({ artist_name: s.artist, track_name: s.title.replace(/\s*[\(\[].*?(feat|ft|with|remaster|version|edit)[^\)\]]*[\)\]]/ig, '').trim() });
    if (s.full || s.dur) p.set('duration', Math.round(s.full || s.dur));
    let r = await fetch('https://lrclib.net/api/get?' + p), j = r.ok ? await r.json() : null;
    if (!j || (!j.syncedLyrics && !j.plainLyrics)) { p.delete('duration'); r = await fetch('https://lrclib.net/api/search?' + p); const arr = r.ok ? await r.json() : []; j = arr.find(x => x.syncedLyrics) || arr[0]; }
    const txt = j && (j.syncedLyrics || j.plainLyrics);
    if (!txt) { s._lrc = 'none'; if (manual) toast('Lirik nya gak ketemu di internet'); return; }
    s.lyrics = parseLRC(txt, 'net'); s._lrc = 'ok'; if (S.songs.has(s.id)) put('songs', s); if (S.cur === s.id) renderLyr(); if (manual) toast('Lirik ketemu');
  } catch (e) { s._lrc = 'err'; if (manual) toast('Gak nyambung ke server lirik'); if (S.cur === s.id) renderLyr(); }
}
$('lNet').onclick = () => { const s = song(S.cur); if (s) { s._lrc = ''; fetchLyrics(s, true); } };

window.__putarin={S,au,load:id=>load(id),song};
// ---------- boot ----------
(async()=>{
  try{await storage.init()}catch(e){}
  await native.init();native.toast=t=>toast(t==='Press back again to exit'?'Tekan sekali lagi buat keluar':t);native.onBack(onBack);
  S.view={t:'home'};render();setVol(.8);
  idb=await openDB();
  if(!idb)$('store').textContent='Penyimpanan browser gak aktif di sini, jadi lagu bakal hilang kalau halaman ditutup.';
  for(const s of await all('songs'))S.songs.set(s.id,s);
  const kv=(await all('kv')).find(x=>x.k==='state');
  if(kv){S.liked=kv.liked||[];S.pls=kv.pls||[];S.shuf=!!kv.shuf;S.rep=kv.rep||'off';setVol(kv.vol??.8);
    S.omc=kv.omc||{};for(const [k,m] of Object.entries(S.omc))if(!S.songs.has(k))S.online.set(k,m);S.fav=kv.fav||[];S.srch=kv.srch||[];S.noExp=!!kv.noExp;S.saver=!!kv.saver;setTheme(kv.theme||'dark');S.onb=!!kv.onb;S.nonstop=kv.nonstop!==false;S.ytKey=kv.ytKey||'';S.full=kv.full!==false;S.ytmap=kv.ytmap||{};
    S.plays=kv.plays||{};S.hist=kv.hist||[];S.listen=kv.listen||0;S.eq=kv.eq||S.eq;S.norm=!!kv.norm;S.fade=kv.fade!==false;setAcc(kv.acc||S.acc);setRate(kv.rate||1);
    if(kv.last&&hasSong(kv.last)){const ids=listOf({t:'all'});S.ctx={ids,key:'all'};buildOrder(ids.indexOf(kv.last));const pos=kv.pos||0;await load(kv.last,false);
      if(pos>2)au.addEventListener('loadedmetadata',()=>{if(pos<au.duration-3){au.currentTime=pos;toast('Lanjut dari '+fmt(pos))}},{once:true})}}
  renderSleep();renderAB();renderSel();renderNs();
  if(!kv)S.fav=[{...TF}];
  S.view={t:'home'};render();loadHome();
  if(!S.onb)setTimeout(onboard,600);
  try{native.hideSplash&&native.hideSplash()}catch(e){}
})();
