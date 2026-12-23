package com.yblig.masterankicau;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Bridge between the web player and PlaybackService (foreground service + media notification). */
@CapacitorPlugin(name = "KeepAlive")
public class KeepAlivePlugin extends Plugin {
    static KeepAlivePlugin instance;
    private boolean asked = false;
    private final Handler main = new Handler(Looper.getMainLooper());

    @Override
    public void load() { instance = this; }

    static void emit(String action) {
        KeepAlivePlugin p = instance;
        if (p == null) return;
        JSObject d = new JSObject();
        d.put("action", action);
        p.notifyListeners("action", d, true);
    }

    @PluginMethod
    public void update(PluginCall call) {
        if (!asked && Build.VERSION.SDK_INT >= 33 && getActivity() != null) {
            asked = true;
            if (getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                getActivity().requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 7301);
            }
        }
        final String title = call.getString("title", "Putarin");
        final String artist = call.getString("artist", "");
        final boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", true));
        final String cover = call.getString("cover", "");
        main.post(() -> {
            try {
                PlaybackService svc = PlaybackService.instance;
                if (svc != null) {
                    svc.apply(title, artist, playing, cover);
                } else if (playing) {
                    Intent i = new Intent(getContext(), PlaybackService.class);
                    i.setAction(PlaybackService.ACTION_UPDATE);
                    i.putExtra("title", title);
                    i.putExtra("artist", artist);
                    i.putExtra("playing", true);
                    i.putExtra("cover", cover);
                    if (Build.VERSION.SDK_INT >= 26) getContext().startForegroundService(i);
                    else getContext().startService(i);
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("service: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void keepScreen(PluginCall call) {
        final boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        main.post(() -> {
            if (getActivity() != null) {
                if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            getContext().stopService(new Intent(getContext(), PlaybackService.class));
            call.resolve();
        });
    }
}
