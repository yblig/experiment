import * as NY from './tahun.js';import {BIOMES,PETS,RAR,MUT,SIZES,WEI,TREAD,TRAILS,petIncome,sellPrice,rng,CYC,NIGHT,EVENTS} from './data.js';
export let off=0;export const setOff=v=>off=v;export const now=()=>Date.now()/1000+off;
const uid=()=>Math.random().toString(36).slice(2,9);
export const S={v:1,name:'',skin:0,skins:[0,1],money:0,speed:0,tread:0,trail:0,trails:[0],rb:0,pads:3,pen:8,warm:0,pit:0,ban:3,club:0,clubs:[0],eggs:[],pets:[],idx:{},eidx:{},q:null,tut:0,stat:{steal:0,hatch:0,sell:0,perf:0,trade:0,best:0,bonk:0,race:0,win:0,obby:0,lantai:0,sumo:0,dodge:0,mini:0},last:0,fc:'',fr:[],fq:[],fi:[],bdg:{},day:{k:0,n:0},hs:{},egD:{},bf:{},fol:'',qn:0,im:0,seen:{},set:{q:-1,sh:1,bl:1,gr:'cerah',rs:1,op:1,fps:0,bot:1,m:.5,s:.9,a:.6,cam:1,fx:1,st:1,cap:0,dyn:1,qv:1,ae:1,ah:0,ha:1,aj:-1,ui:1,vb:1,kd:0,sk:1}};
const K='maling-telur-1';let DB=null;
// ramuan, jalan pake jam asli
export const BF=[{id:'kaki',n:'Jus Kaki Kilat',d:'Speed latihan 2x',c:'#36a3ff',ic:'bolt'},{id:'hoki',n:'Sirup Hoki',d:'Peluang naik rarity 2x',c:'#43c675',ic:'egg'},{id:'anget',n:'Teh Anget',d:'Telur netas 2x lebih cepet',c:'#ff8a3a',ic:'sun'},{id:'pakan',n:'Pakan Premium',d:'Duit dari hewan 1.5x',c:'#ffd23f',ic:'paw'}];export const bf=i=>(S.bf?.[i]||0)>Date.now()/1000,bfCost=()=>Math.max(500,Math.floor(income()*200)),minum=i=>{const n=Date.now()/1000;(S.bf||={})[i]=Math.min(n+3600,Math.max(n,S.bf[i]||0)+600)};
export function load(raw){try{const t=raw||localStorage.getItem(K);if(!t)return false;const d=typeof t==='string'?JSON.parse(t):t;const set={...S.set,qv:0,...d.set};if(!set.qv){if(set.q>=0)set.q++;set.qv=1}const _x=0,stat={...S.stat,...d.stat};Object.assign(S,d,{set,stat});S.pets=S.pets.filter(p=>PETS[p.id]);S.eggs=S.eggs.filter(e=>BIOMES[e.b]&&RAR[e.r]);return true}catch(e){return false}}
// cadangan harian, sama masukin save dari kode. Isinya disaring dulu karena kodenya bisa dari mana aja
const HR=()=>new Date().toISOString().slice(0,10);export function cadang(){try{const t=localStorage.getItem(K);if(t&&JSON.parse(t).pets&&localStorage.getItem(K+'-hari')!==HR()){localStorage.setItem(K+'-bk',t);localStorage.setItem(K+'-hari',HR())}}catch{}}
export const cadangan=()=>{try{const d=JSON.parse(localStorage.getItem(K+'-bk'));return d?.pets?d:null}catch{return null}};
export function muat(d){if(!d||typeof d!=='object'||!Array.isArray(d.pets)||!Array.isArray(d.eggs))return false;const nu=(v,a=0,b=1e60)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):a,id=v=>/^[a-z0-9]{1,12}$/.test(v||'')?v:uid(),mu=m=>[...new Set((Array.isArray(m)?m:[]).filter(k=>Object.hasOwn(MUT,k)))],ob=(o,f)=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([k,v])=>/^[a-z0-9_]{1,24}$/i.test(k)&&typeof v==='number').map(([k,v])=>[k,f?f(v):v])),ar=(a,n)=>[...new Set((Array.isArray(a)?a:[]).filter(v=>Number.isInteger(v)&&v>=0&&v<n))];
 const o={};for(const[k,n]of Object.entries({money:1e60,speed:1e60,tread:TREAD.length-1,trail:TRAILS.length-1,rb:60,pads:8,pen:24,warm:8,pit:99,ban:1e6,club:5,skin:13,tut:9,qn:1e6,im:99,nyG:9999,last:Date.now()}))o[k]=nu(d[k],0,n);o.pads=Math.max(3,o.pads|0);o.pen=Math.max(8,o.pen|0);for(const k of['tread','trail','rb','warm','club','skin'])o[k]|=0;o.trails=[0,...ar(d.trails,TRAILS.length).filter(Boolean)];o.skins=[0,1,...ar(d.skins,14).filter(v=>v>1)];o.clubs=[0,...ar(d.clubs,6).filter(Boolean)];
 o.pets=d.pets.filter(p=>p&&Object.hasOwn(PETS,p.id)).slice(0,20000).map(p=>({u:id(p.u),id:p.id,m:mu(p.m),z:nu(p.z,0,2)|0,lk:p.lk?1:0,eq:p.eq?1:0,...(namaH(p.nm)?{nm:namaH(p.nm)}:{})}));o.eggs=d.eggs.filter(e=>e&&BIOMES[e.b]?.pets.some(p=>p[2]===e.r)).slice(0,20000).map(e=>({u:id(e.u),b:e.b,r:e.r,m:mu(e.m),z:nu(e.z,0,2)|0,p:nu(e.p),s:Number.isInteger(e.s)&&e.s<8?Math.max(-1,e.s):-1}));
 o.idx=ob(d.idx);o.eidx=ob(d.eidx);o.stat={...S.stat,...ob(d.stat)};o.bdg=ob(d.bdg);o.seen=ob(d.seen);o.hs=ob(d.hs);o.day={k:nu(d.day?.k),n:nu(d.day?.n,0,7)};o.bf={};o.fol='';o.q=null;if(typeof d.name==='string'&&/^[A-Za-z0-9 _.-]{2,14}$/.test(d.name))o.name=d.name;if(/^[a-z0-9]{16,64}$/.test(d.nk||'')){o.nk=d.nk;o.nmk=typeof d.nmk==='string'&&/^[A-Za-z0-9 _.-]{2,14}$/.test(d.nmk)?d.nmk:''}Object.assign(S,o);save();return true}
export const namaH=n=>String(n||'').replace(/[^A-Za-z0-9 ]/g,'').trim().slice(0,14);
export function save(){S.last=Date.now();const t=JSON.stringify(S);try{localStorage.setItem(K,t)}catch(e){}if(DB&&Date.now()-DB.t>30000){DB.t=Date.now();DB.d.set({s:t,last:S.last}).catch(()=>{})}}
export async function cloud(){try{if(!window.claude?.use)return false;const[db,u]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);if(!db||!u)return false;const id=await u.id();if(!id)return false;const d=db.doc('data/users/'+id+'/save');const s=await d.get();if(s.metadata?.fromCache&&!s.exists)return false;DB={d,t:0};const v=s.exists&&s.data();if(v&&v.last>(S.last||0)+1000)return load(v.s);return false}catch(e){return false}}
// waktu malam dan event sama buat semua pemain
export const cyc=()=>Math.floor(now()/CYC),phase=()=>now()%CYC,isNight=()=>phase()>=CYC-NIGHT;
const EW=[.26,.12,.12,.1,.05,.13,.12,.05,.05];
export const EO={i:-1,t:0,k:0};export const paksa=i=>{EO.i=i;EO.t=now()+40;EO.k++};
export function eventNow(){if(EO.t>now()&&EVENTS[EO.i])return{...EVENTS[EO.i],left:EO.t-now(),key:'p'+EO.k};const p=phase(),s=Math.floor(p/75),t=p-s*75-15;if(t<0||t>38||s>3||s===2&&cyc()%2===0)return null;const r=rng(cyc()*31+s*7+3)();let a=0;for(let i=0;i<EW.length;i++){a+=EW[i];if(r<a)return{...EVENTS[i],left:38-t,key:cyc()+'_'+s}}return null}
export const nightK=()=>(isNight()?30:1)*(bf('anget')?2:1);
// tiap habis malam ada telur langka pasti: 1 di biome awal, 2 yang Secret ke atas
// telur langka cuma muncul kalau hoki, dicek sekali tiap pagi. Sama buat semua pemain
export const RCH=[[9,.017],[8,.045],[7,.165]];const spC={};export function specials(c){if(spC[c])return spC[c];const R=rng(c*4441+97),o=[],x=R();let a=0,r=0;for(const[k,p]of RCH){a+=p;if(x<a){r=k;break}}
 if(r){const bs=BIOMES.map((b,i)=>i).filter(i=>BIOMES[i].pets.some(p=>p[2]===r));o.push({b:bs[R()*bs.length|0],n:R()*8|0,r,m:R()<.06?['rainbow']:R()<.12?['gold']:[],z:R()<.12?1:0})}else{R();R();R()}
 if(R()<.3){const b=R()*5|0;o.push({b,n:R()*8|0,r:Math.min(6,Math.max(...BIOMES[b].pets.map(p=>p[2]))),m:[],z:R()<.15?1:0})}return spC[c]=o}
export function rollNest(b,n,c,g){if(g===0){const x=specials(c).find(x=>x.b===b&&x.n===n);if(x)return{b,r:x.r,m:[...x.m],z:x.z,sp:1}}const R=rng(b*7919+n*131+c*17+g*9973+11);let w=WEI.map((v,i)=>v*Math.pow(1+n*.07,i*.55)),T=w.reduce((a,b)=>a+b),x=R()*T,i=0;while(i<6&&(x-=w[i])>0)i++;let r=BIOMES[b].pets[i][2];if(r>=7||r===6&&R()<.5){i=R()*3|0;r=BIOMES[b].pets[i][2];while(r>=6&&i>0)r=BIOMES[b].pets[--i][2]}if(r<5&&R()<.005&&BIOMES[b].pets.some(p=>p[2]===5))r=5;const y=R(),m=y<.012?'rainbow':y<.05?'gold':y<.11?'silver':null,z=R();return{b,r,m:m?[m]:[],z:z<.05?2:z<.24?1:0}}
export const upChance=()=>Math.min(.45,.12+S.pit*.01)*(bf('hoki')?2:1)*(eventNow()?.id==='hoki'?1.5:1);
export function rollPet(e){const P=BIOMES[e.b].pets,rs=[...new Set(P.map(p=>p[2]))].sort((a,b)=>a-b);let r=rs.includes(e.r)?e.r:rs.filter(r=>r<e.r).pop()??rs[0],up=false;const nx=rs[rs.indexOf(r)+1];if(Math.random()<upChance()*(nx>=9?.03:nx>=8?.06:nx>=7?.14:1)){const k=rs.indexOf(r);if(k<rs.length-1){r=rs[k+1];up=true}}S.pit=up?0:S.pit+1;const c=P.filter(p=>p[2]===r);const p=c[Math.random()*c.length|0];return{pet:{u:uid(),id:p[0],m:e.m||[],z:e.z||0,lk:RAR[p[2]].n&&p[2]>=7?1:0,eq:0},up}}
export const hatchNeed=e=>RAR[e.r].hatch*[1,1.25,1.6][e.z||0]/(1+S.warm*.25);
export function addEgg(e){const g={u:uid(),b:e.b,r:e.r,m:e.m||[],z:e.z||0,p:0,s:-1};S.eggs.push(g);S.eidx[e.b+'_'+e.r]=1;return g}
export function freePad(){for(let i=0;i<S.pads;i++)if(!S.eggs.some(e=>e.s===i))return i;return-1}
// isi semua tempat yang kosong, yang paling langka duluan
export function fillPads(no=[]){let n=0;for(const e of S.eggs.filter(e=>e.s<0&&!no.includes(e)).sort((a,b)=>b.r-a.r||b.b-a.b)){const s=freePad();if(s<0)break;e.s=s;n++}return n}
export const ready=()=>S.eggs.filter(e=>e.s>=0&&e.p>=hatchNeed(e));
export const eqPets=()=>S.pets.filter(p=>p.eq);
export function addPet(p){S.pets.push(p);const first=!S.idx[p.id];S.idx[p.id]=(S.idx[p.id]||0)+1;if(eqPets().length<S.pen)p.eq=1;return first}
export function bestPets(){const s=[...S.pets].sort((a,b)=>petIncome(b)-petIncome(a));s.forEach((p,i)=>p.eq=i<S.pen?1:0)}
export const biomeDone=b=>BIOMES[b].pets.every(p=>S.idx[p[0]]);
export const incMul=()=>NY.x()*(bf('pakan')?1.5:1)*(1+.5*S.rb)*(1+.1*BIOMES.filter((_,i)=>biomeDone(i)).length);
let incC=0,incT=0;export const income=()=>{const t=performance.now();if(t-incT>250){incT=t;incC=eqPets().reduce((a,p)=>a+petIncome(p),0)*incMul()}return incC};
export const speedRate=()=>TREAD[S.tread].rate*TRAILS[S.trail].x*(1+.2*S.rb)*(bf('kaki')?2:1);
export const RBN=Array.from({length:60},(_,i)=>5e4*Math.pow(6,i));
export function sell(ids){let g=0;S.pets=S.pets.filter(p=>{if(ids.includes(p.u)&&!p.lk){g+=sellPrice(p)*incMul();S.stat.sell++;return false}return true});S.money+=g;return g}
export function fuse(id){const c=S.pets.filter(p=>p.id===id&&!p.lk).sort((a,b)=>petIncome(a)-petIncome(b));if(c.length<3)return null;const t=c.slice(0,3),P=PETS[id];S.pets=S.pets.filter(p=>!t.includes(p));const m=[...new Set(t.flatMap(p=>p.m))],z=Math.max(...t.map(p=>p.z));const up=BIOMES[P.b].pets.filter(p=>p[2]>P.r).sort((a,b)=>a[2]-b[2])[0];let o={u:uid(),id,m,z,lk:0,eq:0},w;const r=Math.random();
 if(up&&r<(up[2]>=9?.01:up[2]>=8?.03:up[2]>=7?.07:.35)){o.id=up[0];w='naik rarity'}else if(z<2&&r<.75){o.z=z+1;w='jadi lebih gede'}else{const L=['silver','gold','rainbow'].filter(k=>!m.includes(k));if(L.length)o.m=[...m,L[0]];else o.z=Math.min(2,z+1);w='dapet mutasi'}
 return{pet:o,w}}
export const upCost={pad:()=>[0,0,0,400,9e3,3e5,2e7,3e9][S.pads]||Infinity,pen:()=>S.pen>=24?Infinity:700*Math.pow(9,(S.pen-8)/2),warm:()=>S.warm>=8?Infinity:1500*Math.pow(12,S.warm),ban:()=>Math.max(40,Math.floor(income()*20))};
const QD=[['steal','Curi NN telur',[3,5,8]],['hatch','Tetasin NN telur',[3,5,8]],['perf','NN kali Perfect di treadmill',[10,20,30]],['sell','Jual NN pet',[2,4,6]],['trade','Tuker NN kali di Trading',[1,2]],['race','Ikut NN balapan',[1,2]],['mini','Main game Arkade NN kali',[2,3,5]],['bonk','Pentung NN kali',[2,4,6]]];
export function quests(){S.q=(S.q||[]).filter(q=>q&&QD.some(d=>d[0]===q.k));while(S.q.length<5)S.q.push(newQ(S.q.length));return S.q}
function newQ(i,l=S.q||[]){let c=i<2?[i]:QD.map((_,k)=>k).slice(2);c=c.filter(k=>!l.some((q,j)=>j!==i&&q.k===QD[k][0]));if(!c.length)c=[i%QD.length];const d=QD[c[Math.random()*c.length|0]],n=d[2][Math.random()*d[2].length|0];return{k:d[0],t:d[1].replace('NN',n),n,s:S.stat[d[0]]||0}}
// biome paling jauh yang kuat didatengin, dipake buat hadiah telur
export const jauh=()=>{let b=0;BIOMES.forEach((o,k)=>{if(S.speed>=o.req)b=k});return b};
export function telurHadiah(max,m=['gold']){const b=jauh(),l=BIOMES[b].pets.map(p=>p[2]).sort((a,c)=>a-c);return addEgg({b,r:l.filter(r=>r<=max).pop()??l[0],m,z:1})}
export const qProg=q=>Math.min(q.n,(S.stat[q.k]||0)-q.s);
export function claim(i){const q=S.q[i];if(qProg(q)<q.n)return 0;const g=Math.max(150,income()*90);S.money+=g;S.q[i]=newQ(i);S.qn=(S.qn||0)+1;return g}
export function offline(){if(!S.last)return null;const s=Math.min(6*3600,(Date.now()-S.last)/1000);if(s<45)return null;const g=income()*s*.5,sp=speedRate()*Math.min(s,3600)*.05;S.money+=g;S.speed+=sp;S.eggs.forEach(e=>{if(e.s>=0)e.p+=s});return{s,g,sp}}
