// 道・つなぐ線の部品（inforkus サイト v013）。
// 均一な太さの管をやめ、太さの緩急・端の始末・光の流れ・分かれ目のなめらかさを、1つの形と1回の描画で持つ。
//   road(curve, 設定) → { object, grow(0〜1), tick(秒), span(a, b), morph(0〜1), set({…}), at(u), length }
//   fork(幹の曲線, 枝の行き先, 設定) → 同じ形の返り値（幹 → 枝の順に、同じ速さで伸びる）
// 名前の由来の枝分かれ（origin.js）と、進め方の道（flow.js）にもそのまま使える。
import { T, C, clamp } from './kit.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const col = (c) => new T.Color(c);

/* ---------- 頂点：中心線からのずらしで太さを作る（伸びる先は丸く細る） ---------- */
const VERT_HEAD = /* glsl */`
attribute vec3 aDir; attribute vec3 aTan; attribute vec3 aUV;
uniform float uGrow, uFrom, uLen, uTip, uMorph;
varying vec3 vRoad;
#ifdef ROAD_MORPH
attribute vec3 aPos2; attribute vec3 aDir2; attribute vec3 aTan2; attribute vec3 aNrm2;
#endif
float roadTip(float d) { float a = clamp(d / uTip, 0.0, 1.0); return sqrt(1.0 - (1.0 - a) * (1.0 - a)); }
`;
const VERT_VARS = /* glsl */`
  float rHead = roadTip((uGrow - aUV.x) * uLen), rTail = uFrom <= 0.0 ? 1.0 : roadTip((aUV.x - uFrom) * uLen), rK = rHead * rTail;
  vec3 rP = position, rD = aDir, rT = aTan, rN = normal;
  #ifdef ROAD_MORPH
    rP = mix(position, aPos2, uMorph); rD = mix(aDir, aDir2, uMorph); rT = normalize(mix(aTan, aTan2, uMorph)); rN = normalize(mix(normal, aNrm2, uMorph));
  #endif
  vRoad = vec3(aUV.x, aUV.y, (uGrow - aUV.x) * uLen);
`;
const FRAG_HEAD = /* glsl */`
uniform float uTime, uLen, uGap, uSpeed, uTail, uLit, uFlow, uPhase, uHead, uEdge, uEdgeOn, uMix2;
uniform vec3 uGlow, uCol2, uEdgeC;
varying vec3 vRoad;
`;
const FRAG_COLOR = /* glsl */`
  float rSide = abs(vRoad.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, uCol2, clamp(vRoad.x, 0.0, 1.0) * uMix2);
  diffuseColor.rgb = mix(diffuseColor.rgb, uEdgeC, smoothstep(uEdge, uEdge + 0.12, rSide) * uEdgeOn);
`;
const FRAG_GLOW = /* glsl */`
  float rX = fract((vRoad.x * uLen + uPhase - uTime * uSpeed) / uGap);
  float rPulse = pow(rX, uTail) * (1.0 - smoothstep(0.93, 1.0, rX));
  float rMid = 1.0 - smoothstep(0.0, 0.9, rSide);
  totalEmissiveRadiance += uGlow * (uLit + rPulse * uFlow * mix(0.3, 1.0, rMid) + exp(-max(0.0, vRoad.z) * 2.6) * uHead);
`;
const patch = (m, morph, lit) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD).replace('void main() {', 'void main() {\n' + VERT_VARS)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = normalize(rN * rK + rT * sqrt(max(0.0, 1.0 - rK * rK)) * (rHead < rTail ? 1.0 : -1.0));')
      .replace('#include <begin_vertex>', 'vec3 transformed = rP + rD * rK;');
    if (lit) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_COLOR).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FRAG_GLOW);
  };
  if (morph) m.defines = { ...(m.defines || {}), ROAD_MORPH: '' };
  m.customProgramCacheKey = () => 'road' + (morph ? 'M' : '') + (lit ? 'L' : 'D');
  return m;
};

/* ---------- 形：道に沿った輪を並べる ---------- */
function rings(curve, us, up, flat) {
  const out = [], n0 = V(); let prev = null;
  us.forEach((u) => {
    const p = curve.getPointAt(u), t = curve.getTangentAt(u).normalize(), n = V();
    if (up) n.crossVectors(up, t);
    if (!up || n.lengthSq() < 1e-3) { if (prev) n.copy(prev).addScaledVector(t, -prev.dot(t)); else n.crossVectors(Math.abs(t.y) < 0.9 ? n0.set(0, 1, 0) : n0.set(1, 0, 0), t); }
    n.normalize(); prev = n; out.push({ p, t, n, b: V().crossVectors(t, n).normalize() });
  });
  return out;
}

/**
 * 道を1本つくる。
 * r 太さ（半径）／flat 断面のつぶし（1 丸・0.3 地面に寝た帯）／up 道の面が向く方向／profile 太さの緩急（(u)=>倍率 か [[u, 倍率]…]）
 * cap [始め, 終わり] 端を丸く閉じる長さ（半径の何倍か。0 はほかの道へつなぐ開いた端）／arrow 終わりを矢じりにする（半径の何倍に広げるか）
 * color・color2（終わりの色）・edge（縁の色）・edgeW（縁の幅 0〜1）・rough
 * glow 光の色／lit 地の光り／flow 流れる光の強さ／gap 光の粒の間隔／speed 速さ／tail 尾の鋭さ／head 伸びる先の光／phase 光のずれ
 * to ほどけた後の道（morph で移る）／shadow 影を落とす
 */
export function road(curve, o = {}) {
  const { r = 0.06, flat = 1, up = null, profile = null, cap = [1.2, 1.2], arrow = 0, color = C.akari, color2 = null, edge = null, edgeW = 0.28, rough = 0.5,
    glow = color, lit = 0.12, flow = 0.8, gap = 2.4, speed = 1.1, tail = 5, head = 1.2, phase = 0, to = null, shadow = true, sides = 14 } = o;
  const prep = (c) => { c.arcLengthDivisions = Math.max(c.arcLengthDivisions || 0, 600); c.updateArcLengths(); return c.getLength(); };
  const len = prep(curve), len2 = to ? prep(to) : len, tip = o.tip || r * 1.5;
  const n = clamp(Math.ceil(len / (r * 0.9)), 24, o.seg || 420), capA = cap[0] * r, capB = arrow ? arrow * r * 2.1 : cap[1] * r;
  // 輪の位置：等間隔 ＋ 端の始末の所は細かく
  const us = []; for (let i = 0; i <= n; i++) us.push(i / n);
  const fine = [0.02, 0.07, 0.15, 0.27, 0.42, 0.6, 0.8];
  [len, to ? len2 : 0].forEach((L) => { if (!L) return; if (capA > 0) fine.forEach((f) => us.push(f * capA / L)); if (capB > 0) fine.forEach((f) => us.push(1 - f * capB / L)); if (arrow) us.push(1 - capB / L - 1e-4, 1 - capB / L + 1e-4); });
  us.sort((a, b) => a - b); const U = us.filter((u, i) => u >= 0 && u <= 1 && (i === 0 || u - us[i - 1] > 1e-6));
  const prof = typeof profile === 'function' ? profile : Array.isArray(profile) ? (u) => { let a = profile[0], b = profile[profile.length - 1]; for (let i = 0; i < profile.length - 1; i++) if (u >= profile[i][0] && u <= profile[i + 1][0]) { a = profile[i]; b = profile[i + 1]; break; } const k = clamp((u - a[0]) / Math.max(1e-6, b[0] - a[0])); return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k); } : () => 1;
  const round = (d, L) => (L <= 0 || d >= L ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / L) * (1 - d / L))));
  const rad = (u, L = len) => { const s = u * L, e = L - s; let k = prof(u) * round(s, capA); if (arrow) k *= e < capB ? arrow * Math.pow(e / capB, 0.85) : 1; else k *= round(e, capB); return r * k; };
  const R = rings(curve, U, up, flat), R2 = to ? rings(to, U, up, flat) : null, m = U.length, cnt = m * sides;
  const pos = new Float32Array(cnt * 3), nrm = new Float32Array(cnt * 3), dir = new Float32Array(cnt * 3), tan = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 3);
  const pos2 = to && new Float32Array(cnt * 3), nrm2 = to && new Float32Array(cnt * 3), dir2 = to && new Float32Array(cnt * 3), tan2 = to && new Float32Array(cnt * 3), d = V(), q = V();
  const fill = (F, L, P, N, D, Tn) => F.forEach((f, i) => {
    const rr = rad(U[i], L), a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), slope = (rad(U[b], L) - rad(U[a], L)) / Math.max(1e-6, (U[b] - U[a]) * L);
    for (let j = 0; j < sides; j++) {
      const th = j / sides * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), k = (i * sides + j) * 3;
      d.copy(f.n).multiplyScalar(c * rr).addScaledVector(f.b, s * rr * flat); q.copy(f.n).multiplyScalar(c * flat).addScaledVector(f.b, s).normalize().addScaledVector(f.t, -clamp(slope, -4, 4)).normalize();
      P.set([f.p.x, f.p.y, f.p.z], k); D.set([d.x, d.y, d.z], k); N.set([q.x, q.y, q.z], k); Tn.set([f.t.x, f.t.y, f.t.z], k); if (P === pos) uv.set([U[i], c, s], k);
    }
  });
  fill(R, len, pos, nrm, dir, tan); if (to) fill(R2, len2, pos2, nrm2, dir2, tan2);
  const idx = []; for (let i = 0; i < m - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = a + sides, c = i * sides + (j + 1) % sides, e = c + sides; idx.push(a, c, b, b, c, e); }
  const g = new T.BufferGeometry(), at = (k, v) => g.setAttribute(k, new T.BufferAttribute(v, 3));
  at('position', pos); at('normal', nrm); at('aDir', dir); at('aTan', tan); at('aUV', uv); if (to) { at('aPos2', pos2); at('aNrm2', nrm2); at('aDir2', dir2); at('aTan2', tan2); }
  g.setIndex(cnt > 65535 ? new T.Uint32BufferAttribute(idx, 1) : new T.Uint16BufferAttribute(idx, 1));
  const tipU = tip / len, u = {
    uGrow: { value: 1 + tipU * 1.01 }, uFrom: { value: 0 }, uLen: { value: len }, uTip: { value: tip }, uMorph: { value: 0 }, uTime: { value: 0 }, uGap: { value: gap }, uSpeed: { value: speed }, uTail: { value: tail },
    uLit: { value: lit }, uFlow: { value: flow }, uPhase: { value: phase }, uHead: { value: 0 }, uEdge: { value: 1 - edgeW }, uEdgeOn: { value: edge ? 1 : 0 }, uMix2: { value: color2 ? 1 : 0 },
    uGlow: { value: col(glow) }, uCol2: { value: col(color2 || color) }, uEdgeC: { value: col(edge || color) },
  };
  const mat = patch(new T.MeshStandardMaterial({ color, roughness: rough, metalness: o.metal || 0 }), !!to, true); mat.userData.u = u;
  const object = new T.Mesh(g, mat); object.frustumCulled = false; object.castShadow = shadow; object.receiveShadow = o.receive !== false;
  if (shadow) { const dm = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), !!to, false); dm.userData.u = u; object.customDepthMaterial = dm; }
  let headOn = head;
  const api = {
    object, curve, length: len, material: mat, uniforms: u,
    /** 道のりの割合 k（0〜1）まで伸ばす。先は丸く細り、伸びている間だけ先が光る */
    grow(k) { k = clamp(k); u.uGrow.value = k * (1 + tipU * 1.01); u.uHead.value = headOn * clamp((1 - k) * 12) * clamp(k * 40); object.visible = k > 0.0005; return api; },
    /** 道のりの長さ s（同じ単位）まで伸ばす。1本の道の終わりを越えてよい（分かれ道が幹から枝へ渡すのに使う） */
    growTo(s, glowK = 1) { u.uGrow.value = s / len; u.uHead.value = headOn * glowK; object.visible = s > 0.0005; return api; },
    /** a〜b の間だけ見せる（ほどいて引き抜く・短い光が走る、など） */
    span(a, b) { u.uFrom.value = clamp(a); u.uGrow.value = clamp(b) * (1 + tipU * 1.01); object.visible = b - a > 0.0005; return api; },
    /** 光を流す（秒を渡す） */
    tick(t) { u.uTime.value = t; return api; },
    /** 絡まった形（0）から、ほどけた形（1）へ */
    morph(k) { u.uMorph.value = clamp(k); u.uLen.value = len + (len2 - len) * clamp(k); return api; },
    /** 見た目の値を変える：lit・flow・gap・speed・phase・head・color・glow */
    set(v) { for (const k in v) { if (k === 'color') mat.color.set(v[k]); else if (k === 'glow') u.uGlow.value.set(v[k]); else if (k === 'head') headOn = v[k]; else { const n = 'u' + k[0].toUpperCase() + k.slice(1); if (u[n]) u[n].value = v[k]; } } return api; },
    /** 道のりの割合 k の位置（target を渡せば使い回す） */
    at(k, target) { return curve.getPointAt(clamp(k), target); },
  };
  return api;
}

/** 始まりの向きと着く向きを決めて、なめらかにつなぐ曲線（分かれ道の枝・物と物をつなぐ線に使う） */
export function link(from, dir, to, into = null, pull = 0.45) {
  const d = from.distanceTo(to) * pull, out = into || to.clone().sub(from).normalize();
  return new T.CubicBezierCurve3(from.clone(), from.clone().addScaledVector(dir.clone().normalize(), d), to.clone().addScaledVector(out.clone().normalize(), -d), to.clone());
}

/**
 * 分かれ道：幹の終わりから、同じ向き・同じ太さで枝が出る（こぶを作らない）。光は幹から枝へ途切れずに流れる。
 * ends は [{ to, into（着く向き）, pull, …枝ごとの road の設定 }]。返り値の grow(0〜1) は幹 → 枝の順に同じ速さで伸びる。
 */
export function fork(trunk, ends, o = {}) {
  const j = trunk.getPointAt(1), dir = trunk.getTangentAt(1), cap = o.cap || [1.2, 1.2];
  const main = road(trunk, { ...o, cap: [cap[0], 0], arrow: 0 }), L0 = main.length;
  const arms = ends.map((e) => { const { to, into, pull, ...own } = e.isVector3 ? { to: e } : e; return road(link(j, dir, to, into, pull ?? o.pull ?? 0.45), { ...o, ...own, cap: [0, cap[1]], phase: (o.phase || 0) + L0 }); });
  const longest = Math.max(...arms.map((a) => a.length)), total = L0 + longest, tip = main.uniforms.uTip.value, all = [main, ...arms];
  const object = new T.Group(); object.add(...all.map((a) => a.object));
  const api = {
    object, main, arms, length: total, joint: j,
    grow(k) { k = clamp(k); const s = k * (total + tip * 1.02), gk = clamp((1 - k) * 12) * clamp(k * 40); main.growTo(s, gk); arms.forEach((a) => a.growTo(Math.max(0, s - L0), gk)); return api; },
    tick(t) { all.forEach((a) => a.tick(t)); return api; },
    set(v) { all.forEach((a) => a.set(v)); return api; },
  };
  return api;
}
