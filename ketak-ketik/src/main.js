// Lapisan aplikasi di atas halaman web: menu bawah, tombol kembali Android, warna status bar, jeda suara.
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { native } from './lib/native.js';
/* global Penuh, Suara, Lampu, $ */
const garis = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TAB = [
  ['ketik', 'Ketik', garis('<rect x="2.500" y="5.500" width="19" height="13" rx="3.500"/><path d="M7 10h.01M12 10h.01M17 10h.01M8 14.500h8"/>'), ['#keyboard', '#suara', '.kaki']],
  ['alat', 'Widget', garis('<rect x="3" y="3" width="8" height="11" rx="2.500"/><rect x="14" y="3" width="7" height="6" rx="2.500"/><rect x="3" y="17" width="8" height="4" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2.500"/>'), ['#kotak']],
  ['puas', 'Mainan', garis('<circle cx="12" cy="12" r="9"/><path d="M8.500 14.500a4.500 4.500 0 0 0 7 0M9 9.500h.01M15 9.500h.01"/>'), ['#puasin', '#puas']],
];
const gulir = {}; let kini = null;
const bar = document.createElement('nav'); bar.className = 'tab'; bar.setAttribute('aria-label', 'Menu');
function buka(id, diam) {
  if (id === kini) { if (!diam) scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (kini) gulir[kini] = scrollY;
  kini = id;
  for (const [n, , , isi] of TAB) for (const q of isi) $(q).classList.toggle('tutup-tab', n !== id);
  for (const b of bar.children) { if (b.dataset.t === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  scrollTo({ top: gulir[id] || 0, behavior: 'instant' });
  if (!diam) Suara.efek('kartu', { g: .6 });
}
for (const [id, nama, ikon] of TAB) { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = id; b.innerHTML = ikon; b.append(nama); b.onclick = () => buka(id); bar.append(b); }
document.body.append(bar);
window.bukaTab = el => { const t = TAB.find(([, , , isi]) => isi.some(q => $(q).contains(el))); if (t && t[0] !== kini) buka(t[0], true); };
buka('ketik', true);

const roti = document.createElement('div'); roti.className = 'roti'; roti.setAttribute('role', 'status'); document.body.append(roti);
native.toast = () => { roti.textContent = 'Pencet kembali sekali lagi buat keluar'; roti.classList.add('ada'); setTimeout(() => roti.classList.remove('ada'), 1800); };
native.onBack(() => { if (kini !== 'ketik') { buka('ketik'); return true; } return false; });
native.onBack(() => Penuh.tutup());
native.onPause(() => Suara.ctx?.suspend());
native.onResume(() => Suara.ctx?.resume());
if (native.isNative) native.init();

// ikon status bar ikut lampu
const warnaBar = () => { if (native.isNative) SystemBars.setStyle({ style: Lampu.gelap() ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {}); };
new MutationObserver(warnaBar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lampu'] });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', warnaBar);
warnaBar();
// keyboard HP kebuka: menu bawah minggir
let tinggi = innerHeight;
addEventListener('resize', () => { if (document.activeElement?.matches('input') && innerHeight < tinggi * .75) document.body.classList.add('papan-hp'); else { document.body.classList.remove('papan-hp'); tinggi = innerHeight; } });
document.fonts.ready.then(() => native.hideSplash());
