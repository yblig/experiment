import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Heart, Play, Download, RefreshCw, Globe2, WifiOff, Share2, Check, UploadCloud, Trash2, Music2, Piano, Shuffle, Flag, X } from 'lucide-react';
import Leaderboard from '../components/Leaderboard.jsx';
import { bump } from '../core/progress.js';
import { Share } from '@capacitor/share';
import { useApp, newId, rawSongAudio } from '../store.js';
import { Btn, Cover, Diff, fmtNum, fmtTime, Avatar, Seg, Confetti } from '../components/ui.jsx';
import { market, WEB_ORIGIN } from '../core/api.js';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';

export async function shareSong(m) {
  const url = `${WEB_ORIGIN}/#lagu=${m.id}`;
  try { await Share.share({ title: m.title, text: `Mainkan "${m.title}" di Nada Tiles 🎹`, url, dialogTitle: 'Bagikan lagu' }); }
  catch { try { await navigator.clipboard.writeText(url); useApp.getState().showToast('Link disalin 📋', 'success'); } catch { /* ignore */ } }
}

const SORTS = [{ value: 'new', label: 'Terbaru' }, { value: 'hot', label: 'Populer' }, { value: 'likes', label: 'Disukai' }];

export default function Market() {
  const app = useApp();
  const [songs, setSongs] = useState(app.marketCache);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('new');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true); setErr('');
    try { const s = await market.list(); setSongs(s); useApp.setState({ marketCache: s }); }
    catch (e) { setErr(e.message); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { const h = () => load(); window.addEventListener('market-refresh', h); return () => window.removeEventListener('market-refresh', h); }, []);

  const list = useMemo(() => {
    let l = (songs || []).filter(s => !q || `${s.title} ${s.artist} ${s.creator}`.toLowerCase().includes(q.toLowerCase()));
    if (sort === 'hot') l = [...l].sort((a, b) => (b.plays + b.downloads * 2 + b.likes * 3) - (a.plays + a.downloads * 2 + a.likes * 3));
    if (sort === 'likes') l = [...l].sort((a, b) => b.likes - a.likes);
    return l;
  }, [songs, q, sort]);

  return (
    <div className="screen">
      <div className="topbar">
        <div><h1 style={{ fontSize: 30 }}>Market</h1><div className="muted small" style={{ fontWeight: 700 }}><Globe2 size={12} /> Karya publik dari semua pemain</div></div>
        <button className="icon-btn" onClick={() => { audio.play('ui_tap'); load(); }}><RefreshCw size={20} className={loading ? 'spin' : ''} /></button>
      </div>
      <div className="search"><Search size={18} /><input className="input" placeholder="Cari judul, artis, kreator…" value={q} onChange={e => setQ(e.target.value)} />
        {q && <button className="icon-btn sm" style={{ position: 'absolute', right: 6, top: 7 }} onClick={() => setQ('')}><X size={16} /></button>}</div>
      {songs?.length > 0 && (
        <Btn kind="ghost" block style={{ marginBottom: 12 }} onClick={() => { const pool = list.length ? list : songs; app.openSheet({ type: 'market', meta: pool[Math.floor(Math.random() * pool.length)] }); }}>
          <Shuffle size={18} /> Lagu acak buatku
        </Btn>
      )}
      <div style={{ marginBottom: 14 }}><Seg value={sort} onChange={setSort} options={SORTS} /></div>
      {err && !songs && (
        <div className="empty"><WifiOff size={34} /><h3>Market tidak bisa dibuka</h3><p className="small">{err}</p><Btn kind="ghost" onClick={load} style={{ marginTop: 8 }}><RefreshCw size={16} /> Coba lagi</Btn></div>
      )}
      {!songs && !err && [0, 1, 2].map(i => <div key={i} className="skeleton" />)}
      {songs && list.length === 0 && (
        <div className="empty"><UploadCloud size={34} /><h3>{q ? 'Tidak ketemu' : 'Market masih sepi'}</h3><p className="small">{q ? 'Coba kata kunci lain.' : 'Jadilah yang pertama! Buat lagu di Studio lalu tekan Publish.'}</p>
          {!q && <Btn style={{ marginTop: 10 }} onClick={() => app.setTab('studio')}>Ke Studio</Btn>}
        </div>
      )}
      <div className="market-list">{list.map((m, i) => <MarketCard key={m.id} m={m} i={i} onClick={() => app.openSheet({ type: 'market', meta: m })} onCreator={() => setQ(m.creator)} />)}</div>
    </div>
  );
}

function MarketCard({ m, i, onClick, onCreator }) {
  const liked = useApp(s => !!s.liked[m.id]);
  const likes = m.likes - (m.mineLiked ? 1 : 0) + (liked ? 1 : 0);
  return (
    <motion.button className="market-card" onClick={onClick} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.05 }}>
      <div style={{ position: 'relative' }}>
        <Cover song={m} />
        <span className="feat-tag" style={{ left: 12, top: 12 }}>{m.mode === 'piano' ? <><Piano size={11} /> Piano</> : <><Music2 size={11} /> Musik</>} · {fmtTime(m.duration)}</span>
        <span className="feat-play" style={{ width: 46, height: 46, right: 12, bottom: -20 }}><Play size={20} fill="#1b1440" /></span>
      </div>
      <div className="body">
        <h3>{m.title}</h3>
        <div className="row" style={{ gap: 8, marginTop: 6 }} onClick={(e) => { e.stopPropagation(); onCreator?.(); }}><Avatar name={m.creator} /><span className="small muted" style={{ fontWeight: 800, textDecoration: 'underline dotted' }}>{m.creator}{m.artist && m.artist !== m.creator ? ` · ${m.artist}` : ''}</span></div>
        <div className="counts">
          <span><Heart size={13} fill={liked ? '#ff4fa3' : 'none'} color={liked ? '#ff4fa3' : 'currentColor'} /> {fmtNum(likes)}</span>
          <span><Play size={13} /> {fmtNum(m.plays)}</span>
          <span><Download size={13} /> {fmtNum(m.downloads)}</span>
          <span style={{ marginLeft: 'auto' }}><Diff n={m.difficulty} /></span>
        </div>
      </div>
    </motion.button>
  );
}

export function MarketSheet({ meta: m }) {
  const app = useApp();
  const liked = useApp(s => !!s.liked[m.id]);
  const [prog, setProg] = useState(-1);
  const existing = app.userSongs.find(s => s.marketId === m.id);

  const get = async (andPlay) => {
    if (existing) { app.closeSheet(); if (andPlay) app.push({ screen: 'play', songId: existing.id }); return existing; }
    setProg(0);
    try {
      const { chart, audioBuf } = await market.download(m, setProg);
      const song = {
        id: newId('mk'), marketId: m.id, source: 'market', title: m.title, artist: m.artist, creator: m.creator, theme: m.theme,
        mode: chart.mode || m.mode, notes: chart.notes, acc: chart.acc, bpm: chart.bpm, offset: chart.offset, tileDur: chart.tileDur || 0.24,
        duration: m.duration, difficulty: m.difficulty, audioType: m.audioType
      };
      const saved = await app.saveSong(song, audioBuf);
      market.stat(m.id, 'download');
      app.celebrate(bump('downloads'));
      audio.play('upload'); haptics.success();
      app.closeSheet();
      app.showToast('Tersimpan di Laguku ✓', 'success');
      if (andPlay) app.push({ screen: 'play', songId: saved.id });
      return saved;
    } catch (e) { setProg(-1); app.showToast('Gagal mengunduh: ' + e.message, 'error'); }
  };
  const [reported, setReported] = useState(0);
  const report = async () => {
    if (reported === 0) { setReported(1); return; }
    if (reported === 1) { setReported(2); await market.report(m.id); app.showToast('Terima kasih, laporan terkirim 🙏'); }
  };
  const like = () => {
    const on = app.toggleLike(m.id);
    audio.play(on ? 'like' : 'ui_back'); haptics.light();
    market.stat(m.id, on ? 'like' : 'unlike');
  };
  return (
    <div>
      <Cover song={m} style={{ height: 180, borderRadius: 24, marginBottom: 16 }} />
      <h2>{m.title}</h2>
      <div className="row" style={{ gap: 8, margin: '8px 0' }}><Avatar name={m.creator} /><span className="muted" style={{ fontWeight: 800 }}>oleh {m.creator}{m.artist && m.artist !== m.creator ? ` · ${m.artist}` : ''}</span></div>
      {m.description && <p style={{ fontWeight: 600, lineHeight: 1.5, margin: '10px 0', userSelect: 'text' }}>{m.description}</p>}
      <div className="stat-grid" style={{ margin: '14px 0', gridTemplateColumns: 'repeat(4,1fr)' }}>
        <div className="stat"><b>{fmtNum(m.likes - (m.mineLiked ? 1 : 0) + (liked ? 1 : 0))}</b><span>SUKA</span></div>
        <div className="stat"><b>{fmtNum(m.plays)}</b><span>MAIN</span></div>
        <div className="stat"><b>{fmtNum(m.downloads)}</b><span>UNDUH</span></div>
        <div className="stat"><b>{m.noteCount}</b><span>TILE</span></div>
      </div>
      <Leaderboard marketId={m.id} />
      <button className="small muted" style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, margin: '0 auto 8px' }} onClick={report} disabled={reported === 2}>
        <Flag size={14} /> {reported === 0 ? 'Laporkan lagu ini' : reported === 1 ? 'Ketuk lagi untuk yakin melaporkan' : 'Sudah dilaporkan'}
      </button>
      {prog >= 0 ? (
        <div style={{ margin: '10px 0 4px' }}><div className="progress"><i style={{ width: `${Math.round(Math.max(0.05, prog) * 100)}%` }} /></div><p className="center small muted" style={{ fontWeight: 800 }}>Mengunduh… {Math.round(prog * 100)}%</p></div>
      ) : (
        <div className="sheet-actions">
          <Btn block onClick={() => get(true)} sound="confirm" style={{ minHeight: 58, fontSize: 19 }}><Play size={20} fill="#fff" /> MAIN SEKARANG</Btn>
          <div className="row">
            <Btn kind="ghost" className="grow" onClick={() => get(false)} disabled={!!existing}>{existing ? <><Check size={18} /> Tersimpan</> : <><Download size={18} /> Simpan</>}</Btn>
            <Btn kind="ghost" onClick={like} sound={null}><Heart size={18} fill={liked ? '#ff4fa3' : 'none'} color={liked ? '#ff4fa3' : '#fff'} /></Btn>
            <Btn kind="ghost" onClick={() => shareSong(m)}><Share2 size={18} /></Btn>
          </div>
        </div>
      )}
    </div>
  );
}

export function PublishSheet({ id }) {
  const app = useApp();
  const song = app.findSong(id);
  const [name, setName] = useState(app.settings.name || '');
  const [desc, setDesc] = useState('');
  const [prog, setProg] = useState(-1);
  const [done, setDone] = useState(false);
  if (!song) return null;
  const tooFew = song.notes.length < 4;

  const publish = async () => {
    if (!name.trim()) { app.showToast('Isi nama kreator dulu ya', 'error'); return; }
    app.updateSettings({ name: name.trim() });
    setProg(0);
    try {
      if (song.published) { await market.remove(song.published.id, song.published.key).catch(() => {}); }
      const buf = song.mode === 'audio' ? await rawSongAudio(song) : null;
      if (buf && buf.byteLength > 25 * 1024 * 1024) throw new Error('Audio maksimal 25 MB');
      const meta = { title: song.title, artist: song.artist, creator: name.trim(), description: desc.trim(), theme: song.theme, mode: song.mode, difficulty: song.difficulty, duration: song.duration, noteCount: song.notes.length, bpm: song.bpm, audioType: song.audioType || 'audio/mpeg' };
      const r = await market.publish({ ...song, published: undefined }, buf, meta, setProg);
      await app.saveSong({ ...song, creator: name.trim(), published: { id: r.id, key: r.key, at: Date.now() }, marketId: r.id });
      audio.play('win'); haptics.success();
      if (!song.published) app.celebrate(bump('published'));
      setDone(true);
      useApp.setState({ marketCache: null });
      window.dispatchEvent(new Event('market-refresh'));
    } catch (e) { setProg(-1); app.showToast('Gagal publish: ' + e.message, 'error'); }
  };
  const unpublish = async () => {
    try {
      await market.remove(song.published.id, song.published.key);
      await app.saveSong({ ...song, published: undefined, marketId: undefined });
      app.showToast('Lagu ditarik dari Market'); app.closeSheet();
      window.dispatchEvent(new Event('market-refresh'));
    } catch (e) { app.showToast('Gagal: ' + e.message, 'error'); }
  };

  if (done) {
    return (
      <div className="center" style={{ position: 'relative', padding: '10px 0' }}>
        <Confetti n={80} />
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 10 }} style={{ fontSize: 70 }}>🎉</motion.div>
        <h2>Lagumu sudah publik!</h2>
        <p className="muted" style={{ fontWeight: 700 }}>Semua orang sekarang bisa main & unduh "{song.title}" dari Market.</p>
        <div className="row" style={{ marginTop: 16 }}>
          <Btn kind="ghost" className="grow" onClick={() => shareSong({ id: song.published?.id || useApp.getState().findSong(id)?.published?.id, title: song.title })}><Share2 size={18} /> Bagikan</Btn>
          <Btn className="grow" onClick={() => { app.closeSheet(); app.setTab('market'); }}>Lihat Market</Btn>
        </div>
      </div>
    );
  }
  return (
    <div>
      <h2><UploadCloud size={20} /> {song.published ? 'Update di Market' : 'Publish ke Market'}</h2>
      <p className="muted small" style={{ fontWeight: 700 }}>Karyamu akan terlihat oleh semua pemain Nada Tiles. Mereka bisa memainkan dan mengunduhnya.</p>
      <div className="row card" style={{ gap: 12, padding: 10, margin: '12px 0' }}>
        <Cover song={song} style={{ width: 56, height: 56, borderRadius: 14 }} />
        <div className="grow"><b>{song.title}</b><div className="small muted" style={{ fontWeight: 700 }}>{song.notes.length} tile · {fmtTime(song.duration)}</div></div>
      </div>
      <div className="field"><label>Nama kreator</label><input className="input" value={name} maxLength={32} onChange={e => setName(e.target.value)} placeholder="Nama kamu" /></div>
      <div className="field"><label>Deskripsi</label><textarea className="input" value={desc} maxLength={300} onChange={e => setDesc(e.target.value)} placeholder="Ceritakan lagumu… (opsional)" /></div>
      <p className="small muted" style={{ fontWeight: 600 }}>Pastikan kamu punya hak untuk membagikan audio ini.</p>
      {prog >= 0 ? (
        <div><div className="progress"><i style={{ width: `${Math.round(Math.max(0.04, prog) * 100)}%` }} /></div><p className="center small muted" style={{ fontWeight: 800 }}>Mengunggah… {Math.round(prog * 100)}%</p></div>
      ) : (
        <div className="sheet-actions">
          <Btn block onClick={publish} disabled={tooFew} sound="confirm"><UploadCloud size={18} /> {tooFew ? 'Minimal 4 tile' : song.published ? 'Update sekarang' : 'Publish sekarang'}</Btn>
          {song.published && <Btn kind="danger" block onClick={unpublish}><Trash2 size={18} /> Tarik dari Market</Btn>}
        </div>
      )}
    </div>
  );
}
