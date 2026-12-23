const W=1080,H=1920,FPS=30,B=.517254,T0=4.145,DUR=1895/30;
const K='#0C090E',P='#FFF4F0',V='#FF1F8A',C='#5A0736',Y='#FFC53D';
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

const sk=(s,x,y,z,col,al='center')=>mono(s,x,y,z,col,al,'SK');
const IT=(s,x,y,w,h,col)=>fit(s,x,y,w,h,col,'IS');
const st=(x,n)=>Math.floor(x*n)/n; // gerak patah-patah, khas babak 1
const frm=(x,y,w,h,l,col)=>{c.strokeStyle=col;c.lineWidth=l;c.strokeRect(x-w/2,y-h/2,w,h)};
function scan(a=.10){c.fillStyle=`rgba(0,0,0,${a})`;for(let y=0;y<H;y+=8)c.fillRect(-40,y,W+80,3)}
function bulbs(b,x,y,w,h,n,m,r=17){const pts=[];for(let i=0;i<n;i++)pts.push([x-w/2+w*i/n,y-h/2]);for(let i=0;i<m;i++)pts.push([x+w/2,y-h/2+h*i/m]);for(let i=0;i<n;i++)pts.push([x+w/2-w*i/n,y+h/2]);for(let i=0;i<m;i++)pts.push([x-w/2,y+h/2-h*i/m]);const o=Math.floor(b*4);pts.forEach(([X,Z],i)=>{const on=(i+o)%4<2;c.fillStyle=on?Y:'#5b3a12';c.beginPath();c.arc(X,Z,on?r:r*.8,0,7);c.fill()})}
function rays(x,y,n,rot,col,r=2300){c.fillStyle=col;for(let i=0;i<n;i++){const a=rot+i*6.2832/n,d=3.1416/n*.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a-d)*r,y+Math.sin(a-d)*r);c.lineTo(x+Math.cos(a+d)*r,y+Math.sin(a+d)*r);c.fill()}}
function ext(s,x,y,w,h,top,side,dx,dy,f='BO',n=22){for(let i=n;i>0;i--)fit(s,x+dx*i/n,y+dy*i/n,w,h,side,f);fit(s,x,y,w,h,top,f)}
function cone(x,y,a,len,wd,col,al){c.save();c.globalAlpha=al;c.translate(x,y);c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(-26,0);c.lineTo(26,0);c.lineTo(wd,len);c.lineTo(-wd,len);c.fill();c.restore()}
function lights(b,cols,al=.3,n=5){for(let i=0;i<n;i++){const x=W*(i+.5)/n;cone(x,-40,Math.sin(b*1.57+i*1.3)*.42,2300,330,cols[i%cols.length],al)}for(let i=0;i<n;i++){const x=W*(i+.5)/n;rr(x-46,-60,92,120,20,K)}}

function intro(t){bg(K);const c0=[W/2,H/2];const on=t>.35;
 if(on){G(W/2,430,()=>{frm(0,0,560,150,10,Math.floor(t*3.8)%2?V:'#6b1040');sk('ON AIR',0,0,100,Math.floor(t*3.8)%2?V:'#6b1040')})}
 const T=[2.08,2.61,3.12];if(t<2.08){const s='show starts in',n=Math.floor(cl((t-.6)*12,0,s.length));sk(s.slice(0,n),W/2-(s.length*.5)*62*.72,H/2,62,P,'left')}
 else if(t<3.62){const i=T.filter(a=>a<=t).length-1,l=(t-T[i])/.52;c.strokeStyle='#4a444e';c.lineWidth=6;c.beginPath();c.moveTo(-50,H/2);c.lineTo(W+50,H/2);c.moveTo(W/2,-50);c.lineTo(W/2,H+50);c.stroke();c.fillStyle='#262129';c.beginPath();c.moveTo(...c0);c.arc(...c0,1300,-Math.PI/2,-Math.PI/2+cl(l)*6.283);c.fill();for(const r of[400,440]){c.lineWidth=10;c.strokeStyle=P;c.beginPath();c.arc(...c0,r,0,7);c.stroke()}fit(String(3-i),W/2,H/2,300,480,P,'SK');G(W/2,430,()=>{box(0,0,600,190,K);frm(0,0,560,150,10,V);sk('ON AIR',0,0,100,V)})}}

// ===== BABAK 1: semua kekunci di kotak
const NM='METTATON';
function t0(b){bg(K);const n=Math.floor(b*2)+1;for(let i=0;i<8;i++){const x=W/2+(i%2?250:-250),y=300+Math.floor(i/2)*440;if(i<n){const nw=i==n-1&&b*2%1<.35;box(x,y,450,400,nw?V:P);fit(NM[i],x,y,250,270,K,'SK')}frm(x,y,450,400,12,i<n?P:'#3a343e')}scan(.12)}
function t1(b){bg('#3b0524');box(W/2,H/2,900,1180,K);bulbs(b,W/2,H/2,900,1180,9,12);const p=st(cl(b*2),4);fit('METTA',W/2,H/2-210,760*p,330,P,'BO');fit('TON',W/2,H/2+170,760*p,330,V,'BO');if(b>=1.5){sk('tv star of',W/2,1690,84,P);sk('the underground',W/2,1780,84,P)}scan()}
const OPT=['HIM','ALSO HIM','STILL HIM','HIM AGAIN'];
function t23(b){bg(K);box(W/2,410,960,520,P);const q=['WHO IS','THE MOST','FAMOUS?'];q.forEach((s,i)=>{if(b>=i*.5)fit(s,W/2,250+i*160,860*[.62,.75,1][i],120,K,'SK')});
 const sel=b<4?-1:b<6?[0,2,1,3,0,1,2,3][Math.floor((b-4)*4)]:3;OPT.forEach((s,i)=>{if(b<2+i*.5)return;const y=860+i*230,hot=sel==i;box(W/2,y,960,190,hot?V:'#1d191f');frm(W/2,y,960,190,10,hot?P:'#6a6470');box(150,y,130,130,hot?P:Y);sk('ABCD'[i],150,y-2,100,K);c.save();const m=[300,620,680,620][i];fit(s,270+m/2,y,m,90,P,'SK');c.restore()});
 if(b>=6){const l=b-6;G(W/2,H/2+40,()=>{box(0,0,1200,440,K);box(0,0,1200,400,Y);fit('CORRECT',0,0,960,250,K,'SK')},1,-.09+.02*st(Math.sin(l*6),2),st(cl(l*4),3))}scan()}
const CHN=[['COOKING','07','#ff5a2e'],['NEWS','12','#3d6bff'],['QUIZ','28','#12a37a'],['DRAMA','31','#8a35ff']];
function t45(b){const i=Math.min(3,Math.floor(b/2)),l=b-i*2,[w,n,col]=CHN[i];if(l<.28){bg('#141216');for(let y=0;y<60;y++)for(let x=0;x<18;x++){const v=R(x*17+y*91+Math.floor(b*60));c.fillStyle=`rgb(${60+v*90},${58+v*88},${64+v*92})`;c.fillRect(x*60,y*32,60,32)}return}
 bg(col);c.globalAlpha=.18;for(let y=0;y<12;y++)fit(w,W/2+((y%2?1:-1)*(st(b,4)*60%200)),80+y*160,1300,130,K,'SK');c.globalAlpha=1;box(W/2,H/2-60,1000,520,K);sk('TONIGHT:',W/2,H/2-230,90,P);fit(w,W/2,H/2-10,880,260,P,'SK');sk('CH '+n,W-60,110,80,P,'right');
 if(l>=1){box(W/2,H-330,1000,300,Y);fit('HOST:',W/2-240,H-330,420,120,K,'SK');fit(i==3?'YEP HIM':'HIM',W/2+240,H-330,i==3?420:320,180,K,'SK')}scan(.13)}
function crack(k,seed){c.strokeStyle=V;c.lineWidth=14;c.lineJoin='miter';for(let j=0;j<11;j++){let a=j*.571+R(j+seed)*.4,x=W/2,y=H/2;c.beginPath();c.moveTo(x,y);const n=Math.floor(k*9);for(let i=0;i<n;i++){a+=(R(j*20+i)-.5)*1.3;x+=Math.cos(a)*110;y+=Math.sin(a)*150;c.lineTo(x,y)}c.stroke()}}
function t67(b){bg(K);if(b<4){const s=[1,.86,.7,.52][Math.floor(b)];box(W/2,H/2,960*s+40,1500*s,'#1d191f');frm(W/2,H/2,960*s+40,1500*s,26,P);const w=['BUT','HIS BODY','IS JUST','A BOX'][Math.floor(b)];fit(w,W/2,H/2,820*s,(w.length>5?230:330)*s+60,P,'SK')}
 else{const l=b-4,sh=l*14;const x=W/2+(R(Math.floor(b*30))-.5)*sh*2,y=H/2+(R(Math.floor(b*30)+3)-.5)*sh*2,s=.52+Math.pow(l/4,2)*.62;box(x,y,960*s+40,1500*s,'#2a0c1c');crack(cl(l/3.6),2);frm(x,y,960*s+40,1500*s,26,l>2?V:P);const w=['HE','WANTS','MORE','MORE!!'][Math.floor(l)];fit(w,x,y,800*s,360*s+60,P,'SK')}scan(.12)}

// ===== BABAK 2: panggung
function t8(b){bg(V);rays(W/2,H/2,14,b*.35,'#ff5fae');const p=eo(cl(b*1.4));
 for(let i=0;i<46;i++){const a=R(i)*6.283,d=p*(300+R(i+9)*1500),s=60+R(i+4)*170;G(W/2+Math.cos(a)*d,H/2+Math.sin(a)*d*1.2+u(b,.6,3)*300*R(i),()=>{c.fillStyle=i%4?K:P;c.beginPath();c.moveTo(-s,-s*.3);c.lineTo(s*.8,-s*.6);c.lineTo(s*.4,s*.7);c.fill()},1,R(i+2)*6+b*(R(i+6)-.5)*5)}
 const q=bk(cl(b*1.7)),z=1+.05*hit(b%1,0,5);G(W/2,H/2,()=>{ext('SUPER',0,-330,940,480,P,K,30,46);ext('STAR',0,250,980,480,P,K,30,46)},q*z,-.07*q);if(b>=2){const r=eo(u(b,2,.6));IT('finally.',W/2,H-230,700*r+1,170,K)}}
function t9(b){bg('#2a0418');lights(b,[V,Y,'#ff7cc0'],.34);c.fillStyle='#160310';c.beginPath();c.ellipse(W/2,1880,900,430,0,0,7);c.fill();const y0=1500;for(let i=0;i<5;i++){c.fillStyle=i%2?V:'#a30f58';c.fillRect(W/2-(330+i*75),y0+i*85,660+i*150,85)}
 const w=['NOW',"THAT'S",'A STAGE'][b<1?0:b<2?1:2],l=b<1?b:b<2?b-1:b-2,p=bk(cl(l*2));const sw=Math.sin(b*2.2);G(W/2,H/2-120,()=>ext(w,0,0,w.length>5?1000:860,w.length>5?430:560,P,V,sw*46,60,'BO',26),1,0,p)}
function t10(b){const i=b<1.33?0:b<2.66?1:2,l=b-i*1.33;bg(i==1?P:K);if(i==0){lights(b*2,[Y,P],.42,3);const p=eo(cl(l*2.4));ext('LIGHTS',W/2,H/2,1000,520*p,Y,'#7a4a00',0,50)}
 if(i==1){const k=eo(cl(l*1.6));c.save();c.translate(W/2,H/2);c.rotate(l*.8);for(let j=0;j<8;j++){c.rotate(Math.PI/4);c.fillStyle=j%2?K:'#2b2430';const r=L(120,640,k);c.beginPath();c.moveTo(r,-r*.42);c.lineTo(2200,-900);c.lineTo(2200,900);c.lineTo(r*1.0,r*.42);c.fill()}c.restore();fit('CAMERA',W/2,H/2,L(300,900,k),260,V,'BO')}
 if(i==2){rays(W/2,H/2,20,-b*.5,'#4a0a2c');'DANCE'.split('').forEach((q,j)=>{const y=H/2+Math.sin(b*6.28-j*.9)*150;G(W/2-420+j*210,y,()=>ext(q,0,0,190,620,[V,P,Y,P,V][j],'#5a0736',12,30,'BO',10),1,Math.sin(b*6.28-j)*.14)})}}
function t11(b){const i=Math.min(3,Math.floor(b)),l=b-i;const[w,g,f,s]=[['STYLE',V,P,'#8d0f4c'],['POSE',V,K,'#ffa3d0'],['DRAMA',K,Y,'#7a4a00'],['REPEAT',K,P,V]][i];bg(g);const n=5;for(let k=0;k<n;k++){const p=bk(cl((l*3.2-k*.28)));if(p<=0)continue;const sk2=(k%2?1:-1)*(1-cl(l*2))*300;fit(w,W/2+sk2+(k%2?40:-40)*Math.sin(b*3.1),200+k*380,1000,320*p,k==2?f:s,'BO')}}
const RT=[];{let v=0;for(let i=0;i<SP.length;i++){let e=0;for(const q of SP[i])e+=q;e/=32;v=v*.86+e*.14;RT.push(v)}}
function chart(b,t,f0,f1,col,bad){const n=70;c.beginPath();for(let i=0;i<=n;i++){const q=i/n,x=q*W*.86;const base=L(f0,f1,q);const wob=(RT[cl(Math.round((t-(1-q)*2.4)*30),0,1894)]-45)*3.4;c[i?'lineTo':'moveTo'](x,1500-base*900-wob)}c.strokeStyle=col;c.lineWidth=34;c.lineJoin='round';c.lineCap='round';c.stroke();const e=1500-f1*900-(RT[cl(Math.round(t*30),0,1894)]-45)*3.4;c.lineTo(W*.86,H+50);c.lineTo(-40,H+50);c.globalAlpha=.25;c.fillStyle=col;c.fill();c.globalAlpha=1;c.fillStyle=P;c.beginPath();c.arc(W*.86,e,44+20*hit(b%1,0,5),0,7);c.fill()}
function grid2(b,col){c.strokeStyle=col;c.lineWidth=4;for(let i=0;i<9;i++){c.beginPath();const x=W-((b*70+i*135)%1215);c.moveTo(x,0);c.lineTo(x,H);c.stroke();c.beginPath();c.moveTo(0,i*240);c.lineTo(W,i*240);c.stroke()}}
function t12(b,t){const k=cl(b/8);bg(K);grid2(b,'#2b2030');chart(b,t,k*.55,Math.pow(k,.8)*1.0,V);const v=Math.floor(Math.pow(k,1.4)*9999);IT('rating',300,170,460,170,P);const s=String(v).padStart(4,'0');for(let i=0;i<4;i++){const h=hit(b%1,0,6);box(162+i*252,430,236,330+h*20,P);fit(s[i],162+i*252,430,170,230,K,'BS')}
 if(b>=4){const p=bk(cl((b-4)*2));G(W/2,H-230,()=>{box(0,0,1000,300,Y);fit(b<6?'UP':'UP AND UP',0,0,b<6?420:880,180,K,'BO')},1,-.04,p)}}
function t14(b,t){bg('#2a0418');lights(b,[V,'#ff7cc0'],.25,4);const s=sp(t);for(let r=0;r<9;r++){const y=620+r*150,z=.7+r*.075;for(let i=0;i<9;i++){const x=W/2+(i-4+(r%2)*.5)*150*z,j=Math.abs(Math.sin(b*3.1416+R(r*9+i)*1.2))*80*z;fit('A',x,y-j,120*z,130*z,r%3==0?P:r%3==1?V:Y,'BO')}}const p=bk(cl(b*2));G(W/2,250,()=>{box(0,0,1000,330,K);fit(b<2?'THE CROWD':'SCREAMS',0,0,900,190,P,'BO')},1,0,p)}
function t15(b){if(b<2.52){const i=Math.floor(b/.63),l=b-i*.63;bg(V);const n=i+1;for(let k=0;k<n;k++){const h=H/n;fit('AGAIN',W/2,h*(k+.5),1020,(h-50)*(k==n-1?bk(cl(l*4)):1),k%2?P:K,'BO')}}else{bg(K);if(b>2.7)IT('for how long?',W/2,H/2,L(700,740,u(b,2.7,1.3)),150,P)}}

// ===== BABAK 3: haus ditonton
function t16(b){const i=Math.min(3,Math.floor(b)),l=b-i,w=i%2?'HIM':'WATCH';bg(V);rays(W/2,H/2,10,b*.25,'#ff3d9a');const p=eo(cl(l*1.7));for(let k=6;k>0;k--)G(W/2,H/2,()=>fit(w,0,0,980,900,k%2?'#a30f58':'#d6146f','BO'),1+k*.2*(1.25-p*.55),k*.05*(i%2?1:-1)*p);G(W/2,H/2,()=>fit(w,0,0,980,900,i%2?P:K,'BO'),L(1.7,1,p))}
function t17(b){bg(K);const rows=[[420,'KEEP WATCHING '],[960,'DONT LEAVE '],[1500,'KEEP WATCHING ']];rows.forEach(([y,s],r)=>{const q=s.split(''),n=q.length,pts=q.map((ch,i)=>{const a=i/n*6.2832+1.0-b*(1.45+.12*r);return[ch,Math.sin(a),Math.cos(a)]}).sort((a,z)=>a[2]-z[2]);for(const[ch,x,z]of pts){if(ch==' ')continue;const w=Math.abs(z),f=1/(1.55-z*.55);const col=z<0?'#6a0d3d':r==1?Y:P;if(w<.06)continue;fit(ch,W/2+x*500,y+z*50,(ch=='I'?70:235*12/n)*w*f,360*f*(1+.12*hit(b%1,0,5)),col,'BO')}})}
function t18(b,t){bg('#23030d');grid2(b,'#4a0a1e');const k=eo(cl(b/3.4));chart(b,t,1-k*.35,1-k*1.0,'#ff2d3f');const v=Math.floor(L(9999,214,k));IT('rating',300,170,460,170,P);String(v).padStart(4,'0').split('').forEach((q,i)=>{const d=b>1+i*.5?Math.pow(b-1-i*.5,2)*60:0;G(162+i*252,430+d,()=>{box(0,0,236,330,P);fit(q,0,0,170,230,'#c0142a','BS')},1,d*.0011*(i%2?1:-1))});if(b>=2){const p=bk(cl((b-2)*2));G(W/2,H-230,()=>{box(0,0,1000,300,'#ff2d3f');fit('DROPPING',0,0,880,180,K,'BO')},1,.05,p)}}
function t19(b){const i=Math.min(3,Math.floor(b)),l=b-i,p=bk(cl(l*2.4));bg('#2a0418');rays(W/2,H/2,12,b*.6,i>1?V:'#7a0c42');lights(b*2,[Y,V],.12+.1*i,3+i);IT('even',W/2,430,L(500,900,i/3),330,P);ext(['BRIGHTER','LOUDER','CRAZIER','MORE'][i],W/2,H/2+140,1000,(420+i*130)*p,i==3?Y:P,K,0,70)}
function t20(b){bg(K);const n=6,left=Math.max(1,6-Math.floor(b*1.5));box(W/2,H/2,640,1100,P);box(W/2,H/2,580,1040,K);box(W/2,H/2-585,240,70,P);for(let i=0;i<n;i++)if(i<left){const low=left<=2;if(left==1&&Math.floor(b*4)%2)continue;box(W/2,H/2+425-i*170,520,146,low?'#ff2d3f':left<5?Y:V)}IT('his battery',W/2,150,860*eo(cl(b*2.4)),180,P);if(b>=2)G(W/2,H-190,()=>fit('ALMOST DEAD',0,0,960,190,Y,'BO'),1,0,bk(cl((b-2)*2)))}
function t21(b){bg(Y);rays(W/2,H/2,16,b*.3,'#ffd976');const w='KEEPS';[...w].forEach((q,j)=>{const a=b*6.283-j*.7;G(W/2-420+j*210,560+Math.abs(Math.sin(a/2))*-170,()=>ext(q,0,0,185,430,K,V,10,26,'BO',10),1,Math.sin(a)*.16)});if(b>=1)[...'GOING'].forEach((q,j)=>{const a=b*6.283+j*.7;G(W/2-420+j*210,1320+Math.abs(Math.sin(a/2))*-170,()=>ext(q,0,0,q=='I'?64:185,560,V,K,10,26,'BO',10),bk(cl((b-1-j*.08)*3)),Math.sin(a)*.2)})}
function t22(b,t){bg(V);rays(W/2,H*.52,18,-b*.4,'#ff5fae');for(let i=0;i<130;i++){const y=((R(i)*2400+b*(230+R(i+3)*260))%2400)-200,x=R(i+40)*W+Math.sin(b*2+i)*50;G(x,y,()=>box(0,0,34,20+30*Math.abs(Math.sin(b*5+i)),[Y,P,K][i%3]),1,i+b*3)}const p=bk(cl(b*2));G(W/2,H/2-190,()=>ext('RATINGS',0,0,960,330,P,K,16,44),p);if(b>=1)G(W/2,H/2+260,()=>ext('EXPLODE',0,0,1000,480,Y,K,16,50),bk(cl((b-1)*2))*(1+.05*hit(b%1,0,5)),-.05)}
function t23r(b,t){const i=Math.floor(b),l=b-i;[()=>t0(2+l*2),()=>t8(l*1.6),()=>t21(1.6+l),()=>{const n=l<.5?2:8;bg(K);for(let k=0;k<n;k++)fit('METTATON',W/2,H/n*(k+.5),1020,H/n-46,[P,V,Y][k%3],'BO')}][Math.min(3,i)]()}

// ===== PENUTUP: lampu mati satu-satu
function lamp(x,on,al=1){rr(x-44,40,88,110,22,'#2a252d');c.fillStyle=on?'#fff0c9':'#17141a';c.beginPath();c.ellipse(x,152,40,14,0,0,7);c.fill()}
function t24(b){bg(K);const n=6,off=[1,2.5,4,5.5,7];const order=[0,5,1,4,3];const last=2;const X=i=>W*(i+.5)/n;const end=b>15.3;
 for(let i=0;i<n;i++){const k=order.indexOf(i);const on=i==last?!end:b<off[k];const fl=i==last&&b>14.6&&!end?.55+.45*(R(Math.floor(b*9))>.4):1;const m=i==last?io(u(b,7.4,1.6)):0;const x=L(X(i),W/2,m);if(on){c.save();c.globalAlpha=(i==last?L(.13,.2,m):.13)*fl;c.fillStyle='#ffe2a8';c.beginPath();c.moveTo(x-34,150);c.lineTo(x+34,150);c.lineTo(x+L(150,380,m),1660);c.lineTo(x-L(150,380,m),1660);c.fill();c.globalAlpha*=1.5;c.beginPath();c.ellipse(x,1660,L(150,380,m),L(26,66,m),0,0,7);c.fill();c.restore()}lamp(x,on)}
 const say=(s,at,to,y,w,h,col=P,f='IS')=>{if(b<at||b>=to)return;c.globalAlpha=io(u(b,at,.45))*(1-u(b,to-.25,.25));fit(s,W/2,y+(1-eo(u(b,at,1)))*50,w,h,col,f);c.globalAlpha=1};
 say('back home,',0,4,820,640,170);say('he had a cousin.',1.5,4,1050,860,190);
 say('the one he left',4,8,820,940,170);say('for all of this.',5.5,8,1050,820,170,V);
 say('ratings come and go,',8.6,11.8,860,900,170);say('but that one',12,15.3,860,660,160);say('still watches.',13,15.3,1090,860,200,V);
 if(b>15.7){c.globalAlpha=io(u(b,15.7,.6));mono('music: Metal Crusher, Toby Fox',W/2,900,46,'#a79fab','center','SK');mono('for Mettaton, UNDERTALE',W/2,970,46,'#a79fab','center','SK');mono('non commercial fan edit',W/2,1040,46,'#a79fab','center','SK');c.globalAlpha=1}}
const SC=[[0,1,t0],[1,2,t1],[2,4,t23],[4,6,t45],[6,8,t67],[8,9,t8],[9,10,t9],[10,11,t10],[11,12,t11],[12,14,t12],[14,15,t14],[15,16,t15],[16,17,t16],[17,18,t17],[18,19,t18],[19,20,t19],[20,21,t20],[21,22,t21],[22,23,t22],[23,24,t23r],[24,99,t24]];
const HARD=[[4.145,1],[T0+4*B,.5],[T0+14*B,.7],[T0+32*B,1.2],[T0+48*B,.7],[T0+64*B,1],[T0+72*B,.6],[T0+76*B,.5],[T0+88*B,.8],[T0+92*B,.5]];
const idx=t=>{if(t<T0)return-1;const br=(t-T0)/B/4;return SC.findIndex(s=>br>=s[0]&&br<s[1])};
function scene(t){c=S;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;const i=idx(t);
 const calm=i<0||i>=20;const e=calm?0:env(t);let h=0;for(const[a,s]of HARD)if(t>=a)h=Math.max(h,s*Math.exp(-(t-a)*8));const f=Math.floor(t*30);
 const amp=e*7+h*34;c.save();c.translate(W/2+(R(f)-.5)*amp,H/2+(R(f+77)-.5)*amp*1.3);c.rotate((R(f+5)-.5)*h*.03);const z=1+e*.018+h*.05;c.scale(z,z);c.translate(-W/2,-H/2);
 if(i<0)intro(t);else SC[i][2]((t-T0)/B-SC[i][0]*4,t);c.restore();return h}
function split(d){ // pecah warna pas hantaman
 const cols=['#f00','#0f0','#00f'],dx=[-d,0,d];SUB.globalCompositeOperation='source-over';SUB.fillStyle='#000';SUB.fillRect(0,0,W,H);for(let i=0;i<3;i++){TMP.globalCompositeOperation='source-over';TMP.drawImage(S.canvas,0,0);TMP.globalCompositeOperation='multiply';TMP.fillStyle=cols[i];TMP.fillRect(0,0,W,H);SUB.globalCompositeOperation='lighter';SUB.drawImage(TMP.canvas,dx[i],0)}SUB.globalCompositeOperation='source-over'}
let GR=null;
function grain(){GR=[];for(let k=0;k<4;k++){const g=mk(540,960),d=g.createImageData(540,960);let s=k*999+7;for(let i=0;i<d.data.length;i+=4){s=(s*1103515245+12345)&0x7fffffff;const v=(s>>16)&255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=16}g.putImageData(d,0,0);GR.push(g.canvas)}}
function frame(n,sub=4){if(!GR)grain();const t=n/FPS,i0=idx(t+1e-4);let k=0;for(let s=0;s<sub;s++){const tt=t+1e-4+s/sub*.55/FPS;if(idx(tt)!=i0)break;const h=scene(tt);const gl=h>.12;if(gl)split(h*30);out.globalAlpha=1/(k+1);out.drawImage(gl?SUB.canvas:S.canvas,0,0);k++}out.globalAlpha=1;
 let h=0;for(const[a,s]of HARD)if(t>=a-.001)h=Math.max(h,s*Math.exp(-(t-a)*9));if(h>.25)for(let j=0;j<7;j++){const y=Math.floor(R(n*3+j)*H),hh=20+R(n+j*5)*110;out.drawImage(out.canvas,0,y,W,hh,(R(n+j*9)-.5)*h*190,y,W,hh)}
 out.imageSmoothingEnabled=false;out.drawImage(GR[n%4],0,0,W,H);out.imageSmoothingEnabled=true;return out.canvas.toDataURL('image/jpeg',.94)}
const ready=Promise.all(['BO','BS','SK','IS'].map(f=>document.fonts.load('100px '+f)));
