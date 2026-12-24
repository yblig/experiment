# Sector-9 (prototipe web)

Game horor 3D di browser. Buka lewat GitHub Pages, tanpa build dan tanpa server backend.

## Upload ke GitHub Pages
1. Bikin repository baru yang **Public**.
2. **Add file > Upload files**, masukin semua isi folder ini. `index.html` harus ada di paling luar, folder `textures`, `sfx` dan `lib` ikut.
3. **Commit changes**.
4. **Settings > Pages**, Source: **Deploy from a branch**, Branch: **main**, folder **/(root)**, terus **Save**.
5. Tunggu 1-2 menit, link muncul di halaman itu: `https://USERNAME.github.io/NAMA-REPO/`

Jangan dibuka langsung dengan klik dua kali `index.html`, karena ES Module butuh http/https.

## Kontrol
| | HP / tablet | Keyboard + mouse |
|---|---|---|
| Survivor maju | analog ke depan, tarik ke belakang, gantian kiri kanan | tahan W (Shift kencang, C pelan) |
| Survivor mundur | tahan analog ke belakang sebentar, dorong ke depan | S |
| Lompat | tarik dua analog kencang barengan, atau tombol LOMPAT | Spasi |
| Manjat | kayuh sambil nempel tembok | W ke arah tembok |
| Nengok | geser tengah layar | mouse |
| Gerak kepala | nyalain di menu, liat bidikan buat kalibrasi. Belokin atau miringin kepala = nengok kiri/kanan, dongak/nunduk = lihat atas/bawah. Mata bebas natap layar. **Tengahin** kalau melenceng | sama, R buat tengahin |
| Tangan asli | nyalain TANGAN ASLI di menu, senderin tabletnya: satu ayunan dari atas ke bawah = satu lompatan, dikepal = mundur, sabet samping = cakar, kepal pas deket = tangkep | sama |
| Dada-dada | tombol DADA, atau tahan analog di atas terus goyang kiri kanan | G |
| Monster nangkep pelari | AMBIL pas deket, terus geser jari di badannya: pelan = robek tipis, kenceng = dalem | E, terus klik-geser |
| Ambil / buka gerbang | tombol yang muncul | E |
| Monster | jalan pakai tangan juga (dua analog), CAKAR, SONAR | WASD, klik atau F, Q |

## Isi file
- `index.html`, `style.css`: menu, HUD, analog
- `main.js`: peta, cahaya, aturan ronde, panel tes, game loop
- `player.js`: input, fisika, gerak tangan, gerak Monster
- `combat.js`: HP bertahap, darah, sonar, AI Monster, bot Survivor
- `net.js`: main bareng pakai kode room (WebRTC lewat PeerJS, maksimal 4 orang)
- `voice.js`, `voice-worklet.js`: voice chat dengan pengubah nada (pelari cempreng, monster berat). Mulut ngikutin suara, mata membesar kalau teriak
- `hands.js`, `hands-worker.js`: pelacak telapak dan tiap jari, plus lengan dari bahu kalau telapaknya gak kebaca
- `motion-worker.js`: deteksi ayunan ringan dari gerakan gambar, tetap jalan walau perangkatnya lemot
- `eyes.js`, `eyes-worker.js`: pelacak mata dan wajah pakai kamera depan. Gambar kamera cuma diolah di perangkat, gak dikirim ke mana-mana
- `lib/`: PeerJS (MIT), MediaPipe Tasks Vision + model Face, Hand, dan Pose Landmarker (Google, Apache 2.0)
- `audio.js`: pemutar suara (posisi, jarak, gema), sintesis cuma jadi cadangan
- `sfx/`: rekaman asli, dirakit dari earshot (rekaman domain publik) dan sfx-library (CC0)
- `textures/`: foto tekstur dari [Poly Haven](https://polyhaven.com), dan [ambientCG](https://ambientcg.com), lisensi CC0

Ganti denah: ubah array `MAP` di `main.js`.
