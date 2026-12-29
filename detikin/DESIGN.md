# Detikin
Jam akurat sampai detik/milidetik (NTP) dan persen baterai sampai desimal.

Seluruh layar adalah baterainya: tinggi cairan = persen baterai. Angka digambar dua kali (di atas dan di dalam cairan) jadi warnanya kebalik tepat di garis air.

- Jam: plugin native `Akurat.syncTime` nanya 4 server NTP lewat UDP, ambil sampel dengan RTT terkecil. `Date.now() + offset`. Sinkron ulang tiap 10 menit, pas app dibuka lagi, dan kalau jam HP diubah.
- Baterai: Android cuma ngasih persen bulat. `CHARGE_COUNTER` ngasih isi baterai dalam mikroampere-jam. Pas persen bulat berubah, titik itu jadi patokan (batas persen pasti), lalu desimal dihitung dari selisih muatan. Belum ada patokan = desimal gak ditampilin. Hasil selalu dijepit di dalam persen resmi HP.
- Warna: biru (biasa), hijau (ngecas), merah (<= 20%). Mode terang/gelap.
- Font: Big Shoulders Display (angka), Figtree (teks).
- Suara: tap, toggle, detik (mati dari awal). Dari sfx-library (CC0).
- Disimpan: setelan, patokan baterai, kapasitas hasil belajar.
- Overlay: `OverlayService` (layanan aksesibilitas, gak baca layar) ngegambar kotak jam + baterai persis di atas status bar. Setelan di prefs "overlay".
- Tes: `bash tools/tes-baterai.sh` dan workflow `detikin-tes.yml` (emulator).
