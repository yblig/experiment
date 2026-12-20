// Game controller: modes, loop, events → effects/sound/HUD, online host/client glue.
import { CFG, MODES, BOT_NAMES } from './config.js';
import { World, PU } from './sim/world.js';
import { NetHost, NetClient, RemoteWorld, packPlayers, packCells, packFull } from './net/net.js';
import { SKINS, skinOf, hexToRgb } from './render/skins.js';
import { audio } from './lib/audio.js';
import { haptics } from './lib/haptics.js';
import { storage } from './lib/storage.js';
import { ui } from './ui.js';

const $ = s => document.querySelector(s);
const PU_NAME = { [PU.SPEED]: 'NGEBUT!', [PU.SHIELD]: 'PERISAI!', [PU.HEART]: 'NYAWA +1!', [PU.BOMB]: 'BOM CAT!' };
const PU_ICON = { [PU.SPEED]: '⚡', [PU.SHIELD]: '🛡', [PU.HEART]: '❤' };
const fmtT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fmtP = p => (p >= 10 ? p.toFixed(1) : p.toFixed(2)).replace('.', ',') + '%';

export class Game {
  constructor(renderer, input) {
    this.R = renderer; this.input = input;
    this.mode = 'attract'; this.state = 'menu';
    this.world = null; this.locals = []; this.acc = 0; this.last = performance.now();
    this.hudT = 0; this.miniT = 0; this.netT = 0; this.sendT = 0;
    this.killStreak = [{ n: 0, t: 0 }, { n: 0, t: 0 }];
    this.mapView = false;
    this.net = null; this.netEvents = [];
    this.miniCv = $('#mini canvas'); this.miniCtx = this.miniCv.getContext('2d');
    this.miniImg = this.miniCtx.createImageData(160, 160);
    this.startAttract();
    requestAnimationFrame(t => this.frame(t));
  }

  // ---------- helpers ----------
  get isLocalSim() { return this.world instanceof World; }
  botFactory() {
    const used = new Set([...this.world.players.values()].map(p => p.name));
    let name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    for (let k = 0; k < 8 && used.has(name); k++) name = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    const pool = SKINS.filter(s => !s.special);
    return { name, skin: pool[Math.floor(Math.random() * pool.length)].id };
  }
  newWorld(opts) {
    const w = new World({ botLevel: storage.get('botLevel', 'normal'), ...opts });
    w.botFactory = () => this.botFactory();
    return w;
  }
  addBots(n) { for (let i = 0; i < n; i++) { const b = this.botFactory(); this.world.addPlayer({ ...b, isBot: true }); } }
  localPlayer(i = 0) { const L = this.locals[i]; return L ? this.world.players.get(L.pid) : null; }
  isLocalId(id) { return this.locals.some(l => l.pid === id); }
  localIndex(id) { return this.locals.findIndex(l => l.pid === id); }

  // ---------- modes ----------
  startAttract() {
    this.leaveNet();
    this.mode = 'attract'; this.state = 'menu'; this.locals = [];
    this.R.clearAll();
    this.world = this.newWorld({ powerups: true, botLevel: 'normal' });
    this.addBots(11);
    for (let i = 0; i < 60 * 25; i++) this.world.step(CFG.DT); // pre-warm so the arena looks alive
    this.world.takeEvents();
    this.attractId = null; this.attractOrbit = 0;
    this.setSplit(false);
    this.input.enabled = false;
    ui.hud(false);
  }

  startSingle(modeId) {
    const M = MODES[modeId] || MODES.klasik;
    this.leaveNet();
    this.R.clearAll();
    this.mode = 'single'; this.modeId = M.id;
    this.world = this.newWorld({ powerups: M.powerups, timeLimit: M.time });
    const me = this.world.addPlayer({ name: ui.playerName(), skin: ui.skin(), human: true });
    me.killsAtSpawn = 0;
    this.locals = [{ pid: me.id }];
    this.addBots(M.bots);
    this.setSplit(false);
    this.beginPlay();
    ui.banner('AYO!', 'white');
  }

  startDuo() {
    const M = MODES.berdua;
    this.leaveNet(); this.R.clearAll();
    this.mode = 'duo'; this.modeId = 'berdua';
    this.world = this.newWorld({ powerups: true, timeLimit: 180 });
    const s1 = ui.skin();
    const s2 = s1 === 'biru' ? 'merah' : 'biru';
    const a = this.world.addPlayer({ name: ui.playerName() || 'Pemain 1', skin: s1, human: true });
    const b = this.world.addPlayer({ name: 'Pemain 2', skin: s2, human: true });
    a.killsAtSpawn = 0; b.killsAtSpawn = 0;
    this.locals = [{ pid: a.id }, { pid: b.id }];
    this.addBots(M.bots);
    this.setSplit(true);
    this.beginPlay();
    ui.banner('SIAPA MENANG?', 'white');
  }

  beginPlay() {
    this.state = 'play'; this.acc = 0; this.mapView = false;
    this.input.enabled = true; this.input.reset();
    this.killStreak = [{ n: 0, t: 0 }, { n: 0, t: 0 }];
    ui.showScreen(null); ui.hud(true);
    $('#timer').classList.toggle('hidden', !(this.world.opts?.timeLimit || this.netTime));
    $('#mini').classList.toggle('hidden', !storage.get('minimap', true));
    audio.playMusic('music_game'); audio.duckMusic(false);
    audio.play('whoosh');
    this.locals.forEach((l, i) => { const p = this.world.players.get(l.pid); if (p) this.R.placeCamera(i, this.viewFor(p, i), 0, true); });
  }

  setSplit(on) {
    const landscape = innerWidth >= innerHeight;
    document.body.classList.toggle('split', on);
    document.body.classList.toggle('split-h', on && landscape);
    document.body.classList.toggle('split-v', on && !landscape);
    $('#splitline').classList.toggle('hidden', !on);
    if (on) {
      const vps = landscape ? [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] : [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }];
      this.R.setViewports(vps);
      this.input.setZones(vps.map(v => ({ x0: v.x, x1: v.x + v.w, y0: v.y, y1: v.y + v.h })));
      vps.forEach((v, i) => { const el = document.querySelector(`.hud-p[data-p="${i}"]`); el.style.left = `${(v.x + v.w / 2) * 100}%`; el.style.top = `calc(${v.y * 100}% + 10px + ${v.y === 0 ? 'var(--safe-t)' : '0px'})`; });
    } else {
      this.R.setViewports([{ x: 0, y: 0, w: 1, h: 1 }]);
      this.input.setZones([{ x0: 0, x1: 1, y0: 0, y1: 1 }]);
      document.querySelectorAll('.hud-p').forEach(el => { el.style.left = ''; el.style.top = ''; });
    }
  }
  onResize() { if (this.mode === 'duo') this.setSplit(true); }

  // ---------- pause ----------
  pause(byName = null) {
    if (this.state !== 'play') return;
    if (this.mode === 'client') { this.net.send({ t: 'pause', p: true }); return; }
    if (this.mode === 'host') { this.world.paused = true; this.net.broadcast({ t: 'pause', p: true, by: byName || ui.playerName() }); }
    this.state = 'paused';
    if (this.isLocalSim) this.world.paused = true;
    this.input.enabled = false; this.input.reset();
    audio.duckMusic(true);
    ui.showPause(this.mode === 'host' || this.mode === 'client' ? `Dijeda oleh ${byName || ui.playerName()}` : '');
  }
  resume() {
    if (this.mode === 'client') { this.net.send({ t: 'pause', p: false }); return; }
    if (this.state !== 'paused') return;
    this.closeMap();
    ui.showScreen(null);
    const go = () => {
      this.state = 'play'; if (this.world) this.world.paused = false;
      this.input.enabled = true; audio.duckMusic(false);
      if (this.mode === 'host') this.net.broadcast({ t: 'pause', p: false });
    };
    if (this.mode === 'host') this.net.broadcast({ t: 'cd' });
    this.state = 'countdown';
    ui.countdown(go);
  }
  openMap() { this.mapView = true; ui.showScreen(null); ui.hud(false); $('#map-exit').classList.remove('hidden'); }
  closeMap() {
    if (!this.mapView) return; this.mapView = false; $('#map-exit').classList.add('hidden'); ui.hud(true);
    if (this.state === 'paused') ui.showPause(this.pauseText || '');
  }
  quitToMenu() {
    this.recordRoundIfAlive();
    this.closeMap();
    this.startAttract(); ui.showTitle();
  }

  // ---------- results ----------
  lifeStats(p) {
    const kills = p.kills - (p.killsAtSpawn || 0);
    const time = Math.max(0, (p.deadAt || this.world.time) - p.lifeStart);
    const pct = p.bestPct;
    const coins = Math.max(1, Math.round(pct * 2 + kills * 5 + time / 10));
    return { kills, time, pct, coins };
  }
  bank(st) {
    const best = storage.get('bestPct', 0);
    const newBest = st.pct > best + 0.001;
    if (newBest) storage.set('bestPct', st.pct);
    storage.set('totalKills', storage.get('totalKills', 0) + st.kills);
    storage.set('games', storage.get('games', 0) + 1);
    ui.addCoins(st.coins);
    return newBest;
  }
  recordRoundIfAlive() {
    if (this.mode !== 'single' && this.mode !== 'duo' && this.mode !== 'host' && this.mode !== 'client') return;
    if (this.mode === 'client') return;
    const p = this.localPlayer(0);
    if (p && p.alive && this.world.time - p.lifeStart > 5) this.bank(this.lifeStats(p));
  }

  onLocalDeath(i, ev) {
    const p = this.localPlayer(i);
    if (!p) return;
    audio.play('die', { volume: 0.9 }); haptics.heavy();
    this.R.addShake(1.4, this.locals.length > 1 ? i : -1);
    const killer = ev.by ? (this.world.players.get(ev.by)?.name || '?') : null;
    const why = ev.cause === 'sendiri' ? 'Nabrak jejak sendiri 😭' : ev.cause === 'habis' ? `Wilayahmu dihabisin ${killer}` : ev.cause === 'tabrakan' ? `Tabrakan sama ${killer}` : `Jejakmu dipotong ${killer}`;
    if (this.mode === 'duo' || this.world.opts?.timeLimit || (this.mode === 'client' && this.netTime)) {
      ui.banner(this.locals.length > 1 ? `${p.name} KALAH!` : 'KALAH!', 'pink');
      if (this.isLocalSim) { const st = this.lifeStats(p); this.bank(st); }
      p._respawnAt = performance.now() + 2600;
      return;
    }
    if (this.mode === 'client') {
      this.state = 'dead'; this.input.enabled = false;
      const kills = Math.max(0, (p.kills || 0) - (this.cKills0 || 0)), time = (performance.now() - (this.cLife0 || performance.now())) / 1000;
      const st = { pct: this.cBest || 0, kills, time, coins: Math.max(1, Math.round((this.cBest || 0) * 2 + kills * 5 + time / 10)) };
      const newBest = this.bank(st);
      setTimeout(() => { if (this.state === 'dead') { audio.duckMusic(true); ui.showResults({ title: 'Yah, kalah!', reason: why, ...st, rank: 0, newBest, cont: 'Hidup Lagi', online: true }); } }, 1100);
      return;
    }
    this.state = 'dead'; this.input.enabled = false;
    const st = this.lifeStats(p);
    st.rank = p.rankAtDeath || 0;
    const newBest = this.bank(st);
    setTimeout(() => {
      if (this.state !== 'dead') return;
      audio.duckMusic(true);
      ui.showResults({ title: 'Yah, kalah!', reason: why, ...st, newBest, cont: 'Lanjut Main', online: this.mode === 'host' });
      if (newBest) audio.play('newbest');
    }, 1200);
  }

  continueAfterDeath() {
    if (this.mode === 'client') { this.net.send({ t: 'respawn' }); ui.showScreen(null); this.state = 'play'; this.input.enabled = true; audio.duckMusic(false); return; }
    const p = this.localPlayer(0); if (!p) return;
    this.world.spawn(p); p.killsAtSpawn = p.kills;
    this.state = 'play'; this.input.enabled = true; this.input.reset();
    ui.showScreen(null); audio.duckMusic(false); audio.play('whoosh');
    if (this.mode === 'host') this.metaDirty = true;
  }

  endRound(ev) {
    if (this.state === 'results') return;
    this.state = 'results'; this.input.enabled = false; this.input.reset();
    const rank = this.isLocalSim ? this.world.ranking() : [...this.world.players.values()].filter(p => p.alive).sort((a, b) => b.pct - a.pct);
    const mineIds = this.locals.map(l => l.pid);
    const table = rank.slice(0, 6).map((r, k) => ({ id: r.id, name: r.name, skin: r.skin, pct: r.pct, n: k + 1 }));
    rank.forEach((r, k) => { if (k >= 6 && mineIds.includes(r.id)) table.push({ id: r.id, name: r.name, skin: r.skin, pct: r.pct, n: k + 1 }); });
    let title = 'Waktu Habis!';
    const me = this.localPlayer(0);
    if (ev?.t === 'win') title = this.isLocalId(ev.id) ? 'MENANG 100%!' : 'Ada yang menang!';
    if (this.mode === 'duo') {
      const a = this.localPlayer(0), b = this.localPlayer(1);
      const pa = this.world.pct(a.id), pb = this.world.pct(b.id);
      title = pa === pb ? 'SERI!' : `${pa > pb ? a.name : b.name} MENANG!`;
    } else if (table[0] && me && table[0].id === me.id) title = 'KAMU JUARA! 🏆';
    let st = { pct: 0, kills: 0, time: 0, coins: 0 }, newBest = false;
    if (me && this.isLocalSim) { st = this.lifeStats(me); if (me.alive) newBest = this.bank(st); }
    else if (this.mode === 'client') {
      const cm = this.world.players.get(this.locals[0]?.pid);
      const kills = Math.max(0, (cm?.kills || 0) - (this.cKills0 || 0)), time = (performance.now() - (this.cLife0 || performance.now())) / 1000;
      st = { pct: this.cBest || 0, kills, time, coins: Math.max(1, Math.round((this.cBest || 0) * 2 + kills * 5 + time / 10)) };
      if (cm?.alive) newBest = this.bank(st);
    }
    const myRank = me ? rank.findIndex(t => t.id === me.id) + 1 : 0;
    audio.play('victory'); haptics.success(); audio.duckMusic(true);
    ui.showResults({ title, reason: '', ...st, rank: myRank, newBest, table, myIds: mineIds, cont: null, online: this.mode === 'host' || this.mode === 'client', duo: this.mode === 'duo' });
    if (this.mode === 'host') this.net.broadcast({ t: 'end', title: ev?.t === 'win' ? 'Ada yang menang!' : 'Waktu Habis!' });
  }

  restart() {
    if (this.mode === 'duo') this.startDuo();
    else if (this.mode === 'host') this.hostStartGame();
    else if (this.mode === 'client') { ui.toast('Nunggu host mulai lagi…'); }
    else this.startSingle(this.modeId || 'klasik');
  }

  // ---------- bonus round (after eating the whole map) ----------
  startBonus(pid) {
    const w = this.world, me = w.players.get(pid);
    if (!me) return this.endRound({ t: 'win', id: pid });
    this.state = 'bonus';
    for (let i = 0; i < w.terr.length; i++) { if (w.trail[i]) w.setTrail(i, 0); if (w.mask[i]) w.setTerr(i, pid); }
    for (const p of [...w.players.values()]) if (p.id !== pid) w.players.delete(p.id);
    me.trailCells = []; me.out = false; me.bestPct = 100; me.protect = 0; me.shield = 0; me.fast = 0; me.target = me.ang;
    w.powerups = [];
    const lim = CFG.R - 4, TAU = Math.PI * 2;
    const ok = (x, y) => Math.hypot(x - CFG.CX, y - CFG.CY) < lim;
    const coins = [], orbs = [];
    // centre the coin field a bit toward the arena middle so it isn't cut by the wall
    const dc = Math.hypot(me.x - CFG.CX, me.y - CFG.CY), pull = Math.max(0, Math.min(35, dc - (CFG.R - 65)));
    const ccx = me.x + (CFG.CX - me.x) / (dc || 1) * pull, ccy = me.y + (CFG.CY - me.y) / (dc || 1) * pull;
    for (let k = 0; k < 470; k++) { const a = Math.random() * TAU, d = 4 + Math.sqrt(Math.random()) * 58; const x = ccx + Math.cos(a) * d, y = ccy + Math.sin(a) * d; if (ok(x, y)) coins.push({ x, y }); }
    for (let L = 0; L < 12; L++) {
      const a = Math.random() * TAU, d = 7 + Math.random() * 42, dir = Math.random() * TAU;
      for (let j = 0; j < 12; j++) { const x = ccx + Math.cos(a) * d + Math.cos(dir) * j * 2.3, y = ccy + Math.sin(a) * d + Math.sin(dir) * j * 2.3; if (ok(x, y)) coins.push({ x, y }); }
    }
    let id = 9000;
    const orb = (type, n, d0, d1) => { for (let k = 0; k < n; k++) for (let t = 0; t < 20; t++) { const a = Math.random() * TAU, d = d0 + Math.random() * (d1 - d0); const x = ccx + Math.cos(a) * d, y = ccy + Math.sin(a) * d; if (ok(x, y)) { orbs.push({ id: id++, type, x, y }); break; } } };
    orb(5, 4, 8, 40); orb(6, 6, 9, 46);
    this.bonus = { t: CFG.BONUS_T, coins, orbs, got: 0, magnet: 0, pid, streak: 0, last: 0 };
    this.R.setBonus(1);
    this.R.burst(me.x, me.y, '#ffc21a', 60, 1.4); this.R.ring(me.x, me.y, '#ffc21a', 18); this.R.addShake(1);
    ui.bonusHud(true, CFG.BONUS_T, 0);
    ui.banner('100%! WAKTU BONUS!', '');
    audio.play('victory'); audio.play('wow'); haptics.success();
    this.input.enabled = true; this.input.reset();
  }

  updateBonus(dt) {
    const b = this.bonus, me = this.world.players.get(b.pid);
    if (!b || !me) return;
    b.t -= dt; b.magnet = Math.max(0, b.magnet - dt);
    const a = this.input.angle(0, false); if (a != null) me.target = a;
    if (me.target != null) { let d = me.target - me.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; const m = CFG.TURN * 1.3 * dt; me.ang += Math.abs(d) <= m ? d : Math.sign(d) * m; }
    me.px = me.x; me.py = me.y;
    let nx = me.x + Math.cos(me.ang) * CFG.BONUS_SPEED * dt, ny = me.y + Math.sin(me.ang) * CFG.BONUS_SPEED * dt;
    const dx = nx - CFG.CX, dy = ny - CFG.CY, dd = Math.hypot(dx, dy), lim = CFG.R - 1.4;
    if (dd > lim) { nx = CFG.CX + dx / dd * lim; ny = CFG.CY + dy / dd * lim; }
    me.x = nx; me.y = ny; me.edge = 0;
    const now = performance.now();
    for (let k = b.coins.length - 1; k >= 0; k--) {
      const c = b.coins[k]; const d = Math.hypot(c.x - me.x, c.y - me.y);
      if (c.fly) { const f = Math.min(1, dt * 10); c.x += (me.x - c.x) * f; c.y += (me.y - c.y) * f; }
      else if (b.magnet > 0 && d < 26) c.fly = true;
      if (d < (c.fly ? 1.6 : 3)) {
        b.coins.splice(k, 1); b.got++;
        b.streak = now - b.last < 400 ? b.streak + 1 : 0; b.last = now;
        audio.play('coin', { volume: 0.4, rate: 1 + Math.min(0.7, b.streak * 0.03), throttleMs: 40 });
        this.R.spark(c.x, c.y, 0xffd23a);
      }
    }
    for (let k = b.orbs.length - 1; k >= 0; k--) {
      const o = b.orbs[k];
      if (Math.hypot(o.x - me.x, o.y - me.y) > 3.2) continue;
      b.orbs.splice(k, 1);
      if (o.type === 5) { b.magnet = 2.5; ui.banner('MAGNET!', 'white small'); audio.play('powerup'); this.R.ring(me.x, me.y, '#e8284a', 22); haptics.medium(); }
      else { b.t += 2; const s = this.R.worldToScreen(me.x, me.y, 3); ui.floatText(s.x, s.y, '+2 detik', '#7dffb8'); audio.play('ding'); this.R.ring(me.x, me.y, '#12b86a', 10); haptics.light(); }
    }
    ui.bonusHud(true, b.t, b.got, b.magnet > 0);
    if (b.t <= 0) this.endBonus();
  }

  endBonus() {
    const b = this.bonus, me = this.world.players.get(b.pid);
    this.state = 'results'; this.input.enabled = false; this.input.reset();
    this.R.setBonus(0); ui.bonusHud(false);
    const st = this.lifeStats(me); st.pct = 100; st.coins += b.got;
    const newBest = this.bank(st);
    audio.play('victory'); audio.duckMusic(true); haptics.success();
    ui.showResults({ title: 'MENANG 100%! 🏆', reason: `Waktu bonus: kamu ngumpulin ${b.got} koin`, ...st, rank: 1, newBest, cont: null });
  }

  // ---------- camera ----------
  viewFor(p, i) {
    const pct = this.isLocalSim ? this.world.pct(p.id) : (p.pct || 0);
    const split = this.locals.length > 1;
    const zoom = this.state === 'bonus' ? 46 : (split ? 30 : 36) + Math.min(28, Math.sqrt(pct) * 7);
    return { x: p.rx ?? p.x, y: p.ry ?? p.y, ang: p.ang, zoom, lead: 3, elev: 62 };
  }

  // ---------- loop ----------
  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const w = this.world; if (!w) return;
    let interp = 1;
    if (this.isLocalSim) {
      const running = this.state === 'play' || this.state === 'dead' || this.mode === 'attract' || (this.mode === 'host' && this.state !== 'paused' && this.state !== 'countdown' && !w.paused);
      if (running && !w.paused) {
        this.acc += dt;
        let steps = 0;
        while (this.acc >= CFG.DT && steps < 5) {
          this.applyInputs();
          w.step(CFG.DT); steps++;
          this.acc -= CFG.DT;
          const evs = w.takeEvents();
          if (evs.length) { this.handleEvents(evs); if (this.mode === 'host') this.netEvents.push(...evs.filter(e => e.t !== 'wall')); }
        }
        if (steps === 5) this.acc = 0;
        interp = this.acc / CFG.DT;
        this.autoRespawn();
      }
      if (this.mode === 'host') this.hostTick(dt);
    } else if (this.mode === 'client') {
      this.clientTick(dt, now);
    }
    if (this.state === 'bonus') this.updateBonus(dt);

    // render data
    const list = this.isLocalSim ? [...w.players.values()] : w.view(now, dt);
    if (this.isLocalSim) for (const p of list) { p.rx = p.px + (p.x - p.px) * interp; p.ry = p.py + (p.y - p.py) * interp; }
    this.R.syncGrid(w);
    this.R.syncPalette(list);
    this.R.updatePlayers(list, dt, interp);
    this.R.updatePowerups(this.state === 'bonus' ? this.bonus.orbs : (w.powerups || []));
    this.R.setCoins(this.state === 'bonus' ? this.bonus.coins : null);
    for (let i = 0; i < 2; i++) {
      const L = this.locals[i]; const p = L && (this.isLocalSim ? w.players.get(L.pid) : list.find(q => q.id === L.pid));
      this.R.setGlow(i, p ? (p.rx ?? p.x) : 0, p ? (p.ry ?? p.y) : 0, p && p.alive && this.mode !== 'attract' ? (p.edge || 0) : 0);
    }

    // cameras
    if (this.mapView) {
      this.R.placeCamera(0, { x: CFG.CX, y: CFG.CY + 18, zoom: CFG.R * 2 + 24, elev: 74 }, dt);
    } else if (this.mode === 'attract') {
      let t = this.attractId != null ? w.players.get(this.attractId) : null;
      if (!t || !t.alive) { const alive = [...w.players.values()].filter(p => p.alive).sort((a, b) => w.area[b.id] - w.area[a.id]); t = alive[0]; this.attractId = t?.id; }
      this.attractOrbit += dt * 0.05;
      if (t) this.R.placeCamera(0, { x: t.rx ?? t.x, y: t.ry ?? t.y, zoom: 62, elev: 58, orbit: Math.sin(this.attractOrbit) * 0.5 }, dt);
    } else {
      this.locals.forEach((l, i) => {
        const p = this.isLocalSim ? w.players.get(l.pid) : list.find(q => q.id === l.pid);
        if (!p) return;
        if (p.alive) { this.lastView = this.lastView || []; this.lastView[i] = this.viewFor(p, i); }
        const v = this.lastView?.[i]; if (v) this.R.placeCamera(i, p.alive ? v : { ...v, zoom: v.zoom + 8 }, dt);
      });
    }
    this.R.render(dt);
    this.R.updateLabels(this.mode === 'attract' || this.mapView ? list.filter(() => false) : list, this.locals.map(l => l.pid));

    // HUD
    if (this.mode !== 'attract') {
      this.updateHudBars(list);
      this.hudT -= dt; if (this.hudT <= 0) { this.hudT = 0.25; this.updateBoard(list); }
      this.miniT -= dt; if (this.miniT <= 0 && storage.get('minimap', true) && this.locals.length < 2) { this.miniT = 0.33; this.drawMini(list); }
    }
  }

  applyInputs() {
    if (this.state !== 'play') return;
    const split = this.locals.length > 1;
    this.locals.forEach((l, i) => {
      const p = this.world.players.get(l.pid); if (!p || !p.alive) return;
      const a = this.input.angle(i, split); if (a != null) p.target = a;
    });
  }

  autoRespawn() {
    const now = performance.now();
    for (const l of this.locals) {
      const p = this.world.players.get(l.pid);
      if (p && !p.alive && p._respawnAt && now > p._respawnAt && !this.world.ended) { p._respawnAt = 0; this.world.spawn(p); p.killsAtSpawn = p.kills; if (this.mode === 'host') this.metaDirty = true; }
    }
    if (this.mode === 'host' && this.world.opts.timeLimit) {
      for (const p of this.world.players.values()) if (p.human && p.owner && !p.alive && this.world.time - p.deadAt > 2.6 && !this.world.ended) { this.world.spawn(p); this.metaDirty = true; }
    }
  }

  // ---------- events ----------
  handleEvents(evs) {
    const w = this.world;
    for (const e of evs) {
      if (e.t === 'cap') {
        const p = w.players.get(e.id); const col = p ? skinOf(p.skin).color : '#fff';
        const li = this.localIndex(e.id);
        this.R.burst(e.x, e.y, col, Math.min(40, 8 + Math.round(e.pct * 10)), 0.8);
        if (li >= 0) {
          this.R.squash(e.id);
          const s = this.R.worldToScreen(e.x, e.y, 3, li);
          ui.floatText(s.x, s.y, '+' + fmtP(e.pct), e.pct > 2 || e.steal ? '#ffc83d' : '#fff');
          if (e.steal) { audio.play('confetti'); this.R.ring(e.x, e.y, col, 12); setTimeout(() => ui.banner('WILAYAHNYA JADI PUNYAMU!', 'white small'), 650); }
          else if (e.bomb) audio.play('splash');
          else if (e.pct > 2.5) { audio.play('confetti'); audio.play('wow', { volume: 0.8 }); ui.banner('WOW!', ''); this.R.ring(e.x, e.y, col, 14); }
          else if (e.pct > 0.6) { audio.play('confetti', { volume: 0.7 }); }
          else audio.playVaried('bubble', { volume: 0.8 });
          haptics.light();
        }
      } else if (e.t === 'kill') {
        const col = skinOf(e.skin).color;
        this.R.burst(e.x, e.y, col, 46, 1.25); this.R.ring(e.x, e.y, col, 10);
        const vi = this.localIndex(e.id), ki = this.localIndex(e.by);
        const victim = w.players.get(e.id), killer = e.by ? w.players.get(e.by) : null;
        if (victim && this.isLocalSim) victim.rankAtDeath = w.rankOf(victim.id);
        if (ki >= 0 && vi !== ki) {
          const ks = this.killStreak[ki]; const t = performance.now();
          ks.n = t - ks.t < 4000 ? ks.n + 1 : 1; ks.t = t;
          const txt = ks.n >= 4 ? 'MANIAK!' : ks.n === 3 ? 'TRIPLE KILL!' : ks.n === 2 ? 'DOUBLE KILL!' : (e.cause === 'habis' ? 'HABIS!' : 'POTONG!');
          ui.banner(txt, ks.n >= 2 ? 'pink' : '');
          audio.play('kill'); haptics.medium(); this.R.addShake(0.7, this.locals.length > 1 ? ki : -1);
        } else if (vi < 0) {
          // others: muffled boom if near a local camera
          const near = this.locals.some(l => { const q = w.players.get(l.pid); return q && Math.hypot(q.x - e.x, q.y - e.y) < 45; });
          if (near) audio.play('boom', { volume: 0.35 });
        }
        if (vi >= 0) this.onLocalDeath(vi, e);
        if (victim && (victim.human || killer?.human || vi >= 0 || ki >= 0)) {
          const kn = killer ? killer.name : null;
          ui.feed(e.cause === 'sendiri' ? `<b>${esc(victim.name)}</b> nabrak jejak sendiri` : `<b>${esc(kn || '?')}</b> ${e.cause === 'habis' ? 'ngabisin' : 'motong'} <b>${esc(victim.name)}</b>`);
        }
      } else if (e.t === 'pu') {
        const li = this.localIndex(e.id);
        if (li >= 0) { audio.play(e.type === PU.BOMB ? 'splash' : 'powerup'); ui.banner(PU_NAME[e.type], 'white small'); haptics.medium(); }
        this.R.ring(e.x, e.y, ['#fff', '#ffc21a', '#2f8cff', '#ff2e63', '#8a3dff'][e.type], 6);
      } else if (e.t === 'revive') {
        if (this.localIndex(e.id) >= 0) { ui.banner('HIDUP LAGI!', 'pink'); audio.play('newbest'); haptics.success(); }
        this.R.ring(e.x, e.y, '#ff2e63', 8);
      } else if (e.t === 'wall') {
        if (this.localIndex(e.id) >= 0) audio.play('boing', { volume: 0.5, throttleMs: 500 });
      } else if (e.t === 'timeup' || e.t === 'win') {
        if (e.t === 'win' && this.mode === 'single' && this.isLocalId(e.id)) this.startBonus(e.id);
        else if (this.mode !== 'attract') this.endRound(e);
        else this.startAttract();
      } else if (e.t === 'join' || e.t === 'spawn') {
        this.metaDirty = true;
      }
    }
  }

  // ---------- HUD ----------
  updateHudBars(list) {
    const w = this.world;
    this.locals.forEach((l, i) => {
      const el = document.querySelector(`.hud-p[data-p="${i}"]`);
      const p = this.isLocalSim ? w.players.get(l.pid) : list.find(q => q.id === l.pid);
      if (!p) return;
      const pct = this.isLocalSim ? w.pct(p.id) : (p.pct || 0);
      const best = this.isLocalSim ? p.bestPct : Math.max(p.bestPct || 0, pct);
      const target = pct < 5 ? 5 : pct < 10 ? 10 : pct < 25 ? 25 : pct < 50 ? 50 : 100;
      const k = el._k || (el._k = { fill: el.querySelector('.fill'), best: el.querySelector('.best'), pct: el.querySelector('.pct'), rank: el.querySelector('.rank'), kills: el.querySelector('.kills'), pus: el.querySelector('.pus') });
      k.fill.style.width = `${Math.min(100, pct / target * 100)}%`;
      k.best.style.left = `${Math.min(99, best / target * 100)}%`;
      const t = this.locals.length > 1 ? `${p.name} · ${fmtP(pct)}` : fmtP(pct) + `  /  ${target}%`;
      if (k.pct._t !== t) { k.pct.textContent = t; k.pct._t = t; }
      const pus = [p.edge > 0.3 ? '💨' : '', p.fast > 0 ? `⚡${Math.ceil(p.fast)}` : '', p.shield > 0 ? `🛡${Math.ceil(p.shield)}` : '', p.hearts > 0 ? '❤' : ''].join(' ');
      if (k.pus._t !== pus) { k.pus.textContent = pus; k.pus._t = pus; }
      const kills = `⚔ ${p.kills || 0}`; if (k.kills._t !== kills) { k.kills.textContent = kills; k.kills._t = kills; }
    });
    const tl = this.isLocalSim ? w.opts.timeLimit : this.netTime;
    if (tl) {
      const left = Math.max(0, tl - w.time); const el = $('#timer');
      const t = fmtT(left); if (el._t !== t) { el.textContent = t; el._t = t; el.classList.toggle('hurry', left < 15); if (left < 10 && left > 0) audio.play('ding', { volume: 0.4, throttleMs: 900 }); }
    }
  }

  updateBoard(list) {
    const w = this.world;
    const rank = this.isLocalSim ? w.ranking() : list.filter(p => p.alive).map(p => ({ id: p.id, name: p.name, skin: p.skin, pct: p.pct || 0 })).sort((a, b) => b.pct - a.pct);
    const mine = this.locals.map(l => l.pid);
    let html = '';
    rank.slice(0, 5).forEach((r, k) => { html += row(k + 1, r, mine.includes(r.id)); });
    mine.forEach(id => { const k = rank.findIndex(r => r.id === id); if (k >= 5) html += `<div class="br sep"></div>` + row(k + 1, rank[k], true); });
    if (this._board !== html) { $('#board').innerHTML = html; this._board = html; }
    this.locals.forEach((l, i) => {
      const k = rank.findIndex(r => r.id === l.pid); const el = document.querySelector(`.hud-p[data-p="${i}"] .rank`);
      const t = k >= 0 ? `#${k + 1} dari ${rank.length}` : '—'; if (el._t !== t) { el.textContent = t; el._t = t; }
    });
    function row(n, r, me) { return `<div class="br${me ? ' me' : ''}"><span>${n}</span><i style="background:${skinOf(r.skin).color}"></i><span class="n">${esc(me ? (mine.length > 1 ? r.name : 'Kamu') : r.name)}</span><span>${fmtP(r.pct)}</span></div>`; }
  }

  drawMini(list) {
    const w = this.world, img = this.miniImg, d = img.data, N = CFG.N;
    const cols = new Map();
    for (const p of list) cols.set(p.id, hexToRgb(skinOf(p.skin).color));
    const R2 = (CFG.R / 2) ** 2, c = CFG.CX / 2;
    for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
      const o = (y * 160 + x) * 4;
      const dx = x + 0.5 - c, dy = y + 0.5 - c;
      if (dx * dx + dy * dy > R2) { d[o + 3] = 0; continue; }
      const i = (y * 2) * N + x * 2;
      const t = w.terr[i], tr = w.trail[i];
      if (t) { const cc = cols.get(t) || [200, 200, 200]; d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; }
      else if (tr) { const cc = cols.get(tr) || [200, 200, 200]; d[o] = (cc[0] + 255) >> 1; d[o + 1] = (cc[1] + 255) >> 1; d[o + 2] = (cc[2] + 255) >> 1; }
      else { d[o] = 236; d[o + 1] = 241; d[o + 2] = 250; }
      d[o + 3] = 255;
    }
    const ctx = this.miniCtx;
    ctx.putImageData(img, 0, 0);
    const mine = this.locals.map(l => l.pid);
    for (const p of list) {
      if (!p.alive) continue;
      const me = mine.includes(p.id);
      ctx.beginPath(); ctx.arc((p.rx ?? p.x) / 2, (p.ry ?? p.y) / 2, me ? 5 : 3, 0, 7);
      ctx.fillStyle = me ? '#fff' : '#1b2a6b'; ctx.fill();
      if (me) { ctx.lineWidth = 2.5; ctx.strokeStyle = '#1b2a6b'; ctx.stroke(); }
    }
    for (const u of w.powerups || []) { ctx.fillStyle = ['#fff', '#ffc21a', '#2f8cff', '#ff2e63', '#8a3dff'][u.type]; ctx.fillRect(u.x / 2 - 2, u.y / 2 - 2, 4, 4); }
  }

  // ---------- online: host ----------
  async hostOpen() {
    this.leaveNet();
    this.mode = 'hostlobby';
    this.lobby = [{ key: 'host', name: ui.playerName(), skin: ui.skin(), host: true }];
    this.roomSet = { mode: 'powerup', bots: 4 };
    const net = this.net = new NetHost({
      onData: (key, m) => this.hostOnData(key, m),
      onLeave: key => this.hostOnLeave(key),
      onError: e => console.warn('net', e),
    });
    const code = await net.open();
    this.roomCode = code;
    return code;
  }
  hostLobbyMsg() { return { t: 'lobby', players: this.lobby.map(p => ({ name: p.name, skin: p.skin, host: !!p.host })), set: this.roomSet }; }
  hostBroadcastLobby() { this.net.broadcast(this.hostLobbyMsg()); ui.renderLobby(this.hostLobbyMsg(), true); }
  hostOnData(key, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      const name = String(m.name || 'Teman').slice(0, 14), skin = SKINS.some(s => s.id === m.skin) ? m.skin : 'merah';
      if (!this.lobby.some(p => p.key === key)) {
        if (this.lobby.length >= 10) { this.net.kick(key); return; }
        this.lobby.push({ key, name, skin });
      }
      ui.toast(`${name} gabung!`); audio.play('ding');
      if (this.mode === 'host') { this.hostAddRemote(key); }
      else this.hostBroadcastLobby();
    } else if (m.t === 'in') {
      const pid = this.keyToPid?.get(key); const p = pid && this.world?.players?.get(pid);
      if (p && p.alive && typeof m.a === 'number' && isFinite(m.a)) p.target = m.a;
    } else if (m.t === 'pause') {
      const who = this.lobby.find(p => p.key === key)?.name || 'Teman';
      if (m.p && this.state === 'play') this.pause(who);
      else if (!m.p && this.state === 'paused') this.resume();
    } else if (m.t === 'respawn') {
      const pid = this.keyToPid?.get(key); const p = pid && this.world?.players?.get(pid);
      if (p && !p.alive && !this.world.ended) { this.world.spawn(p); this.metaDirty = true; }
    } else if (m.t === 'bye') this.hostOnLeave(key);
  }
  hostOnLeave(key) {
    const k = this.lobby.findIndex(p => p.key === key); if (k < 0) return;
    const [p] = this.lobby.splice(k, 1);
    ui.toast(`${p.name} keluar`);
    if (this.mode === 'host') { const pid = this.keyToPid.get(key); if (pid) { this.world.removePlayer(pid); this.keyToPid.delete(key); this.metaDirty = true; } }
    else this.hostBroadcastLobby();
  }
  hostSetRule(k, v) { this.roomSet[k] = v; this.hostBroadcastLobby(); }
  hostStartGame() {
    const M = MODES[this.roomSet.mode] || MODES.powerup;
    this.R.clearAll();
    this.mode = 'host'; this.modeId = M.id;
    this.world = this.newWorld({ powerups: M.powerups, timeLimit: M.time, trackDirty: true });
    this.keyToPid = new Map();
    const me = this.world.addPlayer({ name: ui.playerName(), skin: ui.skin(), human: true }); me.killsAtSpawn = 0;
    this.locals = [{ pid: me.id }];
    for (const l of this.lobby) if (!l.host) this.hostAddRemote(l.key, true);
    this.addBots(+this.roomSet.bots || 0);
    this.setSplit(false);
    this.world.takeDirty(); this.netEvents = [];
    for (const l of this.lobby) if (!l.host) this.hostSendStart(l.key);
    this.beginPlay();
    ui.banner('AYO!', 'white');
  }
  hostAddRemote(key, silent = false) {
    const l = this.lobby.find(p => p.key === key); if (!l || this.keyToPid.has(key)) return;
    const p = this.world.addPlayer({ name: l.name, skin: l.skin, human: true, owner: key });
    this.keyToPid.set(key, p.id);
    this.metaDirty = true;
    if (!silent) this.hostSendStart(key);
  }
  metaList() { return [...this.world.players.values()].map(p => [p.id, p.name, p.skin, p.human ? 1 : 0]); }
  hostSendStart(key) {
    const w = this.world;
    this.net.send(key, { t: 'start', you: this.keyToPid.get(key), meta: this.metaList(), G: packFull(w.terr, w.trail), full: true,
      P: packPlayers(w), tm: w.time, time: w.opts.timeLimit || 0, U: w.powerups.map(u => [u.id, u.type, u.x, u.y]), paused: w.paused });
  }
  hostTick(dt) {
    if (!this.net) return;
    this.netT -= dt;
    if (this.netT > 0) return;
    this.netT = 1 / CFG.NET_HZ;
    const w = this.world;
    if (this.metaDirty) { this.metaDirty = false; this.net.broadcast({ t: 'meta', meta: this.metaList() }); }
    const dirty = w.takeDirty(); dirty.sort((a, b) => a - b);
    const ev = this.netEvents; this.netEvents = [];
    this.net.broadcast({ t: 's', tm: w.time, P: packPlayers(w), G: dirty.length ? packCells(w.terr, w.trail, dirty) : null, U: w.powerups.map(u => [u.id, u.type, u.x, u.y]), E: ev });
  }

  // ---------- online: client ----------
  async clientJoin(code) {
    this.leaveNet();
    this.mode = 'clientlobby';
    const net = this.net = new NetClient({ onData: m => this.clientOnData(m), onClose: () => this.netGone('Koneksi ke host putus'), onError: e => console.warn('net', e) });
    await net.join(code);
    net.send({ t: 'hello', name: ui.playerName(), skin: ui.skin(), v: 1 });
    this.roomCode = code.toUpperCase();
  }
  clientOnData(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'lobby') { if (this.mode === 'clientlobby') ui.renderLobby(m, false); }
    else if (m.t === 'start') {
      this.R.clearAll();
      this.mode = 'client';
      const rw = this.world = new RemoteWorld(CFG.N);
      for (const [id, name, skin, human] of m.meta) rw.meta.set(id, { name, skin, human: !!human });
      rw.applySnap(m, performance.now());
      this.netTime = m.time || 0;
      this.locals = [{ pid: m.you }];
      this.setSplit(false);
      this.beginPlay();
      this.clientDead = false;
      if (m.paused) { this.state = 'play'; this.pause_remote(true, ''); }
    } else if (m.t === 'meta') {
      if (!(this.world instanceof RemoteWorld)) return;
      for (const [id, name, skin, human] of m.meta) this.world.meta.set(id, { name, skin, human: !!human });
    } else if (m.t === 's') {
      if (!(this.world instanceof RemoteWorld)) return;
      this.world.applySnap(m, performance.now());
      if (m.E && m.E.length) this.clientEvents(m.E);
      const me = this.world.players.get(this.locals[0]?.pid);
      if (me) {
        if (me.alive && !this.cAlive) { this.cBest = 0; this.cKills0 = me.kills || 0; this.cLife0 = performance.now(); }
        this.cAlive = me.alive;
        if (me.alive) this.cBest = Math.max(this.cBest || 0, me.pct || 0);
      }
      if (me && me.alive && this.state === 'dead') { this.state = 'play'; this.input.enabled = true; ui.showScreen(null); audio.duckMusic(false); }
    } else if (m.t === 'pause') this.pause_remote(m.p, m.by);
    else if (m.t === 'cd') { ui.showScreen(null); this.state = 'countdown'; ui.countdown(() => {}); }
    else if (m.t === 'end') this.endRound({ t: 'timeup' });
    else if (m.t === 'kick') this.netGone('Room penuh');
    else if (m.t === 'bye') this.netGone('Host keluar dari room');
  }
  clientEvents(evs) {
    // mirror the host's events (names/skins come from meta)
    const w = this.world;
    const fake = { players: new Map([...w.players.values()].map(p => [p.id, { ...p, x: p.sx, y: p.sy }])) };
    const saved = this.world; this.world = Object.assign(Object.create(saved), { players: fake.players });
    try { this.handleEvents(evs.map(e => e.t === 'kill' && this.isLocalId(e.id) ? e : e)); } finally { this.world = saved; }
  }
  pause_remote(p, by) {
    if (p) { this.state = 'paused'; this.world.paused = true; this.input.enabled = false; audio.duckMusic(true); this.pauseText = `Dijeda oleh ${by || 'teman'}`; ui.showPause(this.pauseText); }
    else { this.world.paused = false; if (this.state === 'paused' || this.state === 'countdown') { this.state = 'play'; this.input.enabled = true; ui.showScreen(null); audio.duckMusic(false); } }
  }
  clientTick(dt, now) {
    this.sendT -= dt;
    if (this.sendT <= 0 && this.state === 'play') {
      this.sendT = 1 / CFG.NET_HZ;
      const a = this.input.angle(0, false);
      if (a != null && a !== this.lastSent) { this.net.send({ t: 'in', a }); this.lastSent = a; }
    }
    this.world.time += this.world.paused ? 0 : dt;
  }
  netGone(msg) {
    if (!this.net) return;
    this.net = null;
    ui.toast(msg);
    this.quitToMenu();
  }
  leaveNet() {
    if (this.net) { const n = this.net; this.net = null; try { n.close(); } catch { /* ignore */ } }
    this.netTime = 0; this.keyToPid = null; this.lobby = null;
  }
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
