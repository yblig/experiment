// hands.js: tangan asli di depan kamera jadi tangan monyet.
// Tangan di atas = terangkat, tepuk ke bawah = nempel lantai, terus ditarik = badan maju. Kepalan + tarik = mundur.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Hands {
  constructor(eyes) {
    this.e = eyes; this.on = false; this.busy = false; this.say = () => { };
    this.h = [0, 1].map(i => ({ i, on: false, seen: -9e9, rx: i ? .72 : .28, ry: .5, vx: 0, vy: 0, x: 0, y: 0, sx: i ? .72 : .28, sy: .5, lo: .3, hi: .8, fist: false }));
  }
  async start() {
    this.say('Muat pelacak tangan (sekali aja, 8 MB)…');
    try {
      if (!this.w) await new Promise((ok, no) => {
        const w = new Worker(new URL('./hands-worker.js', import.meta.url), { type: 'module' }), to = setTimeout(() => no(new Error('kelamaan')), 90000);
        w.onerror = e => no(new Error(e.message || 'worker')); w.onmessage = e => { if (e.data.ready) { clearTimeout(to); this.w = w; w.onmessage = m => this.got(m.data.r, m.data.ms); ok(); } else if (e.data.error) no(new Error(e.data.error)); }; w.postMessage('init');
      });
    } catch (e) { console.error(e); throw new Error('Pelacak tangannya gagal dimuat'); }
    this.on = true; this.busy = false; this.say('Angkat dua tangan sampai keliatan di kotak kamera', 1);
  }
  stop() { this.on = false; for (const h of this.h) h.on = false; }
  got(L, ms) {
    this.busy = false; this.ms = ms; const t = performance.now(), [A, B] = this.h; if (!this.on) return;
    // kiri/kanan ditentukan dari posisi, biar gak ketuker
    let a = null, b = null;
    if (L.length > 1) { L.sort((p, q) => p.x - q.x); a = L[0]; b = L[1]; }
    else if (L.length) { const p = L[0], da = t - A.seen < 600 ? Math.hypot(p.x - A.rx, p.y - A.ry) : p.x < .5 ? .3 : 9, db = t - B.seen < 600 ? Math.hypot(p.x - B.rx, p.y - B.ry) : p.x >= .5 ? .3 : 9; if (da <= db) a = p; else b = p; }
    [a, b].forEach((p, i) => {
      if (!p) return; const h = this.h[i], dt = (t - h.seen) / 1000;
      if (dt < .4) { h.vx = h.vx * .3 + (p.x - h.rx) / dt * .7; h.vy = h.vy * .3 + (p.y - h.ry) / dt * .7; } else { h.vx = h.vy = 0; h.sx = p.x; h.sy = p.y; }
      h.rx = p.x; h.ry = p.y; h.seen = t; h.fist = p.curl < (h.fist ? 1.5 : 1.3);
      // jangkauan ayunan nyesuaiin orangnya: cepat melebar, pelan menyempit
      h.lo += (h.ry - h.lo) * (h.ry < h.lo ? .5 : .004); h.hi += (h.ry - h.hi) * (h.ry > h.hi ? .5 : .004);
      const mid = (h.lo + h.hi) / 2; if (h.hi - h.lo < .3) { h.lo = mid - .15; h.hi = mid + .15; }
    });
  }
  tick(now) {
    if (!this.on || this.busy || !this.e.on || this.e.v.readyState < 2 || now - (this.lt || 0) < 30) return; this.busy = true; this.lt = now; const v = this.e.v;
    createImageBitmap(v, { resizeWidth: 320, resizeHeight: Math.round(320 * v.videoHeight / v.videoWidth) || 240 }).then(img => this.w.postMessage({ img, t: performance.now() }, [img]), () => { this.busy = false; });
  }
  // dihaluskan + sedikit ditebak ke depan supaya gak kerasa telat dan gak patah-patah
  update(now, dt) {
    for (const h of this.h) {
      const age = (now - h.seen) / 1000; h.on = this.on && age < .35; if (!h.on) continue; const k = 1 - Math.exp(-24 * dt), f = Math.min(age, .07);
      h.sx += (h.rx + h.vx * f - h.sx) * k; h.sy += (h.ry + h.vy * f - h.sy) * k;
      h.x = clamp((h.sx - (h.i ? .72 : .28)) / .24, -1, 1); h.y = clamp(1 - 2 * (h.sy - h.lo) / (h.hi - h.lo), -1, 1);
    }
  }
}
