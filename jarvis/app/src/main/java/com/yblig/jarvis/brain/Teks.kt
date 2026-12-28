package com.yblig.jarvis.brain

import java.text.Normalizer
import java.util.Calendar

/** Semua urusan teks: rapihin ucapan, angka, jam, tanggal, hitungan, kemiripan kata. Murni JVM biar bisa dites. */
object Teks {
    private val FILLER = "(?:dong|donk|deh|sih|ya|yah|yaa|nih|tuh|bro|bang|bos|boss|please|tolong|coba|jarvis|jarfis|jervis|eh|oke|ok|sir|min|gih|lah|kak|mas|twin)"
    private val WAKE = Regex("^\\s*(?:(?:hey|hei|hai|halo|hallo|hello|hi|oke|ok|okay|he|ey|oi|woi)[ ,.!]*)?(?:jarvis|jarfis|jervis|jarvi|jarwis|jarpis|javis|jarvish|jarviss|charvis|garvis|jafis|jarves)\\b[ ,.!?]*", RegexOption.IGNORE_CASE)

    fun stripWake(s: String): String {
        var t = s.trim()
        repeat(2) { t = WAKE.replaceFirst(t, "").trim() }
        return t
    }

    /** Huruf kecil, tanda baca dibuang, isi kata gak diubah (dipakai buat catatan dll). */
    fun light(s: String): String {
        var t = Normalizer.normalize(s, Normalizer.Form.NFD).replace(Regex("\\p{Mn}+"), "")
        t = t.replace('’', '\'').replace(Regex("(\\d)[.](\\d{3})(?!\\d)"), "$1$2")
        t = t.replace(Regex("(\\d)[.](\\d{2})(?=\\s*(?:pagi|siang|sore|malam|am|pm|$))", RegexOption.IGNORE_CASE), "$1:$2")
        t = t.replace(Regex("(?<!\\d)[.,]|[.,](?!\\d)|[?!;\"“”…]|:(?!\\d)"), " ")
        t = t.replace(Regex("\\s+"), " ").trim()
        return t
    }

    private val SLANG = mapOf(
        "gw" to "aku", "gue" to "aku", "gua" to "aku", "gwe" to "aku", "saya" to "aku", "lu" to "kamu", "lo" to "kamu", "elu" to "kamu", "elo" to "kamu", "kau" to "kamu", "anda" to "kamu",
        "gak" to "tidak", "ga" to "tidak", "nggak" to "tidak", "ngga" to "tidak", "enggak" to "tidak", "engga" to "tidak", "tak" to "tidak", "ndak" to "tidak", "kagak" to "tidak",
        "gimana" to "bagaimana", "gmn" to "bagaimana", "brp" to "berapa", "kpn" to "kapan", "skrg" to "sekarang", "sekarangan" to "sekarang", "tmn" to "teman",
        "udah" to "sudah", "udh" to "sudah", "dah" to "sudah", "aja" to "saja", "bikinin" to "bikin", "buatin" to "bikin", "buatkan" to "bikin", "bikinkan" to "bikin", "buat" to "bikin", "pengen" to "mau", "pingin" to "mau", "pengin" to "mau", "ingin" to "mau",
        "catetan" to "catatan", "catet" to "catat", "catetin" to "catat", "catatin" to "catat", "catatkan" to "catat",
        "klod" to "claude", "klaud" to "claude", "kloud" to "claude", "clod" to "claude", "claud" to "claude", "klot" to "claude", "cloude" to "claude", "klode" to "claude", "clawed" to "claude", "cloud" to "claude",
        "yutub" to "youtube", "yutup" to "youtube", "wa" to "whatsapp", "ig" to "instagram", "sisitivi" to "cctv", "sisitipi" to "cctv", "cisitivi" to "cctv", "cctvnya" to "cctv", "kamera cctv" to "cctv",
        "whats" to "what is", "what's" to "what is", "who's" to "who is", "how's" to "how is", "i'm" to "i am", "you're" to "you are", "don't" to "dont", "can't" to "cant", "it's" to "it is", "stopwatch" to "stopwatch", "stopwatc" to "stopwatch"
    )

    /** Bentuk standar buat dicocokin ke perintah: slang disamain, basa-basi dibuang, angka jadi digit. */
    fun canon(s: String): String {
        var t = " " + light(s).lowercase() + " "
        t = t.replace("c c t v", "cctv").replace("si si ti vi", "cctv").replace("cc tv", "cctv").replace("wi-fi", "wifi").replace("wi fi", "wifi")
        t = t.trim().split(" ").joinToString(" ") { SLANG[it] ?: it }
        t = angka(t)
        val re1 = Regex("^(?:$FILLER\\s+)+"); val re2 = Regex("(?:\\s+$FILLER)+$")
        val a = re2.replace(re1.replace(t, ""), "").trim()
        return if (a.isEmpty()) t.trim() else a
    }

    // ---------- angka ----------
    private val SAT = mapOf("nol" to 0L, "kosong" to 0L, "satu" to 1L, "dua" to 2L, "tiga" to 3L, "empat" to 4L, "lima" to 5L, "enam" to 6L, "tujuh" to 7L, "delapan" to 8L, "sembilan" to 9L)
    private val KHUSUS = mapOf("sepuluh" to 10L, "sebelas" to 11L, "seratus" to 100L)
    private val EN = mapOf("zero" to 0L, "one" to 1L, "two" to 2L, "three" to 3L, "four" to 4L, "five" to 5L, "six" to 6L, "seven" to 7L, "eight" to 8L, "nine" to 9L, "ten" to 10L, "eleven" to 11L, "twelve" to 12L, "thirteen" to 13L, "fourteen" to 14L, "fifteen" to 15L, "sixteen" to 16L, "seventeen" to 17L, "eighteen" to 18L, "nineteen" to 19L, "twenty" to 20L, "thirty" to 30L, "forty" to 40L, "fifty" to 50L, "sixty" to 60L, "seventy" to 70L, "eighty" to 80L, "ninety" to 90L)

    fun angka(t: String): String {
        val w = t.split(" ").filter { it.isNotEmpty() }
        val out = ArrayList<String>()
        var i = 0
        while (i < w.size) {
            val (n, used) = bacaAngka(w, i)
            if (used > 0) { out.add(n.toString()); i += used; continue }
            when (w[i]) {
                "sejam" -> { out.add("1"); out.add("jam") }
                "semenit" -> { out.add("1"); out.add("menit") }
                "sedetik" -> { out.add("1"); out.add("detik") }
                else -> out.add(w[i])
            }
            i++
        }
        return out.joinToString(" ")
    }

    private fun bacaAngka(w: List<String>, s: Int): Pair<Long, Int> {
        var i = s; var total = 0L; var cur = 0L; var got = false
        // cegah "7 30" (jam) digabung: digit asli cuma boleh diikuti pengali
        while (i < w.size) {
            val x = w[i]
            val d = x.toLongOrNull()
            val nx = w.getOrNull(i + 1)
            if (d != null) {
                if (got) break
                if (nx == "ribu" || nx == "juta" || nx == "ratus" || nx == "miliar" || nx == "thousand" || nx == "million" || nx == "hundred") { cur = d; got = true; i++; continue }
                break
            }
            if (x in SAT) {
                val v = SAT[x]!!
                when (nx) {
                    "belas" -> { cur += v + 10; i += 2 }
                    "puluh" -> { cur += v * 10; i += 2 }
                    "ratus" -> { cur += v * 100; i += 2 }
                    else -> { if (got && cur % 10 != 0L) break; if (got && cur == 0L && total == 0L) break; cur += v; i++ }
                }
                got = true; continue
            }
            if (x in KHUSUS) { if (got && cur % 100 != 0L) break; cur += KHUSUS[x]!!; got = true; i++; continue }
            if (x in EN) { val v = EN[x]!!; if (got && (cur % 10 != 0L || v >= 10 && cur % 100 != 0L)) break; cur += v; got = true; i++; continue }
            if (x == "seribu") { total += 1000; got = true; i++; continue }
            if (x == "sejuta") { total += 1000000; got = true; i++; continue }
            if (got && (x == "ratus" || x == "hundred")) { cur *= 100; i++; continue }
            if (got && (x == "ribu" || x == "thousand")) { total += cur * 1000; cur = 0; i++; continue }
            if (got && (x == "juta" || x == "million")) { total += cur * 1000000; cur = 0; i++; continue }
            if (got && (x == "miliar" || x == "milyar" || x == "billion")) { total += cur * 1000000000; cur = 0; i++; continue }
            break
        }
        // satu digit doang tanpa pengali = biarin apa adanya
        if (got && i - s == 1 && w[s].toLongOrNull() != null) return 0L to 0
        return if (got) (total + cur) to (i - s) else 0L to 0
    }

    // ---------- durasi & jam ----------
    /** Balikin detik, atau null. */
    fun durasi(t: String): Long? {
        var x = " $t ".replace(Regex("setengah (jam|menit|hour|minute)")) { if (it.groupValues[1] in listOf("jam", "hour")) "30 menit" else "30 detik" }
        x = x.replace("half an hour", "30 menit").replace("half hour", "30 menit").replace(Regex("\\ban? (hour|minute)"), "1 $1")
        var s = 0L; var ok = false
        for (m in Regex("(\\d+(?:[.,]\\d+)?) ?(jam|hours?|menit|minutes?|mins?|detik|seconds?|secs?|hari|days?)( setengah)?").findAll(x)) {
            val n = m.groupValues[1].replace(',', '.').toDouble()
            val mul = when { m.groupValues[2].startsWith("jam") || m.groupValues[2].startsWith("hour") -> 3600.0
                m.groupValues[2].startsWith("men") || m.groupValues[2].startsWith("min") -> 60.0
                m.groupValues[2].startsWith("hari") || m.groupValues[2].startsWith("day") -> 86400.0
                else -> 1.0 }
            s += (n * mul).toLong(); if (m.groupValues[3].isNotEmpty()) s += (mul / 2).toLong(); ok = true
        }
        return if (ok && s > 0) s else null
    }

    data class Jam(val h: Int, val m: Int, val pasti: Boolean)

    fun jam(t: String): Jam? {
        val per = "(?: ?(pagi|siang|sore|malam|malem|am|pm|a m|p m))?"
        var h = -1; var mm = 0; var p = ""
        Regex("(?:jam |pukul )?setengah (\\d{1,2})$per(?! ?(?:jam|menit|detik))").find(t)?.let { h = it.groupValues[1].toInt() - 1; if (h == 0) h = 12; mm = 30; p = it.groupValues[2] }
        if (h < 0) Regex("(?<!\\d)(\\d{1,2}):(\\d{2})$per").find(t)?.let { h = it.groupValues[1].toInt(); mm = it.groupValues[2].toInt(); p = it.groupValues[3] }
        if (h < 0) Regex("(?:jam|pukul|at|for) (\\d{1,2})(?: (lewat|lebih|kurang) (\\d{1,2}|seperempat)(?: menit)?| (\\d{2})(?! ?(?:menit|detik)))?$per(?! ?(?:jam|menit|detik|hours?|minutes?|seconds?|hari)\\b)").find(t)?.let {
            h = it.groupValues[1].toInt()
            if (it.groupValues[2].isNotEmpty()) { val x = if (it.groupValues[3] == "seperempat") 15 else it.groupValues[3].toInt(); if (it.groupValues[2] == "kurang") { h -= 1; if (h == 0) h = 12; mm = 60 - x } else mm = x }
            else if (it.groupValues[4].isNotEmpty()) mm = it.groupValues[4].toInt()
            p = it.groupValues[5]
        }
        if (h < 0) Regex("(?<!\\d)(\\d{1,2}) ?(pagi|siang|sore|malam|malem|am|pm|a m|p m)\\b").find(t)?.let { h = it.groupValues[1].toInt(); p = it.groupValues[2] }
        if (h !in 0..24 || mm !in 0..59) return null
        if (h == 24) h = 0
        if (p.isEmpty()) Regex("\\b(pagi|siang|sore|malam|malem)\\b").find(t)?.let { p = it.groupValues[1] }
        when (p.replace(" ", "")) {
            "pagi", "am" -> if (h == 12) h = 0
            "siang" -> if (h in 1..6) h += 12
            "sore", "pm" -> if (h in 1..11) h += 12
            "malam", "malem" -> if (h in 5..11) h += 12 else if (h == 12) h = 0
        }
        return Jam(h, mm, p.isNotEmpty() || h > 12 || h == 0)
    }

    val HARI = listOf("minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu")
    val HARI_EN = listOf("sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday")
    val BULAN = listOf("januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember")
    val BULAN_EN = listOf("january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december")

    /** Hari tujuan (jam 00:00) kalau disebut, relatif ke now. */
    fun tanggal(t: String, now: Calendar): Calendar? {
        fun hariKe(n: Int) = (now.clone() as Calendar).apply { nol(this); add(Calendar.DAY_OF_YEAR, n) }
        if (Regex("\\b(lusa|day after tomorrow)\\b").containsMatchIn(t)) return hariKe(2)
        if (Regex("\\b(besok|tomorrow)\\b").containsMatchIn(t)) return hariKe(1)
        if (Regex("\\b(hari ini|today|nanti malam|tonight|nanti)\\b").containsMatchIn(t)) return hariKe(0)
        Regex("(\\d+) (?:hari|days?) (?:lagi|from now)").find(t)?.let { return hariKe(it.groupValues[1].toInt()) }
        Regex("(?:tanggal |tgl )?(\\d{1,2}) (" + (BULAN + BULAN_EN).joinToString("|") + ")(?: (\\d{4}))?").find(t)?.let {
            val b = BULAN.indexOf(it.groupValues[2]).let { i -> if (i >= 0) i else BULAN_EN.indexOf(it.groupValues[2]) }
            val c = (now.clone() as Calendar); nol(c); c.set(Calendar.DAY_OF_MONTH, 1); c.set(Calendar.MONTH, b)
            if (it.groupValues[3].isNotEmpty()) c.set(Calendar.YEAR, it.groupValues[3].toInt())
            c.set(Calendar.DAY_OF_MONTH, it.groupValues[1].toInt().coerceIn(1, 31))
            if (it.groupValues[3].isEmpty() && c.before(hariKe(0))) c.add(Calendar.YEAR, 1)
            return c
        }
        for ((i, h) in HARI.withIndex()) if (Regex("\\b(?:hari )?$h\\b").containsMatchIn(t) && !(h == "minggu" && Regex("minggu (depan|ini|lalu)|\\d+ minggu").containsMatchIn(t)) || Regex("\\b${HARI_EN[i]}\\b").containsMatchIn(t)) {
            var d = (i + 1 - now.get(Calendar.DAY_OF_WEEK) + 7) % 7; if (d == 0) d = 7
            return hariKe(d)
        }
        if (Regex("minggu depan|next week").containsMatchIn(t)) return hariKe(7)
        return null
    }

    fun nol(c: Calendar) { c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0) }

    /** Gabungin tanggal + jam + durasi jadi waktu (millis). */
    fun waktu(t: String, now: Calendar): Long? {
        val lagi = Regex("\\blagi\\b|\\bdalam\\b|\\bin \\d|\\bfrom now\\b|\\bin an?\\b").containsMatchIn(t)
        if (lagi && !Regex("\\d+ hari lagi").containsMatchIn(t)) durasi(t)?.let { return now.timeInMillis + it * 1000 }
        val j = jam(t); val d = tanggal(t, now)
        if (j == null && d == null) return durasi(t)?.let { now.timeInMillis + it * 1000 }
        val c = d ?: (now.clone() as Calendar).also { nol(it) }
        if (j == null) { c.set(Calendar.HOUR_OF_DAY, 8); return if (c.timeInMillis > now.timeInMillis) c.timeInMillis else now.timeInMillis + 3600_000 }
        c.set(Calendar.HOUR_OF_DAY, j.h); c.set(Calendar.MINUTE, j.m)
        if (d == null || c.timeInMillis <= now.timeInMillis) {
            if (!j.pasti && j.h in 1..11 && c.timeInMillis <= now.timeInMillis) c.add(Calendar.HOUR_OF_DAY, 12)
            if (c.timeInMillis <= now.timeInMillis) { c.set(Calendar.HOUR_OF_DAY, j.h); c.add(Calendar.DAY_OF_YEAR, if (d == null) 1 else 7) }
        }
        return c.timeInMillis
    }

    /** Buang bagian waktu dari kalimat pengingat, sisain isinya. */
    fun buangWaktu(s: String): String {
        var t = " " + s + " "
        val ang = "(?:\\d+|se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|(?:dua|tiga|empat|lima) belas|(?:dua|tiga|empat|lima) puluh(?: \\w+)?|setengah|half an|an?|one|two|three|five|ten|fifteen|twenty|thirty)"
        val pola = listOf(
            "\\b(?:dalam |in )?$ang ?(?:jam|menit|detik|hari|hours?|minutes?|seconds?|days?)(?: setengah)?(?: lagi| from now)?\\b",
            "\\b(?:pada |tiap |setiap |at )?(?:jam|pukul|at) (?:setengah )?(?:$ang|dua belas)(?::\\d{2}| \\d{2}| (?:lewat|kurang|lebih) \\w+)?(?: menit)?(?: ?(?:pagi|siang|sore|malam|malem|am|pm))?\\b",
            "\\b\\d{1,2}:\\d{2}(?: ?(?:pagi|siang|sore|malam|am|pm))?\\b",
            "\\b(?:nanti malam|nanti sore|nanti siang|hari ini|besok(?: pagi| siang| sore| malam)?|lusa|tomorrow|tonight|today|minggu depan|next week|nanti)\\b",
            "\\b(?:on )?(?:hari )?(?:senin|selasa|rabu|kamis|jumat|sabtu|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\\b",
            "\\b(?:tanggal |tgl )?\\d{1,2} (?:" + (BULAN + BULAN_EN).joinToString("|") + ")(?: \\d{4})?\\b")
        for (p in pola) t = t.replace(Regex(p, RegexOption.IGNORE_CASE), " ")
        t = t.replace(Regex("\\s+"), " ").trim()
        t = t.replace(Regex("^(?:buat|untuk|to|about|kalau|supaya|biar|soal|that)\\s+", RegexOption.IGNORE_CASE), "")
        t = t.replace(Regex("\\s+(?:ya|dong|deh|bro|at|pada|jam)$", RegexOption.IGNORE_CASE), "")
        return t.trim()
    }

    // ---------- kalkulator ----------
    fun hitung(src: String): Double? {
        var t = " $src "
        t = t.replace(Regex("(\\d+(?:[.,]\\d+)?) ?(?:persen|percent|%) (?:dari|of|nya) (\\d+(?:[.,]\\d+)?)"), "($1/100*$2)")
        t = t.replace(Regex("(?:akar kuadrat|akar pangkat 2|akar|square root of|square root)(?: dari)? (\\d+(?:[.,]\\d+)?)"), "sqrt($1)")
        t = t.replace(Regex("(\\d+(?:[.,]\\d+)?) (?:kuadrat|squared)"), "($1^2)")
        t = t.replace(Regex("(\\d+(?:[.,]\\d+)?) ?(?:!|faktorial|factorial)"), "fact($1)")
        val r = listOf("di ?kali(?:kan)?|\\bkali\\b|\\btimes\\b|multiplied by|(?<=\\d) ?[x×] ?(?=\\d)" to "*", "di ?bagi(?:kan)?|\\bbagi\\b|divided by|\\bover\\b|÷|:" to "/", "di ?tambah(?:kan)?|\\btambah\\b|\\bplus\\b" to "+", "di ?kurang(?:i|kan)?|\\bkurang\\b|\\bminus\\b" to "-", "\\bpangkat\\b|to the power of" to "^", "\\bmod(?:ulo)?\\b|sisa bagi" to "%")
        for ((a, b) in r) t = t.replace(Regex(a), " $b ")
        t = t.replace(',', '.').replace(Regex("\\s+"), "")
        if (!Regex("^[\\d.+\\-*/^()%a-z]+$").matches(t) || Regex("[a-z]+").findAll(t).any { it.value != "sqrt" && it.value != "fact" }) return null
        if (!t.contains(Regex("[+\\-*/^%]|sqrt|fact"))) return null
        return try { P(t).run() } catch (e: Exception) { null }
    }

    private class P(val s: String) {
        var i = 0
        fun run(): Double? { val v = add(); return if (i == s.length && !v.isNaN() && !v.isInfinite()) v else null }
        fun add(): Double { var v = mul(); while (i < s.length && s[i] in "+-") { val o = s[i++]; val r = mul(); v = if (o == '+') v + r else v - r }; return v }
        fun mul(): Double { var v = pow(); while (i < s.length && s[i] in "*/%") { val o = s[i++]; val r = pow(); v = when (o) { '*' -> v * r; '/' -> v / r; else -> v % r } }; return v }
        fun pow(): Double { val v = un(); if (i < s.length && s[i] == '^') { i++; return Math.pow(v, pow()) }; return v }
        fun un(): Double {
            if (s[i] == '-') { i++; return -un() }
            if (s.startsWith("sqrt", i)) { i += 4; return Math.sqrt(un()) }
            if (s.startsWith("fact", i)) { i += 4; val n = un().toInt(); require(n in 0..170); var r = 1.0; for (k in 2..n) r *= k; return r }
            if (s[i] == '(') { i++; val v = add(); require(s[i] == ')'); i++; return v }
            val st = i; while (i < s.length && (s[i].isDigit() || s[i] == '.')) i++
            return s.substring(st, i).toDouble()
        }
    }

    fun fmt(d: Double): String {
        if (Math.abs(d) >= 1e15) return String.format(java.util.Locale.US, "%.4e", d)
        val r = Math.round(d * 10000) / 10000.0
        val s = if (r == Math.floor(r)) r.toLong().toString() else r.toString()
        val p = s.split("."); val neg = p[0].startsWith("-")
        val a = p[0].removePrefix("-").reversed().chunked(3).joinToString(".").reversed()
        return (if (neg) "-" else "") + a + if (p.size > 1) "," + p[1] else ""
    }

    // ---------- mirip ----------
    fun lev(a: String, b: String): Int {
        val d = IntArray(b.length + 1) { it }
        for (i in 1..a.length) { var pr = d[0]; d[0] = i
            for (j in 1..b.length) { val t = d[j]; d[j] = minOf(d[j] + 1, d[j - 1] + 1, pr + if (a[i - 1] == b[j - 1]) 0 else 1); pr = t } }
        return d[b.length]
    }

    private fun bunyi(s: String) = s.lowercase().replace(Regex("[^a-z0-9 ]"), " ").replace("ph", "f").replace("ck", "k").replace("oo", "u").replace("ee", "i").replace("ou", "u").replace('v', 'f').replace('c', 'k').replace('q', 'k').replace('z', 's').replace('y', 'i').replace("th", "t").replace("sh", "s").replace("kh", "k").replace("dj", "j").replace(Regex("(.)\\1"), "$1").replace(Regex("\\s+"), " ").trim()

    /** 0..1, tahan salah denger. */
    fun mirip(q: String, n: String): Double {
        val a = bunyi(q); val b = bunyi(n)
        if (a.isEmpty() || b.isEmpty()) return 0.0
        if (a == b) return 1.0
        val penuh = 1.0 - lev(a, b).toDouble() / maxOf(a.length, b.length)
        val bw = b.split(" ")
        val aw = a.split(" ").filter { it.isNotEmpty() }
        var sum = 0.0
        for (w in aw) sum += bw.maxOf { x -> if (x == w) 1.0 else { val s = 1.0 - lev(w, x).toDouble() / maxOf(w.length, x.length); if (s >= 0.6) s else 0.0 } } * w.length
        val kata = sum / aw.sumOf { it.length }
        val nempel = if (a.replace(" ", "") == b.replace(" ", "")) 0.99 else 0.0
        return maxOf(penuh, kata * 0.96 - 0.01 * Math.max(0, bw.size - aw.size).coerceAtMost(4), nempel)
    }

    fun <T> palingMirip(q: String, xs: List<T>, min: Double = 0.62, f: (T) -> String): T? =
        xs.map { it to mirip(q, f(it)) }.maxByOrNull { it.second }?.takeIf { it.second >= min }?.first

    private val KATA_EN = setOf("the", "what", "is", "are", "open", "new", "chat", "please", "how", "when", "who", "where", "turn", "on", "off", "set", "give", "me", "my", "to", "show", "tell", "a", "an", "of", "in", "you", "play", "close", "add", "note", "remind me", "time", "many", "much", "for", "can", "do", "it", "and", "search", "next", "previous", "another", "send", "go", "back", "scroll", "up", "down", "write", "ask", "read", "delete", "good", "morning", "night", "thank", "thanks", "joke", "from", "this", "today", "tomorrow", "take", "which", "why", "your", "name", "make", "find", "percent", "minutes", "seconds", "hour", "at", "am", "pm", "i", "should", "now")
    private val KATA_ID = setOf("buka", "bukain", "tutup", "berapa", "apa", "siapa", "kapan", "dimana", "di", "mana", "jam", "yang", "dan", "aku", "gw", "gue", "kamu", "lu", "nyalain", "matiin", "kasih", "catat", "tolong", "dong", "ke", "dari", "ini", "itu", "tidak", "gak", "bikin", "buat", "tambah", "hapus", "cari", "cariin", "besok", "sekarang", "hari", "pagi", "siang", "sore", "malam", "bisa", "mau", "putar", "puter", "ingetin", "ingatkan", "kenapa", "gimana", "bagaimana", "baru", "lagi", "liat", "lihat", "liatin", "kirim", "tulis", "layar", "kasihin", "dengan", "ya", "udah", "sudah", "pasang", "tanya", "lagu", "suara", "cuaca", "persen", "detik", "menit", "kecerahan", "layar", "tugas", "catatan", "pengingat", "terakhir")
    fun inggris(s: String): Boolean {
        val w = light(s).lowercase().split(" ")
        val e = w.count { it in KATA_EN }; val i = w.count { it in KATA_ID }
        return e > i && e > 0
    }

    // ---------- biar enak dibacain TTS ----------
    private val S0 = arrayOf("nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas")
    fun terbilang(n: Long): String = when {
        n < 0 -> "minus " + terbilang(-n)
        n < 12 -> S0[n.toInt()]
        n < 20 -> S0[(n - 10).toInt()] + " belas"
        n < 100 -> S0[(n / 10).toInt()] + " puluh" + sisa(n % 10)
        n < 200 -> "seratus" + sisa(n % 100)
        n < 1000 -> S0[(n / 100).toInt()] + " ratus" + sisa(n % 100)
        n < 2000 -> "seribu" + sisa(n % 1000)
        n < 1_000_000 -> terbilang(n / 1000) + " ribu" + sisa(n % 1000)
        n < 1_000_000_000 -> terbilang(n / 1_000_000) + " juta" + sisa(n % 1_000_000)
        n < 1_000_000_000_000 -> terbilang(n / 1_000_000_000) + " miliar" + sisa(n % 1_000_000_000)
        n < 1_000_000_000_000_000 -> terbilang(n / 1_000_000_000_000) + " triliun" + sisa(n % 1_000_000_000_000)
        else -> n.toString().map { S0[it - '0'] }.joinToString(" ")
    }
    private fun sisa(n: Long) = if (n == 0L) "" else " " + terbilang(n)

    fun ucap(s: String, en: Boolean): String {
        var t = s.replace(Regex("https?://\\S+"), if (en) "the link" else "linknya").replace(Regex("[*_#`>|]"), " ").replace(Regex("[[\\p{So}&&[^°]]\\p{Cs}\\uFE0F]"), "")
        t = t.replace("&", if (en) " and " else " dan ")
        if (!en) {
            t = t.replace(Regex("\\b(\\d{1,2})[:.](\\d{2})\\b(?!\\d)")) { val h = it.groupValues[1].toInt(); val m = it.groupValues[2].toInt(); if (h < 25 && m < 60) terbilang(h.toLong()) + if (m == 0) "" else " lewat " + terbilang(m.toLong()) else it.value }
            t = t.replace(Regex("Rp ?([\\d.]+)(?:,\\d+)?")) { terbilang(it.groupValues[1].replace(".", "").toLongOrNull() ?: 0) + " rupiah" }
            t = t.replace(Regex("US\\$ ?([\\d.,]+)"), "$1 dolar").replace("km/jam", "kilometer per jam").replace("°C", " derajat").replace("°", " derajat").replace("%", " persen").replace(Regex("(?<=\\d) ?km\\b"), " kilometer").replace(Regex("(?<=\\d) ?kg\\b"), " kilogram").replace(Regex("(?<=\\d) ?GB\\b"), " giga").replace(Regex("(?<=\\d) ?cm\\b"), " senti")
            t = t.replace(Regex("(?<![\\d.,])-(?=\\d)"), "minus ").replace(Regex("(?<=\\d) ?[–-] ?(?=\\d)"), " sampai ")
            t = t.replace(" × ", " kali ").replace(" ÷ ", " bagi ").replace(" = ", " sama dengan ").replace(" + ", " tambah ")
            t = t.replace(Regex("\\d{1,3}(?:\\.\\d{3})+(?!\\d)")) { it.value.replace(".", "") }
            t = t.replace(Regex("(\\d+)[,.](\\d+)")) { terbilang(it.groupValues[1].toLongOrNull() ?: 0) + " koma " + it.groupValues[2].take(4).map { c -> S0[c - '0'] }.joinToString(" ") }
            t = t.replace(Regex("\\bke-?(\\d+)")) { "ke" + terbilang(it.groupValues[1].toLongOrNull() ?: 0) }
            t = t.replace(Regex("\\d+")) { it.value.toLongOrNull()?.let { n -> if (it.value.length > 1 && it.value[0] == '0') it.value.map { c -> S0[c - '0'] }.joinToString(" ") else terbilang(n) } ?: it.value }
        } else t = t.replace("°C", " degrees").replace(Regex("(?<=\\d)\\.(?=\\d{3}(?!\\d))"), "").replace("%", " percent")
        return t.replace(Regex("\\s+"), " ").trim()
    }
}
