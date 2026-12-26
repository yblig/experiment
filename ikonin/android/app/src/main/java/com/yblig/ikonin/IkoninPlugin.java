package com.yblig.ikonin;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Shader;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.FileOutputStream;
import java.util.List;
import java.util.UUID;

@CapacitorPlugin(name = "Ikonin")
public class IkoninPlugin extends Plugin {
    private static IkoninPlugin instance;

    @Override
    public void load() { instance = this; }

    @Override
    protected void handleOnDestroy() { if (instance == this) instance = null; }

    static void pinned(String key) {
        IkoninPlugin p = instance;
        if (p != null) p.notifyListeners("pinned", new JSObject().put("key", key), true);
    }

    static Intent launch(String component) {
        return new Intent(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .setComponent(ComponentName.unflattenFromString(component))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
    }

    private static String png(Drawable d, int size) {
        Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        d.setBounds(0, 0, size, size);
        d.draw(c);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, o);
        b.recycle();
        return "data:image/png;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }

    @PluginMethod
    public void listApps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Intent q = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> found = pm.queryIntentActivities(q, 0);
        JSArray apps = new JSArray();
        for (ResolveInfo r : found) {
            if (r.activityInfo.packageName.equals(getContext().getPackageName())) continue;
            try {
                apps.put(new JSObject()
                    .put("id", new ComponentName(r.activityInfo.packageName, r.activityInfo.name).flattenToString())
                    .put("label", String.valueOf(r.loadLabel(pm)))
                    .put("icon", png(r.loadIcon(pm), 96)));
            } catch (Exception ignored) { /* app lagi di-update atau icon rusak */ }
        }
        call.resolve(new JSObject().put("apps", apps));
    }

    @PluginMethod
    public void appIcon(PluginCall call) {
        try {
            ComponentName cn = ComponentName.unflattenFromString(call.getString("id", ""));
            call.resolve(new JSObject().put("icon", png(getContext().getPackageManager().getActivityIcon(cn), 384)));
        } catch (Exception e) { call.reject("Icon app gak kebaca", e); }
    }

    @PluginMethod
    public void support(PluginCall call) {
        boolean s = false, w = false;
        if (Build.VERSION.SDK_INT >= 26) {
            ShortcutManager sm = getContext().getSystemService(ShortcutManager.class);
            s = sm != null && sm.isRequestPinShortcutSupported();
            w = AppWidgetManager.getInstance(getContext()).isRequestPinAppWidgetSupported();
        }
        call.resolve(new JSObject().put("shortcut", s).put("widget", w));
    }

    @PluginMethod
    public void goHome(PluginCall call) {
        getContext().startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    /** Zona aman icon adaptif cuma 72 dari 108, jadi tepinya dipanjangin biar gambar gak kepotong. */
    private static Bitmap adaptive(Bitmap src) {
        int out = 432, in = 288;
        Bitmap b = Bitmap.createBitmap(out, out, Bitmap.Config.ARGB_8888);
        BitmapShader sh = new BitmapShader(src, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
        Matrix m = new Matrix();
        float k = in / (float) src.getWidth();
        m.setScale(k, k);
        m.postTranslate((out - in) / 2f, (out - in) / 2f);
        sh.setLocalMatrix(m);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        p.setShader(sh);
        new Canvas(b).drawRect(0, 0, out, out, p);
        return b;
    }

    @PluginMethod
    public void pin(PluginCall call) {
        if (Build.VERSION.SDK_INT < 26) { call.reject("Butuh Android 8 ke atas"); return; }
        try {
            Context ctx = getContext();
            String id = call.getString("id"), label = call.getString("label"), data = call.getString("image");
            if (id == null || label == null || data == null) { call.reject("Data icon kurang"); return; }
            byte[] raw = Base64.decode(data.substring(data.indexOf(',') + 1), Base64.DEFAULT);
            Bitmap bmp = BitmapFactory.decodeByteArray(raw, 0, raw.length);
            if (bmp == null) { call.reject("Gambar gak kebaca"); return; }
            String key = UUID.randomUUID().toString();
            Intent cb = new Intent(ctx, PinReceiver.class).putExtra("key", key);
            // Mutable: sistem harus bisa nambahin id widget. Aman karena intent-nya eksplisit.
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            boolean ok;
            if ("widget".equals(call.getString("mode"))) {
                cb.putExtra("widget", true);
                try (FileOutputStream f = new FileOutputStream(IconWidget.file(ctx, key))) { f.write(raw); }
                IconWidget.save(ctx, key, id, label);
                PendingIntent pi = PendingIntent.getBroadcast(ctx, key.hashCode(), cb, flags);
                ok = AppWidgetManager.getInstance(ctx).requestPinAppWidget(new ComponentName(ctx, IconWidget.class), null, pi);
            } else {
                Icon icon = Boolean.TRUE.equals(call.getBoolean("adaptive", false))
                    ? Icon.createWithAdaptiveBitmap(adaptive(bmp)) : Icon.createWithBitmap(bmp);
                ShortcutInfo si = new ShortcutInfo.Builder(ctx, key)
                    .setShortLabel(label).setIcon(icon).setIntent(launch(id)).build();
                PendingIntent pi = PendingIntent.getBroadcast(ctx, key.hashCode(), cb, flags);
                ok = ctx.getSystemService(ShortcutManager.class).requestPinShortcut(si, pi.getIntentSender());
            }
            if (ok) call.resolve(new JSObject().put("key", key));
            else call.reject("Home screen HP ini nolak permintaannya");
        } catch (Exception e) { call.reject("Gagal masang: " + e.getMessage(), e); }
    }
}
