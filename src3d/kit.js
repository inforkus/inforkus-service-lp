// 立体の部品（inforkus サイト v012）。色はサイトの決まりの色だけ。端末は特定の機種を写した物ではない。
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export { T };
export const C = { ink: '#2B2825', green: '#1C6047', akari: '#C15332', kasumi: '#A7A196', mist: '#EEF5F1', greenL: '#CFE3DA', greenB: '#8FD0B4', akariB: '#F0A27F', paper: '#FFFDF8', flame: '#FFB35C' };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const back = (t) => { t = clamp(t); const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const mix = (a, b, t) => a + (b - a) * t;
/** 速さが途切れないばね。目標がどれだけ飛んでも、なめらかに加速し、行き過ぎずに止まる（time＝追いつく秒、max＝最高の速さ） */
export function spring(v, time, max = Infinity) {
  let vel = 0;
  return { get v() { return v; }, set(x) { v = x; vel = 0; }, to(goal, dt) {
    if (dt <= 0) return v; const o = 2 / time, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = clamp(v - goal, -max * time, max * time), end = v - d, tmp = (vel + o * d) * dt;
    vel = (vel - o * tmp) * e; let n = end + (d + tmp) * e; if ((goal - v > 0) === (n > goal)) { n = goal; vel = 0; } v = n; return v; } };
}
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const small = matchMedia('(max-width:1000px)').matches;

/* ---------- 舞台：見えている間だけ描く ---------- */
export function stage(el, { fov = 30, env = 0.75, still = false, shadow = false, frame, layout }) {
  const canvas = document.createElement('canvas'); canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.NeutralToneMapping;
  if (shadow) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; }
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, 0.1, 120);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = env; pm.dispose();
  el.prepend(canvas);
  const S = { el, canvas, renderer, scene, camera, w: 1, h: 1, vis: false, dead: false };
  let raf = 0, last = 0, t = 0;
  // 細かさは、描く点の総数で上限を決める（大きな画面で重くしない）。それでも遅い端末では、段階を下げる
  let q = 1, slow = 0, seen = 0; const cap = small ? 1.1e6 : 3.4e6;
  const ratio = () => Math.max(0.8, Math.min(devicePixelRatio || 1, small ? 2 : 2, Math.sqrt(cap / (S.w * S.h))) * q);
  const watch = (dt) => { if (++seen < 30) return; slow += (dt * 1000 - slow) * 0.06; if (slow > 21 && q > 0.55) { q *= 0.8; slow = 0; seen = 0; renderer.setPixelRatio(ratio()); renderer.setSize(S.w, S.h, false); } };
  const size = () => {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    if (w === S.w && h === S.h) return; S.w = w; S.h = h; renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false); camera.aspect = w / h; if (layout) layout(S); camera.updateProjectionMatrix(); S.draw();
  };
  S.draw = (dt = 0) => { if (S.dead) return; if (frame) frame(S, t, dt); renderer.render(scene, camera); };
  const loop = (now) => { raf = 0; if (!S.vis || S.dead || document.hidden) return; const dt = clamp((now - last) / 1000, 0, 0.05); last = now; t += dt; S.draw(dt); watch(dt); raf = requestAnimationFrame(loop); };
  S.wake = () => { if (still) S.draw(); else if (!raf && S.vis) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new ResizeObserver(size).observe(el);
  new IntersectionObserver(([e]) => { S.vis = e.isIntersecting; S.wake(); }, { rootMargin: '10% 0px' }).observe(el);
  document.addEventListener('visibilitychange', S.wake);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.dead = true; });
  canvas.addEventListener('webglcontextrestored', () => { S.dead = false; S.draw(); S.wake(); }); // 端末が描画面を取り上げても、戻ったら続きから
  S.size = size;
  S.warm = () => renderer.compileAsync(scene, camera).then(() => scene.traverse((o) => { const m = o.material; if (m && m.map && m.map.image && !m.map.isVideoTexture) renderer.initTexture(m.map); })).catch(() => {}); // 見える前に用意を済ませ、入った瞬間に止まらないようにする
  return S;
}

/* ---------- 形 ---------- */
export function rr(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
const extrude = (shape, d, b) => { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.001, d - b * 2), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 14 }); g.center(); return g; };
export const slab = (w, h, d, r, b = Math.min(d * 0.3, 0.03)) => extrude(rr(w - b * 2, h - b * 2, Math.max(0.005, r - b)), d, b);
export function face(w, h, r) {
  const g = new T.ShapeGeometry(rr(w, h, r), 14), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
/* ---------- 質感 ---------- */
export const clay = (color, rough = 0.62) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
export const metal = (color, rough = 0.32) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0.9 });
export const gloss = (color) => new T.MeshPhysicalMaterial({ color, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
export const flat = (map, o = {}) => new T.MeshBasicMaterial({ map, toneMapped: false, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
export const group = (...c) => { const g = new T.Group(); g.add(...c.filter(Boolean)); return g; };
export const shade = (g, cast = true, recv = true) => { g.traverse((o) => { if (o.isMesh && !o.userData.noShadow) { o.castShadow = cast; o.receiveShadow = recv && !o.material.isMeshBasicMaterial; } }); return g; };

export function draw(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const loader = new T.TextureLoader();
export const img = (url, done) => { const t = loader.load(url, done); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
export const JP = '"Zen Kaku Gothic New","Hiragino Sans",sans-serif', EN = 'Figtree,"Zen Kaku Gothic New",sans-serif';
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

/* ---------- 端末 ---------- */
export function phone(screen, color = '#4A4640') {
  const W = 1, H = 2.06, D = 0.115, R = 0.17, g = new T.Group();
  g.add(mesh(slab(W, H, D, R, 0.03), metal(color, 0.3)));
  g.add(mesh(slab(W - 0.03, H - 0.03, 0.02, R - 0.015, 0.006), gloss('#0d0c0b'), 0, 0, D / 2 - 0.004));
  const sc = mesh(face(W - 0.085, H - 0.085, R - 0.045), flat(screen || null, screen ? {} : { color: '#171513' }), 0, 0, D / 2 + 0.0075); g.add(sc);
  g.add(mesh(face(0.25, 0.066, 0.033), new T.MeshBasicMaterial({ color: '#000' }), 0, H / 2 - 0.115, D / 2 + 0.012));
  const btn = metal(color, 0.28);
  [[W / 2, 0.36, 0.3], [-W / 2, 0.52, 0.12], [-W / 2, 0.3, 0.2], [-W / 2, 0.05, 0.2]].forEach(([x, y, h]) => g.add(mesh(new RoundedBoxGeometry(0.022, h, 0.045, 2, 0.01), btn, x, y, 0)));
  const bump = group(mesh(slab(0.46, 0.46, 0.04, 0.12, 0.012), clay('#3b3733', 0.4)));
  [[-0.1, 0.1], [-0.1, -0.1], [0.11, 0]].forEach(([x, y]) => { const l = mesh(new T.CylinderGeometry(0.082, 0.082, 0.05, 28), gloss('#0b0b0c'), x, y, -0.03); l.rotation.x = Math.PI / 2; bump.add(l); });
  bump.position.set(0.21, 0.72, -D / 2 - 0.015); g.add(bump);
  g.userData.screen = sc; return g;
}
export function laptop(screen, open = 1.86) {
  const W = 3.2, DP = 2.16, g = new T.Group(), body = metal('#D3D0CA', 0.42); body.metalness = 0.55;
  const base = mesh(slab(W, DP, 0.11, 0.14, 0.03), body); base.rotation.x = -Math.PI / 2; g.add(base);
  const deck = mesh(face(W - 0.5, 0.98, 0.05), clay('#1f1d1b', 0.8), 0, 0.0565, -0.36); deck.rotation.x = -Math.PI / 2; g.add(deck);
  const keys = new T.InstancedMesh(new RoundedBoxGeometry(0.152, 0.03, 0.138, 2, 0.012), clay('#37332f', 0.6), 14 * 5 - 8), m = new T.Matrix4(); let n = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { if (r === 4 && c > 3 && c < 10) { if (c === 6) { m.makeScale(6.4, 1, 1); m.setPosition(0.09, 0.07, 0.02); keys.setMatrixAt(n++, m); } continue; } if (n >= keys.count) break; m.identity(); m.setPosition((c - 6.5) * 0.188, 0.07, -0.76 + r * 0.195); keys.setMatrixAt(n++, m); }
  keys.count = n; g.add(keys);
  const tp = mesh(face(1.12, 0.62, 0.05), clay('#C3C0BA', 0.35), 0, 0.0565, 0.62); tp.rotation.x = -Math.PI / 2; g.add(tp);
  const lid = new T.Group(); lid.position.set(0, 0.05, -DP / 2 + 0.03);
  const lb = mesh(slab(W, 2.08, 0.07, 0.14, 0.022), body, 0, 1.04, 0); lid.add(lb);
  lid.add(mesh(face(W - 0.05, 2.03, 0.12), clay('#0f0e0d', 0.35), 0, 1.04, 0.0365));
  const sc = mesh(face(W - 0.17, 1.9, 0.06), flat(screen || null, screen ? {} : { color: '#171513' }), 0, 1.05, 0.039); lid.add(sc);
  lid.rotation.x = -(open - Math.PI / 2); g.add(lid);
  g.userData = { screen: sc, lid, setOpen: (a) => { lid.rotation.x = Math.PI / 2 - a; } };
  return g;
}

/* ---------- 紙・札 ---------- */
const PAPER = {
  text(c, w, h, a) { box(c, w * 0.12, h * 0.1, w * 0.46, h * 0.075, 10, a); for (let i = 0; i < 6; i++) box(c, w * 0.12, h * (0.27 + i * 0.1), w * [0.76, 0.7, 0.76, 0.6, 0.74, 0.42][i], h * 0.032, 6, '#CFCAC1'); },
  chart(c, w, h, a) { box(c, w * 0.12, h * 0.1, w * 0.4, h * 0.06, 10, '#8C877D'); [0.18, 0.28, 0.24, 0.4, 0.55].forEach((v, i) => box(c, w * (0.13 + i * 0.157), h * (0.84 - v), w * 0.11, h * v, 9, i === 4 ? a : '#B9D4C8')); box(c, w * 0.1, h * 0.86, w * 0.8, h * 0.012, 3, '#8C877D'); },
  table(c, w, h, a) { box(c, w * 0.1, h * 0.1, w * 0.8, h * 0.13, 10, a); for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) box(c, w * (0.1 + k * 0.275), h * (0.27 + r * 0.125), w * 0.25, h * 0.1, 6, r === 2 && k === 1 ? '#F3C3AC' : '#ECE8E0'); },
  plan(c, w, h, a) { box(c, w * 0.12, h * 0.09, w * 0.56, h * 0.075, 10, C.ink); [0, 1, 2, 3].forEach((i) => { box(c, w * 0.12, h * (0.26 + i * 0.145), w * 0.11, w * 0.11, 9, a); c.strokeStyle = '#fff'; c.lineWidth = w * 0.018; c.lineCap = 'round'; c.beginPath(); const x = w * 0.147, y = h * (0.26 + i * 0.145) + w * 0.058; c.moveTo(x, y); c.lineTo(x + w * 0.02, y + w * 0.022); c.lineTo(x + w * 0.055, y - w * 0.022); c.stroke(); box(c, w * 0.29, h * (0.275 + i * 0.145), w * [0.52, 0.44, 0.56, 0.36][i], h * 0.036, 6, '#CFCAC1'); }); },
};
export function paper(kind = 'text', { w = 1, h = 1.32, accent = C.green, color = C.paper } = {}) {
  const map = draw(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = color; c.fillRect(0, 0, W, H); PAPER[kind](c, W, H, accent); });
  const m = clay('#fff', 0.85); m.map = map;
  return group(mesh(slab(w, h, 0.045, 0.07, 0.014), clay(color, 0.85)), mesh(face(w - 0.03, h - 0.03, 0.058), m, 0, 0, 0.0245));
}
export function sticky(color = '#FFD98A', mark = '') {
  const m = clay('#fff', 0.9); m.map = draw(256, 256, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); if (mark) { c.fillStyle = C.ink; c.font = `900 ${w * 0.62}px ${EN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(mark, w / 2, h * 0.54); } else [0.3, 0.48, 0.66].forEach((y, i) => box(c, w * 0.18, h * y, w * [0.6, 0.5, 0.34][i], h * 0.05, 5, 'rgba(43,40,37,.38)')); });
  return group(mesh(slab(0.8, 0.8, 0.04, 0.05, 0.012), clay(color, 0.9)), mesh(face(0.78, 0.78, 0.04), m, 0, 0, 0.0225));
}
export function envelope(color = C.paper) {
  const g = group(mesh(slab(1.3, 0.86, 0.08, 0.08, 0.02), clay(color, 0.8)));
  const f = new T.Shape(); f.moveTo(-0.6, 0.38); f.lineTo(0.6, 0.38); f.lineTo(0.05, -0.08); f.quadraticCurveTo(0, -0.115, -0.05, -0.08); f.closePath();
  g.add(mesh(new T.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 2 }), clay('#E9E3D7', 0.8), 0, 0, 0.042));
  const s = mesh(new T.CylinderGeometry(0.095, 0.095, 0.03, 32), gloss(C.akari), 0, -0.07, 0.075); s.rotation.x = Math.PI / 2; g.add(s); return g;
}
export function bubble(color = C.green, dots = '#fff', flip = 1) {
  const s = rr(1.2, 0.78, 0.3), g = new T.Group(); g.add(mesh(extrude(s, 0.16, 0.045), clay(color, 0.5)));
  const t = new T.Shape(); t.moveTo(-0.14, 0.1); t.lineTo(0.16, 0.1); t.quadraticCurveTo(0.02, -0.12, -0.2 * 1, -0.2); t.quadraticCurveTo(-0.08, -0.06, -0.14, 0.1);
  const tail = mesh(extrude(t, 0.14, 0.03), clay(color, 0.5), -0.26 * flip, -0.47, 0); tail.scale.x = flip; g.add(tail);
  [-0.27, 0, 0.27].forEach((x) => { const d = mesh(new T.SphereGeometry(0.075, 20, 16), clay(dots, 0.5), x, 0, 0.09); d.scale.z = 0.6; g.add(d); }); return g;
}
export function camera() {
  const k = clay('#34302C', 0.55), g = group(mesh(new RoundedBoxGeometry(1.4, 0.88, 0.46, 5, 0.09), k), mesh(new RoundedBoxGeometry(0.5, 0.22, 0.4, 4, 0.06), k, 0, 0.5, 0));
  g.add(mesh(new RoundedBoxGeometry(1.41, 0.34, 0.47, 4, 0.05), clay(C.green, 0.7), 0, -0.04, 0));
  const cyl = (r, d, m, z) => { const c = mesh(new T.CylinderGeometry(r, r, d, 48), m, 0, -0.03, z); c.rotation.x = Math.PI / 2; g.add(c); };
  cyl(0.36, 0.3, metal('#8f8a82', 0.35), 0.32); cyl(0.32, 0.16, clay('#1b1917', 0.4), 0.46); cyl(0.24, 0.03, gloss('#16302a'), 0.545);
  g.add(mesh(new T.CylinderGeometry(0.075, 0.075, 0.08, 24), gloss(C.akari), 0.5, 0.47, 0)); return g;
}
export function check(r = 0.32) {
  const d = mesh(new T.CylinderGeometry(r, r, 0.09, 48), clay(C.green, 0.4)); d.rotation.x = Math.PI / 2;
  const pts = [v3(-0.42 * r, 0.02 * r, 0), v3(-0.1 * r, -0.32 * r, 0), v3(0.46 * r, 0.34 * r, 0)], path = new T.CurvePath(); path.add(new T.LineCurve3(pts[0], pts[1])); path.add(new T.LineCurve3(pts[1], pts[2]));
  const w = clay('#fff', 0.5), g = group(d, mesh(new T.TubeGeometry(path, 24, 0.075 * r / 0.32 * 0.6, 10), w, 0, 0, 0.065)); pts.forEach((p) => g.add(mesh(new T.SphereGeometry(0.045 * r / 0.32, 12, 10), w, p.x, p.y, 0.065))); return g;
}

/* ---------- 灯り ---------- */
const glowTex = () => draw(256, 256, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,226,170,1)'); g.addColorStop(0.22, 'rgba(255,170,90,.55)'); g.addColorStop(0.55, 'rgba(222,104,54,.16)'); g.addColorStop(1, 'rgba(193,83,50,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
export function glow(s = 3, op = 1, add = true) { const o = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), transparent: true, opacity: op, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false })); o.scale.setScalar(s); return o; }
export function flame(h = 0.6) {
  const prof = [[0, 0], [0.16, 0.05], [0.25, 0.18], [0.26, 0.3], [0.2, 0.48], [0.11, 0.7], [0.04, 0.88], [0, 1]], pts = new T.CatmullRomCurve3(prof.map(([x, y]) => v3(x, y, 0))).getPoints(28).map((p) => new T.Vector2(Math.max(0, p.x), p.y));
  const mk = (c, s) => { const m = mesh(new T.LatheGeometry(pts, 28), new T.MeshBasicMaterial({ color: c, toneMapped: false })); m.scale.setScalar(s); m.userData.noShadow = true; return m; };
  const o = mk('#F0793F', h), i = mk('#FFC56B', h * 0.68), k = mk('#FFF1CF', h * 0.38); i.position.z = 0.05 * h; k.position.z = 0.1 * h; [i, k].forEach((m) => { m.position.y = 0.02 * h; m.renderOrder = 2; m.material.depthTest = false; }); o.renderOrder = 1;
  const g = group(o, i, k); g.userData.tick = (t) => { g.scale.set(1 + Math.sin(t * 9) * 0.035, 1 + Math.sin(t * 7.3 + 1) * 0.06, 1); g.rotation.z = Math.sin(t * 3.1) * 0.05; }; return g;
}
export function lantern() {
  const k = metal('#2f5e4c', 0.4), g = new T.Group(); k.metalness = 0.5;
  g.add(mesh(new T.CylinderGeometry(0.5, 0.56, 0.16, 48), k, 0, 0.08, 0), mesh(new T.CylinderGeometry(0.42, 0.5, 0.08, 48), k, 0, 0.2, 0));
  const gl = new T.MeshPhysicalMaterial({ color: '#FFE9C9', transparent: true, opacity: 0.2, roughness: 0.05, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
  g.add(mesh(new T.CylinderGeometry(0.4, 0.4, 0.86, 48, 1, true), gl, 0, 0.67, 0));
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; g.add(mesh(new T.CylinderGeometry(0.025, 0.025, 0.88, 10), k, Math.cos(a) * 0.42, 0.67, Math.sin(a) * 0.42)); }
  g.add(mesh(new T.CylinderGeometry(0.2, 0.52, 0.22, 48), k, 0, 1.2, 0), mesh(new T.CylinderGeometry(0.1, 0.2, 0.1, 32), k, 0, 1.36, 0));
  const ring = mesh(new T.TorusGeometry(0.2, 0.026, 12, 40), k, 0, 1.58, 0); g.add(ring);
  const f = flame(0.58); f.position.y = 0.28; g.add(f); const gw = glow(2.6, 0.9); gw.position.y = 0.6; g.add(gw);
  g.userData = { flame: f, glow: gw }; return g;
}

/* ---------- 焦点を合わせるレンズ ---------- */
export function lens() {
  const g = new T.Group(), k = clay('#1E1B19', 0.42), prof = [[1.0, -0.42], [1.24, -0.42], [1.28, -0.36], [1.28, 0.1], [1.34, 0.16], [1.34, 0.42], [1.28, 0.48], [1.12, 0.48], [1.02, 0.3], [0.98, 0], [1.0, -0.42]];
  const b = mesh(new T.LatheGeometry(prof.map(([x, y]) => new T.Vector2(x, y)), 96), k); b.rotation.x = Math.PI / 2; g.add(b);
  const ring = new T.Group(), kn = new T.InstancedMesh(new RoundedBoxGeometry(0.05, 0.05, 0.3, 2, 0.012), clay('#37322d', 0.7), 80), m = new T.Matrix4(), q = new T.Quaternion(), z = v3(0, 0, 1);
  for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI * 2; q.setFromAxisAngle(z, a); m.compose(v3(Math.cos(a) * 1.3, Math.sin(a) * 1.3, -0.14), q, v3(1, 1, 1)); kn.setMatrixAt(i, m); } ring.add(kn);
  const tk = (n, col, r, l) => { const t = new T.InstancedMesh(new T.BoxGeometry(l, 0.018, 0.012), new T.MeshBasicMaterial({ color: col, toneMapped: false }), n); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; q.setFromAxisAngle(z, a); m.compose(v3(Math.cos(a) * r, Math.sin(a) * r, 0.487), q, v3(1, 1, 1)); t.setMatrixAt(i, m); } return t; };
  ring.add(tk(48, '#D9D3C8', 1.2, 0.05), tk(8, C.akariB, 1.2, 0.11)); g.add(ring);
  g.add(mesh(new T.TorusGeometry(1.335, 0.018, 12, 96), new T.MeshBasicMaterial({ color: C.akari, toneMapped: false }), 0, 0, 0.18));
  const gl = new T.MeshPhysicalMaterial({ color: '#cfe9dd', transparent: true, opacity: 0.1, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false });
  const d = mesh(new T.SphereGeometry(2.4, 48, 24, 0, Math.PI * 2, 0, 0.42), gl, 0, 0, -2.2); d.rotation.x = Math.PI / 2; g.add(d);
  g.userData = { ring }; return g;
}

/* ---------- 人物・影・道 ---------- */
export function shadowBlob(w = 1, d = 0.5, op = 0.28) {
  const t = draw(128, 128, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(43,40,37,1)'); g.addColorStop(0.5, 'rgba(43,40,37,.5)'); g.addColorStop(1, 'rgba(43,40,37,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); });
  const m = mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.userData.noShadow = true; return m;
}
export function person(url, h = 1.5, redraw) {
  const g = new T.Group(), p = mesh(new T.PlaneGeometry(1, 1), flat(null, { transparent: true, alphaTest: 0.35 })); p.visible = false; p.userData.noShadow = true;
  p.material.map = img(url, (t) => { const a = t.image.width / t.image.height; p.scale.set(h * a, h, 1); p.position.y = h / 2 - 0.01; p.visible = true; p.material.needsUpdate = true; if (redraw) redraw(); });
  g.add(p, shadowBlob(h * 0.62, h * 0.3)); g.children[1].position.y = 0.012;
  g.userData.look = (cam) => { const w = g.getWorldPosition(v3()); g.rotation.y = Math.atan2(cam.position.x - w.x, cam.position.z - w.z) - (g.parent ? g.parent.rotation.y : 0); }; return g;
}
export function tube(curve, r, mat, seg = 90) { const g = new T.TubeGeometry(curve, seg, r, 12), m = mesh(g, mat), n = g.index.count; m.userData.grow = (t) => { m.visible = t > 0.002; g.setDrawRange(0, Math.floor(n * clamp(t) / 72) * 72); }; return m; }
