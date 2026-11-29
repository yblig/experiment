import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home as HomeIcon, Store, Settings as SettingsIcon, Plus, Library } from 'lucide-react';
import { useApp } from './store.js';
import Home from './screens/Home.jsx';
import Studio, { CreateSheet } from './screens/Studio.jsx';
import Market, { MarketSheet, PublishSheet } from './screens/Market.jsx';
import Settings, { CalibrateSheet } from './screens/Settings.jsx';
import SongSheet from './screens/SongSheet.jsx';
import Play from './screens/Play.jsx';
import Editor from './screens/Editor.jsx';
import Onboarding from './screens/Onboarding.jsx';
import ProfileSheet from './screens/Profile.jsx';
import { Sheet, Toast, BgNotes } from './components/ui.jsx';
import { market } from './core/api.js';
import { native } from './lib/native.js';

const TABS = [
  { id: 'home', label: 'Lagu', icon: HomeIcon },
  { id: 'studio', label: 'Studio', icon: Library },
  { id: 'plus' },
  { id: 'market', label: 'Market', icon: Store },
  { id: 'settings', label: 'Atur', icon: SettingsIcon }
];

export default function App() {
  const { tab, setTab, stack, sheet, closeSheet, openSheet, settings } = useApp();
  const top = stack[stack.length - 1];
  const [onboard, setOnboard] = useState(!settings.onboarded);
  const replay = useApp(s => s.onboard);

  useEffect(() => {
    native.toast = (m) => useApp.getState().showToast(m === 'Press back again to exit' ? 'Tekan kembali sekali lagi untuk keluar' : m);
    const off = native.onBack(() => { if (useApp.getState().tab !== 'home') { useApp.getState().setTab('home'); return true; } return false; });
    // Deep link from a shared web link: #lagu=<id>
    const m = /lagu=([a-f0-9]{12})/.exec(location.hash);
    if (m) market.list().then(list => { const s = list.find(x => x.id === m[1]); if (s) { setTab('market'); openSheet({ type: 'market', meta: s }); } }).catch(() => {});
    return off;
  }, []);

  const Screen = { home: Home, studio: Studio, market: Market, settings: Settings }[tab];
  return (
    <div className="app">
      <BgNotes />
      <AnimatePresence mode="wait">
        <motion.div key={tab} style={{ position: 'absolute', inset: 0 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
          <Screen />
        </motion.div>
      </AnimatePresence>

      <nav className="tabbar">
        {TABS.map(t => t.id === 'plus' ? (
          <button key="plus" className="tab" onClick={() => openSheet({ type: 'create', mode: 'audio' })} aria-label="Buat lagu">
            <motion.span className="tab-plus" whileTap={{ scale: 0.88, rotate: 90 }}><Plus size={30} strokeWidth={3} /></motion.span>
          </button>
        ) : (
          <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
            {tab === t.id && <motion.span layoutId="pill" className="pill" transition={{ type: 'spring', damping: 22, stiffness: 320 }} />}
            <t.icon size={22} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <Sheet open={!!sheet} onClose={closeSheet}>
        {sheet?.type === 'song' && <SongSheet id={sheet.id} />}
        {sheet?.type === 'create' && <CreateSheet key={sheet.mode} mode={sheet.mode} />}
        {sheet?.type === 'market' && <MarketSheet meta={sheet.meta} />}
        {sheet?.type === 'publish' && <PublishSheet id={sheet.id} />}
        {sheet?.type === 'calibrate' && <CalibrateSheet />}
        {sheet?.type === 'profile' && <ProfileSheet />}
      </Sheet>

      <AnimatePresence>
        {stack.map((s, i) => s.screen === 'editor'
          ? <Editor key={'e' + i + s.songId} {...s} />
          : <Play key={'p' + i + s.songId} {...s} />)}
      </AnimatePresence>
      <AnimatePresence>{(onboard || replay) && <Onboarding onDone={() => { setOnboard(false); useApp.setState({ onboard: false }); }} />}</AnimatePresence>
      <Toast />
    </div>
  );
}
