// Vocal / background separation with the UVR MDX-Net Inst HQ 4 model (ONNX).
// The model predicts the instrumental (background) spectrogram; vocals are the
// mixture minus the background. Port of UVR's demix_base chunking.
import { makeSTFT } from './dsp.js';

export const SEP_FAST = {
  url: 'https://huggingface.co/LeeAeron/uvr_mdx-net/resolve/main/UVR_MDXNET_1_9703.onnx',
  bytes: 29704436,
  nfft: 6144, hop: 1024, dimF: 2048, dimT: 256, compensate: 1.035, primary: 'vocals',
  credit: 'UVR-MDX-NET 1 9703 — Ultimate Vocal Remover (Anjok07, aufr33), MIT'
};

export const SEP_MODEL = {
  primary: 'instrumental',
  url: 'https://huggingface.co/aaatmy/uvr-mdx-net-onnx/resolve/main/UVR-MDX-NET-Inst_HQ_4.onnx',
  bytes: 59074342,
  nfft: 5120, hop: 1024, dimF: 2560, dimT: 256, compensate: 1.019,
  credit: 'UVR-MDX-NET Inst HQ 4 — Ultimate Vocal Remover (Anjok07, aufr33), MIT'
};

/**
 * @param session ort.InferenceSession for the MDX model
 * @param ort     the onnxruntime module (web or node)
 * @param left,right Float32Array at 44100 Hz
 * @param onProgress (fraction 0..1)
 * @returns {bgL,bgR,voL,voR}
 */
export async function separate(session, ort, left, right, onProgress = () => {}, shouldStop = () => false, model = SEP_MODEL) {
  const { nfft, hop, dimF, dimT, compensate } = model;
  const chunk = hop * (dimT - 1);
  const trim = nfft / 2;
  const gen = chunk - 2 * trim;
  const L = left.length;
  const n = Math.ceil(L / gen) || 1;
  const total = n * gen + 2 * trim;
  const mixL = new Float32Array(total), mixR = new Float32Array(total);
  mixL.set(left, trim); mixR.set(right, trim);
  const stft = makeSTFT(nfft, hop, dimF);
  const bgL = new Float32Array(L), bgR = new Float32Array(L);
  const plane = dimF * dimT;
  const input = new Float32Array(4 * plane);

  for (let i = 0; i < n; i++) {
    if (shouldStop()) throw new Error('stopped');
    const s = i * gen;
    const partL = mixL.subarray(s, s + chunk), partR = mixR.subarray(s, s + chunk);
    const a = stft.forward(partL, dimT), b = stft.forward(partR, dimT);
    input.set(a.re, 0); input.set(a.im, plane); input.set(b.re, 2 * plane); input.set(b.im, 3 * plane);
    // UVR zeroes the three lowest bins
    for (let c = 0; c < 4; c++) for (let f = 0; f < 3; f++) input.fill(0, c * plane + f * dimT, c * plane + (f + 1) * dimT);
    const tensor = new ort.Tensor('float32', input, [1, 4, dimF, dimT]);
    const out = await session.run({ [session.inputNames[0]]: tensor });
    const y = out[session.outputNames[0]].data;
    const oL = stft.inverse(y.subarray(0, plane), y.subarray(plane, 2 * plane), dimT);
    const oR = stft.inverse(y.subarray(2 * plane, 3 * plane), y.subarray(3 * plane, 4 * plane), dimT);
    const dst = i * gen;
    const cnt = Math.min(gen, L - dst);
    for (let k = 0; k < cnt; k++) { bgL[dst + k] = oL[trim + k]; bgR[dst + k] = oR[trim + k]; }
    onProgress((i + 1) / n);
    await new Promise(r => setTimeout(r, 0)); // let the UI breathe
  }
  const oL = new Float32Array(L), oR = new Float32Array(L);
  if (model.primary === 'vocals') {
    // model output is the voice: background = mix - voice
    for (let k = 0; k < L; k++) { const vl = bgL[k] * compensate, vr = bgR[k] * compensate; oL[k] = left[k] - vl; oR[k] = right[k] - vr; bgL[k] = vl; bgR[k] = vr; }
    return { bgL: oL, bgR: oR, voL: bgL, voR: bgR };
  }
  for (let k = 0; k < L; k++) { oL[k] = left[k] - bgL[k] * compensate; oR[k] = right[k] - bgR[k] * compensate; }
  return { bgL, bgR, voL: oL, voR: oR };
}
