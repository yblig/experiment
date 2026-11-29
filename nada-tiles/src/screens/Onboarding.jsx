import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../store.js';
import { Btn, Logo } from '../components/ui.jsx';
import { audio } from '../lib/audio.js';

function TilesDemo() {
  return (
    <div style={{ width: 180, height: 240, borderRadius: 26, overflow: 'hidden', position: 'relative', background: 'linear-gradient(160deg,#ffb347,#ff5e62,#7a1f5c)', boxShadow: '0 20px 50px rgba(255,94,98,.35)', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)' }}>
      {[0, 1, 2, 3].map(l => (
        <div key={l} style={{ position: 'relative', borderLeft: l ? '1px solid rgba(255,255,255,.3)' : 0 }}>
          <motion.div style={{ position: 'absolute', left: 3, right: 3, height: 54, borderRadius: 8, background: '#0b0920', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.2)' }}
            initial={{ y: -60 }} animate={{ y: 260 }} transition={{ duration: 1.6, repeat: Infinity, delay: [0, 0.8, 0.4, 1.2][l], ease: 'linear' }} />
        </div>
      ))}
      <motion.div style={{ position: 'absolute', bottom: 40, left: 52, fontSize: 34 }} animate={{ scale: [1, 0.85, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>👆</motion.div>
    </div>
  );
}

const SLIDES = [
  { title: 'Ketuk tile hitam!', text: 'Ikuti irama lagu. Ketuk tile saat menyentuh bawah, tahan tile panjang, jangan sampai ada yang lolos.', art: <TilesDemo /> },
  { title: 'Bikin lagumu sendiri', text: 'Upload MP3 dari HP. Auto Tiling menyusun not otomatis — atau atur sendiri di Studio, bahkan rekam ketukanmu.', art: <div style={{ fontSize: 110 }}>🎛️</div> },
  { title: 'Pamer di Market', text: 'Publish karyamu. Semua orang bisa memainkan, menyukai, dan mengunduh lagu buatanmu.', art: <div style={{ fontSize: 110 }}>🌍</div> }
];

export default function Onboarding({ onDone }) {
  const app = useApp();
  const [i, setI] = useState(0);
  const [name, setName] = useState(app.settings.name || '');
  const last = i === SLIDES.length;
  const next = () => {
    audio.play('ui_tap');
    if (!last) { setI(i + 1); return; }
    app.updateSettings({ onboarded: true, name: name.trim() });
    audio.play('confirm');
    onDone();
  };
  return (
    <motion.div className="overlay" style={{ background: 'linear-gradient(180deg,#160f3d,#0b0920)', zIndex: 80, justifyContent: 'space-between' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.05 }}>
      <div className="row" style={{ width: '100%' }}><Logo size={34} /><b className="display grow" style={{ fontSize: 20 }}>Nada Tiles</b>{!last && <button className="muted" style={{ fontWeight: 800 }} onClick={() => setI(SLIDES.length)}>Lewati</button>}</div>
      <AnimatePresence mode="wait">
        <motion.div key={i} className="center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
          {last ? (
            <>
              <div style={{ fontSize: 100 }}>🎹</div>
              <h2 style={{ fontSize: 30, margin: '16px 0 8px' }}>Siapa namamu?</h2>
              <p className="muted" style={{ fontWeight: 700, maxWidth: 300 }}>Dipakai sebagai nama kreator di Market.</p>
              <input className="input center" style={{ maxWidth: 300, marginTop: 14 }} value={name} maxLength={32} placeholder="Nama kamu" onChange={e => setName(e.target.value)} />
            </>
          ) : (
            <>
              {SLIDES[i].art}
              <h2 style={{ fontSize: 30, margin: '26px 0 8px' }}>{SLIDES[i].title}</h2>
              <p className="muted" style={{ fontWeight: 700, maxWidth: 320, lineHeight: 1.5 }}>{SLIDES[i].text}</p>
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <div style={{ width: '100%', maxWidth: 360 }}>
        <div className="row" style={{ justifyContent: 'center', gap: 6, marginBottom: 18 }}>
          {[0, 1, 2, 3].map(k => <motion.span key={k} animate={{ width: k === i ? 26 : 8, opacity: k === i ? 1 : 0.35 }} style={{ height: 8, borderRadius: 4, background: '#fff', display: 'block' }} />)}
        </div>
        <Btn block onClick={next} sound={null}>{last ? 'Mulai main 🎉' : <>Lanjut <ArrowRight size={18} /></>}</Btn>
      </div>
    </motion.div>
  );
}
