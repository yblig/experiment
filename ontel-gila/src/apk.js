// Jembatan ke Android: tombol balik, simpen foto lewat menu bagikan, layar pembuka.
import {App} from '@capacitor/app';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {SplashScreen} from '@capacitor/splash-screen';
// coba simpen ke galeri dulu, kalau HP-nya gak ngizinin baru lewat menu bagikan
window.APK={async simpan(data,nama){try{await Filesystem.writeFile({path:'Pictures/OntelGila/'+nama,data,directory:Directory.ExternalStorage,recursive:true});return'Kesimpen di galeri, folder OntelGila'}catch(e){}const f=await Filesystem.writeFile({path:nama,data,directory:Directory.Cache});try{await Share.share({title:'Ontel Gila',files:[f.uri]})}catch(e){if(!/cancel/i.test(e.message||''))throw e}}};
let t=0;App.addListener('backButton',()=>{if(window.onBalik?.())return;if(Date.now()-t<2000)App.exitApp();t=Date.now()});
SplashScreen.hide().catch(()=>{});
// suara berhenti pas aplikasinya ditinggal
App.addListener('appStateChange',({isActive})=>window.onAktif?.(isActive));
