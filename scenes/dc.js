// 616 | Washington, D.C.: views over one set (districts/dc.js). Each differs only in where it stands, the season and the light.
//   dcriver       the Potomac at Theodore Roosevelt Island      Captain America: The Winter Soldier
//   dcmonument    the Washington Monument                       Spider-Man: Homecoming
//   dcwhitehouse  the White House from the south                Captain America: Brave New World
//   dchains       Hains Point, East Potomac Park, in blossom    Captain America: Brave New World
// The places as they are, with nobody in them. Not on the timeline or the map; dev/dc.html opens them.
(() => {
  'use strict';
  // cam: metres about `at`; p and t heights are above the ground under them. orbit: how far the view may be turned.
  const VIEWS = {
    dcriver: { at: [38.8965, -77.0632], name: 'The Potomac at Theodore Roosevelt Island', season: 'summer', look: 'day', shadow: 900, near: 400, reach: 5200,
      cam: { p: [560, 62, 640], t: [-60, 6, -160], fov: 44 }, tall: { p: [560, 90, 700], t: [-60, 6, -160], fov: 60 },
      labels: [['Theodore Roosevelt Island', 38.8977, -77.0642, 34], ['Theodore Roosevelt Bridge', 38.8925, -77.0596, 24], ['Key Bridge', 38.9022, -77.0697, 36], ['Rosslyn', 38.8950, -77.0712, 110], ['Georgetown', 38.9040, -77.0620, 40]] },
    dcmonument: { at: [38.889484, -77.035242], name: 'The Washington Monument', season: 'summer', look: 'day', shadow: 620, near: 340, reach: 5200,
      cam: { p: [318, 40, 96], t: [0, 74, 0], fov: 50 }, tall: { p: [350, 40, 110], t: [0, 74, 0], fov: 62 },
      labels: [['Washington Monument', 38.889484, -77.035242, 176], ['Lincoln Memorial', 38.88927, -77.05018, 40], ['Reflecting Pool', 38.88935, -77.0448, 8], ['White House', 38.89768, -77.03655, 32], ['U.S. Capitol', 38.88982, -77.00905, 98], ['Jefferson Memorial', 38.88139, -77.03651, 48]] },
    dcwhitehouse: { at: [38.89768, -77.03655], name: 'The White House', season: 'spring', look: 'day', shadow: 420, near: 330, reach: 4600,
      cam: { p: [-4, 8, 128], t: [0, 9.5, 0], fov: 38 }, tall: { p: [16, 9, 150], t: [-1, 9.5, 0], fov: 56 },
      labels: [['White House', 38.89768, -77.03655, 30], ['Washington Monument', 38.889484, -77.035242, 176], ['Eisenhower Executive Office Building', 38.8975, -77.0390, 44], ['Treasury Building', 38.8975, -77.0343, 34]] },
    dchains: { at: [38.8590, -77.0237], name: 'Hains Point', season: 'spring', look: 'day', shadow: 460, near: 380, reach: 5600,
      cam: { p: [152, 25, 345], t: [66, 9, 60], fov: 38 }, tall: { p: [165, 30, 400], t: [75, 12, 100], fov: 56 },
      labels: [['East Potomac Park', 38.8600, -77.0250, 26], ['Washington Monument', 38.889484, -77.035242, 180], ['Washington Channel', 38.8640, -77.0195, 10], ['Potomac River', 38.8590, -77.0300, 10]] },
  };
  const q = new URLSearchParams(location.search);
  for (const [key, v] of Object.entries(VIEWS)) SC[key] = {
    at: v.at, r: 900, sky: 0, bare: true, away: true, building: 'Building ' + v.name,
    async build(S) {
      const c = innerWidth < innerHeight * .8 ? v.tall : v.cam, season = q.get('season') || v.season, b = q.get('blossom');
      const W = await K.dc.build(S, { ...v, season, look: q.get('light') || v.look, blossom: b == null ? undefined : b !== '0', eye: [c.p[0], c.p[2]] });
      const up = a => [a[0], Math.max(W.ground(a[0], a[2]), K.dc.RIVER) + a[1], a[2]];
      S.cam = { p: up(c.p), t: up(c.t), fov: c.fov }; S.camPlanned = true; S.swing = 0; S.spin = .12; S.still = 2; S.maxPolar = Math.PI * .5; S.orbit = v.orbit || { az: [-1, 1], dist: [.35, 1.7], polar: [.7, 1.54] };
      for (const [t, la, lo, h] of v.labels) { const [x, z] = W.ll(la, lo); S.label(t, x, W.ground(x, z) + h, z); }
      S.dc = W;
    },
  };
})();
