// DOM UI: screens, title, skins shop, settings, online lobby, pause, results, HUD juice.
import { SKINS, skinOf, skinPreview } from './render/skins.js';
import { MODES } from './config.js';
import { audio } from './lib/audio.js';
import { haptics } from './lib/haptics.js';
import { storage } from './lib/storage.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const SCREENS = ['title', 'skins', 'settings', 'howto', 'online', 'lobby', 'pause', 'results'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtP = p => (p >= 10 ? p.toFixed(1) : p.toFixed(2)).replace('.', ',') + '%';

let G = null;
let current = 'title';
let prevScreen = 'title';

export const ui = {
  init(game) {
    G = game;
    if (!storage.get('owned')) storage.set('owned', SKINS.filter(s => s.price === 0).map(s => s.id));
    if (!storage.get('skin')) storage.set('skin', 'merah');
    $('#nameIn').value = storage.get('name', '');
    $('#nameIn').addEventListener('input', e => storage.set('name', e.target.value.slice(0, 14)));
    $('#nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
    this.renderModes(); this.refreshTitle();
    // sound + haptic on every button
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest('button, .sk, label.set');
      if (b && !b.disabled) { audio.play('tap', { volume: 0.7 }); haptics.tap(); }
    }, true);
    const on = (sel, fn) => $(sel).addEventListener('click', fn);
    on('#btnPlay', () => { const m = storage.get('mode', 'klasik'); if (!storage.get('seenHow')) { storage.set('seenHow', true); this.pendingPlay = m; this.showScreen('howto'); return; } G.startSingle(m); });
    on('#btnDuo', () => G.startDuo());
    on('#btnOnline', () => { this.showScreen('online'); this.netStatus(''); });
    on('#btnSkins', () => this.openSkins());
    on('#skinPrev', () => this.cycleSkin(-1));
    on('#skinNext', () => this.cycleSkin(1));
    on('#btnSettings', () => this.openSettings());
    on('#btnHow', () => this.showScreen('howto'));
    on('#btnGift', () => this.claimGift());
    $$('.back').forEach(b => b.addEventListener('click', () => this.back()));
    on('.closeHow', () => { if (this.pendingPlay) { const m = this.pendingPlay; this.pendingPlay = null; G.startSingle(m); } else this.back(); });
    $$('.skin-tabs button').forEach(b => b.addEventListener('click', () => { $$('.skin-tabs button').forEach(x => x.classList.toggle('on', x === b)); this.renderSkins(b.dataset.f); }));
    // settings
    const st = audio.settings;
    $('#setMusic').checked = st.music > 0; $('#setSfx').checked = st.sfx > 0;
    $('#setVib').checked = haptics.isEnabled(); $('#setMini').checked = storage.get('minimap', true);
    $('#setMusic').addEventListener('change', e => audio.set({ music: e.target.checked ? 0.55 : 0 }));
    $('#setSfx').addEventListener('change', e => audio.set({ sfx: e.target.checked ? 1 : 0 }));
    $('#setVib').addEventListener('change', e => haptics.setEnabled(e.target.checked));
    $('#setMini').addEventListener('change', e => { storage.set('minimap', e.target.checked); $('#mini').classList.toggle('hidden', !e.target.checked); });
    this.seg('#setQ', storage.get('quality', 'sedang'), v => { storage.set('quality', v); G.R.setQuality(v); });
    this.seg('#setBot', storage.get('botLevel', 'normal'), v => storage.set('botLevel', v));
    // pause / results
    on('#btnPause', () => G.pause());
    on('#btnResume', () => G.resume());
    on('#btnMap', () => G.openMap());
    on('#map-exit button', () => G.closeMap());
    on('#btnPSet', () => this.openSettings());
    on('#btnQuit', () => G.quitToMenu());
    on('#btnCont', () => G.continueAfterDeath());
    on('#btnAgain', () => G.restart());
    on('#btnMenu', () => G.quitToMenu());
    // online
    on('#btnHost', async () => {
      this.netStatus('Bikin room…');
      try { const code = await G.hostOpen(); this.showLobby(code, true); }
      catch (e) { this.netStatus('Gagal bikin room. Cek internet terus coba lagi.', true); }
    });
    on('#btnJoin', async () => {
      const code = $('#codeIn').value.trim().toUpperCase();
      if (code.length !== 5) { this.netStatus('Kodenya 5 huruf ya', true); audio.play('buzz'); return; }
      this.netStatus('Nyambung ke room ' + code + '…');
      try { await G.clientJoin(code); this.showLobby(code, false); }
      catch (e) { this.netStatus('Room nggak ketemu atau internet putus 🫩', true); audio.play('buzz'); G.leaveNet(); G.mode = 'attract'; }
    });
    $('#codeIn').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    on('#btnCopy', () => { navigator.clipboard?.writeText(G.roomCode).then(() => this.toast('Kode disalin!'), () => this.toast('Kode: ' + G.roomCode)); });
    on('#btnStart', () => { if (G.mode === 'hostlobby') G.hostStartGame(); });
    this.seg('#lmMode', 'powerup', v => G.hostSetRule('mode', v));
    this.seg('#lmBots', '4', v => G.hostSetRule('bots', +v));
  },

  seg(sel, val, fn) {
    const el = $(sel);
    const set = v => $$(sel + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === String(v)));
    set(val);
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { set(b.dataset.v); fn(b.dataset.v); }));
    el._set = set;
  },

  // ---------- screens ----------
  showScreen(id) {
    for (const s of SCREENS) $('#' + s).classList.toggle('hidden', s !== id);
    if (id && id !== current) { prevScreen = current; audio.play('swoosh', { volume: 0.35 }); }
    current = id;
  },
  showTitle() {
    this.refreshTitle(); this.showScreen('title'); this.hud(false);
    audio.playMusic('music_title'); audio.duckMusic(false);
  },
  current() { return current; },
  back() {
    if (current === 'lobby') { G.leaveNet(); G.startAttract(); this.showTitle(); return true; }
    if (current === 'settings' && (G.state === 'paused')) { this.showPause(G.pauseText || ''); return true; }
    if (['skins', 'settings', 'howto', 'online'].includes(current)) { this.pendingPlay = null; this.showTitle(); return true; }
    return false;
  },
  hud(on) { $('#hud').classList.toggle('hidden', !on); if (!on) { $('#feed').innerHTML = ''; } },

  // ---------- title ----------
  playerName() { return ($('#nameIn').value || '').trim().slice(0, 14) || 'Kamu'; },
  skin() { return storage.get('skin', 'merah'); },
  owned() { return storage.get('owned', []); },
  coins() { return storage.get('coins', 0); },
  addCoins(n) { storage.set('coins', this.coins() + n); this.refreshCoins(); },
  refreshCoins() { $('#coinVal').textContent = this.coins(); $$('.coinMirror').forEach(e => e.textContent = this.coins()); },
  renderModes() {
    const box = $('#modes'); box.innerHTML = '';
    for (const id of ['klasik', 'powerup', 'waktu']) {
      const b = document.createElement('button'); b.textContent = MODES[id].name; b.dataset.m = id;
      b.classList.toggle('on', storage.get('mode', 'klasik') === id);
      b.addEventListener('click', () => { storage.set('mode', id); $$('#modes button').forEach(x => x.classList.toggle('on', x === b)); this.toast(MODES[id].desc); });
      box.appendChild(b);
    }
  },
  refreshTitle() {
    this.refreshCoins();
    const cv = $('#heroCv'), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(skinPreview(this.skin(), 220), 0, 0);
    const best = storage.get('bestPct', 0), kills = storage.get('totalKills', 0), games = storage.get('games', 0);
    $('#stats').textContent = games ? `Rekor ${fmtP(best)} · ${kills} kill · ${games}x main` : 'Tanpa iklan · bisa offline · bisa main bareng';
    const today = new Date().toDateString();
    $('#btnGift').classList.toggle('done', storage.get('giftDay') === today);
    $('#btnGift').textContent = storage.get('giftDay') === today ? '🎁 Besok lagi' : '🎁 Hadiah';
  },
  cycleSkin(d) {
    const own = this.owned(); const k = own.indexOf(this.skin());
    storage.set('skin', own[(k + d + own.length) % own.length]); this.refreshTitle();
  },
  claimGift() {
    const today = new Date().toDateString();
    if (storage.get('giftDay') === today) { this.toast('Hadiah hari ini udah diambil, besok lagi ya'); return; }
    storage.set('giftDay', today);
    const n = 60 + Math.floor(Math.random() * 3) * 20;
    this.addCoins(n); audio.play('coin'); haptics.success();
    this.toast(`+${n} koin gratis! Tanpa iklan 😎`.replace(' 😎', ''));
    this.refreshTitle();
  },

  // ---------- skins ----------
  openSkins() { this.showScreen('skins'); this.refreshCoins(); this.renderSkins($('.skin-tabs .on')?.dataset.f || 'all'); },
  renderSkins(filter = 'all') {
    const grid = $('#skinGrid'); grid.innerHTML = '';
    const own = this.owned();
    for (const s of SKINS) {
      if (filter === 'own' && !own.includes(s.id)) continue;
      if (filter === 'real' && !s.tex) continue;
      const d = document.createElement('div');
      const has = own.includes(s.id);
      d.className = 'sk' + (has ? '' : ' locked') + (this.skin() === s.id ? ' sel' : '');
      d.appendChild(skinPreview(s.id, 140));
      d.insertAdjacentHTML('beforeend', `<span class="nm">${esc(s.name)}</span>` + (has ? '' : `<span class="pr"><i class="coin-ic"></i>${s.price}</span>`) + (s.tex ? '<span class="tagx">ASLI</span>' : s.special ? '<span class="tagx">SPESIAL</span>' : ''));
      d.addEventListener('click', () => this.pickSkin(s));
      grid.appendChild(d);
    }
  },
  pickSkin(s) {
    const own = this.owned();
    if (!own.includes(s.id)) {
      if (this.coins() < s.price) { audio.play('buzz'); this.toast(`Koin kurang ${s.price - this.coins()} lagi. Main dulu yuk!`); return; }
      storage.set('coins', this.coins() - s.price); own.push(s.id); storage.set('owned', own);
      audio.play('buy'); haptics.success(); this.toast(`${s.name} kebuka!`);
    }
    storage.set('skin', s.id); this.refreshCoins(); this.refreshTitle();
    this.renderSkins($('.skin-tabs .on')?.dataset.f || 'all');
  },

  openSettings() { this.showScreen('settings'); },

  // ---------- online ----------
  netStatus(t, err = false) { const e = $('#netStatus'); e.textContent = t; e.classList.toggle('err', err); },
  showLobby(code, host) {
    $('#roomCode').textContent = code;
    $('#hostSet').classList.toggle('hidden', !host);
    $('#btnStart').classList.toggle('hidden', !host);
    $('#lobbyWait').classList.toggle('hidden', host);
    this.showScreen('lobby');
    if (host) G.hostBroadcastLobby();
  },
  renderLobby(m, host) {
    if (current !== 'lobby') return;
    const list = $('#lobbyList'); list.innerHTML = '';
    for (const p of m.players) {
      const d = document.createElement('div'); d.className = 'lp';
      d.appendChild(skinPreview(p.skin, 76));
      d.insertAdjacentHTML('beforeend', `<span>${esc(p.name)}</span>` + (p.host ? '<span class="host">HOST</span>' : ''));
      list.appendChild(d);
    }
    if (!host && m.set) $('#lobbyWait').textContent = `Nunggu host mulai… (${MODES[m.set.mode]?.name || ''}, ${m.set.bots} bot)`;
  },

  // ---------- pause / results ----------
  showPause(by) { $('#pauseBy').textContent = by || ''; this.showScreen('pause'); },
  showResults(r) {
    $('#rTitle').textContent = r.title;
    $('#rReason').textContent = r.reason || '';
    $('#newBest').classList.toggle('hidden', !r.newBest);
    countUp($('#rPct'), r.pct || 0, v => fmtP(v));
    $('#rKills').textContent = r.kills || 0;
    $('#rTime').textContent = `${Math.floor((r.time || 0) / 60)}:${String(Math.floor((r.time || 0) % 60)).padStart(2, '0')}`;
    $('#rRank').textContent = r.rank ? '#' + r.rank : '—';
    const tb = $('#rTable');
    tb.classList.toggle('hidden', !r.table);
    if (r.table) tb.innerHTML = r.table.map((t, k) => `<div class="rt${(r.myIds || []).includes(t.id) ? ' me' : ''}"><span>${t.n || k + 1}</span><i style="background:${skinOf(t.skin).color}"></i><span class="n">${esc(t.name)}</span><span>${fmtP(t.pct)}</span></div>`).join('');
    $('.rgrid').classList.toggle('hidden', !!r.duo);
    $('#btnCont').classList.toggle('hidden', !r.cont);
    if (r.cont) $('#btnCont').textContent = r.cont;
    $('#btnAgain').classList.toggle('hidden', G.mode === 'client');
    countUp($('#rCoins'), r.coins || 0, v => Math.round(v), () => { if (r.coins) audio.play('coin', { volume: 0.7 }); });
    this.showScreen('results');
  },

  bonusHud(on, t = 0, got = 0, magnet = false) {
    const el = $('#bonusHud'); el.classList.toggle('hidden', !on); document.body.classList.toggle('bonus', on);
    if (!on) return;
    const tt = Math.max(0, t).toFixed(1).replace('.', ','); if (el._t !== tt) { el.querySelector('.bt').textContent = tt; el._t = tt; }
    if (el._g !== got) { el.querySelector('.bc b').textContent = got; el._g = got; el.querySelector('.bc').classList.remove('bump'); void el.offsetWidth; el.querySelector('.bc').classList.add('bump'); }
    el.classList.toggle('mag', magnet); el.classList.toggle('hurry', t < 3);
  },

  // ---------- juice ----------
  toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => e.classList.remove('on'), 2200); },
  banner(text, cls = '') {
    const e = document.createElement('div'); e.className = 'banner ' + cls; e.textContent = text;
    $('#fx').appendChild(e); setTimeout(() => e.remove(), 1350);
  },
  floatText(x, y, text, color = '#fff') {
    const e = document.createElement('div'); e.className = 'ftxt'; e.textContent = text; e.style.color = color;
    e.style.left = x + 'px'; e.style.top = y + 'px';
    $('#fx').appendChild(e); setTimeout(() => e.remove(), 1150);
  },
  feed(html) {
    const f = $('#feed'); const e = document.createElement('div'); e.className = 'fe'; e.innerHTML = html;
    f.prepend(e); while (f.children.length > 4) f.lastChild.remove();
    setTimeout(() => e.remove(), 3400);
  },
  countdown(done) {
    const el = $('#countdown'); el.classList.remove('hidden'); el.classList.add('tick');
    let n = 3;
    const step = () => {
      if (n === 0) { el.innerHTML = '<span>GO!</span>'; audio.play('whoosh'); setTimeout(() => { el.classList.add('hidden'); }, 500); done(); return; }
      el.innerHTML = `<span>${n}</span>`; audio.play('ding', { volume: 0.6 }); haptics.tap(); n--; setTimeout(step, 700);
    };
    step();
  },
};

function countUp(el, to, fmt, done) {
  const t0 = performance.now(), dur = 700;
  const tick = () => { const k = Math.min(1, (performance.now() - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); else done?.(); };
  tick();
}
