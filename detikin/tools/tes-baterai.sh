#!/usr/bin/env bash
set -e; cd "$(dirname "$0")/.."; T=$(mktemp -d)
javac -d "$T" android/app/src/main/java/com/yblig/detikin/Baterai.java tools/Tes.java && java -cp "$T" com.yblig.detikin.Tes
