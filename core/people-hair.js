// 616 | Hair and beards for the heads of core/people.js: strands that grow out of the scalp, lie the way a style is combed, fall, and rest on the skull, the neck and the shoulders.
//   PEOPLE.hair(o)    { recipe, style, lod, scale, wide, big, seed } -> geometry in the head group's frame, for the strand material of core/characters.js
//   PEOPLE.beard(o)   the same, grown on the jaw: short, full, goatee, moustache
//   PEOPLE.scalp(v)   how much hair grows at a vertex of the mesh, 0..1: core/people.js darkens the skin there
//   PEOPLE.STYLES     the styles by name. Lengths are metres; flow(p, o) is where the comb goes at a place on the skull (x to the figure's left, y up, z ahead)
// Nearer heads have more and finer strands; far ones a few broad ones over a shell.
(() => {
  'use strict';
  const T = THREE, PE = PEOPLE, PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, gauss = (x, s) => Math.exp(-x * x / (s * s));
  const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296), unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const curve = L => x => { if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const t = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return mix(L[i - 1][1], L[i][1], t * t * (3 - 2 * t)); } return L[L.length - 1][1]; };

  // ---------------------------------------------------------------- where hair grows, on the undistorted mesh (units of 10 cm)
  // The hairline by angle round the head, from the middle of the brow to the nape: over the temple, down before the ear, over it, behind it.
  const LINES = {
    m: curve([[0, 8.0], [.25, 8.02], [.45, 7.98], [.6, 7.74], [.7, 7.5], [.77, 7.25], [.82, 7.0], [.9, 7.22], [1.02, 7.47], [1.16, 7.45], [1.34, 7.05], [1.7, 6.68], [2.2, 6.5], [3.14, 6.45]]),
    f: curve([[0, 8.0], [.3, 7.97], [.5, 7.84], [.64, 7.58], [.73, 7.34], [.81, 7.08], [.9, 7.26], [1.02, 7.46], [1.16, 7.4], [1.34, 7.0], [1.7, 6.62], [2.2, 6.45], [3.14, 6.38]]),
    low: curve([[0, 7.82], [.25, 7.82], [.45, 7.76], [.6, 7.58], [.7, 7.4], [.77, 7.2], [.82, 6.98], [.9, 7.22], [1.02, 7.47], [1.16, 7.45], [1.34, 7.05], [1.7, 6.68], [2.2, 6.5], [3.14, 6.45]]),
    high: curve([[0, 8.14], [.2, 8.16], [.42, 8.16], [.58, 7.86], [.7, 7.56], [.77, 7.34], [.83, 7.1], [.9, 7.25], [1.02, 7.48], [1.16, 7.45], [1.34, 7.05], [1.7, 6.68], [2.2, 6.5], [3.14, 6.45]])
  };
  const line = (v, k) => { const P = PE.data.P, x = Math.abs(P[v * 3]), y = P[v * 3 + 1], z = P[v * 3 + 2]; return y - LINES[k](Math.atan2(x, z + .1)); };
  const isEar = v => { const P = PE.data.P, x = Math.abs(P[v * 3]), y = P[v * 3 + 1], z = P[v * 3 + 2]; return x > .65 && y > 6.86 && y < 7.42 && z < .62 && z > .28; };
  PE.scalp = (v, k = 'm') => PE.data.P[v * 3 + 1] < 6.3 || isEar(v) ? 0 : smooth(-.04, .16, line(v, k));
  // The beard's own field: under the cheekbone and round the mouth, not on the lips.
  const face = v => { const P = PE.data.P; return [Math.abs(P[v * 3]), P[v * 3 + 1], P[v * 3 + 2]]; };
  const cheek = curve([[0, 6.9], [.22, 6.88], [.3, 6.76], [.42, 6.62], [.55, 6.72], [.66, 7.02], [.75, 7.25]]);
  const BEARD = {
    full: ([x, y, z]) => smooth(.0, -.16, y - cheek(x)) * smooth(6.06, 6.2, y + .3 * smooth(.95, .4, z)) * smooth(.02, .14, z + .12 * (y - 6)) * smooth(.74, .68, x), short: p => BEARD.full(p) * smooth(6.16, 6.34, p[1] - .34 * smooth(.95, .3, p[2])),
    goatee: ([x, y, z]) => smooth(6.86, 6.79, y + .5 * Math.max(0, x - .1)) * smooth(5.98, 6.08, y) * smooth(.31, .25, x) * smooth(.8, .95, z) * (y > 6.52 ? Math.max(smooth(6.68, 6.72, y), smooth(.21, .245, x)) : 1), moustache: ([x, y, z]) => smooth(6.68, 6.71, y) * smooth(6.87, 6.82, y) * smooth(.32, .28, x) * smooth(.8, 1, z)
  };

  // ---------------------------------------------------------------- styles
  const PART = .032, top = p => smooth(.035, .085, p[1]), fore = p => smooth(.02, .075, p[2]) * top(p), sg = x => x < 0 ? -1 : 1;
  const down = p => [0, -1, -.35 - .5 * smooth(.04, -.02, p[2]) * smooth(-.03, .02, p[1])];
  const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const S = PE.STYLES = {
    // len: [on top, at the sides, at the nape]; lift: how steeply it leaves the skin; fall: how soon it drops; pile: how thick it lies; clump: how much it gathers into locks
    crew: { line: 'm', len: [.016, .008, .006], lift: .5, fall: 0, pile: .004, clump: .08, flow: p => blend(down(p), [0, .3, 1], top(p)) },
    short: { line: 'm', len: [.042, .018, .014], lift: .4, fall: .08, pile: .011, clump: .28, flow: (p, o) => blend(down(p), [.5 + .5 * o.r, .25, 1 - 1.1 * fore(p)], top(p)) },
    side: { line: 'm', part: 1, len: [.075, .02, .0105], lift: .38, fall: .16, pile: .014, clump: .4, flow: p => blend(down(p), p[0] > PART ? [1, -.4, -.35] : [-1, .45 * fore(p), -.32 + .1 * fore(p)], top(p)) },
    swept: { line: 'm', len: [.072, .022, .016], lift: .5, fall: .03, pile: .016, clump: .4, flow: p => blend(down(p), [-.35, .75 * fore(p), -1], top(p)) },
    messy: { line: 'm', free: 1, len: [.055, .03, .024], lift: .42, fall: .22, pile: .018, clump: .5, flow: (p, o) => blend(blend(down(p), [o.a, .2, .3], .3), [o.a * 1.6, .4, .4 + o.b], top(p)) },
    crop: { line: 'm', len: [.032, .02, .016], lift: .36, fall: .12, pile: .01, clump: .45, flow: (p, o) => blend(down(p), [o.a * .9, 0, 1], top(p)) },
    curly: { line: 'm', free: 1, len: [.085, .05, .04], lift: .6, fall: .06, pile: .02, clump: .6, curl: [.0065, 3.2], flow: (p, o) => [o.a * 1.2 + p[0] * 5, o.b * .8 + .2, o.r * 1.4 + p[2] * 3] },
    long: { line: 'f', part: .3, len: [.44, .36, .3], lift: .4, fall: .55, pile: .012, clump: .4, wave: [.006, 2.2], ear: .014, flow: p => blend([.15 * sg(p[0] - .008), -1, -.35], [sg(p[0] - .008), .1, -.42], top(p)) },
    wavy: { line: 'f', part: 1, len: [.3, .22, .16], lift: .5, fall: .5, pile: .016, clump: .5, wave: [.011, 2.6], ear: .016, flow: p => blend([.2 * sg(p[0] - PART), -1, -.25], [sg(p[0] - PART), .15, -.3], top(p)) },
    lank: { line: 'm', part: .3, len: [.27, .2, .14], lift: .3, fall: .6, pile: .01, clump: .45, wave: [.004, 1.8], ear: .01, flow: p => blend([.12 * sg(p[0] - .008), -1, -.2], [sg(p[0] - .008), .1, -.3], top(p)) },
    slick: { line: 'high', len: [.27, .2, .15], lift: .25, fall: .22, pile: .008, clump: .4, wave: [.003, 1.6], ear: -.004, back: 1, flow: p => blend([0, -.45, -1], [p[0] * 2, .15, -1], top(p)) },
    // full hair swept back off a low hairline, over the ears and down behind the shoulders: nothing hangs on the chest, however he bends
    mane: { line: 'low', lay: .92, len: [.31, .26, .19], lift: .2, fall: .3, pile: .013, clump: .34, wave: [.005, 1.8], ear: .006, back: 1, flow: p => blend([.12 * sg(p[0]), -.75, -.7], [clamp((p[0] - .012) * 9, -.45, .45), .3 * fore(p), -1], Math.max(top(p), smooth(.0, .045, p[2]) * smooth(-.03, .01, p[1]))) },
    ponytail: { line: 'f', len: [.3, .3, .3], lift: .12, fall: 0, pile: .006, clump: .4, tie: [0, .028, -.122], tail: [.25, .017], flow: null },
    bun: { line: 'f', len: [.3, .3, .3], lift: .12, fall: 0, pile: .006, clump: .4, tie: [0, .05, -.118], bun: .034, flow: null }
  };

  // ---------------------------------------------------------------- what the strands rest on: the skull in metres, from its middle
  const MID = [0, .012, -.018];
  function skull(recipe, big) {
    return PE.keep('skull' + (recipe.key || JSON.stringify(recipe)) + big, () => {
      const R = PE.radial(recipe, [1, 1, 1], [1, 1], big), rows = 40, cols = 72, D = new Float32Array((rows + 1) * cols);
      for (let i = 0; i <= rows; i++) for (let j = 0; j < cols; j++) { const e = (i / rows * 1.95 - .38), a = j / cols * 2 * PI, d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; let lo = .03, hi = .22; for (let q = 0; q < 14; q++) { const t = (lo + hi) / 2, x = MID[0] + d[0] * t, y = MID[1] + d[1] * t, z = MID[2] + d[2] * t; if (y >= R.crown || Math.hypot(x, z - R.z) > R.at(y, Math.atan2(x, z - R.z))) hi = t; else lo = t; } D[i * cols + j] = lo; }
      const dome = d => { const e = clamp((Math.asin(clamp(d[1], -1, 1)) + .38) / 1.95, 0, .9999) * rows, a = ((Math.atan2(d[0], d[2]) / (2 * PI) * cols) % cols + cols) % cols, i = e | 0, j = a | 0, u = e - i, v = a - j, g = (p, q) => D[p * cols + q % cols]; return (g(i, j) * (1 - v) + g(i, j + 1) * v) * (1 - u) + (g(i + 1, j) * (1 - v) + g(i + 1, j + 1) * v) * u; };
      // how far a place is out of the head or neck, and which way is out
      return { crown: R.crown, out(p) {
        const q = [p[0] - MID[0], p[1] - MID[1], p[2] - MID[2]];
        if (p[1] > -.02) { const l = Math.hypot(...q), d = [q[0] / l, q[1] / l, q[2] / l]; return [l - dome(d), d]; }
        const y = Math.max(p[1], -.15), z0 = R.z, l = Math.hypot(p[0], p[2] - z0) || 1e-4; return [l - Math.min(y < -.09 ? .078 : 9, Math.max(.05, R.at(y, Math.atan2(p[0], p[2] - z0)))), [p[0] / l, 0, (p[2] - z0) / l]];
      } };
    });
  }
  // Places on the mesh, thrown evenly over the faces that grow hair; field(v) is how thick it grows at a vertex.
  function roots(recipe, big, field, n, R) {
    const D = PE.data, P = PE.shape(recipe), N = PE.whole(P), M = PE.middle(P), F = D.faces.body, C = D.corner, k = .1 * big, tri = [], sum = []; let all = 0; const W = new Map(), w = v => { let q = W.get(v); if (q === undefined) W.set(v, q = D.P[v * 3 + 1] > 5.6 && v < 13380 ? field(v) : 0); return q; };
    for (let i = 0; i < F.length; i += 4) { const q = [0, 1, 2, 3].map(j => C[F[i + j]]), m = Math.max(...q.map(w)); if (m < .02) continue; for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const [a, b, c] = t.map(v => v * 3), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; all += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); tri.push(t); sum.push(all); } }
    const O = []; for (let tries = 0; O.length < n && tries < n * 4 && all > 0; tries++) {
      const r = R() * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < r) lo = m + 1; else hi = m; } let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const t = tri[lo], b = [1 - u - v, u, v], g = t.reduce((s, q, j) => s + w(q) * b[j], 0); if (R() > g) continue;
      const p = [0, 0, 0], m = [0, 0, 0], o = [0, 0, 0]; for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) { p[c] += (P[t[j] * 3 + c] - M[c]) * k * b[j]; m[c] += N[t[j] * 3 + c] * b[j]; o[c] += D.P[t[j] * 3 + c] * b[j]; } O.push({ p, n: unit(m), o, g });
    }
    return O;
  }
  // One strand: from its root, combed, falling, never inside the head, the neck or the shoulders.
  function grow(r, St, K, steps, R) {
    const p = r.p.slice(), o = { r: R(), a: R() * 2 - 1, b: R() * 2 - 1 }, tp = smooth(.03, .08, p[1]), nape = smooth(-.03, -.09, p[2]) * smooth(.03, -.03, p[1]), len = mix(mix(St.len[1], St.len[0], tp), St.len[2], nape) * (St.wave ? .9 + .18 * R() : .72 + .5 * R()) * mix(St.thin || .55, 1, r.g) * (r.l || 1), h = len / steps, L = [p.slice()], U = [r.n], layer = .25 + .75 * R();
    let d = r.n, tie = 0, front = null, side = 1; const ph = R() * 6.28;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, f = St.tie ? [St.tie[0] - p[0], St.tie[1] - p[1], St.tie[2] - p[2]] : St.flow(p, o), w = unit(f), [gap, up] = K.out(p, r), rise = St.lift * (1 - smooth(0, .55, t)), g = St.fall * smooth(.05, .5, t * len / .12);
      // the comb works along the surface, the strand's own spring away from it
      const c = dot(w, up), want = [w[0] - up[0] * c * .8 + up[0] * rise, w[1] - up[1] * c * .8 + up[1] * rise - g * 2.2, w[2] - up[2] * c * .8 + up[2] * rise], q = i === 1 ? St.lay || .55 : .5; d = unit([mix(d[0], want[0], q), mix(d[1], want[1], q), mix(d[2], want[2], q)]);
      let s = h; if (St.tie) { const l = Math.hypot(...f); s = Math.min(l, h); if (l < .012) { tie = 1; } }
      for (let c2 = 0; c2 < 3; c2++) p[c2] += d[c2] * s;
      // the rest: how high this strand lies in the pile, an ear under it, then neck and shoulders
      const [g2, u2] = K.out(p, r), ear = St.ear ? St.ear * gauss(p[1] + .014, .034) * gauss(p[2] - .008, .034) : 0, lie = (St.pile * layer * Math.sin(PI * Math.min(1, .12 + t * .8)) + .0012) * mix(1, 1.25, tp) + ear * (Math.abs(p[0]) > .05 ? 1 : 0);
      if (g2 < lie) for (let c2 = 0; c2 < 3; c2++) p[c2] += u2[c2] * (lie - g2); else if (p[1] > -.1 && !St.jaw) { const e = Math.min(g2 - lie, .05) * (St.free ? .12 : St.back ? .24 : .5); for (let c2 = 0; c2 < 3; c2++) p[c2] -= u2[c2] * e; }
      // Hair that reaches the neck falls before the shoulder or behind it, by where it has come down, and gets there gradually.
      if (p[1] < -.05 && !St.tie && !St.jaw) {
        if (front === null) { front = !St.back && p[2] > -.02; side = sg(p[0]); }
        const y = Math.max(0, -.15 - p[1]), z = front ? .05 + .36 * y + .008 * layer : -.104 - .3 * y - .012 * layer, k = smooth(-.05, front ? -.17 : -.13, p[1]) * Math.min(1, h / .03);
        if (front ? p[2] < z : p[2] > z) p[2] += (z - p[2]) * k; if (front && side * p[0] < .05) p[0] += (side * .05 - p[0]) * k;
      }
      L.push(p.slice()); U.push(u2); if (tie) break;
    }
    return { L, U, len, ph };
  }
  // A lock as a ribbon that lies on the hair under it and ends in a point.
  function ribbon(G, L, U, width, shade, u0, R, part = 1, full = 0, even = 0, root = .62) {   // full: a long lock stays whole nearly to its end, and is drawn in to it by its own width; even: a beard is lit as one rounded mass, not by the lip and the chin under it
    const n = L.length, o = G.pos.length / 3, roll = (R() - .5) * .9; if (n < 2) return;
    for (let i = 0; i < n; i++) {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = U[i], c = dot(u, t), up = unit([u[0] - t[0] * c, u[1] - t[1] * c, u[2] - t[2] * c]), s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], v = i / (n - 1), w = width * (.75 + .25 * Math.min(1, v * 4)) * (full ? 1 - .72 * smooth(.72, 1, v) : 1 - .3 * v * v) / 2, cr = Math.cos(roll * v), sr = Math.sin(roll * v), k = shade * mix(root, 1.06, smooth(0, .45, v));
      for (const e of [-1, 1]) { for (let q = 0; q < 3; q++) G.pos.push(L[i][q] + (s[q] * cr + up[q] * sr) * e * w); let m = unit([up[0] + s[0] * e * .35, up[1] + s[1] * e * .35, up[2] + s[2] * e * .35]); if (even) { const q = unit([L[i][0], .02, L[i][2] - MID[2]]); m = unit([mix(m[0], q[0], even), mix(m[1], q[1], even), mix(m[2], q[2], even)]); } G.nor.push(...m); G.uv.push(u0 + (e + 1) / 16 * part, .015 + (full ? .6 : .97) * v); G.col.push(k, k, k); }
    }
    for (let i = 0; i < n - 1; i++) { const a = o + i * 2; G.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const HAIR = 1 / .52, start = () => ({ pos: [], nor: [], uv: [], col: [], idx: [] });
  function done(G, scale, wide) {
    const p = new Float32Array(G.pos), m = new Float32Array(G.nor), k = [1 / scale[0] / wide[0], 1 / scale[1], 1 / scale[2] / wide[1]]; for (let i = 0; i < p.length; i += 3) { let l = 0; for (let c = 0; c < 3; c++) { p[i + c] *= k[c]; m[i + c] /= k[c]; l += m[i + c] ** 2; } l = Math.sqrt(l) || 1; for (let c = 0; c < 3; c++) m[i + c] /= l; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(m, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(G.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(G.col.map(v => v * HAIR), 3)); g.setIndex(p.length / 3 > 65535 ? new T.Uint32BufferAttribute(G.idx, 1) : new T.Uint16BufferAttribute(G.idx, 1)); return g;
  }
  // Strands of one field: a few hundred guides are grown, the rest follow the nearest one and gather towards it.
  function strands(G, L, St, K, { steps, width, R, shade = 1, part = 1, grey = 0, fine = false, thin = false, points = 0, even = 0 }) {   // points: how many a ribbon is drawn with, when fewer than it was grown in
    const n = Math.max(12, Math.min(L.length, St.guides || 260)), lead = L.slice(0, n).map(r => ({ r, s: grow(r, St, K, steps, R), c: .84 + .3 * R() }));
    L.forEach((r, i) => {
      let best = lead[0], d = 9; if (i < n) best = lead[i]; else for (const q of lead) { const a = r.p, b = q.r.p; let e = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (St.part && (a[0] - PART * (St.part === 1)) * (b[0] - PART * (St.part === 1)) < 0 && a[1] > .03) e += .01; if (e < d) { d = e; best = q; } }
      const s = best.s, m = s.L.length, few = !St.wave && !St.curl && s.len < .024 ? Math.min(m, 3) : points ? Math.min(m, points) : m, off = [r.p[0] - best.r.p[0], r.p[1] - best.r.p[1], r.p[2] - best.r.p[2]], P = [], U = [], own = R(), j = [R() - .5, R() - .5, R() - .5], cut = i < n ? 1 : St.wave ? .9 + .1 * R() : .72 + .28 * R(), wob = St.wave ? .0016 + s.len * .012 : .0016 + s.len * .03;
      for (let k = 0; k < few; k++) {
        const t = k / (few - 1), a = t * cut * (m - 1), i0 = Math.min(m - 2, a | 0), f = a - i0, keep = 1 - St.clump * smooth(0, .8, t), u = s.U[Math.min(m - 1, Math.round(a))], p = [0, 1, 2].map(c => mix(s.L[i0][c], s.L[i0 + 1][c], f) + off[c] * keep + j[c] * wob * 2 * t);
        const w = St.wave || St.curl; if (w) { const phase = St.curl ? s.ph + a / (m - 1) * w[1] * 6.28 + own * .8 : t * s.len / .1 * w[1] * 1.6 + s.ph * .6 + own * .4, amp = w[0] * smooth(.05, .4, t), sx = Math.sin(phase), cx = Math.cos(phase), side = unit([u[2], 0, -u[0]]); for (let c = 0; c < 3; c++) p[c] += (side[c] * sx + (St.curl ? (c === 1 ? 1 : 0) * cx : u[c] * cx * .5)) * amp; }
        const [g, q] = K.out(p, r); if (g < .0008) for (let c = 0; c < 3; c++) p[c] += q[c] * (.0008 - g); P.push(p); U.push(u);
      }
      const deep = .74 + .26 * smooth(-.05, .02, r.p[1]); ribbon(G, P, U, width * (.7 + .6 * R()) * (thin ? mix(.3, 1, smooth(.012, .05, s.len)) : 1) * (fine ? mix(.3, 1, smooth(.08, .45, r.g)) : 1), best.c * shade * deep * (grey ? 1 + grey * smooth(.06, .066, Math.abs(r.p[0])) * smooth(.035, .015, r.p[1]) * (R() < .75 ? 1 : .2) : 1) * (.86 + .28 * R()), (1 + (R() * 7 | 0)) / 8 + (1 - part) / 16, R, part, !!St.wave || St.whole, even, St.lay ? .8 : .62);
    });
  }
  // The close cap under the strands: the faces of the skin that grow hair, lifted off it.
  // Near, its edge is cut along the hairline, through the faces it crosses. ragged: how many pieces a side those faces are cut into, for an edge that wanders and is broken up by single hairs as a real one is.
  function under(G, recipe, big, field, { lod, mid, from, lift, shade, some = false, ragged = 0, seed = 0 }) {
    const D = PE.data, P = PE.shape(recipe), N = PE.whole(P), M = PE.middle(P), light = lod > 0 || mid > 1, F = light ? D.level[lod > 1 ? 700 : 2200] : D.faces.body, w = light ? 3 : 4, C = D.corner, id = new Map(), k = .1 * big;
    const at = v => { let i = id.get(v); if (i === undefined) { id.set(v, i = G.pos.length / 3); const h = .0006 + lift * smooth(.3, 1, field(v)); for (let c = 0; c < 3; c++) G.pos.push((P[v * 3 + c] - M[c]) * k + N[v * 3 + c] * h); G.nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); if (some && light) G.uv.push(.0625, .5); else G.uv.push(.0625 + .055 * Math.sin((P[v * 3] + P[v * 3 + 2] * .7) * 5), .5 + .4 * Math.sin(P[v * 3 + 1] * 3)); G.col.push(shade, shade, shade); } return i; };
    if (!light && !some) {
      const RAG = .3, wander = p => { const s = p[0] + .7 * p[2] + seed * 1.7, t = p[1]; return RAG * (.3 * Math.sin(8 * s + 1) + .22 * Math.sin(21 * s + 4 * t + 2) + .24 * Math.sin(58 * s + 11 * t) + .24 * Math.sin(127 * s - 37 * t)); };
      const torn = (q, f) => {   // a face on the edge, in small pieces: its places, lift and field are those of its corners, mixed
        const h = f.map(v => .0006 + lift * smooth(.3, 1, v)), at4 = (g, s, t) => mix(mix(g(0), g(1), s), mix(g(3), g(2), s), t), R0 = [], n = ragged;
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const s = i / n, t = j / n, p = [0, 1, 2].map(c => at4(k => P[q[k] * 3 + c], s, t)); R0.push({ p, m: unit([0, 1, 2].map(c => at4(k => N[q[k] * 3 + c], s, t))), h: at4(k => h[k], s, t), f: at4(k => f[k], s, t) + wander(p) - from }); }
        const put = (a, b, t) => { const p = b ? [0, 1, 2].map(c => mix(a.p[c], b.p[c], t)) : a.p, m = b ? unit([0, 1, 2].map(c => mix(a.m[c], b.m[c], t))) : a.m, l = b ? .0004 : a.h, i = G.pos.length / 3; for (let c = 0; c < 3; c++) G.pos.push((p[c] - M[c]) * k + m[c] * l); G.nor.push(...m); G.uv.push(.0625 + .055 * Math.sin((p[0] + p[2] * .7) * 5), .5 + .4 * Math.sin(p[1] * 3)); G.col.push(shade, shade, shade); return i; };
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i].map(o => R0[o]), L = []; for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4]; if (a.f > 0) L.push(put(a)); if (a.f > 0 !== b.f > 0) L.push(put(a, b, a.f / (a.f - b.f))); } for (let e = 2; e < L.length; e++) G.idx.push(L[0], L[e - 1], L[e]); }
      };
      const W = new Map(), val = v => { let f = W.get(v); if (f === undefined) W.set(v, f = v < 13380 ? field(v) : -9); return f; }, cut = new Map();
      const cross = (a, b) => { if (a > b) [a, b] = [b, a]; const key = a * 1e5 + b; let i = cut.get(key); if (i !== undefined) return i; const t = clamp((from - val(a)) / (val(b) - val(a)), 0, 1), m = unit([0, 1, 2].map(c => mix(N[a * 3 + c], N[b * 3 + c], t))); cut.set(key, i = G.pos.length / 3); const p = [0, 1, 2].map(c => mix(P[a * 3 + c], P[b * 3 + c], t)); for (let c = 0; c < 3; c++) G.pos.push((p[c] - M[c]) * k + m[c] * .0005); G.nor.push(...m); G.uv.push(.0625 + .055 * Math.sin((p[0] + p[2] * .7) * 5), .5 + .4 * Math.sin(p[1] * 3)); G.col.push(shade, shade, shade); return i; };
      for (let i = 0; i < F.length; i += 4) { const q = [0, 1, 2, 3].map(j => C[F[i + j]]), f = q.map(val); if (Math.min(...f) < -1 || Math.max(...f) <= from - (ragged ? RAG : 0)) continue; if (ragged && Math.min(...f) < from + RAG) { torn(q, f); continue; } const L = []; for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; if (f[j] > from) L.push(at(q[j])); if (f[j] > from !== f[n] > from) L.push(cross(q[j], q[n])); } for (let j = 2; j < L.length; j++) G.idx.push(L[0], L[j - 1], L[j]); }
      return;
    }
    for (let i = 0; i < F.length; i += w) { const q = []; let sum = 0, ok = true; for (let j = 0; j < w; j++) { const v = C[F[i + j]], f = v < 13380 ? field(v) : -9; sum += f; if (f < (some ? 0 : from)) ok = false; q.push(v); } if (!ok || sum / w < from) continue; const a = q.map(at); G.idx.push(a[0], a[1], a[2]); if (w === 4) G.idx.push(a[0], a[2], a[3]); }
  }
  const nameOf = o => [o.recipe.key || JSON.stringify(o.recipe), o.style, o.lod, o.scale.map(v => v.toFixed(4)), o.wide, o.big, o.seed].join('|');
  // Hair that lies on the head, with nothing hanging clear of it: any beard but a full one, and every style under 10 cm.
  PE.hugs = style => S[style] ? Math.max(...S[style].len) < .1 && !S[style].tail && !S[style].bun : style !== 'full';
  PE.hair = o => {
    const { recipe, style, lod = 0, scale = [1, 1, 1], wide = [1, 1], big = 1, seed = 0, hat = 0, brim = 0, grey = 0, mid = false } = o, St = S[style]; if (!St) return null;
    return PE.keep('hair' + nameOf({ recipe, style, lod, scale, wide, big, seed }) + hat + 'g' + grey + 'b' + brim + (mid ? 'm' + +mid : ''), () => {
      const R = rng(977 + seed * 31 + style.length * 7), K = skull(recipe, big), short = Math.max(...St.len) < .04, long = Math.max(...St.len) > .12, G = start(), P0 = PE.data.P, field = brim ? v => PE.scalp(v, St.line) * smooth(brim, brim - .1, P0[v * 3 + 1]) : hat < 0 ? v => PE.scalp(v, St.line) * smooth(-hat - .06, -hat + .08, P0[v * 3 + 1]) : hat ? v => PE.scalp(v, St.line) * smooth(hat, hat - .12, P0[v * 3 + 1] + .5 * P0[v * 3 + 2]) : v => PE.scalp(v, St.line);
      const n = lod < 0 ? (long ? 3800 : short ? big > 1.02 ? 6000 : 9500 : 7500) : lod < 1 ? (long ? 800 : short ? 2600 : 3200) * (mid > 1 ? .24 : mid ? .38 : 1) | 0 : lod < 2 ? (long ? 72 : 84) : 32, steps = mid && lod === 0 && !long ? (short ? 1 : 2) : lod < 0 ? (long ? 9 : short ? 2 : 4) : lod < 1 ? (long ? 8 : short ? 1 : 3) : long ? 8 : 1, points = !long ? 0 : lod === 0 ? (mid ? 6 : 0) : lod === 1 ? 5 : lod > 1 ? 4 : 0, width = [.0054, .0118, .032, .055][lod + 1] * (short ? big > 1.02 ? .5 : lod === 0 ? .27 : .36 : long ? (lod === 1 ? 1.55 : 1.1) : lod === 0 ? .6 : lod === 1 ? 1.25 : 1) * (mid && lod === 0 ? mid > 1 ? 2.4 : 1.8 : 1);
      // under the strands, a close cap: no skin shows between them
      under(G, recipe, big, field, { lod, mid, from: lod > 0 ? .3 : short ? .42 : .55, lift: lod > 0 ? Math.min(.012, .003 + St.pile * .6) : Math.min(.006, .0012 + St.pile * .28), shade: lod > 0 ? .86 : .5, ragged: short && lod < 1 && !mid ? (lod < 0 ? 6 : 4) : 0, seed });
      strands(G, roots(recipe, big, short && lod < 1 ? v => smooth(.04, .5, field(v)) : field, n, R), St, K, { steps, points, width, R, grey, fine: short && lod < 1, thin: !short && !long && lod < 1 });   // grey: how light the temples are; fine: single hairs where short hair runs out
      if (St.tail || St.bun) {
        const A = St.tie, m = lod < 0 ? 500 : lod < 1 ? 160 : 36, q = lod > 0 ? 4 : 9;
        for (let i = 0; i < m; i++) {
          const L = [], U = [], a = R() * 6.28, r = Math.sqrt(R());
          if (St.tail) { const [len, fat] = St.tail, l = len * (.75 + .35 * R()), swing = (R() - .5) * .02; for (let k = 0; k <= q; k++) { const t = k / q, w = fat * (.35 + .9 * Math.sin(PI * Math.min(1, .1 + t * .75))), x = Math.cos(a) * r * w + swing * t, z = Math.sin(a) * r * w; L.push([A[0] + x, A[1] + .018 * Math.sin(PI * Math.min(1, t * 2.4)) - l * t * t * .35 - l * .65 * t, A[2] - .03 * Math.sin(PI * Math.min(.5, t * 1.4)) + z * .8 - .01 * t]); U.push(unit([Math.cos(a), .1, Math.sin(a) - .3])); } ribbon(G, L, U, width * 1.2, .8 + .3 * R(), (1 + (R() * 7 | 0)) / 8, R); }
          else { const b = St.bun, tilt = (R() - .5) * 1.1, lay = .72 + .3 * Math.sqrt(R()), ph = R() * 6.28; for (let k = 0; k <= q; k++) { const u = ph + k / q * 2.6, c = Math.cos(tilt), x = Math.cos(u) * b * lay * c, y = Math.sin(u) * b * lay * c, z = -Math.sin(tilt) * b * lay * .8; L.push([A[0] + x, A[1] + y, A[2] - .02 + z]); U.push(unit([x, y, z])); } ribbon(G, L, U, width * 1.3, .74 + .34 * R(), (1 + (R() * 7 | 0)) / 8, R); }
        }
      }
      return done(G, scale, wide);
    });
  };
  const B = { short: { len: [.007, .007, .007], lift: .3, fall: .1, pile: .002, clump: .06 }, goatee: { len: [.0085, .0085, .0085], lift: .28, fall: .2, pile: .0025, clump: .08 }, moustache: { len: [.009, .009, .009], lift: .25, fall: .1, pile: .003, clump: .12 }, full: { whole: 1, thin: .3, len: [.019, .019, .019], lift: .16, fall: .4, pile: .005, clump: .3 } };
  PE.beardField = (v, style) => { const f = BEARD[style]; return !f || PE.lips()[v] > (style === 'full' ? .3 : .12) ? 0 : f(face(v)); };
  PE.beard = o => {
    const { recipe, style, lod = 0, scale = [1, 1, 1], wide = [1, 1], big = 1, seed = 0, mid = false } = o, s0 = B[style]; if (!s0) return null;
    return PE.keep('beard' + nameOf({ recipe, style, lod, scale, wide, big, seed }) + (mid ? 'm' + +mid : ''), () => {
      const R = rng(311 + seed * 17), K = skull(recipe, big), G = start(), part = style === 'goatee' || style === 'moustache' ? .4 : 1, n = (lod < 0 ? (style === 'full' ? 9000 : 17000) : lod < 1 ? (mid > 1 ? 900 : mid ? 1600 : 3600) : lod < 2 ? 260 : 80) * part | 0, steps = style === 'full' ? (lod < 0 ? 3 : lod < 1 ? 2 : 1) : 1;
      // hair of the lip goes to the corners of the mouth, that of the cheeks down, that of the chin down and forward
      const St = { ...s0, ...(style === 'full' && lod > 0 ? { pile: .012, len: [.026, .026, .026] } : {}), jaw: 1, guides: 400, flow: p => { const lip = smooth(-.066, -.06, p[1]) * smooth(.032, .02, Math.abs(p[0])); return blend([p[0] * 2.5, -1, .12 + .35 * smooth(.03, .0, Math.abs(p[0]))], style === 'full' ? [clamp(p[0] * 22, -.6, .6), -1, .05] : [sg(p[0]) * .9, -.75, .15], lip); } };
      const L = roots(recipe, big, v => { const f = PE.beardField(v, style); return style === 'full' ? smooth(.12, .5, f) * f : f; }, n, R); for (const r of L) if (r.o[1] > 6.66 && r.o[0] < .4 && r.o[0] > -.4) r.g *= style === 'full' ? .1 : .3;
      if (style === 'full' || style === 'short') for (const r of L) r.l = mix(1, .42, smooth(6.5, 6.58, r.o[1]) * smooth(.42, .3, Math.abs(r.o[0])));   // round the mouth it is kept short, clear of the lips
     
      // Under it a close layer, so that no skin shows between the tufts, near or far.
      if (style === 'full') under(G, recipe, big, v => PE.beardField(v, style), { lod, mid, from: lod > 0 ? .3 : .45, some: true, lift: lod > 0 ? .009 : .0025, shade: lod > 0 ? .84 : .62 });
      strands(G, L, St, { out: (p, r) => r && (r.o[1] > 6.58 || style !== 'full' && r.n[1] < -.25) ? [dot([p[0] - r.p[0], p[1] - r.p[1], p[2] - r.p[2]], r.n), r.n] : K.out(p) }, { steps, width: [style === 'full' ? .0017 : .0009, style === 'full' ? .0036 : .0021, .014, .026][lod + 1] * (mid && lod === 0 ? mid > 1 ? 2 : 1.5 : 1), R, part: lod < 1 ? .4 : 1, fine: lod < 1, even: .6 }); return done(G, scale, wide);
    });
  };
})();
