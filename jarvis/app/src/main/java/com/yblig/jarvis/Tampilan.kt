package com.yblig.jarvis

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.*
import android.view.animation.LinearInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.*

/** Yang nongol di atas app lain: lampu Jarvis + teks, dan lingkaran penunjuk. */
object Tampilan {
    private val h = Handler(Looper.getMainLooper())
    /** Kalau Aksesibilitas nyala, numpang jendela aksesibilitas: gak disembunyiin app lain dan sentuhan tembus. */
    val ctx: Context get() = LayarService.ini ?: Setelan.ctx
    val wm: WindowManager get() = ctx.getSystemService(WindowManager::class.java)
    private var pil: LinearLayout? = null; private var lampu: Lampu? = null; private var tx: TextView? = null; private var tombol: LinearLayout? = null
    private var tun: Penunjuk? = null
    private val tutup = Runnable { buang() }
    fun boleh() = LayarService.ini != null || Settings.canDrawOverlays(Setelan.ctx)
    fun dp(v: Float) = (v * ctx.resources.displayMetrics.density).toInt()
    private val hf = HashMap<Boolean, Typeface>()
    fun huruf(tebal: Boolean = false): Typeface = hf.getOrPut(tebal) { try { Typeface.createFromAsset(ctx.assets, if (tebal) "ui/f700.ttf" else "ui/f500.ttf") } catch (e: Exception) { Typeface.DEFAULT } }
    fun warna(): Int = Color.parseColor(when (Setelan["warna"]) { "biru" -> "#7DB7FF"; "hijau" -> "#8FE388"; "merah" -> "#FF7A66"; "pink" -> "#FF9EC4"; "ungu" -> "#C3A6FF"; "putih" -> "#F3EADB"; else -> "#FFB454" })
    fun lp(w: Int, hh: Int, f: Int) = WindowManager.LayoutParams(w, hh, if (LayarService.ini != null) WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY else WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, f, PixelFormat.TRANSLUCENT)

    @SuppressLint("ClickableViewAccessibility")
    private fun bikin() {
        if (pil != null || !boleh()) return
        val c = ctx; val hf = huruf()
        val l = LinearLayout(c).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(10f), dp(8f), dp(20f), dp(8f))
            background = GradientDrawable().apply { setColor(Color.parseColor("#F21A1613")); cornerRadius = dp(34f).toFloat() }; elevation = dp(10f).toFloat() }
        val o = Lampu(c); l.addView(o, LinearLayout.LayoutParams(dp(52f), dp(52f)))
        val t = TextView(c).apply { textSize = 17f; typeface = hf; setTextColor(Color.parseColor("#F3EADB")); maxLines = 6; ellipsize = android.text.TextUtils.TruncateAt.START; maxWidth = min(dp(560f), c.resources.displayMetrics.widthPixels - dp(130f)); setPadding(dp(10f), 0, 0, 0); setLineSpacing(0f, 1.12f) }
        l.addView(t, LinearLayout.LayoutParams(-2, -2))
        val b = LinearLayout(c).apply { visibility = View.GONE; setPadding(dp(12f), 0, 0, 0) }
        fun tb(s: String, isi: Boolean, k: () -> Unit) = TextView(c).apply { text = s; textSize = 16f; typeface = huruf(true); gravity = Gravity.CENTER; minWidth = dp(72f); minHeight = dp(48f); setPadding(dp(16f), 0, dp(16f), 0); setTextColor(if (isi) Color.parseColor("#1A1613") else Color.parseColor("#F3EADB")); background = GradientDrawable().apply { cornerRadius = dp(24f).toFloat(); if (isi) setColor(warna()) else setColor(Color.parseColor("#3A332D")) }; setOnClickListener { k() } }
        b.addView(tb("Boleh", true) { Jarvis.jawabTombol("iya") }, LinearLayout.LayoutParams(-2, -2).apply { marginEnd = dp(8f) }); b.addView(tb("Jangan", false) { Jarvis.jawabTombol("jangan") })
        l.addView(b)
        l.setOnClickListener { if (tombol?.visibility != View.VISIBLE) Jarvis.sentuh() }
        val p = lp(-2, -2, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS); p.gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL; p.y = dp(64f)
        try { wm.addView(l, p); pil = l; lampu = o; tx = t; tombol = b; l.alpha = 0f; l.translationY = dp(24f).toFloat(); l.animate().alpha(1f).translationY(0f).setDuration(220).start() } catch (e: Exception) { }
    }
    private fun buang() { lampu?.stop(); pil?.let { v -> pil = null; lampu = null; tx = null; tombol = null; v.animate().alpha(0f).translationY(dp(16f).toFloat()).setDuration(180).withEndAction { try { wm.removeView(v) } catch (e: Exception) { } }.start() } }

    /** s: denger, mikir, ngomong */
    fun status(s: String, teks: String) = h.post { if (Jarvis.uiDepan) return@post; h.removeCallbacks(tutup); bikin(); lampu?.mode = s; tx?.apply { text = teks; visibility = if (teks.isEmpty()) View.GONE else View.VISIBLE }; tombol?.visibility = View.GONE }
    fun kerjaan(t: String) { status("mikir", t); Jarvis.ui("kerja", t) }
    fun teks(t: String) = h.post { if (Setelan.on("teks")) tx?.apply { text = t; visibility = if (t.isEmpty()) View.GONE else View.VISIBLE } }
    fun level(v: Float) { lampu?.lv = v }
    fun selesai(ms: Long = 1200) = h.post { h.removeCallbacks(tutup); h.postDelayed(tutup, ms) }
    fun sembunyi() = h.post { h.removeCallbacks(tutup); buang() }
    fun tanyaTombol() = h.post { bikin(); tombol?.visibility = View.VISIBLE }

    fun tunjuk(r: Rect?, t: String) = h.post {
        tun?.let { it.stop(); try { wm.removeView(it) } catch (e: Exception) { } }; tun = null
        if (r == null || !boleh()) return@post
        val v = Penunjuk(ctx, r, t); val p = lp(-1, -1, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS)
        if (android.os.Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        if (LayarService.ini == null) p.alpha = 0.79f   // batas Android biar sentuhan tetep tembus ke app di bawah
        try { wm.addView(v, p); tun = v } catch (e: Exception) { }
    }

    /** Lampu pijar: cincin filamen yang goyang ngikutin suara. */
    class Lampu(c: Context) : View(c) {
        @Volatile var lv = 0f; @Volatile var mode = "denger"
        private var sm = 0f; private var t = 0f; private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val path = Path()
        private val an = ValueAnimator.ofFloat(0f, 1f).apply { duration = 1000; repeatCount = -1; interpolator = LinearInterpolator(); addUpdateListener { t += 0.016f; sm += (min(1f, lv * 7f) - sm) * 0.22f; invalidate() }; start() }
        fun stop() = an.cancel()
        override fun onDetachedFromWindow() { an.cancel(); super.onDetachedFromWindow() }
        override fun onDraw(g: Canvas) {
            val cx = width / 2f; val cy = height / 2f; val r = min(cx, cy) * .56f; val w = warna(); val e = if (mode == "mikir") .25f + .2f * sin(t * 6) else sm
            p.style = Paint.Style.FILL; p.shader = RadialGradient(cx, cy, min(cx, cy), intArrayOf(Color.argb((110 + 120 * e).toInt().coerceIn(0, 255), Color.red(w), Color.green(w), Color.blue(w)), Color.argb(0, Color.red(w), Color.green(w), Color.blue(w))), floatArrayOf(.1f, 1f), Shader.TileMode.CLAMP); g.drawCircle(cx, cy, min(cx, cy), p); p.shader = null
            p.style = Paint.Style.STROKE; p.strokeWidth = r * .13f; p.strokeCap = Paint.Cap.ROUND; p.color = w
            for (k in 0..1) { path.reset(); val n = 60; for (i in 0..n) { val a = i / n.toFloat() * 2 * PI.toFloat(); val rr = r * (1 - k * .34f) * (1 + e * .3f * sin(a * (3 + k * 2) + t * (4 - k * 7)) * .55f + .03f * sin(a * 2 + t * 2)); val x = cx + rr * cos(a); val y = cy + rr * sin(a); if (i == 0) path.moveTo(x, y) else path.lineTo(x, y) }; path.close(); p.alpha = if (k == 0) 255 else 130; g.drawPath(path, p) }
        }
    }

    class Penunjuk(c: Context, val r: Rect, val t: String) : View(c) {
        private val p = Paint(Paint.ANTI_ALIAS_FLAG); private var f = 0f; private val hf = huruf(true)
        private val an = ValueAnimator.ofFloat(0f, 1f).apply { duration = 1100; repeatCount = -1; addUpdateListener { f = it.animatedValue as Float; invalidate() }; start() }
        fun stop() = an.cancel()
        override fun onDraw(g: Canvas) {
            val loc = IntArray(2); getLocationOnScreen(loc); g.translate(-loc[0].toFloat(), -loc[1].toFloat())
            val w = warna(); val m = dp(8f).toFloat(); val rf = RectF(r).apply { inset(-m, -m) }; val rd = min(rf.height() / 2, dp(28f).toFloat())
            p.style = Paint.Style.STROKE; p.strokeWidth = dp(5f).toFloat(); p.color = w; g.drawRoundRect(rf, rd, rd, p)
            val z = RectF(rf).apply { inset(-f * dp(26f), -f * dp(26f)) }; p.alpha = ((1 - f) * 200).toInt(); g.drawRoundRect(z, rd + f * dp(26f), rd + f * dp(26f), p); p.alpha = 255
            if (t.isNotEmpty()) { p.style = Paint.Style.FILL; p.textSize = dp(19f).toFloat(); p.typeface = hf; val tw = p.measureText(t); val W = resources.displayMetrics.widthPixels; val x = (rf.centerX() - tw / 2).coerceIn(dp(20f).toFloat(), max(dp(20f).toFloat(), W - tw - dp(20f))); val atas = rf.top > dp(90f); val y = if (atas) rf.top - dp(34f) else rf.bottom + dp(52f)
                g.drawRoundRect(x - dp(14f), y - dp(28f), x + tw + dp(14f), y + dp(14f), dp(14f).toFloat(), dp(14f).toFloat(), p); p.color = Color.parseColor("#1A1613"); g.drawText(t, x, y, p) }
        }
    }
}
