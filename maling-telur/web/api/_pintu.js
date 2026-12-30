// Pintu bareng buat server kecil: cek cara manggil, batesin jumlah per menit, baca isinya
const hit=new Map();
export async function buka(q,res,max){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','content-type');res.setHeader('Cache-Control','no-store');res.setHeader('content-type','application/json');const out=(c,o)=>{res.statusCode=c;res.end(JSON.stringify(o))},no=(c,er)=>{out(c,{er});return[null,out]};
 if(q.method==='OPTIONS')return no(204,'');if(q.method!=='POST')return no(405,'post');
 const ip=String(q.headers['x-forwarded-for']||'').split(',')[0],t=Date.now(),l=(hit.get(ip)||[]).filter(x=>t-x<60000);l.push(t);if(hit.size>5000)hit.clear();hit.set(ip,l);if(l.length>max)return no(429,'pelan');
 let b='';for await(const d of q){b+=d;if(b.length>2000)return no(413,'gede')}let a;try{a=JSON.parse(b)}catch{}return a&&typeof a==='object'?[a,out]:no(400,'isi')}
