# Ketikin
Keyboard Android (IME native Kotlin). Papannya digambar di canvas, aplikasi setelannya Compose.

- App id `com.yblig.ketikin` dan `app/sideload.keystore` jangan diganti, nanti update gak bisa nimpa.
- `KetikinService` otaknya. Teks dari layar dan keyboard fisik sama-sama masuk lewat `ketik()`. Mode translate dan cari emoji nyegat di situ.
- `Papan` papan ketik, `Akar` bar + semua panel, `Setelan` semua setelan + 13 tema, `Suara` 24 bungkus suara lewat SoundPool.
- Keyboard fisik: `onKeyDown` yang bunyi. Yang muncul di layar diatur `Setelan.fisik` (bar, penuh, sembunyi). `FisikService` (aksesibilitas) opsional buat bunyi di semua aplikasi.
- Translate: ML Kit, jalan di HP. Bahasa gaul dibakuin dulu di `Terjemah.GAUL`.
- Dikte: SpeechRecognizer Google, media dibisuin 0,9 detik biar gak "teneng".
- Teks jadi suara: TextToSpeech, dijadiin M4A, dikirim lewat ACTION_SEND ke WhatsApp.
- Aksen aplikasi ngikut warna switch yang dipilih.
- `tools/suara.py` dan `tools/data.py` bikin ulang aset. `./gradlew testDebugUnitTest` ngegambar semua tampilan ke `gambar/`. `ketikin-tes.yml` nyoba di emulator tablet.
- Kredit suara (kbsim MIT, Mechvibes CC BY 4.0), kamus (wordfreq CC BY-SA 4.0), emoji (Unicode CLDR), font (OFL). Kredit di tab Suara jangan dihapus.
