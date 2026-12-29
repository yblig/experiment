package com.yblig.ketikin

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Riwayat teks yang disalin. Disimpen di HP ini aja. Yang gak disemat ilang sendiri abis sehari, yang ditandain rahasia (sandi) gak pernah dicatat. */
object Salinan {
    class Isi(val t: String, val w: Long, val sematan: Boolean)
    private const val SEHARI = 24 * 3600_000L
    private const val RAHASIA = "android.content.extra.IS_SENSITIVE"

    fun daftar(kini: Long = System.currentTimeMillis()): List<Isi> = runCatching { JSONArray(Setelan.p.getString("salinan", "[]")).let { a -> List(a.length()) { i -> a.getJSONObject(i).let { Isi(it.getString("t"), it.getLong("w"), it.getBoolean("s")) } } } }.getOrDefault(emptyList())
        .filter { it.sematan || kini - it.w < SEHARI }.sortedWith(compareByDescending<Isi> { it.sematan }.thenByDescending { it.w })
    private fun simpan(l: List<Isi>) { Setelan.p.edit().putString("salinan", JSONArray().apply { l.forEach { put(JSONObject().put("t", it.t).put("w", it.w).put("s", it.sematan)) } }.toString()).apply() }

    fun catat(t: String, kini: Long = System.currentTimeMillis()) { if (t.isBlank() || !Setelan.simpanSalinan) return
        val x = t.take(5000); val l = daftar(kini); val lama = l.find { it.t == x }; val baru = listOf(Isi(x, kini, lama?.sematan == true)) + l.filter { it.t != x }
        simpan(baru.filter { it.sematan } + baru.filter { !it.sematan }.take(30)) }
    fun semat(t: String) = simpan(daftar().map { if (it.t == t) Isi(it.t, System.currentTimeMillis(), !it.sematan) else it })
    fun buang(t: String) = simpan(daftar().filter { it.t != t })
    fun bersihin() = simpan(daftar().filter { it.sematan })

    /** Kode salinan terakhir yang udah dicatat, biar yang udah dihapus gak balik lagi. */
    private var terakhir = Setelan.p.getLong("salinanTerakhir", 0)
    fun ambil(c: Context) { val m = c.getSystemService(ClipboardManager::class.java); val k: ClipData = runCatching { m.primaryClip }.getOrNull() ?: return
        val waktu = k.description.timestamp; if (waktu == terakhir && waktu != 0L) return
        terakhir = waktu; Setelan.p.edit().putLong("salinanTerakhir", waktu).apply()
        if (k.description.extras?.getBoolean(RAHASIA) == true || k.itemCount == 0) return
        catat(k.getItemAt(0).text?.toString() ?: return) }

    fun kapan(w: Long, kini: Long = System.currentTimeMillis()): String { val m = (kini - w) / 60_000; return when { m < 1 -> "barusan"; m < 60 -> "$m menit lalu"; m < 1440 -> "${m / 60} jam lalu"; else -> "${m / 1440} hari lalu" } }
}
