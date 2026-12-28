// Jalur utama: server room sendiri di Vercel (api/r.js) lewat https biasa. Cadangan: tiga server pesan publik dipakai barengan, pesan kembar dibuang. Kalau satu mati atau diblok wifi, yang lain jalan terus.
import {connect} from '../lib/mqtt.esm.js';
const loc=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),q=new URLSearchParams(location.search).get('broker');
const B=loc&&q?(q=='0'?[]:[q]):['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];
export const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>(b%36).toString(36)).join('');
// Bentuknya disamain sama klien mqtt biar dipakai bareng
class Relay{constructor(room,me,rx,st){this.u='/api/r?r='+room;this.q=[];this.rx=rx;this.st=st;this.me=me;this.open()}
  open(){const e=this.e=new EventSource(this.u+'&id='+this.me);e.addEventListener('siap',()=>{this.ok=true;this.st()});e.onmessage=m=>this.rx(m.data);
    e.onerror=()=>{const was=this.ok;this.ok=false;if(was)this.st();if(e.readyState==2&&!this.dead){clearTimeout(this.rt);this.rt=setTimeout(()=>this.open(),1500)}}}
  publish(_,s){this.q.push(s);if(!this.h)this.h=setTimeout(()=>this.flush(),s.includes('"t":"hit"')||s.includes('"t":"dmg"')?0:25)}
  flush(){clearTimeout(this.h);this.h=0;const b='['+this.q.splice(0,20).join()+']';if(b=='[]')return;fetch(this.u,{method:'POST',body:b,keepalive:true}).catch(()=>{});if(this.q.length)this.flush()}
  end(){this.dead=true;this.flush();clearTimeout(this.rt);this.e.close()}}
export class Net{
  constructor(me,on,stat){this.me=me;this.on=on;this.stat=stat;this.seen=new Map;this.n=0;this.boot=uid();this.c=[]}
  join(room){this.base='dorgby/v1/'+room+'/';
    this.c=B.map(u=>{const c=connect(u,{clientId:'dor'+uid()+uid(),clean:true,keepalive:25,reconnectPeriod:2000,connectTimeout:9000,queueQoSZero:false});
      c.on('connect',()=>c.subscribe(this.base+'+',{qos:0},()=>{c.ok=true;this.stat(this.up)}));
      c.on('close',()=>{c.ok=false;this.stat(this.up)});c.on('error',()=>{});
      c.on('message',(t,p)=>this.rx(p));return c});this.c.unshift(new Relay(room,this.me,p=>this.rx(p),()=>this.stat(this.up)))}
  get up(){return this.c.filter(c=>c.ok).length}
  rx(p){if(p.length>6000)return;let m;try{m=JSON.parse(p.toString())}catch{return}
    if(!m||typeof m.f!='string'||m.f==this.me||!/^[a-z0-9]{4,12}$/.test(m.f)||typeof m.t!='string'||!m.d||typeof m.d!='object')return;
    const k=m.f+m.b+m.n;if(this.seen.has(k))return;this.seen.set(k,1);if(this.seen.size>900)for(const x of this.seen.keys()){this.seen.delete(x);if(this.seen.size<600)break}
    this.on(m.t,m.d,m.f)}
  send(t,d={}){const s=JSON.stringify({f:this.me,b:this.boot,n:this.n++,t,d});for(const c of this.c)if(c.ok)c.publish(this.base+this.me,s,{qos:0})}
  leave(){this.send('bye');const c=this.c;this.c=[];setTimeout(()=>c.forEach(x=>x.end(true)),250)}
}
