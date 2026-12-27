// 616 | Washington, D.C.: four real places, each its own small set, from the parts in districts/dc.js.
//   dcriver       the Potomac at Theodore Roosevelt Island      Captain America: The Winter Soldier
//   dcmonument    the Washington Monument                       Spider-Man: Homecoming
//   dcwhitehouse  the White House from the south lawn           Captain America: Brave New World
//   dchains       Hains Point, East Potomac Park, in blossom    Captain America: Brave New World
//   dcdredge      Hains Point again: "The Dredge comes ashore", an original scene, from no film (scenes/dc-dredge.js)
// The first four are the places as they are, with nobody in them. Not on the timeline or the map; dev/dc.html opens them.
(() => {
  'use strict';
  const PI = Math.PI;
  // at: the middle of the set. cam: metres about it; p and t heights are above the ground (or the river) under them. tall: a phone held upright (upright: the width over height below which it is used).
  // dress(W, S): what stands here beyond the ground, the water and the backdrop that K.dc.build lays.
  const VIEWS = {
    // Low on the water off Little Island, the wooded south end of the island ahead and the bridge going over.
    dcriver: { place: 'river', at: [38.892186, -77.060484], name: 'The Potomac at Theodore Roosevelt Island', season: 'summer', look: 'day', shadow: 170, mirror: { chop: .15 },
      cam: { p: [104, 2, -68], t: [62, 6.2, -42], fov: 54 }, tall: { p: [106, 2, -70], t: [66, 8, -45], fov: 70 }, orbit: { az: [-.5, .5], dist: [.6, 1.25], polar: [1.3, 1.74] },
      labels: [['Theodore Roosevelt Island', 38.8932, -77.0600, 26], ['Theodore Roosevelt Bridge', 38.8921, -77.0585, 17]],
      dress(W) {
        const q = K.rng(1932), under = [], ferns = []; W.trees({ close: W.lite ? 30 : 46, mid: W.lite ? 75 : 110, shade: 75, wood: false }); W.bank(); K.dc.marks.girders(W, { r: 160 });
        // the wood's floor by the bank: ferns, saplings
        for (let i = 0; i < 5200; i++) { const x = (q() * 2 - 1) * W.r, z = (q() * 2 - 1) * W.r; if (W.kind(x, z) !== 2 || Math.hypot(x - W.eye[0], z - W.eye[1]) > 190) continue; if (q() < .22) under.push([x, z, .9 + q() * 1.6, .8 + q() * 1.8]); else ferns.push([x, z, .8 + q() * .9]); }
        W.bushes(under, undefined, { shadow: false, dry: true }); W.plants(ferns, W.FERN(), ['#5f8038', '#6b8a40', '#56763a']);
      } },
    // At the foot of the hill, looking up the shaft through the ring of flags.
    dcmonument: { place: 'monument', at: [38.889484, -77.035242], name: 'The Washington Monument', season: 'summer', look: 'day', shadow: 150,
      cam: { p: [-48, 1.6, 55], t: [1, 43, 0], fov: 78 }, tall: { p: [-52, 1.6, 60], t: [0, 60, 0], fov: 92 }, orbit: { az: [-2.6, 2.6], dist: [.55, 1.25], polar: [1.5, 2.3] },
      labels: [['Washington Monument', 38.889484, -77.035242, 173]],
      dress(W) { K.dc.marks.monument(W); W.trees({}); W.tufts({ n: 12000, r: 14 }); W.walls(W.ln2(W.site.wall), .7, .5); } },
    // The south lawn, the portico square ahead.
    dcwhitehouse: { place: 'whitehouse', at: [38.89768, -77.03655], name: 'The White House', season: 'spring', look: 'day', shadow: 120,
      cam: { p: [3, 1.9, 70], t: [0, 9.8, 12], fov: 50 }, tall: { p: [3, 1.9, 78], t: [0, 10.5, 12], fov: 64 }, orbit: { az: [-.95, .95], dist: [.45, 1.5], polar: [1.3, 1.72] },
      labels: [['White House', 38.89768, -77.03655, 27]],
      dress(W, S) {
        const q = K.rng(1800); K.dc.marks.whiteHouse(W); W.trees({ skip: (x, z) => Math.abs(x) < 27 && z > -28 && z < 27 });
        W.tufts({ n: 12000, r: 15 }); W.lamps(W.ln(W.site.lamp)); W.hedges(W.ln2(W.site.hedge)); W.fence(W.ln2(W.site.fence), 2.2); W.walls(W.ln2(W.site.wall), .5, .4); W.benches(W.ln(W.site.bench).map(([x, z]) => [x, z, Math.atan2(-x, 40 - z)]));
        W.bushes(W.ln(W.site.shrub).map(([x, z]) => [x, z, 1.5 + q(), 1.2 + q() * .8]), ['#4d6c3a', '#587a40']);
        // the beds: tulips and grape hyacinth over their leaves, as the gardeners set them out each April
        const hedge = W.ln2(W.site.hedge).flatMap(l => l.slice(1).map((b, i) => [...l[i], ...b])), clear = (x, z) => hedge.every(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) > .75; }), beds = []; for (const P of W.site.ground[6].map(W.mv)) { const xs = P[0].map(p => p[0]), zs = P[0].map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs); if (Math.hypot((a + b) / 2, (c + d) / 2 - 40) > 150) continue; for (let i = 0, n = Math.min(3000, (b - a) * (d - c) * (Math.hypot((a + b) / 2, (c + d) / 2 - 70) < 60 ? 7 : 2)); i < n; i++) { const x = a + q() * (b - a), z = c + q() * (d - c); if (W.kind(x, z) === 6 && clear(x, z)) beds.push([x, z]); } }
        W.flowers(beds);
        for (const p of W.pools) W.jet(p);
      } },
    // The path along the sea wall under the trees, the Monument at the end of it.
    dchains: { place: 'hains', at: [38.857956, -77.022909], name: 'Hains Point', season: 'spring', look: 'day', shadow: 120, mirror: { chop: .2 },
      cam: { p: [-9.4, 1.65, 25], t: [-23, 2.9, -15], fov: 58 }, tall: { p: [-9, 1.65, 25], t: [-22, 3.8, -15], fov: 74 }, orbit: { az: [-1.1, 1.1], dist: [.5, 1.3], polar: [1.25, 1.62] },
      labels: [['Washington Monument', 38.889484, -77.035242, 185], ['Potomac River', 38.8590, -77.0275, 6]],
      dress(W) {
        W.trees({ close: 70 }); W.quay(); W.petals({ n: 11000, r: 20 }); W.tufts({ n: 13000, r: 15 }); const lamps = [], seats = [];
        for (const l of W.shore()) { const P = []; W.along(l, 1, (x, z, nx, nz) => { P.push([x - nx * .32, z - nz * .32]); }); if (P.length > 8) W.rail(P); let i = 0; W.along(l, 11, (x, z, nx, nz) => { i++; if (i % 3 === 0) lamps.push([x - nx * 4.6, z - nz * 4.6]); else if (i % 3 === 1) seats.push([x - nx * 4.5, z - nz * 4.5, Math.atan2(nx, nz)]); }); }
        W.lamps(lamps.filter(([x, z]) => W.kind(x, z) !== 3)); W.benches(seats.filter(([x, z]) => W.kind(x, z) === 1));
      } },
    // An original scene: the Dredge hauls itself over the sea wall and Halyard has one of its grabs in her lines.
    dcdredge: { place: 'hains', at: [38.857956, -77.022909], name: 'The Dredge comes ashore', season: 'spring', look: 'gold', shadow: 90, mirror: { chop: .3 }, upright: 1.3,
      cam: { p: [-5.4, 1.05, 13.2], t: [-11.7, 4.1, 2], fov: 62 }, tall: { p: [.6, 1.3, 9.8], t: [-13, 3.2, 4.6], fov: 78 }, orbit: { az: [-.45, .7], dist: [.55, 1.35], polar: [1.2, 1.68] },
      labels: [['The Dredge', 38.857956, -77.022909 - .00021, 11], ['Halyard', 38.857956 - .00006, -77.022909 - .00008, 3]],
      dress(W, S) {
        const q = K.rng(2611), ry = Math.atan2(.92, -.39), foot = [-22.3, 3], gap = (x, z) => Math.hypot(x - foot[0], z - foot[1]) < 5.6, C = K.dc.cast, loc = (x, z) => [foot[0] + x * Math.cos(ry) + z * Math.sin(ry), foot[1] - x * Math.sin(ry) + z * Math.cos(ry)];
        const D = C.dredge(S, W, foot, ry), k = STK.kit(S, { seed: 91 });
        W.trees({ close: 70, skip: (x, z) => Math.hypot(x - foot[0] - 5, z - foot[1] + 2) < 13 || Math.hypot(x + 6, z - 9) < 7.5 }); W.quay({ skip: gap }); W.petals({ n: 11000, r: 20 }); W.tufts({ n: 13000, r: 15 });
        // the railing up to the gap, its broken ends bent; lamps left standing
        const lamps = []; for (const l of W.shore()) { let P = []; const end = () => { if (P.length > 8) W.rail(P); P = []; }; W.along(l, 1, (x, z, nx, nz) => { if (gap(x, z)) end(); else P.push([x - nx * .32, z - nz * .32]); }); end(); let i = 0; W.along(l, 11, (x, z, nx, nz) => { if (++i % 3 === 0 && !gap(x, z)) lamps.push([x - nx * 4.6, z - nz * 4.6]); }); } W.lamps(lamps);
        for (let i = 0; i < 7; i++) { const [x, z] = loc(-5.6 + q() * 11, .6 + q() * 3), y = W.ground(x, z); k.add('metal', 'cyl8', '#2d3639', x, y + .05 + q() * .3, z, .055, 1.6 + q() * 1.8, .055, 1.2 + q() * .5, q() * 6.3, q() * .5); }
        // coping stones thrown inland, rubble in the breach, turf torn up by the grab and the ladder
        for (let i = 0; i < 26; i++) { const [x, z] = loc(-6 + q() * 12, .4 + q() * q() * 9), y = W.ground(x, z), s = .5 + q(); k.add('matte', 'box', ['#cfc8ba', '#b9b1a2', '#a79f90'][i % 3], x, y - .12, z, 1.1 * s, .24 + .2 * q(), .55 * s, (q() - .5) * .9, q() * 6.3, (q() - .5) * .9); }
        for (let i = 0; i < 170; i++) { const [x, z] = loc(-6.5 + q() * 13, -.6 + q() * 4.2), y = W.ground(x, z), s = .1 + q() * q() * .7; k.add('matte', 'rock', ['#b8b0a1', '#8f887b', '#a39b8c', '#6f695f'][i % 4], x, y - .05, z, s, s * .8, s * 1.1, q(), q() * 6, q()); }
        const churn = (x0, z0, r, n) => { for (let i = 0; i < n; i++) { const a = q() * 6.3, d = Math.pow(q(), .6) * r, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, s = .1 + q() * q() * .55; k.add('matte', q() < .3 ? 'box' : 'rock', q() < .25 ? '#5b7a35' : ['#5a4632', '#4a3929', '#6b553d'][i % 3], x, W.ground(x, z) - .06 + (r - d) * .12 * q(), z, s * 1.3, s * .8, s, q() * 2, q() * 6, q()); } };
        churn(D.end[0], D.end[2], 2.6, 420); churn(D.planted[0], D.planted[2], 2.3, 240);
        // Halyard, and the furrows her heels have cut
        const [near, far] = D.hook, at = loc(-9.6, 14.6), H = C.halyard(S, W, at, far[1]), pull = [at[0] - far[1][0], at[1] - far[1][2]], pl = Math.hypot(...pull), px = pull[0] / pl, pz = pull[1] / pl;
        for (const s of [-.13, .13]) for (let i = 0; i < 26; i++) { const t = -.5 + i * .13, x = at[0] - px * (t + .55) - pz * s, z = at[1] - pz * (t + .55) + px * s; k.add('matte', 'rock', ['#4a3929', '#5a4632'][i % 2], x, W.ground(x, z) - .05, z, .17, .1, .17, q(), q() * 6, 0); }
        for (let i = 0; i < 60; i++) { const s = q() < .5 ? -1 : 1, t = q() * .9, x = at[0] - px * (.35 + t) - pz * s * (.24 + q() * .12), z = at[1] - pz * (.35 + t) + px * s * (.24 + q() * .12); k.add('matte', 'rock', ['#4a3929', '#5b7a35', '#5a4632'][i % 3], x, W.ground(x, z) - .02, z, .07 + q() * .1, .07, .09, q(), q() * 6, q()); }
        C.line(S, [...far, H.hands[0], H.hands[1], H.reel], H.rope); C.line(S, [...near, [H.hands[0].x, H.hands[0].y + .02, H.hands[0].z]], H.rope);
        // two visitors getting clear, one looking back
        for (const [x, z, r, o] of [[13, -1, 1.5, { pose: 'run', outfit: 'casual', phase: .3 }], [12, 1.6, 1.2, { pose: 'run', outfit: 'student', phase: .75 }]]) { const [a, b] = loc(x * .5, z + 17); k.person(a, b, ry + (r - 1.2), { ...o, y: W.ground(a, b) }); }
        // spray off the hull and the wall, dust at the ladder's foot, blossom torn loose and carried across
        const puff = []; for (let i = 0; i < 26; i++) { const [x, z] = loc(-7 + q() * 14, -3.5 + q() * 2.5); puff.push([x, 1 + q() * 2.6, z, 1.4 + q() * 1.4, .95, .16]); } for (let i = 0; i < 12; i++) puff.push([D.end[0] + (q() - .5) * 3, D.end[1] + q() * 1, D.end[2] + (q() - .5) * 3, 1.5, .5, .14]); k.smoke(puff);
        const drops = [], g = new THREE.BufferGeometry(); for (let i = 0; i < (W.lite ? 2500 : 9000); i++) { const s = q() < .5 ? -1 : 1, a = q(), [x, z] = loc(s * (3.5 + a * 5.5 + q() * 1.6), -2.5 + (q() - .5) * 5), h = 6.4 * a * (1.25 - a) * (.45 + q() * .7); drops.push(x, .3 + h, z); } g.setAttribute('position', new THREE.Float32BufferAttribute(drops, 3)); const sp = new THREE.Points(g, new THREE.PointsMaterial({ map: K.dotTex, color: '#f3f8f9', size: .055, transparent: true, opacity: .6, depthWrite: false })); sp.name = 'Spray'; S.add(sp);
        const pg = new THREE.CircleGeometry(.5, 6); pg.scale(1, .7, 1); const air = []; for (let i = 0; i < (W.lite ? 700 : 2200); i++) { const u = q(), [x, z] = loc(-12 + q() * 24, 1 + u * 19), y = 1.2 + Math.pow(q(), 1.4) * 8.5; air.push({ p: [x, y, z], ry: q() * 6.3, rx: q() * 6.3, s: .035 + q() * .035, c: ['#fbdfe8', '#fff3f5', '#f4c3d2'][i % 3] }); } W.fill(pg, K.std('#ffffff', .8, 0, { side: THREE.DoubleSide }), air, p => p, { dry: true, name: 'Petals' });
        k.finish('Breach'); STK.hold(S);
      } },
  };
  const q = new URLSearchParams(location.search);
  for (const [key, v] of Object.entries(VIEWS)) SC[key] = {
    at: v.at, r: 900, sky: 0, bare: true, away: true, building: 'Building ' + v.name,
    async build(S) {
      const c = innerWidth < innerHeight * (v.upright || .8) ? v.tall : v.cam, season = q.get('season') || v.season, b = q.get('blossom');
      const W = await K.dc.build(S, { ...v, season, look: q.get('light') || v.look, blossom: b == null ? undefined : b !== '0', eye: [c.p[0], c.p[2]] });
      await v.dress(W, S);
      const up = a => [a[0], Math.max(W.ground(a[0], a[2]) * (W.wet(a[0], a[2]) ? 0 : 1), K.dc.RIVER) + a[1], a[2]];
      S.cam = { p: up(c.p), t: up(c.t), fov: c.fov }; S.camPlanned = true; S.swing = 0; S.spin = .12; S.still = 2; S.maxPolar = v.orbit.polar[1]; S.orbit = v.orbit;
      for (const [t, la, lo, h] of v.labels) { const [x, z] = W.ll(la, lo); S.label(t, x, W.ground(x, z) + h, z); }
      S.dc = W;
    },
  };
})();
