// 616 | hard shapes in piles: triangles gathered by surface, so that a whole ship or building costs one draw for each of its
// materials; with the noise and the painted surfaces that go with them. Load after lib.js.
//
//   const P = new PILE.Pile(); P.box('plate', x, y, z, w, h, d); P.arc(...); P.at(x, y, z, ry, () => { ... });   a frame for what is inside
//   P.into(parent, { plate: material, ... }, 'Name')   adds one mesh for each surface, and returns them
//   P.shade = q => 0 to 1                              darkens what follows, by where it lies (soot); P.fine = metres cuts it small enough to take it
//   PILE.noise(x, y, z), PILE.fbm(x, y, z, octaves)    value noise, 0 to 1
//   PILE.paint(w, h, metres, draw, srgb)               a tiling texture that covers so many metres        PILE.blots   stains for it
//   PILE.once(name, make)                              made the first time it is asked for, then kept
window.PILE = (() => {
  'use strict';
  const T = THREE, { rng, tex, cv } = K, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const cached = {}, once = (k, f) => cached[k] ??= f();

  // Value noise in three dimensions, 0 to 1.
  const noise = (() => { const R = rng(616), P = Float32Array.from({ length: 4096 }, () => R()), h = (x, y, z) => P[(x * 374761 + y * 668265 + z * 1274126 & 0x7fffffff) % 4093]; return (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const e = q => lerp(lerp(h(i, j, q), h(i + 1, j, q), u), lerp(h(i, j + 1, q), h(i + 1, j + 1, q), u), v); return lerp(e(k), e(k + 1), w); }; })();
  const fbm = (x, y, z = 0, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); t += a; a *= .5; x = x * 2.03 + 11; y = y * 2.03 + 7; z *= 2.03; } return s / t; };

  // ------------------------------------------------------------------ triangles gathered by surface, one mesh for each
  // Texture coordinates are metres. A tint (0 to 1.2) goes into the vertex colours.
  class Pile {
    constructor() { this.L = new Map(); this.M = new T.Matrix4(); this.shade = null; this.fine = 0; }
    b(m) { if (!this.L.has(m)) this.L.set(m, { p: [], n: [], u: [], c: [] }); return this.L.get(m); }
    at(x, y, z, ry, f, rx = 0, rz = 0) { const was = this.M; this.M = was.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); f(); this.M = was; }
    tri(m, P, U, tint = 1, N) {
      if (this.fine) {   // no side longer than this, so that the shade has somewhere to lie
        const l = [0, 1, 2].map(i => Math.hypot(...P[i].map((v, k) => v - P[(i + 1) % 3][k]))), i = l.indexOf(Math.max(...l));
        if (l[i] > this.fine) { const j = (i + 1) % 3, k = (i + 2) % 3, mid = L => L[i].map((v, q) => (v + L[j][q]) / 2), t = (L, a, b, c) => [L[a], b < 0 ? mid(L) : L[b], c < 0 ? mid(L) : L[c]]; this.tri(m, t(P, i, -1, k), t(U, i, -1, k), tint, N && t(N, i, -1, k)); this.tri(m, [mid(P), P[j], P[k]], [mid(U), U[j], U[k]], tint, N && [mid(N), N[j], N[k]]); return; }
      }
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

  return { Pile, noise, fbm, paint, blots, once, V, lerp, clamp, sm };
})();
