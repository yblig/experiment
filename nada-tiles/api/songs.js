// GET /api/songs  → public marketplace listing with like/play/download counts.
import { json, err, options, listAll } from './_lib.js';

export const OPTIONS = options;

export async function GET(request) {
  const device = (new URL(request.url).searchParams.get('device') || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 40);
  try {
    const [songBlobs, statBlobs, commentBlobs] = await Promise.all([listAll('songs/'), listAll('stats/'), listAll('comments/')]);
    const ccount = {};
    for (const b of commentBlobs) { const id = b.pathname.split('/')[1]; ccount[id] = (ccount[id] || 0) + 1; }
    const metas = songBlobs.filter(b => b.pathname.endsWith('/meta.json'));
    const counts = {}, mine = new Set();
    for (const b of statBlobs) {
      const [, type, id, dev] = b.pathname.split('/');
      const c = counts[id] || (counts[id] = { like: 0, play: 0, download: 0, report: 0 });
      if (type in c) c[type]++;
      if (type === 'play' && Date.now() - new Date(b.uploadedAt).getTime() < 7 * 864e5) c.week = (c.week || 0) + 1;
      if (type === 'like' && device && dev === device) mine.add(id);
    }
    const songs = (await Promise.all(metas.map(async b => {
      try { const r = await fetch(b.url); if (!r.ok) return null; return await r.json(); } catch { return null; }
    }))).filter(Boolean).map(m => ({ ...m, likes: counts[m.id]?.like || 0, plays: counts[m.id]?.play || 0, downloads: counts[m.id]?.download || 0, week: counts[m.id]?.week || 0, comments: ccount[m.id] || 0, mineLiked: mine.has(m.id) }));
    // Songs reported by 3+ different players are hidden until reviewed.
    const visible = songs.filter(m => (counts[m.id]?.report || 0) < 3);
    visible.sort((a, b) => b.createdAt - a.createdAt);
    return json({ songs: visible, total: visible.length }, 200, { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=60' });
  } catch (e) {
    return err('Server error: ' + e.message, 500);
  }
}
