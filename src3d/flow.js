// ご相談から形になるまで：段を上がる6つの台。灯りが道を進み、着いた台で AI社員と物が立ち上がる（p は 0〜1）
import { T, C, stage, phone, laptop, paper, envelope, bubble, check, sticky, lantern, person, shade, slab, mesh, clay, group, tube, img, flame, glow, draw, mix, seg, smooth, back, clamp, v3, spring, JP } from './kit.js';
import { road, link } from './lines.js';

export function flow(el, { still }) {
  let P = 0, end = still ? 1 : 0, S = null; const sk = spring(0, 0.5, 2.4), sa = spring(end, 0.6, 1.2); const redraw = () => still && S && S.draw();
  const crew = (n, h = 1.55) => person(`assets/crew/${n}.webp`, h, redraw), shot = (id) => img(`assets/works/${id}.webp`, redraw);
  const put = (o, x, y, z, s = 1, ry = 0, rz = 0, rx = 0) => { const g = new T.Group(); g.add(o); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.set(rx, ry, rz); g.userData.s = s; g.userData.look = o.userData.look; return g; };
  const msg = draw(420, 860, (c, w, h) => { c.fillStyle = '#EEF5F1'; c.fillRect(0, 0, w, h); const b = (x, y, W, H, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, W, H, 30); c.fill(); }; b(30, 130, 250, 90, '#fff'); b(150, 250, 240, 90, C.green); b(30, 370, 300, 130, '#fff'); b(110, 530, 280, 90, C.green); b(30, 750, 360, 74, '#fff'); c.fillStyle = '#fff'; c.font = `700 34px ${JP}`; c.fillText('相談したい', 184, 308); c.fillText('お願いします', 146, 588); c.fillStyle = C.ink; c.fillText('こんにちは', 62, 188); c.fillText('どんなことで', 62, 426); c.fillText('お困りですか？', 62, 474); });
  const ph5 = phone(null); ph5.userData.screen.material.map = shot('GAhDiNzHS98'); ph5.userData.screen.material.color.set('#fff'); ph5.userData.screen.material.map.repeat.set(0.86, 1); ph5.userData.screen.material.map.offset.set(0.07, 0);
  const fork = (() => { const g = new T.Group(), j = v3(0, 0.5, 0), up = v3(0, 1, 0), o = { color: C.akari, glow: '#FFB765', lit: 0.05, flow: 0.7, gap: 1.4, speed: 0.8, rough: 0.45 }; const rs = [road(new T.LineCurve3(v3(0, 0, 0), j), { ...o, r: 0.062, cap: [0, 0], profile: [[0, 1.5], [0.4, 1], [1, 0.8]] }), ...[[-0.72, 1.35], [0, 1.6], [0.72, 1.35]].map(([x, y]) => road(link(j, up, v3(x, y, 0), up, 0.42), { ...o, r: 0.05, cap: [0, 1], phase: 0.5, profile: [[0, 1], [1, 0.62]] }))]; g.add(...rs.map((r) => r.object)); g.userData.tick = (t) => rs.forEach((r) => r.tick(t)); return g; })();
  const loopA = (() => { const g = new T.Group(), m = clay(C.akari, 0.45), a = mesh(new T.TorusGeometry(0.92, 0.05, 14, 80, Math.PI * 1.72), m); a.rotation.x = Math.PI / 2; g.add(a); const c = mesh(new T.ConeGeometry(0.15, 0.3, 24), m); const e = Math.PI * 1.72; c.position.set(Math.cos(e) * 0.92, 0, Math.sin(e) * 0.92); c.rotation.set(Math.PI / 2, 0, -Math.PI / 2 + 0.0); c.lookAt(c.position.x - Math.sin(e), 0, c.position.z + Math.cos(e)); c.rotateX(Math.PI / 2); g.add(c); return g; })();
  const ST = [
    [put(phone(msg), -0.42, 1.05, -0.1, 0.92, 0.25, 0.04), put(envelope(), 0.42, 1.62, -0.35, 0.62, -0.25, -0.12), put(crew('fact-checker'), 0.56, 0, 0.42, 1)],
    [put(bubble(C.green), -0.4, 1.95, -0.3, 0.9, 0.2, 0.04), put(bubble('#fff', C.akari, -1), 0.42, 1.5, -0.42, 0.72, -0.15, -0.03), put(crew('researcher'), -0.5, 0, 0.3, 1), put(paper('text', { accent: C.akari }), 0.52, 0.62, 0.25, 0.66, -0.3, -0.08, -0.12)],
    [put(fork, 0, 0, -0.3, 1), put(sticky('#A9D5C1', 'A'), -0.72, 1.62, -0.3, 0.7, 0.1, 0.05), put(sticky('#FFD98A', 'B'), 0, 1.92, -0.3, 0.7), put(sticky('#F3C3AC', 'C'), 0.72, 1.62, -0.3, 0.7, -0.1, -0.05), put(crew('storyboard', 1.45), -0.55, 0, 0.42, 1), put(crew('scriptwriter', 1.45), 0.58, 0, 0.42, 1)],
    [put(paper('plan', { w: 1.2, h: 1.56 }), -0.3, 1.05, -0.2, 1.08, 0.22, 0, -0.06), put(check(0.36), 0.34, 1.72, 0.12, 0.95, 0.1), put(crew('producer'), 0.66, 0, 0.42, 1)],
    [put(laptop(shot('PL4149DOAkM_s'), 1.95), -0.1, 0.08, -0.34, 0.56, 0.16), put(ph5, 0.86, 0.72, 0.0, 0.62, -0.35, 0, -0.06), put(crew('editor', 1.3), -0.86, 0, 0.5, 1), put(crew('graphic-designer', 1.3), 0.02, 0, 0.78, 1), put(crew('vfx-artist', 1.3), 0.86, 0, 0.66, 1)],
    [put(lantern(), 0, 0.02, -0.2, 0.98), put(loopA, 0, 0.12, -0.1, 1.06), put(crew('qc', 1.4), -0.74, 0, 0.42, 1), put(crew('torch_wave', 1.0), 0.72, 0, 0.5, 1)],
  ];
  const X = 3.5, sts = ST.map((objs, i) => {
    const h = 0.35 + i * 0.42, g = new T.Group(), top = clay('#fff', 0.7), side = clay(C.greenL, 0.75);
    const col = mesh(new T.CylinderGeometry(1.34, 1.34, h, 72), side, 0, h / 2, 0), cap = mesh(new T.LatheGeometry([[0, 0.1], [1.32, 0.1], [1.4, 0.075], [1.42, 0.03], [1.42, -0.03], [1.38, -0.06], [0, -0.06]].map(([x, y]) => new T.Vector2(x, y)).reverse(), 80), top, 0, h, 0);
    const ring = mesh(new T.TorusGeometry(1.425, 0.022, 10, 100), new T.MeshStandardMaterial({ color: C.kasumi, roughness: 0.6 }), 0, h + 0.0, 0); ring.rotation.x = Math.PI / 2;
    const no = mesh(new T.PlaneGeometry(0.9, 0.45), new T.MeshBasicMaterial({ map: draw(256, 128, (c, w, H) => { c.fillStyle = '#fff'; c.font = `italic 800 104px Figtree,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0' + (i + 1), w / 2, H * 0.54); }), transparent: true, toneMapped: false, depthWrite: false }), 0, h * 0.5, 1.36); no.visible = i > 0 && !matchMedia('(max-width:1000px)').matches; no.userData.noShadow = true;
    g.add(col, cap, ring, no); const up = new T.Group(); up.position.y = h + 0.1; up.add(...objs); g.add(up);
    g.position.set((i - 2.5) * X, 0, [0.5, -0.75, 0.55, -0.75, 0.55, -0.6][i]); shade(g); return { g, objs, h, side, ring: ring.material, no: no.material, up, on: -1 };
  });
  const world = new T.Group(); world.add(...sts.map((s) => s.g));
  const gnd = mesh(new T.PlaneGeometry(60, 30), new T.ShadowMaterial({ color: '#24463a', opacity: 0.17 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; world.add(gnd);
  // 台と台をつなぐ道（白い下地の上を、灯りの色が伸びる）
  const top = (i, dx = 0) => { const s = sts[i]; return v3(s.g.position.x + dx, s.h + 0.15, s.g.position.z + 0.98); };
  const pts = []; sts.forEach((_, i) => { pts.push(top(i, -0.95), top(i, 0)); if (i < 5) pts.push(top(i, 0.95)); }); const path = new T.CatmullRomCurve3(pts, false, 'centripetal');
  const UP = v3(0, 1, 0), wave = (u) => 1 + Math.sin(u * Math.PI * 12 - 1.2) * 0.12;
  const pale = road(path, { r: 0.15, flat: 0.3, up: UP, profile: wave, color: '#E3EDE8', edge: '#B9D0C5', edgeW: 0.2, lit: 0, flow: 0, head: 0, rough: 0.75, cap: [1.4, 1.4] });
  const hot = road(path, { r: 0.112, flat: 0.62, up: UP, profile: wave, color: C.akari, color2: '#D9683F', edge: '#8E3517', edgeW: 0.16, glow: '#FFB765', lit: 0.05, flow: 0.95, gap: 2.6, speed: 1.0, tail: 4, head: 1.8, rough: 0.42, cap: [1.4, 1.4] });
  hot.object.position.y = 0.028; world.add(pale.object, hot.object);
  const ball = group(flame(0.52), glow(1.7, 0.75, false)); ball.children[1].position.y = 0.2; world.add(ball);
  const sun = new T.DirectionalLight('#fff3df', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 });
  const fill = new T.DirectionalLight('#cfeee0', 0.7); fill.position.set(6, 4, 8);
  const cA = new T.Color(C.greenL), cB = new T.Color(C.green), cW = new T.Color('#fff'), rA = new T.Color(C.kasumi), rB = new T.Color(C.akari), at = v3(), eye = v3();
  let tick = 0;
  S = stage(el, {
    fov: 24, env: 0.7, still, shadow: true,
    frame(s, t, dt) {
      s.renderer.shadowMap.autoUpdate = still || Math.abs(sk.v - P) > 0.004 || tick++ % 4 === 0; // 止まっている間、影は4コマに1回
      const wide = s.w / s.h > 1.05, all = !wide ? 0 : still ? 1 : sa.to(end, dt);
      const k = still ? 5 : sk.to(P, dt), u = clamp((k * 3 + 1) / (pts.length - 1)), q = path.getUtoTmapping ? u : u;
      const bp = path.getPoint(q); ball.position.copy(bp); ball.position.y += 0.06; ball.children[0].userData.tick(t);
      hot.grow(lenAt(q)); hot.tick(t); fork.userData.tick(t);
      sts.forEach((o, i) => {
        const on = still ? 1 : smooth(clamp((k - i) * 2.6 + 1)); const e = still ? 1 : clamp((k - i) * 1.9 + 1.05);
        o.objs.forEach((g, n) => { const b = back(clamp(e * 1.7 - n * 0.13)); g.scale.setScalar(Math.max(0.001, g.userData.s * b)); g.visible = b > 0.01; if (g.userData.look) g.children[0].userData.look(s.camera); else g.children[0].position.y = Math.sin(t * 1.3 + n * 1.7 + i) * 0.025; });
        if (Math.abs(on - o.on) > 0.004) { o.on = on; o.side.color.copy(cA).lerp(cB, on); o.ring.color.copy(rA).lerp(rB, on); o.no.color.copy(cB).lerp(cW, on * 0.85); }
      });
      view.getPoint(clamp(k / 5), at); const dist = (wide ? 10.6 : clamp(12.2 / Math.max(0.6, s.w / s.h) * 0.92, 11, 18)), sway = Math.sin(t * 0.3) * 0.18;
      eye.set(at.x + 1.7 + sway, at.y + 2.5, at.z + dist);
      const full = v3(0, 2.0, 0), fd = wide ? Math.max(26, 53 / (s.w / s.h)) : 24 / (s.w / s.h) * 1.95; at.lerp(full, all); eye.lerp(v3(1.5, 7.5, fd), all);
      s.camera.position.copy(eye); s.camera.lookAt(at);
      const ox = wide ? mix(-0.2, 0, all) : 0, oy = wide ? mix(0, -0.03, all) : 0.17; s.camera.setViewOffset(s.w, s.h, ox * s.w, oy * s.h, s.w, s.h);
      const c = still || all > 0.01 ? mix(at.x, 0, all) : at.x; sun.position.set(c - 5, 13, 8); sun.target.position.set(c, 0, 0); const w = mix(7, 12.5, all); if (Math.abs(sun.shadow.camera.right - w) > 0.05) { Object.assign(sun.shadow.camera, { left: -w, right: w }); sun.shadow.camera.updateProjectionMatrix(); }
    },
  });
  const view = new T.CatmullRomCurve3(sts.map((o) => v3(o.g.position.x, o.h + 0.98, o.g.position.z * 0.45)), false, 'catmullrom', 0.5); // カメラの見る先は、角のない1本の線で
  function lenAt(q) { return q; }
  // tube は長さで等分されるので、道の点の番号ではなく長さの割合で伸ばす
  const LN = 400, lens = path.getLengths(LN), tot = lens[LN]; lenAt = (q) => { const x = q * LN, i = Math.floor(x); return (i >= LN ? tot : mix(lens[i], lens[i + 1], x - i)) / tot; };
  S.scene.add(world, sun, sun.target, fill); S.setProgress = (p) => { const i = Math.min(5, Math.floor(p / 0.155)); P = i + (i < 5 ? smooth(clamp(p / 0.155 - i)) * 0.08 : 0); end = p > 0.945 ? 1 : 0; };
  S.size(); return S;
}
