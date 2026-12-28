package com.yblig.jarvis

import android.app.*
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

/** Yang bikin Jarvis tetep denger walau app-nya ditutup. */
class JarvisService : Service() {
    companion object {
        @Volatile var hidup = false
        fun nyala(c: Context): Boolean { if (c.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != 0) return false; Setelan["aktif"] = "1"; return try { c.startForegroundService(Intent(c, JarvisService::class.java)); true } catch (e: Exception) { false } }
        fun mati(c: Context) { Setelan["aktif"] = "0"; c.stopService(Intent(c, JarvisService::class.java)); Tampilan.sembunyi(); Jarvis.kabar() }
        fun kanal(c: Context) { val nm = c.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel("nunggu", "Jarvis lagi dengerin", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
            nm.createNotificationChannel(NotificationChannel("alarm", "Alarm dan timer", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null) })
            nm.createNotificationChannel(NotificationChannel("ingat", "Pengingat", NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null) }) }
        fun buka(c: Context, x: Intent.() -> Unit = {}) = PendingIntent.getActivity(c, x.hashCode(), Intent(c, MainActivity::class.java).apply(x), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        Setelan.init(this); kanal(this)
        when (i?.action) { "mati" -> { mati(this); return START_NOT_STICKY }; "denger" -> Jarvis.dengar() }
        val n = Notification.Builder(this, "nunggu").setSmallIcon(R.drawable.ic_notif).setContentTitle("Jarvis nungguin").setContentText("Bilang \"Hey Jarvis\"").setOngoing(true).setContentIntent(buka(this))
            .addAction(Notification.Action.Builder(null, "Ngomong", PendingIntent.getService(this, 1, Intent(this, JarvisService::class.java).setAction("denger"), PendingIntent.FLAG_IMMUTABLE)).build())
            .addAction(Notification.Action.Builder(null, "Tidurin", PendingIntent.getService(this, 2, Intent(this, JarvisService::class.java).setAction("mati"), PendingIntent.FLAG_IMMUTABLE)).build()).build()
        try { if (Build.VERSION.SDK_INT >= 30) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE) else startForeground(7, n) } catch (e: Exception) { android.util.Log.w("Jarvis", "fgs", e); stopSelf(); return START_NOT_STICKY }
        hidup = true; Jarvis.kuping.mulai(); Jarvis.kabar(); return START_STICKY
    }
    override fun onDestroy() { hidup = false; Jarvis.kuping.berhenti(); Suara.stop(); Jarvis.kabar(); super.onDestroy() }
}

/** Abis tablet nyala: alarm dipasang lagi, terus kasih notif buat bangunin Jarvis (Android ngelarang mic nyala sendiri abis boot). */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Setelan.init(c); Alarm.pasang(c)
        if (i.action == Intent.ACTION_BOOT_COMPLETED && Setelan.on("aktif")) { JarvisService.kanal(c); c.getSystemService(NotificationManager::class.java).notify(8, Notification.Builder(c, "ingat").setSmallIcon(R.drawable.ic_notif).setContentTitle("Ketuk buat bangunin Jarvis").setContentText("Abis itu tinggal panggil Hey Jarvis lagi").setAutoCancel(true).setContentIntent(JarvisService.buka(c)).build()) }
    }
}
