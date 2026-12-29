package com.yblig.ketikin

/** Font yang bisa kebawa ke aplikasi mana pun, karena sebenernya ini huruf Unicode lain yang bentuknya mirip. */
class Gaya(val nama: String, private val besar: Int, private val kecil: Int, private val angka: Int = 0, private val lain: Map<Char, String> = emptyMap(), private val ekor: String = "") {
    fun ubah(s: String): String = if (besar == 0 && lain.isEmpty() && ekor.isEmpty()) s else buildString {
        for (c in s) {
            val l = lain[c]
            when {
                l != null -> append(l)
                c in 'A'..'Z' && besar != 0 -> appendCodePoint(besar + (c - 'A'))
                c in 'a'..'z' && kecil != 0 -> appendCodePoint(kecil + (c - 'a'))
                c in '0'..'9' && angka != 0 -> appendCodePoint(angka + (c - '0'))
                else -> append(c)
            }
            if (ekor.isNotEmpty() && c != '\n') append(ekor)
        }
    }

    companion object {
        private fun peta(a: String, b: String): Map<Char, String> { val o = HashMap<Char, String>(); var i = 0; for (c in a) { val cp = b.codePointAt(i); o[c] = String(Character.toChars(cp)); i += Character.charCount(cp) }; return o }
        private val bulat = mapOf('0' to "⓪") + (1..9).associate { ('0' + it) to String(Character.toChars(0x2460 + it - 1)) }
        val SEMUA = listOf(
            Gaya("Biasa", 0, 0),
            Gaya("Tebal", 0x1D5D4, 0x1D5EE, 0x1D7EC),
            Gaya("Miring", 0x1D608, 0x1D622),
            Gaya("Tebal miring", 0x1D63C, 0x1D656, 0x1D7EC),
            Gaya("Koran", 0x1D400, 0x1D41A, 0x1D7CE),
            Gaya("Puisi", 0x1D434, 0x1D44E, 0, mapOf('h' to "ℎ")),
            Gaya("Sambung", 0x1D4D0, 0x1D4EA),
            Gaya("Gotik", 0x1D56C, 0x1D586),
            Gaya("Kosong", 0x1D538, 0x1D552, 0x1D7D8, mapOf('C' to "ℂ", 'H' to "ℍ", 'N' to "ℕ", 'P' to "ℙ", 'Q' to "ℚ", 'R' to "ℝ", 'Z' to "ℤ")),
            Gaya("Mesin", 0x1D670, 0x1D68A, 0x1D7F6),
            Gaya("Lebar", 0xFF21, 0xFF41, 0xFF10),
            Gaya("Bulat", 0x24B6, 0x24D0, 0, bulat),
            Gaya("Bulat isi", 0x1F150, 0x1F150),
            Gaya("Kotak", 0x1F130, 0x1F130),
            Gaya("Kotak isi", 0x1F170, 0x1F170),
            Gaya("Kapital mini", 0, 0, 0, peta("abcdefghijklmnopqrstuvwxyz", "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ")),
            Gaya("Mungil", 0, 0, 0, peta("abcdefghijklmnopqrstuvwxyz0123456789", "ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ⁰¹²³⁴⁵⁶⁷⁸⁹")),
            Gaya("Coret", 0, 0, ekor = "\u0336"),
            Gaya("Garis bawah", 0, 0, ekor = "\u0332"),
        )
        val aktif get() = SEMUA[Setelan.gaya.coerceIn(SEMUA.indices)]
    }
}
