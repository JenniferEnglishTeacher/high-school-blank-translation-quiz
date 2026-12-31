#!/bin/sh
# Voice (Kokoro) and speech-recognition (Parakeet) models, from GitHub releases. About 830 MB into /tmp/tts.
set -e
mkdir -p /tmp/tts && cd /tmp/tts
pip install -q kokoro-onnx soundfile sherpa-onnx python-docx numpy cmudict
B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s $f ] || { curl -fsSL -o $f.part $B/$f && mv $f.part $f; }; done
N=sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8
[ -d pk/$N ] || { curl -fsSL -o p.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$N.tar.bz2 && mkdir -p pk && tar xjf p.tar.bz2 -C pk; }
