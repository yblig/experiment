import { useEffect, useState } from 'react';
import { RefreshCw, Play, Trash2, Users, Link2, CloudOff } from 'lucide-react';
import { listItems, isMine, removeItem } from '../workshop.js';
import { useApp, fmt, sfx } from '../store.js';
import { Btn, IconBtn, Sheet } from '../components/ui.jsx';

const ago = ts => {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'barusan';
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
};

export default function Workshop() {
  const { say } = useApp();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState(false);
  const [view, setView] = useState(null);
  const [filter, setFilter] = useState('all');
  const load = () => { setErr(false); listItems().then(setItems).catch(() => { setErr(true); setItems([]); }); };
  useEffect(() => { load(); }, []);
  const shown = (items || []).filter(i => filter === 'all' || isMine(i.id));
  return (
    <div className="screen pad" style={{ gap: 14 }}>
      <style>{`
        .wgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;padding-bottom:16px}
        .wcard{background:var(--panel);border:1px solid var(--line);border-radius:18px;overflow:hidden;text-align:left;transition:transform .12s}
        .wcard:active{transform:scale(.97)}
        .wcard .th{aspect-ratio:16/9;background:#05060a center/cover;position:relative;display:grid;place-items:center}
        .wcard .th .pl{width:48px;height:48px;border-radius:50%;background:rgba(12,13,22,.65);display:grid;place-items:center;padding-left:3px}
        .wcard .th span{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.7);border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700}
        .wcard .bd{padding:12px 14px;display:flex;flex-direction:column;gap:6px}
        .wcard h3{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .mine{position:absolute;left:8px;top:8px;background:var(--amber);color:#111;font-size:11px;font-weight:800;padding:2px 8px;border-radius:8px}
      `}</style>
      <div className="row">
        <h1 style={{ fontSize: 28 }}>Workshop</h1>
        <span className="muted" style={{ fontSize: 14 }}>dubbingan dari semua orang</span>
        <span className="grow" />
        <Btn small kind={filter === 'all' ? 'primary' : ''} onClick={() => setFilter('all')}>Semua</Btn>
        <Btn small kind={filter === 'mine' ? 'primary' : ''} onClick={() => setFilter('mine')}>Punyaku</Btn>
        <IconBtn title="Refresh" onClick={() => { setItems(null); load(); }}><RefreshCw size={20} /></IconBtn>
      </div>
      <div className="scroll-y grow">
        {items === null ? <div className="empty">Ngambil dubbingan…</div>
          : err ? <div className="empty card"><CloudOff size={40} /><b style={{ color: 'var(--text)' }}>Gak bisa nyambung</b><span>Cek internet terus coba refresh.</span></div>
          : shown.length === 0 ? <div className="empty card"><Users size={40} color="var(--amber)" /><b style={{ color: 'var(--text)' }}>{filter === 'mine' ? 'Kamu belum upload apa-apa' : 'Workshop masih sepi'}</b><span>Bikin dubbing di Studio, terus pas Export pilih Upload ke Workshop.</span></div>
          : (
            <div className="wgrid">
              {shown.map(it => (
                <button key={it.id} className="wcard" onClick={() => { sfx('whoosh'); setView(it); }}>
                  <div className="th" style={{ backgroundImage: it.thumbUrl ? `url(${it.thumbUrl})` : undefined }}>
                    <i className="pl"><Play size={22} fill="#fff" /></i>
                    {isMine(it.id) && <b className="mine">PUNYAMU</b>}
                    <span>{fmt(it.duration).split('.')[0]}</span>
                  </div>
                  <div className="bd">
                    <h3>{it.title}</h3>
                    <span className="muted" style={{ fontSize: 12 }}>{it.author} · {ago(it.createdAt)}</span>
                    <div className="row" style={{ gap: 4 }}>{it.characters.slice(0, 8).map((c, i) => <i key={i} className="dot" style={{ background: c.color || '#888' }} />)}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
      </div>
      {view && (
        <Sheet wide onClose={() => setView(null)}>
          <video src={view.videoUrl} controls autoPlay playsInline style={{ width: '100%', maxHeight: '56vh', borderRadius: 14, background: '#000' }} />
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div className="col grow" style={{ gap: 6 }}>
              <h2>{view.title}</h2>
              <span className="muted">{view.author} · {ago(view.createdAt)}</span>
              {view.desc && <p style={{ margin: 0 }}>{view.desc}</p>}
              <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                {view.characters.map((c, i) => <span key={i} className="chip"><i className="dot" style={{ background: c.color }} />{c.name}{c.dubber ? ` · ${c.dubber}` : ''}</span>)}
              </div>
              {view.source && (/^https:\/\//.test(view.source)
                ? <a href={view.source} target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 13 }}><Link2 size={13} /> Sumber asli</a>
                : <span className="muted" style={{ fontSize: 13 }}>Sumber: {view.source}</span>)}
            </div>
            {isMine(view.id) && <Btn kind="rec" small onClick={async () => {
              try { await removeItem(view.id); setView(null); load(); say('Dihapus dari Workshop'); } catch (e) { say(e.message, 'error'); }
            }}><Trash2 size={16} />Hapus</Btn>}
          </div>
        </Sheet>
      )}
    </div>
  );
}
