import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './theme.css';
import { storage } from './lib/storage.js';
import { native } from './lib/native.js';
import { audio } from './lib/audio.js';

const SFX = ['ui_tap', 'ui_back', 'ui_open', 'confirm', 'toggle', 'star', 'crown', 'fail', 'win', 'count', 'go', 'combo', 'like', 'upload', 'error'];

async function boot() {
  await storage.init();
  await native.init();
  native.onPause(() => window.dispatchEvent(new Event('nt-pause')));
  const { useApp } = await import('./store.js');
  const { default: App } = await import('./App.jsx');
  await useApp.getState().loadLibrary().catch(() => {});
  window.__nt = useApp;
  const { setPianoMode, loadPianoSamples } = await import('./core/piano.js');
  setPianoMode(useApp.getState().settings.pianoSound || 'real');
  setTimeout(() => loadPianoSamples(), 400);
  audio.load(Object.fromEntries([...SFX.map(k => [k, `audio/${k}.wav`]), ['music_menu', 'audio/music_menu.ogg']]))
    .then(() => {
      const start = () => { if (!useApp.getState().stack.length) audio.playMusic('music_menu'); window.removeEventListener('pointerdown', start, true); };
      window.addEventListener('pointerdown', start, true);
    });
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    if (native.isNative) { await StatusBar.setStyle({ style: Style.Dark }); await StatusBar.setBackgroundColor?.({ color: '#0b0920' }); }
  } catch { /* web */ }
  // Web: offline support + installable app (not inside the Android APK).
  if (!native.isNative && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installPrompt = e; });
  const root = document.getElementById('app'); root.innerHTML = '';
  createRoot(root).render(<App />);
  setTimeout(() => native.hideSplash(), 150);
}
boot();
