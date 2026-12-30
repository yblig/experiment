// Aturan nama, dipakai server room sama server nama. Yang disimpen di sini cuma sidik jari kode dev, bukan kodenya
import {createHash} from 'crypto';
export const sha=s=>createHash('sha256').update(String(s)).digest('hex'),DEVH='0635d108d914432d4308eb53f6480cd2458803562f5d3a06ebaaffbdabd9f21f';
export const norm=n=>String(n||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
export const khusus=n=>norm(n).replace(/[69]/g,'g').replace(/8/g,'b').includes('gby');
export const isDev=c=>typeof c==='string'&&c.length<60&&sha(c)===DEVH;
// nama gby sama tanda DEV cuma lolos kalo kodenya bener
export function saring(m){const d=m.d&&typeof m.d==='object'?m.d:null,ok=m.x!=null&&isDev(m.x);delete m.x;if(d){if(ok)d.dv=1;else{delete d.dv;if(d.n!=null&&khusus(d.n))d.n='Pemain'}}return m}
