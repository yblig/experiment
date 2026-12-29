// Noise dipanggang sekali jadi tekstur 3D kecil, jadi shader tinggal baca, gak ngitung ulang tiap piksel
import * as THREE from 'three';
let s=20261;const rnd=()=>{s=Math.imul(s^s>>>15,s|1);s^=s+Math.imul(s^s>>>7,s|61);return((s^s>>>14)>>>0)/4294967296};
const T3=(a,n,f)=>{const t=new THREE.Data3DTexture(a,n,n,n);t.format=f;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t};
const lat=n=>{const a=new Float32Array(n*n*n);for(let i=0;i<a.length;i++)a[i]=rnd();return a};
const n1=T3(Uint8Array.from(lat(32),v=>v*255+.5|0),32,THREE.RedFormat);
// 3 lapis noise, ngulang tiap 16 satuan
function fbm(){const N=64,o=new Uint8Array(N**3),A=lat(16),B=lat(32),C=lat(64),k=Array.from({length:N},(_,i)=>{const r=[];for(const[n,d]of[[16,4],[32,2]]){const f=(i%d)/d;r.push([i/d|0,((i/d|0)+1)%n,f*f*(3-2*f)])}return r});
 const g=(a,n,X,Y,Z)=>{const L=(p,q,t)=>p+(q-p)*t,v=(x,y,z)=>a[(z*n+y)*n+x];return L(L(L(v(X[0],Y[0],Z[0]),v(X[1],Y[0],Z[0]),X[2]),L(v(X[0],Y[1],Z[0]),v(X[1],Y[1],Z[0]),X[2]),Y[2]),L(L(v(X[0],Y[0],Z[1]),v(X[1],Y[0],Z[1]),X[2]),L(v(X[0],Y[1],Z[1]),v(X[1],Y[1],Z[1]),X[2]),Y[2]),Z[2])};
 let i=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i++)o[i]=(g(A,16,k[x][0],k[y][0],k[z][0])*.55+g(B,32,k[x][1],k[y][1],k[z][1])*.3+C[i]*.15)*255+.5;return T3(o,N,THREE.RedFormat)}
// jarak sel (F1,F2)/1.5, ngulang tiap 8 satuan
function cells(){const N=48,P=8,o=new Uint8Array(N**3*2),R=lat(8),S=lat(8),U=lat(8);let i=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i+=2){const X=x*P/N,Y=y*P/N,Z=z*P/N,a=Math.floor(X-.5),b=Math.floor(Y-.5),c=Math.floor(Z-.5);let p=9,q=9;for(let k=0;k<8;k++){const u=a+(k&1),v=b+(k>>1&1),w=c+(k>>2),h=((w+8&7)*8+(v+8&7))*8+(u+8&7),d=(u+.2+.6*R[h]-X)**2+(v+.2+.6*S[h]-Y)**2+(w+.2+.6*U[h]-Z)**2;if(d<p){q=p;p=d}else if(d<q)q=d}o[i]=Math.min(255,Math.sqrt(p)*170);o[i+1]=Math.min(255,Math.sqrt(q)*170)}return T3(o,N,THREE.RGFormat)}
export const NU={tN3:{value:n1},tF3:{value:fbm()},tC3:{value:cells()}};
