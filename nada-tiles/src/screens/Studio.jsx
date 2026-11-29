import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Piano, Mic2, Sparkles, FileAudio, Wand2, Pencil, Link2, Mic, Square, PackageOpen } from 'lucide-react';
import { fetchAudioLink } from '../core/api.js';
import { bump } from '../core/progress.js';
import { importNada } from '../core/nadafile.js';
import { fileToCover } from '../core/image.js';
import { ImagePlus } from 'lucide-react';
import { useApp, newId } from '../store.js';
import { Btn, Seg, Switch } from '../components/ui.jsx';
import { SongRow } from './Home.jsx';
import { THEMES, THEME_IDS, coverGradient } from '../core/themes.js';
import { analyze, autoTile, toMono, DIFFICULTIES, PATTERNS, rateDifficulty } from '../core/autotile.js';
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
  const importRef = useRef(null);
  const onImport = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try {
      const s = await importNada(f);
      useApp.getState().showToast(`"${s.title}" berhasil diimport ✓`, 'success'); audio.play('upload');
      openSheet({ type: 'song', id: s.id });
    } catch (err) { useApp.getState().showToast('Gagal import: ' + err.message, 'error'); }
  };
  const mine = userSongs.filter(s => s.source === 'mine');
  const cards = [
    { mode: 'audio', title: 'Upload MP3 + Auto Tiling', desc: 'Pilih lagu dari HP, not langsung tersusun otomatis mengikuti beat.', icon: <Wand2 size={30} />, bg: 'linear-gradient(130deg,#ff4fa3 0%,#8b5cff 100%)' },
    { mode: 'record', title: 'Rekam Ketukan', desc: 'Upload MP3 lalu ketuk 4 pad mengikuti lagu. Ketukanmu jadi tile.', icon: <Mic2 size={30} />, bg: 'linear-gradient(130deg,#00b4d8 0%,#7b2ff7 100%)' },
    { mode: 'import', title: 'Import File .nada', desc: 'Buka lagu yang dibagikan temanmu (chart + audio dalam satu file).', icon: <PackageOpen size={30} />, bg: 'linear-gradient(130deg,#3ddc97 0%,#0077b6 100%)' },
    { mode: 'piano', title: 'Komposisi Piano', desc: 'Mulai dari kosong. Setiap tile memainkan nada piano pilihanmu.', icon: <Piano size={30} />, bg: 'linear-gradient(130deg,#ffb703 0%,#fb5607 100%)' }
  ];
  return (
    <div className="screen">
      <div className="topbar">
        <div><h1 style={{ fontSize: 30 }}>Studio</h1><div className="muted small" style={{ fontWeight: 700 }}>Bikin chart lagumu sendiri 🎛️</div></div>
      </div>
      <input ref={importRef} type="file" accept=".nada,application/json,application/octet-stream" style={{ display: 'none' }} onChange={onImport} />
      <div className="create-grid">
      {cards.map((c, i) => (
        <motion.button key={c.mode} className="create-card" style={{ background: c.bg }} onClick={() => c.mode === 'import' ? importRef.current?.click() : openSheet({ type: 'create', mode: c.mode })}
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
  const [style, setStyle] = useState('melody');
  const [cover, setCover] = useState(null);
  const [bpm, setBpm] = useState(100);
  const [step, setStep] = useState('form'); // form | decoding | analyzing
  const [prog, setProg] = useState(0);
  const needsAudio = mode !== 'piano';

  const [srcTab, setSrcTab] = useState('file');
  const [link, setLink] = useState('');
  const [linkStatus, setLinkStatus] = useState('');
  const [rec, setRec] = useState(null); // { recorder, start, timer }
  const [recSec, setRecSec] = useState(0);

  // Shared: take raw audio bytes from any source, decode, fill the form.
  const loadAudio = async (ab, meta) => {
    if (ab.byteLength > 25 * 1024 * 1024) { app.showToast('File terlalu besar (maks 25 MB)', 'error'); return false; }
    setStep('decoding');
    try {
      const buf = await audio.ctx.decodeAudioData(ab.slice(0));
      setRaw(ab); setBuffer(buf); setFile({ name: meta.name, size: ab.byteLength, type: meta.type || 'audio/mpeg' });
      if (!title && meta.name) setTitle(meta.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 50));
      audio.play('confirm');
      setStep('form');
      return true;
    } catch { app.showToast('Format audio tidak didukung 😕', 'error'); setStep('form'); return false; }
  };
  const pick = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 25 * 1024 * 1024) { app.showToast('File terlalu besar (maks 25 MB)', 'error'); return; }
    await loadAudio(await f.arrayBuffer(), { name: f.name, type: f.type });
  };
  const fromLink = async () => {
    if (!link.trim()) return;
    setLinkStatus('Menghubungi link…');
    try {
      const { buf, name } = await fetchAudioLink(link, setLinkStatus);
      setLinkStatus('');
      await loadAudio(buf, { name: name || 'Lagu dari link', type: 'audio/mpeg' });
    } catch (e) { setLinkStatus(''); app.showToast(e.message, 'error'); }
  };
  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      const chunks = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        await loadAudio(await blob.arrayBuffer(), { name: 'Rekaman ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), type: blob.type });
      };
      recorder.start(250);
      const start = Date.now();
      const timer = setInterval(() => { const s = (Date.now() - start) / 1000; setRecSec(s); if (s >= 180) stopRec(recorder); }, 200);
      setRec({ recorder, timer }); audio.play('go'); haptics.medium();
    } catch { app.showToast('Mikrofon tidak bisa dipakai. Izinkan akses mikrofon dulu.', 'error'); }
  };
  const stopRec = (r = rec?.recorder) => {
    if (rec?.timer) clearInterval(rec.timer);
    try { r?.state !== 'inactive' && r?.stop(); } catch { /* ignore */ }
    setRec(null); setRecSec(0); audio.play('confirm');
  };

  const create = async (auto) => {
    try {
      const id = newId();
      let song = {
        id, title: title.trim() || 'Lagu Tanpa Judul', artist: artist.trim(), theme, source: 'mine', creator: app.settings.name || '',
        mode: needsAudio ? 'audio' : 'piano', notes: [], bpm: needsAudio ? 120 : bpm, offset: needsAudio ? 0 : 1, tileDur: 0.24,
        duration: needsAudio ? buffer.duration : 60, difficulty: 1, audioType: file?.type || 'audio/mpeg', cover: cover || undefined
      };
      if (needsAudio) {
        setStep('analyzing'); setProg(0);
        const f = await getFeatures(id, buffer, (p) => setProg(p));
        const r = await autoTile(f, { difficulty: diff, holds, style });
        setProg(1);
        song.bpm = r.bpm; song.offset = r.offset;
        if (auto) { song.notes = r.notes; song.difficulty = rateDifficulty(r.notes, r.duration); }
      }
      const saved = await app.saveSong(song, needsAudio ? raw : null);
      audio.play('upload'); haptics.success();
      app.celebrate(bump('created'));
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
          <div style={{ marginTop: 12 }}><Seg value={srcTab} onChange={setSrcTab} options={[{ value: 'file', label: '📁 File' }, { value: 'link', label: '🔗 Link' }, { value: 'mic', label: '🎤 Rekam' }]} /></div>
          {srcTab === 'link' && (
            <div className="card" style={{ marginTop: 12, padding: 12 }}>
              <div className="row" style={{ gap: 8 }}>
                <input className="input grow" inputMode="url" placeholder="Tempel link Drive / Dropbox / .mp3" value={link} onChange={e => setLink(e.target.value)} />
                <Btn onClick={fromLink} disabled={!link.trim() || !!linkStatus} style={{ padding: '0 16px' }}><Link2 size={18} /></Btn>
              </div>
              <p className="small muted" style={{ fontWeight: 700, margin: '8px 2px 0' }}>{linkStatus || 'Untuk file audio milikmu sendiri: Google Drive (akses "siapa saja yang punya link"), Dropbox, OneDrive, atau link langsung .mp3. Link YouTube/Spotify tidak didukung.'}</p>
            </div>
          )}
          {srcTab === 'mic' && (
            <div className="card center" style={{ marginTop: 12, padding: 16 }}>
              <motion.button onClick={() => rec ? stopRec() : startRec()} animate={rec ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={rec ? { repeat: Infinity, duration: 1 } : {}}
                style={{ width: 84, height: 84, borderRadius: '50%', background: rec ? '#ff3b5c' : 'var(--grad)', display: 'grid', placeItems: 'center', margin: '0 auto', boxShadow: '0 8px 26px rgba(255,59,92,.4)' }}>
                {rec ? <Square size={30} fill="#fff" /> : <Mic size={34} />}
              </motion.button>
              <p style={{ fontWeight: 800, margin: '10px 0 0' }}>{rec ? `● Merekam ${Math.floor(recSec / 60)}:${String(Math.floor(recSec % 60)).padStart(2, '0')} — ketuk untuk berhenti` : 'Nyanyi, main gitar, beatbox… lalu ketuk lagi untuk selesai (maks 3 menit)'}</p>
            </div>
          )}
          <input ref={fileRef} type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav" style={{ display: 'none' }} onChange={pick} />
          {(srcTab === 'file' || file) && <button className="card" style={{ width: '100%', marginTop: 14, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', borderStyle: file ? 'solid' : 'dashed', borderWidth: 2 }}
            onClick={() => { audio.play('ui_tap'); if (srcTab === 'file') fileRef.current?.click(); }}>
            <div className="set-ico" style={{ background: 'var(--grad)', width: 52, height: 52 }}>{file ? <FileAudio size={24} /> : <Upload size={24} />}</div>
            <div className="grow" style={{ minWidth: 0 }}>
              <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file ? file.name : 'Pilih file MP3'}</b>
              <span className="muted small" style={{ fontWeight: 700 }}>{buffer ? `${Math.floor(buffer.duration / 60)}:${String(Math.round(buffer.duration % 60)).padStart(2, '0')} · ${(file.size / 1048576).toFixed(1)} MB · ✓ siap` : 'MP3, M4A, OGG, WAV · maks 25 MB'}</span>
            </div>
          </button>}
        </>
      )}
      <div className="field"><label>Judul lagu</label><input className="input" value={title} maxLength={60} onChange={e => setTitle(e.target.value)} placeholder="Contoh: Lagu Favoritku" /></div>
      <div className="field"><label>Gambar / logo lagu (opsional)</label>
        <label className="card row" style={{ gap: 12, padding: 10, cursor: 'pointer' }}>
          {cover ? <img src={cover} alt="" style={{ width: 52, height: 52, borderRadius: 14, objectFit: 'cover' }} /> : <span className="set-ico" style={{ background: 'rgba(255,255,255,.08)', width: 52, height: 52 }}><ImagePlus size={22} /></span>}
          <b className="grow">{cover ? 'Ganti gambar' : 'Pilih gambar dari galeri'}</b>
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; try { setCover(await fileToCover(f)); audio.play('confirm'); } catch (err) { app.showToast(err.message, 'error'); } }} />
        </label>
      </div>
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
          <div className="field"><label>Gaya pola tile</label>
            <Seg value={style} onChange={setStyle} options={PATTERNS.map(p => ({ value: p.id, label: p.name }))} />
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
