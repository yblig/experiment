// Marketplace client. The same code runs in the APK (talks to the deployed
// Vercel app) and on the web build (same origin).
import { Capacitor } from '@capacitor/core';
import { storage } from '../lib/storage.js';

export const WEB_ORIGIN = 'https://nada-tiles.vercel.app';
const BASE = Capacitor.isNativePlatform() || location.protocol === 'file:' || /localhost|127\.0\.0\.1/.test(location.hostname)
  ? WEB_ORIGIN + '/api' : '/api';
const CHUNK = 3 * 1024 * 1024;

export function deviceId() {
  let d = storage.get('deviceId');
  if (!d) { d = randomHex(16); storage.set('deviceId', d); }
  return d;
}
export function randomHex(bytes) {
  const a = new Uint8Array(bytes); crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function req(path, opts = {}, timeout = 25000) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(BASE + path, { ...opts, signal: ctl.signal });
    const ct = r.headers.get('content-type') || '';
    const body = ct.includes('json') ? await r.json() : await r.arrayBuffer();
    if (!r.ok) throw new Error(body?.error || `HTTP ${r.status}`);
    return body;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Koneksi timeout');
    if (e instanceof TypeError) throw new Error('Tidak ada koneksi internet');
    throw e;
  } finally { clearTimeout(tm); }
}

export const market = {
  async list() { return (await req('/songs?device=' + deviceId())).songs; },

  async fetchBlob(url, onProgress) {
    // Direct from the Blob CDN, falling back to our CORS proxy.
    try {
      const r = await fetch(url);
      if (r.ok) return await r.arrayBuffer();
    } catch { /* fall through */ }
    return await req('/chunk?u=' + encodeURIComponent(url), {}, 60000);
  },

  async download(meta, onProgress = () => {}) {
    const chartBuf = await this.fetchBlob(meta.chartUrl);
    const chart = JSON.parse(new TextDecoder().decode(chartBuf));
    let audioBuf = null;
    if (meta.audioUrls?.length) {
      const parts = [];
      for (let i = 0; i < meta.audioUrls.length; i++) {
        parts.push(new Uint8Array(await this.fetchBlob(meta.audioUrls[i])));
        onProgress((i + 1) / meta.audioUrls.length);
      }
      const total = parts.reduce((s, p) => s + p.length, 0);
      const out = new Uint8Array(total); let o = 0;
      for (const p of parts) { out.set(p, o); o += p.length; }
      audioBuf = out.buffer;
    } else onProgress(1);
    return { chart, audioBuf };
  },

  async publish(song, audioBuf, meta, onProgress = () => {}) {
    const key = song.published?.key || randomHex(24);
    const songPayload = { notes: song.notes, acc: song.acc, bpm: song.bpm, offset: song.offset, tileDur: song.tileDur, mode: song.mode };
    const { id } = await req('/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'start', key, song: songPayload }) });
    onProgress(0.08);
    if (audioBuf) {
      const bytes = new Uint8Array(audioBuf);
      const n = Math.ceil(bytes.length / CHUNK);
      for (let i = 0; i < n; i++) {
        const part = bytes.slice(i * CHUNK, (i + 1) * CHUNK);
        await req(`/chunk?id=${id}&i=${i}&key=${key}`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: part }, 90000);
        onProgress(0.08 + 0.86 * (i + 1) / n);
      }
    }
    const r = await req('/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'finish', key, id, meta }) });
    onProgress(1);
    return { id, key, meta: r.meta };
  },

  async remove(id, key) { return req(`/song?id=${id}&key=${key}`, { method: 'DELETE' }); },

  stat(id, type) {
    return req('/stat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, type, device: deviceId() }) }).catch(() => {});
  }
};
