import { useEffect, useState } from 'react';
import { Cpu, Zap, Trash2, Volume2, Vibrate, Mic, User } from 'lucide-react';
import { storage } from '../lib/storage.js';
import { audio } from '../lib/audio.js';
import { haptics } from '../lib/haptics.js';
import { engine } from '../audio/engine.js';
import { clearModelCache, modelsCached } from '../ai/runner.js';
import { useApp, tap } from '../store.js';
import { Btn } from '../components/ui.jsx';

export default function Settings() {
  const { say } = useApp();
  const [author, setAuthor] = useState(storage.get('author', ''));
  const [eng, setEng] = useState(storage.get('engine', 'auto'));
  const [q, setQ] = useState(storage.get('sepQuality', 'fast'));
  const [sfxOn, setSfxOn] = useState(!audio.settings.muted);
  const [hap, setHap] = useState(haptics.isEnabled());
  const [cached, setCached] = useState(null);
  const [lvl, setLvl] = useState(null);
  useEffect(() => { modelsCached().then(setCached); }, []);
  useEffect(() => () => { engine.onLevel = null; engine.closeMic(); }, []);

  const micTest = async () => {
    try {
      await engine.openMic(storage.get('echoCancel', true));
      engine.onLevel = l => setLvl(v => Math.max(l, (v || 0) * 0.9));
      engine.mic.node.port.postMessage('start');
      setLvl(0);
      setTimeout(() => { engine.mic?.node.port.postMessage('stop'); engine.closeMic(); setLvl(null); }, 6000);
    } catch { say('Mic gak bisa dibuka, cek izin app', 'error'); }
  };

  const Row = ({ Icon, title, sub, children }) => (
    <div className="card row" style={{ padding: 14, gap: 14 }}>
      <Icon size={22} color="var(--amber)" />
      <div className="col grow" style={{ gap: 0 }}><b>{title}</b>{sub && <span className="muted" style={{ fontSize: 13 }}>{sub}</span>}</div>
      {children}
    </div>
  );
  return (
    <div className="screen pad scroll-y" style={{ gap: 12, display: 'flex' }}>
      <h1 style={{ fontSize: 28 }}>Setelan</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))', gap: 12 }}>
        <div className="card row" style={{ padding: 14, gap: 14 }}>
          <User size={22} color="var(--amber)" />
          <label className="field grow">Nama kamu (buat Workshop)
            <input value={author} maxLength={30} placeholder="Anonim" onChange={e => { setAuthor(e.target.value); storage.set('author', e.target.value.trim()); }} />
          </label>
        </div>
        {Row({ Icon: eng === 'wasm' ? Cpu : Zap, title: 'Mesin AI', sub: 'Otomatis pakai GPU kalau HP nya bisa. Kalau sering error, pakai CPU aja', children: (
          <div className="row">
            <Btn small kind={eng === 'auto' ? 'primary' : ''} onClick={() => { setEng('auto'); storage.set('engine', 'auto'); }}>Otomatis</Btn>
            <Btn small kind={eng === 'wasm' ? 'primary' : ''} onClick={() => { setEng('wasm'); storage.set('engine', 'wasm'); }}>CPU</Btn>
          </div>) })}
        {Row({ Icon: Zap, title: 'Kualitas pemisah suara', sub: 'Cepat: ±2,5x lebih cepet (30 MB). Bagus: backsound lebih bersih tapi lama (60 MB)', children: (
          <div className="row">
            <Btn small kind={q === 'fast' ? 'primary' : ''} onClick={() => { setQ('fast'); storage.set('sepQuality', 'fast'); }}>Cepat</Btn>
            <Btn small kind={q === 'hq' ? 'primary' : ''} onClick={() => { setQ('hq'); storage.set('sepQuality', 'hq'); }}>Bagus</Btn>
          </div>) })}
        {Row({ Icon: Mic, title: 'Tes mic', sub: lvl == null ? 'Ngomong abis tekan tes, barnya harus gerak' : 'Ngomong sekarang…', children: (
          lvl == null ? <Btn small onClick={micTest}>Tes</Btn> : <div className="bar" style={{ width: 140 }}><i style={{ width: `${Math.min(1, lvl * 1.6) * 100}%`, background: 'var(--cyan)', transition: 'none' }} /></div>) })}
        {Row({ Icon: Volume2, title: 'Suara tombol', children: <Btn small kind={sfxOn ? 'primary' : ''} onClick={() => { audio.set({ muted: sfxOn }); setSfxOn(!sfxOn); }}>{sfxOn ? 'Nyala' : 'Mati'}</Btn> })}
        {Row({ Icon: Vibrate, title: 'Getar', children: <Btn small kind={hap ? 'primary' : ''} onClick={() => { haptics.setEnabled(!hap); setHap(!hap); tap(); }}>{hap ? 'Nyala' : 'Mati'}</Btn> })}
        {Row({ Icon: Trash2, title: 'Otak AI yang kesimpen', sub: cached ? `${cached} model udah ada di HP, jadi gak download lagi` : 'Belum didownload. Otomatis download pas pertama bikin proyek', children: (
          cached ? <Btn small onClick={async () => { await clearModelCache(); setCached(0); say('Model AI dihapus'); }}>Hapus</Btn> : null) })}
      </div>
      <div className="card" style={{ padding: 16, fontSize: 13, color: 'var(--muted)' }}>
        <b style={{ color: 'var(--text)' }}>Dubbingin v1.0.1</b><br />
        AI pemisah suara: UVR MDX-Net 1 9703 & Inst HQ 4 dari Ultimate Vocal Remover (Anjok07 & aufr33), lisensi MIT.
        Deteksi bicara: pyannote segmentation 3.0 (MIT). Sidik suara: WeSpeaker ResNet34 (CC BY 4.0).
        Semua AI jalan langsung di HP kamu, video gak dikirim ke mana-mana kecuali kamu upload ke Workshop.
      </div>
    </div>
  );
}
