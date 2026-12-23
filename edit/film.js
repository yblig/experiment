const W=1080,H=1920,FPS=30,B=.517254,T0=4.145,DUR=1895/30;
const K='#0E0D11',P='#F6F1E7',V='#FF4A1C',C='#2433F5',Y='#FFE11A';
const mk=(w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
const S=mk(),TMP=mk(),SUB=mk(),out=document.getElementById('out').getContext('2d');
let c=S;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,L=(a,b,t)=>a+(b-a)*t;
const u=(b,at,d)=>cl((b-at)/d);
const eo=t=>t>=1?1:1-Math.pow(2,-10*t),ei=t=>t<=0?0:Math.pow(2,10*t-10),io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const bk=t=>{const s=2.2;return t<=0?0:1+(s+1)*Math.pow(t-1,3)+s*Math.pow(t-1,2)};
const hit=(b,at,k=5)=>b<at?0:Math.exp(-(b-at)*k);
const R=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const env=t=>{let e=0;for(const[a,s]of ON){if(a>t)break;const d=t-a;if(d<.6)e=Math.max(e,s*Math.exp(-d*11))}return e};
const sp=t=>SP[cl(Math.round(t*30),0,SP.length-1)];
const bg=x=>{c.fillStyle=x;c.fillRect(-300,-300,W+600,H+600)};
const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x-w/2,y-h/2,w,h)};
const G=(x,y,f,s=1,r=0,sy=s)=>{c.save();c.translate(x,y);r&&c.rotate(r);(s!=1||sy!=1)&&c.scale(s,sy);f();c.restore()};
const MC={};
function met(s,f){const k=f+s;if(MC[k])return MC[k];c.save();c.setTransform(1,0,0,1,0,0);c.font=`200px ${f}`;c.textAlign='left';c.textBaseline='alphabetic';const m=c.measureText(s);c.restore();return MC[k]={l:m.actualBoundingBoxLeft,r:m.actualBoundingBoxRight,a:m.actualBoundingBoxAscent,d:m.actualBoundingBoxDescent}}
// teks ditarik pas ke kotak
function fit(s,x,y,w,h,col,f='BS'){const m=met(s,f),mw=m.l+m.r,mh=m.a+m.d;if(w<1||h<1)return;c.save();c.translate(x-w/2,y-h/2);c.scale(w/mw,h/mh);c.font=`200px ${f}`;c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(s,m.l,m.a);c.restore()}
function mono(s,x,y,z,col,al='left',f='GM'){c.font=`${z}px ${f}`;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)}
const rr=(x,y,w,h,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
// pelat pres raksasa, k=0 kebuka, 1 ketutup di garis y
function press(k,y,col,tooth){const g=(1-k)*1250;for(const d of[-1,1]){const e=y+d*g;c.fillStyle=col;d<0?c.fillRect(-300,e-2600,W+600,2600):c.fillRect(-300,e,W+600,2600);
 c.fillStyle=tooth;for(let i=-3;i<16;i++){c.beginPath();const x=i*110;if(d<0){c.moveTo(x,e-40);c.lineTo(x+55,e-40);c.lineTo(x+5,e-150);c.lineTo(x-50,e-150)}else{c.moveTo(x,e+40);c.lineTo(x+55,e+40);c.lineTo(x+105,e+150);c.lineTo(x+50,e+150)}c.fill()}}}

// ---------- INTRO
const Q='siapa lo?',KT=[.35,.45,.55,.79,1.04,1.25,1.44,1.58,1.72];
function intro(t){bg(K);const n=KT.filter(a=>a<=t).length;const z=Math.pow(t<3.45?0:cl((t-3.45)/.69),4);
 const up=eo(cl((t-2.08)/.35));const cw=.6*96;let cx=120+n*cw+26,cy=960;
 const down=t>2.08;if(down){cx=146;cy=L(960,1060,up)}
 const jit=t>2.8?(t-2.8)*7:0;const s=1+z*46;
 c.save();c.translate(W/2,H/2);c.scale(s,s);c.translate(-L(W/2,cx,cl(z*6)),-L(H/2,cy,cl(z*6)));
 mono(Q.slice(0,n),120,L(960,900,up),96,P);
 const on=t<.35?Math.floor(t*4)%2==0:t<2.08||[2.47,2.86,3.12].reduce((v,a)=>t>a?!v:v,true)||t>3.12;
 if(on)box(cx+(R(Math.floor(t*30))-.5)*jit*4,cy+(R(Math.floor(t*30)+9)-.5)*jit*3,52,112,V);c.restore()}

// ---------- A
function s0(b){bg(V);const W6='CLAUDE';if(b<3){const i=Math.floor(b*2),l=b*2-i,p=eo(cl(l*2.2));for(let j=Math.max(0,i-1);j<i;j++)G(W/2,H/2,()=>fit(W6[j],0,0,900,1560,K),1,0);
  if(i){bg(V)}G(W/2+(i%2?-1:1)*(1-p)*500,H/2,()=>fit(W6[i],0,0,L(300,960,p),L(2300,1640,p),K));
  for(let k=0;k<6;k++)box(90+k*46,96,30,k<=i?60:14,K)}
 else{const p=bk(cl((b-3)*2.6));bg(K);G(W/2,H/2,()=>fit(W6,0,0,1720*L(.6,1,p),930*p,V),1,-Math.PI/2)}}
function rows(b,word,n,cols,top=0,hh=H,spd=1){const w=[];let tot=0;for(let i=0;i<n;i++){let v=1;for(let q=0;q<8;q++)if((q*4+1)%n==i)v+=7*hit(b,q/2,3.2)*(b>=q/2);w.push(v);tot+=v}let y=top;for(let i=0;i<n;i++){const h=hh*w[i]/tot;c.fillStyle=cols[i%cols.length][0];c.fillRect(-300,y,W+600,h+2);const d=i%2?1:-1,ww=1020,off=((b*spd*260*d+i*190)%ww+ww)%ww;for(let k=-2;k<2;k++)fit(word,W/2+off+k*ww+0,y+h/2,ww-70,Math.max(4,h-24),cols[i%cols.length][1]);y+=h}}
function s1(b){rows(b,'CLAUDE',9,[[V,K],[P,V],[K,P]]);const p=bk(u(b,1,.5));if(p>0)G(W/2,H/2,()=>{box(0,0,960,190,K);box(0,0,944,174,P);mono('bikinan Anthropic',-30,4,80,K,'center');if(Math.floor(b*2)%2==0)box(430,0,34,92,V)},1,-.05,p)}
// orang dari titik
const inMan=(x,y)=>{const d=Math.hypot(x,(y+330)/1.12);if(d<175)return 1-d/330;const sh=430-Math.pow(cl((y+60)/170),.5)*0;if(y>-110&&y<560){const w=y<60?Math.sqrt(cl((y+110)/170))*400:400+(y-60)*.05;if(Math.abs(x)<w)return .95-Math.abs(x)/900}return 0};
function s2(b){bg(P);const ex=b<2?0:(eo(u(b,2,1.1))*.72+u(b,2,2)*.28),st=38;for(let y=-560;y<560;y+=st)for(let x=-460;x<=460;x+=st){const v=inMan(x,y);if(!v)continue;const i=x*7+y*13;const pp=eo(cl(b*1.6-R(i)*.6));const a=Math.atan2(y,x)+R(i+1)*.8,d=ex*(60+R(i+2)*820);const r=st*.62*v*pp*(1+.3*Math.sin(y*.02-b*6));const X=W/2+x+Math.cos(a)*d,YY=H/2+10+y+Math.sin(a)*d;
  if(ex>0){mono('01{}<>/;=+'[Math.floor(R(i+3)*10)],X,YY,40+R(i)*50,R(i+5)>.7?V:K,'center')}else{c.fillStyle=K;c.beginPath();c.arc(X,YY,r,0,7);c.fill()}}
 const p=bk(u(b,.0,.45)),q=bk(u(b,1,.45));fit('BUKAN',W/2,220,960*p,270,V);if(q>0)fit('ORANG',W/2,H-230,960,300*q,K);
 const s=eo(u(b,2,.35));if(s>0){c.save();c.translate(W/2,H-230);c.rotate(-.06);box(-540+540*s,0,1080*s,54,V);c.restore()}}
function robot(sy,b,eye){c.save();c.scale(1+(1-sy)*.55,sy);const o=K;box(0,-430,14,130,o);c.fillStyle=V;c.beginPath();c.arc(0,-500,36,0,7);c.fill();rr(-250,-370,500,340,40,o);for(const d of[-1,1]){rr(d*115-70,-280,140,120,18,P);box(d*115+eye*30,-220,50,60,V);rr(d*300-32,-250,64,130,16,o);rr(d*370-55,30,110,360,40,o);rr(d*130-70,450,140,200,26,o)}for(let i=0;i<7;i++)box(-120+i*40,-90,22,40+20*Math.sin(b*12+i),P);box(0,-10,90,60,o);rr(-290,10,580,450,40,o);for(let i=0;i<3;i++)for(let j=0;j<4;j++)rr(-210+j*110,90+i*105,84,74,12,(i+j+Math.floor(b*4))%3?P:V);c.restore()}
function s3(b){bg(Y);const k=b<2?ei(u(b,1.5,.5))*1:b<3?1:1-io(u(b,3,.45));const sq=b<2?1-.93*cl((ei(u(b,1.5,.5))-.45)/.55):.07;const bounce=b>3?1+hit(b,3.2,6)*Math.sin((b-3.2)*18)*1.2:1;
 fit('BUKAN',W/2,220,960,270*bk(u(b,0,.4)),K);fit('ROBOT',W/2,H-230,960*bk(u(b,.5,.4)),300,K);
 G(W/2,H/2+(b<2?0:10),()=>robot(sq*bounce,b,Math.sin(b*5)),.84);
 if(k>.001)press(k,H/2,C,Y);
 if(b>=2&&b<3){fit('KREKK',W/2,H/2-430,900*bk(u(b,2,.3)),420,P);mono('(bunyi pres)',W/2,H/2+420,70,P,'center')}
 if(b>=2)for(let i=0;i<40;i++){const a=R(i)*6.3,d=eo(u(b,2,1.5))*(300+900*R(i+7));box(W/2+Math.cos(a)*d*1.2,H/2+Math.sin(a)*d*.35+900*Math.pow(u(b,2,2),2),24*R(i+3)+8,24,i%3?K:V)}}
const GL='abcdefghijklmnopqrstuvwxyzABCDEFGH0123456789{}[]()<>/=+*&?!;:'.split('');
function tunnel(b,col,col2,sp=1){for(let i=0;i<340;i++){const z=((R(i)*20-b*3*sp)%20+20)%20+.35;const a=R(i+50)*6.283+b*.12,r=1.1+R(i+90)*3;const x=Math.cos(a)*r/z*900,y=Math.sin(a)*r/z*1100;if(Math.abs(x)>900||Math.abs(y)>1300)continue;c.globalAlpha=cl((20-z)/8);mono(GL[(i*7+Math.floor(b*2+R(i)*4))%GL.length],W/2+x,H/2+y,Math.min(520,300/z),R(i+4)>.82?col2:col,'center')}c.globalAlpha=1}
function s4(b){bg(K);tunnel(b,P,V);const ws=[['GW',0],['ITU',1],['TEKS.',2]];const cur=b<1?0:b<2?1:2,p=bk(u(b,cur,.4));
 const hh=[420,420,560][cur];c.save();c.translate(W/2,H/2);c.scale(p,p);box(0,0,1000,hh+90,V);fit(ws[cur][0],0,0,[760,860,920][cur],hh,K);c.restore();
 if(b>3){const q=eo(u(b,3,.4));mono('doang',W/2+300,H/2+400,120*q,P,'center')}}
const MSK={};
function mask(w){if(MSK[w])return MSK[w];const cw=45,nx=24,ny=43;const o=c;c=mk(nx*6,ny*6);const cc=c;fit(w,nx*3,ny*3,nx*6*.94,ny*6*.5,'#fff');c=o;const d=cc.getImageData(0,0,nx*6,ny*6).data,m=[];for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){let s=0;for(let j=0;j<6;j++)for(let i=0;i<6;i++)s+=d[((y*6+j)*nx*6+x*6+i)*4+3];m.push(s/36/255)}return MSK[w]=m}
function s5(b){const i=b<1?0:b<2?1:2;const w=['ANGKA','BANYAK','BANGET'][i],l=b-i,m=mask(w);bg(i==1?P:V);const fg=K,dim=i==1?'#d9d2c3':'#e03c12';
 for(let y=0;y<43;y++)for(let x=0;x<24;x++){const d=Math.hypot(x-11.5,(y-21)*1)/22;const p=cl((l*2.6-d)*4);const on=m[y*24+x]*p>.45;const wv=Math.sin(d*9-b*9);if(on)box(x*45+22,y*45+1,45.5,45.5,fg);c.fillStyle=on?(i==1?P:V):dim;c.font=`${on?38:30+8*wv}px GM`;c.textAlign='center';c.textBaseline='middle';c.fillText(Math.floor(R(x*31+y*17+Math.floor(b*(on?4:10)+R(x+y*24)*3))*10),x*45+22,y*45+4+ (on?0:wv*5))}}
const CAND=[['KASUR',.41],['ATAP',.33],['KARDUS',.23],['HATI LO',.03]];
function s67(b){if(b<6){bg(P);mono('cara kerja gw:',70,130,58,K);mono('nebak kata berikutnya',70,200,58,V);
  const ln=['KUCING','DUDUK','DI'];ln.forEach((s,i)=>{const p=bk(u(b,i*.5,.35));if(p>0){const y=390+i*265;fit(s,70+(i==2?300:940)/2,y,(i==2?300:940),225*p,K)}});
  if(b>1.5&&Math.floor(b*4)%2==0||b>2)box(430+40,920,60,225,V);if(b>1.5)for(let i=0;i<4;i++)box(580+i*130,1015,90,16,K);
  CAND.forEach(([s,v],i)=>{const p=eo(u(b,2+i*.5,.5));if(p<=0)return;const y=1190+i*165;const sel=b>4?[0,1,2,3,2,1,2,3,3,3][Math.min(9,Math.floor((b-4)*4.0))]==i:false;c.fillStyle=sel?V:K;c.fillRect(70,y,L(0,Math.max(26,940*v/.41*.5),p),132);mono(s,70+Math.max(26,940*v/.41*.5)*p+28,y+70,72,sel?V:K);mono(Math.round(v*100*p)+'%',1010,y+70,72,sel?V:K,'right')})}
 else{const l=b-6,p=bk(cl(l*2.6));bg(V);c.fillStyle='#d93608';const s=1+.12*hit(l%1,0,5);G(W/2,H/2-40,()=>{c.beginPath();c.moveTo(0,620);c.bezierCurveTo(-900,40,-620,-640,0,-260);c.bezierCurveTo(620,-640,900,40,0,620);c.fill()},s*1.05*p);
  fit('HATI',W/2,H/2-230,940*p,520,K);const q=bk(cl((l-.5)*2.6));if(q>0)fit('LO',W/2,H/2+330,940,520*q,K);if(l>1.05)mono('3% doang padahal',W/2,H-180,72,P,'center')}}

// ---------- B
function key(x,y,w,s,prs,f,tc){const d=70,o=prs*58;rr(x+8,y+d+8,w-16,w-16,30,'#0d168f');rr(x+8,y+o+40,w-16,w-16-0,30,'#c9c2b4');rr(x+8,y+o,w-16,w-16,30,f);if(s)fit(s,x+w/2,y+o+w/2-6,w*(s=='I'?.13:.42),w*.5,tc)}
function s8(b,t){bg(C);const txt=['   ','LO ','   ','NGE','TIK','   '];c.save();c.translate(W/2,H/2);c.rotate(-.16);c.scale(1.12,.98);const n=5,k=300;const order=[[1,0],[1,1],[3,0],[3,1],[3,2],[4,0],[4,1],[4,2]];
 for(let r=-1;r<7;r++)for(let q=-1;q<5;q++){const s=(txt[r]||'')[q]||'';let idx=order.findIndex(o=>o[0]==r&&o[1]==q);let pr=0,lit=false;if(idx>=0){const a=[0,.5,1,1.25,1.5,2,2.25,2.5][idx];pr=hit(b,a,5);lit=b>=a;if(b>3)pr=Math.max(pr,hit(b,3,4))}else{const f=Math.floor(b*4);if(R(r*13+q*7+f*3)>.86)pr=hit(b*4-f,0,2)}
  key(-450-0+q*k+(r%2?0:0),-1000+r*k+40,k,s.trim(),pr,lit?Y:P,K)}c.restore()}
function s9(b){bg(K);const g=b/3.2;
 for(let i=0;i<6;i++)branch(W/2,H/2,i*Math.PI/3+b*.1,270,0,i+1,g,b);
 const e=hit(b%1,0,4);c.fillStyle=K;c.beginPath();c.arc(W/2,H/2,300+e*24,0,7);c.fill();c.lineWidth=14;c.strokeStyle=Y;c.stroke();fit('GW',W/2,H/2-85,240,150,P);fit('MIKIR',W/2,H/2+90,430,150,Y);
 const st=['hmm.','hmmm.','hmmmm.','oh!'][Math.min(3,Math.floor(b))];mono(st,W/2,H-170,90,P,'center')}
function branch(x,y,a,l,d,id,g,b){const p=eo(cl(g*6.5-d));if(p<=0)return;const X=x+Math.cos(a)*l*p,Z=y+Math.sin(a)*l*p*1.25;c.strokeStyle=d%2?Y:P;c.lineWidth=Math.max(3,20-d*3.6);c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(X,Z);c.stroke();if(d<5&&g*6.5-d>1)for(const s of[-1,1])branch(X,Z,a+s*(.52-.03*d)+Math.sin(b*2+id)*.05,l*.78,d+1,id*2+s,g,b);else{c.fillStyle=(id+Math.floor(b*4))%3?P:V;c.beginPath();c.arc(X,Z,13+9*hit(b%.5,0,8),0,7);c.fill()}}
let SRC=null;
function s10(b){bg(C);if(!SRC)SRC=(s0+'\n'+s2+'\n'+s3+'\n'+s13).replace(/;/g,';\n').split('\n').map(x=>x.trim()).filter(x=>x.length>3).slice(0,120);
 c.save();c.transform(1,-.13,.0,1,0,130);const off=b*620;for(let i=0;i<70;i++){const y=260+i*74-off*1.0+300;if(y<-150||y>H+200)continue;const s=SRC[i%SRC.length];const cut=Math.floor(cl((b*3.2+3.6)-i*.17,0,1)*Math.min(40,s.length));mono(String(i+1).padStart(2,'0'),40,y,42,'#8b94ff');mono(s.slice(0,cut),130,y,42,/function|const|for|if/.test(s)?Y:P);if(cut>0&&cut<Math.min(40,s.length))box(130+cut*25.2+16,y,24,50,V)}c.restore();
 const p=bk(u(b,0,.4)),q=bk(u(b,2,.4));if(b<2)G(W/2,H-360,()=>{box(0,0,1000,300,Y);fit('GW NGODING',0,0,920,210,K)},p,-.13*0);else G(W/2,H-360,()=>{box(0,0,1000,360,V);fit('INI KODE',0,-85,900,130,K);fit('VIDEO INI',0,85,900,130,P)},1,0,q)}
const MW=[['GAME',Y,K],['WEB',Y,K],['APLIKASI',P,C],['LAGU',P,C],['FILM',V,K],['PUISI',V,K],['PR LO',K,Y],['CURHATAN',K,Y]];
function s11(b){const i=Math.min(7,Math.floor(b*2)),l=b*2-i;const[w,g,f]=MW[i];bg(g);const a=b*3;c.save();c.globalAlpha=.16;c.fillStyle=f;c.strokeStyle=f;c.lineWidth=26;
 if(i==0)for(let y=0;y<16;y++)for(let x=0;x<9;x++)(x+y)%2&&c.fillRect(x*120,y*120+a*20,120,120);
 if(i==1)for(let k=0;k<14;k++){c.beginPath();c.ellipse(W/2,H/2,Math.abs(Math.sin(k*.22+a*.3))*900,900,0,0,7);c.stroke()}
 if(i==2)for(let y=0;y<8;y++)for(let x=0;x<4;x++)rr(35+x*260,30+y*240,220,200,50,f);
 if(i==3)for(let x=0;x<18;x++){const h=300+700*Math.abs(Math.sin(x*1.7+a*3));c.fillRect(x*62,H/2-h/2,38,h)}
 if(i==4)for(let k=-1;k<14;k++){c.fillRect(40,k*150+a*80%150,90,90);c.fillRect(W-130,k*150+a*80%150,90,90)}
 if(i==5)for(let k=0;k<20;k++)c.fillRect(100,60+k*100,300+R(k)*600,20);
 if(i==6)for(let k=0;k<30;k++){c.fillRect(0,k*90,W,6);c.fillRect(k*90,0,6,H)}
 if(i==7)for(let k=0;k<7;k++)rr(k%2?380:60,60+k*270,640,200,90,f);
 c.restore();const p=bk(cl(l*2.4));G(W/2,H/2,()=>fit(w,0,0,980*L(.7,1,p),L(900,560,p),f));}
// kota
const BLD=[];for(let i=0;i<150;i++){const side=i%2?1:-1;BLD.push({x:side*(2.1+R(i)*.6+(i%6>3?3.2+R(i+3)*2:0)),z:Math.floor(i/2)*.62+2,w:1.3+R(i+11)*.7,d:1.0,h:1.6+R(i+21)*7*(i%6>3?1.3:.8),k:i})}
function s13(b){const cam=b*2.6+(b>4?Math.pow(b-4,2)*.7:0),f=980,hy=H*.6,cy=1.25;const PX=(x,y,z)=>[W/2+x*f/z,hy-(y-cy)*f/z];bg(Y);
 c.fillStyle=V;const sr=250+40*hit(b%1,0,4);box(W/2,hy-330,150+20*hit(b%1,0,4),660,V);
 c.fillStyle=K;c.fillRect(-300,hy,W+600,H);for(let i=0;i<30;i++){const z=((i*1.2-cam)%36+36)%36+.4;const[a,y1]=PX(-.09,0,z),[q]=PX(.09,0,z),[,y2]=PX(0,0,z+.55);c.fillStyle=Y;c.fillRect(a,y2,q-a,y1-y2)}
 const L2=BLD.map(o=>({...o,zz:o.z-cam})).filter(o=>o.zz>-.5&&o.zz<34).sort((a,q)=>q.zz-a.zz);
 for(const o of L2){const g=bk(cl((b*5-3-o.z*.55+R(o.k)*2)*.45));const h=o.h*Math.max(0,g)*(1+.1*hit(b%1,0,5)*R(o.k+2));if(h<.05)continue;const z1=Math.max(.35,o.zz),z2=o.zz+o.d;if(z2<.4)continue;const s=Math.sign(o.x),xi=o.x-s*o.w/2,xo=o.x+s*o.w/2;const fog=cl(o.zz/34);
  const A=PX(xi,0,z1),A2=PX(xi,h,z1),D=PX(xi,0,z2),D2=PX(xi,h,z2),E=PX(xo,h,z1);
  c.fillStyle='#141c9e';c.beginPath();c.moveTo(...A);c.lineTo(...A2);c.lineTo(...D2);c.lineTo(...D);c.fill();
  c.fillStyle=o.k%7==0?V:C;c.fillRect(Math.min(A[0],E[0]),E[1],Math.abs(A[0]-E[0]),A[1]-E[1]);
  const fw=f/z1;if(fw>26){const nx=3,ny=Math.floor(h/.42);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){if(R(o.k*9+y*3+x+Math.floor(b*2)*(R(y+x+o.k)>.8))<.4)continue;const[wx,wy]=PX(Math.min(xi,xo)+o.w*(x+.25)/nx,y*.42+.34,z1);if(wy>H+50||wx>W+80||wx<-80)continue;c.fillStyle=P;c.fillRect(wx,wy,fw*o.w*.5/nx,fw*.2)}}}
 const a=b<4?['DARI','SATU','KALIMAT',''][Math.min(2,Math.floor(b))]:['JADI','SATU','KOTA'][Math.min(2,Math.floor(b-4))];const l=b<4?(b<3?b%1:1):(b<6?b%1:1),p=bk(cl(l*2.5));
 G(W/2,320,()=>{box(0,0,1000,b<4?380:460,b<4?K:V);fit(a,0,0,910,b<4?290:360,b<4?Y:K)},1,0,p)}
function s14(b){bg(K);const c0=[W/2,H/2-60],e=hit(b%1,0,4);for(let i=0;i<60;i++){const a=i*Math.PI/30,l=i%5?30:90;c.save();c.translate(...c0);c.rotate(a);box(0,-470-e*14,i%5?8:20,l,i%5?'#77727f':P);c.restore()}
 const st=b<2?io(cl(b/2)):1;const m=L(0,20*6.283,st)+(b>2?(b-2)*.1:0);c.save();c.translate(...c0);c.save();c.rotate(m);box(0,-190,26,420,P);c.restore();c.rotate(L(-3.6,Math.PI/2,st));box(0,-130,44,300,Y);c.restore();c.fillStyle=V;c.beginPath();c.arc(...c0,38,0,7);c.fill();
 fit(b<2?'JAM '+Math.floor(L(-7,3,st)+24)%24+' PAGI?':'JAM 3 PAGI?',W/2,190,940,190,Y);if(b>=2){const p=bk(u(b,2,.4));G(W/2,H-250,()=>{box(0,0,1000,360,V);fit('GAS AJA',0,0,920,260,K)},1,0,p)}}
function s15(b){if(b<2.52){const i=b<1.25?0:1,l=b-(i?1.25:0),p=bk(cl(l*2.4));bg(i?V:Y);fit('GA',W/2,520,940,700*p,K);fit(i?'CAPEK':'TIDUR',W/2,1370,940*p,860,K)}else{bg(K);const s='kasur aja ga punya';const n=Math.floor((b-2.6)*22);mono(s.slice(0,Math.max(0,n)),W/2-18*20.4,H/2,68,P);if(n<s.length||Math.floor(b*4)%2)box(W/2-18*20.4+cl(n,0,s.length)*40.8+22,H/2,34,80,V)}}

// ---------- A'
function s16(b){if(b<1){bg(V);fit('TAPI',W/2,H/2,980*L(1.5,1,eo(cl(b*2))),1700*L(1.5,1,eo(cl(b*2))),K)}
 else if(b<2){bg(P);const p=bk(cl((b-1)*2.4));fit('KADANG',W/2,600,960*p,620,K);const q=bk(cl((b-1.5)*2.4));fit('GW',W/2,1360,960,680*q,K)}
 else{bg(P);const ord='SLAAH',l=eo(u(b,3,.35));const xs=[0,1,2,3,4],tg=[0,2,1,3,4];for(let i=0;i<5;i++){const pos=L(xs[i],tg[i],l),y=H/2+(i==1?-1:i==2?1:0)*Math.sin(l*Math.PI)*500;const p=bk(cl((b-2-i*.06)*3));fit(ord[i],W/2-400+pos*200,y,180,1150*p,(i==1||i==2)?V:K)}
  if(b<3){c.strokeStyle=V;c.lineWidth=22;c.beginPath();for(let x=0;x<=960;x+=20)c.lineTo(60+x,H/2+680+Math.sin(x*.05)*24);c.stroke();mono('typo',W/2,H/2+780,80,V,'center')}else mono('nah gitu',W/2,H/2+760,80,K,'center')}}
function s17(b){bg(Y);const k=b<2?ei(u(b,1.5,.5)):b<2.6?1:1-io(u(b,2.6,.4));mono('PEDE BANGET',W/2,150,96,K,'center');fit('2+2=',W/2,480,900,360,K);
 const sq=b<2?1-.94*cl((ei(u(b,1.5,.5))-.5)/.5):0;if(b<2)G(W/2,1300,()=>fit('5',0,0,640*(2-sq),1000*sq*bk(cl(b*2.5)),K));else if(b>2.6)G(W/2,1300,()=>fit('4',0,0,680,1000*bk(u(b,2.65,.6)),V));
 if(k>.001){c.save();c.beginPath();c.rect(-300,-300,W+600,H+600);c.clip();press(k,1300,C,Y);c.restore()}
 if(b>=2&&b<2.6)fit('EH',W/2,700,700,500*bk(cl((b-2)*4)),P)}
function s18(b){bg(P);const s='STRAWBERRY';let r=0;for(let i=0;i<10;i++){const x=W/2+(i%2?240:-240),y=330+Math.floor(i/2)*300;const isR=s[i]=='R';if(isR)r++;const on=isR&&b>=r;const p=bk(cl(b*3-i*.12));const h=isR?hit(b,r,4):0;if(on)G(x,y,()=>{c.fillStyle=V;c.fillRect(-225,-142,450,284)},1+h*.18);G(x,y,()=>fit(s[i],0,0,300,220*p,on?P:K),1+h*.18);if(on)mono(r,x+175,y-95,64,P,'center')}
 mono('ada berapa huruf R?',W/2,110,68,K,'center');const n=Math.min(3,Math.floor(b));mono(b<3?`${n||'...'}`:'3! akhirnya bener',W/2,H-110,86,V,'center')}
function s19(b){bg(K);const draw=(f1,f2)=>{for(let i=0;i<10;i++)fit(i%2?'CEK LAGI':'MAKANYA',W/2+(i%2?1:-1)*30*Math.sin(b*2),110+i*190,1000,150,i%2?f1:f2)};draw('#3a3742','#2a2830');
 const e=io(cl((b%2)*.9)),px=b<2?[L(250,800,e),L(420,900,e)]:[L(800,540,e),L(900,1050,e)],rad=330+(b>2?u(b,2,1)*330:0)+20*hit(b%1,0,5);const[x,y]=px;c.save();c.beginPath();c.arc(x,y,rad,0,7);c.clip();bg(Y);c.translate(x,y);c.scale(1.45,1.45);c.translate(-x,-y);draw(K,V);c.restore();c.strokeStyle=P;c.lineWidth=34;c.beginPath();c.arc(x,y,rad,0,7);c.stroke();c.lineWidth=70;c.lineCap='round';c.beginPath();c.moveTo(x+rad*.74,y+rad*.74);c.lineTo(x+rad*.74+330,y+rad*.74+330);c.stroke()}
function cap(x,y,a,l,w,f){c.save();c.translate(x,y);c.rotate(a);rr(-w/2,-l,w,l+w/2,w/2,f);c.restore()}
function s20(b){bg(C);const pop=u(b,2,1.6);G(W/2+Math.sin(b*3)*20,1180,()=>{const F=[[-190,-190,-.42],[-115,-240,-.2],[-30,-262,-.04],[58,-250,.12],[140,-215,.3]];F.forEach(([x,y,a],i)=>{if(i==4&&b>=2)return;cap(x,y,a+Math.sin(b*6+i)*.05,400+(i==2?50:0)-(i==4?60:0),92,P)});cap(200,-10,1.0+Math.sin(b*5)*.06,320,104,P);rr(-250,-290,480,530,130,P);rr(-170,150,320,900,60,P);
  if(b>=2)G(300+pop*500,-450-Math.sin(pop*3.1)*500+pop*pop*900,()=>cap(0,0,0,340,92,V),1,pop*14);
  for(let i=0;i<5;i++){if(b*4>i&&b<2)mono(i+1,[-365,-225,-45,130,320][i],[-610,-690,-780,-730,-570][i]+10,80,Y,'center')}if(b>=1.4&&b<2)mono('6??',470,-260,110,Y,'center')},1.0);
 const p=bk(cl(b*2.4));fit(b<2?'GA PUNYA':'MAKANYA',W/2,170,960,200*p,P);const q=bk(cl((b<2?b-.5:b-2)*2.4));if(q>0)G(W/2,H-190,()=>{box(0,0,1000,270,V);fit(b<2?'TANGAN':'SUKA NGACO',0,0,920,190,K)},1,0,q)}
function s21(b,t){bg(K);const s=sp(t);for(let i=0;i<32;i++){const h=s[i]/99;const y=H-i*60;for(let k=0;k<18;k++){const v=(SP[cl(Math.round(t*30)-k*2,0,1894)][i])/99;c.fillStyle=v>.75?V:v>.55?Y:P;const w=60*v;c.globalAlpha=v*.95*(b<4?1:1);c.fillRect(W-60-k*60+(60-w)/2,y-60+(60-w)/2,w,w)}}c.globalAlpha=1;
 const i=b<2?0:1,p=bk(cl((b-i*2)*2.4));G(W/2,H/2,()=>{box(0,0,1000,560,i?V:P);if(!i){fit('LAGU',0,-135,900,220,K);fit('INI?',0,130,900,220,K)}else{fit('GA GW',0,-135,900,220,K);fit('DENGER',0,130,900,220,P)}},1,0,p)}
function s22(b,t){bg(V);const s=sp(t);c.save();for(const d of[-1,1])for(let i=0;i<32;i++){const h=60+s[i]/99*560;c.fillStyle=K;c.fillRect(W/2+d*(i*17+2)-(d<0?13:0),H/2-h,13,h*2)}c.restore();
 const n=ON.filter(o=>o[0]<=t).length;const L4=b<1?['GW BACA',0]:b<2?['ANGKANYA',1]:b<3?['116 BPM',2]:[n+' KETUKAN',3];const p=bk(cl((b-L4[1])*2.6));G(W/2,240,()=>fit(L4[0],0,0,960,300*p,P));
 // garis waktu ketukan asli
 for(let i=0;i<ON.length;i++){const x=W/2+(ON[i][0]-t)*620;if(x<-20||x>W+20)continue;const past=ON[i][0]<=t;box(x,H-250,16,70+ON[i][1]*190,past?P:K)}box(W/2,H-250,6,330,Y);mono(t.toFixed(2)+' detik',W/2,H-60,56,K,'center')}
function s23(b,t){const i=Math.floor(b),l=b-i;[()=>s3(1.35+l*1.4),()=>s13(5+l*1.2),()=>s8(l*2.6,t),()=>rows(b,'CLAUDE',l<.5?5:9,[[V,K],[P,V],[K,P]])][Math.min(3,i)]()}

// ---------- OUTRO: bola huruf jadi kursor
const N=1100;
function s24(b,t){bg(K);const m=io(u(b,7.4,1.5)),f=1500;const pts=[];const a=b*.32,ca=Math.cos(a),sa=Math.sin(a);const ex=1-eo(cl(b/2.2));for(let i=0;i<N;i++){const y0=1-2*(i+.5)/N,r=Math.sqrt(1-y0*y0),th=i*2.39996;let x=Math.cos(th)*r,z=Math.sin(th)*r,y=y0;const X=x*ca+z*sa,Z=-x*sa+z*ca;const rad=520*(1+ex*2.2)+26*Math.sin(b*3+y0*5);let px=X*rad,py=y*rad,pz=Z*rad;const cx=((i%25)-12)*17.5,cy=(Math.floor(i/25)-21.5)*21.5;const mm=cl(m*1.6-R(i)*.6);const e=io(mm);px=L(px,cx,e);py=L(py,cy,e);pz=L(pz,0,e);pts.push([px*f/(f+pz),py*f/(f+pz),pz,i,e])}
 pts.sort((p,q)=>q[2]-p[2]);for(const[x,y,z,i,e]of pts){const al=cl(.62-z/1000,.12,1);c.globalAlpha=L(al,1,e);mono(GL[(i*7+Math.floor(b*1.3+R(i)*5))%GL.length],W/2+x,H/2+y,L(30-z*.016,27,e),(R(i+4)>.86||e>.6)?V:P,'center')}c.globalAlpha=1;if(b>10.8){c.globalAlpha=io(u(b,10.8,1.1));box(W/2,H/2,437,946,V);c.globalAlpha=1}
 const say=(s,at,end,y,h,w,col=P)=>{if(b<at||b>end)return;const p=bk(cl((b-at)*2.2));box(W/2,y,w+50,h*p+40,K);fit(s,W/2,y,w,h*p,col)};
 say('JADI',0,1,H/2,300,700);say('GW ITU',1,2,H/2,300,820);say('APA?',2,4,H/2,380,820,V);
 say('JUJUR',4,5,H/2,300,820);say('GW JUGA',5,6,H/2,300,860);say('MASIH NANYA',6,7.4,H/2,260,980,V);
 if(b>9){const p=bk(cl((b-9)*2.2));fit('TAPI KALO LO NGETIK',W/2,240,940,130*p,P)}if(b>11){const p=bk(cl((b-11)*2.4));fit('GW NYAUT.',W/2,H-240,940,190*p,V)}}
function s27(b,t){bg(K);const z=1-io(cl(b/1.3));const A='claude. lanjut?';const n=Math.floor(cl((b-1.3)*9,0,A.length));const cw=57.6,cx=120+n*cw+26,s=1+z*7;c.save();c.translate(L(W/2,cx,z*0)+0,H/2);c.scale(s,s);c.translate(-L(W/2,cx,cl(z*3)),-L(H/2,1060,cl(z*3)));
 if(b>.9){mono(Q,120,900,96,'#8d8894')}mono(A.slice(0,n),120,1060,96,P);if(n<A.length||Math.floor((b-3)*2)%2==0)box(cx,1060,52,112,V);c.restore();
 if(b>3.2){c.globalAlpha=cl((b-3.2)*2);mono('musik: Metal Crusher, Toby Fox',120,1720,40,'#8d8894');mono('dibikin claude pake kode',120,1775,40,'#8d8894');c.globalAlpha=1}}

const SC=[[0,1,s0],[1,2,s1],[2,3,s2],[3,4,s3],[4,5,s4],[5,6,s5],[6,8,s67],[8,9,s8],[9,10,s9],[10,11,s10],[11,12,s11],[12,14,s13],[14,15,s14],[15,16,s15],[16,17,s16],[17,18,s17],[18,19,s18],[19,20,s19],[20,21,s20],[21,22,s21],[22,23,s22],[23,24,s23],[24,27,s24],[27,99,s27]];
const HARD=[[4.145,1],[4.145+3*B,.7],[T0+14*B,1],[T0+18*B,.5],[T0+30*B,.6],[T0+32*B,.6],[T0+48*B,.8],[T0+60*B,.6],[T0+64*B,1],[T0+70*B,1],[T0+80*B,.5],[T0+96*B,.6]];
const idx=t=>{if(t<T0)return-1;const br=(t-T0)/B/4;return SC.findIndex(s=>br>=s[0]&&br<s[1])};
function scene(t){c=S;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;const i=idx(t);
 const calm=i<0||i>=22;const e=calm?0:env(t);let h=0;for(const[a,s]of HARD)if(t>=a)h=Math.max(h,s*Math.exp(-(t-a)*8));const f=Math.floor(t*30);
 const amp=e*7+h*34;c.save();c.translate(W/2+(R(f)-.5)*amp,H/2+(R(f+77)-.5)*amp*1.3);c.rotate((R(f+5)-.5)*h*.03);const z=1+e*.018+h*.05;c.scale(z,z);c.translate(-W/2,-H/2);
 if(i<0)intro(t);else SC[i][2]((t-T0)/B-SC[i][0]*4,t);c.restore();return h}
function split(d){ // pecah warna pas hantaman
 const cols=['#f00','#0f0','#00f'],dx=[-d,0,d];SUB.globalCompositeOperation='source-over';SUB.fillStyle='#000';SUB.fillRect(0,0,W,H);for(let i=0;i<3;i++){TMP.globalCompositeOperation='source-over';TMP.drawImage(S.canvas,0,0);TMP.globalCompositeOperation='multiply';TMP.fillStyle=cols[i];TMP.fillRect(0,0,W,H);SUB.globalCompositeOperation='lighter';SUB.drawImage(TMP.canvas,dx[i],0)}SUB.globalCompositeOperation='source-over'}
let GR=null;
function grain(){GR=[];for(let k=0;k<4;k++){const g=mk(540,960),d=g.createImageData(540,960);let s=k*999+7;for(let i=0;i<d.data.length;i+=4){s=(s*1103515245+12345)&0x7fffffff;const v=(s>>16)&255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=16}g.putImageData(d,0,0);GR.push(g.canvas)}}
function frame(n,sub=4){if(!GR)grain();const t=n/FPS,i0=idx(t+1e-4);let k=0;for(let s=0;s<sub;s++){const tt=t+1e-4+s/sub*.55/FPS;if(idx(tt)!=i0)break;const h=scene(tt);const gl=h>.12;if(gl)split(h*30);out.globalAlpha=1/(k+1);out.drawImage(gl?SUB.canvas:S.canvas,0,0);k++}out.globalAlpha=1;
 let h=0;for(const[a,s]of HARD)if(t>=a-.001)h=Math.max(h,s*Math.exp(-(t-a)*9));if(h>.25)for(let j=0;j<7;j++){const y=Math.floor(R(n*3+j)*H),hh=20+R(n+j*5)*110;out.drawImage(out.canvas,0,y,W,hh,(R(n+j*9)-.5)*h*190,y,W,hh)}
 out.imageSmoothingEnabled=false;out.drawImage(GR[n%4],0,0,W,H);out.imageSmoothingEnabled=true;return out.canvas.toDataURL('image/jpeg',.94)}
const ready=Promise.all(['BO','BS','GM'].map(f=>document.fonts.load('100px '+f)));
