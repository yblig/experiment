// Tahun baru: hitung mundur mulai 3 hari sebelumnya, pestanya tanggal 1 sampe 3 Januari. Ngikut jam di perangkat
const qs=new URLSearchParams(location.search),geser=qs.has('dbg')&&qs.get('ny')?new Date(qs.get('ny')).getTime()-Date.now():0;
export const kini=()=>new Date(Date.now()+geser);
let c=null,ct=-1e9;export function info(){const p=performance.now();if(c&&p-ct<200)return c;ct=p;const d=kini(),y=d.getFullYear();if(d.getMonth()===0&&d.getDate()<=3)return c={on:1,y,ago:(d-new Date(y,0,1))/1000,h:d.getHours()};const left=(new Date(y+1,0,1)-d)/1000;return c=left<259200?{on:0,y:y+1,left,h:d.getHours()}:{on:-1}}
export const x=()=>info().on===1?2:1;
export const sisa=s=>{s=Math.ceil(s);const h=s/3600|0,j=v=>String(v).padStart(2,'0');return(h>=24?(h/24|0)+' hari ':'')+j(h%24)+':'+j((s%3600)/60|0)+':'+j(s%60)};
