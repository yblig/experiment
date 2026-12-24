// eyes.js: kamera depan jadi pengendali tolehan. Belokin (atau miringin) kepala = belok, dongak/nunduk = lihat atas/bawah. Mata tetap natap layar.
// Gambar kamera cuma diolah di perangkat ini, gak dikirim atau disimpan.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const SENS = [['pelan', .65], ['sedang', 1], ['cepat', 1.5]];
export class Eyes {
  constructor(video) { this.v = video; this.on = false; this.face = false; this.x = this.y = this.yaw = this.roll = this.up = 0; this.t = { yaw: 0, roll: 0, up: 0 }; this.outX = this.outY = 0; this.lid = 0; this.b0 = .2; this.bl = 0; this.sens = 1; this.busy = false; this.say = () => { }; }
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
      const m = k => this.cal.map(q => q[k]).sort((a, b) => a - b)[10], my = m('yaw'), dev = this.cal.map(q => Math.abs(q.yaw - my)).sort((a, b) => a - b)[14];
      if (dev > 4 && this.tries++ < 3) { this.cal.splice(0, 12); return; } // kepalanya masih gerak, ambil lagi
      this.c = { yaw: my, roll: Math.max(-10, Math.min(10, m('roll'))), up: m('up') }; this.yaw = this.roll = this.up = 0; this.t = { yaw: 0, roll: 0, up: 0 }; this.say('Siap! Belokin kepala buat nengok', 1); this.done?.(); return;
    }
    for (const k of ['yaw', 'roll', 'up']) { this.t[k] = r[k] - this.c[k]; if (Math.abs(this.t[k]) < 5) this.c[k] += this.t[k] * .004; } // titik tengah ikut pelan kalau posisi duduk geser
  }
  tick(now, dt) { // dipanggil tiap frame
    const cl = this.on && this.face && (this.shut || now - this.bl < 90) ? 1 : 0; this.lid += (cl - this.lid) * (1 - Math.exp(-(cl ? 45 : 22) * dt)); // merem cepat, melek agak pelan
    if (!this.on) return;
    if (!this.busy && this.v.readyState >= 2 && now - (this.lt || 0) > (this.slow ? 95 : 45)) {
      this.busy = true; this.lt = now;
      createImageBitmap(this.v, { resizeWidth: 320, resizeHeight: Math.round(320 * this.v.videoHeight / this.v.videoWidth) || 240 }).then(img => this.w.postMessage({ img, t: performance.now() }, [img]), () => { this.busy = false; });
    }
    const ok = this.c && now - (this.good || 0) < 650, k = 1 - Math.exp(-13 * dt); for (const q of ['yaw', 'roll', 'up']) this[q] += ((ok ? this.t[q] : 0) - this[q]) * k;
    // zona diam di tengah: pas ngayun tangan kepala ikut goyang sampai 7 derajat, itu jangan dihitung
    const f = (v, dz, w) => { const a = Math.abs(v) - dz; return a <= 0 ? 0 : Math.sign(v) * Math.min(1, Math.pow(a / w, 1.2)); };
    const tilt = f(this.roll, 11, 20), turn = Math.abs(this.roll) > 15 ? 0 : f(this.yaw, 8.5, 15); this.outX = Math.max(-1, Math.min(1, tilt + turn)); this.x = Math.abs(this.roll) > Math.abs(this.yaw) ? this.roll : this.yaw;
    this.outY += (f(this.up, 7, 13) - this.outY) * (1 - Math.exp(-8 * dt)); this.y = this.up;
  }
  get rate() { return this.outX * 2.1 * SENS[this.sens][1]; }
}
