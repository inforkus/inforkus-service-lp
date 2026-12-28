#!/bin/bash
# サイトの数字・動画の一覧・記事を取り直し、変わっていれば GitHub へ送る（送ると公開される）。定期実行を受け持つ Mac で動かす。
#   update_site.sh           取り直して送る      update_site.sh --dry   取り直すだけ（送らない）
#   update_site.sh install   3時間ごとの定期実行を入れる      update_site.sh uninstall   外す
set -u
cd "$(dirname "$0")/.." || exit 1
N=jp.inforkus.site-update; PL="$HOME/Library/LaunchAgents/$N.plist"; LOG="$HOME/Library/Logs/inforkus/site-update.log"
export PATH="/opt/homebrew/bin:/usr/bin:/bin:$PATH" PYTHONDONTWRITEBYTECODE=1
case "${1:-}" in
install)
  mkdir -p "$(dirname "$LOG")"
  cat > "$PL" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$N</string>
<key>ProgramArguments</key><array><string>/bin/bash</string><string>$PWD/scripts/update_site.sh</string></array>
<key>StartInterval</key><integer>10800</integer><key>RunAtLoad</key><true/>
<key>StandardOutPath</key><string>$LOG</string><key>StandardErrorPath</key><string>$LOG</string>
</dict></plist>
P
  launchctl bootout "gui/$(id -u)/$N" 2>/dev/null; launchctl bootstrap "gui/$(id -u)" "$PL" && echo "入れた：${N}（3時間ごと）"; exit;;
uninstall) launchctl bootout "gui/$(id -u)/$N"; rm -f "$PL"; exit;;
esac
echo "== $(date '+%F %T')"
if [ "${1:-}" != --dry ]; then
  [ "$(git branch --show-current)" = main ] || { echo "main ではないので止めた"; exit 1; }
  [ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "手直し中の変更があるので止めた"; exit 1; }
  git pull -q --rebase || { git rebase --abort 2>/dev/null; echo "GitHub の内容と合わせられず止めた"; exit 1; }
fi
bad=0; python3 scripts/fetch_youtube.py || bad=1; python3 scripts/fetch_note.py || bad=1   # 片方が失敗しても、取れた方は出す
[ "${1:-}" = --dry ] && exit $bad
git add data; git diff --cached --quiet && { echo "変更なし"; exit $bad; }
git -c user.name="site-update" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" commit -qm "数字・動画・記事を更新" && git push -q || { echo "送れなかった"; exit 1; }
echo "送った"; exit $bad
