package com.yblig.jarvis

import android.app.*
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.*
import android.view.Gravity
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import com.yblig.jarvis.brain.Perintah
import com.yblig.jarvis.brain.Store
import org.json.JSONObject

object Alarm {
    private fun pi(c: Context) = PendingIntent.getBroadcast(c, 77, Intent(c, AlarmReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    fun bisaPas(c: Context) = Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
    /** Pasang ke sistem buat yang paling deket. */
    fun pasang(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java); am.cancel(pi(c))
        val x = Setelan.store.list("alarm").filter { it.optBoolean("on", true) }.minByOrNull { it.getLong("at") } ?: return
        val t = maxOf(x.getLong("at"), System.currentTimeMillis() + 500)
        if (!bisaPas(c)) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi(c)); return }
        if (x.getString("kind") == "alarm") am.setAlarmClock(AlarmManager.AlarmClockInfo(t, JarvisService.buka(c)), pi(c)) else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi(c))
    }
}

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Setelan.init(c); JarvisService.kanal(c); val now = System.currentTimeMillis()
        for (x in Setelan.store.list("alarm").filter { it.optBoolean("on", true) && it.getLong("at") <= now + 1500 }) {
            val id = x.getInt("id"); val rep = x.optString("repeat"); val telat = now - x.getLong("at") > 30 * 60_000
            if (rep.isEmpty()) Setelan.store.del("alarm", id) else Setelan.store.upd("alarm", id) { it.put("at", Store.next(it.getLong("at"), rep, now + 1500)) }
            if (telat && x.getString("kind") != "remind") continue
            c.startForegroundService(Intent(c, Dering::class.java).putExtra("x", x.toString()))
        }
        Alarm.pasang(c); Jarvis.kabar()
    }
}

/** Bunyiin alarm/timer, atau bacain pengingat. */
class Dering : Service() {
    companion object { private var ini: Dering? = null; fun matiin() { ini?.stopSelf() } }
    private var mp: MediaPlayer? = null; private val h = Handler(Looper.getMainLooper())
    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, sid: Int): Int {
        Setelan.init(this); JarvisService.kanal(this)
        if (i?.action == "tunda") { val n = System.currentTimeMillis() + 5 * 60_000; Jarvis.otak.pasang("alarm", n, i.getStringExtra("t") ?: ""); stopSelf(); return START_NOT_STICKY }
        if (i == null || i.action == "stop") { stopSelf(); return START_NOT_STICKY }
        ini = this; val x = JSONObject(i.getStringExtra("x") ?: "{}"); val k = x.optString("kind"); val t = x.optString("text")
        val bunyi = k == "alarm" || k == "timer"
        val jdl = when (k) { "alarm" -> t.ifEmpty { "Bangun bos" }; "timer" -> if (t.isEmpty()) "Waktunya abis" else "Waktu $t abis"; "brief" -> "Info pagi"; else -> t }
        val p = PendingIntent.getActivity(this, 5, Intent(this, DeringActivity::class.java).putExtra("t", jdl).putExtra("k", k).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val b = Notification.Builder(this, if (bunyi) "alarm" else "ingat").setSmallIcon(R.drawable.ic_notif).setContentTitle(jdl).setContentText(if (bunyi) "Ketuk Matiin, atau bilang Hey Jarvis stop" else "Pengingat dari Jarvis").setContentIntent(p).setCategory(Notification.CATEGORY_ALARM).setAutoCancel(!bunyi)
        if (bunyi) b.setFullScreenIntent(p, true).setOngoing(true).addAction(Notification.Action.Builder(null, "Matiin", PendingIntent.getService(this, 6, Intent(this, Dering::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)).build())
        try { if (Build.VERSION.SDK_INT >= 30) startForeground(9, b.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(9, b.build()) } catch (e: Exception) { }
        if (bunyi) { bunyiin(); h.postDelayed({ stopSelf() }, 5 * 60_000L) }
        else { getSystemService(NotificationManager::class.java).notify(1000 + x.optInt("id"), b.build()); Thread { val s = if (k == "brief") Perintah.ringkas(Jarvis.otak, Setelan["bahasa"] == "en") else "Bos, waktunya $t."; Jarvis.umumin(s); Thread.sleep(2500); val bts = System.currentTimeMillis() + 60000; while (Suara.ngomong && System.currentTimeMillis() < bts) Thread.sleep(300); stopSelf() }.start() }
        return START_NOT_STICKY
    }
    private fun bunyiin() { try { val u = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        mp?.release(); mp = MediaPlayer().apply { setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()); setDataSource(this@Dering, u); isLooping = true; setVolume(.3f, .3f); prepare(); start() }
        for (n in 1..7) h.postDelayed({ try { mp?.setVolume(.3f + n * .1f, .3f + n * .1f) } catch (e: Exception) { } }, n * 2500L) } catch (e: Exception) { Jarvis.umumin("Bos, alarmnya bunyi.") } }
    override fun onDestroy() { h.removeCallbacksAndMessages(null); try { mp?.stop() } catch (e: Exception) { }; mp?.release(); mp = null; if (ini === this) ini = null; DeringActivity.tutup(); stopForeground(STOP_FOREGROUND_REMOVE); super.onDestroy() }
}

class DeringActivity : Activity() {
    companion object { private var ini: DeringActivity? = null; fun tutup() { ini?.finish() } }
    override fun onCreate(b: Bundle?) {
        super.onCreate(b); Setelan.init(this); ini = this
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }; window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val d = { v: Float -> Tampilan.dp(v) }
        val l = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(Color.parseColor("#1A1613")); setPadding(d(24f), d(24f), d(24f), d(24f)) }
        l.addView(TextView(this).apply { text = java.text.SimpleDateFormat("HH:mm", java.util.Locale.US).format(java.util.Date()); textSize = 96f; typeface = Tampilan.huruf(true); setTextColor(Tampilan.warna()); gravity = Gravity.CENTER })
        l.addView(TextView(this).apply { text = intent.getStringExtra("t"); textSize = 26f; typeface = Tampilan.huruf(); setTextColor(Color.parseColor("#F3EADB")); gravity = Gravity.CENTER; setPadding(0, 0, 0, d(48f)) })
        val r = LinearLayout(this).apply { gravity = Gravity.CENTER }
        fun tb(s: String, isi: Boolean, f: () -> Unit) = TextView(this).apply { text = s; textSize = 20f; typeface = Tampilan.huruf(true); gravity = Gravity.CENTER; minWidth = d(170f); minHeight = d(68f); setTextColor(Color.parseColor(if (isi) "#1A1613" else "#F3EADB")); background = GradientDrawable().apply { cornerRadius = d(34f).toFloat(); if (isi) setColor(Tampilan.warna()) else setColor(Color.parseColor("#3A332D")) }; setOnClickListener { f() } }
        if (intent.getStringExtra("k") == "alarm") r.addView(tb("Tunda 5 menit", false) { startService(Intent(this, Dering::class.java).setAction("tunda").putExtra("t", intent.getStringExtra("t"))); finish() }, LinearLayout.LayoutParams(-2, -2).apply { marginEnd = d(16f) })
        r.addView(tb("Matiin", true) { startService(Intent(this, Dering::class.java).setAction("stop")); finish() }); l.addView(r); setContentView(l)
    }
    override fun onDestroy() { if (ini === this) ini = null; super.onDestroy() }
}
