// 616 — San Francisco, its houses: every building of a site stands on its real outline, at its real height, with its bay windows
// where the city's survey has something standing out over the street. What the survey does not say (the cladding, the colour, the
// kind of window, where the door and the garage are) follows from the year it was built, how wide and how tall it is, and the slope:
//   victorian  to 1905   boards, angled bays, brackets under a deep cornice, a flight of steps in a porch
//   edwardian  to 1919   boards or stucco, squarer bays, dentils, two or three flats over a garage
//   stucco     to 1945   smooth walls in pale colours, tiled eaves, casements, a tunnel entrance beside the garage
//   apartment  to 1945   four floors and more: brick or stucco, a stone base, bays the whole way up, fire escapes
//   modern     since     plain walls, wide windows, balconies
//   grand      any age   big hotels, clubs and offices: masonry, a tall base, belts and a heavy cornice
// A place may say better (o.dress(b) gives any of the fields below); these are guesses about ordinary buildings, not records of them.
(() => {
  const { frame, pane, hash } = SF, { PI, sin, cos, abs, min, max, hypot, atan2, floor, ceil, round, sqrt } = Math, { lerp, clamp } = LONDON.parts;
  const PAINT = ['#e4d9c0', '#d9c7a0', '#c5ccc2', '#a9b7bd', '#d7b9a6', '#ece6d8', '#c9b79b', '#8fa3a0', '#e8dcb5', '#b9a7a0', '#dfe3df', '#9c8f7e', '#c98f76', '#a7b397', '#eadfce', '#7f8f9c', '#d6cfc3', '#e6cfb4'];
  const PLASTER = ['#eee6d6', '#e8d9bd', '#e2cdb8', '#dfe0da', '#f1ece0', '#e9d3c3', '#d3d6ce', '#e6dcc8', '#dcc5a4', '#d9cfc0', '#f3eedf', '#cfc6b8'], BRICK = ['#8c5241', '#96604a', '#7d4a3c', '#a5785a', '#b08a66'], STONE = ['#d8cfbd', '#cbc2b1', '#ddd8cc', '#c4b9a5'];
  const TRIM = ['#f4f1e8', '#efe9da', '#f7f5ef', '#e9e2d0'], DARK = ['#3a4a44', '#5a2f2b', '#2f3b4a', '#4a3a2c', '#33373a', '#6d3b30'];

  // A moulding run along a path of [u, w] points on the wall (left to right), its profile [out, up] from the bottom, mitred at the corners.
  function mould(s, path, y, prof, caps = true) {
    const n = path.length, N = []; for (let i = 0; i + 1 < n; i++) { const a = path[i], b = path[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
    const M = path.map((p, i) => { const a = N[max(0, i - 1)], b = N[min(n - 2, i)], q = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / max(.35, q), (a[1] + b[1]) / max(.35, q)]; }), P = (i, [o, h]) => [path[i][0] + M[i][0] * o, y + h, path[i][1] + M[i][1] * o];
    for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i + 1 < n; i++) s.quad(P(i, prof[j]), P(i + 1, prof[j]), P(i + 1, prof[j + 1]), P(i, prof[j + 1]));
    if (caps) for (let j = 0; j + 1 < prof.length; j++) { const a = prof[j], b = prof[j + 1]; if (b[1] - a[1] < .01) continue; s.quad(P(0, [0, a[1]]), P(0, a), P(0, b), P(0, [0, b[1]])); s.quad(P(n - 1, a), P(n - 1, [0, a[1]]), P(n - 1, [0, b[1]]), P(n - 1, b)); }
  }
  // a raised board on the wall: its face and four edges
  function board(s, x0, y0, x1, y1, z, z0 = 0) { s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); s.quad([x1, y0, z], [x1, y0, z0], [x1, y1, z0], [x1, y1, z]); s.quad([x0, y0, z0], [x0, y0, z], [x0, y1, z], [x0, y1, z0]); s.quad([x0, y1, z], [x1, y1, z], [x1, y1, z0], [x0, y1, z0]); s.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z], [x0, y0, z]); }
  function wall(s, x0, x1, y0, y1, ops = [], z = 0) {       // a flat wall with openings left in it
    const q = (a, b, c, d) => { if (b - a > .01 && d - c > .01) s.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z]); }, l = ops.map(o => ({ a: max(x0, o.a), b: min(x1, o.b), c: max(y0, o.c), d: min(y1, o.d) })).filter(o => o.b - o.a > .02 && o.d - o.c > .02).sort((p, r) => p.a - r.a); let x = x0;
    for (const o of l) { q(x, o.a, y0, y1); q(o.a, o.b, y0, o.c); q(o.a, o.b, o.d, y1); x = max(x, o.b); } q(x, x1, y0, y1);
  }
  function recess(s, f, o, d) { const { a, b, c, d: t } = o; s.quad([a, c, 0], [a, c, -d], [a, t, -d], [a, t, 0]); s.quad([b, c, -d], [b, c, 0], [b, t, 0], [b, t, -d]); s.quad([a, t, -d], [b, t, -d], [b, t, 0], [a, t, 0]); f.quad([a, c, 0], [b, c, 0], [b, c, -d], [a, c, -d]); }

  // a window with its surround, on the wall at hand
  function light(k, st, kind, x, y, w, h, lod, o = {}) {
    const t = k.trim, a = x - w / 2, b = x + w / 2;
    if (lod > 1) { pane(k, kind, a - .05, y, b + .05, y + h, .025, st.sash); return; }
    if (lod > .5) { t.tint(st.trim); t.quad([a - .13, y - .12, .03], [b + .13, y - .12, .03], [b + .13, y + h + .16, .03], [a - .13, y + h + .16, .03]); pane(k, kind, a, y, b, y + h, .045, st.sash); return; }
    pane(k, kind, a, y, b, y + h, .012, st.sash); t.tint(st.trim); const c = st.case || .11, z = .055; if (c > .05) { board(t, a - c, y, a, y + h, z); board(t, b, y, b + c, y + h, z); board(t, a - c, y + h, b + c, y + h + (st.head || .16), z + .01); }
    if (st.hood) { board(t, a - c - .07, y + h + st.head, b + c + .07, y + h + st.head + .07, .17); if (st.hood > 1) t.quad([a - c, y + h + st.head + .07, .1], [b + c, y + h + st.head + .07, .1], [x + .01, y + h + st.head + .34, .06], [x - .01, y + h + st.head + .34, .06]); }
    board(t, a - c - .05, y - .1, b + c + .05, y, .12);
  }

  // ---------------------------------------------------------------- what an ordinary house of its year looks like
  function dress(k, b, L) {
    const r = n => hash(b.i * 13.7 + n * 3.1 + 5), pick = (l, n) => l[floor(r(n) * l.length)], h = b.top - b.g, own = k.o.dress ? k.o.dress(b) : null, y = b.yr || 1912;
    const type = own && own.type || (h > 38 || b.area > 900 || L > 34 ? (y >= 1955 ? 'tower' : 'grand') : y > 1945 ? 'modern' : h > 14.5 || L > 13.5 ? 'apartment' : y > 1919 ? 'stucco' : y > 1905 ? 'edwardian' : 'victorian');
    const s = { type, col: pick(PAINT, 1), trim: pick(TRIM, 2), door: pick(DARK, 3), sash: r(4) < .22 ? pick(DARK, 5) : '#f3f1ea', wood: r(6) < .5, skin: 'siding', bay: 'angled', cornice: 'dentil', win: 'sash', head: .16, hood: 0, floor: 3.35, w: 1.02, garage: b.yr < 1950 || h < 14 };
    if (type === 'victorian') Object.assign(s, { cornice: 'bracket', hood: r(7) < .5 ? 2 : 1, floor: 3.6, w: .92, gable: r(8) < .55 });
    if (type === 'edwardian') Object.assign(s, { skin: r(9) < .3 ? 'stucco' : r(9) < .42 ? 'shingle' : 'siding', bay: r(10) < .6 ? 'angled' : 'square', hood: r(7) < .5 ? 1 : 0 }); if (s.skin === 'shingle') s.col = pick(['#7a6350', '#6b5748', '#8b7760', '#5d5247'], 11);
    if (type === 'stucco') Object.assign(s, { skin: 'stucco', col: pick(PLASTER, 1), bay: r(10) < .5 ? 'angled' : 'square', cornice: r(12) < .5 ? 'tile' : 'cap', win: r(13) < .55 ? 'grid' : 'sash', w: 1.1, floor: 3.1, case: .05, head: .06 });
    if (type === 'apartment') { const br = r(9) < .3; Object.assign(s, { skin: br ? 'brick' : y < 1919 && r(9) < .55 ? 'siding' : 'stucco', col: br ? pick(BRICK, 1) : pick(PLASTER, 1), bay: r(10) < .55 ? 'angled' : 'square', cornice: y < 1926 ? 'bracket' : 'cap', floor: 3.1, w: 1.08, escape: r(14) < .72, base: 'ashlar', baseCol: pick(STONE, 15) }); }
    if (type === 'modern') Object.assign(s, { skin: 'stucco', col: pick(PLASTER, 1), bay: 'square', cornice: 'none', win: r(13) < .6 ? 'slide' : 'shade', w: 1.9, floor: 2.85, case: .03, head: .03, trim: r(2) < .4 ? '#5a5a58' : '#efece4', balcony: h > 9 && r(16) < .6 });
    if (type === 'grand') { const br = r(9) < .35; Object.assign(s, { skin: br ? 'brick' : 'stucco', col: br ? pick(BRICK, 1) : pick(STONE, 1), bay: 'none', cornice: 'grand', base: 'ashlar', baseCol: pick(STONE, 15), floor: 3.4, w: 1.15, gap: 2.9, head: .1, garage: 0 }); }
    if (type === 'tower') Object.assign(s, { skin: 'stucco', col: pick(['#cfcbc2', '#b8b2a6', '#e0ddd5', '#a59a8b'], 1), bay: 'none', cornice: 'none', win: 'dark', floor: 3.2, w: 2.1, gap: 3, case: 0, garage: 0, base: 'ashlar', baseCol: '#a9a49a' });
    return Object.assign(s, own);
  }

  const CORNICE = {
    bracket: [[.03, -.42], [.09, -.42], [.09, -.12], [.2, -.1], [.52, .1], [.56, .12], [.56, .26], [.62, .32], [.62, .37], [-.24, .4]], dentil: [[.03, -.3], [.07, -.3], [.07, -.04], [.18, 0], [.34, .1], [.38, .2], [.38, .26], [-.22, .28]],
    cap: [[.02, -.1], [.07, -.08], [.07, .1], [-.22, .11]], none: [[.02, -.06], [.04, -.06], [.04, .06], [-.2, .06]], grand: [[.04, -.9], [.12, -.9], [.12, -.55], [.3, -.45], [.42, -.2], [.95, .05], [1, .08], [1, .34], [1.1, .44], [1.1, .5], [-.3, .54]], tile: [[.02, -.1], [.08, -.08], [.08, .1], [-.22, .11]],
  };

  // ---------------------------------------------------------------- one street front
  function front(k, b, e, st) {
    const r = b.ring, A = r[e], B = r[(e + 1) % r.length], L = hypot(A[0] - B[0], A[1] - B[1]), tx = (A[0] - B[0]) / L, tz = (A[1] - B[1]) / L, nx = -tz, nz = tx, at = (u, w) => [B[0] + tx * u + nx * w, B[1] + tz * u + nz * w], g = u => { const p = at(clamp(u, .1, L - .1), .25); return k.H(p[0], p[1]) + .13; };
    const mid = at(L / 2, 1), d = min(...k.eyes.map(q => { const u = clamp((q[0] - B[0]) * tx + (q[1] - B[1]) * tz, 0, L), p = at(u, 0); return hypot(q[0] - p[0], q[1] - p[1]); })), seen = k.eyes.some(q => (q[0] - mid[0]) * nx + (q[1] - mid[1]) * nz > -2), lod = !seen ? 2 : d < (k.o.fine || 62) ? 0 : d < (k.o.fair || 150) ? 1 : 2;
    const R = K.rng(b.i * 7919 + e * 31 + 3), G = [0, .25, .5, .75, 1].map(f => g(f * L)), lo = min(...G), hi = max(...G), top = b.top, skin = k[st.skin], big = st.type === 'grand' || st.type === 'tower';
    frame(B[0], 0, B[1], tx, tz, () => {
      const y1 = top - hi < 4.4 ? top : min(top - 2.2, max(lo + 2.95, hi + (big ? 3.8 : 2.5))), room = top - .62 - y1, n = room < 2 ? 0 : max(1, round(room / st.floor)), f = n ? room / n : 0;
      // bays: the survey's own, else what a front of this width usually has
      let bays = b.bays.filter(q => q[0] === e).map(q => [L - q[2], L - q[1], clamp(q[3], .5, 1.1)]).filter(q => q[1] - q[0] < 6.5 && q[1] - q[0] > 1.7).sort((p, q) => p[0] - q[0]).filter((q, i, l) => !i || q[0] > l[i - 1][1] + .3);
      if (st.bay === 'none' || !n) bays = []; else if (!bays.length && st.bay !== 'flat' && L > 4.6 && !(st.type === 'modern' && R() < .5)) { const m = L < 8.6 ? 1 : max(2, round(L / 5.4)), w = min(3.1, L / m * .56), side = R() < .5; for (let i = 0; i < m; i++) { const c = m === 1 ? (L > 6 ? (side ? .34 : .66) * L : (side ? .4 : .6) * L) : (i + .5) * L / m; bays.push([c - w / 2, c + w / 2, .85]); } }
      bays = bays.map(q => [max(.22, q[0]), min(L - .22, q[1]), q[2]]); const path = [[0, 0]]; for (const [a, c, w] of bays) { const s = st.bay === 'angled' ? min((c - a) * .28, w * .95) : 0; path.push([a, 0], [a + s, w], [c - s, w], [c, 0]); } path.push([L, 0]);
      const yb = y1 + (st.type === 'victorian' ? .1 : 0), inBay = u => bays.find(q => u > q[0] - .1 && u < q[1] + .1);
      // the garage goes at the low end, the way in at the other
      const ops = [], low = G[0] < G[4], put = (u, w, h, o) => { u = clamp(u, w / 2 + .3, L - w / 2 - .3); if (ops.some(q => u - w / 2 < q.b + .25 && u + w / 2 > q.a - .25)) return null; const c = o.y ?? g(u), q = { a: u - w / 2, b: u + w / 2, c, d: min(c + h, y1 - .22), ...o }; if (q.d - q.c < 1.7) return null; ops.push(q); return q; };
      if (big) { if (L > 14 && st.entry !== 0) put(L / 2, st.shop ? 2.2 : min(5.4, L * .2), 3.2, { kind: 'lobby', deep: .7 }); if (st.shop) for (let i = 0, m = floor((L - .8) / 3.9); i < m; i++) { const u = .4 + (i + .5) * (L - .8) / m; put(u, 3, min(4.4, y1 - g(u) - .55), { kind: 'shop', deep: .3, lift: .45, awn: 1 }); } }
      else if (L > 3.4) {
        const cars = !st.garage || top - lo < 5 ? 0 : L < 9.5 ? 1 : L < 14 ? 2 : 1 + floor(L / 13), wide = L > 5.4 ? 2.5 : 2.3;
        const spots = L < 9.5 ? [low ? L * .32 : L * .68] : L < 14 ? [L * .22, L * .78] : [...Array(cars)].map((_, i) => low ? L * (.1 + i * .16) : L * (.9 - i * .16)); for (let i = 0; i < cars; i++) { const q = put(spots[i], wide, 2.18, { kind: st.gate || (st.type === 'victorian' || R() < .3 ? 'boards' : R() < .5 ? 'garage' : 'lites'), deep: .28, car: 1 }); if (q) k.gates.push([...at((q.a + q.b) / 2, 0), nx, nz, wide]); }
        const u = L < 9.5 ? (low ? L * .8 : L * .2) : L / 2, up = st.type === 'victorian' ? 6 : st.type === 'edwardian' ? 3 : 1; const w = st.arch ? 1.9 : st.type === 'apartment' ? 2.1 : 1.35, door = put(u, w, (st.arch ? 2.75 : 2.35) + up * .17, { kind: L >= 9.5 && st.type !== 'victorian' ? 'doors' : 'door', deep: st.type === 'modern' ? .4 : .55 + up * .27, up }); if (door) (k.doors = k.doors || []).push(at((door.a + door.b) / 2, .8));
      }
      // walls: the ground floor flat, the rest out and in with the bays
      const bs = st.base && k[st.base] || skin, bc = st.base ? st.baseCol : st.col, y0 = lo - 1.2; bs.tint(bc); wall(bs, 0, L, y0, y1, ops); skin.tint(st.col);
      if (n || y1 < top) for (let i = 0; i + 1 < path.length; i++) { const p = path[i], q = path[i + 1], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < .02) continue; frame(p[0], 0, p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, () => { wall(skin, 0, l, y1, top); }); }
      for (const [a, c, w] of bays) { const s = st.bay === 'angled' ? min((c - a) * .28, w * .95) : 0, P = [[a, 0], [a + s, w], [c - s, w], [c, 0]], t = k.trim; t.tint(st.trim, .96); if (lod < 2) { const D = .42, I = P.map(p => [lerp((a + c) / 2, p[0], .93), max(0, p[1] - .32)]); for (let i = 0; i < 3; i++) t.quad([I[i][0], y1 - D, I[i][1]], [I[i + 1][0], y1 - D, I[i + 1][1]], [P[i + 1][0], y1, P[i + 1][1]], [P[i][0], y1, P[i][1]]); t.quad([I[0][0], y1 - D, 0], [I[3][0], y1 - D, 0], [I[2][0], y1 - D, I[2][1]], [I[1][0], y1 - D, I[1][1]]); } else t.quad([P[0][0], y1, 0], [P[3][0], y1, 0], [P[2][0], y1, w], [P[1][0], y1, w]); }
      // what fills the openings
      for (const o of ops) { const w = o.b - o.a, floorY = o.c; recess(bs.tint(bc, .8), k.trim.tint('#8f8a80'), o, o.deep);
        if (o.up && lod < 2) { const s = k.trim, m = o.up; s.tint(st.type === 'victorian' ? '#b5a893' : '#a8a196'); for (let i = 0; i < m; i++) s.box(o.a, floorY, -o.deep, o.b, floorY + (i + 1) * .17, -i * .27 - .02); }
        const yd = floorY + (o.up || 0) * .17 + (o.lift || 0); if (o.lift) { k.trim.tint(st.trim, .9); board(k.trim, o.a, floorY, o.b, yd, -o.deep + .12, -o.deep); }
        if (o.kind === 'lobby' && w > 3) { for (let i = 0, m = round(w / 1.7); i < m; i++) pane(k, 'lobby', o.a + w * i / m, yd, o.a + w * (i + 1) / m, o.d, -o.deep + .01); } else pane(k, o.kind, o.a + .04, yd, o.b - .04, o.d - (o.kind === 'door' || o.kind === 'doors' ? .3 : .02), -o.deep + .012, o.car ? (st.gateCol || (R() < .6 ? st.trim : st.col)) : o.kind === 'door' || o.kind === 'doors' ? st.door : '#ffffff', o.car ? .92 : 1);
        if (o.kind === 'door' || o.kind === 'doors') pane(k, 'plain', o.a + .04, o.d - .28, o.b - .04, o.d, -o.deep + .012);
        // a round-headed porch: the corners of the opening filled in, and the arch standing proud on two posts
        if (st.arch && o.kind === 'door' && lod < 1) { const x = (o.a + o.b) / 2, q = w / 2, y = o.d - q, N = 14, P = (r, i, z) => [x - cos(i / N * PI) * r, y + sin(i / N * PI) * r, z]; skin.tint(st.col); for (let i = 0; i < N; i++) { const a = P(q, i, .015), b = P(q, i + 1, .015); skin.quad(a, b, [b[0], o.d, .015], [a[0], o.d, .015]); }
          const t = k.trim; t.tint(st.trim); for (let i = 0; i < N; i++) { const a = P(q - .02, i, .3), b = P(q - .02, i + 1, .3), c = P(q + .26, i + 1, .3), d = P(q + .26, i, .3), B = p => [p[0], p[1], 0]; t.quad(a, b, c, d); t.quad(d, c, B(c), B(d)); t.quad(B(a), B(b), b, a); } for (const s of [-1, 1]) { const m = x + s * (q + .12); t.box(m - .14, o.c - .1, 0, m + .14, y, .3, ''); t.box(m - .2, y - .16, 0, m + .2, y + .02, .36, ''); t.box(m - .19, o.c - .1, 0, m + .19, o.c + .22, .35, ''); } t.box(x - .1, o.d - .04, 0, x + .1, o.d + .36, .38, ''); continue; }
        if (lod < 1) { const t = k.trim, c = big ? .3 : .13; t.tint(st.trim); board(t, o.a - c, o.c - .02, o.a, o.d + c, .07); board(t, o.b, o.c - .02, o.b + c, o.d + c, .07); board(t, o.a, o.d, o.b, o.d + c, .07); if (!o.car && st.type !== 'modern') { board(t, o.a - c - .1, o.d + c, o.b + c + .1, o.d + c + .11, .26); } if (o.kind === 'door' || o.kind === 'doors') { k.paint.tint('#2a2a28'); k.paint.box(o.b + c + .06, o.c + 1.75 + (o.up || 0) * .06, 0, o.b + c + .2, o.c + 2.02 + (o.up || 0) * .06, .12, ''); } }
        if (o.awn && lod < 2) { const y = o.d - .7, s = k.paint; s.tint(['#2f4f3f', '#7a2a26', '#8a6a2c', '#33465c'][floor(R() * 4)]); s.quad([o.a - .1, y, 1.15], [o.b + .1, y, 1.15], [o.b + .1, y + .75, .03], [o.a - .1, y + .75, .03]); s.quad([o.a - .1, y - .22, 1.15], [o.b + .1, y - .22, 1.15], [o.b + .1, y, 1.15], [o.a - .1, y, 1.15]); s.quad([o.b + .1, y, 1.13], [o.a - .1, y, 1.13], [o.a - .1, y + .73, .03], [o.b + .1, y + .73, .03]); s.tri([o.b + .1, y, 1.15], [o.b + .1, y, .03], [o.b + .1, y + .75, .03]); s.tri([o.a - .1, y, .03], [o.a - .1, y, 1.15], [o.a - .1, y + .75, .03]); }
        if (o.kind === 'lobby' && lod < 2 && st.canopy) { const h = min(o.d + .15, y1 + .3); k.paint.tint(st.canopy); k.paint.box(o.a - .6, h, 0, o.b + .6, h + .42, 3.2, ''); k.metal.tint('#8a7a52'); for (const x of [o.a - .4, o.b + .4]) k.metal.bar([x, g(x), 3], [x, h, 3], .07); } }
      // windows, floor by floor; those the hill has buried are left out
      const near = st.avoid && ((x, p) => { const q = p || at(x, 0); return hypot(q[0] - st.avoid[0], q[1] - st.avoid[1]) < st.avoid[2]; }), free = (x, w, y, h) => !(near && near(x)) && !ops.some(o => x + w / 2 + .15 > o.a && x - w / 2 - .15 < o.b && y < o.d + .2 && y + h > o.c), kinds = st.win === 'sash' ? ['sash', 'blind', 'shade', 'plain', 'sash'] : [st.win], kind = () => kinds[floor(R() * kinds.length)];
      if (!ops.length || big || L > 9.5) { const w = big ? st.w : .8, h = big ? min(2.3, y1 - hi - 1.2) : .85, m = floor((L - 1) / (st.gap || 2.6)); if (h > .5 && !st.shop) for (let i = 0; i < m; i++) { const x = .5 + (i + .5) * (L - 1) / m, y = y1 - .55 - h; for (let yy = y; yy > g(x) + .7; yy -= st.floor) if (free(x, w, yy, h)) light(k, { ...st, hood: 0 }, big ? 'grid' : 'steel', x, yy, w, h, max(lod, .6)); } }
      for (let q = 0; q < n; q++) { const y = y1 + q * f, sill = y + (big ? .95 : st.type === 'modern' ? .85 : .78), h = min(f - 1.32 - (st.hood ? .1 : 0), st.type === 'victorian' ? 2.1 : 1.85); if (h < .7) continue;
        for (let i = 0; i + 1 < path.length; i++) { const p = path[i], t = path[i + 1], l = hypot(t[0] - p[0], t[1] - p[1]); if (l < .82) continue; const flat = p[1] === 0 && t[1] === 0, slant = !flat && abs(t[1] - p[1]) > .05;
          frame(p[0], 0, p[1], (t[0] - p[0]) / l, (t[1] - p[1]) / l, () => {
            if (near && near(0, at((p[0] + t[0]) / 2, (p[1] + t[1]) / 2))) return; if (slant) { light(k, st, kind(), l / 2, sill, l - .46, h, lod); return; }
            const wide = !flat && l > 2 && st.win !== 'sash' && st.type !== 'grand'; if (wide) { light(k, st, st.type === 'modern' ? 'slide' : 'triple', l / 2, sill, l - .6, h, lod); return; }
            const m = flat ? big ? floor((l - .4) / st.gap) : floor((l - .3) / (st.gap || max(st.w + .8, 1.95))) : l > 2.3 ? 2 : 1, w = min(st.w, l / max(1, m) - .42); if (m && w > .45) for (let j = 0; j < m; j++) { const x = (j + .5) * l / m, X = p[0] + x; if (flat && !free(X, w, sill, h)) continue; light(k, st, kind(), x, sill, w, h, lod); if (st.panel && lod < 1) { k.trim.tint(st.trim, .97); board(k.trim, x - w / 2, sill - .62, x + w / 2, sill - .2, .04); } } }); }
        if (lod < 2 && q && (st.type === 'victorian' || st.type === 'edwardian' || big && q % 4 === 0 || st.belt)) { k.trim.tint(st.trim); mould(k.trim, path, y + .1, big ? [[.02, 0], [.12, .02], [.14, .24], [.02, .3]] : [[.02, 0], [.07, .02], [.1, .16], [.02, .2]], lod < 1); }
        if (st.balcony && q && lod < 2) for (const [a, c, w] of bays.length ? bays : [[L * .2, L * .8, 0]]) { k.trim.tint(st.trim); k.trim.box(a, y - .16, w, c, y, w + 1.1, ''); k.metal.tint('#3b3d3e'); k.metal.bar([a, y + .98, w + 1.06], [c, y + .98, w + 1.06], .05); for (let x = a; x <= c + .01; x += (c - a) / max(4, round((c - a) / .16))) k.metal.bar([x, y, w + 1.06], [x, y + .96, w + 1.06], .018); } }
      if (lod < 2 && n) { k.trim.tint(st.trim, .98); mould(k.trim, bays.length && lod < 1 ? path : [[0, 0], [L, 0]], y1 - .06, [[.02, 0], [.09, .02], [.12, .14], [.02, .2]], false); if (st.type === 'grand') mould(k.trim, [[0, 0], [L, 0]], y1 + min(f, 4) * 1.02, [[.02, 0], [.2, .06], [.24, .3], [.02, .4]], false); }
      // the top
      const cp = CORNICE[st.cornice]; k.trim.tint(st.cap || st.trim, st.cornice === 'grand' ? .98 : 1); mould(k.trim, path, top - (st.cornice === 'grand' ? .5 : .28), lod < 2 ? cp : [cp[0], cp[floor(cp.length / 2) + 1], cp[cp.length - 1]], true);
      if (lod < 1 && (st.cornice === 'bracket' || st.cornice === 'dentil')) for (let i = 0; i + 1 < path.length; i++) { const p = path[i], q = path[i + 1], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < .4) continue; const br = st.cornice === 'bracket', m = max(1, round(l / (br ? .58 : .2))); frame(p[0], 0, p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, () => { for (let j = 0; j < m; j++) { const x = (j + .5) * l / m, w = br ? .055 : .05, t = top - .28; if (br) { k.trim.quad([x - w, t - .34, .1], [x + w, t - .34, .1], [x + w, t + .08, .46], [x - w, t + .08, .46]); for (const s of [-1, 1]) s < 0 ? k.trim.tri([x - w, t - .34, .1], [x - w, t + .08, .46], [x - w, t + .08, .1]) : k.trim.tri([x + w, t - .34, .1], [x + w, t + .08, .1], [x + w, t + .08, .46]); } else board(k.trim, x - w, t - .17, x + w, t - .05, .16, .05); } }); }
      if (st.cornice === 'tile' && lod < 2) { const y = top - .1; k.tile.tint(st.tile || '#a8573a'); for (let i = 0; i + 1 < path.length; i++) { const p = path[i], q = path[i + 1]; mould(k.tile, [p, q], y, [[.62, -.34], [.1, .22]], false); k.trim.tint(st.trim, .8); mould(k.trim, [p, q], y, [[.04, -.34], [.62, -.36]], false); } }
      // a fire escape down the middle of the taller fronts
      if (st.escape && n >= 2 && lod < 2) { const s = path.map((p, i) => i + 1 < path.length ? [p[0], path[i + 1][0], p[1], path[i + 1][1]] : null).filter(q => q && q[2] === 0 && q[3] === 0 && q[1] - q[0] > 1.6).sort((p, q) => abs(p[0] + p[1] - L) - abs(q[0] + q[1] - L))[0], z0 = s ? 0 : bays[0] ? bays[0][2] : 0, [a, c] = s || (bays[0] ? [bays[0][0] + .5, bays[0][1] - .5] : [L / 2 - 1.4, L / 2 + 1.4]), m = (a + c) / 2, w = min(1.5, (c - a) / 2 - .1), p = k.paint; p.tint(st.iron || '#26282a');
        for (let q = 0; q < n; q++) { const y = y1 + q * f + .55, z = z0 + 1; p.box(m - w, y - .05, z0, m + w, y, z, ''); for (const h of [.45, .9]) { p.bar([m - w, y + h, z], [m + w, y + h, z], .035); for (const x of [m - w, m + w]) p.bar([x, y + h, z0], [x, y + h, z], .035); } for (let i = 0; i <= (lod ? 4 : 10); i++) { const x = m - w + 2 * w * i / (lod ? 4 : 10); p.bar([x, y, z], [x, y + .9, z], .022); } if (q + 1 < n) { const o = q % 2 ? -1 : 1; for (const zz of [z0 + .35, z0 + .8]) p.bar([m - w * .75 * o, y, zz], [m + w * .6 * o, y + f, zz], .05); if (!lod) for (let i = 1; i < 9; i++) p.bar([m + w * lerp(-.75, .6, i / 9) * o, y + f * i / 9, z0 + .35], [m + w * lerp(-.75, .6, i / 9) * o, y + f * i / 9, z0 + .8], .03); } } p.bar([m + w * .5, y1 - 1.7, z0 + .9], [m + w * .5, y1 + .55, z0 + .9], .04); p.bar([m + w * .5 - .42, y1 - 1.7, z0 + .9], [m + w * .5 - .42, y1 + .55, z0 + .9], .04); }
      if (lod < 1 && !big) { k.paint.tint(st.col, .82); k.paint.bar([L - .14, g(L) + .1, .06], [L - .14, top - .5, .06], .075); }
      // a strip of garden where the house stands back from the pavement
      let set = 0; while (set < 6 && k.surf(...at(L / 2, set + .3)) === 0) set += .25; if (set > 1.1 && set < 6 && lod < 2 && !big) for (let u = .5; u < L - .3; u += .75) if (!ops.some(o => u > o.a - .35 && u < o.b + .35)) { const p = at(u, min(set - .45, .55 + R() * .7)); k.bushes.push([p[0], k.H(...p) + .1, p[1], .38 + R() * .28, R()]); }
      if (st.extra) st.extra(k, { L, y1, f, n, top, g, lo, hi, path, st, lod, mould, board, light, at });
    });
  }

  // a side or a back: plain boards or render, a few windows where they can be seen
  function side(k, b, e, st) {
    const r = b.ring, A = r[e], B = r[(e + 1) % r.length], L = hypot(A[0] - B[0], A[1] - B[1]); if (L < .05) return; const tx = (A[0] - B[0]) / L, tz = (A[1] - B[1]) / L, y0 = min(k.H(...A), k.H(...B), b.g) - 1.2, s = k[st.skin === 'scallop' ? 'siding' : st.skin], party = b.e[e] === 'p' && b.top - b.g < 34, mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, d = min(...k.eyes.map(q => hypot(q[0] - mx, q[1] - mz))), R = K.rng(b.i * 131 + e);
    frame(B[0], 0, B[1], tx, tz, () => { s.tint(st.col, party ? .93 : .97); wall(s, 0, L, y0, b.top);
      if (party && L > 5 && d < 170 && b.top - b.g > 9) { const p = [mx - tz * .9, mz + tx * .9], q = k.house(p[0], p[1]) || k.house(mx - tz * 2.2, mz + tx * 2.2), over = q ? q.top : b.g, m = floor(L / 4.6); if (b.top - over > 4.2) for (let y = b.top - 2.5; y > over + 1; y -= st.floor) for (let i = 0; i < m; i++) if (R() < .72) light(k, { ...st, hood: 0 }, 'plain', (i + .5) * L / m, y, .8, 1.35, d < 60 ? .7 : 1); }
      if (party || L < 2.2 || d > (st.type === 'tower' ? 900 : 330) || !k.eyes.some(q => (q[0] - mx) * -tz + (q[1] - mz) * tx > 0)) { if (!party && L > 1) { k.trim.tint(st.trim, .95); mould(k.trim, [[0, 0], [L, 0]], b.top - .12, [[.02, 0], [.1, .04], [.1, .16], [-.15, .17]], false); } return; }
      const n = max(1, round((b.top - b.g - 1) / st.floor)), f = (b.top - b.g - .8) / n, big = st.type === 'grand' || st.type === 'tower', m = floor(L / (big ? st.gap : 3.3)), lod = d < 45 ? .7 : d < 150 ? 1 : 2; for (let q = 0; q < n; q++) for (let i = 0; i < m; i++) { const x = (i + .5) * L / m, y = b.g + .4 + q * f + 1, w = big ? st.w : .85 + .4 * R(), wx = B[0] + tx * x - tz * .4, wz = B[1] + tz * x + tx * .4; if (y < k.H(wx, wz) + .8 || !big && R() < .2) continue; light(k, { ...st, hood: 0 }, st.win === 'sash' ? ['sash', 'plain', 'blind'][floor(R() * 3)] : st.win, x, y, w, min(f - 1.3, 1.6), lod); }
      k.trim.tint(st.trim, .95); mould(k.trim, [[0, 0], [L, 0]], b.top - .12, [[.02, 0], [.1, .04], [.1, .16], [-.15, .17]], false); });
  }

  // the roof: a gable or a hip over the house's box where the survey finds a peak, else gravel with a hatch or a vent
  function roof(k, b, st) {
    const r = b.ring, rise = b.peak - b.top, e = b.e.indexOf('f'), R = K.rng(b.i * 77 + 1); let cap = false;
    // a hip that follows any outline: the ring drawn in and up, step by step
    if (st.roof === 'ring') { const s = k.slate || k.roof; let a = r, y = b.top + .1; for (let i = 0; i < 40; i++) { const n = LONDON.inset(a, .45); if (!n || n.length !== a.length || LONDON.area(n) < 5) break; s.tint(st.roofCol, .94 + .12 * hash(i)); const Y = y + (st.pitch || .4); a.forEach((p, j) => { const q = (j + 1) % a.length; s.quad([a[q][0], y, a[q][1]], [p[0], y, p[1]], [n[j][0], Y, n[j][1]], [n[q][0], Y, n[q][1]]); }); a = n; y = Y; } s.flat(a, y); return; }
    if (rise > 1.2 && rise < 7 && b.area < 420 && b.top - b.g < 15 && st.roof !== 'flat' && st.cornice !== 'tile' && !(st.type === 'apartment' || st.type === 'stucco' || st.type === 'modern' || st.type === 'grand') || st.roof === 'hip' || st.roof === 'gable') {
      const i = max(0, e), A = r[i], B = r[(i + 1) % r.length], L = hypot(A[0] - B[0], A[1] - B[1]), tx = (A[0] - B[0]) / L, tz = (A[1] - B[1]) / L, U = r.map(p => (p[0] - B[0]) * tx + (p[1] - B[1]) * tz), W = r.map(p => (p[0] - B[0]) * -tz + (p[1] - B[1]) * tx), u0 = min(...U), u1 = max(...U), w0 = min(...W), w1 = max(...W);
      if (b.area > .7 * (u1 - u0) * (w1 - w0)) { cap = true; const y = b.top - .1, h = min(rise + .2, (u1 - u0) * .62), o = .32, hip = st.roof === 'hip' || st.roof !== 'gable' && R() < .35, c = (u0 + u1) / 2, half = (u1 - u0) / 2 + o, q = hip ? min(half * .9, (w1 - w0) / 2) : -o + .02, dy = o / half * h, s = k.slate || k.roof; s.tint(st.roofCol || ['#5d5a57', '#6b6259', '#77706a', '#4f5254', '#7b5d4e'][floor(R() * 5)]);
        frame(B[0], 0, B[1], tx, tz, () => { const a = w0 - o, z = w1 + o; s.quad([u0 - o, y - dy, a], [u0 - o, y - dy, z], [c, y + h, hip ? z - q - o : z], [c, y + h, hip ? a + q + o : a]); s.quad([u1 + o, y - dy, z], [u1 + o, y - dy, a], [c, y + h, hip ? a + q + o : a], [c, y + h, hip ? z - q - o : z]);
          { const v = Math.max(w1 - w0 > 1 ? w1 - .02 : w1, a), f = hip ? null : 1, t = k.trim.tint(st.trim, .86); if (f) { t.quad([c, y + h - .02, v], [c, y + h - .02, z], [u0 - o, y - dy - .02, z], [u0 - o, y - dy - .02, v]); t.quad([c, y + h - .02, z], [c, y + h - .02, v], [u1 + o, y - dy - .02, v], [u1 + o, y - dy - .02, z]); } s.tint(st.roofCol || '#5f5b57'); }
          if (hip) { s.tri([u0 - o, y - dy, z], [u1 + o, y - dy, z], [c, y + h, z - q - o]); s.tri([u1 + o, y - dy, a], [u0 - o, y - dy, a], [c, y + h, a + q + o]); } else { const g = k[st.type === 'victorian' && st.skin === 'siding' ? 'scallop' : st.skin].tint(st.col, .97); g.tri([u0, y, w1], [u1, y, w1], [c, y + h - dy, w1]); g.tri([u1, y, w0], [u0, y, w0], [c, y + h - dy, w0]); k.trim.tint(st.trim); for (const s of [0, 1]) { const p = [s ? u1 + o : u0 - o, y - dy - .02, z - .05], t = [c, y + h - .02, z - .05]; k.trim.bar(p, t, .1, .26); } if (b.d < 150) light(k, st, 'plain', c, y + h * .22, min(.9, half * .3), h * .32, b.d < 60 ? 0 : 1); }
          k.trim.tint(st.trim, .9); k.trim.quad([u0 - o, y - dy - .01, w0], [u1 + o, y - dy - .01, w0], [u1 + o, y - dy - .01, w1 + o], [u0 - o, y - dy - .01, w1 + o]); }); }
    }
    if (!cap) { k.roof.tint(['#8d8983', '#a29e97', '#76726c', '#b6b2ab'][floor(R() * 4)]); k.roof.flat(r, b.top - .04); if (b.area > 60 && b.d < 260) { const i = max(0, e), A = r[i], B = r[(i + 1) % r.length], L = hypot(A[0] - B[0], A[1] - B[1]), s = [(A[0] - B[0]) / L, (A[1] - B[1]) / L], x = b.x, z = b.z; if (k.house(x, z) === b) frame(x, b.top, z, s[0], s[1], () => { k.trim.tint('#b7b2a8'); k.trim.box(-1.3, -.1, -1.6, 1.3, 2.3, 1.1); k.metal.tint('#8f9294'); k.metal.box(2, -.1, -.4, 2.5, .9, .1); k.metal.turn(-2.2, .8, [[.1, -.1], [.1, .8], [.18, .82], [.18, .95], [0, 1]], 7); }); } }
  }

  // o.skip: the numbers of the buildings a place models itself
  SF.houses = (k, o = {}) => {
    k.gates = []; k.bushes = k.bushes || []; const skip = new Set([...(o.skip || []), ...(k.done || [])]); let n = 0;
    for (const b of k.B) { if (skip.has(b.i)) continue; n++; let L = 0; [...b.e].forEach((c, i) => { if (c === 'f') { const p = b.ring[i], q = b.ring[(i + 1) % b.ring.length]; L = max(L, hypot(p[0] - q[0], p[1] - q[1])); } }); const st = b.dress = dress(k, b, L); if (st.none) continue; [...b.e].forEach((c, i) => c === 'f' && st.fronts !== 0 ? front(k, b, i, st) : side(k, b, i, st)); roof(k, b, st); }
    // where a garage door faces a kerb within reach, the kerb is dropped for it
    for (const [x, z, nx, nz, w] of k.gates) for (let d = 1; d < 9; d += .2) if (k.surf(x + nx * d, z + nz * d) === 2) { if (d > 1.4) k.mouths.push({ x: x + nx * (d - .1), z: z + nz * (d - .1), nx, nz, tx: -nz, tz: nx, w }); break; }
    k.sum.houses = n;
  };
  SF.build = { mould, board, wall, recess, light, front, side, roof, PAINT, PLASTER, STONE, BRICK, CORNICE };
})();
