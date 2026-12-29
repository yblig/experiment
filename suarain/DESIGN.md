# Suarain
Aplikasi tablet buat ketik jadi suara, clone suara, rancang suara, dialog, transkrip, dan latih suara.

- `app/` bungkus Android (Java). Modelnya (VoxCPM2, 5 GB) gak muat di tablet, jadi jalan di Colab dan aplikasi nyambung lewat link berkunci.
- `mesin/` server dan tampilannya. Habis ngubah ini, jalanin `python3 tools/nb.py` biar `Suarain.ipynb` ikut baru.
- Clone wajib baca kalimat acak langsung di mic. Jangan diganti jadi upload file.
