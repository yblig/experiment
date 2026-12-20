// Main-thread side of the AI: decode the video's sound, hand it to the worker, report progress.
export const MAX_SECONDS = 6 * 60;

export async function decodeVideoAudio(file) {
  let buf;
  try { buf = await file.arrayBuffer(); }
  catch { throw new Error('Videonya gak bisa dibaca dari HP. Balik terus pilih lagi videonya'); }
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new C(2, 44100, 44100);
  let audio;
  try { audio = await ctx.decodeAudioData(buf); }
  catch { throw new Error('Suara videonya gak kebaca. Mungkin videonya gak ada suaranya, atau formatnya aneh. Coba video MP4 lain'); }
  const n = Math.min(audio.length, MAX_SECONDS * 44100);
  const left = audio.getChannelData(0).slice(0, n);
  const right = (audio.numberOfChannels > 1 ? audio.getChannelData(1) : audio.getChannelData(0)).slice(0, n);
  return { left, right, sampleRate: 44100, duration: n / 44100, trimmed: audio.length > n, fullDuration: audio.duration };
}

export function videoInfo(url) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = url;
    v.onloadedmetadata = () => {
      const seekTo = Math.min(v.duration * 0.3, 8);
      v.currentTime = isFinite(seekTo) ? seekTo : 0;
    };
    v.onseeked = () => {
      const w = 320, h = Math.round(w * (v.videoHeight / v.videoWidth || 9 / 16));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      let thumb = '';
      try { c.getContext('2d').drawImage(v, 0, 0, w, h); thumb = c.toDataURL('image/jpeg', 0.7); } catch { /* ignore */ }
      resolve({ duration: v.duration, width: v.videoWidth, height: v.videoHeight, thumb });
    };
    v.onerror = () => reject(new Error('Videonya gak bisa dibuka. Format yang aman: MP4 (H.264) atau WebM'));
  });
}

export function runAI({ left, right, sampleRate }, { engine = 'auto', quality = 'fast', onProgress = () => {}, onEngine = () => {} } = {}) {
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  let cancel;
  const promise = new Promise((resolve, reject) => {
    cancel = () => { worker.terminate(); reject(new Error('dibatalin')); };
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') onProgress(data);
      else if (data.type === 'engine') onEngine(data.ep);
      else if (data.type === 'done') { worker.terminate(); resolve(data); }
      else if (data.type === 'error') { worker.terminate(); reject(new Error(data.message)); }
    };
    worker.onerror = e => { worker.terminate(); reject(new Error(e.message || 'AI error')); };
    // copies (the originals stay with the caller for the guide track)
    const l = left.slice(), r = right.slice();
    worker.postMessage({ type: 'run', left: l, right: r, sampleRate, engine, quality }, [l.buffer, r.buffer]);
  });
  return { promise, cancel: () => cancel() };
}

export async function clearModelCache() {
  try { await caches.delete('dubbingin-models-v1'); return true; } catch { return false; }
}
export async function modelsCached() {
  try {
    const c = await caches.open('dubbingin-models-v1');
    return (await c.keys()).length;
  } catch { return 0; }
}
