// 616 | United States Army vehicles and weapons of the 2000s, drawn here from their published dimensions. No model is loaded.
//
//   ARMY.humvee(S, { x, z, y, ry, ... })       M1025: hard top, slanted back, a heavy machine gun on the roof ring
//   ARMY.sonic(S, { x, z, ry, aim, ... })      The Incredible Hulk's sonic cannon: a dish on the open bed of a Humvee. aim: [x, y, z] in the scene
//   ARMY.armoured(S, { x, z, ry, turret })     a four-wheeled armoured car of the V-150 kind
//   ARMY.apache(S, { x, y, z, ry, rx, rz })    AH-64A, rotors turning. y: of its belly
//     every one also takes
//       paint     'woodland' (green, brown and black) or one colour       ground: (x, z) => y, sets all four wheels on it
//       rx, rz    a tilt of its own      roll: metres up when it lies on its side or roof (with rz)
//       hits      [{ at: [x, y, z], r, push: [x, y, z] }] in its own frame: where it is stove in, and how far
//       crumple   0 to 1, bent all over       burnt  0 to 1, soot and rust       off  ['fl', 'fr', 'rl', 'rr'], wheels torn away
//       glass     false: windows out          gun    false: no gun on the roof     lights true: headlamps on       seed
//     and returns a THREE.Group in the scene with
//       .slots    { name: Object3D } places to hang something from, or stand somebody on: gunner, hood, roof, bed, tail
//       .muzzle   where its weapon points from, .size [width, height, length], .userData.kind
//   ARMY.wheel(S, { x, y, z, rx, ry, rz, burnt })            a loose wheel
//   ARMY.rifle()      M16A2       ARMY.launcher()     a six-shot 40 mm grenade launcher     both Groups that point along +z, grip at the origin
//   ARMY.camo         the woodland cloth: ARMY.camo.wear(material) -> a copy of that material in it, for uniforms
//
// All face +z, metres, y = 0 the ground. The same vehicle twice shares its geometry. One vehicle is four draws at most.
// Judged: the sonic cannon, from the film as far as it can be seen (a round dish of rings on a vehicle); no real one like it exists.
window.ARMY = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, floor, ceil, sqrt, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v));
  const hash = (a, b = 0, c = 0) => { const s = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - floor(s); }, sides = [-1, 1], cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const field = (x, y, s) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };

  // ---------------------------------------------------------------- surfaces
  // Patches of paint with soft-cornered outlines, repeating without a seam. big: a vehicle's (3 m a tile); small: cloth (.9 m a tile)
  const patches = small => once('camo' + small, () => {
    const N = small ? 256 : 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), K0 = small ? 5 : 4, wrap = (x, y, k, s) => { const u = x * k, v = y * k, m = q => ((q % k) + k) % k, i = floor(u), j = floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return lerp(lerp(hash(m(i), m(j), s), hash(m(i + 1), m(j), s), p), lerp(hash(m(i), m(j + 1), s), hash(m(i + 1), m(j + 1), s), p), q); };
    const col = small ? [[86, 98, 58], [92, 72, 48], [150, 140, 104], [38, 38, 32]] : [[78, 88, 60], [88, 70, 52], [78, 88, 60], [36, 37, 33]];
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const u = x / N, v = y / N, w = (s, k) => wrap(u, v * (small ? 1.6 : 1) % 1, k, s) * .72 + wrap(u, v, k * 3, s + 9) * .28; let q = col[0]; if (w(1, K0) > .56) q = col[1]; if (small && w(2, K0) > .6) q = col[2]; if (w(3, K0 + 1) > (small ? .63 : .62)) q = col[3]; const n = .93 + .1 * hash(x, y); im.data[i] = q[0] * n; im.data[i + 1] = q[1] * n; im.data[i + 2] = q[2] * n; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); return K.shared(K.tex(c, true));
  });
  const grime = () => once('grime', () => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const f = k => { const u = x / N * k, v = y / N * k; const a = field(u, v, k), b = field(u - k, v, k), s = x / N; return lerp(a, b, s); }, n = f(6) * .5 + f(17) * .3 + hash(x, y) * .2, q = 255 * (.66 + .36 * n); im.data[i] = im.data[i + 1] = im.data[i + 2] = q; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return K.shared(K.tex(c, true)); });
  const mats = {
    paint: (o = {}) => once('paint' + (o.paint || 'woodland') + !!o.burnt, () => K.shared(K.mat({ map: o.burnt || o.paint && o.paint !== 'woodland' ? grime() : patches(false), vertexColors: true, roughness: o.burnt ? .96 : .82, metalness: o.burnt ? .15 : .02, side: T.DoubleSide }))),
    dark: () => once('dark', () => K.shared(K.mat({ map: grime(), vertexColors: true, roughness: .84, metalness: .1, side: T.DoubleSide }))),
    glass: () => once('glass', () => K.shared(K.mat({ color: '#1b2326', roughness: .08, metalness: .45, envMapIntensity: 1.3, side: T.DoubleSide }))),
    lamp: on => once('lamp' + !!on, () => K.shared(K.mat({ vertexColors: true, roughness: .15, metalness: .3, emissive: on ? '#ffe9bd' : '#000000', emissiveIntensity: on ? 2.4 : 0 }))),
  };
  // Woodland cloth over a figure's own material: the pattern is laid on by where the cloth is in the world, so seams between parts match and
  // no two men wear the same patches. Made for stills: on a figure that walks, the pattern would stay behind.
  const camo = {
    get map() { return patches(true); },
    wear(m, k = 1) { return once('wear' + m.uuid + k, () => { const n = m.clone(); if (m.defines) n.defines = { ...m.defines }; const was = m.onBeforeCompile, key = m.customProgramCacheKey; n.color.set('#ffffff'); n.roughness = .92; n.metalness = 0;
      n.onBeforeCompile = Object.assign(function (s, r) {
        was?.call(this, s, r); s.uniforms.camoT = { value: patches(true) };
        s.vertexShader = 'varying vec3 vCamo;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCamo = (modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = 'varying vec3 vCamo; uniform sampler2D camoT;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 q = vCamo * ${(1.25 * k).toFixed(2)}, w = pow(abs(normalize(cross(dFdx(vCamo), dFdy(vCamo)))), vec3(6.)); w /= w.x + w.y + w.z;
  diffuseColor.rgb *= (texture2D(camoT, q.zy).rgb * w.x + texture2D(camoT, q.xz).rgb * w.y + texture2D(camoT, q.xy).rgb * w.z) * 1.12; }`);
      }, { batchSafe: true, prev: was });   // read in world space only, so lib.js may draw a squad's cloth in one go
      n.customProgramCacheKey = () => key.call(m) + 'camo' + k; return K.shared(n); }); },
  };

  // ---------------------------------------------------------------- a body in flat faces, one list for each surface
  class Body {
    constructor() { this.L = { paint: [[], [], []], dark: [[], [], []], glass: [[], [], []], lamp: [[], [], []] }; this.on = 'paint'; this.k = [1, 1, 1]; this.m = new T.Matrix4(); }
    ink(on, h = '#ffffff', v = 1) { this.on = on; const c = new T.Color(h); this.k = [c.r * v, c.g * v, c.b * v]; return this; }
    at(x, y, z, r, f) { const o = this.m; this.m = o.clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...(r || [0, 0, 0]), 'YXZ')), V(1, 1, 1))); f(this); this.m = o; return this; }
    tri(a, b, c, na, nb, nc) { const A = V(...a).applyMatrix4(this.m), B = V(...b).applyMatrix4(this.m), D = V(...c).applyMatrix4(this.m), n = B.clone().sub(A).cross(D.clone().sub(A)); if (n.lengthSq() < 1e-12) return; n.normalize(); const [P, N, C] = this.L[this.on], f = q => q ? V(...q).transformDirection(this.m) : n; for (const [p, q] of [[A, f(na)], [B, f(nb)], [D, f(nc)]]) { P.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); C.push(...this.k); } }
    quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); return this; }
    box(x0, y0, z0, x1, y1, z1) { const a = [x0, y0, z1], b = [x1, y0, z1], c = [x1, y0, z0], d = [x0, y0, z0], e = [x0, y1, z1], f = [x1, y1, z1], g = [x1, y1, z0], h = [x0, y1, z0]; return this.quad(a, b, f, e).quad(b, c, g, f).quad(c, d, h, g).quad(d, a, e, h).quad(e, f, g, h).quad(d, c, b, a); }
    // a flat shape [z, y] standing at x(z, y), seen from outside on side s
    side(P, x, s) { for (const [a, b, c] of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), [])) { const q = [a, b, c].map(i => [s * x(P[i][0], P[i][1]), P[i][1], P[i][0]]); const w = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1]) > 0; (w === s > 0) ? this.tri(q[0], q[2], q[1]) : this.tri(...q); } return this; }
    rod(a, b, r0, r1 = r0, n = 8, cap = true) { const A = V(...a), B = V(...b), d = B.clone().sub(A).normalize(), e = V().crossVectors(d, abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), f = d.clone().cross(e), p = (c, r, t) => c.clone().addScaledVector(e, cos(t) * r).addScaledVector(f, sin(t) * r).toArray(), N = t => e.clone().multiplyScalar(cos(t)).addScaledVector(f, sin(t)).toArray();
      for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, u = (i + 1) / n * 2 * PI; this.tri(p(A, r0, t), p(A, r0, u), p(B, r1, u), N(t), N(u), N(u)); this.tri(p(A, r0, t), p(B, r1, u), p(B, r1, t), N(t), N(u), N(t)); if (cap) { this.tri(A.toArray(), p(A, r0, u), p(A, r0, t)); this.tri(B.toArray(), p(B, r1, t), p(B, r1, u)); } } return this; }
    tube(P, r, n = 6) { for (let i = 0; i + 1 < P.length; i++) this.rod(P[i], P[i + 1], r, r, n, false); return this; }
    // turned about the local z axis: [radius, z] from back to front
    turn(prof, n = 20) { for (let i = 0; i + 1 < prof.length; i++) { const [r0, z0] = prof[i], [r1, z1] = prof[i + 1], l = hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l; for (let j = 0; j < n; j++) { const t = j / n * 2 * PI, u = (j + 1) / n * 2 * PI, p = (r, a, z) => [cos(a) * r, sin(a) * r, z], N = a => [cos(a) * nr, sin(a) * nr, nz]; this.tri(p(r0, t, z0), p(r0, u, z0), p(r1, u, z1), N(t), N(u), N(u)); this.tri(p(r0, t, z0), p(r1, u, z1), p(r1, t, z1), N(t), N(u), N(t)); } } return this; }
    // a skin over ribs along z: { z, y, w, h, p } half sizes, p 2 round to 5 square; a rib may be a list of [x, y] instead
    loft(ribs, n = 16, smooth = true) {
      const ring = r => r.pts ? r.pts.map(p => [p[0], p[1], r.z]) : Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI + PI / n, c = cos(a), s = sin(a), e = 2 / (r.p || 2.6); return [Math.sign(c) * abs(c) ** e * r.w + (r.x || 0), r.y + Math.sign(s) * abs(s) ** e * r.h, r.z]; });
      const R = ribs.map(ring), m = R[0].length, nor = R.map((q, i) => q.map((p, j) => { const a = V(...q[(j + m - 1) % m]), b = V(...q[(j + 1) % m]), c = V(...R[max(0, i - 1)][j]), d = V(...R[min(R.length - 1, i + 1)][j]); return b.sub(a).cross(d.sub(c)).normalize().toArray(); }));
      for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, a = R[i][j], b = R[i][k], c = R[i + 1][k], d = R[i + 1][j]; const f = smooth ? [nor[i][j], nor[i][k], nor[i + 1][k], nor[i + 1][j]] : []; this.tri(a, b, c, f[0], f[1], f[2]); this.tri(a, c, d, f[0], f[2], f[3]); }
      const cap = (q, back) => { const c = q.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, p[2]], [0, 0, 0]); for (let j = 0; j < m; j++) { const a = q[j], b = q[(j + 1) % m]; back ? this.tri(c, b, a) : this.tri(c, a, b); } }; cap(R[0], ribs[0].z < ribs[1].z); cap(R[m && R.length - 1], ribs[0].z > ribs[1].z); return this;
    }
    // Bent, stove in, burnt: every corner moves by where it is, so faces that met still meet.
    ruin({ hits = [], crumple = 0, burnt = 0, seed = 1 }) {
      if (hits.length || crumple) for (const L of Object.values(this.L)) { const [P, N, C] = L, p = [], n = [], c = [], mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
        const go = (A, B, D, na, nb, nd, k, deep) => { const e = [[A, B], [B, D], [D, A]].map(([a, b]) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])), big = e.indexOf(max(...e)), m = [0, 1, 2].map(i => (A[i] + B[i] + D[i]) / 3), near = hits.some(h => hypot(m[0] - h.at[0], m[1] - h.at[1], m[2] - h.at[2]) < h.r * 1.4 + e[big] / 2); if (deep < 7 && e[big] > (near ? .17 : crumple > .2 ? .42 : 9)) { if (big === 0) { const q = mid(A, B), w = mid(na, nb); go(A, q, D, na, w, nd, k, deep + 1); go(q, B, D, w, nb, nd, k, deep + 1); } else if (big === 1) { const q = mid(B, D), w = mid(nb, nd); go(A, B, q, na, nb, w, k, deep + 1); go(A, q, D, na, w, nd, k, deep + 1); } else { const q = mid(D, A), w = mid(nd, na); go(A, B, q, na, nb, w, k, deep + 1); go(q, B, D, w, nb, nd, k, deep + 1); } return; } p.push(...A, ...B, ...D); n.push(...na, ...nb, ...nd); c.push(...k, ...k, ...k); };
        for (let i = 0; i < P.length; i += 9) go(P.slice(i, i + 3), P.slice(i + 3, i + 6), P.slice(i + 6, i + 9), N.slice(i, i + 3), N.slice(i + 3, i + 6), N.slice(i + 6, i + 9), C.slice(i, i + 3), 0);
        const bent = new Uint8Array(p.length / 9); for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], f = s => (field(x * 2.6 + z * 1.9 + s, y * 2.9 + z * 1.3 - x, seed + s) - .5); let dx = f(1) * crumple * .34, dy = f(2) * crumple * .26 - crumple * .1 * max(0, y - 1.1), dz = f(3) * crumple * .3; for (const h of hits) { const d = hypot(x - h.at[0], y - h.at[1], z - h.at[2]) / h.r; if (d < 1.4) { const k = max(0, 1 - d / 1.4) ** 1.2, w = (field(x * 7 + z * 5, y * 7 - z * 4, seed + 5) - .5) * h.r * .4 * k; dx += h.push[0] * k + w; dy += h.push[1] * k + w * .7; dz += h.push[2] * k - w; } } if (abs(dx) + abs(dy) + abs(dz) > .008) bent[i / 9 | 0] = 1; p[i] += dx; p[i + 1] += dy; p[i + 2] += dz; }
        for (let t = 0; t < bent.length; t++) if (bent[t]) { const o = t * 9, a = V(p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]).cross(V(p[o + 6] - p[o], p[o + 7] - p[o + 1], p[o + 8] - p[o + 2])).normalize(); for (let j = 0; j < 9; j += 3) { n[o + j] = a.x; n[o + j + 1] = a.y; n[o + j + 2] = a.z; } } L[0] = p; L[1] = n; L[2] = c; }
      if (burnt) for (const [on, [P, , C]] of Object.entries(this.L)) for (let i = 0; i < P.length; i += 3) { const q = field(P[i] * 1.7 + P[i + 2] * 1.3, P[i + 1] * 2.1 + P[i], seed + 7), f = field(P[i] * 5, P[i + 1] * 5 + P[i + 2] * 4, seed), k = clamp(burnt * 1.35 - .5 * q, 0, 1), u = clamp((f - .5) / .22, 0, 1), r = [lerp(.05, .2, u * u), lerp(.047, .115, u * u), lerp(.044, .072, u * u)]; for (let j = 0; j < 3; j++) C[i + j] = lerp(C[i + j] * (on === 'paint' ? .3 : 1), r[j], k); } return this;
    }
    geo(on) { const [P, N, C] = this.L[on]; if (!P.length) return null; const g = new T.BufferGeometry(), U = []; for (let i = 0; i < P.length; i += 9) { const n = [0, 1, 2].map(j => abs(N[i + j] + N[i + 3 + j] + N[i + 6 + j])), a = n[1] > n[0] && n[1] > n[2] ? [0, 2] : n[0] > n[2] ? [2, 1] : [0, 1]; for (let j = 0; j < 9; j += 3) U.push(P[i + j + a[0]] / 3, P[i + j + a[1]] / 3); } for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(v, s)); g.computeBoundingSphere(); return K.shared(g); }
  }

  // ---------------------------------------------------------------- parts
  const RUBBER = '#26262a', STEEL = '#4c4e4d', OD = '#4d5239';
  function wheel(b, r = .47, w = .31, lugs = 22) {     // its axle along z, the outside at +z
    b.ink('dark', RUBBER).turn([[r * .56, -w / 2], [r * .9, -w / 2], [r * .985, -w * .36], [r, 0], [r * .985, w * .36], [r * .9, w / 2], [r * .56, w / 2], [r * .54, w * .3]], 22);
    b.ink('dark', '#1d1d20'); for (let i = 0; i < lugs; i++) { const a = i / lugs * 2 * PI; for (const s of sides) b.at(cos(a + s * .06) * r, sin(a + s * .06) * r, s * w * .27, [0, 0, a], q => q.box(-.012, -r * .06, -w * .2, .018, r * .06, w * .2)); }
    b.ink('paint', '#c9c9bf').turn([[.001, w * .17], [r * .2, w * .2], [r * .22, w * .1], [r * .42, w * .02], [r * .5, w * .3], [r * .57, w * .34]], 18); b.ink('dark', STEEL).rod([0, 0, w * .1], [0, 0, w * .36], r * .13, r * .1, 10); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.rod([cos(a) * r * .32, sin(a) * r * .32, 0], [cos(a) * r * .32, sin(a) * r * .32, w * .14], .015, .015, 6); }
  }
  const wheels = (b, at, r, w, off, lugs) => { for (const [k, x, z] of at) if (!off.includes(k)) b.at(x, r, z, [0, x > 0 ? PI / 2 : -PI / 2, 0], q => wheel(q, r, w, lugs)); else b.ink('dark', STEEL).rod([x * .55, r, z], [x * .98, r - .03, z], .07, .06, 8); };
  function fifty(b) {                                  // M2, the gun on the ring; barrel along +z from the origin
    b.ink('dark', '#2b2d2e').box(-.055, -.08, -.3, .055, .08, .36).rod([0, .02, .36], [0, .02, .6], .042, .042, 8).rod([0, .02, .6], [0, .02, 1.36], .017, .015, 7).rod([0, .02, 1.3], [0, .02, 1.36], .024, .024, 7).box(-.08, .08, -.1, .07, .1, .14); for (const s of sides) b.rod([s * .05, -.06, -.3], [s * .05, .06, -.36], .014); b.ink('paint', '#bdbdb0').box(.07, -.1, -.12, .24, .1, .16); b.ink('dark', '#2b2d2e').rod([0, -.08, .05], [0, -.34, .05], .035, .05, 8);
  }
  const jerry = (b, x, y, z) => b.at(x, y, z, 0, q => { q.ink('paint', '#d8d8c8').box(-.17, 0, -.08, .17, .44, .08); q.ink('dark', STEEL).tube([[-.1, .44, 0], [-.1, .5, 0], [.1, .5, 0], [.1, .44, 0]], .012, 5); });

  // ---------------------------------------------------------------- the Humvee: 4.6 m long, 2.16 m wide, 3.3 m between the axles
  const HX = 1.06, AXF = 1.62, AXR = -1.68;
  function humvee(o) {
    const b = new Body(), open = o.kind === 'sonic', off = o.off || [], win = o.glass !== false;
    // lower sides with their wheel arches, then the liners behind them
    const low = [[-2.28, .86], [-2.28, 1.28], [1, 1.28], [1.02, 1.2], [2.16, 1.03], [2.24, .98], [2.24, .74], [2.14, .7], [2.05, .98], [1.92, 1.06], [1.32, 1.06], [1.19, .98], [1.06, .58], [-1.1, .58], [-1.25, .98], [-1.38, 1.06], [-1.98, 1.06], [-2.11, .98], [-2.2, .78]];
    for (const s of sides) { b.ink('paint').side(low, () => HX, s); b.ink('dark', '#1e1f1f'); const arch = [low.slice(7, 14), low.slice(13, 19).concat([low[0]])]; for (const A of arch) for (let i = 0; i + 1 < A.length; i++) { const [p, q] = [A[i], A[i + 1]]; b.quad([s * HX, p[1], p[0]], [s * HX, q[1], q[0]], [s * .56, q[1], q[0]], [s * .56, p[1], p[0]]); } b.quad([s * .56, .5, 2.2], [s * .56, .5, -2.25], [s * .56, 1.1, -2.25], [s * .56, 1.1, 2.2]);
      b.ink('paint', '#d9d9d0').box(s > 0 ? HX : -HX - .035, .56, -1.08, s > 0 ? HX + .035 : -HX, .64, 1.04); }     // the rocker rail
    // front: hood with its raised middle and louvre, grille, lamps, bumper
    b.ink('paint'); const H0 = [1.3, 1], H1 = [1.09, 2.2], hood = (x0, x1, a, c) => b.quad([x0, a[0], a[1]], [x0, c[0], c[1]], [x1, c[0], c[1]], [x1, a[0], a[1]]); b.quad([-HX, 1.28, 1], [-HX, 1.03, 2.16], [-.72, 1.06, 2.2], [-.72, 1.29, 1]); b.quad([.72, 1.29, 1], [.72, 1.06, 2.2], [HX, 1.03, 2.16], [HX, 1.28, 1]); hood(-.68, .68, [1.36, .98], [1.14, 2.18]); for (const s of sides) b.quad([s * .72, 1.29, 1], [s * .72, 1.06, 2.2], [s * .68, 1.14, 2.18], [s * .68, 1.36, .98]);
    b.ink('dark', '#232524').box(-.36, 1.215, 1.42, .36, 1.285, 1.86); b.ink('paint'); for (let i = 0; i < 7; i++) b.at(0, 1.292 - i * .012, 1.46 + i * .062, [.45, 0, 0], q => q.box(-.36, 0, -.02, .36, .012, .035));
    b.ink('paint').box(-HX, .74, 2.14, HX, 1.06, 2.22); b.ink('dark', '#151616').box(-.46, .72, 2.2, .46, 1.05, 2.232); b.ink('paint', '#eeeee6'); for (let i = 0; i < 8; i++) b.box(-.47 + i * .125, .71, 2.2, -.41 + i * .125, 1.06, 2.262); for (const y of [.71, 1.02]) b.box(-.47, y, 2.2, .47, y + .05, 2.262);
    for (const s of sides) { b.at(s * .7, .9, 2.23, 0, q => { q.ink('paint', '#cfcfc4').turn([[.13, 0], [.13, .035], [.105, .045]], 16); q.ink('lamp', '#dfe5e2').turn([[.105, .02], [.07, .05], [.001, .058]], 16); }); b.at(s * .94, .9, 2.23, 0, q => { q.ink('lamp', '#c2691f').turn([[.05, 0], [.05, .02], [.001, .035]], 10); }); }
    b.ink('paint', '#c4c4b8').box(-.98, .56, 2.24, .98, .72, 2.36); b.ink('dark', STEEL); for (const s of sides) b.tube([[s * .5, .58, 2.36], [s * .5, .56, 2.45], [s * .5, .66, 2.45], [s * .5, .66, 2.36]], .02, 6); b.box(-.4, .5, 1.6, .4, .62, 2.3);
    // the cab: windscreen in two flat panes, leaning sides, doors with their pressed crosses
    const back = open ? -.42 : -1.18, tail = -2.26, top = 1.82, X = y => lerp(HX - .02, .88, clamp((y - 1.28) / .54, 0, 1)), W0 = [1.33, .97], W1 = [top, .56];
    b.ink('paint'); const strip = (x0, x1, t0, t1, d = 0) => { const P = (x, t) => [x * lerp(1, .87, t), lerp(W0[0], W1[0], t), lerp(W0[1], W1[1], t) + d]; return [P(x0, t0), P(x1, t0), P(x1, t1), P(x0, t1)]; };
    b.quad(...strip(-1, 1, 0, .12)); b.quad(...strip(-1, 1, .88, 1)); for (const [p, q] of [[-1, -.93], [-.05, .05], [.93, 1]]) b.quad(...strip(p, q, .1, .9)); if (win) { b.ink('glass'); b.quad(...strip(-.93, -.05, .12, .88, -.02)); b.quad(...strip(.05, .93, .12, .88, -.02)); } b.ink('paint').quad([-1, 1.28, 1], [1, 1.28, 1], [1, 1.34, .97], [-1, 1.34, .97]);
    const up = open ? [[.97, 1.28], [.56, top], [back, top], [back, 1.28]] : [[.97, 1.28], [.56, top], [back, top], [tail, 1.3], [tail, 1.28]];
    const panes = open ? [[[.78, 1.36], [.5, 1.74], [-.32, 1.74], [-.32, 1.36]]] : [[[.78, 1.36], [.5, 1.74], [.02, 1.74], [.02, 1.36]], [[-.1, 1.36], [-.1, 1.74], [-.92, 1.74], [-.92, 1.36]]];
    for (const s of sides) { const frame = panes.map(P => P.slice()); // the leaning side round its windows, in strips
      b.ink('paint'); const zs = open ? [back, -.32, .78, .97] : [-.92, -.1, .02, .78, .97], f = z => z > .56 ? lerp(top, 1.28, (z - .56) / .41) : z < back ? lerp(top, 1.3, (back - z) / (back - tail)) : top;
      b.side([[.97, 1.28], [.78, 1.36], [open ? -.32 : -.92, 1.36], [open ? back : -.92, 1.28]], (z, y) => X(y), s); b.side([[.97, 1.28], [.56, top], [.5, 1.74], [.78, 1.36]], (z, y) => X(y), s); b.side([[.56, top], [open ? back : -.92, top], [open ? -.32 : -.92, 1.74], [.5, 1.74]], (z, y) => X(y), s); if (open) b.side([[-.32, 1.36], [-.32, 1.74], [back, top], [back, 1.28]], (z, y) => X(y), s); else { b.side([[.02, 1.36], [.02, 1.74], [-.1, 1.74], [-.1, 1.36]], (z, y) => X(y), s); b.side([[-.92, 1.28], [-.92, top], [back, top], [tail, 1.3], [tail, 1.28]], (z, y) => X(y), s); }
      if (win) { b.ink('glass'); for (const P of panes) b.side(P, (z, y) => X(y) - .02, s); }
      b.ink('dark', '#17181a'); for (const z of open ? [.92, -.36] : [.92, -.02, -.98]) b.box(s > 0 ? HX - .004 : -HX - .006, .68, z - .008, s > 0 ? HX + .006 : -HX + .004, 1.28, z + .008);
      b.ink('paint', '#e6e6dc'); for (const [a, c] of open ? [[-.3, .86]] : [[.04, .86], [-.92, -.08]]) for (const e of [0, 1]) b.rod([s * (HX + .002), e ? .72 : 1.22, a + .06], [s * (HX + .002), e ? 1.22 : .72, c - .06], .022, .022, 4); for (const z of open ? [-.2] : [.12, -.82]) b.ink('dark', STEEL).box(s > 0 ? HX : -HX - .03, 1.17, z, s > 0 ? HX + .03 : -HX, 1.2, z + .14);
      b.ink('dark', STEEL).tube([[s * 1.03, 1.3, .86], [s * 1.24, 1.42, .92], [s * 1.24, 1.62, .92]], .014, 5); b.ink('paint', '#cfcfc4').box(s * 1.24 - .09, 1.42, .9, s * 1.24 + .09, 1.68, .93); }
    b.ink('paint').quad([-.88, top, .56], [.88, top, .56], [.88, top, back], [-.88, top, back]); for (const x of [-.55, 0, .55]) b.box(x - .03, top, back + .1, x + .03, top + .018, .5);
    if (!open) { b.quad([-.88, top, back], [.88, top, back], [X(1.3), 1.3, tail], [-X(1.3), 1.3, tail]); b.at(0, (top + 1.3) / 2 + .015, (back + tail) / 2, [-atan2(top - 1.3, back - tail), 0, 0], q => { q.ink('dark', '#1a1b1c').box(-.8, -.004, -.5, -.785, .012, .5); q.box(.785, -.004, -.5, .8, .012, .5); q.ink('paint', '#d6d6ca').box(-.3, 0, -.05, .3, .03, .03); }); }
    else { b.quad([X(1.28), 1.28, back], [-X(1.28), 1.28, back], [-.88, top, back], [.88, top, back]); b.ink('glass').quad([.5, 1.42, back - .012], [-.5, 1.42, back - .012], [-.47, 1.7, back - .012], [.47, 1.7, back - .012]); }
    // tail: gate, lamps, pintle; the bed of the open one
    b.ink('paint').box(-HX, .86, -2.3, HX, 1.28, -2.27); b.ink('paint', '#dcdcd0'); for (const x of [-.7, -.35, 0, .35, .7]) b.box(x - .035, .9, -2.325, x + .035, 1.25, -2.3); for (const s of sides) { b.ink('lamp', '#7a1512').box(s * .93 - .06, .96, -2.325, s * .93 + .06, 1.04, -2.3); b.ink('dark', RUBBER).box(s * .82 - .17, .42, -2.24, s * .82 + .17, .8, -2.22); } b.ink('dark', STEEL).box(-.75, .6, -2.4, .75, .72, -2.28); b.rod([0, .62, -2.38], [0, .62, -2.52], .05, .04, 8);
    if (open) { b.ink('paint', '#b9b9aa').quad([-1.02, .92, back], [1.02, .92, back], [1.02, .92, -2.27], [-1.02, .92, -2.27]); for (const s of sides) b.quad([s * 1.02, .92, back], [s * 1.02, .92, -2.27], [s * 1.02, 1.28, -2.27], [s * 1.02, 1.28, back]); b.ink('paint'); for (const s of sides) b.box(s > 0 ? 1.0 : -1.08, 1.26, -2.3, s > 0 ? 1.08 : -1.0, 1.31, back); }
    b.ink('dark', '#1b1c1c').box(-.55, .42, -2.1, .55, .56, 2.05); for (const z of [AXF, AXR]) b.rod([-.8, .47, z], [.8, .47, z], .06, .06, 8); b.rod([.5, .5, -.3], [.62, .5, -1.1], .06, .06, 8);
    wheels(b, [['fl', .92, AXF], ['fr', -.92, AXF], ['rl', .92, AXR], ['rr', -.92, AXR]], .47, .31, off);
    b.ink('dark', '#2b2d2e').rod([-.9, 1.28, -2.1], [-.94, 3.1, -2.24], .012, .005, 5); if (!open) jerry(b, .72, .9, -2.44);
    // a snorkel's stub and the ring with its gun and shields
    b.ink('paint').rod([-.86, 1.24, 1.12], [-.86, 1.46, 1.12], .06, .06, 10);
    if (!open) b.at(0, top, -.3, 0, q => { q.at(0, 0, 0, [-PI / 2, 0, 0], r => { r.ink('dark', STEEL).turn([[.46, 0], [.56, .0], [.56, .07], [.46, .07], [.46, 0]], 22); }); q.ink('dark', '#0e0f0f').at(0, .015, 0, [-PI / 2, 0, 0], r => r.turn([[.46, 0], [.001, 0]], 22)); q.ink('paint').at(0, .03, -.6, [-1.05, 0, 0], r => r.box(-.46, 0, -.02, .46, .86, .02));
      if (o.gun !== false) q.at(0, 0, 0, [0, o.turret || 0, 0], r => { r.ink('paint'); r.quad([-.5, .06, .5], [-.12, .06, .6], [-.12, .5, .53], [-.46, .5, .44]); r.quad([.12, .06, .6], [.5, .06, .5], [.46, .5, .44], [.12, .5, .53]); r.at(0, .4, .42, [-(o.lift || 0), 0, 0], fifty); }); });
    return b;
  }
  // the dish: rings of emitters round a horn, on a yoke that turns and nods
  function dish(b, az, el) {
    b.ink('dark', '#3a3d3a').box(-.42, .92, -1.7, .42, 1.12, -.9); b.ink('paint', '#d8d8cc').box(-.95, .93, -.88, -.3, 1.5, -.48).box(.3, .93, -.88, .95, 1.42, -.48); b.ink('dark', '#1b1c1d'); for (let i = 0; i < 6; i++) b.box(.36, 1.0 + i * .06, -.89, .88, 1.03 + i * .06, -.882);
    b.at(0, 1.12, -1.32, [0, az, 0], y => {
      y.at(0, 0, 0, [-PI / 2, 0, 0], q => { q.ink('dark', STEEL).turn([[.36, 0], [.36, .1], [.24, .16], [.2, .42], [.001, .42]], 18); }); y.ink('paint', '#cacabd').box(-.72, .36, -.1, .72, .48, .1); for (const s of sides) y.box(s * .72 - .05, .36, -.12, s * .72 + .05, 1.12, .12);
      y.at(0, 1.02, 0, [-el, 0, 0], d => {
        d.ink('dark', STEEL).rod([-.74, 0, 0], [.74, 0, 0], .06, .06, 10); d.ink('paint', '#c6c6ba').turn([[.001, -.62], [.3, -.62], [.34, -.56], [.34, -.2], [.62, -.06], [1.02, .2], [1.07, .22], [1.07, .29]], 32); d.ink('dark', '#6c6f68').turn([[1.07, .29], [1.01, .29], [.96, .2], [.56, 0], [.3, -.06], [.001, -.06]], 32);
        for (const [r, z] of [[.88, .155], [.7, .075], [.52, .0], [.36, -.03]]) { d.ink('dark', '#25282a').turn([[r + .05, z], [r + .05, z + .06], [r - .04, z + .045], [r - .04, z - .02]], 32); const n = Math.round(r * 26); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; d.ink('dark', '#8c9088').at(cos(a) * r, sin(a) * r, z + .05, 0, q => q.rod([0, 0, 0], [0, 0, .035], .024, .016, 6)); } }
        d.ink('dark', '#2c2f31').turn([[.2, -.06], [.17, .16], [.12, .3], [.2, .46], [.17, .465], [.08, .3], [.001, .28]], 20); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + PI / 2; d.ink('dark', STEEL).rod([cos(a) * .98, sin(a) * .98, .25], [cos(a) * .15, sin(a) * .15, .44], .018, .018, 6); } for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; d.ink('paint', '#b5b5a8').at(0, 0, 0, [0, 0, a], q => q.quad([.34, -.02, -.4], [.34, .02, -.4], [.98, .02, .16], [.98, -.02, .16])); }
        d.ink('dark', '#1c1d1f').tube([[.2, -.2, -.6], [.3, -.6, -.7], [.36, -.95, -.4], [.3, -1.0, .1]], .035, 7).tube([[-.2, -.2, -.6], [-.34, -.62, -.66], [-.36, -.95, -.3]], .03, 7); }); });
  }

  // ---------------------------------------------------------------- the armoured car: 5.7 m long, 2.26 m wide, 2.5 m to the turret's top
  function armoured(o) {
    const b = new Body(), rib = (z, w, y0, y1, k = .7) => ({ z, pts: [[-w * .5, y0], [w * .5, y0], [w * .96, lerp(y0, y1, .34)], [w, lerp(y0, y1, .46)], [w * k, y1], [-w * k, y1], [-w, lerp(y0, y1, .46)], [-w * .96, lerp(y0, y1, .34)]] });
    b.ink('paint').loft([rib(-2.84, .86, .92, 1.62), rib(-2.55, 1.02, .66, 1.86), rib(-1.2, 1.12, .54, 1.96), rib(.75, 1.13, .54, 1.98), rib(1.3, 1.1, .56, 1.9), rib(1.95, 1.0, .64, 1.44, .74), rib(2.7, .84, .84, 1.24, .8)], 8, false);
    for (const s of sides) { for (const z of [1.38, -1.3]) b.ink('dark', '#171818').at(s * .93, .74, z, [0, s * PI / 2, 0], q => q.turn([[.66, .16], [.66, .2], [.001, .2]], 20)); for (const [z, y] of [[.62, 1.6], [-.1, 1.62], [-.8, 1.62], [-1.6, 1.58]]) { b.ink('paint', '#c9c9bd').at(s * .955, y, z, [0, 0, s * .35], q => q.box(-.03, -.08, -.13, .03, .08, .13)); b.ink('glass').at(s * .955, y, z, [0, 0, s * .35], q => q.box(s > 0 ? .028 : -.036, -.05, -.1, s > 0 ? .036 : -.028, .05, .1)); }
      b.ink('dark', '#1c1d1d').box(s > 0 ? 1.09 : -1.125, .72, -.42, s > 0 ? 1.125 : -1.09, .75, .3); b.ink('paint', '#dcdccf').at(s * 1.115, 1.2, -.05, 0, q => q.box(-.02, -.42, -.32, .02, .18, .32)); b.ink('dark', STEEL).tube([[s * 1.12, 1.5, .9], [s * 1.2, 1.52, .9], [s * 1.2, 1.52, -.9], [s * 1.12, 1.5, -.9]], .015, 5); }
    b.ink('glass'); for (const x of [-.52, .0, .52]) b.at(x, 1.7, 1.6, [-.95 + PI / 2 - .62, 0, 0], q => q.box(-.19, -.09, .0, .19, .09, .05)); for (const s of sides) b.at(s * .56, 1.13, 2.66, 0, q => { q.ink('paint', '#cfcfc4').turn([[.12, 0], [.12, .08], [.1, .09]], 14); q.ink('lamp', '#dfe5e2').turn([[.1, .07], [.001, .11]], 14); });
    b.ink('dark', STEEL).box(-.7, .74, 2.66, .7, .84, 2.86); for (const s of sides) b.tube([[s * .62, .76, 2.86], [s * .62, .76, 2.95], [s * .62, .88, 2.95], [s * .62, .88, 2.82]], .025, 6); b.tube([[-.7, 1.5, 1.98], [-.2, 1.47, 2.06], [.4, 1.49, 2.0], [.72, 1.5, 1.94]], .02, 6);
    b.ink('paint', '#c8c8bc').box(-.55, 1.97, -2.2, .55, 2.02, -1.3); b.ink('dark', '#141515'); for (let i = 0; i < 8; i++) b.box(-.5, 2.02, -2.15 + i * .1, .5, 2.03, -2.1 + i * .1); jerry(b, -.8, 1.55, -2.72); jerry(b, .8, 1.55, -2.72);
    b.at(0, 1.98, -.15, [0, o.turret || 0, 0], t => { t.ink('paint').at(0, 0, 0, [-PI / 2, 0, 0], q => q.turn([[.82, 0], [.82, .08], [.62, .5], [.001, .53]], 10)); t.box(-.22, .1, .5, .22, .42, .86); t.ink('dark', '#2b2d2e').rod([-.02, .26, .8], [-.02, .27, 2.35], .045, .032, 9).rod([-.02, .27, 2.3], [-.02, .27, 2.5], .05, .05, 9).rod([.13, .24, .8], [.13, .24, 1.35], .02, .02, 7); t.ink('paint', '#cfcfc4').at(-.25, .5, -.15, [-PI / 2, 0, 0], q => q.turn([[.27, 0], [.27, .06], [.001, .1]], 14)); for (const s of sides) for (let i = 0; i < 3; i++) t.ink('dark', STEEL).at(s * .72, .25, .1 + i * .14, [-.7, s * .5, 0], q => q.rod([0, 0, 0], [0, 0, .24], .045, .045, 8)); t.ink('dark', '#2b2d2e').rod([.4, .4, -.4], [.42, 2.3, -.62], .011, .005, 5); });
    b.ink('dark', '#1b1c1c').box(-.5, .42, -2.3, .5, .6, 2.3); for (const z of [1.38, -1.3]) b.rod([-.85, .58, z], [.85, .58, z], .09, .09, 8); wheels(b, [['fl', .98, 1.38], ['fr', -.98, 1.38], ['rl', .98, -1.3], ['rr', -.98, -1.3]], .58, .36, o.off || [], 18); return b;
  }

  // ---------------------------------------------------------------- the Apache: 15 m of fuselage, a rotor 14.6 m across
  function apache() {
    const b = new Body(), G = '#ffffff', D = '#d2d2c8'; b.ink('paint', G);
    b.loft([{ z: 4.75, y: 1.18, w: .3, h: .3, p: 3 }, { z: 4.4, y: 1.24, w: .42, h: .44, p: 3 }, { z: 3.4, y: 1.4, w: .5, h: .66, p: 4 }, { z: 2.2, y: 1.52, w: .54, h: .8, p: 4 }, { z: .8, y: 1.72, w: .62, h: .98, p: 4 }, { z: -1.2, y: 1.82, w: .66, h: 1.02, p: 4 }, { z: -2.6, y: 1.92, w: .58, h: .82, p: 3.5 }, { z: -3.8, y: 2.0, w: .4, h: .52, p: 3 }, { z: -6.2, y: 2.12, w: .26, h: .36, p: 3 }, { z: -9.4, y: 2.24, w: .17, h: .26, p: 3 }], 20);
    // the two seats, the rear one higher, in flat panes between frames
    const can = [[3.72, 1.86, .34], [3.3, 2.34, .3], [2.3, 2.46, .33], [2.1, 2.82, .3], [.72, 2.9, .36], [.35, 2.68, .42]], base = z => lerp(2.5, 1.9, clamp((z - .3) / 3.4, 0, 1)); for (let i = 0; i + 1 < can.length; i++) { const [z0, y0, w0] = can[i], [z1, y1, w1] = can[i + 1]; b.ink('glass').quad([w0, y0, z0], [-w0, y0, z0], [-w1, y1, z1], [w1, y1, z1]); for (const s of sides) { b.ink('glass').quad([s * w0, y0, z0], [s * w1, y1, z1], [s * .54, base(z1), z1], [s * .5, base(z0), z0]); b.ink('paint', D).rod([s * w0, y0, z0], [s * w1, y1, z1], .035, .035, 5).rod([s * w1, y1, z1], [s * .54, base(z1), z1], .03, .03, 5); } b.ink('paint', D).rod([-w1, y1, z1], [w1, y1, z1], .035, .035, 5); }
    // nose: the sight in its drum, the night sensor on top; the chain gun below
    b.ink('paint', '#a9a99e').rod([-.36, .98, 4.86], [.36, .98, 4.86], .3, .3, 16); b.ink('glass').box(-.26, .84, 5.1, -.02, 1.12, 5.17); b.ink('dark', '#111213').rod([.16, .98, 5.05], [.16, .98, 5.17], .1, .1, 12); b.ink('paint', '#a9a99e').rod([0, 1.4, 4.6], [0, 1.66, 4.6], .17, .15, 12); b.ink('dark', '#2b2d2e').box(-.13, .42, 1.95, .13, .66, 2.75).rod([0, .52, 2.7], [0, .52, 3.75], .038, .034, 8).rod([0, .52, 3.6], [0, .52, 3.8], .055, .055, 8).box(-.2, .6, 2.1, .2, .84, 2.5);
    // engines beside the mast, with their cooled exhausts; the pylon and the mast
    for (const s of sides) { b.ink('paint', G).loft([{ z: .55, y: 2.62, w: .3, h: .3, p: 2.6, x: s * .92 }, { z: .2, y: 2.62, w: .4, h: .4, p: 2.8, x: s * .92 }, { z: -1.4, y: 2.62, w: .42, h: .44, p: 3, x: s * .94 }, { z: -2.5, y: 2.64, w: .34, h: .4, p: 3, x: s * .92 }], 14); b.ink('dark', '#161717').at(s * .92, 2.62, .56, 0, q => q.turn([[.26, 0], [.001, -.0]], 14)); b.at(s * 1.0, 2.68, -2.5, [0, PI + s * .35, 0], q => { q.ink('dark', '#2a2b2b'); q.box(-.28, -.3, 0, .28, .3, .4); }); b.ink('paint', D).box(s > 0 ? .5 : -.95, 2.4, -1.9, s > 0 ? .95 : -.5, 2.8, .1); }
    b.ink('paint', G).loft([{ z: .5, y: 2.8, w: .34, h: .3, p: 3 }, { z: -.4, y: 3.0, w: .46, h: .4, p: 3 }, { z: -1.6, y: 2.9, w: .42, h: .36, p: 3 }, { z: -2.8, y: 2.62, w: .26, h: .24, p: 3 }], 14); b.ink('dark', STEEL).rod([0, 3.3, -.45], [0, 3.96, -.45], .16, .13, 10).rod([0, 3.86, -.45], [0, 4.02, -.45], .38, .34, 14);
    // stub wings: a rack of four missiles inboard, a rocket pod outboard
    for (const s of sides) { b.ink('paint', G); const w = [[s * .6, 1.72, .5], [s * 2.62, 1.62, .32], [s * 2.62, 1.62, -.72], [s * .6, 1.72, -.95]], u = w.map(p => [p[0], p[1] + .14, p[2]]); b.quad(...u); b.quad(...w); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(w[i], w[j], u[j], u[i]); }
      b.ink('paint', D).box(s * 1.45 - .06, 1.35, -.5, s * 1.45 + .06, 1.66, .25).box(s * 2.32 - .06, 1.38, -.5, s * 2.32 + .06, 1.64, .25); for (const y of [1.28, .94]) for (const e of sides) { b.ink('paint', '#6f7263').rod([s * 1.45 + e * .17, y, -.72], [s * 1.45 + e * .17, y, .78], .088, .088, 10); b.ink('glass').at(s * 1.45 + e * .17, y, .78, 0, q => q.turn([[.088, 0], [.066, .07], [.001, .1]], 10)); }
      b.ink('paint', D).rod([s * 2.32, 1.16, -.85], [s * 2.32, 1.16, .72], .205, .205, 16); b.ink('dark', '#101111'); for (let r = 0; r < 3; r++) for (let i = 0; i < (r ? r * 6 : 1); i++) { const a = i / (r * 6 || 1) * 2 * PI; b.at(s * 2.32 + cos(a) * r * .075, 1.16 + sin(a) * r * .075, .724, 0, q => q.turn([[.03, 0], [.001, 0]], 6)); }
      b.ink('paint', D).rod([s * .6, 1.15, 1.35], [s * .98, .4, 1.62], .075, .06, 8); b.at(s * 1.04, .33, 1.68, [0, s * PI / 2, 0], q => wheel(q, .33, .22, 0)); }
    // tail: fin, stabilator, tail rotor, tail wheel
    b.ink('paint', G); for (const s of sides) b.side([[-8.5, 2.3], [-9.5, 2.1], [-10.3, 4.5], [-9.75, 4.5]], () => .1, s); b.quad([-.1, 4.5, -9.75], [.1, 4.5, -9.75], [.1, 4.5, -10.3], [-.1, 4.5, -10.3]); b.quad([-.1, 2.3, -8.5], [.1, 2.3, -8.5], [.1, 4.5, -9.75], [-.1, 4.5, -9.75]); b.quad([.1, 2.1, -9.5], [-.1, 2.1, -9.5], [-.1, 4.5, -10.3], [.1, 4.5, -10.3]); b.box(-1.7, 2.06, -10.1, 1.7, 2.14, -9.3); b.ink('dark', '#2b2d2e'); for (const a of [.3, .3 + 1.05, .3 + PI, .3 + PI + 1.05]) b.at(-.26, 4.1, -10, [a, 0, 0], q => q.box(-.015, 0, -.12, .015, 1.36, .12)); b.rod([-.3, 4.1, -10], [0, 4.1, -10], .1, .1, 8); b.rod([0, 2, -9.2], [0, 1.45, -9.75], .05, .05, 7); b.at(0, 1.35, -9.8, [0, PI / 2, 0], q => wheel(q, .2, .13, 0));
    b.ink('dark', '#1f2021'); for (let i = 0; i < 3; i++) b.at(-.02, 2.42 + .0 * i, -4.4 - i * 1.2, 0, q => q.box(-.02, 0, -.2, .02, .16, .05)); return b;
  }
  function rotor() {                                   // four blades, blurred: a clear disc with four darker arcs in it
    const t = once('rotor', () => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.translate(N / 2, N / 2); g.fillStyle = 'rgba(30,32,30,.1)'; g.beginPath(); g.arc(0, 0, N * .495, 0, 7); g.arc(0, 0, N * .04, 0, 7, true); g.fill(); for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) { const a = i * PI / 2 - j * .017; g.save(); g.rotate(a); g.fillStyle = `rgba(28,30,28,${j < 2 ? .5 : .16 * (1 - j / 12)})`; g.fillRect(N * .03, -N * .018, N * .465, N * .036); g.restore(); } return K.shared(K.tex(c, true)); });
    const m = new T.Mesh(once('disc', () => { const g = new T.CircleGeometry(7.3, 48); g.rotateX(-PI / 2); return K.shared(g); }), once('discM', () => K.shared(K.mat({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: .8 })))); m.name = 'Rotor'; m.renderOrder = 3; return m;
  }

  // ---------------------------------------------------------------- into the scene
  const SIZE = { humvee: [2.16, 1.9, 4.75], sonic: [2.16, 3.2, 4.75], armoured: [2.26, 2.52, 5.8], apache: [5.2, 4.6, 15.2] }, BUILD = { humvee, sonic: humvee, armoured, apache };
  const SLOTS = { humvee: { gunner: [0, .95, -.42], hood: [0, 1.28, 1.6], roof: [.4, 1.84, .2], tail: [0, .72, -2.5] }, sonic: { bed: [.55, .93, -1.9], hood: [0, 1.28, 1.6], tail: [0, .72, -2.5] }, armoured: { gunner: [-.25, 1.6, -.3], roof: [.5, 2, -.8], tail: [0, .9, -3] }, apache: { pilot: [0, 1.5, 1.4], gunner: [0, 1.2, 2.9], wing: [2.32, 1.1, 0] } };
  function put(kind, S, o = {}) {
    const g = new T.Group(); g.name = { humvee: 'Humvee', sonic: 'Sonic cannon', armoured: 'Armoured car', apache: 'Apache' }[kind]; let ry = o.ry || 0, rx = o.rx || 0, y = (o.y || 0) + (o.roll || 0);
    if (o.ground) { const c = cos(ry), s = sin(ry), h = (u, v) => o.ground(o.x + u * c + v * s, o.z - u * s + v * c), f = (h(.9, 1.6) + h(-.9, 1.6)) / 2, b = (h(.9, -1.6) + h(-.9, -1.6)) / 2, l = (h(.9, 1.6) + h(.9, -1.6)) / 2, r = (h(-.9, 1.6) + h(-.9, -1.6)) / 2; y += (f + b) / 2; if (!o.roll) { rx -= atan2(f - b, 3.2); o = { ...o, rz: (o.rz || 0) + atan2(l - r, 1.8) }; } }
    g.position.set(o.x || 0, y, o.z || 0); g.rotation.set(rx, ry, o.rz || 0, 'YXZ');
    let az = 0, el = 0; if (kind === 'sonic' && o.aim) { g.updateMatrixWorld(true); const q = g.worldToLocal(V(...o.aim)).sub(V(0, 2.14, -1.32)); az = atan2(q.x, q.z); el = atan2(q.y, hypot(q.x, q.z)); }
    const key = JSON.stringify([kind, o.hits, o.crumple, o.burnt, o.off, o.glass, o.gun, o.turret, o.lift, o.seed, az.toFixed(2), el.toFixed(2)]);
    const parts = once(key, () => { const b = BUILD[kind]({ ...o, kind }); if (kind === 'sonic') dish(b, az, el); if (o.hits || o.crumple || o.burnt) b.ruin(o); return Object.fromEntries(Object.keys(b.L).map(k => [k, b.geo(k)])); });
    const plain = kind === 'apache' ? o.paint || OD : o.paint; for (const [k, geo] of Object.entries(parts)) if (geo) { let m = mats[k](k === 'lamp' ? o.lights : { paint: plain, burnt: o.burnt > .3 }); if (k === 'paint' && plain && plain !== 'woodland' && !(o.burnt > .3)) m = once('plain' + plain, () => { const n = m.clone(); n.color.set(plain); return K.shared(n); }); const q = new T.Mesh(geo, m); q.castShadow = k !== 'lamp'; q.receiveShadow = true; q.name = g.name; g.add(q); }
    if (kind === 'apache') { const r = rotor(); r.position.set(0, 3.98, -.45); r.rotation.set(.04, .5, 0); g.add(r); if (S.up && !S.still) S.up(t => { r.rotation.y = .5 + t * 9; }); }
    g.slots = {}; for (const [n, p] of Object.entries(SLOTS[kind])) { const q = new T.Object3D(); q.name = n; q.position.set(...p); g.add(q); g.slots[n] = q; } g.size = SIZE[kind]; g.userData.kind = kind;
    g.muzzle = new T.Object3D(); if (kind === 'sonic') { g.muzzle.position.set(0, 2.14, -1.32); g.muzzle.rotation.set(-el, az, 0, 'YXZ'); g.muzzle.translateZ(.5); } else g.muzzle.position.set(...{ humvee: [0, 2.24, 1.5], armoured: [0, 2.25, 2.3], apache: [0, .52, 3.8] }[kind]); g.add(g.muzzle); S.add(g); return g;
  }
  function looseWheel(S, o = {}) { const g = new T.Group(), P = once('wheel' + !!o.burnt, () => { const b = new Body(); wheel(b); if (o.burnt) b.ruin({ burnt: o.burnt, seed: 4 }); return { paint: b.geo('paint'), dark: b.geo('dark') }; }); for (const k in P) if (P[k]) { const m = new T.Mesh(P[k], mats[k]({ burnt: o.burnt })); m.castShadow = m.receiveShadow = true; g.add(m); } g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); g.name = 'Wheel'; S.add(g); return g; }

  function weapon(name, draw) { const g = new T.Group(), P = once(name, () => { const b = new Body(); draw(b); return b.geo('dark'); }), m = new T.Mesh(P, once('gun', () => K.shared(K.mat({ vertexColors: true, roughness: .5, metalness: .35, side: T.DoubleSide })))); m.castShadow = true; g.add(m); g.name = name; return g; }
  const rifle = () => weapon('M16', b => { const k = '#232527', p = '#1a1b1d';      // 1.0 m over all
    b.ink('dark', k).box(-.022, -.01, -.1, .022, .062, .15).box(-.018, -.035, -.06, .018, -.005, .14).rod([0, .035, .15], [0, .035, .62], .01, .0085, 7).rod([0, .035, .6], [0, .035, .65], .014, .014, 7).rod([0, .035, -.32], [0, .035, -.1], .02, .02, 7); b.ink('dark', p).rod([0, .032, .15], [0, .032, .44], .031, .024, 10); b.side([[-.36, .045], [-.36, -.095], [-.33, -.1], [-.1, .0], [-.1, .055]], () => .02, 1).side([[-.36, .045], [-.36, -.095], [-.33, -.1], [-.1, .0], [-.1, .055]], () => .02, -1).box(-.02, -.095, -.365, .02, .05, -.35); b.quad([-.02, .055, -.1], [.02, .055, -.1], [.02, .045, -.36], [-.02, .045, -.36]).quad([.02, 0, -.1], [-.02, 0, -.1], [-.02, -.1, -.33], [.02, -.1, -.33]);
    b.at(0, -.03, -.045, [.35, 0, 0], q => q.box(-.016, -.11, -.022, .016, 0, .022)).at(0, -.03, .075, [-.12, 0, 0], q => { q.ink('dark', k).box(-.012, -.16, -.032, .012, 0, .032); }); b.ink('dark', k).box(-.008, .062, -.07, .008, .078, -.04).box(-.008, .062, .1, .008, .078, .13).box(-.008, .1, -.08, .008, .116, .14).box(-.008, .075, .1, .008, .105, .13).box(-.008, .075, -.075, .008, .105, -.045).box(-.006, .035, .43, .006, .1, .455); });
  const launcher = () => weapon('Grenade launcher', b => { const k = '#26282a', p = '#1b1c1e';      // the drum of six that turns
    b.ink('dark', k).at(0, .02, .12, 0, q => { q.turn([[.001, -.09], [.074, -.09], [.078, -.08], [.078, .08], [.074, .09], [.001, .09]], 18); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + PI / 6; q.ink('dark', '#101112').at(cos(a) * .047, sin(a) * .047, .0915, 0, r => r.turn([[.021, 0], [.001, 0]], 10)); q.ink('dark', '#393c3e').at(cos(a + PI / 6) * .077, sin(a + PI / 6) * .077, 0, [0, 0, a + PI / 6], r => r.box(-.006, -.012, -.07, .004, .012, .07)); } }); b.ink('dark', k).rod([0, .067, .2], [0, .067, .5], .027, .026, 12).rod([0, .067, .47], [0, .067, .51], .031, .031, 12).box(-.02, .09, -.06, .02, .115, .24).box(-.03, -.03, -.08, .03, .1, .025).box(-.022, .115, 0, .022, .165, .1);
    b.ink('dark', p).at(0, -.03, -.04, [.3, 0, 0], q => q.box(-.018, -.115, -.022, .018, 0, .024)).at(0, .03, .33, [-.05, 0, 0], q => q.box(-.017, -.13, -.02, .017, .02, .02)).rod([0, .05, -.36], [0, .05, -.08], .017, .017, 8).box(-.02, -.07, -.4, .02, .085, -.36); });

  const make = k => (S, o) => put(k, S, o);
  return { humvee: make('humvee'), sonic: make('sonic'), armoured: make('armoured'), apache: make('apache'), wheel: looseWheel, rifle, launcher, camo, SIZE };
})();
