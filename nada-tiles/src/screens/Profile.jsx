import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Clock } from 'lucide-react';
import { useApp } from '../store.js';
import { getProfile, levelInfo, ACHIEVEMENTS } from '../core/progress.js';
import { Seg, Cover, StarsRow } from '../components/ui.jsx';

const AVATARS = ['😎', '🙂', '😺', '🐶', '🦊', '🐼', '🐸', '🐵', '🦄', '👾', '🤖', '👻', '🎃', '🌟', '🔥', '🎹', '🎧', '🍓'];
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`; };

export default function ProfileSheet() {
  const app = useApp();
  const ver = useApp(s => s.profileVer);
  const p = useMemo(() => getProfile(), [ver]);
  const lv = levelInfo(p.xp);
  const [tab, setTab] = useState('stats');
  const unlocked = Object.keys(p.achievements).length;
  const hours = Math.floor(p.playSeconds / 3600), mins = Math.round((p.playSeconds % 3600) / 60);
  const stats = [
    ['Main', p.plays], ['Selesai', p.completes], ['Tile diketuk', p.tiles],
    ['Perfect', p.tiles ? Math.round(p.perfects / p.tiles * 100) + '%' : '-'], ['Full Combo', p.fullCombos], ['Combo terbaik', p.bestCombo],
    ['Waktu main', hours ? `${hours}j ${mins}m` : `${mins}m`], ['Lagu dibuat', p.created], ['Dipublish', p.published]
  ];
  return (
    <div>
      <div className="row" style={{ gap: 14 }}>
        <motion.div className="lv-badge" style={{ width: 72, height: 72, fontSize: 32, borderRadius: 22 }} initial={{ rotate: -12, scale: .6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring' }}><small>LEVEL</small>{lv.level}</motion.div>
        <div className="grow">
          <h2>{app.settings.avatar || '😎'} {app.settings.name || 'Pemain'}</h2>
          <div className="small muted" style={{ fontWeight: 800 }}>{p.xp} XP total · {lv.need - lv.into} XP lagi ke level {lv.level + 1}</div>
          <div className="progress" style={{ marginTop: 8 }}><i style={{ width: `${Math.round(lv.pct * 100)}%` }} /></div>
        </div>
      </div>
      <div className="field" style={{ marginBottom: 0 }}><label>Avatar (tampil di komentar)</label>
        <div className="emoji-row">{AVATARS.map(a => <button key={a} className={(app.settings.avatar || '😎') === a ? 'on' : ''} onClick={() => app.updateSettings({ avatar: a })}>{a}</button>)}</div>
      </div>
      <div className="row card" style={{ margin: '14px 0', padding: 12, gap: 12 }}>
        <Flame size={30} color="#ff9f1c" fill={p.streak.count ? '#ff9f1c' : 'none'} />
        <div className="grow"><b style={{ fontSize: 16 }}>{p.streak.count} hari beruntun</b><div className="small muted" style={{ fontWeight: 700 }}>Rekor {p.streak.best} hari · main tiap hari biar apinya nyala 🔥</div></div>
      </div>
      <Seg value={tab} onChange={setTab} options={[{ value: 'stats', label: 'Statistik' }, { value: 'ach', label: `Pencapaian ${unlocked}/${ACHIEVEMENTS.length}` }, { value: 'hist', label: 'Riwayat' }]} />
      <div style={{ marginTop: 14 }}>
        {tab === 'stats' && <div className="stat-grid">{stats.map(([k, v]) => <div key={k} className="stat"><b>{v}</b><span>{k.toUpperCase()}</span></div>)}</div>}
        {tab === 'ach' && (
          <div className="ach-grid">
            {ACHIEVEMENTS.map((a, i) => (
              <motion.div key={a.id} className={`ach ${p.achievements[a.id] ? '' : 'locked'}`} initial={{ opacity: 0, scale: .8 }} animate={{ opacity: p.achievements[a.id] ? 1 : 0.35, scale: 1 }} transition={{ delay: i * 0.03 }}>
                <span>{a.icon}</span><b>{a.name}</b><div className="muted" style={{ fontSize: 10.5, fontWeight: 700, marginTop: 2 }}>{a.desc}</div>
              </motion.div>
            ))}
          </div>
        )}
        {tab === 'hist' && (p.history.length === 0 ? <p className="muted center" style={{ fontWeight: 700 }}>Belum ada riwayat. Ayo main! 🎹</p> :
          p.history.map((h, i) => (
            <button key={i} className="row song-row" style={{ padding: 8 }} onClick={() => app.findSong(h.id) && app.openSheet({ type: 'song', id: h.id })}>
              <Cover song={h} style={{ width: 46, height: 46, borderRadius: 12 }} animated={false} />
              <div className="info"><h3 style={{ fontSize: 15 }}>{h.title}</h3><div className="sub"><Clock size={11} /> {ago(h.at)}{h.fc ? ' · 💎 FC' : ''}</div></div>
              <div className="center"><b className="display">{h.score}</b><div><StarsRow stars={h.stars} crowns={h.crowns} size={10} /></div></div>
            </button>
          )))}
      </div>
    </div>
  );
}
