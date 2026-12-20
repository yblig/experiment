# Dubbingin — app dubbing (Android, landscape, tablet-first)

Interpretasi: user masukin video (atau link YouTube sebagai sumber, file tetap dari HP karena YouTube gak ngizinin download), AI di HP misahin suara ngomong vs backsound, ngelompokin suara per karakter, terus user rekam suaranya sendiri per dialog langsung dari mic (bukan upload MP3). Hasil di-export jadi video dan bisa diupload ke Workshop online.

## Alur
Home (proyek) → Pilih video → Process (download model sekali, pisah vokal, deteksi karakter) → Studio → Export → Simpan/Bagikan/Upload Workshop.

## AI (jalan di WebView, onnxruntime-web, WebGPU kalau ada, fallback CPU)
- Pemisah: UVR-MDX-NET Inst HQ 4 (ONNX, 59 MB, HuggingFace aaatmy/uvr-mdx-net-onnx). Port demix_base UVR, STFT n_fft 5120 hop 1024.
- Deteksi bicara: pyannote segmentation 3.0 (6 MB), window 10 s.
- Sidik suara: WeSpeaker ResNet34-LM (26 MB) + fbank Kaldi 80 mel, clustering agglomerative (threshold diatur user / jumlah karakter dipaksa).
- Model dicache di Cache API ("dubbingin-models-v1").

## Studio
Video + panel karakter + inspector dialog + timeline per karakter (blok garis-garis = belum, solid = udah direkam).
Rekam: putar contoh suara asli dulu (opsional), hitung mundur, rekam pakai AudioWorklet (sinkron sampel), suara asli tetap kedengeran pelan (opsional), auto lanjut dialog berikutnya.
Edit: geser awal/akhir, pindah karakter, sinkron ±50 ms, volume take, hapus, tambah dialog/rekam bebas.

## Workshop
Server Vercel `dubbingin-workshop` (Blob store). /api/upload (token client upload, video maks 60 MB), /api/items GET/POST/DELETE (hapus pakai key yang disimpen di HP).

## Gaya
Gelap "booth rekaman": ink #0c0d16, panel #161827, amber #ffc23d, rec #ff3b5c, cyan #3de0d0. Font Sora + Plus Jakarta Sans. SFX UI dari audio/sfx.json.
