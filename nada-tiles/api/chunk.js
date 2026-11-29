// PUT /api/chunk?id=&i=&key=   raw audio bytes (≤ 3.5 MB per chunk)
// GET /api/chunk?u=<blob url>  proxy for blob downloads (CORS-safe)
import { put } from '@vercel/blob';
import { err, options, owns, json, CORS, isOurBlobUrl } from './_lib.js';

export const OPTIONS = options;
const MAX = 3.6 * 1024 * 1024;

export async function PUT(request) {
  const u = new URL(request.url);
  const id = u.searchParams.get('id'), key = u.searchParams.get('key'), i = parseInt(u.searchParams.get('i'), 10);
  if (!owns(id, key)) return err('Not allowed', 403);
  if (!(i >= 0 && i < 12)) return err('Bad chunk index');
  const buf = Buffer.from(await request.arrayBuffer());
  if (!buf.length || buf.length > MAX) return err('Chunk size invalid');
  const r = await put(`songs/${id}/a${i}.bin`, buf, {
    access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/octet-stream'
  });
  return json({ ok: true, url: r.url, size: buf.length });
}

export async function GET(request) {
  const target = new URL(request.url).searchParams.get('u');
  if (!isOurBlobUrl(target)) return err('Bad url');
  const r = await fetch(target);
  if (!r.ok) return err('Not found', 404);
  return new Response(r.body, {
    status: 200,
    headers: { ...CORS, 'Content-Type': r.headers.get('content-type') || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400, s-maxage=86400' }
  });
}
