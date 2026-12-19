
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
