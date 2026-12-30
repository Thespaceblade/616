// 616 | The ships of Thor: The Dark World (2013), for any scene. Models only: they stand in no event of their own.
//
//   SHIPSDW.ark(S, { lit, detail, shadow })     Malekith's great ship, the Ark, upright. 260 m high, 195 m across the arms with their masts
//     lit      true: red light in the core, the pods and the slit at the foot, small lit windows. false: dark, for a derelict
//     detail   1: everything. 0: about a quarter of the triangles, for a ship far off
//     shadow   false: casts none
//   SHIPSDW.harrow(S, { lit, detail, broken, shadow })     a Harrow, the Dark Elves' fighter, flying level: 70 m long, 13 m across the wings, 15 m high
//     broken   true: crashed. The point torn off, the blade bent, a wing crushed, plates gone, its light low
//     detail   0: about a fifth of the triangles, for the sky
//   SHIPSDW.harrows(S, [{ at: [x, y, z], turn: [x, y, z], scale }, ...], options)     as many as listed in the same two draws. turn: radians, as rotation.set
//   SHIPSDW.skiff(S, { guns, lit, detail, shadow })     an Asgardian skiff, an open boat of bronze that flies: 10 m long, 3.7 m wide in the hull, for people to stand in
//     guns     true: a gun of six barrels on each side, forward
//     detail   0: about a sixth of the triangles
//   SHIPSDW.skiffs(S, [{ at, turn, scale }, ...], options)     as harrows
//
// Returns a THREE.Group that is NOT yet in the scene: the caller places it. Metres, +y up, y = 0 the ground at its foot, +z its front, the way it travels and
// the side with the red core and the slit. The shaft goes on 15 m below the ground, for a ship that stands in a trench. Two draws, one a material; ships with
// the same options share their geometry.
//   .size    { height, span, shaft, foot }     .slots  { core, door, top }  Object3Ds: the middle of the red light, the foot of the slit, the highest tip
// A Harrow's 0, 0, 0 is its middle, +z the way it flies, +y up, the long blade under it. Upright as in HAS0580, point down and blade to the front (+z):
//   ship.rotation.set(PI / 2, PI, 0, 'YXZ').     .size { length, span, height }     .slots { core, point }
//
// A skiff's 0, 0, 0 is on the ground under its middle, +z its bow. .deck: the height of the deck. .slots { steer, left, right, gunLeft, gunRight }: places for feet, facing the bow
//
// ---------- where it comes from: fxguide's article on the film's effects, 18 November 2013, and the finished frames in it
//   https://www.fxguide.com/fxfeatured/the-dark-side-behind-the-vfx-of-thor-the-dark-world/
//   HAS0580 (Heimdall faces it): the whole upper ship. TRD1230 and the trailer frame over the Thames: the shaft, clad in long overlapping plates, narrowing to
//   the foot, small lights in rows. TM_SDCC 3min30: the tall red slit at the foot. MJD0120: the arms from below, a star with hollow sides.
//   Said by its makers: "a huge crucifix thing that hangs in space", made over into "a vertical battleship" with "steel plating and nurnies and greebles".
//   The Harrows: HAS0580 has two upright, one from the front and one from the side: a long blade, blunt above and pointed below; under a third of the way down
//   short wings with torn tips, a red light between blade and body, and a second, shorter point beside the blade. HM1185, a drawing for the shot, from below.
//   Said by Atomhawk, who designed them: bird wings and the blades of ancient swords; they hang under the great ship like stalactites.
//   The skiff: TRB2530, Thor, Loki and Jane Foster aboard, seen from the bow: a rim of several ridges that sweeps up to the bow, ribs on the planking, two domed
//   shells at the stern with the helm between them, a tall fin on each side with glowing vents at its foot, bent pipes under it, gratings, one lit grille.
// ---------- judged
//   The skiff's outside from the side and from behind, which that frame does not show, and its length. Its guns: their shape and where they stand.
//   That a Harrow flies point first: no frame at hand shows which end leads. Its length (70 m, judged against the great ship); its other sizes follow the frame.
//   Every size: none was published; they are judged against the College at Greenwich. The back, which no frame shows: a longer arm and the same plating. The three
//   fins stand evenly here; in HAS0580 they are seen from one side. Where each plate, pipe and window sits.
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, floor, ceil, sign } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v)), cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

  // ---------------------------------------------------------------- materials: plated dark metal, light that shines by itself
  const plating = () => once('plating', () => {
    const N = 1024, R = K.rng(19), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, N, N);
    const box = (x, y, w, h) => { for (const dx of [0, -N]) for (const dy of [0, -N]) g.fillRect(x + dx, y + dy, w, h); };
    for (let i = 0; i < 420; i++) { const w = 18 + 96 * R() * R(), h = 90 + 520 * R() * R(), x = R() * N, y = R() * N, v = 150 + 64 * R(); g.fillStyle = `rgb(${v},${v},${v})`; box(x, y, w, h); g.fillStyle = 'rgba(20,20,22,.75)'; box(x, y, w, 2); box(x, y, 2, h); g.fillStyle = 'rgba(255,255,255,.28)'; box(x + 2, y + 2, w - 2, 1.4); box(x + 2, y + 2, 1.4, h - 2); }
    for (let i = 0; i < 90; i++) { const x = R() * N, y = R() * N, n = 5 + 12 * R(), v = R() < .25; g.fillStyle = 'rgba(16,16,18,.6)'; for (let j = 0; j < n; j++) v ? box(x + j * 9, y, 4, 22 + 20 * R()) : box(x, y + j * 9, 26, 4); }
    for (let i = 0; i < 260; i++) { const x = R() * N, y = R() * N, l = 60 + 320 * R(), q = g.createLinearGradient(0, y, 0, y + l), d = R() < .7; q.addColorStop(0, d ? 'rgba(14,14,16,.3)' : 'rgba(240,240,240,.16)'); q.addColorStop(1, 'rgba(14,14,16,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + 9 * R(), l); }
    const t = K.shared(K.tex(c, true)); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  });
  const worn = () => once('worn', () => {
    const N = 512, R = K.rng(23), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#c6c6c6'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 900; i++) { const v = R() < .5 ? 40 : 255, x = R() * N, y = R() * N, l = 30 + 190 * R(); g.fillStyle = `rgba(${v},${v},${v},${.015 + .03 * R()})`; for (const d of [0, -N]) R() < .5 ? g.fillRect(x + d, y, l * .4, 1) : g.fillRect(x, y + d, 1, l * .4); }
    for (let i = 0; i < 60; i++) { const x = R() * N, y = R() * N, q = 14 + 60 * R(), e = g.createRadialGradient(x, y, 0, x, y, q); e.addColorStop(0, R() < .6 ? 'rgba(30,28,26,.22)' : 'rgba(255,255,255,.14)'); e.addColorStop(1, 'rgba(120,120,120,0)'); g.fillStyle = e; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
    const t = K.shared(K.tex(c, true)); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  });
  const MAT = {
    bronze: () => once('bronze', () => K.shared(K.mat({ map: worn(), bumpMap: worn(), bumpScale: .004, vertexColors: true, roughness: .33, metalness: .9, envMapIntensity: 1.7, side: T.DoubleSide }))),
    hull: () => once('hull', () => K.shared(K.mat({ map: plating(), bumpMap: plating(), bumpScale: .06, vertexColors: true, roughness: .4, metalness: .72, envMapIntensity: 1.25, side: T.DoubleSide }))),
    glow: () => once('glow', () => K.shared(K.mat.basic({ vertexColors: true, side: T.DoubleSide }))),
  };

  // ---------------------------------------------------------------- triangles, one list a material
  class Heap {
    constructor() { this.L = { hull: [[], [], []], glow: [[], [], []], bronze: [[], [], []] }; this.on = 'hull'; this.k = [1, 1, 1]; this.warp = null; }
    ink(on, h, v = 1) { this.on = on; const c = new T.Color(h); this.k = [c.r * v, c.g * v, c.b * v]; return this; }
    tri(a, b, c, ka, kb, kc) { if (this.warp) { a = this.warp(a); b = this.warp(b); c = this.warp(c); } const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = hypot(x, y, z); if (l < 1e-9) return; x /= l; y /= l; z /= l; const [P, N, C] = this.L[this.on]; P.push(...a, ...b, ...c); N.push(x, y, z, x, y, z, x, y, z); C.push(...(ka || this.k), ...(kb || this.k), ...(kc || this.k)); }
    // four corners in order; out: a direction the face must look in
    quad(a, b, c, d, out, k) { if (out) { const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; if ((u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2] < 0) [b, d] = [d, b], k && (k = [k[0], k[3], k[2], k[1]]); } this.tri(a, b, c, ...(k ? [k[0], k[1], k[2]] : [])); this.tri(a, c, d, ...(k ? [k[0], k[2], k[3]] : [])); }
    // a block on three axes given as half vectors
    block(o, u, v, w) { const p = (a, b, c) => [0, 1, 2].map(i => o[i] + a * u[i] + b * v[i] + c * w[i]), n = q => q.map(x => -x); for (const [f, g, h] of [[u, v, w], [v, w, u], [w, u, v]]) for (const s of [1, -1]) { const q = (a, b) => [0, 1, 2].map(i => o[i] + s * f[i] + a * g[i] + b * h[i]); this.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), s > 0 ? f : n(f)); } return p; }
    rod(a, b, r0, r1 = r0, n = 5) { const A = V(...a), B = V(...b), d = B.clone().sub(A).normalize(), e = V().crossVectors(d, abs(d.y) > .9 ? V(1) : V(0, 1)).normalize(), f = d.clone().cross(e), p = (c, r, t) => [c.x + (e.x * cos(t) + f.x * sin(t)) * r, c.y + (e.y * cos(t) + f.y * sin(t)) * r, c.z + (e.z * cos(t) + f.z * sin(t)) * r]; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, u = (i + 1) / n * 2 * PI, m = (t + u) / 2; this.quad(p(A, r0, t), p(A, r0, u), p(B, r1, u), p(B, r1, t), [e.x * cos(m) + f.x * sin(m), e.y * cos(m) + f.y * sin(m), e.z * cos(m) + f.z * sin(m)]); } }
    // rings of points joined, the first and last closed
    loft(R, k) { const m = R[0].length, mid = q => q.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, s[2] + p[2] / m], [0, 0, 0]); for (let i = 0; i + 1 < R.length; i++) { const c = mid(R[i].concat(R[i + 1]).map(p => p.map(v => v / 2))); for (let j = 0; j < m; j++) { const h = (j + 1) % m, q = [R[i][j], R[i][h], R[i + 1][h], R[i + 1][j]], w = mid(R[i]), z = mid(R[i + 1]); this.quad(...q, [0, 1, 2].map(a => (q[0][a] + q[1][a] + q[2][a] + q[3][a]) / 4 - (w[a] + z[a]) / 2)); } } for (const [q, o] of [[R[0], R[1]], [R[R.length - 1], R[R.length - 2]]]) { const c = mid(q), d = mid(o), n = c.map((v, a) => v - d[a]); for (let j = 1; j + 1 < m; j++) this.quad(q[0], q[j], q[j + 1], q[j + 1], n); } }
    // turned about an axis along z through (x, y): [radius, z] pairs; k: a colour for each
    turn(x, y, prof, n = 28, ks) { for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < n; j++) { const [r0, z0] = prof[i], [r1, z1] = prof[i + 1], t = j / n * 2 * PI, u = (j + 1) / n * 2 * PI, m = (t + u) / 2, p = (r, a, z) => [x + cos(a) * r, y + sin(a) * r, z], nr = z0 - z1, nz = r1 - r0, s = -1; this.quad(p(r0, t, z0), p(r0, u, z0), p(r1, u, z1), p(r1, t, z1), [cos(m) * nr * s, sin(m) * nr * s, nz * s], ks && [ks[i], ks[i], ks[i + 1], ks[i + 1]]); } }
    geo(on, tile = 14) { const [P, N, C] = this.L[on]; if (!P.length) return null; const g = new T.BufferGeometry(), U = new Float32Array(P.length / 3 * 2); for (let i = 0, j = 0; i < P.length; i += 3, j += 2) { const x = abs(N[i]), y = abs(N[i + 1]), z = abs(N[i + 2]); U[j] = (y > x && y > z ? P[i] : x > z ? P[i + 2] : P[i]) / tile; U[j + 1] = (y > x && y > z ? P[i + 2] : P[i + 1]) / tile; } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); return K.shared(g); }
  }

  // ---------------------------------------------------------------- a hull described by its outline at each height: [y, half width, front, back, n]
  // n is the power of the outline: 3 a square with round corners, 1 a diamond, below 1 a star with hollow sides
  class Skin {
    constructor(rows) { this.rows = rows; this.y0 = rows[0][0]; this.y1 = rows[rows.length - 1][0]; const N = 720, y = (this.y0 + this.y1) / 2, S = [0]; let p = this.at(0, y); for (let i = 1; i <= N; i++) { const q = this.at(i / N * 2 * PI, y); S.push(S[i - 1] + hypot(q[0] - p[0], q[2] - p[2])); p = q; } this.S = S; this.len = S[N]; }
    row(y) { const R = this.rows; if (y <= R[0][0]) return R[0]; for (let i = 1; i < R.length; i++) if (y <= R[i][0]) { const k = (y - R[i - 1][0]) / (R[i][0] - R[i - 1][0]); return R[i].map((v, j) => lerp(R[i - 1][j], v, k)); } return R[R.length - 1]; }
    at(u, y, off = 0) { const [, X, F, B, n] = this.row(y), c = cos(u), s = sin(u), e = 2 / n, p = [sign(c) * abs(c) ** e * X, y, sign(s) * abs(s) ** e * (s > 0 ? F : B)]; if (off) { const m = this.out(u, y); return [p[0] + m[0] * off, y + m[1] * off, p[2] + m[2] * off]; } return p; }
    out(u, y) { const a = this.at(u - .02, y), b = this.at(u + .02, y), h = min(.5, (this.y1 - this.y0) / 8), c = this.at(u, max(this.y0, y - h)), d = this.at(u, min(this.y1, y + h)), ux = b[0] - a[0], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; const q = [-vy * uz * -1, vz * ux * -1 + vx * uz * 1, -vy * ux]; let x = vy * uz, yy = vz * ux - vx * uz, z = -vy * ux; const l = hypot(x, yy, z) || 1; return [x / l, yy / l, z / l]; }
    u(s) { const S = this.S; s = ((s % this.len) + this.len) % this.len; let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m; } return (a + (s - S[a]) / (S[b] - S[a] || 1)) / (S.length - 1) * 2 * PI; }
    shell(h, nu, ys, gap) { for (let i = 0; i + 1 < ys.length; i++) for (let j = 0; j < nu; j++) { const P = (k, y) => { const d = gap ? gap(y) : 0; return this.at(PI / 2 + d + k / nu * (2 * PI - 2 * d), y); }, a = P(j, ys[i]), b = P(j, ys[i + 1]), c = P(j + 1, ys[i + 1]), d = P(j + 1, ys[i]); h.quad(a, b, c, d); } }
    lid(h, y, up, nu = 96) { const c = [0, y, 0]; for (let j = 0; j < nu; j++) h.quad(c, this.at(j / nu * 2 * PI, y), this.at((j + 1) / nu * 2 * PI, y), c, [0, up, 0]); }
    // one plate standing off the hull. cut: metres its lower corners are taken off, to a point (tip .5) or a slope (tip 0 or 1)
    plate(h, s0, s1, y0, y1, off, cut = 0, tip = .5) {
      const nx = clamp(ceil((s1 - s0) / 3.4), 1, 6) + (cut && nxOdd(s1 - s0) ? 1 : 0), ny = clamp(ceil((y1 - y0) / 11), 1, 5), us = Array.from({ length: nx + 1 }, (_, i) => this.u(lerp(s0, s1, i / nx))), low = i => y0 + cut * abs(i / nx - tip) / max(tip, 1 - tip), Y = (i, j) => lerp(low(i), y1, j / ny), O = [], I = [];
      for (let i = 0; i <= nx; i++) { O.push([]); I.push([]); for (let j = 0; j <= ny; j++) { const y = Y(i, j), m = this.out(us[i], y), p = this.at(us[i], y); O[i].push(p.map((v, a) => v + m[a] * off)); I[i].push(p.map((v, a) => v - m[a] * .15)); } }
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) h.quad(O[i][j], O[i][j + 1], O[i + 1][j + 1], O[i + 1][j]);
      for (let i = 0; i < nx; i++) { h.quad(I[i][0], I[i + 1][0], O[i + 1][0], O[i][0], [0, -1, 0]); h.quad(I[i][ny], I[i + 1][ny], O[i + 1][ny], O[i][ny], [0, 1, 0]); }
      for (const [i, e] of [[0, 1], [nx, nx - 1]]) for (let j = 0; j < ny; j++) h.quad(I[i][j], I[i][j + 1], O[i][j + 1], O[i][j], O[i][j].map((v, a) => v - O[e][j][a]));
    }
    // a block lying on the hull at s, y: across, up and out, metres; turned: its long side leans
    lump(h, s, y, w, t, d, off = 0) { const u = this.u(s), m = this.out(u, y), p = this.at(u, y, off + d / 2), f = [m[2], 0, -m[0]], l = hypot(f[0], f[2]) || 1, a = f.map(v => v / l * w / 2), b = [m[1] * f[2] - m[2] * f[1], m[2] * f[0] - m[0] * f[2], m[0] * f[1] - m[1] * f[0]], q = hypot(...b) || 1; h.block(p, a, b.map(v => v / q * t / 2), m.map(v => v * d / 2)); }
    clad(h, R, { y0, y1, rows, wide, off, keep = .85, col = ['#ffffff'], v = [.6, 1.1], cut = 0, skip }) { for (let y = y0; y < y1 - .4;) { let t = min(lerp(...rows, R()), y1 - y); if (y1 - y - t < rows[0] * .5) t = y1 - y; for (let s = R() * wide[0]; s < this.len;) { const w = lerp(...wide, R() * R()), a = s, b = min(s + w, this.len); s = b; if (R() > keep || b - a < wide[0] * .4 || skip && skip(this, a, b, y, y + t)) continue; h.ink('hull', col[floor(R() * col.length)], lerp(...v, R())); const g = min(.14, (b - a) * .06); this.plate(h, a + g, b - g, y + g, y + t - g, lerp(...off, R() * R()), cut && R() < .3 ? cut * R() : 0, R() < .4 ? .5 : R() < .5 ? 0 : 1); } y += t; } }
  }
  const nxOdd = w => clamp(ceil(w / 3.4), 1, 6) % 2 === 1;

  // ---------------------------------------------------------------- the Ark
  const DARK = ['#4b535d', '#3f4750', '#58616b', '#474e59'], PALE = ['#727b84', '#838b92', '#626b75'], ROW = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  const SLIT = { top: 25, w: 3.1 }, slit = y => y >= SLIT.top ? 0 : SLIT.w * clamp((SLIT.top - y) / 17, 0, 1) ** .8;      // half the width of the slit in the foot at a height
  function arkParts({ lit, detail }) {
    const h = new Heap(), R = K.rng(77), full = detail > .5, big = full ? 1 : 2.1, X2 = p => p.map(v => v * big);
    const shaft = new Skin([[-15, 7.7, 7.7, 7.7, 3.2], [0, 8.5, 8.5, 8.5, 3.2], [14, 9.5, 9.3, 9.4, 3.2], [32, 11.3, 11, 11.2, 3.2], [60, 13.3, 12.8, 13.2, 3.2], [100, 15.2, 14.3, 15, 3.2], [140, 16.2, 15.1, 16, 3.2], [180, 16.7, 15.5, 16.6, 3.2]]);
    const flare = new Skin([[178, 16.6, 15.4, 16.5, 3.2], [184, 17.7, 15.9, 17.6, 2.7], [190, 19, 16.6, 19.4, 2.3], [196, 21.4, 17.4, 22, 1.9], [200, 24.6, 18, 25, 1.6]]);
    const low = new Skin([[199.4, 27, 17.8, 27, 1.35], [202, 34, 18.6, 32, 1.12], [206, 47, 19.4, 39, .92], [210, 57, 19.6, 45, .82], [211.6, 52, 18, 42, .85]]);
    const slab = new Skin([[211, 60, 13, 44, .82], [213.4, 73, 12.6, 50, .76], [216, 80, 12, 54, .74], [218.6, 79, 12, 54, .74], [220, 71, 12, 50, .76]]);
    const ribs = new Skin([[215, 65, 11, 46, .78], [226, 64, 11, 45, .78]]);
    const roof = new Skin([[224.4, 66, 17, 47, .78], [226.4, 76, 20, 53, .74], [229, 74, 20.5, 52, .74], [232, 55, 17.5, 41, .84], [235.4, 31, 14, 26, 1.05], [238.4, 14, 9, 13, 1.5], [239.6, 6, 5, 6, 2]]);

    // the hull itself, dark, under everything
    const gap = y => { const w = slit(y); if (w < .05) return 0; const X = shaft.row(y); return PI / 2 - Math.acos((w / X[1]) ** (X[4] / 2)); };
    h.ink('hull', '#30363d', .7); shaft.shell(h, full ? 60 : 32, [...ROW(-15, SLIT.top, full ? 12 : 6), 40, 60, 80, 100, 120, 140, 160, 180], gap);
    const nu = full ? 120 : 64; for (const k of [flare, low, slab, ribs, roof]) k.shell(h, nu, k.rows.map(r => r[0])); h.ink('hull', '#2b2e32', .8); low.lid(h, 199.6, -1, nu); low.lid(h, 211.6, 1, nu); slab.lid(h, 211, -1, nu); slab.lid(h, 220, 1, nu); roof.lid(h, 224.4, -1, nu); roof.lid(h, 239.6, 1, nu); shaft.lid(h, -15, -1, 40);

    // the slit: two walls going in, a glowing back wall, dark bars across it
    const RED = [.62, .012, .008], EMB = [.05, .002, .002], OFF = [.02, .018, .018], hot = k => lit ? RED.map((v, i) => lerp(EMB[i], v, clamp(k, 0, 1) ** 2)) : OFF, ys = ROW(-15, SLIT.top, full ? 16 : 8), zf = y => shaft.at(PI / 2 - gap(y), y)[2], DEEP = 5, STR = Array.from({ length: 9 }, () => .5 + .6 * R());
    for (let i = 0; i + 1 < ys.length; i++) { const a = ys[i], b = ys[i + 1], A = slit(a), B = slit(b), za = zf(a), zb = zf(b), ka = 1 - (a + 2) / 27, kb = 1 - (b + 2) / 27; h.ink('hull', '#5a2a22', lit ? 1 : .5); for (const s of [-1, 1]) h.quad([s * A, a, za], [s * B, b, zb], [s * B * .72, b, zb - DEEP], [s * A * .72, a, za - DEEP], [-s, 0, .2]); h.ink('glow', '#ffffff'); const M = full ? 9 : 3; for (let j = 0; j < M; j++) { const p = -.72 + 1.44 * j / M, q = p + 1.44 / M, f = STR[j], g = f * (.55 + .7 * R()); h.quad([p * A, a, za - DEEP], [q * A, a, za - DEEP], [q * B, b, zb - DEEP], [p * B, b, zb - DEEP], [0, 0, 1], [hot(ka * f), hot(ka * f), hot(kb * g), hot(kb * g)]); } }
    h.ink('hull', '#26282b'); for (let y = -13; y < SLIT.top - 3; y += full ? 1.15 : 2.6) { const w = slit(y), z = zf(y) - DEEP + .5 + 1.5 * R(); for (const s of [-1, 1]) h.block([s * w * (.55 + .25 * R()), y, z], [w * .3, 0, 0], [0, .1 + .12 * R(), 0], [0, 0, .28]); }
    for (const s of [-1, 1]) h.block([s * .55, 2, zf(4) - DEEP + .7], [.09, 0, 0], [0, 15, .5], [0, 0, .12]);
    // its frame: long plates leaning together over the slit, two deep
    const inSlit = (k, a, b, y0) => { if (y0 > SLIT.top + 3) return false; const w = slit(y0) + 1.7, p = k.at(k.u(a), y0), q = k.at(k.u(b), y0); return (p[2] > 0 || q[2] > 0) && min(p[0], q[0]) < w && max(p[0], q[0]) > -w; };
    for (const s of [-1, 1]) for (const [d, w, o, t, y1] of [[.05, 1.5, 1.5, 0, 34], [1.3, 1.5, .8, 5, 42], [-.02, .42, 1.95, 0, 30]]) { const Q = ROW(-15, y1, full ? 14 : 7), pt = (y, k, off) => { const x = slit(y) + d * (y > SLIT.top ? 1 : 1) + w * k * (1 - .55 * clamp((y - 12) / (y1 - 12), 0, 1)), z = shaft.at(Math.acos(clamp((min(x, 7.5) / shaft.row(y)[1]), 0, 1) ** (shaft.row(y)[4] / 2)), y)[2]; return [s * x, y, z + off * (1 - .6 * clamp((y - 20) / (y1 - 20), 0, 1))]; }; h.ink('hull', d > 1 ? '#4b4f54' : '#5b5f64', .85); for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1]; h.quad(pt(a, 0, o), pt(a, 1, o * .7), pt(b, 1, o * .7), pt(b, 0, o), [0, 0, 1]); h.quad(pt(a, 0, o), pt(b, 0, o), pt(b, 0, -.4), pt(a, 0, -.4), [-s, 0, 0]); h.quad(pt(a, 1, o * .7), pt(b, 1, o * .7), pt(b, 1, -.4), pt(a, 1, -.4), [s, 0, 0]); } }

    // plating of the shaft: small near the ground where people stand, larger above; then long plates over it, their lower ends cut
    shaft.clad(h, R, { y0: -15, y1: 30, rows: X2([3, 9]), wide: X2([.9, 3.2]), off: [.08, .6], keep: .86, col: DARK, cut: 1.2, skip: inSlit }); shaft.clad(h, R, { y0: 30, y1: 74, rows: X2([5, 15]), wide: X2([1.1, 4]), off: [.12, .8], keep: .86, col: DARK, cut: 2 }); shaft.clad(h, R, { y0: 74, y1: 179, rows: X2([9, 26]), wide: X2([1.4, 5]), off: [.15, 1.05], keep: .86, col: DARK, cut: 3 });
    const over = (y0, y1, n, H, W, O) => { const w = shaft.len / n; for (let i = 0; i < n; i++) { if (R() < .16) continue; const s = (i + .5 * R()) * w, y = lerp(y0, y1, R()), t = lerp(...H, R()), d = min(w * .95, lerp(...W, R())); if (inSlit(shaft, s, s + d, y)) continue; h.ink('hull', R() < .3 ? PALE[floor(R() * 3)] : DARK[floor(R() * 4)], lerp(.75, 1.1, R())); shaft.plate(h, s, s + d, y, min(178, y + t), lerp(...O, R()), lerp(2, 7, R()), R() < .5 ? .5 : R() < .5 ? 0 : 1); } };
    over(5, 30, 15, [12, 26], [2.6, 6], [.9, 1.7]); over(30, 64, 16, [18, 36], [3, 7], [1, 2]); over(66, 112, 17, [24, 48], [3.4, 8], [1.1, 2.3]); over(112, 150, 16, [22, 44], [3.4, 8], [1.1, 2.4]);
    // two collars where the cladding steps in, as seen over the Thames
    for (const [y, t, o] of [[46, 9, 1.9], [88, 13, 2.1], [134, 12, 2]]) { const n = 13; for (let i = 0; i < n; i++) { if (R() < .22) continue; h.ink('hull', DARK[floor(R() * 4)], lerp(.8, 1.15, R())); const w = shaft.len / n; shaft.plate(h, i * w + .12, (i + 1) * w - .12, y + 1.5 * R(), y + t * (.8 + .4 * R()), o * (.8 + .3 * R()), 1.4 * R(), R() < .5 ? 0 : 1); } }

    // pipes, ladders of short bars, blocks
    if (full) {
      for (let i = 0; i < 58; i++) { const s = R() * shaft.len, y = lerp(-12, 150, R() ** 1.3), t = 10 + 50 * R(), r = .1 + .2 * R(), o = .25 + .4 * R(), u = shaft.u(s), Y = ROW(y, min(177, y + t), 5); if (inSlit(shaft, s - .5, s + .5, y)) continue; h.ink('hull', DARK[i % 4], .7 + .5 * R()); for (let j = 0; j < 5; j++) h.rod(shaft.at(u, Y[j], o), shaft.at(u, Y[j + 1], o), r, r, 5); }
      for (let i = 0; i < 24; i++) { const s = R() * shaft.len, y = lerp(-8, 150, R() ** 1.4), n = 14 + floor(26 * R()), w = .7 + 1.2 * R(), o = .4 + .7 * R(), g = y > 70 ? .95 : .6; if (inSlit(shaft, s - w, s + w, y)) continue; h.ink('hull', DARK[i % 4], .85 + .4 * R()); for (let j = 0; j < n && y + j * g < 177; j++) shaft.lump(h, s, y + j * g, w, g * .5, .5 + o, 0); }
      for (let i = 0; i < 1300; i++) { const y = lerp(-14, 176, R() ** 1.7), s = R() * shaft.len, k = y > 70 ? 1.6 : 1; if (inSlit(shaft, s - .6, s + .6, y)) continue; h.ink('hull', DARK[floor(R() * 4)], .6 + .6 * R()); shaft.lump(h, s, y, (.25 + 1.1 * R() * R()) * k, (.3 + 2.6 * R() * R()) * k, .7 + .8 * R(), -.1); }
    }

    // the flare and the arms: plates, a dark band of ribs between two plated decks, spikes and masts
    flare.clad(h, R, { y0: 179, y1: 199.6, rows: X2([2.6, 6]), wide: X2([2, 6]), off: [.15, .8], col: DARK, cut: 1.5 }); low.clad(h, R, { y0: 199.8, y1: 210.6, rows: X2([2, 4.4]), wide: X2([2.2, 7]), off: [.12, .6], col: DARK }); slab.clad(h, R, { y0: 211.4, y1: 219.6, rows: X2([1.8, 3.4]), wide: X2([2.4, 9]), off: [.1, .55], col: DARK, v: [.7, 1.2] });
    roof.clad(h, R, { y0: 224.8, y1: 229.2, rows: X2([1.5, 2.4]), wide: X2([2.4, 8]), off: [.1, .5], col: [...DARK, ...PALE], v: [.8, 1.2] }); roof.clad(h, R, { y0: 229.4, y1: 239, rows: X2([1.6, 3]), wide: X2([2.4, 8]), off: [.1, .45], col: PALE, v: [.75, 1.15] });
    { const n = floor(ribs.len / (full ? 1.5 : 4)); for (let i = 0; i < n; i++) { h.ink('hull', '#3c4045', .7 + .5 * R()); ribs.lump(h, (i + .5) / n * ribs.len, 222, full ? .5 : 1.3, 5.6, 1.5 + .5 * R(), 0); } }
    if (full) for (const [k, y0, y1, n] of [[flare, 180, 199, 120], [low, 200, 211, 150], [slab, 211.5, 219.5, 170], [roof, 225, 237, 150]]) for (let i = 0; i < n; i++) { h.ink('hull', DARK[floor(R() * 4)], .6 + .6 * R()); k.lump(h, R() * k.len, lerp(y0, y1, R()), .5 + 2 * R() * R(), .3 + .9 * R(), .7 + .5 * R(), -.1); }
    // each arm is a stack of beams with blunt ends, longer and shorter, and a mast runs out of most of them
    const mast = (a, b, r) => { h.ink('hull', '#3a3d41'); h.rod(a, b, r, r * .3, full ? 6 : 4); const c = a.map((v, i) => lerp(v, b[i], .3)), d = a.map((v, i) => lerp(v, b[i], .36)); h.rod(c, d, r * 1.7, r * 1.7, full ? 6 : 4); };
    const beam = (dir, x1, y, z, t, w, tip, r = .3) => { const e = dir === 'x' ? 1 : 0, S = [[8, 1.5], [x1 * .55, 1.12], [x1 * .9, .8], [x1, .5]], at = (l, a, b) => dir === 'back' ? [z + b, y + a, -l] : [dir * l, y + a, z + b]; h.ink('hull', R() < .4 ? PALE[floor(R() * 3)] : DARK[floor(R() * 4)], .8 + .3 * R()); h.loft(S.map(([l, k]) => [[-t, -w * .5], [-t, w * .5], [-t * .2, w], [t, w * .55], [t, -w * .55], [-t * .2, -w]].map(([a, b]) => at(l, a * k, b * k)))); if (tip) mast(at(x1 - 1, 0, 0), at(tip, .1 * (R() - .5), 0), r); };
    for (const s of [-1, 1]) for (const [x1, y, z, t, w, tip, r] of [[84, 228.4, -1.6, .9, 2.2, 97.5, .3], [79, 226, -4.2, .8, 1.8, 95, .24], [73, 223.6, .6, 1, 1.8, 82, .2], [76, 221.4, -3.4, .8, 1.6, 0], [82, 218, -1.4, 1.1, 2.6, 97.5, .34], [70, 215.6, 1.2, .9, 1.7, 78, .2], [60, 213, -3.6, .9, 2, 69, .22], [52, 209.4, -1.2, .8, 2, 63, .26], [27, 200.6, -1, .7, 2, 37, .22]]) beam(s, x1 + (s > 0 ? -2.5 * R() : 0), y, z, t, w, tip, r);
    for (const [x1, y, z, t, w, tip, r] of [[56, 228, 1.4, .9, 2, 68, .28], [52, 224.6, -2.2, .8, 1.6, 60, .2], [57, 217.6, 0, 1.1, 2.4, 70, .3], [44, 211.6, 1.6, .8, 1.8, 53, .22], [29, 201, -.6, .7, 1.8, 38, .2]]) beam('back', x1, y, z, t, w, tip, r);
    for (const s of [-1, 1]) { mast([s * 18.6, 183, 4], [s * 19.6, 169, 4.4], .26); mast([s * 18.4, 183, -6], [s * 19.4, 172, -6.4], .2); for (const [x, z, t] of [[30, -5, 5], [46, -4, 6.5], [22, -14, 4]]) mast([s * x, 230, z], [s * x * 1.02, 232 + t, z], .16); }

    // the core: a red ball in a round housing, dark ribs across it; two pods beside it, each a ring of light round a dark disc
    const CY = 218.6; h.ink('hull', '#3b3f44'); h.turn(0, CY, [[10.4, 4], [10.4, 13.6], [9.6, 15.4], [8.2, 15.8], [7.6, 14.4], [7.4, 9]], full ? 40 : 20); h.ink('glow', '#ffffff'); const ball = ROW(PI * .5, 0, full ? 9 : 5), F = p => lit ? p : OFF; h.turn(0, CY, ball.map(a => [6.9 * sin(a), 10 + 6.4 * cos(a)]), full ? 36 : 18, ball.map(a => F([lerp(1.5, .4, a / 1.6), lerp(.016, .004, a / 1.6), lerp(.01, .003, a / 1.6)]))); h.turn(0, CY, [[7.55, 14.2], [7.3, 14.9], [7.05, 14.2]], full ? 40 : 20, [F([.9, .05, .02]), F([1.3, .13, .05]), F([.7, .03, .012])]);
    h.ink('hull', '#24262a'); for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4, y = CY + 7 * sin(a), w = 7 * cos(a); h.rod([-w, y, 14.8 - abs(a)], [0, y, 17.2 - abs(a) * 1.4], .22, .3, 5); h.rod([0, y, 17.2 - abs(a) * 1.4], [w, y, 14.8 - abs(a)], .3, .22, 5); }
    for (const s of [-1, 1]) { const x = s * 17; h.ink('hull', '#3b3f44'); h.turn(x, CY, [[6, 0], [6, 9.4], [5.4, 10.6], [4.7, 10.6], [4.5, 9.6]], full ? 32 : 16); h.ink('hull', '#1d1f22'); h.turn(x, CY, [[4, 9.2], [3, 10.2], [1.6, 10.8], [.01, 11]], full ? 28 : 14); h.ink('glow', '#ffffff'); for (let i = 0, n = full ? 36 : 18; i < n; i++) { const t = i / n * 2 * PI, u = (i + 1) / n * 2 * PI, near = .5 - .5 * s * cos((t + u) / 2), b = i % 6 === 5 || R() < .12 ? .05 : .16 + .95 * near ** 2 * (.7 + .5 * R()), w = .3 + .75 * near ** 3, q = (a, r) => [x + cos(a) * r, CY + sin(a) * r, 10.1 + (r < 4.5 ? .15 : 0)]; h.quad(q(t, 4.65), q(u, 4.65), q(u, 4.65 - w), q(t, 4.65 - w), [0, 0, 1], Array(4).fill(F([1.25 * b, .3 * b, .13 * b]))); } }

    // the fins: three blades up the front, growing out of the shaft, past the core and over the top. [y, front edge, back edge, half thickness]
    const fin = (x, top, wide, B, skirt) => { h.ink('hull', '#50545a', .95); const R0 = B.map(([y, f, b, t]) => { const k = skirt && y > 221 ? skirt * clamp((252 - y) / 24, 0, 1) ** 1.8 * clamp((y - 221) / 5, 0, 1) : 0, o = sign(x) || 1; return [[x, y, f], [x + t * wide, y, f - 2.2 * wide], [x + t * wide + (o > 0 ? k : 0), y, b], [x - t * wide - (o < 0 ? k : 0), y, b], [x - t * wide, y, f - 2.2 * wide]]; }); h.loft(R0); if (full) for (let i = 0; i < 46; i++) { const j = 1 + floor(R() * (B.length - 2)), k = R(), a = B[j], b = B[j + 1] || a, y = lerp(a[0], b[0], k), f = lerp(a[1], b[1], k), g = lerp(a[2], b[2], k), t = lerp(a[3], b[3], k) * wide; if (y > top - 12) continue; h.ink('hull', DARK[i % 4], .7 + .6 * R()); h.block([x + (R() < .5 ? 1 : -1) * t, y, lerp(g, f - 2.6 * wide, R())], [.14, 0, 0], [0, .5 + 2.6 * R(), 0], [0, 0, .3 + .9 * R()]); } };
    const tall = (t, q = 0) => [[58, 13, 11, .3], [90, 15.4, 12, .6], [130, 17.4, 13, .85], [180, 20, 13, 1.05], [200, 23.4, 14, 1.2], [212, 25.6, 19.4, 1.25], [225, 26, 19.4, 1.25], [231, 24.6, 9, 1.2], [238, 21.6, 8, 1.05], [246, 18, 9.6, .75], [t - 5, 14.6 + q, 11, .4], [t, 12.4 + q, 11.8, .06]];
    fin(-5.4, 260, 1.15, tall(260), 5.5); fin(5.6, 257, 1, tall(257, .4), 3.2); fin(.6, 244, .8, [[70, 14.4, 12, .3], [110, 17.6, 13, .6], [180, 21.6, 13.5, .95], [205, 26, 16, 1.1], [214, 27.6, 21, 1.1], [226, 27, 21, 1], [234, 24.6, 15, .8], [240, 22.4, 17.6, .45], [244, 20.6, 19.6, .06]]);

    // lights: small windows in rows up the shaft, a few red slits. Dark on a derelict
    if (lit) { const W = [[1.1, .5, .2], [1, .3, .11], [1.1, .07, .035]]; h.ink('glow', '#ffffff'); const pane = (k, s, y, w, t, o, c) => { const u = k.u(s), m = k.out(u, y), p = k.at(u, y, o), l = hypot(m[2], m[0]) || 1, a = [m[2] / l * w / 2, 0, -m[0] / l * w / 2]; h.k = c; h.quad([p[0] - a[0], y - t / 2, p[2] - a[2]], [p[0] + a[0], y - t / 2, p[2] + a[2]], [p[0] + a[0], y + t / 2, p[2] + a[2]], [p[0] - a[0], y + t / 2, p[2] - a[2]], m); };
      for (let i = 0; i < (full ? 20 : 10); i++) { const s = R() * shaft.len, y = lerp(4, 150, R()), n = 5 + floor(12 * R()), g = 1.7 + 2 * R(), z = 1 + y / 160; for (let j = 0; j < n && y + j * g * z < 176; j++) if (R() > .4 && !inSlit(shaft, s - .5, s + .5, y + j * g * z)) pane(shaft, s, y + j * g * z, .2 * z, .32 * z, 1.35 + .1 * R(), W[i % 2]); }
      for (let i = 0; i < 26; i++) { const y = lerp(30, 176, R()); pane(shaft, R() * shaft.len, y, R() < .5 ? 1.5 : .3, R() < .5 ? .28 : 1.6, 1.5, W[2]); } for (const [k, a, b, n] of [[flare, 181, 198, 14], [low, 201, 210, 20], [slab, 212, 219, 26]]) for (let i = 0; i < n; i++) pane(k, R() * k.len, lerp(a, b, R()), .4 + 1.1 * R(), .3, .85, W[i % 3]); }
    return { hull: h.geo('hull'), glow: h.geo('glow') };
  }

  // ---------------------------------------------------------------- a Harrow. Built upright, blunt end up, blade to +z, then laid down
  function harrowParts({ lit, detail, broken }) {
    const h = new Heap(), R = K.rng(41), full = detail > .5, F = p => lit ? p : [.02, .018, .018], CY = 10, CUT = broken ? -21 : -99;
    if (broken) { const N = (a, b) => sin(a * 1.7 + b * 2.3) * .5 + sin(a * 3.1 - b * 1.3) * .5; h.warp = p => { let [x, y, z] = p; if (y < -4) { const k = (-4 - y) / 17; x += 2.6 * k * k; z -= 1.8 * k * k; } if (x > 2.4 && y > 4 && y < 17) { const k = x - 2.4; x -= k * .5; z -= k * .55; y -= k * .3; } return [x + .16 * N(y, z), y + .1 * N(z, x), z + .16 * N(x, y)]; }; }
    const body = new Skin([[-9, .12, .15, .2, 2], [-6, .5, .6, .9, 1.6], [0, 1.4, 1.2, 2.2, 1.2], [4, 2.5, 1.7, 3.8, .92], [7, 4.4, 2, 6.4, .74], [9, 6, 2.1, 8.6, .66], [11, 6.1, 2.1, 8.9, .66], [13, 4.6, 2, 6.6, .74], [15.5, 2.9, 1.7, 4.2, .95], [20, 1.8, 1.4, 2.4, 1.6], [26, 1.4, 1.2, 1.4, 2.4], [30.5, 1, .8, .8, 2.4]]);
    h.ink('hull', '#2c3138', .7); body.shell(h, full ? 64 : 28, full ? [-9, -6, -3, 0, 2, 4, 5.5, 7, 8, 9, 10, 11, 12, 13, 14, 15.5, 18, 20, 26, 30.5] : [-9, -4, 0, 4, 7, 9, 11, 13, 15.5, 20, 30.5]); body.lid(h, 30.5, 1, 24);
    // long narrow plates that lie along the ship like feathers
    const gone = broken ? .5 : .88; for (const [a, b, rows, wide] of [[-6, 6, [3, 6], [.5, 1.2]], [5, 15, [1.6, 3.4], [.6, 1.7]], [15, 30, [4, 9], [.5, 1.4]]]) body.clad(h, R, { y0: a, y1: b, rows: full ? rows : rows.map(v => v * 1.8), wide: full ? wide : wide.map(v => v * 2.6), off: [.05, .34], keep: gone, col: DARK, cut: 1 });
    // a blade from a to b: a flat six-sided bar that narrows to a point
    const vane = (a, b, w, t, flat, n = full ? 4 : 2) => { const d = V(...b).sub(V(...a)).normalize(), f = V(...flat), u = V().crossVectors(d, f).normalize(), q = u.clone().cross(d); h.loft(ROW(0, 1, n).map(k => { const c = a.map((v, i) => lerp(v, b[i], k)), W = w * (1 - k ** 1.6 * .93), H = t * (1 - k * .8); return [[W, 0], [W * .5, H], [-W * .5, H], [-W, 0], [-W * .5, -H], [W * .5, -H]].map(([x, y]) => [c[0] + u.x * x + q.x * y, c[1] + u.y * x + q.y * y, c[2] + u.z * x + q.z * y]); })); };
    const tint = () => h.ink('hull', R() < .3 ? PALE[floor(R() * 3)] : DARK[floor(R() * 4)], lerp(.7, 1.1, R()));
    // the torn tips of both wings and of the fin behind: feathers of unequal length in two groups with a gap between them
    const FEATHERS = full ? [[14.4, 14, .56], [13.2, 13.4, .8], [12, 12.8, 1.03], [11, 11.8, .9], [9.4, 9.4, .74], [8.2, 8.2, 1.05], [7, 7.6, .82], [5.6, 6.8, .58]] : [[13, 12.8, .95], [8.4, 8, 1]];
    for (const s of [-1, 1]) for (const [y0, y1, k] of FEATHERS) { tint(); vane([s * 1.2, y0 + 1.4 * R(), .4 - R()], [s * 6.5 * k, y1, -.6 - .5 * R()], full ? .95 : 1.5, .2, [0, .15, 1]); }
    for (const [y0, y1, k] of FEATHERS) { tint(); vane([.3 * (R() - .5), y0 + 1.4 * R(), -1.6], [.5 * (R() - .5), y1, -9.5 * k], full ? 1 : 1.6, .22, [1, .1, 0]); }

    // the two blades with the slit between them. [height, across, front edge, back edge, half thickness]
    const LONG = [[35, -.95, 3.4, 1.2, .35], [34.2, -.95, 4.6, -.1, .7], [30, -.95, 5.2, -.6, .82], [22, -.95, 5.45, -.4, .85], [16, -.95, 5.5, .6, .85], [13.4, -.95, 5.5, 2.3, .8], [4, -.9, 5.45, 2.7, .74], [-7, -.75, 5.1, 2.7, .68], [-8.6, -.7, 5, 2.5, .68], [-10, -.65, 4.95, 1.2, .66], [-16, -.5, 4.6, 1.1, .58], [-21, -.4, 4.3, 1.2, .5], [-27, -.2, 3.8, 1.3, .38], [-32, 0, 3.2, 1.5, .22], [-33.4, .05, 2.9, 1.6, .16], [-33.6, .05, 2.3, 1.6, .14], [-35, .1, 1.9, 1.75, .04]];
    const SHORT = [[33.6, .85, 3.2, 1.2, .3], [32.8, .85, 4.3, .1, .6], [28, .9, 4.9, -.3, .72], [20, .95, 5.1, .3, .76], [15, .95, 5.1, 1.2, .74], [13.4, .95, 5.1, 2.4, .7], [4, .9, 5, 2.7, .66], [-7, .7, 4.6, 2.7, .55], [-14, .5, 4.1, 2.5, .42], [-22, .3, 3.5, 2.5, .24], [-27, .2, 3, 2.7, .05]];
    const edge = (B, y) => { for (let i = 1; i < B.length; i++) if (y >= B[i][0]) { const k = (y - B[i][0]) / (B[i - 1][0] - B[i][0]); return B[i].map((v, j) => lerp(v, B[i - 1][j], clamp(k, 0, 1))); } return B[B.length - 1]; };
    for (const [n, B0] of [[0, LONG], [1, SHORT]]) {
      const B = B0.filter(b => b[0] > CUT); if (B.length < B0.length) { const e = edge(B0, CUT); B.push([CUT, ...e.slice(1)], [CUT - 1.6, e[1], e[2], lerp(e[2], e[3], .4), e[4] * .7], [CUT - 2.6, e[1], e[2] - .3, e[2] - .5, .06]); }
      h.ink('hull', '#4a525c', .85); h.loft(B.map(([y, x, f, b, t]) => { const c = min(1, (f - b) * .34), m = min(.4, (f - b) * .2); return [[x, y, f], [x + t, y, f - c], [x + t, y, b + m], [x, y, b], [x - t, y, b + m], [x - t, y, f - c]]; }));
      // plates and slots on its sides, a pale worn edge along its front
      for (let i = 0; i < (full ? 120 : 14); i++) { const y = lerp(max(B[B.length - 1][0] + 6, -30), 32, R()), [, x, f, b, t] = edge(B, y), L = (full ? 1 : 2.2) * (.8 + 3.2 * R() * R()), w = (f - b - 1.4) * (.12 + .25 * R()); if (w < .1 || broken && R() < .4) continue; tint(); h.block([x + (R() < .5 ? 1 : -1) * t, y, lerp(b + .5 + w, f - 1.1 - w, R())], [.04 + .1 * R(), 0, 0], [0, L, 0], [0, 0, w]); }
      if (full) { h.ink('hull', PALE[1], .9); for (let y = 31; y > B[B.length - 1][0] + 5; y -= 2.3) { if (R() < .25) continue; const a = edge(B, y), b = edge(B, y - 2); h.rod([a[1], y, a[2] + .02], [b[1], y - 2, b[2] + .02], .09, .09, 4); } }
    }
    // ties between the two blades, above and below the light
    for (const y of full ? [31, 27, 23, 19, 15.5, 2, -3, -8, -13] : [24, 0, -10]) { const a = edge(LONG, y), b = edge(SHORT, y); h.ink('hull', '#363c44'); h.block([(a[1] + b[1]) / 2, y, (a[2] + a[3]) / 2 - .3], [abs(a[1] - b[1]) / 2, 0, 0], [0, .7 + .8 * R(), 0], [0, 0, .7]); }

    // the light: a red ember held between the blades and the body, dark bars over it
    h.ink('glow', '#ffffff'); { const n = full ? 24 : 12, m = full ? 14 : 8, p = (i, j) => { const a = i / m * PI, b = j / n * 2 * PI; return [1.95 * sin(a) * cos(b), CY + 3.1 * cos(a), 2.75 + 1.5 * sin(a) * sin(b)]; }, c = i => { const a = sin(i / m * PI), k = broken ? .35 : 1; return F([(.22 + 1 * a * a) * k, (.004 + .016 * a ** 4) * k, .005 * k]); }; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]; h.quad(...q, [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2 - CY, (q[0][2] + q[2][2]) / 2 - 2.75], [c(i), c(i), c(i + 1), c(i + 1)]); } }
    h.ink('hull', '#22252a'); for (let i = -2; i <= 2; i++) { const y = CY + i * 1.05, w = 2.05 * Math.sqrt(1 - (i / 3.3) ** 2); for (const s of [-1, 1]) { h.rod([s * w, y, 2.2], [s * w * .72, y, 4.1], .1, .1, 4); h.rod([s * w, y, 2.2], [s * w * .8, y, 1], .1, .1, 4); } }
    if (lit && !broken) { h.ink('glow', '#ffffff'); for (let i = 0; i < 16; i++) { const y = lerp(-26, 30, R()), s = R() < .5 ? 1 : -1, [, x, f, b, t] = edge(LONG, y); h.k = [.9, .05, .02]; h.quad([x + s * (t + .16), y, b + .8], [x + s * (t + .16), y + .5, b + .8], [x + s * (t + .16), y + .5, b + .92], [x + s * (t + .16), y, b + .92], [s, 0, 0]); } }
    // laid down: the point to +z, the blade underneath
    const lay = new T.Matrix4().set(-1, 0, 0, 0, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, 0, 1), out = { hull: h.geo('hull', 9), glow: h.geo('glow') }; for (const g of Object.values(out)) g && g.applyMatrix4(lay); return out;
  }

  // ---------------------------------------------------------------- an Asgardian skiff, bow to +z, its deck at .6
  const DECK = .6;
  function skiffParts({ lit, detail, guns }) {
    const h = new Heap(), R = K.rng(53), full = detail > .5, F = p => lit ? p : [.03, .025, .02], BR = ['#8a7d6a', '#756a5b', '#978873'], PEW = ['#a09f9b', '#8f8f8d', '#aaa8a2'], ink = (c, v = 1) => h.ink('bronze', c, v);
    // along the boat: [z, half width at the rim, height of the rim, height of the keel]
    const ST = [[-4.7, .95, 1.5, .95], [-4.2, 1.45, 1.36, .62], [-3.2, 1.76, 1.2, .34], [-1.8, 1.86, 1.1, .22], [0, 1.82, 1.1, .2], [1.5, 1.6, 1.28, .26], [2.7, 1.25, 1.68, .46], [3.7, .84, 2.3, .9], [4.4, .48, 3, 1.62], [4.85, .22, 3.65, 2.5], [5.05, .05, 4.15, 3.5]], N = ST.length - 1;
    const st = t => { const i = min(N - 1, floor(t)), k = t - i, p = j => ST[clamp(j, 0, N)]; return ST[i].map((_, a) => { const [q, b, c, d] = [p(i - 1)[a], p(i)[a], p(i + 1)[a], p(i + 2)[a]]; return .5 * (2 * b + (c - q) * k + (2 * q - 5 * b + 4 * c - d) * k * k + (3 * b - q - 3 * c + d) * k ** 3); }); };
    const sec = (t, a, d = 0) => { const [z, W, G, Kz] = st(t), w = max(.01, W - d), b = min(G - .02, Kz + d), u = a * PI / 2; return [sign(u) * abs(sin(u)) ** .72 * w, G - (G - b) * cos(u) ** .62, z]; }, tz = z => { let a = 0, b = N; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; st(m)[0] < z ? a = m : b = m; } return (a + b) / 2; };
    const nt = full ? 40 : 14, na = full ? 18 : 8, TS = ROW(0, N, nt), AS = ROW(-1, 1, na);
    for (const d of [0, .1]) { ink(d ? '#6a635a' : '#5d554b', d ? .85 : 1); for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) { const q = [sec(TS[i], AS[j], d), sec(TS[i], AS[j + 1], d), sec(TS[i + 1], AS[j + 1], d), sec(TS[i + 1], AS[j], d)], m = (AS[j] + AS[j + 1]) / 2 * PI / 2, k = d ? -1 : 1; h.quad(...q, [k * sin(m), -k * cos(m), 0]); } }
    ink('#5d554b'); for (let j = 0; j < na; j++) h.quad(sec(0, AS[j]), sec(0, AS[j + 1]), [0, 1.5, -4.7], [0, 1.5, -4.7], [0, 0, -1]);
    // the rim: one profile of several ridges drawn along the gunwale. [outward, up]
    const RIM = full ? [[-.14, -.2], [-.14, .02], [-.09, .065], [-.03, .065], [-.01, .015], [.04, .075], [.1, .07], [.13, .01], [.19, 0], [.23, -.07], [.2, -.15], [.16, -.165], [.2, -.23], [.18, -.32], [.13, -.345], [.15, -.41], [.05, -.46]] : [[-.12, -.16], [-.1, .05], [.1, .05], [.17, -.08], [.07, -.25]], nr = full ? 48 : 14, TR = ROW(0, N, nr);
    for (const s of [-1, 1]) for (let i = 0; i < nr; i++) for (let j = 0; j + 1 < RIM.length; j++) { const P = (t, [o, u]) => { const [z, W, G] = st(t), k = clamp(W / .5, .02, 1); return [s * max(0, W + o * k), G + u, z]; }, a = RIM[j], b = RIM[j + 1]; ink(j % 4 === 1 || j % 4 === 2 ? '#b3a58c' : BR[j % 3], j % 3 === 2 ? .7 : 1); h.quad(P(TR[i], a), P(TR[i], b), P(TR[i + 1], b), P(TR[i + 1], a), [s * -(b[1] - a[1]) * -1, -(b[0] - a[0]) * -1, 0].map((v, q) => q === 0 ? s * (a[1] - b[1]) : q === 1 ? b[0] - a[0] : 0)); }
    // the stem, which closes the bow between the two sides
    ink('#978873'); for (const [a, b] of [[7.6, 8.4], [8.4, 9.2], [9.2, N]]) { const p = st(a), q = st(b); h.loft([[p, .09], [q, .07]].map(([[z, , G], w]) => [[-w, G + .06, z - .1], [w, G + .06, z - .1], [w, G - .34, z + .06], [-w, G - .34, z + .06]])); }
    // ribs and long strakes on the outside, thin and brighter
    const rib = full ? 34 : 8; for (let i = 1; i < rib; i++) { const t = i / rib * N, A = ROW(.16, .93, full ? 5 : 2); for (const s of [-1, 1]) for (let j = 0; j + 1 < A.length; j++) { ink(i % 3 ? '#a09078' : '#bdae92'); h.rod(sec(min(N, t + .07 * j), s * A[j], -.012), sec(min(N, t + .07 * j + .07), s * A[j + 1], -.012), i % 3 ? .016 : .028, i % 3 ? .016 : .028, 4); } }
    if (full) for (const s of [-1, 1]) for (const a of [.3, .52, .74]) for (let i = 1; i < 32; i++) { ink('#93866f'); h.rod(sec(i / 32 * N, s * a, -.01), sec((i + 1) / 32 * N, s * a, -.01), .018, .018, 4); }
    ink('#93866f'); for (let i = 0; i < nt; i++) h.rod(sec(TS[i], 0, -.02), sec(TS[i + 1], 0, -.02), .06, .06, full ? 6 : 4);

    // the deck, its gratings, and the one lit grille
    const half = z => { const [, W, G, Kz] = st(tz(z)), b = Kz + .1, c = clamp((G - DECK) / (G - b), 0, 1) ** (1 / .62); return (W - .1) * Math.sqrt(1 - c * c) ** .72 + .02; }, Z = ROW(-4, 2.9, full ? 18 : 7); ink('#5a5148', .8); for (let i = 0; i + 1 < Z.length; i++) h.quad([-half(Z[i]), DECK - .02, Z[i]], [half(Z[i]), DECK - .02, Z[i]], [half(Z[i + 1]), DECK - .02, Z[i + 1]], [-half(Z[i + 1]), DECK - .02, Z[i + 1]], [0, 1, 0]);
    if (full) for (const s of [-1, 1]) for (let z = -2.5; z < 2.2; z += .82) { const w = min(.5, half(z) * .4), x = s * (.18 + w); ink('#8c8272'); h.block([x, DECK, z - .36], [w, 0, 0], [0, .022, 0], [0, 0, .02]); h.block([x, DECK, z + .36], [w, 0, 0], [0, .022, 0], [0, 0, .02]); for (const e of [-1, 1]) h.block([x + e * w, DECK, z], [.02, 0, 0], [0, .022, 0], [0, 0, .36]); ink('#6f675b'); for (let i = 0; i < 9; i++) h.block([x, DECK - .005, z - .3 + i * .075], [w, 0, 0], [0, .012, 0], [0, 0, .016]); }
    h.ink('glow', '#ffffff'); for (let i = 0; i < 4; i++) { h.k = F([1.4, .24, .03]); const z = -2.15 + i * .13; h.quad([.98, .72, z], [1.5, .872, z], [1.5, .872, z + .08], [.98, .72, z + .08], [-.3, 1, 0]); } ink('#6b604f'); h.block([1.25, .745, -1.93], [.31, .09, 0], [-.012, .03, 0], [0, 0, .33]);

    // two domed shells at the stern, panels between raised seams, and the helm between them
    for (const s of [-1, 1]) {
      // the shell: an arched hood open to the bow, from the rim to the helm
      const n = full ? 16 : 7, m = full ? 8 : 3, P = (i, j, o = 0) => { const a = i / n * PI, k = j / m, w = lerp(.84, .5, k * k), t = lerp(.92, .34, k * k); return [s * (1 - cos(a) * (w + o)), 1.02 + sin(a) ** .8 * (t + o), -2.75 - 1.62 * k + .32 * sin(a) * (1 - k)]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], a = (i + .5) / n * PI; ink(i < 3 || i >= n - 2 ? BR[(i + j) % 3] : PEW[(i >> 1) % 3], .95); h.quad(...q, [-s * cos(a), sin(a), .1]); }
      if (full) for (const i of [2, 5, 8, 11, 14]) for (let j = 0; j < m; j++) { ink('#b0a288'); h.rod(P(i, j, .012), P(i, j + 1, .012), .026, .026, 5); }
      for (let i = 0; i < n; i++) { ink('#b0a188'); h.rod(P(i, 0, .02), P(i + 1, 0, .02), .045, .045, full ? 6 : 4); }
const mb = full ? 6 : 2, B = (i, j, o = 0) => { const a = P(i, 0, -.02), u = 1 - j / mb, c = [s, .66, -2.8], q = .62 * Math.sqrt(1 - u * u) + o; return [lerp(c[0], a[0], u), lerp(c[1], a[1], u), lerp(c[2], a[2], u) + q]; }; for (let i = 0; i < n; i++) for (let j = 0; j < mb; j++) { ink(PEW[(i >> 1) % 3], j === 0 ? .8 : 1); h.quad(B(i, j), B(i + 1, j), B(i + 1, j + 1), B(i, j + 1), [0, .3, 1]); } if (full) for (const i of [2, 5, 8, 11, 14]) for (let j = 0; j + 1 < mb; j++) { ink('#b5aa96'); h.rod(B(i, j, .012), B(i, j + 1, .012), .022, .022, 5); }
      // the tall fin beside it, two flat tubes side by side, and the vents at its foot
      const fin = (o, w) => { const B = [[2.05, .7, .09], [2.08, 1.2, .115], [2.15, 2.1, .11], [2.29, 3.4, .085], [2.41, 4.5, .045], [2.46, 5, .012]]; ink(o ? PEW[0] : BR[2]); h.loft(B.map(([x, y, t]) => [[t * .55, w * t * .5], [t * .55, -w * t * .5], [0, -w * t], [-t * .55, -w * t * .5], [-t * .55, w * t * .5], [0, w * t]].map(([a, b]) => [s * (x + a), y, -3.05 + o * t + b]))); }; fin(-.85, 1); fin(1.05, .75);
      ink('#575048'); h.block([s * 1.94, .86, -3.05], [.12, 0, 0], [0, .36, 0], [0, 0, .32]); h.ink('glow', '#ffffff'); for (let i = 0; i < 4; i++) { const z = -3.31 + i * .16, x = s * 2.075, lo = F([1.5, .27, .035]), hi = F([.6, .07, .008]); h.quad([x, .54, z], [x, .54, z + .1], [x + s * .03, 1.3, z + .1], [x + s * .03, 1.3, z], [s, 0, 0], [lo, lo, hi, hi]); } h.k = F([1.1, .17, .02]); h.quad([s * 1.84, .6, -2.72], [s * 2.04, .6, -2.72], [s * 2.04, 1.15, -2.72], [s * 1.84, 1.15, -2.72], [0, 0, 1]);
      // bent pipes that come down to the ground: it stands on them
      for (const z of full ? [-3.2, -2.9, 1.1] : [-3, 1.1]) { const x = z > 0 ? 1.5 : 1.7, L = [[x, .62], [x + .26, .6], [x + .34, .48], [x + .34, .02]]; ink('#998d7b'); for (let i = 0; i < 3; i++) h.rod([s * L[i][0], L[i][1], z], [s * L[i + 1][0], L[i + 1][1], z], .05, .05, full ? 7 : 4); h.rod([s * (x + .34), .05, z], [s * (x + .34), 0, z], .06, .13, full ? 8 : 4); }
    }
    // the helm: a pedestal, a bar to hold, two small lamps
    ink('#70675a'); h.block([0, .98, -3.3], [.13, 0, 0], [0, .4, .05], [0, -.02, .1]); ink('#b0a188'); h.rod([0, 1.38, -3.26], [0, 1.55, -2.98], .035, .03, 6); h.rod([-.2, 1.55, -2.98], [.2, 1.55, -2.98], .026, .026, 6);
    for (const s of [-1, 1]) { const n = full ? 12 : 6; ink('#8f836e'); h.turn(s * .22, 1.2, [[.1, -3.3], [.1, -3.12], [.075, -3.1]], n); h.ink('glow', '#ffffff', 1); h.k = F([1.6, .6, .14]); h.turn(s * .22, 1.2, [[.075, -3.11], [.01, -3.09]], n); }
    // a gun of six barrels on each side, on a fork at the rim
    if (guns) for (const s of [-1, 1]) { const x = s * 1.36, y = 1.86, z = 1.75, n = full ? 6 : 4; ink('#70675a'); h.rod([x, 1.05, z], [x, 1.6, z], .07, .05, n); h.rod([x - .17, 1.62, z], [x + .17, 1.62, z], .04, .04, n); for (const e of [-1, 1]) h.rod([x + e * .17, 1.6, z], [x + e * .17, y, z], .03, .03, n); ink('#5b554c'); h.turn(x, y, [[.02, z - .5], [.12, z - .48], [.15, z - .3], [.15, z + .2], [.11, z + .3], [.02, z + .3]].reverse(), full ? 14 : 7); ink('#8f8272'); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, u = x + .075 * cos(a), v = y + .075 * sin(a); h.rod([u, v, z + .25], [u, v, z + 1.35], .024, .024, full ? 6 : 3); } ink('#b0a188'); for (const q of [.55, 1, 1.3]) h.turn(x, y, [[.115, z + q + .05], [.115, z + q]], full ? 14 : 7); h.rod([x - .1, y - .02, z - .48], [x - .1, y - .02, z - .72], .02, .02, 4); h.rod([x + .1, y - .02, z - .48], [x + .1, y - .02, z - .72], .02, .02, 4); }
    return { bronze: soften(h.geo('bronze', 1.6), 32), glow: h.geo('glow') };
  }

  // faces that meet at less than an angle share their light, so that a curved shell looks curved
  const soften = (g, deg) => { const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, at = new Map(), lim = cos(deg * PI / 180), out = new Float32Array(N.length); for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e3)},${Math.round(P[i * 3 + 1] * 2e3)},${Math.round(P[i * 3 + 2] * 2e3)}`; at.has(k) ? at.get(k).push(i) : at.set(k, [i]); } for (const L of at.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) if (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] > lim) { x += N[j * 3]; y += N[j * 3 + 1]; z += N[j * 3 + 2]; } const l = hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; } g.attributes.normal.array.set(out); return g; };

  // one ship as a group of meshes, or many of one kind in the same draws
  const ship = (name, parts, o) => { const g = new T.Group(); g.name = name; for (const [k, geo] of Object.entries(parts)) if (geo) { const m = new T.Mesh(geo, MAT[k]()); m.name = `${name}, ${k}`; m.castShadow = k !== 'glow' && o.shadow !== false; m.receiveShadow = k !== 'glow'; g.add(m); } return g; };
  const many = (name, parts, list, o) => { const g = new T.Group(), M = new T.Matrix4(), q = new T.Quaternion(); g.name = name; for (const [k, geo] of Object.entries(parts)) if (geo) { const m = new T.InstancedMesh(geo, MAT[k](), list.length); m.name = `${name}, ${k}`; m.frustumCulled = false; m.castShadow = k !== 'glow' && o.shadow !== false; m.receiveShadow = k !== 'glow'; list.forEach((p, i) => m.setMatrixAt(i, M.compose(V(...p.at), q.setFromEuler(new T.Euler(...(p.turn || [0, 0, 0]))), V(1, 1, 1).multiplyScalar(p.scale || 1)))); g.add(m); } return g; };
  const slots = (g, L) => { g.slots = {}; for (const [n, p] of Object.entries(L)) { const q = new T.Object3D(); q.name = n; q.position.set(...p); g.add(q); g.slots[n] = q; } return g; };

  const harrowOf = o => { const lit = o.lit !== false, detail = (o.detail ?? 1) > .5 ? 1 : 0, broken = !!o.broken; return once(`harrow${lit}${detail}${broken}`, () => harrowParts({ lit, detail, broken })); };
  const harrow = (S, o = {}) => { const g = slots(ship('Harrow', harrowOf(o), o), { core: [0, -2.75, -10], point: [0, -1.8, o.broken ? 23 : 35] }); g.size = { length: 70, span: 13, height: 15 }; return g; };
  const harrows = (S, list, o = {}) => many('Harrows', harrowOf(o), list, o);

  const skiffOf = o => { const lit = o.lit !== false, detail = (o.detail ?? 1) > .5 ? 1 : 0, guns = !!o.guns; return once(`skiff${lit}${detail}${guns}`, () => skiffParts({ lit, detail, guns })); };
  const skiff = (S, o = {}) => { const g = slots(ship('Skiff', skiffOf(o), o), { steer: [0, DECK, -2.6], left: [-.62, DECK, -.6], right: [.62, DECK, .5], gunLeft: [1.36, DECK, .75], gunRight: [-1.36, DECK, .75] }); g.deck = DECK; g.size = { length: 10, span: 5, height: 5 }; return g; };
  const skiffs = (S, list, o = {}) => many('Skiffs', skiffOf(o), list, o);

  function ark(S, o = {}) {
    const lit = o.lit !== false, detail = (o.detail ?? 1) > .5 ? 1 : 0, g = ship('The Ark', once(`ark${lit}${detail}`, () => arkParts({ lit, detail })), o);
    g.size = { height: 260, span: 195, shaft: 33, foot: 17 }; return slots(g, { core: [0, 218.6, 14], door: [0, 0, 9], top: [-5.4, 260, 12] });
  }

  window.SHIPSDW = { ark, harrow, harrows, skiff, skiffs };
})();
