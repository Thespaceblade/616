// 616 — London: the shared set. Real ground, water, streets and buildings from open data (data/london, made by
// tools/london) for a few hundred metres round each place, and the landmarks they need, modelled here once. Places only: nothing of any film.
//   LONDON.site(S, name, o)  -> a kit: the site's data, its solids and the builders below
//   LONDON.towerBridge(k)  LONDON.navalCollege(k)  LONDON.cuttySark(k)  LONDON.belfast(k)  LONDON.camdenLock(k)
// Metres, +x east, +z south, y = 0 at the site's own ground level. Every site is a set of its own about its own origin
// (tools/london/sites.py); past its edge stands a plain backdrop of shores, rows and tower shapes (backdrop).
window.LONDON = (() => {
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, ceil, round, sqrt } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
  const small = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v));
  const pts = f => { const p = []; for (let i = 0; i < f.length; i += 2) p.push([f[i] / 10, f[i + 1] / 10]); return p; };
  const area = r => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const clean = r => { const o = r.filter((p, i) => { const q = r[(i + 1) % r.length]; return hypot(p[0] - q[0], p[1] - q[1]) > .08; }); return o; };
  // Rings run so that the outside is on the right of each edge as it goes: normal (dz, -dx).
  const wind = (r, hole) => { r = clean(r); return (area(r) > 0) !== !!hole ? r : r.slice().reverse(); };
  const store = {};
  const fetchData = n => store[n] || (store[n] = fetch(`data/london/${n}.json${window.V616 && V616.d ? '?v=' + V616.d : ''}`).then(r => { if (!r.ok) throw new Error('data/london/' + n + ' ' + r.status); return r.json(); }).catch(e => { delete store[n]; throw e; }));

  // ---------------------------------------------------------------- solids
  // Everything made here goes into a few of these: triangles with a colour each, one draw a material.
  class Solid {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = new T.Matrix4(); this.st = []; this.k = [1, 1, 1]; }
    tint(h, v = 1) { const c = new T.Color(h); this.k = [c.r * v, c.g * v, c.b * v]; return this; }
    at(x, y, z, ry, f, s = 1) { const o = this.m; this.m = o.clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry || 0), typeof s === 'number' ? V(s, s, s) : V(...s))); f(this); this.m = o; return this; }
    v(a, n, u) { this.p.push(a.x, a.y, a.z); this.n.push(n.x, n.y, n.z); this.u.push(u[0], u[1]); this.c.push(...this.k); }
    // without uv of its own a face is mapped in metres: along the wall and up it, or flat for floors and roofs
    tri(a, b, c, ua, ub, uc, na, nb, nc) {
      const M = this.m, A = V(...a).applyMatrix4(M), B = V(...b).applyMatrix4(M), C = V(...c).applyMatrix4(M), n = B.clone().sub(A).cross(C.clone().sub(A)); if (n.lengthSq() < 1e-12) return; n.normalize();
      const f = na && (q => V(...q).transformDirection(M)), up = abs(n.y) > .8, hx = up ? 1 : n.z / (hypot(n.x, n.z) || 1), hz = up ? 0 : -n.x / (hypot(n.x, n.z) || 1);
      const m = q => up ? [q.x, q.z] : [q.x * hx + q.z * hz, q.y];
      this.v(A, f ? f(na) : n, ua || m(A)); this.v(B, f ? f(nb) : n, ub || m(B)); this.v(C, f ? f(nc) : n, uc || m(C));
    }
    quad(a, b, c, d, u) { this.tri(a, b, c, u && u[0], u && u[1], u && u[2]); this.tri(a, c, d, u && u[0], u && u[2], u && u[3]); }
    // from (x0, y0, z0) to (x1, y1, z1); open: which faces to leave out ('b' the bottom, 't' the top)
    box(x0, y0, z0, x1, y1, z1, open = 'b') {
      const a = [x0, y0, z1], b = [x1, y0, z1], c = [x1, y0, z0], d = [x0, y0, z0], e = [x0, y1, z1], f = [x1, y1, z1], g = [x1, y1, z0], h = [x0, y1, z0];
      this.quad(a, b, f, e); this.quad(b, c, g, f); this.quad(c, d, h, g); this.quad(d, a, e, h); if (!open.includes('t')) this.quad(e, f, g, h); if (!open.includes('b')) this.quad(d, c, b, a);
    }
    bar(a, b, w, h = w) {                       // a straight member between two points
      const A = V(...a), d = V(...b).sub(A), l = d.length(); if (l < .01) return; d.normalize();
      const s = abs(d.y) > .95 ? V(1, 0, 0) : V(-d.z, 0, d.x).normalize(), t = s.clone().cross(d).normalize(); if (t.y < 0) t.negate();
      const P = (k, i, j) => { const q = A.clone().addScaledVector(d, k * l).addScaledVector(s, i * w / 2).addScaledVector(t, j * h / 2); return [q.x, q.y, q.z]; };
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], flip = s.clone().cross(t).dot(d) < 0;
      for (let i = 0; i < 4; i++) { const [p, q] = [c[i], c[(i + 1) % 4]]; flip ? this.quad(P(1, ...p), P(1, ...q), P(0, ...q), P(0, ...p)) : this.quad(P(0, ...p), P(0, ...q), P(1, ...q), P(1, ...p)); }
    }
    // a ring (as from wind) raised from y0 to y1, with a lid
    prism(r, y0, y1, o = {}) {
      const g = o.grow || 0, R = g ? inset(r, -g) || r : r;
      R.forEach((a, i) => { const b = R[(i + 1) % R.length]; this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]); });
      if (!o.open) this.flat(R, y1, o.holes); if (o.floor) this.flat(R, y0, o.holes, true);
    }
    flat(r, y, holes = [], down) {
      const s = r.map(p => new T.Vector2(p[0], p[1])), h = holes.map(q => q.map(p => new T.Vector2(p[0], p[1]))), all = s.concat(...h);
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(s, h)) { const p = [a, b, c].map(i => [all[i].x, y, all[i].y]), w = (all[b].x - all[a].x) * (all[c].y - all[a].y) - (all[c].x - all[a].x) * (all[b].y - all[a].y) > 0; (w === !down) ? this.tri(p[0], p[2], p[1]) : this.tri(...p); }
    }
    // turned about the vertical through (x, z): profile [radius, y] from the bottom up
    turn(x, z, prof, seg = 12, o = {}) {
      const a0 = o.a0 || 0, sm = o.smooth !== false;
      for (let i = 0; i + 1 < prof.length; i++) {
        const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = -(r1 - r0) / l;
        for (let j = 0; j < seg; j++) {
          const a = a0 + j / seg * 2 * PI, b = a0 + (j + 1) / seg * 2 * PI, P = (r, t, y) => [x + cos(t) * r, y, z - sin(t) * r], N = t => [cos(t) * nr, ny, -sin(t) * nr], n = sm ? [N(a), N(b)] : [];
          if (r0 > .001) this.tri(P(r0, a, y0), P(r0, b, y0), P(r1, b, y1), 0, 0, 0, n[0], n[1], n[1]);
          if (r1 > .001) this.tri(P(r0, a, y0), P(r1, b, y1), P(r1, a, y1), 0, 0, 0, n[0], n[1], n[0]);
        }
      }
    }
    mesh(mat, o = {}) {
      if (!this.p.length) return null; const g = new T.BufferGeometry(), F = (a, n) => new T.BufferAttribute(new Float32Array(a), n);
      g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('color', F(this.c, 3)); g.computeBoundingSphere();
      const m = new T.Mesh(g, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; m.name = o.name || ''; return m;
    }
  }
  // A ring moved in by d, or null when it would fold over itself.
  function inset(r, d) {
    const n = r.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n], l0 = hypot(b[0] - a[0], b[1] - a[1]), l1 = hypot(c[0] - b[0], c[1] - b[1]);
      const n0 = [-(b[1] - a[1]) / l0, (b[0] - a[0]) / l0], n1 = [-(c[1] - b[1]) / l1, (c[0] - b[0]) / l1], k = 1 + n0[0] * n1[0] + n0[1] * n1[1]; if (k < .25) return null;
      out.push([b[0] + (n0[0] + n1[0]) / k * d, b[1] + (n0[1] + n1[1]) / k * d]);
    }
    if (d > 0) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((out[j][0] - out[i][0]) * (r[j][0] - r[i][0]) + (out[j][1] - out[i][1]) * (r[j][1] - r[i][1]) <= 0) return null; }
    return out;
  }
  // the part of a ring where nx x + nz z <= d
  function clip(r, nx, nz, d) {
    const o = [], f = p => nx * p[0] + nz * p[1] - d;
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], u = f(a), v = f(b); if (u <= 0) o.push(a); if (u * v < 0) { const k = u / (u - v); o.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]); } }); return clean(o);
  }
  // the smallest box round a ring, turned to its longest side: middle, half length, half width, direction of the length
  function rect(r) {
    let best = null;
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) return; const c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const p of r) { const u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); }
      const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { A, x: u * c - v * s, z: u * s + v * c, l: (u1 - u0) / 2, w: (v1 - v0) / 2, c, s }; } });
    if (best && best.w > best.l) { [best.l, best.w] = [best.w, best.l]; [best.c, best.s] = [-best.s, best.c]; } return best;
  }

  // ---------------------------------------------------------------- surfaces
  const skins = {};
  function skin(name) {                         // small tiles, drawn once: grey, multiplied by the colour of each face
    if (skins[name]) return skins[name];
    const N = small() ? 256 : 512, R = K.rng(name.length * 71 + 5), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, N, N);
    const tone = (x, y, w, h, a) => { const v = R() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * R()})`; g.fillRect(x, y, w, h); };
    if (name === 'ashlar') { g.fillStyle = '#ececec'; g.fillRect(0, 0, N, N); const q = N / 8; for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const x = (i + j % 2 / 2) * N / 4; tone(x, j * q, N / 4, q, .07); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, j * q, N / 256, q); g.fillRect(x, j * q, N / 4, N / 256); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, j * q + N / 256, N / 4, N / 256); } }
    if (name === 'brick') { const h = N / 32, w = N / 10; for (let j = 0; j < 32; j++) for (let i = -1; i < 10; i++) { const x = (i + j % 2 / 2) * w; tone(x, j * h, w, h, .19); g.fillStyle = 'rgba(235,228,212,.34)'; g.fillRect(x, j * h, max(1, N / 340), h); g.fillRect(x, j * h, w, max(1, N / 300)); } }
    if (name === 'slate') { const h = N / 16, w = N / 12; for (let j = 0; j < 16; j++) for (let i = -1; i < 12; i++) { const x = (i + j % 2 / 2) * w; tone(x, j * h, w, h, .24); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, j * h, 1, h); g.fillRect(x, j * h, w, 1.5); } }
    if (name === 'noise') for (let i = 0; i < 2600; i++) { const s = 1 + R() * R() * N / 14; const v = R() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${.03 + .05 * R()})`; for (const dx of [0, N]) for (const dy of [0, N]) { g.beginPath(); g.ellipse((R.x = (i * 97.3) % N) - dx + s, (i * 57.7 + i * i * .13) % N - dy + s, s, s * .7, i, 0, 7); g.fill(); } }
    if (name === 'sash') {                      // one window, six panes over six: white bars, dark panes
      g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, N, N); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const G = g.createLinearGradient(0, j * N / 4, N, (j + 1) * N / 4); G.addColorStop(0, '#46525c'); G.addColorStop(1, '#161b21'); g.fillStyle = G; g.fillRect(N * (.05 + i * .303), N * (.035 + j * .237) + (j > 1 ? N * .008 : 0), N * .285, N * .218); }
    }
    if (name === 'flags') for (let j = 0; j < 5; j++) { const h = N / 5; for (let x = -R() * N * .3, q = 0; x < N; x += q) { q = N * (.16 + .2 * R()); for (const d of [0, x < 0 ? N : 0]) { tone(x + d, j * h, q, h, .16); g.fillStyle = 'rgba(30,26,20,.5)'; g.fillRect(x + d, j * h, N / 170, h); } } g.fillStyle = 'rgba(30,26,20,.5)'; g.fillRect(0, j * h, N, N / 170); }      // York stone in courses
    if (name === 'setts') { g.fillStyle = '#8d8a86'; g.fillRect(0, 0, N, N); const w = N / 8, h = N / 14; for (let j = 0; j < 14; j++) for (let i = -1; i < 8; i++) { const v = 176 + 62 * R() | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse((i + .5 + j % 2 / 2) * w, (j + .5) * h, w * .46, h * .43, 0, 0, 7); g.fill(); g.fillRect((i + .1 + j % 2 / 2) * w, (j + .13) * h, w * .8, h * .74); } }
    if (name === 'wood') { for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(0,0,0,${.03 + .09 * R()})`; g.fillRect(R() * N, 0, 1 + R() * 3, N); } for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(i * N / 5, 0, N / 110, N); } }
    if (name === 'lace') {                      // a panel of pierced ironwork: rails, a row of quatrefoils, pointed lights below
      g.clearRect(0, 0, N, N); g.strokeStyle = g.fillStyle = '#fff'; g.fillRect(0, 0, N, N * .09); g.fillRect(0, N * .92, N, N * .08); g.fillRect(0, N * .4, N, N * .06); g.lineWidth = N * .036;
      for (let i = 0; i < 4; i++) { const w = N / 4, x = (i + .5) * w; g.fillRect(i * w - N * .02, 0, N * .04, N); g.beginPath(); g.arc(x, N * .245, w * .43, 0, 7); g.stroke(); for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(x + cos(q * PI / 2) * w * .19, N * .245 + sin(q * PI / 2) * w * .19, w * .19, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - w * .4, N); g.lineTo(x - w * .4, N * .62); g.quadraticCurveTo(x - w * .34, N * .5, x, N * .47); g.quadraticCurveTo(x + w * .34, N * .5, x + w * .4, N * .62); g.lineTo(x + w * .4, N); g.moveTo(x, N * .5); g.lineTo(x, N); g.stroke(); } }
    const t = K.tex(c, true); t.anisotropy = 8; return skins[name] = t;
  }
  const NOISE = `uniform sampler2D uN; varying vec3 vGW;`;
  const worldly = s => { s.vertexShader = 'varying vec3 vGW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.)).xyz;'); };

  // ---------------------------------------------------------------- a site
  async function site(S, name, o = {}) {
    const D = await fetchData(name);
    const g = D.g, raw = atob(g.h), h = new Int16Array(raw.length / 2); for (let i = 0; i < h.length; i++) { const v = raw.charCodeAt(2 * i) | raw.charCodeAt(2 * i + 1) << 8; h[i] = v > 32767 ? v - 65536 : v; }
    const wy = D.water, low = name === 'camden' ? -1e9 : wy + .7;
    const cell = (i, j) => max(low, h[clamp(j, 0, g.nz - 1) * g.nx + clamp(i, 0, g.nx - 1)] / 10);
    const H = (x, z) => { const u = (x - g.x0) / g.cell, v = (z - g.z0) / g.cell, i = floor(u), j = floor(v), a = u - i, b = v - j; return a + b < 1 ? cell(i, j) + (cell(i + 1, j) - cell(i, j)) * a + (cell(i, j + 1) - cell(i, j)) * b : cell(i + 1, j + 1) + (cell(i, j + 1) - cell(i + 1, j + 1)) * (1 - a) + (cell(i + 1, j) - cell(i + 1, j + 1)) * (1 - b); };
    const wet = D.wet.map(([l, tidal, r, ...hs]) => { const p = pts(r), xs = p.map(q => q[0]), zs = p.map(q => q[1]); return { y: l / 10, tidal, r: p, holes: hs.map(pts), b: [min(...xs), min(...zs), max(...xs), max(...zs)] }; });
    const water = (x, z) => wet.find(w => x > w.b[0] && x < w.b[2] && z > w.b[1] && z < w.b[3] && inside(w.r, x, z) && !w.holes.some(q => inside(q, x, z)));
    // the ground beside a canal stands a little over its water: 3 m data cannot see a lock's narrow island
    for (const w of wet) if (!w.tidal && name === 'camden') for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const x = g.x0 + i * g.cell, z = g.z0 + j * g.cell; if (x < w.b[0] - 6 || x > w.b[2] + 6 || z < w.b[1] - 6 || z > w.b[3] + 6 || !inside(w.r, x, z) && near([...w.r, w.r[0]], x, z) > 5.5) continue; const q = j * g.nx + i; h[q] = max(h[q], round((w.y + .42) * 10)); }
    const k = { S, D, name, o, H, wet, water, R: K.rng(name.length * 911 + 7), night: !!o.night, year: o.year || 2024, at: o.at || [0, 0], sum: {},
      stone: new Solid(), brick: new Solid(), paint: new Solid(), roof: new Solid(), glass: new Solid(), sash: new Solid(), glow: new Solid(), plain: new Solid(), wood: new Solid(), lace: new Solid(), clear: new Solid(), flag: new Solid(), tar: new Solid() };
    k.B = D.b.map(([y, e, r, kind, lev, yr, ring, ...hs], i) => ({ i, y: y / 10, e: e / 10, r: r / 10, kind, lev, yr, ring: wind(pts(ring)), holes: hs.map(q => wind(pts(q), true)) }));
    k.mark = n => (D.mark[n] || []).map(i => k.B[i]);
    // the top of whatever stands at a point, for S.solid: it keeps the orbiting camera out of the ground, the water and the houses
    const boxes = k.B.map(b => { const X = b.ring.map(p => p[0]), Z = b.ring.map(p => p[1]); return [min(...X) - 1, min(...Z) - 1, max(...X) + 1, max(...Z) + 1, b]; });
    k.blocked = (x, y, z) => { if (k.onBridge) { const [u, v] = k.onBridge(x, z); return abs(abs(u) - 41.2) < 6 && abs(v) < 10 && y > TB.road + 8 && y < 62; } for (const w of k.walks || []) { const a = x - w.x, b = z - w.z, u = a * cos(w.ry) - b * sin(w.ry), v = a * sin(w.ry) + b * cos(w.ry); if (u > w.u0 && u < w.u1 && abs(v) < w.d) return y > w.y + 5.6 && y < w.y + 10; } return false; };
    k.solid = (x, z) => { const w = water(x, z), g = max(H(x, z), w ? w.y : -1e3) + .7; if (k.onBridge) { const [u, v] = k.onBridge(x, z); if (abs(v) < 32 && abs(u) < 150) return abs(abs(u) - 41.2) < 7 && abs(v) < 11.5 && abs(v) > 3.6 ? 66 : abs(v) < 10.5 ? 9.3 : g; } for (const w of k.walks || []) { const a = x - w.x, b = z - w.z, u = a * cos(w.ry) - b * sin(w.ry), v = a * sin(w.ry) + b * cos(w.ry); if (u > w.u0 && u < w.u1 && abs(v) < w.d) return w.y + .6; } for (const [a, b, c, d, q] of boxes) if (x > a && x < c && z > b && z < d && inside(q.ring, x, z)) return max(g, q.y + max(q.e, q.r) + 1.5); return g; };
    k.finish = () => finish(k); return k;
  }
  // Weather on stone and brick: broad streaks down the walls, a little dirt low down.
  function aged(m, amount = .6) {
    m.onBeforeCompile = sh => { worldly(sh); sh.uniforms.uN = { value: skin('noise') }; sh.fragmentShader = NOISE + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 gN = cross(dFdx(vGW), dFdy(vGW)); bool lie = abs(gN.y) > .75 * length(gN); vec2 q = lie ? vGW.xz : vec2(vGW.x + vGW.z, vGW.y); float a = texture2D(uN, lie ? q * .11 : vec2(vGW.x + vGW.z * .8, vGW.y * .1) * .17).r, b = texture2D(uN, lie ? q * .05 : vec2(vGW.x - vGW.z, vGW.y) * .045).r, c = texture2D(uN, q * 1.3).r; diffuseColor.rgb *= mix(1., a * b * c / .262, ${amount.toFixed(2)}); }`); };
    m.customProgramCacheKey = () => 'london-aged' + amount; return m;
  }
  // one panel of ironwork after another between two points (x, y at the foot, z), h high, each about w long
  function lace(k, a, b, h, w = .95) { const n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / w)); k.lace.quad(a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]], [[0, 0], [n, 0], [n, 1], [0, 1]]); }
  // no two windows hang quite true: each leans by a hair of its own, so a row of them does not mirror one and the same bit of sky
  function hung(g) { const p = g.attributes.position, n = g.attributes.normal, r = s => { const f = Math.sin(s * 12.9898) * 43758.5453; return f - floor(f) - .5; }; for (let i = 0; i < p.count; i++) { const j = i - i % 6, s = p.getX(j) * 1.7 + p.getY(j) * 3.1 + p.getZ(j) * 2.3, x = n.getX(i) + r(s) * .09, y = n.getY(i) + r(s + 5) * .12, z = n.getZ(i) + r(s + 9) * .09, l = hypot(x, y, z); n.setXYZ(i, x / l, y / l, z / l); } }
  function finish(k) {
    // each a finish of surfaces.js by name, with London's own numbers and its own drawn tiles (bare: the weather is put on here, by aged)
    const S = k.S, std = (as, map, rough, metal, rep, x = {}, bump) => { let m = null; if (map) { m = skin(map); if (rep !== 1) { m = m.clone(); m.needsUpdate = true; m.repeat.set(1 / rep[0], 1 / rep[1]); } } return K.surface(as, { bare: true, map: m, vertexColors: true, roughness: rough, metalness: metal, ...(as === 'glass' ? { envMapIntensity: 1 } : {}), ...(bump && !small() ? { bumpMap: m, bumpScale: bump } : {}), ...x }); };
    const put = (s, m, name, o) => { const q = s.mesh(m, { name, ...o }); if (q) { q.userData.keep = true; if (o && o.hung) hung(q.geometry); S.add(q); } };
    put(k.stone, aged(std('stone', 'ashlar', .86, 0, [4.4, 3.6], {}, .02), .38), 'Stone'); put(k.plain, aged(std('stone', null, .84, 0, 1, { color: '#ebe8e2' }), .36), 'Dressed stone'); put(k.brick, aged(std('stone', 'brick', .92, 0, [2.25, 2.4], {}, .012)), 'Brick'); put(k.roof, std('stone', 'slate', .8, 0, [3.6, 3.2], {}, .014), 'Roofs');
    put(k.wood, std('timber', 'wood', .78, 0, [1.3, 1.3], {}, .008), 'Timber'); put(k.lace, std('iron', 'lace', .5, .15, 1, { alphaTest: .4, side: T.DoubleSide }), 'Ironwork');
    put(k.paint, std('paint', null, .55, .1), 'Painted'); put(k.sash, std('enamel', 'sash', .25, .1, 1, k.night ? { emissiveMap: skin('sash'), emissive: '#3a2a16' } : {}), 'Sashes', { cast: false, hung: 1 });
    put(k.glass, std('glass', null, .12, .55), 'Glass'); if (k.glow.p.length) put(k.glow, K.mat.basic({ vertexColors: true }), 'Lights', { cast: false });
    if (k.flag.p.length) put(k.flag, std('stone', 'flags', .9, 0, [3.2, 3.2], {}, .012), 'Paving'); if (k.tar.p.length) put(k.tar, std('matte', 'noise', .82, 0, [1.05, 1.05]), 'Road');
    if (k.clear.p.length) put(k.clear, std('glass', null, .06, .2, 1, { transparent: true, opacity: .2, depthWrite: false }), 'Clear glass', { cast: false });
  }

  // ---------------------------------------------------------------- ground and water
  function line(g, P, w, col, dash) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); P.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x, z)); g.stroke(); }
  function fill(g, rs, col) { g.fillStyle = col; g.beginPath(); for (const r of rs) { r.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x, z)); g.closePath(); } g.fill('evenodd'); }
  function ground(k) {
    const { S, D, H } = k, [x0, z0, x1, z1] = D.win, W = small() ? 2048 : 4096, s = W / max(x1 - x0, z1 - z0), c = document.createElement('canvas'); c.width = round((x1 - x0) * s); c.height = round((z1 - z0) * s);
    const g = c.getContext('2d'), P = k.o.paint || {}; g.scale(s, s); g.translate(-x0, -z0); g.lineCap = g.lineJoin = 'round';
    const mc = document.createElement('canvas'), ms = min(1, 2048 / W); mc.width = round(c.width * ms); mc.height = round(c.height * ms); const M = mc.getContext('2d'); M.scale(s * ms, s * ms); M.translate(-x0, -z0); M.lineCap = M.lineJoin = 'round';
    const FLAG = '#ff0000', SETT = '#00ff00', GRIT = '#0000ff', NONE = '#000', KERB = '#8b877d';
    g.fillStyle = P.base || '#6b6963'; g.fillRect(x0, z0, x1 - x0, z1 - z0); M.fillStyle = P.bed === 'setts' ? SETT : P.bed === 'gravel' ? GRIT : FLAG; M.fillRect(x0, z0, x1 - x0, z1 - z0);
    for (const r of D.lawn) { const q = pts(r); fill(g, [q], P.lawn || '#465530'); line(g, [...q, q[0]], .3, KERB); fill(M, [q], NONE); } for (const r of D.wood) { fill(g, [pts(r)], '#39452a'); fill(M, [pts(r)], NONE); } for (const r of D.sand) fill(g, [pts(r)], '#6b6350');
    for (const [kind, r] of D.pave) fill(g, [pts(r)], /grass/.test(kind) ? '#4b582f' : /gravel/.test(kind) ? '#857a62' : /asphalt/.test(kind) ? '#4a4a4a' : P.pave || '#7c776c');
    for (const [kind, r] of D.pave) fill(M, [pts(r)], /grass|asphalt/.test(kind) ? NONE : /gravel/.test(kind) ? GRIT : /sett|cobble/.test(kind) ? SETT : FLAG);
    const roads = D.road.filter(r => r[2] === 0);
    for (const [kind, w, , l] of roads) if (kind !== 'service' && kind !== 'pedestrian') { line(g, pts(l), w / 10 + 5, P.walk || '#747067'); line(M, pts(l), w / 10 + 5, FLAG); line(g, pts(l), w / 10 + .5, KERB); }
    for (const [kind, w, , l] of D.path.filter(r => r[2] === 0)) { line(g, pts(l), w / 10, kind === 'tow' ? '#6a6558' : P.path || '#7d7667'); line(M, pts(l), w / 10, kind === 'tow' ? SETT : P.pathBed === 'gravel' ? GRIT : FLAG); }
    for (const [kind, w, , l] of roads) line(g, pts(l), w / 10, kind === 'pedestrian' ? P.walk || '#747067' : kind === 'service' ? '#4b4b4b' : P.road || '#3b3c3f');
    for (const [kind, w, , l] of roads) line(M, pts(l), w / 10, kind === 'pedestrian' ? FLAG : P.lanes === 'setts' && kind === 'service' ? SETT : NONE);
    for (const [kind, w, , l] of roads) if (w >= 90 && kind !== 'pedestrian') line(g, pts(l), .22, '#d8d6cc', [2.2, 4]);
    for (const [lay, l] of D.rail) if (!lay) { line(g, pts(l), 3.6, '#6f675d'); line(g, pts(l), .2, '#a9a6a0'); }
    // the damp and shade that gather at the foot of a wall
    g.lineCap = 'butt'; for (const b of k.B) { g.globalAlpha = .22; line(g, b.ring.concat([b.ring[0]]), 1.6, '#2b2822'); g.globalAlpha = 1; }
    if (k.o.draw) k.o.draw(g, M);
    g.globalCompositeOperation = 'destination-out'; for (const w of k.wet) fill(g, [w.r, ...w.holes], '#000'); g.globalCompositeOperation = 'source-over';
    const G = D.g, geo = new T.BufferGeometry(), pos = [], uv = [], idx = [];
    for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const x = min(x1, G.x0 + i * G.cell), z = min(z1, G.z0 + j * G.cell); pos.push(x, H(G.x0 + i * G.cell, G.z0 + j * G.cell), z); uv.push((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0)); if (i && j) { const a = j * G.nx + i; idx.push(a - G.nx - 1, a - 1, a - G.nx, a - G.nx, a - 1, a); } }
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const t = K.tex(c, true); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 16;
    const mt = K.tex(mc, false); mt.wrapS = mt.wrapT = T.ClampToEdgeWrapping; const m = K.mat({ map: t, roughness: .95, alphaTest: .5 }); let pools = null; const turf = LONDON.turf();
    if (k.night && k.pools) { const q = document.createElement('canvas'), n = 1024; q.width = q.height = n; const e = q.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, n, n); e.globalCompositeOperation = 'lighter'; e.scale(n / (x1 - x0), n / (z1 - z0)); e.translate(-x0, -z0); for (const [x, z, r, col] of k.pools) { const a = e.createRadialGradient(x, z, 0, x, z, r); a.addColorStop(0, col); a.addColorStop(.35, col + '66'); a.addColorStop(1, col + '00'); e.fillStyle = a; e.fillRect(x - r, z - r, 2 * r, 2 * r); } pools = K.tex(q, true); m.emissive = new T.Color('#ffffff'); }
    m.onBeforeCompile = sh => { worldly(sh); sh.uniforms.uN = { value: skin('noise') }; sh.uniforms.uM = { value: mt }; sh.uniforms.uF = { value: skin('flags') }; sh.uniforms.uC = { value: skin('setts') }; sh.uniforms.uTf = { value: turf.t }; if (pools) sh.uniforms.uP = { value: pools };
      sh.fragmentShader = NOISE + ' uniform sampler2D uM, uF, uC, uTf;' + (pools ? ' uniform sampler2D uP;' : '') + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float a = texture2D(uN, vGW.xz * .31).r, b = texture2D(uN, vGW.xz * .023).r, green = smoothstep(.0, .03, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)); diffuseColor.rgb *= mix(1., (.35 + a) * (.42 + .9 * b), .75 - .45 * green);
          vec3 mk = smoothstep(.36, .64, texture2D(uM, vUv).rgb); float f = texture2D(uF, vGW.xz / 3.2).r / .6, q = texture2D(uC, vGW.xz / 1.7).r / .55, e = texture2D(uN, vGW.xz * 1.9).r / .64, h = texture2D(uN, vGW.zx * vec2(4.3, 3.1)).r / .64;
          diffuseColor.rgb *= mix(1., f, mk.r * .85) * mix(1., q, mk.g) * mix(1., e * h * h, mk.b * .7);
          // the lawn: drawn blades, laid twice at odds so the repeat does not show, paler and darker by the mower's width
          vec2 tp = vGW.xz, tq = vec2(tp.x * .82 - tp.y * .57, tp.x * .57 + tp.y * .82); float tk = smoothstep(.5, .74, texture2D(uN, tp * .13).r);
          vec3 tf = mix(texture2D(uTf, tp / 1.7).rgb, texture2D(uTf, tq / 2.3).rgb, tk) / vec3(${turf.mean.map(v => v.toFixed(4)).join()}); float mow = dot(tp, vec2(${(P.mow || [.7, .7, 2.4]).slice(0, 2).join()})) / ${(P.mow || [0, 0, 2.4])[2].toFixed(2)}; mow = smoothstep(-.35, .35, sin(mow * 3.14159));
          diffuseColor.rgb *= mix(vec3(1.), tf * mix(.9, 1.1, mow), green); }`)
        .replace('#include <emissivemap_fragment>', pools ? 'totalEmissiveRadiance = diffuseColor.rgb * texture2D(uP, vUv).rgb * 3.2;' : ''); };
    m.customProgramCacheKey = () => 'london-ground' + (pools ? 'n' : '') + (P.mow || '');
    const mesh = new T.Mesh(geo, m); mesh.receiveShadow = true; mesh.name = 'Ground'; mesh.userData.keep = true; S.add(mesh);
  }
  // Water is the engine's (core/water.js): the tideway its harbour in London's colour, the canal its still kind, one sheet for each
  // level the locks hold it at. Where a view asks for it (LONDON.mirror, not on phones) both are K.water.soft, which was grown here.
  const ripples = () => K.water.normals();
  function river(k) {
    const { S, D } = k, col = k.night ? '#0c1210' : '#2f3329';
    const soft = o => LONDON.mirror ? LONDON.mirror(k, o) : null, named = (m, name, sf) => { m.name = name + (sf ? ' mirror' : ''); m.userData.keep = true; return m; };
    if (k.name !== 'camden') { const sf = soft({ col: '#3f4236', f: ['.045', '.19', '.011'], a: ['.42', '.24', '.2'], blur: '.13', reach: '45.', res: .5 }); named(K.water(S, { w: 9000, d: 9000, rep: 420, col, y: D.water, rough: .3, scale: [.5, .42], soft: sf }), 'Thames', sf); }
    const flat = k.wet.filter(w => !w.tidal); if (!flat.length) return;
    let first = null; for (const y of new Set(flat.map(w => w.y))) { const s = new Solid(); for (const w of flat) if (w.y === y) s.flat(wind(w.r), y, w.holes.map(q => wind(q, true)));
      const sf = soft({ col: k.night ? '#0a100e' : '#28302a', f: ['.1', '.34', '.027'], a: ['.045', '.022', '.03'], blur: '.022', reach: '14.', res: .5, far: 45 });
      const m = named(K.water(S, { kind: 'canal', geometry: s.mesh(null).geometry, lying: true, y, rep: .11, scale: [.34, .34], drift: [.008, .004], col: k.night ? '#1d2a27' : '#28302a', rough: k.night ? .16 : .1, sky: k.night ? 1.5 : 1, soft: sf, material: !sf && first ? first.material : null }), 'Still water', sf); first = first || m; }
  }
  // Embankments: a wall down into the water along every shore, with a coping and (by the tide) a parapet.
  function banks(k, o = {}) {
    const { D, H, wet, water, stone, brick, paint } = k, [x0, z0, x1, z1] = D.win, edge = p => p[0] < x0 + 1 || p[0] > x1 - 1 || p[1] < z0 + 1 || p[1] > z1 - 1;
    const no = o.skip || (() => false);
    for (const w of wet) for (const r of [wind(w.r), ...w.holes.map(q => wind(q, true))]) for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = hypot(b[0] - a[0], b[1] - a[1]); if (edge(a) && edge(b) || L < .15) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ox = (b[1] - a[1]) / L, oz = -(b[0] - a[0]) / L; if (no(mx, mz)) continue;
      const other = water(mx + ox * .5, mz + oz * .5); if (other) { if (other.y > w.y + .4) { paint.tint('#2a2723'); paint.at(mx, 0, mz, -atan2(b[1] - a[1], b[0] - a[0]), s => s.box(-L / 2, w.y - 2, -.2, L / 2, other.y + .04, .2)); } continue; }
      const n = max(1, ceil(L / 10)), s = w.tidal ? stone : brick;
      for (let j = 0; j < n; j++) {
        const p = [lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)], q = [lerp(a[0], b[0], (j + 1) / n), lerp(a[1], b[1], (j + 1) / n)], y = max(w.y + .35, (H(p[0] + ox * 2, p[1] + oz * 2) + H(q[0] + ox * 2, q[1] + oz * 2)) / 2 + .12), top = y, m = w.y + (w.tidal ? 1.3 : .25);
        const W = (sol, c, y0, y1, d) => { sol.tint(c); const e = (v, y) => [v[0] - ox * d, y, v[1] - oz * d]; sol.quad(e(p, y0), e(q, y0), e(q, y1), e(p, y1)); };
        W(s, w.tidal ? '#4c4f3c' : '#3f4034', w.y - 3, min(m, top), 0); if (top > m) W(s, w.tidal ? '#8b867a' : '#75604a', m, top, 0);
        const e = (v, y, d) => [v[0] - ox * d, y, v[1] - oz * d], C = k.plain, hc = w.tidal ? .22 : .16, back = w.tidal ? -.75 : -.42, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
        for (let c = 0, m = max(1, round(L / n / 1.25)); c < m; c++) { const g = c === 0 && j === 0 ? -.1 : .008, h = c === m - 1 && j === n - 1 ? -.1 : .008, l = L / n, P0 = c / m * l + g, P1 = (c + 1) / m * l - h, u = [p[0] + tx * P0, p[1] + tz * P0], v = [p[0] + tx * P1, p[1] + tz * P1]; C.tint('#9d978a', .93 + .14 * ((c * 37 + i * 13 + j * 7) % 10) / 10); C.quad(e(u, top - .02, .1), e(v, top - .02, .1), e(v, top + hc, .1), e(u, top + hc, .1)); C.quad(e(u, top + hc, .1), e(v, top + hc, .1), e(v, top + hc, back), e(u, top + hc, back)); C.quad(e(v, top - .3, back), e(u, top - .3, back), e(u, top + hc, back), e(v, top + hc, back)); }
        if (w.tidal && o.rail) { paint.tint(o.rail === 'black' ? '#1b1d1e' : o.rail); const f = d => e([lerp(p[0], q[0], d), lerp(p[1], q[1], d)], 0, -.3), T_ = top + .22, l = L / n; for (const y of [.45, 1.05]) paint.bar([f(0)[0], T_ + y, f(0)[2]], [f(1)[0], T_ + y, f(1)[2]], .06, .06); for (let c = 0; c < l; c += 2.4) { const v = f(c / l); paint.bar([v[0], T_, v[2]], [v[0], T_ + 1.15, v[2]], .1); } }
      }
    }
  }
  // Roads, paths and railways carried over something: the deck follows the heights the survey saw.
  function decks(k, o = {}) {
    const { D, H, water } = k, all = [...D.road.filter(r => r[2] > 0).map(r => ({ w: r[1] / 10, l: pts(r[3]), h: r[4], c: '#5a5a5d' })), ...D.path.filter(r => r[2] > 0).map(r => ({ w: r[1] / 10, l: pts(r[3]), h: r[4], c: '#8e877a', foot: 1 })), ...D.rail.filter(r => r[0] > 0).map(r => ({ w: 4.6, l: pts(r[1]), h: r[2], c: '#6b645b', rail: 1 }))];
    for (const d of all) {
      if (!d.h || o.skip && o.skip(d)) continue; const P = [];
      d.l.forEach((p, i) => { const y = max(d.h[i] / 10, H(...p) - .5); P.push([p[0], y, p[1]]); });
      for (let i = 1; i + 1 < P.length; i++) P[i][1] = P[i][1] * .5 + (P[i - 1][1] + P[i + 1][1]) * .25;
      const side = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1; return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; });
      for (let i = 0; i + 1 < P.length; i++) {
        const L = hypot(P[i + 1][0] - P[i][0], P[i + 1][2] - P[i][2]), n = max(1, ceil(L / 6));
        for (let j = 0; j < n; j++) {
          const at = (t, s, y) => [lerp(P[i][0], P[i + 1][0], t) + lerp(side[i][0], side[i + 1][0], t) * s, lerp(P[i][1], P[i + 1][1], t) + y, lerp(P[i][2], P[i + 1][2], t) + lerp(side[i][1], side[i + 1][1], t) * s], t0 = j / n, t1 = (j + 1) / n, w = d.w / 2 + (d.rail ? .4 : .3), c = at((t0 + t1) / 2, 0, 0), under = H(c[0], c[2]);
          const solid = !water(c[0], c[2]) && !k.D.road.some(r => r[2] === 0 && near(pts(r[3]), c[0], c[2]) < r[1] / 20 + 3), dn = solid ? min(-.4, under - c[1] - 1) : d.foot ? -.5 : d.rail ? -1.1 : -.75, iron = d.foot && !solid, wall = iron ? k.paint : k.brick;
          k.paint.tint(d.c); k.paint.quad(at(t0, w, 0), at(t1, w, 0), at(t1, -w, 0), at(t0, -w, 0));
          const face = (s, y0, y1, sol) => { sol.quad(...(s > 0 ? [at(t0, s, y0), at(t1, s, y0), at(t1, s, y1), at(t0, s, y1)] : [at(t1, s, y0), at(t0, s, y0), at(t0, s, y1), at(t1, s, y1)])); };
          if (d.foot && solid && k.ironFeet) continue;
          wall.tint(iron ? '#20302b' : d.rail ? '#7b5b41' : '#7d6a52'); if (iron) for (const s of [w + .2, -w - .2]) face(s, dn, .12, wall); else for (const s of [w + .3, -w - .3]) { face(s, dn, 1.05, wall); face(-Math.sign(s) * -abs(w), 0, 1.05, wall); wall.quad(...(s > 0 ? [at(t0, w + .3, 1.05), at(t1, w + .3, 1.05), at(t1, w, 1.05), at(t0, w, 1.05)] : [at(t0, -w, 1.05), at(t1, -w, 1.05), at(t1, -w - .3, 1.05), at(t0, -w - .3, 1.05)])); }
          if (iron) for (const s of [w + .1, -w - .1]) { const a = at(t0, s, .12), b = at(t1, s, .12); k.lace.tint('#3d5a4e'); lace(k, a, b, 1); k.paint.tint('#2b433a'); k.paint.bar([a[0], a[1] + 1.03, a[2]], [b[0], b[1] + 1.03, b[2]], .1, .07); } else for (const s of [w, -w]) wall.quad(...(s > 0 ? [at(t1, s, 0), at(t0, s, 0), at(t0, s, 1.05), at(t1, s, 1.05)] : [at(t0, s, 0), at(t1, s, 0), at(t1, s, 1.05), at(t0, s, 1.05)]));
          if (!solid) { k.paint.tint('#3b3630'); k.paint.quad(at(t0, -w, dn), at(t1, -w, dn), at(t1, w, dn), at(t0, w, dn)); }
        }
      }
    }
  }
  const near = (P, x, z) => { let m = 1e9; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = min(m, hypot(a[0] + dx * t - x, a[1] + dz * t - z)); } return m; };

  // ---------------------------------------------------------------- the ordinary buildings
  const STOCK = ['#a68c62', '#8f7a58', '#b59d74', '#7c6a4f', '#9d8159', '#6f5f49'], RED = ['#8a4c38', '#7a4030', '#96583f'], PALE = ['#cfc8b6', '#d9d4c6', '#b9b2a2'], SLATE = ['#4d535a', '#575b60', '#454b52'], TILE = ['#7b4b38', '#6c4534'];
  function look(b, R, k) {
    if (b.tone) return { t: 'prewar', c: b.tone, old: 1 }; const A = abs(area(b.ring)), y = b.yr, r = R(), any = l => l[R() * l.length | 0], tall = b.r > 30;
    if (b.kind === 'church' || b.kind === 'civic' && (!y || y < 1940)) return { t: 'prewar', c: any(PALE), old: 1 };
    if (tall && (b.kind === 'office' || b.kind === 'b' || y > 1985)) return { t: r < .75 ? 'glass' : 'curtain', c: any(['#5f8298', '#6a8a92', '#4a6070', '#869aa8']) };
    if (b.kind === 'office' && (y > 1960 || !y && A > 700)) return r < .55 ? { t: 'curtain', c: any(['#6d7470', '#5b6468', '#857f72']) } : { t: 'prewar', c: any(STOCK) };
    if (y > 1955 || tall) return { t: 'prewar', c: r < .7 ? any(STOCK) : r < .85 ? any(RED) : any(PALE) };
    if (b.kind === 'store' || A > 700) return { t: 'prewar', c: r < .75 ? any(STOCK) : any(RED), old: 1 };
    return { t: 'brownstone', c: r < (k.o.stucco || .22) ? any(PALE) : r < .8 ? any(STOCK) : any(RED), old: 1 };
  }
  function buildings(k, o = {}) {
    const { S, D, at } = k, skip = new Set(o.skip || []), acc = {}, R = K.rng(4021); let n = 0;
    const main = k.o.shops ? D.road.filter(q => q[2] === 0 && /primary|secondary|tertiary/.test(q[0])).map(q => pts(q[3])) : [], high = b => b.kind !== 'church' && main.some(P => abs(P[0][0] - b.ring[0][0]) < 160 && abs(P[0][1] - b.ring[0][1]) < 160 && b.ring.some(p => near(P, ...p) < 13)), add = key => acc[key] || (acc[key] = { p: [], n: [], u: [], c: [], d: [] }), col = new T.Color();
    for (const b of k.B) {
      const r = R(), l = look(b, K.rng(b.i * 7919 + 13), k); if (skip.has(b.i) || b.yr > k.year) continue; n++;
      const A = abs(area(b.ring)), sp = K.facades.spec(l.t), st = max(1, round(b.e / (b.lev && abs(b.e / b.lev - 3.3) < 1 ? b.e / b.lev : l.old ? 3.2 : 3.5))), fl = b.e / st, shop = b.kind === 'shop' || b.kind === 'office' && r < .3 || high(b), G = add(l.t + (shop ? '+' : ''));
      const pitched = b.r - b.e > 1.1 && !b.holes.length, para = pitched || b.kind === 'roof' ? 0 : l.old ? .9 : .6, top = b.e + para, seed = (b.i % 97) + (b.i % 8) / 8, y0 = b.y - 1.5; col.set(l.c).multiplyScalar(.86 + .28 * r);
      if (b.kind === 'roof') { k.paint.tint('#8d9298'); k.paint.prism(b.ring, b.y + max(2.4, b.e - .4), b.y + b.e, { floor: 1 }); continue; }
      for (const ring of [b.ring, ...b.holes]) { let u = 0; for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length], L = hypot(c[0] - a[0], c[1] - a[1]), bays = L < sp.bay * .8 ? 0 : max(1, round(L / sp.bay)), nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, stories = bays ? st : 0;
        const q = [[c[0], y0, c[1], 0, -1.5 / fl], [a[0], y0, a[1], bays, -1.5 / fl], [a[0], b.y + b.e, a[1], bays, st], [c[0], b.y + b.e, c[1], 0, st]];
        for (const i of [0, 1, 2, 0, 2, 3]) { const v = q[i]; G.p.push(v[0], v[1], v[2]); G.n.push(nx, 0, nz); G.u.push(v[3] + u, v[4]); G.c.push(col.r, col.g, col.b); G.d.push(fl, stories, seed, bays ? st + (l.old ? 1 : 0) : st); } u += bays;
        if (para) for (const s of [0, 1]) { const y1 = b.y + b.e, y2 = b.y + top, e = s ? -.3 : 0, A_ = [a[0] + nx * e, a[1] + nz * e], C_ = [c[0] + nx * e, c[1] + nz * e], w = s ? [[A_, y1], [C_, y1], [C_, y2], [A_, y2]] : [[C_, y1], [A_, y1], [A_, y2], [C_, y2]]; for (const i of [0, 1, 2, 0, 2, 3]) { const v = w[i]; G.p.push(v[0][0], v[1], v[0][1]); G.n.push(s ? -nx : nx, 0, s ? -nz : nz); G.u.push(v[0] === A_ ? L / 3 : 0, (v[1] - y1) / fl); G.c.push(col.r, col.g, col.b); G.d.push(fl, 0, seed, para / fl); } }
        if (para) { const f = -.3, o = .06; k.stone.tint('#a59d8c'); k.stone.quad([c[0] + nx * o, b.y + top, c[1] + nz * o], [a[0] + nx * o, b.y + top, a[1] + nz * o], [a[0] + nx * f, b.y + top, a[1] + nz * f], [c[0] + nx * f, b.y + top, c[1] + nz * f]); } } }
      // the roof
      const rc = l.old || pitched ? SLATE[b.i % 3] : ['#7c7a75', '#6b6a67', '#8b8983'][b.i % 3], Y = b.y;
      if (pitched) {
        k.roof.tint(b.i % 7 === 3 ? TILE[b.i % 2] : rc, .9 + .2 * r); const q = rect(b.ring), full = q && A / q.A > .9 && q.w < 9 && q.w > 1.5;
        if (full) {                              // a gable along its length
          const P = (u, v, y) => [q.x + q.c * u - q.s * v, y, q.z + q.s * u + q.c * v], e = Y + b.e, t = Y + b.r, l_ = q.l + .1, w = q.w + .25;
          k.roof.quad(P(-l_, w, e), P(l_, w, e), P(l_, 0, t), P(-l_, 0, t)); k.roof.quad(P(l_, -w, e), P(-l_, -w, e), P(-l_, 0, t), P(l_, 0, t));
          k.brick.tint(l.c, .9); k.brick.tri(P(q.l, q.w, e), P(q.l, -q.w, e), P(q.l, 0, t)); k.brick.tri(P(-q.l, -q.w, e), P(-q.l, q.w, e), P(-q.l, 0, t));
        } else {
          let d = min(7, (b.r - b.e) * 1.3), i = null; while (d > .4 && !(i = inset(b.ring, d))) d *= .7;
          if (i) { b.ring.forEach((a, j) => { const m = (j + 1) % b.ring.length, c = b.ring[m]; k.roof.quad([c[0], Y + b.e, c[1]], [a[0], Y + b.e, a[1]], [i[j][0], Y + b.r, i[j][1]], [i[m][0], Y + b.r, i[m][1]]); }); k.roof.flat(i, Y + b.r); } else k.roof.flat(b.ring, Y + b.e);
        }
      } else { k.paint.tint(rc, .62 + .25 * r); k.paint.flat(b.ring, Y + b.e, b.holes);
        const q = A > 130 && hypot(b.ring[0][0] - at[0], b.ring[0][1] - at[1]) < 700 && rect(b.ring); if (q) { const Q = K.rng(b.i + 5), n = min(9, 1 + floor(A / 170)); for (let i = 0; i < n; i++) { const u = (Q() - .5) * 1.5 * q.l, v = (Q() - .5) * 1.4 * q.w, x = q.x + q.c * u - q.s * v, z = q.z + q.s * u + q.c * v, big = i === 0 && A > 300, w = big ? 2.6 : .7 + Q() * 1.1, d = big ? 1.9 : .6 + Q() * .8, hh = big ? 2.5 : .5 + Q() * .9; if (!inside(b.ring, x, z) || b.holes.some(h => inside(h, x, z)) || !inside(b.ring, x + w * q.c, z + w * q.s) || !inside(b.ring, x - w * q.c, z - w * q.s)) continue;
          const s = big && l.old ? k.brick : k.paint; s.tint(big ? l.old ? l.c : '#6e7274' : ['#7d8184', '#5d6163', '#8b8c88'][i % 3], .85); s.at(x, Y + b.e, z, -atan2(q.s, q.c), s => s.box(-w, 0, -d, w, hh, d)); } } }
      // stacks on the party walls of the older houses, with their pots
      if (l.old && A < 420 && b.r < 20 && b.kind !== 'store') { let m = 0, L = 0; b.ring.forEach((a, i) => { const c = b.ring[(i + 1) % b.ring.length], d = hypot(c[0] - a[0], c[1] - a[1]); if (d > L) { L = d; m = i; } });
        const a = b.ring[m], c = b.ring[(m + 1) % b.ring.length], ry = -atan2(c[1] - a[1], c[0] - a[0]);
        for (const f of L > 9 ? [.3, .74] : [.5]) { const x = lerp(a[0], c[0], f), z = lerp(a[1], c[1], f), y = Y + max(b.e + .5, b.r - .4), h = 1.7; k.brick.tint(l.c, .8); k.brick.at(x, 0, z, ry, s => { s.box(-1, y - 2.5, -.32, 1, y + h, .32); });
          if (hypot(x - at[0], z - at[1]) < 330) { k.paint.tint('#a5623f'); for (let i = -2; i < 3; i++) k.paint.at(x, 0, z, ry, s => s.box(i * .4 - .1, y + h, -.1, i * .4 + .1, y + h + .55, .1)); } } }
    }
    for (const key in acc) {
      const G = acc[key], t = key.replace('+', ''), sp = K.facades.spec(t), geo = new T.BufferGeometry(), F = (a, n) => new T.BufferAttribute(new Float32Array(a), n);
      geo.setAttribute('position', F(G.p, 3)); geo.setAttribute('normal', F(G.n, 3)); geo.setAttribute('uv', F(G.u, 2)); geo.setAttribute('color', F(G.c, 3)); geo.setAttribute('district', F(G.d, 4)); geo.computeBoundingSphere();
      const m = K.facades.material(t, 0, { batched: true, uvScale: [1, 1], lit: k.o.lit ?? .1 }), u = m.userData.facade.uniforms;
      u.fAlt.value.x = 0; u.fAlt.value.y = 0; if (!key.endsWith('+')) u.fShop.value.set(0, 0, 0, u.fShop.value.w);    // no New York air conditioners, fire escapes or stoops
      const mesh = new T.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'Buildings ' + key; mesh.userData.keep = true; S.add(mesh);
    }
    k.sum.buildings = n;
  }

  // ---------------------------------------------------------------- the backdrop: what stands past the edge of the set
  // Plain on purpose. b: { y, land: [shore polygons], rows: { r, turn, h: [low, high] }, open: [[x0, z0, x1, z1] kept clear],
  // woods: [[x0, z0, x1, z1, trees]], hill: [x, z, half length x, half length z, height], blocks: [[x, z, l, w, degrees, height]],
  // marks: { name: [x, z, height, year] } }
  function backdrop(k, b) {
    const { S, D } = k, [x0, z0, x1, z1] = D.win, y = b.y ?? -.7, wy = D.water, R = K.rng(77), out = (x, z, m = 0) => x < x0 - m || x > x1 + m || z < z0 - m || z > z1 + m;
    const rise = (x, z) => { if (!b.hill) return y; const [hx, hz, rx, rz, h] = b.hill, u = clamp(1 - hypot((x - hx) / rx, (z - hz) / rz), 0, 1); return y + h * u * u * (3 - 2 * u); };
    const land = new Solid(), over = 3, G = b.ground || '#4d4c45'; land.tint(G);
    for (const p of b.land) {
      const W = clip(p, 1, 0, x0 + over), E = clip(p, -1, 0, -(x1 - over)), mid = clip(clip(p, -1, 0, -(x0 + over)), 1, 0, x1 - over); for (const r of [W, E, clip(mid, 0, 1, z0 + over), clip(mid, 0, -1, -(z1 - over))]) if (r.length > 2) land.flat(wind(r), y);
      const r = wind(p); land.tint('#6f6a5e'); r.forEach((a, i) => { const c = r[(i + 1) % r.length]; if (max(abs(a[0]), abs(a[1]), abs(c[0]), abs(c[1])) > 4000 || !out((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)) return; land.quad([c[0], wy - 3, c[1]], [a[0], wy - 3, a[1]], [a[0], y, a[1]], [c[0], y, c[1]]); }); land.tint(G);
    }
    if (b.hill) { const [hx, hz, rx, rz] = b.hill, n = 26, P = (i, j) => { const x = hx + (i / n * 2 - 1) * rx, z = max(z1 - over, hz + (j / n * 2 - 1) * rz); return [x, rise(x, z) + .05, z]; }; land.tint('#4c5a33'); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) land.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)); }
    // the edge of the modelled ground, closed down to the backdrop
    land.tint('#57534a'); const E = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; E.forEach((a, i) => { const c = E[(i + 1) % 4], n = 40; for (let j = 0; j < n; j++) { const p = [lerp(a[0], c[0], j / n), lerp(a[1], c[1], j / n)], q = [lerp(a[0], c[0], (j + 1) / n), lerp(a[1], c[1], (j + 1) / n)]; if (k.water(...p.map((v, t) => v * .995 + (t ? z0 + z1 : x0 + x1) * .0025))) continue; land.quad([q[0], y - 6, q[1]], [p[0], y - 6, p[1]], [p[0], k.H(...p), p[1]], [q[0], k.H(...q), q[1]]); } });
    const lm = land.mesh(aged(K.surface('matte', { bare: true, vertexColors: true, roughness: 1 }), .8), { cast: false, name: 'Backdrop land' }); lm.userData.keep = true; S.add(lm);
    // rows of plain houses, a few towers
    const none = () => ({ p: [], n: [], u: [], c: [], d: [] }), kinds = { prewar: none(), curtain: none() }, c = new T.Color(); let made = 0;
    const block = (x, z, L, W, t, h, tone, i, roof) => { const C = cos(t), s = sin(t), y0 = rise(x, z), fl = h > 40 ? 3.9 : 3.2, st = max(1, round(h / fl)), seed = i % 101 + (i % 8) / 8, P = (u, v) => [x + C * u - s * v, z + s * u + C * v], q = [P(-L, -W), P(L, -W), P(L, W), P(-L, W)]; c.set(tone); made++;
      const acc = kinds[h > 40 ? 'curtain' : 'prewar'], push = (v, n, uv, d) => { acc.p.push(...v); acc.n.push(...n); acc.u.push(...uv); acc.c.push(c.r, c.g, c.b); acc.d.push(...d); };
      q.forEach((e, j) => { const f = q[(j + 1) % 4], len = hypot(f[0] - e[0], f[1] - e[1]) || 1, n = [(f[1] - e[1]) / len, 0, -(f[0] - e[0]) / len], b = round(len / 3), Q = [[f, y0 - 5, 0, -5 / fl], [e, y0 - 5, b, -5 / fl], [e, y0 + h, b, st], [f, y0 + h, 0, st]]; for (const m of [0, 1, 2, 0, 2, 3]) push([Q[m][0][0], Q[m][1], Q[m][0][1]], n, [Q[m][2], Q[m][3]], [fl, st, seed, st + 1]); });
      if (roof) { const e = y0 + h, a = P(-L, 0), d = P(L, 0), T_ = e + W * .62; k.roof.tint(SLATE[i % 3]); k.roof.quad([q[3][0], e, q[3][1]], [q[2][0], e, q[2][1]], [d[0], T_, d[1]], [a[0], T_, a[1]]); k.roof.quad([q[1][0], e, q[1][1]], [q[0][0], e, q[0][1]], [a[0], T_, a[1]], [d[0], T_, d[1]]); k.brick.tint(tone, .9); k.brick.tri([q[2][0], e, q[2][1]], [q[1][0], e, q[1][1]], [d[0], T_, d[1]]); k.brick.tri([q[0][0], e, q[0][1]], [q[3][0], e, q[3][1]], [a[0], T_, a[1]]); }
      else for (const m of [0, 2, 1, 0, 3, 2]) push([q[m][0], y0 + h, q[m][1]], [0, 1, 0], [.5, 0], [fl, 0, seed, .1]); };
    const rows = b.rows || {}, t = rows.turn || 0, reach = rows.r || 700, [lo, hi] = rows.h || [9, 17], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, clear = b.open || [], ends = k.B.filter(q => q.ring.some(p => out(p[0], p[1], -12)));
    for (let v = -reach, i = 0; v < reach; v += 27) for (let u = -reach; u < reach; u += 37, i++) {
      const x = cx + cos(t) * u - sin(t) * v + (R() - .5) * 5, z = cz + sin(t) * u + cos(t) * v + (R() - .5) * 5, L = 11 + R() * 7, W = 5.5 + R() * 2.5, r = R(), h = lerp(lo, hi, R() * R()), far = hypot(x - cx, z - cz); if (far > reach || far > reach * .7 && r < .35 || !out(x, z, L)) continue;
      const q = [[L, W], [-L, W], [L, -W], [-L, -W]].map(([a, c]) => [x + cos(t) * a - sin(t) * c, z + sin(t) * a + cos(t) * c]); if (!q.every(p => b.land.some(g => inside(g, ...p))) || clear.some(o => x > o[0] - L && x < o[2] + L && z > o[1] - L && z < o[3] + L) || ends.some(e => e.ring.some(p => hypot(p[0] - x, p[1] - z) < L + 5))) continue;
      block(x, z, L, W, t, h, r < .6 ? STOCK[i % 6] : r < .85 ? RED[i % 3] : PALE[i % 3], i, h < 13.5);
    }
    (b.blocks || []).forEach(([x, z, l, w, a, h], i) => block(x, z, l / 2, w / 2, a * PI / 180, h, ['#6f8896', '#7f9099', '#5c717e', '#9aa3a6'][i % 4], i));
    for (const type in kinds) { const acc = kinds[type]; if (!acc.p.length) continue;
      const geo = new T.BufferGeometry(); for (const [n, a, s] of [['position', acc.p, 3], ['normal', acc.n, 3], ['uv', acc.u, 2], ['color', acc.c, 3], ['district', acc.d, 4]]) geo.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); geo.computeBoundingSphere();
      const mat = K.facades.material(type, 0, { batched: true, uvScale: [1, 1], lit: k.o.lit ?? .1, lite: true }), u = mat.userData.facade.uniforms; u.fAlt.value.set(0, 0, .6, .3); u.fShop.value.set(0, 0, 0, 0);
      const m = new T.Mesh(geo, mat); m.name = 'Backdrop ' + type; m.receiveShadow = false; m.userData.keep = true; S.add(m); }
    if (b.marks) towers(k, b.marks, y);
    const tr = []; for (const [a, c, d, e, n] of b.woods || []) for (let i = 0; i < n; i++) { const x = lerp(a, d, R()), z = lerp(c, e, R()); if (out(x, z, 4)) tr.push([x, z, 9 + R() * 8, R()]); }
    if (tr.length) { const kt = K.kit({ to: S, cast: () => false, receive: () => false, each: m => { m.name = 'Backdrop trees'; } }), Q = new T.Quaternion(), cols = (b.leaf || ['#5a6b38', '#4d6030', '#64733f']).map(c => new T.Color(c)); tr.forEach(([x, z, h, r], i) => kt.part(K.leaves.far, K.leaves.mat, cols[i % cols.length], new T.Matrix4().compose(V(x, rise(x, z) + h * .5, z), Q.setFromAxisAngle(V(0, 1, 0), r * 6), V(h * .36, h * .5, h * .36)))); kt.finish(); }
    k.rise = rise; k.sum.backdrop = made;
  }
  // The towers whose outline everyone knows, as simple true shapes: [x, z, height, year finished].
  function towers(k, m, y0) {
    const s = new Solid(), has = n => m[n] && !(m[n][3] > k.year) && m[n][2] > 20, G = c => s.tint(c);
    const stack = (n, rings) => { for (let i = 0; i + 1 < rings.length; i++) { const [a, ya] = rings[i], [b, yb] = rings[i + 1]; a.forEach((p, j) => { const q = (j + 1) % a.length; s.quad([a[q][0], ya, a[q][1]], [p[0], ya, p[1]], [b[j][0], yb, b[j][1]], [b[q][0], yb, b[q][1]]); }); } const [t, y] = rings[rings.length - 1]; s.flat(t, y); };
    const R4 = (x, z, l, w, a) => [[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [x + cos(a) * u - sin(a) * v, z + sin(a) * u + cos(a) * v]);
    if (has('shard')) { const [x, z] = m.shard, b = [[-34, -22], [4, -36], [34, -18], [36, 16], [6, 34], [-30, 24]].map(([a, c]) => [x + a, z + c]), q = f => b.map(([a, c]) => [x + (a - x) * f, z + (c - z) * f]); G('#9fb6c2'); stack('shard', [[q(1), y0], [q(.2), y0 + 290]]); b.forEach((p, j) => { const f = q(.2), r = q(.09), n = (j + 1) % 6; s.tri([f[n][0], y0 + 270, f[n][1]], [f[j][0], y0 + 270, f[j][1]], [r[j][0], y0 + 309 - j % 3 * 4, r[j][1]]); }); }
    if (has('gherkin')) { const [x, z] = m.gherkin; G('#4f6a72'); s.turn(x, z, [[24.6, y0], [27.4, y0 + 30], [28.3, y0 + 62], [27.4, y0 + 95], [24, y0 + 125], [18, y0 + 150], [10.5, y0 + 168], [4, y0 + 177], [0, y0 + 180]], 28); }
    if (has('fenchurch20')) { const [x, z] = m.fenchurch20, a = 1.36; G('#8fa3ab'); stack('f', [[R4(x, z, 27, 16, a), y0], [R4(x, z, 28, 17, a), y0 + 50], [R4(x, z, 31, 20, a), y0 + 100], [R4(x, z, 34, 24, a), y0 + 146], [R4(x, z, 29, 15, a), y0 + 158]]); }
    if (has('leadenhall')) { const [x, z] = m.leadenhall, a = 1.45; G('#7c97a6'); const b = R4(x, z, 30, 24, a), f = R4(x + sin(a) * 16, z - cos(a) * 16, 7, 24, a), t = b.map((p, i) => i === 1 || i === 2 ? [lerp(b[i ^ 1 ? i - 1 : i - 1][0], p[0], .1), lerp(b[i - 1][1], p[1], .1)] : p); stack('l', [[b, y0], [[b[0], [lerp(b[0][0], b[1][0], .24), lerp(b[0][1], b[1][1], .24)], [lerp(b[3][0], b[2][0], .24), lerp(b[3][1], b[2][1], .24)], b[3]], y0 + 224]]); }
    if (has('tower42')) { const [x, z] = m.tower42; G('#8d938f'); s.turn(x, z, [[22, y0], [22, y0 + 178], [18, y0 + 183], [0, y0 + 183]], 6, { smooth: false }); }
    if (has('bishopsgate110')) { const [x, z] = m.bishopsgate110; G('#8aa0ab'); stack('h', [[R4(x, z, 24, 18, 1.2), y0], [R4(x, z, 24, 18, 1.2), y0 + 175]]); stack('h', [[R4(x, z, 20, 13, 1.2), y0 + 175], [R4(x, z, 18, 12, 1.2), y0 + 202]]); s.turn(x, z, [[1.2, y0 + 200], [.4, y0 + 230]], 6); }
    if (has('bishopsgate22')) { const [x, z] = m.bishopsgate22; G('#86a0b0'); stack('b', [[[[-34, -20], [-8, -34], [28, -26], [36, 6], [20, 32], [-22, 28]].map(p => [x + p[0], z + p[1]]), y0], [[[-34, -20], [-8, -34], [28, -26], [36, 6], [20, 32], [-22, 28]].map(p => [x + p[0], z + p[1]]), y0 + 258], [[[-28, -14], [-6, -28], [22, -20], [28, 6], [16, 26], [-18, 22]].map(p => [x + p[0], z + p[1]]), y0 + 278]]); }
    if (has('scalpel')) { const [x, z] = m.scalpel; G('#6f8b9c'); const b = R4(x, z, 21, 17, .35); stack('s', [[b, y0], [b.map((p, i) => [lerp(p[0], x, i < 2 ? .25 : .45), lerp(p[1], z, i < 2 ? .25 : .45)]), y0 + 150]]); const t = b.map((p, i) => [lerp(p[0], x, i < 2 ? .25 : .45), lerp(p[1], z, i < 2 ? .25 : .45)]), ap = [t[0][0], y0 + 190, t[0][1]]; t.forEach((p, i) => { const q = t[(i + 1) % 4]; s.tri([q[0], y0 + 150, q[1]], [p[0], y0 + 150, p[1]], ap); }); }
    if (has('canada1')) { const [x, z] = m.canada1; G('#a9b0b2'); stack('c', [[R4(x, z, 28, 28, .03), y0], [R4(x, z, 28, 28, .03), y0 + 200]]); G('#97a0a2'); stack('c', [[R4(x, z, 24, 24, .03), y0 + 200], [[[x, z], [x, z], [x, z], [x, z]].map((p, i) => [p[0] + (i % 3 ? 1 : -1), p[1] + (i > 1 ? 1 : -1)]), y0 + 235]]); }
    if (has('canada8')) { const [x, z] = m.canada8; G('#9fb0b8'); stack('c', [[R4(x, z, 29, 27, .03), y0], [R4(x, z, 29, 27, .03), y0 + 200]]); }
    if (has('canada25')) { const [x, z] = m.canada25; G('#94a7b1'); stack('c', [[R4(x, z, 29, 27, .03), y0], [R4(x, z, 29, 27, .03), y0 + 200]]); }
    if (m.stpauls) { const [x, z] = m.stpauls; G('#b9b3a2'); s.at(x, y0, z, -.12, q => { q.box(-78, 0, -18, 78, 32, 18); q.box(-18, 0, -38, 18, 32, 38); q.turn(0, 0, [[20, 30], [20, 54], [18, 55], [17, 66]], 20); q.tint('#8d9698'); q.turn(0, 0, [[17, 66], [16, 76], [11.5, 84], [4, 89], [3, 89], [3, 98], [1, 102], [.4, 111]], 20); for (const v of [-14, 14]) { q.tint('#b9b3a2'); q.box(-80, 0, v - 6, -68, 44, v + 6); q.turn(-74, v, [[5, 44], [4.6, 56], [3, 62], [.3, 67]], 10); } }); }
    const t = document.createElement('canvas'); t.width = t.height = 128; const g = t.getContext('2d'); g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(20,34,46,.5)'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 2, j * 32 + 6, 29, 24);
    const map = K.tex(t, true); map.repeat.set(1 / 6, 1 / 15.6); const mesh = s.mesh(K.surface('glass', { bare: true, envMapIntensity: 1, vertexColors: true, map, roughness: .22, metalness: .35, emissive: k.night ? '#ffd9a0' : '#000', emissiveMap: k.night ? map : null, emissiveIntensity: k.night ? .16 : 0 }), { name: 'Towers' }); if (mesh) { mesh.userData.keep = true; k.S.add(mesh); }
  }

  // ---------------------------------------------------------------- trees, lamps
  function trees(k, o = {}) {
    const { S, D, H, at } = k, t = D.tree, close = [], near = [], mid = [], N = t.length / 4, lim = o.near || 220, keep = o.keep || 1, sk = o.skip || (() => false), R = K.rng(515), M = new T.Matrix4(), Q = new T.Quaternion(), P = V(0, 0, 0), Sc = V(1, 1, 1), up = V(0, 1, 0);
    const cols = o.cols || ['#5a6b38', '#4d6030', '#64733f', '#48592d', '#6a7442']; const trunk = new T.CylinderGeometry(.6, 1, 1, 5, 1, true); trunk.translate(0, .5, 0);
    for (let i = 0; i < N; i++) { const x = t[4 * i] / 10, z = t[4 * i + 1] / 10, h = t[4 * i + 2] / 10, w = t[4 * i + 3] / 10, d = hypot(x - at[0], z - at[1]); if (sk(x, z) || d > lim && (h < 6 || R() > keep)) continue; (d < lim * .5 ? close : d < lim ? near : mid).push([x, z, h, w * .5, R()]); }
    // trunks and crowns through the building kit (core/kit.js): one draw for each shape, the close and the nearer crowns together
    const all = close.concat(near, mid), bark = K.surface('timber', { bare: true, color: '#5d5546', roughness: .95 }), kb = K.kit({ to: S, tint: false, cast: () => true, receive: () => false, each: mesh => { mesh.name = 'Trunks'; } }), kt = K.kit({ to: S, each: mesh => { mesh.name = mesh.geometry === K.leaves.far ? 'Trees' : 'Trees close'; } });
    all.forEach(([x, z, h, , r]) => kb.part(trunk, bark, null, M.compose(P.set(x, H(x, z) - .2, z), Q.setFromAxisAngle(up, r * 6), Sc.set(.1 + h * .014, h * .6, .1 + h * .014)))); kb.finish();
    const crowns = (list, geo, parts) => {
      for (const [x, z, h, w, r] of list) for (let j = 0; j < parts; j++) { const a = r * 9 + j * 2.39996, f = parts > 1 ? (j ? .62 * sqrt((j * .618) % 1) : .05) * w : 0, s = parts > 40 ? j ? .19 : .34 : parts > 1 ? j ? .3 : .5 : 1.05, y = H(x, z) + h * (parts > 1 ? j ? .46 + .38 * ((j * .37 + r) % 1) : .66 : .62); kt.part(geo, K.leaves.mat, new T.Color(cols[(r * 97 + j) * 1 % cols.length | 0]).multiplyScalar(.8 + .35 * ((r * 13 + j * .3) % 1)), M.compose(P.set(x + cos(a) * f, y, z + sin(a) * f), Q.setFromAxisAngle(up, a * 3), Sc.set(w * s, parts > 40 ? h * .15 : h * .36 * (parts > 1 ? .62 : 1), w * s))); } };
    crowns(close, K.leaves.clump(false), 64); crowns(near, K.leaves.clump(false), 22); crowns(mid, K.leaves.far, 1); kt.finish(); k.sum.trees = all.length;
  }
  // The cast-iron street lamp with its four-sided lantern.
  function lampAt(k, x, y, z, h = 4.6) {
    const p = k.paint; p.tint(k.o.lampCol || '#1d2322'); p.turn(x, z, [[.24, y], [.24, y + .35], [.15, y + .5], [.11, y + 1.2], [.07, y + 1.35], [.055, y + h - .95], [.12, y + h - .85], [.05, y + h - .75]], 6);
    p.bar([x - .32, y + h - 1.15, z], [x + .32, y + h - 1.15, z], .035); p.turn(x, z, [[.3, y + h], [.2, y + h + .14], [.06, y + h + .26], [.05, y + h + .42]], 4, { smooth: false, a0: PI / 4 });
    const g = k.night ? k.glow : k.glass; g.tint(k.night ? '#ffd59a' : '#d8dcd6', k.night ? 2.4 : 1); g.turn(x, z, [[.17, y + h - .72], [.29, y + h]], 4, { smooth: false, a0: PI / 4 }); p.turn(x, z, [[.03, y + h - .8], [.19, y + h - .74], [.185, y + h - .7]], 4, { smooth: false, a0: PI / 4 });
  }
  function lamps(k, o = {}) {
    const { D, H, water } = k, list = []; for (let i = 0; i < D.lamp.length; i += 2) list.push([D.lamp[i] / 10, D.lamp[i + 1] / 10]);
    const step = o.step || 26, ramp = (x, z) => { if (!k.onBridge) return false; const [u, v] = k.onBridge(x, z); return abs(u) < 240 && abs(v) < 11; }, free = (x, z) => !water(x, z) && !ramp(x, z) && !k.B.some(b => abs(b.ring[0][0] - x) < 90 && abs(b.ring[0][1] - z) < 90 && inside(b.ring, x, z)) && !list.some(p => hypot(p[0] - x, p[1] - z) < step * .6);
    if (o.roads !== false) for (const [kind, w, lay, l] of D.road) { if (lay || kind === 'service') continue; const P = pts(l); let u = step / 2, side = 1; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]); for (; u < L; u += step) { const n = (w / 20 + .6) * side, x = lerp(a[0], b[0], u / L) - (b[1] - a[1]) / L * n, z = lerp(a[1], b[1], u / L) + (b[0] - a[0]) / L * n; side = -side; if (hypot(x - k.at[0], z - k.at[1]) < (o.r || 420) && free(x, z)) list.push([x, z]); } u -= L; } }
    for (const [x, z] of o.extra || []) list.push([x, z]);
    k.lampList = list.filter(([x, z]) => !ramp(x, z) && hypot(x - k.at[0], z - k.at[1]) < (o.r || 420)); k.lampList.forEach(([x, z]) => lampAt(k, x, H(x, z), z, 5));
    // o.lit: the lamps nearest these spots [x, z, casts a shadow] get real light (LONDON.lampLight); the rest a painted pool under them
    const lit = new Set(); k.lampLit = []; for (const [x, z, shade] of k.night && o.lit || []) { const l = k.lampList.reduce((m, q) => hypot(q[0] - x, q[1] - z) < hypot(m[0] - x, m[1] - z) ? q : m); if (!lit.has(l)) { lit.add(l); k.lampLit.push([l[0], H(...l) + 4.62, l[1], shade]); } }
    if (k.night) k.pools = (k.pools || []).concat(k.lampList.filter(l => !lit.has(l)).map(([x, z]) => [x, z, 17, '#ffb872'])); k.sum.lamps = k.lampList.length;
  }
  // A low stone edging round every lawn near the middle of the set.
  function edging(k, r = 170, col = '#a7a092') { const s = k.plain; for (const l of k.D.lawn) { const q = wind(pts(l)); if (abs(area(q)) < 25) continue; q.forEach((a, i) => { const b = q[(i + 1) % q.length], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(L / 6)); if (L < .3 || hypot(a[0] - k.at[0], a[1] - k.at[1]) > r) return; for (let j = 0; j < n; j++) { const p = [lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)], c = [lerp(a[0], b[0], (j + 1) / n), lerp(a[1], b[1], (j + 1) / n)], y = k.H(...p), z = k.H(...c); s.tint(col, .92 + .16 * ((i * 7 + j * 3) % 10) / 10); s.bar([p[0], y + .01, p[1]], [c[0], z + .01, c[1]], .16, .2); } }); } }
  // Benches and bollards where the map has them, with any more the place needs: [x, z] and, for a bench, the way it faces.
  function furniture(k, o = {}) {
    const { D, H, wood, paint, water } = k, list = (f, more) => { const l = []; for (let i = 0; i < (f || []).length; i += 2) l.push([f[i] / 10, f[i + 1] / 10]); return l.concat(more || []); }, free = (x, z) => !water(x, z) && !k.B.some(b => inside(b.ring, x, z));
    for (const [x, z, a] of list(D.bench, o.bench)) { if (!free(x, z)) continue; const ry = a ?? (() => { for (let r = 2; r < 12; r++) for (let t = 0; t < 16; t++) if (water(x + sin(t * PI / 8) * r, z + cos(t * PI / 8) * r)) return t * PI / 8; return (x * 7 + z * 3) % 6; })();
      const f = s => { for (let i = 0; i < 4; i++) s.box(-.9, .44, -.2 + i * .12, .9, .47, -.11 + i * .12, ''); for (let i = 0; i < 3; i++) s.box(-.9, .58 + i * .13, -.29 - i * .02, .9, .67 + i * .13, -.26 - i * .02, ''); }; wood.tint('#8a6b47'); wood.at(x, H(x, z), z, ry, f); paint.tint('#1d2120'); paint.at(x, H(x, z), z, ry, s => { for (const u of [-.75, .7]) { s.box(u, 0, .2, u + .05, .44, .25); s.box(u, 0, -.28, u + .05, .95, -.23); s.box(u, .4, -.25, u + .05, .45, .25); s.box(u, .62, -.25, u + .05, .66, .22); } }); }
    paint.tint(o.col || '#191b1c'); for (const [x, z] of list(D.bollard, o.bollard)) if (free(x, z)) paint.turn(x, z, [[.13, H(x, z)], [.13, H(x, z) + .12], [.085, H(x, z) + .18], [.075, H(x, z) + .78], [.11, H(x, z) + .82], [.11, H(x, z) + .87], [.05, H(x, z) + .97], [0, H(x, z) + .99]], 10);
  }
  // ---------------------------------------------------------------- landmark parts
  // A pointed (or round) arch as a polygon in the wall's own plane: x across, y up.
  const archPts = (w, h, rise, n = 6, round_) => { const p = [[w / 2, 0], [w / 2, h - rise]]; for (let i = 1; i < 2 * n; i++) { const t = i / (2 * n); if (round_) p.push([cos(t * PI) * w / 2, h - rise + sin(t * PI) * rise]); else { const s = t < .5 ? 2 * t : 2 - 2 * t, x = w / 2 * (1 - s) ** .8; p.push([t < .5 ? x : -x, h - rise + rise * sin(s * PI / 2) ** .9]); } } p.push([-w / 2, h - rise], [-w / 2, 0]); return p; };
  const face = (s, P, z) => { const f = P.map(p => new T.Vector2(p[0], p[1])); for (const t of T.ShapeUtils.triangulateShape(f, [])) { const q = t.map(i => [P[i][0], P[i][1], z]); s.tri(...((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]) > 0 ? q : [q[0], q[2], q[1]])); } };
  // Every solid of the kit moved together: x, y, z, turn.
  const SOL = ['stone', 'plain', 'brick', 'wood', 'paint', 'lace', 'roof', 'glass', 'sash', 'glow', 'clear', 'flag', 'tar'];
  function frame(k, x, y, z, ry, f) { const old = SOL.map(n => k[n].m), m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1)); SOL.forEach((n, i) => { k[n].m = old[i].clone().multiply(m); }); f(); SOL.forEach((n, i) => { k[n].m = old[i]; }); }
  // A gothic light: moulding, dark glass, mullions. In the wall's plane, outward +z.
  function gothic(k, x, y, w, h, lights = 2, col = '#d8d1c0') {
    const r = w * .62, s = k.plain; frame(k, x, y, 0, 0, () => {
      s.tint(col); const P = archPts(w + .56, h + .34, r + .17), O = archPts(w + .22, h + .13, r + .06), Q = archPts(w, h, r), step = (A, B, za, zb) => { for (let i = 0; i + 1 < A.length; i++) { s.quad([A[i + 1][0], A[i + 1][1], za], [B[i + 1][0], B[i + 1][1], za], [B[i][0], B[i][1], za], [A[i][0], A[i][1], za]); s.quad([B[i + 1][0], B[i + 1][1], za], [B[i + 1][0], B[i + 1][1], zb], [B[i][0], B[i][1], zb], [B[i][0], B[i][1], za]); } };      // two orders of moulding
      step(P, O, .24, .12); step(O, Q, .12, .03); for (let i = 0; i + 1 < P.length; i++) s.quad([P[i][0], P[i][1], 0], [P[i][0], P[i][1], .24], [P[i + 1][0], P[i + 1][1], .24], [P[i + 1][0], P[i + 1][1], 0]);
      s.box(-w / 2 - .4, -.3, 0, w / 2 + .4, 0, .36); k.glass.tint(k.night ? '#4a4030' : '#2b343b'); face(k.glass, Q, .03);
      const lw = w / lights, head = h - r * .62; s.tint(col, .97); for (let i = 1; i < lights; i++) s.box(-w / 2 + i * lw - .06, 0, .03, -w / 2 + i * lw + .06, head + .1, .13);
      for (let i = 0; i < lights; i++) { const A = archPts(lw - .06, .1 + lw * .75, lw * .7, 3), X = -w / 2 + (i + .5) * lw; for (let j = 0; j + 1 < A.length; j++) s.bar([X + A[j][0], head - lw * .7 + A[j][1], .08], [X + A[j + 1][0], head - lw * .7 + A[j + 1][1], .08], .07, .1); }
      const c = min(w * .17, .55), cy = head + c * .95; if (w > 1.2) for (let j = 0; j < 10; j++) { const a = j * PI / 5, b = (j + 1) * PI / 5; s.bar([cos(a) * c, cy + sin(a) * c, .08], [cos(b) * c, cy + sin(b) * c, .08], .07, .1); }
      if (h > 2.6) s.box(-w / 2, h * .42, .03, w / 2, h * .42 + .1, .12); });
  }
  // blind panelling between two heights: ribs with a rail above and below
  function panels(k, x0, x1, y, h, z = 0, d = .7) { const s = k.plain, n = max(2, round((x1 - x0) / d)); s.box(x0, y, z, x1, y + .12, z + .16, ''); s.box(x0, y + h - .14, z, x1, y + h, z + .2, ''); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); s.box(x - .05, y + .1, z, x + .05, y + h - .1, z + .1, 'bt'); if (i < n) { const X = lerp(x0, x1, (i + .5) / n), w = (x1 - x0) / n / 2; s.bar([X - w, y + h * .62, z + .05], [X, y + h - .16, z + .05], .06, .08); s.bar([X + w, y + h * .62, z + .05], [X, y + h - .16, z + .05], .06, .08); } } }
  // leaf bosses up the two slopes of a gable of half width w, from y0 to y1
  function crockets(k, w, y0, y1, z, n = 6) { for (const q of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + .6) / n, x = q * w * (1 - t), y = lerp(y0, y1, t); k.plain.box(x - .13, y, z - .14, x + .13, y + .34, z + .14); } k.plain.turn(0, z, [[.12, y1 - .1], [.1, y1 + .5], [.3, y1 + .7], [.08, y1 + .95], [0, y1 + 1.3]], 6); }
  const string = (s, r, y, h, d) => { const R = inset(r, -d) || r, q = inset(r, -d * .45) || r; s.prism(q, y, y + h * .45, { floor: 1 }); s.prism(R, y + h * .45, y + h, { floor: 1 }); };
  function merlons(s, r, y, h = .9, w = 1.1, t = .45) { r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = hypot(b[0] - a[0], b[1] - a[1]), n = floor(L / (w * 1.9)); if (n < 1) return; s.at(a[0], 0, a[1], -atan2(b[1] - a[1], b[0] - a[0]), q => { q.box(0, y - .02, 0, L, y + h * .45, t); for (let j = 0; j < n; j++) { const x = (j + .5) * L / n; q.box(x - w / 2, y + h * .45, 0, x + w / 2, y + h, t); } }); }); }
  const oct = (x, z, r) => { const o = []; for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4; o.push([x + cos(a) * r, z + sin(a) * r]); } return wind(o); };
  const box4 = (x0, z0, x1, z1) => wind([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  function hip(s, x0, z0, x1, z1, y0, y1, rx, rz) { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, a = [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], b = [[X - rx, y1, Z + rz], [X + rx, y1, Z + rz], [X + rx, y1, Z - rz], [X - rx, y1, Z - rz]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(a[i], a[j], b[j], b[i]); } s.quad(b[0], b[1], b[2], b[3]); }

  // ---------------------------------------------------------------- Tower Bridge
  // Built along x (north +) about the middle of the opening span; plan from the map, heights from the published figures:
  // road 8.6 m over the ground here, walkways 40 to 45, tower roofs to 65, side spans 82 m, opening span 61 m between piers.
  const TB = { x: 2.25, z: -1.75, ry: 1.170, half: 163, road: 8.6 };
  function towerBridge(k) {
    const { stone, plain, paint, roof, glass, glow } = k, GR = '#8f8b84', PORT = '#bfb7a5', BLUE = '#5f9cc4', PALE_ = '#dfe6e8', DEEP = '#2f6f9f', RD = TB.road, wy = k.D.water, R = (x, z) => [x, z];
    k.onBridge = (x, z) => { const u = (x - TB.x) * cos(TB.ry) - (z - TB.z) * sin(TB.ry), v = (x - TB.x) * sin(TB.ry) + (z - TB.z) * cos(TB.ry); return [u, v]; };
    frame(k, TB.x, 0, TB.z, TB.ry, () => {
      for (const s of [-1, 1]) {
        const X = 41.2 * s, P = q => wind(q.map(([x, z]) => [X + x, z]));
        // the pier, with its cutwaters
        stone.tint(GR, .82); const pier = P([[-10.6, -19], [-6, -25.5], [0, -28.4], [6, -25.5], [10.6, -19], [10.6, 19], [6, 25.5], [0, 28.4], [-6, 25.5], [-10.6, 19]]); stone.prism(pier, wy - 12, wy + 1.6); stone.tint(GR); stone.prism(inset(pier, .35), wy + 1.6, 5.6); stone.tint('#a7a299'); string(stone, inset(pier, .3), 5.2, .7, .35); stone.tint(GR); stone.prism(inset(pier, 1.1), 5.6, RD - .15); merlons(stone, inset(pier, .5), 5.9, 1.1, 1.2);
        // engine and stair houses at the ends of the piers
        for (const z of [-1, 1]) { stone.tint(PORT, .95); stone.at(X, 0, z * 13.2, 0, q => q.box(-4.4, 5.8, -3.1, 4.4, 13.2, 3.1)); roof.tint('#5b646b'); roof.at(X, 0, z * 13.2, 0, q => hip(q, -4.7, -3.4, 4.7, 3.4, 13.2, 15.6, 2.4, .1)); }
        // the shaft: two legs and the room over the road
        const y0 = RD - 2.5, body = box4(X - 5.2, -10, X + 5.2, 10); stone.tint(PORT, .93);
        for (const z of [[-10, -4.9], [4.9, 10]]) stone.prism(box4(X - 5.2, z[0], X + 5.2, z[1]), y0, 20.5, { open: 1 });
        stone.prism(body, 20.5, 46.5); paint.tint('#6b6459'); paint.quad([X - 5.2, 20.4, -4.9], [X + 5.2, 20.4, -4.9], [X + 5.2, 20.4, 4.9], [X - 5.2, 20.4, 4.9]);
        // the arch over the road, on both faces
        for (const f of [-1, 1]) frame(k, X + f * 5.2, 0, 0, f * PI / 2, () => {
          const A = archPts(8.6, 9.2, 4.2, 8), O = [[4.95, 0], [4.95, 12.2], [-4.95, 12.2], [-4.95, 0]]; stone.tint(PORT, .96); const top = A.filter(p => p[1] > 0);
          for (let i = 0; i + 1 < A.length; i++) { const a = A[i], b = A[i + 1], up = p => [p[0], 12.2]; if (a[1] === 0 || b[1] === 0) { const x = a[0] > 0 || b[0] > 0 ? 1 : -1; stone.quad(...(x > 0 ? [[4.3, RD - 1, 0], [4.95, RD - 1, 0], [4.95, RD + 12.2, 0], [4.3, RD + 12.2, 0]] : [[-4.95, RD - 1, 0], [-4.3, RD - 1, 0], [-4.3, RD + 12.2, 0], [-4.95, RD + 12.2, 0]])); continue; } stone.quad([b[0], RD + b[1], 0], [a[0], RD + a[1], 0], [a[0], RD + 12.2, 0], [b[0], RD + 12.2, 0]); stone.quad([a[0], RD + a[1], 0], [b[0], RD + b[1], 0], [b[0], RD + b[1], -5.3], [a[0], RD + a[1], -5.3]); }
          plain.tint('#cdc5b2'); const B = archPts(9.7, 9.95, 4.6, 8), B2 = archPts(9, 9.45, 4.35, 8); for (let i = 1; i + 2 < A.length; i++) { plain.quad([B2[i + 1][0], RD + B2[i + 1][1], .18], [A[i + 1][0], RD + A[i + 1][1], .18], [A[i][0], RD + A[i][1], .18], [B2[i][0], RD + B2[i][1], .18]); plain.quad([B[i][0], RD + B[i][1], 0], [B[i][0], RD + B[i][1], .42], [B[i + 1][0], RD + B[i + 1][1], .42], [B[i + 1][0], RD + B[i + 1][1], 0]); plain.quad([B2[i + 1][0], RD + B2[i + 1][1], .42], [B2[i + 1][0], RD + B2[i + 1][1], .18], [B2[i][0], RD + B2[i][1], .18], [B2[i][0], RD + B2[i][1], .42]); } for (let i = 1; i + 2 < A.length; i++) plain.quad([B[i + 1][0], RD + B[i + 1][1], .42], [B2[i + 1][0], RD + B2[i + 1][1], .42], [B2[i][0], RD + B2[i][1], .42], [B[i][0], RD + B[i][1], .42]);
          // above it: a great window, a row of lights at the walkways, a gable against the roof
          for (const x of [-5.6, 0, 5.6]) { gothic(k, x, 23.4, x ? 2.1 : 3.4, x ? 5 : 6, x ? 2 : 3); } if (f === s) for (const x of [-2.4, 0, 2.4]) gothic(k, x, 32.4, 1.5, 4.4, 2); else for (const x of [-6.4, 0, 6.4]) gothic(k, x, 32.4, 1.7, 4.2, 2);
          stone.tint(PORT); stone.box(-3.6, 46, -1.4, 3.6, 50, .25, 'b'); stone.tri([-3.6, 50, .25], [3.6, 50, .25], [0, 55.6, .25]); roof.tint('#59636b'); roof.quad([3.9, 49.6, .4], [3.9, 49.6, -4.4], [0, 55.9, -4.4], [0, 55.9, .4]); roof.quad([-3.9, 49.6, -4.4], [-3.9, 49.6, .4], [0, 55.9, .4], [0, 55.9, -4.4]); frame(k, 0, 0, .25, 0, () => gothic(k, 0, 46.9, 2.6, 4.6, 2));
          plain.tint('#cdc5b2'); for (const x of [-3.6, 3.6]) plain.turn(x, .1, [[.55, 46], [.55, 50.4], [.75, 50.6], [.75, 51], [.45, 51.1], [0, 53.9]], 8, { smooth: false }); crockets(k, 3.6, 50, 55.6, .3); panels(k, -7.7, 7.7, 21.95, 1.15); panels(k, -7.7, 7.7, 30.95, 1.05); panels(k, -7.7, 7.7, 37.1, 1.4); panels(k, -7.7, 7.7, 43.6, 1.9);
        });
        for (const f of [-1, 1]) frame(k, X, 0, f * 10, f > 0 ? 0 : PI, () => {
          for (const [y, h, w] of [[RD + 1.5, 3.6, 1.6], [15.8, 3.8, 1.8], [23.4, 5.2, 2], [32.4, 4.4, 1.8]]) for (const x of [-1.6, 1.6]) gothic(k, x, y, w, h, 2);
          stone.tint(PORT); stone.box(-2.4, 46, -1.2, 2.4, 49.4, .25); stone.tri([-2.4, 49.4, .25], [2.4, 49.4, .25], [0, 53.6, .25]); roof.tint('#59636b'); roof.quad([2.6, 49.1, .4], [2.6, 49.1, -5], [0, 53.8, -5], [0, 53.8, .4]); roof.quad([-2.6, 49.1, -5], [-2.6, 49.1, .4], [0, 53.8, .4], [0, 53.8, -5]); frame(k, 0, 0, .25, 0, () => gothic(k, 0, 46.8, 1.9, 3.8, 2)); plain.tint('#cdc5b2'); crockets(k, 2.4, 49.4, 53.6, .3, 5); for (const [y, h] of [[21.95, 1.15], [30.95, 1.05], [37.1, 1.4], [43.6, 1.9]]) panels(k, -3, 3, y, h); });
        plain.tint('#cdc5b2'); for (const [y, d] of [[21.4, .3], [30.3, .35], [38.6, .3], [45.6, .5]]) string(plain, body, y, .55, d); merlons(plain, inset(body, -.4), 46.1, 1.4, .9);
        // the great roof, its crest and finial
        roof.tint('#5d676f'); roof.at(X, 0, 0, 0, q => hip(q, -4.3, -9, 4.3, 9, 46.4, 61.4, .5, 2.6)); paint.tint('#c9a44a'); paint.box(X - .05, 61.4, -2.6, X + .05, 61.6, 2.6); for (let z = -2.4; z < 2.5; z += .4) paint.bar([X, 61.5, z], [X, 62.2, z], .07); for (const z of [-2.6, 2.6]) paint.turn(X, z, [[.16, 61.4], [.12, 63.6], [.3, 64], [0, 65.4]], 6);
        for (const x of [-1, 1]) for (const z of [-2.2, 2.2]) { roof.tint('#59636b'); const a = X + x * 3; roof.quad(...(x > 0 ? [[a + .5, 51.4, z + 1], [a + .5, 51.4, z - 1], [a - 1.4, 54.4, z], [a - 1.4, 54.4, z]] : [[a - .5, 51.4, z - 1], [a - .5, 51.4, z + 1], [a + 1.4, 54.4, z], [a + 1.4, 54.4, z]])); }
        // four corner turrets with their spires
        for (const x of [-5, 5]) for (const z of [-9.6, 9.7]) { const a = X + x; stone.tint(PORT, .97); stone.turn(a, z, [[1.75, y0 - 2], [1.75, 21.4], [1.62, 21.9], [1.62, 38.6], [1.55, 39.2], [1.55, 45.6], [1.95, 46.2], [1.95, 46.9], [1.42, 47.1], [1.42, 52], [1.75, 52.4], [1.75, 52.9]], 8, { smooth: false, a0: PI / 8 }); plain.tint('#cdc5b2'); for (const y of [21.4, 30.3, 38.6, 42.6]) plain.turn(a, z, [[1.7, y], [1.85, y + .2], [2, y + .25], [2, y + .5], [1.7, y + .62]], 8, { smooth: false, a0: PI / 8 }); for (let i = 0; i < 8; i++) { const t = PI / 8 + i * PI / 4; for (const [r, y1, y2] of [[1.74, y0, 21.4], [1.62, 21.9, 45.6], [1.44, 47.1, 52]]) plain.bar([a + cos(t) * r, y1, z - sin(t) * r], [a + cos(t) * r, y2, z - sin(t) * r], .16); }
          glass.tint('#262d33'); for (let i = 0; i < 8; i++) { const t = i * PI / 4, c = cos(t), q = sin(t); for (const [y, h, w, r] of [[47.8, 3.4, .55, 1.33], [33, 3.2, .4, 1.52], [24, 3.2, .4, 1.52]]) { const X0 = a + c * r, Z0 = z - q * r, u = [-q * w / 2, -c * w / 2]; glass.quad([X0 - u[0], y, Z0 - u[1]], [X0 + u[0], y, Z0 + u[1]], [X0 + u[0], y + h, Z0 + u[1]], [X0 - u[0], y + h, Z0 - u[1]]); plain.bar([X0 - u[0], y + h, Z0 - u[1]], [X0, y + h + .45, Z0], .1); plain.bar([X0 + u[0], y + h, Z0 + u[1]], [X0, y + h + .45, Z0], .1); } }
          roof.tint('#69737a'); roof.turn(a, z, [[1.6, 52.9], [.9, 55.4], [0, 58.4]], 8, { smooth: false, a0: PI / 8 }); paint.tint('#c9a44a'); paint.turn(a, z, [[.08, 58], [.06, 59.2], [.2, 59.4], [0, 60]], 5); }
      }
      // the high-level walkways: two lattice boxes, and the tie between the towers
      for (const z of [-7.3, 7.4]) { const x0 = -36, x1 = 36, w = 2.05; paint.tint('#8d979c'); paint.box(x0, 44.7, z - w - .2, x1, 45.1, z + w + .2); paint.quad([x0, 45.1, z + .02], [x1, 45.1, z + .02], [x1, 45.5, z], [x0, 45.5, z]);
        for (const s of [-1, 1]) { const Z = z + s * w; paint.tint(BLUE); paint.box(x0, 40, Z - .22, x1, 40.75, Z + .22, ''); paint.box(x0, 44.2, Z - .22, x1, 44.8, Z + .22, ''); const n = 20, d = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + i * d; paint.tint(PALE_); paint.bar([x, 40.7, Z], [x + d, 44.3, Z], .16, .12); paint.bar([x, 44.3, Z], [x + d, 40.7, Z], .16, .12); if (i) { paint.tint(BLUE); paint.bar([x, 40.7, Z], [x, 44.3, Z], .2, .2); } } }
        paint.tint('#a9b4b8'); for (const [a, b, c, d] of [[x0, -5.5, -w, w], [5.5, x1, -w, w], [-5.5, 5.5, -w, -.95], [-5.5, 5.5, .95, w]]) paint.box(a, 40, z + c, b, 40.3, z + d, ''); paint.tint(BLUE); for (let x = x0 + 1.8; x < x1; x += 3.6) if (abs(x) > 5.4) paint.box(x - .1, 39.75, z - w, x + .1, 40.05, z + w, ''); }
      // decks: the side spans, then the two leaves of the opening span, with their curved undersides
      const PW = 9.4, para = (x0, x1, y0, y1) => { for (const s of [-1, 1]) { const Z = s * PW; paint.tint(DEEP); paint.bar([x0, y0 - .55, Z], [x1, y1 - .55, Z], .5, 1.5); paint.tint(DEEP); paint.bar([x0, y0 + 1.25, Z], [x1, y1 + 1.25, Z], .28, .16); const n = max(1, round(abs(x1 - x0) / 1.9)); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t); paint.tint(BLUE); paint.box(x - .1, y, Z - .12, x + .1, y + 1.36, Z + .12); paint.box(x - .15, y + 1.36, Z - .17, x + .15, y + 1.46, Z + .17, ''); if (i < n) { const X1 = lerp(x0, x1, (i + 1) / n), Y1 = lerp(y0, y1, (i + 1) / n); k.lace.tint('#e4ecef'); lace(k, [x, y + .16, Z], [X1, Y1 + .16, Z], 1.06); } } } };
      const road = (x0, x1, y0, y1) => { const q = (z0, z1, dy, c, sol = paint) => { sol.tint(c); sol.quad([x0, y0 + dy, z1], [x1, y1 + dy, z1], [x1, y1 + dy, z0], [x0, y0 + dy, z0]); }; q(-4.6, 4.6, 0, '#5c5d61', k.tar); q(-PW, -4.6, .14, '#a39e93', k.flag); q(4.6, PW, .14, '#a39e93', k.flag); for (const z of [-1, 1]) { plain.tint('#a8a297'); plain.quad(...(z > 0 ? [[x0, y0 + .15, 4.95], [x1, y1 + .15, 4.95], [x1, y1 + .15, 4.58], [x0, y0 + .15, 4.58]] : [[x0, y0 + .15, -4.58], [x1, y1 + .15, -4.58], [x1, y1 + .15, -4.95], [x0, y0 + .15, -4.95]])); plain.quad(...(z > 0 ? [[x1, y1 - .05, 4.58], [x0, y0 - .05, 4.58], [x0, y0 + .15, 4.58], [x1, y1 + .15, 4.58]] : [[x0, y0 - .05, -4.58], [x1, y1 - .05, -4.58], [x1, y1 + .15, -4.58], [x0, y0 + .15, -4.58]])); paint.tint('#a83a32'); for (const o of [4.2, 4.36]) { const a = min(z * o, z * (o + .07)), b = max(z * o, z * (o + .07)); paint.quad([x0, y0 + .012, b], [x1, y1 + .012, b], [x1, y1 + .012, a], [x0, y0 + .012, a]); } } paint.tint('#d9d7cd'); const L = x1 - x0, n = floor(L / 6); for (let i = 0; i < n; i++) { const a = i / n, b = a + 2.4 / L; paint.quad([lerp(x0, x1, a), lerp(y0, y1, a) + .02, .08], [lerp(x0, x1, b), lerp(y0, y1, b) + .02, .08], [lerp(x0, x1, b), lerp(y0, y1, b) + .02, -.08], [lerp(x0, x1, a), lerp(y0, y1, a) + .02, -.08]); } paint.tint('#434c52'); paint.quad([x0, y0 - 1.3, -PW], [x1, y1 - 1.3, -PW], [x1, y1 - 1.3, PW], [x0, y0 - 1.3, PW]); };
      const yA = 7.3; road(-30.6, 30.6, RD, RD); para(-30.6, 30.6, RD, RD); paint.tint('#1f2224'); paint.box(-.05, RD - .02, -PW, .05, RD + .012, PW); paint.tint('#4c6a7c'); for (let x = -28; x < 29; x += 3.5) paint.box(x - .14, RD - 1.75, -PW + .4, x + .14, RD - 1.25, PW - .4, '');
      for (const s of [-1, 1]) for (const [x, y] of [[8, RD], [24, RD], [60, 8.47], [78, 8.19], [96, 7.9], [114, 7.62], [130, 7.36]]) for (const e of x < 31 ? [-1, 1] : [s]) lampAt(k, e * x, y + .1, s * 7.4, 4.8);
      for (const s of [-1, 1]) { const a = [30.6, 52, 134], y = [RD, RD, yA]; for (let i = 0; i < 2; i++) { const X0 = s > 0 ? a[i] : -a[i + 1], X1 = s > 0 ? a[i + 1] : -a[i], Y0 = s > 0 ? y[i] : y[i + 1], Y1 = s > 0 ? y[i + 1] : y[i]; road(X0, X1, Y0, Y1); if (i) para(X0, X1, Y0, Y1); }
        for (const z of [-PW + .4, -3, 3, PW - .4]) { const n = 12, X = i => s * lerp(30.4, .3, i / n), Y = i => RD - 1.2 - 5.2 * (1 - i / n) ** 1.9; for (let i = 0; i < n; i++) { paint.tint(abs(z) > 5 ? BLUE : '#4c6a7c'); paint.bar([X(i), Y(i), z], [X(i + 1), Y(i + 1), z], .5, .45); if (abs(z) > 5) { paint.tint(PALE_); paint.bar([X(i), RD - 1.2, z], [X(i), Y(i), z], .22); paint.bar([X(i), Y(i), z], [X(i + 1), RD - 1.2, z], .2); } } }
        for (let x = 57; x < 134; x += 5.5) { paint.tint('#4c6a7c'); const yy = lerp(RD, yA, (x - 52) / 82); paint.box(s * x - .2, yy - 1.9, -PW, s * x + .2, yy - 1.2, PW, ''); }
        // the chains: a long stiffened link from the tower, a short one from the shore, pinned together over the deck
        for (const z of [-8.9, 8.9]) { const top = [46.6, 41.5], pin = [107, 11.4], end = [134, 20.5], link = (p, q, dip, dep, n) => { const pt = (t, o) => { const m = 4 * t * (1 - t); return [s * lerp(p[0], q[0], t), lerp(p[1], q[1], t) - dip * m + o * dep * m / 2, z]; };
            for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n; paint.tint(BLUE); paint.bar(pt(t, 1), pt(u, 1), .55, .5); paint.bar(pt(t, -1), pt(u, -1), .55, .5); paint.tint(PALE_); if (i) paint.bar(pt(t, 1), pt(t, -1), .24); paint.bar(pt(t, i % 2 ? 1 : -1), pt(u, i % 2 ? -1 : 1), .22);
              const h = pt(u, -1), X_ = abs(h[0]), yy = lerp(RD, yA, (X_ - 52) / 82); if (i + 1 < n || q === pin) { paint.tint(PALE_); if (h[1] - yy > .8 && X_ > 53) paint.bar([h[0], yy + .4, z], h, .14); } } };
          link(top, pin, 5.6, 5.4, 12); link(pin, end, .9, 2.6, 5); paint.tint(BLUE); frame(k, s * pin[0], pin[1], z, 0, () => { const disc = (r, d) => { for (let i = 0; i < 16; i++) { const a = i * PI / 8, b = (i + 1) * PI / 8, A = [cos(a) * r, sin(a) * r], B = [cos(b) * r, sin(b) * r]; for (const f of [-1, 1]) f > 0 ? paint.tri([0, 0, d], [...A, d], [...B, d]) : paint.tri([0, 0, -d], [...B, -d], [...A, -d]); paint.quad([...A, -d], [...B, -d], [...B, d], [...A, d]); } }; disc(1.15, .34); paint.tint('#c4312f'); disc(.62, .4); paint.tint(PALE_); disc(.3, .46); }); paint.bar([s * pin[0], yA, z], [s * pin[0], pin[1], z], .6); }
        // the gate on the shore, and the masonry that carries the road to the bank
        const G = 137.4 * s, gy = 22, w0 = 4.5, land = box4(min(133 * s, 163 * s), -12, max(133 * s, 163 * s), 12); stone.tint(GR, .9); stone.prism(land, wy - 8, yA - .1); stone.tint('#6d6a64'); stone.prism(box4(min(134 * s, 163 * s), -11.6, max(134 * s, 163 * s), 11.6), yA - .1, yA + .06); k.tar.tint('#5c5d61'); k.tar.quad([min(134 * s, 163 * s), yA + .1, 4.6], [max(134 * s, 163 * s), yA + .1, 4.6], [max(134 * s, 163 * s), yA + .1, -4.6], [min(134 * s, 163 * s), yA + .1, -4.6]);
        stone.tint(PORT, .94); for (const z of [[-11, -4.8], [4.8, 11]]) stone.prism(box4(G - w0, z[0], G + w0, z[1]), yA - 6, gy); stone.prism(box4(G - w0, -4.8, G + w0, 4.8), 16.4, gy, { floor: 1 }); plain.tint('#cdc5b2'); string(plain, box4(G - w0, -11, G + w0, 11), gy - .7, .7, .4); merlons(stone, box4(G - w0 - .3, -11.3, G + w0 + .3, 11.3), gy, 1.3, .9);
        roof.tint('#5d676f'); roof.at(G, 0, 0, 0, q => hip(q, -3.4, -9, 3.4, 9, gy, 28.6, .3, 4.5));
        for (const f of [-1, 1]) frame(k, G + f * w0, 0, 0, f * PI / 2, () => { const A = archPts(8.4, 8.6, 3.8, 7); stone.tint('#cfc7b4'); const B = archPts(9.6, 9.3, 4.2, 7); for (let i = 0; i + 1 < A.length; i++) { stone.quad([B[i + 1][0], yA + B[i + 1][1], .25], [A[i + 1][0], yA + A[i + 1][1], .25], [A[i][0], yA + A[i][1], .25], [B[i][0], yA + B[i][1], .25]); if (A[i][1] > 0 && A[i + 1][1] > 0) { stone.tint(PORT, .94); stone.quad([A[i + 1][0], yA + A[i + 1][1], 0], [A[i][0], yA + A[i][1], 0], [A[i][0], 16.5, 0], [A[i + 1][0], 16.5, 0]); stone.tint('#cfc7b4'); } } for (const x of [-7.8, 7.8]) { gothic(k, x, 11, 1.6, 3.6, 2); gothic(k, x, 16.6, 1.6, 3.4, 2); } for (const x of [-2, 2]) gothic(k, x, 17.4, 1.5, 3, 2); });
        for (const x of [-w0, w0]) for (const z of [-11, 11]) { stone.tint(PORT, .97); stone.turn(G + x, z, [[1.25, yA - 6], [1.25, gy], [1.5, gy + .4], [1.5, gy + 1], [1.05, gy + 1.2], [1.05, gy + 3.2]], 8, { smooth: false, a0: PI / 8 }); roof.tint('#69737a'); roof.turn(G + x, z, [[1.25, gy + 3.2], [0, gy + 6.4]], 8, { smooth: false, a0: PI / 8 }); }
      }
      if (k.night) { glow.tint('#ffe2b0', 2); for (const s of [-1, 1]) for (const z of [-9, 9]) for (let x = 56; x < 130; x += 18) glow.box(s * x - .2, RD + 3.4, z - .2, s * x + .2, RD + 3.9, z + .2, ''); }
    });
    // the approaches: a walled ramp down from each gate to the street
    for (const s of [-1, 1]) { const W = (u, v) => [TB.x + u * cos(TB.ry) + v * sin(TB.ry), TB.z - u * sin(TB.ry) + v * cos(TB.ry)], U0 = 162.6, U1 = 238, n = 12, G = u => max(...[-9.6, -4.7, 0, 4.7, 9.6].map(v => k.H(...W(s * u, v)))) + .14, end = G(U1), prof = u => { const t = (u - U0) / (U1 - U0); return max(lerp(7.3, end, t * t * (3 - 2 * t)), G(u)); };
      for (let i = 0; i < n; i++) { const a = lerp(U0, U1, i / n), b = lerp(U0, U1, (i + 1) / n), ya = prof(a), yb = prof(b), P = (u, v, y) => { const q = W(s * u, v * s); return [q[0], y, q[1]]; }, Q = (sol, v0, v1, dy) => sol.quad(P(a, v1, ya + dy), P(b, v1, yb + dy), P(b, v0, yb + dy), P(a, v0, ya + dy));
        k.tar.tint('#5c5d61'); Q(k.tar, -4.7, 4.7, 0); k.flag.tint('#a39e93'); Q(k.flag, -9.6, -4.7, .14); Q(k.flag, 4.7, 9.6, .14); plain.tint('#a8a297'); for (const v of [-4.7, 4.7]) plain.bar(P(a, v, ya + .06), P(b, v, yb + .06), .24, .2);
        if (i % 1 === 0) { paint.tint('#d9d7cd'); const m = lerp(a, b, .4), ym = lerp(ya, yb, .4); paint.quad(P(a, .08, ya + .015), P(m, .08, ym + .015), P(m, -.08, ym + .015), P(a, -.08, ya + .015)); }
        for (const e of [-1, 1]) { stone.tint(GR); const v = 9.9 * e, f = [P(a, v, min(ya, k.H(...W(s * a, v * s))) - 2), P(b, v, min(yb, k.H(...W(s * b, v * s))) - 2), P(b, v, yb + 1.05), P(a, v, ya + 1.05)]; stone.quad(...(e > 0 ? f : [f[1], f[0], f[3], f[2]])); const g = [P(b, 9.6 * e, yb), P(a, 9.6 * e, ya), P(a, 9.6 * e, ya + 1.05), P(b, 9.6 * e, yb + 1.05)]; stone.quad(...(e > 0 ? g : [g[1], g[0], g[3], g[2]])); plain.tint('#c3bcac'); plain.bar(P(a, 9.75 * e, ya + 1.12), P(b, 9.75 * e, yb + 1.12), .46, .16); } }
      for (const u of [172, 196, 220]) for (const v of [-8.4, 8.4]) { const q = W(s * u, v); lampAt(k, q[0], prof(u) + .1, q[1], 4.8); } }
    // trims for whatever else would run through it
    for (const b of k.B) { const c = rect(b.ring), [u, v] = c ? k.onBridge(c.x, c.z) : [999, 0]; if (abs(u) < 148 && abs(v) < 31 || abs(u) < 236 && b.ring.some(p => { const w = k.onBridge(...p); return abs(w[0]) < 236 && abs(w[1]) < 9.5; })) (k.done = k.done || []).push(b.i); }
    k.offBridge = d => { const p = d.l[floor(d.l.length / 2)], q = d.l[0], e = d.l[d.l.length - 1]; return [p, q, e].filter(v => { const [u, w] = k.onBridge(...v); return abs(u) < 236 && abs(w) < 22; }).length > 1; };
  }

  // ---------------------------------------------------------------- classical buildings
  // Walls of dressed stone round a ring: rows of sash windows in their frames, string courses, a cornice, and on the grander
  // sides (giant) an order of pilasters through the upper floors. o.rows: [sill, height, width].
  function classic(k, ring, y0, H, o = {}) {
    const { stone, plain, sash } = k, col = o.col || '#cbc0a9', bay = o.bay || 3.7, rows = o.rows || [[1.3, 2.7, 1.25], [5.4, 3.5, 1.3], [10.6, 1.9, 1.25]], hide = o.hide || (() => false);
    stone.tint(col, .97); stone.prism(ring, y0 - 3, y0 + H, { open: 1 }); k.paint.tint('#7f8385'); k.paint.flat(ring, y0 + H, o.holes); for (const q of o.holes || []) stone.prism(q, y0 - 3, y0 + H, { open: 1 });
    for (const R of [ring, ...(o.holes || [])]) R.forEach((a, i) => {
      const b = R[(i + 1) % R.length], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.2) return; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (hide(mx + nx * .6, mz + nz * .6)) return;
      frame(k, b[0], y0, b[1], atan2(nx, nz), () => {        // along the wall from b to a, outward +z
        const lo = o.over ? o.over(mx, mz) : 0, grand = !lo && o.giant && o.giant(nx, nz, L, mx, mz), n = L < bay * .55 || o.blank && o.blank(mx, mz) ? 0 : max(1, round((L - .8) / bay)), d = L / max(1, n); plain.tint(col, 1.06); plain.box(-.2, H - 1.35, 0, L + .2, H - .95, .22, ''); for (let j = 0, m = round(L / .9); j < m; j++) { const x = (j + .5) * L / m; plain.box(x - .16, H - .72, .4, x + .16, H - .45, .7, 't'); } plain.box(-.35, H - .95, 0, L + .35, H - .45, .4, ''); plain.box(-.6, H - .45, 0, L + .6, H - .1, .75, ''); if (!lo) { plain.box(-.1, 4.3, 0, L + .1, 4.65, .2, ''); plain.box(0, -.2, 0, L, .7, .16, 'b'); }
        if (o.rail !== false) { plain.box(-.1, H, -.45, L + .1, H + .25, .1); plain.box(-.1, H + .95, -.45, L + .1, H + 1.2, .1, ''); const m = round(L / .62); for (let j = 0; j < m; j++) { const x = (j + .5) * L / m; plain.box(x - .1, H + .25, -.28, x + .1, H + .95, -.08, 'bt'); } }
        for (let j = 0; j < n; j++) { const x = (j + .5) * d; for (const [y, h, w] of rows) { if (y + h > H - 1 || y < lo) continue; plain.tint(col, 1.08); const e = .2; plain.box(x - w / 2 - e, y - .22, 0, x + w / 2 + e, y, .24, ''); plain.box(x - w / 2 - e, y, 0, x - w / 2, y + h, .24, 'b'); plain.box(x + w / 2, y, 0, x + w / 2 + e, y + h, .24, 'b'); plain.box(x - w / 2 - e, y + h, 0, x + w / 2 + e, y + h + e, .24, ''); plain.box(x - .13, y + h - .02, 0, x + .13, y + h + e + .12, .32, ''); if (h > 3) plain.box(x - w / 2 - .4, y + h + .3, 0, x + w / 2 + .4, y + h + .5, .34, '');
            sash.tint(k.night ? '#ffffff' : '#ffffff'); sash.quad([x - w / 2, y, .04], [x + w / 2, y, .04], [x + w / 2, y + h, .04], [x - w / 2, y + h, .04], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
          if (grand && j) { const X = j * d; plain.tint(col, 1.07); plain.box(X - .55, 4.65, 0, X + .55, 5.2, .5); plain.box(X - .42, 5.2, 0, X + .42, H - 1.9, .36); plain.box(X - .6, H - 1.9, 0, X + .6, H - .95, .55, ''); } }
        if (grand) for (const X of [.5, L - .5]) { plain.tint(col, 1.07); plain.box(X - .5, 4.65, 0, X + .5, H - .95, .36); }
        if (grand && o.pediment && o.pediment(nx, nz, L) && L > 11 && L < 30) { const w = min(L, 15) / 2, m = L / 2; plain.tint(col, 1.05); plain.box(m - w, H - .1, -.5, m + w, H + .3, .8, ''); plain.tri([m - w, H + .3, .8], [m + w, H + .3, .8], [m, H + .3 + w * .42, .8]); plain.quad([m + w, H + .3, .8], [m + w, H + .3, -4], [m, H + .3 + w * .42, -4], [m, H + .3 + w * .42, .8]); plain.quad([m - w, H + .3, -4], [m - w, H + .3, .8], [m, H + .3 + w * .42, .8], [m, H + .3 + w * .42, -4]); }
      });
    });
  }
  // A Doric column (r at the foot, h tall): base, shaft with its swelling, capital.
  function column(s, x, z, y, r, h, seg = 12) { s.box(x - r * 1.35, y, z - r * 1.35, x + r * 1.35, y + r * .3, z + r * 1.35); s.turn(x, z, [[r * 1.3, y + r * .3], [r * 1.36, y + r * .42], [r * 1.3, y + r * .54], [r * 1.08, y + r * .62], [r, y + r * .8], [r * .98, y + h * .4], [r * .84, y + h - r * 1.5], [r * .93, y + h - r * 1.45], [r * .93, y + h - r * 1.35], [r * .84, y + h - r * 1.3], [r * .84, y + h - r * .9], [r * .95, y + h - r * .8], [r * 1.2, y + h - r * .45]], seg); s.box(x - r * 1.25, y + h - r * .4, z - r * 1.25, x + r * 1.25, y + h, z + r * 1.25, ''); }
  function leadRoof(k, ring, y, rise, d = 5.5) { const q = rect(ring); k.paint.tint('#80858a'); if (q && abs(area(ring)) / q.A > .74) { const e = 1.1, w = q.w - e, l = q.l - e; if (w > 1.5) k.paint.at(q.x, 0, q.z, -atan2(q.s, q.c), s => hip(s, -l, -w, l, w, y + .1, y + rise, max(.1, l - w), .2)); return; } let i = null; const b = inset(ring, 1) || ring; while (d > .8 && !(i = inset(b, d))) d *= .7; if (!i) return; b.forEach((a, j) => { const m = (j + 1) % b.length, c = b[m]; k.paint.quad([c[0], y, c[1]], [a[0], y, a[1]], [i[j][0], y + rise, i[j][1]], [i[m][0], y + rise, i[m][1]]); }); k.paint.flat(i, y + rise); }

  // One of the twin domes: a square lobby, a drum ringed with paired columns, the leaded dome and its open lantern.
  function dome(k, x, z, y, ry) {
    const { stone, plain, paint, glass } = k, roof = paint; frame(k, x, 0, z, ry, () => {
      stone.tint('#cdc3ad'); stone.prism(box4(-6.9, -6.9, 6.9, 6.9), y - 4, y + 1.2); stone.turn(0, 0, [[6.8, y + 1.2], [6.8, y + 2.6], [6.6, y + 2.8], [4.9, y + 2.8], [4.9, y + 10.4]], 32);
      for (let i = 0; i < 16; i++) { const g = floor(i / 2), a = g * PI / 4 + (i % 2 ? .17 : -.17) + PI / 8; plain.tint('#cdc3ad'); column(plain, cos(a) * 6.05, sin(a) * 6.05, y + 2.8, .43, 6.5, 14); }
      for (let i = 0; i < 8; i++) { const a = i * PI / 4; frame(k, cos(a) * 4.88, y + 3.9, -sin(a) * 4.88, a + PI / 2, () => { const A = archPts(1.7, 4.9, .85, 6, 1), B = archPts(2.3, 5.25, 1.15, 6, 1); glass.tint(k.night ? '#4a4030' : '#2b343b'); face(glass, A, .12); plain.tint('#d3cab5'); for (let j = 0; j + 1 < A.length; j++) { plain.quad([B[j + 1][0], B[j + 1][1], .24], [A[j + 1][0], A[j + 1][1], .24], [A[j][0], A[j][1], .24], [B[j][0], B[j][1], .24]); plain.quad([A[j + 1][0], A[j + 1][1], .24], [A[j + 1][0], A[j + 1][1], .1], [A[j][0], A[j][1], .1], [A[j][0], A[j][1], .24]); plain.quad([B[j][0], B[j][1], -.1], [B[j][0], B[j][1], .24], [B[j + 1][0], B[j + 1][1], .24], [B[j + 1][0], B[j + 1][1], -.1]); } plain.box(-1.3, -.25, -.1, 1.3, 0, .34); paint.tint('#e9e6dc'); for (const x of [-.29, .29]) paint.box(x - .03, 0, .12, x + .03, 4.6, .17, 'b'); for (let v = .7; v < 4.6; v += .7) paint.box(-.85, v, .12, .85, v + .05, .17, ''); }); }
      plain.tint('#d0c6b0'); plain.turn(0, 0, [[4.9, y + 9.2], [6.7, y + 9.2], [6.7, y + 10], [7, y + 10.2], [7, y + 10.6], [6.2, y + 10.7], [5.7, y + 10.8], [5.7, y + 12.3], [5.95, y + 12.5], [5.6, y + 12.7]], 32);
      const D = [[5.6, y + 12.7], [5.55, y + 14], [5.2, y + 15.6], [4.5, y + 17.2], [3.4, y + 18.6], [2.2, y + 19.5], [1.5, y + 19.8]]; roof.tint('#868c90'); roof.turn(0, 0, D, 32); roof.tint('#999fa2'); for (let i = 0; i < 16; i++) { const a = i * PI / 8; for (let j = 0; j + 1 < D.length; j++) roof.bar([cos(a) * D[j][0], D[j][1], sin(a) * D[j][0]], [cos(a) * D[j + 1][0], D[j + 1][1], sin(a) * D[j + 1][0]], .28, .22); }
      plain.tint('#cdc3ad'); plain.turn(0, 0, [[1.7, y + 19.6], [1.7, y + 20.3], [1.5, y + 20.4]], 12); for (let i = 0; i < 8; i++) { const a = i * PI / 4; plain.turn(cos(a) * 1.25, sin(a) * 1.25, [[.2, y + 20.3], [.18, y + 23]], 6); } plain.turn(0, 0, [[0, y + 23], [1.7, y + 23], [1.7, y + 23.4], [1.2, y + 23.6]], 12); roof.tint('#868c90'); roof.turn(0, 0, [[1.2, y + 23.5], [1, y + 24.3], [.4, y + 25], [.2, y + 26]], 12); paint.tint('#c9a44a'); paint.turn(0, 0, [[.08, y + 26], [.32, y + 26.3], [.32, y + 26.7], [.06, y + 27], [.04, y + 29.4]], 8); paint.box(-.9, y + 28.6, -.03, .9, y + 28.9, .03, '');
    });
  }
  // The Old Royal Naval College (Wren, Webb and others): four courts about a grand axis that runs from the river to the
  // Queen's House. The plan is the map's; storey heights are estimated from the number of storeys.
  const AX = [.477, .879], AC = [.879, -.477];     // along the axis (away from the river), across it (east)
  function navalCollege(k) {
    const { D, stone, plain, H } = k, W = D.wing.map(([n, rf, lev, , , , , , r]) => ({ n, rf, lev, r: wind(pts(r)) })), tall = l => ({ 2: 8.7, 3: 14.4, 4: 16.6, 5: 18.6, 6: 20.4 })[l] || 15, own = W.filter(w => w.n !== 'queenshouse');
    const across = p => p[0] * AC[0] + p[1] * AC[1], along = p => p[0] * AX[0] + p[1] * AX[1], xz = (u, v) => [u * AX[0] + v * AC[0], u * AX[1] + v * AC[1]];
    const river = (nx, nz, L) => nx * AX[0] + nz * AX[1] < -.8 && L > 8, sides = (nx, nz, L) => river(nx, nz, L) || nx * AX[0] + nz * AX[1] > .8 && L > 12 || abs(nx * AC[0] + nz * AC[1]) > .9 && L > 14;
    for (const w of own) {
      const h = tall(w.lev), other = (x, z) => own.some(q => q !== w && tall(q.lev) >= h - 1 && inside(q.r, x, z)), base = min(...w.r.map(p => H(...p)));
      if (w.lev === 2) {                         // the colonnades facing each other across the axis
        const west = w.n === 'kingwilliam', e = west ? 28.9 : 62.7, back = west ? 24.3 : 67.3, base = max(...[-10, 10, 30, 50, 70, 84].map(u => H(...xz(u, west ? e + 1.5 : e - 1.5)))) - .12, body = west ? clip(w.r, AC[0], AC[1], back) : clip(w.r, -AC[0], -AC[1], -back);
        classic(k, wind(body), base, h - .2, { rows: [[1.35, 3.1, 1.4]], bay: 3.7, hide: other, rail: false, blank: (x, z) => abs(across([x, z]) - back) < .6 }); const us = w.r.filter(p => abs(across(p) - e) < 1.2).map(along), u0 = min(...us), u1 = max(...us), ry = -atan2(AX[1], AX[0]), mid = xz(0, (e + back) / 2), s = west ? 1 : -1;
        (k.walks = k.walks || []).push({ x: mid[0], y: base, z: mid[1], ry, u0, u1, d: abs(e - back) / 2, f: west ? -1 : 1 });
        frame(k, mid[0], base, mid[1], ry, () => { const d = abs(e - back) / 2, f = west ? -1 : 1;       // local x along the axis, z across (west side: the open face is -z)
          stone.tint('#b9b2a2'); stone.box(u0, -3.4, -d - .4, u1, .35, d + .4); plain.tint('#cbc0a9'); plain.box(u0 - .3, 6.5, -d - .25, u1 + .3, 7.5, d + .25, ''); plain.box(u0 - .6, 7.5, -d - .7, u1 + .6, 7.9, d + .7, ''); plain.box(u0 - .3, 7.9, -d, u1 + .3, 8.1, d); const zf = f * (d - .55), n = round((u1 - u0) / 3.7);
          for (let i = 0; i <= n; i++) { const x = lerp(u0 + .9, u1 - .9, i / n); for (const o of [-.62, .62]) { column(plain, x + o, zf, 1.3, .39, 5.2, 24); } plain.box(x - .9, 8.1, zf - .3, x + .9, 9.5, zf + .3); }
          plain.box(u0, 9.15, zf - .25, u1, 9.4, zf + .25, ''); for (let x = u0 + .3; x < u1; x += .62) plain.box(x, 8.1, zf - .1, x + .2, 9.15, zf + .1, 'bt'); });
        continue;
      }
      if (w.lev === 6) continue;
      const attic = w.lev >= 4 ? [[1.2, 2.6, 1.25], [5.4, 3.7, 1.35], [10.9, 2, 1.25], [14, 1.3, 1.1]] : [[1.2, 2.6, 1.25], [5.4, 3.5, 1.35], [10.4, 1.7, 1.2]];
      classic(k, w.r, base, h, { rows: attic, over: (x, z) => { const u = along([x, z]), v = across([x, z]); return u > -20 && u < 90 && (abs(v - 24.3) < 1 || abs(v - 67.3) < 1) ? 10 : 0; }, hide: other, giant: sides, pediment: river }); leadRoof(k, w.r, base + h, 3.4);
    }
    dome(k, 14, -11.5, 18.2, .498); dome(k, 63.5, -38, 18.2, .498);
    for (const b of k.mark('queenanne')) { classic(k, b.ring, b.y, 16, { holes: b.holes, rows: [[1.2, 2.6, 1.25], [5.4, 3.6, 1.35], [10.8, 1.9, 1.25]], giant: sides, pediment: river });
      // its roofs, wing by wing: the two long ranges and the ranges between them
      for (const [u0, u1, v0, v1] of [[-116, -27.2, 86.8, 104.4], [-116, -27.2, 121.6, 134.6], [-115.6, -100.2, 100, 126], [-42.8, -27.6, 100, 126]]) { const c = xz((u0 + u1) / 2, (v0 + v1) / 2); if (!inside(b.ring, ...c)) continue; k.paint.tint('#80858a'); k.paint.at(c[0], 0, c[1], -atan2(AX[1], AX[0]), s => { const l = (u1 - u0) / 2 - 1, w = (v1 - v0) / 2 - 1; hip(s, -l, -w, l, w, b.y + 16.1, b.y + 19.4, max(.2, l - w), max(.2, w - l)); }); } }
    for (const b of k.mark('queenshouse')) { classic(k, b.ring, b.y, 12.2, { holes: b.holes, col: '#ebe8df', bay: 4.6, rows: [[1.2, 2.2, 1.2], [6.2, 3.4, 1.35]] }); }
    for (const b of k.B) { const q = b.kind === 'civic' && !b.holes.length && rect(b.ring); if (q && hypot(q.x - 156, q.z - 190) < 170 && hypot(q.x - 156, q.z - 190) > 30 && abs(area(b.ring)) > 300 && b.r < 20) { classic(k, b.ring, b.y, 11.5, { col: '#d8d2c2', bay: 4.2, rows: [[1.2, 2.8, 1.3], [5.6, 3.2, 1.3]] }); (k.done = k.done || []).push(b.i); } }
    // the open colonnades either side of the Queen's House
    for (const b of k.B) { if (b.kind !== 'roof') continue; const q = rect(b.ring); if (!q || q.l < 12 || q.w > 6 || hypot(q.x - 156, q.z - 190) > 130) continue; const n = round(q.l * 2 / 3); for (let i = 0; i <= n; i++) for (const v of [-1, 1]) { const u = lerp(-q.l + .5, q.l - .5, i / n), w = v * (q.w - .5); plain.tint('#e2ddd0'); column(plain, q.x + q.c * u - q.s * w, q.z + q.s * u + q.c * w, b.y, .32, max(2.4, b.e - .5), 12); } }
    { const [x, z] = xz(-72, 45.7), y = H(x, z); frame(k, x, y, z, -atan2(AX[1], AX[0]), () => { plain.tint('#bdb6a6'); plain.prism(oct(0, 0, 3.4), -.6, .22); plain.prism(oct(0, 0, 2.8), .22, .44); plain.tint('#d6cfbf'); plain.box(-.95, .44, -.95, .95, .9, .95); plain.box(-.75, .9, -.75, .75, 2.9, .75); plain.box(-.95, 2.9, -.95, .95, 3.2, .95, ''); plain.tint('#cfc9bb'); plain.turn(0, 0, [[.5, 3.2], [.52, 3.5], [.4, 4.2], [.36, 4.7], [.42, 5.1], [.4, 5.4], [.13, 5.6], [.13, 5.7], [.17, 5.8], [.16, 5.98], [0, 6.1]], 14); }); }      // George II, worn smooth: only its outline
    k.done = (k.done || []).concat(['kingcharles', 'queenanne', 'kingwilliam', 'queenmary', 'queenshouse'].flatMap(n => D.mark[n] || []));
  }
  // The clipper Cutty Sark in her dry dock, under her glass skirt.
  function cuttySark(k) {
    const b = k.mark('cuttysark')[0]; if (!b) return; const q = rect(b.ring), { paint, glass, stone } = k; k.done = (k.done || []).concat(k.B.filter(c => { const p = c.ring[0], u = (p[0] - q.x) * q.c + (p[1] - q.z) * q.s, v = -(p[0] - q.x) * q.s + (p[1] - q.z) * q.c; return abs(u) < q.l + 9 && abs(v) < q.w + 6; }).map(c => c.i));
    // the sharper end of her outline is the bow
    const wide = s => { const v = b.ring.map(p => [((p[0] - q.x) * q.c + (p[1] - q.z) * q.s) * s, (p[0] - q.x) * -q.s + (p[1] - q.z) * q.c]).filter(p => p[0] > q.l * .72).map(p => p[1]); return v.length ? max(...v) - min(...v) : 0; }, bow = wide(1) <= wide(-1) ? 1 : -1, y = b.y;
    frame(k, q.x, y, q.z, -atan2(q.s, q.c) + (bow > 0 ? 0 : PI), () => {
      const L = 32, st = [], N = 22; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, f = t > 0 ? 1 - t ** 2.6 : 1 - (-t) ** 4 * .55, sheer = 6.6 + 1.5 * t * t + (t > 0 ? .5 * t : 0); st.push([t * L, f * 5.4, sheer]); }
      const P = (i, a) => { const [x, w, h] = st[i], c = [[.12, -3.6], [.7, -2.4], [.97, 0], [1, 3], [.97, h], [.97, h + 1]][a]; return [x + (i === N ? a * .35 : 0), c[1], w * c[0]]; };
      for (let i = 0; i < N; i++) for (let a = 0; a < 5; a++) { paint.tint(a < 2 ? '#a5793f' : a === 4 ? '#e9e4d2' : '#191a1c'); const m = p => [p[0], p[1], -p[2]]; paint.quad(P(i, a), P(i + 1, a), P(i + 1, a + 1), P(i, a + 1)); paint.quad(m(P(i + 1, a)), m(P(i, a)), m(P(i, a + 1)), m(P(i + 1, a + 1))); }
      paint.tint('#9a7e55'); for (let i = 0; i < N; i++) { const a = P(i, 4), c = P(i + 1, 4); paint.quad(a, c, [c[0], c[1], -c[2]], [a[0], a[1], -a[2]]); } paint.tint('#191a1c'); { const a = P(0, 1), c = P(0, 5); paint.quad([a[0], a[1], -a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [c[0], c[1], -c[2]]); }
      paint.tint('#c9a44a'); for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = P(i, 4), c = P(i + 1, 4); paint.bar([a[0], a[1] - .5, (a[2] + .05) * s], [c[0], c[1] - .5, (c[2] + .05) * s], .1, .14); }
      paint.tint('#e6e0cf'); paint.box(-24, 7.2, -2.4, -17, 9.4, 2.4); paint.box(2, 7, -2.6, 10, 9.2, 2.6); paint.box(16, 7.4, -2, 20, 9.4, 2);
      // the skirt: glass from the hull at the waterline to the ground round the dock
      glass.tint('#8fb0bd'); const g = i => { const [x, w] = st[i]; return [[x * 1.02, 2.8, w + .1], [x * 1.12, .7, w + 4.6]]; }; for (let i = 0; i < N; i++) { const [a, c] = g(i), [d, e] = g(i + 1), m = p => [p[0], p[1], -p[2]]; glass.quad(c, e, d, a); glass.quad(m(e), m(c), m(a), m(d)); paint.tint('#d7dbdc'); paint.bar(a, c, .1); paint.bar(m(a), m(c), .1); }
      stone.tint('#8d897f'); for (let i = 0; i < N; i++) { const c = g(i)[1], e = g(i + 1)[1]; for (const s of [1, -1]) stone.bar([c[0], .3, c[2] * s], [e[0], .3, e[2] * s], .5, .9); }
      // masts, yards and standing rigging
      for (const [x, h, w] of [[15.5, 40, 1], [-1.5, 46.5, 1.06], [-17.5, 34, .8]]) { paint.tint('#d8cba6'); paint.turn(x, 0, [[.45, 6], [.4, 20], [.28, h * .62]], 8); paint.tint('#6b4a2c'); paint.turn(x - .3, 0, [[.25, h * .56], [.12, h * .86], [.04, h]], 6); [[.33, 11.6], [.5, 10], [.62, 9], [.75, 7], [.86, 5.2]].forEach(([f, l]) => { paint.tint('#1d1c1b'); paint.bar([x + .5, h * f, -l * w], [x + .5, h * f, l * w], .3); paint.tint('#e2ddcc'); }); paint.tint('#2b2926'); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) paint.bar([x - 2.2 + j, 8, s * 5], [x, h * .58, s * .3], .06); paint.bar([x, h * .97, 0], [x + 15, max(9, h * .55), 0], .06); }
      paint.tint('#d8cba6'); paint.bar([31, 8.4, 0], [45, 13, 0], .5); paint.tint('#2b2926'); paint.bar([45, 13, 0], [15.5, 39, 0], .06); paint.bar([40, 11.5, 0], [15.5, 25, 0], .06); paint.bar([15.5, 39, 0], [-1.5, 45, 0], .05); paint.bar([-1.5, 45, 0], [-17.5, 33, 0], .05);
    });
  }
  // HMS Belfast, moored above the bridge since 1971.
  function belfast(k) {
    const b = k.mark('belfast')[0]; if (!b) return; const q = rect(b.ring), p = k.paint, wy = k.D.water; k.done = (k.done || []).concat([b.i]);
    frame(k, q.x, wy, q.z, -atan2(q.s, q.c) + (q.c > 0 ? PI : 0), () => { const L = 93.5, N = 24, w = t => 9.6 * (t > 0 ? (1 - t ** 2.4) ** .8 : (1 - (-t) ** 5) ** .7 * .97), d = t => t > .25 ? 8 + 1.8 * (t - .25) : t > -.45 ? 8 : 5.6, G = ['#7f8c93', '#6b7a83'];
      const P = i => { const t = i / N * 2 - 1; return [t * L, w(t), d(t)]; }; for (let i = 0; i < N; i++) { const a = P(i), c = P(i + 1); for (const s of [1, -1]) { const A = [a[0], -2, a[1] * .86 * s], B = [c[0], -2, c[1] * .86 * s], C = [c[0] + (i === N - 1 ? 3 : 0), c[2], c[1] * s], D = [a[0], a[2], a[1] * s]; p.tint(i % 7 < 3 ? G[0] : G[1]); s > 0 ? p.quad(A, B, C, D) : p.quad(B, A, D, C); } p.tint('#8a7a5f'); const y = max(a[2], c[2]) - .02; p.quad([a[0], y, a[1]], [c[0], y, c[1]], [c[0], y, -c[1]], [a[0], y, -a[1]]); }
      const B = (x0, x1, w, y0, y1, c = G[0]) => { p.tint(c); p.box(x0, y0, -w, x1, y1, w); }; B(-38, 40, 6.6, 5.6, 11); B(12, 34, 6, 11, 14.5, G[1]); B(18, 32, 5, 14.5, 18.5); B(21, 30, 4, 18.5, 22, G[1]); B(-34, -16, 5.4, 11, 14); B(-28, -19, 3.6, 14, 18, G[1]); p.tint('#26292b'); p.box(20.8, 20, -4.05, 30.1, 21, 4.05);
      for (const x of [8, -12]) { p.tint(G[0]); p.turn(x, 0, [[3, 11], [2.7, 24.5]], 14); p.tint('#1c1d1e'); p.turn(x, 0, [[2.75, 23], [2.75, 25], [0, 25]], 14); }
      for (const x of [16, -18]) { p.tint(G[1]); p.bar([x, 14, 0], [x, 39, 0], .5); for (const s of [-1, 1]) p.bar([x - 5, 13, s * 3], [x, 32, 0], .36); p.bar([x, 34, -5], [x, 34, 5], .22); p.box(x - 1.2, 30, -1.2, x + 1.2, 32, 1.2, ''); }
      for (const [x, y, f] of [[62, 8.8, 1], [50, 11.4, 1], [-49, 11.2, -1], [-62, 6, -1]]) { p.tint(G[0]); if (y > 10) p.turn(x, 0, [[4.4, 6], [4.4, y]], 14); p.box(x - 4.2, y, -4, x + 4, y + 2.7, 4); p.tint(G[1]); for (const z of [-1.9, 0, 1.9]) p.bar([x + 3.5 * f, y + 1.6, z], [x + 13 * f, y + 3.4, z], .42); } });
  }
  // The former City Hall (2002): a leaning, rounded glass drum on the south bank.
  function cityHall(k) { const b = k.mark('cityhall')[0]; if (!b) return; k.done = (k.done || []).concat([b.i]); const c = b.ring.reduce((a, p) => [a[0] + p[0] / b.ring.length, a[1] + p[1] / b.ring.length], [0, 0]), g = new Solid().tint('#8ba3ad'), pr = [[17, 0], [21, 6], [23, 13], [23.2, 20], [21.6, 28], [18, 35], [12.5, 41], [6, 44.4], [0, 45.4]]; g.turn(0, 0, pr, 40); for (let i = 0; i < g.p.length; i += 3) { g.p[i + 2] += (g.p[i + 1] / 45) ** 1.1 * 13 - 4; g.p[i] += c[0]; g.p[i + 1] += b.y; g.p[i + 2] += c[1]; } for (const n of ['p', 'n', 'u', 'c']) for (const v of g[n]) k.glass[n].push(v);
    k.paint.tint('#c4cccf'); for (let j = 1; j < 11; j++) { const y = j * 4.1, i = pr.findIndex(p => p[1] > y), r = lerp(pr[i - 1][0], pr[i][0], (y - pr[i - 1][1]) / (pr[i][1] - pr[i - 1][1])) + .06, z = (y / 45) ** 1.1 * 13 - 4; for (let a = 0; a < 40; a++) { const t = a / 40 * 2 * PI, u = (a + 1) / 40 * 2 * PI; k.paint.bar([c[0] + cos(t) * r, b.y + y, c[1] + z + sin(t) * r], [c[0] + cos(u) * r, b.y + y, c[1] + z + sin(u) * r], .16, .42); } } }
  // The Tower of London: plain walls of ragstone, crenellated, and the White Tower's four capped turrets.
  function towerOfLondon(k) {
    const w = k.mark('whitetower')[0]; if (!w) return; const m = rect(w.ring), { stone, roof, paint, glass } = k; k.done = k.done || [];
    for (const b of k.B) { const c = rect(b.ring); if (!c || hypot(c.x - m.x, c.z - m.z) > 155 || b === w ) continue; if (b.kind !== 'civic' || abs(area(b.ring)) > 900) { b.tone = ['#a89f8a', '#b3a88e', '#9c8b70'][b.i % 3]; b.e = min(b.e, abs(area(b.ring)) > 900 ? 13 : 8); b.r = min(b.r, b.e + 2.5); continue; } k.done.push(b.i); stone.tint('#a89f8a', .95); const h = max(7, b.e); stone.prism(b.ring, b.y - 3, b.y + h); merlons(stone, b.ring, b.y + h, 1.1, 1, .5); }
    k.done.push(w.i); stone.tint('#cbc3ae'); const y = w.y, r = box4(-m.l, -m.w, m.l, m.w); frame(k, m.x, 0, m.z, -atan2(m.s, m.c), () => { stone.prism(r, y - 2, y + 25); merlons(stone, r, y + 25, 1.6, 1.4, .6); roof.tint('#7f888c'); hip(roof, -m.l + 2, -m.w + 2, m.l - 2, m.w - 2, y + 25.1, y + 27.4, m.l - 8, .3);
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x * (m.l - 1.4), Z = z * (m.w - 1.4); stone.tint('#cbc3ae'); stone.prism(box4(X - 2.9, Z - 2.9, X + 2.9, Z + 2.9), y - 2, y + 31.5); merlons(stone, box4(X - 2.9, Z - 2.9, X + 2.9, Z + 2.9), y + 31.5, 1.1, 1, .4); roof.tint('#7f888c'); roof.turn(X, Z, [[2.4, y + 31.6], [2.5, y + 33], [1.9, y + 34.6], [.7, y + 35.8], [.15, y + 37.4]], 12); paint.tint('#c9a44a'); paint.turn(X, Z, [[.06, y + 37], [.05, y + 40]], 4); paint.box(X, y + 39, Z - .03, X + 1, y + 39.6, Z + .03, ''); }
      for (const [L, W, a] of [[m.l, m.w, 0], [m.w, m.l, PI / 2], [m.l, m.w, PI], [m.w, m.l, -PI / 2]]) frame(k, sin(a) * W, 0, cos(a) * W, a, () => { stone.tint('#b8b09b'); const n = max(3, round(2 * L / 6)); for (let i = 0; i <= n; i++) { const x = lerp(-L + 3, L - 3, i / n); stone.box(x - .5, y, 0, x + .5, y + 24, .35); if (i < n) for (const q of [8.5, 14.5, 19.6]) { const X = x + (L - 3) / n; glass.tint('#2a3035'); face(glass, archPts(1.2, 2.8, .6, 4, 1).map(p => [p[0] + X, p[1] + y + q]), .06); stone.tint('#e0d9c6'); stone.box(X - .8, y + q - .2, 0, X + .8, y + q, .2, ''); stone.tint('#b8b09b'); } } }); });
  }
  // Free-standing walls: the Tower's curtain, park and dock walls, railings.
  function walls(k, o = {}) { const { D, H, stone, brick, paint } = k; for (const [kind, h, l] of D.wall) { const P = pts(l), rail = kind === 'fence' || kind === 'railing', big = kind === 'city_wall'; if (hypot(P[0][0] - k.at[0], P[0][1] - k.at[1]) > (rail ? 260 : 700)) continue;
    for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(L / 12)); for (let j = 0; j < n; j++) { const p = [lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)], q = [lerp(a[0], b[0], (j + 1) / n), lerp(a[1], b[1], (j + 1) / n)]; if (k.onBridge && [p, q].some(e => { const [u, v] = k.onBridge(...e); return abs(u) < 240 && abs(v) < 10.5; })) continue; const y = min(H(...p), H(...q)), t = big ? 1 : .22, l_ = L / n, ry = -atan2(q[1] - p[1], q[0] - p[0]), hh = h / 10 + abs(H(...p) - H(...q)) / 2;
      if (rail) { paint.tint('#1d2120'); paint.at(p[0], y, p[1], ry, s => { s.box(0, hh - .12, -.03, l_, hh - .06, .03); s.box(0, .15, -.03, l_, .2, .03); for (let x = 0; x < l_; x += .55) s.box(x - .02, 0, -.02, x + .02, hh, .02, 'b'); }); }
      else { const s = big ? stone : brick; s.tint(big ? '#a89f8a' : '#84694c'); s.at(p[0], y, p[1], ry, w => { w.box(0, -1, -t, l_, hh, t); if (big) for (let x = 1; x < l_ - 1; x += 2.2) w.box(x - .6, hh, -t, x + .6, hh + 1, -t + .5); }); if (!big) { stone.tint('#a59d8c'); stone.at(p[0], y, p[1], ry, w => w.box(0, hh, -t - .06, l_, hh + .1, t + .06)); } } } } } }

  // ---------------------------------------------------------------- the canal
  // Mitre gates in oak and iron: planked leaves, a walkway with its rail, paddle gear, white-ended balance beams, and on the
  // ground the quarter circle of raised bricks that feet push against.
  function camdenLock(k) {
    const { D, paint, wood, brick, H, wet, water } = k, more = (k.o.gates || []).map(([x, z, a]) => { const c = cos(a), s = sin(a), run = d => { let t = 0; while (t < 6 && water(x + c * t * d, z + s * t * d)) t += .1; return t * d; }, u = run(-1), v = run(1), m = (u + v) / 2; return [x + c * u, z + s * u, x + c * m + s * 1, z + s * m - c * 1, x + c * v, z + s * v].map(q => q * 10); });
    for (const g of [...D.lock, ...more]) { const P = pts(g), a = P[0], b = P[P.length - 1], m = P[floor(P.length / 2)], up = wet.filter(w => !w.tidal && P.some(p => p[0] > w.b[0] - 3 && p[0] < w.b[2] + 3 && p[1] > w.b[1] - 3 && p[1] < w.b[3] + 3)).reduce((v, w) => max(v, w.y), -1e9), lo = up - 4, top = max(up + .5, H(...a) + .1), sx = m[0] - (a[0] + b[0]) / 2, sz = m[1] - (a[1] + b[1]) / 2;
      [a, b].forEach((e, ei) => { const L = hypot(m[0] - e[0], m[1] - e[1]), dx = (m[0] - e[0]) / L, dz = (m[1] - e[1]) / L, f = -dz * sx + dx * sz > 0 ? 1 : -1, ry = -atan2(dz, dx);        // f: the side the mitre points to, upstream
        const box = (s, x0, y0, z0, x1, y1, z1) => s.box(x0, y0, min(z0 * f, z1 * f), x1, y1, max(z0 * f, z1 * f), '');
        wood.at(e[0], 0, e[1], ry, s => { for (let u = 0, i = 0; u < L - .05; u += .28, i++) { s.tint('#3a3128', .85 + .3 * ((i * 7) % 5) / 5); box(s, u, lo, -.07, min(L, u + .265), top + .12, .07); } s.tint('#2b251e'); box(s, -.2, lo, -.17, .16, top + 1.02, .17); box(s, L - .2, lo, -.15, L, top + .35, .15); for (let y = lo + .5; y < top; y += .85) box(s, 0, y, -.19, L, y + .24, -.06); box(s, 0, top - .05, -.19, L, top + .2, .19);
          s.tint('#1d1b19'); const Y = top + .78; s.quad([L * .55, Y, .13], [L * .55, Y + .26, .13], [-4.2, Y + .38, .2], [-4.2, Y, .2]); s.quad([-4.2, Y, -.2], [-4.2, Y + .38, -.2], [L * .55, Y + .26, -.13], [L * .55, Y, -.13]); s.quad([-4.2, Y + .38, .2], [L * .55, Y + .26, .13], [L * .55, Y + .26, -.13], [-4.2, Y + .38, -.2]); s.quad([-4.2, Y, -.2], [L * .55, Y, -.13], [L * .55, Y, .13], [-4.2, Y, .2]);
          s.tint('#6d5c45'); for (let u = 0; u < L - .3; u += .5) box(s, u + .01, top + .2, -.75, u + .49, top + .25, -.2); });
        paint.at(e[0], 0, e[1], ry, s => { const Y = top + .78; s.tint('#ece8dc'); box(s, -5.5, Y - .02, -.22, -4.2, Y + .4, .22); s.tint('#22262a'); for (const u of [-3.6, -1.2, .5]) box(s, u, Y - .03, -.21, u + .07, Y + .39, .21); for (const y of [lo + .9, top - .5]) box(s, 0, y, .07, L * .7, y + .1, .1);
          for (const u of [.4, L * .5, L - .25]) { box(s, u - .025, top + .2, -.74, u + .025, top + 1.25, -.69); box(s, u - .03, top, -.7, u + .03, top + .06, -.18); } box(s, .4, top + 1.2, -.75, L - .22, top + 1.25, -.69); box(s, .4, top + .72, -.74, L - .22, top + .75, -.7);
          const u = L * .62; s.tint('#2c3134'); box(s, u - .16, top + .2, .02, u + .16, top + 1.25, .12); box(s, u - .04, top - 1, .12, u + .04, top + 1.75, .18); s.tint('#c9c4b6'); for (let y = top + .3; y < top + 1.7; y += .09) box(s, u - .04, y, .18, u + .04, y + .04, .21); s.tint('#22262a'); s.bar([u + .1, top + .95, .2 * f], [u + .1, top + .95, .42 * f], .07); for (let i = 0; i < 8; i++) { const q = i * PI / 4, r = (i + 1) * PI / 4; s.bar([u + .1 + cos(q) * .16, top + .95 + sin(q) * .16, .2 * f], [u + .1 + cos(r) * .16, top + .95 + sin(r) * .16, .2 * f], .06); } });
        const arc = i => { const t = (i / 21 - .5) * 1.9, c = -cos(t), n = sin(t), at = r => [e[0] + (dx * c - dz * n) * r, e[1] + (dz * c + dx * n) * r], [x, z] = at(4.6); return [c, n, x, z, ![4, 4.6, 5.2].some(r => water(...at(r))) && !k.B.some(q => inside(q.ring, x, z))]; };
        if ([...Array(22).keys()].filter(i => arc(i)[4]).length > 9) for (let i = 0; i < 22; i++) { const [c, n, x, z, ok] = arc(i); if (!ok) continue; brick.tint('#6d5648', .9 + (i % 3) * .08); brick.at(x, H(x, z), z, -atan2(dz * c + dx * n, dx * c - dz * n), s => s.box(-.34, -.1, -.05, .34, .06, .05)); } }); }
  }
  // A narrowboat, bow to +x: steel hull, painted cabin with its panels and lights, stove pipe, roof gear, fenders, tiller.
  function narrowboat(k, x, z, ry, y, L, col, trim) {
    const p = k.paint; frame(k, x, y, z, ry, () => {
      const h = L / 2, w = 1.05, N = 26, st = i => { const t = i / N, X = lerp(-h, h, t), a = X < -h + 1.6 ? sqrt(max(0, 1 - ((-h + 1.6 - X) / 1.6) ** 2)) * .75 + .25 : X > h - 3.4 ? max(.05, 1 - ((X - h + 3.4) / 3.4) ** 2.2) : 1; return [X, w * a, .58 + max(0, (X - h + 4) / 4) ** 2 * .42]; };
      for (let i = 0; i < N; i++) { const a = st(i), b = st(i + 1); for (const s of [1, -1]) { const q = (y0, y1, g0, g1, c) => { p.tint(c); const A = [a[0], y0(a), a[1] * g0 * s], B = [b[0], y0(b), b[1] * g0 * s], C = [b[0], y1(b), b[1] * g1 * s], D = [a[0], y1(a), a[1] * g1 * s]; s > 0 ? p.quad(A, B, C, D) : p.quad(B, A, D, C); }; q(() => -.5, () => .02, .9, .97, '#15110f'); q(() => .02, v => v[2] - .14, .97, 1, '#17191b'); q(v => v[2] - .14, v => v[2] - .05, 1.02, 1.02, '#8c2f2a'); q(v => v[2] - .05, v => v[2], 1, 1, '#17191b'); } p.tint(i > 20 || i < 3 ? '#6a4a34' : '#3a3a3a'); p.quad([a[0], a[2] - .06, a[1]], [b[0], b[2] - .06, b[1]], [b[0], b[2] - .06, -b[1]], [a[0], a[2] - .06, -a[1]]); } p.tint('#17191b'); p.box(-h - .02, -.5, -.26, -h + .05, .58, .26, '');
      const c0 = -h + 2.3, c1 = h - 3.6, y0 = .52, y1 = 1.72, lean = .1, wall = s => (u, v) => [u, v, s * (.93 - lean * (v - y0) / (y1 - y0))];
      for (const s of [-1, 1]) { const f = wall(s), q = (a, b, c, d, e = 0) => { const P = [f(a, c), f(b, c), f(b, d), f(a, d)].map(v => [v[0], v[1], v[2] + e * s]); s > 0 ? p.quad(...P) : p.quad(P[1], P[0], P[3], P[2]); }; p.tint(col); q(c0, c1, y0, y1);
        const n = max(2, round((c1 - c0) / 3.4)); for (let i = 0; i < n; i++) { const a = lerp(c0, c1, i / n) + .14, b = lerp(c0, c1, (i + 1) / n) - .14; p.tint(trim); for (const [u, v, g, h_] of [[a, b, y0 + .12, y0 + .15], [a, b, y1 - .15, y1 - .12], [a, a + .03, y0 + .12, y1 - .12], [b - .03, b, y0 + .12, y1 - .12]]) q(u, v, g, h_, .008);
          for (const u of i % 2 ? [.5] : [.27, .73]) { const X = lerp(a, b, u), lit = k.night && (i * 3 + (u > .5) + (s > 0)) % 4 < 3, g = lit ? k.glow : k.glass, r = .24, V = []; g.tint(lit ? '#ffc680' : '#28323a', lit ? 1.15 : 1); for (let j = 0; j < 14; j++) { const t = j * PI / 7, e = f(X + cos(t) * r, 1.24 + sin(t) * r); V.push([e[0], e[1], e[2] + .012 * s]); } const O = f(X, 1.24); O[2] += .012 * s; V.forEach((v, j) => { const v2 = V[(j + 1) % 14]; s > 0 ? g.tri(O, v, v2) : g.tri(O, v2, v); p.tint('#c9a659'); p.bar(v, v2, .045); }); } }
        p.tint('#a8a49a'); p.bar([c0 + .2, y1 + .16, s * .72], [c1 - .2, y1 + .16, s * .72], .03); for (const u of [.2, 2.4, 4.6, 6.8, 9]) if (c0 + u < c1) p.bar([c0 + u, y1, s * .72], [c0 + u, y1 + .16, s * .72], .03);
        k.wood.tint('#4a4238'); for (const u of [-h * .55, 0, h * .4]) { p.tint('#2b2a28'); p.turn(u, s * 1.14, [[0, -.16], [.09, -.12], [.1, .22], [.05, .3], [0, .32]], 7); p.bar([u, .3, s * 1.14], [u, .6, s * .98], .025); } }
      p.tint('#b6452f', .5); p.box(c0 - .06, y1, -.86, c1 + .06, y1 + .05, .86); p.tint(col, .8); p.quad([c1, y0, .93], [c1, y0, -.93], [c1, y1, -.83], [c1, y1, .83]); p.quad([c0, y0, -.93], [c0, y0, .93], [c0, y1, .83], [c0, y1, -.83]); p.tint(trim); p.box(c0 - .03, y0 + .1, -.32, c0, y1 - .1, .32, '');
      p.tint('#1d1d1d'); p.turn(c0 + 1.6, .42, [[.08, y1], [.075, y1 + .62], [.12, y1 + .64], [.12, y1 + .7], [0, y1 + .76]], 10); p.tint('#c9a659'); p.turn(c0 + 1.6, .42, [[.083, y1 + .4], [.083, y1 + .45]], 10);
      k.wood.tint('#9a7a50'); k.wood.box(c0 + 3, y1 + .05, -.3, c1 - 1.6, y1 + .09, -.05); k.wood.bar([c0 + 2.6, y1 + .13, .1], [c1 - 1, y1 + .13, .16], .05); for (const u of [.35, .55, .72]) { const X = lerp(c0, c1, u); k.wood.tint('#7a5c3d'); k.wood.box(X, y1 + .05, .2, X + .8, y1 + .27, .5); p.tint('#4d6a35'); for (let j = 0; j < 7; j++) p.box(X + .05 + j * .1, y1 + .27, .24 + (j % 3) * .06, X + .14 + j * .1, y1 + .36 + (j * 5 % 4) * .05, .36 + (j % 3) * .04); }
      p.tint('#c9a659'); p.bar([-h + .1, .55, 0], [-h + .1, 1.15, 0], .05); p.bar([-h + .1, 1.15, 0], [-h + 1.25, 1.3, 0], .045); });
  }
  return { site, ground, river, banks, decks, buildings, backdrop, furniture, edging, trees, lamps, lampAt, walls, towerBridge, navalCollege, cuttySark, belfast, cityHall, towerOfLondon, camdenLock, narrowboat, TB, ripples, Solid, clip, inset, rect, wind, area, parts: { pts, inside, near, lerp, clamp, small, skin, frame, lace, archPts, face, string, merlons, hip, column, box4, aged, worldly, gothic, leadRoof } };
})();
