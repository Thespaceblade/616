// 616 | The Avengers' quinjet, as it stands on the deck of the compound (districts/compound.js).
//
//   COMPOUND.jet(k, { x, y, z, ry, seed })   nose to +z before turning, wheels on y; drawn into the compound's pile
//
// Seen in the stills of Avengers: Age of Ultron and Ant-Man: a humped body with a glazed nose, broad wings that droop at the tips with a lift fan in
// each, two tail fins leaning outwards, dark metal with worn white and red stripes. There is no published size: 22 m long and 19 m across here, taken
// from the hall's end (35 m) beside it, so within some metres (judged). Judged too: gear, nozzles, panel lines, the underside.
// The set of Age of Ultron's event (scenes/ultron.js) has a rougher one of its own, flying; this one is made to be stood next to.
(() => {
  'use strict';
  const T = THREE, C = window.COMPOUND, { lerp, clamp, sm } = PILE, { PI, sin, cos, hypot, abs, sign, pow, max, min } = Math, TAU = PI * 2;
  // a skin over rows of points: the corners' normals are those of the faces round them
  function skin(P, rows, face, { round = false, crease = null } = {}) {
    const n = rows.length, m = rows[0].length, F = [], N = rows.map(r => r.map(() => [0, 0, 0])), M = round ? m : m - 1;
    for (let i = 1; i < n; i++) for (let j = 0; j < M; j++) { const q = [[i - 1, j], [i - 1, (j + 1) % m], [i, (j + 1) % m], [i, j]], [a, b, c, d] = q.map(([s, t]) => rows[s][t]), u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; F.push([q, w, i, j]); for (const [s, t] of q) for (let e = 0; e < 3; e++) N[s][t][e] += w[e]; }
    for (const [q, w, i, j] of F) { const f = face(i, j); if (!f) continue; const [mat, tint] = Array.isArray(f) ? f : [f, 1], P4 = q.map(([s, t]) => rows[s][t]); P.quad(mat, P4, tint, P4.map(p => [p[0] + p[1], p[2]]), crease?.(i, j) ? null : q.map(([s, t]) => { const v = N[s][t], l = hypot(...v) || 1; return v.map(e => e / l); })); }
  }
  // the body, section by section: [z, half width, middle, half height]
  const BODY = [[11.2, .1, 1.62, .06], [10.9, .62, 1.66, .3], [10.2, 1.1, 1.78, .62], [9.2, 1.52, 2.0, 1.0], [8, 1.86, 2.28, 1.36], [6.6, 2.1, 2.54, 1.66], [5, 2.3, 2.72, 1.86], [3, 2.45, 2.82, 1.9], [1, 2.55, 2.8, 1.78], [-1.2, 2.55, 2.74, 1.58], [-3.4, 2.4, 2.68, 1.32], [-5.4, 2.1, 2.62, 1.05], [-7.2, 1.7, 2.58, .8], [-8.8, 1.2, 2.56, .5]];
  // the wing, from the body outwards: [x, front, back, height, thickness]
  const WING = [[1.5, 5.4, -7, 2.7, 1.5], [2.7, 4.6, -7.2, 2.62, 1.05], [4, 2.9, -7.3, 2.6, .8], [5.6, .8, -7.2, 2.5, .62], [7, -.9, -6.9, 2.18, .44], [8.2, -2.4, -6.5, 1.72, .3], [9.1, -3.6, -6.2, 1.24, .18], [9.6, -4.6, -6.0, .9, .06]];
  C.jet = function (k, { x = 0, y = 0, z = 0, ry = 0, seed = 0 }) {
    if (!k.mats.jet) { k.mats.jet = K.mat({ color: '#5d6266', vertexColors: true, side: T.DoubleSide, roughness: .42, metalness: .72, envMapIntensity: 1.1 }); k.mats.cock = K.mat({ color: '#10161b', vertexColors: true, side: T.DoubleSide, roughness: .08, metalness: .5, envMapIntensity: 1.3 }); }
    const P = k.pile, Q = k.near, h = C.hash, S = 22;
    C.piece(k, 'jet ' + seed, null, () => C.place(k, { x, y, z, ry }, () => {
      const rows = BODY.map(([z, w, c, a]) => Array.from({ length: S }, (_, j) => { const t = j / S * TAU + PI / S, s = sin(t), q = cos(t), e = s < 0 ? .62 : .82; return [sign(q) * pow(abs(q), .8) * w, c + sign(s) * pow(abs(s), e) * a * (s < 0 ? .86 : 1), z]; }));
      skin(P, rows, (i, j) => {
        const t = (j + 1) / S, up = t > .06 && t < .44, z = BODY[i][0], g = up && i >= 3 && i <= 5, v = .72 + .22 * h(i * 3 + (j >> 1), seed + 5); if (g) return ['cock', 1];
        if (up && i === 7) return ['white', .62]; if (up && i === 9 && (j < 4 || j > 6)) return ['red', .72]; if (t > .5) return ['jet', v * .7]; return ['jet', v];
      }, { round: true });
      for (const [i, w] of [[2, .045], [3, .05], [4, .05], [5, .06]]) for (let j = 1; j < S / 2 - 1; j++) P.rod('jet', rows[i][j], rows[i][j + 1], w, .8, 5); for (const j of [3, 5, 7]) for (let i = 3; i <= 5; i++) P.rod('jet', rows[i - 1][j], rows[i][j], .05, .8, 5);
      for (const s of [-1, 1]) {
        // wings: a closed section at each station, round in front and thin behind
        const n = 9, W = WING.map(([x, f, b, c, t]) => Array.from({ length: 2 * n }, (_, j) => { const top = j < n, u = top ? j / (n - 1) : (2 * n - 1 - j) / (n - 1), th = t * .5 * sin(PI * pow(u * .97 + .015, .55)); return [s * x, c + (top ? th : -th * .7), lerp(f, b, u)]; }));
        skin(P, W, (i, j) => { if (j === n - 1) return ['jet', .5]; const a = .66 + .26 * h(i * 7 + (j >> 1), seed + 2); if (j > n - 1) return ['jet', a * .75]; if (i === 4 && j < 3) return ['white', .6]; if (i === 5 && j > 3) return ['red', .66]; return ['jet', a]; }, { round: true });
        // the lift fan: a lip, blades, dark below
        const fx = s * 4.9, fz = -2.9, fy = 2.86; P.at(fx, fy, fz, 0, () => { P.arc('metal', 1.72, 1.96, 0, TAU, -.35, .16, { ends: false, step: .22, tint: .7 }); P.arc('black', 0, 1.74, 0, TAU, -.2, -.02, { ends: false, inner: false, step: .3 }); P.arc('metal', 0, .36, 0, TAU, -.1, .16, { ends: false, inner: false, step: .5, tint: .8 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = a + .24; P.quad('metal', [[cos(a) * .3, .1, sin(a) * .3], [cos(a) * 1.7, .1, sin(a) * 1.7], [cos(b) * 1.7, .0, sin(b) * 1.7], [cos(b) * .3, .0, sin(b) * .3]], .55); } }, 0, -s * .06);
        // the tail: a fin leaning out, its rudder paler, a light at the tip
        const base = 1.75, lean = .72, fin = (u, w) => [s * (base + w * lean), 2.95 + w * .8, u], ring = (d) => [[-4.6, 0], [-8.2, 3.7], [-10.6, 4.1], [-9.8, 0]].map(([u, w]) => { const p = fin(u, w); return [p[0] + s * d * .75, p[1] - d * .6, p[2]]; }), A = ring(.14), B = ring(-.14); P.quad('jet', A, .85); P.quad('jet', B, .72); for (let i = 0; i < 4; i++) P.quad('jet', [A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]], .6);
        { const L = [[-7.4, 1.2], [-8.7, 3.4], [-10.1, 3.6], [-9.7, 1.2]]; for (const d of [.16, -.16]) P.quad(d > 0 ? 'white' : 'metal', L.map(([u, w]) => { const p = fin(u, w); return [p[0] + s * d * .75, p[1] - d * .6, p[2]]; }), .55); }
        // nozzles behind, vents, gear with its door, a landing light
        P.rod('jet', [s * 2.5, 2.5, -4.8], [s * 2.5, 2.5, -8.2], .72, .7, 14); P.rod('metal', [s * 2.5, 2.5, -8.1], [s * 2.5, 2.5, -9], .62, .8, 14); P.rod('black', [s * 2.5, 2.5, -9.02], [s * 2.5, 2.5, -9.04], .52, 1, 14); P.at(s * 2.5, 2.5, -9.06, 0, () => P.arc('black', 0, .56, 0, TAU, -.01, .01, { ends: false, inner: false, step: .5 }), PI / 2);
        P.rod('metal', [s * 2.6, 2.2, -2.9], [s * 3, .5, -3.1], .11); P.rod('metal', [s * 2.6, 1.9, -1.9], [s * 2.95, .8, -3], .06); for (const e of [-.2, .2]) P.rod('black', [s * 3 + e - .12, .42, -3.1], [s * 3 + e + .12, .42, -3.1], .42, 1.6, 12); P.box('jet', s * 3.5, .9, -3, .06, 1.1, 1.5, .6);
        for (let i = 0; i < 4; i++) P.box('dark', s * 1.2, 4.05 - i * .16, -1.6 - i * .75, .8, .1, .42); Q.box('lamp', s * 1.02, 1.5, 9.35, .26, .14, .12); Q.box(s < 0 ? 'beacon' : 'lamp', s * 9.5, .86, -5.3, .12, .08, .3);
      }
      P.rod('metal', [0, 1.6, 7.4], [0, .4, 7.8], .1); for (const e of [-.18, .18]) P.rod('black', [e - .1, .34, 7.8], [e + .1, .34, 7.8], .34, 1.6, 12); P.box('jet', 0, 4.42, -1.4, .5, .3, 3.4, .7); P.box('dark', 0, 2.0, -8.7, 1.6, 1.1, .3);
      // chocks, and a cable to the ground unit
      for (const s of [-3, 3]) for (const e of [-.62, .5]) P.box('yellow', s, 0, -3.1 + e, .7, .14, .16);
    }));
  };
})();
