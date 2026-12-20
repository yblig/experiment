import { useEffect, useRef, useState } from 'react';
import { Film, Link2, Trash2, Mic2, PlaySquare as Youtube, ExternalLink } from "lucide-react";
import { db, uid } from '../db.js';
import { useApp, fmt, tap } from '../store.js';
import { Btn, Sheet } from '../components/ui.jsx';

function ytId(s) {
  const m = String(s).match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : null);
}

export default function Home() {
  const { open, say } = useApp();
  const [projects, setProjects] = useState(null);
  const [yt, setYt] = useState(false);
  const [link, setLink] = useState('');
  const [del, setDel] = useState(null);
  const [copying, setCopying] = useState(false);
  const fileRef = useRef();
  const pendingSource = useRef('');

  const load = () => db.listProjects().then(setProjects);
  useEffect(() => { load(); }, []);

  const pick = (source = '') => { pendingSource.current = source; fileRef.current.value = ''; fileRef.current.click(); };
  const onFile = async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^video\//.test(f.type) && !/\.(mp4|webm|mkv|mov|3gp)$/i.test(f.name)) { say('Itu bukan video bro', 'error'); return; }
    setYt(false);
    if (f.size > 700 * 1024 * 1024) { say('Videonya kegedean (lebih dari 700 MB). Potong dulu ya', 'error'); return; }
    // Android can revoke access to picked files later, so copy it into the app right away
    setCopying(true);
    let blob;
    try { blob = new Blob([await f.arrayBuffer()], { type: f.type || 'video/mp4' }); }
    catch { setCopying(false); say('Videonya gak bisa dibaca. Coba pilih lewat File Manager / Files, bukan Galeri', 'error'); return; }
    setCopying(false);
    open({ name: 'process', key: uid(), file: blob, fileName: f.name, source: pendingSource.current });
  };

  const id = ytId(link);

  return (
    <div className="screen pad" style={{ flexDirection: 'row', gap: 22 }}>
      <input ref={fileRef} type="file" accept="video/*" hidden onChange={onFile} />
      <section className="hero">
        <style>{`
          .hero{width:40%;max-width:470px;display:flex;flex-direction:column;gap:16px;justify-content:center}
          .hero h1{font-size:clamp(34px,5vw,54px);line-height:1}
          .hero h1 em{font-style:normal;color:var(--amber)}
          .hero p{margin:0;color:var(--muted);font-size:15px;max-width:40ch}
          .booth{border-radius:20px;background:var(--panel);border:1px solid var(--line);padding:12px;position:relative;overflow:hidden}
          @media (max-height:520px){.booth{display:none}.hero h1{font-size:34px}}
          .projects{flex:1;display:flex;flex-direction:column;gap:14px}
          .pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;padding-bottom:20px}
          .pcard{background:var(--panel);border:1px solid var(--line);border-radius:18px;overflow:hidden;text-align:left;display:flex;flex-direction:column;transition:transform .12s}
          .pcard:active{transform:scale(.97)}
          .pcard .th{aspect-ratio:16/9;background:#000 center/cover;position:relative}
          .pcard .th span{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.7);border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700}
          .pcard .bd{padding:12px 14px;display:flex;flex-direction:column;gap:8px}
          .pcard h3{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
          .pcard .ch{display:flex;gap:4px}
          .ptrash{position:absolute;top:8px;right:8px;width:38px;height:38px;border-radius:12px;background:rgba(0,0,0,.6);display:grid;place-items:center}
        `}</style>
        <h1>Isi suaranya,<br /><em>kamu yang jadi</em> karakternya.</h1>
        <p>Masukin video, AI ngilangin suara ngomongnya tapi backsound tetep ada, terus misahin tiap karakter biar kamu tinggal rekam.</p>
        <div className="booth" aria-hidden="true">
          <BoothArt />
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <Btn kind="primary" onClick={() => pick('')}><Film size={20} />Pilih video</Btn>
          <Btn onClick={() => setYt(true)}><Link2 size={20} />Link YouTube</Btn>
        </div>
      </section>

      <section className="projects">
        <div className="row"><h2 style={{ fontSize: 22 }}>Proyek kamu</h2><span className="grow" />
          {projects?.length > 0 && <span className="muted" style={{ fontSize: 13 }}>{projects.length} proyek</span>}</div>
        <div className="scroll-y grow">
          {projects === null ? null : projects.length === 0 ? (
            <div className="empty card" style={{ height: '100%' }}>
              <Mic2 size={42} color="var(--amber)" />
              <b style={{ color: 'var(--text)', fontSize: 17 }}>Belum ada proyek dubbing</b>
              <span>Pilih video kartun, anime, atau film pendek buat mulai.<br />Video maksimal 6 menit biar AI nya kuat.</span>
            </div>
          ) : (
            <div className="pgrid">
              {projects.map(p => {
                const done = Object.keys(p.takes || {}).length, total = p.segments.length;
                return (
                  <button key={p.id} className="pcard" onClick={() => open({ name: 'studio', projectId: p.id })}>
                    <div className="th" style={{ backgroundImage: p.thumb ? `url(${p.thumb})` : undefined }}>
                      <span>{fmt(p.duration).split('.')[0]}</span>
                      <i className="ptrash" onClick={e => { e.stopPropagation(); tap(); setDel(p); }}><Trash2 size={18} /></i>
                    </div>
                    <div className="bd">
                      <h3>{p.title}</h3>
                      <div className="row" style={{ gap: 8 }}>
                        <div className="ch">{p.characters.slice(0, 6).map(c => <i key={c.id} className="dot" style={{ background: c.color }} />)}</div>
                        <span className="muted" style={{ fontSize: 12 }}>{p.characters.length} karakter</span>
                        <span className="grow" />
                        <span style={{ fontSize: 12, fontWeight: 800, color: done && done === total ? 'var(--cyan)' : 'var(--amber)' }}>{done}/{total} dialog</span>
                      </div>
                      <div className="bar" style={{ height: 6 }}><i style={{ width: `${total ? done / total * 100 : 0}%` }} /></div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {yt && (
        <Sheet onClose={() => setYt(false)}>
          <div className="row"><Youtube color="#ff3b3b" size={28} /><h2>Dari link YouTube</h2></div>
          <label className="field">Tempel link video
            <input value={link} onChange={e => setLink(e.target.value)} placeholder="https://youtu.be/..." inputMode="url" />
          </label>
          {id && <img alt="" src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 14, background: '#000' }} />}
          <div className="card" style={{ padding: 14, fontSize: 14, color: 'var(--muted)' }}>
            YouTube gak ngizinin app lain ngambil videonya langsung, jadi app ini gak bisa download dari link. Simpen dulu videonya di HP (misal rekam layar atau video yang emang punya kamu), terus pilih filenya di sini. Linknya disimpen jadi sumber pas kamu upload ke Workshop.
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {id && <a className="btn" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer"><ExternalLink size={18} />Buka di YouTube</a>}
            <span className="grow" />
            <Btn kind="primary" onClick={() => pick(id ? `https://youtu.be/${id}` : '')}><Film size={20} />Pilih file videonya</Btn>
          </div>
        </Sheet>
      )}

      {copying && <div className="veil"><div className="sheet" style={{ width: 'auto', alignItems: 'center' }}><b>Nyalin video ke app…</b><span className="muted" style={{ fontSize: 13 }}>Bentar ya</span></div></div>}
      {del && (
        <Sheet onClose={() => setDel(null)}>
          <h2>Hapus "{del.title}"?</h2>
          <p className="muted" style={{ margin: 0 }}>Semua rekaman suara di proyek ini ikut kehapus dan gak bisa dibalikin.</p>
          <div className="row"><span className="grow" />
            <Btn onClick={() => setDel(null)}>Batal</Btn>
            <Btn kind="rec" onClick={async () => { await db.deleteProject(del); setDel(null); load(); say('Proyek dihapus'); }}>Hapus</Btn>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function BoothArt() {
  const lanes = [
    { c: '#ff5d8f', blocks: [[4, 22], [40, 18], [76, 20]] },
    { c: '#4dd6ff', blocks: [[24, 14], [60, 14]] },
    { c: '#ffc23d', blocks: [[10, 10], [52, 6], [88, 10]] }
  ];
  return (
    <svg viewBox="0 0 400 190" width="100%" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b2f7a" /><stop offset="1" stopColor="#ff8a5c" /></linearGradient>
      </defs>
      <rect x="0" y="0" width="230" height="110" rx="12" fill="url(#sky)" />
      <circle cx="175" cy="78" r="22" fill="#ffd56b" />
      <path d="M0 92 Q60 70 120 90 T230 84 V110 H0Z" fill="#2a1f55" />
      <g>
        <circle cx="70" cy="70" r="16" fill="#ffcf9e" stroke="#1a1405" strokeWidth="3" />
        <rect x="56" y="84" width="28" height="22" rx="8" fill="#ff5d8f" stroke="#1a1405" strokeWidth="3" />
        <circle cx="65" cy="68" r="2.5" fill="#1a1405" /><circle cx="76" cy="68" r="2.5" fill="#1a1405" />
        <path d="M64 76 q6 5 12 0" stroke="#1a1405" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="122" cy="74" r="13" fill="#9fe0ff" stroke="#1a1405" strokeWidth="3" />
        <rect x="111" y="86" width="22" height="20" rx="7" fill="#4dd6ff" stroke="#1a1405" strokeWidth="3" />
        <circle cx="118" cy="72" r="2.3" fill="#1a1405" /><circle cx="127" cy="72" r="2.3" fill="#1a1405" />
      </g>
      <g transform="translate(78 30)">
        <rect x="0" y="0" width="58" height="22" rx="11" fill="#fff" stroke="#1a1405" strokeWidth="2.5" />
        <circle cx="16" cy="11" r="3" fill="#ff5d8f" /><circle cx="29" cy="11" r="3" fill="#ff5d8f" /><circle cx="42" cy="11" r="3" fill="#ff5d8f" />
      </g>
      <g transform="translate(250 6)">
        <rect width="140" height="104" rx="14" fill="#0c0d16" stroke="#2a2e48" />
        <rect x="52" y="14" width="36" height="52" rx="18" fill="#ffc23d" stroke="#1a1405" strokeWidth="3" />
        <path d="M40 48 q0 30 30 30 t30 -30" fill="none" stroke="#f4f1ea" strokeWidth="4" strokeLinecap="round" />
        <path d="M70 78 v14" stroke="#f4f1ea" strokeWidth="4" strokeLinecap="round" />
        <circle cx="118" cy="20" r="7" fill="#ff3b5c"><animate attributeName="opacity" values="1;.25;1" dur="1.2s" repeatCount="indefinite" /></circle>
        <text x="16" y="25" fill="#ff3b5c" fontFamily="Sora" fontWeight="800" fontSize="11">REC</text>
      </g>
      {lanes.map((l, i) => (
        <g key={i} transform={`translate(0 ${122 + i * 22})`}>
          <rect width="400" height="16" rx="5" fill="#0c0d16" />
          <circle cx="8" cy="8" r="4" fill={l.c} />
          {l.blocks.map(([x, w], j) => <rect key={j} x={20 + x * 3.6} y="2" width={w * 3.6} height="12" rx="4" fill={l.c} opacity={j === 0 || i === 2 ? 1 : 0.45} />)}
        </g>
      ))}
      <rect x="170" y="118" width="3" height="70" fill="#f4f1ea"><animate attributeName="x" values="20;390;20" dur="9s" repeatCount="indefinite" /></rect>
    </svg>
  );
}
