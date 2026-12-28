// できること：整える・伝える・届けるの3場面（inforkus サイト v013）。
// 均一な輪郭線と平らな塗りをやめ、進め方・名前の由来と同じ光・影・質感の立体で描く。道とつなぐ線は lines.js の road。
// mount(el, 'totonoeru' | 'tsutaeru' | 'todokeru', { still }) → play()・replay()・pause()・setProgress(0〜1)
import { T, C, stage, slab, mesh, clay, group, shade, draw, glow, flame, person, envelope, check, clamp, seg, smooth, back, mix, v3, JP, EN } from './kit.js';
import { road, fork, link } from './lines.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const UP = v3(0, 1, 0), PI = Math.PI, frac = (x) => x - Math.floor(x), TINT = { green: '#A9D5C1', akari: '#F3C3AC', kasumi: '#E6E1D8' };
const small = matchMedia('(max-width:1000px)').matches;
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
/** 紙の面：地の色で塗り、下へ向けてわずかに陰らせる（平らな塗りにしない） */
const sheet = (w, h, bg, fn) => draw(w, h, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); fn(c, W, H); const g = c.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(43,40,37,.07)'); c.fillStyle = g; c.fillRect(6, 6, W - 12, H - 12); });
const lines = (c, W, H, y0, ws, col = '#CFCAC1', x = 0.12, gapY = 0.1, th = 0.034) => ws.forEach((w, i) => box(c, W * x, H * (y0 + i * gapY), W * w, H * th, H * th / 2, col));
const FACE = {
  text: (a) => (c, W, H) => { box(c, W * 0.12, H * 0.1, W * 0.46, H * 0.075, 10, a); lines(c, W, H, 0.27, [0.76, 0.7, 0.76, 0.6, 0.74, 0.42]); },
  chart: (a) => (c, W, H) => { box(c, W * 0.12, H * 0.1, W * 0.4, H * 0.06, 10, '#8C877D'); [0.18, 0.28, 0.24, 0.4, 0.55].forEach((v, i) => box(c, W * (0.13 + i * 0.157), H * (0.84 - v), W * 0.11, H * v, 9, i === 4 ? a : '#B9D4C8')); box(c, W * 0.1, H * 0.86, W * 0.8, H * 0.012, 3, '#8C877D'); },
  table: (a) => (c, W, H) => { box(c, W * 0.1, H * 0.1, W * 0.8, H * 0.13, 10, a); for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) box(c, W * (0.1 + k * 0.275), H * (0.27 + r * 0.125), W * 0.25, H * 0.1, 6, r === 2 && k === 1 ? TINT.akari : '#ECE8E0'); },
  note: () => (c, W, H) => lines(c, W, H, 0.28, [0.6, 0.5, 0.34], 'rgba(43,40,37,.34)', 0.18, 0.18, 0.055),
  who: (a) => (c, W, H) => { c.fillStyle = a; c.beginPath(); c.arc(W * 0.5, H * 0.36, W * 0.17, 0, 7); c.fill(); c.beginPath(); c.roundRect(W * 0.2, H * 0.6, W * 0.6, H * 0.5, W * 0.26); c.fill(); },
  box: (a) => (c, W, H) => { box(c, W * 0.2, H * 0.36, W * 0.6, H * 0.44, W * 0.07, a); box(c, W * 0.15, H * 0.22, W * 0.7, H * 0.17, W * 0.05, '#DD7A55'); box(c, W * 0.44, H * 0.22, W * 0.12, H * 0.58, 0, 'rgba(255,255,255,.55)'); },
  core: (a) => (c, W, H) => { box(c, W * 0.1, H * 0.09, W * 0.8, H * 0.46, W * 0.06, TINT.green); c.fillStyle = a; c.beginPath(); c.arc(W * 0.5, H * 0.32, W * 0.15, 0, 7); c.fill(); box(c, W * 0.1, H * 0.62, W * 0.56, H * 0.075, 10, C.akari); lines(c, W, H, 0.76, [0.8, 0.62], '#CFCAC1', 0.1, 0.09, 0.04); },
  lp: (a) => (c, W, H) => { box(c, 0, 0, W, H * 0.15, 0, '#E9E4DA'); [0, 1, 2].forEach((i) => { c.fillStyle = ['#C9C3B8', '#C9C3B8', '#C9C3B8'][i]; c.beginPath(); c.arc(W * (0.07 + i * 0.065), H * 0.075, W * 0.02, 0, 7); c.fill(); }); box(c, W * 0.3, H * 0.04, W * 0.62, H * 0.07, 20, '#fff'); box(c, W * 0.07, H * 0.23, W * 0.4, H * 0.5, W * 0.04, TINT.green); c.fillStyle = a; c.beginPath(); c.arc(W * 0.27, H * 0.48, W * 0.1, 0, 7); c.fill(); lines(c, W, H, 0.27, [0.4, 0.34, 0.28], '#CFCAC1', 0.53, 0.11, 0.05); box(c, W * 0.53, H * 0.62, W * 0.3, H * 0.12, 30, C.akari); lines(c, W, H, 0.82, [0.86], '#E4DFD6', 0.07, 0.1, 0.05); },
  sns: (a) => (c, W, H) => { c.fillStyle = '#8C877D'; c.beginPath(); c.arc(W * 0.17, H * 0.12, W * 0.07, 0, 7); c.fill(); box(c, W * 0.29, H * 0.09, W * 0.36, H * 0.055, 8, '#CFCAC1'); box(c, W * 0.08, H * 0.22, W * 0.84, H * 0.5, W * 0.05, TINT.green); c.fillStyle = a; c.beginPath(); c.arc(W * 0.5, H * 0.47, W * 0.13, 0, 7); c.fill();
    const x = W * 0.17, y = H * 0.855, r = W * 0.075; c.fillStyle = C.akari; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 2.1, y - r * 0.5, x - r * 0.75, y - r * 1.7, x, y - r * 0.55); c.bezierCurveTo(x + r * 0.75, y - r * 1.7, x + r * 2.1, y - r * 0.5, x, y + r); c.fill(); box(c, W * 0.32, H * 0.83, W * 0.5, H * 0.05, 8, '#CFCAC1'); },
  mini: (a) => (c, W, H) => { box(c, W * 0.14, H * 0.16, W * 0.36, H * 0.14, 8, a); lines(c, W, H, 0.44, [0.7, 0.52], '#CFCAC1', 0.14, 0.2, 0.09); },
};
/** 面に絵のある札。1回の描画で済むよう、横と裏は絵の隅の色を拾う */
function card(tex, w = 1, h = 1.32, { d = 0.05, r = 0.07, rough = 0.82 } = {}) {
  const g = slab(w, h, d, r, Math.min(d * 0.3, 0.014)), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { if (n.getZ(i) > 0.9) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); else uv.setXY(i, 0.006, 0.006); }
  const m = clay('#fff', rough); m.map = tex; return mesh(g, m);
}
const leaf = (kind, a = C.green, bg = C.paper, w = 1, h = 1.32) => card(sheet(256, Math.round(256 * h / w), bg, FACE[kind](a)), w, h);
/** 同じ質感の部品を、色を頂点に持たせて1つの形にまとめる（描画の回数を減らす） */
function fuse(g, rough = 0.6) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), geos = [], keep = [];
  g.traverse((o) => {
    if (!o.isMesh) return; const m = o.material;
    if (!m.isMeshStandardMaterial || m.map || m.transparent || o.isInstancedMesh) { keep.push(o); return; }
    const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const n = q.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) m.color.toArray(c, i * 3); q.setAttribute('color', new T.BufferAttribute(c, 3));
    Object.keys(q.attributes).forEach((k) => { if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); }); q.morphAttributes = {}; geos.push(q);
  });
  const out = new T.Group(); if (geos.length) out.add(mesh(mergeGeometries(geos), new T.MeshStandardMaterial({ vertexColors: true, roughness: rough })));
  keep.forEach((o) => { const m = inv.clone().multiply(o.matrixWorld); out.add(o); m.decompose(o.position, o.quaternion, o.scale); });
  return out;
}
/** 物を置く：向きと大きさを持った入れ物に入れる */
const put = (o, x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0) => { const g = new T.Group(); g.add(o); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.set(rx, ry, rz); return g; };
const pose = (x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => ({ p: v3(x, y, z), q: new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), s });
/** 2つの置き方の間を動かす（途中は少し浮かせる） */
const move = (o, a, b, k, lift = 0.5) => { o.position.lerpVectors(a.p, b.p, k); o.position.y += Math.sin(k * PI) * lift; o.quaternion.slerpQuaternions(a.q, b.q, k); o.scale.setScalar(Math.max(0.0001, mix(a.s, b.s, k))); };
const pop = (o, k, s = 1) => { const b = back(clamp(k)); o.visible = b > 0.01; o.scale.setScalar(Math.max(0.0001, s * b)); };
/** 物を乗せる台（常磐の胴・白い面・丸めた縁。進め方の台と同じ作りを1つの形で） */
function stand(R = 1, h = 0.4, side = C.green) {
  const pts = [[0, h + 0.1], [R - 0.1, h + 0.1], [R - 0.02, h + 0.075], [R, h + 0.03], [R, h - 0.03], [R - 0.04, h - 0.06], [R - 0.085, h - 0.06], [R - 0.085, 0], [0, 0]], n = pts.length;
  const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)).reverse(), 72), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new T.Color('#ffffff'), b = new T.Color(side);
  for (let i = 0; i < p.count; i++) (i % n <= 2 ? b : a).toArray(c, i * 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }));
}
const rise = (o, k) => { const b = back(clamp(k)); o.visible = b > 0.01; o.scale.y = Math.max(0.0001, b); };
/** 済みの印（常磐の丸に白いチェック）を1つの形で */
const badge = (r = 0.3) => fuse(check(r), 0.45);
/** 案内人の2つのポーズを、同じ場所で切り替える */
function guide(a, b, h, redraw) {
  const A = person(`assets/figs/ch/${a}.webp`, h, () => redraw(A)), B = person(`assets/figs/ch/${b}.webp`, h, () => redraw(B)), g = group(A, B); B.visible = false;
  g.userData.set = (k, cam) => { const on = k >= 0.5; A.visible = !on; B.visible = on; g.scale.set(1, 1 - Math.sin(clamp(k) * PI) * 0.1, 1); (on ? B : A).userData.look(cam); };
  return g;
}
const dispose = (g) => g.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } if (o.customDepthMaterial) o.customDepthMaterial.dispose(); });
/** 見せたい範囲（半分の幅 hw・半分の高さ hh）が入る距離に、見下ろす角 el でカメラを置く */
const fit = (s, at, el, az, hw, hh) => { const tf = Math.tan(s.camera.fov * PI / 360), d = Math.max(hh / tf, hw / (tf * s.w / s.h)); s.camera.position.set(at.x + d * Math.cos(el) * Math.sin(az), at.y + d * Math.sin(el), at.z + d * Math.cos(el) * Math.cos(az)); s.camera.lookAt(at); };

/* ---------- 場面の土台：光・地面の影・進み具合 ---------- */
function show(el, still, dur, make) {
  let P = still ? 1 : 0, cur = P, run = false, S = null, W = null, wide = null, lit = false;
  // 人物の絵は、読み込めた時点で描画の用意まで済ませる（ポーズが替わるコマを重くしない）
  const redraw = (o) => { if (!S) return; if (o && o.children[0].material.map) S.renderer.initTexture(o.children[0].material.map); if (still) S.draw(); };
  // 途中から出る部品も先に1度描いておく（動いている最中に、初めて描く物の準備で1コマが重くならないように）
  const warm = (s) => { if (still || !lit) return; s.camera.updateProjectionMatrix(); [0.3, 0.5, 1].forEach((q) => { W.frame(q, 40, s); s.renderer.render(s.scene, s.camera); }); };
  const sun = new T.DirectionalLight('#fff3df', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 40 }); sun.position.set(-5, 13, 8);
  const fill = new T.DirectionalLight('#cfeee0', 0.7); fill.position.set(6, 4, 8);
  const gnd = mesh(new T.PlaneGeometry(60, 40), new T.ShadowMaterial({ color: '#06251a', opacity: 0.42 })); gnd.rotation.x = -PI / 2; gnd.receiveShadow = true;
  S = stage(el, {
    fov: 24, env: 0.7, still, shadow: true,
    layout(s) { const w = s.w / s.h > 1.05; if (w !== wide) { if (W) { s.scene.remove(W.world); dispose(W.world); } wide = w; W = make(w, redraw); shade(W.world); s.scene.add(W.world); W.cam(s); warm(s); } W.cam(s); },
    frame(s, t, dt) { if (!W) return; if (run && P < 1) P = Math.min(1, P + dt / dur); cur = still ? P : cur + (P - cur) * Math.min(1, dt * 9); W.frame(cur, still ? 40 : t, s); },
  });
  S.scene.add(sun, sun.target, fill, gnd); lit = true; if (W) warm(S);
  S.setProgress = (p) => { run = false; P = clamp(p); if (still) S.draw(); };
  S.play = () => { if (!still) { run = true; S.wake(); } };
  S.pause = () => { run = false; };
  S.replay = () => { if (still) return S.draw(); P = 0; cur = 0; run = true; S.wake(); };
  S.size(); return S;
}
/* ---------- 整える：ばらばらの作業が、ひとつの流れになって回る ---------- */
function totonoeru(wide, redraw) {
  const world = new T.Group(), E = wide ? { x: -0.6, z: -0.1, rx: 2.55, rz: 1.9, ex: 3.6, ez: 2.0, s: 1 } : { x: 0, z: -0.5, rx: 1.5, rz: 2.45, ex: 2.1, ez: 2.9, s: 0.8 };
  const s = E.s, ell = (a) => v3(E.x + Math.cos(a) * E.rx, 0, E.z + Math.sin(a) * E.rz), mx = (nx, nz, y = 0.05) => v3(E.x + nx * E.ex, y, E.z + nz * E.ez);
  // 3つの持ち場：左（集める）・奥（まとめる）・右（送る）。道は台の上を通り、手前で地面へ下りて、また左へ戻る
  const RS = 1.0 * s, OFF = 0.35 * s, HT = [0.3, 0.66, 0.44].map((h) => h * s), half = Math.sqrt(RS * RS - OFF * OFF) * 0.97, W = [half / E.rz, half / E.rx, half / E.rz];
  const ST = [PI, PI * 1.5, PI * 2].map((a, i) => {
    const out = v3(Math.cos(a), 0, Math.sin(a)), at = ell(a).addScaledVector(out, OFF), top = HT[i] + 0.1, p = stand(RS, HT[i]), b = badge(0.27 * s); b.traverse((o) => { o.userData.noShadow = true; }); p.position.copy(at);
    b.position.set(at.x + [0.5, 0.74, 0.6][i] * s, top + [1.2, 1.3, 1.02][i] * s, at.z + 0.1); return { at, out, top, pad: p, badge: b, k: i * 0.25 };
  });
  const R = 0.14 * s, G0 = R * 0.42 + 0.004, over = R * 2.6 / E.rz, N = 120, topY = (i) => ST[i].top + R * 0.42 - 0.004, NODE = [[PI, 0], [PI * 1.5, 1], [PI * 2, 2], [PI * 3, 0]];
  const yAt = (th) => {
    for (let j = 0; j < 3; j++) { const [a, i] = NODE[j], [b, k] = NODE[j + 1]; if (th > b - W[k]) continue; if (th <= a + W[i]) return topY(i); const u = (th - a - W[i]) / (b - W[k] - a - W[i]), m = mix(topY(i), topY(k), smooth(u)); return j === 2 ? G0 + (m - G0) * Math.pow(Math.cos(PI * u), 4) : m; }
    return topY(0) - 0.016 * smooth(clamp((th - PI * 3 + 0.2) / 0.2));
  };
  const ring = new T.CatmullRomCurve3(Array.from({ length: N + 1 }, (_, i) => { const th = PI + i / N * (PI * 2 + over); return ell(th).setY(yAt(th)); }), false, 'centripetal');
  const way = road(ring, { r: R, flat: 0.42, up: UP, color: C.akari, edge: '#A8431F', edgeW: 0.2, rough: 0.5, glow: '#FFC46B', lit: 0, flow: 0, tail: 3, head: 1.6, speed: 1.05 });
  const loopK = 1 - R * 2.6 / way.length, L = way.length * loopK, gap = L / 3; way.set({ gap, phase: gap * 0.86 });
  // ばらばらの印：どこにもつながらない、切れた道
  const stubs = [[[-0.95, 0.3], [-0.7, 0.66], [-0.36, 0.56]], [[-0.3, -0.8], [0.0, -0.55], [0.05, -0.16]], [[0.45, 0.76], [0.72, 0.44], [0.64, 0.04]], [[0.8, -0.72], [0.5, -0.9], [0.2, -0.74]], [[-0.64, -0.24], [-0.42, -0.08], [-0.38, 0.2]]]
    .map((ps) => road(new T.CatmullRomCurve3(ps.map(([x, z]) => mx(x, z, 0.04))), { r: 0.12 * s, flat: 0.4, up: UP, color: '#B3AD9F', rough: 0.8, lit: 0, flow: 0, head: 0 }));
  // 物：始めは散らかった置き方、あとは持ち場での置き方
  const lie = -PI / 2, items = [
    { o: leaf('text'), st: 0, a: [-0.86, -0.42, 0.5], b: [-0.34, -0.2, 0.3, 0.64] },
    { o: leaf('text', C.akari), st: 0, a: [-0.2, 0.6, -0.4], b: [-0.06, -0.04, 0.12, 0.64] },
    { o: leaf('chart', C.akari), st: 0, a: [0.36, -0.62, 0.22], b: [0.22, 0.14, -0.06, 0.64] },
    { o: leaf('table'), st: 1, a: [-0.52, 0.1, 1.25], b: [-0.1, -0.1, 0.1, 0.76] },
    { o: leaf('note', 0, TINT.green, 0.8, 0.8), st: 1, a: [0.1, 0.2, 0.4], b: [0.52, 0.12, -0.2, 0.5] },
    { o: leaf('note', 0, TINT.akari, 0.8, 0.8), st: 1, a: [0.62, -0.25, -0.5], b: [-0.64, 0.14, 0.25, 0.46] },
    { o: fuse(envelope('#F7EBD9'), 0.8), st: 2, a: [-0.7, 0.72, -0.2], b: [0.0, -0.06, -0.12, 0.72], h: 0.86 },
    { o: leaf('note', 0, TINT.kasumi, 0.8, 0.8), st: 2, a: [0.86, 0.5, 0.9], b: [0.46, 0.2, -0.3, 0.44] },
  ].map((it, j) => {
    const hh = it.h || (it.o.geometry.computeBoundingBox(), it.o.geometry.boundingBox.max.y * 2), st = ST[it.st], [ax, az, spin] = it.a, [bx, bz, ry, bs] = it.b, g = new T.Group(), prop = j % 3 === 1; g.add(it.o);
    const A = pose(E.x + ax * E.ex, prop ? 0.32 * s : 0.04 + j * 0.004, E.z + az * E.ez, 0.98 * s, lie + (prop ? 0.5 : 0), prop ? spin : 0, prop ? 0 : spin);
    const B = pose(st.at.x + st.out.x * 0.2 * s + bx * s, st.top + hh * bs * s / 2, st.at.z + st.out.z * 0.2 * s + bz * s, bs * s, -0.1, ry, 0); return { g, A, B, k: st.k, n: j };
  });
  const tokens = [0, 1, 2].map((i) => { const m = group(put(leaf('mini', i === 1 ? C.akari : C.green, C.paper, 0.62, 0.44), 0, 0, 0, s, lie)); m.rotation.y = PI / 2; return group(m); });
  const fl = group(flame(0.44), glow(1.5, 0.7, false)); fl.children[1].position.y = 0.18;
  const who = guide('akari_komaru', 'akari_ok', wide ? 2.0 : 1.62, redraw); who.position.copy(wide ? v3(3.72, 0, 1.75) : v3(1.72, 0, 3.3));
  world.add(way.object, ...stubs.map((r) => r.object), ...ST.map((q) => q.pad), ...ST.map((q) => q.badge), ...items.map((i) => i.g), ...tokens, fl, who);
  const f0 = mx(0.18, 0.02, 0.42), fA = way.at(0).clone(), tp = v3(), tn = v3(), fp = v3(); fA.y += 0.26;
  return {
    world,
    cam(c) { if (wide) fit(c, v3(-0.02, 0.6, 0.05), 0.66, 0, 5.0, 2.67); else fit(c, v3(0, 0.5, 0.25), 0.86, 0, 2.95, 3.93); },
    frame(p, t, c) {
      const g = smooth(seg(p, 0.2, 0.6)), q = p < 0.2 ? (smooth(seg(p, 0.07, 0.2)) - 1) * 0.2 : g, live = smooth(seg(p, 0.6, 0.72));
      way.grow(g).tick(t).set({ flow: 2.4 * live, lit: 0.03 * live });
      stubs.forEach((r, i) => { const k = smooth(seg(p, 0.13 + i * 0.022, 0.27 + i * 0.022)); r.span(k * 0.5, 1 - k * 0.5); });
      ST.forEach((o, i) => { rise(o.pad, (q - o.k + 0.14) / 0.1); pop(o.badge, seg(p, 0.7 + i * 0.07, 0.77 + i * 0.07)); o.badge.quaternion.copy(c.camera.quaternion); });
      items.forEach((it) => move(it.g, it.A, it.B, smooth(clamp((q - it.k - (it.n % 3) * 0.035) / 0.2)), 0.7));
      if (p < 0.2) fp.lerpVectors(f0, fA, smooth(seg(p, 0.07, 0.2))); else { way.at(g * loopK, fp); fp.y += 0.26; }
      fl.position.copy(fp); fl.scale.setScalar(Math.max(0.0001, 1 - smooth(seg(p, 0.6, 0.68)))); fl.visible = p < 0.68; fl.children[0].userData.tick(t);
      tokens.forEach((o, i) => { const k = frac(t * 1.05 / L + i / 3) * loopK; way.at(k, tp); ring.getTangentAt(k, tn); o.position.copy(tp); o.position.y += 0.085 * s; o.lookAt(tp.add(tn)); pop(o, seg(p, 0.6 + i * 0.03, 0.69 + i * 0.03)); });
      who.userData.set(seg(p, 0.6, 0.68), c.camera);
    },
  };
}

/* ---------- 伝える：絡まった関係がほどけ、一目で分かる図になり、動画になる ---------- */
function tsutaeru(wide, redraw) {
  const world = new T.Group(), BW = wide ? 5.0 : 2.9, BH = wide ? 2.7 : 4.0, bz = wide ? -0.9 : -1.0, PH = 0.3, lie = -PI / 2;
  const base = stand(1, PH); base.scale.set(BW / 2 + 0.5, 1, 0.82); base.position.set(0, 0, bz);
  // 図を描く面（のちに動画の画面になる）。札・線・再生の部品は、この面の座標で置く
  const G = new T.Group(); G.position.set(0, PH + 0.1, bz + 0.12); G.rotation.x = -0.13; G.updateMatrixWorld(true);
  const cy = BH / 2 + 0.2, Z = 0.13;
  const scr = mesh(slab(BW, BH, 0.08, 0.14, 0.02), clay('#fff', 0.62), 0, cy, 0), bez = mesh(slab(BW + 0.32, BH + 0.32, 0.1, 0.26, 0.03), clay(C.ink, 0.45), 0, cy, -0.065);
  const cw = wide ? 1.0 : 1.05, ch = wide ? 1.12 : 0.86, bx = wide ? [-1.7, 0, 1.7] : [-0.52, 0.52, -0.52], by = wide ? [cy + 0.3, cy + 0.3, cy + 0.3] : [3.6, 2.58, 1.56];
  // 始め：札は順番も向きもばらばらに面へ散らばり、紐が絡まっている
  const AW = wide ? [[1.5, 1.0, 0.3], [-1.55, 2.1, -0.26], [-0.15, 0.95, 0.42]] : [[0.62, 1.35, 0.3], [-0.6, 3.55, -0.28], [0.1, 2.45, 0.44]];
  const cards = [['who', C.green, '#E4F1EA'], ['box', C.akari, '#FBEBE2'], ['chart', C.akari, C.paper]].map(([kind, a, bg], i) => {
    const o = leaf(kind, a, bg, cw, ch); G.add(o);
    return { o, A: pose(AW[i][0], AW[i][1], Z + 0.1 + i * 0.07, 0.9, 0, 0, AW[i][2]), B: pose(bx[i], by[i], Z + 0.05), w: v3(AW[i][0], AW[i][1], Z + 0.03) };
  });
  // 関係の線：始めは絡まった紐。ほどけると 1 → 2 → 3 の矢印になる（同じ紐が、輪をゆるめながらまっすぐになる）
  const lx = BW / 2 - 0.2, tangle = (a, b, ph, amp, loops, n = 30) => new T.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, w = Math.pow(Math.sin(u * PI), 0.55), th = u * loops * PI * 2, q = a.clone().lerp(b, u);
    q.x = clamp(q.x + amp * w * (Math.cos(ph + th) + 0.4 * Math.cos(ph * 2.3 + th * 2.3)), -lx, lx);
    q.y = clamp(q.y + amp * 0.62 * w * (Math.sin(ph * 1.3 + th * 0.83) + 0.4 * Math.sin(ph + th * 1.9)), 0.34, BH + 0.02);
    q.z = Z + 0.03 + 0.3 * w * (0.5 + 0.5 * Math.sin(ph * 3 + th * 1.4)); return q;
  }), false, 'centripetal');
  const arrowTo = (i) => { const d = Math.sign(bx[i + 1] - bx[i]); return wide ? new T.LineCurve3(v3(bx[i] + cw / 2 + 0.09, by[i], Z), v3(bx[i + 1] - cw / 2 - 0.07, by[i], Z)) : link(v3(bx[i] + d * (cw / 2 + 0.06), by[i], Z), v3(d, 0, 0), v3(bx[i + 1] - d * 0.12, by[i + 1] + ch / 2 + 0.07, Z), v3(0, -1, 0), 0.62); };
  const amp = wide ? 1.25 : 0.8, rope = { r: 0.052, color: '#7F796E', rough: 0.62, glow: '#FFC46B', lit: 0, flow: 0, head: 0, gap: 2.4, speed: 0.9, tail: 3 };
  // ほどける途中：輪がゆるんで、札と札のあいだに垂れた1本の紐になる（ここから引かれて、矢印になる）
  const slack = (i) => { const d = Math.sign(bx[i + 1] - bx[i]); return wide ? new T.QuadraticBezierCurve3(v3(bx[i] + 0.22, by[i] - ch / 2 + 0.04, Z), v3((bx[i] + bx[i + 1]) / 2, by[i] - ch / 2 - 1.3, Z + 0.3), v3(bx[i + 1] - 0.22, by[i] - ch / 2 + 0.04, Z)) : new T.QuadraticBezierCurve3(v3(bx[i] + d * (cw / 2 - 0.04), by[i] + 0.1, Z), v3(bx[i + 1] + d * 0.95, by[i] + 0.45, Z + 0.3), v3(bx[i + 1] + d * 0.1, by[i + 1] + ch / 2 - 0.04, Z)); };
  const knots = [0, 1].map((i) => road(tangle(cards[i].w, cards[i + 1].w, 0.6 + i * 2.1, amp, 2.2 + i * 0.5), { ...rope, to: slack(i), arrow: 2.6, cap: [1, 1], phase: i * 1.6 }));
  const cords = [0, 1].map((i) => road(slack(i), { ...rope, to: arrowTo(i), arrow: 2.6, cap: [1, 1], phase: i * 1.6 }));
  const extra = road(tangle(cards[2].w, cards[0].w, 4.4, amp * 0.85, 2.6), rope), cInk = new T.Color('#7F796E'), cAka = new T.Color(C.akari), tmp = new T.Color();
  // 再生の部品
  const TL = BW - 1.55, x0 = -BW / 2 + 1.05, yb = 0.66, disc = new T.CylinderGeometry(0.25, 0.25, 0.07, 40), tri = new T.CylinderGeometry(0.125, 0.125, 0.05, 3); disc.rotateX(PI / 2); tri.rotateX(PI / 2); tri.rotateZ(PI / 2);
  const play = fuse(group(mesh(disc, clay(C.akari, 0.4)), mesh(tri, clay('#fff', 0.5), 0.015, 0, 0.035)), 0.42); play.position.set(-BW / 2 + 0.52, yb, Z);
  const fg = slab(TL, 0.1, 0.05, 0.05, 0.012); fg.translate(TL / 2, 0, 0);
  const fill = mesh(fg, clay(C.akari, 0.5), 0, 0, 0.012), knob = mesh(new T.SphereGeometry(0.115, 24, 16), clay(C.akari, 0.4), 0, 0, 0.04), bar = group(mesh(slab(TL, 0.1, 0.04, 0.05, 0.012), clay('#DCD6CB', 0.7), TL / 2, 0, 0), fill, knob); knob.scale.z = 0.55; bar.position.set(x0, yb, Z - 0.03);
  G.add(scr, bez, play, bar, ...knots.map((r) => r.object), ...cords.map((r) => r.object), extra.object);
  const who = guide('aoi_think', 'aoi_show', wide ? 1.95 : 1.42, redraw); who.position.copy(wide ? v3(3.55, 0, 1.2) : v3(1.22, 0, 0.85));
  world.add(base, G, who);
  return {
    world,
    cam(c) { if (wide) fit(c, v3(0.42, 1.52, 0.2), 0.34, -0.2, 4.2, 2.24); else fit(c, v3(0, 2.3, -0.38), 0.4, -0.1, 2.28, 2.95); },
    frame(p, t, c) {
      const k1 = smooth(seg(p, 0.14, 0.4)), k2 = smooth(seg(p, 0.4, 0.58)), live = smooth(seg(p, 0.8, 0.92)), ph = frac(t * 0.13), vid = smooth(seg(p, 0.6, 0.72));
      bez.visible = p > 0.58; bez.scale.set(mix(BW / (BW + 0.32), 1, vid), mix(BH / (BH + 0.32), 1, vid), 1);
      cards.forEach((q, i) => { const a = smooth(clamp(1 - Math.abs(ph * 3 - i - 0.5) * 1.5)) * live, m = smooth(seg(p, 0.14 + i * 0.05, 0.38 + i * 0.04)); move(q.o, q.A, q.B, m, 0); q.o.position.z += Math.sin(m * PI) * 0.45 + 0.06 * a; q.o.scale.multiplyScalar(1 + 0.07 * a); });
      tmp.copy(cInk).lerp(cAka, smooth(seg(p, 0.46, 0.6)));
      knots.forEach((r) => { r.object.visible = p < 0.4; r.morph(k1).set({ color: tmp }); });
      cords.forEach((r) => { r.object.visible = p >= 0.4; r.morph(k2).tick(t).set({ color: tmp, flow: 2.2 * live }); });
      const out = smooth(seg(p, 0.16, 0.4)); extra.span(out * 0.5, 1 - out * 0.5);
      pop(play, seg(p, 0.68, 0.78)); pop(bar, seg(p, 0.72, 0.82)); const f = p > 0.8 ? ph : 0; fill.scale.x = Math.max(0.001, f); knob.position.x = TL * f;
      who.userData.set(seg(p, 0.6, 0.68), c.camera);
    },
  };
}

/* ---------- 届ける：ひとつの形が LP・メール・SNS に変わり、人へ届く ---------- */
function pawn() {
  const body = new T.LatheGeometry([[0, 0], [0.17, 0], [0.2, 0.03], [0.19, 0.12], [0.13, 0.3], [0.085, 0.4], [0, 0.42]].map(([x, y]) => new T.Vector2(x, y)), 24), head = new T.SphereGeometry(0.135, 24, 16); head.translate(0, 0.53, 0);
  return mergeGeometries([body, head]);
}
function todokeru(wide, redraw) {
  const world = new T.Group(), s = wide ? 1 : 0.8, X = wide ? (a, b, y = 0) => v3(a, y, b) : (a, b, y = 0) => v3(b, y, a), D = X(1, 0);
  const L = wide ? { s: -3.35, sb: -0.3, j: -1.35, m: 0.45, e: 2.4, sp: 1.95 } : { s: -2.7, sb: 0, j: -1.45, m: -0.05, e: 1.75, sp: 1.72 };
  const SR = 1.28 * s, SH = 0.5 * s, sTop = SH + 0.1, MR = (wide ? 0.68 : 0.76) * s, MH = 0.26 * s, mTop = MH + 0.1, R = 0.085 * s, ry = R * 0.5 - 0.004;
  // 元の形（ひとつ）と案内人
  const S0 = X(L.s, L.sb), src = stand(SR, SH); src.position.copy(S0);
  const core = put(leaf('core', C.green, C.paper, 1, 1.24), S0.x - 0.42 * s, sTop + 0.62 * s, S0.z - 0.34 * s, s, -0.1, 0.14);
  const who = guide('aoi_phone', 'aoi_happy', 1.5 * s, redraw); who.position.set(S0.x + 0.5 * s, sTop, S0.z + 0.36 * s);
  // 3つの形：LP・メール・SNS
  const forms = [leaf('lp', C.green, '#fff', 1.34, 0.98), fuse(envelope('#F3E1C4'), 0.8), leaf('sns', C.green, '#fff', 0.98, 1.14)], fh = [0.98, 0.86, 1.14], fs = [0.94, 0.92, 0.9];
  const MID = [-1, 0, 1].map((i, n) => { const at = X(L.m + (wide && !i ? 0.5 : 0), i * L.sp), p = stand(MR, MH); p.position.copy(at); const f = put(forms[n], at.x + (wide ? 0.12 : 0) * s, mTop + fh[n] * fs[n] * s / 2 * (wide ? 1 : 0.9), at.z - (wide ? 0 : 0.02) * s, 1, wide ? -0.1 : -0.5, 0); return { at, pad: p, form: f, sc: fs[n] * s, i }; });
  // 分かれ道：元の形から3つへ。その先は、人へ
  const way = { r: R, flat: 0.5, up: UP, color: C.akari, edge: '#A8431F', edgeW: 0.2, rough: 0.5, glow: '#FFC46B', lit: 0, flow: 0, gap: 2.3, speed: 1.0, tail: 3, head: 1.5 };
  const fk = fork(link(S0.clone().addScaledVector(D, SR * 0.78).add(X(0, -0.36 * s, sTop + ry)), D, X(L.j, 0, mTop + 0.14 * s), D, 0.5), MID.map((m) => ({ to: m.at.clone().addScaledVector(D, -MR * 0.5).setY(mTop + ry), into: D, pull: 0.5 })), way);
  const L0 = fk.main.length, out = MID.map((m, n) => road(link(m.at.clone().addScaledVector(D, MR * 0.52).setY(mTop + ry), D, X(L.e, m.i * L.sp, ry + 0.006), D, 0.5), { ...way, arrow: 2.1, phase: L0 + fk.arms[n].length + MR }));
  const copies = MID.map(() => leaf('core', C.green, C.paper, 1, 1.24));
  // 人（粘土の駒）：届く前は淡く、届くと色がつき、灯りがともる
  const SPOT = [[0.3, -0.36], [0.86, 0.04], [0.36, 0.44]], ppl = new T.InstancedMesh(pawn(), clay('#fff', 0.6), 9), pale = new T.Color('#7FB09C'), tone = ['#FFFFFF', '#FFE7C2', '#FFD49A'].map((c) => new T.Color(c)), tmp = new T.Color(), M4 = new T.Matrix4(), q0 = new T.Quaternion(), sv = v3(), tp = v3();
  ppl.frustumCulled = false; for (let i = 0; i < 9; i++) ppl.setColorAt(i, pale);
  const at9 = MID.flatMap((m) => SPOT.map(([a, b]) => X(L.e + (0.42 + a) * s, m.i * L.sp + b * s)));
  const lamps = MID.map((m) => { const g = glow(1.75 * s, 0, false); g.position.copy(X(L.e + 0.98 * s, m.i * L.sp + 0.05 * s, 0.42 * s)); return g; });
  world.add(src, core, who, fk.object, ...out.map((r) => r.object), ...MID.map((m) => m.pad), ...MID.map((m) => m.form), ...copies, ppl, ...lamps);
  const kJ = L0 / fk.length;
  return {
    world,
    cam(c) { if (wide) fit(c, v3(-0.28, 0.6, 0.42), 0.66, 0, 4.8, 2.56); else fit(c, v3(0, 0.6, 0.0), 0.84, 0, 2.74, 3.6); },
    frame(p, t, c) {
      const k = smooth(seg(p, 0.1, 0.5)), live = smooth(seg(p, 0.8, 0.92)), sl = k * fk.length;
      fk.grow(k).tick(t).set({ flow: 2.2 * live });
      MID.forEach((m, n) => {
        const arm = fk.arms[n], ka = (L0 + arm.length) / fk.length, cp = copies[n], ck = clamp(k * 14) * (1 - smooth(clamp((k - ka + 0.07) / 0.07))) * (n === 1 || sl >= L0 ? 1 : 0);
        rise(m.pad, (k - kJ + 0.1) / 0.12); pop(m.form, (k - ka + 0.03) / 0.1, m.sc);
        if (sl < L0) fk.main.at(sl / L0, tp); else arm.at((sl - L0) / arm.length, tp);
        cp.position.copy(tp); cp.position.y += 0.36 * s; cp.visible = ck > 0.01; cp.scale.setScalar(Math.max(0.0001, ck * 0.4 * s)); cp.quaternion.copy(c.camera.quaternion);
        out[n].grow(smooth(seg(p, 0.5 + n * 0.04, 0.72 + n * 0.04))).tick(t).set({ flow: 2.2 * live });
        const lit = smooth(seg(p, 0.72 + n * 0.04, 0.84 + n * 0.04)); lamps[n].material.opacity = 0.5 * lit; lamps[n].visible = lit > 0.01;
        SPOT.forEach((_, j) => { const id = n * 3 + j, a = smooth(clamp(lit * 1.6 - j * 0.3)), h = (0.84 + j * 0.1) * s * (1 + 0.16 * Math.sin(a * PI)); sv.set(h, h, h); M4.compose(at9[id], q0, sv); ppl.setMatrixAt(id, M4); ppl.setColorAt(id, tmp.copy(pale).lerp(tone[(id * 2) % 3], a)); });
      });
      ppl.instanceMatrix.needsUpdate = true; ppl.instanceColor.needsUpdate = true;
      who.userData.set(seg(p, 0.8, 0.88), c.camera);
    },
  };
}

const SCENES = { totonoeru: [totonoeru, 7.5], tsutaeru: [tsutaeru, 7.5], todokeru: [todokeru, 7.5] };
export const waza = (name) => (el, { still } = {}) => show(el, still, SCENES[name][1], SCENES[name][0]);
