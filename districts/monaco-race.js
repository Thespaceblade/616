// 616 | Monaco dressed for a Grand Prix: the track on the real racing line, its kerbs, marks, guardrails and catch fencing, the harbour
// grandstand, the terraces by the pool, lamps, flags, yachts and the people. Stands on districts/monaco.js.
//   const r = MONACO_RACE.build(k, { at })   everything; r.lane is the stretch from the Tabac corner to the pool as MONACO.line gives it
//   r.W(s, o, y) -> Vector3                  a point s metres along that stretch, o metres right of the racing line (looking south the
//                                            harbour is at o < 0 and the stand at o > 0), y above the asphalt
//   r.top(x, z)                              the height of the asphalt there, which is crowned
//   r.ry(s, turn)                            the heading that faces down the track there, turned
//   r.crowd(list), r.man(o)                  spectators: [{ x, y, z, ry, near }]; one of them as geometry
// What stands where on a race weekend is judged from photographs in words and from the film; the line, the quay and the pool are mapped.
// No sponsor's name or mark: the hoardings are plain colours.
window.MONACO_RACE = (() => {
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, round, pow } = Math, { line, ribbon, QUAY, hash } = MONACO, { lerp, clamp, small, aged } = LONDON.parts, { wind } = LONDON;
  const Y = QUAY + .06, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // the asphalt's edges: wider between the corners than on the day, so that it reads as in the film
  const LEFT = p => -lerp(5.2, 7.2, ss(-92, -70, p.z) * (1 - ss(2, 20, p.z))), RIGHT = p => lerp(5.2, 8.6, ss(-92, -70, p.z) * (1 - ss(-2, 16, p.z)));

  function build(k, o = {}) {
    const P = k.lap, i0 = P.findIndex(p => abs(p[0] - 26.3) < .3 && abs(p[1] + 139.6) < .3), i1 = P.findIndex(p => abs(p[0] + 18.4) < .3 && abs(p[1] - 162.9) < .3), run = P.slice(min(i0, i1), max(i0, i1) + 1); if (run[0][1] > run[run.length - 1][1]) run.reverse(); const lane = line(run, 2);
    const at = s => { const u = clamp(s / 2, 0, lane.length - 1.001), i = floor(u), f = u - i, a = lane[i], b = lane[i + 1], m = {}; for (const n of ['x', 'z', 'tx', 'tz', 'rx', 'rz', 's']) m[n] = lerp(a[n], b[n], f); return m; };
    const r = { k, lane, at, LEFT, RIGHT, Y, W: (s, u, y = 0) => { const p = at(s); return new T.Vector3(p.x + p.rx * u, Y + y, p.z + p.rz * u); }, ry: (s, t = 0) => { const p = at(s); return atan2(p.tx, p.tz) + t; }, top: (x, z) => { let b = lane[0], d = 1e9; for (const p of lane) { const e = hypot(p.x - x, p.z - z); if (e < d) { d = e; b = p; } } const u = (x - b.x) * b.rx + (z - b.z) * b.rz, n = clamp((u - LEFT(b)) / (RIGHT(b) - LEFT(b)), 0, 1); return Y + .035 * (1 - (2 * n - 1) ** 2); }, sOf: z => lane.reduce((b, p) => abs(p.z - z) < abs(b.z - z) && p.z < 14 ? p : b, lane[0]).s };
    r.crowd = l => crowd(k, l); r.man = man;
    track(r); rails(r); const people = []; stand(r, people); terraces(r, people); lamps(r); yachts(r, people); crowd(k, people.filter(p => !(o.clear && o.clear(p)))); marshals(r); r.people = people.length; return r;
  }

  // ---------------------------------------------------------------- the track
  function track(r) {
    const { k, lane } = r, N = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1], P = [], U = [], C = [], c = new T.Color(), a = new T.Color('#75766f'), b = new T.Color('#4d4e4d'), e = new T.Color('#86857b');
    const col = (p, u, w) => { const g = Math.exp(-(((u + .6 + 1.4 * sin(p.s * .012)) / 1.9) ** 2)); c.copy(a).lerp(b, g * .72).lerp(e, ss(.82, 1, abs(w * 2 - 1)) * .5); return c; };
    for (let i = 0; i + 1 < lane.length; i++) for (let j = 0; j + 1 < N.length; j++) { const v = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]].map(([m, n]) => { const p = lane[m], u = lerp(LEFT(p), RIGHT(p), N[n]), q = col(p, u, N[n]); return [p.x + p.rx * u, Y + .035 * (1 - (2 * N[n] - 1) ** 2), p.z + p.rz * u, q.r, q.g, q.b]; });
      for (const n of [0, 1, 2, 1, 3, 2]) { const q = v[n]; P.push(q[0], q[1], q[2]); U.push(q[0] / 8, q[2] / 8); C.push(q[3], q[4], q[5]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const map = MONACO.asphalt(), m = new T.Mesh(g, aged(K.mat({ map, vertexColors: true, roughness: .92, ...(small() ? {} : { bumpMap: map, bumpScale: .012 }) }), .22)); m.receiveShadow = true; m.name = 'Track'; m.userData.keep = true; k.S.add(m);
    // white lines: an edge line each side, and the broken lane marks of the street under the race
    const pt = k.marks, mark = (s0, s1, u, w, tint = '#c4c3bb') => { const L = []; for (let s = s0; s <= s1 + .01; s += min(1, (s1 - s0) / 2)) L.push(r.at(s)); pt.tint(tint); ribbon(pt, L, [u - w / 2, Y + .045], [u + w / 2, Y + .045]); }, end = lane.length * 2 - 4;
    const last = r.sOf(8); for (let s = 20; s < last; s += 6.4) { mark(s, s + 2.9, -2.9, .19); mark(s + 1.7, s + 4.7, 2.6, .19); }
    for (let s = 34; s < last; s += 9) mark(s, s + 2.2, 5.5, .13, '#cfcec5');
    const L = lane.filter(p => p.s > 4 && p.s < end); pt.tint('#cbcac2'); ribbon(pt, L, [p => LEFT(p) + .3, Y + .02], [p => LEFT(p) + .42, Y + .02]); ribbon(pt, L, [p => RIGHT(p) - .42, Y + .02], [p => RIGHT(p) - .3, Y + .02]);
    // kerbs on the apex of the corner and through the chicane
    const kerb = (s0, s1, side, two) => { for (let s = s0; s < s1; s += 1) { const q = [r.at(s), r.at(s + 1)], n = round(s) % 2; pt.tint(n ? '#e9e6dd' : two); const E = side < 0 ? LEFT : RIGHT, A = p => E(p) - side * .05, B = p => E(p) - side * .85; side < 0 ? ribbon(pt, q, [A, Y + .09], [B, Y + .035]) : ribbon(pt, q, [B, Y + .035], [A, Y + .09]); } };
    const s15 = r.sOf(12); kerb(46, 74, 1, '#b8322c'); kerb(s15 + 2, s15 + 20, -1, '#b8322c'); kerb(s15 + 24, s15 + 44, 1, '#2f5d9e'); 
    // the rest of the lap: a strip of asphalt on the mapped line with a low rail on either side
    const all = line(k.lap.concat([k.lap[0]]), 4), near = all.filter(p => !lane.some(q => hypot(q.x - p.x, q.z - p.z) < 5)), runs = []; for (const p of near) { const l = runs[runs.length - 1]; if (l && hypot(l[l.length - 1].x - p.x, l[l.length - 1].z - p.z) < 6) l.push(p); else runs.push([p]); }
    for (const l of runs) { if (l.length < 3) continue; const h = p => max(k.H(p.x + p.rx * 0, p.z), QUAY) + .16; k.road.tint('#6a6a68'); ribbon(k.road, l, [-5, h], [5, h]); k.rail.tint('#8fa79c'); for (const s of [-5.4, 5.4]) for (const [a, b] of [[.25, .55], [.62, .92]]) ribbon(k.rail, l.filter((p, i) => i % 2 === 0 || i === l.length - 1), [s, p => h(p) + a], [s + .02, p => h(p) + b]); }
  }

  // ---------------------------------------------------------------- guardrails, the harbour wall, catch fencing
  // Three W-beams one on another on steel posts, painted green as in the film.
  const BEAM = [[0, 0], [.05, .035], [.05, .1], [0, .155], [.05, .21], [.05, .275], [0, .31]];
  function armco(k, L, off, side, o = {}) {
    const col = o.col || '#5d8c7b', step = o.step || 2; for (let j = 0; j < (o.rows || 3); j++) { const y0 = Y + .12 + j * .335; for (let i = 0; i + 1 < BEAM.length; i++) { k.rail.tint(col, [1.12, .92, .78, .84, 1.06, .74][i]); const [a, ya] = BEAM[i], [b, yb] = BEAM[i + 1]; ribbon(k.rail, L, [p => off(p) - side * a, y0 + ya], [p => off(p) - side * b, y0 + yb]); } }
    k.metal.tint('#7d8584'); for (let i = 0; i < L.length; i += step) { const p = L[i], u = off(p) + side * .1; k.metal.at(p.x + p.rx * u, Y - .05, p.z + p.rz * u, atan2(p.tx, p.tz), s => s.box(-.06, 0, -.05, .06, 1.12, .05)); if (i % 4 === 0) for (let j = 0; j < 3; j++) { const v = off(p) - side * .06; k.metal.at(p.x + p.rx * v, Y + .26 + j * .335, p.z + p.rz * v, atan2(p.tx, p.tz), s => s.box(-.02, 0, -.09, .02, .03, .09, '')); } }
  }
  let link = null; const mesh = () => { if (link) return link; const c = K.cv(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.lineCap = 'square'; for (const [o, col] of [[1.6, 'rgba(40,44,44,.9)'], [0, 'rgba(206,212,210,1)']]) { g.strokeStyle = col; g.lineWidth = 5; const q = w / 4; for (let i = -4; i < 9; i++) { g.beginPath(); g.moveTo(i * q + o, 0); g.lineTo(i * q + w + o, w); g.moveTo(i * q + o, w); g.lineTo(i * q + w + o, 0); g.stroke(); } } }); link = K.tex(c, true); link.anisotropy = 8; return link; };
  function fence(k, L, off, side, h = 3.7) {
    const g = new LONDON.Solid(), prof = [[0, 1.05], [0, h - .5], [-.34, h + .05], [-.8, h + .36]]; g.tint('#ffffff'); k.metal.tint('#9aa3a2');
    for (let i = 0; i + 1 < prof.length; i++) { const [a, ya] = prof[i], [b, yb] = prof[i + 1]; for (let j = 0; j + 1 < L.length; j++) { const p = L[j], q = L[j + 1], P = (w, d, y) => { const u = off(w) + side * d; return [w.x + w.rx * u, Y + y, w.z + w.rz * u]; }; g.quad(P(p, a, ya), P(q, a, ya), P(q, b, yb), P(p, b, yb), [[p.s * 2.4, ya * 2.4], [q.s * 2.4, ya * 2.4], [q.s * 2.4, (ya + hypot(b - a, yb - ya)) * 2.4], [p.s * 2.4, (ya + hypot(b - a, yb - ya)) * 2.4]]); } }
    const at = (p, d, y) => { const u = off(p) + side * (d + .04); return [p.x + p.rx * u, Y + y, p.z + p.rz * u]; };
    for (let j = 0; j < L.length; j += 2) for (let i = 0; i + 1 < prof.length; i++) k.metal.bar(at(L[j], prof[i][0], i ? prof[i][1] : 0), at(L[j], prof[i + 1][0], prof[i + 1][1]), .075);
    for (const [d, y] of [[0, 1.5], [0, 2.3], [0, h - .5], [-.8, h + .36]]) for (let j = 0; j + 2 < L.length; j += 2) k.metal.bar(at(L[j], d, y), at(L[j + 2], d, y), .024);
    const m = g.mesh(K.mat({ map: mesh(), transparent: true, opacity: .95, depthWrite: false, side: T.DoubleSide, roughness: .5, metalness: .4 }), { cast: false, name: 'Catch fence' }); m.renderOrder = 3; m.userData.keep = true; m.userData.noContact = true; k.S.add(m);
  }
  function rails(r) {
    const { k, lane } = r, sEnd = r.sOf(13), R = p => RIGHT(p) + .55, right = lane.filter(p => p.s > 8 && p.s < sEnd + 46); armco(k, right, R, 1); fence(k, lane.filter(p => p.s > 30 && p.s < sEnd + 8), p => RIGHT(p) + .85, 1);
    // the harbour's low wall, white over pink, with the rail taking over beyond it towards the corner and the chicane
    const Lw = lane.filter(p => p.z > -84 && p.s < sEnd - 8), F = p => LEFT(p) - .45, s = k.stone, pl = k.plain;
    for (const [a, b, y0, y1, t] of [[F, p => F(p) - .42, 0, .74, '#dcc3b4']]) { pl.tint(t); ribbon(pl, Lw, [p => F(p), Y + y1], [p => F(p) + .001, Y + y0]); ribbon(pl, Lw, [p => F(p) - .421, Y + y0], [p => F(p) - .42, Y + y1]); }
    s.tint('#f2efe8'); ribbon(s, Lw, [p => F(p) + .06, Y + .92], [p => F(p) + .061, Y + .74]); ribbon(s, Lw, [p => F(p) - .48, Y + .92], [p => F(p) + .06, Y + .92]); ribbon(s, Lw, [p => F(p) - .481, Y + .74], [p => F(p) - .48, Y + .92]);
    for (const p of [Lw[0], Lw[Lw.length - 1]]) { s.at(p.x + p.rx * (F(p) - .21), Y, p.z + p.rz * (F(p) - .21), atan2(p.tx, p.tz), q => q.box(-.3, 0, -.3, .3, 1.05, .3)); }
    armco(k, lane.filter(p => p.s > 8 && p.z < -83), p => LEFT(p) - .55, -1); armco(k, lane.filter(p => p.s > sEnd - 9 && p.s < sEnd + 60), p => LEFT(p) - .55, -1);
    // plain hoardings on the rail, and tyres stacked where the track turns
    const hoard = (s0, s1, col) => { const L = lane.filter(p => p.s >= s0 && p.s <= s1); k.paint.tint(col); ribbon(k.paint, L, [p => R(p) - .09, Y + 1.12], [p => R(p) - .08, Y + .16]); };
    const a0 = r.sOf(-49); hoard(a0 + 7, a0 + 13, '#16211f'); hoard(a0 - 30, a0 - 18, '#e8e6de'); hoard(sEnd - 22, sEnd - 14, '#1f3f74'); hoard(sEnd - 12, sEnd - 4, '#e8e6de');
    k.paint.tint('#17181a'); for (let i = 0; i < 26; i++) { const p = r.at(sEnd + 4 + i * .72), u = RIGHT(p) + .05; for (let j = 0; j < 3; j++) k.paint.turn(p.x + p.rx * u, p.z + p.rz * u, [[.2, Y + j * .3], [.33, Y + .03 + j * .3], [.33, Y + .25 + j * .3], [.2, Y + .28 + j * .3]], 10); }
  }

  // ---------------------------------------------------------------- the grandstand on the harbour front, and the terraces by the pool
  function stand(r, people) {
    const { k } = r, s0 = 34, s1 = r.sOf(6), n = 18, O = p => RIGHT(p) + 4.2, D = .8, H0 = 1.35, UP = .42, L = r.lane.filter(p => p.s >= s0 && p.s <= s1), y = i => Y + H0 + i * UP;
    for (let i = 0; i < n; i++) { k.stone.tint(i % 2 ? '#b9bab6' : '#c6c6c1', .8); ribbon(k.stone, L, [p => O(p) + i * D, y(i)], [p => O(p) + (i + 1) * D, y(i)]); k.stone.tint('#8e908d', .8); ribbon(k.stone, L, [p => O(p) + i * D, y(i)], [p => O(p) + i * D + .001, y(i) - UP]); k.paint.tint('#3f6f8f'); ribbon(k.paint, L, [p => O(p) + i * D + .46, y(i) + .4], [p => O(p) + i * D + .78, y(i) + .4]); }
    k.paint.tint('#274a43'); ribbon(k.paint, L, [p => O(p) - .02, y(0) + .95], [p => O(p) - .019, Y - .06]); k.paint.tint('#d9d8d0'); ribbon(k.paint, L, [p => O(p) - .03, y(0) + 1.02], [p => O(p) + .04, y(0) + 1.02]);
    const B = p => O(p) + n * D, top = y(n - 1); k.paint.tint('#d5d3ca'); ribbon(k.paint, L, [p => B(p) + .001, Y - 1], [B, top + 1.2]); ribbon(k.paint, L, [B, top + 1.2], [p => B(p) - .001, top]);
    for (const p of [L[0], L[L.length - 1]]) { const g = i => [p.x + p.rx * (O(p) + i), p.z + p.rz * (O(p) + i)], q = p === L[0], [a, b] = [g(0), g(n * D)]; k.paint.tint('#c9c7bf'); const f = [[a[0], Y - .1, a[1]], [b[0], Y - .1, b[1]], [b[0], top + 1.2, b[1]], [a[0], y(0) + .95, a[1]]]; k.paint.quad(...f); k.paint.quad(...f.slice().reverse()); }
    k.metal.tint('#a7adab'); for (let j = 0; j < L.length; j += 3) { const p = L[j], P = (u, v) => [p.x + p.rx * (O(p) + u), v, p.z + p.rz * (O(p) + u)]; k.metal.bar(P(n * D + .1, Y - 1), P(n * D + .1, top + 1.1), .09); if (j % 6 === 0) k.metal.bar(P(n * D + 1.6, Y - 1), P(n * D + .1, top), .07); }
    // flagpoles along the back, white flags as in the film with Monaco's red and white between them
    for (let j = 3; j < L.length; j += 6) { const p = L[j], u = B(p) + .4; flag(k, p.x + p.rx * u, top, p.z + p.rz * u, 6.2, j % 12 === 3 ? 0 : 1, j); }
    const R = K.rng(616); for (let i = 0; i < n; i++) for (let s = s0 + .6; s < s1 - .4; s += .54) { const a = (s - s0) % 15; if (a < 1.1 || R() < .07) continue; const p = r.at(s + (R() - .5) * .14), u = O(p) + (i + .3) * D; people.push({ x: p.x + p.rx * u, y: y(i), z: p.z + p.rz * u, ry: atan2(-p.rx, -p.rz) + (R() - .5) * .9, r: R(), s, i }); }
  }
  function flag(k, x, y, z, h, white, seed) {
    k.metal.tint('#dfe2e0'); k.metal.turn(x, z, [[.05, y], [.03, y + h], [0, y + h + .05]], 6); const w = 1.7, d = .95, N = 7, P = (i, v) => { const u = i / N; return [x + .05 + u * w * .82, y + h - .12 - v * d - u * u * .28, z + .24 * sin(u * 5 + seed) * u + u * w * .35]; };
    for (let i = 0; i < N; i++) for (const [a, b, c] of white ? [[0, 1, '#f1f0ea']] : [[0, .5, '#c8232c'], [.5, 1, '#f1f0ea']]) { k.cloth.tint(c); k.cloth.quad(P(i, b), P(i + 1, b), P(i + 1, a), P(i, a)); }
  }
  // The pool's buildings face the chicane: a long low block with a band of glass and people on its roof and before it, and a taller one
  // of open terraces beside it. Their place is the mapped pool's; their shape is judged from the film.
  function terraces(r, people) {
    const { k } = r, R = K.rng(77), p = k.plain, g = k.glass, put = (x, y, z) => people.push({ x, y, z, ry: PI + (R() - .5) * .8, r: R(), far: 1 }), st = k.stone;
    const block = (x0, x1, z0, z1, floors, fh, tint) => { const y0 = QUAY; p.tint(tint); p.box(x0, y0, z0 + 1.6, x1, y0 + floors * fh, z1); for (let f = 0; f < floors; f++) { const y = y0 + f * fh; g.tint('#23303a'); g.box(x0 + .5, y + 1, z0 + 1.5, x1 - .5, y + fh - .5, z0 + 1.62, ''); p.tint('#ece6d8'); for (let x = x0; x <= x1 + .01; x += (x1 - x0) / round((x1 - x0) / 3.6)) p.box(x - .14, y, z0 + 1.3, x + .14, y + fh, z0 + 1.7, ''); p.box(x0 - .3, y + fh - .3, z0 - .2, x1 + .3, y + fh, z0 + 1.7, ''); p.box(x0 - .3, y + fh, z0 - .2, x1 + .3, y + fh + .95, z0 - .05, ''); for (let x = x0 + .4; x < x1; x += .62) if (R() < .82) put(x + R() * .3, y + fh, z0 + .3); if (f === floors - 1) for (let q = 0; q < 3; q++) for (let x = x0 + .4; x < x1; x += .62) if (R() < .6) put(x + R() * .3, y + fh, z0 + 1.2 + q * .9); } p.tint('#cfc8ba'); p.box(x0, y0 + floors * fh, z0 - .2, x1, y0 + floors * fh + .02, z1); };
    block(-90, -57, 62, 72, 2, 3.5, '#e2d6bf'); block(-112, -91.5, 58, 72, 4, 3.3, '#d9ccb4');
    // the low stand before it, on the outside of the chicane
    for (let i = 0; i < 8; i++) { const z = 46 + i * .85, y = QUAY + 1 + i * .42; st.tint(i % 2 ? '#b4b5b0' : '#c3c3be', .85); st.box(-97, QUAY, z, -58, y, z + .85); for (let x = -96.6; x < -58.4; x += .56) if (R() < .9 && abs((x + 96.6) % 13) > 1) put(x + R() * .1, y, z + .3); } k.paint.tint('#274a43'); k.paint.box(-97.1, QUAY, 45.85, -57.9, QUAY + 1.9, 45.98, '');
    for (let i = 0; i < 9; i++) flag(k, -96 + i * 4.6, QUAY + 7, 66, 9.5, i % 4 !== 1, i * 2.2);
  }

  // ---------------------------------------------------------------- lamps with their globes, along the harbour wall
  function lamps(r) {
    const { k } = r, ball = (x, y, z, q) => { k.paint.tint('#f4f3ee'); const pf = []; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + i / 8 * PI; pf.push([max(0, cos(a) * q), y + sin(a) * q]); } k.paint.turn(x, z, pf, 14); };
    for (let s = 24, i = 0; s < r.sOf(4) + 1; s += 19, i++) { const p = r.at(s), u = LEFT(p) - 1.15, x = p.x + p.rx * u, z = p.z + p.rz * u, y = QUAY; k.paint.tint('#dfe0dc'); k.paint.turn(x, z, [[.2, y], [.2, y + .5], [.1, y + .75], [.075, y + 5.6], [.05, y + 6.1]], 10); ball(x, y + 6.35, z, .27); for (const [h, d] of [[4.6, 1], [4.6, -1], [3.5, 1]]) { const X = x + p.tx * d * .5, Z = z + p.tz * d * .5; k.paint.tint('#dfe0dc'); k.paint.bar([x, y + h - .2, z], [X, y + h - .2, Z], .05); ball(X, y + h, Z, .22); } }
  }

  // ---------------------------------------------------------------- yachts, moored stern-to
  // Its own frame: the stern at z = 0, the bow at z = L, the water at y = 0. Gives back where people can stand: [x, y, z] in the world.
  function yacht(k, x, z, ry, L, seed, sail) {
    const pt = k.paint, gl = k.glass, set = [pt, gl, k.metal, k.stone], M = new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z), old = set.map(s => s.m), spots = [], h1 = hash(seed), h2 = hash(seed * 7 + 2); set.forEach(s => s.m = M);
    const w = L * (sail ? .125 : .108), H = sail ? 1.25 : L * .07 + .75, hull = h1 < .22 ? '#1d2c44' : h1 > .9 ? '#5b636b' : '#f3f3f0', white = '#f6f5f1', N = 16;
    // a face turned to look away from the middle line of the boat
    const face = (S, a, b, c, d) => { const n = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]), mx = (a[0] + b[0] + c[0] + d[0]) / 4, mz = (a[2] + b[2] + c[2] + d[2]) / 4 - L * .4; n * mx * 9 + nz * mz / 9 >= 0 ? S.quad(a, b, c, d) : S.quad(d, c, b, a); };
    // hull: widest a third of the way along, flared at the bow, with a sheer that rises to the stem; boot stripe, a line of ports, the deck
    const beam = u => w * (u < .5 ? .93 + .07 * sin(u * PI) : pow(max(0, 1 - ((u - .5) / .5) ** 2.3), .72)), top = u => H * (1 + .42 * u * u * u + .06 * (1 - u)), stem = (u, k0) => u * L - (1 - k0) * u ** 6 * L * .075;
    const HL = [[-.5, .74, '#7a2626'], [.22, .86, '#7a2626'], [.34, .88, hull === '#f3f3f0' ? '#24344c' : '#e9e9e6'], [.6, .95, hull], [1, 1, hull]], at = (u, l) => { const [f, b] = HL[l], y = l < 2 ? f : lerp(.34, top(u), (l - 2) / 2 * (l === 3 ? .92 : 1)); return [beam(u) * b, y, stem(u, l / 4)]; };
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; for (const e of [1, -1]) { const m = v => [v[0] * e, v[1], v[2]]; for (let l = 0; l < 4; l++) { pt.tint(HL[l + 1][2]); face(pt, m(at(a, l)), m(at(b, l)), m(at(b, l + 1)), m(at(a, l + 1))); } if (!sail && i > 1 && i < 11) { gl.tint('#10171e'); const o = [.012 * e, 0, 0], q = (u, f) => { const c = at(u, 3), d = at(u, 4); return [lerp(c[0], d[0], f) * e + o[0], lerp(c[1], d[1], f), lerp(c[2], d[2], f)]; }; face(gl, q(a + .012, .05), q(b - .012, .05), q(b - .012, .42), q(a + .012, .42)); } }
      k.stone.tint(sail ? '#b08f62' : '#b59a74'); k.stone.quad([-beam(b), top(b), stem(b, 1)], [beam(b), top(b), stem(b, 1)], [beam(a), top(a), stem(a, 1)], [-beam(a), top(a), stem(a, 1)]);
      if (i > 5) for (const e of [1, -1]) { const p = [beam(a) * e * .97, top(a), stem(a, 1)], q = [beam(b) * e * .97, top(b), stem(b, 1)]; k.metal.tint('#dfe3e4'); k.metal.bar([p[0], p[1] + .8, p[2]], [q[0], q[1] + .8, q[2]], .035); if (i % 2) k.metal.bar(p, [p[0], p[1] + .8, p[2]], .03); } }
    pt.tint(hull); pt.quad([w * .93, -.4, 0], [-w * .93, -.4, 0], [-w * .93, top(0), 0], [w * .93, top(0), 0]); k.stone.tint('#b59a74'); k.stone.box(-w * .8, .1, -1.1, w * .8, .32, .02, '');      // the bathing platform
    if (sail) {
      const c = L * .46, mast = L * 1.18; pt.tint(white); pt.box(-w * .5, H, L * .28, w * .5, H + .5, L * .6, ''); gl.tint('#18222b'); gl.box(-w * .51, H + .14, L * .32, w * .51, H + .36, L * .57, ''); k.metal.tint('#e3e6e6'); k.metal.turn(0, c + L * .12, [[.11, H], [.08, H + mast], [0, H + mast + .1]], 6); const m = c + L * .12; k.metal.bar([0, H + 1.5, m], [0, H + 1.4, L * .16], .08); pt.tint(h2 > .5 ? '#24344c' : '#e8e4d8'); pt.box(-.16, H + 1.52, L * .18, .16, H + 1.86, m - .2, '');
      k.metal.tint('#aab0b2'); for (const [X, Z] of [[0, L * .97], [0, .2], [w * .9, m], [-w * .9, m]]) k.metal.bar([X, H + .1, Z], [0, H + mast * .98, m], .018); for (const f of [.4, .7]) k.metal.bar([-w * .5, H + mast * f, m], [w * .5, H + mast * f, m], .035); spots.push([0, H, L * .14], [w * .4, H, L * .2]);
    } else {
      // the decks, each shorter and narrower than the one below, rounded and raked in front, open aft under the deck above
      const tiers = L > 33 ? 3 : 2, plan = (v, a, b, e = 0) => { const n = (b - a) * .3; return [[-v, a], [v, a], [v, b - n], [v * .88, b - n * .42], [v * .52, b - n * .08], [0, b], [-v * .52, b - n * .08], [-v * .88, b - n * .42], [-v, b - n]].map(([X, Z]) => [X, Z - e * (Z > b - n - .01 ? 1 : 0)]); };
      const wall = (S, A, B, y0, y1) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; S.quad([A[j][0], y0, A[j][1]], [A[i][0], y0, A[i][1]], [B[i][0], y1, B[i][1]], [B[j][0], y1, B[j][1]]); } }, lid = (S, A, y) => { const c = A.reduce((o, p) => [o[0] + p[0] / A.length, o[1] + p[1] / A.length], [0, 0]); A.forEach((p, i) => { const q = A[(i + 1) % A.length]; S.tri([p[0], y, p[1]], [c[0], y, c[1]], [q[0], y, q[1]]); }); };
      let y = H * 1.05; for (let t = 0; t < tiers; t++) {
        const last = t === tiers - 1, a = L * (.2 + t * .055), b = L * (.74 - t * .125), v = w * (.8 - t * .13), h = last ? 1.15 : 2.35, over = L * .11;
        if (last) { pt.tint(white); wall(pt, plan(v, a, b), plan(v, a, b, .25), y, y + .7); gl.tint('#1a242c'); wall(gl, plan(v * .98, b - 1.2, b, .3), plan(v * .9, b - 1.2, b, .8), y + .7, y + 1.2); for (const e of [-1, 1]) { pt.tint('#d8c9ab'); pt.box(e * v * .72 - .42, y, a + .7, e * v * .72 + .42, y + .45, b - 2, ''); } spots.push([v * .2, y, a + 1.2], [-v * .3, y, a + 2.6]);
          // the arch with its radar domes
          pt.tint(white); const m = lerp(a, b, .34); for (const e of [-1, 1]) { const q = (X, Y1, Z) => [e * X, Y1, Z]; for (const [d0, d1] of [[0, .7]]) { face(pt, q(v * .98, y + .5, m + d0), q(v * .98, y + .5, m + d1 + .5), q(v * .8, y + 2.5, m - .5 + d1), q(v * .8, y + 2.5, m - .7)); face(pt, q(v * .9, y + .5, m + d1 + .5), q(v * .9, y + .5, m), q(v * .72, y + 2.5, m - .7), q(v * .72, y + 2.5, m - .5 + d1)); } } pt.box(-v * .82, y + 2.42, m - .85, v * .82, y + 2.62, m + .3, ''); for (const e of [-.5, .5]) pt.turn(e * v, m - .2, [[.05, y + 2.6], [.34, y + 2.72], [.36, y + 2.95], [.22, y + 3.18], [0, y + 3.24]], 10); k.metal.tint('#dfe3e4'); k.metal.bar([0, y + 2.6, m - .3], [0, y + 4.6, m - .6], .05); break; }
        pt.tint(white); wall(pt, plan(v, a, b), plan(v, a, b, .15), y, y + .72); gl.tint('#121a21'); wall(gl, plan(v * .985, a + .1, b, .2), plan(v * .97, a + .1, b, .95), y + .72, y + 1.75); pt.tint(white); wall(pt, plan(v, a, b, .95), plan(v, a, b, 1.15), y + 1.75, y + h); for (let i = 1; i < 6; i++) { const Z = lerp(a, b - (b - a) * .32, i / 6); for (const e of [-1, 1]) pt.box(min(e * v * .97, e * v * 1.004), y + .7, Z - .09, max(e * v * .97, e * v * 1.004), y + 1.78, Z + .09, ''); }
        // the deck above: past the walls all round and well out over the one below, on two posts, with a rail
        const D = plan(v * 1.12, a - over, b - .9), y1 = y + h; pt.tint(white); wall(pt, D, D, y1, y1 + .2); k.stone.tint('#bda27c'); lid(k.stone, D, y1 + .2); pt.tint('#d9d8d2'); lid(pt, D.slice().reverse(), y1); k.metal.tint('#dfe3e4'); for (const e of [-1, 1]) k.metal.bar([e * v, y, a - over + .5], [e * v, y1, a - over + .5], .07); for (let i = 0; i < D.length; i++) { const p = D[i], q = D[(i + 1) % D.length]; if (p[1] > lerp(a, b, .4) && q[1] > lerp(a, b, .4)) continue; k.metal.bar([p[0], y1 + 1.1, p[1]], [q[0], y1 + 1.1, q[1]], .035); gl.tint('#9fb4bd'); }
        spots.push([v * .5, y, a - over * .55], [-v * .4, y, a - over * .4], [v * .05, y1 + .2, a - over * .6], [-v * .6, y1 + .2, a - over * .5]); y = y1 + .2;
      }
    }
    // the ensign at the stern, fenders along the side
    k.metal.tint('#e6e8e8'); k.metal.bar([0, H, .15], [0, H + 2.4, -.5], .035); k.cloth.at(x, 0, z, ry, c => { for (const [f0, f1, col] of [[0, .5, '#c8232c'], [.5, 1, '#f1f0ea']]) { c.tint(col); const P = (u, v) => [u * .16 * sin(seed), H + 2.3 - v * .75 - u * .35, -.48 - u * 1.05]; for (const d of [0, 1]) d ? c.quad(P(0, f1), P(1, f1), P(1, f0), P(0, f0)) : c.quad(P(0, f0), P(1, f0), P(1, f1), P(0, f1)); } });
    for (const u of [.12, .3, .48]) for (const e of [1, -1]) { pt.tint(h2 > .5 ? '#1f3350' : '#efefe9'); const b = beam(u) + .14; pt.turn(e * b, u * L, [[0, .5], [.14, .6], [.14, 1.25], [0, 1.35]], 7); }
    set.forEach((s, i) => s.m = old[i]); return spots.map(q => new T.Vector3(...q).applyMatrix4(M).toArray());
  }
  function yachts(r, people) {
    const { k } = r, R = K.rng(15); let i = 0; const put = (x, z, ry, L, sail) => { const spots = yacht(k, x, z, ry, L, ++i, sail); for (const [X, Y1, Z] of spots) if (R() < .75) people.push({ x: X, y: Y1, z: Z, ry: ry + PI + (R() - .5) * 1.2, r: R(), far: 1 }); };
    // along the harbour front, sterns to the quay, all the way past the fight
    for (const s of [40, 51.5, 63, 74, 85.5, 97, 108.5, 119, 130, 140.5, 151.5, 162.5, 173.5, 185, 196, 206]) { const p = r.at(s), u = -12.5 - (hash(s) * .8), L = 24 + hash(s * 3) * 15; const x = p.x + p.rx * u, z = p.z + p.rz * u; if (!k.wet(x + 3, z)) continue; put(x, z, atan2(-p.rx, -p.rz), L); }
    // at the pontoons across the basin, and a few sailing boats between them
    for (const [x, z, ry, L] of [[24, -52, PI / 2, 38], [26, -36, PI / 2, 33], [28, -20, PI / 2, 41], [118, -70, -PI / 2 - .15, 36], [122, -54, -PI / 2 - .15, 30], [172, -96, PI / 2 - .15, 44], [176, -72, PI / 2 - .15, 36], [180, -50, PI / 2 - .15, 40], [60, -122, 0, 42]]) put(x, z, ry, L);
    for (const [x, z, ry, L] of [[4, -8, 1.3, 17], [10, -66, 1.9, 19], [-4, -30, 1.7, 15], [46, 4, 1.4, 20], [70, -30, 1.6, 18]]) if (k.wet(x, z)) put(x, z, ry, L, true);
  }

  // ---------------------------------------------------------------- people
  // One spectator from core/characters.js: a civilian in shirt and trousers, joined and thinned to a few hundred triangles. The shirt is
  // marked so that each copy wears its own colour.
  function man({ seed = [11, 3], pose = 'stand', cell = .085, reach, hair, legs = '#2c3448' } = {}) {
    const ups = [], f = CH.figure({ add() {}, up: u => ups.push(u), label() {}, labelObj() {} }, 'civilian', seed[0], seed[1], { pose, outfit: 'casual', lod: cell > .05 ? 1 : 0 }); f.position.set(0, 0, 0); f.rotation.set(0, 0, 0); ups.forEach(u => u(.4, 0)); if (reach) reach(f.rig); CH.settle(f, cell > .05 ? 2 : 1); f.updateMatrixWorld(true);
    const P = [], N = [], C = [], S = [], v = new T.Vector3(), shirt = '#e4e0d8', c = new T.Color(), dark = new T.Color(legs);
    f.traverseVisible(m => { if (!m.isMesh || !m.geometry.attributes.position?.count || cell > .1 && m.material.defines?.NYC_HAIR) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, h = m.material.color ? m.material.color.getHexString() : 'ffffff', M = m.matrixWorld, NM = new T.Matrix3().getNormalMatrix(M), top = h === new T.Color(shirt).getHexString(), leg = h === '161922' || h === '3d5577', vc = g.attributes.color; c.copy(leg ? dark : m.material.color || c.set('#ffffff')); if (hair && h === '704834') c.set(hair);
      for (let i = 0; i < g.attributes.position.count; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(NM).normalize(); N.push(v.x, v.y, v.z); const q = vc && !top && !leg ? [vc.getX(i), vc.getY(i), vc.getZ(i)] : [1, 1, 1]; C.push(c.r * q[0], c.g * q[1], c.b * q[2]); S.push(top ? 1 : 0); } });
    // thin: snap to a grid, drop what collapses. On a coarse one the locks of hair are left out: the head itself takes their colour below
    const n = P.length / 3, key = new Map(), rep = [], idx = new Int32Array(n), out = { p: [], n: [], c: [], s: [] }; for (let i = 0; i < n; i++) { const q = [0, 1, 2].map(a => round(P[i * 3 + a] / (P[i * 3 + 1] > 1.42 ? cell * .62 : cell))).join() + (S[i] ? 's' : ''); let e = key.get(q); if (e === undefined) { e = rep.length; key.set(q, e); rep.push([0, 0, 0, 0]); } const t = rep[e]; for (let a = 0; a < 3; a++) t[a] += P[i * 3 + a]; t[3]++; idx[i] = e; }
    const seen = new Set(); for (let i = 0; i < n; i += 3) { const a = idx[i], b = idx[i + 1], d = idx[i + 2]; if (a === b || b === d || a === d) continue; const q = [a, b, d].sort((x, y) => x - y).join(); if (seen.has(q)) continue; seen.add(q); for (const j of [i, i + 1, i + 2]) { const t = rep[idx[j]]; out.p.push(t[0] / t[3], t[1] / t[3], t[2] / t[3]); out.n.push(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]); if (cell > .1 && !S[j] && P[i * 3 + 1] > 1.52 && (P[j * 3 + 1] > 1.7 || P[j * 3 + 2] < .0)) { c.set(hair || '#4c3322'); out.c.push(c.r, c.g, c.b); } else out.c.push(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]); out.s.push(S[j]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(out.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(out.c, 3)); g.setAttribute('aShirt', new T.Float32BufferAttribute(out.s, 1)); return g;
  }
  let cloth = null; const wear = () => { if (cloth) return cloth; const m = K.mat({ vertexColors: true, roughness: .82 }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float aShirt;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = mix(color.xyz, instanceColor.xyz, aShirt);\n#endif'); }; m.customProgramCacheKey = () => 'monaco-crowd'; return cloth = K.shared ? K.shared(m) : m; };
  const SHIRTS = ['#e9e6de', '#f3f1ea', '#cfd8dd', '#b8322f', '#2f5487', '#e4c24a', '#8fb0c4', '#d98c6a', '#3a6b52', '#ece3cf', '#c9ccc9', '#7d2f3c', '#efe9dc', '#5c6f86', '#dfe3e2', '#24303f'];
  const REACH = [null, r => { r.arms[0].reach(-.2, .98, .12); r.arms[1].reach(.24, .95, .1); }, r => { r.arms[1].reach(.12, .72, .2); }, r => { r.arms[0].reach(-.09, .66, .2); r.arms[1].reach(.09, .66, .2); }, null];
  function crowd(k, list) {
    const eye = k.o.eye || [-74, 4, -46], V = REACH.length, B = {}; list.forEach((p, i) => { const d = hypot(p.x - eye[0], p.z - eye[2]); const l = d < (small() ? 9 : 14) ? 0 : d < (small() ? 18 : 27) ? 1 : 2, v = floor(hash(i * 1.37 + 3) * V), q = l + ':' + v; (B[q] || (B[q] = [])).push(p); });
    const M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3(), c = new T.Color(); let tris = 0;
    for (const q in B) { const [l, v] = q.split(':').map(Number), g = man({ seed: [11 + v * 13, 3 + v * 5], pose: 'stand', reach: REACH[v], cell: [.07, .15, .3][l], hair: ['#2a1d14', '#4c3322', '#8a6a42', '#1a1512', '#6b5a4c'][v], legs: ['#2c3448', '#5b5548', '#1e2228', '#6f6a60', '#34495f'][v] }), m = new T.InstancedMesh(g, wear(), B[q].length);
      B[q].forEach((p, i) => { const h = .92 + .14 * p.r; m.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(up, p.ry), S.set(h, h, h))); m.setColorAt(i, c.set(SHIRTS[floor(hash(p.x * 3.1 + p.z * 7.3) * SHIRTS.length)]).multiplyScalar(.75 + .3 * p.r)); });
      m.castShadow = l < 2; m.receiveShadow = true; m.frustumCulled = false; m.name = 'Crowd ' + q; m.userData.keep = true; k.S.add(m); tris += g.attributes.position.count / 3 * B[q].length; (k.sum.lod = k.sum.lod || {})[q] = [B[q].length, g.attributes.position.count / 3]; }
    k.sum.crowd = (k.sum.crowd || 0) + list.length; k.sum.crowdTris = (k.sum.crowdTris || 0) + tris;
  }
  // Marshals behind the rail in white overalls and helmets, one in red.
  function marshals(r) {
    const { k } = r, a = r.sOf(-49), g = man({ seed: [24, 8], cell: .05, legs: '#e6e4dc', reach: REACH[2] }), spots = [[a + 7, 0], [a + 9.2, 0], [a + 11, 1], [a + 26, 0], [a + 27.6, 0]], m = new T.InstancedMesh(g, wear(), spots.length), M = new T.Matrix4(), c = new T.Color(), hat = new T.InstancedMesh(new T.SphereGeometry(.142, 16, 12), K.mat({ color: '#f2f1ec', roughness: .25 }), spots.length);
    spots.forEach(([s, red], i) => { const p = r.at(s), u = RIGHT(p) + 1.9; M.makeRotationY(atan2(-p.rx, -p.rz) - .5).setPosition(p.x + p.rx * u, Y - .03, p.z + p.rz * u); m.setMatrixAt(i, M); m.setColorAt(i, c.set(red ? '#b0302a' : '#e6e4dc')); hat.setMatrixAt(i, M.clone().multiply(new T.Matrix4().makeTranslation(0, 1.715, -.03))); });
    for (const q of [m, hat]) { q.castShadow = true; q.name = 'Marshals'; q.userData.keep = true; q.frustumCulled = false; k.S.add(q); }
  }

  return { build, armco, fence, flag, yacht, man, crowd, LEFT, RIGHT, Y };
})();
