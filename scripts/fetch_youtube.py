#!/usr/bin/env python3
"""サイトに出す YouTube の一覧と数字を取り、data/youtube.json に書く（標準ライブラリだけ・読み取りだけ）。

動かす所：定期実行を受け持つ Mac。読み取り専用の鍵が要る（場所は YT_TOKEN で替えられる）。鍵の中身はどこにも出さない。
出す物　：登録者数・総再生・公開本数・日ごとの再生・登録者数の推移・新しい動画・よく見られている動画（どれも公開中の動画だけ）
出さない物：収益化の進み・登録を外した数・視聴維持率・年齢や性別・再生の少ない動画の回数・予約と限定公開の動画
"""
import json, os, re, socket, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

TOKEN = Path(os.environ.get('YT_TOKEN', Path.home() / 'Library/Application Support/inforkus/youtube_api/token_analytics.json'))
OUT = Path(__file__).resolve().parents[1] / 'data' / 'youtube.json'
CHANNEL = 'UCBmkCOwDXPfvphbN34baBKA'   # inforkus（@inforkus）
MV = '2K7YfBg6qOM'            # これもレベルアップ｜オリジナルMV
SHORTS, LONGS, POPULAR = 24, 9, 6
DA = 'https://www.googleapis.com/youtube/v3/'
AN = 'https://youtubeanalytics.googleapis.com/v2/reports'
JST = timezone(timedelta(hours=9))
# IPv4 を先に試す。Google への IPv6 だけがつながらず、接続待ちで止まる Mac があるため
_find = socket.getaddrinfo
socket.getaddrinfo = lambda *a, **k: sorted(_find(*a, **k), key=lambda r: r[0] != socket.AF_INET)


def call(url, params=None, key=None, body=None):
    req = urllib.request.Request(url + ('?' + urllib.parse.urlencode(params) if params else ''),
                                 data=urllib.parse.urlencode(body).encode() if body else None,
                                 headers={'Authorization': f'Bearer {key}'} if key else {})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def access():
    t = json.loads(TOKEN.read_text())
    return call(t.get('token_uri', 'https://oauth2.googleapis.com/token'), body={
        'client_id': t['client_id'], 'client_secret': t['client_secret'], 'refresh_token': t['refresh_token'], 'grant_type': 'refresh_token'})['access_token']


def secs(iso):
    h, m, s = re.fullmatch(r'P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', iso).groups()
    return int(h or 0) * 3600 + int(m or 0) * 60 + int(s or 0)


def main():
    key = access()
    ch = call(DA + 'channels', {'part': 'snippet,statistics,contentDetails', 'mine': 'true'}, key)['items'][0]
    if ch['id'] != CHANNEL:
        sys.exit('別のチャンネルの鍵なので止めた')
    ids, page = [], ''
    while page is not None:
        d = call(DA + 'playlistItems', {'part': 'contentDetails', 'maxResults': 50, 'pageToken': page,
                                        'playlistId': ch['contentDetails']['relatedPlaylists']['uploads']}, key)
        ids += [i['contentDetails']['videoId'] for i in d['items']]
        page = d.get('nextPageToken')
    ids, vids = list(dict.fromkeys(ids)), []
    for i in range(0, len(ids), 50):
        for v in call(DA + 'videos', {'part': 'snippet,statistics,contentDetails,status,player', 'maxWidth': 1000, 'maxHeight': 1000,
                                      'id': ','.join(ids[i:i + 50])}, key)['items']:
            if v['status']['privacyStatus'] != 'public' or v['snippet'].get('liveBroadcastContent') != 'none':
                continue
            n, p = secs(v['contentDetails']['duration']), v['player']
            tall = float(p.get('embedHeight', 0)) >= float(p.get('embedWidth', 1))
            vids.append({'id': v['id'], 't': re.sub(r'\s*#shorts?\b', '', v['snippet']['title'], flags=re.I).strip(), 'at': v['snippet']['publishedAt'],
                         'sec': n, 'short': tall and n <= 180, 'views': int(v['statistics'].get('viewCount', 0))})
    vids.sort(key=lambda v: v['at'], reverse=True)
    if len(vids) < 10:
        sys.exit('公開中の動画が少なすぎるので、前の内容を残した')
    today = datetime.now(JST).date()
    rows = call(AN, {'ids': 'channel==MINE', 'startDate': '2026-10-22', 'endDate': today.isoformat(), 'dimensions': 'day',
                     'metrics': 'views,subscribersGained,subscribersLost', 'sort': 'day'}, key).get('rows', [])
    days = [[r[0], r[1]] for r in rows]
    # 登録者の歩み：取った日の人数を残していく。残す前の日は、最初に残した人数から日ごとの増減をさかのぼって出す
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    seen = {d: n for d, n in old.get('seen', [])}
    seen[today.isoformat()] = int(ch['statistics']['subscriberCount'])
    first = min(seen)
    n, walk = seen[first], []
    for day, _, up, down in reversed(rows):
        if day < first:
            walk.append([day, max(0, n)])
            n -= up - down
    subs_days = walk[::-1] + sorted([d, c] for d, c in seen.items())
    slim = lambda v, *more: {k: v[k] for k in ('id', 't', 'at', 'sec', *more)}
    data = {
        'updated': datetime.now(JST).isoformat(timespec='minutes'),
        'subs': int(ch['statistics']['subscriberCount']), 'views': int(ch['statistics']['viewCount']), 'videos': len(vids),
        'days': days, 'subsDays': subs_days, 'seen': sorted([d, c] for d, c in seen.items()),
        'shorts': [slim(v) for v in vids if v['short']][:SHORTS],
        'longs': [slim(v) for v in vids if not v['short'] and v['id'] != MV][:LONGS],
        'popular': [slim(v, 'views', 'short') for v in sorted(vids, key=lambda v: -v['views'])[:POPULAR]],
        'mv': next((slim(v) for v in vids if v['id'] == MV), None),
    }
    OUT.parent.mkdir(exist_ok=True)
    tmp = OUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    tmp.replace(OUT)
    print(f"登録 {data['subs']}・総再生 {data['views']}・公開 {data['videos']}本・日ごと {len(days)}日・新しい動画 {vids[0]['at']}")


if __name__ == '__main__':
    main()
