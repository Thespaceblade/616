// 616 — small-town buildings of the American Southwest, with damage as a setting (used by scenes/puenteantiguo.js).
//
// The kinds of building are those of Puente Antiguo in Thor (2011): lapped boards, false fronts, brick and stucco. Which stands where, and
// what each sign says, is in scenes/puenteantiguo-layout.js. The round showroom of Smith Motors is in scenes/puenteantiguo-set.js.
//
//   const B = PUENTE.builder(S, seed, ground)  one per scene: everything it makes is merged, one mesh per surface. ground(x, z): height, for what falls on it
//   B.building(entry, y)                     entry is a prop of type 'building' (options below), y the ground under it
//   B.finish()                               adds the meshes
//
// A building stands with its front at z = 0 of its own frame, facing +z, and goes back to z = -d. x runs along the front.
// Options:
//   w, d, h        width, depth, height of the walls to the top of the parapet (metres)
//   style          'board' (lapped boards) | 'batten' (upright boards) | 'adobe' | 'stucco' | 'brick' | 'block' | 'metal'
//   base           { h, style, col }: another surface up to h metres, such as brick under boards
//   pitch          { h, col, text }: a pitched roof over the walls, its ridge along the front, h metres high; text is painted on the slope
//   chamfer        metres cut off the front right corner, with a glass door in the cut
//   wrap           ['left', 'right']: faces that carry the awning, the canopy and the cornice too
//   rightBays, leftBays   display windows in a side wall, [{ x, w, y0, y1 }], x metres from the wall's left end as you face it
//   col, trim      wall and woodwork colours          storeys  1 or 2
//   parapet        'flat' | 'step' | 'curve' | 'gable' | 'corner'
//   bays           ground floor, left to right: [{ k: 'win' | 'door' | 'garage', w, y0, y1 }] or a word: 'shop', 'cafe', 'bank', 'house', 'garage'
//   upper          windows upstairs: a number         sides    windows in each side wall: a number
//   front          'awning' | 'porch' | 'steel' | 'flute' (a band of ribbed metal) | 'balcony' | null        awning  its colour
//   awningText     { text, col, h } on the awning's edge       deep  how far the awning reaches
//   hoods          a colour: a small awning over each window upstairs
//   vigas, canales roof beams and roof spouts through the wall        sign  { text, kind: 'board' | 'paint' | 'blade', face, x, y, h, col, bg, font }, or a list
//   damage         0 to 1: 0 is whole; to about .25 cracks and lost plaster; then broken parapet and a breach that grows
//   hit            where it was struck: { side: 'front' | 'back' | 'left' | 'right' | 'roof', at: 0..1 along it, up: 0..1 of its height }
//   burnt          0 to 1: soot over the openings and a charred inside
//   windows        broken glass: a number 0 to 1 for all, or { all, front0, front1, upper0, left0, right0 ... }. Left out, it follows the damage
window.PUENTE = window.PUENTE || {};
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, C = c => new T.Color(c);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const { rng, std, cv, tex } = K, held = {}, once = (k, f) => held[k] ??= f();
  const seedOf = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // ------------------------------------------------------------------ noise
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483589); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function noise(x, y = 0, z = 0) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), q = (a, b, c) => hash(i + a, j + b, k + c);
    return lerp(lerp(lerp(q(0, 0, 0), q(1, 0, 0), u), lerp(q(0, 1, 0), q(1, 1, 0), u), v), lerp(lerp(q(0, 0, 1), q(1, 0, 1), u), lerp(q(0, 1, 1), q(1, 1, 1), u), v), w);
  }
  const fbm = (x, y, z, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++, a *= .5, x *= 2.03, y *= 2.03, z *= 2.03) s += a * noise(x + i * 17, y, z); return s / (1 - .5 ** n); };

  // ------------------------------------------------------------------ surfaces. Every map is near white: the colour is in the vertices.
  // height: [0..1] over a tile, wrapped; the picture and the relief both come from it.
  const tiled = (n, f) => { const h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = f(x / n, y / n); return h; };
  const wrapNoise = (u, v, f, s) => { const i = Math.floor(u * f), j = Math.floor(v * f), a = u * f - i, b = v * f - j, e = t => t * t * (3 - 2 * t), w = m => (m % f + f) % f, q = (c, d) => hash(w(i + c), w(j + d), s); return lerp(lerp(q(0, 0), q(1, 0), e(a)), lerp(q(0, 1), q(1, 1), e(a)), e(b)); };
  const wrapFbm = (u, v, f, o, s) => { let r = 0, a = .5, t = 0; for (let i = 0; i < o; i++, f *= 2, a *= .55) { r += a * wrapNoise(u, v, f, s + i); t += a; } return r / t; };
  const maps = (n, f, shade) => { const h = tiled(n, f), px = g => k => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const c = k(h[i], i % n / n, (i / n | 0) / n); d.data.set([clamp(c[0], 0, 255), clamp(c[1], 0, 255), clamp(c[2], 0, 255), 255], i * 4); } g.putImageData(d, 0, 0); };
    return { map: K.shared(tex(cv(n, n, g => px(g)(shade)))), bumpMap: K.shared(tex(cv(n, n, g => px(g)(v => [v * 255, v * 255, v * 255])), false)) }; };
  const grey = (v, t = 0) => [v + t, v, v - t];
  const course = (u, v, rows, cols, gap) => { const y = v * rows, r = Math.floor(y), x = u * cols + (r % 2 ? .5 : 0), c = Math.floor(x), a = x - c, b = y - r, e = Math.min(Math.min(a, 1 - a) * (1 / cols), Math.min(b, 1 - b) * (1 / rows)) / gap; return [clamp(e), hash(c % cols, r, 3)]; };
  const SURF = {
    stucco: () => std('#fff', .95, 0, { vertexColors: true, ...maps(512, (u, v) => .35 * wrapFbm(u, v, 18, 4, 1) + .65 * wrapFbm(u, v, 56, 3, 7), h => grey(208 + (h - .5) * 80)), bumpScale: .012 }),
    adobe: () => std('#fff', .98, 0, { vertexColors: true, ...maps(512, (u, v) => { const s = wrapNoise(u * 1.0, v * 6, 60, 4); return .45 * wrapFbm(u, v, 14, 5, 11) + .4 * wrapFbm(u, v, 56, 2, 5) + (s > .93 ? .15 : 0); }, h => grey(204 + (h - .45) * 95, 3)), bumpScale: .02 }),
    brick: () => std('#fff', .93, 0, { vertexColors: true, ...maps(512, (u, v) => { const [e, r] = course(u, v, 16, 5, .0045); return e * (.62 + r * .2) + .18 * wrapFbm(u, v, 40, 3, 2); }, (h, u, v) => { const [e, r] = course(u, v, 16, 5, .0045), n = wrapFbm(u, v, 30, 3, 2); return e < .9 ? grey(178 + n * 40, 2) : [172 + r * 58 + n * 30, 168 + r * 56 + n * 30, 164 + r * 54 + n * 30]; }), bumpScale: .02 }),
    block: () => std('#fff', .95, 0, { vertexColors: true, ...maps(512, (u, v) => { const [e, r] = course(u, v, 8, 4, .006); return e * (.6 + r * .1) + .3 * wrapFbm(u, v, 60, 3, 2); }, (h, u, v) => { const [e, r] = course(u, v, 8, 4, .006), n = wrapFbm(u, v, 50, 3, 2); return e < .9 ? grey(160 + n * 30) : grey(196 + r * 22 + n * 34); }), bumpScale: .018 }),
    board: () => std('#fff', .82, 0, { vertexColors: true, ...maps(512, (u, v) => { const y = v * 8, b = Math.floor(y), k = y - b; return (k < .07 ? 0 : .95 - k * .35) + .1 * wrapNoise(u, v, 90, 5) * wrapNoise(u, v, 8, 6); }, (h, u, v) => { const y = v * 8, b = Math.floor(y), k = y - b, x = (u + hash(b, 3, 1)) % 1, r = hash(b, 7, 2), n = wrapFbm(u, v, 20, 3, 4), g = wrapNoise(u * .25, v, 160, 8); return grey((k < .09 ? 118 + k * 500 : 206 + r * 18 + g * 16 + (n - .5) * 46) * (Math.abs(x - .5) < .0025 ? .7 : 1)); }), bumpScale: .02 }),
    batten: () => std('#fff', .86, 0, { vertexColors: true, ...maps(512, (u, v) => { const x = u * 6, k = x - Math.floor(x); return k < .16 ? 1 : .5 + .15 * wrapNoise(u, v, 60, 5); }, (h, u, v) => { const x = u * 6, b = Math.floor(x), k = x - b, n = wrapFbm(u, v, 24, 3, 4), g = wrapNoise(u, v * .2, 128, 8); return grey((k > .16 && k < .22 ? 130 : 198 + hash(b, 2, 9) * 24 + g * 20 + (n - .5) * 50)); }), bumpScale: .02 }),
    shingle: () => std('#fff', .95, 0, { vertexColors: true, ...maps(512, (u, v) => { const [e, r] = course(u, v, 12, 8, .006); return e * (.5 + r * .3) + .2 * wrapFbm(u, v, 50, 2, 2); }, (h, u, v) => { const [e, r] = course(u, v, 12, 8, .006), k = v * 12 % 1, n = wrapFbm(u, v, 40, 3, 2); return grey((e < .8 ? 130 : 176 + r * 46 + n * 30) * (.82 + .18 * (1 - k))); }), bumpScale: .025 }),
    inner: () => std('#fff', 1, 0, { vertexColors: true, side: T.DoubleSide, envMapIntensity: .35, map: SURF.of('stucco').map, bumpMap: SURF.of('stucco').bumpMap, bumpScale: .012 }),
    metal: () => std('#fff', .5, .55, { vertexColors: true, side: T.DoubleSide, ...maps(256, (u, v) => .5 + .5 * Math.cos(u * 2 * PI * 8), (h, u, v) => { const n = wrapFbm(u, v, 5, 5, 3), r = sm(.66, .84, n) * .8; return [lerp(186 + h * 44, 158, r), lerp(186 + h * 44, 104, r), lerp(184 + h * 44, 72, r)]; }), bumpScale: .03 }),
    wood: () => std('#fff', .84, 0, { vertexColors: true, side: T.DoubleSide, ...maps(256, (u, v) => { const p = Math.floor(v * 6), g = v * 6 - p, e = clamp(Math.min(g, 1 - g) / .05); return e * (.45 + .3 * wrapNoise(u, v * 1.0, 64, 5) * wrapNoise(u * 1.0, v, 4, 6) + .25 * wrapNoise(u * .125, v, 128, 8)); }, h => grey(120 + h * 150, 4)), bumpScale: .008 }),
    roof: () => std('#fff', .97, 0, { vertexColors: true, ...maps(512, (u, v) => { const s = Math.min(Math.abs((u * 3) % 1 - .5), 1) < .012 || Math.abs(v - .5) < .004 ? 1 : 0; return .6 * wrapFbm(u, v, 40, 3, 71) + .4 * wrapFbm(u, v, 5, 4, 72) - s * .4; }, (h, u, v) => { const p = sm(.52, .56, wrapNoise(u, v, 5, 77)) * .16, n = wrapFbm(u, v, 5, 4, 72); return grey((h < .2 ? 96 : 176 + n * 74 + (h - .5) * 60) * (1 - p), 2); }), bumpScale: .012 }),
    paint: () => std('#fff', .55, 0, { vertexColors: true, side: T.DoubleSide }),
    steel: () => std('#fff', .42, .75, { vertexColors: true }),
    cloth: () => std('#fff', .95, 0, { vertexColors: true, side: T.DoubleSide }),
    rubble: () => std('#fff', .97, 0, { vertexColors: true, flatShading: false, map: SURF.of('adobe').map, bumpMap: SURF.of('adobe').bumpMap, bumpScale: .02 }),
    dark: () => std('#fff', 1, 0, { vertexColors: true, side: T.DoubleSide, envMapIntensity: .35 }),
    crack: () => std('#fff', 1, 0, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    glass: () => std('#5d6b70', .05, 0, { transparent: true, opacity: .42, depthWrite: false, envMapIntensity: 1.5, side: T.DoubleSide }),
    shard: () => std('#fff', .12, .1, { vertexColors: true, side: T.DoubleSide, envMapIntensity: 1.4 }),
    lines: () => std('#eef4f4', .4, 0, { transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    sign: () => std('#fff', .62, 0, { alphaTest: .45, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    of(k) { return once('m' + k, () => K.shared(SURF[k]())); },
  };
  const TILE = { board: 1.28, batten: 1.8, shingle: 2.2, inner: 2.4, stucco: 2.4, adobe: 3, brick: 1.2, block: 1.6, metal: 1.6, wood: 1.2, rubble: 1.6, roof: 6 };   // metres to one tile
  const SILENT = new Set(['glass', 'lines', 'crack', 'shard', 'sign', 'dark', 'inner']);                             // surfaces that cast no shadow

  // ------------------------------------------------------------------ the pile: loose triangles by surface, in a movable frame
  function pile() {
    const L = {}, v = new T.Vector3(), M = new T.Matrix4(), stack = [];
    const layer = k => L[k] || (L[k] = { p: [], n: [], u: [], c: [] });
    const P = {
      L, M, layer,
      at(x, y, z, ry = 0) { stack.push(M.clone()); M.multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)); return P; },
      by(m) { stack.push(M.clone()); M.multiply(m); return P; },
      pop() { M.copy(stack.pop()); return P; },
      // a convex polygon, counter-clockwise from outside; ns: a normal per corner (or one); cols: a colour per corner (or one)
      poly(k, pts, uv, cols, ns) {
        const l = layer(k), e = M.elements, W = pts.map(p => { v.set(p[0], p[1], p[2]).applyMatrix4(M); return [v.x, v.y, v.z]; });
        let N;
        if (ns) N = (Array.isArray(ns[0]) ? ns : pts.map(() => ns)).map(n => { const x = e[0] * n[0] + e[4] * n[1] + e[8] * n[2], y = e[1] * n[0] + e[5] * n[1] + e[9] * n[2], z = e[2] * n[0] + e[6] * n[1] + e[10] * n[2], q = Math.hypot(x, y, z) || 1; return [x / q, y / q, z / q]; });
        else { let x = 0, y = 0, z = 0; for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const q = Math.hypot(x, y, z) || 1; N = W.map(() => [x / q, y / q, z / q]); }
        const one = !Array.isArray(cols);
        for (let i = 2; i < W.length; i++) for (const j of [0, i - 1, i]) { l.p.push(...W[j]); l.n.push(...N[j]); uv ? l.u.push(uv[j][0], uv[j][1]) : l.u.push(0, 0); const c = one ? cols : cols[j]; l.c.push(c.r, c.g, c.b); }
      },
      // a box about its centre; r: rotation [x, y, z]
      box(k, c, x, y, z, w, h, d, r) {
        const X = w / 2, Y = h / 2, Z = d / 2, t = TILE[k] || 1, F = [[[-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z], w, h], [[X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z], w, h], [[X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z], d, h], [[-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z], d, h], [[-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z], w, d], [[-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z], w, d]];
        const m = new T.Matrix4(); if (r) m.makeRotationFromEuler(new T.Euler(r[0], r[1], r[2], 'YXZ')); m.setPosition(x, y, z); P.by(m);
        const long = Math.max(w, h, d), ou = (x * 1.7 + z) % 1, ov = (y * 1.3 + x) % 1;
        for (const f of F) { let a = f[4] / t, b = f[5] / t, uv = [[0, 0], [a, 0], [a, b], [0, b]]; if (k === 'wood' && f[5] > f[4]) uv = [[0, 0], [0, a], [b, a], [b, 0]]; P.poly(k, f.slice(0, 4), uv.map(q => [q[0] + ou, q[1] + ov]), c); }
        P.pop();
      },
      // a round bar from a to b
      rod(k, c, a, b, r, n = 7, r2 = r) {
        const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(); if (len < 1e-4) return; d.divideScalar(len);
        const e = new T.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).normalize(), f = new T.Vector3().crossVectors(d, e), t = TILE[k] || 1;
        const ring = i => { const q = i / n * PI * 2, s = Math.cos(q), w = Math.sin(q); return [e.x * s + f.x * w, e.y * s + f.y * w, e.z * s + f.z * w]; };
        for (let i = 0; i < n; i++) { const p = ring(i), q = ring(i + 1), A = (o, u, R) => [o[0] + u[0] * R, o[1] + u[1] * R, o[2] + u[2] * R]; P.poly(k, [A(a, p, r), A(a, q, r), A(b, q, r2), A(b, p, r2)], [[0, i / n * .4], [0, (i + 1) / n * .4], [len / t, (i + 1) / n * .4], [len / t, i / n * .4]], c, [p, q, q, p]); }
        const cap = (o, R, s) => { const pts = []; for (let i = 0; i < n; i++) { const q = ring(s > 0 ? i : n - i); pts.push([o[0] + q[0] * R, o[1] + q[1] * R, o[2] + q[2] * R]); } P.poly(k, pts, pts.map(q => [q[0], q[1]]), c); }; cap(b, r2, 1); cap(a, r, -1);
      },
      // a broken lump: a cube with its corners pulled about
      lump(k, c, x, y, z, w, h, d, R) {
        const j = () => .45 + R() * .7, q = new T.Matrix4().makeRotationFromEuler(new T.Euler(R() * 1.2 - .6, R() * 6.3, R() * 1.2 - .6)).setPosition(x, y, z), S8 = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(s => [s[0] * w / 2 * j(), s[1] * h / 2 * j(), s[2] * d / 2 * j()]), t = TILE[k] || 1, o = R();
        P.by(q); for (const f of [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]]) { const pts = f.map(i => S8[i]), a = Math.abs(pts[1][0] - pts[0][0]) + Math.abs(pts[1][2] - pts[0][2]), b = Math.abs(pts[2][1] - pts[1][1]) + Math.abs(pts[2][2] - pts[1][2]); P.poly(k, pts, [[o, o], [o + a / t, o], [o + a / t, o + b / t], [o, o + b / t]], c); } P.pop();
      },
      mesh(k, name) {
        const l = L[k]; if (!l || !l.p.length) return null; const g = new T.BufferGeometry();
        for (const [n, a, s] of [['position', l.p, 3], ['normal', l.n, 3], ['uv', l.u, 2], ['color', l.c, 3]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s));
        const m = new T.Mesh(g, SURF.of(k)); m.name = `${name} ${k}`; m.castShadow = !SILENT.has(k); m.receiveShadow = !['glass', 'lines', 'dark', 'inner'].includes(k); if (k === 'glass' || k === 'lines') m.renderOrder = k === 'glass' ? 2 : 3; m.userData.noContact = true; return m;
      },
    };
    return P;
  }

  // ------------------------------------------------------------------ signs: one picture for them all
  const SW = 2048, SH = 3072, ROW = 128;
  function letters() {
    const c = cv(SW, SH, g => g.clearRect(0, 0, SW, SH)), g = c.getContext('2d'), t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; const made = {}; let row = 0, left = 0;
    SURF.of('sign').map = t; SURF.of('sign').needsUpdate = true; K.shared(t);
    // returns [u0, v0, u1, v1] and the picture's width to height
    return (text, o = {}) => {
      const key = JSON.stringify([text, o]); if (made[key]) return made[key]; const R = rng(seedOf(key)), H = ROW, face = o.font || '700 92px Georgia, "Times New Roman", serif'; g.save(); g.font = face; const wide = Math.min(SW - 8, Math.ceil(g.measureText(text).width) + (o.bg ? 90 : 20)); if (left + wide + 8 > SW) { row++; left = 0; }
      if (row >= SH / ROW) { g.restore(); console.error('puenteantiguo: no room for another sign: ' + text); return made[key] = [0, 0, .01, .01, 4]; } const y = row * ROW, X0 = left + 4; left += wide + 8;
      g.beginPath(); g.rect(X0, y + 2, wide, H - 4); g.clip(); if (o.bg) { g.fillStyle = o.bg; g.fillRect(X0, y, wide, H); g.strokeStyle = o.col || '#fff'; g.lineWidth = 5; g.strokeRect(X0 + 12, y + 13, wide - 24, H - 26); }
      g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = o.col || '#fff'; g.fillText(text, X0 + wide / 2, y + H / 2 + 5, wide - 16);
      // weather: specks and streaks lost from the paint
      const n = (o.worn ?? .22) * 900; for (let i = 0; i < n; i++) { const a = R() * wide, b = R() * H, s = R() ** 3 * 9 + 1; if (o.bg) { g.fillStyle = `rgba(${R() < .5 ? '60,45,35' : '225,210,185'},${.1 + R() * .3})`; g.fillRect(X0 + a, y + b, s * 1.6, s * .7); } else { g.clearRect(X0 + a, y + b, s * 1.5, s * .5); } }
      g.restore(); t.needsUpdate = true;
      return made[key] = [X0 / SW, 1 - (y + H - 2) / SH, (X0 + wide) / SW, 1 - (y + 2) / SH, wide / (H - 4)];
    };
  }

  // ------------------------------------------------------------------ the builder
  const RAW = { board: '#a98a63', batten: '#a08560', adobe: '#8a6446', stucco: '#9a7f66', brick: '#8d5240', block: '#a7a196', metal: '#6b6258' };   // what is under the skin
  const LAP = .16;   // metres of a lapped board to the weather
  const CORE = { board: 'wood', batten: 'wood', adobe: 'adobe', stucco: 'brick', brick: 'brick', block: 'block', metal: 'metal' };
  const PRESET = {
    shop: [{ k: 'win', w: 2.7 }, { k: 'door', w: 1.7 }, { k: 'win', w: 2.7 }],
    cafe: [{ k: 'win', w: 2.2, y0: .85 }, { k: 'win', w: 2.2, y0: .85 }, { k: 'door', w: 1.5 }, { k: 'win', w: 2.2, y0: .85 }],
    bank: [{ k: 'win', w: 1.3, y0: .95, y1: 3.1 }, { k: 'door', w: 1.9 }, { k: 'win', w: 1.3, y0: .95, y1: 3.1 }],
    house: [{ k: 'win', w: 1.1, y0: 1, y1: 2.1 }, { k: 'door', w: 1.1, y1: 2.2 }, { k: 'win', w: 1.1, y0: 1, y1: 2.1 }],
    garage: [{ k: 'garage', w: 3.2, y1: 3.2 }, { k: 'garage', w: 3.2, y1: 3.2 }, { k: 'door', w: 1.1 }, { k: 'win', w: 2 }],
  };
  const GOODS = ['#a24434', '#c7a24a', '#4d7a78', '#d8cbb0', '#6d5a88', '#8a9a5c', '#b87848', '#3f5f86', '#d9d3c4', '#7a3b34'].map(C);

  function builder(S, seed = 1, ground = () => 0) {
    const P = pile(), write = letters(), lite = innerWidth < 760, stats = { buildings: 0, damaged: 0 };
    const mul = (c, k) => new T.Color(c.r * k, c.g * k, c.b * k);

    function building(e, y0 = 0) {
      const o = { w: 10, d: 14, h: 5, style: 'stucco', col: '#d9c3a0', trim: '#5b4636', storeys: 1, parapet: 'flat', bays: 'shop', upper: 0, sides: 0, damage: 0, burnt: 0, ...e.options };
      const R = rng(seedOf(e.id) ^ seed), sd = (seedOf(e.id) % 977) * .37, { w, d, h } = o, X = w / 2, dmg = clamp(+o.damage || 0), burnt = clamp(+o.burnt || 0), adobe = o.style === 'adobe', skin = o.style, lap = o.style === 'board', timber = lap || o.style === 'batten', cut = Math.min(+o.chamfer || 0, w * .4, d * .4), th = adobe ? .5 : .32, bat = adobe ? .035 : 0;
      const col = C(o.col), trim = C(o.trim), raw = C(RAW[o.style] || RAW.stucco), core = CORE[o.style] || 'brick', pH = Math.min(.95, h * .17), roofY = h - pH, floorH = o.storeys > 1 ? Math.min(4.1, roofY * .54) : roofY;
      stats.buildings++; if (dmg > 0) stats.damaged++;
      P.at(e.x, y0, e.z, e.ry || 0); if (e.scale && e.scale !== 1) P.by(new T.Matrix4().makeScale(e.scale, e.scale, e.scale)); else P.by(new T.Matrix4());

      // ---- the hit, and the field it leaves: positive is standing, negative is gone
      const hit = { side: 'front', at: .5, up: .5, ...o.hit }, HP = { front: [lerp(-X, X, hit.at), h * hit.up, 0], back: [lerp(X, -X, hit.at), h * hit.up, -d], right: [X, h * hit.up, lerp(0, -d, hit.at)], left: [-X, h * hit.up, lerp(-d, 0, hit.at)], roof: [lerp(-X, X, hit.at), roofY, -d * .4] }[hit.side] || [0, h / 2, 0];
      const HN = { front: [0, 0, 1], back: [0, 0, -1], right: [1, 0, 0], left: [-1, 0, 0], roof: [0, 0, 1] }[hit.side] || [0, 0, 1];
      const Rb = dmg <= .2 ? 0 : ((dmg - .2) / .8) ** .8 * Math.max(h * .78, Math.min(w, 13) * .5), step = adobe || o.style === 'stucco' ? 0 : .2;
      const ca = Math.cos(e.ry || 0), sa = Math.sin(e.ry || 0), sc = e.scale || 1, gl = (x, z) => (ground(e.x + (ca * x + sa * z) * sc, e.z + (ca * z - sa * x) * sc) - y0) / sc;   // the ground outside, in the building's own frame
      // a wall comes down with what stood under it: it can lean out over a gap by no more than an arm's length
      const field = (x, y, z) => { let f = field0(x, y, z); if (!Rb || !(Math.abs(x) > X - .75 || z > -.75 || z < -d + .75)) return f; const far = Math.hypot(x - HP[0], z - HP[2]); if (Rb < 1.1 || far > Rb * 1.7 + .6) return f; const st = clamp(Rb * .16, .2, .4); for (let q = Math.floor((y - .6) / st) * st; q > Math.max(0, HP[1] - Rb * 1.7) && f > -.6; q -= st) f = Math.min(f, field0(x, q, z) + .55); return f; };
      const field0 = (x, y, z) => {
        if (dmg <= .02) return 9;
        const dx = x - HP[0], dy = (y - HP[1]) * .82, dz = z - HP[2], r = Math.hypot(dx, dy, dz);
        let f = 9; if (Rb) { const q = step ? [Math.round(x / .4) * .4, Math.round(y / step) * step, Math.round(z / .4) * .4] : [x, y, z]; f = r - Rb * (.62 + .76 * noise(x * .55 + sd, y * .55, z * .55 + sd)) - (noise(q[0] * 2.6 + sd, q[1] * 2.6, q[2] * 2.6) - .5) * Math.min(1, Rb * .5); }
        // the parapet goes first, near the hit most
        const near = Math.exp(-Math.max(0, r - Rb) / (2 + dmg * 5)), bx = step ? Math.round(x / .42) * .42 : x, bz = step ? Math.round(z / .42) * .42 : z, bite = dmg * 3.6 * near * Math.max(0, noise(bx * .55 + sd * 3, 1, bz * .55 + sd) * .6 + noise(bx * 1.9 + sd, 5, bz * 1.9) * .4 - .3) ** 1.2 * 1.6 + (noise(bx * 4.3, 2, bz * 4.3 + sd) - .5) * .7 * dmg * near - .06;
        return Math.min(f, h * 1.02 - y - bite);
      };
      const lost = (x, y, z) => { if (!dmg) return 9; const n = noise(x * 1.15 + sd * 2, y * 1.15, z * 1.15) * .7 + noise(x * 4.1, y * 4.1 + sd, z * 4.1) * .3, r = Math.hypot(x - HP[0], y - HP[1], z - HP[2]); return Math.min(field(x, y, z) - dmg * 1.5 * n - .04, (n - .02 - dmg * .52 * Math.exp(-r / (3 + dmg * 9))) * 2.2 + .18); };   // where plaster still holds
      const alive = (x, y, z, m = 0) => field(x, y, z) > m, open = (x, y, z) => dmg <= .2 ? 0 : clamp(1 - (Math.hypot(x - HP[0], (y - HP[1]) * .7, z - HP[2]) - Rb * .5) / (Rb * 1.4 + .5));

      // ---- openings
      const list = (typeof o.bays === 'string' ? PRESET[o.bays] || PRESET.shop : o.bays || []).map(b => ({ y0: b.k === 'win' ? .6 : 0, y1: b.k === 'win' ? Math.min(2.75, floorH - .75) : Math.min(2.55, floorH - .6), ...b }));
      const front = [], sum = list.reduce((s, b) => s + b.w, 0), gap = Math.max(.25, (w - sum) / (list.length + 1)); { let x = gap; const n = {}; for (const b of list) { front.push({ ...b, x0: x, x1: x + b.w, id: `front${n.f = (n.f ?? -1) + 1}`, y0: Math.max(b.k === 'win' ? .3 : 0, b.y0) }); x += b.w + gap; } }
      const row = (n, len, ww, wh, y, id) => Array.from({ length: n }, (_, i) => { const c = len * (i + .5) / n; return { k: 'sash', x0: c - ww / 2, x1: c + ww / 2, y0: y, y1: y + wh, id: id + i }; });
      if (o.storeys > 1 && o.upper) front.push(...row(o.upper, w, 1.15, 1.75, floorH + .75, 'upper'));
      const side = id => { const n = o.sides | 0, a = n ? row(n, d, 1.05, 1.25, 1.25, id) : []; if (n && o.storeys > 1) a.push(...row(n, d, 1.05, 1.6, floorH + .8, id + 'Up')); return a; };
      const back = [{ k: 'back', x0: w * .3, x1: w * .3 + 1.1, y0: 0, y1: 2.2, id: 'back0' }];
      const broken = (id, x, y, z) => { const v = o.windows, own = typeof v === 'number' ? v : v && (v[id] ?? v.all); if (own != null) return clamp(own); if (!dmg) return 0; const r = Math.hypot(x - HP[0], y - HP[1], z - HP[2]); return clamp(dmg * 1.9 - r / (5 + dmg * 14) + (noise(x * 3 + sd, y * 3, z) - .5) * .5); };

      // ---- the top edge of each wall
      const prof = { flat: () => o.pitch ? h - .16 : h, step: u => { const c = Math.abs(u - .5); return h - (c > .4 ? .62 : c > .22 ? .3 : 0); }, curve: u => { const c = Math.abs(u - .5) * 2; return h - .75 + (c < .42 ? .75 * Math.sqrt(1 - (c / .42) ** 2) : c > .8 ? .2 : 0); }, gable: u => h - Math.abs(u - .5) * 2 * Math.min(1.5, h * .24), corner: u => h - (u < .16 || u > .84 ? 0 : .38) }[o.parapet] || (() => h);
      const sideTop = prof(0);

      const rooted = (nx, ny, solid, seed) => { const G = new Uint8Array(nx * ny), Q = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (solid(i, j)) { G[i * ny + j] = 1; if (seed(i, j)) { G[i * ny + j] = 2; Q.push([i, j]); } } while (Q.length) { const [i, j] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < nx && q < ny && G[p * ny + q] === 1) { G[p * ny + q] = 2; Q.push([p, q]); } } } return (i, j) => { if (G[i * ny + j]) return G[i * ny + j] === 2; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < nx && q < ny && G[p * ny + q] === 2) return true; } return false; }; };
      // ---- a wall: a grid of cells whose lines follow the openings, each cell cut by the field
      const clip = (Q, f) => { const out = [], cut = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], fa = f(a), fb = f(b); if (fa > 0) out.push(a); if (fa > 0 !== fb > 0) { const k = fa / (fa - fb), p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; out.push(p); cut.push([p, fa > 0]); } } return [out, cut.length === 2 ? (cut[0][1] ? [cut[0][0], cut[1][0]] : [cut[1][0], cut[0][0]]) : null]; };
      function wall(O, U, len, holes, top, main) {
        const n = [-U[2], 0, U[0]];   // outward: the run goes to the right as seen from outside
        const base = dmg > .15 ? .42 : lite ? 1.4 : .8, lines = (L, es) => { const s = [...new Set([0, L, ...es.map(v => +v.toFixed(3))])].filter(v => v >= 0 && v <= L).sort((a, b) => a - b), r = [s[0]]; for (let i = 1; i < s.length; i++) { const k = Math.max(1, Math.ceil((s[i] - s[i - 1]) / base - 1e-6)); for (let j = 1; j <= k; j++) r.push(lerp(s[i - 1], s[i], j / k)); } return r; };
        const hc = (HP[0] - O[0]) * U[0] + (HP[2] - O[2]) * U[2], mt = main ? h : sideTop, low = o.base, xs = lines(len, holes.flatMap(q => [q.x0, q.x1])), fine = lap && Rb > .5 ? Array.from({ length: Math.ceil(mt / LAP) }, (_, i) => i * LAP) : [], ys = lines(mt, [...holes.flatMap(q => [q.y0, q.y1]), .55, ...(low ? [low.h] : []), ...fine]).filter((v, i, a) => !fine.length || !i || v === mt || v - a[i - 1] > .03 || holes.some(q => q.y0 === v || q.y1 === v)), hole = (x, y) => holes.find(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1), t = TILE[skin], tc = TILE[core];
        const wob = adobe ? (u, y) => (noise(u * .7 + sd, y * .7, O[0] + O[2]) - .5) * .16 + (noise(u * 2.3, y * 2.3, sd) - .5) * .035 : () => 0;
        const at = (u, y, inn = 0) => { const k = -inn - bat * y + (inn ? 0 : wob(u, y)); return [O[0] + U[0] * u + n[0] * k, y, O[2] + U[2] * u + n[2] * k]; };
        const mid = (u, y) => [O[0] + U[0] * u - n[0] * th / 2, y, O[2] + U[2] * u - n[2] * th / 2], f = p => field(...mid(p[0], p[1])), fs = p => lost(...mid(p[0], p[1])), up = p => top(p[0] / len) - p[1] + 1e-4;
        const nrm = (u, y) => { if (!adobe) return n; const q = .12, a = (wob(u + q, y) - wob(u - q, y)) / (2 * q), b = (wob(u, y + q) - wob(u, y - q)) / (2 * q); return [n[0] - U[0] * a, -b + bat, n[2] - U[2] * a]; };
        // weather: splashed at the foot, streaked under the top, sooty over burnt openings
        const shade = (p, lo) => { const [u, y] = p, base = lo && low.col ? C(low.col) : col, a = fbm(u * .35 + sd, y * .22, O[0] * .3 + O[2] * .7, 3), foot = sm(.95, .0, y + (a - .5) * .7), st = noise(u * 2.7 + sd, 3, O[2]) * sm(2.2, 0, top(u / len) - y); let k = .84 + a * .3 - foot * .2 - st * .2; const c = mul(base, k); c.lerp(C('#8f6f4e'), foot * .28);
          if (burnt) { let s = 0; for (const q of holes) { const cx = (q.x0 + q.x1) / 2, hw = (q.x1 - q.x0) / 2, up_ = y - q.y0; if (up_ > 0) s = Math.max(s, sm(hw * (1.25 + up_ * .12) + .5, hw * .5, Math.abs(u - cx)) * sm(5.2, .4, y - q.y1 + a * 1.4)); } const m = mid(u, y); s = Math.max(s, clamp(open(...m) * 1.1 - .1)); c.lerp(C('#17130f'), clamp(s * burnt * 1.15 * (.65 + a * .6), 0, .93)); }
          return c; };
        const inShade = p => { const m = mid(p[0], p[1]), k = .2 + .62 * open(...m) + (main ? .1 : 0) + (p[1] > roofY - .02 ? .42 : 0); return mul(C('#cbb795').lerp(C('#1c1713'), burnt * .85), k * (.85 + noise(p[0] * .8, p[1] * .8, sd) * .3)); }, bare = p => mul(raw, .72 + noise(p[0] * 3.3, p[1] * 3.3, sd) * .5);
        const uv = (q, s) => q.map(p => [(p[0] + O[0] * .37) / s, p[1] / s]);
        const held = dmg > .2 ? rooted(xs.length - 1, ys.length - 1, (i, j) => { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; return !hole(x, y) && y < top(x / len) && f([x, y]) > 0; }, (i, j) => j === 0) : null;
        for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) { if (held && !held(i, j)) continue;
          const x0 = xs[i], x1 = xs[i + 1], a = ys[j], b = ys[j + 1], cx = (x0 + x1) / 2, cy = (a + b) / 2; if (hole(cx, cy)) continue; const lo = low && cy < low.h, sk = lo && low.style || skin, ts = TILE[sk], fc = fine.length ? p => f([p[0], cy]) + (hash(Math.round(a / LAP), Math.round(O[0] * 3 + O[2] * 7), cx > hc ? 5 : 9) - .5) * .9 : f;
          let Q = [[x0, a], [x1, a], [x1, b], [x0, b]], cutT = null, cutF = null; [Q, cutT] = clip(Q, up); if (Q.length < 3) continue; if (dmg) { [Q, cutF] = clip(Q, fc); if (Q.length < 3) continue; }
          // the outer face: skin where it holds, what is under it elsewhere
          const F = dmg ? Q.map(fs) : null;
          if (!F || F.every(v => v > 0)) P.poly(sk, Q.map(p => at(...p)), uv(Q, ts), Q.map(p => shade(p, lo)), Q.map(p => nrm(...p)));
          else { const [q] = clip(Q, fs); if (q.length > 2) P.poly(sk, q.map(p => at(...p)), uv(q, ts), q.map(p => shade(p, lo)), q.map(p => nrm(...p))); P.poly(core, Q.map(p => at(p[0], p[1], .03)), uv(Q, tc), Q.map(bare), n); }
          P.poly('inner', [...Q].reverse().map(p => at(p[0], p[1], th)), uv([...Q].reverse(), 2.4), [...Q].reverse().map(inShade), n.map(v => -v));
          // the thickness of the wall: at the broken edge, the top, the ends and round the openings
          const lip = (p, q, k, c) => P.poly(k, [at(...q), at(...p), at(p[0], p[1], th), at(q[0], q[1], th)], [[q[0] / t, 0], [p[0] / t, 0], [p[0] / t, th / t], [q[0] / t, th / t]].map((r, i) => [r[0] + [q, p, p, q][i][1] / t, r[1]]), c);
          if (cutF) lip(cutF[0], cutF[1], core, mul(raw, .8 + R() * .35)); if (cutT) lip(cutT[0], cutT[1], skin, mul(col, .98));
          const edge = (p, q, out) => { if (!out) return; const k = [p, q]; if (dmg && fc(p) <= 0 && fc(q) <= 0) return; let [A, B] = k; if (dmg) { const fa = fc(p), fb = fc(q); if (fa <= 0) A = [lerp(p[0], q[0], fa / (fa - fb)), lerp(p[1], q[1], fa / (fa - fb))]; if (fb <= 0) B = [lerp(p[0], q[0], fa / (fa - fb)), lerp(p[1], q[1], fa / (fa - fb))]; } lip(A, B, skin, mul(col, .9)); };
          const Hh = (x, y) => x < 0 || x > len || y > mt || !!hole(x, y), e_ = .01;
          edge([x0, a], [x1, a], a > .01 && hole(cx, a - e_)); edge([x1, a], [x1, b], Hh(x1 + e_, cy) && up([x1, b]) > 0); edge([x1, b], [x0, b], Hh(cx, b + e_) && up([cx, b]) >= 0 && !cutT); edge([x0, b], [x0, a], Hh(x0 - e_, cy) && up([x0, b]) > 0);
        }
        cracks(at, f, fs, hole, len, top, n, mid);
        return { at, n, U, O, len, mid };
      }
      // cracks: out from the hit and from the corners of openings, forking as they go
      function cracks(at, f, fs, hole, len, top, n, mid) {
        if (dmg < .04) return; const near = []; { const m = mid(0, 0), dir = mid(1, 0), ux = dir[0] - m[0], uz = dir[2] - m[2], u = (HP[0] - m[0]) * ux + (HP[2] - m[2]) * uz, off = Math.abs((HP[0] - m[0]) * uz - (HP[2] - m[2]) * ux); if (off < 2.5) for (let i = 0; i < 6 + dmg * 12; i++) { const a = R() * PI * 2; near.push([u + Math.cos(a) * Rb * .7, HP[1] + Math.sin(a) * Rb * .7, a, dmg * (2.4 + R() * 5), 1]); } }
        for (let i = 0; i < dmg * len * 1.3; i++) near.push([R() * len, R() * h, R() * PI * 2, dmg * (1 + R() * 3.2), .6]);
        const c0 = mul(raw, .28);
        const run = (u, y, a, L, k, depth) => { let done = 0; while (done < L) { const s = .16 + R() * .22, u2 = u + Math.cos(a) * s, y2 = y + Math.sin(a) * s, wd = .011 + .024 * k * (1 - done / L) * (.4 + dmg), q = [u2, y2]; if (u2 < .02 || u2 > len - .02 || y2 < .05 || y2 > top(u2 / len) - .03) return; const cl = hole(u, y) || hole(u2, y2);
          if (!cl && f([u, y]) > .02 && f(q) > .02) { const dx = -Math.sin(a) * wd, dy = Math.cos(a) * wd, inn = fs(q) > 0 && fs([u, y]) > 0 ? -.006 : .024, A = [[u - dx, y - dy], [u2 - dx * .8, y2 - dy * .8], [u2 + dx * .8, y2 + dy * .8], [u + dx, y + dy]]; P.poly('crack', A.map(p => at(p[0], p[1], inn < 0 ? 0 : inn).map((v, i) => v + n[i] * .006)), null, c0, n); }
          u = u2; y = y2; a += (R() - .5) * 1.15; done += s; if (depth < 2 && R() < .16) run(u, y, a + (R() < .5 ? -1 : 1) * (.5 + R() * .7), (L - done) * .6, k * .7, depth + 1); } };
        for (const q of near) run(q[0], q[1], q[2], q[3], q[4], 0);
      }

      const show = (L, id) => (L || []).map((b, i) => ({ k: 'win', x0: b.x, x1: b.x + b.w, y0: b.y0 ?? .6, y1: b.y1 ?? Math.min(2.75, floorH - .75), id: id + 'Shop' + i })), clear = (L, S) => [...L, ...S.filter(q => !L.some(b => q.x0 < b.x1 + .2 && q.x1 > b.x0 - .2 && q.y0 < b.y1 && q.y1 > b.y0))];
      const LW = clear(show(o.leftBays, 'left'), side('left')), RW = clear(show(o.rightBays, 'right'), side('right')).filter(q => q.x1 < d - cut - .15);
      const WF = wall([-X, 0, 0], [1, 0, 0], w - cut, front, prof, true), CW = cut ? [{ k: 'win', leaf: true, x0: cut * .707 - .62, x1: cut * .707 + .62, y0: .06, y1: 2.55, id: 'corner' }, ...(o.storeys > 1 && o.upper ? [{ k: 'sash', x0: cut * .707 - .55, x1: cut * .707 + .55, y0: floorH + .75, y1: floorH + 2.5, id: 'cornerUp' }] : [])] : [];
      const WC = cut ? wall([X - cut, 0, 0], [Math.SQRT1_2, 0, -Math.SQRT1_2], cut * Math.SQRT2, CW, () => sideTop) : null;
      const WR = wall([X, 0, -cut], [0, 0, -1], d - cut, RW, () => sideTop), WL = wall([-X, 0, -d], [0, 0, 1], d, LW, () => sideTop), WB = wall([X, 0, -d], [-1, 0, 0], w, back, () => sideTop);
      // the faces that carry awnings, canopies and cornices. pt(x): the place on the wall, x metres from the middle of the run
      const RUN = { front: { o: [-cut / 2, 0], ry: 0, len: w - cut }, right: { o: [X, -(d + cut) / 2], ry: PI / 2, len: d - cut }, left: { o: [-X, -d / 2], ry: -PI / 2, len: d }, cut: { o: [X - cut / 2, -cut / 2], ry: PI / 4, len: cut * Math.SQRT2 } };
      for (const r of Object.values(RUN)) r.pt = x => [r.o[0] + Math.cos(r.ry) * x, r.o[1] - Math.sin(r.ry) * x];
      const faces = ['front', ...(cut ? ['cut'] : []), ...(o.wrap || [])], each = (f, wrap = o.wrap) => { for (const k of faces) if (wrap === o.wrap || k === 'front' || wrap.includes(k)) { const r = RUN[k]; P.at(r.o[0], 0, r.o[1], r.ry); f(r, k); P.pop(); } };

      // ---- floors, roof, the wall between shop and store
      const inside = (x, y, z) => { const k = .2 + .62 * open(x, y, z) + .3 * sm(-3.2, 0, z) * (y < floorH ? 1 : .5); return k; };
      const cutAt = cut, corner = cut > 0;
      function slab(y, z0, z1, under, topK, topC, thick) {
        const s = dmg > .15 ? .5 : 1.6, nx = Math.max(1, Math.ceil((w - .2) / s)), nz = Math.max(1, Math.ceil((z0 - z1) / s)), fx = p => field(p[0], y, p[1]);
        const held = dmg > .2 && thick ? rooted(nx, nz, (i, j) => fx([lerp(-X, X, (i + .5) / nx), lerp(z0, z1, (j + .5) / nz)]) > .1, (i, j) => { const x = lerp(-X, X, (i + .5) / nx), z = lerp(z0, z1, (j + .5) / nz); return (i === 0 || i === nx - 1 || j === nz - 1) && field(i === 0 ? -X : i === nx - 1 ? X : x, y - .8, j === nz - 1 ? -d : z) > .1; }) : null;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (held && !held(i, j)) continue; const x0 = lerp(-X + .1, X - .1, i / nx), x1 = lerp(-X + .1, X - .1, (i + 1) / nx), a = lerp(z0, z1, j / nz), b = lerp(z0, z1, (j + 1) / nz); let Q = [[x0, a], [x1, a], [x1, b], [x0, b]], cut = null; if (corner) { [Q] = clip(Q, p => X - cutAt - p[0] - p[1] - .12); if (Q.length < 3) continue; } if (dmg) { [Q, cut] = clip(Q, fx); if (Q.length < 3) continue; }
          const tt = TILE[topK] || 2; P.poly(topK, Q.map(p => [p[0], y, p[1]]), Q.map(p => [p[0] / tt, p[1] / tt]), Q.map(p => topC(p[0], p[1])), [0, 1, 0]);
          if (thick) { P.poly('inner', [...Q].reverse().map(p => [p[0], y - thick, p[1]]), [...Q].reverse().map(p => [p[0] / 2.4, p[1] / 2.4]), [...Q].reverse().map(p => mul(under, inside(p[0], y - .5, p[1]))), [0, -1, 0]); if (cut) P.poly('dark', [[cut[1][0], y - thick, cut[1][1]], [cut[0][0], y - thick, cut[0][1]], [cut[0][0], y, cut[0][1]], [cut[1][0], y, cut[1][1]]], null, mul(raw, .7)); } }
      }
      const plank = C(o.burnt > .3 ? '#2a221c' : '#8a6a4a'), gravel = C('#a99c86');
      slab(.06, -th, -d + th, plank, 'wood', (x, z) => mul(plank, inside(x, .5, z)), 0);
      if (o.storeys > 1) slab(floorH + .1, -th, -d + th, C('#8a7a62'), 'wood', (x, z) => mul(plank, inside(x, floorH + .5, z)), .22);
      slab(roofY, -th * .6, -d + th * .6, C('#8a7a62').lerp(C('#1a1512'), burnt), 'roof', (x, z) => mul(gravel, .62 + fbm(x * .4 + sd, 1, z * .4, 3) * .6 - burnt * .25), .22);
      const pz = -Math.min(d * .62, 6.2); for (let s = 0; s < o.storeys; s++) { const a = s ? floorH + .1 : .06, b = s || o.storeys < 2 ? roofY - .2 : floorH - .12, m = 6, q = C(['#b9a383', '#9fae9f', '#c4a68c', '#a9b0b4'][seedOf(e.id + s) % 4]).lerp(C('#15110e'), burnt * .9); for (let i = 0; i < m * 2; i++) for (let j = 0; j < 3; j++) { const x0 = lerp(-X + th, X - th, i / m / 2), x1 = lerp(-X + th, X - th, (i + 1) / m / 2), y1 = lerp(a, b, j / 3), y2 = lerp(a, b, (j + 1) / 3); if (!alive((x0 + x1) / 2, (y1 + y2) / 2, pz)) continue; P.poly('inner', [[x0, y1, pz], [x1, y1, pz], [x1, y2, pz], [x0, y2, pz]], [[x0, y1], [x1, y1], [x1, y2], [x0, y2]].map(p => [p[0] / 2.4, p[1] / 2.4]), [[x0, y1], [x1, y1], [x1, y2], [x0, y2]].map(p => mul(q, inside(p[0], p[1], pz) * .9)), [0, 0, 1]); } }
      if (dmg > .3 || adobe) for (let z = -1; z > -d + 1; z -= 1.15) for (let i = 0; i < 6; i++) { const x0 = lerp(-X + .15, X - .15, i / 6), x1 = lerp(-X + .15, X - .15, (i + 1) / 6); if (alive((x0 + x1) / 2, roofY - .3, z, .12) && alive(Math.sign(x0 + x1) * X, roofY - .8, z, .1)) P.rod('wood', mul(plank, inside((x0 + x1) / 2, roofY - .4, z) * .9), [x0, roofY - .36, z], [x1, roofY - .36, z], .1, 5); }

      // ---- what stands inside, for the windows to show
      const thing = (k, c, x, y, z, a, b, g, ry = 0) => { if (!alive(x, y, z, .25)) return; const push = dmg > .3 ? clamp(1 - field(x, y, z) / 3) : 0; P.box(k, mul(c.clone().lerp(C('#1a1512'), burnt * .8), clamp(inside(x, y, z) * 1.35, 0, 1.1)), x, y - push * b * .1, z, a, b, g, [push * (R() - .5) * 1.4, ry + push * (R() - .5) * 2, push * (R() - .5) * 1.2]); };
      const cafe = o.bays === 'cafe' || o.booths;
      for (const q of front) if (q.k === 'win') {   // the window's own display
        const cx = -X + (q.x0 + q.x1) / 2, n = Math.max(2, (q.x1 - q.x0) / .5 | 0); if (cafe) { thing('paint', C('#8d2f2a'), cx, .5, -1.25, q.x1 - q.x0, .95, .16); thing('paint', C('#d8d2c0'), cx, .76, -1.75, 1.2, .05, .75); thing('steel', C('#8a8d8e'), cx, .38, -1.75, .08, .74, .08); continue; }
        thing('wood', C('#9a7a56'), cx, .32, -.85, q.x1 - q.x0 - .1, .5, .85); for (let i = 0; i < n; i++) { const hh = .18 + R() * .6; thing('paint', GOODS[R() * GOODS.length | 0], cx + (i - (n - 1) / 2) * .5, .58 + hh / 2, -.7 - R() * .4, .2 + R() * .2, hh, .2 + R() * .15, R()); }
      }
      if (o.bays !== 'garage') { for (const s of [-1, 1]) for (let y = .5; y < Math.min(2.3, floorH - .6); y += .48) for (let z = -2; z > pz + .6; z -= .8) { thing('wood', C('#7d6248'), s * (X - th - .25), y, z, .42, .04, .8); for (let k = 0; k < 2; k++) thing('paint', GOODS[R() * GOODS.length | 0], s * (X - th - .22), y + .17, z - .2 + k * .4, .28, .16 + R() * .16, .26); } thing('wood', C('#6d4f36'), 0, .55, pz + 1.3, Math.min(4, w * .4), 1, .6); }
      if (o.storeys > 1) for (const q of front) if (q.k === 'sash') { const cx = -X + (q.x0 + q.x1) / 2, drop = R() * .9 + .25; if (alive(cx, q.y1, -.5, .3)) P.box('cloth', mul(C(['#d8cdb4', '#b7a07a', '#8e9a94'][R() * 3 | 0]), .55), cx, q.y1 - drop / 2, -th - .12, q.x1 - q.x0, drop, .015); }

      // ---- glass and frames
      const bar = (k, c, a, b, wd, dp) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = dmg > .15 ? Math.max(1, Math.ceil(L / .5)) : 1; for (let i = 0; i < n; i++) { const p = a.map((v, j) => lerp(v, b[j], i / n)), q = a.map((v, j) => lerp(v, b[j], (i + 1) / n)), m = p.map((v, j) => (v + q[j]) / 2); if (!alive(...m, .08)) continue; const f = dmg > .2 ? clamp(1 - field(...m) / .9) * .1 : 0, vert = Math.abs(b[1] - a[1]) > L * .7; P.box(k, c, m[0] + (R() - .5) * f, m[1], m[2] + (R() - .5) * f, vert ? wd : Math.abs(q[0] - p[0]) > .01 ? Math.abs(q[0] - p[0]) + .001 : dp, vert ? Math.abs(q[1] - p[1]) + .001 : wd, !vert && Math.abs(q[2] - p[2]) > .01 ? Math.abs(q[2] - p[2]) : dp, f ? [0, 0, (R() - .5) * f * 3] : null); } };
      // a pane in a wall: whole, or broken outward from a point, with pieces left in the frame and the rest on the ground
      function pane(W, x0, x1, y0, y1, inn, s, spill = true) {
        const g = (x, y, k = 0) => W.at(x, y, inn).map((v, i) => v + W.n[i] * (k + bat * y)), wd = x1 - x0, ht = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, m = W.mid(cx, cy); if (!alive(...m, .1)) s = 1;
        if (s < .03) { P.poly('glass', [g(x0, y0), g(x1, y0), g(x1, y1), g(x0, y1)], null, C('#fff'), W.n); return; }
        const px = lerp(x0, x1, .25 + R() * .5), py = lerp(y0, y1, .3 + R() * .4), nr = 11 + (R() * 5 | 0), big = Math.hypot(wd, ht), rays = Array.from({ length: nr }, (_, i) => (i + (R() - .5) * .75) / nr * PI * 2), rr = [0, .1, .24, .44, .75, 1.3].map(v => v * big);
        const far = a => { const c = Math.cos(a), n = Math.sin(a); return Math.min(c > 0 ? (x1 - px) / c : c < 0 ? (x0 - px) / c : 1e9, n > 0 ? (y1 - py) / n : n < 0 ? (y0 - py) / n : 1e9); }, pt = (a, r) => { const e = Math.min(r, far(a)); return [px + Math.cos(a) * e, py + Math.sin(a) * e]; };
        const J = rays.map(() => rr.map((v, k) => k && k < 5 ? v * (.8 + R() * .4) : v));
        for (let i = 0; i < nr; i++) for (let k = 0; k + 1 < rr.length; k++) { const a = rays[i], b = rays[(i + 1) % nr] + (i + 1 === nr ? PI * 2 : 0), Ja = J[i], Jb = J[(i + 1) % nr]; if (far(a) <= Ja[k] && far(b) <= Jb[k]) continue; const q = [pt(a, Ja[k]), pt(a, Ja[k + 1]), pt(b, Jb[k + 1]), pt(b, Jb[k])], ex = far(a) <= Ja[k + 1] || far(b) <= Jb[k + 1];
          const gone = s < .3 ? k < 1 && s > .15 : ex ? R() < (s - .25) * 1.15 : R() < s * 2.1 - k * .12; const mm = W.mid((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2); if (gone || !alive(...mm, .1)) continue;
          const corner = ex && k < 4 && Math.abs(q[1][0] - q[2][0]) > .02 && Math.abs(q[1][1] - q[2][1]) > .02 ? [Math.cos((a + b) / 2) > 0 ? x1 : x0, Math.sin((a + b) / 2) > 0 ? y1 : y0] : null, Q = corner ? [q[0], q[1], corner, q[2], q[3]] : q; P.poly('glass', Q.map(p => g(...p)), null, C('#fff'), W.n);
          for (const [A, B] of [[q[0], q[1]], [q[1], q[2]]]) { const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < .03) continue; const ox = -dy / L * .0035, oy = dx / L * .0035; P.poly('lines', [g(A[0] - ox, A[1] - oy, .004), g(B[0] - ox, B[1] - oy, .004), g(B[0] + ox, B[1] + oy, .004), g(A[0] + ox, A[1] + oy, .004)], null, C('#fff'), W.n); } }
        if (spill && s > .15) { const n = Math.min(lite ? 40 : 110, wd * ht * 34 * s) | 0, hi = y0; for (let i = 0; i < n; i++) { const out = (R() ** 1.7) * (1.2 + hi * .35 + dmg * 2.4) * (R() < .75 ? 1 : -.6) + .1, u = cx + (R() - .5) * (wd + out * .9), p = W.at(u, 0, 0), k = .02 + R() ** 2.4 * .16, a = R() * 6.3, v = [p[0] + W.n[0] * out, gl(p[0] + W.n[0] * out, p[2] + W.n[2] * out) + .012 + R() * .012, p[2] + W.n[2] * out], tl = (R() - .5) * .1, c = mul(C('#a9c4c2'), .7 + R() * .6); P.poly('shard', [[v[0] + Math.cos(a) * k, v[1] + tl * k, v[2] + Math.sin(a) * k], [v[0] + Math.cos(a + 2.3) * k * .6, v[1] + .004, v[2] + Math.sin(a + 2.3) * k * .6], [v[0] + Math.cos(a + 4) * k * .8, v[1], v[2] + Math.sin(a + 4) * k * .8]].reverse(), null, c, [tl, 1, tl]); } }
      }
      const V = (W, u, y, inn) => W.at(u, y, inn).map((v, i) => v + W.n[i] * bat * y);
      const sashIn = (W, q) => { const inn = adobe ? .24 : .14, c = trim, p = (x, y) => V(W, x, y, inn); const s = broken(q.id, ...W.mid((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2)), my = (q.y0 + q.y1) / 2, mx = (q.x0 + q.x1) / 2; for (const x of [q.x0 + .04, q.x1 - .04]) bar('paint', c, p(x, q.y0), p(x, q.y1), .08, .08); for (const y of [q.y0 + .04, my, q.y1 - .04]) bar('paint', c, p(q.x0, y), p(q.x1, y), .07, .08); const a = p(q.x0 - .12, q.y0 - .05), b = p(q.x1 + .12, q.y0 - .05); bar('paint', mul(c, 1.15), a.map((v, i) => v + W.n[i] * (inn + .03)), b.map((v, i) => v + W.n[i] * (inn + .03)), .1, .2);
        pane(W, q.x0 + .06, q.x1 - .06, q.y0 + .06, my - .02, inn + .02, s); pane(W, q.x0 + .06, q.x1 - .06, my + .02, q.y1 - .06, inn - .01, s * .9, false); if (adobe) { const l = p(q.x0 - .15, q.y1 + .1), r = p(q.x1 + .15, q.y1 + .1); bar('wood', C('#6b4a30'), l.map((v, i) => v + W.n[i] * (inn - .02)), r.map((v, i) => v + W.n[i] * (inn - .02)), .2, .12); } };
      for (const [W, L] of [[WF, front], [WL, LW], [WR, RW], [WB, back], ...(cut ? [[WC, CW]] : [])]) for (const q of L) {
        const wq = q.x1 - q.x0, cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2;
        if (q.k === 'sash') { sashIn(W, q); continue; }
        if (q.k === 'win') { const inn = .2, p = (x, y) => V(W, x, y, inn), s = broken(q.id, ...W.mid(cx, cy)), n = Math.max(1, Math.round(wq / 1.5)), tr = q.y1 - q.y0 > 1.9 ? q.y1 - .5 : 0;
          for (const x of [q.x0 + .04, q.x1 - .04]) bar('paint', trim, p(x, q.y0), p(x, q.y1), .08, .1); for (const y of [q.y0 + .05, q.y1 - .05, ...(tr ? [tr] : [])]) bar('paint', trim, p(q.x0, y), p(q.x1, y), y < q.y0 + .1 ? .11 : .07, .1); for (let i = 1; i < n; i++) bar('paint', trim, p(lerp(q.x0, q.x1, i / n), q.y0), p(lerp(q.x0, q.x1, i / n), tr || q.y1), .06, .08);
          for (let i = 0; i < n; i++) pane(W, lerp(q.x0, q.x1, i / n) + .04, lerp(q.x0, q.x1, (i + 1) / n) - .04, q.y0 + .08, (tr || q.y1) - .03, inn, clamp(s + (s > .05 && s < .95 ? (R() - .5) * .5 : 0))); if (tr) pane(W, q.x0 + .08, q.x1 - .08, tr + .03, q.y1 - .07, inn, s * .85, false);
          const y = q.y0 - .02, a = V(W, q.x0 - .08, y, 0), b = V(W, q.x1 + .08, y, 0); bar('paint', mul(trim, 1.2), a, b, .07, .2); if (!adobe && q.y0 > .45 && dmg < .9) for (let i = 0; i < wq / .5 - .3; i++) { const u = q.x0 + .25 + i * .5; if (u < q.x1 - .1) { const m = V(W, u, q.y0 / 2 + .04, -.012); if (alive(...W.mid(u, .3), .1) && !o.tiled) P.box('paint', mul(trim, .8 + (i % 2) * .12), m[0], m[1], m[2], .46, q.y0 - .16, .03, [0, Math.atan2(W.n[0], W.n[2]), 0]); } }
          if (q.leaf && s < .9) { bar('paint', trim, p(q.x0, .95), p(q.x1, .95), .09, .08); bar('paint', trim, p(q.x0, .22), p(q.x1, .22), .22, .06); }
          continue; }
        if (q.k === 'back') { const m = V(W, cx, cy, .1); if (alive(...m, .1)) P.box('wood', mul(trim, .8), m[0], m[1], m[2], wq, q.y1, .06); continue; }
        if (q.k === 'garage') { const n = 7, up = q.open ?? (noise(q.x0 + sd, 1) > .55 ? .55 : 0), m0 = W.mid(cx, 1); for (let i = 0; i < n; i++) { const y = lerp(q.y1 * up, q.y1, (i + .5) / n), m = V(W, cx, y, .22); if (y > q.y1) break; if (alive(...m, .1)) P.box('metal', mul(C(o.door || '#cfd0c8'), .85 + (i % 2) * .08), m[0], m[1], m[2], wq - .02, q.y1 * (1 - up) / n - .015, .04); } continue; }
        // a door: set back, with glass beside the way in
        const deep = q.y1 > 2.3 && wq > 1.4 ? .95 : .12, z = -deep - .06, dx = -X + cx, L = -X + q.x0, Rr = -X + q.x1, dw = Math.min(1.02, wq - .16), dh = Math.min(2.15, q.y1 - .1), s = broken(q.id, dx, 1.3, 0), ok = alive(dx, 1.2, -.3, .1);
        if (deep > .5) { for (const [a, sgn] of [[L, 1], [Rr, -1]]) for (const [p0, p1] of [[0, .55], [.55, dh], [dh, q.y1]]) if (alive(a, (p0 + p1) / 2, -deep / 2, .1)) { if (p0 === .55 && !adobe) { P.box('paint', trim, a, dh / 2 + .3, -deep, .07, dh - .55, .07); if (broken(q.id, a, 1, 0) < .6) P.poly('glass', [[a, p0, 0], [a, p0, -deep], [a, p1, -deep], [a, p1, 0]], null, C('#fff'), [sgn, 0, 0]); } else P.poly(skin, sgn > 0 ? [[a, p0, 0], [a, p0, -deep], [a, p1, -deep], [a, p1, 0]] : [[a, p0, -deep], [a, p0, 0], [a, p1, 0], [a, p1, -deep]], [[0, 0], [.4, 0], [.4, (p1 - p0) / t0()], [0, (p1 - p0) / t0()]], mul(col, .72), [sgn, 0, 0]); } if (alive(dx, q.y1, -.5, .1)) P.poly('dark', [[L, q.y1, 0], [L, q.y1, -deep], [Rr, q.y1, -deep], [Rr, q.y1, 0]].reverse(), null, mul(col, .42), [0, -1, 0]); P.poly('stucco', [[L, .075, .05], [Rr, .075, .05], [Rr, .075, -deep], [L, .075, -deep]], [[0, 0], [wq, 0], [wq, 1], [0, 1]], C('#9b8f80'), [0, 1, 0]); }
        if (!ok) continue; const ajar = dmg > .3 ? -(.3 + R() * 1.1) : 0; for (const [a, b] of [[L, dx - dw / 2], [dx + dw / 2, Rr]]) if (b - a > .1) { P.box('paint', trim, (a + b) / 2, .3, z, b - a, .5, .06); if (s < .6) P.poly('glass', [[a, .55, z], [b, .55, z], [b, dh, z], [a, dh, z]], null, C('#fff'), [0, 0, 1]); } P.box('paint', trim, dx, dh + .04, z, wq, .09, .1); if (q.y1 - dh > .25 && s < .7) P.poly('glass', [[L, dh + .08, z], [Rr, dh + .08, z], [Rr, q.y1 - .03, z], [L, q.y1 - .03, z]], null, C('#fff'), [0, 0, 1]);
        for (const a of [dx - dw / 2, dx + dw / 2]) P.box('paint', trim, a, dh / 2, z, .07, dh, .1); P.at(dx - dw / 2, 0, z, -ajar); const leaf = C(o.door || o.trim), solid = o.bays === 'house'; if (solid) { P.box('wood', leaf, dw / 2, dh / 2, 0, dw - .05, dh - .04, .05); } else { P.box('wood', leaf, dw / 2, .38, 0, dw - .05, .66, .05); P.box('wood', leaf, dw / 2, dh - .12, 0, dw - .05, .2, .05); for (const a of [.09, dw - .09]) P.box('wood', leaf, a, dh / 2, 0, .13, dh - .04, .05); if (s < .5) P.poly('glass', [[.12, .7, 0], [dw - .12, .7, 0], [dw - .12, dh - .2, 0], [.12, dh - .2, 0]], null, C('#fff'), [0, 0, 1]); } P.rod('steel', C('#b99a5a'), [dw - .13, .95, .07], [dw - .13, 1.2, .07], .015, 5); P.pop();
        function t0() { return TILE[skin]; }
      }

      // ---- the top of the wall: a rounded lip on adobe, a coping or cornice elsewhere
      const cap = (W, top, len) => { const n = Math.ceil(len / .5); for (let i = 0; i < n; i++) { const a = len * i / n, b = len * (i + 1) / n, ya = top(a / len), yb = top(b / len), m = W.mid((a + b) / 2, (ya + yb) / 2); if (Math.abs(ya - yb) > .28 || dmg && field(m[0], (ya + yb) / 2, m[2]) < .02) continue; const pa = W.at(a, ya, th / 2), pb = W.at(b, yb, th / 2); if (adobe) { P.by(new T.Matrix4()); P.rod('adobe', mul(col, .95 + noise(a, sd) * .1), pa, pb, th * .52, 9); P.pop(); } else { const L = Math.hypot(b - a, yb - ya) + .01, m2 = pa.map((v, j) => (v + pb[j]) / 2), hor = Math.abs(W.U[0]) > .5; P.box(o.style === 'metal' ? 'steel' : 'stucco', mul(o.coping ? C(o.coping) : C('#b9a78c'), .92), m2[0], m2[1] + .04, m2[2], hor ? L : th + .12, .09, hor ? th + .12 : L, hor ? [0, 0, Math.atan2(yb - ya, b - a) * W.U[0]] : null); } } };
      if (!o.pitch) { cap(WF, prof, w - cut); cap(WR, () => sideTop, d - cut); cap(WL, () => sideTop, d); cap(WB, () => sideTop, w); if (cut) { P.at(X - cut / 2, 0, -cut / 2, PI / 4); P.box('stucco', mul(o.coping ? C(o.coping) : C('#b9a78c'), .92), 0, sideTop + .04, -th / 2, cut * Math.SQRT2 + .1, .09, th + .12); P.pop(); } }
      const fz = y => -bat * y;
      if (o.cornice) { const y = h - .42, big = o.corniceH || 1; each((r, k) => { const n = Math.max(2, Math.round(r.len / .6)), ww = r.len / n, end = k === 'front' ? .3 : 0; for (let i = 0; i < n; i++) { const x = lerp(-r.len / 2, r.len / 2, (i + .5) / n), [a, b] = r.pt(x); if (!alive(a, y, b, .15)) continue; const wd = ww + .004, last = (i === 0 || i === n - 1) && faces.length > 1 ? .28 : 0, sx = i ? 1 : -1; P.box('stucco', C(o.cornice), x + sx * last / 2, y + .3 * big, .17, wd + last, .22 * big, .44); P.box('stucco', mul(C(o.cornice), .92), x, y + .1 * big, .1, wd, .2 * big, .26); P.box('stucco', mul(C(o.cornice), .84), x, y - .16 * big, .05, wd, .34 * big, .12); } if (o.storeys > 1 && o.belt !== false) for (let i = 0; i < n; i++) { const x = lerp(-r.len / 2, r.len / 2, (i + .5) / n), [a, b] = r.pt(x); if (alive(a, floorH + .2, b, .15)) P.box('stucco', mul(C(o.cornice), .95), x, floorH + .22, .06, ww + .004, .2, .18); } }); }
      if (o.pilasters) for (let i = 0; i <= o.pilasters; i++) { const x = lerp(-X + .22, X - .22, i / o.pilasters); for (let y = .1; y < roofY; y += .5) if (alive(x, y + .25, 0, .1) && !front.some(q => x + X > q.x0 - .2 && x + X < q.x1 + .2 && y + .5 > q.y0 && y < q.y1)) P.box(skin, mul(col, 1.05), x, y + .25, .07, .42, .502, .16); }
      if (o.vigas) { const n = Math.round(w / 1.05); for (let i = 0; i < n; i++) { const x = lerp(-X, X, (i + .5) / n), y = roofY - .35, m = field(x, y, 0); if (m < .12) continue; const sag = dmg && m < .8 ? (R() - .3) * .5 : 0; P.rod('wood', C('#6f4e33').multiplyScalar(.8 + R() * .4), [x, y, -.6], [x + sag * .4, y - .02 - sag, .55 + R() * .2 + fz(y)], .095, 8); } }
      if (o.canales) for (const x of [-w * .3, w * .32]) if (alive(x, roofY + .05, 0, .2)) { P.box('wood', C('#7a583a'), x, roofY + .02, .35 + fz(roofY), .2, .04, .95); for (const s of [-.1, .1]) P.box('wood', C('#7a583a'), x + s, roofY + .08, .35 + fz(roofY), .03, .14, .95); }

      // ---- over the pavement: awning, porch, steel canopy, balcony, marquee. In pieces, so that what has lost its wall hangs or falls
      const fw = o.front, over = o.frontWrap ?? o.wrap, turns = cut || over?.length, along = (r, size, f) => { const n = Math.max(1, Math.round(r.len / size)); for (let i = 0; i < n; i++) { const x = lerp(-r.len / 2, r.len / 2, (i + .5) / n), [a, b] = r.pt(x); f(x, r.len / n, i, y => dmg < .2 ? 0 : clamp(1.15 - field(a, y, b) / (.8 + dmg * 1.6)), n); } }, seg = (n, f) => { for (let i = 0; i < n; i++) { const x0 = lerp(-X, X, i / n), x1 = lerp(-X, X, (i + 1) / n), x = (x0 + x1) / 2; f(x, x1 - x0, i); } }, hang = (x, y) => dmg < .2 ? 0 : clamp(1.15 - field(x, y, 0) / (.8 + dmg * 1.6));
      if (fw === 'awning') { const y = Math.min(floorH - .3, 3.05), A = C(o.awning || '#7d3b30'), B = C(o.stripe || o.awning || '#7d3b30'), deep = o.deep || 1.35; each((r, face) => { along(r, .45, (x, ww, i, hg, n) => { const g = hg(y); if (g > .97) return; const c = mul((i / 2 | 0) % 2 ? A : B, .9 + noise(i * .7, sd) * .2), dp = deep, dy = lerp(.46 * deep, 1.5, g), z1 = lerp(dp, .35, g) + (noise(i * .9, sd * 2) - .5) * g * .5, up = [0, .9, .4], out = turns && g < .5 ? dp * (cut || face === 'cut' ? .41 : 1) : 0, l = i === 0 && (face !== 'front' && face !== 'left' || o.wrap?.includes('left') && face === 'front') ? -out : 0, rr = i === n - 1 && (face === 'left' || (cut || o.wrap?.includes('right')) && face !== 'right') ? out : 0, a = [x - ww / 2, y, .03], b = [x + ww / 2, y, .03], p = [x + ww / 2 + rr, y - dy, z1], q = [x - ww / 2 + l, y - dy, z1], drop = o.awningText ? .42 : .2; P.poly('cloth', [q, p, b, a], null, c, up); P.poly('cloth', [[q[0], q[1] - drop, q[2]], [p[0], p[1] - drop, p[2]], p, q], null, mul(c, .92), [0, 0, 1]); if (i % 6 === 0 && g < .5) P.rod('steel', C('#3a3a38'), [x, y - .46 * deep - .13, .03], [x, y - .46 * deep, dp], .014, 5); });
        const at = r.pt(0), tx = o.awningText; if (tx && face !== 'cut' && (dmg < .2 || field(at[0], y, at[1]) > 1.2)) put(tx.text, tx, [0, y - .46 * deep - .21, deep + .015], [1, 0, 0], tx.h || .34, r.len * .9); }, over); }
      if (fw === 'flute') { const y = Math.min(floorH - .55, 2.95), top = o.fluteTop || .95; each((r, face) => { along(r, .2, (x, ww, i, hg) => { const g = hg(y); if (g > .8) return; P.by(new T.Matrix4().makeRotationX(g * .7).setPosition(x, y, 0)); P.box('steel', mul(C(o.canopy || '#d5d6d2'), i % 2 ? 1.05 : .55), 0, top / 2, i % 2 ? .3 : .25, ww + .002, top - .16, .06); P.pop(); });
        const cor = face === 'cut' ? 0 : cut ? .12 : 0; along(r, .9, (x, ww, i, hg) => { if (hg(y) > .6) return; const c = C(o.canopyTrim || '#e6e2d6'); P.box('paint', c, x, y + .04, .2, ww + .004 + cor, .09, .42); P.box('paint', c, x, y + top - .02, .22, ww + .004 + cor, .16, .48); P.box('paint', mul(c, .9), x, y + top + .1, .12, ww + .004, .14, .28); }); }); }
      if (o.hoods && o.storeys > 1) for (const q of front) if (q.k === 'sash') { const x = -X + (q.x0 + q.x1) / 2, y = q.y1 + .22, g = hang(x, y); if (g > .5) continue; const c = C(o.hoods), hw = .85; for (let i = 0; i < 8; i++) { const a = lerp(-hw, hw, i / 8), b = lerp(-hw, hw, (i + 1) / 8), k = mul(c, i % 2 ? .82 : 1); P.poly('cloth', [[x + a, y - .75, .85], [x + b, y - .75, .85], [x + b, y, .03], [x + a, y, .03]], null, k, [0, .8, .5]); P.poly('cloth', [[x + a, y - .93, .85], [x + b, y - .93, .85], [x + b, y - .75, .85], [x + a, y - .75, .85]], null, mul(k, .9), [0, 0, 1]); } for (const s of [-1, 1]) P.poly('cloth', [[x + s * hw, y - .75, .85], [x + s * hw, y - .75, .03], [x + s * hw, y, .03]], null, mul(c, .7), [s, 0, 0]); }
      if (fw === 'porch') { const y = Math.min(floorH - .15, 3.1), dp = 2.55, W0 = C(o.wood || '#6d4c32'), n = Math.max(2, Math.round(w / 3)), up = []; for (let i = 0; i <= n; i++) { const x = lerp(-X + .2, X - .2, i / n), g = hang(x, y); up.push(g < .8); if (g > .8) { P.rod('wood', W0, [x, .25, dp - .3], [x + (R() - .5) * 2.4, .16, dp + 1.4 + R()], .12, 8); continue; } const ln = g * .5 * (R() - .5); P.rod('wood', W0, [x, .15, dp - .15], [x + ln, y - .28, dp - .15], .115, 9, .1); P.box('wood', W0, x + ln, y - .2, dp - .15, .8, .14, .2); P.box('wood', W0, x + ln, y - .31, dp - .15, .46, .1, .2); }
        const m = Math.round(w / .8); seg(m, (x, ww, i) => { const g = hang(x, y); if (g > .85) return; const k = clamp((x + X) / w * n, 0, n), sag = up[Math.floor(k)] && up[Math.ceil(k)] ? 0 : .7, dz = dp + .25, dy = -sag * 1.7 - g * .5; P.rod('wood', mul(W0, .9), [x, y + .02, -.1], [x, y + dy, dz], .075, 6); if (!sag) P.box('wood', W0, x, y - .06, dp - .15, ww + .01, .18, .2); for (let j = 0; j < 4; j++) { const a = j / 4, b = (j + 1) / 4, q = [[x - ww / 2, y + .1 + dy * b, dz * b], [x + ww / 2, y + .1 + dy * b, dz * b], [x + ww / 2, y + .1 + dy * a, dz * a], [x - ww / 2, y + .1 + dy * a, dz * a]]; if (g > .4 && R() < g * .6) continue; const c = mul(o.style === 'adobe' ? C('#a98d6c') : C('#8b7660'), .85 + R() * .25); P.poly('metal', q, q.map(p => [p[0] / 1.6, p[2] / 1.6]), c); P.poly('wood', [...q].reverse().map(p => [p[0], p[1] - .03, p[2]]), [...q].reverse().map(p => [p[2] / 1.2, p[0] / 1.2]), mul(W0, .5)); } }); }
      if (fw === 'steel') { const mq = false, y = Math.min(floorH - .2, o.canopyY || 3.25), dp = o.deep || 1.9, c = C(o.canopy || '#7f8a86'), hh = o.canopyH || .2; each((r, face) => { along(r, .9, (x, ww, i, hg, n) => { const g = hg(y); if (g > .9) return; const wide = turns && face !== 'cut' ? dp * (cut ? .41 : 1) : 0, l = i === 0 && face === 'front' && o.wrap?.includes('left') ? wide : 0, rr = i === n - 1 && face === 'front' && (cut || o.wrap?.includes('right')) ? wide : 0, ll = face === 'right' && cut && i === 0 ? wide : l, wd = ww + ll + rr, a = g * 1.25; x += (rr - ll) / 2; if (o.posts && (i % 3 === 0 || i === n - 1) && g < .4) P.rod('paint', C(o.posts), [x, .1, dp - .15], [x, y + .02, dp - .15], .06, 7); P.by(new T.Matrix4().makeRotationX(a).setPosition(x, y, 0)); P.box('paint', mul(c, .95), 0, hh / 2, dp / 2, wd + .004, hh, dp); P.box('paint', C(o.canopyTrim || '#c9b489'), 0, hh - .05, dp + .012, wd + .004, .07, .03); P.box('paint', C(o.canopyTrim || '#c9b489'), 0, .04, dp + .012, wd + .004, .07, .03); P.pop(); if (!o.posts && i % 3 === 1 && g < .4) P.rod('steel', C('#4c4f50'), [x, y + 1.35, 0], [x, y + hh, dp - .25], .018, 5); }); const tx = o.canopyText, at = r.pt(0); if (tx && face !== 'cut' && (dmg < .2 || field(at[0], y, at[1]) > 1.4)) put(tx.text, tx, [0, y + hh / 2, dp + .035], [1, 0, 0], tx.h || .4, r.len * .8); }, over); }
      if (fw === 'balcony') { const y = floorH + .05, dp = 1.7, W0 = C(o.wood || '#5b4634'), m = Math.round(w / .7); seg(m, (x, ww, i) => { const g = hang(x, y); if (g > .85) return; const a = g * 1.1; P.by(new T.Matrix4().makeRotationX(a).setPosition(x, y, 0)); P.box('wood', W0, 0, 0, dp / 2, ww + .004, .1, dp); P.box('wood', mul(W0, .9), 0, -.12, dp / 2, .1, .16, dp); if (g < .6) { P.box('wood', W0, 0, 1, dp - .06, ww + .004, .07, .07); for (let k = 0; k < 4; k++) P.box('wood', W0, (k - 1.5) * ww / 4, .52, dp - .06, .035, .94, .035); } P.pop(); }); for (let i = 0; i <= 3; i++) { const x = lerp(-X + .15, X - .15, i / 3); if (hang(x, y) < .6) P.rod('wood', W0, [x, .15, dp - .12], [x, y, dp - .12], .085, 8); } }

      // ---- the sign
      function put(text, sg, at, U, hh, max) { const q = write(text, { col: sg.col, bg: sg.bg, font: sg.font, worn: sg.worn }); let ww = hh * q[4]; if (max && ww > max) { hh *= max / ww; ww = max; } const a = [at[0] - U[0] * ww / 2, at[1] - hh / 2, at[2] - U[2] * ww / 2], b = [at[0] + U[0] * ww / 2, a[1], at[2] + U[2] * ww / 2]; P.poly('sign', [a, b, [b[0], a[1] + hh, b[2]], [a[0], a[1] + hh, a[2]]], [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]], C('#fff'), [-U[2], 0, U[0]]); return ww; }
      const rough = field; for (const sg of [o.sign || []].flat()) {
        const run = RUN[sg.face || 'front'], w = run.len, X = w / 2, field = (x, y) => { const [a, b] = run.pt(x); return rough(a, y, b); };
        const y = sg.y ?? (o.storeys > 1 ? floorH + .38 : Math.min(roofY + .06, floorH + .15)), x = (sg.x || 0) * X; P.at(run.o[0], 0, run.o[1], run.ry);
        if (sg.kind === 'blade') { const hh = sg.h || 2.6, zy = sg.y ?? floorH + 1.7, f = field(x, zy, 0); if (f > .25) { const n = sg.text.length, a = dmg && f < 1.4 ? .28 : 0; P.by(new T.Matrix4().makeRotationZ(a).setPosition(x, zy + hh / 2, 0)); P.box('paint', C(sg.bg || '#7a2f2a'), 0, -hh / 2, .75, .16, hh, .9); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const q = write(sg.text[i], { col: sg.col || '#f3e7c8', worn: .3 }), k = Math.min(.62, hh / n * .92), yy = -hh * (i + .5) / n, sw = k * q[4] / 2; P.poly('sign', [[s * .09, yy - k / 2, .75 + s * sw], [s * .09, yy - k / 2, .75 - s * sw], [s * .09, yy + k / 2, .75 - s * sw], [s * .09, yy + k / 2, .75 + s * sw]], [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]], C('#fff'), [s, 0, 0]); } for (const yy of [-.3, -hh + .3]) P.rod('steel', C('#3b3a38'), [0, yy, -.05], [0, yy, .4], .03, 5); P.pop(); } }
        else { const f = Math.min(field(x, y, 0), field(x - w * .18, y, 0), field(x + w * .18, y, 0)), hh = sg.h || .62; if (f > .15) { const a = dmg > .2 && f < 1.3 ? (R() < .5 ? -.16 : .16) : 0, board = sg.kind !== 'paint'; P.by(new T.Matrix4().makeRotationZ(a).setPosition(x, y - Math.abs(a) * 1.5, fz(y) + (adobe ? .12 : .02))); if (board) { const q = write(sg.text, { col: sg.col, bg: sg.bg || '#e6d9bb', font: sg.font, worn: sg.worn }), ww = Math.min(w * .82, hh * q[4]); P.box('paint', mul(C(sg.bg || '#e6d9bb'), .8), 0, 0, .035, ww + .06, hh + .06, .06); put(sg.text, { ...sg, bg: sg.bg || '#e6d9bb' }, [0, 0, .07], [1, 0, 0], hh, w * .82); } else put(sg.text, sg, [0, 0, .012], [1, 0, 0], hh, w * .82); P.pop(); } }
        P.pop();
      }
      if (o.mural) { const m = WR.at(d * .4, h * .5, -.02); if (alive(...m, .5)) put(o.mural.text, { worn: 1.6, ...o.mural }, m, [0, 0, -1], o.mural.h || 1.1, d * .7); }

      // ---- a pitched roof over the walls: two slopes in pieces, a gable at each end
      if (o.pitch) {
        const rh = o.pitch.h || 2.4, rc = C(o.pitch.col || '#7d6a58'), k = o.pitch.metal ? 'metal' : 'shingle', eave = .4, s = dmg > .1 ? .6 : 2.4, nx = Math.ceil((w + .6) / s), nz = Math.ceil(d / 2 / s), H = z => h - .1 + rh * (1 - Math.abs(z + d / 2) / (d / 2)), tt = TILE[k], L = Math.hypot(rh, d / 2); let bare_ = false;
        for (const side of [1, -1]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = lerp(-X - .3, X + .3, i / nx), x1 = lerp(-X - .3, X + .3, (i + 1) / nx), zz = q => side > 0 ? lerp(eave, -d / 2, q / nz) : lerp(-d - eave, -d / 2, q / nz), a = zz(j), b = zz(j + 1), m = [(x0 + x1) / 2, H((a + b) / 2), (a + b) / 2]; if (dmg && !alive(m[0], h - .7, clamp(m[2], -d, 0), .1)) { bare_ ||= Math.abs(m[0]) < w * .45 && side > 0; continue; } const v = q => (q / nz) * L / tt, Q = [[x0, H(a), a], [x1, H(a), a], [x1, H(b), b], [x0, H(b), b]], uv = [[x0 / tt, v(j)], [x1 / tt, v(j)], [x1 / tt, v(j + 1)], [x0 / tt, v(j + 1)]], c = mul(rc, .82 + noise(i * .7 + sd, j * .7, side) * .3).lerp(C('#17130f'), burnt * .5), f = side > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2], nn = [0, d / 2, side * rh]; P.poly(k, f.map(q => Q[q]), f.map(q => uv[q]), c, nn); P.poly('inner', [...f].reverse().map(q => [Q[q][0], Q[q][1] - .1, Q[q][2]]), null, mul(rc, .3), nn.map(q => -q)); if (!j) P.box('paint', mul(trim, 1), m[0], H(a) - .08, a, x1 - x0 + .002, .2, .06); }
        for (const e2 of [-1, 1]) { const x = e2 * X, n = dmg > .1 ? 14 : 4; for (let j = 0; j < n; j++) { const a = -d * j / n, b = -d * (j + 1) / n; if (!alive(x, h - .7, (a + b) / 2, .1)) continue; const ya = H(a) - .06, yb = H(b) - .06, q = [[x, h - .2, a], [x, h - .2, b], [x, yb, b], [x, ya, a]], u = q.map(p => [p[2] / TILE[skin], p[1] / TILE[skin]]), f = e2 > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2]; P.poly(skin, f.map(i => q[i]), f.map(i => u[i]), mul(col, .92 + noise(j, sd) * .1), [e2, 0, 0]); } P.box('paint', trim, x + e2 * .02, h + rh * .3, -d / 2, .05, 1.1, .9); for (let i = 0; i < 6; i++) P.box('paint', mul(trim, .7), x + e2 * .05, h + rh * .3 - .42 + i * .17, -d / 2, .03, .04, .8); }
        const tx = o.pitch.text; if (tx && !bare_) { const q = write(tx, { col: o.pitch.textCol || '#e9e4da', worn: .8, font: '900 96px Arial, sans-serif' }), hh = L * .42, ww = Math.min(w * .86, hh * q[4] * .8), z0 = -d * .1, z1 = z0 - hh * (d / 2) / L; P.poly('sign', [[-ww / 2, H(z0) + .04, z0], [ww / 2, H(z0) + .04, z0], [ww / 2, H(z1) + .04, z1], [-ww / 2, H(z1) + .04, z1]], [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]], C('#fff'), [0, d / 2, rh]); }
      }

      // ---- on the roof
      if (!o.pitch && (o.style !== 'metal' || o.vent)) { const n = 1 + (seedOf(e.id) % 3); for (let i = 0; i < n; i++) { const x = lerp(-X * .6, X * .6, n > 1 ? i / (n - 1) : .5), z = -d * (.35 + .3 * R()); if (!alive(x, roofY + .1, z, .3)) continue; P.box('paint', C('#b3b0a3'), x, roofY + .5, z, 1.1, .85, 1.1); P.box('steel', C('#8f8c82'), x, roofY + .06, z, 1.25, .1, 1.25); P.box('paint', C('#4c4a45'), x, roofY + .5, z + .56, .85, .6, .02); P.rod('steel', C('#8d8c86'), [x + .9, roofY, z - .4], [x + .9, roofY + .8, z - .4], .06, 7); }
        const hx = -X * .45, hz = -d * .78; if (h > 4 && alive(hx, roofY, hz, .3)) { P.box('roof', mul(gravel, .8), hx, roofY + .2, hz, 1.05, .4, 1.05); P.box('paint', C('#8a8578'), hx, roofY + .43, hz, 1.15, .07, 1.15); }
        for (let i = 0; i < 3; i++) { const x = (R() - .5) * w * .75, z = -d * (.15 + R() * .7), q = .3 + R() * .5; if (alive(x, roofY, z, .3)) { P.rod('steel', C('#7c7a73'), [x, roofY, z], [x, roofY + q, z], .055, 7); P.rod('steel', C('#66645e'), [x, roofY + q, z], [x, roofY + q + .1, z], .1, 7); } } }

      // ---- rubble: at the foot of the hit, the more the larger the breach
      if (dmg > .06) {
        const n = Math.min(lite ? 320 : 1150, 30 + dmg * 80 + Rb * Rb * 52) | 0, reach = .9 + Rb * 1.05, foot = hit.side === 'roof' ? [HP[0], -2, 0] : [HP[0], 0, HP[2]], along = [HN[2], 0, -HN[0]];
        const H = (a, b) => Rb ? Math.max(0, 1 - Math.hypot(a / (Rb * 1.25), (b - .3) / reach)) ** 1.2 * Math.min(2.3, Rb * .42) * (timber ? .5 : 1) : 0, place = (a, b) => [foot[0] + along[0] * a + HN[0] * b, foot[2] + along[2] * a + HN[2] * b], G = Rb * 1.3, c0 = raw.clone().lerp(col, .3).lerp(C('#a08c74'), .5).lerp(C('#2a231d'), burnt * .35), rough = (a, b) => .62 + noise(a * 1.7 + sd, b * 1.7) * .38 + (noise(a * 5.3, b * 5.3, sd) - .5) * .5;
        if (Rb > .8) { const m = lite ? 16 : 28, q = []; for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) { const a = lerp(-G, G, i / m), b = lerp(-reach * .85, reach * 1.35, j / m), [x, z] = place(a, b), y = H(a, b) * rough(a, b) - .06 - noise(a * 3.1, b * 3.1, sd + 4) * .12; q.push([x, z, y + (Math.abs(b) < th ? .08 : b < 0 ? .06 : gl(x, z))]); } const at = (i, j) => q[i * (m + 1) + j], N = (i, j) => { const a = at(Math.max(0, i - 1), j), b = at(Math.min(m, i + 1), j), c = at(i, Math.max(0, j - 1)), g = at(i, Math.min(m, j + 1)), u = [b[0] - a[0], b[2] - a[2], b[1] - a[1]], v = [g[0] - c[0], g[2] - c[2], g[1] - c[1]], r = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return r[1] < 0 ? r.map(k => -k) : r; }; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const id = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], pts = id.map(k => { const p = at(...k); return [p[0], p[2], p[1]]; }); if (pts.every(p => p[1] < (p[2] * HN[2] + p[0] * HN[0] > 0 ? gl(p[0], p[2]) : .06))) continue; const cr = [pts[1][0] - pts[0][0], pts[1][2] - pts[0][2], pts[2][0] - pts[0][0], pts[2][2] - pts[0][2]]; const fl = cr[1] * cr[2] - cr[0] * cr[3] > 0; const I = fl ? [0, 1, 2, 3] : [3, 2, 1, 0]; P.poly('rubble', I.map(k => pts[k]), I.map(k => [pts[k][0] / 1.6, pts[k][2] / 1.6]), I.map(k => mul(c0, .5 + noise(pts[k][0] * 2, pts[k][2] * 2, sd) * .35 + noise(pts[k][0] * 6.1, pts[k][2] * 6.1, sd) * .35)), I.map(k => N(...id[k]))); } }
        for (let i = 0; i < n; i++) { const far = R() < .22, a = (R() + R() - 1) * G * (far ? 1.8 : 1.05), b = far ? .3 + R() ** 1.5 * (2.5 + Rb * 2.6) : lerp(-reach * .7, reach * 1.25, R()), k = .04 + R() ** 7 * (.14 + Math.min(Rb, 6) * .07) + R() * .05, [x, z] = place(a, b), g0 = b < 0 ? .06 : gl(x, z), mound = H(a, b) * rough(a, b) - .06, flat = mound < .06, y = g0 + Math.max(mound, 0) + k * (flat ? .2 : .12), pl = R() < .4, tip = flat ? .12 : 1, c = mul(pl ? col : raw, .68 + R() * .5).lerp(C('#1d1814'), burnt * R() * .8); if (Math.abs(b) < .4 && Rb < 1.4 && alive(x, .3, z)) { if (b < th) continue; } if (timber && R() < .7) { const L = .25 + R() ** 2 * 1.7, bare = R() < .45; P.box('wood', mul(bare ? raw : col, .6 + R() * .5).lerp(C('#1d1814'), burnt * R()), x, g0 + Math.max(mound, 0) + .03 + R() * .05, z, L, .022, .08 + R() * .09, [(R() - .5) * tip * .7, R() * 6.3, (R() - .5) * tip * .5]); } else if (o.style !== 'adobe' && !timber && !pl && R() < .62) { P.box('rubble', c, x, g0 + Math.max(mound, 0) + .035, z, o.style === 'block' ? .32 : .21, o.style === 'block' ? .15 : .07, o.style === 'block' ? .16 : .1, [(R() - .5) * tip, R() * 6.3, (R() - .5) * tip]); } else P.lump(k > .3 && !adobe && !pl ? core : 'rubble', c, x, y, z, k * 1.5, k * (pl ? .3 : .75), k * 1.15, R); }
        if (Rb > 1) for (let i = 0; i < 3 + Rb * 2; i++) { const a = (R() - .5) * G * 1.7, b = lerp(-.8, reach, R()), [x, z] = place(a, b), y = H(a, b) * .8 + (b < 0 ? .06 : gl(x, z)) + .07, L = 1.2 + R() * 2.2, q = R() * 6.3, up = R() * .9; P.rod('wood', C('#6b4a31').lerp(C('#15110e'), burnt * .8), [x, y, z], [x + Math.cos(q) * L, y + up * L * .5, z + Math.sin(q) * L], .05 + R() * .06, 6); }
        if (Rb > 1.4 && !adobe) for (let i = 0; i < Rb * 3; i++) { const t = R(), a = (t - .5) * Rb * 1.8, [x, z] = place(a, .05), y = HP[1] + (R() - .3) * Rb; if (y < .5 || y > h) continue; const f = field(x, y, z - HN[2] * .15); if (f > .02 && f < .5) P.rod('steel', C('#5b4032'), [x, y, z - HN[2] * .15 - HN[0] * .15], [x - Math.sign(a) * (.4 + R() * .6), y - R() * .5, z + HN[2] * R() * .5 + HN[0] * R() * .5], .012, 4); }
      }
      P.pop(); P.pop();
    }
    // words in the current frame, facing +z, their middle at x, y, z; h metres high, no wider than max
    function label(text, o, x, y, z, h, max) { const q = write(text, { col: o.col, bg: o.bg, font: o.font, worn: o.worn }); let w = h * q[4]; if (max && w > max) { h *= max / w; w = max; } P.poly('sign', [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]], C('#fff'), [0, 0, 1]); return w; }
    return { P, building, write, label, stats, mul, finish(name = 'Town') { const out = []; for (const k of Object.keys(P.L)) { const m = P.mesh(k, name); if (m) { S.add(m); out.push(m); } } return out; } };
  }
  Object.assign(PUENTE, { builder, pile, noise, fbm, wrapFbm, wrapNoise, hash, SURF, seedOf, sm, clamp, lerp });
})();
