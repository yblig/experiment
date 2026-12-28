package com.yblig.jarvis.brain

import org.json.JSONObject
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import kotlin.random.Random

class M(val t: String, val raw: String, val g: List<String>) { operator fun get(i: Int) = g.getOrElse(i) { "" }.trim() }
class Cmd(val id: String, val cat: String, val ex: List<String>, val re: List<Regex>, val raw: Boolean, val run: (M) -> Reply)

/** Otaknya: ucapan masuk, balasan keluar. */
class Brain(val dev: Dev, val st: Store, val now: () -> Calendar = { Calendar.getInstance() }) {
    val cmds = ArrayList<Cmd>()
    var tunggu: ((String) -> Reply?)? = null   // lagi nunggu jawaban lanjutan
    var terakhir: Reply? = null
    var bahasa = "auto"
    private var swMulai = 0L; private var swStop = 0L

    private fun mac(p: String) = p
        .replace("{buka}", "(?:di ?)?(?:buka(?:in|kan)?|open(?: up)?|launch|jalanin|jalankan|masuk ke)")
        .replace("{on}", "(?:nyala(?:in|kan)|hidup(?:in|kan)|turn on|switch on|aktif(?:in|kan)|nyala)")
        .replace("{off}", "(?:mati(?:in|kan)|turn off|switch off|nonaktifkan|padam(?:in|kan)|mati)")
        .replace("{lihat}", "(?:(?:aku )?(?:mau )?(?:kasih|kasi|beri|kasihin|kasih liat|kasih lihat|give|tunjuk(?:in|kan)|liat(?:in)?|lihat(?:in|kan)?|perlihatkan|show|tampil(?:in|kan)|putar|puter|buka(?:in)?|open|cek|lihat)(?: me| aku| ke aku)?)")
        .replace("{hapus}", "(?:hapus(?:in|kan)?|delete|remove|buang|clear|batal(?:in|kan)|cancel)")
        .replace("{ganti}", "(?:ganti|ubah|change|set|atur|jadiin|jadikan|pakai|pake|use)")
        .replace("{kasih}", "(?:kasih|kasi|give me|give|tell me|tell|cerita(?:in)?|ceritain|bikin|minta|sebut(?:in)?)(?: me| aku)?")

    private fun c(id: String, cat: String, ex: String, re: String, raw: Boolean = false, run: (M) -> Reply) {
        cmds.add(Cmd(id, cat, ex.split("|"), re.split(";;").map { Regex(mac(it.trim()), RegexOption.IGNORE_CASE) }, raw, run))
    }

    private fun r(id: String, en: String = id, ask: Boolean = false) = Reply(id, en, ask)
    private fun ok(b: Boolean, id: String, en: String = "Done.") = if (b) Reply(id, en) else izin()
    private fun izin() = Reply("Belum dapet izinnya bos. Buka app Jarvis, bagian Setelan, nyalain izin yang masih merah.", "I don't have that permission yet. Open the Jarvis app and check Settings.", ok = false)
    private fun offline() = Reply("Gak dapet datanya bos, cek internet lu.", "I couldn't get that. Check your internet.", ok = false)
    private fun p(vararg s: String) = s[Random.nextInt(s.size)]
    private fun isEn(s: String) = if (bahasa == "en") true else if (bahasa == "id") false else Teks.inggris(s)
    private fun kota() = dev.setting("kota").ifEmpty { "Denpasar" }
    private fun panggil() = dev.setting("nama")

    fun jamTxt(t: Long, en: Boolean = false): String { val x = Calendar.getInstance().apply { timeInMillis = t }; return String.format("%02d:%02d", x.get(Calendar.HOUR_OF_DAY), x.get(Calendar.MINUTE)) }
    fun hariTxt(t: Long, en: Boolean = false): String {
        val x = Calendar.getInstance().apply { timeInMillis = t }; val n = now()
        val a = (n.clone() as Calendar).also { Teks.nol(it) }; val b = (x.clone() as Calendar).also { Teks.nol(it) }
        val d = Math.round((b.timeInMillis - a.timeInMillis) / 86400000.0).toInt()
        return when (d) { 0 -> if (en) "today" else "hari ini"; 1 -> if (en) "tomorrow" else "besok"; 2 -> if (en) "in two days" else "lusa"
            in 3..6 -> if (en) Teks.HARI_EN[x.get(Calendar.DAY_OF_WEEK) - 1] else "hari " + Teks.HARI[x.get(Calendar.DAY_OF_WEEK) - 1]
            else -> if (en) Teks.BULAN_EN[x.get(Calendar.MONTH)] + " " + x.get(Calendar.DAY_OF_MONTH) else "${x.get(Calendar.DAY_OF_MONTH)} ${Teks.BULAN[x.get(Calendar.MONTH)]}" }
    }
    fun durTxt(s: Long, en: Boolean = false): String {
        val h = s / 3600; val m = s % 3600 / 60; val d = s % 60; val o = ArrayList<String>()
        if (h > 0) o.add("$h " + if (en) "hours" else "jam"); if (m > 0) o.add("$m " + if (en) "minutes" else "menit"); if (d > 0 || o.isEmpty()) o.add("$d " + if (en) "seconds" else "detik")
        return o.joinToString(" ")
    }

    /** Pintu masuk. ucapan boleh masih ada "hey jarvis"-nya. */
    fun jawab(ucapan: String): Pair<Reply, Boolean> {
        val bersih = Teks.stripWake(ucapan).ifBlank { ucapan }
        val en = isEn(bersih)
        val raw = Teks.light(bersih); val t = Teks.canon(bersih)
        tunggu?.let { f -> tunggu = null
            if (Regex("(batal|gak jadi|tidak jadi|cancel|never ?mind|udahan|stop)").matches(t)) { return selesai(r("Oke batal.", "Okay, cancelled."), en) }
            f(bersih)?.let { return selesai(it, en) } }
        rantai(bersih)?.let { return selesai(it, en) }
        for (cm in cmds) for (re in cm.re) {
            val s = if (cm.raw) raw else t
            val m = re.matchEntire(s) ?: continue
            return selesai(cm.run(M(t, raw, m.groupValues)), en)
        }
        return selesai(bebas(bersih, t, en), en)
    }
    fun cocok(ucapan: String): String? { val b = Teks.stripWake(ucapan); val raw = Teks.light(b); val t = Teks.canon(b); return cmds.firstOrNull { c -> c.re.any { it.matchEntire(if (c.raw) raw else t) != null } }?.id }
    private fun selesai(x: Reply, en: Boolean): Pair<Reply, Boolean> { if (!x.diam) terakhir = x; return x to en }

    /** Gak ada di daftar: hitungan, lalu AI, lalu Wikipedia. */
    private fun bebas(s: String, t: String, en: Boolean): Reply {
        Teks.hitung(t.replace(Regex("^(?:berapa(?: hasil(?:nya)?)?|hitung(?:in)?|what is|calculate|how much is)\\s+"), "").replace(Regex("\\s+(?:berapa|sama dengan(?: berapa)?|equals)$"), ""))?.let { return r("Hasilnya ${Teks.fmt(it)}.", "That's ${Teks.fmt(it)}.") }
        fakta(t)?.let { return r(it) }
        val (nid, yk) = dev.niat()?.tebak(Teks.light(s)) ?: ("none" to 0f)
        val nc = if (nid == "none" || yk < 0.5f) null else cmds.firstOrNull { it.id == nid }
        fun gas(): Reply { val x = nc!!.ex[0]; val c = Teks.canon(x); val rw = Teks.light(x); for (re in nc.re) re.matchEntire(if (nc.raw) rw else c)?.let { return nc.run(M(c, rw, it.groupValues)) }; return r("Gagal bos.", "That failed.") }
        if (nc != null && yk >= 0.75f) return gas()
        if (dev.adaAi()) return dev.agent(s, false)
        if (nc != null) { tunggu = { if (ya(it)) gas() else tanyaWeb(s, en) }; return Reply("Maksud lu ${nc.ex[0]}?", "Did you mean ${nc.ex.last()}?", ask = true) }
        return tanyaWeb(s, en)
    }

    /** "buka youtube terus ketik kucing terus tekan enter": dikerjain satu satu. */
    private fun rantai(s: String): Reply? {
        val p = Teks.light(s).split(Regex("\\s+(?:terus|trus|lalu|abis itu|habis itu|kemudian|and then|then)\\s+", RegexOption.IGNORE_CASE)).filter { it.isNotBlank() }
        if (p.size !in 2..6) return null
        val id = p.map { cocok(it) ?: return null }
        if (id.any { it in setOf("note.add", "claude.newask", "claude.ask", "remind.set", "mem.add", "stop", "app.uninstall") || it.endsWith(".clear") } || cocok(s) in setOf("claude.newask", "claude.ask", "note.add")) return null
        var x: Reply? = null
        for ((i, k) in p.withIndex()) { x = jawab(k).first; if (!x.ok || x.ask || tunggu != null) return x; if (i < p.size - 1) dev.jeda(if (id[i] == "app.open" || id[i].startsWith("claude")) 2600 else 900) }
        return Reply("Beres semua. " + x!!.id, "All done. " + x.en)
    }

    fun tanyaWeb(q: String, en: Boolean): Reply {
        if (dev.adaAi()) dev.ai(q, true)?.let { return r(it) }
        if (en) Web.ddg(q)?.let { return Reply(it, it, kartu = "DuckDuckGo") }
        Web.wiki(q, en)?.let { (ti, x) -> return Reply(x, x, kartu = "Wikipedia: $ti") }
        val dug = Web.ddg(q); if (dug != null) return Reply(dug, dug, kartu = "DuckDuckGo")
        tunggu = { if (ya(it)) { dev.intent("url", "https://www.google.com/search?q=" + Web.enc(q)); r("Nih gue bukain.", "Here you go.") } else null }
        return Reply("Gue belum nemu jawaban pasnya. Mau gue bukain Google?", "I couldn't find a solid answer. Want me to open Google?", ask = true, ok = false)
    }

    fun ya(s: String) = Regex("(?:iya+|ya+|yes|yep|yeah|yup|oke?|okay|ok|boleh|gas+(?:keun)?|lanjut|sip|siap|mau|sure|do it|betul|benar|bener|kirim|jadi|y)(?: .*)?").matches(Teks.light(s).lowercase())
    private fun yakin(id: String, en: String, f: () -> Reply): Reply { tunggu = { if (ya(it)) f() else r("Oke gak jadi.", "Okay, leaving it.") }; return Reply(id, en, ask = true) }

    private val FAKTA = listOf(
        "(?:kapan|tahun berapa|tanggal berapa).*indonesia.*merdeka|when did indonesia .*independence|kapan (?:hari )?kemerdekaan indonesia" to "Indonesia merdeka tanggal 17 Agustus 1945, diproklamasikan Soekarno dan Hatta di Jakarta.",
        "(?:siapa|sebutin) (?:yang )?(?:proklamator|memproklamasikan|baca(?:in)? proklamasi).*" to "Proklamatornya Soekarno sama Mohammad Hatta. Teksnya dibacain Soekarno.",
        "(?:berapa|ada berapa)(?: jumlah)? provinsi(?: di)?(?: indonesia)?|jumlah provinsi.*" to "Indonesia punya 38 provinsi.",
        "(?:gunung tertinggi|apa gunung tertinggi)(?: di)? (?:dunia|bumi)" to "Gunung tertinggi di dunia Everest, tingginya sekitar 8.849 meter.",
        "(?:gunung tertinggi|apa gunung tertinggi)(?: di)? indonesia" to "Yang paling tinggi di Indonesia Puncak Jaya di Papua, sekitar 4.884 meter.",
        "(?:gunung tertinggi|apa gunung tertinggi)(?: di)? bali" to "Gunung Agung, tingginya sekitar 3.031 meter.",
        "(?:berapa )?(?:kecepatan|cepat rambat) cahaya(?: berapa)?" to "Kecepatan cahaya sekitar 300.000 kilometer per detik.",
        "(?:berapa )?jarak (?:bumi ke bulan|bulan ke bumi|bulan)(?: berapa)?" to "Jarak bumi ke bulan rata-rata 384.400 kilometer.",
        "(?:berapa )?(?:nilai )?pi(?: berapa)?" to "Pi itu sekitar 3,14159.",
        "ada berapa planet.*|berapa (?:jumlah )?planet.*" to "Ada 8 planet: Merkurius, Venus, Bumi, Mars, Jupiter, Saturnus, Uranus, Neptunus.")
    private fun fakta(t: String) = FAKTA.firstOrNull { Regex(it.first).matches(t) }?.second

    init { Perintah.pasang(this); Perintah.urutin(cmds) }

    // dipakai Perintah.kt
    internal fun def(id: String, cat: String, ex: String, re: String, raw: Boolean = false, run: (M) -> Reply) = c(id, cat, ex, re, raw, run)
    internal fun say(id: String, en: String = id, ask: Boolean = false) = r(id, en, ask)
    internal fun bisa(b: Boolean, id: String, en: String = "Done.") = ok(b, id, en)
    internal fun takAdaIzin() = izin()
    internal fun putus() = offline()
    internal fun acak(vararg s: String) = p(*s)
    internal fun pasti(id: String, en: String, f: () -> Reply) = yakin(id, en, f)
    internal fun kotaku() = kota()
    internal fun namaku() = panggil()

    // ---------- stopwatch ----------
    internal fun swStart(): Reply { swMulai = now().timeInMillis; swStop = 0; return r("Stopwatch jalan.", "Stopwatch started.") }
    internal fun swNow() = if (swMulai == 0L) -1 else ((if (swStop > 0) swStop else now().timeInMillis) - swMulai) / 1000
    internal fun swEnd(): Long { if (swMulai > 0 && swStop == 0L) swStop = now().timeInMillis; return swNow() }
    internal fun swReset() { swMulai = 0; swStop = 0 }

    // ---------- alarm dkk ----------
    fun pasang(kind: String, at: Long, text: String, repeat: String = ""): JSONObject {
        val o = st.add("alarm", JSONObject().put("kind", kind).put("at", at).put("text", text).put("repeat", repeat).put("on", true)); dev.jadwalUlang(); return o
    }
    internal fun ulang(t: String): String {
        if (Regex("(tiap|setiap|every) (hari kerja|weekday)|(senin sampai jumat)").containsMatchIn(t)) return "weekday"
        if (Regex("(tiap|setiap|every) (akhir pekan|weekend)").containsMatchIn(t)) return "weekend"
        for (i in 0..6) if (Regex("(tiap|setiap|every) (hari )?(${Teks.HARI[i]}|${Teks.HARI_EN[i]})").containsMatchIn(t)) return "d${i + 1}"
        if (Regex("tiap hari|setiap hari|every ?day|daily|tiap (pagi|siang|sore|malam|jam)|setiap (pagi|siang|sore|malam|jam)|every (morning|night|evening)").containsMatchIn(t)) return "daily"
        return ""
    }
    internal fun ulangTxt(r: String) = when { r == "daily" -> " tiap hari"; r == "weekday" -> " tiap hari kerja"; r == "weekend" -> " tiap akhir pekan"; r.startsWith("d") -> " tiap " + Teks.HARI[r.drop(1).toInt() - 1]; else -> "" }
    internal fun zona(z: String): String { val c = Calendar.getInstance(TimeZone.getTimeZone(z)); c.timeInMillis = now().timeInMillis; return String.format(Locale.US, "%02d:%02d", c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE)) }

    /** Saran "aku harus ngapain" dari jadwal, tugas, dan jam sekarang. */
    fun saran(): String {
        val n = now(); val h = n.get(Calendar.HOUR_OF_DAY); val o = ArrayList<String>()
        val dekat = st.list("alarm").filter { it.optBoolean("on") && it.optString("kind") == "remind" && it.getLong("at") - n.timeInMillis in 0..12 * 3600_000L }.sortedBy { it.getLong("at") }
        if (dekat.isNotEmpty()) o.add("Jam ${jamTxt(dekat[0].getLong("at"))} lu ada ${dekat[0].getString("text")}, siap-siap.")
        val tg = st.list("todo").filter { !it.optBoolean("done") }.sortedByDescending { it.optBoolean("penting") }
        if (tg.isNotEmpty()) o.add("Mulai dari ${tg[0].getString("text")} dulu, itu ${if (tg[0].optBoolean("penting")) "lu tandain penting" else "paling lama nunggu"}" + (if (tg.size > 1) ", abis itu ${tg[1].getString("text")}." else "."))
        if (tg.isEmpty() && dekat.isEmpty()) o.add("Tugas lu kosong bos.")
        o.add(when (h) { in 0..3 -> "Tapi ini udah jam ${jamTxt(n.timeInMillis)}, mending tidur dulu."; in 4..8 -> "Masih pagi, sarapan sama minum air dulu."; in 9..11 -> "Jam segini otak lagi seger, kerjain yang paling susah sekarang."
            in 12..13 -> "Udah siang, makan dulu kalau belum."; in 14..17 -> "Sore gini enak buat beresin yang tanggung."; in 18..21 -> "Malem ini beresin satu hal aja, abis itu santai."; else -> "Udah malem, siapin buat besok terus istirahat." })
        return o.joinToString(" ")
    }
}
