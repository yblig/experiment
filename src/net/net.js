// Online rooms over WebRTC (PeerJS public broker + its free TURN). The host runs the
// simulation; clients send steering and receive 20 Hz snapshots + grid deltas.
import { Peer } from 'peerjs';
import { CFG } from '../config.js';

const PREFIX = 'petakio-v1-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const makeCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

const PEER_OPTS = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
    ],
  },
};

// ---------- binary packing ----------
export const PSTRIDE = 12;
export function packPlayers(world) {
  const list = [...world.players.values()];
  const f = new Float32Array(list.length * PSTRIDE);
  list.forEach((p, k) => {
    const o = k * PSTRIDE;
    f[o] = p.id; f[o + 1] = p.x; f[o + 2] = p.y; f[o + 3] = p.ang; f[o + 4] = p.alive ? 1 : 0;
    f[o + 5] = p.shield; f[o + 6] = p.fast; f[o + 7] = p.protect; f[o + 8] = p.hearts; f[o + 9] = p.kills;
    f[o + 10] = world.pct(p.id); f[o + 11] = p.dying;
  });
  return f.buffer;
}

// runs of equal (terr, trail) over sorted cell indices
export function packCells(terr, trail, indices) {
  const runs = [];
  let s = -1, len = 0, a = 0, b = 0, prev = -2;
  for (const i of indices) {
    const ta = terr[i], tb = trail[i];
    if (i === prev + 1 && ta === a && tb === b && len < 65535) { len++; }
    else { if (s >= 0) runs.push(s, len, a, b); s = i; len = 1; a = ta; b = tb; }
    prev = i;
  }
  if (s >= 0) runs.push(s, len, a, b);
  const buf = new ArrayBuffer((runs.length / 4) * 8); const dv = new DataView(buf);
  for (let k = 0, o = 0; k < runs.length; k += 4, o += 8) { dv.setUint32(o, runs[k], true); dv.setUint16(o + 4, runs[k + 1], true); dv.setUint8(o + 6, runs[k + 2]); dv.setUint8(o + 7, runs[k + 3]); }
  return buf;
}
export function packFull(terr, trail) {
  const idx = []; for (let i = 0; i < terr.length; i++) if (terr[i] || trail[i]) idx.push(i);
  return packCells(terr, trail, idx);
}
export function applyCells(terr, trail, buf, clearFirst = false) {
  if (clearFirst) { terr.fill(0); trail.fill(0); }
  const dv = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  for (let o = 0; o + 8 <= dv.byteLength; o += 8) {
    const s = dv.getUint32(o, true), len = dv.getUint16(o + 4, true), a = dv.getUint8(o + 6), b = dv.getUint8(o + 7);
    terr.fill(a, s, s + len); trail.fill(b, s, s + len);
  }
}
const toAB = b => (b instanceof ArrayBuffer ? b : b?.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b);

// ---------- host ----------
export class NetHost {
  constructor(handlers) { this.h = handlers; this.conns = new Map(); this.peer = null; this.code = null; this.closed = false; }
  open(tries = 0) {
    return new Promise((resolve, reject) => {
      const code = makeCode();
      const peer = new Peer(PREFIX + code, PEER_OPTS);
      let done = false;
      const fail = (err) => { if (done) return; done = true; peer.destroy(); reject(err); };
      const t = setTimeout(() => fail(new Error('timeout')), 12000);
      peer.on('open', () => { if (done) return; done = true; clearTimeout(t); this.peer = peer; this.code = code; this.listen(); resolve(code); });
      peer.on('error', err => {
        if (!done && err.type === 'unavailable-id' && tries < 4) { done = true; clearTimeout(t); peer.destroy(); this.open(tries + 1).then(resolve, reject); return; }
        if (!done) { clearTimeout(t); fail(err); } else this.h.onError?.(err);
      });
    });
  }
  listen() {
    this.peer.on('connection', conn => {
      conn.on('open', () => { this.conns.set(conn.peer, conn); });
      conn.on('data', d => this.h.onData?.(conn.peer, d));
      const gone = () => { if (this.conns.has(conn.peer)) { this.conns.delete(conn.peer); this.h.onLeave?.(conn.peer); } };
      conn.on('close', gone); conn.on('error', gone);
    });
    this.peer.on('disconnected', () => { if (!this.closed) try { this.peer.reconnect(); } catch { /* ignore */ } });
  }
  send(key, msg) { const c = this.conns.get(key); if (c && c.open) try { c.send(msg); } catch { /* ignore */ } }
  broadcast(msg) { for (const c of this.conns.values()) if (c.open) try { c.send(msg); } catch { /* ignore */ } }
  kick(key) { const c = this.conns.get(key); if (c) { this.send(key, { t: 'kick' }); setTimeout(() => c.close(), 200); } }
  close() { this.closed = true; this.broadcast({ t: 'bye' }); setTimeout(() => { try { this.peer?.destroy(); } catch { /* ignore */ } }, 250); this.conns.clear(); }
}

// ---------- client ----------
export class NetClient {
  constructor(handlers) { this.h = handlers; this.peer = null; this.conn = null; this.closed = false; }
  join(code) {
    return new Promise((resolve, reject) => {
      const peer = this.peer = new Peer(PEER_OPTS);
      let done = false;
      const t = setTimeout(() => fail(new Error('timeout')), 15000);
      const fail = (err) => { if (done) return; done = true; clearTimeout(t); try { peer.destroy(); } catch { /* ignore */ } reject(err); };
      peer.on('error', err => { if (!done) fail(err); else this.h.onError?.(err); });
      peer.on('open', () => {
        const conn = this.conn = peer.connect(PREFIX + code.toUpperCase(), { reliable: true, serialization: 'binary' });
        conn.on('open', () => { if (done) return; done = true; clearTimeout(t); resolve(); });
        conn.on('data', d => this.h.onData?.(d));
        conn.on('close', () => { if (!this.closed) this.h.onClose?.(); });
        conn.on('error', e => { if (!done) fail(e); });
      });
    });
  }
  send(msg) { if (this.conn && this.conn.open) try { this.conn.send(msg); } catch { /* ignore */ } }
  close() { this.closed = true; try { this.send({ t: 'bye' }); } catch { /* ignore */ } setTimeout(() => { try { this.peer?.destroy(); } catch { /* ignore */ } }, 200); }
}

// Client-side mirror of the world for rendering.
export class RemoteWorld {
  constructor(N) {
    this.N = N; this.terr = new Uint8Array(N * N); this.trail = new Uint8Array(N * N); this.gridVersion = 0;
    this.players = new Map(); this.meta = new Map(); this.powerups = []; this.time = 0; this.paused = false;
  }
  applySnap(m, now) {
    if (m.G) { applyCells(this.terr, this.trail, toAB(m.G), !!m.full); this.gridVersion++; }
    if (m.P) {
      const f = new Float32Array(toAB(m.P));
      const seen = new Set();
      for (let o = 0; o + PSTRIDE <= f.length; o += PSTRIDE) {
        const id = f[o]; seen.add(id);
        let p = this.players.get(id);
        const meta = this.meta.get(id) || { name: '...', skin: 'merah' };
        if (!p) { p = { id, x: f[o + 1], y: f[o + 2], dx: f[o + 1], dy: f[o + 2], ang: f[o + 3], dang: f[o + 3] }; this.players.set(id, p); }
        const wasAlive = p.alive;
        p.sx = f[o + 1]; p.sy = f[o + 2]; p.sang = f[o + 3]; p.alive = f[o + 4] > 0;
        p.shield = f[o + 5]; p.fast = f[o + 6]; p.protect = f[o + 7]; p.hearts = f[o + 8]; p.kills = f[o + 9]; p.pct = f[o + 10]; p.dying = f[o + 11];
        p.name = meta.name; p.skin = meta.skin; p.human = meta.human; p.stamp = now;
        if (p.alive && !wasAlive) { p.dx = p.sx; p.dy = p.sy; p.dang = p.sang; }
      }
      for (const id of [...this.players.keys()]) if (!seen.has(id)) this.players.delete(id);
    }
    if (m.U) this.powerups = m.U.map(([id, type, x, y]) => ({ id, type, x, y }));
    if (m.tm != null) this.time = m.tm;
  }
  // dead reckoning for smooth display
  view(now, dt) {
    const out = [];
    for (const p of this.players.values()) {
      const age = Math.min(0.25, (now - p.stamp) / 1000);
      const de = CFG.R - Math.hypot(p.sx - CFG.CX, p.sy - CFG.CY);
      p.edge = de < CFG.EDGE_ZONE ? Math.min(1, (CFG.EDGE_ZONE - de) / (CFG.EDGE_ZONE - 1.4)) : 0;
      const sp = CFG.SPEED * (p.fast > 0 ? CFG.FAST_MUL : 1) * (1 + (CFG.EDGE_MUL - 1) * p.edge);
      const px = p.sx + Math.cos(p.sang) * sp * (this.paused ? 0 : age), py = p.sy + Math.sin(p.sang) * sp * (this.paused ? 0 : age);
      const k = 1 - Math.exp(-dt * 14);
      p.dx += (px - p.dx) * k; p.dy += (py - p.dy) * k;
      if (Math.hypot(px - p.dx, py - p.dy) > 8) { p.dx = px; p.dy = py; }
      let da = p.sang - p.dang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      p.dang += da * Math.min(1, dt * 16);
      out.push({ id: p.id, x: p.dx, y: p.dy, ang: p.dang, alive: p.alive, skin: p.skin, name: p.name, shield: p.shield, fast: p.fast,
        protect: p.protect, hearts: p.hearts, dying: p.dying, kills: p.kills, pct: p.pct, human: p.human, edge: p.edge });
    }
    return out;
  }
}
