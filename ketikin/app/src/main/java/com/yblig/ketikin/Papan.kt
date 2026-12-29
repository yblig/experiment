package com.yblig.ketikin

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.*
import android.os.*
import android.util.SparseArray
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import androidx.core.graphics.ColorUtils
import kotlin.math.abs
import kotlin.math.roundToInt

enum class T { HURUF, SPASI, ENTER, HAPUS, SHIFT, HALAMAN, EMOJI }

class Tombol(val jenis: T, val teks: String, val lebar: Float = 1f, val alt: String = "", val ikon: String = "") {
    val r = RectF(); var no = 0; var sejak = -1000L
    val bunyi get() = when (jenis) { T.SPASI -> Suara.Jenis.SPASI; T.ENTER -> Suara.Jenis.ENTER; T.HAPUS -> Suara.Jenis.HAPUS; T.SHIFT, T.HALAMAN, T.EMOJI -> Suara.Jenis.SPASI; else -> Suara.Jenis.HURUF }
}

interface Pendengar { fun ketik(s: String); fun spasi(); fun hapus(); fun hapusKata(); fun enter(); fun emoji(); fun geser(n: Int) }

/** Papan ketiknya. Digambar sendiri di canvas biar enteng dan semua bagiannya bisa diatur. */
class Papan(c: Context, val t: Tema, val gelembung: Gelembung?, val dengar: Pendengar, private val skala: Float = 1f) : View(c) {
    enum class Shift { MATI, SEKALI, KUNCI }
    private val d = resources.displayMetrics.density
    private val besar = resources.configuration.smallestScreenWidthDp >= 600
    private val rebah = resources.configuration.orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE
    private val ios = t.gaya == "ios"
    var halaman = "abc"; private set
    var shift = Shift.MATI; private set
    private var ragam = ""               // "", email, url, angka
    private var aksi = EditorInfo.IME_ACTION_NONE
    private var baris: List<List<Tombol>> = emptyList()
    private val semua get() = baris.flatten()
    private val huruf = Huruf.ambil(c, t.huruf)
    private val cat = Paint(Paint.ANTI_ALIAS_FLAG); private val pt = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply { textAlign = Paint.Align.CENTER; typeface = huruf }
    private val garis = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 1.2f * d }
    private val tangan = Handler(Looper.getMainLooper())
    private val getar = if (Build.VERSION.SDK_INT >= 31) c.getSystemService(VibratorManager::class.java)?.defaultVibrator else @Suppress("DEPRECATION") c.getSystemService(Vibrator::class.java)
    private val rr = RectF()

    private val tinggiBaris: Float get() = (if (besar) (if (rebah) 56f else 62f) else if (rebah) 41f else 54f) * d * Setelan.tinggi / 100f * skala

    init { isHapticFeedbackEnabled = true; contentDescription = "Papan ketik"; susun() }

    fun atur(ragam: String, aksi: Int) { this.ragam = ragam; this.aksi = aksi; halaman = if (ragam == "angka") "angka" else "abc"; shift = Shift.MATI; susun() }
    fun kapital(ya: Boolean) { if (shift != Shift.KUNCI) { val b = if (ya) Shift.SEKALI else Shift.MATI; if (b != shift) { shift = b; invalidate() } } }

    private fun h(s: String, alt: List<String> = emptyList()) = s.mapIndexed { i, ch -> Tombol(T.HURUF, ch.toString(), alt = alt.getOrElse(i) { ALT[ch] ?: "" }) }

    private fun susun() {
        val hapus = { w: Float -> Tombol(T.HAPUS, "", w, ikon = "hapus") }
        val hal = { l: String, ke: String, w: Float -> Tombol(T.HALAMAN, l, w, alt = ke) }
        val kosong = { w: Float -> Tombol(T.HURUF, "", w) }
        val enter = { w: Float -> Tombol(T.ENTER, if (ios) labelEnter() else "", w, ikon = if (ios) "" else ikonEnter()) }
        val bawah = { l: String, ke: String ->
            val khas = when (ragam) { "email" -> "@"; "url" -> "/"; else -> "" }
            if (ios) listOf(hal(if (l == "123") "123" else "ABC", ke, 1.25f), Tombol(T.EMOJI, "", 1.25f, ikon = "emoji")) + (if (khas.isEmpty()) listOf(Tombol(T.SPASI, "spasi", 5f)) else listOf(Tombol(T.SPASI, "spasi", 3f), Tombol(T.HURUF, khas), Tombol(T.HURUF, ".", alt = ".com|.id|.co.id"))) + enter(2.5f)
            else listOf(hal(if (l == "123") "?123" else "ABC", ke, 1.5f), Tombol(T.HURUF, khas.ifEmpty { "," }, alt = if (khas.isEmpty()) "!|?|;|:|'|\"" else ""), Tombol(T.EMOJI, "", ikon = "emoji"), Tombol(T.SPASI, "Indonesia · English", 4f), Tombol(T.HURUF, ".", alt = if (khas.isEmpty()) "?|!|…|,|-" else ".com|.id|.co.id"), enter(1.5f))
        }
        val angka = "1234567890"
        baris = when (halaman) {
            "abc" -> {
                val s = when (Setelan.susunan) { "azerty" -> listOf("azertyuiop", "qsdfghjklm", "wxcvbn"); "qwertz" -> listOf("qwertzuiop", "asdfghjkl", "yxcvbnm"); else -> listOf("qwertyuiop", "asdfghjkl", "zxcvbnm") }
                val a1 = s[0].mapIndexed { i, ch -> (if (Setelan.barisAngka) "" else angka[i] + "|") + (ALT[ch] ?: "") }.map { it.trimEnd('|') }
                val sisi = (10f - s[2].length) / 2
                listOfNotNull(if (Setelan.barisAngka) h(angka) else null, h(s[0], a1), if (s[1].length == 9) listOf(kosong(.5f)) + h(s[1]) + kosong(.5f) else h(s[1]),
                    if (ios) listOf(Tombol(T.SHIFT, "", sisi - .2f, ikon = "shift"), kosong(.2f)) + h(s[2]) + kosong(.2f) + hapus(sisi - .2f) else listOf(Tombol(T.SHIFT, "", sisi, ikon = "shift")) + h(s[2]) + hapus(sisi), bawah("123", "sim1"))
            }
            "sim1" -> if (ios) listOf(h(angka), h("-/:;()$&@\""), listOf(hal("#+=", "sim2", 1.3f), kosong(.2f)) + ".,?!'".map { Tombol(T.HURUF, it.toString(), 1.4f) } + kosong(.2f) + hapus(1.3f), bawah("abc", "abc"))
                else listOf(h(angka), h("@#\$_&-+()/"), listOf(hal("=\\<", "sim2", 1.5f)) + h("*\"':;!?") + hapus(1.5f), bawah("abc", "abc"))
            "sim2" -> if (ios) listOf(h("[]{}#%^*+="), h("_\\|~<>€£¥•"), listOf(hal("123", "sim1", 1.3f), kosong(.2f)) + ".,?!'".map { Tombol(T.HURUF, it.toString(), 1.4f) } + kosong(.2f) + hapus(1.3f), bawah("abc", "abc"))
                else listOf(h("~`|•√π÷×§∆"), h("£¢€¥^°={}\\"), listOf(hal("?123", "sim1", 1.5f)) + h("%©®✓[]<") + hapus(1.5f), bawah("abc", "abc"))
            else -> { val w = 2.5f; fun k(s: String, a: String = "") = Tombol(T.HURUF, s, w, a)
                listOf(listOf(k("1"), k("2"), k("3"), hapus(w)), listOf(k("4"), k("5"), k("6"), k("-", "/|(|)")), listOf(k("7"), k("8"), k("9"), k(",", " |;")), listOf(k("+", "*|#"), k("0"), k(".", ":|/"), enter(w))) }
        }
        var n = 0; baris.forEach { b -> b.forEach { it.no = n++ } }
        tata(width); requestLayout(); invalidate()
    }

    private fun labelEnter() = when (aksi) { EditorInfo.IME_ACTION_SEARCH -> "cari"; EditorInfo.IME_ACTION_SEND -> "kirim"; EditorInfo.IME_ACTION_GO -> "buka"; EditorInfo.IME_ACTION_NEXT -> "lanjut"; EditorInfo.IME_ACTION_DONE -> "selesai"; else -> "enter" }
    private fun ikonEnter() = when (aksi) { EditorInfo.IME_ACTION_SEARCH -> "cari"; EditorInfo.IME_ACTION_SEND, EditorInfo.IME_ACTION_GO, EditorInfo.IME_ACTION_NEXT -> "kirim"; EditorInfo.IME_ACTION_DONE -> "selesai"; else -> "enter" }

    override fun onMeasure(w: Int, h: Int) = setMeasuredDimension(MeasureSpec.getSize(w), (tinggiBaris * jumlahBaris() + 6 * d * skala).roundToInt())
    private fun jumlahBaris() = 4f + if (Setelan.barisAngka && ragam != "angka") .82f else 0f
    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) = tata(w)

    private fun tata(w: Int) {
        if (w == 0) return
        val tepi = 2 * d; val belah = Setelan.belah && w / d >= 600 * skala; val celah = if (belah) w * .22f else 0f
        val u = (w - tepi * 2 - celah) / 10f; val tb = tinggiBaris; val pas = tb * jumlahBaris() / baris.size
        var y = 3 * d * skala
        baris.forEachIndexed { i, b ->
            val tinggi = if (halaman == "abc" && Setelan.barisAngka) (if (i == 0) tb * .82f else tb) else pas
            var x = tepi
            val dobel = ArrayList<Tombol>()
            for (k in b) {
                val l = k.lebar * u; val tengah = (w - celah) / 2f
                val geser = if (belah && x + l / 2 >= tengah) celah else 0f
                k.r.set(x + geser, y, x + l + geser, y + tinggi)
                if (belah && k.jenis == T.SPASI) { k.r.set(x, y, tengah.coerceIn(x + u, x + l), y + tinggi); dobel += Tombol(T.SPASI, "", k.lebar).also { it.no = k.no; it.r.set(tengah + celah, y, x + l + celah, y + tinggi) } }
                x += l
            }
            if (dobel.isNotEmpty() && dobel[0].r.width() > u * .8f) kembar = dobel[0] else if (b.any { it.jenis == T.SPASI }) kembar = null
            y += tinggi
        }
        if (!belah) kembar = null
    }
    private var kembar: Tombol? = null

    // ---- gambar
    private fun tampil(k: Tombol): String = if (k.jenis == T.HURUF) { val s = if (halaman == "abc" && shift != Shift.MATI) k.teks.uppercase() else k.teks; if (Setelan.gaya in 1..16) Gaya.aktif.ubah(s) else s } else k.teks
    private fun kotak(k: Tombol, o: RectF) { val jx = t.jarakX * d * skala / 2; val jy = t.jarakY * d * skala / 2; o.set(k.r.left + jx, k.r.top + jy, k.r.right - jx, k.r.bottom - jy) }
    private fun pelangi(x: Float, terang: Float = .62f) = ColorUtils.HSLToColor(floatArrayOf(((x / width * 300 + SystemClock.uptimeMillis() / 14f) % 360), .95f, terang))

    override fun onDraw(c: Canvas) {
        for (k in semua) if (k.teks.isNotEmpty() || k.ikon.isNotEmpty()) tombol(c, k)
        kembar?.let { tombol(c, it) }
        if (t.rgb && isShown) postInvalidateDelayed(50)
    }

    private fun tombol(c: Canvas, k: Tombol) {
        val tekan = (0 until jari.size()).any { jari.valueAt(it).k === k }
        val utama = k.jenis == T.ENTER && (aksi != EditorInfo.IME_ACTION_NONE && aksi != EditorInfo.IME_ACTION_UNSPECIFIED || !ios)
        val terangShift = k.jenis == T.SHIFT && shift != Shift.MATI
        val huruf = k.jenis == T.HURUF || k.jenis == T.SPASI
        var isi = when { utama -> t.aksen; terangShift -> if (ios) t.tombol else t.aksen; huruf -> t.tombol; else -> t.khusus }
        var warna = when { utama -> t.teksAksen; terangShift -> if (ios) t.teks else t.teksAksen; huruf -> t.teks; else -> t.teksKhusus }
        kotak(k, rr); val r = minOf(t.sudut * d * skala, rr.height() / 2, rr.width() / 2); val dalam = t.dalam * d * skala
        if (tekan && (dalam <= 1.5f * d * skala)) isi = if (ios && huruf && k.jenis == T.HURUF && !besar) isi else ColorUtils.blendARGB(isi, warna, .2f)
        if (dalam > 0 && !(tekan && dalam > 1.5f * d)) { cat.color = if (dalam > 1.5f * d && huruf) ColorUtils.blendARGB(t.tombol, t.bayang, .55f) else t.bayang; c.drawRoundRect(rr.left, rr.top + dalam, rr.right, rr.bottom + dalam, r, r, cat) }
        if (tekan && dalam > 1.5f * d) rr.offset(0f, dalam * .8f)
        cat.color = isi; c.drawRoundRect(rr, r, r, cat)
        if (dalam > 1.5f * d && !t.rgb && t.sudut > 0) { cat.color = ColorUtils.setAlphaComponent(Color.WHITE, if (Tema.lum(isi) > .5) 46 else 24); val e = 2.2f * d * skala; c.drawRoundRect(rr.left + e, rr.top + e * .8f, rr.right - e, rr.bottom - e * 1.6f, r * .8f, r * .8f, cat) }
        if (t.rgb) {
            val w = pelangi(rr.centerX()); garis.color = ColorUtils.setAlphaComponent(w, 150); c.drawRoundRect(rr, r, r, garis); if (!utama && !terangShift) warna = w
            val lewat = SystemClock.uptimeMillis() - k.sejak; if (lewat < 420) { cat.color = ColorUtils.setAlphaComponent(w, ((1 - lewat / 420f) * 210).toInt()); c.drawRoundRect(rr, r, r, cat); if (tekan) warna = Color.WHITE }
        } else if (t.garis != 0) { garis.color = t.garis; c.drawRoundRect(rr, r, r, garis) }
        val u = minOf(rr.height(), 58 * d * skala)
        if (k.ikon.isNotEmpty()) {
            Ikon.gambar(c, if (k.jenis == T.SHIFT && shift == Shift.KUNCI) "shift" else k.ikon, rr.centerX(), rr.centerY(), minOf(u * .56f, 28 * d * skala), warna, terangShift)
            if (k.jenis == T.SHIFT && shift == Shift.KUNCI) { cat.color = warna; c.drawRoundRect(rr.centerX() - 5 * d, rr.centerY() + u * .27f, rr.centerX() + 5 * d, rr.centerY() + u * .27f + 2 * d, d, d, cat) }
            return
        }
        val s = tampil(k); pt.color = warna
        pt.textSize = when { k.jenis == T.HURUF && s.length <= 2 -> u * (if (ios) .56f else .5f); else -> u * .36f }.coerceAtMost(30 * d * skala)
        if (k.jenis == T.SPASI) { pt.textSize = minOf(pt.textSize, 15 * d * skala); if (!ios) pt.alpha = 130 }
        val lw = pt.measureText(s); if (lw > rr.width() * .9f) pt.textSize *= rr.width() * .9f / lw
        c.drawText(s, rr.centerX(), rr.centerY() - (pt.ascent() + pt.descent()) / 2, pt); pt.alpha = 255
        // angka kecil di pojok, tanda bisa ditahan
        if (!ios && k.jenis == T.HURUF && halaman == "abc" && !Setelan.barisAngka && k.alt.firstOrNull()?.isDigit() == true) { pt.textSize = u * .2f; pt.alpha = 140; c.drawText(k.alt.take(1), rr.right - u * .15f, rr.top + u * .26f, pt); pt.alpha = 255 }
    }

    // ---- sentuhan
    private class Jari(var k: Tombol, val x0: Float) { var beres = false; var kursor = false; var xk = x0; var pilihan: List<String>? = null; var pilih = 0 }
    private val jari = SparseArray<Jari>()
    private var tShift = 0L; private var tSpasi = 0L

    private fun cari(x: Float, y: Float): Tombol? = (semua + listOfNotNull(kembar)).filter { it.teks.isNotEmpty() || it.ikon.isNotEmpty() }.minByOrNull { val r = it.r
        val dx = if (x < r.left) r.left - x else if (x > r.right) x - r.right else 0f; val dy = if (y < r.top) r.top - y else if (y > r.bottom) y - r.bottom else 0f; dx * dx + dy * dy * 4 }

    fun rasa(ms: Int = Setelan.getar) { if (ms <= 0) return; runCatching { getar?.vibrate(VibrationEffect.createOneShot(ms.toLong(), (60 + ms * 5).coerceAtMost(255))) }.onFailure { performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP) } }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        val i = e.actionIndex; val id = e.getPointerId(i)
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
                for (n in 0 until jari.size()) jari.valueAt(n).let { if (!it.beres && it.pilihan == null && !it.kursor) { kerjakan(it.k); it.beres = true } }
                val k = cari(e.getX(i), e.getY(i)) ?: return true; k.sejak = SystemClock.uptimeMillis()
                val j = Jari(k, e.getX(i)); jari.put(id, j); Suara.tekan(k.bunyi, k.no); rasa()
                when (k.jenis) {
                    T.HAPUS -> { dengar.hapus(); j.beres = true; ulang(id, 0) }
                    T.SHIFT -> { j.beres = true; val s = SystemClock.uptimeMillis(); shift = when { s - tShift < 320 -> Shift.KUNCI; shift == Shift.MATI -> Shift.SEKALI; else -> Shift.MATI }; tShift = s }
                    T.HURUF -> if (k.alt.isNotEmpty()) tangan.postAtTime({ tahan(id) }, j, SystemClock.uptimeMillis() + 330)
                    else -> {}
                }
                balon(); invalidate()
            }
            MotionEvent.ACTION_MOVE -> for (n in 0 until e.pointerCount) {
                val j = jari.get(e.getPointerId(n)) ?: continue; val x = e.getX(n)
                val p = j.pilihan
                if (p != null) { val u = gelembung?.lebarPilih ?: (40 * d); val kiri = gelembung?.kiriPilih ?: 0f; val b = ((x - kiri) / u).toInt().coerceIn(p.indices); if (b != j.pilih) { j.pilih = b; balon() }; continue }
                if (j.k.jenis == T.SPASI) { val langkah = 11 * d
                    if (!j.kursor && abs(x - j.x0) > 18 * d) { j.kursor = true; j.beres = true; j.xk = x }
                    if (j.kursor) while (abs(x - j.xk) > langkah) { val a = if (x > j.xk) 1 else -1; dengar.geser(a); j.xk += a * langkah } }
                else if (j.k.jenis == T.HURUF && !j.beres) { val k = cari(x, e.getY(n)); if (k != null && k !== j.k && k.jenis == T.HURUF && !RectF(j.k.r).apply { inset(-8 * d, -8 * d) }.contains(x, e.getY(n))) { tangan.removeCallbacksAndMessages(j); j.k = k; balon(); invalidate() } }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP -> { val j = jari.get(id) ?: return true; tangan.removeCallbacksAndMessages(j); Suara.lepas(j.k.bunyi, j.k.no)
                val p = j.pilihan; jari.remove(id)
                if (p != null) { dengar.ketik(p[j.pilih]); usai() } else if (!j.beres) kerjakan(j.k)
                balon(); invalidate() }
            MotionEvent.ACTION_CANCEL -> { batal() }
        }
        return true
    }
    private fun batal() { for (n in 0 until jari.size()) tangan.removeCallbacksAndMessages(jari.valueAt(n)); jari.clear(); balon(); invalidate() }
    override fun onDetachedFromWindow() { super.onDetachedFromWindow(); batal() }

    private fun kerjakan(k: Tombol) { when (k.jenis) {
        T.HURUF -> { dengar.ketik(if (halaman == "abc" && shift != Shift.MATI) k.teks.uppercase() else k.teks); usai() }
        T.SPASI -> { val s = SystemClock.uptimeMillis(); if (s - tSpasi < 400 && Setelan.titikGanda) { tSpasi = 0; dengar.spasiGanda() } else { tSpasi = s; dengar.spasi() }; if (halaman.startsWith("sim") && ios) { halaman = "abc"; susun() } }
        T.ENTER -> dengar.enter(); T.EMOJI -> dengar.emoji()
        T.HALAMAN -> { halaman = k.alt; susun() }
        else -> {}
    } }
    private fun Pendengar.spasiGanda() = (this as? SpasiGanda)?.spasiDua() ?: spasi()
    private fun usai() { tSpasi = 0; if (shift == Shift.SEKALI) { shift = Shift.MATI; invalidate() } }

    private fun ulang(id: Int, n: Int) { val j = jari.get(id) ?: return
        tangan.postAtTime({ if (jari.get(id) === j) { if (n > 22) dengar.hapusKata() else dengar.hapus(); if (n % 2 == 0) Suara.tekan(Suara.Jenis.HAPUS, 0); ulang(id, n + 1) } }, j, SystemClock.uptimeMillis() + if (n == 0) 380 else if (n > 22) 150 else 48) }
    private fun tahan(id: Int) { val j = jari.get(id) ?: return; if (j.beres) return
        val a = j.k.alt.split('|').filter { it.isNotEmpty() }.map { if (shift != Shift.MATI) it.uppercase() else it }; if (a.isEmpty()) return
        j.pilihan = a; j.pilih = 0; rasa(); balon(); j.pilih = gelembung?.awalPilih ?: 0; balon() }

    private fun balon() {
        val g = gelembung ?: return
        val l = ArrayList<Gelembung.Isi>()
        for (n in 0 until jari.size()) { val j = jari.valueAt(n); if (j.k.jenis != T.HURUF) continue; val r = RectF(); kotak(j.k, r)
            if (j.pilihan != null) l += Gelembung.Isi(r, "", j.pilihan, j.pilih) else if (Setelan.gelembung && !besar && !j.beres) l += Gelembung.Isi(r, tampil(j.k), null, 0) }
        g.tampilin(this, l)
    }

    companion object {
        val ALT = mapOf('a' to "á|à|â|ä|ã|å|æ", 'e' to "é|è|ê|ë", 'i' to "í|ì|î|ï", 'o' to "ó|ò|ô|ö|õ|ø", 'u' to "ú|ù|û|ü", 'c' to "ç", 'n' to "ñ", 's' to "ß|ś", 'y' to "ÿ|ý", 'g' to "ğ", '$' to "Rp|€|£|¥", '-' to "–|—|•", '/' to "\\", '?' to "¿", '!' to "¡", '"' to "“|”|«|»", '\'' to "‘|’", '0' to "°", '1' to "½|¼", '&' to "§", '%' to "‰", '=' to "≠|≈", '<' to ">|≤", '•' to "°|·", '+' to "±", '(' to "[|{|<", ')' to "]|}|>")
    }
}
interface SpasiGanda { fun spasiDua() }

/** Lapisan paling atas: balon huruf ala iPhone dan pilihan pas tombol ditahan. */
class Gelembung(c: Context, val t: Tema) : View(c) {
    class Isi(val r: RectF, val s: String, val pilihan: List<String>?, val pilih: Int)
    private var l: List<Isi> = emptyList(); private val d = resources.displayMetrics.density
    private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val pt = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; typeface = Huruf.ambil(c, t.huruf) }
    val lebarPilih = 42 * d; var kiriPilih = 0f; private set; var awalPilih = 0; private set
    private val a = IntArray(2); private val b = IntArray(2)
    override fun onTouchEvent(event: MotionEvent) = false
    fun tampilin(dari: View, isi: List<Isi>) {
        if (l.isEmpty() && isi.isEmpty()) return
        getLocationInWindow(a); dari.getLocationInWindow(b); l = isi; l.forEach { it.r.offset((b[0] - a[0]).toFloat(), (b[1] - a[1]).toFloat()) }
        l.lastOrNull { it.pilihan != null }?.let { val w = lebarPilih * it.pilihan!!.size; val x = (it.r.centerX() - lebarPilih / 2).coerceIn(4 * d, maxOf(4 * d, width - w - 4 * d)); awalPilih = ((it.r.centerX() - x) / lebarPilih).toInt().coerceIn(it.pilihan.indices); kiriPilih = x - (b[0] - a[0]) }
        invalidate()
    }
    override fun onDraw(c: Canvas) {
        for (q in l) {
            val atas = if (Tema.lum(t.tombol) > .5) t.tombol else ColorUtils.blendARGB(t.tombol, Color.WHITE, .12f)
            if (q.pilihan == null) {
                val m = 9 * d; val r = 9 * d; val h = q.r.height(); val y = maxOf(d, q.r.top - h - 6 * d); val x0 = q.r.left - m; val x1 = q.r.right + m; val ty = y + h + 2 * d
                val f = Path().apply { moveTo(x0 + r, y); lineTo(x1 - r, y); quadTo(x1, y, x1, y + r); lineTo(x1, ty - r); cubicTo(x1, ty + 4 * d, q.r.right, ty, q.r.right, ty + 12 * d); lineTo(q.r.right, q.r.bottom - 5 * d); quadTo(q.r.right, q.r.bottom, q.r.right - 5 * d, q.r.bottom)
                    lineTo(q.r.left + 5 * d, q.r.bottom); quadTo(q.r.left, q.r.bottom, q.r.left, q.r.bottom - 5 * d); lineTo(q.r.left, ty + 12 * d); cubicTo(q.r.left, ty, x0, ty + 4 * d, x0, ty - r); lineTo(x0, y + r); quadTo(x0, y, x0 + r, y); close() }
                p.color = atas; p.setShadowLayer(4 * d, 0f, 1.5f * d, 0x55000000); c.drawPath(f, p); p.clearShadowLayer()
                pt.color = t.teks; pt.textSize = h * .72f; val w = pt.measureText(q.s); if (w > x1 - x0) pt.textSize *= (x1 - x0) / w; c.drawText(q.s, q.r.centerX(), y + h / 2 - (pt.ascent() + pt.descent()) / 2, pt)
            } else {
                val h = 46 * d; val y = maxOf(d, q.r.top - h - 6 * d); a[0] = 0; val x = (q.r.centerX() - lebarPilih / 2).coerceIn(4 * d, maxOf(4 * d, width - lebarPilih * q.pilihan.size - 4 * d))
                p.color = atas; p.setShadowLayer(5 * d, 0f, 2 * d, 0x55000000); c.drawRoundRect(x, y, x + lebarPilih * q.pilihan.size, y + h, 10 * d, 10 * d, p); p.clearShadowLayer()
                q.pilihan.forEachIndexed { i, s -> val kx = x + i * lebarPilih; if (i == q.pilih) { p.color = t.aksen; c.drawRoundRect(kx + 2 * d, y + 3 * d, kx + lebarPilih - 2 * d, y + h - 3 * d, 8 * d, 8 * d, p) }
                    pt.color = if (i == q.pilih) t.teksAksen else t.teks; pt.textSize = 22 * d; val w = pt.measureText(s); if (w > lebarPilih * .85f) pt.textSize *= lebarPilih * .85f / w; c.drawText(s, kx + lebarPilih / 2, y + h / 2 - (pt.ascent() + pt.descent()) / 2, pt) }
            }
        }
    }
}
