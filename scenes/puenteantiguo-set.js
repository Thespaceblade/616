// 616 — what only Puente Antiguo has (Thor, 2011): the round showroom of Smith Motors where Jane Foster works, the filling station's canopy,
// the column of letters over the liquor store, the traffic light over the crossing, the painted mountains on the wall, the trailer.
// Used by scenes/puenteantiguo.js. Each is a prop with a place, drawn into the town's own pile of triangles (scenes/puenteantiguo-build.js):
//
//   lab         { windows 0..1 broken glass, text }          Smith Motors: glass drum, round canopy, letters on a pole, a star on top. Front +z
//   station     { text, w, d, h, fall 0..1 }                 a filling station's canopy and pumps; fall lets the front (+z) edge down to the ground
//   letters     { text, h, y, size, cols, back }             one letter to a box, one under another, on a pole
//   signal      { from: [x, z], to: [x, z], h, green }       a traffic light on a wire across the street, over its own x, z
//   mountains   { w, h, text }                               a painted hoarding on a wall, front +z, its foot at y
//   post        { text: [lines], w, h, y, col, bg, legs }    a sign on posts, front +z; legs: how many
//   trailer     { }                                          a polished aluminium caravan, its door toward +x
//   baretree    { h }                                        a street tree without leaves
//   planter     { r, a }                                     a low curved wall with dry shrubs in it
//   pit         { r }                                        a hole blown in the road, broken asphalt round it
//   rubble      { w, d, n, col }                             a strip of broken building
//   ladder      { len, lean }                                a ladder lying against something
window.PUENTE = window.PUENTE || {};
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, C = c => new T.Color(c), { rng } = K, { noise, clamp, lerp, seedOf } = PUENTE;
  const MINT = '#8fa893', CREAM = '#ddd5c0', PALE = '#cfc6b0';

  PUENTE.set = (B, P, ground) => {
    const mul = B.mul, around = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];   // a = 0 faces +z
    // a ring of quads: from [r, y] to [r, y], a0..a1; out: the normal's tilt is worked out by the pile
    const ring = (k, c, p, q, n, a0 = 0, a1 = PI * 2, t = 2.4) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), A = around(p[0], a), D = around(p[0], b), E = around(q[0], b), F = around(q[0], a), l = Math.hypot(q[0] - p[0], q[1] - p[1]) / t, w = a * p[0] / t, w2 = b * p[0] / t, pts = [[A[0], p[1], A[1]], [D[0], p[1], D[1]], [E[0], q[1], E[1]], [F[0], q[1], F[1]]], uv = [[w, 0], [w2, 0], [w2, l], [w, l]]; if (q[0] < .01) { pts.pop(); uv.pop(); } P.poly(k, pts, uv, typeof c === 'function' ? c(a) : c); } };

    const SET = {
      lab(e, y) {
        const o = { windows: 0, text: 'SMITH', ...e.options }, R = rng(seedOf(e.id)), mint = C(MINT), cream = C(CREAM), r = 8.6, eaves = 3.45, roof = 12.4, N = 20, open = 2.35;   // open: how far round the glass goes, each way
        P.at(e.x, y, e.z, e.ry || 0);
        // the floor, a step up, and the glass
        ring('concrete', C('#b9b2a4'), [r + 1.5, .1], [0, .1], 28, 0, PI * 2, 2.3); ring('stucco', C('#a79f90'), [r + 1.5, -.1], [r + 1.5, .1], 28);
        for (let i = 0; i < N; i++) {
          const a0 = lerp(-open, open, i / N), a1 = lerp(-open, open, (i + 1) / N), p = around(r, a0), q = around(r, a1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], am = (a0 + a1) / 2, w = Math.hypot(p[0] - q[0], p[1] - q[1]), door = i === N / 2 - 1 || i === N / 2;
          P.at(m[0], 0, m[1], am);
          if (!door) { P.box('paint', mint, 0, .25, 0, w, .32, .22); P.box('steel', C('#c9cdc8'), 0, 2.55, .02, w, .06, .07); }
          P.box('steel', C('#c9cdc8'), -w / 2, 1.75, .03, .08, 3.4, .09); if (!door) P.box('steel', C('#c9cdc8'), 0, 1.45, .03, .05, 2.2, .06);
          const gone = R() < o.windows, lo = door ? .14 : .41; if (!gone) { P.poly('glass', [[-w / 2, lo, 0], [w / 2, lo, 0], [w / 2, eaves, 0], [-w / 2, eaves, 0]], null, C('#fff'), [0, 0, 1]); } else for (let k = 0; k < 26; k++) { const u = (R() - .5) * w, z = .1 + R() ** 2 * 2.4, s = .03 + R() * .1; P.poly('shard', [[u, .13, z], [u + s, .13, z + s * .4], [u + s * .3, .13, z - s]].reverse(), null, C('#a9c4c2'), [0, 1, 0]); }
          if (door) { P.box('steel', C('#c9cdc8'), 0, 2.35, .03, w, .09, .1); P.box('steel', C('#8c918c'), i === N / 2 ? -w / 2 + .14 : w / 2 - .14, 1.1, .1, .04, .7, .04); }
          P.pop();
          if (i % 2 === 0 && !door) { const f = around(r + .12, a0); P.at(f[0], 0, f[1], a0); P.box('paint', mul(mint, .82), 0, eaves / 2, .1, .2, eaves, .5, [-.09, 0, 0]); P.pop(); }
        }
        // back rooms: an open hall runs through to a wide door at the rear, so that the desert shows through the building
        const wall = (x0, z0, x1, z1, h, c, y0 = 0) => { const L = Math.hypot(x1 - x0, z1 - z0); P.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)); P.box('stucco', c, 0, y0 + (h - y0) / 2, 0, L, h - y0, .28); P.pop(); }, c1 = C(PALE);
        for (const s of [-1, 1]) wall(s * 6.6, -5.4, s * 6.6, -17, 4.4, c1); wall(-6.6, -17, -3.6, -17, 4.4, c1); wall(3.6, -17, 6.6, -17, 4.4, c1); wall(-3.6, -17, 3.6, -17, 4.4, c1, 3.1);
        P.poly('roof', [[-6.7, 4.4, -4], [6.7, 4.4, -4], [6.7, 4.4, -17.1], [-6.7, 4.4, -17.1]], [[0, 0], [2.2, 0], [2.2, 2.2], [0, 2.2]], C('#b3a894'), [0, 1, 0]); P.poly('inner', [[-6.6, 3.4, -17], [6.6, 3.4, -17], [6.6, 3.4, -3], [-6.6, 3.4, -3]], null, mul(C('#b5ae9a'), 2), [0, -1, 0]); P.poly('concrete', [[-6.6, .11, 0], [6.6, .11, 0], [6.6, .11, -17], [-6.6, .11, -17]], [[0, 0], [5, 0], [5, 7], [0, 7]], C('#a39c8e'), [0, 1, 0]);
        // what stands in it: desks, lamps like spokes under the ceiling
        for (const [x, z, w, d, h, c] of [[-4.6, -3, 2.2, .9, .78, '#6e6a60'], [3.8, -2.4, 1.8, .9, .78, '#7a7264'], [5.4, -8, .8, 4, 1.9, '#5c5a54'], [-5.4, -9, .8, 5, 1.2, '#75705f'], [-3.4, 3.6, .8, .8, .8, '#c9a13c'], [2.8, -11, 2.4, 1, .8, '#6a6458']]) P.box('wood', C(c), x, .12 + h / 2, z, w, h, d);
        for (const [x, z] of [[-4.6, -3], [-4, -3.1], [3.8, -2.4], [2.8, -11]]) P.box('paint', C('#23272a'), x, 1.15, z, .5, .4, .08);
        for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, p = around(1, a), q = around(r - .6, a); P.rod('paint', C('#eef2ea'), [p[0], eaves - .1, p[1]], [q[0], eaves - .1, q[1]], .035, 4); }
        // the canopy: a wide disc with a leaning mint edge, a second drum on it, the ring the letters stand in
        ring('stucco', mul(C('#c9c8b6'), 2.4), [0.02, eaves], [roof - .35, eaves + .06], 40); for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * PI * 2, p = around(r, a), q = around(roof - .4, a); P.rod('paint', mul(mint, .8), [p[0], eaves - .04, p[1]], [q[0], eaves + .03, q[1]], .07, 4); }
        ring('paint', mint, [roof - .35, eaves + .06], [roof, eaves + .42], 48); ring('paint', mul(mint, 1.12), [roof, eaves + .42], [roof - .1, eaves + .58], 48); ring('roof', C('#cfc7b4'), [roof - .1, eaves + .58], [9.1, eaves + .74], 40, 0, PI * 2, 6);
        ring('stucco', cream, [9.1, eaves + .7], [8.9, eaves + 1.5], 40); ring('stucco', mul(cream, 1.05), [8.9, eaves + 1.5], [8.6, eaves + 1.56], 40); ring('roof', C('#c9c0ac'), [8.6, eaves + 1.56], [0, eaves + 1.66], 40, 0, PI * 2, 6);
        ring('stucco', cream, [2.3, eaves + 1.6], [2.2, eaves + 2.35], 24); ring('stucco', cream, [2.2, eaves + 2.35], [0, eaves + 2.4], 24);
        const ty = eaves + 2.4; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, b = (i + 1) / 12 * PI * 2, p = around(1.7, a), q = around(1.7, b); P.rod('steel', C('#7d8a80'), [p[0], ty, p[1]], [p[0], ty + 1.1, p[1]], .03, 5); for (const h of [.55, 1.1]) P.rod('steel', C('#7d8a80'), [p[0], ty + h, p[1]], [q[0], ty + h, q[1]], .025, 4); }
        // the letters: a pair of boxes for each, turned from each other like an open book
        const n = o.text.length, step = 1.62, y0 = ty + 1.5, top = y0 + n * step + .9; P.rod('steel', C('#3b3c38'), [0, ty, 0], [0, top + 1.6, 0], .17, 8, .12);
        for (let i = 0; i < n; i++) { const yy = y0 + (n - 1 - i + .5) * step; for (const s of [-1, 1]) { P.at(0, yy, 0, s * .62); P.box('paint', mul(mint, .72), s * .72, 0, .1, 1.24, 1.32, .3); P.box('paint', mul(mint, 1.05), s * .72, 0, .26, 1.1, 1.18, .03); B.label(o.text[i], { col: '#f4f0e2', font: '900 112px Arial, sans-serif', worn: .15 }, s * .72, .02, .285, 1.3); P.pop(); } }
        // the star: spokes out from a ball, each a thin tapering frame
        P.at(0, top + 1.6, 0, .3); const g = (1 + Math.sqrt(5)) / 2, S12 = []; for (const a of [-1, 1]) for (const b of [-g, g]) S12.push([0, a, b], [a, b, 0], [b, 0, a]); S12.push([0, 0, 0].map((_, i) => i === 1 ? 1.9 : 0)); P.rod('paint', C('#e8e4d8'), [0, -.28, 0], [0, .28, 0], .3, 8);
        for (const v of S12) { const l = Math.hypot(...v), d = v.map(k => k / l), L = 2.5, side = new T.Vector3(...d).cross(new T.Vector3(0, 1, .2)).normalize(), f = [side.x, side.y, side.z], at = (t, w) => d.map((k, i) => k * t + f[i] * w); for (const s of [-1, 1]) P.rod('paint', C('#ece8dc'), at(.2, s * .22), at(L, s * .03), .045, 4, .025); P.rod('paint', C('#dcd6c6'), at(.25, 0), at(L * .96, 0), .03, 4); for (const t of [.8, 1.4, 1.95]) P.rod('paint', C('#dcd6c6'), at(t, -.22 * (1 - t / L)), at(t, .22 * (1 - t / L)), .022, 4); }
        P.pop();
        // a flat canopy to each side on leaning posts, joined to the drum
        for (const s of [-1, 1]) { const w = 13, x = s * (roof + w / 2 - 1.6), z = -6.4, h = 3.35; P.box('paint', mint, x, h + .16, z + 3.6, w, .34, .1); P.box('paint', mint, x + s * w / 2, h + .16, z, .1, .34, 7.2); P.box('stucco', C('#c9c3b0'), x, h + .12, z, w - .1, .2, 7.1); for (const k of [-.42, .02, .42]) { P.rod('paint', mint, [x + k * w, .02, z + 2.2], [x + k * w, h, z + 2.7], .16, 4, .3); } }
        P.pop();
      },

      station(e, y) {
        const o = { text: 'FOOD MART', w: 11, d: 8, h: 4.7, fall: 0, ...e.options }, { w, d, h } = o, X = w / 2, f = clamp(o.fall), R = rng(seedOf(e.id)), tilt = Math.asin(Math.min(1, (h - .25) / d)) * f, STR = ['#7a5a3e', '#c9a86a', '#7a5a3e'];
        P.at(e.x, y, e.z, e.ry || 0);
        P.box('concrete', C('#c1b8a6'), 0, .08, 1.2 - d / 2, w * .62, .16, 1.5);
        for (const s of [-1, 1]) { const x = s * 1.9, z = 1.2 - d / 2, lie = f > .5 && s > 0; P.by(new T.Matrix4().makeRotationFromEuler(new T.Euler(0, .3 * f, lie ? 1.35 : 0)).setPosition(x, .16, z)); P.box('paint', C('#e6e2d4'), 0, .8, 0, .7, 1.6, .5); P.box('paint', C('#7a5a3e'), 0, 1.5, 0, .72, .3, .52); for (const q of [-1, 1]) { P.box('dark', C('#26302f'), 0, 1.1, q * .26, .46, .34, .02); P.box('steel', C('#8a8d8c'), 0, .5, q * .26, .5, .4, .02); P.rod('paint', C('#1b1b1c'), [.36, 1.1, q * .1], [.5, .3, q * .18], .022, 5); } P.pop(); }
        // the roof hangs on its back edge: when the front posts go it swings down there
        P.by(new T.Matrix4().makeRotationX(tilt).setPosition(0, h, -d));
        P.box('roof', C('#b9b4a6'), 0, .34, d / 2, w - .1, .06, d - .1); P.box('stucco', mul(C('#dcd9cc'), 2.4), 0, -.04, d / 2, w - .1, .05, d - .1);
        const face = (len, m) => { P.by(m); const n = Math.max(3, Math.round(len / 1.1)); for (let i = 0; i < n; i++) { const x = lerp(-len / 2, len / 2, (i + .5) / n), bend = f ? (noise(i * 2.1, len) - .5) * .16 * f : 0; P.box('paint', C('#ebe7da'), x, .16, bend, len / n + .004, .84, .08); STR.forEach((c, j) => P.box('paint', C(c), x, .33 - j * .2, bend + .05, len / n + .004, .13, .02)); } P.pop(); };
        face(w, new T.Matrix4().makeTranslation(0, 0, d)); for (const s of [-1, 1]) face(d, new T.Matrix4().makeRotationY(s * PI / 2).setPosition(s * X, 0, d / 2));
        P.box('paint', C('#f2efe4'), -X + 1.25, .16, d + .07, 1.9, .8, .05); B.label(o.text, { col: '#5f452f', font: '900 84px Arial, sans-serif', worn: .1 }, -X + 1.25, .17, d + .1, .42, 1.75);
        for (let i = 0; i < 3; i++) for (const z of [.3, .7]) P.box('paint', C('#f4f1e6'), (i - 1) * w * .3, -.09, d * z, 1.1, .05, .35);
        P.pop();
        const post = (x, z, down) => down ? P.rod('steel', C('#c9c6ba'), [x, .12, z + .4], [x + (R() - .5) * 1.4, h * .32, z + h * .8], .1, 8) : P.rod('steel', C('#c9c6ba'), [x, .1, z], [x, h, z], .1, 8);
        for (const s of [-1, 1]) { post(s * X * .7, -d + .5, false); post(s * X * .7, -1.1, f > .4); if (f > .4) for (const q of [-.4, .5]) P.rod('wood', C('#a58a5e'), [s * X * .7 + q, .1, -d * .45], [s * X * .5, h * .55, -d + 1.6], .07, 4); }
        P.pop();
      },

      letters(e, y) {
        const o = { text: 'LIQUORS', h: 9.2, y: 3.4, size: .78, cols: ['#e8dfc6', '#d9913c', '#ded8c8', '#b03a34', '#d8cfae', '#2f9a93', '#ece6d2'], ...e.options }, n = o.text.length, s = o.size; P.at(e.x, y, e.z, e.ry || 0);
        P.rod('steel', C('#6d6f6a'), [0, 0, 0], [0, o.y + n * (s + .1) + .3, 0], .08, 7); for (const q of [-1, 1]) P.rod('steel', C('#4b4c48'), [q * s * .42, o.y, 0], [q * s * .42, o.y + n * (s + .1), 0], .02, 4);
        for (let i = 0; i < n; i++) { const c = C(o.cols[i % o.cols.length]), yy = o.y + (n - 1 - i + .5) * (s + .1) + .05, dark = c.getHSL({}).l < .5; P.box('paint', c, 0, yy, 0, s, s, .24); for (const q of [0, PI]) { P.at(0, yy, 0, q); B.label(o.text[i], { col: dark ? '#f2ecdc' : '#22201c', font: '900 110px Arial, sans-serif', worn: .1 }, 0, .01, .13, s * .95); P.pop(); } }
        P.pop();
      },

      signal(e, y) {
        const o = { h: 6.1, from: [e.x - 9, e.z], to: [e.x + 9, e.z], green: 'z', ...e.options }, top = o.h + 1.3, wire = C('#2a2826'), arc = (a, b) => { let was = a; for (let i = 1; i <= 8; i++) { const u = i / 8, p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - .25 * Math.sin(u * PI), lerp(a[2], b[2], u)]; P.rod('paint', wire, was, p, .018, 4); was = p; } };
        for (const q of [o.from, o.to]) arc([q[0], y + top + 1, q[1]], [e.x, y + top, e.z]);
        P.at(e.x, y, e.z, e.ry || 0); const yel = C('#d9a22c'); P.rod('steel', wire, [0, o.h + 1.15, 0], [0, top, 0], .03, 5); P.box('paint', mul(yel, .85), 0, o.h + 1.12, 0, .5, .08, .5); P.box('paint', mul(yel, .85), 0, o.h - .06, 0, .5, .1, .5);
        for (let k = 0; k < 4; k++) { P.at(0, 0, 0, k * PI / 2); P.box('paint', yel, 0, o.h + .54, .2, .36, 1.1, .16); const go = (k % 2 === 0) === (o.green === 'z'); ['#d8322a', '#e0a52a', '#33c27a'].forEach((c, i) => { const yy = o.h + .9 - i * .35, on = i === (go ? 2 : 0); P.at(0, yy, .285, 0); P.poly(on ? 'paint' : 'dark', Array.from({ length: 12 }, (_, j) => [Math.cos(j / 6 * PI) * .115, Math.sin(j / 6 * PI) * .115, 0]), null, mul(C(c), on ? 1.5 : .16), [0, 0, 1]); for (let j = 0; j < 6; j++) { const a = lerp(-.25, PI + .25, j / 6), b = lerp(-.25, PI + .25, (j + 1) / 6), p = [Math.cos(a) * .135, Math.sin(a) * .135], q = [Math.cos(b) * .135, Math.sin(b) * .135]; P.poly('paint', [[p[0], p[1], 0], [p[0], p[1], .24], [q[0], q[1], .24], [q[0], q[1], 0]], null, mul(yel, .7)); } P.pop(); }); P.pop(); }
        P.pop();
      },

      post(e, y) {
        const o = { text: [], w: 2, h: 1.2, y: 2, legs: 2, col: '#f1ede0', bg: '#2d5c40', leg: '#8b9091', size: null, back: false, ...e.options }, L = [o.text].flat(), n = L.length; P.at(e.x, y, e.z, e.ry || 0); if (o.lean) P.by(new T.Matrix4().makeRotationZ(o.lean)); else P.by(new T.Matrix4());
        for (let i = 0; i < o.legs; i++) { const x = o.legs > 1 ? lerp(-o.w * .4, o.w * .4, i / (o.legs - 1)) : 0; P.rod('steel', C(o.leg), [x, -.05, 0], [x, o.y + o.h, 0], o.thick || .05, 7); }
        P.box('paint', C(o.edge || o.col), 0, o.y + o.h / 2, .07, o.w, o.h, .07); P.box('paint', C(o.bg), 0, o.y + o.h / 2, .09, o.w - .1, o.h - .1, .07);
        L.forEach((t, i) => { const [s, c, k] = Array.isArray(t) ? t : [t]; for (const q of o.back ? [1, -1] : [1]) { P.at(0, 0, 0, q > 0 ? 0 : PI); B.label(s, { col: c || o.col, font: o.font || '700 88px Arial, sans-serif', worn: .12 }, 0, o.y + o.h * (1 - (i + .5) / n), q > 0 ? .13 : -.03, o.h / n * (k || .84), o.w * .9); P.pop(); } });
        if (o.stripes) o.stripes.forEach((c, i) => P.box('paint', C(c), 0, o.y + o.h * .12 + i * .09, .13, o.w - .12, .07, .01));
        P.pop(); P.pop();
      },

      // a polished caravan: rounded sections along its length
      trailer(e, y) {
        const L = 6.2, W = 2.3, H = 2.15, y0 = .5, n = 14, m = 18, R = rng(3); P.at(e.x, y, e.z, e.ry || 0);
        const sec = t => { const u = Math.abs(t * 2 - 1), k = u > .62 ? Math.sqrt(Math.max(0, 1 - ((u - .62) / .38) ** 2)) : 1; return Array.from({ length: m }, (_, i) => { const a = i / m * PI * 2, c = Math.cos(a), s = Math.sin(a), q = v => Math.sign(v) * Math.abs(v) ** .55; return [q(c) * W / 2 * lerp(.45, 1, k), y0 + H / 2 + q(s) * H / 2 * lerp(.4, 1, k) - (1 - k) * .15, (t - .5) * L]; }); };
        const nrm = (p, t) => { const u = t * 2 - 1, z = Math.abs(u) > .6 ? Math.sign(u) * (Math.abs(u) - .6) * 2.6 : 0, a = [p[0] / W * 2, (p[1] - y0 - H / 2) / H * 2]; return [a[0] ** 3, a[1] ** 3, z]; };
        for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n, A = sec(a), D = sec(b); for (let i = 0; i < m; i++) { const k = (i + 1) % m; P.poly('steel', [A[k], A[i], D[i], D[k]], null, mul(C('#c9cdce'), .9 + noise(i * 2, j) * .16), [nrm(A[k], a), nrm(A[i], a), nrm(D[i], b), nrm(D[k], b)]); } }
        for (const [q, t] of [[sec(0), -1], [sec(1), 1]]) P.poly('steel', t < 0 ? q.slice().reverse() : q, null, C('#b9bdbe'), [0, 0, t]);
        for (const s of [-1, 1]) for (const [z, w, h] of s > 0 ? [[-1.7, .9, .55], [1.7, .9, .55]] : [[-1.6, .9, .55], [0, .9, .55], [1.7, .8, .55]]) P.box('dark', C('#20282b'), s * (W / 2 - .02), y0 + 1.35, z, .06, h, w);
        P.box('steel', C('#a9adae'), W / 2 - .01, y0 + 1.02, .15, .05, 1.8, .66); P.box('dark', C('#20282b'), W / 2 + .02, y0 + 1.45, .15, .03, .45, .4); for (const s of [-1, 1]) P.box('dark', C('#20282b'), 0, y0 + 1.35, s * (L / 2 - .05), 1, .5, .1);
        for (const s of [-1, 1]) for (const z of [-.45, .45]) P.rod('dark', C('#1b1b1c'), [s * (W / 2 - .28), .34, z], [s * (W / 2 - .02), .34, z], .34, 14);
        for (const s of [-1, 1]) P.rod('steel', C('#6b6d6c'), [s * .7, .5, L / 2 - .4], [0, .45, L / 2 + 1.1], .05, 5); P.rod('cloth', C('#8f8a78'), [W / 2 + .05, y0 + 2.02, -2.3], [W / 2 + .05, y0 + 2.02, 1.9], .08, 6); P.poly('cloth', [[W / 2, y0 + 2.05, 1.9], [W / 2, y0 + 2.05, -2.3], [W / 2 + 2.1, y0 + 1.7, -2.3], [W / 2 + 2.1, y0 + 1.7, 1.9]].reverse(), null, C('#8a8672'), [.2, 1, 0]); for (const z of [-2.25, 1.85]) P.rod('steel', C('#b9bcbb'), [W / 2 + 2.05, 0, z], [W / 2 + 2.05, y0 + 1.7, z], .025, 5);
        P.pop();
      },

      baretree(e, y) {
        const h = e.options?.h || 5.2, R = rng(seedOf(e.id)), bark = C('#8b7a68'); P.at(e.x, y, e.z, e.ry || 0);
        const grow = (p, d, L, r, k) => { const q = p.map((v, i) => v + d[i] * L), r2 = r * .72; P.rod('wood', mul(bark, .85 + R() * .3), p, q, r, k > 2 ? 3 : 6, r2); if (k >= 5 || r2 < .006) return; const n = k === 0 ? 5 : 2 + (R() < .35); for (let i = 0; i < n; i++) { const a = (i + R() * .7) / n * PI * 2, s = k === 0 ? .55 : .42, v = new T.Vector3(d[0] + Math.cos(a) * s, d[1] + .12, d[2] + Math.sin(a) * s).normalize(); grow(k === 0 && i ? p.map((c, j) => lerp(c, q[j], .72 + R() * .28)) : q, [v.x, v.y, v.z], L * (k === 0 ? .52 : .7) * (.8 + R() * .4), r2 * .72, k + 1); } };
        grow([0, -.1, 0], [0, 1, 0], h * .38, .085, 0); P.pop();
      },

      planter(e, y) {
        const o = { r: 15, a: .5, w: 1.6, ...e.options }, n = 14, c = C('#d5cdb9'), R = rng(seedOf(e.id)); P.at(e.x, y, e.z, e.ry || 0);
        ring('stucco', c, [o.r, 0], [o.r, .62], n, -o.a, o.a); ring('stucco', mul(c, 1.05), [o.r, .62], [o.r - .25, .62], n, -o.a, o.a); ring('rubble', C('#8d7a60'), [o.r - .25, .52], [o.r - o.w, .52], n, -o.a, o.a); for (const s of [-1, 1]) { const p = around(o.r, s * o.a), q = around(o.r - o.w, s * o.a), f = s > 0 ? [p, q] : [q, p]; P.poly('stucco', [[f[0][0], 0, f[0][1]], [f[1][0], 0, f[1][1]], [f[1][0], .62, f[1][1]], [f[0][0], .62, f[0][1]]], [[0, 0], [.6, 0], [.6, .2], [0, .2]], c); }
        const m = Math.round(o.r * o.a * 2 / .62); for (let i = 0; i < m; i++) { const a = lerp(-o.a, o.a, (i + .5) / m), p = around(o.r - o.w * (.4 + R() * .35), a), s = .45 + R() * .5, col = C(['#7f8359', '#94905f', '#a48f5c', '#6e7550'][R() * 4 | 0]); for (let j = 0; j < 13; j++) { const b = R() * 6.3, t = .25 + R() * .85, l = s * (.7 + R() * .6), v = [Math.cos(b) * Math.sin(t) * l, Math.cos(t) * l + .1, Math.sin(b) * Math.sin(t) * l], w = .07 + R() * .07; P.poly('cloth', [[p[0] - Math.sin(b) * w * .4, .5, p[1] + Math.cos(b) * w * .4], [p[0] + Math.sin(b) * w * .4, .5, p[1] - Math.cos(b) * w * .4], [p[0] + v[0] * .75 + Math.sin(b) * w, .5 + v[1] * .75, p[1] + v[2] * .75 - Math.cos(b) * w], [p[0] + v[0], .5 + v[1], p[1] + v[2]], [p[0] + v[0] * .75 - Math.sin(b) * w, .5 + v[1] * .75, p[1] + v[2] * .75 + Math.cos(b) * w]], null, mul(col, .7 + R() * .5), [v[0] * .6, .9, v[2] * .6]); } }
        P.pop();
      },

      // a hole in the road: broken slabs stand round a dark hollow
      pit(e, y) {
        const r = e.options?.r || 1.6, R = rng(seedOf(e.id)), n = 18, tar = C('#8f8c86'); P.at(e.x, y, e.z, e.ry || 0); const rim = i => r * (.62 + noise(Math.cos(i / n * PI * 2) * 2 + e.x, Math.sin(i / n * PI * 2) * 2 + e.z) * .5);
        for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, p = rim(i), q = rim((i + 1) % n), c0 = C('#0b0a09'), c1 = C('#3c342b'); P.poly('dark', [[0, .035, 0], [Math.sin(a) * p, .05, Math.cos(a) * p], [Math.sin(b) * q, .05, Math.cos(b) * q]], null, [c0, c1, c1], [0, 1, 0]); }
        for (let i = 0; i < 46; i++) { const a = R() * 6.3, d = r * (.6 + R() ** 1.4 * .95), k = .1 + R() ** 2 * .42 * Math.min(1.4, r / 1.4), out = clamp(1.4 - d / r); P.by(new T.Matrix4().makeRotationFromEuler(new T.Euler(-out * (.25 + R() * .8), a, (R() - .5) * .5, 'YXZ')).setPosition(Math.sin(a) * d, .05 + out * k * .32, Math.cos(a) * d)); P.lump(R() < .6 ? 'asphalt' : 'rubble', mul(R() < .6 ? tar : C('#8a7355'), .55 + R() * .5), 0, 0, 0, k * 1.9, .1 + R() * .07, k * 1.5, R); P.pop(); }
        P.pop();
      },

      rubble(e, y) {
        const o = { w: 8, d: 2, n: 120, col: '#a89678', wood: .4, ...e.options }, R = rng(seedOf(e.id)), c = C(o.col); P.at(e.x, y, e.z, e.ry || 0);
        for (let i = 0; i < o.n; i++) { const u = R() + R() - 1, v = R() + R() - 1, x = u * o.w / 2, z = v * o.d / 2, hi = Math.max(0, 1 - Math.abs(u) * .7 - Math.abs(v)) * .3, k = .08 + R() ** 3 * .42, tone = mul(R() < .3 ? C('#6a6259') : c, .55 + R() * .55); if (R() < o.wood) P.box('wood', mul(R() < .4 ? C('#a98a63') : c, .5 + R() * .5), x, hi * R() + .03, z, .3 + R() ** 2 * 1.7, .025, .07 + R() * .1, [(R() - .5) * .3, R() * 6.3, (R() - .5) * .35]); else P.lump('rubble', tone, x, hi * R() + k * .18, z, k * 1.7, k * .7, k * 1.3, R); }
        P.pop();
      },

      ladder(e, y) { const o = { len: 4.6, lean: .9, ...e.options }; P.at(e.x, y, e.z, e.ry || 0); P.by(new T.Matrix4().makeRotationX(-o.lean)); for (const s of [-1, 1]) P.rod('steel', C('#b9bbb6'), [s * .2, .03, 0], [s * .2, o.len, 0], .03, 5); for (let i = 1; i < o.len / .3; i++) P.rod('steel', C('#a7a9a4'), [-.2, i * .3, 0], [.2, i * .3, 0], .018, 4); P.pop(); P.pop(); },
    };
    return SET;
  };

  // ------------------------------------------------------------------ the hoarding: mountains, a lake and words, drawn here
  PUENTE.mountains = (o, seed = 9) => K.shared(K.tex(K.cv(1024, 512, g => {
    const R = rng(seed), W = 1024, H = 512, sky = g.createLinearGradient(0, 0, 0, H * .7); sky.addColorStop(0, '#7fa6b8'); sky.addColorStop(1, '#dfe4d8'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(246,246,240,${.05 + R() * .12})`; g.beginPath(); g.ellipse(R() * W, R() * 170, 60 + R() * 150, 10 + R() * 24, 0, 0, 7); g.fill(); }
    const slope = (pts, c0, c1) => { const f = g.createLinearGradient(0, 80, 0, H); f.addColorStop(0, c0); f.addColorStop(1, c1); g.fillStyle = f; g.beginPath(); g.moveTo(pts[0][0], H); let was = pts[0]; for (const p of pts) { const n = 14; for (let i = 1; i <= n; i++) { const u = i / n; g.lineTo(lerp(was[0], p[0], u), lerp(was[1], p[1], u) + (R() - .5) * 13 * Math.sin(u * PI)); } was = p; } g.lineTo(was[0], H); g.fill(); };
    slope([[260, 330], [420, 210], [520, 260], [640, 170], [800, 280], [1024, 200]], '#8fa6ac', '#a9b8ae'); slope([[0, 90], [120, 170], [260, 270], [420, 350], [560, 372]], '#5f7c84', '#4e6a5a'); slope([[430, 380], [600, 300], [760, 180], [880, 96], [1024, 30]], '#7f9a6a', '#4f7448');
    for (let i = 0; i < 420; i++) { const x = R() * W, left = x < 480, y0 = left ? 120 + x * .55 : 420 - (x - 430) * .62; g.strokeStyle = left ? `rgba(190,205,205,${R() * .3})` : `rgba(${R() < .5 ? '190,200,120' : '60,90,60'},${R() * .3})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y0 + R() * 180); g.lineTo(x + (left ? 1 : -1) * (12 + R() * 34), y0 + 26 + R() * 200); g.stroke(); }
    g.fillStyle = 'rgba(243,240,228,.85)'; for (const [x, y, w] of [[690, 218, 70], [640, 196, 40], [860, 130, 60], [40, 150, 60]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .5, y - 22); g.lineTo(x + w, y + 8); g.lineTo(x + w * .6, y + 4); g.lineTo(x + w * .4, y + 20); g.fill(); }
    const lake = g.createLinearGradient(0, 372, 0, H); lake.addColorStop(0, '#b9cfd4'); lake.addColorStop(1, '#5d8794'); g.fillStyle = lake; g.beginPath(); g.moveTo(330, 392); g.quadraticCurveTo(520, 360, 690, 384); g.lineTo(860, H); g.lineTo(120, H); g.fill(); g.fillStyle = '#5c7748'; g.beginPath(); g.moveTo(0, 440); g.quadraticCurveTo(180, 400, 340, 470); g.lineTo(420, H); g.lineTo(0, H); g.fill();
    g.fillStyle = 'rgba(38,36,33,.92)'; for (const [x, y, w] of [[42, 44, 270], [118, 88, 150], [282, 88, 130]]) g.fillRect(x, y, w, 30);   // the lines painted out in the film
    g.font = 'italic 800 40px Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(20,30,34,.5)'; g.fillText(o.text, W * .56 + 2, H - 27); g.fillStyle = '#f5f1e4'; g.fillText(o.text, W * .56, H - 30);
    g.strokeStyle = 'rgba(70,62,50,.35)'; g.lineWidth = 2; for (let x = W / 6; x < W; x += W / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${R() < .5 ? '235,228,208' : '92,78,60'},${R() * .16})`; g.fillRect(R() * W, R() * H, 1 + R() * 5, 1 + R() * 16); }
  })));
})();
