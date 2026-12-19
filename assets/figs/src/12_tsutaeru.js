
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
