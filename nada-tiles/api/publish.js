// POST /api/publish
//   { action: 'start', key, song: {...chart}, meta: {...} }  → stores chart, returns { id }
//   { action: 'finish', key, id, chunks }                     → writes meta.json (song becomes public)
import { put } from '@vercel/blob';
import { json, err, options, idFromKey, owns, clean, listAll } from './_lib.js';

export const OPTIONS = options;
const THEMES = ['sunset', 'neon', 'ocean', 'galaxy', 'candy', 'forest', 'sakura', 'cyber'];
const GENRES = ['pop', 'dangdut', 'rock', 'edm', 'klasik', 'anime', 'game', 'lainnya'];

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return err('Invalid JSON'); }
  const { action, key } = body || {};
  if (typeof key !== 'string' || key.length < 32 || key.length > 128) return err('Missing key');
  const id = idFromKey(key);

  if (action === 'start') {
    const s = body.song || {};
    if (!Array.isArray(s.notes) || s.notes.length < 4) return err('Lagu butuh minimal 4 not');
    if (s.notes.length > 20000) return err('Terlalu banyak not');
    const notes = s.notes.map(n => {
      const o = { t: +(+n.t).toFixed(3), l: Math.max(0, Math.min(3, n.l | 0)) };
      if (n.d > 0) o.d = +Math.min(+n.d, 30).toFixed(3);
      if (n.p != null) o.p = Array.isArray(n.p) ? n.p.slice(0, 4).map(x => x | 0) : n.p | 0;
      return o;
    }).filter(n => Number.isFinite(n.t) && n.t >= 0);
    const chart = {
      version: 1, notes,
      acc: Array.isArray(s.acc) ? s.acc.slice(0, 20000) : undefined,
      bpm: +s.bpm || 120, offset: +s.offset || 0, tileDur: +s.tileDur || undefined,
      mode: s.mode === 'piano' ? 'piano' : 'audio'
    };
    // optional cover image (JPEG data URL, ≤ 300 KB)
    if (typeof s.cover === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s.cover) && s.cover.length < 420000) {
      const b64 = s.cover.split(',')[1];
      await put(`songs/${id}/cover.jpg`, Buffer.from(b64, 'base64'), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'image/jpeg', cacheControlMaxAge: 3600 });
    }
    await put(`songs/${id}/chart.json`, JSON.stringify(chart), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60
    });
    return json({ id });
  }

  if (action === 'finish') {
    if (!owns(body.id, key)) return err('Not allowed', 403);
    const m = body.meta || {};
    const blobs = await listAll(`songs/${id}/`);
    const chart = blobs.find(b => b.pathname.endsWith('/chart.json'));
    const coverBlob = blobs.find(b => b.pathname.endsWith('/cover.jpg'));
    if (!chart) return err('Chart belum diupload');
    const chunks = blobs.filter(b => /\/a\d+\.bin$/.test(b.pathname))
      .sort((a, b) => +a.pathname.match(/a(\d+)\.bin$/)[1] - +b.pathname.match(/a(\d+)\.bin$/)[1]);
    const meta = {
      id,
      title: clean(m.title, 60) || 'Tanpa Judul',
      artist: clean(m.artist, 60),
      creator: clean(m.creator, 32) || 'Anonim',
      description: clean(m.description, 300),
      theme: THEMES.includes(m.theme) ? m.theme : 'neon',
      mode: m.mode === 'piano' ? 'piano' : 'audio',
      genre: GENRES.includes(m.genre) ? m.genre : 'lainnya',
      emoji: clean(m.emoji, 8),
      difficulty: Math.max(1, Math.min(5, m.difficulty | 0 || 2)),
      duration: Math.max(0, Math.min(3600, +m.duration || 0)),
      noteCount: Math.max(0, m.noteCount | 0),
      bpm: Math.round(+m.bpm || 0),
      audioType: clean(m.audioType, 40) || 'audio/mpeg',
      chartUrl: chart.url,
      coverUrl: coverBlob ? coverBlob.url : undefined,
      audioUrls: chunks.map(c => c.url),
      createdAt: Date.now()
    };
    if (meta.mode === 'audio' && meta.audioUrls.length === 0) return err('Audio belum diupload');
    await put(`songs/${id}/meta.json`, JSON.stringify(meta), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60
    });
    return json({ ok: true, meta });
  }
  return err('Unknown action');
}
