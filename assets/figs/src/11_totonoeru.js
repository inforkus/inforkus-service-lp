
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
