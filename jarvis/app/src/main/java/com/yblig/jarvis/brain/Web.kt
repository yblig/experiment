package com.yblig.jarvis.brain

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Internet tanpa API key. Semua fungsi blocking, panggil dari thread belakang. */
object Web {
    fun enc(s: String): String = URLEncoder.encode(s, "UTF-8")
    fun get(u: String, ms: Int = 9000, ua: String = "JarvisTablet/1.0 (aplikasi pribadi Android)"): String? = try {
        val c = URL(u).openConnection() as HttpURLConnection
        c.connectTimeout = ms; c.readTimeout = ms; c.setRequestProperty("User-Agent", ua); c.setRequestProperty("Accept-Language", "id,en;q=0.7")
        if (c.responseCode in 200..299) c.inputStream.bufferedReader().use { it.readText() } else null
    } catch (e: Exception) { null }
    private fun obj(u: String) = get(u)?.let { try { JSONObject(it) } catch (e: Exception) { null } }

    private val STOP = setOf("kapan", "siapa", "apa", "berapa", "dimana", "di", "mana", "itu", "yang", "adalah", "bagaimana", "kenapa", "mengapa", "tentang", "sih", "the", "who", "what", "when", "where", "is", "was", "are", "were", "of", "how", "did", "do", "does", "dari", "ada", "a", "an", "in", "jelasin", "jelaskan", "arti", "cari", "cariin", "nama", "penemu", "tahun")

    /** Jawab pertanyaan pakai Wikipedia, dipilih kalimat yang paling nyambung. */
    fun wiki(q: String, en: Boolean): Pair<String, String>? {
        val l = if (en) "en" else "id"
        val o = obj("https://$l.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=4&gsrsearch=${enc(q)}&prop=extracts&exintro=1&explaintext=1&exlimit=4&format=json") ?: return null
        val ps = o.optJSONObject("query")?.optJSONObject("pages") ?: return null
        val pages = ps.keys().asSequence().map { ps.getJSONObject(it) }.filter { it.optString("extract").length > 40 }.sortedBy { it.optInt("index", 9) }.toList()
        if (pages.isEmpty()) return null
        return pilih(q, pages.map { it.getString("title") to it.getString("extract") })
    }

    fun pilih(q: String, pages: List<Pair<String, String>>): Pair<String, String>? {
        val t = Teks.canon(q)
        val w = t.split(" ").filter { it !in STOP && it.length > 2 }
        val kapan = Regex("\\b(kapan|when|tahun berapa|tanggal berapa|what year)\\b").containsMatchIn(t)
        val angka = Regex("\\b(berapa|how many|how much|how tall|how old)\\b").containsMatchIn(t)
        val SIN = mapOf("dibangun" to "didirikan|dibangun|pembangunan", "didirikan" to "didirikan|dibangun|berdiri", "lahir" to "lahir|kelahiran", "meninggal" to "meninggal|wafat|tewas|gugur", "ditemukan" to "ditemukan|penemuan|menemukan", "dibuat" to "dibuat|diciptakan|dikembangkan", "rilis" to "rilis|dirilis|diluncurkan", "born" to "born", "died" to "died|death", "built" to "built|constructed|construction", "founded" to "founded|established")
        val kerja = w.filter { x -> pages.none { it.first.contains(x, true) } }.let { l -> l.filter { it in SIN }.ifEmpty { l } }
        var best: Triple<Double, String, String>? = null
        pages.forEachIndexed { pi, (ti, ex) ->
            val ss = ex.replace(Regex("\\([^)]*\\)"), "").replace(Regex("\\s+"), " ").split(Regex("(?<=[a-z0-9)\"]{2}[.!?]) (?=[A-Z\"])"))
            ss.take(40).forEachIndexed { si, s ->
                var sc = w.count { s.contains(it, true) || (it.length > 5 && s.contains(it.take(5), true)) }.toDouble() / maxOf(1, w.size)
                sc += w.count { ti.contains(it, true) } * 0.35 / maxOf(1, w.size)
                sc -= pi * 0.12 + si * 0.012
                if (kapan && kerja.isNotEmpty()) sc += if (kerja.any { x -> Regex(SIN[x] ?: Regex.escape(x), RegexOption.IGNORE_CASE).containsMatchIn(s) }) 0.6 else -1.3
                if (kapan) sc += if (Regex("\\b\\d{1,2} [A-Z][a-z]+ \\d{4}|[A-Z][a-z]+ \\d{1,2}, \\d{4}").containsMatchIn(s)) 0.7 else if (Regex("\\b\\d{3,4}\\b").containsMatchIn(s)) 0.35 else 0.0
                if (angka && s.any { it.isDigit() }) sc += 0.4
                if (!kapan && !angka && si == 0) sc += 0.35
                val txt = if (!kapan && !angka && si == 0 && ss.size > 1 && s.length < 170) s + " " + ss[1] else s
                if (best == null || sc > best!!.first) best = Triple(sc, ti, txt)
            }
        }
        val b = best ?: return null
        if (b.first < 0.5) return null
        return b.second to b.third.trim().let { if (it.length > 420) it.take(417).substringBeforeLast(' ') + "..." else it }
    }

    fun ddg(q: String): String? {
        val o = obj("https://api.duckduckgo.com/?q=${enc(q)}&format=json&no_html=1&skip_disambig=1") ?: return null
        return o.optString("Answer").takeIf { it.length > 1 && !it.startsWith("{") } ?: o.optString("AbstractText").takeIf { it.length > 20 }
    }

    /** Cari koordinat tempat, sampai nama desa atau jalan (OpenStreetMap). */
    fun lokasi(q: String): Tempat? { val a = get("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${enc(q)}")?.let { try { JSONArray(it) } catch (e: Exception) { null } } ?: return null; val o = a.optJSONObject(0) ?: return null; return Tempat(o.optString("display_name"), o.optString("lat").toDoubleOrNull() ?: return null, o.optString("lon").toDoubleOrNull() ?: return null) }
    fun km(a: Double, b: Double, c: Double, d: Double): Double { val x = Math.toRadians(d - b) * Math.cos(Math.toRadians((a + c) / 2)); val y = Math.toRadians(c - a); return Math.sqrt(x * x + y * y) * 6371 }

    data class Tempat(val nama: String, val lat: Double, val lon: Double)
    fun geo(q: String): Tempat? {
        val r = obj("https://geocoding-api.open-meteo.com/v1/search?name=${enc(q)}&count=1&language=id")?.optJSONArray("results")?.optJSONObject(0) ?: return null
        return Tempat(r.getString("name"), r.getDouble("latitude"), r.getDouble("longitude"))
    }
    fun cuaca(kota: String): Pair<Tempat, JSONObject>? {
        val g = geo(kota) ?: return null
        val o = obj("https://api.open-meteo.com/v1/forecast?latitude=${g.lat}&longitude=${g.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7") ?: return null
        return g to o
    }
    fun wmo(c: Int, en: Boolean): String = when (c) {
        0 -> if (en) "clear" else "cerah"; 1, 2 -> if (en) "partly cloudy" else "cerah berawan"; 3 -> if (en) "cloudy" else "mendung"; 45, 48 -> if (en) "foggy" else "berkabut"
        in 51..57 -> if (en) "drizzle" else "gerimis"; 61, 80 -> if (en) "light rain" else "hujan ringan"; 63, 81 -> if (en) "rain" else "hujan"; 65, 82 -> if (en) "heavy rain" else "hujan deras"
        in 71..77, 85, 86 -> if (en) "snow" else "salju"; in 95..99 -> if (en) "thunderstorm" else "hujan petir"; else -> if (en) "unclear" else "gak jelas" }

    fun kurs(a: String, b: String): Double? { val r = obj("https://open.er-api.com/v6/latest/$a")?.optJSONObject("rates") ?: return null; return if (r.has(b)) r.getDouble(b) else null }
    fun berita(topik: String, en: Boolean): List<String> {
        val hl = if (en) "hl=en-US&gl=US&ceid=US:en" else "hl=id&gl=ID&ceid=ID:id"
        val x = get("https://news.google.com/rss" + (if (topik.isEmpty()) "?$hl" else "/search?q=${enc(topik)}&$hl")) ?: return emptyList()
        return Regex("<item>.*?<title>(.*?)</title>", RegexOption.DOT_MATCHES_ALL).findAll(x).map { it.groupValues[1].removePrefix("<![CDATA[").removeSuffix("]]>").replace("&amp;", "&").replace("&#39;", "'").replace("&quot;", "\"").replace("&apos;", "'").replace(Regex(" - [^-]+$"), "") }.take(4).toList()
    }
    fun gempa(): String? { val g = obj("https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json")?.optJSONObject("Infogempa")?.optJSONObject("gempa") ?: return null
        return "Gempa terakhir magnitudo ${g.optString("Magnitude")}, ${g.optString("Tanggal")} jam ${g.optString("Jam").take(5)}, ${g.optString("Wilayah")}. ${g.optString("Potensi")}. Sumbernya BMKG." }
    fun sholat(kota: String): JSONObject? = obj("https://api.aladhan.com/v1/timingsByCity?city=${enc(kota)}&country=Indonesia&method=20")?.optJSONObject("data")?.optJSONObject("timings")
    fun terjemah(s: String, dari: String, ke: String): String? = obj("https://api.mymemory.translated.net/get?q=${enc(s)}&langpair=$dari%7C$ke")?.optJSONObject("responseData")?.optString("translatedText")?.takeIf { it.isNotBlank() }
    fun kamus(w: String): String? { val a = get("https://api.dictionaryapi.dev/api/v2/entries/en/${enc(w).replace("+", "%20")}")?.let { try { JSONArray(it) } catch (e: Exception) { null } } ?: return null
        val m = a.getJSONObject(0).getJSONArray("meanings").getJSONObject(0); return m.getString("partOfSpeech") + ". " + m.getJSONArray("definitions").getJSONObject(0).getString("definition") }
    fun kripto(id: String): Double? = obj("https://api.coingecko.com/api/v3/simple/price?ids=$id&vs_currencies=idr")?.optJSONObject(id)?.optDouble("idr")?.takeIf { !it.isNaN() }
    fun libur(): Pair<String, String>? { val a = get("https://date.nager.at/api/v3/NextPublicHolidays/ID")?.let { try { JSONArray(it) } catch (e: Exception) { null } } ?: return null; val o = a.optJSONObject(0) ?: return null; return o.getString("localName") to o.getString("date") }
    fun jamDunia(q: String): String? { val r = obj("https://geocoding-api.open-meteo.com/v1/search?name=${enc(q)}&count=1&language=id")?.optJSONArray("results")?.optJSONObject(0) ?: return null; return r.optString("timezone") + "|" + r.optString("name") }

    /** Video live YouTube buat kamera di seluruh dunia: (videoId, judul). */
    fun kameraYoutube(tempat: String): List<Pair<String, String>> {
        val h = get("https://www.youtube.com/results?search_query=${enc("$tempat live cam cctv")}&sp=EgJAAQ%253D%253D", 12000, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36") ?: return emptyList()
        return parseYoutube(h)
    }
    fun parseYoutube(h: String): List<Pair<String, String>> {
        val out = LinkedHashMap<String, String>()
        for (m in Regex("\"videoRenderer\":\\{\"videoId\":\"([\\w-]{11})\".{0,3000}?\"title\":\\{\"runs\":\\[\\{\"text\":\"((?:[^\"\\\\]|\\\\.)*)\"", RegexOption.DOT_MATCHES_ALL).findAll(h)) {
            if (m.groupValues[1] !in out) out[m.groupValues[1]] = try { JSONArray("[\"" + m.groupValues[2] + "\"]").getString(0) } catch (e: Exception) { m.groupValues[2] }
            if (out.size >= 12) break
        }
        return out.toList()
    }
}
