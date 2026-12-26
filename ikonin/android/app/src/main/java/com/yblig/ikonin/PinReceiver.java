package com.yblig.ikonin;

import android.appwidget.AppWidgetManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class PinReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent i) {
        String key = i.getStringExtra("key");
        if (key == null) return;
        if (i.getBooleanExtra("widget", false)) {
            int w = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
            if (w != AppWidgetManager.INVALID_APPWIDGET_ID) IconWidget.bind(ctx, w, key);
        }
        IkoninPlugin.pinned(key);
    }
}
