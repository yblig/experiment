// Daftar admin. Cuma dev yang bisa nambah atau nyabut. Pemain nanya "gue admin bukan" pake kunci HP nya, dibales kartu 10 menit
import {sha,norm,khusus,isDev,kartu} from './_nama.js';import {baca,tulis,hapus,daftar} from './_simpan.js';import {buka} from './_pintu.js';
const P=h=>'admin/'+h+'.json';
export default async function h(q,res){const[a,out]=await buka(q,res,30);if(!a)return;try{
 if(a.op==='me'){if(typeof a.k!=='string'||a.k.length<16||a.k.length>64)return out(400,{er:'kunci'});const h=sha(a.k),r=await baca(P(h));return out(200,r?{ok:1,ad:1,y:kartu(h)}:{ok:1,ad:0})}
 if(!isDev(a.x))return out(403,{er:'dev'});
 if(a.op==='add'){const n=String(a.n||'').trim().slice(0,14),k=norm(n);if(k.length<2||khusus(n))return out(400,{er:'huruf'});const o=await baca('nama/'+k+'.json');if(!o?.h)return out(404,{er:'gaada'});await tulis(P(o.h),{n,t:Date.now()},true);return out(200,{ok:1,n})}
 if(a.op==='del'){if(!/^[0-9a-f]{64}$/.test(a.h||''))return out(400,{er:'isi'});await hapus(P(a.h));return out(200,{ok:1})}
 if(a.op==='list'){const l=[];for(const p of(await daftar('admin/')).slice(0,100)){const r=await baca(p).catch(()=>null);if(r)l.push({h:p.slice(6,-5),n:r.n})}return out(200,{ok:1,l})}
 out(400,{er:'isi'})}catch(e){console.error('admin',e?.name,e?.message);out(503,{er:'server'})}}
