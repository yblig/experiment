package com.yblig.detikin;

import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import android.os.Build;
import android.os.SystemClock;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

@CapacitorPlugin(name = "Akurat")
public class AkuratPlugin extends Plugin {
    private static final String[] SERVERS = {
        "time.google.com", "time.cloudflare.com", "time.android.com", "id.pool.ntp.org"
    };
    private static final long NTP_TO_UNIX = 2208988800L;

    private static class Sample {
        double offset, rtt;
        String server;
    }

    @PluginMethod
    public void battery(PluginCall call) {
        Context c = getContext();
        Intent i = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        BatteryManager bm = (BatteryManager) c.getSystemService(Context.BATTERY_SERVICE);
        if (i == null || bm == null) { call.reject("battery unavailable"); return; }
        int status = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
        JSObject o = new JSObject();
        o.put("level", i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) * 100.0 / Math.max(1, i.getIntExtra(BatteryManager.EXTRA_SCALE, 100)));
        o.put("charging", status == BatteryManager.BATTERY_STATUS_CHARGING);
        o.put("full", status == BatteryManager.BATTERY_STATUS_FULL);
        o.put("plugged", i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0));
        o.put("temp", i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0);
        o.put("mv", i.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0));
        o.put("cycles", i.getIntExtra("android.os.extra.CYCLE_COUNT", 0));
        o.put("counter", clean(bm.getLongProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER)));
        o.put("current", clean(bm.getLongProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW)));
        if (Build.VERSION.SDK_INT >= 28) o.put("toFullMs", bm.computeChargeTimeRemaining());
        call.resolve(o);
    }

    private static long clean(long v) {
        return (v == Long.MIN_VALUE || v == Integer.MIN_VALUE) ? 0 : v;
    }

    @PluginMethod
    public void syncTime(PluginCall call) {
        new Thread(() -> {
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
            if (best.isEmpty()) { call.reject("offline"); return; }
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
            JSObject o = new JSObject();
            o.put("offset", pick.offset);
            o.put("error", pick.rtt / 2);
            o.put("server", pick.server);
            o.put("servers", best.size());
            call.resolve(o);
        }).start();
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

    @PluginMethod
    public void keepAwake(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", true));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }
}
