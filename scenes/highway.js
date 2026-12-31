// 616 | Washington, D.C.: the Southwest Freeway (I-395) where it crosses 4th Street SW on a bridge. The place, and a traffic pile-up on it.
//
//   HIGHWAY.build(S) -> { ground(x, z), deck, street }     freeway, street, blocks, landmarks far off. deck: height of the road on top
//   HIGHWAY.pileup(S, P)                                   an ordinary crash: a jackknifed lorry, cars run into each other, one on fire (core/wreckage.js)
//   SC.highway                                             both, as a scene; SC.highway.points: 'deck', among the wrecks, and 'under', on the street
//
// Frame: metres; x east along the freeway, z south, y = 0 at the street. The middle is 38.88394 N, 77.01756 W.
// From the map: that the freeway crosses the street there, and the bearings and distances of the Capitol and the Washington Monument.
// Judged: every size of the bridge, the straight and level freeway, the blocks (typical offices of Southwest, none copied), signs, trees and traffic.
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, max } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const AT = [38.88394, -77.01756], DECK = 7.4, HALF = 14.4, LANE = 3.6, LEN = 413, ROAD = 7.2, WALK = 12.6;   // half widths: deck, street, street with its sidewalks
  const PIERS = Array.from({ length: 15 }, (_, i) => 21 + i * 28).flatMap(x => [-x, x]).sort((a, b) => a - b);
  const lanes = s => [0, 1, 2].map(i => s * (1.9 + LANE * (i + .5)));   // middles, from the median out
  const ground = (x, z, y = DECK) => y > 3 && abs(z) < HALF && abs(x) < LEN ? DECK : abs(x) < ROAD || abs(abs(z) - 27) < 5 ? 0 : .15;

  function sign(lines, w, h) {
    const c = K.cv(512, Math.round(512 * h / w), g => { const H = 512 * h / w; g.fillStyle = '#0b5a3c'; g.fillRect(0, 0, 512, H); g.strokeStyle = g.fillStyle = '#e8ece8'; g.lineWidth = 7; g.strokeRect(9, 9, 494, H - 18); g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([t, px], i) => { g.font = `700 ${px}px Arial`; g.fillText(t, 256, H * (i + .75) / (lines.length + .5), 470); }); });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), K.std('#ffffff', .5, 0, { map: K.tex(c, true) })); m.receiveShadow = true; return m;
  }

  async function build(S) {
    CARS.of(S, 'dc');   // Washington's number plates on every vehicle here
    const k = K.kit({ to: S, ...K.kit.baked }), { shape: Q } = K.kit, conc = K.surface('concrete'), steel = K.surface('steelwork'), metal = K.surface('metal'), box = (f, c, ...a) => k.put(Q.cube, f, c, ...a), R = K.rng(395);
    const road = (tint, m = 9) => K.std(tint, .92, 0, { map: K.ground.scaled(K.surfaces.road(), m) }), walkMat = K.std('#c9c5bb', .9, 0, { map: K.ground.scaled(K.surfaces.walk(), 6) });
    const flat = (mat, x, z, w, d, y) => { const g = new T.PlaneGeometry(w, d); g.rotateX(-PI / 2); g.translate(x, y, z); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); const m = new T.Mesh(g, mat); m.receiveShadow = true; S.add(m); return m; };

    // ---- the ground, 4th Street, and the frontage streets at both sides of the freeway
    flat(K.std('#5f6b52', .97), 0, 0, 9000, 9000, -.3); const street = road('#cfcfcf'), top = road('#e2e0da', 7);
    flat(street, 0, 0, ROAD * 2, 900, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) flat(street, q * (ROAD + 221), s * 27, 442, 10, 0);
    for (const q of [-1, 1]) for (const [z, d] of [[0, 44], [-241, 418], [241, 418]]) flat(walkMat, q * (WALK - 2.7), z, 5.4, d, .15);
    for (const q of [-1, 1]) { flat(K.std('#8f8b80', .97, 0, { map: K.ground.scaled(K.surfaces.walk(), 6) }), q * (WALK + 209), 0, 418, 44, .14); for (const s of [-1, 1]) { flat(walkMat, q * (WALK + 209), s * 34.6, 418, 5.2, .15); flat(K.ground.lawn('#5d7440', { worn: .4 }), q * (WALK + 209), s * 118, 418, 162, .13);
      box(conc, '#b9b5aa', q * ROAD, .07, s * 241, .18, .17, 418); } box(conc, '#b9b5aa', q * ROAD, .07, 0, .18, .17, 44); }
    for (const q of [-1, 1]) for (const z of [-32, -22, 22, 32]) box(conc, '#b9b5aa', q * (ROAD + 211), .07, z, 422, .17, .18);
    await K.slice();

    // ---- the bridge: girders, cross frames, bearings, piers, deck, walls
    for (let i = 0; i + 1 < PIERS.length; i++) { const a = PIERS[i], b = PIERS[i + 1], L = b - a, m = (a + b) / 2;
      for (let j = 0; j < 9; j++) { const z = -12.8 + j * 3.2, c = '#6f7f78'; box(steel, c, m, DECK - 1.13, z, L - .12, 1.4, .025); box(steel, c, m, DECK - .44, z, L - .12, .04, .42); box(steel, c, m, DECK - 1.84, z, L - .12, .05, .5);
        for (const e of [a + .45, b - .45]) box(metal, '#4d4a45', e, DECK - 1.94, z, .5, .13, .42); if (j === 0 || j === 8) for (let x = a + 2; x < b; x += 2.4) box(steel, c, x, DECK - 1.13, z, .02, 1.36, .22); }
      for (let x = a + 5.5; x < b - 2; x += 5.6) for (let j = 0; j < 8; j++) { const z = -11.2 + j * 3.2; k.rod(Q.drum(5), steel, '#66756f', [x, DECK - .62, z - 1.55], [x, DECK - 1.66, z + 1.55], .035, .035); k.rod(Q.drum(5), steel, '#66756f', [x, DECK - 1.66, z - 1.55], [x, DECK - .62, z + 1.55], .035, .035); }
      box(conc, '#aaa69b', m, DECK - .22, 0, L, .4, HALF * 2); }
    for (const x of PIERS) { box(conc, '#a5a196', x, DECK - 2.55, 0, 1.5, 1.1, HALF * 2 - 1.4); for (const z of [-10.4, -3.5, 3.5, 10.4]) { k.put(Q.drum(18), conc, '#a09c91', x, (DECK - 3.1) / 2, z, .56, DECK - 3.1, .56); box(conc, '#97938a', x, .28, z, 1.7, .4, 1.7); }
      for (const s of [-1, 1]) k.rod(Q.drum(8), steel, '#54585a', [x + .85, DECK - .5, s * (HALF - 1.2)], [x + .85, .2, s * (HALF - 1.2)], .09, .09); }
    const wall = new T.Shape([[-.3, 0], [.3, 0], [.3, .08], [.15, .33], [.09, .86], [-.09, .86], [-.15, .33], [-.3, .08]].map(p => new T.Vector2(...p)));
    for (const z of [-HALF + .3, 0, HALF - .3]) { const g = new T.ExtrudeGeometry(wall, { depth: LEN * 2, bevelEnabled: false }); g.rotateY(PI / 2); g.translate(-LEN, DECK, z); const m = new T.Mesh(g, K.surface('concrete', { color: '#b7b3a8' })); m.castShadow = m.receiveShadow = true; m.name = 'Barrier'; S.add(m); }
    flat(top, 0, 0, LEN * 2, HALF * 2 - 1, DECK); await K.slice();
    for (const x of PIERS) { box(metal, '#3b3a38', x, DECK + .004, 0, .12, .014, HALF * 2 - 1.2); for (const e of [-.22, .22]) box(conc, '#8a867c', x + e, DECK + .003, 0, .28, .01, HALF * 2 - 1.2); for (const s of [-1, 1]) box(metal, '#1c1c1c', x + 1.6, DECK + .004, s * (HALF - 1), .7, .014, .4); }

    // ---- paint, cracks and wear, one flat sheet
    const P = WRECKAGE.sheet(.014), quad = (x, z, w, d, y, c, a, ry = 0) => { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P.vert(x + (i * w * cos(ry) + j * d * sin(ry)) / 2, y, z + (-i * w * sin(ry) + j * d * cos(ry)) / 2, ...c, a)); P.tri(v[0], v[2], v[1], v[0], v[3], v[2]); };
    const WHITE = [.6, .6, .57], YELLOW = [.55, .36, .05], TAR = [.012, .012, .013], worn = (x0, x1, z, y, c, along) => { for (let t = x0; t < x1; t += 1.5) { const l = Math.min(1.5, x1 - t), a = .45 + .45 * R(); along ? quad(t + l / 2, z, l, .13, y, c, a) : quad(z, t + l / 2, .13, l, y, c, a); } };
    for (const s of [-1, 1]) { worn(-LEN, LEN, s * 1.7, DECK, YELLOW, 1); worn(-LEN, LEN, s * (1.9 + LANE * 3 + .1), DECK, WHITE, 1); for (const n of [1, 2]) for (let x = -LEN; x < LEN; x += 12) worn(x, x + 3, s * (1.9 + LANE * n), DECK, WHITE, 1);
      for (const z of lanes(s)) for (const t of [-.8, .8]) quad(0, z + t, LEN * 2, .55, DECK - .004, TAR, .16); }
    for (let i = 0; i < 46; i++) { let x = (R() - .5) * 260, z = (R() - .5) * 24, a = R() * 6.28; for (let j = 0; j < 7; j++) { const l = .5 + R(); quad(x + cos(a) * l / 2, z - sin(a) * l / 2, l, .022, DECK, TAR, .5, a); x += cos(a) * l; z -= sin(a) * l; a += (R() - .5) * .5; if (abs(z) > 13) break; } }
    for (const q of [-.12, .12]) { worn(-200, -34, q, 0, YELLOW); worn(-20, 20, q, 0, YELLOW); worn(34, 200, q, 0, YELLOW); } for (const s of [-1, 1]) for (let z = -200; z < 200; z += 12) if (abs(abs(z) - 27) > 9) worn(z, z + 3, s * 3.5, 0, WHITE);
    for (const s of [-1, 1]) for (const z of [20.4, 33.6]) { for (let x = -6.6; x < 7; x += 1.2) quad(x, s * z, .6, 2.6, 0, WHITE, .5 + .4 * R()); quad(s * (z > 27 ? -1 : 1) * 3.6, s * (z > 27 ? 36 : 18), 6.6, .4, 0, WHITE, .75); }
    P.done(S, 'Paint and cracks');

    // ---- lamps, sign gantry, signals
    const col = '#8b8f91'; for (const x of [-392, -350, -308, -266, -224, -182, -140, -98, -56, -14, 28, 70, 112, 154, 196, 238, 280, 322, 364, 406]) for (const s of [-1, 1]) { const z = s * (HALF - .3); k.rod(Q.taper(.55, 10), metal, col, [x, DECK + .8, z], [x, DECK + 10.4, z], .11, .11); k.rod(Q.drum(8), metal, col, [x, DECK + 10.2, z], [x, DECK + 10.9, z - s * 2.6], .05, .05); box(metal, '#6d7173', x, DECK + 10.9, z - s * 2.9, .32, .13, .8); }
    const gx = -58, gy = DECK + 6.6; for (const z of [-HALF + .3, HALF - .3]) k.rod(Q.drum(12), metal, col, [gx, DECK + .6, z], [gx, gy + 1.7, z], .17, .17);
    for (const [y, x] of [[0, -.5], [0, .5], [1.4, -.5], [1.4, .5]]) k.rod(Q.drum(6), metal, col, [gx + x, gy + y, -HALF], [gx + x, gy + y, HALF], .055, .055);
    for (let z = -HALF, i = 0; z < HALF - 1; z += 1.44, i++) for (const x of [-.5, .5]) k.rod(Q.drum(5), metal, col, [gx + x, gy + (i % 2) * 1.4, z], [gx + x, gy + (1 - i % 2) * 1.4, z + 1.44], .03, .03);
    [[[['SOUTH  395', 74], ['Richmond', 84]], 4.2], [[['Maine Ave SW', 74], ['Waterfront', 74], ['EXIT ONLY', 56]], 10]].forEach(([L, z]) => { const m = sign(L, 4.8, 2.9); m.position.set(gx + .72, gy + .8, z); m.rotation.y = PI / 2; S.add(m); box(metal, '#7c8082', gx + .66, gy + .8, z, .06, 2.9, 4.8); });
    { const m = sign([['4th St SW', 100]], 1.7, .42); m.position.set(ROAD + 1.02, 3.1, 20.12); S.add(m); }
    for (const s of [-1, 1]) for (const q of [-1, 1]) { const x = q * (ROAD + .8), z = s * (q * s > 0 ? 34 : 20), c = '#2e3a33'; k.rod(Q.drum(10), steel, c, [x, .15, z], [x, 6.2, z], .09, .09); k.rod(Q.drum(8), steel, c, [x, 5.7, z], [x - q * 4.6, 6, z], .055, .055);
      for (const e of [x - q * 4.4, x]) { box(steel, '#c9a227', e, e === x ? 3.3 : 5.4, z, .34, 1.05, .28); ['#ff3a22', '#40300c', '#0c3020'].forEach((h, i) => k.put(Q.ball(8, 6), K.surface('enamel'), h, e, (e === x ? 3.3 : 5.4) + .32 - i * .32, z + s * .13, .11, .11, .08)); } }
    k.finish(); await K.slice();

    // ---- blocks of offices and flats, eight or nine floors at most; trees along the streets
    const TYPE = ['curtain', 'whitebrick', 'prewar', 'curtain'], tones = ['#cfc8b8', '#b9a48c', '#d6d2c8', '#a99a88', '#c4b7a2'];
    for (const q of [-1, 1]) for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const w = 46 + R() * 18, d = 32 + R() * 12, h = [13.2, 19.8, 23.1, 29.7][R() * 4 | 0], x = q * (WALK + 8 + 36 + i * 78), z = s * ((s > 0 ? 98 : 62) + row * 62), ty = TYPE[R() * 4 | 0], ro = K.surface('concrete', { color: '#8b8880' });
      const m = new T.Mesh(K.facades.box(w, h, d, ty), [K.facades.material(ty, 40 + (R() * 9 | 0), { height: h, tint: tones[R() * 5 | 0] }), ro]); m.position.set(x, .1, z); m.castShadow = m.receiveShadow = true; S.add(m);
      const e = K.kit({ to: S, ...K.kit.baked }); e.at(x, h + .1, z, 0, () => { for (const a of [-1, 1]) { e.put(Q.cube, conc, '#a7a398', 0, .4, a * (d / 2 - .15), w, .8, .3); e.put(Q.cube, conc, '#a7a398', a * (w / 2 - .15), .4, 0, .3, .8, d - .6); } e.put(Q.cube, metal, '#9a9c9c', w * .1, 1.6, 0, w * .28, 3.2, d * .36); e.put(Q.cube, metal, '#8a8d8e', -w * .26, .9, d * .1, 4, 1.8, 3); }); e.finish(); if (i === 2) await K.slice(); }
    const trees = []; for (const q of [-1, 1]) { for (let z = 41; z < 190; z += 10.5) for (const s of [-1, 1]) trees.push({ x: q * (ROAD + 1.5), z: s * z, y: .15, h: 8 + R() * 4, r: 3.1 + R(), kind: R() < .6 ? 'elm' : 'oak' }); for (let x = 24; x < 300; x += 12) for (const s of [-1, 1]) trees.push({ x: q * x, z: s * 36, y: .15, h: 7 + R() * 4, r: 3 + R(), kind: R() < .5 ? 'oak' : 'elm' }); }
    K.nature.plant(S, trees, { season: 'summer', eye: [40, 20, 50], many: true }); await K.slice();

    // ---- far off: the Capitol, 734 m east and 662 m north, and the Washington Monument, 1534 m west and 615 m north
    const far = K.kit({ to: S, ...K.kit.baked }), st = K.surface('stone'), w = '#e4e0d6';
    far.at(734, 14, -662, 0, () => { far.put(Q.cube, st, w, 0, 10, 0, 107, 26, 229); far.put(Q.cube, st, w, 0, 25, 0, 40, 6, 46); far.put(Q.drum(32), st, w, 0, 33, 0, 20, 12, 20); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; far.put(Q.drum(6), st, w, cos(a) * 18, 45, sin(a) * 18, .9, 13, .9); } far.put(Q.drum(32), st, '#c9c6be', 0, 45, 0, 15, 13, 15); far.put(Q.drum(32), st, w, 0, 52.5, 0, 19, 2, 19); far.put(Q.drum(32), st, w, 0, 56.5, 0, 14.5, 7, 14.5); far.put(Q.dome(32, 12), st, w, 0, 59.5, 0, 14.5, 17, 14.5); far.put(Q.drum(14), st, w, 0, 79, 0, 2.8, 7, 2.8); far.put(Q.cone(12), st, '#8c9088', 0, 85, 0, 1.6, 6, 1.6); });
    far.put(Q.taper(5.25 / 8.4, 4), st, '#dcd7cc', -1534, 86, -615, 11.88, 152.3, 11.88, 0, PI / 4); far.put(Q.cone(4), st, '#dcd7cc', -1534, 170.5, -615, 7.42, 16.8, 7.42, 0, PI / 4); far.finish();
    return { ground, deck: DECK, street: 0, lanes };
  }

  // Eastbound (the south side) is blocked; westbound has slowed to look. Below, the street goes on as usual.
  function pileup(S, P) {
    const W = WRECKAGE.of(S, { seed: 44, ground: (x, z) => P.ground(x, z) }), e = P.lanes(1), w = P.lanes(-1), E = PI / 2, below = (x, z) => P.ground(x, z, 0), c = (type, x, z, ry, o = {}) => W.car(type, { x, z, ry, ...o }), y = P.deck;
    c('truck', 20.5, e[1] + .4, E + .85, { col: '#c9ccc9', col2: '#d9d7cf', wreck: .35, flat: 'FL', doors: 'FL' }); c('sedan', 5.6, e[0] + .5, E - .5, { col: '#7c1f1c', wreck: .85, burnt: .55, flat: 'FL FR' });
    c('suv', -1.4, e[1] - .4, E + .3, { col: '#3b4a5a', wreck: .6, doors: 'FL RL', flat: 'FR' }); c('compact', -3, e[2] + .2, E - 2.1, { col: '#c7b98a', wreck: .55 }); c('sedan', 32.5, e[2] - .6, E + .2, { col: '#dfe1e0', wreck: .7, flip: 'roof' });
    c('minivan', -10.5, e[0], E + .06, { col: '#6e7b77', wreck: .25, doors: 'FL', brake: 1 }); c('pickup', -11.5, e[2], E - .12, { col: '#28343f', brake: 1 });
    W.skid([[-24, e[0]], [-10, e[0] + .2], [3, e[0] + .4]]); W.skid([[-20, e[1]], [-6, e[1] + .3], [4, e[1] + 1], [18, e[1] + .4]], { track: 1.9, w: .3 }); W.skid([[-16, e[2]], [-5, e[2] - .8], [10, e[2] - 1.6], [30, e[2] - .4]]);
    W.scorch({ x: 6.6, z: e[0] + 1, r: 3.2 }); W.stain({ x: -.2, z: e[1] + 1.2, r: 1.1 }); W.stain({ x: 18.5, z: e[1] + 1.7, r: 1.5 }); W.pit({ x: 26.5, z: e[2] - 1.2, r: .55 });
    W.debris({ x: 6, z: e[1], r: 7, n: 90 }); W.debris({ x: 3, z: e[1], r: 8, n: 700, kind: 'glass', dir: [6, 0] });
    W.fire({ at: [6.9, y + .75, e[0] + 1.2], size: 1.3 }); W.smoke({ at: [6.9, y + 1.1, e[0] + 1.2], to: [17, 25, -9], size: 1.7, top: 10, n: 54, hot: .05 });
    const R = K.rng(12), T1 = ['sedan', 'suv', 'compact', 'minivan', 'sedan', 'van', 'pickup'], C1 = ['#c9ccd1', '#22262b', '#7d8287', '#8c2620', '#27405e', '#e4e5e2', '#4d5a4c'], any = L => L[R() * L.length | 0], F = CARS.of(S);
    for (const [i, z] of e.entries()) for (let x = -20 - i * 2.4; x > -150; x -= 7 + R() * 5) F.add(any(T1), { x, y, z: z + (R() - .5) * .3, ry: E, col: any(C1), brake: 1 });
    for (const z of w) for (let x = -140 + R() * 9; x < 150; x += 13 + R() * 16) F.add(any(T1), { x, y, z, ry: -E, col: any(C1) });
    F.add('bus', { x: 1.9, y: 0, z: 58, ry: PI }); for (const [x, z, ry] of [[-1.8, 43, 0], [1.8, 74, PI], [5.2, -46, PI], [-1.8, -58, 0], [-5.2, 4, 0]]) F.add(any(T1), { x, y: 0, z, ry, col: any(C1) });
    for (const q of [-1, 1]) for (const s of [-1, 1]) for (let x = 18; x < 130; x += 6.4) if (R() < .7) F.add(any(['sedan', 'suv', 'compact']), { x: q * x, y: 0, z: s * 30.7, ry: E, col: any(C1) });
    return W.finish();
  }

  const CAMS = { main: { p: [47, 24, 47], t: [3, 6.2, 2], fov: 42 }, mainTall: { p: [50, 30, 58], t: [5, 8, 3], fov: 56 }, deck: { p: [-9, DECK + 2.1, 11.6], t: [6, DECK + .9, 5], fov: 52 }, deckTall: { p: [-11, DECK + 2.6, 11.8], t: [5, DECK + 1.2, 5.6], fov: 66 }, under: { p: [-4.6, 2, 37], t: [1.5, 5, 6], fov: 56 }, underTall: { p: [-4, 2, 42], t: [1, 6, 6], fov: 66 } };
  const pick = n => (innerWidth < innerHeight * .8 && CAMS[n + 'Tall']) || CAMS[n], points = () => [{ id: '', name: 'From above', ...pick('main') }, { id: 'deck', name: 'On the freeway', ...pick('deck'), orbit: { az: [-.3, .4], dist: [.6, 1.1], polar: [1.2, 1.55] }, camFloor: DECK + .6 }, { id: 'under', name: 'Fourth Street', ...pick('under'), orbit: { az: [-.12, .2], dist: [.7, 1.2], polar: [1.2, 1.66] }, camFloor: .8 }];
  async function scene(S) {
    S.key = 'highway'; S.year = 2014; S.anchors = S.anchors || {}; S.when = { at: 'dc', date: '2014-07-08', hour: 15.2, weather: 'broken', see: [900, 8200] };
    LOOK.start(S, 'highway', { size: 190 }); const P = await build(S); await K.slice(); pileup(S, P); const c = pick('main');
    S.cam = { ...c }; S.camPlanned = true; S.near = .2; S.far = 9000; S.still = 1; S.swing = 0; S.spin = .12; S.maxPolar = 1.36; S.camFloor = DECK + 3; S.shadowSpan = 60; S.orbit = { az: [-.45, .45], dist: [.45, 1.3], polar: [.7, 1.36] };
  }
  window.HIGHWAY = { build, pileup, ground, AT, DECK, HALF };
  SC.highway = { at: AT, r: 900, sky: 0, build: scene, bare: true, away: true, building: 'Building the Southwest Freeway', points, spots: points };
})();
