#!/bin/bash
# Dipanggil dari .github/workflows/jarvis-tes.yml
set -u; P=com.yblig.jarvis; cd "${GITHUB_WORKSPACE:-.}"; O=$PWD/hasil; mkdir -p $O
A="adb shell"; pot(){ adb exec-out screencap -p > $O/$1.png; }
uji(){ $A am start -n $P/.MainActivity --es uji "'$1'" >/dev/null; }
ntar(){ $A am start -n $P/.MainActivity --es uji "'$1'" --es ntar 1 >/dev/null; sleep 1; }   # dijalanin 4 detik lagi, pas app lain udah di depan
set_app(){ $A am start -a android.settings.SETTINGS >/dev/null; }
$A settings put global hide_error_dialogs 1; $A am crash com.google.android.apps.nexuslauncher; sleep 2; $A input keyevent HOME; sleep 5
adb install -g jarvis/app/build/outputs/apk/debug/app-debug.apk
$A pm grant $P android.permission.RECORD_AUDIO; $A pm grant $P android.permission.POST_NOTIFICATIONS
$A appops set $P SYSTEM_ALERT_WINDOW allow; $A appops set $P WRITE_SETTINGS allow
$A settings put secure enabled_accessibility_services $P/$P.LayarService; $A settings put secure accessibility_enabled 1
$A settings put global window_animation_scale 0; $A settings put system screen_off_timeout 1800000
adb push jarvis/w /data/local/tmp/w >/dev/null; adb push jarvis/tools/uji.pcm /data/local/tmp/ >/dev/null
$A run-as $P mkdir -p files/whisper; for f in tokens.txt encoder.onnx decoder.onnx; do $A "run-as $P cp /data/local/tmp/w/$f files/whisper/$f"; done; $A "run-as $P cp /data/local/tmp/uji.pcm files/uji.pcm"
python3 jarvis/tools/gemini_palsu.py > $O/gemini.txt 2>&1 &
adb logcat -c; $A am start -n $P/.MainActivity; sleep 8; pot 01-buka; sleep 14; set_app; sleep 7; pot 02-bangun-dari-app-lain; sleep 5; pot 03; sleep 14
uji "kapan candi borobudur dibangun"; sleep 14; pot 04-wiki
ntar "jam berapa sekarang"; set_app; sleep 6; pot 05-overlay; sleep 2
ntar "kasih aku cctv di yudistira"; set_app; sleep 14; pot 06-cctv-freeze; sleep 2
uji "cctv mode ngambang"; sleep 6
ntar "cctv taman yuwana asri"; set_app; sleep 16; pot 07-cctv-ngambang
ntar "ganti kamera"; set_app; sleep 9; uji "tutup cctv"; sleep 5
ntar "cctv tokyo"; set_app; sleep 16; pot 08-cctv-tokyo; uji "tutup cctv"; sleep 5
ntar "pencet battery"; set_app; sleep 8; pot 09-klik
ntar "kembali"; set_app; sleep 7
uji "key UJI"; sleep 2
ntar "tolong bukain halaman baterai di layar ini"; set_app; sleep 12; pot 10-agen
ntar "tolong reset pengaturan di layar ini"; set_app; sleep 12; pot 11-agen-nanya; sleep 28
$A input keyevent HOME; sleep 1; ntar "ini harus pencet mana"; set_app; sleep 7; pot 12-nuntun; $A input tap 460 1070; sleep 6; pot 13-abis-nuntun
uji "timer 5 detik"; sleep 1; $A input keyevent HOME; sleep 12; pot 14-timer; uji "stop"; sleep 3
$A input keyevent HOME; $A input keyevent SLEEP; sleep 1; $A input keyevent WAKEUP; $A wm dismiss-keyguard; sleep 1
uji "bikinin password"; sleep 6; uji "tambah telur sama susu ke daftar belanja"; sleep 5; uji "catat beli susu"; sleep 5; uji "bukain catatanku"; sleep 5; pot 15
$A dumpsys meminfo $P | head -40 > $O/memori.txt; $A dumpsys activity services $P > $O/service.txt
adb logcat -d -s Jarvis:* AndroidRuntime:E > $O/log.txt; adb logcat -d > $O/semua.txt
grep -E "JAWAB|DENGER|FATAL|kepanggil" $O/log.txt || true
! grep -q "FATAL EXCEPTION" $O/log.txt
