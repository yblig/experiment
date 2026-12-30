// Aturan nama dan pangkat, dipakai server room, server nama, sama server admin. Yang disimpen di sini cuma sidik jari kode dev, bukan kodenya
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'crypto';
export const sha=s=>createHash('sha256').update(String(s)).digest('hex'),DEVH='0635d108d914432d4308eb53f6480cd2458803562f5d3a06ebaaffbdabd9f21f';
export const norm=n=>String(n||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
export const khusus=n=>norm(n).replace(/[69]/g,'g').replace(/8/g,'b').includes('gby');
export const isDev=c=>typeof c==='string'&&c.length<60&&sha(c)===DEVH;
// kunci rahasia server diturunin dari rahasia yang cuma ada di Vercel, jadi semua mesin punya kunci yang sama
const KEY=sha('maling-telur:'+(process.env.BLOB_READ_WRITE_TOKEN||randomBytes(32).toString('hex')));
export const cap=(t,s)=>createHmac('sha256',KEY).update(t+'|'+s).digest('hex').slice(0,40);
export const sama=(a,b)=>typeof a==='string'&&a.length===b.length&&/^[\x20-\x7e]*$/.test(a)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
// kartu admin: berlaku 10 menit, abis itu dicek ulang ke daftar admin
export const kartu=h=>{const e=(Date.now()+6e5).toString(36),b=e+'.'+h.slice(0,16);return b+'.'+cap('admin',b)};
export const isAdmin=c=>{if(typeof c!=='string'||c.length>90)return false;const i=c.lastIndexOf('.'),b=c.slice(0,i);return i>0&&sama(c.slice(i+1),cap('admin',b))&&parseInt(b,36)>Date.now()};
// nama gby, tanda DEV, sama tanda ADMIN cuma lolos kalo kodenya bener
export function saring(m){const d=m.d&&typeof m.d==='object'?m.d:null,ok=m.x!=null&&isDev(m.x),ad=!ok&&m.y!=null&&isAdmin(m.y);delete m.x;delete m.y;if(d){delete d.ad;if(ok)d.dv=1;else{delete d.dv;if(ad)d.ad=1;if(d.n!=null&&khusus(d.n))d.n='Pemain'}}return m}
