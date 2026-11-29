import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Sparkles, Clock, Music } from 'lucide-react';
import { useApp, getBest } from '../store.js';
import { Cover, Diff, ModeBadge, SourceBadge, StarsRow, fmtTime, Logo, Btn } from '../components/ui.jsx';

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'example', label: 'Contoh' },
  { id: 'mine', label: 'Buatanku' },
  { id: 'market', label: 'Unduhan' },
  { id: 'piano', label: 'Piano' },
  { id: 'audio', label: 'Musik MP3' }
];

export function SongRow({ song, i = 0, onClick }) {
  const best = getBest(song.id);
  return (
    <motion.button className="song-row" onClick={onClick}
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.04 }}>
      <Cover song={song} />
      <div className="info">
        <h3>{song.title}</h3>
        <div className="sub">{song.artist || 'Tanpa artis'}{song.creator ? ` · oleh ${song.creator}` : ''}</div>
        <div className="meta">
          <ModeBadge song={song} />
          <SourceBadge song={song} />
          <Diff n={song.difficulty || 1} />
          <span>{fmtTime(song.duration)}</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
        <div className="play-dot"><Play size={18} fill="#fff" /></div>
        {best && <StarsRow stars={best.stars} crowns={best.crowns} size={10} />}
      </div>
    </motion.button>
  );
}

export default function Home() {
  const { userSongs, songs, openSheet, setTab, settings } = useApp();
  const [filter, setFilter] = useState('all');
  const all = useMemo(() => [...userSongs, ...songs], [userSongs, songs]);
  const list = all.filter(s => filter === 'all' || s.source === filter || s.mode === filter);
  const featured = songs.slice(0, 5);
  const hour = new Date().getHours();
  const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 19 ? 'Selamat sore' : 'Selamat malam';

  return (
    <div className="screen">
      <div className="topbar">
        <div className="logo">
          <Logo />
          <div>
            <h1>Nada <span className="grad-text">Tiles</span></h1>
            <small>{greet}{settings.name ? `, ${settings.name}` : ''} 👋</small>
          </div>
        </div>
      </div>

      <div className="featured">
        {featured.map((s, i) => (
          <motion.button key={s.id} className="feat-card" onClick={() => openSheet({ type: 'song', id: s.id })}
            initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.07, type: 'spring', damping: 18 }}>
            <Cover song={s} style={{ position: 'absolute', inset: 0 }} />
            <span className="feat-tag">{i === 0 ? '🔥 Populer' : s.mode === 'piano' ? '🎹 Piano klasik' : '🎧 Musik original'}</span>
            <div style={{ position: 'relative' }}>
              <h3>{s.title}</h3>
              <p>{s.artist}</p>
            </div>
            <span className="feat-play"><Play size={24} fill="#1b1440" /></span>
          </motion.button>
        ))}
      </div>

      <motion.button className="create-card" style={{ background: 'linear-gradient(120deg,#ff4fa3,#8b5cff)', minHeight: 110, marginTop: 14 }}
        onClick={() => setTab('studio')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <span className="ico"><Sparkles size={28} /></span>
        <h3>Bikin lagu sendiri</h3>
        <p>Upload MP3, biar Auto Tiling yang susun not-nya. Atau atur sendiri di Studio.</p>
      </motion.button>

      <div className="section-title"><h2>Daftar Lagu</h2><span>{list.length} lagu</span></div>
      <div className="chips" style={{ marginBottom: 12 }}>
        {FILTERS.map(f => <button key={f.id} className={`chip ${filter === f.id ? 'on' : ''}`} onClick={() => setFilter(f.id)}>{f.label}</button>)}
      </div>
      <div className="song-list">{list.map((s, i) => <SongRow key={s.id} song={s} i={i} onClick={() => openSheet({ type: 'song', id: s.id })} />)}</div>
      {list.length === 0 && (
        <div className="empty">
          <Music size={36} />
          <h3>Belum ada lagu di sini</h3>
          <p className="small">{filter === 'market' ? 'Cari lagu keren di Market lalu simpan.' : 'Buat lagu pertamamu di Studio.'}</p>
          <Btn kind="ghost" onClick={() => setTab(filter === 'market' ? 'market' : 'studio')} style={{ marginTop: 10 }}>{filter === 'market' ? 'Buka Market' : 'Buka Studio'}</Btn>
        </div>
      )}
    </div>
  );
}
