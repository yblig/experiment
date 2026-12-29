package com.yblig.ketikin

import android.content.Context
import android.graphics.*
import android.view.View
import androidx.core.graphics.PathParser

/** Ikon garis 24x24, digambar dari path sendiri. */
object Ikon {
    val D = mapOf(
        "shift" to "M12 4 4.500 12H8.500V19H15.500V12H19.500Z", "hapus" to "M9 5H20A1.500 1.500 0 0 1 21.500 6.500V17.500A1.500 1.500 0 0 1 20 19H9L2.500 12ZM11.500 9.500 16.500 14.500M16.500 9.500 11.500 14.500",
        "enter" to "M20 5V11A3 3 0 0 1 17 14H4.500M9 9.500 4.500 14 9 18.500", "cari" to "M10.500 4A6.500 6.500 0 1 0 10.500 17A6.500 6.500 0 1 0 10.500 4ZM15.500 15.500 20.500 20.500", "kirim" to "M4 12H19M13 5.500 19.500 12 13 18.500", "selesai" to "M4.500 12.500 9.500 17.500 19.500 6.500",
        "emoji" to "M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM8 14C9 16 10.500 16.800 12 16.800S15 16 16 14M9 9.200V9.800M15 9.200V9.800",
        "terjemah" to "M3.500 6H13.500M8.500 3.500V6M11.500 6C10.500 10.500 7.500 13.500 4 15M5.500 9C6.500 11.500 9 13.700 11.500 14.700M11.500 20.500 16 10.500 20.500 20.500M13 17.300H19",
        "font" to "M3 18.500 8 5.500 13 18.500M4.700 14.300H11.300M18 11.500A3 3.500 0 1 0 18 18.500A3 3.500 0 0 0 18 11.500M21 11.300V18.700", "bacain" to "M4 9.500V14.500H7.500L12.500 18.500V5.500L7.500 9.500ZM16 9.200A4 4 0 0 1 16 14.800M18.500 6.500A7.800 7.800 0 0 1 18.500 17.500",
        "mik" to "M12 3.500A3 3 0 0 0 9 6.500V11.500A3 3 0 0 0 15 11.500V6.500A3 3 0 0 0 12 3.500ZM5.500 11.500A6.500 6.500 0 0 0 18.500 11.500M12 18V21", "tema" to "M12 3.500A8.500 8.500 0 1 0 12 20.500C13.500 20.500 13.800 19.300 13.200 18.300 12.400 17 13.200 15.500 14.800 15.500H17A3.500 3.500 0 0 0 20.500 12C20.500 7.300 16.700 3.500 12 3.500ZM7.800 12V12.100M10 7.800V7.900M14.800 7.800V7.900",
        "suara" to "M4 7H20V17H4ZM7.500 10.500H7.600M11 10.500H11.100M14.500 10.500H14.600M8.500 14H15.500", "setelan" to "M4 7H13M17 7H20M4 17H7M11 17H20M15 4.800A2.200 2.200 0 1 0 15 9.200A2.200 2.200 0 1 0 15 4.800ZM9 14.800A2.200 2.200 0 1 0 9 19.200A2.200 2.200 0 1 0 9 14.800Z",
        "tutup" to "M6 6 18 18M18 6 6 18", "bawah" to "M5.500 9 12 15.500 18.500 9", "kiri" to "M15 5.500 8.500 12 15 18.500", "kanan" to "M9 5.500 15.500 12 9 18.500", "tukar" to "M4 8.500H19M15 4.500 19 8.500M20 15.500H5M9 19.500 5 15.500",
        "keyboard" to "M3 6.500H21V17.500H3ZM6.500 10H6.600M10 10H10.100M13.500 10H13.600M17 10H17.100M8 14H16", "putar" to "M7.500 4.500 19 12 7.500 19.500Z", "stop" to "M6.500 6.500H17.500V17.500H6.500Z", "tempel" to "M9 5H6V20.500H18V5H15M9 3.500H15V7H9Z", "bagi" to "M12 15V3.500M7.500 7.500 12 3.500 16.500 7.500M5 12.500V20.500H19V12.500",
        "pin" to "M9 4H15L14.500 10 17.500 13.500H6.500L9.500 10ZM12 13.500V20.500",
        "globe" to "M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM3 12H21M12 3C15 6 15.500 9 15.500 12S15 18 12 21C9 18 8.500 15 8.500 12S9 6 12 3Z", "tambah" to "M12 5V19M5 12H19", "bintang" to "M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4ZM12 8V12L14.500 14",
    )
    private val simpan = HashMap<String, Path>()
    fun path(n: String): Path = simpan.getOrPut(n) { PathParser.createPathFromPathData(D.getValue(n)) }
    private val cat = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    fun gambar(c: Canvas, n: String, x: Float, y: Float, u: Float, warna: Int, isi: Boolean = false, tebal: Float = 1.8f) {
        c.save(); c.translate(x - u / 2, y - u / 2); c.scale(u / 24, u / 24); cat.color = warna; cat.strokeWidth = tebal; cat.style = if (isi) Paint.Style.FILL_AND_STROKE else Paint.Style.STROKE
        c.drawPath(path(n), cat); c.restore()
    }
}

/** Tombol ikon di bar dan panel. */
class TombolIkon(c: Context, val ikon: String, ket: String, val warna: Int, val aksen: Int, val teksAksen: Int, val ukuran: Float = 23f, klik: () -> Unit) : View(c) {
    var nyala = false; set(v) { if (field != v) { field = v; invalidate() } }
    private val d = resources.displayMetrics.density
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    init { contentDescription = ket; if (android.os.Build.VERSION.SDK_INT >= 26) tooltipText = ket; isClickable = true; isFocusable = false; setOnClickListener { klik() } }
    override fun drawableStateChanged() { super.drawableStateChanged(); invalidate() }
    override fun onDraw(c: Canvas) {
        val r = minOf(width, height) / 2f - 3 * d
        if (nyala || isPressed) { p.color = if (nyala) aksen else (warna and 0xFFFFFF) or 0x22000000; c.drawCircle(width / 2f, height / 2f, r, p) }
        Ikon.gambar(c, ikon, width / 2f, height / 2f, ukuran * d, if (nyala) teksAksen else warna)
    }
}

object Huruf {
    val NAMA = linkedMapOf("inter" to "Inter", "archivo" to "Archivo", "nunito" to "Nunito", "fredoka" to "Fredoka", "mono" to "JetBrains Mono", "piksel" to "Pixelify", "mesintik" to "Special Elite", "caveat" to "Caveat")
    private val simpan = HashMap<String, Typeface>()
    fun ambil(c: Context, n: String): Typeface = simpan.getOrPut(n) {
        c.resources.getFont(when (n) { "archivo" -> R.font.archivo; "nunito" -> R.font.nunito; "fredoka" -> R.font.fredoka; "mono" -> R.font.mono; "piksel" -> R.font.piksel; "mesintik" -> R.font.mesintik; "caveat" -> R.font.caveat; else -> R.font.inter })
    }
}
