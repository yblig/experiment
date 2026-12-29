// Main bareng lewat ruang artifact (kalau tersedia). Tanpa itu game tetap jalan sendiri.
export const N={on:false,peers:new Map(),me:null,room:null,h:{}};
const num=(v,d=0)=>typeof v==='number'&&isFinite(v)?v:d;
export async function connect(onChange){try{if(!window.claude?.use)return;const r=await window.claude.use('room');if(!r)return;N.room=r;r.onPeers(({peers})=>{const seen=new Set();for(const p of peers){if(p.sameTab){N.me=p.peer;continue}if(p.kind!=='viewer')continue;const d=p.presence;if(!d||typeof d.x!=='number')continue;seen.add(p.peer);const o=N.peers.get(p.peer)||{id:p.peer,pos:[num(d.x),num(d.z)]};Object.assign(o,{n:String(d.n||'Pemain').slice(0,16),x:num(d.x),z:num(d.z),r:num(d.r),m:num(d.m),c:num(d.c,-1),t:num(d.t),sp:num(d.sp),inc:num(d.inc),sk:num(d.sk)|0,pets:Array.isArray(d.pets)?d.pets.slice(0,6):[]});N.peers.set(p.peer,o)}for(const k of[...N.peers.keys()])if(!seen.has(k))N.peers.delete(k);N.on=true;onChange()},()=>{N.on=false;N.peers.clear();onChange()});
 for(const t of['take','trade','emo'])r.on(t,m=>{if(m.sameTab)return;N.h[t]?.(m.data||{},m.peer)})}catch(e){}}
let last=0;export function pose(d){if(!N.room)return;const t=performance.now();if(t-last<110)return;last=t;N.room.presence(d).catch(()=>{})}
export const send=(t,d)=>N.room?.emit(t,d).catch(()=>{});
