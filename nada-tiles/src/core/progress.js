// Player progression: XP & level, daily streak, daily challenge, stats,
// play history, achievements and favourites. Everything lives in storage.
import { storage } from '../lib/storage.js';

export const ACHIEVEMENTS = [
  { id: 'first_play', icon: '🎹', name: 'Ketukan Pertama', desc: 'Selesaikan lagu pertamamu' },
  { id: 'three_stars', icon: '⭐', name: 'Bintang Tiga', desc: 'Dapatkan 3 bintang di sebuah lagu' },
  { id: 'full_combo', icon: '💎', name: 'Sempurna!', desc: 'Selesaikan lagu tanpa meleset (Full Combo)' },
  { id: 'combo_100', icon: '🔥', name: 'Combo 100', desc: 'Capai combo 100' },
  { id: 'crowns', icon: '👑', name: 'Raja Tiles', desc: 'Dapatkan 3 mahkota' },
  { id: 'hard', icon: '💪', name: 'Pemberani', desc: 'Selesaikan lagu kesulitan 4 ke atas' },
  { id: 'tiles_1000', icon: '🧱', name: 'Seribu Tile', desc: 'Ketuk total 1.000 tile' },
  { id: 'creator', icon: '🎛️', name: 'Kreator', desc: 'Buat lagu pertamamu di Studio' },
  { id: 'publisher', icon: '🌍', name: 'Go Public', desc: 'Publish lagu ke Market' },
  { id: 'collector', icon: '📦', name: 'Kolektor', desc: 'Unduh 3 lagu dari Market' },
  { id: 'streak_3', icon: '📅', name: 'Rajin', desc: 'Main 3 hari berturut-turut' },
  { id: 'streak_7', icon: '🗓️', name: 'Seminggu Penuh', desc: 'Main 7 hari berturut-turut' },
  { id: 'daily', icon: '🎯', name: 'Penantang Harian', desc: 'Selesaikan Tantangan Harian' },
  { id: 'night_owl', icon: '🦉', name: 'Burung Hantu', desc: 'Main lewat jam 11 malam' },
  { id: 'fever', icon: '🌈', name: 'Demam Nada', desc: 'Masuk mode FEVER' }
];

const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

const BLANK = { xp: 0, plays: 0, completes: 0, tiles: 0, perfects: 0, playSeconds: 0, fullCombos: 0, bestCombo: 0, created: 0, published: 0, downloads: 0,
  streak: { last: '', count: 0, best: 0 }, history: [], achievements: {}, dailyDone: '' };

export function getProfile() { return { ...BLANK, ...storage.get('profile', {}) }; }
function save(p) { storage.set('profile', p); }

export const xpForLevel = (L) => 50 * L * (L + 1);           // total XP needed to reach level L+1
export function levelInfo(xp) {
  let L = 0; while (xp >= xpForLevel(L + 1) - 0) L++;
  const base = L === 0 ? 0 : xpForLevel(L), next = xpForLevel(L + 1);
  return { level: L + 1, into: xp - base, need: next - base, pct: (xp - base) / (next - base) };
}

function unlock(p, id, out) {
  if (p.achievements[id]) return;
  p.achievements[id] = Date.now();
  out.push(ACHIEVEMENTS.find(a => a.id === id));
}

function touchStreak(p) {
  const t = today();
  if (p.streak.last === t) return;
  p.streak.count = p.streak.last && dayDiff(p.streak.last, t) === 1 ? p.streak.count + 1 : 1;
  p.streak.last = t;
  p.streak.best = Math.max(p.streak.best, p.streak.count);
}

// Daily challenge: one song per day, the same for everyone with the same library.
export function dailySong(songs) {
  if (!songs.length) return null;
  const t = today(); let h = 0;
  for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return songs[h % songs.length];
}
export const dailyDoneToday = () => getProfile().dailyDone === today();

export function recordPlay(song, r, { daily = false } = {}) {
  const p = getProfile();
  const before = levelInfo(p.xp).level;
  const got = [];
  p.plays++;
  p.tiles += r.hit; p.perfects += r.perfect;
  p.playSeconds += Math.round(r.played || 0);
  p.bestCombo = Math.max(p.bestCombo, r.maxCombo);
  let xp = Math.round(r.score * 0.5 + r.stars * 15 + r.crowns * 25 + (r.fullCombo ? 40 : 0));
  if (r.rate && r.rate < 1) xp = Math.round(xp * 0.5);
  const isDaily = daily && r.completed && r.stars >= 1 && p.dailyDone !== today();
  if (isDaily) { xp *= 2; p.dailyDone = today(); unlock(p, 'daily', got); }
  // first play of the day: login bonus
  let bonus = 0;
  if (p.lastBonus !== today()) { bonus = 25; p.lastBonus = today(); }
  xp += bonus;
  p.xp += Math.max(1, xp);
  touchStreak(p);
  if (r.completed) p.completes++;
  if (r.fullCombo) p.fullCombos++;
  p.history = [{ id: song.id, title: song.title, theme: song.theme, score: r.score, stars: r.stars, crowns: r.crowns, fc: !!r.fullCombo, at: Date.now() }, ...p.history].slice(0, 25);
  if (r.completed) unlock(p, 'first_play', got);
  if (r.stars >= 3) unlock(p, 'three_stars', got);
  if (r.fullCombo) unlock(p, 'full_combo', got);
  if (r.maxCombo >= 100) unlock(p, 'combo_100', got);
  if (r.crowns >= 3) unlock(p, 'crowns', got);
  if (r.completed && (song.difficulty || 0) >= 4) unlock(p, 'hard', got);
  if (p.tiles >= 1000) unlock(p, 'tiles_1000', got);
  if (p.streak.count >= 3) unlock(p, 'streak_3', got);
  if (p.streak.count >= 7) unlock(p, 'streak_7', got);
  if (new Date().getHours() >= 23 || new Date().getHours() < 4) unlock(p, 'night_owl', got);
  if (r.maxCombo >= 30) unlock(p, 'fever', got);
  save(p);
  const after = levelInfo(p.xp).level;
  return { xp: Math.max(1, xp), bonus, daily: isDaily, levelUp: after > before ? after : 0, achievements: got };
}

export function bump(kind) {
  const p = getProfile(); const got = [];
  p[kind] = (p[kind] || 0) + 1;
  if (kind === 'created') unlock(p, 'creator', got);
  if (kind === 'published') unlock(p, 'publisher', got);
  if (kind === 'downloads' && p.downloads >= 3) unlock(p, 'collector', got);
  save(p);
  return got;
}

export function getFavs() { return storage.get('favs', {}); }
export function toggleFav(id) { const f = { ...getFavs() }; if (f[id]) delete f[id]; else f[id] = Date.now(); storage.set('favs', f); return !!f[id]; }
