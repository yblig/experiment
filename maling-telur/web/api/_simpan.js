// Penyimpanan kecil di Vercel Blob. MT_LOKAL=1 buat tes di komputer sendiri, isinya cuma di memori
import {put,get,del,list} from '@vercel/blob';
const L=process.env.MT_LOKAL?new Map:null,O={access:'private'};
export async function baca(p){if(L)return L.has(p)?JSON.parse(L.get(p)):null;const r=await get(p,{...O,useCache:false}).catch(e=>{if(e?.name==='BlobNotFoundError'||/not found|does not exist/i.test(e?.message))return null;throw e});return r?.stream?new Response(r.stream).json():null}
export async function tulis(p,o,timpa){if(L){if(!timpa&&L.has(p))throw Error('ada');L.set(p,JSON.stringify(o));return}await put(p,JSON.stringify(o),{...O,allowOverwrite:!!timpa,addRandomSuffix:false,contentType:'application/json'})}
export async function hapus(p){if(L)L.delete(p);else await del(p)}
export async function daftar(a){if(L)return[...L.keys()].filter(k=>k.startsWith(a));return(await list({prefix:a,limit:200})).blobs.map(b=>b.pathname)}
