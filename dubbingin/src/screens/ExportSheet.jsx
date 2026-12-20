import { useEffect, useRef, useState } from 'react';
import { Clapperboard, Download, Share2, UploadCloud, Check } from 'lucide-react';
import { db } from '../db.js';
import { engine } from '../audio/engine.js';
import { renderMix, renderVideo, saveToDevice, shareFile, thumbFromVideo } from '../export.js';
import { publish } from '../workshop.js';
import { storage } from '../lib/storage.js';
import { haptics } from '../lib/haptics.js';
import { useApp, sfx } from '../store.js';
import { Btn, Bar, Sheet } from '../components/ui.jsx';

export default function ExportSheet({ p, onClose }) {
  const { say } = useApp();
  const [fill, setFill] = useState(!!engine.vo);
  const [wm, setWm] = useState(storage.get('watermark', true));
  const [phase, setPhase] = useState('opts'); // opts | render | done | upload | posted
  const [prog, setProg] = useState(0);
  const [out, setOut] = useState(null); // {blob,url}
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState({ title: p.title, author: storage.get('author', ''), desc: '', source: p.source || '' });
  const [dubbers, setDubbers] = useState(() => Object.fromEntries(p.characters.map(c => [c.id, storage.get('author', '')])));
  const abort = useRef(null);
  const dubbed = p.segments.filter(s => p.takes[s.id]).length;

  useEffect(() => () => { abort.current?.abort(); if (out) URL.revokeObjectURL(out.url); }, [out]);

  const render = async () => {
    setPhase('render'); setProg(0);
    abort.current = new AbortController();
    try {
      const mix = await renderMix(p, { bg: engine.bg, vo: engine.vo, takes: engine.takes }, { fillOriginal: fill, bgGain: p.mix.bg, dubGain: p.mix.dub });
      const vblob = await db.get(`video:${p.id}`);
      const vurl = URL.createObjectURL(vblob);
      const blob = await renderVideo(vurl, mix, { width: p.width, height: p.height, watermark: wm, onProgress: setProg, signal: abort.current.signal });
      URL.revokeObjectURL(vurl);
      setOut({ blob, url: URL.createObjectURL(blob) });
      setPhase('done'); sfx('win'); haptics.success();
    } catch (e) {
      if (e.message !== 'dibatalin') say(e.message || 'Gagal bikin video', 'error');
      setPhase('opts');
    }
  };

  const save = async () => {
    try { const r = await saveToDevice(out.blob, p.title); setSaved(r); say(`Tersimpan di ${r.path}`); sfx('confirm'); }
    catch (e) { say('Gagal nyimpen: ' + (e.message || e), 'error'); }
  };
  const share = async () => {
    let r = saved;
    if (!r) { r = await saveToDevice(out.blob, p.title).catch(() => null); setSaved(r); }
    if (r?.uri) shareFile(r.uri);
  };

  const upload = async () => {
    if (!form.title.trim()) { say('Judulnya isi dulu', 'error'); return; }
    storage.set('author', form.author.trim());
    setPhase('upload'); setProg(0);
    try {
      const thumb = await thumbFromVideo(out.url, Math.min(3, p.duration / 3));
      await publish({
        video: out.blob, thumb, title: form.title.trim(), author: form.author.trim(), desc: form.desc.trim(), source: form.source.trim(),
        characters: p.characters.map(c => ({ name: c.name, color: c.color, dubber: (dubbers[c.id] || '').trim() })), duration: p.duration
      }, setProg);
      setPhase('posted'); sfx('win'); haptics.success();
    } catch (e) {
      say(e.message?.includes('size') ? 'Videonya kegedean (maks 60 MB)' : 'Upload gagal, cek internet', 'error');
      setPhase('done');
    }
  };

  const busy = phase === 'render' || phase === 'upload';
  return (
    <Sheet wide onClose={() => { if (!busy) onClose(); }} dismissable={!busy}>
      <style>{`.ex{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px}
        .ex video{width:100%;border-radius:14px;background:#000;max-height:46vh}
        @media (max-width:700px){.ex{grid-template-columns:1fr}}
        .opt{display:flex;gap:12px;align-items:center;padding:12px;border-radius:14px;background:var(--ink);border:1px solid var(--line);text-align:left}
        .opt i{width:26px;height:26px;border-radius:8px;border:2px solid var(--line);display:grid;place-items:center;flex:none}
        .opt i.on{background:var(--amber);border-color:var(--amber);color:#111}`}</style>
      <div className="row"><Clapperboard color="var(--amber)" /><h2 className="grow">Export video</h2>
        {!busy && <Btn small kind="ghost" onClick={onClose}>Tutup</Btn>}</div>

      {phase === 'opts' && <>
        <p className="muted" style={{ margin: 0 }}>{dubbed} dari {p.segments.length} dialog udah kamu dubbing. Video dibikin sambil diputer, jadi lamanya sama kayak durasi video ({Math.ceil(p.duration)} detik).</p>
        {engine.vo && <button className="opt" onClick={() => setFill(!fill)}><i className={fill ? 'on' : ''}>{fill && <Check size={16} strokeWidth={3} />}</i>
          <span className="col" style={{ gap: 0 }}><b>Dialog yang belum didubbing pakai suara asli</b><span className="muted" style={{ fontSize: 12 }}>Kalau dimatiin, bagian itu jadi sepi (cuma backsound)</span></span></button>}
        <button className="opt" onClick={() => { setWm(!wm); storage.set('watermark', !wm); }}><i className={wm ? 'on' : ''}>{wm && <Check size={16} strokeWidth={3} />}</i>
          <span className="col" style={{ gap: 0 }}><b>Tulisan kecil "dub by Dubbingin"</b><span className="muted" style={{ fontSize: 12 }}>Di pojok kanan bawah</span></span></button>
        <div className="row"><span className="grow" /><Btn kind="primary" onClick={render}><Clapperboard size={18} />Bikin videonya</Btn></div>
      </>}

      {phase === 'render' && <div className="col" style={{ padding: '20px 0' }}>
        <b>Lagi bikin video… {Math.round(prog * 100)}%</b><Bar value={prog} />
        <span className="muted" style={{ fontSize: 13 }}>Jangan pindah app dulu ya biar videonya gak patah-patah.</span>
        <div className="row"><Btn onClick={() => abort.current?.abort()}>Batal</Btn></div>
      </div>}

      {(phase === 'done' || phase === 'upload' || phase === 'posted') && out && (
        <div className="ex">
          <div className="col">
            <video src={out.url} controls playsInline />
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Btn onClick={save}><Download size={18} />{saved ? 'Tersimpan' : 'Simpan ke HP'}</Btn>
              <Btn onClick={share}><Share2 size={18} />Bagikan</Btn>
            </div>
            {saved && <span className="muted" style={{ fontSize: 12 }}>File: {saved.path}</span>}
          </div>
          <div className="col">
            {phase === 'posted' ? (
              <div className="empty card"><UploadCloud size={40} color="var(--cyan)" /><b style={{ color: 'var(--text)' }}>Udah nongol di Workshop!</b><span>Orang lain bisa nonton dubbing kamu sekarang.</span></div>
            ) : <>
              <b style={{ fontFamily: 'var(--h)', fontSize: 17 }}>Upload ke Workshop</b>
              <label className="field">Judul<input value={form.title} maxLength={70} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
              <label className="field">Nama kamu<input value={form.author} maxLength={30} placeholder="Anonim" onChange={e => setForm({ ...form, author: e.target.value })} /></label>
              <div className="field">Yang ngisi suara tiap karakter
                {p.characters.map(c => (
                  <div key={c.id} className="row" style={{ gap: 8 }}>
                    <span className="chip" style={{ flex: 'none' }}><i className="dot" style={{ background: c.color }} />{c.name}</span>
                    <input style={{ flex: 1, background: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 10, padding: '8px 10px' }} value={dubbers[c.id] || ''} maxLength={30} placeholder="nama dubber" onChange={e => setDubbers({ ...dubbers, [c.id]: e.target.value })} />
                  </div>
                ))}
              </div>
              <label className="field">Cerita dikit (opsional)<textarea rows={2} maxLength={300} value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} /></label>
              <label className="field">Sumber video asli (opsional)<input value={form.source} maxLength={200} placeholder="link YouTube / judul film" onChange={e => setForm({ ...form, source: e.target.value })} /></label>
              {phase === 'upload' ? <><b>Upload… {Math.round(prog * 100)}%</b><Bar value={prog} /></> :
                <Btn kind="primary" onClick={upload}><UploadCloud size={18} />Upload ({(out.blob.size / 1e6).toFixed(1)} MB)</Btn>}
              <span className="muted" style={{ fontSize: 12 }}>Semua orang yang pakai Dubbingin bisa liat. Jangan upload yang aneh-aneh ya.</span>
            </>}
          </div>
        </div>
      )}
    </Sheet>
  );
}
