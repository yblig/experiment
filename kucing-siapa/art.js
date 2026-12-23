// Semua gambar di game ini digambar langsung pakai kode di canvas.
// g = konteks aktif, seedB = nomor gambar (biar garisnya goyang kayak digambar ulang)
let g=null, seedB=0;
const LN='#5b2c20', LD='#33191a', LF='#b8623a', LFs='#d58a4e', WH='#fffdf8';
const TAU=Math.PI*2;
function rnd(s){let x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function wob(p,a=1.25){const q=seedB*1.7;return p.map(([x,y])=>[x+a*Math.sin(y*.047+q*2.1)+a*.5*Math.sin(x*.09+q*4.3),y+a*Math.sin(x*.043+q*3.3)+a*.5*Math.sin(y*.083+q*5.1)])}
// kurva halus lewat titik-titik
function sm(p,closed=true,n=7){const N=p.length,o=[];const at=i=>closed?p[(i+N)%N]:p[Math.max(0,Math.min(N-1,i))];
 for(let i=0;i<(closed?N:N-1);i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([f(0),f(1)])}}
 if(!closed)o.push(p[N-1]);return o}
// kurva gembung antar titik tajam: buat rambut & bulu
function tuft(p,b=.28,closed=true,n=7){const N=p.length,o=[];for(let i=0;i<(closed?N:N-1);i++){const a=p[i],c=p[(i+1)%N],bb=a[2]!==undefined?a[2]:b,dx=c[0]-a[0],dy=c[1]-a[1],mx=(a[0]+c[0])/2+dy*bb,my=(a[1]+c[1])/2-dx*bb;for(let k=0;k<n;k++){const t=k/n,u=1-t;o.push([u*u*a[0]+2*u*t*mx+t*t*c[0],u*u*a[1]+2*u*t*my+t*t*c[1]])}}
 if(!closed)o.push(p[N-1].slice(0,2));return o}
const ell=(x,y,a,b,r=0,n=26)=>Array.from({length:n},(_,i)=>{const t=i/n*TAU,c=Math.cos(t)*a,s=Math.sin(t)*b;return[x+c*Math.cos(r)-s*Math.sin(r),y+c*Math.sin(r)+s*Math.cos(r)]});
function trace(q,closed=true){g.beginPath();q.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));if(closed)g.closePath()}
function fil(q,c,al=1){g.globalAlpha=al;trace(wob(q));g.fillStyle=c;g.fill();g.globalAlpha=1}
// garis tinta: tebal-tipis, ujungnya lancip kalau taper
function ink(q,w=5,c=LN,taper=0,al=1){q=wob(q);const n=q.length;if(n<2)return;g.globalAlpha=al;g.fillStyle=c;const L=[],R=[];
 for(let i=0;i<n;i++){const a=q[Math.max(0,i-1)],b=q[Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const t=i/(n-1);let k=.86+.22*Math.sin(i*.31+seedB)+.16*Math.abs(dx);if(taper==1)k*=Math.pow(Math.sin(Math.PI*Math.min(.97,Math.max(.03,t))),.55);if(taper==2)k*=Math.pow(1-t,.6)+.05;if(taper==3)k*=Math.pow(Math.min(1,Math.min(t,1-t)*7+.12),.7);const h=w*k/2;L.push([q[i][0]-dy*h,q[i][1]+dx*h]);R.push([q[i][0]+dy*h,q[i][1]-dx*h])}
 trace(L.concat(R.reverse()));g.fill();g.globalAlpha=1}
const loopInk=(q,w,c)=>{ink(q.concat([q[0],q[1]]),w,c)};
function shp(q,c,w=5,lc=LN){fil(q,c);loopInk(q,w,lc)}
function clip(q,f){g.save();trace(wob(q));g.clip();f();g.restore()}
const lin=(p,w,c,t=1,al=1)=>ink(sm(p,false),w,c,t,al);
function soft(x,y,r,c,al=1){const m=g.createRadialGradient(x,y,0,x,y,r);m.addColorStop(0,c);m.addColorStop(1,c+'00');g.globalAlpha=al;g.fillStyle=m;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1}
// garis perabot: dobel, agak keluar jalur
function sket(q,w=5,c=LF){ink(q,w,c,3);const o=q.map(([x,y])=>[x+2.6,y-2.2]);ink(o.slice(Math.floor(o.length*.12),Math.floor(o.length*.8)),w*.45,c,1,.55)}

// ------------------------------------------------------------ karakter
const SK={d:['#c98a63','#a9654a','#e2a87f'],r:['#e3ad86','#c4805f','#f3c9a6']};
const FACES={
 biasa:{br:[0,0],lid:.62,m:'datar'},ngantuk:{br:[2,.1],lid:.42,m:'cemberut'},mikir:{br:[-3,-.25],lid:.6,m:'cemberut',lk:[.7,-.5]},
 sadar:{br:[-12,-.1],lid:1,m:'o',ir:.8},kaget:{br:[-18,-.2],lid:1.14,m:'nganga',ir:.6,sh:1},takut:{br:[-10,-.5],lid:1,m:'gelombang',ir:.75,sw:1},
 kesel:{br:[6,.55],lid:.62,m:'cemberut'},teriak:{br:[2,.6],lid:.9,m:'nganga',ir:.8},senyum:{br:[-5,-.12],lid:.8,m:'senyum',bl:1},seneng:{br:[-8,-.15],lid:0,m:'senyum',bl:1},bisik:{br:[-4,-.2],lid:.72,m:'kecil',lk:[.9,0]},sedih:{br:[-5,-.6],lid:.62,m:'cemberut',lk:[0,.6]}};
function eye(x,y,w,h,f,o,near,irc){ // o: lid 0..1.15
 const L=o.blink?0:f.lid;
 if(L<.06){lin(f.m=='senyum'?[[x-w/2,y+5],[x,y-7],[x+w/2,y+5]]:[[x-w/2,y],[x,y+7],[x+w/2,y]],7,LD,1);return}
 const top=y+h*.55-h*1.05*Math.min(1.15,L),bot=y+h*.52;
 const sc=sm([[x-w*.5,y+h*.05],[x-w*.36,top+3],[x+w*.05,top],[x+w*.42,top+4],[x+w*.5,y+h*.05],[x+w*.32,bot-1],[x-w*.05,bot+1],[x-w*.36,bot-2]]);
 fil(sc,'#fffaf0');
 clip(sc,()=>{g.fillStyle='#cdbfc4';g.globalAlpha=.75;g.fillRect(x-w,top-3,w*2,h*.26);g.globalAlpha=1;
  const lk=o.look||f.lk||[.35,.1],ir=(f.ir||1)*h*.40,ix=x+lk[0]*w*.2,iy=y+lk[1]*h*.16+(L<.7?2:0);
  fil(ell(ix,iy,ir*.92,ir*1.12),LD);fil(ell(ix,iy+1,ir*.68,ir*.88),irc);fil(ell(ix,iy-1,ir*.34,ir*.46),'#1e0f10');fil(ell(ix-ir*.3,iy-ir*.42,ir*.24,ir*.24),'#fff')});
 // kelopak tebal
 ink(sm([[x-w*.54,y+h*.10],[x-w*.38,top+1],[x+w*.05,top-3],[x+w*.44,top+2],[x+w*.58,y-h*.02]],false),near?8.5:7.5,LD,3);
 lin([[x-w*.26,bot],[x+w*.05,bot+2],[x+w*.3,bot-1]],3,LN,1,.8);
 if(L<.75)lin([[x-w*.3,top-8],[x+w*.05,top-11],[x+w*.34,top-7]],3,LN,1,.6)}
function mouth(x,y,m,talk){ // talk 0..2
 if(talk&&m!='nganga'){const h=talk==2?17:9,q=sm([[x-14,y-3],[x,y-6],[x+14,y-4],[x+9,y+h*.8],[x-1,y+h],[x-10,y+h*.7]]);fil(q,'#6d2228');clip(q,()=>fil(ell(x,y+h+2,9,6),'#d8706a'));loopInk(q,4,LD);return}
 const M={datar:[[x-12,y],[x,y+1],[x+11,y-1]],cemberut:[[x-11,y+5],[x,y-3],[x+10,y+4]],senyum:[[x-17,y-4],[x-2,y+7],[x+17,y-6]],gelombang:[[x-15,y+3],[x-7,y-4],[x,y+3],[x+7,y-4],[x+15,y+2]],kecil:[[x-6,y],[x+5,y]]}[m];
 if(M){lin(M,5.5,LD,1);if(m=='senyum')lin([[x+17,y-10],[x+20,y-5]],3.5,LD,1);return}
 if(m=='o'){shp(ell(x,y+3,8,10),'#6d2228',4,LD);return}
 const b=talk==1?.72:1,q=sm([[x-19,y-8],[x,y-13],[x+19,y-9],[x+15,y+18*b],[x,y+27*b],[x-14,y+17*b]]);fil(q,'#6d2228');clip(q,()=>{g.fillStyle='#fff7ec';g.fillRect(x-24,y-16,48,9);fil(ell(x,y+27*b,13,9),'#d8706a')});loopInk(q,4.5,LD)}
function leher(sk){
 // leher
 const nk=[[-42,86],[-46,150],[-66,230],[70,230],[44,146],[42,96]];fil(nk,sk[0]);clip(nk,()=>{fil(sm([[-60,80],[70,80],[60,132],[10,146],[-50,120]]),sk[1])});lin([[-43,92],[-47,150],[-64,226]],5,LN,3);lin([[43,104],[45,150],[66,226]],5,LN,3);
}
function faceBase(sk,f,o,irc){
 // kuping
 shp(sm([[-88,-6],[-112,-14],[-120,10],[-108,38],[-88,36]]),sk[0],5);lin([[-104,2],[-108,14],[-98,24]],3.5,sk[1],1);
 // muka
 const q=sm([[-96,-70],[-98,0],[-90,46],[-62,88],[-14,120],[22,122],[58,92],[82,52],[92,4],[94,-60],[40,-120],[-50,-120]]);
 fil(q,sk[0]);clip(q,()=>{fil(sm([[-110,20],[-92,22],[-74,70],[-20,112],[30,112],[70,80],[60,140],[-60,150],[-120,90]]),sk[1],.5);fil(sm([[-110,-130],[110,-130],[104,-34],[60,-22],[10,-34],[-40,-20],[-88,-26]]),sk[1],.55);
  soft(-44,52,34,'#e0604a',.30+(f.bl?.22:0));soft(66,52,26,'#e0604a',.28+(f.bl?.22:0));if(f.sh)for(let i=0;i<6;i++)lin([[-70+i*11,-52],[-72+i*11,-18+(i%2)*8]],3,'#6a4a78',1,.55)});
 ink(sm([[-96,-40],[-97,0],[-90,46],[-62,88],[-14,120],[22,122],[58,92],[82,52],[92,4],[93,-44]],false),5.5,LN,3);
 const [by,ba]=f.br;
 eye(-30,14,62,36,f,o,true,irc);eye(52,13,44,34,f,o,false,irc);
 const B=(x,w,s)=>{const y=-26+by;ink(sm([[x-w,y+ba*s*w*.42+4],[x-w*.1,y-6],[x+w,y-ba*s*w*.42+2]],false),11,o.hc||'#2a1a20',3)};B(-32,32,-1);B(53,22,1);
 lin([[28,42],[38,50],[27,54]],5,LN,1);
 mouth(24,84,f.m,o.talk||0);
 if(f.sw){shp(sm([[-78,-34],[-68,-10],[-78,2],[-90,-10]]),'#bfe3f2',3.5,'#5a8fa8');fil(ell(-82,-12,3,5),'#fff')}}
function hairShine(l,c,w=5){for(const p of l)lin(p,w,c,1,.7)}
function dito(o){const f=FACES[o.face]||FACES.biasa,hc='#3a2a3c',hs='#5d4660',hd='#271a2b';o.hc=hd;
 g.save();
 // tudung belakang + badan
 shp(sm([[-92,150],[-110,118],[-60,108],[60,112],[108,126],[92,164],[0,200]]),'#c98a2c',5);
 leher(SK.d);
 const bd=sm([[-70,150],[-150,186],[-206,250],[-236,350],[-250,470],[-254,640],[256,640],[252,470],[238,350],[206,246],[146,184],[72,152],[36,196],[0,206],[-40,194]]);
 fil(bd,'#eeb347');clip(bd,()=>{fil(sm([[-260,300],[-190,290],[-140,380],[-120,660],[-280,660]]),'#d3922f',.75);fil(sm([[60,170],[150,200],[210,300],[262,660],[150,660],[160,340],[110,240]]),'#d3922f',.65);fil(sm([[-70,150],[70,150],[40,214],[0,224],[-46,212]]),'#d3922f',.8);soft(-70,250,120,'#ffd981',.5)});
 ink(sm([[-70,150],[-150,186],[-206,250],[-236,350],[-250,470],[-254,640]],false),6,LN,3);ink(sm([[72,152],[146,184],[206,246],[238,350],[252,470],[256,640]],false),6,LN,3);
 lin([[-162,300],[-150,370],[-156,460]],5,LN,1);lin([[166,300],[152,370],[158,460]],5,LN,1);lin([[-190,262],[-160,280],[-138,276]],4,LN,1,.7);lin([[184,262],[160,284]],4,LN,1,.7);
 // kantong
 ink(sm([[-88,640],[-94,400],[-70,372],[70,372],[96,400],[90,640]],false),5,LN,3);
 ink(sm([[-74,150],[-44,196],[0,212],[42,196],[74,152]],false),6,LN,3);
 for(const s of[-1,1]){ink(sm([[s*26,206],[s*30,250],[s*24,296]],false),8,LN,0);ink(sm([[s*26,206],[s*30,250],[s*24,292]],false),4,'#fff3da',0)}
 g.save();g.translate(0,8);g.rotate((o.tilt||0));
 // rambut belakang
 const bk=tuft([[-100,64,.1],[-138,52,-.22],[-120,24,.2],[-134,-8,.12],[-164,-22,-.2],[-140,-46,.26],[-142,-96,.3],[-112,-130,.1],[-122,-164,-.24],[-84,-156,.3],[-34,-182,.1],[-26,-212,-.2],[4,-184,.28],[60,-176,.1],[88,-196,-.24],[88,-160,.3],[122,-118,.12],[156,-116,-.24],[130,-84,.26],[128,-34,.1],[148,-10,-.24],[116,2,.12],[94,24,.1]],.2);
 fil(bk,hc);loopInk(bk,6,LD);
 faceBase(SK.d,f,o,'#7a4426');
 // poni
 const fr=tuft([[-104,40,.1],[-116,-6,.2],[-128,-60,.2],[-100,-122,.22],[-44,-150,.2],[20,-154,.2],[76,-136,.2],[112,-84,.2],[106,-16,.12],[92,14,-.2],[86,-30,-.25],[66,-8,-.22],[50,-52,-.22],[24,-14,-.24],[4,-58,-.22],[-22,-20,-.24],[-40,-60,-.22],[-62,-16,-.22],[-76,-44,-.2],[-88,-2,-.2]],.2);
 fil(fr,hc);clip(fr,()=>{fil(sm([[-130,-40],[-60,-70],[20,-66],[110,-50],[120,20],[-120,40]]),hd,.55);soft(-20,-124,90,hs,.9)});
 loopInk(fr,5.5,LD);
 hairShine([[[-66,-104],[-34,-122],[4,-124]],[[26,-122],[54,-114],[76,-96]],[[-92,-78],[-82,-94]]],'#a98bb0',6);
 hairShine([[[-40,-60],[-30,-92],[-6,-118]],[[50,-52],[44,-88],[26,-112]],[[4,-58],[6,-84]],[[-76,-44],[-74,-78],[-58,-102]],[[86,-30],[84,-66],[68,-92]]],LD,4);
 // jambul
  g.restore();
 if(o.prop=='hp'){ // tangan megang HP
  g.save();g.translate(150,300);g.rotate(.16);shp(sm([[-60,170],[-58,70],[-40,30],[40,26],[66,80],[78,180]]),'#eeb347',6);lin([[-56,92],[0,104],[64,92]],5,LN,1);lin([[-54,112],[4,124],[68,110]],5,LN,1);
  const h=sm([[-38,60],[-50,20],[-44,-16],[-10,-30],[36,-22],[50,14],[42,56],[0,72]]);shp(h,SK.d[0],5.5);
  const ph=[[-50,-128],[34,-136],[44,-134],[50,-124],[60,8],[54,18],[-34,26],[-44,18],[-58,-116]];shp(ph,'#40405a',5.5,LD);fil([[-42,-116],[-6,-119],[-3,-78],[-39,-75]],'#5d5d7c');fil(ell(-29,-104,8,8),'#1d1d2c');fil(ell(-26,-86,7,7),'#1d1d2c');lin([[20,-120],[36,-40],[40,0]],5,'#7d7da0',1,.7);
  for(let i=0;i<4;i++){const y=-22+i*19;shp(sm([[64,y-8],[30,y-9],[18,y],[28,y+9],[64,y+9]]),SK.d[0],4.5)}
  shp(sm([[-62,20],[-74,-20],[-62,-54],[-48,-56],[-42,-20],[-36,16]]),SK.d[0],5);g.restore()}
 g.restore()}
function rara(o){const f=FACES[o.face]||FACES.biasa,hc='#8a4a2c',hs='#b36a3e',hd='#5e2d1e';o.hc=hd;
 g.save();g.scale(-1,1);
 // rambut panjang belakang
 const lg=tuft([[-96,60,.1],[-128,110,.14],[-118,180,.14],[-134,250,.18],[-96,262,.2],[-70,238,.1],[60,240,.1],[92,262,.2],[126,244,.16],[108,176,.14],[120,100,.12],[98,30,.1]],.12);fil(lg,hd);loopInk(lg,6,LD);
 leher(SK.r);
 const bd=sm([[-66,152],[-140,184],[-192,246],[-220,350],[-234,470],[-240,640],[240,640],[234,470],[220,350],[190,244],[134,184],[66,152],[30,200],[0,208],[-34,200]]);
 fil(bd,'#4f7a70');clip(bd,()=>{fil(sm([[-240,300],[-180,290],[-130,380],[-110,660],[-260,660]]),'#386058',.75);fil(sm([[60,170],[140,200],[200,300],[250,660],[140,660],[150,340],[104,240]]),'#386058',.7);soft(-60,260,120,'#7aa695',.55);
  // kaos dalam
  const t=sm([[-52,140],[52,140],[34,250],[40,660],[-40,660],[-34,250]]);fil(t,'#fbf1e2');fil(sm([[-50,140],[50,140],[34,214],[0,224],[-34,214]]),'#e0cdbb',.9);
  for(let i=0;i<5;i++){lin([[-36,262+i*44],[0,268+i*44],[38,262+i*44]],7,'#e3875f',0,.85)}});
 ink(sm([[-66,152],[-140,184],[-192,246],[-220,350],[-234,470],[-240,640]],false),6,LN,3);ink(sm([[66,152],[134,184],[190,244],[220,350],[234,470],[240,640]],false),6,LN,3);
 ink(sm([[-62,152],[-42,214],[-34,300],[-46,640]],false),6,LN,3);ink(sm([[62,152],[42,214],[36,300],[46,640]],false),6,LN,3);
 lin([[-150,300],[-138,370],[-146,460]],5,LN,1);lin([[152,300],[138,370],[146,460]],5,LN,1);
 lin([[-40,196],[0,222],[40,196]],5,LN,1);
 if(o.prop=='bantal'){const p=sm([[-150,330],[-120,300],[0,316],[126,298],[156,330],[146,470],[-146,470]]);shp(p,'#f2937a',6);clip(p,()=>{fil(sm([[-160,420],[160,410],[170,500],[-170,500]]),'#d9705c',.6);for(let i=0;i<9;i++)fil(ell(-116+i*30,356+(i%2)*50,8,8),'#fff0dc',.9)});
  shp(sm([[-196,360],[-150,346],[-96,372],[-88,404],[-120,420],[-190,416]]),'#4f7a70',6);shp(sm([[-104,376],[-70,372],[-48,390],[-56,414],[-100,416]]),SK.r[0],5);lin([[-62,388],[-78,392]],3.5,LN,1);lin([[-62,402],[-80,402]],3.5,LN,1)}
 g.save();g.translate(0,8);g.rotate(o.tilt||0);
 // cepol
 const bn=tuft([[-34,-150],[-66,-180],[-54,-222],[-10,-240],[34,-222],[46,-182],[18,-150]],.26);fil(bn,hc);clip(bn,()=>soft(-20,-214,44,hs,.9));loopInk(bn,6,LD);lin([[-40,-176],[-8,-206],[26,-196]],4,LD,1);lin([[-20,-166],[6,-182],[30,-176]],4,LD,1);
 ink(sm([[-34,-150],[-8,-142],[20,-150]],false),13,'#e3875f',3);
 const bk=tuft([[-100,40,.08],[-122,-10,.14],[-126,-70,.16],[-96,-126,.18],[-40,-156,.14],[30,-156,.16],[88,-128,.18],[118,-72,.16],[112,0,.1],[94,30,.1]],.14);fil(bk,hc);loopInk(bk,6,LD);
 faceBase(SK.r,f,o,'#4f7046');
 const fr=tuft([[-98,96,.16],[-124,40,.14],[-126,-20,.14],[-116,-86,.18],[-70,-134,.16],[0,-148,.16],[66,-134,.18],[112,-80,.14],[116,-10,.12],[108,54,.2],[96,40,-.06],[94,-20,-.18],[70,-62,-.2],[30,-88,.18],[-4,-36,-.2],[-30,-70,-.1],[-58,-24,-.2],[-78,-52,-.1],[-86,0,-.04],[-92,50,.05]],.16);
 fil(fr,hc);clip(fr,()=>{fil(sm([[-130,-10],[-70,-60],[0,-60],[60,-80],[120,-40],[120,60],[-130,100]]),hd,.42);soft(-10,-118,90,hs,.95)});loopInk(fr,5.5,LD);
 hairShine([[[-74,-96],[-40,-116],[0,-118]],[[34,-114],[64,-102],[84,-80]]],'#e8a878',6);
 hairShine([[[30,-88],[4,-112],[-30,-124]],[[-30,-70],[-36,-98]],[[-78,-52],[-74,-86],[-58,-108]],[[70,-62],[52,-92]]],LD,4);
 // kacamata
 for(const [x,w] of[[-30,43],[54,34]]){const q=ell(x,16,w,38);fil(q,'#fff',.13);loopInk(q,4.5,'#46323a');lin([[x-w*.5,-2],[x-w*.2,-12]],4,'#fff',1,.9)}
 lin([[13,12],[17,8],[21,12]],4.5,'#46323a',0);lin([[-73,12],[-96,6]],4.5,'#46323a',0);
 g.restore();g.restore()}
// ------------------------------------------------------------ kucing "Senin"
const CT={w:'#fff6e6',o:'#f0a04b',od:'#cf7a2f',s:'#e8d3bd',p:'#f3a08f'};
function catFace(x,y,o){ // muka depan
 const hd=sm([[x-62,y+8],[x-60,y-30],[x-66,y-74],[x-52,y-78],[x-26,y-50],[x+22,y-50],[x+50,y-78],[x+64,y-74],[x+60,y-28],[x+64,y+8],[x+44,y+38],[x,y+46],[x-44,y+38]],true,6);
 fil(hd,CT.w);clip(hd,()=>{fil(sm([[x-80,y-90],[x-12,y-90],[x-8,y-22],[x-30,y+4],[x-72,y+18]]),CT.o);fil(sm([[x+26,y-90],[x+90,y-90],[x+80,y+4],[x+46,y-4],[x+22,y-30]]),'#6b5560');fil(sm([[x-60,y+30],[x,y+38],[x+60,y+30],[x+40,y+60],[x-40,y+60]]),CT.s,.8);for(let i=0;i<3;i++)lin([[x-36+i*13,y-54],[x-34+i*12,y-34]],5,CT.od,1)});
 fil(sm([[x-59,y-66],[x-52,y-68],[x-38,y-50],[x-54,y-42]]),CT.p);fil(sm([[x+50,y-68],[x+58,y-66],[x+54,y-42],[x+36,y-50]]),CT.p);loopInk(hd,5.5,LD);
 const E=o.eyes||'merem';
 for(const s of[-1,1]){const ex=x+s*27,ey=y-4;const op=E=='dua'||E=='lebar'||(E=='satu'&&s==1);
  if(!op)lin([[ex-13,ey-1],[ex,ey+6],[ex+13,ey-1]],5.5,LD,1);
  else{const big=E=='lebar'?1.25:1;if(o.glow)soft(ex,ey,46,'#ffe36b',.8);shp(ell(ex,ey,14*big,13*big),o.glow?'#fff27a':'#f4d54a',4.5,LD);fil(ell(ex,ey,(E=='lebar'?8:3.6),10.5*big),'#241318');fil(ell(ex-4,ey-5,3,3),'#fff')}}
 fil(sm([[x-6,y+14],[x+6,y+14],[x,y+21]]),'#e0705f');
 if(o.ngomong){const q=sm([[x-13,y+24],[x+13,y+24],[x+7,y+40],[x-7,y+40]]);shp(q,'#7c2a2c',4,LD)}else{lin([[x-14,y+25],[x-6,y+30],[x,y+22],[x+6,y+30],[x+14,y+25]],4,LD,1)}
 for(const s of[-1,1])for(let i=0;i<2;i++)lin([[x+s*42,y+16+i*9],[x+s*84,y+10+i*15]],2.6,LN,2,.8)}
function collar(x,y,w){ink(sm([[x-w,y-6],[x,y+8],[x+w,y-6]],false),11,'#3f79a8',0);shp(ell(x,y+17,9,9),'#f6c945',4,LD);lin([[x-5,y+18],[x+5,y+18]],3,LD,0)}
function cat(o){const P=o.pose||'loaf';g.save();if(o.flip)g.scale(-1,1);
 if(P=='loaf'){ // tidur melingkar
  const b=sm([[-120,58],[-132,10],[-96,-46],[-20,-72],[64,-62],[124,-14],[134,40],[112,66],[0,74]]);fil(b,CT.w);clip(b,()=>{fil(sm([[0,-90],[90,-80],[150,-10],[140,80],[70,30],[20,-20]]),CT.o);for(let i=0;i<4;i++)lin([[42+i*24,-66+i*11],[48+i*22,-36+i*13]],7,CT.od,1);fil(sm([[-140,50],[140,50],[140,90],[-140,90]]),CT.s,.8);fil(sm([[-40,-80],[-6,-80],[0,-40],[-30,-30]]),'#6b5560')});loopInk(b,5.5,LD);
  const t=sm([[128,20],[150,48],[120,78],[40,84],[-10,76],[-6,60],[40,62],[96,56],[108,36]]);shp(t,CT.o,5.5,LD);for(let i=0;i<3;i++)lin([[30+i*30,62-i*2],[34+i*30,82-i*2]],7,CT.od,1);fil(ell(-2,68,11,8),CT.w);
  catFace(-66,16+(o.br||0),o)}
 if(P=='duduk'){
  const t=sm([[60,96],[116,84],[132,40],[112,6],[128,-6],[156,30],[154,84],[116,118],[64,122]]);shp(t,CT.o,5.5,LD);
  const b=sm([[-50,-40],[-72,30],[-84,96],[-70,124],[70,124],[84,96],[70,26],[48,-40]]);fil(b,CT.w);clip(b,()=>{fil(sm([[30,-50],[90,0],[100,130],[56,120],[44,40]]),CT.o);fil(sm([[-100,0],[-60,0],[-54,70],[-90,110]]),'#6b5560');fil(sm([[-60,-50],[60,-50],[40,-6],[-40,-6]]),CT.s,.9)});loopInk(b,5.5,LD);
  lin([[-26,124],[-24,70],[-30,40]],4.5,LD,1);lin([[26,124],[24,70],[30,40]],4.5,LD,1);for(const s of[-1,1]){shp(sm([[s*46,126],[s*44,108],[s*24,104],[s*8,112],[s*8,128]]),CT.w,4.5,LD);lin([[s*32,114],[s*32,124]],3,LD,1);lin([[s*21,114],[s*21,124]],3,LD,1)}
  collar(0,-34,42);catFace(0,-80,o)}
 if(P=='jalan'){ // samping, hadap kanan; ph fase kaki
  const ph=o.ph||0,L=(x,a,c)=>{const s=Math.sin(a)*24,l=Math.max(0,Math.cos(a))*12,q=sm([[x-15,10],[x-13+s*.5,48],[x-15+s,84-l],[x+s+18,86-l],[x+s+19,76-l],[x+13+s*.5,46],[x+16,10]]);shp(q,c,5,LD)};
  const sw=Math.sin(ph)*14;const t=sm([[-104,-22],[-140,-44],[-152,-92+sw],[-134,-128+sw],[-118,-122+sw],[-130,-88+sw],[-118,-58],[-92,-46]]);
  L(-72,ph+Math.PI,CT.s);L(74,ph,CT.s);shp(t,CT.o,5.5,LD);for(let i=0;i<3;i++)lin([[-150+i*4,-90+i*24+sw*.7],[-128+i*4,-88+i*22+sw*.7]],6,CT.od,1);
  const b=sm([[-108,-20],[-96,-52],[-30,-60],[50,-56],[104,-44],[112,0],[84,26],[0,32],[-86,28]]);fil(b,CT.w);clip(b,()=>{fil(sm([[-120,-70],[-20,-70],[-10,-20],[-60,4],[-120,10]]),CT.o);fil(sm([[36,-70],[90,-70],[84,-30],[50,-26]]),'#6b5560');for(let i=0;i<4;i++)lin([[-88+i*20,-60],[-84+i*20,-34]],7,CT.od,1);fil(sm([[-120,14],[120,8],[120,50],[-120,50]]),CT.s,.8)});loopInk(b,5.5,LD);
  L(-60,ph,CT.w);L(88,ph+Math.PI,CT.w);
  if(o.nengok){catFace(128,-66,o)}
  else{const h=sm([[82,-52],[84,-96],[92,-132],[108,-132],[122,-104],[146,-102],[170,-74],[176,-54],[160,-36],[120,-26],[92,-32]]);fil(h,CT.w);clip(h,()=>fil(sm([[70,-140],[126,-140],[132,-90],[112,-70],[76,-60]]),CT.o));loopInk(h,5.5,LD);lin([[138,-78],[146,-74],[154,-78]],5.5,LD,1);fil(ell(174,-62,5,4),'#e0705f');lin([[172,-54],[160,-46],[150,-48]],4,LD,1);lin([[150,-56],[196,-50]],2.5,LN,2);lin([[150,-60],[194,-64]],2.5,LN,2);
   if(o.hp){g.save();g.translate(182,-44);g.rotate(.2);shp([[-10,-36],[22,-36],[24,34],[-10,34]],'#40405a',5,LD);fil(ell(2,-24,5,5),'#1d1d2c');g.restore()}}
  ink(sm([[90,-30],[100,-14],[114,-8]],false),10,'#3f79a8',0);shp(ell(110,2,8,8),'#f6c945',4,LD)}
 g.restore()}
// kecil, badan penuh, dari samping, buat jalan malam
function mini(w,o){const D=w=='d',sk=SK[w],ph=o.ph||0,mv=o.mv?1:0,bob=mv*Math.abs(Math.sin(ph))*5;g.save();g.translate(0,-bob);
 const leg=(a,c)=>{const s=Math.sin(a)*26*mv,q=[[-12,-60],[-12+s*.6,-26],[-12+s,0]];ink(sm(q.map(([x,y])=>[x+10,y+bob]),false),27,LD,0);ink(sm(q.map(([x,y])=>[x+10,y+bob]),false),18,c,0);shp(sm([[s-16,2+bob],[s-14,-13+bob],[s+4,-13+bob],[s+24,-3+bob],[s+24,4+bob]]),D?'#e8604c':'#fbf1e2',4.5,LD)};
 leg(ph+Math.PI,D?'#465070':'#6b5560');leg(ph,D?'#566186':'#7d6470');
 const b=sm([[-34,-52],[-40,-120],[-24,-152],[22,-152],[36,-116],[32,-52]]);shp(b,D?'#eeb347':'#4f7a70',5.5);
 const s=Math.sin(ph+Math.PI)*22*mv,ar=sm([[-4,-138],[-6+s*.4,-108],[4+s+(mv?0:6),-78]],false);ink(ar,27,LN,0);ink(ar,18,D?'#d3922f':'#386058',0);shp(ell(6+s+(mv?0:6),-72,10,10),sk[0],4.5);
 g.translate(2,-196);g.scale(.44,.44);
 const f=FACES[o.face||'takut'];const oo={blink:o.blink,look:[.8,0],hc:'#2a1a20'};
 if(D){const bk=tuft([[-104,58],[-146,-22],[-132,-52],[-150,-88],[-116,-146],[-54,-184],[18,-194],[86,-170],[128,-116],[136,-48],[92,20]],.24);fil(bk,'#3a2a3c');loopInk(bk,11,LD);faceBase(sk,f,oo,'#7a4426');const fr=tuft([[-104,40,.1],[-128,-60,.2],[-44,-150,.2],[76,-136,.2],[106,-16,.12],[86,-30,-.25],[66,-8,-.22],[50,-52,-.22],[24,-14,-.24],[-22,-20,-.24],[-62,-16,-.22],[-88,-2,-.2]],.2);fil(fr,'#3a2a3c');loopInk(fr,9,LD)}
 else{const bn=ell(-20,-190,48,42);shp(bn,'#8a4a2c',11,LD);const bk=tuft([[-100,90],[-140,20],[-126,-90],[-40,-156],[60,-150],[118,-72],[100,40]],.14);fil(bk,'#8a4a2c');loopInk(bk,11,LD);faceBase(sk,f,oo,'#4f7046');const fr=tuft([[-98,96,.16],[-126,-20,.14],[-70,-134,.16],[66,-134,.18],[116,-10,.12],[94,-20,-.18],[30,-88,.18],[-4,-36,-.2],[-58,-24,-.2],[-86,0,-.04]],.16);fil(fr,'#8a4a2c');loopInk(fr,9,LD);for(const[x,q]of[[-30,43],[54,34]])loopInk(ell(x,16,q,38),8,'#46323a')}
 g.restore()}
// ------------------------------------------------------------ latar
function fotoIsi(x,y,s){ // kakek muda + kucing yang sama
 g.save();g.translate(x,y);g.scale(s,s);fil([[-100,-120],[100,-120],[100,120],[-100,120]],'#e9cfa0');fil([[-100,40],[100,34],[100,120],[-100,120]],'#c9a06c');fil([[-90,-110],[-30,-110],[-30,-30],[-90,-30]],'#f7e6c2',.8);
 shp(sm([[-70,130],[-66,40],[-34,12],[34,12],[66,40],[72,130]]),'#a5764a',5,'#5b3a24');fil(sm([[-20,14],[20,14],[8,60],[-8,60]]),'#f3e3c4');
 shp(sm([[-34,-24],[-32,8],[-14,30],[14,30],[32,8],[34,-24],[0,-60]]),'#d3a077',5,'#5b3a24');const h=tuft([[-38,-14],[-46,-50],[-20,-76],[20,-78],[46,-52],[38,-12],[28,-40],[-6,-46],[-28,-36]],.18);fil(h,'#5b3a24');
 lin([[-20,-14],[-13,-18],[-6,-14]],4,'#4a2c1c',1);lin([[8,-14],[15,-18],[22,-14]],4,'#4a2c1c',1);lin([[-13,8],[0,15],[14,7]],4,'#4a2c1c',1);
 g.save();g.translate(6,84);g.scale(.5,.5);cat({pose:'loaf',eyes:'dua'});g.restore();g.globalAlpha=.25;g.globalCompositeOperation='multiply';g.fillStyle='#d9a55c';g.fillRect(-104,-124,208,248);g.restore()}
function jam(x,y,r,mati){shp(ell(x,y,r,r),'#b5653c',6,LN);shp(ell(x,y,r*.8,r*.8),WH,4,LN);for(let i=0;i<12;i++){const a=i/12*TAU;fil(ell(x+Math.cos(a)*r*.64,y+Math.sin(a)*r*.64,i%3?2.4:4.4,i%3?2.4:4.4),LN)}const H=(a,l,w)=>ink([[x,y],[x+Math.sin(a)*l*.5,y-Math.cos(a)*l*.5],[x+Math.sin(a)*l,y-Math.cos(a)*l]],w,LD,0);H((mati?2:1.52)/12*TAU,r*.42,8);H((mati?0:31)/60*TAU,r*.62,5.5);fil(ell(x,y,5,5),'#e8604c')}
function hujanJendela(x,y,w,h,pagi){g.save();const q=[[x,y],[x+w,y-6],[x+w+4,y+h],[x-3,y+h+4]];trace(wob(q));g.clip();const m=g.createLinearGradient(0,y,0,y+h);if(pagi){m.addColorStop(0,'#a8dcee');m.addColorStop(1,'#fdf0c8')}else{m.addColorStop(0,'#2a3158');m.addColorStop(1,'#54608a')}g.fillStyle=m;g.fillRect(x-10,y-10,w+20,h+20);
 if(pagi){fil(ell(x+w*.72,y+h*.3,34,34),'#fff6c4');fil(tuft([[x-20,y+h+20],[x-10,y+h*.7],[x+w*.3,y+h*.55],[x+w*.6,y+h*.72],[x+w*.8,y+h*.62],[x+w+20,y+h*.8],[x+w+20,y+h+20]],.2),'#8cba78')}
 else{fil(tuft([[x-20,y+h+20],[x-10,y+h*.5],[x+w*.35,y+h*.3],[x+w*.62,y+h*.55],[x+w*.9,y+h*.42],[x+w+20,y+h*.6],[x+w+20,y+h+20]],.22),'#1f2546');for(let i=0;i<26;i++){const a=x+rnd(i+seedB*7)*w,b=y+rnd(i*3+seedB*5)*h;lin([[a,b],[a-7,b+34]],2.6,'#b9c8ea',1,.65)}}
 g.restore();loopInk(q,9,LF);ink([[x+w/2,y-3],[x+w/2+2,y+h+2]],8,LF,0);ink([[x,y+h*.48],[x+w,y+h*.47]],8,LF,0);sket([[x-22,y+h+10],[x+w/2,y+h+6],[x+w+24,y+h+8]],9,LF)}
function sofa(o={}){const C='#fbe4ae',S='#f3c988',S2='#e9ae6c';
 const bk=sm([[300,640],[292,430],[318,316],[400,270],[800,248],[1200,262],[1296,312],[1316,430],[1306,640]]);fil(bk,C);clip(bk,()=>{fil(sm([[280,470],[800,440],[1330,470],[1330,680],[280,680]]),S,.8);soft(620,310,260,'#fff4d2',.9);soft(1080,330,200,'#fff4d2',.6)});sket(sm([[300,640],[292,430],[318,316],[400,270],[800,248],[1200,262],[1296,312],[1316,430],[1306,640]],false),6);
 lin([[800,262],[794,360],[804,470]],5,LF,1);lin([[372,330],[420,308],[520,296]],3.5,LFs,1);lin([[900,284],[1040,284],[1160,300]],3.5,LFs,1);for(const x of[560,1040])for(const y of[372]){fil(ell(x,y,8,7),S2);lin([[x-26,y+12],[x,y],[x+24,y+14]],3.5,LF,1)}
 const st=sm([[300,590],[420,556],[800,548],[1190,556],[1312,592],[1320,700],[1290,760],[310,760],[286,700]]);fil(st,C);clip(st,()=>{fil([[270,650],[1340,640],[1340,780],[270,780]],S,.85);fil([[270,712],[1340,708],[1340,780],[270,780]],S2,.6)});sket(sm([[330,582],[420,556],[800,548],[1190,556],[1290,584]],false),5.5);sket(sm([[318,646],[560,658],[800,650],[1060,658],[1300,644]],false),5);lin([[804,552],[798,600],[803,650]],5,LF,1);sket([[310,760],[800,766],[1290,760]],6);
 for(const s of[0,1]){g.save();if(s){g.translate(1608,0);g.scale(-1,1)}const a=sm([[214,770],[204,560],[226,494],[290,474],[344,500],[356,566],[350,770]]);fil(a,C);clip(a,()=>{fil(sm([[300,470],[370,520],[370,780],[300,780],[316,600]]),S,.9);fil([[190,700],[370,700],[370,790],[190,790]],S2,.5)});sket(sm([[214,770],[204,560],[226,494],[290,474],[344,500],[356,566],[350,770]],false),6);lin([[238,560],[262,520],[306,520],[322,560],[306,596],[268,592],[260,564]],4.5,LF,1);ink([[222,770],[226,806]],20,LF,0);g.restore()}
 if(o.lakban){for(const[x,y,r]of[[520,350,.4],[1010,420,-.5],[720,610,.2],[1120,300,.9],[430,470,-.2]]){g.save();g.translate(x,y);g.rotate(r);shp([[-64,-17],[62,-19],[66,17],[-62,19]],'#b9b4bd',4,'#6d6470');lin([[-50,-6],[48,-8]],3,'#e4e0e6',1);g.restore()}}}
function ruang(o={}){const pagi=o.pagi;
 g.fillStyle=pagi?'#fdf0d4':'#f6e3c6';g.fillRect(0,0,1600,900);soft(800,120,900,'#fffaf0',.9);
 for(let i=0;i<14;i++){const x=60+i*116;lin([[x,-10],[x+3,300],[x,640]],3,'#e3c39a',0,.45)}
 // lantai
 fil([[-10,716],[1610,706],[1610,910],[-10,910]],'#d99a63');for(let i=0;i<4;i++)lin([[-10,752+i*44],[800,744+i*46],[1610,748+i*44]],3.5,'#b06a3e',0,.6);for(let i=0;i<16;i++){const y=752+(i%4)*44;lin([[rnd(i)*1600,y],[rnd(i)*1600-6,y+42]],3.5,'#b06a3e',0,.6)}
 fil([[-10,694],[1610,684],[1610,716],[-10,726]],'#fbead0');sket([[-10,694],[800,690],[1610,684]],5);sket([[-10,724],[800,720],[1610,714]],5);
 hujanJendela(70,130,250,300,pagi);
 // gorden
 for(const s of[0,1]){const x=s?330:30,q=sm([[x-34,84],[x+44,84],[x+34+(s?-14:14),240],[x+40,470],[x-36,474],[x-28,250]]);shp(q,'#e3875f',5.5);lin([[x-8,100],[x-4,260],[x-10,460]],4.5,LF,1);lin([[x+18,100],[x+14,260],[x+20,460]],4.5,LF,1)}
 ink([[-10,82],[190,78],[400,84]],13,LF,0);
 // foto kakek
 g.save();g.translate(1452,250);g.rotate(o.miring?.09:.02);shp([[-88,-106],[88,-106],[88,106],[-88,106]],'#8a4a2c',6,LN);fotoIsi(0,0,.74);loopInk([[-74,-89],[74,-89],[74,89],[-74,89]],4,LN);lin([[-50,-70],[-20,-84]],5,'#fff',1,.8);g.restore();
 if(!o.judul){jam(800,130,62,o.jamMati);
 // rak + buku
 sket([[1010,170],[1160,166],[1300,170]],10);let bx=1026;['#e8604c','#4f7a70','#f0a04b','#6b5560','#3f79a8','#fbe4ae','#e3875f'].forEach((c,i)=>{const w=22+rnd(i)*14,h=62+rnd(i+9)*32;shp([[bx,166-h],[bx+w,166-h],[bx+w,165],[bx,165]],c,4);bx+=w+2});shp(sm([[1226,166],[1220,130],[1262,130],[1256,166]]),'#e3875f',4.5);for(let i=0;i<5;i++){const a=-1.2+i*.6;shp(sm([[1240,130],[1240+Math.sin(a)*30-8,100-Math.cos(a)*14],[1240+Math.sin(a)*46,86-Math.cos(a)*20],[1240+Math.sin(a)*30+10,106]]),'#7aa65c',4)}}
 // karpet
 const k=ell(800,836,560,74,0,40);fil(k,'#e8604c',.85);loopInk(k,5,LN);loopInk(ell(800,834,500,58,0,40),4,'#ffd9a0');
 sofa(o);
 // tanaman kiri & lampu kanan
 for(let i=0;i<7;i++){const a=-1.3+i*.43,L=150+rnd(i)*60,x=110+Math.sin(a)*L,y=640-Math.cos(a)*L;shp(sm([[110,650],[110+Math.sin(a-.16)*L*.6,640-Math.cos(a-.16)*L*.6],[x,y],[110+Math.sin(a+.16)*L*.6,640-Math.cos(a+.16)*L*.6]]),i%2?'#6f9a58':'#8cba6a',5,'#3e5a34');lin([[110,645],[(110+x)/2,(640+y)/2],[x,y]],3,'#3e5a34',1,.8)}
 shp(sm([[56,650],[166,650],[150,790],[72,790]],true,5),'#f7efe0',5.5);lin([[64,684],[110,692],[160,684]],5,'#e3875f',0);
 ink([[1500,470],[1504,640],[1500,800]],10,LN,0);shp(ell(1500,802,58,13),'#8a4a2c',5);const lp=[[1450,470],[1550,470],[1524,384],[1476,384]];shp(lp,o.mati?'#c9b08a':'#ffe08a',6);if(!o.mati)soft(1500,440,330,'#ffd36b',.45)}
function jejak(){for(let i=0;i<8;i++){const x=470+i*92,y=830+(i%2)*26-i*3;g.save();g.translate(x,y);g.rotate(1.4);fil(ell(0,0,13,11),'#6f8fb8',.95);for(let k=0;k<3;k++)fil(ell(-12+k*12,-17,5,6),'#6f8fb8',.95);fil(ell(-3,-3,4,3),'#dcebfa');g.restore()}}
function kalung(x,y){g.save();g.translate(x,y);loopInk(ell(0,0,46,18),11,'#3f79a8');shp(ell(16,24,13,13),'#f6c945',4.5,LD);lin([[10,24],[22,24]],3,LD,0);shp([[-32,14],[-4,14],[-4,34],[-32,34]],'#fffaf0',4,LD);lin([[-27,24],[-10,24]],4,LD,0);g.restore()}
function pintu(o={}){g.fillStyle='#4a4468';g.fillRect(0,0,1600,900);soft(800,200,760,'#6c6590',.9);for(let i=0;i<14;i++)lin([[40+i*116,-10],[44+i*116,700]],3,'#38335a',0,.6);
 fil([[-10,716],[1610,712],[1610,910],[-10,910]],'#6b4a58');for(let i=0;i<4;i++)lin([[-10,752+i*44],[800,746+i*46],[1610,748+i*44]],3.5,'#40283a',0,.7);
 const op=o.buka||0;shp([[540,96],[1060,92],[1066,722],[534,722]],'#8a5a50',7,LD);const q=[[580,134],[1022,130],[1026,722],[576,722]];fil(q,op?'#202a50':'#c98a5c');
 if(op){clip(q,()=>{const m=g.createLinearGradient(0,130,0,720);m.addColorStop(0,'#26305c');m.addColorStop(1,'#6a78a8');g.fillStyle=m;g.fillRect(560,120,500,620);fil(ell(900,240,46,46),'#fdf3c8');soft(900,240,190,'#fdf3c8',.5);fil(tuft([[560,740],[570,520],[660,440],[760,500],[860,420],[960,510],[1040,470],[1040,740]],.22),'#1a2144');fil([[660,740],[760,560],[850,560],[980,740]],'#8791b8')});fil(sm([[420,900],[620,722],[1000,722],[1200,900]]),'#a9b4dc',.35);shp([[430,110],[580,134],[576,722],[424,770]],'#b0744a',6,LD);fil(ell(456,450,11,13),'#f6c945')}
 else{for(const[a,b,c,d]of[[620,176,785,390],[818,176,984,390],[620,430,785,680],[818,430,984,680]]){shp([[a,b],[c,b],[c,d],[a,d]],'#b8764a',5,LN);lin([[a+14,d-14],[a+14,b+14],[c-14,b+14]],4,'#e0a877',1)}shp(ell(990,440,17,20),'#f6c945',5,LD)}
 loopInk(q,6,LD);
 shp(sm([[1150,560],[1200,540],[1330,540],[1380,560],[1370,720],[1160,720]]),'#7a4a3c',6,LD);for(let i=0;i<3;i++)lin([[1170,590+i*40],[1360,588+i*40]],4,LD,0,.7);const py=sm([[1250,545],[1222,420],[1232,370],[1256,330],[1282,370],[1292,420],[1264,545]]);shp(py,'#e8604c',5.5,LD);lin([[1256,336],[1250,430],[1255,540]],4.5,LD,1);lin([[1262,340],[1276,430],[1262,536]],4,LD,1,.7);ink(sm([[1256,330],[1256,300],[1282,296],[1286,316]],false),9,LD,0);
 shp(sm([[640,744],[970,740],[1010,792],[606,796]],true,4),'#7aa695',5,LD);
 g.save();g.globalCompositeOperation='multiply';g.fillStyle=op?'#b7b8e0':'#8f8cc4';g.fillRect(0,0,1600,900);g.restore()}
function rumah(x,o={}){ // rumah dari luar
 g.save();g.translate(x,0);const wl=[[-300,640],[-300,330],[300,330],[300,640]];shp(wl,'#e9cfae',6,LD);fil([[-300,560],[300,560],[300,640],[-300,640]],'#c98a63');const rf=[[-370,344],[-210,170],[210,170],[370,344]];shp(rf,'#b5533c',7,LD);clip(rf,()=>{for(let r=0;r<4;r++)for(let i=0;i<9;i++){const y=196+r*38,w=260+r*42;ink(sm([[-w+i*w*.23,y],[-w+(i+.5)*w*.23,y+18],[-w+(i+1)*w*.23,y]],false),4,LD,1,.8)}});loopInk(rf,7,LD);
 const wn=[[-220,390],[-40,390],[-40,530],[-220,530]];shp(wn,o.gelap?'#3a4068':'#ffe08a',7,LD);ink([[-130,390],[-130,530]],6,LD,0);ink([[-220,460],[-40,460]],6,LD,0);shp([[80,400],[210,400],[210,640],[80,640]],o.pintu?'#2a2340':'#8a4a2c',7,LD);if(!o.pintu)fil(ell(190,524,7,8),'#f6c945');
 if(o.tumbang){g.save();g.translate(-130,330);g.rotate(-.34+(o.jt||0));shp(sm([[-520,60],[-300,30],[60,-14],[220,-20],[224,14],[60,28],[-300,96],[-520,150]]),'#6d4636',7,LD);for(let i=0;i<6;i++)lin([[-440+i*100,70-i*13],[-380+i*100,60-i*13]],5,LD,1);for(const[a,b,r]of[[250,-40,120],[340,30,110],[190,60,100],[300,-110,90],[400,-50,84]]){const q=tuft(Array.from({length:9},(_,i)=>{const t=i/9*TAU;return[a+Math.cos(t)*r*(.9+.2*rnd(i+a)),b+Math.sin(t)*r*.8*(.9+.2*rnd(i+b))]}),.22);fil(q,'#4f7a4a');loopInk(q,6,LD);soft(a-20,b-30,r*.7,'#8cba6a',.6)}g.restore();
  for(let i=0;i<12;i++){const a=-330+rnd(i+3)*420,b=300+rnd(i+8)*330;g.save();g.translate(a,b);g.rotate(rnd(i)*6);shp([[-22,-12],[20,-14],[24,10],[-18,14]],'#b5533c',4.5,LD);g.restore()}}
 else if(o.pohon){shp(sm([[-560,650],[-540,420],[-560,200],[-500,200],[-486,420],[-460,650]]),'#6d4636',7,LD);for(const[a,b,r]of[[-600,120,130],[-480,60,140],[-400,150,110],[-520,190,120]]){const q=tuft(Array.from({length:9},(_,i)=>{const t=i/9*TAU;return[a+Math.cos(t)*r*(.9+.2*rnd(i+a)),b+Math.sin(t)*r*.8*(.9+.2*rnd(i+b))]}),.22);fil(q,'#4f7a4a');loopInk(q,6,LD);soft(a-20,b-30,r*.7,'#8cba6a',.6)}}
 g.restore()}
function langitMalam(){const m=g.createLinearGradient(0,0,0,700);m.addColorStop(0,'#2b2f5c');m.addColorStop(.6,'#5a5f94');m.addColorStop(1,'#8f87ae');g.fillStyle=m;g.fillRect(0,0,1600,900);for(let i=0;i<40;i++)fil(ell(rnd(i)*1600,rnd(i+50)*330,2+rnd(i+3)*2.4,2+rnd(i+3)*2.4,0,8),'#fdf3c8',.5+.5*rnd(i+seedB));fil(ell(1310,150,64,64),'#fdf3c8');soft(1310,150,260,'#fdf3c8',.45);fil(ell(1290,140,11,9),'#e8d9a0');fil(ell(1330,172,15,12),'#e8d9a0')}
function malamKelabu(a=.62){g.save();g.globalCompositeOperation='multiply';g.globalAlpha=a;g.fillStyle='#6f76b8';g.fillRect(0,0,1600,900);g.restore()}
// jalan komplek panjang (lebar 3600), dipakai pas ngikutin kucing
function jalan(){const c=g;g.fillStyle='#8a86ae';g.fillRect(0,560,3700,340);
 for(let i=0;i<9;i++){const x=i*420,col=['#e9cfae','#f0b48a','#cfd3b0','#e8c0b0'][i%4],w=300,h=190+rnd(i)*90;shp([[x+30,600],[x+30,600-h],[x+30+w,600-h],[x+30+w,600]],col,5.5,LD);shp([[x,606-h],[x+80,520-h],[x+w-20,520-h],[x+w+60,606-h]],['#b5533c','#6b5560','#4f7a70'][i%3],6,LD);const lit=rnd(i+4)>.55;shp([[x+70,640-h],[x+150,640-h],[x+150,710-h],[x+70,710-h]],lit?'#ffe08a':'#3a4068',5,LD);ink([[x+110,640-h],[x+110,710-h]],4,LD,0);if(lit)soft(x+110,675-h,120,'#ffd36b',.5);shp([[x+210,600],[x+210,650-h],[x+280,650-h],[x+280,600]],'#8a4a2c',5,LD)}
 for(let i=0;i<30;i++){const x=i*126;fil([[x,560],[x+120,560],[x+120,650],[x,650]],i%2?'#b98f86':'#c49a8c');loopInk([[x,560],[x+120,560],[x+120,650],[x,650]],4,LD)}
 fil([[-10,650],[3710,650],[3710,910],[-10,910]],'#77739c');ink([[-10,652],[1800,650],[3710,652]],6,LD,0);for(let i=0;i<16;i++)fil(sm([[i*240,770],[i*240+110,768],[i*240+104,784],[i*240-6,786]],true,4),'#cfcbe4',.8);
 for(let i=0;i<9;i++){const x=200+i*430,y=720+rnd(i)*120;fil(ell(x,y,74,13),'#aab4dc',.8);lin([[x-40,y-2],[x,y-5]],4,'#fff',1,.8)}
}
function lampuJalan(){
 for(let i=0;i<4;i++){const x=360+i*960;ink([[x,640],[x,240],[x+4,190]],12,LD,0);ink(sm([[x,196],[x+30,170],[x+72,176]],false),10,LD,0);shp(sm([[x+52,176],[x+100,176],[x+94,196],[x+58,196]],true,4),'#ffe9a0',5,LD);soft(x+76,200,300,'#ffdf8a',.5);fil([[x+58,198],[x+94,198],[x+210,650],[x-60,650]],'#ffe9a0',.14)}}
