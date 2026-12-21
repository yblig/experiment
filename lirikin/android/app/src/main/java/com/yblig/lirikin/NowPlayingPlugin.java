package com.yblig.lirikin;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.SystemClock;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

@CapacitorPlugin(name = "NowPlaying")
public class NowPlayingPlugin extends Plugin {

    private boolean hasAccess() {
        Context c = getContext();
        return NotificationManagerCompat.getEnabledListenerPackages(c).contains(c.getPackageName());
    }

    private MediaController pick() {
        if (!hasAccess()) return null;
        Context c = getContext();
        MediaSessionManager m = (MediaSessionManager) c.getSystemService(Context.MEDIA_SESSION_SERVICE);
        if (m == null) return null;
        List<MediaController> list;
        try {
            list = m.getActiveSessions(new ComponentName(c, NowPlayingListener.class));
        } catch (SecurityException e) { return null; }
        if (list == null || list.isEmpty()) return null;
        MediaController best = null;
        for (MediaController mc : list) {
            PlaybackState s = mc.getPlaybackState();
            boolean playing = s != null && s.getState() == PlaybackState.STATE_PLAYING;
            boolean spotify = "com.spotify.music".equals(mc.getPackageName());
            if (playing && spotify) return mc;
            if (playing && best == null) best = mc;
        }
        if (best != null) return best;
        for (MediaController mc : list) if ("com.spotify.music".equals(mc.getPackageName())) return mc;
        return list.get(0);
    }

    @PluginMethod
    public void access(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", hasAccess());
        call.resolve(r);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) {
            Intent i = new Intent(Settings.ACTION_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
        call.resolve();
    }

    @PluginMethod
    public void openAppInfo(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void openSpotify(PluginCall call) {
        Intent i = getContext().getPackageManager().getLaunchIntentForPackage("com.spotify.music");
        JSObject r = new JSObject();
        if (i != null) { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); r.put("ok", true); }
        else r.put("ok", false);
        call.resolve(r);
    }

    @PluginMethod
    public void state(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", hasAccess());
        MediaController mc = pick();
        if (mc == null) { r.put("active", false); call.resolve(r); return; }
        r.put("active", true);
        r.put("pkg", mc.getPackageName());
        MediaMetadata md = mc.getMetadata();
        if (md != null) {
            r.put("title", md.getString(MediaMetadata.METADATA_KEY_TITLE));
            String artist = md.getString(MediaMetadata.METADATA_KEY_ARTIST);
            if (artist == null) artist = md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST);
            r.put("artist", artist);
            r.put("album", md.getString(MediaMetadata.METADATA_KEY_ALBUM));
            r.put("duration", md.getLong(MediaMetadata.METADATA_KEY_DURATION));
        }
        PlaybackState s = mc.getPlaybackState();
        if (s != null) {
            boolean playing = s.getState() == PlaybackState.STATE_PLAYING;
            long pos = s.getPosition();
            if (playing && s.getLastPositionUpdateTime() > 0) {
                pos += (long) ((SystemClock.elapsedRealtime() - s.getLastPositionUpdateTime()) * s.getPlaybackSpeed());
            }
            r.put("playing", playing);
            r.put("position", pos);
            r.put("speed", s.getPlaybackSpeed());
        }
        call.resolve(r);
    }

    @PluginMethod
    public void control(PluginCall call) {
        MediaController mc = pick();
        if (mc == null) { call.reject("no session"); return; }
        MediaController.TransportControls t = mc.getTransportControls();
        String a = call.getString("action", "");
        switch (a) {
            case "play": t.play(); break;
            case "pause": t.pause(); break;
            case "next": t.skipToNext(); break;
            case "prev": t.skipToPrevious(); break;
            case "seek": t.seekTo(call.getLong("ms", 0L)); break;
        }
        call.resolve();
    }
}
