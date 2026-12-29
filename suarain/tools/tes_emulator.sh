#!/bin/bash
# Dijalanin dari akar repo di dalam emulator. Mesin suaranya boongan (tools/palsu.py), yang dites aplikasinya.
mkdir -p hasil; P=com.yblig.suarain
cp -r suarain/mesin /tmp/mesin; cp suarain/tools/palsu.py /tmp/mesin/
(cd /tmp/mesin && SUARAIN_PALSU=1 SUARAIN_KEY=kunci123 SUARAIN_DATA=/tmp/data SUARAIN_MIN_KLIP=4 exec -a "uvicorn server:app --port 8000 --tes" python3 -m uvicorn server:app --port 8000 > $OLDPWD/hasil/server.txt 2>&1 &)
python3 suarain/tools/tes_link.py > hasil/link.txt 2>&1 & 
for i in $(seq 100); do grep -q "bisa dibuka" hasil/link.txt && break; sleep 3; done; sed "s/#k=[A-Za-z0-9_-]*/#k=.../g" hasil/link.txt | tail -5
adb reverse tcp:8000 tcp:8000
adb install -r -g suarain/app/build/outputs/apk/debug/app-debug.apk
adb shell settings put global hide_error_dialogs 1; adb shell settings put secure immersive_mode_confirmations confirmed
adb shell am start -W -n $P/.MainActivity; sleep 6
timeout 540 python3 -u suarain/tools/tes.py; K=$?
pkill -f tes_link.py; pkill cloudflared; pkill -f 'uvicorn server:app'
adb logcat -d -b crash > hasil/crash.txt; echo "crash: $(grep -c FATAL hasil/crash.txt)"; head -30 hasil/crash.txt
grep -q FATAL hasil/crash.txt && K=1
exit $K
