// 616 | Svartalfheim's land (scenes/svartalfheim.js says what the place is and what stands where): the black plain, the ridge, the lava, the mountains.
//
// How the heights are made. The mountains are not noise: a height field is worn down by its own running water. Every cell sends its water to its
// lowest neighbour, the water of all cells above is added up, and the slope is cut the faster the more of it there is; what stands steeper than
// loose rock can lie falls (erode, below). That gives ridges that meet, gullies that branch and straight fans of scree, at two sizes: hills round
// the plain (7 m to a cell) and high ranges behind them (27 m). Single cones stand among them. The plain itself is close to flat.
//
//   const L = SVART_LAND.make(set, shapes, lite, eye, look) set: { seed, wind }, shapes: what bends the ground (drifts, torn ground, lava: see `bend`)
//     L.H(x, z)       the height of the ground, metres      L.sunAt(x, z)   1 in the sun, 0 where a mountain stands before it
//     L.mesh(S, sun)  the ground, finest at `eye` [x, z] and the way it looks (`look`, radians east of north), cut in twelve like a cake and in four rings, so that what is behind the eye is not drawn
//   SVART_LAND.material(kind)   'ground' | 'rock': one program each, in world metres, so nothing has to be unwrapped
//   SVART_LAND.crag(seed, o)    a lava rock: wedges of basalt through one another, broken edges
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, { sin, cos, hypot, abs, floor, max, min, sqrt, atan2, exp } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c);
  const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const held = {}, once = (k, f) => held[k] ??= f();

  // ------------------------------------------------------------------ noise: a table of random numbers, read smoothly
  const TAB = once('tab', () => { const R = K.rng(9091); return Float32Array.from({ length: 65536 }, () => R()); });
  const at = (i, j, s) => TAB[(Math.imul(i, 7919) ^ Math.imul(j, 104729) ^ Math.imul(s, 15485863)) >>> 3 & 65535];
  function noise(x, y, s = 0) { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = at(i, j, s), b = at(i + 1, j, s), c = at(i, j + 1, s), d = at(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  // each size is turned against the last, so the squares of the table never line up
  const fbm = (x, y, s = 0, n = 4) => { let t = 0, a = .5, w = 0; for (let i = 0; i < n; i++) { t += a * noise(x, y, s + i); w += a; a *= .5; const q = x * 1.62 - y * 1.21 + 3.7; y = x * 1.21 + y * 1.62 + 8.1; x = q; } return t / w; };
  const ridge = (x, y, s = 0, n = 4) => { let t = 0, a = .5, w = 0, p = 1; for (let i = 0; i < n; i++) { const v = 1 - abs(noise(x, y, s + i) * 2 - 1), q = v * v; t += a * q * p; w += a; p = clamp(q * 1.6, .2, 1); a *= .5; const X = x * 1.68 - y * 1.24 + 5.2; y = x * 1.24 + y * 1.68 + 1.3; x = X; } return t / w; };

  // ------------------------------------------------------------------ running water
  // n x n cells, dx metres each, centred on cx, cz. up(x, z): how fast the ground rises there (0: it does not, and is the level all water runs to).
  // hard(x, z): the steepest it can stand. Returns a function (x, z) -> height, smooth between the cells.
  function erode({ n, dx, cx, cz, up, hard, relief, steps, seed, worn = .4 }) {
    const N = n * n, h = new Float32Array(N), U = new Float32Array(N), F = new Float32Array(N), to = new Int32Array(N), run = new Float32Array(N), area = new Float32Array(N), first = new Int32Array(N), next = new Int32Array(N), order = new Int32Array(N), pile = new Int32Array(N);
    const x0 = cx - (n - 1) / 2 * dx, z0 = cz - (n - 1) / 2 * dx, off = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1], len = off.map((o, i) => i < 4 ? 1 : Math.SQRT2);
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) { const x = x0 + k * dx, z = z0 + j * dx, e = j === 0 || k === 0 || j === n - 1 || k === n - 1; U[i] = e ? 0 : up(x, z); F[i] = hard(x, z); h[i] = U[i] > 0 ? U[i] * (3 + 9 * at(k, j, seed)) : 0; }
    for (let s = 0; s < steps; s++) {
      first.fill(-1); let m = 0;
      for (let i = 0; i < N; i++) { area[i] = 1; to[i] = i; if (U[i] <= 0) continue; let best = 0; for (let q = 0; q < 8; q++) { const d = (h[i] - h[i + off[q]]) / len[q]; if (d > best) { best = d; to[i] = i + off[q]; run[i] = len[q]; } } }
      for (let i = N - 1; i >= 0; i--) if (to[i] !== i) { next[i] = first[to[i]]; first[to[i]] = i; }
      for (let i = 0; i < N; i++) if (to[i] === i) { let p = 0; pile[p++] = i; while (p) { const c = pile[--p]; order[m++] = c; for (let d = first[c]; d >= 0; d = next[d]) pile[p++] = d; } }
      for (let q = N - 1; q >= 0; q--) { const i = order[q]; if (to[i] !== i) area[to[i]] += area[i]; }
      for (let q = 0; q < N; q++) { const i = order[q], r = to[i]; if (U[i] <= 0) continue; if (r === i) { h[i] += U[i] * dx * .4; continue; } const l = run[i], f = 1.5 * sqrt(area[i]) / l; let v = (h[i] + U[i] * dx * relief * 1.5 + f * h[r]) / (1 + f); const top = h[r] + F[i] * l * dx; h[i] = v > top ? top : v; }
    }
    // the crests a little worn
    const w = Float32Array.from(h); for (let i = n; i < N - n; i++) if (U[i] > 0) h[i] = w[i] * (1 - worn) + (w[i - 1] + w[i + 1] + w[i - n] + w[i + n]) * worn / 4;
    const c4 = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    return (x, z) => { const u = (x - x0) / dx, v = (z - z0) / dx, i = floor(u), j = floor(v); if (i < 1 || j < 1 || i > n - 3 || j > n - 3) return 0; const s = u - i, t = v - j, o = j * n + i, q = k => c4(h[o + k * n - 1], h[o + k * n], h[o + k * n + 1], h[o + k * n + 2], s); return max(0, c4(q(-1), q(0), q(1), q(2), t)); };
  }

  // ------------------------------------------------------------------ the land
  // The plain's middle, how far it reaches to each side, and the cones: x, z, height, how wide the foot is for its height.
  const MID = [-10, -250], CONES = [[-52, -1560, 62, 1.35, 1], [150, -1690, 74, 1.3, 2], [392, -1500, 66, 1.4, 3], [905, -760, 92, 1.45, 4], [-930, 420, 110, 1.4, 5]];
  const reach = (x, z) => { const a = atan2(x - MID[0], -(z - MID[1])); return 640 + 210 * (noise(cos(a) * 1.7 + 9, sin(a) * 1.7 + 9, 5) - .5) * 2 + 90 * (noise(cos(a) * 5 + 9, sin(a) * 5 + 9, 6) - .5) * 2; };
  function make(set, shapes, lite, [ox, oz] = [0, 0], look = 0) {
    const sd = set.seed | 0, wind = set.wind, wl = hypot(...wind) || 1, W = [wind[0] / wl, wind[1] / wl];
    const out = (x, z) => hypot(x - MID[0], z - MID[1]) - reach(x, z);        // metres beyond the plain's edge
    const hills = erode({ n: lite ? 288 : 560, dx: lite ? 13.6 : 7, cx: 0, cz: -240, seed: sd + 3, steps: lite ? 34 : 46, relief: lite ? .9 : 1.45,
      up: (x, z) => { const o = out(x, z), e = max(abs(x), abs(z + 240)); if (o < 0) return 0; const u = (.12 + .88 * sm(20, 520, o)) * (.18 + 1.25 * sm(.36, .74, fbm(x / 520 + 3, z / 520 + sd * .37, 11, 3))) * (1 - .75 * sm(1500, 1900, e)); return u * (.75 + .5 * noise(x / 60, z / 60, 14)); },
      hard: (x, z) => lerp(.75, 2.2, sm(.36, .62, fbm(x / 110, z / 110, 17, 3))) });
    const ranges = erode({ n: lite ? 288 : 560, dx: lite ? 54 : 27.5, cx: 0, cz: -600, seed: sd + 5, steps: lite ? 34 : 46, relief: lite ? 1.4 : 2.5, worn: .12,
      up: (x, z) => { const r = hypot(x, z + 200), a = atan2(x, -z), e = max(abs(x), abs(z + 600)); if (r < 2050) return 0; const left = exp(-(((a + .62) / .36) ** 2)), right = exp(-(((a - 1.0) / .42) ** 2)); return sm(2050, 4300, r) * (.15 + 1.0 * left + .30 * right) * (.3 + 1.1 * sm(.3, .72, fbm(x / 1700 + 7, z / 1700 + sd * .21, 23, 3))) * (1 - sm(6900, 7600, e)); },
      hard: (x, z) => lerp(.9, 1.9, sm(.34, .62, fbm(x / 420, z / 420, 29, 3))) });
    const cone = (x, z) => { let b = 0; for (const [X, Z, h, w, s] of CONES) { const dx = x - X, dz = z - Z, r = hypot(dx, dz), R = h * w * 1.25; if (r > R) continue; const a = atan2(dx, dz), u = r / R, g = ridge(a / TAU * 13 + noise(r / 40, s, 31) * .9, u * .8 + s, 33 + s, 3), side = (1 - u) ** 1.28; const v = h * (side - .24 * g * sm(.03, .4, u) * (1 - u) ** .8 * 1.1) + h * .02 * (noise(x / 9, z / 9, 35) - .5); if (v > b) b = v; } return b; };
    // shallow lines where water once ran: 1 in the bed
    const line = (x, z) => { const q = x * .8 + z * .6 + 34 * (fbm(x / 130, z / 130, 41, 2) - .5) * 2, p = -x * .6 + z * .8; const v = 1 - abs(noise(q / 62, p / 330, 43) * 2 - 1); return sm(.86, .985, v) * sm(.3, .5, noise(x / 190 + 4, z / 190, 45)); };
    // the ridge the heroes come down from: a long low back of ash with rock in it, south of the plain
    const back = (x, z) => { const c = 82 + 16 * sin(x / 95 + .6) + 14 * (noise(x / 60, 2, 47) - .5), d = z - c, w = d < 0 ? 46 : 78, k = max(0, 1 - (d / w) ** 2), top = 13.5 * (.55 + .6 * fbm(x / 85 + 2, 4, 49, 2)) * sm(330, 120, abs(x - 10)); return top * k * k * (1 + .16 * (ridge(x / 23, z / 31, 51, 3) - .45) * sm(1, .3, k)); };
    const flat = (x, z) => { const r = hypot(x, z + 20); return (fbm(x / 210, z / 210, 53, 3) - .5) * 5.2 * sm(40, 260, r) + (fbm(x / 34, z / 34, 57, 3) - .5) * .62 * sm(4, 40, r) + (noise(x / 5.2, z / 7, 59) - .5) * .05 + 1.45 * sm(-46, 6, z) * sm(150, 40, abs(x)); };   // a slight rise under the eye, so the plain is seen to spread
    const base = (x, z) => {
      const r = hypot(x - MID[0], z - MID[1]); let y = flat(x, z); if (r < 1100) y -= .42 * line(x, z); if (z > 20 && z < 240 && abs(x) < 360) y += back(x, z);
      const o = out(x, z); if (o > 0) { const h = hills(x, z); y += h + (h > 1 ? (ridge(x / 44, z / 44, 61, 4) - .42) * min(13, h * .34) + (ridge(x / 11, z / 11, 65, 2) - .4) * min(3.5, h * .09) : 0); }
      const c = cone(x, z); if (c > 0) y = max(y, c + y * .25);
      const R = hypot(x, z + 200); if (R > 2050) { const h = ranges(x, z) * 1.35; y = max(y * (1 - sm(20, 160, h)), h * 1.0) + (h > 6 ? (ridge(x / 260, z / 260, 63, 3) - .4) * min(150, h * .42) + (ridge(x / 84, z / 84, 67, 2) - .4) * min(46, h * .16) + (ridge(x / 27, z / 27, 69, 2) - .4) * min(20, h * .09) : 0); }
      return y;
    };
    const H = (x, z) => { let y = base(x, z); for (const s of shapes) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < s.reach * s.reach) y = s.bend(y, dx, dz, x, z); } return y; };
    const wet = (x, z) => { let w = line(x, z); w = max(w, sm(.60, .74, fbm(x / 58 + 11, z / 90 + 3, 71, 3)) * .8); return w * sm(720, 480, hypot(x - MID[0], z - MID[1])); };

    // ---------------- the mesh: rings round the eye, finer the nearer, so a triangle is about as large on the screen wherever it is; the plain near by is smooth, and does with fewer rings than the far ridges
    const A = lite ? 372 : 720, SEC = 12, rs = [0]; for (let r = .6; r < 7900; r += lite ? max(.6, r * .021) : r < 60 ? max(.55, r * .022) : r * (r < 600 ? .016 : .0125)) rs.push(r); const M = rs.length, w = A;
    // the columns stand nearly three times as close where the eye looks as behind it: that is what the far ridges are drawn with. th: each one's angle, turn: angle to column
    const th = new Float32Array(w + 1), FIN = 4096, turn = new Float32Array(FIN + 1), a0 = atan2(-cos(look), sin(look)); { const sum = new Float64Array(FIN + 1), wide = a => 1 + 1.9 * exp(-((atan2(sin(a - a0), cos(a - a0)) / .8) ** 2)); for (let i = 0; i < FIN; i++) sum[i + 1] = sum[i] + wide((i + .5) / FIN * TAU); for (let i = 0; i <= FIN; i++) turn[i] = sum[i] / sum[FIN] * w; for (let i = 0, k = 0; i <= w; i++) { while (k < FIN - 1 && turn[k + 1] < i) k++; th[i] = (k + (i - turn[k]) / (turn[k + 1] - turn[k])) / FIN * TAU; } }
    const hs = new Float32Array(M * w), cs = Float32Array.from({ length: w }, (_, i) => cos(th[i])), sn = Float32Array.from({ length: w }, (_, i) => sin(th[i]));
    const ringOf = r => { let a = 0, b = M - 1; while (b - a > 1) { const m = a + b >> 1; if (rs[m] <= r) a = m; else b = m; } return a; };
    // the height off the finished rings: quick enough to march through
    const quick = (x, z) => { x -= ox; z -= oz; const r = hypot(x, z); if (r >= rs[M - 1]) return 0; const j = ringOf(r), t = (r - rs[j]) / (rs[j + 1] - rs[j]); let a = atan2(z, x) / TAU * FIN; if (a < 0) a += FIN; { const k = min(FIN - 1, floor(a)); a = lerp(turn[k], turn[k + 1], a - k); } const i = floor(a) % w, k = (i + 1) % w, s = a - floor(a), o = j * w; return lerp(lerp(hs[o + i], hs[o + k], s), lerp(hs[o + w + i], hs[o + w + k], s), t); };
    let sun = null; const sunFrom = (x, y, z) => { if (!sun) return 1; const f = hypot(sun.x, sun.z), ux = sun.x / f, uz = sun.z / f, t = sun.y / f; let k = 1, d = 14; for (let q = 0; q < 22 && d < 5200; q++) { const g = quick(x + ux * d, z + uz * d) - (y + d * t); k = min(k, .5 - g / (d * .035)); if (k <= 0) return 0; d *= 1.3; } return clamp(k, 0, 1); };
    async function mesh(S, dir) {
      const rest = SC._h.pause; for (let j = 0; j < M; j++) { for (let i = 0; i < w; i++) hs[j * w + i] = H(ox + cs[i] * rs[j], oz + sn[i] * rs[j]); if (j % 24 === 0) await rest(); }
      sun = dir; const mat = material('ground'), DIRS = [0, 1, 2, 3, 4, 5].map(q => [cos(q * PI / 3 + .4), sin(q * PI / 3 + .4)]);
      const N = M * w, nor = new Float32Array(N * 3), st = new Uint8Array(N * 4), col = new Uint8Array(N * 4);
      for (let j = 0; j < M; j++) { const r = rs[j], e = max(1.4, r * .02); for (let i = 0; i < w; i++) {
        const o = j * w + i, x = ox + cs[i] * r, z = oz + sn[i] * r, y = hs[o], jn = min(M - 1, j + 1), jp = max(0, j - 1), dr = (hs[jn * w + i] - hs[jp * w + i]) / (rs[jn] - rs[jp]), da = j ? (hs[j * w + (i + 1) % w] - hs[j * w + (i + w - 1) % w]) / (((i ? th[i + 1] - th[i - 1] : th[1] + TAU - th[w - 1])) * r) : 0;
        const gx = dr * cs[i] - da * sn[i], gz = dr * sn[i] + da * cs[i], l = 1 / sqrt(1 + gx * gx + gz * gz); nor[o * 3] = -gx * l; nor[o * 3 + 1] = l; nor[o * 3 + 2] = -gz * l;
        let ao = 0; for (const [a, b] of DIRS) { let m = 0; for (const d of [e, e * 3.2, e * 9]) m = max(m, (quick(x + a * d, z + b * d) - y) / d); ao += min(1, m); } ao = 1 - .75 * ao / 6;
        const slope = 1 - l, rock = clamp(sm(.075, .24, slope + (noise(x / 26, z / 26, 73) - .5) * .1), 0, 1), far = sm(1500, 4200, r), n = fbm(x / 180, z / 180, 75, 3), hue = noise(x / 900 + 2, z / 900, 77);
        st[o * 4] = 255 * sunFrom(x, y + .4, z); st[o * 4 + 1] = 255 * ao; st[o * 4 + 2] = 255 * wet(x, z); st[o * 4 + 3] = 255 * rock;
        // the colour's lean: burnt red-brown and pale ash on the hills, colder the farther
        const warm = sm(.55, .8, hue) * sm(30, 200, y) * (1 - .5 * far), pale = sm(.5, .78, n) * (1 - rock * .6) * .35, q = .82 + .36 * n; col[o * 4] = 255 * clamp((q * .61 + warm * .05 + pale * .08), 0, 1); col[o * 4 + 1] = 255 * clamp(q * .62 + warm * .01 + pale * .08, 0, 1); col[o * 4 + 2] = 255 * clamp(q * .635 - warm * .02 + pale * .08, 0, 1); col[o * 4 + 3] = 255 * far;
      } if (j % 24 === 0) await rest(); }
      // a ring near the eye is drawn whole, or in few pieces; the farther, the more pieces, and the less of them is in the picture
      const CUT = [[0, 7, 1], [7, 60, 4], [60, 600, SEC], [600, 2300, SEC], [2300, 1e9, SEC]].map(([a, b, n]) => [ringOf(a) * (a > 0), min(M - 1, ringOf(b) || M - 1), n]); let made = 0;
      for (const [j0, j1, parts] of CUT) for (let s = 0; s < parts; s++) {
        const per = w / parts, W2 = per + 1, m0 = j1 - j0 + 1, P = new Float32Array(m0 * W2 * 3), Q = new Float32Array(m0 * W2 * 3), E = new Uint8Array(m0 * W2 * 4), L = new Uint8Array(m0 * W2 * 4), I = new Uint32Array((m0 - 1) * per * 6); let q = 0;
        for (let j = 0; j < m0; j++) for (let i = 0; i < W2; i++) { const k = (s * per + i) % w, o = (j + j0) * w + k, d = j * W2 + i; P[d * 3] = ox + cs[k] * rs[j + j0]; P[d * 3 + 1] = hs[o]; P[d * 3 + 2] = oz + sn[k] * rs[j + j0]; for (let c = 0; c < 3; c++) Q[d * 3 + c] = nor[o * 3 + c]; for (let c = 0; c < 4; c++) { E[d * 4 + c] = st[o * 4 + c]; L[d * 4 + c] = col[o * 4 + c]; } }
        for (let j = 0; j + 1 < m0; j++) for (let i = 0; i < per; i++) { const a = j * W2 + i, b = a + 1, c = a + W2, d = c + 1; I[q++] = a; I[q++] = b; I[q++] = c; I[q++] = b; I[q++] = d; I[q++] = c; }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('aSt', new T.BufferAttribute(E, 4, true)); g.setAttribute('aCol', new T.BufferAttribute(L, 4, true)); g.setIndex(new T.BufferAttribute(I, 1));
        const m = new T.Mesh(g, mat); m.name = 'Ground ' + ++made; m.receiveShadow = true; m.castShadow = false; m.userData.noContact = true; m.userData.keep = true; S.add(m); if (s % 3 === 2) await rest();
      }
    }
    return { H, base, wet, W, line, mesh, quick, sunAt: (x, z) => sunFrom(x, quick(x, z) + .5, z), rings: rs };
  }

  // ------------------------------------------------------------------ what it is made of
  // Two pictures, each 512 across and without a seam: slopes of gravel and of wind ripples, slopes and heights of broken basalt, and soft noise.
  const PX = 512;
  const wrapNoise = (n, s, o = 5, a0 = .55, f0 = 4) => { const h = new Float32Array(n * n); let f = f0, a = 1, t = 0; for (let q = 0; q < o; q++) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = floor(u), j = floor(v); let p = u - i, r = v - j; p *= p * (3 - 2 * p); r *= r * (3 - 2 * r); const g = (c, d) => at((i + c) % f, (j + d) % f, s + q); h[y * n + x] += a * lerp(lerp(g(0, 0), g(1, 0), p), lerp(g(0, 1), g(1, 1), p), r); } t += a; a *= a0; f *= 2; } for (let i = 0; i < h.length; i++) h[i] /= t; return h; };
  const tex = d => { const t = new T.DataTexture(d, PX, PX, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return K.shared(t); };
  const pictures = () => once('pictures', () => {
    const n = PX, R = K.rng(4711), grit = new Float32Array(n * n), rip = new Float32Array(n * n), soft = wrapNoise(n, 301), fine = wrapNoise(n, 331, 3, .7, 64);
    // gravel: stones from a grain to a hand across, the larger ones few, bedded in sand
    for (let i = 0; i < 5200; i++) { const r = 1.3 + 11 * R() ** 7 + 2.2 * R(), x = R() * n, y = R() * n, q = .75 + R() * .5, a = R() * PI, c = cos(a), s = sin(a), m = Math.ceil(r * 1.4), top = r * (.45 + R() * .4); for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) { const u = (k * c + j * s) / q, v = (j * c - k * s) * q, d = (abs(u) ** 2.6 + abs(v) ** 2.6) ** (1 / 2.6) / r; if (d >= 1) continue; const h = top * sqrt(1 - d * d), o = ((floor(y) + j + n) % n) * n + (floor(x) + k + n) % n; if (h > grit[o]) grit[o] = h; } }
    for (let i = 0; i < n * n; i++) grit[i] += fine[i] * 2.2 + soft[i] * 3;
    // ripples: many short trains of waves that all run about one way: they join and fork as those in sand do
    for (let i = 0; i < 1500; i++) { const x = R() * n, y = R() * n, a = (R() - .5) * .42, c = cos(a), s = sin(a), k = TAU / (25 + R() * 6), ph = R() * TAU, lx = 26, ly = 46; for (let j = -110; j <= 110; j += 1) for (let q = -64; q <= 64; q += 1) { const g = exp(-(q * q) / (2 * lx * lx) - (j * j) / (2 * ly * ly)); if (g < .02) continue; const u = q * c + j * s; rip[((floor(y) + j + 2 * n) % n) * n + (floor(x) + q + 2 * n) % n] += g * cos(u * k + ph); } }
    let top = 0; for (const v of rip) top = max(top, abs(v)); for (let i = 0; i < rip.length; i++) { const v = rip[i] / top * 2.6; rip[i] = (v > 0 ? v ** .8 : -((-v) ** 1.0) * .7) * 3.2 + fine[i] * .8; }
    // basalt: flakes broken at their own angles, cracks between them, pits
    const cells = (f, s) => { const h = new Float32Array(n * n), P = []; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) P.push([i + at(i, j, s), j + at(i, j, s + 1), (at(i, j, s + 2) - .5) * 1.7, (at(i, j, s + 3) - .5) * 1.7, at(i, j, s + 4)]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = floor(u), j = floor(v); let a = 9, b = 9, best = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const I = (i + p + f) % f, J = (j + q + f) % f, c = P[J * f + I], dx = u - (c[0] + (i + p - I)), dy = v - (c[1] + (j + q - J)), d = dx * dx + dy * dy * 1.7; if (d < a) { b = a; a = d; best = c[4] * .8 + dx * c[2] + dy * c[3]; } else if (d < b) b = d; } h[y * n + x] = best - .16 * (1 - sm(0, .09, sqrt(b) - sqrt(a))); } return h; };
    const c1 = cells(6, 401), c2 = cells(15, 421), c3 = cells(38, 441), stone = new Float32Array(n * n); for (let i = 0; i < n * n; i++) stone[i] = c1[i] * 24 + c2[i] * 13 + c3[i] * 6 + fine[i] * 9 + soft[i] * 16;
    const slope = (h, k) => { const o = new Float32Array(n * n * 2); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; o[i * 2] = clamp((h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * k, -1, 1); o[i * 2 + 1] = clamp((h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * k, -1, 1); } return o; };
    const a = slope(grit, .22), b = slope(rip, .3), c = slope(stone, .16), A = new Uint8Array(n * n * 4), B = new Uint8Array(n * n * 4), D = new Uint8Array(n * n * 4), b8 = v => 127.5 + 127.5 * v;
    const span = h => { let lo = 1e9, hi = -1e9; for (const v of h) { lo = min(lo, v); hi = max(hi, v); } return v => 255 * (v - lo) / (hi - lo); }, sg = span(grit), sr = span(rip), ss = span(stone), sf = span(soft);
    for (let i = 0; i < n * n; i++) { A.set([b8(a[i * 2]), b8(a[i * 2 + 1]), b8(b[i * 2]), b8(b[i * 2 + 1])], i * 4); B.set([b8(c[i * 2]), b8(c[i * 2 + 1]), ss(stone[i]), 255 * fine[i]], i * 4); D.set([sg(grit[i]), sr(rip[i]), sf(soft[i]), 255 * fine[i]], i * 4); }
    return { slopes: tex(A), stone: tex(B), heights: tex(D) };
  });
  // One surface for the ground and the rock on it. Everything is laid out by where it is in the world.
  //   ground: ripples in patches, gravel between them, pale ash in the lee, darker and smoother where it is damp, bare rock where it is steep
  //   rock: broken basalt on three sides, dust where it faces up, near black where it has lately broken
  const HAZE = [.17, .215, .265];
  function material(kind) {
    const lo = LOOK.state.tier !== 'full', G = kind === 'ground', P = pictures(), m = K.mat({ color: '#ffffff', roughness: .95, metalness: 0, vertexColors: !G });
    m.userData.keep = true; m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { svS: { value: P.slopes }, svR: { value: P.stone }, svH: { value: P.heights }, svW: { value: new T.Vector2(...(material.wind || [1, 0])) } });
      sh.vertexShader = `varying vec3 svP, svN; ${G ? 'attribute vec4 aSt, aCol; varying vec4 vSt, vCol;' : 'attribute float aSun; varying float vSun;'}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        ${G ? 'vSt = aSt; vCol = aCol;' : 'vSun = aSun;'} { vec4 q = vec4( transformed, 1. ); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; mat3 im = mat3( instanceMatrix ); n = im * ( n / vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) ) );
        #endif
        svP = ( modelMatrix * q ).xyz; svN = normalize( mat3( modelMatrix ) * n ); }`);
      sh.fragmentShader = `varying vec3 svP, svN; ${G ? 'varying vec4 vSt, vCol;' : 'varying float vSun;'} uniform sampler2D svS, svR, svH; uniform vec2 svW; vec3 svG; float svRough;
        vec2 svT( vec2 p, float a ) { float c = cos( a ), s = sin( a ); return vec2( c * p.x - s * p.y, s * p.x + c * p.y ); }
        // broken rock on the three planes: slopes as a change to the normal, height
        vec4 svRock( vec3 p, vec3 n, float k ) { vec3 w = pow( abs( n ), vec3( 5. ) ); w /= w.x + w.y + w.z; vec4 x = texture2D( svR, p.zy / k ), y = texture2D( svR, p.xz / k + .37 ), z = texture2D( svR, p.xy / k + .71 ); vec3 d = w.x * vec3( 0., x.y * 2. - 1., x.x * 2. - 1. ) + w.y * vec3( y.x * 2. - 1., 0., y.y * 2. - 1. ) + w.z * vec3( z.x * 2. - 1., z.y * 2. - 1., 0. ); return vec4( d, w.x * x.z + w.y * y.z + w.z * z.z ); }
        ` + sh.fragmentShader.replace('#include <map_fragment>', `
        { vec3 n = normalize( svN ), p = svP; float far = length( vViewPosition ), up = n.y;
          float m1 = texture2D( svH, svT( p.xz, .5 ) / 163. ).b, m2 = texture2D( svH, svT( p.xz, 1.9 ) / 47. + .31 ).b, m3 = texture2D( svH, svT( p.xz, 2.7 ) / 11.3 + .13 ).b, mix3 = m1 * .45 + m2 * .33 + m3 * .22;
          ${G ? `
          float rock = vSt.w, damp = vSt.z * smoothstep( .34, .56, m2 * .6 + m3 * .4 + vSt.z * .22 ) * ( 1. - rock );
          vec4 r1 = svRock( p, n, 6.7 ), r2 = svRock( p, n, ${lo ? '53.' : 'mix( 41., 260., vCol.w )'} ); vec4 r4 = vCol.w > .01 ? svRock( p + 71., n, 97. ) : vec4( 0. ); rock = clamp( rock + ( r2.w - .5 ) * .9 * smoothstep( .02, .3, rock ) * ( 1. - smoothstep( .8, 1., rock ) ), 0., 1. );
          // ripples lie across the wind, in patches; two sizes, so that no tile is seen to come back
          vec2 q = vec2( dot( p.xz, svW ), dot( p.xz, vec2( -svW.y, svW.x ) ) ); vec2 q2 = svT( q, .07 );
          float where = smoothstep( .43, .53, m1 * .5 + m2 * .5 + ( m3 - .5 ) * .25 ) * ( 1. - damp ) * ( 1. - rock );
          vec4 s1 = texture2D( svS, q / 3.1 ), s2 = texture2D( svS, q2 / 4.3 + .43 ), s3 = texture2D( svS, svT( p.xz, 1.1 ) / .8 ), s4 = texture2D( svS, q2 / 33. + .2 ), h1 = texture2D( svH, svT( p.xz, 1.1 ) / .8 ), h2 = texture2D( svH, q / 3.1 ), h3 = texture2D( svH, svT( p.xz, 2.2 ) / 6.1 + .5 );
          float two = smoothstep( .42, .58, m3 );
          vec2 rp = mix( s1.ba, s2.ba, two ) * 2. - 1., rl = s4.ba * 2. - 1., g = s3.rg * 2. - 1.; vec2 a1 = svW, a2 = vec2( -svW.y, svW.x ); float c2 = cos( .07 ), t2 = sin( .07 );
          vec2 d2 = rp * where * .9 + rl * .045 * ( 1. - rock ); vec2 slope = a1 * d2.x + a2 * d2.y + vec2( cos( 1.1 ) * g.x + sin( 1.1 ) * g.y, cos( 1.1 ) * g.y - sin( 1.1 ) * g.x ) * mix( .42, .16, where ) * ( 1. - damp * .55 );
          float bare = smoothstep( .1, .5, rock ); svG = vec3( slope.x, 0., slope.y ) * ( 1. - bare ) + ( r1.xyz * .6 * ( 1. - vCol.w ) + r2.xyz * mix( 1.05, 1.9, vCol.w ) + r4.xyz * 1.5 * vCol.w ) * bare;
          vec3 sand = mix( vec3( .0098, .0110, .0116 ), vec3( .0172, .0189, .0196 ), smoothstep( .3, .7, h2.g ) ), grit = mix( vec3( .0092, .0104, .0110 ), vec3( .0225, .0244, .0250 ), pow( h1.r, 1.3 ) * ( .35 + .9 * h3.a ) );
          vec3 c = mix( grit, sand, where ); c = mix( c, vec3( .030, .032, .033 ), smoothstep( .57, .70, mix3 + ( h3.b - .5 ) * .18 ) * .25 * ( 1. - damp ) * smoothstep( .8, .97, up ) );
          c = mix( c, c * vec3( .42, .46, .50 ), damp );
          vec3 stone = mix( vec3( .0062, .0068, .0078 ), vec3( .034, .0355, .037 ), smoothstep( .3, .72, r1.w * .35 + r2.w * .65 ) ); stone = mix( stone, vec3( .034, .0365, .037 ), smoothstep( .72, .93, up + ( m3 - .5 ) * .3 ) * .6 );
          c = mix( c, stone * mix( .5, .9, vCol.w ), bare ); c *= vCol.rgb * vec3( 2.16, 2.32, 2.32 ) * ( .72 + .56 * m1 ) * ( .84 + .32 * m2 ); float occ = vSt.y; svRough = mix( .97, .84, damp * ( 1. - bare ) );`
          : `
          vec4 r1 = svRock( p, n, 2.3 ), r2 = svRock( p.zyx + 3.1, n.zyx, 7.9 ), r3 = svRock( p, n, .62 ); float near = 1. - smoothstep( 6., 40., far );
          svG = r1.xyz * .62 + r2.zyx * .5 + r3.xyz * .42 * near; float h = r1.w * .45 + r2.w * .35 + r3.w * .2;
          vec3 c = mix( vec3( .0040, .0045, .0052 ), vec3( .0275, .0290, .0302 ), smoothstep( .22, .8, h ) ); c = mix( c, c * vec3( 1.18, 1.0, .9 ), smoothstep( .56, .7, m3 ) * .5 );
          float dust = smoothstep( .45, .9, normalize( n - svG * .55 ).y + ( h - .5 ) * .35 ); c = mix( c, mix( vec3( .0105, .0125, .0132 ), vec3( .0230, .0258, .0262 ), h ), dust * .55 ); float occ = 1.; svRough = mix( .8, .97, dust );` }
          diffuseColor.rgb = c * occ; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = svRough;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { ${G ? '' : 'normal = normalize( mix( normal, normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ) * -1., .46 ) );'} vec3 w = normalize( svN ), d = svG - w * dot( svG, w ); normal = normalize( normal - ( viewMatrix * vec4( d, 0. ) ).xyz * ${G ? '.8' : '.9'} ); }`)
        .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, geometry, directLight );', `getDirectionalLightInfo( directionalLight, geometry, directLight ); directLight.color *= ${G ? 'vec3( .46, .56, .64 ) * vSt.x' : 'vec3( .86, .94, 1. ) * vSun'} * smoothstep( -.03, .13, dot( normalize( svN ), inverseTransformDirection( directLight.direction, viewMatrix ) ) );`))
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${G ? 'reflectedLight.indirectDiffuse *= vSt.y; reflectedLight.indirectSpecular *= vSt.y;' : ''}`);
    };
    // the haze here is dark and blue: far mountains stand as shapes before the paler sky low down, not as pale paper
    const fog = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { fog(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', T.ShaderChunk.fog_fragment.replace(/gl_FragColor\.rgb = mix\( gl_FragColor\.rgb, ([^,]+), fogFactor \)/, 'gl_FragColor.rgb = mix( gl_FragColor.rgb, $1, fogFactor * mix( 1., .58, smoothstep( 30., 420., svP.y ) ) )').replace('vec3 skyFogCol = fogColor;', `vec3 skyFogCol = fogColor * vec3( ${HAZE.join(', ')} );`)); };
    m.customProgramCacheKey = () => 'svart ' + kind + lo; return m;
  }

  // ------------------------------------------------------------------ a lava rock
  // Wedges of basalt that all pass through one point under the ground. A wedge is cut by five to seven planes, so its faces are flat and its edges
  // hard; the rock is whatever of any wedge lies farthest out. o: tall (height to half its width), wedges, lean, rough, fine (triangles: 20 (fine + 1)^2)
  function crag(seed, { tall = 1, wedges = 7, lean = .35, rough = 1, fine = 30, spread = .5 } = {}) {
    return once(['crag', seed, tall, wedges, lean, rough, fine, spread].join(), () => {
      const R = K.rng(seed * 131 + 7), W = []; for (let i = 0; i < wedges; i++) { const L = [], a0 = R() * TAU, off = i ? spread * sqrt(R()) : 0, c = V(cos(a0) * off, 0, sin(a0) * off), n = 4 + (R() * 3 | 0), thin = .35 + R() * .5, th = R() * TAU, up = tall * (i ? .42 + .58 * R() : 1); for (let q = 0; q < n; q++) { const a = th + (q + (R() - .5) * .55) / n * TAU, t = (R() - .35) * lean * 1.5, v = V(cos(a), t, sin(a)).normalize(); L.push([v, .2 + (abs(cos(a - th)) > .6 ? thin : .22) * (.45 + .5 * R())]); } const ta = R() * TAU, tilt = .35 + R() * .9; L.push([V(cos(ta) * tilt, 1, sin(ta) * tilt).normalize(), up * .8]); for (const q of R() < .85 ? [.7] : []) { const b = ta + PI * q * (R() < .5 ? 1 : -1) * 1.25; L.push([V(cos(b) * tilt * q * 1.3, 1, sin(b) * tilt * q * 1.3).normalize(), up * (.62 + .24 * R())]); } L.push([V(0, -1, 0), .6]); W.push([L.map(([v, d]) => [v, max(.09, d + v.dot(c))]), .72 + R() * .5]); }
      const g0 = new T.IcosahedronGeometry(1, fine), p0 = g0.attributes.position, key = new Map(), P = [], I = [], Q = []; const d = V();
      for (let i = 0; i < p0.count; i++) { d.fromBufferAttribute(p0, i); const k = Math.round(d.x * 4e3) + ',' + Math.round(d.y * 4e3) + ',' + Math.round(d.z * 4e3); let o = key.get(k); if (o === undefined) { key.set(k, o = P.length / 3); d.normalize(); let r = 0, sh = 1; for (const [L, s] of W) { let m = 9, f = 0; for (let q = 0; q < L.length; q++) { const e = d.dot(L[q][0]); if (e > 1e-4) { const v = L[q][1] / e; if (v < m) { m = v; f = q; } } } if (m > r) { r = m; sh = s * (.8 + .4 * at(f, seed, 501)); } }
          const u = fbm(d.x * 5 + seed, d.y * 5 + d.z * 4, 503, 3), v = ridge(d.x * 9 + d.y * 3, d.z * 9 + seed, 507, 3); r = min(r, 2.6) * (1 + rough * ((u - .5) * .36 - v * .17 - .09 * noise(d.x * 17 + seed, d.y * 13 + d.z * 16, 511) - .05 * noise(d.x * 34 + seed, d.y * 27 + d.z * 31, 509))); P.push(d.x * r, d.y * r, d.z * r); Q.push(sh); } I.push(o); }
      const J = []; for (let i = 0; i < I.length; i += 3) if (max(P[I[i] * 3 + 1], P[I[i + 1] * 3 + 1], P[I[i + 2] * 3 + 1]) > -.3) J.push(I[i], I[i + 1], I[i + 2]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(J); g.computeVertexNormals(); const n = g.attributes.normal, col = new Float32Array(P.length); for (let i = 0; i < n.count; i++) { const y = P[i * 3 + 1], low = sm(-.1, .45, y / max(.5, tall)), v = Q[i] * lerp(.5, 1, low) * (.75 + .25 * sm(-.6, .4, n.getY(i))); col.set([v, v, v], i * 3); } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeBoundingBox(); return K.shared(g);
    });
  }
  // Many rocks of one shape in one draw. list: [{ x, y, z, s: [x, y, z], r: [x, y, z], c: brightness, sun }]
  function rocks(S, geo, mat, list, o = {}) {
    if (!list.length) return null; const g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setAttribute('aSun', new T.InstancedBufferAttribute(Float32Array.from(list, e => e.sun ?? 1), 1));
    const m = new T.InstancedMesh(g, mat, list.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), c = C(0), box = new T.Box3(), p = V(); list.forEach((e, i) => { M.compose(p.set(e.x, e.y, e.z), Q.setFromEuler(E.set(...e.r, 'YXZ')), V(...e.s)); m.setMatrixAt(i, M); m.setColorAt(i, c.setRGB(e.c, e.c * (e.w ?? 1), e.c * (e.w ?? 1))); const r = 1.6 * max(...e.s); box.expandByPoint(p.clone().subScalar(r)); box.expandByPoint(p.addScalar(r)); });
    g.boundingSphere = box.getBoundingSphere(new T.Sphere()); m.frustumCulled = true; /* three leaves this off for instances; the sphere above holds them all */ m.name = o.name || 'Rocks'; m.castShadow = o.cast !== false; m.receiveShadow = true; m.userData.keep = m.userData.noContact = true; S.add(m); return m;
  }

  window.SVART_LAND = { HAZE, make, material, crag, rocks, pictures, noise, fbm, ridge, sm, lerp, clamp };
})();
