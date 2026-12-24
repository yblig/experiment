// voice.js: mikrofon -> pengubah nada (pelari cempreng ala chipmunk, monster berat) -> dikirim ke temen satu room.
import { audioCtx, audioOut } from './audio.js';
export const RATIO = { survivor: 1.65, monster: .62 };
export class Voice {
  constructor() { this.on = false; this.level = 0; this.role = 'survivor'; this.remote = new Map(); }
  async start() {
    const c = audioCtx(); if (!c?.audioWorklet || !navigator.mediaDevices?.getUserMedia) throw new Error('Browser ini gak dukung voice chat');
    try { this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { throw new Error(e.name === 'NotFoundError' ? 'Mikrofonnya gak ketemu' : 'Mikrofon gak dapet izin. Buka lewat Chrome ya'); }
    if (!this.loaded) { await c.audioWorklet.addModule(new URL('./voice-worklet.js', import.meta.url)); this.loaded = true; }
    this.src = c.createMediaStreamSource(this.mic); this.fx = new AudioWorkletNode(c, 'pitch', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
    this.fx.port.onmessage = e => { this.level = this.on ? Math.min(1, Math.max(0, e.data - .012) * 9) : 0; };
    // berat = bass dinaikin, cempreng = bass dibuang
    this.eq = c.createBiquadFilter(); this.gain = c.createGain(); this.gain.gain.value = 1.5; this.out ||= c.createMediaStreamDestination();
    this.src.connect(this.fx).connect(this.eq).connect(this.gain).connect(this.out); this.on = true; this.setRole(this.role);
  }
  setRole(r) { this.role = r; if (!this.fx) return; const m = r === 'monster'; this.fx.parameters.get('ratio').value = RATIO[r]; this.eq.type = m ? 'lowshelf' : 'highpass'; this.eq.frequency.value = m ? 190 : 260; this.eq.gain.value = m ? 9 : 0; }
  get stream() { this.out ||= audioCtx().createMediaStreamDestination(); return this.out.stream; } // tetap ada walau mic mati, jadi bisa dinyalain belakangan
  stop() { this.on = false; this.level = 0; this.mic?.getTracks().forEach(t => t.stop()); this.src?.disconnect(); this.fx?.disconnect(); this.fx = null; }
  // rekam 3 detik terus diputar balik, biar bisa denger suara sendiri tanpa dengung
  async test() { const m = new MediaRecorder(this.stream), d = []; m.ondataavailable = e => d.push(e.data); m.start(); await new Promise(r => setTimeout(r, 3000)); await new Promise(r => { m.onstop = r; m.stop(); }); const b = await audioCtx().decodeAudioData(await new Blob(d).arrayBuffer()), s = audioCtx().createBufferSource(); s.buffer = b; s.connect(audioOut()); s.start(); return b; }
  // suara temen: posisi dan jarak ngikutin badannya di game
  add(id, stream) {
    this.drop(id); const c = audioCtx(), el = new Audio(); el.srcObject = stream; el.muted = true; el.play().catch(() => { }); // Chrome butuh elemen ini supaya aliran jauhnya jalan
    const s = c.createMediaStreamSource(stream), g = c.createGain(), p = c.createStereoPanner(), a = c.createAnalyser(); a.fftSize = 512; s.connect(a); s.connect(g).connect(p).connect(audioOut()); this.remote.set(id, { el, s, g, p, a, d: new Float32Array(512) });
  }
  drop(id) { const r = this.remote.get(id); if (r) { r.s.disconnect(); r.g.disconnect(); r.el.srcObject = null; this.remote.delete(id); } }
  place(id, dist, pan) { const r = this.remote.get(id); if (!r) return 0; const t = audioCtx().currentTime; r.g.gain.setTargetAtTime(Math.max(.1, 1.5 / (1 + (dist / 7) ** 2)), t, .1); r.p.pan.setTargetAtTime(pan, t, .1); r.a.getFloatTimeDomainData(r.d); let e = 0; for (const v of r.d) e += v * v; return Math.min(1, Math.sqrt(e / 512) * 7); }
}
