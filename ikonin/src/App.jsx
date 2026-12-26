import { useEffect, useMemo, useRef, useState } from 'react';
import { BGS, CHARS, GLYPHS, SHAPES, TOPS, guess, photo, svgUrl, toPng } from './art.js';
import { bridge } from './bridge.js';
import { audio } from './lib/audio.js';
import { native } from './lib/native.js';
import { storage } from './lib/storage.js';

audio.load({ tap: 'audio/tap.ogg', pick: 'audio/pick.ogg', done: 'audio/done.ogg' }).catch(() => {});
let sound = storage.get('sound', true);
const sfx = k => sound && audio.play(k, { volume: .5 });

const G = ({ n }) => <svg className="g" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GLYPHS[n] }} />;
const Icon = ({ d, alt = '' }) => { const u = useMemo(() => svgUrl(d), [d]); return <img src={u} alt={alt} draggable="false" />; };
const TABS = [['gambar', 'Gambar'], ['latar', 'Latar'], ['hiasan', 'Hiasan'], ['bentuk', 'Bentuk']];
const SRC = [['char', 'Karakter'], ['glyph', 'Simbol'], ['asli', 'Icon asli'], ['foto', 'Foto']];
const start = a => ({ src: 'glyph', glyph: guess(a), char: 'bubble', bg: 'pinus', color: '#2E9E6B', top: 'santa', snow: true, shape: 'hp', zoom: 1, pos: [0, 0], img: null });

const Tile = ({ on, onClick, label, children }) => <button className={'tile' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { sfx('pick'); onClick(); }}>{children}<span>{label}</span></button>;

export default function App() {
  const [apps, setApps] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [side, setSide] = useState('app');
  const [app, setApp] = useState(null);
  const [d, setD] = useState(null);
  const [name, setName] = useState('');
  const [tab, setTab] = useState('gambar');
  const [mode, setMode] = useState(storage.get('mode', 'widget'));
  const [can, setCan] = useState({ widget: true, shortcut: true });
  const [hist, setHist] = useState(storage.get('hist', []));
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [help, setHelp] = useState(false);
  const [snd, setSnd] = useState(sound);
  const file = useRef(), drag = useRef(), timer = useRef(), pend = useRef(null), req = useRef(0);

  const say = (text, home) => { clearTimeout(timer.current); setToast({ text, home }); timer.current = setTimeout(() => setToast(null), home ? 7000 : 3200); };
  const load = () => { setErr(''); setApps(null); bridge.listApps().then(l => setApps([...l].sort((a, b) => a.label.localeCompare(b.label)))).catch(() => setErr('Daftar app gagal dibaca')); };

  useEffect(() => {
    load();
    bridge.support().then(s => { setCan(s); setMode(m => s[m] ? m : s.widget ? 'widget' : 'shortcut'); }).catch(() => {});
    native.toast = say;
    bridge.onPinned(({ key }) => {
      const p = pend.current;
      if (!p || (p.key && p.key !== key)) return;
      pend.current = null;
      setHist(h => { const n = [p.item, ...h].slice(0, 30); storage.set('hist', n); return n; });
      sfx('done'); say(`${p.item.name} udah kepasang`, true);
    });
  }, []);
  useEffect(() => native.onBack(() => { if (help) { setHelp(false); return true; } if (app) { setApp(null); return true; } return false; }), [help, app]);

  const open = (a, design, nm) => { req.current++; sfx('tap'); setApp(a); setD(design || start(a)); setName(nm || a.label); setTab('gambar'); };
  const set = p => setD(x => ({ ...x, ...p }));
  const source = async s => {
    if (s === 'foto') { file.current.click(); return; }
    const n = ++req.current;
    if (s !== 'asli') { set({ src: s }); return; }
    try { const img = await bridge.appIcon(app); if (n === req.current) set({ src: 'asli', img, zoom: 1, pos: [0, 0] }); } catch { say('Icon aslinya gak kebaca'); }
  };
  const pickFile = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const n = ++req.current;
    try { const img = await photo(f); if (n === req.current) set({ src: 'foto', img, zoom: 1, pos: [0, 0] }); } catch { say('Gambar itu gak bisa dibuka, coba yang lain'); }
  };
  const pin = async () => {
    if (busy) return;
    setBusy(true); sfx('tap');
    try {
      const adaptive = mode === 'shortcut' && d.shape === 'hp';
      const image = await toPng(d, { square: adaptive });
      const item = { at: Date.now(), id: app.id, label: app.label, name: name.trim() || app.label, d: d.src === 'char' || d.src === 'glyph' ? { ...d, img: null } : d };
      pend.current = { item };
      const r = await bridge.pin({ id: app.id, label: item.name, image, mode, adaptive });
      if (pend.current) pend.current.key = r.key;
    } catch (e) { pend.current = null; say(e.message || 'Gagal masang'); }
    setBusy(false);
  };
  const move = e => {
    if (!drag.current) return;
    const [x, y, px, py, k] = drag.current, lim = v => Math.max(-450, Math.min(450, v));
    set({ pos: [lim(px + (e.clientX - x) * k), lim(py + (e.clientY - y) * k)] });
  };

  const shown = apps?.filter(a => a.label.toLowerCase().includes(q.trim().toLowerCase()));
  const v = (p) => <Icon d={{ ...d, ...p }} />;

  return <div className={'shell' + (app ? ' editing' : '')}>
    <aside>
      <header><h1>Ikonin</h1>
        <button className="round" aria-label={snd ? 'Matiin suara' : 'Nyalain suara'} onClick={() => { sound = !snd; setSnd(sound); storage.set('sound', sound); sfx('tap'); }}><svg className="g" viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4z" />{snd ? <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /> : <path d="m16 9 6 6m0-6-6 6" />}</svg></button>
        <button className="round" aria-label="Cara pakai" onClick={() => { sfx('tap'); setHelp(true); }}>?</button></header>
      <div className="seg dark">{[['app', 'App'], ['hist', 'Riwayat']].map(([k, t]) => <button key={k} className={side === k ? 'on' : ''} onClick={() => { sfx('tap'); setSide(k); }}>{t}</button>)}</div>
      {side === 'app' ? <>
        <input className="search" type="search" placeholder="Cari app" aria-label="Cari app" value={q} onChange={e => setQ(e.target.value)} />
        <div className="list">
          {err && <div className="empty">{err}<button onClick={load}>Coba lagi</button></div>}
          {!apps && !err && <div className="empty">Lagi baca app di perangkat...</div>}
          {shown?.map(a => <button key={a.id} className={'row' + (app?.id === a.id ? ' on' : '')} onClick={() => open(a)}><img src={a.icon} alt="" loading="lazy" />{a.label}</button>)}
          {shown?.length === 0 && <div className="empty">Gak ada app namanya "{q}"</div>}
        </div></> :
        <div className="list">
          {hist.map(h => <div key={h.at} className="hrow"><button className="row" onClick={() => open({ id: h.id, label: h.label }, h.d, h.name)}><Icon d={h.d} /><span>{h.name}<small>{h.label}</small></span></button>
            <button className="x" aria-label={'Hapus ' + h.name + ' dari riwayat'} onClick={() => { sfx('tap'); const n = hist.filter(x => x.at !== h.at); setHist(n); storage.set('hist', n); }}>×</button></div>)}
          {!hist.length && <div className="empty">Icon yang udah lu pasang nanti muncul di sini, bisa diedit lagi</div>}
        </div>}
    </aside>

    <main>{!app ? <div className="intro"><div className="trio">{['rusa', 'bubble', 'salju'].map((c, i) => <Icon key={c} d={{ src: 'char', char: c, bg: ['pinus', 'merah', 'malam'][i], shape: 'hp', snow: true, top: 'none' }} />)}</div><h2>Pilih app dulu</h2><p>Terus rancang icon barunya di sini</p></div> : <>
      <section className="stage">
        <button className="back" onClick={() => { sfx('tap'); setApp(null); }}>‹ Kembali</button>
        <div className="home">
          <div className="big" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = [e.clientX, e.clientY, ...d.pos, 1024 / e.currentTarget.offsetWidth]; }} onPointerMove={move} onPointerUp={() => drag.current = null} onPointerCancel={() => drag.current = null}><Icon d={d} alt="Preview icon" /></div>
          <div className="cap">{name || app.label}</div>
        </div>
        <label className="zoom"><span>Ukuran</span><input type="range" min=".5" max="1.8" step=".02" value={d.zoom} onChange={e => set({ zoom: +e.target.value })} /></label>
        <label className="name"><span>Nama</span><input value={name} maxLength={30} onChange={e => setName(e.target.value)} /></label>
        <div className="seg">{[['widget', 'Widget'], ['shortcut', 'Shortcut']].map(([k, t]) => <button key={k} disabled={!can[k]} className={mode === k ? 'on' : ''} onClick={() => { sfx('tap'); setMode(k); storage.set('mode', k); }}>{t}</button>)}</div>
        <p className="note">{!can.widget && !can.shortcut ? 'Home screen di perangkat ini gak ngizinin app nambahin icon' : mode === 'widget' ? 'Bersih, gak ada logo kecil di pojok' : 'Kayak icon biasa, tapi bisa ada logo kecil Ikonin di pojok'}</p>
        <button className="go" disabled={busy || (!can.widget && !can.shortcut)} onClick={pin}>{busy ? 'Bentar...' : 'Pasang di home'}</button>
      </section>
      <section className="tools">
        <nav>{TABS.map(([k, t]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { sfx('tap'); setTab(k); }}>{t}</button>)}</nav>
        <div className="panel">
          {tab === 'gambar' && <>
            <div className="chips">{SRC.map(([k, t]) => <button key={k} className={d.src === k ? 'on' : ''} onClick={() => { sfx('pick'); source(k); }}>{t}</button>)}</div>
            {d.src === 'char' && <div className="grid">{Object.entries(CHARS).map(([k, [t]]) => <Tile key={k} on={d.char === k} label={t} onClick={() => set({ char: k })}>{v({ char: k, zoom: 1, pos: [0, 0] })}</Tile>)}</div>}
            {d.src === 'glyph' && <div className="grid small">{Object.keys(GLYPHS).map(k => <button key={k} className={'tile sym' + (d.glyph === k ? ' on' : '')} aria-label={k} aria-pressed={d.glyph === k} onClick={() => { sfx('pick'); set({ glyph: k }); }}><G n={k} /></button>)}</div>}
            {d.src === 'asli' && <p className="tip">Icon asli app ini dipakai, tinggal kasih topi atau salju di tab Hiasan</p>}
            {d.src === 'foto' && <p className="tip">Geser preview buat ngatur posisi foto. Pencet Foto lagi buat ganti gambar</p>}
          </>}
          {tab === 'latar' && <><div className="grid small">{BGS.map(b => <button key={b.id} className={'swatch' + (d.bg === b.id ? ' on' : '')} aria-label={'Latar ' + b.id} aria-pressed={d.bg === b.id} style={{ background: `linear-gradient(${b.a},${b.b})` }} onClick={() => { sfx('pick'); set({ bg: b.id }); }} />)}</div>
            <label className="custom"><input type="color" value={d.color} onInput={e => set({ bg: 'custom', color: e.target.value })} />Warna sendiri</label></>}
          {tab === 'hiasan' && <><button className={'switch' + (d.snow ? ' on' : '')} role="switch" aria-checked={d.snow} onClick={() => { sfx('pick'); set({ snow: !d.snow }); }}>Salju<i /></button>
            <div className="grid">{Object.entries(TOPS).filter(([k]) => d.src !== 'char' || ['none', 'lampu', 'holly'].includes(k)).map(([k, [t]]) => <Tile key={k} on={d.top === k} label={t} onClick={() => set({ top: k })}>{v({ top: k })}</Tile>)}</div></>}
          {tab === 'bentuk' && <div className="grid">{Object.entries(SHAPES).map(([k, [t]]) => <Tile key={k} on={d.shape === k} label={t} onClick={() => set({ shape: k })}>{v({ shape: k })}</Tile>)}</div>}
        </div>
      </section></>}
      <input ref={file} type="file" accept="image/*" hidden onChange={pickFile} />
    </main>

    {toast && <div className="toast" role="status">{toast.text}{toast.home && <button onClick={() => { setToast(null); bridge.goHome(); }}>Lihat</button>}</div>}
    {help && <div className="veil" onClick={() => setHelp(false)}><div className="sheet" role="dialog" aria-label="Cara pakai" onClick={e => e.stopPropagation()}><h2>Cara pakai</h2>
      <p>Pilih app, rancang iconnya, pencet Pasang di home, terus pencet Tambah di kotak yang muncul.</p>
      <p>Icon lama gak ilang sendiri karena Android gak ngizinin app lain ngubah icon asli. Tahan icon lama di home terus pilih Hapus (bukan Copot pemasangan). Appnya tetep ada di laci aplikasi.</p>
      <p>Kalau gak ada yang muncul, cek pengaturan layar depan: Kunci tata letak harus mati.</p>
      <button className="go" onClick={() => { sfx('tap'); setHelp(false); }}>Oke paham</button></div></div>}
  </div>;
}
