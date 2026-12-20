// Playback + recording engine for the dubbing studio.
// One AudioContext drives everything: background track, optional original-voice guide,
// every recorded take, and the microphone recorder (AudioWorklet, sample-accurate).

const WORKLET = `
class Rec extends AudioWorkletProcessor {
  constructor(){ super(); this.on = false; this.buf = []; this.n = 0; this.start = 0;
    this.port.onmessage = e => { if (e.data === 'start') { this.on = true; this.buf = []; this.n = 0; this.start = -1; }
      else if (e.data === 'stop') { this.flush(); this.on = false; this.port.postMessage({ end: true }); } }; }
  flush(){ if (!this.n) return; const out = new Float32Array(this.n); let o = 0; for (const b of this.buf) { out.set(b, o); o += b.length; }
    this.port.postMessage({ chunk: out, frame: this.start }, [out.buffer]); this.buf = []; this.n = 0; this.start = -1; }
  process(inputs){ const ch = inputs[0] && inputs[0][0];
    if (this.on && ch) { if (this.start < 0) this.start = currentFrame; this.buf.push(ch.slice(0)); this.n += ch.length;
      let lvl = 0; for (let i = 0; i < ch.length; i += 4) lvl = Math.max(lvl, Math.abs(ch[i]));
      this.port.postMessage({ level: lvl });
      if (this.n >= 8192) this.flush(); }
    return true; }
}
registerProcessor('rec', Rec);`;

export function int16ToFloat(i16) {
  const f = new Float32Array(i16.length);
  for (let i = 0; i < i16.length; i++) f[i] = i16[i] / 32768;
  return f;
}
export function floatToInt16(f) {
  const o = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) { const v = Math.max(-1, Math.min(1, f[i])); o[i] = v * 32767; }
  return o;
}

class Engine {
  constructor() {
    this.ctx = null;
    this.bg = null; this.vo = null;
    this.takes = new Map();          // segId -> AudioBuffer
    this.sources = [];
    this.playing = false;
    this.from = 0; this.t0 = 0;
    this.mix = { bg: 1, guide: 0, dub: 1 };
    this.video = null;
    this.onLevel = null;
    this.mic = null;
    this.latency = 0; // extra user calibration (s)
  }

  ensure() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C({ latencyHint: 'interactive', sampleRate: 48000 });
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    return this.ctx;
  }

  /** Build stereo AudioBuffers from interleaved Int16 data. */
  bufferFromInt16(i16, sr, channels = 2) {
    const ctx = this.ensure();
    const n = Math.floor(i16.length / channels);
    const b = ctx.createBuffer(channels, n, sr);
    for (let c = 0; c < channels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = i16[i * channels + c] / 32768;
    }
    return b;
  }
  bufferFromFloat(f, sr) {
    const b = this.ensure().createBuffer(1, Math.max(1, f.length), sr);
    b.getChannelData(0).set(f);
    return b;
  }

  setTracks({ bg, vo }) { this.bg = bg; this.vo = vo; }
  setTake(segId, buf) { if (buf) this.takes.set(segId, buf); else this.takes.delete(segId); }
  clearTakes() { this.takes.clear(); }

  outLatency() { const c = this.ctx; return (c?.outputLatency || 0) + (c?.baseLatency || 0); }

  /** position on the timeline (seconds) of what the user hears right now */
  position() {
    if (!this.playing) return this.from;
    return this.from + (this.ctx.currentTime - this.t0) - this.outLatency();
  }

  /**
   * Start playback at `from`. segments: [{id,start,end}], takeOffsets: segId -> seconds.
   * skipSeg: segment id whose take must stay silent (while re-recording it).
   */
  play(from, { segments = [], takeInfo = {}, skipSeg = null, guideOnly = null, bgGain = null, noTakes = false } = {}) {
    this.stop(false);
    const ctx = this.ensure();
    this.from = Math.max(0, from);
    this.t0 = ctx.currentTime + 0.08;
    const add = (buf, gain, offsetInBuf, when) => {
      if (!buf || gain <= 0) return;
      const s = ctx.createBufferSource(); s.buffer = buf;
      const g = ctx.createGain(); g.gain.value = gain;
      s.connect(g).connect(this.master);
      if (offsetInBuf >= buf.duration) return;
      if (offsetInBuf < 0) s.start(when - offsetInBuf, 0); else s.start(when, offsetInBuf);
      this.sources.push(s);
    };
    add(this.bg, bgGain != null ? bgGain : this.mix.bg, this.from, this.t0);
    const guide = guideOnly != null ? guideOnly : this.mix.guide;
    add(this.vo, guide, this.from, this.t0);
    for (const seg of noTakes ? [] : segments) {
      if (seg.id === skipSeg) continue;
      const buf = this.takes.get(seg.id);
      if (!buf) continue;
      const info = takeInfo[seg.id] || {};
      const startAt = seg.start + (info.offset || 0);
      const endAt = startAt + buf.duration;
      if (endAt <= this.from) continue;
      add(buf, this.mix.dub * (info.gain ?? 1), this.from - startAt, this.t0);
    }
    this.playing = true;
    if (this.video) {
      const v = this.video;
      v.currentTime = this.from;
      const go = () => { if (this.playing) v.play().catch(() => {}); };
      setTimeout(go, Math.max(0, (this.t0 - ctx.currentTime + this.outLatency()) * 1000));
      this._sync = setInterval(() => {
        if (!this.playing || v.paused) return;
        const want = this.position();
        const drift = v.currentTime - want;
        if (Math.abs(drift) > 0.25) v.currentTime = want;
        else v.playbackRate = Math.abs(drift) > 0.04 ? (drift > 0 ? 0.97 : 1.03) : 1;
      }, 200);
    }
  }

  stop(resetVideo = true) {
    for (const s of this.sources) { try { s.stop(); } catch { /* already stopped */ } }
    this.sources = [];
    if (this.playing) this.from = Math.max(0, this.position());
    this.playing = false;
    clearInterval(this._sync);
    if (this.video) { this.video.pause(); this.video.playbackRate = 1; if (resetVideo) this.video.currentTime = this.from; }
  }

  seek(t) { const was = this.playing; this.stop(false); this.from = Math.max(0, t); if (this.video) this.video.currentTime = this.from; return was; }

  async openMic(echoCancel = true) {
    const ctx = this.ensure();
    if (this.mic) return this.mic;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Mic gak tersedia di perangkat ini');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: echoCancel, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
    });
    if (!this._workletReady) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
      await ctx.audioWorklet.addModule(url);
      this._workletReady = true;
    }
    const src = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'rec', { numberOfInputs: 1, numberOfOutputs: 0 });
    src.connect(node);
    this.mic = { stream, src, node, echoCancel };
    node.port.onmessage = e => this._onMic(e.data);
    return this.mic;
  }

  closeMic() {
    if (!this.mic) return;
    this.mic.stream.getTracks().forEach(t => t.stop());
    try { this.mic.src.disconnect(); } catch { /* ignore */ }
    this.mic = null;
  }

  _onMic(m) {
    if (m.level != null) { this.onLevel?.(m.level); return; }
    if (m.chunk && this._rec) this._rec.chunks.push(m);
    if (m.end && this._rec) { const r = this._rec; this._rec = null; r.resolve(r.chunks); }
  }

  /**
   * Record over a time range. Plays from (start - preroll) and captures the mic until `end + tail`.
   * Returns Float32Array of mono samples aligned so index 0 == timeline `start`.
   */
  async record(start, end, opts) {
    const { preroll = 1.5, tail = 0.4, onTick, segments, takeInfo, skipSeg, guide = 0 } = opts;
    const mic = await this.openMic(opts.echoCancel ?? true);
    const ctx = this.ctx;
    const from = Math.max(0, start - preroll);
    this.play(from, { segments, takeInfo, skipSeg, guideOnly: guide });
    const t0 = this.t0;
    const chunksP = new Promise(resolve => { this._rec = { chunks: [], resolve }; });
    mic.node.port.postMessage('start');
    const stopAt = t0 + (end + tail - from);
    let endOverride = null;
    this._finish = false;
    await new Promise(resolve => {
      const tick = () => {
        if (!this._rec) return resolve();
        const now = ctx.currentTime;
        onTick?.(this.position());
        if (now >= stopAt || this._abort) return resolve();
        if (this._finish) { endOverride = Math.max(start + 0.3, this.position()); return resolve(); }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const aborted = this._abort; this._abort = false;
    mic.node.port.postMessage('stop');
    const chunks = await chunksP;
    this.stop(false);
    if (aborted) return null;
    // stitch by absolute frame index
    const sr = ctx.sampleRate;
    if (!chunks.length) return { data: new Float32Array(0), sampleRate: sr };
    const firstFrame = chunks[0].frame;
    const lastChunk = chunks[chunks.length - 1];
    const total = lastChunk.frame + lastChunk.chunk.length - firstFrame;
    const all = new Float32Array(total);
    for (const c of chunks) all.set(c.chunk, c.frame - firstFrame);
    // frame where timeline `start` was heard, plus a guess of mic input delay
    const heardStartCtx = t0 + (start - from) + this.outLatency() + 0.03 + this.latency;
    const startIdx = Math.round(heardStartCtx * sr) - firstFrame;
    const len = Math.round(((endOverride ?? end) + tail - start) * sr);
    const out = new Float32Array(Math.max(0, len));
    for (let i = 0; i < out.length; i++) { const j = startIdx + i; if (j >= 0 && j < all.length) out[i] = all[j]; }
    return { data: out, sampleRate: sr, end: endOverride ?? end };
  }

  finishRecording() { this._finish = true; }
  abortRecording() { this._abort = true; }
}

export const engine = new Engine();
