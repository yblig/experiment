// Suara: rekaman di folder s/, loop halus, sama suara karakter (file TTS sendiri atau suara bawaan HP).
import {L,LAMA} from './lines.js';
export const vol={sfx:.9,music:.32,voice:1};let ac,buf={},master,mus,loops={};
const NAMES=['freewheel','bell','cluck','slam','wind','cheer','splash','skid','siren','metal','thud','buy','coin','check','shaker','boo','swoosh','crickets','drops','birds','music','rocket','telolet','rooster','pipe','whoosh','impact','click','ratchet','win','popper','plastic','pop','riser','boom','toggle','box','tepuk','pegas','prestasi','kilap','bola','gigit','peluit','siul','jepret','langkah_jalan','langkah_rumput','gulir','decit','rantai','gosok','kerikil','kain','kibas','gesek','mantul','putar','ban1','ban2','hantam','kembang','tepuk2','geser','kunci','gir','kayu','angka','gemilang','ceria','receh','puf','taruh','klik2','bebek','kucing','kambing','kodok','gajah','gong','kapal'];
export function start(){if(ac){ac.resume();return}ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createDynamicsCompressor();master.threshold.value=-10;master.connect(ac.destination);
  NAMES.forEach(async n=>{try{buf[n]=await ac.decodeAudioData(await (await fetch('s/'+n+'.mp3')).arrayBuffer());if(n=='music')music(true)}catch(e){}});}
export function play(n,v=1,rate=1,pan=0){if(!ac||!buf[n]||document.hidden)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.playbackRate.value=rate*(1+(Math.random()-.5)*.05);g.gain.value=v*vol.sfx;let o=g;if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,pan));g.connect(p);o=p}s.connect(g);o.connect(master);s.start();return s}
export function loop(n,v,rate=1){if(!ac||!buf[n])return;let l=loops[n];if(!l){if(v<.003)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;if(n!='music'&&n!='rocket'){s.loopStart=.05;s.loopEnd=buf[n].duration-.06}g.gain.value=0;s.connect(g);g.connect(master);s.start();l=loops[n]={s,g}}l.g.gain.setTargetAtTime(v*(n=='music'?1:vol.sfx),ac.currentTime,.08);l.s.playbackRate.setTargetAtTime(rate,ac.currentTime,.08)}
export function music(on){mus=on;loop('music',on?vol.music:0)}
export function quiet(){for(const n in loops)if(n!='music')loop(n,0)}
// ---- suara karakter: satu file per kalimat, dimuat pas dipake aja ----
let src=null,cur=null;const vb=new Map();try{indexedDB.deleteDatabase('ontel')}catch(e){}
async function ambil(i){if(vb.has(i))return vb.get(i);const p=fetch('s/v/'+String(i).padStart(2,'0')+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).catch(()=>{vb.delete(i);return null});vb.set(i,p);if(vb.size>4)vb.delete(vb.keys().next().value);return p}
export function stopVoice(){try{src?.stop()}catch(e){}src=null;cur=null}
export function say(i){ // balikin perkiraan durasi
  stopVoice();const est=LAMA[i]+.35;if(vol.voice<=0)return est;
  if(ac)loop('music',vol.music*.35);const me=cur={};const end=()=>{if(cur===me&&ac&&mus)loop('music',vol.music)};setTimeout(end,est*1000+800);
  const d=LAMA[i];if(ac)ambil(i).then(b=>{if(cur!==me||!b)return;src=ac.createBufferSource();src.buffer=b;const g=ac.createGain();g.gain.value=1.25*vol.voice;src.connect(g);g.connect(master);src.start()});if(i+1<L.length&&ac&&!vb.has(i+1))setTimeout(()=>ambil(i+1),600);return d+.35}

window.onAktif=a=>{if(ac)a?ac.resume():ac.suspend()};document.addEventListener('visibilitychange',()=>window.onAktif(!document.hidden));
