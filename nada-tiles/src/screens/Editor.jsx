import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, Play, Pause, Plus, Eraser, Grid3x3, ZoomIn, ZoomOut, Undo2, Redo2, Wand2, Mic2, FlaskConical,
  Settings2, Save, Trash2, ArrowLeft, ArrowRight, Music, Check, X, ChevronUp, ChevronDown, Hand, Piano as PianoIcon
} from 'lucide-react';
import { useApp, loadSongAudio } from '../store.js';
import { Btn, Seg, Switch, Sheet, fmtTime } from '../components/ui.jsx';
import { THEMES, THEME_IDS, coverGradient } from '../core/themes.js';
import { autoTile, DIFFICULTIES, PATTERNS, rateDifficulty, estimateTempo } from '../core/autotile.js';
import { getFeatures } from './Studio.jsx';
import { playChord, playPiano, playTick, playHit } from '../core/piano.js';
import { Copy, Gauge as GaugeIcon, Timer as MetroIcon, AlignVerticalJustifyCenter, FlipHorizontal2 } from 'lucide-react';
import { midiToName } from '../core/music.js';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';
import { native } from '../lib/native.js';

const SNAPS = [{ d: 1, label: '1/1' }, { d: 2, label: '1/2' }, { d: 4, label: '1/4' }, { d: 8, label: '1/8' }, { d: 3, label: '1/3' }, { d: 0, label: 'Bebas' }];
const LANES = 4, GUTTER = 34, STRIP = 40;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default function Editor({ songId, record: startRecord = false }) {
  const app = useApp();
  const orig = app.findSong(songId);
  const canvasRef = useRef(null);
  const E = useRef(null);
  const [, force] = useState(0);
  const rerender = useCallback(() => force(x => x + 1), []);
  const [sheet, setSheet] = useState(null);
  const [timeLabel, setTimeLabel] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [hot, setHot] = useState([false, false, false, false]);

  if (!E.current && orig) {
    E.current = {
      song: { ...orig }, notes: orig.notes.map(n => ({ ...n })), time: 0, pps: 260, snap: orig.mode === 'piano' ? 2 : 4,
      tool: 'add', playing: false, recording: startRecord, sel: -1, undo: [], redo: [], buffer: null, peaks: null,
      pitch: 72, rate: 1, metro: false, lastBeat: -1, src: null, startCtx: 0, lastPlayT: 0, accIdx: 0, gesture: null, vel: 0, flash: new Map(), recHold: {}, kb: false, kbOct: 4, kbHold: {}, lastStepAt: 0, stepT: null
    };
  }
  const S = E.current;
  const isPiano = S?.song.mode === 'piano';

  // ---------- load audio ----------
  useEffect(() => {
    if (!S) return;
    audio.stopMusic(0.3);
    (async () => {
      try {
        const buf = await loadSongAudio(S.song);
        S.buffer = buf;
        if (buf) {
          S.song.duration = buf.duration;
          const ch = buf.getChannelData(0), step = Math.floor(buf.sampleRate / 100);
          const peaks = new Float32Array(Math.ceil(ch.length / step));
          for (let i = 0; i < peaks.length; i++) { let m = 0; const o = i * step; for (let k = 0; k < step; k += 4) m = Math.max(m, Math.abs(ch[o + k] || 0)); peaks[i] = m; }
          S.peaks = peaks;
        }
      } catch (e) { app.showToast('Audio gagal dimuat: ' + e.message, 'error'); }
      setLoading(false);
    })();
    return () => { stop(); };
  }, []);

  // ---------- helpers ----------
  const beat = () => 60 / (S.song.bpm || 120);
  const sub = () => S.snap ? beat() / S.snap : 0;
  const snapT = (t) => { const s = sub(); if (!s) return Math.max(0, t); const o = S.song.offset || 0; return Math.max(0, o + Math.round((t - o) / s) * s); };
  const songLen = () => {
    const last = S.notes.reduce((m, n) => Math.max(m, n.t + (n.d || 0)), 0);
    return S.buffer ? S.buffer.duration : Math.max(30, last + 8);
  };
  const geo = () => {
    const c = canvasRef.current; const W = c.clientWidth, H = c.clientHeight;
    const laneW = (W - GUTTER - STRIP) / LANES;
    return { W, H, laneW, playY: H * (S.recording ? 0.62 : S.kb ? 0.5 : 0.78), x0: GUTTER };
  };
  const yOf = (t, g) => g.playY - (t - S.time) * S.pps;
  const tOf = (y, g) => S.time + (g.playY - y) / S.pps;
  const tileH = () => Math.max(16, (S.song.tileDur || 0.24) * S.pps * 0.55);

  const commit = (mut, label) => {
    S.undo.push(JSON.stringify(S.notes)); if (S.undo.length > 60) S.undo.shift();
    S.redo = [];
    mut();
    S.notes.sort((a, b) => a.t - b.t || a.l - b.l);
    setDirty(true); rerender();
  };
  const undo = () => { if (!S.undo.length) return; S.redo.push(JSON.stringify(S.notes)); S.notes = JSON.parse(S.undo.pop()); S.sel = -1; audio.play('ui_back'); setDirty(true); rerender(); };
  const redo = () => { if (!S.redo.length) return; S.undo.push(JSON.stringify(S.notes)); S.notes = JSON.parse(S.redo.pop()); S.sel = -1; audio.play('ui_tap'); setDirty(true); rerender(); };

  const noteAt = (x, y, g) => {
    const lane = Math.floor((x - g.x0) / g.laneW);
    const th = tileH();
    for (let i = S.notes.length - 1; i >= 0; i--) {
      const n = S.notes[i];
      if (n.l !== lane) continue;
      const yb = yOf(n.t, g), yt = yb - Math.max(th, (n.d || 0) * S.pps);
      if (y <= yb + 8 && y >= yt - 8) return i;
    }
    return -1;
  };

  // ---------- playback ----------
  const play = () => {
    if (S.playing) return stop();
    const ctx = audio.ctx;
    if (S.time >= songLen() - 0.1) S.time = 0;
    S.startCtx = ctx.currentTime + 0.05 - S.time / S.rate;
    if (S.buffer) {
      const src = ctx.createBufferSource(); src.buffer = S.buffer; src.playbackRate.value = S.rate; src.connect(audio.musicBus);
      src.start(ctx.currentTime + 0.05, S.time); S.src = src;
    }
    S.lastPlayT = S.time;
    S.accIdx = (S.song.acc || []).findIndex(a => a.t >= S.time);
    S.playing = true; S.vel = 0; rerender();
  };
  const stop = () => {
    if (!S) return;
    try { S.src?.stop(); } catch { /* ignore */ }
    S.src = null; S.playing = false; rerender();
  };

  // ---------- render loop ----------
  useEffect(() => {
    if (!S) return;
    let raf, lastLabel = 0, last = performance.now();
    const c = canvasRef.current, g2 = c.getContext('2d');
    const frame = (ts) => {
      const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.1e6 / Math.max(1, c.clientWidth * c.clientHeight))));
      if (c.width !== Math.round(c.clientWidth * dpr) || c.height !== Math.round(c.clientHeight * dpr)) { c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); }
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      const ctx = audio.ctx;
      if (S.playing) {
        S.time = (ctx.currentTime - S.startCtx) * S.rate;
        if (S.metro) {
          const bi = Math.floor((S.time - (S.song.offset || 0)) / beat());
          if (bi !== S.lastBeat && bi >= 0) { if (S.lastBeat >= 0) playHit(bi % 4 === 0 ? 'kick' : 'tick'); }
          S.lastBeat = bi;
        }
        const lat = (app.settings.latency || 0) / 1000;
        // tick / piano for notes crossing the playhead
        for (const n of S.notes) {
          if (n.t > S.time) break;
          if (n.t > S.lastPlayT && n.t <= S.time) {
            S.flash.set(n, performance.now());
            if (n.p != null) playChord(n.p, { vel: 0.85, dur: n.d || 0.5 });
            else if (!S.recording) playTick();
          }
        }
        const acc = S.song.acc || [];
        while (S.accIdx >= 0 && S.accIdx < acc.length && acc[S.accIdx].t <= S.time + 0.25) {
          const a = acc[S.accIdx++]; const when = S.startCtx + a.t / S.rate;
          if (when >= ctx.currentTime - 0.02) (Array.isArray(a.p) ? a.p : [a.p]).forEach(p => playPiano(p, { when, vel: a.v ?? 0.3, dur: a.d || 0.5 }));
        }
        S.lastPlayT = S.time;
        if (S.time >= songLen()) { S.time = songLen(); stop(); }
      } else if (Math.abs(S.vel) > 0.01 && !S.gesture) {
        S.time = clamp(S.time + S.vel * dt, 0, songLen()); S.vel *= Math.pow(0.04, dt);
      }
      draw(g2);
      if (ts - lastLabel > 100) { lastLabel = ts; setTimeLabel(S.time); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [loading]);

  const draw = (g) => {
    const geom = geo(); const { W, H, laneW, playY, x0 } = geom;
    const theme = THEMES[S.song.theme] || THEMES.neon;
    g.fillStyle = '#0a0820'; g.fillRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, theme.bg[2] + '55'); bg.addColorStop(1, theme.bg[1] + '33');
    g.fillStyle = bg; g.fillRect(x0, 0, laneW * LANES, H);
    const tTop = tOf(0, geom), tBot = tOf(H, geom);
    // waveform
    if (S.peaks) {
      g.fillStyle = 'rgba(255,255,255,0.07)';
      const cx = x0 + laneW * 2, half = laneW * 1.9;
      for (let y = 0; y < H; y += 3) {
        const t = tOf(y, geom); const i = Math.floor(t * 100);
        if (i < 0 || i >= S.peaks.length) continue;
        const w = S.peaks[i] * half; g.fillRect(cx - w, y, w * 2, 2);
      }
    }
    // grid
    const b = beat(), off = S.song.offset || 0, s = sub() || b;
    const k0 = Math.floor((tBot - off) / s), k1 = Math.ceil((tTop - off) / s);
    g.font = '700 10px Nunito, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let k = k0; k <= k1; k++) {
      const t = off + k * s; if (t < 0) continue;
      const y = yOf(t, geom);
      const bi = (t - off) / b; const isBeat = Math.abs(bi - Math.round(bi)) < 1e-4; const isBar = isBeat && Math.round(bi) % 4 === 0;
      g.fillStyle = isBar ? 'rgba(255,255,255,0.34)' : isBeat ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
      g.fillRect(x0, Math.round(y), laneW * LANES, isBar ? 2 : 1);
      if (isBar) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillText(String(Math.round(bi) / 4 + 1), x0 - 6, y); }
    }
    for (let i = 0; i <= LANES; i++) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(Math.round(x0 + i * laneW), 0, 1, H); }
    // song end
    const ye = yOf(songLen(), geom);
    if (ye > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0, 0, laneW * LANES, ye); g.fillStyle = 'rgba(255,255,255,.5)'; g.textAlign = 'center'; g.fillText('SELESAI', x0 + laneW * 2, ye - 12); }
    // notes
    const th = tileH();
    S.notes.forEach((n, i) => {
      const yb = yOf(n.t, geom); const h = Math.max(th, (n.d || 0) * S.pps);
      if (yb < -10 || yb - h > H + 10) return;
      const x = x0 + n.l * laneW + 3, w = laneW - 6;
      const fl = S.flash.get(n); const fa = fl ? Math.max(0, 1 - (performance.now() - fl) / 300) : 0;
      const gr = g.createLinearGradient(0, yb - h, 0, yb);
      gr.addColorStop(0, n.d ? theme.accent : '#2c2950'); gr.addColorStop(1, n.d ? theme.glow : '#0e0c22');
      g.fillStyle = gr; rr(g, x, yb - h, w, h, 6); g.fill();
      g.strokeStyle = i === S.sel ? '#fff' : n.d ? 'rgba(255,255,255,.5)' : theme.accent; g.lineWidth = i === S.sel ? 3 : 1.5;
      rr(g, x, yb - h, w, h, 6); g.stroke();
      if (fa > 0) { g.fillStyle = `rgba(255,255,255,${fa * 0.8})`; rr(g, x, yb - h, w, h, 6); g.fill(); }
      if (n.p != null) {
        g.fillStyle = n.d ? '#1b1440' : '#fff'; g.font = '800 11px Nunito, sans-serif'; g.textAlign = 'center';
        g.fillText((Array.isArray(n.p) ? n.p : [n.p]).map(midiToName).join('+'), x + w / 2, yb - Math.min(h, th) / 2);
      }
      if (i === S.sel) { // length handle
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + w / 2, yb - h, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1b1440'; g.fillRect(x + w / 2 - 4, yb - h - 1, 8, 2);
      }
    });
    // gesture preview (hold being drawn)
    if (S.gesture?.mode === 'draw') {
      const gs = S.gesture; const yb = yOf(gs.t, geom), h = Math.max(th, gs.d * S.pps);
      g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, x0 + gs.lane * laneW + 3, yb - h, laneW - 6, h, 6); g.fill();
    }
    // playhead
    g.fillStyle = S.recording ? '#ff3b5c' : '#ffd23f'; g.fillRect(x0, playY - 1.5, laneW * LANES, 3);
    g.beginPath(); g.moveTo(x0 - 2, playY - 7); g.lineTo(x0 + 8, playY); g.lineTo(x0 - 2, playY + 7); g.fill();
    // overview strip
    const sx = W - STRIP + 6, sw = STRIP - 12, len = songLen();
    g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, sx, 8, sw, H - 16, 8); g.fill();
    const sy = (t) => H - 8 - (t / len) * (H - 16);
    g.fillStyle = theme.accent;
    for (const n of S.notes) g.fillRect(sx + 3 + n.l * (sw - 6) / 4, sy(n.t), (sw - 6) / 4 - 1, Math.max(1.5, (n.d || 0) / len * (H - 16)));
    g.strokeStyle = '#fff'; g.lineWidth = 1.5;
    const v0 = sy(clamp(tTop, 0, len)), v1 = sy(clamp(tBot, 0, len));
    rr(g, sx - 2, v0, sw + 4, Math.max(6, v1 - v0), 4); g.stroke();
  };

  // ---------- input ----------
  const onDown = (e) => {
    const c = canvasRef.current; const r = c.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top; const g = geo();
    try { c.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    S.vel = 0;
    if (x > g.W - STRIP) { S.gesture = { mode: 'strip' }; seekStrip(y, g); return; }
    // selected note's length handle?
    if (S.sel >= 0) {
      const n = S.notes[S.sel];
      if (n) {
        const yb = yOf(n.t, g), h = Math.max(tileH(), (n.d || 0) * S.pps), hx = g.x0 + n.l * g.laneW + g.laneW / 2;
        if (Math.hypot(x - hx, y - (yb - h)) < 26) { S.undo.push(JSON.stringify(S.notes)); S.redo = []; S.gesture = { mode: 'len', note: n, y0: y, d0: n.d || 0 }; return; }
      }
    }
    const gs = { mode: 'pending', x, y, y0: y, t0: S.time, lastY: y, lastT: performance.now(), id: e.pointerId };
    gs.timer = setTimeout(() => {
      if (S.gesture !== gs || gs.mode !== 'pending') return;
      const lane = Math.floor((x - g.x0) / g.laneW);
      if (S.tool !== 'add' || lane < 0 || lane >= LANES || noteAt(x, y, g) >= 0) return;
      gs.mode = 'draw'; gs.lane = lane; gs.t = snapT(tOf(y, g)); gs.d = 0;
      haptics.medium(); audio.play('toggle');
    }, 380);
    S.gesture = gs;
  };
  const onMove = (e) => {
    const gs = S.gesture; if (!gs) return;
    const r = canvasRef.current.getBoundingClientRect(); const y = e.clientY - r.top; const g = geo();
    if (gs.mode === 'strip') { seekStrip(y, g); return; }
    if (gs.mode === 'len') {
      const tEnd = snapT(tOf(y, g)); const d = Math.max(0, tEnd - gs.note.t);
      gs.note.d = d < (sub() || 0.1) * 0.9 ? 0 : +d.toFixed(3); if (!gs.note.d) delete gs.note.d; setDirty(true); return;
    }
    if (gs.mode === 'pending' && Math.abs(y - gs.y0) > 9) { gs.mode = 'scroll'; clearTimeout(gs.timer); if (S.playing) stop(); }
    if (gs.mode === 'scroll') {
      const now = performance.now();
      S.time = clamp(gs.t0 + (y - gs.y0) / S.pps, 0, songLen());
      const v = ((y - gs.lastY) / S.pps) / Math.max(0.001, (now - gs.lastT) / 1000);
      S.vel = S.vel * 0.5 + v * 0.5; gs.lastY = y; gs.lastT = now;
    }
    if (gs.mode === 'draw') {
      const tEnd = snapT(tOf(y, g)); gs.d = Math.max(0, tEnd - gs.t);
    }
  };
  const onUp = (e) => {
    const gs = S.gesture; S.gesture = null; if (!gs) return;
    clearTimeout(gs.timer);
    const g = geo();
    if (gs.mode === 'len') { S.notes.sort((a, b) => a.t - b.t || a.l - b.l); S.sel = S.notes.indexOf(gs.note); rerender(); return; }
    if (gs.mode === 'scroll') { if (performance.now() - gs.lastT > 80) S.vel = 0; return; }
    if (gs.mode === 'draw') {
      const d = gs.d >= (sub() || 0.15) * 0.9 ? +gs.d.toFixed(3) : 0;
      addNote(gs.lane, gs.t, d);
      return;
    }
    if (gs.mode !== 'pending') return;
    // tap
    const lane = Math.floor((gs.x - g.x0) / g.laneW);
    if (lane < 0 || lane >= LANES) return;
    const hit = noteAt(gs.x, gs.y, g);
    if (S.tool === 'erase') {
      if (hit >= 0) { commit(() => { S.notes.splice(hit, 1); S.sel = -1; }); audio.play('ui_back'); haptics.light(); }
      return;
    }
    if (hit >= 0) {
      S.sel = S.sel === hit ? -1 : hit; audio.play('toggle'); haptics.tap();
      const n = S.notes[hit]; if (S.sel >= 0 && isPiano && n.p != null) playChord(n.p, { vel: 0.7 });
      rerender(); return;
    }
    if (S.sel >= 0) { S.sel = -1; rerender(); return; }
    addNote(lane, snapT(tOf(gs.y, g)), 0);
  };
  const addNote = (lane, t, d) => {
    const n = { t: +t.toFixed(3), l: lane }; if (d) n.d = d;
    if (isPiano) n.p = S.pitch;
    // avoid exact duplicates
    if (S.notes.some(m => m.l === lane && Math.abs(m.t - n.t) < 0.02)) return;
    commit(() => { S.notes.push(n); });
    S.sel = S.notes.indexOf(n);
    if (isPiano) playPiano(S.pitch, { vel: 0.75 }); else audio.play('toggle');
    haptics.light(); rerender();
  };
  const seekStrip = (y, g) => { const len = songLen(); S.time = clamp((g.H - 8 - y) / (g.H - 16) * len, 0, len); if (S.playing) { stop(); } };

  // record pads
  // ---------- real piano keyboard: play notes into the chart ----------
  const laneFor = (midi, t) => {
    const lo = (S.kbOct + 1) * 12, hi = lo + 23;
    const want = clamp(Math.round((midi - lo) / (hi - lo) * 3), 0, 3);
    const busy = (l) => S.notes.some(n => n.l === l && Math.abs(n.t - t) < (S.song.tileDur || 0.24) + 0.02);
    for (const d of [0, 1, -1, 2, -2, 3, -3]) { const l = want + d; if (l >= 0 && l < 4 && !busy(l)) return l; }
    return want;
  };
  const kbDown = (midi) => {
    playPiano(midi, { vel: 0.85, dur: 0.8 });
    haptics.light();
    S.pitch = midi;
    if (S.playing) {
      const lat = (app.settings.latency || 0) / 1000 + (audio.ctx.outputLatency || 0);
      S.kbHold[midi] = { t: S.snap ? snapT(S.time - lat) : Math.max(0, S.time - lat), start: S.time };
      return;
    }
    // Step entry: keys pressed together form a chord; a new press after a pause moves one grid step forward.
    const now = performance.now();
    if (S.stepT == null) S.stepT = snapT(S.time);
    else if (now - S.lastStepAt > 260) S.stepT = +(S.stepT + (sub() || beat())).toFixed(3);
    S.lastStepAt = now;
    const t = S.stepT, lane = laneFor(midi, t);
    const n = { t, l: lane, p: midi };
    commit(() => S.notes.push(n));
    S.flash.set(n, performance.now());
    S.time = t; S.sel = -1;
  };
  const kbUp = (midi) => {
    const r = S.kbHold[midi]; S.kbHold[midi] = null;
    if (!r) return;
    const held = S.time - r.start;
    const d = held > Math.max(0.3, beat() * 0.75) ? +(S.snap ? Math.max(sub(), Math.round(held / sub()) * sub()) : held).toFixed(3) : 0;
    const n = { t: +r.t.toFixed(3), l: laneFor(midi, r.t), p: midi }; if (d) n.d = d;
    commit(() => S.notes.push(n)); S.flash.set(n, performance.now());
  };

  const padDown = (lane, e) => {
    e.preventDefault();
    if (!S.playing) { play(); }
    const lat = (app.settings.latency || 0) / 1000 + (audio.ctx.outputLatency || 0);
    const t = S.snap ? snapT(S.time - lat) : Math.max(0, S.time - lat);
    S.recHold[lane] = { t, start: S.time };
    setHot(h => { const c = [...h]; c[lane] = true; return c; });
    haptics.light();
  };
  const padUp = (lane) => {
    const r = S.recHold[lane]; S.recHold[lane] = null;
    setHot(h => { const c = [...h]; c[lane] = false; return c; });
    if (!r) return;
    const held = S.time - r.start;
    const d = held > Math.max(0.3, beat() * 0.75) ? +(S.snap ? Math.max(sub(), Math.round(held / sub()) * sub()) : held).toFixed(3) : 0;
    if (S.notes.some(m => m.l === lane && Math.abs(m.t - r.t) < 0.03)) return;
    const n = { t: +r.t.toFixed(3), l: lane }; if (d) n.d = d; if (isPiano) n.p = S.pitch;
    commit(() => S.notes.push(n));
    S.flash.set(n, performance.now());
  };

  // ---------- save ----------
  const save = async (silent) => {
    stop();
    const notes = S.notes.map(n => { const o = { t: +n.t.toFixed(3), l: n.l }; if (n.d) o.d = n.d; if (n.p != null) o.p = n.p; return o; });
    const last = notes.reduce((m, n) => Math.max(m, n.t + (n.d || 0)), 0);
    const duration = S.buffer ? S.buffer.duration : last + 2.5;
    const updated = { ...S.song, notes, duration, difficulty: rateDifficulty(notes, duration) };
    await app.saveSong(updated);
    S.song = updated; setDirty(false);
    if (!silent) { audio.play('confirm'); app.showToast('Tersimpan ✓', 'success'); }
    return updated;
  };
  const exit = async () => { if (dirty) await save(true); stop(); app.pop(); audio.playMusic('music_menu'); };
  const test = async () => {
    if (S.testing) return;
    if (S.notes.length === 0) { app.showToast('Tambahkan tile dulu ya', 'error'); return; }
    S.testing = true; setTimeout(() => { S.testing = false; }, 1500);
    const s = await save(true);
    const startAt = Math.max(0, S.time - 0.05);
    app.push({ screen: 'play', songId: s.id, startAt, fromEditor: true });
  };

  useEffect(() => native.onBack(() => { if (sheet) { setSheet(null); return true; } exit(); return true; }), [sheet, dirty]);
  useEffect(() => { const t = setInterval(() => { if (E.current && dirty && !S.playing) save(true); }, 20000); return () => clearInterval(t); }, [dirty]);

  if (!S) return null;
  const selNote = S.sel >= 0 ? S.notes[S.sel] : null;
  const snapLabel = SNAPS.find(x => x.d === S.snap)?.label;
  const toolBtn = (key, icon, label, onClick, on) => (
    <button key={key} className={`tool ${on ? 'on' : ''} ${key === 'play' ? 'tool-play' : ''}`} onClick={() => { audio.play('ui_tap'); haptics.tap(); onClick(); }}>{icon}<span>{label}</span></button>
  );

  return (
    <motion.div className="editor" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
      <div className="ed-top">
        <button className="icon-btn sm" onClick={exit}><ChevronLeft size={20} /></button>
        <div className="ed-title">
          <b>{S.song.title}</b>
          <span>{fmtTime(timeLabel)}.{Math.floor((timeLabel % 1) * 10)} / {fmtTime(songLen())} · {S.notes.length} tile · {Math.round(S.song.bpm)} BPM {dirty ? '· ●' : ''}</span>
        </div>
        <button className="icon-btn sm" onClick={() => { audio.play('ui_open'); setSheet('info'); }}><Settings2 size={18} /></button>
        <button className="icon-btn sm" style={{ background: 'var(--grad)' }} onClick={() => save(false)}><Save size={18} /></button>
      </div>
      <div className="ed-body">
        <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
        {loading && <div className="overlay" style={{ background: 'rgba(10,8,32,.85)' }}><div className="wave-anim">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ animationDelay: `${i * .12}s` }} />)}</div><p className="muted">Memuat lagu…</p></div>}
        <AnimatePresence>
          {selNote && !S.recording && (
            <motion.div className="ed-float card" style={{ left: 40, right: 46, top: 8, padding: 8, display: 'flex', gap: 6, alignItems: 'center', background: 'rgba(29,24,70,.96)', flexWrap: 'wrap' }}
              initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}>
              <button className="icon-btn sm" onClick={() => commit(() => { selNote.l = Math.max(0, selNote.l - 1); })}><ArrowLeft size={16} /></button>
              <button className="icon-btn sm" onClick={() => commit(() => { selNote.l = Math.min(3, selNote.l + 1); })}><ArrowRight size={16} /></button>
              <button className="icon-btn sm" onClick={() => commit(() => { selNote.t = Math.max(0, +(selNote.t - (sub() || 0.05)).toFixed(3)); })}><ChevronDown size={16} /></button>
              <button className="icon-btn sm" onClick={() => commit(() => { selNote.t = +(selNote.t + (sub() || 0.05)).toFixed(3); })}><ChevronUp size={16} /></button>
              <button className="chip" style={{ padding: '8px 10px' }} onClick={() => commit(() => { if (selNote.d) delete selNote.d; else selNote.d = +(beat()).toFixed(3); })}>{selNote.d ? 'Tahan' : 'Ketuk'}</button>
              <button className="chip on" style={{ padding: '8px 10px' }} onClick={() => setSheet('pitch')}>♪ {selNote.p != null ? (Array.isArray(selNote.p) ? selNote.p : [selNote.p]).map(midiToName).join('+') : 'Nada'}</button>
              {!isPiano && selNote.p != null && <button className="chip" style={{ padding: '8px 10px' }} onClick={() => commit(() => { delete selNote.p; })}>✕♪</button>}
              <div className="grow" />
              <button className="icon-btn sm" style={{ background: 'rgba(255,59,92,.2)' }} onClick={() => { commit(() => { S.notes.splice(S.sel, 1); S.sel = -1; }); audio.play('ui_back'); }}><Trash2 size={16} color="#ff8da1" /></button>
            </motion.div>
          )}
        </AnimatePresence>
        {S.kb && !S.recording && (
          <PianoPanel oct={S.kbOct} playing={S.playing} onOct={(d) => { S.kbOct = clamp(S.kbOct + d, 2, 6); rerender(); }} onDown={kbDown} onUp={kbUp}
            onReset={() => { S.stepT = null; app.showToast('Langkah mulai dari playhead lagi'); }} />
        )}
        {S.recording && (
          <>
            <div className="ed-float" style={{ left: 44, right: 50, top: 10, textAlign: 'center', fontWeight: 800, fontSize: 13, textShadow: '0 1px 4px #000' }}>
              <span style={{ background: 'rgba(255,59,92,.85)', padding: '6px 12px', borderRadius: 999 }}>● REKAM — ketuk pad mengikuti lagu, tahan untuk tile panjang</span>
            </div>
            <div className="pads" style={{ left: GUTTER, right: STRIP }}>
              {[0, 1, 2, 3].map(l => (
                <button key={l} className={hot[l] ? 'hot' : ''} onPointerDown={(e) => padDown(l, e)} onPointerUp={() => padUp(l)} onPointerCancel={() => padUp(l)} onPointerLeave={() => hot[l] && padUp(l)}>{['A', 'S', 'D', 'F'][l]}</button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="ed-tools">
        {toolBtn('play', S.playing ? <Pause size={20} fill="#fff" /> : <Play size={20} fill="#fff" />, S.playing ? 'Jeda' : 'Putar', play)}
        {toolBtn('add', <Plus size={20} />, 'Tambah', () => { S.tool = 'add'; rerender(); }, S.tool === 'add' && !S.recording)}
        {toolBtn('erase', <Eraser size={20} />, 'Hapus', () => { S.tool = 'erase'; S.sel = -1; rerender(); }, S.tool === 'erase' && !S.recording)}
        {toolBtn('rec', <Mic2 size={20} />, 'Rekam', () => { S.recording = !S.recording; S.sel = -1; if (!S.recording) stop(); rerender(); }, S.recording)}
        {toolBtn('kb', <PianoIcon size={20} />, 'Piano', () => { S.kb = !S.kb; S.stepT = null; S.recording = false; S.sel = -1; rerender(); }, S.kb)}
        {isPiano && toolBtn('pitch', <Music size={20} />, midiToName(S.pitch), () => setSheet('pitch'))}
        {toolBtn('snap', <Grid3x3 size={20} />, snapLabel, () => { const i = SNAPS.findIndex(x => x.d === S.snap); S.snap = SNAPS[(i + 1) % SNAPS.length].d; rerender(); })}
        {toolBtn('zin', <ZoomIn size={20} />, 'Zoom +', () => { S.pps = Math.min(900, S.pps * 1.3); rerender(); })}
        {toolBtn('zout', <ZoomOut size={20} />, 'Zoom −', () => { S.pps = Math.max(70, S.pps / 1.3); rerender(); })}
        {toolBtn('undo', <Undo2 size={20} />, 'Undo', undo)}
        {toolBtn('redo', <Redo2 size={20} />, 'Redo', redo)}
        {S.buffer && toolBtn('auto', <Wand2 size={20} />, 'Auto Tile', () => { stop(); setSheet('auto'); })}
        {toolBtn('repeat', <Copy size={20} />, 'Ulangi Bar', () => {
          const bar = beat() * 4, t1 = snapT(S.time), t0 = t1 - bar;
          const src = S.notes.filter(n => n.t >= t0 - 0.001 && n.t < t1 - 0.001);
          if (!src.length) { app.showToast('Tidak ada tile di 1 bar sebelum playhead', 'error'); return; }
          commit(() => { for (const n of src) if (!S.notes.some(m => m.l === n.l && Math.abs(m.t - (n.t + bar)) < 0.02)) S.notes.push({ ...n, t: +(n.t + bar).toFixed(3) }); });
          S.time = t1 + bar; app.showToast(`${src.length} tile diulang ✓`, 'success');
        })}
        {toolBtn('metro', <MetroIcon size={20} />, 'Metronom', () => { S.metro = !S.metro; S.lastBeat = -1; rerender(); }, S.metro)}
        {toolBtn('rate', <GaugeIcon size={20} />, S.rate === 1 ? 'Laju 1x' : `Laju ${S.rate}x`, () => { const was = S.playing; stop(); S.rate = S.rate === 1 ? 0.75 : S.rate === 0.75 ? 0.5 : 1; if (was) play(); rerender(); }, S.rate !== 1)}
        {toolBtn('test', <FlaskConical size={20} />, 'Tes Main', test)}
      </div>

      <Sheet open={sheet === 'auto'} onClose={() => setSheet(null)}>
        <AutoSheet S={S} onDone={(notes, info) => { commit(() => { S.notes = notes; }); if (info) Object.assign(S.song, info); setSheet(null); }} />
      </Sheet>
      <Sheet open={sheet === 'info'} onClose={() => setSheet(null)}>
        <InfoSheet S={S} onChange={() => { setDirty(true); rerender(); }} onClear={() => { commit(() => { S.notes = []; S.sel = -1; }); setSheet(null); }}
          onQuantize={() => { if (!S.snap) { app.showToast('Pilih snap selain "Bebas" dulu', 'error'); return; } commit(() => { const seen = new Set(); S.notes = S.notes.map(n => ({ ...n, t: +snapT(n.t).toFixed(3), ...(n.d ? { d: +Math.max(sub(), Math.round(n.d / sub()) * sub()).toFixed(3) } : {}) })).filter(n => { const k = n.l + ':' + n.t; if (seen.has(k)) return false; seen.add(k); return true; }); S.sel = -1; }); app.showToast('Semua tile dirapikan ke grid ✓', 'success'); setSheet(null); }}
          onMirror={() => { commit(() => { S.notes.forEach(n => { n.l = 3 - n.l; }); }); app.showToast('Chart dicerminkan 🪞', 'success'); setSheet(null); }}
          onShift={(dt) => { commit(() => { S.notes = S.notes.map(n => ({ ...n, t: Math.max(0, +(n.t + dt).toFixed(3)) })); }); }} />
      </Sheet>
      <Sheet open={sheet === 'pitch'} onClose={() => setSheet(null)}>
        <PitchSheet value={selNote ? (Array.isArray(selNote.p) ? selNote.p[0] : selNote.p ?? S.pitch) : S.pitch}
          onPick={(p) => { S.pitch = p; if (selNote) commit(() => { selNote.p = p; }); else rerender(); }} onClose={() => setSheet(null)} />
      </Sheet>
    </motion.div>
  );
}

function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, Math.abs(h) / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function AutoSheet({ S, onDone }) {
  const [diff, setDiff] = useState('normal');
  const [holds, setHolds] = useState(true);
  const [range, setRange] = useState('all');
  const [style, setStyle] = useState('melody');
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(0);
  const run = async () => {
    setBusy(true);
    try {
      const f = await getFeatures(S.song.id, S.buffer, p => setProg(p));
      const len = S.buffer.duration;
      const r0 = range === 'all' ? 0.4 : S.time, r1 = range === 'next' ? Math.min(len - 0.5, S.time + 30) : len - 0.6;
      const keepBpm = range !== 'all';
      const r = await autoTile(f, { difficulty: diff, holds, style, range: [r0, r1], seed: Math.floor(Math.random() * 1000), bpm: keepBpm ? S.song.bpm : undefined, offset: keepBpm ? S.song.offset : undefined });
      const kept = S.notes.filter(n => n.t < r0 - 0.01 || n.t > r1 + 0.01);
      audio.play('upload'); haptics.success();
      onDone([...kept, ...r.notes].sort((a, b) => a.t - b.t), range === 'all' ? { bpm: r.bpm, offset: r.offset } : null);
    } catch (e) { setBusy(false); }
  };
  return (
    <div>
      <h2><Wand2 size={20} /> Auto Tiling</h2>
      <p className="muted small" style={{ fontWeight: 700 }}>Menganalisis beat, melodi, dan nada panjang dari audio, lalu menyusun tile yang enak dimainkan.</p>
      <div className="field"><label>Kesulitan</label><Seg value={diff} onChange={setDiff} options={DIFFICULTIES.map(d => ({ value: d.id, label: d.name }))} /></div>
      <div className="field"><label>Gaya pola</label><Seg value={style} onChange={setStyle} options={PATTERNS.map(p => ({ value: p.id, label: p.name }))} /></div>
      <div className="field"><label>Bagian</label><Seg value={range} onChange={setRange} options={[{ value: 'all', label: 'Seluruh lagu' }, { value: 'from', label: 'Dari playhead' }, { value: 'next', label: '30 dtk ke depan' }]} /></div>
      <div className="set-row" style={{ borderBottom: 0 }}><div className="t"><b>Tile tahan</b><span>Buat tile panjang di nada berkelanjutan</span></div><Switch on={holds} onChange={setHolds} /></div>
      {busy && <div className="progress" style={{ margin: '6px 0 14px' }}><i style={{ width: `${Math.round(Math.max(0.1, prog) * 100)}%` }} /></div>}
      <div className="sheet-actions"><Btn block onClick={run} disabled={busy} sound="confirm"><Wand2 size={18} /> {busy ? 'Menyusun…' : range === 'all' ? 'Ganti semua tile' : 'Isi bagian ini'}</Btn></div>
    </div>
  );
}

function InfoSheet({ S, onChange, onClear, onQuantize, onMirror, onShift }) {
  const [, f] = useState(0); const up = () => { f(x => x + 1); onChange(); };
  const taps = useRef([]);
  const [confirm, setConfirm] = useState(false);
  const tap = () => {
    const now = performance.now(); taps.current = taps.current.filter(t => now - t < 3000); taps.current.push(now);
    audio.play('toggle'); haptics.tap();
    if (taps.current.length >= 4) {
      const iv = (taps.current[taps.current.length - 1] - taps.current[0]) / (taps.current.length - 1);
      S.song.bpm = Math.round(60000 / iv); up();
    }
  };
  return (
    <div>
      <h2>Info Lagu</h2>
      <div className="field"><label>Judul</label><input className="input" value={S.song.title} maxLength={60} onChange={e => { S.song.title = e.target.value; up(); }} /></div>
      <div className="field"><label>Artis</label><input className="input" value={S.song.artist || ''} maxLength={60} onChange={e => { S.song.artist = e.target.value; up(); }} /></div>
      <div className="field"><label>Tema · {THEMES[S.song.theme]?.name}</label>
        <div className="theme-pick">{THEME_IDS.map(t => <button key={t} className={S.song.theme === t ? 'on' : ''} style={{ background: coverGradient(t) }} onClick={() => { S.song.theme = t; audio.play('toggle'); up(); }} />)}</div>
      </div>
      <div className="field"><label>Tempo (BPM) — untuk grid snap</label>
        <div className="row">
          <button className="icon-btn" onClick={() => { S.song.bpm = Math.max(40, +(S.song.bpm - 1).toFixed(2)); up(); }}>−</button>
          <input className="input grow center" inputMode="decimal" value={S.song.bpm} onChange={e => { const v = parseFloat(e.target.value); if (v > 0) { S.song.bpm = v; up(); } }} />
          <button className="icon-btn" onClick={() => { S.song.bpm = Math.min(300, +(S.song.bpm + 1).toFixed(2)); up(); }}>+</button>
          <Btn kind="ghost" onClick={tap} sound={null}>Tap</Btn>
        </div>
      </div>
      <div className="field"><label>Offset ketukan pertama · {(S.song.offset || 0).toFixed(3)} dtk</label>
        <div className="row">
          <button className="icon-btn" onClick={() => { S.song.offset = Math.max(0, +((S.song.offset || 0) - 0.01).toFixed(3)); up(); }}>−</button>
          <input type="range" className="grow" min={0} max={Math.max(1, 60 / S.song.bpm)} step={0.005} value={S.song.offset || 0} onChange={e => { S.song.offset = +e.target.value; up(); }} />
          <button className="icon-btn" onClick={() => { S.song.offset = +((S.song.offset || 0) + 0.01).toFixed(3); up(); }}>+</button>
        </div>
        <Btn kind="ghost" block style={{ marginTop: 8 }} onClick={() => { S.song.offset = +S.time.toFixed(3); up(); }}>Jadikan posisi playhead sebagai ketukan</Btn>
      </div>
      <div className="field"><label>Alat chart</label>
        <div style={{ display: 'grid', gap: 8 }}>
          <Btn kind="ghost" block onClick={onQuantize}><AlignVerticalJustifyCenter size={18} /> Rapikan semua tile ke grid</Btn>
          <Btn kind="ghost" block onClick={onMirror}><FlipHorizontal2 size={18} /> Cerminkan chart (kiri ↔ kanan)</Btn>
          <div className="row"><span className="grow small muted" style={{ fontWeight: 800 }}>Geser semua tile</span>
            {[-0.05, -0.01, 0.01, 0.05].map(d => <button key={d} className="chip" style={{ padding: '8px 10px' }} onClick={() => { audio.play('toggle'); onShift(d); }}>{d > 0 ? '+' : ''}{Math.round(d * 1000)}ms</button>)}
          </div>
        </div>
      </div>
      <Btn kind="danger" block onClick={() => { if (!confirm) setConfirm(true); else onClear(); }}><Trash2 size={18} /> {confirm ? 'Yakin hapus semua tile?' : 'Hapus semua tile'}</Btn>
    </div>
  );
}

function PitchSheet({ value, onPick, onClose }) {
  const [oct, setOct] = useState(Math.floor((value ?? 72) / 12) - 1);
  const whites = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23];
  const blacks = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5], [13, 7], [15, 8], [18, 10], [20, 11], [22, 12]];
  const base = (oct + 1) * 12;
  const pick = (m) => { playPiano(m, { vel: 0.8 }); onPick(m); };
  return (
    <div>
      <div className="row"><h2 className="grow">Pilih Nada</h2><span className="chip on">{midiToName(value ?? 72)}</span></div>
      <div className="keyboard">
        {whites.map(w => <button key={w} className={`w ${value === base + w ? 'on' : ''}`} onPointerDown={() => pick(base + w)}>{midiToName(base + w)}</button>)}
        {blacks.map(([b, after]) => <button key={b} className={`b ${value === base + b ? 'on' : ''}`} style={{ left: `calc(${(after + 1) * (100 / 14)}% - 4.5%)` }} onPointerDown={() => pick(base + b)} />)}
      </div>
      <div className="row">
        <Btn kind="ghost" className="grow" onClick={() => setOct(o => Math.max(2, o - 1))}>Oktaf −</Btn>
        <span className="display" style={{ fontSize: 20, minWidth: 40, textAlign: 'center' }}>{oct}</span>
        <Btn kind="ghost" className="grow" onClick={() => setOct(o => Math.min(6, o + 1))}>Oktaf +</Btn>
      </div>
      <Btn block style={{ marginTop: 12 }} onClick={onClose}><Check size={18} /> Selesai</Btn>
    </div>
  );
}

// On-screen piano: 2 octaves, multi-touch, press = add tile with that note.
function PianoPanel({ oct, playing, onOct, onDown, onUp, onReset }) {
  const [on, setOn] = useState({});
  const base = (oct + 1) * 12;
  const whites = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23];
  const blacks = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5], [13, 7], [15, 8], [18, 10], [20, 11], [22, 12]];
  const down = (m, e) => { e.preventDefault(); try { e.currentTarget.releasePointerCapture?.(e.pointerId); } catch { /* ignore */ } setOn(o => ({ ...o, [m]: 1 })); onDown(m); };
  const up = (m) => { setOn(o => { if (!o[m]) return o; const c = { ...o }; delete c[m]; return c; }); onUp(m); };
  return (
    <div className="kb-panel">
      <div className="row" style={{ gap: 6, marginBottom: 6 }}>
        <button className="chip" style={{ padding: '6px 10px' }} onClick={() => onOct(-1)}>◀ Oktaf</button>
        <b className="grow center small">{playing ? '● Rekam: mainkan piano mengikuti lagu' : 'Ketuk tuts = tambah tile (tekan bareng = akor)'}</b>
        {!playing && <button className="chip" style={{ padding: '6px 10px' }} onClick={onReset}>↺</button>}
        <button className="chip" style={{ padding: '6px 10px' }} onClick={() => onOct(1)}>Oktaf ▶</button>
      </div>
      <div className="keyboard" style={{ height: 112, margin: 0 }}>
        {whites.map(w => <button key={w} className={`w ${on[base + w] ? 'on' : ''}`} onPointerDown={(e) => down(base + w, e)} onPointerUp={() => up(base + w)} onPointerLeave={() => up(base + w)} onPointerCancel={() => up(base + w)}>{w % 12 === 0 ? midiToName(base + w) : ''}</button>)}
        {blacks.map(([b, after]) => <button key={b} className={`b ${on[base + b] ? 'on' : ''}`} style={{ left: `calc(${(after + 1) * (100 / 14)}% - 3.2%)`, width: '6.4%' }} onPointerDown={(e) => down(base + b, e)} onPointerUp={() => up(base + b)} onPointerLeave={() => up(base + b)} onPointerCancel={() => up(base + b)} />)}
      </div>
    </div>
  );
}
