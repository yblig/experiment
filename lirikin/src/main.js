import '@fontsource/archivo-black/400.css';
import '@fontsource/dm-serif-text/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/permanent-marker/400.css';
import '@fontsource/monoton/400.css';
import '@fontsource/caveat/700.css';
import '@fontsource/press-start-2p/400.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/bangers/400.css';
import '@fontsource/special-elite/400.css';
import '@fontsource/playfair-display/900.css';
import '@fontsource/pacifico/400.css';
import './style.css';
import './scenes2.css';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { storage } from './lib/storage.js';
import { native } from './lib/native.js';
import { haptics } from './lib/haptics.js';
import { STYLES, cfg, makeScenes, parseLRC, plainToLines, retime, toLRC, esc } from './scenes.js';

const NowPlaying = registerPlugin('NowPlaying');
const isNative = Capacitor.isNativePlatform();
const $ = id => document.getElementById(id);
const stage = $('stage'), scene = $('scene'), flash = $('flash'), hud = $('hud'), foot = $('foot');
const STYLE_BY = Object.fromEntries(STYLES.map(s => [s.id, s]));
const RECO = ['pop', 'karaoke', 'echo', 'neon', 'split', 'album', 'vhs', 'comic', 'sign', 'bounce', 'caption', 'liquid', 'retro', 'sticker', 'cinema', 'pixel', 'graffiti', 'tiles'];
const FONTS = [['auto', 'Bawaan'], ['bebas', 'Bebas'], ['marker', 'Spidol'], ['pacifico', 'Sambung'], ['fredoka', 'Bulat'], ['pixel', 'Pixel'], ['serif', 'Klasik']];
const SLEEP = [[0, 'Mati'], [15, '15 menit'], [30, '30 menit'], [45, '45 menit'], [60, '1 jam'], [90, '1,5 jam'], [-1, 'Abis lagu ini']];

const DEMO = { title: 'Demo Lirikin', artist: 'Lagu contoh tanpa suara', bar: 240 / 92,
  lines: ['yo cek cek satu dua', 'layar nyala lampu ungu', 'tiap kata jatuh pas di ketukan', 'gak ada yang bisa nahan', 'bass nya turun ke lantai', 'huruf gede muncul santai', 'kuning biru ganti warna', 'semua mata liat layar', 'ini bukan sulap bro', 'cuma kode sama flow', 'tap tap ikutin irama', 'sampe abis baru selesai'] };

const S = {
  mode: 'boot', key: '', song: null,
  anchor: { pos: 0, at: 0, playing: false, speed: 1 },
  dur: 0, lines: [], status: 'idle', synced: false,
  cur: -9, wi: -1, sc: null, scName: '', msgKey: '', pulse: 0, offset: 0,
  demoStart: 0, demoPausedAt: null, poll: 0, order: [], hideT: 0,
  art: null, color: '#2418e6', photo: null, songLock: null, sleepAt: 0, rec: null
};
const opts = { styles: STYLES.map(s => s.id), pulse: true, shuffle: true, sfx: true, scale: 100, font: 'auto', caps: false, next: true, wipe: true, floatSize: 18, lockId: null, lockSong: false };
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
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function saveOpts() { storage.set('opts', opts); }
function applyLook() {
  cfg.scale = opts.scale / 100;
  document.body.className = document.body.className.replace(/\bf-\w+/g, '').trim();
  if (opts.font !== 'auto') document.body.classList.add('f-' + opts.font);
  document.body.classList.toggle('caps', opts.caps);
  S.cur = -9;
}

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
  const r = await fetch('https://lrclib.net/api/' + path, { headers: { 'Lrclib-Client': 'Lirikin 2.0 (android)' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const qs = o => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');

async function findLyrics(song) {
  const dur = song.duration ? Math.round(song.duration / 1000) : null;
  const t = song.title || '', a = song.artist || '';
  let r = null;
  try { r = await lrc('get?' + qs({ track_name: t, artist_name: a, album_name: song.album, duration: dur })); } catch (e) { /* try search */ }
  if (r && (r.syncedLyrics || r.instrumental)) return r;
  const list = await lrc('search?' + qs({ track_name: cleanTitle(t), artist_name: firstArtist(a) })).catch(() => null) || [];
  const best = list.map(x => ({ x, s: (x.syncedLyrics ? 0 : 100) + (dur && x.duration ? Math.abs(x.duration - dur) : 30) })).sort((p, q) => p.s - q.s)[0]?.x;
  if (best && (best.syncedLyrics || best.plainLyrics || best.instrumental)) return best;
  return r && r.plainLyrics ? r : null;
}

function applyLyrics(rec) {
  S.cur = -9; S.msgKey = ''; S.rec = rec || null;
  if (!rec) { S.lines = []; S.status = 'none'; return; }
  if (rec.instrumental && !rec.syncedLyrics && !rec.plainLyrics) { S.lines = []; S.status = 'instrumental'; return; }
  const L = rec.syncedLyrics ? parseLRC(rec.syncedLyrics) : plainToLines(rec.plainLyrics, S.dur);
  if (!L.length) { S.lines = []; S.status = 'none'; return; }
  S.lines = retime(L); S.status = 'ok'; S.synced = !!rec.syncedLyrics;
  shuffleOrder();
}
function cacheSet(key, rec) {
  storage.set('lyr:' + key, { syncedLyrics: rec?.syncedLyrics || null, plainLyrics: rec?.plainLyrics || null, instrumental: !!rec?.instrumental, trackName: rec?.trackName });
  const idx = storage.get('lyrIdx', []).filter(k => k !== key); idx.push(key);
  while (idx.length > 150) storage.remove('lyr:' + idx.shift());
  storage.set('lyrIdx', idx);
}

/* ---------------- album art ---------------- */
function artColor(src) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 12;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0, 12, 12);
        const d = g.getImageData(0, 0, 12, 12).data; let best = null, bs = -1;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0, sc = sat * (mx / 255 + .3);
          if (sc > bs) { bs = sc; best = [r, gg, b]; }
        }
        const [r, gg, b] = best || [36, 24, 230];
        const k = Math.max(r, gg, b) < 90 ? 1.8 : 1;
        res(`rgb(${Math.min(255, r * k | 0)},${Math.min(255, gg * k | 0)},${Math.min(255, b * k | 0)})`);
      } catch { res('#2418e6'); }
    };
    img.onerror = () => res('#2418e6');
    img.src = src;
  });
}
async function loadArt(key) {
  S.art = null; S.color = '#2418e6'; $('artThumb').style.backgroundImage = '';
  if (!isNative) return;
  try {
    const r = await NowPlaying.art();
    if (key !== S.key || !r.data) return;
    S.art = r.data; S.color = await artColor(r.data);
    $('artThumb').style.backgroundImage = `url(${r.data})`;
    S.cur = -9;
  } catch { /* no art */ }
}

/* ---------------- song change ---------------- */
function pushHistory(song) {
  const h = storage.get('hist', []).filter(x => x.key !== S.key);
  h.unshift({ key: S.key, title: song.title || '', artist: song.artist || '', at: Date.now() });
  storage.set('hist', h.slice(0, 40));
}
async function onSong(song) {
  S.song = song; S.key = (song.title || '') + '|' + (song.artist || '');
  S.dur = (song.duration || 0) / 1000;
  S.offset = storage.get('off:' + S.key, 0); showOffset();
  S.songLock = storage.get('tpl:' + S.key, null); updateTplChip();
  $('title').textContent = song.title || 'Tanpa judul';
  $('artist').textContent = song.artist || '';
  pushHistory(song);
  loadArt(S.key);
  const cached = storage.get('lyr:' + S.key);
  if (cached) { applyLyrics(cached); return; }
  S.status = 'loading'; S.lines = []; S.cur = -9; S.msgKey = ''; S.rec = null;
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
    if (S.status !== 'nosession') { S.status = 'nosession'; S.key = ''; S.msgKey = ''; S.cur = -9; $('title').textContent = 'Lirikin'; $('artist').textContent = 'Belum ada lagu yang diputer'; $('artThumb').style.backgroundImage = ''; }
    setDot(false); setPlayIcon(false); return;
  }
  S.anchor = { pos: (st.position || 0) / 1000, at: performance.now(), playing: !!st.playing, speed: st.speed || 1 };
  setDot(st.playing); setPlayIcon(st.playing);
  const key = (st.title || '') + '|' + (st.artist || '');
  if (key !== S.key) onSong(st);
}
function startPoll() { stopPoll(); pollOnce(); S.poll = setInterval(pollOnce, 450); }
function stopPoll() { clearInterval(S.poll); S.poll = 0; }

function setDot(on) { $('srcDot').className = 'dot' + (S.mode === 'demo' ? ' demo' : on ? ' on' : ''); }
function setPlayIcon(playing) { $('playIco').innerHTML = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M8 5v14l11-7z"/>'; }
function showOffset() { $('offVal').textContent = 'sync ' + (S.offset > 0 ? '+' : '') + S.offset.toFixed(1) + 's'; }

/* ---------------- scenes ---------------- */
const prevLines = n => { const out = []; for (let k = S.cur - 1; k >= 0 && out.length < n; k--) if (S.lines[k]?.text) out.unshift(S.lines[k].text); return out; };
const SC = makeScenes(scene, {
  lineIndex: () => S.cur, pulse: () => S.pulse, time: () => now(), lines: () => S.lines,
  prevLines, songKey: () => S.key, songTitle: () => S.song?.title || '', art: () => S.art, color: () => S.color, photo: () => S.photo
});
function shuffleOrder() {
  const ids = opts.styles.length ? opts.styles.slice() : ['pop'];
  if (opts.shuffle) for (let i = ids.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; }
  S.order = ids;
}
const lockedId = () => S.songLock || opts.lockId;
function pickStyle(li) { const l = lockedId(); if (l && SC[l]) return l; return S.order[li % S.order.length]; }
function updateTplChip(id) {
  const l = lockedId(), show = id || l || S.scName;
  const st = STYLE_BY[show];
  $('tplName').textContent = st ? st.name : 'Template';
  $('tplDot').style.background = st ? st.c : '#fff';
  $('bTpl').classList.toggle('locked', !!l);
}
function message(key, big, sub, btn) {
  if (S.msgKey === key) return;
  S.msgKey = key; S.sc = null; S.cur = -9;
  scene.className = 'sc msg'; scene.removeAttribute('style');
  scene.innerHTML = `<div class="box"><div class="big H">${esc(big)}</div><div class="sub">${esc(sub)}</div>${btn ? `<button class="btn y" id="msgBtn">${esc(btn.label)}</button>` : ''}</div>`;
  if (btn) $('msgBtn').addEventListener('click', e => { e.stopPropagation(); tapFx(); btn.go(); });
  $('nextLine').textContent = '';
}
function blank() { if (S.msgKey === 'blank') return; S.msgKey = 'blank'; S.sc = null; scene.className = 'sc blank'; scene.innerHTML = '<div class="dots"><i></i><i></i><i></i></div>'; }
function nextLineText(li) { for (let k = li + 1; k < S.lines.length; k++) if (S.lines[k].text) return S.lines[k].text; return ''; }

function frame() {
  requestAnimationFrame(frame);
  S.pulse *= .9;
  if (S.sleepAt && Date.now() >= S.sleepAt) fireSleep();
  $('sleepTag').textContent = S.sleepAt ? 'zzz ' + fmt((S.sleepAt - Date.now()) / 1000) : '';
  if (S.mode === 'live' || S.mode === 'demo') {
    const t = now();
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
        const first = S.cur === -9;
        S.cur = li; S.wi = -1; S.sc = null; S.msgKey = '';
        if (li < 0 || !L[li].text) { blank(); $('nextLine').textContent = opts.next ? nextLineText(li) : ''; }
        else {
          const name = pickStyle(li);
          S.sc = SC[name]; S.scName = name; scene.removeAttribute('style'); scene.className = 'sc ' + name; S.sc.build(L[li]);
          updateTplChip(name);
          $('nextLine').textContent = opts.next ? nextLineText(li) : '';
          if (opts.wipe && !first) { const w = $('wipe'); w.style.background = STYLE_BY[name]?.c || '#fff'; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); }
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
  document.body.classList.toggle('hudOn', show);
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
function goLive() {
  showSetup(false); S.mode = 'live'; S.key = ''; S.status = 'nosession'; S.msgKey = ''; setDot(false);
  startPoll(); setHud(true);
}
function goDemo() {
  showSetup(false); stopPoll(); S.mode = 'demo'; S.demoStart = performance.now(); S.demoPausedAt = null;
  S.song = { title: DEMO.title, artist: DEMO.artist }; S.key = 'demo'; S.offset = 0; showOffset(); S.art = null; S.color = '#2418e6';
  S.songLock = null; updateTplChip();
  $('title').textContent = DEMO.title; $('artist').textContent = DEMO.artist; $('artThumb').style.backgroundImage = '';
  S.lines = retime(DEMO.lines.map((text, i) => ({ t: i * DEMO.bar + .2, text }))); S.status = 'ok'; S.synced = true; S.cur = -9; S.msgKey = '';
  S.rec = { syncedLyrics: toLRC(S.lines) };
  shuffleOrder(); setDot(true); setPlayIcon(true); setHud(true);
}
async function openSpotify() {
  try { const r = await NowPlaying.openSpotify(); if (!r.ok) toast('Spotify belum keinstal'); } catch { toast('Gagal buka Spotify'); }
}

/* ---------------- power / floating ---------------- */
async function overlayState() { if (!isNative) return { granted: false, running: false }; try { return await NowPlaying.canOverlay(); } catch { return { granted: false, running: false }; } }
async function startFloat(exitAfter) {
  if (!isNative) { toast('Lirik ngambang cuma jalan di HP Android'); return false; }
  const st = await overlayState();
  if (!st.granted) {
    toast('Izinin "Tampil di atas aplikasi lain" dulu, terus balik lagi');
    await NowPlaying.openOverlaySettings(); return false;
  }
  const lrcTxt = S.status === 'ok' && S.synced && S.mode === 'live' ? toLRC(S.lines) : '';
  try {
    await NowPlaying.startOverlay({ key: S.mode === 'live' ? S.key : '', lrc: lrcTxt, offset: S.offset, size: opts.floatSize, sleepAt: S.sleepAt || 0 });
  } catch { toast('Gagal nyalain lirik ngambang'); return false; }
  $('bFloat').classList.add('on'); play('confirm'); haptics.medium();
  if (exitAfter) { toast('Lirik ngambang nyala. Selamat main game'); setTimeout(() => App.exitApp(), 900); }
  else toast('Lirik ngambang nyala');
  return true;
}
async function stopFloat() {
  if (!isNative) return;
  await NowPlaying.stopOverlay().catch(() => {});
  $('bFloat').classList.remove('on'); toast('Lirik ngambang dimatiin'); play('back');
}
/* ---------------- lyrics inside Minecraft ---------------- */
const MC_CMD = '/connect 127.0.0.1:19555';
let mcTimer = 0;
async function mcRender() {
  const s = await overlayState(), el = $('mcState');
  el.className = 'mcState' + (s.mcConnected ? ' ok' : s.mc ? ' wait' : '');
  el.textContent = s.mcConnected ? 'Nyambung. Liriknya ada di game' : s.mc ? 'Nyala, nunggu Minecraft nyambung' : 'Belum nyala';
  $('mcOn').firstElementChild.textContent = s.mc ? 'Matiin' : 'Nyalain';
  clearTimeout(mcTimer); if ($('mcSheet').classList.contains('open')) mcTimer = setTimeout(mcRender, 1000);
  return s;
}
async function mcStart() {
  if (!isNative) { toast('Cuma jalan di HP Android'); return false; }
  if (!await checkAccess()) { closeSheets(true); showSetup(true); return false; }
  const live = S.mode === 'live', lrc = S.status === 'ok' && S.synced && live ? toLRC(S.lines) : '';
  try { await NowPlaying.startMinecraft({ key: lrc ? S.key : '', lrc, offset: S.offset, size: opts.floatSize, sleepAt: S.sleepAt || 0 }); } catch { toast('Gagal nyalain'); return false; }
  play('confirm'); haptics.medium(); setTimeout(mcRender, 400); return true;
}
function mcBind() {
  $('pMc').onclick = () => { tapFx(); openSheet('mcSheet'); mcRender(); };
  $('mcOn').onclick = async () => { tapFx(); const s = await overlayState(); if (s.mc) { await NowPlaying.stopMinecraft().catch(() => {}); play('back'); setTimeout(mcRender, 400); } else mcStart(); };
  const copy = async () => { try { if (isNative) await NowPlaying.copy({ text: MC_CMD }); else await navigator.clipboard.writeText(MC_CMD); return true; } catch { return false; } };
  $('mcCmd').onclick = async () => { tapFx(); toast(await copy() ? 'Perintahnya kesalin' : 'Gagal nyalin'); };
  $('mcOpen').onclick = async () => { tapFx(); const s = await overlayState(); if (!s.mc && !await mcStart()) return; await copy(); try { const r = await NowPlaying.openMinecraft(); if (!r.ok) toast('Minecraft gak ketemu, buka sendiri ya'); } catch { toast('Buka Minecraft sendiri ya'); } };
}
async function powerOff() {
  play('back'); haptics.medium();
  stopPoll(); S.mode = 'off'; closeSheets(true);
  S.msgKey = ''; message('off', 'Lirikin dimatiin', 'Lagunya tetep jalan di Spotify. Main game aja, buka Lirikin lagi kapan pun.', { label: 'Nyalain lagi', go: resume });
  setHud(false);
  if (isNative) setTimeout(() => App.exitApp(), 900);
}
async function resume() {
  if (isNative && await checkAccess()) goLive(); else if (isNative) showSetup(true); else goDemo();
}

/* ---------------- sleep timer ---------------- */
function setSleep(min) {
  if (min === 0) S.sleepAt = 0;
  else if (min === -1) {
    const left = S.mode === 'live' && S.dur ? Math.max(5, S.dur - now()) : 240;
    S.sleepAt = Date.now() + left * 1000;
  } else S.sleepAt = Date.now() + min * 60000;
  renderSleep();
  $('mSleepSub').textContent = S.sleepAt ? 'Nyala, berhenti jam ' + new Date(S.sleepAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Lagu berhenti otomatis';
  overlayState().then(s => { if (s.running) startFloat(false); });
}
function fireSleep() {
  S.sleepAt = 0; renderSleep();
  $('mSleepSub').textContent = 'Lagu berhenti otomatis';
  if (S.mode === 'live') NowPlaying.control({ action: 'pause' }).catch(() => {});
  if (S.mode === 'demo') S.demoPausedAt = performance.now();
  toast('Sleep timer: lagunya di-pause. Met tidur');
}
function renderSleep() {
  $('sleepChips').innerHTML = SLEEP.map(([m, n]) => `<button class="chip ${(!S.sleepAt && m === 0) ? 'on' : ''}" data-m="${m}">${n}</button>`).join('');
  $('sleepChips').querySelectorAll('.chip').forEach(c => c.onclick = () => { tapFx('toggle'); setSleep(+c.dataset.m); toast(+c.dataset.m === 0 ? 'Sleep timer mati' : 'Sleep timer nyala'); closeSheets(); });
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
function lyricText(rec) {
  if (!rec) return '';
  if (rec.syncedLyrics) return parseLRC(rec.syncedLyrics).map(l => l.text).join('\n').replace(/\n{3,}/g, '\n\n');
  return rec.plainLyrics || (rec.instrumental ? 'Instrumental' : '');
}
function openText(title, rec) {
  $('textTitle').textContent = title || 'Lirik';
  $('textBody').textContent = lyricText(rec) || 'Liriknya belum kesimpen. Puter lagunya sekali biar keambil.';
  openSheet('textSheet');
}
function openHistory() {
  const h = storage.get('hist', []);
  $('histList').innerHTML = h.length ? h.map((x, i) => `<button class="item" data-i="${i}"><div class="th" style="background:${STYLES[i % STYLES.length].c}"></div><div class="t"><b>${esc(x.title)}</b><span>${esc(x.artist)}  ·  ${esc(new Date(x.at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span></div><span class="tag ${storage.get('lyr:' + x.key) ? 'ok' : ''}">${storage.get('lyr:' + x.key) ? 'LIRIK' : 'BELUM'}</span></button>`).join('') : '<div class="empty">Belum ada lagu. Puter sesuatu di Spotify.</div>';
  $('histList').querySelectorAll('.item').forEach(b => b.onclick = () => { const x = h[+b.dataset.i]; tapFx(); openText(x.title, storage.get('lyr:' + x.key)); });
  openSheet('histSheet');
}
function renderTplGrid() {
  const l = lockedId();
  $('tAuto').classList.toggle('on', !l);
  $('tLockSong').classList.toggle('on', opts.lockSong);
  $('tplGrid').innerHTML = STYLES.map(s => `<button class="tc ${l === s.id ? 'sel' : ''}" data-id="${s.id}"><div class="sw" style="background:${s.c}">Aa</div><span class="nm">${esc(s.name)}</span></button>`).join('');
  $('tplGrid').querySelectorAll('.tc').forEach(c => c.onclick = () => {
    const id = c.dataset.id; tapFx('confirm');
    if (opts.lockSong && S.key) { S.songLock = id; storage.set('tpl:' + S.key, id); toast('Template dikunci buat lagu ini'); }
    else { opts.lockId = id; saveOpts(); toast('Template dikunci: ' + STYLE_BY[id].name); }
    S.cur = -9; renderTplGrid(); updateTplChip();
  });
}
function renderStyles() {
  $('styleList').innerHTML = STYLES.map(s => `<button class="chip ${opts.styles.includes(s.id) ? 'on' : ''}" style="--c:${s.c}" data-id="${s.id}">${esc(s.name)}</button>`).join('');
  $('styleList').querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
    const id = c.dataset.id, on = opts.styles.includes(id);
    if (on && opts.styles.length === 1) { toast('Minimal satu template'); play('error', .3); return; }
    opts.styles = on ? opts.styles.filter(x => x !== id) : STYLES.map(s => s.id).filter(x => x === id || opts.styles.includes(x));
    saveOpts(); renderStyles(); shuffleOrder(); S.cur = -9; tapFx('toggle');
  }));
}
function renderFonts() {
  $('fontChips').innerHTML = FONTS.map(([id, n]) => `<button class="chip ${opts.font === id ? 'on' : ''}" data-id="${id}">${n}</button>`).join('');
  $('fontChips').querySelectorAll('.chip').forEach(c => c.onclick = () => { opts.font = c.dataset.id; saveOpts(); applyLook(); renderFonts(); tapFx('toggle'); });
}
function showPhoto() { $('photoPv').style.backgroundImage = S.photo ? `url(${S.photo})` : ''; }
function loadPhoto(file) {
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      const m = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * m | 0; c.height = img.height * m | 0;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      S.photo = c.toDataURL('image/jpeg', .82); storage.set('photo', S.photo); showPhoto(); S.cur = -9; toast('Foto dipasang'); play('confirm');
    };
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}

/* ---------------- wire up ---------------- */
function bind() {
  $('bGrant').onclick = async () => { tapFx(); if (isNative) await NowPlaying.openSettings(); else toast('Cuma bisa di HP Android'); };
  $('bInfo').onclick = async () => { tapFx(); if (isNative) await NowPlaying.openAppInfo(); else toast('Cuma bisa di HP Android'); };
  $('bDemo').onclick = () => { tapFx('confirm'); goDemo(); };
  $('bTpl').onclick = () => { tapFx(); renderTplGrid(); openSheet('tplSheet'); };
  $('tAuto').onclick = () => { tapFx('toggle'); opts.lockId = null; saveOpts(); S.songLock = null; if (S.key) storage.remove('tpl:' + S.key); S.cur = -9; renderTplGrid(); updateTplChip(); toast('Template ganti ganti tiap baris'); };
  $('tLockSong').onclick = () => { tapFx('toggle'); opts.lockSong = !opts.lockSong; saveOpts(); renderTplGrid(); };
  $('bMore').onclick = () => { tapFx(); openSheet('moreSheet'); };
  $('mSearch').onclick = () => { tapFx(); openSearch(); };
  $('mList').onclick = () => { tapFx(); openText(S.song?.title, S.rec); };
  $('mHist').onclick = () => { tapFx(); openHistory(); };
  $('mSleep').onclick = () => { tapFx(); renderSleep(); openSheet('sleepSheet'); };
  $('mSet').onclick = () => { tapFx(); openSheet('settings'); };
  $('mDemo').onclick = () => { tapFx('confirm'); closeSheets(true); goDemo(); };
  $('bFloat').onclick = async e => { e.stopPropagation(); tapFx(); const s = await overlayState(); if (s.running) stopFloat(); else startFloat(false); };
  $('bPower').onclick = async e => { e.stopPropagation(); tapFx(); const s = await overlayState(); $('pFloatOff').style.display = s.running ? '' : 'none'; openSheet('powerSheet'); };
  $('pFloat').onclick = () => { tapFx(); closeSheets(true); startFloat(true); };
  mcBind();
  $('pOff').onclick = () => powerOff();
  $('pFloatOff').onclick = () => { closeSheets(true); stopFloat(); };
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

  for (const [id, k] of [['optPulse', 'pulse'], ['optShuffle', 'shuffle'], ['optSfx', 'sfx'], ['optCaps', 'caps'], ['optNext', 'next'], ['optWipe', 'wipe']]) {
    $(id).checked = opts[k];
    $(id).onchange = () => { opts[k] = $(id).checked; saveOpts(); if (k === 'shuffle') shuffleOrder(); applyLook(); tapFx('toggle'); };
  }
  $('optScale').value = opts.scale; $('scaleVal').textContent = opts.scale + '%';
  $('optScale').oninput = () => { opts.scale = +$('optScale').value; $('scaleVal').textContent = opts.scale + '%'; saveOpts(); applyLook(); };
  $('optFloatSize').value = opts.floatSize; $('fsVal').textContent = opts.floatSize;
  $('optFloatSize').oninput = () => { opts.floatSize = +$('optFloatSize').value; $('fsVal').textContent = opts.floatSize; saveOpts(); };
  $('allOn').onclick = () => { opts.styles = STYLES.map(s => s.id); saveOpts(); renderStyles(); shuffleOrder(); S.cur = -9; tapFx('toggle'); toast('Semua 43 template nyala'); };
  $('favOnly').onclick = () => { opts.styles = RECO.slice(); saveOpts(); renderStyles(); shuffleOrder(); S.cur = -9; tapFx('toggle'); toast('Template rekomendasi aja'); };
  $('photoIn').onchange = e => { const f = e.target.files[0]; if (f) loadPhoto(f); e.target.value = ''; };
  $('photoDel').onclick = () => { S.photo = null; storage.remove('photo'); showPhoto(); tapFx('back'); };
  $('optHap').checked = haptics.isEnabled();
  $('optHap').onchange = () => { haptics.setEnabled($('optHap').checked); tapFx('toggle'); };
  $('bAccess').onclick = async () => { tapFx(); closeSheets(true); if (await checkAccess()) toast('Akses udah aktif'); else showSetup(true); };
  $('bClear').onclick = () => {
    for (const k of storage.get('lyrIdx', [])) storage.remove('lyr:' + k);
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
    overlayState().then(s => $('bFloat').classList.toggle('on', !!s.running));
    if (S.mode === 'setup' || S.mode === 'live') { if (await checkAccess()) goLive(); else showSetup(true); }
  });
}

async function start() {
  await storage.init();
  Object.assign(opts, storage.get('opts', {}));
  if (!Array.isArray(opts.styles) || !opts.styles.length) opts.styles = STYLES.map(s => s.id);
  // users coming from v1: switch on all the new templates once
  if (!storage.get('v2seen')) { opts.styles = STYLES.map(s => s.id); opts.shuffle = true; storage.set('v2seen', true); saveOpts(); }
  opts.styles = opts.styles.filter(id => STYLE_BY[id]);
  S.photo = storage.get('photo', null);
  await native.init();
  applyLook(); bind(); renderStyles(); renderFonts(); renderSleep(); showPhoto(); shuffleOrder(); frame();
  initSfx();
  window.__app = { S, SC, goDemo, goLive, openSearch, openSheet, showSetup, powerOff, applyLyrics, opts, renderTplGrid, openHistory };
  if (isNative) overlayState().then(s => $('bFloat').classList.toggle('on', !!s.running));
  if (await checkAccess()) goLive(); else showSetup(true);
  native.hideSplash();
}
start();
