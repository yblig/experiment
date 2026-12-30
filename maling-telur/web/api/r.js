// Pesan antar mesin dicap pake kunci server, jadi ga bisa dipalsuin dari luar.
// Server room Maling Telur: pemain buka aliran (GET) buat nerima, POST buat ngirim. Antar mesin Vercel disambung lewat MQTT.
import mqtt from 'mqtt';import {saring,cap,sama} from './_nama.js';
const B=['mqtts://broker.emqx.io:8883','mqtts://broker.hivemq.com:8883','mqtt://test.mosquitto.org:1883'],PX='malingtelurgby/v1/';
const S=globalThis.__mt??={rooms:new Map,seen:new Map,c:null,id:Math.random().toString(36).slice(2,8)};
const okR=r=>/^mt[a-z0-9]{3,10}$/.test(r||''),multi=r=>String(r||'').split(',').slice(0,20);
function bridge(){if(S.c)return S.c;return S.c=B.map(u=>{const c=mqtt.connect(u,{clientId:'mtv'+S.id+Math.random().toString(36).slice(2,8),keepalive:30,reconnectPeriod:4000,connectTimeout:8000,queueQoSZero:false});c.u=u;
  c.on('connect',()=>{c.ok=true;for(const r of S.rooms.keys())c.subscribe(PX+r+'/+')});c.on('close',()=>c.ok=false);c.on('error',e=>c.er=String(e.message||e));
  c.on('message',(t,p)=>{const r=t.split('/')[2];if(!S.rooms.has(r)||p.length>5100)return;const q=p.toString(),s=q.slice(40);if(sama(q.slice(0,40),cap(r,s)))fan(r,s)});return c})}
function fan(r,s){let m;try{m=JSON.parse(s)}catch{return}if(!m||typeof m.f!='string')return;const k=r+m.f+m.b+m.n;if(S.seen.has(k))return;S.seen.set(k,1);if(S.seen.size>8000){let i=0;for(const x of S.seen.keys()){S.seen.delete(x);if(++i>3000)break}}
  const line=`data: ${JSON.stringify(m)}\n\n`;for(const e of S.rooms.get(r)||[])if(e.id!=m.f)e.res.write(line)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export default async function h(q,res){const u=new URL(q.url,'http://x'),r=u.searchParams.get('r');res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','content-type');res.setHeader('Cache-Control','no-store, no-transform');
  if(q.method=='OPTIONS'){res.statusCode=204;res.end();return}const c=bridge();
  if(u.searchParams.has('cek')){for(let i=0;i<40&&!c.some(x=>x.ok);i++)await wait(100);res.setHeader('content-type','application/json');res.end(JSON.stringify({mesin:S.id,region:process.env.VERCEL_REGION,jembatan:c.map(x=>[x.u,!!x.ok,x.er||0]),room:S.rooms.size}));return}
  if(!(q.method=='POST'?multi(r).every(okR):okR(r))){res.statusCode=400;res.end();return}
  if(q.method=='POST'){let b='';for await(const d of q){b+=d;if(b.length>40000){res.statusCode=413;res.end();return}}let a;try{a=JSON.parse(b)}catch{}if(!Array.isArray(a)||a.length>30){res.statusCode=400;res.end();return}
    const P=[];for(const m of a){if(!m||typeof m.f!='string'||!/^[a-z0-9]{4,12}$/.test(m.f))continue;saring(m);const s=JSON.stringify(m);if(s.length>5000)continue;for(const R of multi(r)){fan(R,s);for(const x of c)if(x.ok)P.push(new Promise(z=>{x.publish(`${PX}${R}/${m.f}`,cap(R,s)+s,{qos:0},z);setTimeout(z,600)}))}}
    await Promise.all(P);res.statusCode=204;res.end();return}
  const id=String(u.searchParams.get('id')||'').slice(0,12);let s=S.rooms.get(r);if(s&&s.size>=24){res.statusCode=429;res.end();return}
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','X-Accel-Buffering':'no',Connection:'keep-alive'});
  if(!s){S.rooms.set(r,s=new Set);for(const x of c)if(x.ok)x.subscribe(PX+r+'/+')}
  const e={id,res};s.add(e);res.write(`retry: 900\nevent: siap\ndata: ${s.size}\n\n`+':'+' '.repeat(2048)+'\n\n');
  await new Promise(done=>{const hb=setInterval(()=>res.write(': .\n\n'),12000),end=setTimeout(fin,285000);function fin(){clearInterval(hb);clearTimeout(end);s.delete(e);if(!s.size&&S.rooms.get(r)===s){S.rooms.delete(r);for(const x of c)if(x.ok)x.unsubscribe(PX+r+'/+')}try{res.end()}catch{}done()}res.on('close',fin);res.on('error',fin)})}
