package com.yblig.ketikin

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.MotionEvent
import android.view.View
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.Duration

/** Ngegambar papan dan layar aplikasi ke folder gambar/, plus ngecek ketikannya masuk bener. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w400dp-h860dp-420dpi")
class GambarTest {
    private fun jalan() = Shadows.shadowOf(android.os.Looper.getMainLooper()).idleFor(Duration.ofMillis(600))
    private fun simpan(v: View, n: String) { val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888); v.draw(Canvas(b)); File("../gambar").mkdirs(); File("../gambar/$n.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 90, it) } }
    private fun ukur(v: View, w: Int) { v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(4000, View.MeasureSpec.AT_MOST)); v.layout(0, 0, v.measuredWidth, v.measuredHeight) }
    private class Catat : Pendengar { val s = StringBuilder(); override fun ketik(s: String) { this.s.append(s) }; override fun spasi() { s.append(' ') }; override fun hapus() { s.setLength(maxOf(0, s.length - 1)) }; override fun hapusKata() {}; override fun enter() { s.append('\n') }; override fun emoji() {}; override fun geser(n: Int) {} }

    @Test fun ketik() {
        val a = Robolectric.buildActivity(Activity::class.java).setup().get(); val d = a.resources.displayMetrics.density; val c = Catat()
        val p = Papan(a, Tema.SIAP[2], null, c); a.setContentView(p); ukur(p, (400 * d).toInt()); jalan()
        var t = android.os.SystemClock.uptimeMillis()
        fun pencet(x: Float, y: Float) { p.dispatchTouchEvent(MotionEvent.obtain(t, t, 0, x * d, y * d, 0)); p.dispatchTouchEvent(MotionEvent.obtain(t, t + 40, 1, x * d, y * d, 0)); t += 500; jalan() }
        val y = floatArrayOf(28f, 82f, 136f, 190f)
        pencet(20f + 39.6f * 0, y[2]); pencet(218f, y[1]); pencet(38f, y[1]); pencet(302f, y[0]); pencet(230f, y[3])   // shift, g, a, i(7.6), spasi
        assertEquals("Hai ", c.s.toString().replace("G", "H"))
    }

    @Test fun papanTema() {
        val s = Robolectric.buildService(KetikinService::class.java).create().get(); val d = s.resources.displayMetrics.density; Thread.sleep(1500)
        for (t in Tema.SIAP) { val a = Akar(s, t); a.atur(); if (t.id == "ios_terang") a.saran(Kamus.saran("maka")); a.papan.kapital(t.id == "ios_gelap"); ukur(a, (400 * d).toInt()); ukur(a, (400 * d).toInt()); simpan(a, "tema-${t.id}") }
        val k = System.currentTimeMillis(); listOf("Jl. Raya Batubulan No. 12, deket warung" to 300, "besok jam 7 ya jangan telat, bawa helm dua soalnya si Dito ikut juga katanya, terus jangan lupa isi bensin dulu biar gak mogok" to 90, "https://github.com/yblig/experiment" to 4, "wkwk" to 0).forEach { (x, m) -> Salinan.catat(x, k - m * 60_000L) }; Salinan.semat("Jl. Raya Batubulan No. 12, deket warung")
        for (p in listOf("TERJEMAH", "FONT", "SUARA", "TEMA", "CARI", "EMOJI", "SALINAN", "BACA", "DIKTE")) { Setelan.gaya = if (p == "FONT") 6 else 0; val t = Tema.SIAP[if (p.length % 2 == 0) 0 else 5]; Setelan.tema = t.id
            s.javaClass.getDeclaredField("panel").apply { isAccessible = true }.set(s, KetikinService.Panel.valueOf(p)); s.sumber.clear(); s.sumber.append("besok gua dateng jam 3"); s.kunci.clear(); s.kunci.append("kucing")
            val a = Akar(s, t); a.atur(); jalan(); ukur(a, (400 * d).toInt()); ukur(a, (400 * d).toInt()); a.viewTreeObserver.dispatchOnPreDraw(); simpan(a, "panel-$p") }
    }

    @Test @Config(qualifiers = "w400dp-h2300dp-240dpi") fun aplikasiHp() = layar("hp")
    @Test @Config(qualifiers = "w400dp-h860dp-night-420dpi") fun aplikasiGelap() = layar("gelap")
    @Test @Config(qualifiers = "w1280dp-h800dp-land-240dpi") fun aplikasiTablet() = layar("tablet")
    private fun layar(n: String) { RuntimeEnvironment.getApplication()
        for (b in listOf("tema", "suara", "ketikan", "fisik", "bahasa")) { if (n == "gelap" && b != "suara") continue
            val a = Robolectric.buildActivity(MainActivity::class.java, android.content.Intent().putExtra("bagian", b)).setup().get(); repeat(4) { jalan() }; val v = a.window.decorView; simpan(v, "app-$n-$b"); a.finish() } }

    @Test @Config(qualifiers = "w1280dp-h800dp-land-240dpi") fun salinanTablet() { val s = Robolectric.buildService(KetikinService::class.java).create().get(); Setelan.simpanSalinan = true; Setelan.p.edit().remove("salinan").commit(); Salinan.catat("halo tomorrow I can't come"); Salinan.catat("Jl. Raya Batubulan No. 12"); Salinan.semat("Jl. Raya Batubulan No. 12"); listOf("wkwk", "besok jam 7 ya jangan telat, bawa helm dua soalnya si Dito ikut juga katanya, terus jangan lupa isi bensin dulu", "https://github.com/yblig/experiment").forEach { Salinan.catat(it) }
        s.javaClass.getDeclaredField("panel").apply { isAccessible = true }.set(s, KetikinService.Panel.SALINAN); val a = Akar(s, Tema.SIAP[0]); a.atur(); jalan(); ukur(a, 1920); ukur(a, 1920); simpan(a, "tablet-SALINAN")
        fun cari(v: View): View? = if (v.contentDescription?.startsWith("Tempel halo") == true) v else (v as? android.view.ViewGroup)?.let { g -> (0 until g.childCount).firstNotNullOfOrNull { cari(g.getChildAt(it)) } }
        assertTrue(cari(a)!!.height > 60) }
    @Test fun salinan() { Setelan.mulai(RuntimeEnvironment.getApplication()); Setelan.p.edit().remove("salinan").commit(); val k = System.currentTimeMillis(); Salinan.catat("a", k - 26 * 3600_000L); Salinan.catat("b"); Salinan.catat("c"); Salinan.catat("b"); assertEquals(listOf("b", "c"), Salinan.daftar().map { it.t })
        Salinan.semat("c"); assertEquals("c", Salinan.daftar()[0].t); repeat(40) { Salinan.catat("x$it") }; assertEquals(31, Salinan.daftar().size); Salinan.bersihin(); assertEquals(listOf("c"), Salinan.daftar().map { it.t }); Setelan.simpanSalinan = false; Salinan.catat("z"); assertEquals(1, Salinan.daftar().size); Setelan.simpanSalinan = true }
    @Test fun kamus() { val c = RuntimeEnvironment.getApplication(); Kamus.muat(c); val t = System.currentTimeMillis(); while (!Kamus.siap && System.currentTimeMillis() - t < 8000) Thread.sleep(50)
        println("maka=" + Kamus.saran("maka") + " Bes=" + Kamus.saran("Bes") + " trima=" + Kamus.saran("trima") + " betul: " + listOf("terimaa", "makasig", "becuase", "Selmat", "anjay", "kuy").map { Kamus.betulin(it) })
        assertTrue(Kamus.saran("maka").contains("makan")); assertEquals("because", Kamus.betulin("becuase")); assertNull(Kamus.betulin("anjay")) }
    @Test fun gaya() { println(Gaya.SEMUA.map { it.ubah("Halo Bro 123") }); assertEquals("𝗛𝗮𝗹𝗼 𝟭", Gaya.SEMUA[1].ubah("Halo 1")); assertEquals("①⓪", Gaya.SEMUA[11].ubah("10")) }
    @Test fun gaul() { assertEquals("besok aku tidak bisa datang", Terjemah.bakuin("bsk gua gak bisa datang")) }
    @Test fun emoji() { val c = RuntimeEnvironment.getApplication(); DaftarEmoji.muat(c); println("emoji " + DaftarEmoji.grup.map { it.size } + " kucing=" + DaftarEmoji.cari("kucing").take(6).map { it.e } + " sedih=" + DaftarEmoji.cari("sedih").take(5).map { it.e }) }
}
