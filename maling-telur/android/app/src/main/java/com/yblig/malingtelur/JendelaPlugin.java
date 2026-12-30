package com.yblig.malingtelur;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Outline;
import android.net.Uri;
import android.os.Build;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/** Jendela web kecil di atas game (TikTok, game lain) sama notifikasi temen. Web di jendela ini gak punya akses ke game atau plugin lain. */
@CapacitorPlugin(name = "Jendela")
public class JendelaPlugin extends Plugin {
    private WebView w;
    private FrameLayout box;
    private String host = "";
    private View full;
    private WebChromeClient.CustomViewCallback fullCb;

    private int px(PluginCall c, String k) {
        Double v = c.getDouble(k, 0.0);
        return (int) Math.round(v * getContext().getResources().getDisplayMetrics().density);
    }

    private void layout(PluginCall c) {
        int[] a = new int[2], b = new int[2];
        View root = getActivity().findViewById(android.R.id.content);
        getBridge().getWebView().getLocationInWindow(a);
        root.getLocationInWindow(b);
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(px(c, "w"), px(c, "h"));
        p.leftMargin = px(c, "x") + a[0] - b[0];
        p.topMargin = px(c, "y") + a[1] - b[1];
        box.setLayoutParams(p);
    }

    private boolean blocked(String u) {
        return u == null || !u.toLowerCase(Locale.ROOT).startsWith("https://");
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void make() {
        Context x = getContext();
        box = new FrameLayout(x);
        box.setBackgroundColor(Color.BLACK);
        final float r = 14 * x.getResources().getDisplayMetrics().density;
        box.setOutlineProvider(new ViewOutlineProvider() {
            @Override
            public void getOutline(View v, Outline o) {
                o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), r);
            }
        });
        box.setClipToOutline(true);
        w = new WebView(x);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "").replace("Version/4.0 ", ""));
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true);
        w.setBackgroundColor(Color.BLACK);
        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                // link "buka di aplikasi" (snssdk://, intent://, market://) dicuekin biar gak keluar dari game
                return blocked(q.getUrl().toString());
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View v, CustomViewCallback cb) {
                full = v;
                fullCb = cb;
                box.addView(v, new FrameLayout.LayoutParams(-1, -1));
            }

            @Override
            public void onHideCustomView() {
                if (full != null) box.removeView(full);
                full = null;
                if (fullCb != null) fullCb.onCustomViewHidden();
                fullCb = null;
            }
        });
        box.addView(w, new FrameLayout.LayoutParams(-1, -1));
        ((ViewGroup) getActivity().findViewById(android.R.id.content)).addView(box);
    }

    @PluginMethod
    public void open(PluginCall call) {
        String u = call.getString("url", "");
        if (blocked(u)) {
            call.reject("link");
            return;
        }
        getActivity().runOnUiThread(() -> {
            if (box == null) make();
            layout(call);
            box.setVisibility(View.VISIBLE);
            w.onResume();
            String h = String.valueOf(Uri.parse(u).getHost());
            if (!h.equals(host) || Boolean.TRUE.equals(call.getBoolean("baru", false))) {
                host = h;
                w.loadUrl(u);
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void move(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (box != null) layout(call);
            call.resolve();
        });
    }

    /** Disembunyiin dulu biar dibuka lagi cepet. "mati" true buat bener bener dibuang dari memori. */
    @PluginMethod
    public void close(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (box != null) {
                w.evaluateJavascript("document.querySelectorAll('video,audio').forEach(v=>v.pause())", null);
                w.onPause();
                box.setVisibility(View.GONE);
                if (Boolean.TRUE.equals(call.getBoolean("mati", false))) kill();
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void back(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            boolean can = w != null && w.canGoBack();
            if (can) w.goBack();
            call.resolve(new JSObject().put("ok", can));
        });
    }

    private void kill() {
        if (box == null) return;
        ((ViewGroup) box.getParent()).removeView(box);
        w.destroy();
        w = null;
        box = null;
        host = "";
    }

    @PluginMethod
    public void izin(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            ActivityCompat.requestPermissions(getActivity(), new String[] { Manifest.permission.POST_NOTIFICATIONS }, 77);
        call.resolve();
    }

    @PluginMethod
    public void kabar(PluginCall call) {
        Context x = getContext();
        NotificationManagerCompat m = NotificationManagerCompat.from(x);
        if (!m.areNotificationsEnabled()) {
            call.resolve(new JSObject().put("ok", false));
            return;
        }
        if (Build.VERSION.SDK_INT >= 26)
            x.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("temen", "Temen online", NotificationManager.IMPORTANCE_HIGH));
        Intent i = new Intent(x, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent p = PendingIntent.getActivity(x, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            m.notify(call.getInt("id", 1), new NotificationCompat.Builder(x, "temen")
                .setSmallIcon(R.drawable.ic_notif)
                .setContentTitle(call.getString("t", "Maling Telur"))
                .setContentText(call.getString("d", ""))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(p)
                .build());
        } catch (SecurityException e) {
            call.resolve(new JSObject().put("ok", false));
            return;
        }
        call.resolve(new JSObject().put("ok", true));
    }

    @Override
    protected void handleOnDestroy() {
        kill();
    }
}
