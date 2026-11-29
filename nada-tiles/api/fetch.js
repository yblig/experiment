// GET /api/fetch?u=<url>  — downloads an audio file the user links to (their own
// Drive/Dropbox/web file) and streams it back with CORS. Video/streaming
// platforms are refused: this is not a ripper.
import { err, options, CORS } from './_lib.js';

export const OPTIONS = options;
export const config = { maxDuration: 60 };
const MAX = 25 * 1024 * 1024;
const BLOCKED = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|googlevideo\.com|ytimg\.com|spotify\.com|soundcloud\.com|sndcdn\.com|tiktok\.com|instagram\.com|facebook\.com|fbcdn\.net|joox\.com|deezer\.com|apple\.com|music\.amazon\.com)$/i;
const PRIVATE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?|\[?f[cd])/i;

export async function GET(request) {
  const raw = new URL(request.url).searchParams.get('u') || '';
  let url;
  try { url = new URL(raw); } catch { return err('Link tidak valid'); }
  if (!/^https?:$/.test(url.protocol)) return err('Link harus http/https');
  if (BLOCKED.test(url.hostname)) return err('Link dari platform video/streaming tidak didukung. Pakai file audio milikmu sendiri.', 422);
  if (PRIVATE.test(url.hostname)) return err('Alamat tidak diizinkan', 400);
  let r;
  try { r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'NadaTiles/1.0' } }); }
  catch { return err('Tidak bisa mengambil link', 502); }
  if (BLOCKED.test(new URL(r.url).hostname)) return err('Link dari platform video/streaming tidak didukung.', 422);
  if (!r.ok) return err(`Server link membalas ${r.status}`, 502);
  const type = (r.headers.get('content-type') || '').toLowerCase();
  if (type.includes('text/html')) return err('Link ini halaman web, bukan file audio. Pastikan file dibagikan publik / link unduhan langsung.', 415);
  const len = +r.headers.get('content-length') || 0;
  if (len > MAX) return err('File lebih dari 25 MB', 413);
  let seen = 0;
  const limiter = new TransformStream({
    transform(chunk, ctl) { seen += chunk.byteLength; if (seen > MAX) ctl.error(new Error('too big')); else ctl.enqueue(chunk); }
  });
  return new Response(r.body.pipeThrough(limiter), {
    status: 200,
    headers: { ...CORS, 'Content-Type': type || 'application/octet-stream', 'Cache-Control': 'no-store', ...(len ? { 'Content-Length': String(len) } : {}) }
  });
}
