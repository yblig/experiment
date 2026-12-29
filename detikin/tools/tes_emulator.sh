#!/usr/bin/env bash
# Nyalain overlay di emulator, foto di beberapa keadaan, cek jam & crash.
mkdir -p hasil; P=com.yblig.detikin
foto() { adb exec-out screencap -p > "hasil/$1.png"; }
adb install -r detikin/android/app/build/outputs/apk/release/app-release.apk
adb shell settings put global auto_time 0; adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 8; foto 1-buka
adb shell settings put secure enabled_accessibility_services $P/$P.OverlayService
adb shell settings put secure accessibility_enabled 1; sleep 5; foto 2-nyala
adb shell dumpsys battery unplug; adb shell dumpsys battery set level 39; sleep 6
adb shell dumpsys battery set level 38; sleep 6
adb shell input keyevent HOME; sleep 3; foto 3-home
date -u +%s.%N; adb shell date -u +%s
adb shell am start -a android.settings.SETTINGS; sleep 4; foto 4-setelan; sleep 1; foto 4b-setelan
adb shell cmd statusbar expand-notifications; sleep 2; foto 5-notif; adb shell cmd statusbar collapse
adb shell am start -n $P/.MainActivity; sleep 4; foto 6-app
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 4; foto 7-putar
adb shell settings put system user_rotation 0; sleep 2
adb shell dumpsys window windows | grep -A3 -E 'Window #.*(Detikin|StatusBar)' > hasil/window.txt
adb shell dumpsys batteryproperties > hasil/baterai.txt 2>&1
adb logcat -d > hasil/log.txt
if grep -q "FATAL EXCEPTION" hasil/log.txt; then grep -A20 "FATAL EXCEPTION" hasil/log.txt; exit 1; fi
grep -q Detikin hasil/window.txt && echo OVERLAY ADA
