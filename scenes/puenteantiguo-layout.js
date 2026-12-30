// 616 — what stands in the desert town, and where (built by scenes/puenteantiguo.js, which documents the format).
//
// An original town in the manner of the small places along New Mexico's two-lane roads. It is not a copy of any film set:
// the street plan and buildings are this file's own, and every sign is a plain trade word.
//
// +x is east, +z south, metres. The main street runs north to south along x = 0; a side street crosses it at z = -3.
window.PUENTE = window.PUENTE || {};
(() => {
  'use strict';
  const PI = Math.PI, W = PI / 2, E = -PI / 2;   // which way a front faces: W stands on the west side and looks east
  const b = (id, side, z, options, x = 11.2) => ({ id, type: 'building', x: side * x, z, ry: side < 0 ? W : E, options });

  const BUILDINGS = [
    // west side, south to north
    b('garage', -1, 52, { w: 16, d: 13, h: 5.4, style: 'block', col: '#d9d2bf', trim: '#7b2f27', parapet: 'step', bays: 'garage', sign: { text: 'GARAGE', kind: 'paint', col: '#7b2f27', h: .95 }, sides: 2 }, 20),
    b('trading', -1, 32.5, { w: 15, d: 16, h: 5.1, style: 'adobe', col: '#c2966c', trim: '#3f6f73', bays: [{ k: 'win', w: 2, y0: .8 }, { k: 'win', w: 2, y0: .8 }, { k: 'door', w: 1.6 }, { k: 'win', w: 2, y0: .8 }], front: 'porch', vigas: true, canales: true, sides: 3, sign: { text: 'TRADING POST', kind: 'board', col: '#f1e4c6', bg: '#6b3a26', h: .74, y: 4.32 } }),
    b('hardware', -1, 19.4, { w: 10, d: 18, h: 8.7, storeys: 2, style: 'brick', col: '#9d7563', trim: '#2f4a3c', upper: 3, cornice: '#cdbb98', front: 'steel', canopy: '#5e6f63', sides: 3, sign: { text: 'HARDWARE', kind: 'board', col: '#f0e6cd', bg: '#2f4a3c', h: .72, y: 4.35 } }),
    b('cafe', -1, 8.4, { w: 11, d: 14, h: 5.3, style: 'stucco', col: '#e6d5b0', trim: '#99402f', parapet: 'curve', bays: 'cafe', front: 'awning', awning: '#a8442f', stripe: '#e9ddc2', sign: { text: 'CAFE', kind: 'paint', col: '#8b3526', h: .9, y: 4.25 }, mural: { text: 'HOT MEALS', col: '#8b3526' } }),
    b('hotel', -1, -15.6, { w: 13, d: 17, h: 9, storeys: 2, style: 'stucco', col: '#d3a883', trim: '#4c6b62', upper: 4, bays: [{ k: 'win', w: 2.6 }, { k: 'door', w: 1.8 }, { k: 'win', w: 2.6 }], front: 'balcony', vigas: true, sides: 4, parapet: 'corner', sign: { text: 'HOTEL', kind: 'blade', x: .86, bg: '#7a2f2a', h: 3 } }),
    b('barber', -1, -26, { w: 7, d: 12, h: 4.7, style: 'stucco', col: '#8fb0a6', trim: '#efe6d2', bays: [{ k: 'win', w: 2.4 }, { k: 'door', w: 1.5 }], front: 'awning', awning: '#e6ddc8', stripe: '#6f8f97', sign: { text: 'BARBER', kind: 'paint', col: '#f3ead2', h: .7, y: 3.95 } }),
    b('cinema', -1, -37.2, { w: 14, d: 22, h: 9.2, style: 'stucco', col: '#cfa56f', trim: '#5a2f2b', parapet: 'step', bays: [{ k: 'win', w: 1.6, y0: .9 }, { k: 'door', w: 1.7 }, { k: 'door', w: 1.7 }, { k: 'win', w: 1.6, y0: .9 }], front: 'marquee', canopy: '#7a322c', pilasters: 4, sign: { text: 'CINEMA' } }),
    b('feed', -1, -53.5, { w: 14, d: 20, h: 6.6, style: 'metal', col: '#c4b9a2', trim: '#6b4a30', parapet: 'gable', bays: [{ k: 'garage', w: 3.6, y1: 3.3, open: .8 }, { k: 'door', w: 1.2 }, { k: 'win', w: 2.2 }], front: 'porch', sign: { text: 'FEED & SEED', kind: 'paint', col: '#6f3024', h: .85, y: 4.35 } }),
    // east side
    b('diner', 1, 50, { w: 16, d: 11, h: 4.7, style: 'stucco', col: '#e8dcc0', trim: '#2f6a70', parapet: 'step', bays: [{ k: 'win', w: 2.8, y0: .85 }, { k: 'win', w: 2.8, y0: .85 }, { k: 'door', w: 1.6 }, { k: 'win', w: 2.8, y0: .85 }], front: 'steel', canopy: '#2f6a70', canopyTrim: '#d9a441', sign: { text: 'DINER', kind: 'paint', col: '#a5392b', h: .86, y: 3.92 }, sides: 2 }),
    b('drugs', 1, 34.4, { w: 13, d: 18, h: 8.9, storeys: 2, style: 'brick', col: '#b3947a', trim: '#5b2f28', upper: 4, cornice: '#d9c8a4', parapet: 'step', front: 'awning', awning: '#5f7a5f', sides: 3, sign: { text: 'DRUG STORE', kind: 'board', col: '#f5ecd2', bg: '#5b2f28', h: .7, y: 4.4 } }),
    b('bakery', 1, 22.8, { w: 9, d: 13, h: 4.6, style: 'adobe', col: '#d39c7d', trim: '#e9dfc6', bays: [{ k: 'win', w: 2.2, y0: .75 }, { k: 'door', w: 1.5 }, { k: 'win', w: 2.2, y0: .75 }], front: 'awning', awning: '#d9b35c', stripe: '#efe5cb', canales: true, sign: { text: 'BAKERY', kind: 'paint', col: '#6a3527', h: .72, y: 3.72 } }),
    b('bank', 1, 10.2, { w: 14.4, d: 16, h: 7.2, style: 'block', col: '#dccba6', trim: '#4a4136', bays: [{ k: 'win', w: 1.4, y0: .95, y1: 3.6 }, { k: 'win', w: 1.4, y0: .95, y1: 3.6 }, { k: 'door', w: 2 }, { k: 'win', w: 1.4, y0: .95, y1: 3.6 }, { k: 'win', w: 1.4, y0: .95, y1: 3.6 }], pilasters: 5, cornice: '#e3d6b6', sides: 3, sign: { text: 'BANK', kind: 'paint', col: '#4a4136', h: .95, y: 5.05 } }),
    b('laundry', 1, -14.6, { w: 11, d: 14, h: 5, style: 'stucco', col: '#b9c7a5', trim: '#f0e8d2', bays: 'shop', front: 'steel', canopy: '#d8cfb6', canopyTrim: '#8a4a36', sides: 3, sign: { text: 'LAUNDRY', kind: 'paint', col: '#3e5b58', h: .8, y: 4.05 } }),
    b('furniture', 1, -28, { w: 15, d: 19, h: 9.1, storeys: 2, style: 'brick', col: '#927062', trim: '#c9b78f', upper: 5, bays: [{ k: 'win', w: 3.2 }, { k: 'win', w: 3.2 }, { k: 'door', w: 1.8 }, { k: 'win', w: 3.2 }], front: 'awning', awning: '#8a3f33', cornice: '#b9a27c', sides: 3, sign: { text: 'FURNITURE', kind: 'board', col: '#3a2a20', bg: '#d8c496', h: .78, y: 4.42 } }),
    b('post', 1, -43, { w: 12, d: 13, h: 5, style: 'adobe', col: '#cba57a', trim: '#33565c', bays: [{ k: 'win', w: 1.5, y0: .9 }, { k: 'door', w: 1.7 }, { k: 'win', w: 1.5, y0: .9 }], vigas: true, canales: true, parapet: 'step', sides: 2, sign: { text: 'POST OFFICE', kind: 'paint', col: '#33565c', h: .62, y: 3.55 } }),
    b('tires', 1, -58, { w: 14, d: 14, h: 5.2, style: 'block', col: '#e0d8c6', trim: '#35527a', bays: 'garage', sides: 2, sign: { text: 'TIRES', kind: 'paint', col: '#35527a', h: .95 } }, 14),
    // behind and beyond
    { id: 'church', type: 'church', x: -34, z: -84, ry: .35, options: { col: '#dcc39a' } },
    ...[[-46, 14, .1, '#c79a70'], [-60, 30, 1.6, '#d9c7a4'], [-48, 46, 1.4, '#a9b7a4'], [-66, 6, 0, '#c98f74'], [-47, -14, PI, '#d6b88b'], [-63, -22, 1.5, '#cda27c'], [44, 14, -.1, '#cfae83'], [58, 32, -1.5, '#c18d6b'], [43, 48, -1.6, '#ded0b0'], [66, 10, 0, '#b9a98a'], [46, -14, PI, '#d4a581'], [62, -28, -1.5, '#d8c8a2'], [50, -52, -1.5, '#c39a76'], [-52, -52, 1.5, '#dccaa3'], [-70, 58, 1.2, '#c9a27b'], [72, -60, -1.7, '#b98f6e']]
      .map(([x, z, ry, col], i) => ({ id: 'house' + (i + 1), type: 'building', x, z, ry, options: { w: 9 + (i * 7 % 5), d: 8 + (i * 3 % 4), h: 3.5 + (i % 3) * .2, style: i % 3 ? 'stucco' : 'adobe', col, trim: ['#4b6f77', '#6f4a35', '#d9cfba', '#7a3a30'][i % 4], bays: 'house', sides: 2, vigas: i % 2 === 0, front: i % 4 === 1 ? 'porch' : null } })),
  ];

  const v = (id, kind, x, z, ry, col, o = {}) => ({ id, type: 'vehicle', x, z, ry, options: { kind, col, dirt: .75, ...o } });
  const VEHICLES = [
    v('pickup1', 'pickup', -5.7, 34, 0, '#5f8a88'), v('sedan1', 'sedan', -5.7, 21, 0, '#b8ad95'), v('wagon1', 'suv', -5.7, 27.6, .02, '#6d3b30'), v('pickup2', 'pickup', -5.7, -17, 0, '#c9c2b0'), v('van1', 'van', -5.7, -34.5, 0, '#d8d0bc'),
    v('pickup3', 'pickup', 5.7, 41, PI, '#8d3a2c'), v('compact1', 'compact', 5.7, 27.5, PI, '#7d92a0'), v('sedan2', 'sedan', 5.7, 15, PI + .03, '#d6cdb6'), v('suv1', 'suv', 5.7, -20, PI, '#3f4d47'), v('sedan3', 'sedan', 5.7, -33, PI, '#a9835a'),
    v('truck1', 'flatbed', -16.6, -46.5, .1, '#9a7b52'), v('pickup4', 'pickup', -13.2, 53.5, PI, '#ddd5c0'), v('compact2', 'compact', 26, -46.5, .4, '#7b3a34'), v('sedan4', 'sedan', 34, 1.2, W, '#5a6a74'),
  ];

  const poles = (x, zs, name, o = {}) => zs.map((z, i) => ({ id: name + (i + 1), type: 'pole', x, z, options: { to: i + 1 < zs.length ? name + (i + 2) : null, box: i % 3 === 1, ...o } }));
  const FURNITURE = [
    ...poles(-8, [96, 64, 27.3, 2.7, -21.8, -46.2, -76, -112, -150, -192, -238, -290], 'pole'), ...poles(33.5, [58, 28, -10.5, -40, -72, -106], 'back', { arms: 1, h: 8.6 }),
    { id: 'drop1', type: 'wire', x: -8, z: 27.3, options: { h: 8.3, to: [-11.3, 24], h2: 7.4 } }, { id: 'drop2', type: 'wire', x: -8, z: -21.8, options: { h: 8.3, to: [-11.4, -21], h2: 8.2 } }, { id: 'drop3', type: 'wire', x: -8, z: 2.7, options: { h: 8.3, to: [11.3, 5], h2: 6.7 } }, { id: 'drop4', type: 'wire', x: -8, z: -46.2, options: { h: 8.3, to: [11.3, -42], h2: 4.8 } },
    ...[[-7.75, 44], [7.75, 19], [-7.75, -11], [7.75, -37]].map(([x, z], i) => ({ id: 'lamp' + (i + 1), type: 'lamp', x, z, ry: x < 0 ? W : E })),
    { id: 'stop1', type: 'stopsign', x: -7.7, z: 3.1, ry: PI }, { id: 'stop2', type: 'stopsign', x: 7.7, z: -9, ry: 0 }, { id: 'speed1', type: 'speedsign', x: 7.9, z: 63, ry: 0 },
    { id: 'hydrant1', type: 'hydrant', x: -7.7, z: 14.2 }, { id: 'hydrant2', type: 'hydrant', x: 7.7, z: -22.5 }, { id: 'bench1', type: 'bench', x: -10.3, z: 28.6, ry: W }, { id: 'bench2', type: 'bench', x: 10.4, z: 16.2, ry: E }, { id: 'bench3', type: 'bench', x: -10.4, z: -9.9, ry: W },
    { id: 'bin1', type: 'bin', x: -7.9, z: 9.2 }, { id: 'bin2', type: 'bin', x: 8, z: 32 }, { id: 'bin3', type: 'bin', x: 8, z: -13 },
    ...[[-7.55, 37], [-7.55, 31], [-7.55, 23.5], [-7.55, 17.5], [7.55, 38], [7.55, 30], [7.55, 24.5], [7.55, 12], [7.55, -17], [7.55, -30], [-7.55, -14.5], [-7.55, -31.5]].map(([x, z], i) => ({ id: 'meter' + (i + 1), type: 'meter', x, z, ry: x < 0 ? W : E })),
    { id: 'planter1', type: 'barrel', x: 10.4, z: 25.9, options: { plant: true } }, { id: 'planter2', type: 'barrel', x: 10.4, z: 19.8, options: { plant: true } }, { id: 'planter3', type: 'barrel', x: -10.3, z: -19.4, options: { plant: true } }, { id: 'barrel1', type: 'barrel', x: -10, z: -47.6 }, { id: 'barrel2', type: 'barrel', x: -10.4, z: -48.5 },
    { id: 'ice1', type: 'icebox', x: -19.2, z: 58.4, ry: W }, { id: 'soda1', type: 'vending', x: 10.75, z: 43.6, ry: E }, { id: 'soda2', type: 'vending', x: -18.9, z: 45.2, ry: W, options: { col: '#8d2f2a' } }, { id: 'crates1', type: 'crates', x: -10.2, z: -57.6, ry: .2 }, { id: 'crates2', type: 'crates', x: -9.9, z: 15.6, ry: .1, options: { n: 3 } },
    { id: 'sacks1', type: 'sacks', x: -10.2, z: -55.2, ry: W }, { id: 'tires1', type: 'tyres', x: 13.1, z: -64.2 }, { id: 'tires2', type: 'tyres', x: -18.6, z: 59.4 }, { id: 'pumps1', type: 'pumps', x: -12.6, z: 48.5, ry: W }, { id: 'tank1', type: 'propane', x: -29, z: 41, ry: .2 }, { id: 'tank2', type: 'propane', x: 30, z: -22, ry: 1.4 },
    { id: 'board1', type: 'sandwich', x: -8.6, z: 5.4, ry: .5 }, { id: 'phone1', type: 'phone', x: 10.6, z: 1.9, ry: E }, { id: 'tower', type: 'watertower', x: 52, z: -78 }, { id: 'windmill', type: 'windmill', x: -78, z: -40 },
    ...[[-30, 26, .1, 14], [-31, -34, 1.5, 16], [30, 20, 1.55, 18], [29, -33, 0, 12], [-28, 5.4, 0, 10], [54, 3, 0, 18]].map(([x, z, ry, len], i) => ({ id: 'fence' + (i + 1), type: 'fence', x, z, ry, options: { len } })),
    ...[[-38, 24, 9], [-56, -6, 11], [39, 26, 10], [52, -20, 9], [-41, -64, 12], [30, 56, 8], [-30, 62, 9], [24, 7, 6.5]].map(([x, z, h], i) => ({ id: 'tree' + (i + 1), type: 'tree', x, z, options: { h } })),
    ...[[-14.2, 25.6], [15, 3.6], [-24, 24.6], [17, -36.4], [21, 62], [-14, 64], [-26, -5]].map(([x, z], i) => ({ id: 'yucca' + (i + 1), type: 'yucca', x, z, scale: .9 + i % 3 * .2 })),
  ];

  // Places a figure can stand. Named for where they are: none of them is meant for anyone in particular.
  const SLOTS = {
    'street-centre': { x: 0, z: 14, ry: 0 }, 'street-north': { x: -.6, z: -24, ry: 0 }, 'street-south': { x: .8, z: 34, ry: PI }, 'crossroads': { x: 0, z: -3, ry: 0 },
    'sidewalk-west': { x: -9.2, z: 21, ry: W }, 'sidewalk-east': { x: 9.2, z: 13, ry: E }, 'cafe-door': { x: -9.4, z: 6.6, ry: W }, 'garage-forecourt': { x: -14.6, z: 45, ry: W },
    'roof-hardware': { x: -13, z: 19.4, y: 7.76, ry: W }, 'balcony-hotel': { x: -10.4, z: -14, y: 4.36, ry: W },
  };

  // The damage presets change entries by id, and add their own. A preset is an override like any other.
  const hit = (side, at, up) => ({ side, at, up }), bd = (id, damage, h, o = {}) => ({ id, options: { damage, hit: h, ...o } });
  const PRESETS = {
    intact: { props: [] },
    partial: { props: [
      bd('hardware', .5, hit('front', .7, .62)), bd('cafe', .28, hit('front', .8, .5), { windows: .8 }), bd('bakery', .16, hit('front', .5, .6), { windows: { front0: .45, front2: .9 } }), bd('bank', .42, hit('front', .2, .85)), bd('drugs', .1, hit('front', .3, .7), { windows: { front0: .6, upper1: 1 } }), bd('hotel', .22, hit('right', .7, .8)), bd('trading', .12, hit('front', .2, .5)),
      { id: 'sedan1', z: 22.4, x: -4.6, ry: .5, options: { wreck: .6 } }, { id: 'sedan2', x: 2.4, z: 9.4, ry: 2.2, options: { pose: 'side', wreck: .55 } }, { id: 'wagon1', x: -5.2, ry: .12, options: { wreck: .35 } }, { id: 'lamp2', options: { lean: .35, dir: 2.4 } },
      { id: 'smoke1', type: 'smoke', x: -14, z: 17.5, y: 7.4, options: { strength: .7, scale: .8, height: 24, wind: [14, -9], tone: .2 } }, { id: 'fire1', type: 'fire', x: -14, z: 17.2, y: 7.3, options: { strength: .7, w: 2.6, d: 2.2 } },
      { id: 'dust1', type: 'dust', x: 0, z: 14, options: { strength: .5, w: 16, d: 26 } }, { id: 'debris1', type: 'debris', x: -10.5, z: 17, y: 5.6, options: { strength: .45, dir: [1, .5, .1], speed: 9, spread: .5, moment: .7 } }, { id: 'litter1', type: 'litter', x: 0, z: 14, options: { r: 17, n: 46 } },
    ] },
    heavy: { props: [
      bd('hardware', .95, hit('front', .6, .5), { burnt: .55 }), bd('cafe', .74, hit('front', .62, .5), { burnt: .85 }), bd('trading', .55, hit('front', .78, .5)), bd('bank', .8, hit('front', .32, .6)), bd('bakery', .6, hit('front', .45, .55)), bd('drugs', .62, hit('front', .35, .72), { burnt: .35 }), bd('hotel', .72, hit('right', .3, .6)), bd('barber', .4, hit('front', .5, .7)), bd('cinema', .5, hit('front', .3, .85)), bd('laundry', .85, hit('front', .6, .5), { burnt: .7 }), bd('furniture', .56, hit('front', .7, .7)), bd('post', .3, hit('front', .3, .7)), bd('diner', .36, hit('front', .75, .5), { windows: .9 }), bd('garage', .34, hit('front', .3, .6)), bd('feed', .3, hit('roof', .5, 1)), bd('tires', .2, hit('front', .5, .5)),
      { id: 'pickup1', x: -3.4, z: 29.5, ry: .9, options: { pose: 'roof', wreck: .75 } }, { id: 'sedan1', x: -4.9, z: 20.5, ry: .35, options: { wreck: .9, burnt: 1 } }, { id: 'wagon1', x: -1.6, z: 5.2, ry: 1.9, options: { pose: 'side', wreck: .7 } }, { id: 'sedan2', x: 3.6, z: 14, ry: 2.5, options: { pose: 'roof', wreck: .85, burnt: .8 } }, { id: 'compact1', x: 4.9, z: 26, ry: 2.9, options: { wreck: .7 } }, { id: 'pickup3', options: { wreck: .3 } }, { id: 'pickup2', x: -3.8, z: -14, ry: -.7, options: { pose: 'side', wreck: .6, burnt: .6 } }, { id: 'suv1', x: 3.8, z: -19, ry: 2.3, options: { wreck: .8, burnt: .5 } }, { id: 'van1', x: -2.4, z: -30, ry: .8, options: { pose: 'roof', wreck: .7 } },
      { id: 'pole4', options: { broken: .75, dir: .7 } }, { id: 'pole3', options: { lean: .16, dir: 1.4 } }, { id: 'lamp2', options: { lean: 1.2, dir: 2.2 } }, { id: 'lamp3', options: { lean: .5, dir: 1.2 } }, { id: 'bench1', options: { tipped: true } }, { id: 'stop1', options: { lean: .7 } }, { id: 'bin1', options: { tipped: true } }, { id: 'drop3', remove: true }, { id: 'drop1', remove: true },
      { id: 'fire-cafe', type: 'fire', x: -13, z: 6.8, y: .5, options: { strength: 1.5, w: 3.4, d: 5, scale: 1.25 } }, { id: 'smoke-cafe', type: 'smoke', x: -14, z: 7, y: 4.6, options: { strength: 1.2, scale: 1.15, height: 38, wind: [22, -20], tone: .05 } }, { id: 'fire-hardware', type: 'fire', x: -14.5, z: 18, y: 4.2, options: { strength: 1, w: 3, d: 4, scale: 1.2 } }, { id: 'smoke-hardware', type: 'smoke', x: -15, z: 18, y: 7.4, options: { strength: .9, height: 32, wind: [18, -14], tone: .09 } },
      { id: 'fire-sedan1', type: 'fire', x: -4.9, z: 20.5, y: .75, options: { strength: 1, w: 1.8, d: 3.4, scale: .9 } }, { id: 'smoke-sedan1', type: 'smoke', x: -4.9, z: 20.5, y: 2.2, options: { strength: .5, scale: .5, height: 34, wind: [10, -9], tone: .06 } }, { id: 'fire-laundry', type: 'fire', x: 13.4, z: -13.5, y: .5, options: { strength: 1.2, w: 3, d: 4, scale: 1.2 } }, { id: 'smoke-laundry', type: 'smoke', x: 14, z: -14, y: 4.4, options: { strength: 1.1, height: 34, wind: [20, -16], tone: .07 } }, { id: 'fire-suv1', type: 'fire', x: 3.8, z: -19, y: .9, options: { strength: .7, w: 1.6, d: 2.8, scale: .85 } }, { id: 'smoke-suv1', type: 'smoke', x: 3.8, z: -19, y: 1.7, options: { strength: .5, scale: .5, height: 34, wind: [10, -9], tone: .06 } },
      { id: 'dust-street', type: 'dust', x: 0, z: 10, options: { strength: .9, w: 18, d: 44 } }, { id: 'dust-north', type: 'dust', x: 0, z: -24, options: { strength: 1, w: 18, d: 34, scale: 1.3 } },
      { id: 'blast-bank', type: 'debris', x: 10, z: 13.4, y: 4, options: { strength: 1.1, dir: [-1, .75, .15], speed: 13, spread: .55, moment: .62, col: '#cdbb95' } }, { id: 'blast-trading', type: 'debris', x: -10, z: 28.2, y: 2.6, options: { strength: .6, dir: [1, .7, .2], speed: 10, spread: .5, moment: .85, col: '#a77a54' } }, { id: 'blast-hotel', type: 'debris', x: -10, z: -10, y: 5, options: { strength: .8, dir: [.6, .7, .6], speed: 12, moment: .7, col: '#c49873' } }, { id: 'papers', type: 'debris', x: 1, z: 12, y: 3, options: { kind: 'paper', strength: .9, dir: [.2, 1, 0], speed: 7, spread: 1, wind: [2, -1], moment: 1.3, dust: 0 } },
      { id: 'litter1', type: 'litter', x: 0, z: 14, options: { r: 20, n: 90 } }, { id: 'litter2', type: 'litter', x: 0, z: -20, options: { r: 18, n: 60 } }, { id: 'crater1', type: 'scorch', x: 1, z: 18.5, options: { r: 4.4 } }, { id: 'scorch2', type: 'scorch', x: -4.9, z: 20.5, options: { r: 3 } }, { id: 'scorch3', type: 'scorch', x: 3.6, z: 14, options: { r: 3 } }, { id: 'scorch4', type: 'scorch', x: 1.4, z: -13, options: { r: 4 } },
    ] },
  };
  Object.assign(PUENTE, { LAYOUT: { props: [...BUILDINGS, ...VEHICLES, ...FURNITURE], slots: SLOTS }, PRESETS });
})();
