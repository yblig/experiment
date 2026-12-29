import '@fontsource/big-shoulders-display/latin-800.css';
import '@fontsource/figtree/latin-500.css';
import '@fontsource/figtree/latin-700.css';
import './gaya.css';
import { registerPlugin, Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { storage } from './lib/storage.js';
import { audio } from './lib/audio.js';
import { haptics } from './lib/haptics.js';
import { native } from './lib/native.js';

const $ = s => document.querySelector(s);
const isNative = Capacitor.isNativePlatform();
const Akurat = registerPlugin('Akurat');
const demo = window.__demo;               // dipakai buat screenshot doang
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const nf = (n, d = 0) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

await storage.init();
const S = { ms: true, jam24: true, gelap: matchMedia('(prefers-color-scheme: dark)').matches, nyala: true, detik: false, suara: true, getar: true, ...storage.get('setelan', {}) };

// ---------- jam ----------
let T = { ok: false, offset: 0, error: 0, server: '', at: 0, busy: false };
async function sinkron() {
  if (T.busy) return;
  T.busy = true; coba = performance.now(); panel();
  try {
    const r = demo ? demo.time : isNative ? await Akurat.syncTime() : null;
    if (!r) throw 0;
    T = { ...T, ok: true, ...r, at: performance.now() };
  } catch { if (!T.at || jamDiubah) T = { ...T, ok: false, offset: 0 }; }
  jamDiubah = false;
  T.busy = false; panel();
}
let coba = 0, jamDiubah = false, basis = Date.now() - performance.now();
const now = () => (demo?.now ?? Date.now()) + T.offset;
setInterval(() => {
  const b = Date.now() - performance.now();
  if (Math.abs(b - basis) > 300) { jamDiubah = true; sinkron(); }   // jam HP digeser atau habis tidur
  else if (performance.now() - T.at > (T.ok ? 600000 : 0) && performance.now() - coba > 30000) sinkron();
  basis = b;
}, 1000);

// ---------- baterai ----------
let B = null, raw = null, webBat = null;
async function bacaBaterai() {
  try {
    if (demo) raw = { ...demo.raw, ...demo.B };
    else if (isNative) raw = await Akurat.battery();      // hitungannya di Baterai.java
    else {
      webBat ||= await navigator.getBattery();
      const lv = Math.round(webBat.level * 100);
      raw = { level: lv, pct: lv, charging: webBat.charging };
    }
    B = raw;
    warna(); if (terbuka) panel();
  } catch { /* coba lagi detik berikutnya */ }
}
setInterval(() => { if (!document.hidden) bacaBaterai(); }, 1000);

// ---------- warna ----------
const PAL = {
  biru:  [['#E4EAFF', '#10195C', '#2340FF', '#F3F5FF'], ['#0A0E2B', '#C6D0FF', '#2B46F5', '#F3F5FF']],
  hijau: [['#DDF5E5', '#053D25', '#057A45', '#F0FFF6'], ['#04160D', '#B9F2D2', '#077F49', '#F0FFF6']],
  merah: [['#FFE2D9', '#5A1204', '#CF300C', '#FFF4F0'], ['#200904', '#FFC9B9', '#C92E0B', '#FFF4F0']],
};
let W = PAL.biru[0], wKey = '';
function warna() {
  const k = (raw?.charging || raw?.full ? 'hijau' : B && B.level <= 20 ? 'merah' : 'biru') + S.gelap;
  if (k === wKey) return;
  wKey = k; W = PAL[k.replace(/true|false/, '')][S.gelap ? 1 : 0];
  const st = document.documentElement.style;
  st.setProperty('--page', W[0]); st.setProperty('--ink', W[1]); st.setProperty('--liq', W[2]);
  batang();
}
function batang() {     // ikon status bar ngikutin warna di belakangnya
  if (!isNative) return;
  const gelap = S.gelap || (B && B.pct > 95);
  StatusBar.setStyle({ style: gelap ? Style.Dark : Style.Light }).catch(() => {});
}

// ---------- gambar ----------
const cv = $('#c'), g = cv.getContext('2d', { alpha: false });
let w = 0, h = 0, dpr = 1, inset = { t: 0, b: 0, l: 0, r: 0 }, wid = {};
function ukur() {
  dpr = Math.min(devicePixelRatio || 1, 1.6);
  w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr;
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;visibility:hidden;padding:var(--t) var(--r) var(--b) var(--l)';
  document.body.append(p); const c = getComputedStyle(p);
  inset = { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 };
  p.remove();
  g.font = "800 100px 'Big Shoulders Display'";
  wid = {}; for (const ch of ':,% ') wid[ch] = g.measureText(ch).width / 100;
  let m = 0; for (let i = 0; i < 10; i++) m = Math.max(m, g.measureText('' + i).width / 100);
  wid.d = m;
}
const cw = ch => /\d/.test(ch) ? wid.d : wid[ch] ?? wid.d;
const lebar = s => [...s].reduce((a, c) => a + cw(c), 0);

const gulung = {};      // angka lama tiap kotak, buat animasi ganti angka
function siap(id, s, t) {
  [...s].forEach((ch, i) => {
    const k = id + i, o = gulung[k];
    if (!o) gulung[k] = { ch, old: ch, t0: -1e9 };
    else if (o.ch !== ch) { o.old = o.ch; o.ch = ch; o.t0 = t; }
  });
}
function tulis(id, s, x, y, size, t, roll) {
  g.font = `800 ${size}px 'Big Shoulders Display'`;
  g.textAlign = 'center';
  [...s].forEach((ch, i) => {
    const c = cw(ch) * size, cx = x + c / 2, o = gulung[id + i];
    const p = roll && o && !calm.matches ? Math.min(1, (t - o.t0) / 150) : 1;
    if (p < 1) {
      const e = 1 - (1 - p) ** 3, a = g.globalAlpha;
      g.globalAlpha = a * (1 - e); g.fillText(o.old, cx, y - e * size * 0.32);
      g.globalAlpha = a * e; g.fillText(ch, cx, y + (1 - e) * size * 0.32);
      g.globalAlpha = a;
    } else g.fillText(ch, cx, y);
    x += c;
  });
  return x;
}

const zona = new Intl.DateTimeFormat('id-ID', { timeZoneName: 'short' });
const tgl = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
let air = null, detikLalu = -1, gel = [];
const p2 = n => String(n).padStart(2, '0');

function isi() {
  const n = now(), d = new Date(n);
  let H = d.getHours(); const ap = H < 12 ? 'AM' : 'PM';
  if (!S.jam24) H = H % 12 || 12;
  const ms = String(Math.floor(((n % 1000) + 1000) % 1000)).padStart(3, '0');
  let pct = '--';
  if (B) pct = B.exact ? (B.pct >= 100 ? '100' : nf(Math.floor(B.pct * 100 + 1e-6) / 100, 2)) : String(B.level);
  const z = zona.formatToParts(d).find(x => x.type === 'timeZoneName')?.value || '';
  return { jm: p2(H) + ':' + p2(d.getMinutes()), dt: p2(d.getSeconds()), ms, pct, sec: Math.floor(n / 1000),
    tanggal: tgl.format(d) + ' ' + z + (S.jam24 ? '' : ' ' + ap), status: statusJam(), batTeks: statusBat() };
}
function statusJam() {
  if (T.busy && !T.at) return 'Lagi nyamain jam ke server';
  if (!T.ok) return 'Offline, ini masih jam HP';
  const s = Math.abs(T.offset) / 1000;
  return s < 0.02 ? 'Jam HP lo udah pas' : `Jam HP lo ${T.offset > 0 ? 'telat' : 'kecepetan'} ${s < 60 ? nf(s, 2) + ' detik' : nf(s / 60, 1) + ' menit'}`;
}
const durasi = m => m >= 60 ? `${Math.floor(m / 60)} jam ${Math.round(m % 60)} menit` : `${Math.round(m)} menit`;
let maHalus = 0;
function sisa() {
  if (!B || !raw) return '';
  if (raw.full || (raw.charging && B.level >= 100)) return 'Udah penuh';
  if (raw.charging) return raw.toFullMs > 0 ? `Penuh ${durasi(raw.toFullMs / 60000)} lagi` : 'Lagi ngecas';
  if (B.uah && B.ma > 5) { maHalus = maHalus ? maHalus * 0.97 + B.ma * 0.03 : B.ma; return `Sisa sekitar ${durasi(B.uah / 1000 / maHalus * 60)}`; }
  return 'Baterai kepake';
}
let teksBat = '';
setInterval(() => { teksBat = sisa(); }, 1000);
function statusBat() {
  if (!B) return 'Baca baterai';
  if (!B.exact && B.uah) return raw.charging ? 'Desimal muncul pas naik 1%' : 'Desimal muncul pas turun 1%';
  return teksBat ||= sisa();
}

function lapis(q, t, color) {
  g.fillStyle = color;
  const pad = Math.max(22, w * 0.035), L = inset.l + pad, R = w - inset.r - pad, top = inset.t + pad, bot = h - inset.b - pad;
  const land = w > h, kecil = Math.max(15, Math.min(24, Math.min(w, h) * 0.034));
  const ket = (s, x, y, al = 'left', we = 700) => { g.font = `${we} ${kecil}px Figtree`; g.textAlign = al; g.fillText(s, x, y); };
  ket(q.tanggal, L, top + kecil * 0.8);
  const ruang = bot - top - kecil * 1.6, cap = 0.76;      // tinggi angka relatif ke ukuran font
  const K = s => s * 0.17 + kecil * 0.95;                  // jarak keterangan, lolos dari ekor koma
  const pctW = lebar(q.pct) + wid['%'];
  if (land) {
    const mz = 0.5, jw = lebar(q.jm + ':' + q.dt) + (S.ms ? wid[','] * mz + lebar(q.ms) * mz : 0);
    const size = Math.min((R - L) / jw, (R - L) * 0.7 / 3, (ruang - kecil * 3.4) / (cap * 2 + 0.54));
    const blok = size * (cap * 2 + 0.54) + kecil * 1.9;
    let y = top + kecil * 1.6 + (ruang - blok) / 2 + size * cap;
    let x = tulis('j', q.jm + ':' + q.dt, L, y, size, t, true);
    if (S.ms) tulis('m', ',' + q.ms, x, y, size * mz, t, false);
    ket(q.status, L, y + K(size));
    y += K(size) + size * (cap + 0.2);
    x = tulis('b', q.pct, L, y, size, t, true); tulis('p', '%', x, y, size, t, false);
    ket(q.batTeks, L, y + K(size));
  } else {
    const dw = lebar(q.dt) + (S.ms ? wid[','] * .5 + lebar(q.ms) * .5 : 0);
    const size = Math.min((R - L) / Math.max(lebar(q.jm), dw, pctW), (ruang - kecil * 4) / (cap * 3 + 0.66));
    const blok = size * (cap * 3 + 0.66) + kecil * 1.9;
    let y = top + kecil * 1.6 + (ruang - blok) / 2 + size * cap;
    tulis('j', q.jm, L, y, size, t, true); y += size * (cap + 0.12);
    const x = tulis('s', q.dt, L, y, size, t, true);
    if (S.ms) tulis('m', ',' + q.ms, x, y, size * .5, t, false);
    ket(q.status, L, y + K(size)); y += K(size) + size * (cap + 0.2);
    const z = tulis('b', q.pct, L, y, size, t, true); tulis('p', '%', z, y, size, t, false);
    ket(q.batTeks, L, y + K(size));
  }
  ket('Ketuk buat setelan', R, bot, 'right', 500);
}

function gambar(t) {
  requestAnimationFrame(gambar);
  if (document.hidden) return;
  const q = isi();
  if (q.sec !== detikLalu) { if (S.detik && S.suara && detikLalu > 0 && !terbuka) audio.play('detik', { volume: 0.7 }); detikLalu = q.sec; }
  siap('j', w > h ? q.jm + ':' + q.dt : q.jm, t); siap('s', q.dt, t); siap('b', q.pct, t);
  const target = B ? B.pct / 100 : 0;
  air = air == null ? 0 : air + (target - air) * (calm.matches ? 1 : 0.05);
  if (Math.abs(target - air) < 0.0005) air = target;

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.globalAlpha = 1; g.fillStyle = W[0]; g.fillRect(0, 0, w, h);
  lapis(q, t, W[1]);

  // tinggi rata-rata air = persen baterai persis
  const y0 = h * (1 - air), amp = calm.matches || air > 0.995 ? 0 : Math.min(9, h * 0.012);
  g.save(); g.beginPath(); g.moveTo(0, h); 
  for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, y0 + Math.sin(x * 0.011 + t * 0.0013) * amp + Math.sin(x * 0.019 - t * 0.0009) * amp * 0.5);
  g.lineTo(w + 12, h); g.closePath(); g.clip();
  g.fillStyle = W[2]; g.fillRect(0, 0, w, h);
  if (raw?.charging && !calm.matches) {     // gelembung cuma pas ngecas
    if (gel.length < 22 && Math.random() < 0.12) gel.push({ x: Math.random() * w, y: h + 20, r: 3 + Math.random() * 11, v: 0.5 + Math.random() * 1.3 });
    g.fillStyle = W[3]; g.globalAlpha = 0.16;
    for (const b of gel) { b.y -= b.v; g.beginPath(); g.arc(b.x + Math.sin(b.y * 0.02) * 8, b.y, b.r, 0, 7); g.fill(); }
    gel = gel.filter(b => b.y > y0 - 20); g.globalAlpha = 1;
  }
  lapis(q, t, W[3]);
  g.restore();
}

// ---------- panel ----------
let terbuka = false;
const esc = s => String(s);
function daftar(el, rows) {
  el.replaceChildren(...rows.filter(Boolean).map(([a, b]) => {
    const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd');
    x.textContent = a; y.textContent = esc(b); d.append(x, y); return d;
  }));
}
function panel() {
  $('#sinkron').disabled = T.busy; $('#sinkron').textContent = T.busy ? 'Lagi sinkron' : 'Sinkron ulang';
  if (!terbuka) return;
  daftar($('#djam'), T.ok ? [
    ['Selisih jam HP', `${T.offset > 0 ? 'telat' : 'kecepetan'} ${nf(Math.abs(T.offset) / 1000, 3)} detik`],
    ['Meleset paling banyak', `± ${nf(Math.max(1, T.error))} ms`], ['Server', T.server],
    ['Terakhir sinkron', (m => m < 1 ? 'barusan' : m + ' menit lalu')(Math.floor((performance.now() - T.at) / 60000))],
  ] : [['Status', 'Belum nyambung ke server']]);
  if (!B) return;
  daftar($('#dbat'), [
    ['Kata HP', B.level + '%'], B.exact && ['Hitungan Detikin', nf(Math.floor(B.pct * 100 + 1e-6) / 100, 2) + '%'],
    B.uah && ['Isi sekarang', nf(B.uah / 1000) + ' mAh'],
    B.cap && ['Muat penuh', (B.belajar || demo ? '' : 'sekitar ') + nf(B.cap / 1000) + ' mAh'],
    B.ma && [raw.charging ? 'Arus masuk' : 'Arus kepake', nf(B.ma) + ' mA'],
    B.ma && raw.mv && ['Daya', nf(B.ma * raw.mv / 1e6, 2) + ' W'],
    raw.temp && ['Suhu', nf(raw.temp, 1) + '°C'], raw.mv && ['Tegangan', nf(raw.mv / 1000, 2) + ' V'],
    raw.cycles > 0 && ['Siklus cas', nf(raw.cycles) + ' kali'],
  ]);
  $('#ket').textContent = !B.uah ? 'HP ini gak ngasih data isi baterai, jadi persennya cuma bisa bulat.'
    : B.exact ? 'Desimalnya dihitung dari isi baterai (mAh) sejak persen HP terakhir berubah.'
    : 'Desimal baru muncul pas persen HP berubah 1 angka. Tunggu bentar.';
}
const bunyi = k => { if (S.suara) audio.play(k); if (S.getar) haptics.tap(); };
function buka(v) {
  if (v === terbuka) return;
  terbuka = v; document.body.classList.toggle('buka', v); $('#panel').inert = !v; $('#buka').inert = v;
  bunyi('tap'); panel(); (v ? $('#tutup') : $('#buka')).focus({ preventScroll: true });
}
$('#buka').onclick = () => buka(true);
$('#tutup').onclick = $('#tirai').onclick = () => buka(false);
$('#sinkron').onclick = () => { bunyi('tap'); sinkron(); };
for (const [k, label] of [['ms', 'Milidetik'], ['jam24', 'Format 24 jam'], ['gelap', 'Mode gelap'], ['nyala', 'Layar nyala terus'], ['detik', 'Bunyi tiap detik'], ['suara', 'Suara'], ['getar', 'Getar']]) {
  const b = document.createElement('button');
  b.className = 'baris'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', S[k]);
  b.append(label, document.createElement('i'));
  b.onclick = () => { S[k] = !S[k]; b.setAttribute('aria-checked', S[k]); storage.set('setelan', S); bunyi('toggle'); warna(); if (k === 'nyala') melek(); if (k === 'jam24') simpanO(); };
  $('#setelan').append(b);
}
// ---------- overlay status bar ----------
const O = { jam: true, baterai: true, jamKanan: false, putih: false, penuh: true, geserJam: 10, geserBaterai: 10, ukuran: 100, lebar: 100, ...storage.get('overlay', {}) };
let oAktif = !!demo?.aktif;
const simpanO = () => { storage.set('overlay', O); if (isNative) Akurat.overlaySet({ ...O, jam24: S.jam24 }).catch(() => {}); };
for (const [k, label] of [['jam', 'Jam'], ['baterai', 'Baterai'], ['jamKanan', 'Jam di sebelah baterai'], ['putih', 'Kotak putih'], ['penuh', 'Sembunyi pas layar penuh']]) {
  const b = document.createElement('button');
  b.className = 'baris'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', O[k]);
  b.append(label, document.createElement('i'));
  b.onclick = () => { O[k] = !O[k]; b.setAttribute('aria-checked', O[k]); bunyi('toggle'); simpanO(); };
  $('#osetel').append(b);
}
for (const [k, label, a, z] of [['geserJam', 'Geser jam', 0, 300], ['geserBaterai', 'Geser baterai', 0, 300], ['ukuran', 'Ukuran tulisan', 70, 150], ['lebar', 'Lebar kotak', 50, 400]]) {
  const l = document.createElement('label'), i = document.createElement('input');
  l.className = 'geser'; i.type = 'range'; i.min = a; i.max = z; i.value = O[k];
  i.oninput = () => { O[k] = +i.value; simpanO(); };
  l.append(label, i); $('#osetel').append(l);
}
async function cekOverlay() {
  if (isNative) oAktif = (await Akurat.overlayStatus()).aktif;
  $('#omati').hidden = oAktif; $('#onyala').hidden = !oAktif;
}
$('#izin').onclick = () => { bunyi('tap'); if (isNative) Akurat.bukaIzin(); };
$('#info').onclick = () => { bunyi('tap'); if (isNative) Akurat.bukaInfo(); };
setInterval(() => { if (terbuka && !document.hidden) cekOverlay().catch(() => {}); }, 1000);

const melek = () => { if (isNative) Akurat.keepAwake({ on: S.nyala }).catch(() => {}); };

// ---------- mulai ----------
await native.init();
native.confirmExit = async () => true;
native.onBack(() => { if (!terbuka) return false; buka(false); return true; });
native.onResume(() => { bacaBaterai(); sinkron(); ukur(); cekOverlay().catch(() => {}); });
await Promise.all(["800 40px 'Big Shoulders Display'", '700 20px Figtree', '500 20px Figtree'].map(f => document.fonts.load(f, '0:,%a')));
warna(); ukur(); addEventListener('resize', ukur); setTimeout(ukur, 600);
audio.load({ detik: 'audio/detik.ogg', tap: 'audio/tap.ogg', toggle: 'audio/toggle.ogg' }).catch(() => {});
melek(); await bacaBaterai(); sinkron(); requestAnimationFrame(gambar); native.hideSplash();
simpanO(); await cekOverlay().catch(() => {});
if (!oAktif) buka(true);
