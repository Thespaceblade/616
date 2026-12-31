// 616 | Knowhere's head, for scenes/knowhere.js: the severed head of a Celestial, mined out from the inside. One field of distances gives the
// outside, the holes in it and the cavern within, so the two always agree in shape and scale, and buildings can be stood on either.
//
//   KNOWHERE_HEAD.field(x, y, z)       how far a point is from bone, in metres: below 0 inside the bone. +y up, the face to +z, 0 the middle of the head
//   KNOWHERE_HEAD.cavern(x, y, z)      the same for the hollow alone: below 0 in the open space inside
//   KNOWHERE_HEAD.wall(from, dir)      the first place a line from inside the cavern meets its wall: { p, n } or null
//   KNOWHERE_HEAD.build(S, o)          the bone, in 27 pieces. o.cell: metres between its points (45; 66 on phones)
//   KNOWHERE_HEAD.EYE                  the round opening in the eye: { at, r, front, back }
//   KNOWHERE_HEAD.LIGHTS               the lamps of the city as a block of light any surface or haze can read (add, finish)
//   KNOWHERE_HEAD.GLSL, .uniforms      light and dust inside, and starlight outside, for every material of this scene
//
// The form follows published stills of Guardians of the Galaxy (2014): a smooth, cracked cranium with a ragged hole over one eye; a torn brow; a round
// lens of rings in that eye and an empty socket for the other; an open nose; cheeks and jaw in shreds with the sky behind them; a narrow chin;
// slabs of ruin on the crown; spikes and works at the back. The width is Framestore's: about three miles. Every other measure is judged.
window.KNOWHERE_HEAD = (() => {
  'use strict';
  const T = THREE, { sqrt, max, min, abs, floor, hypot, exp, sin, cos, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full';
  const EYE = { at: V(880, -120, 1560), r: 290, wide: 520, front: 2050, back: 1150 };

  // ------------------------------------------------------------------ noise for the shape itself
  const H = (() => { const R = K.rng(9016), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = R(); return t; })();
  function noise(x, y, z) {
    const i = floor(x), j = floor(y), k = floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
    const h = (a, b, c) => H[((i + a) * 73 + (j + b) * 1571 + (k + c) * 337) & 4095];
    const a = h(0, 0, 0) + (h(1, 0, 0) - h(0, 0, 0)) * u, b = h(0, 1, 0) + (h(1, 1, 0) - h(0, 1, 0)) * u, c = h(0, 0, 1) + (h(1, 0, 1) - h(0, 0, 1)) * u, d = h(0, 1, 1) + (h(1, 1, 1) - h(0, 1, 1)) * u;
    return (a + (b - a) * v) * (1 - w) + (c + (d - c) * v) * w;
  }
  const fbm = (x, y, z, n) => { let s = 0, a = .5, k = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); k += a; a *= .5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 5.3; } return s / k; };

  // ------------------------------------------------------------------ the shape, in kilometres
  const sm = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * .25; }, sx = (a, b, k) => -sm(-a, -b, k);
  const ell = (x, y, z, a, b, c, r, s, t) => { x -= a; y -= b; z -= c; const k0 = hypot(x / r, y / s, z / t), k1 = hypot(x / (r * r), y / (s * s), z / (t * t)); return k1 < 1e-6 ? -min(r, s, t) : k0 * (k0 - 1) / k1; };
  const cap = (x, y, z, A, B, r, q) => { const ax = x - A[0], ay = y - A[1], az = z - A[2], bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], h = clamp((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(ax - bx * h, ay - by * h, az - bz * h) - (r + (q - r) * h); };
  const box = (x, y, z, c, h, turn) => { x -= c[0]; y -= c[1]; z -= c[2]; const s = sin(turn), k = cos(turn), u = abs(x * k - y * s) - h[0], v = abs(x * s + y * k) - h[1], w = abs(z) - h[2]; return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0); };
  const ex = EYE.at.x / 1000, ey = EYE.at.y / 1000;

  function cav(x, y, z) {
    let d = sm(ell(x, y, z, 0, .78, -.45, 1.95, 1.62, 2.2), ell(x, y, z, 0, -.75, .05, 1.28, 1.25, 1.35), .5);
    if (d > .5) return d; const f = fbm(x * 1.4 + 9, y * 1.4, z * 1.4, 3) - .5; d += f * .42;
    // worked in benches, as an open pit is: the walls step where they were dug
    const b = y * 6.5 + f * 3, s = b - floor(b); return d + .035 * (s < .82 ? s / .82 - .5 : (1 - s) / .18 - .5);
  }
  function solid(x, y, z) {
    const m = abs(x);
    let d = ell(x, y, z, 0, 1.02, -.42, 2.38, 2.12, 2.72);                                             // the cranium
    d = sm(d, ell(x, y, z, 0, -.35, .75, 1.72, 1.35, 1.5), .5);                                          // the middle of the face
    d = sm(d, cap(m, y, z, [.12, .44, 2.2], [1.5, .34, 1.62], .3, .34), .22);                            // brow
    d = sm(d, cap(m, y, z, [1.62, -.34, 1.1], [.62, -.92, 1.95], .3, .27), .22);                         // cheekbones
    d = sm(d, cap(m, y, z, [1.62, .3, 1.35], [1.6, -.4, 1.12], .2, .22), .16);
    d = sm(d, cap(x, y, z, [0, .3, 2.2], [.02, -.62, 2.42], .2, .12), .18);                              // bridge of the nose
    d = sm(d, ell(x, y, z, 0, -1.36, 1.5, .98, .55, .85), .22);                                          // upper jaw
    d = sm(d, ell(x, y, z, 0, -1.0, -1.1, 1.0, 1.7, 1.0), .4);                                           // what is left of the neck
    let j = cap(m, y, z, [1.42, -.8, .3], [1.18, -2.15, .72], .25, .27); j = sm(j, cap(m, y, z, [1.18, -2.15, .72], [.38, -2.98, 1.82], .27, .3), .15); j = sm(j, ell(x, y, z, 0, -3.05, 1.86, .62, .42, .42), .2);
    d = sm(d, j, .12);
    // spikes and slabs: what stands out at the back and on the crown
    let k = min(cap(x, y * 1.7, z, [1.5, 1.6, -1.9], [3.0, 1.95, -3.3], .5, .015), cap(x * 1.5, y, z, [-1.9, 1.5, -2.1], [-3.4, 2.1, -3.9], .42, .02), cap(x, y, z, [.5, -.6, -1.9], [.9, -1.3, -4.1], .3, .02), cap(x, y, z, [-.9, -1.4, -1.5], [-1.9, -2.3, -3.2], .26, .02), cap(x, y, z, [.3, -2.0, -1.0], [.2, -3.7, -1.9], .34, .03));
    if (k < .5) k = k / 1.5 + (fbm(x * 2.2, y * 5, z * 2.2, 3) - .5) * .34; d = sm(d, k, .16);
    if (y > 2.2) d = min(d, box(x, y, z, [.62, 3.02, -1.0], [.62, .26, .5], .2), box(x, y, z, [-.55, 3.16, -.35], [.13, .36, .16], -.1), box(x, y, z, [-1.1, 2.86, -1.2], [.42, .22, .3], -.32));
    if (d > .45) return d;
    // sockets, nose, mouth
    d = sx(d, -ell(x, y, z, ex, ey, 2.28, .70, .56, .74), .12); d = sx(d, -ell(x, y, z, -ex, ey, 2.2, .64, .54, .62), .12);
    d = sx(d, -ell(x, y, z, 0, -.88, 2.42, .30, .42, .55), .08);
    d = sx(d, -ell(x, y, z, 0, -2.08, 1.5, .86, .44, 1.5), .16); d = sx(d, -ell(m, y, z, 1.5, -1.45, 1.35, .42, .55, .6), .14);
    d = sx(d, -ell(m, y, z, 2.35, .35, 1.0, .42, .6, .8), .3);                                           // temples
    if (abs(d) > .4) return d;
    const low = clamp((.25 - y) / 1.1, 0, 1), f = fbm(x * 1.15, y * 1.15, z * 1.15 + 4, 4) - .5, rid = 1 - abs(2 * fbm(x * 2.3 + 20, y * 1.2, z * 2.3, 3) - 1);
    d += f * (.16 + .5 * low) + (.7 - rid) * .3 * low;
    // the face hangs in shreds: hollows eaten into it from the front and sides
    const eat = fbm(x * 1.9 + 31, y * 1.5 + 12, z * 1.9, 3); if (low > 0) d = sx(d, (eat - .60) * 1.1 * low - (1 - low) * .5, .06);
    // plates of the skull stand a little proud of each other
    const pl = fbm(x * .8 + 50, y * .8, z * .8, 2); d += (pl > .52 ? .02 : 0) * (1 - low) * clamp((pl - .52) * 40, 0, 1);
    // the broken places in the cranium
    const rag = (fbm(x * 3.1, y * 3.1, z * 3.1 + 40, 3) - .5) * .5;
    d = max(d, -(ell(x, y, z, 1.0, 1.75, 1.7, .72, .56, 1.0) + rag), -(ell(x, y, z, -1.15, 2.05, 1.55, .5, .3, .4) + rag), -(ell(x, y, z, 2.25, 1.35, -.3, .5, .22, .3) + rag));
    return d;
  }
  function fieldK(x, y, z) {
    let d = solid(x, y, z); const c = cav(x, y, z); d = max(d, -c);
    // the floor under the city is whole beneath the eye
    if (y < -.5 && x > .5) d = min(d, max(ell(x, y, z, 1.16, -1.0, -.62, .55, .34, .55), -c));
    // the throat behind the eye, bored through for ships
    const t = max(hypot(x - ex, y - ey) - EYE.wide / 1000, 1.0 - z); d = max(d, -t);
    return z > -.3 && z < 2 ? max(d, -cap(x, y, z, [ex, ey, 1.15], [ex - .3, ey, .2], .56, .72)) : d;   // and what lies behind it dug away, so that the city shows through
  }
  const field = (x, y, z) => 1000 * fieldK(x / 1000, y / 1000, z / 1000), cavern = (x, y, z) => 1000 * cav(x / 1000, y / 1000, z / 1000);
  const normal = (x, y, z, e = 14) => V(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
  function wall(from, dir, reach = 6000) {
    let t = 0; for (let i = 0; i < 90 && t < reach; i++) { const x = from.x + dir.x * t, y = from.y + dir.y * t, z = from.z + dir.z * t, d = field(x, y, z); if (d < 4) { if (t < 1) return null; const p = V(x, y, z); return cavern(x, y, z) < 60 ? { p, n: normal(x, y, z), t } : null; } t += max(6, d * .8); } return null;
  }

  // ------------------------------------------------------------------ the bone as a mesh: points where the field changes sign (surface nets), only near it
  function mesh(cell) {
    const s = cell / 1000, L = [-3.1, -4.1, -4.5], N = [6.3, 7.9, 7.7].map(v => Math.ceil(v / s / 4) * 4), [nx, ny, nz] = N, X = nx + 1, XY = X * (ny + 1), F = new Float32Array(XY * (nz + 1)).fill(NaN), at = (i, j, k) => i + j * X + k * XY;
    // a coarse block of the same field: where to look closer, and later how open a place is
    const Q = 4 * s, cx = nx / 4 + 1, cy = ny / 4 + 1, cz = nz / 4 + 1, C = new Float32Array(cx * cy * cz);
    for (let k = 0, n = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) C[n++] = fieldK(L[0] + i * Q, L[1] + j * Q, L[2] + k * Q);
    const coarse = (x, y, z) => { let u = clamp((x - L[0]) / Q, 0, cx - 1.001), v = clamp((y - L[1]) / Q, 0, cy - 1.001), w = clamp((z - L[2]) / Q, 0, cz - 1.001); const i = u | 0, j = v | 0, k = w | 0; u -= i; v -= j; w -= k; const n = i + cx * (j + cy * k), a = cx, b = cx * cy, m = (p, q, t) => p + (q - p) * t; return m(m(m(C[n], C[n + 1], u), m(C[n + a], C[n + a + 1], u), v), m(m(C[n + b], C[n + b + 1], u), m(C[n + a + b], C[n + a + b + 1], u), v), w); };
    const blocks = [], lim = Q * 1.15; for (let k = 0; k + 1 < cz; k++) for (let j = 0; j + 1 < cy; j++) for (let i = 0; i + 1 < cx; i++) { let lo = 9, hi = -9; for (let c = 0; c < 8; c++) { const v = C[(i + (c & 1)) + cx * ((j + (c >> 1 & 1)) + cy * (k + (c >> 2)))]; lo = min(lo, v); hi = max(hi, v); } if (lo < lim * .75 && hi > -lim * .75) blocks.push([i * 4, j * 4, k * 4]); }
    for (const [a, b, c] of blocks) for (let k = c; k <= c + 4; k++) for (let j = b; j <= b + 4; j++) for (let i = a; i <= a + 4; i++) { const n = at(i, j, k); if (F[n] !== F[n]) F[n] = fieldK(L[0] + i * s, L[1] + j * s, L[2] + k * s); }
    const id = new Int32Array(F.length).fill(-1), P = [], Nn = [], A = [], I = [], sun = SUN.clone().normalize();
    for (const [a, b, c] of blocks) for (let k = c; k < c + 4; k++) for (let j = b; j < b + 4; j++) for (let i = a; i < a + 4; i++) {
      const n = at(i, j, k), f = [F[n], F[n + 1], F[n + X], F[n + X + 1], F[n + XY], F[n + XY + 1], F[n + X + XY], F[n + X + XY + 1]]; let g = 0; for (let q = 0; q < 8; q++) if (f[q] < 0) g |= 1 << q; if (g === 0 || g === 255) continue;
      let x = 0, y = 0, z = 0, m = 0; for (let e = 0; e < 12; e++) { const [p, q] = ED[e]; if ((f[p] < 0) === (f[q] < 0)) continue; const t = f[p] / (f[p] - f[q]); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; m++; }
      x = L[0] + (i + x / m) * s; y = L[1] + (j + y / m) * s; z = L[2] + (k + z / m) * s; id[n] = P.length / 3; P.push(x * 1000, y * 1000, z * 1000);
      let u = f[1] - f[0] + f[3] - f[2] + f[5] - f[4] + f[7] - f[6], v = f[2] - f[0] + f[3] - f[1] + f[6] - f[4] + f[7] - f[5], w = f[4] - f[0] + f[5] - f[1] + f[6] - f[2] + f[7] - f[3]; const l = hypot(u, v, w) || 1; u /= l; v /= l; w /= l; Nn.push(u, v, w);
      let ao = 1; for (const [d, q] of [[.09, .5], [.26, .8], [.7, .9]]) ao *= 1 - q * (1 - clamp(coarse(x + u * d, y + v * d, z + w * d) / d, 0, 1));
      let sh = 1, t = .12; if (u * sun.x + v * sun.y + w * sun.z > -.15) for (let q = 0; q < 14 && t < 5; q++) { const d = coarse(x + sun.x * t + u * .05, y + sun.y * t + v * .05, z + sun.z * t + w * .05); sh = min(sh, .5 + 5 * d / t); if (sh < .02) break; t += max(.12, d); } else sh = 0;
      const faces = u * x + v * (y - .3) + w * (z + .4), hol = cav(x, y, z);   // what counts as inside to someone out in space: walls that look toward the middle of the head and bound the hollow, and the bore of the eye. To someone inside, all of it does (knCam)
      A.push(ao, clamp(sh, 0, 1), faces < 0 && hol < (z < .4 ? .35 : .16) || z > 1.0 && abs(w) < .75 && hypot(x - ex, y - ey) < .55 || z > -.4 && z < 1.25 && hol < .3 && hypot(x - ex, y - ey) < .8 ? 1 : 0);
    }
    const quad = (a, b, c, d, r) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (r) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (const [a, b, c] of blocks) for (let k = max(1, c); k < c + 4; k++) for (let j = max(1, b); j < b + 4; j++) for (let i = max(1, a); i < a + 4; i++) {
      const n = at(i, j, k), o = F[n] < 0; if (o !== F[n + 1] < 0) quad(id[n - X - XY], id[n - XY], id[n], id[n - X], o); if (o !== F[n + X] < 0) quad(id[n - 1 - XY], id[n - 1], id[n], id[n - XY], o); if (o !== F[n + XY] < 0) quad(id[n - 1 - X], id[n - X], id[n], id[n - 1], o);
    }
    // scraps that hang on nothing are left out
    const up = new Int32Array(P.length / 3).map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, size = new Int32Array(up.length); for (let i = 0; i < I.length; i += 3) { const r = top(I[i]); up[top(I[i + 1])] = r; up[top(I[i + 2])] = r; } for (let i = 0; i < up.length; i++) size[top(i)]++;
    let w = 0; for (let i = 0; i < I.length; i += 3) if (size[top(I[i])] > 700) { I[w++] = I[i]; I[w++] = I[i + 1]; I[w++] = I[i + 2]; } I.length = w;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

  // ------------------------------------------------------------------ light. Outside: a cold star high to the right and behind, the glow of the gas from below and left. Inside: the
  // eye and the hole in the brow let the gas's light in; the rest is lamps, thousands of them, kept as a block of light so that walls, roofs and dust all take it.
  const SUN = V(.62, .62, .30), LG = { n: [68, 80, 80], lo: V(-2300, -2500, -3000), size: V(4600, 5200, 5400) };
  function lights() {
    const [a, b, c] = LG.n, E = new Float32Array(a * b * c * 3), q = [LG.size.x / a, LG.size.y / b, LG.size.z / c];
    // power: how bright it is; reach: metres
    const add = (x, y, z, col, power = 1, reach = 170) => { const r = [col.r * power, col.g * power, col.b * power], u = (x - LG.lo.x) / q[0] - .5, v = (y - LG.lo.y) / q[1] - .5, w = (z - LG.lo.z) / q[2] - .5, n = q.map(s => Math.ceil(reach / s)), i0 = Math.round(u), j0 = Math.round(v), k0 = Math.round(w);
      for (let k = max(0, k0 - n[2]); k <= min(c - 1, k0 + n[2]); k++) for (let j = max(0, j0 - n[1]); j <= min(b - 1, j0 + n[1]); j++) for (let i = max(0, i0 - n[0]); i <= min(a - 1, i0 + n[0]); i++) { const d = hypot((i - u) * q[0], (j - v) * q[1], (k - w) * q[2]) / reach; if (d >= 1) continue; const f = (1 - d * d) ** 2, e = 3 * (i + a * (j + b * k)); E[e] += r[0] * f; E[e + 1] += r[1] * f; E[e + 2] += r[2] * f; } };
    const finish = () => { const D = new Uint8Array(a * b * c * 4); for (let i = 0; i < a * b * c; i++) for (let e = 0; e < 3; e++) D[i * 4 + e] = min(255, sqrt(E[i * 3 + e] / 4) * 255); const t = new T.Data3DTexture(D, a, b, c); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; uniforms.knL.value = t; return t; };
    return { add, finish };
  }
  const blank = () => { const t = new T.Data3DTexture(new Uint8Array(4), 1, 1, 1); t.format = T.RGBAFormat; t.needsUpdate = true; return t; };
  const uniforms = { cxT: { value: null }, knL: { value: null }, knT: { value: 0 }, knSun: { value: SUN.clone().normalize() }, knEye: { value: EYE.at.clone() }, knLo: { value: LG.lo }, knSize: { value: LG.size }, knDust: { value: 1 }, knIn: { value: 1 }, knCam: { value: 1 } };
  const GLSL = () => CRYSTAL.NOISE + `
    precision highp sampler3D; uniform sampler3D knL; uniform vec3 knSun, knEye, knLo, knSize; uniform float knT, knDust, knIn, knCam;
    vec3 knLamp( vec3 p ) { vec3 c = texture( knL, ( p - knLo ) / knSize ).rgb; return c * c * 4.; }
    // the gas's light, through the eye and through the broken brow
    vec3 knDay( vec3 p, vec3 n ) { vec3 e = knEye + vec3( 0., 0., -250. ) - p; float d = length( e ); e /= d; float axis = max( 0., e.z ); vec3 c = vec3( .20, .62, .60 ) * ( .25 + .75 * max( 0., dot( n, e ) ) ) * ( .25 + axis ) / ( 1. + d * d / 9e5 ) * 2.2;
      vec3 b = vec3( 900., 1650., 1450. ) - p; d = length( b ); b /= d; vec3 u = normalize( vec3( .45, .62, .75 ) ); float cone = smoothstep( .80, .97, dot( b, u ) ); return c + vec3( .42, .74, .74 ) * ( .2 + .8 * max( 0., dot( n, b ) ) ) * ( .10 + cone * 1.2 ) / ( 1. + d * d / 4e6 ); }
    // light on a surface inside: day, lamps (lit from the side they are brighter on) and what the whole city throws about
    vec3 knInside( vec3 p, vec3 n, float ao ) {
      vec3 q = p + n * 34., a = knLamp( q ), w = knLamp( p - n * 30. + vec3( 0., 26., 0. ) ); vec3 c = a * .44 + w * .13;
      vec3 amb = mix( vec3( .080, .052, .034 ), vec3( .040, .072, .078 ), smoothstep( -900., 1300., p.y ) ) * ( .7 + .3 * n.y ) + vec3( .012 );
      return ( amb + c ) * ao + knDay( p, n ) * mix( 1., ao, .7 ); }
    // dust between the eye and a place inside: how much is lost, and the lit air put in its stead
    // (from space only what lies in the hollow counts: knCam is 1 for an eye inside, 0 for one outside)
    vec4 knAir( vec3 p ) { vec3 v = p - cameraPosition; float d = length( v ), t0 = 0., t1 = 1.; if ( knCam < 1. ) { vec3 R = vec3( 2050., 1950., 2150. ), a = ( cameraPosition - vec3( 0., 250., -400. ) ) / R, b = v / R; float A = dot( b, b ), B = dot( a, b ), D = B * B - A * ( dot( a, a ) - 1. ); D = sqrt( max( D, 0. ) ); t0 = clamp( ( - B - D ) / A, 0., 1. ) * ( 1. - knCam ); t1 = mix( clamp( ( - B + D ) / A, 0., 1. ), 1., knCam ); t1 = max( t0, t1 ); }
      float k = exp( - d * ( t1 - t0 ) * knDust / 2300. ); vec3 s = vec3( 0. ); 
      for ( int i = 0; i < 5; i ++ ) { float t = mix( t0, t1, ( float( i ) + .5 ) / 5. ); vec3 q = cameraPosition + v * t; vec3 l = knLamp( q ), e = knEye - vec3( 0., 0., 300. ) - q; float r = length( e ); 
        s += min( l * .30, vec3( .4 ) ) + mix( vec3( .068, .040, .025 ), vec3( .026, .076, .080 ), smoothstep( -1000., 900., q.y ) ) + vec3( .10, .34, .33 ) * ( .3 + .7 * max( 0., e.z / r ) ) / ( 1. + r * r / 8e5 ); }
      float w = .72 + .5 * cxF( p * .0009 + vec3( knT * .004, 0., 0. ), 2 ); return vec4( s / 5. * ( 1. - k ) * w, k ); }
    // starlight outside
    vec3 knOutside( vec3 n, float ao, float sh ) { return vec3( .92, 1.06, 1.0 ) * 1.45 * max( 0., dot( n, knSun ) ) * sh + max( ao, .16 ) * 1.7 * ( vec3( .030, .085, .078 ) * ( .6 + .4 * n.y ) + vec3( .15, .075, .025 ) * max( 0., dot( n, normalize( vec3( -.7, -.65, .25 ) ) ) ) + vec3( .02, .10, .10 ) * max( 0., dot( n, normalize( vec3( .8, .1, -.5 ) ) ) ) ); }`;

  function material() {
    const m = K.mat.shader({ uniforms, vertexShader: 'attribute vec3 aS; varying vec3 vS, vP, vN; void main() { vS = aS; vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `varying vec3 vS, vP, vN; ${GLSL()}
      void main() {
        vec3 n = normalize( vN ), p = vP; float d = distance( p, cameraPosition ), px = d * .0011, in_ = max( smoothstep( .35, .65, vS.z ), knCam ), low = smoothstep( 350., -700., p.y ) * ( 1. - in_ );
        // relief at four sizes, each only while it is larger than a dot of the picture
        // (each turned against the last, so that the grid of the noise does not show)
        const mat3 TR = mat3( 0., .8, .6, -.8, .36, -.48, -.6, -.48, .64 ); mat3 A = mat3( .36, .48, -.8, -.8, .6, 0., .48, .64, .6 ); vec3 g = vec3( 0. ); float cav = 0., big = cxF( p * .0021 + 3., 4 );
        for ( int i = 0; i < 4; i ++ ) { float s = i == 0 ? 210. : i == 1 ? 62. : i == 2 ? 17. : 4.6, k = 1. - smoothstep( mix( .14, .07, in_ ), mix( .55, .24, in_ ), px / s ); if ( k <= 0. ) break; A = TR * A; vec3 q = A * p / s + float( i ) * 7.; float e = .22; float a = cxN( q );
          vec3 h = vec3( cxN( q + A[0] * e ), cxN( q + A[1] * e ), cxN( q + A[2] * e ) ) - a; g += h * k * ( i == 0 ? mix( .38, .8, in_ ) : mix( .9, 1.15, in_ ) ); cav += ( a - .5 ) * k * .5; }
        vec3 cr = p * .0034 + cxF( p * .0052, 3 ) * 1.7; float crack = smoothstep( .055, .0, abs( cxN( cr ) - .5 ) ) * smoothstep( .42, .6, big );
        vec3 fib = p * vec3( .021, .0042, .021 ) + big * 3.; float sinew = abs( cxF( fib, 3 ) - .5 ) * 2.;
        g += ( vec3( cxF( fib + vec3( .2, 0., 0. ), 3 ), .5, cxF( fib + vec3( 0., 0., .2 ), 3 ) ) - cxF( fib, 3 ) ) * 2.2 * low;
        n = normalize( n - ( g - n * dot( g, n ) ) * 1.9 );
        vec3 bone = mix( vec3( .30, .315, .285 ), vec3( .43, .44, .395 ), smoothstep( .3, .72, big + cav * .35 ) ); bone = mix( bone, vec3( .15, .12, .085 ), smoothstep( .5, .78, cxF( p * .0043 + 11., 4 ) ) * .26 );
        vec3 flesh = mix( vec3( .060, .046, .034 ), vec3( .25, .195, .125 ), smoothstep( .12, .7, sinew + cav * .4 ) );
        vec3 dug = mix( vec3( .115, .080, .058 ), vec3( .34, .265, .20 ), smoothstep( .28, .75, big + cav * .5 ) );
        // cut in terraces, as an open pit is: a dark undercut below each edge, a pale worn lip on it
        float te = fract( p.y / 41. + big * 4.2 + 5. * cxF( p * .0009 + 5., 2 ) ), ter = in_ * ( 1. - smoothstep( 8., 30., px ) ) * smoothstep( .42, .62, cxF( p * .0017 + 31., 2 ) ); dug *= 1. + ter * ( .8 * smoothstep( .80, .93, te ) * smoothstep( 1., .97, te ) - .62 * smoothstep( .32, .0, te ) );
        vec3 c = mix( mix( bone, flesh, low ), dug, in_ ); c *= ( 1. - .7 * crack ) * mix( clamp( .86 + cav * .55, .5, 1.2 ), clamp( .82 + cav * .9, .25, 1.4 ), max( in_, low ) );
        vec3 o = vec3( 0. );
        if ( in_ < .99 ) o += c * knOutside( n, vS.x * clamp( .75 + cav, .3, 1.2 ), vS.y ) * ( 1. - in_ );
        // lamps too far off to be built: in seams across the works in the face, and all over the cavern's walls
        float cl = cxF( p * .0031 + 21., 3 ), siz = 26.; vec3 q = p / siz, id = floor( q ), f = fract( q ) - .5; float r = cxN( id * 3.71 + .5 ), r2 = cxN( id * 2.13 + 9.5 ), on = step( mix( .74, .60, smoothstep( .45, .65, cl ) ), r ) * mix( smoothstep( .54, .66, cl ) * low, smoothstep( .40, .56, cl ), in_ );
        float s = max( .055, px / siz * .85 ), dot_ = smoothstep( s, s * .4, length( f.xy + ( r2 - .5 ) * .5 ) ) * min( 1., .05 / ( s * s ) + .12 ); vec3 lc = r2 < .42 ? vec3( 1., .56, .20 ) : r2 < .6 ? vec3( 1., .82, .52 ) : r2 < .7 ? vec3( .55, .95, 1. ) : vec3( 1., .32, .14 );
        vec3 lamp = lc * on * dot_ * mix( 3.4, .5 + 1.5 * fract( r * 31. ), in_ ) * smoothstep( 40., 260., d );
        if ( in_ > .01 ) { vec3 l = c * knInside( p, n, vS.x * clamp( .8 + cav, .3, 1.2 ) ) + lamp; vec4 a = knAir( p ); a = mix( vec4( 0., 0., 0., 1. ), a, knIn ); o += ( l * a.a + a.rgb ) * in_; } else o += lamp;
        gl_FragColor = vec4( o, 1. );
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
    return m;
  }
  function build(S, o = {}) {
    uniforms.cxT.value = CRYSTAL.noise(); uniforms.knL.value ||= blank(); const t0 = performance.now(), g = mesh(o.cell || (lite() ? 66 : 50)), mat = material(), head = new T.Group(); head.name = 'The head'; head.userData.keep = true;
    // in pieces of one set of points, so that what is behind the camera is not drawn
    const P = g.attributes.position.array, I = g.index.array, part = new Map(), bin = v => clamp(floor((v + 2400) / 1600), 0, 2); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, k = bin(P[a]) + 3 * bin(P[a + 1]) + 9 * bin(P[a + 2]); if (!part.has(k)) part.set(k, []); part.get(k).push(I[i], I[i + 1], I[i + 2]); }
    for (const list of part.values()) { const q = new T.BufferGeometry(), b = new T.Box3(), v = V(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(list); for (const i of list) b.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(q, mat); m.name = 'The head, a piece'; m.userData.keep = true; head.add(m); }
    head.userData.took = performance.now() - t0; S.up(t => { uniforms.knT.value = t; }); return S.add(head);
  }
  return { field, cavern, normal, wall, mesh, build, material, lights, uniforms, GLSL, EYE, SUN, LG, noise, fbm, lite, clamp };
})();
