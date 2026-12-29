package com.yblig.detikin;
public class Tes {
    static final double CAP = 7040000; static double uah = CAP * 0.735, worst; static int bad, seen;
    static Baterai b = new Baterai();
    static void langkah(double d) {
        uah += d; double t = uah / CAP * 100;
        b.update((int) t, Math.round(uah / 1000) * 1000);
        if (b.pas) { seen++; worst = Math.max(worst, Math.abs(b.pct - Math.min(t, 100))); }
        if ((int) b.pct != (int) t) bad++;
    }
    public static void main(String[] a) {
        while (uah > CAP * 0.15) langkah(-300);
        while (uah < CAP) langkah(900);
        Baterai x = new Baterai(); x.update(73, 0);
        System.out.printf("sampel %d salah %d selisih terbesar %.4f kapasitas %.0f%n", seen, bad, worst, b.cap / 1000);
        if (bad > 0 || worst > 0.1 || x.pas || x.pct != 73) { System.out.println("GAGAL"); System.exit(1); }
        System.out.println("LULUS");
    }
}
