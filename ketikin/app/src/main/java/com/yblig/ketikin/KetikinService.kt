package com.yblig.ketikin

import android.content.*
import android.content.res.Configuration
import android.icu.text.BreakIterator
import android.inputmethodservice.InputMethodService
import android.os.*
import android.text.InputType
import android.view.*
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.ExtractedTextRequest
import android.view.inputmethod.InputMethodManager

/** Keyboard-nya. Teks masuk lewat ketik(), baik dari layar maupun dari keyboard fisik. */
class KetikinService : InputMethodService(), Pendengar, SpasiGanda, SharedPreferences.OnSharedPreferenceChangeListener {
    enum class Panel { TUTUP, TERJEMAH, FONT, SUARA, TEMA, CARI, EMOJI, SALINAN, BACA, DIKTE }

    var panel = Panel.TUTUP; private set
    val sumber = StringBuilder(); val kunci = StringBuilder()
    private var akar: Akar? = null
    private val h = Handler(Looper.getMainLooper())
    lateinit var bacain: Bacain private set
    private var dikte: Dikte? = null
    private var paksaTampil = false
    private var papanPenuh = false      // keyboard fisik kesambung tapi user minta papan layarnya muncul
    private var rahasia = false
    private var terakhirIsi = ""        // hasil translate yang lagi nongkrong di kolom
    val lagiDikte get() = dikte?.jalan == true

    override fun onCreate() {
        super.onCreate(); Setelan.mulai(this); Setelan.p.registerOnSharedPreferenceChangeListener(this)
        Suara.siapkan(this); Kamus.muat(this)
        getSystemService(ClipboardManager::class.java).addPrimaryClipChangedListener(adaSalinan)
        bacain = Bacain(this) { akar?.status(it) }
    }
    private val adaSalinan = ClipboardManager.OnPrimaryClipChangedListener { Salinan.ambil(this); if (panel == Panel.SALINAN) akar?.atur() }
    override fun onDestroy() { getSystemService(ClipboardManager::class.java).removePrimaryClipChangedListener(adaSalinan); Setelan.p.unregisterOnSharedPreferenceChangeListener(this); dikte?.berhenti(); bacain.tutup(); super.onDestroy() }

    override fun onSharedPreferenceChanged(p: SharedPreferences?, k: String?) { when (k) {
        "suara" -> Suara.siapkan(this)
        "tema", "temaBuatan", "tinggi", "belah", "barisAngka", "susunan", "gelembung", "fisik" -> { h.removeCallbacks(bangun); h.postDelayed(bangun, 60) }
        "gaya" -> { akar?.papan?.invalidate(); akar?.segarBar() }
    } }
    private val bangun = Runnable { setInputView(onCreateInputView()); updateInputViewShown() }

    // ---- keyboard fisik
    fun adaFisik() = resources.configuration.let { it.keyboard == Configuration.KEYBOARD_QWERTY && it.hardKeyboardHidden == Configuration.HARDKEYBOARDHIDDEN_NO }
    fun papanTampil() = !adaFisik() || Setelan.fisik == "penuh" || papanPenuh
    fun tukarPapan() { papanPenuh = !papanPenuh; akar?.atur() }
    override fun onEvaluateInputViewShown(): Boolean { super.onEvaluateInputViewShown(); return !adaFisik() || Setelan.fisik != "sembunyi" || paksaTampil }
    override fun onShowInputRequested(flags: Int, configChange: Boolean) = onEvaluateInputViewShown()
    override fun onEvaluateFullscreenMode() = false
    override fun onConfigurationChanged(c: Configuration) { papanPenuh = false; super.onConfigurationChanged(c) }

    override fun onKeyDown(kode: Int, e: KeyEvent): Boolean {
        val j = Suara.jenis(kode)
        if (j != null && Setelan.fisikBunyi && !FisikService.hidup && e.repeatCount == 0) Suara.tekan(j, kode)
        if (e.isAltPressed && !e.isCtrlPressed && e.repeatCount == 0) { val p = when (kode) { KeyEvent.KEYCODE_T -> Panel.TERJEMAH; KeyEvent.KEYCODE_E -> Panel.EMOJI; KeyEvent.KEYCODE_F -> Panel.FONT; KeyEvent.KEYCODE_M -> Panel.DIKTE; KeyEvent.KEYCODE_B -> Panel.BACA; KeyEvent.KEYCODE_V -> Panel.SALINAN; else -> null }
            if (p != null && currentInputConnection != null) { munculin(); buka(p); return true } }
        val diTangkap = isInputViewShown && (panel == Panel.TERJEMAH || panel == Panel.CARI) || Setelan.gaya != 0
        if (diTangkap && currentInputConnection != null && !e.isCtrlPressed && !e.isAltPressed && !e.isMetaPressed) {
            when (kode) {
                KeyEvent.KEYCODE_DEL -> { hapus(); return true }
                KeyEvent.KEYCODE_SPACE -> { spasi(); return true }
                KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER -> if (panel == Panel.CARI || panel == Panel.TERJEMAH && sumber.isNotEmpty()) { enter(); return true }
                KeyEvent.KEYCODE_ESCAPE -> if (panel != Panel.TUTUP) { buka(Panel.TUTUP); return true }
                else -> { val u = e.unicodeChar; if (u > 31 && u and KeyCharacterMap.COMBINING_ACCENT == 0) { ketik(String(Character.toChars(u))); return true } }
            }
        }
        return super.onKeyDown(kode, e)
    }
    override fun onKeyUp(kode: Int, e: KeyEvent): Boolean {
        val j = Suara.jenis(kode)
        if (j != null && Setelan.fisikBunyi && !FisikService.hidup) Suara.lepas(j, kode)
        return super.onKeyUp(kode, e)
    }
    private var jagaPanel = false
    private fun munculin() { if (!isInputViewShown) { paksaTampil = true; jagaPanel = true; h.postDelayed({ jagaPanel = false }, 900); updateInputViewShown(); if (Build.VERSION.SDK_INT >= 28) requestShowSelf(0) } }

    // ---- tampilan
    override fun onCreateInputView(): View = Akar(this, Setelan.temaAktif()).also { akar = it; warnaiNav(it.t); atur(currentInputEditorInfo) }
    @Suppress("DEPRECATION")
    private fun warnaiNav(t: Tema) { val w = window?.window ?: return; val w2 = if (t.foto.isEmpty()) t.latar2 else 0xFF000000.toInt(); w.navigationBarColor = w2; if (Build.VERSION.SDK_INT >= 29) w.isNavigationBarContrastEnforced = false
        androidx.core.view.WindowInsetsControllerCompat(w, w.decorView).isAppearanceLightNavigationBars = Tema.lum(w2) > .5 }

    private fun atur(e: EditorInfo?) {
        val a = akar ?: return; val t = e?.inputType ?: InputType.TYPE_CLASS_TEXT; val kelas = t and InputType.TYPE_MASK_CLASS; val v = t and InputType.TYPE_MASK_VARIATION
        rahasia = kelas == InputType.TYPE_CLASS_TEXT && v in setOf(InputType.TYPE_TEXT_VARIATION_PASSWORD, InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD, InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD) || kelas == InputType.TYPE_CLASS_NUMBER && v == InputType.TYPE_NUMBER_VARIATION_PASSWORD
        val ragam = when { kelas == InputType.TYPE_CLASS_NUMBER || kelas == InputType.TYPE_CLASS_PHONE || kelas == InputType.TYPE_CLASS_DATETIME -> "angka"
            kelas == InputType.TYPE_CLASS_TEXT && (v == InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS || v == InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS) -> "email"; kelas == InputType.TYPE_CLASS_TEXT && v == InputType.TYPE_TEXT_VARIATION_URI -> "url"; else -> "" }
        val o = e?.imeOptions ?: 0
        a.papan.atur(ragam, if (o and EditorInfo.IME_FLAG_NO_ENTER_ACTION != 0) EditorInfo.IME_ACTION_NONE else o and EditorInfo.IME_MASK_ACTION)
        a.atur(); segar()
    }

    override fun onStartInputView(e: EditorInfo, ulang: Boolean) {
        super.onStartInputView(e, ulang); Salinan.ambil(this)
        if (!ulang && !jagaPanel) { if (panel == Panel.TERJEMAH) { sumber.clear(); terakhirIsi = "" } else if (panel != Panel.TUTUP) buka(Panel.TUTUP) }
        atur(e)
        if (rahasia) buka(Panel.TUTUP)
    }
    override fun onFinishInputView(selesai: Boolean) { super.onFinishInputView(selesai); matiinDikte(); bacain.stop(); if (selesai) paksaTampil = false }

    override fun onUpdateSelection(a: Int, b: Int, c: Int, d: Int, ks: Int, ke: Int) {
        super.onUpdateSelection(a, b, c, d, ks, ke)
        // Pesannya udah dikirim lewat tombol aplikasinya: kotak translate ikut dikosongin.
        if (panel == Panel.TERJEMAH && terakhirIsi.isNotEmpty() && ks < 0) { val s = currentInputConnection?.getTextBeforeCursor(terakhirIsi.length, 0)?.toString() ?: ""; if (s != terakhirIsi) { sumber.clear(); terakhirIsi = ""; akar?.segarPanel() } }
        segar()
    }
    private fun segar() { h.removeCallbacks(saranin); h.postDelayed(saranin, 30) }
    private val saranin = Runnable {
        val a = akar ?: return@Runnable; val ic = currentInputConnection
        if (Setelan.kapital && !rahasia) { val t = currentInputEditorInfo?.inputType ?: 0
            a.papan.kapital(when (panel) { Panel.CARI -> false; Panel.TERJEMAH -> sumber.isBlank() || sumber.trimEnd().last() in ".?!" && sumber.last() == ' '; else -> ic != null && t != 0 && ic.getCursorCapsMode(t) != 0 }) }
        a.saran(if (!Setelan.saran || rahasia || panel == Panel.CARI || Setelan.gaya != 0) emptyList() else Kamus.saran(kataSekarang()))
    }
    private fun kataSekarang(): String { val s = if (panel == Panel.TERJEMAH) sumber.toString() else currentInputConnection?.getTextBeforeCursor(40, 0)?.toString() ?: ""; return s.takeLastWhile { it.isLetter() || it == '\'' || it == '-' } }

    fun buka(p: Panel) {
        if (p == panel && p != Panel.TUTUP) return buka(Panel.TUTUP)
        if (panel == Panel.TERJEMAH) selesaiTerjemah()
        if (panel == Panel.DIKTE || p != Panel.TERJEMAH) matiinDikte()
        if (panel == Panel.BACA) bacain.stop()
        panel = p; sumber.clear(); kunci.clear(); terakhirIsi = ""
        akar?.atur(); if (p == Panel.DIKTE) mulaiDikte()
        segar()
        if (p == Panel.TUTUP && paksaTampil) { paksaTampil = false; updateInputViewShown() }
    }

    // ---- ngetik
    override fun ketik(s: String) { when (panel) {
        Panel.TERJEMAH -> { sumber.append(s); jadwal() }
        Panel.CARI -> { kunci.append(s); akar?.segarPanel() }
        else -> { val ic = currentInputConnection ?: return
            if (s.length == 1 && s[0] in ".,?!" && Setelan.koreksi) betulin()
            ic.commitText(Gaya.aktif.ubah(s), 1); if (s.length == 1 && !s[0].isLetter()) pelajari(1) }
    }; segar() }

    override fun spasi() { when (panel) {
        Panel.TERJEMAH -> { sumber.append(' '); jadwal() }
        Panel.CARI -> { kunci.append(' '); akar?.segarPanel() }
        else -> { if (Setelan.koreksi) betulin(); currentInputConnection?.commitText(Gaya.aktif.ubah(" "), 1); pelajari(1) }
    }; segar() }

    override fun spasiDua() {
        if (panel == Panel.TERJEMAH) { if (sumber.endsWith(" ") && sumber.trimEnd().lastOrNull()?.isLetterOrDigit() == true) { sumber.setLength(sumber.length - 1); sumber.append(". "); jadwal(); segar() } else spasi(); return }
        val ic = currentInputConnection; val s = ic?.getTextBeforeCursor(2, 0)
        if (panel != Panel.CARI && !rahasia && Setelan.gaya == 0 && s?.length == 2 && s[1] == ' ' && s[0].isLetterOrDigit()) { ic.beginBatchEdit(); ic.deleteSurroundingText(1, 0); ic.commitText(". ", 1); ic.endBatchEdit(); segar() } else spasi()
    }

    private fun pelajari(lewat: Int) { if (rahasia || Setelan.gaya != 0 || !Setelan.saran) return; if ((currentInputEditorInfo?.imeOptions ?: 0) and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING != 0) return
        val s = currentInputConnection?.getTextBeforeCursor(30, 0)?.toString() ?: return; Kamus.pelajari(s.dropLast(lewat).takeLastWhile { it.isLetter() }) }
    private fun betulin() { if (rahasia || Setelan.gaya != 0) return; val k = kataSekarang(); Kamus.betulin(k)?.let { val ic = currentInputConnection ?: return; ic.beginBatchEdit(); ic.deleteSurroundingText(k.length, 0); ic.commitText(it, 1); ic.endBatchEdit() } }

    fun pilihSaran(s: String) { val k = kataSekarang()
        if (panel == Panel.TERJEMAH) { sumber.setLength(sumber.length - k.length); sumber.append(s).append(' '); jadwal() }
        else currentInputConnection?.let { it.beginBatchEdit(); it.deleteSurroundingText(k.length, 0); it.commitText("$s ", 1); it.endBatchEdit() }
        segar() }

    /** Satu huruf yang keliatan bisa jadi banyak kode (emoji keluarga, huruf dicoret), jadi dihitung per grafem. */
    private fun grafem(s: String): Int { if (s.isEmpty()) return 0; val b = BreakIterator.getCharacterInstance(); b.setText(s); b.last(); val p = b.previous(); return s.length - maxOf(p, 0) }
    override fun hapus() { when (panel) {
        Panel.TERJEMAH -> { if (sumber.isEmpty()) hapusKolom() else { sumber.setLength(sumber.length - grafem(sumber.toString())); jadwal() } }
        Panel.CARI -> { if (kunci.isNotEmpty()) kunci.setLength(kunci.length - grafem(kunci.toString())); akar?.segarPanel() }
        else -> hapusKolom()
    }; segar() }
    private fun hapusKolom() { val ic = currentInputConnection ?: return
        if (!ic.getSelectedText(0).isNullOrEmpty()) { ic.commitText("", 1); return }
        val s = ic.getTextBeforeCursor(48, 0)?.toString()
        if (currentInputEditorInfo?.inputType == InputType.TYPE_NULL || s.isNullOrEmpty()) sendDownUpKeyEvents(KeyEvent.KEYCODE_DEL) else ic.deleteSurroundingText(grafem(s), 0) }
    override fun hapusKata() { val b = when (panel) { Panel.TERJEMAH -> sumber; Panel.CARI -> kunci; else -> null }
        fun n(s: String) = s.length - s.trimEnd().dropLastWhile { !it.isWhitespace() }.length
        if (b != null && b.isNotEmpty()) { b.setLength(b.length - n(b.toString())); if (panel == Panel.TERJEMAH) jadwal() else akar?.segarPanel() }
        else { val ic = currentInputConnection ?: return; val s = ic.getTextBeforeCursor(60, 0)?.toString() ?: ""; if (s.isEmpty()) hapusKolom() else ic.deleteSurroundingText(n(s), 0) }
        segar() }

    override fun enter() {
        if (panel == Panel.CARI) { DaftarEmoji.cari(kunci.toString()).firstOrNull()?.let { taruhEmoji(it.pakai()) }; return }
        if (panel == Panel.TERJEMAH && sumber.isNotEmpty()) { // enter pertama ngunci hasil translate, enter kedua baru enter beneran
            h.removeCallbacks(gas); terjemahin { selesaiTerjemah(); akar?.segarPanel(); segar() }; return }
        val e = currentInputEditorInfo; val o = e?.imeOptions ?: 0; val aksi = o and EditorInfo.IME_MASK_ACTION
        if (o and EditorInfo.IME_FLAG_NO_ENTER_ACTION == 0 && aksi != EditorInfo.IME_ACTION_NONE && aksi != EditorInfo.IME_ACTION_UNSPECIFIED) currentInputConnection?.performEditorAction(aksi)
        else if (e?.inputType == InputType.TYPE_NULL) sendDownUpKeyEvents(KeyEvent.KEYCODE_ENTER) else currentInputConnection?.commitText("\n", 1)
        segar()
    }
    override fun emoji() = buka(Panel.EMOJI)
    override fun geser(n: Int) { sendDownUpKeyEvents(if (n > 0) KeyEvent.KEYCODE_DPAD_RIGHT else KeyEvent.KEYCODE_DPAD_LEFT); akar?.papan?.rasa(minOf(Setelan.getar, 6)) }
    fun tempel(t: String) { currentInputConnection?.commitText(t, 1); segar() }
    fun taruhEmoji(e: String) { currentInputConnection?.commitText(e, 1); DaftarEmoji.pakai(e) }

    // ---- translate
    private val gas = Runnable { terjemahin {} }
    fun jadwal() { akar?.segarPanel(); h.removeCallbacks(gas); h.postDelayed(gas, 260) }
    private fun terjemahin(habis: () -> Unit) { val s = sumber.toString(); Terjemah.jalan(s, status = { akar?.status(it) }) { q -> if (panel == Panel.TERJEMAH && sumber.toString() == s) { val r = if (q.isEmpty()) "" else s.takeWhile { it.isWhitespace() } + q.trimStart(); terakhirIsi = r; currentInputConnection?.setComposingText(r, 1); habis() } } }
    private fun selesaiTerjemah() { h.removeCallbacks(gas); currentInputConnection?.finishComposingText(); sumber.clear(); terakhirIsi = "" }
    fun isiKolom(): String { val ic = currentInputConnection ?: return ""; ic.getSelectedText(0)?.toString()?.takeIf { it.isNotBlank() }?.let { return it }
        return ic.getExtractedText(ExtractedTextRequest().apply { hintMaxChars = 8000 }, 0)?.text?.toString() ?: ((ic.getTextBeforeCursor(4000, 0) ?: "").toString() + (ic.getTextAfterCursor(4000, 0) ?: "")) }
    /** Teks yang udah terlanjur diketik di kolom diganti sama terjemahannya. */
    fun terjemahKolom() { if (sumber.isNotEmpty()) selesaiTerjemah(); val s = isiKolom(); if (s.isBlank()) { akar?.status("Kolomnya masih kosong."); return }
        val pilih = !currentInputConnection?.getSelectedText(0).isNullOrBlank()
        Terjemah.jalan(s, status = { akar?.status(it) }) { r -> currentInputConnection?.let { ic -> ic.beginBatchEdit(); if (!pilih) ic.performContextMenuAction(android.R.id.selectAll); ic.commitText(r, 1); ic.endBatchEdit() } } }
    fun salinan(): String = getSystemService(ClipboardManager::class.java).primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)?.toString() ?: ""
    /** Pesan orang yang udah disalin, diterjemahin balik ke bahasa kita dan cuma ditampilin. */
    fun terjemahSalinan(hasil: (String) -> Unit) { val s = salinan(); if (s.isBlank()) { akar?.status("Belum ada yang disalin. Tahan pesannya di WhatsApp, pencet Salin."); return }; Terjemah.jalan(s, "auto", if (Setelan.dari == "auto") "id" else Setelan.dari, { akar?.status(it) }, hasil) }

    // ---- ngomong jadi teks
    fun tukarDikte() { if (lagiDikte) matiinDikte() else mulaiDikte() }
    private fun mulaiDikte() { bacain.stop(); hitungAwal()
        dikte = Dikte(this, sementara = { s -> if (panel == Panel.TERJEMAH) akar?.bayangan(s) else currentInputConnection?.setComposingText(Gaya.aktif.ubah(rapi(s)), 1); akar?.dengar(s) },
            jadi = { s -> if (s.isBlank()) {} else if (panel == Panel.TERJEMAH) { sumber.append(s).append(' '); jadwal() } else currentInputConnection?.let { it.setComposingText(Gaya.aktif.ubah(rapi(s) + " "), 1); it.finishComposingText(); hitungAwal() } },
            keras = { akar?.keras(it) }, status = { akar?.status(it); akar?.segarDikte() }).also { it.mulai() }
        akar?.segarDikte() }
    private var awal = false
    private fun hitungAwal() { val s = (currentInputConnection?.getTextBeforeCursor(60, 0)?.toString() ?: "x").trimEnd(' '); awal = Setelan.kapital && ((currentInputEditorInfo?.inputType ?: 0) and InputType.TYPE_TEXT_FLAG_CAP_SENTENCES != 0) && (s.isEmpty() || s.last() in ".?!\n") }
    private fun rapi(s: String) = if (awal) s.replaceFirstChar { it.uppercase() } else s
    private fun matiinDikte() { if (dikte?.jalan == true) { dikte?.berhenti(); if (panel != Panel.TERJEMAH) currentInputConnection?.finishComposingText() }; dikte = null; akar?.segarDikte() }

    fun gantiKeyboard() = getSystemService(InputMethodManager::class.java).showInputMethodPicker()
    fun bukaSetelan(bagian: String) { startActivity(Intent(this, MainActivity::class.java).putExtra("bagian", bagian).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); requestHideSelf(0) }
}
