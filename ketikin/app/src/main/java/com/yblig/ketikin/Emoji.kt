package com.yblig.ketikin

import android.content.Context
import android.graphics.Paint

class Emoji(val e: String, val kulit: List<String>, val kata: List<String>) { fun pakai() = kulit.getOrNull(Setelan.kulit - 1) ?: e }

object DaftarEmoji {
    val NAMA = listOf("Muka", "Orang", "Alam", "Makanan", "Tempat", "Kegiatan", "Benda", "Simbol", "Bendera")
    private val KODE = listOf(0, 1, 3, 4, 5, 6, 7, 8, 9)
    var grup: List<List<Emoji>> = emptyList(); private set

    fun muat(c: Context) {
        if (grup.isNotEmpty()) return
        val cat = Paint(); val g = List(9) { ArrayList<Emoji>() }
        c.assets.open("emoji.tsv").bufferedReader().forEachLine { val b = it.split('\t')
            if (cat.hasGlyph(b[1])) g[KODE.indexOf(b[0].toInt())] += Emoji(b[1], b[2].split(' ').filter { k -> k.isNotEmpty() }, b[3].split('|')) }
        grup = g
    }
    fun cari(q: String): List<Emoji> {
        val k = q.trim().lowercase(); if (k.isEmpty()) return grup.firstOrNull()?.take(40) ?: emptyList()
        fun skor(e: Emoji): Int = e.kata.withIndex().minOfOrNull { (i, w) -> when { w == k -> i; w.startsWith(k) -> 20 + i; w.split(' ').any { it.startsWith(k) } -> 50 + i; else -> 999 } } ?: 999
        return grup.flatten().map { it to skor(it) }.filter { it.second < 999 }.sortedBy { it.second }.take(60).map { it.first }
    }
    fun baru(): List<String> = Setelan.emojiBaru.split(' ').filter { it.isNotEmpty() }
    fun pakai(e: String) { Setelan.emojiBaru = (listOf(e) + baru().filter { it != e }).take(40).joinToString(" ") }

    val KAOMOJI = listOf("(｡•̀ᴗ-)✧", "(╯°□°)╯︵ ┻━┻", "┬─┬ノ( º _ ºノ)", "¯\\_(ツ)_/¯", "(づ｡◕‿‿◕｡)づ", "ʕ•ᴥ•ʔ", "(ಥ﹏ಥ)", "(￣▽￣)ノ", "(≧▽≦)", "(¬‿¬)", "( ͡° ͜ʖ ͡°)", "ಠ_ಠ", "(ノ◕ヮ◕)ノ*:･ﾟ✧",
        "(•_•)", "( •_•)>⌐■-■", "(⌐■_■)", "(T_T)", "(>_<)", "(^_^;)", "(づ￣ ³￣)づ", "ヽ(`Д´)ﾉ", "(－_－) zzZ", "ᕙ(⇀‸↼‶)ᕗ", "ฅ^•ﻌ•^ฅ", "(っ˘ڡ˘ς)", "\\(^o^)/", "(o_O)", "m(_ _)m", "♪~ ᕕ(ᐛ)ᕗ", "( ˘ ³˘)♥")
}
