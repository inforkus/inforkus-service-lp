// 名前の由来：焦点を合わせる → 分かれて広がる → 核が見つかる → ひとつの名前に（p は 0〜1）
import { T, C, stage, phone, laptop, paper, envelope, bubble, camera, sticky, lens, lantern, flame, glow, img, mix, seg, smooth, back, clamp, v3, spring } from './kit.js';
import { fork } from './lines.js';

const base = (g) => { const l = []; g.traverse((o) => { if (o.isMesh && o.material.color && !l.some((m) => m.m === o.material)) l.push({ m: o.material, c: o.material.color.clone() }); }); return l; };
export function origin(el, { still }) {
  // スクロールは「どの場面か」を選ぶだけ。場面から場面へは、時間をかけてばねで動く
  const KEEP = [[0.02, 0.2], [0.37, 0.47], [0.65, 0.73], [0.92, 0.97]], goal = (p) => { const i = Math.min(3, Math.floor(p * 4)); return mix(KEEP[i][0], KEEP[i][1], smooth(clamp((p * 4 - i) * 1.8))); };
  let P = still ? 0.95 : goal(0); const sp = spring(P, 0.42, 0.34);
  const shot = (id) => img(`assets/works/${id}.webp`);
  const lp = laptop(shot('opD3x_tUV-o_s'), 1.95), ph = phone(null), cover = (f, a) => { const m = f.material.map; if (m) { m.repeat.set(a, 1); m.offset.set((1 - a) / 2, 0); } };
  ph.userData.screen.material.map = shot('2hk96ZrpbGI'); ph.userData.screen.material.color.set('#fff'); cover(ph.userData.screen, 0.86);
  // [物, 置き場, 向き, 大きさ, つなぐ道の分かれ目(-1:左 1:右 0:なし)]
  const L = [
    [lp, [2.75, 1.05, -1.2], [0.3, -0.5, 0.04], 0.62, 1], [ph, [2.35, -1.25, 0.5], [-0.1, -0.45, -0.16], 0.72, 1], [paper('chart'), [-2.0, 1.45, -0.6], [0.05, 0.4, 0.14], 0.86, -1],
    [envelope(), [-2.15, -0.95, 0.2], [0.05, 0.5, -0.12], 0.82, -1], [bubble(C.green), [0.35, 2.05, -1.0], [0, -0.1, 0.06], 0.8, 1], [camera(), [-0.55, -1.95, 0.1], [0.25, 0.35, -0.06], 0.7, -1],
    [paper('text', { accent: C.akari }), [4.3, -0.4, -2.2], [0.1, -0.6, -0.1], 0.95, 1], [paper('table'), [-3.1, 0.35, -2.0], [0, 0.6, -0.1], 1.0, -1],
    [sticky('#A9D5C1'), [-1.35, 2.45, -2.0], [0.2, 0.3, 0.3], 0.62, 0], [sticky('#F3C3AC'), [1.35, -2.35, -1.6], [-0.2, -0.3, -0.3], 0.6, 0], [paper('plan'), [4.4, 2.5, -4.2], [0.1, -0.4, 0.2], 1.0, 0],
    [envelope('#E4EEE9'), [-3.6, 2.9, -4.0], [0.1, 0.5, 0.2], 0.9, 0], [bubble(C.akariB, C.ink, -1), [-2.6, -2.8, -3.0], [0, 0.3, -0.1], 0.8, 0], [paper('text'), [3.4, -2.9, -3.4], [0, -0.3, 0.2], 1.0, 0],
  ];
  const world = new T.Group(), items = L.map(([o, pos, rot, sc, br], i) => { const g = new T.Group(); g.add(o); world.add(g); return { g, o, br, sc, home: v3(...pos), rot, mats: base(o), w: i * 1.37, a: i / L.length * Math.PI * 2, lit: 0 }; });
  const tgt = sticky('#FFE3A8', ''), tm = base(tgt), tf = flame(0.5), tg = glow(2.6, 1); tf.position.set(0, -0.12, 0.12); tg.position.z = -0.1; tgt.add(tf, tg); world.add(tgt);
  const ln = lens(); world.add(ln);
  const core = lantern(); world.add(core);
  const halo = new T.Mesh(new T.TorusGeometry(2.35, 0.012, 8, 160), new T.MeshBasicMaterial({ color: C.akariB, transparent: true, opacity: 0, toneMapped: false })); halo.rotation.x = Math.PI / 2 - 0.32; world.add(halo);
  // 道：左右の分かれ目を通って、それぞれの物へ
  const J = { 1: v3(1.05, 0.12, 0.05), '-1': v3(-1.05, -0.08, 0.05) };
  const forks = [1, -1].map((d) => {
    const own = items.filter((i) => i.br === d), j = J[d], trunk = new T.CatmullRomCurve3([v3(d * 0.2, 0, -0.05), v3(d * 0.6, j.y * 0.35, 0), j], false, 'centripetal');
    const f = fork(trunk, own.map((i) => { const e = i.home.clone().multiplyScalar(0.92); return { to: e, into: e.clone().sub(j).multiply(v3(1, 0.55, 1)), pull: 0.42, profile: [[0, 1], [0.35, 0.72], [1, 0.5]] }; }),
      { r: 0.068, color: '#D98A45', glow: '#FFC98A', lit: 0.16, flow: 1.5, gap: 1.7, speed: 1.0, tail: 3, head: 2.4, rough: 0.42, cap: [1.2, 2], shadow: false });
    world.add(f.object); f.own = own; own.forEach((i, n) => { i.fork = f; i.at = f.main.length + f.arms[n].length; }); return f;
  }), reachMax = Math.max(...forks.map((f) => f.length));
  // 塵：奥行きを出す小さな光
  const N = 150, pos = new Float32Array(N * 3); let s1 = 7; const rnd = () => ((s1 = (s1 * 16807) % 2147483647) / 2147483647); for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 16; pos[i * 3 + 1] = (rnd() - 0.5) * 9; pos[i * 3 + 2] = -7 + rnd() * 11; }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(pos, 3)); const dust = new T.Points(dg, new T.PointsMaterial({ color: '#FFD9A0', size: 0.028, transparent: true, opacity: 0.5, depthWrite: false })); world.add(dust);
  const warm = new T.PointLight('#FFB266', 0, 14, 1.6), key = new T.DirectionalLight('#fff3e2', 1.5); key.position.set(-4, 6, 7); warm.position.set(0, 0.2, 1.1); world.add(warm);
  const S = stage(el, {
    fov: 32, env: 0.55, still,
    frame(s, t, dt) {
      const p = still ? P : sp.to(P, dt);
      const A = smooth(seg(p, 0.02, 0.17)), B = seg(p, 0.27, 0.47), K = smooth(seg(p, 0.5, 0.68)), D = smooth(seg(p, 0.76, 0.88)), pass = smooth(seg(p, 0.2, 0.33));
      const wide = s.w / s.h > 1.05, ox = wide ? mix(-0.17, 0, D) : 0, oy = wide ? mix(0, 0.165, D) : mix(0.17, 0.17, D);
      s.camera.setViewOffset(s.w, s.h, ox * s.w, oy * s.h, s.w, s.h);
      const far = wide ? 1 : clamp(1.5 - (s.w / s.h - 0.45) * 0.6, 1.1, 1.55);
      s.camera.position.set(Math.sin(t * 0.22) * 0.22, 0.25 + Math.sin(t * 0.17) * 0.12, (mix(mix(11.5, 7.6, A), 10.4, smooth(seg(p, 0.27, 0.42))) + D * 2.6) * far); s.camera.lookAt(0, 0, 0);
      const s1n = smooth(B * 1.12 > 1 ? 1 : B * 1.12) * (reachMax + 0.4), back0 = smooth(seg(p, 0.5, 0.6)); // 灯りが進んだ道のり・道が畳まれる割合
      items.forEach((it, i) => {
        const h = it.home, k = smooth(clamp(K * 1.35 - i * 0.025)), a = it.a + t * 0.16 + K * 2.4, r = 2.35;
        const ex = Math.cos(a) * r, ez = Math.sin(a) * r, ey = -Math.sin(a) * 0.32 * r * 1.0;
        it.g.position.set(mix(h.x, ex, k), mix(h.y + Math.sin(t * 0.6 + it.w) * 0.09 * (1 - B), ey * 0.95 + 0.0, k), mix(h.z, ez, k));
        it.g.scale.setScalar(it.sc * mix(1, 0.36, k)); it.g.rotation.set(it.rot[0] + Math.sin(t * 0.5 + it.w) * 0.06, mix(it.rot[1], 0, k) + Math.sin(t * 0.43 + it.w) * 0.08, it.rot[2] + Math.sin(t * 0.37 + it.w) * 0.05);
        const reach = it.fork ? smooth(clamp((s1n - it.at) / 0.5 + 0.7)) : 0, lit = Math.max(mix(0.42, 0.13, A), reach, k);
        if (Math.abs(lit - it.lit) > 0.002) { it.lit = lit; it.mats.forEach(({ m, c }) => { m.color.copy(c).multiplyScalar(lit); if ('envMapIntensity' in m) m.envMapIntensity = lit; }); }
      });
      forks.forEach((f) => { f.grow(clamp(s1n / f.length) * (1 - back0)); f.tick(t); f.object.visible = back0 < 0.995; });
      // 的の1枚
      const tl = Math.max(0.45, A); tm.forEach(({ m, c }) => m.color.copy(c).multiplyScalar(tl)); const gone = 1 - smooth(seg(p, 0.55, 0.66)); tgt.scale.setScalar(Math.max(0.001, mix(0.9, 1.16, A) * gone)); tgt.visible = gone > 0.01; tgt.rotation.set(0, Math.sin(t * 0.5) * 0.08, mix(-0.16, 0, A) + Math.sin(t * 0.6) * 0.02);
      tf.scale.setScalar(Math.max(0.001, back(seg(A, 0.55, 1)))); tf.children.forEach((c) => (c.visible = A > 0.5)); tg.material.opacity = 0.75 * smooth(seg(A, 0.5, 1)); tf.rotation.z = Math.sin(t * 3) * 0.05;
      // レンズ：右の手前から入り、的に合い、画面のこちらへ抜ける
      ln.visible = p < 0.36; ln.position.set(mix(3.4, 0, A), mix(-1.3, 0, A), mix(3.0, 1.0, A) + pass * 10); ln.rotation.set(mix(0.25, 0, A), mix(-0.9, 0, A) + Math.sin(t * 0.6) * 0.05 * (1 - pass), 0); ln.scale.setScalar(mix(0.92, 0.98, A)); ln.userData.ring.rotation.z = A * -2.6 + Math.sin(A * Math.PI * 2.5) * 0.25;
      // 核
      const cs = back(seg(p, 0.55, 0.7)); core.visible = cs > 0.01; core.scale.setScalar(Math.max(0.001, cs * mix(1.28, 1.2, D))); core.position.y = -1.0; core.rotation.y = t * 0.25; core.userData.flame.userData.tick(t); core.userData.glow.material.opacity = 0.75 + Math.sin(t * 5) * 0.06; core.userData.glow.scale.setScalar(3.4);
      halo.material.opacity = 0.4 * K; halo.scale.setScalar(mix(0.6, 1, K)); warm.intensity = mix(6 * A, 34, seg(p, 0.55, 0.7)) + Math.sin(t * 8) * 0.8; dust.rotation.y = t * 0.012; dust.material.opacity = 0.25 + 0.4 * K;
    },
  });
  S.scene.add(world, key); S.setProgress = (p) => { if (!still) P = goal(p); };
  T.DefaultLoadingManager.onLoad = ((f) => () => { f && f(); S.wake(); })(T.DefaultLoadingManager.onLoad);
  S.size(); return S;
}
