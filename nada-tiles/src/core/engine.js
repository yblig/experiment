// Nada Tiles gameplay engine: 4-lane falling tiles on a canvas, synced to the
// Web Audio clock. Handles input (multi-touch, holds), judgement, fail/revive,
// pause/countdown, piano playback, and every visual effect.
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';
import { playChord, playPiano, playHit } from './piano.js';
import { THEMES, JOURNEY, mixHex, hexToRgb } from './themes.js';

const LANES = 4;
const WIN_PERFECT = 0.075, WIN_GREAT = 0.15, LATE = 0.17;
const POINTS = { perfect: 3, great: 2, cool: 1 };
const JUDGE_TEXT = { perfect: 'PERFECT', great: 'GREAT', cool: 'COOL' };
const JUDGE_COLOR = { perfect: '#ffe66d', great: '#7df9ff', cool: '#ffffff' };

// Tile skins: body gradient stops, edge colour, hold-rail colour.
export const SKINS = {
  classic: { name: 'Klasik', body: ['#2a2845', '#0d0c1d', '#05040d'], edge: 'rgba(255,255,255,0.18)' },
  neon:    { name: 'Neon',   body: ['#3b0d6b', '#1a0638', '#0a0220'], edge: '#3fe0ff', glowEdge: true },
  candy:   { name: 'Permen', body: ['#ff9ed2', '#c86bff', '#7b2ff7'], edge: 'rgba(255,255,255,0.7)' },
  glass:   { name: 'Kaca',   body: ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0.18)'], edge: 'rgba(255,255,255,0.9)' },
  gold:    { name: 'Emas',   body: ['#ffe9a0', '#d4a017', '#7a5200'], edge: '#fff4c2' },
  rainbow: { name: 'Pelangi', body: ['#ff6b9a', '#b5179e', '#3a0ca3'], edge: 'rgba(255,255,255,0.6)',
    lanes: [['#ff8fab', '#e5383b', '#660708'], ['#ffd166', '#f77f00', '#6a3500'], ['#80ffdb', '#06d6a0', '#03543f'], ['#a0c4ff', '#4361ee', '#10002b']] }
};
const FEVER_AT = 30;

const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(canvas, song, buffer, opts = {}) {
    this.canvas = canvas;
    this.ctx2d = canvas.getContext('2d');
    this.song = song;
    this.buffer = buffer;
    this.opts = { speed: 1, noFail: false, latency: 0, hitSound: false, hitSoundType: 'tick', autoplay: false, startAt: 0, revives: 1, rate: 1, mirror: false, random: false, hidden: false, lives: 1, skin: 'classic', bgDim: 0, showTiming: true, endless: false, focus: false, autoStart: false, ...opts };
    this.lap = 1; this.log = [];
    this.keyHint = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
    this.rate = this.opts.rate || 1;
    this.skin = SKINS[this.opts.skin] || SKINS.classic;
    this.emit = opts.onEvent || (() => {});
    this.actx = audio.ctx;
    // Lane modifiers: mirror flips the chart, random shuffles lanes for this run.
    let perm = [0, 1, 2, 3];
    if (this.opts.random) { do { perm = [0, 1, 2, 3].sort(() => Math.random() - 0.5); } while (perm.every((v, i) => v === i)); }
    if (this.opts.mirror) perm = perm.map(v => 3 - v);
    this.notes = song.notes.map((n, i) => ({ ...n, l: perm[n.l] ?? n.l, i, hit: false, missed: false, judge: null, holdP: 0, holding: false, hitAt: 0 }))
      .sort((a, b) => a.t - b.t || a.l - b.l);
    this.livesLeft = Math.max(1, this.opts.lives | 0); this.fever = false; this.feverT = 0;
    this.acc = (song.acc || []).slice().sort((a, b) => a.t - b.t);
    this.accIdx = 0;
    this.tileDur = song.tileDur || 0.24;
    this.state = 'ready';
    this.score = 0; this.combo = 0; this.maxCombo = 0;
    this.counts = { perfect: 0, great: 0, cool: 0, miss: 0 };
    this.revivesLeft = this.opts.revives;
    this.particles = []; this.rings = []; this.popups = []; this.laneFlash = [0, 0, 0, 0]; this.wrongFlash = [];
    this.pointers = new Map();
    this.shake = 0; this.beatPulse = 0; this.energy = 0;
    this.judgeAnim = null;
    this.starsEarned = 0; this.starAnim = [0, 0, 0];
    this.view = 0;               // extra scroll offset in seconds (fail rewind animation)
    this.journey = JOURNEY[song.theme] || JOURNEY.neon;
    this.palette = { from: this.journey[0], to: this.journey[0], t: 1 };
    this.bokeh = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), r: 4 + Math.random() * 26, s: 0.01 + Math.random() * 0.04, a: 0.05 + Math.random() * 0.18 }));
    this.starsBg = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: Math.random() * 1.6 + 0.3, tw: Math.random() * 6 }));
    this.skyline = Array.from({ length: 22 }, (_, i) => ({ w: 0.04 + Math.random() * 0.07, h: 0.06 + Math.random() * 0.2, win: Math.random() }));
    this.eq = new Float32Array(16);
    const coverSrc = song.cover || song.coverUrl;
    if (coverSrc) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { this.coverImg = im; }; im.src = coverSrc; }
    this.first = this.notes.length ? this.notes[0].t : 0;
    this.lastEnd = this.notes.reduce((m, n) => Math.max(m, n.t + (n.d || 0)), 0);
    this.songTimeFrozen = 0;
    this.src = null; this.analyser = null; this.freq = null;
    this.raf = 0; this.lastFrame = performance.now();
    this.destroyed = false;
    this.resize();
    this.prepareStart(this.opts.startAt || 0, true);
    this.bind();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------- geometry ----------
  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
    // Cap the backing store at ~2.1 MP: big tablets at 2x would otherwise push 4 MP per frame.
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.1e6 / (this.W * this.H))));
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
    this.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The soft background is drawn into a half-resolution layer and scaled up: same look, ~4x less fill work.
    const bs = 0.5;
    if (!this.bg) { this.bg = document.createElement('canvas'); this.bgCtx = this.bg.getContext('2d'); }
    this.bg.width = Math.max(1, Math.round(this.W * bs)); this.bg.height = Math.max(1, Math.round(this.H * bs));
    this.bgCtx.setTransform(bs, 0, 0, bs, 0, 0);
    // Playfield: full width on phones/tablets in portrait, a centred column when very wide.
    this.fieldW = Math.min(this.W, this.H * 1.25);
    this.x0 = (this.W - this.fieldW) / 2;
    this.laneW = this.fieldW / LANES;
    this.hitY = this.H * 0.8;
    this.pps = this.H * 0.92 * this.opts.speed;
    this.tileH = Math.max(this.tileDur * this.pps, this.H * 0.12);
  }

  // ---------- timing ----------
  latency() { return (this.opts.latency || 0) / 1000 + (this.actx.outputLatency || this.actx.baseLatency || 0); }
  songTime() {
    if (this.state === 'playing' || this.state === 'ending') return (this.actx.currentTime - this.startCtx - this.latency()) * this.rate;
    return this.songTimeFrozen;
  }

  prepareStart(fromTime, skipBefore = false) {
    // Freeze so that the first upcoming tile rests on the hit line, waiting for a tap.
    // When starting mid-song (editor "Tes Main"), earlier tiles are skipped, not missed.
    if (skipBefore) {
      for (const n of this.notes) n.skip = n.t < fromTime - 0.001;
      const firstPlay = this.notes.find(n => !n.skip);
      this.first = firstPlay ? firstPlay.t : this.first;
    }
    const next = this.notes.find(n => !n.hit && !n.skip && n.t >= fromTime - 0.001);
    this.startNote = next || null;
    this.songTimeFrozen = next ? next.t : fromTime;
    this.state = next ? 'ready' : 'done';
    if (next && this.opts.autoStart && !this.opts.autoplay) this.startCountdown(next.t - 1.6);
  }

  startCountdown(at) {
    this.songTimeFrozen = at;
    this.state = 'countdown';
    this.countStart = performance.now();
    this.lastCount = -1;
    audio.play('count');
  }

  startAudio(at) {
    const ctx = this.actx;
    this.stopAudio();
    const lead = 0.06;
    this.startCtx = ctx.currentTime + lead - at / this.rate;
    if (this.buffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.buffer;
      src.playbackRate.value = this.rate;
      const g = ctx.createGain(); g.gain.value = 1;
      if (!this.analyser) { this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 64; this.freq = new Uint8Array(this.analyser.frequencyBinCount); }
      src.connect(g); g.connect(audio.musicBus); g.connect(this.analyser);
      const off = Math.max(0, at);
      src.start(ctx.currentTime + lead + Math.max(0, -at) / this.rate, off);
      this.src = src; this.srcGain = g;
    }
    this.accIdx = this.acc.findIndex(a => a.t >= at - 0.01);
    if (this.accIdx < 0) this.accIdx = this.acc.length;
  }
  stopAudio(fade = 0) {
    if (!this.src) return;
    const ctx = this.actx, s = this.src, g = this.srcGain;
    try {
      if (fade > 0) {
        const t = ctx.currentTime;
        s.playbackRate.cancelScheduledValues(t);
        s.playbackRate.setValueAtTime(this.rate, t);
        s.playbackRate.linearRampToValueAtTime(0.15 * this.rate, t + fade);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(0, t + fade);
        s.stop(t + fade + 0.05);
      } else s.stop();
    } catch { /* already stopped */ }
    this.src = null;
  }

  begin() {
    if (this.state !== 'ready') return;
    const at = this.songTimeFrozen;
    this.state = 'playing';
    this.startAudio(at);
    if (!this.started) { this.started = true; this.emit('start'); }
  }

  pause() {
    if (this.state !== 'playing') return false;
    this.songTimeFrozen = this.songTime();
    this.stopAudio();
    this.releaseAll();
    this.state = 'paused';
    this.emit('pause');
    return true;
  }
  resume() {
    if (this.state !== 'paused') return;
    this.state = 'countdown';
    this.countStart = performance.now();
    audio.play('count');
  }

  revive() {
    if (this.state !== 'failed' || this.revivesLeft <= 0) return false;
    this.revivesLeft--;
    this.livesLeft = Math.max(1, this.opts.lives | 0);
    const back = Math.max(this.first, this.failTime - 2.2);
    for (const n of this.notes) if (n.t >= back - 0.001) { n.hit = false; n.missed = false; n.judge = null; n.holdP = 0; n.holding = false; }
    this.wrongFlash = []; this.view = 0; this.failNote = null;
    this.prepareStart(back);
    this.emit('revived');
    return true;
  }

  restart() {
    for (const n of this.notes) Object.assign(n, { hit: false, missed: false, judge: null, holdP: 0, holding: false });
    this.score = 0; this.combo = 0; this.maxCombo = 0; this.counts = { perfect: 0, great: 0, cool: 0, miss: 0 };
    this.livesLeft = Math.max(1, this.opts.lives | 0); this.fever = false; this.early = 0; this.late = 0;
    this.revivesLeft = this.opts.revives; this.starsEarned = 0; this.starAnim = [0, 0, 0];
    this.palette = { from: this.journey[0], to: this.journey[0], t: 1 };
    this.particles = []; this.rings = []; this.popups = []; this.wrongFlash = []; this.view = 0; this.failNote = null;
    this.stopAudio();
    this.prepareStart(this.opts.startAt || 0, true);
  }

  // ---------- input ----------
  bind() {
    const c = this.canvas;
    this.onDown = (e) => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ } this.press(e); };
    this.onUp = (e) => { e.preventDefault(); this.release(e.pointerId); };
    this.onResize = () => this.resize();
    // Hardware keyboards (laptops, iPad keyboards). Match on the physical key (e.code) so
    // Caps Lock / Shift / other layouts still work, with e.key as a fallback.
    const CODES = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, KeyA: 0, KeyS: 1, KeyL: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
    const KEYS = { d: 0, f: 1, j: 2, k: 3, a: 0, s: 1, l: 3, arrowleft: 0, arrowdown: 1, arrowup: 2, arrowright: 3 };
    this.keysDown = new Set();
    this.onKey = (e) => {
      if ((e.code === 'Space' || e.code === 'Enter') && e.type === 'keydown' && this.state === 'ready' && !this.opts.autoplay) {
        // Space / Enter taps the MULAI tile(s)
        e.preventDefault(); this.keyHint = true;
        const starters = this.notes.filter(n => !n.hit && !n.skip && Math.abs(n.t - this.songTimeFrozen) < 0.01);
        if (starters.length) { this.begin(); starters.forEach(n => this.hitNote(n, 0, 'keystart' + n.l)); }
        return;
      }
      const lane = CODES[e.code] ?? KEYS[(e.key || '').toLowerCase()];
      if (lane == null || this.opts.autoplay) return;
      e.preventDefault(); e.stopPropagation();
      const id = 'key' + (e.code || e.key);
      this.keyHint = true;
      if (e.type === 'keydown') {
        if (this.keysDown.has(id)) return;           // ignore auto-repeat (some iPad keyboards don't set e.repeat)
        this.keysDown.add(id);
        this.pressAt(lane, this.hitY - this.tileH / 2, id);
      } else { this.keysDown.delete(id); this.release(id); }
    };
    this.onBlur = () => { for (const id of this.keysDown) this.release(id); this.keysDown.clear(); };
    document.addEventListener('keydown', this.onKey, true);
    document.addEventListener('keyup', this.onKey, true);
    window.addEventListener('blur', this.onBlur);
    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointerup', this.onUp);
    c.addEventListener('pointercancel', this.onUp);
    window.addEventListener('resize', this.onResize);
  }
  releaseAll() { for (const id of [...this.pointers.keys()]) this.release(id); }

  press(e) {
    if (this.opts.autoplay) return;
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < this.x0 - 10 || x > this.x0 + this.fieldW + 10) return;
    const lane = clamp(Math.floor((x - this.x0) / this.laneW), 0, LANES - 1);
    this.pressAt(lane, y, e.pointerId);
  }

  pressAt(lane, y, pointerId) {
    const e = { pointerId };
    this.laneFlash[lane] = 1;
    if (this.state === 'ready') {
      // Only the start tile(s) begin the song.
      const starters = this.notes.filter(n => !n.hit && !n.skip && Math.abs(n.t - this.songTimeFrozen) < 0.01);
      const s = starters.find(n => n.l === lane);
      if (s) { this.begin(); this.hitNote(s, 0, e.pointerId); }
      return;
    }
    if (this.state !== 'playing') return;
    const now = this.songTime();
    let best = null;
    for (const n of this.notes) {
      if (n.t - now > 0.7) break;
      if (n.l !== lane || n.hit || n.missed || n.skip) continue;
      const dt = now - n.t;
      const yb = this.yFor(n.t, now), yt = yb - this.noteHeight(n);
      const inRect = y >= yt - 24 && y <= yb + 30;
      if ((dt >= -0.55 && dt <= LATE + 0.04 && inRect) || Math.abs(dt) <= WIN_GREAT) { best = n; break; }
    }
    if (best) { this.hitNote(best, now - best.t, e.pointerId); return; }
    // Forgiveness: taps on a lane that was just hit / is holding, or with a tile close by, don't count.
    const recent = this.notes.some(n => n.l === lane && ((n.hit && now - n.hitAt < 0.14) || n.holding));
    const soon = this.notes.some(n => n.l === lane && !n.hit && !n.skip && n.t - now > 0 && n.t - now < 0.8);
    if (recent || soon) return;
    this.wrongTap(lane, y, now);
  }

  release(pid) {
    const p = this.pointers.get(pid);
    this.pointers.delete(pid);
    if (!p || !p.hold) return;
    const n = p.hold;
    if (!n.holding) return;
    n.holding = false;
    this.finishHold(n, false);
  }

  hitNote(n, dt, pid) {
    const adt = Math.abs(dt);
    const judge = adt <= WIN_PERFECT ? 'perfect' : adt <= WIN_GREAT ? 'great' : 'cool';
    n.hit = true; n.judge = judge; n.hitAt = this.state === 'playing' ? this.songTime() : n.t;
    this.counts[judge]++;
    if (this.log.length < 3000) this.log.push({ t: n.t, dt: +dt.toFixed(3), j: judge[0] });
    this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (!this.fever && this.combo >= FEVER_AT) {
      this.fever = true; this.feverT = performance.now();
      this.popups.push({ text: 'FEVER! x2', x: this.W / 2, y: this.H * 0.4, t: performance.now(), big: true });
      audio.play('combo', { rate: 1.3 }); haptics.medium();
    }
    this.score += POINTS[judge] * (this.fever ? 2 : 1);
    const timing = judge === 'perfect' || dt === 0 ? '' : dt < 0 ? 'CEPAT' : 'LAMBAT';
    if (timing === 'CEPAT') this.early = (this.early || 0) + 1; else if (timing === 'LAMBAT') this.late = (this.late || 0) + 1;
    this.judgeAnim = { text: JUDGE_TEXT[judge], color: JUDGE_COLOR[judge], t: performance.now(), combo: this.combo, timing: this.opts.showTiming ? timing : '' };
    if (n.p != null) playChord(n.p, { vel: judge === 'perfect' ? 0.95 : 0.8, dur: (n.d || 0.6) / this.rate });
    else if (this.opts.hitSound) playHit(this.opts.hitSoundType);
    const cx = this.x0 + (n.l + 0.5) * this.laneW;
    this.burst(cx, this.hitY - this.tileH * 0.5, judge === 'perfect' ? 18 : 10, judge);
    this.rings.push({ x: cx, y: this.hitY - this.tileH * 0.5, t: performance.now(), c: JUDGE_COLOR[judge] });
    this.beatPulse = Math.min(1, this.beatPulse + 0.35);
    haptics.light();
    if (this.combo > 0 && this.combo % 50 === 0) {
      audio.play('combo', { rate: 1 + Math.min(0.5, this.combo / 500) });
      this.popups.push({ text: `${this.combo} COMBO!`, x: this.W / 2, y: this.H * 0.42, t: performance.now(), big: true });
      haptics.medium();
    }
    if (n.d) {
      n.holding = !this.opts.autoplay || true;
      if (pid != null) this.pointers.set(pid, { hold: n });
      else n.autoHold = true;
    }
  }

  finishHold(n, complete) {
    const now = this.songTime();
    n.holdP = clamp((now - n.t) / n.d, 0, 1);
    if (complete) n.holdP = 1;
    const bonus = Math.round(n.holdP * Math.max(1, n.d * 4));
    this.score += bonus;
    if (bonus > 0) this.popups.push({ text: `+${bonus}`, x: this.x0 + (n.l + 0.5) * this.laneW, y: this.hitY - this.tileH - 10, t: performance.now() });
    if (complete) { haptics.medium(); this.burst(this.x0 + (n.l + 0.5) * this.laneW, this.hitY - this.tileH * 0.6, 22, 'perfect'); }
    n.holdDone = true;
  }

  loseLife(lane, y) {
    // With extra lives a mistake costs a heart instead of the run.
    if (this.livesLeft > 1) {
      this.log.push({ t: this.songTime(), m: 1 });
      this.livesLeft--; this.combo = 0; this.fever = false; this.counts.miss++;
      this.wrongFlash.push({ lane, y, t: performance.now() });
      this.shake = 0.5; this.heartAnim = performance.now();
      audio.play('error'); haptics.error();
      return true;
    }
    return false;
  }

  wrongTap(lane, y, now) {
    if (!this.opts.noFail && this.loseLife(lane, y)) return;
    if (this.opts.noFail) {
      this.combo = 0; this.fever = false; this.counts.miss++;
      this.wrongFlash.push({ lane, y, t: performance.now() });
      haptics.light();
      return;
    }
    this.wrongFlash.push({ lane, y, t: performance.now(), stay: true });
    this.fail(now, null);
  }

  missNote(n, now) {
    n.missed = true;
    if (!this.opts.noFail && this.loseLife(n.l, this.hitY)) return;
    if (this.opts.noFail) {
      this.combo = 0; this.fever = false; this.counts.miss++;
      this.wrongFlash.push({ lane: n.l, y: this.hitY, t: performance.now() });
      return;
    }
    this.fail(now, n);
  }

  fail(now, note) {
    this.counts.miss++;
    this.log.push({ t: now, m: 1 });
    this.failTime = now; this.failNote = note;
    this.songTimeFrozen = now;
    this.state = 'failing';
    this.failAnimStart = performance.now();
    this.stopAudio(0.7);
    this.releaseAll();
    this.shake = 1;
    audio.play('fail');
    haptics.error();
    this.combo = 0; this.fever = false;
  }

  // ---------- effects ----------
  burst(x, y, n, judge) {
    const col = JUDGE_COLOR[judge] || '#fff';
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 380;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0, max: 0.4 + Math.random() * 0.45, r: 2 + Math.random() * 4, c: i % 3 ? col : '#ffffff', sq: Math.random() < 0.3 });
    }
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
  }

  // ---------- update ----------
  update(dt) {
    const now = this.songTime();
    if (this.state === 'countdown') {
      const el = (performance.now() - this.countStart) / 1000;
      const step = Math.floor(el);
      if (step !== this.lastCount && step < 3 && step > 0) { audio.play('count'); }
      this.lastCount = step;
      if (el >= 3) {
        this.state = 'playing';
        audio.play('go');
        this.startAudio(this.songTimeFrozen);
        if (!this.started) { this.started = true; this.emit('start'); }
      }
    }
    if (this.state === 'playing') {
      // accompaniment scheduler (piano songs)
      const ahead = now + (this.latency() + 0.3) * this.rate;
      while (this.accIdx < this.acc.length && this.acc[this.accIdx].t <= ahead) {
        const a = this.acc[this.accIdx++];
        const when = this.startCtx + a.t / this.rate;
        if (when >= this.actx.currentTime - 0.02) {
          (Array.isArray(a.p) ? a.p : [a.p]).forEach(p => playPiano(p, { when, vel: a.v ?? 0.3, dur: a.d || 0.5 }));
        }
      }
      for (const n of this.notes) {
        if (n.t > now + 0.2) break;
        if (n.skip) continue;
        if (this.opts.autoplay && !n.hit && !n.missed && n.t <= now) this.hitNote(n, 0, null);
        if (!n.hit && !n.missed) {
          const missAt = n.t + Math.max(LATE, (this.H - this.hitY) / this.pps * 0.85);
          if (now > missAt) { this.missNote(n, now); if (this.state !== 'playing') return; }
        }
      }
      for (const n of this.notes) {
        if (n.t > now) break;
        if (n.holding) {
          n.holdP = clamp((now - n.t) / n.d, 0, 1);
          if (Math.random() < 0.5) {
            const cx = this.x0 + (n.l + 0.5) * this.laneW;
            this.particles.push({ x: cx + (Math.random() - 0.5) * this.laneW * 0.5, y: this.hitY - this.tileH * 0.5, vx: (Math.random() - 0.5) * 60, vy: -160 - Math.random() * 200, life: 0, max: 0.5, r: 2 + Math.random() * 3, c: this.accentColor(), sq: false });
          }
          if (n.holdP >= 1) { n.holding = false; this.finishHold(n, true); for (const [k, p] of this.pointers) if (p.hold === n) this.pointers.delete(k); }
        }
      }
      // stars
      const prog = this.progress(now);
      const starAt = [1 / 3, 2 / 3, 0.999];
      while (this.starsEarned < 3 && prog >= starAt[this.starsEarned]) {
        this.starAnim[this.starsEarned] = performance.now();
        this.starsEarned++;
        audio.play('star');
        haptics.medium();
        const nextP = this.journey[Math.min(this.journey.length - 1, this.starsEarned)];
        this.palette = { from: this.currentPaletteId(), to: nextP, t: 0 };
        this.popups.push({ text: '★', x: this.W / 2, y: this.H * 0.35, t: performance.now(), big: true, star: true });
      }
      const allDone = this.notes.every(n => n.hit || n.missed || n.skip) && !this.notes.some(n => n.holding);
      if (allDone && now > this.lastEnd + 0.8) this.finish();
    }
    if (this.state === 'failing') {
      const el = (performance.now() - this.failAnimStart) / 1000;
      if (this.failNote) {
        // scroll back so the missed tile sits clearly above the hit line
        const target = Math.max(0, (this.failTime - this.failNote.t) + 0.25);
        this.view = target * easeOut(Math.min(1, el / 0.5));
      }
      if (el > 1.3) {
        this.state = 'failed';
        this.emit('failed', { canRevive: this.revivesLeft > 0, results: this.results(false) });
      }
    }
    // palette transition
    if (this.palette.t < 1) this.palette.t = Math.min(1, this.palette.t + dt / 1.6);
    // beat pulse
    const bpm = this.song.bpm || 120;
    const beatPos = (now - (this.song.offset || 0)) * bpm / 60;
    const ph = beatPos - Math.floor(beatPos);
    const onBeat = Math.exp(-ph * 6);
    this.beatPulse = Math.max(this.beatPulse * Math.pow(0.02, dt), this.state === 'playing' ? onBeat * 0.5 : 0);
    if (this.analyser && this.state === 'playing') {
      this.analyser.getByteFrequencyData(this.freq);
      let e = 0; for (let i = 0; i < this.freq.length; i++) { e += this.freq[i]; this.eq[i % 16] = this.eq[i % 16] * 0.6 + (this.freq[i] / 255) * 0.4; }
      this.energy = this.energy * 0.8 + (e / this.freq.length / 255) * 0.2;
    } else {
      for (let i = 0; i < 16; i++) this.eq[i] = this.eq[i] * Math.pow(0.05, dt) + (this.state === 'playing' ? this.beatPulse * 0.4 * Math.random() : 0);
    }
    // particles
    for (const p of this.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.vx *= 0.98; }
    this.particles = this.particles.filter(p => p.life < p.max);
    for (let i = 0; i < 4; i++) this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt * 4);
    this.shake = Math.max(0, this.shake - dt * 2.5);
  }

  progress(now) {
    const span = Math.max(0.001, this.lastEnd - this.first);
    return clamp((now - this.first) / span, 0, 1);
  }

  nextLap() {
    // Endless: same song again, 12% faster each lap. Score and combo carry on.
    this.lap++;
    this.opts.speed *= 1.12;
    this.resize();
    for (const n of this.notes) if (!n.skip) Object.assign(n, { hit: false, missed: false, judge: null, holdP: 0, holding: false, holdDone: false });
    this.particles = []; this.wrongFlash = [];
    this.stopAudio(0.4);
    this.popups.push({ text: `LAP ${this.lap} · LEBIH CEPAT!`, x: this.W / 2, y: this.H * 0.42, t: performance.now(), big: true });
    audio.play('crown'); haptics.success();
    this.startCountdown(this.first - 1.6);
  }

  finish() {
    if (this.opts.endless && this.state === 'playing' && !this.opts.autoplay) { this.nextLap(); return; }
    if (this.state === 'done') return;
    this.state = 'done';
    this.stopAudio(0.9);
    const r = this.results(true);
    if (r.fullCombo) { this.popups.push({ text: 'FULL COMBO!', x: this.W / 2, y: this.H * 0.45, t: performance.now(), big: true }); audio.play('crown'); }
    this.emit('done', r);
  }

  results(completed) {
    const total = this.notes.filter(n => !n.skip).length;
    const hit = this.counts.perfect + this.counts.great + this.counts.cool;
    const accuracy = total ? (this.counts.perfect * 1 + this.counts.great * 0.75 + this.counts.cool * 0.45) / total : 0;
    let crowns = 0;
    if (completed) crowns = accuracy >= 0.97 && this.counts.miss === 0 ? 3 : accuracy >= 0.9 ? 2 : accuracy >= 0.8 ? 1 : 0;
    const fullCombo = completed && this.counts.miss === 0 && total > 0 && hit >= total;
    return { score: this.score, ...this.counts, hit, total, maxCombo: this.maxCombo, accuracy, stars: this.starsEarned, crowns, completed, fullCombo, early: this.early || 0, late: this.late || 0, rate: this.rate, played: Math.max(0, this.songTime() - this.first), laps: this.lap, log: this.log, span: [this.first, this.lastEnd] };
  }

  // ---------- render ----------
  currentPaletteId() { return this.palette.t >= 1 ? this.palette.to : this.palette.from; }
  col(k, i) {
    const a = THEMES[this.palette.from], b = THEMES[this.palette.to];
    const ca = i == null ? a[k] : a[k][i], cb = i == null ? b[k] : b[k][i];
    return this.palette.t >= 1 ? cb : mixHex(ca, cb, this.palette.t);
  }
  accentColor() { return this.col('accent'); }

  yFor(t, now) { return this.hitY - (t - now - this.view) * this.pps; }
  noteHeight(n) { return n.d ? Math.max(this.tileH, n.d * this.pps) : this.tileH; }

  loop(ts) {
    if (this.destroyed) return;
    const dt = Math.min(0.05, (ts - this.lastFrame) / 1000);
    this.lastFrame = ts;
    this.update(dt);
    this.render(ts / 1000);
    this.raf = requestAnimationFrame(this.loop);
  }

  render(T) {
    const g = this.ctx2d, W = this.W, H = this.H;
    const now = this.songTime();
    g.save();
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 14 * this.shake, (Math.random() - 0.5) * 10 * this.shake);
    this.drawBackground(this.bgCtx, T, now);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.bg, -12, -12, W + 24, H + 24);
    if (this.opts.bgDim > 0) { g.fillStyle = `rgba(0,0,0,${this.opts.bgDim})`; g.fillRect(-12, -12, W + 24, H + 24); }
    if (this.fever) {
      const fa = 0.18 + 0.12 * Math.sin(T * 8);
      const fgr = g.createLinearGradient(0, 0, 0, H);
      fgr.addColorStop(0, `rgba(255,79,163,${fa})`); fgr.addColorStop(0.5, 'rgba(255,79,163,0)'); fgr.addColorStop(1, `rgba(255,210,63,${fa})`);
      g.fillStyle = fgr; g.fillRect(0, 0, W, H);
    }
    // lanes
    for (let i = 0; i < LANES; i++) {
      if (this.laneFlash[i] > 0) {
        const gr = g.createLinearGradient(0, H, 0, H * 0.3);
        gr.addColorStop(0, `rgba(255,255,255,${0.28 * this.laneFlash[i]})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(this.x0 + i * this.laneW, H * 0.3, this.laneW, H * 0.7);
      }
    }
    if (this.x0 > 1) {
      // side panels outside the playfield on wide screens
      g.fillStyle = 'rgba(5,3,20,0.45)';
      g.fillRect(0, 0, this.x0, H); g.fillRect(this.x0 + this.fieldW, 0, this.W - this.x0 - this.fieldW, H);
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.fillRect(Math.round(this.x0) - 1, 0, 2, H); g.fillRect(Math.round(this.x0 + this.fieldW) - 1, 0, 2, H);
    }
    g.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 1; i < LANES; i++) g.fillRect(Math.round(this.x0 + i * this.laneW) - 0.5, 0, 1, H);
    // hit line
    const hl = g.createLinearGradient(0, 0, W, 0);
    hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.5, `rgba(255,255,255,${0.25 + this.beatPulse * 0.3})`); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(0, this.hitY - 1, W, 2);

    // tiles
    const visTop = now + this.view + (this.hitY + this.tileH) / this.pps;
    for (const n of this.notes) {
      if (n.t > visTop + 0.1) break;
      if (n.skip) continue;
      const h = this.noteHeight(n);
      const yb = this.yFor(n.t, now);
      if (yb - h > H + 40 && !n.d) continue;
      if (yb - h > H + 40 && n.d && (n.holdDone || !n.holding)) continue;
      this.drawTile(g, n, yb, h, now, T);
    }
    // wrong taps
    for (const w of this.wrongFlash) {
      const el = (performance.now() - w.t) / 1000;
      if (!w.stay && el > 0.5) continue;
      const blink = w.stay ? (Math.floor(el * 6) % 2 === 0 ? 1 : 0.35) : 1 - el / 0.5;
      g.fillStyle = `rgba(255,59,92,${0.85 * blink})`;
      const yy = clamp(w.y - this.tileH / 2, 0, H - this.tileH);
      this.roundRect(g, this.x0 + w.lane * this.laneW + 3, yy, this.laneW - 6, this.tileH, 8); g.fill();
    }
    // rings
    for (const r of this.rings) {
      const el = (performance.now() - r.t) / 420;
      if (el > 1) continue;
      g.strokeStyle = r.c; g.globalAlpha = 1 - el; g.lineWidth = 4 * (1 - el) + 1;
      g.beginPath(); g.arc(r.x, r.y, 12 + easeOut(el) * this.laneW * 0.55, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
    }
    this.rings = this.rings.filter(r => performance.now() - r.t < 420);
    // particles
    g.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const a = 1 - p.life / p.max;
      g.globalAlpha = a; g.fillStyle = p.c;
      if (p.sq) { g.save(); g.translate(p.x, p.y); g.rotate(p.life * 8); g.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); g.restore(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    this.drawHud(g, now, T);
    g.restore();
    if (this.state === 'countdown') {
      const el = (performance.now() - this.countStart) / 1000;
      const n = 3 - Math.floor(el), f = el - Math.floor(el);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H * 0.45); const s = 1.6 - easeOut(f) * 0.6; g.scale(s, s);
      g.globalAlpha = 1 - f * 0.7;
      this.text(g, String(Math.max(1, n)), 0, 0, 96, '#fff', 'center', true);
      g.restore(); g.globalAlpha = 1;
    }
  }

  drawBackground(g, T, now) {
    const W = this.W, H = this.H;
    const gr = g.createLinearGradient(0, 0, W * 0.3, H);
    gr.addColorStop(0, this.col('bg', 0)); gr.addColorStop(0.55, this.col('bg', 1)); gr.addColorStop(1, this.col('bg', 2));
    g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
    if (this.coverImg) {
      // song artwork fills the background (cover-fit), tinted by the theme gradient
      const im = this.coverImg, s = Math.max(W / im.width, H / im.height) * (1.04 + this.beatPulse * 0.02);
      g.globalAlpha = 0.6;
      g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
      g.globalAlpha = 0.35; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    }
    const scene = THEMES[this.currentPaletteId()].scene;
    const pulse = this.beatPulse + this.energy * 0.8;
    // rays
    g.save(); g.translate(W / 2, H * 0.34); g.rotate(T * 0.05);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(-W * 0.12, -H); g.lineTo(W * 0.12, -H); g.closePath(); g.fill(); }
    g.restore();
    // glow orb
    const R = W * (0.32 + pulse * 0.06);
    const orb = g.createRadialGradient(W / 2, H * 0.34, 0, W / 2, H * 0.34, R * 1.6);
    orb.addColorStop(0, this.col('glow')); orb.addColorStop(0.35, 'rgba(255,255,255,0.18)'); orb.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalAlpha = 0.55 + pulse * 0.3; g.fillStyle = orb; g.beginPath(); g.arc(W / 2, H * 0.34, R * 1.6, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    if (scene === 'stars' || scene === 'waves') {
      for (const s of this.starsBg) { g.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(T * 1.5 + s.tw)); g.fillStyle = '#fff'; g.fillRect(s.x * W, s.y * H, s.r, s.r); }
      g.globalAlpha = 1;
    }
    // bokeh
    for (const b of this.bokeh) {
      b.y -= b.s * 0.016 * (1 + pulse); if (b.y < -0.1) { b.y = 1.1; b.x = Math.random(); }
      g.globalAlpha = b.a * (0.8 + pulse * 0.6);
      g.fillStyle = scene === 'bubbles' ? '#fff' : this.col('accent');
      g.beginPath(); g.arc(b.x * W, b.y * H, b.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // scene silhouettes
    const base = H * 0.78;
    g.fillStyle = 'rgba(10,6,30,0.35)';
    if (scene === 'city') {
      let x = -10;
      for (const b of this.skyline) {
        const w = b.w * W, h = b.h * H * (1 + this.eq[Math.floor(b.win * 15)] * 0.25);
        g.fillStyle = 'rgba(15,8,40,0.42)'; g.fillRect(x, base - h, w - 3, h + H);
        g.fillStyle = `rgba(255,240,180,${0.18 + this.eq[Math.floor(b.win * 15)] * 0.5})`;
        for (let wy = base - h + 8; wy < base - 6; wy += 12) for (let wx = x + 5; wx < x + w - 8; wx += 9) if ((wx * 7 + wy * 3) % 5 < 2) g.fillRect(wx, wy, 3, 5);
        x += w;
        if (x > W + 10) break;
      }
    } else if (scene === 'waves') {
      for (let k = 0; k < 3; k++) {
        g.fillStyle = `rgba(255,255,255,${0.05 + k * 0.04})`;
        g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 10) g.lineTo(x, base + k * 30 + Math.sin(x / 60 + T * (1 + k * 0.4) + k) * (10 + pulse * 10));
        g.lineTo(W, H); g.closePath(); g.fill();
      }
    } else if (scene === 'mountains') {
      for (let k = 0; k < 2; k++) {
        g.fillStyle = `rgba(5,20,15,${0.3 + k * 0.2})`;
        g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 20) g.lineTo(x, base - 40 + k * 40 - Math.abs(Math.sin(x / (90 + k * 40) + k * 2)) * (90 - k * 30));
        g.lineTo(W, H); g.closePath(); g.fill();
      }
    } else if (scene === 'bubbles') {
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const r = 30 + i * 18 + pulse * 10; g.beginPath(); g.arc(W * ((i * 0.23) % 1), H * (0.2 + (i * 0.13) % 0.6), r, 0, Math.PI * 2); g.stroke(); }
    } else if (scene === 'petals') {
      for (const b of this.bokeh) {
        const x = b.x * W + Math.sin(T * 0.8 + b.r) * 20, y = ((b.y + T * 0.04 * (0.5 + b.s * 10)) % 1.1) * H;
        g.save(); g.translate(x, y); g.rotate(T + b.r); g.fillStyle = `rgba(255,255,255,${0.35 + b.a})`;
        g.beginPath(); g.ellipse(0, 0, b.r * 0.35 + 3, b.r * 0.2 + 2, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
    } else if (scene === 'grid') {
      g.strokeStyle = `rgba(57,255,20,${0.25 + pulse * 0.2})`; g.lineWidth = 1.5;
      const hz = H * 0.6;
      for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * 0.04, hz); g.lineTo(W / 2 + i * W * 0.3, H); g.stroke(); }
      const off = (T * 0.6) % 1;
      for (let k = 0; k < 10; k++) { const z = Math.pow((k + off) / 10, 2); const y = hz + (H - hz) * z; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    } else if (scene === 'stars') {
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.beginPath(); g.ellipse(W / 2, H * 0.34, W * 0.55, W * 0.12, -0.3, 0, Math.PI * 2); g.fill();
    }
    // equalizer
    const bw = W / 16;
    for (let i = 0; i < 16; i++) {
      const h = (0.03 + this.eq[i] * 0.22) * H;
      g.fillStyle = `rgba(255,255,255,${0.08 + this.eq[i] * 0.15})`;
      g.fillRect(i * bw + 2, H - h, bw - 4, h);
    }
    // darkening for contrast
    const dk = g.createLinearGradient(0, 0, 0, H);
    dk.addColorStop(0, 'rgba(0,0,0,0.25)'); dk.addColorStop(0.4, 'rgba(0,0,0,0.05)'); dk.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = dk; g.fillRect(0, 0, W, H);
  }

  drawTile(g, n, yb, h, now, T) {
    const x = this.x0 + n.l * this.laneW + 2, w = this.laneW - 4;
    const yt = yb - h;
    const isStart = this.state === 'ready' && this.startNote && Math.abs(n.t - this.songTimeFrozen) < 0.01 && !n.hit;
    if (n.hit && !n.d) {
      const el = (now - n.hitAt) * 3;
      if (el > 1 && this.state === 'playing') { // faded ghost
        g.fillStyle = 'rgba(255,255,255,0.10)'; this.roundRect(g, x, yt, w, h, 6); g.fill();
        return;
      }
      const a = 1 - clamp(el, 0, 1);
      g.fillStyle = `rgba(255,255,255,${0.12 + 0.6 * a})`;
      const s = 1 + 0.06 * a;
      this.roundRect(g, x + w * (1 - s) / 2, yt - h * (s - 1) / 2, w * s, h * s, 6); g.fill();
      return;
    }
    // hidden mode: tiles fade out as they approach the hit line
    let hideA = 1;
    if (this.opts.hidden && !isStart && !n.hit) hideA = clamp((this.H * 0.62 - (yb - Math.min(h, this.tileH) / 2)) / (this.H * 0.16), 0, 1);
    if (hideA <= 0.01) return;
    g.globalAlpha = hideA;
    // shadow glow
    g.save();
    if (isStart) { g.shadowColor = this.accentColor(); g.shadowBlur = 24 + Math.sin(T * 6) * 8; }
    const body = g.createLinearGradient(0, yt, 0, yb);
    if (this.failNote === n) {
      const blink = Math.floor((performance.now() - this.failAnimStart) / 160) % 2 === 0;
      body.addColorStop(0, blink ? '#ff3b5c' : '#3a0b16'); body.addColorStop(1, blink ? '#b3002d' : '#1a0509');
    } else {
      const sk = this.skin.lanes ? this.skin.lanes[n.l] : this.skin.body; body.addColorStop(0, sk[0]); body.addColorStop(0.18, sk[1]); body.addColorStop(1, sk[2]);
    }
    g.fillStyle = body;
    this.roundRect(g, x, yt, w, h, 8); g.fill();
    g.restore();
    // edge highlight
    g.strokeStyle = n.d ? this.accentColor() : this.skin.edge;
    g.lineWidth = n.d ? 2 : this.skin.glowEdge ? 3 : 1.5;
    this.roundRect(g, x + 1, yt + 1, w - 2, h - 2, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.10)'; this.roundRect(g, x + 6, yt + 4, w - 12, Math.min(10, h * 0.12), 4); g.fill();
    if (n.d) {
      // hold: centre rail + head circle + fill
      const cx = x + w / 2;
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(cx - 2, yt + 14, 4, h - 28);
      if (n.hit) {
        const fh = (h - 4) * n.holdP + this.tileH * (1 - n.holdP) * 0.0;
        const fy = yb - 2 - Math.max(this.tileH * 0.8, fh);
        const fg = g.createLinearGradient(0, fy, 0, yb);
        fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.15, this.accentColor()); fg.addColorStop(1, this.col('glow'));
        g.globalAlpha = n.holding ? 0.95 : 0.55;
        g.fillStyle = fg; this.roundRect(g, x + 4, fy, w - 8, yb - 2 - fy, 6); g.fill();
        g.globalAlpha = 1;
        if (n.holding) { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, fy + 8, 9 + Math.sin(T * 20) * 2, 0, Math.PI * 2); g.fill(); }
      }
      g.fillStyle = n.hit ? '#fff' : this.accentColor();
      g.beginPath(); g.arc(cx, yb - this.tileH * 0.45, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#05040d'; g.beginPath(); g.arc(cx, yb - this.tileH * 0.45, 4, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    if (isStart) {
      const pulse = 1 + Math.sin(T * 5) * 0.06;
      g.save(); g.translate(x + w / 2, n.d ? yb - this.tileH * 0.95 : yb - h / 2); g.scale(pulse, pulse);
      this.text(g, 'MULAI', 0, 0, Math.min(22, w * 0.2), '#fff', 'center', true);
      if (this.keyHint) this.text(g, `${'DFJK'[n.l]} / Spasi`, 0, 24, Math.min(13, w * 0.12), 'rgba(255,255,255,0.75)', 'center', true);
      g.restore();
    }
  }

  drawHud(g, now, T) {
    const W = this.W;
    const top = (this.opts.safeTop || 0) + 10;
    // progress bar
    const bx = 64, bw = W - 128, by = top + 14;
    g.fillStyle = 'rgba(255,255,255,0.22)'; this.roundRect(g, bx, by - 3, bw, 6, 3); g.fill();
    const prog = this.state === 'ready' && this.startNote === this.notes[0] ? 0 : this.progress(now);
    const pg = g.createLinearGradient(bx, 0, bx + bw, 0);
    pg.addColorStop(0, '#fff'); pg.addColorStop(1, this.accentColor());
    g.fillStyle = pg; this.roundRect(g, bx, by - 3, Math.max(6, bw * prog), 6, 3); g.fill();
    for (let i = 0; i < 3; i++) {
      const sx = bx + bw * [1 / 3, 2 / 3, 1][i] - (i === 2 ? 4 : 0);
      const earned = i < this.starsEarned;
      const el = this.starAnim[i] ? (performance.now() - this.starAnim[i]) / 500 : 1;
      const s = earned ? 1 + Math.max(0, 1 - el) * 0.9 : 0.85;
      this.star(g, sx, by, 9 * s, earned ? '#ffd23f' : 'rgba(255,255,255,0.45)', earned);
    }
    // lives
    if ((this.opts.lives | 0) > 1) {
      const hb = this.heartAnim ? Math.max(0, 1 - (performance.now() - this.heartAnim) / 400) : 0;
      for (let i = 0; i < this.opts.lives; i++) this.heart(g, W - 30 - i * 22, top + 38, 8 * (i === this.livesLeft ? 1 + hb : 1), i < this.livesLeft ? '#ff4f7b' : 'rgba(255,255,255,0.25)');
    }
    if (this.fever) this.text(g, 'FEVER x2', 30 + 34, top + 38, 13, '#ff9ed2', 'center', true);
    if (this.rate !== 1) this.text(g, `LATIHAN ${this.rate}x`, W / 2, top + 30, 11, '#a6ffcf', 'center', true);
    if (this.opts.endless) this.text(g, `LAP ${this.lap}`, W - 40, top + 62, 13, '#ffd23f', 'center', true);
    if (this.keyHint && this.state === 'ready') ['D', 'F', 'J', 'K'].forEach((k, i) => this.text(g, k, this.x0 + (i + 0.5) * this.laneW, this.H - 34, 18, 'rgba(255,255,255,0.75)', 'center', true));
    // score
    const sc = this.judgeAnim ? 1 + Math.max(0, 1 - (performance.now() - this.judgeAnim.t) / 180) * 0.12 : 1;
    g.save(); g.translate(W / 2, top + 64); g.scale(sc, sc);
    this.text(g, String(this.score), 0, 0, 46, '#fff', 'center', true);
    g.restore();
    // judgement
    if (this.judgeAnim && !this.opts.focus) {
      const el = (performance.now() - this.judgeAnim.t) / 1000;
      if (el < 0.9) {
        const a = el < 0.6 ? 1 : 1 - (el - 0.6) / 0.3;
        const s = el < 0.12 ? 0.6 + el / 0.12 * 0.6 : 1.2 - Math.min(0.2, (el - 0.12) * 0.8);
        g.save(); g.globalAlpha = a; g.translate(W / 2, top + 112); g.scale(s, s);
        this.text(g, this.judgeAnim.text, 0, 0, 30, this.judgeAnim.color, 'center', true, true);
        if (this.judgeAnim.combo > 1) this.text(g, `x${this.judgeAnim.combo}`, 0, 30, 18, this.fever ? '#ff9ed2' : '#fff', 'center', true);
        if (this.judgeAnim.timing) this.text(g, this.judgeAnim.timing, 0, -26, 13, this.judgeAnim.timing === 'CEPAT' ? '#7df9ff' : '#ffb86b', 'center', true);
        g.restore(); g.globalAlpha = 1;
      }
    }
    for (const p of this.popups) {
      const el = (performance.now() - p.t) / 1000;
      if (el > 1 || (this.opts.focus && !p.big)) continue;
      g.save(); g.globalAlpha = 1 - el; g.translate(p.x, p.y - el * 60);
      const s = p.big ? 1 + easeOut(Math.min(1, el * 4)) * 0.5 : 1; g.scale(s, s);
      if (p.star) this.star(g, 0, 0, 40, '#ffd23f', true);
      else this.text(g, p.text, 0, 0, p.big ? 34 : 22, p.big ? '#ffe66d' : '#fff', 'center', true, p.big);
      g.restore();
    }
    this.popups = this.popups.filter(p => performance.now() - p.t < 1000);
    g.globalAlpha = 1;
  }

  heart(g, x, y, r, color) {
    g.save(); g.translate(x, y); g.fillStyle = color; g.beginPath();
    g.moveTo(0, r * 0.9);
    g.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.7, -r * 1.4, 0, -r * 0.5);
    g.bezierCurveTo(r * 0.7, -r * 1.4, r * 1.6, -r * 0.2, 0, r * 0.9);
    g.fill(); g.restore();
  }

  star(g, x, y, r, color, glow) {
    g.save(); g.translate(x, y);
    if (glow) { g.globalAlpha *= 0.22; g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 1.1, 0, Math.PI * 2); g.fill(); g.globalAlpha /= 0.22; }
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); g.fill(); g.restore();
  }

  text(g, s, x, y, size, color, align = 'center', stroke = false, italic = false) {
    g.font = `${italic ? 'italic ' : ''}700 ${size}px Fredoka, Nunito, sans-serif`;
    g.textAlign = align; g.textBaseline = 'middle';
    if (stroke) { g.lineWidth = Math.max(3, size / 8); g.strokeStyle = 'rgba(20,10,50,0.65)'; g.lineJoin = 'round'; g.strokeText(s, x, y); }
    g.fillStyle = color; g.fillText(s, x, y);
  }

  roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.stopAudio(0.2);
    const c = this.canvas;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('keydown', this.onKey, true);
    document.removeEventListener('keyup', this.onKey, true);
    window.removeEventListener('blur', this.onBlur);
  }
}
