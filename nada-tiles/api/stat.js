// POST /api/stat { id, type: like|unlike|play|download, device }
import { put, del } from '@vercel/blob';
import { json, err, options, validId, listAll } from './_lib.js';

export const OPTIONS = options;

export async function POST(request) {
  let b; try { b = await request.json(); } catch { return err('Invalid JSON'); }
  const { id, type } = b || {};
  const device = String(b?.device || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 40);
  if (!validId(id) || !device) return err('Bad request');
  if (type === 'like') {
    await put(`stats/like/${id}/${device}`, '1', { access: 'public', addRandomSuffix: false, allowOverwrite: true });
  } else if (type === 'unlike') {
    const blobs = await listAll(`stats/like/${id}/${device}`);
    if (blobs.length) await del(blobs.map(x => x.url));
  } else if (type === 'play' || type === 'download' || type === 'report') {
    // One count per device per song per kind keeps the numbers honest.
    await put(`stats/${type}/${id}/${device}`, '1', { access: 'public', addRandomSuffix: false, allowOverwrite: true });
  } else return err('Bad type');
  return json({ ok: true });
}
