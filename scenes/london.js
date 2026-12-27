// 616 — three London places, each a thin setting of the shared set (districts/london.js): an origin, a year, a light
// and a camera. The places only, as they stand: no film's characters, props or damage. Development views (dev/london.html);
// not on the timeline or the map.
(() => {
  const PI = Math.PI;
  // The light of each: the hour and weather look.js runs, with the plain sky and lamps it starts from.
  const LIGHT = {
    grey: { tod: 'day', weather: 'broken', look: 'overcast', lit: .15, exp: 1, sky: { top: '#6f7f8f', mid: '#c2cacf', bot: '#8a9196', fog: '#b9c2c8', near: 700, far: 6500 }, li: { sky: '#d3dbe2', ground: '#4a4740', hemi: 1.2, sunCol: '#f6f1e4', sun: 2, dir: [.38, .72, .4] } },
    bright: { tod: 'afternoon', weather: 'clear', look: 'midday', lit: .1, exp: 1, sky: { top: '#4f7fb5', mid: '#cdd8e1', bot: '#9aa4ab', sun: [.5, .55, .35], sunCol: '#fff1d6', fog: '#c3ccd3', near: 900, far: 8000 }, li: { sky: '#d9e4ef', ground: '#4b4439', hemi: 1.15, sunCol: '#fff0d8', sun: 2.7, dir: [.5, .7, .35] } },
    night: { tod: 'night', weather: 'clear', look: 'night', lit: 1.7, exp: 1.15, sky: { top: '#03050b', mid: '#1a2333', bot: '#0b0f16', stars: 1, sun: [.3, .4, -.6], sunCol: '#1a2233', fog: '#121925', near: 260, far: 2200 }, li: { sky: '#40507a', ground: '#141210', hemi: .4, sunCol: '#9fb4ff', sun: .55, dir: [.3, .6, -.5] } },
  };
  function view(key, v) {
    async function build(S) {
      S.year = v.year; S.anchors = S.anchors || {}; const p = LOOK.pick(S, v.light, LIGHT); K.sky(S, p.sky); K.lights(S, { ...p.li, size: 520, at: [0, 0, 0] }); S.exposure = p.exp; S.near = 1; S.far = 14000;
      const k = await LONDON.site(S, v.site, { year: v.year, night: v.light === 'night', lit: p.lit, ...v.o }), step = async f => { f(); if (K.slice) await K.slice(); };
      await v.make(k, step, S); await step(() => k.finish()); S.london = k.sum;
      const tall = innerWidth < innerHeight * .8; S.cam = tall && v.tall || v.cam; S.camPlanned = true; S.still = 1; S.swing = 0; S.spin = .2; S.maxPolar = PI * .52; S.orbit = v.orbit || { dist: [.3, 1.8], polar: [.5, 1.6] };
      if (v.air) S.onStill = () => { S.scene.fog.near = v.air[0]; S.scene.fog.far = v.air[1]; };      // how far this river lets you see
      for (const l of v.labels) S.label(...l);
    }
    SC[key] = { at: v.ll, r: 600, sky: 0, build, bare: true, away: true, building: v.building };
  }

  view('londonGreenwich', {
    site: 'greenwich', ll: [51.48290, -.00600], year: 2013, light: 'grey', air: [1200, 9000], building: 'Building Greenwich', o: { at: [35, -37], paint: { base: '#726e65', lawn: '#45552d', pave: '#857f72' } },
    cam: { p: [99, 38, 86], t: [21, 12, -57], fov: 50 }, tall: { p: [150, 70, 180], t: [30, 12, -40], fov: 50 },
    labels: [['Old Royal Naval College, Greenwich', 39, 48, -25], ['Queen\'s House', 156, 20, 190], ['Royal Observatory', 0, 0, 0], ['Cutty Sark', -248, 45, 4]].filter(l => l[0] !== 'Royal Observatory'),
    async make(k, step) {
      await step(() => LONDON.navalCollege(k)); await step(() => LONDON.cuttySark(k));
      await step(() => LONDON.river(k)); await step(() => LONDON.banks(k, { rail: 'black' })); await step(() => LONDON.lamps(k, { r: 420, step: 34 }));
      await step(() => LONDON.ground(k)); await step(() => LONDON.buildings(k, { skip: k.done })); await step(() => LONDON.walls(k)); await step(() => LONDON.decks(k));
      await step(() => LONDON.trees(k, { near: 215, cols: ['#5b6433', '#656a36', '#6d6a35', '#4f5c2f', '#746632'] })); await step(() => LONDON.skyline(k));
    },
  });

  view('londonBridge', {
    site: 'bridge', ll: [51.50550, -.07540], year: 2024, light: 'bright', air: [1500, 11000], building: 'Building Tower Bridge', o: { at: [2, -2] },
    cam: { p: [128, 40, 232], t: [-14, 30, -22], fov: 44 }, tall: { p: [260, 60, 230], t: [0, 26, -5], fov: 46 },
    labels: [['Tower Bridge', 2, 70, -2], ['Tower of London', 60, 45, -300], ['HMS Belfast', -420, 40, -60]],
    async make(k, step) {
      await step(() => LONDON.towerBridge(k)); await step(() => LONDON.belfast(k)); await step(() => LONDON.cityHall(k)); await step(() => LONDON.towerOfLondon(k));
      await step(() => LONDON.river(k)); await step(() => LONDON.banks(k, { rail: 'black' })); await step(() => LONDON.lamps(k, { r: 420, step: 34 }));
      await step(() => LONDON.ground(k)); await step(() => LONDON.buildings(k, { skip: [...k.done, ...(k.D.mark.shard || [])] })); await step(() => LONDON.walls(k)); await step(() => LONDON.decks(k, { skip: k.offBridge }));
      await step(() => LONDON.trees(k, { near: 230 })); await step(() => LONDON.skyline(k));
    },
  });

  view('londonCamden', {
    site: 'camden', ll: [51.54130, -.14630], year: 2024, light: 'night', building: 'Building Camden Lock', o: { at: [35, 25], far: false, stucco: .3, shops: 1, gates: [[51.5, 12.7, 1], [55.5, 19.7, 1]], paint: { base: '#6a655d', walk: '#79746a' } },
    cam: { p: [70, 12, 5], t: [20, 0, 32], fov: 54 }, tall: { p: [100, 24, -24], t: [26, 3, 28], fov: 54 },
    labels: [['Camden Lock, Regent\'s Canal', 38, 8, 24], ['Camden High Street', 84, 12, 6]],
    async make(k, step, S) {
      await step(() => LONDON.camdenLock(k));
      await step(() => { const up = k.water(-20, 70) || k.wet[0], y = (q => q ? q.y : 1.5); for (const [x, z, a, L, c, t] of [[-34, 66, .5, 17, '#2f4a3a', '#d8b45a'], [8, 47, .5, 15, '#5a2c2c', '#e2d6b0'], [120, -26, .45, 16, '#27405a', '#d9c07a']]) { const w = k.water(x, z); if (w) LONDON.narrowboat(k, x, z, a, w.y, L, c, t); } });
      await step(() => LONDON.river(k)); await step(() => LONDON.banks(k)); await step(() => LONDON.lamps(k, { r: 330, step: 24, extra: [[20, 20], [44, 9], [60, 33], [30, 46], [8, 30], [-12, 40]] }));
      await step(() => LONDON.ground(k)); await step(() => LONDON.buildings(k)); await step(() => LONDON.walls(k)); await step(() => LONDON.decks(k)); await step(() => LONDON.trees(k, { near: 150, skip: (x, z) => Math.hypot(x - 70, z - 5) < 13 }));
      k.lampList.map(p => [Math.hypot(p[0] - 30, p[1] - 28), p]).sort((a, b) => a[0] - b[0]).slice(0, 8).forEach(([, [x, z]]) => { const l = new THREE.PointLight('#ffc27a', 1.5, 34, 1.6); l.position.set(x, k.H(x, z) + 4.6, z); S.add(l); });
    },
  });
})();
