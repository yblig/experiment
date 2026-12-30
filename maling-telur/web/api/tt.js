// Ngubah link TikTok (termasuk link pendek) jadi nomor video, buat dipasang di player resmi TikTok
const ok=h=>h==='tiktok.com'||h.endsWith('.tiktok.com');
export default async function h(q,res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('content-type','application/json');res.setHeader('Cache-Control','public, max-age=3600');
  const out=(c,o)=>{res.statusCode=c;res.end(JSON.stringify(o))};let u;try{u=new URL(new URL(q.url,'http://x').searchParams.get('u'))}catch{return out(400,{er:'link'})}
  try{for(let i=0;i<5;i++){if(u.protocol!=='https:'||!ok(u.hostname))return out(400,{er:'link'});const m=/\/(?:video|v|photo)\/(\d{8,25})/.exec(u.pathname);if(m)return out(200,{id:m[1]});const r=await fetch(u,{redirect:'manual',headers:{'user-agent':'Mozilla/5.0'},signal:AbortSignal.timeout(6000)});const l=r.headers.get('location');r.body?.cancel?.();if(!l)break;u=new URL(l,u)}}catch{}
  out(404,{er:'ga ketemu'})}
