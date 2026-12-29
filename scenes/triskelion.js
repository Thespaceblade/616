// 616 | The fall of the Triskelion: a burning helicarrier runs into S.H.I.E.L.D.'s headquarters on the Potomac.
//   Captain America: The Winter Soldier (2014)
//
// The place is the real one, from districts/dc.js: Theodore Roosevelt Island, Little Island at its south end, the bridge
// between them, both banks. The film puts the headquarters on it, and so does this: the tower on Little Island, the long
// block over the bridge, the wings up the spine of the island. The buildings, the carriers and the fire are modelled here
// from scratch; their sizes are judged by eye against the bridge (28 m wide), nothing about them is published.
//
//   headquarters(W)   the tower (three curved walls about a core), the block, the wings, the crescent over the water, the piers
//   carrier(o)        one helicarrier, 300 m long, bow along +x, its deck at y = 0; o.lost: the engine pods it no longer has
//   air(S, puffs)     every puff of smoke, dust and fire in one draw, lit by the sun and shaded by the smoke between
(() => {
  'use strict';
  const T = THREE, { std, rng, C, tex, cv } = K, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const cached = {}, once = (k, f) => cached[k] ??= f(), pause = () => K.slice ? K.slice() : null;
  // The tower's middle, and the turn of the whole complex: its own -z runs up the island, +x looks at the city.
  const AT = [38.892186, -77.060484], O = [50, 92], A = 28 * RAD, CA = Math.cos(A), SA = Math.sin(A);
  const out = (x, z) => [O[0] + x * CA + z * SA, O[1] - x * SA + z * CA], into = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * CA - b * SA, a * SA + b * CA]; };

  // Value noise in three dimensions, 0 to 1.
  const noise = (() => { const R = rng(616), P = Float32Array.from({ length: 4096 }, () => R()), h = (x, y, z) => P[(x * 374761 + y * 668265 + z * 1274126 & 0x7fffffff) % 4093]; return (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const e = q => lerp(lerp(h(i, j, q), h(i + 1, j, q), u), lerp(h(i, j + 1, q), h(i + 1, j + 1, q), u), v); return lerp(e(k), e(k + 1), w); }; })();
  const fbm = (x, y, z = 0, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); t += a; a *= .5; x = x * 2.03 + 11; y = y * 2.03 + 7; z *= 2.03; } return s / t; };

  // ------------------------------------------------------------------ triangles gathered by surface, one mesh for each
  // Texture coordinates are metres. A tint (0 to 1.2) goes into the vertex colours.
  class Pile {
    constructor() { this.L = new Map(); this.M = new T.Matrix4(); this.shade = null; }
    b(m) { if (!this.L.has(m)) this.L.set(m, { p: [], n: [], u: [], c: [] }); return this.L.get(m); }
    at(x, y, z, ry, f, rx = 0, rz = 0) { const was = this.M; this.M = was.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); f(); this.M = was; }
    tri(m, P, U, tint = 1, N) {
      const b = this.b(m), Q = P.map(p => V(...p).applyMatrix4(this.M)), n = N ? null : V().subVectors(Q[1], Q[0]).cross(V().subVectors(Q[2], Q[0])).normalize();
      Q.forEach((q, i) => { const e = n || V(...N[i]).transformDirection(this.M), t = tint * (this.shade ? this.shade(q) : 1); b.p.push(q.x, q.y, q.z); b.n.push(e.x, e.y, e.z); b.u.push(U[i][0], U[i][1]); b.c.push(t, t, t); });
    }
    // Four corners, anticlockwise from outside.
    quad(m, P, tint = 1, U, N) {
      if (!U) { const w = Math.hypot(...P[1].map((v, i) => v - P[0][i])), h = Math.hypot(...P[3].map((v, i) => v - P[0][i])), a = V(...P[1]).sub(V(...P[0])).cross(V(...P[3]).sub(V(...P[0]))).normalize(); U = Math.abs(a.y) > .7 ? P.map(p => [p[0], p[2]]) : [[P[0][0] + P[0][2], P[0][1]], [P[0][0] + P[0][2] + w, P[0][1]], [P[0][0] + P[0][2] + w, P[0][1] + h], [P[0][0] + P[0][2], P[0][1] + h]]; }
      this.tri(m, [P[0], P[1], P[2]], [U[0], U[1], U[2]], tint, N && [N[0], N[1], N[2]]); this.tri(m, [P[0], P[2], P[3]], [U[0], U[2], U[3]], tint, N && [N[0], N[2], N[3]]);
    }
    box(m, x, y, z, w, h, d, tint = 1, top = m) {   // y: its underside
      const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, f = y + h;
      this.quad(m, [[a, y, e], [b, y, e], [b, f, e], [a, f, e]], tint); this.quad(m, [[b, y, c], [a, y, c], [a, f, c], [b, f, c]], tint); this.quad(m, [[b, y, e], [b, y, c], [b, f, c], [b, f, e]], tint); this.quad(m, [[a, y, c], [a, y, e], [a, f, e], [a, f, c]], tint);
      this.quad(top, [[a, f, e], [b, f, e], [b, f, c], [a, f, c]], tint); this.quad(m, [[a, y, c], [b, y, c], [b, y, e], [a, y, e]], tint * .8);
    }
    // A flat outline [x, z] raised from y0 to y1, with holes. under: its underside too.
    slab(m, ring, y0, y1, { top = m, holes = [], under = true, tint = 1, low = 1 } = {}) {
      const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), way = (r, s) => Math.sign(area(r)) === s ? r : [...r].reverse(), R0 = way(ring, 1), H = holes.map(h => way(h, -1)), all = [R0, ...H];
      for (const r of all) r.forEach((p, i) => { const q = r[(i + 1) % r.length], g = l => [p[0] * l, p[1] * l], a = low === 1 ? p : g(low), b = low === 1 ? q : [q[0] * low, q[1] * low]; this.quad(m, [[b[0], y0, b[1]], [a[0], y0, a[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]], tint); });
      const v = all.map(r => r.map(p => new T.Vector2(...p))), F = v.flat();
      for (const t of T.ShapeUtils.triangulateShape(v[0], v.slice(1))) { let [a, b, c] = t.map(i => [F[i].x, F[i].y]); if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0) [b, c] = [c, b]; this.tri(top, [a, b, c].map(p => [p[0], y1, p[1]]), [a, b, c], tint); if (under) this.tri(m, [a, c, b].map(p => [p[0] * low, y0, p[1] * low]), [a, c, b], tint * .8); }
    }
    // A piece of a ring about the axis: r0 to r1, from bearing a0 to a1 (0: +z, a quarter turn: +x), y0 to y1.
    arc(m, r0, r1, a0, a1, y0, y1, { top = m, step = 3 * RAD, ends = true, inner = true, tint = 1, under = false } = {}) {
      const n = Math.max(1, Math.ceil((a1 - a0) / step)), at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
      for (let i = 0; i < n; i++) {
        const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), na = [Math.sin(a), 0, Math.cos(a)], nb = [Math.sin(b), 0, Math.cos(b)], ia = na.map(v => -v), ib = nb.map(v => -v);
        this.quad(m, [at(r1, a, y0), at(r1, b, y0), at(r1, b, y1), at(r1, a, y1)], tint, [[a * r1, y0], [b * r1, y0], [b * r1, y1], [a * r1, y1]], [na, nb, nb, na]);
        if (inner && r0 > 0) this.quad(m, [at(r0, b, y0), at(r0, a, y0), at(r0, a, y1), at(r0, b, y1)], tint, [[b * r0, y0], [a * r0, y0], [a * r0, y1], [b * r0, y1]], [ib, ia, ia, ib]);
        this.quad(top, [at(r1, a, y1), at(r1, b, y1), at(r0, b, y1), at(r0, a, y1)], tint); if (under) this.quad(m, [at(r0, a, y0), at(r0, b, y0), at(r1, b, y0), at(r1, a, y0)], tint * .8);
      }
      if (ends) { this.quad(m, [at(r0, a0, y0), at(r1, a0, y0), at(r1, a0, y1), at(r0, a0, y1)], tint * .97); this.quad(m, [at(r1, a1, y0), at(r0, a1, y0), at(r0, a1, y1), at(r1, a1, y1)], tint * .97); }
    }
    rod(m, a, b, r, tint = 1, n = 6) { const A1 = V(...a), B1 = V(...b), d = B1.clone().sub(A1), l = d.length(); d.normalize(); const s = Math.abs(d.y) > .9 ? V(1) : V(0, 1), e = V().crossVectors(d, s).normalize(), f = V().crossVectors(d, e); for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU, N = t => e.clone().multiplyScalar(Math.cos(t)).addScaledVector(f, Math.sin(t)), u = N(p), v = N(q), at = (o, w) => o.clone().addScaledVector(w, r).toArray(); this.quad(m, [at(A1, v), at(A1, u), at(B1, u), at(B1, v)], tint, [[0, 0], [1, 0], [1, l], [0, l]], [v, u, u, v].map(w => w.toArray())); } }
    ball(m, x, y, z, r, tint = 1, n = 12) { const at = (i, j) => { const a = i / n * TAU, b = j / (n / 2) * PI; return [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)]; }; for (let j = 0; j < n / 2; j++) for (let i = 0; i < n; i++) { const N = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]; this.quad(m, N.map(e => [x + e[0] * r, y + e[1] * r, z + e[2] * r]), tint, [[0, 0], [1, 0], [1, 1], [0, 1]], N); } }
    geometry(m) { const b = this.L.get(m), g = new T.BufferGeometry(); if (!b) return null; g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.computeBoundingSphere(); return g; }
    into(parent, mats, name) { const L = []; for (const m of this.L.keys()) { const o = new T.Mesh(this.geometry(m), mats[m]); o.name = name + ' ' + m; o.castShadow = !mats[m].userData.light; o.receiveShadow = true; parent.add(o); L.push(o); } return L; }
  }

  // ------------------------------------------------------------------ surfaces
  const paint = (w, h, m, draw, srgb = true) => { const t = K.shared(tex(cv(w, h, draw), srgb)); t.repeat.set(1 / m, 1 / m); return t; };
  const blots = (g, R, n, w, cols, a, r0, r1) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * w, q = r0 + R() * (r1 - r0), c = cols[R() * cols.length | 0]; for (const u of [0, x < q ? w : -w]) for (const v of [0, y < q ? w : -w]) { const k = g.createRadialGradient(x + u, y + v, 0, x + u, y + v, q); k.addColorStop(0, `rgba(${c},${a * R()})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x + u - q, y + v - q, q * 2, q * 2); } } };
  // Board-marked concrete, 32 m to a tile: a deep joint every 8 m, a fine one every 2, rain streaks under the joints.
  const concrete = bump => (g, n) => {
    const R = rng(1969), e = n / 32; g.fillStyle = bump ? '#a0a0a0' : '#e9e6df'; g.fillRect(0, 0, n, n); if (!bump) blots(g, R, 150, n, ['120,114,104', '255,253,246', '150,146,138'], .2, 30, 190);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = R(); g.fillStyle = bump ? `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},.07)` : `rgba(${v < .5 ? '90,86,78' : '255,255,250'},${Math.abs(v - .5) * .07})`; g.fillRect(i * n / 8, j * 2 * e, n / 8, 2 * e); }
    for (let i = 0; i < (bump ? 5000 : 14000); i++) { const v = R() < .5 ? 70 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * .13})`; g.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); }
    for (let j = 0; j < 16; j++) { g.fillStyle = bump ? (j % 4 ? 'rgba(60,60,60,.45)' : '#101010') : (j % 4 ? 'rgba(96,92,84,.24)' : 'rgba(70,67,61,.75)'); g.fillRect(0, j * 2 * e, n, j % 4 ? 1.5 : 4); } for (let i = 0; i < 8; i++) { g.fillStyle = bump ? 'rgba(60,60,60,.45)' : 'rgba(96,92,84,.24)'; g.fillRect(i * n / 8, 0, 1.5, n); }
    if (!bump) for (let i = 0; i < 260; i++) { const x = R() * n, y = (R() * 4 | 0) * 8 * e, l = (2 + R() * 6) * e, k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, `rgba(72,68,60,${R() * .2})`); k.addColorStop(1, 'rgba(72,68,60,0)'); g.fillStyle = k; g.fillRect(x, y, 2 + R() * 14, l); }
  };
  // A carrier's plating, 40 m to a tile: plates of many sizes, each its own grey, rubbed along the edges.
  const plating = bump => (g, n) => {
    const R = rng(2014); g.fillStyle = bump ? '#808080' : '#d4d6d8'; g.fillRect(0, 0, n, n);
    const cut = (x, y, w, h, d) => { if (d && (w > n / 9 || h > n / 9 || R() < .55) && Math.max(w, h) > n / 22) { const k = .3 + R() * .4; if (w > h) { cut(x, y, w * k, h, d - 1); cut(x + w * k, y, w * (1 - k), h, d - 1); } else { cut(x, y, w, h * k, d - 1); cut(x, y + h * k, w, h * (1 - k), d - 1); } return; }
      const v = R(); g.fillStyle = bump ? `rgb(${120 + v * 100 | 0},${120 + v * 100 | 0},${120 + v * 100 | 0})` : `rgb(${190 + v * 34 | 0},${193 + v * 34 | 0},${197 + v * 33 | 0})`; g.fillRect(x, y, w, h); g.strokeStyle = bump ? '#202020' : 'rgba(70,75,80,.55)'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h); if (!bump && R() < .1) { g.fillStyle = 'rgba(60,65,70,.45)'; g.fillRect(x + w * .2, y + h * .25, w * .6, h * .5); } };
    cut(0, 0, n, n, 11); if (!bump) blots(g, R, 90, n, ['60,58,54', '110,100,86', '240,242,244'], .2, 14, 110);
  };
  // The flight deck from above, bow to the right: 320 m by 200, painted once for the whole plan.
  const deck = (g, w, h) => {
    const R = rng(75), k = w / 320, X = x => (x + 160) * k, Z = z => (z + 100) * k; g.fillStyle = '#a4a8ab'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const a = 3 + R() * 16, b = 2 + R() * 9, x = R() * w, y = R() * h, v = 128 + R() * 70 | 0; g.fillStyle = `rgba(${v},${v + 3},${v + 6},.5)`; g.fillRect(x, y, a * k, b * k); g.strokeStyle = 'rgba(60,64,68,.55)'; g.lineWidth = 1; g.strokeRect(x, y, a * k, b * k); }
    const lane = (x0, z0, x1, z1, wide, c = '#565b60') => { const a = Math.atan2(z1 - z0, x1 - x0), l = Math.hypot(x1 - x0, z1 - z0); g.save(); g.translate(X(x0), Z(z0)); g.rotate(a); g.fillStyle = c; g.fillRect(0, -wide / 2 * k, l * k, wide * k); for (let i = 0; i < l; i += 4) { g.fillStyle = `rgba(${R() < .5 ? '30,32,34' : '140,145,150'},${R() * .22})`; g.fillRect(i * k, -wide / 2 * k, 4 * k, wide * k); }
      g.fillStyle = '#e6e8e6'; for (const s of [-1, 1]) g.fillRect(0, (s * wide * .42 - .3) * k, l * k, .6 * k); for (let i = 3; i < l - 6; i += 9) g.fillRect(i * k, -.35 * k, 5 * k, .7 * k); for (let i = -4; i <= 4; i++) g.fillRect((l - 9) * k, (i * wide / 11 - .5) * k, 7 * k, 1 * k); g.fillStyle = 'rgba(16,16,17,.4)'; for (let i = 0; i < 20; i++) g.fillRect(R() * l * .6 * k, (R() - .5) * wide * .5 * k, (20 + R() * 40) * k, .5 * k); g.restore(); };
    lane(-148, -8, 148, 0, 20); lane(-146, 14, 70, -12, 17); lane(-60, 20, 60, 22, 9, '#6a6f74');
    for (const [x, z] of [[-120, 14], [-84, -18], [-20, -20], [28, -18], [96, 9]]) { g.strokeStyle = '#d9b23c'; g.lineWidth = .7 * k; g.strokeRect(X(x) - 7 * k, Z(z) - 6 * k, 14 * k, 12 * k); g.fillStyle = 'rgba(38,41,44,.6)'; g.fillRect(X(x) - 6 * k, Z(z) - 5 * k, 12 * k, 10 * k); }
    blots(g, R, 160, w, ['30,30,31', '215,218,220', '70,64,56'], .22, 14, 120);
  };
  // A lift engine seen into: blades standing in blue-white light round a dark hub.
  const fan = (g, n) => { g.fillStyle = '#04070c'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); const r = n / 2, k = g.createRadialGradient(0, 0, r * .16, 0, 0, r); k.addColorStop(0, '#dff4ff'); k.addColorStop(.42, '#8fd0f6'); k.addColorStop(.8, '#3d86c4'); k.addColorStop(1, '#12304e'); g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    for (let i = 0; i < 26; i++) { g.save(); g.rotate(i / 26 * TAU); g.fillStyle = 'rgba(8,18,32,.85)'; g.beginPath(); g.moveTo(r * .2, -r * .012); g.lineTo(r * .97, -r * .075); g.lineTo(r * .97, r * .012); g.lineTo(r * .2, r * .012); g.fill(); g.restore(); } g.lineWidth = r * .03; g.strokeStyle = 'rgba(8,16,28,.9)'; for (const q of [.42, .7, .97]) { g.beginPath(); g.arc(0, 0, r * q, 0, TAU); g.stroke(); } g.fillStyle = '#0c131c'; g.beginPath(); g.arc(0, 0, r * .19, 0, TAU); g.fill(); };
  const mats = () => {
    const c = once('conc', () => paint(1024, 1024, 32, concrete(0))), cb = once('concB', () => paint(1024, 1024, 32, concrete(1), false)), p = once('plate', () => paint(1024, 1024, 40, plating(0))), pb = once('plateB', () => paint(1024, 1024, 40, plating(1), false)), d = once('deck', () => { const t = K.shared(tex(cv(2560, 1600, deck))); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }), f = once('fan', () => { const t = K.shared(tex(cv(512, 512, fan))); return t; });
    const m = (col, r, k, o) => std(col, r, k, { vertexColors: true, ...o }), light = (col, i, o) => { const q = std('#000000', 1, 0, { emissive: C(col), emissiveIntensity: i, ...o }); q.userData.light = true; return q; };
    return { wall: m('#b3b1ab', .86, 0, { map: c, bumpMap: cb, bumpScale: .1 }), roof: m('#bebcb5', .9, 0, { map: c }), dark: m('#24282c', .5, .2), glass: m('#1a2329', .16, .3, { envMapIntensity: 1.2 }), pale: m('#c6c4bd', .75), pad: m('#b59c7c', .9), torn: m('#8b857a', .97, 0, { side: T.DoubleSide }), steel: m('#7c8186', .5, .6), white: m('#f0f0ec', .6), slot: m('#4c4f50', .9),
      plate: m('#a4a9ad', .58, .3, { map: p, bumpMap: pb, bumpScale: .08 }), under: m('#686d73', .58, .4, { map: p, bumpMap: pb, bumpScale: .12 }), deck: m('#c3c6c8', .72, .15, { map: d }), craft: m('#31363c', .45, .5), fan: light('#ffffff', 2.4, { emissiveMap: f }), jet: light('#ffffff', 5, { emissiveMap: f }), lamp: light('#ffd9a0', 3), blaze: light('#ff7a24', 5) };
  };

  // ------------------------------------------------------------------ the headquarters
  // In its own frame: metres, y from sea level. The front wall's middle looks along bearing FRONT; the hull went in at HIT.
  const FRONT = 45 * RAD, SPAN = 43 * RAD, HIT = { a: 63 * RAD, y: 98 }, TOP = 152, RO = 56, RI = 45, YB = 1;
  // How deep in the wound a point of the front wall is: above 0 the wall is gone.
  const wound = (a, y) => { const s = (a - HIT.a) * RO, h = y - HIT.y, tail = s < 0 ? 1 + sm(0, 50, -s) * .7 : 1; return 1 - Math.hypot(s / (27 * tail), (h - s * .12) / (s < 0 ? 19 - Math.min(9, -s * .16) : 21)) + (fbm(s * .16 + 40, h * .16, 3) - .5) * 1.15; };
  function headquarters(W, M) {
    const { S } = W, g = new T.Group(), P = new Pile(), R = rng(41); g.name = 'Triskelion'; g.position.set(O[0], 0, O[1]); g.rotation.y = A; S.add(g);
    // soot where it burns: on the wall about the wound and up from it
    P.shade = q => { const r = Math.hypot(q.x, q.z); if (r < 40 || r > 62 || q.y > 151) return 1; const a = Math.atan2(q.x, q.z), s = Math.abs((a - HIT.a) * RO), up = q.y - HIT.y; return 1 - .72 * (1 - sm(16, 52, Math.hypot(s, up > 0 ? up * .55 : up * 1.2) + (noise(a * 14, q.y * .1) - .5) * 26)); };
    // ---- the tower. The wall that was hit is laid in cells, so that it can be broken; the other two stand whole, and higher
    const na = 74, nh = 60, a0 = FRONT - SPAN, a1 = FRONT + SPAN, ya = j => YB + (TOP - YB) * j / nh, aa = i => lerp(a0, a1, i / na), at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], gone = new Set();
    for (let i = 0; i < na; i++) for (let j = 0; j < nh; j++) if (wound((aa(i) + aa(i + 1)) / 2, (ya(j) + ya(j + 1)) / 2) > 0) gone.add(i * 100 + j);
    const push = (i, j) => { const a = aa(i), y = ya(j), w = wound(a, y); return at(RO - 3.2 * sm(-.4, .1, w) * (.4 + noise(i * .9, j * .9)), a + (w > -.12 && i && i < na ? (noise(i * 3.1, j * 2.7) - .5) * .016 : 0), y + (w > -.12 && j && j < nh ? (noise(i * 2.3, j * 3.7, 5) - .5) * 2 : 0)); };
    for (let i = 0; i < na; i++) for (let j = 0; j < nh; j++) {
      if (gone.has(i * 100 + j)) continue; const c = [push(i, j), push(i + 1, j), push(i + 1, j + 1), push(i, j + 1)], N = [aa(i), aa(i + 1), aa(i + 1), aa(i)].map(a => [Math.sin(a), 0, Math.cos(a)]); P.quad('wall', c, 1, [[aa(i) * RO, ya(j)], [aa(i + 1) * RO, ya(j)], [aa(i + 1) * RO, ya(j + 1)], [aa(i) * RO, ya(j + 1)]], N);
      // the broken edge shows how thick the wall is
      const lip = (p, q, k = 3.4) => { const inn = v => { const l = Math.hypot(v[0], v[2]), t = (l - k * (.6 + noise(v[0], v[1], v[2]) * .8)) / l; return [v[0] * t, v[1], v[2] * t]; }; P.quad('torn', [p, q, inn(q), inn(p)], .8); };
      if (gone.has((i + 1) * 100 + j)) lip(c[1], c[2]); if (i && gone.has((i - 1) * 100 + j)) lip(c[3], c[0]); if (gone.has(i * 100 + j + 1)) lip(c[2], c[3]); if (j && gone.has(i * 100 + j - 1)) lip(c[0], c[1]);
    }
    P.arc('wall', RI, RO - .3, a0, a1, TOP - 1.2, TOP, { top: 'roof' }); for (const a of [a0, a1]) { const s = a === a0 ? 1 : -1, q = [at(RI, a, YB), at(RO, a, YB), at(RO, a, TOP), at(RI, a, TOP)]; P.quad('wall', s > 0 ? q : [q[1], q[0], q[3], q[2]], .97); }
    P.arc('dark', RI - .5, RI + .4, a0, a1, YB, TOP - 1, { ends: false }); // what is behind it: the floors, their broken edges, columns, a few lights still on
    for (let k = 0; k < 13; k++) { const y = HIT.y - 26 + k * 4.4; for (let i = 0; i < na; i++) { const a = (aa(i) + aa(i + 1)) / 2, w = wound(a, y); if (w < -.35) continue; const r = RO - 2.4 - clamp(w, 0, 1) * 7 * (.5 + noise(i * .7, k * 3.3)) - 1.4 * R(); P.arc('torn', RI, Math.max(RI + 1, r), aa(i), aa(i + 1), y, y + .55, { under: true, inner: false, tint: .55 + R() * .3 }); if (i % 6 === 0) P.box('torn', Math.sin(a) * (RI + 3), y, Math.cos(a) * (RI + 3), 1, 4.4, 1, .6); if (w > 0 && R() < .5) { const u = at(r, a, y + .3), t = 1 + R() * 3; P.rod('steel', u, [u[0] + Math.sin(a) * t, u[1] - R() * 1.6, u[2] + Math.cos(a) * t], .07, .6, 3); } if (R() < .09) P.arc(R() < .5 ? 'blaze' : 'lamp', RI + .5, RI + .7, aa(i), aa(i + 1), y + 2.4, y + 3.4, { ends: false }); } }
    // the band of louvred windows near the top of the front wall, short of the wound
    const louvre = (r, b0, b1, y0, y1, n) => { P.arc('glass', r - .4, r + .12, b0, b1, y0, y1, { ends: false }); for (let i = 0; i <= n; i++) P.arc('pale', r, r + .8, b0, b1, y0 + (y1 - y0) * i / n - .22, y0 + (y1 - y0) * i / n + .22, { under: true, inner: false }); for (const b of [b0, b1]) P.arc('wall', r, r + .8, b - .006, b + .006, y0 - .3, y1 + .3, {}); };
    louvre(RO, 6 * RAD, 38 * RAD, 124, 136, 6);
    for (const c of [165, 285]) { const b0 = c * RAD - SPAN, b1 = c * RAD + SPAN; P.arc('wall', RI + 1, RO + 2.5, b0, b1, YB, TOP + 8, { top: 'roof' }); P.arc('pale', RO - 2, RO + 3, b0, b1, TOP + 7, TOP + 9.2, { top: 'roof' }); louvre(RO + 2.5, b0 + .06, b0 + .22, 26, 134, 40); louvre(RO + 2.5, b1 - .22, b1 - .06, 26, 134, 40); }
    // the core, seen through the three gaps: floor upon floor of louvres behind the walls
    for (const c of [105, 225, 345]) { const b0 = (c - 21) * RAD, b1 = (c + 21) * RAD; P.arc('glass', 0, 37, b0, b1, YB, TOP - 5, { ends: false }); for (let y = 10; y < TOP - 8; y += 3.1) P.arc('slot', 36.5, 38.4, b0, b1, y, y + .9, { ends: false, inner: false, under: true }); for (const s of [-1, 1]) P.arc('wall', 34, 43, c * RAD + s * 11 * RAD - .035, c * RAD + s * 11 * RAD + .035, YB, TOP - 5); }
    // the roof: a disc with a well in it, skylights fanned out on one side, the helicopter pad let into the other
    const pad0 = 62 * RAD, pad1 = 104 * RAD, y = TOP + 3; P.arc('wall', 15, RI + .8, pad1, pad0 + TAU, TOP - 6, y, { top: 'roof', under: true }); P.arc('wall', 15, 25, pad0, pad1, TOP - 6, y, { top: 'roof', ends: false }); P.arc('wall', 25, RI + 5, pad0, pad1, TOP - 6, TOP - 2.6, { top: 'pad', under: true }); P.arc('pale', 14.2, 17, 0, TAU, y - 1, y + 1.5, { ends: false }); P.arc('pale', RI - 1.6, RI + .8, pad1, pad0 + TAU, y, y + .8); P.arc('dark', 14.4, 15.2, 0, TAU, TOP - 60, y, { ends: false }); P.arc('dark', 0, 15, 0, TAU, TOP - 62, TOP - 60, { ends: false });
    for (let i = 0; i < 9; i++) { const c = (178 + i * 14) * RAD; P.arc('dark', 22, 38, c - .045 - .02, c + .045 + .02, y - .5, y + .25, { step: .2 }); for (const s of [-1, 1]) P.arc('pale', 21, 39.5, c + s * .085 - .016, c + s * .085 + .016, y - .3, y + 1.5, { step: .2 }); for (let q = 0; q < 4; q++) P.arc('pale', 24 + q * 4, 24.6 + q * 4, c - .07, c + .07, y, y + .7, { step: .2 }); }
    { const c = (pad0 + pad1) / 2, q = [Math.sin(c) * 36, Math.cos(c) * 36]; P.at(q[0], TOP - 2.58, q[1], c, () => { P.arc('slot', 0, 9, 0, TAU, 0, .06, { ends: false, step: .2 }); P.arc('white', 7.6, 8.4, 0, TAU, .06, .1, { ends: false, step: .2 }); for (const s of [-1, 1]) P.box('white', s * 2.3, .06, 0, 1, .05, 7); P.box('white', 0, .06, 0, 4, .05, 1); }); }
    for (const [r, a, w, h, d] of [[30, 20, 5, 1.6, 3], [27, 40, 3, 2.4, 3], [40, 5, 7, 1.2, 2.4], [33, -20, 4, 1.8, 6], [40, -42, 3, 2, 3], [28, 130, 4, 2, 3], [39, 142, 6, 1.4, 3], [24, -5, 2, 1.4, 2]]) P.at(Math.sin(a * RAD) * r, y, Math.cos(a * RAD) * r, a * RAD, () => P.box('pale', 0, 0, 0, w, h, d)); P.rod('steel', [0, TOP - 60, 0], [0, TOP + 5, 0], .5); for (const [x, z, h] of [[6, -30, 16], [-8, -33, 11], [-34, 14, 9]]) P.rod('steel', [x, y, z], [x, y + h, z], .22);

    // ---- the block over the bridge, the lower one before it, and the tall one at its end
    P.shade = null; const slots = (x, z, w, y0, n, ry) => P.at(x, 0, z, ry, () => { P.box('glass', 0, y0, 0, w, n * 1.7, .5); for (let i = 0; i <= n; i++) P.box('pale', 0, y0 + i * 1.7 - .25, .1, w + .4, .5, 1.1); });
    P.box('wall', 4, -2, -72, 88, 64, 70, 1, 'roof'); P.box('wall', 4, -2, -146, 88, 64, 78, 1, 'roof'); P.box('wall', 61, 24, -78, 30, 20, 96, 1, 'roof'); P.box('wall', 57, -2, -42, 20, 26, 22); P.box('pale', 61, 43.6, -78, 30.8, 1.2, 96.8, 1, 'roof'); P.box('wall', 4, -2, -194, 98, 78, 22, 1, 'roof'); P.box('pale', 4, 75.4, -194, 99, 1.4, 23, 1, 'roof');
    for (const [x, z, w, d] of [[4, -37.6, 88, 1.4], [4, -184.4, 88, 1.4], [-39.4, -111, 1.4, 148], [47.4, -111, 1.4, 148]]) P.box('pale', x, 61.8, z, w, 1.6, d);
    slots(48.4, -154, 40, 46, 5, PI / 2); slots(76.3, -92, 34, 33, 3, PI / 2); slots(76.3, -56, 22, 26, 2, PI / 2); slots(53.4, -194, 16, 58, 6, PI / 2); slots(-40.3, -150, 46, 30, 8, -PI / 2); slots(-40.3, -70, 30, 40, 5, -PI / 2);
    for (let i = 0; i < 7; i++) P.box('wall', 73, -2, -104 - i * 6.4, 2.2, 27, 3); P.box('dark', 60, 2, -122, 24, 21, .6);
    // the road goes in on the city side and comes out on the island's
    P.at(48.2, 0, -80, 0, () => { P.box('dark', .3, 6, 0, .8, 17, 42); P.box('pale', .8, 22.6, 0, 1.6, 1.6, 46); for (const s of [-1, 0, 1]) P.box('pale', .8, 3, s * 21.8, 1.6, 20, 1.8); }); P.at(-40.2, 0, -108, 0, () => { P.box('dark', -.3, 6, 0, .8, 17, 42); P.box('pale', -.8, 22.6, 0, 1.6, 1.6, 46); });
    for (let i = 0; i < 90; i++) { const x = lerp(-36, 44, R()), z = lerp(-44, -178, R()); P.box(R() < .3 ? 'slot' : 'pale', x, 62, z, 2 + R() * 9, .4 + R() * 1.8, 2 + R() * 6, .75 + R() * .25); } for (const [x, z] of [[-26, -194], [-10, -194], [6, -194]]) { P.arc && P.at(x, 76.6, z, 0, () => { P.arc('pale', 0, 3, 0, TAU, 0, 1.6, { step: .4, ends: false }); P.ball('white', 0, 4.4, 0, 4); }); } for (const [x, z, h] of [[36, -194, 26], [28, -190, 14], [-30, -66, 18]]) P.rod('steel', [x, 62, z], [x, 76 + h, z], .3);

    // ---- the wings: three long roofs side by side with deep slots between them, stepping round to follow the island
    let px = 4, pz = -205, turn = 0; const ends = [];
    [[122, .17, 46], [122, .2, 40], [116, .16, 34]].forEach(([len, bend, h], i) => { turn += bend; P.at(px, 0, pz, turn, () => { P.box('wall', 0, -2, -len / 2, 78, h - 9, len + 8, 1, 'slot'); for (const s of [-1, 0, 1]) { P.box('wall', s * 29, h - 11.5, -len / 2, 18, 11.5, len + 4, 1, 'roof'); P.box('pale', s * 29, h - .2, -len / 2, 18.6, .8, len + 4.4, 1, 'roof'); } for (let q = 0; q < 14; q++) for (const s of [-1, 1]) P.box('glass', s * 14.5, h - 10.9, -6 - q * (len - 12) / 13, 10.4, .8, 5.4); P.box('wall', 0, h - 12, -len, 86, 14.4, 9, 1, 'roof'); for (const s of [-1, 1]) slots(s * 39.2, -len * .5, len * .55, 10, 4, s * PI / 2); });
      ends.push([px, pz, turn]); px -= Math.sin(turn) * len; pz -= Math.cos(turn) * len; });
    P.at(px, 0, pz, turn, () => { P.arc('wall', 0, 72, 118 * RAD, 242 * RAD, -2, 40, { top: 'roof' }); P.arc('pale', 68, 73, 118 * RAD, 242 * RAD, 39.6, 41.4, { top: 'roof' }); P.box('slot', 0, 40, -34, 34, .3, 20); P.rod('steel', [18, 40, -26], [18, 72, -26], .5); P.box('wall', 96, 18, -40, 62, 14, 44, 1, 'roof'); for (const u of [-24, 0, 24]) for (const s of [-1, 1]) P.box('wall', 96 + u, -6, -40 + s * 17, 5, 25, 5); for (const u of [-14, 2, 18]) P.ball('white', 96 + u, 36, -46, 4.4); });

    // ---- the crescent over the water before the tower, on legs, and the two bridges to it
    const c0 = -66 * RAD, c1 = 84 * RAD; P.arc('wall', 98, 106, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 124, 134, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 105, 125, c0, c1, 9, 13, { top: 'slot', under: true, ends: false }); for (const [u, v] of [[0, .045], [.3, .05], [.56, .04], [.94, .06]]) P.arc('wall', 105.5, 124.5, lerp(c0, c1, u), lerp(c0, c1, u + v), 12, 25, { top: 'roof' }); for (const r of [97.6, 133.4]) P.arc('pale', r, r + 1, c0, c1, 24.6, 26, { ends: false }); louvre(134, c0 + .1, c1 - .1, 15, 21, 3);
    for (let i = 0; i < 9; i++) { const a = lerp(c0 + .05, c1 - .05, i / 8); for (const r of [103, 129]) P.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => P.box('wall', 0, -6, 0, 6, 15.5, 5)); }
    for (const a of [-40 * RAD, 26 * RAD]) P.at(0, 0, 0, a, () => { P.box('wall', 0, 12, 77, 12, 7, 46, 1, 'slot'); for (const s of [-1, 1]) P.box('pale', s * 5.6, 19, 77, .9, 1.4, 46); P.box('wall', 0, -4, 78, 7, 16, 4); });
    // ---- four piers out into the river, each from where the shore is
    for (const [z, l] of [[-176, 150], [-292, 170], [-392, 170], [-486, 150]]) { let x = 30; for (; x < 420; x += 4) { const q = out(x, z), e = out(x + 14, z); if (W.wet(...q) && W.wet(...e)) break; } if (x > 400) continue; x -= 6; P.box('wall', x + l / 2, 2.2, z, l, 2.4, 9, 1, 'roof'); for (const s of [-1, 1]) P.box('pale', x + l / 2, 4.6, z + s * 4.2, l, 1, .5); for (let i = 1; i < 9; i++) P.box('wall', x + i * l / 9, -5, z, 2.4, 7.4, 6); P.box('wall', x + l, 1, z, 20, 5, 15, 1, 'roof'); P.box('wall', x + l + 4, 6, z, 9, 5, 9, 1, 'roof'); P.box('roof', x + 3, 2, z, 26, 3, 26); P.box('slot', x + 3, 5, z, 9, 2.4, 9); }
    P.into(g, M, 'Triskelion'); return g;
  }
  // Where nothing of the island may stand: the ground plan above, a little wider.
  const built = (x0, z0) => { const [x, z] = into(x0, z0), r = Math.hypot(x, z), a = Math.atan2(x, z); if (r < 63) return true; if (r > 93 && r < 139 && a > -70 * RAD && a < 88 * RAD) return true; if (x > -46 && x < 82 && z < -30 && z > -210) return true; let px = 4, pz = -205, t = 0; for (const [l, b] of [[122, .17], [122, .2], [116, .16]]) { t += b; const u = x - px, v = z - pz, e = u * Math.cos(t) - v * Math.sin(t), f = u * Math.sin(t) + v * Math.cos(t); if (Math.abs(e) < 47 && f < 8 && f > -l - 8) return true; px -= Math.sin(t) * l; pz -= Math.cos(t) * l; } return Math.hypot(x - px, z - pz) < 80; };

  // ------------------------------------------------------------------ a helicarrier
  const PODS = [[62, 1], [62, -1], [-66, 1], [-66, -1]], REACH = 64;   // [along, side], and how far out each engine is
  function carrier({ lost = [], seed = 1, scars = [] } = {}) {
    const P = new Pile(), R = rng(seed * 97), deckUV = p => [(p[0] + 160) / 320, 1 - (p[1] + 100) / 200];
    P.shade = scars.length ? q => { let t = 1; for (const [x, z, r] of scars) t = Math.min(t, .16 + .84 * sm(r * .35, r, Math.hypot(q.x - x, q.z - z) + (fbm(q.x * .12, q.z * .12, x) - .5) * r)); return t; } : null;
    // the deck in small cells, so that burns can lie on it; the hull under it in stations from stern to bow
    const wide = [[-150, -20, 25], [-112, -24, 28], [-70, -31, 36], [-30, -33, 39], [20, -31, 37], [58, -27, 31], [92, -17, 18], [150, -13, 13]], edge = x => { let i = 0; while (i < wide.length - 2 && x > wide[i + 1][0]) i++; const a = wide[i], b = wide[i + 1], u = (x - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
    const n = 75, m = 16; for (let i = 0; i < n; i++) { const x0 = -150 + i * 4, x1 = x0 + 4, e = edge(x0), f = edge(x1); for (let j = 0; j < m; j++) { const c = [[x0, lerp(e[0], e[1], (j + 1) / m)], [x1, lerp(f[0], f[1], (j + 1) / m)], [x1, lerp(f[0], f[1], j / m)], [x0, lerp(e[0], e[1], j / m)]]; P.quad('deck', c.map(p => [p[0], 0, p[1]]), 1, c.map(deckUV)); } }
    const keel = x => -30 * Math.pow(clamp((168 - x) / 130, 0, 1), .6) * (x < -110 ? lerp(.62, 1, (x + 150) / 40) : 1), sec = x => { const [a, b] = edge(x), k = keel(x), c = (a + b) / 2, h = (b - a) / 2; return [[c + h, 0], [c + h + 1.6, -2.4], [c + h, -7], [c + h * .72, k * .55 - 4], [c + h * .4, k - 2], [c - h * .4, k - 2], [c - h * .72, k * .55 - 4], [c - h, -7], [c - h - 1.6, -2.4], [c - h, 0]]; };
    const X = [-150, -132, -112, -90, -70, -50, -30, -5, 20, 40, 58, 75, 92, 110, 130, 150]; for (let i = 0; i + 1 < X.length; i++) { const a = sec(X[i]), b = sec(X[i + 1]); for (let j = 0; j + 1 < a.length; j++) P.quad(j === 0 || j === 8 || j === 1 || j === 7 ? 'plate' : 'under', [[X[i], a[j + 1][1], a[j + 1][0]], [X[i + 1], b[j + 1][1], b[j + 1][0]], [X[i + 1], b[j][1], b[j][0]], [X[i], a[j][1], a[j][0]]], 1, [[X[i], a[j + 1][1] + a[j + 1][0]], [X[i + 1], b[j + 1][1] + b[j + 1][0]], [X[i + 1], b[j][1] + b[j][0]], [X[i], a[j][1] + a[j][0]]]); }
    for (const [x, s] of [[-150, -1], [150, 1]]) { const q = sec(x), c = q.reduce((t, p) => [t[0] + p[0] / q.length, t[1] + p[1] / q.length], [0, 0]); q.forEach((p, i) => { const e = q[(i + 1) % q.length], L = [[x, c[1], c[0]], [x, p[1], p[0]], [x, e[1], e[0]]]; P.tri('under', s > 0 ? L : [L[0], L[2], L[1]], L.map(v => [v[2], v[1]]), .7); }); }
    // the bow's two prongs and the bay between them; the hangar mouth astern
    for (const s of [-1, 1]) { P.box('plate', 157, -5, s * 9.5, 15, 5.4, 6); P.box('steel', 166, -3.4, s * 9.5, 5, 2, 2.4); P.rod('steel', [164, -1, s * 11], [178, -.4, s * 11.6], .45); } P.box('dark', 150.4, -8, 0, 1.4, 6.5, 14); P.box('dark', -150.4, -13, 2, 1.4, 10, 32); for (let i = 0; i < 7; i++) P.box('lamp', -151.2, -4.2, -11 + i * 4.4, .3, .7, 1.6);
    // ridges, trunks and boxes along the flanks and the keel
    for (let i = 0; i < 230; i++) { const x = lerp(-144, 140, R()), [a, b] = edge(x), s = R() < .5 ? -1 : 1, w = 2 + R() * 9; if (R() < .55) P.box('plate', x, -6.2 + R() * 3, s > 0 ? b + .6 : a - .6, w, 1 + R() * 2.4, 2 + R() * 2.6, .65 + R() * .4); else P.box('plate', x, 0, (s > 0 ? b - 1.3 : a + 1.3), w * .8, .5 + R() * 1.9, 1.4 + R() * 1.6, .7 + R() * .35); }
    for (let i = 0; i < 70; i++) { const x = lerp(-130, 90, R()), k = keel(x) - 2; P.box('under', x, k - .6 - R() * 1.6, (R() - .5) * 20 + 2, 4 + R() * 16, 2.4, 1.5 + R() * 5, .6 + R() * .5); }
    // the island: decks stepping up to the bridge, masts and dishes
    P.at(0, 0, 27.5, 0, () => { P.box('plate', 2, 0, 0, 58, 5, 12); P.box('plate', 4, 5, 0, 44, 4.5, 10); P.box('glass', 8, 9.5, 0, 31, 1.6, 9.4); P.box('plate', 6, 11.1, 0, 34, 4, 9); P.box('glass', 14, 15.1, 0, 16, 1.8, 8.4); P.box('plate', 13, 16.9, 0, 19, 1.8, 9); for (const [x, h] of [[8, 16], [-6, 11], [18, 8]]) P.rod('steel', [x, 15, 0], [x, 18 + h, 0], .4); P.box('steel', 8, 26, 0, 1, .8, 9); P.box('steel', 8, 30, 0, .8, .7, 6); P.ball('white', -12, 13, 0, 2.4, 1, 10); P.ball('white', -20, 7.4, 2, 2.2, 1, 10); for (let i = 0; i < 26; i++) P.box('plate', lerp(-26, 30, R()), 4.6 + R() * 2, (R() - .5) * 10, 1.5 + R() * 4, 1 + R() * 2.6, 1.4 + R() * 2.4, .7 + R() * .4); });
    // gun turrets, two barrels each: on the deck's shoulders and under the hull
    const gun = (x, y, z, ry, s = 1, up = 1) => P.at(x, y, z, ry, () => { P.arc('plate', 0, 3.2 * s, 0, TAU, up > 0 ? 0 : -1.6, up > 0 ? 1.6 : 0, { step: .6, ends: false, under: true }); P.box('plate', .4 * s, up > 0 ? 1.4 : -4.2 * s, 0, 5 * s, 2.8 * s, 4.4 * s, .9); for (const q of [-1, 1]) P.rod('steel', [2 * s, up * 3 * s, q * 1.2 * s], [12 * s, up * 4.2 * s, q * 1.2 * s], .38 * s, .8); });
    for (const [x, s] of [[122, 1], [122, -1], [84, 1], [84, -1], [-124, 1], [-124, -1], [8, -1], [-34, -1]]) { const e = edge(x); gun(x, .2, s > 0 ? e[1] - 4 : e[0] + 4, x > 0 ? -s * .5 : PI + s * .5, .9); } for (const [x, s] of [[100, 1], [100, -1], [30, 1], [30, -1], [-40, 1], [-40, -1], [-100, 1], [-100, -1]]) { const e = edge(x); gun(x, -8, s > 0 ? e[1] - 1 : e[0] + 1, -s * PI / 2, 1.1, -1); }
    // aircraft drawn up along the deck
    const craft = (x, z, ry, s = 1) => P.at(x, .9, z, ry, () => { P.box('craft', 0, 0, 0, 13 * s, 1.7, 2.6 * s); P.slab('craft', [[-5 * s, -8 * s], [-1 * s, -8.4 * s], [3.4 * s, 0], [-1 * s, 8.4 * s], [-5 * s, 8 * s], [-3 * s, 0]], .7, 1.2); P.box('glass', 5 * s, 1.1, 0, 2.6 * s, 1.1, 1.8 * s); for (const q of [-1, 1]) P.box('craft', -5.6 * s, 1, q * 2 * s, 2.6 * s, 2.6, .4); });
    for (let i = 0; i < 9; i++) craft(-128 + i * 11.5, (i % 2 ? 19 : 17) + (i > 5 ? 3 : 0), -1.1 + R() * .2, .62); for (let i = 0; i < 8; i++) craft(-60 + i * 15, -21, 1 + R() * .3, .62); for (let i = 0; i < 4; i++) craft(66 + i * 15, 9 - i, .2, .55);
    // the four engines, each a hole through a wedge of the hull with its blades in it
    PODS.forEach(([along, side], i) => {
      const f = z => side * z, arm = [[along - 34, f(24)], [along + 34, f(20)], [along + 27, f(42)], [along - 27, f(42)]]; if (lost.includes(i)) { P.slab('under', [[along - 30, f(24)], [along + 28, f(22)], [along + 13, f(37)], [along + 4, f(33)], [along - 8, f(41)], [along - 21, f(35)]], -9, -.6, { tint: .5 }); for (let q = 0; q < 14; q++) P.rod('steel', [along - 20 + q * 3, -2 - R() * 5, f(33)], [along - 22 + q * 3 + R() * 5, -4 - R() * 6, f(38 + R() * 8)], .3, .5, 4); return; }
      P.slab('plate', arm, -9.5, -.4); const o = [[-33, -23], [-31, 4], [-17, 30], [17, 30], [31, 4], [33, -23]].map(([a, b]) => [along + a, f(REACH + b)]), c = r => Array.from({ length: 30 }, (_, q) => [along + Math.cos(q / 30 * TAU) * r, f(REACH) + Math.sin(q / 30 * TAU) * r]);
      P.slab('plate', o, -8.5, .8, { holes: [c(18.5)], under: true }); P.slab('under', c(24).map(p => p), -12.5, -8.4, { holes: [c(18.5)] });
      P.at(along, 0, f(REACH), 0, () => { P.arc('steel', 18.4, 21.6, 0, TAU, .6, 2.2, { ends: false, step: .21 }); P.arc('plate', 22.6, 24, 0, TAU, .6, 1.5, { ends: false, step: .21 }); const disc = (mt, yy, up) => { const N = 30; for (let q = 0; q < N; q++) { const a = q / N * TAU, b = (q + 1) / N * TAU, A1 = [Math.cos(a) * 18.5, yy, Math.sin(a) * 18.5], B1 = [Math.cos(b) * 18.5, yy, Math.sin(b) * 18.5], uv = p => [.5 + p[0] / 37, .5 + p[2] / 37], L = up ? [[0, yy, 0], B1, A1] : [[0, yy, 0], A1, B1]; P.tri(mt, L, L.map(uv)); } }; disc('fan', -1.6, true); disc('jet', -10.5, false); P.arc('steel', 0, 3.4, 0, TAU, -1.6, .2, { ends: false, step: .5 }); for (let q = 0; q < 6; q++) P.at(0, 0, 0, q * PI / 3, () => P.box('steel', 0, -1.4, 11, .8, .9, 15)); });
      for (let q = 0; q < 34; q++) { const a = R() * TAU, r = 25.5 + R() * 6, x = along + Math.cos(a) * r, z = REACH + Math.sin(a) * r; if (z > REACH + 24 || Math.abs(x - along) > 29) continue; P.box('plate', x, .7, f(z), 1 + R() * 4, .5 + R() * 1.8, 1 + R() * 3, .7 + R() * .4); } gun(along + (along > 0 ? 26 : -26), .8, f(REACH - 14), along > 0 ? -side * .6 : PI + side * .6, .8);
    });
    return P;
  }

  // ------------------------------------------------------------------ smoke, dust and fire
  // Each puff is a card that faces the eye, with the shape of a billow painted on it: its slope in red and green, a pattern for the
  // heat in blue, how thick it is in alpha. The sun lights it by that slope, less what the puffs between it and the sun take away.
  const billows = () => once('billows', () => {
    const n = 256, c = cv(n * 2, n * 2, () => {}), g = c.getContext('2d'), im = g.createImageData(n * 2, n * 2), h = new Float32Array(n * n);
    for (let k = 0; k < 4; k++) {
      const ox = (k % 2) * n, oy = (k >> 1) * n, bill = (x, y, z, o = 5) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { const v = noise(x, y, z) * 2 - 1; s += a * Math.sqrt(v * v + .006); t += a; a *= .5; x = x * 2.05 + 3; y = y * 2.05 + 5; z += 7; } return s / t; };
      const den = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, r = Math.hypot(x, y), b = Math.min(1, bill(x * 2.3 + 9 + k * 17, y * 2.3 + 9, k * 5.3) * 1.9), e = 1 - r * 1.1 - (1 - b) * .6; den[j * n + i] = Math.pow(sm(-.2, .5, e), 1.25) * sm(1, .8, r); h[j * n + i] = Math.sqrt(Math.max(0, 1.05 - r * r)) * .6 + bill(x * 1.9 + 9 + k * 17, y * 1.9 + 9, k * 5.3, 3) * .5; }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = ((j + oy) * n * 2 + i + ox) * 4, a = h[j * n + Math.min(n - 1, i + 1)] - h[j * n + Math.max(0, i - 1)], b = h[Math.min(n - 1, j + 1) * n + i] - h[Math.max(0, j - 1) * n + i]; im.data[q] = clamp(128 - a * n * .5 * 40, 0, 255); im.data[q + 1] = clamp(128 + b * n * .5 * 40, 0, 255); im.data[q + 2] = 255 * clamp(fbm(i / 26 + k * 9, j / 26, k * 3) * 1.9 - .45, 0, 1); im.data[q + 3] = 255; h.d = 0; den[j * n + i] = den[j * n + i]; }
      // alpha goes in a second picture: a canvas would lose the colours where it is clear
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) (billows.a ??= new Uint8Array(n * n * 4))[(oy + j) * n * 2 + ox + i] = 255 * den[j * n + i];
    }
    const d = new Uint8Array(n * n * 16); for (let i = 0; i < n * n * 4; i++) { d[i * 4] = im.data[i * 4]; d[i * 4 + 1] = im.data[i * 4 + 1]; d[i * 4 + 2] = im.data[i * 4 + 2]; d[i * 4 + 3] = billows.a[i]; }
    const t = new T.DataTexture(d, n * 2, n * 2); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return K.shared(t);
  });
  // puffs: { p: [x, y, z], s: size, c: [r, g, b], a: thickness, heat: 0 to 1 }
  function air(S, puffs, sun, few) {   // few: the share of the puffs a small screen keeps; each then stands for more
    const n = puffs.length, R = rng(8), q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    for (const e of puffs) { let t = 0; for (const f of puffs) { if (f === e) continue; const x = f.p[0] - e.p[0], y = f.p[1] - e.p[1], z = f.p[2] - e.p[2], l = x * sun.x + y * sun.y + z * sun.z; if (l <= 0 || l > 170) continue; const d = x * x + y * y + z * z - l * l, r = f.s * .42; if (d < r * r) t += f.a * (1 - f.heat) * (1 - Math.sqrt(d) / r) * Math.min(1, l / (e.s * .4)); } e.lit = Math.exp(-t * .3 / few); e.k = [R(), R() * 4 | 0]; }
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 4), at = [A, B, D].map(a => new T.InstancedBufferAttribute(a, 4)); ['iP', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, at[i])); g.instanceCount = n;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { map: { value: billows() }, sun: { value: sun.clone() }, key: { value: C('#fff0dc').multiplyScalar(2.3) }, sky: { value: C('#b9c9dc').multiplyScalar(.95) }, low: { value: C('#6d6a5e').multiplyScalar(.5) } },
      vertexShader: `attribute vec4 iP, iC, iD; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK; uniform vec3 sun;
        void main() { vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.); float r = iD.x * 6.2832; mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); vec3 l = (viewMatrix * vec4(sun, 0.)).xyz, u = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vL = vec3(l.xy * m, l.z); vU = vec3(u.xy * m, u.z);
          vec4 near = mv; near.xyz *= 1. - min(.5, iP.w * .34 / max(1., length(mv.xyz))); mv.xy += m * position.xy * iP.w; near = projectionMatrix * near; gl_Position = projectionMatrix * mv; gl_Position.z = near.z / near.w * gl_Position.w;
          vUv = (uv + vec2(mod(iD.y, 2.), floor(iD.y / 2.))) * .5; vC = iC; vK = vec3(iD.z, iD.w, 0.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 key, sky, low; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK;
        void main() { vec4 t = texture2D(map, vUv); vec2 q = (t.xy * 2. - 1.) * .58; vec3 n = normalize(vec3(q.x, -q.y, .85)); float a = t.a * vC.a, w = max(0., dot(n, vL) * .62 + .38);
          vec3 c = vC.rgb * (key * w * w * vK.y + mix(low, sky, dot(n, vU) * .5 + .5) * (.35 + .65 * vK.y));
          float h = clamp(vK.x * 1.5 - .75 + t.b * .95 * step(.01, vK.x) - (1. - t.a) * .25, 0., 1.); vec3 f = mix(mix(vec3(.5, .035, .004), vec3(3.4, .75, .07), smoothstep(.08, .45, h)), vec3(9., 4.6, 1.3), smoothstep(.45, .95, h)); float k = smoothstep(.03, .3, h);
          c = mix(c, f, k); gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          gl_FragColor.rgb *= a;
        }` });
    const o = new T.Mesh(g, m); o.name = 'Smoke and fire'; o.frustumCulled = false; o.renderOrder = 6; o.castShadow = o.receiveShadow = false; o.userData.noContact = true; S.add(o);
    // far to near, for wherever the eye is: again when it has moved
    const was = V(1e9), eye = V(), order = puffs.map((e, i) => i), dist = new Float32Array(n), sort = () => { for (let i = 0; i < n; i++) dist[i] = Math.hypot(puffs[i].p[0] - was.x, puffs[i].p[1] - was.y, puffs[i].p[2] - was.z); order.sort((i, j) => dist[j] - dist[i]); order.forEach((e, i) => { const f = puffs[e]; A.set([...f.p, f.s], i * 4); B.set([...f.c, f.a], i * 4); D.set([f.k[0], f.k[1], f.heat, f.lit], i * 4); }); at.forEach(a => { a.needsUpdate = true; }); };
    const hook = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, sc, cam, rt) { hook?.call(this, r, sc, cam, rt); if (!cam.isPerspectiveCamera || !(cam.layers.mask & 1)) return; eye.setFromMatrixPosition(cam.matrixWorld); if (eye.distanceTo(was) > 6) { was.copy(eye); sort(); } };
    return o;
  }

  // ------------------------------------------------------------------ the moment
  // Each carrier: where its middle is, its heading (0: bow to the east, a quarter turn: to the north), nose up, roll.
  const SHIPS = [
    { p: [129, 101, 52], yaw: -97, pitch: -9, roll: -7, lost: [0], scars: [[66, 26, 40], [20, 14, 26], [-52, 8, 34], [-104, -8, 22], [100, 2, 15]] },
    { p: [-60, 176, -420], yaw: -62, pitch: -12, roll: 24, lost: [], scars: [[30, 4, 34], [-70, 0, 40], [62, -60, 26]] },
    { p: [-560, 196, 40], yaw: -78, pitch: 8, roll: 26, lost: [], scars: [[-40, 0, 40], [84, 0, 26], [-66, 62, 24]] },
  ];
  async function build(S) {
    const W = await K.dc.build(S, { place: 'river', at: AT, season: 'summer', look: 'day', hour: 15.8, shadow: 330, mirror: { chop: .3 }, eye: [400, 180], treeReach: 2600, clear: built }), M = mats(); await pause();
    W.trees({ skip: (x, z) => built(x, z) || Math.abs(into(x, z)[0]) < 60 && into(x, z)[1] > -210 && into(x, z)[1] < -30 }); W.bank(); await pause();
    // the wood fills in round the buildings, where the survey's trees stop and the backdrop's are few
    { const R = rng(1932), L = []; for (let i = 0; i < 9000 && L.length < (W.lite ? 500 : 1500); i++) { const x = lerp(-620, 160, R()), z = lerp(-900, 230, R()); if (W.wet(x, z) || built(x, z) || Math.hypot(x - 50, z - 92) > 900 || x < -260 - (z + 120) * -.25) continue; if (Math.abs(z + 4 + (x - 55) * .21) < 24) continue; L.push([x, z, 9 + R() * 9, R() < .1 ? 2 : 0]); } W.trees({ more: L, skip: (x, z, h, k) => !L.some(q => q[0] === x && q[1] === z) }); }
    await pause(); headquarters(W, M); await pause();

    // ---- the three carriers
    const poses = SHIPS.map((s, i) => { const g = new T.Group(); g.name = 'Helicarrier'; g.position.set(...s.p); g.rotation.set(s.roll * RAD, s.yaw * RAD, s.pitch * RAD, 'YZX'); S.add(g); carrier({ lost: s.lost, scars: s.scars, seed: i + 1 }).into(g, M, 'Helicarrier'); g.updateMatrixWorld(true); return (x, y, z) => V(x, y, z).applyMatrix4(g.matrixWorld).toArray(); }); await pause();

    // ---- fire, smoke and dust
    const R = rng(77), puffs = [], put = (p, s, c, a, heat = 0) => puffs.push({ p, s, c: c.length ? c : [c, c * .97, c * .93], a, heat }), rnd = a => (R() - .5) * 2 * a, few = W.lite ? .5 : 1;
    // A column that leaves p and leans along d (metres), opening from s0 to s1; hot at its foot.
    const plume = (p, d, s0, s1, n, { tone = .13, hot = .1, a = .62, curl = .42, pale = .34 } = {}) => { n = n * few | 0; for (let i = 0; i < n; i++) { const u = Math.pow((i + R()) / n, 1.15), s = lerp(s0, s1, Math.pow(u, .8)), b = s * curl, e = u * 6, q = [p[0] + d[0] * u + rnd(b) + (fbm(e, 1, p[0]) - .5) * d[1] * .3 * u, p[1] + d[1] * Math.pow(u, .85) + rnd(b * .7), p[2] + d[2] * u + rnd(b) + (fbm(e, 5, p[0]) - .5) * d[1] * .3 * u]; put(q, s * (.75 + R() * .6), lerp(tone, pale, u) * (.8 + R() * .5), a * (1 - sm(.4, 1, u) * .88), u < hot ? (1 - u / hot) * (.55 + R() * .45) : 0); } };
    // A burst: fire at its heart, soot and dust thrown out round it, more to one side.
    const burst = (p, r, n, { to = [0, 0, 0], heat = 1, tone = .13 } = {}) => { n = n * few | 0; for (let i = 0; i < n; i++) { const v = V(rnd(1), rnd(1), rnd(1)).normalize(), u = Math.pow(R(), .6), q = [0, 1, 2].map(k => p[k] + (v.getComponent(k) + to[k]) * r * u); put(q, r * lerp(.5, .85, u) * (.7 + R() * .6), tone * (.8 + R() * .8), .92, heat * clamp(1.15 - u * .75 - R() * .35, 0, 1)); } };
    const [a, b, c] = poses;   // the smoke goes up and away over the island, behind the way they came
    const hit = (() => { const [x, z] = [Math.sin(HIT.a) * 55, Math.cos(HIT.a) * 55]; const q = out(x, z); return [q[0], HIT.y, q[1]]; })();
    // where the hull goes in
    burst([hit[0] - 1, hit[1] + 6, hit[2] - 4], 17, 46, { to: [.35, .25, -.3] }); burst([hit[0] - 5, hit[1] + 2, hit[2] + 25], 11, 26, { to: [.3, .2, .3] }); burst([hit[0] - 2, hit[1] + 15, hit[2] - 22], 12, 26, { to: [.1, .5, -.3], heat: .85 }); burst([hit[0] + 3, hit[1] - 20, hit[2] + 6], 10, 20, { to: [.6, -.3, 0], heat: .7 });
    plume([hit[0] + 2, hit[1] + 12, hit[2] - 16], [-70, 190, -86], 13, 62, 84, { hot: .12 }); plume([hit[0] + 2, hit[1] + 10, hit[2] + 10], [-20, 120, -40], 9, 34, 44, { hot: .12 });
    // dust and stone falling down the face, and where it lands
    for (let i = 0; i < 90 * few; i++) { const u = R(), q = out(Math.sin(HIT.a + rnd(.32)) * (60 + u * 14 + rnd(4)), Math.cos(HIT.a + rnd(.32)) * (60 + u * 14 + rnd(4))); put([q[0], hit[1] - 14 - u * 74, q[1]], 9 + u * 15 + R() * 6, .42 + R() * .16, .34 * (1 - u * .4)); }
    for (let i = 0; i < 70 * few; i++) { const t = R() * TAU, r = Math.sqrt(R()) * 34, q = out(Math.sin(HIT.a) * 78, Math.cos(HIT.a) * 78); put([q[0] + Math.cos(t) * r, 5 + R() * 15, q[1] + Math.sin(t) * r], 13 + R() * 15, .5 + R() * .16, .5); }
    // the deck of the one that hit
    plume(a(18, 2, 12), [-46, 130, -80], 7, 36, 44); plume(a(-54, 2, 8), [-40, 150, -96], 9, 46, 60); plume(a(-106, 2, -8), [-30, 110, -80], 6, 30, 34); plume(a(-66, 0, 62), [-40, 90, -70], 6, 28, 26); burst(a(62, -2, 32), 13, 26, { to: [0, .3, -.4] }); burst(a(-52, 3, 8), 7, 12, { to: [0, .5, -.2], heat: .9 }); burst(a(22, 2, 12), 6, 10, { to: [0, .5, -.2], heat: .9 });
    for (let i = 0; i < 16; i++) { const x = -130 + R() * 230, z = rnd(18); plume(a(x, 1, z), [-8, 22, -18], 2.4, 11, 9, { hot: .3 }); }
    // the other two, going down behind
    plume(b(28, 2, 4), [-60, 150, -110], 11, 60, 54); plume(b(-70, 2, 0), [-60, 140, -110], 12, 60, 54); burst(b(62, -4, -60), 15, 30, { to: [0, .2, -.2] }); plume(b(62, 0, -60), [-50, 120, -90], 10, 44, 40); burst(b(-30, -22, 0), 12, 22, { heat: .95 }); burst(b(118, -4, 4), 8, 14);
    plume(c(-40, 2, 0), [-60, 150, -110], 12, 62, 54); plume(c(84, 2, 0), [-60, 130, -100], 10, 50, 44); burst(c(-66, -3, 62), 15, 28); plume(c(-66, 0, 62), [-50, 110, -90], 10, 44, 36); burst(c(20, -20, 4), 11, 18);
    // spray where wreckage has gone into the river
    const splash = (x, z, h, r) => { if (!W.wet(x, z)) return; for (let i = 0; i < 60 * few; i++) { const u = R(), t = R() * TAU, k = r * (.15 + .55 * u + .5 * u * u) * Math.sqrt(R()); put([x + Math.cos(t) * k, 1.5 + Math.pow(R(), .8) * h * (1 - k / r * .55), z + Math.sin(t) * k], r * (.8 + R() * .7), [.66, .72, .75], .2); } for (let i = 0; i < 34 * few; i++) { const t = R() * TAU, k = r * (.7 + R() * 1.1); put([x + Math.cos(t) * k, 1, z + Math.sin(t) * k], r * (.8 + R() * .6), [.66, .72, .75], .12); } };
    splash(206, 150, 34, 11); splash(178, 40, 22, 8); splash(236, 86, 26, 9); splash(150, 232, 15, 6);
    air(S, puffs, S._sun ? S._sun.position.clone().sub(S._sun.target.position).normalize() : V(-.62, .66, .3).normalize(), few); await pause();

    // ---- what is in the air: lumps of the wall, plates of the hull, sparks
    const chunk = once('chunk', () => { const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .7 + noise(x * 3 + 9, y * 3 + 9, z * 3 + 9) * .7; p.setXYZ(i, x * k, y * k * .7, z * k * 1.2); } g.computeVertexNormals(); return K.shared(g); }), plate = once('plateBit', () => K.shared(new T.BoxGeometry(2, .12, 1.3))), Mx = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    const throwAt = (geo, mat, n, f, name) => { const o = new T.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { const { p, s, c, q } = f(i); o.setMatrixAt(i, Mx.compose(V(...p), q || Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), s.length ? V(...s) : V(s * (.7 + R() * .9), s * (.35 + R() * .6), s * (.6 + R() * .7)))); o.setColorAt(i, C(c)); } o.name = name; o.castShadow = name !== 'Sparks'; o.receiveShadow = false; o.frustumCulled = false; o.userData.noContact = true; S.add(o); };
    const fly = (p, v, t) => [p[0] + v[0] * t, Math.max(.4, p[1] + v[1] * t - 4.9 * t * t), p[2] + v[2] * t], thrown = (w = 1) => { const t = Math.pow(R(), .7) * 3.7; return fly([hit[0] + rnd(6), hit[1] + rnd(18), hit[2] + rnd(30)], [(4 + R() * 24) * w, (R() - .3) * 22 * w, rnd(17) * w], t); };
    throwAt(chunk, std('#ffffff', .95), 900, () => ({ p: thrown(), s: .22 + Math.pow(R(), 6) * 3, c: ['#77736b', '#625e57', '#8a867d', '#4c4945'][R() * 4 | 0] }), 'Rubble'); throwAt(plate, std('#ffffff', .5, .5), 260, i => { const s = i % 3 ? a : b, p = i % 3 ? thrown(1.15) : s(rnd(130), -20 - R() * 90, rnd(60)); return { p, s: .3 + Math.pow(R(), 4) * 2.3, c: ['#4d5257', '#2c3034', '#666a6e'][R() * 3 | 0] }; }, 'Wreckage');
    const hot = std('#000000', 1, 0, { emissive: C('#ff9a3c'), emissiveIntensity: 7 }), up = V(1, 0, 0), trail = once('spark', () => K.shared(new T.BoxGeometry(1, 1, 1))); throwAt(trail, hot, 420, i => { const o = i % 5 ? [hit[0] + rnd(5), hit[1] + rnd(14), hit[2] + rnd(26)] : (i % 2 ? b(62, -4, -60) : a(-52, 3, 8)), v = V((i % 5 ? .8 : 0) + rnd(1), rnd(.9) + .25, rnd(1)).normalize().multiplyScalar(14 + R() * 26), t = .3 + R() * 1.5, d = V(v.x, v.y - 9.8 * t, v.z), l = d.length(); return { p: fly(o, v.toArray(), t), s: [l * .07, .16, .16], c: '#ffffff', q: new T.Quaternion().setFromUnitVectors(up, d.divideScalar(l)) }; }, 'Sparks');
    // the light the fire throws
    for (const [p, i, r] of [[[hit[0] + 12, hit[1] + 14, hit[2]], 1.6, 60], [a(-52, 9, 8), 1.2, 40]]) { const l = new T.PointLight('#ff8a3a', i, r, 1.4); l.position.set(...p); S.add(l); }

    K.dc.split(S); S.far = 14000; const tall = innerWidth < innerHeight * .8;
    S.cam = tall ? { p: [500, 285, 290], t: [86, 104, 46], fov: 62 } : { p: [372, 226, 214], t: [54, 98, 0], fov: 50 };
    S.camPlanned = true; S.swing = 0; S.still = 1; S.maxPolar = 1.62; S.orbit = { az: [-.75, .62], dist: [.42, 1.5], polar: [.7, 1.6] };
    const mark = (t, p) => S.label(t, ...p); mark('The Triskelion', [O[0], TOP + 24, O[1]]); mark('Project Insight helicarrier', a(-60, 26, 0)); mark('Helicarrier', b(0, 40, 0)); mark('Helicarrier', c(0, 40, 0)); mark('Theodore Roosevelt Bridge', [250, 30, -46]);
    S.dc = W;
  }
  SC.triskelion = { at: AT, r: 900, sky: 0, bare: true, away: true, building: 'Building the Triskelion', build };
})();
