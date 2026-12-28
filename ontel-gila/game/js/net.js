// Main bareng: di web biasa pakai sambungan langsung antar browser (Trystero), di artifact Claude pakai ruangan bawaan.
export class Net{
  constructor(h){this.h=h;this.peers={};this.on=false;this.me=null}
  async join(code,prof){await this.leave();this.code=code;this.prof=prof;const name='ontel-'+code.toLowerCase().replace(/[^a-z0-9]/g,'')||'ontel-umum';
    if(window.claude?.use){const r=await Promise.race([window.claude.use('room'),new Promise(q=>setTimeout(()=>q(null),9000))]);if(!r)throw Error('Ruangan online belum bisa di sini');const m=this.r=await r.join(name);
      const see=ps=>{const ids=new Set();for(const p of ps){if(p.sameTab||p.kind!='viewer')continue;ids.add(p.peer);const s=p.presence||{};if(s.c)this.prof_(p.peer,s);if(s.s)this.state(p.peer,s.s)}for(const i in this.peers)if(!ids.has(i))this.gone(i)};
      m.onPeers(c=>see(c.peers),()=>this.leave());m.on('chat',q=>{if(q.sameTab)return;if(q.data&&typeof q.data=='object'){this.h.race(q.peer,q.data.r);return}this.h.chat(q.peer,String(q.data||'').slice(0,80))});await m.presence(this.slim(prof));
      this.sendS=s=>m.presence({s}).catch(()=>{});this.sendP=p=>m.presence(this.slim(p)).catch(()=>{});this.sendC=t=>m.emit('chat',t).catch(()=>{});this.sendR=d=>m.emit('chat',{r:d}).catch(()=>{});this.bye=()=>m.leave()}
    else{const {joinRoom}=await import('./trystero.js');const m=joinRoom({appId:'ontel-gila-gby'},name);const A=(n,f)=>{const a=m.makeAction(n);a.onMessage((d,c)=>f(d,c.peerId));return a};
      const s=A('s',(d,i)=>this.state(i,d)),p=A('p',(d,i)=>this.prof_(i,d)),c=A('c',(d,i)=>this.h.chat(i,String(d).slice(0,80))),rr=A('r',(d,i)=>this.h.race(i,d));
      m.onPeerJoin(c=>p.send(this.prof,{target:c.peerId}));m.onPeerLeave(c=>this.gone(c.peerId));
      this.sendS=d=>s.send(d);this.sendP=d=>p.send(d);this.sendC=d=>c.send(d);this.sendR=d=>rr.send(d);this.bye=()=>m.leave()}
    this.on=true;return code}
  slim(p){const q={n:p.n,c:p.c,o:p.o,b:p.b,l:p.l,p:p.p,m:p.m,w:p.w};if(JSON.stringify(q).length>3400)q.p='';return q}
  prof_(i,d){if(!d||typeof d!='object')return;const c=d.c,n=String(d.n||'Teman').slice(0,16),ph=typeof d.p=='string'&&d.p.length<9000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.p)?d.p:'';const k=JSON.stringify([n,c,d.o,d.b,d.l,ph.length,d.m,d.w]);const e=this.peers[i]??={};if(e.k===k)return;e.k=k;this.h.profile(i,{n,c,o:String(d.o||'dito'),b:String(d.b||''),l:String(d.l||''),p:ph,m:Number.isInteger(d.m)&&d.m>=1&&d.m<=5?d.m:1,w:typeof d.w=='string'&&/^[a-z0-9]{3,24}$/i.test(d.w)?d.w:''})}
  state(i,s){if(!Array.isArray(s)||s.length<12||s.some(v=>typeof v!='number'||!isFinite(v)))return;const e=this.peers[i]??={};this.h.state(i,s)}
  gone(i){if(this.peers[i]){delete this.peers[i];this.h.gone(i)}}
  send(s){if(this.on)try{const r=this.sendS(s);r?.catch?.(()=>{})}catch(e){}}
  profile(p){this.prof=p;if(this.on)try{this.sendP(p)}catch(e){}}
  chat(t){if(this.on)try{this.sendC(t)}catch(e){}}
  race(d){if(this.on)try{this.sendR(d)}catch(e){}}
  async leave(){this.on=false;for(const i of Object.keys(this.peers))this.gone(i);try{await this.bye?.()}catch(e){}this.bye=null}
}
