import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play as PlayIcon, RotateCcw, LogOut, Heart, Star, Crown, ChevronLeft, Zap } from 'lucide-react';
import { useApp, loadSongAudio, saveBest } from '../store.js';
import { Game } from '../core/engine.js';
import { Btn, Cover, CountUp, Confetti } from '../components/ui.jsx';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';
import { native } from '../lib/native.js';
import { market } from '../core/api.js';

const TIPS = ['Ketuk tile hitam saat menyentuh garis bawah.', 'Tile panjang? Tahan sampai habis untuk bonus!', 'Dua tile sejajar = ketuk bersamaan.', 'Atur latensi di Pengaturan kalau terasa telat.', 'Dapatkan 3 bintang, lalu kejar mahkota 👑'];

export default function Play({ songId, startAt = 0, autoplay = false, fromEditor = false, songOverride }) {
  const app = useApp();
  const song = songOverride || app.findSong(songId);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [phase, setPhase] = useState('loading'); // loading | play | paused | failed | done | error
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState('');
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const [runKey, setRunKey] = useState(0);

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
          speed: s.speed, noFail: s.noFail || autoplay, latency: s.latency, hitSound: s.hitSound, autoplay, startAt, safeTop,
          onEvent: (type, data) => {
            if (type === 'start' && song.marketId) market.stat(song.marketId, 'play');
            if (type === 'failed') { setInfo(data); setPhase('failed'); }
            if (type === 'done') {
              const newBest = !autoplay && !fromEditor ? saveBest(song.id, data) : false;
              setInfo({ results: data, newBest });
              setPhase('done');
              if (data.stars >= 3) { audio.play('win'); haptics.success(); }
              else audio.play('confirm');
            }
          }
        });
        window.__game = gameRef.current;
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

  const exit = () => { gameRef.current?.destroy(); gameRef.current = null; app.pop(); audio.playMusic('music_menu'); };
  const pause = () => { if (gameRef.current?.pause()) { audio.play('ui_tap'); setPhase('paused'); } };
  const resume = () => { audio.play('ui_tap'); setPhase('play'); gameRef.current?.resume(); };
  const restart = () => { audio.play('confirm'); setInfo(null); gameRef.current?.destroy(); gameRef.current = null; setPhase('loading'); setRunKey(k => k + 1); };
  const revive = () => { audio.play('crown'); haptics.medium(); if (gameRef.current?.revive()) setPhase('play'); };
  const giveUp = () => {
    const results = info?.results || gameRef.current?.results(false);
    const newBest = !autoplay && !fromEditor ? saveBest(song.id, results) : false;
    setInfo({ results, newBest }); setPhase('done');
  };

  if (!song) return null;
  return (
    <motion.div className="play" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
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
      {r.stars >= 3 && <Confetti />}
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
      {info.newBest && <motion.div className="new-best" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.4, type: 'spring' }} style={{ marginTop: 10 }}>REKOR BARU!</motion.div>}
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
      <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 320 }}>
        <Btn onClick={onRestart} sound={null}><RotateCcw size={18} /> Main lagi</Btn>
        <Btn kind="ghost" onClick={onExit}>{fromEditor ? 'Kembali ke Editor' : 'Pilih lagu lain'}</Btn>
      </div>
    </Over>
  );
}
