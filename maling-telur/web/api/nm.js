// Daftar nama: satu nama buat satu pemain. Pemiliknya dikenali dari kunci acak yang disimpen di HP nya
import {sha,norm,khusus,isDev} from './_nama.js';import {baca,tulis,hapus} from './_simpan.js';import {buka} from './_pintu.js';
const P=k=>'nama/'+k+'.json',owner=async k=>(await baca(P(k)))?.h??null;
export default async function h(q,res){const[a,out]=await buka(q,res,20);if(!a)return;
 const n=String(a.n||'').trim().replace(/\s+/g,' '),k=norm(n);if(!/^[A-Za-z0-9 _.-]{2,14}$/.test(n)||k.length<2)return out(400,{er:'huruf'});if(typeof a.k!=='string'||a.k.length<16||a.k.length>64)return out(400,{er:'kunci'});
 if(khusus(n))return isDev(a.x)&&k==='gby'?out(200,{ok:1,n:'gby',dev:1}):out(403,{er:'dev'});
 const me=sha(a.k);try{let punya=true;try{await tulis(P(k),{h:me})}catch(e){const w=await owner(k);if(w===null)throw e;punya=w===me}
  if(!punya)return out(409,{er:'dipake'});const o=norm(a.old);if(o&&o!==k&&!khusus(o)&&await owner(o).catch(()=>null)===me)await hapus(P(o)).catch(()=>{});out(200,{ok:1,n})}catch(e){console.error('nama',e?.name,e?.message);out(503,{er:'server'})}}
