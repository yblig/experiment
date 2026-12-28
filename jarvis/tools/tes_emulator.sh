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
adb logcat -c; $A am start -n $P/.MainActivity; sleep 8; pot 01-buka; sleep 14; set_app; sleep 7; pot 02-bangun-dari-app-lain; sleep 5; pot 03; sleep 14
uji "bahasa indonesia"; sleep 5
ntar "kasih aku cctv di malioboro"; set_app; sleep 13; pot 04-malioboro; sleep 4; pot 05-malioboro-4-detik-kemudian
ntar "ganti kamera"; set_app; sleep 11; pot 06-ganti
uji "cctv mode ngambang"; sleep 6
ntar "cctv batu bulan"; set_app; sleep 22; pot 07-batubulan
ntar "cctv simpang tohpati"; set_app; sleep 22; pot 08-tohpati
ntar "cctv shibuya tokyo"; set_app; sleep 45; pot 09-shibuya; uji "tutup cctv"; sleep 5
uji "bukain cctv"; sleep 28; pot 10-halaman-cctv
uji "idupin senter bang"; sleep 5; uji "berisik banget kecilin suaranya"; sleep 5; uji "gue bingung mau ngerjain apa ya"; sleep 8
ntar "scroll ke bawah terus kembali"; set_app; sleep 9
uji "kenapa kucing suka tidur"; sleep 7; pot 11-tanpa-otak
uji "bukain setelan jarvis"; sleep 4; $A input swipe 1500 1300 1500 500; sleep 1; pot 12-setelan
$A mkdir -p /sdcard/Android/data/$P/files/ai; adb push gemma.litertlm /sdcard/Android/data/$P/files/ai/gemma4.litertlm | tail -1; $A ls -la /sdcard/Android/data/$P/files/ai
uji "kenapa kucing suka tidur"; sleep 60; pot 13-gemma-ngobrol
uji "siapa penemu telepon"; sleep 35; pot 14-gemma-fakta
ntar "tolong bukain halaman baterai di sini"; set_app; sleep 50; pot 15-gemma-mencet
$A dumpsys meminfo $P | head -40 > $O/memori.txt; $A dumpsys activity services $P > $O/service.txt
adb logcat -d -s Jarvis:* AndroidRuntime:E > $O/log.txt; adb logcat -d > $O/semua.txt
grep -E "JAWAB|DENGER|FATAL|kepanggil|GEMMA|youtube" $O/log.txt || true
! grep -q "FATAL EXCEPTION" $O/log.txt
