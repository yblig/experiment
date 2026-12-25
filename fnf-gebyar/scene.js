import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
const Q=new URLSearchParams(location.search),W=+(Q.get('w')||1280),H=+(Q.get('h')||720);
const out=document.getElementById('o');out.width=W;out.height=H;const ox=out.getContext('2d');
const R=new T.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.3;R.localClippingEnabled=true;
const S=new T.Scene();S.background=new T.Color(0x070a14);S.fog=new T.Fog(0x0a1024,140,620);
const cam=new T.PerspectiveCamera(35,W/H,1,1200);
const tl=new T.TextureLoader(),load=u=>tl.loadAsync(u);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
const eo=x=>{x=clamp(x);return 1-Math.pow(1-x,3)},back=x=>{x=clamp(x)-1;return 1+2.7*x*x*x+1.7*x*x};
function rnd(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
// ---------- textures ----------
async function pbr(n,rx,ry,c=0xffffff,ex={}){const[a,b,r]=await Promise.all([load(`/a/tex/${n}_Diffuse.jpg`),load(`/a/tex/${n}_nor_gl.jpg`),load(`/a/tex/${n}_Rough.jpg`)]);a.colorSpace=T.SRGBColorSpace;for(const t of[a,b,r]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8}return new T.MeshStandardMaterial({map:a,normalMap:b,roughnessMap:r,color:c,...ex})}
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
await Promise.all([document.fonts.load('40px Bang'),document.fonts.load('40px Pop')]);
const env=await new RGBELoader().loadAsync('/a/tex/school_hall.hdr');env.mapping=T.EquirectangularReflectionMapping;S.environment=env;S.environmentIntensity=.16;
// ---------- room ----------
const wood=await pbr('wood_table_001',1.6,1,0xffffff,{envMapIntensity:2});
const desk=new T.Group();S.add(desk);
const top=new T.Mesh(new T.BoxGeometry(130,4,80),wood);top.position.y=-2;top.receiveShadow=top.castShadow=true;desk.add(top);
const metal=new T.MeshStandardMaterial({color:0x2b3038,metalness:.7,roughness:.45});
for(const x of[-60,60])for(const z of[-35,35]){const l=new T.Mesh(new T.CylinderGeometry(1.8,1.8,72,12),metal);l.position.set(x,-40,z);desk.add(l)}
const floor=new T.Mesh(new T.PlaneGeometry(1000,900),await pbr('concrete_floor_painted',5,5,0x8791a8));floor.rotation.x=-Math.PI/2;floor.position.y=-76;floor.receiveShadow=true;S.add(floor);
const wm=await pbr('painted_plaster_wall',4,2,0x9fb0cc);
const wall=new T.Mesh(new T.PlaneGeometry(1000,340),wm);wall.position.set(0,90,-300);S.add(wall);
const wall2=new T.Mesh(new T.PlaneGeometry(900,340),wm);wall2.rotation.y=Math.PI/2;wall2.position.set(-330,90,0);S.add(wall2);
// blackboard + windows
const board=new T.Mesh(new T.BoxGeometry(300,120,4),new T.MeshStandardMaterial({roughness:.95,map:cv(1024,410,g=>{g.fillStyle='#20382f';g.fillRect(0,0,1024,410);const r=rnd(5);g.globalAlpha=.05;g.fillStyle='#fff';for(let i=0;i<60;i++){g.beginPath();g.ellipse(r()*1024,r()*410,80+r()*120,14+r()*20,-.2,0,7);g.fill()}g.globalAlpha=.7;g.strokeStyle='#e9f0e6';g.fillStyle='#e9f0e6';g.font='74px Bang';g.fillText('MUSIC CLASS',70,110);g.lineWidth=4;for(let i=0;i<5;i++){g.beginPath();g.moveTo(70,190+i*26);g.lineTo(950,190+i*26);g.stroke()}for(let i=0;i<13;i++){const x=120+i*64,y=190+[4,3,2,3,1,0,2,4,3,1,2,0,3][i]*26;g.beginPath();g.ellipse(x,y,15,11,-.4,0,7);g.fill();g.fillRect(x+11,y-72,4,72)}})}));board.position.set(-40,95,-296);S.add(board);
const fr=new T.Mesh(new T.BoxGeometry(310,130,3),new T.MeshStandardMaterial({color:0x6b4a2c,roughness:.7}));fr.position.set(-40,95,-298);S.add(fr);
const sky=cv(256,256,g=>{const a=g.createLinearGradient(0,0,0,256);a.addColorStop(0,'#1d3a86');a.addColorStop(1,'#6f8fe0');g.fillStyle=a;g.fillRect(0,0,256,256);g.fillStyle='#fff';const r=rnd(8);for(let i=0;i<50;i++)g.fillRect(r()*256,r()*170,1.6,1.6)});
for(let i=0;i<3;i++){const w=new T.Mesh(new T.PlaneGeometry(90,120),new T.MeshBasicMaterial({map:sky,fog:false}));w.rotation.y=Math.PI/2;w.position.set(-328,105,-190+i*130);S.add(w);for(const[a,b,c,d]of[[94,5,0,62],[94,5,0,-62],[5,124,47,0],[5,124,-47,0],[4,120,0,0],[90,4,0,10]]){const m=new T.Mesh(new T.BoxGeometry(3,b,a),new T.MeshStandardMaterial({color:0xb9b3a6}));m.position.set(-326,105+d,-190+i*130+c);S.add(m)}}
const gl=new GLTFLoader(),M={};
for(const n of['SchoolDesk_01','SchoolChair_01','stationery_supplies','alarm_clock_01','desk_lamp_arm_01','wall_clock','book_encyclopedia_set_01']){const g=(await gl.loadAsync(`/a/models/${n}/${n}.gltf`)).scene;g.scale.setScalar(100);g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});M[n]=g}
for(let r=0;r<3;r++)for(let c=0;c<4;c++){const x=-210+c*125,z=-235+r*70;if(r==2&&(c==1||c==2))continue;const d=M.SchoolDesk_01.clone();d.position.set(x,-76,z);S.add(d);const h=M.SchoolChair_01.clone();h.position.set(x+4,-76,z+48);h.rotation.y=Math.PI+(c*1.7%1-.5)*.6;S.add(h)}
M.wall_clock.position.set(170,125,-298);M.wall_clock.scale.setScalar(160);S.add(M.wall_clock);
const pick=(g,name)=>{let r;g.traverse(o=>{if(o.name===name)r=o});return r};
const props=new T.Group();desk.add(props);
const ST=M.stationery_supplies,PK={};
for(const n of['pen_red','pencilcup','eraser','pencil_new_a','pencil_new_b','pencil_used','pencil_old','pen_fancy','pen_blue']){const o=pick(ST,'stationery_supplies_'+n);const g=new T.Group();const i=o.clone();i.position.set(0,0,0);g.add(i);g.scale.setScalar(100);PK[n]=g}
const pl=(o,x,y,z,ry=0,s=1)=>{o.position.set(x,y,z);o.rotation.y=ry;o.scale.multiplyScalar(s);props.add(o);return o};
pl(PK.pencilcup,-40,3.7,-24,0,1.35).position.y=4.95;
for(const[i,n]of['pencil_new_b','pen_fancy','pen_blue','pencil_old'].entries()){const g=PK[n];g.position.set(-40+Math.cos(i*1.6)*2,11.5,-24+Math.sin(i*1.6)*2);g.rotation.set(0,i*1.5,Math.PI/2+.17);g.scale.setScalar(130);props.add(g)}
pl(PK.pencil_new_a,30,.55,14,.5,1.4);pl(PK.pencil_used,-32,.55,17,-.35,1.4);pl(PK.pen_red,41,.6,2,1.2,1.3);pl(PK.eraser,24,.72,-14,.4,1.4);
pl(M.alarm_clock_01,42,.2,-24,-1.95,1.25);
const bk=M.book_encyclopedia_set_01;bk.position.set(-14,0,-44);bk.rotation.y=0;bk.scale.setScalar(108);props.add(bk);
M.desk_lamp_arm_01.position.set(-62,8.8,-20);M.desk_lamp_arm_01.rotation.y=Math.PI*.35;M.desk_lamp_arm_01.scale.setScalar(75);props.add(M.desk_lamp_arm_01);
// ---------- notebook ----------
const paperC=await load('/a/tex/paper/Paper001_1K-JPG_Color.jpg'),paperN=await load('/a/tex/paper/Paper001_1K-JPG_NormalGL.jpg');
const dood=[];for(const n of['d0','d1','d2','d3','hey'])dood.push((await load(`/t/${n}.png`)).image);
const PW=1024,PH=1400;
const page=(right)=>{const c=document.createElement('canvas');c.width=PW;c.height=PH;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{c,g:c.getContext('2d'),t,right}};
const pg=[page(0),page(1)];
function drawPage(p,d,al,extra){const g=p.g;g.globalAlpha=1;g.globalCompositeOperation='source-over';g.drawImage(paperC.image,0,0,PW,PH);g.fillStyle='rgba(255,252,240,.35)';g.fillRect(0,0,PW,PH);g.strokeStyle='rgba(70,120,200,.5)';g.lineWidth=3;for(let y=150;y<PH;y+=56){g.beginPath();g.moveTo(0,y);g.lineTo(PW,y);g.stroke()}g.strokeStyle='rgba(215,60,70,.6)';const mx=p.right?110:PW-110;g.beginPath();g.moveTo(mx,0);g.lineTo(mx,PH);g.stroke();
 g.fillStyle='rgba(30,30,45,.8)';g.strokeStyle='rgba(30,30,45,.8)';g.lineWidth=5;
 if(p.right){g.font='110px Bang';g.fillText('MY MASCOT',250,125);if(d>=0){g.globalCompositeOperation='multiply';g.globalAlpha=al;const im=dood[d],s=1.18;g.drawImage(im,60,250,760*s,810*s);g.globalAlpha=1;g.globalCompositeOperation='source-over'}if(extra)extra(g)}
 else{g.font='64px Bang';['MATH HOMEWORK','3x + 7 = 22','x = 5 ?','2y - 4 = 10','y = zzz...'].forEach((s,i)=>g.fillText(s,110,300+i*112));g.lineWidth=6;g.beginPath();for(let i=0;i<120;i++){const a=i*.32,r=20+i*1.3;g.lineTo(600+Math.cos(a)*r*1.3,1080+Math.sin(a)*r)}g.stroke()}
 p.t.needsUpdate=true}
const nb=new T.Group();nb.position.set(0,0,4);desk.add(nb);
const pmat=pg.map(p=>new T.MeshStandardMaterial({map:p.t,color:0xcfc9bd,normalMap:paperN,roughness:.92,side:T.DoubleSide}));
for(const s of[0,1]){const g=new T.PlaneGeometry(17.5,24,24,1);g.rotateX(-Math.PI/2);const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i)+8.75;a.setX(i,(s?1:-1)*x);a.setY(i,.35+Math.sin(clamp(x/17.5)*Math.PI*.85)*.75*(1-x/26))}
 if(!s){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i));}g.computeVertexNormals();const m=new T.Mesh(g,pmat[s]);m.receiveShadow=true;nb.add(m);
 const b=new T.Mesh(new T.BoxGeometry(17.6,.5,24.3),new T.MeshStandardMaterial({color:0xe9e2d0,roughness:.9}));b.position.set((s?1:-1)*8.8,.15,0);b.castShadow=b.receiveShadow=true;nb.add(b)}
const cover=new T.Mesh(new T.BoxGeometry(37,.35,25.4),new T.MeshStandardMaterial({color:0xc23b36,roughness:.6}));cover.position.y=-.02;cover.castShadow=true;nb.add(cover);
for(let i=0;i<14;i++){const r=new T.Mesh(new T.TorusGeometry(.8,.1,8,20),new T.MeshStandardMaterial({color:0xcfd3da,metalness:.95,roughness:.25}));r.position.set(0,.55,-10.7+i*1.65);r.castShadow=true;nb.add(r)}
const PC=new T.Vector3(8.6,1.05,3.2); // where the doodle sits on the desk
// ---------- lights ----------
const moon=new T.DirectionalLight(0x7f9cff,1.1);moon.position.set(-260,190,60);S.add(moon);
const lamp=new T.SpotLight(0xffd9a0,2500,260,.72,.75,1.75);lamp.position.set(-30,62,14);lamp.target.position.set(4,0,2);lamp.castShadow=true;lamp.shadow.mapSize.set(1536,1536);lamp.shadow.bias=-.0006;lamp.shadow.radius=5;S.add(lamp,lamp.target);
const rim=new T.PointLight(0x6f8cff,900,140,1.8);rim.position.set(26,26,-30);S.add(rim);
const fire=new T.PointLight(0xff7a20,0,90,1.7);S.add(fire);const glow=new T.PointLight(0xffd860,0,60,1.7);S.add(glow);
// ---------- GBY ----------
const K=.036,clip=new T.Plane(new T.Vector3(0,1,0),99);
const ink=new T.MeshPhysicalMaterial({color:0x101014,roughness:.38,clearcoat:.7,clearcoatRoughness:.25,clippingPlanes:[clip]}),white=new T.MeshPhysicalMaterial({color:0xf6f3ee,roughness:.5,clearcoat:.25,clippingPlanes:[clip]}),brown=new T.MeshPhysicalMaterial({color:0x7a4119,roughness:.42,clearcoat:.5,clippingPlanes:[clip]}),sole=new T.MeshStandardMaterial({color:0xe8d9bd,roughness:.8,clippingPlanes:[clip]}),silver=new T.MeshStandardMaterial({color:0xb9bec9,metalness:.85,roughness:.35,clippingPlanes:[clip]}),dark=new T.MeshStandardMaterial({color:0x34353d,roughness:.5,clippingPlanes:[clip]}),band=ink.clone();
const G=new T.Group();S.add(G);const add=(geo,mat,p=G)=>{const m=new T.Mesh(geo,mat);m.castShadow=true;p.add(m);return m};
const face={c:document.createElement('canvas')};face.c.width=1024;face.c.height=512;face.t=new T.CanvasTexture(face.c);face.t.colorSpace=T.SRGBColorSpace;
const headM=new T.MeshPhysicalMaterial({map:face.t,emissiveMap:null,roughness:.42,clearcoat:.4,clippingPlanes:[clip]});
const HR=74*K,head=new T.Group();G.add(head);const hs=add(new T.SphereGeometry(HR,48,32),headM,head);
const bt=cv(1024,128,g=>{g.fillStyle='#0f0f13';g.fillRect(0,0,1024,128);g.fillStyle='#fff';g.font='104px Pop';g.textAlign='center';g.fillText('GBY',256,102)});band.map=bt;band.color.set(0xffffff);band.emissive=new T.Color(0xff8a1e);band.emissiveMap=cv(1024,128,g=>{g.fillStyle='#000';g.fillRect(0,0,1024,128);g.fillStyle='#fff';g.font='104px Pop';g.textAlign='center';g.fillText('GBY',256,102)});band.emissiveIntensity=0;
add(new T.SphereGeometry(HR*1.045,48,12,0,Math.PI*2,1.0,.52),band,head);
add(new T.SphereGeometry(HR*.2,16,12),ink,head).position.set(-HR*1.02,HR*.32,0);
// head texture: u=.75 faces +z ; we rotate the head so that it looks towards +x/+z
function drawFace(f){const g=face.c.getContext('2d');g.fillStyle=f.mad?'#fff4df':'#fbfaf7';g.fillRect(0,0,1024,512);const X=256,Y=292;
 for(const s of[-1,1]){const x=X+s*56+(f.look||0)*14;if(f.eye==='x'||(f.eye==='wink'&&s>0)||f.eye==='shut'){g.strokeStyle='#121118';g.lineWidth=13;g.lineCap='round';g.beginPath();if(f.eye==='x'){g.moveTo(x-20,Y-22);g.lineTo(x+20,Y+22);g.moveTo(x+20,Y-22);g.lineTo(x-20,Y+22)}else{g.arc(x,Y+12,24,Math.PI*1.12,Math.PI*1.88)}g.stroke()}
 else{const o=clamp(f.open??1,.08,1.3);g.fillStyle='#121118';g.beginPath();g.ellipse(x,Y,22,34*o,0,0,7);g.fill();g.fillStyle=f.mad?'#ff3b12':'#fff';g.beginPath();g.ellipse(x+(f.mad?0:6),Y-(f.mad?0:11)*o,f.mad?12:8,(f.mad?18:9)*o,0,0,7);g.fill()}
 const b=(f.brow||0)*14;g.strokeStyle='#121118';g.lineWidth=14;g.lineCap='round';g.beginPath();g.moveTo(x-28,Y-46-(-s)*-b*-1*1);g.lineTo(x+28,Y-46+(-s)*-b*-1*1);g.stroke()}
 const mx=X+(f.look||0)*14,my=Y+74,m=f.mouth||0;g.lineWidth=12;if(m===0){g.beginPath();g.arc(mx,my-26,32,.5,Math.PI-.5);g.stroke()}else if(m<0){g.beginPath();g.moveTo(mx-30,my+6);for(let i=1;i<=6;i++)g.lineTo(mx-30+i*10,my+(i%2?-5:7));g.stroke()}else{const w=36,h=12+26*m;g.fillStyle='#3a0a16';g.beginPath();g.ellipse(mx,my,w,h,0,0,7);g.fill();g.save();g.clip();g.fillStyle='#e95a6c';g.beginPath();g.ellipse(mx,my+h*.8,w*.7,h*.6,0,0,7);g.fill();g.fillStyle='#fff';g.fillRect(mx-w,my-h,2*w,h*.4);g.restore();g.beginPath();g.ellipse(mx,my,w,h,0,0,7);g.stroke()}
 face.t.needsUpdate=true}
const mkGlove=()=>{const g=new T.Group();G.add(g);g.palm=add(new T.SphereGeometry(20*K,20,16),white,g);g.cuff=add(new T.TorusGeometry(13*K,6*K,10,20),white,g);g.cuff.position.x=-19*K;g.cuff.rotation.y=Math.PI/2;g.f=[];for(let i=0;i<4;i++){const h=new T.Group();g.add(h);const m=add(new T.CapsuleGeometry(8.5*K,22*K,6,12),white,h);m.rotation.z=-Math.PI/2;m.position.x=22*K;g.f.push(h)}return g};
const gL=mkGlove(),gR=mkGlove();
const FK={fist:[[-.5,.35],[0,.35],[.5,.35],[1.2,.4]],open:[[-.6,1],[-.1,1.15],[.4,1],[1.4,.8]],point:[[-.4,.4],[0,1.45],[.45,.4],[1.3,.6]],thumb:[[-.5,.35],[0,.35],[.5,.35],[1.57,1.25]],peace:[[-.3,1.35],[.3,1.35],[.7,.35],[1.4,.5]]};
const setG=(g,k)=>FK[k].forEach(([a,l],i)=>{g.f[i].rotation.z=a;g.f[i].scale.set(l,1,1)});
const mic=new T.Group();G.add(mic);add(new T.CylinderGeometry(8*K,6*K,50*K,16),dark,mic).position.y=-14*K;add(new T.SphereGeometry(21*K,24,18),silver,mic).position.y=20*K;add(new T.TorusGeometry(20*K,3*K,8,24),dark,mic).position.y=20*K;mic.children[2].rotation.x=Math.PI/2;
const mkShoe=()=>{const g=new T.Group();G.add(g);const b=add(new T.SphereGeometry(20*K,24,16),brown,g);b.scale.set(1.7,.95,1.05);b.position.set(12*K,14*K,0);const a=add(new T.CylinderGeometry(14*K,17*K,22*K,18),brown,g);a.position.set(-6*K,24*K,0);const s=add(new T.CylinderGeometry(20*K,20*K,7*K,24),sole,g);s.scale.set(1.75,1,1.08);s.position.set(12*K,3.5*K,0);return g};
const sL=mkShoe(),sR=mkShoe();
const tube=()=>{const m=add(new T.BufferGeometry(),ink);m.frustumCulled=false;return m},TB={};for(const n of['legL','legR','body','armL','armR','t1','t2'])TB[n]=tube();
const setT=(m,pts,r)=>{m.geometry.dispose();m.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,r,10,false)};
const ik=(a,b,l,bend)=>{const d=b.clone().sub(a),L=d.length(),m=a.clone().addScaledVector(d,.5);const h=Math.sqrt(Math.max(0,l*l-L*L/4));return m.addScaledVector(bend.clone().normalize(),h)};
const V=(x,y,z=0)=>new T.Vector3(x*K,y*K,z*K);
const BASE={hip:[0,128,0],chest:[4,232,0],head:[10,322,0],hyaw:.75,htilt:0,hpitch:0,hl:[-70,150,-10],hr:[70,226,34],al:-1.6,ar:0,ay:0,fl:[-34,0,-24],fr:[34,0,24],gl:'fist',gr:'fist',mic:1,sq:1,wind:1,face:{},yaw:0,x:0,y:0,z:0,mad:0,roll:0};
const mixP=(a,b,t)=>{const o={...a};for(const k in b){const p=a[k]??BASE[k],q=b[k];o[k]=Array.isArray(q)?q.map((v,i)=>lerp(p[i],v,t)):typeof q==='number'?lerp(p,q,t):t>.4?q:p}return o};
const flames=[];const flameG=new T.Group();head.add(flameG);const fmat=[0xff3a0c,0xff8a12,0xffe36a].map((c,i)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(1.1+i*.35),transparent:true,opacity:.95}));
const tear=new T.LatheGeometry([[0,0],[.42,.12],[.5,.35],[.36,.75],[.15,1.2],[0,1.65]].map(p=>new T.Vector2(...p)),12);
for(let i=0;i<13;i++)for(let k=0;k<3;k++){const m=new T.Mesh(tear,fmat[k]);flameG.add(m);flames.push({m,i,k})}
const tailF=[];for(let i=0;i<10;i++){const m=new T.Mesh(tear,fmat[i%2]);G.add(m);tailF.push(m)}
function setGBY(p0,t){const p={...BASE,...p0};G.visible=p.vis!==0;G.position.set(p.x,p.y,p.z);G.rotation.set(0,p.yaw,p.roll);const q=p.sq;G.scale.set(1/Math.sqrt(q)*(p.sc||1),q*(p.sc||1),1/Math.sqrt(q)*(p.sc||1));
 const hip=V(...p.hip),ch=V(...p.chest),hd=V(...p.head),fl=V(...p.fl),fr=V(...p.fr),hl=V(...p.hl),hr=V(...p.hr);
 const al=fl.clone().add(V(-6,30)),ar=fr.clone().add(V(-6,30));setT(TB.legL,[hip,ik(hip,al,64*K,V(1,.1,-.25)),al],8.5*K);setT(TB.legR,[hip,ik(hip,ar,64*K,V(1,.1,.25)),ar],8.5*K);
 setT(TB.body,[hip,hip.clone().lerp(ch,.5).add(V(-4,0)),ch,ch.clone().lerp(hd,.4)],9.5*K);
 const aL=ch.clone().add(V(-3,-10,-8)),aR=ch.clone().add(V(3,-10,8)),eL=ik(aL,hl,66*K,V(-.8,-.6,-.4)),eR=ik(aR,hr,62*K,V(.1,-1,.5));setT(TB.armL,[aL,eL,hl],8*K);setT(TB.armR,[aR,eR,hr],8*K);
 const ori=(g,e,h)=>{g.position.copy(h);g.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),h.clone().sub(e).normalize())};ori(gL,eL,hl);ori(gR,eR,hr);gL.rotateX(p.gx||0);setG(gL,p.gl);setG(gR,p.gr);
 sL.position.copy(fl);sR.position.copy(fr);sL.rotation.set(0,.25,p.fla||0);sR.rotation.set(0,-.25,p.fra||0);
 mic.visible=!!p.mic;if(p.micp){mic.position.set(...p.micp);mic.rotation.set(0,0,p.micr||0)}else{mic.position.copy(hr);mic.rotation.set(0,0,.5)}
 head.position.copy(hd);head.rotation.set(p.hpitch,p.hyaw,p.htilt,'YXZ');drawFace({mad:p.mad>.5,...p.face});
 // tails
 const kn=new T.Vector3(-HR*1.02,HR*.32,0).applyEuler(head.rotation).add(hd);
 for(const[i,n]of[[0,'t1'],[1,'t2']]){const pts=[kn];for(let j=1;j<=5;j++)pts.push(kn.clone().add(V(-j*32*p.wind,-j*(8+i*10)*(2-p.wind)+Math.sin(t*9-j*.9+i)*5*j*.8,(i?16:-14)*j*.35+Math.sin(t*7-j+i*2)*5)));setT(TB[n],pts,(9-i)*K);if(p.mad>0){for(let j=0;j<5;j++){const m=tailF[i*5+j],q=pts[j+1];m.visible=true;m.position.copy(q);const s=(26+9*Math.sin(t*22+j*2+i))*K*p.mad;m.scale.set(s,s*1.5,s);m.rotation.z=.5}}}
 if(!(p.mad>0))tailF.forEach(m=>m.visible=false);
 flameG.visible=p.mad>0;band.emissiveIntensity=p.mad*1.2;
 for(const f of flames){const a=f.i/13*Math.PI*2,r=f.i<9?HR*.62:HR*.25,fl2=.75+.35*Math.sin(t*19+f.i*2.4+f.k)+.2*Math.sin(t*31+f.i);const s=HR*(1.0-.24*f.k)*p.mad;f.m.position.set(Math.cos(a)*r-HR*.05*f.k,HR*(.62-.05*f.k)+(f.i<9?0:HR*.25),Math.sin(a)*r+f.k*.06);f.m.scale.set(s*.8,s*fl2*(f.i<9?.95:1.4),s*.8);f.m.rotation.set(Math.sin(a)*.25,0,-Math.cos(a)*.25+.22)}
 G.updateMatrixWorld();if(p.mad>0){const w=hd.clone().multiply(G.scale).add(G.position);fire.position.set(w.x-1,w.y+7,w.z+5);fire.intensity=420*p.mad*(1+.18*Math.sin(t*23)+.1*Math.sin(t*37))}else fire.intensity=0}
// ---------- particles ----------
const PN=420,pm=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xffffff}),PN);pm.frustumCulled=false;pm.instanceColor=new T.InstancedBufferAttribute(new Float32Array(PN*3),3);S.add(pm);
const scr=new T.InstancedMesh(new T.PlaneGeometry(1,.7),new T.MeshStandardMaterial({map:paperC,side:T.DoubleSide,roughness:.9}),90);scr.frustumCulled=false;scr.castShadow=true;S.add(scr);
const smoke=new T.InstancedMesh(new T.PlaneGeometry(4.2,4.2),new T.MeshBasicMaterial({color:0xb7ab9c,transparent:true,opacity:.34,depthWrite:false,map:cv(128,128,g=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'rgba(255,255,255,1)');a.addColorStop(.5,'rgba(255,255,255,.55)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,128,128)})}),60);smoke.frustumCulled=false;S.add(smoke);
const O=new T.Object3D(),C=new T.Color();const hide=(m,i)=>{O.position.set(0,-900,0);O.scale.setScalar(.0001);O.updateMatrix();m.setMatrixAt(i,O.matrix)};
function sparks(fn){for(let i=0;i<PN;i++){const r=fn&&fn(i);if(!r||r.s<=0){hide(pm,i);pm.setColorAt(i,C.set(0));continue}O.position.set(r.x,r.y,r.z);O.rotation.set(0,0,0);O.scale.setScalar(r.s);O.updateMatrix();pm.setMatrixAt(i,O.matrix);pm.setColorAt(i,C.setHSL(r.h??.09,1,r.l??.6).multiplyScalar(r.b||1.6))}pm.instanceMatrix.needsUpdate=true;pm.instanceColor.needsUpdate=true}
function scraps(t0,c,pw=1){for(let i=0;i<90;i++){const r=rnd(i*77+13);r();const a=r()*6.28,v=(8+r()*20)*pw,u=(22+r()*34)*pw,t=t0*(.8+r()*.3);if(t0<0){hide(scr,i);continue}const y=c.y+u*t-34*t*t;O.position.set(c.x+Math.cos(a)*(v*t+1),Math.max(.12,y),c.z+Math.sin(a)*(v*t+1));const s=y>.12?t:0;O.rotation.set(y>.12?t*9*r():-1.57,y>.12?t*7:0,t*8*r()+i);O.scale.setScalar(.5+r()*1.1);O.updateMatrix();scr.setMatrixAt(i,O.matrix)}scr.instanceMatrix.needsUpdate=true}
function puff(t,c,pw=1){for(let i=0;i<60;i++){if(t<0||t>1.3){hide(smoke,i);continue}const r=rnd(i*31+5);r();const a=r()*6.28,k=eo(t/1.3);O.position.set(c.x+Math.cos(a)*(2+12*k*(.5+r()*.6))*pw,c.y+.5+k*3*r()+t*1.5,c.z+Math.sin(a)*(2+12*k*(.5+r()*.6))*pw);O.quaternion.copy(cam.quaternion);O.scale.setScalar(Math.max(.001,(1.1+r()*1.4)*Math.sin(clamp(t/1.3)*Math.PI)**.6*(1-t/1.3)*pw));O.updateMatrix();smoke.setMatrixAt(i,O.matrix)}smoke.instanceMatrix.needsUpdate=true}
const ring=new T.Mesh(new T.TorusGeometry(1,.022,8,80),new T.MeshBasicMaterial({color:new T.Color(0xffb340).multiplyScalar(2.2),transparent:true}));ring.rotation.x=Math.PI/2;S.add(ring);
const ring2=ring.clone();ring2.material=ring.material.clone();S.add(ring2);
// glowing paper portal
const portal=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:cv(256,256,g=>{const a=g.createRadialGradient(128,128,0,128,128,128);a.addColorStop(0,'#e8b85a');a.addColorStop(.4,'#8a5210');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,256,256)})}));portal.rotation.x=-Math.PI/2;portal.position.copy(PC).setY(1.35);S.add(portal);
// crayon spiral drawn in the air
const sc=[];for(let k=0;k<3;k++){const pts=[];for(let i=0;i<=150;i++){const u=i/150,a=u*Math.PI*2*3.2+k*2.1,r=11-4.5*u+Math.sin(i*1.1+k)*.35;pts.push(new T.Vector3(Math.cos(a)*r,.6+u*19+Math.sin(i*.8+k*3)*.3,Math.sin(a)*r))}const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),600,.2,6,false);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color([0xff4a10,0xff9a18,0xffd94a][k]).multiplyScalar(1.15)}));m.frustumCulled=false;S.add(m);sc.push({m,n:g.index.count,pts})}
// cracks
const crack=new T.Mesh(new T.PlaneGeometry(56,56),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:cv(1024,1024,g=>{const r=rnd(42);for(let i=0;i<15;i++){let a=i/15*6.28+r()*.3,x=512,y=512,w=15;const seg=(x,y,a,w,n)=>{for(let j=0;j<n;j++){const l=26+r()*34,nx=x+Math.cos(a)*l,ny=y+Math.sin(a)*l;g.strokeStyle='#1c0d05';g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();g.strokeStyle='#ff8a22';g.lineWidth=w*.35;g.stroke();x=nx;y=ny;a+=(r()-.5)*1.1;w*=.8;if(r()<.22&&n>3)seg(x,y,a+.9*(r()<.5?-1:1),w*.7,3)}};seg(x,y,a,w,6+r()*4)}})}));crack.rotation.x=-Math.PI/2;S.add(crack);
// floating extra pencil that draws
const hero=PK.pencil_new_a.clone();hero.visible=false;S.add(hero);
// ---------- post ----------
const rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4});const comp=new EffectComposer(R,rt);const rp=new RenderPass(S,cam);comp.addPass(rp);const bok=new BokehPass(S,cam,{focus:60,aperture:.0004,maxblur:.008});comp.addPass(bok);const bl=new UnrealBloomPass(new T.Vector2(W/2,H/2),.55,.5,.92);comp.addPass(bl);comp.addPass(new OutputPass());
const cs=(p,t,f,foc,ap)=>{cam.position.set(...p);cam.up.set(0,1,0);cam.lookAt(...t);if(cam.fov!==f){cam.fov=f}cam.updateProjectionMatrix();bok.uniforms.focus.value=foc??cam.position.distanceTo(new T.Vector3(...t));bok.uniforms.aperture.value=ap??.00025};
const shake=(t,a)=>{cam.position.x+=Math.sin(t*71)*a;cam.position.y+=Math.sin(t*93+1)*a;cam.rotateZ(Math.sin(t*57)*a*.012)};
let ov=null; // 2D overlay
const say=(txt,x,y,size,k,col='#fff',ln='#14121a',rot=-.05)=>{const s=k<1?back(k):1;ox.save();ox.translate(x,y);ox.rotate(rot);ox.scale(s*W/1280,s*W/1280);ox.font=`${size}px Bang`;ox.textAlign='center';ox.textBaseline='middle';ox.lineJoin='round';ox.lineWidth=size*.22;ox.strokeStyle=ln;ox.strokeText(txt,0,0);ox.lineWidth=size*.06;ox.strokeStyle='#fff';ox.fillStyle=col;ox.fillText(txt,0,0);ox.restore()};
const flash=(a,c='255,255,255')=>{if(a>0){ox.fillStyle=`rgba(${c},${clamp(a)})`;ox.fillRect(0,0,W,H)}};
function reset(){sparks(null);scraps(-1,PC);puff(-1,PC);ring.visible=ring2.visible=portal.visible=crack.visible=hero.visible=false;sc.forEach(s=>s.m.visible=false);clip.constant=99;glow.intensity=0;lamp.intensity=2900;moon.intensity=1.1;rim.intensity=900;props.children.forEach(o=>{if(o.userData.p){o.position.copy(o.userData.p);o.rotation.copy(o.userData.r)}});ov=null;S.environmentIntensity=.16;PK.pencil_new_a.visible=true}
props.children.forEach(o=>{o.userData.p=o.position.clone();o.userData.r=o.rotation.clone()});
let lastPage='';const pages=(d,al,ex,key)=>{const k=d+'|'+al.toFixed(2)+'|'+(key||'');if(k!==lastPage){drawPage(pg[1],d,al,ex);lastPage=k}};drawPage(pg[0],-1,0);
const idle=(t,sp=1)=>{const k=.5+.5*Math.sin(t*Math.PI*2*1.58*sp);return{hip:[0,128-14*k,0],chest:[4,232-20*k,0],head:[10,322-26*k,0],sq:1-.03*k,hl:[-72,150-14*k,-10],hr:[72,226-22*k,34]}};
const ground=1.0; // y on the notebook
const HX=8.6,HZ=8;
const film={
 intro:{len:13.0,f(t){
  if(t<2.7){const k=ss(0,2.7,t);pages(0,.9);setGBY({vis:0},t);cs([95-60*k,62-18*k,150-62*k],[4-6*k,14-10*k,-30*(1-k)],38,95-20*k,.00012);ov=()=>{flash(1-t/.5,'0,0,0');if(t>.5)say('SCHOOL. 11:59 PM.',W*.5,H*.86,50,clamp((t-.5)/.35))}}
  else if(t<5.5){const u=t-2.7;const w=u<1?0:Math.floor(u*9)%4;const blink=u>.6&&u<.72;pages(w,.92);setGBY({vis:0},t);const k=ss(0,2.8,u);cs([16-8*k,34-9*k,26-10*k],[HX-.6,1,3.5+.5*k],34,undefined,.0005);const a=ss(1.3,2.7,u);portal.visible=a>0;portal.scale.setScalar(4+6*a);portal.material.opacity=a*(.7+.3*Math.sin(t*30));glow.position.set(HX,5,4);glow.intensity=130*a;if(u>1.9)shake(t,.12*a);sparks(i=>{if(i>90||a<=0)return;const r=rnd(i*9+3);r();const q=((u*.9+r())%1);return{x:HX+(r()-.5)*13,y:1+q*9,z:4+(r()-.5)*15,s:.13*(1-q)*a}})}
  else if(t<8.0){const u=t-5.5,V0=u-.25;pages(-1,0);clip.constant=-ground;portal.visible=true;portal.scale.setScalar(9+Math.sin(t*20)*.6);portal.material.opacity=.95*(1-ss(1.6,2.3,u));glow.position.set(HX,3,HZ-3);glow.intensity=300*(1-ss(1.7,2.4,u));
   // hand punches out, then the whole body leaps
   const h=eo(u/.35)*4.2+ss(.75,1.0,u)*-1.2,j=u-1.05;let y=-14.6+h;let P={...BASE,hl:[-16,430,20],hr:[62,250,30],gl:u<.18?'fist':u<.8?'open':'fist',mic:0,face:{mouth:1,brow:.6},hyaw:.5};if(j>0){const q=clamp(j/1.25);y=lerp(-11.4,10.5,Math.sin(q*Math.PI*.55)/Math.sin(Math.PI*.55));P=mixP(P,{hl:[-120,330,0],hr:[130,330,20],fl:[-50,60,-20],fr:[60,40,20],gl:'open',gr:'open',hip:[0,150,0]},eo(j/.5))}
   setGBY({...P,x:HX,y:ground+y+(-.0),z:HZ-4,yaw:.15,roll:0},t);cs([HX+18-4*u,5+u*1.5,34-u*2],[HX,6+ss(1,1.9,u)*10,3],38,undefined,.0003);scraps(u<1.05?u-.02:u-1.05,new T.Vector3(HX,1,4),u<1.05?.75:1.2);sparks(i=>{if(i>240)return;const r=rnd(i*17+5);r();const T0=i<100?.0:1.05,q=(u-T0)/(.6+r()*.8);if(q<0||q>1)return;const a=r()*6.28,v=6+r()*16;return{x:HX+Math.cos(a)*v*eo(q),y:1+(14+r()*16)*q-14*q*q,z:4+Math.sin(a)*v*eo(q),s:.28*(1-q)}});shake(t,.35*Math.exp(-u*7)+(j>0?.4*Math.exp(-j*6):0))}
  else if(t<10.2){const u=t-8;pages(-1,0);const y=u<.3?lerp(12,0,(u/.3)**2):0,l=u-.3;let P={hl:[-120,300,0],hr:[130,300,20],gl:'open',gr:'open',mic:0,face:{mouth:1,brow:.4}};const cr={hip:[0,76,0],chest:[14,164,0],head:[34,246,0],fl:[-62,0,-26],fr:[60,0,26],hl:[-96,70,-30],hr:[86,120,40],gl:'fist',gr:'open',sq:.9,mic:0,face:{mouth:0,brow:.8}};if(l>=0)P=mixP(P,cr,eo(l/.1));if(l>.45)P=mixP({...BASE,...P},{...BASE,sq:1,hr:[80,250,50],gr:'open',mic:0,face:{mouth:0,brow:.7}},back((l-.45)/.4));
   // microphone falls from above and is caught
   const mt=l-.75;let ex={};if(mt<.38){const q=clamp(mt/.38);ex={mic:mt>-.05?1:0,micp:[80*K,lerp(26,255*K,q*q),50*K],micr:mt*16}}else P={...P,gr:'fist',mic:1,hr:[80,250-22*Math.exp(-(mt-.38)*9)*1,50]};
   setGBY({...P,...ex,x:HX-4,y:ground+y,z:HZ,yaw:lerp(-.5,.25,ss(0,2.2,u))},t);const a=lerp(-.5,.65,eo(u/2.2));cs([HX-4+Math.sin(a)*34,6+u*1.6,HZ+Math.cos(a)*34],[HX-4,7.2,HZ],36,undefined,.0003);puff(l,new T.Vector3(HX-4,1,HZ));ring.visible=l>0&&l<.6;ring.position.set(HX-4,1.6,HZ);ring.scale.setScalar(2+22*eo(l/.6));ring.material.opacity=1-clamp(l/.6);if(l>0)shake(t,.5*Math.exp(-l*8))}
  else{const u=t-10.2;pages(-1,0);const P=mixP({...BASE},{hip:[-8,122,0],chest:[-8,226,4],head:[6,318,10],hl:[128,220,62],gl:'point',hr:[34,222,60],fl:[-58,0,-20],fr:[52,0,30],face:{mouth:u%.3<.17&&u<1.7?1:.35,brow:1}},back(u/.32));setGBY({...P,x:HX-4,y:ground,z:HZ,yaw:-.62,hyaw:.98,wind:1.1},t);const k=eo(u/.5);cs([HX+7-1.5*u*.4,4.5,HZ+31-7*k-u],[HX-.5,8.6,HZ],34,undefined,.0004);ov=()=>{if(u>.3)say("LET'S BATTLE!",W*.68,H*.8,104,clamp((u-.3)/.3),'#ffd23c');flash(ss(2.45,2.8,u))}}
 }},
 mid:{len:13.6,f(t){const B=240/190;const c=Math.min(9.999,t/B),b=Math.floor(c),u=t-b*B;const X=HX-4,cc=new T.Vector3(X,ground,HZ);pages(-1,0);const pant=.5+.5*Math.sin(t*11);
  const tired={hip:[-6,96,0],chest:[22,186-6*pant,0],head:[52,256-8*pant,0],hl:[-6,96,-34],hr:[74,150,44],htilt:-.25,fl:[-50,0,-26],fr:[54,0,26],wind:.35,face:{mouth:-1,brow:-.5,open:.55}};
  const angry={hip:[-4,112,0],chest:[8,212,0],head:[22,298,6],hl:[-86,140,-34],hr:[92,140,40],gl:'fist',gr:'fist',fl:[-58,0,-26],fr:[58,0,26],wind:.8,face:{mouth:-1,brow:1.2,open:.8}};
  const power={hip:[0,132,0],chest:[-6,238,0],head:[-10,328,0],htilt:.22,hl:[-116,240,-30],hr:[116,240,40],gl:'open',gr:'open',mic:0,fl:[-44,8,-22],fr:[44,8,22],fla:-.4,fra:-.4,wind:1,face:{mouth:1,brow:1.2}};
  lamp.intensity=lerp(2500,900,ss(0,5,t));moon.intensity=lerp(1.1,.55,ss(0,5,t));
  const drawn=ss(2*B,4.2*B,t);sc.forEach((s,i)=>{const on=t>2*B&&b<8;s.m.visible=on;if(on){const e=clamp(drawn*1.1-i*.05);s.m.geometry.setDrawRange(0,Math.floor(s.n*e/3)*3);s.m.position.copy(cc);const k=b===5?2.3:1-.35*ss(7*B,8*B,t);s.m.scale.set(k,1+.15*ss(4*B,8*B,t),k);s.m.rotation.y=-(t-2*B)*(1.2+ss(4*B,8*B,t)*5)*(i%2?1:.8)}});
  if(b<2){const k=c/2;setGBY({...(k<.55?tired:mixP(tired,angry,eo((k-.55)*4))),mic:1,x:X,y:ground,z:HZ,yaw:-.3},t);if(k>.55)ov=()=>{};cs([X+13-3*k,8.5-.6*k,HZ+23-8*k],[X+1.4,8.4,HZ],34,undefined,.0006);if(k>.55)shake(t,.06)}
  else if(b<4){const v=(t-2*B),e=v/(2*B);setGBY({...angry,mic:0,x:X,y:ground,z:HZ,yaw:-.2},t);const s=sc[0],p=s.pts[Math.min(150,Math.floor(clamp(drawn*1.1)*150))].clone().applyAxisAngle(new T.Vector3(0,1,0),s.m.rotation.y).add(cc);hero.visible=true;PK.pencil_new_a.visible=false;hero.position.copy(p).add(new T.Vector3(5.5,5.2,0));hero.rotation.set(0,Math.sin(t*20)*.2,.75);cs([X+30-e*16,11+e*7,HZ+34-e*4],[X,8.5,HZ],37,undefined,.0002);glow.position.copy(p);glow.intensity=120;sparks(i=>{if(i>60)return;const r=rnd(i*5+1);r();const q=(v*1.6+r())%1;return{x:p.x+(r()-.5)*3*q,y:p.y-q*5,z:p.z+(r()-.5)*3*q,s:.16*(1-q)}})}
  else if(b<8){const v=t-4*B,e=v/(4*B),lift=2.4*ss(0,B*3,v);const ig=b>=5?clamp((t-5*B)/.25):0;glow.position.set(X,2.5,HZ+7);glow.intensity=50+110*e;
   props.children.forEach((o,i)=>{if(o===bk||o===M.desk_lamp_arm_01)return;const L=(3+((i*37)%7))*ss(1.2*B,3.5*B,v);o.position.y=o.userData.p.y+L+Math.sin(t*3+i)*.6*Math.min(1,L);o.rotation.z=o.userData.r.z+Math.sin(t*1.3+i)*.25*Math.min(1,L);o.rotation.x=o.userData.r.x+L*.05});
   setGBY({...power,x:X,y:ground+lift,z:HZ,yaw:-.3+(b===4?v*.4:0),mad:ig*(.6+.5*e),face:{mouth:.6+.5*Math.abs(Math.sin(t*14)),brow:1.3,open:1.2}},t);
   if(b===4){const a=-.9+v*1.35;cs([X+Math.sin(a)*32,8+v*3,HZ+Math.cos(a)*32],[X,9.5,HZ],40,undefined,.0002)}
   else if(b===5){cs([X+9-u*2.6,13.6+u*.4,HZ+15-u*3],[X-.3,14.2+u*.6,HZ],36,undefined,.0005);ov=()=>flash(.85-u*5,'255,190,90')}
   else if(b===6){cs([X-26+u*6,3.6,HZ+40-u*5],[X,13,HZ-4],44,undefined,.00015)}
   else{const z=u/B;cs([X+3,9,HZ+46-30*z*z],[X,12.4,HZ],lerp(48,34,z),undefined,.0003)}
   shake(t,.05+.35*e*e);sparks(i=>{const r=rnd(i*13+7);r();if(i>PN*e+60)return;const q=(t*(.5+r()*.7)+r())%1,a=r()*6.28+q*3,d=4+r()*15;return{x:X+Math.cos(a)*d*(1-.4*q),y:ground+q*24,z:HZ+Math.sin(a)*d*(1-.4*q),s:(.1+r()*.2)*Math.sin(q*3.14),h:.03+r()*.1}})}
  else{const v=t-8*B,land=clamp(v/.09);crack.visible=true;crack.position.set(X,1.62,HZ);crack.scale.setScalar(.25+.75*eo(v/.18));S.environmentIntensity=.1;
   const slam={hip:[0,72,0],chest:[18,158,4],head:[44,236,10],hl:[-88,90,-40],hr:[72,34,30],gl:'open',gr:'fist',fl:[-72,0,-26],fr:[64,0,26],mic:0,sq:.92,face:{mouth:-1,brow:1.4}},heroP={hip:[-6,120,0],chest:[-4,224,2],head:[8,314,8],hl:[-104,150,-20],hr:[60,216,58],gl:'fist',gr:'fist',fl:[-62,0,-24],fr:[56,0,28],mic:1,face:{mouth:0,brow:1.4}};
   const P=b===8?mixP({...BASE,...power},slam,land):mixP({...BASE,...slam},heroP,back(u/.3));setGBY({...P,x:X,y:ground+2.4*(1-land),z:HZ,yaw:b===8?-.35:-.7,hyaw:b===8?.75:1.02,mad:1.15},t);
   if(b===8){const k=eo(v/1.2);cs([X+24+k*5,5+k*3,HZ+32+k*5],[X,7.5,HZ],40,undefined,.0002);shake(t,1.5*Math.exp(-v*5));puff(v*.9,cc,1.7);for(const[r,d]of[[ring,0],[ring2,.12]]){r.visible=v>d&&v<d+.8;r.position.set(X,1.9,HZ);r.scale.setScalar(2+46*eo((v-d)/.8));r.material.opacity=1-clamp((v-d)/.8)}
    sparks(i=>{const r=rnd(i*23+9);r();const q=v/(.5+r()*.9);if(q>1)return;const a=r()*6.28,d=10+r()*34;return{x:X+Math.cos(a)*d*eo(q),y:ground+r()*22*q-10*q*q+.5,z:HZ+Math.sin(a)*d*eo(q),s:.42*(1-q),h:.02+r()*.1}});ov=()=>flash(1-v*7)}
   else{const w=t-9*B;cs([X+9-w*1.5,3.6,HZ+27-w*5],[X+2.2,8.9,HZ],37,undefined,.0004);sparks(i=>{if(i>150)return;const r=rnd(i*13+7);r();const q=(t*(.5+r()*.6)+r())%1;return{x:X+(r()-.5)*34,y:ground+q*20,z:HZ+(r()-.5)*22,s:.16*Math.sin(q*3.14),h:.04+r()*.07}});shake(t,.06);ov=()=>{say('ROUND 2!',W*.7,H*.77,150,clamp((w-.12)/.25),'#ff8a1e');flash(ss(.95,1.24,w))}}}
 }},
 end:{len:14.0,f(t){const X=HX-4;const pant=.5+.5*Math.sin(t*9);crack.visible=t<6;crack.scale.setScalar(.6);crack.position.set(X,1.62,HZ);
  const knee={hip:[-20,64,0],chest:[20,146-8*pant,0],head:[52,214-10*pant,0],htilt:-.2,hl:[-2,60,-36],hr:[64,22,40],mic:0,fl:[-84,0,-22],fr:[40,0,26],wind:.3,face:{mouth:.35+.3*pant,brow:-.8,open:.6}};
  if(t<3){pages(-1,0);const m=t<.9?.8-.35*t+.12*Math.sin(t*40):clamp(.48-(t-.9)*2.2);setGBY({...knee,x:X,y:ground,z:HZ,yaw:-.35,mad:Math.max(0,m)},t);cs([X+18-t*1.4,5.6,HZ+27-t*2.2],[X+1,5.4,HZ],35,undefined,.0005);puff(t-1.05,new T.Vector3(X+1.6,10,HZ),.42);ov=()=>flash(1-t*2.2)}
  else if(t<6){const u=t-3;pages(-1,0);const up=mixP({...BASE,...knee},{...BASE,...idle(t,.5),mic:0,face:{mouth:0,brow:-.5}},back(u/.6));const P=u>1?mixP({...BASE,...up},{hl:[120,226,54],gl:'thumb',gx:0,head:[14,318,6],htilt:.1,face:{mouth:u<2.3?1:0,brow:-.7,eye:u>1.5?'wink':''}},back((u-1)/.35)):up;setGBY({...P,x:X,y:ground,z:HZ,yaw:-.55,hyaw:.92},t);cs([X+7-u*.6,7.6,HZ+32-u*2.4],[X+1.6,8.4,HZ],34,undefined,.0004);ov=()=>{if(u>1.15)say('GOOD GAME!',W*.71,H*.78,112,clamp((u-1.15)/.3),'#7be36a')}}
  else if(t<8.4){const u=t-6;pages(-1,0);const run=u<.75;const x0=-15,x=run?lerp(x0,HX-6,u/.75):lerp(HX-6,HX,clamp((u-.75)/.7)),j=clamp((u-.75)/.85),y=run?Math.abs(Math.sin(u*15))*1.1:8*Math.sin(j*Math.PI*.5)*(1-j*j)*1.35-ss(.55,1,j)*18;const s=Math.sin(u*15);
   const P=run?{hip:[0,126,0],chest:[26,226,0],head:[52,312,0],fl:[-20+66*s,Math.max(0,34*Math.cos(u*15)),-14],fr:[-20-66*s,Math.max(0,-34*Math.cos(u*15)),14],hl:[20-80*s,190,-24],hr:[20+80*s,190,30],mic:0,hyaw:1.1,face:{mouth:1}}:{hip:[0,150,0],hl:[-60,390,-20],hr:[60,390,30],gl:'peace',gr:'open',fl:[-26,34,-14],fr:[30,60,14],fla:-.5,fra:-.5,mic:0,hyaw:.5,face:{mouth:1,brow:-.6,eye:'shut'}};
   if(!run)clip.constant=-ground;setGBY({...P,x,y:ground+y,z:HZ-3,yaw:run?0:-.2,vis:j<1?1:0},t);const a=ss(.4,.9,u)*(1-ss(1.75,2.3,u));portal.visible=a>0;portal.scale.setScalar(8.5*Math.max(.01,a));portal.material.opacity=a;glow.position.set(HX,3,4);glow.intensity=260*a;cs([HX-4+u*2,13,HZ+40-u*3],[lerp(-4,HX,ss(0,1,u)),7-ss(1,1.8,u)*4,3],38,undefined,.00025);scraps(u-1.5,PC,.7);if(u>1.5)shake(t,.35*Math.exp(-(u-1.5)*7));sparks(i=>{if(i>160)return;const r=rnd(i*17+5);r();const q=(u-1.5)/(.4+r()*.6);if(q<0||q>1)return;const a=r()*6.28;return{x:HX+Math.cos(a)*(4+12*q),y:1+(12+r()*10)*q-12*q*q,z:4+Math.sin(a)*(4+12*q),s:.26*(1-q)}})}
  else if(t<11.2){const u=t-8.4;setGBY({vis:0},t);const pop=u<.35?0:1;const n=u<.9?Math.floor(u*9)%4:4;pages(n,.95,u>1.2?g=>{g.save();g.translate(720,1275);g.rotate(-.08);g.font='120px Bang';g.textAlign='center';g.fillStyle='rgba(208,48,40,.9)';g.fillText('SEE YOU!',-190,40);g.restore()}:null,u>1.2?'s':'');cs([12-u,33-u*2.6,22-u*1.6],[HX-.4,1,6.2],37,undefined,.0004);portal.visible=u<.5;portal.scale.setScalar(9);portal.material.opacity=.8*(1-u*2)}
  else{const u=t-11.2;setGBY({vis:0},t);pages(4,.95,null,'e');const off=u>1.1;lamp.intensity=off?0:2500;const k=ss(0,2.8,u);cs([30+58*k,42+14*k,80+58*k],[2,8+4*k,-20*k],38,95,.0001);ov=()=>{if(u>1.35)say('TO BE CONTINUED...',W*.5,H*.84,66,clamp((u-1.35)/.3));flash(ss(2.35,2.75,u),'0,0,0')}}
 }}};
const wmk=()=>{ox.save();ox.scale(W/1280,W/1280);ox.globalAlpha=.6;ox.font='30px Pop';ox.fillStyle='#fff';ox.strokeStyle='#111';ox.lineWidth=5;ox.lineJoin='round';ox.textAlign='right';ox.strokeText('GBY',1254,42);ox.fillText('GBY',1254,42);ox.restore()};
window.film=film;window.frame=(n,t,q=.93)=>{reset();film[n].f(t);comp.render();ox.drawImage(R.domElement,0,0,W,H);if(ov)ov();wmk();return out.toDataURL('image/jpeg',q)};
// layered stills for the game stage
window.still=(kind,p,l,f,w,h)=>{reset();setGBY({vis:0},0);pages(-1,0);R.setSize(w,h);cam.aspect=w/h;const pv=[];const vis=(o,v)=>{pv.push([o,o.visible]);o.visible=v};const bg=S.background,fg=S.fog;cs(p,l,f);S.children.forEach(o=>{if(o.isLight||o===lamp.target)return;const isDesk=o===desk;vis(o,kind==='all'||(kind==='bg'&&!isDesk&&o.visible&&o!==G)||(kind!=='bg'&&isDesk))});[pm,scr,smoke,ring,ring2,portal,crack,hero,G,...sc.map(s=>s.m)].forEach(o=>o.visible=false);if(kind!=='bg'){nb.scale.setScalar(2.05);nb.position.z=6;lamp.intensity=5200;wood.color.set(0xffffff).multiplyScalar(1.5)}else moon.intensity=2.2;if(kind==='desk'){props.children.forEach(o=>vis(o,false));vis(nb,true)}if(kind==='props'){desk.children.forEach(o=>vis(o,o===props))}if(kind!=='bg'&&kind!=='all'){S.background=null;S.fog=null;R.setClearColor(0,0)}R.setRenderTarget(null);R.render(S,cam);const u=R.domElement.toDataURL('image/png');nb.scale.setScalar(1);nb.position.z=4;wood.color.set(0xffffff);pv.reverse().forEach(([o,v])=>o.visible=v);S.background=bg;S.fog=fg;return u};
window.dbg={bok,bl,comp,R,S,lamp,rt};window.ready=1;
