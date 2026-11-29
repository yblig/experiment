// Auto Tiling: turns any audio into a playable 4-lane chart.
//
// 1. Onset envelope from multi-band spectral flux (STFT, 1024/512).
// 2. Tempo + beat phase from autocorrelation of that envelope.
// 3. Peak picking with an adaptive threshold, snapped to the beat grid.
// 4. Density selection by difficulty, chords on the strongest hits,
//    hold tiles where the sound sustains.
// 5. Lane assignment follows the pitch contour (spectral centroid) while
//    keeping patterns playable (no overlapping tiles in one lane).
//
// Pure functions: runs in the browser (and in Node for the bundled examples).

export const DIFFICULTIES = [
  { id: 'easy',   name: 'Santai', nps: 1.6, minGap: 0.30, grid: 2, chord: 0.0,  hold: 0.35 },
  { id: 'normal', name: 'Normal', nps: 2.6, minGap: 0.20, grid: 2, chord: 0.05, hold: 0.30 },
  { id: 'hard',   name: 'Susah',  nps: 3.8, minGap: 0.14, grid: 4, chord: 0.09, hold: 0.25 },
  { id: 'insane', name: 'Gila',   nps: 5.4, minGap: 0.10, grid: 4, chord: 0.13, hold: 0.20 }
];

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

// Mono mixdown from an AudioBuffer-like object.
export function toMono(buffer) {
  const n = buffer.length, ch = buffer.numberOfChannels, out = new Float32Array(n);
  for (let c = 0; c < ch; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < n; i++) out[i] += d[i] / ch; }
  return out;
}

export async function analyze(mono, sr, onProgress = () => {}) {
  // Downsample to ~22 kHz for speed.
  const step = sr > 30000 ? 2 : 1;
  const rate = sr / step;
  const N = 1024, H = 512;
  const len = Math.floor(mono.length / step);
  const frames = Math.max(1, Math.floor((len - N) / H));
  const win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  const bins = N / 2;
  const binHz = rate / N;
  const bands = [[30, 150], [150, 400], [400, 1500], [1500, 5000], [5000, 10000]].map(([a, b]) => [Math.max(1, Math.round(a / binHz)), Math.min(bins - 1, Math.round(b / binHz))]);
  const bandW = [1.3, 1.0, 0.9, 0.8, 0.6];
  const prev = new Float32Array(bins);
  const flux = new Float32Array(frames), centroid = new Float32Array(frames), rms = new Float32Array(frames), low = new Float32Array(frames);
  const re = new Float32Array(N), im = new Float32Array(N);
  for (let f = 0; f < frames; f++) {
    const o = f * H;
    let e = 0;
    for (let i = 0; i < N; i++) { const v = mono[(o + i) * step] || 0; re[i] = v * win[i]; im[i] = 0; e += v * v; }
    rms[f] = Math.sqrt(e / N);
    fft(re, im);
    let num = 0, den = 0, fl = 0;
    const bandFlux = new Float32Array(bands.length);
    for (let k = 1; k < bins; k++) {
      const m = Math.log1p(100 * Math.hypot(re[k], im[k]));
      const d = m - prev[k];
      prev[k] = m;
      if (d > 0) for (let b = 0; b < bands.length; b++) if (k >= bands[b][0] && k <= bands[b][1]) { bandFlux[b] += d; break; }
      num += k * m; den += m;
    }
    for (let b = 0; b < bands.length; b++) fl += bandFlux[b] / (bands[b][1] - bands[b][0] + 1) * bandW[b];
    flux[f] = fl; low[f] = bandFlux[0];
    centroid[f] = den > 0 ? (num / den) * binHz : 0;
    if (f % 2000 === 0) { onProgress(0.7 * f / frames); await new Promise(r => setTimeout(r, 0)); }
  }
  const fps = rate / H;
  return { flux, centroid, rms, low, fps, duration: mono.length / sr };
}

function normalizeArr(a) {
  let mx = 0; for (const v of a) mx = Math.max(mx, v);
  return mx > 0 ? a.map(v => v / mx) : a;
}

export function estimateTempo(flux, fps) {
  // Autocorrelation over 70–190 BPM with a gentle preference around 120.
  const env = flux.map((v, i) => Math.max(0, v - (flux[i - 1] || 0) * 0.0));
  let best = 120, bestScore = -1;
  for (let bpm = 70; bpm <= 190; bpm += 0.5) {
    const lag = 60 * fps / bpm;
    let s = 0;
    for (let i = Math.ceil(lag * 2); i < env.length; i++) {
      const a = env[i - Math.round(lag)], b = env[i - Math.round(lag * 2)];
      s += env[i] * (a + 0.5 * b);
    }
    s *= Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.9, 2));
    if (s > bestScore) { bestScore = s; best = bpm; }
  }
  // Refine tempo + phase jointly with a comb over the whole song (very tempo-sensitive).
  const comb = (bpm) => {
    const period = 60 * fps / bpm;
    let bp = 0, bs = -1;
    for (let ph = 0; ph < period; ph += 0.25) {
      let s = 0;
      for (let x = ph; x < env.length - 1; x += period) { const i = Math.floor(x), fr = x - i; s += env[i] * (1 - fr) + env[i + 1] * fr; }
      if (s > bs) { bs = s; bp = ph; }
    }
    return { score: bs, phase: bp };
  };
  let ref = { bpm: best, ...comb(best) };
  for (let bpm = best - 2; bpm <= best + 2; bpm += 0.05) {
    const c = comb(bpm);
    if (c.score > ref.score) ref = { bpm, ...c };
  }
  const bpmOut = Math.abs(ref.bpm - Math.round(ref.bpm)) < 0.08 ? Math.round(ref.bpm) : Math.round(ref.bpm * 100) / 100;
  return { bpm: bpmOut, offset: ref.phase / fps };
}

// Assign lanes to note times so that patterns follow the melody and stay playable.
export const PATTERNS = [{ id: 'melody', name: 'Melodi' }, { id: 'stairs', name: 'Tangga' }, { id: 'zigzag', name: 'Zigzag' }, { id: 'random', name: 'Acak' }];

export function assignLanes(events, { tileDur = 0.24, seed = 7, lanes = 4, style = 'melody' } = {}) {
  let k = 0;
  const r = rng(seed);
  const busyUntil = new Array(lanes).fill(-1);
  let last = -1, lastP = null, lastT = -9, dir = 1;
  const out = [];
  for (const ev of events) {
    const want = ev.count || 1;
    const free = [];
    for (let l = 0; l < lanes; l++) if (busyUntil[l] < ev.t - 0.02) free.push(l);
    if (!free.length) continue;
    const chosen = [];
    for (let c = 0; c < want && free.length; c++) {
      let target;
      if (c === 0) {
        const gap = ev.t - lastT;
        if (lastP != null && ev.p != null && Math.abs(ev.p - lastP) > 0.02) dir = ev.p > lastP ? 1 : -1;
        else if (r() < 0.25) dir = -dir;
        const stepSize = gap < 0.22 ? 1 : (r() < 0.6 ? 1 : 2);
        target = last < 0 ? Math.floor(r() * lanes) : last + dir * stepSize;
        if (ev.p != null && gap > 0.6) target = Math.round(ev.p * (lanes - 1) * 0.8 + r() * 0.8);
        if (target < 0) { target = 1 + Math.floor(r() * 2); dir = 1; }
        if (target >= lanes) { target = lanes - 2 - Math.floor(r() * 2); dir = -1; }
        // pattern styles override the melody contour
        if (style === 'stairs') target = last < 0 ? 0 : (last + (Math.floor(k / 8) % 2 ? lanes - 1 : 1)) % lanes;
        else if (style === 'zigzag') target = [0, 3, 1, 2][k % 4];
        else if (style === 'random') target = Math.floor(r() * lanes);
        k++;
      } else {
        // chord partner: far side from first tile
        target = chosen[0] < lanes / 2 ? lanes - 1 - Math.floor(r() * 2) : Math.floor(r() * 2);
      }
      let pick = free.reduce((b, l) => (Math.abs(l - target) < Math.abs(b - target) || (Math.abs(l - target) === Math.abs(b - target) && r() < 0.5)) ? l : b, free[0]);
      if (c === 0 && pick === last && free.length > 1 && ev.t - lastT < 0.5) {
        const alt = free.filter(l => l !== last);
        pick = alt.reduce((b, l) => Math.abs(l - target) < Math.abs(b - target) ? l : b, alt[0]);
      }
      chosen.push(pick);
      free.splice(free.indexOf(pick), 1);
    }
    chosen.forEach((l, i) => {
      const d = ev.d && i === 0 ? ev.d : 0;
      busyUntil[l] = ev.t + Math.max(d, tileDur);
      const n = { t: +ev.t.toFixed(3), l };
      if (d) n.d = +d.toFixed(3);
      if (ev.pitches) n.p = ev.pitches[i] ?? ev.pitches[0];
      out.push(n);
    });
    last = chosen[0]; lastT = ev.t; if (ev.p != null) lastP = ev.p;
  }
  return out;
}

// Full auto tile: analysis → notes. range = [start, end] seconds to fill (optional).
export async function autoTile(features, { difficulty = 'normal', holds = true, seed = 7, range = null, bpm: forcedBpm, offset: forcedOffset, tileDur = 0.24, style = 'melody' } = {}) {
  const D = DIFFICULTIES.find(d => d.id === difficulty) || DIFFICULTIES[1];
  const { flux, centroid, rms, fps, duration } = features;
  const nf = normalizeArr(Float32Array.from(flux));
  const tempo = forcedBpm ? { bpm: forcedBpm, offset: forcedOffset || 0 } : estimateTempo(nf, fps);
  const beat = 60 / tempo.bpm;

  // Adaptive threshold peak picking.
  const W = Math.round(fps * 0.5);
  const peaks = [];
  const mean = new Float32Array(nf.length), sd = new Float32Array(nf.length);
  {
    let s = 0, s2 = 0; const half = Math.round(W / 2);
    const pre = new Float64Array(nf.length + 1), pre2 = new Float64Array(nf.length + 1);
    for (let i = 0; i < nf.length; i++) { pre[i + 1] = pre[i] + nf[i]; pre2[i + 1] = pre2[i] + nf[i] * nf[i]; }
    for (let i = 0; i < nf.length; i++) {
      const a = Math.max(0, i - half), b = Math.min(nf.length, i + half + 1), n = b - a;
      s = (pre[b] - pre[a]) / n; s2 = (pre2[b] - pre2[a]) / n;
      mean[i] = s; sd[i] = Math.sqrt(Math.max(0, s2 - s * s));
    }
  }
  let rmsMax = 0; for (const v of rms) rmsMax = Math.max(rmsMax, v);
  for (let i = 2; i < nf.length - 2; i++) {
    const v = nf[i];
    if (v > nf[i - 1] && v >= nf[i + 1] && v > nf[i - 2] && v >= nf[i + 2] && v > mean[i] + 0.35 * sd[i] && v > 0.04 && rms[i] > rmsMax * 0.03) {
      peaks.push({ t: i / fps, s: v - mean[i], f: i });
    }
  }
  // Snap to grid
  const sub = beat / D.grid;
  const snapped = [];
  for (const p of peaks) {
    const g = tempo.offset + Math.round((p.t - tempo.offset) / sub) * sub;
    const onBeat = Math.abs(((g - tempo.offset) / beat) - Math.round((g - tempo.offset) / beat)) < 0.01;
    const t = Math.abs(g - p.t) < sub * 0.45 ? g : p.t;
    snapped.push({ ...p, t, s: p.s * (onBeat ? 1.25 : 1) });
  }
  // Merge duplicates (same grid slot): keep strongest
  snapped.sort((a, b) => a.t - b.t);
  const merged = [];
  for (const p of snapped) {
    const lastP = merged[merged.length - 1];
    if (lastP && Math.abs(lastP.t - p.t) < 0.03) { if (p.s > lastP.s) merged[merged.length - 1] = p; }
    else merged.push(p);
  }
  // Density: greedily accept strongest peaks respecting minGap, until nps target.
  const startT = range ? range[0] : 0.4, endT = range ? range[1] : duration - 0.6;
  const pool = merged.filter(p => p.t >= startT && p.t <= endT);
  const target = Math.round((endT - startT) * D.nps);
  const order = [...pool].sort((a, b) => b.s - a.s);
  const accepted = [];
  const ok = (t) => { for (const a of accepted) if (Math.abs(a.t - t) < D.minGap - 1e-6) return false; return true; };
  for (const p of order) { if (accepted.length >= target) break; if (ok(p.t)) accepted.push(p); }
  // Fill silent stretches on the beat grid so the chart never goes dead for long.
  accepted.sort((a, b) => a.t - b.t);
  const filled = [...accepted];
  for (let i = 0; i <= accepted.length; i++) {
    const a = i === 0 ? startT : accepted[i - 1].t, b = i === accepted.length ? endT : accepted[i].t;
    if (b - a > beat * 2.5) {
      for (let t = tempo.offset + Math.ceil((a + beat - tempo.offset) / beat) * beat; t < b - beat * 0.6; t += beat) {
        const fi = Math.min(rms.length - 1, Math.round(t * fps));
        if (rms[fi] > rmsMax * 0.05) filled.push({ t, s: 0.1, f: fi });
      }
    }
  }
  filled.sort((a, b) => a.t - b.t);
  // Strength ranking for chords
  const sorted = [...filled].map(p => p.s).sort((a, b) => b - a);
  const chordCut = D.chord > 0 ? sorted[Math.floor(sorted.length * D.chord)] ?? Infinity : Infinity;
  const r = rng(seed);
  // centroid → pitch 0..1 (log scale 200..4000Hz)
  const pitchAt = (fi) => {
    let c = 0, n = 0; for (let k = fi; k < Math.min(centroid.length, fi + 4); k++) { c += centroid[k]; n++; }
    c = n ? c / n : 800;
    return Math.max(0, Math.min(1, (Math.log2(Math.max(200, c)) - Math.log2(200)) / (Math.log2(4000) - Math.log2(200))));
  };
  const events = filled.map((p, i) => {
    const next = filled[i + 1];
    const gap = next ? next.t - p.t : endT - p.t;
    const ev = { t: p.t, p: pitchAt(p.f), count: p.s >= chordCut && gap > 0.18 ? 2 : 1 };
    if (holds && gap >= beat * 0.95 && ev.count === 1) {
      // sustain check: rms stays above 55% of onset level for most of the gap
      const f0 = p.f, f1 = Math.min(rms.length - 1, Math.round((p.t + gap * 0.8) * fps));
      let sustain = 0, n = 0;
      for (let k = f0; k <= f1; k++) { sustain += rms[k] > rms[f0] * 0.5 ? 1 : 0; n++; }
      if ((n && sustain / n > 0.75 && r() < D.hold * 1.2) || r() < D.hold * 0.2) ev.d = Math.min(3, Math.max(beat, gap - beat * 0.5));
    }
    return ev;
  });
  const notes = assignLanes(events, { tileDur, seed, style });
  return { notes, bpm: tempo.bpm, offset: +tempo.offset.toFixed(3), duration };
}

// Difficulty rating 1..5 from note density.
export function rateDifficulty(notes, duration) {
  if (!notes.length || !duration) return 1;
  const span = Math.max(1, (notes[notes.length - 1].t - notes[0].t) || duration);
  const nps = notes.length / span;
  return Math.max(1, Math.min(5, Math.round(nps / 1.2)));
}
