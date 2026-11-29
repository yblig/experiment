import React, { useEffect, useState } from 'react';
import { Trophy, RefreshCw } from 'lucide-react';
import { market } from '../core/api.js';
import { Avatar } from './ui.jsx';

// Global top scores for a Market song.
export default function Leaderboard({ marketId }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const load = () => { setErr(''); market.scores(marketId).then(setData).catch(e => setErr(e.message)); };
  useEffect(load, [marketId]);
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || `#${i + 1}`;
  return (
    <div className="card" style={{ padding: '12px 12px 6px', margin: '14px 0' }}>
      <div className="row" style={{ marginBottom: 8 }}>
        <Trophy size={18} color="#ffd23f" /><b className="grow display" style={{ fontSize: 17 }}>Papan Skor Dunia</b>
        <span className="small muted" style={{ fontWeight: 800 }}>{data ? `${data.players} pemain` : ''}</span>
        <button className="icon-btn sm" onClick={load} aria-label="Muat ulang"><RefreshCw size={14} /></button>
      </div>
      {err && <p className="small muted">Tidak bisa memuat: {err}</p>}
      {!data && !err && <p className="small muted">Memuat…</p>}
      {data && data.top.length === 0 && <p className="small muted" style={{ fontWeight: 700 }}>Belum ada skor. Jadilah yang pertama! 🏁</p>}
      {data && [...data.top, ...(data.you ? [data.you] : [])].map((r, i) => (
        <div key={i} className="row" style={{ gap: 10, padding: '7px 4px', borderTop: i ? '1px solid var(--line)' : 0, background: r.you ? 'rgba(139,92,255,.18)' : 'none', borderRadius: 10 }}>
          <span style={{ width: 30, textAlign: 'center', fontWeight: 900 }}>{r.rank <= 3 ? medal(r.rank - 1) : `#${r.rank}`}</span>
          <Avatar name={r.name} />
          <span className="grow" style={{ fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}{r.you ? ' (kamu)' : ''}</span>
          <span className="small" style={{ color: '#ffd23f' }}>{'★'.repeat(r.stars)}{'👑'.repeat(r.crowns)}</span>
          <b className="display">{r.score}</b>
        </div>
      ))}
    </div>
  );
}
