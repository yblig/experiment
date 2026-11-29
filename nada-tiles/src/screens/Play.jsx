import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play as PlayIcon, RotateCcw, LogOut, Heart, Star, Crown, ChevronLeft, Zap, Share2, Trophy } from 'lucide-react';
import { Share } from '@capacitor/share';
import { recordPlay } from '../core/progress.js';
import { useApp, loadSongAudio, saveBest, getBest } from '../store.js';
import { Game } from '../core/engine.js';
import { Btn, Cover, CountUp, Confetti } from '../components/ui.jsx';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';
import { native } from '../lib/native.js';
import { market } from '../core/api.js';

const TIPS = ['Ketuk tile hitam saat menyentuh garis bawah.', 'Tile panjang? Tahan sampai habis untuk bonus!', 'Dua tile sejajar = ketuk bersamaan.', 'Atur latensi di Pengaturan kalau terasa telat.', 'Dapatkan 3 bintang, lalu kejar mahkota 👑', 'Pakai keyboard? Tombol D F J K, Spasi untuk mulai ⌨️'];

export default function Play({ songId, startAt = 0, autoplay = false, fromEditor = false, songOverride, daily = false }) {
  const app = useApp();
  const song = songOverride || app.findSong(songId);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [phase, setPhase] = useState('loading'); // loading | play | paused | failed | done | error
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState('');
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const [runKey, setRunKey] = useState(0);
  const rootRef = useRef(null);
  // Keyboard play: make sure no text field keeps focus and the game screen receives key events.
  const grabFocus = () => { try { if (document.activeElement && document.activeElement !== rootRef.current) document.activeElement.blur?.(); rootRef.current?.focus({ preventScroll: true }); } catch { /* ignore */ } };

  useEffect(() => {
    let dead = false;
    audio.stopMusic(0.4);
    (async () => {
      try {
        const [buf] = await Promise.all([loadSongAudio(song), document.fonts?.ready, new Promise(r => setTimeout(r, 700))]);
        if (dead) return;
        setPhase('play');
        await new Promise(r => requestAnimationFrame(r));
        const s = app.settings;
        const safeTop = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top')) || 0;
        gameRef.current = new Game(canvasRef.current, song, buf, {
          speed: s.speed, noFail: s.noFail || autoplay, latency: s.latency, hitSound: s.hitSound, hitSoundType: s.hitSoundType, autoplay, startAt, safeTop,
          rate: fromEditor ? 1 : s.rate, endless: !fromEditor && s.endless, focus: s.focus, autoStart: s.autoStart, mirror: s.mirror, random: s.random, hidden: s.hidden, lives: s.lives, skin: s.skin, bgDim: s.bgDim, showTiming: s.showTiming,
          onEvent: (type, data) => {
            if (type === 'start' && song.marketId) market.stat(song.marketId, 'play');
            if (type === 'failed') { setInfo(data); setPhase('failed'); }
            if (type === 'done') {
              const extra = finishRun(data);
              setInfo({ results: data, ...extra });
              setPhase('done');
              if (data.stars >= 3) { audio.play('win'); haptics.success(); }
              else audio.play('confirm');
            }
          }
        });
        window.__game = gameRef.current;
        grabFocus();
        if (autoplay) gameRef.current.begin();
      } catch (e) {
        if (!dead) { setErr(e.message || String(e)); setPhase('error'); }
      }
    })();
    return () => { dead = true; gameRef.current?.destroy(); gameRef.current = null; };
  }, [runKey]);

  useEffect(() => {
    const offBack = native.onBack(() => {
      const g = gameRef.current;
      if (phase === 'play' && g && g.pause()) { setPhase('paused'); audio.play('ui_back'); return true; }
      exit(); return true;
    });
    const onPause = () => { const g = gameRef.current; if (g && g.pause()) setPhase('paused'); };
    window.addEventListener('nt-pause', onPause);
    return () => { offBack(); window.removeEventListener('nt-pause', onPause); };
  }, [phase]);

  // Save best, XP, achievements, global leaderboard. Returns extra info for the results screen.
  const finishRun = (data) => {
    if (autoplay || fromEditor) return { newBest: false };
    const prev = getBest(song.id);
    const newBest = saveBest(song.id, data);
    const prog = recordPlay(song, data, { daily });
    app.celebrate(prog.achievements);
    if (song.marketId && data.completed && (!prev || data.score > prev.score) && (app.settings.rate || 1) === 1) {
      market.submitScore(song.marketId, app.settings.name || 'Pemain', data);
    }
    return { newBest, prog };
  };

  const exit = () => { gameRef.current?.destroy(); gameRef.current = null; app.pop(); audio.playMusic('music_menu'); };
  const pause = () => { if (gameRef.current?.pause()) { audio.play('ui_tap'); setPhase('paused'); } };
  const resume = () => { audio.play('ui_tap'); setPhase('play'); gameRef.current?.resume(); setTimeout(grabFocus, 0); };
  const restart = () => { audio.play('confirm'); setInfo(null); gameRef.current?.destroy(); gameRef.current = null; setPhase('loading'); setRunKey(k => k + 1); };
  const revive = () => { audio.play('crown'); haptics.medium(); if (gameRef.current?.revive()) setPhase('play'); };
  const giveUp = () => {
    const results = info?.results || gameRef.current?.results(false);
    setInfo({ results, ...finishRun(results) }); setPhase('done');
  };

  if (!song) return null;
  return (
    <motion.div className="play" ref={rootRef} tabIndex={-1} onPointerDown={grabFocus} style={{ outline: 'none' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <canvas ref={canvasRef} key={runKey} />
      {phase === 'play' && !autoplay && <button className="pause-btn" onClick={pause} aria-label="Jeda"><Pause size={20} fill="#fff" /></button>}
      {autoplay && phase === 'play' && <button className="pause-btn" onClick={exit} aria-label="Tutup"><ChevronLeft size={22} /></button>}
      <AnimatePresence>
        {phase === 'loading' && <Loading key="l" song={song} tip={tip} />}
        {phase === 'error' && (
          <Over key="e">
            <h2>Waduh 😵</h2>
            <p className="muted center">Lagu tidak bisa dimuat: {err}</p>
            <Btn kind="ghost" onClick={exit}><LogOut size={18} /> Kembali</Btn>
          </Over>
        )}
        {phase === 'paused' && (
          <Over key="p">
            <motion.h2 initial={{ scale: 0.6 }} animate={{ scale: 1 }} style={{ fontSize: 40 }}>Jeda</motion.h2>
            <p className="muted" style={{ fontWeight: 700 }}>{song.title}</p>
            <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 300, marginTop: 20 }}>
              <Btn onClick={resume}><PlayIcon size={20} fill="#fff" /> Lanjut</Btn>
              <Btn kind="ghost" onClick={restart}><RotateCcw size={18} /> Ulang</Btn>
              <Btn kind="ghost" onClick={exit}><LogOut size={18} /> {fromEditor ? 'Kembali ke Editor' : 'Keluar'}</Btn>
            </div>
          </Over>
        )}
        {phase === 'failed' && <Revive key="f" info={info} onRevive={revive} onGiveUp={giveUp} />}
        {phase === 'done' && info && <Results key="d" song={song} info={info} onRestart={restart} onExit={exit} fromEditor={fromEditor} />}
      </AnimatePresence>
    </motion.div>
  );
}

function Over({ children }) {
  return <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{children}</motion.div>;
}

function Loading({ song, tip }) {
  return (
    <motion.div className="overlay" style={{ background: '#0b0920' }} initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }}>
      <motion.div initial={{ scale: 0.7, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', damping: 12 }}>
        <Cover song={song} style={{ width: 190, height: 190, borderRadius: 36, boxShadow: '0 20px 60px rgba(139,92,255,.45)' }} />
      </motion.div>
      <h2 style={{ marginTop: 22, fontSize: 26 }} className="center">{song.title}</h2>
      <p className="muted" style={{ fontWeight: 700, margin: '4px 0 22px' }}>{song.artist}</p>
      <div className="wave-anim" style={{ height: 50 }}>{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}</div>
      <p className="muted small center" style={{ fontWeight: 700, maxWidth: 280 }}>💡 {tip}</p>
    </motion.div>
  );
}

function Revive({ info, onRevive, onGiveUp }) {
  const [left, setLeft] = useState(5);
  const can = info?.canRevive;
  useEffect(() => {
    if (!can) { const t = setTimeout(onGiveUp, 900); return () => clearTimeout(t); }
    const iv = setInterval(() => setLeft(l => { if (l <= 1) { clearInterval(iv); setTimeout(onGiveUp, 0); return 0; } audio.play('count'); return l - 1; }), 1000);
    return () => clearInterval(iv);
  }, []);
  return (
    <Over>
      <motion.h2 initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ fontSize: 34 }}>{can ? 'Lanjutkan?' : 'Yah, meleset!'}</motion.h2>
      {can && (
        <>
          <div className="revive-ring">
            <svg width="150" height="150"><circle cx="75" cy="75" r="66" stroke="rgba(255,255,255,.15)" strokeWidth="10" fill="none" />
              <motion.circle cx="75" cy="75" r="66" stroke="url(#rg)" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={415} initial={{ strokeDashoffset: 0 }} animate={{ strokeDashoffset: 415 }} transition={{ duration: 5, ease: 'linear' }} />
              <defs><linearGradient id="rg"><stop offset="0" stopColor="#ff4fa3" /><stop offset="1" stopColor="#3fe0ff" /></linearGradient></defs></svg>
            <motion.div key={left} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display" style={{ fontSize: 56, fontWeight: 700 }}>{left}</motion.div>
          </div>
          <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 300 }}>
            <Btn kind="yellow" onClick={onRevive} sound={null}><Heart size={20} fill="#2b1600" /> Hidupkan lagi (gratis)</Btn>
            <Btn kind="ghost" onClick={onGiveUp}>Lihat hasil</Btn>
          </div>
        </>
      )}
    </Over>
  );
}

function Results({ song, info, onRestart, onExit, fromEditor }) {
  const r = info.results;
  useEffect(() => {
    const ts = [0, 1, 2].filter(i => i < r.stars).map(i => setTimeout(() => { audio.play('star', { rate: 1 + i * 0.12 }); haptics.light(); }, 500 + i * 380));
    const tc = r.crowns ? setTimeout(() => audio.play('crown'), 1700) : null;
    return () => { ts.forEach(clearTimeout); clearTimeout(tc); };
  }, []);
  return (
    <Over>
      {(r.stars >= 3 || r.fullCombo) && <Confetti n={r.fullCombo ? 120 : 60} />}
      <motion.p className="muted" style={{ fontWeight: 800, letterSpacing: 2, margin: 0 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{r.completed ? 'LAGU SELESAI' : 'GAME OVER'}</motion.p>
      <h2 className="center" style={{ fontSize: 24, margin: '6px 0 10px' }}>{song.title}</h2>
      <div className="result-stars">
        {[0, 1, 2].map(i => (
          <motion.div key={i} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.5 + i * 0.38, type: 'spring', damping: 9 }} style={{ marginBottom: i === 1 ? 14 : 0 }}>
            <Star size={i === 1 ? 64 : 50} fill={i < r.stars ? '#ffd23f' : 'rgba(255,255,255,.08)'} color={i < r.stars ? '#ffb703' : 'rgba(255,255,255,.25)'} strokeWidth={1.5} />
          </motion.div>
        ))}
      </div>
      <div className="result-crowns">
        {[0, 1, 2].slice(0, r.crowns).map(i => (
          <motion.div key={i} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.7 + i * 0.15, type: 'spring' }}><Crown size={34} fill="#ffb4ff" color="#ff7bff" /></motion.div>
        ))}
      </div>
      <div className="big-score"><CountUp to={r.score} delay={300} /></div>
      <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        {r.fullCombo && <motion.div className="new-best" style={{ background: 'linear-gradient(120deg,#7df9ff,#c77dff)', color: '#1b1440' }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2, type: 'spring' }}>💎 FULL COMBO</motion.div>}
        {info.newBest && <motion.div className="new-best" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.4, type: 'spring' }}>REKOR BARU!</motion.div>}
        {info.prog && <motion.div className="new-best" style={{ background: 'linear-gradient(120deg,#3ddc97,#3fe0ff)', color: '#05301f' }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.6, type: 'spring' }}>+{info.prog.xp} XP{info.prog.daily ? ' · HARIAN x2' : ''}{info.prog.bonus ? ' · 🎁 bonus hari ini' : ''}</motion.div>}
        {info.prog?.levelUp > 0 && <motion.div className="new-best" style={{ background: 'linear-gradient(120deg,#ff4fa3,#8b5cff)', color: '#fff' }} initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 1.9 }}>⬆ LEVEL {info.prog.levelUp}!</motion.div>}
      </div>
      <div className="stat-grid" style={{ width: '100%', maxWidth: 340, margin: '18px 0', gridTemplateColumns: 'repeat(4,1fr)' }}>
        <div className="stat"><b style={{ color: '#ffe66d' }}>{r.perfect}</b><span>PERFECT</span></div>
        <div className="stat"><b style={{ color: '#7df9ff' }}>{r.great}</b><span>GREAT</span></div>
        <div className="stat"><b>{r.cool}</b><span>COOL</span></div>
        <div className="stat"><b style={{ color: '#ff8da1' }}>{r.miss}</b><span>MISS</span></div>
      </div>
      <div className="row" style={{ gap: 18, marginBottom: 22, fontWeight: 800 }}>
        <span><Zap size={14} color="#ffd23f" /> Combo {r.maxCombo}</span>
        <span>🎯 Akurasi {Math.round(r.accuracy * 100)}%</span>
      </div>
      {r.laps > 1 && <p style={{ fontWeight: 900, color: '#ffd23f', margin: '-10px 0 12px' }}>♾️ Bertahan {r.laps - 1} lap!</p>}
      {r.log?.length > 4 && <TimingGraph log={r.log} span={r.span} />}
      {(r.early > 0 || r.late > 0) && <p className="small muted" style={{ fontWeight: 800, marginTop: -12, marginBottom: 16 }}>⏪ Cepat {r.early} · Lambat {r.late} ⏩ {r.early > r.late * 2 && r.early > 5 ? '— coba atur latensi lebih kecil' : r.late > r.early * 2 && r.late > 5 ? '— coba atur latensi lebih besar' : ''}</p>}
      <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 320 }}>
        <div className="row">
          <Btn className="grow" onClick={onRestart} sound={null}><RotateCcw size={18} /> Main lagi</Btn>
          <Btn kind="ghost" onClick={() => shareScore(song, r)}><Share2 size={18} /></Btn>
        </div>
        <Btn kind="ghost" onClick={onExit}>{fromEditor ? 'Kembali ke Editor' : 'Pilih lagu lain'}</Btn>
      </div>
    </Over>
  );
}

async function shareScore(song, r) {
  const text = `Aku dapet ${'⭐'.repeat(r.stars)}${'👑'.repeat(r.crowns)} ${r.score} poin${r.fullCombo ? ' FULL COMBO 💎' : ''} di "${song.title}" — Nada Tiles 🎹${song.marketId ? `\nhttps://nada-tiles.vercel.app/#lagu=${song.marketId}` : '\nhttps://nada-tiles.vercel.app'}`;
  try { await Share.share({ title: 'Skor Nada Tiles', text }); }
  catch { try { await navigator.clipboard.writeText(text); useApp.getState().showToast('Skor disalin 📋', 'success'); } catch { /* ignore */ } }
}

// Each dot is one tile: above the line = late, below = early. Red bars = misses.
function TimingGraph({ log, span }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth, H = c.clientHeight; c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const [t0, t1] = span || [log[0].t, log[log.length - 1].t];
    const x = (t) => 6 + (W - 12) * Math.max(0, Math.min(1, (t - t0) / Math.max(0.1, t1 - t0)));
    const y = (dt) => H / 2 + Math.max(-1, Math.min(1, dt / 0.18)) * (H / 2 - 6);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, H / 2 - (0.075 / 0.18) * (H / 2 - 6), W, (0.15 / 0.18) * (H / 2 - 6));
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, H / 2, W, 1);
    const col = { p: '#ffe66d', g: '#7df9ff', c: '#ffffff' };
    for (const e of log) {
      if (e.m) { g.fillStyle = 'rgba(255,59,92,.8)'; g.fillRect(x(e.t) - 1, 4, 2, H - 8); continue; }
      g.fillStyle = col[e.j] || '#fff'; g.beginPath(); g.arc(x(e.t), y(e.dt), 2, 0, Math.PI * 2); g.fill();
    }
  }, [log]);
  return (
    <div style={{ width: '100%', maxWidth: 340, marginBottom: 14 }}>
      <div className="row small muted" style={{ justifyContent: 'space-between', fontWeight: 800, marginBottom: 4 }}><span>⏩ lambat</span><span>Grafik ketukan</span><span>cepat ⏪</span></div>
      <canvas ref={ref} className="tgraph" style={{ width: '100%', height: 70, borderRadius: 12, background: 'rgba(0,0,0,.25)', display: 'block' }} />
    </div>
  );
}
