/* service の節の動き：大きな字が困りごとを演じ、1回押すと片づく（スクロールには連動しない） */
(() => {
  const root = document.getElementById('service'); if (!root) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IMG = 'assets/sec/img/service_';
  const OUT = 'cubic-bezier(.16,1,.3,1)', BACK = 'cubic-bezier(.3,1.6,.5,1)', FALL = 'cubic-bezier(.55,0,.9,.5)', IO = 'cubic-bezier(.65,0,.35,1)';
  const snd = (n, v) => { try { window.INF?.play(n, v); } catch (e) { /* 音が無くても動く */ } };

  /* 舞台に置く物：1つにつき1要素。位置 p={x,y,r,sx,sy,o} だけで動かす */
  const tf = (p) => `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r || 0}deg) scale(${p.sx ?? p.s ?? 1},${p.sy ?? p.s ?? 1})`;
  class Item {
    constructor(stage, cls, html, z) {
      const e = this.el = document.createElement('div'); e.className = cls; if (html != null) e.innerHTML = html;
      if (z) e.style.zIndex = z; stage.append(e); this.p = { x: 0, y: 0, o: 0 };
    }
    // p へ動かす。t＝{d 長さ, w 待ち, e 緩急, up 途中で跳ぶ高さ, fall 落ちて弾む}
    to(p, t) {
      const e = this.el, o = p.o ?? 1, was = this.p, run = this.an && this.an.playState === 'running';
      let from = tf(was), fo = was.o ?? 1;
      if (t && run) { const c = getComputedStyle(e); from = c.transform; fo = +c.opacity; }
      this.an && this.an.cancel(); this.an = null; this.p = p;
      e.style.transform = tf(p); e.style.opacity = o;
      if (!t || RM) return;
      const k = [{ transform: from, opacity: fo, easing: t.up ? 'cubic-bezier(.2,.7,.5,1)' : t.fall ? FALL : t.e || OUT }];
      if (t.up) k.push({ transform: tf({ ...p, x: (was.x + p.x) / 2, y: Math.min(was.y, p.y) - t.up, r: ((was.r || 0) + (p.r || 0)) / 2 }), opacity: 1, offset: .36, easing: FALL });
      if (t.up || t.fall) {
        const h = t.b ?? 18;
        k.push({ transform: tf(p), opacity: o, offset: .74, easing: 'ease-out' }, { transform: tf({ ...p, y: p.y - h, r: (p.r || 0) + (t.tw || 0) }), opacity: o, offset: .87, easing: 'ease-in' });
      }
      k.push({ transform: tf(p), opacity: o });
      this.an = e.animate(k, { duration: t.d || 600, delay: t.w || 0, fill: 'backwards' });
    }
  }
  const glyph = (stage, ch, color, z) => { const it = new Item(stage, 'service-g', `<i>${ch}</i>`, z); if (color) it.el.style.color = color; it.ch = ch; return it; };
  const pic = (stage, name, z) => { const it = new Item(stage, 'service-pic', '', z), im = new Image(); im.src = IMG + name + '.webp'; im.alt = ''; im.className = 'service-img'; im.decoding = 'async'; it.el.append(im); it.im = im; return it; };
  // 絵は足元の中央を原点にする（h＝見せる高さ）
  const sizePic = (it, h) => { it.im.style.height = h + 'px'; it.im.style.width = h * 2 / 3 + 'px'; it.im.style.margin = `${-h * .985}px 0 0 ${-h / 3}px`; };
  const fs = (it, s) => { it.el.style.fontSize = s + 'px'; };

  /* ===== 1 整える：「ぐちゃぐちゃ」も、分ければ片づく ===== */
  function pile(st) {
    const COL = { ぐ: 'var(--green)', ち: 'var(--akari)', ゃ: 'var(--ink)' };
    // [字, 横, 高さ, 傾き, 手前か]（字の大きさを1とした位置。横は中央から、高さは床から）
    const WIDE = [['ぐ', -2.5, .46, -14, 1], ['ち', -1.66, .47, 17, 1], ['ゃ', -.82, .5, -28, 1], ['ぐ', .84, .46, 13, 1], ['ち', 1.68, .5, -20, 1], ['ゃ', 2.5, .5, 24, 1],
      ['ぐ', -2.02, 1.2, 32, 0], ['ち', -1.2, 1.24, -16, 0], ['ゃ', -.42, 1.3, 12, 0], ['ぐ', .5, 1.24, -34, 0], ['ち', 1.32, 1.22, 40, 0], ['ゃ', 2.12, 1.24, -36, 0]];
    const TALL = [['ぐ', -.88, .46, -14, 1], ['ち', -.02, .4, 16, 1], ['ゃ', .92, .52, -24, 1], ['ぐ', -.9, 1.32, 26, 0], ['ち', .9, 1.34, -20, 0], ['ゃ', .02, 1.98, 14, 0],
      ['ぐ', .82, 2.2, -32, 0], ['ち', -.8, 2.2, 14, 0], ['ゃ', -.5, .92, 48, 1], ['ぐ', -.35, 2.72, 22, 0], ['ち', .44, 2.78, -18, 0], ['ゃ', .52, .96, -40, 1]];
    const L = WIDE.map(([c, , , , f]) => glyph(st, c, COL[c], f ? 6 : 2));
    const T = [...'すっきり。'].map((c) => glyph(st, c, null, 3));
    const floor = new Item(st, 'service-floor', '', 1), a = pic(st, 'aoi_gaan', 4), b = pic(st, 'aoi_sit', 5);
    const note = new Item(st, 'service-dot', '「ぐ」「ち」「ゃ」に\n分けて しまいました', 3);
    let W, g, S, map, A, B, tall;
    return {
      size(w, h, top, ft) {
        W = w; g = h - ft; tall = w < 760 || w < h; map = tall ? TALL : WIDE;
        S = tall ? Math.min(w * .37, (g - top) / 3.15) : Math.min(w * .168, (g - top) / 1.76);
        L.forEach((it) => fs(it, S)); floor.el.style.width = w - (tall ? 32 : 64) + 'px';
        L.forEach((it, i) => { it.el.style.zIndex = map[i][4] ? 6 : 2; });
        sizePic(a, S * 1.7);
        A = map.map(([, x, y, r]) => ({ x: w / 2 + x * S, y: g - y * S, r }));
        // 片づいた後：同じ字どうしを1段ずつに分ける
        const c3 = Math.min(w * .097, (g - top) * .075), t = tall ? Math.min(w * .335, (g - top - c3 * 3 - 22) / 2.6) : Math.min(w * .138, (g - top) * .425);
        const cell = tall ? c3 : t * .36, n = { ぐ: 0, ち: 0, ゃ: 0 }, row = { ぐ: 0, ち: 1, ゃ: 2 };
        const gx = tall ? 24 : (w - t * 6.45) / 2, gy = g - cell * 3 - 6;
        B = { cells: L.map((it, i) => { const c = map[i][0], k = n[c]++; return { x: gx + cell * (k + .5), y: gy + cell * (row[c] + .5), s: cell * .9 / S }; }) };
        T.forEach((it, i) => fs(it, t));
        const tx = tall ? (w - t * 2.62) / 2 : gx + t * 1.95, tb = tall ? gy - 14 : g - 4;
        B.word = T.map((_, i) => tall ? { x: tx + t * ((i < 2 ? i : i - 2) + .5), y: tb - t * (i < 2 ? 1.47 : .49) } : { x: tx + t * (i + .5), y: tb - t * .47 });
        sizePic(b, tall ? t * 1.04 : t * 1.42);
        B.sit = tall ? { x: tx + t * 1.62, y: tb - t * 1.56 } : { x: tx + t * 2.6, y: tb - t * .9 };
        B.note = tall ? { x: gx + cell * 4 + 18, y: g - cell * 1.5 - 24 } : { x: gx, y: gy - 72 };
        B.t = t;
      },
      pre() { L.forEach((it, i) => it.to({ ...A[i], y: -S, r: A[i].r * 3 })); T.forEach((it, i) => it.to({ ...B.word[i], o: 0 })); a.to({ x: W / 2, y: g }); b.to({ ...B.sit, o: 0 }); note.to({ ...B.note, o: 0 }); floor.to({ x: (W - parseFloat(floor.el.style.width)) / 2, y: g }); },
      a(t) {
        const back = t?.back, ord = L.map((_, i) => i).sort((p, q) => map[p][2] - map[q][2]);
        T.forEach((it, i) => it.to({ ...B.word[i], y: B.word[i].y + 30, o: 0 }, t && { d: 200, w: i * 20, e: 'ease-in' }));
        note.to({ ...B.note, o: 0 }, t && { d: 150 }); b.to({ ...B.sit, y: B.sit.y - 60, o: 0 }, t && { d: 220, e: 'ease-in' });
        a.to({ x: W / 2, y: g, o: 1 }, back && { d: 300, w: 160 });
        ord.forEach((k, i) => { L[k].to(A[k], t && { d: back ? 760 : 620, w: (back ? 120 : 0) + i * (back ? 45 : 95), [back ? 'up' : 'fall']: back ? S * .7 : 1, b: S * .07, tw: i % 2 ? 7 : -7 }); });
        return 1700;
      },
      b(t) {
        // 種類ごとに、カチ・カチと収まる
        const ord = L.map((_, i) => i).sort((p, q) => B.cells[p].y - B.cells[q].y || B.cells[p].x - B.cells[q].x);
        a.to({ x: W / 2, y: g, o: 0 }, t && { d: 200, w: 260 });
        ord.forEach((k, i) => { L[k].to(B.cells[k], t && { d: 460, w: i * 60, e: 'cubic-bezier(.3,1.25,.4,1)' }); if (t && i % 4 === 3) t.at(i * 60 + 200, () => snd('cursor', .35)); });
        T.forEach((it, i) => { if (t) it.to({ ...B.word[i], y: B.word[i].y + B.t * .5, s: .4, o: 0 }); it.to({ ...B.word[i], o: 1 }, t && { d: 520, w: 820 + i * 85, e: BACK }); });
        if (t) { b.to({ ...B.sit, y: -40, o: 1 }); t.at(1300, () => snd('clear', .5)); }
        b.to(B.sit, t && { d: 700, w: 1280, fall: 1, b: 16 }); note.to({ ...B.note, o: 1 }, t && { d: 300, w: 1000 });
      },
    };
  }

  /* ===== 2 伝える：長い長い説明が、矢印1本になる ===== */
  const TALK = 'お手洗いの場所でございますね。まず前提といたしまして、当館の成り立ちからご説明いたします。そもそも入口が二つございまして、いまお客様がどちらから入られたかによって話が大きく変わってまいります。仮に正面から入られたといたしますと、最初に見えてまいりますのが受付でして、受付の横に観葉植物がございます。この観葉植物は先月入れ替えたばかりなのですが、それはさておき、以前はその奥に自動販売機が置かれておりまして、当時をご存じの方には「自動販売機の先」とお伝えすれば早かったのですが、いまは無いものですから、少々ややこしくなっております。なお、二階にもお手洗いはございますけれども、本日は一階のご案内でよろしかったでしょうか。では一階に話を戻しまして、いま向いていらっしゃる方角を仮に北といたしますと、北という言い方は正確ではないかもしれませんが、便宜上そう呼ばせていただきますと、先ほどの受付を背にして、いえ、背にするというのは少し語弊がございまして、正しくは受付を左後ろに感じながら、という表現が近いかと存じます。そのうえで、通路が見えてまいりましたら、詳しくは次の章でご説明いたしますが、その前にひとつだけ、通路という言葉の意味を確かめておきたく存じます。通路と申しますのは、人が通るための路でございまして、つまり通るための、失礼いたしました、どこまでお話ししましたでしょうか。最初から申し上げますと、'.repeat(3);
  function wall(st) {
    const N = 11, L = [...Array(N)].map(() => { const it = new Item(st, 'service-ln', '<span></span><i></i>', 3); it.tx = it.el.firstChild; it.bar = it.el.lastChild; return it; });
    const a = pic(st, 'akari_ase', 2), b = pic(st, 'akari_ok', 4), q = new Item(st, 'service-dot', 'お手洗いは、\nどこですか？', 2), floor = new Item(st, 'service-floor', '', 1);
    const R = glyph(st, '右', null, 3), D = [...'です。'].map((c) => glyph(st, c, null, 3));
    let W, g, A, B, h0, pit, LW, tall, top0, ch;
    const face = (it, on, w) => { for (const [el, o] of [[it.tx, on ? 0 : 1], [it.bar, on ? 1 : 0]]) { const c = getComputedStyle(el).opacity; el.style.opacity = o; if (w != null && !RM) el.animate([{ opacity: c }, { opacity: o }], { duration: 260, delay: w, fill: 'backwards' }); } };
    return {
      size(w, h, top, ft) {
        W = w; g = h - ft; tall = w < 760 || w < h; top0 = top; h0 = tall ? 88 : 104; ch = tall ? 150 : 200;
        pit = (g - top - h0) / N; const f = pit * .86, n = Math.floor(w * (tall ? .93 : .92) / f); LW = n * f;
        // 行の頭に「、」「。」や小さい字が来ないように切る
        let at = 0;
        L.forEach((it, i) => {
          it.el.style.width = LW + 'px'; it.el.style.height = pit + 'px'; it.tx.style.fontSize = f + 'px'; it.tx.style.lineHeight = pit + 'px';
          const e = i === N - 1 ? '（まだ続きます）' : ''; let to = at + n - e.length;
          while (/[、。」）ーっゃゅょ]/.test(TALK[to])) to--;
          it.tx.textContent = TALK.slice(at, to) + e; at = to;
        });
        const x0 = (w - LW) / 2; A = L.map((_, i) => ({ x: x0, y: top + i * pit }));
        sizePic(a, ch); floor.el.style.width = w - (tall ? 32 : 64) + 'px';
        A.me = { x: w * (tall ? .27 : .4), y: g, sx: 1.16, sy: (h0 + 6) / ch }; A.q = { x: A.me.x + ch * .42, y: g - h0 * .5 - (tall ? 24 : 29) };
        // 矢印：行の長さを変えるだけで形になる
        const H = g - top, r = tall ? Math.min(w * .52, H * .47) : Math.min(w * .3, H * .88), d = tall ? (w * .94 - r) / 2.5 : r * .37;
        const ax = tall ? w * .07 : 0, wordW = r + d * 2.45, aw = tall ? w * .86 : Math.min(w * .34, r * 1.25), ah = tall ? H - r - 26 : r * .86;
        const sx = tall ? w * .03 : (w - wordW - aw - 30) / 2, sy = tall ? top + r * .5 : g - 14 - r * .5;
        const X = tall ? ax : sx + wordW + 30, Y = tall ? g - ah - 14 : sy - ah / 2, p = ah / N, m = (N - 1) / 2;
        B = L.map((_, i) => { const k = Math.abs(i - m), l = k <= 2 ? 0 : aw * .5, e = aw - k / (m + .5) * aw * .46; return { x: X + l, y: Y + i * p, sx: Math.max(.01, (e - l) / LW), sy: p / pit }; });
        fs(R, r); D.forEach((it) => fs(it, d));
        B.R = { x: sx + r / 2, y: sy }; B.D = D.map((_, i) => ({ x: sx + r + d * (i + .5), y: sy + r * .46 - d * .5 }));
        const bh = tall ? Math.min(r * .62, (r - d) * .94) : r * .6; sizePic(b, bh); B.me = { x: sx + r + d * 1, y: sy + r * .46 - d * .96 };
      },
      pre() { L.forEach((it, i) => { it.to({ ...A[i], y: -pit * (N - i) - 20 }); face(it, false); }); a.to({ x: A.me.x, y: g }); q.to({ ...A.q, y: g - ch * .75, o: 1 }); R.to({ ...B.R, o: 0 }); D.forEach((it, i) => it.to({ ...B.D[i], o: 0 })); b.to({ ...B.me, o: 0 }); floor.to({ x: tall ? 16 : 32, y: g }); },
      a(t) {
        const bk = t?.back;
        R.to({ ...B.R, s: .8, o: 0 }, t && { d: 180, e: 'ease-in' }); D.forEach((it, i) => it.to({ ...B.D[i], o: 0 }, t && { d: 150 })); b.to({ ...B.me, o: 0 }, t && { d: 150 });
        L.forEach((it, i) => { const w = bk ? 120 + i * 30 : (N - 1 - i) * 95 + 500; it.to(A[i], t && (bk ? { d: 620, w, e: IO } : { d: 460, w, fall: 1, b: 5 })); face(it, false, bk ? w + 240 : null); });
        // 1行のるたびに、つぶれていく
        if (bk) a.to({ x: A.me.x, y: g, o: 0 }), a.to(A.me, { d: 380, w: 480, e: BACK }); else a.to(A.me, t && { d: 1100, w: 860, e: 'steps(9,end)' });
        q.to(A.q, t && { d: bk ? 300 : 900, w: bk ? 520 : 760, e: IO });
        return 2300;
      },
      b(t) {
        L.forEach((it, i) => { const w = Math.abs(i - 5) * 45; face(it, true, t ? w + 60 : null); it.to(B[i], t && { d: 640, w, e: IO }); });
        a.to({ ...A.me, sy: 1, sx: 1, o: 0 }, t && { d: 220, w: 120, e: BACK }); q.to({ ...A.q, o: 0 }, t && { d: 160 });
        if (t) { R.to({ ...B.R, s: 1.5, o: 0 }); D.forEach((it, i) => it.to({ ...B.D[i], y: B.D[i].y + 40, o: 0 })); b.to({ ...B.me, y: -30, o: 1 }); t.at(760, () => snd('clear', .5)); }
        R.to(B.R, t && { d: 380, w: 620, e: BACK }); D.forEach((it, i) => it.to(B.D[i], t && { d: 380, w: 860 + i * 80, e: BACK }));
        b.to(B.me, t && { d: 700, w: 1080, fall: 1, b: 14 });
      },
    };
  }

  /* ===== 3 届ける：「とどかない」から「かな？」をとると、とどいた。 ===== */
  function shelf(st) {
    const G = [...'とどかない'].map((c) => glyph(st, c, null, 5)), [to, doo, ka, na, i_] = G;
    const ta = glyph(st, 'た', null, 5), maru = glyph(st, '。', null, 5), hate = glyph(st, '？', null, 4);
    const board = new Item(st, 'service-board service-dot', '<span>高すぎる 棚</span><span>「かな？」は、ここに 置いていきます</span>', 3), [bA, bB] = board.el.children;
    const jump = pic(st, 'aoi_jump', 4), sad = pic(st, 'aoi_gakkari', 4), joy = pic(st, 'aoi_ureshii', 4), floor = new Item(st, 'service-floor', '', 1);
    const tags = ['LP', 'メール', 'SNS'].map((x) => new Item(st, 'service-tagw', `<p class="service-tag">${x}で</p>`, 6));
    let W, g, S, T, A, B, tall, sy, ch;
    const label = (on) => { bA.style.opacity = on ? 0 : 1; bB.style.opacity = on ? 1 : 0; };
    return {
      size(w, h, top, ft) {
        W = w; g = h - ft; tall = w < 760 || w < h; const H = g - top;
        S = tall ? Math.min(w * .186, H * .24) : Math.min(w * .158, H * .42); const bt = 34;
        sy = top + S * .98; board.el.style.width = w + 'px'; board.el.style.height = bt + 'px';
        floor.el.style.width = w - (tall ? 32 : 64) + 'px';
        const x0 = (w - S * 5) / 2; A = G.map((_, i) => ({ x: x0 + S * (i + .5), y: sy - S * .47 }));
        const room = g - sy - bt; ch = Math.min(tall ? 172 : 250, room * .66); [jump, sad].forEach((it) => sizePic(it, ch));
        A.me = { x: w / 2, y: g }; A.hop = Math.min(room - ch - 6, ch * .42);
        T = tall ? Math.min(w * .335, room * .46) : Math.min(w * .18, room * .93); [...G.slice(0, 2), i_, ta, maru].forEach((it) => fs(it, T)); [ka, na, hate].forEach((it) => fs(it, S));
        A.forEach((p, i) => { if (i < 2 || i === 4) p.s = S / T; });
        const jh = tall ? T * 1.12 : Math.min(T * 1.2, room * .96), word = tall ? T * 2.7 : T * 4.4, all = tall ? word : word + jh * .62, bx = (w - all) / 2 + (tall ? 0 : jh * .62), bl = g - 6;
        const P = (c, r) => tall ? { x: bx + T * (c + .5), y: bl - T * (r ? .47 : 1.45) } : { x: bx + T * (c + (r ? 2 : 0) + .5), y: bl - T * .47 };
        B = { to: P(0, 0), doo: P(1, 0), i: P(0, 1), ta: P(1, 1), maru: P(2, 1) };
        const k = .62, q = S * k; B.ka = { x: w / 2 - q, y: sy - q * .47, r: -4, s: k }; B.na = { ...B.ka, x: w / 2, r: 3 }; B.ha = { ...B.ka, x: w / 2 + q, r: 9 };
        sizePic(joy, jh); B.me = tall ? { x: bx + T * 2.36, y: bl - T * .72 } : { x: (w - all) / 2 + jh * .28, y: g };
        B.tags = [B.to, B.doo, B.i].map((p, i) => ({ x: p.x + T * (tall ? [-.5, -.3, -.5][i] : -.3), y: p.y + T * (tall ? .22 : .3), r: [-5, 4, -4][i] }));
      },
      pre() { G.forEach((it, i) => it.to({ ...A[i], y: -S })); [ta, maru].forEach((it) => it.to({ ...B.ta, o: 0 })); hate.to({ ...B.ha, o: 0 }); board.to({ x: 0, y: sy }); label(false); jump.to({ ...A.me, o: 0 }); sad.to({ ...A.me, o: 1 }); joy.to({ ...B.me, o: 0 }); floor.to({ x: tall ? 16 : 32, y: g }); tags.forEach((it, i) => it.to({ ...B.tags[i], o: 0 })); },
      a(t) {
        const bk = t?.back; label(false);
        tags.forEach((it, i) => it.to({ ...B.tags[i], s: .5, o: 0 }, t && { d: 140 }));
        ta.to({ ...B.ta, s: .6, o: 0 }, t && { d: 180 }); maru.to({ ...B.maru, s: .6, o: 0 }, t && { d: 180 }); hate.to({ ...B.ha, s: .4, o: 0 }, t && { d: 180 }); joy.to({ ...B.me, o: 0 }, t && { d: 140 });
        G.forEach((it, i) => it.to(A[i], t && (bk ? { d: 640, w: i * 60, e: OUT } : { d: 560, w: i * 90, fall: 1, b: 12 })));
        jump.to({ ...A.me, o: 0 }); sad.to({ ...A.me, o: 1 }, bk && { d: 200, w: 200 });
        if (!t || RM) return 0;
        // 3回跳んで、あきらめる
        const w0 = bk ? 760 : 1100, hop = 520;
        t.at(w0, () => {
          sad.to({ ...A.me, o: 0 }); jump.to({ ...A.me, o: 1 });
          const f = [.7, .85, 1], ks = [];
          f.forEach((k, i) => { ks.push({ transform: tf({ ...A.me, sx: 1.08, sy: .88 }), offset: i / 3, easing: 'cubic-bezier(.2,.8,.4,1)' }, { transform: tf({ ...A.me, y: g - A.hop * k }), offset: (i + .5) / 3, easing: 'cubic-bezier(.6,0,.8,.3)' }); });
          ks.push({ transform: tf(A.me) }); jump.an = jump.el.animate(ks, { duration: hop * 3 });
        });
        t.at(w0 + hop * 3, () => { jump.to({ ...A.me, o: 0 }); sad.to({ ...A.me, sy: .94, o: 1 }); sad.to(A.me, { d: 400 }); });
        return w0 + hop * 3 + 300;
      },
      b(t) {
        sad.to({ ...A.me, o: 0 }, t && { d: 140 }); jump.to({ ...A.me, o: 0 });
        // 「と」「ど」「い」が、自分から降りてくる
        [[to, B.to], [doo, B.doo], [i_, B.i]].forEach(([it, p], i) => { it.to(p, t && { d: 820, w: i * 170, up: S * .3, b: T * .08, tw: i % 2 ? 4 : -4 }); if (t) t.at(i * 170 + 600, () => snd('cursor', .4)); });
        ka.to(B.ka, t && { d: 420, w: 760, e: IO }); na.to(B.na, t && { d: 420, w: 760, e: IO });
        if (t) { hate.to({ ...B.ha, s: .3, o: 0 }); ta.to({ ...B.ta, y: B.ta.y + T * .4, s: .3, o: 0 }); maru.to({ ...B.maru, s: .3, o: 0 }); joy.to({ ...B.me, y: B.me.y + 30, s: .6, o: 0 }); t.at(980, () => { label(true); snd('clear', .5); }); } else label(true);
        hate.to(B.ha, t && { d: 360, w: 1080, e: BACK });
        ta.to(B.ta, t && { d: 460, w: 900, e: BACK }); maru.to(B.maru, t && { d: 380, w: 1040, e: BACK });
        joy.to(B.me, t && { d: 480, w: 1120, e: BACK });
        tags.forEach((it, i) => { if (t) it.to({ ...B.tags[i], s: .3, o: 0 }); it.to({ ...B.tags[i], o: 1 }, t && { d: 360, w: 1360 + i * 130, e: BACK }); });
      },
    };
  }

  /* ===== 1つの舞台で、3つを切り替える ===== */
  const MAKE = { pile, wall, shelf }, play = root.querySelector('.service-play'), jobs = document.getElementById('jobs');
  const tabs = [...play.querySelectorAll('.service-tab')], acts = [...play.querySelectorAll('.service-act')];
  let now = 0, seen = false, leaving = 0;
  const S = acts.map((act, n) => {
    const st = act.querySelector('.service-act__stage'), btn = act.querySelector('.service-btn'), next = act.querySelector('.service-next'), hd = act.querySelector('.service-act__hd'), sc = MAKE[act.dataset.act](st);
    let state = RM ? 'b' : 'pre', timers = [], w0 = 0, h0 = 0;
    const me = { act, btn, next, won: false };
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    const T = (back) => { const o = { back }; o.at = (ms, f) => timers.push(setTimeout(f, ms)); return o; };
    const show = (s, t) => {
      stop(); const on = s === 'b', flip = t && !RM && on !== act.classList.contains('is-done'), r0 = flip && btn.getBoundingClientRect();
      state = s; act.classList.toggle('is-done', on); btn.textContent = on ? btn.dataset.off : btn.dataset.on; next.hidden = !on;
      if (flip) { // 押したボタンが、そのまま小さくなって横へ寄る
        const r = btn.getBoundingClientRect();
        btn.animate([{ transform: `translate(${r0.left + r0.width / 2 - r.left - r.width / 2}px,${r0.top + r0.height / 2 - r.top - r.height / 2}px) scale(${r0.width / r.width},${r0.height / r.height})` }, { transform: 'none' }], { duration: 420, easing: OUT });
        if (on) next.animate([{ transform: 'translateY(24px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: 1250, easing: BACK, fill: 'backwards' });
      }
      return sc[s](t);
    };
    const lay = () => {
      const w = st.clientWidth, h = st.clientHeight; if (!w || (w === w0 && h === h0)) return;
      w0 = w; h0 = h; sc.size(w, h, hd.offsetTop + hd.offsetHeight + 10, w <= 700 ? 108 : 112); sc.pre(); show(state);
    };
    lay(); new ResizeObserver(lay).observe(st);
    // 困った状態の小芝居は、初めて見えたときに一度だけ。最後にボタンが1回だけ跳ねる
    me.enter = (wait) => {
      if (state !== 'pre' || RM) return; stop();
      const t = T(); t.at(wait || 0, () => {
        const u = T(), ms = show('a', u);
        u.at(ms, () => btn.animate([{ transform: 'none' }, { transform: 'translateY(-16px)', easing: 'ease-in' }, { transform: 'none' }, { transform: 'translateY(-6px)', easing: 'ease-in' }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }));
      });
    };
    me.settle = () => show(state);
    btn.addEventListener('click', () => {
      if (state === 'b') { snd('cursor', .5); show('a', T(true)); return; }
      const first = !me.won; me.won = true; tabs[n].classList.add('is-won'); label();
      snd('confirm', .5); show('b', RM ? null : T());
      if (first) setTimeout(() => { try { window.INF?.gain(20); } catch (e) { /* 無くても動く */ } }, RM ? 0 : 1500);
    });
    next.addEventListener('click', () => {
      const k = onward(n); snd('cursor', .5);
      if (k < 0) { jobs.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); return; }
      go(k, true); S[k].btn.focus({ preventScroll: true });
    });
    return me;
  });
  // 次に片づける困りごと（全部片づいたら -1＝頼める仕事へ）
  const onward = (n) => RM ? (n < 2 ? n + 1 : -1) : [n + 1, n + 2].map((k) => k % 3).find((k) => !S[k].won) ?? -1;
  function label() { S.forEach((s, n) => { s.next.firstChild.textContent = onward(n) < 0 ? '頼める仕事を見る' : '次の困りごとへ'; }); }
  function go(k, slide) {
    if (k === now) return;
    const old = now, dir = k > old ? 1 : -1, from = acts[old], to = acts[k]; now = k; clearTimeout(leaving);
    play.dataset.now = to.dataset.act;
    tabs.forEach((b, i) => { b.setAttribute('aria-selected', i === k); b.tabIndex = i === k ? 0 : -1; });
    acts.forEach((x, i) => { x.inert = i !== k; x.classList.toggle('is-on', i === k); x.classList.toggle('is-out', !!slide && !RM && i === old); x.getAnimations().forEach((q) => q.cancel()); });
    const end = () => { from.classList.remove('is-out'); S[old].settle(); };
    if (slide && !RM) {
      to.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: 'none' }], { duration: 560, easing: OUT });
      from.animate([{ transform: 'none' }, { transform: `translateX(${dir * -28}%)` }], { duration: 560, easing: OUT, fill: 'forwards' });
      leaving = setTimeout(() => { from.getAnimations().forEach((q) => q.cancel()); end(); }, 570);
    } else end();
    if (seen) S[k].enter(slide ? 320 : 0);
  }
  play.querySelector('.service-tabs').setAttribute('role', 'tablist');
  tabs.forEach((b, i) => {
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', acts[i].id); b.setAttribute('aria-selected', i === 0); b.tabIndex = i ? -1 : 0;
    acts[i].setAttribute('role', 'tabpanel'); acts[i].setAttribute('aria-labelledby', b.id); acts[i].inert = i > 0; acts[i].classList.toggle('is-on', !i);
    b.addEventListener('click', () => { if (i !== now) snd('cursor', .5); go(i, true); });
    b.addEventListener('keydown', (e) => {
      const k = { ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2 }[e.key]; if (k == null) return;
      e.preventDefault(); go(k, true); tabs[k].focus({ preventScroll: true });
    });
  });
  label();
  // 横に払って替える（縦のスクロールは邪魔しない）
  let sx = null, sy = 0;
  play.addEventListener('pointerdown', (e) => { sx = e.pointerType !== 'mouse' && e.isPrimary ? e.clientX : null; sy = e.clientY; });
  play.addEventListener('pointercancel', () => { sx = null; });
  play.addEventListener('pointerup', (e) => {
    if (sx == null) return; const dx = e.clientX - sx, k = now + (dx < 0 ? 1 : -1); sx = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - sy) * 1.5 && S[k]) go(k, true);
  });
  // 最初の画面などから #service-… で来たら、その舞台を選ぶ
  const byHash = (h) => { const k = acts.findIndex((x) => '#' + x.id === h); if (k >= 0) go(k, false); };
  addEventListener('hashchange', () => byHash(location.hash));
  document.addEventListener('click', (e) => { const l = e.target.closest?.('a[href^="#service-"]'); if (l) byHash(l.getAttribute('href')); });
  byHash(location.hash);
  if (!RM) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); seen = true; S[now].enter(); }, { threshold: .4 }).observe(play);

  /* ===== 頼める仕事：広い画面は全部開いた一覧、狭い画面は1つ目だけ開く ===== */
  const wide = matchMedia('(min-width:1001px)'), dts = [...jobs.querySelectorAll('details')];
  const fold = () => dts.forEach((d, i) => { d.open = wide.matches || i === 0; d.firstElementChild.tabIndex = wide.matches ? -1 : 0; });
  fold(); wide.addEventListener('change', fold);
  dts.forEach((d) => d.firstElementChild.addEventListener('click', (e) => { if (wide.matches) e.preventDefault(); else snd('cursor', .4); }));
})();
