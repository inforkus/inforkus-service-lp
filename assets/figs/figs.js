/*! inforkus figs v011 ｜ 小さな灯りが主役の、動く図解5つ（Canvas 2D・外のライブラリなし）。直すときは src/ を直して sh build.sh */
(function () {
  'use strict';

  /* ---------- 置き場所（人物の絵を読む元） ---------- */
  var BASE = (function () {
    var s = document.currentScript;
    return s && s.src ? s.src.replace(/[^\/]*$/, '') : 'assets/figs/';
  })();

  /* ---------- 数と緩急 ---------- */
  var PI = Math.PI, TAU = PI * 2;
  function sat(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(p, a, b) { return sat((p - a) / (b - a)); }           // 区間 a〜b を 0〜1 に
  function eOut(t) { t = 1 - t; return 1 - t * t * t; }              // 速く出て、ゆっくり止まる
  function eIn(t) { return t * t * t; }
  function eIO(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function eBack(t) { var c = 1.9; t = t - 1; return 1 + (c + 1) * t * t * t + c * t * t; }   // 行き過ぎて戻る
  function eSpring(t) { return t >= 1 ? 1 : 1 - Math.exp(-5.5 * t) * Math.cos(10 * t); }       // 小さく弾む
  function eAnt(t) {                                                                           // ためてから出る
    var c = 2.2;
    return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2
                   : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2;
  }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function bump(t) { return Math.sin(sat(t) * PI); }                 // 0→1→0

  /* ---------- 色 ---------- */
  var _mc = {};
  function hex3(c) { var n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) {
    if (t <= 0.01) return a; if (t >= 0.99) return b;
    var q = Math.round(t * 32), k = a + b + q, r = _mc[k];
    if (r) return r;
    var A = hex3(a), B = hex3(b); t = q / 32;
    return (_mc[k] = 'rgb(' + Math.round(lerp(A[0], B[0], t)) + ',' + Math.round(lerp(A[1], B[1], t)) + ',' + Math.round(lerp(A[2], B[2], t)) + ')');
  }
  // 紙の上の色は地の明暗にかかわらず同じ。地に直接のる字と線だけが地で変わる。
  var INK = '#2B2825', GRN = '#1C6047', ORG = '#C15332', KSM = '#A7A196';
  var GRN_L = '#DCE9E3', GRN_M = '#7FB09D', ORG_L = '#F6DDD3', ORG_M = '#E79B7E', KSM_L = '#ECEAE5', KSM_M = '#D2CEC6', KSM_D = '#6F6A61';
  var FLAME = '#F28B3A', FLAME_M = '#FFC061', FLAME_L = '#FFF1C9', WARM = '#FFE7B3';
  var TH = {
    light: { dark: false, bg: '#FFFFFF', line: INK, paper: '#FFFFFF', sh: '#D9D5CD', txt: INK, sub: KSM_D, gt: GRN, ot: ORG,
             road: KSM_L, roadLine: KSM_M, far: KSM_M, body: INK },
    dark:  { dark: true, bg: '#2B2825', line: '#141210', paper: '#F7F4EE', sh: '#141210', txt: '#FFFFFF', sub: KSM, gt: '#8CCBB2', ot: '#F0A27F',
             road: '#3B3733', roadLine: '#57524B', far: '#57524B', body: '#4A4540' }
  };
  var FJ = '"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif', FE = 'Inter,"Helvetica Neue",Arial,sans-serif';
  var FONT = {
    jp: function (s) { return '700 ' + s + 'px ' + FJ; },
    jp9: function (s) { return '900 ' + s + 'px ' + FJ; },
    en: function (s) { return 'italic 900 ' + s + 'px ' + FE; },
    en8: function (s) { return '800 ' + s + 'px ' + FE; },
    mono: function (s) { return '700 ' + s + 'px "JetBrains Mono",ui-monospace,Menlo,monospace'; }
  };

  /* ---------- 光のにじみ（先に1度だけ作る） ---------- */
  var SPR = {};
  function sprite(key, rgb) {
    if (SPR[key]) return SPR[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.22, 'rgba(' + rgb + ',.6)');
    gr.addColorStop(0.55, 'rgba(' + rgb + ',.18)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return (SPR[key] = cv);
  }

  /* ---------- 曲線（点を通るなめらかな線を刻んでおく） ---------- */
  function Curve(pts, n, tension) {
    n = n || 24; var k = tension == null ? 0.5 : tension, P = [], i, j, m = pts.length;
    for (i = 0; i < m - 1; i++) {
      var p0 = pts[i ? i - 1 : 0], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2 < m ? i + 2 : m - 1];
      for (j = 0; j < n; j++) {
        var t = j / n, t2 = t * t, t3 = t2 * t;
        var a = -k * t3 + 2 * k * t2 - k * t, b = (2 - k) * t3 + (k - 3) * t2 + 1, c = (k - 2) * t3 + (3 - 2 * k) * t2 + k * t, d = k * t3 - k * t2;
        P.push(a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]);
      }
    }
    P.push(pts[m - 1][0], pts[m - 1][1]);
    var D = [0], L = 0;
    for (i = 2; i < P.length; i += 2) { L += Math.sqrt((P[i] - P[i - 2]) * (P[i] - P[i - 2]) + (P[i + 1] - P[i - 1]) * (P[i + 1] - P[i - 1])); D.push(L); }
    this.P = P; this.D = D; this.L = L; this.N = D.length; this.X = P[0]; this.Y = P[1]; this.A = 0;
  }
  Curve.prototype.at = function (t) {               // 長さの割合 t の点。結果は X・Y・A（向き）
    var D = this.D, P = this.P, s = sat(t) * this.L, lo = 0, hi = this.N - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (D[mid] <= s) lo = mid; else hi = mid; }
    var f = D[hi] > D[lo] ? (s - D[lo]) / (D[hi] - D[lo]) : 0;
    this.X = lerp(P[lo * 2], P[hi * 2], f); this.Y = lerp(P[lo * 2 + 1], P[hi * 2 + 1], f);
    this.A = Math.atan2(P[hi * 2 + 1] - P[lo * 2 + 1], P[hi * 2] - P[lo * 2]);
    return this;
  };
  Curve.prototype.trace = function (c, t0, t1) {    // t0〜t1 を道筋にする（描くのは呼ぶ側）
    t0 = sat(t0); t1 = sat(t1); c.beginPath(); if (t1 <= t0) return false;
    var D = this.D, P = this.P, s0 = t0 * this.L, s1 = t1 * this.L, i;
    this.at(t0); c.moveTo(this.X, this.Y);
    for (i = 1; i < this.N; i++) { if (D[i] <= s0) continue; if (D[i] >= s1) break; c.lineTo(P[i * 2], P[i * 2 + 1]); }
    this.at(t1); c.lineTo(this.X, this.Y);
    return true;
  };

  /* ---------- 描く道具（1つの図に1つ） ---------- */
  function G() { this.dim = 0; }
  var GP = G.prototype;
  GP.c = function (col) { return this.dim > 0.01 ? mix(col, this.th.bg, this.dim) : col; };
  GP.rr = function (x, y, w, h, r) {
    var c = this.x; r = Math.min(r, w / 2, h / 2); c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };
  GP.f = function (col) { this.x.fillStyle = this.c(col); this.x.fill(); };
  GP.s = function (col, lw) { var c = this.x; c.strokeStyle = this.c(col || this.th.line); c.lineWidth = lw || this.lw; c.stroke(); };
  GP.box = function (x, y, w, h, r, fill, line, lw) { this.rr(x, y, w, h, r); if (fill) this.f(fill); if (line !== 0) this.s(line, lw); };
  GP.bar = function (x, y, w, h, col) { if (w <= 0) return; this.rr(x, y, w, h, h / 2); this.f(col); };
  GP.ln = function (x1, y1, x2, y2, col, lw) { var c = this.x; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); this.s(col, lw); };
  GP.circ = function (x, y, r, fill, line, lw) { var c = this.x; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (fill) this.f(fill); if (line !== 0) this.s(line, lw); };
  GP.poly = function (p, fill, line, lw, open) {
    var c = this.x, i; c.beginPath(); c.moveTo(p[0], p[1]); for (i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    if (!open) c.closePath(); if (fill) this.f(fill); if (line !== 0) this.s(line, lw);
  };
  GP.at = function (x, y, rot, sx, fn, sy) {
    var c = this.x; c.save(); c.translate(x, y); if (rot) c.rotate(rot);
    if (sx !== 1 || sy != null) c.scale(sx, sy == null ? sx : sy); fn(this); c.restore();
  };
  GP.al = function (a, fn) { if (a <= 0.004) return; var c = this.x, o = c.globalAlpha; c.globalAlpha = o * sat(a); fn(this); c.globalAlpha = o; };
  GP.txt = function (s, x, y, size, col, align, kind) {
    var c = this.x; size = Math.max(size, this.minT);
    c.font = FONT[kind || 'jp'](size); c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillStyle = this.c(col || this.th.txt); c.fillText(s, x, y); return size;
  };
  // 影つきの板。中心が原点。lift で影が離れる（持ち上がって見える）
  GP.card = function (w, h, r, fill, lift) {
    var d = this.sd * (lift == null ? 1 : lift);
    if (d > 0.2) { this.rr(-w / 2 + d, -h / 2 + d, w, h, r); this.f(this.th.sh); }
    this.rr(-w / 2, -h / 2, w, h, r); this.f(fill || this.th.paper); this.s();
  };
  GP.glow = function (x, y, r, a) {
    a = a * (1 - this.dim); if (a <= 0.004 || r <= 0) return;
    var c = this.x, dk = this.th.dark, o = c.globalAlpha;
    c.globalAlpha = o * sat(a * (dk ? 0.72 : 0.62));
    if (dk) c.globalCompositeOperation = 'lighter';
    var sp = sprite(dk ? 'd' : 'l', dk ? '255,150,62' : '255,190,112');
    if (!this.gfit) c.drawImage(sp, x - r, y - r, r * 2, r * 2);
    else {
      // 光を枠の端で切らない。端に近い側だけ光を押し縮めて、端でちょうど消えるようにする
      var m = c.getTransform(), k = Math.sqrt(m.a * m.a + m.b * m.b) || 1, dx = m.a * x + m.c * y + m.e, dy = m.b * x + m.d * y + m.f;
      var rl = Math.min(r, dx / k), rr = Math.min(r, (c.canvas.width - dx) / k), rt = Math.min(r, dy / k), rb = Math.min(r, (c.canvas.height - dy) / k);
      if (Math.abs(m.b) > 0.01 * k) rl = rr = rt = rb = Math.min(rl, rr, rt, rb);
      if (rl > 0 && rt > 0) c.drawImage(sp, 0, 0, 64, 64, x - rl, y - rt, rl, rt);
      if (rr > 0 && rt > 0) c.drawImage(sp, 64, 0, 64, 64, x, y - rt, rr, rt);
      if (rl > 0 && rb > 0) c.drawImage(sp, 0, 64, 64, 64, x - rl, y, rl, rb);
      if (rr > 0 && rb > 0) c.drawImage(sp, 64, 64, 64, 64, x, y, rr, rb);
    }
    if (dk) c.globalCompositeOperation = 'source-over';
    c.globalAlpha = o;
  };
  // 主役の灯り。動くと尾が後ろへ流れ、止まると上を向いた炎になる。
  // 端をなじませる（ここまでに描いた物を、見えている枠の端で透明へ溶かす。lr 左右・tb 上下の幅）
  GP.edge = function (lr, tb) {
    var c = this.x, x0 = this.X0, x1 = this.X1, y0 = this.Y0, y1 = this.Y1, i, gr;
    c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out';
    for (i = 0; i < 4; i++) {
      var w = i < 2 ? lr : tb; if (!(w > 0)) continue;
      var a = i === 0 ? x0 : i === 1 ? x1 : i === 2 ? y0 : y1, b = a + (i % 2 ? -w : w);
      gr = i < 2 ? c.createLinearGradient(a, 0, b, 0) : c.createLinearGradient(0, a, 0, b);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr;
      if (i < 2) c.fillRect(Math.min(a, b) - 1, y0 - 1, w + 2, y1 - y0 + 2); else c.fillRect(x0 - 1, Math.min(a, b) - 1, x1 - x0 + 2, w + 2);
    }
    c.restore();
  };
  GP.spark = function (x, y, r, vx, vy, a) {
    a = a == null ? 1 : a; if (a <= 0.004 || r <= 0.05) return;
    var c = this.x, T = this.T, sp = Math.sqrt(vx * vx + vy * vy), k = sat(sp / (r * 16));
    var tx = sp > 1e-3 ? -vx / sp : 0, ty = sp > 1e-3 ? -vy / sp : -1;
    tx = lerp(0, tx, k); ty = lerp(-1, ty, k);
    var fl = 1 + 0.07 * Math.sin(T * 9.1 + x * 0.013) + 0.045 * Math.sin(T * 15.7 + y * 0.02);
    var ang = Math.atan2(ty, tx) + (1 - k) * 0.13 * Math.sin(T * 5.3 + x * 0.01), L = r * (1.75 + 1.9 * k) * fl, th = 0.36 * PI;
    var o = c.globalAlpha; c.globalAlpha = o * a;
    this.glow(x, y, r * (5.6 + 0.5 * Math.sin(T * 2.7)), 0.8);
    this.glow(x, y, r * 2.6, 0.9);
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.arc(0, 0, r, th, TAU - th);
    c.quadraticCurveTo(r * 1.02, -r * 0.5, L, 0); c.quadraticCurveTo(r * 1.02, r * 0.5, r * Math.cos(th), r * Math.sin(th));
    c.closePath(); c.fillStyle = this.c(FLAME); c.fill();
    var q = 0.62; c.beginPath(); c.arc(-r * 0.08, 0, r * q, th, TAU - th);
    c.quadraticCurveTo(r * q, -r * q * 0.5, L * 0.52, 0); c.quadraticCurveTo(r * q, r * q * 0.5, -r * 0.08 + r * q * Math.cos(th), r * q * Math.sin(th));
    c.closePath(); c.fillStyle = this.c(FLAME_M); c.fill();
    c.beginPath(); c.arc(-r * 0.14, 0, r * 0.34, 0, TAU); c.fillStyle = this.c(FLAME_L); c.fill();
    c.restore();
    // 火の粉
    for (var i = 0; i < 3; i++) {
      var ph = (T * 0.7 + i * 0.37 + x * 0.001) % 1, dd = r * (1.6 + 3.4 * ph);
      var ex = x + Math.cos(ang) * dd + Math.sin(T * 3 + i * 2.1) * r * 0.5, ey = y + Math.sin(ang) * dd - ph * r * 0.8;
      c.globalAlpha = o * a * (1 - ph) * 0.9; c.beginPath(); c.arc(ex, ey, r * 0.17 * (1 - ph * 0.6), 0, TAU); c.fillStyle = this.c(FLAME_M); c.fill();
    }
    c.globalAlpha = o;
  };
  // カメラ（寄り・引き）。fn の中は世界の座標。
  GP.cam = function (cx, cy, z, fn) {
    var c = this.x; c.save(); c.translate(this.W / 2, this.H / 2); c.scale(z, z); c.translate(-cx, -cy);
    var l = this.lw, d = this.sd; fn(this); this.lw = l; this.sd = d; c.restore();
  };
  // 横長と縦長で値を選ぶ
  GP.v = function (a, b) { return this.wide ? a : b; };
  /* ---------- 場面の区切りと説明文 ---------- */
  var META = {
    origin: {
      type: 'scroll', still: 1,
      label: 'inforkus の名前の由来。散らばった書類の中から灯りが1枚に焦点を合わせ（Focus）、そこから道が分かれて広がり（Fork us）、道の先の灯りが戻って核になり（Info）、三つの言葉が重なって inforkus の名前になる。',
      scenes: [
        { id: 'focus', from: 0.00, to: 0.30, peak: 0.25, text: '散らばった物の中から、灯りが1枚を見つけ、枠が閉じて寄る（Focus）' },
        { id: 'fork',  from: 0.30, to: 0.55, peak: 0.50, text: '視点を引くと、その一点から道が分かれて広がる（Fork us）' },
        { id: 'info',  from: 0.55, to: 0.78, peak: 0.74, text: '道の先の灯りが戻って重なり、核になる（Info）' },
        { id: 'name',  from: 0.78, to: 1.00, peak: 0.96, text: '三つの言葉が重なり inforkus の名前になる' }
      ]
    },
    totonoeru: {
      type: 'play', duration: 9.0, loop: 4.8, still: 1,
      label: '整える。散らかった机で書類を手で1枚ずつ運んでいたところに灯りが線を引き、書類の束・表・封筒がひとつの流れにつながる。書類は線の上を運ばれて表に入り、封筒から次々に出ていく。手で運んでいたカーソルは隅で眠る。',
      scenes: [
        { id: 'mess', from: 0.00, to: 0.25, peak: 0.15, text: '散らかった机で、書類を手で1枚ずつ運んでいる' },
        { id: 'line', from: 0.25, to: 0.55, peak: 0.50, text: '灯りが線を引き、書類の束・表・封筒がつながる' },
        { id: 'flow', from: 0.55, to: 1.00, peak: 1.00, text: '書類が線の上を運ばれ、表に入り、封筒から出ていく。自動で回り続ける' }
      ]
    },
    tsutaeru: {
      type: 'play', duration: 8.0, loop: 6.0, still: 1,
      label: '伝える。絡まった糸でつながったメモがほどけて、一目で分かる図になり、そのまま動画の画面になって再生される。',
      scenes: [
        { id: 'tangle', from: 0.00, to: 0.30, peak: 0.18, text: 'メモとメモが、絡まった糸でつながっている' },
        { id: 'chart',  from: 0.30, to: 0.62, peak: 0.58, text: '糸がほどけ、一目で分かる図になる' },
        { id: 'video',  from: 0.62, to: 1.00, peak: 1.00, text: 'そのまま動画の画面になり、再生が始まる' }
      ]
    },
    todokeru: {
      type: 'play', duration: 8.0, loop: 5.0, still: 1,
      label: '届ける。散らかった机の書類がひとつのカードになり、3枚に分かれて LP・手紙・SNS の投稿に姿を変える。灯りが道を引くと、それぞれの人のランタンが順に灯り、小さなカードが届き続ける。',
      scenes: [
        { id: 'one',   from: 0.00, to: 0.36, peak: 0.34, text: '散らかった机から灯りが書類を1枚選び、ひとつのカードにする' },
        { id: 'three', from: 0.36, to: 0.66, peak: 0.64, text: 'カードが3枚に分かれ、LP・手紙・SNS の投稿に姿を変える' },
        { id: 'reach', from: 0.66, to: 1.00, peak: 1.00, text: '灯りが道を引き、それぞれの人のランタンが灯る。小さなカードが届き続ける' }
      ]
    },
    michi: {
      type: 'scroll', still: 1,
      label: '進め方。相談、ヒアリング、広げて考える、ご提案、制作、振り返りの6つの場所を、狭まったり広がったりする道でつなぎ、灯りが順に進んで、最後にランタンをともす。入口と終わりに案内役の2人が立っている。',
      scenes: [
        { id: 'soudan',    from: 0.00, to: 0.13, peak: 0.06, text: '相談：地図から灯りが降りて、道の入口がともる' },
        { id: 'hearing',   from: 0.13, to: 0.31, peak: 0.26, text: 'ヒアリング：道が狭まり、持ち寄った物がメモの行になる' },
        { id: 'fork',      from: 0.31, to: 0.49, peak: 0.40, text: '広げて考える：道が3本に分かれ、付箋が並ぶ' },
        { id: 'teian',     from: 0.49, to: 0.67, peak: 0.60, text: 'ご提案：1枚を選んで、道が1本に戻る' },
        { id: 'seisaku',   from: 0.67, to: 0.85, peak: 0.78, text: '制作：部品がはまって形になる' },
        { id: 'furikaeri', from: 0.85, to: 1.00, peak: 1.00, text: '振り返り：ランタンがともり、次の道が続く' }
      ]
    }
  };

  /* ---------- 机の上の物（太い墨の線・平らな塗り。中心が原点） ---------- */
  // 書類
  function oDoc(g, w, h, o) {
    o = o || {}; g.card(w, h, w * 0.05, o.fill, o.lift);
    var x0 = -w * 0.36, ww = w * 0.72, y = -h * 0.36, lh = Math.max(h * 0.05, 2.4), n = o.n || 5, i;
    g.bar(x0, y, ww * 0.55, lh * 1.6, o.hc || INK); y += h * 0.16;
    for (i = 0; i < n; i++) { g.bar(x0, y, ww * (i === n - 1 ? 0.5 : 0.84 + 0.16 * hash(i + (o.seed || 0) * 7)), lh, KSM_M); y += h * 0.108; }
    if (o.stamp) g.circ(w * 0.24, h * 0.3, w * 0.1, 0, ORG, g.lw * 0.9);
  }
  // 付箋
  function oSticky(g, s, col, o) {
    o = o || {}; var d = g.sd * (o.lift == null ? 1 : o.lift), f = s * 0.24, c = g.x, a = s / 2;
    if (d > 0.2) { g.rr(-a + d, -a + d, s, s, 2); g.f(g.th.sh); }
    g.poly([-a, -a, a, -a, a, a - f, a - f, a, -a, a], col);
    g.poly([a, a - f, a - f, a - f, a - f, a], mix(col, INK, 0.22));
    if (o.mark !== 0) {
      c.lineCap = 'round';
      g.ln(-s * 0.27, -s * 0.2, s * 0.24, -s * 0.2, INK, g.lw * 0.9);
      g.ln(-s * 0.27, 0, s * 0.08, 0, INK, g.lw * 0.9);
    }
  }
  // 表。fill は埋まった行の数（小数で途中）
  function oSheet(g, w, h, o) {
    o = o || {}; var rows = o.rows || 4, fill = o.fill == null ? rows : o.fill, r = w * 0.045, hh = h / (rows + 1), c = g.x, i, j;
    var cw = [0.3, 0.27, 0.25, 0.18], x, k, y;
    g.card(w, h, r, null, o.lift);
    c.save(); g.rr(-w / 2, -h / 2, w, h, r); c.clip();
    c.fillStyle = g.c(GRN); c.fillRect(-w / 2, -h / 2, w, hh);
    c.fillStyle = g.c(GRN_L); c.fillRect(-w / 2, -h / 2 + hh, w * cw[0], h - hh);
    c.restore();
    var sc = o.scroll || 0, base = o.base || 0, n = sc > 0 ? rows + 1 : rows;
    c.save(); c.beginPath(); c.rect(-w / 2, -h / 2 + hh, w, h - hh); c.clip();                // 行は見出しの下で流れる（scroll で1行ぶん上へ）
    for (i = 2; i <= n; i++) g.ln(-w / 2, -h / 2 + hh * (i - sc), w / 2, -h / 2 + hh * (i - sc), KSM_M, g.lw * 0.5);
    x = -w / 2; for (j = 0; j < 3; j++) { x += w * cw[j]; g.ln(x, -h / 2 + hh, x, h / 2, KSM_M, g.lw * 0.5); }
    for (i = 0; i < n; i++) {
      k = sat(fill - i); if (k <= 0) break; y = -h / 2 + hh * (i + 1.5 - sc);
      for (j = 0, x = -w / 2; j < 3; j++) { g.bar(x + w * cw[j] * 0.18, y - hh * 0.13, w * cw[j] * (0.42 + 0.22 * hash(((i + base) % 4) * 3 + j)) * eOut(sat(k * 1.6 - j * 0.2)), hh * 0.26, j ? KSM : GRN); x += w * cw[j]; }
      if (k > 0.55) oCheck(g, w / 2 - w * cw[3] * 0.5, y, hh * 0.3 * eBack(seg(k, 0.55, 1)), ORG);
    }
    c.restore();
    g.ln(-w / 2, -h / 2 + hh, w / 2, -h / 2 + hh, g.th.line, g.lw * 0.8);
    for (j = 0, x = -w / 2; j < 3; j++) { g.bar(x + w * cw[j] * 0.2, -h / 2 + hh * 0.36, w * cw[j] * 0.5, hh * 0.28, '#FFFFFF'); x += w * cw[j]; }
    g.rr(-w / 2, -h / 2, w, h, r); g.s();
  }
  function oCheck(g, x, y, s, col) {
    if (s <= 0.2) return; var c = g.x; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x - s * 0.25, y + s * 0.7); c.lineTo(x + s, y - s * 0.75); g.s(col, Math.max(g.lw * 0.95, s * 0.36));
  }
  // 封筒。open 0（閉じている）〜1（ふたが開いている）。nf はふたを描かない（ふたと本体の間に手紙をはさむとき）
  function oEnv(g, w, h, o) {
    o = o || {}; var c = g.x, op = o.open || 0;
    if (op > 0.02 && !o.nf) g.poly([-w / 2, -h / 2, 0, -h / 2 - h * 0.52 * op, w / 2, -h / 2], g.th.paper);
    g.card(w, h, w * 0.05, o.fill, o.lift);
    c.beginPath(); c.moveTo(-w / 2, h / 2); c.lineTo(-w * 0.1, -h * 0.02); c.moveTo(w / 2, h / 2); c.lineTo(w * 0.1, -h * 0.02); g.s(KSM_M, g.lw * 0.6);
    if (op < 0.98) {
      var ty = lerp(h * 0.1, -h / 2, op);
      c.beginPath(); c.moveTo(-w / 2 + 1, -h / 2 + 1); c.lineTo(0, ty); c.lineTo(w / 2 - 1, -h / 2 + 1); g.s(null, g.lw * 0.9);
      if (o.seal) g.circ(0, ty, w * 0.075 * o.seal, o.sealc || ORG, null, g.lw * 0.8);
    }
  }
  // スマホ。draw(g, 画面の幅, 画面の高さ) で中を描く
  function oPhone(g, w, h, o) {
    o = o || {}; var r = w * (o.r || 0.18), d = g.sd * (o.lift == null ? 1 : o.lift), b = w * (o.bz || 0.075), c = g.x;
    if (d > 0.2) { g.rr(-w / 2 + d, -h / 2 + d, w, h, r); g.f(g.th.sh); }
    g.box(-w / 2, -h / 2, w, h, r, g.th.body);
    g.box(-w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b, r - b, g.th.paper, 0);
    if (o.draw) { c.save(); g.rr(-w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b, r - b); c.clip(); o.draw(g, w - 2 * b, h - 2 * b); c.restore(); }
    g.bar(-w * 0.13, -h / 2 + b * 1.5, w * 0.26, Math.max(b * 0.8, 2), g.th.body);
  }
  // ブラウザーの窓
  function oWin(g, w, h, o) {
    o = o || {}; var r = Math.max(w * 0.035, 3), tb = Math.max(h * 0.11, 7), c = g.x, i;
    g.card(w, h, r, null, o.lift);
    c.save(); g.rr(-w / 2, -h / 2, w, h, r); c.clip();
    c.fillStyle = g.c(KSM_L); c.fillRect(-w / 2, -h / 2, w, tb);
    if (o.draw) { c.translate(0, tb / 2); o.draw(g, w, h - tb); }
    c.restore();
    g.ln(-w / 2, -h / 2 + tb, w / 2, -h / 2 + tb, null, g.lw * 0.7);
    for (i = 0; i < 3; i++) g.circ(-w / 2 + tb * (0.62 + i * 0.62), -h / 2 + tb / 2, tb * 0.17, [ORG, KSM, GRN][i], 0);
    g.rr(-w / 2, -h / 2, w, h, r); g.s();
  }
  // マグ（上から）
  function oMug(g, r) {
    var d = g.sd; g.circ(d, d, r, g.th.sh, 0);
    g.box(r * 0.7, -r * 0.2, r * 0.62, r * 0.4, r * 0.18, g.th.paper);
    g.circ(0, 0, r, g.th.paper); g.circ(0, 0, r * 0.7, mix(ORG, INK, 0.52), null, g.lw * 0.8);
    g.x.beginPath(); g.x.arc(0, 0, r * 0.46, PI * 1.1, PI * 1.55); g.s(ORG_M, g.lw * 0.7);
  }
  // 鉛筆（横向き）
  function oPencil(g, L) {
    var t = L * 0.085;
    g.box(-L / 2 + L * 0.08, -t / 2, L * 0.74, t, 1, ORG_M); g.box(-L / 2, -t / 2, L * 0.09, t, t * 0.3, KSM_M);
    g.poly([L * 0.32, -t / 2, L / 2, 0, L * 0.32, t / 2], g.th.paper); g.poly([L * 0.435, -t * 0.19, L / 2, 0, L * 0.435, t * 0.19], INK, 0);
  }
  // クリップ
  function oClip(g, s) {
    var c = g.x; c.beginPath(); c.moveTo(s * 0.3, -s * 0.1); c.lineTo(-s * 0.3, -s * 0.1); c.arc(-s * 0.3, s * 0.05, s * 0.15, -PI / 2, PI / 2, true);
    c.lineTo(s * 0.38, s * 0.2); c.arc(s * 0.38, 0, s * 0.2, PI / 2, -PI / 2, true); c.lineTo(-s * 0.2, -s * 0.2);
    g.s(g.th.dark ? KSM : KSM_D, g.lw * 0.8);
  }
  // 矢印のカーソル（先が原点）
  function oCursor(g, s) {
    var p = [0, 0, 0, s, s * 0.27, s * 0.77, s * 0.45, s * 1.17, s * 0.62, s * 1.09, s * 0.44, s * 0.7, s * 0.73, s * 0.7], d = g.sd * 0.8, c = g.x;
    c.save(); c.translate(d, d); g.poly(p, g.th.sh, 0); c.restore();
    g.poly(p, '#FFFFFF');
  }
  // ランタン（足元の中央が原点・高さ h）。lit 0〜1、kind 0 角・1 丸・2 小さい家の形
  function oLantern(g, h, lit, kind) {
    kind = kind || 0; var w = h * (kind === 1 ? 0.66 : 0.52), c = g.x, bh = h * 0.1, ch = h * 0.15, gh = h * 0.5, gy = -bh - gh, cap = kind === 2 ? ORG : GRN;
    if (lit > 0.01) g.glow(0, gy + gh / 2, h * (1.25 + 0.06 * Math.sin(g.T * 2.3 + h)), lit);
    c.beginPath(); c.arc(0, gy - ch - h * 0.07, h * 0.1, PI * 0.9, PI * 2.1); g.s(null, g.lw);
    g.box(-w * 0.42, gy - 1, w * 0.84, gh + 2, kind === 1 ? w * 0.34 : w * 0.1, mix(KSM_L, WARM, lit));
    if (kind !== 1) g.ln(0, gy, 0, gy + gh, lit > 0.5 ? FLAME_M : KSM_M, g.lw * 0.5);
    if (lit > 0.02) {
      var fy = gy + gh * 0.68, fr = h * 0.085 * eOut(lit) * (1 + 0.08 * Math.sin(g.T * 8 + h));
      c.beginPath(); c.arc(0, fy, fr, -0.2 * PI, 1.2 * PI); c.quadraticCurveTo(-fr * 0.5, fy - fr * 1.1, 0, fy - fr * 2.2); c.quadraticCurveTo(fr * 0.5, fy - fr * 1.1, fr * Math.cos(-0.2 * PI), fy + fr * Math.sin(-0.2 * PI));
      c.closePath(); g.f(FLAME); g.circ(0, fy, fr * 0.5, FLAME_L, 0);
    }
    if (kind === 2) g.poly([-w * 0.56, gy, 0, gy - ch * 1.25, w * 0.56, gy], cap);
    else g.poly([-w * 0.5, gy, -w * 0.3, gy - ch, w * 0.3, gy - ch, w * 0.5, gy], cap);
    g.box(-w / 2, -bh, w, bh, 2, cap);
  }
  // 種類の名前で描く（机の物の一覧から）
  function drawThing(g, it, u, o) {
    switch (it.k) {
      case 'doc': oDoc(g, 150 * u * (it.s || 1), 195 * u * (it.s || 1), { hc: it.c, stamp: it.st, seed: it.sd, lift: o && o.lift }); break;
      case 'sticky': oSticky(g, 92 * u * (it.s || 1), it.c, o); break;
      case 'sheet': oSheet(g, 220 * u, 150 * u, o && o.rows ? o : { rows: 4, fill: 2, lift: o && o.lift }); break;
      case 'env': oEnv(g, 170 * u, 115 * u, o); break;
      case 'phone': oPhone(g, 92 * u, 172 * u, o); break;
      case 'win': oWin(g, 210 * u, 150 * u, o); break;
      case 'mug': oMug(g, 46 * u); break;
      case 'pencil': oPencil(g, 170 * u); break;
      case 'clip': oClip(g, 44 * u); break;
    }
  }

  /* ---------- 案内人（動画と同じデフォルメの絵。縮めただけで、描き足しも反転もしない） ---------- */
  var CHM = {"akari_komaru":{"w":185,"h":400,"b":[50,87,84,34]},"akari_ok":{"w":180,"h":400,"b":[41,85,93,38]},"akari_wave":{"w":198,"h":400,"b":[46,88,88,35]},"aoi_think":{"w":210,"h":400,"b":[48,111,109,53]},"aoi_show":{"w":234,"h":400,"b":[73,113,108,53]},"aoi_phone":{"w":197,"h":400,"b":[47,125,104,43]},"aoi_happy":{"w":209,"h":400,"b":[48,116,108,51]},"aoi_map":{"w":209,"h":400},"fla_palm":{"w":201,"h":400}};
  var CHI = {}, onAsset = function () {};
  function chImg(n) {
    var e = CHI[n];
    if (!e) {
      e = CHI[n] = { img: new Image(), ok: false };
      e.img.onload = function () { e.ok = true; onAsset(); };
      e.img.src = BASE + 'ch/' + n + '.webp';
    }
    return e.ok ? e.img : null;
  }
  function chLoad(list) { for (var i = 0; i < list.length; i++) { chImg(list[i]); if (CHM[list[i]].b) chImg(list[i] + '_b'); } }
  // 足元の中央が (x, y)、高さ h。o.a 濃さ・o.sx/sy 伸び縮み・o.seed まばたきのずれ
  GP.ch = function (name, x, y, h, o) {
    o = o || {}; var m = CHM[name], im = chImg(name), a = o.a == null ? 1 : o.a;
    if (!im || a <= 0.004) return;
    var w = h * m.w / m.h, c = this.x, T = this.T, sd = o.seed || 0, k = h / m.h;
    var sy = (o.sy || 1) * (1 + 0.007 * Math.sin(T * 1.9 + sd)), sx = o.sx || 1, old = c.globalAlpha;
    if (this.th.dark) this.glow(x, y - h * 0.5, h * 0.78, 0.6 * a * (o.sha == null ? 1 : o.sha));
    c.save(); c.globalAlpha = old * a;
    if (o.sha !== 0) { c.globalAlpha = old * a * (o.sha == null ? 1 : o.sha); c.fillStyle = this.c(this.th.sh); c.beginPath(); c.ellipse(x, y - h * 0.012, w * 0.4 * sx, h * 0.03, 0, 0, TAU); c.fill(); c.globalAlpha = old * a; }
    c.translate(x, y - (o.hop || 0)); c.scale(sx, sy); c.drawImage(im, -w / 2, -h, w, h);
    if (m.b && (T + sd * 1.7) % 4.6 < 0.13) {
      var bi = chImg(name + '_b'); if (bi) c.drawImage(bi, -w / 2 + m.b[0] * k, -h + m.b[1] * k, m.b[2] * k, m.b[3] * k);
    }
    c.restore();
  };
  // 立ち姿を入れ替える（縮んで、弾んで出る）
  function chSwap(g, a, b, t, x, y, h, seed) {
    if (t <= 0) return g.ch(a, x, y, h, { seed: seed });
    if (t >= 1) return g.ch(b, x, y, h, { seed: seed });
    if (t < 0.4) { var k = eIn(t / 0.4); g.ch(a, x, y, h, { sy: 1 - 0.12 * k, sx: 1 + 0.06 * k, seed: seed }); }
    else { var q = (t - 0.4) / 0.6; g.ch(b, x, y, h, { sy: 0.88 + 0.12 * eSpring(q), sx: 1.06 - 0.06 * eOut(q), seed: seed }); }
  }
  // 人物が出てくる（透けさせない）。side 1 右から・-1 左から弾んで入る。0 は下からひょこっと顔を出して跳び上がる
  function chIn(g, name, t, x, y, h, seed, side) {
    if (t <= 0) return;
    if (t >= 1) return g.ch(name, x, y, h, { seed: seed });
    if (!side) {
      var d = g.Y1 - y + h, peek = eOut(sat(t / 0.3)) * 0.3, up = eBack(sat((t - 0.48) / 0.52));
      return g.ch(name, x, y, h, { seed: seed, hop: -d * (1 - lerp(peek, 1, up)), sha: sat((t - 0.6) / 0.4), sy: 1 + 0.05 * bump(sat((t - 0.48) / 0.4)) });
    }
    var w = h * CHM[name].w / CHM[name].h, x0 = side < 0 ? g.X0 - w * 0.7 : g.X1 + w * 0.7, e = eOut(sat(t));
    g.ch(name, lerp(x0, x, e), y, h, { seed: seed, hop: Math.abs(Math.sin(t * PI * 3)) * h * 0.075 * (1 - t), sy: 1 + 0.035 * Math.sin(t * PI * 6) * (1 - t) });
  }

  /* ---------- 図の置き場（名前 → { ch: 使う絵, txt: 図の中の字, draw(g, p) }） ---------- */
  var FIG = {};

  /* ---------- 机（整える・伝える・届けるの3つは、同じ散らかった机から始まる） ---------- */
  // w は横長（1200×640）、t は縦長（390×520）での [x, y, 傾き]。人物が立つ右下の隅には物を置かない
  var DESK = [
    { n: 'mug', k: 'mug', w: [1100, 112, 0], t: [354, 32, 0] },
    { n: 'c1', k: 'clip', w: [355, 318, 0.6], t: [135, 210, 0.6] },
    { n: 'c2', k: 'clip', w: [760, 340, -0.4], t: [245, 214, -0.4] },
    { n: 'c3', k: 'clip', w: [560, 562, 0.2], t: [130, 325, 0.2] },
    { n: 'pen', k: 'pencil', w: [880, 578, -0.08], t: [185, 432, -0.08] },
    { n: 'dS', k: 'doc', c: INK, sd: 5, s: 0.7, w: [125, 120, 0.25], t: [40, 54, 0.25] },
    { n: 'dA', k: 'doc', c: INK, sd: 1, w: [285, 175, -0.2], t: [120, 74, -0.2] },
    { n: 'dB', k: 'doc', c: GRN, st: 1, sd: 2, w: [540, 140, 0.12], t: [225, 68, 0.12] },
    { n: 'dC', k: 'doc', c: ORG, sd: 3, w: [815, 200, -0.09], t: [330, 108, -0.09] },
    { n: 'sh', k: 'sheet', w: [400, 470, 0.09], t: [85, 262, 0.09] },
    { n: 'en', k: 'env', w: [160, 490, 0.14], t: [75, 378, 0.14] },
    { n: 'ph', k: 'phone', w: [700, 470, -0.2], t: [200, 288, -0.2] },
    { n: 's6', k: 'sticky', c: KSM_L, w: [130, 300, 0.1], t: [36, 152, 0.1] },
    { n: 's1', k: 'sticky', c: ORG_L, w: [440, 300, -0.2], t: [150, 166, -0.2] },
    { n: 's3', k: 'sticky', c: ORG_M, w: [625, 320, 0.1], t: [232, 162, 0.1] },
    { n: 's2', k: 'sticky', c: GRN_L, w: [672, 92, 0.24], t: [318, 192, 0.24] },
    { n: 's4', k: 'sticky', c: KSM_L, w: [962, 95, -0.12], t: [95, 168, -0.12] },
    { n: 's5', k: 'sticky', c: GRN_M, w: [860, 440, 0.12], t: [270, 302, 0.12] }
  ];
  var DI = {}, KW = { doc: 150, sheet: 220, env: 170, phone: 92, sticky: 92, pencil: 170, clip: 44, mug: 92 };
  (function () { for (var i = 0; i < DESK.length; i++) DI[DESK[i].n] = DESK[i]; })();
  function deskA(g, n) { return g.wide ? DI[n].w : DI[n].t; }
  // 物を a（散らかった所。省くと机の上の元の場所）から b（持ち場 [x, y, 傾き, 大きさ, 薄さ]）へ運ぶ。t 0〜1。途中は少し浮く
  function deskAt(g, it, a, b, t, o) {
    var c = g.x, u = g.wide ? 1 : 0.5, e = 0, lift = 0, d0 = g.dim, x, y, r, s;
    a = a || (g.wide ? it.w : it.t);
    if (b && t > 0) { e = t >= 1 ? 1 : eIO(t); lift = bump(t); }
    x = b ? lerp(a[0], b[0], e) : a[0]; y = (b ? lerp(a[1], b[1], e) : a[1]) - lift * 30 * u;
    r = (b ? lerp(a[2], b[2], e) : a[2]) + (1 - e) * 0.016 * Math.sin(g.T * 0.7 + a[0] * 0.05) + lift * 0.09 * Math.sin(t * TAU);
    s = b ? lerp(1, b[3] || 1, e) : 1; if (b && b[4]) g.dim = Math.max(d0, b[4] * e);
    o = o || {}; if (o.lift == null) o.lift = 1 + lift * 1.6;
    c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); drawThing(g, it, u, o); c.restore(); g.dim = d0;
  }
  // 使わない物を、盆の上にそろえて片づける（色は薄めず、そのままの濃さで並べる）。R = [左端, 1段目の中心の高さ, 大きさ, 幅, 段の高さ]。ov は物ごとの出発点と進み { 名前: { a: [x, y, 傾き], t: 0〜1 } }
  function deskTidy(g, p, t0, names, R, ov) {
    var u = g.wide ? 1 : 0.5, x = R[0], y = R[1], i, it, w, pos = [], xm = 0, pad = 14 * u, a = eOut(seg(p, t0 - 0.02, t0 + 0.07)), o;
    for (i = 0; i < names.length; i++) {
      it = DI[names[i]]; w = KW[it.k] * (it.s || 1) * R[2] * u;
      if (x + w > R[0] + R[3] + 0.5) { x = R[0]; y += R[4]; }
      pos.push(x + w / 2, y); x += w + 10 * u; if (x > xm) xm = x;
    }
    if (a > 0) g.at((R[0] + xm - 10 * u) / 2, (R[1] + y) / 2 + (1 - a) * 26 * u, 0, 0.72 + 0.28 * a, function () {
      var tw = xm - 10 * u - R[0] + pad * 2, th = y - R[1] + R[4];
      g.box(-tw / 2 + g.sd, -th / 2 + g.sd, tw, th, 12 * u, g.th.sh, 0);
      g.box(-tw / 2, -th / 2, tw, th, 12 * u, g.th.road, g.th.line, g.lw);
    });
    for (i = 0; i < names.length; i++) {
      o = ov && ov[names[i]];
      deskAt(g, DI[names[i]], o ? o.a : null, [pos[i * 2], pos[i * 2 + 1], 0, R[2], 0], o ? o.t : seg(p, t0 + i * 0.011, t0 + 0.13 + i * 0.011));
    }
  }
  // 細い道（灯りが引く線）。t0〜t1 を描く
  function rail(g, cu, t0, t1, rw, lit) {
    var c = g.x; if (!cu.trace(c, t0, t1)) return;
    g.s(g.th.line, rw + g.lw * 2); cu.trace(c, t0, t1); g.s(lit ? (g.th.dark ? WARM : ORG_L) : g.th.road, rw);
  }

  /* ---------- totonoeru：整える（ばらばらの手作業が、ひとつの流れになって自動で回る） ---------- */
  (function () {
    // 流れの時計（紙1枚ぶん = 1）。S0 で動き出し、はじめは少し速く、p = 1 で C0 になって一定の速さへ落ち着く
    var C = [null, null], S0 = 0.519, C0 = 4.3, RT = 7.5, AC = 2.98, NS = 14;
    function cfg(g) {
      var i = g.wide ? 0 : 1; if (C[i]) return C[i];
      var K = g.wide
        ? { u: 1, st: [[165, 270], [480, 270], [812, 275]], ss: 1.2, mid: [], back: [[950, 287], [972, 370], [915, 453], [545, 469], [185, 457], [95, 405], [103, 325]],
            g1: [97, 197], g2: [124, 206], ch: [1092, 614, 300], cur: [850, 596], in0: [640, -30], hov: [520, 330], tidy: [62, 578, 0.56, 720, 108], cs: 30, fly: [172, -122], arc: 34, zr: 1.7,
            names: ['s6', 's2', 's3', 's4', 's5', 'dS', 'ph', 'pen', 'c1', 'c2', 'c3'] }
        : { u: 0.5, st: [[88, 104], [292, 108], [172, 272]], ss: 1.35, mid: [[352, 176], [312, 252]], back: [[76, 270], [30, 212], [38, 150]],
            g1: [50, 144], g2: [66, -64], ch: [325, 512, 170], cur: [120, 500], in0: [200, -20], hov: [190, 190], tidy: [18, 368, 0.7, 250, 50], cs: 20, fly: [16, -86], arc: 5, zr: 0.6,
            names: ['s6', 's2', 's3', 's4', 's5', 'dS', 'ph', 'pen', 'c1', 'c2', 'c3'] };
      var pts = [K.st[0], K.st[1]].concat(K.mid, [K.st[2]], K.back, [K.st[0]]), hs = [195, 150, 240], k, r;
      r = K.rail = new Curve(pts, NS); K.d1 = r.D[NS]; K.d2 = r.D[NS * (2 + K.mid.length)]; K.t2 = K.d2 / r.L; K.top = [];
      for (k = 0; k < 3; k++) K.top.push([K.st[k][0], K.st[k][1] - hs[k] * K.u * K.ss / 2 - 20 * K.u]);
      K.a1 = K.g1[0]; K.b1 = K.g1[1]; K.a2 = K.d1 + K.g2[0]; K.b2 = K.g2[1] < 0 ? K.d2 + K.g2[1] : K.d1 + K.g2[1];
      K.nd = Math.round(r.L / ((K.b1 - K.a1) / 1.5));                               // 道の上の点は、紙と同じ速さで流れる
      return (C[i] = K);
    }
    // 灯りの見回り（0〜1 で1周）。始まりの p からも同じ値を引く
    function phase(p, L, loop) {
      if (p < 0.66) return -1;
      if (p < 0.74) return lerp(0.06, 0.16, seg(p, 0.66, 0.74));
      if (p < 1) return lerp(0.16, 0.6, seg(p, 0.74, 1));
      return (0.6 + L / loop) % 1;
    }
    function tDraw(K, p) { return p < 0.5 ? K.t2 * eIO(seg(p, 0.36, 0.5)) : lerp(K.t2, 1, eIO(seg(p, 0.5, 0.63))); }
    function hop(K, a, b, t, h) { var e = eIO(sat(t)); K.lx = lerp(a[0], b[0], e); K.ly = lerp(a[1], b[1], e) - bump(e) * h; }
    function light(K, p, ph) {
      var u = K.u, t, r = K.rail, T = K.top;
      if (ph < 0) {
        if (p < 0.24) { t = eOut(seg(p, 0.14, 0.24)); K.lx = lerp(K.in0[0], K.hov[0], t); K.ly = lerp(K.in0[1], K.hov[1], t); }
        else if (p < 0.3) { K.lx = K.hov[0] + Math.sin((p - 0.24) * 105) * 16 * u; K.ly = K.hov[1] + Math.sin((p - 0.24) * 210) * 5 * u; }
        else if (p < 0.36) { t = eIO(seg(p, 0.3, 0.36)); K.lx = lerp(K.hov[0], K.st[0][0], t); K.ly = lerp(K.hov[1], K.st[0][1], t) - bump(t) * 46 * u; }
        else if (p < 0.63) { r.at(tDraw(K, p)); K.lx = r.X; K.ly = r.Y; }
        else hop(K, K.st[0], T[0], seg(p, 0.63, 0.66), 10 * u);
        return;
      }
      if (ph >= 0.06 && ph < 0.16) hop(K, T[0], T[1], (ph - 0.06) / 0.1, 50 * u);
      else if (ph >= 0.16 && ph < 0.6) { t = ((ph - 0.16) * 10) % 1; K.lx = T[1][0]; K.ly = T[1][1] - bump(sat(t * 2.5)) * 9 * u; }
      else if (ph >= 0.6 && ph < 0.72) hop(K, T[1], T[2], (ph - 0.6) / 0.12, 50 * u);
      else if (ph >= 0.72 && ph < 0.84) { K.lx = T[2][0]; K.ly = T[2][1] - bump(seg(ph, 0.765, 0.81)) * 16 * u; }
      else {                                                                      // 帰り道を走って、束の上へ戻る
        t = ((ph + 1 - 0.84) % 1) / 0.22; r.at(lerp(K.t2, 1, eIO(t)));
        var a = 1 - sat(t / 0.14), b = sat((t - 0.84) / 0.16);
        K.lx = r.X; K.ly = r.Y + (T[2][1] - K.st[2][1]) * a + (T[0][1] - K.st[0][1]) * eIO(b);
      }
    }
    function chip(g, x, y, w, s, kind) {                                           // 運ばれる小さな紙（kind 1 は済みの印つき）
      if (s <= 0.02) return; var c = g.x; c.save(); c.translate(x, y); c.scale(s, s);
      g.box(-w / 2 + g.sd * 0.7, -w * 0.65 + g.sd * 0.7, w, w * 1.3, w * 0.12, g.th.sh, 0);
      g.box(-w / 2, -w * 0.65, w, w * 1.3, w * 0.12, g.th.paper, null, g.lw * 0.8);
      g.bar(-w * 0.32, -w * 0.42, w * 0.44, w * 0.16, kind ? GRN : INK); g.bar(-w * 0.32, -w * 0.1, w * 0.64, w * 0.1, KSM_M); g.bar(-w * 0.32, w * 0.16, w * (kind ? 0.3 : 0.5), w * 0.1, KSM_M);
      if (kind) oCheck(g, w * 0.17, w * 0.36, w * 0.15, ORG);
      c.restore();
    }

    FIG.totonoeru = {
      ch: ['akari_komaru', 'akari_ok'], txt: 'z',
      draw: function (g, pr) {
        g.gfit = 1;
        // 手で運ぶ前半は少し早送りにして、流れが回る後半に時間を使う
        var p = pr < 0.3 ? pr * 1.2 : 0.36 + (pr - 0.3) * 0.9143, dpp = pr < 0.3 ? 1.2 : 0.9143;
        var c = g.x, K = cfg(g), u = K.u, T = g.T, th = g.th, st = K.st, ss = K.ss, R = K.rail, i, t, m, k, s, x, y, z, row;
        var ph = phase(p, g.L, g.loop), rw = g.v(14, 8), run = seg(p, 0.6, 0.9);
        var cy = pr >= 1 ? C0 + (g.L % g.loop) / (g.loop / 4) : pr < S0 ? -1 : C0 - RT * (1 - pr) - AC * (1 - pr) * (1 - pr);
        light(K, p, ph); var lx = K.lx, ly = K.ly, vx, vy;
        if (pr < 1) { light(K, p - 0.002, phase(p - 0.002, 0, 1)); vx = (lx - K.lx) / 0.002 * g.pv * dpp; vy = (ly - K.ly) / 0.002 * g.pv * dpp; }
        else { light(K, 1, (ph + 0.998) % 1); vx = (lx - K.lx) / 0.002 / g.loop; vy = (ly - K.ly) / 0.002 / g.loop; }

        // 1) 回り出すと、机ぜんたいが明るくなる
        g.glow(g.v(520, 195), g.v(300, 190), g.v(700, 360), 0.34 * run);
        // 2) 灯りが引いた線（流れの道）と、その上を流れる点
        var td = tDraw(K, p);
        if (p > 0.36) {
          rail(g, R, 0, td, rw, 1);
          var fl = cy > 0 ? cy % 1 : 0;
          for (i = 0; i < K.nd; i++) { t = (i + fl) / K.nd; if (t > td - 0.015) continue; R.at(t); g.circ(R.X, R.Y, rw * 0.13, ORG, 0); }
        }
        // 3) 使わない物は、下の盆にそろえて片づく
        deskAt(g, DI.mug);
        deskTidy(g, p, 0.4, K.names, K.tidy);
        // 4) 持ち場につく物（書類の束 → 表 → 封筒）
        var q = cy > 0 ? cy % 1 : 0, pick = cy >= 0 ? bump(seg(q, 0, 0.32)) : 0, op = cy < 0 ? 0 : eIO(seg(cy, 0.2, 1)), gulp = cy >= 2.65 ? bump(seg((cy - 2.65) % 1, 0, 0.36)) : 0;
        var fill = 2, scr = 0, base = 0, qq, land = 0;
        if (cy >= 3.1) { qq = (cy - 3.1) % 1; fill = 3 + eOut(seg(qq, 0, 0.3)); scr = eIO(seg(qq, 0.55, 0.85)); base = Math.floor(cy - 3.1) % 4; land = bump(seg(qq, 0, 0.3)); }
        else if (cy >= 2.1) { fill = 2 + eOut(seg(cy, 2.1, 2.4)); land = bump(seg(cy, 2.1, 2.4)); }
        if (p > 0.56) for (i = 0; i < 3; i++) g.glow(st[i][0], st[i][1], 175 * u * ss, 0.3 * seg(p, 0.58 + i * 0.03, 0.7 + i * 0.03) + 0.2 * (i === 0 ? pick : i === 1 ? land : gulp));
        deskAt(g, DI.en, null, [st[2][0], st[2][1] + gulp * 5 * u, 0, ss], seg(p, 0.49, 0.61), { open: op });
        deskAt(g, DI.sh, null, [st[1][0], st[1][1], 0, ss], seg(p, 0.45, 0.57), { rows: 4, fill: fill, scroll: scr, base: base });
        var a1 = deskA(g, 'dA'), a3 = deskA(g, 'dC'), d1 = eIO(seg(p, 0.05, 0.14)), d3 = eIO(seg(p, 0.25, 0.33));
        var A1 = [a1[0] + 62 * u * d1, a1[1] + 30 * u * d1 + Math.sin(p * 140) * 3 * u * bump(d1), a1[2] + 0.06 * Math.sin(p * 120) * bump(d1)];
        var A3 = [a3[0] - 52 * u * d3, a3[1] + 34 * u * d3 + Math.sin(p * 140) * 3 * u * bump(d3), a3[2] - 0.06 * Math.sin(p * 120) * bump(d3)];
        deskAt(g, DI.dA, A1, [st[0][0] - 24 * u * ss, st[0][1] + 5 * u, -0.09, ss], seg(p, 0.37, 0.48));
        deskAt(g, DI.dB, null, [st[0][0], st[0][1], 0, ss], seg(p, 0.4, 0.51));
        deskAt(g, DI.dC, A3, [st[0][0] + 24 * u * ss, st[0][1] - 5 * u - pick * 6 * u, 0.08, ss], seg(p, 0.43, 0.54));
        deskAt(g, DI.s1, null, [st[0][0] + 78 * u * ss, st[0][1] - 84 * u * ss - pick * 6 * u, 0.1, 0.6], seg(p, 0.53, 0.62));
        // 5) 線の上を運ばれる紙：束から1枚ずつ出て表に入り、済みの印がついて封筒へ。封筒からは、封をした手紙が次々に出ていく
        var cw = 34 * u * ss, ytop = st[2][1] - 57.5 * u * ss, sw = 220 * u * ss, hh = 30 * u * ss, mx = st[2][0], my = st[2][1] - 50 * u * ss;
        if (cy >= 0) {
          for (m = 2; m >= 0; m--) {                                                // 束 → 表
            k = Math.floor(cy) - m; s = cy - k; if (k < 0 || s >= 2.2) continue; row = k === 0 ? 2 : 3;
            if (s < 0.3) { R.at(K.a1 / R.L); x = R.X; y = R.Y - (1 - eOut(s / 0.3)) * 14 * u; z = eBack(s / 0.3); }
            else if (s < 1.8) { R.at(lerp(K.a1, K.b1, (s - 0.3) / 1.5) / R.L); x = R.X; y = R.Y; z = 1; }
            else { t = eIO((s - 1.8) / 0.4); R.at(K.b1 / R.L); x = lerp(R.X, st[1][0] - sw * 0.3, t); y = lerp(R.Y, st[1][1] + hh * (row - 1), t); z = lerp(1, 0.3, t) * (1 - seg(s, 2.08, 2.2)); }
            chip(g, x, y, cw, z, 0);
          }
          for (m = 2; m >= 0; m--) {                                                // 表 → 封筒
            k = Math.floor(cy - 0.4) - m; s = cy - 0.4 - k; if (k < 0 || s >= 2.3) continue; row = k < 3 ? k : 3;
            if (s < 0.3) { t = eIO(s / 0.3); R.at(K.a2 / R.L); x = lerp(st[1][0] + sw * 0.4, R.X, t); y = lerp(st[1][1] + hh * (row - 1), R.Y, t); z = lerp(0.3, 1, t) * seg(s, 0, 0.07); }
            else if (s < 1.8) { R.at(lerp(K.a2, K.b2, (s - 0.3) / 1.5) / R.L); x = R.X; y = R.Y; z = 1; }
            else {                                                                  // 線を離れて弧を描き、封筒の口へ上から入る（口の縁より下は見えない）
              t = (s - 1.8) / 0.5; R.at(K.b2 / R.L); x = lerp(R.X, mx, eIO(t)); z = 0.92;
              y = t < 0.5 ? lerp(R.Y, ytop - 44 * u * ss, eOut(t / 0.5)) : lerp(ytop - 44 * u * ss, ytop + 30 * u * ss, eIn((t - 0.5) / 0.5));
              if (t >= 0.5) { c.save(); c.beginPath(); c.rect(x - cw, ytop - 200 * u, cw * 2, 200 * u); c.clip(); chip(g, x, y, cw, z, 1); c.restore(); continue; }
            }
            chip(g, x, y, cw, z, 1);
          }
          for (m = 2; m >= 0; m--) {                                                // 封筒 → 外へ
            k = Math.floor(cy - 2.6) - m; s = cy - 2.6 - k; if (k < 0 || s >= 2.2) continue;
            t = s / 2.2; z = 0.38 * eBack(seg(s, 0, 0.35)) * (1 - eIn(seg(t, 0.6, 1))); if (z <= 0.01) continue;
            x = lerp(t, eOut(t), 0.5);
            c.save(); c.translate(mx + K.fly[0] * x, my - 8 * u + K.fly[1] * x - bump(t) * K.arc); c.rotate(-0.1 - 0.3 * t + 0.05 * Math.sin(s * 5)); c.scale(z, z);
            oEnv(g, 170 * u * ss, 115 * u * ss, { seal: 1, lift: 2 }); c.restore();
          }
        }
        // 6) カーソル（手で運んでいた人）。仕事が流れ出すと、隅で横になって休む
        var cs = K.cs, o1 = [A1[0] + 16 * u, A1[1] + 12 * u], o3 = [A3[0] + 16 * u, A3[1] + 12 * u], cx, cyy, go = eIO(seg(p, 0.46, 0.62)), lie = eBack(seg(p, 0.6, 0.69));
        if (p < 0.17) { cx = o1[0]; cyy = o1[1]; }
        else if (p < 0.24) { t = eIO(seg(p, 0.17, 0.24)); cx = lerp(o1[0], o3[0], t); cyy = lerp(o1[1], o3[1], t) - bump(t) * 30 * u; }
        else { cx = lerp(o3[0], K.cur[0], go); cyy = lerp(o3[1], K.cur[1], go) - bump(seg(p, 0.425, 0.47)) * 34 * u - bump(go) * 20 * u; }
        c.save(); c.translate(cx, cyy); c.rotate(lie * 1.32 + 0.3 * bump(seg(p, 0.425, 0.47))); c.scale(1 + 0.035 * Math.sin(T * 1.7) * lie, 1); oCursor(g, cs); c.restore();
        if (p > 0.7) for (i = 0; i < 3; i++) {
          t = (T * 0.3 + i / 3) % 1;
          g.al(Math.sin(t * PI) * seg(p, 0.7, 0.76), function () { g.txt('z', cx + cs * 0.2 + t * cs * 1.5 + Math.sin(t * 7 + i) * 4 * u, cyy - cs * 1.25 - t * cs * K.zr, 13 + t * 7, th.sub, 'center', 'en'); });
        }
        // 7) あかり（困り顔 → OK）
        chSwap(g, 'akari_komaru', 'akari_ok', seg(p, 0.79, 0.87), K.ch[0], K.ch[1], K.ch[2], 1);
        // 8) 主役の灯り
        if (p > 0.14) g.spark(lx, ly, g.v(12, 8) * (1 + 0.1 * bump(seg(ph, 0.56, 0.6))), vx, vy);
      }
    };
  })();

  /* ---------- tsutaeru：伝える（絡まった関係がほどけ、一目で分かる図になり、動画の画面になる） ---------- */
  (function () {
    var C = [null, null], CARD = ['s1', 's3', 's2'], CIX = [2, 5, 10];
    function cfg(g) {
      var i = g.wide ? 0 : 1; if (C[i]) return C[i];
      var K = g.wide
        ? { u: 1, tg: [[130, 300], [290, 410], [440, 300], [560, 190], [720, 240], [625, 320], [500, 390], [770, 395], [962, 95], [810, 50], [672, 92], [745, 225], [860, 440], [940, 300]],
            l0: [185, 232], l1: [795, 232], nx: 0, ny: 1, wait: [868, 232], ph: [478, 266, 444, 784, -PI / 2], cs: 1.85, bar: [232, 420, 516],
            cap: [-72, 116, 144, 22, 11], ch: [1078, 614, 300], tidy: [60, 580, 0.42, 800, 100], in0: [1010, -30], hov: [-12, -52] }
        : { u: 0.5, tg: [[36, 152], [88, 222], [150, 166], [196, 118], [272, 136], [232, 162], [186, 206], [300, 252], [95, 168], [52, 246], [318, 192], [346, 250], [270, 302], [345, 292]],
            l0: [102, 44], l1: [102, 308], nx: 1, ny: 0, wait: [102, 352], ph: [136, 204, 240, 384, 0], cs: 1.5, bar: [72, 357, 148],
            cap: [50, -12, 82, 15, 6.5], ch: [322, 512, 170], tidy: [16, 433, 0.4, 244, 42], in0: [300, -20], hov: [-8, -44] };
      var n = 10, k, e = K.tg[K.tg.length - 1], dx = K.l1[0] - e[0], dy = K.l1[1] - e[1], d = Math.sqrt(dx * dx + dy * dy);
      K.cu = new Curve(K.tg, n, 0.62); K.tk = []; K.dx = dx / d; K.dy = dy / d;
      for (k = 0; k < 3; k++) K.tk.push(K.cu.D[n * CIX[k]] / K.cu.L);
      K.ka = [0, K.tk[0], K.tk[1], K.tk[2], 1]; K.kb = [0, 1 / 6, 1 / 2, 5 / 6, 1];
      return (C[i] = K);
    }
    function ease(t, p) { return eIO(sat((seg(p, 0.34, 0.5) - (1 - t) * 0.45) / 0.55)); }
    // 糸の上の点（絡まった形 → まっすぐな1本）
    function pt(K, t, p) {
      var cu = K.cu.at(t), x = cu.X, y = cu.Y, e = ease(t, p), i = 0, f, w;
      if (e > 0) {
        while (i < 3 && t > K.ka[i + 1]) i++;
        f = lerp(K.kb[i], K.kb[i + 1], (t - K.ka[i]) / (K.ka[i + 1] - K.ka[i])); w = Math.sin(t * 40 + p * 70) * 10 * K.u * bump(e);
        x = lerp(x, lerp(K.l0[0], K.l1[0], f), e) + w * K.nx; y = lerp(y, lerp(K.l0[1], K.l1[1], f), e) + w * K.ny;
      }
      K.px = x; K.py = y;
    }
    function head(ph) { return ph < 0.95 ? ph / 0.95 : 1 - eIO((ph - 0.95) / 0.05); }
    function light(K, p, ph) {
      var u = K.u, e0 = K.tg[K.tg.length - 1], hx = e0[0] + K.hov[0], hy = e0[1] + K.hov[1], t, x, y, by = K.bar[1] - 15 * u;
      if (p < 0.22) { t = eOut(seg(p, 0.13, 0.22)); x = lerp(K.in0[0], hx, t); y = lerp(K.in0[1], hy, t); }
      else if (p < 0.28) { x = hx + Math.sin((p - 0.22) * 104.72) * 12 * u; y = hy + Math.sin((p - 0.22) * 209.44) * 4 * u; }
      else if (p < 0.34) { t = eIO(seg(p, 0.28, 0.32)); var an = 13 * u * eOut(seg(p, 0.32, 0.34)); x = lerp(hx, e0[0], t) - K.dx * an; y = lerp(hy, e0[1], t) - K.dy * an; }
      else if (p < 0.76) { pt(K, 1, p); t = -13 * u * (1 - eOut(seg(p, 0.34, 0.37))) + 16 * u * bump(seg(p, 0.41, 0.47)); x = K.px + K.dx * t; y = K.py + K.dy * t - Math.sin(p * 90) * 2 * u * seg(p, 0.5, 0.56); }
      else if (p < 0.84) { t = eIO(seg(p, 0.76, 0.84)); x = lerp(K.l1[0], K.bar[0], t); y = lerp(K.l1[1], by, t) - bump(t) * 44 * u; }
      else { x = K.bar[0] + K.bar[2] * head(ph); y = by - (ph >= 0.95 ? bump((ph - 0.95) / 0.05) * 22 * u : 0); }
      K.lx = x; K.ly = y;
    }

    FIG.tsutaeru = {
      ch: ['aoi_think', 'aoi_show'], txt: '123',
      draw: function (g, p) {
        g.gfit = 1;
        var c = g.x, K = cfg(g), u = K.u, th = g.th, i, j, k, t;
        var ph = p < 1 ? 0.5 * seg(p, 0.84, 1) : (0.5 + g.L / g.loop) % 1, pf = head(ph), on = p > 0.84 ? 1 : 0;
        light(K, p, ph); var lx = K.lx, ly = K.ly, vx, vy;
        if (p < 1) { light(K, p - 0.002, 0.5 * seg(p - 0.002, 0.84, 1)); vx = (lx - K.lx) / 0.002 * g.pv; vy = (ly - K.ly) / 0.002 * g.pv; }
        else { light(K, 1, (ph + 0.998) % 1); vx = (lx - K.lx) / 0.002 / g.loop; vy = (ly - K.ly) / 0.002 / g.loop; }

        // 1) 画面が出来ると、机の真ん中が明るくなる
        g.glow(K.ph[0], K.ph[1], g.v(600, 330), 0.34 * seg(p, 0.68, 0.9));
        // 2) 使わない物は盆へ。糸に引っかかったクリップは、糸を滑ってから最後に落ちる
        deskAt(g, DI.mug);
        pt(K, lerp(0.56, 0.97, eIO(seg(p, 0.36, 0.5))), p);
        var ride = seg(p, 0.34, 0.4), sw = Math.sin(p * 80) * 0.5 * seg(p, 0.36, 0.5) * (1 - seg(p, 0.5, 0.56)), a2 = deskA(g, 'c2');
        var ov = { c2: { a: [lerp(a2[0], K.px, eIO(ride)), lerp(a2[1], K.py + 15 * u, eIO(ride)), lerp(a2[2], 1.57 + sw, ride)], t: seg(p, 0.54, 0.63) } };
        deskTidy(g, p, 0.38, ['s6', 's4', 's5', 'dS', 'dA', 'dB', 'dC', 'sh', 'en', 'pen', 'c1', 'c3', 'c2'], K.tidy, ov);
        // 3) スマホ（机 → 線の先で待つ → 大きくなって画面になる）
        var a = deskA(g, 'ph'), P = K.ph, m1 = seg(p, 0.4, 0.52), m2 = seg(p, 0.64, 0.78), e1 = eIO(m1), e2 = eIO(seg(m2, 0, 0.62)), eb = eBack(seg(m2, 0.3, 1)), er = eIO(seg(m2, 0, 0.42)), ez = sat(eb);
        c.save(); c.translate(lerp(lerp(a[0], K.wait[0], e1), P[0], e2), lerp(lerp(a[1], K.wait[1], e1), P[1], e2) - (bump(m1) * 30 + bump(m2) * 16) * u);
        c.rotate(lerp(lerp(a[2], 0, e1), P[4], er)); oPhone(g, lerp(92 * u, P[2], eb), lerp(172 * u, P[3], eb), { lift: 1 + (bump(m1) + bump(m2)) * 1.6, bz: lerp(0.075, 0.04, ez), r: lerp(0.18, 0.1, ez) }); c.restore();
        // 4) 糸（絡まり → 1本の線）
        var gr = eIO(seg(p, 0.02, 0.17)), M = 72, tw = g.v(5, 3.2);
        if (gr > 0) {
          for (k = 0; k < 2; k++) {
            c.beginPath();
            for (j = 0; j <= M; j++) { pt(K, j / M * gr, p); if (j) c.lineTo(K.px, K.py); else c.moveTo(K.px, K.py); }
            if (p >= 0.28 && p < 0.76) c.lineTo(lx, ly);
            c.lineCap = c.lineJoin = 'round'; g.s(k ? ORG : th.line, k ? tw : tw + g.lw * 1.5);
          }
          for (i = 0; i < 2; i++) {
            t = eBack(seg(p, 0.5 + i * 0.03, 0.57 + i * 0.03)); if (t <= 0) continue;
            g.at(lerp(K.l0[0], K.l1[0], (i + 1) / 3), lerp(K.l0[1], K.l1[1], (i + 1) / 3), Math.atan2(K.l1[1] - K.l0[1], K.l1[0] - K.l0[0]), t, function () { var s = g.v(13, 7.5); g.poly([-s * 0.7, -s, s, 0, -s * 0.7, s], ORG); });
          }
        }
        // 5) 3枚の付箋が、糸に乗ったまま 1・2・3 の札になる
        for (k = 0; k < 3; k++) {
          var it = DI[CARD[k]], d = deskA(g, CARD[k]), e = ease(K.tk[k], p), hi = on * sat((pf - k / 3) / 0.04) * sat(((k + 1) / 3 - pf) / 0.04);
          pt(K, K.tk[k], p);
          var sc = lerp(1, K.cs, e) * (1 + 0.1 * eOut(hi)), s = 92 * u, bd = eBack(seg(p, 0.5 + k * 0.03, 0.57 + k * 0.03));
          c.save(); c.translate(K.px, K.py - bump(e) * 26 * u - hi * 9 * u); c.rotate(d[2] * (1 - e) + (1 - e) * 0.016 * Math.sin(g.T * 0.7 + d[0] * 0.05)); c.scale(sc, sc);
          oSticky(g, s, it.c, { lift: 1 + bump(e) * 1.6 + hi * 1.4 });
          if (bd > 0) { var br = g.v(11.5, 8) * bd; g.circ(-s * 0.4, -s * 0.4, br, GRN); g.txt('' + (k + 1), -s * 0.4, -s * 0.4 + br * 0.06, g.v(14, 10.5) * bd, '#FFFFFF', 'center', 'en'); }
          c.restore();
          // 札ごとの説明の行（画面の中で、再生が通ると濃くなる）
          var ca = eOut(seg(p, 0.74 + k * 0.02, 0.82 + k * 0.02)), Q = K.cap, col = mix(KSM_M, INK, on * sat((pf - k / 3) / 0.03));
          if (ca > 0) { g.bar(K.px + Q[0], K.py + Q[1], Q[2] * ca, Q[4], col); g.bar(K.px + Q[0], K.py + Q[1] + Q[3], Q[2] * 0.62 * ca, Q[4], col); }
        }
        // 6) 再生の印と、進みの棒
        var ba = seg(p, 0.76, 0.84);
        if (ba > 0) {
          var bx = K.bar[0], by = K.bar[1], bh = g.v(9, 5.5), s2 = g.v(13, 7.5);
          g.bar(bx, by - bh / 2, K.bar[2] * eOut(ba), bh, KSM_M); if (on) g.bar(bx, by - bh / 2, Math.max(bh, K.bar[2] * pf), bh, ORG);
          g.at(bx - s2 * 2.4, by, 0, eBack(ba), function () { g.poly([-s2 * 0.7, -s2, s2, 0, -s2 * 0.7, s2], GRN); });
        }
        // 7) aoi（考える → 見せる）
        chSwap(g, 'aoi_think', 'aoi_show', seg(p, 0.56, 0.64), K.ch[0], K.ch[1], K.ch[2], 3);
        // 8) 主役の灯り
        if (p > 0.13) g.spark(lx, ly, g.v(12, 8), vx, vy);
      }
    };
  })();

  /* ---------- todokeru：届ける（ひとつの形が、LP・手紙・投稿に姿を変えて、それぞれの人の灯りへ届く） ---------- */
  (function () {
    // PK：灯りが道を引く区間（終わりでランタンが灯る）。PL：ランタンが出る時。LK：ランタンの形。RATE：道の上の流れの速さ（繰り返しと同じ速さ）
    var C = [null, null], PK = [[0.66, 0.74], [0.76, 0.83], [0.85, 0.915]], PL = [0.56, 0.59, 0.62], LK = [2, 0, 1], RATE = 3.2;
    var NAMES = ['s6', 's1', 's3', 's2', 's4', 's5', 'dS', 'dA', 'dB', 'sh', 'pen', 'c1', 'c2', 'c3'];
    // 部品の並び。入れ物の中心が原点で、[x, y, 幅, 高さ] は入れ物の幅・高さに対する割合。順に 見出し・絵・行1〜4・ボタン
    // 0 机の書類 / 1 ひとつのカード / 2 LP / 3 手紙 / 4 投稿。同じ部品が並び替わるだけで、差し替えない
    var LAY = (function () {
      var D = [[-0.36, -0.36, 0.396, 0.08], [-0.36, -0.24, 0.72, 0]], i;
      for (i = 0; i < 4; i++) D.push([-0.36, -0.2 + i * 0.108, 0.72 * (0.84 + 0.16 * hash(i + 21)), 0.05]);
      D.push([-0.36, 0.232, 0.36, 0.05]);
      return [D,
        [[-0.38, -0.40, 0.5, 0.07], [-0.38, -0.27, 0.76, 0.3], [-0.38, 0.09, 0.76, 0.045], [-0.38, 0.17, 0.7, 0.045], [-0.38, 0.25, 0.45, 0.045], [-0.38, 0.29, 0, 0.045], [-0.38, 0.33, 0.34, 0.09]],
        [[0.02, -0.3, 0.36, 0.1], [-0.44, -0.36, 0.4, 0.72], [0.02, -0.1, 0.4, 0.06], [0.02, 0.02, 0.36, 0.06], [0.02, 0.14, 0.24, 0.06], [0.02, 0.2, 0, 0.06], [0.02, 0.26, 0.24, 0.13]],
        [[-0.38, -0.4, 0.5, 0.07], [0.16, -0.4, 0.24, 0.24], [-0.38, -0.27, 0.46, 0.045], [-0.38, -0.19, 0.42, 0.045], [-0.38, -0.11, 0.3, 0.045], [-0.38, -0.07, 0, 0.045], [-0.38, -0.03, 0.3, 0.06]],
        [[-0.4, -0.42, 0.4, 0.05], [-0.42, -0.33, 0.84, 0.42], [-0.4, 0.14, 0.8, 0.035], [-0.4, 0.2, 0.7, 0.035], [-0.4, 0.26, 0.4, 0.035], [-0.4, 0.3, 0, 0.035], [-0.4, 0.34, 0.3, 0.06]]];
    })();
    function cfg(g) {
      var i = g.wide ? 0 : 1; if (C[i]) return C[i];
      // sp 分かれる場所 / cs カードの大きさ / fan 扇の開き / W 窓 [x, y, 幅, 高さ] / E 封筒・P スマホ [x, y, 机の上の何倍か] / LT 手紙 / LN ランタン [足元x, 足元y, 高さ] / R 道
      var K = g.wide
        ? { u: 1, sp: [480, 290], cs: 1.45, fan: 96, W: [190, 366, 304, 216], E: [512, 400, 1.45], LT: [186, 180], P: [806, 356, 1.5],
            LN: [[372, 196, 150], [690, 188, 136], [912, 200, 144]],
            R: [[[120, 280], [124, 204], [200, 160], [300, 172], [372, 200]], [[450, 244], [455, 172], [540, 140], [630, 158], [690, 192]], [[790, 256], [792, 184], [828, 150], [880, 172], [912, 204]]],
            ch: [1078, 614, 300], tidy: [60, 580, 0.42, 800, 100], in0: [1000, -30] }
        : { u: 0.5, sp: [190, 196], cs: 1.6, fan: 52, W: [104, 72, 176, 108], E: [100, 252, 1.5], LT: [100, 92], P: [328, 252, 1.74],
            LN: [[310, 160, 88], [116, 398, 80], [212, 396, 86]],
            R: [[[180, 100], [222, 106], [262, 132], [292, 156], [310, 164]], [[52, 286], [34, 328], [48, 376], [88, 400], [116, 402]], [[300, 300], [270, 304], [258, 342], [256, 380], [238, 400], [212, 402]]],
            ch: [328, 512, 170], tidy: [16, 437, 0.4, 244, 42], in0: [300, -20] };
      var u = K.u, k, cyb;
      K.cw = 150 * u * K.cs; K.chh = 195 * u * K.cs;
      K.Ew = 170 * u * K.E[2]; K.Eh = 115 * u * K.E[2]; K.Et = K.E[1] - K.Eh / 2;
      K.Pw = 92 * u * K.P[2]; K.Ph = 172 * u * K.P[2]; K.Pb = K.Pw * 0.075;
      K.ly1 = K.Et - 0.58 * K.LT[1] + K.LT[1] / 2;                                  // 手紙の中心（差し込んだ後。上の 58% が出る）
      K.ly0 = K.Et - K.LT[1] / 2 - 16 * u;                                          // 封筒の上で待つ高さ
      K.tg = [[K.W[0], K.W[1], K.W[2], K.W[3], Math.max(K.W[2] * 0.035, 3)], [K.E[0], K.ly1, K.LT[0], K.LT[1], K.LT[0] * 0.05], [K.P[0], K.P[1], K.Pw - 2 * K.Pb, K.Ph - 2 * K.Pb, K.Pw * 0.105]];
      K.M = [[K.W[0] + K.W[2] * 0.2, K.W[1] - K.W[3] / 2 - 14 * u], [K.E[0] + K.LT[0] * 0.2, K.ly1 - K.LT[1] / 2 - 14 * u], [K.P[0], K.P[1] - K.Ph / 2 - 14 * u]];
      K.wp = [K.sp[0], K.sp[1] - K.chh / 2 - 50 * u];
      K.cu = []; K.off = [];
      for (k = 0; k < 3; k++) { K.cu.push(new Curve(K.R[k], 12)); cyb = RATE * (1 - PK[k][0] - 0.01); K.off.push(cyb % 0.5); }
      return (C[i] = K);
    }
    function tdr(k, p) { return eIO(seg(p, PK[k][0], PK[k][1] - 0.012)); }
    function flick(t) { return t <= 0 ? 0 : t < 0.18 ? 0.7 * bump(t / 0.18) : t < 0.3 ? 0 : t < 0.46 ? 0.8 * bump((t - 0.3) / 0.16) : t < 0.56 ? 0 : eOut((t - 0.56) / 0.44); }   // 2度ちらついてから灯る
    // 机の上の元の場所 → 持ち場 b。結果は K.mx・my・mr（傾き）・ml（浮き）・me（進み）
    function mv(g, K, n, b, t) {
      var a = deskA(g, n), e = t >= 1 ? 1 : eIO(t), l = bump(t);
      K.mx = lerp(a[0], b[0], e); K.my = lerp(a[1], b[1], e) - l * 30 * K.u;
      K.mr = a[2] * (1 - e) + (1 - e) * 0.016 * Math.sin(g.T * 0.7 + a[0] * 0.05) + l * 0.09 * Math.sin(t * TAU);
      K.ml = 1 + l * 1.6; K.me = e;
    }
    // 机の書類が、舞台の中央へ出て「ひとつのカード」になる
    function card0(K, g, p) {
      var a = deskA(g, 'dC'), m = seg(p, 0.2, 0.34), e = eIO(m);
      K.cx = lerp(a[0], K.sp[0], e); K.cy = lerp(a[1], K.sp[1], e) - bump(m) * 30 * K.u - bump(seg(p, 0.185, 0.215)) * 7 * K.u;
      K.cr = a[2] * (1 - e) + (1 - e) * 0.016 * Math.sin(g.T * 0.7 + a[0] * 0.05) + bump(m) * 0.09 * Math.sin(m * TAU);
      K.csz = lerp(1, K.cs, eBack(seg(p, 0.23, 0.36))); K.cl = 1 + bump(m) * 1.6;
    }
    function corner(K, g, p) {                                                      // カードの右上の角（灯りが乗る所）
      card0(K, g, p); var x = 63 * K.u * K.csz, y = -103 * K.u * K.csz, cs = Math.cos(K.cr), sn = Math.sin(K.cr);
      return [K.cx + x * cs - y * sn, K.cy + x * sn + y * cs];
    }
    function hop(K, a, b, t, h) { var e = eIO(sat(t)); K.lx = lerp(a[0], b[0], e); K.ly = lerp(a[1], b[1], e) - bump(e) * h; }
    function light(K, g, p, ph) {
      var u = K.u, M = K.M, a = deskA(g, 'dC'), hov = [a[0] + 26 * u, a[1] - 138 * u], q, k, t, cu;
      if (p >= 1) {                                                                 // 繰り返し：3つの持ち場を見回る
        if (ph < 0.25) { K.lx = M[1][0]; K.ly = M[1][1]; }
        else if (ph < 0.33) hop(K, M[1], M[2], (ph - 0.25) / 0.08, 44 * u);
        else if (ph < 0.58) { K.lx = M[2][0]; K.ly = M[2][1]; }
        else if (ph < 0.7) hop(K, M[2], M[0], (ph - 0.58) / 0.12, 70 * u);
        else if (ph < 0.92) { K.lx = M[0][0]; K.ly = M[0][1]; }
        else hop(K, M[0], M[1], (ph - 0.92) / 0.08, 50 * u);
        return;
      }
      if (p < 0.14) { t = eOut(seg(p, 0.06, 0.14)); K.lx = lerp(K.in0[0], hov[0], t); K.ly = lerp(K.in0[1], hov[1], t); }
      else if (p < 0.18) { K.lx = hov[0] + Math.sin((p - 0.14) * 157.08) * 12 * u; K.ly = hov[1] + Math.sin((p - 0.14) * 314.16) * 4 * u; }
      else if (p < 0.36) { q = corner(K, g, p); t = eIO(seg(p, 0.18, 0.205)); K.lx = lerp(hov[0], q[0], t); K.ly = lerp(hov[1], q[1], t); }
      else if (p < 0.4) { q = corner(K, g, p); hop(K, q, K.wp, seg(p, 0.36, 0.4), 30 * u); }
      else if (p < 0.47) {                                                          // カードの上をとんと叩く → 3枚に分かれる
        t = p < 0.43 ? eIn(seg(p, 0.4, 0.43)) : 1 - eOut(seg(p, 0.43, 0.47));
        K.lx = K.wp[0]; K.ly = lerp(K.wp[1], K.sp[1] - K.chh / 2 + 2 * u, t);
      }
      else if (p < 0.62) { K.lx = K.wp[0] + Math.sin((p - 0.47) * 41.89) * 10 * u; K.ly = K.wp[1] + Math.sin((p - 0.47) * 83.78) * 4 * u; }
      else if (p < 0.66) { cu = K.cu[0].at(0); hop(K, K.wp, [cu.X, cu.Y], seg(p, 0.62, 0.66), 30 * u); }
      else for (k = 0; k < 3; k++) {
        q = [K.LN[k][0], K.LN[k][1] - K.LN[k][2] * 0.4];                            // ランタンのガラスの中
        if (p < PK[k][1]) { cu = K.cu[k].at(tdr(k, p)); t = eIO(seg(p, PK[k][1] - 0.012, PK[k][1])); K.lx = lerp(cu.X, q[0], t); K.ly = lerp(cu.Y, q[1], t); return; }
        if (k < 2 && p < PK[k + 1][0]) { cu = K.cu[k + 1].at(0); hop(K, q, [cu.X, cu.Y], seg(p, PK[k][1], PK[k + 1][0]), 36 * u); return; }
        if (k === 2) hop(K, q, M[1], seg(p, PK[2][1], 1), 80 * u);
      }
    }
    // 部品（A の並びから B の並びへ。少しずつ時間をずらして動く）
    function parts(g, w, h, A, B, e, bc, rad) {
      var c = g.x, i, a, b, t, x, y, ww, hh;
      for (i = 0; i < 7; i++) {
        a = A[i]; b = B[i]; t = e <= 0 ? 0 : e >= 1 ? 1 : eIO(sat(e * 1.4 - i * 0.066));
        x = lerp(a[0], b[0], t) * w; y = lerp(a[1], b[1], t) * h; ww = lerp(a[2], b[2], t) * w; hh = lerp(a[3], b[3], t) * h;
        if (ww < 0.6 || hh < 0.6) continue;
        if (i === 1) {                                                              // 絵（丘とお日さま）
          c.save(); g.rr(x, y, ww, hh, rad); c.clip();
          c.fillStyle = g.c(GRN_L); c.fillRect(x, y, ww, hh);
          c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + hh * 0.74); c.quadraticCurveTo(x + ww * 0.28, y + hh * 0.36, x + ww * 0.56, y + hh * 0.7);
          c.quadraticCurveTo(x + ww * 0.78, y + hh * 0.5, x + ww, y + hh * 0.66); c.lineTo(x + ww, y + hh); c.closePath(); g.f(GRN_M);
          g.circ(x + ww * 0.74, y + hh * 0.3, Math.min(ww, hh) * 0.13, FLAME_M, 0);
          c.restore();
        } else g.bar(x, y, ww, hh, i === 0 ? ORG : i === 6 ? mix(KSM_M, GRN, bc) : KSM_M);
      }
    }
    // カード。kind 1 は窓（be で題の帯が伸びる）、3 は投稿（hs でハートが付く）
    function cardDraw(g, x, y, r, w, h, rad, lift, A, B, e, bc, kind, be, hs) {
      var c = g.x, tb = kind === 1 ? Math.max(h * 0.11, 7) * be : 0, i, s;
      c.save(); c.translate(x, y); if (r) c.rotate(r);
      g.card(w, h, rad, null, lift);
      c.save(); g.rr(-w / 2, -h / 2, w, h, rad); c.clip();
      if (tb > 0.3) { c.fillStyle = g.c(KSM_L); c.fillRect(-w / 2, -h / 2, w, tb); }
      c.translate(0, tb / 2); parts(g, w, h - tb, A, B, e, bc, Math.min(w, h) * 0.035);
      if (hs > 0) {
        s = w * 0.075 * hs; x = w * 0.3; y = h * 0.37;
        c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 1.15, x, y - s * 0.35);
        c.bezierCurveTo(x + s * 0.75, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); g.f(ORG);
      }
      c.restore();
      if (tb > 0.3) {
        g.ln(-w / 2, -h / 2 + tb, w / 2, -h / 2 + tb, null, g.lw * 0.7);
        for (i = 0; i < 3; i++) g.circ(-w / 2 + tb * (0.62 + i * 0.62), -h / 2 + tb / 2, tb * 0.17, [ORG, KSM, GRN][i], 0);
      }
      g.rr(-w / 2, -h / 2, w, h, rad); g.s();
      c.restore();
    }
    function mini(g, x, y, w, s) {                                                  // 道の上を運ばれる小さなカード
      if (s <= 0.02) return; var c = g.x; c.save(); c.translate(x, y); c.scale(s, s);
      g.box(-w / 2 + g.sd * 0.7, -w * 0.62 + g.sd * 0.7, w, w * 1.24, w * 0.12, g.th.sh, 0);
      g.box(-w / 2, -w * 0.62, w, w * 1.24, w * 0.12, g.th.paper, null, g.lw * 0.8);
      g.bar(-w * 0.32, -w * 0.45, w * 0.4, w * 0.13, ORG);
      g.box(-w * 0.32, -w * 0.23, w * 0.64, w * 0.38, w * 0.06, GRN_M, 0);
      g.bar(-w * 0.32, w * 0.27, w * 0.64, w * 0.1, KSM_M);
      c.restore();
    }

    FIG.todokeru = {
      ch: ['aoi_phone', 'aoi_happy'],
      draw: function (g, p) {
        g.gfit = 1;
        var c = g.x, K = cfg(g), u = K.u, th = g.th, T = g.T, i, j, k, t, s, m, x, y, w, h, n, cu, td;
        var cy = p >= 1 ? g.L / g.loop * 2 : -RATE * (1 - p), ph = p >= 1 ? (g.L / g.loop) % 1 : 0, rw = g.v(14, 8);
        light(K, g, p, ph); var lx = K.lx, ly = K.ly, vx, vy;
        if (p < 1) { light(K, g, p - 0.002, 0); vx = (lx - K.lx) / 0.002 * g.pv; vy = (ly - K.ly) / 0.002 * g.pv; }
        else { light(K, g, 1, (ph + 0.998) % 1); vx = (lx - K.lx) / 0.002 / g.loop; vy = (ly - K.ly) / 0.002 / g.loop; }
        // 道の上の小さなカード（道が出来てから生まれた物だけ。着く手前でランタンが脈を打つ）
        var CH = [], pulse = [0, 0, 0];
        for (k = 0; k < 3; k++) {
          if (p < PK[k][0]) continue; td = tdr(k, p);
          for (j = 0; j < 2; j++) {
            s = cy + K.off[k] + j * 0.5; s -= Math.floor(s);
            if (cy - s < -RATE * (1 - PK[k][0] - 0.005) || s > td - 0.03) continue;
            CH.push(k, s); if (s > 0.86) pulse[k] = Math.max(pulse[k], bump(seg(s, 0.86, 1)));
          }
        }

        // 1) 届きはじめると、机の真ん中が明るくなる
        g.glow(g.v(540, 300), g.v(190, 230), g.v(640, 340), 0.34 * seg(p, 0.68, 0.95));
        // 2) 灯りが引いた道と、その上を流れる点
        for (k = 0; k < 3; k++) {
          if (p <= PK[k][0]) continue; cu = K.cu[k]; td = tdr(k, p);
          var nd = Math.round(cu.L / (26 * u)), fl = cy * nd; fl -= Math.floor(fl);
          rail(g, cu, 0, td, rw, 1);
          for (i = 0; i < nd; i++) { t = (i + fl) / nd; if (t > td - 0.02) continue; cu.at(t); g.circ(cu.X, cu.Y, rw * 0.13, ORG, 0); }
        }
        // 3) 使わない物は、下の盆にそろえて片づく
        deskAt(g, DI.mug);
        deskTidy(g, p, 0.2, NAMES, K.tidy);
        // 4) 封筒とスマホが持ち場へ（封筒は開いて待つ。手紙が入るときは ふた → 手紙 → 本体 の順に重ねる）
        var m1 = seg(p, 0.5, 0.62), ins = seg(m1, 0.6, 1), op = eIO(seg(p, 0.44, 0.5));
        mv(g, K, 'en', K.E, seg(p, 0.36, 0.5)); s = lerp(1, K.E[2], K.me);
        var ex = K.mx, ey = K.my + bump(seg(m1, 0.9, 1)) * 4 * u, ew = 170 * u * s, eh = 115 * u * s;
        c.save(); c.translate(ex, ey); c.rotate(K.mr);
        if (ins > 0) g.poly([-ew / 2, -eh / 2, 0, -eh / 2 - eh * 0.52, ew / 2, -eh / 2], th.paper); else oEnv(g, ew, eh, { open: op, lift: K.ml });
        c.restore();
        mv(g, K, 'ph', K.P, seg(p, 0.38, 0.52)); s = lerp(1, K.P[2], K.me);
        c.save(); c.translate(K.mx, K.my); c.rotate(K.mr); oPhone(g, 92 * u * s, 172 * u * s, { lift: K.ml }); c.restore();
        // 5) それぞれの人のランタン（形も大きさも違う。消えたまま出て、道がつながると灯る）
        for (k = 0; k < 3; k++) {
          s = eBack(seg(p, PL[k], PL[k] + 0.06)); if (s <= 0) continue; n = K.LN[k];
          var lit = k === 1 ? flick(seg(p, 0.83, 0.875)) : eOut(seg(p, PK[k][1], PK[k][1] + 0.03)), t0 = PK[k][1] + (k === 1 ? 0.025 : 0);
          c.save(); c.translate(n[0], n[1] - bump(seg(p, t0, t0 + 0.05)) * 14 * u); c.rotate(0.035 * Math.sin(T * 1.3 + k * 2) * (1 - lit)); c.scale(s, s);
          oLantern(g, n[2], lit, LK[k]); c.restore();
          if (pulse[k]) g.glow(n[0], n[1] - n[2] * 0.4, n[2] * 1.1, 0.5 * pulse[k]);
        }
        // 6) カード（書類 → ひとつのカード → 3枚に分かれて、LP・手紙・投稿になる）
        var cT = seg(p, 0.24, 0.36), sq = p < 0.43 ? eIn(seg(p, 0.405, 0.43)) : 1 - eOut(seg(p, 0.43, 0.46)), ssx = 1 + 0.05 * sq, ssy = 1 - 0.07 * sq;
        if (p < 0.43) {
          card0(K, g, p);
          cardDraw(g, K.cx, K.cy + K.chh * 0.035 * sq, K.cr, 150 * u * K.csz * ssx, 195 * u * K.csz * ssy, 7.5 * u * K.csz, K.cl, LAY[0], LAY[1], cT, cT, 0, 0, 0);
        } else {
          var f = eBack(seg(p, 0.43, 0.475)), fs = 1 - 0.14 * sat(f);
          for (k = 0; k < 3; k++) {
            m = seg(p, 0.47 + k * 0.03, 0.59 + k * 0.03); var G = K.tg[k], d = k - 1, mp = k === 1 ? seg(m, 0, 0.6) : m, ep = eIO(mp), ez = eIO(seg(mp, 0.05, 0.9)), pop = k === 1 ? 1 : 1 + 0.05 * bump(seg(m, 0.84, 1));
            x = lerp(K.sp[0] + d * K.fan * f, G[0], ep); y = lerp(K.sp[1] + (Math.abs(d) * 12 - 8) * u * f + K.chh * 0.035 * sq, k === 1 ? K.ly0 : G[1], ep) - bump(mp) * 38 * u;
            if (k === 1) y += (K.ly1 - K.ly0) * eIO(seg(m, 0.62, 1)) - bump(seg(m, 0.5, 0.7)) * 7 * u;
            w = lerp(K.cw * fs * ssx, G[2], ez) * pop; h = lerp(K.chh * fs * ssy, G[3], ez) * pop;
            cardDraw(g, x, y, d * 0.16 * f * (1 - eIO(seg(mp, 0, 0.7))) - d * 0.05 * bump(mp), w, h, lerp(K.cw * 0.05, G[4], ez),
              (k === 0 ? 1 : k === 1 ? 1 - seg(m, 0.5, 0.65) : 1 - seg(m, 0.75, 1)) + bump(mp) * 1.6, LAY[1], LAY[k + 2], seg(mp, 0.15, 0.95), 1, k + 1, k ? 0 : eOut(seg(m, 0.5, 1)), k === 2 ? eBack(seg(p, 0.94, 0.975)) : 0);
            if (k === 1 && ins > 0) { c.save(); c.translate(ex, ey); oEnv(g, ew, eh, { open: 1, nf: 1 }); c.restore(); }
            if (k === 2 && m > 0.7) g.bar(K.P[0] - K.Pw * 0.13, K.P[1] - K.Ph / 2 + K.Pb * 1.5, K.Pw * 0.26, Math.max(K.Pb * 0.8, 2), th.body);
          }
        }
        // 7) 道の上を運ばれる小さなカード
        for (i = 0; i < CH.length; i += 2) { s = CH[i + 1]; cu = K.cu[CH[i]].at(s); mini(g, cu.X, cu.Y, g.v(30, 19), eBack(seg(s, 0, 0.1)) * (1 - eIn(seg(s, 0.9, 1)))); }
        // 8) aoi（スマホを見ている → 自分の所へ届いて喜ぶ）
        chSwap(g, 'aoi_phone', 'aoi_happy', seg(p, 0.925, 0.985), K.ch[0], K.ch[1], K.ch[2], 5);
        // 9) 主役の灯り
        if (p > 0.06) g.spark(lx, ly, g.v(12, 8), vx, vy);
      }
    };
  })();

  /* ---------- origin：名前の由来（Focus → Fork us → Info → inforkus） ---------- */
  (function () {
    // 散らばった物。中心からの割合で置く。tip は道の先になる物、chip は持ち帰る欠片の色
    var IT = [
      { k: 'doc', x: -0.62, y: -0.5, r: -0.2, c: INK, tip: 1, chip: KSM_M, t: [-0.64, -0.9] },
      { k: 'sheet', x: -0.04, y: -0.76, r: 0.1, tip: 1, chip: GRN, t: [0.03, -0.95] },
      { k: 'phone', x: 0.56, y: -0.56, r: 0.25, tip: 1, chip: ORG_M, t: [0.69, -0.88] },
      { k: 'env', x: 0.76, y: -0.2, r: -0.15, tip: 1, chip: ORG_L, t: [0.72, -0.13] },
      { k: 'doc', x: 0.4, y: 0.66, r: 0.12, c: GRN, st: 1, tip: 1, chip: GRN_M, t: [0.67, 0.45] },
      { k: 'sticky', x: 0.06, y: 0.8, r: -0.2, c: GRN_L, tip: 1, chip: GRN_L, t: [0.39, 0.76] },
      { k: 'win', x: -0.56, y: 0.6, r: 0.08, tip: 1, chip: ORG, t: [-0.61, 0.49] },
      { k: 'sticky', x: -0.8, y: 0.04, r: 0.2, c: ORG_M, tip: 1, chip: KSM, t: [-0.75, -0.1] },
      { k: 'doc', x: -0.33, y: -0.2, r: 0.14, c: ORG, sd: 2, s: 0.86 },          // 8：灯りが一度まちがえる紙
      { k: 'sticky', x: 0.31, y: -0.27, r: 0.3, c: KSM_L },
      { k: 'sticky', x: 0.34, y: 0.3, r: -0.12, c: GRN_M },
      { k: 'pencil', x: -0.25, y: 0.34, r: -0.5 },
      { k: 'mug', x: 1.0, y: -0.74, r: 0 },
      { k: 'doc', x: -1.06, y: -0.84, r: 0.3, c: INK, sd: 4 },
      { k: 'env', x: -1.1, y: 0.82, r: 0.2 },
      { k: 'sticky', x: 1.04, y: 0.86, r: 0.25, c: ORG_L },
      { k: 'clip', x: 0.18, y: -0.44, r: 0.6 }, { k: 'clip', x: -0.68, y: 0.24, r: -0.4 },
      { k: 'sheet', x: 1.45, y: 0.42, r: -0.12 }, { k: 'doc', x: -1.5, y: -0.2, r: -0.1, c: GRN, sd: 6 },
      { k: 'sticky', x: 0.5, y: -1.12, r: 0.1, c: ORG_L }, { k: 'doc', x: -0.5, y: 1.2, r: 0.2, c: INK, sd: 8 }
    ];
    var PAIR = [[7, 0], [1, 2], [3, 4], [5, 6]], ORD = [0, 4, 2, 6, 1, 5, 3, 7];
    var WAY = [[-0.8, -0.12], [-0.66, -0.5], [-0.38, -0.8], [-0.05, -0.62], [-0.1, -0.32], [-0.33, -0.2]];
    var ROWS = [['info', [0, 1, 2, 3]], ['fork us', [2, 3, 4, 5, -1, 6, 7]], ['focus', [2, 3, 4, 6, 7]]];
    var LAY = [null, null], MS = null, MSK = '';

    function layout(g) {
      var i = g.wide ? 0 : 1; if (LAY[i]) return LAY[i];
      var W = g.W, H = g.H, RX = W * 0.6, RY = H * 0.6, cx = W / 2, cy = H / 2, L = { cx: cx, cy: cy, X: [], Y: [], TR: [], FK: [], u: g.wide ? 1 : 0.52 }, k, j, a, b, mx, my, n, t;
      for (k = 0; k < IT.length; k++) { a = !g.wide && IT[k].t; L.X.push(cx + (a ? a[0] : IT[k].x) * RX); L.Y.push(cy + (a ? a[1] : IT[k].y) * RY); }
      for (k = 0; k < 4; k++) {
        a = PAIR[k][0]; b = PAIR[k][1];
        mx = cx + ((L.X[a] + L.X[b]) / 2 - cx) * 0.46; my = cy + ((L.Y[a] + L.Y[b]) / 2 - cy) * 0.46;
        n = k % 2 ? 1 : -1;
        L.TR.push(new Curve([[cx, cy], [lerp(cx, mx, 0.5) + (my - cy) * 0.16 * n, lerp(cy, my, 0.5) - (mx - cx) * 0.16 * n], [mx, my]], 14));
        for (j = 0; j < 2; j++) {
          t = PAIR[k][j]; var s = j ? 1 : -1;
          L.FK[t] = new Curve([[mx, my], [lerp(mx, L.X[t], 0.5) + (L.Y[t] - my) * 0.14 * s, lerp(my, L.Y[t], 0.5) - (L.X[t] - mx) * 0.14 * s], [L.X[t], L.Y[t]]], 14);
        }
      }
      var w = []; for (k = 0; k < WAY.length; k++) w.push([cx + WAY[k][0] * RX, cy + WAY[k][1] * RY]);
      L.way = new Curve(w, 16);
      return (LAY[i] = L);
    }
    // 字の幅を測っておく（書体が読めたら測り直す）
    function measure(c) {
      c.font = FONT.en(100); var key = c.measureText('inforkus').width;                 // 書体が読み込まれて幅が変わったら測り直す
      if (MS && MSK === key) return MS;
      var m = { col: [], row: [] }, j, r;
      for (j = 0; j <= 8; j++) m.col.push(c.measureText('inforkus'.slice(0, j)).width);
      for (r = 0; r < 3; r++) { var a = [], w = ROWS[r][0]; for (j = 0; j <= w.length; j++) a.push(c.measureText(w.slice(0, j)).width); m.row.push(a); }
      // i の点の場所と大きさを、実際に描いて測る（書体が変わっても合う）
      var cv = document.createElement('canvas'); cv.width = 110; cv.height = 130;
      var x = cv.getContext('2d'), d, yy, xx, top = -1, bot = -1, l = 999, rr = -1, any;
      x.font = FONT.en(100); x.textBaseline = 'alphabetic'; x.fillText('i', 30, 110); d = x.getImageData(0, 0, 110, 130).data;
      for (yy = 0; yy < 130 && bot < 0; yy++) {
        any = false; for (xx = 0; xx < 110; xx++) if (d[(yy * 110 + xx) * 4 + 3] > 100) { any = true; if (xx < l) l = xx; if (xx > rr) rr = xx; }
        if (any && top < 0) top = yy; if (!any && top >= 0) bot = yy;
      }
      if (top < 0 || bot < 0) { top = 36; bot = 56; l = 38; rr = 58; }
      m.dx = (l + rr + 1) / 2 - 30; m.dy = 110 - (top + bot) / 2; m.dr = (bot - top) / 2; m.clip = 110 - bot - 2;
      MS = m; MSK = key; return m;
    }
    // 灯りの居場所（世界の座標）。p 0〜0.30
    var LX = 0, LY = 0;
    function lightAt(L, p) {
      var u = L.u, wx = L.X[8], wy = L.Y[8] - 16 * u, t;
      if (p < 0.115) { t = seg(p, 0, 0.115); L.way.at(t * t * (3 - 2 * t)); LX = L.way.X; LY = L.way.Y - 16 * u * t; }
      else if (p < 0.15) { t = seg(p, 0.115, 0.15); LX = wx + Math.sin(t * TAU * 1.5) * 13 * u * (1 - t * 0.4); LY = wy + 7 * u * eIn(t); }      // 首をふって、しゃがむ
      else if (p < 0.21) { t = eIO(seg(p, 0.15, 0.21)); LX = lerp(wx, L.cx, t); LY = lerp(wy + 7 * u, L.cy, t) - bump(t) * 110 * u; }             // 跳び直す
      else { t = seg(p, 0.21, 0.25); LX = L.cx; LY = L.cy - (1 - eSpring(t)) * 0 + Math.sin(t * PI) * -10 * u * (1 - t); }
    }

    FIG.origin = {
      ch: ['fla_palm'],
      draw: function (g, p) {
        g.gfit = 0;
        var c = g.x, L = layout(g), u = L.u, W = g.W, H = g.H, T = g.T, th = g.th, i, k, t, it;
        var fz = eIO(seg(p, 0.17, 0.27)), pull = eIO(seg(p, 0.30, 0.42)), gather = seg(p, 0.55, 0.78), fin = eIO(seg(p, 0.78, 0.88));
        var z = lerp(1, g.v(2.2, 2.3), fz); z = lerp(z, 0.74, pull); z = lerp(z, 1.0, eIO(gather)); z = lerp(z, g.v(0.86, 0.8), fin);
        lightAt(L, Math.min(p, 0.3)); var lx = LX, ly = LY; lightAt(L, Math.min(p, 0.3) - 0.004); var lvx = (lx - LX) / 0.004 * g.pv, lvy = (ly - LY) / 0.004 * g.pv;
        var follow = (1 - fz) * 0.16, cx = lerp(L.cx, lx, follow), cy = lerp(L.cy, ly, follow) + lerp(0, g.v(0, -34), fin);
        var rw = g.v(15, 8.5), hush = eIO(seg(p, 0.79, 0.845)), relit = eIO(seg(p, 0.868, 0.955)), pulse = bump(seg(p, 0.962, 1));
        function tRe(k) { return 0.868 + k * 0.0115; }                                       // 締めで、灯りが渡って灯り直す時刻
        // 道の先に灯りが着く時刻・帰り着く時刻
        function tOut(k) { return 0.315 + k * 0.012; }
        function tBack(i) { return 0.575 + ORD[i] * 0.011; }

        g.cam(cx, cy, z, function () {
          g.lw = g.lw / Math.sqrt(z); g.sd = g.sd / Math.sqrt(z);
          // 1) 道（灯りが通ったあとに残る）
          if (p > 0.31) {
            g.dim = hush * (1 - relit) * 0.62;
            for (var pass = 0; pass < 2; pass++) {
              for (k = 0; k < 4; k++) {
                t = eIO(seg(p, tOut(k), tOut(k) + 0.085));
                if (L.TR[k].trace(c, 0, t)) { if (pass) g.s(th.dark ? WARM : ORG_L, rw); else g.s(th.line, rw + g.lw * 2); }
                for (var j = 0; j < 2; j++) {
                  i = PAIR[k][j]; t = eOut(seg(p, tOut(k) + 0.08, tOut(k) + 0.175 + j * 0.01));
                  if (L.FK[i].trace(c, 0, t)) { if (pass) g.s(th.dark ? WARM : ORG_L, rw * 0.72); else g.s(th.line, rw * 0.72 + g.lw * 2); }
                }
              }
            }
            // 道の上を流れる点（行きは外へ、帰りは中へ）
            var dir = p < 0.56 ? 1 : -1, fl = (T * 0.22) % 1;
            for (k = 0; k < 4; k++) for (var j2 = 0; j2 < 2; j2++) {
              i = PAIR[k][j2]; t = eOut(seg(p, tOut(k) + 0.08, tOut(k) + 0.175 + j2 * 0.01));
              for (var q = 0; q < 3; q++) {
                var ft = ((q + (dir > 0 ? fl : 1 - fl)) / 3); if (ft > t - 0.04 || ft < 0.05) continue;
                L.FK[i].at(ft); g.circ(L.FK[i].X, L.FK[i].Y, rw * 0.13, ORG, 0);
              }
            }
            g.dim = 0;
          }
          // 2) 散らばった物
          for (k = IT.length - 1; k >= 0; k--) {
            it = IT[k]; var x = L.X[k], y = L.Y[k], dd = Math.sqrt((x - lx) * (x - lx) + (y - ly) * (y - ly));
            var near = p < 0.3 ? sat(1 - dd / (300 * u)) : 0, base = lerp(0.5, 0.8, fz), lit = 0, sc = 1, rot = it.r + 0.02 * Math.sin(T * 0.7 + k * 1.3);
            if (it.tip) {
              var kk = k === 7 || k === 0 ? 0 : k < 3 ? 1 : k < 5 ? 2 : 3, ar = tOut(kk) + 0.165;
              lit = seg(p, ar, ar + 0.03); sc = 1 + 0.12 * bump(seg(p, ar, ar + 0.06)) + 0.16 * bump(seg(p, tRe(k), tRe(k) + 0.045)) + 0.04 * pulse;
            }
            if (k === 8) { t = seg(p, 0.115, 0.15); rot += Math.sin(t * TAU * 1.5) * 0.05 * (p < 0.15 ? 1 : 0); sc = 1 - 0.03 * bump(seg(p, 0.146, 0.16)); }
            var re = it.tip ? seg(p, tRe(k), tRe(k) + 0.02) : 0, dk = hush * (1 - re);
            g.dim = lerp(lerp(base * (1 - near * 0.95), 0, lit), it.tip ? 0.66 : 0.86, dk);
            if (lit > 0 && dk < 1) g.glow(x, y, (120 + 50 * re + 26 * pulse) * u, (0.5 + 0.3 * re) * lit * (1 - dk));
            c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc); drawThing(g, it, u); c.restore();
          }
          g.dim = 0;
          // 3) 真ん中の1枚（付箋 → 核のカード）
          var grow = eBack(seg(p, 0.565, 0.64)), gone = eIO(seg(p, 0.785, 0.835)), cs = (1 + 0.05 * bump(seg(p, 0.765, 0.79))) * (1 - gone);
          if (cs > 0.16) {
            var cw = lerp(92, 150, grow) * u, chh = lerp(92, 190, grow) * u;
            if (p > 0.2) g.glow(L.cx, L.cy, (150 + 110 * grow) * u, 0.55 * seg(p, 0.2, 0.26));
            c.save(); c.translate(L.cx, L.cy - 97 * u * gone); c.rotate(lerp(-0.1, 0, grow) + 0.03 * bump(seg(p, 0.205, 0.24))); c.scale(cs, cs); c.globalAlpha = sat(1.25 - gone * 1.25);
            if (grow < 0.02) oSticky(g, 92 * u, ORG_L);
            else {
              g.card(cw, chh, 7 * u, mix(ORG_L, th.paper, sat(grow)));
              g.bar(-cw * 0.36, -chh * 0.38, cw * 0.5, 9 * u, INK);
              for (i = 0; i < 8; i++) {
                var sx = (i % 2 ? 0.19 : -0.19) * cw, sy = (-0.17 + (i >> 1) * 0.165) * chh, tw = cw * 0.33, thh = chh * 0.125, got = seg(p, tBack(i) + 0.12, tBack(i) + 0.15);
                g.box(sx - tw / 2, sy - thh / 2, tw, thh, 3 * u, KSM_L, KSM_M, g.lw * 0.6);
                if (got > 0) { var e = eBack(got); g.box(sx - tw / 2 * e, sy - thh / 2 * e, tw * e, thh * e, 3 * u, IT[i].chip, null, g.lw * 0.8); }
              }
            }
            c.restore();
          }
          // 4) 分かれて進む灯り（行き）と、欠片を持って帰る灯り
          if (p > 0.31 && p < 0.8) {
            var r0 = 6.5 * u / Math.sqrt(z) * 1.25;
            for (k = 0; k < 4; k++) {
              var a = seg(p, tOut(k), tOut(k) + 0.085), cu = L.TR[k];
              if (a > 0 && a < 1) { cu.at(eIO(a)); g.spark(cu.X, cu.Y, r0 * 1.15, Math.cos(cu.A) * 300 * g.pv * 9, Math.sin(cu.A) * 300 * g.pv * 9); }
            }
            for (i = 0; i < 8; i++) {
              k = i === 7 || i === 0 ? 0 : i < 3 ? 1 : i < 5 ? 2 : 3; var j3 = PAIR[k][0] === i ? 0 : 1, f = L.FK[i], tr = L.TR[k];
              var o1 = seg(p, tOut(k) + 0.08, tOut(k) + 0.175 + j3 * 0.01), b1 = seg(p, tBack(i), tBack(i) + 0.065), b2 = seg(p, tBack(i) + 0.065, tBack(i) + 0.12);
              if (o1 > 0 && b1 <= 0) {                       // 行き、または先で待つ
                f.at(eOut(o1)); var mv = o1 < 1 ? 1 : 0;
                g.spark(f.X, f.Y - (1 - mv) * 20 * u * Math.min(1, (p - tOut(k) - 0.175) * 30), r0 * (o1 < 1 ? 1 : 0.85), Math.cos(f.A) * 2600 * g.pv * mv, Math.sin(f.A) * 2600 * g.pv * mv);
              } else if (b1 > 0 && b2 < 1) {                 // 帰り（欠片を連れて）
                var cu2 = b1 < 1 ? f : tr, tt = b1 < 1 ? 1 - eIO(b1) : 1 - eIn(b2) * 0.98; cu2.at(tt);
                var hx = cu2.X, hy = cu2.Y - 14 * u;
                g.box(hx - 8 * u, hy + 13 * u - 8 * u, 16 * u, 16 * u, 3 * u, IT[i].chip, null, g.lw * 0.8);
                g.spark(hx, hy - 6 * u, r0 * 0.9, -Math.cos(cu2.A) * 2600 * g.pv, -Math.sin(cu2.A) * 2600 * g.pv);
              }
            }
          }
          // 4') 締め：小さな灯りが物から物へ渡り、順に灯り直す
          if (p > 0.855) {
            var r1 = 6.5 * u / Math.sqrt(z) * 1.2, rf = (p - (tRe(0) - 0.0115)) / 0.0115, ri = Math.floor(rf), rt = rf - ri;
            g.glow(L.cx, L.cy, 380 * u, 0.42 * relit + 0.12 * pulse);
            for (k = 0; k < 8; k++) if (p >= tRe(k) && !(k === 7 && ri < 8)) g.spark(L.X[k], L.Y[k] - 30 * u, r1 * 0.82, 0, 0);
            if (ri >= 0 && ri < 8) {
              var ax0 = ri <= 0 ? L.cx : L.X[ri - 1], ay0 = ri <= 0 ? L.cy : L.Y[ri - 1] - 30 * u, e3 = eIO(sat(rt)), rk = Math.max(0, Math.min(7, ri));
              var bx0 = L.X[rk], by0 = L.Y[rk] - 30 * u, hp = bump(e3) * 70 * u;
              g.spark(lerp(ax0, bx0, e3), lerp(ay0, by0, e3) - hp, r1, (bx0 - ax0) * 12 * g.pv, (by0 - ay0) * 12 * g.pv - (0.5 - e3) * 900 * u * g.pv);
            }
          }
        });
        g.edge(g.v(96, 30), g.v(44, 34));

        // ---- ここから画面の座標 ----
        function sx_(x) { return (x - cx) * z + W / 2; } function sy_(y) { return (y - cy) * z + H / 2; }
        // 5) ファインダーの枠
        var va = seg(p, 0.15, 0.18) * (1 - seg(p, 0.33, 0.38));
        if (va > 0) {
          var cl = eBack(seg(p, 0.17, 0.262)), op = eIn(seg(p, 0.305, 0.38)), hs = g.v(128, 74), hw = lerp(W * 0.47, hs, cl) * (1 + op * 2.4), hh = lerp(H * 0.45, hs, cl) * (1 + op * 2.4);
          var lock = seg(p, 0.262, 0.275), col = lock > 0 && op <= 0 ? th.ot : th.txt, bl = g.v(34, 20) * (1 + 0.25 * bump(lock)), vx = sx_(L.cx), vy = sy_(L.cy);
          g.al(va, function () {
            for (i = 0; i < 4; i++) {
              var qx = i % 2 ? 1 : -1, qy = i < 2 ? -1 : 1, bx = vx + qx * hw, by = vy + qy * hh;
              c.beginPath(); c.moveTo(bx - qx * bl, by); c.lineTo(bx, by); c.lineTo(bx, by - qy * bl); c.strokeStyle = col; c.lineWidth = g.v(5, 3.4); c.stroke();
            }
          });
        }

        // 6) 3つの言葉 → 1行に重なる
        var m = measure(c), ps = g.v(46, 27), bs = g.v(112, 50), fs = g.v(152, 70);
        var px0 = g.v(54, 18), pyb = H - g.v(42, 20), wcx = g.v(505, 195), wcy = g.v(330, 170);
        var toStack = eIO(seg(p, 0.795, 0.87)), fall = seg(p, 0.893, 0.93), col2 = eAnt(fall), landed = p >= 0.962;
        var IN = [seg(p, 0.6, 0.66), seg(p, 0.36, 0.42), seg(p, 0.2, 0.26)], act = p < 0.36 ? 2 : p < 0.6 ? 1 : p < 0.78 ? 0 : -1;
        var size = lerp(lerp(ps, bs, toStack), fs, sat(col2)), wtot = m.col[8] * size / 100, wx0 = wcx - wtot / 2;
        var pa = sat(IN[2] * 2) * (1 - seg(p, 0.8, 0.835));
        if (pa > 0) {
          var nrow = eOut(IN[2]) + eOut(IN[1]) + eOut(IN[0]), pw = Math.max(m.row[2][5], IN[1] > 0 ? m.row[1][7] : 0) * ps / 100, pd = g.v(16, 10), ph = nrow * ps * 1.04;
          g.al(pa, function () { g.box(px0 - pd, pyb + ps * 0.3 - ph - pd * 0.6, pw + pd * 2.2, ph + pd * 0.9, g.v(12, 8), th.bg, th.far, g.v(2, 1.5)); });
        }
        c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.lineJoin = 'round';
        for (var pass = toStack > 0 ? 0 : 1; pass < 2; pass++) for (var r = 2; r >= 0; r--) {
          if (IN[r] <= 0) continue;
          var word = ROWS[r][0], cols = ROWS[r][1], ein = eOut(IN[r]);
          var rowY = lerp(lerp(pyb - (2 - r) * ps * 1.04, wcy + (r - 1) * bs * 0.98 + bs * 0.34, toStack), wcy + fs * 0.34, sat(col2));
          var colr = toStack > 0 ? mix(r === act ? th.ot : th.sub, th.txt, toStack) : (r === act ? th.ot : th.sub);
          c.font = FONT.en(size); c.globalAlpha = sat(IN[r] * 2);
          for (var li = 0; li < word.length; li++) {
            var chr = word[li]; if (chr === ' ') continue;
            var ci = cols[li], isC = chr === 'c';
            if (fall >= 1 && r > 0 && (ci < 4 || r === 2)) continue;                      // 重なった字は1つだけ描く
            var xp = px0 + m.row[r][li] * ps / 100 - (1 - ein) * 40 * u, xs = wx0 + m.col[ci] * size / 100, x1 = lerp(xp, xs, toStack), y1 = rowY;
            if (isC) {                                                                     // c はこぼれて落ちる
              if (!pass) continue;
              var ft2 = seg(p, 0.888, 0.935), cz = 1 - 0.5 * ft2; if (ft2 >= 1) continue;
              c.save(); c.globalAlpha = 1 - eIn(ft2); c.translate(x1 + size * 0.28 + ft2 * 30 * u, y1 - size * 0.25 + eIn(ft2) * 170 * u - bump(sat(ft2 * 2.2)) * 30 * u); c.rotate(ft2 * 2.6); c.scale(cz, cz);
              c.fillStyle = th.sub; c.fillText('c', -size * 0.28, size * 0.25); c.restore(); continue;
            }
            var dup = r > 0 && (ci < 4 || r === 2) ? 1 - sat(fall * 1.7) : 1;                 // 重なる字は、寄りながら消える
            c.fillStyle = colr; c.strokeStyle = th.bg; c.lineWidth = size * 0.11;
            c.globalAlpha = sat(IN[r] * 2) * dup * (pass ? 1 : sat(toStack * 5));
            if (chr === 'i' && landed) {                                                   // i の点は灯りが受け持つ
              c.save(); c.beginPath(); c.rect(x1 - size * 0.2, y1 - size * m.clip / 100, size, size); c.clip(); if (pass) c.fillText(chr, x1, y1); else c.strokeText(chr, x1, y1); c.restore();
            } else if (pass) c.fillText(chr, x1, y1); else c.strokeText(chr, x1, y1);
          }
        }
        c.globalAlpha = 1;

        // 7) ふら（締めだけ）
        var fx = g.v(1010, 195), fy = g.v(626, 514), fh = g.v(318, 208), fw = fh * 201 / 400, fin2 = seg(p, 0.8, 0.885);
        chIn(g, 'fla_palm', fin2, fx, fy, fh, 2, 0);

        // 8) 主役の灯り
        var palmX = fx - fw * 0.37, palmY = fy - fh * 0.56, dotX = wx0 + m.dx * fs / 100, dotY = wcy + fs * 0.34 - m.dy * fs / 100;
        var perch = eIO(seg(p, 0.565, 0.63)), mr = g.v(13.5, 8.5) * lerp(1, Math.sqrt(z), 0.6), mvx = lvx * z, mvy = lvy * z;
        var mx = sx_(lx), my = sy_(ly - perch * 97 * u) - perch * mr * 1.1;
        if (p > 0.3) { mr *= 1 + 0.08 * Math.sin(T * 2.2); }
        if (p >= 0.82) {
          var j1 = seg(p, 0.82, 0.885), j2 = seg(p, 0.9, 0.962), e1 = eIO(j1), e2 = eIO(j2), sq = bump(seg(p, 0.888, 0.9));
          var ax = lerp(mx, palmX, e1), ay = lerp(my, palmY, e1) - bump(e1) * g.v(120, 70);
          mx = lerp(ax, dotX, e2); my = lerp(ay + sq * 4 * u, dotY, e2) - bump(e2) * g.v(150, 90);
          mr = lerp(mr, fs * m.dr / 100 * 1.04, e2);
          var vv = (j1 > 0 && j1 < 1) || (j2 > 0 && j2 < 1) ? g.pv * 9000 : 0;
          mvx = (j2 > 0 ? dotX - palmX : palmX - sx_(lx)) / 400 * vv; mvy = (j2 > 0 ? (j2 < 0.5 ? -1 : 1) : (j1 < 0.5 ? -1 : 1)) * 0.6 * vv;
        }
        g.spark(mx, my, mr, mvx, mvy);
      }
    };
  })();
  /* ---------- michi：進め方（狭まったり広がったりする道を、灯りが6つの場所へ順に進む） ---------- */
  (function () {
    var C = [null, null], NAME = ['相談', 'ヒアリング', '広げて考える', 'ご提案', '制作', '振り返り'];
    // AT：灯りが着いて、その場所が灯る時。WV：締めの波（来た道を、始まりから終わりへ光が渡る）。SC：付箋の色（3枚目が選ばれる）
    var AT = [0.04, 0.19, 0.37, 0.53, 0.70, 0.905], WV = [0.93, 0.99], SC = [GRN_M, WARM, ORG_M, GRN_L, FLAME_M];
    // 付箋 [枝, 枝の上の場所]
    var ST = [[0, 0.29], [0, 0.5], [1, 0.5], [2, 0.29], [2, 0.5]];
    function cfg(g) {
      var i = g.wide ? 0 : 1; if (C[i]) return C[i];
      // R 広場の半径 / rb 枝の幅 / wA・wC・wD 道の幅（始まり・終わり）/ S 6つの場所 / TG 札 / IT 持ち寄った物 / PF 付箋を道のどちら側に置くか
      var K = g.wide
        ? { R: 60, rb: 16, wA: [68, 18], wC: [18, 62], wD: [62, 20],
            S: [[268, 500], [405, 265], [590, 265], [775, 265], [905, 490], [1040, 290]],
            A: [[268, 500], [300, 372], [405, 265]],
            B: [[[405, 265], [480, 156], [590, 125], [700, 156], [775, 265]], [[405, 265], [480, 265], [590, 265], [700, 265], [775, 265]], [[405, 265], [480, 374], [590, 405], [700, 374], [775, 265]]],
            Cc: [[775, 265], [862, 348], [905, 490]], D: [[905, 490], [1004, 430], [1040, 290]], E: [[1040, 290], [1118, 262], [1170, 196]],
            TG: [[268, 598], [346, 170], [590, 480], [826, 170], [905, 590], [1040, 116]],
            aoi: [100, 608, 250], aka: [1112, 614, 240],
            IT: [[150, 290], [236, 222], [226, 352], [152, 184], [300, 116]], PF: [[0, -1], [0, -1], [0, -1]] }
        : { R: 27, rb: 8, wA: [30, 9], wC: [9, 28], wD: [28, 10],
            S: [[128, 62], [195, 158], [195, 246], [195, 330], [92, 418], [290, 424]],
            A: [[128, 62], [146, 116], [195, 158]],
            B: [[[195, 158], [107, 200], [85, 246], [107, 292], [195, 330]], [[195, 158], [195, 200], [195, 246], [195, 292], [195, 330]], [[195, 158], [283, 200], [305, 246], [283, 292], [195, 330]]],
            Cc: [[195, 330], [122, 354], [92, 418]], D: [[92, 418], [190, 388], [290, 424]], E: [[290, 424], [336, 396], [368, 366]],
            TG: [[205, 62], [296, 144], [62, 326], [292, 338], [92, 466], [290, 474]],
            aoi: [44, 128, 112], aka: [192, 516, 104],
            IT: [[268, 38], [318, 72], [360, 34], [282, 100], [350, 104]], PF: [[-1, 0], [1, 0], [1, 0]] };
      K.u = K.R / 50;
      K.cA = new Curve(K.A, 24); K.cC = new Curve(K.Cc, 24); K.cD = new Curve(K.D, 24); K.cE = new Curve(K.E, 16);
      K.cB = [new Curve(K.B[0], 20), new Curve(K.B[1], 20), new Curve(K.B[2], 20)];
      K.h0 = [K.aoi[0], K.aoi[1] - K.aoi[2] * 0.4];
      return (C[i] = K);
    }
    // 枝の上の灯りの場所（0〜1）。真ん中で立ち止まる。下の枝の灯りは、付箋に見とれて出遅れ、あわてて追いつく
    function bt(k, p) { return 0.5 * eIO(seg(p, 0.29, 0.37)) + 0.5 * (k === 2 ? eIn(seg(p, 0.475, 0.58)) : eIO(seg(p, 0.44, 0.53))); }
    // 灯りの場所。o に [x, y, 大きさ] を並べ、数を返す
    function lights(K, g, p, o) {
      var R = K.R, S = K.S, hv = R * 1.08, lo = 13 * K.u, n = 0, bob = Math.sin(g.T * 2.2) * 2.4 * K.u, e;
      function put(x, y, r) { o[n * 3] = x; o[n * 3 + 1] = y; o[n * 3 + 2] = r; n++; }
      function on(cu, e, r, h1) { var q = Math.sin(e * PI); cu.at(e); put(cu.X, cu.Y - lerp(e < 0.5 ? hv : h1 || hv, lo, q) + bob * q, r); }
      function stay(i) { put(S[i][0], S[i][1] - hv + bob, 1); }
      if (p < AT[0]) { e = eIO(sat(p / AT[0])); put(lerp(K.h0[0], S[0][0], e), lerp(K.h0[1], S[0][1] - hv, e) - bump(e) * R * 0.7, 1); }
      else if (p < 0.07) stay(0);
      else if (p < 0.19) on(K.cA, eIO(seg(p, 0.07, 0.19)), 1);
      else if (p < 0.29) stay(1);
      else if (p < 0.62) {
        if (p < 0.53) { on(K.cB[1], bt(1, p), 1); on(K.cB[0], bt(0, p), 0.72); } else stay(3);
        if (p < 0.58) on(K.cB[2], bt(2, p), 0.72);
      }
      else if (p < 0.70) on(K.cC, eIO(seg(p, 0.62, 0.70)), 1);
      else if (p < 0.80) stay(4);
      else if (p < 0.885) on(K.cD, eIO(seg(p, 0.80, 0.885)), 1, R * 2.2);
      else if (p < 0.905) { e = eIn(seg(p, 0.885, 0.905)); put(S[5][0], S[5][1] - lerp(R * 2.2, R * 0.5, e), 1 - 0.35 * e); }
      return n;
    }
    // 幅の変わる道の形（t0〜t1）。塗りと線は呼ぶ側
    function ribbon(g, cu, w0, w1, t0, t1) {
      var c = g.x, n = Math.max(2, Math.ceil((t1 - t0) * 30)), i, t, hw, nx, ny, a = [], b = [];
      for (i = 0; i <= n; i++) {
        t = lerp(t0, t1, i / n); cu.at(t); hw = lerp(w0, w1, t) / 2; nx = -Math.sin(cu.A); ny = Math.cos(cu.A);
        a.push(cu.X + nx * hw, cu.Y + ny * hw); b.push(cu.X - nx * hw, cu.Y - ny * hw);
      }
      c.beginPath(); c.moveTo(a[0], a[1]);
      for (i = 1; i <= n; i++) c.lineTo(a[i * 2], a[i * 2 + 1]);
      for (i = n; i >= 0; i--) c.lineTo(b[i * 2], b[i * 2 + 1]);
      c.closePath();
    }
    function road(g, cu, w, lit, lc) {
      ribbon(g, cu, w[0], w[1], 0, 1); g.f(g.th.road);
      if (lit > 0.004) { ribbon(g, cu, w[0], w[1], 0, lit); g.f(lc); }
      ribbon(g, cu, w[0], w[1], 0, 1); g.s(g.th.line, g.lw);
    }
    // 灯った道の上を流れる点
    function flow(g, cu, lit, w0, w1, sp) {
      if (lit <= 0.04) return; var n = Math.max(3, Math.round(cu.L / sp)), fl = g.T * 0.9, i, t; fl -= Math.floor(fl);
      for (i = 0; i < n; i++) { t = (i + fl) / n; if (t > lit - 0.02) continue; cu.at(t); g.circ(cu.X, cu.Y, clamp(lerp(w0, w1, t) * 0.1, sp * 0.065, sp * 0.15), ORG, 0); }
    }
    function mug(g, x, y, r, ha) {
      g.circ(x + g.sd, y + g.sd, r, g.th.sh, 0);
      g.at(x, y, ha, 1, function () { g.box(r * 0.7, -r * 0.2, r * 0.62, r * 0.4, r * 0.18, g.th.paper); });
      g.circ(x, y, r, g.th.paper); g.circ(x, y, r * 0.7, mix(ORG, INK, 0.52), null, g.lw * 0.8);
      g.x.beginPath(); g.x.arc(x, y, r * 0.46, PI * 1.1, PI * 1.55); g.s(ORG_M, g.lw * 0.7);
    }
    // 札（場所の名前）。字は薄めない
    function tag(g, s, x, y, lit, hop) {
      var c = g.x, fs = Math.max(g.v(17, 13), g.minT), h = fs + g.v(17, 12), dr = fs * 0.27, x0, w;
      c.font = FONT.jp(fs); w = c.measureText(s).width + h * 0.86 + dr * 2 + fs * 0.42; x0 = -w / 2 + h * 0.43;
      x = clamp(x, g.X0 + w * 0.54 + 4, g.X1 - w * 0.54 - 4);   // 狭い幅でも札が端で切れないように内へ寄せる
      g.at(x, y - hop * h * 0.2, 0, 1 + 0.08 * hop, function () {
        g.card(w, h, h / 2);
        g.circ(x0 + dr, 0, dr, lit > 0.5 ? ORG : KSM_M, 0);
        g.txt(s, x0 + dr * 2 + fs * 0.42, fs * 0.04, fs, INK, 'left');
      });
    }

    FIG.michi = {
      ch: ['aoi_map', 'aoi_happy', 'akari_wave'], txt: NAME.join(''),
      draw: function (g, p) {
        g.gfit = 1;
        var c = g.x, K = cfg(g), u = K.u, th = g.th, T = g.T, R = K.R, S = K.S, i, j, k, t, e, x, y, s, cu;
        var wv = seg(p, WV[0], WV[1]), LIT = [], HOP = [], lc = th.dark ? WARM : ORG_L, sp = 26 * Math.max(u, 0.62);
        for (i = 0; i < 6; i++) {
          LIT[i] = seg(p, AT[i] - 0.004, AT[i] + 0.016);
          HOP[i] = bump(seg(p, AT[i], AT[i] + 0.04)) + bump(seg(wv, i * 0.16, i * 0.16 + 0.2));
        }
        var tA = eIO(seg(p, 0.07, 0.19)), tC = eIO(seg(p, 0.62, 0.70)), tD = eIO(seg(p, 0.80, 0.885)), tB = [bt(0, p), bt(1, p), bt(2, p)];
        var lt = seg(p, 0.898, 0.915);

        // 1) 足もとの明かり（灯った場所から広がる。締めで道の全体が明るくなる）
        g.glow(g.v(640, 350), g.v(195, 270), g.v(600, 330), (th.dark ? 0.44 : 0.3) * wv);
        for (i = 0; i < 6; i++) g.glow(S[i][0], S[i][1], R * (i === 2 ? 3 : 2.3), (i === 2 ? 0.26 : 0.36) * LIT[i] + 0.22 * Math.min(1, HOP[i]));

        // 2) 道。狭まる → 3本に分かれる → 1本に戻る → 広がる → 狭まる
        for (k = 0; k < 3; k++) {
          cu = K.cB[k]; rail(g, cu, 0, 1, K.rb, 0);
          if (tB[k] > 0.004 && cu.trace(c, 0, tB[k])) g.s(lc, K.rb);
        }
        road(g, K.cA, K.wA, tA, lc); road(g, K.cC, K.wC, tC, lc); road(g, K.cD, K.wD, tD, lc);
        for (k = 0; k < 3; k++) flow(g, K.cB[k], tB[k], K.rb, K.rb, sp);
        flow(g, K.cA, tA, K.wA[0], K.wA[1], sp); flow(g, K.cC, tC, K.wC[0], K.wC[1], sp); flow(g, K.cD, tD, K.wD[0], K.wD[1], sp);
        // 3) 次の道（振り返りの先へ、点が小さくなりながら続く）
        e = seg(p, 0.955, 1);
        if (e > 0) for (j = 0; j < 7; j++) {
          s = eBack(sat(e * 7 - j)); if (s <= 0) continue; K.cE.at(lerp(0.34, 1, j / 6));
          g.circ(K.cE.X, K.cE.Y, lerp(g.v(5.6, 3.6), g.v(2.4, 1.7), j / 6) * s, th.ot, 0);
        }

        // 4) 広場
        for (i = 0; i < 6; i++) {
          if (i === 2) continue;
          g.at(S[i][0], S[i][1], 0, 1 + 0.06 * HOP[i], function () {
            g.circ(g.sd, g.sd, R, th.sh, 0); g.circ(0, 0, R, mix(th.road, lc, LIT[i]));
            g.circ(0, 0, R * 0.8, 0, mix(th.roadLine, ORG_M, LIT[i]), g.lw * 0.55);
          });
        }

        // 5) 場所ごとの物（灯りが着くまでは、薄く待っている）
        function place(i, fn) { g.dim = 0.5 * (1 - LIT[i]); g.at(S[i][0], S[i][1] - R * 0.1 * HOP[i], 0, 1 + 0.09 * HOP[i], fn); g.dim = 0; }
        // 相談：マグが2つ。灯りが降りると、こつんと寄る
        place(0, function () {
          var k0 = bump(seg(p, AT[0] + 0.004, AT[0] + 0.05));
          mug(g, -R * 0.37 + R * 0.09 * k0, R * 0.07, R * 0.3, PI * 0.86); mug(g, R * 0.37 - R * 0.09 * k0, -R * 0.07, R * 0.3, -0.5);
        });
        // ヒアリング：持ち寄った物が、メモの行になる
        var nl = 0, wr = seg(p, 0.2, 0.215) * (1 - seg(p, 0.285, 0.3));
        for (i = 0; i < 5; i++) nl += seg(p, 0.23 + i * 0.013, 0.245 + i * 0.013);
        place(1, function () {
          var w = R * 0.92, h = R * 1.16;
          g.at(-R * 0.12, 0, -0.06, 1, function () {
            g.card(w, h, w * 0.07); g.box(-w / 2, -h / 2, w, h * 0.16, w * 0.07, GRN);
            for (j = 0; j < 5; j++) { s = sat(nl - j); if (s > 0) g.bar(-w * 0.36, -h * 0.22 + j * h * 0.135, w * (j ? 0.72 - 0.12 * (j % 2) : 0.46) * s, Math.max(h * 0.055, 2.2), j ? KSM_D : INK); }
          });
          g.at(R * 0.5 - R * 0.1 * wr, R * 0.12 - R * 0.16 * wr + R * 0.05 * wr * Math.sin(p * 1300), -1.15 + 0.3 * wr + 0.1 * wr * Math.sin(p * 900), 1, function () { oPencil(g, R * 1.02); });
        });
        // ご提案：1枚にまとまり、確かめの印がつく
        var hd = seg(p, 0.568, 0.585), ck = seg(p, 0.585, 0.615);
        place(3, function () {
          var w = R * 0.95, h = R * 1.22;
          g.at(0, 0, 0.05, 1, function () {
            g.card(w, h, w * 0.07);
            g.bar(-w * 0.36, -h * 0.36, w * 0.5, h * 0.11, mix(KSM_M, ORG, hd));
            for (j = 0; j < 3; j++) g.bar(-w * 0.36, -h * 0.14 + j * h * 0.135, w * [0.72, 0.66, 0.42][j], Math.max(h * 0.055, 2.2), KSM_M);
            if (ck > 0) { s = eBack(ck); g.circ(w * 0.3, h * 0.3, w * 0.27 * s, GRN); oCheck(g, w * 0.3, h * 0.3 + w * 0.02, w * 0.12 * s, '#FFFFFF'); }
          });
        });
        // 制作：部品が1つずつはまっていく。最後のボタンは曲がってはまり、直る
        place(4, function () {
          oWin(g, R * 1.5, R * 1.08, { draw: function (g, w, h) {
            var PT = [[-0.24, 0, 0.36, 0.7, GRN_L], [0.2, -0.24, 0.36, 0.14, INK], [0.21, -0.03, 0.38, 0.09, KSM_M], [0.17, 0.11, 0.3, 0.09, KSM_M], [0.15, 0.3, 0.26, 0.17, ORG]];
            for (j = 0; j < 5; j++) {
              var b = seg(p, 0.706 + j * 0.017, 0.732 + j * 0.017), q = PT[j]; if (b <= 0) continue;
              g.at(q[0] * w, q[1] * h, j === 4 ? 0.5 * (1 - eSpring(seg(p, 0.79, 0.82))) : 0, eBack(b), function () {
                g.box(-q[2] * w / 2, -q[3] * h / 2, q[2] * w, q[3] * h, Math.min(q[2] * w, q[3] * h) * 0.22, q[4], 0);
                if (j === 0) g.circ(-q[2] * w * 0.12, -q[3] * h * 0.14, q[2] * w * 0.17, GRN_M, 0);
              });
            }
          } });
        });
        // 振り返り：ランタン。灯りが跳び込むと灯る
        g.dim = 0.5 * (1 - seg(p, 0.86, 0.9));
        g.at(S[5][0], S[5][1] + R * 0.36 - R * 0.1 * HOP[5], 0, 1 + 0.07 * HOP[5] + 0.2 * eBack(seg(p, 0.915, 0.96)), function () { oLantern(g, R * 2.3, lt, 0); });
        g.dim = 0;

        // 6) 広げて考える：灯りが通ると、付箋が道ばたに弾んで出る。真ん中の1枚が選ばれて、ご提案の見出しになる
        var ss = g.v(46, 24), fly = seg(p, 0.535, 0.572);
        for (j = 0; j < 5; j++) {
          k = ST[j][0]; t = ST[j][1]; cu = K.cB[k];
          e = t < 0.5 ? sat((tB[k] - t) / 0.07) : seg(p, 0.374 + (j - 1) * 0.008, 0.404 + (j - 1) * 0.008);
          if (e <= 0 || (j === 2 && fly >= 1)) continue;
          cu.at(t); var nx = -Math.sin(cu.A), ny = Math.cos(cu.A), pf = K.PF[k], sg = nx * pf[0] + ny * pf[1] < 0 ? -1 : 1, d = K.rb / 2 + ss * 0.66;
          x = cu.X + nx * sg * d; y = cu.Y + ny * sg * d; s = eBack(e) * (1 + 0.1 * bump(seg(wv, 0.3, 0.6)));
          if (j === 2 && fly > 0) { var f = eAnt(fly); x = lerp(x, S[3][0] - R * 0.1, f); y = lerp(y, S[3][1] - R * 0.4, f) - bump(fly) * R * 0.5; s *= 1 - 0.72 * eIn(fly); }
          g.at(x, y, (hash(j + 5) - 0.5) * 0.3 + (j === 2 ? fly * 1.4 : 0), s, function () { oSticky(g, ss, SC[j], { lift: 1 + (j === 2 ? bump(fly) * 2 : 0) }); });
        }

        // 7) 札
        for (i = 0; i < 6; i++) tag(g, NAME[i], K.TG[i][0], K.TG[i][1], LIT[i], HOP[i]);

        // 8) 持ち寄った物（ばらばらに浮いていて、ヒアリングでメモへ吸い込まれる）
        for (i = 0; i < 5; i++) {
          e = seg(p, 0.195 + i * 0.013, 0.24 + i * 0.013); if (e >= 1) continue;
          var f2 = eAnt(e), it = K.IT[i];
          x = lerp(it[0], S[1][0] - R * 0.12, f2); y = lerp(it[1] + Math.sin(T * 1.2 + i * 1.9) * 3.4 * u, S[1][1], f2) - bump(e) * R * 0.5;
          g.at(x, y, (hash(i + 11) - 0.5) * 0.7 + e * 1.6, 1 - 0.76 * eIn(e), function () {
            if (i === 1) oDoc(g, R * 0.7, R * 0.9, { n: 3, hc: GRN });
            else if (i === 3) oClip(g, R * 0.8);
            else oSticky(g, R * 0.64, [ORG_M, 0, GRN_M, 0, WARM][i]);
          });
        }

        // 9) 案内の2人（aoi が入口で見送り、あかりが終わりで待つ）
        chSwap(g, 'aoi_map', 'aoi_happy', seg(p, 0.955, 0.995), K.aoi[0], K.aoi[1], K.aoi[2], 2);
        g.ch('akari_wave', K.aka[0], K.aka[1], K.aka[2], { seed: 4, hop: bump(seg(p, 0.905, 0.95)) * K.aka[2] * 0.07 });

        // 10) 灯り
        var A1 = [], A0 = [], n1 = lights(K, g, p, A1), n0 = lights(K, g, p - 0.002, A0), r0 = g.v(8.6, 5.4);
        for (i = 0; i < n1; i++) {
          var same = n0 === n1 && p < 0.53 || n1 === 1 && n0 === 1;
          g.spark(A1[i * 3], A1[i * 3 + 1], r0 * A1[i * 3 + 2], same ? (A1[i * 3] - A0[i * 3]) / 0.002 * g.pv : 0, same ? (A1[i * 3 + 1] - A0[i * 3 + 1]) / 0.002 * g.pv : 0);
        }
      }
    };
  })();

  /* ---------- 置く・動かす ---------- */
  var DSN = { w: [1200, 640], t: [390, 520] };       // 設計の大きさ（横長・縦長）
  var INST = [], raf = 0, lastNow = 0;
  var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function sceneOf(meta, p) {
    for (var i = meta.scenes.length - 1; i >= 0; i--) if (p >= meta.scenes[i].from) return i;
    return 0;
  }
  function trackP(el) {            // 渡した要素が画面を通る進み
    var r = el.getBoundingClientRect(), vh = window.innerHeight || 1;
    return r.height > vh * 1.15 ? sat(-r.top / (r.height - vh)) : sat((vh * 0.85 - r.top) / (vh * 0.7));
  }
  function resize(S) {
    var w = S.el.clientWidth, h = S.el.clientHeight; if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === S.w && h === S.h && dpr === S.dpr) return;
    S.w = w; S.h = h; S.dpr = dpr; S.wide = w / h >= 1.15;
    S.cv.width = Math.round(w * dpr); S.cv.height = Math.round(h * dpr); S.dirty = true;
  }
  function render(S) {
    if (!S.w) return;
    var g = S.g, c = g.x, D = S.wide ? DSN.w : DSN.t, s = Math.min(S.w / D[0], S.h / D[1]), m = S.meta;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S.cv.width, S.cv.height);
    c.setTransform(S.dpr * s, 0, 0, S.dpr * s, (S.w - D[0] * s) / 2 * S.dpr, (S.h - D[1] * s) / 2 * S.dpr);
    c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = 'high';
    g.W = D[0]; g.H = D[1]; g.X0 = -(S.w / s - D[0]) / 2; g.X1 = D[0] - g.X0; g.Y0 = -(S.h / s - D[1]) / 2; g.Y1 = D[1] - g.Y0; g.wide = S.wide; g.sc = s; g.minT = 13 / s; g.lw = S.wide ? 2.6 : 2; g.sd = S.wide ? 5 : 3; g.dim = 0;
    var p = S.p, L = 0;
    if (S.reduced) { p = m.still; g.T = 1.2; g.pv = 0; }
    else {
      g.T = S.opt.time != null ? S.opt.time : S.clock; g.pv = S.pv;
      if (m.type === 'play') { p = Math.min(1, S.t / m.duration); L = Math.max(0, S.t - m.duration); g.pv = S.playing && !L ? 1 / m.duration : 0; }
    }
    g.L = L; g.loop = m.loop || 0;
    S.fig.draw(g, p);
    S.dirty = false;
    var sc = sceneOf(m, p);
    if (sc !== S.scene) { S.scene = sc; if (S.opt.onScene) S.opt.onScene(m.scenes[sc].id, sc); }
  }
  function step(S, dt) {
    var m = S.meta;
    if (!S.reduced) {
      if (S.opt.time == null) S.clock += dt;
      if (m.type === 'scroll') {
        if (S.opt.track) S.target = trackP(S.opt.track);
        else if (S.playing) { S.target = Math.min(1, S.target + dt / 9); if (S.target >= 1) S.playing = false; }
        var d = S.target - S.p, np = Math.abs(d) > 0.0003 ? S.p + d * (1 - Math.exp(-dt * 7)) : S.target;
        S.pv = lerp(S.pv, (np - S.p) / dt, 0.35); S.p = np;
      } else if (S.playing) S.t += dt;
    } else if (!S.dirty) return;
    render(S);
  }
  function tick(now) {
    raf = 0; var dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)), any = false, i, S; lastNow = now;
    for (i = 0; i < INST.length; i++) {
      S = INST[i]; if (!S.vis) continue;
      step(S, dt); if (!S.reduced) any = true;
    }
    if (any) raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf) { lastNow = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function dirtyAll() { for (var i = 0; i < INST.length; i++) INST[i].dirty = true; kick(); }
  onAsset = dirtyAll;

  // 図の中で使う書体を先に読む（canvas は読み込みを待たないので、読めたら描き直す）
  var fontsAsked = {};
  function askFonts(txt) {
    if (!document.fonts || !document.fonts.load) return;
    var list = [['italic 900 20px Inter', 'inforkusc'], ['800 20px Inter', '0123456789'], ['700 20px "Noto Sans JP"', txt || ''], ['900 20px "Noto Sans JP"', txt || '']];
    list.forEach(function (f) {
      if (!f[1] || fontsAsked[f[0] + f[1]]) return; fontsAsked[f[0] + f[1]] = 1;
      document.fonts.load(f[0], f[1]).then(dirtyAll, function () {});
    });
  }

  function mount(el, name, opt) {
    opt = opt || {}; var fig = FIG[name], meta = META[name];
    if (!el || !fig) throw new Error('InforkusFigs: 要素か図の名前が違います（' + name + '）');
    var cv = document.createElement('canvas'), g = new G();
    cv.style.cssText = 'display:block;width:100%;height:100%'; cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    if (!el.hasAttribute('role')) el.setAttribute('role', 'img');
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', meta.label);
    g.x = cv.getContext('2d');
    var th = TH[opt.theme === 'dark' ? 'dark' : 'light'];
    if (opt.bg) { th = Object.assign({}, th); th.bg = opt.bg; }
    g.th = th;
    var S = { el: el, cv: cv, g: g, fig: fig, meta: meta, opt: opt, w: 0, h: 0, dpr: 0, wide: true, vis: true, dirty: true,
              p: 0, target: 0, pv: 0, t: 0, clock: hash(INST.length + 3) * 5, playing: false, started: false, scene: -1, reduced: RM.matches && !opt.force };
    INST.push(S);
    if (fig.ch) chLoad(fig.ch);
    askFonts(fig.txt);
    resize(S);
    var ro = window.ResizeObserver ? new ResizeObserver(function () { resize(S); if (S.dirty) { if (S.reduced) render(S); else kick(); } }) : null;
    if (ro) ro.observe(el);
    var io = null;
    function play() { if (S.reduced) return; if (meta.type === 'scroll' && S.target >= 1) { S.target = 0; S.p = 0; } S.playing = true; S.started = true; kick(); }
    if (window.IntersectionObserver) {
      S.vis = false;
      io = new IntersectionObserver(function (es) {
        var e = es[es.length - 1]; S.vis = e.isIntersecting;
        if (S.vis) { S.dirty = true; kick(); if (meta.type === 'play' && opt.autoplay !== false && !S.started && e.intersectionRatio >= 0.3) play(); }
      }, { threshold: [0, 0.3] });
      io.observe(el);
    } else if (meta.type === 'play' && opt.autoplay !== false) play();
    function onRM() { S.reduced = RM.matches && !opt.force; S.dirty = true; if (S.reduced) render(S); else kick(); }
    if (RM.addEventListener) RM.addEventListener('change', onRM);
    render(S); kick();
    return {
      setProgress: function (v, now) {
        v = sat(+v || 0);
        if (meta.type === 'scroll') { S.playing = false; S.target = v; if (now) { S.p = v; S.pv = 0; } }
        else { S.playing = false; S.started = true; S.t = v * meta.duration; }
        S.dirty = true; if (now) render(S); kick();
      },
      play: play,
      pause: function () { S.playing = false; },
      replay: function () { if (S.reduced) return; S.t = 0; if (meta.type === 'scroll') { S.target = 0; S.p = 0; } S.playing = true; S.started = true; kick(); },
      seek: function (sec) { S.playing = false; S.started = true; S.t = Math.max(0, sec); S.dirty = true; render(S); },   // 確認用（再生型の秒）
      redraw: function () { resize(S); render(S); },                                                                     // 確認用
      destroy: function () {
        var i = INST.indexOf(S); if (i >= 0) INST.splice(i, 1);
        if (ro) ro.disconnect(); if (io) io.disconnect(); if (RM.removeEventListener) RM.removeEventListener('change', onRM);
        if (cv.parentNode) cv.parentNode.removeChild(cv);
      }
    };
  }
  // 絵と書体がそろったら終わる約束（見本や確認で使う）
  function whenReady() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return fonts.then(function () {
      return new Promise(function (res) {
        var n = 0; (function chk() { var ok = true, k; for (k in CHI) if (!CHI[k].ok) ok = false; if (ok || ++n > 100) { dirtyAll(); res(); } else setTimeout(chk, 50); })();
      });
    });
  }

  window.InforkusFigs = { version: 'v011', mount: mount, meta: META, whenReady: whenReady };
})();
