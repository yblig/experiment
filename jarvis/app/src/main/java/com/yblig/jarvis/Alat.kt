package com.yblig.jarvis

import android.app.ActivityManager
import android.app.SearchManager
import android.content.*
import android.content.pm.PackageManager
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.media.MediaRecorder
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.*
import android.provider.MediaStore
import android.provider.Settings
import android.view.KeyEvent
import com.yblig.jarvis.brain.*
import java.io.File
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit

/** Tangan Jarvis ke Android. */
class Alat : Dev {
    private val c get() = Setelan.ctx
    private val h = Handler(Looper.getMainLooper())
    companion object { const val CLAUDE = "com.anthropic.claude" }

    private var daftar: Map<String, String> = emptyMap(); private var dibaca = 0L
    private fun app(): Map<String, String> {
        if (System.currentTimeMillis() - dibaca > 60_000 || daftar.isEmpty()) { val pm = c.packageManager; daftar = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0).associate { it.loadLabel(pm).toString() to it.activityInfo.packageName }; dibaca = System.currentTimeMillis() }
        return daftar
    }
    override fun apps() = app().keys.toList()
    private fun go(i: Intent): Boolean = try { c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); true } catch (e: Exception) { false }
    override fun openApp(label: String): Boolean { val p = app()[label] ?: return false; return c.packageManager.getLaunchIntentForPackage(p)?.let { go(it) } ?: false }
    private fun ada(p: String) = try { c.packageManager.getPackageInfo(p, 0); true } catch (e: Exception) { false }

    override fun intent(kind: String, arg: String): Boolean = when (kind) {
        "url" -> go(Intent(Intent.ACTION_VIEW, Uri.parse(arg)))
        "map" -> go(Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(arg)))) || go(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/maps/search/" + Uri.encode(arg))))
        "dial" -> go(Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(arg))))
        "sms" -> { val (n, t) = arg.split("|", limit = 2).let { it[0] to it.getOrElse(1) { "" } }; go(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$n")).putExtra("sms_body", t)) }
        "email" -> go(Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:")))
        "contact" -> go(Intent(Intent.ACTION_VIEW, android.provider.ContactsContract.Contacts.CONTENT_URI))
        "share" -> go(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, arg), null))
        "camera" -> go(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)); "video" -> go(Intent(MediaStore.INTENT_ACTION_VIDEO_CAMERA))
        "gallery" -> go(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_GALLERY))
        "music" -> go(Intent(MediaStore.INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH).putExtra(SearchManager.QUERY, arg).putExtra(MediaStore.EXTRA_MEDIA_FOCUS, "vnd.android.cursor.item/*").apply { if (ada("com.spotify.music")) setPackage("com.spotify.music") }) || go(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=" + Uri.encode(arg))))
        "store" -> go(Intent(Intent.ACTION_VIEW, Uri.parse("market://search?q=" + Uri.encode(arg)))) || go(Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/search?q=" + Uri.encode(arg))))
        "uninstall" -> Teks.palingMirip(arg, apps(), 0.7) { it }?.let { go(Intent(Intent.ACTION_DELETE, Uri.parse("package:" + app()[it]))) } ?: false
        "settings" -> go(Intent(when (arg) { "wifi" -> if (Build.VERSION.SDK_INT >= 29) Settings.Panel.ACTION_WIFI else Settings.ACTION_WIFI_SETTINGS; "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS; "airplane" -> Settings.ACTION_AIRPLANE_MODE_SETTINGS; "data" -> if (Build.VERSION.SDK_INT >= 28) Settings.ACTION_DATA_USAGE_SETTINGS else Settings.ACTION_WIRELESS_SETTINGS
            "display" -> Settings.ACTION_DISPLAY_SETTINGS; "sound" -> Settings.ACTION_SOUND_SETTINGS; "battery" -> Settings.ACTION_BATTERY_SAVER_SETTINGS; "location" -> Settings.ACTION_LOCATION_SOURCE_SETTINGS; "apps" -> Settings.ACTION_APPLICATION_SETTINGS; "accessibility" -> Settings.ACTION_ACCESSIBILITY_SETTINGS
            "language" -> Settings.ACTION_LOCALE_SETTINGS; "date" -> Settings.ACTION_DATE_SETTINGS; "update" -> "android.settings.SYSTEM_UPDATE_SETTINGS"; "dnd" -> if (Build.VERSION.SDK_INT >= 26) "android.settings.ZEN_MODE_SETTINGS" else Settings.ACTION_SOUND_SETTINGS; "cast" -> Settings.ACTION_CAST_SETTINGS; else -> Settings.ACTION_SETTINGS })) || go(Intent(Settings.ACTION_SETTINGS))
        else -> false
    }

    override fun volume(stream: String, mode: String, v: Int): Int? = try {
        val am = c.getSystemService(AudioManager::class.java); val s = when (stream) { "ring" -> AudioManager.STREAM_RING; "alarm" -> AudioManager.STREAM_ALARM; else -> AudioManager.STREAM_MUSIC }; val mx = am.getStreamMaxVolume(s); val cur = am.getStreamVolume(s)
        val f = if (stream == "music") AudioManager.FLAG_SHOW_UI else 0
        when (mode) { "set" -> am.setStreamVolume(s, Math.round(v.coerceIn(0, 100) / 100f * mx), f); "up" -> am.setStreamVolume(s, minOf(mx, cur + maxOf(1, mx / 7)), f); "down" -> am.setStreamVolume(s, maxOf(0, cur - maxOf(1, mx / 7)), f); "mute" -> am.adjustStreamVolume(s, AudioManager.ADJUST_MUTE, f); "unmute" -> am.adjustStreamVolume(s, AudioManager.ADJUST_UNMUTE, f) }
        am.getStreamVolume(s) * 100 / mx
    } catch (e: Exception) { null }

    override fun brightness(mode: String, v: Int): Int? {
        if (!Settings.System.canWrite(c)) { go(Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + c.packageName))); return null }
        val r = c.contentResolver; Settings.System.putInt(r, Settings.System.SCREEN_BRIGHTNESS_MODE, 0)
        val cur = Settings.System.getInt(r, Settings.System.SCREEN_BRIGHTNESS, 128) * 100 / 255
        val n = when (mode) { "set" -> v; "up" -> cur + 20; "down" -> cur - 20; else -> cur }.coerceIn(3, 100); Settings.System.putInt(r, Settings.System.SCREEN_BRIGHTNESS, n * 255 / 100); return n
    }
    override fun torch(on: Boolean): Boolean = try { val m = c.getSystemService(CameraManager::class.java); val id = m.cameraIdList.firstOrNull { m.getCameraCharacteristics(it).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }; if (id == null) false else { m.setTorchMode(id, on); true } } catch (e: Exception) { false }
    override fun media(k: String): Boolean { val am = c.getSystemService(AudioManager::class.java); val kc = when (k) { "next" -> KeyEvent.KEYCODE_MEDIA_NEXT; "prev" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS; "play" -> KeyEvent.KEYCODE_MEDIA_PLAY; else -> KeyEvent.KEYCODE_MEDIA_PAUSE }; am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, kc)); am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, kc)); return true }
    override fun layar(a: String): Boolean = LayarService.ini?.aksi(a) ?: if (a == "home") go(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)) else false
    override fun layarAktif() = LayarService.ini != null

    override fun info(k: String): String = when (k) {
        "battery" -> c.getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).toString() + "%"
        "charging" -> if (c.getSystemService(BatteryManager::class.java).isCharging) "Iya lagi dicas, sekarang ${info("battery")}." else "Gak lagi dicas, sisa ${info("battery")}."
        "storage" -> StatFs(Environment.getDataDirectory().path).let { Teks.fmt(Math.round(it.availableBytes / 1e8) / 10.0) + " GB" }
        "ram" -> ActivityManager.MemoryInfo().let { c.getSystemService(ActivityManager::class.java).getMemoryInfo(it); Teks.fmt(Math.round(it.availMem / 1e8) / 10.0) + " GB" }
        "model" -> Build.MANUFACTURER.replaceFirstChar { it.uppercase() } + " " + Build.MODEL; "android" -> Build.VERSION.RELEASE
        "uptime" -> Jarvis.otak.durTxt(SystemClock.elapsedRealtime() / 60000 * 60); "layar" -> LayarService.ini?.let { if (Agen.DUIT.containsMatchIn(it.appSekarang())) "Itu app keuangan, gue gak baca." else it.semuaTeks() } ?: ""
        "net" -> c.getSystemService(ConnectivityManager::class.java).let { m -> m.getNetworkCapabilities(m.activeNetwork)?.let { if (it.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) "WiFi" else if (it.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) "data seluler" else "kabel" } ?: "" }
        else -> "" }

    override fun clip(s: String) { h.post { c.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Jarvis", s)) } }
    override fun clipGet(): String = try { c.getSystemService(ClipboardManager::class.java).primaryClip?.getItemAt(0)?.coerceToText(c)?.toString() ?: "" } catch (e: Exception) { "" }
    override fun setting(k: String, v: String) { Setelan[k] = v; if (k == "aktif" && v == "0") h.postDelayed({ JarvisService.mati(c) }, 6000); Jarvis.kabar() }
    override fun setting(k: String) = Setelan[k]
    override fun jadwalUlang() { Alarm.pasang(c); Jarvis.kabar() }
    override fun stopSemua() { Suara.stop(); Agen.stop(); Dering.matiin() }
    override fun ui(page: String) { if (Jarvis.uiDepan) Jarvis.ui("hal", page) else go(Intent(c, MainActivity::class.java).putExtra("hal", page)) }

    override fun cctv(tempat: String) = Cctv.cari(tempat)
    override fun cctvTutup() = Cctv.tutup()
    override fun cctvGanti() = Cctv.ganti()
    override fun agent(tugas: String, guide: Boolean) = Agen.jalan(tugas, guide)
    override fun ai(prompt: String, search: Boolean): String? = (if (Setelan["geminiKey"].isNotEmpty()) Gemini.tanya(prompt, search) else null) ?: if (OtakLokal.ada()) { Tampilan.kerjaan("mikir"); if (search) OtakLokal.ngobrol(prompt, true) else OtakLokal.tanya("Kamu Jarvis, asisten suara. Bahasa Indonesia santai, singkat, tanpa markdown.", prompt) } else null
    override fun adaAi() = Setelan["geminiKey"].isNotEmpty() || OtakLokal.ada()
    override fun jeda(ms: Long) = Thread.sleep(ms)
    private val kecil by lazy { try { Niat(c.assets.open("niat.bin").use { it.readBytes() }) } catch (e: Exception) { null } }
    override fun niat() = kecil

    // ---------- Claude ----------
    private val KIRIM = Regex("^(send|kirim)( message| pesan| prompt)?$", RegexOption.IGNORE_CASE)
    private val butuhIzin = "Biar gue bisa ngetik di Claude, nyalain izin Aksesibilitas Jarvis di Setelan dulu."
    private fun bukaClaude(baru: Boolean): Boolean {
        if (!ada(CLAUDE)) return go(Intent(Intent.ACTION_VIEW, Uri.parse(if (baru) "https://claude.ai/new" else "https://claude.ai")))
        if (baru && go(Intent(Intent.ACTION_VIEW, Uri.parse("https://claude.ai/new")).setPackage(CLAUDE))) return true
        return c.packageManager.getLaunchIntentForPackage(CLAUDE)?.let { go(it) } ?: false
    }
    override fun claude(a: String): String? {
        val s = LayarService.ini
        when {
            a == "open" -> return if (bukaClaude(false)) null else "Claude gak kebuka."
            a == "new" -> { if (s != null && s.appSekarang() == CLAUDE && s.klikPola(Regex("^(new chat|chat baru|start new chat|obrolan baru|new conversation)$", RegexOption.IGNORE_CASE))) { s.tungguKolom(2500); return null }
                return if (bukaClaude(true)) { if (ada(CLAUDE)) s?.tungguApp(CLAUDE, 5000); if (ada(CLAUDE)) s?.tungguKolom(4000); null } else "Claude gak kebuka." }
            a.startsWith("send:") || a.startsWith("type:") -> { val t = a.drop(5)
                if (s == null) { val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t); return if (ada(CLAUDE) && go(i.setPackage(CLAUDE))) "Udah gue taruh di Claude, tinggal lu kirim. Kalau mau gue yang kirim, nyalain izin Aksesibilitas." else butuhIzin }
                if (!ada(CLAUDE)) return "App Claude belum keinstall di tablet ini."
                if (s.appSekarang() != CLAUDE) { if (!bukaClaude(false)) return "Claude gak kebuka."; if (!s.tungguApp(CLAUDE, 8000)) return "Claude-nya kelamaan kebuka." }
                if (!s.tungguKolom(6000)) return "Kolom ketiknya gak ketemu."
                Thread.sleep(250); if (!s.aksi("type:$t")) return "Gue gagal ngetik di Claude."
                if (a.startsWith("type:")) return null
                Thread.sleep(500); return if (s.klikPola(KIRIM) || s.klikKanan()) null else "Udah gue ketik, tapi tombol kirimnya gak ketemu. Pencet sendiri ya." }
            a == "push" -> { if (s == null) return butuhIzin; return if (s.klikPola(KIRIM) || s.appSekarang() == CLAUDE && s.klikKanan()) null else "Gak ada tombol kirim di layar." }
            a == "stop" -> { if (s == null) return butuhIzin; return if (s.klikPola(Regex("^(stop|berhenti|hentikan)( response| generating| respons| jawaban)?$", RegexOption.IGNORE_CASE))) null else "Claude lagi gak jawab apa-apa." }
            a == "history" -> { if (s?.appSekarang() != CLAUDE) { bukaClaude(false); s?.tungguApp(CLAUDE, 5000); Thread.sleep(800) }; return if (s == null) butuhIzin else if (s.klikPola(Regex("(menu|sidebar|history|riwayat|navigation|drawer|recents)", RegexOption.IGNORE_CASE))) null else "Tombol menunya gak ketemu." }
            a == "read" -> { if (s == null) return butuhIzin; if (s.appSekarang() != CLAUDE) return "Buka Claude dulu baru gue bacain."; val l = s.semuaTeks().split("\n").filter { it.length > 25 }; return if (l.isEmpty()) "Belum ada jawaban di layar." else l.takeLast(6).joinToString(" ").let { if (it.length > 900) it.take(900).substringBeforeLast(' ') + ". Sisanya baca di layar ya." else it } }
        }
        return null
    }

    // ---------- rekam ----------
    private var berkas: File? = null
    override fun rekam(on: Boolean): Boolean {
        if (on) { if (Jarvis.kuping.st == Kuping.St.MATI) return false; val f = File(c.cacheDir, "rekam.pcm"); berkas = f; Jarvis.kuping.rekaman = f.outputStream().buffered(); return true }
        val o = Jarvis.kuping.rekaman ?: return false; Jarvis.kuping.rekaman = null; try { o.flush(); o.close() } catch (e: Exception) { }
        val f = berkas ?: return false; val n = f.length().toInt()
        val hd = java.nio.ByteBuffer.allocate(44).order(java.nio.ByteOrder.LITTLE_ENDIAN).put("RIFF".toByteArray()).putInt(36 + n).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(1).putInt(16000).putInt(32000).putShort(2).putShort(16).put("data".toByteArray()).putInt(n).array()
        val nm = "Jarvis " + java.text.SimpleDateFormat("yyyy-MM-dd HH.mm.ss", java.util.Locale.US).format(java.util.Date()) + ".wav"
        return try { if (Build.VERSION.SDK_INT >= 29) { val u = c.contentResolver.insert(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, ContentValues().apply { put(MediaStore.Audio.Media.DISPLAY_NAME, nm); put(MediaStore.Audio.Media.MIME_TYPE, "audio/x-wav"); put(MediaStore.Audio.Media.RELATIVE_PATH, "Music/Jarvis") })!!; c.contentResolver.openOutputStream(u)!!.use { x -> x.write(hd); f.inputStream().use { it.copyTo(x) } } } else { val d = File(c.getExternalFilesDir(Environment.DIRECTORY_MUSIC), nm); d.outputStream().use { x -> x.write(hd); f.inputStream().use { it.copyTo(x) } } }; f.delete(); true } catch (e: Exception) { false }
    }
}
