package com.yblig.jarvis

import android.util.Base64
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/** Panggilan ke Gemini API. Key-nya punya user sendiri, disimpen di tablet doang. */
object Gemini {
    val PINTER = listOf("gemini-3.5-flash", "gemini-3-flash-preview", "gemini-2.5-flash", "gemini-3.1-flash-lite")
    private val CEPAT = listOf("gemini-3.1-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-flash")
    private val CARI = listOf("gemini-2.5-flash", "gemini-2.5-flash-lite")
    @Volatile var galat = ""

    fun minta(models: List<String>, body: JSONObject, ms: Int = 30000): JSONObject? {
        val key = Setelan["geminiKey"].trim(); if (key.isEmpty()) return null
        for (m in models) try {
            val c = URL((if (BuildConfig.DEBUG && key == "UJI") "http://10.0.2.2:8099" else "https://generativelanguage.googleapis.com") + "/v1beta/models/$m:generateContent").openConnection() as HttpURLConnection
            c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 10000; c.readTimeout = ms
            c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("x-goog-api-key", key)
            c.outputStream.use { it.write(body.toString().toByteArray()) }
            if (c.responseCode in 200..299) { galat = ""; return JSONObject(c.inputStream.bufferedReader().use { it.readText() }) }
            val code = c.responseCode; val e = c.errorStream?.bufferedReader()?.use { it.readText() } ?: ""
            Log.w("Jarvis", "gemini $m $code ${e.take(200)}")
            galat = when (code) { 400, 401, 403 -> if (e.contains("API key", true) || code != 400) "key" else "minta"; 429 -> "limit"; else -> "server" }
            if (galat == "key") return null
        } catch (e: Exception) { Log.w("Jarvis", "gemini", e); galat = "internet" }
        return null
    }
    fun pesanGalat() = when (galat) { "key" -> "Key Gemini-nya salah atau gak aktif bos, cek di Setelan."; "limit" -> "Jatah gratis Gemini lagi abis, coba semenit lagi."; "internet" -> "Internetnya gak nyambung bos."; else -> "Gemini-nya lagi error, coba lagi bentar." }

    fun teks(r: JSONObject?): String? {
        val ps = r?.optJSONArray("candidates")?.optJSONObject(0)?.optJSONObject("content")?.optJSONArray("parts") ?: return null
        val s = StringBuilder(); for (i in 0 until ps.length()) { val p = ps.getJSONObject(i); if (!p.optBoolean("thought") && p.has("text")) s.append(p.getString("text")) }
        return s.toString().replace(Regex("\\[\\d+(?:, ?\\d+)*]"), "").replace(Regex("[*#`]"), "").trim().ifEmpty { null }
    }
    private fun isi(vararg p: JSONObject) = JSONObject().put("contents", JSONArray().put(JSONObject().put("role", "user").put("parts", JSONArray(p.toList()))))

    fun tanya(q: String, cari: Boolean): String? {
        val b = isi(JSONObject().put("text", q))
        if (cari) { b.put("tools", JSONArray().put(JSONObject().put("google_search", JSONObject())))
            b.put("systemInstruction", JSONObject().put("parts", JSONArray().put(JSONObject().put("text", GAYA)))) }
        return teks(minta(if (cari) CARI else CEPAT, b)) ?: if (cari) null else teks(minta(PINTER, b))
    }

    /** PCM 16k float jadi teks. */
    fun transkrip(a: FloatArray): String? {
        val n = a.size * 2; val o = java.nio.ByteBuffer.allocate(44 + n).order(java.nio.ByteOrder.LITTLE_ENDIAN)
        o.put("RIFF".toByteArray()).putInt(36 + n).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(1).putInt(16000).putInt(32000).putShort(2).putShort(16).put("data".toByteArray()).putInt(n)
        for (x in a) o.putShort((x.coerceIn(-1f, 1f) * 32767).toInt().toShort())
        val b = isi(JSONObject().put("text", "Transkrip ucapan ini apa adanya, bahasa Indonesia santai atau Inggris. Sering nyebut: Jarvis, Claude, CCTV, YouTube, Roblox. Balas teksnya doang. Kalau gak ada ucapan, balas kosong."),
            JSONObject().put("inlineData", JSONObject().put("mimeType", "audio/wav").put("data", Base64.encodeToString(o.array(), Base64.NO_WRAP))))
        return teks(minta(CEPAT, b, 15000))?.trim('"', ' ')
    }
    const val GAYA = "Kamu Jarvis, asisten suara di tablet Android. Jawaban dibacain keras, jadi singkat: 1 sampai 3 kalimat, tanpa markdown, tanpa daftar, tanpa link. Ikutin bahasa user. Kalau Indonesia pakai gaya santai gue/lu. Jujur kalau gak tau."
}
