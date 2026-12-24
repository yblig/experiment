// net.js: main bareng lewat kode room. Data dan suara langsung antar perangkat (WebRTC); server PeerJS cuma buat saling nemuin.
const PRE = 'sector9-monyet-', ABC = 'ABCDEFGHJKLMNPRSTUVWXYZ', MAX = 4;
export class Net {
  constructor(stream) { this.stream = stream; this.c = new Map(); this.on = {}; this.code = null; }
  async load() { if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./lib/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = () => no(new Error('File room gagal dimuat')); document.head.append(s); }); }
  open(id) {
    return new Promise((ok, no) => {
      const q = new URLSearchParams(location.search).get('peer'), o = q ? { host: q.split(':')[0], port: +q.split(':')[1], path: '/', secure: false } : {}; const p = id ? new window.Peer(id, o) : new window.Peer(o); this.p = p; let up = false;
      p.on('open', () => { up = true; ok(); });
      p.on('error', e => { const m = { 'unavailable-id': 'Kodenya kepake, coba lagi', 'peer-unavailable': 'Room itu gak ketemu, cek kodenya' }[e.type] || 'Gak bisa nyambung, cek internetnya'; if (!up) no(new Error(m)); else { this.fail?.(new Error(m)); } });
      p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { try { p.reconnect(); } catch { } }, 1500); });
      p.on('connection', d => this.wire(d)); p.on('call', m => { m.answer(this.stream()); m.on('stream', s => this.on.stream?.(m.peer, s)); });
    });
  }
  async host() { await this.load(); const code = Array.from({ length: 5 }, () => ABC[Math.random() * ABC.length | 0]).join(''); await this.open(PRE + code); this.isHost = true; this.code = code; return code; }
  async join(code) {
    await this.load(); await this.open(); this.isHost = false; this.code = code;
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('Temennya gak jawab. Coba lagi')), 15000); this.fail = e => { clearTimeout(t); no(e); }; this.full = () => { clearTimeout(t); no(new Error('Roomnya udah penuh (4 orang)')); }; this.ready = () => { clearTimeout(t); this.fail = null; ok(); }; this.link(PRE + code); });
  }
  link(id) { this.wire(this.p.connect(id, { reliable: false, serialization: 'json' })); const m = this.p.call(id, this.stream()); m?.on('stream', s => this.on.stream?.(id, s)); }
  wire(d) {
    d.on('open', () => {
      if (this.isHost && this.c.size >= MAX - 1) { d.send({ t: 'full' }); setTimeout(() => d.close(), 500); return; }
      if (this.isHost) d.send({ t: 'hi', peers: [...this.c.keys()], ...this.on.welcome?.() }); this.c.set(d.peer, d); this.on.join?.(d.peer);
    });
    d.on('data', m => { if (!m || typeof m !== 'object') return; if (m.t === 'full') return this.full?.(); if (m.t === 'hi') { this.on.hi?.(m); this.ready?.(); if (Array.isArray(m.peers)) for (const id of m.peers.slice(0, MAX)) if (typeof id === 'string' && !this.c.has(id)) this.link(id); return; } if (this.c.has(d.peer)) this.on.msg?.(d.peer, m); });
    const bye = () => { if (this.c.get(d.peer) === d) { this.c.delete(d.peer); this.on.leave?.(d.peer); } }; d.on('close', bye); d.on('error', bye);
    d.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); });
  }
  send(m, to) { if (to) return this.c.get(to)?.send(m); for (const d of this.c.values()) if (d.open) d.send(m); }
  close() { this.p?.destroy(); this.p = null; this.c.clear(); this.code = null; this.isHost = false; this.fail = this.ready = null; }
}
