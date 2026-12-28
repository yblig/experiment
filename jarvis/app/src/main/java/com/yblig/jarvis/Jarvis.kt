package com.yblig.jarvis

import android.os.Handler
import android.os.Looper
import android.util.Log
import com.yblig.jarvis.brain.*
import java.util.concurrent.CompletableFuture
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/** Dirigennya: kuping -> otak -> mulut -> layar. */
object Jarvis : Kuping.Cb {
    val alat by lazy { Alat() }
    val otak by lazy { Brain(alat, Setelan.store).also { it.bahasa = Setelan["bahasa"] } }
    val kuping = Kuping(this)
    @Volatile var uiDepan = false
    var ke: ((String, String, String) -> Unit)? = null      // UI: jenis, teks, tambahan
    var kabarUi: (() -> Unit)? = null
    private val ex = Executors.newCachedThreadPool()
    private val h = Handler(Looper.getMainLooper())
    @Volatile private var dikte = false
    @Volatile private var tunggu: CompletableFuture<String?>? = null
    @Volatile private var giliran = 0
    @Volatile var keadaan = "diam"; private set
    @Volatile var masalah = ""

    fun ui(j: String, t: String, x: String = "") = h.post { ke?.invoke(j, t, x) }
    fun kabar() = h.post { kabarUi?.invoke() }
    private fun set(s: String, t: String = "") { keadaan = s; ui("st", s, t); if (s == "diam") Tampilan.selesai() else Tampilan.status(s, t) }

    // ---- dari kuping ----
    override fun bangun() { ++giliran; Suara.stop(); Agen.stop(); tunggu?.complete(null); tunggu = null; dikte = false; otak.tunggu = null; masalah = ""; Suara.fokus(true); set("denger"); Suara.siapin() }
    override fun sebagian(t: String) { Tampilan.teks(t); ui("sebagian", t) }
    override fun level(v: Float) { Tampilan.level(v); ui("lv", v.toString()) }
    override fun rusak(p: String) { masalah = p; kabar() }
    override fun hasil(t: String?, adaSuara: Boolean) {
        Suara.fokus(false)
        val teks = t?.trim() ?: ""; if (BuildConfig.DEBUG) Log.i("Jarvis", "DENGER suara=$adaSuara $teks")
        tunggu?.let { tunggu = null; it.complete(teks.ifEmpty { null }); return }
        if (teks.isEmpty() || Teks.stripWake(teks).isBlank() && !adaSuara) {
            otak.tunggu = null; dikte = false
            if (adaSuara && !Kuping.googleAda() && !Kuping.whisperAda() && Setelan["geminiKey"].isEmpty()) balas(Reply("Tablet lu gak punya pengenal suara. Unduh Whisper atau pasang key Gemini di Setelan.", "No speech engine found. Download Whisper in Settings.", ok = false), false)
            else if (adaSuara) balas(Reply("Gak kedengeran jelas bos, ulangin dong.", "I didn't catch that, say it again.", ask = true), Setelan["bahasa"] == "en") else set("diam")
            return
        }
        if (Teks.stripWake(teks).isBlank()) { balas(Reply("Ya bos?", "Yes?", ask = true), false); return }
        proses(teks)
    }

    fun dengar(dik: Boolean = false) { ++giliran; Suara.stop(); batalTunggu(); Suara.fokus(true); set("denger"); kuping.dengar(dik); Suara.siapin() }
    private fun batalTunggu() { tunggu?.complete(null); tunggu = null }
    fun sentuh() { if (keadaan == "denger") { kuping.batalin(); set("diam") } else if (keadaan == "ngomong" || keadaan == "mikir") stop() else dengar() }
    fun stop() { ++giliran; kuping.batalin(); Suara.stop(); Agen.stop(); batalTunggu(); dikte = false; otak.tunggu = null; Dering.matiin(); set("diam") }

    fun proses(teks: String) {
        val g = ++giliran; ui("user", Teks.stripWake(teks).ifBlank { teks }); set("mikir", if (Setelan.on("teks")) Teks.stripWake(teks) else "")
        ex.execute {
            try {
                if (dikte) { dikte = false
                    val batal = Regex("(batal|gak jadi|nggak jadi|tidak jadi|cancel|udah|stop)", RegexOption.IGNORE_CASE).matches(Teks.light(teks))
                    if (batal) { if (g == giliran) balas(Reply("Oke.", "Okay."), false); return@execute }
                    if (!Regex("^(hey|hei|halo|hai|oke)? ?jarvis", RegexOption.IGNORE_CASE).containsMatchIn(teks)) {
                        val e = alat.claude((if (Setelan.on("claudeKirim")) "send:" else "type:") + teks)
                        if (g == giliran) balas(Reply(e ?: if (Setelan.on("claudeKirim")) "Kekirim." else "Udah gue ketik."), false); return@execute } }
                val (r, en) = otak.jawab(teks)
                if (g == giliran || !r.diam && !Agen.kerja && g == giliran) balas(r, en)
            } catch (e: Throwable) { Log.e("Jarvis", "proses", e); if (g == giliran) balas(Reply("Aduh gue error: ${e.message?.take(80)}", "Something broke.", ok = false), false) }
        }
    }

    fun balas(r: Reply, en: Boolean) {
        if (r.diam) { set("diam"); return }
        val t = if (en) r.en else r.id; val g = ++giliran; if (BuildConfig.DEBUG) Log.i("Jarvis", "JAWAB $t")
        ui("jarvis", t, r.kartu); set("ngomong", if (Setelan.on("teks")) t else "")
        Suara.level = { Tampilan.level(it * 1.4f); ui("lv", it.toString()) }
        kuping.abaikan = t.contains("jarvis", true)
        Suara.bilang(t, en) { kuping.abaikan = false
            if (g == giliran) { if (r.ask || r.dikte || Setelan.on("terus") && r.ok) { dikte = r.dikte; ++giliran; Suara.fokus(true); set("denger"); kuping.dengar(r.dikte) } else set("diam") } }
    }

    /** Ngomong tanpa nunggu jawaban, dipakai pas nuntun. */
    fun omongin(t: String) { ui("jarvis", t); Suara.bilang(t, Teks.inggris(t)) {} }

    /** Dipanggil dari thread AI: nanya ke user, blok sampai dijawab. */
    fun tanya(q: String, id: Int, tombol: Boolean = false): String? {
        val l = CountDownLatch(1); ui("jarvis", q); set("ngomong", q); if (tombol) { Tampilan.tanyaTombol(); ui("tanya", q) }
        val f = CompletableFuture<String?>(); tunggu = f
        Suara.bilang(q, Teks.inggris(q)) { l.countDown() }
        val mulai = System.currentTimeMillis()
        while (l.count > 0 && !f.isDone && System.currentTimeMillis() - mulai < 20000) l.await(100, TimeUnit.MILLISECONDS)
        if (!f.isDone) { set("denger", q); if (tombol) Tampilan.tanyaTombol(); kuping.dengar() }
        val a = try { f.get(20, TimeUnit.SECONDS) } catch (e: Exception) { null }
        if (tunggu === f) tunggu = null
        kuping.batalin(); ui("tanya", ""); if (a != null) ui("user", a); set("mikir"); return a
    }
    fun izinin(q: String, id: Int): Boolean = tanya(q, id, true)?.let { otak.ya(Teks.stripWake(it)) } ?: false
    fun jawabTombol(s: String) { Suara.stop(); kuping.batalin(); tunggu?.let { tunggu = null; it.complete(s) } }

    /** Pengingat & info pagi: ngomong duluan. */
    fun umumin(t: String) { h.post { ++giliran; balas(Reply(t, t), Setelan["bahasa"] == "en") } }
}
