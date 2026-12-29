package com.yblig.ketikin

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.KeyEvent
import android.view.accessibility.AccessibilityEvent

/** Opsional: bunyiin keyboard fisik di semua aplikasi. Cuma milih suara dari kode tombol, gak nyimpen apa pun. */
class FisikService : AccessibilityService() {
    override fun onServiceConnected() { hidup = true; Suara.siapkan(this) }
    override fun onUnbind(intent: Intent?): Boolean { hidup = false; return super.onUnbind(intent) }
    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}
    override fun onKeyEvent(e: KeyEvent): Boolean {
        if (Setelan.fisikBunyi && e.repeatCount == 0) Suara.jenis(e.keyCode)?.let { Suara.siapkan(this); if (e.action == KeyEvent.ACTION_DOWN) Suara.tekan(it, e.keyCode) else Suara.lepas(it, e.keyCode) }
        return false
    }
    companion object { @Volatile var hidup = false }
}
