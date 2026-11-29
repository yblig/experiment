import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Piano, Mic2, Sparkles, FileAudio, Wand2, Pencil } from 'lucide-react';
import { useApp, newId } from '../store.js';
import { Btn, Seg, Switch } from '../components/ui.jsx';
import { SongRow } from './Home.jsx';
import { THEMES, THEME_IDS, coverGradient } from '../core/themes.js';
import { analyze, autoTile, toMono, DIFFICULTIES, rateDifficulty } from '../core/autotile.js';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';

export const featureCache = new Map();
export async function getFeatures(id, buffer, onProgress) {
  if (featureCache.has(id)) return featureCache.get(id);
  const f = await analyze(toMono(buffer), buffer.sampleRate, onProgress);
  featureCache.set(id, f);
  return f;
}

export default function Studio() {
  const { userSongs, openSheet } = useApp();
  const mine = userSongs.filter(s => s.source === 'mine');
  const cards = [
    { mode: 'audio', title: 'Upload MP3 + Auto Tiling', desc: 'Pilih lagu dari HP, not langsung tersusun otomatis mengikuti beat.', icon: <Wand2 size={30} />, bg: 'linear-gradient(130deg,#ff4fa3 0%,#8b5cff 100%)' },
    { mode: 'record', title: 'Rekam Ketukan', desc: 'Upload MP3 lalu ketuk 4 pad mengikuti lagu. Ketukanmu jadi tile.', icon: <Mic2 size={30} />, bg: 'linear-gradient(130deg,#00b4d8 0%,#7b2ff7 100%)' },
    { mode: 'piano', title: 'Komposisi Piano', desc: 'Mulai dari kosong. Setiap tile memainkan nada piano pilihanmu.', icon: <Piano size={30} />, bg: 'linear-gradient(130deg,#ffb703 0%,#fb5607 100%)' }
  ];
  return (
    <div className="screen">
      <div className="topbar">
        <div><h1 style={{ fontSize: 30 }}>Studio</h1><div className="muted small" style={{ fontWeight: 700 }}>Bikin chart lagumu sendiri 🎛️</div></div>
      </div>
      <div className="create-grid">
      {cards.map((c, i) => (
        <motion.button key={c.mode} className="create-card" style={{ background: c.bg }} onClick={() => openSheet({ type: 'create', mode: c.mode })}
          initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08, type: 'spring', damping: 20 }}>
          <span className="ico">{c.icon}</span>
          <h3>{c.title}</h3>
          <p>{c.desc}</p>
        </motion.button>
      ))}
      </div>
      <div className="section-title"><h2>Karyaku</h2><span>{mine.length} lagu</span></div>
      <div className="song-list">{mine.map((s, i) => <SongRow key={s.id} song={s} i={i} onClick={() => openSheet({ type: 'song', id: s.id })} />)}</div>
      {mine.length === 0 && (
        <div className="empty"><Sparkles size={34} /><h3>Belum ada karya</h3><p className="small">Lagu yang kamu buat akan muncul di sini, siap dimainkan dan di-publish ke Market.</p></div>
      )}
    </div>
  );
}

export function CreateSheet({ mode }) {
  const app = useApp();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [buffer, setBuffer] = useState(null);
  const [raw, setRaw] = useState(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [theme, setTheme] = useState(THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)]);
  const [diff, setDiff] = useState('normal');
  const [holds, setHolds] = useState(true);
  const [bpm, setBpm] = useState(100);
  const [step, setStep] = useState('form'); // form | decoding | analyzing
  const [prog, setProg] = useState(0);
  const needsAudio = mode !== 'piano';

  const pick = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 25 * 1024 * 1024) { app.showToast('File terlalu besar (maks 25 MB)', 'error'); return; }
    setFile(f); setStep('decoding');
    try {
      const ab = await f.arrayBuffer();
      const buf = await audio.ctx.decodeAudioData(ab.slice(0));
      setRaw(ab); setBuffer(buf);
      if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 50));
      audio.play('confirm');
    } catch { app.showToast('Format audio tidak didukung 😕', 'error'); setFile(null); }
    setStep('form');
  };

  const create = async (auto) => {
    try {
      const id = newId();
      let song = {
        id, title: title.trim() || 'Lagu Tanpa Judul', artist: artist.trim(), theme, source: 'mine', creator: app.settings.name || '',
        mode: needsAudio ? 'audio' : 'piano', notes: [], bpm: needsAudio ? 120 : bpm, offset: needsAudio ? 0 : 1, tileDur: 0.24,
        duration: needsAudio ? buffer.duration : 60, difficulty: 1, audioType: file?.type || 'audio/mpeg'
      };
      if (needsAudio) {
        setStep('analyzing'); setProg(0);
        const f = await getFeatures(id, buffer, (p) => setProg(p));
        const r = await autoTile(f, { difficulty: diff, holds });
        setProg(1);
        song.bpm = r.bpm; song.offset = r.offset;
        if (auto) { song.notes = r.notes; song.difficulty = rateDifficulty(r.notes, r.duration); }
      }
      const saved = await app.saveSong(song, needsAudio ? raw : null);
      audio.play('upload'); haptics.success();
      app.closeSheet();
      app.showToast(auto ? `✨ ${saved.notes.length} tile dibuat otomatis!` : 'Lagu baru siap diedit', 'success');
      app.push({ screen: 'editor', songId: saved.id, record: mode === 'record' });
    } catch (e) {
      setStep('form');
      app.showToast('Gagal: ' + e.message, 'error');
    }
  };

  if (step === 'analyzing' || step === 'decoding') {
    return (
      <div className="center" style={{ padding: '20px 0 10px' }}>
        <div className="wave-anim">{[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} style={{ animationDelay: `${i * 0.1}s` }} />)}</div>
        <h2 style={{ margin: '14px 0 6px' }}>{step === 'decoding' ? 'Membaca lagu…' : 'Auto Tiling…'}</h2>
        <p className="muted small" style={{ fontWeight: 700 }}>{step === 'decoding' ? 'Sebentar ya' : prog < 0.7 ? 'Mendengarkan beat & melodi' : 'Menyusun tile ke 4 lajur'}</p>
        {step === 'analyzing' && <div className="progress" style={{ marginTop: 16 }}><i style={{ width: `${Math.round(prog * 100)}%` }} /></div>}
      </div>
    );
  }

  return (
    <div>
      <h2>{mode === 'audio' ? 'Upload & Auto Tiling' : mode === 'record' ? 'Rekam Ketukan' : 'Komposisi Piano'}</h2>
      {needsAudio && (
        <>
          <input ref={fileRef} type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav" style={{ display: 'none' }} onChange={pick} />
          <button className="card" style={{ width: '100%', marginTop: 14, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', borderStyle: file ? 'solid' : 'dashed', borderWidth: 2 }}
            onClick={() => { audio.play('ui_tap'); fileRef.current?.click(); }}>
            <div className="set-ico" style={{ background: 'var(--grad)', width: 52, height: 52 }}>{file ? <FileAudio size={24} /> : <Upload size={24} />}</div>
            <div className="grow" style={{ minWidth: 0 }}>
              <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file ? file.name : 'Pilih file MP3'}</b>
              <span className="muted small" style={{ fontWeight: 700 }}>{buffer ? `${Math.floor(buffer.duration / 60)}:${String(Math.round(buffer.duration % 60)).padStart(2, '0')} · ${(file.size / 1048576).toFixed(1)} MB · ketuk untuk ganti` : 'MP3, M4A, OGG, WAV · maks 25 MB'}</span>
            </div>
          </button>
        </>
      )}
      <div className="field"><label>Judul lagu</label><input className="input" value={title} maxLength={60} onChange={e => setTitle(e.target.value)} placeholder="Contoh: Lagu Favoritku" /></div>
      <div className="field"><label>Artis / penyanyi</label><input className="input" value={artist} maxLength={60} onChange={e => setArtist(e.target.value)} placeholder="Opsional" /></div>
      <div className="field">
        <label>Tema visual · {THEMES[theme].name}</label>
        <div className="theme-pick">{THEME_IDS.map(t => <button key={t} className={theme === t ? 'on' : ''} style={{ background: coverGradient(t) }} onClick={() => { audio.play('toggle'); setTheme(t); }} aria-label={THEMES[t].name} />)}</div>
      </div>
      {mode === 'audio' && (
        <>
          <div className="field"><label>Kesulitan Auto Tiling</label>
            <Seg value={diff} onChange={setDiff} options={DIFFICULTIES.map(d => ({ value: d.id, label: d.name }))} />
          </div>
          <div className="set-row" style={{ borderBottom: 0, padding: '2px 4px 10px' }}>
            <div className="t"><b>Tile tahan (hold)</b><span>Tile panjang di nada yang berkelanjutan</span></div>
            <Switch on={holds} onChange={setHolds} />
          </div>
        </>
      )}
      {mode === 'piano' && (
        <div className="field"><label>Tempo · {bpm} BPM</label><input type="range" min={60} max={180} value={bpm} onChange={e => setBpm(+e.target.value)} /></div>
      )}
      {mode === 'audio' ? (
        <div className="sheet-actions">
          <Btn block disabled={!buffer} onClick={() => create(true)} sound="confirm"><Sparkles size={20} /> {buffer ? 'Auto Tiling Sekarang' : 'Pilih file MP3 dulu'}</Btn>
          <Btn kind="ghost" block disabled={!buffer} onClick={() => create(false)}><Pencil size={18} /> Atur sendiri dari nol</Btn>
        </div>
      ) : (
        <div className="sheet-actions"><Btn block disabled={needsAudio && !buffer} onClick={() => create(false)} sound="confirm">{mode === 'record' ? <><Mic2 size={20} /> {buffer ? 'Mulai Rekam' : 'Pilih file MP3 dulu'}</> : <><Piano size={20} /> Buka Editor</>}</Btn></div>
      )}
    </div>
  );
}
