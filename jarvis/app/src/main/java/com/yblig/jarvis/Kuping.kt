package com.yblig.jarvis

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Log
import com.k2fsa.sherpa.onnx.*
import com.yblig.jarvis.brain.Teks
import java.io.File
import java.io.OutputStream
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit
import kotlin.math.sqrt

/**
 * Kuping Jarvis. Mikrofon dipegang sendiri: nunggu "hey jarvis" full offline,
 * abis itu ucapannya dialirin ke pengenal suara. Karena mic-nya punya kita, gak ada bunyi teneng.
 */
class Kuping(private val cb: Cb) {
    interface Cb { fun bangun(); fun sebagian(t: String); fun hasil(t: String?, adaSuara: Boolean); fun level(v: Float); fun rusak(p: String) }
    enum class St { MATI, NUNGGU, NANGKEP, GOOGLE }

    @Volatile var st = St.MATI; private set
    @Volatile private var jalan = false
    @Volatile private var minta: Boolean? = null   // true = dikte panjang
    @Volatile private var batal = false
    @Volatile private var muatUlang = false
    @Volatile var latih: ((FloatArray) -> Unit)? = null
    @Volatile var abaikan = false                  // Jarvis lagi nyebut namanya sendiri
    @Volatile var rekaman: OutputStream? = null
    private var thr: Thread? = null
    private val ui = Handler(Looper.getMainLooper())
    private val ctx get() = Setelan.ctx
    private val sr = 16000
    private val pra = ArrayDeque<FloatArray>()

    fun mulai() { if (thr?.isAlive == true) return; jalan = true; thr = Thread({ putar() }, "kuping").also { it.priority = Thread.MAX_PRIORITY; it.start() } }
    fun berhenti() { jalan = false; batal = true; thr = null }
    fun dengar(dikte: Boolean = false) { batal = false; minta = dikte }
    fun batalin() { batal = true; minta = null }
    fun segarkan() { muatUlang = true }

    companion object {
        fun modelKws() = OnlineModelConfig(transducer = OnlineTransducerModelConfig("models/kws-encoder.onnx", "models/kws-decoder.onnx", "models/kws-joiner.onnx"), tokens = "models/kws-tokens.txt", numThreads = 1, modelType = "zipformer2")
        val whisperDir get() = File(Setelan.ctx.filesDir, "whisper")
        fun whisperAda() = File(whisperDir, "decoder.onnx").exists() && File(whisperDir, "encoder.onnx").exists() && File(whisperDir, "tokens.txt").exists()
        fun googleAda() = SpeechRecognizer.isRecognitionAvailable(Setelan.ctx)
    }

    /** Mic beneran, atau file PCM pas dites di emulator. */
    private class Mic(val r: AudioRecord?, val f: java.io.InputStream?) {
        fun read(b: ShortArray, o: Int, n: Int): Int { if (r != null) return r.read(b, o, n); Thread.sleep(n / 16L); for (i in 0 until n) { val a = f!!.read(); val z = f.read(); b[o + i] = if (z < 0) (Math.random() * 20).toInt().toShort() else ((z shl 8) or a).toShort() }; return n }
        fun stop() { r?.stop() }
        fun release() { r?.release(); f?.close() }
    }
    private fun bukaMic(): Mic? { if (BuildConfig.DEBUG) { val f = File(ctx.filesDir, "uji.pcm"); if (f.exists()) { val g = File(ctx.filesDir, "uji.jalan"); f.renameTo(g); return Mic(null, g.inputStream().buffered()) } }; return bukaAsli()?.let { Mic(it, null) } }

    @SuppressLint("MissingPermission")
    private fun bukaAsli(): AudioRecord? {
        if (ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return null
        val n = maxOf(AudioRecord.getMinBufferSize(sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT), sr)
        for (src in intArrayOf(MediaRecorder.AudioSource.VOICE_RECOGNITION, MediaRecorder.AudioSource.MIC)) try {
            val r = AudioRecord(src, sr, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, n * 2)
            if (r.state == AudioRecord.STATE_INITIALIZED) { r.startRecording(); if (r.recordingState == AudioRecord.RECORDSTATE_RECORDING) return r }
            r.release()
        } catch (e: Exception) { Log.w("Jarvis", "mic", e) }
        return null
    }

    private fun putar() {
        var kws: KeywordSpotter? = null; var s: OnlineStream? = null; var vad: Vad? = null; var mic: Mic? = null
        fun muat() {
            s?.release(); kws?.release()
            kws = KeywordSpotter(ctx.assets, KeywordSpotterConfig(modelConfig = modelKws(), keywordsFile = "kws/${Setelan["peka"]}.txt", maxActivePaths = 4, numTrailingBlanks = 1))
            s = kws!!.createStream(Setelan["kataku"])
        }
        try {
            muat()
            vad = Vad(ctx.assets, VadModelConfig(SileroVadModelConfig("models/silero_vad.onnx", 0.45f, 0.25f, 0.15f, 512, 60f), sampleRate = sr))
            val buf = ShortArray(1600); var gagal = 0
            while (jalan) {
                if (muatUlang) { muatUlang = false; muat() }
                if (mic == null) { mic = bukaMic(); if (mic == null) { if (gagal++ == 3) cb.rusak("Mic-nya gak kebuka. Cek izin mikrofon, atau ada app lain yang lagi make."); Thread.sleep(1500); continue }; gagal = 0 }
                st = St.NUNGGU
                minta?.let { d -> minta = null
                    if (pakaiMicGoogle()) { mic!!.stop(); mic!!.release(); mic = null; dengarGoogle(d) } else tangkep(mic!!, vad, d, false)
                    s!!.let { kws!!.reset(it) }; pra.clear() }
                val n = mic?.read(buf, 0, buf.size) ?: continue
                if (n <= 0) { mic?.release(); mic = null; Thread.sleep(300); continue }
                val f = FloatArray(n) { buf[it] / 32768f }
                rekaman?.let { try { it.write(bytes(buf, n)) } catch (e: Exception) { } }
                pra.addLast(f); while (pra.size > 7) pra.removeFirst()
                s!!.acceptWaveform(f, sr)
                var kena = false
                while (kws!!.isReady(s!!)) { kws!!.decode(s!!); if (kws!!.getResult(s!!).keyword.isNotEmpty()) { kena = true; kws!!.reset(s!!) } }
                if (kena) Log.i("Jarvis", "kepanggil abaikan=$abaikan")
                if (kena && !abaikan) { batal = false; cb.bangun()
                    if (pakaiMicGoogle()) { mic!!.stop(); mic!!.release(); mic = null; dengarGoogle(false) } else tangkep(mic!!, vad, false, true)
                    kws!!.reset(s!!); pra.clear() }
            }
        } catch (e: Throwable) { Log.e("Jarvis", "kuping", e); cb.rusak("Kuping gue error: ${e.message}") }
        finally { try { mic?.stop() } catch (e: Exception) { }; mic?.release(); s?.release(); kws?.release(); vad?.release(); st = St.MATI }
    }

    private fun bytes(b: ShortArray, n: Int): ByteArray { val o = ByteArray(n * 2); for (i in 0 until n) { o[i * 2] = b[i].toInt().toByte(); o[i * 2 + 1] = (b[i].toInt() shr 8).toByte() }; return o }

    private fun bolehPipa() = Build.VERSION.SDK_INT >= 33 && Setelan["stt"] in listOf("auto", "google") && googleAda() && Setelan.intRaw("pipaGagal") < 3
    /** Cuma kalau gak ada jalan lain: kasih mic ke Google langsung (bunyinya kita mute). */
    private fun pakaiMicGoogle(): Boolean {
        if (latih != null) return false
        val m = Setelan["stt"]
        if (m == "whisper" && whisperAda() || m == "gemini" && Setelan["geminiKey"].isNotEmpty()) return false
        if (bolehPipa()) return false
        if (m == "auto" && (whisperAda() || Setelan["geminiKey"].isNotEmpty())) return false
        return googleAda()
    }

    private fun tangkep(mic: Mic, vad: Vad, dikte: Boolean, abisBangun: Boolean) {
        st = St.NANGKEP; vad.reset(); vad.clear()
        val semua = ArrayList<FloatArray>(); val buf = ShortArray(512)
        val pipa = if (latih == null && bolehPipa()) Pipa(dikte) else null
        fun masuk(f: FloatArray) { semua.add(f); pipa?.tulis(f) }
        if (abisBangun) pra.takeLast(3).forEach { masuk(it) }   // 0,3 detik terakhir biar kata pertama gak kepotong
        val diam = if (dikte) 1.9 else 0.95; val maks = if (dikte) 90.0 else 20.0; val tunggu = if (abisBangun) 5.0 else 7.0
        var t = 0.0; var akhir = -1.0; var ada = false; var beruntun = 0
        while (jalan && !batal) {
            val n = mic.read(buf, 0, 512); if (n <= 0) break
            val f = FloatArray(n) { buf[it] / 32768f }; masuk(f); t += n / 16000.0
            var e = 0f; for (x in f) e += x * x; cb.level(sqrt(e / n))
            vad.acceptWaveform(f); while (!vad.empty()) vad.pop()
            if (vad.isSpeechDetected()) { beruntun++; if (beruntun > 3 && (!abisBangun || t > 0.35)) ada = true; akhir = t } else beruntun = 0
            if (ada && t - akhir > diam || !ada && t > tunggu || t > maks) break
        }
        vad.reset()
        if (batal || !jalan) { pipa?.tutup(true); return }
        val audio = FloatArray(semua.sumOf { it.size }).also { o -> var i = 0; for (x in semua) { x.copyInto(o, i); i += x.size } }
        latih?.let { latih = null; it(audio); return }
        if (!ada) { val x = pipa?.tutup(false, 900); cb.hasil(x?.takeIf { it.isNotBlank() && Teks.stripWake(it).isNotBlank() }, false); return }
        var r = pipa?.tutup(false)
        if (pipa != null) Setelan.setInt("pipaGagal", if (r.isNullOrBlank()) Setelan.intRaw("pipaGagal") + 1 else 0)
        if (BuildConfig.DEBUG) Log.i("Jarvis", "PIPA google=${pipa != null} hasil=$r")
        if (r.isNullOrBlank()) r = lain(audio)
        cb.hasil(r, true)
    }

    private fun lain(a: FloatArray): String? {
        val g = Setelan["geminiKey"].isNotEmpty(); val w = whisperAda()
        val urut = if (Setelan["stt"] == "whisper") listOf("w", "g") else listOf("g", "w")
        for (x in urut) { val r = if (x == "g" && g && Setelan["stt"] != "whisper") Gemini.transkrip(a) else if (x == "w" && w) whisper(a) else null; if (!r.isNullOrBlank()) return r }
        return null
    }

    private var wr: OfflineRecognizer? = null; private var wb = ""
    private fun whisper(a: FloatArray): String? = try {
        val b = when (Setelan["denger"]) { "id-ID" -> "id"; "en-US" -> "en"; else -> "" }
        if (wr == null || wb != b) { wr?.release(); val d = whisperDir.path; wb = b; wr = OfflineRecognizer(null, OfflineRecognizerConfig(modelConfig = OfflineModelConfig(whisper = OfflineWhisperModelConfig("$d/encoder.onnx", "$d/decoder.onnx", b), tokens = "$d/tokens.txt", numThreads = maxOf(2, Runtime.getRuntime().availableProcessors() / 2), modelType = "whisper"))) }
        val s = wr!!.createStream(); s.acceptWaveform(a, sr); wr!!.decode(s); val t = wr!!.getResult(s).text; s.release(); t.trim()
    } catch (e: Throwable) { Log.e("Jarvis", "whisper", e); null }

    private fun niat(dikte: Boolean) = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        val l = Setelan["denger"].let { if (it == "campur") "id-ID" else it }
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, l); putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true); putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, ctx.packageName)
        if (Build.VERSION.SDK_INT >= 34 && Setelan["denger"] == "campur") {
            putExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_SWITCH, RecognizerIntent.LANGUAGE_SWITCH_BALANCED)
            putStringArrayListExtra(RecognizerIntent.EXTRA_LANGUAGE_SWITCH_ALLOWED_LANGUAGES, arrayListOf("id-ID", "en-US")) }
        if (Build.VERSION.SDK_INT >= 33) putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, arrayListOf("Jarvis", "Claude", "CCTV", "open a new chat"))
        if (dikte) { putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2200); putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2200) }
    }

    private open inner class Dengar(val f: CompletableFuture<String?>) : RecognitionListener {
        var parsial = ""
        override fun onReadyForSpeech(p: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(v: Float) { if (st == St.GOOGLE) cb.level((v.coerceIn(0f, 10f)) / 60f) }
        override fun onBufferReceived(b: ByteArray?) {}
        override fun onEndOfSpeech() {}
        override fun onError(e: Int) { Log.w("Jarvis", "google stt error $e"); f.complete(parsial.ifBlank { null }) }
        override fun onResults(r: Bundle?) { f.complete(r?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.ifBlank { null } ?: parsial.ifBlank { null }) }
        override fun onPartialResults(r: Bundle?) { r?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.takeIf { it.isNotBlank() }?.let { parsial = it; cb.sebagian(Teks.stripWake(it)) } }
        override fun onEvent(t: Int, p: Bundle?) {}
    }

    /** Google STT, tapi audionya kita yang nyuapin lewat pipa. */
    private inner class Pipa(dikte: Boolean) {
        private val f = CompletableFuture<String?>(); private var rec: SpeechRecognizer? = null
        private var os: ParcelFileDescriptor.AutoCloseOutputStream? = null; private var mati = false
        private val q = java.util.concurrent.LinkedBlockingQueue<ByteArray>()
        init {
            if (Build.VERSION.SDK_INT >= 33) try {
                val p = ParcelFileDescriptor.createPipe(); os = ParcelFileDescriptor.AutoCloseOutputStream(p[1])
                Thread({ try { while (true) { val b = q.take(); if (b.isEmpty()) break; os!!.write(b) } } catch (e: Exception) { mati = true }; try { os?.close() } catch (e: Exception) { } }, "pipa").start()
                ui.post { try {
                    val i = niat(dikte); i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, p[0]); i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1)
                    i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING, AudioFormat.ENCODING_PCM_16BIT); i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, sr)
                    bisu(true); ui.postDelayed({ bisu(false) }, 700)
                    rec = SpeechRecognizer.createSpeechRecognizer(ctx).also { it.setRecognitionListener(Dengar(f)); it.startListening(i) }
                    ui.postDelayed({ try { p[0].close() } catch (e: Exception) { } }, 4000)
                } catch (e: Exception) { Log.w("Jarvis", "pipa", e); f.complete(null) } }
            } catch (e: Exception) { f.complete(null) } else f.complete(null)
        }
        fun tulis(x: FloatArray) { if (mati) return; val o = ByteArray(x.size * 2); for (i in x.indices) { val v = (x[i] * 32767).toInt(); o[i * 2] = v.toByte(); o[i * 2 + 1] = (v shr 8).toByte() }; q.offer(o) }
        fun tutup(buang: Boolean, ms: Long = 4500): String? {
            q.offer(ByteArray(12800)); q.offer(ByteArray(0))
            val r = if (buang) null else try { f.get(ms, TimeUnit.MILLISECONDS) } catch (e: Exception) { null }
            ui.post { try { rec?.cancel(); rec?.destroy() } catch (e: Exception) { } }
            return r
        }
    }

    private val lama = HashMap<Int, Boolean>()
    /** Matiin suara sebentar biar bunyi bawaan Google gak kedengeran. */
    private fun bisu(on: Boolean) {
        val am = ctx.getSystemService(AudioManager::class.java)
        for (s in intArrayOf(AudioManager.STREAM_MUSIC, AudioManager.STREAM_NOTIFICATION, AudioManager.STREAM_SYSTEM)) try {
            if (on) { if (!am.isStreamMute(s)) { am.adjustStreamVolume(s, AudioManager.ADJUST_MUTE, 0); lama[s] = true } } else if (lama.remove(s) == true) am.adjustStreamVolume(s, AudioManager.ADJUST_UNMUTE, 0)
        } catch (e: Exception) { }
    }

    private fun dengarGoogle(dikte: Boolean) {
        st = St.GOOGLE; val f = CompletableFuture<String?>(); var rec: SpeechRecognizer? = null
        ui.post { try { bisu(true); rec = SpeechRecognizer.createSpeechRecognizer(ctx).also { it.setRecognitionListener(Dengar(f)); it.startListening(niat(dikte)) } } catch (e: Exception) { f.complete(null) } }
        var r: String? = null; val mulai = System.currentTimeMillis()
        while (jalan && !batal && System.currentTimeMillis() - mulai < (if (dikte) 95000 else 25000)) { try { r = f.get(200, TimeUnit.MILLISECONDS); break } catch (e: java.util.concurrent.TimeoutException) { } catch (e: Exception) { break } }
        ui.post { try { rec?.cancel(); rec?.destroy() } catch (e: Exception) { }; ui.postDelayed({ bisu(false) }, 350) }
        Thread.sleep(150)
        if (!batal) cb.hasil(r, r != null)
    }

    /** Ajarin suara user: ubah rekaman "hey jarvis" jadi pola tambahan. Balik teks yang kedengeran, null kalau gagal. */
    fun ajari(a: FloatArray): Pair<String, String>? = try {
        val r = OnlineRecognizer(ctx.assets, OnlineRecognizerConfig(modelConfig = modelKws(), enableEndpoint = false))
        val s = r.createStream(); s.acceptWaveform(FloatArray(4000) + a + FloatArray(12800), sr); while (r.isReady(s)) r.decode(s)
        val x = r.getResult(s); s.release(); r.release()
        val tk = x.tokens.map { it.replace(' ', '▁') }.filter { it.isNotBlank() }
        val n = x.text.count { it.isLetter() }
        if (tk.size in 3..14 && n in 6..18) x.text.trim() to tk.joinToString(" ") else null
    } catch (e: Throwable) { Log.e("Jarvis", "ajari", e); null }
}
