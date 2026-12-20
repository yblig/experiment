// Workshop: the online gallery where everyone shares their dubs (Vercel server + Blob storage).
import { upload } from '@vercel/blob/client';
import { storage } from './lib/storage.js';

export const API = 'https://dubbingin-workshop.vercel.app';

export async function listItems() {
  const r = await fetch(`${API}/api/items`, { cache: 'no-store' });
  if (!r.ok) throw new Error('Workshop lagi gak bisa dibuka');
  return (await r.json()).items || [];
}

const slug = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function publish({ video, thumb, title, author, desc, source, characters, duration }, onProgress) {
  const ext = video.type.includes('mp4') ? 'mp4' : 'webm';
  const v = await upload(`videos/${slug()}.${ext}`, video, {
    access: 'public', handleUploadUrl: `${API}/api/upload`, contentType: video.type || 'video/webm',
    multipart: video.size > 8 * 1024 * 1024,
    onUploadProgress: e => onProgress?.(e.percentage / 100)
  });
  let thumbUrl = '';
  if (thumb) {
    try {
      const t = await upload(`thumbs/${slug()}.jpg`, thumb, { access: 'public', handleUploadUrl: `${API}/api/upload`, contentType: 'image/jpeg' });
      thumbUrl = t.url;
    } catch { /* thumbnail is optional */ }
  }
  const r = await fetch(`${API}/api/items`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ videoUrl: v.url, thumbUrl, title, author, desc, source, characters, duration })
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'gagal upload');
  const mine = storage.get('myUploads', {});
  mine[j.item.id] = j.deleteKey;
  storage.set('myUploads', mine);
  return j.item;
}

export function isMine(id) { return !!storage.get('myUploads', {})[id]; }

export async function removeItem(id) {
  const mine = storage.get('myUploads', {});
  const r = await fetch(`${API}/api/items`, {
    method: 'DELETE', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, key: mine[id] })
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'gagal hapus');
  delete mine[id]; storage.set('myUploads', mine);
}
