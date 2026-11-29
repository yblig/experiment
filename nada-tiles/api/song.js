// DELETE /api/song?id=&key=  → creator removes their song (key proves ownership)
import { del } from '@vercel/blob';
import { json, err, options, owns, listAll } from './_lib.js';

export const OPTIONS = options;

export async function DELETE(request) {
  const u = new URL(request.url);
  const id = u.searchParams.get('id'), key = u.searchParams.get('key');
  if (!owns(id, key)) return err('Not allowed', 403);
  const blobs = [...await listAll(`songs/${id}/`), ...await listAll(`stats/like/${id}/`), ...await listAll(`stats/play/${id}/`), ...await listAll(`stats/download/${id}/`)];
  if (blobs.length) await del(blobs.map(b => b.url));
  return json({ ok: true, removed: blobs.length });
}
