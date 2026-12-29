package com.yblig.ketikin

import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.languageid.LanguageIdentification
import com.google.mlkit.nl.translate.*
import java.util.Locale

/** Translate jalan di HP (ML Kit). Teksnya gak dikirim ke server, cuma paket bahasanya yang diunduh sekali. */
object Terjemah {
    val BAHASA: List<String> by lazy { val depan = listOf("id", "en", "ja", "ko", "ar", "zh", "es", "ms", "nl", "de", "fr"); depan + (TranslateLanguage.getAllLanguages() - depan.toSet()).sortedBy { nama(it) } }
    fun nama(k: String): String = if (k == "auto") "Deteksi" else Locale.forLanguageTag(k).getDisplayLanguage(Locale.forLanguageTag("id")).replaceFirstChar { it.uppercase() }

    private var mesin: Translator? = null; private var pasangan = ""
    private val siap = HashSet<String>()
    private var urut = 0

    // Translate-nya bingung sama bahasa gaul, jadi dibakuin dulu.
    private val GAUL = ("gua:aku gue:aku gw:aku ane:aku lu:kamu lo:kamu loe:kamu elu:kamu gak:tidak ga:tidak nggak:tidak ngga:tidak enggak:tidak kagak:tidak tak:tidak gk:tidak tdk:tidak udah:sudah udh:sudah dah:sudah sdh:sudah belom:belum blm:belum " +
        "aja:saja doang:saja banget:sekali bgt:sekali bet:sekali gimana:bagaimana gmn:bagaimana kenapa:mengapa knp:mengapa ngapain:sedang#apa emang:memang gitu:begitu gini:begini kayak:seperti kyk:seperti pake:pakai pengen:ingin pgn:ingin mau:mau bikin:membuat " +
        "yg:yang dgn:dengan sm:sama ama:sama tp:tapi krn:karena karna:karena klo:kalau kalo:kalau kl:kalau jgn:jangan bsk:besok skrg:sekarang bs:bisa bisa:bisa dmn:di#mana dimana:di#mana makasih:terima#kasih mksh:terima#kasih thx:terima#kasih bener:benar cepet:cepat temen:teman " +
        "duit:uang cewek:perempuan cowok:laki-laki bokap:ayah nyokap:ibu liat:lihat denger:dengar tau:tahu ntar:nanti bentar:sebentar otw:sedang#di#jalan mager:malas gabut:bosan santuy:santai kuy:ayo bro:bro").split(' ').associate { it.split(':').let { (a, b) -> a to b.replace('#', ' ') } }
    fun bakuin(s: String) = Regex("[A-Za-z]+").replace(s) { m -> GAUL[m.value.lowercase()]?.let { if (m.value[0].isUpperCase()) it.replaceFirstChar { c -> c.uppercase() } else it } ?: m.value }

    /** Hasil lama dibuang kalo udah ada permintaan yang lebih baru. */
    fun jalan(teks: String, dari: String = Setelan.dari, ke: String = Setelan.ke, status: (String) -> Unit, hasil: (String) -> Unit) {
        val no = ++urut
        if (teks.isBlank()) { hasil(""); return }
        fun gas(asal: String) {
            if (no != urut) return
            if (asal == ke) { status(""); hasil(teks); return }
            val a = TranslateLanguage.fromLanguageTag(asal) ?: "id"; val b = TranslateLanguage.fromLanguageTag(ke) ?: "en"
            if (pasangan != "$a-$b") { mesin?.close(); mesin = Translation.getClient(TranslatorOptions.Builder().setSourceLanguage(a).setTargetLanguage(b).build()); pasangan = "$a-$b" }
            val m = mesin!!
            val mulai = { m.translate(if (a == "id") bakuin(teks) else teks).addOnSuccessListener { if (no == urut) { status(""); hasil(it) } }.addOnFailureListener { if (no == urut) status("Gagal translate: ${it.localizedMessage}") }; Unit }
            if (pasangan in siap) { mulai(); return }
            RemoteModelManager.getInstance().getDownloadedModels(TranslateRemoteModel::class.java).addOnCompleteListener { t ->
                val ada = (if (t.isSuccessful) t.result.map { it.language } else emptyList()) + "en"
                val kurang = listOf(a, b).filter { it !in ada }
                if (kurang.isNotEmpty() && no == urut) status("Ngunduh bahasa ${kurang.joinToString(" dan ") { nama(it) }}, sekitar ${kurang.size * 30} MB. Cuma sekali.")
                val p = "$a-$b"
                m.downloadModelIfNeeded(DownloadConditions.Builder().build()).addOnSuccessListener { siap += p; if (no == urut) mulai() }
                    .addOnFailureListener { if (no == urut) status("Paket bahasanya gagal diunduh. Cek internet, terus coba lagi.") }
            }
        }
        if (dari != "auto") gas(dari) else LanguageIdentification.getClient().identifyLanguage(teks).addOnCompleteListener { t -> val k = if (t.isSuccessful) t.result else "und"; gas(if (k == "und" || TranslateLanguage.fromLanguageTag(k.substringBefore('-')) == null) (if (ke == "id") "en" else "id") else k.substringBefore('-')) }
    }
}
