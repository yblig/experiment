// hands-worker.js: cari dua telapak tangan, di thread sendiri supaya game dan pelacak mata gak ketahan.
import { HandLandmarker } from './lib/vision_bundle.mjs';
const u = f => new URL('./lib/' + f, import.meta.url).href; let lm, n = 0, sum = 0, avg = 999, tried = false;
const make = delegate => HandLandmarker.createFromOptions({ wasmLoaderPath: u('vision_wasm_module_internal.js'), wasmBinaryPath: u('vision_wasm_module_internal.wasm') },
  { baseOptions: { modelAssetPath: u('hand_landmarker.task'), delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .5, minHandPresenceConfidence: .35, minTrackingConfidence: .3 });
onmessage = async e => {
  if (e.data === 'init') { try { lm = await make('CPU'); postMessage({ ready: true }); } catch (x) { postMessage({ error: String(x?.message || x) }); } return; }
  const { img, t } = e.data, r = [], t0 = performance.now();
  try {
    for (const p of lm.detectForVideo(img, t).landmarks) {
      const d = (a, b) => Math.hypot((p[a].x - p[b].x) * img.width, (p[a].y - p[b].y) * img.height), palm = d(0, 9) || 1;
      const curl = (d(8, 0) + d(12, 0) + d(16, 0) + d(20, 0)) / 4 / palm; // jari nekuk = kepalan
      r.push({ x: 1 - (p[0].x + p[5].x + p[17].x) / 3, y: (p[0].y + p[5].y + p[17].y) / 3, curl, rad: palm / img.width * .95, rv: palm / img.height * .95 });
    }
  } catch { }
  img.close(); const ms = performance.now() - t0; postMessage({ r, ms });
  // kalau CPU-nya lambat, coba GPU sekali; dipakai cuma kalau memang lebih cepat
  if (!tried && ++n > 5) { sum += ms; if (n === 17) { avg = sum / 12; tried = true; if (avg > 55) { const old = lm; try { lm = await make('GPU'); lm.old = old; n = -4; sum = 0; } catch { lm = old; } } } }
  else if (lm.old && ++n > 0) { sum += ms; if (n === 10) { const o = lm.old; if (sum / 10 > avg) { lm.close(); lm = o; } else { lm.old = null; o.close(); } } }
};
