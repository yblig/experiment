// Semua mode main. respawn = detik nunggu idup lagi, 0 = ga idup lagi
export const MODES=[
 {id:'ffa',n:'Bebas',i:'ak',t:'Semua lawan semua. Paling banyak bunuh menang.',respawn:5,min:2},
 {id:'tim',n:'Tim',i:'m4',t:'Merah lawan Biru. Tembakan ke temen setim ga mempan.',respawn:5,min:2},
 {id:'br',n:'Battle royale',i:'sniper',t:'Nyawa cuma satu. Mulai dari pistol, bunuh orang buat dapet senjata. Yang terakhir idup menang.',respawn:0,min:2},
 {id:'zombie',n:'Zombie',i:'cakar',t:'Zombie cuma bisa nyakar dari deket. Yang mati ikut jadi zombie. Manusia menang kalo bertahan sampe waktu habis.',respawn:4,min:2},
 {id:'naik',n:'Naik senjata',i:'emas',t:'Tiap bunuh, senjatamu ganti. Yang pertama lewat 10 senjata menang.',respawn:4,min:2},
 {id:'buron',n:'Buronan',i:'roket',t:'Satu orang jadi buronan, darahnya 250. Bunuh dia buat gantiin. Paling banyak poin menang.',respawn:5,min:3}];
export const LADDER=['pistol','smg','ak','shotgun','burst','laser','plasma','granat','sniper','emas'];
export const TEAM=[{n:'Merah',c:'#ff3b2f'},{n:'Biru',c:'#3d8bff'}];
export const shuffle=a=>{a=[...a];for(let i=a.length;--i>0;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
