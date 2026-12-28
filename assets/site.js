/* inforkus サイト v012 の動き（立体の図だけ、assets/3d.js の Three.js を使う） */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* ===== ご相談フォームの送り先（Google フォーム） =====
     ・action：https://docs.google.com/forms/d/e/〈フォームのID〉/formResponse
     ・name／email／kind／msg：各質問の 'entry.数字'（フォームの「事前入力した URL を取得」で分かる）
     ・ご相談の種類は、Google フォーム側の選択肢の文字列を、ラジオの value と完全に同じにする
       （YouTube・SNS運用／写真撮影・WEB制作／AI開発プログラム／業務効率化Excel／その他）
     ・action が空のときは、送信ボタンを止めて「フォームは準備中です」と出す */
  const GFORM = { action: 'https://docs.google.com/forms/d/e/1FAIpQLSepdLgKCwcPGBJKYdjjmpFOfrKvU8FZFDrbHaPdpBKFR_PCcw/formResponse', name: 'entry.627087360', email: 'entry.877501291', kind: 'entry.649553071', msg: 'entry.1438209035' };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, RM ? 0 : ms));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement, body = document.body;
  const hdH = () => $('#hd').offsetHeight;

  /* ===== 音：BGM「これもレベルアップ」と効果音 =====
     BGM は押すまで読み込まない（preload=none）。http で開いたときは Web Audio で鳴らす（iPhone は audio 要素の音量を変えられないため） */
  const AC = /^https?:$/.test(location.protocol) && (window.AudioContext || window.webkitAudioContext);
  const SE_NAMES = ['levelup', 'cursor', 'confirm', 'item', 'skill', 'save', 'coin', 'clear'];
  const Sound = {
    on: false, bgm: new Audio(), se: {}, buf: {}, ctx: null, bgmGain: null,
    vol: 0.22, seLv: 1, seGain: [0, 0.35, 0.6, 1], seReady: false,
    init() {
      this.bgm.preload = 'none'; this.bgm.loop = true; this.bgm.volume = this.vol; this.bgm.setAttribute('playsinline', '');
      this.bgm.src = 'assets/audio/bgm_koremo_levelup.mp3';
      $$('.js-snd').forEach((b) => b.addEventListener('click', () => { this.set(!this.on); this.play('confirm', 0.5); }));
      const saved = localStorage.getItem('ifk-se'); if (saved !== null && saved >= 0 && saved <= 3) this.seLv = +saved;
      $$('#seSeg button').forEach((b) => b.addEventListener('click', () => { this.unlock(); this.setSe(+b.dataset.se); this.play('confirm', 0.6, true); }));
      this.setSe(this.seLv);
    },
    loadSe() { // 効果音は、音を使い始めたときに読む
      if (this.seReady) return; this.seReady = true;
      if (this.ctx) SE_NAMES.forEach((n) => fetch(`assets/audio/se_${n}.mp3`).then((r) => r.arrayBuffer())
        .then((d) => new Promise((ok, ng) => this.ctx.decodeAudioData(d, ok, ng))).then((b) => { this.buf[n] = b; }).catch(() => {}));
      else SE_NAMES.forEach((n) => { const a = new Audio(`assets/audio/se_${n}.mp3`); a.preload = 'auto'; this.se[n] = a; });
    },
    unlock() { // 押した操作の中で呼ぶ
      if (AC && !this.ctx) {
        this.ctx = new AC();
        this.bgmGain = this.ctx.createGain(); this.bgmGain.gain.value = this.vol;
        this.ctx.createMediaElementSource(this.bgm).connect(this.bgmGain).connect(this.ctx.destination);
        this.bgm.volume = 1;
      }
      if (this.ctx && this.ctx.state !== 'running') this.ctx.resume();
      this.loadSe();
    },
    set(on) {
      this.on = on;
      if (on) { this.unlock(); this.bgm.play().catch(() => {}); } else this.bgm.pause();
      body.classList.toggle('is-bgm', on);
      $$('.js-snd').forEach((b) => {
        b.setAttribute('aria-pressed', on);
        if (b.classList.contains('pp')) b.setAttribute('aria-label', on ? 'BGM を止める' : 'BGM を再生');
      });
    },
    setSe(lv) {
      this.seLv = lv; localStorage.setItem('ifk-se', lv);
      $$('#seSeg button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.se === lv));
    },
    play(n, v = 0.5, force = false) { // 効果音は BGM を付けているときだけ（force は設定の確認音）
      if ((!this.on && !force) || !this.seLv) return;
      const g = Math.min(1, v * this.seGain[this.seLv]);
      if (this.ctx) {
        if (!this.buf[n]) return;
        const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
        src.buffer = this.buf[n]; gain.gain.value = g; src.connect(gain).connect(this.ctx.destination); src.start();
      } else if (this.se[n]) { const a = this.se[n].cloneNode(); a.volume = g; a.play().catch(() => {}); }
    },
    duck(ms) {
      if (!this.on) return;
      const setV = (x) => { if (this.bgmGain) this.bgmGain.gain.setTargetAtTime(x, this.ctx.currentTime, 0.1); else this.bgm.volume = x; };
      setV(this.vol * 0.5);
      clearTimeout(this._d); this._d = setTimeout(() => setV(this.vol), ms);
    },
    // 動画を音つきで見る間は BGM を止め、閉じたら戻す
    hold() { if (this.on) { this._held = true; this.set(false); } },
    release() { if (this._held) { this._held = false; this.set(true); } },
  };
  Sound.init();
  let lastCur = 0;
  const cursorSe = () => { const t = performance.now(); if (Sound.seLv >= 2 && t - lastCur > 120) { lastCur = t; Sound.play('cursor', 0.2); } };
  $$('.cmd,.hero__cmds a,.filt button,.choice__btns button').forEach((b) => b.addEventListener('mouseenter', cursorSe));

  /* ===== 粒子（レベルアップ・机が片づいたとき・送信） ===== */
  const cv = $('#fx'), cx = cv.getContext('2d');
  let parts = [], raf = 0;
  const fit = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; };
  fit(); addEventListener('resize', fit);
  const COLORS = ['#1C6047', '#C15332', '#F0A27F', '#A7A196', '#8FD0B4'];
  function burst(x, y, n = 60, spread = 9) {
    if (RM) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * spread + 2;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, life: 1, size: Math.random() * 6 + 3,
        c: COLORS[i % COLORS.length], star: Math.random() < 0.4, rot: Math.random() * 6 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    const d = devicePixelRatio;
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter((p) => p.life > 0);
    parts.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.vx *= 0.98; p.life -= 0.014; p.rot += 0.1;
      cx.globalAlpha = Math.max(0, p.life); cx.fillStyle = p.c;
      cx.save(); cx.translate(p.x * d, p.y * d); cx.rotate(p.rot);
      const s = p.size * d;
      if (p.star) { cx.fillRect(-s, -s / 5, s * 2, s / 2.5); cx.fillRect(-s / 5, -s, s / 2.5, s * 2); }
      else cx.fillRect(-s / 2, -s / 2, s, s);
      cx.restore();
    });
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
  }

  /* ===== 経験値とレベル ===== */
  const MSG = ['', '', '新しい見方 を おぼえた！', '焦点の合わせ方 を おぼえた！', '仕組みの力 を手に入れた！',
    '進め方 が わかった！', '次の誰かへ 灯りをわたせるようになった！', 'すべての見方 を マスターした！'];
  const LV = { exp: 0, lv: 1, max: 7, per: 100 };
  const queue = []; let showing = false;
  const lvup = $('#lvup'), lvBtn = $('#lvBtn');
  $('#lvupT').innerHTML = [...'LEVEL UP!'].map((c, i) => `<span style="--k:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  function hud() {
    const inLv = LV.lv >= LV.max ? LV.per : LV.exp - (LV.lv - 1) * LV.per;
    $$('.js-lv').forEach((e) => (e.textContent = LV.lv >= LV.max ? 'MAX' : LV.lv));
    $$('.js-exp').forEach((e) => (e.style.width = Math.min(100, inLv / LV.per * 100) + '%'));
    $$('.js-expn').forEach((e) => (e.textContent = LV.exp));
    $$('.js-expmax').forEach((e) => (e.textContent = Math.min(LV.lv, LV.max - 1) * LV.per));
  }
  function floatExp(n) {
    if (RM) return;
    const r = lvBtn.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'expfloat'; s.textContent = `+${n} EXP`;
    s.style.left = r.left + r.width / 2 - 30 + 'px'; s.style.top = r.bottom + 2 + 'px';
    body.appendChild(s); setTimeout(() => s.remove(), 1300);
  }
  function gain(n) {
    if (LV.lv >= LV.max) return;
    LV.exp += n; floatExp(n);
    const next = Math.min(LV.max, 1 + Math.floor(LV.exp / LV.per));
    while (LV.lv < next) { queue.push([LV.lv, LV.lv + 1]); LV.lv++; }
    hud(); runQueue();
  }
  async function runQueue() {
    if (showing || !queue.length) return;
    showing = true;
    const [from, to] = queue.shift(), msg = MSG[to] || MSG[MSG.length - 1];
    $('#lvFrom').textContent = from; $('#lvTo').textContent = to >= LV.max ? 'MAX' : to;
    $('#lvMsg').textContent = msg;
    $('#lvLive').textContent = `レベルアップ。レベル ${to >= LV.max ? '最大' : to}。${msg}`;
    lvup.classList.remove('is-msg', 'is-on'); void lvup.offsetWidth; lvup.classList.add('is-on');
    body.classList.add('is-lvup');
    lvBtn.classList.remove('is-bump'); void lvBtn.offsetWidth; lvBtn.classList.add('is-bump');
    Sound.duck(2400); Sound.play('levelup', 0.55);
    setTimeout(() => { const r = lvup.getBoundingClientRect(); burst(r.left + 60, r.bottom, 34, 6); }, RM ? 0 : 380);
    await wait(1700);
    lvup.classList.add('is-msg');
    await wait(2100);
    lvup.classList.remove('is-on'); body.classList.remove('is-lvup');
    await wait(450);
    lvup.classList.remove('is-msg');
    showing = false; runQueue();
  }
  const skills = $('.js-skills'), learned = new Set();
  function learn(name) {
    if (learned.has(name)) return; learned.add(name);
    const none = skills.querySelector('.none'); if (none) none.remove();
    const li = document.createElement('li'); li.textContent = name; li.className = 'is-new'; skills.appendChild(li);
  }
  hud();

  /* ===== 案内人：まばたき・口・吹き出し ===== */
  const NO_VARIANT = []; // 差分（まばたき・口）の無いポーズを使うときは、ここに名前を書く
  const guides = new Map();
  function makeGuide(el) {
    const g = { el, pose: el.dataset.guide, body: $('.guide__body', el), say: $('.guide__say', el), vis: false, talking: 0, text: '' };
    if (g.say) { g.name = $('b', g.say); g.text = [...g.say.childNodes].filter((n) => n !== g.name).map((n) => n.textContent).join(''); }
    guides.set(el, g); return g;
  }
  function addVariants(g) {
    $$('.g-v', g.body).forEach((e) => e.remove());
    if (RM || NO_VARIANT.includes(g.pose)) return;
    ['blink', 'mh', 'mo'].forEach((k) => {
      const im = new Image(); im.alt = ''; im.className = 'g-v g-' + k; im.decoding = 'async';
      im.src = `assets/guide/${g.pose}_${k}.webp`; g.body.appendChild(im);
    });
  }
  function blinkLoop(g) {
    clearTimeout(g.bt);
    const again = () => { g.bt = setTimeout(() => {
      if (g.vis && !document.hidden) {
        g.el.classList.add('is-blink');
        setTimeout(() => g.el.classList.remove('is-blink'), 130);
        if (Math.random() < 0.22) setTimeout(() => { g.el.classList.add('is-blink'); setTimeout(() => g.el.classList.remove('is-blink'), 110); }, 300);
      }
      again();
    }, 2200 + Math.random() * 3400); };
    if (!RM) again();
  }
  // 吹き出しに字を手早く出し（すぐ読めるように）、口はせりふの長さだけ動かす
  async function talk(g, text) {
    if (!g || !g.say) return;
    const my = ++g.talking;
    if (text != null) g.text = text;
    g.say.textContent = ''; if (g.name) g.say.appendChild(g.name);
    if (RM) { g.say.appendChild(document.createTextNode(g.text)); g.el.classList.add('is-say'); return; }
    const chs = [...g.text].map((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; g.say.appendChild(s); return s; });
    g.el.classList.add('is-say');
    clearInterval(g.mt); let k = 0; const until = performance.now() + Math.min(2600, 500 + chs.length * 55);
    g.mt = setInterval(() => { if (my !== g.talking || performance.now() > until) { clearInterval(g.mt); if (my === g.talking) g.el.dataset.m = 0; return; } g.el.dataset.m = [2, 1, 2, 0, 1, 2, 1, 0][k++ % 8]; }, 95);
    for (let i = 0; i < chs.length; i += 2) {
      if (my !== g.talking) return;
      chs[i].classList.add('on'); if (chs[i + 1]) chs[i + 1].classList.add('on');
      await wait(22);
    }
  }
  function enterGuide(g, delay = 0) {
    if (g.entered) return; g.entered = true;
    setTimeout(() => {
      g.el.classList.add('is-in'); addVariants(g); blinkLoop(g);
      setTimeout(() => g.el.classList.add('is-idle'), RM ? 0 : 900);
      setTimeout(() => talk(g), RM ? 0 : 200);
    }, RM ? 0 : delay);
  }
  const ioGuide = new IntersectionObserver((es) => es.forEach((e) => {
    const g = guides.get(e.target.closest('[data-guide]')); g.vis = e.isIntersecting;
    if (e.isIntersecting && !('wait' in g.el.dataset)) enterGuide(g);
  }), { threshold: 0.35 });
  $$('[data-guide]').forEach((el) => { const g = makeGuide(el); ioGuide.observe(g.body); });

  /* ===== 音つきで見る（その場で YouTube を再生。youtube-nocookie） ===== */
  let closePlayer = null, playedOnce = false;
  function openPlayer(box, id, title, onClose) {
    if (closePlayer) closePlayer();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`; f.title = title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    const x = document.createElement('button'); x.type = 'button'; x.className = box.dataset.x || 'wk__x'; x.textContent = '×'; x.setAttribute('aria-label', '再生を閉じる');
    box.append(x, f); // 閉じるボタンを先に置く（キーボードで、すぐ閉じられる・Tab で動画へ進める）
    Sound.hold(); Sound.play('confirm', 0.5);
    if (!playedOnce) { playedOnce = true; gain(30); }
    closePlayer = () => { f.remove(); x.remove(); closePlayer = null; Sound.release(); onClose && onClose(); };
    x.addEventListener('click', () => { const c = closePlayer; c && c(); });
    x.focus({ preventScroll: true });
  }
  const plainClick = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);

  /* ===== 最初の画面：見本の動画を順に流す ===== */
  const hero = $('#top'), demo = $('#demo'), frame = $('#demoFrame'), dots = $$('#demoDots i');
  const DEMOS = [
    { id: 'MeTJfGFATDo', tag: '仕組みの図解', t: '冬のバチッは3,000ボルト。なのに、なぜ「痛っ」で済む？' },
    { id: '2hk96ZrpbGI', tag: '仕組みの図解', t: 'auの決済リング「TaP RING」、充電しないのに払えるのはなぜ？' },
    { id: 'GAhDiNzHS98', tag: '仕組みの図解', t: 'モバイルバッテリー、帰りの飛行機はNG？｜1月1日から変わる会社も' },
  ];
  let di = 0, dv = $('#demoV'), demoVis = true, demoStarted = false, demoYT = false;
  const demoSrc = (i) => `assets/works/loop_${DEMOS[i].id}.mp4`;
  const setDemoMeta = () => {
    const d = DEMOS[di];
    $('#demoTag').textContent = d.tag; $('#demoT').textContent = d.t; $('#demoPlay').href = `https://youtu.be/${d.id}`;
    dots.forEach((el, i) => { el.classList.toggle('is-done', i < di); el.classList.remove('is-on'); });
    void dots[di].offsetWidth; dots[di].classList.add('is-on');
  };
  const bindDemo = (v) => v.addEventListener('ended', demoNext);
  function demoNext() {
    if (demoYT) return;
    di = (di + 1) % DEMOS.length;
    const n = document.createElement('video');
    n.muted = true; n.playsInline = true; n.preload = 'auto'; n.className = 'demo__next'; n.poster = `assets/works/${DEMOS[di].id}.webp`;
    n.setAttribute('aria-hidden', 'true'); n.src = demoSrc(di);
    frame.insertBefore(n, dv.nextSibling);
    let done = false;
    const go = () => {
      if (done) return; done = true;
      if (demoVis && !demoYT) n.play().catch(() => {});
      requestAnimationFrame(() => n.classList.add('is-in'));
      setDemoMeta();
      setTimeout(() => { dv.remove(); n.className = 'demo__v'; n.removeAttribute('aria-hidden'); dv = n; bindDemo(dv); }, 760);
    };
    n.addEventListener('loadeddata', go, { once: true });
    n.addEventListener('error', go, { once: true });
    setTimeout(go, 2500);
  }
  function startDemo() {
    if (demoStarted) return; demoStarted = true;
    if (RM) return; // 動きを減らす設定では表紙のまま
    dv.src = demoSrc(0); bindDemo(dv);
    dv.addEventListener('loadedmetadata', () => dots.forEach((d) => d.style.setProperty('animation-duration', (dv.duration || 5) + 's')), { once: true });
    if (demoVis) dv.play().catch(() => {});
    setDemoMeta();
  }
  new IntersectionObserver(([e]) => {
    demoVis = e.isIntersecting;
    if (!demoStarted || demoYT || RM) return;
    if (demoVis) dv.play().catch(() => {}); else dv.pause();
    dots.forEach((d) => (d.style.animationPlayState = demoVis ? 'running' : 'paused'));
  }, { threshold: 0.25 }).observe(frame);
  frame.dataset.x = 'demo__x';
  $('#demoPlay').addEventListener('click', (e) => {
    if (!plainClick(e)) return; e.preventDefault();
    demoYT = true; dv.pause(); demo.classList.add('is-playing');
    dots.forEach((d) => (d.style.animationPlayState = 'paused'));
    openPlayer(frame, DEMOS[di].id, DEMOS[di].t, () => {
      demoYT = false; demo.classList.remove('is-playing');
      if (demoVis && !RM) dv.play().catch(() => {});
      dots.forEach((d) => (d.style.animationPlayState = 'running'));
    });
  });

  // マウスの位置で、舞台に奥行きを付ける（PC だけ）
  if (!RM && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const st = $('#heroStage'); let pr = 0;
    hero.addEventListener('pointermove', (e) => {
      if (pr) return;
      pr = requestAnimationFrame(() => { pr = 0; const r = hero.getBoundingClientRect(); st.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); st.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
    });
    hero.addEventListener('pointerleave', () => { st.style.setProperty('--mx', 0); st.style.setProperty('--my', 0); });
  }

  /* ===== 最初の画面のしかけ：焦点の枠が題に合い、見本へ移る ===== */
  const af = $('#af');
  async function heroSeq() {
    hero.classList.add('is-go');
    const gA = guides.get($('.hero__aoi')), gK = guides.get($('.hero__akari'));
    if (RM) { hero.classList.add('is-key', 'is-fan'); startDemo(); enterGuide(gA); enterGuide(gK); return; }
    await wait(420);
    const H = hero.getBoundingClientRect();
    const box = (el, pad, w) => { const r = el.getBoundingClientRect(); return { l: r.left - H.left - pad, t: r.top - H.top - pad, w: (w || r.width) + pad * 2, h: r.height + pad * 2 }; };
    const grow = (R, d) => ({ l: R.l - d, t: R.t - d, w: R.w + d * 2, h: R.h + d * 2 });
    const kf = (R, o = {}) => ({ left: R.l + 'px', top: R.t + 'px', width: R.w + 'px', height: R.h + 'px', ...o });
    const key = $('#heroKey'), ks = $('span', key), fs = parseFloat(getComputedStyle(ks).fontSize);
    const A = box($('#heroH'), 18), B = box(key, 8, Math.min(key.clientWidth, ks.textContent.length * fs * 1.02));
    // 迷う：大きく → 寄りすぎ → 戻って合う
    await af.animate([kf(grow(A, 70), { opacity: 0 }), kf(A, { opacity: 1, offset: 0.22 }), kf(grow(B, -5), { offset: 0.62 }), kf(grow(B, 12), { offset: 0.8 }), kf(B, { opacity: 1 })],
      { duration: 1150, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished;
    af.classList.add('is-lock'); hero.classList.add('is-key'); Sound.play('cursor', 0.3);
    af.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' });
    await wait(700);
    af.classList.remove('is-lock');
    // 見本の枠へ移る（枠の動きが終わってから測る）
    const C = box(frame, 12);
    const mid = { l: (B.l + C.l) / 2, t: Math.min(B.t, C.t) - 30, w: (B.w + C.w) / 2 * 0.7, h: (B.h + C.h) / 2 * 0.7 };
    await af.animate([kf(B), kf(mid, { offset: 0.45 }), kf(grow(C, 16), { offset: 0.82 }), kf(C)], { duration: 950, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).finished;
    af.classList.add('is-lock'); hero.classList.add('is-fan'); Sound.play('confirm', 0.35);
    af.animate([{ transform: 'scale(1)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' });
    startDemo();
    enterGuide(gA, 150); enterGuide(gK, 1100);
    await wait(900);
    af.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.06)' }], { duration: 500, fill: 'forwards', easing: 'ease-in' });
  }
  // 書体が入ってから始める（字の幅で枠の位置が決まるため）。待ちすぎない
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]).then(() => requestAnimationFrame(heroSeq));

  /* ===== 出てくる動き・節の経験値 ===== */
  const ioRv = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); ioRv.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('[data-rv],#railBox,#wideBox').forEach((el) => ioRv.observe(el));
  $('#desk').addEventListener('transitionend', () => $('#desk').classList.add('is-ready'), { once: true });
  const ioExp = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { gain(+e.target.dataset.exp); ioExp.unobserve(e.target); }
  }), { rootMargin: '0px 0px -35% 0px' });
  $$('[data-exp]').forEach((el) => ioExp.observe(el));
  // 上の案内：今いる節に線
  const navA = $$('.hd__nav a');
  const ioNav = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) navA.forEach((a) => a.classList.toggle('is-cur', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach((s) => ioNav.observe(s));

  /* ===== 自動で取った中身（data/ の2つの JSON） ===== */
  const load = (u) => (location.protocol === 'file:' ? Promise.reject(new Error('file')) : fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))));
  const ytData = load('data/youtube.json');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const num = (n) => Number(n).toLocaleString('ja-JP');
  const okId = (v) => v && /^[\w-]{11}$/.test(v.id);
  const jst = (at) => new Date(new Date(at).getTime() + 9 * 36e5); // 見る人の時間帯に関わらず、日本の日付で出す
  const day = (at) => { const d = jst(at); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const isNew = (at) => Date.now() - new Date(at) < 48 * 36e5;
  const thumb = (id) => `https://i.ytimg.com/vi/${id}/hq720.jpg`;

  /* ===== 作品：新しい順に並べる・送る・絞る・その場で再生 ===== */
  const rail = $('#rail'), railBox = $('#railBox'), wideBox = $('#wideBox'), mvBox = $('#mvBox'), railProg = $('#railProg');
  const [rPrev, rNext] = $$('.rail__btn');
  const loadCover = (c) => { const im = $('img[data-src]', c); if (!im || im.src) return; im.src = im.dataset.src; const show = () => im.removeAttribute('data-src'); im.decode().then(show, show); }; // 描ける状態になってから見せる
  // その場で再生
  function bindCard(c) {
    const a = $('.wk__a', c), title = $('.wk__t', c).textContent;
    a.setAttribute('aria-label', `動画をその場で再生：${title}`);
    a.addEventListener('click', (e) => {
      if (!plainClick(e)) return; e.preventDefault();
      const box = document.createElement('div'); box.className = 'wk__player';
      c.insertBefore(box, a); c.classList.add('is-playing');
      openPlayer(box, c.dataset.id, title, () => { box.remove(); c.classList.remove('is-playing'); a.focus({ preventScroll: true }); });
    });
  }
  bindCard($('.mv__card'));
  function card(v, wide, n) {
    const li = el('li', wide ? 'wk wk--wide' : 'wk'); li.dataset.cat = wide ? 'long' : 'short'; li.dataset.id = v.id; li.style.setProperty('--n', Math.min(n, 8));
    const a = el('a', 'wk__a'); a.href = `https://youtu.be/${v.id}`; a.target = '_blank'; a.rel = 'noopener';
    const cv = el('span', 'wk__cv'), im = el('img'); im.alt = ''; im.width = 1280; im.height = 720; im.dataset.src = thumb(v.id);
    im.addEventListener('error', () => { if (!im.dataset.fb) { im.dataset.fb = 1; im.src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`; } });
    cv.append(im); const tag = el('span', 'wk__tag' + (isNew(v.at) ? ' is-new' : '')); if (isNew(v.at)) tag.append(el('b', '', 'NEW'));
    tag.append(el('time', '', day(v.at))); tag.lastChild.dateTime = v.at;
    a.append(cv, tag, el('span', 'wk__t', v.t)); li.append(a); return li;
  }
  function initWorks(d) {
    const S = d.shorts.filter(okId), W = d.longs.filter(okId).slice(0, 6);
    rail.replaceChildren(...S.map((v, i) => card(v, false, i))); $('#wideList').replaceChildren(...W.map((v, i) => card(v, true, i)));
    const cards = [...rail.children, ...$('#wideList').children]; cards.forEach(bindCard);
    const railStep = () => { const v = rail.children; return v.length > 1 ? v[1].offsetLeft - v[0].offsetLeft : rail.clientWidth; };
    const onRail = () => {
      const max = rail.scrollWidth - rail.clientWidth, per = rail.clientWidth / rail.scrollWidth;
      railProg.style.width = Math.min(100, per * 100) + '%'; railProg.style.left = (max > 0 ? rail.scrollLeft / max : 0) * (100 - per * 100) + '%';
      rPrev.disabled = rail.scrollLeft < 4; rNext.disabled = rail.scrollLeft > max - 4;
    };
    rail.addEventListener('scroll', () => requestAnimationFrame(onRail), { passive: true });
    addEventListener('resize', onRail);
    [rPrev, rNext].forEach((b) => b.addEventListener('click', () => { const n = Math.max(1, Math.floor(rail.clientWidth / railStep()) - 1); rail.scrollBy({ left: +b.dataset.dir * railStep() * n, behavior: RM ? 'auto' : 'smooth' }); Sound.play('cursor', 0.25); }));
    rail.addEventListener('keydown', (e) => {
      if (e.target !== rail) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
      e.preventDefault(); rail.scrollBy({ left: k * railStep(), behavior: RM ? 'auto' : 'smooth' });
    });
    onRail();
    // 絞る：残した種類だけを出し直す
    $$('#filt button').forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      $$('#filt button').forEach((x) => x.setAttribute('aria-pressed', x === b)); Sound.play('confirm', 0.4); if (closePlayer) closePlayer();
      const cat = b.dataset.cat, on = (k) => cat === 'all' || cat === k;
      railBox.hidden = !on('short'); wideBox.hidden = !on('long'); mvBox.hidden = !on('music'); [railBox, wideBox, mvBox].forEach((x) => x.classList.add('is-in'));
      rail.scrollLeft = 0; onRail();
      if (!RM) [railBox, wideBox, mvBox].filter((x) => !x.hidden).forEach((x) => x.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }));
    }));
    // 表紙は近づいてから読む
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { loadCover(e.target); io.unobserve(e.target); } }), { rootMargin: '1200px 700px' });
    cards.forEach((c) => io.observe(c));
  }
  ytData.then(initWorks).catch(() => { [railBox, wideBox].forEach((x) => (x.hidden = true)); $('#worksErr').hidden = false; });

  /* ===== チャンネルの今：数字・日ごとの再生・登録者の歩み・よく見られている動画 ===== */
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const nice = (m) => { const p = Math.pow(10, Math.floor(Math.log10(m))); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= m); };
  const man = (n) => (n >= 10000 ? `${+(n / 10000).toFixed(1)}万` : num(n));
  const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`;
  // 1つの図に1つの数だけ（縦の目盛りは1本）。なぞると、その日の値が出る
  function chart(box, rows, o) {
    const paint = () => {
      const W = box.clientWidth, H = box.clientHeight; if (W < 40) return;
      const L = 46, R = o.line ? 62 : 8, T = 22, B = 28, iw = W - L - R, ih = H - T - B, mx = nice(Math.max(...rows.map((r) => r[1])) * 1.02), step = iw / rows.length;
      const X = (i) => L + step * (i + 0.5), Y = (v) => T + ih * (1 - v / mx);
      const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.label });
      [0, 0.5, 1].forEach((f) => { s.append(sv('line', { x1: L, x2: W - R, y1: Y(mx * f), y2: Y(mx * f), class: f ? 'c-grid' : 'c-base' })); const t = sv('text', { x: L - 8, y: Y(mx * f) + 4, class: 'c-ax', 'text-anchor': 'end' }); t.textContent = man(mx * f); s.append(t); });
      const every = Math.ceil(rows.length / (W < 480 ? 4 : 7)); rows.forEach((r, i) => { if (i % every || i > rows.length - every * 0.6) return; const t = sv('text', { x: X(i), y: H - 8, class: 'c-ax', 'text-anchor': 'middle' }); t.textContent = md(r[0]); s.append(t); });
      const top = rows.reduce((a, r, i) => (r[1] > rows[a][1] ? i : a), 0); let bars = [], dot;
      if (o.line) {
        const pts = rows.map((r, i) => `${X(i).toFixed(1)},${Y(r[1]).toFixed(1)}`).join('L');
        s.append(sv('path', { d: `M${X(0)},${Y(0)}L${pts}L${X(rows.length - 1)},${Y(0)}Z`, class: 'c-area' }), sv('path', { d: 'M' + pts, class: 'c-line', pathLength: 1 }));
        const e = rows.length - 1; s.append(sv('circle', { cx: X(e), cy: Y(rows[e][1]), r: 5, class: 'c-dot' })); const t = sv('text', { x: X(e) + 11, y: Y(rows[e][1]) + 5, class: 'c-val' }); t.textContent = num(rows[e][1]) + '人'; s.append(t);
        dot = sv('circle', { r: 5, class: 'c-dot c-dot--h', cx: -20, cy: -20 }); s.append(dot);
      } else {
        const w = Math.max(2, Math.min(24, step - 2)), r = Math.min(4, w / 2);
        bars = rows.map((d, i) => { const x = X(i) - w / 2, y = Math.min(Y(d[1]), Y(0) - 1), h = Y(0) - y, q = Math.min(r, h); const b = sv('path', { d: `M${x},${y + h}V${y + q}Q${x},${y} ${x + q},${y}H${x + w - q}Q${x + w},${y} ${x + w},${y + q}V${y + h}Z`, class: 'c-bar', style: `--n:${i}` }); s.append(b); return b; });
        const t = sv('text', { x: clamp(X(top), L + 60, W - R - 60), y: Y(rows[top][1]) - 8, class: 'c-val', 'text-anchor': 'middle' }); t.textContent = `最多 ${num(rows[top][1])}回`; s.append(t);
      }
      const rule = sv('line', { y1: T, y2: T + ih, x1: -9, x2: -9, class: 'c-rule' }); s.append(rule);
      const tip = el('p', 'cht__tip'); tip.hidden = true;
      const show = (i) => { bars.forEach((b, k) => b.classList.toggle('is-on', k === i)); if (i < 0) { tip.hidden = true; rule.setAttribute('x1', -9); rule.setAttribute('x2', -9); if (dot) dot.setAttribute('cx', -20); return; } const x = X(i); rule.setAttribute('x1', x); rule.setAttribute('x2', x); if (dot) { dot.setAttribute('cx', x); dot.setAttribute('cy', Y(rows[i][1])); } tip.hidden = false; tip.replaceChildren(el('small', '', md(rows[i][0])), el('b', '', num(rows[i][1]) + o.unit)); tip.style.left = clamp(x, 54, W - 54) + 'px'; };
      let cur = -1; const at = (e) => { const r = s.getBoundingClientRect(); cur = clamp(Math.floor((e.clientX - r.left - L) / step), 0, rows.length - 1); show(cur); };
      s.addEventListener('pointermove', at); s.addEventListener('pointerdown', at); s.addEventListener('pointerleave', () => show(cur = -1));
      box.onkeydown = (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); cur = clamp((cur < 0 ? rows.length : cur) + k, 0, rows.length - 1); show(cur); }; box.onblur = () => show(cur = -1);
      box.replaceChildren(s, tip);
    };
    box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', o.label + '（左右の矢印キーで、日ごとの値を読めます）'); paint();
    let w = box.clientWidth; new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; paint(); } }).observe(box);
  }
  const countUp = (e, to) => { if (RM) { e.textContent = num(to); return; } const t0 = performance.now(), f = (t) => { const k = clamp((t - t0) / 1300), q = 1 - Math.pow(1 - k, 4); e.textContent = num(Math.round(to * q)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  function initDash(d) {
    const last28 = d.days.slice(-28).reduce((a, r) => a + r[1], 0), vals = { subs: d.subs, views: d.views, videos: d.videos, last28 };
    const dash = $('#dash'), sd = d.subsDays, ref = sd[Math.max(0, sd.length - 29)], up = d.subs - ref[1];
    if (up > 0) $('#dashUp').textContent = `${md(ref[0])} から ＋${num(up)}人`;
    $('#chtVs').textContent = `${md(d.days[0][0])} 〜 ${md(d.days[d.days.length - 1][0])}`; $('#chtSs').textContent = `${md(sd[0][0])} 〜 ${md(sd[sd.length - 1][0])}`;
    chart($('#chtViews'), d.days, { unit: '回', label: `日ごとの再生の棒グラフ。直近28日の合計は ${num(last28)}回` });
    chart($('#chtSubs'), sd, { unit: '人', line: true, label: `登録者の推移の折れ線グラフ。いまは ${num(d.subs)}人` });
    $('#popList').replaceChildren(...d.popular.filter(okId).map((v) => {
      const li = el('li'), a = el('a'); a.href = `https://youtu.be/${v.id}`; a.target = '_blank'; a.rel = 'noopener';
      const im = el('img'); im.src = thumb(v.id); im.alt = ''; im.loading = 'lazy'; im.width = 1280; im.height = 720; if (v.short) im.className = 'is-tall';
      const c = el('span', 'pop__im'); c.append(im); a.append(c, el('span', 'pop__t', v.t), el('span', 'pop__n', num(v.views) + '回')); li.append(a); return li;
    }));
    const u = jst(d.updated); $('#dashAt').textContent = `${u.getUTCMonth() + 1}/${u.getUTCDate()} ${u.getUTCHours()}:${String(u.getUTCMinutes()).padStart(2, '0')} に更新。日ごとの再生は、YouTube の集計に合わせて2〜3日おくれて入ります。`;
    const tb = el('table'), hd = el('tr'), by = new Map(sd); ['日付', '再生', '登録者'].forEach((t) => { const h = el('th', '', t); h.scope = 'col'; hd.append(h); }); tb.append(hd);
    [...d.days].reverse().forEach((r) => { const tr = el('tr'); tr.append(el('td', '', md(r[0])), el('td', '', num(r[1])), el('td', '', by.has(r[0]) ? num(by.get(r[0])) : '—')); tb.append(tr); }); $('#dashTbl').append(tb);
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); dash.classList.add('is-in'); $$('[data-num]', dash).forEach((n) => countUp(n, vals[n.dataset.num])); }, { threshold: 0.2 }).observe(dash);
  }
  ytData.then(initDash).catch(() => { $('#channel').hidden = true; $$('a[href="#channel"]').forEach((a) => (a.parentNode.tagName === 'LI' ? a.parentNode : a).remove()); });

  /* ===== 記事：note の新しい順 ===== */
  load('data/note.json').then((d) => {
    const L = d.items.filter((i) => /^https:\/\/note\.com\/inforkus\/n\/\w+$/.test(i.url)); if (L.length < 3) return;
    $('#ntList').replaceChildren(...L.map((n, i) => {
      const a = el('a', 'na' + (i ? '' : ' na--top')); a.href = n.url; a.target = '_blank'; a.rel = 'noopener';
      const c = el('span', 'na__im'); if (/^https:\/\/assets\.st-note\.com\//.test(n.img)) { const im = el('img'); im.src = n.img; im.alt = ''; im.loading = 'lazy'; im.width = 800; im.height = 418; im.addEventListener('error', () => im.remove()); c.append(im); }
      const b = el('span', 'na__b'), t = el('time', 'na__d', day(n.at)); t.dateTime = n.at; if (isNew(n.at)) t.append(el('b', '', 'NEW'));
      const [h, ...rest] = n.t.split('｜'); b.append(t, el('strong', 'na__t', h)); if (rest.length) b.append(el('span', 'na__s', rest.join('｜'))); if (!i && n.lead) b.append(el('span', 'na__l', n.lead + '…'));
      a.append(c, b); return a;
    }));
  }).catch(() => {});

  /* ===== 図（まいの図解）をつなぐ。無いときは文の代わりを見せたままにする ===== */
  const Figs = window.InforkusFigs;
  function mountFig(el, opts) {
    if (!Figs || !Figs.mount || el._fig) return el._fig || null;
    try { el._fig = Figs.mount(el, el.dataset.fig, opts) || null; if (el._fig) el.classList.add('is-mounted'); } catch (err) { el._fig = null; }
    return el._fig;
  }
  const scenesOf = (name, fallback) => (Figs && Figs.meta && Figs.meta[name] && Figs.meta[name].scenes) || fallback;

  /* ===== できること：机を3つの技で片づける ===== */
  const desk = $('#desk'), cmds = $$('.cmd'), figW = [0, 1, 2].map((i) => $('#figW' + i));
  const chips = $$('.chips li'), deskMsg = $('#deskMsg'), wazaSay = $('#wazaSay');
  // 小窓の一言と、図の下の吹き出しは、すぐ読めるように一度に出す（出るときだけ小さく動く）
  const say = (el, text) => { el.textContent = text; el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new'); };
  const done = [false, false, false]; let curW = -1, wazaVis = false, wazaStarted = false, pendingW = null;
  const FIG_OPT = { theme: 'light', bg: '#ffffff', autoplay: false };
  function showFig(i) {
    figW.forEach((el, k) => { if (k !== i) { el.hidden = true; el._fig && el._fig.pause && el._fig.pause(); } });
    const el = figW[i]; el.hidden = false;
    el.classList.remove('is-swap'); void el.offsetWidth; el.classList.add('is-swap');
    figOf(el).then((f) => { if (f && curW === i && wazaVis) (f.replay || f.play).call(f); });
  }
  // 図は立体で出す（読み込みは1回だけ）。立体を描けない端末では平らな図、動きを減らす設定では見せ場の1枚
  const figOf = (el) => (el._p ||= mount3(el, el.dataset.fig, { still: RM }, FIG_OPT));
  function useWaza(i, auto) {
    curW = i;
    cmds.forEach((c, k) => { c.setAttribute('aria-pressed', k === i); c.classList.remove('is-wait'); });
    showFig(i);
    let d = 0; chips.forEach((c) => { const on = +c.dataset.w === i; c.classList.toggle('is-lit', on); if (on) c.style.setProperty('--d', d++ % 8); });
    say(wazaSay, cmds[i].dataset.say);
    Sound.play('confirm', 0.5);
    if (done[i]) return;
    done[i] = true; cmds[i].classList.add('is-done');
    const left = done.filter((x) => !x).length, pct = Math.round(left / 3 * 100);
    $('#deskBar').style.width = pct + '%'; $('#deskN').textContent = pct;
    setTimeout(() => Sound.play('skill', 0.4), 350);
    if (left) {
      cmds.forEach((c, k) => c.classList.toggle('is-wait', !done[k]));
      say(deskMsg, auto ? 'あかりの「整える」！ ひとつ 片づいた。のこり 2つも えらんでください。' : `「${$('b', cmds[i]).textContent}」で ひとつ 片づいた。のこり ${left}つ。`);
    } else clearDesk();
  }
  async function clearDesk() {
    await wait(1100);
    desk.classList.add('is-clear'); $('#deskLb').textContent = 'すっきり！';
    cmds.forEach((c) => c.classList.remove('is-wait'));
    Sound.play('clear', 0.6);
    const r = desk.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 70, 8);
    say(deskMsg, 'すっきり 片づいた！ 「自由な時間」を 手に入れた！');
    await wait(600); Sound.play('item', 0.6);
    learn('自由な時間'); gain(100);
  }
  // 近づいたら最初の図を枠に入れておく（押す前は、散らかった机の絵が止まって見える）
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); figOf(figW[0]); } }, { rootMargin: '60% 0px' }).observe($('#waza'));
  cmds.forEach((c, i) => {
    c.addEventListener('click', () => { wazaStarted = true; useWaza(i, false); });
    c.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmds[(i + (e.key === 'ArrowDown' ? 1 : -1) + 3) % 3].focus(); }
    });
  });
  new IntersectionObserver(([e]) => {
    wazaVis = e.isIntersecting;
    const f = curW >= 0 && figW[curW]._fig;
    if (f) { if (wazaVis) f.play && f.play(); else f.pause && f.pause(); }
    // 見えたら、あかりが最初の技を使って見せる（最初の画面の「整える・伝える・届ける」から来たときは、その技）
    if (wazaVis && !wazaStarted) { wazaStarted = true; const k = pendingW == null ? 0 : pendingW; setTimeout(() => useWaza(k, pendingW == null), RM ? 0 : 1300); }
    else if (wazaVis && pendingW != null) { useWaza(pendingW, false); }
    if (wazaVis) pendingW = null;
  }, { threshold: 0.4 }).observe($('#wazaScreen'));
  $$('[data-waza-go]').forEach((a) => a.addEventListener('click', () => { pendingW = +a.dataset.wazaGo; Sound.play('confirm', 0.4); }));

  /* ===== 画面に固定して、スクロールで進む図（名前の由来・進め方） ===== */
  const ORIGIN_SC = [0, 1, 2, 3].map((i) => ({ from: i / 4, to: (i + 1) / 4, peak: (i + 0.55) / 4 }));
  const MICHI_SC = [0, 1, 2, 3, 4, 5].map((i) => ({ from: i * 0.155, to: i < 5 ? (i + 1) * 0.155 : 1 }));
  const G3 = () => (G3.p ||= import('./3d.js?v=013').catch(() => null)); // 立体の図は、近づいてから読む
  const noGL = !(() => { try { return document.createElement('canvas').getContext('webgl2'); } catch (e) { return null; } })();
  async function mount3(figEl, name, o3, o2) {
    const m = noGL ? null : await G3(), f = m && m.mount(figEl, name, o3);
    if (f) { figEl._fig = f; figEl.classList.add('is-mounted'); return f; }
    return o2 ? mountFig(figEl, o2) : null;
  }
  function pinned(o) {
    const track = $(o.track), stage = $(o.stage), figEl = $(o.fig), items = $$(o.items), dotsEl = o.dots ? $$(o.dots) : [];
    const sc = o.scenes;
    let cur = -1, near = false, fig = null;
    const ready = () => (figEl._wait ||= mount3(figEl, o.name, {}, o.opt).then(async (f) => { fig = f; upd(); if (f && f.warm) await f.warm(); }));
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !RM) { ready(); upd(); } }, { rootMargin: '110% 0px 110% 0px' }).observe(track);
    const upd = () => {
      if (!near || RM) return;
      const r = track.getBoundingClientRect(), total = r.height - stage.offsetHeight;
      if (total <= 0) return;
      const p = clamp((hdH() - r.top) / total);
      if (fig) fig.setProgress(p);
      let k = sc.findIndex((s) => p < s.to); if (k < 0) k = sc.length - 1;
      items.forEach((it, i) => {
        const f = clamp((p - sc[i].from) / (sc[i].to - sc[i].from));
        if (dotsEl[i]) dotsEl[i].style.setProperty('--f', f.toFixed(3));
      });
      stage.classList.toggle('is-end', p >= (o.end || 2) && stage.clientWidth / stage.offsetHeight > 1.05);
      if (k !== cur) { cur = k; items.forEach((it, i) => it.classList.toggle('is-cur', i === k)); if (o.onScene) o.onScene(k, p); }
      if (o.onProg) o.onProg(p, sc);
    };
    upd.ready = ready; return upd;
  }
  const originCaps = $$('#originCaps .ocap'), gotSkill = new Set();
  const updOrigin = pinned({ name: 'origin', track: '#originTrack', stage: '#originStage', fig: '#figOrigin', items: '#originCaps .ocap', dots: '.origin__dots li', scenes: ORIGIN_SC,
    opt: { theme: 'dark', bg: '#2B2825' },
    onProg: (p, sc) => originCaps.forEach((c, i) => {
      const name = c.dataset.skill;
      if (name && !gotSkill.has(i) && p >= (sc[i].peak || sc[i].to)) { gotSkill.add(i); learn(name); gain(20); Sound.play('skill', 0.4); }
    }) });
  const updFlow = pinned({ name: 'flow', end: 0.945, track: '#flowTrack', stage: '#flowStage', fig: '#figMichi', items: '#steps .step', scenes: MICHI_SC, opt: { theme: 'light', bg: '#ffffff' },
    onScene: (k) => { if (k > 0) Sound.play('cursor', 0.25); $$('#flowNav button').forEach((b, i) => { b.classList.toggle('is-cur', i === k); b.classList.toggle('is-done', i < k); }); } });
  $$('#flowNav button').forEach((b) => b.addEventListener('click', () => { const t = $('#flowTrack'), r = t.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - hdH() + (r.height - $('#flowStage').offsetHeight) * (+b.dataset.k * 0.155 + 0.06), behavior: RM ? 'auto' : 'smooth' }); }));
  // 動きを減らす設定：完成の1枚を出す（固定はしない）
  if (RM) { mount3($('#figOrigin'), 'origin', { still: true }, { theme: 'dark', bg: '#2B2825' }); mount3($('#figMichi'), 'flow', { still: true }, { theme: 'light', bg: '#ffffff' }); }
  // 最初の画面の立体（スマホとノートPC）。見本の動画が流れ始めてから、手の空いたときに読む
  const start3 = () => mount3($('#hero3d'), 'hero', { frame, video: () => $('.demo__next.is-in') || dv, data: ytData, still: RM }).then((f) => { if (f) $('#heroStage').classList.add('is-3d'); (window.requestIdleCallback || setTimeout)(warm3); });
  // 固定する2つの場面は、近づく前の手の空いたときに、1つずつ用意しておく
  const warm3 = async () => { if (RM) return; for (const p of [updOrigin, updFlow]) { await p.ready(); await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 400))); } };
  (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => (noGL ? null : Promise.race([new Promise((r) => dv.addEventListener('playing', r, { once: true })), wait(2600)]).then(start3)), { timeout: 2500 });

  /* ===== 節の切り替わり：次の面が角丸の札で上がってきて、画面いっぱいに収まる ===== */
  const secs = $$('.sec');
  let sRaf = 0;
  const onScroll = () => {
    sRaf = 0;
    const vh = innerHeight;
    if (!RM) secs.forEach((s) => {
      const t = s.getBoundingClientRect().top;
      if (t > vh + 50 || t < -vh) { if (s._d !== 1 && t < 0) { s._d = 1; s.style.setProperty('--dock', 1); } return; }
      const d = clamp((vh - t) / (vh * 0.62)); const e = 1 - Math.pow(1 - d, 3);
      if (s._d !== e) { s._d = e; s.style.setProperty('--dock', e.toFixed(3)); }
    });
    updOrigin(); updFlow();
  };
  addEventListener('scroll', () => { if (!sRaf) sRaf = requestAnimationFrame(onScroll); }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ===== メニュー ===== */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const setMenu = (open) => {
    menu.classList.toggle('is-open', open); menu.setAttribute('aria-hidden', !open);
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    root.style.overflow = open ? 'hidden' : '';
    Sound.play('confirm', 0.35);
    if (open) { setLvPanel(false); setTimeout(() => $('a', menu).focus({ preventScroll: true }), RM ? 0 : 350); }
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $('[data-close]', menu).addEventListener('click', () => setMenu(false));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  menu.addEventListener('keydown', (e) => { // メニューの中だけで Tab が回る
    if (e.key !== 'Tab') return;
    const f = [...$$('a', menu), menuBtn], i = f.indexOf(document.activeElement);
    if (!e.shiftKey && i === f.length - 2) { e.preventDefault(); menuBtn.focus(); }
    else if (e.shiftKey && i === 0) { e.preventDefault(); menuBtn.focus(); }
  });
  menuBtn.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !menu.classList.contains('is-open')) return;
    e.preventDefault(); const f = $$('a', menu); (e.shiftKey ? f[f.length - 1] : f[0]).focus();
  });

  /* ===== MV を見にいく：BGM を止めてから開く ===== */
  $$('.js-mv').forEach((a) => a.addEventListener('click', () => { if (Sound.on) Sound.set(false); gain(10); }));

  /* ===== Lv と BGM の小窓 ===== */
  const lvPanel = $('#lvPanel');
  function setLvPanel(open) {
    if (lvPanel.hidden === !open) return;
    lvPanel.hidden = !open; lvBtn.setAttribute('aria-expanded', open);
    lvBtn.setAttribute('aria-label', open ? 'レベルと音の設定を閉じる' : 'レベルと音の設定を開く');
    if (open && Sound.bgm.preload === 'none') { Sound.bgm.preload = 'metadata'; Sound.bgm.load(); } // 開いたら長さだけ読む（線を使えるように）
    if (open) lvPanel.focus({ preventScroll: true }); // 次の Tab で小窓の中へ入れる
  }
  lvBtn.addEventListener('click', () => { setLvPanel(lvPanel.hidden); Sound.play('confirm', 0.35); });
  document.addEventListener('pointerdown', (e) => { if (!lvPanel.hidden && !lvPanel.contains(e.target) && !lvBtn.contains(e.target)) setLvPanel(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    else if (!lvPanel.hidden) { setLvPanel(false); lvBtn.focus(); }
    else if (closePlayer) closePlayer();
  });
  // BGM の再生位置の線：押した位置・離した位置から再生（止まっていれば再生を始める）
  const seek = $('#seek'), seekTip = $('#seekTip'), tCur = $('#tCur'), tDur = $('#tDur'), bgm = Sound.bgm;
  const fmt = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const dur = () => (isFinite(bgm.duration) && bgm.duration > 0 ? bgm.duration : 0);
  let drag = false, dragF = 0;
  const showPos = (f) => {
    const d = dur(), t = f * d;
    seek.style.setProperty('--sk', f.toFixed(4));
    tCur.textContent = fmt(t); seekTip.textContent = fmt(t);
    seek.setAttribute('aria-valuenow', Math.floor(t)); seek.setAttribute('aria-valuetext', `${fmt(t)} / ${fmt(d)}`);
  };
  const onMeta = () => { const d = dur(); tDur.textContent = d ? fmt(d) : '-:--'; seek.setAttribute('aria-valuemax', Math.floor(d)); seek.setAttribute('aria-disabled', !d); if (!drag) showPos(d ? bgm.currentTime / d : 0); };
  ['loadedmetadata', 'durationchange'].forEach((e) => bgm.addEventListener(e, onMeta));
  bgm.addEventListener('timeupdate', () => { if (!drag && dur()) showPos(bgm.currentTime / dur()); });
  onMeta();
  const playAt = (f) => { const d = dur(); if (!d) return; bgm.currentTime = Math.min(d - 0.05, f * d); showPos(f); if (!Sound.on) Sound.set(true); };
  const fAt = (x) => { const r = seek.getBoundingClientRect(); return clamp((x - r.left) / r.width); };
  seek.addEventListener('pointerdown', (e) => { if (!dur()) return; drag = true; seek.setPointerCapture(e.pointerId); seek.classList.add('is-drag'); dragF = fAt(e.clientX); showPos(dragF); e.preventDefault(); });
  seek.addEventListener('pointermove', (e) => { if (drag) { dragF = fAt(e.clientX); showPos(dragF); } });
  const endDrag = (ok) => { if (!drag) return; drag = false; seek.classList.remove('is-drag'); if (ok) playAt(dragF); };
  seek.addEventListener('pointerup', () => endDrag(true));
  seek.addEventListener('pointercancel', () => endDrag(false));
  seek.addEventListener('lostpointercapture', () => endDrag(true));
  seek.addEventListener('keydown', (e) => {
    const d = dur(); if (!d) return;
    const map = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 };
    let t = null;
    if (e.key in map) t = bgm.currentTime + map[e.key]; else if (e.key === 'Home') t = 0; else if (e.key === 'End') t = d - 1;
    if (t !== null) { e.preventDefault(); playAt(clamp(t / d)); }
  });

  /* ===== Instagram：3件以上あるときだけ出す ===== */
  const okImg = (p) => typeof p === 'string' && /^[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp)$/i.test(p);
  const okLink = (u) => typeof u === 'string' && /^https:\/\/www\.instagram\.com\/[\w\/-]+\/?$/.test(u);
  if (location.protocol !== 'file:') fetch('instagram.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => {
      const list = (Array.isArray(d) ? d : []).filter((p) => p && okImg(p.image) && okLink(p.permalink))
        .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || ''))).slice(0, 6);
      if (list.length < 3) return;
      $('#instaList').replaceChildren(...list.map((p) => {
        const a = document.createElement('a'); a.href = p.permalink; a.target = '_blank'; a.rel = 'noopener';
        const cap = String(p.caption || '').replace(/\s+/g, ' ').slice(0, 60);
        a.setAttribute('aria-label', cap ? `Instagram の投稿：${cap}` : 'Instagram の投稿');
        const img = document.createElement('img'); img.src = p.image; img.alt = ''; img.loading = 'lazy'; img.width = 320; img.height = 320;
        a.append(img); return a;
      }));
      $('#insta').hidden = false;
    }).catch(() => {});

  /* ===== ご相談フォーム ===== */
  const qf = $('#contactForm'), qfSend = $('#qfSend'), qfNote = $('#qfNote'), qfDone = $('#qfDone');
  const qfName = $('#qfName'), qfEmail = $('#qfEmail'), qfMsg = $('#qfMsg'), qfKind = $('#qfKind');
  const qfReady = !!GFORM.action;
  if (!qfReady) { qfSend.disabled = true; qfNote.textContent = 'フォームは準備中です'; }
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const setErr = (el, errId, msg) => {
    $('#' + errId).textContent = msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  };
  const kindVal = () => { const r = $('input[name="kind"]:checked', qf); return r ? r.value : ''; };
  const checkName = () => setErr(qfName, 'qfNameErr', qfName.value.trim() ? '' : 'お名前を入れてください');
  const checkEmail = () => { const v = qfEmail.value.trim(); return setErr(qfEmail, 'qfEmailErr', !v ? 'メールアドレスを入れてください' : EMAIL.test(v) ? '' : 'メールアドレスの形を確かめてください（例：example@mail.com）'); };
  const checkKind = () => setErr(qfKind, 'qfKindErr', kindVal() ? '' : 'ご相談の種類を選んでください');
  const checkMsg = () => setErr(qfMsg, 'qfMsgErr', qfMsg.value.trim() ? '' : 'ご相談内容を書いてください');
  // 一度まちがいを出した欄は、直したらすぐ消す
  [[qfName, checkName], [qfEmail, checkEmail], [qfMsg, checkMsg]].forEach(([el, fn]) => el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) fn(); }));
  $$('input[name="kind"]', qf).forEach((r) => { r.addEventListener('change', () => { Sound.play('cursor', 0.25); if (qfKind.hasAttribute('aria-invalid')) checkKind(); }); });
  let qfBusy = false;
  qf.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!qfReady || qfBusy) return;
    const oks = [checkName(), checkEmail(), checkKind(), checkMsg()];
    if (oks.includes(false)) {
      const first = [qfName, qfEmail, $('input[name="kind"]', qf), qfMsg][oks.indexOf(false)];
      first.focus();
      qfNote.textContent = '直してほしい欄があります';
      return;
    }
    qfBusy = true; qfSend.disabled = true; qfNote.textContent = '送っています…';
    const data = new URLSearchParams();
    data.append(GFORM.name, qfName.value.trim());
    data.append(GFORM.email, qfEmail.value.trim());
    data.append(GFORM.kind, kindVal());
    data.append(GFORM.msg, qfMsg.value.trim());
    try {
      // Google フォームは返事を読めない（no-cors）。届いたかは分からないので、通信の例外がなければ送れた扱いにする
      await fetch(GFORM.action, { method: 'POST', mode: 'no-cors', body: data });
      qf.hidden = true; qfDone.hidden = false; qfNote.textContent = '';
      Sound.play('save', 0.5);
      const r = qfDone.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 30, 50, 7);
      learn('ご相談を送った');
      qfDone.focus({ preventScroll: true });
      qfDone.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
    } catch (err) {
      qfNote.textContent = 'うまく送れませんでした。通信を確かめて、もう一度送ってください。';
      qfSend.disabled = false;
    } finally { qfBusy = false; }
  });
  // 「この内容で相談する」：種類を選んだ状態でフォームへ
  $$('[data-kind]').forEach((a) => a.addEventListener('click', () => {
    const r = $$('input[name="kind"]', qf).find((x) => x.value === a.dataset.kind);
    if (r) { r.checked = true; if (qfKind.hasAttribute('aria-invalid')) checkKind(); }
    Sound.play('confirm', 0.4);
  }));
  /* はい／まだ ちょっと… */
  let saidYes = false;
  const choiceQ = $('#choiceQ');
  const typeInto = async (el, text) => { el.textContent = ''; if (RM) { el.textContent = text; return; } for (const ch of text) { el.textContent += ch; await wait(34); } };
  $$('[data-choice]').forEach((b) => b.addEventListener('click', () => {
    Sound.play('confirm', 0.5);
    const tc = $('#choiceTorch'); tc.src = `assets/crew/torch_${b.dataset.choice === 'yes' ? 'wave' : 'stand'}.webp`; if (!RM) tc.animate([{ transform: 'none' }, { transform: 'translateY(-14px) rotate(-3deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
    if (b.dataset.choice === 'yes') {
      typeInto(choiceQ, qf.hidden ? 'ありがとうございます。返信を お待ちください。' : 'いいね！ 上のフォームに書いて、送ってください。');
      if (!saidYes) { saidYes = true; learn('つぎの一歩'); gain(200); }
      if (!qf.hidden) setTimeout(() => {
        const t = [qfName, qfEmail, qfMsg].find((x) => !x.value.trim()) || qfSend;
        t.focus({ preventScroll: true }); t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
      }, RM ? 0 : 900);
    } else typeInto(choiceQ, 'だいじょうぶ。準備ができたら、いつでも ここで待っています。');
  }));
})();
