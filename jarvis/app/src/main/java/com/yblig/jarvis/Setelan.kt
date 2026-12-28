package com.yblig.jarvis

import android.content.Context
import com.yblig.jarvis.brain.Store
import java.io.File

/** Pengaturan + data, satu tempat buat semua komponen. */
object Setelan {
    private lateinit var app: Context
    lateinit var store: Store
    val DEF = mapOf("aktif" to "1", "suara" to "6", "cepat" to "105", "bahasa" to "auto", "denger" to "id-ID", "stt" to "auto", "mesin" to "natural", "peka" to "med", "terus" to "0", "sahut" to "0",
        "teks" to "1", "warna" to "kuning", "kota" to "Denpasar", "cctvFreeze" to "1", "claudeDikte" to "1", "claudeKirim" to "1", "mata" to "1", "langkah" to "5", "nama" to "", "geminiKey" to "", "kataku" to "")
    fun init(c: Context) { if (!::app.isInitialized) { app = c.applicationContext; store = Store(File(app.filesDir, "data.json")) } }
    val ctx: Context get() = app
    private fun p() = app.getSharedPreferences("jarvis", Context.MODE_PRIVATE)
    operator fun get(k: String): String = p().getString(k, null) ?: DEF[k] ?: ""
    operator fun set(k: String, v: String) { p().edit().putString(k, v).apply() }
    fun on(k: String) = get(k) == "1"
    fun int(k: String, d: Int) = get(k).toIntOrNull() ?: d
    fun intRaw(k: String) = p().getInt(k, 0)
    fun setInt(k: String, v: Int) { p().edit().putInt(k, v).apply() }
}
