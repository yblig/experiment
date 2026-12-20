// Authoritative simulation: grid of land + trails, players, captures, kills, power-ups.
// Runs on single player and on the online host. Pure logic, no rendering.
import { CFG } from '../config.js';
import { botThink, newBotBrain } from './bot.js';

export const PU = { SPEED: 1, SHIELD: 2, HEART: 3, BOMB: 4 };
const TAU = Math.PI * 2;

function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }

export class World {
  constructor(opts = {}) {
    const N = this.N = CFG.N;
    this.opts = { powerups: false, timeLimit: 0, botLevel: 'normal', bots: 12, ...opts };
    this.terr = new Uint8Array(N * N);
    this.trail = new Uint8Array(N * N);
    this.trailD = new Float32Array(N * N);
    this.mask = new Uint8Array(N * N);
    this.visit = new Uint32Array(N * N); this.gen = 1;
    this.stack = new Int32Array(N * N);
    this.trackDirty = !!opts.trackDirty;
    this.dirty = new Uint8Array(N * N); this.dirtyList = [];
    this.area = new Int32Array(256);
    this.players = new Map();
    this.events = [];
    this.powerups = []; this.puSeq = 1; this.puTimer = 1.5;
    this.time = 0; this.ended = false; this.paused = false;
    this.nextId = 1;
    let total = 0;
    const R2 = CFG.R * CFG.R;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - CFG.CX, dy = y + 0.5 - CFG.CY;
      if (dx * dx + dy * dy < R2) { this.mask[y * N + x] = 1; total++; }
    }
    this.total = total;
    this.gridVersion = 0;
  }

  // ---------- cell helpers ----------
  mark(i) { if (this.trackDirty && !this.dirty[i]) { this.dirty[i] = 1; this.dirtyList.push(i); } this.gridVersion++; }
  setTerr(i, v) {
    const o = this.terr[i]; if (o === v) return;
    if (o) this.area[o]--; if (v) this.area[v]++;
    this.terr[i] = v; this.mark(i);
  }
  setTrail(i, v, d = 0) { if (this.trail[i] === v) return; this.trail[i] = v; this.trailD[i] = d; this.mark(i); }
  idx(x, y) { return (y | 0) * this.N + (x | 0); }
  inArena(x, y) { const dx = x - CFG.CX, dy = y - CFG.CY; return dx * dx + dy * dy < CFG.R * CFG.R; }
  pct(id) { return (this.area[id] / this.total) * 100; }

  // ---------- players ----------
  allocId() {
    for (let k = 0; k < 250; k++) {
      const id = this.nextId; this.nextId = this.nextId >= 250 ? 1 : this.nextId + 1;
      if (!this.players.has(id) && this.area[id] === 0) return id;
    }
    return 250;
  }

  addPlayer({ name, skin, isBot = false, human = false, owner = null, pos = null }) {
    const id = this.allocId();
    const p = {
      id, name, skin, isBot, human, owner,
      x: 0, y: 0, px: 0, py: 0, ang: 0, target: null, alive: false,
      trailCells: [], out: false, dist: 0, kills: 0, bestPct: 0, lifeStart: 0,
      protect: 0, shield: 0, fast: 0, hearts: 0, dying: 0, deadAt: 0, deaths: 0,
      bx0: 0, by0: 0, bx1: 0, by1: 0, exitX: 0, exitY: 0, ai: isBot ? newBotBrain(this.opts.botLevel) : null,
      killedBy: null, cause: '',
    };
    this.players.set(id, p);
    this.spawn(p, pos);
    return p;
  }

  removePlayer(id) {
    const p = this.players.get(id); if (!p) return;
    if (p.alive) this.clearPlayer(p);
    else if (p.dying > 0) this.clearPlayer(p);
    this.players.delete(id);
  }

  findSpawn(clearR, strict = false) {
    const N = this.N;
    for (let tries = 0; tries < 260; tries++) {
      const relax = tries > 180;
      const r = Math.sqrt(Math.random()) * (CFG.R - clearR - 8), a = Math.random() * TAU;
      const x = CFG.CX + Math.cos(a) * r, y = CFG.CY + Math.sin(a) * r;
      let ok = true;
      for (const q of this.players.values()) if (q.alive && Math.hypot(q.x - x, q.y - y) < (relax ? 12 : 22)) { ok = false; break; }
      if (!ok) continue;
      if (!relax || strict) {
        for (let yy = Math.floor(y - clearR); yy <= y + clearR && ok; yy++) for (let xx = Math.floor(x - clearR); xx <= x + clearR; xx++) {
          const i = yy * N + xx;
          if (this.terr[i] || this.trail[i]) { ok = false; break; }
        }
      } else {
        for (let yy = Math.floor(y - clearR); yy <= y + clearR && ok; yy++) for (let xx = Math.floor(x - clearR); xx <= x + clearR; xx++) {
          if (this.trail[yy * N + xx]) { ok = false; break; }
        }
      }
      if (ok) return { x, y };
    }
    if (strict) return null; // no free land left: wait
    return { x: CFG.CX + (Math.random() - 0.5) * 40, y: CFG.CY + (Math.random() - 0.5) * 40 };
  }

  spawn(p, pos = null) {
    if (p.dying > 0 || this.area[p.id] > 0) this.clearPlayer(p);
    const s = pos || this.findSpawn(CFG.START_R + 3);
    p.x = p.px = s.x; p.y = p.py = s.y;
    p.ang = Math.atan2(CFG.CY - s.y, CFG.CX - s.x) + (Math.random() - 0.5) * 1.4;
    p.target = null; p.alive = true; p.out = false; p.trailCells = []; p.dist = 0;
    p.protect = CFG.PROTECT; p.shield = 0; p.fast = 0; p.hearts = 0; p.dying = 0;
    p.lifeStart = this.time; p.bestPct = 0; p.killedBy = null; p.cause = '';
    if (!p.human) p.kills = 0;
    const N = this.N, r = CFG.START_R;
    p.bx0 = N; p.by0 = N; p.bx1 = 0; p.by1 = 0;
    for (let yy = Math.floor(s.y - r); yy <= s.y + r; yy++) for (let xx = Math.floor(s.x - r); xx <= s.x + r; xx++) {
      const dx = xx + 0.5 - s.x, dy = yy + 0.5 - s.y;
      if (dx * dx + dy * dy <= r * r) {
        const i = yy * N + xx; if (!this.mask[i]) continue;
        this.setTerr(i, p.id); this.grow(p, xx, yy);
      }
    }
    p.exitX = s.x; p.exitY = s.y;
    if (p.ai) p.ai.reset = true;
    this.events.push({ t: 'spawn', id: p.id });
  }

  grow(p, x, y) { if (x < p.bx0) p.bx0 = x; if (y < p.by0) p.by0 = y; if (x > p.bx1) p.bx1 = x; if (y > p.by1) p.by1 = y; }

  clearPlayer(p) {
    for (const i of p.trailCells) if (this.trail[i] === p.id) this.setTrail(i, 0);
    p.trailCells = [];
    if (this.area[p.id] > 0) {
      const N = this.N;
      // land can be anywhere if bbox got stale; scan bbox first then whole grid if needed
      const x0 = Math.max(0, p.bx0 - 1), y0 = Math.max(0, p.by0 - 1), x1 = Math.min(N - 1, p.bx1 + 1), y1 = Math.min(N - 1, p.by1 + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * N + x; if (this.terr[i] === p.id) this.setTerr(i, 0); }
      if (this.area[p.id] > 0) for (let i = 0; i < N * N; i++) if (this.terr[i] === p.id) this.setTerr(i, 0);
    }
    p.dying = 0;
  }

  // ---------- main step ----------
  step(dt) {
    if (this.paused || this.ended) return;
    this.time += dt;
    const N = this.N;
    // timers, bots, steering, movement
    for (const p of this.players.values()) {
      if (p.dying > 0) { p.dying -= dt; if (p.dying <= 0) this.clearPlayer(p); }
      if (!p.alive) {
        if (p.isBot && p.dying <= 0 && this.time - p.deadAt > CFG.BOT_RESPAWN) this.respawnBot(p);
        continue;
      }
      p.protect = Math.max(0, p.protect - dt); p.shield = Math.max(0, p.shield - dt); p.fast = Math.max(0, p.fast - dt);
      if (p.ai) botThink(this, p, dt);
      if (p.target != null) {
        const d = angDiff(p.ang, p.target), m = CFG.TURN * dt;
        p.ang += Math.abs(d) <= m ? d : Math.sign(d) * m;
      }
      const de = CFG.R - Math.hypot(p.x - CFG.CX, p.y - CFG.CY);
      p.edge = de < CFG.EDGE_ZONE ? Math.min(1, (CFG.EDGE_ZONE - de) / (CFG.EDGE_ZONE - 1.4)) : 0;
      const sp = CFG.SPEED * (p.fast > 0 ? CFG.FAST_MUL : 1) * (1 + (CFG.EDGE_MUL - 1) * p.edge) * dt;
      p.px = p.x; p.py = p.y;
      let nx = p.x + Math.cos(p.ang) * sp, ny = p.y + Math.sin(p.ang) * sp;
      const dx = nx - CFG.CX, dy = ny - CFG.CY, d = Math.hypot(dx, dy), lim = CFG.R - 1.4;
      if (d > lim) {
        nx = CFG.CX + dx / d * lim; ny = CFG.CY + dy / d * lim;
        if (!p.wallT || this.time - p.wallT > 0.6) { p.wallT = this.time; this.events.push({ t: 'wall', id: p.id }); }
      }
      p.dist += Math.hypot(nx - p.x, ny - p.y);
      p.x = nx; p.y = ny;
    }
    // collisions, trails, captures
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      const hi = this.idx(p.x, p.y);
      const fx = p.x + Math.cos(p.ang) * 1.0, fy = p.y + Math.sin(p.ang) * 1.0;
      const fi = this.idx(fx, fy);
      // touching trails
      for (const j of hi === fi ? [hi] : [hi, fi]) {
        const tr = this.trail[j];
        if (!tr) continue;
        if (tr !== p.id) {
          const v = this.players.get(tr);
          if (v && v.alive && v.shield <= 0 && v.protect <= 0) this.kill(v, p, 'potong');
        }
        // own trail is harmless now: you just pass over it
      }
      if (!p.alive) continue;
      const onOwn = this.terr[hi] === p.id;
      if (!onOwn) {
        if (!p.out) { p.out = true; p.exitX = p.x; p.exitY = p.y; }
        this.stamp(p);
      } else if (p.out) {
        this.capture(p);
      }
      // power-ups
      if (this.powerups.length) {
        for (let k = this.powerups.length - 1; k >= 0; k--) {
          const u = this.powerups[k];
          if (Math.hypot(u.x - p.x, u.y - p.y) < 2.6) { this.powerups.splice(k, 1); this.applyPU(p, u); }
        }
      }
    }
    // head-on
    const alive = [...this.players.values()].filter(p => p.alive);
    for (let a = 0; a < alive.length; a++) for (let b = a + 1; b < alive.length; b++) {
      const A = alive[a], B = alive[b];
      if (!A.alive || !B.alive) continue;
      if (Math.abs(A.x - B.x) > 2 || Math.abs(A.y - B.y) > 2) continue;
      if (Math.hypot(A.x - B.x, A.y - B.y) > 1.9) continue;
      this.headOn(A, B);
    }
    // stats
    for (const p of this.players.values()) if (p.alive) { const pc = this.pct(p.id); if (pc > p.bestPct) p.bestPct = pc; }
    // power-up spawning
    if (this.opts.powerups) {
      this.puTimer -= dt;
      if (this.puTimer <= 0) {
        this.puTimer = CFG.PU_EVERY;
        const maxPU = CFG.PU_MAX + Math.floor(this.players.size / 4);
        if (this.powerups.length < maxPU) this.spawnPU();
      }
    }
    // win / time
    if (this.opts.timeLimit && this.time >= this.opts.timeLimit) { this.ended = true; this.events.push({ t: 'timeup' }); }
    for (const p of this.players.values()) if (p.alive && this.area[p.id] >= this.total * CFG.WIN_PCT / 100) { this.ended = true; this.events.push({ t: 'win', id: p.id }); }
  }

  headOn(A, B) {
    const aOut = A.out, bOut = B.out;
    if (A.protect > 0 || B.protect > 0) return;
    let loser = null;
    if (A.shield > 0 && B.shield <= 0) loser = B;
    else if (B.shield > 0 && A.shield <= 0) loser = A;
    else if (aOut && !bOut) loser = A;
    else if (bOut && !aOut) loser = B;
    else if (!aOut && !bOut) return;
    else {
      const da = this.area[A.id], db = this.area[B.id];
      if (da === db) { this.kill(A, B, 'tabrakan'); this.kill(B, A, 'tabrakan'); return; }
      loser = da < db ? A : B;
    }
    this.kill(loser, loser === A ? B : A, 'tabrakan');
  }

  stamp(p) {
    const N = this.N, r = CFG.TRAIL_R, r2 = r * r;
    const x0 = Math.floor(p.x - r), x1 = Math.floor(p.x + r), y0 = Math.floor(p.y - r), y1 = Math.floor(p.y + r);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - p.x, dy = y + 0.5 - p.y;
      if (dx * dx + dy * dy > r2) continue;
      const i = y * N + x;
      if (!this.mask[i] || this.terr[i] === p.id || this.trail[i]) continue;
      this.setTrail(i, p.id, p.dist);
      p.trailCells.push(i);
      this.grow(p, x, y);
    }
  }

  capture(p) {
    const N = this.N, id = p.id;
    const losers = new Set();
    let n = 0;
    for (const i of p.trailCells) {
      if (this.trail[i] === id) {
        this.setTrail(i, 0);
        const o = this.terr[i]; if (o && o !== id) losers.add(o);
        if (o !== id) { this.setTerr(i, id); n++; }
      }
    }
    p.trailCells = []; p.out = false;
    // flood fill from bbox border over cells that are not ours
    const x0 = Math.max(0, p.bx0 - 1), y0 = Math.max(0, p.by0 - 1), x1 = Math.min(N - 1, p.bx1 + 1), y1 = Math.min(N - 1, p.by1 + 1);
    const g = ++this.gen; const vis = this.visit, st = this.stack, terr = this.terr;
    let sp = 0;
    const seed = (i) => { if (vis[i] !== g && terr[i] !== id) { vis[i] = g; st[sp++] = i; } };
    for (let x = x0; x <= x1; x++) { seed(y0 * N + x); seed(y1 * N + x); }
    for (let y = y0; y <= y1; y++) { seed(y * N + x0); seed(y * N + x1); }
    while (sp > 0) {
      const i = st[--sp]; const x = i % N, y = (i / N) | 0;
      if (x > x0) seed(i - 1); if (x < x1) seed(i + 1); if (y > y0) seed(i - N); if (y < y1) seed(i + N);
    }
    let sx = 0, sy = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * N + x;
      if (vis[i] === g || terr[i] === id || !this.mask[i]) continue;
      const o = terr[i]; if (o) losers.add(o);
      this.setTerr(i, id); n++; sx += x; sy += y;
    }
    for (const o of losers) {
      const v = this.players.get(o);
      if (v && v.alive && this.area[o] <= 0) this.kill(v, p, 'habis');
    }
    if (n > 0) this.events.push({ t: 'cap', id, n, pct: n / this.total * 100, x: p.x, y: p.y });
  }

  kill(v, killer, cause) {
    if (!v.alive) return;
    if (v.hearts > 0 && this.area[v.id] > 0) {
      v.hearts--;
      for (const i of v.trailCells) if (this.trail[i] === v.id) this.setTrail(i, 0);
      v.trailCells = []; v.out = false;
      const c = this.nearestOwn(v, 80);
      if (c) { v.x = v.px = c.x; v.y = v.py = c.y; }
      v.protect = 1.6;
      this.events.push({ t: 'revive', id: v.id, x: v.x, y: v.y });
      return;
    }
    // the killer inherits everything the victim owned (land + the trail they were drawing)
    if (killer && killer !== v && killer.alive && (cause === 'potong' || cause === 'tabrakan')) this.inherit(killer, v);
    v.alive = false; v.deadAt = this.time; v.dying = 0.45; v.deaths++;
    v.killedBy = killer ? killer.id : null; v.killerName = killer ? killer.name : null; v.cause = cause;
    for (const i of v.trailCells) if (this.trail[i] === v.id) this.setTrail(i, 0);
    v.trailCells = [];
    if (killer && killer !== v) killer.kills++;
    this.events.push({ t: 'kill', id: v.id, by: killer ? killer.id : 0, cause, x: v.x, y: v.y, skin: v.skin });
  }

  inherit(k, v) {
    const N = this.N; let n = 0, sx = 0, sy = 0;
    const take = (i) => {
      if (!this.mask[i] || this.terr[i] === k.id) return;
      this.setTerr(i, k.id); n++;
      const x = i % N, y = (i / N) | 0; this.grow(k, x, y); sx += x; sy += y;
    };
    for (const i of v.trailCells) if (this.trail[i] === v.id) { this.setTrail(i, 0); take(i); }
    v.trailCells = [];
    if (this.area[v.id] > 0) {
      const x0 = Math.max(0, v.bx0 - 1), y0 = Math.max(0, v.by0 - 1), x1 = Math.min(N - 1, v.bx1 + 1), y1 = Math.min(N - 1, v.by1 + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * N + x; if (this.terr[i] === v.id) take(i); }
      if (this.area[v.id] > 0) for (let i = 0; i < N * N; i++) if (this.terr[i] === v.id) take(i);
    }
    if (n > 0) this.events.push({ t: 'cap', id: k.id, n, pct: n / this.total * 100, x: sx / n + 0.5, y: sy / n + 0.5, steal: true, from: v.id });
  }

  nearestOwn(p, maxR) {
    const N = this.N, id = p.id, cx = p.x | 0, cy = p.y | 0;
    for (let r = 0; r <= maxR; r += 1) {
      const step = r > 12 ? 2 : 1;
      for (let k = -r; k <= r; k += step) {
        const pts = [[cx + k, cy - r], [cx + k, cy + r], [cx - r, cy + k], [cx + r, cy + k]];
        for (const [x, y] of pts) {
          if (x < 0 || y < 0 || x >= N || y >= N) continue;
          if (this.terr[y * N + x] === id) return { x: x + 0.5, y: y + 0.5 };
        }
      }
    }
    return null;
  }

  respawnBot(p) {
    const pos = this.findSpawn(CFG.START_R + 3, true);
    if (!pos) { p.deadAt = this.time; return; } // map is full, try again later
    const B = this.botFactory ? this.botFactory() : { name: p.name, skin: p.skin };
    this.players.delete(p.id);
    const np = this.addPlayer({ name: B.name, skin: B.skin, isBot: true, pos });
    this.events.push({ t: 'join', id: np.id });
  }

  // ---------- power-ups ----------
  spawnPU() {
    for (let k = 0; k < 30; k++) {
      const r = Math.sqrt(Math.random()) * (CFG.R - 10), a = Math.random() * TAU;
      const x = CFG.CX + Math.cos(a) * r, y = CFG.CY + Math.sin(a) * r;
      if (this.trail[this.idx(x, y)]) continue;
      let near = false; for (const u of this.powerups) if (Math.hypot(u.x - x, u.y - y) < 14) near = true;
      if (near) continue;
      const roll = Math.random();
      const type = roll < 0.32 ? PU.SPEED : roll < 0.6 ? PU.SHIELD : roll < 0.78 ? PU.HEART : PU.BOMB;
      this.powerups.push({ id: this.puSeq++, type, x, y, born: this.time });
      return;
    }
  }

  applyPU(p, u) {
    if (u.type === PU.SPEED) p.fast = CFG.FAST_T;
    else if (u.type === PU.SHIELD) p.shield = CFG.SHIELD_T;
    else if (u.type === PU.HEART) p.hearts = 1;
    else if (u.type === PU.BOMB) this.paintBomb(p);
    this.events.push({ t: 'pu', id: p.id, type: u.type, x: u.x, y: u.y });
  }

  paintBomb(p) {
    const N = this.N, r = CFG.BOMB_R, losers = new Set(); let n = 0;
    for (let y = Math.floor(p.y - r); y <= p.y + r; y++) for (let x = Math.floor(p.x - r); x <= p.x + r; x++) {
      const dx = x + 0.5 - p.x, dy = y + 0.5 - p.y; if (dx * dx + dy * dy > r * r) continue;
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const i = y * N + x; if (!this.mask[i]) continue;
      if (this.trail[i] === p.id) continue;
      const o = this.terr[i]; if (o === p.id) continue; if (o) losers.add(o);
      this.setTerr(i, p.id); this.grow(p, x, y); n++;
    }
    for (const o of losers) { const v = this.players.get(o); if (v && v.alive && this.area[o] <= 0) this.kill(v, p, 'habis'); }
    if (n) this.events.push({ t: 'cap', id: p.id, n, pct: n / this.total * 100, x: p.x, y: p.y, bomb: true });
  }

  // ---------- queries ----------
  ranking() {
    return [...this.players.values()].filter(p => p.alive || p.dying > 0)
      .map(p => ({ id: p.id, name: p.name, skin: p.skin, pct: this.pct(p.id), human: p.human }))
      .sort((a, b) => b.pct - a.pct);
  }
  rankOf(id) { const r = this.ranking(); const k = r.findIndex(e => e.id === id); return k < 0 ? r.length + 1 : k + 1; }
  takeEvents() { const e = this.events; this.events = []; return e; }
  takeDirty() {
    const l = this.dirtyList; this.dirtyList = [];
    for (const i of l) this.dirty[i] = 0;
    return l;
  }
}
