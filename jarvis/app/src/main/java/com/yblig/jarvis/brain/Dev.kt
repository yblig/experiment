package com.yblig.jarvis.brain

/** Semua yang butuh tablet beneran. Dites pakai versi palsu. */
interface Dev {
    fun apps(): List<String>
    fun openApp(label: String): Boolean
    /** url, settings, dial, sms, email, map, share, camera, video, contact, uninstall */
    fun intent(kind: String, arg: String = ""): Boolean
    /** stream: music/ring/alarm; mode: set/up/down/mute/unmute/get. Balik persen, atau null kalau gagal */
    fun volume(stream: String, mode: String, v: Int = 0): Int?
    fun brightness(mode: String, v: Int = 0): Int?
    fun torch(on: Boolean): Boolean
    /** play, pause, next, prev, stop */
    fun media(k: String): Boolean
    /** back, home, recents, notif, quick, lock, shot, split, up, down, left, right, top, bottom, click:<teks>, type:<teks>, clear, enter, copy, paste */
    fun layar(a: String): Boolean
    fun layarAktif(): Boolean
    fun info(k: String): String
    fun clip(s: String)
    fun clipGet(): String
    fun setting(k: String, v: String)
    fun setting(k: String): String
    fun jadwalUlang()
    /** open, new, send:<teks>, type:<teks>, push, read, stop, history */
    fun claude(a: String): String?
    /** Cari & tampilin kamera. Balik nama kameranya, null kalau gak ketemu. */
    fun cctv(tempat: String): String?
    fun cctvTutup(): Boolean
    fun cctvGanti(): String?
    /** AI yang bisa liat & mencet layar. guide=true cuma nunjuk, gak mencet. */
    fun agent(tugas: String, guide: Boolean): Reply
    fun ai(prompt: String, search: Boolean): String?
    fun adaAi(): Boolean
    fun stopSemua()
    fun ui(page: String)
    fun rekam(on: Boolean): Boolean
    fun jeda(ms: Long)
    /** AI di dalem tablet tanpa key, null kalau belum diunduh */
    fun niat(): Niat?
}

/** @param ask abis ngomong langsung dengerin lagi */
class Reply(val id: String, val en: String = id, val ask: Boolean = false, val dikte: Boolean = false, val diam: Boolean = false, val ok: Boolean = true, val kartu: String = "")
