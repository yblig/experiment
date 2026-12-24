// voice-worklet.js: pengubah nada suara langsung (dua kepala baca di buffer berputar, saling menutupi sambungan)
class Pitch extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'ratio', defaultValue: 1, minValue: .4, maxValue: 2.5, automationRate: 'k-rate' }]; }
  constructor() { super(); this.n = 8192; this.b = new Float32Array(this.n); this.w = 0; this.p = 0; this.g = Math.round(sampleRate * .042); this.lv = 0; this.k = 0; }
  process([inp], [out], { ratio }) {
    const x = inp[0], o = out[0], r = ratio[0], n = this.n, g = this.g; if (!x) return true; let e = 0;
    for (let i = 0; i < x.length; i++) {
      this.b[this.w] = x[i]; e += x[i] * x[i]; let s = 0;
      for (let h = 0; h < 2; h++) { const ph = (this.p + h * .5) % 1, d = ph * g + 2, q = this.w - d + n, a = Math.floor(q), f = q - a; s += (this.b[a % n] * (1 - f) + this.b[(a + 1) % n] * f) * Math.sin(Math.PI * ph); }
      o[i] = s; this.w = (this.w + 1) % n; this.p += (1 - r) / g; this.p -= Math.floor(this.p);
    }
    this.lv = Math.max(Math.sqrt(e / x.length), this.lv * .92); if (++this.k % 12 === 0) this.port.postMessage(this.lv); return true;
  }
}
registerProcessor('pitch', Pitch);
