// d=damage r=jeda tembak(ms) m=isi peluru rl=isi ulang(ms) s=sebaran k=hentakan fx=jenis efek c=warna z=zoom dr=damage turun kalo jauh
export const GUNS=[
 {id:'pistol',n:'Pistol',d:18,r:230,m:12,rl:1100,s:.006,k:.8,fx:'peluru',c:'#ffc36b',t:3,mz:[.3837,.2539]},
 {id:'revolver',n:'Revolver',d:42,r:620,m:6,rl:1700,s:.004,k:1.7,fx:'peluru',c:'#ff9d3c',t:2,big:1,mz:[.3756,.2828]},
 {id:'smg',n:'SMG',d:8,r:80,m:30,rl:1400,s:.022,k:.45,auto:1,fx:'peluru',c:'#ffd27a',t:3,dr:1,mz:[.3256,.2675]},
 {id:'ak',n:'AK',d:15,r:115,m:30,rl:1700,s:.016,k:.8,auto:1,fx:'peluru',c:'#ffb14d',t:3,mz:[.3102,.2332]},
 {id:'m4',n:'M4',d:12,r:92,m:30,rl:1500,s:.01,k:.55,auto:1,fx:'peluru',c:'#ffdc8a',t:3,mz:[.286,.2237]},
 {id:'shotgun',n:'Shotgun',d:78,r:850,m:6,rl:2100,s:.03,k:2.2,fx:'sebar',c:'#ff9a3a',t:2,dr:2,big:1,pump:1,mz:[.2788,.2435]},
 {id:'sniper',n:'Sniper',d:85,r:1500,m:5,rl:2300,s:0,k:2.6,fx:'peluru',c:'#fff0c4',t:2,z:3,big:1,pump:1,mz:[.2566,.2461]},
 {id:'minigun',n:'Minigun',d:6,r:55,m:120,rl:3200,s:.03,k:.5,auto:1,spin:450,fx:'peluru',c:'#ffcb5e',t:3,mz:[.4367,.2892]},
 {id:'roket',n:'Roket',d:90,r:1600,m:1,rl:2200,s:0,k:2.6,fx:'roket',c:'#ff7a2a',t:1,big:1,mz:[.2661,.2701]},
 {id:'laser',n:'Laser',d:13,r:125,m:28,rl:1500,s:.003,k:.3,auto:1,fx:'laser',c:'#ff3a2e',t:2,mz:[.3226,.2783]},
 {id:'petir',n:'Petir',d:48,r:950,m:6,rl:2000,s:0,k:1.5,fx:'petir',c:'#a98bff',t:2,z:2,big:1,mz:[.2853,.2716]},
 {id:'es',n:'Beku',d:16,r:560,m:8,rl:1700,s:.004,k:1,fx:'es',c:'#7fdcff',t:1,ice:1,mz:[.3651,.282]},
 {id:'plasma',n:'Plasma',d:30,r:430,m:10,rl:1500,s:.004,k:1,fx:'plasma',c:'#6dff8c',t:2,mz:[.3798,.2754]}];
