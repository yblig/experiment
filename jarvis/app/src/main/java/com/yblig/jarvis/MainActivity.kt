package com.yblig.jarvis

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationManager
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.*
import android.provider.Settings
import android.view.View
import android.view.WindowInsets
import android.webkit.*
import androidx.webkit.WebViewAssetLoader
import com.yblig.jarvis.brain.Teks
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private lateinit var w: WebView
    private val ex = Executors.newCachedThreadPool()
    private var siap = false; private var hal: String? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b); Setelan.init(this); JarvisService.kanal(this); Alarm.pasang(this)
        w = WebView(this); w.setBackgroundColor(Color.parseColor("#1A1613")); setContentView(w)
        w.settings.javaScriptEnabled = true; w.settings.domStorageEnabled = true; w.settings.textZoom = 100; w.overScrollMode = View.OVER_SCROLL_NEVER; w.isHapticFeedbackEnabled = true
        val al = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        w.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = al.shouldInterceptRequest(r.url)
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean { if (r.url.host == "appassets.androidplatform.net") return false; try { startActivity(Intent(Intent.ACTION_VIEW, r.url)) } catch (e: Exception) { }; return true }
            override fun onPageFinished(v: WebView, u: String) { siap = true; kirim("kabar", ""); hal?.let { kirim("hal", it) }; hal = null }
        }
        w.addJavascriptInterface(Jembatan(), "Tablet")
        w.loadUrl("https://appassets.androidplatform.net/assets/ui/index.html")
        w.setOnApplyWindowInsetsListener { _, i -> if (Build.VERSION.SDK_INT >= 30) { val s = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); val k = i.getInsets(WindowInsets.Type.ime()); val d = resources.displayMetrics.density; js("document.documentElement.style.cssText='--it:${s.top / d}px;--ib:${maxOf(s.bottom, k.bottom) / d}px;--il:${s.left / d}px;--ir:${s.right / d}px'") }; i }
        masuk(intent)
    }
    private fun masuk(i: Intent?) { i?.getStringExtra("hal")?.let { if (siap) kirim("hal", it) else hal = it }
        if (BuildConfig.DEBUG) i?.getStringExtra("uji")?.let { t -> if (t.startsWith("key ")) Setelan["geminiKey"] = t.drop(4) else w.postDelayed({ Jarvis.proses(t) }, if (i.hasExtra("ntar")) 4000 else 500) }
        if (i?.action == Intent.ACTION_ASSIST || i?.action == Intent.ACTION_VOICE_COMMAND) w.postDelayed({ if (JarvisService.nyala(this)) w.postDelayed({ Jarvis.dengar() }, 600) }, 300) }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); masuk(i) }
    private fun js(s: String) = runOnUiThread { w.evaluateJavascript(s, null) }
    private fun kirim(j: String, t: String, x: String = "") = js("window.on&&on(${JSONObject.quote(j)},${JSONObject.quote(t)},${JSONObject.quote(x)})")
    override fun onResume() { super.onResume(); Jarvis.uiDepan = true; Tampilan.sembunyi(); Jarvis.ke = { a, b, c -> kirim(a, b, c) }; Jarvis.kabarUi = { kirim("kabar", "") }; if (Setelan.on("aktif") && !JarvisService.hidup) JarvisService.nyala(this); kirim("st", Jarvis.keadaan); kirim("kabar", "") }
    override fun onPause() { Jarvis.uiDepan = false; Jarvis.ke = null; Jarvis.kabarUi = null; super.onPause() }
    @Deprecated("") override fun onBackPressed() { w.evaluateJavascript("window.mundur?mundur():false") { if (it != "true") moveTaskToBack(true) } }
    override fun onRequestPermissionsResult(c: Int, p: Array<out String>, g: IntArray) { super.onRequestPermissionsResult(c, p, g)
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == 0) JarvisService.nyala(this) else if (p.contains(Manifest.permission.RECORD_AUDIO) && !shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) go(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))); kirim("kabar", "") }
    private fun go(i: Intent) = try { startActivity(i) } catch (e: Exception) { try { startActivity(Intent(Settings.ACTION_SETTINGS)) } catch (x: Exception) { } }

    private fun izin(): JSONObject = JSONObject().put("mic", checkSelfPermission(Manifest.permission.RECORD_AUDIO) == 0).put("overlay", Settings.canDrawOverlays(this)).put("akses", LayarService.ini != null)
        .put("notif", getSystemService(NotificationManager::class.java).areNotificationsEnabled()).put("baterai", getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)).put("terang", Settings.System.canWrite(this)).put("alarm", Alarm.bisaPas(this))

    @Volatile private var unduh = -1
    inner class Jembatan {
        @JavascriptInterface fun panggil(m: String, a: String): String = try { kerja(m, a) } catch (e: Exception) { android.util.Log.w("Jarvis", "ui $m", e); "" }
        private fun kerja(m: String, a: String): String { val s = Setelan.store
            when (m) {
                "status" -> return JSONObject().put("izin", izin()).put("hidup", JarvisService.hidup).put("st", Jarvis.keadaan).put("whisper", Kuping.whisperAda()).put("unduh", unduh).put("gemma", OtakLokal.ada()).put("gemmaPersen", OtakLokal.persen()).put("gemmaBisa", OtakLokal.cocok()).put("ram", OtakLokal.ramGb()).put("google", Kuping.googleAda()).put("masalah", Jarvis.masalah).put("terlatih", Setelan["kataku"].split("/").count { it.isNotBlank() })
                    .put("set", JSONObject().also { o -> for (k in Setelan.DEF.keys) o.put(k, if (k == "geminiKey") (if (Setelan[k].isEmpty()) "" else "ada") else Setelan[k]) }).toString()
                "set" -> { val o = JSONObject(a); val k = o.getString("k"); if (k !in Setelan.DEF) return ""; Setelan[k] = o.getString("v"); if (k == "peka") Jarvis.kuping.segarkan(); if (k == "bahasa") Jarvis.otak.bahasa = Setelan[k]; if (k == "stt") Setelan.setInt("pipaGagal", 0) }
                "izin" -> runOnUiThread { val p = Uri.parse("package:$packageName"); when (a) { "mic" -> requestPermissions(if (Build.VERSION.SDK_INT >= 33) arrayOf(Manifest.permission.RECORD_AUDIO, Manifest.permission.POST_NOTIFICATIONS) else arrayOf(Manifest.permission.RECORD_AUDIO), 1); "notif" -> if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 2) else go(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
                    "overlay" -> go(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, p)); "akses" -> go(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); "baterai" -> @SuppressLint("BatteryLife") go(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, p)); "terang" -> go(Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, p)); "info" -> go(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, p)); "alarm" -> if (Build.VERSION.SDK_INT >= 31) go(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, p)) } }
                "nyala" -> runOnUiThread { if (a == "1") { if (!JarvisService.nyala(this@MainActivity)) kerja("izin", "mic") } else JarvisService.mati(this@MainActivity) }
                "ngomong" -> runOnUiThread { if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != 0) kerja("izin", "mic") else if (!JarvisService.hidup) { JarvisService.nyala(this@MainActivity); w.postDelayed({ Jarvis.dengar() }, 900) } else Jarvis.sentuh() }
                "stop" -> Jarvis.stop()
                "teks" -> Jarvis.proses(a)
                "tombol" -> Jarvis.jawabTombol(a)
                "tes" -> Jarvis.balas(com.yblig.jarvis.brain.Reply("Tes tes. Gini suara gue, bos."), false)
                "list" -> return JSONArray(s.list(a)).toString()
                "tambah" -> { val o = JSONObject(a); val k = o.getString("k"); if (k in listOf("note", "todo", "shop", "mem")) s.add(k, JSONObject().put("text", o.getString("text"))) }
                "hapus" -> { val o = JSONObject(a); s.del(o.getString("k"), o.getInt("id")); if (o.getString("k") == "alarm") Alarm.pasang(this@MainActivity) }
                "centang" -> s.upd("todo", a.toInt()) { it.put("done", !it.optBoolean("done")) }
                "saklar" -> { s.upd("alarm", a.toInt()) { it.put("on", !it.optBoolean("on", true)); it.put("at", com.yblig.jarvis.brain.Store.next(it.getLong("at"), it.optString("repeat").ifEmpty { if (it.getLong("at") < System.currentTimeMillis()) "daily" else "" }, System.currentTimeMillis())) }; Alarm.pasang(this@MainActivity) }
                "alarm" -> { val o = JSONObject(a); Jarvis.otak.pasang(o.getString("kind"), o.getLong("at"), o.optString("text"), o.optString("repeat")) }
                "cmds" -> return JSONArray(Jarvis.otak.cmds.map { JSONObject().put("c", it.cat).put("e", JSONArray(it.ex)) }).toString()
                "cams" -> return JSONArray(Cctv.semua.map { JSONArray(listOf(it.nama, it.asal)) }).toString()
                "cekcam" -> ex.execute { val hidup = Cctv.saring(Cctv.semua.filter { it.asal == a }, 25).map { it.nama }; kirim("cams", JSONArray(hidup).toString(), a) }
                "cam" -> { if (!Tampilan.boleh()) { kerja("izin", "overlay"); return "" }; val o = JSONArray(a); Cctv.semua.firstOrNull { it.nama == o.getString(0) && it.asal == o.getString(1) }?.let { x -> ex.execute { Cctv.buka(x) } } }
                "cari" -> ex.execute { val r = Cctv.cari(a); kirim("cari", r ?: ""); Tampilan.sembunyi() }
                "key" -> { val k = a.trim(); if (k.isEmpty()) { Setelan["geminiKey"] = ""; return "" }; val lama = Setelan["geminiKey"]; Setelan["geminiKey"] = k; ex.execute { val r = Gemini.tanya("Balas satu kata: siap", false); if (r == null && Gemini.galat == "key") Setelan["geminiKey"] = lama; kirim("key", if (r != null) "ok" else Gemini.galat); kirim("kabar", "") } }
                "gemma" -> return OtakLokal.unduh()
                "gemmahapus" -> { OtakLokal.hapus(); kirim("kabar", "") }
                "whisper" -> unduhWhisper()
                "whisperhapus" -> { Kuping.whisperDir.deleteRecursively(); kirim("kabar", "") }
                "latih" -> { if (!JarvisService.hidup) return "mati"; Jarvis.kuping.latih = { x -> val r = Jarvis.kuping.ajari(x); if (r != null) { val l = (Setelan["kataku"].split("/").filter { it.isNotBlank() } + "${r.second} :2.0 #0.15 @JARVIS").distinct().takeLast(12); Setelan["kataku"] = l.joinToString("/"); Jarvis.kuping.segarkan() }; kirim("latih", r?.first ?: ""); kirim("kabar", "") }; Jarvis.kuping.dengar() }
                "latihhapus" -> { Setelan["kataku"] = ""; Jarvis.kuping.segarkan(); kirim("kabar", "") }
                "url" -> if (a.startsWith("https://")) go(Intent(Intent.ACTION_VIEW, Uri.parse(a)))
            }
            return ""
        }
    }

    private fun unduhWhisper() { if (unduh >= 0) return; unduh = 0; ex.execute {
        val d = Kuping.whisperDir; d.mkdirs(); val dasar = "https://huggingface.co/csukuangfj/sherpa-onnx-whisper-small/resolve/main/"
        val fs = listOf("small-tokens.txt" to "tokens.txt", "small-encoder.int8.onnx" to "encoder.onnx", "small-decoder.int8.onnx" to "decoder.onnx"); val total = 375_000_000L; var sudah = 0L
        try { if (d.usableSpace < 500_000_000L) throw Exception("penuh")
            for ((u, n) in fs) { val c = URL(dasar + u).openConnection() as HttpURLConnection; c.connectTimeout = 15000; c.readTimeout = 30000; if (c.responseCode != 200) throw Exception("http ${c.responseCode}"); val pj = c.contentLengthLong; val t = File(d, "$n.tmp"); var dp = 0L
                c.inputStream.use { i -> t.outputStream().use { o -> val b = ByteArray(1 shl 16); while (true) { val k = i.read(b); if (k < 0) break; o.write(b, 0, k); sudah += k; dp += k; val p = (sudah * 100 / total).toInt().coerceAtMost(99); if (p != unduh) { unduh = p; kirim("unduh", p.toString()) } } } }
                if (pj > 0 && dp != pj) throw Exception("putus"); if (!t.renameTo(File(d, n))) throw Exception("simpan") }
            kirim("unduh", "100") } catch (e: Exception) { d.deleteRecursively(); kirim("unduh", if (e.message == "penuh") "penuh" else "gagal") }
        unduh = -1; kirim("kabar", "") } }
}
