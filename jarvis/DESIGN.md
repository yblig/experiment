# Jarvis

Asisten suara buat tablet Samsung (Android 8+). Panggil "Hey Jarvis" kapan aja, dia nyaut, ngerjain, terus jawab.

- **Kuping** (`Kuping.kt`): sherpa-onnx keyword spotter, offline. `assets/kws/*.txt` isinya 724 variasi bunyi "hey/halo/hai/oke jarvis" versi logat Indonesia (hasil nambang dari suara sintetis). User bisa nambah pola sendiri. Mic dipegang sendiri terus dialirin ke Google Speech lewat pipa, jadi gak ada bunyi teneng. Cadangan: Gemini, Whisper small (diunduh dari app), atau mic Google.
- **Otak** (`brain/`): murni JVM, dites di `BrainTest`. 250+ perintah di `Perintah.kt`; di luar itu ke Gemini (`Agen.kt`) kalau ada key, atau Wikipedia.
- **Agen**: baca layar lewat Aksesibilitas, mencet, ngetik, nunjuk. App keuangan diblok, kolom password gak disentuh, tombol beli/hapus/kirim nanya dulu.
- **Mulut** (`Suara.kt`): Supertonic 3 (offline, bahasa Indonesia), cadangan TTS bawaan.
- **CCTV** (`Cctv.kt`): Bali Satu Data + ATCS Denpasar (HLS publik), sisanya YouTube live. Mode freeze atau ngambang.
- **Tampilan**: warna dasar #1A1613, krem #F3EADB, aksen #FFB454 (bisa diganti). Font Bricolage Grotesque. Lampu pijar jadi tanda Jarvis.

Model gak di-commit: `tools/ambil_model.sh`. Lihat UI: `python3 tools/lihat.py /tmp/ui`. Tes di emulator: workflow `jarvis-tes`.
