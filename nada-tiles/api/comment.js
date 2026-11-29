// Comments on Market songs.
// POST { id, device, name, avatar, text } · GET ?id=  → newest 60
import { put } from '@vercel/blob';
import { json, err, options, validId, listAll, clean } from './_lib.js';

export const OPTIONS = options;

export async function POST(request) {
  let b; try { b = await request.json(); } catch { return err('Invalid JSON'); }
  const device = String(b?.device || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 40);
  const text = clean(b?.text, 240);
  if (!validId(b?.id) || !device || text.length < 1) return err('Bad request');
  if (/(https?:\/\/|www\.)/i.test(text)) return err('Komentar tidak boleh berisi link');
  // simple rate limit: max 1 comment per device per 20 s on a song
  const mine = await listAll(`comments/${b.id}/`);
  const recent = mine.filter(x => x.pathname.includes(`_${device}.json`) && Date.now() - new Date(x.uploadedAt).getTime() < 20000);
  if (recent.length) return err('Tunggu sebentar sebelum komentar lagi', 429);
  const c = { name: clean(b.name, 24) || 'Pemain', avatar: clean(b.avatar, 8) || '🙂', text, at: Date.now() };
  await put(`comments/${b.id}/${String(9e15 - c.at).padStart(16, '0')}_${device}.json`, JSON.stringify(c), { access: 'public', addRandomSuffix: false, contentType: 'application/json' });
  return json({ ok: true, comment: c });
}

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!validId(id)) return err('Bad id');
  const blobs = (await listAll(`comments/${id}/`)).sort((a, b) => a.pathname.localeCompare(b.pathname)).slice(0, 60);
  const items = (await Promise.all(blobs.map(async x => { try { const r = await fetch(x.url); return r.ok ? await r.json() : null; } catch { return null; } }))).filter(Boolean);
  return json({ comments: items, total: blobs.length }, 200, { 'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=20' });
}
