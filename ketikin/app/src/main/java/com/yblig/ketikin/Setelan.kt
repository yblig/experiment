package com.yblig.ketikin

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import kotlin.properties.ReadWriteProperty
import kotlin.reflect.KProperty

/** Semua setelan. Keyboard dengerin perubahannya, jadi yang diganti di aplikasi langsung kepake. */
object Setelan {
    lateinit var p: SharedPreferences private set
    fun mulai(c: Context) {
        if (::p.isInitialized) return
        p = c.applicationContext.getSharedPreferences("ketikin", Context.MODE_PRIVATE)
        if (!p.contains("barisAngka") && c.resources.configuration.smallestScreenWidthDp >= 600) barisAngka = true
    }

    private class Isi<T>(val awal: T) : ReadWriteProperty<Any?, T> {
        @Suppress("UNCHECKED_CAST")
        override fun getValue(thisRef: Any?, property: KProperty<*>): T = when (awal) {
            is Boolean -> p.getBoolean(property.name, awal)
            is Int -> p.getInt(property.name, awal)
            is Float -> p.getFloat(property.name, awal)
            else -> p.getString(property.name, awal as String)
        } as T
        override fun setValue(thisRef: Any?, property: KProperty<*>, value: T) {
            p.edit().apply { when (value) { is Boolean -> putBoolean(property.name, value); is Int -> putInt(property.name, value); is Float -> putFloat(property.name, value); else -> putString(property.name, value as String) } }.apply()
        }
    }

    var tema by Isi("ios_terang")
    var temaBuatan by Isi("[]")
    var tinggi by Isi(100)          // persen
    var belah by Isi(false)
    var barisAngka by Isi(false)
    var susunan by Isi("qwerty")
    var gelembung by Isi(true)

    var suara by Isi("biru")
    var volume by Isi(70)
    var bunyi by Isi(true)
    var bunyiLepas by Isi(true)
    var ikutSenyap by Isi(false)
    var getar by Isi(12)            // milidetik, 0 = mati

    var saran by Isi(true)
    var koreksi by Isi(false)
    var kapital by Isi(true)
    var titikGanda by Isi(true)
    var gaya by Isi(0)              // font unicode yang lagi kepake

    var simpanSalinan by Isi(true)

    var fisik by Isi("bar")         // bar | penuh | sembunyi
    var fisikBunyi by Isi(true)

    var dari by Isi("id")
    var ke by Isi("en")
    var dikte by Isi("id-ID")
    var bacaBahasa by Isi("id-ID")
    var bacaSuara by Isi("")
    var bacaLaju by Isi(1f)
    var bacaNada by Isi(1f)

    var emojiBaru by Isi("")
    var kulit by Isi(0)             // 0 = kuning

    fun daftarBuatan(): List<Tema> = JSONArray(temaBuatan).let { a -> List(a.length()) { Tema.dari(a.getJSONObject(it)) } }
    fun simpanBuatan(l: List<Tema>) { temaBuatan = JSONArray().apply { l.forEach { put(it.json()) } }.toString() }
    fun temaAktif(): Tema = daftarBuatan().find { it.id == tema } ?: Tema.SIAP.find { it.id == tema } ?: Tema.SIAP[0]

    /** Ngedit tema bawaan otomatis bikin salinan, jadi yang asli gak pernah rusak. */
    fun ubahTema(f: (Tema) -> Tema) {
        val t = temaAktif(); val l = daftarBuatan().toMutableList(); val i = l.indexOfFirst { it.id == t.id }
        if (i >= 0) l[i] = f(t) else { val b = f(t).copy(id = "b" + System.currentTimeMillis(), nama = t.nama + " versiku"); l.add(0, b); simpanBuatan(l); tema = b.id; return }
        simpanBuatan(l)
    }
}

data class Tema(
    val id: String, val nama: String, val gaya: String,
    val latar: Int, val latar2: Int, val tombol: Int, val khusus: Int, val teks: Int, val teksKhusus: Int,
    val aksen: Int, val teksAksen: Int, val bayang: Int, val garis: Int = 0,
    val sudut: Float = 6f, val jarakX: Float = 6f, val jarakY: Float = 11f, val dalam: Float = 1f,
    val huruf: String = "inter", val rgb: Boolean = false, val foto: String = "", val redup: Int = 25,
) {
    val gelap get() = lum(latar) < .4
    fun json() = JSONObject().put("id", id).put("nama", nama).put("gaya", gaya).put("latar", latar).put("latar2", latar2).put("tombol", tombol).put("khusus", khusus)
        .put("teks", teks).put("teksKhusus", teksKhusus).put("aksen", aksen).put("teksAksen", teksAksen).put("bayang", bayang).put("garis", garis).put("sudut", sudut.toDouble())
        .put("jarakX", jarakX.toDouble()).put("jarakY", jarakY.toDouble()).put("dalam", dalam.toDouble()).put("huruf", huruf).put("rgb", rgb).put("foto", foto).put("redup", redup)

    companion object {
        fun lum(c: Int) = (.299 * (c shr 16 and 255) + .587 * (c shr 8 and 255) + .114 * (c and 255)) / 255
        fun dari(o: JSONObject) = Tema(o.getString("id"), o.getString("nama"), o.getString("gaya"), o.getInt("latar"), o.getInt("latar2"), o.getInt("tombol"), o.getInt("khusus"),
            o.getInt("teks"), o.getInt("teksKhusus"), o.getInt("aksen"), o.getInt("teksAksen"), o.getInt("bayang"), o.getInt("garis"), o.getDouble("sudut").toFloat(),
            o.getDouble("jarakX").toFloat(), o.getDouble("jarakY").toFloat(), o.getDouble("dalam").toFloat(), o.getString("huruf"), o.getBoolean("rgb"), o.getString("foto"), o.getInt("redup"))
        private fun w(s: Long) = s.toInt()
        private fun t(id: String, nama: String, gaya: String, l: Long, l2: Long, b: Long, k: Long, x: Long, xk: Long, a: Long, xa: Long, s: Long, g: Long = 0, sudut: Float = 8f, jx: Float = 6f, jy: Float = 9f, d: Float = 1f, h: String = "inter", rgb: Boolean = false) =
            Tema(id, nama, gaya, w(l), w(l2), w(b), w(k), w(x), w(xk), w(a), w(xa), w(s), w(g), sudut, jx, jy, d, h, rgb)

        val SIAP = listOf(
            t("ios_terang", "iPhone terang", "ios", 0xFFD1D4DB, 0xFFD1D4DB, 0xFFFFFFFF, 0xFFABB0BC, 0xFF000000, 0xFF000000, 0xFF007AFF, 0xFFFFFFFF, 0xFF898A8D, sudut = 5f, jy = 11f),
            t("ios_gelap", "iPhone gelap", "ios", 0xFF1C1C1E, 0xFF1C1C1E, 0xFF636366, 0xFF434346, 0xFFFFFFFF, 0xFFFFFFFF, 0xFF0A84FF, 0xFFFFFFFF, 0xFF0B0B0C, sudut = 5f, jy = 11f),
            t("polos", "Polos", "android", 0xFFEDF0F4, 0xFFEDF0F4, 0xFFFFFFFF, 0xFFD5DCE6, 0xFF1B2530, 0xFF1B2530, 0xFF1F5FAE, 0xFFFFFFFF, 0x00000000, d = 0f, sudut = 9f, h = "archivo"),
            t("arang", "Arang", "android", 0xFF15181C, 0xFF15181C, 0xFF2B3037, 0xFF1F2329, 0xFFE9EDF1, 0xFFAEB8C2, 0xFF8AB8F0, 0xFF0D1B2B, 0x00000000, d = 0f, sudut = 9f, h = "archivo"),
            t("mxretro", "Kantor 1987", "android", 0xFF8E8676, 0xFF7C7566, 0xFFEDE6D3, 0xFFB9B09B, 0xFF33302A, 0xFF33302A, 0xFFC4502E, 0xFFFFF6E8, 0xFF5B5548, sudut = 5f, jx = 5f, jy = 10f, d = 5f, h = "archivo"),
            t("mxbiru", "MX Blue", "android", 0xFF1D2B3E, 0xFF14202F, 0xFFF4F6F8, 0xFF2F84D8, 0xFF17263A, 0xFFFFFFFF, 0xFFFFC21A, 0xFF1B1400, 0xFF0B1420, sudut = 6f, jx = 5f, jy = 10f, d = 5f, h = "archivo"),
            t("rgb", "RGB gamer", "android", 0xFF0B0C10, 0xFF0B0C10, 0xFF181A21, 0xFF121319, 0xFFFFFFFF, 0xFFFFFFFF, 0xFF2AF0C0, 0xFF04110D, 0xFF000000, 0xFF2A2D38, sudut = 7f, jx = 6f, jy = 9f, d = 3f, h = "mono", rgb = true),
            t("sakura", "Sakura", "android", 0xFFFFD9E3, 0xFFF9B4C8, 0xFFFFF6F8, 0xFFD4587F, 0xFF6B1F3A, 0xFFFFFFFF, 0xFFC92B63, 0xFFFFFFFF, 0xFFB8506F, sudut = 14f, jx = 6f, jy = 9f, d = 3f, h = "nunito"),
            t("laut", "Pantai Sanur", "android", 0xFF0C6E86, 0xFF0A3B57, 0xFFE9FBF7, 0xFF17A2A8, 0xFF083A4A, 0xFFFFFFFF, 0xFFFF8A4C, 0xFF3A1500, 0xFF06293D, sudut = 11f, jx = 6f, jy = 9f, d = 3f, h = "nunito"),
            t("permen", "Permen", "android", 0xFF6C4DE6, 0xFF4B2FC0, 0xFFFFE45C, 0xFFD93A7C, 0xFF35208C, 0xFFFFFFFF, 0xFF27D6A0, 0xFF04301F, 0xFF35208C, sudut = 16f, jx = 6f, jy = 10f, d = 4f, h = "fredoka"),
            t("terminal", "Terminal", "android", 0xFF050A06, 0xFF050A06, 0xFF0A140C, 0xFF050A06, 0xFF4DFF88, 0xFF2FB45E, 0xFF4DFF88, 0xFF04120A, 0x00000000, 0xFF1D5A33, sudut = 2f, jx = 4f, jy = 6f, d = 0f, h = "mono"),
            t("mesintik", "Mesin tik", "android", 0xFF22312A, 0xFF17221D, 0xFFF3EFE2, 0xFF141A17, 0xFF1A1A18, 0xFFF3EFE2, 0xFFB93A2B, 0xFFFFFFFF, 0xFF0A0F0C, 0xFF9AA39B, sudut = 40f, jx = 6f, jy = 9f, d = 4f, h = "mesintik"),
            t("piksel", "Konsol 8 bit", "android", 0xFF9BA57A, 0xFF9BA57A, 0xFFC9D3A6, 0xFF6F7B52, 0xFF26311A, 0xFFE6EEC8, 0xFF8C2F5B, 0xFFFFFFFF, 0xFF4A5534, sudut = 0f, jx = 4f, jy = 8f, d = 4f, h = "piksel"),
        )
    }
}

/** Satu bungkus suara. Warnanya jadi aksen aplikasinya. */
class BungkusSuara(val id: String, val nama: String, val ket: String, val warna: Long) {
    companion object {
        val SEMUA = listOf(
            BungkusSuara("biru", "MX Blue", "klik nyaring", 0xFF2F84D8), BungkusSuara("iphone", "Gaya iPhone", "tok kecil layar sentuh", 0xFF5B6675),
            BungkusSuara("cokelat", "MX Brown", "klik halus", 0xFF85502E), BungkusSuara("merah", "MX Red", "lurus dan ringan", 0xFFD92F35),
            BungkusSuara("hitam", "MX Black", "lurus dan berat", 0xFF3B414B), BungkusSuara("krim", "NK Cream", "thock lembut", 0xFFB39A55),
            BungkusSuara("panda", "Holy Panda", "thock padat", 0xFFD9702F), BungkusSuara("navy", "Box Navy", "klik paling galak", 0xFF2A3C86),
            BungkusSuara("topre", "Topre Purple", "thock karet", 0xFF8D5FB5), BungkusSuara("oreo", "EG Oreo", "dalam dan empuk", 0xFF4A3029),
            BungkusSuara("kristal", "Crystal Purple", "tajam dan bening", 0xFF9A5FE0), BungkusSuara("pegas", "Buckling Spring", "keyboard IBM jadul", 0xFF6F7680),
            BungkusSuara("alps", "Alps Blue", "klik antik", 0xFF3F86C4), BungkusSuara("alpaka", "Alpaca", "lurus dan kalem", 0xFFD4708A),
            BungkusSuara("tinta", "Black Ink", "rendah dan bulat", 0xFF3D3D49), BungkusSuara("toska", "Tealios", "licin dan rapi", 0xFF1F9C97),
            BungkusSuara("laptop", "Laptop", "tipis dan pelan", 0xFF7A8794), BungkusSuara("mesintik", "Mesin tik", "enter ada belnya", 0xFFB93A2B),
            BungkusSuara("gelembung", "Gelembung", "pop sabun", 0xFF2AA7C9), BungkusSuara("tetes", "Tetes air", "plung kecil", 0xFF1E76B8),
            BungkusSuara("kayu", "Kayu", "ketukan meja", 0xFF9A6A3A), BungkusSuara("marimba", "Marimba", "tiap huruf beda nada", 0xFFC98A1B),
            BungkusSuara("retro", "Konsol 8 bit", "bip bip", 0xFF7A8F2A), BungkusSuara("kamera", "Shutter kamera", "cekrek", 0xFF555B63),
        )
        fun cari(id: String) = SEMUA.find { it.id == id } ?: SEMUA[0]
    }
}
