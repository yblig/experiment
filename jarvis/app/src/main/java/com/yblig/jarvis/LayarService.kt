package com.yblig.jarvis

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Bitmap
import android.graphics.Path
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.view.Display
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.yblig.jarvis.brain.Teks
import java.io.ByteArrayOutputStream
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit

/** Mata sama tangan Jarvis di layar. */
class LayarService : AccessibilityService() {
    companion object { @Volatile var ini: LayarService? = null }
    override fun onServiceConnected() { Setelan.init(this); ini = this; Jarvis.kabar() }
    override fun onUnbind(i: android.content.Intent?): Boolean { ini = null; Jarvis.kabar(); return super.onUnbind(i) }
    override fun onDestroy() { ini = null; super.onDestroy() }
    override fun onInterrupt() {}
    @Volatile private var berubah = 0L
    override fun onAccessibilityEvent(e: AccessibilityEvent?) { if (e != null && e.packageName != packageName) berubah = System.currentTimeMillis() }

    private class El(val n: AccessibilityNodeInfo, val r: Rect, val t: String, val k: String)
    @Volatile private var els: List<El> = emptyList()

    private fun akar(): AccessibilityNodeInfo? {
        rootInActiveWindow?.let { if (it.packageName != packageName || Jarvis.uiDepan) return it }
        return try { windows.sortedByDescending { it.layer }.mapNotNull { it.root }.firstOrNull { it.packageName != packageName && it.packageName != "com.android.systemui" } } catch (e: Exception) { null } ?: rootInActiveWindow
    }
    /** Semua jendela app yang keliatan (layar dibagi dua, dialog, panel kiri kanan). */
    private fun semuaAkar(): List<AccessibilityNodeInfo> { val a = akar(); val l = ArrayList<AccessibilityNodeInfo>(); a?.let { l.add(it) }
        try { for (w in windows.sortedByDescending { it.layer }) if (w.type == android.view.accessibility.AccessibilityWindowInfo.TYPE_APPLICATION) w.root?.let { r -> if ((r.packageName != packageName || Jarvis.uiDepan) && l.none { it.windowId == r.windowId }) l.add(r) } } catch (e: Exception) { }
        return l }
    private fun jalanSemua(f: (AccessibilityNodeInfo) -> Unit) = semuaAkar().forEach { jalan(it, 0, f) }
    fun appSekarang(): String = akar()?.packageName?.toString() ?: ""
    private fun jalan(n: AccessibilityNodeInfo?, d: Int = 0, f: (AccessibilityNodeInfo) -> Unit) { if (n == null || d > 60) return; f(n); for (i in 0 until n.childCount) jalan(n.getChild(i), d + 1, f) }
    private fun teksNya(n: AccessibilityNodeInfo): String { if (n.isPassword) return "[kolom rahasia]"; return listOf(n.text, n.contentDescription, if (Build.VERSION.SDK_INT >= 26) n.hintText else null).firstOrNull { !it.isNullOrBlank() }?.toString()?.replace(Regex("\\s+"), " ")?.trim() ?: "" }
    private fun anak(n: AccessibilityNodeInfo): String { val o = ArrayList<String>(); jalan(n) { val t = teksNya(it); if (t.isNotEmpty() && o.size < 4 && t !in o) o.add(t) }; return o.joinToString(" / ").take(120) }

    @Synchronized private fun pindai(): List<El> {
        val out = ArrayList<El>(); val dm = resources.displayMetrics; val lay = Rect(0, 0, dm.widthPixels, dm.heightPixels + 200)
        jalanSemua { n ->
            if (!n.isVisibleToUser) return@jalanSemua
            val r = Rect(); n.getBoundsInScreen(r); if (r.width() < 4 || r.height() < 4 || !Rect.intersects(r, lay)) return@jalanSemua
            val act = n.isClickable || n.isEditable || n.isCheckable || n.isLongClickable
            val t = teksNya(n).ifEmpty { if (act) anak(n) else "" }
            if (!act && t.isEmpty()) return@jalanSemua
            if (!act && out.lastOrNull()?.let { it.t.contains(t) && it.r.contains(r) } == true) return@jalanSemua
            val k = when { n.isEditable -> "kolom"; n.isCheckable -> if (n.isChecked) "saklar(nyala)" else "saklar(mati)"; act -> "tombol"; else -> "teks" }
            if (out.size < 170) out.add(El(n, r, t, k))
        }
        els = out; return out
    }
    fun daftar(): String {
        val l = pindai(); val w = resources.displayMetrics.widthPixels.toFloat(); val h = resources.displayMetrics.heightPixels.toFloat()
        return "<layar app=\"${appSekarang()}\">\n" + l.mapIndexed { i, e -> "$i ${e.k} \"${e.t.take(if (e.k == "teks") 220 else 90)}\" (${(e.r.centerX() / w * 1000).toInt()},${(e.r.centerY() / h * 1000).toInt()})" }.joinToString("\n").take(14000) + "\n</layar>"
    }
    /** Versi pendek buat otak offline. */
    fun ringkas(): String = pindai().withIndex().filter { it.value.k != "teks" || it.index < 12 }.take(60).joinToString("\n") { (i, e) -> "$i. ${e.t.take(70)} [${e.k.substringBefore('(')}]" }
    fun bisaDipencet(i: Int) = els.getOrNull(i)?.let { it.k != "teks" } ?: false
    fun semuaTeks(): String { val o = LinkedHashSet<String>(); jalanSemua { if (it.isVisibleToUser && !it.isPassword) { val t = teksNya(it); if (t.length > 1) o.add(t) } }; return o.joinToString("\n") }
    fun adaRahasia(): Boolean { var x = false; jalanSemua { if (it.isPassword) x = true }; return x }
    fun kotak(i: Int) = els.getOrNull(i)?.r
    fun label(i: Int) = els.getOrNull(i)?.let { it.t.ifEmpty { "tombol tanpa nama" } }
    fun petunjuk(): String { var s = ""; jalanSemua { if (it.isFocused && it.isEditable) s = (if (Build.VERSION.SDK_INT >= 26) it.hintText?.toString() else null) ?: "" }; return s }
    fun pencet(i: Int): Boolean = els.getOrNull(i)?.let { klik(it.n, it.r) } ?: false
    private fun klik(n: AccessibilityNodeInfo, r: Rect): Boolean { var x: AccessibilityNodeInfo? = n; var k = 0; while (x != null && k++ < 6) { if (x.isClickable && x.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true; x = x.parent }; return ketuk(r.exactCenterX(), r.exactCenterY()) }
    fun titik(x: Float, y: Float) = ketuk(x * resources.displayMetrics.widthPixels, y * resources.displayMetrics.heightPixels)
    private fun gerak(p: Path, ms: Long): Boolean { val f = CompletableFuture<Boolean>(); if (!dispatchGesture(GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(p, 0, ms)).build(), object : GestureResultCallback() { override fun onCompleted(g: GestureDescription?) { f.complete(true) }; override fun onCancelled(g: GestureDescription?) { f.complete(false) } }, null)) return false; return try { f.get(3, TimeUnit.SECONDS) } catch (e: Exception) { false } }
    private fun ketuk(x: Float, y: Float) = gerak(Path().apply { moveTo(x, y); lineTo(x + 1, y + 1) }, 60)

    private fun isiKe(n: AccessibilityNodeInfo, t: String): Boolean { n.performAction(AccessibilityNodeInfo.ACTION_FOCUS); return n.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, t) }) }
    fun ketik(i: Int, t: String): String { val e = els.getOrNull(i) ?: return "nomor gak ada"; if (e.n.isPassword) return "itu kolom rahasia, user harus ngisi sendiri"; if (isiKe(e.n, t)) return "ok"; klik(e.n, e.r); Thread.sleep(500); return if (kolom()?.let { !it.isPassword && isiKe(it, t) } == true) "ok" else "gagal" }
    private fun kolom(): AccessibilityNodeInfo? { var f: AccessibilityNodeInfo? = null; var g: AccessibilityNodeInfo? = null; jalanSemua { if (it.isEditable && it.isVisibleToUser) { if (it.isFocused) f = it; g = it } }; return f ?: g }

    fun aksi(a: String): Boolean {
        val w = resources.displayMetrics.widthPixels.toFloat(); val h = resources.displayMetrics.heightPixels.toFloat()
        fun geser(x1: Float, y1: Float, x2: Float, y2: Float) = gerak(Path().apply { moveTo(w * x1, h * y1); lineTo(w * x2, h * y2) }, 320)
        fun gulung(maju: Boolean): Boolean { var ok: AccessibilityNodeInfo? = null; var luas = 0; jalanSemua { if (it.isScrollable && it.isVisibleToUser) { val r = Rect(); it.getBoundsInScreen(r); if (r.width() * r.height() > luas) { luas = r.width() * r.height(); ok = it } } }; return ok?.performAction(if (maju) AccessibilityNodeInfo.ACTION_SCROLL_FORWARD else AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD) ?: false }
        return when {
            a == "back" -> performGlobalAction(GLOBAL_ACTION_BACK); a == "home" -> performGlobalAction(GLOBAL_ACTION_HOME); a == "recents" -> performGlobalAction(GLOBAL_ACTION_RECENTS)
            a == "notif" -> performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS); a == "quick" -> performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS); a == "split" -> performGlobalAction(GLOBAL_ACTION_TOGGLE_SPLIT_SCREEN)
            a == "lock" -> Build.VERSION.SDK_INT >= 28 && performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN)
            a == "shot" -> { Tampilan.sembunyi(); Thread.sleep(350); Build.VERSION.SDK_INT >= 28 && performGlobalAction(GLOBAL_ACTION_TAKE_SCREENSHOT) }
            a == "down" -> geser(.5f, .72f, .5f, .28f) || gulung(true); a == "up" -> geser(.5f, .3f, .5f, .75f) || gulung(false)
            a == "left" -> geser(.8f, .5f, .2f, .5f); a == "right" -> geser(.2f, .5f, .8f, .5f)
            a == "top" -> { var n = 0; while (n++ < 25 && gulung(false)) Thread.sleep(120); true }
            a == "bottom" -> { var n = 0; while (n++ < 25 && gulung(true)) Thread.sleep(120); true }
            a.startsWith("click:") -> { val q = a.drop(6); val l = pindai(); val e = Teks.palingMirip(q, l.filter { it.k != "teks" }, 0.72) { it.t } ?: Teks.palingMirip(q, l, 0.78) { it.t }; if (e == null || Agen.DUIT.containsMatchIn(appSekarang())) false else klik(e.n, e.r) }
            a.startsWith("type:") -> { val k = kolom(); if (k == null || k.isPassword) false else { val lama = if (k.isShowingHintText) "" else k.text?.toString() ?: ""; isiKe(k, if (lama.isBlank()) a.drop(5) else "$lama ${a.drop(5)}") } }
            a == "clear" -> kolom()?.let { isiKe(it, "") } ?: false
            a == "enter" -> { val k = kolom() ?: return false; Build.VERSION.SDK_INT >= 30 && k.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.id) }
            else -> true
        }
    }

    /** Nunggu app tertentu ada di depan. */
    fun tungguApp(p: String, ms: Long): Boolean { val b = System.currentTimeMillis() + ms; while (System.currentTimeMillis() < b) { if (appSekarang() == p) return true; Thread.sleep(150) }; return false }
    fun tungguKolom(ms: Long): Boolean { val b = System.currentTimeMillis() + ms; while (System.currentTimeMillis() < b) { if (kolom() != null) return true; Thread.sleep(200) }; return false }
    fun tungguBerubah(ms: Long, batal: () -> Boolean): Boolean { Thread.sleep(700); val a = System.currentTimeMillis(); val s0 = semuaTeks().hashCode(); val b = a + ms; while (System.currentTimeMillis() < b && !batal()) { Thread.sleep(300); if (berubah > a && semuaTeks().hashCode() != s0) return true }; return false }
    /** Klik tombol yang namanya cocok salah satu pola. */
    fun klikPola(p: Regex): Boolean { val e = pindai().filter { it.k == "tombol" && p.containsMatchIn(it.t.trim()) }.minByOrNull { it.t.length } ?: return false; return e.n.isEnabled && klik(e.n, e.r) }
    /** Tombol paling kanan yang sejajar kolom ketik: biasanya tombol kirim. */
    fun klikKanan(): Boolean { val l = pindai(); val k = l.lastOrNull { it.k == "kolom" } ?: return false; val e = l.filter { it.k == "tombol" && it.n.isEnabled && it.r.centerY() in (k.r.top - 40)..(k.r.bottom + 260) && it.r.centerX() > k.r.centerX() && it.r.width() < 400 }.maxByOrNull { it.r.centerX() + it.r.centerY() } ?: return false; return klik(e.n, e.r) }

    fun gambar(cb: (Bitmap?) -> Unit) {
        if (Build.VERSION.SDK_INT < 30) { cb(null); return }
        try { takeScreenshot(Display.DEFAULT_DISPLAY, mainExecutor, object : TakeScreenshotCallback { override fun onSuccess(s: ScreenshotResult) { val b = Bitmap.wrapHardwareBuffer(s.hardwareBuffer, s.colorSpace)?.copy(Bitmap.Config.ARGB_8888, false); s.hardwareBuffer.close(); cb(b) }; override fun onFailure(e: Int) { cb(null) } }) } catch (e: Exception) { cb(null) }
    }
    fun jepret(): ByteArray? { val f = CompletableFuture<Bitmap?>(); gambar { f.complete(it) }; val b = try { f.get(3, TimeUnit.SECONDS) } catch (e: Exception) { null } ?: return null
        val k = 1024f / maxOf(b.width, b.height); val s = Bitmap.createScaledBitmap(b, (b.width * k).toInt(), (b.height * k).toInt(), true); return ByteArrayOutputStream().also { s.compress(Bitmap.CompressFormat.JPEG, 60, it) }.toByteArray() }
}
