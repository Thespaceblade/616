// 616 | The fall of the Triskelion: a burning helicarrier runs into S.H.I.E.L.D.'s headquarters on the Potomac.
//   Captain America: The Winter Soldier (2014)
//
// The place is the real one, from districts/dc.js: Theodore Roosevelt Island, Little Island at its south end, the bridge
// between them, both banks. The film puts the headquarters on it, and so does this: the tower on Little Island, the long
// block over the bridge, the wings up the spine of the island. The buildings, the carriers and the fire are modelled here
// from scratch; their sizes are judged by eye against the bridge (28 m wide), nothing about them is published.
//
//   headquarters(W)   the tower (three curved walls about a core), the block, the wings, the crescent over the water, the piers
//   carrier(o)        one helicarrier, 300 m long, bow along +x, its deck at y = 0; o.lost: the engine pods it no longer has;
//                     o.near: with the railings and small parts that only show close up
//   air(S, puffs)     every puff of smoke, dust and fire in one draw, lit by the sun and shaded by the smoke between
//   K.dc.triskelion   what scenes/triskelion-heroes.js works with: that file adds Steve Rogers, the Winter Soldier and Sam Wilson, the bay
//                     under the hull and the room in the tower they are in, and the places to see them from (dev/dc.html#triskelion.bay)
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
  // A carrier's plating, 48 m to a tile: plates of many sizes, each its own grey, with seams, rivets, hatches, streaks and grime.
  const plating = bump => (g, n) => {
    const R = rng(2014), e = n / 1024, px = Math.max(1, e); g.fillStyle = bump ? '#808080' : '#c4c7ca'; g.fillRect(0, 0, n, n);
    const cut = (x, y, w, h, d) => { if (d && (w > n / 10 || h > n / 10 || R() < .6) && Math.max(w, h) > n / 40) { const k = .28 + R() * .44; if (w > h) { cut(x, y, w * k, h, d - 1); cut(x + w * k, y, w * (1 - k), h, d - 1); } else { cut(x, y, w, h * k, d - 1); cut(x, y + h * k, w, h * (1 - k), d - 1); } return; }
      const v = R(), t = R(), q = R(); g.fillStyle = bump ? `rgb(${126 + v * 70 | 0},${126 + v * 70 | 0},${126 + v * 70 | 0})` : `rgb(${166 + v * 46 | 0},${170 + v * 46 | 0},${175 + v * 45 | 0})`; g.fillRect(x, y, w, h); g.strokeStyle = bump ? '#262626' : 'rgba(44,48,53,.7)'; g.lineWidth = px; g.strokeRect(x, y, w, h); if (!bump) { g.fillStyle = 'rgba(236,240,243,.35)'; g.fillRect(x + px, y + px, w - 2 * px, px); }
      if (t < .1) { g.fillStyle = bump ? '#3c3c3c' : 'rgba(38,42,47,.7)'; const m = 3 + (q * 4 | 0); for (let i = 0; i < m; i++) g.fillRect(x + w * .2, y + h * (.2 + .6 * i / m), w * .6, h * .3 / m); } else if (t < .22) { g.strokeRect(x + w * .3, y + h * .3, w * .4, h * .4); } else if (t < .5) { g.fillStyle = bump ? '#606060' : 'rgba(50,54,60,.45)'; for (let i = 3 * e; i < w; i += 5 * e) { g.fillRect(x + i, y + 2.5 * e, e, e); g.fillRect(x + i, y + h - 3 * e, e, e); } } };
    cut(0, 0, n, n, 14); if (bump) return; blots(g, R, 130, n, ['40,40,40', '92,82,70', '232,236,240', '46,52,60'], .3, 14 * e, 150 * e);
    for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, l = (10 + R() * 70) * e, k = g.createLinearGradient(0, y, 0, y + l), c = R() < .75 ? '34,34,35' : '104,78,56'; k.addColorStop(0, `rgba(${c},${R() * .34})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x, y, (1 + R() * 4) * e, l); }
  };
  // The flight deck from above, bow to the right: 320 m by 200, painted once for the whole plan.
  const deck = (g, w, h) => {
    const R = rng(75), k = w / 320, X = x => (x + 160) * k, Z = z => (z + 100) * k; g.fillStyle = '#6d7276'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { const a = 1.5 + R() * 8, b = 1.2 + R() * 5, x = R() * w, y = R() * h, v = 82 + R() * 54 | 0; g.fillStyle = `rgba(${v},${v + 3},${v + 6},.42)`; g.fillRect(x, y, a * k, b * k); g.strokeStyle = 'rgba(34,37,40,.42)'; g.lineWidth = 1; g.strokeRect(x, y, a * k, b * k); }
    const lane = (x0, z0, x1, z1, wide, c = '#3d4145') => { const a = Math.atan2(z1 - z0, x1 - x0), l = Math.hypot(x1 - x0, z1 - z0); g.save(); g.translate(X(x0), Z(z0)); g.rotate(a); g.fillStyle = c; g.fillRect(0, -wide / 2 * k, l * k, wide * k); for (let i = 0; i < l; i += 3) for (let j = 0; j < wide; j += 3) { g.fillStyle = `rgba(${R() < .5 ? '18,19,21' : '112,117,122'},${R() * .16})`; g.fillRect(i * k, (j - wide / 2) * k, 3 * k, 3 * k); }
      g.fillStyle = 'rgba(196,199,196,.72)'; for (const s of [-1, 1]) g.fillRect(0, (s * wide * .44 - .16) * k, l * k, .32 * k); for (let i = 3; i < l - 6; i += 7) g.fillRect(i * k, -.16 * k, 3.4 * k, .32 * k); for (let i = -5; i <= 5; i++) g.fillRect((l - 6) * k, (i * wide / 13 - .25) * k, 4 * k, .5 * k); g.fillStyle = 'rgba(12,12,13,1)'; g.fillRect(l * .55 * k, -wide * .2 * k, l * .4 * k, .35 * k); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(10,10,11,${.08 + R() * .22})`; g.fillRect(R() * l * .7 * k, (R() + R() - 1) * wide * .34 * k, (8 + R() * 40) * k, (.2 + R() * .3) * k); } g.restore(); };
    lane(-148, -8, 148, 0, 20); lane(-146, 14, 70, -12, 17); lane(-60, 20, 60, 22, 9, '#53585d');
    for (const [x, z] of [[-120, 14], [-84, -18], [-20, -20], [28, -18], [96, 9]]) { g.fillStyle = '#2b2e31'; g.fillRect(X(x) - 6 * k, Z(z) - 5 * k, 12 * k, 10 * k); g.fillStyle = '#4b5055'; g.fillRect(X(x) - 5.5 * k, Z(z) - 4.5 * k, 11 * k, 9 * k); g.strokeStyle = 'rgba(178,146,58,.75)'; g.lineWidth = .28 * k; g.setLineDash([1.2 * k, .8 * k]); g.strokeRect(X(x) - 6.6 * k, Z(z) - 5.6 * k, 13.2 * k, 11.2 * k); g.setLineDash([]); }
    g.fillStyle = 'rgba(18,19,20,.4)'; for (let x = 0; x < 320; x += 4) for (let z = 40; z < 160; z += 4) g.fillRect(x * k, z * k, 2, 2);
    blots(g, R, 260, w, ['16,16,17', '176,180,184', '52,46,40', '16,16,17'], .3, 12, 130);
  };
  // The light in a lift engine: white round the hub, blue to the rim, streaked where the air is turned.
  const fan = (g, n) => { const R = rng(9), r = n / 2, k = g.createRadialGradient(r, r, r * .1, r, r, r); k.addColorStop(0, '#f4fbff'); k.addColorStop(.45, '#b4dcf4'); k.addColorStop(.8, '#5b9ccb'); k.addColorStop(1, '#1c3f5e'); g.fillStyle = k; g.fillRect(0, 0, n, n); g.translate(r, r); for (let i = 0; i < 160; i++) { g.save(); g.rotate(R() * TAU); g.fillStyle = `rgba(${R() < .5 ? '10,28,48' : '240,250,255'},${R() * .2})`; g.beginPath(); g.moveTo(r * .2, 0); g.lineTo(r, -r * .03 * R()); g.lineTo(r, r * .03); g.fill(); g.restore(); } };
  // The three ships' numbers, one under the other.
  const mark = (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 ${h * .3}px "Arial Narrow", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 3; i++) g.fillText('IN-0' + (i + 1), w / 2, h * (i + .52) / 3, w * .96); };
  const mats = () => {
    const c = once('conc', () => paint(1024, 1024, 32, concrete(0))), cb = once('concB', () => paint(1024, 1024, 32, concrete(1), false)), p = once('plate', () => paint(2048, 2048, 48, plating(0))), pb = once('plateB', () => paint(1024, 1024, 48, plating(1), false)), d = once('deck', () => { const t = K.shared(tex(cv(2560, 1600, deck))); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }), f = once('fan', () => { const t = K.shared(tex(cv(512, 512, fan))); return t; }), num = once('mark', () => K.shared(tex(cv(1024, 768, mark))));
    const m = (col, r, k, o) => std(col, r, k, { vertexColors: true, ...o }), light = (col, i, o) => { const q = std('#000000', 1, 0, { emissive: C(col), emissiveIntensity: i, ...o }); q.userData.light = true; return q; };
    return { wall: m('#b3b1ab', .86, 0, { map: c, bumpMap: cb, bumpScale: .1 }), roof: m('#bebcb5', .9, 0, { map: c }), dark: m('#24282c', .5, .2), glass: m('#1a2329', .16, .3, { envMapIntensity: 1.2 }), pale: m('#c6c4bd', .75), pad: m('#b59c7c', .9), torn: m('#8b857a', .97, 0, { side: T.DoubleSide }), steel: m('#7c8186', .5, .6), white: m('#f0f0ec', .6), slot: m('#4c4f50', .9),
      plate: m('#8d9399', .62, .28, { map: p, bumpMap: pb, bumpScale: .1 }), under: m('#858b92', .62, .15, { map: p, bumpMap: pb, bumpScale: .14 }), deck: m('#c3c6c8', .78, .1, { map: d }), blade: m('#59616a', .4, .5), mark: m('#d4d8da', .7, 0, { map: num, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), craft: m('#31363c', .45, .5), fan: light('#ffffff', 2, { emissiveMap: f }), jet: light('#ffffff', 5, { emissiveMap: f }), lamp: light('#ffd9a0', 3), blaze: light('#ff7a24', 5) };
  };

  // ------------------------------------------------------------------ the headquarters
  // In its own frame: metres, y from sea level. The front wall's middle looks along bearing FRONT; the hull went in at HIT.
  const FRONT = 45 * RAD, SPAN = 43 * RAD, HIT = { a: 63 * RAD, y: 98 }, WIN = { a0: 28.5 * RAD, a1: 37 * RAD, y0: 126.3, y1: 129.75 }, TOP = 152, RO = 56, RI = 45, YB = 1;
  // WIN: the window Sam Wilson goes out of, in the louvred band: the wall is open there and one louvre is gone.
  // How deep in the wound a point of the front wall is: above 0 the wall is gone.
  const wound = (a, y) => { const s = (a - HIT.a) * RO, h = y - HIT.y, tail = s < 0 ? 1 + sm(0, 50, -s) * .7 : 1; return 1 - Math.hypot(s / (27 * tail), (h - s * .12) / (s < 0 ? 19 - Math.min(9, -s * .16) : 21)) + (fbm(s * .16 + 40, h * .16, 3) - .5) * 1.15; };
  function headquarters(W, M) {
    const { S } = W, g = new T.Group(), P = new Pile(), R = rng(41); g.name = 'Triskelion'; g.position.set(O[0], 0, O[1]); g.rotation.y = A; S.add(g);
    // soot where it burns: on the wall about the wound and up from it
    P.shade = q => { const r = Math.hypot(q.x, q.z); if (r < 40 || r > 62 || q.y > 151) return 1; const a = Math.atan2(q.x, q.z), s = Math.abs((a - HIT.a) * RO), up = q.y - HIT.y; return 1 - .72 * (1 - sm(16, 52, Math.hypot(s, up > 0 ? up * .55 : up * 1.2) + (noise(a * 14, q.y * .1) - .5) * 26)); };
    // ---- the tower. The wall that was hit is laid in cells, so that it can be broken; the other two stand whole, and higher
    const na = 74, nh = 60, a0 = FRONT - SPAN, a1 = FRONT + SPAN, ya = j => YB + (TOP - YB) * j / nh, aa = i => lerp(a0, a1, i / na), at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], gone = new Set();
    for (let i = 0; i < na; i++) for (let j = 0; j < nh; j++) if (wound((aa(i) + aa(i + 1)) / 2, (ya(j) + ya(j + 1)) / 2) > 0) gone.add(i * 100 + j);
    const win = TK.stage ? WIN : null, open = (i, j) => win && aa(i + 1) > win.a0 && aa(i) < win.a1 && ya(j + 1) > win.y0 && ya(j) < win.y1;
    const push = (i, j) => { const a = aa(i), y = ya(j), w = wound(a, y); return at(RO - 3.2 * sm(-.4, .1, w) * (.4 + noise(i * .9, j * .9)), a + (w > -.12 && i && i < na ? (noise(i * 3.1, j * 2.7) - .5) * .016 : 0), y + (w > -.12 && j && j < nh ? (noise(i * 2.3, j * 3.7, 5) - .5) * 2 : 0)); };
    for (let i = 0; i < na; i++) for (let j = 0; j < nh; j++) {
      if (gone.has(i * 100 + j) || open(i, j)) continue; const c = [push(i, j), push(i + 1, j), push(i + 1, j + 1), push(i, j + 1)], N = [aa(i), aa(i + 1), aa(i + 1), aa(i)].map(a => [Math.sin(a), 0, Math.cos(a)]); P.quad('wall', c, 1, [[aa(i) * RO, ya(j)], [aa(i + 1) * RO, ya(j)], [aa(i + 1) * RO, ya(j + 1)], [aa(i) * RO, ya(j + 1)]], N);
      // the broken edge shows how thick the wall is
      const lip = (p, q, k = 3.4) => { const inn = v => { const l = Math.hypot(v[0], v[2]), t = (l - k * (.6 + noise(v[0], v[1], v[2]) * .8)) / l; return [v[0] * t, v[1], v[2] * t]; }; P.quad('torn', [p, q, inn(q), inn(p)], .8); };
      if (gone.has((i + 1) * 100 + j)) lip(c[1], c[2]); if (i && gone.has((i - 1) * 100 + j)) lip(c[3], c[0]); if (gone.has(i * 100 + j + 1)) lip(c[2], c[3]); if (j && gone.has(i * 100 + j - 1)) lip(c[0], c[1]);
    }
    P.arc('wall', RI, RO - .3, a0, a1, TOP - 1.2, TOP, { top: 'roof' }); for (const a of [a0, a1]) { const s = a === a0 ? 1 : -1, q = [at(RI, a, YB), at(RO, a, YB), at(RO, a, TOP), at(RI, a, TOP)]; P.quad('wall', s > 0 ? q : [q[1], q[0], q[3], q[2]], .97); }
    P.arc('dark', RI - .5, RI + .4, a0, a1, YB, TOP - 1, { ends: false }); // what is behind it: the floors, their broken edges, columns, a few lights still on
    for (let k = 0; k < 13; k++) { const y = HIT.y - 26 + k * 4.4; for (let i = 0; i < na; i++) { const a = (aa(i) + aa(i + 1)) / 2, w = wound(a, y); if (w < -.35) continue; const r = RO - 2.4 - clamp(w, 0, 1) * 7 * (.5 + noise(i * .7, k * 3.3)) - 1.4 * R(); P.arc('torn', RI, Math.max(RI + 1, r), aa(i), aa(i + 1), y, y + .55, { under: true, inner: false, tint: .55 + R() * .3 }); if (i % 6 === 0) P.box('torn', Math.sin(a) * (RI + 3), y, Math.cos(a) * (RI + 3), 1, 4.4, 1, .6); if (w > 0 && R() < .5) { const u = at(r, a, y + .3), t = 1 + R() * 3; P.rod('steel', u, [u[0] + Math.sin(a) * t, u[1] - R() * 1.6, u[2] + Math.cos(a) * t], .07, .6, 3); } if (R() < .09) P.arc(R() < .5 ? 'blaze' : 'lamp', RI + .5, RI + .7, aa(i), aa(i + 1), y + 2.4, y + 3.4, { ends: false }); } }
    // the band of louvred windows near the top of the front wall, short of the wound
    const louvre = (r, b0, b1, y0, y1, n, w) => { for (const q of w ? [[b0, w.a0, y0, y1], [w.a1, b1, y0, y1], [w.a0, w.a1, y0, w.y0], [w.a0, w.a1, w.y1, y1]] : [[b0, b1, y0, y1]]) P.arc('glass', r - .4, r + .12, ...q, { ends: !!w }); for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; for (const q of w && y > w.y0 && y < w.y1 ? [[b0, w.a0 - .006], [w.a1 + .004, b1]] : [[b0, b1]]) P.arc('pale', r, r + .8, ...q, y - .22, y + .22, { under: true, inner: false }); } for (const b of [b0, b1]) P.arc('wall', r, r + .8, b - .006, b + .006, y0 - .3, y1 + .3, {}); };
    louvre(RO, 6 * RAD, 38 * RAD, 124, 136, 6, win);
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
  function carrier({ lost = [], seed = 1, scars = [], near = true } = {}) {
    const P = new Pile(), R = rng(seed * 97), deckUV = p => [(p[0] + 160) / 320, 1 - (p[1] + 100) / 200];
    P.shade = scars.length ? q => { let t = 1; for (const [x, z, r] of scars) t = Math.min(t, .16 + .84 * sm(r * .35, r, Math.hypot(q.x - x, q.z - z) + (fbm(q.x * .12, q.z * .12, x) - .5) * r)); return t; } : null;
    // the deck in small cells, so that burns can lie on it; the hull under it in stations from stern to bow
    const wide = [[-150, -20, 25], [-112, -24, 28], [-70, -31, 36], [-30, -33, 39], [20, -31, 37], [58, -27, 31], [92, -17, 18], [150, -13, 13]], edge = x => { let i = 0; while (i < wide.length - 2 && x > wide[i + 1][0]) i++; const a = wide[i], b = wide[i + 1], u = (x - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
    const n = 75, m = 16; for (let i = 0; i < n; i++) { const x0 = -150 + i * 4, x1 = x0 + 4, e = edge(x0), f = edge(x1); for (let j = 0; j < m; j++) { const c = [[x0, lerp(e[0], e[1], (j + 1) / m)], [x1, lerp(f[0], f[1], (j + 1) / m)], [x1, lerp(f[0], f[1], j / m)], [x0, lerp(e[0], e[1], j / m)]]; P.quad('deck', c.map(p => [p[0], 0, p[1]]), 1, c.map(deckUV)); } }
    const keel = x => -30 * Math.pow(clamp((168 - x) / 130, 0, 1), .6) * (x < -110 ? lerp(.62, 1, (x + 150) / 40) : 1), sec = x => { const [a, b] = edge(x), k = keel(x), c = (a + b) / 2, h = (b - a) / 2; return [[c + h, 0], [c + h + 1.6, -2.4], [c + h, -7], [c + h * .72, k * .55 - 4], [c + h * .4, k - 2], [c - h * .4, k - 2], [c - h * .72, k * .55 - 4], [c - h, -7], [c - h - 1.6, -2.4], [c - h, 0]]; };
    const X = [-150, -132, -112, -90, -70, -50, -30, -5, 20, 40, 58, 75, 92, 110, 130, 150]; for (let i = 0; i + 1 < X.length; i++) { const a = sec(X[i]), b = sec(X[i + 1]); for (let j = 0; j + 1 < a.length; j++) P.quad(j === 0 || j === 8 || j === 1 || j === 7 ? 'plate' : 'under', [[X[i], a[j + 1][1], a[j + 1][0]], [X[i + 1], b[j + 1][1], b[j + 1][0]], [X[i + 1], b[j][1], b[j][0]], [X[i], a[j][1], a[j][0]]], 1, [[X[i], a[j + 1][1] + a[j + 1][0]], [X[i + 1], b[j + 1][1] + b[j + 1][0]], [X[i + 1], b[j][1] + b[j][0]], [X[i], a[j][1] + a[j][0]]]); }
    for (const [x, s] of [[-150, -1], [150, 1]]) { const q = sec(x), c = q.reduce((t, p) => [t[0] + p[0] / q.length, t[1] + p[1] / q.length], [0, 0]); q.forEach((p, i) => { const e = q[(i + 1) % q.length], L = [[x, c[1], c[0]], [x, p[1], p[0]], [x, e[1], e[0]]]; P.tri('under', s > 0 ? L : [L[0], L[2], L[1]], L.map(v => [v[2], v[1]]), .7); }); }
    // the bow's two prongs and the bay between them; the hangar mouth astern
    P.box('dark', 150.4, -8, 0, 1.4, 6.5, 14); P.box('dark', -150.4, -13, 2, 1.4, 10, 32); for (let i = 0; i < 9; i++) P.box('under', -151, -13.2, -14 + i * 4, .9, 10.4, .5); for (const y of [-13.6, -8.4, -3.2]) P.box('under', -151.2, y, 2, 1.2, .6, 33); for (let i = 0; i < 7; i++) P.box('lamp', -151.2, -4, -11 + i * 4.4, .3, .3, 1.2);
    // ---- shapes the carrier is made of: a block with tapered sides, the slope between two outlines, a plate laid on the hull
    const block = (m, x, y, z, w, h, d, kx = 1, kz = kx, tint = 1, sx = 0) => { const r = (a, b, o) => [[x + o - a, z + b], [x + o + a, z + b], [x + o + a, z - b], [x + o - a, z - b]], lo = r(w / 2, d / 2, 0), hi = r(w / 2 * kx, d / 2 * kz, sx), f = y + h; for (let i = 0; i < 4; i++) { const a = lo[i], b = lo[(i + 1) % 4], c = hi[(i + 1) % 4], e = hi[i]; P.quad(m, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], f, c[1]], [e[0], f, e[1]]], tint); } P.quad(m, hi.map(p => [p[0], f, p[1]]), tint); };
    const ringArea = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), about = (r, k) => { const c = r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]); return r.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };
    const slope = (m, lo, y0, hi, y1, tint = 1) => { if (ringArea(lo) < 0) { lo = [...lo].reverse(); hi = [...hi].reverse(); } lo.forEach((p, i) => { const k = (i + 1) % lo.length; P.quad(m, [[lo[k][0], y0, lo[k][1]], [p[0], y0, p[1]], [hi[i][0], y1, hi[i][1]], [hi[k][0], y1, hi[k][1]]], tint); }); };
    const on = (x, j, v) => { const s = sec(x); return [x, lerp(s[j][1], s[j + 1][1], v), lerp(s[j][0], s[j + 1][0], v)]; };
    const shell = (m, x0, x1, j, v0, v1, t, tint = 1) => { const Q = [on(x0, j, v1), on(x1, j, v1), on(x1, j, v0), on(x0, j, v0)], n = V(...Q[1]).sub(V(...Q[0])).cross(V(...Q[3]).sub(V(...Q[0]))).normalize(), F = Q.map(q => [q[0] + n.x * t, q[1] + n.y * t, q[2] + n.z * t]); P.quad(m, F, tint); Q.forEach((q, i) => { const k = (i + 1) % 4; P.quad(m, [q, Q[k], F[k], F[i]], tint * .8); }); return { F, n }; };
    // the hull's armour: plates of many lengths laid over it in rows, with the seams between them left open
    for (let j = 1; j < 8; j++) for (let x = -148; x < 144;) { const w = Math.min(148 - x, 5 + R() * R() * 22), rows = j === 4 || j === 3 || j === 5 ? 2 + (R() * 2 | 0) : 1 + (R() * 2 | 0); for (let r = 0; r < rows; r++) if (R() < .86 && !(x + w > 92 && x < 126 && (j === 2 || j === 6))) shell(j === 1 || j === 7 ? 'plate' : 'under', x + .25, x + w - .25, j, r / rows + .02, (r + 1) / rows - .02, .2 + R() * (j === 1 || j === 7 ? .5 : .9), .74 + R() * .4); x += w; }
    // the bow's two prongs: tapering, plated, with a trench of machinery and a long aerial each
    for (const s of [-1, 1]) { const z = s * 9.6; block('under', 156, -6.4, z, 13, 3.2, 4, 1.12, 1.5, .9, .6); block('plate', 156.7, -3.2, z, 14.6, 3, 6, .93, .72, 1, -.4); for (let i = 0; i < 5; i++) { block('plate', 151.5 + i * 2.6, -.2, z, 2.3, .25 + R() * .4, 3.4, .9, .9, .75 + R() * .35); for (const q of [-1, 1]) block(R() < .5 ? 'steel' : 'craft', 151.5 + i * 2.6, -3.5, z + q * 3, 1 + R(), .6 + R() * .5, .5, .9, .9, .8); } block('steel', 164.6, -4.2, z, 2.6, 2.6, 2.8, .7, .7, .7, -.3); P.rod('steel', [165, -3, z], [171, -2.8, z], .5, .7, 8); P.rod('steel', [171, -2.8, z], [180, -2.4, z], .16, .7, 6); }
    // the ship's number on both bows
    for (const j of [2, 6]) { const { F, n } = shell('under', 94, 124, j, .04, .96, .7, 1.05), at = (u, v) => { const a = F[0].map((c, i) => lerp(lerp(F[3][i], F[2][i], u), lerp(c, F[1][i], u), v)); return [a[0] + n.x * .12, a[1] + n.y * .12, a[2] + n.z * .12]; }, b = (seed - 1) / 3, t = b + 1 / 3; P.quad('mark', [at(.3, .85), at(.78, .85), at(.78, .15), at(.3, .15)], 1, j === 2 ? [[0, 1 - t], [1, 1 - t], [1, 1 - b], [0, 1 - b]] : [[1, 1 - b], [0, 1 - b], [0, 1 - t], [1, 1 - t]]); }
    // galleries under the deck's edge: a walkway on brackets, machinery behind it, lit ports
    for (const s of [-1, 1]) { const rim = x => { const [a, b] = edge(x); return s > 0 ? b : a; };
      for (let x = -146; x < 146; x += 6) { const z0 = rim(x) + s * 1.2, z1 = rim(x + 6) + s * 1.2, y = -3.6; if (R() < .82) { const a = [x, z0], b = [x + 6, z1]; P.slab('steel', [a, b, [b[0], b[1] + s * 2.6], [a[0], a[1] + s * 2.6]], y, y + .3, { tint: .75 }); if (near) P.rod('steel', [x, y + 1.5, z0 + s * 2.5], [x + 6, y + 1.5, z1 + s * 2.5], .09, .8, 3); if (near) for (const q of [0, 3]) P.rod('steel', [x + q, y - 1.8, lerp(z0, z1, q / 6)], [x + q, y + 1.5, lerp(z0, z1, q / 6) + s * 2.5], .1, .7, 3); }
        for (let q = 0; q < 3; q++) if (R() < .7) P.box(R() < .5 ? 'plate' : 'steel', x + R() * 6, -5.6 + R() * 1.4, lerp(z0, z1, .5) + s * .2, .8 + R() * 2.4, .7 + R() * 1.5, 1 + R() * 1.4, .55 + R() * .4); if (R() < .45) for (let q = 0; q < 3; q++) P.box('lamp', x + 1 + q * 1.5, -6.7, lerp(z0, z1, .5) - s * .3, .4, .24, .9); }
      for (let i = 0; i < 26; i++) { const x = lerp(-140, 134, R()), w = 2 + R() * 7; P.box('plate', x, 0, rim(x) - s * 1.1, w, .35 + R() * .6, .9 + R() * .7, .6 + R() * .3); } }
    // under the keel: a long bay open to its machinery, ducts either side of it, small housings
    { const x0 = 26, x1 = 84, y = x => keel(x) - 2; P.quad('dark', [[x0, y(x0) - .95, 8], [x0, y(x0) - .95, -5], [x1, y(x1) - .95, -5], [x1, y(x1) - .95, 8]], .5); for (let x = x0; x <= x1; x += 5.8) { P.box('steel', x, y(x) - 2.4, 1.5, 1, 1.6, 14, .7); P.box('lamp', x + 2, y(x) - 1.5, -4.6, 1.2, .3, .3); P.box('lamp', x + 2, y(x) - 1.5, 7.6, 1.2, .3, .3); for (const z of [-2, 1.5, 5]) P.box('craft', x + 2.9, y(x) - 1.9, z, 3.2 + R(), .9 + R() * .6, 2 + R(), .8 + R() * .5); } for (const z of [-6.4, 9.4]) P.rod('under', [x0 - 3, y(x0) - 1.4, z], [x1 + 3, y(x1) - 1.4, z], 1.1, .9, 8); }
    for (let i = 0; i < 90; i++) { const x = lerp(-134, 20, R()), k = keel(x) - 2, h = .8 + R() * 1.8; block('under', x, k - h, (R() - .5) * 22 + 2, 2 + R() * 9, h + .4, 1 + R() * 3.4, 1.15, 1.25, .6 + R() * .5); } for (const z of [-7, 1, 9]) P.rod('steel', [-130, keel(-130) - 2.6, z], [18, keel(18) - 2.8, z], .5, .6, 5);
    // the island: sloping tiers up to the bridge, bands of windows, a lattice of masts
    P.at(0, 0, 27.5, 0, () => {
      block('plate', 1, 0, 0, 64, 4.4, 12.6, .95, .9); block('plate', 3, 4.4, 0, 52, 3.6, 10.6, .92, .88, .92); block('under', -14, 8, 0, 20, 3.4, 8, .8, .8, 1.1); block('plate', 9, 8, 0, 34, 2.6, 9, .97, .97); block('glass', 9.5, 10.6, 0, 32, 1.3, 8.8, .97, .95); block('plate', 9, 11.9, 0, 34, 2.8, 9.6, .84, .8, .95); block('plate', 13, 14.7, 0, 20, 1.8, 7.4, .96, .96); block('glass', 13.5, 16.5, 0, 19, 1.3, 7.6, 1.03, 1.05); block('plate', 13, 17.8, 0, 21, 1.5, 8.6, .85, .8);
      for (const y of [1.6, 3, 5.8]) for (let i = 0; i < 24; i++) for (const s of [-1, 1]) if (R() < .5) P.box('lamp', -24 + i * 2.1, y, s * (y > 4 ? 5.05 : 6.1 - y * .06), .7, .4, .3);
      for (const [x, h, r] of [[13, 15, .45], [9.4, 10, .3], [18, 8, .25], [-12, 12, .3], [-18, 7, .2]]) { const y = x > 0 ? 19 : 11; P.rod('steel', [x, y, 0], [x, y + h, 0], r, .8); for (let q = 1; q < 5; q++) P.box('steel', x, y + h * q / 5, 0, .35, .3, (6 - q) * r * 4, .8); } for (const s of [-1, 1]) { P.rod('steel', [10, 19, s * 2.4], [13, 30, 0], .16, .8, 4); P.rod('steel', [17, 19, s * 2.4], [13, 30, 0], .16, .8, 4); block('white', 5, 14.6, s * 2.6, 3, 2.6, .5, .9, 1, .8); }
      P.box('steel', 13, 26, 0, .5, 1.6, 6, .9); P.ball('white', -5, 12.4, 0, 1.5, .85, 12); P.ball('white', -22, 9.4, 1.6, 1.2, .85, 12); P.ball('white', -22, 9.4, -1.8, 1.2, .85, 12); for (let i = 0; i < 120; i++) { const t = R(), y = t < .4 ? 4.4 : t < .7 ? 8 : 0, lx = y === 8 ? 10 : 28, s = R() < .5 ? -1 : 1; block(R() < .6 ? 'plate' : 'steel', y === 8 ? -14 + (R() - .5) * 18 : lerp(-26, 28, R()), y, s * (y ? 4.6 : 6.3) * (y === 8 ? .7 : 1), .5 + R() * 2.2, .4 + R() * 1.7, .5 + R() * 1.2, .9, .9, .55 + R() * .45); }
    });
    // gun turrets, two barrels each: on the deck's shoulders and under the hull
    const gun = (x, y, z, ry, s = 1, up = 1) => P.at(x, y, z, ry, () => { P.arc('steel', 0, 3 * s, 0, TAU, up > 0 ? 0 : -.9, up > 0 ? .9 : 0, { step: .42, ends: false, under: true, tint: .7 }); if (up > 0) { block('plate', 0, .9, 0, 5.2 * s, 2 * s, 4.4 * s, .66, .74, .85, -.4 * s); block('steel', -1.2 * s, .9 + 2 * s, 0, 1.4 * s, .5 * s, 1.4 * s, .8, .8, .8); } else block('plate', 0, -.9 - 2.2 * s, 0, 3.4 * s, 2.2 * s, 3.2 * s, 1.45, 1.35, .8, .3 * s); for (const q of [-1, 1]) { const b = up > 0 ? .9 + 1.1 * s : -.9 - 1.1 * s; P.rod('craft', [1.4 * s, b, q * .9 * s], [5 * s, b + up * .4 * s, q * .9 * s], .42 * s, 1, 7); P.rod('craft', [5 * s, b + up * .4 * s, q * .9 * s], [11 * s, b + up * 1.1 * s, q * .9 * s], .2 * s, 1, 6); } });
    for (const [x, s] of [[122, 1], [122, -1], [84, 1], [84, -1], [-124, 1], [-124, -1], [8, -1], [-34, -1]]) { const e = edge(x); gun(x, .1, s > 0 ? e[1] - 4 : e[0] + 4, x > 0 ? -s * .5 : PI + s * .5, .85); } for (const [x, s] of [[100, 1], [100, -1], [30, 1], [30, -1], [-40, 1], [-40, -1], [-100, 1], [-100, -1]]) { const e = edge(x); gun(x, -8, s > 0 ? e[1] - .5 : e[0] + .5, -s * PI / 2, 1, -1); }
    // aircraft drawn up along the deck: a tapering body, swept wings, two fins, engines in the wings
    const craft = (x, z, ry, s = 1) => P.at(x, .25, z, ry, () => { const t = .8 + R() * .5; block('craft', -.6 * s, .7 * s, 0, 9.4 * s, 1.7 * s, 2.5 * s, .86, .55, t, -.3 * s); block('craft', 5 * s, .9 * s, 0, 3.4 * s, 1.1 * s, 1.9 * s, .35, .45, t, -.9 * s); block('glass', 2.9 * s, 1.7 * s, 0, 2.6 * s, .9 * s, 1.5 * s, .5, .5, 1, -.4 * s); P.slab('craft', [[-4.6 * s, -7.8 * s], [-2.4 * s, -8.2 * s], [2.6 * s, -1 * s], [2.6 * s, 1 * s], [-2.4 * s, 8.2 * s], [-4.6 * s, 7.8 * s], [-3.6 * s, 0]], 1.5 * s, 1.85 * s, { tint: t }); for (const q of [-1, 1]) { P.rod('steel', [-3.6 * s, 1.5 * s, q * 3.6 * s], [.6 * s, 1.5 * s, q * 3.6 * s], .75 * s, .55, 7); block('craft', -4.8 * s, 1.8 * s, q * 1.7 * s, 2.4 * s, 2.5 * s, .28 * s, .45, .6, t, -.8 * s); P.rod('steel', [-1 * s, 0, q * 1.6 * s], [-1 * s, 1 * s, q * 1.2 * s], .14 * s, .6, 4); } P.rod('steel', [4 * s, 0, 0], [4 * s, 1.1 * s, 0], .14 * s, .6, 4); });
    for (let i = 0; i < 9; i++) craft(-128 + i * 11.5, (i % 2 ? 19 : 17) + (i > 5 ? 3 : 0), -1.1 + R() * .2, .6); for (let i = 0; i < 8; i++) craft(-60 + i * 15, -21, 1 + R() * .3, .6); for (let i = 0; i < 4; i++) craft(66 + i * 15, 9 - i, .2, .52);
    // blast shields behind the catapults, and the deck's small gear
    for (const [x, z, r] of [[70, -3, 0], [86, 5, 0], [-20, 4, -.17]]) P.at(x, 0, z, r, () => { for (let q = -2; q <= 2; q++) block('steel', 0, 0, q * 1.7, 1.8, 1.5, 1.6, .15, 1, .7, -.7); }); for (let i = 0; i < 34; i++) { const x = lerp(-130, 120, R()), [a, b] = edge(x), s = R() < .5 ? -1 : 1; block(R() < .3 ? 'white' : 'craft', x, 0, s > 0 ? b - 3.4 - R() * 2 : a + 3.4 + R() * 2, 1 + R() * 1.4, .6 + R() * .6, .8 + R() * .6, .85, .85, .7 + R() * .4); }
    // the four engines: a wedge of the hull with a sharp rim, armour laid on it in sectors, and a turbine in a duct through it
    PODS.forEach(([along, side], i) => {
      const f = z => side * z; if (lost.includes(i)) { P.slab('under', [[along - 30, f(24)], [along + 28, f(22)], [along + 13, f(37)], [along + 4, f(33)], [along - 8, f(41)], [along - 21, f(35)]], -9, -.6, { tint: .5 }); for (let q = 0; q < 26; q++) P.rod('steel', [along - 24 + q * 1.8, -1.5 - R() * 6, f(31)], [along - 26 + q * 1.8 + R() * 5, -3 - R() * 7, f(36 + R() * 9)], .12 + R() * .22, .45, 4); return; }
      const c = r => Array.from({ length: 36 }, (_, q) => [along + Math.cos(q / 36 * TAU) * r, f(REACH) + Math.sin(q / 36 * TAU) * r]), hex = [[-36, -25], [-35, 4], [-19, 33], [19, 33], [35, 4], [36, -25]], o = k => hex.map(([a, b]) => [along + a * k, f(REACH + b * k)]);
      // the arm: a deep beam, narrower above and below than in the middle, with ducts and a spar along it
      const arm = [[along - 35, f(22)], [along + 35, f(18)], [along + 29, f(44)], [along - 29, f(44)]]; slope('plate', arm, -3.4, about(arm, .9), -.3); slope('under', about(arm, .82), -9.8, arm, -3.4); P.slab('plate', about(arm, .9), -.6, -.3, { under: false, tint: .9 }); P.slab('under', about(arm, .82), -9.8, -9.6, { tint: .8 });
      for (const q of [-19, -11, 0, 12, 20]) { block('plate', along + q, -.3, f(34), 4 + R() * 3, .5 + R() * .7, 13, .85, .97, .75 + R() * .3); P.rod('steel', [along + q + 3.8, .1, f(25)], [along + q + 3.8, .1, f(41)], .35, .65, 6); P.rod('steel', [along + q, -10, f(24)], [along + q, -10, f(42)], .6, .6, 6); }
      // the wedge: top, slope to the rim, a slot full of machinery round the rim, slope to the underside
      P.slab('plate', o(.9), .6, .9, { holes: [c(18.5)], under: false, tint: .8 }); slope('plate', o(1), -1.7, o(.9), .6, .95); slope('plate', o(.965), -2, o(1), -1.7, .7); slope('dark', o(.965), -3.9, o(.965), -2, 1); slope('under', o(.99), -4.2, o(.965), -3.9); slope('under', o(.77), -9.4, o(.99), -4.2); P.slab('under', o(.77), -9.6, -9.4, { holes: [c(18.5)], tint: .9 });
      hex.forEach((h, e) => { const g = hex[(e + 1) % 6], l = Math.hypot(g[0] - h[0], g[1] - h[1]), ry = -Math.atan2(f(g[1] - h[1]), g[0] - h[0]), at = (u, k) => [along + lerp(h[0], g[0], u) * k, f(REACH + lerp(h[1], g[1], u) * k)];
        const gap = near ? 1.7 : 2.6; for (let q = 0; q < l / gap; q++) { const [x, z] = at((q + .5) / (l / gap), .975); P.at(x, 0, z, ry, () => { if (q % 5 === 2 && R() < .6) P.box('lamp', 0, -2.9, 0, .6, .22, .9); else P.box(R() < .5 ? 'steel' : 'craft', 0, -3.8 + R() * .5, 0, .6 + R() * 1.1, .7 + R(), .6 + R() * .7, .7 + R() * .5); }); }
        // plates on the slopes, above and below
        for (let q = 0, n = Math.max(3, Math.round(l / 8)); q < n; q++) for (const [k0, y0, k1, y1, m] of [[.99, -1.5, .915, .28, 'plate'], [.79, -9, .97, -4.6, 'under']]) { if (R() < .2) continue; const u = (q + .05) / n, v = (q + .95) / n, up = k0 > k1, L = [at(u, k0), at(v, k0), at(v, k1), at(u, k1)].map((p, z) => [p[0], (z < 2 ? y0 : y1) + (up ? .35 : -.4), p[1]]); const w = side > 0 ? [L[1], L[0], L[3], L[2]] : L; P.quad(m, w, .75 + R() * .4); }
        if (e === 5) return; const a0 = Math.atan2(h[1], h[0]), a1 = Math.atan2(g[1], g[0]), d = a1 - a0 - (a1 - a0 > PI ? TAU : a1 - a0 < -PI ? -TAU : 0), s = Math.sign(d) * .035;
        for (let q = 0; q < 2; q++) { const b0 = a0 + d * q / 2 + s, b1 = a0 + d * (q + 1) / 2 - s, inn = Array.from({ length: 5 }, (_, z) => { const a = lerp(b0, b1, z / 4); return [along + Math.cos(a) * 24, f(REACH + Math.sin(a) * 24)]; }), A = at(q / 2 + .02, .87), B = at((q + 1) / 2 - .02, .87), y = 1.2 + R() * .7; P.slab('plate', [A, B, ...inn.reverse()], .8, y, { under: false, tint: .8 + R() * .3 }); const mx = (A[0] + B[0] + inn[2][0]) / 3, mz = (A[1] + B[1] + inn[2][1]) / 3; for (let z = 0; z < 5; z++) P.at(mx + (R() - .5) * 7, y, mz + (R() - .5) * 4, ry, () => block(R() < .6 ? 'plate' : 'steel', 0, 0, 0, .7 + R() * 2.6, .25 + R() * .7, .6 + R() * 1.4, .85, .85, .55 + R() * .4)); } });
      P.at(along, 0, f(REACH), 0, () => {
        // the duct and its lip, in rings; the light at the bottom of it
        P.arc('plate', 19.4, 22.4, 0, TAU, .8, 1.7, { ends: false, step: TAU / 48 }); P.arc('steel', 18.3, 19.4, 0, TAU, -10.4, 2.3, { ends: false, step: TAU / 48, tint: .75 }); P.arc('dark', 22.4, 23.4, 0, TAU, .8, 1, { ends: false, step: TAU / 48 }); P.arc('under', 18.4, 23.4, 0, TAU, -11, -9.5, { ends: false, step: TAU / 48, under: true, tint: .85 }); P.arc('steel', 18.4, 20.4, 0, TAU, -12.3, -11, { ends: false, step: TAU / 48, under: true, tint: .6 });
        for (let q = 0; q < 24; q++) P.at(0, 0, 0, q * TAU / 24, () => { P.box('steel', 0, 1.7, 20.9, .5, .35, 2.4, .7); P.box('craft', 0, -11.6, 21.8, 1.4, .8, 2.2); });
        const N = 48, disc = (mt, y, up) => { for (let q = 0; q < N; q++) { const a = q / N * TAU, b = (q + 1) / N * TAU, A1 = [Math.cos(a) * 18.4, y, Math.sin(a) * 18.4], B1 = [Math.cos(b) * 18.4, y, Math.sin(b) * 18.4], uv = p => [.5 + p[0] / 36.8, .5 + p[2] / 36.8], L = up ? [[0, y, 0], B1, A1] : [[0, y, 0], A1, B1]; P.tri(mt, L, L.map(uv)); } }; disc('fan', -5.3, true); disc('jet', -9, false);
        // blades: each a twisted leaf, steep at the hub and flat at the tip, both faces drawn. Fixed vanes and a ring hold the hub
        for (let q = 0; q < 22; q++) { const a = q / 22 * TAU, pt = (r, s) => { const w = lerp(.6, 1.25, r / 18), pitch = lerp(.9, .35, r / 18), b = a + s * w * Math.cos(pitch) / r + r * .012; return [Math.cos(b) * r, -3.2 + s * w * Math.sin(pitch) * side, Math.sin(b) * r]; }; for (const [r0, r1] of [[3.4, 8], [8, 13], [13, 17.9]]) { const A = pt(r0, -1), B = pt(r1, -1), D = pt(r1, 1), E = pt(r0, 1); P.quad('blade', [E, D, B, A], 1); P.quad('blade', [A, B, D, E], .7); } }
        P.arc('steel', 0, 3.6, 0, TAU, -5.4, -1.4, { ends: false, step: TAU / 20, tint: .7 }); P.arc('plate', 0, 2.5, 0, TAU, -1.4, -.5, { ends: false, step: TAU / 20 }); P.arc('dark', 0, 1.2, 0, TAU, -.5, 0, { ends: false, step: TAU / 12 }); for (let q = 0; q < 5; q++) P.at(0, 0, 0, q * TAU / 5 + .3, () => { block('steel', 0, -.9, 10.6, .7, 1.2, 16, .5, 1, .8); block('steel', 0, -10.8, 10.4, .7, 1.2, 16, .7, 1, .5); }); P.arc('steel', 10.4, 10.9, 0, TAU, -1, -.2, { ends: false, step: TAU / 40, under: true, tint: .8 }); P.arc('steel', 0, 4, 0, TAU, -11.4, -9.1, { ends: false, step: TAU / 20, under: true, tint: .5 });
      }); gun(along + (along > 0 ? 27 : -27), .8, f(REACH - 16), along > 0 ? -side * .6 : PI + side * .6, .75);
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
    await pause(); const hq = headquarters(W, M); hq.updateMatrixWorld(true); await pause();

    // ---- the three carriers
    const ships = [], poses = SHIPS.map((s, i) => { const g = new T.Group(); ships.push(g); g.name = 'Helicarrier'; g.position.set(...s.p); g.rotation.set(s.roll * RAD, s.yaw * RAD, s.pitch * RAD, 'YZX'); S.add(g); carrier({ lost: s.lost, scars: s.scars, seed: i + 1, near: !i }).into(g, M, 'Helicarrier'); g.updateMatrixWorld(true); return (x, y, z) => V(x, y, z).applyMatrix4(g.matrixWorld).toArray(); }); await pause();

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
    TK.near = null; const who = TK.stage?.(S, { ship: ships[0], hq, M }) || {}; TK.smoke?.(put, { ship: ships[0], hq }); await pause();
    air(S, puffs, S._sun ? S._sun.position.clone().sub(S._sun.target.position).normalize() : V(-.62, .66, .3).normalize(), few); await pause();

    // ---- what is in the air: lumps of the wall, plates of the hull, sparks
    const chunk = once('chunk', () => { const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .7 + noise(x * 3 + 9, y * 3 + 9, z * 3 + 9) * .7; p.setXYZ(i, x * k, y * k * .7, z * k * 1.2); } g.computeVertexNormals(); return K.shared(g); }), plate = once('plateBit', () => K.shared(new T.BoxGeometry(2, .12, 1.3))), Mx = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    const throwAt = (geo, mat, n, f, name) => { const o = new T.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { const { p, s: s0, c, q } = f(i), s = TK.near?.(p, name) ? s0.length ? [0, 0, 0] : 0 : s0; o.setMatrixAt(i, Mx.compose(V(...p), q || Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), s.length ? V(...s) : V(s * (.7 + R() * .9), s * (.35 + R() * .6), s * (.6 + R() * .7)))); o.setColorAt(i, C(c)); } o.name = name; o.castShadow = name !== 'Sparks'; o.receiveShadow = false; o.frustumCulled = false; o.userData.noContact = true; S.add(o); };
    const fly = (p, v, t) => [p[0] + v[0] * t, Math.max(.4, p[1] + v[1] * t - 4.9 * t * t), p[2] + v[2] * t], thrown = (w = 1) => { const t = Math.pow(R(), .7) * 3.7; return fly([hit[0] + rnd(6), hit[1] + rnd(18), hit[2] + rnd(30)], [(4 + R() * 24) * w, (R() - .3) * 22 * w, rnd(17) * w], t); };
    throwAt(chunk, std('#ffffff', .95), 900, () => ({ p: thrown(), s: .22 + Math.pow(R(), 6) * 3, c: ['#77736b', '#625e57', '#8a867d', '#4c4945'][R() * 4 | 0] }), 'Rubble'); throwAt(plate, std('#ffffff', .5, .5), 260, i => { const s = i % 3 ? a : b, p = i % 3 ? thrown(1.15) : s(rnd(130), -20 - R() * 90, rnd(60)); return { p, s: .3 + Math.pow(R(), 4) * 2.3, c: ['#4d5257', '#2c3034', '#666a6e'][R() * 3 | 0] }; }, 'Wreckage');
    const hot = std('#000000', 1, 0, { emissive: C('#ff9a3c'), emissiveIntensity: 7 }), up = V(1, 0, 0), trail = once('spark', () => K.shared(new T.BoxGeometry(1, 1, 1))); throwAt(trail, hot, 420, i => { const o = i % 5 ? [hit[0] + rnd(5), hit[1] + rnd(14), hit[2] + rnd(26)] : (i % 2 ? b(62, -4, -60) : a(-52, 3, 8)), v = V((i % 5 ? .8 : 0) + rnd(1), rnd(.9) + .25, rnd(1)).normalize().multiplyScalar(14 + R() * 26), t = .3 + R() * 1.5, d = V(v.x, v.y - 9.8 * t, v.z), l = d.length(); return { p: fly(o, v.toArray(), t), s: [l * .07, .16, .16], c: '#ffffff', q: new T.Quaternion().setFromUnitVectors(up, d.divideScalar(l)) }; }, 'Sparks');
    // the light the fire throws
    for (const [p, i, r] of [[[hit[0] + 12, hit[1] + 14, hit[2]], 1.6, 60], [a(-52, 9, 8), 1.2, 40]]) { const l = new T.PointLight('#ff8a3a', i, r, 1.4); l.position.set(...p); S.add(l); }

    K.dc.split(S); S.far = 14000; const tall = innerWidth < innerHeight * .8;
    S.cam = tall ? { p: [500, 285, 290], t: [86, 104, 46], fov: 62 } : { p: [372, 226, 214], t: [54, 98, 0], fov: 50 };
    S.camPlanned = true; S.swing = 0; S.still = 1; S.maxPolar = 1.62; S.orbit = { az: [-.75, .62], dist: [.42, 1.5], polar: [.7, 1.6] };
    if (TK.cam) { Object.assign(S, { cam: TK.cam, near: .25, maxPolar: 2.7, camFloor: 1, orbit: { dist: [.3, 2.2], polar: [.25, 2.7] } }); const was = S.cull; S.cull = cam => { was?.(cam); const f = S._fit; if (f && f.min !== 45) { f.min = 45; f.r = 0; } }; }   // close up: the sun's shadow drawn finely round the eye
    const mark = (t, p) => S.label(t, ...p); for (const [k, t] of [['steve', 'Steve Rogers'], ['winterSoldier', 'The Winter Soldier'], ['sam', 'Sam Wilson']]) if (who[k]) mark(t, [who[k].x, who[k].y + .55, who[k].z]); mark('The Triskelion', [O[0], TOP + 24, O[1]]); mark('Project Insight helicarrier', a(-60, 26, 0)); mark('Helicarrier', b(0, 40, 0)); mark('Helicarrier', c(0, 40, 0)); mark('Theodore Roosevelt Bridge', [250, 30, -46]);
    S.dc = W;
  }
  const TK = K.dc.triskelion = { Pile, noise, FRONT, RO, RI, window: WIN };
  SC.triskelion = { at: AT, r: 900, sky: 0, bare: true, away: true, building: 'Building the Triskelion', build };
  SC.triskelion.points = () => Object.entries({ bay: 'In the glass bay', glass: 'Under the glass', sam: 'Sam Wilson', window: 'At the window' }).map(([id, name]) => ({ id, name, stand: s => { K.dc.triskelion.spot = s; } }));
})();
