// Workshop entries: list (GET), publish (POST), delete with the owner key (DELETE).
import { put, list, del } from '@vercel/blob';
import { createHash, randomBytes } from 'node:crypto';
import { json, options } from './_cors.js';

export const OPTIONS = options;
const BLOB_HOST = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//;
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);
const hash = k => createHash('sha256').update(k).digest('hex');

export async function GET() {
  const { blobs } = await list({ prefix: 'meta/', limit: 200 });
  const metas = await Promise.all(blobs.map(async b => {
    try { const r = await fetch(b.url); if (!r.ok) return null; const m = await r.json(); delete m.keyHash; return m; }
    catch { return null; }
  }));
  const items = metas.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt).slice(0, 150);
  return json({ items });
}

export async function POST(request) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
  if (!BLOB_HOST.test(b.videoUrl || '')) return json({ error: 'video harus diupload dulu' }, 400);
  if (b.thumbUrl && !BLOB_HOST.test(b.thumbUrl)) return json({ error: 'thumb invalid' }, 400);
  const title = clean(b.title, 70);
  if (!title) return json({ error: 'judul kosong' }, 400);
  const id = Date.now().toString(36) + randomBytes(4).toString('hex');
  const key = randomBytes(16).toString('hex');
  const meta = {
    id,
    title,
    author: clean(b.author, 30) || 'Anonim',
    desc: clean(b.desc, 300),
    source: clean(b.source, 200),
    characters: Array.isArray(b.characters) ? b.characters.slice(0, 8).map(c => ({ name: clean(c.name, 24), color: clean(c.color, 9), dubber: clean(c.dubber, 30) })) : [],
    duration: Math.max(0, Math.min(3600, Number(b.duration) || 0)),
    videoUrl: b.videoUrl,
    thumbUrl: b.thumbUrl || '',
    createdAt: Date.now(),
    keyHash: hash(key)
  };
  await put(`meta/${id}.json`, JSON.stringify(meta), { access: 'public', contentType: 'application/json', addRandomSuffix: false });
  delete meta.keyHash;
  return json({ item: meta, deleteKey: key });
}

export async function DELETE(request) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
  const id = String(b.id || '');
  if (!/^[a-z0-9]+$/.test(id)) return json({ error: 'id invalid' }, 400);
  const { blobs } = await list({ prefix: `meta/${id}.json`, limit: 1 });
  if (!blobs.length) return json({ error: 'gak ketemu' }, 404);
  const meta = await (await fetch(blobs[0].url)).json();
  const admin = process.env.ADMIN_KEY && b.key === process.env.ADMIN_KEY;
  if (!admin && hash(String(b.key || '')) !== meta.keyHash) return json({ error: 'bukan punyamu' }, 403);
  await del([blobs[0].url, meta.videoUrl, meta.thumbUrl].filter(Boolean));
  return json({ ok: true });
}
