// Tiga map: bentuk tanah, jalan, sama daerahnya. Yang dimuat cuma satu, biar memorinya enteng.
// ---- map bikinan sendiri (Workshop) ----
export const JALAN0=[[-120,-60],[-60,-110],[30,-115],[105,-80],[125,0],[100,80],[20,112],[-70,105],[-125,40]];
const angka=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
export function rapiin(m){if(!m||typeof m!='object'||!Array.isArray(m.jl)||!Array.isArray(m.o))throw Error('map');const T=L=>L.slice(0,60).filter(Array.isArray).map(p=>[angka(p[0],-180,180,0),angka(p[1],-180,180,0)]),jl=T(m.jl);if(jl.length<4)throw Error('jalan');return{v:1,lok:typeof m.lok=='string'?m.lok.slice(0,20):undefined,id:String(m.id||'').replace(/[^a-z0-9]/gi,'').slice(0,12)||'x',n:String(m.n||'Map').slice(0,24),by:String(m.by||'').slice(0,16),das:'rumput',jl,jx:(Array.isArray(m.jx)?m.jx:[]).slice(0,5).filter(Array.isArray).map(T).filter(p=>p.length>1),o:m.o.slice(0,160).filter(d=>Array.isArray(d)&&Number.isInteger(d[0])&&d[0]>=0&&d[0]<54).map(d=>[d[0],angka(d[1],-180,180,0),angka(d[2],-180,180,0),Math.round(angka(d[3],-360,360,0)),Math.round(angka(d[4],35,300,100))])}}
export function bacaWs(){try{const d=JSON.parse(localStorage.getItem('ontelws')||'{}');return{aktif:d.aktif||'',L:(Array.isArray(d.L)?d.L:[]).flatMap(m=>{try{return[rapiin(m)]}catch(e){return[]}})}}catch(e){return{aktif:'',L:[]}}}
export const simpanWs=m=>{const D=bacaWs(),i=D.L.findIndex(a=>a.lok==m.lok);if(i>=0)D.L[i]=m;else D.L.unshift(m);try{localStorage.setItem('ontelws',JSON.stringify(D))}catch(e){}};
export const kunciWs=m=>{let h=7;for(const c of JSON.stringify([m.jl,m.jx,m.o]))h=(Math.imul(h,31)+c.charCodeAt(0))|0;return m.id+(h>>>0).toString(36)};
export const MAP=(()=>{try{const m=+JSON.parse(localStorage.getItem('ontel1')||'{}').set?.map;return m==5?(bacaWs().L.some(a=>a.lok==bacaWs().aktif)?5:1):m>=2&&m<=4?m:1}catch(e){return 1}})();
export const WS=MAP==5?(D=>D.L.find(a=>a.lok==D.aktif))(bacaWs()):null,MK=()=>WS?'5:'+kunciWs(WS):String(MAP);
// PU: map yang dikelilingi laut
export const PU=MAP==2||MAP==4;
export const DAFTAR=[null,{n:'Yogyakarta',d:'Merapi di utara, Tugu, Malioboro, Prambanan, Borobudur, rumah joglo. Semua misi ada di sini.',i:'landmark'},{n:'Bali',d:'Bentuk pulaunya kayak Bali. Pura, candi bentar, patung Garuda Wisnu, sawah subak, Gunung Agung.',i:'palmtree'},{n:'Bukittinggi',d:'Rumah gadang, Jam Gadang, kebun teh, turun dari kawah Marapi.',i:'mountain'},{n:'Jakarta',d:'Bentuk kotanya kayak Jakarta. Monas, Kota Tua, gedung tinggi, kampung Betawi, Ancol.',i:'building-2'},{n:WS?.n||'Workshop',d:'Map bikinan sendiri',i:'hammer'}];
const TAU=Math.PI*2,rad=(x,z)=>Math.hypot(x,z),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
// jarak ke garis pantai: plus di darat, minus di laut
const garis=L=>(x,z)=>{let d=1e9,c=false;for(let i=0,j=L.length-1;i<L.length;j=i++){const[a,b]=L[j],[e,f]=L[i],u=e-a,v=f-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));d=Math.min(d,(x-a-u*t)**2+(z-b-v*t)**2);if((b>z)!=(f>z)&&x<(e-a)*(z-b)/(f-b)+a)c=!c}return(c?1:-1)*Math.sqrt(d)};
const pantai=(t,f,x,z,o=1)=>t<0?Math.max(-6,-1.3+t*.13):-1.3+ss(0,24,t)*2.7+ss(28,80,t)*(1.1+f(x/95+7,z/95)*4)*o;
// ---- map 2: Bali, dari garis pantai aslinya, lehernya digendutin biar muat jalan
const BALI=[[-397,-187],[-341,-232],[-279,-212],[-215,-184],[-167,-184],[-95,-190],[-31,-196],[12,-234],[68,-262],[167,-214],[266,-160],[322,-112],[372,-68],[404,-22],[376,24],[318,72],[273,84],[211,110],[166,138],[142,184],[120,226],[106,240],[130,246],[154,262],[156,290],[130,318],[80,334],[30,334],[-22,328],[-48,300],[-30,274],[12,262],[42,256],[42,238],[22,212],[8,178],[-2,146],[-40,112],[-92,38],[-167,2],[-279,-10],[-330,-34],[-376,-100]];
const sBali=garis(BALI);export const AGUNG={x:285,z:-50,r:60},BATUR={x:188,z:-94,r:23},BERATAN={x:60,z:-90,r:21},SUBAK=(x,z)=>x>-58&&x<92&&z>-22&&z<92&&Math.hypot((x-24)/72,(z-32)/54)<1;
// ---- map 4: Jakarta
const JKT=[[-345,-304],[-219,-308],[-122,-292],[-49,-318],[24,-288],[122,-332],[219,-334],[345,-353],[345,-158],[300,-36],[286,61],[205,112],[222,231],[205,338],[97,336],[52,272],[0,334],[-105,334],[-130,231],[-176,134],[-226,12],[-272,-12],[-272,-134],[-345,-182]];const sJkt=garis(JKT);
// ---- map 3: gunung api di (0,-60)
const GX=0,GZ=-60,GR=165;export const KAWAH={x:GX,z:GZ,r:21,y:61};
const spiral=[...Array(19)].map((_,i)=>{const t=i/18,a=-Math.PI/2+1.45*TAU*(t-1),r=46+(GR+12-46)*Math.pow(t,.92);return[GX+Math.cos(a)*r,GZ+Math.sin(a)*r]});
const P={
1:{SIZE:560,RES:1.75,batas:[-60,-90,445],home:[10,-148],park:[-18,10],river:z=>-112+13*Math.sin(z/48),pb:[-55,-85,400],
  roads:{
  A:{p:[[-40,-150],[40,-142],[98,-108],[112,-50],[112,0],[112,50],[100,115],[55,160],[-20,172],[-100,152],[-168,95],[-190,10],[-180,-70],[-122,-128]],w:7.4,loop:1},
  B:{p:[[160,-92],[205,-96],[250,-92],[262,-80],[264,-40],[264,0],[264,40],[262,80],[250,92],[205,96],[160,92],[152,80],[150,40],[150,0],[150,-40],[152,-80]],w:7.4,loop:1},
  C:{p:[[112,0],[150,0],[205,0],[264,0]],w:6.6},
  D:{p:[[-72,74],[-34,67],[16,72],[66,64],[88,76],[80,98],[46,95],[12,82],[-18,92],[-46,109],[-80,98]],w:9.6,loop:1},
  E:{p:[[-78,-62],[-44,-54],[-6,-58],[34,-52],[62,-62],[58,-82],[26,-78],[-8,-90],[-44,-78],[-72,-84]],w:6.8,loop:1,bmx:[[14,'t'],[42,'r'],[70,'t'],[112,'r'],[150,'t'],[186,'r'],[222,'t'],[256,'r']]},
  F:{p:[[-150,-240],[-80,-222],[-10,-232],[40,-222],[110,-226],[180,-255],[222,-320],[185,-395],[95,-425],[0,-402],[-75,-432],[-165,-405],[-210,-325]],w:7,loop:1},
  G:{p:[[-232,14],[-236,-60],[-300,-112],[-385,-92],[-428,0],[-398,98],[-312,132],[-245,84]],w:6.6,loop:1},
  H:{p:[[40,-142],[47,-182],[40,-222]],w:6.4},I:{p:[[-190,10],[-211,13],[-232,14]],w:6.4}},
  low:(x,z,f)=>{const m=ss(120,190,rad(x+10,z*.9))*(1-ss(70,125,x)*ss(-185,-150,z))*(1-ss(-60,-105,z)*(1-ss(80,130,Math.abs(x)))*ss(-215,-180,z));const danau=ss(78,40,rad(x-5,(z+318)*1.25));const b=f(x/110+3,z/110)*(z<-190?9:5)*m;return(b>-.4?b:-.4+(b+.4)*.08)-danau*7},
  hutan:(x,z)=>z<-195},
2:{SIZE:490,RES:1.6,batas:[0,30,440],home:[152,104],park:[-20,-75],river:()=>-9999,pb:[0,30,415],
  roads:{A:{p:[[-372,-176],[-335,-196],[-280,-180],[-160,-152],[-60,-162],[5,-200],[70,-228],[160,-182],[255,-128],[318,-82],[356,-36],[348,2],[300,38],[250,50],[200,76],[155,104],[112,114],[70,106],[25,102],[-20,74],[-75,8],[-165,-34],[-275,-48],[-325,-75],[-352,-125]],w:7.4,loop:1},
  B:{p:[[52,136],[85,132],[110,144],[114,170],[98,196],[68,198],[44,186],[36,158]],w:7.4,loop:1},
  C:{p:[[82,109],[84,120],[85,132]],w:6.6},
  D:{p:[[-215,-100],[-180,-120],[-135,-110],[-98,-122],[-82,-92],[-100,-56],[-132,-68],[-160,-56],[-192,-72]],w:9.6,loop:1},
  E:{p:[[-325,-128],[-300,-152],[-265,-140],[-240,-150],[-229,-124],[-248,-100],[-238,-76],[-264,-70],[-285,-92],[-312,-100]],w:6.8,loop:1,bmx:[[12,'r'],[44,'t'],[78,'r'],[114,'t'],[150,'r'],[190,'t'],[228,'r'],[262,'t']]},
  F:{p:[[105,-118],[150,-142],[205,-136],[230,-105],[222,-68],[190,-45],[156,8],[125,38],[98,0],[104,-60]],w:6.8,loop:1},
  G:{p:[[72,250],[108,260],[128,284],[102,306],[60,310],[20,304],[14,290],[38,268]],w:6.6,loop:1},
  H:{p:[[80,199],[74,225],[72,250]],w:6.6},I:{p:[[125,38],[122,75],[116,113]],w:6.4}},
  low:(x,z,f)=>{const t=sBali(x,z);let h=pantai(t,f,x,z);if(z>246)h=mix(h,13,ss(1,8,t)*ss(246,262,z));if(t>0){const m=ss(20,70,t);h+=m*9*ss(120,30,Math.abs(z+95))*ss(-90,60,x)*ss(330,230,x);
    if(SUBAK(x,z)){const e=Math.min(1,(1-Math.hypot((x-24)/72,(z-32)/54))*4),u=2.2+(92-z)*.1+3*Math.sin(x*.035+z*.02),st=Math.floor(u/1.3)*1.3+1.3*ss(.8,1,(u/1.3)%1);h=mix(h,st,e)}
    const r=rad(x-AGUNG.x,z-AGUNG.z)/AGUNG.r;if(r<1)h+=66*Math.pow(1-r,1.45)-7*ss(.09,.03,r)+f(x/14,z/14)*3*(1-r)*ss(0,.4,r);for(const L of[BATUR,BERATAN]){const q=rad(x-L.x,z-L.z);h=mix(h,L.y0??7,ss(L.r+16,L.r+5,q));h-=ss(L.r+2,L.r-6,q)*3.2}}return h}},
4:{SIZE:480,RES:1.6,batas:[0,0,440],home:[-34,285],park:[160,-45],river:()=>-9999,pb:[0,0,385],
  roads:{A:{p:[[-305,-265],[-200,-268],[-110,-254],[-40,-274],[40,-250],[130,-288],[230,-294],[302,-300],[302,-165],[256,-40],[240,40],[166,86],[178,190],[166,296],[112,296],[56,226],[4,288],[-72,288],[-90,215],[-135,115],[-186,-10],[-230,-44],[-230,-140],[-300,-190]],w:7.4,loop:1},
  B:{p:[[-46,-168],[10,-174],[66,-168],[74,-120],[66,-72],[10,-66],[-46,-72],[-54,-120]],w:7.4,loop:1},
  C:{p:[[10,-67],[8,-10],[-4,50],[-20,110],[-30,180],[-32,288]],w:7.4},
  D:{p:[[50,46],[95,38],[130,60],[118,100],[136,140],[122,178],[86,180],[60,150],[30,128],[42,86]],w:9.6,loop:1},
  E:{p:[[-180,-150],[-145,-192],[-104,-172],[-96,-122],[-112,-80],[-92,-40],[-110,0],[-146,-18],[-142,-70],[-168,-108]],w:6.8,loop:1,bmx:[[14,'t'],[46,'r'],[82,'t'],[120,'r'],[158,'t'],[196,'r'],[236,'t'],[276,'r'],[316,'t'],[350,'r']]},
  H:{p:[[2,-264],[10,-215],[10,-174]],w:6.6},I:{p:[[74,-120],[170,-126],[287,-128]],w:6.8}},
  low:(x,z,f)=>mix(pantai(sJkt(x,z),f,x,z,.4),2.2,ss(48,30,rad(x-10,z+120)))},
3:{SIZE:500,RES:1.7,batas:[0,-10,430],home:[10,300],park:[222,-168],river:()=>-9999,pb:[0,0,400],
  roads:{A:{p:[[0,-318],[95,-312],[215,-275],[312,-190],[352,-60],[345,70],[310,190],[205,275],[90,305],[-20,300],[-130,312],[-250,265],[-335,160],[-362,30],[-348,-105],[-300,-215],[-200,-285],[-95,-300]],w:7.4,loop:1},
  B:{p:[[212,-62],[258,-66],[288,-34],[290,34],[262,72],[214,64],[196,28],[196,-28]],w:6.8,loop:1},
  C:{p:[...spiral,[4,-272],[0,-318]],w:7},
  H:{p:[[290,0],[320,4],[351,4]],w:6.2},
  D:{p:[[-150,152],[-80,136],[0,160],[72,140],[132,160],[128,206],[60,226],[0,206],[-60,236],[-130,222],[-172,188]],w:9.6,loop:1},
  E:{p:[[-306,-62],[-262,-92],[-216,-74],[-200,-24],[-226,22],[-202,68],[-240,98],[-286,74],[-300,14],[-280,-24]],w:6.8,loop:1,bmx:[[16,'t'],[48,'r'],[84,'t'],[120,'r'],[158,'t'],[196,'r'],[236,'t'],[276,'r'],[316,'t'],[350,'r']]}},
  low:(x,z,f)=>{const r=rad(x-GX,z-GZ);let h=3+f(x/85+2,z/85)*6*ss(GR+10,GR+70,r)*(1-ss(80,50,rad(x-243,z)));if(r<GR+20){const c=88*Math.pow(Math.max(0,1-r/(GR+20)),1.18);h=Math.max(h,3+c+f(x/22,z/22)*2.2*ss(0,30,c)*ss(30,50,r));if(r<34)h=mix(h,62,ss(33,23,r))}return h}}};
if(MAP==5){const T={35:[16,7],36:[26,16],37:[15,-5.5]},L=WS.o.filter(d=>T[d[0]]).map(d=>[d[1],d[2],T[d[0]][0]*d[4]/100,T[d[0]][1]*(d[0]==37?Math.min(1.2,d[4]/100):d[4]/100)]);P[5]={SIZE:260,RES:1.4,batas:[0,0,205],home:WS.jl[0],park:[9999,9999],river:()=>-9999,pb:[0,0,215],roads:{A:{p:WS.jl,w:7.4,loop:1}},low:(x,z,f)=>{let h=.6+f(x/90,z/90)*.8;for(const[a,b,r,t]of L){const q=rad(x-a,z-b)/r;if(q<1)h+=t*(t<0?ss(1,.55,q):(1-q*q)*(1-q*q))}return h}};WS.jx.forEach((p,i)=>P[5].roads['FGHIC'[i]]={p,w:6.4})}
// jalan lurus buat balapan, tempatnya dicari yang rata dan gak motong jalan lain
const LURUS=[0,[[200,-426],[347,-200]],[[133,-168],[-79,-134]],[[-175,101],[242,140]],[[-75,-63],[-47,235]]];for(let i=1;i<5;i++)P[i].roads.J={p:[LURUS[i][0],[(LURUS[i][0][0]+LURUS[i][1][0])/2,(LURUS[i][0][1]+LURUS[i][1][1])/2],LURUS[i][1]],w:9.6};
export const PT=P[MAP];
const h1=[4000,2200,1200,500],h2=[5000,2800,1500,600],h3=[6000,3200,1800,700],h4=[7000,3800,2000,800];
const LJ=(n,m)=>({['lurus'+m]:{r:'J',i:'flag',n:'Lurus '+n,d:'Jalan lurus doang, finis di depan',lap:1,h:h1,lurus:1,sp:[15,26]},['malam'+m]:{r:'J',i:'moon',n:'Lurus '+n+' Malam',d:'Lurus juga tapi malem, lawannya lebih kenceng',lap:1,h:h3,lurus:1,sp:[15,26],malam:1,k:1.04}});
const pjg=p=>p.reduce((a,q,i)=>i?a+Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0);
export const TREKS=[null,{sirkuit:{r:'D',i:'flag',n:'Sirkuit Ontel',d:'Aspal mulus, tikungan lebar',lap:3,h:h1},bmx:{r:'E',i:'bike',n:'Trek BMX Tanah',d:'Gundukan sama papan loncat dari tanah',lap:3,h:h2,k:.9},kota:{r:'B',i:'moon',n:'Malioboro Malam',d:'Jalan kota ditutup, lampu nyala semua',lap:2,h:h3,malam:1},desa:{r:'A',i:'trees',n:'Keliling Yogyakarta',d:'Satu putaran jauh lewat sawah, Kali Code, sama kampung',lap:1,h:h4,mulai:1},hutan:{r:'F',i:'trees',n:'Kaliurang',d:'Hutan pinus di kaki Merapi, naik turun',lap:1,h:h4}},
{pantai:{r:'D',i:'flag',n:'Sirkuit Jembrana',d:'Pendek, belok belok terus',lap:3,h:h1},pasir:{r:'E',i:'bike',n:'Trek Makepung',d:'Pasir naik turun, banyak loncatan',lap:3,h:h2,k:.9},resor:{r:'B',i:'moon',n:'Denpasar Malam',d:'Muterin kota Denpasar pas malem',lap:3,h:h3,malam:1},pulau:{r:'A',i:'palmtree',n:'Keliling Bali',d:'Satu putaran jauh lewat Gilimanuk, Singaraja, Karangasem',lap:1,h:h4,mulai:1},kintamani:{r:'F',i:'mountain',n:'Tanjakan Kintamani',d:'Muterin Danau Batur, liat Gunung Agung',lap:2,h:h3},uluwatu:{r:'G',i:'flag',n:'Putaran Uluwatu',d:'Di atas tebing, muterin patung Garuda Wisnu',lap:3,h:h2}},
{turun:{r:'C',i:'mountain',n:'Turun Marapi',d:'Dari bibir kawah sampai ke bawah, sekali jalan',lap:1,h:h4,lurus:1},kebun:{r:'D',i:'flag',n:'Sirkuit Kebun Teh Solok',d:'Aspal di tengah kebun teh',lap:3,h:h1},lahar:{r:'E',i:'bike',n:'Trek Lahar',d:'Tanah hitam bekas letusan, gundukannya tinggi',lap:3,h:h2,k:.9},lereng:{r:'A',i:'trees',n:'Keliling Bukittinggi',d:'Satu putaran jauh di kaki gunung',lap:1,h:h4,mulai:1}},
{monas:{r:'B',i:'moon',n:'Monas Malam',d:'Muterin Monas pas jalanan ditutup',lap:3,h:h3,malam:1},velo:{r:'D',i:'flag',n:'Sirkuit Rawamangun',d:'Aspal mulus, tikungan lebar',lap:3,h:h1},tanah:{r:'E',i:'bike',n:'Trek Tanah Abang Jago',d:'Gundukan tanah di tengah kota',lap:3,h:h2,k:.9},sudirman:{r:'C',i:'building-2',n:'Lurus Sudirman',d:'Dari Monas ke selatan, gedung tinggi kanan kiri',lap:1,h:h2,lurus:1},jakarta:{r:'A',i:'map',n:'Keliling Jakarta',d:'Satu putaran jauh dari Ancol sampai Jagakarsa',lap:1,h:h4,mulai:1}},
{lintasan:{r:'A',i:'flag',n:'Lintasan utama',d:'Jalan utama di map ini',lap:3,h:h2}}];
for(const[m,n]of[[1,'Prambanan'],[2,'Tabanan'],[3,'Agam'],[4,'Sudirman']]){for(const k in TREKS[m])TREKS[m][k].belok=1;TREKS[m]={...LJ(n,m),...TREKS[m]}}
if(MAP==5){const o={};WS.jx.forEach((p,i)=>{if(pjg(p)>=75)o['jl'+i]={r:'FGHIC'[i],i:'flag',n:'Jalan '+(i+1),d:'Dari ujung ke ujung, sekali jalan',lap:1,h:h1,lurus:1,sp:[15,14]}});if(Object.keys(o).length)TREKS[5].lintasan.belok=1;TREKS[5]={...o,...TREKS[5]}}
// lintasan yang ditampilin: yang lurus aja, kecuali yang belok dinyalain
export const tampil=set=>Object.keys(TREKS[MAP]).filter(k=>!TREKS[MAP][k].belok||set.belokT);
