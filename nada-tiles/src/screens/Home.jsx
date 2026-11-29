import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Sparkles, Clock, Music, Search, Flame, Target, Heart, X } from 'lucide-react';
import { getProfile, levelInfo, dailySong, dailyDoneToday } from '../core/progress.js';
import { useApp, getBest } from '../store.js';
import { Cover, Diff, ModeBadge, SourceBadge, StarsRow, fmtTime, Logo, Btn } from '../components/ui.jsx';

const SORTS = [
  { id: 'recent', label: 'Terbaru' }, { id: 'az', label: 'A–Z' }, { id: 'diff', label: 'Kesulitan' }, { id: 'best', label: 'Skor terbaik' }
];
const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'fav', label: '❤ Favorit' },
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
  const { userSongs, songs, openSheet, setTab, settings, favs, profileVer, updateSettings } = useApp();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const all = useMemo(() => [...userSongs, ...songs], [userSongs, songs]);
  const sort = settings.sort || 'recent';
  const list = useMemo(() => {
    let l = all.filter(s => filter === 'all' || (filter === 'fav' ? favs[s.id] : s.source === filter || s.mode === filter));
    if (q.trim()) { const k = q.toLowerCase(); l = l.filter(s => `${s.title} ${s.artist || ''} ${s.creator || ''}`.toLowerCase().includes(k)); }
    if (sort === 'az') l = [...l].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'diff') l = [...l].sort((a, b) => (b.difficulty || 0) - (a.difficulty || 0));
    if (sort === 'best') l = [...l].sort((a, b) => (getBest(b.id)?.score || 0) - (getBest(a.id)?.score || 0));
    return l;
  }, [all, filter, q, sort, favs]);
  const profile = useMemo(() => getProfile(), [profileVer]);
  const lv = levelInfo(profile.xp);
  const daily = useMemo(() => dailySong(songs), [songs]);
  const dailyDone = useMemo(() => dailyDoneToday(), [profileVer]);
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

      <motion.button className="card row" style={{ width: '100%', gap: 12, padding: 12, marginBottom: 14, textAlign: 'left' }} onClick={() => openSheet({ type: 'profile' })}
        initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="lv-badge"><small>LV</small>{lv.level}</div>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontSize: 15 }}>{settings.name || 'Pemain'}</b><span className="small muted" style={{ fontWeight: 800 }}>{lv.into}/{lv.need} XP</span></div>
          <div className="progress" style={{ height: 8, marginTop: 6 }}><i style={{ width: `${Math.round(lv.pct * 100)}%` }} /></div>
        </div>
        <div className="streak"><Flame size={20} color={profile.streak.count ? '#ff9f1c' : 'rgba(255,255,255,.3)'} fill={profile.streak.count ? '#ff9f1c' : 'none'} /><b>{profile.streak.count}</b></div>
      </motion.button>

      {(() => { const h = profile.history.find(x => all.some(s => s.id === x.id)); const s = h && all.find(x => x.id === h.id); return s ? (
        <button className="chip on" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, padding: '8px 14px' }} onClick={() => openSheet({ type: 'song', id: s.id })}>
          <Play size={14} fill="#1b1440" /> Lanjut main: <b style={{ maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</b>
        </button>) : null; })()}
      {daily && (
        <motion.button className="daily-card" onClick={() => openSheet({ type: 'song', id: daily.id, daily: true })} initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: .1 }}>
          <Cover song={daily} style={{ width: 58, height: 58, borderRadius: 16 }} />
          <div className="grow" style={{ minWidth: 0, textAlign: 'left' }}>
            <div className="small" style={{ fontWeight: 900, letterSpacing: 1, color: '#ffd23f' }}><Target size={12} /> TANTANGAN HARIAN</div>
            <b style={{ display: 'block', fontSize: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{daily.title}</b>
            <span className="small muted" style={{ fontWeight: 700 }}>{dailyDone ? '✓ Selesai hari ini — balik lagi besok!' : 'Selesaikan dengan ≥1★ untuk XP x2'}</span>
          </div>
          <span className="play-dot" style={{ background: dailyDone ? 'var(--green)' : undefined }}>{dailyDone ? '✓' : <Play size={18} fill="#fff" />}</span>
        </motion.button>
      )}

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
      <div className="search"><Search size={18} /><input className="input" placeholder="Cari lagu di koleksimu…" value={q} onChange={e => setQ(e.target.value)} />
        {q && <button className="icon-btn sm" style={{ position: 'absolute', right: 6, top: 7 }} onClick={() => setQ('')}><X size={16} /></button>}</div>
      <div className="chips" style={{ marginBottom: 8 }}>
        {SORTS.map(o => <button key={o.id} className={`chip ${sort === o.id ? 'on' : ''}`} style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => updateSettings({ sort: o.id })}>{o.label}</button>)}
      </div>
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
