// Tiga map: bentuk tanah, jalan, sama daerahnya. Yang dimuat cuma satu, biar memorinya enteng.
export const MAP=(()=>{try{const m=+JSON.parse(localStorage.getItem('ontel1')||'{}').set?.map;return m==2||m==3?m:1}catch(e){return 1}})();
export const DAFTAR=[null,{n:'Kampung dan Kota',d:'Kampung, sawah, kota, hutan pinus sama danau. Semua misi ada di sini.',i:'house'},{n:'Pulau Pantai',d:'Pulau dikelilingi laut. Ada pasir, dermaga, mercusuar, sama kota resor.',i:'palmtree'},{n:'Gunung Api',d:'Gunung gede ada kawah lava. Turun dari puncak ngebut banget.',i:'mountain'}];
const TAU=Math.PI*2,rad=(x,z)=>Math.hypot(x,z),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
// ---- map 2: pulau
const tepi=(x,z)=>{const a=Math.atan2(z,x);return 345+24*Math.sin(2*a+.6)+14*Math.sin(3*a+2)};
const cincin=[...Array(18)].map((_,i)=>{const a=i/18*TAU,x=Math.cos(a),z=Math.sin(a),r=tepi(x,z)-58;return[x*r,z*r]});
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
2:{SIZE:490,RES:1.6,batas:[0,0,430],home:[40,300],park:[-15,-8],river:()=>-9999,pb:[0,0,390],
  roads:{A:{p:cincin,w:7.4,loop:1},
  B:{p:[[82,-72],[140,-76],[182,-48],[186,0],[182,44],[142,70],[84,64],[66,30],[66,-36]],w:7.4,loop:1},
  C:{p:[[186,0],[235,-6],cincin[0]],w:6.6},
  D:{p:[[-175,78],[-110,62],[-40,80],[12,64],[42,98],[12,142],[-45,128],[-92,166],[-150,150],[-196,112]],w:9.6,loop:1},
  E:{p:[[-200,-62],[-150,-88],[-92,-74],[-42,-98],[-26,-140],[-72,-164],[-120,-140],[-172,-152],[-206,-108]],w:6.8,loop:1,bmx:[[12,'r'],[44,'t'],[76,'r'],[112,'t'],[150,'r'],[190,'t'],[228,'r'],[270,'t'],[310,'r'],[350,'t']]}},
  low:(x,z,f)=>{const t=tepi(x,z)-rad(x,z);let h=t<0?Math.max(-6,-1.3+t*.13):-1.3+ss(0,38,t)*2.5+ss(40,110,t)*(1.2+f(x/95+7,z/95)*5*(1-ss(150,110,rad(x-125,z))));h=mix(h,27,ss(72,14,rad(x-80,z+178)));return h}},
3:{SIZE:500,RES:1.7,batas:[0,-10,430],home:[10,300],park:[222,-168],river:()=>-9999,pb:[0,0,400],
  roads:{A:{p:[[0,-318],[95,-312],[215,-275],[312,-190],[352,-60],[345,70],[310,190],[205,275],[90,305],[-20,300],[-130,312],[-250,265],[-335,160],[-362,30],[-348,-105],[-300,-215],[-200,-285],[-95,-300]],w:7.4,loop:1},
  B:{p:[[212,-62],[258,-66],[288,-34],[290,34],[262,72],[214,64],[196,28],[196,-28]],w:6.8,loop:1},
  C:{p:[...spiral,[4,-272],[0,-318]],w:7},
  H:{p:[[290,0],[320,4],[351,4]],w:6.2},
  D:{p:[[-150,152],[-80,136],[0,160],[72,140],[132,160],[128,206],[60,226],[0,206],[-60,236],[-130,222],[-172,188]],w:9.6,loop:1},
  E:{p:[[-306,-62],[-262,-92],[-216,-74],[-200,-24],[-226,22],[-202,68],[-240,98],[-286,74],[-300,14],[-280,-24]],w:6.8,loop:1,bmx:[[16,'t'],[48,'r'],[84,'t'],[120,'r'],[158,'t'],[196,'r'],[236,'t'],[276,'r'],[316,'t'],[350,'r']]}},
  low:(x,z,f)=>{const r=rad(x-GX,z-GZ);let h=3+f(x/85+2,z/85)*6*ss(GR+10,GR+70,r)*(1-ss(80,50,rad(x-243,z)));if(r<GR+20){const c=88*Math.pow(Math.max(0,1-r/(GR+20)),1.18);h=Math.max(h,3+c+f(x/22,z/22)*2.2*ss(0,30,c)*ss(30,50,r));if(r<34)h=mix(h,62,ss(33,23,r))}return h}}};
export const PT=P[MAP];
const h1=[4000,2200,1200,500],h2=[5000,2800,1500,600],h3=[6000,3200,1800,700],h4=[7000,3800,2000,800];
export const TREKS=[null,{sirkuit:{r:'D',i:'flag',n:'Sirkuit Ontel',d:'Aspal mulus, tikungan lebar',lap:3,h:h1},bmx:{r:'E',i:'bike',n:'Trek BMX Tanah',d:'Gundukan sama papan loncat dari tanah',lap:3,h:h2,k:.9},kota:{r:'B',i:'moon',n:'Balap Kota Malam',d:'Jalan kota ditutup, lampu nyala semua',lap:2,h:h3,malam:1},desa:{r:'A',i:'trees',n:'Keliling Desa',d:'Satu putaran jauh lewat sawah, sungai, sama kampung',lap:1,h:h4,mulai:1},hutan:{r:'F',i:'trees',n:'Hutan Pinus',d:'Muterin danau di tengah hutan, naik turun',lap:1,h:h4}},
{pantai:{r:'D',i:'flag',n:'Sirkuit Tepi Pantai',d:'Belok belok deket pasir',lap:3,h:h1},pasir:{r:'E',i:'bike',n:'Trek Gundukan Pasir',d:'Pasir naik turun, banyak loncatan',lap:3,h:h2,k:.9},resor:{r:'B',i:'moon',n:'Resor Malam',d:'Muterin kota resor pas malem',lap:3,h:h3,malam:1},pulau:{r:'A',i:'palmtree',n:'Keliling Pulau',d:'Satu putaran jauh di pinggir laut',lap:1,h:h4,mulai:1}},
{turun:{r:'C',i:'mountain',n:'Turun Gunung',d:'Dari bibir kawah sampai ke bawah, sekali jalan',lap:1,h:h4,lurus:1},kebun:{r:'D',i:'flag',n:'Sirkuit Kebun Teh',d:'Aspal di tengah kebun teh',lap:3,h:h1},lahar:{r:'E',i:'bike',n:'Trek Lahar',d:'Tanah hitam bekas letusan, gundukannya tinggi',lap:3,h:h2,k:.9},lereng:{r:'A',i:'trees',n:'Keliling Gunung',d:'Satu putaran jauh di kaki gunung',lap:1,h:h4,mulai:1}}];
