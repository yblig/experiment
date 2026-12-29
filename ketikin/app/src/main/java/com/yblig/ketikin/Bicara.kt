package com.yblig.ketikin

import android.Manifest
import android.content.*
import android.content.pm.PackageManager
import android.media.*
import android.os.*
import android.speech.*
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import androidx.core.content.FileProvider
import java.io.File
import java.io.RandomAccessFile
import java.util.Locale
import kotlin.concurrent.thread

/** Teks jadi suara: diputer langsung, atau disimpen jadi M4A buat dikirim ke WhatsApp. */
class Bacain(val c: Context, val status: (String) -> Unit) {
    private var siap = false; private var nunggu: (() -> Unit)? = null
    private val utama = Handler(Looper.getMainLooper()); private val akhir = HashMap<String, (Boolean) -> Unit>()
    var lagiBunyi = false; private set
    private val tts: TextToSpeech = TextToSpeech(c.applicationContext) { s -> utama.post { if (s == TextToSpeech.SUCCESS) { siap = true; pasang(); nunggu?.invoke() } else status("Mesin suara di HP ini belum ada. Pasang Speech Services by Google dulu."); nunggu = null } }

    private fun pasang() { tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
        override fun onStart(id: String?) {}
        override fun onDone(id: String?) { utama.post { akhir.remove(id)?.invoke(true) } }
        @Deprecated("") override fun onError(id: String?) { utama.post { akhir.remove(id)?.invoke(false) } }
        override fun onError(id: String?, code: Int) { utama.post { akhir.remove(id)?.invoke(false) } }
        override fun onStop(id: String?, interrupted: Boolean) { utama.post { akhir.remove(id)?.invoke(true) } }
    }) }

    fun kalauSiap(f: () -> Unit) { if (siap) f() else nunggu = f }
    fun suara(): List<Voice> = if (!siap) emptyList() else runCatching { tts.voices.filter { it.locale.language == Locale.forLanguageTag(Setelan.bacaBahasa).language && !it.features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) }.sortedByDescending { it.quality } }.getOrDefault(emptyList())

    private fun atur(): Boolean {
        val r = tts.setLanguage(Locale.forLanguageTag(Setelan.bacaBahasa))
        if (r < TextToSpeech.LANG_AVAILABLE) { status("Suara ${Locale.forLanguageTag(Setelan.bacaBahasa).getDisplayLanguage(Locale.forLanguageTag("id"))} belum keunduh di setelan text to speech HP kamu."); return false }
        suara().find { it.name == Setelan.bacaSuara }?.let { tts.voice = it }
        tts.setSpeechRate(Setelan.bacaLaju); tts.setPitch(Setelan.bacaNada); return true
    }

    fun putar(teks: String, selesai: () -> Unit) = kalauSiap {
        if (teks.isBlank()) { status("Belum ada teksnya. Ketik dulu di kolom chat."); return@kalauSiap }
        if (!atur()) return@kalauSiap
        val id = "p" + System.nanoTime(); lagiBunyi = true; akhir[id] = { lagiBunyi = false; selesai() }
        tts.speak(teks.take(TextToSpeech.getMaxSpeechInputLength() - 1), TextToSpeech.QUEUE_FLUSH, null, id)
    }
    fun stop() { if (siap) tts.stop(); lagiBunyi = false }

    fun jadiFile(teks: String, hasil: (File?) -> Unit) = kalauSiap {
        if (teks.isBlank()) { status("Belum ada teksnya. Ketik dulu di kolom chat."); return@kalauSiap }
        if (!atur()) return@kalauSiap
        val map = File(c.cacheDir, "suara").apply { mkdirs(); listFiles()?.filter { System.currentTimeMillis() - it.lastModified() > 3600_000 }?.forEach { it.delete() } }
        val w = File(map, "mentah.wav"); val id = "f" + System.nanoTime(); status("Lagi bikin file suaranya")
        akhir[id] = { ok -> if (!ok) { status("Gagal bikin file suara. Coba lagi."); hasil(null) } else thread {
            val m = File(map, "suara-ketikin-${System.currentTimeMillis() / 1000}.m4a"); val f = runCatching { keM4a(w, m); m }.getOrNull(); utama.post { status(if (f == null) "Gagal bikin file suara. Coba lagi." else ""); hasil(f) } } }
        if (tts.synthesizeToFile(teks.take(TextToSpeech.getMaxSpeechInputLength() - 1), Bundle(), w, id) != TextToSpeech.SUCCESS) { akhir.remove(id); status("Gagal bikin file suara. Coba lagi."); hasil(null) }
    }

    /** ke = nama paket WhatsApp, atau null buat menu bagikan biasa. */
    fun kirim(f: File, ke: String?) {
        val u = FileProvider.getUriForFile(c, "com.yblig.ketikin.berkas", f)
        val i = Intent(Intent.ACTION_SEND).setType("audio/mp4").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).apply { clipData = ClipData.newRawUri("", u) }
        val j = if (ke != null) i.setPackage(ke) else Intent.createChooser(i, "Kirim suara")
        runCatching { c.startActivity(j.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)) }.onFailure { status("Gak bisa kebuka. Coba tombol Bagikan.") }
    }
    fun tutup() { stop(); tts.shutdown() }

    companion object {
        fun wa(c: Context) = listOf("com.whatsapp", "com.whatsapp.w4b").firstOrNull { runCatching { c.packageManager.getPackageInfo(it, 0) }.isSuccess }

        fun keM4a(w: File, m: File) {
            RandomAccessFile(w, "r").use { f ->
                val kepala = ByteArray(12); f.readFully(kepala); require(String(kepala, 0, 4) == "RIFF")
                fun i2() = f.read() or (f.read() shl 8)
                fun i4() = i2() or (i2() shl 16)
                var kanal = 1; var sr = 24000; var sisa = 0L
                while (true) { val n = ByteArray(4); f.readFully(n); val p = i4(); if (String(n) == "fmt ") { i2(); kanal = i2(); sr = i4(); f.skipBytes(p - 8) } else if (String(n) == "data") { sisa = f.length() - f.filePointer; if (p in 1..sisa.toInt()) sisa = p.toLong(); break } else f.skipBytes(p + (p and 1)) }
                val fm = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, sr, kanal).apply { setInteger(MediaFormat.KEY_BIT_RATE, 64000); setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC) }
                val k = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC); val x = MediaMuxer(m.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
                try {
                    k.configure(fm, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); k.start()
                    var jalur = -1; var bingkai = 0L; var habis = false; val info = MediaCodec.BufferInfo()
                    while (true) {
                        if (!habis) { val i = k.dequeueInputBuffer(10000); if (i >= 0) { val b = k.getInputBuffer(i)!!; val a = ByteArray(minOf(b.capacity().toLong(), sisa, 8192L).toInt() / (2 * kanal) * 2 * kanal)
                            val t = bingkai * 1_000_000L / sr
                            if (a.isEmpty()) { k.queueInputBuffer(i, 0, 0, t, MediaCodec.BUFFER_FLAG_END_OF_STREAM); habis = true } else { f.readFully(a); b.clear(); b.put(a); k.queueInputBuffer(i, 0, a.size, t, 0); sisa -= a.size; bingkai += a.size / (2 * kanal) } } }
                        val o = k.dequeueOutputBuffer(info, 10000)
                        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { jalur = x.addTrack(k.outputFormat); x.start() }
                        else if (o >= 0) { if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) x.writeSampleData(jalur, k.getOutputBuffer(o)!!, info); k.releaseOutputBuffer(o, false); if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break }
                    }
                    x.stop()
                } finally { runCatching { k.stop() }; k.release(); runCatching { x.release() } }
            }
        }
    }
}

/** Suara jadi teks. Nyambung terus sampe dimatiin. */
class Dikte(val c: Context, val sementara: (String) -> Unit, val jadi: (String) -> Unit, val keras: (Float) -> Unit, val status: (String) -> Unit) : RecognitionListener {
    var jalan = false; private set
    private var r: SpeechRecognizer? = null; private val h = Handler(Looper.getMainLooper()); private var gagal = 0
    private val am = c.getSystemService(AudioManager::class.java); private var bisu = false

    fun mulai() {
        if (c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { status("Izin mik belum nyala. Aku bukain Ketikin, tinggal pencet izinin."); c.startActivity(Intent(c, MainActivity::class.java).putExtra("izinMik", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return }
        if (!SpeechRecognizer.isRecognitionAvailable(c)) { status("HP ini belum punya pengenal suara. Pasang aplikasi Google dulu."); return }
        jalan = true; gagal = 0; r = SpeechRecognizer.createSpeechRecognizer(c).also { it.setRecognitionListener(this) }; dengar()
    }
    private fun dengar() {
        if (!jalan) return
        senyap(true); h.postDelayed({ senyap(false) }, 900)   // biar gak ada bunyi "teneng" dari Google
        status("Ngomong aja")
        r?.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, Setelan.dikte)
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, c.packageName))
    }
    private fun senyap(ya: Boolean) { if (ya == bisu) return; bisu = ya; runCatching { am.adjustStreamVolume(AudioManager.STREAM_MUSIC, if (ya) AudioManager.ADJUST_MUTE else AudioManager.ADJUST_UNMUTE, 0) } }
    fun berhenti() { jalan = false; h.removeCallbacksAndMessages(null); r?.let { runCatching { it.cancel(); it.destroy() } }; r = null; senyap(false) }

    private fun isi(b: Bundle?) = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
    override fun onPartialResults(b: Bundle?) { val s = isi(b); if (jalan && s.isNotEmpty()) sementara(s) }
    override fun onResults(b: Bundle?) { if (!jalan) return; gagal = 0; jadi(isi(b)); h.postDelayed({ dengar() }, 60) }
    override fun onError(e: Int) {
        if (!jalan) return
        val diam = e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
        if (!diam) gagal++
        if (gagal >= 3 || e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) { berhenti(); status(when (e) { SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT, SpeechRecognizer.ERROR_SERVER -> "Internetnya putus. Pencet mik buat coba lagi."; SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Aplikasi Google belum dikasih izin mik."; 12, 13 -> "Bahasa itu belum didukung di HP ini."; else -> "Miknya gak kebaca (kode $e). Pencet mik buat coba lagi." }) }
        else h.postDelayed({ dengar() }, if (diam) 80 else 500)
    }
    override fun onRmsChanged(v: Float) = keras(v)
    override fun onReadyForSpeech(p: Bundle?) {}; override fun onBeginningOfSpeech() {}; override fun onBufferReceived(b: ByteArray?) {}; override fun onEndOfSpeech() {}; override fun onEvent(t: Int, p: Bundle?) {}
}
