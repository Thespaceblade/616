// 616 — three San Francisco places, each a small set of its own made from the shared pieces (districts/sf*.js): an origin, a light,
// a camera at eye level, and the real city past its edge as plain blocks. The places only, as they stand: no film's characters,
// vehicles, props or damage. Development views (dev/sf.html); not on the timeline or the map.
//   sfCalifornia   California Street at Powell, Nob Hill                Shang-Chi and the Legend of the Ten Rings (2021)
//   sfLombard      the crooked block of Lombard, Hyde to Leavenworth    Ant-Man and the Wasp (2018)
//   sfBuenaVista   Buena Vista Avenue West at Java Street               Ant-Man (2015)
(() => {
  const PI = Math.PI;
  const LIGHT = {
    afternoon: { tod: 'afternoon', weather: 'clear', look: 'midday', lit: 0, exp: 1, sky: { top: '#3f74b3', mid: '#b9d0e4', bot: '#a3b1bb', sun: [-.6, .5, .45], sunCol: '#fff0d2', fog: '#b9c8d4', near: 900, far: 9500 }, li: { sky: '#cfe0f0', ground: '#6b6458', hemi: .95, sunCol: '#ffeccd', sun: 3, dir: [-.62, .5, .48] } },
    morning: { tod: 'morning', weather: 'clear', look: 'midday', lit: 0, exp: 1, sky: { top: '#4a7db6', mid: '#c4d6e4', bot: '#a8b3ba', sun: [.6, .5, .4], sunCol: '#fff2d8', fog: '#c0ccd4', near: 800, far: 9000 }, li: { sky: '#d2e1ee', ground: '#6b6458', hemi: .95, sunCol: '#fff0d6', sun: 2.9, dir: [.62, .52, .42] } },
  };
  function view(key, v) {
    async function build(S) {
      S.year = v.year; S.anchors = S.anchors || {}; const p = LOOK.pick(S, v.light, LIGHT); K.sky(S, p.sky); K.lights(S, { ...p.li, size: 420, at: [0, 0, 0] }); S.exposure = p.exp; S.near = .4; S.far = 9500;
      const tall = innerWidth < innerHeight * .8, spot = v.spots[SF.spot], c = { ...(spot || v.cam), ...(tall ? spot ? { fov: spot.fov + 8 } : v.tall : null) }, k = await SF.site(S, v.site, { eyes: [[c.p[0], c.p[2]]], ...v.o }), step = async f => { f(); if (K.slice) await K.slice(); }, up = q => [q[0], (k.floorAt || k.H)(q[0], q[2]) + q[1], q[2]];
      await v.make(k, step, S); S.cam = { p: up(c.p), t: up(c.t), fov: c.fov }; k.eye = S.cam.p; await step(() => k.finish()); S.sf = k.sum;
      // the camera turns about a point just ahead: a drag looks round, and does not fly off through the houses
      const { p: a, t, fov } = S.cam, d = t.map((q, i) => q - a[i]), l = Math.hypot(...d); S.cam = { p: a, t: a.map((q, i) => q + d[i] / l * 2.4), fov };
      await step(() => LONDON.grounded(k, S, 40)); await step(() => LONDON.closeSun(S, 34)); LONDON.keepShadow(S); LONDON.sunReach(S, v.reach || 100); LONDON.bounce(S, '#8d8778', v.fill || 1);
      S.camPlanned = true; S.still = 1; S.swing = 0; S.spin = .2; S.maxPolar = 2; S.camFloor = -90; S.solid = k.solid; S.blocked = k.blocked; S.orbit = { dist: [.4, 1.5], polar: [1.1, 1.95] }; S.onStill = () => { S.scene.fog.near = 700; S.scene.fog.far = 9500; };
      for (const q of v.labels) S.label(...q);
    }
    SC[key] = { at: SF.SITES[v.site], r: 600, sky: 0, build, bare: true, away: true, building: v.building, spots: Object.keys(v.spots) };
  }

  // California Street climbs Nob Hill past Powell and drops four blocks to Grant Avenue; its cable cars run down the middle.
  const cal = (x, w = 0) => [x + .156 * w, -9.6 - .158 * x + w];      // a point on California Street: x along it, w to the south of its middle
  view('sfCalifornia', {
    site: 'california', year: 2021, light: 'afternoon', building: 'Building California Street',
    o: { fine: 58, fair: 150, yard: '#8a877a', lines: [['#c9a43a', .11, -3.05, 0, [cal(-170), cal(425)]], ['#c9a43a', .11, 3.05, 0, [cal(-170), cal(425)]], ['#d5d3ca', .1, 0, 0, [cal(-170, -5.9), cal(425, -5.9)], 2.4]].map(l => l),
      dress(b) { const at = (x, z, r = 9) => Math.hypot(b.x - x, b.z - z) < r;
        if (b.i === 3) return { type: 'grand', skin: 'stucco', col: '#e3dccb', floor: 4.6, w: 1.5, gap: 3.6, baseCol: '#d3cab6', shop: 0 }; if (b.i === 8) return { type: 'grand', skin: 'stucco', col: '#d8cfbc', floor: 4.2, gap: 3.4, w: 1.5, baseCol: '#cbc0aa', canopy: '#5a1f22' }; if (b.i === 22) return { type: 'tower', col: '#dcd5c6', gap: 3.1, w: 1.9, floor: 3.05 };
        if (b.i === 5) return { type: 'grand', skin: 'stucco', col: '#cfa978', cornice: 'grand', trim: '#efe4c9', floor: 3.5, w: 1.15, gap: 2.75, base: 'ashlar', baseCol: '#c79f70', hood: 1 }; if (b.i === 6) return { none: 1 };
        if (b.i === 30) return { type: 'grand', skin: 'brick', col: '#8a5445', trim: '#d8cbb0', cornice: 'dentil', floor: 4.1, w: 1.25, gap: 3.1, base: 'brick', baseCol: '#84463a', hood: 1 }; if (b.i === 26) return { type: 'modern', skin: 'stucco', col: '#c9c2b4', bay: 'none' }; if (b.i === 32) return { type: 'apartment', skin: 'stucco', col: '#e6dac2', escape: 1, cornice: 'bracket' }; if (b.i === 47) return { type: 'apartment', skin: 'brick', col: '#a26a4e', cornice: 'grand', bay: 'square' };
        if (b.i === 4) return { type: 'grand', skin: 'ashlar', col: '#e6e2d6', baseCol: '#dcd7c9', trim: '#f1eee4', floor: 3.7, gap: 3.2, w: 1.35, cornice: 'grand' }; if (b.i === 11) return { type: 'tower', skin: 'stucco', col: '#efece4', gap: 2.35, w: 1.55, floor: 4.05, baseCol: '#cfcac0' }; if (b.i === 16) return { type: 'grand', skin: 'brick', col: '#85503f', floor: 7, gap: 4.6, w: 1.6, base: 'brick', baseCol: '#7c4635', trim: '#cfc4ae', win: 'plain', cornice: 'dentil' };
        if (b.i === 31 || b.i === 51) return { type: 'grand', skin: b.i === 31 ? 'brick' : 'stucco', col: b.i === 31 ? '#a5694c' : '#d9c39a', trim: '#e9d9ae', cornice: 'dentil', floor: 3.7, gap: 2.7, w: 1.3, shop: 1, baseCol: '#8c3a2c', base: 'stucco' }; if (b.i === 17) return { type: 'grand', skin: 'stucco', col: '#d9cfb9', shop: 1 };
        return null; } },
    // on the crest at Powell, looking down the hill to the Financial District and the bay
    cam: { p: [cal(19.5, 4.4)[0], 1.8, cal(19.5, 4.4)[1]], t: [cal(150, .4)[0], 13, cal(150, .4)[1]], fov: 54 }, tall: { fov: 62 },
    spots: { stockton: { p: [cal(118, 5.5)[0], 1.7, cal(118, 5.5)[1]], t: [cal(60, 1)[0], 6, cal(60, 1)[1]], fov: 54 }, grant: { p: [cal(243, -5.2)[0], 1.7, cal(243, -5.2)[1]], t: [cal(300, 1.5)[0], 9, cal(300, 1.5)[1]], fov: 56 } },
    labels: [['California Street at Powell', cal(20)[0], 14, cal(20)[1]]],
    async make(k, step) {
      k.done = [6]; await step(() => SF.houses(k)); await step(() => SF.streets(k)); await step(() => { const [x, z] = [19.4, 1.2]; SF.signalTower(k, x, z); });
      await step(() => { const b = k.B, n = [.987, -.156], C = (q, sx, sz) => { const p = q.ring.reduce((m, v) => v[0] * sx + v[1] * sz > m[0] * sx + m[1] * sz ? v : m); return p; }; for (const [i, sx, sz] of [[31, 1, -1], [51, 1, 1]]) { const p = C(b[i], sx, sz), r = 2.9; SF.pagoda(k, p[0] - n[0] * sx * r * .9 - .156 * r * sz * -.0, p[1] - sz * r * .95, b[i].top - .1, r, n[0], n[1], { tiers: i === 31 ? 3 : 2, wall: i === 31 ? '#d9b98a' : '#e2cfa6' }); } SF.oldStMarys(k, b[16], n[0], n[1]); });
      await step(() => { SF.cableCar(k, ...cal(58, -1.72), -.987, .156); SF.cableCar(k, ...cal(196, 1.72), .987, -.156, { col: '#23403a' }); });
      await step(() => SF.lamps(k, { step: 34 })); await step(() => SF.parked(k, { fill: .82, clear: [[5, -10, 17]] }));
      await step(() => { for (const [w, x] of [[-8.6, -8.5], [8.6, 18.5], [-8.6, 18.8], [8.6, -8.2]]) { const p = cal(x, w); SF.signal(k, p[0], p[1], x < 5 ? [[-.987, .156, 'r'], [w < 0 ? -.156 : .156, w < 0 ? -.987 : .987, 'g']] : [[.987, -.156, 'r'], [w < 0 ? -.156 : .156, w < 0 ? -.987 : .987, 'g']]); } const q = cal(18.2, -9.3), r = cal(-7.7, 9.4); SF.names(k, q[0], q[1], [['CALIFORNIA', .987, -.156], ['POWELL', .16, .987]]); SF.names(k, r[0], r[1], [['CALIFORNIA', .987, -.156], ['POWELL', .16, .987]]); SF.hydrant(k, ...cal(21.5, -7.9)); SF.hydrant(k, ...cal(-14, 8), '#b8b4aa'); SF.bin(k, ...cal(-9.6, 9.6)); SF.bin(k, ...cal(20.4, -9.7)); SF.meters(k, [30, 36, 42, 48, 54, 60].map(x => cal(x, 8.2))); });
      await step(() => SF.trees(k, { near: 46, mid: 130 })); await step(() => { SF.bushes(k); SF.clips(k); });
      await step(() => SF.backdrop(k, { noTall: (x, z, h) => { const p = SF.xz(k, ...SF.PYRAMID); return Math.hypot(x - p[0], z - p[1]) < 60; } })); await step(() => { SF.pyramid(k); SF.bayBridge(k); });
    },
  });

  // Lombard's crooked block: eight turns of brick between beds of hydrangeas, stairs up either side.
  view('sfLombard', {
    site: 'lombard', year: 2018, light: 'morning', building: 'Building Lombard Street',
    o: { fine: 60, fair: 140, yard: '#6a7050', lines: [], plant: .6, bank: [-80, -24, 50, 30, 900], noCross: (x, z) => x > -88 && x < 49 && z > -22 && z < 22, dress(b) { if (b.i === 53) return { type: 'victorian', col: '#e3c878', roof: 'hip', trim: '#f4efdf', roofCol: '#55504b' }; if ([139, 97, 42].includes(b.i)) return { type: 'edwardian', skin: 'shingle', col: '#7b5c44', trim: '#e9dfc9' }; if (b.i === 32) return { type: 'stucco', col: '#ead9c0', cornice: 'tile' }; if ([49, 100, 105, 106, 147, 69].includes(b.i)) return { type: b.i === 49 ? 'modern' : 'stucco', col: ['#ecdfc8', '#e3cdb4', '#efe6d4', '#dfd8ca'][b.i % 4], cornice: b.i % 2 ? 'cap' : 'tile', bay: b.i % 2 ? 'angled' : 'square' }; if (b.i === 40) return { type: 'stucco', col: '#f0e8d8', cornice: 'tile' }; if (b.i === 16) return { type: 'modern', col: '#d9c7b0', balcony: 1 }; if (b.i === 55) return { skin: 'shingle', col: '#6d5850', cornice: 'bracket', trim: '#d8c7ad' }; return null; } },
    // at the foot of it, from Leavenworth Street
    cam: { p: [59.5, 1.7, -13.6], t: [10, 15.5, -4.5], fov: 52 }, tall: { fov: 64, t: [16, 15, -5] },
    spots: { bend: { p: [-40, 1.65, -3.6], t: [-8, -8, -1.5], fov: 60 }, top: { p: [-85.6, 1.7, 11.4], t: [-30, -4, .5], fov: 56 } },
    labels: [['Lombard Street, the crooked block', -10, 22, -3]],
    async make(k, step) {
      await step(() => SF.houses(k)); await step(() => { SF.streets(k); SF.drape(k, k.yard.tint('#5d6b3f'), k.D.bed, (x, z) => k.tuck(x, z, 0), { grid: k.D.curl.bed }); }); await step(() => SF.curl(k));
      await step(() => SF.lamps(k, { step: 36, where: (x, z) => !(x > -84 && x < 48 && z > -22 && z < 20) })); await step(() => SF.parked(k, { fill: .85, where: (x, z, nx, nz) => x > 62 && Math.abs(z + 16) < 14 ? nz > .5 ? false : 'perp' : !(x > -84 && x < 48 && z > -24 && z < 22), clear: [[55, -12, 12], [-93, 10, 12]] }));
      await step(() => { const P = [[56.5, 5.5], [70, 3.4], [104, -2], [140, -7.8]]; SF.wires(k, P.map(([x, z]) => [x, z - .2])); SF.names(k, 48.4, 3.4, [['LOMBARD', .987, -.16], ['LEAVENWORTH', .16, .987]]); SF.names(k, -84.2, 22.4, [['LOMBARD', .987, -.16], ['HYDE', .16, .987]]); SF.hydrant(k, 62.2, -22.6); SF.bin(k, 49.2, 5.6); });
      await step(() => SF.trees(k, { near: 50, mid: 130, tall: (x, z) => k.surf(x, z) === 3 ? 3.4 : 99 })); await step(() => { SF.bushes(k); SF.clips(k); }); await step(() => SF.backdrop(k)); await step(() => { SF.coitTower(k); SF.bayBridge(k); SF.pyramid(k); });
    },
  });

  // Buena Vista Avenue West winds round the foot of the park; Java Street meets it at a corner house with a round tower.
  const CORNER = { skin: 'shingle', col: '#5b4536', trim: '#b0905a', sash: '#d9c79c', roof: 'ring', roofCol: '#3b3431', cornice: 'bracket', bay: 'flat', win: 'sash', type: 'victorian', hood: 1, floor: 3.5, door: '#6b4426', garage: 1, gateCol: '#6a4f3a', head: .14, gap: 2.7, base: 0, arch: 1 };
  view('sfBuenaVista', {
    site: 'buenavista', year: 2015, light: 'morning', building: 'Building Buena Vista Avenue',
    o: { fine: 62, fair: 130, yard: '#737258', lines: [], plant: .5, dress: b => b.i === 20 ? CORNER : null },
    cam: { p: [23.5, 1.7, 8.5], t: [-5, 7.4, .4], fov: 50 }, tall: { fov: 62 },
    spots: { java: { p: [-23.5, 1.7, 32.2], t: [0, 9, 9.5], fov: 56 }, park: { p: [18, 1.7, -22], t: [-4, 6, 6], fov: 58 } },
    labels: [['Buena Vista Avenue West at Java Street', -5, 20, 2]],
    async make(k, step) {
      CORNER.avoid = SF.cornerTower(k, k.B[20], { where: 1 }); await step(() => SF.houses(k)); await step(() => { SF.cornerTower(k, k.B[20], { st: CORNER }); }); await step(() => SF.streets(k));
      await step(() => SF.lamps(k, { step: 30, globe: 1 })); await step(() => SF.parked(k, { fill: .72, clear: [[12, 4, 9]] })); await step(() => { SF.hydrant(k, 9.6, .4); SF.names(k, 8.9, 5.4, [['BUENA VISTA W', .2, .98], ['JAVA', .8, -.6]]); SF.wires(k, [[-39, 53.2], [-19, 36.7], [2.4, 19.2]], { h: 9.5 }); });
      // the park: cypress, pine and oak up the slope
      await step(() => { const R = K.rng(37), more = [], w = k.win; k.inPark = k.region(90, 0); for (let i = 0; i < 900 && more.length < 330; i++) { const x = 10 + R() * (w[2] - 10), z = w[1] + R() * (w[3] - w[1]), kind = ['cypress', 'round', 'pine', 'gum', 'round', 'olive'][Math.floor(R() * 6)]; if (k.surf(x, z) !== 0 || k.house(x, z) || !k.inPark(x, z) || more.some(q => Math.hypot(q.x - x, q.z - z) < 4.6)) continue; more.push({ x, z, kind, h: 6 + R() * (kind === 'round' || kind === 'olive' ? 5 : 11) }); } SF.trees(k, { near: 40, mid: 95, more }); for (let i = 0; i < 1500; i++) { const x = 10 + R() * 60, z = -70 + R() * 130; if (k.surf(x, z) === 0 && k.inPark(x, z)) k.bushes.push([x, k.H(x, z) + .1, z, .4 + R() * .8, R()]); } });
      await step(() => { SF.bushes(k); SF.clips(k); }); await step(() => SF.backdrop(k));
    },
  });
})();
