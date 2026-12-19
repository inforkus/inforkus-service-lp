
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
