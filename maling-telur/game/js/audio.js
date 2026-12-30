// Suara asli: earshot (rekaman domain publik) dan sfx-library (CC0)
let A,G={},B={},P={};export const vol={m:.5,s:.9,a:.6};
const url=n=>new URL('../snd/'+n+'.mp3',import.meta.url).href;
export function load(n){return P[n]||(P[n]=fetch(url(n)).then(r=>r.arrayBuffer()).then(b=>A.decodeAudioData(b)).then(b=>B[n]=b).catch(()=>{}))}
export function init(){if(A){A.resume();return}A=new(window.AudioContext||window.webkitAudioContext)();const c=A.createDynamicsCompressor();c.threshold.value=-12;c.ratio.value=5;c.connect(A.destination);for(const k of['m','s','a']){G[k]=A.createGain();G[k].gain.value=vol[k];G[k].connect(c)}
 ['click','pop','coin','step1','whoosh','error','success','perfect','good','miss','swish','thud','sparkle'].forEach(load);music('m_day');setTimeout(()=>['riser','eggcrack','boom','fanfare','impact','shimmer','alert','dash','bounce','heart','register','powerup','crit','thunder1','thunder2','confetti','levelup','firework'].forEach(load),2500)}
export function setVol(k,v){vol[k]=v;if(A)G[k].gain.setTargetAtTime(v,A.currentTime,.05)}
const last={};
export function play(n,o={}){if(!A||A.state!=='running')return;const t=A.currentTime;if(last[n]&&t-last[n]<(o.gap??.03))return;const go=b=>{if(!b)return;last[n]=A.currentTime;const s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.playbackRate.value=(o.r??1)*(1+(Math.random()-.5)*(o.j??.06));g.gain.value=o.v??.7;let e=g;if(o.pan!=null){const p=A.createStereoPanner();p.pan.value=Math.max(-.7,Math.min(.7,o.pan));g.connect(p);e=p}s.connect(g);e.connect(G.s);s.start();if(o.d)s.stop(A.currentTime+o.d);return s};B[n]?go(B[n]):load(n).then(()=>{if(A.currentTime-t<.6)go(B[n])})}
const L={};
export function loop(slot,n,bus='a',v=1,f=1.6){if(!A)return;const c=L[slot];if(c&&c.n===n)return;if(c){c.g.gain.setTargetAtTime(0,A.currentTime,f/3);const s=c.s;setTimeout(()=>{try{s&&s.stop()}catch(e){}},f*1500)}if(!n){L[slot]=null;return}const g=A.createGain();g.gain.value=0;g.connect(G[bus]);const o=L[slot]={n,g};load(n).then(b=>{b=B[n];if(!b||L[slot]!==o)return;const s=A.createBufferSource();s.buffer=b;s.loop=true;s.connect(g);s.start();o.s=s;g.gain.setTargetAtTime(v,A.currentTime,f/3)})}
export const music=n=>loop('m',n,'m',.75,1.2),amb=n=>loop('a',n,'a',1),amb2=(n,v=1)=>loop('b',n,'a',v);
document.addEventListener('visibilitychange',()=>{if(A)document.hidden?A.suspend():A.resume()});

// suara mesin mobil, nadanya ngikut kecepatan
let EN=null;export function engine(v,r=1){if(!A)return;if(!v){if(EN&&EN.s){EN.g.gain.setTargetAtTime(0,A.currentTime,.1);const s=EN.s;setTimeout(()=>{try{s.stop()}catch(e){}},500)}EN=null;return}if(!EN){const o=EN={g:A.createGain()};o.g.gain.value=0;o.g.connect(G.s);load('engine').then(()=>{if(EN!==o||!B.engine)return;const s=o.s=A.createBufferSource();s.buffer=B.engine;s.loop=true;s.loopStart=.1;s.loopEnd=.1+60/(74/1.2);s.connect(o.g);s.start()})}EN.g.gain.setTargetAtTime(v*.42,A.currentTime,.06);if(EN.s)EN.s.playbackRate.setTargetAtTime(r,A.currentTime,.05)}
