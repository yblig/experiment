package com.yblig.jarvis

import android.annotation.SuppressLint
import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.view.*
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.*
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.VideoSize
import androidx.media3.exoplayer.ExoPlayer
import com.yblig.jarvis.brain.Teks
import com.yblig.jarvis.brain.Web
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.min

/** Kamera publik: Bali dari portal resmi Pemprov Bali & ATCS Denpasar, sisanya siaran live YouTube. */
@SuppressLint("StaticFieldLeak")
object Cctv {
    class Cam(val nama: String, val url: String, val yt: Boolean, val asal: String, val lat: Double = 0.0, val lon: Double = 0.0)
    private val h = Handler(Looper.getMainLooper())
    val semua: List<Cam> by lazy { val a = JSONArray(Setelan.ctx.assets.open("cctv.json").bufferedReader().use { it.readText() }); (0 until a.length()).map { val o = a.getJSONArray(it); Cam(o.getString(0), o.getString(1), false, o.getString(2), o.getDouble(3), o.getDouble(4)) } }
    @Volatile private var antre: List<Cam> = emptyList(); @Volatile private var ke = 0
    private var akar: FrameLayout? = null; private var kotak: FrameLayout? = null; private var isi: FrameLayout? = null; private var judul: TextView? = null; private var sub: TextView? = null
    private var gagalYt = 0; private var macet = 0; private var posisi = -1L; private var main = false
    /** Tiap detik: jam LIVE jalan, dan kalau gambarnya macet disambung ulang. */
    private val detak = object : Runnable { override fun run() { if (akar == null) return; val c = antre.getOrNull(ke) ?: return
        pl?.let { p -> main = p.isPlaying && p.currentPosition != posisi; if (main) macet = 0 else macet++; posisi = p.currentPosition; if (macet == 9) { p.seekToDefaultPosition(); p.prepare() } else if (macet >= 18) { macet = 0; lanjut() } }
        sub?.text = android.text.Html.fromHtml((if (main) "<font color='#FF6B57'>\u25CF LIVE " + java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.US).format(java.util.Date()) + "</font>&nbsp; " else "nyambungin&nbsp; ") + c.asal + if (antre.size > 1) "&nbsp; ${ke + 1}/${antre.size}" else "", 0)
        h.postDelayed(this, 1000) } }
    private fun lanjut() { if (ke + 1 < antre.size) { ke++; putar(antre[ke]) } else { info?.text = "Kameranya mati. Coba tempat lain."; info?.visibility = View.VISIBLE; pl?.stop() } }
    private var info: TextView? = null
    private var pl: ExoPlayer? = null; private var web: WebView? = null; private var bukaYt: View? = null; private var par: WindowManager.LayoutParams? = null

    fun hidup(c: Cam): Boolean = c.yt || try { val x = URL(c.url).openConnection() as HttpURLConnection; x.connectTimeout = 3500; x.readTimeout = 3500; x.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36"); x.responseCode == 200 } catch (e: Exception) { false }
    /** Cek barengan, balikin yang nyala aja, urutannya tetep. */
    fun saring(l: List<Cam>, dtk: Long = 9): List<Cam> { val ex = Executors.newFixedThreadPool(12); try { return ex.invokeAll(l.map { c -> Callable { hidup(c) } }, dtk, TimeUnit.SECONDS).mapIndexedNotNull { i, f -> if (!f.isCancelled && try { f.get() } catch (e: Exception) { false }) l[i] else null } } finally { ex.shutdownNow() } }

    private val DAERAH = mapOf("bali" to "Bali", "denpasar" to "Denpasar", "jogja" to "Jogja", "yogya" to "Jogja", "yogyakarta" to "Jogja", "jogjakarta" to "Jogja", "semarang" to "Semarang", "bandung" to "Bandung")
    private fun rapi(q: String) = q.lowercase().replace("batu bulan", "batubulan").replace(Regex("(?:jalan |jl )?pratu ma\\w+ ram\\w+"), "batubulan").replace("perempatan", "simpang").replace("pertigaan", "simpang").replace("prapatan", "simpang").replace(Regex("\\s+"), " ").trim()
    fun cariNama(q0: String): List<Cam> {
        val q = rapi(q0); DAERAH[q]?.let { d -> return semua.filter { it.asal == d }.shuffled().take(30) }
        val d = q.split(" ").firstNotNullOfOrNull { DAERAH[it] }
        val inti = q.split(" ").filter { it !in DAERAH && it !in setOf("jalan", "jl", "di", "daerah", "deket", "dekat", "kota", "simpang", "lampu", "merah", "kamera") }.joinToString(" "); if (inti.isEmpty()) return semua.filter { it.asal == d }.take(30)
        return semua.filter { d == null || it.asal == d || d == "Bali" && it.asal == "Denpasar" }.map { it to Teks.mirip(inti, it.nama.lowercase().replace(Regex("\\b(cctv|simpang|perempatan|pertigaan|ptz|panoramic|co?\\d+)\\b|[()/,.-]"), " ").replace(Regex("\\s+"), " ").trim()) }.filter { it.second >= 0.8 }.sortedByDescending { it.second }.map { it.first }.take(24)
    }
    /** Kamera nyala yang paling deket dari satu titik. */
    private fun terdekat(t: Web.Tempat, maks: Double): Pair<List<Cam>, Double>? { val l = semua.map { it to Web.km(t.lat, t.lon, it.lat, it.lon) }.filter { it.second <= maks }.sortedBy { it.second }.let { x -> (x.filter { it.first.asal == "Denpasar" }.take(12) + x.filter { it.first.asal != "Denpasar" }.take(95)).sortedBy { it.second } }; if (l.isEmpty()) return null; val n = saring(l.map { it.first }, 14); return if (n.isEmpty()) null else n to l.first { it.first === n[0] }.second }
    private fun besar(q: String) = q.split(" ").joinToString(" ") { it.replaceFirstChar { c -> c.uppercase() } }

    /** Balik nama kamera yang tampil, "!pesan" kalau kalimatnya khusus, null kalau gak ada sama sekali. */
    fun cari(q0: String): String? {
        if (!Tampilan.boleh()) return "!Biar CCTV-nya bisa nongol di atas layar, nyalain dulu izin tampil di atas aplikasi lain di Setelan."
        val q = rapi(q0); Tampilan.kerjaan("nyari kamera $q")
        fun pasang(l: List<Cam>, x: String): String { antre = l; ke = 0; gagalYt = 0; tampil(l[0], true); return x }
        val cocok = cariNama(q); if (cocok.isNotEmpty()) saring(cocok).let { if (it.isNotEmpty()) return pasang(it, pendek(it[0].nama) + if (it[0].asal in q0) "" else ", ${it[0].asal}") }
        val kota = Setelan["kota"]
        val t = if (cocok.isNotEmpty()) Web.Tempat("Indonesia", cocok[0].lat, cocok[0].lon) else Web.lokasi("$q, $kota")?.takeIf { it.nama.contains("Indonesia") } ?: Web.lokasi("$q, Bali, Indonesia") ?: Web.lokasi(q)
        val indo = t != null && t.nama.contains("Indonesia")
        val alasan = if (cocok.isNotEmpty()) "Kamera $q lagi mati" else "Di ${besar(q)} gak ada kamera publik"
        if (indo) terdekat(t!!, 6.0)?.let { (l, km) -> return pasang(l, "!$alasan. Yang nyala paling deket ${pendek(l[0].nama)}, ${Teks.fmt(Math.round(km * 10) / 10.0)} km dari situ.") }
        val kata = q.split(" ").filter { it.length > 3 }
        val yt = Web.kameraYoutube(if (indo && !q.contains("bali") && t!!.nama.contains("Bali")) "$q Bali" else q).map { Cam(it.second, it.first, true, "YouTube live") }.filter { v -> !indo || kata.any { v.nama.contains(it, true) } }
        if (yt.isNotEmpty()) return pasang(yt, "live dari ${besar(q)}")
        if (indo) terdekat(t!!, 150.0)?.let { (l, km) -> return pasang(l, "!$alasan. Yang nyala paling deket ${pendek(l[0].nama)}, ${Teks.fmt(Math.round(km).toDouble())} km dari situ.") }
        return if (indo) "!$alasan, dan yang di sekitarnya juga lagi mati semua." else null
    }
    fun pendek(s: String) = s.replace(Regex("[^\\p{IsLatin}\\d .,'&()/-]"), " ").replace(Regex("(?i)cctv|live ?cam(era)?|24/7|4k|hd\\b|streaming|\\blive\\b|en direct"), "").replace(Regex("\\s+"), " ").trim(' ', '-', ',', '/', '.').take(48).trim().ifEmpty { "kameranya" }
    fun ganti(): String? { if (antre.size < 2 || akar == null) return null; ke = (ke + 1) % antre.size; tampil(antre[ke], false); return pendek(antre[ke].nama) }
    fun buka(c: Cam) { antre = listOf(c) + semua.filter { it.asal == c.asal && it !== c }.shuffled().take(12).let { saring(it) }; ke = 0; gagalYt = 0; tampil(c, true) }
    val kebuka get() = akar != null
    fun tutup(): Boolean { val a = akar != null; h.post { bersih() }; return a }
    private fun lepasPutar() { pl?.release(); pl = null; web?.let { it.loadUrl("about:blank"); it.destroy() }; web = null; isi?.removeAllViews() }
    private fun bersih() { h.removeCallbacks(detak); lepasPutar(); akar?.let { try { Tampilan.wm.removeView(it) } catch (e: Exception) { } }; akar = null; kotak = null; isi = null; Suara.fokus(false) }

    private fun tampil(c: Cam, baru: Boolean) {
        val beku = Setelan.on("cctvFreeze")
        if (baru && beku && LayarService.ini != null) { Tampilan.sembunyi(); h.postDelayed({ LayarService.ini?.gambar { b -> h.post { bangun(b, true); putar(c) } } ?: run { bangun(null, true); putar(c) } }, 260) }
        else h.post { if (baru || akar == null) bangun(null, beku); putar(c) }
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun bangun(shot: Bitmap?, beku: Boolean) {
        bersih()
        val c = Tampilan.ctx; val dm = c.resources.displayMetrics; val wm = Tampilan.wm; val d = { v: Float -> Tampilan.dp(v) }
        val root = object : FrameLayout(c) { override fun dispatchKeyEvent(e: KeyEvent): Boolean { if (e.keyCode == KeyEvent.KEYCODE_BACK && e.action == KeyEvent.ACTION_UP) { tutup(); return true }; return super.dispatchKeyEvent(e) } }
        val W = dm.widthPixels; val H = dm.heightPixels
        if (beku) { shot?.let { root.addView(ImageView(c).apply { setImageBitmap(it); scaleType = ImageView.ScaleType.FIT_XY; colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(.25f) }) }, FrameLayout.LayoutParams(-1, -1)) }
            root.addView(View(c).apply { setBackgroundColor(Color.argb(if (shot != null) 150 else 190, 18, 15, 13)); setOnClickListener { } }, FrameLayout.LayoutParams(-1, -1)) }
        val lebar = if (beku) min((W * .9f).toInt(), ((H * .78f - d(56f)) * 16 / 9).toInt()) else min((W * .62f).toInt(), d(460f))
        val k = FrameLayout(c).apply { background = GradientDrawable().apply { setColor(Color.parseColor("#1A1613")); cornerRadius = d(18f).toFloat() }; clipToOutline = true; elevation = d(12f).toFloat() }
        val kol = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }
        val bar = LinearLayout(c).apply { gravity = Gravity.CENTER_VERTICAL; setPadding(d(16f), 0, d(4f), 0) }
        val tl = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL }
        judul = TextView(c).apply { typeface = Tampilan.huruf(true); textSize = 16f; setTextColor(Color.parseColor("#F3EADB")); maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END }
        sub = TextView(c).apply { typeface = Tampilan.huruf(); textSize = 12.5f; setTextColor(Color.parseColor("#B8AA98")); maxLines = 1 }
        tl.addView(judul); tl.addView(sub); bar.addView(tl, LinearLayout.LayoutParams(0, -2, 1f))
        fun tb(ds: String, gb: String, f: () -> Unit) = ImageButton(c).apply { contentDescription = ds; setBackgroundColor(Color.TRANSPARENT); setImageDrawable(Ikon(gb)); setOnClickListener { f() } }
        bukaYt = tb("Buka di YouTube", "luar") { antre.getOrNull(ke)?.takeIf { it.yt }?.let { Jarvis.alat.intent("url", "https://www.youtube.com/watch?v=" + it.url); tutup() } }; bar.addView(bukaYt, LinearLayout.LayoutParams(d(52f), d(56f)))
        bar.addView(tb("Kamera berikutnya", "next") { ganti() }, LinearLayout.LayoutParams(d(52f), d(56f))); bar.addView(tb("Tutup CCTV", "x") { tutup() }, LinearLayout.LayoutParams(d(52f), d(56f)))
        kol.addView(bar, LinearLayout.LayoutParams(-1, d(56f))); isi = FrameLayout(c).apply { setBackgroundColor(Color.BLACK) }; kol.addView(isi, LinearLayout.LayoutParams(-1, lebar * 9 / 16)); k.addView(kol)
        val p: WindowManager.LayoutParams
        if (beku) { root.addView(k, FrameLayout.LayoutParams(lebar, -2, Gravity.CENTER)); p = Tampilan.lp(-1, -1, WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
        else { root.addView(k, FrameLayout.LayoutParams(lebar, -2)); p = Tampilan.lp(-2, -2, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); p.gravity = Gravity.TOP or Gravity.START; p.x = W - lebar - d(20f); p.y = d(56f)
            var sx = 0f; var sy = 0f; var ox = 0; var oy = 0
            bar.setOnTouchListener { _, e -> when (e.action) { MotionEvent.ACTION_DOWN -> { sx = e.rawX; sy = e.rawY; ox = p.x; oy = p.y }; MotionEvent.ACTION_MOVE -> { p.x = (ox + e.rawX - sx).toInt().coerceIn(-lebar / 2, W - lebar / 2); p.y = (oy + e.rawY - sy).toInt().coerceIn(0, H - d(80f)); try { wm.updateViewLayout(root, p) } catch (x: Exception) { } } }; true } }
        try { wm.addView(root, p); akar = root; kotak = k; par = p; k.alpha = 0f; k.scaleX = .94f; k.scaleY = .94f; k.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(220).start(); if (beku) { root.isFocusableInTouchMode = true; root.requestFocus() } } catch (e: Exception) { akar = null }
        if (beku) Suara.fokus(true)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun putar(c: Cam) {
        val f = isi ?: return; lepasPutar(); bukaYt?.visibility = if (c.yt) View.VISIBLE else View.GONE; judul?.text = pendek(c.nama); main = false; macet = 0; posisi = -1; h.removeCallbacks(detak); h.post(detak)
        val x = Tampilan.ctx
        val info = TextView(x).apply { text = "Nyambungin kamera"; typeface = Tampilan.huruf(); textSize = 15f; setTextColor(Color.parseColor("#B8AA98")); gravity = Gravity.CENTER }; this.info = info
        if (c.yt) { val w = WebView(x); web = w; w.setBackgroundColor(Color.BLACK); w.settings.javaScriptEnabled = true; w.settings.domStorageEnabled = true; w.settings.mediaPlaybackRequiresUserGesture = false; w.webChromeClient = WebChromeClient()
            w.webViewClient = object : WebViewClient() { override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = !(r.url.host ?: "").endsWith("youtube.com") }
            val aku = c; w.addJavascriptInterface(object { @android.webkit.JavascriptInterface fun kabar(s: String) { h.post { if (web !== w) return@post; if (s == "jalan") { main = true; info.visibility = View.GONE } else if (s.startsWith("rusak")) { android.util.Log.w("Jarvis", "youtube $s ${aku.url}"); if (++gagalYt < 3 && ke + 1 < antre.size) lanjut() else { info.visibility = View.GONE; w.loadUrl("https://m.youtube.com/watch?v=" + aku.url) } } } } }, "Kam")
            f.addView(w, FrameLayout.LayoutParams(-1, -1)); info.isClickable = false; f.addView(info, FrameLayout.LayoutParams(-1, -1))
            w.loadDataWithBaseURL("https://com.yblig.jarvis/", "<meta name=viewport content='width=device-width'><meta name=referrer content=strict-origin-when-cross-origin><style>*{margin:0;background:#000}iframe{width:100vw;height:100vh;border:0}</style><div id=p></div><script src='https://www.youtube.com/iframe_api'></script><script>var ok=0;function onYouTubeIframeAPIReady(){new YT.Player('p',{width:'100%',height:'100%',videoId:'${c.url}',playerVars:{autoplay:1,mute:1,playsinline:1,rel:0,origin:'https://com.yblig.jarvis'},events:{onReady:function(e){e.target.mute();e.target.playVideo()},onStateChange:function(e){if(e.data==1){ok=1;Kam.kabar('jalan')}},onError:function(e){Kam.kabar('rusak '+e.data)}}})}setTimeout(function(){if(!ok)Kam.kabar('rusak lama')},11000)</script>", "text/html", "utf-8", null)
        } else { val tv = TextureView(x); f.addView(tv, FrameLayout.LayoutParams(-1, -1, Gravity.CENTER)); f.addView(info, FrameLayout.LayoutParams(-1, -1))
            val e = ExoPlayer.Builder(x).build(); pl = e; e.setVideoTextureView(tv); e.volume = 0f
            e.addListener(object : Player.Listener { override fun onRenderedFirstFrame() { info.visibility = View.GONE }
                override fun onVideoSizeChanged(v: VideoSize) { if (v.width > 0 && f.width > 0) { val s = min(f.width / v.width.toFloat(), f.height / v.height.toFloat()); tv.layoutParams = FrameLayout.LayoutParams((v.width * s).toInt(), (v.height * s).toInt(), Gravity.CENTER) } }
                override fun onPlayerError(er: PlaybackException) { if (pl === e) h.post { lanjut() } } })
            e.setMediaItem(MediaItem.Builder().setUri(c.url).setLiveConfiguration(MediaItem.LiveConfiguration.Builder().setTargetOffsetMs(6000).build()).build()); e.playWhenReady = true; e.prepare() }
    }

    class Ikon(val k: String) : android.graphics.drawable.Drawable() {
        private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#F3EADB"); style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
        override fun draw(g: Canvas) { val s = Tampilan.dp(8f).toFloat(); p.strokeWidth = Tampilan.dp(2.6f).toFloat(); val x = bounds.exactCenterX(); val y = bounds.exactCenterY(); if (k == "x") { g.drawLine(x - s, y - s, x + s, y + s, p); g.drawLine(x + s, y - s, x - s, y + s, p) } else if (k == "luar") { g.drawPath(Path().apply { moveTo(x - s * .1f, y - s * .8f); lineTo(x - s, y - s * .8f); lineTo(x - s, y + s); lineTo(x + s * .8f, y + s); lineTo(x + s * .8f, y + s * .1f) }, p); g.drawPath(Path().apply { moveTo(x + s * .2f, y - s); lineTo(x + s, y - s); lineTo(x + s, y - s * .2f); moveTo(x + s, y - s); lineTo(x, y) }, p) } else { g.drawPath(Path().apply { moveTo(x - s, y - s); lineTo(x, y); lineTo(x - s, y + s) }, p); g.drawPath(Path().apply { moveTo(x + 1, y - s); lineTo(x + s + 1, y); lineTo(x + 1, y + s) }, p) } }
        override fun getIntrinsicWidth() = Tampilan.dp(28f); override fun getIntrinsicHeight() = Tampilan.dp(28f)
        override fun setAlpha(a: Int) {}; override fun setColorFilter(c: ColorFilter?) {}; @Deprecated("") override fun getOpacity() = PixelFormat.TRANSLUCENT
    }
}
