// hands-worker.js: telapak + ujung jari (HandLandmarker). Kalau tangannya gak kebaca, lengannya dicari dari bahu (PoseLandmarker).
import { HandLandmarker, PoseLandmarker } from './lib/vision_bundle.mjs';
const u = f => new URL('./lib/' + f, import.meta.url).href, fs = { wasmLoaderPath: u('vision_wasm_module_internal.js'), wasmBinaryPath: u('vision_wasm_module_internal.wasm') };
let hand, pose, seenT = 0, n = 0, lag = 0, lastT = 0; const ts = t => lastT = Math.max(lastT + 1, t);
onmessage = async e => {
  if (e.data?.init) {
    lag = e.data.lag || 0;
    try {
      hand = await HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: u('hand_landmarker.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .45, minHandPresenceConfidence: .35, minTrackingConfidence: .3 }); postMessage({ ready: true });
      // ?2: pemuat wasm cuma jalan sekali per alamat, jadi model kedua butuh alamat yang beda
      pose = await PoseLandmarker.createFromOptions({ ...fs, wasmLoaderPath: fs.wasmLoaderPath + '?2' }, { baseOptions: { modelAssetPath: u('pose_landmarker_lite.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
    } catch (x) { if (!hand) postMessage({ error: String(x?.message || x) }); else postMessage({ warn: String(x?.message || x) }); }
    return;
  }
  const { img, t } = e.data, r = [], t0 = performance.now(), W = img.width, H = img.height; n++;
  try {
    // dua tangan kebaca: lengan gak usah. Kurang dari dua: gantian sama lengan
    // begitu ada telapak yang kebaca, bahu gak dipakai sama sekali. Baru dicoba lagi kalau 3 detik gak ada telapak
    const usePose = pose && t - seenT > 3000 && n % 3 === 0;
    if (!usePose) {
      const o = hand.detectForVideo(img, ts(t)); o.landmarks.forEach((p, q) => {
        // ukuran diambil dari panjang ATAU lebar telapak, soalnya telapak yang telentang ke arah kamera keliatan pendek
        const d = (a, b) => Math.hypot((p[a].x - p[b].x) * W, (p[a].y - p[b].y) * H), palm = Math.max(d(0, 9), d(5, 17) * 1.25) || 1;
        // tekukan jari dari titik 3D, jadi gak ngaruh telapaknya berdiri atau telentang
        const w = o.worldLandmarks[q], D = (a, b) => Math.hypot(w[a].x - w[b].x, w[a].y - w[b].y, w[a].z - w[b].z), P3 = D(0, 9) || 1, c = i => D(i, 0) / P3, fo = v => Math.max(0, Math.min(1, (1.78 - v) / .72));
        const fg = [Math.max(0, Math.min(1, (1.75 - D(4, 17) / (D(5, 17) || 1)) / .8)), fo(c(8)), fo(c(12)), fo(c(16)), fo(c(20))], tilt = (w[0].y - w[9].y) / P3;
        r.push({ k: 'hand', x: 1 - (p[0].x + p[5].x + p[17].x) / 3, y: (p[0].y + p[5].y + p[17].y) / 3, tip: (p[8].y - p[0].y) * H / palm + fg[1] * .5, fg, tilt, curl: (c(8) + c(12) + c(16) + c(20)) / 4, idx: c(8), rad: palm / W * .95, rv: palm / H * .95 });
      });
      if (r.length) seenT = t;
    } else {
      const p = pose.detectForVideo(img, ts(t)).landmarks[0];
      if (p) { const sh = Math.hypot((p[11].x - p[12].x) * W, (p[11].y - p[12].y) * H) || 1; [[11, 13, 15, 19], [12, 14, 16, 20]].forEach(([s, el, w, ix], i) => { // 0 = kiri, 1 = kanan orangnya
        if ((p[s].visibility ?? 1) < .6) return; const seen = (p[w].visibility ?? 0) > .8 && p[w].y < .97; r.push({ k: 'arm', i, seen, x: 1 - (p[w].x * .6 + p[ix].x * .4), y: p[w].y * .6 + p[ix].y * .4, ey: p[el].y, sy: p[s].y, rad: sh / W * .2, rv: sh / H * .2 }); }); }
    }
  } catch { }
  img.close(); if (lag) await new Promise(q => setTimeout(q, lag)); postMessage({ r, ms: performance.now() - t0 });
};
