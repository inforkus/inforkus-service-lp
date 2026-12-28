#!/bin/bash
# 立体の図をまとめて assets/3d.js にする。Three.js と esbuild は、リポジトリの外（~/Documents/sites/_build3d）に置く。
set -e
H="$(cd "$(dirname "$0")" && pwd)"; B="${BUILD3D:-$HOME/Documents/sites/_build3d}"
[ -d "$B/node_modules/three" ] || { mkdir -p "$B"; cd "$B"; [ -f package.json ] || npm init -y >/dev/null; npm i three@0.188.0 esbuild --silent; }
NODE_PATH="$B/node_modules" "$B/node_modules/.bin/esbuild" "$H/index.js" --bundle --format=esm --minify --target=es2020 --outfile="$H/../assets/3d.js" --legal-comments=eof
# 名前の由来の彫刻（assets/sec/origin3d.js）
NODE_PATH="$B/node_modules" "$B/node_modules/.bin/esbuild" "$H/origin3d.js" --bundle --format=iife --global-name=Origin3D --minify --target=es2020 --outfile="$H/../assets/sec/origin3d.js" --legal-comments=eof
