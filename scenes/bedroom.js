// 616 | A child's bedroom with a toy railway on the rug: the room alone, no event, for any scene that needs one, at a person's size or at
// 15 mm. True size in metres, the floor at y = 0. Needs core/nearkit.js, core/toyrail.js; core/scale.js for its close-range parts.
//
// The room is an original design. Its plan, colours, furniture, drawings and toys were made up for this file and copy no film set and no
// real house, and the toys are of no make. Nothing here is a sourced fact.
//
//   const room = await BEDROOM.build(S, { light: 'day' | 'evening', cars, engine, at, detail: true, yarn: { p, t } })
//     yarn: the small camera the rug's strands are grown for, as a view gives it (left out: BEDROOM.eyes.floor)
//     room.group, room.lay (the line), room.train (core/toyrail.js), room.loose { blocks: [...] } for TOYRAIL.knock (moved by hand: block.userData.sync())
//     room.places    BEDROOM.places: { rails, line, beside, carpet, sill, floor, bed, station }
//                    each { p: [x, y, z], ry, size: .015 }: feet, facing (0 looks along +z), the height it is meant for
//   BEDROOM.lights(S, 'day')      the light of the window and the lamps; build() calls it, before anything else is made
//   BEDROOM.eyes                  two cameras that work: floor (15 mm) and door (a person's)
//
// Plan: x -2.2 to 2.2, z -1.9 to 1.9, 2.55 high. The window is in the wall at -x, the door in the wall at +x, the bed along the wall at -z, the
// rug and the loop of railway in the middle with open floor on the door's side of it.
window.BEDROOM = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, min, max, abs, floor, hypot } = Math, H = PI / 2;
  const X = 2.2, Z = 1.9, TALL = 2.55, WIN = { z0: -.85, z1: .55, y0: .82, y1: 2.08 }, DOOR = { z0: .72, z1: 1.52, y: 2.02 };
  const RUG = { x0: -1.02, x1: 1.24, z0: -.58, z1: .86, y: .0045 }, LINE_Y = .0042;
  const two = { side: 2 }, INK = { sage: '#7f9a86', cream: '#e9e1cf', rust: '#a9512f', teal: '#2f6468', ochre: '#c9973f', plum: '#643548', navy: '#2c3a55', oak: '#b88a55', pine: '#d3ab74', white: '#e8e4da' };
  const { box, turned, rod, sheet } = NEAR, slice = () => K.slice ? K.slice() : Promise.resolve();
  const shape = pts => new T.Shape(pts.map(q => new T.Vector2(...q)));

  // ---------- light
  const LIGHT = {
    day: { sky: { top: '#5f93c9', mid: '#b9d3e6', bot: '#a9a08e' }, exp: 1.0, li: { sky: '#dfe6ee', ground: '#a88d6c', hemi: .42, sunCol: '#ffe2b8', sun: 5.2, dir: [-.80, .50, -.33] }, env: ['#f6ead6', 7, '#8d8069', .75], lamp: 0 },
    evening: { sky: { top: '#0d1526', mid: '#22304a', bot: '#1a1c22' }, exp: 1.12, li: { sky: '#8d8388', ground: '#8a5f3c', hemi: .62, sunCol: '#9db4e6', sun: 0, dir: [-.78, .56, -.28] }, env: ['#33456b', .8, '#5a4129', 1.15], lamp: 1 },
  };
  function lights(S, kind = 'day') {
    const L = LIGHT[kind] || LIGHT.day; S.lookOwn = true; S.lookAs = kind === 'evening' ? 'night' : 'midday'; S.shadowSpan ??= 2.4;
    LOOK.start(S, S.key, { own: { sky: L.sky, li: L.li, exp: L.exp }, size: 12 });
    // what shiny things reflect: a room with one bright window
    const r = window.NYC?.renderer; if (r) {
      const sc = new T.Scene(), m = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 }), put = (g, mt, x, y, z, ry = 0) => { const o = new T.Mesh(g, mt); o.position.set(x, y, z); o.rotation.y = ry; sc.add(o); };
      put(new T.BoxGeometry(4.4, 2.6, 3.8), m(L.env[2], L.env[3]), 0, .6, 0); put(new T.PlaneGeometry(1.5, 1.2), m(L.env[0], L.env[1]), -2.15, .8, -.2, H); put(new T.PlaneGeometry(4.3, 3.7).rotateX(H), m('#ffffff', L.env[3] * 1.3), 0, 1.85, 0); put(new T.PlaneGeometry(4.3, 3.7).rotateX(-H), m('#8a5f38', L.env[3] * .8), 0, -.65, 0);
      if (L.lamp) put(new T.SphereGeometry(.12, 12, 8), m('#ffc98a', 14), 1.2, .5, -1.4);
      const pm = new T.PMREMGenerator(r), tm = r.toneMapping; r.toneMapping = T.NoToneMapping; const rt = pm.fromScene(sc, .01, .05, 20); r.toneMapping = tm; S.scene.environment = rt.texture; pm.dispose(); S.own?.(rt);
    }
    if (L.lamp) { S.sunLight.intensity = 0; S.sunLight.castShadow = false; }      // the lamp alone throws shadows
    return L;
  }

  // ---------- pictures
  const rugAt = (x, z) => {      // the rug's own pattern, metres from its corner: a border, bands, and a row of stepped diamonds
    const w = RUG.x1 - RUG.x0, d = RUG.z1 - RUG.z0, e = min(x, z, w - x, d - z); if (e < .045) return INK.teal; if (e < .058) return INK.cream; if (e < .10) return INK.rust; if (e < .112) return INK.cream;
    const u = floor(x / .012) * .012, v = floor(z / .012) * .012, a = abs(((u + .02) % .30) - .15), b = abs(((v - .112) % .305) - .1525), k = a + b;
    return k < .036 ? INK.ochre : k < .072 ? INK.cream : k < .108 ? INK.teal : k < .124 ? INK.cream : (floor(v / .024) % 2 ? '#b25c38' : '#a5502f');
  };
  const rugMap = () => K.tex(K.cv(2048, 1304, (c, w, h) => { const R = K.rng(8), W = RUG.x1 - RUG.x0, D = RUG.z1 - RUG.z0, s = 4; for (let j = 0; j < h; j += s) for (let i = 0; i < w; i += s) { c.fillStyle = rugAt((i + s / 2 + (R() - .5) * 3) / w * W, (j + s / 2 + (R() - .5) * 3) / h * D); c.fillRect(i, j, s, s); c.fillStyle = R() < .5 ? `rgba(20,12,8,${R() * .22})` : `rgba(255,240,220,${R() * .14})`; c.fillRect(i, j, s, s); } }));
  const drawing = n => K.cv(420, 300, (c, w, h) => {      // wax crayon on paper
    const R = K.rng(60 + n); c.fillStyle = '#f1ecdf'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
    const line = (col, pts, lw = 6) => { for (let k = 0; k < 3; k++) { c.strokeStyle = col; c.globalAlpha = .55; c.lineWidth = lw * (.6 + R() * .6); c.beginPath(); pts.forEach(([x, y], i) => { const a = x + (R() - .5) * 5, b = y + (R() - .5) * 5; i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); } c.globalAlpha = 1; };
    const fill = (col, x, y, a, b) => { const q = []; for (let i = 0; i <= 26; i++) q.push([x + (i % 2 ? a : 0) + (R() - .5) * 8, y + b * i / 26]); line(col, q, 7); };
    const ringed = (col, x, y, r) => line(col, [...Array(17)].map((_, i) => [x + cos(i / 8 * PI) * r, y + sin(i / 8 * PI) * r]));
    if (n === 0) { fill('#5b8f4e', 10, 220, 400, 66); ringed('#e0a52e', 350, 60, 28); fill('#e0a52e', 334, 44, 32, 32); for (const [x, s] of [[80, 60], [200, 90], [300, 46]]) { line('#7a5230', [[x, 230], [x, 230 - s * .6]], 10); ringed('#3f7a46', x, 230 - s, s * .42); fill('#3f7a46', x - s * .3, 230 - s * 1.3, s * .6, s * .6); } }
    if (n === 1) { fill('#4f86b5', 10, 190, 400, 96); line('#a4492f', [[90, 180], [130, 226], [290, 226], [330, 180], [90, 180]], 9); line('#5a4636', [[210, 180], [210, 50]], 8); line('#c9973f', [[214, 56], [300, 160], [214, 160], [214, 56]], 7); fill('#c9973f', 218, 100, 44, 56); }
    if (n === 2) { for (let i = 0; i < 7; i++) line(['#b8482f', '#d98a2e', '#dcc13f', '#5b8f4e', '#3f7f9c', '#4c5596', '#744a80'][i], [...Array(15)].map((_, k) => [210 - cos(k / 14 * PI) * (170 - i * 14), 240 - sin(k / 14 * PI) * (170 - i * 14)]), 9); line('#5b8f4e', [[10, 250], [410, 246]], 12); }
    if (n === 3) { fill('#8a6a4a', 120, 120, 170, 80); ringed('#8a6a4a', 316, 110, 34); for (const x of [140, 180, 240, 276]) line('#6d5136', [[x, 200], [x, 250]], 11); line('#6d5136', [[120, 130], [86, 90]], 9); line('#6d5136', [[300, 84], [292, 56]], 9); line('#6d5136', [[330, 82], [338, 56]], 9); ringed('#222222', 324, 104, 3); line('#5b8f4e', [[10, 262], [410, 258]], 12); }
  });

  // ---------- the shell
  async function shell(S, g, b) {
    const R = K.rng(21), t = .14;
    // oak boards, 92 mm wide with a gap between them, over a dark floor
    b.add('painted', box(2 * X, .01, 2 * Z, .001, 1), { at: [0, -.027, 0], color: '#17120d', settings: { wear: .25 } });
    for (let z = -Z + .046; z < Z + .04; z += .0932) { let x = -X - R() * 1.2; while (x < X) { const l = 1.1 + R() * 1.1, a = max(x, -X), e = min(x + l, X); if (e - a > .02) b.add('wood', box(e - a - .0009, .02, .092, .0011, 1), { at: [(a + e) / 2, -.01 + (R() - .5) * .0005, z], color: ['#b68a58', '#a97d4c', '#bd9363', '#a2764a', '#b38755'][R() * 5 | 0] }); x += l; } }
    await slice();
    const wall = (w, h, d, x, y, z, color = INK.cream) => b.add('plaster', box(w, h, d, .001, 1), { at: [x, y, z], color });
    wall(2 * X + .3, TALL, t, 0, TALL / 2, -Z - t / 2); wall(2 * X + .3, TALL, t, 0, TALL / 2, Z + t / 2); wall(2 * X + .3, .1, 2 * Z + .3, 0, TALL + .05, 0, '#ece8de');
    const W = WIN, wx = -X - t / 2, D = DOOR, dx = X + t / 2;
    wall(t, W.y0, 2 * Z, wx, W.y0 / 2, 0); wall(t, TALL - W.y1, 2 * Z, wx, (TALL + W.y1) / 2, 0); wall(t, W.y1 - W.y0, W.z0 + Z, wx, (W.y0 + W.y1) / 2, (W.z0 - Z) / 2); wall(t, W.y1 - W.y0, Z - W.z1, wx, (W.y0 + W.y1) / 2, (W.z1 + Z) / 2);
    wall(t, TALL, D.z0 + Z, dx, TALL / 2, (D.z0 - Z) / 2); wall(t, TALL, Z - D.z1, dx, TALL / 2, (D.z1 + Z) / 2); wall(t, TALL - D.y, D.z1 - D.z0, dx, (TALL + D.y) / 2, (D.z0 + D.z1) / 2);
    // panelling to .92 m in sage, with a rail on it, and a moulded skirting
    const skirt = shape([[0, 0], [.018, 0], [.018, .098], [.015, .106], [.010, .110], [.010, .122], [.005, .128], [0, .128]]), rail = shape([[0, 0], [.012, .004], [.022, .016], [.026, .030], [.024, .036], [0, .036]]), calm = { wear: .25 };
    const run = (len, x, z, ry, tall = true) => b.in(x, 0, z, ry, () => {      // along +z from here, the room on its +x side
      const ex = s => new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); b.add('painted', ex(skirt), { color: INK.white, grain: 'z', settings: calm }); if (!tall) return;
      b.add('painted', box(.008, .80, len, .001, 1), { at: [.004, .52, len / 2], color: INK.sage, grain: 'y', settings: calm }); b.add('painted', ex(rail), { at: [0, .905, 0], color: INK.white, grain: 'z', settings: calm });
      const n = Math.round(len / .11); for (let i = 1; i < n; i++) b.add('painted', box(.0025, .775, .006, .001, 1), { at: [.0085, .516, i * len / n], color: '#6b8673', grain: 'y', settings: calm }); });
    run(2 * Z, -X, -Z, 0, false); b.add('painted', box(.008, .70, 2 * Z, .001, 1), { at: [-X + .004, .47, 0], color: INK.sage, grain: 'y', settings: calm });
    run(2 * X, -X, Z, H); run(2 * X, X, -Z, -H); run(Z - D.z1 - .05, X, Z, PI); run(D.z0 + Z - .05, X, D.z0 - .05, PI);
    // the window: casing, sill, sashes with bars, glass, and what is outside
    const wz = (W.z0 + W.z1) / 2, wy = (W.y0 + W.y1) / 2, ww = W.z1 - W.z0, wh = W.y1 - W.y0, P = (g, at, color = INK.white, o) => b.add('painted', g, { at, color, settings: calm, ...o });
    for (const e of [-1, 1]) P(box(.022, wh + .20, .085, .004), [-X + .011, wy, wz + e * (ww / 2 + .040)], undefined, { grain: 'y' }); P(box(.026, .10, ww + .20, .004), [-X + .013, W.y1 + .048, wz], undefined, { grain: 'z' }); P(box(.20, .030, ww + .19, .006), [-X + .035, W.y0 - .002, wz], undefined, { grain: 'z' }); P(box(.016, .07, ww + .14, .003), [-X + .010, W.y0 - .052, wz], undefined, { grain: 'z' });
    for (const [y, x] of [[W.y0 + wh * .25 + .010, -X - .045], [W.y0 + wh * .75, -X - .075]]) { const h = wh / 2 + .01; for (const e of [-1, 1]) { P(box(.034, h, .042, .003), [x, y, wz + e * (ww / 2 - .021)], undefined, { grain: 'y' }); P(box(.034, .042, ww, .003), [x, y + e * (h / 2 - .021), wz], undefined, { grain: 'z' }); } for (const k of [-1, 1]) P(box(.022, h, .018, .003), [x, y, wz + k * ww / 6], undefined, { grain: 'y' }); b.add('glass', box(.003, h - .06, ww - .06, .0005, 1), { at: [x, y, wz], color: '#dfeaf0' }); }
    b.add('metal', turned([[0, 0], [.011, 0], [.011, .004], [.007, .008], [.014, .016], [.012, .022], [0, .024]], 18), { at: [-X - .032, wy + .02, wz], color: '#b08d4a' });
    // the door: a casing, a slab with four sunk panels, a knob
    for (const z of [D.z0 - .04, D.z1 + .04]) P(box(.022, D.y + .08, .08, .004), [X - .011, (D.y + .08) / 2, z], undefined, { grain: 'y' }); P(box(.024, .08, D.z1 - D.z0 + .16, .004), [X - .012, D.y + .04, (D.z0 + D.z1) / 2], undefined, { grain: 'z' });
    b.in(X + .02, 0, (D.z0 + D.z1) / 2, 0, () => { const w = D.z1 - D.z0 - .006, st = .105; P(box(.02, D.y - .012, w, .002), [.008, D.y / 2 + .004, 0], '#d9d3c4', { grain: 'y' }); for (const z of [-w / 2 + st / 2, 0, w / 2 - st / 2]) P(box(.038, D.y - .012, st, .004), [0, D.y / 2 + .004, z], undefined, { grain: 'y' }); for (const [y, h] of [[.11, .20], [.92, .16], [D.y - .066, .12]]) P(box(.0375, h, w, .004), [0, y, 0], undefined, { grain: 'z' });
      b.add('metal', turned([[0, 0], [.026, 0], [.026, .004], [.009, .008], [.009, .032], [.024, .040], [.028, .052], [.022, .064], [0, .068]], 30), { at: [-.018, .98, -w / 2 + .055], turn: [0, 0, H], color: '#b08d4a' }); });
    // a socket and a switch
    const plateAt = (x, y, z, ry, f) => b.in(x, y, z, ry, () => { b.add('plastic', box(.070, .114, .006, .003), { at: [0, 0, .003], color: '#e9e6dc' }); f(); for (const s of [-1, 1]) b.add('metal', turned([[.0032, 0], [.003, .0009], [0, .0012]], 14), { at: [0, s * .048, .0058], turn: [H, 0, 0], color: '#cfcabd' }); });
    plateAt(.98, .33, -Z + .009, 0, () => { for (const y of [-.020, .020]) { b.add('plastic', box(.034, .029, .003, .0014), { at: [0, y, .0064], color: '#e2dfd4' }); for (const x of [-.0063, .0063]) b.add('plastic', box(.0022, .008, .0006, .0002, 1), { at: [x, y + .003, .0079], color: '#1b1a18' }); b.add('plastic', turned([[.0024, 0], [.0024, .0006], [0, .0006]], 12), { at: [0, y - .0075, .0075], turn: [H, 0, 0], color: '#1b1a18' }); } });
    plateAt(X - .001, 1.18, .56, -H, () => b.add('plastic', box(.010, .022, .012, .002), { at: [0, .002, .008], turn: [.35, 0, 0], color: '#f1eee4' }));
    await slice();
    // outside: hedge and houses far enough off to be shapes, on their own light
    const day = S.lookAs !== 'night', out = new T.Mesh(new T.PlaneGeometry(26, 12), K.mat.basic({ map: K.tex(K.cv(512, 256, (c, w, h) => { const a = c.createLinearGradient(0, 0, 0, h); if (day) { a.addColorStop(0, '#a9cbe6'); a.addColorStop(.6, '#e9e6d6'); } else { a.addColorStop(0, '#0c1322'); a.addColorStop(.6, '#2c3a55'); } c.fillStyle = a; c.fillRect(0, 0, w, h); const q = K.rng(5); let x = 0; while (x < w) { const n = 26 + q() * 40, y = h * (.50 + q() * .1); c.fillStyle = day ? ['#c8b89d', '#b7a79a', '#cfc7b4', '#a89a8c'][q() * 4 | 0] : '#10141f'; c.fillRect(x, y, n, h); c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + n / 2, y - 18); c.lineTo(x + n + 3, y); c.fill(); for (let i = 0; i < 2; i++) { c.fillStyle = day ? '#6d7480' : q() < .5 ? '#e8b264' : '#1b2233'; c.fillRect(x + 5 + i * n / 2, y + 12, 7, 11); } x += n + 3; } for (let i = 0; i < 260; i++) { c.fillStyle = day ? `hsl(${90 + q() * 30},28%,${26 + q() * 20}%)` : '#0a0e12'; c.beginPath(); c.arc(q() * w, h * (.82 + q() * .2), 8 + q() * 9, 0, 7); c.fill(); } })) }));
    out.position.set(-11, 1.6, 0); out.rotation.y = H; g.add(out);
  }

  // ---------- the bed, made this morning by somebody small
  async function bed(g, b) {
    const L = 1.98, W = .98, P = (geo, at, o) => b.add('painted', geo, { at, color: INK.white, settings: { wear: .25 }, ...o }), px = -1.12, pz = -Z + .05 + W / 2;
    b.in(px, 0, pz, 0, () => {      // the head is at -x
      const post = h => turned([[0, 0], [.022, 0], [.026, .01], [.026, .05], [.020, .06], [.024, .09], [.030, .14], [.030, h * .55], [.024, h * .58], [.028, h * .60], [.022, h * .64], [.022, h * .9], [.028, h * .92], [.018, h * .945], [.030, h * .975], [.020, h * .998], [0, h]], 28);
      for (const [x, h] of [[-1, 1.02], [1, .74]]) { for (const z of [-1, 1]) P(post(h), [x * L / 2, 0, z * W / 2], { grain: 'y' }); for (const y of [h * .42, h * .86]) P(box(.024, .06, W - .03, .008), [x * L / 2, y, 0], { grain: 'z' }); for (let i = -4; i <= 4; i++) P(turned([[.007, 0], [.010, h * .12], [.013, h * .2], [.010, h * .28], [.007, h * .40]], 14), [x * L / 2, h * .44, i * W / 10], { grain: 'y' }); }
      for (const z of [-1, 1]) P(box(L - .03, .13, .026, .006), [0, .30, z * (W / 2 - .004)]);
      b.add('cloth', box(L - .05, .19, W - .05, .045, 4), { at: [0, .445, 0], color: '#e7e2d6' });
      b.add('cloth', rod([[-L / 2 + .03, .535, W / 2 - .03], [0, .537, W / 2 - .024], [L / 2 - .03, .535, W / 2 - .03]], .005, 40, 8), { color: '#c9c2b2' });
      // pillow: a cushion with a flat seam round it and a dent
      b.add('cloth', sheet(40, 28, (u, v) => { const a = 1 - (2 * u - 1) ** 4, c = 1 - (2 * v - 1) ** 4, k = Math.sqrt(max(0, a * c)); return [-L / 2 + .07 + u * .42, .56 + k * (.115 - .035 * Math.exp(-((u - .55) ** 2 + (v - .5) ** 2) * 14)) + .004 * sin(u * 31 + v * 9) * k, (v - .5) * .66]; }), { color: '#dfe6e2', settings: two });
      // a cloth ball with ears, its own invention
      b.in(-.40, .66, .22, .5, () => { b.add('wool', new T.SphereGeometry(.075, 30, 20), { color: INK.ochre, settings: { pile: 1 } }); for (const e of [-1, 1]) b.add('wool', rod([[e * .025, .06, 0], [e * .045, .12, .01], [e * .065, .15, .04], [e * .07, .13, .075]], .014, 18, 10), { color: INK.ochre, settings: { pile: 1 } }); for (const e of [-1, 1]) b.add('plastic', turned([[.007, 0], [.006, .003], [0, .0035]], 18), { at: [e * .026, .022, .067], turn: [H, 0, 0], color: '#2a2420' }); });
    });
    // the quilt: patches of cloth, each puffed, laid over the bed and hanging at its open side and foot
    const N = 10, M = 9, s = .148, lay = (u, v) => {      // metres along the bed from the pillow end, metres from the wall side
      const top = .565, ex = 9, ez = W + .055, r = .05; let x = -.44 + u, z = -W / 2 + .03 + v, y = top + .010 * sin(u * 5.1 + v * 3) + .008 * sin(v * 9 - u * 2.2); const fx = max(0, u - ex + .10), fz = max(0, v - ez + .06);
      const fold = q => q < r * H ? [r * sin(q / r), r * (1 - cos(q / r))] : [r, r + q - r * H]; if (fz) { const [o, d] = fold(fz); z = -W / 2 + .03 + ez - .06 + o + d * .10 + .018 * sin(u * 13 + 1) * min(1, d * 4); y -= d; } if (fx) { const [o, d] = fold(fx); x = -.44 + ex - .10 + o + d * .08 + .014 * sin(v * 12) * min(1, d * 4); y -= d; if (fz) y += min(d, fold(fz)[1]) * .75; } return [px + x, y, pz + z]; };
    const cols = [INK.teal, INK.rust, INK.cream, INK.ochre, INK.sage, INK.plum, '#c7b79a', INK.navy], st = s * .93;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) b.add('cloth', sheet(9, 9, (a, c) => { const U = (i + a) * st, Vv = (j + c) * st, q = lay(U, Vv), puff = .013 * Math.pow(max(0, sin(a * PI) * sin(c * PI)), .55), e = lay(U + .01, Vv), f = lay(U, Vv + .01), n = new T.Vector3(f[0] - q[0], f[1] - q[1], f[2] - q[2]).cross(new T.Vector3(e[0] - q[0], e[1] - q[1], e[2] - q[2])).normalize(); return [q[0] + n.x * puff, q[1] + n.y * puff, q[2] + n.z * puff]; }), { color: cols[(i * 3 + j * 5 + (i * j) % 3) % 8], settings: two });
    await slice();
    // its stitches: a line of short threads 6 mm inside each seam
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), list = [], one = new T.Vector3(1, 1, 1), at = (u, v) => new T.Vector3(...lay(u, v));
    for (const [n, m, f] of [[N, M, (a, c) => at(c, a)], [M, N, (a, c) => at(a, c)]]) for (let k = 0; k <= m; k++) for (const off of [-.006, .006]) { const a = k * st + off; if (a < 0 || a > m * st) continue; for (let c = .004; c < n * st; c += .0100) { const p = f(a, c), d = f(a, c + .004).sub(p).normalize(); q4.setFromUnitVectors(new T.Vector3(0, 1, 0), d); p.y += .0045; list.push(m4.compose(p, q4, one).clone()); } }
    const im = new T.InstancedMesh(NEAR.solo(new T.CylinderGeometry(.0009, .0009, .0056, 3, 1, true)), K.mat({ color: '#cfc5ae', roughness: 1 }), list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; g.add(im);
  }

  // ---------- the rest of the furniture
  async function furniture(S, g, b) {
    const night = S.lookAs === 'night', R = K.rng(41), wood = (geo, at, o) => b.add('wood', geo, { at, color: INK.pine, ...o }), paint = (geo, at, color, o) => b.add('painted', geo, { at, color, ...o });
    // bookcase against the wall at +z
    b.in(-.95, 0, Z - .165, PI, () => { const w = 1.12, h = 1.18, d = .28; for (const x of [-1, 1]) wood(box(.022, h, d, .002), [x * (w / 2 - .011), h / 2, 0], { grain: 'y' }); const ys = [.07, .43, .79, h - .011]; for (const y of ys) wood(box(w - .044, .022, d - .004, .002), [0, y, 0]); wood(box(w - .044, h - .07, .006, .001, 1), [0, h / 2 + .03, -d / 2 + .004], { color: '#c59c66' }); wood(box(w - .044, .058, .016, .002), [0, .029, d / 2 - .02]);
      ys.slice(0, 3).forEach((y0, row) => { let x = -w / 2 + .03; const y = y0 + .011, end = w / 2 - .03; while (x < end - .05) { if (R() < .13) { x += .05 + R() * .08; continue; }
        if (row === 0 && x > 0) { const bw = min(.24, end - x); paint(box(bw - .02, .19, .22, .006), [x + bw / 2, y + .095, .01], x > .2 ? INK.ochre : INK.teal); b.add('cloth', rod([[x + bw / 2 - .035, y + .12, .121], [x + bw / 2, y + .105, .137], [x + bw / 2 + .035, y + .12, .121]], .005, 16, 8), { color: '#c9b48c' }); x += bw; continue; }
        const t = .008 + R() * .024, bh = .17 + R() * .11, bd = .14 + R() * .07, c = [INK.rust, INK.teal, INK.navy, INK.ochre, INK.plum, INK.sage, '#d8cfba', '#7b4a33', '#3f5a43'][R() * 9 | 0], tip = R() < .12 ? .16 : 0;
        b.in(x + t / 2 + tip * bh * .5, y + (tip ? .002 : 0), d / 2 - .03 - bd / 2, 0, () => { b.add('paper', box(t - .0045, bh - .006, bd - .004, .0006, 1), { at: [0, bh / 2, -.002], color: '#e9e1cb', grain: 'z' }); for (const e of [-1, 1]) b.add('cloth', box(.0022, bh, bd, .0009, 1), { at: [e * (t / 2 - .0011), bh / 2, 0], color: c, grain: 'y' }); b.add('cloth', box(t, bh, .003, .0013, 1), { at: [0, bh / 2, bd / 2 - .001], color: c, grain: 'y' }); if (R() < .6) paint(box(t * .96, .004, .0006, .0002, 1), [0, bh * .82, bd / 2 + .0006], '#d9b45c'); }, 0, -tip); x += t + .0008 + tip * bh; } });
      // on top: a wooden boat, a ball on a stand
      b.in(-.30, h, .02, .3, () => { wood(new T.ExtrudeGeometry(shape([[-.13, .045], [-.10, 0], [.09, 0], [.15, .05]]), { depth: .05, bevelEnabled: true, bevelSize: .006, bevelThickness: .012, bevelSegments: 3 }), [0, .006, -.025], { color: INK.rust }); wood(turned([[.0045, 0], [.0035, .24], [0, .242]], 14), [0, .05, 0], { grain: 'y' }); b.add('cloth', sheet(8, 12, (u, v) => [.008 + u * .12 * (1 - v), .075 + v * .19, .018 * sin(u * PI) * (1 - v)]), { color: INK.cream, settings: two }); });
      b.in(.22, h, 0, 0, () => { paint(turned([[0, 0], [.055, 0], [.055, .008], [.012, .018], [.010, .05], [0, .05]], 30), [0, 0, 0], INK.plum); paint(new T.SphereGeometry(.075, 36, 24), [0, .125, 0], INK.teal); b.add('metal', new T.TorusGeometry(.083, .003, 8, 48), { at: [0, .125, 0], turn: [0, .4, 0], color: '#b08d4a' }); });
    });
    await slice();
    // chest of drawers against the wall at -z, right of the bed
    b.in(.42, 0, -Z + .24, 0, () => { const w = .80, h = .84, d = .42; paint(box(w, h - .06, d, .004), [0, h / 2 + .02, 0], INK.teal); wood(box(w + .03, .024, d + .025, .005), [0, h + .002, .006]); for (const x of [-1, 1]) for (const z of [-1, 1]) wood(turned([[.012, 0], [.020, .05], [.024, .07]], 18), [x * (w / 2 - .04), 0, z * (d / 2 - .04)], { grain: 'y' });
      for (let i = 0; i < 4; i++) { const y = .165 + i * .183, out = i === 2 ? .055 : .004; paint(box(w - .05, .168, .022, .004), [0, y, d / 2 + out], '#37747a'); if (out > .01) paint(box(w - .08, .13, out + .02, .002), [0, y - .012, d / 2 + out / 2 - .01], '#1f4a4e'); for (const x of [-.2, .2]) wood(turned([[.008, 0], [.007, .012], [.016, .020], [.017, .027], [.010, .032], [0, .033]], 24), [x, y, d / 2 + out + .010], { turn: [H, 0, 0] }); }
      paint(turned([[0, 0], [.05, 0], [.05, .10], [.044, .104], [.044, .006], [0, .006]], 30), [-.28, h + .014, 0], INK.rust); });
    // small table with a sheet of paper on it, a stool, a lamp
    b.in(1.62, 0, -1.40, 0, () => { wood(box(.86, .024, .52, .006), [0, .56, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) wood(turned([[.013, 0], [.021, .40], [.022, .55]], 18), [x * .37, 0, z * .20], { grain: 'y' }); for (const z of [-1, 1]) wood(box(.72, .06, .018, .003), [0, .515, z * .20]);
      b.add('paper', box(.297, .0004, .21, .0001, 1), { at: [.05, .5724, .04], turn: [0, .16, 0], color: '#f4f0e4' }); b.add('metal', turned([[0, 0], [.036, 0], [.036, .10], [.0335, .10], [.0335, .003], [0, .003]], 30), { at: [.31, .572, -.12], color: '#a9adb1' }); for (let i = 0; i < 9; i++) paint(turned([[0, 0], [.0036, 0], [.0036, .15], [.001, .166], [0, .167]], 8), [.31 + cos(i * 2.4) * .016, .577, -.12 + sin(i * 2.4) * .016], [INK.rust, INK.teal, INK.ochre, INK.navy, '#6f8f4e', INK.plum][i % 6], { turn: [sin(i * 2.4) * .16, 0, -cos(i * 2.4) * .16], grain: 'y' });
      paint(turned([[0, 0], [.075, 0], [.075, .010], [.020, .022], [.012, .04], [.012, .27], [0, .27]], 36), [-.29, .572, -.10], INK.ochre); b.add('paper', sheet(48, 6, (u, v) => { const a = u * PI * 2, r = .115 - .045 * v; return [-.29 + cos(-a) * r, .572 + .235 + v * .15, -.10 + sin(-a) * r]; }), { color: '#efe3c6', settings: { side: 2, emissive: night ? '#ffb765' : '#000000', emissiveIntensity: night ? 1.6 : 0 } });
    });
    b.in(1.42, 0, -.92, .5, () => { wood(turned([[0, .30], [.145, .30], [.150, .306], [.150, .322], [.145, .328], [0, .328]], 40), [0, 0, 0]); for (let i = 0; i < 3; i++) { const a = i * 2.094; wood(rod([[cos(a) * .135, 0, sin(a) * .135], [cos(a) * .09, .30, sin(a) * .09]], .013, 2, 12), [0, 0, 0], { grain: 'y' }); } });
    // curtains, drawn back, on a rod
    wood(rod([[-X + .075, 2.24, WIN.z0 - .30], [-X + .075, 2.24, WIN.z1 + .30]], .012, 2, 14), [0, 0, 0], { grain: 'z' }); for (const z of [WIN.z0 - .31, WIN.z1 + .31]) wood(new T.SphereGeometry(.024, 20, 14), [-X + .075, 2.24, z]);
    for (const [z0, z1, e] of [[WIN.z0 - .26, WIN.z0 + .09, 1], [WIN.z1 + .26, WIN.z1 - .09, -1]]) { b.add('cloth', sheet(90, 30, (u, v) => { const tie = Math.exp(-((v - .60) ** 2) * 60) * .55, w = (z1 - z0) * (1 - tie), f = u * PI * 2 * 7.5; return [-X + .075 + (.026 + .012 * v) * sin(f + .7 * sin(v * 2)) * (1 - tie * .5), 2.215 - v * 1.80, z0 + w * u + .006 * cos(f * 2)]; }), { color: '#c8b58e', settings: two }); for (let i = 0; i < 9; i++) b.add('metal', new T.TorusGeometry(.017, .0018, 6, 20), { at: [-X + .075, 2.235, z0 + (z1 - z0) * (i + .5) / 9], color: '#b08d4a' }); b.add('cloth', rod([[-X + .012, 1.17, z0], [-X + .13, 1.13, z0 + e * .08], [-X + .012, 1.15, z0 + e * .17]], .012, 20, 8), { color: INK.rust }); }
    // on the sill: a plant and a pebble
    b.in(-X + .055, WIN.y0 + .013, -.22, 0, () => { b.add('painted', turned([[0, 0], [.038, 0], [.050, .075], [.055, .076], [.055, .092], [.048, .092], [.046, .076], [0, .076]], 34), { color: '#b0623c', settings: { wear: .25 } }); for (let i = 0; i < 17; i++) { const l = .09 + R() * .09, w = .013; b.in(0, .078, 0, i * 2.4, () => b.add('paper', sheet(4, 12, (u, v) => [(u - .5) * w * 2 * max(0, sin(min(1, v * 1.1 + .05) * PI)) ** .7, l * sin(v * 1.3) * .85, .006 + l * v * v * .8 + abs(u - .5) * .004]), { color: ['#4f7a45', '#5e8a4e', '#456d3f'][i % 3], settings: { side: 2, roughness: .5 } })); } });
    b.add('plaster', new T.SphereGeometry(.016, 20, 14).scale(1.3, .7, 1), { at: [-X + .08, WIN.y0 + .024, .30], color: '#8b8a86' });
    await slice();
    // drawings, held up with tape: all four in one picture
    const all = K.cv(840, 600, c => { for (let i = 0; i < 4; i++) c.drawImage(drawing(i), (i % 2) * 420, (i >> 1) * 300); }), pos = [], uv = [], ix = [];
    [[-.62, 1.42, .05], [-.22, 1.36, -.04], [.42, 1.44, .02], [.86, 1.38, -.06]].forEach(([x, y, a], i) => { for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = (u - .5) * .297, q = (v - .5) * .212; pos.push(x + p * cos(a) - q * sin(a), y + p * sin(a) + q * cos(a), -Z + .013); uv.push((i % 2 + .002 + u * .996) / 2, 1 - ((i >> 1) + 1 - (.002 + v * .996)) / 2); } ix.push(...[0, 1, 2, 0, 2, 3].map(k => k + i * 4)); for (const e of [-1, 1]) b.add('paper', box(.034, .016, .0004, .0001, 1), { at: [x + e * .13, y + .100 + e * a * .13, -Z + .0144], turn: [0, 0, e * .7], color: '#dccf9f' }); });
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); pg.setIndex(ix); pg.computeVertexNormals(); const pm = new T.Mesh(NEAR.solo(pg), NEAR.surface('paper', { map: K.tex(all) })); pm.receiveShadow = true; g.add(pm);
  }

  // ---------- on the floor. The blocks are objects of their own, so that they can be knocked over.
  async function toys(g, b) {
    const loose = { blocks: [] }, R = K.rng(51), top = RUG.y, cols = [INK.rust, INK.teal, INK.ochre, INK.sage, INK.cream, INK.plum, INK.navy];
    const block = (x, y, z, ry, w = .034, h = .034, d = .034, c = R() * 7 | 0) => { const o = new T.Object3D(); o.position.set(x, y + h / 2, z); o.rotation.y = ry; o.userData = { size: [w, h, d], ink: cols[c] }; loose.blocks.push(o); return o; };
    // a tower that somebody began beside the line, a gate, and strays
    block(.40, top, .625, .2, .034, .034, .034, 0); block(.402, top + .034, .627, .34, .034, .034, .034, 2); block(.399, top + .068, .624, .1, .034, .034, .034, 1); block(.449, top, .640, -.3, .034, .034, .034, 4); block(-.335, top, .640, .9, .068, .017, .034, 3); block(-.18, top, .735, 1.9, .034, .034, .034, 6); block(.18, top, .74, -.5, .068, .017, .034, 5);
    for (const x of [-.06, .06]) block(-.10 + x, top, .05, 0, .034, .068, .034, x < 0 ? 1 : 3); block(-.10, top + .068, .05, .03, .154, .017, .034, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + R() * .3, r = .07 + R() * .13; block(.98 + cos(a) * r, 0, 1.18 + sin(a) * r * .8, R() * 3); }
    // drawn by shape; a block that is moved by hand needs block.userData.sync()
    const kinds = new Map(); for (const o of loose.blocks) { const k = o.userData.size.join(); kinds.has(k) ? kinds.get(k).push(o) : kinds.set(k, [o]); }
    const paint = NEAR.surface('painted'), ink = new T.Color(); for (const list of kinds.values()) { const im = new T.InstancedMesh(NEAR.solo(box(...list[0].userData.size, .0024, 2)), paint, list.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); list.forEach((o, i) => { im.setColorAt(i, ink.set(o.userData.ink)); o.userData.sync = () => { o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.instanceMatrix.needsUpdate = true; }; o.userData.sync(); }); }
    // crayons, in paper sleeves
    const crayon = (x, y, z, ry, c, l = .09) => b.in(x, y + .0042, z, ry, () => { b.add('paper', turned([[.0042, -l / 2 + .006], [.0042, l / 2 - .020]], 26), { turn: [0, 0, H], color: c, grain: 'y' }); b.add('plastic', turned([[0, -l / 2], [.0037, -l / 2], [.0039, -l / 2 + .0062], [.0039, l / 2 - .0150], [.0037, l / 2 - .0135], [.0011, l / 2], [0, l / 2 + .0004]], 26), { turn: [0, 0, H], color: c, settings: { roughness: .5 } }); for (const e of [-l / 2 + .0105, l / 2 - .0245]) b.add('paper', turned([[.00425, e - .0008], [.00425, e + .0008]], 26), { turn: [0, 0, H], color: '#231f1c', grain: 'y' }); });
    crayon(-.045, top + .002, .665, .5, INK.rust); crayon(.06, top + .002, .775, -1.0, INK.ochre, .074); crayon(-.30, top + .002, .77, 2.2, '#3f7f9c'); crayon(.72, 0, 1.04, .3, '#5b8f4e'); crayon(1.42, 0, .62, 1.9, INK.plum); crayon(-.62, 0, 1.12, -.4, INK.navy);
    // marbles, a spinning top, stacked rings, a ball
    for (const [x, z, y, r, c] of [[.265, .672, top + .001, .008, '#3f8f9c'], [.60, .705, top + .001, .008, '#c8742f'], [1.36, .95, 0, .0125, '#5a8f58']]) b.add('plastic', new T.SphereGeometry(r, 36, 24), { at: [x, y + r, z], color: c, settings: { roughness: .06 }, colors: (px, py, pz) => sin(px * 420 + 4 * sin(py * 260) + pz * 200) > .55 ? '#efe9d8' : c });
    b.in(-.55, .001, 1.18, .4, () => b.add('painted', turned([[0, 0], [.002, .002], [.004, .012], [.026, .030], [.036, .042], [.034, .052], [.010, .060], [.004, .064], [.004, .086], [.006, .092], [0, .095]], 44), { at: [0, .012, 0], turn: [0, 0, 1.02], colors: (x, y) => y > .040 && y < .046 ? INK.cream : y > .052 ? INK.teal : INK.rust }));
    b.in(.10, 0, 1.32, 0, () => { b.add('wood', turned([[0, 0], [.060, 0], [.060, .012], [.009, .016], [.009, .15], [0, .155]], 40), { color: INK.pine }); [[.052, INK.plum], [.046, INK.teal], [.040, INK.sage], [.034, INK.ochre]].forEach(([r, c], i) => b.add('plastic', new T.TorusGeometry(r - .014, .014, 20, 44), { at: [0, .030 + i * .0265, 0], turn: [H, 0, 0], color: c })); });
    b.add('plastic', new T.SphereGeometry(.10, 44, 30), { at: [1.72, .10, .10], settings: { roughness: .45 }, colors: (x, y) => abs(y) < .014 ? INK.cream : y > 0 ? INK.rust : INK.navy });
    // a sock, a picture book left open
    b.in(-1.35, .002, .62, .7, () => b.add('wool', sheet(18, 26, (u, v) => { const a = u * PI * 2, bend = v > .6 ? (v - .6) * 2.2 : 0, w = .034 + .006 * sin(v * 9); return [-cos(a) * w + sin(bend) * .10, .012 + sin(a) * .010 + .004 * sin(v * 15), v * .17 - (1 - cos(bend)) * .05]; }), { color: INK.sage, settings: { side: 2, pile: 1 } }));
    b.in(1.02, 0, 1.58, -.5, () => { for (const e of [-1, 1]) { b.add('cloth', box(.19, .0022, .25, .0008, 1), { at: [e * .096, .0012, 0], color: INK.navy }); b.add('paper', sheet(20, 2, (u, v) => { const k = e < 0 ? 1 - u : u; return [e * k * .185, .004 + .013 * sin(min(1, k * 1.1) * PI) * (1 - k * .5) + (1 - k) * .004, (v - .5) * .24]; }), { color: '#f0ead9', settings: two }); } });
    const book = (x, y, z, ry, w, h, t, c) => b.in(x, y, z, ry, () => { b.add('paper', box(w - .006, t - .004, h - .006, .0006, 1), { at: [.002, t / 2, 0], color: '#e9e1cb' }); for (const e of [0, 1]) b.add('cloth', box(w, .0022, h, .0009, 1), { at: [0, e * (t - .0022) + .0011, 0], color: c }); b.add('cloth', box(.003, t, h, .0013, 1), { at: [-w / 2 + .001, t / 2, 0], color: c, grain: 'z' }); });
    const pile = (x, z, n, seed) => { const q = K.rng(seed); let y = 0; for (let i = 0; i < n; i++) { const t = .008 + q() * .022; book(x + (q() - .5) * .03, y, z + (q() - .5) * .03, (q() - .5) * .9, .16 + q() * .07, .20 + q() * .08, t, cols[q() * 7 | 0]); y += t + .0004; } };
    pile(.02, -1.02, 6, 91); pile(-1.72, 1.10, 5, 92); pile(1.80, -.50, 3, 93); book(-1.42, 0, 1.02, .6, .19, .25, .012, INK.rust); book(.62, 0, -.98, -.7, .17, .22, .016, INK.plum); book(1.55, 0, 1.30, .3, .21, .27, .010, INK.sage);
    b.in(-1.80, 0, .55, 0, () => { b.add('cloth', turned([[0, .004], [.125, .004], [.135, .02], [.150, .19], [.154, .198], [.147, .198], [.128, .03], [0, .03]], 44), { color: '#b79a6a', settings: two }); for (let i = 0; i < 6; i++) b.add('cloth', new T.TorusGeometry(.136 + i * .0028, .004, 8, 50), { at: [0, .03 + i * .031, 0], turn: [H, 0, 0], color: '#a88958' }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .085 : 0; b.add('wool', new T.SphereGeometry(.046, 26, 18), { at: [cos(a) * r, .165 + (i % 3) * .018 + (i ? 0 : .04), sin(a) * r], color: cols[i % 7], settings: { pile: 1 } }); } });
    b.in(.55, 0, 1.20, 2.2, () => { b.add('wood', box(.150, .018, .062, .006), { at: [0, .026, 0], color: INK.pine }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('painted', turned([[0, 0], [.019, 0], [.020, .002], [.020, .008], [.019, .010], [0, .010]], 28), { at: [x * .050, .020, z * .036 - (z > 0 ? 0 : .000)], turn: [H, 0, 0], color: INK.rust });      // the snail: a coil on a board
      const coil = [...Array(40)].map((_, i) => { const a = i / 39 * PI * 5, r = .044 * (1 - i / 46); return [-.018 + cos(a) * r, .083 + sin(a) * r, 0]; }); b.add('painted', rod(coil, .011, 150, 12), { color: INK.teal }); b.add('painted', rod([[-.060, .044, 0], [.0, .043, 0], [.050, .046, 0], [.066, .072, 0], [.070, .092, 0]], .012, 30, 12), { color: INK.ochre }); for (const e of [-1, 1]) b.add('painted', rod([[.070, .096, e * .004], [.078, .118, e * .010]], .0022, 6, 8), { color: INK.ochre }); b.add('cloth', rod([[.075, .026, 0], [.13, .003, .02], [.20, .002, -.02], [.27, .002, .03], [.33, .003, .0]], .0014, 40, 6), { color: INK.cream }); });
    b.in(-.05, 0, 1.55, .4, () => b.add('wool', turned([[.135, .002], [.137, .006], [.080, .012], [.070, .030], [.066, .075], [.050, .092], [0, .098]], 44), { color: INK.plum, settings: { pile: 1, side: 2 } }));
    // cloth flags on a cord across the wall at -z
    const cord = u => [-1.95 + u * 3.7, 2.16 - .20 * 4 * u * (1 - u), -Z + .02]; b.add('cloth', rod([...Array(15)].map((_, i) => cord(i / 14)), .0025, 70, 6), { color: INK.cream }); for (let i = 0; i < 19; i++) { const [x, y, z] = cord((i + .5) / 19); b.add('cloth', sheet(5, 6, (u, v) => [x + (u - .5) * .135 * (1 - v), y - v * .155, z + .008 * sin(u * 4 + i) * v]), { color: cols[(i * 3) % 7], settings: two }); }
    await slice(); return loose;
  }

  // ---------- the rug. Far off it is a woven surface; round a small eye it is a field of yarn.
  function rug(S, g, b, lay, o) {
    const w = RUG.x1 - RUG.x0, d = RUG.z1 - RUG.z0, cx = (RUG.x0 + RUG.x1) / 2, cz = (RUG.z0 + RUG.z1) / 2, m = new T.Mesh(NEAR.solo(new T.PlaneGeometry(w, d).rotateX(-H)), NEAR.surface('wool', { map: rugMap(), pile: 1 })); m.position.set(cx, RUG.y, cz); m.receiveShadow = true; g.add(m);
    const R = K.rng(71), n = Math.round(d / .011); b.add('wool', box(w, RUG.y - .0002, d, .0015, 1), { at: [cx, RUG.y / 2 - .0002, cz], color: '#2a5559' });
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const z = RUG.z0 + (i + .5) * d / n, x = e < 0 ? RUG.x0 : RUG.x1, a = (R() - .5) * .8, l = .038 + R() * .012; b.add('wool', rod([[x, .003, z], [x + e * l * .4, .0026, z + a * l * .3], [x + e * l * .8, .0014, z + a * l], [x + e * l, .0012, z + a * l * 1.3]], .0013, 6, 5), { color: '#d9cba9', grain: 'y' }); }      // the fringe at both ends
    if (o.detail === false || !window.SCALE) return;
    const spot = new T.Object3D(); spot.position.set(...(o.yarn?.p || eyes.floor.p)); spot.position.y = RUG.y; g.add(spot);
    SCALE.detail(S, spot, { near: .6, size: .3, build: async () => {
      const part = new T.Group(), q = new T.Quaternion(), E = new T.Euler(), m4 = new T.Matrix4(), sc = new T.Vector3(), p = new T.Vector3(), c = new T.Color(), track = [...Array(260)].map((_, i) => lay.at(i / 260 * lay.length).p), lite = LOOK.state?.tier !== 'full', ink = (x, z) => rugAt(x - RUG.x0, z - RUG.z0);
      const eye = o.yarn?.p || eyes.floor.p, aim = o.yarn?.t || eyes.floor.t, look = Math.atan2(aim[0] - eye[0], aim[2] - eye[2]), roads = lay.pieces.filter(p => p.kind === 'road').map(p => { const q = p.at(p.len / 2); return { p: q.p, c: cos(q.yaw), s: sin(q.yaw), l: p.len * .35 }; });
      const clear = (x, z, m) => !roads.some(r => { const u = x - r.p.x, v = z - r.p.z; return abs(u * r.s + v * r.c) < r.l + m && abs(u * r.c - v * r.s) < .060 + m; });      // off the ramp of a crossing
      const root = g => { const P = g.attributes.position, C = g.attributes.color; for (let i = 0; i < P.count; i++) { const f = .28 + .80 * min(1, max(0, P.getY(i) / .0046)) ** 1.3; C.setXYZ(i, f, f, f); } return g; };      // dark at its foot, where no light gets
      const arc = (h, w, off = 0, ph = 0) => new T.CatmullRomCurve3([...Array(15)].map((_, i) => { const a = i / 14 * PI, t = i / 14 * PI * 5 + ph, n = off * cos(t); return new T.Vector3(-cos(a) * (w + n) * (1 + .25 * sin(a)), -.0006 + max(0, sin(a)) ** .75 * (h + n), .0009 * sin(a * 2) + off * sin(t)); }));
      const loop = (h, r, n, k, w) => root(NEAR.solo(new T.TubeGeometry(arc(h, w), n, r, k, false)));
      const plied = (h, r, n, k, w) => { const q = NEAR.parts(); for (let i = 0; i < 2; i++) q.add('wool', new T.TubeGeometry(arc(h, w, r * .82, i * PI), n, r, k, false), { grain: 'y' }); return root(q.mesh(null)[0].geometry); };      // two plies wound round each other
      const add = (geo, spots, cast) => { const im = new T.InstancedMesh(geo, NEAR.surface('wool'), spots.length); spots.forEach(([x, z], i) => { const k = .78 + R() * .45; q.setFromEuler(E.set((R() - .5) * 1.1, R() * 6.3, (R() - .5) * .9)); im.setMatrixAt(i, m4.compose(p.set(x, RUG.y, z), q, sc.set(k, k, k))); im.setColorAt(i, c.set(ink(x + (R() - .5) * .0016, z + (R() - .5) * .0016)).multiplyScalar(.82 + R() * .4)); }); im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false; part.add(im); };
      // rings round the eye. Behind it only the first centimetres are made: enough to turn the head, not to walk away
      const field = (r0, r1, s) => { const out = []; for (let z = -r1, i = 0; z < r1; z += s * .87, i++) for (let x = -r1 + (i % 2) * s / 2; x < r1; x += s) { const f = hypot(x, z); if (f < r0 || f > r1) continue; const turn = Math.atan2(x, z) - look; if (f > .035 && cos(turn) < .38) continue; const X0 = eye[0] + x + (R() - .5) * s * .5, Z0 = eye[2] + z + (R() - .5) * s * .5; if (X0 < RUG.x0 + .002 || X0 > RUG.x1 - .002 || Z0 < RUG.z0 + .002 || Z0 > RUG.z1 - .002 || !clear(X0, Z0, .0032)) continue; if (track.some(t => hypot(t.x - X0, t.z - Z0) < .0245)) continue; out.push([X0, Z0]); } return out; };
      const [r0, r1, r2] = lite ? [.030, .09, .24] : [.052, .15, .42], first = field(0, r0, .0027).sort((a, b) => hypot(a[0] - eye[0], a[1] - eye[2]) - hypot(b[0] - eye[0], b[1] - eye[2])), best = lite ? 40 : 220;      // the finest strands go to the few loops right before the eye
      add(plied(.0054, .00036, 20, 6, .0015), first.slice(0, best), true); add(lite ? loop(.0053, .00058, 8, 4, .0015) : plied(.0054, .00036, 14, 4, .0015), first.slice(best), !lite); await slice(); add(loop(.0051, .00068, 7, 4, .0014), field(r0, r1, .0034)); await slice(); add(loop(.0048, .0013, 4, 3, .0016), field(r1, r2, .0058)); await slice();
      // fuzz: single fibres standing off the nearest loops, thinner than a hair and half seen through
      if (!lite) { const fz = [...first, ...field(r0, .085, .0052)], hair = NEAR.solo(new T.TubeGeometry(new T.CatmullRomCurve3([[.0006, .0030, 0], [.0014, .0046, .0003], [.0024, .0055, .0011], [.0030, .0058, .0022], [.0029, .0056, .0033]].map(v => new T.Vector3(...v))), 9, .000016, 3, false)), im = new T.InstancedMesh(hair, NEAR.surface('wool', { transparent: true, opacity: .45, depthWrite: false }), fz.length * 2);
        fz.forEach(([x, z], i) => { for (let j = 0; j < 2; j++) { const k = .7 + R() * .7; q.setFromEuler(E.set((R() - .5) * .8, R() * 6.3, (R() - .5) * .8)); im.setMatrixAt(i * 2 + j, m4.compose(p.set(x, RUG.y - .0002, z), q, sc.set(k, .85 + R() * .3, k))); im.setColorAt(i * 2 + j, c.set(ink(x, z)).lerp(new T.Color('#fff2e0'), .45)); } }); im.frustumCulled = false; part.add(im); }
      // loose fibres, a hair, crumbs
      const k = NEAR.parts(), near = r => { for (;;) { const x = eye[0] + (R() - .5) * r, z = eye[2] + (R() - .5) * r * .8; if (clear(x, z, .003)) return [x, z]; } };
      k.add('plastic', rod([[.02, RUG.y + .006, .575], [.05, RUG.y + .0085, .60], [.09, RUG.y + .0062, .592], [.12, RUG.y + .010, .62], [.17, RUG.y + .006, .61], [.21, RUG.y + .0075, .65]], .00006, 60, 4), { color: '#4a3020' });
      for (let i = 0; i < 26; i++) { const [x, z] = near(.42), r = .0004 + R() * R() * .0011, geo = new T.IcosahedronGeometry(r, 3), P = geo.attributes.position; for (let j = 0; j < P.count; j++) { const f = 1 + .22 * sin(P.getX(j) / r * 5 + i) * cos(P.getZ(j) / r * 4) + .12 * sin(P.getY(j) / r * 9); P.setXYZ(j, P.getX(j) * f, P.getY(j) * f * .7, P.getZ(j) * f); } geo.computeVertexNormals(); k.add('plaster', geo, { at: [x, RUG.y + .0045, z], color: ['#c99a5a', '#b98548', '#d9b57c'][i % 3] }); }
      k.mesh(part); return part;
    } });
  }

  // ---------- where things stand
  const RAILWAY = [['station', .25, 'L'], ['straight', .20], ['road', .12], ['switch', .20, 'L'], ['straight', .13], ['curve', .36, 45, 'L'], ['curve', .36, 45, 'L'], ['curve', .36, 45, 'L'], ['curve', .36, 45, 'L'], ['up', .22, .034], ['bridge', .26], ['down', .22, .034], ['tunnel', .20], ['curve', .36, 45, 'L'], ['curve', .36, 45, 'L'], ['curve', .36, 45, 'L'], ['curve', .36, 45, 'L']];
  const rail = LINE_Y + TOYRAIL.BED.h + TOYRAIL.SLEEPER.h, pile = RUG.y + .0036;      // the tops of the sleepers and of the yarn
  const places = {      // feet; ry 0 looks along +z; the train on the near side runs towards +x
    rails: { p: [.17, rail, .51], ry: -H, size: .015 }, line: { p: [-.08, rail, .51], ry: H, size: .015 }, beside: { p: [.10, pile, .553], ry: -2.0, size: .015 }, carpet: { p: [.16, pile, .612], ry: -2.4, size: .015 },
    sill: { p: [-X + .10, WIN.y0 + .013, .05], ry: H, size: .015 }, floor: { p: [.30, 0, .95], ry: PI, size: .015 }, bed: { p: [-.62, .585, -1.05], ry: .4, size: .015 }, station: { p: [-.21, LINE_Y + .013, .468], ry: 0, size: .015 },
  };
  const eyes = { floor: { p: [.243, .0215, .566], t: [.085, .0325, .505], fov: 58, scale: { size: .015, focus: .13, aperture: 16, floor: .009 }, tall: { p: [.262, .0235, .590], t: [.120, .040, .508], fov: 66 } }, door: { p: [1.78, 1.42, 1.62], t: [-.12, .18, -.10], fov: 56, scale: { size: 1.7 } } };

  async function build(S, o = {}) {
    lights(S, o.light); const g = new T.Group(); S.add(g);
    const b = NEAR.parts(); await shell(S, g, b); await bed(g, b); await furniture(S, g, b); const loose = await toys(g, b);      // everything that stands still, one mesh for each finish
    const lay = TOYRAIL.layout(RAILWAY, { x: -.35, y: LINE_Y, z: .51, yaw: H }); TOYRAIL.build(g, lay, { floor: RUG.y - .001, into: b }); await slice();
    const train = TOYRAIL.train(g, lay, { cars: o.cars, engine: o.engine, at: o.at ?? .38 }); rug(S, g, b, lay, o); b.mesh(g);
    if (S.lookAs === 'night') { const l = new T.SpotLight('#ffbf7a', 7, 6, 1.25, .8, 1.6); l.position.set(1.33, .93, -1.50); l.target.position.set(.1, 0, .5); l.castShadow = true; l.shadow.mapSize.setScalar(1024); l.shadow.camera.near = .12; l.shadow.bias = -.0004; g.add(l, l.target); const f = new T.PointLight('#ffc78c', 1.7, 6, 1.4); f.position.set(.7, 1.9, .3); g.add(f); }
    return { group: g, lay, train, loose, places, eyes };
  }
  return { build, lights, places, eyes, RUG, WIN, DOOR, size: [2 * X, TALL, 2 * Z] };
})();
