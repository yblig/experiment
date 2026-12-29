package com.yblig.detikin;

/**
 * Ngubah persen bulat + isi baterai (mikroampere-jam) jadi persen desimal.
 * Patokan cuma diambil pas persen bulat berubah 1, karena di detik itu
 * persen aslinya pasti ada di batas antara dua angka.
 */
final class Baterai {
    double aPct = -1, aUah, rPct = -1, rUah, cap;   // patokan, patokan awal, kapasitas hasil belajar
    int level = -1;
    boolean berubah;

    // hasil terakhir
    double pct, muat, uah;
    boolean pas;

    static double uah(long c) { return c <= 0 ? 0 : c < 100000 ? c * 1000.0 : c; }   // sebagian HP ngasih mAh

    void update(int lv, long counter) {
        uah = uah(counter);
        pct = lv; pas = false; muat = 0;
        if (uah <= 0 || lv <= 0) { level = lv; return; }
        double kira = uah / ((lv + 0.5) / 100);
        if (cap > 0 && Math.abs(cap / kira - 1) > 0.25) { cap = 0; rPct = aPct = -1; berubah = true; }
        if (level >= 0 && Math.abs(lv - level) == 1) {
            aPct = Math.max(lv, level); aUah = uah;
            if (rPct < 0) { rPct = aPct; rUah = aUah; }
            else {
                double d = aPct - rPct, c = d == 0 ? 0 : (aUah - rUah) / d * 100;
                if (Math.abs(d) >= 3 && c > kira * 0.8 && c < kira * 1.25) cap = c;
            }
            berubah = true;
        }
        level = lv;
        muat = cap > 0 ? cap : kira;
        if (lv >= 100) { pct = 100; pas = true; return; }
        if (aPct >= 0) {
            pct = Math.min(lv + 0.99, Math.max(lv, aPct + (uah - aUah) / muat * 100));
            pas = true;
        }
    }
}
