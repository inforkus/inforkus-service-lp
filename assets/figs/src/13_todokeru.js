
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
