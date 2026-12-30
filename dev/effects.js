// 616 | the test scene of core/effects.js, for dev/effects.html only: no event, not on the map, not in engine.js NEED.
// Each set (SETS) is one effect, or several together, on neutral ground among plain blocks of known size. Its cases show what
// the effect has to do: every direction, every size, every strength. What the page's address asks for goes over the case's own.
(() => {
  'use strict';
  const { T } = K, PI = Math.PI, q = new URLSearchParams(location.search), V = (...a) => new T.Vector3(...a), OPT = {};
  for (const k of ['intensity', 'scale', 'seed']) if (q.get(k)) OPT[k] = +q.get(k);
  for (const k of ['colour', 'colour2', 'form', 'pattern', 'mode']) if (q.get(k)) OPT[k] = q.get(k);
  const DIRS = { up: [0, 1, 0], down: [0, -1, 0], side: [1, 0, 0], diagonal: [.62, .47, -.63] };
  if (q.get('dir')) OPT.direction = DIRS[q.get('dir')] || q.get('dir').split(',').map(Number);

  // The hills of the uneven case: a height anywhere, and a mesh of it.
  const hills = (x, z) => 2.6 * Math.sin(x * .11 + .6) * Math.cos(z * .13) + 1.1 * Math.sin(x * .31 - z * .24) + .06 * x;
  const cam = (p, t, fov = 42) => ({ p, t, fov });
  // fx: [effect, options]; block: [w, h, d, x, z, y]; the extra(S, B) of a case builds what a plain list cannot say
  const four = (name, o, at) => Object.values(DIRS).map((direction, i) => [name, { ...o, direction, position: at(i, direction), seed: 3 + i }]);
  const SETS = {
    lightning: {
      name: 'Lightning', about: 'A bolt from the air to a block 6 m high, and arcs crawling over a block that is charged.', cam: cam([17, 5.5, 31], [1, 14, 0], 48),
      blocks: [[5, 6, 5, 4, -2], [3, 3, 3, -9, 4], [1, 1, 1, -5.5, 8]],
      fx: B => [['lightning', { position: [-7, 34, -8], target: B[0], colour: '#7aa8ff', seed: 4 }], ['lightning', { target: B[1], bolt: false, position: [-9, 3, 4], scale: 6, colour: '#a58cff', arcs: 10, width: 2.2, lights: 1 }]],
      cases: {
        directions: { about: 'Four bolts of 12 m from a point: straight up, straight down, sideways, and at an odd diagonal.', cam: cam([0, 11, 44], [0, 9.5, 0], 44), blocks: [[1, 1, 1, -18, 3], [1, 1, 1, 6, 3]], fx: () => four('lightning', { scale: 12, lights: 1 }, (i, d) => [[-17, .3, 0], [-7, 12, 0], [0, 9, 0], [15, 3, 4]][i]).map(([n, o], i) => [n, { ...o, hit: i === 1 }]) },
        sizes: { about: 'The same bolt at 1 m, 12 m and 260 m.', cam: cam([6, 2.6, 13], [-2, 8.5, -30], 62), blocks: [[1, 1, 1, 3.6, 7], [6, 12, 6, -12, -20], [30, 60, 30, 60, -190]], fx: () => [['lightning', { position: [2.2, 1.4, 7.4], to: [3.3, 1, 7], seed: 2 }], ['lightning', { position: [-3, 21, -14], to: [-12, 12, -20], seed: 3 }], ['lightning', { position: [-70, 290, -230], to: [60, 60, -190], seed: 4 }]] },
        intensity: { about: 'Strength 0, 0.4, 1 and 2, and one that strikes once and dies away.', cam: cam([0, 9, 40], [0, 8.5, 0], 44), blocks: [[2, 2, 2, -16, 0], [2, 2, 2, -8, 0], [2, 2, 2, 0, 0], [2, 2, 2, 8, 0], [2, 2, 2, 16, 0]], fx: () => [0, .4, 1, 2, 1].map((intensity, i) => ['lightning', { position: [(i - 2) * 8 + 1, 18, -2], to: [(i - 2) * 8, 2, 0], intensity, seed: 5 + i, lights: 1, mode: i === 4 ? 'strike' : 'steady' }]) },
        close: { about: 'Where the bolt lands, from 7 m.', cam: cam([9.5, 9, 7.5], [2.8, 6.2, -2], 42), as: 'lightning' },
      } },
    shock: {
      name: 'Impact', about: 'A blow to flat ground, 24 m across the ring. In the still it is .62 of its own time unit old.', cam: cam([12, 5.6, 27], [0, 2.4, 0], 46), blocks: [[3, 3, 3, -17, -9], [1, 1, 1, 12, 9], [1, 1, 1, -13, 9], [6, 10, 6, 22, -20]],
      fx: () => [['shock', { scale: 24, seed: 2 }]],
      cases: {
        early: { about: 'The same blow a moment after it lands.', as: 'shock', fx: () => [['shock', { scale: 24, seed: 2, age: .32 }]] },
        after: { about: 'The same blow when the dust has gone: what stays on the ground.', as: 'shock', cam: cam([9, 10, 20], [0, 0, 0], 42), fx: () => [['shock', { scale: 24, seed: 2, age: 16 }]] },
        uneven: { about: 'On rough hills, which it follows by a height function.', cam: cam([14, 13, 32], [0, 1, 0], 42), hills: true, fx: () => [['shock', { scale: 24, position: [0, hills(0, 0), 0], direction: [-.06, 1, 0], ground: hills, seed: 5, surface: '#6d675e' }]] },
        directions: { about: 'On a slope of 35 degrees, on a wall, and on the underside of a slab.', cam: cam([4, 10, 40], [0, 8, 0], 44), extra: 'tilted' },
        sizes: { about: 'The ring at 1.2 m, 14 m and 220 m.', cam: cam([3.6, 2.6, 8.4], [-2, .6, -12], 58), blocks: [[1, 1, 1, 4.4, 1.5], [3, 6, 3, -17, -13], [30, 60, 30, 120, -330]], fx: () => [['shock', { position: [2.1, 0, 3.4], scale: 1.2, seed: 1 }], ['shock', { position: [-10, 0, -16], scale: 14, seed: 2 }], ['shock', { position: [-40, 0, -330], scale: 220, seed: 3, dustColour: '#a89a88' }]] },
        intensity: { about: 'Strength 0, 0.4, 1 and 2.', cam: cam([0, 11, 40], [0, 1, 0], 46), fx: () => [0, .4, 1, 2].map((intensity, i) => ['shock', { position: [(i - 1.5) * 13, 0, 0], scale: 8, intensity, seed: 4, lights: 1 }]) },
      } },
    wind: {
      name: 'Whirlwind', about: 'A tornado 90 m high among blocks, with what it carries.', cam: cam([38, 9, 104], [2, 39, 0], 52), blocks: [[14, 20, 14, -46, -24], [10, 6, 10, 32, 12], [3, 3, 3, -20, 34], [16, 30, 16, 58, -50]],
      fx: () => [['wind', { scale: 90, seed: 3, form: 'tornado' }]],
      cases: {
        devil: { about: 'A dust devil 14 m high.', cam: cam([7, 3, 19], [0, 6.2, 0], 46), blocks: [[3, 3, 3, -7, -4], [1, 1, 1, 4, 3]], fx: () => [['wind', { scale: 14, seed: 2, form: 'devil', colour: '#c0ab8c', dustColour: '#ad8f69' }]] },
        directions: { about: 'The same funnel straight up, straight down, sideways, and at an odd diagonal.', cam: cam([0, 13, 52], [0, 12, 0], 46), blocks: [[1, 1, 1, -21, 5], [3, 3, 3, 24, 4]], fx: () => four('wind', { scale: 15, form: 'tornado', debris: .5 }, i => [[-23, 0, 0], [-10, 22, 0], [0, 7, 0], [18, 3, 5]][i]) },
        sizes: { about: 'One of 1.5 m, one of 12 m and one of 280 m.', cam: cam([4.6, 2.2, 9.5], [-3, 11, -40], 66), blocks: [[1, 1, 1, 3.7, 2.4], [6, 12, 6, -26, -28], [30, 60, 30, 130, -300]], fx: () => [['wind', { position: [2.1, 0, 3], scale: 1.5, form: 'devil', seed: 1 }], ['wind', { position: [-15, 0, -20], scale: 12, form: 'devil', seed: 2 }], ['wind', { position: [-40, 0, -330], scale: 280, seed: 3 }]] },
        intensity: { about: 'Strength 0, 0.4, 1 and 2.', cam: cam([0, 10, 62], [0, 11, 0], 44), fx: () => [0, .4, 1, 2].map((intensity, i) => ['wind', { position: [(i - 1.5) * 20, 0, 0], scale: 22, intensity, seed: 4 }]) },
        inside: { about: 'From inside the foot of the tornado.', as: 'wind', cam: cam([7, 3, 11], [-3, 22, -4], 70) },
      } },
    plasma: {
      name: 'Plasma beam', about: 'A beam of 28 m from the left that lands on a block 6 m high.', cam: cam([5, 5.5, 26], [0, 4.4, 0], 46), blocks: [[6, 6, 6, 15.5, 0], [1.6, 2.6, 1.6, -15.4, 0], [1, 1, 1, 5, 6], [3, 3, 3, -5, -9]],
      fx: () => [['plasma', { position: [-14.4, 3.2, 0], to: [12.5, 4.1, 0], normal: [-1, 0, 0], seed: 2 }]],
      cases: {
        impact: { about: 'Where it lands.', as: 'plasma', cam: cam([5.6, 5.6, 6.4], [12, 4, 0], 42) },
        along: { about: 'Looking down the beam.', as: 'plasma', cam: cam([-19, 4.7, 1.7], [12, 3.8, 0], 46) },
        directions: { about: 'Straight up into the open, straight down into the ground, sideways into the open, and at an odd diagonal.', cam: cam([0, 11, 42], [0, 9.5, 0], 44), blocks: [[1, 1, 1, -18, 3], [1, 1, 1, 9, 3]], fx: () => four('plasma', { scale: 14, lights: 1, radius: .16 }, i => [[-17, .2, 0], [-8, 14, 0], [-1, 9, 0], [14, 3, 4]][i]).map(([n, o], i) => [n, { ...o, hit: i === 1 }]) },
        sizes: { about: 'Beams of 1 m, 18 m and 300 m.', cam: cam([5.4, 2.4, 10], [-3, 6.5, -30], 62), blocks: [[1, 1, 1, 4.6, 4], [3, 6, 3, 2, -13], [30, 60, 30, 130, -260]], fx: () => [['plasma', { position: [3, .7, 4.6], to: [4.1, .6, 4.2], seed: 1, normal: [-1, 0, 0] }], ['plasma', { position: [-17, 3, -9], to: [.5, 4, -13], normal: [-1, 0, 0], seed: 2, colour: '#ff6a3a' }], ['plasma', { position: [-190, 120, -300], to: [115, 40, -260], normal: [-1, 0, 0], seed: 3, colour: '#9cff6a' }]] },
        intensity: { about: 'Strength 0, 0.4, 1 and 2.', cam: cam([4, 9, 30], [0, 5, 0], 42), blocks: [[1, 10, 6, 10, 0]], fx: () => [0, .4, 1, 2].map((intensity, i) => ['plasma', { position: [-12, 1.5 + i * 2.2, 0], to: [9.5, 1.5 + i * 2.2, 0], normal: [-1, 0, 0], intensity, seed: 2 + i, lights: 1, radius: .16 }]) },
      } },
    metal: {
      name: 'Glowing metal', about: 'Six meshes in the same material: plates, bands and hexagons, the glow running a different way on each.', cam: cam([1, 5.4, 19], [0, 3.1, 0], 44), extra: 'metal', blocks: [],
      cases: {
        close: { about: 'The knot and the ball from near by.', cam: cam([-1, 4.2, 7.2], [-1.6, 3, 0], 42), extra: 'metal', blocks: [] },
        intensity: { about: 'Heat 0, 0.4, 1 and 2 on the same column.', cam: cam([0, 4.4, 17], [0, 3, 0], 44), extra: 'heats', blocks: [] },
        travel: { about: 'The glow on its way along a bar of 24 m: a quarter, half and all of it.', cam: cam([3, 8, 25], [0, 2.4, 0], 44), extra: 'travel', blocks: [] },
        directions: { about: 'One ball four times: the glow starts below, above, at the left, and at an odd point.', cam: cam([0, 4.2, 17], [0, 2.6, 0], 44), extra: 'balls', blocks: [] },
        sizes: { about: 'Plates of 5 cm on a cube of 1 m, of .6 m on a block of 8 m, and of 9 m on a tower of 150 m.', cam: cam([3.4, 2.4, 8.5], [-1, 6.5, -30], 62), extra: 'metalSizes', blocks: [] },
      } },
    magic: {
      name: 'Large energy', about: 'A column of light round a block 30 m high.', cam: cam([34, 13, 74], [0, 21, 0], 46), blocks: [[18, 30, 18, 0, 0], [12, 12, 12, 40, -18], [3, 3, 3, -26, 22]],
      fx: () => [['magic', { form: 'column', pattern: 'lattice', scale: 19, height: 50, colour: '#ffae3d', colour2: '#ff6a2a', seed: 2 }]],
      cases: {
        ring: { about: 'Rings of 24 m round the same block.', cam: cam([22, 20, 60], [0, 13, 0], 46), as: 'magic', fx: () => [['magic', { position: [0, 14, 0], form: 'ring', pattern: 'geometric', scale: 24, colour: '#ff9a2e', colour2: '#ff5a1e', seed: 2 }]] },
        field: { about: 'A dome of 34 m over it.', cam: cam([40, 15, 84], [0, 15, 0], 44), as: 'magic', fx: () => [['magic', { form: 'field', pattern: 'lattice', scale: 36, colour: '#5fd0ff', colour2: '#4f7cff', seed: 2 }]] },
        stream: { about: 'A stream that goes round it, by a path of six points.', cam: cam([30, 24, 76], [0, 17, 0], 46), as: 'magic', fx: () => [['magic', { form: 'stream', pattern: 'strands', scale: 3.4, path: [[-46, 3, 26], [-10, 9, 24], [19, 15, 14], [16, 22, -18], [-19, 29, -13], [-14, 38, 17], [12, 46, 10]], colour: '#7dff9a', colour2: '#1fd0a0', seed: 3 }]] },
        patterns: { about: 'The four patterns on four columns: strands, lattice, geometric, waves.', cam: cam([0, 13, 62], [0, 9.5, 0], 44), blocks: [-27, -9, 9, 27].map(x => [6, 12, 6, x, 0]), fx: () => ['strands', 'lattice', 'geometric', 'waves'].map((pattern, i) => ['magic', { position: [(i - 1.5) * 18, 0, 0], form: 'column', pattern, scale: 6.5, height: 19, cells: 16, colour: ['#ffb03a', '#5fd0ff', '#ff7a4a', '#c08cff'][i], seed: i, lights: 1 }]) },
        directions: { about: 'Rings facing up, down, sideways, and at an odd diagonal.', cam: cam([0, 10, 50], [0, 9, 0], 44), blocks: [[1, 1, 1, -16, 6]], fx: () => four('magic', { form: 'ring', pattern: 'geometric', scale: 6, cells: 16, lights: 1 }, i => [(i - 1.5) * 15, 9, 0]) },
        sizes: { about: 'A dome of 1 m, a ring of 8 m, a column of 90 m.', cam: cam([3.2, 2.2, 8], [-4, 24, -60], 64), blocks: [[1, 1, 1, 2.2, 3.4], [6, 12, 6, -16, -18], [90, 150, 90, 70, -330]], fx: () => [['magic', { position: [2.2, 0, 3.4], form: 'field', pattern: 'lattice', scale: 1.1, colour: '#5fd0ff' }], ['magic', { position: [-16, 8, -18], form: 'ring', scale: 8 }], ['magic', { position: [70, 0, -330], form: 'column', pattern: 'geometric', scale: 92, height: 250, colour: '#c08cff', colour2: '#7a4aff' }]] },
        intensity: { about: 'Strength 0, 0.4, 1 and 2.', cam: cam([0, 11, 56], [0, 6, 0], 44), blocks: [-27, -9, 9, 27].map(x => [5, 7, 5, x, 0]), fx: () => [0, .4, 1, 2].map((intensity, i) => ['magic', { position: [(i - 1.5) * 18, 0, 0], form: 'field', pattern: 'lattice', scale: 7.5, cells: 18, intensity, colour: '#5fd0ff', colour2: '#4f7cff', lights: 1 }]) },
      } },
    all: {
      name: 'Together', about: 'All six in one scene.', cam: cam([26, 14, 78], [0, 15, -6], 48), blocks: [[12, 18, 12, -27, -6], [7, 7, 7, 26, 6], [3, 3, 3, -12, 20], [2, 3, 2, 8.5, 17], [10, 24, 10, 46, -34]], extra: 'all',
      fx: B => [['magic', { position: [-27, 0, -6], form: 'column', pattern: 'geometric', scale: 11.5, height: 30, seed: 2 }], ['wind', { position: [14, 0, -58], scale: 74, seed: 3 }], ['shock', { position: [3, 0, 2], scale: 17, seed: 2, lights: 0 }], ['lightning', { position: [40, 52, -24], to: [46, 24, -34], seed: 4 }], ['plasma', { position: [9.5, 2.6, 17], to: [23.4, 4, 9.2], normal: [-.2, 0, 1], colour: '#58c8ff', lights: 1 }]] },
  };
  const LIGHT = { night: 'night', dusk: 'dusk', day: 'midday', grey: 'overcast' }, TOD = { night: ['night', 'clear'], dusk: ['dusk', 'clear'], day: ['day', 'clear'], grey: ['day', 'overcast'] };

  // The cases that need a mesh of their own.
  const EXTRA = {
    tilted(S, B, add, mat) {
      const slab = (w, h, d, x, y, z, rz = 0, rx = 0) => { const m = K.box(w, h, d, mat, x, y, z); m.rotation.set(rx, 0, rz); return S.add(m); }, r = 35 * PI / 180;
      slab(20, 1, 16, -15, 5.6, 0, 0, r); add('shock', { position: V(-15, 5.6, 0).add(V(0, .5 * Math.cos(r), .5 * Math.sin(r))), direction: [0, Math.cos(r), Math.sin(r)], scale: 7, seed: 1 });
      slab(1, 15, 16, 2, 7.5, -4, 0); slab(18, 15, 1, 11, 7.5, -10); add('shock', { position: [11, 8, -9.5], direction: [0, 0, 1], scale: 6.5, seed: 2, floor: 0 });
      slab(12, 1, 10, 13, 17.5, 0); add('shock', { position: [13, 17, 0], direction: [0, -1, 0], scale: 5, seed: 3, floor: 0, lights: 1 });
    },
    metal(S, B, add, mat) {
      const put = (g, x, y, z, o, rx = 0, rz = 0) => { const m = S.add(new T.Mesh(g, mat)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; add('metal', { object: m, ...o }); return m; };
      put(new T.TorusKnotGeometry(1.45, .5, 220, 28), -4.6, 2.9, 0, { scale: .3, direction: [0, 1, 0], colour: '#ff7a1c' });
      put(new T.SphereGeometry(1.7, 64, 40), 0, 1.72, .6, { scale: .42, pattern: 'hex', spread: 'out', position: [0, 1.7, 2.3], colour: '#4cc4ff', gap: 5 });
      put(new T.CylinderGeometry(.85, 1.15, 6, 48), 4.3, 3, -.6, { scale: .4, pattern: 'bands', direction: [0, 1, 0], colour: '#ff5a1c' });
      put(new T.BoxGeometry(2.6, 2.6, 2.6), 8.2, 1.3, 0, { scale: .5, direction: [-.6, .5, .6], colour: '#b98cff' });
      const g = S.add(new T.Group()); for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.CylinderGeometry(.42 - i * .06, .5 - i * .06, 1.4, 28), mat); m.position.set(0, .7 + i * 1.42, 0); m.castShadow = true; g.add(m); const s = new T.Mesh(new T.SphereGeometry(.5 - i * .06, 24, 16), mat); s.position.set(0, 1.42 + i * 1.42, 0); s.castShadow = true; g.add(s); } g.position.set(-8.6, 0, 0); g.rotation.z = -.12; add('metal', { object: g, scale: .24, direction: [0, -1, 0], colour: '#7dffb0', gap: 7 });
      put(new T.TorusGeometry(1.5, .34, 24, 96), 0, 6.1, -2.4, { scale: .3, direction: [1, 0, 0], colour: '#ffb03a' });
    },
    heats(S, B, add, mat) { [0, .4, 1, 2].forEach((intensity, i) => { const m = S.add(new T.Mesh(new T.CylinderGeometry(1.1, 1.3, 5.4, 48), mat)); m.position.set((i - 1.5) * 4.4, 2.7, 0); m.castShadow = m.receiveShadow = true; add('metal', { object: m, intensity, scale: .45, direction: [0, 1, 0], pulse: .35 }); }); },
    travel(S, B, add, mat) { [.25, .5, 1].forEach((k, i) => { const m = S.add(new T.Mesh(new T.BoxGeometry(24, 1.7, 1.7), mat)); m.position.set(0, .9 + i * 2.6, -i * 1.5); m.castShadow = m.receiveShadow = true; add('metal', { object: m, scale: .5, direction: [1, 0, 0], reach: 24 * k, pulse: .4, colour: ['#ff7a1c', '#4cc4ff', '#b98cff'][i] }); }); },
    balls(S, B, add, mat) { Object.values(DIRS).forEach((direction, i) => { const m = S.add(new T.Mesh(new T.SphereGeometry(1.7, 64, 40), mat)); m.position.set((i - 1.5) * 4.6, 2.4, 0); m.castShadow = true; add('metal', { object: m, direction, scale: .4, reach: 2.2, pulse: .3 }); }); },
    metalSizes(S, B, add, mat) { [[1, 1, 1, 1.6, 2.6, .05], [8, 8, 8, -13, -14, .6], [44, 150, 44, 60, -240, 9]].forEach(([w, h, d, x, z, scale], i) => { const m = S.add(K.box(w, h, d, mat, x, h / 2, z)); m.rotation.y = .5; add('metal', { object: m, scale, direction: [0, 1, 0], colour: ['#4cc4ff', '#ff7a1c', '#b98cff'][i] }); }); },
    all(S, B, add) { add('metal', { object: B[1], scale: .6, direction: [-1, .3, .2], colour: '#ff7a1c' }); },
  };

  async function build(S) {
    const set = EFFECTS_TEST.set, one = set.cases[EFFECTS_TEST.spot], base = one ? { blocks: [], ...(one.as ? { blocks: set.blocks, fx: set.fx } : {}), ...one } : set, light = q.get('light') in LIGHT ? q.get('light') : 'night', P = LOOK.P[LIGHT[light]], pre = { ...P, tod: TOD[light][0], weather: TOD[light][1], look: LIGHT[light] };
    S.lookAs = LIGHT[light]; LOOK.pick(S, 'effectsTest', { effectsTest: pre }); K.sky(S, P.sky); K.lights(S, { ...P.li, size: 200 }); S.exposure = P.exp; const g = K.ground(S, { col: '#5c5a57', rough: .9 }); await K.slice();
    if (base.hills) { g.visible = false; const n = 120, m = new T.Mesh(new T.PlaneGeometry(160, 160, n, n).rotateX(-PI / 2), g.material.clone()), A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) A.setY(i, hills(A.getX(i), A.getZ(i))); m.geometry.computeVertexNormals(); m.material.map = m.material.map.clone(); m.material.map.repeat.set(4, 4); m.receiveShadow = m.castShadow = true; S.add(m); }
    // Plain blocks, with their edges drawn: 1, 3, 6 m and so on, as listed in the case.
    const mat = K.std('#8a8884', .82), edge = new T.LineBasicMaterial({ color: '#3b3a38' }), B = (base.blocks || []).map(([w, h, d, x, z, y = 0]) => { const m = S.add(K.box(w, h, d, mat, x, y + h / 2, z)); m.userData.keep = true; m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), edge)); return m; });
    const made = S.effects = [], add = (name, o) => { const mine = q.get('all') === '1' || !made.length, loop = q.get('still') === '0' && name === 'shock' && o.age == null ? { every: 9 } : {}, e = EFFECTS[name](S, { ...loop, ...o, ...(mine && OPT.direction ? { to: null, normal: null } : {}), ...(mine ? OPT : {}) }); made.push(e); return e; }; S.scene.updateMatrixWorld(true);
    for (const [name, o] of base.fx ? base.fx(B) : []) { add(name, o); await K.slice(); } if (base.extra) EXTRA[base.extra](S, B, add, mat);
    S.cam = base.cam || set.cam; if (innerWidth < innerHeight * .8) S.cam = { ...S.cam, fov: Math.min(86, S.cam.fov * 1.5) };
    S.camPlanned = true; S.still = q.get('t') ? +q.get('t') : 6; S.stillFrom = Math.max(0, S.still - (q.get('steps') ? S.still : .2)); S.swing = 0; S.spin = 0; S.maxPolar = PI * .58; S.camFloor = .5; S.dist = [1.5, 700]; S.far = 9000;
  }
  window.EFFECTS_TEST = { SETS, DIRS, OPT, set: SETS.lightning, spot: '' };
  SC.effectsTest = { at: [40.7128, -74.006], r: 600, sky: 0, bare: true, away: true, build };
})();
