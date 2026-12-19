#!/bin/sh
# src/ をつないで figs.js を作る。使い方: sh build.sh
cd "$(dirname "$0")" || exit 1
cat src/[0-9]*.js > figs.js
node --check figs.js && wc -c figs.js
