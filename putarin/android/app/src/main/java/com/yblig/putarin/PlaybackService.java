package com.yblig.putarin;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Keeps Putarin alive while music plays: a media-playback foreground service with a
 * notification (prev / play-pause / next), a MediaSession for lock screen and headset
 * buttons, and wake + wifi locks so the screen turning off does not stop the music.
 */
public class PlaybackService extends Service {
    static final String ACTION_UPDATE = "com.yblig.putarin.UPDATE";
    static final String ACTION_PREV = "com.yblig.putarin.PREV";
    static final String ACTION_TOGGLE = "com.yblig.putarin.TOGGLE";
    static final String ACTION_NEXT = "com.yblig.putarin.NEXT";
    static final String ACTION_STOP = "com.yblig.putarin.STOP";
    static final String CHANNEL = "putarin_playback";
    static final int NOTE_ID = 4101;
    static PlaybackService instance;

    private MediaSession session;
    private PowerManager.WakeLock wake;
    private WifiManager.WifiLock wifi;
    private String title = "Putarin", artist = "", cover = "";
    private boolean playing = true;
    private Bitmap art;
    private final Handler main = new Handler(Looper.getMainLooper());

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Pemutar musik", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
        session = new MediaSession(this, "Putarin");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { KeepAlivePlugin.emit("play"); }
            @Override public void onPause() { KeepAlivePlugin.emit("pause"); }
            @Override public void onSkipToNext() { KeepAlivePlugin.emit("next"); }
            @Override public void onSkipToPrevious() { KeepAlivePlugin.emit("prev"); }
            @Override public void onStop() { KeepAlivePlugin.emit("pause"); }
        });
        session.setActive(true);
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "putarin:playback");
        wake.setReferenceCounted(false);
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            wifi = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "putarin:wifi");
            wifi.setReferenceCounted(false);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String a = intent != null ? intent.getAction() : null;
        if (ACTION_UPDATE.equals(a)) {
            apply(intent.getStringExtra("title"), intent.getStringExtra("artist"), intent.getBooleanExtra("playing", true), intent.getStringExtra("cover"));
        } else {
            goForeground();
            if (ACTION_PREV.equals(a)) KeepAlivePlugin.emit("prev");
            else if (ACTION_NEXT.equals(a)) KeepAlivePlugin.emit("next");
            else if (ACTION_TOGGLE.equals(a)) KeepAlivePlugin.emit(playing ? "pause" : "play");
            else if (ACTION_STOP.equals(a)) { KeepAlivePlugin.emit("pause"); stopSelf(); }
        }
        return START_NOT_STICKY;
    }

    void apply(String t, String ar, boolean pl, String cv) {
        if (t != null) title = t;
        if (ar != null) artist = ar;
        playing = pl;
        if (cv != null && !cv.equals(cover)) { cover = cv; loadArt(cv); }
        try {
            if (playing) {
                if (!wake.isHeld()) wake.acquire(6 * 60 * 60 * 1000L);
                if (wifi != null && !wifi.isHeld()) wifi.acquire();
            } else {
                if (wake.isHeld()) wake.release();
                if (wifi != null && wifi.isHeld()) wifi.release();
            }
        } catch (Exception ignored) { }
        MediaMetadata.Builder mb = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, artist);
        if (art != null) mb.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
        session.setMetadata(mb.build());
        session.setPlaybackState(new PlaybackState.Builder()
            .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS)
            .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
            .build());
        goForeground();
    }

    private void goForeground() {
        Notification n = build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTE_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(NOTE_ID, n);
    }

    private PendingIntent action(String act, int code) {
        Intent i = new Intent(this, PlaybackService.class).setAction(act);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private Notification build() {
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent content = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_music)
            .setContentTitle(title)
            .setContentText(artist)
            .setContentIntent(content)
            .setDeleteIntent(action(ACTION_STOP, 9))
            .setOngoing(playing)
            .setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(new Notification.Action.Builder(Icon.createWithResource(this, android.R.drawable.ic_media_previous), "Sebelumnya", action(ACTION_PREV, 1)).build())
            .addAction(new Notification.Action.Builder(Icon.createWithResource(this, playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play), playing ? "Jeda" : "Putar", action(ACTION_TOGGLE, 2)).build())
            .addAction(new Notification.Action.Builder(Icon.createWithResource(this, android.R.drawable.ic_media_next), "Berikutnya", action(ACTION_NEXT, 3)).build())
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        if (art != null) b.setLargeIcon(art);
        return b.build();
    }

    private void loadArt(final String url) {
        art = null;
        if (url == null || !url.startsWith("http")) return;
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                c.setInstanceFollowRedirects(true);
                InputStream in = c.getInputStream();
                final Bitmap bm = BitmapFactory.decodeStream(in);
                in.close();
                main.post(() -> { if (url.equals(cover) && instance != null) { art = bm; apply(null, null, playing, null); } });
            } catch (Exception ignored) { }
        }).start();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        KeepAlivePlugin.emit("pause");
        stopSelf();
    }

    @Override
    public void onDestroy() {
        instance = null;
        try { if (wake != null && wake.isHeld()) wake.release(); } catch (Exception ignored) { }
        try { if (wifi != null && wifi.isHeld()) wifi.release(); } catch (Exception ignored) { }
        if (session != null) session.release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
