#!/bin/bash
# jalanin tes otak Jarvis dan tampilin yang salah
cd "$(dirname "$0")/.."; ${GRADLE:-./gradlew} -q testDebugUnitTest > /tmp/ut.log 2>&1; grep -E "^e:" /tmp/ut.log
python3 - <<'P'
import glob,re,html
for f in glob.glob('app/build/test-results/testDebugUnitTest/*.xml'):
    s=open(f).read(); print(re.findall(r'<testsuite [^>]*',s)[0][:160],re.findall(r'PERINTAH.*',s))
    for m in re.findall(r'<failure message="([^"]*)"',s): print(html.unescape(m)[:7000])
P
