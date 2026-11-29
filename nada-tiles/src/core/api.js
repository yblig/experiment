// Marketplace client. The same code runs in the APK (talks to the deployed
// Vercel app) and on the web build (same origin).
import { Capacitor, CapacitorHttp } from '@capacitor/core';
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
    const songPayload = { notes: song.notes, acc: song.acc, bpm: song.bpm, offset: song.offset, tileDur: song.tileDur, mode: song.mode, cover: song.cover };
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

  async scores(id) { return req(`/score?id=${id}&device=${deviceId()}`); },
  submitScore(id, name, r) {
    return req('/score', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, device: deviceId(), name, score: r.score, stars: r.stars, crowns: r.crowns, acc: r.accuracy }) }).catch(() => {});
  },
  report(id) { return this.stat(id, 'report'); },
  async comments(id) { return req(`/comment?id=${id}&t=${Math.floor(Date.now() / 5000)}`); },
  async postComment(id, name, avatar, text) {
    return req('/comment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, device: deviceId(), name, avatar, text }) });
  },
  // First audio chunk is enough to preview an MP3 song before downloading it all.
  async previewBuffer(meta) {
    if (!meta.audioUrls?.length) return null;
    return await this.fetchBlob(meta.audioUrls[0]);
  },
  async chart(meta) { return JSON.parse(new TextDecoder().decode(await this.fetchBlob(meta.chartUrl))); },

  stat(id, type) {
    return req('/stat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, type, device: deviceId() }) }).catch(() => {});
  }
};

// ---------- import audio from a link ----------
const BLOCKED = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|spotify\.com|soundcloud\.com|tiktok\.com|instagram\.com|facebook\.com|joox\.com|deezer\.com|music\.apple\.com)$/i;

// Turn share links from Drive / Dropbox / OneDrive into direct downloads.
export function normalizeAudioLink(input) {
  let u;
  try { u = new URL(input.trim()); } catch { throw new Error('Link tidak valid'); }
  if (BLOCKED.test(u.hostname)) throw new Error('Link YouTube/Spotify/TikTok tidak didukung. Pakai file audio milikmu sendiri (Drive, Dropbox, atau link .mp3).');
  const h = u.hostname;
  if (/drive\.google\.com$/.test(h)) {
    const id = (u.pathname.match(/\/d\/([\w-]+)/) || [])[1] || u.searchParams.get('id');
    if (!id) throw new Error('Link Google Drive tidak dikenali');
    return `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
  }
  if (/dropbox\.com$/.test(h)) { u.searchParams.set('dl', '1'); return u.toString(); }
  if (/1drv\.ms$|onedrive\.live\.com$/.test(h)) { u.searchParams.set('download', '1'); return u.toString(); }
  return u.toString();
}

function b64ToBuf(b64) {
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

export async function fetchAudioLink(input, onStatus = () => {}) {
  const url = normalizeAudioLink(input);
  const looksAudio = (buf, type) => buf && buf.byteLength > 1000 && !/text\/html/.test(type || '');
  // 1) native HTTP (APK): no CORS limits
  if (Capacitor.isNativePlatform()) {
    try {
      onStatus('Mengunduh…');
      const r = await CapacitorHttp.request({ url, method: 'GET', responseType: 'arraybuffer', connectTimeout: 20000, readTimeout: 60000 });
      const type = r.headers?.['Content-Type'] || r.headers?.['content-type'] || '';
      const buf = typeof r.data === 'string' ? b64ToBuf(r.data) : r.data;
      if (r.status < 400 && looksAudio(buf, type)) return { buf, name: guessName(url) };
    } catch { /* try next */ }
  }
  // 2) direct fetch (works for CORS-enabled hosts)
  try {
    const r = await fetch(url);
    if (r.ok) { const buf = await r.arrayBuffer(); if (looksAudio(buf, r.headers.get('content-type'))) return { buf, name: guessName(url) }; }
  } catch { /* try proxy */ }
  // 3) our proxy
  onStatus('Mengunduh lewat server…');
  const buf = await req('/fetch?u=' + encodeURIComponent(url), {}, 90000);
  if (!(buf instanceof ArrayBuffer) || buf.byteLength < 1000) throw new Error('File kosong / bukan audio');
  return { buf, name: guessName(url) };
}

function guessName(url) {
  try { const p = decodeURIComponent(new URL(url).pathname.split('/').pop() || ''); return /\.(mp3|m4a|ogg|wav|aac|flac)$/i.test(p) ? p : ''; } catch { return ''; }
}
