package com.yblig.detikin;

import android.os.SystemClock;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Nyamain jam ke server NTP. Dipakai bareng sama aplikasi dan overlay. */
final class Waktu {
    private static final String[] SERVERS = {
        "time.google.com", "time.cloudflare.com", "time.android.com", "id.pool.ntp.org"
    };
    private static final long NTP_TO_UNIX = 2208988800L;

    static class Sample {
        double offset, rtt;
        String server;
    }

    static volatile double offset = 0;
    static volatile long terakhir = -1;   // elapsedRealtime pas terakhir berhasil

    static double sekarang() { return System.currentTimeMillis() + offset; }

    /** Jalan di thread lain, bukan UI. null = offline. */
    static synchronized Sample sinkron() {
        ExecutorService pool = Executors.newFixedThreadPool(SERVERS.length);
        List<Sample> best = new ArrayList<>();
        try {
            List<Future<Sample>> jobs = new ArrayList<>();
            for (String s : SERVERS) jobs.add(pool.submit(() -> query(s)));
            for (Future<Sample> f : jobs) {
                try { Sample s = f.get(); if (s != null) best.add(s); } catch (Exception ignored) {}
            }
        } finally {
            pool.shutdownNow();
        }
        if (best.isEmpty()) return null;
        // Buang server yang nyeleneh dari median, lalu pilih yang bolak-baliknya paling cepat.
        List<Double> offs = new ArrayList<>();
        for (Sample s : best) offs.add(s.offset);
        Collections.sort(offs);
        double median = offs.get(offs.size() / 2);
        Sample pick = null;
        for (Sample s : best) {
            if (Math.abs(s.offset - median) > 250) continue;
            if (pick == null || s.rtt < pick.rtt) pick = s;
        }
        offset = pick.offset;
        terakhir = SystemClock.elapsedRealtime();
        return pick;
    }

    private static Sample query(String host) throws Exception {
        InetAddress addr = InetAddress.getByName(host);
        Sample best = null;
        try (DatagramSocket sock = new DatagramSocket()) {
            sock.setSoTimeout(1500);
            for (int n = 0; n < 4; n++) {
                try {
                    byte[] b = new byte[48];
                    b[0] = 0x23; // versi 4, client
                    long nonce = System.nanoTime();
                    for (int k = 0; k < 8; k++) b[40 + k] = (byte) (nonce >>> (56 - 8 * k));
                    DatagramPacket out = new DatagramPacket(b, 48, addr, 123);
                    byte[] r = new byte[48];
                    DatagramPacket in = new DatagramPacket(r, 48);
                    double wall = System.currentTimeMillis();
                    long t0 = SystemClock.elapsedRealtimeNanos();
                    sock.send(out);
                    boolean ok;
                    long t1;
                    do {
                        sock.receive(in);
                        t1 = SystemClock.elapsedRealtimeNanos();
                        ok = in.getLength() >= 48;
                        for (int k = 0; k < 8 && ok; k++) ok = r[24 + k] == b[40 + k];
                    } while (!ok);
                    int stratum = r[1] & 0xff;
                    if ((r[0] & 7) != 4 || (r[0] >> 6 & 3) == 3 || stratum == 0 || stratum > 15) continue;
                    double elapsed = (t1 - t0) / 1e6;
                    double rx = stamp(r, 32), tx = stamp(r, 40);
                    Sample s = new Sample();
                    s.rtt = Math.max(0, elapsed - (tx - rx));
                    s.offset = ((rx - wall) + (tx - (wall + elapsed))) / 2;
                    s.server = host;
                    if (best == null || s.rtt < best.rtt) best = s;
                } catch (java.net.SocketTimeoutException e) {
                    if (n > 0 && best == null) return null;
                }
            }
        }
        return best;
    }

    private static double stamp(byte[] b, int at) {
        long sec = 0, frac = 0;
        for (int k = 0; k < 4; k++) { sec = sec << 8 | (b[at + k] & 0xff); frac = frac << 8 | (b[at + 4 + k] & 0xff); }
        if (sec < NTP_TO_UNIX) sec += 1L << 32; // era NTP berikutnya (2036)
        return (sec - NTP_TO_UNIX) * 1000.0 + frac * 1000.0 / 4294967296.0;
    }
}
