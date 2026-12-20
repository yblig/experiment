import '@fontsource/sora/600.css';
import '@fontsource/sora/800.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './theme.css';
import { createRoot } from 'react-dom/client';
import { storage } from './lib/storage.js';
import { native } from './lib/native.js';
import { audio } from './lib/audio.js';
import App from './App.jsx';
import { useApp } from './store.js';

(async () => {
  await storage.init();
  await native.init();
  native.toast = msg => useApp.getState().say(msg === 'Press back again to exit' ? 'Tekan back sekali lagi buat keluar' : msg);
  const names = ['tap', 'select', 'confirm', 'back', 'tick', 'go', 'recstop', 'error', 'whoosh', 'win', 'notify'];
  audio.load(Object.fromEntries(names.map(n => [n, `audio/${n}.wav`]))).catch(() => {});
  createRoot(document.getElementById('app')).render(<App />);
  requestAnimationFrame(() => native.hideSplash());
})();
