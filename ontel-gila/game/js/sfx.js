// Suara: rekaman di folder s/, loop halus, sama suara karakter (file TTS sendiri atau suara bawaan HP).
import {L,SUARA,POTONG} from './lines.js';
export const vol={sfx:.9,music:.32,voice:1};let ac,buf={},master,mus,loops={};
const NAMES=['freewheel','bell','cluck','slam','wind','cheer','splash','skid','siren','metal','thud','buy','coin','check','shaker','boo','swoosh','crickets','drops','birds','music','rocket','telolet','rooster','pipe','whoosh','impact','click','ratchet','win','popper','plastic','pop','riser','boom','toggle','box'];
export function start(){if(ac){ac.resume();return}ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createDynamicsCompressor();master.threshold.value=-10;master.connect(ac.destination);
  NAMES.forEach(async n=>{try{buf[n]=await ac.decodeAudioData(await (await fetch('s/'+n+'.mp3')).arrayBuffer());if(n=='music')music(true)}catch(e){}});loadVoice()}
export function play(n,v=1,rate=1,pan=0){if(!ac||!buf[n]||document.hidden)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=rate*(1+(Math.random()-.5)*.05);g.gain.value=v*vol.sfx;let o=g;if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,pan));g.connect(p);o=p}s.connect(g);o.connect(master);s.start();return s}
export function loop(n,v,rate=1){if(!ac||!buf[n])return;let l=loops[n];if(!l){if(v<.003)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;if(n!='music'&&n!='rocket'){s.loopStart=.05;s.loopEnd=buf[n].duration-.06}g.gain.value=0;s.connect(g);g.connect(master);s.start();l=loops[n]={s,g}}l.g.gain.setTargetAtTime(v*(n=='music'?1:vol.sfx),ac.currentTime,.08);l.s.playbackRate.setTargetAtTime(rate,ac.currentTime,.08)}
export function music(on){mus=on;loop('music',on?vol.music:0)}
export function quiet(){for(const n in loops)if(n!='music')loop(n,0)}
// ---- suara karakter ----
let seg=null,src=null,cur=null;
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('ontel',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=j});
export function split(b,n=L.length){ // potong satu file panjang jadi n kalimat berdasarkan hening terpanjang
  const d=b.getChannelData(0),w=Math.round(b.sampleRate*.02),m=d.length/w|0,e=new Float32Array(m);let pk=0;for(let i=0;i<m;i++){let s=0;for(let j=0;j<w;j+=4)s+=d[i*w+j]**2;e[i]=Math.sqrt(s/(w/4));pk=Math.max(pk,e[i])}
  const th=pk*.035;let a=0;while(a<m&&e[a]<th)a++;let z=m-1;while(z>0&&e[z]<th)z--;const g=[];let q=-1;for(let i=a;i<=z;i++){if(e[i]<th){if(q<0)q=i}else if(q>=0){g.push([q,i]);q=-1}}
  g.sort((x,y)=>(y[1]-y[0])-(x[1]-x[0]));const c=g.slice(0,n-1),mn=c.length?(c[c.length-1][1]-c[c.length-1][0])*.02:0;c.sort((x,y)=>x[0]-y[0]);const o=[];let p=a;for(const x of c){o.push([Math.max(0,p*.02-.05),x[0]*.02+.12]);p=x[1]}o.push([Math.max(0,p*.02-.05),z*.02+.15]);return{o,mn}}
async function use(ab){const b=await ac.decodeAudioData(ab),r=split(b);if(r.o.length!==L.length)throw Error('Cuma ketemu '+r.o.length+' kalimat dari '+L.length);seg={b,o:r.o};return r}
export async function setVoice(file){start();const ab=await file.arrayBuffer(),r=await use(ab.slice(0));try{const d=await idb();d.transaction('f','readwrite').objectStore('f').put(ab,'suara')}catch(e){}return r}
async function loadVoice(){const bawaan=async()=>{try{const r=await fetch('s/suara.mp3');if(r.ok){seg={b:await ac.decodeAudioData(await r.arrayBuffer()),o:POTONG}}}catch(e){}};try{const d=await idb(),q=d.transaction('f').objectStore('f').get('suara');q.onsuccess=()=>q.result?use(q.result).catch(bawaan):bawaan();q.onerror=bawaan}catch(e){bawaan()}}
export function stopVoice(){try{src?.stop()}catch(e){}src=null;try{speechSynthesis.cancel()}catch(e){}cur=null}
export function say(i){ // balikin perkiraan durasi
  stopVoice();const[w,t]=L[i],est=1.1+t.length*.062;if(vol.voice<=0)return est;
  if(ac)loop('music',vol.music*.35);const me=cur={};const end=()=>{if(cur===me&&ac&&mus)loop('music',vol.music)};setTimeout(end,est*1000+800);
  if(seg&&ac){const[a,z]=seg.o[i];src=ac.createBufferSource();src.buffer=seg.b;const g=ac.createGain();g.gain.value=1.25*vol.voice;src.connect(g);g.connect(master);src.start(0,a,z-a);return z-a+.25}
  try{const u=new SpeechSynthesisUtterance(t),v=speechSynthesis.getVoices().filter(v=>/^id/i.test(v.lang));u.lang='id-ID';if(v.length)u.voice=v[(w=='sari'||w=='ibu')?0:v.length-1];else if(speechSynthesis.getVoices().length)return est;[u.pitch,u.rate]=SUARA[w];u.volume=vol.voice;speechSynthesis.speak(u)}catch(e){}return est}
export const hasVoice=()=>!!seg;

window.onAktif=a=>{if(ac)a?ac.resume():ac.suspend()};document.addEventListener('visibilitychange',()=>window.onAktif(!document.hidden));
