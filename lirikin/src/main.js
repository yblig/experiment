import '@fontsource/archivo-black/400.css';
import '@fontsource/dm-serif-text/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './style.css';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { storage } from './lib/storage.js';
import { native } from './lib/native.js';
import { haptics } from './lib/haptics.js';
import { STYLES, makeScenes, parseLRC, plainToLines, retime, esc } from './scenes.js';

const NowPlaying = registerPlugin('NowPlaying');
const isNative = Capacitor.isNativePlatform();
const $ = id => document.getElementById(id);
const stage = $('stage'), scene = $('scene'), flash = $('flash'), hud = $('hud'), foot = $('foot');

const DEMO = { title: 'Demo Lirikin', artist: 'Lagu contoh tanpa suara', bar: 240 / 92,
  lines: ['yo cek cek satu dua', 'layar nyala lampu ungu', 'tiap kata jatuh pas di ketukan', 'gak ada yang bisa nahan', 'bass nya turun ke lantai', 'huruf gede muncul santai', 'kuning biru ganti warna', 'semua mata liat layar', 'ini bukan sulap bro', 'cuma kode sama flow', 'tap tap ikutin irama', 'sampe abis baru selesai'] };

const S = {
  mode: 'boot',            // setup | live | demo | off
  key: '', song: null,      // current track
  anchor: { pos: 0, at: 0, playing: false, speed: 1 },
  dur: 0, lines: [], status: 'idle', // idle | loading | ok | none | instrumental | nosession
  cur: -9, wi: -1, sc: null, scName: '', msgKey: '', pulse: 0, offset: 0,
  demoStart: 0, demoPausedAt: null, poll: 0, order: [], hideT: 0
};
const opts = { styles: STYLES.map(s => s.id), pulse: true, shuffle: false, sfx: true };
let sfx = null;

/* ---------------- sound ---------------- */
async function initSfx() {
  try {
    const { audio } = await import('./lib/audio.js');
    sfx = audio;
    await audio.load({ tap: 'audio/tap.wav', toggle: 'audio/toggle.wav', confirm: 'audio/confirm.wav', swipe: 'audio/swipe.wav', error: 'audio/error.wav', notify: 'audio/notify.wav', back: 'audio/back.wav' });
  } catch (e) { console.warn('sfx off', e); }
}
const play = (k, v = .45) => { if (opts.sfx && sfx) sfx.play(k, { volume: v }); };
const tapFx = (k = 'tap') => { play(k); haptics.tap(); };

/* ---------------- helpers ---------------- */
const fmt = s => { s = Math.max(0, s | 0); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let toastT = 0;
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
function saveOpts() { storage.set('opts', opts); }

/* ---------------- time ---------------- */
function now() {
  if (S.mode === 'demo') {
    const len = DEMO.lines.length * DEMO.bar;
    const el = S.demoPausedAt ?? performance.now();
    return ((el - S.demoStart) / 1000) % len;
  }
  const a = S.anchor;
  return a.pos + (a.playing ? (performance.now() - a.at) / 1000 * a.speed : 0) + S.offset;
}

/* ---------------- lrclib ---------------- */
const cleanTitle = t => t.replace(/\s*[-–]\s*(\d{4}\s*)?(remaster|live|radio|edit|version|mono|stereo|from|feat|sped|slowed).*$/i, '')
  .replace(/\s*[([](feat|with|ft)\.?[^)\]]*[)\]]/ig, '').trim();
const firstArtist = a => (a || '').split(/,|&| feat\.? | ft\.? | x /i)[0].trim();
async function lrc(path) {
  const r = await fetch('https://lrclib.net/api/' + path, { headers: { 'Lrclib-Client': 'Lirikin 1.0 (android)' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const qs = o => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');

async function findLyrics(song) {
  const dur = song.duration ? Math.round(song.duration / 1000) : null;
  const t = song.title || '', a = song.artist || '';
  let r = null;
  try { r = await lrc('get?' + qs({ track_name: t, artist_name: a, album_name: song.album, duration: dur })); } catch (e) { /* try others */ }
  if (r && (r.syncedLyrics || r.instrumental)) return r;
  const ct = cleanTitle(t), fa = firstArtist(a);
  const list = await lrc('search?' + qs({ track_name: ct, artist_name: fa })).catch(() => null) || [];
  const scored = list.map(x => ({ x, s: (x.syncedLyrics ? 0 : 100) + (dur && x.duration ? Math.abs(x.duration - dur) : 30) }))
    .sort((p, q) => p.s - q.s);
  const best = scored[0]?.x;
  if (best && (best.syncedLyrics || best.plainLyrics || best.instrumental)) return best;
  return r && r.plainLyrics ? r : null;
}

function applyLyrics(rec) {
  S.cur = -9; S.msgKey = '';
  if (!rec) { S.lines = []; S.status = 'none'; return; }
  if (rec.instrumental && !rec.syncedLyrics && !rec.plainLyrics) { S.lines = []; S.status = 'instrumental'; return; }
  let L = rec.syncedLyrics ? parseLRC(rec.syncedLyrics) : plainToLines(rec.plainLyrics, S.dur);
  if (!L.length) { S.lines = []; S.status = 'none'; return; }
  S.lines = retime(L); S.status = 'ok'; S.synced = !!rec.syncedLyrics;
  shuffleOrder();
}
function cacheSet(key, rec) {
  const keep = { syncedLyrics: rec?.syncedLyrics || null, plainLyrics: rec?.plainLyrics || null, instrumental: !!rec?.instrumental, trackName: rec?.trackName };
  storage.set('lyr:' + key, keep);
  const idx = storage.get('lyrIdx', []).filter(k => k !== key); idx.push(key);
  while (idx.length > 150) storage.remove?.('lyr:' + idx.shift());
  storage.set('lyrIdx', idx);
}

async function onSong(song) {
  S.song = song; S.key = (song.title || '') + '|' + (song.artist || '');
  S.dur = (song.duration || 0) / 1000;
  S.offset = storage.get('off:' + S.key, 0); showOffset();
  $('title').textContent = song.title || 'Tanpa judul';
  $('artist').textContent = song.artist || '';
  const cached = storage.get('lyr:' + S.key);
  if (cached) { applyLyrics(cached); return; }
  S.status = 'loading'; S.lines = []; S.cur = -9; S.msgKey = '';
  const key = S.key;
  try {
    const rec = await findLyrics(song);
    if (key !== S.key) return;
    if (rec) cacheSet(key, rec);
    applyLyrics(rec);
    if (rec && S.status === 'ok') play('notify', .25);
  } catch (e) {
    if (key !== S.key) return;
    S.status = 'neterr'; S.msgKey = '';
  }
}

/* ---------------- polling ---------------- */
async function pollOnce() {
  if (S.mode !== 'live') return;
  let st;
  try { st = await NowPlaying.state(); } catch (e) { return; }
  if (!st.granted) { showSetup(true); return; }
  if (!st.active || !st.title) {
    if (S.status !== 'nosession') { S.status = 'nosession'; S.key = ''; S.msgKey = ''; S.cur = -9; $('title').textContent = 'Lirikin'; $('artist').textContent = 'Belum ada lagu yang diputer'; }
    setDot(false); setPlayIcon(false); return;
  }
  S.anchor = { pos: (st.position || 0) / 1000, at: performance.now(), playing: !!st.playing, speed: st.speed || 1 };
  setDot(st.playing); setPlayIcon(st.playing);
  const key = (st.title || '') + '|' + (st.artist || '');
  if (key !== S.key) onSong(st);
}
function startPoll() { stopPoll(); pollOnce(); S.poll = setInterval(pollOnce, 450); }
function stopPoll() { clearInterval(S.poll); S.poll = 0; }

function setDot(on) { const d = $('srcDot'); d.className = 'dot' + (S.mode === 'demo' ? ' demo' : on ? ' on' : ''); }
function setPlayIcon(playing) { $('playIco').innerHTML = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M8 5v14l11-7z"/>'; }
function showOffset() { $('offVal').textContent = 'sync ' + (S.offset > 0 ? '+' : '') + S.offset.toFixed(1) + 's'; }

/* ---------------- scenes ---------------- */
const SC = makeScenes(scene, { lineIndex: () => S.cur, pulse: () => S.pulse, time: () => now() });
function shuffleOrder() {
  const ids = opts.styles.length ? opts.styles.slice() : ['pop'];
  if (opts.shuffle) for (let i = ids.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; }
  S.order = ids;
}
function message(key, big, sub, btn) {
  if (S.msgKey === key) return;
  S.msgKey = key; S.sc = null; S.cur = -9;
  scene.className = 'sc msg';
  scene.innerHTML = `<div class="box"><div class="big H">${esc(big)}</div><div class="sub">${esc(sub)}</div>${btn ? `<button class="btn y" id="msgBtn">${esc(btn.label)}</button>` : ''}</div>`;
  if (btn) $('msgBtn').addEventListener('click', e => { e.stopPropagation(); tapFx(); btn.go(); });
}
function blank() { if (S.msgKey === 'blank') return; S.msgKey = 'blank'; S.sc = null; scene.className = 'sc blank'; scene.innerHTML = '<div class="dots"><i></i><i></i><i></i></div>'; }

function frame() {
  requestAnimationFrame(frame);
  S.pulse *= .9;
  if (S.mode === 'live' || S.mode === 'demo') {
    const t = now();
    // progress
    const d = S.mode === 'demo' ? DEMO.lines.length * DEMO.bar : S.dur;
    $('tNow').textContent = fmt(t); $('tDur').textContent = fmt(d);
    $('barFill').style.width = d ? Math.min(100, t / d * 100) + '%' : '0';

    if (S.status === 'nosession') message('nos', 'Puter lagu di Spotify', 'Lirikin nunggu lagu. Begitu ada yang diputer, liriknya langsung muncul di sini.', isNative ? { label: 'Buka Spotify', go: openSpotify } : null);
    else if (S.status === 'loading') message('load', 'Nyari lirik...', S.song?.title ? `${S.song.title}  ·  ${S.song.artist || ''}` : '');
    else if (S.status === 'none') message('none:' + S.key, 'Liriknya gak ketemu', 'Lagu ini belum ada di database lirik. Coba cari manual, kadang judulnya beda dikit.', { label: 'Cari manual', go: openSearch });
    else if (S.status === 'neterr') message('net:' + S.key, 'Gak ada internet', 'Lirik butuh internet buat diambil pertama kali. Abis itu kesimpen.', { label: 'Coba lagi', go: () => { S.key = ''; } });
    else if (S.status === 'instrumental') message('ins:' + S.key, 'Instrumental', 'Lagu ini gak ada liriknya. Nikmatin aja.');
    else if (S.status === 'ok') {
      const L = S.lines; let li = -1;
      for (let k = 0; k < L.length; k++) { if (L[k].t <= t) li = k; else break; }
      if (li !== S.cur) {
        S.cur = li; S.wi = -1; S.sc = null; S.msgKey = '';
        if (li < 0 || !L[li].text) blank();
        else {
          const name = S.order[li % S.order.length];
          S.sc = SC[name]; scene.className = 'sc ' + name; S.sc.build(L[li]);
          if (opts.pulse) S.pulse = 1;
        }
      }
      if (S.sc) {
        const l = L[li]; let wi = 0;
        for (let k = 0; k < l.st.length; k++) if (l.st[k] <= t) wi = k;
        if (wi !== S.wi) { S.wi = wi; S.sc.word(l, wi); if (opts.pulse && wi > 0) S.pulse = Math.max(S.pulse, .6); }
        S.sc.frame?.(l, wi);
      }
    }
  }
  stage.style.transform = `scale(${1 + S.pulse * .03})`;
  flash.style.opacity = Math.min(.3, S.pulse * .18);
}

/* ---------------- modes ---------------- */
function setHud(show) {
  hud.classList.toggle('show', show); foot.classList.toggle('show', show);
  clearTimeout(S.hideT);
  if (show) S.hideT = setTimeout(() => { if (!document.querySelector('.sheet.open') && S.status === 'ok') setHud(false); }, 4000);
}
async function checkAccess() {
  if (!isNative) return false;
  try { return (await NowPlaying.access()).granted; } catch { return false; }
}
function showSetup(open) {
  $('setup').classList.toggle('open', open);
  if (open) { stopPoll(); S.mode = 'setup'; }
}
async function goLive() {
  showSetup(false); S.mode = 'live'; S.key = ''; S.status = 'nosession'; S.msgKey = ''; setDot(false);
  startPoll(); setHud(true);
}
function goDemo() {
  showSetup(false); stopPoll(); S.mode = 'demo'; S.demoStart = performance.now(); S.demoPausedAt = null;
  S.song = { title: DEMO.title, artist: DEMO.artist }; S.key = 'demo'; S.offset = 0; showOffset();
  $('title').textContent = DEMO.title; $('artist').textContent = DEMO.artist;
  S.lines = retime(DEMO.lines.map((text, i) => ({ t: i * DEMO.bar + .2, text }))); S.status = 'ok'; S.cur = -9; S.msgKey = '';
  shuffleOrder(); setDot(true); setPlayIcon(true); setHud(true);
}
async function openSpotify() {
  try { const r = await NowPlaying.openSpotify(); if (!r.ok) toast('Spotify belum keinstal'); } catch { toast('Gagal buka Spotify'); }
}
async function powerOff() {
  play('back'); haptics.medium();
  stopPoll(); S.mode = 'off'; closeSheets();
  S.msgKey = ''; message('off', 'Lirikin dimatiin', 'Lagunya tetep jalan di Spotify. Main game aja, buka Lirikin lagi kapan pun.', { label: 'Nyalain lagi', go: resume });
  setHud(false);
  if (isNative) setTimeout(() => App.exitApp(), 900);
}
async function resume() {
  if (isNative && await checkAccess()) goLive(); else if (isNative) showSetup(true); else goDemo();
}

/* ---------------- sheets ---------------- */
let backOff = null;
function openSheet(id) {
  closeSheets(true);
  $(id).classList.add('open'); play('swipe', .3); setHud(true); clearTimeout(S.hideT);
  backOff = native.onBack(() => { closeSheets(); return true; });
}
function closeSheets(silent) {
  document.querySelectorAll('.sheet.open:not(.full)').forEach(s => s.classList.remove('open'));
  if (backOff) { backOff(); backOff = null; if (!silent) play('back', .3); }
  if (!silent) setHud(true);
}
function openSearch() {
  openSheet('search');
  const q = S.song && S.mode === 'live' ? `${cleanTitle(S.song.title || '')} ${firstArtist(S.song.artist)}`.trim() : '';
  $('sq').value = q;
  if (q) doSearch(q); else $('sList').innerHTML = '<div class="empty">Ketik judul lagu sama penyanyinya.</div>';
}
async function doSearch(q) {
  const list = $('sList');
  list.innerHTML = '<div class="empty">Nyari...</div>';
  try {
    const r = await lrc('search?' + qs({ q })) || [];
    if (!r.length) { list.innerHTML = '<div class="empty">Gak ketemu. Coba kata lain.</div>'; play('error', .3); return; }
    list.innerHTML = r.slice(0, 30).map((x, i) => `<button class="item" data-i="${i}"><div class="t"><b>${esc(x.trackName)}</b><span>${esc(x.artistName)}${x.albumName ? '  ·  ' + esc(x.albumName) : ''}  ·  ${fmt(x.duration)}</span></div>
      <span class="tag ${x.syncedLyrics ? 'ok' : ''}">${x.syncedLyrics ? 'SYNC' : x.instrumental ? 'INSTR' : 'TEKS'}</span></button>`).join('');
    list.querySelectorAll('.item').forEach(b => b.addEventListener('click', () => {
      const rec = r[+b.dataset.i]; tapFx('confirm');
      if (S.mode === 'live' && S.key) cacheSet(S.key, rec);
      applyLyrics(rec); closeSheets(); toast('Lirik dipasang');
    }));
  } catch (e) { list.innerHTML = '<div class="empty">Gak ada internet.</div>'; play('error', .3); }
}
function renderStyles() {
  $('styleList').innerHTML = STYLES.map(s => `<button class="chip ${opts.styles.includes(s.id) ? 'on' : ''}" style="--c:${s.c}" data-id="${s.id}">${esc(s.name)}</button>`).join('');
  $('styleList').querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
    const id = c.dataset.id, on = opts.styles.includes(id);
    if (on && opts.styles.length === 1) { toast('Minimal satu gaya'); play('error', .3); return; }
    opts.styles = on ? opts.styles.filter(x => x !== id) : STYLES.map(s => s.id).filter(x => x === id || opts.styles.includes(x));
    saveOpts(); renderStyles(); shuffleOrder(); S.cur = -9; tapFx('toggle');
  }));
}

/* ---------------- wire up ---------------- */
function bind() {
  $('bGrant').onclick = async () => { tapFx(); if (isNative) await NowPlaying.openSettings(); else toast('Cuma bisa di HP Android'); };
  $('bInfo').onclick = async () => { tapFx(); if (isNative) await NowPlaying.openAppInfo(); else toast('Cuma bisa di HP Android'); };
  $('bDemo').onclick = () => { tapFx('confirm'); goDemo(); };
  $('bSearch').onclick = () => { tapFx(); openSearch(); };
  $('bSet').onclick = () => { tapFx(); openSheet('settings'); };
  $('bPower').onclick = e => { e.stopPropagation(); powerOff(); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeSheets());
  $('sForm').addEventListener('submit', e => { e.preventDefault(); const q = $('sq').value.trim(); if (q) { tapFx(); $('sq').blur(); doSearch(q); } });

  const ctl = async a => {
    tapFx();
    if (S.mode === 'demo') {
      if (a === 'toggle') { if (S.demoPausedAt != null) { S.demoStart += performance.now() - S.demoPausedAt; S.demoPausedAt = null; setPlayIcon(true); } else { S.demoPausedAt = performance.now(); setPlayIcon(false); } }
      else { S.demoStart = performance.now(); S.cur = -9; }
      return;
    }
    if (S.mode !== 'live') return;
    try { await NowPlaying.control({ action: a === 'toggle' ? (S.anchor.playing ? 'pause' : 'play') : a }); setTimeout(pollOnce, 250); } catch { toast('Belum ada lagu yang diputer'); }
  };
  $('bPlay').onclick = () => ctl('toggle'); $('bPrev').onclick = () => ctl('prev'); $('bNext').onclick = () => ctl('next');

  $('bar').addEventListener('click', e => {
    if (S.mode !== 'live' || !S.dur) return;
    const r = e.currentTarget.getBoundingClientRect(), f = (e.clientX - r.left) / r.width;
    NowPlaying.control({ action: 'seek', ms: Math.round(f * S.dur * 1000) }).then(() => setTimeout(pollOnce, 200)).catch(() => {});
    S.cur = -9; tapFx();
  });
  const nudge = d => { S.offset = Math.round((S.offset + d) * 10) / 10; showOffset(); if (S.key) storage.set('off:' + S.key, S.offset); S.cur = -9; tapFx('toggle'); };
  $('offMinus').onclick = () => nudge(-.5); $('offPlus').onclick = () => nudge(.5);

  for (const [id, k] of [['optPulse', 'pulse'], ['optShuffle', 'shuffle'], ['optSfx', 'sfx']]) {
    $(id).checked = opts[k];
    $(id).onchange = () => { opts[k] = $(id).checked; saveOpts(); if (k === 'shuffle') { shuffleOrder(); S.cur = -9; } tapFx('toggle'); };
  }
  $('optHap').checked = haptics.isEnabled();
  $('optHap').onchange = () => { haptics.setEnabled($('optHap').checked); tapFx('toggle'); };
  $('bAccess').onclick = async () => { tapFx(); closeSheets(true); if (await checkAccess()) toast('Akses udah aktif'); else showSetup(true); };
  $('bClear').onclick = () => {
    for (const k of storage.get('lyrIdx', [])) storage.remove?.('lyr:' + k);
    storage.set('lyrIdx', []); toast('Cache lirik dihapus'); tapFx('back');
    if (S.mode === 'live') { S.key = ''; pollOnce(); }
  };

  stage.addEventListener('click', () => {
    if (document.querySelector('.sheet.open:not(.full)')) { closeSheets(); return; }
    setHud(!hud.classList.contains('show'));
  });
  addEventListener('resize', () => { S.cur = -9; });

  native.onPause(() => stopPoll());
  native.onResume(async () => {
    if (S.mode === 'setup' || S.mode === 'live') { if (await checkAccess()) goLive(); else showSetup(true); }
  });
}

async function start() {
  await storage.init();
  Object.assign(opts, storage.get('opts', {}));
  if (!Array.isArray(opts.styles) || !opts.styles.length) opts.styles = STYLES.map(s => s.id);
  await native.init();
  bind(); renderStyles(); shuffleOrder(); frame();
  initSfx();
  window.__app = { S, goDemo, goLive, openSearch, openSheet, showSetup, powerOff, applyLyrics };
  if (await checkAccess()) goLive(); else showSetup(true);
  native.hideSplash();
}
start();
