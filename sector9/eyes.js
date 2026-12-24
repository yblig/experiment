// eyes.js: kamera depan jadi pengendali tolehan. Miringin kepala kiri/kanan = belok, lirikan mata = lihat atas/bawah.
// Gambar kamera cuma diolah di perangkat ini, gak dikirim atau disimpan.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const SENS = [['pelan', .65], ['sedang', 1], ['cepat', 1.5]];
export class Eyes {
  constructor(video) { this.v = video; this.on = false; this.face = false; this.x = this.y = 0; this.outX = this.outY = 0; this.lid = 0; this.b0 = .2; this.bl = 0; this.sens = 1; this.busy = false; this.say = () => { }; }
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Browser ini gak ngasih akses kamera. Harus dibuka lewat https');
    this.say('Minta izin kamera…');
    try { this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } }, audio: false }); try { const k = this.stream.getVideoTracks()[0], z = k.getCapabilities?.().zoom; if (z) await k.applyConstraints({ advanced: [{ zoom: z.min }] }); } catch { } } // pandangan selebar mungkin biar tangan muat
    catch (e) { throw new Error(e.name === 'NotFoundError' ? 'Kamera depannya gak ketemu' : 'Kamera gak dapet izin. Kalau ini kebuka di dalam aplikasi Claude, buka lewat Chrome'); }
    this.v.srcObject = this.stream; await this.v.play().catch(() => { });
    this.say('Muat pelacak mata (sekali aja, 18 MB)…');
    try {
      if (!this.w) await new Promise((ok, no) => {
        const w = new Worker(new URL('./eyes-worker.js', import.meta.url), { type: 'module' });
        const to = setTimeout(() => no(new Error('kelamaan')), 90000);
        w.onerror = e => no(new Error(e.message || 'worker')); w.onmessage = e => { if (e.data.ready) { clearTimeout(to); this.w = w; w.onmessage = m => this.got(m.data.r); ok(); } else if (e.data.error) no(new Error(e.data.error)); }; w.postMessage('init');
      });
    } catch (e) { console.error(e); this.stop(); throw new Error('Pelacak matanya gagal dimuat'); }
    this.on = true; this.busy = false; this.center();
  }
  stop() { this.on = this.face = false; this.stream?.getTracks().forEach(t => t.stop()); this.stream = this.v.srcObject = null; this.outX = this.outY = 0; this.shut = false; }
  center() { this.cal = []; this.c = null; this.tries = 0; this.calAt = performance.now() + 1100; this.say(''); } // ambil titik "lihat lurus"; jeda dulu biar mata sempat pindah ke bidikan
  get progress() { return this.c ? 1 : Math.min(1, (this.cal?.length || 0) / 20); }
  got(r) {
    this.busy = false; this.face = !!r; this.seen = performance.now(); if (r) this.box = { x: r.fx, y: r.fy, w: r.fw, t: this.seen }; if (!r || !this.on) return;
    // mata ketutup tangan: jangan percaya hasilnya, arah terakhir ditahan sebentar
    if (this.covered?.(r)) { this.shut = false; this.occ = true; return; } this.occ = false; this.good = performance.now();
    // kedip: dibanding kebiasaan mata orangnya, karena tiap mata beda sipitnya
    if (r.blink < this.b0) this.b0 += (r.blink - this.b0) * .3; else if (r.blink < this.b0 + .2) this.b0 += (r.blink - this.b0) * .02;
    this.shut = r.blink > Math.max(.36, this.b0 + (this.shut ? .2 : .28)); if (this.shut) { this.bl = performance.now(); return; } // arah lirikan diabaikan selama merem
    if (!this.c) {
      if (performance.now() < this.calAt) return; this.cal.push(r); if (this.cal.length < 20) return;
      const m = k => this.cal.map(q => q[k]).sort((a, b) => a - b)[10], mx = m('x'), dev = this.cal.map(q => Math.abs(q.x - mx)).sort((a, b) => a - b)[14];
      if (dev > 4 && this.tries++ < 3) { this.cal.splice(0, 12); return; } /* matanya masih jalan-jalan, ambil lagi */
      this.c = { x: Math.max(-10, Math.min(10, m('x'))), y: m('y') }; this.x = this.y = 0; this.say('Siap! Miringin kepala buat belok', 1); this.done?.(); return;
    }
    this.tx = r.x - this.c.x; this.ty = r.y - this.c.y;
    if (Math.abs(this.tx) < 5) this.c.x += this.tx * .004; // titik tengah ikut pelan kalau posisi duduk geser
  }
  tick(now, dt) { // dipanggil tiap frame
    const cl = this.on && this.face && (this.shut || now - this.bl < 90) ? 1 : 0; this.lid += (cl - this.lid) * (1 - Math.exp(-(cl ? 45 : 22) * dt)); // merem cepat, melek agak pelan
    if (!this.on) return;
    if (!this.busy && this.v.readyState >= 2 && now - (this.lt || 0) > (this.slow ? 95 : 45)) {
      this.busy = true; this.lt = now;
      createImageBitmap(this.v, { resizeWidth: 320, resizeHeight: Math.round(320 * this.v.videoHeight / this.v.videoWidth) || 240 }).then(img => this.w.postMessage({ img, t: performance.now() }, [img]), () => { this.busy = false; });
    }
    const ok = this.c && now - (this.good || 0) < 650, k = 1 - Math.exp(-11 * dt); this.x += ((ok ? this.tx || 0 : 0) - this.x) * (1 - Math.exp(-14 * dt)); this.y += ((ok ? this.ty || 0 : 0) - this.y) * k;
    // zona diam di tengah, makin jauh lirikannya makin cepat beloknya
    const f = (v, dz, w) => { const a = Math.abs(v) - dz; return a <= 0 ? 0 : Math.sign(v) * Math.min(1, Math.pow(a / w, 1.25)); };
    // goyangan kepala pas ngayun tangan cuma di bawah 8 derajat, jadi baru belok lewat 10. Penuh di 32
    this.outX = f(this.x, 10, 22); this.outY += ((Math.abs(this.x) > 12 ? 0 : f(this.y, .2, .35)) - this.outY) * (1 - Math.exp(-7 * dt)); // pas kepala miring, bacaan matanya kacau jadi dilurusin
  }
  get rate() { return this.outX * 2.1 * SENS[this.sens][1]; }
}
