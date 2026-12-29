package com.yblig.ketikin

import android.app.Application

class App : Application() {
    override fun onCreate() { super.onCreate(); Setelan.mulai(this) }
}
