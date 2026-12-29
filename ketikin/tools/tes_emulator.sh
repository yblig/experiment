#!/bin/bash
# Dijalanin dari akar repo di dalam emulator. Hasil: hasil/*.png dan hasil/log.txt
mkdir -p hasil; P=com.yblig.ketikin; A="adb shell"
foto(){ sleep 1.5; adb exec-out screencap -p > hasil/$1.png; }
cari(){ $A uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml hasil/u.xml >/dev/null 2>&1; python3 - "$1" <<'PY'
import re,sys
for m in re.finditer(r'<node [^>]*>',open('hasil/u.xml').read()):
    n=m[0]
    if f'text="{sys.argv[1]}"' in n or f'content-desc="{sys.argv[1]}"' in n:
        a=list(map(int,re.findall(r'\d+',re.search(r'bounds="([^"]+)"',n)[1]))); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
PY
}
tap(){ local p=""; for n in 1 2 3 4 5 6; do p=$(cari "$1"); [ -n "$p" ] && break; sleep 3; done; echo "tap '$1' -> $p"; [ -n "$p" ] && $A input tap $p; sleep 1; }
isi(){ $A uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml hasil/u.xml >/dev/null 2>&1; python3 -c "
import re,html;print('$1:',[html.unescape(re.search(r'text=\"([^\"]*)\"',m).group(1)) for m in re.findall(r'<node [^>]*EditText[^>]*>',open('hasil/u.xml').read())])"; }
bunyi(){ echo "$1: $(adb logcat -d -s KetikinBunyi | grep -c 'main [hseb]')"; adb logcat -c; }
adb install -r -g ketikin/app/build/outputs/apk/debug/app-debug.apk
$A settings put global hide_error_dialogs 1; $A settings put secure immersive_mode_confirmations confirmed
adb logcat -d | grep -iE "InputMethod(Manager|Info)|ketikin" | grep -v KetikinBunyi | tail -40 > hasil/ime.txt; $A cmd package query-services -a android.view.InputMethod >> hasil/ime.txt; $A ime list -a -s; $A dumpsys package $P | grep -iE "stopped|InputMethod" ; tail -40 hasil/ime.txt
for i in $(seq 30); do $A ime list -a -s | grep -q ketikin && break; sleep 4; [ $i = 10 ] && $A am start -W -n $P/.MainActivity; done; echo "kebaca di percobaan $i"
$A ime enable $P/.KetikinService; $A ime set $P/.KetikinService
echo "konfigurasi: $($A dumpsys window | grep -m1 -o 'qwerty[^ ]*')"
$A am start -W -n $P/.MainActivity --es bagian fisik; sleep 4
tap "Coba ketik di sini"; foto 01-bar; adb logcat -c
$A input text halo; sleep 1; isi "keyboard fisik"; bunyi "bunyi keyboard fisik (harus 8, turun+naik)"
foto 02-fisik
$A input keycombination 57 48; sleep 2; foto 03-translate
$A input text "%sbesok%sgua%sgak%sbisa%sdateng"; sleep 5; foto 04-unduh
for i in $(seq 24); do sleep 5; isi "translate" > hasil/t.txt; grep -qi tomorrow hasil/t.txt && break; done; cat hasil/t.txt; foto 05-hasil
$A input keyevent 66; sleep 2; isi "habis enter"; $A input keycombination 57 48; sleep 1
$A input keycombination 57 34; sleep 1; foto 06-font; $A input keycombination 57 34
$A input keycombination 57 33; sleep 2; foto 07-emoji; $A input keycombination 57 33
$A input keycombination 113 29; $A input keycombination 113 31; sleep 1; $A input keyevent 123; $A input keycombination 57 50; sleep 2; foto 07b-salinan; $A input tap 300 1070; sleep 1; isi "tempel salinan (harus dobel)"; $A input keycombination 57 50; sleep 1
$A input keycombination 57 30; sleep 5; foto 08-baca; $A input tap 278 1272; sleep 3; foto 08b-inggris; $A input tap 1270 1174; sleep 3; foto 08c-putar; $A input tap 2497 1174; sleep 8; foto 09-bagikan; $A run-as $P ls -la cache/suara; $A input keyevent 4
$A am force-stop $P; $A "run-as $P sh -c 'sed -i \"s#</map>#<string name=\\\"fisik\\\">penuh</string></map>#\" shared_prefs/ketikin.xml'"; $A ime set $P/.KetikinService
$A am start -W -n $P/.MainActivity --es bagian fisik; sleep 4; tap "Coba ketik di sini"; sleep 2; foto 10-penuh
R=$($A wm size | grep -o '[0-9]*x[0-9]*' | tail -1); echo "layar $R"
adb logcat -c; $A input tap 1280 1230; $A input tap 1500 1230; $A input tap 1280 1450; sleep 1; isi "papan layar"; bunyi "bunyi papan layar (harus 6)"; foto 11-ketik
$A am start -n $P/.MainActivity --es bagian tema; sleep 3; foto 12-tema
$A am force-stop $P; $A "run-as $P sh -c 'sed -i s#penuh#sembunyi# shared_prefs/ketikin.xml'"; $A ime set $P/.KetikinService
$A am start -W -n $P/.MainActivity --es bagian fisik; sleep 4; tap "Coba ketik di sini"; adb logcat -c; $A input text halo; sleep 1; isi "mode sembunyi"; bunyi "bunyi mode sembunyi (harus 8)"; foto 13-sembunyi
$A input keycombination 57 34; sleep 2; foto 13b-panel; $A input tap 200 1300; sleep 1; $A input text bro; sleep 1; isi "font fisik"; foto 14-fontfisik
adb logcat -d -b crash > hasil/crash.txt; echo "crash: $(grep -c 'FATAL' hasil/crash.txt)"; head -40 hasil/crash.txt
exit 0
