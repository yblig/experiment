# DOR!
Tembak-tembakan pake kamera HP. Web statis, tanpa build.

- Deteksi orang: MediaPipe EfficientDet-Lite0, jalan di HP masing-masing. Foto ga pernah dikirim, cuma angka warna baju.
- Sambungan: api/r.js di Vercel (aliran SSE + POST), cadangan broker MQTT publik. Room = 5 angka.
- Suara tembakan (CC0, OpenGameArt): Gunshot Sounds, Free Firearm Sound Library, 25 CC0 bang sfx. Sisanya sfx-library dan earshot.
- Model senjata (CC0): Quaternius Ultimate Gun Pack dan Sci-Fi Essentials, GunPack Vol.1, Mini gun. Tekstur: Poly Haven.
- Mode: bebas, tim, battle royale, zombie, naik senjata, buronan (js/modes.js). Senjata granat, api, railgun, lubang hitam, cakar dimodelin sendiri.
- Efek (CC0): Kenney Particle Pack, Smoke Particle Assets, explosion sheet.
