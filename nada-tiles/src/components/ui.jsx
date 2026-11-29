import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { Star, Crown, Piano, Music2, User, Download } from 'lucide-react';
import { coverGradient } from '../core/themes.js';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';
import { native } from '../lib/native.js';
import { useApp } from '../store.js';

export function Btn({ kind = 'primary', block, className = '', onClick, children, sound = 'ui_tap', ...rest }) {
  return (
    <button className={`btn btn-${kind} ${block ? 'btn-block' : ''} ${className}`}
      onClick={(e) => { if (sound) audio.play(sound); haptics.tap(); onClick?.(e); }} {...rest}>{children}</button>
  );
}

export function IconBtn({ onClick, children, sm, className = '', sound = 'ui_tap', ...rest }) {
  return (
    <button className={`icon-btn ${sm ? 'sm' : ''} ${className}`} onClick={(e) => { if (sound) audio.play(sound); haptics.tap(); onClick?.(e); }} {...rest}>{children}</button>
  );
}

export function Cover({ song, style, animated = true, className = '' }) {
  const seed = (song.id || 'x').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const cols = [0, 1, 2, 3].map(i => ({ delay: -((seed * (i + 3)) % 24) / 10, dur: 1.8 + ((seed + i * 7) % 10) / 10 }));
  return (
    <div className={`cover ${className}`} style={{ background: coverGradient(song.theme), ...style }}>
      <div className="orb" />
      {(song.cover || song.coverUrl) && <img className="cover-img" src={song.cover || song.coverUrl} alt="" loading="lazy" draggable={false} />}
      {song.emoji && <span className="cover-emoji">{song.emoji}</span>}
      <div className="tiles-deco" style={song.cover || song.coverUrl ? { opacity: 0.35 } : undefined}>
        {cols.map((c, i) => <i key={i} style={{ animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, animationPlayState: animated ? 'running' : 'paused' }} />)}
      </div>
    </div>
  );
}

export function Diff({ n = 1 }) {
  return <span className="diff">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;
}

export function ModeBadge({ song }) {
  if (song.mode === 'piano') return <span className="badge piano"><Piano size={11} /> Piano</span>;
  return <span className="badge audio"><Music2 size={11} /> Musik</span>;
}

export function SourceBadge({ song }) {
  if (song.source === 'mine') return <span className="badge mine"><User size={11} /> Buatanku</span>;
  if (song.source === 'market') return <span className="badge market"><Download size={11} /> Market</span>;
  return null;
}

export function StarsRow({ stars = 0, crowns = 0, size = 14 }) {
  return (
    <span className="row" style={{ gap: 2 }}>
      {[0, 1, 2].map(i => <Star key={i} size={size} fill={i < stars ? '#ffd23f' : 'none'} color={i < stars ? '#ffd23f' : 'rgba(255,255,255,.3)'} />)}
      {crowns > 0 && [0, 1, 2].slice(0, crowns).map(i => <Crown key={'c' + i} size={size} fill="#ffb4ff" color="#ffb4ff" />)}
    </span>
  );
}

export const fmtTime = (s) => { s = Math.max(0, Math.round(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const fmtNum = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'rb' : String(n || 0);

export function Switch({ on, onChange }) {
  return <button className={`switch ${on ? 'on' : ''}`} onClick={() => { audio.play('toggle'); haptics.tap(); onChange(!on); }} aria-pressed={on} />;
}

export function Seg({ value, options, onChange }) {
  return (
    <div className="seg">
      {options.map(o => (
        <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => { audio.play('toggle'); haptics.tap(); onChange(o.value); }}>{o.label}</button>
      ))}
    </div>
  );
}

// Bottom sheet with drag-to-dismiss and Android back support.
export function Sheet({ open, onClose, children }) {
  const controls = useDragControls();
  useEffect(() => {
    if (!open) return;
    return native.onBack(() => { onClose(); return true; });
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className="sheet" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 100 || i.velocity.y > 500) onClose(); }}>
            <div className="grab-zone" onPointerDown={(e) => controls.start(e)}><div className="grabber" /></div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function Toast() {
  const toast = useApp(s => s.toast);
  return (
    <AnimatePresence>
      {toast && (
        <motion.div key={toast.id} className={`toast ${toast.kind}`} initial={{ y: -60, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }} exit={{ y: -60, opacity: 0, x: '-50%' }}>
          {toast.text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CountUp({ to, dur = 1200, delay = 0 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf, start;
    const tick = (ts) => {
      if (!start) start = ts + delay;
      const t = Math.max(0, Math.min(1, (ts - start) / dur));
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, dur, delay]);
  return <>{v}</>;
}

export function Confetti({ n = 60 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const g = c.getContext('2d');
    const W = c.width = c.offsetWidth * 2, H = c.height = c.offsetHeight * 2;
    const cols = ['#ff4fa3', '#8b5cff', '#3fe0ff', '#ffd23f', '#3ddc97', '#ffffff'];
    const ps = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 26, vy: -Math.random() * 26 - 8, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, s: 8 + Math.random() * 10, c: cols[Math.floor(Math.random() * cols.length)] }));
    let raf, t0 = performance.now();
    const tick = (ts) => {
      g.clearRect(0, 0, W, H);
      for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.7; p.vx *= 0.99; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
      if (ts - t0 < 3500) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 6 }} />;
}

export function Avatar({ name = '?' }) {
  const h = (name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) * 47) % 360;
  return <span className="avatar" style={{ background: `hsl(${h} 70% 55%)` }}>{(name.trim()[0] || '?').toUpperCase()}</span>;
}

export function BgNotes() {
  const items = useRef(Array.from({ length: 10 }, (_, i) => ({ left: (i * 37) % 100, dur: 14 + (i * 7) % 12, delay: -(i * 3.3), ch: ['♪', '♫', '♩', '♬'][i % 4], size: 16 + (i * 5) % 18 }))).current;
  return (
    <div className="bg-notes">
      {items.map((it, i) => <span key={i} style={{ left: it.left + '%', animationDuration: it.dur + 's', animationDelay: it.delay + 's', fontSize: it.size }}>{it.ch}</span>)}
    </div>
  );
}

export function Logo({ size = 42 }) {
  return (
    <div className="logo-mark" style={{ width: size, height: size, borderRadius: size * 0.31 }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24">
        <rect x="2" y="3" width="5" height="9" rx="1.5" fill="#0b0920" />
        <rect x="9.5" y="9" width="5" height="9" rx="1.5" fill="#0b0920" />
        <rect x="17" y="5" width="5" height="9" rx="1.5" fill="#0b0920" opacity=".8" />
        <circle cx="12" cy="21" r="1.6" fill="#fff" />
      </svg>
    </div>
  );
}
