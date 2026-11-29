// Shared helpers for the Nada Tiles marketplace API (Vercel Functions + Vercel Blob).
import { createHash } from 'node:crypto';
import { list } from '@vercel/blob';

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS, ...extra }
  });
}
export const err = (msg, status = 400) => json({ error: msg }, status);
export const options = () => new Response(null, { status: 204, headers: CORS });

// A song id is derived from its secret owner key, so ownership can be checked
// without storing the key anywhere: id === sha256(key)[0..12].
export const idFromKey = (key) => createHash('sha256').update(String(key)).digest('hex').slice(0, 12);
export const validId = (id) => typeof id === 'string' && /^[a-f0-9]{12}$/.test(id);
export function owns(id, key) { return validId(id) && typeof key === 'string' && key.length >= 32 && idFromKey(key) === id; }

export async function listAll(prefix) {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

export const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export function isOurBlobUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' && url.hostname.endsWith('.public.blob.vercel-storage.com') && url.pathname.startsWith('/songs/');
  } catch { return false; }
}
