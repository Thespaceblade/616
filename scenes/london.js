// 616 — three London places, each a small set of its own made from the shared pieces (districts/london.js): an origin,
// a year, a light, a camera, and the plain backdrop past its edge (shores to about 20 m, read off the map by eye). The places only, as they stand: no film's characters, props or damage. On the timeline and
// the map each opens at its main view; dev/london.html also has the other standing points.
(() => {
  const PI = Math.PI;
  // The light of each: the hour and weather look.js runs, with the plain sky and lamps it starts from. Without an hour it takes the one
  // whose sun stands as high as li.dir. A name look.js has a preset for (night, grey) takes the preset's light and sky instead.
  const LIGHT = {
    hazy: { tod: 'morning', weather: 'clear', look: 'midday', lit: .15, exp: 1, sky: { top: '#6f7f8f', mid: '#c2cacf', bot: '#8a9196', fog: '#b9c2c8', near: 700, far: 6500 }, li: { sky: '#d3dbe2', ground: '#4a4740', hemi: 1.2, sunCol: '#f6f1e4', sun: 2, dir: [.38, .72, .4] } },
    bright: { look: 'midday', lit: .1, exp: 1, sky: { top: '#4f7fb5', mid: '#cdd8e1', bot: '#9aa4ab', sun: [.5, .55, .35], sunCol: '#fff1d6', fog: '#c3ccd3', near: 900, far: 8000 }, li: { sky: '#d9e4ef', ground: '#4b4439', hemi: 1.15, sunCol: '#fff0d8', sun: 2.7, dir: [.5, .7, .35] } },
    night: { tod: 'night', weather: 'clear', look: 'night', lit: 1.7, exp: 1.15, sky: { top: '#03050b', mid: '#1a2333', bot: '#0b0f16', stars: 1, sun: [.3, .4, -.6], sunCol: '#1a2233', fog: '#121925', near: 260, far: 2200 }, li: { sky: '#40507a', ground: '#1c1815', hemi: .62, sunCol: '#9fb4ff', sun: .55, dir: [.3, .6, -.5] } },
  };
  function view(key, v) {
    async function build(S) {
      S.year = v.year; S.anchors = S.anchors || {}; const p = LOOK.pick(S, v.light, LIGHT); K.sky(S, p.sky); K.lights(S, { ...p.li, size: 520, at: [0, 0, 0] }); S.exposure = p.exp; S.near = .5; S.far = 9000;
      const k = await LONDON.site(S, v.site, { year: v.year, night: v.light === 'night', lit: p.lit, ...v.o }), step = async f => { f(); if (K.slice) await K.slice(); };
      const tall = innerWidth < innerHeight * .8, spot = v.spots && v.spots[LONDON.spot]; S.cam = spot || tall && v.tall || v.cam; k.eye = S.cam.p;
      await v.make(k, step, S); await step(() => k.finish()); S.london = k.sum;
      // from eye level the camera turns about a point just ahead: a drag looks round, and does not fly off through the houses
      const eye = S.cam.eye !== 0; if (eye) { const { p, t, fov } = S.cam, d = t.map((q, i) => q - p[i]), l = Math.hypot(...d); S.cam = { p, t: p.map((q, i) => q + d[i] / l * 2.4), fov }; } if (eye) { await step(() => LONDON.grounded(k, S)); if (!k.night) await step(() => LONDON.closeSun(S)); } if (k.night) await step(() => { LONDON.nearLamps(S); LONDON.keepShadow(S); }); S.camPlanned = true; S.still = 1; S.swing = 0; S.spin = .2; S.maxPolar = eye ? 2 : PI * .52; S.camFloor = -20; S.solid = k.solid; LONDON.sunReach(S, v.reach || 110); S.blocked = k.blocked; S.orbit = eye ? { dist: [.4, 1.5], polar: [1.15, 2] } : v.orbit || { dist: [.3, 1.8], polar: [.5, 1.6] };
      if (v.air) S.onStill = () => { S.scene.fog.near = v.air[0]; S.scene.fog.far = v.air[1]; };      // how far this river lets you see
      if (v.fill) LONDON.bounce(S, ...v.fill);
      for (const l of v.labels) S.label(...l);
    }
    SC[key] = { at: v.ll, r: 600, sky: 0, build, bare: true, away: true, building: v.building, spots: Object.keys(v.spots || {}) };
    SC[key].points = () => Object.entries(v.also || {}).map(([id, name]) => [id, name, v.spots[id]]).map(([id, name, c]) => ({ id, name, p: c.p, t: c.t, fov: c.fov, ...(c.eye === 0 ? { orbit: v.orbit || { dist: [.3, 1.8], polar: [.5, 1.6] }, maxPolar: PI * .52 } : { eye: true }) }));      // the views of it on the site (core/viewpoints.js): also names them; the other spots are for dev/london.html
  }

  // The Thames at Greenwich, looking across to the Isle of Dogs.
  const GREENWICH = {
    y: -.6, leaf: ['#5b6433', '#656a36', '#6d6a35', '#4f5c2f', '#746632'],
    land: [
      [[-6000, -6000], [-1965, -6000], [-1965, -2600], [-1825, -1916], [-1838, -1458], [-1820, -1095], [-1622, -673], [-1306, -291], [-1128, -190], [-725, -36], [-523, 1], [-340, -47], [-184, -104], [-87, -97], [82, -193], [185, -217], [336, -380], [508, -538], [598, -832], [605, -1000], [483, -1277], [397, -1371], [308, -1760], [262, -2021], [353, -2105], [320, -2253], [415, -2357], [556, -2426], [771, -2378], [1208, -1755], [1511, -1434], [1913, -1277], [2148, -1208], [6000, -1208], [6000, 6000], [-6000, 6000]],
      [[170, -6000], [170, -2600], [-54, -2318], [-114, -2061], [-87, -1703], [24, -1440], [191, -1014], [203, -846], [159, -671], [88, -571], [-17, -481], [-235, -390], [-561, -341], [-826, -388], [-1088, -521], [-1310, -762], [-1482, -1187], [-1511, -1270], [-1480, -2134], [-1590, -2600], [-1590, -6000]],
      [[6000, -1741], [2148, -1741], [1900, -1789], [1591, -2016], [1326, -2382], [1127, -2600], [1127, -6000], [6000, -6000]],
    ],
    rows: { r: 980, turn: -.5, h: [9, 20] }, open: [[-120, 262, 820, 1100], [-60, -640, 150, -560]],
    woods: [[-90, 285, 150, 560, 150], [330, 275, 780, 560, 260], [-100, -640, 160, -572, 40], [-300, -470, -40, -420, 16]], hill: [390, 780, 620, 470, 34],
    marks: { canada1: [-937, -2436, 235, 1991], canada8: [-793, -2492, 200, 2002], canada25: [-830, -2335, 200, 2001] },
    blocks: [[-760, -2180, 90, 60, 10, 151], [-1030, -2210, 83, 77, 10, 153], [-580, -2460, 73, 69, 11, 156], [-410, -1880, 41, 28, 11, 156], [-440, -1900, 34, 26, 11, 118], [-610, -2300, 66, 47, 10, 130], [-800, -1880, 39, 32, 7, 147], [-520, -2400, 57, 56, 24, 70], [-680, -2470, 69, 48, 10, 68], [-730, -2320, 83, 56, 10, 71], [-850, -1900, 50, 23, 7, 122], [-850, -2030, 39, 38, 11, 88], [-870, -2510, 67, 63, 10, 88], [40, -2660, 39, 22, 86, 150], [-1280, -2270, 73, 57, 9, 88], [-1300, -2110, 40, 21, 4, 110], [-300, -1290, 30, 18, 20, 62], [120, -1330, 26, 20, 5, 58], [-620, -1150, 40, 20, 12, 48]],
  };
  // The Thames at Tower Bridge, with the City to the north-west and the Shard to the south-west.
  const BRIDGE = {
    y: -.6,
    land: [
      [[6000, -176], [1700, -176], [1546, -34], [1295, 209], [1126, 290], [955, 258], [607, 155], [507, 113], [356, 37], [261, -43], [137, -89], [46, -135], [-415, -315], [-588, -323], [-793, -362], [-1001, -387], [-1318, -483], [-1552, -571], [-6000, -640], [-6000, -6000], [6000, -6000]],
      [[-6000, -340], [-1694, -334], [-1445, -327], [-1083, -179], [-746, -116], [-397, -48], [-97, 103], [184, 208], [309, 319], [445, 401], [558, 472], [733, 461], [805, 538], [1124, 543], [1418, 453], [1700, 293], [6000, 293], [6000, 6000], [-6000, 6000]],
    ],
    rows: { r: 1000, turn: .37, h: [11, 27] }, woods: [[-120, -420, 120, -345, 30], [-420, -400, -330, -330, 12], [-420, 20, -340, 110, 18]], open: [[-130, -430, 130, -330]],
    marks: { shard: [-765, 121, 310, 2012], gherkin: [-342, -992, 180, 2003], fenchurch20: [-564, -636, 160, 2014], leadenhall: [-478, -926, 224, 2014], tower42: [-589, -1074, 183, 1980], bishopsgate110: [-383, -1188, 230, 2011], bishopsgate22: [-528, -987, 278, 2020], scalpel: [-392, -856, 190, 2018], stpauls: [-1599, -915, 111, 1711], canada1: [3872, 62, 235, 1991], canada8: [4016, 7, 200, 2002], canada25: [3978, 164, 200, 2001] },
    blocks: [[-420, -1130, 62, 46, 26, 172], [-560, -920, 53, 51, 0, 173], [-660, -960, 46, 46, 12, 120], [-490, -830, 77, 57, 23, 88], [-320, -830, 50, 24, 82, 126], [-280, -1100, 49, 41, 42, 90], [-804, 221, 40, 30, 12, 148], [-830, 90, 33, 32, 39, 90], [-680, 270, 46, 20, 12, 102], [550, -290, 48, 44, -25, 62], [930, -290, 60, 49, 88, 71], [850, -290, 60, 49, 88, 65], [380, -990, 40, 29, -34, 82], [-300, -1750, 74, 20, 133, 153], [-600, -1570, 51, 25, 146, 148], [-750, -1010, 48, 28, 30, 100], [-90, -1340, 46, 18, 62, 105], [3820, -120, 60, 50, 5, 153], [4120, 130, 50, 44, 5, 150], [3700, 260, 44, 40, 5, 170], [3900, 420, 38, 30, 5, 220]],
  };
  // Camden: houses on every side, the canal running on between them.
  const CAMDEN = { y: -1.4, land: [[[-3000, -3000], [3000, -3000], [3000, 3000], [-3000, 3000]]], rows: { r: 430, turn: -.62, h: [9, 17] }, open: [[-420, 96, -160, 170], [236, -104, 460, -52]], woods: [[-330, 90, -170, 170, 18], [245, -110, 420, -60, 12]] };

  view('londonGreenwich', {
    site: 'greenwich', ll: [51.48290, -.00600], year: 2013, light: 'hazy', air: [900, 6500], fill: ['#97928a', .9], building: 'Building Greenwich', o: { at: [35, -37], mirror: false, paint: { base: '#77736a', lawn: '#3d4e25', mow: [.879, -.477, 2.6], pave: '#857f72', path: '#857d6c', bed: 'gravel' } },
    // the river end of the Grand Square, looking up the axis between the domes to the Queen's House; and from inside
    cam: { p: [-11.7, .9, -107.4], t: [39.5, 9.5, -19.5], fov: 60 }, tall: { p: [-20, 6, -122], t: [38, 13, -22], fov: 62 },
    also: { air: 'From above, to the river' },
    spots: { colonnade: { p: [19.6, 3.5, -21.6], t: [51.5, 4.4, 37.6], fov: 66 }, court: { p: [70.3, 3.2, 41.5], t: [31.8, 9, -40], fov: 60 }, air: { p: [84, 13, 62], t: [27, 13, -48], fov: 58, eye: 0 } },
    labels: [['Old Royal Naval College, Greenwich', 39, 48, -25], ['Queen\'s House', 156, 20, 190], ['Cutty Sark', -248, 45, 4]],
    async make(k, step) {
      await step(() => LONDON.navalCollege(k)); await step(() => LONDON.greenwichSpot(k, { grass: [10, 120000] })); await step(() => LONDON.cuttySark(k));
      await step(() => LONDON.river(k)); await step(() => LONDON.banks(k, { rail: 'black' })); await step(() => LONDON.lamps(k, { r: 420, step: 34 })); await step(() => LONDON.furniture(k)); await step(() => LONDON.edging(k));
      await step(() => LONDON.ground(k)); await step(() => LONDON.buildings(k, { skip: k.done })); await step(() => LONDON.walls(k)); await step(() => LONDON.decks(k));
      await step(() => LONDON.trees(k, { near: 170, cols: GREENWICH.leaf })); await step(() => LONDON.backdrop(k, GREENWICH));
    },
  });

  view('londonBridge', {
    site: 'bridge', ll: [51.50550, -.07540], year: 2024, light: 'bright', air: [1300, 9000], fill: ['#8f8b85', .9], building: 'Building Tower Bridge', o: { at: [2, -2] },
    // on the roadway between the towers, under the walkways; inside a walkway; and the whole bridge from the shore
    cam: { p: [-6.6, 10.5, 12.6], t: [17.4, 22, -39], fov: 62 }, tall: { p: [-9.6, 10.6, 20], t: [17.4, 28, -39], fov: 70 },
    also: { footway: 'On the roadway', river: 'The whole bridge' },
    spots: { walkway: { p: [-13.1, 42.2, 15.6], t: [3.5, 41.4, -23.6], fov: 66 }, footway: { p: [-20, 10.5, 44], t: [-9, 12.5, 28], fov: 64 }, river: { p: [98, 13, 118], t: [-8, 27, -14], fov: 56, eye: 0 } },
    labels: [['Tower Bridge', 2, 70, -2], ['Tower of London', 60, 45, -300]],
    async make(k, step) {
      await step(() => LONDON.towerBridge(k)); await step(() => LONDON.bridgeSpot(k)); await step(() => LONDON.belfast(k)); await step(() => LONDON.cityHall(k)); await step(() => LONDON.towerOfLondon(k));
      await step(() => LONDON.river(k)); await step(() => LONDON.banks(k, { rail: 'black', skip: (x, z) => { const [u, v] = k.onBridge(x, z); return Math.abs(u) < 60 && Math.abs(v) < 32; } })); await step(() => LONDON.lamps(k, { r: 420, step: 34 })); await step(() => LONDON.furniture(k));
      await step(() => LONDON.ground(k)); await step(() => LONDON.buildings(k, { skip: k.done })); await step(() => LONDON.walls(k)); await step(() => LONDON.decks(k, { skip: k.offBridge }));
      await step(() => LONDON.trees(k, { near: 190, cols: ['#42532c', '#3b4d28', '#4a5930', '#374925'] })); await step(() => LONDON.backdrop(k, BRIDGE));
      await LONDON.events?.londonBridge?.(k, step);      // what happened here (scenes/towerbridge-event.js)
    },
  });

  // Eternals: the lock from the iron footbridge, and the High Street where it crosses the canal.
  view('londonCamden', {
    site: 'camden', ll: [51.54130, -.14630], year: 2024, light: 'night', fill: ['#5a4a3c', 2.6], building: 'Building Camden Lock', o: { at: [35, 25], stucco: .3, shops: 1, gates: [[51.5, 12.7, 1], [55.5, 19.7, 1]], paint: { base: '#6a655d', walk: '#79746a', bed: 'setts', lanes: 'setts' } },
    orbit: { dist: [.5, 2], polar: [.5, 1.36] }, cam: { p: [20.6, 6.5, 41.4], t: [46, 4.4, 19], fov: 58 }, tall: { p: [17, 9, 44], t: [44, 4.5, 20], fov: 64 },
    also: { railway: 'The Camden Lock bridge' },
    spots: { towpath: { p: [55.5, 3, 4.2], t: [36, 3.6, 18.5], fov: 60 }, street: { p: [97.5, 4.9, 11.5], t: [70, 5.4, -17], fov: 58 }, railway: { p: [50, 3.8, -34], t: [27, 5, -58], fov: 58 }, air: { p: [8, 19, 58], t: [48, 2, 12], fov: 52, eye: 0 } },
    labels: [['Camden Lock, Regent\'s Canal', 44, 8.5, 22], ['Camden High Street', 84, 8, -2]],
    async make(k, step, S) {
      k.ironFeet = 1; await step(() => LONDON.camdenLock(k)); await step(() => LONDON.camdenSpot(k));
      await step(() => { for (const [x, z, a, L, c, t] of [[-34, 66, .5, 17, '#2f4a3a', '#d8b45a'], [4, 56, .4, 15, '#5a2c2c', '#e2d6b0'], [71, 4.6, .52, 14, '#27405a', '#d9c07a']]) { const w = k.water(x, z); if (w) LONDON.narrowboat(k, x, z, a, w.y, L, c, t); } });
      await step(() => LONDON.river(k)); await step(() => LONDON.banks(k)); await step(() => LONDON.lamps(k, { r: 330, step: 24, extra: [[23.4, 26], [47.5, 9.4], [60, 25.6], [29.5, 49.5], [8, 30], [-12, 40], [45.4, 35.4], [96.8, 4.9]], lit: [[23.4, 26, 1], [47.5, 9.4, 1], [45.4, 35.4, 1], [60, 25.6, 1], [29.5, 49.5], [8, 30], [96.8, 4.9, 1], [76, -7], [60, -26], [36, -44]] })); await step(() => LONDON.furniture(k));
      await step(() => LONDON.ground(k)); await step(() => LONDON.buildings(k, { skip: k.done })); await step(() => LONDON.walls(k)); await step(() => LONDON.decks(k, { skip: LONDON.overHigh })); await step(() => LONDON.trees(k, { near: 130, skip: (x, z) => Math.hypot(x - 66, z - 6) < 14 }));
      await step(() => LONDON.willow(k, [[61.4, 1.6, 9.5, 4.8], [36.4, 45.8, 10, 4.6], [15.6, 27.4, 8.6, 3.8]]));
      // light from where it comes from: the street lamps' own heads, the strings of bulbs over the terrace and the stalls, and nothing else
      await step(() => LONDON.lampLight(k, k.lampLit.map(([x, y, z, shade]) => [x, y, z, '#ffb26a', 3.4, 30, shade]).concat([[31, 6.9, 18.6, '#ffc07a', .7, 9], [41, 6.9, 12.4, '#ffc07a', .7, 9], [54, 4.6, 32, '#ffc07a', .7, 9]])));
      await step(() => LONDON.backdrop(k, CAMDEN));
    },
  });
})();
