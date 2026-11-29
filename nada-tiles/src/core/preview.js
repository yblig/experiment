// 10-second song preview for the song sheet.
import { audio } from '../lib/audio.js';
import { loadSongAudio } from '../store.js';
import { playPiano } from './piano.js';

let current = null;
export function stopPreview() {
  if (!current) return;
  const c = current; current = null;
  try {
    const t = audio.ctx.currentTime;
    if (c.gain) { c.gain.gain.cancelScheduledValues(t); c.gain.gain.setValueAtTime(c.gain.gain.value, t); c.gain.gain.linearRampToValueAtTime(0, t + 0.25); }
    c.src?.stop(t + 0.3);
  } catch { /* ignore */ }
  c.timers?.forEach(clearTimeout);
  c.onEnd?.();
}

export async function startPreview(song, onEnd) {
  stopPreview();
  const ctx = audio.ctx;
  const me = { onEnd, timers: [] };
  current = me;
  const buf = await loadSongAudio(song).catch(() => null);
  if (current !== me) return;
  const t0 = ctx.currentTime + 0.05;
  if (buf) {
    const src = ctx.createBufferSource(); src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0); gain.gain.linearRampToValueAtTime(1, t0 + 0.6);
    gain.gain.setValueAtTime(1, t0 + 9); gain.gain.linearRampToValueAtTime(0, t0 + 10);
    src.connect(gain).connect(audio.musicBus);
    src.start(t0, Math.max(0, buf.duration * 0.35)); src.stop(t0 + 10.1);
    me.src = src; me.gain = gain;
  } else {
    const start = song.notes[0]?.t || 0;
    for (const n of song.notes) if (n.t - start < 10 && n.p != null) (Array.isArray(n.p) ? n.p : [n.p]).forEach(p => playPiano(p, { when: t0 + n.t - start, vel: 0.8, dur: n.d || 0.5 }));
    for (const a of song.acc || []) if (a.t >= start && a.t - start < 10) (Array.isArray(a.p) ? a.p : [a.p]).forEach(p => playPiano(p, { when: t0 + a.t - start, vel: a.v ?? 0.3, dur: a.d || 0.5 }));
  }
  me.timers.push(setTimeout(() => { if (current === me) { current = null; onEnd?.(); } }, 10200));
}
