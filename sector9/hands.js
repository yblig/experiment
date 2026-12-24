// hands.js: tangan asli di depan kamera jadi tangan monyet.
// Diayun ke bawah = nepuk lantai dan lompat, dan tangannya TETAP di lantai sampai tangan asli keliatan naik lagi.
// Gak keliatan kamera = dianggap di bawah, karena ayunan cepat bikin gambar ngeblur dan tangan sering keluar lewat bawah.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Hands {
  constructor(eyes) {
    this.e = eyes; this.on = false; this.busy = false; this.say = () => { };
    this.h = [0, 1].map(i => ({ i, on: false, seen: -9e9, rx: i ? .72 : .28, ry: .5, vx: 0, vy: 0, x: 0, y: 0, sx: i ? .72 : .28, sy: .5, lo: .3, hi: .8, fist: false, rad: .1, rv: .14, top: 1, bot: 0, armed: true, swing: 0, gone: 0, down: false, under: false }));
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
  center() { const t = performance.now(); for (const h of this.h) { if (!this.on || t - h.seen > 300 || h.low) continue; h.lo = Math.min(.45, h.ry - .1); h.hi = Math.max(h.lo + .26, h.ry + .1); } } // ikut tombol Tengahin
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
      h.rx = p.x; h.ry = p.y; h.rad = p.rad || .1; h.rv = p.rv || h.rad * 1.4; h.seen = t; h.gone = 0; h.fist = p.curl < (h.fist ? 1.5 : 1.3);
      // jangkauan ayunan nyesuaiin orangnya: cepat melebar, pelan menyempit
      h.lo += (h.ry - h.lo) * (h.ry < h.lo ? .5 : .01); h.hi += (h.ry - h.hi) * (h.ry > h.hi ? .5 : .01);
      const mid = (h.lo + h.hi) / 2; if (h.hi - h.lo < .26) { h.lo = mid - .13; h.hi = mid + .13; }
      // satu ayunan dari atas ke bawah = satu lompatan. Kepicu di tengah ayunan, jadi gak masalah kalau tangannya keluar layar
      if (h.armed) { h.top = Math.min(h.top, h.ry); if (h.ry - h.top > Math.max(.06, (h.hi - h.lo) * .3) && h.vy > .4) this.fire(h); }
      else { h.bot = Math.max(h.bot, h.ry); if (h.bot - h.ry > .05) { h.armed = true; h.down = false; h.top = h.ry; } }
    });
    for (const h of this.h) if (h.armed && !h.gone && t - h.seen > 70 && t - h.seen < 450 && h.vy > .35 && h.vy > Math.abs(h.vx) * .8) this.fire(h); // hilang pas lagi diayun turun
  }
  fire(h) { h.swing = Math.min(1, Math.max(.2, h.vy / 2.3)); h.armed = false; h.down = true; h.bot = h.ry; }
  // apakah tangan lagi nutupin mata? (r: posisi mata dari pelacak wajah)
  covers(r) { const t = performance.now(); return this.on && this.h.some(h => t - h.seen < 300 && Math.abs(h.rx - r.fx) < h.rad + r.fw * .75 && Math.abs(h.ry - r.fy) < h.rad * 1.5 + r.fw * .3); 

  }
  tick(now) {
    if (!this.on || this.busy || !this.e.on || this.e.v.readyState < 2 || now - (this.lt || 0) < 30) return; this.busy = true; this.lt = now; const v = this.e.v;
    createImageBitmap(v, { resizeWidth: 448, resizeHeight: Math.round(448 * v.videoHeight / v.videoWidth) || 336 }).then(img => this.w.postMessage({ img, t: performance.now() }, [img]), () => { this.busy = false; });
  }
  // dihaluskan + sedikit ditebak ke depan supaya gak kerasa telat dan gak patah-patah
  update(now, dt) {
    for (const h of this.h) {
const age = (now - h.seen) / 1000, up = h.vy < -.2 && h.ry - h.rv < .12; // up: keluar lewat atas
      h.on = this.on; if (!h.on) continue; h.lost = age > (up ? .9 : .28); h.low = h.ry + h.rv * 1.5 > .9; h.under = h.down || h.lost; const k = 1 - Math.exp(-24 * dt), f = h.under ? 0 : Math.min(age, .07); if (h.lost) h.fist = false;
      h.sx += (h.rx + h.vx * f - h.sx) * k; h.sy += (h.ry + h.vy * f - h.sy) * k; h.x = h.lost ? h.x * (1 - k * .3) : clamp((h.sx - (h.i ? .72 : .28)) / .24, -1, 1);
      // titik terendah yang mungkin buat telapak = tepi bawah dikurangi ukuran tangan (makin dekat kamera makin besar)
      const bot = Math.min(h.hi, .96 - h.rv), top = Math.min(h.lo, bot - .2), y = h.under ? -1 : clamp(1.12 - 2.3 * (h.sy - top) / (bot - top), -1, 1); h.y += (y - h.y) * (1 - Math.exp(-(h.under ? 34 : 60) * dt));
    }
  }
}
