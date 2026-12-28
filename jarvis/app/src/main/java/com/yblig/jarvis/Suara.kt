package com.yblig.jarvis

import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import com.k2fsa.sherpa.onnx.*
import com.yblig.jarvis.brain.Teks
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/** Mulut Jarvis: Supertonic 3 di dalam tablet (gak robot, gak butuh internet), cadangannya TTS bawaan HP. */
object Suara {
    private val ex = Executors.newSingleThreadExecutor()
    private val gen = Executors.newSingleThreadExecutor()
    @Volatile private var tts: OfflineTts? = null
    @Volatile private var berat = false
    @Volatile private var nomor = 0
    @Volatile var ngomong = false; private set
    private var track: AudioTrack? = null
    private val h = Handler(Looper.getMainLooper())
    private val lepas = Runnable { gen.execute { tts?.release(); tts = null } }
    var level: ((Float) -> Unit)? = null

    private fun mesin(): OfflineTts {
        tts?.let { return it }
        val m = "models/tts-"
        val c = OfflineTtsSupertonicModelConfig("${m}duration_predictor.int8.onnx", "${m}text_encoder.int8.onnx", "${m}vector_estimator.int8.onnx", "${m}vocoder.int8.onnx", "${m}tts.json", "${m}unicode_indexer.bin", "${m}voice.bin")
        return OfflineTts(Setelan.ctx.assets, OfflineTtsConfig(OfflineTtsModelConfig(supertonic = c, numThreads = Runtime.getRuntime().availableProcessors().coerceIn(2, 4)))).also { tts = it }
    }
    fun siapin() { gen.execute { try { if (Setelan["mesin"] == "natural") { mesin(); jadwalLepas() } } catch (e: Throwable) { Log.e("Jarvis", "tts", e) } } }
    private fun jadwalLepas() { h.removeCallbacks(lepas); h.postDelayed(lepas, 12 * 60_000L) }

    fun potong(t: String): List<String> {
        val o = ArrayList<String>(); var cur = ""
        for (s in t.split(Regex("(?<=[.!?])\\s+|(?<=[,;:])\\s+(?=.{60,})"))) { if (cur.length + s.length < 45 && cur.isNotEmpty() || cur.isEmpty()) cur = (cur + " " + s).trim() else { o.add(cur); cur = s } }
        if (cur.isNotBlank()) o.add(cur); return o
    }

    fun bilang(teks: String, en: Boolean, selesai: () -> Unit) {
        val id = ++nomor
        val t = Teks.ucap(teks, en)
        if (t.isBlank()) { selesai(); return }
        ngomong = true; h.removeCallbacks(lepas)
        ex.execute {
            fokus(true)
            try { if (Setelan["mesin"] != "natural" || !alami(t, en, id)) bawaan(t, en, id) } catch (e: Throwable) { Log.e("Jarvis", "suara", e) }
            fokus(false)
            if (id == nomor) { ngomong = false; level?.invoke(0f); selesai() }
            jadwalLepas()
        }
    }

    private fun alami(t: String, en: Boolean, id: Int): Boolean {
        val q = LinkedBlockingQueue<FloatArray>(3); val ps = potong(t); val gagal = java.util.concurrent.atomic.AtomicBoolean(false)
        gen.execute {
            try { val m = mesin()
                for (p in ps) { if (id != nomor) break
                    val t0 = System.nanoTime(); val a = m.generateWithConfig(p, GenerationConfig(sid = Setelan.int("suara", 6), speed = Setelan.int("cepat", 105) / 100f, numSteps = (if (berat) 5 else Setelan.int("langkah", 8)).coerceAtLeast(5), extra = mapOf("lang" to if (en) "en" else "id", "seed" to "1")))
                    val rtf = (System.nanoTime() - t0) / 1e9f / (a.samples.size / 44100f); if (rtf > 1.1f) berat = true   // tablet kewalahan: turunin dikit, tapi jangan di bawah 5 langkah, di bawah itu suaranya jadi ngaco
                    if (BuildConfig.DEBUG) Log.i("Jarvis", "TTS rtf=$rtf ${a.samples.size / 44100f} detik")
                    while (id == nomor && !q.offer(a.samples, 200, TimeUnit.MILLISECONDS)) { } }
            } catch (e: Throwable) { Log.e("Jarvis", "tts gen", e); gagal.set(true) }
            while (id == nomor && !q.offer(FloatArray(0), 200, TimeUnit.MILLISECONDS)) { }
        }
        val sr = 44100
        val tr = AudioTrack.Builder().setAudioAttributes(attr()).setAudioFormat(AudioFormat.Builder().setSampleRate(sr).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
            .setBufferSizeInBytes(maxOf(AudioTrack.getMinBufferSize(sr, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT), 16384)).build()
        track = tr; tr.play(); var tulis = 0L
        while (id == nomor) {
            val a = q.poll(250, TimeUnit.MILLISECONDS) ?: continue
            if (a.isEmpty()) break
            val s = ShortArray(a.size) { (a[it].coerceIn(-1f, 1f) * 32000).toInt().toShort() }
            var i = 0
            while (i < s.size && id == nomor) { val n = minOf(2205, s.size - i); var e = 0f; for (k in i until i + n) e += a[k] * a[k]; level?.invoke(kotlin.math.sqrt(e / n)); val w = tr.write(s, i, n); if (w <= 0) break; i += w; tulis += w }
        }
        if (id == nomor && tulis > 0) { val tail = ShortArray(sr / 5); tr.write(tail, 0, tail.size); tulis += tail.size; val bts = System.currentTimeMillis() + 3000; while (id == nomor && tr.playbackHeadPosition.toLong() < tulis - 400 && System.currentTimeMillis() < bts) Thread.sleep(25) }
        try { tr.pause(); tr.flush() } catch (e: Exception) { }; tr.release(); track = null
        return !(gagal.get() && tulis == 0L)
    }

    private fun attr() = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
    private var sys: TextToSpeech? = null
    private fun bawaan(t: String, en: Boolean, id: Int) {
        if (sys == null) { val l = CountDownLatch(1); var ok = false; h.post { sys = TextToSpeech(Setelan.ctx) { ok = it == TextToSpeech.SUCCESS; l.countDown() } }; l.await(6, TimeUnit.SECONDS); if (!ok) { sys = null; return } }
        val s = sys ?: return; val d = CountDownLatch(1)
        s.language = if (en) Locale.US else Locale("id", "ID"); s.setSpeechRate(Setelan.int("cepat", 105) / 100f); s.setAudioAttributes(attr())
        s.setOnUtteranceProgressListener(object : UtteranceProgressListener() { override fun onStart(u: String?) {}; override fun onDone(u: String?) { d.countDown() }; @Deprecated("") override fun onError(u: String?) { d.countDown() } })
        if (s.speak(t, TextToSpeech.QUEUE_FLUSH, null, "j$id") != TextToSpeech.SUCCESS) return
        while (id == nomor && !d.await(150, TimeUnit.MILLISECONDS)) level?.invoke(0.08f + Math.random().toFloat() * 0.1f)
        if (id != nomor) s.stop()
    }

    fun stop() { nomor++; ngomong = false; try { track?.pause() } catch (e: Exception) { }; sys?.stop(); level?.invoke(0f) }

    private var fr: AudioFocusRequest? = null
    fun fokus(on: Boolean) {
        val am = Setelan.ctx.getSystemService(AudioManager::class.java)
        try { if (on) { if (fr == null) fr = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attr()).setOnAudioFocusChangeListener { }.build(); am.requestAudioFocus(fr!!) } else fr?.let { am.abandonAudioFocusRequest(it) } } catch (e: Exception) { }
    }
}
