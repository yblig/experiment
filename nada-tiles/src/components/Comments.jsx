import React, { useEffect, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { market } from '../core/api.js';
import { useApp } from '../store.js';
import { audio } from '../lib/audio.js';

const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt` : m < 1440 ? `${Math.round(m / 60)} jam` : `${Math.round(m / 1440)} hari`; };

export default function Comments({ marketId }) {
  const app = useApp();
  const [list, setList] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { market.comments(marketId).then(r => setList(r.comments)).catch(() => setList([])); }, [marketId]);
  const send = async () => {
    const t = text.trim(); if (!t) return;
    setBusy(true);
    try {
      const r = await market.postComment(marketId, app.settings.name || 'Pemain', app.settings.avatar || '😎', t);
      setList(l => [r.comment, ...(l || [])]); setText(''); audio.play('like');
    } catch (e) { app.showToast(e.message, 'error'); }
    setBusy(false);
  };
  return (
    <div className="card" style={{ padding: 12, margin: '14px 0' }}>
      <div className="row" style={{ marginBottom: 8 }}><MessageCircle size={18} color="#7df9ff" /><b className="grow display" style={{ fontSize: 17 }}>Komentar</b><span className="small muted" style={{ fontWeight: 800 }}>{list ? list.length : ''}</span></div>
      <div className="row" style={{ gap: 8 }}>
        <span className="avatar-emoji">{app.settings.avatar || '😎'}</span>
        <input className="input grow" style={{ height: 44 }} maxLength={240} placeholder="Tulis komentar…" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} />
        <button className="icon-btn" style={{ background: 'var(--grad)' }} onClick={send} disabled={busy || !text.trim()}><Send size={18} /></button>
      </div>
      {!list && <p className="small muted">Memuat…</p>}
      {list?.length === 0 && <p className="small muted" style={{ fontWeight: 700, margin: '10px 2px 2px' }}>Belum ada komentar. Kasih semangat buat kreatornya! 💬</p>}
      {list?.slice(0, 30).map((c, i) => (
        <div key={i} className="row" style={{ gap: 10, alignItems: 'flex-start', padding: '10px 2px 4px', borderTop: i ? '1px solid var(--line)' : 0, marginTop: i ? 0 : 8 }}>
          <span className="avatar-emoji">{c.avatar}</span>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="small"><b>{c.name}</b> <span className="muted" style={{ fontWeight: 700 }}>· {ago(c.at)}</span></div>
            <div style={{ fontWeight: 600, wordBreak: 'break-word', userSelect: 'text' }}>{c.text}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
