import React, { useState } from 'react';
import { Play, Pencil, Trash2, UploadCloud, Copy, Gauge, Feather, Music, Timer, Layers, Share2 } from 'lucide-react';
import { useApp, getBest, newId, rawSongAudio } from '../store.js';
import { Cover, Btn, Seg, Switch, StarsRow, fmtTime, Diff, ModeBadge, SourceBadge } from '../components/ui.jsx';
import { shareSong } from './Market.jsx';

export const SPEEDS = [{ value: 0.8, label: 'Pelan' }, { value: 1, label: 'Normal' }, { value: 1.3, label: 'Cepat' }, { value: 1.7, label: 'Kilat' }];

export default function SongSheet({ id }) {
  const app = useApp();
  const song = app.findSong(id);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!song) return null;
  const best = getBest(song.id);
  const s = app.settings;
  const holds = song.notes.filter(n => n.d).length;

  const play = () => { app.closeSheet(); app.push({ screen: 'play', songId: song.id }); };
  const edit = () => { app.closeSheet(); app.push({ screen: 'editor', songId: song.id }); };
  const remix = async () => {
    setBusy(true);
    try {
      const buf = song.mode === 'audio' ? await rawSongAudio(song) : null;
      const copy = { ...song, id: newId(), source: 'mine', title: song.title + ' (Remix)', audioUrl: undefined, published: undefined, marketId: undefined, createdAt: Date.now() };
      const saved = await app.saveSong(copy, buf);
      app.closeSheet();
      app.showToast('Salinan dibuat, silakan edit ✨', 'success');
      app.push({ screen: 'editor', songId: saved.id });
    } catch (e) { app.showToast('Gagal: ' + e.message, 'error'); }
    setBusy(false);
  };
  const del = async () => {
    if (!confirmDel) { setConfirmDel(true); return; }
    await app.deleteSong(song.id);
    app.closeSheet();
    app.showToast('Lagu dihapus');
  };

  return (
    <div>
      <Cover song={song} style={{ height: 170, borderRadius: 24, marginBottom: 16 }} />
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="grow">
          <h2>{song.title}</h2>
          <div className="muted small" style={{ fontWeight: 700, marginTop: 2 }}>{song.artist || 'Tanpa artis'}{song.creator ? ` · oleh ${song.creator}` : ''}</div>
          <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}><ModeBadge song={song} /><SourceBadge song={song} /><Diff n={song.difficulty || 1} /></div>
        </div>
        {best && <div className="center"><StarsRow stars={best.stars} crowns={best.crowns} size={16} /><div className="small muted" style={{ fontWeight: 800, marginTop: 4 }}>Terbaik {best.score}</div></div>}
      </div>

      <div className="stat-grid" style={{ margin: '16px 0' }}>
        <div className="stat"><b>{song.notes.length}</b><span><Layers size={10} /> TILE</span></div>
        <div className="stat"><b>{fmtTime(song.duration)}</b><span><Timer size={10} /> DURASI</span></div>
        <div className="stat"><b>{Math.round(song.bpm || 0) || '-'}</b><span><Music size={10} /> BPM</span></div>
      </div>

      <div className="field">
        <label><Gauge size={12} /> Kecepatan tile</label>
        <Seg value={s.speed} options={SPEEDS} onChange={(v) => app.updateSettings({ speed: v })} />
      </div>
      <div className="set-row" style={{ borderBottom: 0, padding: '4px 4px 14px' }}>
        <div className="set-ico" style={{ background: 'rgba(61,220,151,.18)', color: '#3ddc97' }}><Feather size={20} /></div>
        <div className="t"><b>Mode Santai</b><span>Salah ketuk tidak bikin kalah</span></div>
        <Switch on={s.noFail} onChange={(v) => app.updateSettings({ noFail: v })} />
      </div>

      <div className="sheet-actions">
      <Btn block onClick={play} sound="confirm" style={{ minHeight: 60, fontSize: 20 }}><Play size={22} fill="#fff" /> MAIN</Btn>

      <div className="row">
        {song.source === 'mine' ? (
          <>
            <Btn kind="ghost" className="grow" onClick={edit}><Pencil size={18} /> Edit</Btn>
            <Btn kind="ghost" className="grow" onClick={() => app.openSheet({ type: 'publish', id: song.id })}><UploadCloud size={18} /> {song.published ? 'Update' : 'Publish'}</Btn>
          </>
        ) : (
          <Btn kind="ghost" className="grow" onClick={remix} disabled={busy}><Copy size={18} /> {busy ? 'Menyalin…' : 'Remix di Studio'}</Btn>
        )}
        {song.marketId && <Btn kind="ghost" onClick={() => shareSong({ id: song.marketId, title: song.title })}><Share2 size={18} /></Btn>}
        {song.source !== 'example' && <Btn kind="danger" onClick={del}><Trash2 size={18} />{confirmDel ? ' Yakin?' : ''}</Btn>}
      </div>
      </div>
    </div>
  );
}
