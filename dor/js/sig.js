// Ciri warna baju: 12 keranjang warna + hitam/abu/putih. Tidak ada foto yang disimpan atau dikirim.
export function sig(d){const h=new Float32Array(15);let n=0;
  for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,v=Math.max(r,g,b),m=Math.min(r,g,b),c=v-m,s=v?c/v:0;let H=0;
    if(c>0){H=v==r?((g-b)/c+6)%6:v==g?(b-r)/c+2:(r-g)/c+4;H*=2}
    const w=ss(.16,.38,s)*ss(.1,.24,v),f=H-Math.floor(H),a=Math.floor(H)%12;h[a]+=w*(1-f);h[(a+1)%12]+=w*f;
    const k=1-w;if(v<.5){const t=ss(.12,.42,v);h[12]+=k*(1-t);h[13]+=k*t}else{const t=ss(.55,.85,v);h[13]+=k*(1-t);h[14]+=k*t}n++}
  return Array.from(h,x=>Math.round(x/n*99))}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const bc=(a,b)=>{let s=0,x=0,y=0;for(let i=0;i<15;i++){s+=Math.sqrt(a[i]*b[i]);x+=a[i];y+=b[i]}return x&&y?s/Math.sqrt(x*y):0};
// a = yang keliatan sekarang {t,l}, v = satu sisi hasil scan {t,l}
export const sim=(a,v)=>a.l&&v.l?bc(a.t,v.t)*.68+bc(a.l,v.l)*.32:bc(a.t,v.t);
export const best=(a,look)=>look&&look.length?Math.max(...look.map(v=>sim(a,v))):0;
const HU=['#e23a2e','#f07a22','#f2c21d','#a9cf2b','#3fae45','#23b38a','#22b6cf','#2f82e8','#3c49dc','#7d40dd','#c53cc9','#e8407f','#17181b','#85898f','#f4f3ee'];
export const swatch=h=>{let m=0;h.forEach((x,i)=>{if(x>h[m])m=i});return HU[m]};
