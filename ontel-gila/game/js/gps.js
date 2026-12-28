// Rute ala GPS: cari jalan paling pendek lewat jaringan jalan (Dijkstra)
import {ROADS,riverX} from './world.js';
const N=[],E=[];let siap=false;const LUAR=1.9;
const jarak=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),luar=(a,b)=>jarak(a,b)*LUAR+((a.x-riverX(a.z))*(b.x-riverX(b.z))<0?300:0);
const sambung=(i,j,c)=>{E[i].push([j,c]);E[j].push([i,c])};
export function buatGraf(){const G={};for(const k in ROADS){const s=ROADS[k].s,n=s.length-1,id=G[k]=[];for(let i=0;i<=n-(ROADS[k].loop?5:0);i+=6){id.push(N.length);N.push({x:s[i].x,z:s[i].z,k});E.push([])}for(let i=1;i<id.length;i++)sambung(id[i-1],id[i],jarak(N[id[i-1]],N[id[i]]));if(ROADS[k].loop)sambung(id.at(-1),id[0],jarak(N[id.at(-1)],N[id[0]]))}
  const dekat=(p,k)=>G[k].reduce((a,b)=>jarak(N[b],p)<jarak(N[a],p)?b:a);
  const K=Object.keys(ROADS);for(const k of K)if(!ROADS[k].loop){const s=ROADS[k].s;for(const[e,u]of[[G[k][0],s[0]],[G[k].at(-1),s.at(-1)]]){let m=-1;for(const j of K)if(j!=k){const b=dekat(u,j);if(m<0||jarak(N[b],u)<jarak(N[m],u))m=b}sambung(e,m,jarak(N[e],N[m]))}for(const e of G[k])for(const j of K)if(j!=k&&ROADS[j].loop){const b=dekat(N[e],j);if(jarak(N[e],N[b])<6)sambung(e,b,2)}}
  for(const k of['D','E'])for(const e of G[k]||[])for(const m of K)if(m!=k){const b=dekat(N[e],m);sambung(e,b,luar(N[e],N[b]))}
  siap=true}
// hasil: {p:[[x,z],...],d:panjang meter}
export function rute(ax,az,bx,bz){const A={x:ax,z:az},B={x:bx,z:bz},lurus={p:[[ax,az],[bx,bz]],d:jarak(A,B)};if(!siap||jarak(A,B)<14)return lurus;const n=N.length,d=new Float64Array(n),pr=new Int32Array(n).fill(-1),ok=new Uint8Array(n);let best=luar(A,B),bi=-1;for(let i=0;i<n;i++)d[i]=luar(A,N[i]);
  for(;;){let u=-1,m=best;for(let i=0;i<n;i++)if(!ok[i]&&d[i]<m){m=d[i];u=i}if(u<0)break;ok[u]=1;const e=m+luar(N[u],B);if(e<best){best=e;bi=u}for(const[v,c]of E[u])if(m+c<d[v]){d[v]=m+c;pr[v]=u}}
  if(bi<0)return lurus;const p=[[bx,bz]];for(let i=bi;i>=0;i=pr[i])p.push([N[i].x,N[i].z]);p.push([ax,az]);p.reverse();let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return{p,d:L}}
