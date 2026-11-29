// App state: navigation, library, settings. Songs live in IndexedDB; small
// things (settings, best scores, likes) in storage.
import { create } from 'zustand';
import { storage } from './lib/storage.js';
import { audio } from './lib/audio.js';
import { haptics } from './lib/haptics.js';
import { db } from './core/db.js';
import { exampleSongs } from './core/examples.js';
import { getFavs, toggleFav as tf } from './core/progress.js';
import { setPianoMode, loadPianoSamples } from './core/piano.js';

let lastPush = 0, lastPop = 0;
const DEFAULTS = { name: '', speed: 1, noFail: false, latency: 0, hitSound: false, onboarded: false,
  rate: 1, mirror: false, random: false, hidden: false, lives: 1, skin: 'classic', hitSoundType: 'tick', bgDim: 0, showTiming: true, sort: 'recent', metronome: false, endless: false, focus: false, autoStart: false, avatar: '😎', pianoSound: 'real' };

export const useApp = create((set, get) => ({
  tab: 'home',
  stack: [],              // [{ screen: 'play'|'editor', ...props }]
  sheet: null,            // { type, ...props }
  toast: null,
  songs: exampleSongs(),
  userSongs: [],
  settings: { ...DEFAULTS, ...storage.get('settings', {}) },
  liked: storage.get('liked', {}),
  favs: getFavs(),
  profileVer: 0,
  onboard: false,
  marketCache: null,

  setTab(tab) { if (tab !== get().tab) { audio.play('ui_tap'); haptics.tap(); } set({ tab }); },
  push(entry) {
    // Ignore double taps: never stack the same screen twice or push twice within 800 ms.
    const now = Date.now(), top = get().stack[get().stack.length - 1];
    if (now - lastPush < 800 || (top && top.screen === entry.screen && top.songId === entry.songId)) return;
    lastPush = now;
    audio.play('ui_open'); set(s => ({ stack: [...s.stack, entry], sheet: null }));
  },
  pop() { if (Date.now() - lastPop < 350) return; lastPop = Date.now(); audio.play('ui_back'); set(s => ({ stack: s.stack.slice(0, -1) })); },
  openSheet(sheet) { audio.play('ui_open'); haptics.tap(); set({ sheet }); },
  closeSheet() { if (get().sheet) audio.play('ui_back'); set({ sheet: null }); },
  showToast(text, kind = 'info') {
    const id = Date.now();
    set({ toast: { text, kind, id } });
    setTimeout(() => { if (get().toast?.id === id) set({ toast: null }); }, 2600);
  },
  updateSettings(p) {
    const settings = { ...get().settings, ...p };
    if (p.pianoSound) setPianoMode(p.pianoSound);
    storage.set('settings', settings);
    set({ settings });
  },
  toggleFav(id) { const on = tf(id); set({ favs: getFavs() }); return on; },
  refreshProfile() { set(s => ({ profileVer: s.profileVer + 1 })); },
  celebrate(list = []) {
    // Show unlocked achievements one after another.
    list.filter(Boolean).forEach((a, i) => setTimeout(() => { audio.play('crown'); get().showToast(`🏆 ${a.icon} ${a.name} terbuka!`, 'success'); }, 600 + i * 2800));
    if (list.length) get().refreshProfile();
  },
  toggleLike(id) {
    const liked = { ...get().liked };
    if (liked[id]) delete liked[id]; else liked[id] = 1;
    storage.set('liked', liked);
    set({ liked });
    return !!liked[id];
  },

  async loadLibrary() {
    const all = await db.allSongs();
    all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    set({ userSongs: all });
  },
  async saveSong(song, audioBuf) {
    const s = { ...song, updatedAt: Date.now(), createdAt: song.createdAt || Date.now() };
    if (audioBuf) { await db.putAudio(s.id, audioBuf); s.hasAudio = true; decoded.delete(s.id); }
    await db.putSong(s);
    await get().loadLibrary();
    return s;
  },
  async deleteSong(id) {
    await db.delSong(id); await db.delAudio(id).catch(() => {});
    decoded.delete(id);
    storage.remove('best:' + id);
    await get().loadLibrary();
  },
  allSongs() { return [...get().userSongs, ...get().songs]; },
  findSong(id) { return get().userSongs.find(s => s.id === id) || get().songs.find(s => s.id === id); }
}));

// Decoded AudioBuffers, cached in memory for instant replays.
const decoded = new Map();
export async function loadSongAudio(song) {
  if (song.mode === 'piano' && !song.audioUrl && !song.hasAudio) return null;
  if (decoded.has(song.id)) return decoded.get(song.id);
  let buf;
  if (song.audioUrl) buf = await (await fetch(song.audioUrl)).arrayBuffer();
  else buf = await db.getAudio(song.id);
  if (!buf) throw new Error('File audio tidak ditemukan');
  const ab = await audio.ctx.decodeAudioData(buf.slice(0));
  decoded.set(song.id, ab);
  return ab;
}
export async function rawSongAudio(song) {
  if (song.audioUrl) return await (await fetch(song.audioUrl)).arrayBuffer();
  return await db.getAudio(song.id);
}

export function getBest(id) { return storage.get('best:' + id, null); }
export function saveBest(id, r) {
  const prev = getBest(id);
  const better = !prev || r.score > prev.score;
  const merged = {
    score: Math.max(prev?.score || 0, r.score),
    stars: Math.max(prev?.stars || 0, r.stars),
    crowns: Math.max(prev?.crowns || 0, r.crowns),
    accuracy: Math.max(prev?.accuracy || 0, r.accuracy),
    plays: (prev?.plays || 0) + 1
  };
  storage.set('best:' + id, merged);
  return better && (prev?.score || 0) > 0;
}
export const newId = (p = 'my') => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
