// 最初の画面：スマホ（いまの見本の動画）とノートPC（チャンネルの数字）が浮かぶ
import { T, C, stage, phone, laptop, paper, camera, flat, img, draw, mix, back, clamp, EN, JP } from './kit.js';

export function channelScreen(d) {
  return draw(1280, 804, (c, W, H) => {
    c.fillStyle = '#FBFAF7'; c.fillRect(0, 0, W, H);
    c.fillStyle = C.green; c.fillRect(0, 0, 210, H);
    ['#8FD0B4', 'rgba(255,255,255,.5)', 'rgba(255,255,255,.5)', 'rgba(255,255,255,.5)'].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.roundRect(38, 150 + i * 62, [128, 104, 118, 86][i], 18, 9); c.fill(); });
    c.fillStyle = '#fff'; c.font = `italic 800 34px ${EN}`; c.fillText('inforkus', 36, 82);
    const num = (n) => Number(n).toLocaleString('ja-JP');
    [['登録者', d && num(d.subs)], ['総再生', d && num(d.views)]].forEach(([k, v], i) => {
      const x = 254 + i * 500; c.fillStyle = '#fff'; c.strokeStyle = '#DDD9D2'; c.lineWidth = 3; c.beginPath(); c.roundRect(x, 44, 474, 190, 22); c.fill(); c.stroke();
      c.fillStyle = '#57524B'; c.font = `700 30px ${JP}`; c.fillText(k, x + 32, 98); c.fillStyle = C.ink; c.font = `800 84px ${EN}`; c.fillText(v || '—', x + 30, 196);
    });
    c.fillStyle = '#57524B'; c.font = `700 30px ${JP}`; c.fillText('日ごとの再生', 256, 304);
    const days = d ? d.days.slice(-45).map((r) => r[1]) : []; const mx = Math.max(1, ...days), bw = 974 / Math.max(1, days.length);
    days.forEach((v, i) => { const h = v / mx * 390; c.fillStyle = i === days.length - 1 ? C.akari : '#6FA691'; c.beginPath(); c.roundRect(254 + i * bw, 752 - h, bw - 5, h, [6, 6, 0, 0]); c.fill(); });
    c.fillStyle = '#A7A196'; c.fillRect(254, 752, 974, 3);
  });
}

export function hero(el, { frame: frameEl, video, data, still }) {
  let mx = 0, my = 0, tx = 0, ty = 0, t0 = null, upp = 0.004, S = null;
  const root = new T.Group(), ph = phone(null), lp = laptop(channelScreen(null), 1.9);
  // 動画の面：いま流れている video をそのまま映す
  const vt = new Map(), scr = new T.Mesh(new T.PlaneGeometry(0.915, 0.915 * 16 / 9), flat(img('assets/works/MeTJfGFATDo.webp', () => still && S && S.draw()))); scr.position.set(0, 0, 0.0665); ph.add(scr);
  const useVideo = () => { const v = video(); if (!v || v.readyState < 2) return; if (!vt.has(v)) { const t = new T.VideoTexture(v); t.colorSpace = T.SRGBColorSpace; vt.set(v, t); for (const k of vt.keys()) if (k !== v && !k.isConnected) { vt.get(k).dispose(); vt.delete(k); } } if (scr.material.map !== vt.get(v)) { scr.material.map = vt.get(v); scr.material.needsUpdate = true; scr.visible = true; } };
  const doc = paper('chart', { accent: C.akari }), cam = camera();
  root.add(ph, lp, doc, cam);
  // [物, x, y, z, 回転x, y, z, 大きさ, 揺れの位相, 出る順]
  const FL = [[lp, 0.6, 0.3, -1.5, 0.2, -0.5, 0.03, 0.56, 0, 0.1], [doc, -1.13, 0.78, -0.9, 0.05, 0.5, 0.14, 0.4, 1.7, 0.25], [cam, -0.72, 1.12, -1.5, 0.2, 0.55, -0.1, 0.4, 3.1, 0.35]];
  const key = new T.DirectionalLight('#fff4e6', 2.1); key.position.set(-3, 5, 6); const rim = new T.DirectionalLight('#bfe5d6', 1.3); rim.position.set(5, 2, -3);
  if (data) data.then((d) => { lp.userData.screen.material.map = channelScreen(d); S.wake(); }).catch(() => {});
  S = stage(el, {
    fov: 24, still,
    layout(s) {
      const a = frameEl.getBoundingClientRect(), b = el.getBoundingClientRect(); if (!frameEl.offsetHeight) return;
      upp = 2.12 / frameEl.offsetHeight;
      s.camera.position.z = s.h * upp / 2 / Math.tan(12 * Math.PI / 180); s.camera.position.y = 0;
      root.position.set((a.left + a.width / 2 - b.left - b.width / 2) * upp, -(a.top + a.height / 2 - b.top - b.height / 2) * upp, 0);
      s.fit = clamp(s.w * upp / 3.1, 0.6, 1.12);
    },
    frame(s, t, dt) {
      if (t0 === null) t0 = t; const e = still ? 9 : t - t0; if (!still) useVideo();
      tx += (mx - tx) * 0.07; ty += (my - ty) * 0.07;
      const k = back(clamp(e / 1.1)), f = s.fit || 1;
      ph.rotation.set(ty * 0.16 + Math.sin(t * 0.9) * 0.02, mix(-1.5, -0.2, k) + tx * 0.42 + Math.sin(t * 0.7) * 0.05, Math.sin(t * 0.6) * 0.012); ph.position.y = Math.sin(t * 1.1) * 0.022;
      FL.forEach(([o, x, y, z, rx, ry, rz, sc, w, d]) => { const q = back(clamp((e - d) / 1.2)); o.scale.setScalar(Math.max(0.001, sc * q * (o === lp ? 1 : Math.min(1, f)))); o.position.set(x * f + tx * -0.12 * z, y + Math.sin(t * 0.9 + w) * 0.045 - (1 - q) * 0.6, z); o.rotation.set(rx + ty * 0.12 + Math.sin(t * 0.7 + w) * 0.03, ry + tx * 0.3, rz + Math.sin(t * 0.8 + w) * 0.03); });
    },
  });
  S.scene.add(root, key, rim);
  if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  S.size(); return S;
}
