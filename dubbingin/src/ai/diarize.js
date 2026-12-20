// "Who speaks when": pyannote segmentation 3.0 finds speech turns in 10 s windows,
// WeSpeaker ResNet34 turns each turn into a voice fingerprint, and agglomerative
// clustering groups the fingerprints into characters.
import { fbank } from './dsp.js';

export const SEG_MODEL = {
  url: 'https://huggingface.co/onnx-community/pyannote-segmentation-3.0/resolve/main/onnx/model.onnx',
  bytes: 5986908, credit: 'pyannote segmentation-3.0 (MIT)'
};
export const SPK_MODEL = {
  url: 'https://huggingface.co/onnx-community/wespeaker-voxceleb-resnet34-LM/resolve/main/onnx/model.onnx',
  bytes: 26535549, credit: 'WeSpeaker ResNet34-LM (CC BY 4.0)'
};

const SR = 16000;
const WIN = 10 * SR;
// powerset classes -> which of the 3 local speakers are active
const POWERSET = [[], [0], [1], [2], [0, 1], [0, 2], [1, 2]];

/** Find speech turns. Returns [{start,end}] in seconds with a local window speaker key. */
async function findTurns(seg, ort, wave, onProgress, shouldStop) {
  const turns = [];
  const nWin = Math.max(1, Math.ceil(wave.length / WIN));
  for (let w = 0; w < nWin; w++) {
    if (shouldStop()) throw new Error('stopped');
    const off = w * WIN;
    const buf = new Float32Array(WIN);
    buf.set(wave.subarray(off, Math.min(off + WIN, wave.length)));
    const out = await seg.run({ [seg.inputNames[0]]: new ort.Tensor('float32', buf, [1, 1, WIN]) });
    const logits = out[seg.outputNames[0]];
    const [, frames, classes] = logits.dims;
    const data = logits.data;
    const frameDur = WIN / ((WIN - 990) / 270) / SR;
    const active = [new Uint8Array(frames), new Uint8Array(frames), new Uint8Array(frames)];
    for (let f = 0; f < frames; f++) {
      let best = 0, bv = -Infinity;
      for (let c = 0; c < classes; c++) { const v = data[f * classes + c]; if (v > bv) { bv = v; best = c; } }
      for (const s of POWERSET[best]) active[s][f] = 1;
    }
    for (let s = 0; s < 3; s++) {
      const a = active[s];
      // close short gaps (< 0.3 s)
      const gap = Math.round(0.3 / frameDur);
      let last = -1;
      for (let f = 0; f < frames; f++) if (a[f]) { if (last >= 0 && f - last > 1 && f - last <= gap) a.fill(1, last, f); last = f; }
      let st = -1;
      for (let f = 0; f <= frames; f++) {
        if (f < frames && a[f]) { if (st < 0) st = f; }
        else if (st >= 0) {
          const start = off / SR + st * frameDur, end = Math.min(off / SR + f * frameDur, wave.length / SR);
          if (end - start >= 0.25) turns.push({ start, end, win: w, local: s });
          st = -1;
        }
      }
    }
    onProgress((w + 1) / nWin);
    await new Promise(r => setTimeout(r, 0));
  }
  turns.sort((a, b) => a.start - b.start);
  return turns;
}

async function embed(spk, ort, wave, t) {
  let s = Math.floor(t.start * SR), e = Math.floor(t.end * SR);
  if (e - s > 12 * SR) { const mid = (s + e) >> 1; s = mid - 6 * SR; e = mid + 6 * SR; }
  if (e - s < 0.5 * SR) { const mid = (s + e) >> 1; s = Math.max(0, mid - SR / 4); e = Math.min(wave.length, mid + SR / 4); }
  const { feats, nFrames } = fbank(wave.subarray(s, e));
  if (nFrames < 9) return null;
  const out = await spk.run({ [spk.inputNames[0]]: new ort.Tensor('float32', feats, [1, nFrames, 80]) });
  const v = Float32Array.from(out[spk.outputNames[0]].data);
  let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}

/** Run detection. Returns { turns: [{start,end,emb,weight}] } — cluster with clusterTurns(). */
export async function analyzeSpeakers(seg, spk, ort, wave16k, onProgress = () => {}, shouldStop = () => false) {
  const turns = await findTurns(seg, ort, wave16k, p => onProgress(p * 0.4), shouldStop);
  for (let i = 0; i < turns.length; i++) {
    if (shouldStop()) throw new Error('stopped');
    turns[i].emb = await embed(spk, ort, wave16k, turns[i]);
    turns[i].weight = Math.min(turns[i].end - turns[i].start, 6);
    onProgress(0.4 + 0.6 * (i + 1) / turns.length);
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0));
  }
  return turns.filter(t => t.emb);
}

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/**
 * Group turns into characters.
 * threshold: cosine similarity needed to merge (higher = more characters).
 * forceCount: if set, keep merging until exactly that many remain.
 * Returns [{start,end,speaker}] merged per speaker, speakers numbered by first appearance.
 */
export function clusterTurns(turns, { threshold = 0.45, forceCount = 0 } = {}) {
  if (!turns.length) return [];
  // each cluster keeps a weighted mean embedding
  let clusters = turns.map((t, i) => ({ ids: [i], w: t.weight, c: Float32Array.from(t.emb) }));
  // turns from the same 10 s window with different local ids are known to be different people
  const cannot = (a, b) => a.ids.some(i => b.ids.some(j => turns[i].win === turns[j].win && turns[i].local !== turns[j].local
   ));
  const norm = v => { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return v.map(x => x / n); };
  const sim = (a, b) => dot(norm(a.c), norm(b.c));
  while (clusters.length > 1) {
    let bi = -1, bj = -1, bs = -Infinity;
    for (let i = 0; i < clusters.length; i++) for (let j = i + 1; j < clusters.length; j++) {
      let s = sim(clusters[i], clusters[j]);
      if (cannot(clusters[i], clusters[j])) s -= 0.35;
      if (s > bs) { bs = s; bi = i; bj = j; }
    }
    const stop = forceCount ? clusters.length <= forceCount : bs < threshold;
    if (stop) break;
    const a = clusters[bi], b = clusters[bj];
    const c = new Float32Array(a.c.length);
    for (let k = 0; k < c.length; k++) c[k] = (a.c[k] * a.w + b.c[k] * b.w) / (a.w + b.w);
    clusters[bi] = { ids: [...a.ids, ...b.ids], w: a.w + b.w, c };
    clusters.splice(bj, 1);
  }
  // fold tiny clusters (< 1.2 s total) into their nearest bigger neighbour
  const big = clusters.filter(c => c.w >= 1.2);
  if (big.length && big.length < clusters.length && !forceCount) {
    for (const c of clusters) if (c.w < 1.2) {
      let best = big[0], bs = -Infinity;
      for (const b of big) { const s = sim(b, c); if (s > bs) { bs = s; best = b; } }
      best.ids.push(...c.ids);
    }
    clusters = big;
  }
  const label = new Map();
  clusters.forEach((c, k) => c.ids.forEach(i => label.set(i, k)));
  // order speakers by first appearance
  const first = clusters.map(c => Math.min(...c.ids.map(i => turns[i].start)));
  const order = first.map((f, k) => [f, k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const rank = new Map(order.map((k, r) => [k, r]));
  const segs = turns.map((t, i) => ({ start: t.start, end: t.end, speaker: rank.get(label.get(i)) }))
    .sort((a, b) => a.start - b.start);
  // merge same-speaker segments separated by < 0.6 s
  const merged = [];
  for (const s of segs) {
    const prev = [...merged].reverse().find(m => m.speaker === s.speaker);
    if (prev && s.start - prev.end < 0.6 && !merged.slice(merged.indexOf(prev) + 1).some(m => m.speaker !== s.speaker && m.start < s.start)) {
      prev.end = Math.max(prev.end, s.end);
    } else merged.push({ ...s });
  }
  return merged.sort((a, b) => a.start - b.start);
}

function overlapFree(a, b) { return a.end <= b.start || b.end <= a.start; }
