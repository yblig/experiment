package com.yblig.detikin;

import android.accessibilityservice.AccessibilityService;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONObject;

/**
 * Nempelin jam (sampai detik) dan persen baterai desimal di atas status bar.
 * Pakai layanan aksesibilitas karena overlay biasa digambar di bawah ikon status bar.
 * Gak baca isi layar dan gak nerima kejadian apa pun (lihat xml/overlay.xml).
 */
public class OverlayService extends AccessibilityService {
    static OverlayService aktif;

    private final Handler h = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private Lapis v;
    private JSONObject s = new JSONObject();
    private boolean nyala = true, sinkronJalan;
    private long bacaTerakhir = -100000, cobaTerakhir = -100000;

    private final BroadcastReceiver rx = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            String a = String.valueOf(i.getAction());
            switch (a) {
                case Intent.ACTION_SCREEN_OFF: nyala = false; h.removeCallbacks(detak); break;
                case Intent.ACTION_SCREEN_ON: mulai(); break;
                case Intent.ACTION_TIME_CHANGED: Waktu.offset = 0; Waktu.terakhir = -1; cobaTerakhir = -100000; mulai(); break;
                default: Pemantau.baca(c); if (nyala && v != null) v.invalidate();
            }
        }
    };

    private final Runnable detak = new Runnable() {
        @Override public void run() {
            if (!nyala || v == null) return;
            long e = SystemClock.elapsedRealtime();
            if (e - bacaTerakhir >= 4500) { bacaTerakhir = e; Pemantau.baca(OverlayService.this); }
            boolean perlu = Waktu.terakhir < 0 || e - Waktu.terakhir > 30 * 60000;
            if (perlu && !sinkronJalan && e - cobaTerakhir > 30000) {
                cobaTerakhir = e; sinkronJalan = true;
                new Thread(() -> { Waktu.sinkron(); h.post(() -> { sinkronJalan = false; mulai(); }); }).start();
            }
            v.invalidate();
            // bangun lagi pas banget detik berikutnya
            double ms = Waktu.sekarang() % 1000;
            h.postDelayed(this, (long) Math.ceil(1000 - ms) + 1);
        }
    };

    private void mulai() { nyala = true; h.removeCallbacks(detak); h.post(detak); }

    @Override protected void onServiceConnected() {
        if (v != null) return;
        aktif = this;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        muatSetelan(getSharedPreferences("overlay", MODE_PRIVATE).getString("isi", "{}"));
        v = new Lapis(this);
        wm.addView(v, lp());
        IntentFilter f = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
        f.addAction(Intent.ACTION_SCREEN_OFF); f.addAction(Intent.ACTION_SCREEN_ON); f.addAction(Intent.ACTION_TIME_CHANGED);
        registerReceiver(rx, f);
        mulai();
    }

    void muatSetelan(String j) {
        try { s = new JSONObject(j); } catch (Exception e) { s = new JSONObject(); }
        if (v != null) v.invalidate();
    }

    private int tinggiBar() {
        int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
        return id > 0 ? getResources().getDimensionPixelSize(id) : (int) (24 * getResources().getDisplayMetrics().density);
    }

    private WindowManager.LayoutParams lp() {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT, tinggiBar(),
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.START;
        p.setTitle("Detikin");
        if (Build.VERSION.SDK_INT >= 30) {
            p.setFitInsetsTypes(0);
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        } else if (Build.VERSION.SDK_INT >= 28) {
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        return p;
    }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (v != null) wm.updateViewLayout(v, lp());
    }

    private void bongkar() {
        h.removeCallbacksAndMessages(null);
        if (v != null) {
            try { unregisterReceiver(rx); } catch (Exception ignored) {}
            try { wm.removeView(v); } catch (Exception ignored) {}
            v = null;
        }
        if (aktif == this) aktif = null;
    }

    @Override public boolean onUnbind(Intent i) { bongkar(); return super.onUnbind(i); }
    @Override public void onDestroy() { bongkar(); super.onDestroy(); }
    @Override public void onAccessibilityEvent(AccessibilityEvent e) {}
    @Override public void onInterrupt() {}

    private class Lapis extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG), k = new Paint(Paint.ANTI_ALIAS_FLAG);
        private boolean barKeliatan = true, pernahKeliatan;

        Lapis(Context c) {
            super(c);
            p.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
            p.setFontFeatureSettings("tnum");
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        }

        @Override public WindowInsets onApplyWindowInsets(WindowInsets in) {
            if (Build.VERSION.SDK_INT >= 30) {
                barKeliatan = in.isVisible(WindowInsets.Type.statusBars());
                pernahKeliatan |= barKeliatan;
                invalidate();
            }
            return in;
        }

        @Override protected void onDraw(Canvas g) {
            if (s.optBoolean("penuh", true) && pernahKeliatan && !barKeliatan) return;   // lagi nonton atau main game
            float d = getResources().getDisplayMetrics().density, W = getWidth(), H = getHeight();
            float uk = 14 * d * s.optInt("ukuran", 100) / 100f;
            float pad = 7 * d * s.optInt("lebar", 100) / 100f;
            boolean putih = s.optBoolean("putih", false);
            p.setTextSize(uk);

            Calendar c = Calendar.getInstance();
            c.setTimeInMillis((long) Waktu.sekarang());
            int jam = c.get(Calendar.HOUR_OF_DAY);
            if (!s.optBoolean("jam24", true)) jam = jam % 12 == 0 ? 12 : jam % 12;
            String tj = String.format(Locale.ROOT, "%02d:%02d:%02d", jam, c.get(Calendar.MINUTE), c.get(Calendar.SECOND));
            Baterai b = Pemantau.B;
            String tb = b.level < 0 ? "" : b.pas && b.level < 100
                ? String.format(Locale.ROOT, "%.2f%%", Math.floor(b.pct * 100 + 1e-6) / 100).replace('.', ',') : b.level + "%";

            int tinta = putih ? 0xFF10131F : 0xFFFFFFFF;
            int tintaB = Pemantau.ngecas ? (putih ? 0xFF057A45 : 0xFF5CF2A0) : b.level <= 20 ? (putih ? 0xFFC22A08 : 0xFFFF9A80) : tinta;
            float kanan = W - s.optInt("geserBaterai", 10) * d;
            if (s.optBoolean("baterai", true) && !tb.isEmpty()) kanan = kotak(g, tb, kanan - lebar(tb, pad), H, uk, pad, d, putih, tintaB) - 4 * d;
            if (s.optBoolean("jam", true)) {
                float x = s.optBoolean("jamKanan", false) ? kanan - lebar(tj, pad) : s.optInt("geserJam", 10) * d;
                kotak(g, tj, x, H, uk, pad, d, putih, tinta);
            }
        }

        private float lebar(String t, float pad) { return p.measureText(t) + pad * 2; }

        private float kotak(Canvas g, String t, float x, float H, float uk, float pad, float d, boolean putih, int tinta) {
            float t2 = Math.min(H, Math.max(uk * 1.5f, 22 * d)), y = (H - t2) / 2;
            k.setColor(putih ? 0xFFFFFFFF : 0xFF000000);
            g.drawRoundRect(x, y, x + lebar(t, pad), y + t2, t2 * 0.36f, t2 * 0.36f, k);
            p.setColor(tinta);
            Paint.FontMetrics m = p.getFontMetrics();
            g.drawText(t, x + pad, H / 2 - (m.ascent + m.descent) / 2, p);
            return x;
        }
    }
}
