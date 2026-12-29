package com.yblig.detikin;

import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.os.BatteryManager;
import android.os.Build;
import com.getcapacitor.JSObject;

/** Satu pembaca baterai buat aplikasi dan overlay, biar patokannya sama. */
final class Pemantau {
    static final Baterai B = new Baterai();
    static boolean ngecas;
    private static boolean dimuat;

    static synchronized JSObject baca(Context c) {
        c = c.getApplicationContext();
        SharedPreferences p = c.getSharedPreferences("baterai", Context.MODE_PRIVATE);
        if (!dimuat) {
            dimuat = true;
            B.aPct = p.getFloat("aPct", -1); B.aUah = p.getFloat("aUah", 0);
            B.rPct = p.getFloat("rPct", -1); B.rUah = p.getFloat("rUah", 0);
            B.cap = p.getFloat("cap", 0);
        }
        Intent i = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        BatteryManager bm = (BatteryManager) c.getSystemService(Context.BATTERY_SERVICE);
        if (i == null || bm == null) return null;
        int status = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
        int level = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) * 100 / Math.max(1, i.getIntExtra(BatteryManager.EXTRA_SCALE, 100));
        B.update(level, bersih(bm.getLongProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER)));
        if (B.berubah) {
            B.berubah = false;
            p.edit().putFloat("aPct", (float) B.aPct).putFloat("aUah", (float) B.aUah)
                .putFloat("rPct", (float) B.rPct).putFloat("rUah", (float) B.rUah).putFloat("cap", (float) B.cap).apply();
        }
        ngecas = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL;
        JSObject o = new JSObject();
        o.put("level", level);
        o.put("pct", B.pct);
        o.put("exact", B.pas);
        o.put("uah", B.uah);
        o.put("cap", B.muat);
        o.put("belajar", B.cap > 0);
        o.put("charging", status == BatteryManager.BATTERY_STATUS_CHARGING);
        o.put("full", status == BatteryManager.BATTERY_STATUS_FULL);
        o.put("temp", i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0);
        o.put("mv", i.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0));
        o.put("cycles", i.getIntExtra("android.os.extra.CYCLE_COUNT", 0));
        double arus = Math.abs((double) bersih(bm.getLongProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW)));
        o.put("ma", arus < 20000 ? arus : arus / 1000);   // Samsung sering ngasih mA, bukan uA
        if (Build.VERSION.SDK_INT >= 28) o.put("toFullMs", bm.computeChargeTimeRemaining());
        return o;
    }

    private static long bersih(long v) {
        return (v == Long.MIN_VALUE || v == Integer.MIN_VALUE) ? 0 : v;
    }
}
