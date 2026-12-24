// hands.js: tangan asli di depan kamera jadi tangan monyet.
// Diayun ke bawah = nepuk lantai dan lompat, dan tangannya TETAP di lantai sampai tangan asli keliatan naik lagi.
// Gak keliatan kamera = dianggap di bawah, karena ayunan cepat bikin gambar ngeblur dan tangan sering keluar lewat bawah.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Hands {
  constructor(eyes) {
    this.e = eyes; this.on = false; this.busy = false; this.say = () => { };
    this.h = [0, 1].map(i => ({ i, on: false, seen: -9e9, rx: i ? .72 : .28, ry: .5, vx: 0, vy: 0, x: 0, y: 0, sx: i ? .72 : .28, sy: .5, lo: .3, hi: .8, fist: false, rad: .1, rv: .14, top: 1, bot: 0, armed: true, swing: 0, gone: 0, down: false, under: false, fistN: 0, ft: -9e9, mt: 0, mup: 0, mlast: 0, tip: [], pulse: 0 })); this.n = 0; this.fps = 0;
  }
  async start() {
    this.say('Muat pelacak tangan (sekali aja, 8 MB)…');
    try {
      if (!this.w) await new Promise((ok, no) => {
        const w = new Worker(new URL('./hands-worker.js', import.meta.url), { type: 'module' }), to = setTimeout(() => no(new Error('kelamaan')), 90000);
        w.onerror = e => no(new Error(e.message || 'worker')); w.onmessage = e => { if (e.data.ready) { clearTimeout(to); this.w = w; w.onmessage = m => this.got(m.data.r, m.data.ms); ok(); } else if (e.data.error) no(new Error(e.data.error)); }; w.postMessage({ init: 1, lag: +new URLSearchParams(location.search).get('lag') || 0 });
      });
    } catch (e) { console.error(e); throw new Error('Pelacak tangannya gagal dimuat'); }
    if (!this.m) try { this.m = new Worker(new URL('./motion-worker.js', import.meta.url)); this.m.onmessage = e => this.motion(e.data); } catch { }
    this.on = true; this.busy = false; this.say('Angkat dua tangan sampai keliatan di kotak kamera', 1);
  }
  center() { const t = performance.now(); for (const h of this.h) { if (!this.on || t - h.seen > 300 || h.low) continue; h.lo = Math.min(.45, h.ry - .1); h.hi = Math.max(h.lo + .26, h.ry + .1); } } // ikut tombol Tengahin
  stop() { this.on = false; for (const h of this.h) h.on = false; }
  got(L, ms) {
    this.busy = false; this.ms = ms; const t = performance.now(), [A, B] = this.h; if (!this.on) return;
    this.fps += (1000 / Math.max(16, t - (this.gt || t - 100)) - this.fps) * .15; this.gt = t;
    // telapak: kiri/kanan dari posisi. Lengan: sudah pasti sisinya, dan cuma ngisi tangan yang telapaknya gak kebaca
    let a = null, b = null; const P = L.filter(p => p.k !== 'arm'), arms = L.filter(p => p.k === 'arm');
    if (P.length > 1) { P.sort((p, q) => p.x - q.x); a = P[0]; b = P[1]; }
    else if (P.length) { const p = P[0], da = t - A.seen < 600 ? Math.hypot(p.x - A.rx, p.y - A.ry) : p.x < .5 ? .3 : 9, db = t - B.seen < 600 ? Math.hypot(p.x - B.rx, p.y - B.ry) : p.x >= .5 ? .3 : 9; if (da <= db) a = p; else b = p; }
    if (P.length) this.palmT = t; for (const p of arms) { if (t - (this.palmT || -9e9) < 3000 || !p.seen) continue; if (p.i) b = p; else a = p; }
    [a, b].forEach((p, i) => {
      if (!p) return; const h = this.h[i], dt = (t - h.seen) / 1000; if (p.k !== 'arm') h.hs = t; h.kind = p.k;
      if (dt < 1) { h.vx = h.vx * .3 + (p.x - h.rx) / dt * .7; h.vy = h.vy * .3 + (p.y - h.ry) / dt * .7; } else { h.vx = h.vy = 0; h.sx = p.x; h.sy = p.y; }
      h.rx = p.x; h.ry = p.y; h.rad = p.rad || .1; h.rv = p.rv || h.rad * 1.4; h.seen = t; h.gone = 0; if (p.fg) { h.fg = p.fg; h.tilt = p.tilt; }
      // kepalan harus ditahan dulu, soalnya telapak yang lagi diayun ke bawah bentuknya mirip kepalan. Nunjuk bukan kepalan
      const f = p.k !== 'arm' && p.curl < 1.35 && (p.idx ?? 0) < 1.4; h.fistN = f ? h.fistN + 1 : 0; h.fs = f ? h.fs || t : 0; h.fist = f && h.fistN > 3 && t - h.fs > 350;
      h.lo += (h.ry - h.lo) * (h.ry < h.lo ? .5 : .01); h.hi += (h.ry - h.hi) * (h.ry > h.hi ? .5 : .01);
      const mid = (h.lo + h.hi) / 2; if (h.hi - h.lo < .26) { h.lo = mid - .13; h.hi = mid + .13; }
      // pemicu 1: tangannya sendiri turun
      if (h.armed) { h.top = Math.min(h.top, h.ry); const arm = p.k === 'arm'; if (h.ry - h.top > (arm ? .17 : Math.max(.055, (h.hi - h.lo) * .22)) && (h.vy > (arm ? .8 : .25) || (!arm && dt > .3))) this.fire(h, 'tangan', h.vy / 2.3); }
      else { h.bot = Math.max(h.bot, h.ry); if (h.bot - h.ry > .045) this.rearm(h); }
      // pemicu 2: cuma telunjuk yang diayun. Diukur dari pergelangan, jadi tangannya boleh diem
      if (p.tip !== undefined) { h.tip.push([t, p.tip]); while (h.tip.length && t - h.tip[0][0] > 700) h.tip.shift(); const lo = Math.min(...h.tip.map(q => q[1])), up = Math.max(...h.tip.map(q => q[1])); if (h.tipDn) { if (up - p.tip > .3) { h.tipDn = false; h.tip = [[t, p.tip]]; if (t - h.ft > 200) this.rearm(h); } } else if (p.tip - lo > .38) { h.tipDn = true; h.tip = [[t, p.tip]]; if (Math.abs(h.vy) < .35 && t - h.ft > 420) this.fire(h, 'telunjuk', .5); } }
    });
    for (const h of this.h) if (h.armed && h.kind !== 'arm' && t - h.seen > 70 && t - h.seen < 600 && h.vy > .35 && h.vy > Math.abs(h.vx) * .8) this.fire(h, 'hilang', h.vy / 2.3); // hilang pas lagi diayun turun
  }
  // pemicu 3: gerakan di gambar, tanpa perlu tau itu telapak, jari, atau lengan
  motion(o) {
    this.mb = false; if (!this.on) return; const t = performance.now(), dt = Math.min(.12, (t - (this.mlt || t)) / 1000); this.mlt = t;
    if (o[0].a > .5 && o[1].a > .5) { for (const h of this.h) h.mt = h.mup = 0; return; } // satu gambar goyang semua = tabletnya yang gerak
    o.forEach((q, i) => {
      const h = this.h[i]; if (q.no) { h.mt = h.mup = 0; h.mok = true; return; }
      if (Math.abs(q.v) > .12) h.mlast = t; else if (t - h.mlast > 220) { h.mt = 0; h.mup = 0; h.mok = true; return; }
      if (q.v > .12) { h.mt += q.v * dt; h.mup = 0; if (h.mt > (q.a < .06 ? .05 : .075) && h.mok) { h.mok = false; this.fire(h, 'gerak', q.v / 2.2); } }
      else if (q.v < -.12) { h.mup -= q.v * dt; if (h.mup > (q.a < .06 ? .03 : .05)) { h.mt = 0; h.mok = true; if (t - h.ft > 110) { if (h.mup > .09 && t - h.seen > 300) h.down = false; this.rearm(h, true); } } }
    });
  }
  rearm(h, soft) { h.armed = true; h.top = soft ? Math.min(h.top, h.ry) : h.ry; if (!soft) h.down = false; else h.top = h.ry; }
  fire(h, why, st) { const t = performance.now(); h.armed = false; h.down = true; h.bot = h.ry; if (t - h.ft < (why !== 'gerak' && t - (this.mlt || -9e9) < 300 ? 480 : 205)) return; h.ft = t; h.down = true; h.pulse = t; h.swing = Math.min(1, Math.max(.3, st || .5)); h.why = why; }
  // apakah tangan lagi nutupin mata? (r: posisi mata dari pelacak wajah)
  covers(r) { const t = performance.now(); return this.on && this.h.some(h => t - h.seen < 300 && Math.abs(h.rx - r.fx) < h.rad + r.fw * .75 && Math.abs(h.ry - r.fy) < h.rad * 1.5 + r.fw * .3); 

  }
  tick(now) {
    const v0 = this.e.v; if (this.on && this.m && !this.mb && this.e.on && v0.readyState >= 2 && v0.currentTime !== this.vt && now - (this.ml || 0) > 24) {
      const d = Math.min(.12, (now - (this.ml || now - 33)) / 1000); this.ml = now; this.vt = v0.currentTime; this.mb = true; const f = this.e.box;
      createImageBitmap(v0, { resizeWidth: 96, resizeHeight: 64, resizeQuality: 'low' }).then(img => this.m.postMessage({ img, dt: d, face: f && now - f.t < 1500 ? f : null, hand: this.h.map(h => now - (h.hs || -9e9) < 700 + 2200 / Math.max(1.5, this.fps) ? { x: h.rx, w: Math.max(.13, h.rad * 1.9) } : null) }, [img]), () => { this.mb = false; });
    }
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
