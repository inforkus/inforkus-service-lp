#!/usr/bin/env python3
"""サイトに出す note の新しい記事を、公開の RSS から取り、data/note.json に書く（鍵は要らない・標準ライブラリだけ）。"""
import html, json, re, socket, sys, urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from xml.etree import ElementTree

RSS = 'https://note.com/inforkus/rss'
OUT = Path(__file__).resolve().parents[1] / 'data' / 'note.json'
COUNT = 7
JST = timezone(timedelta(hours=9))
# IPv4 を先に試す。Google への IPv6 だけがつながらず、接続待ちで止まる Mac があるため
_find = socket.getaddrinfo
socket.getaddrinfo = lambda *a, **k: sorted(_find(*a, **k), key=lambda r: r[0] != socket.AF_INET)


def main():
    with urllib.request.urlopen(urllib.request.Request(RSS, headers={'User-Agent': 'site-updater/1.0'}), timeout=30) as r:
        root = ElementTree.fromstring(r.read())
    items = []
    for it in root.iter('item'):
        g = lambda tag: (it.findtext(tag) or '').strip()
        link, img = g('link'), g('{http://search.yahoo.com/mrss/}thumbnail')
        if not re.fullmatch(r'https://note\.com/inforkus/n/\w+', link):
            continue
        # 書き出し：あいさつを除いた最初の文
        paras = [html.unescape(re.sub(r'<[^>]+>', '', p)).strip() for p in re.findall(r'<p[^>]*>(.*?)</p>', g('description'), re.S)]
        lead = next((p for p in paras if len(p) > 20 and not p.startswith(('こんにちは', '※', '【'))), '')
        items.append({'t': g('title'), 'url': link, 'at': parsedate_to_datetime(g('pubDate')).isoformat(), 'lead': lead[:110],
                      'img': img if img.startswith('https://assets.st-note.com/') else ''})
    items.sort(key=lambda i: i['at'], reverse=True)
    if len(items) < 3:
        sys.exit('記事が取れなかったので、前の内容を残した')
    data = {'updated': datetime.now(JST).isoformat(timespec='minutes'), 'items': items[:COUNT]}
    if OUT.exists() and json.loads(OUT.read_text()).get('items') == data['items']:
        return print('変更なし')
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    print(f"記事 {len(data['items'])}本・最新 {items[0]['at']}")


if __name__ == '__main__':
    main()
