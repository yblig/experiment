#!/bin/bash
# Ambil model suara (gak di-commit karena gede). Dipakai di GitHub Actions dan lokal.
set -euo pipefail
cd "$(dirname "$0")/.."
R=https://github.com/k2-fsa/sherpa-onnx/releases/download
M=app/src/main/assets/models; T=$(mktemp -d); mkdir -p "$M" app/libs
get(){ curl -fsSL --retry 5 --retry-delay 3 -o "$2" "$1"; }
[ -f app/libs/sherpa-onnx.aar ] || get $R/v2.0.4/sherpa-onnx-2.0.4.aar app/libs/sherpa-onnx.aar
get $R/kws-models/sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01.tar.bz2 "$T/k.tbz"; tar xjf "$T/k.tbz" -C "$T"
K=$T/sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01; S=epoch-12-avg-2-chunk-16-left-64
cp $K/encoder-$S.int8.onnx $M/kws-encoder.onnx; cp $K/decoder-$S.onnx $M/kws-decoder.onnx; cp $K/joiner-$S.int8.onnx $M/kws-joiner.onnx; cp $K/tokens.txt $M/kws-tokens.txt
get $R/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2 "$T/t.tbz"; tar xjf "$T/t.tbz" -C "$T"
P=$T/sherpa-onnx-supertonic-3-tts-int8-2026-05-11
for f in duration_predictor.int8.onnx text_encoder.int8.onnx vector_estimator.int8.onnx vocoder.int8.onnx tts.json unicode_indexer.bin voice.bin LICENSE; do cp $P/$f $M/tts-$f; done
get $R/asr-models/silero_vad.onnx $M/silero_vad.onnx
rm -rf "$T"; ls -la $M
