// DO NOT PRESS: a first person film, drawn as a pure function of time.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'rbox';
import {RoomEnvironment} from 'roomenv';
import {LINES} from './lines.js';
export const W=1920,H=1080,FPS=30;
const V=(x,y,z)=>new THREE.Vector3(x,y,z), cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ss=x=>{x=cl(x);return x*x*(3-2*x)}, ramp=(t,a,d=1)=>ss((t-a)/d), mix=(a,b,k)=>a+(b-a)*k;
const io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const hash=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const wob=(t,s=0)=>Math.sin(t*1.7+s)*.5+Math.sin(t*2.9+s*2.3)*.3+Math.sin(t*4.7+s*1.7)*.2;

/* ---------- timing ---------- */
// silence before each line, for the action that happens there
const PRE={1:6.2,2:.5,4:1.2,5:1.3,6:.9,7:.7,8:1.2,9:.7,12:1,14:.4,18:.7,19:.5,20:.6,21:1.1,22:1.3,23:.6,24:3.4,26:.3,28:1,30:1,32:1.3,33:.6,34:1.5,35:1.1,36:1.4,40:.5,41:2,42:.4,44:.7,45:.8,46:.6,49:3.6,50:.6,51:2.8,52:.6,53:3,54:.5,55:2,56:2.6,57:2.4,58:1.6};
export function timeline(tm){
  const d=LINES.map((l,i)=>tm?.d?.[i]??l[1].length/14.5+.5), s=[]; let t=0;
  d.forEach((x,i)=>{t+=PRE[i+1]??.38; s.push(t); t+=x});
  const S=n=>s[n-1], E=n=>s[n-1]+d[n-1];
  // presses 1..13
  const P=[S(24)-.55,S(28)-.5,S(29)+d[28]*.5,E(29)+.25,S(30)-.3,S(31)+d[30]*.35,S(31)+d[30]*.75,S(32)-.8,S(34)-1.1,S(35)-.65,S(36)-.9,E(48)+.45].sort((a,b)=>a-b);
  const T={d,s,S,E,P,env:tm?.env,end:E(58)+4.2,boom:E(48)+.45};
  // chapters: when the room is a different save
  T.ch=[[0,'main'],[S(49)-2.2,'calm'],[S(51)-1.6,'ruin'],[S(53)-2.9,'calm2'],[S(55)-1.7,'calm3'],[S(56)-2.3,'end'],[S(57)-2.1,'menu'],[S(58)-1.4,'water']];
  // scenes for splitting the render, always on a hard cut or a line start
  T.scenes=[0,2,4,6,8,10,12,15,18,20,22,24,26,28,30,32,34,36,38,41,44,46,49,51,53,55,57].map((n,i)=>i?Math.round((S(n)-.2)*FPS):0).concat(Math.round(T.end*FPS));
  return T;
}
/* ---------- sound cues ---------- */
export function cues(T){
  const {S,E,P}=T,c=[],a=(t,f,db=-9,pan=0,o={})=>c.push({t,f,db,pan,...o});
  a(.0,'music',-17,0,{to:S(4)-.8}); a(3.6,'click-button-medium',-10); a(3.75,'whoosh-slow-medium',-11);
  a(4.6,'room',-24,0,{to:T.boom}); a(S(2)+.3,'swish-soft',-14); a(S(3)+1,'time-clock-fast',-20,0,{len:2.2});
  a(S(4)-.4,'shimmer-medium-soft',-16); a(E(4)+.5,'notification-success-sparkle',-13);
  a(S(6)-.7,'steps',-12,0); a(S(7)-.6,'swish-soft',-14,-.3); a(S(8)-1.1,'steps',-12,.2); a(E(8)-.7,'knock',-9,.3);
  a(S(12)-.6,'swish-soft',-12); a(S(14)+.7,'swish-soft',-13); a(S(19)-.5,'steps',-13); a(S(20)+.2,'keyboard-typing-quick-short',-15,-.3);
  a(S(21)-.75,'whoosh-fast-medium',-8); a(S(21)-.05,'woodhit',-6,.4); a(S(21)+.45,'impact-medium-hard',-12,.4);
  a(S(22)-.35,'light',-7,.3); a(S(22)-.15,'digital-power-down',-14); a(S(24)-3,'light',-8,.3); a(S(24)-2.6,'riser-2s-soft',-10);
  P.forEach((t,i)=>{if(i<P.length-1)a(t,'press_'+(i%6+1),-5)}); a(P[0]+.02,'impact-deep-hard',-7); a(P[0]+.1,'notification-error-clear',-12);
  a(S(24)-.2,'digital-glitch-clear',-14); a(S(25),'music',-19,0,{to:S(36)-.4});
  a(S(26)-.05,'impact-medium-hard',-14); a(S(32)-.7,'creakwood',-7); a(S(32)-.5,'bass-rumble-long',-8); a(S(32)+.4,'floorcreak',-10,-.4);
  a(S(33)-.55,'fwhoosh',-8,-.5); a(S(33)-.2,'fire',-14,-.5,{to:S(41)-1.2});
  a(S(34)-.9,'pop-medium-in',-8); a(S(34)-.55,'cluck_1',-7,.3); a(E(34)+.1,'cluck_2',-9,.3);
  a(S(35)+1,'notification-alert-clear',-14); a(S(36)-.55,'digital-power-down',-9); a(S(36)-.3,'reverse-whoosh-long-strong',-13); a(E(36)-.3,'cluck_3',-10,-.2); a(S(38)+2.2,'cluck_4',-13,.4);
  a(E(40)+.25,'impact-heavy-hard',-4); a(E(40)+.3,'woodhit',-8,.4); a(E(40)+.6,'cluck_1',-9,.2); a(E(40)+.35,'notification-failure-deflate',-12);
  a(S(41)+1.6,'swish-soft',-12,.3); a(S(41)+2.3,'plate',-9,.3); a(S(42)+.15,'pop-medium-in',-11,.3); a(S(42)+1.2,'pop-medium-in',-13,.3);
  for(let i=0;i<4;i++)a(S(44)+1.1+i*.7,'money-coin-drop',-13+-i);
  a(S(45)-.6,'light',-11); a(S(45)-.5,'warm',-17,0,{to:S(46)-.5}); a(S(46)-.45,'bass-rumble-long',-7); a(S(47)-.3,'whoosh-fast-medium',-10);
  a(T.boom,'press_1',-4); a(T.boom+.08,'boom-drop-strong',-3);
  const g=(t)=>{a(t,'digital-glitch-clear',-9);a(t+.1,'digital-static',-18,0,{len:1})};
  g(S(49)-2.2); a(S(49)-1,'time-clock-fast',-15,0,{to:E(49)}); a(S(50)-.45,'notification-success-fanfare',-8); a(S(50)-.4,'celebration-confetti',-10); a(E(50)+.1,'celebration-applause-small',-12,0,{len:1.6});
  g(S(51)-1.6); a(S(51)-1.4,'fire',-13,-.3,{to:S(53)-2.9}); a(S(51)-1,'bass-rumble-long',-10); a(E(51)-.2,'cluck_2',-9,.3); a(E(52)-.35,'press_3',-7);
  a(S(53)-2.5,'dooropen',-7,.2); a(S(53)-1,'steps',-12); a(S(53)+2.1,'shimmer-medium-soft',-12); a(S(54)-.35,'whoosh-fast-medium',-11,-.3);
  a(S(55)-1.7,'warm',-16,0,{to:S(56)-2.3}); a(S(55)+1,'swish-soft',-12); a(E(55)-.5,'notification-success-sparkle',-11); a(S(56)-2.3,'slam',-7);
  a(S(56)+1.5,'light',-10); a(S(57)-2.1,'music',-16,0,{to:T.end-.2}); a(E(57)+.35,'click-button-medium',-10); a(E(58)-.9,'glass',-9); a(E(58)+.7,'cluck_4',-11,.4);
  return c.sort((x,y)=>x.t-y.t);
}
/* ---------- film ---------- */
export async function makeFilm(canvas,tm,opt={}){
  const T=timeline(tm),{S,E,P}=T;
  const f1=new FontFace('Lil','url(lib/lilita.woff2)'),f2=new FontFace('Nun','url(lib/nunito.woff2)',{weight:'800'});
  await Promise.all([f1.load(),f2.load()]); document.fonts.add(f1); document.fonts.add(f2);
  const w=opt.w||W,h=opt.h||H; canvas.width=w; canvas.height=h; const X=canvas.getContext('2d',{willReadFrequently:!!opt.cpu});
  const gl=document.createElement('canvas');
  const R=new THREE.WebGLRenderer({canvas:gl,antialias:true,preserveDrawingBuffer:true}); R.setPixelRatio(1); R.setSize(w,h,false);
  R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap; R.toneMapping=THREE.NeutralToneMapping;
  const sc=new THREE.Scene(), cam=new THREE.PerspectiveCamera(60,w/h,.03,40); sc.background=new THREE.Color(0x050608);
  sc.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture; sc.add(cam);
  /* textures */
  const tl=new THREE.TextureLoader(), raw={};
  await Promise.all(['herringbone_parquet','painted_plaster_wall','oak_veneer_01','wood_table_001'].flatMap(n=>['d','n','r'].map(async k=>{raw[n+k]=await tl.loadAsync(`tex/${n}_${k}.jpg`)})));
  const tex=(n,k,rx,ry)=>{const t=raw[n+k].clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;if(k=='d')t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
  const pbr=(n,rx,ry,o={})=>new THREE.MeshStandardMaterial({map:tex(n,'d',rx,ry),normalMap:tex(n,'n',rx,ry),roughnessMap:tex(n,'r',rx,ry),envMapIntensity:.35,...o});
  const std=(c,r=.5,m=0,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:.6,...o});
  const add=(p,g,m,x=0,y=0,z=0,sh=1)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(sh){o.castShadow=true}o.receiveShadow=true;p.add(o);return o};
  const box=(a,b,c)=>new THREE.BoxGeometry(a,b,c), rb=(a,b,c,r=.02)=>new RoundedBoxGeometry(a,b,c,3,r), cy=(a,b,c,n=32)=>new THREE.CylinderGeometry(a,b,c,n), sp=(r,a=32,b=20)=>new THREE.SphereGeometry(r,a,b), grp=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
  const canTex=(cw,ch)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return{c,x:c.getContext('2d'),t}};
  /* room */
  const oakM=pbr('oak_veneer_01',1,1), darkW=pbr('wood_table_001',1,1), trimM=std(0xf1e7d3,.55), gold=std(0xc99a3f,.32,.85,{envMapIntensity:1}), chrome=std(0xd9dde2,.18,1,{envMapIntensity:1.1}), black=std(0x15161a,.5);
  function room(x0,z0,wall,wains,doorHole){
    const g=grp(sc,x0,0,z0), wm=(rx,ry)=>pbr('painted_plaster_wall',rx,ry,{color:wall}), wn=std(wains,.6);
    const fl=add(g,new THREE.PlaneGeometry(6,6),pbr('herringbone_parquet',2.4,2.4,{envMapIntensity:.5}),0,0,0,0);fl.rotation.x=-Math.PI/2;
    const ce=add(g,new THREE.PlaneGeometry(6,6),std(0xe9e2d4,.95),0,3,0,0);ce.rotation.x=Math.PI/2;
    const side=(ry,x,z)=>{const s=grp(g,x,0,z);s.rotation.y=ry;add(s,new THREE.PlaneGeometry(6,3),wm(2,1),0,1.5,0,0);add(s,box(6,.95,.03),wn,0,.475,.015,0);add(s,box(6,.05,.06),trimM,0,.96,.03,0);add(s,box(6,.13,.05),trimM,0,.065,.025,0);add(s,box(6,.09,.08),trimM,0,2.955,.04,0);for(let i=0;i<8;i++){add(s,box(.56,.6,.012),std(new THREE.Color(wains).multiplyScalar(.88),.65),-2.62+i*.75,.52,.032,0)}return s};
    side(Math.PI/2,-3,0);side(-Math.PI/2,3,0);side(Math.PI,0,3);
    if(!doorHole){side(0,0,-3)}else{ // door opening between x 1.4 and 2.4, 2.1 high
      const s=grp(g,0,0,-3),seg=(a,b,y0,y1)=>{const q=new THREE.PlaneGeometry(b-a,y1-y0),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(a+3+u.getX(i)*(b-a))/6,(y0+u.getY(i)*(y1-y0))/3);add(s,q,wm(2,1),(a+b)/2,(y0+y1)/2,0,0)};
      seg(-3,1.4,0,3);seg(2.4,3,0,3);seg(1.4,2.4,2.1,3);
      for(const [a,b] of [[-3,1.32],[2.48,3]]){const l=b-a,m=(a+b)/2;add(s,box(l,.95,.03),wn,m,.475,.015,0);add(s,box(l,.05,.06),trimM,m,.96,.03,0);add(s,box(l,.13,.05),trimM,m,.065,.025,0)}
      for(let i=0;i<6;i++)add(s,box(.56,.6,.012),std(new THREE.Color(wains).multiplyScalar(.88),.65),-2.62+i*.72,.52,.032,0);
      add(s,box(6,.09,.08),trimM,0,2.955,.04,0);
      add(s,box(.1,2.2,.14),darkW,1.36,1.1,0);add(s,box(.1,2.2,.14),darkW,2.44,1.1,0);add(s,box(1.18,.1,.14),darkW,1.9,2.15,0);
    } return g}
  const A=room(0,0,0xc4dcd3,0x2f6b66,true), B=room(1.9,-6.02,0xf2c9a0,0xb5564a,false); // second room
  const bw=add(B,new THREE.PlaneGeometry(1,2.1),new THREE.MeshBasicMaterial({color:0x000000}),0,0,0,0);bw.visible=false;
  B.children.slice().forEach(o=>{if(o.isGroup&&Math.abs(o.rotation.y-Math.PI)<.01)o.visible=false}); // its near wall is ours
  /* lamp */
  const lampG=grp(sc,0,3,-.5);add(lampG,cy(.012,.012,.5,8),black,0,-.25,0,0);const shade=add(lampG,new THREE.CylinderGeometry(.09,.34,.24,40,1,true),std(0xe4574a,.45,.1,{side:THREE.DoubleSide}),0,-.58,0,0);const bulbM=new THREE.MeshBasicMaterial({color:0xffe9c0});add(lampG,sp(.075),bulbM,0,-.64,0,0);
  const key=new THREE.SpotLight(0xffe2b8,60,9,1.12,.65,1.6);key.position.set(.25,2.62,.1);key.target.position.set(0,.4,-1.1);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.02;key.shadow.radius=5;sc.add(key,key.target);
  const hemi=new THREE.HemisphereLight(0xfff3df,0x8a6b52,1.1);sc.add(hemi);
  const fill=new THREE.PointLight(0xfff0dc,5,8,1.6);fill.position.set(.5,2.1,2.3);sc.add(fill);
  const redL=new THREE.PointLight(0xff2a1a,0,5,1.6);redL.position.set(0,1.35,-.85);sc.add(redL);
  const fireL=new THREE.PointLight(0xff8a30,0,5,1.7);fireL.position.set(-2.1,1.25,-.75);sc.add(fireL);
  const bL=new THREE.PointLight(0xffe6c4,0,9,1.4);bL.position.set(1.9,2.5,-5.4);sc.add(bL);
  /* the button */
  function button(col,x,z,parent=sc){
    const g=grp(parent,x,0,z);
    add(g,rb(.62,.08,.62,.02),black,0,.04,0);add(g,cy(.2,.25,.78,40),std(0xe9e4da,.45),0,.47,0);
    const hz=canTex(512,64);for(let i=-1;i<17;i++){hz.x.fillStyle=i%2?'#f2c21a':'#1a1a1c';hz.x.beginPath();hz.x.moveTo(i*32,64);hz.x.lineTo(i*32+32,0);hz.x.lineTo(i*32+64,0);hz.x.lineTo(i*32+32,64);hz.x.fill()}hz.t.needsUpdate=true;
    add(g,cy(.33,.33,.1,48),[std(0xffffff,.5,0,{map:hz.t}),black,black],0,.89,0);add(g,cy(.3,.32,.05,48),chrome,0,.965,0);
    const tor=add(g,new THREE.TorusGeometry(.245,.022,14,48),chrome,0,.995,0);tor.rotation.x=Math.PI/2;
    const cap=grp(g,0,.99,0),mat=new THREE.MeshPhysicalMaterial({color:col,roughness:.38,clearcoat:.8,clearcoatRoughness:.12,envMapIntensity:.45,emissive:col,emissiveIntensity:.05});
    const dome=add(cap,new THREE.SphereGeometry(.225,48,32,0,Math.PI*2,0,Math.PI/2),mat);dome.scale.y=.95;
    const face=grp(cap),on=(th,ph,r=.225)=>{const o=grp(face);o.position.set(Math.sin(th)*Math.cos(ph)*r,Math.sin(ph)*r*.95,Math.cos(th)*Math.cos(ph)*r);o.lookAt(o.position.clone().multiplyScalar(3));return o};
    const eyeM=std(0x140a0c,.12,0,{envMapIntensity:1.2}),wh=new THREE.MeshBasicMaterial({color:0xffffff}),lid=std(0x7d0f0f,.5),eyes=[],arcs=[],brows=[];
    for(const s of[-1,1]){const e=on(s*.36,.66);const b=add(e,sp(.04),eyeM,0,0,0,0);b.scale.set(.8,1.15,.3);const hl=add(e,sp(.012,12,8),wh,.011,.019,.009,0);add(e,sp(.005,10,8),wh,-.009,-.014,.012,0);eyes.push(e);
      const a=on(s*.36,.64);const ar=add(a,new THREE.TorusGeometry(.026,.007,10,20,Math.PI),eyeM,0,-.006,.012,0);arcs.push(a);
      const br=on(s*.34,.93,.232);const bm=add(br,new THREE.CapsuleGeometry(.007,.05,6,10),eyeM,0,0,.002,0);bm.rotation.z=Math.PI/2+s*.5;brows.push(br);
      const bl=on(s*.66,.45,.2265);const bb=add(bl,new THREE.CircleGeometry(.024,24),new THREE.MeshBasicMaterial({color:0xff9a8a,transparent:true,opacity:.6}),0,0,.008,0);bb.scale.y=.6}
    const m=on(0,.42),mo=add(m,sp(.03),std(0x4a0710,.6),0,0,0,0),smile=add(m,new THREE.TorusGeometry(.026,.006,10,24,Math.PI),eyeM,0,.016,.007,0);smile.rotation.z=Math.PI;const tg=add(m,sp(.016),std(0xff7f86,.5),0,-.012,.008,0);
    return{g,cap,mat,eyes,arcs,brows,mo,smile,tg,face}}
  const BT=button(0xa80200,0,-1.2), B2=button(0x1f6fe0,1.9,-6.6);
  function setBtn(b,o){ // o: press env mood blink look
    const sq=o.press||0;b.cap.position.y=.99-.1*sq;b.cap.scale.set(1+.1*sq+.02*o.env,1-.28*sq+.05*o.env,1+.1*sq+.02*o.env);
    const happy=o.mood=='happy',bl=o.blink?.08:1;b.eyes.forEach((e,i)=>{e.visible=!happy;e.scale.set(1,o.mood=='evil'?bl*.62:bl,1)});b.arcs.forEach(a=>a.visible=happy);b.brows.forEach(x=>x.visible=o.mood=='evil');
    const op=o.env;b.mo.scale.set(.7+.5*op,.12+1.0*op,.35);b.mo.visible=op>.08;b.tg.visible=op>.3;b.tg.scale.set(1,.7*op,.5);b.smile.visible=op<=.08;b.face.rotation.y=o.look||0}
  /* portrait */
  const pg=grp(sc,-1.55,1.88,-2.95);const pc=canTex(480,600);add(pg,new THREE.PlaneGeometry(.8,1),std(0xffffff,.55,0,{map:pc.t,envMapIntensity:.25}),0,0,.03,0);
  for(const[a,b,x,y]of[[.98,.09,0,.54],[.98,.09,0,-.54],[.09,1.0,-.445,0],[.09,1.0,.445,0]])add(pg,rb(a,b,.09,.022),gold,x,y,.04);
  for(const x of[-1,1])for(const y of[-1,1])add(pg,sp(.065),gold,x*.445,y*.54,.06);
  add(pg,rb(.34,.07,.02,.008),gold,0,-.66,.02);const pl=canTex(256,52);pl.x.fillStyle='#caa04a';pl.x.fillRect(0,0,256,52);pl.x.fillStyle='#3a2608';pl.x.font='30px Lil';pl.x.textAlign='center';pl.x.fillText('THE NARRATOR',128,37);pl.t.needsUpdate=true;add(pg,new THREE.PlaneGeometry(.32,.062),std(0xffffff,.4,.3,{map:pl.t}),0,-.66,.032,0);
  function portrait(t,env,mood,lx,ly){const x=pc.x;x.save();x.clearRect(0,0,480,600);let g=x.createRadialGradient(240,250,40,240,300,420);g.addColorStop(0,mood=='rage'?'#d9583a':'#7a9a7c');g.addColorStop(1,mood=='rage'?'#4d0f0c':'#22382f');x.fillStyle=g;x.fillRect(0,0,480,600);
    x.globalAlpha=.10;for(let i=0;i<90;i++){x.strokeStyle=hash(i)>.5?'#fff':'#000';x.lineWidth=5+hash(i+9)*9;const a=hash(i*3)*480,b=hash(i*5)*600;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+30,b+hash(i)*40,a+80*hash(i*7),b+60);x.stroke()}x.globalAlpha=1;
    const sh=mood=='rage'?Math.sin(t*70)*5:0;x.translate(240+sh,0);
    x.fillStyle='#232c47';x.beginPath();x.moveTo(-190,600);x.quadraticCurveTo(-180,470,-60,445);x.lineTo(60,445);x.quadraticCurveTo(180,470,190,600);x.fill();x.fillStyle='#f3ecdd';x.beginPath();x.moveTo(-48,445);x.lineTo(48,445);x.lineTo(0,590);x.fill();
    x.fillStyle='#8c1d2c';for(const s of[-1,1]){x.beginPath();x.moveTo(0,472);x.lineTo(s*62,446);x.lineTo(s*62,500);x.fill()}x.fillStyle='#b32b3c';x.beginPath();x.arc(0,473,14,0,7);x.fill();
    x.fillStyle='#50545e';x.fillRect(-46,372,92,76);x.fillStyle='#d3a548';x.fillRect(-58,362,116,26);
    g=x.createRadialGradient(-45,170,10,0,235,170);g.addColorStop(0,'#f2f3f5');g.addColorStop(.55,mood=='rage'?'#d98d83':'#a9afba');g.addColorStop(1,'#565b67');x.fillStyle=g;x.beginPath();x.ellipse(0,228,142,150,0,0,7);x.fill();
    x.save();x.clip();x.strokeStyle='rgba(40,44,54,.28)';x.lineWidth=3;for(let i=-20;i<21;i++){x.beginPath();x.moveTo(i*17-160,60);x.lineTo(i*17+160,400);x.moveTo(i*17+160,60);x.lineTo(i*17-160,400);x.stroke()}x.restore();
    x.fillStyle='#d3a548';x.fillRect(-146,262,292,16);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(-146,264,292,4);
    const ang=mood=='rage'?-.42:mood=='sad'?.36:mood=='sus'?-.2:.05;
    for(const s of[-1,1]){x.save();x.translate(s*52,196);if(mood=='out'){x.strokeStyle='#1a1a22';x.lineWidth=11;x.lineCap='round';x.beginPath();x.moveTo(-20,-20);x.lineTo(20,20);x.moveTo(20,-20);x.lineTo(-20,20);x.stroke()}else{const bl=(t*.31+.2)%1<.03?.1:1;x.scale(1,mood=='sus'?bl*.6:bl);x.fillStyle='#fff';x.beginPath();x.ellipse(0,0,31,36,0,0,7);x.fill();x.fillStyle='#1a1a22';x.beginPath();x.arc(lx*14,ly*14,mood=='rage'?9:15,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(lx*14+5,ly*14-6,5,0,7);x.fill()}x.restore();
      x.save();x.translate(s*54,mood=='rage'?152:140);x.rotate(s*ang);x.fillStyle='#2b211c';x.beginPath();x.roundRect(-36,-8,72,16,8);x.fill();x.restore()}
    const mo=mood=='out'?.25:env;x.fillStyle='#3b0d12';x.beginPath();x.ellipse(0,322+mo*10,20+mo*28,4+mo*36,0,0,7);x.fill();if(mo>.35){x.fillStyle='#d8656a';x.beginPath();x.ellipse(0,336+mo*22,16+mo*12,mo*13,0,0,7);x.fill()}
    x.fillStyle='#2b211c';x.beginPath();x.moveTo(0,290);x.bezierCurveTo(30,270,70,285,96,300);x.quadraticCurveTo(112,296,110,276);x.bezierCurveTo(128,312,92,330,60,322);x.bezierCurveTo(34,318,14,312,0,304);x.bezierCurveTo(-14,312,-34,318,-60,322);x.bezierCurveTo(-92,330,-128,312,-110,276);x.quadraticCurveTo(-112,296,-96,300);x.bezierCurveTo(-70,285,-30,270,0,290);x.fill();
    if(mood=='sad'||mood=='rage'){x.fillStyle='#9fdcf5';const q=(t*.7)%1;x.beginPath();x.ellipse(118,150+q*90,9,14,0,0,7);x.fill()}
    x.restore();pc.t.needsUpdate=true}
  /* speaker + sign + switch + door */
  const spk=grp(sc,.45,2.86,-2.86),spkB=grp(spk,0,-.2,0);add(spk,box(.05,.1,.05),black,0,-.02,0,0);add(spkB,rb(.62,.3,.2,.04),oakM);const gr=canTex(256,128);gr.x.fillStyle='#2a2320';gr.x.fillRect(0,0,256,128);gr.x.fillStyle='#8b7355';for(let i=0;i<32;i++)for(let j=0;j<16;j++){gr.x.beginPath();gr.x.arc(i*8+4,j*8+4,2.1,0,7);gr.x.fill()}gr.t.needsUpdate=true;const cone=add(spkB,rb(.52,.21,.02,.01),std(0xffffff,.8,0,{map:gr.t}),0,0,.1,0);const led=new THREE.MeshBasicMaterial({color:0x35e06a});add(spkB,sp(.013,12,8),led,.27,-.115,.105,0);
  const wire=add(spk,cy(.008,.008,1,6),black,0,-.5,0,0);wire.visible=false;
  const sg=canTex(640,250),sign=grp(sc,.28,2.02,-2.97);add(sign,rb(1.12,.46,.03,.012),darkW,0,0,.01);add(sign,new THREE.PlaneGeometry(1.06,.41),std(0xffffff,.6,0,{map:sg.t,envMapIntensity:.2}),0,0,.03,0);let sgK='';
  function setSign(n,alt){const k=n+'|'+alt;if(k===sgK)return;sgK=k;const x=sg.x;x.fillStyle='#f6f0e0';x.fillRect(0,0,640,250);x.fillStyle='#1e6b4a';x.fillRect(0,0,640,58);x.fillStyle='#fff';x.font='36px Lil';x.textAlign='center';x.fillText('THIS ROOM HAS GONE',320,42);x.fillStyle='#1b1b1e';for(let i=0;i<4;i++){x.beginPath();x.roundRect(132+i*96,74,86,108,10);x.fill()}x.fillStyle=n?'#f6f0e0':'#ff5a48';x.font='92px Lil';const s=String(n).padStart(4,'0');for(let i=0;i<4;i++)x.fillText(s[i],175+i*96,160);x.fillStyle='#1b1b1e';x.font='32px Lil';x.fillText('DAYS WITHOUT A PRESS',320,226);sg.t.needsUpdate=true}
  const sw=grp(sc,1.14,1.3,-2.97);add(sw,rb(.1,.15,.02,.008),trimM);const swk=add(sw,rb(.035,.06,.025,.008),std(0xffffff,.3),0,0,.014,0);
  const door=grp(sc,1.41,0,-2.99);add(door,box(.98,2.09,.05),pbr('oak_veneer_01',1,1.6,{color:0xc98d5c}),.49,1.045,0);for(const y of[.55,1.5])for(const z of[-1,1]){add(door,rb(.68,y<1?.72:.86,.02,.01),pbr('oak_veneer_01',.8,1,{color:0xa86f44}),.49,y,z*.025,0)}add(door,sp(.038),gold,.88,1.0,.075);add(door,cy(.012,.012,.1,10),gold,.88,1,.05,0).rotation.x=Math.PI/2;add(door,cy(.045,.045,.012,24),gold,.88,1,.03,0).rotation.x=Math.PI/2;
  /* wall clock on the left wall, plant */
  const clk=grp(sc,-2.97,2.0,.3);clk.rotation.y=Math.PI/2;add(clk,cy(.24,.24,.05,48),darkW).rotation.x=Math.PI/2;const cf=canTex(256,256);cf.x.fillStyle='#fbf6ea';cf.x.fillRect(0,0,256,256);cf.x.fillStyle='#1b1b1e';for(let i=0;i<12;i++){cf.x.save();cf.x.translate(128,128);cf.x.rotate(i*Math.PI/6);cf.x.fillRect(-4,-112,8,i%3?16:28);cf.x.restore()}cf.t.needsUpdate=true;add(clk,new THREE.CircleGeometry(.21,48),std(0xffffff,.6,0,{map:cf.t}),0,0,.028,0);const hh=grp(clk,0,0,.034),mh=grp(clk,0,0,.038);add(hh,box(.018,.11,.006),black,0,.05,0,0);add(mh,box(.012,.17,.006),std(0xc0281e,.5),0,.08,0,0);
  const plant=grp(sc,2.55,0,-2.4);add(plant,cy(.17,.13,.3,28),std(0xcf6a3d,.8),0,.15,0);const leafM=std(0x3f8f4a,.6,0,{side:THREE.DoubleSide});for(let i=0;i<16;i++){const l=grp(plant,0,.3,0);l.rotation.set(0,i*2.4,0);const m=add(l,sp(.1,14,10),leafM,.12+.04*(i%3),.16+.045*i,0);m.scale.set(1.25,.12,.55);m.rotation.z=.75-.03*i}
  add(sc,(()=>{const c=new THREE.CircleGeometry(1.15,56);return c})(),std(0xb9443a,.95),0,.006,-.95,0).rotation.x=-Math.PI/2;const rug2=add(sc,new THREE.RingGeometry(.86,.94,56),std(0xf0d9a8,.95),0,.009,-.95,0);rug2.rotation.x=-Math.PI/2;
  /* table, chair, lamp, papers */
  const table=grp(sc,-2.25,0,-.75);add(table,rb(.95,.05,1.5,.015),darkW,0,.76,0);for(const x of[-.4,.4])for(const z of[-.66,.66])add(table,box(.06,.74,.06),darkW,x,.37,z);
  const papers=[];for(let i=0;i<7;i++){const c=canTex(128,176);c.x.fillStyle='#fdfaf0';c.x.fillRect(0,0,128,176);c.x.fillStyle='#3c3c44';c.x.font='15px Lil';c.x.fillText('SCRIPT p.'+(i+1),12,22);for(let j=0;j<10;j++)c.x.fillRect(12,36+j*13,60+hash(i*9+j)*44,4);c.t.needsUpdate=true;const p=add(sc,new THREE.PlaneGeometry(.21,.29),std(0xffffff,.9,0,{map:c.t,side:THREE.DoubleSide}),0,0,0);p.userData={x:-2.15+.12*(hash(i)-.5)*2,y:.79+i*.004,z:-.55+(hash(i+3)-.5)*.5,r:(hash(i+5)-.5)*1.1};papers.push(p)}
  const mug=grp(sc);add(mug,cy(.045,.04,.1,24),std(0xf4f0e6,.35),0,.05,0);add(mug,new THREE.TorusGeometry(.028,.008,8,16),std(0xf4f0e6,.35),.055,.05,0);
  const chair=grp(sc);{const s=grp(chair,0,-.45,0);add(s,rb(.44,.05,.44,.015),oakM,0,.46,0);for(const x of[-.18,.18])for(const z of[-.18,.18])add(s,cy(.02,.016,.46,12),oakM,x,.23,z);for(const x of[-.18,.18])add(s,cy(.018,.02,.5,12),oakM,x,.72,-.19);add(s,rb(.42,.12,.025,.01),oakM,0,.9,-.19);add(s,rb(.4,.06,.02,.01),oakM,0,.7,-.19);add(s,rb(.38,.04,.38,.02),std(0xd8a23a,.9),0,.5,0)}
  /* fire */
  const ft=canTex(64,64);{const g=ft.x.createRadialGradient(32,36,2,32,34,30);g.addColorStop(0,'rgba(255,240,170,1)');g.addColorStop(.35,'rgba(255,150,40,.75)');g.addColorStop(1,'rgba(200,30,0,0)');ft.x.fillStyle=g;ft.x.fillRect(0,0,64,64);ft.t.needsUpdate=true}
  const flames=[];for(let i=0;i<26;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ft.t,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sc.add(s);flames.push(s)}
  const st=canTex(64,64);{const g=st.x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(70,62,60,.5)');g.addColorStop(1,'rgba(70,62,60,0)');st.x.fillStyle=g;st.x.fillRect(0,0,64,64);st.t.needsUpdate=true}
  const smoke=[];for(let i=0;i<16;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:st.t,depthWrite:false,transparent:true}));sc.add(s);smoke.push(s)}
  /* chicken */
  const ck=grp(sc),ckB=grp(ck,0,.22,0),wM=std(0xfaf5ea,.85),oM=std(0xf0a022,.55),rM=std(0xd8261c,.55);const bd=add(ckB,sp(.15),wM);bd.scale.set(.85,.9,1.12);const tail=grp(ckB,0,.08,-.14);for(let i=-1;i<2;i++){const f=add(tail,sp(.07,16,12),wM,i*.03,.06,-.04);f.scale.set(.35,1.2,.7);f.rotation.set(-.5,0,i*.35)}const ckH=grp(ckB,0,.12,.11);const nk=add(ckH,cy(.05,.085,.15,20),wM,0,.03,0);nk.rotation.x=.25;add(ckH,sp(.067),wM,0,.13,.03);const bk=add(ckH,new THREE.ConeGeometry(.024,.065,16),oM,0,.12,.115);bk.rotation.x=Math.PI/2;for(let i=0;i<3;i++)add(ckH,sp(.024,14,10),rM,0,.2-Math.abs(i-1)*.012,-.0+i*.028);const wt=add(ckH,sp(.018,12,10),rM,0,.075,.095);wt.scale.y=1.5;for(const s of[-1,1])add(ckH,sp(.0125,12,8),eyeMat(),s*.052,.145,.062,0);const wings=[-1,1].map(s=>{const w=grp(ckB,s*.115,.04,0);const m=add(w,sp(.1,18,12),wM,s*.012,-.04,-.01);m.scale.set(.25,.65,1);return w});const legs=[-1,1].map(s=>{const l=grp(ckB,s*.05,-.1,0);add(l,cy(.009,.009,.13,8),oM,0,-.06,0);add(l,box(.05,.01,.07),oM,0,-.117,.015);return l});
  function eyeMat(){return std(0x101014,.15)}
  /* fritters on a string tray */
  const tray=grp(sc);add(tray,cy(.17,.13,.025,40),std(0xf2efe8,.3),0,0,0);const tr=add(tray,new THREE.TorusGeometry(.165,.009,10,40),std(0x3f7fb5,.4),0,.014,0);tr.rotation.x=Math.PI/2;for(let i=0;i<3;i++){const a=i*2.094,s=add(tray,cy(.003,.003,1,5),std(0xe8dcc0,.9),Math.cos(a)*.08,.47,Math.sin(a)*.08,0);s.lookAt(s.position.clone().add(V(0,0,0)));s.rotation.set(Math.sin(a)*-.17,0,Math.cos(a)*.17)}
  const frit=[0,1].map(k=>{const q=new THREE.IcosahedronGeometry(.062,4),p=q.attributes.position;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),n=1+.16*Math.sin(v.x*90+k)*Math.sin(v.y*110)*Math.sin(v.z*95+k*2)+.1*Math.sin(v.x*210)*Math.cos(v.z*190);v.multiplyScalar(n);p.setXYZ(i,v.x*1.15,v.y*.75,v.z)}q.computeVertexNormals();return add(tray,q,std(0xa8560c,.7,0,{envMapIntensity:.3}),k?.055:-.05,.055,k?.03:-.01)});const chil=[0,1].map(k=>{const m=add(tray,new THREE.CapsuleGeometry(.011,.07,8,12),std(k?0x3d9a35:0xcf2a1d,.3),-.02+k*.05,.03,.09);m.rotation.set(Math.PI/2,0,.6+k*.7);return m});
  /* mic, glass */
  const mic=grp(sc);add(mic,sp(.052),std(0xaeb4be,.4,.7),0,.12,0);add(mic,new THREE.TorusGeometry(.051,.007,8,32),gold,0,.115,0).rotation.x=Math.PI/2;add(mic,cy(.034,.022,.2,24),black,0,0,0);
  const glass=grp(sc);add(glass,cy(.055,.045,.15,32),new THREE.MeshPhysicalMaterial({color:0xe8f6ff,roughness:.05,transparent:true,opacity:.32,envMapIntensity:1.6,side:THREE.DoubleSide}),0,.075,0,0);add(glass,cy(.05,.043,.11,32),new THREE.MeshPhysicalMaterial({color:0x8fd3f5,roughness:.05,transparent:true,opacity:.6,envMapIntensity:1.2}),0,.06,0,0);
  /* rubble */
  const rub=grp(sc);for(let i=0;i<34;i++){const s=.06+hash(i)*.2,m=add(rub,new THREE.DodecahedronGeometry(s,0),i%3?std(0xd9d2c4,.95):oakM,(hash(i+50)-.5)*5.2,s*.5,(hash(i+90)-.5)*4.6-.4);m.rotation.set(hash(i)*6,hash(i+1)*6,0);m.scale.y=.6}for(let i=0;i<5;i++){const m=add(rub,box(.12,.05,1.5+hash(i)),darkW,(hash(i+20)-.5)*4,.5,-2.4+hash(i+31)*1.6);m.rotation.set(.75+hash(i)*.3,hash(i+7)*6,.2)}
  /* gloved hand: finger points along -z */
  const hand=grp(sc),gM=std(0xfbfaf5,.62),lnM=std(0x222226,.7);const palm=add(hand,sp(.062,28,20),gM);palm.scale.set(.95,.62,1.1);const cap=(r,l,x,y,z,rx=0,ry=0)=>{const g=grp(hand,x,y,z);g.rotation.set(rx,ry,0);const m=add(g,new THREE.CapsuleGeometry(r,l,8,16),gM,0,0,-l/2);m.rotation.x=Math.PI/2;return g};
  const idx=cap(.0215,.085,-.028,.006,-.045,-.04,.05),cur=[0,1].map(i=>{const g=cap(.0215,.045,.008+i*.034,.004,-.045,-.35);const t=grp(g,0,0,-.05);const m=add(t,new THREE.CapsuleGeometry(.0205,.032,8,16),gM,0,-.02,.004);return g}),th=cap(.021,.05,-.052,-.012,.005,-.2,.75);
  for(const x of[-.02,.005,.03]){const l=add(hand,new THREE.CapsuleGeometry(.0028,.035,4,8),lnM,x,.0385,.005,0);l.rotation.x=Math.PI/2}const cuff=add(hand,new THREE.TorusGeometry(.043,.018,14,28),gM,0,0,.075);const slv=add(hand,cy(.045,.06,.75,24),std(0x2e4a8c,.85),0,0,.455);slv.rotation.x=Math.PI/2;
  const TIP=V(-.0325,.006,-.175);
  /* confetti */
  const conf=[];for(let i=0;i<90;i++){const m=add(sc,new THREE.PlaneGeometry(.035,.022),new THREE.MeshBasicMaterial({color:[0xf2c21a,0xe0170f,0x2f8f86,0xffffff,0x3f7fd5][i%5],side:THREE.DoubleSide}),0,0,0,0);conf.push(m)}

  /* ---------- camera keys: [time, pos, look, fov, blend seconds (0 = cut)] ---------- */
  const eye=1.6,wide=[[0,eye,1.95],[.1,1.45,-3],58],pt=[[-1.35,1.78,-1.35],[-1.55,1.86,-3],48],bc=[[.12,1.42,-.42],[0,1.09,-1.2],44],bl=[[-.22,1.27,-.5],[0,1.1,-1.2],42];
  const K=[];const k=(t,c,b=1.1,o={})=>K.push({t,p:V(...c[0]),l:V(...c[1]),f:c[2],b,...o});
  k(0,[[2.2,1.95,2.2],[-1.15,1.25,-2],56],0);k(4.05,[[0,.55,2.3],[0,.2,-1],64],0);k(4.6,wide,1.7);k(S(2)-.1,[[0,1.58,.45],[0,1.12,-1.2],50],1.5);k(S(3),wide,1.3);k(E(3)-.3,[[0,eye,1.9],[-.6,2.0,-3],56],1.1);
  k(S(4)-.8,[[0,1.55,.6],[0,1.1,-1.2],46],.9);k(S(4)+.7,bc,1.2);k(S(5)-1,wide,1);k(S(6)-.7,[[-1.1,eye,1.0],[-2.4,1.2,-.9],60],1.5);k(S(7)-.7,pt,1.3);k(S(8)-1.1,[[1.75,1.55,-1.35],[1.9,1.35,-3],56],1.5);k(E(8)-1.1,[[1.85,1.5,-1.95],[1.95,1.15,-3],56],.7);
  k(S(9)-.6,[[.75,1.5,-.55],[0,1.08,-1.2],46],1);k(S(9)+1.2,bc,1.2);k(S(10)-.15,[[.1,1.5,-.2],[0,1.1,-1.2],46],.4);k(S(10)+1.5,[[-.5,1.6,.1],[-1.5,1.85,-3],52],.9);k(S(11)-.1,bl,1);k(S(12)-.8,[[.05,1.55,.05],[0,1.15,-1.2],54],1);
  k(S(13)-.2,bc,.8);k(S(14),[[0,1.6,1.1],[-.35,1.5,-3],58],1.2);k(S(15)-.2,[[-.1,1.2,-.45],[0,1.11,-1.2],40],1);k(S(16)-.2,[[-.4,1.62,.5],[-1.3,1.8,-3],50],1);k(S(17)-.2,bl,.9);k(S(18)-.6,[[-.9,1.75,-1.2],[-1.55,1.92,-3],42],1);k(S(19)-.6,[[.5,1.6,1.5],[0,1.1,-1.2],52],1.1);
  k(S(20)-.5,[[-1.55,1.55,-.1],[-2.2,.85,-.7],52],1.1);k(S(20)+2.2,[[-1.3,1.7,-.5],[-1.55,1.85,-3],50],.9);k(S(21)-1.1,[[.1,1.55,1.5],[.95,.9,-1.2],62],.7);k(S(21)+1.1,[[.1,1.55,1.5],[.6,1.2,-3],60],.8);k(S(22)-1,[[1.05,1.5,-1.8],[1.14,1.32,-3],50],.7);k(S(22)+.3,[[.2,1.55,.6],[-.7,1.6,-3],54],1.3);
  k(S(23)-.3,bl,1);k(S(24)-2.9,[[0,1.52,-.15],[0,1.13,-1.2],50],1.1);k(P[0]+.12,[[0,1.6,.35],[0,1.35,-1.6],62],.35);k(S(24)+.35,[[-.7,1.68,-.9],[-1.55,1.88,-3],50],.6);k(S(25)-.1,bc,.6);
  k(S(26)-.2,[[-1.2,1.7,-1.4],[-1.55,1.92,-3],44],.6);k(S(27)-.1,bl,.6);k(E(27)+.1,[[0,1.52,-.1],[0,1.13,-1.2],50],.5);k(S(28),[[-.5,1.65,-.4],[-1.3,1.8,-3],52],.6);k(S(29)-.1,[[0,1.5,-.2],[0,1.13,-1.2],48],.6);k(S(30)+.1,[[-1.1,1.72,-1.2],[-1.55,1.9,-3],46],.5);k(S(31)-.1,[[.05,1.46,-.25],[0,1.12,-1.2],46],.5);
  k(S(32)-.6,[[0,eye,1.7],[-.1,1.3,-3],64],.7);k(S(33)-.6,[[-.75,1.55,.65],[-1.2,1.0,-1.1],58],1);k(S(33)+1.4,[[-.05,1.33,-.4],[0,1.1,-1.2],44],1);k(S(34)-1.3,[[.1,1.5,.2],[0,1.13,-1.2],52],.5);k(S(34)-.75,[[.35,1.15,.75],[.85,.45,-.9],54],.6);k(S(34)+2,[[.35,1.5,1.6],[.1,.72,-2],64],1);
  k(S(35)-.95,[[0,1.5,-.1],[0,1.13,-1.2],50],.6);k(S(35)+.3,[[-1.2,1.72,-1.3],[-1.55,1.9,-3],44],.6);k(S(36)-1.1,[[0,1.5,0],[0,1.13,-1.2],52],.5);k(S(36)-.3,[[0,1.95,1.75],[0,1.35,-3],66],1.5);k(S(37)-.2,[[.05,1.3,-.4],[0,1.1,-1.2],42],1.1);k(S(38)-.1,[[-.7,2.0,.6],[-1.3,1.75,-3],58],.9);k(S(39)-.1,bc,.9);k(S(40)-.3,[[-.35,1.9,.4],[-.5,1.95,-3],54],1);
  k(E(40)+.25,[[0,.75,1.5],[.3,1.35,-3],60],.35);k(S(41)-1,[[0,1.55,1.1],[-.5,1.75,-3],56],1.3);k(S(41)+1.5,[[.35,1.5,.0],[.38,1.15,-1.2],50],1);k(S(42)+1.9,[[.1,1.6,.5],[-.6,1.6,-3],56],1);k(S(43)-.2,[[.05,1.36,-.35],[.16,1.1,-1.2],48],.9);k(S(44)-.5,[[-.95,1.7,-.75],[-1.5,1.86,-3],50],1);k(S(45)-.6,[[-1.45,1.7,-1.0],[-1.55,1.85,-3],46],1.6);
  k(S(46)-.45,[[0,1.2,1.35],[0,1.62,-1.2],58],.7);k(S(47)-.35,[[-1.4,1.8,-1.75],[-1.55,1.92,-3],46],.45);k(S(48)-.2,[[0,1.6,1.0],[-.3,1.55,-3],58],1);k(E(48)-1.1,[[0,1.52,-.12],[0,1.13,-1.2],50],.9);
  k(S(49)-2.2,[[0,1.2,1.75],[0,1.3,-3],56],0);k(S(50)-.5,[[-.35,1.45,.75],[-.6,1.6,-3],54],1.4);k(S(51)-1.6,[[1.4,.75,1.7],[-.3,1.1,-1.6],60],0);k(S(51)-1.5,[[-.5,1.05,1.5],[-.1,1.15,-1.8],58],7);k(S(52)-.3,[[.12,1.2,-.35],[0,1.09,-1.2],44],1.3);
  k(S(53)-2.9,[[1.5,1.58,-.6],[1.9,1.3,-3],58],0);k(S(53)-1.3,[[1.9,1.58,-2.5],[1.9,1.25,-6],60],2.4);k(S(53)+1.9,[[1.95,1.5,-4.9],[1.9,1.12,-6.6],50],2);k(S(54)-.45,[[2.0,1.6,-4.0],[1.3,1.25,-2.4],54],.55);k(S(54)+.35,[[1.98,1.5,-3.0],[0,1.13,-1.2],30],1.1);
  k(S(55)-1.7,[[0,1.6,1.3],[-.5,1.7,-3],56],0);k(S(55)+.8,[[0,1.6,1.0],[.1,1.5,-1],56],1.4);k(S(56)-2.3,[[-1.55,1.86,-2.0],[-1.55,1.88,-3],46],0);k(S(57)-2.1,[[2.0,1.85,2.1],[-1.2,1.2,-2],56],0);k(S(58)-1.4,[[.2,1.5,.35],[.12,1.12,-1.2],46],0);k(S(58)+.3,[[.25,1.38,-.25],[.16,1.08,-1.2],42],4);
  K.sort((a,b)=>a.t-b.t);
  /* ---------- hand keys ---------- */
  const HK=[];const hk=(t,n,b=.5)=>HK.push({t,n,b});
  hk(0,'hide',0);hk(E(8)-1,'door',.35);hk(E(8)+.1,'hide',.4);hk(S(12)-.8,'hover',.7);hk(S(12)+1.4,'near',.6);hk(S(13)+1,'hover',.4);hk(S(14)+.6,'idle',.9);hk(S(15),'hide',.6);hk(S(16)+.5,'hover',.6);hk(S(17)+.6,'near',.8);hk(S(18)-.5,'hide',.5);hk(S(21)-1.1,'chair',.35);hk(S(21)-.45,'hide',.4);hk(S(22)-.75,'switch',.35);hk(S(22)+.1,'hide',.4);
  hk(S(24)-2.6,'hover',.9);hk(S(24)-1.4,'near',.7);hk(S(24)+.3,'idle',.4);hk(S(25)-.1,'hide',.4);hk(E(27),'hover',.4);hk(S(28)+.1,'hide',.4);hk(S(29)-.1,'hover',.4);hk(S(30)+.05,'hide',.4);hk(S(31)-.1,'hover',.4);hk(S(32)-.55,'hide',.4);hk(S(34)-1.5,'hover',.35);hk(S(34)-.7,'hide',.4);hk(S(35)-1,'hover',.3);hk(S(35)+.2,'hide',.4);hk(S(36)-1.2,'hover',.3);hk(S(36)-.2,'idle',.8);hk(S(37)-.3,'hide',.4);
  hk(E(48)-1,'hover',.5);hk(E(48)-.1,'near',.4);hk(T.boom+.6,'hide',0);hk(S(55)+1.4,'mic',.8);hk(S(56)-2.35,'hide',0);
  const pose=(n,t)=>{const top=1.205;const down=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.68,.34,0));
    const bt=(y)=>({p:V(.0,top+y,-1.19).sub(TIP.clone().applyQuaternion(down)),q:down});
    const loc=(x,y,z,rx,ry)=>({p:V(x,y,z).applyMatrix4(cam.matrixWorld),q:cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0)))});
    if(n=='hover')return bt(.13+.012*Math.sin(t*3));if(n=='near')return bt(.025+.006*Math.sin(t*22));if(n=='idle')return loc(.24,-.17+.006*Math.sin(t*2),-.48,.35,.25);if(n=='door')return loc(.04,.01-.05*Math.max(0,Math.sin((t-E(8)+.7)*15))*(t>E(8)-.7&&t<E(8)+.1),-.6,.3,.5);if(n=='chair')return loc(.16,-.14,-.6,-.1,.1);if(n=='switch')return loc(.03,-.04,-.62,.05,.05);if(n=='mic')return loc(.13,-.19,-.5,.9,.35);return loc(.35,-.62,-.35,.5,.2)};
  /* ---------- helpers on time ---------- */
  const lineAt=t=>{for(let i=57;i>=0;i--)if(t>=T.s[i])return i;return-1};
  const envAt=(i,t)=>{const u=t-T.s[i];if(i<0||u<0||u>T.d[i])return 0;const e=T.env?.[i];if(e){const f=u*30,a=Math.floor(f);return cl(mix(e[a]||0,e[a+1]||0,f-a))}const f=Math.min(1,u*9,(T.d[i]-u)*9);return f*cl(.42+.5*Math.sin(u*23+i)*Math.sin(u*8.3+1)+.2*Math.sin(u*41))};
  const MOOD=n=>n<=8?'calm':n<=11?'sus':n<=23?(n==22?'sad':'sus'):n<=36?'rage':n<=39?'rage':n==40?'sad':n<=42?'sus':n<=45?'sad':n==47?'rage':n==48?'sad':n<=50?'calm':n==51?'sad':'calm';
  const chAt=t=>{let c=T.ch[0];for(const x of T.ch)if(t>=x[0])c=x;return c};
  const bez=(t,a,b)=>cl((t-a)/(b-a));
  const papersT=S(26);
  /* ---------- HUD ---------- */
  const u=h/1080,txt=(s,x,y,sz,col,al='left',f='Nun',st=0)=>{X.font=`${f=='Nun'?'800 ':''}${sz*u}px ${f}, sans-serif`;X.textAlign=al;if(st){X.lineJoin='round';X.lineWidth=st*u;X.strokeStyle='rgba(12,12,16,.9)';X.strokeText(s,x*u,y*u)}X.fillStyle=col;X.fillText(s,x*u,y*u)};
  const pill=(x,y,a,b,col,r=14)=>{X.fillStyle=col;X.beginPath();X.roundRect(x*u,y*u,a*u,b*u,r*u);X.fill()};
  const wrap=(s,sz,mw,again)=>{X.font=`800 ${sz*u}px Nun, sans-serif`;const o=[];let l='';for(const q of s.split(' ')){if(X.measureText(l+q).width>mw*u&&l){o.push(l.trim());l=''}l+=q+' '}o.push(l.trim());if(o.length==2&&!again)return wrap(s,sz,X.measureText(s).width/u*.58,1);return o};
  const toast=(t,a,b,c,col='#f2c21a')=>{const q=t-a;if(q<0||q>3.4)return;const s=io(q/.35)*(1-io((q-3)/.4)),y=-130+s*170;pill(660,y,600,104,'rgba(18,18,22,.92)',18);X.fillStyle=col;X.beginPath();X.arc(716*u,(y+52)*u,34*u,0,7);X.fill();X.fillStyle='#17171b';X.beginPath();for(let i=0;i<10;i++){const r=(i%2?9:21)*u,g=i*Math.PI/5-Math.PI/2;X.lineTo(716*u+Math.cos(g)*r,(y+52)*u+Math.sin(g)*r)}X.fill();txt(b,770,y+44,26,'#b9bac4');txt(c,770,y+82,34,'#fff','left','Lil')};
  const prompt=(k,s)=>{X.font=`800 ${30*u}px Nun`;const wd=X.measureText(s).width/u+96;const x=960-wd/2;pill(x,770,wd,58,'rgba(18,18,22,.78)',12);pill(x+10,778,42,42,'#fff',8);txt(k,x+31,810,30,'#17171b','center','Lil');txt(s,x+68,810,30,'#fff')};
  const ending=(t,a,n,name,col,dy=0)=>{const q=t-a;if(q<0)return;const s=io(q/.5);X.save();X.translate(0,dy*u);X.fillStyle=`rgba(14,14,18,${.62*s})`;X.fillRect(0,(330)*u,w,250*u*s);X.globalAlpha=s;txt(n,960,410,38,'#d6d7de','center');txt(name,960,520,104,col,'center','Lil');X.globalAlpha=1;X.restore()};
  function hud(t,i,c,ct){
    const n=i+1,cnt=c=='main'?P.filter(p=>t>=p).length:c=='ruin'?999:0,menu=(t<3.75)||(c=='menu'&&t<E(57)+.55);
    // vignette
    const vg=X.createRadialGradient(w/2,h/2,h*.45,w/2,h/2,h*1.05);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(8,4,10,.55)');X.fillStyle=vg;X.fillRect(0,0,w,h);
    if(menu){const g=X.createLinearGradient(0,0,w*.62,0);g.addColorStop(0,'rgba(13,20,24,.9)');g.addColorStop(1,'rgba(13,20,24,0)');X.fillStyle=g;X.fillRect(0,0,w,h);const back=c=='menu',a=back?E(57)+.35:3.6,mt=back?t-ct:t;
      txt('DO NOT',130,330,170,'#fff','left','Lil');txt('PRESS',130,490,170,'#fff','left','Lil');const bx=130+520,pr=Math.sin(mt*3)*4;X.fillStyle='#7d0f0f';X.beginPath();X.ellipse((bx+60)*u,462*u,84*u,34*u,0,0,7);X.fill();X.fillStyle='#e0170f';X.beginPath();X.ellipse((bx+60)*u,(436+pr)*u,74*u,56*u,0,0,7);X.fill();X.fillStyle='rgba(255,255,255,.55)';X.beginPath();X.ellipse((bx+34)*u,(410+pr)*u,20*u,11*u,-.5,0,7);X.fill();
      const it=back?['CONTINUE','NEW GAME','QUIT (PLEASE)']:['NEW GAME','OPTIONS','QUIT'],sel=0;it.forEach((s,j)=>{const y=640+j*84,on=j==sel&&mt>1.4;if(on)pill(118,y-52,430,70,t>a-.02&&t<a+.12?'#fff':'#e0170f',12);txt(s,142,y,46,on&&t>a-.02&&t<a+.12?'#e0170f':'#fff','left','Lil')});
      const m=io((mt-.7)/1.1),cx=mix(1500,430,m),cy2=mix(900,640,m);X.save();X.translate(cx*u,cy2*u);X.scale(1.5*u,1.5*u);X.beginPath();X.moveTo(0,0);X.lineTo(0,34);X.lineTo(8,27);X.lineTo(14,40);X.lineTo(20,37);X.lineTo(14,25);X.lineTo(25,24);X.closePath();X.fillStyle='#fff';X.fill();X.lineWidth=2.5;X.strokeStyle='#111';X.stroke();X.restore()}
    else if(c!='end'&&t>4.6&&t<E(58)+1.6){ // game HUD
      pill(48,44,540,78,'rgba(18,18,22,.62)',14);txt('OBJECTIVE',72,76,20,'#b9bac4');const ob=c=='calm3'&&n>=55?'Narrate something':c=='water'?'Drink some water':c=='ruin'?'Look at what you did':c=='calm2'?'Leave':n>=24&&n<41&&c=='main'?'STOP PRESSING THE BUTTON':'Do not press the button';txt(ob,72,107,29,n>=24&&n<41&&c=='main'?'#ff7a68':'#fff');
      const lp=c=='main'?P.filter(p=>t>=p).pop()??-9:-9,bz=1+.45*Math.exp(-(t-lp)*6)*(t>lp);X.save();X.translate(1800*u,84*u);X.scale(bz,bz);X.translate(-1800*u,-84*u);txt('PRESSES',1740,76,20,'#fff','right','Nun',5);txt(String(cnt),1762,106,64,cnt?'#ff5a48':'#fff','left','Lil',9);X.restore();
      X.fillStyle='rgba(255,255,255,.85)';X.beginPath();X.arc(w/2,h/2,3.2*u,0,7);X.fill()}
    if(c=='main'){if(t>S(6)-.6&&t<S(6)+1.6){'WASD'.split('').forEach((q,j)=>{const x=[230,170,230,290][j],y=[820,880,880,880][j];pill(x,y,54,54,j==0&&Math.sin(t*9)>-.4?'#fff':'rgba(18,18,22,.7)',10);txt(q,x+27,y+38,30,j==0&&Math.sin(t*9)>-.4?'#111':'#fff','center','Lil')})}
      if(t>S(8)&&t<E(8)+.1)prompt('E','Knock');if(t>S(9)+1.6&&t<E(9)||t>S(15)+.8&&t<E(15)||t>S(24)-2.4&&t<P[0])prompt('E','Press');if(t>S(21)-1.1&&t<S(21)-.7)prompt('F','Throw');if(t>S(22)-1&&t<S(22)-.35)prompt('E','Light');
      toast(t,E(4)+.4,'Achievement unlocked','Sat Still');toast(t,P[0]+1.1,'Achievement unlocked','You Had One Job','#ff5a48');toast(t,S(34)+.2,'New item','Chicken (x1)');toast(t,E(38)-.4,'Report sent to','Nobody','#9aa0ad');
      if(t>S(42)+.4&&t<E(43)){const a=io((t-S(42)-.4)/.3)*(1-io((t-E(43)+.3)/.3));X.globalAlpha=a;pill(1290,430,420,220,'rgba(18,18,22,.88)',18);txt('Accept 2 fritters?',1500,492,36,'#fff','center','Lil');pill(1330,540,150,70,'#2f8f86',12);txt('YES',1405,589,38,'#fff','center','Lil');pill(1520,540,150,70,'#e0170f',12);txt('NO',1595,589,38,'#fff','center','Lil');X.globalAlpha=1}
      if(t>S(44)-.1&&t<E(44)+.5){const a=ramp(t,S(44)-.1,.3)*(1-ramp(t,E(44)+.2,.3)),st=cl(Math.floor((t-S(44)-1.1)/.7)+1,0,4);X.globalAlpha=a;pill(1230,360,520,190,'rgba(18,18,22,.86)',18);txt("NARRATOR'S PAY",1490,418,30,'#b9bac4','center');txt('Rp '+['1.500.000','900.000','350.000','40.000','500'][st],1490,508,78,st>2?'#ff5a48':'#7fe0a0','center','Lil');X.globalAlpha=1}
      if(t>S(16)+1.1&&t<E(16)+.1){const q=(t-S(16)-1.1)/(T.d[15]-1.1),s=q<.3?'1':q<.6?'2':'2.5';txt(s,960,420,230,'#fff','center','Lil',22)}
      if(t>S(36)-.6&&t<S(36)+1.8){X.globalAlpha=1-ramp(t,S(36)+1.4,.4);pill(700,230,520,80,'#e0170f',12);txt('GRAVITY: OFF',960,287,50,'#fff','center','Lil');X.globalAlpha=1}}
    // rewind and slot cards
    for(const[a,s]of[[S(49)-2.2,'SAVE SLOT 2:  0 PRESSES'],[S(51)-1.6,'SAVE SLOT 3:  999 PRESSES']]){const q=t-a;if(q>-.6&&q<1.4){const gA=q<0?.6+q:1-ramp(q,.9,.5);X.globalAlpha=cl(gA*1.2);for(let j=0;j<16;j++){const y=((j*83+Math.floor(t*30)*37)%1080);X.fillStyle=j%3?'rgba(255,255,255,.10)':'rgba(0,0,0,.35)';X.fillRect(0,y*u,w,(6+hash(j+Math.floor(t*30))*26)*u)}if(q>=0){pill(560,440,800,170,'rgba(18,18,22,.9)',18);txt('LOADING...',960,500,34,'#b9bac4','center');txt(s,960,572,58,'#fff','center','Lil')}X.globalAlpha=1}}
    if(c=='calm')ending(t,S(50)+.2,'ENDING 1 OF 3','THE OBEDIENT ONE','#7fe0a0');if(c=='ruin')ending(t,E(52)-1.2,'ENDING 2 OF 3','THE MENACE','#ff5a48',-190);if(c=='calm3')ending(t,E(55)-.6,'ENDING 3 OF 3','THE NARRATOR','#f2c21a');
    if(c=='end'){const q=1-ramp(t,S(56)+1.5,.25);X.fillStyle=`rgba(6,6,9,${q})`;X.fillRect(0,0,w,h);X.globalAlpha=q>0?ramp(t,ct+.3,.5):1;if(t<S(56)+1.6)txt('THE END',960,590,190,'#fff','center','Lil');X.globalAlpha=1}
    // subtitle
    if(i>=0&&t<E(n)+.25){const L=LINES[i],o=wrap(L[2],44,1560),y0=982-(o.length-1)*56,sh=(MOOD(n)=='rage'&&L[0]=='N')?Math.sin(t*60)*3:0;X.font=`800 ${44*u}px Nun`;const wd=Math.max(...o.map(s=>X.measureText(s).width/u))+64;pill(960-wd/2+sh,y0-94,wd,o.length*56+72,'rgba(14,14,18,.66)',16);txt(L[0]=='N'?'NARRATOR':'BUTTON',960+sh,y0-52,26,L[0]=='N'?'#f2c21a':'#ff7a68','center','Lil');o.forEach((s,j)=>txt(s,960+sh,y0+j*56,44,'#fff','center'))}
    txt('GBY',1868,1050,30,'rgba(255,255,255,.5)','right','Lil');
    // flashes and fades
    if(t>=T.boom&&c=='main'){const q=t-T.boom;X.fillStyle=q<.35?`rgba(255,255,255,${cl(q*9)})`:'#000';X.fillRect(0,0,w,h)}
    let bk=0;if(t<.6)bk=1-t/.6;if(t>3.7&&t<4.7)bk=t<4.05?ramp(t,3.7,.35):1-ramp(t,4.05,.6);if(t>E(58)+2.2)bk=ramp(t,E(58)+2.2,1.2);if(c=='water'&&t<ct+.4)bk=1-ramp(t,ct,.4);if(c=='calm3'&&t<ct+.5)bk=1-ramp(t,ct,.5);if(bk>0){X.fillStyle=`rgba(0,0,0,${cl(bk)})`;X.fillRect(0,0,w,h)}
    if(t>E(58)+3){}
  }
  /* ---------- one frame ---------- */
  function draw(t){
    const i=lineAt(t),n=i+1,[ct,c]=chAt(t),main=c=='main',talkN=i>=0&&LINES[i][0]=='N'?envAt(i,t):0,talkT=i>=0&&LINES[i][0]=='T'?envAt(i,t):0;
    // press amount
    let pr=0;if(main)for(const p of P)pr=Math.max(pr,cl((t-p+.07)/.07)*(1-ramp(t,p+.09,.16)));if(c=='ruin'){const p=E(52)-.35;pr=cl((t-p+.07)/.07)*(1-ramp(t,p+.1,.2))}
    // camera
    let q=0;while(q<K.length-1&&t>=K[q+1].t)q++;const a=K[q],fold=(j)=>K[j];let p,l,f;if(a.b&&q&&t<a.t+a.b){let j=q,ps=[];const get=(j,t)=>{const b=K[j];if(!b.b||!j||t>=b.t+b.b)return[b.p.clone(),b.l.clone(),b.f];const o=get(j-1,b.t),e=io((t-b.t)/b.b);return[o[0].lerp(b.p,e),o[1].lerp(b.l,e),mix(o[2],b.f,e)]};[p,l,f]=get(q,t)}else{p=a.p.clone();l=a.l.clone();f=a.f}
    const slow=t-a.t;const fw=l.clone().sub(p).normalize();p.addScaledVector(fw,Math.min(.22,slow*.018));
    const sway=c=='menu'||t<3.75?.02:.011;l.x+=wob(t*.8,1)*sway*2.4;l.y+=wob(t*.9,4)*sway*1.8;p.y+=wob(t*.7,2)*.006;if(t<3.75)p.x-=t*.06;if(c=='menu')p.x+=(t-ct)*.05;
    const walk=(x,d)=>{if(t>x&&t<x+d){const e=Math.sin((t-x)/d*Math.PI);p.y+=Math.abs(Math.sin((t-x)*7.2))*.035*e;p.x+=Math.sin((t-x)*7.2)*.012*e}};walk(S(6)-.7,2);walk(S(8)-1.1,1.6);walk(S(19)-.6,1.2);walk(S(53)-1.3,2.4);
    let shk=0;const hit=(x,am,dc=4)=>{if(t>=x)shk+=am*Math.exp(-(t-x)*dc)};if(main){P.forEach((x,j)=>hit(x,j?.022:.05,5));hit(S(21)-.05,.03);hit(E(40)+.25,.09,3.5);if(t>S(32)-.7)shk+=.02*(1-ramp(t,S(32)-.2,1.2));if(LINES[i]?.[0]=='N'&&MOOD(n)=='rage')shk+=talkN*.007;if(n==46)shk+=.008}
    if(c=='ruin')shk+=.004;p.x+=Math.sin(t*61)*shk;p.y+=Math.sin(t*73+1)*shk;l.x+=Math.sin(t*57+2)*shk*1.4;l.y+=Math.sin(t*67)*shk*1.4;
    const tilt=main?.24*ramp(t,S(32)-.75,.9)*(1-ramp(t,E(36)+.1,1.2)):0,grav=main&&t>S(36)-.6&&t<E(40)+1;let fl=0;if(grav){fl=ramp(t,S(36)-.6,3);if(t>E(40))fl*=1-Math.pow(cl((t-E(40))/.25),2)}
    cam.position.copy(p);cam.fov=f;cam.updateProjectionMatrix();cam.up.set(0,1,0);cam.lookAt(l);let roll=tilt+(fl*Math.sin((t-S(36))*.7)*.09);if(t>E(40)+.25&&main&&t<E(40)+2)roll+=.35*(1-ramp(t,E(40)+.7,1));cam.rotateZ(roll);cam.updateMatrixWorld();
    // lights
    let L=1;if(main&&t>S(22)-.35&&t<S(24)-3)L=.0;const flick=main&&t>P[0]&&t<P[0]+.8?(hash(Math.floor(t*22))>.5?.35:1):1;const mel=main?ramp(t,S(45)-.6,.4)*(1-ramp(t,S(46)-.5,.2)):0,evil=main?ramp(t,S(46)-.45,.4)*(1-ramp(t,S(47)-.35,.25)):0,ruin=c=='ruin',rg=main&&t>S(24)&&t<S(41)-1?.25:0;let lv=L*flick*(1-.55*mel)*(1-.8*evil)*(ruin?.3:1);
    if(c=='end')lv=t>S(56)+1.5?1:.0;
    key.intensity=22*lv;hemi.intensity=.62*(L?1:.09)*(1-.62*mel)*(1-.85*evil)*(ruin?.55:1)*(c=='end'&&t<S(56)+1.5?.05:1);fill.intensity=2.6*lv;sc.environmentIntensity=(L?1:.12)*(1-.6*mel)*(1-.7*evil)*(ruin?.45:1);
    key.color.setHex(ruin?0xffa566:rg&&!(t>S(41)-1)?0xffd0a8:0xffe2b8);hemi.color.setHex(ruin?0xff9a70:0xfff3df);bulbM.color.setHex(lv>.2?0xffe9c0:0x3a332a);
    if(mel>0){key.target.position.set(mix(0,-1.55,mel),mix(.4,1.8,mel),mix(-1.1,-3,mel));key.angle=mix(1.12,.42,mel)}else{key.target.position.set(0,.4,-1.1);key.angle=1.12}
    if(c=='calm'){const s=(t-ct);key.position.x=.25+Math.sin(s*1.6)*.0}lampG.rotation.z=main&&t>P[0]?.16*Math.sin((t-P[0])*3.1)*Math.exp(-((t-P[P.filter(x=>t>=x).length-1])*.6)):0;lampG.rotation.z+=-tilt*.8;
    redL.intensity=(L?0:3.2)+evil*14+(main&&t>=P[0]?2.5*Math.exp(-(t-P[0])*1.5):0)+(ruin?1.5:0);
    // red button
    const red=BT;let sc0=1+evil*.75;if(main&&n==46)sc0+=.04*Math.sin(t*9);red.g.scale.set(1+ (sc0-1)*.8,sc0,1+(sc0-1)*.8);red.g.rotation.y=c=='calm2'?2.31:0;const mood=(n==25||n==27||n==29||n==52)?'happy':(n==31||n==37||n==46||n==54)?'evil':'cute';
    const dizzy=n==39?Math.sin(t*7)*.35:0;setBtn(red,{press:pr,env:talkT,mood,blink:(t*.37)%1<.035,look:n==43?.35:n==54?0:dizzy+(main||c!='water'?0:.25)});red.cap.rotation.z=(talkT>.02?Math.sin(t*9)*.05:Math.sin(t*2)*.015)+dizzy*.4;red.mat.emissiveIntensity=.05+(L?0:.5)+evil*.5;
    setBtn(B2,{press:0,env:0,mood:'cute',blink:(t*.41)%1<.04,look:-.1});
    // portrait
    let pm=MOOD(n);if(main&&t>P[0]&&n<24)pm='rage';if(main&&t>E(40)-1&&t<S(41)-.3)pm='out';if(c=='calm')pm='calm';if(c=='ruin')pm='sad';if(t<S(1))pm='calm';if(c=='end')pm=t<E(56)-1.2?'sus':'sad';if(c=='menu')pm='sus';const pw=pg.getWorldPosition(V(0,0,0)),dv=cam.position.clone().sub(pw);portrait(t,talkN,pm,cl(dv.x*.6+wob(t*.5)*.2,-1,1),cl(-(dv.y+.05)*.8,-1,1));
    pg.rotation.z=(main&&t>P[0]?.05*Math.sin((t-P[0])*5)*Math.exp(-(t-P[P.filter(x=>t>=x).length-1])*1.2)+(t>S(32)-.7&&t<E(40)+1?-tilt*.6:0):0)+(ruin?.24:0)+(main&&t>E(40)+.25?-.05:0);
    // speaker
    const out=main?ramp(t,E(40)-1.1,.35)*(1-ramp(t,S(41)-.9,.7)):0,sr=(pm=='rage'?1:.4)*talkN;spkB.scale.setScalar(1+sr*.07);spkB.position.set(Math.sin(t*80)*sr*.008,-.2-out*.42-(ruin?.45:0),out*.04);spkB.rotation.z=out*(1.2+.25*Math.sin(t*4))+(ruin?.8:0)+Math.sin(t*63)*sr*.03;wire.visible=out>.02||ruin;wire.scale.y=ruin?.55:.1+out*.45;wire.position.y=-(wire.scale.y)/2;led.color.setHex(talkN>.05?(pm=='rage'?0xff3a28:0x6dff9a):0x1c6b38);
    setSign(c=='main'?(t>P[0]+.25?0:1095):ruin?0:c=='calm'?1096+Math.floor((t-ct)*40):1095,c=='x');sign.rotation.z=ruin?-.3:0;sign.position.y=ruin?1.85:2.02;swk.rotation.x=L?.25:-.25;
    // door and room two
    const op=c=='calm2'?ramp(t,S(53)-2.5,1.6):0;door.rotation.y=op*1.75;door.visible=true;B.visible=c=='calm2';B2.g.visible=B.visible;bL.intensity=B.visible?16:0;
    // clock
    const ctv=c=='calm'?(t-ct)*5:t*.02;mh.rotation.z=-ctv*3;hh.rotation.z=-ctv*.25-1;
    // chair
    const thr=S(21)-.72,land=S(21)-.05;let cp=V(1.35,.45,.35),cr=[0,-2.1,0];if(main&&t>S(21)-1.5){if(t<thr){const e=ramp(t,S(21)-1.1,.35);const hp=V(.2,-.05,-1.15).applyMatrix4(cam.matrixWorld);cp.lerp(hp,e);cr=[e*.5,-2.1+e*1.2,0]}else if(t<land){const e=bez(t,thr,land),s=V(.35,1.3,.4),g=V(1.75,.9,-2.72);cp=s.lerp(g,e);cp.y+=Math.sin(e*Math.PI)*.55;cr=[e*-5,-.9+e*3,e*2]}else{const e=bez(t,land,land+.5);cp=V(1.75,.9,-2.72).lerp(V(1.35,.24,-2.1),e);cp.y=mix(.9,.24,e*e)+Math.abs(Math.sin(cl((t-land-.5)/.3)*Math.PI))*.05;cr=[mix(-5,-Math.PI*1.5,e),2.1+e*.4,2-2*e]}}
    if(ruin){cp=V(1.0,.24,-.2);cr=[-Math.PI/2,1,0]}if(c=='water'||c=='calm3'||c=='menu'||c=='end'){cp=V(1.35,.45,.35)}
    if(fl){cp.y+=fl*1.25+.1*Math.sin(t*1.3)*fl;cp.z+=fl*.7;cr[0]+=fl*(t-S(36))*.45;cr[1]+=fl*(t-S(36))*.3}if(tilt)cp.x=Math.max(cp.x-tilt*3.4,-1);chair.position.copy(cp);chair.rotation.set(...cr);
    // papers, mug, table
    table.position.set(-2.25,0,-.75);table.rotation.z=ruin?.0:0;papers.forEach((m,j)=>{const d=m.userData;let x=d.x,y=d.y,z=d.z,rx=-Math.PI/2,rz=d.r,ry=0;if(main&&t>papersT){const e=ramp(t,papersT+j*.04,1.2);x+=e*(1.1+hash(j)*1.3);z+=e*(hash(j+4)-.3)*1.4;y=mix(y,.012+j*.002,Math.pow(e,2))+Math.sin(e*Math.PI)*.8;ry=e*(1-e)*8;rz+=e*3}if(ruin){x=-2+hash(j)*3.6;z=-1.9+hash(j+6)*2.6;y=.02+j*.003}if(fl){y+=fl*(.7+hash(j+8)*1.3)+.08*Math.sin(t+j);rx+=fl*Math.sin(t*.7+j)*1.2;ry+=fl*(t-S(36))*.5*(j%2?1:-1)}if(fl)z=mix(z,Math.min(z,-.5),fl);m.position.set(x,y,z);m.rotation.set(rx,ry,rz)});
    mug.position.set(-2.0,.785+fl*(1.0+.1*Math.sin(t*1.1)),-1.15);mug.rotation.set(fl*(t-S(36))*.6,1,fl*.8);plant.position.y=fl*.9;plant.rotation.z=fl*.5*Math.sin(t*.6)+(ruin?1.35:0);if(ruin)plant.position.y=.15;
    // fire
    const fo=main?ramp(t,S(33)-.55,.5)*(1-ramp(t,S(41)-1.3,.3)):ruin?1:0;flames.forEach((s,j)=>{s.visible=fo>.01;if(!s.visible)return;const sp2=ruin&&j%2,cyc=(t*(.9+hash(j)*.7)+hash(j+3))%1,bx=sp2?1.7:-2.2,by=sp2?.05:.8,bz2=sp2?-1.9:-.8;s.position.set(bx+(hash(j+7)-.5)*.42*(1-cyc)+Math.sin(t*6+j)*.03,by+cyc*.62*(.6+hash(j)*.7),bz2+(hash(j+2)-.5)*.35*(1-cyc));const z=(.34*(1-cyc)+.05)*fo;s.scale.set(z*.8,z*1.25,1);s.material.opacity=(1-cyc)*.8*Math.min(1,cyc*8)});
    smoke.forEach((s,j)=>{s.visible=fo>.01;if(!s.visible)return;const cyc=(t*.22+hash(j+30))%1;s.position.set((ruin&&j%2?1.7:-2.2)+Math.sin(j+t*.5)*.2,1.2+cyc*1.7,-.8-(ruin&&j%2?1:0));const z=.35+cyc*1.3;s.scale.set(z,z,1);s.material.opacity=Math.sin(cyc*Math.PI)*.45*fo});fireL.intensity=fo*(7+2.5*Math.sin(t*17)*Math.sin(t*11));fireL.position.set(-2.0,1.35,-.65);
    // chicken
    const cs=S(34)-.9;ck.visible=(main&&t>cs)||ruin||c=='calm2'||c=='water'||c=='menu'&&t>S(57);let kp=V(.95,0,-.75),ky=.4,flap=0,wk=0;if(main){const fy=Math.max(0,2.6-Math.pow(cl((t-cs)/.5),2)*2.6);kp.y=fy;flap=fy>0?1:0;const e=t-cs-1;if(e>0){const g=ss(Math.min(1,e/3.2));kp.x=mix(.95,.62,g);kp.z=mix(-.75,-.35,g);wk=e<3.2?1:0;ky=mix(.4,-.6,g)}if(t>S(41)-1){kp.set(-.75,0,-1.55);ky=.5}if(fl){kp.y+=fl*1.35+.12*Math.sin(t*1.5)*fl;flap=.8*fl;ck.rotation.z=fl*Math.sin(t*.9)*.8}else ck.rotation.z=0}else ck.rotation.z=0;
    if(ruin){kp.set(.62,0,-.75);ky=.1}if(c=='calm2'){kp.set(2.35,0,-4.6-cl((t-S(53))*.12));ky=3.6;wk=t<S(53)+2?1:0}if(c=='water'){kp.set(.62,0,-1.1);kp.y=.0;ky=-.2}if(c=='menu'){kp.set(.75,0,-.3);ky=-.5}ck.position.copy(kp);ck.rotation.y=ky;if(c=='water'){ck.position.set(.52,.72,-1.35)}
    const peck=Math.max(0,Math.sin(t*2.1+1))**8;ckH.rotation.x=peck*.9*(flap?0:1)+Math.sin(t*3)*.06;ckH.position.z=.11+(wk?Math.sin(t*14)*.02:0);wings.forEach((g,j)=>g.rotation.z=(j?1:-1)*flap*(.7+.7*Math.sin(t*34)));legs.forEach((g,j)=>g.rotation.x=wk?Math.sin(t*14+j*Math.PI)*.6:flap?Math.sin(t*20+j*3)*.5:0);
    // crate that lifts the chicken in the last shot
    crate.visible=c=='water';
    // tray
    const td=main&&t>S(41)+.9&&t<E(43)+1.4;tray.visible=td;if(td){const e=io((t-S(41)-1.2)/1.1),o=io((t-E(43)-.1)/.9);tray.position.set(.45,mix(2.9,1.14,e)+o*2,-1.12);tray.rotation.set(Math.sin(t*2)*.03,t*.12,Math.sin(t*2.3)*.04*(1+3*Math.exp(-Math.max(0,t-S(41)-2.2)*2)));const dr=(o,x)=>{const g=cl((t-x)/.28);o.visible=t>x-.02;return(1-g*g)*.6};frit[0].position.y=.055;frit[1].position.y=.055+dr(frit[1],S(42)-.13);chil.forEach((m,j)=>m.position.y=.03+dr(m,S(42)+.95+j*.12))}
    // mic, glass, rubble, confetti
    mic.visible=c=='calm3'&&t>S(55)+.2;glass.visible=c=='water';glass.position.set(.42,1.005,-.98);tbl2.visible=c=='water';rub.visible=ruin;
    conf.forEach((m,j)=>{const a0=c=='calm'?S(50)-.4:c=='calm3'?E(55)-.5:1e9,q2=t-a0-hash(j+60)*.25;m.visible=q2>0&&q2<6;if(m.visible){const dx=(hash(j)-.5)*3.2,dy=2.2+hash(j+1)*1.6,k2=Math.min(q2,1.2);m.position.set(dx*(1-Math.exp(-q2*1.6))+Math.sin(q2*2+j)*.06,1.1+dy*(1-Math.exp(-q2*2.2))-q2*.55,-1.1+(hash(j+2)-.5)*1.8);m.rotation.set(q2*(4+hash(j)*5),q2*3+j,0)}});
    // hand
    {let j=0;while(j<HK.length-1&&t>=HK[j+1].t)j++;const b=HK[j],P1=pose(b.n,t);let pp=P1.p,qq=P1.q;if(j&&b.b&&t<b.t+b.b){const P0=pose(HK[j-1].n,t),e=io((t-b.t)/b.b);pp=P0.p.lerp(P1.p,e);qq=P0.q.slerp(P1.q,e)}hand.position.copy(pp);hand.quaternion.copy(qq);
      if(pr>0&&(b.n=='hover'||b.n=='near')){const top=1.205;const dn=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.68,.34,0));const tgt=V(0,top-.12*pr,-1.19).sub(TIP.clone().applyQuaternion(dn));hand.position.lerp(tgt,Math.min(1,pr*1.6))}
      hand.visible=!(b.n=='hide'&&t>b.t+b.b)&&c!='ruin';const gp=b.n=='mic'?ramp(t,b.t,.6):b.n=='chair'?1:b.n=='door'?.85:0;idx.rotation.x=-.04-gp*1.5;cur.forEach(g=>g.rotation.x=-.35-gp*1.0);
      if(mic.visible){const hp=V(-.0,.03,-.05).applyQuaternion(hand.quaternion).add(hand.position),e=io((t-S(55)-.3)/1.5),up=V(.0,1.95,-.2);mic.position.copy(up.lerp(hp,b.n=='mic'?e:e));mic.position.y+=Math.sin(e*Math.PI)*.1;mic.rotation.set(-.15,t*.6*(1-e),.12)}}
    R.toneMappingExposure=ruin?.95:1.0;R.render(sc,cam);
    X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;const ga=main?Math.max(0,...[P[0]].map(x=>t>x?1-(t-x)/.5:0)):Math.max(0,1-(t-ct)/.5);
    X.drawImage(gl,0,0);if(ga>0&&t>P[0]){for(let j=0;j<9;j++){const y=Math.floor(hash(j+Math.floor(t*24)*3)*h),hh2=Math.floor((10+hash(j+5)*50)*u),dx=(hash(j+Math.floor(t*24))-.5)*160*ga*u;X.drawImage(gl,0,y,w,hh2,dx,y,w,hh2)}}
    if(!L&&main){X.fillStyle='rgba(6,8,30,.25)';X.fillRect(0,0,w,h)}
    hud(t,i,c,ct);
  }
  const crate=add(sc,rb(.5,.72,.42,.02),oakM,.52,.36,-1.38),tbl2=grp(sc,.42,0,-.98);add(tbl2,cy(.15,.15,.02,36),darkW,0,.995,0);add(tbl2,cy(.02,.02,.98,14),darkW,0,.5,0);add(tbl2,cy(.12,.13,.02,30),darkW,0,.012,0);
  return{draw,T,frames:Math.round(T.end*FPS),canvas};
}
