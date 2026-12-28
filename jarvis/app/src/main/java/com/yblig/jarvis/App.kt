package com.yblig.jarvis
class App : android.app.Application() { override fun onCreate() { super.onCreate(); Setelan.init(this) } }
