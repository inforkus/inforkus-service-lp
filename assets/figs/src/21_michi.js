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
