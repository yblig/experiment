// Runs the whole AI pipeline off the UI thread:
//   download models (cached) -> split vocals/background -> find characters.
import * as ort from 'onnxruntime-web/webgpu';
import { separate, SEP_MODEL } from './separate.js';
import { analyzeSpeakers, SEG_MODEL, SPK_MODEL } from './diarize.js';
import { resample } from './dsp.js';

ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;

const CACHE = 'dubbingin-models-v1';
const post = (m, t) => self.postMessage(m, t || []);

async function getModel(info, label, base, span) {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = cache && await cache.match(info.url);
  if (hit) { post({ type: 'progress', stage: 'download', p: base + span, detail: `${label} siap` }); return new Uint8Array(await hit.arrayBuffer()); }
  const res = await fetch(info.url);
  if (!res.ok) throw new Error(`Gagal download ${label} (${res.status})`);
  const total = Number(res.headers.get('content-length')) || info.bytes;
  const reader = res.body.getReader();
  const buf = new Uint8Array(total);
  let got = 0, lastPost = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (got + value.length > buf.length) throw new Error('ukuran model aneh');
    buf.set(value, got); got += value.length;
    const now = performance.now();
    if (now - lastPost > 150) {
      lastPost = now;
      post({ type: 'progress', stage: 'download', p: base + span * got / total, detail: `${label} ${(got / 1e6).toFixed(1)} / ${(total / 1e6).toFixed(0)} MB` });
    }
  }
  const data = buf.subarray(0, got);
  if (cache) await cache.put(info.url, new Response(data.slice(), { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});
  return data;
}

async function session(bytes, engine) {
  const tries = engine === 'wasm' ? ['wasm'] : ['webgpu', 'wasm'];
  let lastErr;
  for (const ep of tries) {
    try {
      if (ep === 'webgpu' && !(self.navigator?.gpu && await navigator.gpu.requestAdapter())) continue;
      const s = await ort.InferenceSession.create(bytes, { executionProviders: [ep], graphOptimizationLevel: 'all' });
      return { s, ep };
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Engine AI gak bisa jalan di HP ini');
}

self.onmessage = async ({ data }) => {
  if (data.type !== 'run') return;
  try {
    const { left, right, sampleRate, engine, skipSeparation } = data;
    const sepBytes = skipSeparation ? null : await getModel(SEP_MODEL, 'Model pemisah suara', 0, 0.8);
    const segBytes = await getModel(SEG_MODEL, 'Model deteksi bicara', 0.8, 0.05);
    const spkBytes = await getModel(SPK_MODEL, 'Model sidik suara', 0.85, 0.15);

    let bgL, bgR, voL, voR, ep = 'wasm';
    if (!skipSeparation) {
      post({ type: 'progress', stage: 'separate', p: 0, detail: 'Nyiapin mesin AI…' });
      const sep = await session(sepBytes, engine);
      ep = sep.ep;
      post({ type: 'engine', ep });
      const t0 = performance.now();
      ({ bgL, bgR, voL, voR } = await separate(sep.s, ort, left, right, p => {
        const el = (performance.now() - t0) / 1000;
        const eta = p > 0.02 ? Math.max(0, el / p - el) : null;
        post({ type: 'progress', stage: 'separate', p, eta });
      }));
      await sep.s.release?.();
    } else {
      voL = left; voR = right;
    }

    post({ type: 'progress', stage: 'detect', p: 0, detail: 'Dengerin siapa aja yang ngomong…' });
    const seg = (await session(segBytes, 'wasm')).s;
    const spk = (await session(spkBytes, 'wasm')).s;
    const mono = new Float32Array(voL.length);
    for (let i = 0; i < mono.length; i++) mono[i] = (voL[i] + voR[i]) * 0.5;
    const wave = resample(mono, sampleRate, 16000);
    const turns = await analyzeSpeakers(seg, spk, ort, wave, p => post({ type: 'progress', stage: 'detect', p }));
    const plain = turns.map(t => ({ start: t.start, end: t.end, win: t.win, local: t.local, weight: t.weight, emb: Array.from(t.emb) }));
    const out = { type: 'done', turns: plain, ep };
    const tr = [];
    if (!skipSeparation) { Object.assign(out, { bgL, bgR, voL, voR }); tr.push(bgL.buffer, bgR.buffer, voL.buffer, voR.buffer); }
    post(out, tr);
  } catch (e) {
    post({ type: 'error', message: String(e?.message || e) });
  }
};
