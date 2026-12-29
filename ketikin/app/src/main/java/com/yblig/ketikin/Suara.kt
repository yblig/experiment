package com.yblig.ketikin

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import android.view.KeyEvent
import org.json.JSONObject
import kotlin.math.pow
import kotlin.random.Random

/** Suara ketikan. Semua potongan satu bungkus dimuat ke SoundPool, jadi bunyinya langsung pas dipencet. */
object Suara {
    enum class Jenis(val k: String) { HURUF("h"), SPASI("s"), ENTER("e"), HAPUS("b") }

    private var kolam: SoundPool? = null
    private var bungkus = ""
    private val isi = HashMap<String, IntArray>()
    private var am: AudioManager? = null
    var jumlahBunyi = 0; private set   // buat tes
    val siap = HashSet<Int>()

    fun siapkan(c: Context, id: String = Setelan.suara) {
        if (id == bungkus && kolam != null) return
        am = c.applicationContext.getSystemService(AudioManager::class.java)
        kolam?.release(); isi.clear(); synchronized(siap) { siap.clear() }
        val k = SoundPool.Builder().setMaxStreams(10).setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build()
        kolam = k; bungkus = id
        k.setOnLoadCompleteListener { p, s, st -> if (st == 0) { synchronized(siap) { siap.add(s) }; tunda?.let { (kapan, f) -> tunda = null; if (p === kolam && System.currentTimeMillis() - kapan < 500) f() } } }
        val a = c.assets
        val peta = JSONObject(a.open("suara/peta.json").bufferedReader().readText()).getJSONObject(id)
        for (n in peta.keys()) isi[n] = IntArray(peta.getInt(n)) { i -> a.openFd("suara/$id/$n$i.wav").use { k.load(it, 1) } }
    }

    private var tunda: Pair<Long, () -> Unit>? = null
    private var terakhir = 0L

    fun tekan(j: Jenis, no: Int) = main(j, no, false)
    fun lepas(j: Jenis, no: Int) { if (Setelan.bunyiLepas) main(j, no, true) }

    private fun main(j: Jenis, no: Int, naik: Boolean) {
        if (!Setelan.bunyi || Setelan.volume == 0) return
        val k = kolam ?: return
        if (Setelan.ikutSenyap && am?.ringerMode != AudioManager.RINGER_MODE_NORMAL) return
        val d = if (naik) isi["u" + j.k] ?: isi["u"] else isi[j.k] ?: isi["h"]
        val s = d?.let { it[no.mod(it.size)] } ?: return
        if (synchronized(siap) { s !in siap }) { if (!naik) tunda = System.currentTimeMillis() to { main(j, no, false) }; return }
        // Tiap tombol punya rekaman tetap, kerasnya sama nadanya geser dikit biar gak kayak mesin.
        val lama = System.currentTimeMillis() - terakhir; if (!naik) terakhir = System.currentTimeMillis()
        val v = (Setelan.volume / 100f).pow(1.6f) * (if (naik) .7f else if (lama < 110) 1f else .84f + Random.nextFloat() * .16f)
        val musik = bungkus == "marimba" || bungkus == "retro"
        jumlahBunyi++; if (BuildConfig.DEBUG) android.util.Log.d("KetikinBunyi", "main ${j.k}")
        k.play(s, v, v, 1, 0, if (musik) 1f else .965f + Random.nextFloat() * .07f)
    }

    /** null = tombol yang gak perlu bunyi (volume, kembali, dan sebangsanya). */
    fun jenis(kode: Int): Jenis? = when (kode) {
        KeyEvent.KEYCODE_SPACE -> Jenis.SPASI
        KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER -> Jenis.ENTER
        KeyEvent.KEYCODE_DEL, KeyEvent.KEYCODE_FORWARD_DEL -> Jenis.HAPUS
        in KeyEvent.KEYCODE_0..KeyEvent.KEYCODE_9, KeyEvent.KEYCODE_STAR, KeyEvent.KEYCODE_POUND, in KeyEvent.KEYCODE_DPAD_UP..KeyEvent.KEYCODE_DPAD_RIGHT,
        in KeyEvent.KEYCODE_A..KeyEvent.KEYCODE_TAB, in KeyEvent.KEYCODE_GRAVE..KeyEvent.KEYCODE_AT, KeyEvent.KEYCODE_PLUS, KeyEvent.KEYCODE_PAGE_UP, KeyEvent.KEYCODE_PAGE_DOWN,
        KeyEvent.KEYCODE_ESCAPE, in KeyEvent.KEYCODE_CTRL_LEFT..KeyEvent.KEYCODE_SCROLL_LOCK, in KeyEvent.KEYCODE_MOVE_HOME..KeyEvent.KEYCODE_INSERT,
        in KeyEvent.KEYCODE_F1..KeyEvent.KEYCODE_NUMPAD_RIGHT_PAREN -> Jenis.HURUF
        else -> null
    }
}
