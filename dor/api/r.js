// Server room DOR!: HP buka aliran (GET) buat nerima, POST buat ngirim. Antar mesin Vercel disambung lewat MQTT.
import mqtt from 'mqtt';
const B=['mqtts://broker.emqx.io:8883','mqtts://broker.hivemq.com:8883','mqtt://broker.emqx.io:1883','mqtt://test.mosquitto.org:1883'];
const S=globalThis.__dor??={rooms:new Map,seen:new Map,c:null,id:Math.random().toString(36).slice(2,8)};
const okR=r=>/^[a-z0-9]{5,12}$/.test(r||'');
function bridge(){if(S.c)return S.c;return S.c=B.map(u=>{const c=mqtt.connect(u,{clientId:'dorv'+S.id+Math.random().toString(36).slice(2,8),keepalive:30,reconnectPeriod:3000,connectTimeout:8000,queueQoSZero:false});c.u=u;
  c.on('connect',()=>{c.ok=true;for(const r of S.rooms.keys())c.subscribe(`dorgby/v1/${r}/+`)});c.on('close',()=>c.ok=false);c.on('error',e=>c.er=String(e.message||e));
  c.on('message',(t,p)=>{const r=t.split('/')[2];if(S.rooms.has(r)&&p.length<6000)fan(r,p.toString())});return c})}
function fan(r,s){let m;try{m=JSON.parse(s)}catch{return false}if(!m||typeof m.f!='string')return false;const k=r+m.f+m.b+m.n;if(S.seen.has(k))return false;S.seen.set(k,1);if(S.seen.size>6000){let i=0;for(const x of S.seen.keys()){S.seen.delete(x);if(++i>2000)break}}
  const line=`data: ${JSON.stringify(m)}\n\n`;for(const e of S.rooms.get(r)||[])if(e.id!=m.f)e.res.write(line);return m}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export default async function h(q,res){const u=new URL(q.url,'http://x'),r=u.searchParams.get('r');res.setHeader('Cache-Control','no-store, no-transform');const c=bridge();
  if(u.searchParams.has('cek')){await wait(5000);res.setHeader('content-type','application/json');res.end(JSON.stringify({mesin:S.id,region:process.env.VERCEL_REGION,jembatan:c.map(x=>[x.u,!!x.ok,x.er||0]),room:S.rooms.size}));return}
  if(!okR(r)){res.statusCode=400;res.end();return}
  if(q.method=='POST'){let b='';for await(const d of q){b+=d;if(b.length>40000){res.statusCode=413;res.end();return}}let a;try{a=JSON.parse(b)}catch{}if(!Array.isArray(a)||a.length>30){res.statusCode=400;res.end();return}
    if(!c.some(x=>x.ok))for(let i=0;i<20&&!c.some(x=>x.ok);i++){if(i==0)for(const m of a)fan(r,JSON.stringify(m));await wait(100)}
    const P=[];for(const m of a){if(!m||typeof m.f!='string'||!/^[a-z0-9]{4,12}$/.test(m.f))continue;const s=JSON.stringify(m);if(s.length>6000)continue;fan(r,s);for(const x of c)if(x.ok)P.push(new Promise(z=>{x.publish(`dorgby/v1/${r}/${m.f}`,s,{qos:0},z);setTimeout(z,800)}))}
    await Promise.all(P);res.statusCode=204;res.end();return}
  const id=String(u.searchParams.get('id')||'').slice(0,12);res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no',Connection:'keep-alive'});
  let s=S.rooms.get(r);if(!s){S.rooms.set(r,s=new Set);for(const x of c)if(x.ok)x.subscribe(`dorgby/v1/${r}/+`)}
  if(s.size>=60){res.end();return}
  const e={id,res};s.add(e);res.write(`retry: 700\nevent: siap\ndata: ${S.id}\n\n`+':'+' '.repeat(2048)+'\n\n');
  await new Promise(done=>{const hb=setInterval(()=>res.write(': .\n\n'),12000),end=setTimeout(fin,285000);function fin(){clearInterval(hb);clearTimeout(end);s.delete(e);if(!s.size){S.rooms.delete(r);for(const x of c)if(x.ok)x.unsubscribe(`dorgby/v1/${r}/+`)}try{res.end()}catch{}done()}res.on('close',fin);res.on('error',fin)})}
