package com.yblig.jarvis.brain

import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.exp
import kotlin.math.sqrt

/** AI kecil punya Jarvis sendiri (dilatih di tools/latih_niat.py): kalimat bebas jadi salah satu perintah. */
class Niat(data: ByteArray) {
    private val nama: Array<String>; private val bias: FloatArray; private val skala: FloatArray; private val dim: Int
    private val kelas: Array<ShortArray>; private val bobot: Array<ByteArray>
    init {
        val b = ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN); val n = b.int; dim = b.int; bias = FloatArray(n); skala = FloatArray(n)
        nama = Array(n) { i -> val s = ByteArray(b.get().toInt() and 255); b.get(s); bias[i] = b.float; skala[i] = b.float; String(s) }
        kelas = Array(dim) { ShortArray(0) }; bobot = Array(dim) { ByteArray(0) }
        for (d in 0 until dim) { val k = b.short.toInt() and 0xffff; val c = ShortArray(k); val w = ByteArray(k); for (i in 0 until k) { c[i] = b.short; w[i] = b.get() }; kelas[d] = c; bobot[d] = w }
    }
    private fun fnv(s: String): Int { var h = 0x811c9dc5.toInt(); for (x in s.toByteArray()) h = (h xor (x.toInt() and 255)) * 0x01000193; return ((h.toLong() and 0xffffffffL) % dim).toInt() }
    fun tebak(s: String): Pair<String, Float> {
        val w = s.lowercase().replace(Regex("[^a-z0-9 ]"), " ").split(" ").filter { it.isNotEmpty() && it !in FIL }.map { if (it.all { c -> c.isDigit() }) "0" else it }
        if (w.isEmpty()) return "none" to 1f
        val f = HashMap<Int, Float>(); fun add(k: String, v: Float) { val i = fnv(k); f[i] = (f[i] ?: 0f) + v }
        for (x in w) { add("w$x", 2f); val y = "<$x>"; for (n in 3..4) for (i in 0..y.length - n) add("c" + y.substring(i, i + n), .5f) }
        for (i in 0 until w.size - 1) add("b" + w[i] + "_" + w[i + 1], 1.5f)
        val z = sqrt(f.values.sumOf { (it * it).toDouble() }).toFloat(); val o = bias.copyOf()
        for ((d, v) in f) { val k = kelas[d]; val b = bobot[d]; for (i in k.indices) { val c = k[i].toInt() and 0xffff; o[c] += b[i] * skala[c] * v / z } }
        val m = o.max(); var t = 0.0; for (x in o) t += exp((x - m).toDouble()); val i = o.indexOfFirst { it == m }
        return nama[i] to (1 / t).toFloat()
    }
    companion object { private val FIL = "dong donk deh sih ya yah nih tuh bro bang bos please tolong coba eh oke ok bisa bantuin can you gak cepet".split(" ").toSet() }
}
