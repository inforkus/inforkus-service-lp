// ORIGIN：正面で INFO、横で FORK と読める文字の彫刻。
// 形は読み込み時に1回だけ計算する（2つの文字の押し出しの交差を、高さごとの帯で厳密に作る）。影は頂点に焼く。
import { WebGLRenderer, Scene, OrthographicCamera, BufferGeometry, BufferAttribute, Mesh, ShaderMaterial, PlaneGeometry, MeshBasicMaterial, CanvasTexture, Group, Color, Vector3, DoubleSide, SRGBColorSpace } from 'three';

const PI = Math.PI, W = 0.82, T = 0.22, S = 1.0, SPAN = 3 * S + W, SEG = 0.125, S5 = 0.95, SPAN5 = 4 * S5 + W;
const r4 = v => Math.round(v * 1e4) / 1e4;
const arc = (cx, cy, r, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
const rrect = (x0, y0, x1, y1, r, n) => [...arc(x1 - r, y0 + r, r, -PI / 2, 0, n), ...arc(x1 - r, y1 - r, r, 0, PI / 2, n), ...arc(x0 + r, y1 - r, r, PI / 2, PI, n), ...arc(x0 + r, y0 + r, r, PI, 1.5 * PI, n)];
const shift = (c, dx) => c.map(p => [p[0] + dx, p[1]]);

// 文字の輪郭（幅 W・高さ 1 の箱の中）
const GLYPH = {
  I: [shift([[0, 0], [.58, 0], [.58, .2], [.4, .2], [.4, .8], [.58, .8], [.58, 1], [0, 1], [0, .8], [.18, .8], [.18, .2], [0, .2]], (W - .58) / 2)],
  N: [[[0, 0], [T, 0], [T, .58], [W - T, 0], [W, 0], [W, 1], [W - T, 1], [W - T, .42], [T, 1], [0, 1]]],
  F: [[[0, 0], [T, 0], [T, .4], [.6, .4], [.6, .6], [T, .6], [T, .8], [W, .8], [W, 1], [0, 1]]],
  O: [rrect(0, 0, W, 1, .38, 9), rrect(T, T, W - T, 1 - T, .16, 6)],
  R: [[[0, 0], [T, 0], [T, .4], [.27, .4], [.56, 0], [W, 0], [.535, .4], ...arc(W - .3, .7, .3, -PI / 2, PI / 2, 14).slice(1), [0, 1]],
      [[T, .6], ...arc(W - .3, .7, .1, -PI / 2, PI / 2, 8), [T, .8]]],
  K: [[[0, 0], [T, 0], [T, .265], [.344, .417], [.53, 0], [W, 0], [.499, .607], [W, 1], [.53, 1], [T, .62], [T, 1], [0, 1]]],
  C: [[...arc(W - .38, .38, .38, -PI / 2, -.2, 8), ...arc(W - T - .16, .38, .16, -.4915, -PI / 2, 5), ...arc(.38, .38, .16, 1.5 * PI, PI, 6), ...arc(.38, .62, .16, PI, PI / 2, 6), ...arc(W - T - .16, .62, .16, PI / 2, .4915, 5), ...arc(W - .38, .62, .38, .2, PI / 2, 8), ...arc(.38, .62, .38, PI / 2, PI, 9), ...arc(.38, .38, .38, PI, 1.5 * PI, 9)]],
  U: [[[0, 1], ...arc(.38, .38, .38, PI, 1.5 * PI, 9), ...arc(W - .38, .38, .38, 1.5 * PI, 2 * PI, 9), [W, 1], [W - T, 1], ...arc(W - T - .16, T + .16, .16, 0, -PI / 2, 6), ...arc(T + .16, T + .16, .16, 1.5 * PI, PI, 6), [T, 1]]],
  S: [[[0, 0], ...arc(W - .3, .3, .3, -PI / 2, 0, 8), ...arc(W - .3, .31, .3, 0, PI / 2, 8), ...arc(T + .08, .69, .08, 1.5 * PI, PI, 4), ...arc(T + .08, .70, .08, PI, PI / 2, 4), [W, .78], [W, 1], ...arc(.3, .7, .3, PI / 2, PI, 8), ...arc(.3, .69, .3, PI, 1.5 * PI, 8), ...arc(W - T - .08, .31, .08, PI / 2, 0, 4), ...arc(W - T - .08, .30, .08, 0, -PI / 2, 4), [0, .22]]],
};

function makeLetter(name, mir) {
  const cs = GLYPH[name].map(c => { const o = []; for (const p of c) { const q = [r4(mir ? W - p[0] : p[0]), r4(p[1])]; const l = o[o.length - 1]; if (!l || Math.abs(l[0] - q[0]) + Math.abs(l[1] - q[1]) > 1e-6) o.push(q); } const f = o[0], l = o[o.length - 1]; if (Math.abs(l[0] - f[0]) + Math.abs(l[1] - f[1]) < 1e-6) o.pop(); return o; });
  const raw = [];
  for (const c of cs) for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; raw.push([a[0], a[1], b[0], b[1]]); }
  const inside = (x, y) => { let n = 0; for (const e of raw) { if ((e[1] > y) !== (e[3] > y)) { const xx = e[0] + (e[2] - e[0]) * (y - e[1]) / (e[3] - e[1]); if (xx > x) n++; } } return (n & 1) === 1; };
  const edges = [], ys = new Set();
  for (const c of cs) {
    const n = c.length, en = [];
    for (let i = 0; i < n; i++) { const a = c[i], b = c[(i + 1) % n]; let nx = b[1] - a[1], ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny); nx /= l; ny /= l; if (inside((a[0] + b[0]) / 2 + nx * 2e-3, (a[1] + b[1]) / 2 + ny * 2e-3)) { nx = -nx; ny = -ny; } en.push([nx, ny]); }
    const vn = [];
    for (let i = 0; i < n; i++) { const p = en[(i + n - 1) % n], q = en[i]; if (p[0] * q[0] + p[1] * q[1] > 0.82) { const sx = p[0] + q[0], sy = p[1] + q[1], l = Math.hypot(sx, sy); vn.push([sx / l, sy / l]); } else vn.push(null); }
    for (let i = 0; i < n; i++) {
      const a = c[i], b = c[(i + 1) % n]; ys.add(a[1]);
      if (Math.abs(a[1] - b[1]) < 1e-7) continue;
      const na = vn[i] || en[i], nb = vn[(i + 1) % n] || en[i];
      edges.push(a[1] < b[1] ? { x0: a[0], y0: a[1], x1: b[0], y1: b[1], n0: na, n1: nb } : { x0: b[0], y0: b[1], x1: a[0], y1: a[1], n0: nb, n1: na });
    }
  }
  // 高さの帯の中での、左右の端の並び
  const ends = (ya, yb) => {
    const L = [];
    for (const e of edges) if (e.y0 <= ya + 1e-7 && e.y1 >= yb - 1e-7) {
      const ta = (ya - e.y0) / (e.y1 - e.y0), tb = (yb - e.y0) / (e.y1 - e.y0), mix = (t) => { const x = e.n0[0] + (e.n1[0] - e.n0[0]) * t, y = e.n0[1] + (e.n1[1] - e.n0[1]) * t, l = Math.hypot(x, y); return [x / l, y / l]; };
      L.push({ a: e.x0 + (e.x1 - e.x0) * ta, b: e.x0 + (e.x1 - e.x0) * tb, na: mix(ta), nb: mix(tb) });
    }
    L.sort((p, q) => (p.a + p.b) - (q.a + q.b));
    return L;
  };
  // 影を焼くための早い内外判定（升目）
  const G = 128, bm = new Uint8Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) bm[j * G + i] = inside((i + .5) / G * W, (j + .5) / G) ? 1 : 0;
  const hit = (x, y) => (x < 0 || x >= W || y < 0 || y >= 1) ? 0 : bm[((y * G) | 0) * G + ((x / W * G) | 0)];
  return { ys: [...ys], ends, hit };
}

function buildGeometry(second) {
  const pos = [], nor = [], ta = [], foot = [];
  // 1つ目：正面 INFO・横 FORK。2つ目：横 FORK・裏 FOCUS（K のかたまりが U と S に分かれる。裏から読むので字は左右を返す）
  const spec = second
    ? [['F', 'F', 0, 0], ['O', 'O', 1, 1], ['C', 'R', 2, 2], ['U', 'K', 3, 3], ['S', 'K', 4, 3]].map(q => ({ A: makeLetter(q[0], true), B: makeLetter(q[1]), ox: SPAN5 / 2 - W - q[2] * S5, oz: -q[3] * S + SPAN / 2 }))
    : ['IF', 'NO', 'FR', 'OK'].map((w, bi) => ({ A: makeLetter(w[0]), B: makeLetter(w[1]), ox: bi * S - SPAN / 2, oz: -bi * S + SPAN / 2 }));
  const TAN = []; for (let k = 0; k < 6; k++) TAN.push(k * PI / 3);
  spec.forEach(({ A, B, ox, oz }) => {
    const solid = (x, y, u) => y < 0 ? 1 : (y >= 1 ? 0 : (A.hit(x, y) && B.hit(u, y)) ? 1 : 0);
    const aoAt = (p, n) => {
      // 接する向き2本
      let tx, ty, tz; if (Math.abs(n[1]) > .9) { tx = 1; ty = 0; tz = 0; } else { tx = 0; ty = 1; tz = 0; }
      let bx = n[1] * tz - n[2] * ty, by = n[2] * tx - n[0] * tz, bz = n[0] * ty - n[1] * tx; const bl = Math.hypot(bx, by, bz); bx /= bl; by /= bl; bz /= bl;
      tx = by * n[2] - bz * n[1]; ty = bz * n[0] - bx * n[2]; tz = bx * n[1] - by * n[0];
      let occ = 0, tot = 0;
      const smp = (dx, dy, dz, wgt) => { for (const d of [.05, .13, .28]) { tot += wgt; if (solid(p[0] + dx * d, p[1] + dy * d, p[2] + dz * d)) occ += wgt; } };
      smp(n[0], n[1], n[2], 1.4);
      for (const a of TAN) { const c = Math.cos(a), s = Math.sin(a); let dx = n[0] * .62 + (tx * c + bx * s) * .78, dy = n[1] * .62 + (ty * c + by * s) * .78, dz = n[2] * .62 + (tz * c + bz * s) * .78; smp(dx, dy, dz, 1); }
      return 1 - Math.pow(occ / tot, .85) * .82;
    };
    // 局所座標 p=[x,y,u]、法線 n=[nx,ny,nu]。世界では z=-u
    const vert = (p, n, type) => { pos.push(p[0] + ox, p[1], -p[2] + oz); nor.push(n[0], n[1], -n[2]); ta.push(type, aoAt(p, n)); };
    const quad = (p0, p1, p2, p3, n0, n1, n2, n3, type) => {
      // 世界座標での向きを法線に合わせる
      const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = -(p1[2] - p0[2]), bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = -(p3[2] - p0[2]);
      let cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
      if (Math.abs(cx) + Math.abs(cy) + Math.abs(cz) < 1e-12) { const ex = p2[0] - p0[0], ey = p2[1] - p0[1], ez = -(p2[2] - p0[2]); cx = ey * bz - ez * by; cy = ez * bx - ex * bz; cz = ex * by - ey * bx; }
      const d = cx * n0[0] + cy * n0[1] + cz * -n0[2];
      if (d >= 0) { vert(p0, n0, type); vert(p1, n1, type); vert(p2, n2, type); vert(p0, n0, type); vert(p2, n2, type); vert(p3, n3, type); }
      else { vert(p0, n0, type); vert(p2, n2, type); vert(p1, n1, type); vert(p0, n0, type); vert(p3, n3, type); vert(p2, n2, type); }
    };
    let Y = [...A.ys, ...B.ys]; for (let k = 0; k <= 8; k++) Y.push(k / 8);
    Y.sort((a, b) => a - b); Y = Y.filter((v, i) => i === 0 || v - Y[i - 1] > 1e-6);
    const slabs = [];
    for (let k = 0; k < Y.length - 1; k++) slabs.push({ ya: Y[k], yb: Y[k + 1], A: A.ends(Y[k], Y[k + 1]), B: B.ends(Y[k], Y[k + 1]) });
    const lerp = (a, b, t) => a + (b - a) * t;
    let xmin = 9, xmax = -9, umin = 9, umax = -9;
    for (const s of slabs) {
      const { ya, yb } = s;
      for (const e of s.A) { xmin = Math.min(xmin, e.a, e.b); xmax = Math.max(xmax, e.a, e.b); }
      for (const e of s.B) { umin = Math.min(umin, e.a, e.b); umax = Math.max(umax, e.a, e.b); }
      // A の壁（横から見える面）
      for (const e of s.A) for (let j = 0; j + 1 < s.B.length; j += 2) {
        const l = s.B[j], r = s.B[j + 1], m = Math.max(1, Math.ceil(Math.max(r.a - l.a, r.b - l.b) / SEG)), na = [e.na[0], e.na[1], 0], nb = [e.nb[0], e.nb[1], 0];
        for (let q = 0; q < m; q++) { const t0 = q / m, t1 = (q + 1) / m; quad([e.a, ya, lerp(l.a, r.a, t0)], [e.a, ya, lerp(l.a, r.a, t1)], [e.b, yb, lerp(l.b, r.b, t1)], [e.b, yb, lerp(l.b, r.b, t0)], na, na, nb, nb, 1); }
      }
      // B の壁（正面から見える面）
      for (const e of s.B) for (let j = 0; j + 1 < s.A.length; j += 2) {
        const l = s.A[j], r = s.A[j + 1], m = Math.max(1, Math.ceil(Math.max(r.a - l.a, r.b - l.b) / SEG)), na = [0, e.na[1], e.na[0]], nb = [0, e.nb[1], e.nb[0]];
        for (let q = 0; q < m; q++) { const t0 = q / m, t1 = (q + 1) / m; quad([lerp(l.a, r.a, t0), ya, e.a], [lerp(l.a, r.a, t1), ya, e.a], [lerp(l.b, r.b, t1), yb, e.b], [lerp(l.b, r.b, t0), yb, e.b], na, na, nb, nb, 0); }
      }
    }
    // 水平の面（上と下）
    const iv = (E, key) => { const o = []; for (let j = 0; j + 1 < E.length; j += 2) o.push([E[j][key], E[j + 1][key]]); return o; };
    const inI = (I, v) => { for (const i of I) if (v > i[0] && v < i[1]) return true; return false; };
    for (let k = 0; k <= slabs.length; k++) {
      const lo = slabs[k - 1], hi = slabs[k], y = lo ? lo.yb : hi.ya;
      const Am = lo ? iv(lo.A, 'b') : [], Bm = lo ? iv(lo.B, 'b') : [], Ap = hi ? iv(hi.A, 'a') : [], Bp = hi ? iv(hi.B, 'a') : [];
      const cut = (I1, I2) => { let v = []; for (const i of I1.concat(I2)) v.push(i[0], i[1]); v.sort((a, b) => a - b); v = v.filter((x, i) => i === 0 || x - v[i - 1] > 1e-6); const o = []; for (let i = 0; i + 1 < v.length; i++) { const m = Math.max(1, Math.ceil((v[i + 1] - v[i]) / SEG)); for (let q = 0; q < m; q++) o.push([lerp(v[i], v[i + 1], q / m), lerp(v[i], v[i + 1], (q + 1) / m)]); } return o; };
      const xs = cut(Am, Ap), us = cut(Bm, Bp);
      for (const x of xs) for (const u of us) {
        const cx = (x[0] + x[1]) / 2, cu = (u[0] + u[1]) / 2, below = inI(Am, cx) && inI(Bm, cu), above = inI(Ap, cx) && inI(Bp, cu);
        if (below === above) continue;
        const n = below ? [0, 1, 0] : [0, -1, 0];
        quad([x[0], y, u[0]], [x[1], y, u[0]], [x[1], y, u[1]], [x[0], y, u[1]], n, n, n, n, 2);
      }
    }
    foot.push([xmin + ox, xmax + ox, -umax + oz, -umin + oz]);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aTA', new BufferAttribute(new Float32Array(ta), 2));
  return { g, foot };
}

const VS = `attribute vec2 aTA; varying vec3 vN; varying vec3 vWN; varying vec3 vP; varying vec2 vTA; varying float vZ;
void main(){ vTA=aTA; vP=position; vWN=normalize(mat3(modelMatrix)*normal); vN=normalize(normalMatrix*normal);
  vec4 mv=modelViewMatrix*vec4(position,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`;
const FS = `precision highp float;
uniform vec3 cA,cB,cC,uBg,uL; uniform float uLock,uFlash,uZ0,uFlat;
varying vec3 vN; varying vec3 vWN; varying vec3 vP; varying vec2 vTA; varying float vZ;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  float t=vTA.x; vec3 alb=t<.5?cB:(t<1.5?cA:cC);
  float g=noise(vP*46.)*.55+noise(vP*11.)*.45; alb*=.93+.1*g;
  float ao=vTA.y; vec3 L=normalize(uL);
  float nl=dot(N,L), d=max(nl,0.), hl=nl*.5+.5;
  float sky=normalize(vWN).y*.5+.5;
  vec3 amb=mix(vec3(.20,.18,.17),vec3(.50,.52,.55),sky);
  vec3 col=alb*(amb*ao+vec3(1.,.96,.9)*(d*.82+hl*hl*.16)*mix(1.,ao,.55));
  vec3 Hh=normalize(L+vec3(0.,0.,1.)); col+=pow(max(dot(N,Hh),0.),48.)*.10*ao;
  col+=pow(1.-max(N.z,0.),4.)*.04*alb;
  col=mix(col,uBg,clamp((vZ-uZ0)*.11,0.,.42)*(1.-max(uLock,uFlat)));
  col=mix(col,alb*1.04,max(uLock*.86,uFlat));
  col+=alb*uFlash*.45;
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;

function floorTexture(foot) {
  const N = 512, R = 9, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  const g = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.3, 'rgba(255,255,255,.1)'); g.addColorStop(.6, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, N, N);
  const px = v => (v / R + .5) * N;
  x.save(); x.shadowColor = 'rgba(12,10,9,.9)'; x.shadowBlur = 16; x.shadowOffsetX = N * 2; x.fillStyle = '#000';
  for (let k = 0; k < 2; k++) for (const f of foot) x.fillRect(px(f[0]) - N * 2 - 2, px(f[2]) - 2, px(f[1]) - px(f[0]) + 4, px(f[3]) - px(f[2]) + 4);
  x.restore();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

export function mount(stage, opt = {}) {
  const RM = !!opt.reduced, A1 = PI / 2;
  const canvas = document.createElement('canvas'); canvas.className = 'origin-cv'; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60), grp = new Group();
  const { g, foot } = buildGeometry();
  const U = { cA: { value: new Color('#C15332') }, cB: { value: new Color('#F1EDE4') }, cC: { value: new Color('#B9B2A5') }, uBg: { value: new Color('#2B2825') }, uL: { value: new Vector3(-.5, .62, .66) }, uLock: { value: 0 }, uFlash: { value: 0 }, uZ0: { value: 17 }, uFlat: { value: 0 } };
  const mat = new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, side: DoubleSide });
  const m1 = new Mesh(g, mat); grp.add(m1); let m2 = null, fl2 = null, MAXA = A1, pend = false, dir = 1;
  const fl = new Mesh(new PlaneGeometry(9, 9), new MeshBasicMaterial({ map: floorTexture(foot), transparent: true, depthWrite: false }));
  fl.rotation.x = -PI / 2; fl.position.y = -0.002; fl.renderOrder = -1; grp.add(fl);
  scene.add(grp);
  stage.prepend(canvas);

  let th = RM ? 0 : 0.86, v = 0, target = 0, soft = !RM, lock = null, lockT = RM ? 1 : 0, flash = 0, dirty = true, inView = false, raf = 0, last = 0;
  let drag = null, userAt = -1e9, dwell = 0, byUser = false, w = 0, h = 0, started = false, hold = false, ready = false;
  const names = ['info', 'fork', 'focus'], ang = { info: 0, fork: A1, focus: PI };
  const nameOf = a => a < A1 / 2 ? 'info' : a < A1 * 1.5 ? 'fork' : 'focus', near = a => ang[nameOf(Math.min(a, MAXA))];

  function size() {
    const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
    if (r.width === w && r.height === h) return; // 同じ大きさなら作り直さない
    w = r.width; h = r.height; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); dirty = true;
  }
  function frame() {
    const c = Math.max(0, Math.min(PI, th)), s2 = Math.sin(2 * c) ** 2, asp = w / h, two = !!m2 && th > A1;
    m1.visible = fl.visible = !two; if (m2) m2.visible = fl2.visible = two;
    const e = Math.max(0, Math.min(1, (th - A1) / A1)), span = SPAN + (SPAN5 - SPAN) * e * e * (3 - 2 * e);
    U.uFlat.value = m2 ? Math.max(0, Math.min(1, (0.15 - Math.abs(th - A1)) / 0.12)) : 0;
    grp.rotation.y = -th;
    const tilt = 0.36 * s2, D = 20;
    cam.position.set(0, 0.5 + D * Math.sin(tilt), D * Math.cos(tilt)); cam.lookAt(0, 0.5 - 0.1 * s2, 0);
    const pad = w < 600 ? 0.16 + 0.1 * e : 0.5;
    let hw = (span / 2 + pad) + ((two ? 3.35 : 3.0) - span / 2 - pad + 0.25) * s2; hw = Math.max(hw, 0.82 * asp);
    cam.left = -hw; cam.right = hw; cam.top = hw / asp; cam.bottom = -hw / asp; cam.updateProjectionMatrix();
    U.uLock.value = lockT; U.uFlash.value = flash;
    renderer.render(scene, cam);
  }
  function setLock(n) {
    if (lock === n) return; lock = n; stage.dataset.lock = n || '';
    if (n) { flash = RM ? 0 : (n === 'focus' ? 1.7 : 1); opt.onLock && opt.onLock(n, byUser); }
    dirty = true;
  }
  function tick(now) {
    raf = 0; if (!inView || !ready) return;
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016); last = now;
    if (!drag && !hold) {
      if (!RM && !lock) {
        const k = soft ? 11 : 110, c = soft ? 6.4 : 14.5;
        v += (-k * (th - target) - c * v) * dt; th += v * dt; dirty = true;
        if (Math.abs(th - target) < (soft ? 0.004 : 0.01) && Math.abs(v) < (soft ? 0.03 : 0.12)) { th = target; v = 0; setLock(nameOf(target)); dwell = now; }
      } else if (RM && !lock) { th = target; setLock(nameOf(target)); }
      else if (!RM && lock && now - userAt > 7000 && now - dwell > 3400) { byUser = false; soft = true; const i = names.indexOf(lock), nn = m2 ? 2 : 1; if (i + dir < 0 || i + dir > nn) dir = -dir; target = ang[names[Math.max(0, Math.min(nn, i + dir))]]; setLock(null); }
    }
    const lt = lock ? 1 : 0;
    if (lockT !== lt) { lockT += (lt - lockT) * Math.min(1, dt * (lt ? 9 : 16)); if (Math.abs(lockT - lt) < 0.004) lockT = lt; dirty = true; }
    if (flash > 0) { flash *= Math.exp(-dt * 4.2); if (flash < 0.004) flash = 0; dirty = true; }
    if (dirty) { dirty = false; frame(); }
    raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (ready && inView && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function go(n, user = true) {
    byUser = user; if (user) userAt = performance.now();
    hold = false;
    target = Math.min(ang[n], MAXA); pend = ang[n] > MAXA; soft = false;
    if (lock && lock !== n) setLock(null);
    if (RM) { th = target; setLock(null); }
    dirty = true; kick();
  }
  // 指・マウス：横の動きで回す（縦はページのスクロールに渡す）
  let cand = null;
  const kpx = () => A1 / Math.max(220, Math.min(w * 0.62, 620));
  stage.addEventListener('pointerdown', e => { if (e.button) return; if (e.target.closest && e.target.closest('button,a')) return; hold = false; cand = { id: e.pointerId, x: e.clientX, y: e.clientY, th }; });
  stage.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) {
      const now = performance.now(); let n = drag.th - (e.clientX - drag.x) * kpx();
      if (n < 0) n = n * 0.28; else if (n > MAXA) n = MAXA + (n - MAXA) * 0.28;
      const dtt = Math.max(1, now - drag.t); drag.v = drag.v * 0.6 + ((n - th) / dtt * 1000) * 0.4; drag.t = now;
      th = n; if (lock && Math.abs(th - ang[lock]) > 0.035) setLock(null); dirty = true; kick(); return;
    }
    if (cand && e.pointerId === cand.id) {
      const dx = e.clientX - cand.x, dy = e.clientY - cand.y;
      if (Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy)) {
        drag = { id: cand.id, x: e.clientX, th, t: performance.now(), v: 0 }; cand = null; byUser = true; userAt = performance.now();
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
        stage.classList.add('is-drag'); opt.onGrab && opt.onGrab();
      } else if (Math.abs(dy) > 10) cand = null;
    }
  });
  const end = e => {
    cand = null; if (!drag || e.pointerId !== drag.id) return;
    const vv = performance.now() - drag.t < 90 ? drag.v : 0; drag = null; stage.classList.remove('is-drag');
    userAt = performance.now(); byUser = true; soft = false; v = Math.max(-6, Math.min(6, vv));
    target = near(th + v * 0.16);
    if (RM) { th = target; v = 0; }
    if (lock && Math.abs(th - ang[lock]) < 1e-4) { /* 動かしていない */ } else setLock(null);
    dirty = true; kick();
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  stage.addEventListener('keydown', e => { const i = names.indexOf(nameOf(target)); if (e.key === 'ArrowLeft') { go(names[Math.min(2, i + 1)]); e.preventDefault(); } else if (e.key === 'ArrowRight') { go(names[Math.max(0, i - 1)]); e.preventDefault(); } });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; kick(); });

  new ResizeObserver(() => { size(); kick(); }).observe(stage);
  new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) { dwell = performance.now(); dirty = true; kick(); } }, { threshold: 0.12 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  size();
  // 用意（色の計算の組み立てと、最初の1枚）は、スクロールが止まっている間に済ませる。それまでは平らな字を見せる
  (async () => {
    const still = opt.still || (() => Promise.resolve());
    try { await renderer.compileAsync(scene, cam); } catch (e) { /* 下の1枚目でまとめて用意する */ }
    await still(); size(); if (!w) return; frame(); started = true; ready = true; stage.classList.add('is-3d'); dwell = performance.now(); dirty = true; kick();
    // 2つ目の彫刻（FORK の先の FOCUS）は、最初の1枚が出たあと、止まっている間に用意する
    await still(); await new Promise(r => setTimeout(r, 150)); await still();
    const b2 = buildGeometry(true);
    m2 = new Mesh(b2.g, new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...U, cB: { value: new Color('#8FD0B4') } }, side: DoubleSide })); grp.add(m2);
    fl2 = new Mesh(new PlaneGeometry(9, 9), new MeshBasicMaterial({ map: floorTexture(b2.foot), transparent: true, depthWrite: false })); fl2.rotation.x = -PI / 2; fl2.position.y = -0.002; fl2.renderOrder = -1; grp.add(fl2);
    await still(); renderer.render(scene, cam); MAXA = PI; frame(); dirty = true;
    if (pend) { pend = false; go('focus', byUser); } kick();
  })();
  return { go, get lock() { return lock; }, get angle() { return th; }, set(a) { hold = true; th = a; target = near(a); v = 0; lock = null; lockT = 0; stage.dataset.lock = ''; userAt = performance.now() + 1e9; drag = null; dirty = true; frame(); }, verts: g.attributes.position.count };
}
