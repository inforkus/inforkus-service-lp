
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
