import { create } from 'zustand';
import { audio } from './lib/audio.js';
import { haptics } from './lib/haptics.js';

export const useApp = create((set, get) => ({
  tab: 'home',            // home | workshop | settings
  route: null,            // { name: 'process' | 'studio', ... } shown over the tabs
  toast: null,
  setTab: tab => { sfx('select'); set({ tab, route: null }); },
  open: route => { sfx('whoosh'); set({ route }); },
  close: () => { sfx('back'); set({ route: null }); },
  say: (msg, kind = 'info') => {
    if (kind === 'error') { sfx('error'); haptics.error(); }
    const id = Math.random();
    set({ toast: { msg, id } });
    setTimeout(() => { if (get().toast?.id === id) set({ toast: null }); }, 2600);
  }
}));

export function sfx(name, opts) {
  try { audio.play(name, opts); } catch { /* not loaded yet */ }
}
export function tap() { sfx('tap'); haptics.tap(); }

export const CHAR_COLORS = ['#ff5d8f', '#4dd6ff', '#ffc23d', '#8b7bff', '#3ddc97', '#ff9f43', '#f368e0', '#a0e85b', '#ff6b6b', '#5f8bff'];

export const fmt = t => {
  if (!isFinite(t)) t = 0;
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};
