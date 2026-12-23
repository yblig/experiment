// Masteran Kicau: plays several bird-song MP3s at once, on loop, for hours, even with the screen off.
import { native } from './lib/native.js';
import { haptics } from './lib/haptics.js';
import { storage } from './lib/storage.js';
import { registerPlugin } from '@capacitor/core';

const KeepAlive = registerPlugin('KeepAlive');
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const COLORS = ['#2f8f5b', '#d9822b', '#2f6fb8', '#b8457a', '#7a5cc4', '#c6a020'];
const NAMES = ['Kenari', 'Lovebird', 'Murai Batu', 'Kacer', 'Cucak Ijo', 'Pleci', 'Ciblek', 'Tledekan', 'Cendet', 'Kolibri', 'Anis Merah', 'Branjangan'];
const MAX = 6;

// ---------- saved files (IndexedDB) ----------
let db = null;
const openDB = () => new Promise(ok => { try { const r = indexedDB.open('masteran', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
const tx = (mode, fn) => new Promise((ok, no) => { const t = db.transaction('files', mode); const r = fn(t.objectStore('files')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); });
const memFiles = new Map();
async function putFile(rec) { memFiles.set(rec.id, rec); if (db) try { await tx('readwrite', s => s.put(rec)); } catch (e) { toast('Memori HP penuh, file gak kesimpen permanen'); } }
async function getFile(id) { if (memFiles.has(id)) return memFiles.get(id); if (!db) return null; try { const r = await tx('readonly', s => s.get(id)); if (r) memFiles.set(id, r); return r; } catch (e) { return null; } }
async function delFile(id) { memFiles.delete(id); if (db) try { await tx('readwrite', s => s.delete(id)); } catch (e) { } }

// ---------- state ----------
const DEF = { slots: [], mode: 'bareng', swapMin: 10, stopMin: 0, sch: { on: false, a: '05:00', b: '07:00' }, rest: { on: false, play: 30, off: 5 }, boost: false, awake: false };
let C = DEF;
const save = () => storage.set('cfg', JSON.stringify(C));
const R = { running: false, startedAt: 0, auto: false, phase: 'play', phaseEnd: 0, active: 0, swapAt: 0, userStop: false };

// ---------- audio engine ----------
let AC = null, master = null, limiter = null;
const P = new Map(); // slot id -> { el, gain, an, url }
function engine() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    limiter = AC.createDynamicsCompressor(); master = AC.createGain();
    master.connect(limiter); limiter.connect(AC.destination); applyBoost();
    for (const s of C.slots) if (P.has(s.id)) wire(s.id);
  } catch (e) { AC = null; }
}
function applyBoost() {
  if (!AC) return;
  if (C.boost) { master.gain.value = 2.2; limiter.threshold.value = -10; limiter.knee.value = 4; limiter.ratio.value = 20; limiter.attack.value = 0.002; limiter.release.value = 0.15; }
  else { master.gain.value = 1; limiter.threshold.value = -1; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.003; limiter.release.value = 0.2; }
}
function wire(id) {
  const p = P.get(id); if (!p || p.gain || !AC) return;
  try { const src = AC.createMediaElementSource(p.el); p.gain = AC.createGain(); p.an = AC.createAnalyser(); p.an.fftSize = 256; src.connect(p.gain); p.gain.connect(p.an); p.an.connect(master); setVol(id); } catch (e) { }
}
async function prepare(s) {
  if (P.has(s.id) || !s.fileId) return P.get(s.id);
  const f = await getFile(s.fileId); if (!f) return null;
  const el = new Audio(); el.loop = true; el.preload = 'auto';
  const url = URL.createObjectURL(f.blob); el.src = url;
  const p = { el, url, gain: null, an: null }; P.set(s.id, p);
  el.addEventListener('pause', () => { if (want(s.id)) setTimeout(() => { if (want(s.id) && el.paused) el.play().catch(() => { }); }, 700); }); // something else paused it: play again
  el.addEventListener('error', () => { setTimeout(() => { if (!want(s.id)) return; const t = el.currentTime; el.src = url; el.currentTime = t; el.play().catch(() => { }); }, 1200); });
  el.addEventListener('loadedmetadata', () => { if (!s.dur || Math.abs(s.dur - el.duration) > 1) { s.dur = el.duration; save(); renderSlots(); } });
  if (AC) wire(s.id);
  return p;
}
function release(id) { const p = P.get(id); if (!p) return; p.el.pause(); p.el.removeAttribute('src'); URL.revokeObjectURL(p.url); P.delete(id); }
function setVol(id) { const s = C.slots.find(x => x.id === id), p = P.get(id); if (!s || !p) return; if (p.gain) p.gain.gain.setTargetAtTime(s.vol, AC.currentTime, 0.05); else p.el.volume = Math.min(1, s.vol); }

// which slots should be sounding right now
const ready = () => C.slots.filter(s => s.fileId && s.on);
function want(id) {
  if (!R.running || R.phase === 'rest') return false;
  const list = ready(); if (!list.length) return false;
  if (C.mode === 'gantian') return list[R.active % list.length].id === id;
  return list.some(s => s.id === id);
}
async function sync() {
  for (const s of C.slots) {
    const w = want(s.id);
    if (w) { const p = await prepare(s); if (p && p.el.paused) { if (AC && AC.state !== 'running') AC.resume(); p.el.play().catch(() => { }); } }
    else { const p = P.get(s.id); if (p && !p.el.paused) p.el.pause(); }
  }
  renderStatus(); nativeNow();
}

async function start(auto) {
  if (!ready().length) { toast(C.slots.some(s => s.fileId) ? 'Nyalain minimal satu suara dulu' : 'Pilih suara MP3 dulu di kotak bawah'); haptics.error(); return; }
  engine(); if (AC && AC.state !== 'running') try { await AC.resume(); } catch (e) { }
  R.running = true; R.auto = !!auto; R.userStop = false; R.startedAt = Date.now(); R.phase = 'play'; R.phaseEnd = C.rest.on ? Date.now() + C.rest.play * 6e4 : 0;
  R.active = 0; R.swapAt = Date.now() + C.swapMin * 6e4;
  haptics.success(); await sync(); renderSlots();
}
function stop(user) {
  R.running = false; if (user) R.userStop = true;
  for (const p of P.values()) p.el.pause();
  haptics.medium(); renderStatus(); renderSlots(); nativeNow(true);
}

// every second: timers, schedule, rest, swapping, self-healing
setInterval(() => {
  const now = Date.now();
  if (C.sch.on) {
    const inWin = inWindow(new Date());
    if (inWin && !R.running && !R.userStop) start(true);
    if (!inWin) { if (R.running && R.auto) { stop(false); toast('Jadwal selesai, suara dimatiin'); } R.userStop = false; }
  }
  if (R.running && C.stopMin && now - R.startedAt >= C.stopMin * 6e4) { stop(false); toast('Waktu muter udah abis'); return; }
  if (R.running && C.rest.on && R.phaseEnd && now >= R.phaseEnd) {
    R.phase = R.phase === 'play' ? 'rest' : 'play'; R.phaseEnd = now + (R.phase === 'play' ? C.rest.play : C.rest.off) * 6e4; sync();
  }
  if (R.running && C.mode === 'gantian' && R.phase === 'play' && now >= R.swapAt) { R.active++; R.swapAt = now + C.swapMin * 6e4; sync(); renderSlots(); }
  if (R.running) { if (AC && AC.state !== 'running') AC.resume(); for (const s of C.slots) { const p = P.get(s.id); if (p && want(s.id) && p.el.paused) p.el.play().catch(() => { }); } }
  renderStatus();
}, 1000);
function inWindow(d) {
  const m = d.getHours() * 60 + d.getMinutes(), toM = t => { const [h, mm] = (t || '0:0').split(':').map(Number); return h * 60 + mm; };
  const a = toM(C.sch.a), b = toM(C.sch.b);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}

// ---------- notification + background (Android) ----------
let lastN = '';
function nativeNow(force) {
  if (!native.isNative) return;
  const names = ready().filter(s => want(s.id) || !R.running).map(s => s.name);
  const st = JSON.stringify([R.running, R.phase, names]); if (st === lastN && !force) return; lastN = st;
  if (!R.running && !P.size) return;
  KeepAlive.update({ title: R.running ? (R.phase === 'rest' ? 'Lagi istirahat' : 'Masteran lagi jalan') : 'Masteran berhenti', artist: names.join(', ') || 'Masteran Kicau', playing: R.running, cover: '' }).catch(() => { });
}
if (native.isNative) KeepAlive.addListener('action', ({ action }) => { if (action === 'pause') stop(true); else if (action === 'play') start(false); });

// ---------- UI ----------
const fmtT = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const fmtD = s => !s ? '' : s < 60 ? Math.round(s) + ' detik' : s >= 3600 ? Math.floor(s / 3600) + ' jam ' + Math.round(s % 3600 / 60) + ' menit' : Math.max(1, Math.round(s / 60)) + ' menit';
function renderStatus() {
  const n = ready().length, on = R.running;
  $('deck').classList.toggle('running', on && R.phase === 'play');
  $('bigBtn').classList.toggle('on', on); $('bigBtn').innerHTML = `<svg class="i"><use href="#${on ? 'stop' : 'play'}"/></svg><span>${on ? 'BERHENTI' : 'PUTAR'}</span>`;
  if (!on) { $('stT').textContent = n ? 'Siap diputar' : 'Belum ada suara'; $('stS').textContent = n ? `${n} suara siap. Tekan Putar.` : 'Pilih suara MP3 di kotak bawah, terus tekan Putar'; if (C.sch.on) $('stS').textContent += ` Jadwal: ${C.sch.a} sampai ${C.sch.b}.`; return; }
  const now = Date.now(), el = fmtT(now - R.startedAt);
  if (R.phase === 'rest') { $('stT').textContent = 'Lagi istirahat'; $('stS').textContent = `Lanjut lagi ${fmtT(R.phaseEnd - now)} · total ${el}`; return; }
  const list = ready(), playing = C.mode === 'gantian' ? [list[R.active % list.length]] : list;
  $('stT').innerHTML = `${playing.length} suara lagi diputar · <span class="time">${el}</span>`;
  let sub = playing.map(s => s.name).join(', ');
  if (C.mode === 'gantian') sub += ` · ganti ${fmtT(R.swapAt - now)} lagi`;
  if (C.stopMin) sub += ` · berhenti ${fmtT(C.stopMin * 6e4 - (now - R.startedAt))} lagi`;
  if (C.rest.on) sub += ` · istirahat ${fmtT(R.phaseEnd - now)} lagi`;
  $('stS').textContent = sub;
}
function renderSlots() {
  const h = C.slots.map((s, i) => {
    const live = want(s.id);
    return `<article class="slot${live ? ' live' : ''}${s.on ? '' : ' off'}" style="--c:${s.color}" data-id="${s.id}">
      <div class="sh"><div class="bi"><svg><use href="#bird"/></svg></div><button class="nm" data-a="name">${esc(s.name)}<small>${s.fileId ? esc(s.fname) + (s.dur ? ' · ' + fmtD(s.dur) : '') : 'Belum ada suara'}</small></button><button class="mb" data-a="menu" aria-label="Pilihan ${esc(s.name)}"><svg class="i"><use href="#more"/></svg></button></div>
      ${s.fileId ? `<div class="meter"><i></i></div>
      <div class="vr"><svg class="i"><use href="#vol"/></svg><input type="range" min="0" max="150" step="5" value="${Math.round(s.vol * 100)}" data-a="vol" aria-label="Volume ${esc(s.name)}" style="--v:${s.vol / 1.5 * 100}%"><output>${Math.round(s.vol * 100)}%</output></div>
      <div class="tg">Ikut diputar<input type="checkbox" class="sw" data-a="on" ${s.on ? 'checked' : ''} aria-label="${esc(s.name)} ikut diputar"></div>`
      : `<label class="pick"><svg class="i"><use href="#music"/></svg>Pilih suara MP3<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" data-a="file"></label>`}
    </article>`;
  }).join('') + (C.slots.length < MAX ? `<button class="add" id="addSlot"><svg class="i" style="width:34px;height:34px"><use href="#plus"/></svg>Tambah suara</button>` : '');
  $('slots').innerHTML = h;
  $('slotInfo').textContent = `${ready().length} dari ${C.slots.length} siap`;
  if ($('addSlot')) $('addSlot').onclick = () => { haptics.tap(); addSlot(); renderSlots(); save(); };
}
function addSlot() {
  const used = new Set(C.slots.map(s => s.color)), color = COLORS.find(c => !used.has(c)) || COLORS[C.slots.length % COLORS.length];
  C.slots.push({ id: uid(), name: 'Burung ' + (C.slots.length + 1), color, fileId: null, fname: '', vol: 1, on: true, dur: 0 });
}
const slotOf = el => C.slots.find(s => s.id === el.closest('.slot').dataset.id);
$('slots').addEventListener('change', async e => {
  const a = e.target.dataset.a; if (!a) return; const s = slotOf(e.target);
  if (a === 'file') { const f = e.target.files[0]; if (f) await setFile(s, f); }
  if (a === 'on') { s.on = e.target.checked; haptics.tap(); save(); await sync(); renderSlots(); }
});
$('slots').addEventListener('input', e => {
  if (e.target.dataset.a !== 'vol') return; const s = slotOf(e.target); s.vol = +e.target.value / 100;
  e.target.style.setProperty('--v', (s.vol / 1.5 * 100) + '%'); e.target.nextElementSibling.textContent = Math.round(s.vol * 100) + '%'; if (s.vol > 1) engine(); setVol(s.id); save();
});
$('slots').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || !b.closest('.slot')) return; const s = slotOf(b);
  if (b.dataset.a === 'name') { haptics.tap(); rename(s); }
  if (b.dataset.a === 'menu') { haptics.tap(); slotMenu(s); }
});
async function setFile(s, f) {
  if (!/audio|mpeg|ogg|wav/.test(f.type) && !/\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name)) { toast('Itu bukan file suara'); return; }
  toast('Nyimpen suara…');
  const old = s.fileId; release(s.id);
  const id = uid(); await putFile({ id, blob: f, name: f.name }); s.fileId = id; s.fname = f.name.replace(/\.[^.]+$/, ''); s.dur = 0;
  if (/^Burung \d+$/.test(s.name)) { const guess = NAMES.find(n => s.fname.toLowerCase().includes(n.toLowerCase().split(' ')[0])); if (guess) s.name = guess; }
  if (old && !C.slots.some(x => x !== s && x.fileId === old)) delFile(old);
  save(); renderSlots(); await prepare(s); await sync(); toast('Suara ' + s.name + ' siap'); haptics.success();
}

// dialogs
function dlg(html, bind) { $('dlgF').innerHTML = html; $('dlg').classList.add('on'); bind && bind(); }
function closeDlg() { $('dlg').classList.remove('on'); }
$('dlg').addEventListener('click', e => { if (e.target === $('dlg') || e.target.dataset.x) closeDlg(); });
$('dlgF').addEventListener('submit', e => e.preventDefault());
function rename(s) {
  dlg(`<h3>Nama suara</h3><input type="text" id="nmIn" maxlength="24" value="${esc(s.name)}" aria-label="Nama burung"><div class="chips">${NAMES.map(n => `<button type="button" class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div><div class="bt"><button type="button" class="pill" data-x="1">Batal</button><button class="pill pr" id="nmOk">Simpan</button></div>`, () => {
    $('dlgF').querySelectorAll('[data-n]').forEach(b => b.onclick = () => { $('nmIn').value = b.dataset.n; });
    $('nmOk').onclick = () => { const v = $('nmIn').value.trim(); if (v) { s.name = v; save(); renderSlots(); renderStatus(); nativeNow(true); } closeDlg(); };
  });
}
function slotMenu(s) {
  dlg(`<h3>${esc(s.name)}</h3><div class="menu"><button type="button">Ganti suara MP3<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" id="mFile"></button><button type="button" id="mName">Ganti nama</button><button type="button" id="mTest">${P.get(s.id) && !P.get(s.id).el.paused && !R.running ? 'Stop dengerin' : 'Dengerin sebentar (10 detik)'}</button><button type="button" id="mDel" style="color:var(--red)">Hapus kotak ini</button></div><div class="bt"><button type="button" class="pill" data-x="1">Tutup</button></div>`, () => {
    $('mFile').onchange = e => { closeDlg(); if (e.target.files[0]) setFile(s, e.target.files[0]); };
    $('mName').onclick = () => rename(s);
    $('mTest').onclick = async () => { closeDlg(); if (R.running) { toast('Lagi muter semua, suara ini udah kedengeran'); return; } const p = await prepare(s); if (!p) { toast('Pilih suara dulu'); return; } engine(); if (AC) AC.resume(); wire(s.id); p.el.play().catch(() => { }); setTimeout(() => { if (!R.running) p.el.pause(); }, 10000); };
    $('mDel').onclick = () => dlg(`<h3>Hapus ${esc(s.name)}?</h3><p style="margin:0;color:var(--dim)">Suaranya ikut kehapus dari aplikasi.</p><div class="bt"><button type="button" class="pill" data-x="1">Batal</button><button type="button" class="pill rd" id="dOk">Hapus</button></div>`, () => {
      $('dOk').onclick = async () => { release(s.id); if (s.fileId && !C.slots.some(x => x !== s && x.fileId === s.fileId)) delFile(s.fileId); C.slots = C.slots.filter(x => x !== s); save(); closeDlg(); renderSlots(); await sync(); toast('Kotak dihapus'); };
    });
  });
}

// settings
const STOPS = [[0, 'Mati'], [30, '30 menit'], [60, '1 jam'], [120, '2 jam'], [180, '3 jam'], [300, '5 jam'], [480, '8 jam']];
function renderOpts() {
  $('modeC').querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', C.mode === b.dataset.mode));
  $('swapRow').style.display = C.mode === 'gantian' ? '' : 'none'; $('swapMin').value = C.swapMin;
  $('modeP').textContent = C.mode === 'bareng' ? 'Semua suara yang nyala diputar sekaligus, kayak burung-burung lagi kicau bareng.' : 'Satu suara diputar, terus gantian ke suara berikutnya.';
  $('stopC').innerHTML = STOPS.map(([v, n]) => `<button class="chip" data-stop="${v}" aria-pressed="${C.stopMin === v}">${n}</button>`).join('');
  $('schOn').checked = C.sch.on; $('schA').value = C.sch.a; $('schB').value = C.sch.b;
  $('restOn').checked = C.rest.on; $('restPlay').value = C.rest.play; $('restOff').value = C.rest.off;
  $('boost').checked = C.boost; $('awake').checked = C.awake;
}
$('modeC').onclick = e => { const b = e.target.closest('[data-mode]'); if (!b) return; haptics.tap(); C.mode = b.dataset.mode; R.active = 0; R.swapAt = Date.now() + C.swapMin * 6e4; save(); renderOpts(); sync(); renderSlots(); };
$('swapMin').onchange = e => { C.swapMin = Math.max(1, Math.min(240, +e.target.value || 10)); R.swapAt = Date.now() + C.swapMin * 6e4; save(); renderOpts(); };
$('stopC').onclick = e => { const b = e.target.closest('[data-stop]'); if (!b) return; haptics.tap(); C.stopMin = +b.dataset.stop; save(); renderOpts(); renderStatus(); };
$('schOn').onchange = e => { C.sch.on = e.target.checked; R.userStop = false; save(); renderStatus(); toast(C.sch.on ? `Tiap hari nyala jam ${C.sch.a} sampai ${C.sch.b}` : 'Jadwal mati'); };
$('schA').onchange = e => { C.sch.a = e.target.value || '05:00'; save(); renderStatus(); };
$('schB').onchange = e => { C.sch.b = e.target.value || '07:00'; save(); renderStatus(); };
$('restOn').onchange = e => { C.rest.on = e.target.checked; R.phase = 'play'; R.phaseEnd = C.rest.on ? Date.now() + C.rest.play * 6e4 : 0; save(); sync(); };
$('restPlay').onchange = e => { C.rest.play = Math.max(1, Math.min(240, +e.target.value || 30)); save(); renderOpts(); };
$('restOff').onchange = e => { C.rest.off = Math.max(1, Math.min(120, +e.target.value || 5)); save(); renderOpts(); };
$('boost').onchange = e => { C.boost = e.target.checked; engine(); applyBoost(); save(); toast(C.boost ? 'Suara dikerasin' : 'Suara normal'); };
$('awake').onchange = e => { C.awake = e.target.checked; save(); keepScreen(); };
function keepScreen() { if (native.isNative) KeepAlive.keepScreen({ on: C.awake }).catch(() => { }); }

$('bigBtn').onclick = () => { R.running ? stop(true) : start(false); };

// level meters
const buf = new Uint8Array(128);
(function meters() {
  for (const card of document.querySelectorAll('.slot')) {
    const p = P.get(card.dataset.id), bar = card.querySelector('.meter i'); if (!bar) continue;
    let v = 0; if (p && p.an && !p.el.paused) { p.an.getByteTimeDomainData(buf); let m = 0; for (const x of buf) m = Math.max(m, Math.abs(x - 128)); v = Math.min(100, m / 128 * 160); } else if (p && !p.el.paused) v = 40 + Math.random() * 30;
    bar.style.width = v + '%';
  }
  requestAnimationFrame(meters);
})();

let tt; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2400); }

// ---------- boot ----------
(async () => {
  try { await storage.init(); } catch (e) { }
  await native.init();
  native.onBack(() => { if ($('dlg').classList.contains('on')) { closeDlg(); return true; } return false; });
  native.onResume(() => { if (R.running) sync(); });
  db = await openDB();
  try { const raw = storage.get('cfg'); if (raw) C = { ...DEF, ...JSON.parse(raw) }; } catch (e) { }
  C.sch = { ...DEF.sch, ...C.sch }; C.rest = { ...DEF.rest, ...C.rest };
  if (!C.slots.length) { addSlot(); addSlot(); addSlot(); C.slots[0].name = 'Burung 1'; save(); }
  renderSlots(); renderOpts(); renderStatus(); keepScreen();
  try { native.hideSplash(); } catch (e) { }
  window.__mk = { C, R, start, stop };
})();
