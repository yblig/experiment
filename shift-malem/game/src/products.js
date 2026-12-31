import * as T from 'three';import{tex,shade,rnd}from'./human.js';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// [id,nama,rasa,netto,harga,bentuk,kategori,warna1,warna2,gambar]
const D=[
['kriuko','KRIUKO','Sapi Bakar Gosong','68 g',9500,'bag','snack','#c81e1e','#ffc21a','keripik'],
['makaroni','NANGIS!','Makaroni Pedas Lv.10','60 g',7000,'bag','snack','#ff5a00','#2a0505','cabe'],
['singkong','GAHAR','Singkong Balado','75 g',8500,'bag','snack','#5a1f8a','#ffdf3a','keripik'],
['rumput','NORI-NORI','Rumput Laut Asin','32 g',11000,'bag','snack','#0d6b3c','#d8f09a','daun'],
['biskuit','NYIUR','Biskuit Kelapa Kapal','300 g',14500,'box','biskuit','#e8b04a','#6b2f12','biskuit'],
['wafer','LAPIS TUJUH','Wafer Cokelat Renyah','120 g',12000,'box','biskuit','#4a2412','#f0c890','wafer'],
['coklat','COKBAR','Cokelat Susu Mete','50 g',16000,'slim','biskuit','#5b2a86','#f4d06a','coklat'],
['roti','ROTI SOBEK','Isi Cokelat Lumer','216 g',15500,'bag','biskuit','#f3dfb4','#a34a18','roti'],
['miegoreng','MIE SEDIH','Goreng Spesial Sendirian','85 g',3500,'mie','mie','#f5f0e0','#d22626','mie'],
['miekuah','MIE SEDIH','Kuah Soto Subuh','75 g',3500,'mie','mie','#e9d23a','#1f7a3a','mie'],
['miepedas','MIE SEDIH','Pedas Nangis Kejer','90 g',4000,'mie','mie','#1a1414','#ff3a1a','cabe'],
['miecup','BEGADANG','Mie Cup Ayam Bawang','70 g',7500,'cup','mie','#f0f0ea','#e0561a','mie'],
['saos','SAOS BAKAR','Sambal Ekstra Pedas','335 ml',13500,'botol','dapur','#c21414','#ffe23a','cabe'],
['lilin','TERANG','Lilin Mati Lampu isi 6','180 g',11000,'box','dapur','#1d3a8a','#ffd84a','lilin'],
['dupa','HARUM PURA','Dupa Cendana + Korek','40 g',10000,'slim','dapur','#8a1a3a','#f0c04a','bunga'],
['nyamuk','CAP KODOK','Obat Nyamuk Bakar','10 keping',6500,'box','dapur','#1a7a4a','#f03a2a','kodok'],
['sabun','KEMBANG','Sabun Mandi Melati','110 g',5500,'slim','mandi','#f3b6cc','#a8245e','bunga'],
['odol','CENGIR','Pasta Gigi Mint','190 g',14000,'slim','mandi','#e8f4f8','#1a5ad0','gigi'],
['pembalut','NYAMAN','Pembalut Malam 29 cm','isi 10',18500,'box','mandi','#d8b4f0','#5a2a9a','bunga'],
['tisu','AWAN','Tisu Lembut 2 Lapis','250 lembar',12500,'box','mandi','#bfe0f4','#2a6ab0','awan'],
['angin','CAP KAKEK','Minyak Angin Aromaterapi','10 ml',12000,'kecil','mandi','#1d6b3a','#f0d870','kakek'],
['air','SUMUR','Air Mineral Dalam Tanah','600 ml',4000,'pet','minum','#9ad4f0','#0d5aa8','tetes'],
['teh','TEH KAMPUNG','Melati Manis','450 ml',5000,'pet','minum','#8a4a14','#ffd23a','daun'],
['soda','GEMBIRA','Soda Merah Meledak','390 ml',7500,'pet','minum','#c0102a','#ffffff','gelembung'],
['jus','PERASAN','Jus Jeruk Ada Bulir','300 ml',9000,'pet','minum','#ff9a1a','#1a7a2a','jeruk'],
['kopi','MELEK','Kopi Hitam Pekat','240 ml',9500,'can','minum','#1a1210','#d8a04a','kopi'],
['petir','PETIR','Minuman Energi 250%','250 ml',11000,'can','minum','#101a5a','#ffe01a','petir'],
['susu','MOO','Susu UHT Cokelat','250 ml',7000,'karton','minum','#f6f2ea','#6a3414','sapi'],
['cone','TUMPAH','Es Krim Cone Cokelat','110 ml',12000,'cone','es','#5a2a14','#ffd8a0','cone'],
['mochi','MOCHI DINGIN','Es Krim Stroberi','45 ml',8000,'cupes','es','#f8c0d0','#c02858','mochi'],
['semangka','SEMANGKA','Es Stik Biji Cokelat','65 ml',4000,'stik','es','#e83a4a','#1a8a3a','semangka'],
['kacang','KACANG IJO','Es Potong Jadul','60 ml',3500,'stik','es','#a8c86a','#3a5a1a','stik'],
['vanila','ADEM','Es Krim Vanila Cup','100 ml',9000,'cupes','es','#fdf3d0','#2a4a9a','mochi'],
['esbatu','KRISTAL','Es Batu Higienis','2 kg',10000,'es','es','#d8f0fa','#1a5ab0','es']];
export const PR={};D.forEach(([id,nama,rasa,netto,harga,b,kat,c1,c2,g],i)=>PR[id]={id,i,nama,rasa,netto,harga,b,kat,c1,c2,g});
export const KAT={snack:'SNACK',biskuit:'BISKUIT & ROTI',mie:'MIE INSTAN',dapur:'DAPUR & RUMAH',mandi:'PERLENGKAPAN MANDI',minum:'MINUMAN DINGIN',es:'ES KRIM'};
export const byKat=k=>Object.values(PR).filter(p=>p.kat==k);
export const DIM={bag:[.165,.225,.07],mie:[.13,.1,.035],box:[.15,.2,.06],slim:[.17,.06,.04],cup:[.1,.115,.1],botol:[.065,.21,.065],kecil:[.035,.08,.035],pet:[.066,.225,.066],can:[.062,.125,.062],karton:[.065,.15,.045],cone:[.075,.19,.075],cupes:[.095,.075,.095],stik:[.075,.17,.028],es:[.24,.32,.12]};
function art(x,g,cx,cy,s,c2,R){x.save();x.translate(cx,cy);x.scale(s,s);const el=(a,b,r1,r2,rot,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,r1,r2,rot,0,7);x.fill()},st=(c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.lineCap='round'};
 if(g=='keripik'||g=='biskuit')for(let i=0;i<9;i++){const a=i*2.4,r=8+i*3.4,p=[Math.cos(a)*r,Math.sin(a)*r*.6];el(p[0]+1,p[1]+2,15,11,a,'#0004');el(...p,15,11,a,g=='biskuit'?'#d9973c':'#f0b030');el(p[0]-2,p[1]-2,10,6,a,g=='biskuit'?'#e8b060':'#ffd060');for(let k=0;k<5;k++)el(p[0]+(R()-.5)*16,p[1]+(R()-.5)*10,1,1,0,'#a03a10')}
 if(g=='cabe')for(let i=0;i<4;i++){x.save();x.translate((i-1.5)*15,Math.sin(i*2)*5);x.rotate((i-1.5)*.35);x.fillStyle='#e01818';x.beginPath();x.moveTo(-8,-22);x.quadraticCurveTo(10,-20,4,30);x.quadraticCurveTo(-6,10,-8,-22);x.fill();st('#ff8a7a',2);x.beginPath();x.moveTo(-3,-16);x.lineTo(1,10);x.stroke();st('#2a8a2a',4);x.beginPath();x.moveTo(-1,-22);x.lineTo(-5,-31);x.stroke();x.restore()}
 if(g=='daun')for(let i=0;i<5;i++){x.save();x.rotate(-1.2+i*.6);x.fillStyle=i%2?'#2a9a3a':'#186a2a';x.beginPath();x.moveTo(0,20);x.quadraticCurveTo(-14,-8,0,-34);x.quadraticCurveTo(14,-8,0,20);x.fill();st('#a8e07a',1.5);x.beginPath();x.moveTo(0,16);x.lineTo(0,-28);x.stroke();x.restore()}
 if(g=='mie'){el(0,8,44,22,0,'#fff');el(0,4,38,17,0,'#7a2a0a');for(let i=0;i<26;i++){st(i%3?'#f4c84a':'#ffe08a',2.6);x.beginPath();const a=R()*6,b=R()*28;x.arc(Math.cos(a)*b,2+Math.sin(a)*9,6+R()*7,R()*6,R()*6+3);x.stroke()}el(12,-4,10,8,0,'#fff');el(12,-4,5,4.5,0,'#ff9a1a');el(-16,2,4,2,1,'#2a9a2a');el(-10,7,4,2,2,'#e02020');st('#8a5a2a',3);x.beginPath();x.moveTo(4,0);x.lineTo(44,-32);x.moveTo(10,2);x.lineTo(48,-26);x.stroke()}
 if(g=='wafer'||g=='coklat')for(let i=0;i<3;i++){x.save();x.translate(-14+i*13,8-i*9);x.rotate(-.3);if(g=='wafer'){for(let k=0;k<7;k++){x.fillStyle=k%2?'#3a1808':'#e0a860';x.fillRect(-24,-14+k*4,48,4)}}else{x.fillStyle='#3a1a0a';x.fillRect(-22,-15,44,30);x.fillStyle='#5a2e14';for(let a=0;a<3;a++)for(let b=0;b<2;b++)x.fillRect(-20+a*14,-13+b*14,12,12)}x.restore()}
 if(g=='roti'){el(0,8,40,20,0,'#b8641c');for(let i=-1;i<2;i++)el(i*22,0,18,17,0,'#d98a34'),el(i*22-3,-6,10,6,0,'#f0b868');el(8,10,20,6,.1,'#3a1808')}
 if(g=='lilin')for(let i=-1;i<2;i++){x.fillStyle='#fff8e8';x.fillRect(i*20-6,-10,12,42);x.fillStyle='#e0d4b8';x.fillRect(i*20+2,-10,4,42);el(i*20,-20,5,10,0,'#ff9a1a');el(i*20,-18,2.5,6,0,'#fff3a0')}
 if(g=='bunga')for(let k=0;k<3;k++){const o=[[0,-8,1],[-24,12,.7],[24,14,.7]][k];for(let i=0;i<6;i++)el(o[0]+Math.cos(i*1.047)*11*o[2],o[1]+Math.sin(i*1.047)*11*o[2],9*o[2],6*o[2],i*1.047,'#fff');el(o[0],o[1],6*o[2],6*o[2],0,'#ffc83a')}
 if(g=='kodok'){el(0,8,32,24,0,'#3ab04a');el(-15,-14,11,11,0,'#3ab04a');el(15,-14,11,11,0,'#3ab04a');for(const s of[-15,15]){el(s,-15,7,7,0,'#fff');el(s,-15,3.5,4.5,0,'#000')}st('#0a4a1a',3);x.beginPath();x.arc(0,4,17,.3,2.84);x.stroke()}
 if(g=='gigi'){x.fillStyle='#fff';x.beginPath();x.roundRect(-42,-12,84,26,13);x.fill();st('#a8c0d0',1.5);for(let i=-4;i<5;i++){x.beginPath();x.moveTo(i*9,-11);x.lineTo(i*9,13);x.stroke()}}
 if(g=='awan'){for(const a of[[-20,6,16],[0,-4,22],[22,6,16],[0,12,18]])el(a[0],a[1],a[2],a[2]*.85,0,'#fff');}
 if(g=='kakek'){el(0,0,22,27,0,'#e0a878');el(0,18,19,16,0,'#f0f0f0');el(0,-22,23,11,0,'#1a1a1a');for(const s of[-9,9]){el(s,-3,3,3,0,'#111');st('#fff',4);x.beginPath();x.moveTo(s-6,-11);x.lineTo(s+6,-11);x.stroke()}st('#a04030',2);x.beginPath();x.arc(0,8,7,.2,2.9);x.stroke()}
 if(g=='tetes'||g=='gelembung')for(let i=0;i<13;i++){const r=g=='tetes'?5+R()*5:3+R()*11;const a=(R()-.5)*78,b=(R()-.5)*54;el(a,b,r,r,0,'#ffffff55');st('#fff',1.5);x.beginPath();x.arc(a,b,r,0,7);x.stroke();el(a-r*.3,b-r*.3,r*.25,r*.25,0,'#fff')}
 if(g=='jeruk'){el(0,0,30,30,0,'#ff8a00');el(0,0,26,26,0,'#ffe8b0');for(let i=0;i<8;i++){x.fillStyle='#ffa020';x.beginPath();x.moveTo(0,0);x.arc(0,0,23,i*.785+.06,i*.785+.72);x.fill()}}
 if(g=='kopi'){el(0,12,32,9,0,'#fff');x.fillStyle='#fff';x.fillRect(-22,-12,44,24);el(0,-12,22,7,0,'#fff');el(0,-12,19,5.5,0,'#2a1408');for(let i=-1;i<2;i++){st('#fff9',3);x.beginPath();x.moveTo(i*10,-20);x.quadraticCurveTo(i*10+7,-28,i*10,-38);x.stroke()}}
 if(g=='petir'){x.fillStyle=c2;x.beginPath();x.moveTo(8,-40);x.lineTo(-22,6);x.lineTo(-4,6);x.lineTo(-12,40);x.lineTo(22,-8);x.lineTo(4,-8);x.closePath();x.fill();st('#fff',2);x.stroke()}
 if(g=='sapi'){el(0,0,24,28,0,'#fff');el(-12,-10,9,11,.4,'#2a1a14');el(0,16,18,12,0,'#f0a8a8');el(-7,16,3,4,0,'#803a3a');el(7,16,3,4,0,'#803a3a');el(-9,-5,3,4,0,'#111');el(9,-5,3,4,0,'#111');el(-30,-12,11,6,.4,'#2a1a14');el(30,-12,11,6,-.4,'#fff');st('#111',1.5);x.beginPath();x.ellipse(0,0,24,28,0,0,7);x.stroke()}
 if(g=='cone'){x.fillStyle='#d99a4a';x.beginPath();x.moveTo(-16,0);x.lineTo(16,0);x.lineTo(0,42);x.fill();st('#a86a2a',1.5);for(let i=-3;i<4;i++){x.beginPath();x.moveTo(i*5,0);x.lineTo(i*2+4,30);x.stroke()}el(0,-4,20,14,0,'#fff3e0');el(0,-16,15,12,0,'#4a2010');el(3,-27,8,7,0,'#fff3e0')}
 if(g=='mochi'){el(-16,6,20,16,0,'#fff');el(16,8,20,16,0,'#ffd0dc');el(0,-10,20,16,0,'#fff6e8');el(-5,-16,7,4,-.4,'#fff')}
 if(g=='semangka'){x.fillStyle='#1a8a3a';x.beginPath();x.arc(0,-14,42,0,Math.PI);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(0,-14,37,0,Math.PI);x.fill();x.fillStyle='#f0384a';x.beginPath();x.arc(0,-14,33,0,Math.PI);x.fill();for(let i=0;i<9;i++)el(-22+i*5.5,-6+(i%3)*7,2,3,0,'#1a0a08')}
 if(g=='stik'){x.fillStyle='#8ab04a';x.beginPath();x.roundRect(-15,-34,30,54,9);x.fill();x.fillStyle='#fff5';x.fillRect(-9,-28,5,42);x.fillStyle='#e0b878';x.fillRect(-4,20,8,20)}
 if(g=='es')for(let i=0;i<14;i++){x.save();x.translate((R()-.5)*80,(R()-.5)*60);x.rotate(R()*3);x.fillStyle='#ffffffaa';x.fillRect(-9,-9,18,18);x.strokeStyle='#8ac0e0';x.lineWidth=1.5;x.strokeRect(-9,-9,18,18);x.fillStyle='#fff';x.fillRect(-7,-7,5,5);x.restore()}x.restore()}
const fit=(x,t,cx,y,w,px,font,col,out)=>{let s=px;do{x.font=`900 ${s}px ${font}`;if(x.measureText(t).width<=w)break;s--}while(s>7);x.textAlign='center';if(out){x.strokeStyle=out;x.lineWidth=Math.max(3,s*.17);x.lineJoin='round';x.strokeText(t,cx,y)}x.fillStyle=col;x.fillText(t,cx,y);return s};
export function labelCanvas(p){ // 512x256: kiri depan, kanan belakang
 const W=512,H=256,c=cv(W,H),x=c.getContext('2d'),R=rnd(p.i*77+11),lum=new T.Color(p.c1).getHSL({}).l,ink=lum>.6?'#16100c':'#fff',wide=DIM[p.b][0]>DIM[p.b][1]*1.2;
 const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,shade(p.c1,.16));g.addColorStop(1,shade(p.c1,-.22));x.fillStyle=g;x.fillRect(0,0,W,H);
 x.save();x.beginPath();x.rect(0,0,256,H);x.clip();x.globalAlpha=.2;x.fillStyle=p.c2;for(let i=0;i<14;i++){x.beginPath();x.moveTo(128,150);x.arc(128,150,260,i*.449,i*.449+.2);x.fill()}x.globalAlpha=1;
 x.fillStyle=p.c2;x.beginPath();x.moveTo(0,H);x.lineTo(0,218);x.quadraticCurveTo(128,186,256,218);x.lineTo(256,H);x.fill();x.restore();
 const l2=new T.Color(p.c2).getHSL({}).l>.55?'#1a100a':'#fff';
 art(x,p.g,128,wide?150:142,wide?1.25:1.38,p.c2,R);
 fit(x,p.nama,128,58,228,50,'"Arial Black",Impact,sans-serif',lum>.6?p.c2:'#fff',lum>.6?'#fff':shade(p.c2,-.6));
 fit(x,p.rasa,128,80,232,17,'Arial,sans-serif',ink,lum>.6?0:'#0008');fit(x,'Isi: '+p.netto,206,247,92,14,'Arial',l2);
 x.save();x.translate(38,206);x.rotate(-.2);x.fillStyle='#ffe21a';x.beginPath();for(let i=0;i<20;i++){const r=i%2?21:27;x.lineTo(Math.cos(i*.314)*r,Math.sin(i*.314)*r)}x.fill();fit(x,['BARU!','ENAK!','+20%','ASLI!','HEMAT!'][p.i%5],0,5,40,13,'Arial','#c01010');x.restore();
 // belakang
 x.fillStyle=ink;x.textAlign='left';x.font='900 17px Arial';x.fillText(p.nama,268,22);x.font='9px Arial';const ing={keripik:'Kentang, minyak sawit, bumbu, garam, penyesalan',cabe:'Cabai, garam, gula, air mata asli 2%',mie:'Tepung, minyak, bumbu, kesedihan alami',kopi:'Air, kopi robusta, insomnia',petir:'Air, taurin, kafein, petir asli',tetes:'Air sumur dalam. Jangan tanya dalamnya',bunga:'Ekstrak melati malam, pewangi',gigi:'Fluoride, mint, senyum palsu',es:'Air beku. Itu aja'}[p.g]||'Bahan pilihan, gula, garam, pewarna makanan';
 const wrap=(t,xx,y,w,lh)=>{let l='';for(const q of t.split(' ')){if(x.measureText(l+q).width>w){x.fillText(l,xx,y);y+=lh;l=''}l+=q+' '}x.fillText(l,xx,y);return y+lh};let y=wrap('Komposisi: '+ing+'.',268,36,232,11);
 x.fillStyle='#fff';x.fillRect(268,72,118,112);x.strokeStyle='#000';x.lineWidth=1.5;x.strokeRect(268,72,118,112);x.fillStyle='#000';x.font='900 11px Arial';x.fillText('INFORMASI GIZI',273,85);x.fillRect(272,88,110,3);x.font='9px Arial';[['Energi',60+p.i*13%240+' kkal'],['Lemak',p.i%9+1+' g'],['Protein',p.i%4+' g'],['Gula',p.i*3%28+' g'],['Garam',p.i*37%600+' mg'],['Rasa takut','13%'],['Tidur','0%']].forEach((r,i)=>{x.textAlign='left';x.fillText(r[0],273,102+i*12);x.textAlign='right';x.fillText(r[1],381,102+i*12);x.fillRect(272,105+i*12,110,.6)});
 x.fillStyle='#fff';x.fillRect(396,72,106,62);x.fillStyle='#000';let bx=402;while(bx<496){const w=1+(R()*3|0);if(R()<.62)x.fillRect(bx,77,w,44);bx+=w+1}x.font='9px monospace';x.textAlign='center';x.fillText('8 99'+(100000+p.i*7919)+' '+p.i%10,449,131);
 x.fillStyle=ink;x.textAlign='left';x.font='9px Arial';x.fillText('EXP: '+(1+p.i%28)+' '+['JAN','MAR','MEI','JUL','SEP','NOV'][p.i%6]+' 2027',397,150);x.fillText('KODE: KDP-'+(300+p.i),397,163);x.fillText('Diproduksi: PT Kedip',397,176);wrap(p.kat=='es'?'Simpan di suhu -18 C. Jangan dijilat di toko.':p.kat=='minum'?'Kocok dulu. Lebih enak dingin.':'Simpan di tempat kering dan jauh dari pelanggan nomor 13.',268,202,232,12);
 x.font='bold 10px Arial';x.fillText('Layanan konsumen: 0800-KEDIP',268,246);
 if(p.b=='bag'||p.b=='mie'||p.b=='stik'||p.b=='es'){x.fillStyle='#fff6';for(let i=0;i<W;i+=6){x.fillRect(i,0,3,8);x.fillRect(i,H-8,3,8)}}
 for(let i=0;i<20;i++){x.globalAlpha=.1;x.fillStyle=R()<.6?'#fff':'#000';x.save();x.translate(R()*W,R()*H);x.rotate(R()*3);x.fillRect(0,0,3,20+R()*50);x.restore()}return c}
// geometri: UV kiri=depan, kanan=belakang
function pillow(w,h,d,nx=5,ny=5){const g=new T.BufferGeometry,p=[],u=[],ix=[];for(const s of[1,-1]){const o=p.length/3;for(let r=0;r<=ny;r++)for(let c=0;c<=nx;c++){const a=c/nx*2-1,b=r/ny*2-1,q=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.55);p.push(a*w/2*(1-.05*q*(1-b*b)),r/ny*h,s*q*d/2);u.push(s>0?c/nx*.5:1-c/nx*.5,r/ny)}for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const a=o+r*(nx+1)+c,b=a+nx+1;s>0?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,b,b+1,a+1)}}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}
function lathe(pts,seg=9){const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg,Math.PI/2+Math.PI/2);const u=g.attributes.uv,p=g.attributes.position,H=pts.at(-1)[1],y0=pts.find(q=>q[2])?.[1]??0,y1=pts.findLast(q=>q[2])?.[1]??H;for(let i=0;i<u.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i));let q=a/(2*Math.PI)+.25;q=(i/pts.length|0)/seg-.25;u.setXY(i,q,Math.min(.995,Math.max(.005,(p.getY(i)-y0)/(y1-y0))))}return g}
const boxg=(w,h,d)=>{const g=new T.BoxGeometry(w,h,d);g.translate(0,h/2,0);const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const a=u.getX(i),b=u.getY(i);if(n.getZ(i)>.5)u.setXY(i,a*.5,b);else if(n.getZ(i)<-.5)u.setXY(i,.5+a*.5,b);else if(Math.abs(n.getX(i))>.5)u.setXY(i,.02+a*.03,b);else u.setXY(i,a*.5,.9+b*.08)}return g};
const GEO={};export function geo(b){if(GEO[b])return GEO[b];const[w,h,d]=DIM[b],r=w/2;let g;
 if(b=='bag'||b=='mie'||b=='stik'||b=='es')g=pillow(w,h,d);else if(b=='box'||b=='slim'||b=='karton')g=boxg(w,h,d);
 else if(b=='cup')g=lathe([[0,0],[r*.72,0,1],[r*.95,h*.9,1],[r,h*.92],[r,h*.96],[0,h*.97]]);else if(b=='cupes')g=lathe([[0,0],[r*.8,0,1],[r*.95,h*.78,1],[r,h*.8],[r,h],[0,h]]);
 else if(b=='can')g=lathe([[0,.004],[r*.8,0],[r,h*.06,1],[r,h*.92,1],[r*.84,h],[r*.8,h*.985],[0,h*.985]]);
 else if(b=='cone')g=lathe([[.004,0],[r*.35,h*.2,1],[r,h*.82],[r,h*.9,1],[r*.9,h],[0,h]]);
 else if(b=='kecil')g=lathe([[0,0],[r,0,1],[r,h*.62,1],[r*.5,h*.72],[r*.55,h*.74],[r*.55,h],[0,h]],10);
 else g=lathe([[0,.004],[r*.85,0],[r,h*.05],[r,h*.22,1],[r*.95,h*.3],[r,h*.4],[r,h*.66,1],[r*.75,h*.8],[r*.38,h*.89],[r*.38,h*.91],[r*.45,h*.91],[r*.45,h],[0,h]]);
 return GEO[b]=g}
const MAT={};export function mat(id){return MAT[id]??=new T.MeshLambertMaterial({map:(t=>{t.wrapS=T.RepeatWrapping;return t})(tex(labelCanvas(PR[id]),0)),side:['bag','mie','stik','es'].includes(PR[id].b)?T.DoubleSide:T.FrontSide})}
export const mk=id=>new T.Mesh(geo(PR[id].b),mat(id));
export const RP=n=>'Rp'+Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.');
