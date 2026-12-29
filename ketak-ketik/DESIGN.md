# Ketak Ketik
Tempat main ngetik dan mainan puas. 45 widget: 3 inti (kotak ketik, keyboard, rak 15 switch), 12 widget bento, 30 mainan layar penuh.

- Warna: salmon #ff8b72, nori #123f4b, nasi #fffaf7, telur #ffc93f, ume #c3204e. Malam = alas nori gelap. Lampu tali yang gantiin.
- Huruf: M PLUS Rounded 1c 500 dan 800, dibundel lokal.
- `web/` sumbernya, sama persis dengan versi web. `sinkron.py` nyalin ke `public/` dan bikin `index.html` aplikasi. `src/main.js` cuma menu bawah, tombol kembali, status bar.
- `web/mesin.js` pegas, suara, kursor lentur, keyboard. `web/widget.js` 12 widget. `web/puas.js` 30 mainan, satu objek satu mainan.
- Kode gembok = jumlah widget x 10 = 450. Kalo nambah widget, ganti juga di `widget.js`.
- Tersimpan di localStorage: switch, volume, gaya kursor, lampu, catatan, rekor.
- Suara: 7 switch dari Mechvibes oleh Hai Nguyen (CC BY 4.0), 8 dari kbsim oleh Thomas Lai (MIT), sisanya Earshot. Kreditnya ada di bawah tab Ketik, jangan dihapus.
- App id com.yblig.ketakketik, jangan diganti.
