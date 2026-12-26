package com.yblig.ikonin;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.widget.RemoteViews;
import java.io.File;

/** Widget 1x1 yang kelihatan kayak icon app biasa, tanpa lencana kecil di pojok. */
public class IconWidget extends AppWidgetProvider {
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("widgets", Context.MODE_PRIVATE); }

    static File file(Context c, String key) {
        File dir = new File(c.getFilesDir(), "icons");
        dir.mkdirs();
        return new File(dir, key + ".png");
    }

    static void save(Context c, String key, String app, String label) {
        prefs(c).edit().putString("app_" + key, app).putString("label_" + key, label).commit();
    }

    static void bind(Context c, int id, String key) {
        prefs(c).edit().putString("w_" + id, key).commit();
        draw(c, AppWidgetManager.getInstance(c), id);
    }

    private static void draw(Context c, AppWidgetManager m, int id) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.icon_widget);
        String key = prefs(c).getString("w_" + id, null);
        Bitmap b = key == null ? null : BitmapFactory.decodeFile(file(c, key).getPath());
        Intent open;
        if (b != null) {
            v.setImageViewBitmap(R.id.icon, Bitmap.createScaledBitmap(b, 288, 288, true));
            v.setTextViewText(R.id.label, prefs(c).getString("label_" + key, ""));
            open = IkoninPlugin.launch(prefs(c).getString("app_" + key, ""));
        } else {
            v.setImageViewResource(R.id.icon, R.mipmap.ic_launcher);
            v.setTextViewText(R.id.label, "Ikonin");
            open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        }
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, id, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(id, v);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) draw(c, m, id); }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = prefs(c).edit();
        for (int id : ids) {
            String key = prefs(c).getString("w_" + id, null);
            e.remove("w_" + id);
            if (key != null) { file(c, key).delete(); e.remove("app_" + key).remove("label_" + key); }
        }
        e.apply();
    }
}
