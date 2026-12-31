export const SKIN=[
{id:'onde',n:'Seragam Onde',h:0,top:{t:'seragam',c:'#8a4a1e',k:'#f4dfa8',m:'ONDE'}},
{id:'kedip',n:'Seragam Kedip',h:0,top:{t:'seragam',c:'#c01c24',k:'#ffd21a',m:'KEDIP'}},
{id:'malam',n:'Seragam Lembur',h:0,top:{t:'seragam',c:'#2b2440',k:'#ff8a2a',m:'LEMBUR'}},
{id:'matcha',n:'Matcha Shift',h:50000,top:{t:'seragam',c:'#4e7a3a',k:'#f0e8c8',m:'MATCHA'}},
{id:'batik',n:'Batik Jumat',h:90000,top:{t:'batik',c:'#4a2a16',k:'#e8b85a'}},
{id:'cape',n:'Hoodie Cape',h:130000,top:{t:'hoodie',c:'#5a5d66',k:'#ffffff'}},
{id:'flanel',n:'Flanel Senja',h:160000,top:{t:'flanel',c:'#a8502a',k:'#23262e'}},
{id:'hujan',n:'Jas Hujan',h:220000,top:{t:'jas',c:'#d8b020',k:'#8a7214'},hair:{t:'hood',c:'#d8b020'},bot:'#a88a14'},
{id:'santa',n:'Kasir Natal',h:280000,top:{t:'santa',c:'#b8161e',k:'#f4f0e8'},bot:'#9a1218'},
{id:'tulang',n:'Tulang Lembur',h:350000,top:{t:'tulang',c:'#101114',k:'#e8e2d0'},bot:'#101114'},
{id:'emas',n:'Karyawan Teladan',h:700000,top:{t:'seragam',c:'#d8a520',k:'#1a140a',m:'TELADAN'},bot:'#1a140a'}];
export const skin=id=>SKIN.find(s=>s.id==id)||SKIN[0];
export const badan=(id,g,i=0)=>{const s=skin(id),w=g=='f';return{id:'kasir'+(w?'f':'m')+s.id+i,g:w?'f':'m',h:w?.95:1,age:.1,fat:.13,skin:['#b88058','#d0a078','#8f6040'][i%3],hair:s.hair||{t:w?'ikat':['rapi','cepak','gondrong'][i%3],c:'#15100e'},top:s.top,bot:{t:'celana',c:s.bot||'#23262e'},shoe:'#e8e8e8'}};
export const TEMA=[{n:'ONDE MARET',c1:'#7c421a',c2:'#f2d898',ink:'#4a2408',onde:1},{n:'KEDIP MART',c1:'#c01c24',c2:'#ffd21a',ink:'#8a0e14'},{n:'TOKO LESTARI',c1:'#1f5a3c',c2:'#efe2b8',ink:'#123a26'},{n:'WARUNG SUBUH',c1:'#b4561c',c2:'#f6d9a0',ink:'#6a2c08'},{n:'MART 3 PAGI',c1:'#4a2a8a',c2:'#58e0d0',ink:'#2a1460'}];
export const ALAT=[{id:'sepatu',n:'Sepatu lari',d:'Jalan 20% lebih cepet',h:120000},{id:'troli',n:'Troli',d:'Satu dus cukup buat 2 rak',h:160000},{id:'kalku',n:'Kalkulator',d:'Kembalian yang bener ditandain',h:180000},{id:'senter',n:'Senter terang',d:'Jauh lebih terang',h:90000},{id:'cctv',n:'CCTV jernih',d:'Gambarnya gak burem lagi',h:220000},{id:'termos',n:'Termos kopi',d:'Waras naik 2 kali lebih cepet',h:140000}];
export const MALAM={hujan:['HUJAN','Lantainya gampang becek, siapin pel'],kabut:['KABUT','Yang dateng baru keliatan pas udah deket'],rame:['RAME','Pelanggannya lebih banyak dari biasanya'],redup:['REDUP','Lampunya lagi lemah, bawa senter']};
export const BUKU={robek:'Mulut Robek',senyum:'Senyum Lebar',hitam:'Mata Hitam',leher:'Leher Panjang',twist:'Kepala Rebah',blank:'Tanpa Muka',gigi:'Gigi Banyak',abu:'Kulit Abu',putar:'Kepala Muter',lean:'Badan Condong',jangkung:'Badan Melar',kepala:'Kepala Gede',melotot:'Mata Melotot',bengkok:'Badan Bengkok'};
export const PIALA={usir1:'Usir pertama',usir25:'25 kali ngusir yang bener',sempurna:'Satu shift tanpa salah',tamat:'Tamat 10 shift',tikus:'Kenalan sama tikus',elus:'Ngelus kucing toko',kertas:'Baca 10 kertas',maling:'Nangkep maling',palsu:'Nolak uang palsu',combo:'8 bener berturut turut',baju:'Punya 6 baju',lembur:'Masuk mode lembur'};
export const OBROL=['Sini bentar','Jagain kasir dong','Itu bukan orang','Aman, layani aja'];
export const TIPS=['CCTV gak bisa dibohongin. Lirik dulu sebelum layanin','Liat lantainya. Ada bayangannya gak','KTP nya dicek sampe tanggal lahir','Telepon di meja bisa nanya bos, sekali tiap shift','Kalo waras turun, makan atau minum sesuatu','Uang palsu kertasnya licin','Ada yang jalan tapi gak kedengeran langkahnya','Kucing toko suka dielus'];
export const CATATAN=['Hari pertama. Bos baik. Dia gak pernah nunjukin mukanya, cuma nelpon. Gajinya gede banget buat jaga warung doang.','Standee kardus di deket pintu tadi pagi ngadep jalan. Sekarang ngadep gue. Mungkin kesenggol pelanggan.','Tikusnya makin banyak. Mereka gak takut orang. Mereka takut sama gudang.','Ada poster orang hilang di kaca. Fotonya burem. Seragamnya sama kayak gue.','Gue coba itung pelanggan tadi malem. Dua belas masuk. Tiga belas keluar.','Gue gak inget jalan pulang. Tiap pulang tau tau udah di depan toko lagi.','Bos nelpon. Gue tanya namanya. Dia nyebut nama gue.','Cermin di gudang gue lepas. Dia suka telat.','Kalo ada yang baca ini, cek KTP lu sendiri. Berlaku sampe kapan?','Poster itu bukan orang hilang. Itu lowongan kerja.'];
export const POSCAT=[[-5.4,1.86,3.5],[3.1,.02,3.7],[5.3,.12,-5.3],[-1.6,.02,3.9],[-5.6,.02,-3.2],[1.2,.02,-6.2],[-4.4,1.03,2.6],[5.6,.02,-7.6],[5.5,.9,-.6],[7.2,-.04,6.4]];
