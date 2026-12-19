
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
