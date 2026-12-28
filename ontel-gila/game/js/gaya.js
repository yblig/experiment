// semua gaya sepeda: pose badan, gerak sepeda, poin
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),S=Math.sin,C=Math.cos;
// o: hip,lean,hands[2],feet[2],fp[2],headPitch,headYaw,headRoll,twist,yaw,roll,kneeOut,free,by(belok setang),br(miring sepeda),wh(putar badan sepeda)
// c: t, sd(sadel), g[2](pegangan), an(tinggi mata kaki), kaki(panjang kaki), b(sepeda), A(putaran jalan terus), sr
export const GAYA=[null,
 {id:'dadah',n:'Dadah',ic:'hand',t:'darat',p:80,f(o,c){const q=S(c.t*8.5);o.hands[1].set(-.44-.15*q,o.hip.y+1.0-.03*Math.abs(q),o.hip.z+.2);o.el1=[.9,-.75,.1];o.headYaw=-.45;o.headRoll=.06;o.twist=-.1;o.lean-=.1;o.fr1=1}},
 {id:'santai',n:'Santai',ic:'coffee',t:'darat',p:110,f(o,c){o.lean=-.12+.03*S(c.t*1.6);for(const i of[0,1])o.hands[i].set((i?-1:1)*.13,o.hip.y+.72,o.hip.z-.14);o.elbow=[1,.25,-.1];o.headPitch=-.12;o.headYaw=.35*S(c.t*.8);o.free=1}},
 {id:'ngangkang',n:'Kaki Ngangkang',ic:'move-horizontal',t:'dua',p:120,f(o,c){for(const i of[0,1])o.feet[i].set((i?-1:1)*(.62+.05*S(c.t*7+i)),c.sd.y-.22+.06*S(c.t*6+i*2),c.sd.z+.32);o.kneeOut=.9;o.fp=[-.3,-.3];o.headPitch=-.1;o.lean-=.08}},
 {id:'joget',n:'Joget',ic:'party-popper',t:'darat',p:200,f(o,c){const q=c.t*7.2,s=S(q);o.hip.y=c.sd.y+.24+.045*Math.abs(C(q));o.hip.x+=s*.11;o.hip.z+=.1;o.lean=.12+.08*C(q*2);o.roll=-s*.22;o.twist=s*.3;o.headRoll=s*.28;o.headYaw=s*.25;for(const i of[0,1]){const x=i?-1:1;o.hands[i].set(x*.34+s*.22,o.hip.y+.72+x*s*.26,o.hip.z+.2)}o.elbow=[1,-.2,-.2];o.free=1}},
 {id:'duduk',n:'Duduk di Setang',ic:'armchair',t:'darat',p:260,f(o,c){const y=(c.g[0].y+c.g[1].y)/2,z=(c.g[0].z+c.g[1].z)/2;o.hip.set(.02*S(c.t*2.4),y+.13,z+.05);o.lean=.05+.05*S(c.t*2);o.headPitch=0;for(const i of[0,1]){o.hands[i].copy(c.g[i]).add(V(0,.04,-.02));o.feet[i].set((i?-1:1)*.13,y-.52+.09*S(c.t*4+i*3.14),z+.52+.05*C(c.t*4+i*3.14))}o.elbow=[.8,.1,-.8];o.fp=[.1,.1];o.kneeOut=.05}},
 {id:'tidur',n:'Rebahan',ic:'bed',t:'darat',p:260,f(o,c){const zt=(c.g[0].z+c.g[1].z)/2,yt=(c.g[0].y+c.g[1].y)/2;o.hip.set(0,c.sd.y+.14,c.sd.z+.06);o.lean=-1.36;o.headPitch=-1.0+.06*S(c.t*1.4);for(const i of[0,1]){const x=i?-1:1;o.hands[i].set(x*.12,c.sd.y+.2,c.sd.z-.72);o.feet[i].set(x*(.09),yt+.16+(i?.05:0),Math.min(zt+.04,o.hip.z+c.kaki*.93))}o.elbow=[1,-.05,-.4];o.fp=[-1.1,-1.1];o.kneeOut=.1;o.free=1}},
 {id:'surf',n:'Surfing',ic:'waves',t:'darat',p:300,f(o,c){const s=S(c.t*2.2);o.hip.set(s*.05,c.sd.y+c.kaki*.8,c.sd.z+.26);o.yaw=-.95;o.lean=.3;o.roll=s*.1;o.feet[0].set(0,c.sd.y-.02+c.an,c.sd.z+.6);o.feet[1].set(0,c.sd.y+.03+c.an,c.sd.z-.02);o.fy=-1.1;o.hands[0].set(.2,o.hip.y+.5+s*.12,o.hip.z+.68);o.hands[1].set(-.2,o.hip.y+.46-s*.12,o.hip.z-.62);o.elbow=[.3,-.6,0];o.headYaw=0;o.headPitch=.05;o.kneeOut=.5;o.free=1}},
 {id:'whip',n:'Tailwhip',ic:'refresh-cw',t:'udara',p:300,put:10,f(o,c){o.wh=c.A;o.hip.y+=.26;o.hip.z+=.12;o.lean+=.12;for(const i of[0,1])o.feet[i].set((i?-1:1)*.15,o.hip.y-.42,o.hip.z+.2);o.kneeOut=.25;o.fp=[.5,.5]}},
 {id:'bar',n:'Barspin',ic:'rotate-cw',t:'udara',p:260,put:12,f(o,c){o.by=c.A;for(const i of[0,1])o.hands[i].set((i?-1:1)*.36,o.hip.y+.42,o.hip.z+.34);o.lean-=.12;o.free=1;o.headPitch=.15}},
 {id:'tabletop',n:'Tabletop',ic:'table-2',t:'udara',p:300,f(o,c){o.br=1.25*c.sr;o.by=-.9*c.sr;o.roll=-.55*c.sr;o.twist=.3*c.sr;o.hip.x-=.1*c.sr;o.hip.y+=.12;o.headRoll=-.75*c.sr;o.headYaw=.2}},
 {id:'xup',n:'X Up',ic:'x',t:'udara',p:240,f(o,c){o.by=2.0*c.sr;o.hip.y+=.14;o.lean+=.2;o.twist=.3*c.sr;o.kneeOut=.45}},
 {id:'nac',n:'Nac Nac',ic:'corner-up-left',t:'udara',p:280,f(o,c){o.hip.y+=.22;o.hip.x+=.1;o.feet[1].set(.5,c.sd.y+.02,c.sd.z-.42);o.yaw=.35;o.headYaw=-.8;o.twist=-.25;o.br=-.35;o.fp=[.1,.9];o.lean+=.1}},
 {id:'can',n:'Can Can',ic:'footprints',t:'udara',p:280,f(o,c){o.hip.y+=.2;o.hip.x+=.06;o.feet[1].set(.52,c.sd.y+.06,c.sd.z+.72);o.br=.35;o.headYaw=.5;o.fp=[.1,-.5];o.lean-=.05}},
 {id:'satu',n:'Superman Satu Tangan',ic:'plane',t:'udara',p:460,f(o,c){o.hip.y=c.sd.y+.38;o.hip.z=c.sd.z-.2;o.lean=1.42;o.headPitch=-.3;o.hands[0].set(.2,c.sd.y+.62,c.sd.z+1.25);for(const i of[0,1])o.feet[i].set((i?-1:1)*.12,o.hip.y+.05+S(c.t*7+i*3)*.05,o.hip.z-.84);o.fp=[1.35,1.35];o.fr0=1}},
 {id:'bintang',n:'Bintang Laut',ic:'sparkles',t:'udara',p:520,f(o,c){const s=S(c.t*5);o.hip.set(0,c.sd.y+.62,c.sd.z+.02);o.lean=.55;o.headPitch=-.15;for(const i of[0,1]){const x=i?-1:1;o.hands[i].set(x*.78,o.hip.y+.62+s*.05,o.hip.z+.25);o.feet[i].set(x*.6,o.hip.y-.44-s*.05,o.hip.z-.36)}o.elbow=[.2,-1,-.3];o.kneeOut=.8;o.fp=[.8,.8];o.free=1}},
 {id:'gitar',n:'Gitar Udara',ic:'music',t:'dua',p:220,f(o,c){const s=S(c.t*16);o.lean=-.16+.1*S(c.t*8);o.hands[0].set(.46,o.hip.y+.42,o.hip.z+.36);o.hands[1].set(-.04,o.hip.y+.14+s*.07,o.hip.z+.3);o.headPitch=.25*S(c.t*8);o.headRoll=.15;o.elbow=[.9,-.6,-.2];o.free=1;if(c.air)for(const i of[0,1])o.feet[i].set((i?-1:1)*.3,c.sd.y-.3,c.sd.z+(i?-.25:.45))}}
,{id:'selfie',n:'Selfie',ic:'smartphone',t:'dua',p:140,f(o,c){o.hands[0].set(.4,o.hip.y+.78,o.hip.z+.78);o.hands[1].set(-.34,o.hip.y+.66,o.hip.z+.16);o.headYaw=.3;o.headRoll=-.14;o.lean-=.16;o.twist=.12;o.elbow=[.9,-.5,-.2];o.free=1;o.headPitch=-.05}}
// ---- gaya pas standing: ban depan udah naik, terus geser ke arah lain
,{id:'aspal',n:'Sentuh Aspal',ic:'hand',t:'standing',w:1.14,p:420,f(o,c){o.lean=-.12;o.roll=.34;o.twist=-.3;o.headYaw=-.6;o.headPitch=.75;o.headRoll=-.1;o.hands[1].copy(c.T(-.34,.045,-1.12+.02*S(c.t*9)));o.el1=[.8,.3,-.5];o.fr1=1;o.hip.z-=.05}}
,{id:'s1',n:'Standing Satu Tangan',ic:'hand',t:'standing',p:240,f(o,c){o.hands[1].set(-.62,o.hip.y+.62+.06*S(c.t*4),o.hip.z-.42);o.el1=[.4,-.8,-.4];o.fr1=1;o.twist=-.22;o.lean-=.12;o.headYaw=.12}}
,{id:'s2',n:'Standing Lepas Tangan',ic:'move-horizontal',t:'standing',p:360,f(o,c){for(const i of[0,1])o.hands[i].set((i?-1:1)*.72,o.hip.y+.66+.08*S(c.t*5+i*2.4),o.hip.z+.02);o.elbow=[.2,-1,-.2];o.lean-=.12;o.free=1;o.kneeOut=.3}}
,{id:'s3',n:'Standing Satu Kaki',ic:'footprints',t:'standing',p:300,f(o,c){o.feet[1].set(-.5,c.sd.y+.12+.04*S(c.t*5),c.sd.z+.72);o.fp=[o.fp[0],-.7];o.headYaw=.1;o.roll-=.06}}
,{id:'s4',n:'Standing Kaki di Setang',ic:'armchair',t:'standing',w:.92,p:420,f(o,c){for(const i of[0,1]){o.feet[i].copy(c.g[i]).add(V((i?1:-1)*.14,.09,.02));o.hands[i].set((i?-1:1)*.2,c.sd.y+.02,c.sd.z-.12)}o.fp=[-.75,-.75];o.kneeOut=.3;o.lean=.28;o.elbow=[.6,.1,-.9];o.free=1}}
,{id:'s5',n:'Standing Berdiri',ic:'user',t:'standing',p:280,f(o,c){o.hip.y+=.3+.03*S(c.t*4);o.hip.z-=.12;o.lean=.62;o.kneeOut=.25}}
,{id:'s6',n:'Standing Nengok Belakang',ic:'eye',t:'standing',p:260,f(o,c){o.hands[1].set(-.12,c.sd.y+.04,c.sd.z-.24);o.el1=[.9,.1,-.6];o.fr1=1;o.twist=-.42;o.headYaw=-1.15;o.lean-=.05}}
,{id:'s7',n:'Standing Zigzag',ic:'activity',t:'standing',p:320,f(o,c){const q=S(c.t*4.4);o.br=q*.3;o.roll=-q*.3;o.hip.x-=q*.09;o.by=-q*.35;o.headRoll=-q*.12;o.kneeOut=.4}}
,{id:'s8',n:'Standing Seret Kaki',ic:'flame',t:'standing',w:1.0,p:380,f(o,c){for(const i of[0,1])o.feet[i].copy(c.T((i?-1:1)*.27,c.an+.02,-.5+.05*S(c.t*7+i*3)));o.fp=[.75,.75];o.kneeOut=.55;o.lean+=.1}}
,{id:'s9',n:'Standing Hormat',ic:'star',t:'standing',p:300,f(o,c){o.hands[1].set(-.15,o.hip.y+.86,o.hip.z+.26);o.el1=[1,.25,-.1];o.fr1=1;o.lean-=.12;o.headYaw=0}}
,{id:'s10',n:'Standing Jongkok Sadel',ic:'chevron-down',t:'standing',p:460,f(o,c){o.hip.set(0,c.sd.y+.42,c.sd.z-.1);o.lean=.8;for(const i of[0,1])o.feet[i].set((i?-1:1)*.1,c.sd.y+.03+c.an,c.sd.z+(i?-.02:.05));o.kneeOut=.75;o.fp=[.25,.25]}}
];
export const NO={};GAYA.forEach((g,i)=>{if(g)NO[g.id]=i});
// gaya lama yang digerakin mesin fisika
export const LAMA={standing:{id:'standing',n:'Standing',ic:'bike',t:'darat',tr:'STANDING'},superman:{id:'superman',n:'Superman',ic:'plane',t:'dua',tr:'SUPERMAN'},lepas:{id:'lepas',n:'Lepas Tangan',ic:'hand',t:'dua',tr:'LEPAS TANGAN'},diri:{id:'diri',n:'Berdiri di Sadel',ic:'user',t:'darat',tr:'BERDIRI DI SADEL'}};
export const info=id=>LAMA[id]||GAYA[NO[id]];
const PDK={diri:'Berdiri',duduk:'Duduk',lepas:'Lepas',satu:'Satu tangan',ngangkang:'Ngangkang',bintang:'Bintang',gitar:'Gitar',aspal:'Sentuh aspal',s1:'1 tangan',s2:'No hand',s3:'1 kaki',s4:'Kaki setang',s5:'Berdiri',s6:'Nengok',s7:'Zigzag',s8:'Seret kaki',s9:'Hormat',s10:'Jongkok'};export const pendek=id=>PDK[id]||info(id).n;
export const SEMUA=[...Object.keys(LAMA),...Object.keys(NO)];
// arah kipas: 0 tengah, lalu atas searah jarum jam
export const ARAH=['Tahan','Atas','Kanan atas','Kanan','Kanan bawah','Bawah','Kiri bawah','Kiri','Kiri atas'];
export const DARAT=['standing','superman','joget','diri','duduk','gitar','tidur','lepas','dadah'],UDARA=['superman','satu','bintang','bar','can','tabletop','ngangkang','whip','nac'];
export const STAND=['standing','aspal','s1','s3','s4','s8','s10','s7','s2'];
export const bisa=(id,ud)=>{const t=info(id)?.t;if(ud==3)return t=='standing'||id=='standing';return t=='dua'||t==(ud?'udara':'darat')};
