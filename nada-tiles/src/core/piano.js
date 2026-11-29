// Lightweight synthesized piano for tile songs: additive partials with a
// hammer click, per-voice lowpass that darkens as the note decays, stereo
// spread by pitch, and a shared algorithmic reverb.
import { audio } from '../lib/audio.js';
import { midiToHz } from './music.js';

let bus = null, wet = null;
function ensureBus() {
  if (bus) return bus;
  const ctx = audio.ctx;
  bus = ctx.createGain(); bus.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.2;
  // generated impulse response for a soft hall
  const len = Math.floor(ctx.sampleRate * 2.2);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 200 ? i / 200 : 1);
  }
  const conv = ctx.createConvolver(); conv.buffer = ir;
  wet = ctx.createGain(); wet.gain.value = 0.22;
  bus.connect(comp);
  bus.connect(conv).connect(wet).connect(comp);
  comp.connect(audio.sfxBus);
  return bus;
}

const PARTIALS = [[1, 1], [2, 0.42], [3, 0.2], [4, 0.1], [5, 0.05], [6, 0.03]];
let voices = 0;

export function playPiano(midi, { when = 0, vel = 0.8, dur = 1.2 } = {}) {
  if (audio.settings.muted) return;
  const ctx = audio.ctx;
  const out = ensureBus();
  if (voices > 28) return; // keep phones happy
  const t = Math.max(ctx.currentTime, when || ctx.currentTime);
  const f = midiToHz(midi);
  const decay = Math.max(0.6, 3.4 - (midi - 48) * 0.045);
  const len = Math.min(decay, Math.max(dur + 0.35, 0.5));
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(16000, f * (6 + vel * 10)), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + len);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pan) pan.pan.value = Math.max(-0.6, Math.min(0.6, (midi - 64) / 30));
  const peak = 0.32 * vel;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
  g.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  const oscs = PARTIALS.filter(([h]) => f * h < 12000).map(([h, a], i) => {
    const o = ctx.createOscillator();
    o.type = i === 0 ? 'triangle' : 'sine';
    o.frequency.value = f * h * (1 + (h - 1) * 0.0007);
    o.detune.value = (i % 2 ? 3 : -3);
    const og = ctx.createGain(); og.gain.value = a;
    o.connect(og).connect(lp);
    o.start(t); o.stop(t + len + 0.05);
    return o;
  });
  // hammer: short filtered noise burst
  const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
  const ns = ctx.createBufferSource(); ns.buffer = nb;
  const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = Math.min(6000, f * 4); nf.Q.value = 1.2;
  const ng = ctx.createGain(); ng.gain.value = 0.05 * vel;
  ns.connect(nf).connect(ng).connect(out);
  ns.start(t);
  if (pan) lp.connect(g).connect(pan).connect(out); else lp.connect(g).connect(out);
  voices++;
  oscs[0].onended = () => { voices--; };
}

export function playChord(pitches, opts) {
  (Array.isArray(pitches) ? pitches : [pitches]).forEach((p, i) => playPiano(p, { ...opts, vel: (opts?.vel ?? 0.8) * (i ? 0.8 : 1) }));
}

// Soft tick for MP3 songs when "hit sound" is enabled.
export function playTick(when) {
  const ctx = audio.ctx; const out = ensureBus();
  const t = when || ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.05);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(g).connect(out); o.start(t); o.stop(t + 0.08);
}

// Selectable hit sounds for MP3 songs.
export const HIT_SOUNDS = [
  { id: 'tick', name: 'Tik' }, { id: 'clap', name: 'Tepuk' }, { id: 'kick', name: 'Kick' }, { id: 'bell', name: 'Lonceng' }
];
export function playHit(type = 'tick', when) {
  const ctx = audio.ctx; const out = ensureBus();
  const t = when || ctx.currentTime;
  if (type === 'tick') return playTick(t);
  if (type === 'bell') return playPiano(96, { when: t, vel: 0.5, dur: 0.3 });
  if (type === 'kick') {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.2); return;
  }
  // clap: three quick filtered noise bursts
  const len = Math.floor(ctx.sampleRate * 0.12);
  const b = ctx.createBuffer(1, len, ctx.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) { const ti = i / ctx.sampleRate; const env = (ti < 0.01 ? 1 : ti < 0.02 ? 0.6 : ti < 0.03 ? 0.8 : Math.exp(-(ti - 0.03) * 40)); d[i] = (Math.random() * 2 - 1) * env; }
  const s = ctx.createBufferSource(); s.buffer = b;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = 0.35;
  s.connect(f).connect(g).connect(out); s.start(t);
}
