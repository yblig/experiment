// Temen: tiap pemain punya kotak masuk sendiri di server room (kode 7 huruf). Kabar on, minta temenan, sama ajakan dikirim ke situ
import {S,save} from './state.js';import {BASE,canRelay,N,DV} from './net.js';
const rid=n=>Array.from({length:n},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0]).join('');
export const F={ok:false,st:new Map(),h:{},place:'lobby'};let es=null,id=rid(8),bb=Date.now().toString(36),n=0,iv=0,lastHb=0;
export const code=()=>{if(!/^[a-z0-9]{7}$/.test(S.fc||'')){S.fc=rid(7);save()}return S.fc};
const clean=c=>String(c||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,7),nm=v=>String(v||'Pemain').slice(0,14);
const me=()=>({c:code(),n:S.name||'Pemain',sk:S.skin|0,pl:F.place,rm:N.mode==='relay'?(N.pub?'#'+N.pub:N.code):''});
export function post(to,d,keep){to=[].concat(to).filter(Boolean);if(!to.length||!canRelay()||!navigator.onLine)return Promise.resolve(false);const m=JSON.stringify([{f:id,b:bb,n:++n,k:'t',t:'fr',d:{...me(),...d},...(DV.x?{x:DV.x}:{})}]);const go=r=>fetch(`${BASE}/api/r?r=${r}`,{method:'POST',body:m,headers:{'content-type':'text/plain'},keepalive:!!keep}).then(r=>r.ok).catch(()=>false);const out=[];for(let i=0;i<to.length;i+=20)out.push(go(to.slice(i,i+20).map(c=>'mtf'+c).join()));return Promise.all(out).then(a=>a.every(Boolean))}
export const on=c=>{const s=F.st.get(c);return s&&performance.now()-s.t<115000?s:null};
export const list=()=>[...(S.fr||=[])].map(f=>({...f,on:on(f.c)})).sort((a,b)=>!!b.on-!!a.on||a.n.localeCompare(b.n));
function seen(d,first){const c=clean(d.c),f=(S.fr||[]).find(f=>f.c===c);if(!f)return;const was=on(c);F.st.set(c,{t:performance.now(),pl:String(d.pl||'').slice(0,12),rm:String(d.rm||'').slice(0,8)});if(f.n!==nm(d.n)||f.sk!==(d.sk|0)){f.n=nm(d.n);f.sk=d.sk|0;save()}if(!!f.dv!==(d.dv===1)){f.dv=d.dv===1?1:0;save()}if(!was)F.h.online?.({...f,on:on(c)});F.h.chg?.()}
function got(d){if(!d||typeof d!=='object')return;const c=clean(d.c);if(c.length!==7||c===code())return;const fr=(S.fr||=[]).some(f=>f.c===c);S.fq||=[];S.fi||=[];
 if(d.k==='add'){if(fr){post(c,{k:'acc'});return}if(S.fq.some(f=>f.c===c)){addF(c,d);post(c,{k:'acc'});return}if(S.fi.length<30&&!S.fi.some(f=>f.c===c)){S.fi.push({c,n:nm(d.n),sk:d.sk|0,dv:d.dv===1?1:0});save();F.h.req?.({c,n:nm(d.n)})}F.h.chg?.();return}
 if(d.k==='acc'){if(S.fq.some(f=>f.c===c)){addF(c,d);F.h.acc?.({c,n:nm(d.n)})}else if(fr)seen(d);return}
 if(!fr)return;if(d.k==='del'){S.fr=S.fr.filter(f=>f.c!==c);F.st.delete(c);save();F.h.chg?.();return}
 if(d.k==='bye'){F.st.delete(c);F.h.chg?.();return}
 seen(d);if(d.k==='hi')post(c,{k:'ok'});if(d.k==='inv')F.h.inv?.({c,n:nm(d.n),rm:String(d.rm||'').slice(0,8),g:String(d.g||'telur').slice(0,8)})}
function addF(c,d){S.fq=S.fq.filter(f=>f.c!==c);S.fi=S.fi.filter(f=>f.c!==c);if(!S.fr.some(f=>f.c===c)&&S.fr.length<100)S.fr.push({c,n:nm(d.n),sk:d.sk|0,dv:d.dv?1:0});save();F.st.set(c,{t:performance.now(),pl:String(d.pl||''),rm:String(d.rm||'').slice(0,8)});F.h.chg?.()}
export function add(raw){const c=clean(raw);if(c.length!==7)return'Kodenya 7 huruf atau angka';if(c===code())return'Itu kode lu sendiri';if((S.fr||=[]).some(f=>f.c===c))return'Udah temenan';if((S.fi||=[]).some(f=>f.c===c)){accept(c);return''}S.fq||=[];if(!S.fq.some(f=>f.c===c)){if(S.fq.length>30)return'Kebanyakan permintaan, hapus dulu yang lama';S.fq.push({c,n:'Kode '+c.toUpperCase()});save()}post(c,{k:'add'});F.h.chg?.();return''}
export function accept(c){const f=(S.fi||[]).find(f=>f.c===c);if(!f)return;addF(c,f);F.st.delete(c);post(c,{k:'acc'}).then(()=>post(c,{k:'hi'}))}
export function reject(c){S.fi=(S.fi||[]).filter(f=>f.c!==c);S.fq=(S.fq||[]).filter(f=>f.c!==c);save();F.h.chg?.()}
export function remove(c){S.fr=(S.fr||[]).filter(f=>f.c!==c);F.st.delete(c);save();post(c,{k:'del'});F.h.chg?.()}
export const invite=(c,g)=>post(c,{k:'inv',g});
export function place(p){if(F.place===p)return;F.place=p;beat('ok')}
export function beat(k='ok'){lastHb=performance.now();post((S.fr||[]).filter(f=>k==='hi'||on(f.c)).map(f=>f.c),{k})}
export function start(){if(es||!canRelay()||!navigator.onLine)return;es=new EventSource(`${BASE}/api/r?r=mtf${code()}&id=${id}`);es.addEventListener('siap',()=>{const f=!F.ok;F.ok=true;F.h.chg?.();if(f){beat('hi');(S.fq||[]).forEach(q=>post(q.c,{k:'add'}))}});es.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m?.k==='t'&&m.t==='fr'&&m.f!==id)got(m.d)};es.onerror=()=>{if(es?.readyState===2){es=null;F.ok=false;F.h.chg?.();setTimeout(start,8000)}};
 clearInterval(iv);let k=0;iv=setInterval(()=>{const p=performance.now();if(p-lastHb>44000){k++;beat(k%3===0?'hi':'ok');if(k%2===0)(S.fq||[]).forEach(q=>post(q.c,{k:'add'}))}F.h.tick?.()},5000)}
export function stop(){if(!es)return;post((S.fr||[]).filter(f=>on(f.c)).map(f=>f.c),{k:"bye"},true);clearInterval(iv);es.close();es=null;F.ok=false}
addEventListener('pagehide',stop);addEventListener('pageshow',e=>{if(e.persisted)start()});addEventListener('online',()=>start());addEventListener('offline',()=>{es?.close();es=null;F.ok=false;F.st.clear();F.h.chg?.()});
export const dbg={got,post,id};
