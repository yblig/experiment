import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Music, Volume2, Vibrate, Timer, MousePointerClick, Trash2, Info, Gauge, Feather, Palette, Moon, Clock3, BookOpen } from 'lucide-react';
import { SKINS } from '../core/engine.js';
import { native } from '../lib/native.js';
import { HIT_SOUNDS, playHit, playChord } from '../core/piano.js';
import { useApp } from '../store.js';
import { Btn, Switch, Seg, Logo } from '../components/ui.jsx';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';
import { storage } from '../lib/storage.js';
import { playTick } from '../core/piano.js';
import { SPEEDS } from './SongSheet.jsx';

function Row({ icon, color, title, sub, children }) {
  return (
    <div className="set-row">
      <div className="set-ico" style={{ background: color + '2e', color }}>{icon}</div>
      <div className="t"><b>{title}</b>{sub && <span>{sub}</span>}</div>
      {children}
    </div>
  );
}

export default function Settings() {
  const app = useApp();
  const s = app.settings;
  const [vol, setVol] = useState({ ...audio.settings });
  const [hap, setHap] = useState(haptics.isEnabled());
  const [cleared, setCleared] = useState(false);
  const setA = (p) => { audio.set(p); setVol({ ...audio.settings }); };

  return (
    <div className="screen">
      <div className="topbar"><div><h1 style={{ fontSize: 30 }}>Pengaturan</h1><div className="muted small" style={{ fontWeight: 700 }}>Atur sesuai seleramu ⚙️</div></div></div>
      <div className="card" style={{ padding: '4px 14px' }}>
        <Row icon={<User size={20} />} color="#ff4fa3" title="Nama kreator" sub="Tampil di Market saat kamu publish">
        </Row>
        <input className="input" style={{ marginBottom: 14 }} value={s.name} maxLength={32} placeholder="Nama kamu" onChange={e => app.updateSettings({ name: e.target.value })} />
      </div>

      <div className="section-title"><h2>Suara</h2></div>
      <div className="card" style={{ padding: '4px 14px' }}>
        <Row icon={<Music size={20} />} color="#8b5cff" title="Musik" sub={`${Math.round(vol.music * 100)}%`} />
        <input type="range" min={0} max={1} step={0.05} value={vol.music} onChange={e => setA({ music: +e.target.value })} style={{ marginBottom: 12 }} />
        <Row icon={<Volume2 size={20} />} color="#3fe0ff" title="Efek & piano" sub={`${Math.round(vol.sfx * 100)}%`} />
        <input type="range" min={0} max={1} step={0.05} value={vol.sfx} onChange={e => setA({ sfx: +e.target.value })} onPointerUp={() => audio.play('ui_tap')} style={{ marginBottom: 12 }} />
        <Row icon={<Music size={20} />} color="#ff9ed2" title="Suara piano" sub={s.pianoSound === 'synth' ? 'Synth ringan' : 'Grand piano asli (rekaman)'} />
        <div style={{ marginBottom: 12 }}><Seg value={s.pianoSound || 'real'} options={[{ value: 'real', label: '🎹 Piano asli' }, { value: 'synth', label: '🎛️ Synth' }]} onChange={v => { app.updateSettings({ pianoSound: v }); setTimeout(() => playChord([60, 64, 67], { vel: 0.8 }), 50); }} /></div>
        <Row icon={<MousePointerClick size={20} />} color="#ffd23f" title="Suara ketukan di lagu MP3" sub="Bunyi kecil saat tile diketuk">
          <Switch on={s.hitSound} onChange={v => app.updateSettings({ hitSound: v })} />
        </Row>
        {s.hitSound && <div style={{ marginBottom: 12 }}><Seg value={s.hitSoundType} options={HIT_SOUNDS.map(h => ({ value: h.id, label: h.name }))} onChange={v => { app.updateSettings({ hitSoundType: v }); playHit(v); }} /></div>}
        <Row icon={<Vibrate size={20} />} color="#3ddc97" title="Getar" sub="Getaran halus saat main">
          <Switch on={hap} onChange={v => { haptics.setEnabled(v); setHap(v); if (v) haptics.medium(); }} />
        </Row>
      </div>

      <div className="section-title"><h2>Permainan</h2></div>
      <div className="card" style={{ padding: '4px 14px 14px' }}>
        <Row icon={<Gauge size={20} />} color="#ff9f1c" title="Kecepatan tile" />
        <Seg value={s.speed} options={SPEEDS} onChange={v => app.updateSettings({ speed: v })} />
        <Row icon={<Feather size={20} />} color="#3ddc97" title="Mode Santai" sub="Tidak kalah saat salah ketuk">
          <Switch on={s.noFail} onChange={v => app.updateSettings({ noFail: v })} />
        </Row>
        <Row icon={<Palette size={20} />} color="#c77dff" title="Skin tile" sub={SKINS[s.skin]?.name} />
        <div className="skin-pick">
          {Object.entries(SKINS).map(([k, v]) => (
            <button key={k} className={s.skin === k ? 'on' : ''} onClick={() => { audio.play('toggle'); app.updateSettings({ skin: k }); }}>
              <i style={{ background: `linear-gradient(180deg, ${v.body[0]}, ${v.body[1]} 25%, ${v.body[2]})`, borderColor: v.edge }} /><span>{v.name}</span>
            </button>
          ))}
        </div>
        <Row icon={<Moon size={20} />} color="#7df9ff" title="Redupkan background" sub={`${Math.round(s.bgDim * 100)}% — biar tile lebih jelas`} />
        <input type="range" min={0} max={0.7} step={0.05} value={s.bgDim} onChange={e => app.updateSettings({ bgDim: +e.target.value })} />
        <Row icon={<Clock3 size={20} />} color="#ffb86b" title="Tanda CEPAT / LAMBAT" sub="Tunjukkan kalau ketukanmu terlalu cepat atau lambat">
          <Switch on={s.showTiming} onChange={v => app.updateSettings({ showTiming: v })} />
        </Row>
        <Row icon={<Timer size={20} />} color="#ff4fa3" title="Latensi audio" sub={`${s.latency} ms — geser kalau tile terasa tidak pas dengan musik`} />
        <input type="range" min={-150} max={350} step={5} value={s.latency} onChange={e => app.updateSettings({ latency: +e.target.value })} />
        <Btn kind="ghost" block style={{ marginTop: 12 }} onClick={() => app.openSheet({ type: 'calibrate' })}><Timer size={18} /> Kalibrasi otomatis</Btn>
      </div>

      {!native.isNative && (
        <>
          <div className="section-title"><h2>Pasang Aplikasi</h2></div>
          <div className="card">
            <p className="small" style={{ fontWeight: 700, marginTop: 0 }}>Pasang Nada Tiles di layar utama biar bisa dibuka kayak app dan tetap jalan offline.</p>
            {window.__installPrompt
              ? <Btn block onClick={async () => { const p = window.__installPrompt; p.prompt(); await p.userChoice.catch(() => {}); window.__installPrompt = null; }}>📲 Pasang sekarang</Btn>
              : <p className="small muted" style={{ fontWeight: 700, margin: 0 }}>iPad/iPhone: buka di Safari → tombol Bagikan → <b>Tambah ke Layar Utama</b>. Android: menu ⋮ Chrome → <b>Instal aplikasi</b>.</p>}
          </div>
        </>
      )}
      <div className="section-title"><h2>Data</h2></div>
      <div className="card" style={{ display: 'grid', gap: 10 }}>
        <Btn kind="ghost" block onClick={() => useApp.setState({ onboard: true })}><BookOpen size={18} /> Lihat tutorial lagi</Btn>
        <Btn kind="danger" block onClick={() => {
          if (!cleared) { setCleared(true); return; }
          for (const x of app.allSongs()) storage.remove('best:' + x.id);
          app.showToast('Semua rekor dihapus'); setCleared(false);
        }}><Trash2 size={18} /> {cleared ? 'Ketuk lagi untuk yakin' : 'Reset semua rekor'}</Btn>
      </div>

      <div className="center" style={{ marginTop: 26, opacity: 0.8 }}>
        <div style={{ display: 'inline-block' }}><Logo size={52} /></div>
        <h3 style={{ marginTop: 8 }}>Nada Tiles</h3>
        <p className="small muted" style={{ fontWeight: 700 }}>v1.0 · Lagu piano contoh adalah karya klasik domain publik dengan aransemen sendiri. Musik original oleh Nada Studio. Suara piano: Salamander Grand Piano oleh Alexander Holm (CC-BY 3.0).</p>
      </div>
    </div>
  );
}

export function CalibrateSheet() {
  const app = useApp();
  const [state, setState] = useState('idle');
  const [result, setResult] = useState(null);
  const [beatI, setBeatI] = useState(-1);
  const clicks = useRef([]); const taps = useRef([]); const timers = useRef([]);
  const N = 10, IV = 0.6;
  const start = () => {
    const ctx = audio.ctx; const t0 = ctx.currentTime + 0.6;
    clicks.current = []; taps.current = [];
    for (let i = 0; i < N; i++) {
      const t = t0 + i * IV; clicks.current.push(t); playTick(t);
      timers.current.push(setTimeout(() => setBeatI(i), (t - ctx.currentTime) * 1000));
    }
    timers.current.push(setTimeout(finish, (t0 + N * IV + 0.4 - ctx.currentTime) * 1000));
    setState('run'); setResult(null);
  };
  const tap = () => {
    if (state !== 'run') return;
    taps.current.push(audio.ctx.currentTime); haptics.tap();
  };
  const finish = () => {
    const diffs = [];
    for (const t of taps.current) {
      const c = clicks.current.reduce((b, x) => Math.abs(x - t) < Math.abs(b - t) ? x : b, clicks.current[0]);
      if (Math.abs(t - c) < IV / 2) diffs.push(t - c);
    }
    if (diffs.length < 5) { setState('idle'); setResult({ fail: true }); return; }
    diffs.sort((a, b) => a - b);
    const mid = diffs.slice(1, -1); const avg = mid.reduce((a, b) => a + b, 0) / mid.length;
    const ms = Math.round(avg * 1000 / 5) * 5;
    setResult({ ms }); setState('done');
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return (
    <div className="center">
      <h2>Kalibrasi Latensi</h2>
      <p className="muted small" style={{ fontWeight: 700 }}>Ketuk lingkaran tepat saat kamu mendengar bunyi “tik” (10 kali).</p>
      <motion.button onPointerDown={tap} animate={{ scale: state === 'run' && beatI >= 0 ? [1.15, 1] : 1 }} key={beatI}
        style={{ width: 180, height: 180, borderRadius: '50%', background: 'var(--grad)', margin: '20px auto', display: 'grid', placeItems: 'center', fontFamily: 'Fredoka', fontSize: 40, boxShadow: '0 10px 40px rgba(139,92,255,.5)' }}>
        {state === 'run' ? Math.max(0, N - beatI - 1) : '👆'}
      </motion.button>
      {result?.fail && <p style={{ color: '#ff8da1', fontWeight: 800 }}>Ketukan kurang. Coba lagi ya!</p>}
      {result?.ms != null && <p style={{ fontWeight: 800 }}>Hasil: <span className="grad-text display" style={{ fontSize: 24 }}>{result.ms} ms</span></p>}
      {state === 'done' ? (
        <div className="row"><Btn kind="ghost" className="grow" onClick={start}>Ulangi</Btn><Btn className="grow" onClick={() => { app.updateSettings({ latency: result.ms }); app.closeSheet(); app.showToast(`Latensi diatur ke ${result.ms} ms`, 'success'); }}>Simpan</Btn></div>
      ) : (
        <Btn block onClick={start} disabled={state === 'run'}>{state === 'run' ? 'Dengarkan & ketuk…' : 'Mulai'}</Btn>
      )}
    </div>
  );
}
