// 616 | Washington, D.C.: four real places, each its own small set, from the parts in districts/dc.js.
//   dcriver       the Potomac at Theodore Roosevelt Island      Captain America: The Winter Soldier
//   dcmonument    the Washington Monument                       Spider-Man: Homecoming
//   dcwhitehouse  the White House from the south lawn           Captain America: Brave New World
//   dchains       Hains Point, East Potomac Park, in blossom    Captain America: Brave New World
// The places as they are; the Monument and Hains Point have their events in them (scenes/monument.js, scenes/hains.js). On the timeline and the map (pages/data.js); dev/dc.html opens them on their own.
(() => {
  'use strict';
  const PI = Math.PI;
  // at: the middle of the set. cam: metres about it; p and t heights are above the ground (or the river) under them. tall: a phone held upright.
  // dress(W, S): what stands here beyond the ground, the water and the backdrop that K.dc.build lays.
  const VIEWS = {
    // Low on the water off Little Island, the wooded south end of the island ahead and the bridge going over.
    dcriver: { place: 'river', at: [38.892186, -77.060484], name: 'The Potomac at Theodore Roosevelt Island', season: 'summer', look: 'day', hour: 16.2, shadow: 130, mirror: { chop: .2 },
      cam: { p: [104, 2, -68], t: [62, 6.2, -42], fov: 54 }, tall: { p: [106, 2, -70], t: [66, 8, -45], fov: 70 }, orbit: { az: [-.5, .5], dist: [.6, 1.25], polar: [1.3, 1.74] },
      labels: [['Theodore Roosevelt Island', 38.8932, -77.0600, 26], ['Theodore Roosevelt Bridge', 38.8921, -77.0585, 17]],
      dress(W) {
        const q = K.rng(1932), under = [], ferns = []; W.trees({ close: W.lite ? 22 : 34, mid: W.lite ? 60 : 95, shade: 75, wood: false }); W.bank(); W.shallows(); K.dc.marks.girders(W, { r: 160 });
        // the wood's floor by the bank: ferns, saplings
        for (let i = 0; i < 5200; i++) { const x = (q() * 2 - 1) * W.r, z = (q() * 2 - 1) * W.r; if (W.kind(x, z) !== 2 || Math.hypot(x - W.eye[0], z - W.eye[1]) > 190) continue; if (q() < .22) under.push([x, z, .9 + q() * 1.6, .8 + q() * 1.8]); else ferns.push([x, z, .8 + q() * .9]); }
        W.bushes(under, undefined, { shadow: false, dry: true }); W.plants(ferns, W.FERN(), ['#4a6529', '#546f30', '#415a27']);
      } },
    // The rescue (scenes/monument.js), from the air beside the top: the lift and its shaft in section, the Mall and the Capitol beyond. up: heights are above the Monument's foot.
    dcmonument: { place: 'monument', at: [38.889484, -77.035242], name: 'The Washington Monument', season: 'summer', look: 'day', hour: 16.4, shadow: 260, walk: 'concrete', worn: .5, up: true,
      cam: { p: [-14.2, 156.9, 5.8], t: [0, 153.7, 2.1], fov: 47 }, tall: { p: [-19, 157.6, 7.6], t: [0, 152.9, .7], fov: 51 }, orbit: { az: [-.6, .7], dist: [.5, 3.2], polar: [.8, 1.72] },
      labels: [['Washington Monument', 38.889484, -77.035242, 172], ['United States Capitol', 38.88982, -77.00905, 95]],
      async dress(W, S) {
        K.dc.marks.monument(W, { top: 118 }); W.trees({ close: 0, mid: 90 }); W.walls(W.ln2(W.site.wall), .7, .5); await K.dc.rescue(W, S);
      } },
    // The south lawn, the portico square ahead.
    dcwhitehouse: { place: 'whitehouse', at: [38.89768, -77.03655], name: 'The White House', season: 'spring', look: 'day', hour: 16.9, shadow: 90, mow: [0, 1.6], worn: 0, road: 'fine', turf: [[0, 44]],
      cam: { p: [3, 1.9, 70], t: [0, 9.8, 12], fov: 50 }, tall: { p: [3, 1.9, 78], t: [0, 10.5, 12], fov: 64 }, orbit: { az: [-.95, .95], dist: [.45, 1.5], polar: [1.3, 1.72] },
      labels: [['White House', 38.89768, -77.03655, 27]],
      dress(W, S) {
        const q = K.rng(1800); K.dc.marks.whiteHouse(W); // The city's tree list is blank here and OpenStreetMap leaves out the woods east of the drive and south-west of the fountain: placed by eye
        // from the city's 2025 aerial photograph. x, z about the middle of the site, height, kind (districts/dc.js FORMS).
        const seen = [[95, -27, 22, 0], [80, -38, 15, 0], [83, -46, 15, 2], [77, -50, 13, 2], [91, -50, 14, 2], [86, -39, 13, 2], [109, -52, 7, 1], [109, -46, 7, 1], [109, -40, 8, 1], [109, -34, 7, 1], [109, -28, 7, 1], [98, 8, 15, 2], [103, 15, 12, 2], [104, -118, 17, 4], [103, -86, 15, 4], [72, -69, 11, 2], [70, -76, 9, 0], [83, -67, 7, 1], [98, -55, 12, 0], [87, 0, 17, 0], [97, -10, 15, 0], [80, -20, 14, 0], [72, 12, 8, 0], [63, 53, 17, 0], [58, 86, 17, 0], [70, 84, 16, 0], [76, 92, 14, 0], [50, 108, 12, 2], [-48, 45, 13, 2], [-45, 76, 13, 2], [-37, 81, 11, 0], [-60, 118, 15, 2], [-50, 122, 14, 2], [-42, 126, 14, 2], [-70, 106, 14, 2], [-86, 88, 13, 2], [-106, 50, 13, 2], [-103, 62, 13, 2], [-99, 75, 13, 2], [-66, 26, 14, 0], [-54, 112, 13, 2]];
        W.trees({ more: seen.map(([x, z, h, k]) => [x + W.sx, z + W.sz, h, k]), skip: (x, z) => Math.abs(x) < 27 && z > -28 && z < 27 });
        W.tufts({ n: 17000, r: 17, s: .85 }); W.verge(4, 30); W.kerb(3, 75); W.meadow({ r: 22, flowers: 90, leaves: 120 }); W.lamps(W.ln(W.site.lamp)); W.hedges(W.ln2(W.site.hedge)); W.fence(W.ln2(W.site.fence), 2.2); W.walls(W.ln2(W.site.wall), .5, .4); W.benches(W.ln(W.site.bench).map(([x, z]) => [x, z, Math.atan2(-x, 40 - z)]));
        W.bushes(W.ln(W.site.shrub).map(([x, z]) => [x, z, 1.5 + q(), 1.2 + q() * .8]), ['#3f5a2b', '#496732']);
        // the beds: tulips and grape hyacinth over their leaves, as the gardeners set them out each April
        const hedge = W.ln2(W.site.hedge).flatMap(l => l.slice(1).map((b, i) => [...l[i], ...b])), clear = (x, z) => hedge.every(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) > .75; }), beds = []; for (const P of W.site.ground[6].map(W.mv)) { const xs = P[0].map(p => p[0]), zs = P[0].map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs); if (Math.hypot((a + b) / 2, (c + d) / 2 - 40) > 150) continue; for (let i = 0, n = Math.min(3000, (b - a) * (d - c) * (Math.hypot((a + b) / 2, (c + d) / 2 - 70) < 60 ? 7 : 2)); i < n; i++) { const x = a + q() * (b - a), z = c + q() * (d - c); if (W.kind(x, z) === 6 && clear(x, z)) beds.push([x, z]); } }
        W.flowers(beds);
        for (const p of W.pools) W.jet(p);
      } },
    // The path along the sea wall under the trees, and the fight on it, from just off the wall. eye: where the grass and the petals are thickest.
    dchains: { place: 'hains', at: [38.857956, -77.022909], name: 'Hains Point', season: 'spring', look: 'day', hour: 16.9, shadow: 80, mirror: { chop: .38 }, walk: 'concrete', worn: .62, turf: [[-11.4, 25]],
      eye: [-14.6, 12.6], cam: { p: [-21, 2, 11.2], t: [-14.3, 2.45, 11.8], fov: 60 }, tall: { p: [-23.2, 2, 12.6], t: [-14.9, 2.6, 11.2], fov: 80 }, orbit: { az: [-1.1, 1.1], dist: [.45, 1.6], polar: [1.05, 1.62] },
      labels: [['Washington Monument', 38.889484, -77.035242, 185], ['Potomac River', 38.8590, -77.0275, 6]],
      dress(W, S) {
        const F = K.dc.hains; W.trees({ close: 26, mid: 90, skip: F.felled }); W.quay(); W.promenade(); W.petals({ n: 7000, r: 20 }); W.litter(); const lamps = [], seats = [], bins = [], pads = [];
        // the airport's shore, across the river to the south-west, is open ground
        const [ax, az] = W.ll(38.8615, -77.0285), [, bz] = W.ll(38.8405, -77.03); W.farshore({ skip: (x, z) => x < ax && z > az && z < bz });
        for (const l of W.shore()) { const P = []; W.along(l, 1, (x, z, nx, nz) => { P.push([x - nx * .32, z - nz * .32]); }); if (P.length > 8) for (const L of F.rails(P)) W.rail(L, 1.08, '#3b4448', .22); let i = 0; W.along(l, 11, (x, z, nx, nz) => { i++; const a = Math.atan2(nx, nz); if (i % 3 === 0) lamps.push([x - nx * 4.4, z - nz * 4.4]); else if (i % 3 === 1 && !F.hit(x - nx * 4, z - nz * 4)) { seats.push([x - nx * 4, z - nz * 4, a]); pads.push([x - nx * 3.9, z - nz * 3.9, a]); if (i % 6 === 1) bins.push([x - nx * 3.9 + nz * 1.7, z - nz * 3.9 - nx * 1.7]); } }); }
        const lawn = ([x, z]) => W.kind(x, z) === 1; W.lamps(lamps.filter(([x, z]) => W.kind(x, z) !== 3)); W.benches(seats); W.tufts({ n: 12000, r: 14, far: 14000, reach: 48, skip: (x, z) => F.dug(x, z) || W.paved(x, z) || pads.some(([a, b]) => Math.hypot(a - x, b - z) < 1) }); W.bins(bins); W.slabs(pads, 2.5, 1.8); W.tables([[-1.5, 14.5, .5], [6, 21, 1.3], [-6.5, -4, .2], [3, 1, 2.1]].filter(lawn)); F.stage(W, S);
      } },
  };
  const q = new URLSearchParams(location.search);
  for (const [key, v] of Object.entries(VIEWS)) SC[key] = {
    at: v.at, r: 900, sky: 0, bare: true, away: true, building: 'Building ' + v.name,
    async build(S) {
      const c = innerWidth < innerHeight * .8 ? v.tall : v.cam, season = q.get('season') || v.season, b = q.get('blossom');
      const W = await K.dc.build(S, { ...v, season, look: q.get('light') || v.look, blossom: b == null ? undefined : b !== '0', eye: v.eye || [c.p[0], c.p[2]] });
      await v.dress(W, S); K.dc.split(S);
      const up = a => v.up ? [a[0], W.ground(0, 0) + a[1], a[2]] : [a[0], Math.max(W.ground(a[0], a[2]) * (W.wet(a[0], a[2]) ? 0 : 1), K.dc.RIVER) + a[1], a[2]];
      S.cam = { p: up(c.p), t: up(c.t), fov: c.fov }; S.camPlanned = true; S.swing = 0; S.spin = .12; S.still = 4; S.maxPolar = v.orbit.polar[1]; S.orbit = v.orbit;
      for (const [t, la, lo, h] of v.labels) { const [x, z] = W.ll(la, lo); S.label(t, x, W.ground(x, z) + h, z); }
      // The still stops before the sky has had a frame to draw its clouds in: let it finish them once the picture is up.
      const was = S.onStill; S.onStill = t => { was?.(t); let n = 0; const go = () => { const u = S._sky?.sky?.material.uniforms.bake; if (++n > 400 || u && u.value.x >= 1) return; if (u && u.value) { S._sky.update(.06); NYC.redraw(); } requestAnimationFrame(go); }; requestAnimationFrame(go); };
      S.dc = W;
    },
  };
})();
