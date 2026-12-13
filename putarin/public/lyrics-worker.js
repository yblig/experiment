// Speech-to-text for song lyrics, fully in the browser: Whisper tiny (timestamped) via transformers.js.
// Inside a Claude artifact everything loads from the artifact's own files; elsewhere (e.g. Vercel) from the CDN and Hugging Face.
let pipeline, env, unzipSync, REMOTE = false;
async function libs(remote) {
  if (pipeline) return;
  REMOTE = remote;
  const T = await import(remote ? 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js' : './lib/transformers.min.js');
  pipeline = T.pipeline; env = T.env;
  if (remote) { env.allowRemoteModels = true; env.allowLocalModels = false; env.useBrowserCache = true; env.backends.onnx.wasm.numThreads = 1; return; }
  ({ unzipSync } = await import('./lib/fflate.js'));
  setupLocal();
}

// Model weights live as zip assets of this artifact (.onnx is not served directly).
const ZIPS = {
  'encoder_model_quantized.onnx': '/_blob/7c31e54144c139b4679454f2a2871392',
  'decoder_model_merged_quantized.onnx': '/_blob/db4f28df12db1f3f663fbe053dd488ec',
};
const SIZES = { 'encoder_model_quantized.onnx': 6530791, 'decoder_model_merged_quantized.onnx': 20977463 };
const unpacked = {};
let got = 0;
async function fetchZip(name) {
  const r = await fetch(new URL(ZIPS[name], self.location).href);
  if (!r.ok) throw new Error('model ' + r.status);
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length;
    self.postMessage({ type: 'load', progress: Math.min(100, got / (SIZES['encoder_model_quantized.onnx'] + SIZES['decoder_model_merged_quantized.onnx']) * 100) }); }
  const buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  const files = unzipSync(buf);
  unpacked[name] = files[name];
}
function setupLocal() {
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.useBrowserCache = false;
env.localModelPath = new URL('./models/', self.location).href;
env.backends.onnx.wasm.wasmPaths = new URL('./ort/', self.location).href;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;
env.useCustomCache = true;
env.customCache = {
  async match(key) {
    const name = String(key).split('/').pop();
    if (unpacked[name]) return new Response(unpacked[name], { headers: { 'content-length': String(unpacked[name].length) } });
    return undefined;
  },
  async put() {},
};
}

let asr = null;
self.onmessage = async (e) => {
  const { id, audio, lang, extra, remote } = e.data;
  try {
    await libs(!!remote);
    if (!asr) {
      if (!REMOTE) for (const n of Object.keys(ZIPS)) if (!unpacked[n]) await fetchZip(n);
      asr = await pipeline('automatic-speech-recognition', REMOTE ? 'onnx-community/whisper-tiny_timestamped' : 'whisper', {
        progress_callback: REMOTE ? (p) => { if (p.status === 'progress' && /decoder|encoder/.test(p.file || '')) self.postMessage({ type: 'load', progress: p.progress }); } : undefined,
        dtype: 'q8', device: 'wasm',
      });
    }
    self.postMessage({ type: 'stage', stage: 'listen' });
    const opts = { chunk_length_s: 30, stride_length_s: 5, return_timestamps: 'word', task: 'transcribe', no_repeat_ngram_size: 5, repetition_penalty: 1.1, ...(extra || {}) };
    if (lang) opts.language = lang;
    const out = await asr(audio, opts);
    const words = (out.chunks || []).map(c => ({ text: c.text, start: c.timestamp[0] ?? 0, end: c.timestamp[1] ?? c.timestamp[0] ?? 0 }));
    self.postMessage({ type: 'done', id, words });
  } catch (err) {
    self.postMessage({ type: 'error', id, msg: String(err && err.message || err) });
  }
};
