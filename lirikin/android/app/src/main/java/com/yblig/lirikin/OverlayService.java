package com.yblig.lirikin;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.app.NotificationCompat;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Floating lyric bubble drawn over other apps (games). Reads the media session itself
 *  and fetches lyrics from lrclib when the song changes, so it keeps working while
 *  the Lirikin activity is closed. */
public class OverlayService extends Service {
    public static volatile boolean running = false, bubbleOn = false, mcOn = false, mcConnected = false;
    private MinecraftLink link;
    private String sentSong = null, sentLine = null; private int gap = 150;
    private static final String CH = "lirikin_overlay";
    private final Handler h = new Handler(Looper.getMainLooper());
    private final ExecutorService ex = Executors.newSingleThreadExecutor();
    private WindowManager wm;
    private WindowManager.LayoutParams lp;
    private LinearLayout box;
    private TextView ttl, cur, nxt;
    private boolean compact = false;
    private String key = "", loading = null;
    private double[] ts; private String[] tx;
    private double offset = 0; private long sleepAt = 0; private float size = 18f;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String act = intent == null ? null : intent.getAction();
        if ("STOP".equals(act)) { keep(false, false); stopSelf(); return START_NOT_STICKY; }
        android.content.SharedPreferences sp = getSharedPreferences("overlay", MODE_PRIVATE);
        boolean wantBubble = "BUBBLE_OFF".equals(act) ? false : "MC".equals(act) ? bubbleOn : "MC_OFF".equals(act) ? bubbleOn : intent == null ? sp.getBoolean("bubble", true) : true;
        boolean wantMc = "MC".equals(act) || (!"MC_OFF".equals(act) && (intent == null ? sp.getBoolean("mc", false) : mcOn));
        if (wantBubble && Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) wantBubble = false;
        bubbleOn = wantBubble; mcOn = wantMc; keep(wantBubble, wantMc);
        goForeground();
        if (!wantBubble && !wantMc) { minecraft(false); stopSelf(); return START_NOT_STICKY; }
        running = true;
        minecraft(wantMc);
        if (intent != null && !"BUBBLE_OFF".equals(act) && !"MC_OFF".equals(act)) {
            size = (float) intent.getDoubleExtra("size", 18.0);
            offset = intent.getDoubleExtra("offset", 0.0);
            sleepAt = intent.getLongExtra("sleepAt", 0L);
            String k = intent.getStringExtra("key");
            if (k != null && !k.isEmpty()) { key = k; setLyrics(intent.getStringExtra("lrc")); }
        }
        if (wantBubble) { if (box == null) makeView(); else applySize(); showBubble(); } else removeView();
        gap = wantMc ? 60 : 150;
        h.removeCallbacks(tick); h.post(tick);
        return START_STICKY;
    }

    private void keep(boolean bubble, boolean mc) { getSharedPreferences("overlay", MODE_PRIVATE).edit().putBoolean("bubble", bubble).putBoolean("mc", mc).apply(); }

    private void removeView() { if (box != null && wm != null) { try { wm.removeView(box); } catch (Exception ignored) {} } box = null; ttl = null; cur = null; nxt = null; }

    /** the bubble steps aside while the lyrics are inside the game */
    private void showBubble() { if (box != null) box.setVisibility(mcConnected ? View.GONE : View.VISIBLE); }

    // ---- Minecraft: lines go into the game as script events, the lyric add-on draws them
    private void minecraft(boolean on) {
        if (!on) { if (link != null) { link.command("scriptevent lirik:mati x"); final MinecraftLink l = link; link = null; new Thread(() -> { SystemClock.sleep(300); l.stop(); }).start(); } mcConnected = false; showBubble(); return; }
        if (link != null) return;
        final MinecraftLink[] me = new MinecraftLink[1];
        me[0] = new MinecraftLink(MinecraftLink.PORT, new MinecraftLink.Listener() {
            @Override public void onLink(boolean c) { h.post(() -> { if (link != me[0]) return; mcConnected = c; sentSong = null; sentLine = null; showBubble(); goForeground(); }); }
            @Override public void onMessage(String j) { h.post(() -> { if (link == me[0]) chat(j); }); }
        });
        link = me[0];
        if (!link.start()) { link = null; mcOn = false; }
    }

    private void chat(String j) {
        try {
            JSONObject o = new JSONObject(j), hd = o.optJSONObject("header"), b = o.optJSONObject("body");
            if (hd == null || b == null || !"PlayerMessage".equals(hd.optString("eventName", b.optString("eventName")))) return;
            JSONObject pr = b.optJSONObject("properties"); String m = b.optString("message", pr == null ? "" : pr.optString("Message")).trim().toLowerCase(java.util.Locale.ROOT);
            if (!m.startsWith("!")) return;
            MediaController mc = NowPlayingPlugin.pick(this); MediaController.TransportControls t = mc == null ? null : mc.getTransportControls();
            switch (m.substring(1).trim()) {
                case "lirik": link.command("scriptevent lirik:menu x"); break;
                case "lanjut": case "next": if (t != null) t.skipToNext(); break;
                case "balik": case "prev": if (t != null) t.skipToPrevious(); break;
                case "jeda": if (t != null) t.pause(); break;
                case "putar": case "play": if (t != null) t.play(); break;
                case "telat": offset += .5; sentLine = null; info(); break;
                case "cepet": offset -= .5; sentLine = null; info(); break;
            }
        } catch (Exception ignored) {}
    }
    private void info() { link.command("scriptevent lirik:info Sync " + (offset > 0 ? "+" : "") + offset + " detik"); }

    /** '@' would be read as a player selector by the game */
    private static String clean(String s) { return s == null ? "" : s.replace('@', '\uFF20').replace('\n', ' ').trim(); }

    private void song(String state, String t, String a) {
        if (link == null || !mcConnected) return;
        try {
            String v = new JSONObject().put("s", state).put("t", clean(t)).put("a", clean(a)).toString();
            if (v.equals(sentSong)) return; sentSong = v; sentLine = null; link.command("scriptevent lirik:lagu " + v);
        } catch (Exception ignored) {}
    }

    private void line(double pos, boolean playing) {
        if (link == null || !mcConnected) return;
        pos += .12; // the way into the game takes about this long
        int li = -1; for (int i = 0; i < ts.length; i++) { if (ts[i] <= pos) li = i; else break; }
        String id = li + (playing ? "p" : "j"); if (id.equals(sentLine)) return; sentLine = id;
        try {
            String n = ""; for (int i = li + 1; i < tx.length; i++) if (!tx[i].isEmpty()) { n = tx[i]; break; }
            double from = li < 0 ? 0 : ts[li], to = li + 1 < ts.length ? ts[li + 1] : from + 6;
            link.command("scriptevent lirik:baris " + new JSONObject().put("c", li < 0 ? "" : clean(tx[li])).put("n", clean(n)).put("d", Math.round((to - from) * 1000)).put("m", Math.round((pos - from) * 1000)).put("p", playing));
        } catch (Exception ignored) {}
    }

    private void goForeground() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null)
            nm.createNotificationChannel(new NotificationChannel(CH, "Lirik mengambang", NotificationManager.IMPORTANCE_LOW));
        int pf = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, OverlayService.class).setAction("STOP"), pf);
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent openPi = open == null ? null : PendingIntent.getActivity(this, 2, open, pf);
        Notification n = new NotificationCompat.Builder(this, CH)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(mcOn ? (mcConnected ? "Lirik nyambung ke Minecraft" : "Nunggu Minecraft") : "Lirik mengambang nyala")
            .setContentText(mcOn ? (mcConnected ? "Liriknya sekarang ada di dalam game." : "Di chat Minecraft ketik /connect 127.0.0.1:" + MinecraftLink.PORT) : "Geser bubble buat mindahin. Tekan Tutup buat matiin.")
            .setOngoing(true).setContentIntent(openPi)
            .addAction(0, "Tutup", stop).build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(7, n);
    }

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private TextView tv(float sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setShadowLayer(6, 0, 2, 0xAA000000); t.setMaxLines(2);
        return t;
    }

    private void applySize() {
        if (cur == null) return;
        cur.setTextSize(TypedValue.COMPLEX_UNIT_SP, size);
        nxt.setTextSize(TypedValue.COMPLEX_UNIT_SP, size * .72f);
    }

    @SuppressLint("ClickableViewAccessibility")
    private void makeView() {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(14), dp(8), dp(14), dp(10));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xE00B0A10); bg.setCornerRadius(dp(18)); bg.setStroke(dp(2), 0xFFE3F20A);
        box.setBackground(bg);
        ttl = tv(11, 0xFFE3F20A, true); cur = tv(size, 0xFFFFFFFF, true); nxt = tv(size * .72f, 0x99FFFFFF, false);
        box.addView(ttl); box.addView(cur); box.addView(nxt);
        int type = Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
        int w = Math.min(dp(420), (int) (getResources().getDisplayMetrics().widthPixels * .6f));
        lp = new WindowManager.LayoutParams(w, WindowManager.LayoutParams.WRAP_CONTENT, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START; lp.x = dp(24); lp.y = dp(60);
        box.setOnTouchListener(new View.OnTouchListener() {
            int sx, sy; float tx0, ty0; long t0;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN: sx = lp.x; sy = lp.y; tx0 = e.getRawX(); ty0 = e.getRawY(); t0 = SystemClock.uptimeMillis(); return true;
                    case MotionEvent.ACTION_MOVE:
                        lp.x = sx + (int) (e.getRawX() - tx0); lp.y = sy + (int) (e.getRawY() - ty0);
                        try { wm.updateViewLayout(box, lp); } catch (Exception ignored) {}
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (Math.abs(e.getRawX() - tx0) < dp(8) && Math.abs(e.getRawY() - ty0) < dp(8) && SystemClock.uptimeMillis() - t0 < 300) {
                            compact = !compact;
                            ttl.setVisibility(compact ? View.GONE : View.VISIBLE);
                            nxt.setVisibility(compact ? View.GONE : View.VISIBLE);
                        }
                        return true;
                }
                return false;
            }
        });
        wm.addView(box, lp);
    }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            try { update(); } catch (Exception ignored) {}
            if (running) h.postDelayed(this, gap);
        }
    };

    private static void set(TextView t, String s) { if (t != null && !s.contentEquals(t.getText())) t.setText(s); }

    private void update() {
        MediaController mc = NowPlayingPlugin.pick(this);
        if (sleepAt > 0 && System.currentTimeMillis() >= sleepAt) {
            if (mc != null) mc.getTransportControls().pause();
            stopSelf(); return;
        }
        if (mc == null || mc.getMetadata() == null) { set(ttl, "Lirikin"); set(cur, "Nunggu lagu diputer..."); set(nxt, ""); song("kosong", "", ""); return; }
        MediaMetadata md = mc.getMetadata();
        String t = md.getString(MediaMetadata.METADATA_KEY_TITLE);
        String a = md.getString(MediaMetadata.METADATA_KEY_ARTIST);
        if (a == null) a = md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST);
        String k = (t == null ? "" : t) + "|" + (a == null ? "" : a);
        if (!k.equals(key)) { key = k; ts = null; tx = null; offset = 0; fetch(t, a, md.getString(MediaMetadata.METADATA_KEY_ALBUM), md.getLong(MediaMetadata.METADATA_KEY_DURATION)); }
        set(ttl, (t == null ? "" : t) + (a == null ? "" : "  ·  " + a));
        song(ts != null ? "ada" : loading != null ? "cari" : "gada", t, a);
        if (ts == null) { set(cur, loading != null ? "Nyari lirik..." : "Liriknya gak ketemu"); set(nxt, ""); return; }
        PlaybackState s = mc.getPlaybackState();
        double pos = 0;
        if (s != null) {
            long p = s.getPosition();
            if (s.getState() == PlaybackState.STATE_PLAYING && s.getLastPositionUpdateTime() > 0)
                p += (long) ((SystemClock.elapsedRealtime() - s.getLastPositionUpdateTime()) * s.getPlaybackSpeed());
            pos = p / 1000.0 + offset;
        }
        line(pos, s != null && s.getState() == PlaybackState.STATE_PLAYING);
        int li = -1;
        for (int i = 0; i < ts.length; i++) { if (ts[i] <= pos) li = i; else break; }
        String c = li >= 0 ? tx[li] : "";
        set(cur, c.isEmpty() ? "\u266A" : c);
        String n = "";
        for (int i = li + 1; i < tx.length; i++) if (!tx[i].isEmpty()) { n = tx[i]; break; }
        set(nxt, n);
    }

    private void setLyrics(String lrc) {
        ts = null; tx = null;
        if (lrc == null || lrc.trim().isEmpty()) return;
        Pattern p = Pattern.compile("\\[(\\d+):(\\d+(?:[.:]\\d+)?)\\]");
        List<Object[]> out = new ArrayList<>();
        for (String raw : lrc.split("\\r?\\n")) {
            Matcher m = p.matcher(raw);
            String text = raw.replaceAll("\\[[^\\]]*\\]", "").trim();
            while (m.find()) {
                double t = Integer.parseInt(m.group(1)) * 60 + Double.parseDouble(m.group(2).replace(':', '.'));
                out.add(new Object[]{t, text});
            }
        }
        if (out.isEmpty()) return;
        Collections.sort(out, (x, y) -> Double.compare((Double) x[0], (Double) y[0]));
        ts = new double[out.size()]; tx = new String[out.size()];
        for (int i = 0; i < out.size(); i++) { ts[i] = (Double) out.get(i)[0]; tx[i] = (String) out.get(i)[1]; }
    }

    private void fetch(final String t, final String a, final String al, final long durMs) {
        final String k = key; loading = k;
        ex.execute(() -> {
            String lrc = null;
            try { lrc = find(t, a, al, durMs / 1000); } catch (Exception ignored) {}
            final String L = lrc;
            h.post(() -> { if (!k.equals(key)) return; loading = null; setLyrics(L); });
        });
    }

    private static String enc(String s) throws Exception { return URLEncoder.encode(s == null ? "" : s, "UTF-8"); }

    private static String get(String path) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL("https://lrclib.net/api/" + path).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(10000);
        c.setRequestProperty("Lrclib-Client", "Lirikin overlay");
        if (c.getResponseCode() != 200) return null;
        StringBuilder b = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
            String line; while ((line = r.readLine()) != null) b.append(line).append('\n');
        }
        return b.toString();
    }

    private static String find(String t, String a, String al, long dur) throws Exception {
        if (t == null) return null;
        String q = "track_name=" + enc(t) + "&artist_name=" + enc(a);
        if (al != null) q += "&album_name=" + enc(al);
        if (dur > 0) q += "&duration=" + dur;
        String body = get("get?" + q);
        if (body != null) {
            JSONObject o = new JSONObject(body);
            if (!o.isNull("syncedLyrics")) return o.getString("syncedLyrics");
        }
        String ct = t.replaceAll("(?i)\\s*[-\u2013]\\s*(\\d{4}\\s*)?(remaster|live|radio|edit|version|mono|stereo|from|feat|sped|slowed).*$", "")
                     .replaceAll("(?i)\\s*[(\\[](feat|with|ft)\\.?[^)\\]]*[)\\]]", "").trim();
        String fa = a == null ? "" : a.split(",|&| feat\\.? | ft\\.? | x ")[0].trim();
        body = get("search?track_name=" + enc(ct) + "&artist_name=" + enc(fa));
        if (body == null) return null;
        JSONArray arr = new JSONArray(body);
        String best = null; long bestD = Long.MAX_VALUE;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.getJSONObject(i);
            if (o.isNull("syncedLyrics")) continue;
            long d = dur > 0 ? Math.abs(o.optLong("duration", 0) - dur) : 0;
            if (d < bestD) { bestD = d; best = o.getString("syncedLyrics"); }
        }
        return best;
    }

    @Override
    public void onDestroy() {
        running = false; bubbleOn = false; mcOn = false; mcConnected = false;
        h.removeCallbacksAndMessages(null);
        if (link != null) { link.stop(); link = null; }
        ex.shutdownNow();
        removeView();
        super.onDestroy();
    }
}
