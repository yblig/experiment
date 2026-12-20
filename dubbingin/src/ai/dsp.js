// Signal processing helpers shared by vocal separation and speaker detection.
// Pure JS, no DOM, so it runs in the app (WebView) and in node tests.

// ---------- radix-2 complex FFT (in place) ----------
const r2cache = new Map();
function radix2Plan(n) {
  let p = r2cache.get(n);
  if (p) return p;
  const rev = new Uint32Array(n);
  const bits = Math.log2(n) | 0;
  for (let i = 0; i < n; i++) {
    let r = 0, x = i;
    for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
    rev[i] = r;
  }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(-2 * Math.PI * i / n); sin[i] = Math.sin(-2 * Math.PI * i / n); }
  p = { rev, cos, sin };
  r2cache.set(n, p);
  return p;
}

export function fft2(re, im, inverse = false) {
  const n = re.length;
  const { rev, cos, sin } = radix2Plan(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  const sgn = inverse ? -1 : 1;
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const wr = cos[k * step], wi = sgn * sin[k * step];
        const a = start + k, b = a + half;
        const xr = re[b] * wr - im[b] * wi;
        const xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi;
        re[a] += xr; im[a] += xi;
      }
    }
  }
}

// ---------- FFT of length m * 2^k (m small: 1,3,5,...) ----------
// Splits into m interleaved radix-2 FFTs, then one radix-m combine pass.
export function makeFFT(n) {
  let m = n, p2 = 1;
  while (m % 2 === 0) { m /= 2; p2 *= 2; }
  const subR = Array.from({ length: m }, () => new Float64Array(p2));
  const subI = Array.from({ length: m }, () => new Float64Array(p2));
  const cosN = new Float64Array(n), sinN = new Float64Array(n);
  for (let i = 0; i < n; i++) { cosN[i] = Math.cos(-2 * Math.PI * i / n); sinN[i] = Math.sin(-2 * Math.PI * i / n); }
  // out arrays
  return function fft(inR, inI, outR, outI, inverse = false) {
    const sgn = inverse ? -1 : 1;
    for (let r = 0; r < m; r++) {
      const sr = subR[r], si = subI[r];
      for (let j = 0; j < p2; j++) { sr[j] = inR[j * m + r]; si[j] = inI ? inI[j * m + r] : 0; }
      fft2(sr, si, inverse);
    }
    if (m === 1) { outR.set(subR[0]); outI.set(subI[0]); return; }
    for (let k = 0; k < n; k++) {
      const kk = k % p2;
      let ar = 0, ai = 0;
      for (let r = 0; r < m; r++) {
        const idx = (r * k) % n;
        const wr = cosN[idx], wi = sgn * sinN[idx];
        const xr = subR[r][kk], xi = subI[r][kk];
        ar += xr * wr - xi * wi; ai += xr * wi + xi * wr;
      }
      outR[k] = ar; outI[k] = ai;
    }
  };
}

export function hann(n, periodic = true) {
  const w = new Float64Array(n);
  const d = periodic ? n : n - 1;
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / d);
  return w;
}

// ---------- STFT (torch.stft center=True, reflect pad) ----------
// x: Float32Array. Returns {re, im} as Float32Array [frames][bins] laid out bin-major:
// out[bin * frames + t] (matches the [F, T] model layout).
export function makeSTFT(nfft, hop, keepBins) {
  const fft = makeFFT(nfft);
  const win = hann(nfft, true);
  const bufR = new Float64Array(nfft), bufI = new Float64Array(nfft);
  const oR = new Float64Array(nfft), oI = new Float64Array(nfft);
  const pad = nfft / 2;

  function forward(x, frames) {
    const re = new Float32Array(keepBins * frames), im = new Float32Array(keepBins * frames);
    const L = x.length;
    for (let t = 0; t < frames; t++) {
      const start = t * hop - pad;
      for (let i = 0; i < nfft; i++) {
        let idx = start + i;
        if (idx < 0) idx = -idx;                  // reflect
        else if (idx >= L) idx = 2 * (L - 1) - idx;
        if (idx < 0 || idx >= L) idx = 0;
        bufR[i] = x[idx] * win[i];
      }
      fft(bufR, null, oR, oI);
      for (let f = 0; f < keepBins; f++) { re[f * frames + t] = oR[f]; im[f * frames + t] = oI[f]; }
    }
    return { re, im };
  }

  // Inverse with zero bins above keepBins; overlap-add with window^2 normalisation,
  // then remove the centre padding. Output length = hop * (frames - 1).
  function inverse(re, im, frames) {
    const outLen = nfft + hop * (frames - 1);
    const y = new Float64Array(outLen), wsum = new Float64Array(outLen);
    for (let t = 0; t < frames; t++) {
      bufR.fill(0); bufI.fill(0);
      for (let f = 0; f < keepBins; f++) { bufR[f] = re[f * frames + t]; bufI[f] = im[f * frames + t]; }
      // hermitian mirror
      for (let f = 1; f < nfft / 2; f++) { bufR[nfft - f] = bufR[f]; bufI[nfft - f] = -bufI[f]; }
      bufI[0] = 0; bufI[nfft / 2] = 0;
      fft(bufR, bufI, oR, oI, true);
      const off = t * hop;
      for (let i = 0; i < nfft; i++) { y[off + i] += (oR[i] / nfft) * win[i]; wsum[off + i] += win[i] * win[i]; }
    }
    const len = hop * (frames - 1);
    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) { const w = wsum[i + pad]; out[i] = w > 1e-8 ? y[i + pad] / w : 0; }
    return out;
  }
  return { forward, inverse };
}

// ---------- resampling (linear, with a simple low-pass by box averaging) ----------
export function resample(x, fromRate, toRate) {
  if (fromRate === toRate) return x;
  const ratio = fromRate / toRate;
  const n = Math.floor(x.length / ratio);
  const out = new Float32Array(n);
  const box = Math.max(1, Math.floor(ratio));
  for (let i = 0; i < n; i++) {
    const pos = i * ratio;
    if (box > 1) {
      let s = 0; const st = Math.floor(pos);
      for (let k = 0; k < box && st + k < x.length; k++) s += x[st + k];
      out[i] = s / box;
    } else {
      const i0 = Math.floor(pos), fr = pos - i0;
      out[i] = x[i0] * (1 - fr) + (x[Math.min(i0 + 1, x.length - 1)] || 0) * fr;
    }
  }
  return out;
}

// ---------- Kaldi-style 80-bin fbank (for the WeSpeaker model) ----------
const melCache = new Map();
function melBanks(nBins, nfft, sr) {
  const key = `${nBins}-${nfft}-${sr}`;
  if (melCache.has(key)) return melCache.get(key);
  const mel = f => 1127 * Math.log(1 + f / 700);
  const lo = mel(20), hi = mel(sr / 2), delta = (hi - lo) / (nBins + 1);
  const nfb = nfft / 2, bw = sr / nfft;
  const banks = [];
  for (let b = 0; b < nBins; b++) {
    const l = lo + b * delta, c = l + delta, r = c + delta;
    const w = new Float32Array(nfb);
    for (let j = 0; j < nfb; j++) {
      const m = mel(bw * j);
      if (m > l && m < r) w[j] = m <= c ? (m - l) / (c - l) : (r - m) / (r - c);
    }
    banks.push(w);
  }
  melCache.set(key, banks);
  return banks;
}

export function fbank(wave16k) {
  const sr = 16000, flen = 400, shift = 160, nfft = 512, nMel = 80;
  const nFrames = wave16k.length < flen ? 0 : 1 + Math.floor((wave16k.length - flen) / shift);
  const banks = melBanks(nMel, nfft, sr);
  const win = new Float64Array(flen);
  for (let i = 0; i < flen; i++) win[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (flen - 1));
  const re = new Float64Array(nfft), im = new Float64Array(nfft);
  const feats = new Float32Array(nFrames * nMel);
  const frame = new Float64Array(flen);
  for (let t = 0; t < nFrames; t++) {
    let mean = 0;
    for (let i = 0; i < flen; i++) { frame[i] = wave16k[t * shift + i] * 32768; mean += frame[i]; }
    mean /= flen;
    for (let i = 0; i < flen; i++) frame[i] -= mean;
    for (let i = flen - 1; i > 0; i--) frame[i] -= 0.97 * frame[i - 1];
    frame[0] -= 0.97 * frame[0];
    re.fill(0); im.fill(0);
    for (let i = 0; i < flen; i++) re[i] = frame[i] * win[i];
    fft2(re, im);
    for (let b = 0; b < nMel; b++) {
      const w = banks[b]; let s = 0;
      for (let j = 0; j < nfft / 2; j++) if (w[j]) s += w[j] * (re[j] * re[j] + im[j] * im[j]);
      feats[t * nMel + b] = Math.log(Math.max(s, 1.1920928955078125e-7));
    }
  }
  // cepstral mean normalisation over the whole segment
  for (let b = 0; b < nMel; b++) {
    let m = 0; for (let t = 0; t < nFrames; t++) m += feats[t * nMel + b];
    m /= Math.max(1, nFrames);
    for (let t = 0; t < nFrames; t++) feats[t * nMel + b] -= m;
  }
  return { feats, nFrames };
}
