import{CH2,LAIN,EXTRA}from'./chars2.js';export{LAIN};
// semua pelanggan: tampilan, belanjaan, omongan. urutan baris: salam, dari mana, nama, soal muka, kalimat anomali
const P=(id,nama,lahir,g,o,items,l)=>({id,nama,lahir,g,...o,items,l});
export const CH=[
P('bejo','BEJO SANTOSO','12-08-1974','m',{skin:'#a8744e',age:.6,fat:.55,h:.97,hair:{t:'botak',c:'#2a2422'},must:1,top:{t:'kaos',c:'#d9d2c0',k:'#6d2222'},bot:{t:'sarung',c:'#5a2a2a',k:'#c9a45a'},shoe:'#333a55',sandal:1},['esbatu','kopi'],
['Mas, es batunya masih ada, to?','Dari rumah, Mas. Nggak bisa tidur, gerah.','Bejo. Semua orang sini kenal saya.','Lho, muka saya kenapa? Ya begini ini dari lahir.','Es batunya buat badan saya, Mas. Biar nggak cepet busuk.']),
P('rina','RINA WULANDARI','03-05-1999','f',{skin:'#d9a880',age:.1,fat:.1,h:.94,hair:{t:'ikat',c:'#1c1412'},mask:1,top:{t:'perawat',c:'#8fc3cf',k:'#ffffff'},bot:{t:'celana',c:'#86b8c4'},shoe:'#e8e8e8'},['roti','air'],
['Malam, Mas. Saya ambil ini aja, ya.','Baru pulang jaga malam di rumah sakit. Capek banget.','Rina, Mas.','Oh, masker? Bentar ya, saya lagi flu.','Kamu yakin mau lihat mulut saya?']),
P('sri','SRI HANDAYANI','21-11-1981','f',{skin:'#b98058',age:.45,fat:.6,h:.92,hair:{t:'jilbab',c:'#7b3f6b'},top:{t:'batik',c:'#6b3a1e',k:'#e0b25a'},bot:{t:'rok',c:'#3a2530'},shoe:'#5b3a2a'},['sabun','miekuah','odol'],
['Mas, ini harganya kok naik lagi, sih?','Dari rumah lah, masa dari kuburan!','Sri! Masa nggak kenal, tiap hari saya ke sini!','Heh, ngapain lihat-lihat muka saya?','Saya memang dari kuburan. Kamu juga nanti.']),
P('dika','DIKA PRATAMA','17-02-2003','m',{skin:'#96643f',age:.05,fat:.1,h:1,hair:{t:'helm',c:'#1d7a4a'},top:{t:'ojol',c:'#1f8a4c',k:'#111111'},bot:{t:'celana',c:'#2b2f3a'},shoe:'#222222'},['kopi','roti'],
['Bang, kopi satu sama roti ya, buru-buru nih!','Abis nganter orderan, Bang. Jauh bener, sepi lagi.','Dika, Bang. Bintang lima, ya!','Oh, helm? Bentar Bang, nyangkut nih.','Penumpang saya masih di belakang. Dia lihat kamu.']),
P('karto','KARTO WIYONO','01-01-1948','m',{skin:'#9a6b4a',age:1,fat:.05,h:.92,hair:{t:'peci',c:'#c9c6c0'},must:.6,kaca:1,bungkuk:.25,top:{t:'koko',c:'#e6e2d6',k:'#b9b29c'},bot:{t:'sarung',c:'#24405a',k:'#8fa8b8'},shoe:'#4a3a2a',sandal:1},['angin'],
['Nak, minyak anginnya di sebelah mana, ya?','Dari situ, Nak. Mbah jalan kaki.','Karto. Mbah Karto.','Mata Mbah sudah rabun, Nak. Mukamu nggak jelas.','Mbah sudah meninggal tahun lalu, Nak. Kok kamu lupa?']),
P('salsa','SALSA AMELIA','09-09-2006','f',{skin:'#e0b48e',age:0,fat:.1,h:.91,hair:{t:'panjang',c:'#3a2018'},top:{t:'hoodie',c:'#e39ab0',k:'#fff3f3'},bot:{t:'celana',c:'#3e5272'},shoe:'#f2f2f2'},['miepedas','makaroni','semangka'],
['Kak, mie instan yang pedes banget yang mana?','Dari kos, Kak. Nugas dari tadi, stres.','Salsa, Kak. Kenapa, mau minta nomor aku, ya?','Ih, muka aku berantakan, belum mandi.','Dari kos, Kak. Dari kos, Kak. Dari kos, Kak.']),
P('hendra','HENDRA WIJAYA','30-06-1986','m',{skin:'#cf9d78',age:.35,fat:.2,h:1.04,senyum:1,hair:{t:'rapi',c:'#17120f'},top:{t:'kemeja',c:'#dfe6ee',k:'#7d1f2a'},bot:{t:'celana',c:'#23252e'},shoe:'#1a1210'},['kopi','biskuit'],
['Selamat malam. Tokonya terang sekali, ya.','Dari kantor. Lembur, biasa.','Hendra. Senang sekali ketemu kamu.','Saya memang murah senyum, Mas.','Kulit kamu bagus. Boleh saya pinjam?']),
P('yoga','YOGA SAPUTRA','14-07-2001','m',{skin:'#b5825c',age:.08,fat:0,h:.99,hair:{t:'gondrong',c:'#15100e'},top:{t:'flanel',c:'#8c2f2f',k:'#1e1e28'},bot:{t:'celana',c:'#39414f'},shoe:'#6b5a44'},['lilin'],
['Mas, sa-saya mau beli lilin.','Dari depan. Mo-motor saya mogok.','Yoga, Mas. Kenapa nanya nama?','Mas, jangan lihatin saya gitu, dong. Takut.','Sekarang saya yang jaga toko. Kamu pulang aja.']),
P('ketut','KETUT SUARTA','25-12-1976','m',{skin:'#8a5a3a',age:.5,fat:.3,h:.98,must:.8,hair:{t:'udeng',c:'#f0ece0'},top:{t:'safari',c:'#f3efe4',k:'#d8d0ba'},bot:{t:'sarung',c:'#e8c64a',k:'#2a2a2a'},shoe:'#4a3322',sandal:1},['dupa','teh'],
['Gus, dupa sama korek ada nggak?','Dari pura, Gus. Baru selesai ngayah.','Ketut. Ketut Suarta.','Kenapa muka saya, Gus? Ada nasi nempel?','Yang di belakang kamu itu, dari tadi ikut antre.']),
P('mega','MEGA KARTIKA','18-04-1988','f',{skin:'#dcae8a',age:.3,fat:.15,h:.97,kaca:1,hair:{t:'bob',c:'#120e0e'},top:{t:'kemeja',c:'#efe9e2',k:'#2b2b33'},bot:{t:'rokspan',c:'#22232b'},shoe:'#101010'},['air','coklat'],
['Cepat ya, saya buru-buru.','Dari kantor. Bos saya gila, jam segini baru pulang.','Mega. Perlu tanda tangan juga?','Saya nggak pakai bedak, puas?','Saya. Tidak. Pernah. Keluar. Dari. Toko. Ini.']),
P('togar','TOGAR SIMBOLON','05-10-1984','m',{skin:'#8f5f3e',age:.4,fat:.45,h:1.05,must:1,jenggot:.8,hair:{t:'cepak',c:'#141010'},top:{t:'jaket',c:'#3a2a20',k:'#c8b48a'},bot:{t:'celana',c:'#2c3a52'},shoe:'#2a1a12'},['petir','singkong'],
['Bah, dingin kali toko kau ini!','Dari terminal, baru sampai aku dari Medan.','Togar! Ingat baik-baik nama itu!','Apa kau tengok-tengok? Ganteng kali aku, ya?','Busku masuk jurang tadi. Nggak ada yang selamat. Termasuk aku.']),
P('lilis','LILIS SURYANI','27-03-1996','f',{skin:'#d3a27a',age:.12,fat:.2,h:.93,hair:{t:'panjang',c:'#0e0a0a'},top:{t:'daster',c:'#b8434f',k:'#f3d9a0'},bot:{t:'rok',c:'#b8434f',k:'#f3d9a0'},shoe:'#c04a6a',sandal:1},['pembalut','cone'],
['Punten, A. Pembalut di rak mana, ya?','Dari kontrakan belakang, A.','Lilis, A. Panggil Teh Lilis aja.','Ih si Aa mah, malu atuh dilihatin.','Rambut Teteh panjang ya, A. Sampai ke atap toko.']),
P('rt','DJOKO PURNOMO','08-08-1971','m',{skin:'#a4714c',age:.6,fat:.5,h:.99,must:.9,hair:{t:'topi',c:'#26365a'},top:{t:'safari',c:'#6a6a4a',k:'#4a4a34'},bot:{t:'celana',c:'#4a4a3a'},shoe:'#1e1a16'},['nyamuk','kopi'],
['Mas, ini lampu parkirnya kok mati?','Habis ronda. Kampung harus aman.','Saya Pak RT. Masa nama Pak RT nggak tahu?','Kamu curiga sama saya? Saya ini Pak RT, lho!','Kampung ini kosong, Mas. Sudah dua puluh tahun nggak ada warganya.']),
P('gilang','GILANG RAMADHAN','22-10-2007','m',{skin:'#c8986e',age:.02,fat:0,h:.97,panda:1,hair:{t:'gondrong',c:'#2a1a14'},top:{t:'hoodie',c:'#22242e',k:'#58d6c0'},bot:{t:'celana',c:'#55585f'},shoe:'#d0402a'},['petir','kriuko','miecup'],
['Bang, minuman energi yang paling kuat mana?','Dari warnet, Bang. Push rank tiga hari.','Gilang, Bang.','Mata panda doang ini, Bang. Belum tidur.','Bang. Bang. Aku. Nge-lag. Bang.']),
P('ijah','SITI KHADIJAH','31-12-1946','f',{skin:'#a57a5a',age:1,fat:.1,h:.86,bungkuk:.35,hair:{t:'jilbab',c:'#cfc6b2'},top:{t:'batik',c:'#3a4a3a',k:'#c9b47a'},bot:{t:'rok',c:'#5a4030'},shoe:'#5a4a3a',sandal:1},['susu','tisu'],
['Cu, susu buat cucu Nenek ada?','Dari rumah, Cu. Cucu Nenek nangis terus.','Ijah, Cu. Nenek Ijah.','Gigi Nenek sudah habis, Cu. Jangan diketawain.','Gigi Nenek tumbuh lagi, Cu. Banyak. Mau lihat?']),
P('asep','ASEP SUNANDAR','11-11-1991','m',{skin:'#9c6a46',age:.25,fat:.3,h:.96,jenggot:.4,hair:{t:'topi',c:'#a33a2a'},top:{t:'kaos',c:'#c8502e',k:'#f0e2c0'},bot:{t:'celana',c:'#4a4438'},shoe:'#28323a',sandal:1},['saos','tisu'],
['Kang, plastik sekilo sama saos, ya!','Abis dagang, Kang. Alhamdulillah habis.','Asep, Kang. Bakso Asep, yang di pertigaan.','Berkeringat ini mah, Kang. Dekat kompor terus.','Baksonya habis, Kang. Dagingnya juga habis. Kamu beratnya berapa?']),
P('vivi','VIVI ANGGRAINI','14-02-2002','f',{skin:'#ebc4a4',age:0,fat:0,h:.98,menor:1,hair:{t:'panjang',c:'#b8763e'},top:{t:'kaos',c:'#7a4ad0',k:'#ffe14a'},bot:{t:'rokspan',c:'#151518'},shoe:'#ffffff'},['mochi','rumput'],
['Hai guys! Aku lagi di minimarket angker, nih!','Dari live, Kak! Penonton aku sepuluh ribu, lho!','Vivi, Kak. Masa nggak follow aku?','Jangan lihat aslinya, Kak. Aku belum pakai filter.','Guys, lihat. Kasirnya belum sadar juga, ya.']),
P('surya','SURYA DHARMA','19-01-1978','m',{skin:'#8e6040',age:.45,fat:.3,h:1.05,must:1,hair:{t:'topi',c:'#3a3026'},top:{t:'polisi',c:'#7a684e',k:'#d8b84a'},bot:{t:'celana',c:'#3e3224'},shoe:'#0e0c0a'},['kopi'],
['Selamat malam. Kopi hitam satu.','Patroli. Ada laporan orang hilang di sekitar sini.','Surya. Kamu lihat yang mencurigakan?','Bagus, kamu waspada. Silakan dicek.','Orang yang hilang itu kerja di sini. Mukanya persis kamu.']),
P('mei','LIM MEI HWA','23-01-1976','f',{skin:'#e6c09c',age:.5,fat:.35,h:.9,kaca:1,hair:{t:'bob',c:'#2e2826'},top:{t:'batik',c:'#a8323a',k:'#f0d070'},bot:{t:'celana',c:'#2a2a30'},shoe:'#8a2a30',sandal:1},['wafer','jus'],
['Haiya, ini semua mahal, kasih diskon lah!','Dari ruko sebelah. Oe tidak bisa tidur.','Mei. Toko oe sebelah persis.','Lihat apa? Muka oe tidak dijual!','Ruko sebelah sudah terbakar lama. Oe masih di dalam.']),
P('budi','BUDI','07-07-1990','m',{skin:'#b58c70',age:.3,fat:.15,h:1.06,basah:1,hair:{t:'hood',c:'#c7a522'},top:{t:'jas',c:'#c7a522',k:'#8a7214'},bot:{t:'celana',c:'#b39418'},shoe:'#20241e'},['lilin','esbatu'],
['Hujannya deras sekali.','Dari luar.','Nama saya... Budi. Ya. Budi.','Jas hujannya nggak bisa dilepas.','Di luar nggak hujan, ya? Terus ini basah apa?']),
];CH.push(...CH2);
export const KASIR=['Selamat datang, selamat belanja.','Ini aja, Kak? Nggak sekalian pulsa?','Boleh lihat KTP-nya sebentar?','Maaf, mukanya bisa dilihatin dulu?','Dari mana malam-malam begini?','Namanya siapa, ya?','Makasih, hati-hati di jalan.','Maaf, toko tutup. Keluar sekarang.'];
export const BOS=['Halo. Kamu yang jaga malam ini, kan? Dengerin baik-baik.','Nggak semua yang masuk itu orang. Cek mukanya, cek KTP-nya, dengerin omongannya.','Kalau ada yang aneh, tutup rolling door-nya. Jangan pernah kasih kembalian.','Bagus. Sudah jam enam. Kamu boleh pulang.','Sudah jam tutup. Kembalikan barang ke rak, kunci pintunya, baru pulang.','Kerja kamu jelek malam ini. Masih banyak yang salah.','Malam ini mereka lebih pintar. Hati-hati.','Selamat. Sepuluh malam kamu bertahan. Sekarang giliran kamu yang jadi bos.'];
export const LINES={}; // key -> {t:teks,f:file audio,p:pitch}
KASIR.forEach((t,i)=>LINES['k'+(i+1)]={t,f:'a'+(i+1),p:1,g:'m'});
CH.forEach((c,i)=>c.l.forEach((t,j)=>LINES[c.id+'_'+'abcde'[j]]={t,f:i<8?'a'+(9+i*5+j):i<20?'b'+(1+(i-8)*5+j):i<30?'c'+(1+(i-20)*5+j):'d'+(1+(i-30)*5+j),p:c.g=='f'?1.35-c.age*.3:.95-c.age*.3,g:c.g}));
BOS.forEach((t,i)=>LINES['b'+(i+1)]={t,f:i<4?'a'+(49+i):'b'+(57+i),p:.6,g:'m'});
for(const k in EXTRA)LINES[k]={t:EXTRA[k][0],f:EXTRA[k][1],p:k[0]=='h'?1.3:1,g:'m'};
