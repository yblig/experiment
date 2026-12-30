// Daftar nama: satu nama buat satu pemain. Pemiliknya dikenali dari kunci acak yang disimpen di HP nya
import {put,get,del} from '@vercel/blob';import {sha,norm,khusus,isDev} from './_nama.js';
const P=k=>'nama/'+k+'.json',O={access:'private'},hit=new Map();
const owner=async k=>{const r=await get(P(k),{...O,useCache:false}).catch(e=>{if(e?.name==='BlobNotFoundError'||/not found|does not exist/i.test(e?.message))return null;throw e});return r?.stream?(await new Response(r.stream).json()).h:null};
export default async function h(q,res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','content-type');res.setHeader('Cache-Control','no-store');res.setHeader('content-type','application/json');const out=(c,o)=>{res.statusCode=c;res.end(JSON.stringify(o))};
 if(q.method==='OPTIONS')return out(204,{});if(q.method!=='POST')return out(405,{er:'post'});
 const ip=String(q.headers['x-forwarded-for']||'').split(',')[0],t=Date.now(),l=(hit.get(ip)||[]).filter(x=>t-x<60000);l.push(t);hit.set(ip,l);if(hit.size>5000)hit.clear();if(l.length>20)return out(429,{er:'pelan'});
 let b='';for await(const d of q){b+=d;if(b.length>2000)return out(413,{er:'gede'})}let a;try{a=JSON.parse(b)}catch{}if(!a||typeof a!=='object')return out(400,{er:'isi'});
 const n=String(a.n||'').trim().replace(/\s+/g,' '),k=norm(n);if(!/^[A-Za-z0-9 _.-]{2,14}$/.test(n)||k.length<2)return out(400,{er:'huruf'});if(typeof a.k!=='string'||a.k.length<16||a.k.length>64)return out(400,{er:'kunci'});
 if(khusus(n))return isDev(a.x)&&k==='gby'?out(200,{ok:1,n:'gby',dev:1}):out(403,{er:'dev'});
 const me=sha(a.k);try{let punya=true;try{await put(P(k),JSON.stringify({h:me}),{...O,allowOverwrite:false,addRandomSuffix:false,contentType:'application/json'})}catch(e){const w=await owner(k);if(w===null)throw e;punya=w===me}
  if(!punya)return out(409,{er:'dipake'});const o=norm(a.old);if(o&&o!==k&&!khusus(o)&&await owner(o).catch(()=>null)===me)await del(P(o)).catch(()=>{});out(200,{ok:1,n})}catch(e){console.error('nama',e?.name,e?.message);out(503,{er:'server'})}}
