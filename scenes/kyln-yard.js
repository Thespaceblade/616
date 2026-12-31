// 616 | The Kyln's yard: thirty storeys of cells all the way round, four tunnels lined with cells, and the watchtower in the middle. Parts from
// core/prison-kit.js. The sources and what is judged stand in scenes/kyln.js. Metres; 0 is the middle of the yard's floor; the way in comes from +z.
//   KYLN_YARD.build(S, M, { lite, storeys, pause }) -> { group, tower, lamps: [emissive finishes of the ring lights], rings: [[x, y, z]] }
// The tower is a group of its own, its origin on the floor under it, so that an event can lift it out.
window.KYLN_YARD = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, tan, abs, max, min, hypot } = Math, TAU = PI * 2;
  const N = 48, R0 = 30, EDGE = 27, STEP = 3.5, W = 2 * R0 * tan(PI / N), END = 62, ROOM = 11;   // cells a ring, their front, the gallery's edge, a storey, a cell's width, how far the tunnels go, the control room's floor
  const tone = (c, k) => new T.Color(c).multiplyScalar(k), at = (a, r) => [sin(a) * r, cos(a) * r], gate = (i, l) => l < 2 && min(i % 12, 12 - i % 12) < 2;

  async function build(S, M, { lite = false, storeys = 30, pause = async () => {} } = {}) {
    const sh = K.kit.shape, B = sh.cube, D8 = sh.drum(8), D = sh.drum(18), c = M.c, R = K.rng(616), group = new T.Group(); group.name = 'Yard'; S.add(group);
    const k = K.kit({ to: group, ...K.kit.baked }), u = K.kit({ to: group, ...K.kit.baked }), ring = (q, a, y, f) => q.at(0, y, 0, a, f), TOP = storeys * STEP;
    // ---------- the floor: plates, worn unevenly, a drain round it and a painted line that nobody is to cross
    for (let x = -30; x <= 30; x += 2) for (let z = -30; z <= 30; z += 2) if (hypot(x, z) < 31.5) k.put(B, M.iron, tone(c.bare, (.13 + .09 * R()) * (hypot(x, z) < 9 ? 1.25 : 1)), x, -.1 + .012 * R(), z, 1.975, .2, 1.975);
    for (let i = 0; i < 96; i++) ring(k, i / 96 * TAU, 0, () => { k.put(B, M.iron, tone(c.dark, .7), 0, .012, 25.6, 1.72, .03, .5); if (i % 2) k.put(B, M.paint, tone(c.signal, .5), 0, .012, 7.4, .36, .024, .16); });
    await pause();
    // ---------- the cells. The three lowest storeys are whole ones, as the set was; above them only what can be seen from below
    for (let l = 0; l < storeys; l++) {
      const y = l * STEP, near = l < 3, q = near ? k : u, slats = l < 8 ? 6 : lite ? 0 : 4;
      for (let i = 0; i < N; i++) {
        const a = i / N * TAU, p = tone(c.paint, .34 + .16 * R()), t = tone(c.trim, (.30 + .16 * R()) * (1 - .25 * l / storeys));
        if (!gate(i, l)) {
          if (near) { const [x, z] = at(a, R0); k.at(x, y, z, a + PI, () => PRISON.cell(k, M, { w: W + .02, h: STEP - .3, seed: i + l * 97, open: R() < .12 ? .9 : 0 })); }
          else ring(u, a, y, () => {
            u.put(B, M.paint, tone(c.dark, .8), 0, 1.6, R0 + 1.4, W + .1, 3.3, .1); for (const s of [-1, 1]) u.put(B, M.paint, t, s * (W / 2 - .14), 1.6, R0, .32, 3.2, .3); u.put(B, M.paint, p, 0, 2.95, R0 - .04, W, .52, .36);
            for (let n = 0; n < slats; n++) u.put(B, M.metal, tone(c.bare, .5), (n + .5 - slats / 2) * (W - .6) / slats, 1.36, R0 + .16, .09, 2.7, .09); u.put(B, M.iron, tone(c.dark, 1.5), 0, 1.3, R0 + .16, W - .5, .12, .06);
            if (R() < .5) u.put(B, M.lamp, '#ffffff', 0, 2.6, R0 + 1.2, .7, .06, .1); u.put(B, R() < .06 ? M.signal : M.cool, '#ffffff', W / 2 - .5, 2.95, R0 - .24, .26, .05, .03);
          });
        }
        if (l && !(l === 1 && gate(i, 1))) ring(q, a, y, () => {
          q.put(B, M.iron, tone(c.bare, .32 + .08 * R()), 0, -.13, (EDGE + R0) / 2, W + .02, .22, R0 - EDGE); q.put(B, M.paint, l === 2 && min(i % 12, 12 - i % 12) < 2 ? tone(c.signal, .36) : t, 0, -.2, EDGE - .04, W * .93, .42, .1);
          if (l < 7) PRISON.rail(q, M, [-W * .45, 0, EDGE + .12], [W * .45, 0, EDGE + .12]); else for (const h of [.55, 1.08]) u.put(B, M.metal, tone(c.trim, .5), 0, h, EDGE + .12, W * .92, .06, .06);
          if (l < 12) q.put(B, M.lamp, '#ffffff', 0, -.27, EDGE + 1.6, 1.1, .05, .12);
        });
      }
      if (l % 3 === 2) await pause();
    }
    // the bridges of the first gallery over the mouths of the tunnels
    for (let g = 0; g < 4; g++) ring(k, g * PI / 2, STEP * 2, () => { for (const s of [-1, 1]) { k.put(B, M.paint, tone(c.trim, .62), s * 5.6, -STEP, EDGE + 2.4, .9, STEP * 2, 1.6); k.put(B, M.signal, '#ffffff', s * 5.12, -STEP, EDGE + 1.7, .06, 3.4, .1); } k.put(B, M.paint, tone(c.trim, .6), 0, -.62, EDGE + 1.7, 11.4, .8, 1.1); k.put(B, M.cool, '#ffffff', 0, -.62, EDGE + 1.12, 3.4, .12, .05); });
    // ---------- what carries it: twelve columns the whole height, with pipes up them, and stairs between the lowest galleries
    for (let i = 0; i < 12; i++) ring(u, (i + .5) * PI / 6, 0, () => { for (let y = 0; y < TOP; y += 7) { u.put(B, M.paint, tone(c.paint, .32 + .1 * R()), 0, y + 3.5, EDGE - .5, 1.05, 6.92, 1.1); u.put(B, M.iron, tone(c.dark, 1.5), 0, y + .1, EDGE - .5, 1.35, .3, 1.4); } PRISON.pipes(u, M, { a: [.75, 0, EDGE - .3], b: [.75, TOP, EDGE - .3], n: 3, r: .11, gap: .05, up: [1, 0, 0], seed: i + 3 }); });
    for (let g = 0; g < 4; g++) for (let l = 0; l < 2; l++) { const a0 = g * PI / 2 + (l ? .98 : .36); for (let s = 0; s < 18; s++) ring(k, a0 + s * .0128, l * STEP + (s + 1) * STEP / 18, () => { k.put(B, M.iron, tone(c.bare, .42), 0, -.03, EDGE - 1.75, .36, .06, 1.2); if (s % 3 === 0) k.put(B, M.metal, tone(c.trim, .6), 0, .5, EDGE - 2.32, .05, 1.05, .05); }); }
    await pause();
    // ---------- the tunnels, one on each side, lined with cells
    for (let g = 0; g < 4; g++) k.at(0, 0, 0, g * PI / 2, () => {
      for (let z = R0 + 1; z < END; z += 2) for (const x of [-3, -1, 1, 3]) k.put(B, M.iron, tone(c.bare, .13 + .07 * R()), x * 1.25, -.1, z, 2.47, .2, 1.98);
      k.put(B, M.iron, tone(c.dark, .6), 0, -.32, (R0 + END) / 2, 10.6, .2, END - R0);
      for (let z = R0 + 4.6, n = 0; z < END - 1.6; z += 3.1, n++) for (const s of [-1, 1]) for (const l of [0, 1]) { k.at(s * 5, l * 3.2, z, -s * PI / 2, () => PRISON.cell(k, M, { w: 3.08, h: 3.1, d: 2.4, seed: n * 7 + g * 91 + s + l * 40, open: R() < .1 ? .8 : 0 })); }
      for (const s of [-1, 1]) { k.put(B, M.iron, tone(c.bare, .36), s * 4.4, 3.14, (R0 + 3 + END) / 2, 1.3, .14, END - R0 - 3); PRISON.rail(k, M, [s * 3.8, 3.2, R0 + 3.2], [s * 3.8, 3.2, END - 1]); k.put(B, M.paint, tone(c.paint, .5), s * 5.3, 3.3, R0 + 1.6, .5, 6.6, 3); }
      k.put(B, M.iron, tone(c.dark, 1), 0, 6.6, (R0 + END) / 2, 13, .3, END - R0); PRISON.pipes(k, M, { a: [-2.6, 6.2, R0 + 1], b: [-2.6, 6.2, END], n: 4, r: .13, up: [1, 0, 0], seed: g + 20 }); PRISON.pipes(k, M, { a: [1.4, 6.2, R0 + 1], b: [1.4, 6.2, END], n: 4, r: .13, up: [1, 0, 0], seed: g + 40 });
      for (let z = R0 + 4; z < END; z += 6) { k.put(B, M.paint, tone(c.trim, .5), 0, 6.3, z, 10, .36, .4); k.put(B, M.lamp, '#ffffff', 0, 6.06, z, 2.2, .08, .22); }
      if (g) { k.put(B, M.paint, tone(c.paint, .5), 0, 3.3, END + .1, 10.6, 6.6, .4); for (const s of [-1, 1]) for (let y = .7; y < 6; y += 1.1) k.put(B, M.paint, tone(c.trim, .55), s * 1.9, y, END - .16, 3.6, .9, .14); k.put(B, M.signal, '#ffffff', 0, 3.2, END - .3, .1, 5, .05); }   // three of them are shut
    });
    await pause();
    // ---------- what works there: machines and cases against the wall under the gallery, away from the tunnels and the stairs
    ['pump', 'exchanger', 'cabinet', 'winch', 'tank', 'cabinet', 'pump', 'cabinet'].forEach((n, i) => { const a = (floor2(i) + .27) * PI / 4 + .33, [x, z] = at(a, 24.2); k.at(x, 0, z, a + PI, () => PRISON.machine(k, M, n, { seed: i + 2, r: .8, h: 2.4 })); });
    // ---------- the roof, and the ring lights: nine lamps each
    u.put(D, M.iron, tone(c.dark, .9), 0, TOP + 1, 0, R0 + 5, .6, R0 + 5); for (let i = 0; i < 12; i++) ring(u, i * PI / 6, TOP, () => u.put(B, M.paint, tone(c.paint, .4), 0, -.4, 14, 1, 1.6, 27)); u.put(D, M.lamp, '#ffffff', 0, TOP - 1.4, 0, 5, .3, 5);
    const glow = K.emis('#e6f2dc', 3.4), rings = []; glow.userData.noShadow = true;
    for (const [y, r, n, off] of [[27, 13.5, 4, .5], [52, 14, 3, 0], [80, 14, 3, .5]]) for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU, [x, z] = at(a, r); rings.push([x, y, z]); u.at(x, y, z, a, () => { const N9 = 9; for (let j = 0; j < 18; j++) { const b = j / 18 * TAU; u.put(B, M.iron, tone(c.dark, 1.6), sin(b) * 2.7, 0, cos(b) * 2.7, 1, .3, .3, 0, b); } for (let j = 0; j < N9; j++) { const b = j / N9 * TAU, X = sin(b) * 2.7, Z = cos(b) * 2.7; u.put(sh.taper(.6, 12), M.iron, tone(c.bare, .5), X, -.12, Z, .46, .5, .46); u.put(sh.drum(12), glow, '#ffffff', X, -.39, Z, .39, .05, .39); } for (let j = 0; j < 3; j++) { const b = j / 3 * TAU; u.rod(D8, M.metal, tone(c.bare, .5), [sin(b) * 2.7, .1, cos(b) * 2.7], [0, 9, 0], .035); } u.rod(D8, M.metal, tone(c.bare, .5), [0, 9, 0], [0, 12, EDGE - r], .06); }); }

    k.finish(group, true); u.finish(group, false); await pause();

    // ---------- the watchtower: four storeys on a narrow foot, the control room at its head
    const tower = new T.Group(); tower.name = 'Watchtower'; tower.userData.keep = tower.userData.dynamic = true; const w = K.kit({ to: tower, ...K.kit.baked }), side = f => { for (let i = 0; i < 8; i++) w.at(0, 0, 0, (i + .5) * PI / 4, () => f(i)); }, oct = (r, h, y, m, t, top = 1) => w.put(top === 1 ? D8 : sh.taper(top, 8), m, t, 0, y + h / 2, 0, r, h, r, 0, PI / 8);
    const P = (r, i) => at(i * PI / 4, r), Q = 2 * tan(PI / 8);   // corners of an octagon, and a side's length over its inner radius
    oct(4.9, .5, 0, M.iron, tone(c.dark, 1.5)); oct(4.3, .5, .5, M.paint, tone(c.paint, .6)); oct(2.5, 9, 1, M.paint, tone(c.paint, .56)); for (const y of [2.6, 5.9, 9.2]) oct(2.72, .34, y, M.iron, tone(c.dark, 1.5));
    for (let i = 0; i < 8; i++) { const a = P(4.2, i), b = P(3.1, i); w.rod(B, M.paint, tone(c.trim, .56), [a[0], .9, a[1]], [b[0], 9.6, b[1]], .34, .34); }
    side(i => { w.put(B, M.paint, tone(c.trim, .46 + .12 * R()), 0, 4.3, 2.36, 1.5, 2.6, .16); w.put(B, M.paint, tone(c.trim, .46 + .12 * R()), 0, 7.6, 2.36, 1.5, 2.5, .16); if (i % 2) w.put(B, M.cool, '#ffffff', 0, 5.2, 2.46, .7, .1, .04); else PRISON.pipes(w, M, { a: [-.35, 1, 2.6], b: [-.35, 9.4, 2.6], n: 3, r: .08, gap: .06, up: [1, 0, 0], seed: i + 60 }); });
    for (const y of [4.1, 7.5]) { oct(4.2, .18, y, M.iron, tone(c.bare, .4)); side(() => { const r = 3.8, h = r * Q / 2; PRISON.rail(w, M, [-h, y + .18, r], [h, y + .18, r]); w.put(B, M.lamp, '#ffffff', 0, y - .06, 3.4, 1, .05, .1); }); }
    w.put(sh.taper(2.15, 8), M.paint, tone(c.paint, .6), 0, ROOM - .85, 0, 2.65, 1.5, 2.65, 0, PI / 8); oct(5.75, .22, ROOM - .22, M.iron, tone(c.bare, .4));
    side(i => {   // the control room: a low wall, windows that lean out, desks under them
      const r = 5.25, w8 = r * Q; w.put(B, M.paint, tone(c.trim, .6), 0, ROOM + .42, r, w8, .84, .2); w.put(B, M.paint, tone(c.paint, .62), 0, ROOM + .2, r + .2, w8 * .94, .3, .3); w.put(B, M.signal, '#ffffff', 0, ROOM + .62, r + .13, w8 * .5, .06, .04);
      for (const s of [-1, 0, 1]) w.put(B, M.iron, tone(c.dark, 1.5), s * w8 * (s ? .5 : 0), ROOM + 1.85, r + .16, s ? .2 : .08, 2.12, .12, .16); w.put(B, M.paint, tone(c.trim, .56), 0, ROOM + 3.1, r + .3, w8 + .3, .5, .5);
      if (i === 3) return;   // the hatch and its ladder
      w.put(B, M.paint, tone(c.dark, 1.7), 0, ROOM + .72, r - .62, w8 * .8, .1, .85, .22); w.put(B, M.paint, tone(c.paint, .30), 0, ROOM + .34, r - .5, w8 * .74, .68, .5);
      for (let j = 0; j < 9; j++) w.put(B, [M.cool, M.cool, M.lamp, M.signal][R() * 4 | 0], '#ffffff', (j % 5 - 2) * w8 * .14, ROOM + .8 + (j > 4 ? .06 : 0), r - .8 + (j > 4 ? .3 : 0), .07 + .12 * R(), .03, .05, .22); for (const s of [-1, 0, 1]) if (s || R() < .5) w.at(s * w8 * .27, ROOM + 1.06, r - .36, -s * .16, () => { w.put(B, M.metal, tone(c.dark, .35), 0, 0, 0, .92, .5, .07, -.2); for (let q = 0; q < 6; q++) { const l = .16 + .5 * R(); w.put(B, q === 4 && R() < .4 ? M.signal : M.cool, '#ffffff', -.36 + l / 2, .17 - q * .066, -.043 - .2 * (.17 - q * .066), l, .018, .014, -.2); } });
      for (let q = 0; q < 3; q++) for (let j = 0; j < 8; j++) w.put(B, M.iron, tone(c.trim, .4), (j - 3.5) * w8 * .085, ROOM + .775 - q * .02, r - .72 - q * .09, .07, .02, .06, .22);
      w.put(sh.drum(12), M.paint, tone(c.paint, .5), (R() - .5) * .6, ROOM + .5, r - 1.75, .24, .1, .24); w.rod(D8, M.metal, tone(c.bare, .5), [0, ROOM, r - 1.75], [0, ROOM + .5, r - 1.75], .05);
    });
    // in its middle a table with a picture of the yard on it, overhead beams, conduits, and a rack of cabinets beside the hatch
    oct(1.15, .82, ROOM, M.paint, tone(c.paint, .34)); oct(1.3, .1, ROOM + .82, M.paint, tone(c.trim, .5)); for (let i = 0; i < 5; i++) for (let j = 0; j < 24; j++) { const a = j / 24 * TAU, q = .3 + i * .17; if (R() < .72) w.put(B, i === 4 && R() < .2 ? M.signal : M.cool, '#ffffff', sin(a) * q, ROOM + .93, cos(a) * q, q * .2, .012, .025, 0, a); }
    side(i => { w.put(B, M.paint, tone(c.trim, .4), 0, ROOM + 3.1, 2.9, .26, .3, 4.6); if (i % 2) PRISON.pipes(w, M, { a: [-.7, ROOM + 3.05, .8], b: [-.7, ROOM + 3.05, 5], n: 3, r: .05, gap: .04, up: [1, 0, 0], seed: i + 80 }); if (i === 3) for (const s of [-1, 1]) w.at(s * 1.35, ROOM, 4.7, PI, () => PRISON.machine(w, M, 'cabinet', { seed: 30 + s, w: 1 })); });
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = 2.1 + (i % 2) * .9; w.put(B, M.iron, tone(c.bare, .22 + .08 * R()), sin(a) * q, ROOM + .006, cos(a) * q, .3 + (i % 2) * .15, .012, .86, 0, a); }
    oct(5.9, .3, ROOM + 3.3, M.paint, tone(c.paint, .55)); w.put(sh.taper(.55, 8), M.paint, tone(c.paint, .6), 0, ROOM + 4.05, 0, 5.4, 1.2, 5.4, 0, PI / 8); for (const [x, z, s] of [[1.3, 0, 5], [-.9, 1.1, 3.6], [-.6, -1.2, 4.4]]) w.rod(D8, M.metal, tone(c.bare, .6), [x, ROOM + 4.6, z], [x, ROOM + 4.6 + s, z], .06); w.put(B, M.lamp, '#ffffff', 0, ROOM + 3.12, 0, 1.6, .08, 1.6);
    w.finish(tower, true); group.add(tower);
    return { group, tower, glow, rings, TOP };
  }
  const floor2 = i => Math.floor(i / 2) * 2 + (i % 2);   // two to a quarter
  return { build, N, R0, EDGE, STEP, END, ROOM, W };
})();
