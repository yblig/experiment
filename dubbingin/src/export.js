// Final render: mix all tracks offline, then record the video + mix into a WebM in real time.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/**
 * tracks: { bg: AudioBuffer, vo: AudioBuffer, takes: Map(segId -> AudioBuffer) }
 * opts: { fillOriginal: bool, bgGain, dubGain }
 */
export async function renderMix(project, tracks, opts) {
  const dur = project.duration;
  const sr = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil(dur * sr), sr);
  const add = (buf, when, gainNode) => {
    if (!buf) return;
    const s = ctx.createBufferSource(); s.buffer = buf;
    s.connect(gainNode); s.start(Math.max(0, when), when < 0 ? -when : 0);
  };
  const bgG = ctx.createGain(); bgG.gain.value = opts.bgGain ?? 1; bgG.connect(ctx.destination);
  add(tracks.bg, 0, bgG);
  if (opts.fillOriginal && tracks.vo) {
    const voG = ctx.createGain(); voG.connect(ctx.destination);
    voG.gain.setValueAtTime(1, 0);
    const dubbed = project.segments.filter(s => tracks.takes.has(s.id)).sort((a, b) => a.start - b.start);
    for (const s of dubbed) {
      voG.gain.setValueAtTime(1, Math.max(0, s.start - 0.06));
      voG.gain.linearRampToValueAtTime(0, Math.max(0, s.start - 0.01));
      voG.gain.setValueAtTime(0, s.end + 0.05);
      voG.gain.linearRampToValueAtTime(1, s.end + 0.12);
    }
    add(tracks.vo, 0, voG);
  }
  for (const seg of project.segments) {
    const buf = tracks.takes.get(seg.id);
    if (!buf) continue;
    const info = project.takes[seg.id] || {};
    const g = ctx.createGain(); g.gain.value = (opts.dubGain ?? 1) * (info.gain ?? 1); g.connect(ctx.destination);
    add(buf, seg.start + (info.offset || 0), g);
  }
  return ctx.startRendering();
}

function pickMime() {
  const c = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  return c.find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
}

/** Records the final video in real time. onProgress(0..1). Returns Blob. */
export async function renderVideo(videoUrl, mixBuffer, { width, height, watermark = true, onProgress, signal }) {
  const v = document.createElement('video');
  v.src = videoUrl; v.muted = true; v.playsInline = true; v.preload = 'auto';
  await new Promise((res, rej) => { v.oncanplay = res; v.onerror = () => rej(new Error('video gagal dibuka')); v.load(); });
  const maxW = 1280;
  const scale = Math.min(1, maxW / (width || v.videoWidth || 1280));
  const W = Math.round(((width || v.videoWidth) * scale) / 2) * 2;
  const H = Math.round(((height || v.videoHeight) * scale) / 2) * 2;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const ac = new AudioContext({ sampleRate: 44100 });
  await ac.resume();
  const dest = ac.createMediaStreamDestination();
  const src = ac.createBufferSource(); src.buffer = mixBuffer; src.connect(dest);
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const mime = pickMime();
  const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 2_500_000, audioBitsPerSecond: 160_000 });
  const parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(r => { rec.onstop = r; });
  const draw = () => {
    g.drawImage(v, 0, 0, W, H);
    if (watermark) {
      const s = Math.max(12, Math.round(H / 34));
      g.font = `700 ${s}px Sora, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'bottom';
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText('dub by Dubbingin', W - s * 0.8 + 1, H - s * 0.6 + 1);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText('dub by Dubbingin', W - s * 0.8, H - s * 0.6);
    }
  };
  draw();
  rec.start(1000);
  v.currentTime = 0;
  await new Promise(r => { v.onseeked = r; });
  const T0 = ac.currentTime + 0.05;
  src.start(T0);
  await v.play();
  const dur = mixBuffer.duration;
  await new Promise(resolve => {
    let stopped = false;
    const finish = () => { if (stopped) return; stopped = true; resolve(); };
    const loop = () => {
      if (stopped) return;
      draw();
      const t = ac.currentTime - T0;
      onProgress?.(Math.min(1, t / dur));
      if (t >= dur || signal?.aborted) return finish();
      // keep picture locked to the sound
      if (Math.abs(v.currentTime - t) > 0.3) v.currentTime = t;
      setTimeout(loop, 25);
    };
    loop();
    v.onended = () => setTimeout(finish, Math.max(0, (dur - (ac.currentTime - T0)) * 1000));
  });
  draw();
  rec.stop(); v.pause(); try { src.stop(); } catch { /* ignore */ }
  await done;
  ac.close();
  if (signal?.aborted) throw new Error('dibatalin');
  return new Blob(parts, { type: (mime || 'video/webm').split(';')[0] });
}

export function thumbFromVideo(url, at = 2) {
  return new Promise(resolve => {
    const v = document.createElement('video');
    v.muted = true; v.src = url; v.preload = 'auto';
    v.onloadedmetadata = () => { v.currentTime = Math.min(at, (v.duration || 4) / 2); };
    v.onseeked = () => {
      const w = 480, h = Math.round(w * (v.videoHeight / v.videoWidth || 9 / 16));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(v, 0, 0, w, h);
      c.toBlob(b => resolve(b), 'image/jpeg', 0.75);
    };
    v.onerror = () => resolve(null);
  });
}

async function blobToBase64(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Save to the phone (Documents/Dubbingin) and open the share sheet. On web: download. */
export async function saveToDevice(blob, name) {
  const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
  const file = `${name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'dubbing'}-${Date.now().toString(36)}.${ext}`;
  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click();
    return { path: file };
  }
  const path = `Dubbingin/${file}`;
  const CH = 3 * 1024 * 1024; // multiple of 3 so base64 chunks join cleanly
  const write = async directory => {
    for (let o = 0; o < blob.size; o += CH) {
      const data = await blobToBase64(blob.slice(o, o + CH));
      if (o === 0) await Filesystem.writeFile({ path, data, directory, recursive: true });
      else await Filesystem.appendFile({ path, data, directory });
    }
    return (await Filesystem.getUri({ path, directory })).uri;
  };
  try {
    const uri = await write(Directory.Documents);
    return { path: `Documents/${path}`, uri };
  } catch {
    // some phones block the public Documents folder: keep it in app storage and let Share save it
    const uri = await write(Directory.Cache);
    return { path: 'penyimpanan app (pakai Bagikan buat nyimpen ke galeri/Drive)', uri };
  }
}

export async function shareFile(uri) {
  try { await Share.share({ title: 'Hasil dubbing', url: uri }); } catch { /* user closed */ }
}
