// Nama unik sama akun dev. Nama gby cuma bisa dipakai yang punya kode dev
import {S,save} from './state.js';import {BASE,canRelay,DV} from './net.js';
const HX='0635d108d914432d4308eb53f6480cd2458803562f5d3a06ebaaffbdabd9f21f',K='mt-dev';
const norm=n=>String(n||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
export const khusus=n=>norm(n).replace(/[69]/g,'g').replace(/8/g,'b').includes('gby'),dev=()=>!!DV.x;
const cek=async c=>{try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(c));return[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')===HX}catch{return false}};
const kunci=()=>{if(!S.nk||S.nk.length<16){S.nk=[...crypto.getRandomValues(new Uint8Array(18))].map(v=>v.toString(36).padStart(2,'0')).join('');save()}return S.nk};
export async function initDev(){let c='';try{c=localStorage.getItem(K)||''}catch{}if(c&&await cek(c))DV.x=c;return dev()}
const ER={huruf:'Namanya 2 sampai 14 huruf, angka, atau spasi',dev:'Nama gby khusus dev',dipake:'Nama itu udah dipake orang, cari yang lain',pelan:'Kebanyakan nyoba, tunggu semenit',server:'Server nama lagi error, coba lagi bentar'};
async function minta(n){const r=await fetch(BASE+'/api/nm',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({n,k:kunci(),old:S.nmk||'',x:DV.x||undefined}),signal:AbortSignal.timeout?.(12000)});return r.json()}
// balikannya kosong kalo berhasil, atau tulisan errornya
export async function ganti(raw){const n=String(raw||'').trim().replace(/\s+/g,' ').slice(0,14);if(!/^[A-Za-z0-9 _.-]{2,14}$/.test(n)||norm(n).length<2)return ER.huruf;if(khusus(n)){if(!dev())return await tanya()?'':ER.dev;S.name='gby';S.nmk='gby';save();return''}
 if(canRelay()&&navigator.onLine){let j;try{j=await minta(n)}catch{j=null}if(j&&!j.ok)return ER[j.er]||ER.server;S.name=n;S.nmk=j?n:'';save();return''}S.name=n;S.nmk='';save();return''}
// nama lama atau nama yang dibikin pas offline didaftarin begitu ada internet. Kalo keduluan orang, dikasih angka
export async function pastiin(kabar){if(!S.name)return;if(khusus(S.name)){if(dev()){S.nmk=S.name='gby';return}if(await tanya())return kabar?.('');S.name='Maling'+(100+Math.random()*900|0);S.nmk='';save();kabar?.('Nama gby khusus dev, sekarang nama lu '+S.name)}
 if(!canRelay()||!navigator.onLine||S.nmk===S.name)return;try{const lama=S.name;let j=await minta(S.name);if(j.ok){S.nmk=S.name;save();return}if(j.er!=='dipake'&&j.er!=='huruf')return;for(let i=0;i<4;i++){const n=(norm(lama).slice(0,10)||'Maling')+(100+Math.random()*900|0);j=await minta(n);if(j.ok){S.name=S.nmk=n;save();kabar?.('Nama '+lama+(ER.dipake&&' udah dipake orang, sekarang nama lu ')+n);return}}}catch{}}
let buka=null;export function tanya(){if(buka)return buka;return buka=new Promise(ok=>{const d=document.createElement('div');d.id='dvm';d.innerHTML='<form><h2>Khusus dev</h2><p>Nama gby cuma buat yang punya game ini. Masukin kode dev lu.</p><input type="text" placeholder="Kode dev" autocomplete="off" autocapitalize="none" spellcheck="false"><span></span><div><button type="submit">Masuk</button><button type="button">Gue bukan dev</button></div></form>';const i=d.querySelector('input'),end=v=>{d.remove();buka=null;ok(v)};i.onkeydown=e=>e.stopPropagation();d.querySelector('form').onsubmit=async e=>{e.preventDefault();const c=i.value.trim().toLowerCase();if(await cek(c)){DV.x=c;try{localStorage.setItem(K,c)}catch{}S.name=S.nmk='gby';save();end(true)}else d.querySelector('span').textContent='Kodenya salah'};d.querySelector('[type=button]').onclick=()=>end(false);document.body.append(d);setTimeout(()=>i.focus(),50)})}
export const tag=(v,a)=>v?' <em class="dvt">DEV</em>':a?' <em class="dvt ad">ADMIN</em>':'';
// ---------- admin ----------
export const admin=()=>!!DV.y&&!DV.x;let adI=0;
async function srv(o){const r=await fetch(BASE+'/api/ad',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify(o),signal:AbortSignal.timeout?.(12000)});return r.json()}
// nanya ke server gue admin apa bukan. Kartunya cuma berlaku 10 menit jadi diperbarui terus selama masih admin
export async function cekAdmin(kabar){if(dev()||!canRelay()||!navigator.onLine||!S.nk)return;const was=!!DV.y;let j;try{j=await srv({op:'me',k:S.nk})}catch{return}if(!j?.ok)return;DV.y=j.ad?j.y:'';clearInterval(adI);if(j.ad)adI=setInterval(()=>cekAdmin(kabar),42e4);if(was!==!!DV.y)kabar?.(!!DV.y)}
const AE={gaada:'Nama itu belum kedaftar, suruh dia buka game versi baru dulu',huruf:'Namanya ga bener',dev:'Cuma dev yang bisa',pelan:'Kebanyakan nyoba, tunggu semenit'};
export async function urusAdmin(op,o={}){if(!dev())return{er:AE.dev};try{const j=await srv({op,...o,x:DV.x});return j.ok?j:{er:AE[j.er]||'Server admin lagi error, coba lagi'}}catch{return{er:'Gagal nyambung, cek internet lu'}}}
