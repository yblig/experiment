import React, { useEffect, useState } from 'react';
import { Play, Pencil, Trash2, UploadCloud, Copy, Gauge, Feather, Music, Timer, Layers, Share2, Heart, Headphones, Square, FileDown, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { startPreview, stopPreview } from '../core/preview.js';
import { exportNada } from '../core/nadafile.js';
import { fileToCover } from '../core/image.js';
import { ImagePlus } from 'lucide-react';
import Leaderboard from '../components/Leaderboard.jsx';
import { audio } from '../lib/audio.js';
import { useApp, getBest, newId, rawSongAudio } from '../store.js';
import { Cover, Btn, Seg, Switch, StarsRow, fmtTime, Diff, ModeBadge, SourceBadge } from '../components/ui.jsx';
import { shareSong } from './Market.jsx';

export const SPEEDS = [{ value: 0.8, label: 'Pelan' }, { value: 1, label: 'Normal' }, { value: 1.3, label: 'Cepat' }, { value: 1.7, label: 'Kilat' }];

export const EMOJIS = ['', '🎹', '🔥', '💜', '🌙', '⭐', '🎧', '🌊', '🍭', '🌸', '⚡', '👑', '🎸', '🥁', '🐱', '🚀', '💎', '🌈'];
export const RATES = [{ value: 0.5, label: '0.5x' }, { value: 0.75, label: '0.75x' }, { value: 1, label: 'Normal' }];

export default function SongSheet({ id }) {
  const app = useApp();
  const song = app.findSong(id);
  const fav = useApp(st => !!st.favs[id]);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [showMods, setShowMods] = useState(false);
  const [exporting, setExporting] = useState(false);
  useEffect(() => () => { stopPreview(); }, []);
  if (!song) return null;
  const best = getBest(song.id);
  const s = app.settings;
  const holds = song.notes.filter(n => n.d).length;

  const play = () => { stopPreview(); app.closeSheet(); app.push({ screen: 'play', songId: song.id, daily: !!app.sheet?.daily }); };
  const togglePreview = async () => {
    if (previewing) { stopPreview(); setPreviewing(false); audio.playMusic('music_menu'); return; }
    audio.stopMusic(0.3); setPreviewing(true);
    await startPreview(song, () => { setPreviewing(false); audio.playMusic('music_menu'); });
  };
  const doExport = async () => {
    setExporting(true);
    try { await exportNada(song); app.showToast('File .nada siap dibagikan ✓', 'success'); }
    catch (e) { if (!/cancel/i.test(e.message || '')) app.showToast('Gagal ekspor: ' + e.message, 'error'); }
    setExporting(false);
  };
  const mods = [
    { k: 'mirror', icon: '🪞', label: 'Cermin' },
    { k: 'random', icon: '🎲', label: 'Acak Lajur' },
    { k: 'hidden', icon: '🌑', label: 'Gelap' },
    { k: 'endless', icon: '♾️', label: 'Tanpa Akhir' },
    { k: 'focus', icon: '🎯', label: 'Fokus' },
    { k: 'autoStart', icon: '⏱️', label: 'Mulai Otomatis' }
  ];
  const activeMods = [s.rate !== 1 && `${s.rate}x`, s.mirror && 'Cermin', s.random && 'Acak', s.hidden && 'Gelap', s.endless && '♾️', s.focus && 'Fokus', s.autoStart && 'Auto', s.lives > 1 && `${s.lives}❤`, s.noFail && 'Santai'].filter(Boolean);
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
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <Cover song={song} style={{ height: 170, borderRadius: 24 }} />
        <button className="cover-btn" style={{ right: 12, top: 12 }} onClick={() => { const on = app.toggleFav(song.id); audio.play(on ? 'like' : 'ui_back'); }} aria-label="Favorit">
          <Heart size={20} fill={fav ? '#ff4fa3' : 'none'} color={fav ? '#ff4fa3' : '#fff'} />
        </button>
        <button className="cover-btn" style={{ left: 12, bottom: 12, width: 'auto', padding: '0 14px', borderRadius: 999, gap: 6, display: 'flex', fontWeight: 800, fontSize: 13 }} onClick={togglePreview}>
          {previewing ? <><Square size={14} fill="#fff" /> Stop</> : <><Headphones size={16} /> Dengar 10 dtk</>}
        </button>
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="grow">
          <h2>{song.title}</h2>
          <div className="muted small" style={{ fontWeight: 700, marginTop: 2 }}>{song.artist || 'Tanpa artis'}{song.creator ? ` · oleh ${song.creator}` : ''}</div>
          <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}><ModeBadge song={song} /><SourceBadge song={song} /><Diff n={song.difficulty || 1} /></div>
        </div>
        {best && <div className="center"><StarsRow stars={best.stars} crowns={best.crowns} size={16} /><div className="small muted" style={{ fontWeight: 800, marginTop: 4 }}>Terbaik {best.score}</div><div className="small muted" style={{ fontWeight: 700 }}>{best.plays || 0}× main · {Math.round((best.accuracy || 0) * 100)}%</div></div>}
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
      <div className="set-row" style={{ borderBottom: 0, padding: '4px 4px 8px' }}>
        <div className="set-ico" style={{ background: 'rgba(61,220,151,.18)', color: '#3ddc97' }}><Feather size={20} /></div>
        <div className="t"><b>Mode Santai</b><span>Salah ketuk tidak bikin kalah</span></div>
        <Switch on={s.noFail} onChange={(v) => app.updateSettings({ noFail: v })} />
      </div>
      <button className="card row" style={{ width: '100%', padding: '12px 14px', marginBottom: 10 }} onClick={() => { audio.play('toggle'); setShowMods(v => !v); }}>
        <SlidersHorizontal size={18} /><b className="grow" style={{ textAlign: 'left' }}>Mode Tambahan</b>
        <span className="small muted" style={{ fontWeight: 800 }}>{activeMods.join(' · ') || 'Mati'}</span>
        <ChevronDown size={18} style={{ transform: showMods ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {showMods && (
        <div style={{ marginBottom: 12 }}>
          <div className="field" style={{ marginTop: 4 }}><label>🐢 Latihan: kecepatan lagu (XP dikurangi)</label><Seg value={s.rate} options={RATES} onChange={v => app.updateSettings({ rate: v })} /></div>
          <div className="mods">
            {mods.map(m => <button key={m.k} className={`mod ${s[m.k] ? 'on' : ''}`} onClick={() => { audio.play('toggle'); app.updateSettings({ [m.k]: !s[m.k] }); }}><span>{m.icon}</span>{m.label}</button>)}
          </div>
          <div className="field"><label>❤️ Nyawa (salah ketuk sebelum kalah)</label><Seg value={s.lives} options={[{ value: 1, label: '1' }, { value: 3, label: '3' }, { value: 5, label: '5' }]} onChange={v => app.updateSettings({ lives: v })} /></div>
        </div>
      )}
      {song.source === 'mine' && (
        <div className="field"><label>Gambar / logo lagu</label>
          <div className="row" style={{ gap: 8 }}>
            <label className="btn btn-ghost grow" style={{ minHeight: 46 }}>
              <ImagePlus size={18} /> {song.cover ? 'Ganti gambar' : 'Pasang gambar'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => {
                const f = e.target.files?.[0]; e.target.value = '';
                try { const cover = await fileToCover(f); await app.saveSong({ ...song, cover }); audio.play('confirm'); app.showToast('Gambar terpasang 🖼️', 'success'); }
                catch (err) { app.showToast(err.message, 'error'); }
              }} />
            </label>
            {song.cover && <Btn kind="ghost" onClick={() => app.saveSong({ ...song, cover: undefined })}>Hapus</Btn>}
          </div>
        </div>
      )}
      {song.source === 'mine' && (
        <div className="field"><label>Stiker cover</label>
          <div className="emoji-row">{EMOJIS.map(e => <button key={e || 'none'} className={(song.emoji || '') === e ? 'on' : ''} onClick={() => { audio.play('toggle'); app.saveSong({ ...song, emoji: e || undefined }); }}>{e || '∅'}</button>)}</div>
        </div>
      )}
      {song.marketId && <Leaderboard marketId={song.marketId} />}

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
        <Btn kind="ghost" onClick={doExport} disabled={exporting} aria-label="Ekspor .nada"><FileDown size={18} /></Btn>
        {song.marketId && <Btn kind="ghost" onClick={() => shareSong({ id: song.marketId, title: song.title })}><Share2 size={18} /></Btn>}
        {song.source !== 'example' && <Btn kind="danger" onClick={del}><Trash2 size={18} />{confirmDel ? ' Yakin?' : ''}</Btn>}
      </div>
      </div>
    </div>
  );
}
