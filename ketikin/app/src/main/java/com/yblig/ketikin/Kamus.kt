package com.yblig.ketikin

import android.content.Context
import org.json.JSONObject
import kotlin.concurrent.thread

/** Saran kata Indonesia + Inggris. Kata baru dipelajari di HP ini aja, gak dikirim ke mana-mana. */
object Kamus {
    @Volatile private var kata: Array<String> = emptyArray()
    @Volatile private var nilai: IntArray = IntArray(0)
    private val belajar = HashMap<String, Int>()
    val siap get() = kata.isNotEmpty()

    fun muat(c: Context) {
        if (siap) return
        val a = c.applicationContext.assets
        val f = {
            val k = ArrayList<String>(46000); val n = ArrayList<Int>(46000)
            a.open("kamus.tsv").bufferedReader().forEachLine { val t = it.indexOf('\t'); k += it.substring(0, t); n += it.substring(t + 1).toInt() }
            val urut = k.indices.sortedBy { k[it] }
            nilai = IntArray(urut.size) { n[urut[it]] }; kata = Array(urut.size) { k[urut[it]] }
        }
        runCatching { val o = JSONObject(Setelan.p.getString("kataku", "{}")!!); for (k in o.keys()) belajar[k] = o.getInt(k) }
        thread(name = "kamus") { f() }
    }

    fun nilai(w: String): Int { val i = kata.binarySearch(w); return maxOf(if (i >= 0) nilai[i] else 0, (belajar[w] ?: 0).let { if (it >= 2) 380 + it * 10 else 0 }) }

    fun pelajari(w: String) {
        val k = w.lowercase(); if (k.length !in 3..24 || !k.all { it.isLetter() } || kata.binarySearch(k) >= 0) return
        belajar[k] = (belajar[k] ?: 0) + 1
        if (belajar.size > 1500) belajar.entries.removeAll { it.value < 2 }
        Setelan.p.edit().putString("kataku", JSONObject(belajar as Map<*, *>).toString()).apply()
    }
    fun lupakan() { belajar.clear(); Setelan.p.edit().remove("kataku").apply() }

    fun saran(ketik: String, n: Int = 3): List<String> {
        val w = ketik.lowercase(); if (w.isEmpty() || !siap) return emptyList()
        val o = HashMap<String, Int>()
        var i = kata.binarySearch(w).let { if (it < 0) -it - 1 else it }
        while (i < kata.size && kata[i].startsWith(w)) { o[kata[i]] = nilai[i] - (kata[i].length - w.length) * 6; i++ }
        for ((k, v) in belajar) if (v >= 2 && k.startsWith(w)) o[k] = nilai(k)
        if (w.length >= 3) for (k in dekat(w)) { val v = nilai(k); if (v > 0) o.merge(k, v - 190, ::maxOf) }
        o.remove(w); val punya = nilai(w)
        val l = o.entries.sortedByDescending { it.value }.take(n).map { it.key }.toMutableList()
        if (punya > 0) l.add(0, w)
        return l.distinct().take(n).map { pas(ketik, it) }
    }

    /** Pembetulan otomatis: cuma kalo katanya beneran gak dikenal dan calonnya cuma beda satu ketikan. */
    fun betulin(ketik: String): String? {
        val w = ketik.lowercase(); if (w.length < 4 || !siap || !w.all { it.isLetter() } || nilai(w) > 0 || (belajar[w] ?: 0) > 0) return null
        return dekat(w).maxByOrNull { nilai(it) }?.takeIf { nilai(it) >= 380 }?.let { pas(ketik, it) }
    }

    private fun pas(ketik: String, k: String) = when { ketik.length > 1 && ketik.all { it.isUpperCase() } -> k.uppercase(); ketik[0].isUpperCase() -> k.replaceFirstChar { it.uppercase() }; else -> k }
    private fun dekat(w: String): Set<String> {
        val s = HashSet<String>()
        for (i in 0..w.length) {
            val a = w.substring(0, i); val b = w.substring(i)
            if (b.isNotEmpty()) s += a + b.substring(1)
            if (b.length > 1) s += a + b[1] + b[0] + b.substring(2)
            for (c in 'a'..'z') { s += a + c + b; if (b.isNotEmpty()) s += a + c + b.substring(1) }
        }
        s.remove(w); return s
    }
}
