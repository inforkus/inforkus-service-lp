/* manga.html：コマが画面に入ったら1回だけ「ドン」と入れる（スクロールの処理は持たない） */
(() => {
  const sec = document.getElementById('flow');
  if (!sec) return;
  const ks = [...sec.querySelectorAll('[data-k]')];
  if (!('IntersectionObserver' in window)) { ks.forEach((k) => k.classList.add('is-in')); return; }
  // 手前で絵を読み、開いておく（コマが入る瞬間に絵が遅れて出ないように）
  const near = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    e.target.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); });
  }), { rootMargin: '1200px 0px' });
  ks.forEach((k) => near.observe(k));
  if (document.documentElement.classList.contains('rm')) { ks.forEach((k) => k.classList.add('is-in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target); e.target.classList.add('is-in');
  }), { rootMargin: '0px 0px -14% 0px', threshold: 0.12 });
  ks.forEach((k) => io.observe(k));
})();
