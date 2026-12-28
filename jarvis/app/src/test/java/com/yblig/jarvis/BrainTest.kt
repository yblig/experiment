package com.yblig.jarvis

import com.yblig.jarvis.brain.*
import org.junit.Assert.*
import org.junit.Test
import java.io.File
import java.util.Calendar

class FakeDev : Dev {
    val log = ArrayList<String>(); val set = HashMap<String, String>()
    override fun apps() = listOf("Claude", "Roblox", "Minecraft", "Spotify", "YouTube", "WhatsApp", "Scratch", "Galeri")
    override fun openApp(label: String): Boolean { log.add("app:$label"); return true }
    override fun intent(kind: String, arg: String): Boolean { log.add("$kind:$arg"); return true }
    override fun volume(stream: String, mode: String, v: Int): Int? { log.add("vol:$stream:$mode:$v"); return 50 }
    override fun brightness(mode: String, v: Int): Int? { log.add("br:$mode:$v"); return 50 }
    override fun torch(on: Boolean): Boolean { log.add("torch:$on"); return true }
    override fun media(k: String): Boolean { log.add("media:$k"); return true }
    override fun layar(a: String): Boolean { log.add("layar:$a"); return true }
    override fun layarAktif() = true
    override fun info(k: String) = "x"
    override fun clip(s: String) { log.add("clip:$s") }
    override fun clipGet() = "isi"
    override fun setting(k: String, v: String) { set[k] = v }
    override fun setting(k: String) = set[k] ?: ""
    override fun jadwalUlang() {}
    override fun claude(a: String): String? { log.add("claude:$a"); return null }
    override fun cctv(tempat: String): String? { log.add("cctv:$tempat"); return tempat }
    override fun cctvTutup(): Boolean { log.add("cctvTutup"); return true }
    override fun cctvGanti(): String? = "lain"
    override fun agent(tugas: String, guide: Boolean): Reply { log.add("agent:$guide:$tugas"); return Reply("agent") }
    override fun ai(prompt: String, search: Boolean): String? = null
    override fun adaAi() = false
    override fun stopSemua() { log.add("stop") }
    override fun ui(page: String) { log.add("ui:$page") }
    override fun rekam(on: Boolean) = true
    override fun jeda(ms: Long) {}
    override fun niat() = NIAT
    companion object { val NIAT by lazy { Niat(File("src/main/assets/niat.bin").readBytes()) } }
}

class BrainTest {
    val dev = FakeDev()
    val at: Calendar = Calendar.getInstance().apply { set(2026, 11, 28, 20, 42, 0); set(Calendar.MILLISECOND, 0) }
    fun brain() = Brain(dev, Store(File.createTempFile("jarvis", ".json").apply { delete() })) { at.clone() as Calendar }

    @Test fun tiapContohNyampeKePerintahnya() {
        val b = brain(); val salah = ArrayList<String>(); var n = 0
        assertEquals("id kembar", b.cmds.size, b.cmds.map { it.id }.toSet().size)
        for (c in b.cmds) for (e in c.ex) for (p in listOf("", "Hey Jarvis, ", "halo jarvis ")) { n++; val r = b.cocok(p + e); if (r != c.id) salah.add("${c.id}: '$p$e' -> $r") }
        File("build/cmds.json").writeText(org.json.JSONArray(b.cmds.map { org.json.JSONObject().put("id", it.id).put("ex", org.json.JSONArray(it.ex.map { e -> Teks.canon(e) })) }).toString())
        println("PERINTAH ${b.cmds.size} CONTOH $n SALAH ${salah.size}")
        assertTrue(salah.distinct().joinToString("\n"), salah.isEmpty())
        assertTrue(b.cmds.size >= 200)
    }

    fun jam(s: String): String { val t = Teks.waktu(Teks.canon(s), at.clone() as Calendar) ?: return "null"; val c = Calendar.getInstance().apply { timeInMillis = t }; return String.format("%d/%d %02d:%02d", c.get(Calendar.DAY_OF_MONTH), c.get(Calendar.MONTH) + 1, c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE)) }
    @Test fun waktu() {
        val x = mapOf("jam setengah tujuh pagi" to "29/12 06:30", "jam 7" to "29/12 07:00", "jam 9" to "28/12 21:00", "jam 7 malam" to "29/12 19:00", "besok jam lima" to "29/12 05:00", "10 menit lagi" to "28/12 20:52", "sejam lagi" to "28/12 21:42", "setengah jam lagi" to "28/12 21:12",
            "7 am" to "29/12 07:00", "in 10 minutes" to "28/12 20:52", "jam 6.45 pagi" to "29/12 06:45", "lusa jam 3 sore" to "30/12 15:00", "jam 12 malam" to "29/12 00:00", "hari jumat jam 8 pagi" to "1/1 08:00", "tomorrow at 6 pm" to "29/12 18:00", "jam dua belas siang" to "29/12 12:00", "jam 7 lewat 15 pagi" to "29/12 07:15", "jam 7 kurang 10 pagi" to "29/12 06:50", "jam sepuluh lewat lima belas malam" to "28/12 22:15")
        for ((a, e) in x) assertEquals(a, e, jam(a))
    }
    @Test fun angkaDanHitungan() {
        val x = mapOf("berapa dua kali dua" to "4", "2 x 8" to "16", "seratus dua puluh lima ditambah tujuh puluh lima" to "200", "dua juta lima ratus ribu dibagi lima" to "500.000", "berapa 7 dibagi 2" to "3,5", "20 persen dari 150.000" to "30.000", "what is twenty five times four" to "100", "akar 144" to "12", "2 pangkat 10" to "1.024", "berapa hasil 3 tambah 4 kali 5" to "23", "hitung 100 kurang 37" to "63")
        for ((q, e) in x) { val r = brain().jawab(q).first; assertTrue("$q -> ${r.id}", r.id.contains(e)) }
        assertEquals("seribu sembilan ratus empat puluh lima", Teks.terbilang(1945))
        assertEquals("tanggal tujuh belas Agustus seribu sembilan ratus empat puluh lima", Teks.ucap("tanggal 17 Agustus 1945", false))
        assertEquals("jam enam lewat tiga puluh", Teks.ucap("jam 06:30", false))
        assertEquals("suhu dua puluh sembilan derajat, enam puluh persen", Teks.ucap("suhu 29°C, 60%", false))
        assertEquals("tiga koma lima", Teks.ucap("3,5", false))
        assertEquals("dua juta lima ratus ribu rupiah", Teks.ucap("Rp2.500.000", false))
    }
    @Test fun alur() {
        val b = brain()
        assertTrue(b.jawab("hey jarvis kapan indonesia merdeka").first.id.contains("1945"))
        b.jawab("tanya claude cara bikin roti Bandung"); assertTrue(dev.log.toString(), dev.log.last() == "claude:send:cara bikin roti Bandung")
        b.jawab("Hey Jarvis, open a new chat."); assertEquals("claude:new", dev.log.last())
        b.jawab("Hey Jarvis, another chat"); assertEquals("claude:new", dev.log.last())
        b.jawab("halo jarvis kasih aku CCTV di pantai kuta dong"); assertEquals("cctv:pantai kuta", dev.log.last())
        b.jawab("hey jarvis give me the cctv in tokyo"); assertEquals("cctv:tokyo", dev.log.last())
        b.jawab("bukain robloks"); assertEquals("app:Roblox", dev.log.last())
        val r = b.jawab("pasang alarm").first; assertTrue(r.ask); assertTrue(b.jawab("jam 6 pagi").first.id.contains("06:00"))
        assertEquals("hapus gak jadi", 1, b.st.list("alarm").size)
        assertTrue(b.jawab("hapus semua alarm").first.ask); b.jawab("gak"); assertEquals(1, b.st.list("alarm").size)
        b.jawab("hapus semua alarm"); b.jawab("iya"); assertEquals(0, b.st.list("alarm").size)
        b.jawab("ingetin gue ngerjain PR matematika besok jam tujuh malam"); assertEquals("ngerjain PR matematika", b.st.list("alarm")[0].getString("text"))
        b.jawab("ingetin gue 10 menit lagi buat angkat jemuran"); assertEquals("angkat jemuran", b.st.list("alarm")[1].getString("text"))
        b.jawab("catat Beli susu di Indomaret"); assertEquals("Beli susu di Indomaret", b.st.list("note")[0].getString("text"))
        b.jawab("tambah telur sama susu ke daftar belanja"); assertEquals(2, b.st.list("shop").size)
        b.jawab("telur udah dibeli"); assertEquals(1, b.st.list("shop").size)
        b.jawab("tambah tugas nyapu kamar"); assertTrue(b.jawab("aku harus ngapain").first.id.contains("nyapu kamar"))
        b.jawab("tugas nyapu kamar udah selesai"); assertTrue(b.st.list("todo")[0].getBoolean("done"))
        assertTrue(b.jawab("what time is it").second); assertFalse(b.jawab("jam berapa").second)
        b.jawab("volume lima puluh persen"); assertEquals("vol:music:set:50", dev.log.last())
        assertTrue(b.jawab("5 km berapa meter").first.id.contains("5.000"))
    }
    @Test fun aiKecil() {
        val a = org.json.JSONArray(File("src/test/niat_uji.json").readText()); for (i in 0 until a.length()) assertEquals(a.getJSONArray(i).getString(0), a.getJSONArray(i).getString(1), FakeDev.NIAT.tebak(a.getJSONArray(i).getString(0)).first)
        val b = brain(); b.jawab("idupin senter bang"); assertEquals("torch:true", dev.log.last())
        b.jawab("bikin chat claude yang baru dong"); assertEquals("claude:new", dev.log.last())
        b.jawab("buka youtube terus pencet cari abis itu ketik kucing lucu terus tekan enter"); assertEquals(listOf("app:YouTube", "layar:click:cari", "layar:type:kucing lucu", "layar:enter"), dev.log.takeLast(4))
        b.jawab("catat beli susu terus telur"); assertEquals("Beli susu terus telur", b.st.list("note").last().getString("text"))
    }
    @Test fun pagarAgen() {
        for (x in listOf("com.lenovo.app", "com.anthropic.claude", "com.roblox.client", "com.brilliant.x")) assertFalse(x, Agen.DUIT.containsMatchIn(x))
        for (x in listOf("com.bca", "id.dana", "ovo.id", "com.gojek.gopay", "id.co.bri.brimo", "com.paypal.android", "com.bni.wondr")) assertTrue(x, Agen.DUIT.containsMatchIn(x))
        assertTrue(Agen.perluTanya("Beli sekarang", "beliin gue topi")); assertTrue(Agen.perluTanya("Hapus akun", "hapus akun gue")); assertTrue(Agen.perluTanya("Kirim", "buka whatsapp"))
        assertFalse(Agen.perluTanya("Kirim", "kirim halo ke bapak")); assertFalse(Agen.perluTanya("Search", "cari kucing"))
    }
    @Test fun bahasa() { for (x in listOf("volume 50 persen", "timer 5 detik", "screenshot", "stop", "cctv tokyo")) assertFalse(x, Teks.inggris(x)); for (x in listOf("open a new chat", "set a timer for 5 minutes", "what's the weather in tokyo", "give me the cctv in tokyo", "turn off the flashlight")) assertTrue(x, Teks.inggris(x)) }
    @Test fun wikiMilihKalimat() {
        val x = Web.pilih("kapan candi borobudur dibangun", listOf("Borobudur" to "Borobudur adalah sebuah candi Buddha yang terletak di Magelang. Candi ini dibangun sekitar tahun 800-an Masehi pada masa wangsa Syailendra. Candi ini ramai."))
        assertTrue(x.toString(), x!!.second.contains("800"))
        assertNull(Web.pilih("kapan candi borobudur dibangun", listOf("Borobudur" to "Borobudur adalah candi Buddha di Magelang. Pada 11 Februari 2022 pemerintah meresmikan status Candi Borobudur kembali.")))
    }
}
