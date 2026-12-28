#!/bin/bash
# 指の端末で重ねる絵を書き出す：shots.js をまとめ、ブラウザーで開いて shot('laptop',2000,1700)・shot('camera',1200,1100) の PNG を取り、余白を切って幅 900・480 の webp にする（置き場 assets/works/hero_laptop.webp・hero_camera.webp）
set -e; H="$(cd "$(dirname "$0")" && pwd)"; B="${BUILD3D:-$HOME/Documents/sites/_build3d}"; O="${1:?書き出し先のフォルダ}"; mkdir -p "$O"
NODE_PATH="$B/node_modules" "$B/node_modules/.bin/esbuild" "$H/shots.js" --bundle --format=iife --minify --outfile="$O/s.js"; echo '<!doctype html><script src="s.js"></script>' > "$O/index.html"
