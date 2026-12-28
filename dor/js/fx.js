// Semua efek tembakan di satu canvas 2D. Gambarnya sprite asli (api, asap, percikan) biar bagus tapi enteng.
const NM='muzzle_01 muzzle_02 muzzle_03 muzzle_04 muzzle_05 spark_01 spark_04 spark_05 spark_06 star_04 star_06 star_08 flame_03 flame_05 smoke_04 smoke_07 light_01 circle_03 twirl_02 scorch_01 trace_01 magic_04 dirt_02 slash_02 ex0 ex1 ex2 ex3 ex4 ex5 ex6 ex7 ex8 bs0 bs1 bs2 bs3 wp0 wp1 wp2 wp3'.split(' ');
const IX=Object.fromEntries(NM.map((n,i)=>[n,i])),T=160,R=(a=1,b=0)=>b+Math.random()*(a-b),pick=a=>a[Math.random()*a.length|0];
const img=s=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=j;i.src=s});
export class FX{
  constructor(cv){this.cv=cv;this.g=cv.getContext('2d');this.p=[];this.b=[];this.cr=[];this.num=[];this.sh=0;this.cache=new Map;this.max=230}
  async load(){[this.at,this.boom,...this.ck]=await Promise.all(['p','boom','crack0','crack1','crack2'].map(n=>img(`img/${n}.webp`)))}
  spr(n,col){const k=n+(col||'');let c=this.cache.get(k);if(c)return c;c=document.createElement('canvas');c.width=c.height=T;const g=c.getContext('2d');
    if(n=='glow'){const r=g.createRadialGradient(80,80,0,80,80,80);r.addColorStop(0,'#fff');r.addColorStop(.16,col);r.addColorStop(.45,col+'55');r.addColorStop(1,col+'00');g.fillStyle=r;g.fillRect(0,0,T,T)}
    else{const i=IX[n];g.drawImage(this.at,i%8*T,(i>>3)*T,T,T,0,0,T,T);if(col){g.globalCompositeOperation='source-atop';g.globalAlpha=.72;g.fillStyle=col;g.fillRect(0,0,T,T)}}
    this.cache.set(k,c);return c}
  add(n,col,x,y,o){if(this.p.length>this.max)this.p.splice(0,12);this.p.push({s:this.spr(n,col),x,y,vx:0,vy:0,gv:0,t:0,l:.4,a:80,z:80,r:R(6.3),w:0,o:1,add:1,dr:0,sx:1,...o})}
  // --- moncong
  muzzle(G,x,y,S,ang){const c=G.c,big=G.big?1.5:1;
    if(G.fx=='peluru'||G.fx=='sebar'){const z=S*.34*big;
      this.add(pick(['muzzle_01','muzzle_02','muzzle_03','muzzle_05']),'#ffb545',x,y,{l:.075,a:z,z:z*1.25,r:ang+R(.25,-.25),piv:1});this.add('muzzle_04',null,x,y,{l:.05,a:z*.7,z:z*.8,r:ang,piv:1});
      this.add('glow',c,x,y,{l:.09,a:z*1.5,z:z*.9,o:.75});if(Math.random()<.6)this.add('star_08','#ffd08a',x,y,{l:.06,a:z*.8,z:z,o:.8});
      for(let i=0;i<(G.big?10:3);i++)this.add('trace_01','#ffb545',x,y,this.v(ang+R(.7,-.7),R(S*3,S),{l:R(.22,.08),a:S*.08,z:S*.02,st:1,gv:S*1.6}));
      this.add('smoke_0'+pick([4,7]),'#c9c4ba',x,y,{l:R(.9,.5),a:S*.07*big,z:S*.3*big,vx:R(20,-20),vy:-S*.16,o:.26*big,add:0,w:R(1,-1)})}
    else if(G.fx=='cakar'){}
    else if(G.fx=='api'){for(let i=0;i<2;i++)this.add('ex'+(Math.random()*4|0),null,x,y,{l:.12,a:S*.09,z:S*.2})}
    else if(G.fx=='roket'||G.fx=='granat'){this.add('glow','#ff8a2a',x,y,{l:.2,a:S*.7,z:S*.4});for(let i=0;i<14;i++)this.add('wp'+(i%4),'#d9d3c8',x,y,this.v(R(6.3),R(S*.7),{l:R(1.3,.6),a:S*.12,z:S*.42,o:.5,add:0,w:R(1,-1),dr:2}));for(let i=0;i<4;i++)this.add('ex'+(i*2),null,x,y,{l:.22,a:S*.15,z:S*.4,vx:R(80,-80),vy:R(80,-80)})}
    else{this.add('glow',c,x,y,{l:.13,a:S*.42*big,z:S*.2});this.add(G.fx=='petir'?'spark_01':G.fx=='es'?'star_08':'star_06',c,x,y,{l:.12,a:S*.28,z:S*.4});this.add('circle_03',c,x,y,{l:.2,a:S*.04,z:S*.26*big,o:.6});
      for(let i=0;i<5;i++)this.add('glow',c,x,y,this.v(R(6.3),R(S*.9),{l:R(.3,.12),a:S*.05,z:2}))}}
  v(a,s,o){return{vx:Math.sin(a)*s,vy:-Math.cos(a)*s,r:a,...o}}
  shell(G,x,y,S){this.p.push({shell:1,big:G.fx=='sebar',x,y,vx:R(S*.75,S*.35),vy:-R(S*.95,S*.55),gv:S*2.9,t:0,l:.8,r:R(6),w:R(22,9),a:S*(G.big?.03:.021)})}
  // --- jejak peluru
  shot(G,a,b,S,end){const c=G.c,k={a,b,c,t:0,S,fx:G.fx};
    if(G.fx=='peluru')this.b.push({...k,l:.09,w:G.big?S*.018:S*.009});
    else if(G.fx=='sebar')for(let i=0;i<8;i++)this.b.push({...k,fx:'peluru',b:{x:b.x+R(S*.17,-S*.17),y:b.y+R(S*.17,-S*.17)},l:.09,w:S*.007});
    else if(G.fx=='laser')this.b.push({...k,l:.13,w:S*.022});
    else if(G.fx=='petir')this.b.push({...k,l:.32,w:S*.012});
    else if(G.fx=='es')this.b.push({...k,l:.16,w:S*.03,end});
    else if(G.fx=='plasma')this.b.push({...k,l:.17,w:S*.05,end});
    else if(G.fx=='roket')this.b.push({...k,l:.36,w:S*.06,end});
    else if(G.fx=='granat')this.b.push({...k,l:.5,w:S*.05,end});
    else if(G.fx=='hitam')this.b.push({...k,l:.42,w:S*.05,end});
    else if(G.fx=='rail'){this.b.push({...k,l:.55,w:S*.03});const n=26;for(let i=0;i<n;i++){const u=i/n,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u,q=i*.9,r=S*.05*(1-u*.6);this.add('glow',c,x+Math.cos(q)*r,y+Math.sin(q)*r,{l:R(.7,.35),a:S*.07*(1-u*.7),z:2,vx:Math.cos(q)*S*.12,vy:Math.sin(q)*S*.12})}}
    else if(G.fx=='api'){for(let i=0;i<3;i++){const l=R(.42,.26),dx=(b.x-a.x)/l+R(S*.35,-S*.35),dy=(b.y-a.y)/l+R(S*.35,-S*.35);this.add(pick(['flame_03','flame_05','ex1','ex3','ex5']),i?null:'#ff7a1c',a.x,a.y,{vx:dx,vy:dy,l,a:S*.05,z:S*R(.44,.28),w:R(6,-6),o:.9})}if(Math.random()<.3)this.add('bs'+(Math.random()*4|0),null,b.x,b.y,{l:.8,a:S*.12,z:S*.4,add:0,o:.3,vy:-S*.35})}
    else if(G.fx=='cakar')for(let i=-1;i<2;i++)this.b.push({...k,a:{x:b.x+S*.24+i*S*.1,y:b.y-S*.3+i*S*.05},b:{x:b.x-S*.24+i*S*.1,y:b.y+S*.26+i*S*.05},l:.26,w:S*.028})}
  hole(x,y,S,l){this.h??=[];this.h.push({x,y,S,l,t:0});this.shake(.35)}
  bolt(g,a,b,w,c,j){const n=11,dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1;const P=[a];for(let i=1;i<n;i++){const o=R(j,-j)*Math.sin(i/n*3.14);P.push({x:a.x+dx*i/n-dy/L*o,y:a.y+dy*i/n+dx/L*o})}P.push(b);
    const ln=(q,W,C)=>{g.beginPath();g.moveTo(q[0].x,q[0].y);for(const p of q)g.lineTo(p.x,p.y);g.lineWidth=W;g.strokeStyle=C;g.stroke()};ln(P,w*4,c+'44');ln(P,w*1.6,c);ln(P,w*.6,'#fff');
    if(j>8)for(let k=0;k<3;k++){const p=P[2+(R(n-4)|0)];this.bolt(g,p,{x:p.x+R(L*.3,-L*.3),y:p.y+R(L*.3,-L*.3)},w*.45,c,7)}}
  // --- kena sasaran
  impact(G,x,y,S,hit,head){const c=G.c,big=G.big?1.45:1,f=G.fx;
    if(f=='roket'||f=='granat')return this.explode(x,y,f=='granat'?S*.8:S);if(f=='hitam')return;
    if(f=='api'){if(hit&&Math.random()<.5)this.add('ex'+(Math.random()*6|0),null,x+R(S*.12,-S*.12),y+R(S*.12,-S*.12),{l:.4,a:S*.1,z:S*.28,vy:-S*.4});return}
    if(f=='cakar'){if(hit)for(let i=0;i<14;i++)this.add('trace_01','#ff3b1c',x,y,this.v(R(6.3),R(S*1.5,S*.3),{l:R(.4,.15),a:S*.12,z:3,st:1,gv:S*2.2}));this.shake(hit?.4:.1);return}
    if(f=='rail'){this.add('glow','#8fd0ff',x,y,{l:.4,a:S*1.0,z:S*.2,o:.8});this.add('circle_03',c,x,y,{l:.45,a:S*.05,z:S*1.0});for(let i=0;i<4;i++)this.add(pick(['spark_01','spark_05']),c,x,y,{l:R(.5,.2),a:S*.3,z:S*.6,w:R(5,-5)});for(let i=0;i<18;i++)this.add('trace_01','#bfe4ff',x,y,this.v(R(6.3),R(S*2.4,S*.6),{l:R(.5,.2),a:S*.12,z:3,st:1,gv:S*1.5}))}
    if(f=='peluru'||f=='sebar'){const n=hit?9:6;for(let i=0;i<n*big;i++)this.add('trace_01',hit?(head?'#ffe14d':'#ff5a1f'):'#ffc56b',x,y,this.v(R(6.3),R(S*1.7,S*.4),{l:R(.34,.14),a:S*.12*big,z:S*.02,st:1,gv:S*2,dr:2}));
      this.add('star_06',hit?'#ff6a2a':'#ffd9a0',x,y,{l:.11,a:S*.26*big,z:S*.12});this.add('dirt_02',hit?'#ff4a1c':'#b9b0a2',x,y,{l:.38,a:S*.08,z:S*.34*big,add:0,o:.8});
      this.add('smoke_07','#a8a196',x,y,{l:.6,a:S*.07,z:S*.27*big,add:0,o:.35,vy:-30})}
    if(f=='laser'||f=='plasma'){this.add('glow',c,x,y,{l:.2,a:S*.36,z:S*.12});this.add('circle_03',c,x,y,{l:.24,a:S*.05,z:S*(f=='plasma'?.6:.3)});for(let i=0;i<(f=='plasma'?16:7);i++)this.add('glow',c,x,y,this.v(R(6.3),R(S*1.1,S*.2),{l:R(.45,.15),a:S*.07,z:2,gv:S*.8,dr:2}));if(f=='plasma')this.add('twirl_02',c,x,y,{l:.4,a:S*.2,z:S*.6,w:9})}
    if(f=='petir'){this.add('glow',c,x,y,{l:.28,a:S*.7,z:S*.2,o:.8});for(let i=0;i<5;i++)this.add(pick(['spark_01','spark_04','spark_05','spark_06']),c,x+R(S*.1,-S*.1),y+R(S*.14,-S*.14),{l:R(.42,.12),a:S*.3,z:S*.46,w:R(4,-4)});for(let i=0;i<9;i++)this.add('trace_01',c,x,y,this.v(R(6.3),R(S*1.6,S*.4),{l:R(.4,.15),a:S*.1,z:4,st:1,gv:S*2}))}
    if(f=='es'){this.add('glow',c,x,y,{l:.3,a:S*.5,z:S*.2,o:.7});for(let i=0;i<3;i++)this.add('wp'+i,'#c8f0ff',x,y,{l:R(.9,.5),a:S*.12,z:S*.5,add:0,o:.45,vx:R(40,-40),vy:R(20,-50)});for(let i=0;i<13;i++)this.ice(x,y,S)}
    if(hit&&f!='roket')this.shake(.12*big)}
  ice(x,y,S){this.p.push({ice:1,x,y,vx:R(S*.9,-S*.9),vy:R(S*.3,-S*.9),gv:S*2.2,t:0,l:R(.8,.4),r:R(6),w:R(9,-9),a:R(S*.05,S*.015)})}
  explode(x,y,S){this.p.push({fl:1,x,y,vx:0,vy:0,gv:0,t:0,l:.85,a:S*1.7,r:R(6.3),w:0});this.add('glow','#ff9a3a',x,y,{l:.42,a:S*1.7,z:S*.7,o:.7});this.add('circle_03','#ffd9a8',x,y,{l:.34,a:S*.1,z:S*1.7,o:.55});
    for(let i=0;i<9;i++)this.add('ex'+i,null,x+R(S*.16,-S*.16),y+R(S*.16,-S*.16),this.v(R(6.3),R(S*.5),{l:R(.6,.3),a:S*.18,z:S*.6,w:R(2,-2),dr:3}));
    for(let i=0;i<9;i++)this.add('bs'+(i%4),null,x,y,this.v(R(6.3),R(S*.5),{l:R(1.7,.9),a:S*.25,z:S*.85,add:0,o:.6,w:R(.8,-.8),dr:2.2,gv:-S*.14}));
    for(let i=0;i<22;i++)this.add('trace_01','#ffb545',x,y,this.v(R(6.3),R(S*2.6,S*.6),{l:R(.8,.3),a:S*.12,z:S*.03,st:1,gv:S*1.8,dr:1.2}));this.shake(.6)}
  shake(v){this.sh=Math.min(1,this.sh+v)}
  dmg(x,y,n,head){const q=this.num.find(e=>e.t<.3&&e.h==head);if(q){q.n+=n;q.t=0;q.x=x;q.y=y}else this.num.push({x,y,n,h:head,t:0,dx:R(26,-26)})}
  crack(x,y,s){this.cr.push({i:pick(this.ck),x,y,s,r:R(6.3),t:0});if(this.cr.length>7)this.cr.shift()}
  // --- gambar per frame
  step(dt,W,H){const g=this.g;
    for(let i=this.b.length;i--;){const e=this.b[i];e.t+=dt;const k=Math.min(1,e.t/e.l),mx=u=>({x:e.a.x+(e.b.x-e.a.x)*u,y:e.a.y+(e.b.y-e.a.y)*u});g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
      if(e.fx=='peluru'){const p=mx(Math.max(0,k*1.5-.5)),q=mx(Math.min(1,k*1.5)),d=g.createLinearGradient(p.x,p.y,q.x+.1,q.y+.1);d.addColorStop(0,e.c+'00');d.addColorStop(1,'#fff6dc');g.strokeStyle=d;g.lineWidth=e.w*(1-k*.6);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()}
      if(e.fx=='laser'){for(const[w,c]of[[3,e.c+'40'],[1.3,e.c],[.45,'#ffffff']]){g.strokeStyle=c;g.lineWidth=e.w*w*(1-k);g.beginPath();g.moveTo(e.a.x,e.a.y);g.lineTo(e.b.x,e.b.y);g.stroke()}}
      if(e.fx=='petir'){g.globalAlpha=1-k*k;this.bolt(g,e.a,e.b,e.w*(1-k*.5),e.c,e.S*.09)}
      if(e.fx=='rail'){const o=1-k;g.globalAlpha=o;for(const[w,c]of[[5*o,e.c+'30'],[2*o,e.c+'aa'],[.7,'#ffffff']]){g.strokeStyle=c;g.lineWidth=e.w*w*(.3+o);g.beginPath();g.moveTo(e.a.x,e.a.y);g.lineTo(e.b.x,e.b.y);g.stroke()}if(k<.35)this.bolt(g,e.a,e.b,e.w*.16,e.c,8.1)}
      if(e.fx=='cakar'){const h=Math.min(1,k*2.4),f=1-Math.max(0,k*1.7-.7),px=e.a.x+(e.b.x-e.a.x)*h,py=e.a.y+(e.b.y-e.a.y)*h,mxx=(e.a.x+px)/2,my=(e.a.y+py)/2,L=Math.hypot(px-e.a.x,py-e.a.y)||1,nx=-(py-e.a.y)/L,ny=(px-e.a.x)/L;g.globalCompositeOperation='source-over';g.globalAlpha=Math.max(0,f);for(const[w,c]of[[1.5,'#5c0d05'],[.8,'#ff4a2a'],[.3,'#ffe9d0']]){g.fillStyle=c;g.beginPath();g.moveTo(e.a.x,e.a.y);g.quadraticCurveTo(mxx+nx*e.w*w+14,my+ny*e.w*w,px,py);g.quadraticCurveTo(mxx-nx*e.w*w+14,my-ny*e.w*w,e.a.x,e.a.y);g.fill()}}
      if(e.fx=='granat'){const p=mx(k);p.y-=Math.sin(k*3.14)*e.S*.3;const z=e.S*.085*(1-k*.45);g.globalCompositeOperation='source-over';g.translate(p.x,p.y);g.rotate(e.t*16);g.fillStyle='#1a1d12';g.beginPath();g.ellipse(0,0,z,z*.72,0,0,7);g.fill();g.fillStyle='#59662f';g.beginPath();g.ellipse(-z*.1,-z*.12,z*.8,z*.5,0,0,7);g.fill();g.fillStyle='#ffa03a';g.fillRect(-z*.2,-z*.72,z*.3,z*1.44);if(Math.random()<.7)this.add('wp'+(Math.random()*4|0),'#d8d0c2',p.x,p.y,{l:.55,a:z*.9,z:z*2.6,add:0,o:.35})}
      if(e.fx=='hitam'){const p=mx(k),z=e.S*.3*(1-k*.3),q=this.spr('glow',e.c);g.drawImage(q,p.x-z,p.y-z,z*2,z*2);g.globalCompositeOperation='source-over';g.fillStyle='#050208';g.beginPath();g.arc(p.x,p.y,z*.3,0,7);g.fill();this.add('glow',e.c,p.x+R(16,-16),p.y+R(16,-16),{l:.4,a:z*.4,z:3})}
      if('es plasma roket'.includes(e.fx)){const p=mx(e.fx=='roket'?k*k:k),z=e.S*(e.fx=='roket'?.4*(1-k*.72):.34*(1-k*.55)),s=this.spr('glow',e.c);g.drawImage(s,p.x-z/2,p.y-z/2,z,z);
        if(e.fx=='plasma'){const t=this.spr('twirl_02',e.c);g.translate(p.x,p.y);g.rotate(e.t*40);g.drawImage(t,-z*.4,-z*.4,z*.8,z*.8)}
        if(e.fx=='roket'){for(let j=0;j<2;j++)this.add('ex'+(j*3),null,p.x+R(6,-6),p.y+R(6,-6),{l:.2,a:z*.5,z:z*.1});this.add('wp'+(Math.random()*4|0),'#cfc8bc',p.x,p.y,{l:R(1.1,.5),a:z*.35,z:z*.95,add:0,o:.42,vy:-14,w:R(1,-1)})}
        if(e.fx=='es')this.add('star_04',e.c,p.x+R(14,-14),p.y+R(14,-14),{l:.35,a:z*.5,z:3})}
      g.restore();if(k>=1){this.b.splice(i,1);e.end&&e.end()}}
    if(this.h)for(const h of this.h){h.t+=dt;const k=h.t/h.l,gr=Math.min(1,h.t*5)*Math.min(1,(1-k)*7),r=h.S*.17*gr*(1+Math.sin(h.t*30)*.04);if(k>=1)continue;const q=this.spr('glow','#a45cff'),tw=this.spr('twirl_02','#c79bff'),ci=this.spr('circle_03','#ffd0ff');g.save();g.translate(h.x,h.y);g.globalCompositeOperation='source-over';g.globalAlpha=.5*gr;g.fillStyle='#0a0414';g.beginPath();g.arc(0,0,r*2.6,0,7);g.fill();g.globalCompositeOperation='lighter';g.globalAlpha=.8;g.drawImage(q,-r*4,-r*4,r*8,r*8);for(let i=0;i<3;i++){g.save();g.rotate(h.t*(9-i*2.2)+i*2);g.scale(1,.86);g.globalAlpha=.85-i*.2;const z=r*(2.1+i*.95);g.drawImage(tw,-z,-z,z*2,z*2);g.restore()}
      g.save();g.rotate(-.35);g.scale(1,.3);g.globalAlpha=1;g.drawImage(ci,-r*3.6,-r*3.6,r*7.2,r*7.2);g.restore();g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#020104';g.beginPath();g.arc(0,0,r,0,7);g.fill();g.strokeStyle='#f3dcff';g.lineWidth=Math.max(1,r*.07);g.stroke();g.restore();
      if(k<.85)for(let i=0;i<2;i++){const a=R(6.3),d=h.S*R(.75,.45),l=R(.5,.3);this.add('trace_01',pick(['#c79bff','#ff9df0','#ffffff']),h.x+Math.cos(a)*d,h.y+Math.sin(a)*d,{vx:(-Math.cos(a)*.95-Math.sin(a)*.55)*d/l,vy:(-Math.sin(a)*.95+Math.cos(a)*.55)*d/l,l,a:h.S*.13,z:h.S*.03,st:1})}
      if(k>.93&&!h.x2){h.x2=1;this.add('glow','#c79bff',h.x,h.y,{l:.35,a:h.S*1.3,z:h.S*.1,o:.7});this.add('circle_03','#e6ccff',h.x,h.y,{l:.4,a:h.S*.1,z:h.S*1.6});for(let i=0;i<18;i++)this.add('trace_01','#d3a8ff',h.x,h.y,this.v(R(6.3),R(h.S*2.2,h.S*.6),{l:R(.5,.2),a:h.S*.12,z:3,st:1}));this.shake(.6)}}
    if(this.h)this.h=this.h.filter(h=>h.t<h.l);
    for(const pass of[0,1]){g.globalCompositeOperation=pass?'lighter':'source-over';
      for(const p of this.p){if((p.add?1:0)!=pass)continue;const k=p.t/p.l;if(k>=1)continue;
        if(p.shell){g.globalAlpha=1;g.save();g.translate(p.x,p.y);g.rotate(p.r);const w=p.a*2.6,h=p.a,d=g.createLinearGradient(0,-h/2,0,h/2);d.addColorStop(0,p.big?'#ff8a6a':'#fff0b8');d.addColorStop(.4,p.big?'#d3301b':'#d59a2f');d.addColorStop(1,p.big?'#6c1509':'#6b4510');g.fillStyle=d;g.fillRect(-w/2,-h/2,w,h);if(p.big){g.fillStyle='#d8a640';g.fillRect(-w/2,-h/2,w*.28,h)}g.restore();continue}
        if(p.ice){g.save();g.translate(p.x,p.y);g.rotate(p.r);g.globalAlpha=(1-k)*.92;g.fillStyle='#d9f6ff';g.beginPath();g.moveTo(0,-p.a);g.lineTo(p.a*.6,p.a*.3);g.lineTo(-p.a*.5,p.a);g.fill();g.fillStyle='#7fcff2';g.beginPath();g.moveTo(0,-p.a);g.lineTo(-p.a*.5,p.a);g.lineTo(-p.a*.7,0);g.fill();g.restore();continue}
        if(p.fl){const f=Math.min(63,k*64|0);g.save();g.globalAlpha=1;g.translate(p.x,p.y);g.rotate(p.r);g.drawImage(this.boom,f%8*128,(f>>3)*128,128,128,-p.a*0.482,-p.a*0.742,p.a,p.a);g.restore();continue}
        const z=p.a+(p.z-p.a)*(1-(1-k)*(1-k));g.globalAlpha=p.o*(p.add?1-k*k:(1-k)*Math.min(1,k*9));g.save();g.translate(p.x,p.y);g.rotate(p.r);
        if(p.st)g.drawImage(p.s,-z*.5,-z*.9,z,z*1.8);else if(p.piv)g.drawImage(p.s,-z/2,-z*.88,z,z);else g.drawImage(p.s,-z/2,-z/2,z,z);g.restore()}}
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
    for(const p of this.p){p.t+=dt;const f=Math.exp(-(p.dr||0)*dt);p.vx*=f;p.vy=p.vy*f+p.gv*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;if(p.st)p.r=Math.atan2(p.vx,-p.vy)}this.p=this.p.filter(p=>p.t<p.l);
    this.sh=Math.max(0,this.sh-dt*2.6)}
  nums(dt,S){const g=this.g;g.textAlign='center';for(const e of this.num){e.t+=dt;const k=e.t/.85,pop=1+Math.max(0,.12-e.t)*5;g.globalAlpha=Math.min(1,(1-k)*2.4);g.font=`${Math.round(S*(e.h?.115:.085)*pop)}px "Bowlby One",sans-serif`;g.lineWidth=S*.018;g.lineJoin='round';g.strokeStyle='#15110e';g.fillStyle=e.h?'#ffd21f':'#fff6e6';const x=e.x+S*.16+e.dx,y=e.y-S*.1-k*S*.2;g.strokeText(e.n,x,y);g.fillText(e.n,x,y)}g.globalAlpha=1;this.num=this.num.filter(e=>e.t<.85)}
  glass(dt,W,H){const g=this.g;for(const c of this.cr){c.t+=dt;const a=Math.min(1,(4.5-c.t)*.8);if(a<=0)continue;g.save();g.globalAlpha=a;g.translate(c.x*W,c.y*H);g.rotate(c.r);g.drawImage(c.i,-c.s/2,-c.s/2,c.s,c.s);g.restore()}this.cr=this.cr.filter(c=>c.t<4.5)}
  clear(){this.h=[];this.p=[];this.b=[];this.cr=[];this.num=[];this.sh=0}
}
