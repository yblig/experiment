// Global leaderboard per Market song.
// POST { id, device, name, score, stars, crowns, acc }  → keeps each device's best
// GET  ?id=&device=                                    → top 20
// Scores are encoded in the blob pathname, so a single list() reads the board.
import { put, del } from '@vercel/blob';
import { json, err, options, validId, listAll, clean } from './_lib.js';

export const OPTIONS = options;
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64url');
const unb64 = (s) => { try { return Buffer.from(s, 'base64url').toString('utf8'); } catch { return '?'; } };

export async function POST(request) {
  let b; try { b = await request.json(); } catch { return err('Invalid JSON'); }
  const device = String(b?.device || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 40);
  if (!validId(b?.id) || !device) return err('Bad request');
  const score = Math.max(0, Math.min(1e7, b.score | 0)), stars = Math.max(0, Math.min(3, b.stars | 0)), crowns = Math.max(0, Math.min(3, b.crowns | 0));
  const acc = Math.max(0, Math.min(100, Math.round((+b.acc || 0) * 100)));
  const name = clean(b.name, 24) || 'Pemain';
  const mine = await listAll(`scores/${b.id}/${device}/`);
  const prevBest = mine.reduce((m, x) => Math.max(m, +x.pathname.split('/').pop().split('_')[0] || 0), 0);
  if (prevBest >= score && mine.length) return json({ ok: true, kept: prevBest });
  await put(`scores/${b.id}/${device}/${score}_${stars}_${crowns}_${acc}_${b64(name)}`, '1', { access: 'public', addRandomSuffix: false, allowOverwrite: true });
  if (mine.length) await del(mine.map(x => x.url));
  return json({ ok: true });
}

export async function GET(request) {
  const u = new URL(request.url);
  const id = u.searchParams.get('id');
  const device = (u.searchParams.get('device') || '').replace(/[^a-zA-Z0-9]/g, '');
  if (!validId(id)) return err('Bad id');
  const blobs = await listAll(`scores/${id}/`);
  const rows = blobs.map(x => {
    const [, , dev, rest] = x.pathname.split('/');
    const [score, stars, crowns, acc, name] = (rest || '').split('_');
    return { score: +score || 0, stars: +stars || 0, crowns: +crowns || 0, acc: (+acc || 0) / 100, name: unb64(name || ''), you: !!device && dev === device, at: x.uploadedAt };
  }).sort((a, b) => b.score - a.score);
  const top = rows.slice(0, 20).map((r, i) => ({ ...r, rank: i + 1 }));
  const youIdx = rows.findIndex(r => r.you);
  const you = youIdx >= 20 ? { ...rows[youIdx], rank: youIdx + 1 } : null;
  return json({ top, you, players: rows.length }, 200, { 'Cache-Control': 'public, s-maxage=8, stale-while-revalidate=30' });
}
