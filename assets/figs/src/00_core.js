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
