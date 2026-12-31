// 616 | Daylight in a closed room, and what an old bathroom is made of. For scenes/bathroom.js; there is no geometry and no event in here.
//
// A room is lit by its windows and by what its walls throw back. The site's sun and sky light everything alike, which leaves the inside of a
// bathtub flat, so the light is worked out once, when the room is built, and kept in the corners of its surfaces:
//
//   const O = ROOMLIGHT.oven({ box, windows, sheets, tub, boxes, albedo })
//     box       { x0, x1, y1, z0, z1 }                      the room, its floor at y = 0
//     windows   [{ wall: 'x0'|'x1'|'z0'|'z1', c, w, y0, y1, L }]   openings: middle along the wall, width, bottom, top, how bright (a number, or L(u, y))
//     sheets    [{ axis: 'x'|'z', at, a0, a1, y0, y1, through }]   thin cloth that glows with the light behind it
//     tub       { rim, floor, w, z0, z1, inside(x, z), avg }       a basin: inside() is how far within the rim's outline a point is, in metres;
//                                                                 avg: a few of its points and normals, for its own brightness
//     boxes     [[x0, y0, z0, x1, y1, z1], ...]             what stands about and keeps light off
//   O.at(p, n, rays, o)  -> [r, g, b, w]   light arriving at p on a surface facing n: from the room, and (w) straight from the windows.
//                                         o.plain: the boxes do not count (for something that is one); o.skip: [numbers of the sheets] left out
//   O.probe(p)        -> f(n)             the same for all directions at one spot, quick: for small things
//   O.env(renderer, p)                    what is mirrored at p, for chrome, glass and glaze
//
//   ROOMLIGHT.finish(name, { win, env, macro, ... })   a material that takes that light (the attribute aE) and has a grain of its own down to a
//                                              tenth of a millimetre. Names: LIST below
// The scene's one directional light stands for the windows where something moves: it lights the figures and casts their shadows; on these
// surfaces only its shadow counts, and it takes away the windows' share. Lengths in metres; the grain follows the place, not the texture coordinates.
window.ROOMLIGHT = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, sqrt, abs, min, max, floor, hypot } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const lite = () => !!(window.LOOK && LOOK.state.tier !== 'full');

  // ------------------------------------------------------------------ the light
  const DIRS = new Map(), dirsOf = n => { let d = DIRS.get(n); if (!d) { d = []; for (let i = 0; i < n; i++) { const u = (i + .5) / n, r = sqrt(u), a = i * 2.39996323; d.push([r * cos(a), sqrt(1 - u), r * sin(a)]); } DIRS.set(n, d); } return d; };
  function oven(R) {
    const { box: B, windows: W, sheets: C = [], tub, boxes: X = [], albedo } = R, N = 12;
    // the six sides in patches: what each gives off, from the windows and from one another (the room is convex: all see each other)
    const F = { x0: [B.z0, B.z1, 0, B.y1], x1: [B.z0, B.z1, 0, B.y1], z0: [B.x0, B.x1, 0, B.y1], z1: [B.x0, B.x1, 0, B.y1], y0: [B.x0, B.x1, B.z0, B.z1], y1: [B.x0, B.x1, B.z0, B.z1] };
    const NRM = { x0: [1, 0, 0], x1: [-1, 0, 0], z0: [0, 0, 1], z1: [0, 0, -1], y0: [0, 1, 0], y1: [0, -1, 0] };
    const put = (f, u, v) => f === 'x0' ? [B.x0, v, u] : f === 'x1' ? [B.x1, v, u] : f === 'z0' ? [u, v, B.z0] : f === 'z1' ? [u, v, B.z1] : f === 'y0' ? [u, 0, v] : [u, B.y1, v];
    const P = [], face = {};
    for (const f in F) { const [a, b, c, d] = F[f], dA = (b - a) * (d - c) / N / N; face[f] = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = put(f, a + (b - a) * (i + .5) / N, c + (d - c) * (j + .5) / N), q = { p, n: NRM[f], dA, al: albedo(f, p), E: [0, 0, 0], E0: 0 }; P.push(q); face[f].push(q); } }
    const bright = (w, u, y) => typeof w.L === 'function' ? w.L(u, y) : w.L;
    const winPts = W.map(w => { const pts = [], nu = 4, nv = 5; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = w.c + w.w * ((i + .5) / nu - .5), y = w.y0 + (w.y1 - w.y0) * (j + .5) / nv; pts.push({ p: put(w.wall, u, y), n: NRM[w.wall], dA: w.w * (w.y1 - w.y0) / nu / nv, L: bright(w, u, y) }); } return pts; }).flat();
    const form = (p, n, q, m) => { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], r2 = x * x + y * y + z * z + .02, r = sqrt(r2), a = (n[0] * x + n[1] * y + n[2] * z) / r, b = -(m[0] * x + m[1] * y + m[2] * z) / r; return a > 0 && b > 0 ? a * b / r2 : 0; };
    for (const q of P) { for (const w of winPts) q.E0 += w.L * form(q.p, q.n, w.p, w.n) * w.dA; q.E = [q.E0, q.E0, q.E0]; }
    for (let k = 0; k < 3; k++) {
      const out = P.map(q => q.E.map((e, i) => e * q.al[i] / PI));
      const next = P.map(q => { const s = [q.E0, q.E0, q.E0]; for (let i = 0; i < P.length; i++) { const o = P[i], g = form(q.p, q.n, o.p, o.n) * o.dA; if (g > 0) { s[0] += out[i][0] * g; s[1] += out[i][1] * g; s[2] += out[i][2] * g; } } return s; });
      P.forEach((q, i) => { q.E = next[i]; });
    }
    for (const q of P) q.L = q.E.map((e, i) => e * q.al[i] / PI);
    // light of a wall at a point of it, evened out between the patches; dark within a window, which is counted by itself
    const wallL = (f, u, v, out) => {
      const [a, b, c, d] = F[f], L = face[f]; for (const w of W) if (w.wall === f && abs(u - w.c) < w.w / 2 && v > w.y0 && v < w.y1) { out[0] = out[1] = out[2] = 0; return out; }
      const x = clamp((u - a) / (b - a) * N - .5, 0, N - 1.001), y = clamp((v - c) / (d - c) * N - .5, 0, N - 1.001), i = floor(x), j = floor(y), s = x - i, t = y - j, A = L[j * N + i].L, Q = L[j * N + i + 1].L, D = L[(j + 1) * N + i].L, G = L[(j + 1) * N + i + 1].L;
      for (let k = 0; k < 3; k++) out[k] = (A[k] * (1 - s) + Q[k] * s) * (1 - t) + (D[k] * (1 - s) + G[k] * s) * t; return out;
    };
    // cloth: lit on both sides, some of it coming through
    const sheets = C.map((c, i) => {
      const M = 6, g = [];
      for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
        const u = c.a0 + (c.a1 - c.a0) * (i + .5) / M, y = c.y0 + (c.y1 - c.y0) * (j + .5) / M, p = c.axis === 'x' ? [c.at, y, u] : [u, y, c.at];
        const side = s => { const n = c.axis === 'x' ? [s, 0, 0] : [0, 0, s], e = [0, 0, 0]; for (const w of winPts) { const k = w.L * form(p, n, w.p, w.n) * w.dA; e[0] += k; e[1] += k; e[2] += k; } for (const o of P) { const k = form(p, n, o.p, o.n) * o.dA; if (k > 0) for (let q = 0; q < 3; q++) e[q] += o.L[q] * k; } return e; };
        const lo = side(-1), hi = side(1); g.push([lo.map((e, k) => (.58 * e + c.through * hi[k]) / PI), hi.map((e, k) => (.58 * e + c.through * lo[k]) / PI)]);
      }
      return { ...c, i, g, M };
    });
    const hitSheet = (c, p, d) => {
      const k = c.axis === 'x' ? 0 : 2, o = 2 - k; if (abs(d[k]) < 1e-5) return null; const t = (c.at - p[k]) / d[k]; if (t < 1e-3) return null;
      const y = p[1] + d[1] * t, u = p[o] + d[o] * t, e = .02, in1 = ss(c.y0 - e, c.y0 + e, y) * ss(c.y1 + e, c.y1 - e, y) * ss(c.a0 - e, c.a0 + e, u) * ss(c.a1 + e, c.a1 - e, u); if (in1 < .01) return null;
      const i = clamp(floor((u - c.a0) / (c.a1 - c.a0) * c.M), 0, c.M - 1), j = clamp(floor((y - c.y0) / (c.y1 - c.y0) * c.M), 0, c.M - 1); return { t, k: in1, L: c.g[j * c.M + i][d[k] > 0 ? 0 : 1] };
    };
    const hitBox = (b, p, d, far) => { let a = 1e-3, z = far; for (let k = 0; k < 3; k++) { if (abs(d[k]) < 1e-6) { if (p[k] < b[k] || p[k] > b[k + 3]) return false; continue; } let u = (b[k] - p[k]) / d[k], v = (b[k + 3] - p[k]) / d[k]; if (u > v) { const q = u; u = v; v = q; } a = max(a, u); z = min(z, v); if (a > z) return false; } return true; };
    // from within the basin only its mouth lets light in: the mouth is a level outline, and the basin bulges nowhere inwards
    const inTub = p => !!tub && p[1] < tub.rim + .001 && tub.inside(p[0], p[2]) > -.03;
    const mouth = (p, d) => { if (d[1] <= 1e-4) return 0; const t = (tub.rim - p[1]) / d[1]; return ss(-.012, .012, tub.inside(p[0] + d[0] * t, p[2] + d[2] * t)); };
    const tubBox = tub && [-tub.w, .1, tub.z0, tub.w, tub.rim, tub.z1];
    let tubE = tub ? [0, 0, 0] : null; const tmp = [0, 0, 0];
    // the light along one direction, windows left out
    function along(p, d, inside, out, o) {
      let k = 1; out[0] = out[1] = out[2] = 0;
      if (inside) { k = mouth(p, d); if (k < .999) { const g = .8 / PI * (1 - k) * (.45 + .75 * clamp((p[1] + d[1] * .2 - tub.floor) / (tub.rim - tub.floor))); for (let i = 0; i < 3; i++) out[i] += tubE[i] * g; } if (k < .001) return out; }
      else if (tubBox && hitBox(tubBox, p, d, 9)) { for (let i = 0; i < 3; i++) out[i] = tubE[i] * .22; return out; }
      let t = 9, f = 'y1'; const near = (n, v) => { if (v > 1e-4 && v < t) { t = v; f = n; } };
      if (d[0] < 0) near('x0', (B.x0 - p[0]) / d[0]); else if (d[0] > 0) near('x1', (B.x1 - p[0]) / d[0]);
      if (d[1] < 0) near('y0', -p[1] / d[1]); else if (d[1] > 0) near('y1', (B.y1 - p[1]) / d[1]);
      if (d[2] < 0) near('z0', (B.z0 - p[2]) / d[2]); else if (d[2] > 0) near('z1', (B.z1 - p[2]) / d[2]);
      const hits = []; for (const c of sheets) { if (o?.skip?.includes(c.i)) continue; const h = hitSheet(c, p, d); if (h && h.t < t) hits.push(h); } if (hits.length > 1) hits.sort((a, b) => a.t - b.t);
      for (const h of hits) { for (let i = 0; i < 3; i++) out[i] += h.L[i] * k * h.k; k *= 1 - h.k; }
      if (k < .001) return out;
      if (!o?.plain) for (const b of X) if (hitBox(b, p, d, t)) { for (let i = 0; i < 3; i++) out[i] += .12 * k; return out; }
      const x = p[0] + d[0] * t, y = p[1] + d[1] * t, z = p[2] + d[2] * t; wallL(f, f[0] === 'x' ? z : x, f[0] === 'y' ? z : y, tmp); for (let i = 0; i < 3; i++) out[i] += tmp[i] * k; return out;
    }
    const L3 = [0, 0, 0], d3 = [0, 0, 0];
    function at(p, n, rays = 64, o) {
      const inside = inTub(p), E = [0, 0, 0, 0], h = abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let tx = h[1] * n[2] - h[2] * n[1], ty = h[2] * n[0] - h[0] * n[2], tz = h[0] * n[1] - h[1] * n[0]; const l = hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
      const bx = n[1] * tz - n[2] * ty, by = n[2] * tx - n[0] * tz, bz = n[0] * ty - n[1] * tx, g = PI / rays;
      for (const q of dirsOf(rays)) { d3[0] = q[0] * tx + q[1] * n[0] + q[2] * bx; d3[1] = q[0] * ty + q[1] * n[1] + q[2] * by; d3[2] = q[0] * tz + q[1] * n[2] + q[2] * bz; along(p, d3, inside, L3, o); E[0] += L3[0] * g; E[1] += L3[1] * g; E[2] += L3[2] * g; }
      for (const w of winPts) {
        const x = w.p[0] - p[0], y = w.p[1] - p[1], z = w.p[2] - p[2], r2 = x * x + y * y + z * z + .004, r = sqrt(r2), a = (n[0] * x + n[1] * y + n[2] * z) / r, b = -(w.n[0] * x + w.n[1] * y + w.n[2] * z) / r; if (a <= 0 || b <= 0) continue;
        const d = [x / r, y / r, z / r]; let k = inside ? mouth(p, d) : 1; if (k < .001 || !inside && tubBox && hitBox(tubBox, p, d, r)) continue;
        for (const c of sheets) { if (o?.skip?.includes(c.i)) continue; const s = hitSheet(c, p, d); if (s && s.t < r) k *= 1 - s.k; } if (k < .001 || !o?.plain && X.some(q => hitBox(q, p, d, r))) continue; E[3] += w.L * a * b / r2 * w.dA * k;
      }
      return E;
    }
    if (tub) for (let k = 0; k < 4; k++) { const s = [0, 0, 0]; for (const [p, n] of tub.avg) { const e = at(p, n, 48); for (let i = 0; i < 3; i++) s[i] += e[i] + e[3]; } tubE = s.map(v => v / tub.avg.length); }
    const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const probe = (p, rays = 40, o) => { const c = AX.map(n => at(p, n, rays, o)); return n => { const a = c[n[0] > 0 ? 0 : 1], b = c[n[1] > 0 ? 2 : 3], d = c[n[2] > 0 ? 4 : 5], x = n[0] * n[0], y = n[1] * n[1], z = n[2] * n[2]; return [0, 1, 2, 3].map(i => a[i] * x + b[i] * y + d[i] * z); }; };
    // What is mirrored at p: the same light, laid on a sphere round it, which three blurs for every roughness.
    function env(renderer, p, o = {}) {
      if (!renderer) return null; const inside = inTub(p), w = 256, h = 128, a = new Float32Array(w * h * 4), out = [0, 0, 0], tint = o.window || [1, 1, 1];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const th = (1 - (j + .5) / h) * PI, ph = ((i + .5) / w - .5) * 2 * PI, d = [sin(th) * cos(ph), cos(th), sin(th) * sin(ph)], k = (j * w + i) * 4; along(p, d, inside, out);
        if (!inside || mouth(p, d) > .5) for (const q of W) {
          const n = NRM[q.wall], c = q.wall[0] === 'x' ? 0 : 2, s = 2 - c, t = (put(q.wall, q.c, 1)[c] - p[c]) / d[c]; if (!(t > 0) || n[c] * d[c] > 0) continue;
          const u = p[s] + d[s] * t, y = p[1] + d[1] * t; if (abs(u - q.c) > q.w / 2 || y < q.y0 || y > q.y1 || abs(y - (q.y0 + q.y1) / 2) < .025) continue;
          let v = bright(q, u, y); for (const c2 of sheets) { const r = hitSheet(c2, p, d); if (r && r.t < t) v *= 1 - r.k; } for (let e = 0; e < 3; e++) out[e] += v * tint[e];
        }
        a[k] = out[0]; a[k + 1] = out[1]; a[k + 2] = out[2]; a[k + 3] = 1;
      }
      const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
      const g = new T.PMREMGenerator(renderer), r = g.fromEquirectangular(t).texture; t.dispose(); return r;
    }
    return { at, probe, env, get tub() { return tubE; } };
  }

  // ------------------------------------------------------------------ the grain: pictures that repeat, slope in red and green, how rough in blue, how dark in alpha
  const lattice = (seed, n) => { const R = K.rng(seed), a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = R() * 2 - 1; return (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), i0 = (i % n + n) % n, j0 = ((j % n + n) % n) * n, i1 = (i0 + 1) % n, j1 = (j0 + n) % (n * n); return (a[j0 + i0] * (1 - s) + a[j0 + i1] * s) * (1 - t) + (a[j1 + i0] * (1 - s) + a[j1 + i1] * s) * t; }; };
  const GRAIN = new Map(), sheet = (n, f) => { const H = new Float32Array(n * n), R = new Float32Array(n * n), A = new Float32Array(n * n), o = [0, 0, 0]; for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { f(i / n, j / n, o); H[k] = o[0]; R[k] = o[1]; A[k] = o[2]; } return [H, R, A]; };
  const KIND = {
    // fired glass: orange peel, fine scratches (most of them along the tub, where it is scrubbed), pits
    enamel: { n: 1024, slope: 26, make(n) {
      const a = lattice(3, 34), b = lattice(5, 71), c = lattice(9, 9), d = lattice(17, 150), r = K.rng(41), [H, R, A] = sheet(n, (x, y, o) => { o[0] = .5 * a(x * 34, y * 34) + .22 * b(x * 71, y * 71) + .05 * d(x * 150, y * 150); o[1] = .28 * c(x * 9, y * 9) + .16 * b(x * 71 + 9, y * 71); o[2] = .13 * max(0, c(x * 9 + 3, y * 9)) + .06 * max(0, a(x * 34 + 7, y * 34)); });
      const dot = (x, y, w, h, q, e) => { const s = Math.ceil(w); for (let v = -s; v <= s; v++) for (let u = -s; u <= s; u++) { const g = max(0, 1 - hypot(u, v) / w), k = ((floor(y) + v + n * 4) % n) * n + (floor(x) + u + n * 4) % n; H[k] -= h * g; R[k] = max(R[k], q * g); A[k] = max(A[k], e * g); } };
      for (let s = 0; s < 260; s++) { let x = r() * n, y = r() * n, t = (r() < .7 ? PI / 2 : 0) + (r() - .5) * 1.5; const L = 30 + r() * r() * 520, bend = (r() - .5) * .004, q = .2 + .6 * r() * r(); for (let i = 0; i < L; i++) { x = (x + cos(t) + n) % n; y = (y + sin(t) + n) % n; t += bend; const f = min(1, i / 20, (L - i) / 20); dot(x, y, 1.1, .2 * q * f, .9 * q * f, .35 * q * f); } }
      for (let s = 0; s < 70; s++) dot(r() * n, r() * n, 1.5 + 3.2 * r() * r(), .8, .9, .5 + .3 * r()); return [H, R, A]; } },
    // plain weave, forty threads each way, none of them quite straight or of one thickness
    weave: { n: 512, slope: 22, make(n) { const m = 40, w = lattice(6, 40), v = lattice(8, 12), f = K.rng(12), th = Array.from({ length: m * 2 }, () => .82 + .36 * f()); return sheet(n, (x0, y0, o) => { const x = x0 * m, y = y0 * m, wx = x + .16 * w(y * .5 + 3, floor(x)), wy = y + .16 * w(x * .5, floor(y) + 9), a = floor(wx), b = floor(wy), u = wx - a - .5, q = wy - b - .5, over = a + b & 1 ? 1 : -1, p = sqrt(max(0, 1 - (u / .47 / th[(a % m + m) % m]) ** 2)) * (.6 + .4 * over * cos(q * PI)), s = sqrt(max(0, 1 - (q / .47 / th[m + (b % m + m) % m]) ** 2)) * (.6 - .4 * over * cos(u * PI)), h = max(p, s), g = v(x0 * 12, y0 * 12); o[0] = h * .9 + .1 * g + .06 * sin(p > s ? u * 9 + q * 26 : q * 9 + u * 26); o[1] = .1 * g; o[2] = clamp(.52 - .55 * h, 0, .5) + .08 * max(0, v(x0 * 12 + 4, y0 * 12)); }); } },
    // loops of towelling
    terry: { n: 512, slope: 30, make(n) { const H = new Float32Array(n * n), R = new Float32Array(n * n), A = new Float32Array(n * n).fill(.55), r = K.rng(77); for (let s = 0; s < 2600; s++) { const x = r() * n, y = r() * n, a = r() * PI, L = 9 + 8 * r(), top = .4 + .6 * r(); for (let t = -1; t <= 1; t += .1) { const X = x + cos(a) * L * t + sin(a) * 4 * t * t, Y = y + sin(a) * L * t - cos(a) * 4 * t * t, h = top * (1 - .7 * t * t); for (let b = -4; b <= 4; b++) for (let c = -4; c <= 4; c++) { const g = sqrt(max(0, 1 - (b * b + c * c) / 17)) * h, k = ((floor(Y) + b + n * 2) % n) * n + (floor(X) + c + n * 2) % n; if (g > H[k]) { H[k] = g; A[k] = .5 - .5 * g; } } } } return [H, R, A]; } },
    // paint from a roller or a brush, rubber, cast iron
    roller: { n: 512, slope: 14, make(n) { const a = lattice(21, 40), b = lattice(23, 90), c = lattice(27, 7); return sheet(n, (x, y, o) => { const p = a(x * 40, y * 40), q = b(x * 90, y * 90); o[0] = .6 * p + .3 * q; o[1] = .25 * c(x * 7, y * 7) + .1 * q; o[2] = .1 * max(0, c(x * 7 + 2, y * 7)) + .05 * max(0, p); }); } },
    // plated metal: hairlines, dull clouds of water marks, pits where the plating has gone
    metal: { n: 512, slope: 12, make(n) { const c = lattice(31, 10), b = lattice(33, 60), r = K.rng(5), [H, R, A] = sheet(n, (x, y, o) => { const q = c(x * 10, y * 10), s = b(x * 60, y * 60); o[0] = .05 * s; o[1] = .5 * max(0, q) + .3 * max(0, s - .3); o[2] = .3 * max(0, q - .25) + .5 * max(0, s - .62); }); for (let s = 0; s < 340; s++) { let x = r() * n, y = r() * n; const a = r() * 2 * PI, L = 20 + 150 * r(), q = .25 + .5 * r() * r(); for (let i = 0; i < L; i++) { x += cos(a); y += sin(a); const k = ((floor(y) + n * 4) % n) * n + (floor(x) + n * 4) % n; H[k] -= .12 * q; R[k] = max(R[k], q); } } return [H, R, A]; } },
    grain: { n: 512, slope: 14, make(n) { const a = lattice(51, 64), b = lattice(53, 6); return sheet(n, (x, y, o) => { const v = a(x * 64 + .8 * b(x * 6, y * 6), y * 4), f = a(x * 64, y * 64); o[0] = .5 * v + .1 * f; o[1] = .2 * v; o[2] = .32 * max(0, v) + .1 * max(0, f); }); } },
  };
  function grain(kind) {
    if (GRAIN.has(kind)) return GRAIN.get(kind); const { n, slope, make } = KIND[kind], [H, R, A] = make(n), d = new Uint8Array(n * n * 4), at = (i, j) => H[((j + n) % n) * n + (i + n) % n], q = v => clamp(Math.round((v * .5 + .5) * 255), 0, 255), s = slope * n / 1024 / 8;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; d[o] = q((at(i + 1, j) - at(i - 1, j)) * s); d[o + 1] = q((at(i, j + 1) - at(i, j - 1)) * s); d[o + 2] = q(R[j * n + i]); d[o + 3] = clamp(Math.round(A[j * n + i] * 255), 0, 255); }
    const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; K.shared(t); GRAIN.set(kind, t); return t;
  }

  // ------------------------------------------------------------------ the finishes
  // rough, metal, colour; grain: [picture, its width in metres, slope, how far roughness varies, how dark its marks], with a second lay of it 4.7 times as wide
  const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s/.9375;}`;
  const LIST = {
    enamel: { rough: .34, color: '#e9e5da', grain: ['enamel', .05, .1, .55, .55], env: .8 },
    glaze: { rough: .16, color: '#e8e6de', grain: ['enamel', .07, .05, .4, .3] },
    tile: { rough: .17, color: '#dcdbd2', grain: ['enamel', .09, .05, .35, .25] },
    plaster: { rough: .72, color: '#8d9388', grain: ['roller', .05, .3, .2, .4] },
    boards: { rough: .5, color: '#c9c6ba', grain: ['grain', .11, .25, .4, .6] },
    paint: { rough: .5, color: '#d6d2c4', grain: ['roller', .04, .25, .4, .5] },
    cotton: { rough: .95, color: '#e4e0d2', grain: ['weave', .0125, .8, .1, .8] },
    terry: { rough: 1, color: '#c9bfa8', grain: ['terry', .022, 1, .1, 1] },
    chrome: { rough: .17, metal: 1, color: '#c9ccce', grain: ['metal', .03, .16, 1, .6] },
    brass: { rough: .33, metal: 1, color: '#b08d4e', grain: ['metal', .03, .2, .8, .8] },
    iron: { rough: .62, metal: .5, color: '#5d5b57', grain: ['roller', .03, .5, .5, .8] },
    rubber: { rough: .62, color: '#c8c1a4', grain: ['roller', .02, .35, .5, .5] },
    plastic: { rough: .36, color: '#ffffff', grain: ['enamel', .045, .06, .6, .15] },
    wood: { rough: .52, color: '#6b4d33', grain: ['grain', .09, .35, .5, .9] },
  };
  // One material. win: the tint of the windows' share; env: the mirrored room; macro: GLSL of the room's own, laid over the grain, which may change
  // col, rough and n (the normal), and has p (the place in the mesh, metres), g (the grain's slope), and fbm, vn to do it with; id: a name for that code.
  let serial = 0;
  function finish(name, o = {}) {
    const f = LIST[name], fine = !lite(), [kind, size, slope, ro, dark] = f.grain, { win = [1, 1, 1], env = null, macro = '', id = macro ? ++serial : '', color = f.color, rough = f.rough, dim = 1, phys, size: wide = size, ...more } = o;
    const m = (phys ? K.mat.physical : K.mat)({ color, roughness: rough, metalness: f.metal || 0, vertexColors: true, envMap: env, envMapIntensity: f.env ?? 1, ...phys, ...more });
    m.userData.keepEnv = m.userData.keep = true; const U = m.userData.uniforms = { uG: { value: grain(kind) }, uGk: { value: new T.Vector4(1 / wide, slope, ro, dark) }, uWin: { value: new T.Vector3(...win) }, uDim: { value: dim } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec4 aE; varying vec4 vE; varying vec3 vP0, vN0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = aE; vP0 = position; vN0 = normal;');
      s.fragmentShader = `uniform sampler2D uG; uniform vec4 uGk; uniform vec3 uWin; uniform float uDim; uniform mat3 normalMatrix; varying vec4 vE; varying vec3 vP0, vN0;\n${NOISE}
        vec4 rlTri( vec3 p, vec3 w, float k, out vec3 g ) { vec4 a = texture2D( uG, p.zy * k ), b = texture2D( uG, p.xz * k + .37 ), c = texture2D( uG, p.xy * k + .71 ); vec2 x = a.xy * 2. - 1., y = b.xy * 2. - 1., z = c.xy * 2. - 1.; g = w.x * vec3( 0., x.y, x.x ) + w.y * vec3( y.x, 0., y.y ) + w.z * vec3( z.x, z.y, 0. ); return a * w.x + b * w.y + c * w.z; }\n` + s.fragmentShader
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          { vec3 p = vP0, n = normalize( vN0 ), w = pow( abs( n ), vec3( 6. ) ), g, g2; w /= w.x + w.y + w.z; vec4 t = rlTri( p, w, uGk.x, g ); ${fine ? 'vec4 t2 = rlTri( p + .013, w, uGk.x * .213, g2 ); g = g * .7 + g2 * .55; t = mix( t, t2, .42 );' : ''}
          float rough = roughnessFactor * ( 1. + ( t.b * 2. - 1. ) * uGk.z ); vec3 col = diffuseColor.rgb * ( 1. - t.a * uGk.w );
          ${macro}
          n = normalize( n - g * uGk.y ); normal = normalize( normalMatrix * n ); roughnessFactor = clamp( rough, .05, 1. ); diffuseColor.rgb = col; }`)
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
          { float sh = 1.;
          #if ( NUM_DIR_LIGHTS > 0 ) && defined( USE_SHADOWMAP )
            sh = mix( 1., directLight.color.g / max( directionalLight.color.g, 1e-4 ), smoothstep( .02, .3, dot( geometry.normal, directLight.direction ) ) );
          #endif
          reflectedLight.directDiffuse = vec3( 0. ); reflectedLight.directSpecular = vec3( 0. ); irradiance = ( vE.rgb * mix( 1., sh, .3 ) + uWin * vE.a * mix( 1., sh, .92 ) ) * uDim; }`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          iblIrradiance = vec3( 0. ); radiance *= clamp( .12 + dot( irradiance, vec3( .5 ) ), .12, 1. );`);
    };
    m.customProgramCacheKey = () => 'roomlight/' + id + '/' + fine; return m;
  }
  return { oven, finish, list: LIST, grain };
})();
