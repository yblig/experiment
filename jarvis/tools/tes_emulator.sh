#!/bin/bash
# Dipanggil dari .github/workflows/jarvis-tes.yml
set -u; P=com.yblig.jarvis; O=hasil; mkdir -p $O; cd "${GITHUB_WORKSPACE:-.}"
A="adb shell"; pot(){ adb exec-out screencap -p > $O/$1.png; }
uji(){ $A am start -n $P/.MainActivity --es uji "'$1'" >/dev/null; }
adb install -g jarvis/app/build/outputs/apk/debug/app-debug.apk
$A pm grant $P android.permission.RECORD_AUDIO; $A pm grant $P android.permission.POST_NOTIFICATIONS
$A appops set $P SYSTEM_ALERT_WINDOW allow; $A appops set $P WRITE_SETTINGS allow
$A settings put secure enabled_accessibility_services $P/$P.LayarService; $A settings put secure accessibility_enabled 1
$A settings put global window_animation_scale 0; $A settings put system screen_off_timeout 1800000
adb push jarvis/w /data/local/tmp/w >/dev/null; adb push jarvis/tools/uji.pcm /data/local/tmp/ >/dev/null
$A run-as $P mkdir -p files/whisper; for f in tokens.txt encoder.onnx decoder.onnx; do $A "run-as $P cp /data/local/tmp/w/$f files/whisper/$f"; done; $A "run-as $P cp /data/local/tmp/uji.pcm files/uji.pcm"
$A run-as $P ls -la files/whisper
adb logcat -c; $A am start -n $P/.MainActivity; sleep 7; pot 01-buka; sleep 18; pot 02-jam; sleep 30; pot 03-alarm
echo "== suara"; adb logcat -d -s Jarvis:* AndroidRuntime:E | tail -60 | tee $O/log-suara.txt
uji "kapan indonesia merdeka"; sleep 7; pot 04-merdeka
uji "kapan candi borobudur dibangun"; sleep 12; pot 05-wiki
uji "cuaca hari ini gimana"; sleep 10
uji "jam berapa sekarang"; $A am start -a android.settings.SETTINGS; sleep 2.5; pot 06-overlay; sleep 3
uji "kasih aku cctv di shibuya"; $A am start -a android.settings.SETTINGS; sleep 16; pot 07-cctv-freeze; sleep 5
uji "tutup cctv"; sleep 5
uji "cctv mode ngambang"; sleep 6
uji "cctv venice"; $A am start -a android.settings.SETTINGS; sleep 16; pot 08-cctv-ngambang
uji "cctv besakih"; $A input keyevent HOME; sleep 20; pot 09-cctv-bali; uji "tutup cctv"; sleep 5
uji "scroll ke bawah"; $A am start -a android.settings.SETTINGS; sleep 5; pot 10-scroll
uji "volume 50 persen"; sleep 5; uji "kecerahan 40 persen"; sleep 5
uji "timer 5 detik"; sleep 12; pot 11-timer; uji "stop"; sleep 3
uji "ingetin gue 5 detik lagi minum air"; $A input keyevent HOME; sleep 13; pot 12-ingat
uji "catat beli susu"; sleep 4; uji "tambah tugas nyapu"; sleep 4; uji "aku harus ngapain"; sleep 9; pot 13-ngapain
uji "bukain setelan jarvis"; sleep 4; pot 14-setelan
uji "buka chat baru di claude"; sleep 8; pot 15-claude
$A dumpsys meminfo $P | head -40 > $O/memori.txt; $A dumpsys activity services $P > $O/service.txt
adb logcat -d -s Jarvis:* AndroidRuntime:E ActivityManager:W > $O/log.txt; adb logcat -d > $O/semua.txt
grep -E "JAWAB|DENGER|FATAL|kepanggil" $O/log.txt || true
! grep -q "FATAL EXCEPTION" $O/log.txt
