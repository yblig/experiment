// motion-worker.js: baca arah gerakan di sisi kiri dan kanan gambar kecil 96x64. Super ringan, jadi tetap 30x per detik
// walau pelacak tangannya lemot, dan gak peduli tangannya ngeblur, cuma jari, atau cuma lengan.
const W = 96, H = 64, c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); let hist = []; const D = 17;
onmessage = e => {
  const { img, face, hand, dt } = e.data; g.drawImage(img, 0, 0, W, H); img.close(); const d = g.getImageData(0, 0, W, H).data, cur = new Float32Array(W * H);
  for (let i = 0; i < cur.length; i++) cur[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  const out = [{ v: 0, a: 0 }, { v: 0, a: 0 }];
  if (hist.length) {
    const fx = face ? (1 - face.x) * W : W / 2, fw = face ? face.w * W * 1.25 : 0, fy = face ? face.y * H : 0, fh = fw * 1.5; // gambar kamera belum dicermin
    for (let s = 0; s < 2; s++) { // s = 0 tangan kiri = sisi KANAN gambar
      // cuma dilihat di sekitar tempat telapaknya tadi keliatan. Gak ada telapak = gak ada lompatan, jadi kepala atau badan yang gerak gak kehitung
      const q0 = hand?.[s]; if (!q0) { out[s].no = 1; continue; } const x0 = Math.max(0, Math.floor((1 - q0.x - q0.w) * W)), x1 = Math.min(W, Math.ceil((1 - q0.x + q0.w) * W)), px = []; if (x1 - x0 < 6) continue;
      // bandingin sama gambar barusan (gerak cepat), kalau diem bandingin sama 3 gambar lalu (gerak pelan / jari)
      for (const back of [1, 3]) {
        const prev = hist[hist.length - back]; if (!prev) break; px.length = 0;
        for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) { if (fw && Math.abs(x - fx) < fw && y > fy - fh && y < fy + fh) continue; if (Math.abs(cur[y * W + x] - prev[y * W + x]) > 14) px.push(y * W + x); }
        const area = px.length / ((x1 - x0) * H); out[s].a = area; if (px.length < 9 || area > .85) continue;
        const sad = []; for (let k = -D; k <= D; k++) { let e = 0, n = 0; for (const p of px) { const q = p - k * W; if (q < 0 || q >= W * H) continue; e += Math.abs(cur[p] - prev[q]); n++; } sad.push(n > px.length * .5 ? e / n : 1e9); }
        let b = D; for (let k = 0; k < sad.length; k++) if (sad[k] < sad[b]) b = k; if (b !== D && sad[b] < sad[D] * .9) { out[s].v = (b - D) / H / (dt * back); break; } // tinggi gambar per detik, + = turun
      }
    }
  }
  hist.push(cur); if (hist.length > 3) hist.shift(); postMessage(out);
};
