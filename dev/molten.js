// 616 | the test scene of core/molten.js, for dev/molten.html only: no event, not on the map, not in engine.js NEED.
// Each set (SETS) shows one thing the system has to do. What the page's address asks for (OPT) goes over the set's own.
(() => {
  'use strict';
  const { T } = K, PI = Math.PI, q = new URLSearchParams(location.search), OPT = {};
  for (const k of ['body', 'pose', 'light']) if (q.get(k)) OPT[k] = q.get(k);
  for (const k of ['height', 'intensity', 'seed', 'tris', 'pool', 'plate', 'open', 'melt', 'idle', 'lights']) if (q.get(k)) OPT[k] = +q.get(k);
  const fx = {}; for (const k of ['glow', 'cracks', 'flow', 'deform', 'fire', 'embers', 'smoke', 'heat', 'drip', 'light']) if (q.get('fx.' + k)) fx[k] = +q.get('fx.' + k);

  // A body of the scene's own, as an event file would write one: a hand out of the ground, every finger with two joints.
  const F = [[-.17, .5, .2], [-.06, .54, .23], [.055, .53, .215], [.16, .48, .17]], HAND = {
    sunk: true, groups: { fingers: /^f\d/, thumb: /^t/ },
    joints: { arm: { at: [0, -.05, 0] }, palm: { in: 'arm', at: [0, .3, 0] }, ...Object.fromEntries(F.flatMap(([x, y, l], i) => [['f' + i, { in: 'palm', at: [x, y - .25, 0] }], ['f' + i + 'b', { in: 'f' + i, at: [0, l, 0] }]])), t: { in: 'palm', at: [.17, .07, .03] }, tb: { in: 't', at: [.1, .13, .02] } },
    flesh: [{ on: 'arm', a: [0, -.05, 0], b: [0, .3, 0], r: [.17, .12] }, { on: 'palm', box: [0, .13, 0], r: [.14, .1, .04], round: .05 }, ...F.flatMap(([, , l], i) => [{ on: 'f' + i, a: [0, 0, 0], b: [0, l, 0], r: [.055, .046] }, { on: 'f' + i + 'b', a: [0, 0, 0], b: [0, l * .85, 0], r: [.046, .026] }]), { on: 't', a: [0, 0, 0], b: [.1, .13, .02], r: [.065, .05] }, { on: 'tb', a: [0, 0, 0], b: [.03, .14, .01], r: [.05, .028] },
      { on: 'arm', geo: new T.TorusKnotGeometry(.21, .028, 180, 14, 2, 5), at: [0, .2, 0], turn: [PI / 2, 0, 0] }],   // and a mesh of its own round the wrist
    hot: [{ on: 'palm', at: [0, .13, .07], r: .1, k: .75 }, { on: 'arm', at: [0, .02, 0], r: .13, k: .7 }, ...F.map((_, i) => ({ on: 'f' + i, at: [0, 0, 0], r: .045, k: .35 }))],
    fire: F.map(([, , l], i) => ({ on: 'f' + i + 'b', at: [0, l * .85, 0], k: .8 })), drips: [{ on: 'palm', at: [.05, .04, .06] }],
    poses: { open: { palm: [-.15, 0, 0], f0: [.1, 0, .22], f1: [.05, 0, .06], f2: [.05, 0, -.06], f3: [.1, 0, -.22], f0b: [.25, 0, 0], f1b: [.25, 0, 0], f2b: [.25, 0, 0], f3b: [.25, 0, 0] }, grasp: { palm: [.3, 0, 0], f0: [.75, 0, .14], f1: [.7, 0, .04], f2: [.72, 0, -.04], f3: [.8, 0, -.14], f0b: [1.1, 0, 0], f1b: [1.1, 0, 0], f2b: [1.1, 0, 0], f3b: [1.1, 0, 0], t: [.5, 0, .35], tb: [.6, 0, .5] } },
  };
  const wide = (h, x = .55, y = .42, z = 1.75) => ({ p: [x * h, y * h, z * h], t: [0, .5 * h, 0], fov: 42 });
  const SETS = {
    titan: { name: 'Titan', about: 'The two-legged body, 22 m, roaring.', list: [{ body: 'titan', height: 22, pose: 'roar', ry: .25 }], cam: { p: [13, 7, 40], t: [0, 11.5, 0], fov: 42 },
      spots: { front: { p: [0, 9, 44], t: [0, 11, 0], fov: 42 }, side: { p: [40, 10, 6], t: [0, 11, 0], fov: 42 }, back: { p: [-14, 16, -38], t: [0, 11, 0], fov: 42 }, face: { p: [5.5, 19.5, 11.5], t: [.8, 19.3, .5], fov: 40 }, chest: { p: [3.5, 13, 9], t: [.6, 14, 1], fov: 36 }, feet: { p: [9, 2.6, 13], t: [0, 2.2, 0], fov: 44 }, below: { p: [5, 1.7, 17], t: [0, 13, 0], fov: 62 }, far: { p: [50, 22, 120], t: [0, 14, 0], fov: 42 } } },
    beast: { name: 'Beast', about: 'The four-legged body, 9 m, stalking.', far: 11, list: [{ body: 'beast', height: 9, pose: 'stalk', ry: .7 }], cam: { p: [2, 4.4, 21], t: [0, 4, 0], fov: 42 },
      spots: { side: { p: [15, 4, -13], t: [0, 3.8, 0], fov: 42 }, back: { p: [-14, 9, -12], t: [0, 4, 0], fov: 42 }, face: { p: [9.5, 6, 11], t: [4.5, 5.8, 5], fov: 38 } } },
    serpent: { name: 'Serpent', about: 'The legless body, 30 m, rising from its pool.', list: [{ body: 'serpent', height: 30, pose: 'rise', ry: .5 }], cam: { p: [6, 9, 50], t: [2, 14, 0], fov: 42 },
      spots: { side: { p: [46, 14, -16], t: [2, 13, 0], fov: 42 }, face: { p: [16, 24, 24], t: [5, 25, 6], fov: 38 } } },
    hand: { name: 'Own body', about: 'A body written in the scene file (dev/molten.js): a hand, 14 m, with a mesh of its own carried round the wrist.', list: [{ body: HAND, height: 14, pose: 'open' }], cam: { p: [7, 8, 28], t: [0, 7, 0], fov: 42 },
      spots: { side: { p: [27, 9, 7], t: [0, 7, 0], fov: 42 }, back: { p: [-9, 10, -26], t: [0, 7, 0], fov: 42 }, wrist: { p: [5, 4, 11], t: [0, 3, 0], fov: 40 } } },
    model: { name: 'Existing model', about: 'MOLTEN.wrap on a figure of core/characters.js, enlarged four times: its own jointed meshes in this rock.', wrap: true, list: [], cam: { p: [6, 5, 19], t: [0, 5.2, 0], fov: 42 }, spots: { back: { p: [-7, 7, -17], t: [0, 5.2, 0], fov: 42 }, close: { p: [2.5, 8, 8], t: [0, 7.5, 0], fov: 40 } } },
    intensity: { name: 'Intensity', about: 'One body at intensity 0, 0.5, 1 and 1.8.', list: [0, .5, 1, 1.8].map((v, i) => ({ body: 'titan', height: 14, pose: 'stand', intensity: v, x: (i - 1.5) * 15, seed: 3, lights: 1 })), cam: { p: [0, 9, 56], t: [0, 7.5, 0], fov: 42 }, spots: {} },
    sizes: { name: 'Sizes and proportions', about: 'The same body at 3 m, 8 m and 26 m, and one with long arms, short thick legs and a small head.', list: [{ body: 'titan', height: 3, pose: 'stride', x: -15, z: 12, seed: 1, lights: 1 }, { body: 'titan', height: 8, pose: 'smash', x: -9, z: 2, ry: .4, seed: 2, lights: 1 }, { body: 'titan', height: 26, pose: 'stand', x: 5, z: -10, ry: -.1, seed: 4 }, { body: 'titan', height: 13, pose: 'stand', x: 24, z: 0, ry: -.35, seed: 5, lights: 1, proportions: { arms: 1.22, legs: { long: .8, thick: 1.2 }, head: .75, hands: 1.2 } }], cam: { p: [2, 9, 56], t: [3, 10, 0], fov: 46 }, spots: { small: { p: [-13, 2, 20], t: [-15, 1.6, 12], fov: 42 } } },
    poses: { name: 'Poses', about: 'Four of the titan\'s poses.', list: ['stand', 'roar', 'stride', 'smash'].map((pose, i) => ({ body: 'titan', height: 14, pose, x: (i - 1.5) * 19, ry: .3, seed: i, lights: 1 })), cam: { p: [0, 10, 66], t: [0, 7, 0], fov: 42 }, spots: {} },
  };
  const LIGHT = { night: 'night', dusk: 'dusk', day: 'midday', grey: 'overcast' }, TOD = { night: ['night', 'clear'], dusk: ['dusk', 'clear'], day: ['day', 'clear'], grey: ['day', 'overcast'] };

  async function build(S) {
    const set = MOLTEN_TEST.set, light = OPT.light in LIGHT ? OPT.light : 'night', P = LOOK.P[LIGHT[light]], pre = { ...P, tod: TOD[light][0], weather: TOD[light][1], look: LIGHT[light] };
    S.lookAs = LIGHT[light]; LOOK.pick(S, 'moltenTest', { moltenTest: pre }); K.sky(S, P.sky); K.lights(S, { ...P.li, size: 160 }); S.exposure = P.exp;
    K.ground(S, { col: '#3b3a3a', rough: .85 }); await K.slice();
    // Things of known size: people, cars, lamps, broken stone.
    const k = STK.kit(S, { seed: 9 }), rows = set.list.length > 1, far = rows ? 24 : set.far || Math.max(6, .62 * (set.list[0]?.height || 9)), R = K.rng(5);
    for (const [x, z, a, w] of [[-far, 4, .5, .8], [far * 1.05, 6, 2.2, .5], [far * .7, -far * .8, 1.2, .9], [-far * 1.3, -far * .5, 2.8, 0]]) k.car(x, z, a, { wreck: w });
    for (let i = 0; i < 6; i++) k.lamp((i % 2 ? 1 : -1) * far * 1.7, (i >> 1) * 22 - 26, i % 2 ? PI : 0, 7.5, undefined, light === 'day' || light === 'grey' ? 0 : 1);
    for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = far * (.75 + R() * .7); k.rubble(Math.cos(a) * r, Math.sin(a) * r, 1.2 + R() * 1.6, 16, ['#4a4744', '#3a3836', '#5a5550'], { dust: false }); }
    if (!q.get('nobody')) { k.person(-far * .8, far * 1.02, 2.6); k.person(-far * .72, far * 1.08, 2.8); k.person(far * .85, far * 1.05, -2.5); }
    k.finish(); await K.slice();
    const made = [];
    for (const c of set.list) { made.push(await MOLTEN.creatureA(S, { ...c, ...OPT, x: c.x, height: OPT.height || c.height, effects: { ...c.effects, ...fx } })); await K.slice(); }
    if (set.wrap) {
      const g = CH.figure(S, 'hulk', 0, 0, { pose: OPT.pose || 'stand' }), f = g.isObject3D ? g : g.group; f.scale.multiplyScalar(4); f.updateMatrixWorld(true);
      made.push(MOLTEN.wrap(S, f, { open: .08, plate: .12, ...OPT, height: undefined, effects: { fire: .8, ...fx } }));
    }
    S.molten = made; S.cam = (set.spots[MOLTEN_TEST.spot] || set.cam);
    if ((OPT.pose || OPT.height || OPT.body) && !MOLTEN_TEST.spot && !rows && made[0].mesh) { const b = made[0].mesh.geometry.boundingBox; S.cam = wide(Math.max(b.max.y * 1.12, (b.max.x - b.min.x) * .75)); }   // framed on what was asked for if (innerWidth < innerHeight * .8) S.cam = { ...S.cam, fov: S.cam.fov * 1.5 };
    S.camPlanned = true; S.still = q.get('t') ? +q.get('t') : 6; S.stillFrom = Math.max(0, S.still - .5); S.swing = 0; S.spin = 0; S.maxPolar = PI * .56; S.camFloor = .6; S.dist = [2, 260];
  }
  window.MOLTEN_TEST = { SETS, set: SETS.titan, spot: '' };
  SC.moltenTest = { at: [40.7128, -74.006], r: 600, sky: 0, bare: true, away: true, build };
})();
