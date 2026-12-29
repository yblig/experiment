package com.yblig.ketikin

import android.Manifest
import android.content.*
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.inputmethod.InputMethodManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.*
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.interaction.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.*
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.*
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.*
import androidx.compose.ui.text.font.*
import androidx.compose.ui.text.style.*
import androidx.compose.ui.unit.*
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.io.File

class MainActivity : ComponentActivity() {
    private val bagian = mutableStateOf(""); private val mintaMik = mutableStateOf(false)
    override fun onCreate(b: Bundle?) { super.onCreate(b); enableEdgeToEdge(); Setelan.mulai(this); baca(intent); setContent { Aplikasi(bagian, mintaMik) } }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); baca(i) }
    private fun baca(i: Intent?) { i?.getStringExtra("bagian")?.let { bagian.value = it }; if (i?.getBooleanExtra("izinMik", false) == true) mintaMik.value = true }
}

private val TAB = listOf("tema", "suara", "ketikan", "fisik", "bahasa")
private class Warna(val latar: Color, val kartu: Color, val tinta: Color, val redup: Color, val garis: Color, val aksen: Color, val diAksen: Color)
private val LW = staticCompositionLocalOf<Warna> { error("") }
private val Arc = FontFamily(Font(R.font.archivo, FontWeight.Medium), Font(R.font.archivo_tebal, FontWeight.ExtraBold))
private fun gaya(u: Int, tebal: Boolean = false) = TextStyle(fontFamily = Arc, fontSize = u.sp, lineHeight = (u * 1.32f).sp, fontWeight = if (tebal) FontWeight.ExtraBold else FontWeight.Medium)

/** Naik tiap ada setelan yang berubah, jadi tampilannya ikut kebaca ulang. */
@Composable private fun versi(): Int { var v by remember { mutableIntStateOf(0) }
    DisposableEffect(Unit) { val l = SharedPreferences.OnSharedPreferenceChangeListener { _, _ -> v++ }; Setelan.p.registerOnSharedPreferenceChangeListener(l); onDispose { Setelan.p.unregisterOnSharedPreferenceChangeListener(l) } }; return v }

@Composable fun Aplikasi(bagian: MutableState<String>, mintaMik: MutableState<Boolean>) {
    val v = versi(); val gelap = isSystemInDarkTheme()
    val sw = remember(v) { BungkusSuara.cari(Setelan.suara) }
    val aks by animateColorAsState(Color(sw.warna).let { if (gelap) lerp(it, Color.White, .38f) else it }, label = "aksen")
    val w = if (gelap) Warna(Color(0xFF14181D), Color(0xFF1E242B), Color(0xFFE8EDF2), Color(0xFF98A5B2), Color(0xFF323B45), aks, if (aks.luminance() > .3f) Color(0xFF10151A) else Color.White)
        else Warna(Color(0xFFE3E8EC), Color(0xFFF7F9FA), Color(0xFF17212B), Color(0xFF55636F), Color(0xFFC6CFD7), aks, if (aks.luminance() > .42f) Color(0xFF10151A) else Color.White)
    CompositionLocalProvider(LW provides w, LocalContentColor provides w.tinta) {
        MaterialTheme(colorScheme = if (gelap) darkColorScheme(primary = w.aksen, onPrimary = w.diAksen, surface = w.kartu, onSurface = w.tinta) else lightColorScheme(primary = w.aksen, onPrimary = w.diAksen, surface = w.kartu, onSurface = w.tinta)) {
            var tab by rememberSaveable { mutableIntStateOf(TAB.indexOf(bagian.value).coerceAtLeast(0)) }
            LaunchedEffect(bagian.value) { val i = TAB.indexOf(bagian.value); if (i >= 0) tab = i; bagian.value = "" }
            BoxWithConstraints(Modifier.fillMaxSize().background(w.latar).windowInsetsPadding(WindowInsets.safeDrawing)) {
                val lebar = maxWidth > 800.dp; val lega = maxHeight > 560.dp
                if (lebar) Row(Modifier.fillMaxSize()) {
                    Column(Modifier.weight(1f).fillMaxHeight()) { Isi(tab, { tab = it }, v, mintaMik) }
                    Column(Modifier.weight(1f).fillMaxHeight().padding(end = 20.dp), verticalArrangement = Arrangement.Center) { Contoh(v, .82f) }
                } else Column(Modifier.fillMaxSize()) { Box(Modifier.weight(1f)) { Column { Isi(tab, { tab = it }, v, mintaMik) } }; if (WindowInsets.ime.getBottom(LocalDensity.current) == 0 && lega) Contoh(v, .74f) }
            }
        }
    }
}

@Composable private fun Isi(tab: Int, ganti: (Int) -> Unit, v: Int, mintaMik: MutableState<Boolean>) {
    val w = LW.current
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.padding(start = 20.dp, end = 20.dp, top = 14.dp), verticalAlignment = Alignment.CenterVertically) { Text("Ketikin", style = gaya(30, true), modifier = Modifier.weight(1f)); val b = remember(v) { BungkusSuara.cari(Setelan.suara) }; Switchnya(b, 30.dp); Spacer(Modifier.width(8.dp)); Text(b.nama, style = gaya(14)) }
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 14.dp, vertical = 10.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            listOf("Tema", "Suara", "Ketikan", "Keyboard fisik", "Bahasa").forEachIndexed { i, n -> Text(n, style = gaya(15, tab == i), color = if (tab == i) w.diAksen else w.tinta, modifier = Modifier.clip(RoundedCornerShape(9.dp)).background(if (tab == i) w.aksen else Color.Transparent).clickable(role = Role.Tab) { ganti(i) }.padding(horizontal = 13.dp, vertical = 11.dp)) } }
        key(tab) { Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Pasang(mintaMik)
            when (tab) { 0 -> TabTema(v); 1 -> TabSuara(v); 2 -> TabKetikan(v); 3 -> TabFisik(v); else -> TabBahasa(v) }
        } }
    }
}

// ---- pasang keyboard
@Composable private fun Pasang(mintaMik: MutableState<Boolean>) {
    val c = LocalContext.current; val w = LW.current; val imm = remember { c.getSystemService(InputMethodManager::class.java) }
    var cek by remember { mutableIntStateOf(0) }
    LaunchedEffect(Unit) { while (true) { delay(900); cek++ } }
    val nyala = remember(cek) { imm.enabledInputMethodList.any { it.packageName == c.packageName } }
    val kepake = remember(cek) { Settings.Secure.getString(c.contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)?.startsWith(c.packageName + "/") == true }
    var mik by remember(cek) { mutableStateOf(c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) }
    val izin = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { mik = it; if (!it) c.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.packageName))) }
    LaunchedEffect(mintaMik.value) { if (mintaMik.value) { mintaMik.value = false; if (!mik) izin.launch(Manifest.permission.RECORD_AUDIO) } }
    AnimatedVisibility(!(nyala && kepake && mik)) { Kartu {
        Text(if (nyala && kepake) "Tinggal satu lagi" else "Pasang keyboardnya dulu", style = gaya(19, true)); Spacer(Modifier.height(6.dp))
        Langkah("Nyalain Ketikin", "Android bakal ngasih peringatan, itu muncul di semua keyboard. Ketikanmu gak dikirim ke mana-mana.", nyala, true) { c.startActivity(Intent(Settings.ACTION_INPUT_METHOD_SETTINGS)) }
        Langkah("Jadiin keyboard utama", "Pilih Ketikin di daftar yang muncul.", kepake, nyala) { imm.showInputMethodPicker() }
        Langkah("Izinin mik", "Cuma buat ngomong jadi teks. Boleh dilewatin.", mik, true) { izin.launch(Manifest.permission.RECORD_AUDIO) }
    } }
}
@Composable private fun Langkah(a: String, b: String, beres: Boolean, bisa: Boolean, f: () -> Unit) { val w = LW.current
    Row(Modifier.fillMaxWidth().alpha(if (bisa || beres) 1f else .45f).padding(vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) { Text(a, style = gaya(16)); if (!beres) Text(b, style = gaya(13), color = w.redup) }; Spacer(Modifier.width(12.dp))
        if (beres) IkonC("selesai", w.aksen, "Beres") else Tekan("Buka", bisa, f = f) } }

// ---- tema
@OptIn(ExperimentalLayoutApi::class)
@Composable private fun TabTema(v: Int) {
    val c = LocalContext.current; val w = LW.current; val buatan = remember(v) { Setelan.daftarBuatan() }; val t = remember(v) { Setelan.temaAktif() }
    Petak(150.dp, buatan + Tema.SIAP) { m -> MiniTema(m, m.id == t.id) { Setelan.tema = m.id } }
    val punyaku = buatan.any { it.id == t.id }
    Kartu {
        Row(verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) { Text("Atur ${t.nama}", style = gaya(19, true)); if (!punyaku) Text("Begitu diubah, otomatis jadi tema baru punyamu.", style = gaya(13), color = w.redup) }
            if (punyaku) Tekan("Hapus", isi = false) { Setelan.simpanBuatan(buatan.filter { it.id != t.id }); Setelan.tema = Tema.SIAP[0].id } }
        if (punyaku) { var n by remember(t.id) { mutableStateOf(t.nama) }; BasicTextField(n, { n = it.take(24); if (n.isNotBlank()) Setelan.ubahTema { q -> q.copy(nama = n) } }, singleLine = true, textStyle = gaya(16).copy(color = w.tinta), cursorBrush = SolidColor(w.aksen), modifier = Modifier.padding(top = 10.dp).fillMaxWidth().border(1.5.dp, w.garis, RoundedCornerShape(9.dp)).padding(12.dp).semantics { contentDescription = "Nama tema" }) }
        Judul("Warna")
        var pilih by remember { mutableStateOf<String?>(null) }
        val daftar = listOf<Triple<String, Int, (Tema, Int) -> Tema>>(Triple("Tombol", t.tombol) { q, x -> q.copy(tombol = x) }, Triple("Huruf", t.teks) { q, x -> q.copy(teks = x) }, Triple("Tombol khusus", t.khusus) { q, x -> q.copy(khusus = x) }, Triple("Ikon khusus", t.teksKhusus) { q, x -> q.copy(teksKhusus = x) },
            Triple("Latar atas", t.latar) { q, x -> q.copy(latar = x, foto = "") }, Triple("Latar bawah", t.latar2) { q, x -> q.copy(latar2 = x, foto = "") }, Triple("Enter", t.aksen) { q, x -> q.copy(aksen = x, teksAksen = if (Tema.lum(x) > .55) 0xFF10151A.toInt() else -1) }, Triple("Bayangan", t.bayang) { q, x -> q.copy(bayang = x) })
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { daftar.forEach { (n, x, _) -> Row(Modifier.clip(RoundedCornerShape(9.dp)).border(1.5.dp, w.garis, RoundedCornerShape(9.dp)).clickable { pilih = n }.padding(horizontal = 10.dp, vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) { Box(Modifier.size(24.dp).clip(RoundedCornerShape(6.dp)).background(Color(x)).border(1.dp, w.garis, RoundedCornerShape(6.dp))); Spacer(Modifier.width(8.dp)); Text(n, style = gaya(14)) } } }
        pilih?.let { n -> val (_, x, f) = daftar.first { it.first == n }; PilihWarna(n, x, { pilih = null }) { y -> Setelan.ubahTema { f(it, y) } } }
        Judul("Bentuk")
        Geser("Sudut tombol", t.sudut, 0f..40f) { x -> Setelan.ubahTema { it.copy(sudut = x) } }
        Geser("Tebal tombol", t.dalam, 0f..8f) { x -> Setelan.ubahTema { it.copy(dalam = x, bayang = if (it.bayang == 0) 0xFF0C1015.toInt() else it.bayang) } }
        Geser("Jarak ke samping", t.jarakX, 1f..14f) { x -> Setelan.ubahTema { it.copy(jarakX = x) } }
        Geser("Jarak ke bawah", t.jarakY, 2f..18f) { x -> Setelan.ubahTema { it.copy(jarakY = x) } }
        Saklar("Lampu RGB jalan", "Warna hurufnya muter terus", t.rgb) { x -> Setelan.ubahTema { it.copy(rgb = x) } }
        Pilihan("Tata letak", listOf("ios" to "Kayak iPhone", "android" to "Kayak Android"), t.gaya) { x -> Setelan.ubahTema { it.copy(gaya = x) } }
        Judul("Font tombol")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { Huruf.NAMA.forEach { (k, n) -> Text(n, fontFamily = remember(k) { FontFamily(Huruf.ambil(c, k)) }, fontSize = 16.sp, color = if (t.huruf == k) w.diAksen else w.tinta, modifier = Modifier.clip(RoundedCornerShape(9.dp)).background(if (t.huruf == k) w.aksen else w.latar).clickable { Setelan.ubahTema { it.copy(huruf = k) } }.padding(horizontal = 13.dp, vertical = 10.dp)) } }
        Judul("Foto latar")
        val foto = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { u -> u?.let { runCatching { val b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.contentResolver, it)) { d, i, _ -> val s = maxOf(1f, i.size.width / 1400f); d.setTargetSize((i.size.width / s).toInt(), (i.size.height / s).toInt()); d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE }
            val f = File(c.filesDir, "latar-${System.currentTimeMillis()}.jpg"); f.outputStream().use { o -> b.compress(Bitmap.CompressFormat.JPEG, 86, o) }; Setelan.ubahTema { q -> q.copy(foto = f.path) } } } }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Tekan(if (t.foto.isEmpty()) "Pilih foto" else "Ganti foto") { foto.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }; if (t.foto.isNotEmpty()) Tekan("Buang foto", isi = false) { Setelan.ubahTema { it.copy(foto = "") } } }
        if (t.foto.isNotEmpty()) Geser("Redupin foto", t.redup.toFloat(), 0f..80f) { x -> Setelan.ubahTema { it.copy(redup = x.toInt()) } }
    }
}

@Composable private fun MiniTema(m: Tema, aktif: Boolean, f: () -> Unit) { val w = LW.current; val c = LocalContext.current
    Column(Modifier.clip(RoundedCornerShape(12.dp)).clickable(onClickLabel = "Pakai ${m.nama}") { f() }.padding(3.dp)) {
        val tf = remember(m.huruf) { Huruf.ambil(c, m.huruf) }; val p = remember { android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { textAlign = android.graphics.Paint.Align.CENTER } }
        val foto = remember(m.foto) { if (m.foto.isEmpty()) null else runCatching { android.graphics.BitmapFactory.decodeFile(m.foto, android.graphics.BitmapFactory.Options().apply { inSampleSize = 4 })?.asImageBitmap() }.getOrNull() }
        Canvas(Modifier.fillMaxWidth().aspectRatio(1.75f).clip(RoundedCornerShape(10.dp)).border(if (aktif) 3.dp else 1.dp, if (aktif) w.aksen else w.garis, RoundedCornerShape(10.dp))) {
            drawRect(Brush.verticalGradient(listOf(Color(m.latar), Color(m.latar2)))); foto?.let { val s = maxOf(size.width / it.width, size.height / it.height); drawImage(it, dstOffset = IntOffset(((size.width - it.width * s) / 2).toInt(), ((size.height - it.height * s) / 2).toInt()), dstSize = IntSize((it.width * s).toInt(), (it.height * s).toInt())); drawRect(Color.Black.copy(alpha = m.redup / 100f)) }
            val u = size.width / 6.6f; val h = size.height / 3.7f; val g = u * .09f + m.jarakX.dp.toPx() * .18f; val dl = m.dalam.dp.toPx() * .55f; val r = CornerRadius(minOf(m.sudut.dp.toPx() * .7f, h * .42f))
            listOf("KETIK", "ASDF", " ").forEachIndexed { i, b -> var x = (size.width - (if (i == 2) 5.4f else b.length.toFloat()) * u) / 2; val y = h * .35f + i * h
                val kunci = if (i == 2) listOf(1.1f to "k", 2.9f to "s", 1.4f to "e") else b.map { 1f to it.toString() }
                kunci.forEachIndexed { n, (l, s) -> val isi = when (s) { "k" -> m.khusus; "e" -> m.aksen; else -> m.tombol }; val a = Offset(x + g, y + g); val z = Size(l * u - 2 * g, h - 2 * g)
                    if (m.dalam > 0) drawRoundRect(Color(m.bayang), a + Offset(0f, dl), z, r); drawRoundRect(Color(isi), a, z, r); if (m.garis != 0) drawRoundRect(if (m.rgb) Color.hsl(((i * 60 + n * 55) % 360).toFloat(), .95f, .62f) else Color(m.garis), a, z, r, style = Stroke(1.dp.toPx()))
                    if (s.length == 1 && s[0].isUpperCase()) { p.typeface = tf; p.textSize = h * .46f; p.color = if (m.rgb) Color.hsl(((i * 60 + n * 55) % 360).toFloat(), .95f, .65f).toArgb() else m.teks; drawContext.canvas.nativeCanvas.drawText(s, a.x + z.width / 2, a.y + z.height / 2 - (p.ascent() + p.descent()) / 2, p) }
                    x += l * u } } }
        Text(m.nama, style = gaya(14, aktif), maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(4.dp, 6.dp)) } }

@Composable private fun PilihWarna(n: String, awal: Int, tutup: () -> Unit, ganti: (Int) -> Unit) { val w = LW.current
    val a = remember { FloatArray(3).also { android.graphics.Color.colorToHSV(awal, it) } }
    var h by remember { mutableFloatStateOf(a[0]) }; var s by remember { mutableFloatStateOf(a[1]) }; var v by remember { mutableFloatStateOf(a[2]) }
    val x = android.graphics.Color.HSVToColor(floatArrayOf(h, s, v)); var hex by remember { mutableStateOf("%06X".format(awal and 0xFFFFFF)) }
    fun pakai() { hex = "%06X".format(android.graphics.Color.HSVToColor(floatArrayOf(h, s, v)) and 0xFFFFFF) }
    Dialog(tutup) { Column(Modifier.clip(RoundedCornerShape(16.dp)).background(w.kartu).padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(n, style = gaya(19, true))
        Canvas(Modifier.fillMaxWidth().height(170.dp).clip(RoundedCornerShape(10.dp)).pointerInput(Unit) { awaitEachGesture { var e = awaitFirstDown(); while (true) { s = (e.position.x / size.width).coerceIn(0f, 1f); v = 1 - (e.position.y / size.height).coerceIn(0f, 1f); pakai(); e.consume(); val q = awaitPointerEvent().changes.first(); if (!q.pressed) break; e = q } } }) {
            drawRect(Color.hsv(h, 1f, 1f)); drawRect(Brush.horizontalGradient(listOf(Color.White, Color.Transparent))); drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color.Black))); val o = Offset(s * size.width, (1 - v) * size.height); drawCircle(Color.Black, 11.dp.toPx(), o, style = Stroke(5.dp.toPx())); drawCircle(Color.White, 11.dp.toPx(), o, style = Stroke(2.5.dp.toPx())) }
        Canvas(Modifier.fillMaxWidth().height(34.dp).clip(RoundedCornerShape(10.dp)).pointerInput(Unit) { awaitEachGesture { var e = awaitFirstDown(); while (true) { h = (e.position.x / size.width).coerceIn(0f, 1f) * 359f; pakai(); e.consume(); val q = awaitPointerEvent().changes.first(); if (!q.pressed) break; e = q } } }) {
            drawRect(Brush.horizontalGradient((0..6).map { Color.hsv(it * 60f % 360, 1f, 1f) })); drawRoundRect(Color.White, Offset((h / 359f * size.width - 4.dp.toPx()).coerceIn(0f, size.width - 8.dp.toPx()), 0f), Size(8.dp.toPx(), size.height), CornerRadius(4.dp.toPx())) }
        Row(verticalAlignment = Alignment.CenterVertically) { Box(Modifier.size(40.dp).clip(RoundedCornerShape(9.dp)).background(Color(x)).border(1.dp, w.garis, RoundedCornerShape(9.dp))); Spacer(Modifier.width(10.dp)); Text("#", style = gaya(17))
            BasicTextField(hex, { q -> hex = q.uppercase().filter { it in "0123456789ABCDEF" }.take(6); if (hex.length == 6) { android.graphics.Color.colorToHSV(0xFF000000.toInt() or hex.toInt(16), a); h = a[0]; s = a[1]; v = a[2] } }, singleLine = true, textStyle = gaya(17).copy(color = w.tinta), cursorBrush = SolidColor(w.aksen), modifier = Modifier.width(90.dp).semantics { contentDescription = "Kode warna" })
            Spacer(Modifier.weight(1f)); Tekan("Pakai") { ganti(x); tutup() } } } } }

// ---- suara
@Composable private fun Switchnya(b: BungkusSuara, u: Dp) = Canvas(Modifier.size(u)) { // batang switch dilihat dari atas
    val s = size.width; val k = Color(b.warna); drawRoundRect(Color(0xFF20262D), Offset(0f, 0f), size, CornerRadius(s * .16f)); drawRoundRect(Color(0xFF38414B), Offset(s * .07f, s * .07f), Size(s * .86f, s * .86f), CornerRadius(s * .12f))
    drawRoundRect(lerp(k, Color.Black, .28f), Offset(s * .22f, s * .24f), Size(s * .56f, s * .56f), CornerRadius(s * .1f)); drawRoundRect(k, Offset(s * .22f, s * .2f), Size(s * .56f, s * .56f), CornerRadius(s * .1f))
    val p = lerp(k, Color.White, .45f); drawRect(p, Offset(s * .31f, s * .44f), Size(s * .38f, s * .08f)); drawRect(p, Offset(s * .46f, s * .29f), Size(s * .08f, s * .38f)) }

@Composable private fun TabSuara(v: Int) { val c = LocalContext.current; val w = LW.current; val sc = rememberCoroutineScope()
    Kartu { Saklar("Suara ketikan", null, remember(v) { Setelan.bunyi }) { Setelan.bunyi = it }; Geser("Volume", remember(v) { Setelan.volume }.toFloat(), 0f..100f) { Setelan.volume = it.toInt(); Suara.siapkan(c); Suara.tekan(Suara.Jenis.HURUF, it.toInt()) }
        Saklar("Bunyi pas tombol dilepas", "Biar kedengeran tek-tak kayak aslinya", remember(v) { Setelan.bunyiLepas }) { Setelan.bunyiLepas = it }; Saklar("Diem kalau HP mode senyap", null, remember(v) { Setelan.ikutSenyap }) { Setelan.ikutSenyap = it }
        Geser("Getar", remember(v) { Setelan.getar }.toFloat(), 0f..40f, { if (it < 1) "mati" else "${it.toInt()} ms" }) { Setelan.getar = it.toInt() } }
    Petak(210.dp, BungkusSuara.SEMUA) { b -> val on = Setelan.suara == b.id
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(if (on) w.aksen else w.kartu).clickable(role = Role.RadioButton) { Setelan.suara = b.id; Suara.siapkan(c, b.id); sc.launch { for ((j, n) in listOf(Suara.Jenis.HURUF to 1, Suara.Jenis.HURUF to 4, Suara.Jenis.HURUF to 2, Suara.Jenis.SPASI to 0, Suara.Jenis.ENTER to 0)) { Suara.tekan(j, n); delay(70); Suara.lepas(j, n); delay(75) } } }.padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            Switchnya(b, 42.dp); Spacer(Modifier.width(12.dp)); Column { Text(b.nama, style = gaya(16, on), color = if (on) w.diAksen else w.tinta); Text(b.ket, style = gaya(13), color = if (on) w.diAksen else w.redup) } } }
    Text("MX Blue, Brown, Red, Black, Topre, Oreo, dan Crystal Purple dari Mechvibes oleh Hai Nguyen (CC BY 4.0). Switch lainnya dari kbsim oleh Thomas Lai (MIT). Laptop, gelembung, dan kayu dari rekaman CC0. Gaya iPhone bikinan sendiri, bukan file Apple.", style = gaya(12), color = w.redup)
}

// ---- ketikan
@Composable private fun TabKetikan(v: Int) { val w = LW.current
    Kartu { Judul("Papan", true); Geser("Tinggi", remember(v) { Setelan.tinggi }.toFloat(), 70f..140f, { "${it.toInt()}%" }) { Setelan.tinggi = it.toInt() }
        Pilihan("Susunan", listOf("qwerty" to "QWERTY", "qwertz" to "QWERTZ", "azerty" to "AZERTY"), remember(v) { Setelan.susunan }) { Setelan.susunan = it }
        Saklar("Baris angka", null, remember(v) { Setelan.barisAngka }) { Setelan.barisAngka = it }; Saklar("Papan dibelah dua", "Enak buat jempol di tablet", remember(v) { Setelan.belah }) { Setelan.belah = it }; Saklar("Balon huruf pas dipencet", "Cuma di HP, di tablet gak perlu", remember(v) { Setelan.gelembung }) { Setelan.gelembung = it } }
    Kartu { Judul("Bantuan ngetik", true); Saklar("Saran kata", "Indonesia dan Inggris, termasuk bahasa gaul", remember(v) { Setelan.saran }) { Setelan.saran = it }; Saklar("Benerin typo otomatis", null, remember(v) { Setelan.koreksi }) { Setelan.koreksi = it }
        Saklar("Huruf besar di awal kalimat", null, remember(v) { Setelan.kapital }) { Setelan.kapital = it }; Saklar("Spasi dua kali jadi titik", null, remember(v) { Setelan.titikGanda }) { Setelan.titikGanda = it }
        Saklar("Simpan riwayat salinan", "Di HP ini aja, ilang sendiri abis sehari kecuali disemat. Kata sandi gak dicatat kalau aplikasinya nandain", remember(v) { Setelan.simpanSalinan }) { Setelan.simpanSalinan = it }
        Spacer(Modifier.height(6.dp)); Tekan("Lupain kata yang dipelajari", isi = false) { Kamus.lupakan() } }
    Text("Geser jari di tombol spasi buat mindahin kursor. Tahan huruf buat aksen dan simbol. Tahan hapus buat ngilangin sekata sekata.", style = gaya(13), color = w.redup)
}

// ---- keyboard fisik
@Composable private fun TabFisik(v: Int) { val c = LocalContext.current; val w = LW.current; val k = LocalConfiguration.current; val ada = k.keyboard == android.content.res.Configuration.KEYBOARD_QWERTY && k.hardKeyboardHidden == android.content.res.Configuration.HARDKEYBOARDHIDDEN_NO
    Kartu { Text(if (ada) "Keyboard fisik kesambung" else "Belum ada keyboard fisik", style = gaya(19, true)); Text(if (ada) "Coba ketik di bawah, bunyinya ngikutin suara yang kamu pilih." else "Sambungin lewat Bluetooth atau USB, langsung kebaca sendiri.", style = gaya(14), color = w.redup)
        var x by rememberSaveable { mutableStateOf("") }; BasicTextField(x, { x = it }, textStyle = gaya(17).copy(color = w.tinta), cursorBrush = SolidColor(w.aksen), modifier = Modifier.padding(top = 10.dp).fillMaxWidth().border(1.5.dp, w.garis, RoundedCornerShape(9.dp)).padding(13.dp), decorationBox = { q -> if (x.isEmpty()) Text("Coba ketik di sini", style = gaya(17), color = w.redup); q() })
        Spacer(Modifier.height(6.dp)); Saklar("Bunyiin keyboard fisik", null, remember(v) { Setelan.fisikBunyi }) { Setelan.fisikBunyi = it }
        Pilihan("Yang muncul di layar", listOf("bar" to "Bar kecil", "penuh" to "Papan penuh", "sembunyi" to "Gak ada"), remember(v) { Setelan.fisik }) { Setelan.fisik = it }
        Text(when (remember(v) { Setelan.fisik }) { "bar" -> "Cuma satu baris isi translate, emoji, font, dan suara."; "penuh" -> "Papan ketik layar tetep muncul."; else -> "Layarnya bersih, suaranya tetep bunyi. Pintasan Alt tetep jalan." }, style = gaya(13), color = w.redup) }
    Kartu { Judul("Pintasan", true); listOf("Alt + T" to "Translate", "Alt + E" to "Emoji", "Alt + V" to "Salinan", "Alt + F" to "Font", "Alt + M" to "Ngomong jadi teks", "Alt + B" to "Teks jadi suara").forEach { (a, b) -> Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) { Text(b, style = gaya(15), modifier = Modifier.weight(1f)); Text(a, style = gaya(14), modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(w.latar).padding(9.dp, 5.dp)) } } }
    Kartu { Judul("Bunyi di semua aplikasi", true); var cek by remember { mutableIntStateOf(0) }; LaunchedEffect(Unit) { while (true) { delay(1000); cek++ } }
        Text("Tanpa ini, bunyinya nyala pas kamu ngetik di kolom teks. Kalau mau bunyi juga di game atau aplikasi tanpa kolom ketik, nyalain Ketikin di Aksesibilitas. Izin itu bisa ngeliat tombol yang dipencet, dan di sini cuma dipakai buat milih suara. Boleh dilewatin.", style = gaya(14), color = w.redup); Spacer(Modifier.height(10.dp))
        if (remember(cek) { FisikService.hidup }) Text("Udah nyala", style = gaya(15), color = w.aksen) else Tekan("Buka Aksesibilitas", isi = false) { c.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) } }
}

// ---- bahasa
@OptIn(ExperimentalLayoutApi::class)
@Composable private fun TabBahasa(v: Int) { val c = LocalContext.current; val w = LW.current; val huruf: @Composable (String, String, List<Pair<String, String>>, (String) -> Unit) -> Unit = { n, a, l, f -> Judul(n); FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { l.forEach { (k, x) -> Keping(x, a == k) { f(k) } } } }
    Kartu { Judul("Translate", true); Text("Pencet ikon translate di atas papan, ketik pakai bahasamu, yang masuk ke chat udah bahasa lain. Jalannya di HP kamu sendiri, tiap bahasa ngunduh sekitar 30 MB sekali aja.", style = gaya(14), color = w.redup)
        var semua by remember { mutableStateOf(false) }; val l = Terjemah.BAHASA.let { if (semua) it else it.take(11) }.map { it to Terjemah.nama(it) }
        huruf("Bahasamu", remember(v) { Setelan.dari }, listOf("auto" to "Deteksi") + l) { Setelan.dari = it }; huruf("Jadiin", remember(v) { Setelan.ke }, l) { Setelan.ke = it }; Spacer(Modifier.height(10.dp)); Tekan(if (semua) "Ringkesin" else "Semua ${Terjemah.BAHASA.size} bahasa", isi = false) { semua = !semua }
        Text("Powered by Google Translate", style = gaya(12), color = w.redup, modifier = Modifier.padding(top = 10.dp)) }
    Kartu { Judul("Ngomong jadi teks", true); Text("Pakai pengenal suara Google di HP kamu, jadi suaranya diproses sama Google.", style = gaya(14), color = w.redup); huruf("Bahasa", remember(v) { Setelan.dikte }, Akar.BAHASA_SUARA) { Setelan.dikte = it } }
    Kartu { Judul("Teks jadi suara", true); Text("Ketik di WhatsApp, pencet ikon speaker, terus Kirim ke WhatsApp. Suaranya jadi file audio, tinggal pilih chatnya.", style = gaya(14), color = w.redup); huruf("Bahasa", remember(v) { Setelan.bacaBahasa }, Akar.BAHASA_SUARA) { Setelan.bacaBahasa = it; Setelan.bacaSuara = "" }
        Spacer(Modifier.height(10.dp)); Tekan("Atur suara di HP", isi = false) { runCatching { c.startActivity(Intent("com.android.settings.TTS_SETTINGS")) } } }
}

// ---- contoh papan yang bisa dipencet
@Composable private fun Contoh(v: Int, skala: Float) { val w = LW.current; val c = LocalContext.current; var x by remember { mutableStateOf("") }
    val t = remember(v) { Setelan.temaAktif() }; val kunci = remember(v) { listOf(t, Setelan.tinggi, Setelan.belah, Setelan.barisAngka, Setelan.susunan) }
    LaunchedEffect(Unit) { Suara.siapkan(c) }
    Column(Modifier.fillMaxWidth()) {
        Text(x.ifEmpty { "Coba pencet papannya" }, style = gaya(16), color = if (x.isEmpty()) w.redup else w.tinta, maxLines = 1, softWrap = false, overflow = TextOverflow.StartEllipsis, modifier = Modifier.padding(horizontal = 20.dp, vertical = 8.dp))
        key(kunci) { AndroidView(factory = { q -> val g = Gelembung(q, t); val p = Papan(q, t, g, object : Pendengar { override fun ketik(s: String) { x += s }; override fun spasi() { x += " " }; override fun hapus() { x = x.dropLast(1) }; override fun hapusKata() { x = "" }; override fun enter() { x = "" }; override fun emoji() {}; override fun geser(n: Int) {} }, skala)
            object : android.widget.FrameLayout(q) { override fun onMeasure(a: Int, b: Int) { p.measure(a, 0); val h = p.measuredHeight + (10 * resources.displayMetrics.density).toInt(); g.measure(MeasureSpec.makeMeasureSpec(MeasureSpec.getSize(a), MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(h, MeasureSpec.EXACTLY)); setMeasuredDimension(MeasureSpec.getSize(a), h) }
                override fun onLayout(ch: Boolean, l: Int, a: Int, r: Int, b: Int) { p.layout(0, b - a - p.measuredHeight, r - l, b - a); g.layout(0, 0, r - l, b - a) } }.apply { background = LatarTema(t); clipToOutline = true; addView(p); addView(g) } }, modifier = Modifier.fillMaxWidth().clip(if (skala > .8f) RoundedCornerShape(16.dp) else RectangleShape)) } }
}

// ---- bahan
@Composable private fun Kartu(isi: @Composable ColumnScope.() -> Unit) = Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(LW.current.kartu).padding(16.dp), content = isi)
@Composable private fun Judul(x: String, atas: Boolean = false) = Text(x, style = gaya(if (atas) 19 else 15, atas), color = if (atas) LW.current.tinta else LW.current.redup, modifier = Modifier.padding(top = if (atas) 0.dp else 16.dp, bottom = 8.dp))
@Composable private fun <A> Petak(min: Dp, l: List<A>, isi: @Composable (A) -> Unit) = BoxWithConstraints { val n = maxOf(1, (maxWidth / min).toInt()).let { if (min < 200.dp) maxOf(2, it) else it }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { l.chunked(n).forEach { b -> Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { b.forEach { Box(Modifier.weight(1f)) { isi(it) } }; repeat(n - b.size) { Spacer(Modifier.weight(1f)) } } } } }
@Composable private fun Tekan(x: String, bisa: Boolean = true, isi: Boolean = true, f: () -> Unit) { val w = LW.current; val i = remember { MutableInteractionSource() }; val t by i.collectIsPressedAsState(); val y by animateDpAsState(if (t) 3.dp else 0.dp, spring(stiffness = 1400f), label = "")
    val dasar = if (isi) w.aksen else w.latar; Box(Modifier.alpha(if (bisa) 1f else .5f).clip(RoundedCornerShape(10.dp)).background(lerp(dasar, Color.Black, .28f)).clickable(i, null, enabled = bisa, role = Role.Button, onClick = f)) { Text(x, style = gaya(15), color = if (isi) w.diAksen else w.tinta, modifier = Modifier.offset(y = y).padding(bottom = 3.dp).clip(RoundedCornerShape(10.dp)).background(dasar).padding(horizontal = 16.dp, vertical = 11.dp)) } }
@Composable private fun Keping(x: String, on: Boolean, f: () -> Unit) { val w = LW.current; Text(x, style = gaya(14), color = if (on) w.diAksen else w.tinta, modifier = Modifier.clip(RoundedCornerShape(9.dp)).background(if (on) w.aksen else w.latar).clickable(role = Role.RadioButton, onClick = f).padding(horizontal = 12.dp, vertical = 11.dp)) }
@Composable private fun Pilihan(n: String, l: List<Pair<String, String>>, a: String, f: (String) -> Unit) { Judul(n); Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState()).padding(bottom = 6.dp)) { l.forEach { (k, x) -> Keping(x, a == k) { f(k) } } } }
@Composable private fun Saklar(n: String, ket: String?, on: Boolean, f: (Boolean) -> Unit) { val w = LW.current; Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).toggleable(on, role = Role.Switch, onValueChange = f).padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) { Column(Modifier.weight(1f)) { Text(n, style = gaya(16)); ket?.let { Text(it, style = gaya(13), color = w.redup) } }; Spacer(Modifier.width(10.dp)); Switch(on, null, colors = SwitchDefaults.colors(checkedTrackColor = w.aksen, checkedThumbColor = w.diAksen, uncheckedTrackColor = w.latar, uncheckedThumbColor = w.redup, uncheckedBorderColor = w.redup)) } }
@Composable private fun Geser(n: String, v: Float, r: ClosedFloatingPointRange<Float>, tulis: (Float) -> String = { "${it.toInt()}" }, f: (Float) -> Unit) { val w = LW.current; var x by remember(v) { mutableFloatStateOf(v) }
    Column(Modifier.padding(top = 6.dp)) { Row { Text(n, style = gaya(16), modifier = Modifier.weight(1f)); Text(tulis(x), style = gaya(14), color = w.redup) }; Slider(x.coerceIn(r), { x = it }, valueRange = r, onValueChangeFinished = { f(x) }, colors = SliderDefaults.colors(thumbColor = w.aksen, activeTrackColor = w.aksen, inactiveTrackColor = w.garis), modifier = Modifier.semantics { contentDescription = n }) } }
@Composable private fun IkonC(n: String, w: Color, ket: String) = Canvas(Modifier.size(26.dp).semantics { contentDescription = ket }) { Ikon.gambar(drawContext.canvas.nativeCanvas, n, size.width / 2, size.height / 2, size.width, w.toArgb(), tebal = 2.4f) }
