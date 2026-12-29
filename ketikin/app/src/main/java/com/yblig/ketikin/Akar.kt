package com.yblig.ketikin

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.*
import android.graphics.drawable.*
import android.text.TextUtils
import android.view.*
import android.widget.*
import androidx.core.graphics.ColorUtils
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.yblig.ketikin.KetikinService.Panel
import java.io.File
import java.util.Locale

/** Latar tema: gradasi, atau foto yang diredupin. */
class LatarTema(val t: Tema) : Drawable() {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val foto = if (t.foto.isEmpty()) null else runCatching { BitmapFactory.decodeFile(File(t.foto).path) }.getOrNull()
    override fun draw(c: Canvas) { val b = bounds
        if (foto != null) { val s = maxOf(b.width() / foto.width.toFloat(), b.height() / foto.height.toFloat()); val w = b.width() / s; val h = b.height() / s; val x = (foto.width - w) / 2; val y = (foto.height - h) / 2
            c.drawBitmap(foto, Rect(x.toInt(), y.toInt(), (x + w).toInt(), (y + h).toInt()), b, p); c.drawColor(ColorUtils.setAlphaComponent(Color.BLACK, t.redup * 255 / 100)); return }
        p.shader = LinearGradient(0f, 0f, 0f, b.height().toFloat(), t.latar, t.latar2, Shader.TileMode.CLAMP); c.drawRect(b, p) }
    override fun setAlpha(a: Int) {}; override fun setColorFilter(f: ColorFilter?) {}
    @Deprecated("") override fun getOpacity() = PixelFormat.OPAQUE
}

/** Bungkus semua yang keliatan: panel atas, bar, papan atau panel isi, sama lapisan balon. */
@SuppressLint("ViewConstructor")
class Akar(val s: KetikinService, val t: Tema) : ViewGroup(s) {
    private val d = resources.displayMetrics.density
    private fun dp(v: Int) = (v * d + .5f).toInt()
    private val diLatar = if (t.foto.isNotEmpty() || Tema.lum(t.latar) < .5) 0xFFF2F5F8.toInt() else 0xFF1B2530.toInt()
    private val huruf = Huruf.ambil(s, if (t.huruf == "piksel" || t.huruf == "caveat") "archivo" else t.huruf)
    private val gel = Gelembung(s, t)
    val papan = Papan(s, t, gel, s)
    private val kolom = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL }
    private val atas = FrameLayout(s); private val badan = FrameLayout(s)
    private val bar = LinearLayout(s).apply { gravity = Gravity.CENTER_VERTICAL }
    private val kabar = teks("", 13f, diLatar).apply { setPadding(dp(14), dp(5), dp(14), dp(5)); visibility = GONE; maxLines = 3 }
    private var saranKata: List<String> = emptyList(); private var alatDulu = false

    init {
        background = LatarTema(t); isMotionEventSplittingEnabled = false
        kolom.addView(atas, -1, -2); kolom.addView(kabar, -1, -2); kolom.addView(bar, -1, dp(46)); kolom.addView(badan, -1, -2)
        addView(kolom); addView(gel)
        setOnApplyWindowInsetsListener { _, i -> @Suppress("DEPRECATION") val b = if (android.os.Build.VERSION.SDK_INT >= 30) i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()) else android.graphics.Insets.of(i.systemWindowInsetLeft, 0, i.systemWindowInsetRight, i.systemWindowInsetBottom)
            kolom.setPadding(b.left, 0, b.right, b.bottom); i }
    }
    override fun onMeasure(w: Int, h: Int) { val l = MeasureSpec.getSize(w); kolom.measure(MeasureSpec.makeMeasureSpec(l, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(MeasureSpec.getSize(h), if (MeasureSpec.getMode(h) == MeasureSpec.UNSPECIFIED) MeasureSpec.UNSPECIFIED else MeasureSpec.AT_MOST))
        gel.measure(MeasureSpec.makeMeasureSpec(l, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(kolom.measuredHeight, MeasureSpec.EXACTLY)); setMeasuredDimension(l, kolom.measuredHeight) }
    override fun onLayout(c: Boolean, l: Int, t: Int, r: Int, b: Int) { kolom.layout(0, 0, r - l, b - t); gel.layout(0, 0, r - l, b - t) }

    // ---- bahan
    private fun teks(x: String, u: Float, w: Int) = TextView(s).apply { text = x; textSize = u; setTextColor(w); typeface = huruf; includeFontPadding = false }
    private fun bulat(w: Int, r: Int = 10, g: Int = 0, gw: Int = 0) = GradientDrawable().apply { setColor(w); cornerRadius = r * d; if (g > 0) setStroke(dp(g), gw) }
    private fun tekan(w: Int, r: Int = 10) = StateListDrawable().apply { addState(intArrayOf(android.R.attr.state_pressed), bulat(ColorUtils.blendARGB(w, if (Tema.lum(w) > .5) Color.BLACK else Color.WHITE, .16f), r)); addState(intArrayOf(), bulat(w, r)) }
    private fun ikon(n: String, ket: String, w: Int = diLatar, u: Float = 23f, f: () -> Unit) = TombolIkon(s, n, ket, w, t.aksen, t.teksAksen, u) { papan.rasa(); f() }
    private fun keping(x: String, nyala: Boolean, f: () -> Unit) = teks(x, 14f, if (nyala) t.teksAksen else t.teks).apply { gravity = Gravity.CENTER; setPadding(dp(13), 0, dp(13), 0); background = tekan(if (nyala) t.aksen else t.tombol, 9); maxLines = 1; setOnClickListener { papan.rasa(); f() } }
    private fun tombol(x: String, n: String, utama: Boolean, f: () -> Unit): View { val w = if (utama) t.teksAksen else t.teks
        return LinearLayout(s).apply { gravity = Gravity.CENTER; background = tekan(if (utama) t.aksen else t.tombol, 10); setPadding(dp(12), 0, dp(14), 0); contentDescription = x
            addView(object : View(s) { override fun onDraw(c: Canvas) = Ikon.gambar(c, n, width / 2f, height / 2f, 20 * d, w) }, dp(22), dp(22)); addView(teks(x, 14.5f, w).apply { setPadding(dp(7), 0, 0, 0); maxLines = 1; ellipsize = TextUtils.TruncateAt.END }); setOnClickListener { papan.rasa(); f() } } }
    private fun baris(vararg v: View, tinggi: Int = 40, jarak: Int = 6, bobot: Boolean = false) = LinearLayout(s).apply { gravity = Gravity.CENTER_VERTICAL; v.forEachIndexed { i, x -> addView(x, LinearLayout.LayoutParams(if (bobot) 0 else -2, dp(tinggi), if (bobot) 1f else 0f).apply { if (i > 0) leftMargin = dp(jarak) }) } }
    private fun gulung(isi: View, kunci: String) = HorizontalScrollView(s).apply { isHorizontalScrollBarEnabled = false; clipToPadding = false; setPadding(dp(8), 0, dp(8), 0); addView(isi); post { scrollX = gulungan[kunci] ?: 0 }; setOnScrollChangeListener { _, x, _, _, _ -> gulungan[kunci] = x } }

    // ---- susunan
    fun atur() {
        val p = s.panel; kabar.visibility = GONE
        atas.removeAllViews(); badan.removeAllViews(); gelombang = null; kotak = null; tDikte = null; bMik = null
        when (p) { Panel.TERJEMAH -> atas.addView(panelTerjemah()); Panel.FONT -> atas.addView(panelFont()); Panel.SUARA -> atas.addView(panelSuara()); Panel.TEMA -> atas.addView(panelTema()); Panel.CARI -> atas.addView(panelCari()); else -> {} }
        val tinggiPenuh = { papan.measure(MeasureSpec.makeMeasureSpec(resources.displayMetrics.widthPixels, MeasureSpec.EXACTLY), 0); papan.measuredHeight }
        val t = if (s.papanTampil()) tinggiPenuh() else dp(236)
        (papan.parent as? ViewGroup)?.removeView(papan)
        when (p) { Panel.EMOJI -> badan.addView(panelEmoji(), -1, t); Panel.BACA -> badan.addView(panelBaca(), -1, t); Panel.SALINAN -> badan.addView(panelSalinan(), -1, t); Panel.DIKTE -> badan.addView(panelDikte(), -1, t); else -> if (s.papanTampil()) badan.addView(papan, -1, -2) }
        segarBar(); segarPanel(); requestLayout()
    }

    fun saran(l: List<String>) { if (l == saranKata) return; if (l.isEmpty()) alatDulu = false; saranKata = l; segarBar() }

    fun segarBar() {
        bar.removeAllViews()
        val p = s.panel
        if (saranKata.isNotEmpty() && !alatDulu && p != Panel.EMOJI && p != Panel.SALINAN && p != Panel.BACA && p != Panel.DIKTE) {
            bar.addView(ikon("kanan", "Menu alat") { alatDulu = true; segarBar() }, dp(44), -1)
            saranKata.forEachIndexed { i, k -> if (i > 0) bar.addView(View(s).apply { setBackgroundColor(ColorUtils.setAlphaComponent(diLatar, 50)) }, dp(1), dp(20))
                bar.addView(teks(k, 16f, diLatar).apply { gravity = Gravity.CENTER; maxLines = 1; ellipsize = TextUtils.TruncateAt.END; background = tekan(Color.TRANSPARENT); setOnClickListener { papan.rasa(); s.pilihSaran(k) } }, LinearLayout.LayoutParams(0, -1, 1f)) }
            bar.addView(mik(), dp(44), -1); return
        }
        val alat = ArrayList<TombolIkon>()
        if (saranKata.isNotEmpty()) alat += ikon("kiri", "Balik ke saran kata") { alatDulu = false; segarBar() }
        fun a(n: String, ket: String, q: Panel, nyala: Boolean = p == q) { alat += ikon(n, ket) { s.buka(q) }.also { it.nyala = nyala } }
        a("terjemah", "Translate", Panel.TERJEMAH); a("emoji", "Emoji", Panel.EMOJI, p == Panel.EMOJI || p == Panel.CARI); a("tempel", "Salinan", Panel.SALINAN); a("font", "Font", Panel.FONT, p == Panel.FONT || Setelan.gaya != 0); a("bacain", "Teks jadi suara", Panel.BACA); a("suara", "Suara ketikan", Panel.SUARA); a("tema", "Tema", Panel.TEMA)
        alat += mik(); alat += ikon("setelan", "Setelan Ketikin") { s.bukaSetelan("") }; alat += ikon("globe", "Ganti keyboard") { s.gantiKeyboard() }
        if (s.adaFisik() && Setelan.fisik != "penuh") alat += ikon("keyboard", "Munculin papan ketik") { s.tukarPapan() }.also { it.nyala = s.papanTampil() }
        val lebar = resources.displayMetrics.widthPixels; val l = minOf(lebar / alat.size, dp(62)); bar.gravity = Gravity.CENTER
        if (l >= dp(39)) alat.forEach { bar.addView(it, l, -1) }
        else bar.addView(gulung(LinearLayout(s).apply { alat.forEach { addView(it, dp(44), -1) } }, "alat").apply { setPadding(0, 0, 0, 0) }, -1, -1)
    }
    private fun mik() = ikon("mik", "Ngomong jadi teks") { if (s.panel == Panel.TERJEMAH) s.tukarDikte() else s.buka(Panel.DIKTE) }.also { it.nyala = s.lagiDikte }

    fun status(x: String) { kabar.text = x; kabar.visibility = if (x.isEmpty()) GONE else VISIBLE; kabar.removeCallbacks(hilang); if (x.isNotEmpty() && !x.startsWith("Ngunduh")) kabar.postDelayed(hilang, 6000) }
    private val hilang = Runnable { kabar.visibility = GONE }

    // ---- strip font, suara, tema
    private fun panelFont(): View = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; setPadding(0, dp(8), 0, 0)
        addView(gulung(baris(*Gaya.SEMUA.mapIndexed { i, g -> keping(if (i == 0) "Biasa" else g.ubah("Halo"), Setelan.gaya == i) { Setelan.gaya = i; atur() }.apply { textSize = 17f; contentDescription = g.nama } }.toTypedArray(), tinggi = 42), "font"), -1, -2)
        // Tanda khusus WhatsApp: beneran jadi tebal atau miring di sana.
        addView(gulung(baris(*listOf("WhatsApp tebal" to "*", "miring" to "_", "coret" to "~", "kotak kode" to "```").map { (n, k) -> keping(n, false) { bungkus(k) } }.toTypedArray(), tinggi = 34), "wa").apply { setPadding(dp(8), dp(6), dp(8), 0) }, -1, -2) }
    private fun bungkus(k: String) { val ic = s.currentInputConnection ?: return; val p = ic.getSelectedText(0)?.toString().orEmpty(); val x = p.ifEmpty { s.isiKolom() }.trim(); if (x.isEmpty()) { status("Ketik dulu tulisannya, baru pencet ini."); return }
        ic.beginBatchEdit(); if (p.isEmpty()) ic.performContextMenuAction(android.R.id.selectAll); ic.commitText(k + x + k, 1); ic.endBatchEdit() }

    private fun panelSuara(): View = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; setPadding(0, dp(8), 0, 0)
        addView(gulung(baris(*BungkusSuara.SEMUA.map { b -> keping(b.nama, Setelan.suara == b.id) { Setelan.suara = b.id; Suara.siapkan(s, b.id); Suara.tekan(Suara.Jenis.HURUF, 2); atur() } }.toTypedArray(), tinggi = 42), "suara"), -1, -2)
        addView(geser("Volume", 0, 100, Setelan.volume, { "$it" }) { Setelan.volume = it; Suara.tekan(Suara.Jenis.HURUF, it) }, -1, dp(42)) }

    private fun panelTema(): View = gulung(baris(*(Setelan.daftarBuatan() + Tema.SIAP).map { m -> teks(m.nama, 14f, m.teks).apply { gravity = Gravity.CENTER; typeface = Huruf.ambil(s, m.huruf); setPadding(dp(20), 0, dp(20), 0); maxLines = 1
        val dasar = bulat(m.latar, 10, if (m.id == t.id) 3 else 1, if (m.id == t.id) t.aksen else ColorUtils.setAlphaComponent(diLatar, 70)); background = LayerDrawable(arrayOf(dasar, bulat(m.tombol, minOf(m.sudut.toInt(), 14)))).apply { setLayerInset(1, dp(8), dp(9), dp(8), dp(9)) }
        setOnClickListener { papan.rasa(); Setelan.tema = m.id } } }.toTypedArray(), tinggi = 52), "tema").apply { setPadding(dp(8), dp(8), dp(8), 0) }

    private fun geser(n: String, a: Int, b: Int, v: Int, f: (Int) -> String, ganti: (Int) -> Unit) = LinearLayout(s).apply { gravity = Gravity.CENTER_VERTICAL; setPadding(dp(14), 0, dp(14), 0)
        val nilai = teks(f(v), 13f, diLatar).apply { gravity = Gravity.END }
        addView(teks(n, 13f, diLatar), dp(66), -2)
        addView(SeekBar(s).apply { max = b - a; progress = v - a; progressTintList = android.content.res.ColorStateList.valueOf(diLatar); thumbTintList = progressTintList; progressBackgroundTintList = progressTintList
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener { override fun onProgressChanged(k: SeekBar, x: Int, u: Boolean) { nilai.text = f(x + a) }; override fun onStartTrackingTouch(k: SeekBar) {}; override fun onStopTrackingTouch(k: SeekBar) { ganti(k.progress + a) } }) }, LinearLayout.LayoutParams(0, -2, 1f))
        addView(nilai, dp(42), -2) }

    // ---- translate
    private var kotak: TextView? = null; private var bahasaBuat = ""
    private fun panelTerjemah(): View = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(8), dp(8), dp(8), 0)
        if (bahasaBuat.isNotEmpty()) { val dari = bahasaBuat == "dari"; val l = (if (dari) listOf("auto") else emptyList()) + Terjemah.BAHASA
            addView(GridView(s).apply { numColumns = maxOf(2, (resources.displayMetrics.widthPixels / d / 130).toInt()); verticalSpacing = dp(6); horizontalSpacing = dp(6); selector = ColorDrawable(0)
                adapter = object : BaseAdapter() { override fun getCount() = l.size; override fun getItem(i: Int) = l[i]; override fun getItemId(i: Int) = i.toLong()
                    override fun getView(i: Int, v: View?, p: ViewGroup?): View = keping(Terjemah.nama(l[i]), l[i] == if (dari) Setelan.dari else Setelan.ke) { if (dari) Setelan.dari = l[i] else Setelan.ke = l[i]; bahasaBuat = ""; val x = s.sumber.isNotEmpty(); atur(); if (x) s.jadwal() }.apply { layoutParams = AbsListView.LayoutParams(-1, dp(40)); ellipsize = TextUtils.TruncateAt.END } } }, -1, dp(if (s.papanTampil()) 132 else 220)); return@apply }
        val k = { b: String, n: String -> keping(n + "  ▾", false) { bahasaBuat = b; atur() } }
        addView(LinearLayout(s).apply { gravity = Gravity.CENTER_VERTICAL
            addView(k("dari", Terjemah.nama(Setelan.dari)), LinearLayout.LayoutParams(0, dp(38), 1f)); addView(ikon("tukar", "Tuker bahasa") { if (Setelan.dari == "auto") Setelan.dari = "id".takeIf { Setelan.ke != "id" } ?: "en"; val a = Setelan.dari; Setelan.dari = Setelan.ke; Setelan.ke = a; atur() }, dp(44), dp(38)); addView(k("ke", Terjemah.nama(Setelan.ke)), LinearLayout.LayoutParams(0, dp(38), 1f)); addView(ikon("tutup", "Tutup translate") { s.buka(Panel.TUTUP) }, dp(44), dp(38)) }, -1, -2)
        kotak = teks("", 17f, t.teks).apply { background = bulat(t.tombol, 10); setPadding(dp(13), dp(11), dp(13), dp(11)); maxLines = 4; minHeight = dp(42); movementMethod = android.text.method.ScrollingMovementMethod() }
        addView(kotak, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(6) })
        addView(baris(keping("Ganti isi kolom", false) { s.terjemahKolom() }, keping("Artiin pesan yang disalin", false) { s.terjemahSalinan { hasilSalinan = it; segarPanel() } }, tinggi = 34).apply { setPadding(0, dp(6), 0, 0) }, -1, -2)
        addView(teks("Powered by Google Translate", 10.5f, ColorUtils.setAlphaComponent(diLatar, 170)).apply { gravity = Gravity.END; setPadding(0, dp(3), dp(4), 0) }, -1, -2) }
    private var hasilSalinan = ""
    fun bayangan(x: String) { kotak?.text = s.sumber.toString() + x }

    // ---- emoji
    private var kelompok = 0; private var hasilCari: LinearLayout? = null
    private fun panelCari(): View = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; setPadding(0, dp(8), 0, 0)
        kotak = teks("", 16f, t.teks).apply { background = bulat(t.tombol, 10); gravity = Gravity.CENTER_VERTICAL; setPadding(dp(13), 0, dp(13), 0); maxLines = 1 }
        addView(LinearLayout(s).apply { addView(kotak, LinearLayout.LayoutParams(0, dp(40), 1f).apply { leftMargin = dp(8) }); addView(ikon("tutup", "Tutup pencarian") { s.buka(Panel.TUTUP) }, dp(44), dp(40)) })
        hasilCari = LinearLayout(s); addView(gulung(hasilCari!!, "cari" + System.nanoTime()), -1, dp(50)) }

    fun segarPanel() {
        val k = kotak ?: return
        when (s.panel) {
            Panel.TERJEMAH -> { if (s.sumber.isNotEmpty()) hasilSalinan = ""; if (hasilSalinan.isNotEmpty()) { k.text = hasilSalinan; k.alpha = 1f } else { k.text = if (s.sumber.isEmpty()) "Ketik di sini, hasilnya masuk ke kolom" else "${s.sumber}▏"; k.alpha = if (s.sumber.isEmpty()) .6f else 1f } }
            Panel.CARI -> { k.text = if (s.kunci.isEmpty()) "Cari emoji, misal kucing" else "${s.kunci}▏"; k.alpha = if (s.kunci.isEmpty()) .6f else 1f; DaftarEmoji.muat(s)
                hasilCari?.apply { removeAllViews(); val l = DaftarEmoji.cari(s.kunci.toString()); if (l.isEmpty()) addView(teks("Gak ada emoji yang namanya itu", 14f, diLatar).apply { gravity = Gravity.CENTER_VERTICAL; setPadding(dp(6), 0, 0, 0) }, -2, dp(50)); l.forEach { e -> addView(emojinya(e.pakai()).apply { setOnClickListener { papan.rasa(); s.taruhEmoji(e.pakai()) } }, dp(46), dp(50)) } } }
            else -> {}
        }
    }
    private fun emojinya(e: String) = TextView(s).apply { text = e; textSize = 26f; setTextColor(diLatar); gravity = Gravity.CENTER; background = tekan(Color.TRANSPARENT); includeFontPadding = false }

    private fun panelEmoji(): View = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; DaftarEmoji.muat(s)
        if (kelompok == 0 && DaftarEmoji.baru().isEmpty()) kelompok = 1
        val daftar = RecyclerView(s).apply { layoutManager = GridLayoutManager(s, 8); itemAnimator = null; clipToPadding = false; setPadding(dp(4), 0, dp(4), 0) }
        val tab = LinearLayout(s); val lambang = listOf("", "😀", "👋", "🐱", "🍜", "🛵", "⚽", "💡", "💔", "🚩", ":-)")
        fun isi() {
            val kao = kelompok == 10; val lebar = resources.displayMetrics.widthPixels - dp(8)
            (daftar.layoutManager as GridLayoutManager).spanCount = maxOf(2, lebar / dp(if (kao) 150 else 46))
            val l: List<Emoji> = when { kelompok == 0 -> DaftarEmoji.baru().map { Emoji(it, emptyList(), emptyList()) }; kao -> DaftarEmoji.KAOMOJI.map { Emoji(it, emptyList(), emptyList()) }; else -> DaftarEmoji.grup[kelompok - 1] }
            daftar.adapter = object : RecyclerView.Adapter<RecyclerView.ViewHolder>() { override fun getItemCount() = l.size
                override fun onCreateViewHolder(p: ViewGroup, v: Int) = object : RecyclerView.ViewHolder(emojinya("").apply { layoutParams = RecyclerView.LayoutParams(-1, dp(46)); if (kao) { textSize = 14f; maxLines = 1 } }) {}
                override fun onBindViewHolder(o: RecyclerView.ViewHolder, i: Int) { val e = l[i]; val v = o.itemView as TextView; v.text = e.pakai(); v.contentDescription = e.kata.firstOrNull() ?: e.e
                    v.setOnClickListener { papan.rasa(); if (kao) s.currentInputConnection?.commitText(e.e, 1) else s.taruhEmoji(e.pakai()) }
                    v.setOnLongClickListener { if (e.kulit.isNotEmpty()) kulit(v, e) { isi() }; true } } }
            for (i in 0 until tab.childCount) (tab.getChildAt(i)).background = if (i == kelompok) bulat(ColorUtils.setAlphaComponent(diLatar, 45), 9) else null
        }
        lambang.forEachIndexed { i, x -> val nama = listOf("Barusan dipakai") + DaftarEmoji.NAMA + "Kaomoji"
            tab.addView(if (i == 0) ikon("bintang", nama[0], u = 20f) { kelompok = 0; isi() } else emojinya(x).apply { textSize = if (i == 10) 13f else 17f; contentDescription = nama[i]; setOnClickListener { papan.rasa(); kelompok = i; isi() } }, LinearLayout.LayoutParams(0, dp(36), 1f)) }
        addView(tab.apply { setPadding(dp(4), 0, dp(4), 0) }, -1, -2); addView(daftar, LinearLayout.LayoutParams(-1, 0, 1f))
        addView(LinearLayout(s).apply { setPadding(dp(6), dp(4), dp(6), dp(6)); addView(keping("ABC", false) { s.buka(Panel.TUTUP) }, dp(62), -1)
            addView(teks("Cari emoji", 14f, t.teks).apply { gravity = Gravity.CENTER; background = tekan(t.tombol, 9); setOnClickListener { s.buka(Panel.CARI) } }, LinearLayout.LayoutParams(0, -1, 1f).apply { setMargins(dp(6), 0, dp(6), 0) }); addView(tombolHapus(), dp(62), -1) }, -1, dp(50)); isi() }

    private fun kulit(v: View, e: Emoji, ganti: () -> Unit) { val b = LinearLayout(s).apply { background = bulat(t.tombol, 12); elevation = 8 * d }; val w = PopupWindow(b, -2, -2, false).apply { isOutsideTouchable = true; elevation = 8 * d }
        (listOf(e.e) + e.kulit).forEachIndexed { i, x -> b.addView(emojinya(x).apply { setOnClickListener { Setelan.kulit = i; s.taruhEmoji(x); w.dismiss(); ganti() } }, dp(46), dp(50)) }
        w.showAsDropDown(v, 0, -v.height - dp(54)) }

    @SuppressLint("ClickableViewAccessibility")
    private fun tombolHapus() = object : View(s) { val lat = tekan(t.khusus, 9); init { background = lat; contentDescription = "Hapus"
            val ulang = object : Runnable { override fun run() { s.hapus(); postDelayed(this, 55) } }
            setOnTouchListener { _, e -> when (e.actionMasked) { MotionEvent.ACTION_DOWN -> { isPressed = true; Suara.tekan(Suara.Jenis.HAPUS, 0); papan.rasa(); s.hapus(); postDelayed(ulang, 380) }; MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { isPressed = false; Suara.lepas(Suara.Jenis.HAPUS, 0); removeCallbacks(ulang) } }; true } }
        override fun onDraw(c: Canvas) = Ikon.gambar(c, "hapus", width / 2f, height / 2f, 23 * d, t.teksKhusus) }

    // ---- riwayat salinan
    private fun panelSalinan(): View = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; val l = Salinan.daftar()
        if (l.isEmpty()) addView(teks(if (Setelan.simpanSalinan) "Belum ada salinan. Tahan pesan di WhatsApp, pencet Salin, nanti munculnya di sini." else "Riwayat salinan lagi mati. Nyalain di setelan, tab Ketikan.", 15f, diLatar).apply { gravity = Gravity.CENTER; setPadding(dp(34), 0, dp(34), 0) }, LinearLayout.LayoutParams(-1, 0, 1f))
        else addView(ScrollView(s).apply { isVerticalScrollBarEnabled = false; val n = maxOf(1, (resources.displayMetrics.widthPixels / d / 300).toInt())
            addView(LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(5), 0, dp(5), 0)
                l.chunked(n).forEach { b -> addView(LinearLayout(s).apply { b.forEach { addView(kartuSalinan(it), LinearLayout.LayoutParams(0, -1, 1f).apply { setMargins(dp(3), 0, dp(3), dp(6)) }) }; repeat(n - b.size) { addView(View(s), LinearLayout.LayoutParams(0, -1, 1f).apply { setMargins(dp(3), 0, dp(3), 0) }) } }) } }) }, LinearLayout.LayoutParams(-1, 0, 1f))
        addView(LinearLayout(s).apply { setPadding(dp(6), dp(4), dp(6), dp(6)); addView(keping("ABC", false) { s.buka(Panel.TUTUP) }, dp(62), -1)
            addView(teks("Hapus yang gak disemat", 14f, t.teks).apply { gravity = Gravity.CENTER; background = tekan(t.tombol, 9); alpha = if (l.any { !it.sematan }) 1f else .5f; setOnClickListener { papan.rasa(); Salinan.bersihin(); atur() } }, LinearLayout.LayoutParams(0, -1, 1f).apply { setMargins(dp(6), 0, dp(6), 0) }); addView(tombolHapus(), dp(62), -1) }, -1, dp(50)) }
    private fun kartuSalinan(i: Salinan.Isi) = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; background = tekan(t.tombol, 10); contentDescription = "Tempel " + i.t.take(80); setOnClickListener { papan.rasa(); s.tempel(i.t) }
        addView(teks(i.t.trim(), 15f, t.teks).apply { maxLines = 3; ellipsize = TextUtils.TruncateAt.END; setPadding(dp(13), dp(11), dp(13), 0); setLineSpacing(0f, 1.12f) }, LinearLayout.LayoutParams(-1, 0, 1f).apply { height = -2 })
        addView(LinearLayout(s).apply { gravity = Gravity.CENTER_VERTICAL; setPadding(dp(13), 0, dp(4), 0); addView(teks(if (i.sematan) "Disemat" else Salinan.kapan(i.w), 12f, ColorUtils.setAlphaComponent(t.teks, 175)), LinearLayout.LayoutParams(0, -2, 1f))
            addView(ikon("pin", if (i.sematan) "Lepas sematan" else "Semat", t.teks, 19f) { Salinan.semat(i.t); atur() }.also { it.nyala = i.sematan }, dp(42), dp(40)); addView(ikon("tutup", "Hapus salinan", t.teks, 19f) { Salinan.buang(i.t); atur() }, dp(42), dp(40)) }, -1, dp(40)) }

    // ---- teks jadi suara
    private fun panelBaca(): View = ScrollView(s).apply { isVerticalScrollBarEnabled = false
        val b = s.bacain; val isi = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; setPadding(0, 0, 0, dp(8)) }; addView(isi)
        val x = s.isiKolom()
        isi.addView(teks(x.ifBlank { "Ketik dulu di kolom chat, terus buka ini lagi. Atau pencet Baca salinan." }, 15f, t.teks).apply { background = bulat(t.tombol, 10); setPadding(dp(13), dp(11), dp(13), dp(11)); maxLines = 2; ellipsize = TextUtils.TruncateAt.END; if (x.isBlank()) alpha = .8f }, LinearLayout.LayoutParams(-1, -2).apply { setMargins(dp(8), 0, dp(8), dp(8)) })
        val tempat = FrameLayout(s)
        fun putar() { tempat.removeAllViews(); tempat.addView(if (b.lagiBunyi) tombol("Stop", "stop", true) { b.stop(); putar() } else tombol("Putar", "putar", true) { b.putar(s.isiKolom()) { putar() }; putar() }) }; putar()
        val wa = Bacain.wa(s)
        isi.addView(LinearLayout(s).apply { setPadding(dp(8), 0, dp(8), 0); addView(tempat, LinearLayout.LayoutParams(0, dp(46), 1f)); if (wa != null) addView(tombol("Kirim ke WhatsApp", "kirim", false) { b.jadiFile(s.isiKolom()) { f -> f?.let { b.kirim(it, wa) } } }, LinearLayout.LayoutParams(0, dp(46), 1.7f).apply { leftMargin = dp(6) })
            addView(ikon("bagi", "Bagikan suara") { b.jadiFile(s.isiKolom()) { f -> f?.let { b.kirim(it, null) } } }, dp(46), dp(46)) })
        isi.addView(gulung(baris(*(BAHASA_SUARA.map { (k, n) -> keping(n, Setelan.bacaBahasa == k) { Setelan.bacaBahasa = k; Setelan.bacaSuara = ""; atur() } }).toTypedArray(), tinggi = 36), "bacaBahasa"), LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(8) })
        val orang = FrameLayout(s); isi.addView(orang, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(6) })
        b.kalauSiap { val l = b.suara().take(14); orang.removeAllViews(); if (l.size > 1) orang.addView(gulung(baris(*l.mapIndexed { i, v -> keping("Suara ${i + 1}" + if (v.isNetworkConnectionRequired) " online" else "", Setelan.bacaSuara == v.name || Setelan.bacaSuara.isEmpty() && i == 0) { Setelan.bacaSuara = v.name; b.putar(s.isiKolom().ifBlank { "Halo, ini suaraku" }) { putar() }; atur() } }.toTypedArray(), tinggi = 36), "bacaSuara")) }
        isi.addView(geser("Cepet", 50, 200, (Setelan.bacaLaju * 100).toInt(), { "%.1fx".format(it / 100f) }) { Setelan.bacaLaju = it / 100f }, -1, dp(42)); isi.addView(geser("Nada", 50, 180, (Setelan.bacaNada * 100).toInt(), { "%.1fx".format(it / 100f) }) { Setelan.bacaNada = it / 100f }, -1, dp(42))
        isi.addView(baris(keping("Baca salinan", false) { val q = s.salinan(); if (q.isBlank()) status("Belum ada yang disalin. Tahan pesannya di WhatsApp, pencet Salin.") else { b.putar(q) { putar() }; putar() } }, keping("Balik ke papan", false) { s.buka(Panel.TUTUP) }, tinggi = 38).apply { setPadding(dp(8), dp(4), dp(8), 0) }) }

    // ---- ngomong jadi teks
    private var gelombang: Gelombang? = null; private var tDikte: TextView? = null; private var bMik: FrameLayout? = null
    private fun panelDikte(): View = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
        addView(gulung(baris(*(BAHASA_SUARA.map { (k, n) -> keping(n, Setelan.dikte == k) { Setelan.dikte = k; if (s.lagiDikte) { s.tukarDikte(); s.tukarDikte() }; atur() } }).toTypedArray(), tinggi = 36), "dikte"), -1, -2)
        tDikte = teks("", 16f, diLatar).apply { gravity = Gravity.CENTER; setPadding(dp(18), dp(8), dp(18), 0); maxLines = 2; ellipsize = TextUtils.TruncateAt.START }; addView(tDikte, -1, dp(48))
        gelombang = Gelombang(s, t.aksen, diLatar); addView(gelombang, LinearLayout.LayoutParams(-1, 0, 1f))
        bMik = FrameLayout(s); addView(LinearLayout(s).apply { gravity = Gravity.CENTER; setPadding(dp(6), dp(4), dp(6), dp(6)); addView(keping("ABC", false) { s.buka(Panel.TUTUP) }, dp(62), dp(44)); addView(bMik, LinearLayout.LayoutParams(0, dp(48), 1f).apply { setMargins(dp(6), 0, dp(6), 0) }); addView(tombolHapus(), dp(62), dp(44)) }, -1, -2)
        segarDikte() }
    fun segarDikte() { bMik?.apply { removeAllViews(); addView(if (s.lagiDikte) tombol("Udah, stop", "stop", true) { s.tukarDikte() } else tombol("Mulai ngomong", "mik", true) { s.tukarDikte() }) }; gelombang?.jalan = s.lagiDikte; if (s.panel == Panel.TERJEMAH) segarBar() }
    fun dengar(x: String) { tDikte?.text = x }
    fun keras(v: Float) { gelombang?.keras = ((v + 2) / 12f).coerceIn(0f, 1f) }

    companion object {
        private val gulungan = HashMap<String, Int>()
        val BAHASA_SUARA = listOf("id-ID" to "Indonesia", "en-US" to "Inggris", "ja-JP" to "Jepang", "ko-KR" to "Korea", "ar-SA" to "Arab", "zh-CN" to "Mandarin", "ms-MY" to "Melayu", "jv-ID" to "Jawa", "su-ID" to "Sunda", "es-ES" to "Spanyol", "fr-FR" to "Prancis", "de-DE" to "Jerman", "nl-NL" to "Belanda")
    }
}

class Gelombang(c: Context, val w: Int, val w2: Int) : View(c) {
    var keras = 0f; var jalan = false; set(v) { field = v; if (!v) keras = 0f; invalidate() }
    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeCap = Paint.Cap.ROUND }; private val d = resources.displayMetrics.density; private val l = FloatArray(29); private var n = 0
    override fun onDraw(c: Canvas) {
        if (jalan && n++ % 3 == 0) { for (i in 0 until 14) l[i] = l[i + 1]; l[14] = keras; for (i in 0 until 14) l[28 - i] = l[i] }; if (!jalan) for (i in l.indices) l[i] *= .85f
        val j = 9 * d; val x0 = width / 2f - 14 * j; p.strokeWidth = 5 * d; p.color = if (jalan) w else ColorUtils.setAlphaComponent(w2, 90)
        for (i in l.indices) { val t = 1 * d + l[i] * (height / 2f - 6 * d); c.drawLine(x0 + i * j, height / 2f - t, x0 + i * j, height / 2f + t, p) }
        if (jalan || l.any { it > .02f }) postInvalidateOnAnimation()
    }
}
