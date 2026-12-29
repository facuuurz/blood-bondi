#!/bin/sh
# Compila el juego a WebAssembly. Necesita Blood 0.0.25, Clang 19, wasm-ld 19 y wasm-opt (binaryen).
set -e
cd "$(dirname "$0")"
export BLOOD_CC=${BLOOD_CC:-/usr/bin/clang-19} BLOOD_WASM_LD=${BLOOD_WASM_LD:-/usr/bin/wasm-ld-19}
blood build bondi --target wasm32-unknown-unknown --emit cdylib --opt 3 -o crudo.wasm
wasm-opt --all-features -O3 --strip-debug --strip-producers crudo.wasm -o web/bondi.wasm
rm crudo.wasm
ls -l web/bondi.wasm
