/* origin の節の動き：彫刻（origin3d.js）を節が近づいたら読み、角度が合ったら言葉と光で知らせる */
(() => {
  const sec = document.getElementById('origin'); if (!sec) return;
  const stage = sec.querySelector('#originStage'); if (!stage) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const btns = [...sec.querySelectorAll('.origin-btn')], facts = [...sec.querySelectorAll('.origin-fact')];
  const got = new Set(); let api = null, loading = false, want = null;
  sec.classList.add('origin-js');

  const onLock = (n, byUser) => {
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.to === n)));
    facts.forEach(f => f.classList.toggle('is-on', f.dataset.k === n));
    if (byUser) {
      window.INF?.play?.('confirm', n === 'focus' ? 0.6 : 0.4);
      if (!got.has(n)) { got.add(n); window.INF?.gain?.(20); }
    }
  };
  const unlock = () => { btns.forEach(b => b.setAttribute('aria-pressed', 'false')); }; // 説明は、次の言葉に合うまで前の物を残す
  facts.forEach(f => f.classList.toggle('is-on', f.dataset.k === 'info'));
  new MutationObserver(() => { if (!stage.dataset.lock) unlock(); }).observe(stage, { attributes: true, attributeFilter: ['data-lock'] });

  // 指を離して止まっている間だけ進む（動いている間は、重い用意をしない）
  const still = () => new Promise(ok => { let y = scrollY, n = 0; const f = () => { n = scrollY === y ? n + 1 : 0; y = scrollY; if (n > 2) ok(); else setTimeout(f, 90); }; setTimeout(f, 90); });
  const load = async () => {
    if (api || loading) return; loading = true; await still();
    const s = document.createElement('script'); s.src = 'assets/sec/origin3d.js?v=015'; s.async = true;
    s.onload = async () => {
      await still();
      try { api = window.Origin3D && window.Origin3D.mount(stage, { reduced: RM, still, onLock, onGrab: () => sec.classList.add('is-used') }); } catch (e) { api = null; }
      if (api) { sec.__origin = api; if (want) { api.go(want); want = null; } }
    };
    document.head.appendChild(s);
  };
  btns.forEach(b => b.addEventListener('click', () => { sec.classList.add('is-used'); if (api) api.go(b.dataset.to); else { want = b.dataset.to; load(); } }));

  if (!('IntersectionObserver' in window)) { load(); sec.querySelectorAll('.origin-name,.origin-facts,.origin-end').forEach(e => e.classList.add('is-in')); return; }
  const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); load(); } }, { rootMargin: '900px 0px' });
  near.observe(sec);
  // ふつうは、最初の画面を読んでいる間に用意を済ませておく
  addEventListener('load', () => setTimeout(load, 3800));
  const once = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); once.unobserve(e.target); } }), { threshold: 0.3 });
  sec.querySelectorAll('.origin-name,.origin-facts,.origin-end').forEach(e => once.observe(e));
})();
