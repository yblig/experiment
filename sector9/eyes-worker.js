// eyes-worker.js: deteksi wajah jalan di thread terpisah, jadi game gak ikut patah-patah.
import { FaceLandmarker } from './lib/vision_bundle.mjs';
const u = f => new URL('./lib/' + f, import.meta.url).href; let lm;
onmessage = async e => {
  if (e.data === 'init') {
    try {
      lm = await FaceLandmarker.createFromOptions({ wasmLoaderPath: u('vision_wasm_module_internal.js'), wasmBinaryPath: u('vision_wasm_module_internal.wasm') },
        { baseOptions: { modelAssetPath: u('face_landmarker.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, minFacePresenceConfidence: .4, minTrackingConfidence: .4 });
      postMessage({ ready: true });
    } catch (x) { postMessage({ error: String(x?.message || x) }); }
    return;
  }
  const { img, t } = e.data; let r = null;
  try {
    const o = lm.detectForVideo(img, t), p = o.faceLandmarks[0];
    if (p) {
      const b = {}; for (const c of o.faceBlendshapes[0].categories) b[c.categoryName] = c.score;
      // atas bawah: dari bola mata. Kiri kanan: dari MIRINGNYA kepala (garis antara dua ujung mata), + = miring ke kanan orangnya
      const ey = (b.eyeLookUpLeft + b.eyeLookUpRight - b.eyeLookDownLeft - b.eyeLookDownRight) / 2, W = img.width, H = img.height;
      const roll = -Math.atan2((p[263].y - p[33].y) * H, (p[263].x - p[33].x) * W) * 57.3, w = Math.hypot(p[454].x - p[234].x, (p[454].y - p[234].y) * H / W) || 1;
      r = { x: roll, y: ey, blink: Math.min(b.eyeBlinkLeft, b.eyeBlinkRight), fx: 1 - (p[33].x + p[263].x) / 2, fy: (p[33].y + p[263].y) / 2, fw: w * .5 };
    }
  } catch { }
  img.close(); postMessage({ r });
};
