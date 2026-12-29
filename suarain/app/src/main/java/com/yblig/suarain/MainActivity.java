package com.yblig.suarain;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.regex.*;

/** Bungkus tablet buat Suarain. Mesin suaranya jalan di Colab punya user, aplikasi ini yang nyambungin. */
public class MainActivity extends Activity {
    static final String COLAB = "https://colab.research.google.com/github/yblig/experiment/blob/main/suarain/Suarain.ipynb";
    static final String AWAL = "file:///android_asset/mulai.html";
    static final Pattern LINK = Pattern.compile("https://([a-z0-9-]+\\.trycloudflare\\.com|[a-z0-9-]+\\.gradio\\.live|[a-z0-9.-]+\\.lhr\\.life)/?#k=([\\w-]{10,64})");
    static final Pattern TES = Pattern.compile("http://(localhost:8000)/?#k=([\\w-]{3,64})");
    WebView web; SharedPreferences simpan; String pesan = ""; int coba; boolean nyoba; final Handler jam = new Handler(Looper.getMainLooper()); PermissionRequest mic; ValueCallback<Uri[]> pilih;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        simpan = getSharedPreferences("suarain", 0);
        FrameLayout akar = new FrameLayout(this); web = new WebView(this); web.setBackgroundColor(0xFF14181F);
        akar.addView(web, new FrameLayout.LayoutParams(-1, -1)); setContentView(akar);
        if (Build.VERSION.SDK_INT >= 30) akar.setOnApplyWindowInsetsListener((v, i) -> {
            android.graphics.Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(s.left, s.top, s.right, s.bottom); return WindowInsets.CONSUMED;
        });
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " SuarainApp"); s.setTextZoom(100);
        web.addJavascriptInterface(new Hp(), "Hp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (sama(r.getUrl())) return false;
                luar(r.getUrl().toString()); return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame() && sama(r.getUrl())) putus(e.getErrorCode() == ERROR_HOST_LOOKUP ? "alamatnya gak ketemu" : String.valueOf(e.getDescription())); }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) { if (r.isForMainFrame() && sama(r.getUrl())) putus("kode " + e.getStatusCode()); }
            @Override public void onPageFinished(WebView v, String u) { if (sama(Uri.parse(u)) && !nyoba) coba = 0; }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                boolean suara = r.getResources().length == 1 && PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r.getResources()[0]);
                if (!suara || !sama(r.getOrigin())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources());
                else { mic = r; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1); }
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pilih != null) pilih.onReceiveValue(null);
                pilih = cb; Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"audio/*", "video/*"});
                try { startActivityForResult(i, 2); return true; } catch (ActivityNotFoundException e) { pilih = null; return false; }
            }
        });
        web.setDownloadListener((u, ua, cd, mime, n) -> unduh(u, cd, mime));
        if (!terima(getIntent())) sambung(simpan.getString("link", ""));
    }

    static String host(String link) { Matcher m = cocok(link); return m == null ? null : m.group(1); }
    static Matcher cocok(String t) {
        if (t == null) return null;
        Matcher m = LINK.matcher(t); if (m.find()) return m;
        if (BuildConfig.DEBUG) { m = TES.matcher(t); if (m.find()) return m; }
        return null;
    }
    /** Cuma mesin yang lagi disambungin yang boleh jalan di dalam aplikasi. */
    boolean sama(Uri u) { String h = host(simpan.getString("link", "")); return h != null && h.equals(u.getEncodedAuthority()); }

    void awal(String p) { jam.removeCallbacksAndMessages(null); nyoba = false; tampil(p); }
    void tampil(String p) { pesan = p; web.loadUrl(AWAL); }
    /** Link baru kadang butuh semenit sampe kebaca tablet, jadi dicoba beberapa kali dulu. */
    void putus(String sebab) { nyoba = true; jam.post(() -> {
        if (++coba > 9) { coba = 0; awal("Gak bisa nyambung (" + sebab + "). Cek sel kedua di Colab masih muter, terus tempel link yang paling baru. Kalo lagi pake VPN, coba matiin dulu."); return; }
        tampil("Lagi nyambungin, percobaan " + coba + " dari 9 (" + sebab + ")");
        jam.postDelayed(this::muat, 8000);
    }); }
    void muat() { nyoba = false; web.loadUrl(simpan.getString("link", "").replaceFirst("/?#", "/?t=" + System.currentTimeMillis() + "#")); }
    void sambung(String t) {
        Matcher m = cocok(t);
        if (m == null) { awal(t == null || t.isEmpty() ? "" : "Itu bukan link Suarain. Salin link yang muncul di Colab."); return; }
        simpan.edit().putString("link", m.group()).apply(); 
        jam.removeCallbacksAndMessages(null); coba = 0;
        // ?t= biar dimuat ulang beneran, kalo cuma beda #k WebView gak buka ulang halamannya
        muat();
    }
    boolean terima(Intent i) {
        if (i == null) return false;
        String t = null; Uri u = i.getData();
        if (u != null && "suarain".equals(u.getScheme())) t = "https://" + u.getQueryParameter("h") + "/#k=" + u.getQueryParameter("k");
        else if (Intent.ACTION_SEND.equals(i.getAction())) t = i.getStringExtra(Intent.EXTRA_TEXT);
        if (t == null) return false;
        String link = t, h = host(t); setIntent(new Intent());
        if (h == null) { sambung(link); return true; }
        // link dari luar bisa dikirim siapa aja, jadi tanya dulu
        new AlertDialog.Builder(this).setTitle("Sambungin ke mesin ini?").setMessage(h + "\n\nPencet sambungin cuma kalo kamu sendiri yang barusan nyalain di Colab.")
            .setPositiveButton("Sambungin", (d, w) -> sambung(link)).setNegativeButton("Jangan", null).show();
        return false;
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); terima(i); }

    void luar(String u) {
        if (!u.startsWith("https://")) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (ActivityNotFoundException e) { info("gak ada browser di tablet ini"); }
    }
    void info(String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show()); }
    void unduh(String u, String cd, String mime) {
        if (!sama(Uri.parse(u))) return;
        try {
            String n = URLUtil.guessFileName(u, cd, mime);
            DownloadManager.Request r = new DownloadManager.Request(Uri.parse(u)).setTitle(n).setMimeType(mime).setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            String c = CookieManager.getInstance().getCookie(u); if (c != null) r.addRequestHeader("Cookie", c);
            if (Build.VERSION.SDK_INT >= 29) r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "Suarain/" + n);
            else r.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, n);
            getSystemService(DownloadManager.class).enqueue(r); info("disimpen ke Download/Suarain");
        } catch (Exception e) { info("gagal nyimpen"); }
    }

    @Override public void onRequestPermissionsResult(int k, String[] p, int[] h) {
        if (k != 1 || mic == null) return;
        if (h.length > 0 && h[0] == PackageManager.PERMISSION_GRANTED) mic.grant(mic.getResources()); else mic.deny();
        mic = null;
    }
    @Override protected void onActivityResult(int k, int r, Intent d) {
        if (k == 2 && pilih != null) { pilih.onReceiveValue(r == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null); pilih = null; }
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.kembali?kembali():false", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }
    @Override protected void onDestroy() { jam.removeCallbacksAndMessages(null); web.destroy(); super.onDestroy(); }

    class Hp {
        @JavascriptInterface public String pesan() { return pesan; }
        @JavascriptInterface public boolean nyoba() { return nyoba; }
        @JavascriptInterface public String lama() { return simpan.getString("link", "").isEmpty() ? "" : "1"; }
        @JavascriptInterface public void colab() { runOnUiThread(() -> luar(COLAB)); }
        @JavascriptInterface public void sambung(String t) { runOnUiThread(() -> MainActivity.this.sambung(t == null || t.trim().isEmpty() ? "kosong" : t)); }
        @JavascriptInterface public void lagi() { runOnUiThread(() -> MainActivity.this.sambung(simpan.getString("link", ""))); }
        @JavascriptInterface public void lepas() { runOnUiThread(() -> awal("")); }
        @JavascriptInterface public void tempel() { runOnUiThread(() -> {
            ClipData c = getSystemService(ClipboardManager.class).getPrimaryClip();
            MainActivity.this.sambung(c == null || c.getItemCount() == 0 ? "kosong" : String.valueOf(c.getItemAt(0).coerceToText(MainActivity.this)));
        }); }
        @JavascriptInterface public void teks(String isi) {
            String n = "suarain_" + System.currentTimeMillis() + ".srt"; byte[] b = isi.getBytes(StandardCharsets.UTF_8);
            try {
                OutputStream o;
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.DISPLAY_NAME, n); v.put(MediaStore.Downloads.MIME_TYPE, "application/x-subrip"); v.put(MediaStore.Downloads.RELATIVE_PATH, "Download/Suarain");
                    o = getContentResolver().openOutputStream(getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v));
                } else o = new FileOutputStream(new File(getExternalFilesDir(null), n));
                try (OutputStream q = o) { q.write(b); }
                info("disimpen ke Download/Suarain");
            } catch (Exception e) { info("gagal nyimpen"); }
        }
    }
}
