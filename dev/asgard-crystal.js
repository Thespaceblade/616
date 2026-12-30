// 616 | the test scene of core/crystal.js, for dev/asgard.html#crystal only: simple shapes, one setting changed at a time, under an
// ordinary sky, so that the material is seen away from Asgard. No event, not on the map, not in engine.js NEED.
(() => {
  'use strict';
  const { T } = K, PI = Math.PI, q = new URLSearchParams(location.search);
  // each row: the setting, and what the five samples have
  const ROWS = [
    ['glow', [0, .5, 1, 1.7, 2.6], v => ({ glow: v })], ['clarity', [0, .25, .5, .75, 1], v => ({ clarity: v })], ['facet', [.12, .25, .5, 1, 2], v => ({ facet: v })], ['crack', [0, .25, .5, .75, 1], v => ({ crack: v })],
    ['grain', [1, 2, 4, 8, 16], v => ({ grain: v, facet: .22, flow: { dir: [0, 1, 0] } })],
    ['colour', ['ice', 'amber', 'emerald', 'violet', 'rose'], v => ({ ice: {}, amber: { color: '#ffd9a0', spectrum: ['#ff7a1f', '#ffb347', '#fff0b0', '#ff9a3c', '#ff5a2a', '#ffd070'] }, emerald: { color: '#a8f0c4', spectrum: ['#0fd07a', '#7dffb0', '#d8ffe0', '#1fb0a0', '#38e070', '#a0ff90'] }, violet: { color: '#d0b8ff', spectrum: ['#6a3cff', '#b070ff', '#ffc8ff', '#4a5cff', '#e060ff', '#8a50ff'] }, rose: { color: '#ffc4d0', spectrum: ['#ff3f6e', '#ff9ab0', '#fff0e8', '#ff6a50', '#d84090', '#ffb0a0'] } })[v]],
    ['flow', ['up', 'down', 'across', 'fast', 'surging'], v => ({ flow: { up: { dir: [0, 1, 0] }, down: { dir: [0, 1, 0], speed: -1.5 }, across: { dir: [1, 0, 0] }, fast: { dir: [0, 1, 0], speed: 9 }, surging: { dir: [0, 1, 0], pulse: 1, speed: 4 } }[v] })],
  ];
  const SHAPES = [() => new T.BoxGeometry(1.7, 1.7, 1.7).translate(0, .85, 0), () => new T.SphereGeometry(1, 48, 32).translate(0, 1, 0), () => new T.CylinderGeometry(.85, .85, 2, 6).toNonIndexed().translate(0, 1, 0), () => new T.TorusGeometry(.75, .3, 24, 64).translate(0, 1.05, 0), () => new T.OctahedronGeometry(1.1).translate(0, 1.1, 0)];
  const VIEWS = { '': { p: [4.6, 8.2, 16.5], t: [-.2, .3, -2.6], fov: 40 }, close: { p: [-1.6, 2.1, 9.4], t: [-1.5, 1, 4], fov: 44 }, slab: { p: [21, 5, 12.5], t: [14.6, .6, 1], fov: 44 }, cluster: { p: [-14.4, 3.4, 9.6], t: [-11.6, 1.7, 2.6], fov: 42 } };
  async function build(S) {
    const P = LOOK.P.dusk, light = q.get('light') === 'day' ? 'midday' : 'dusk'; S.lookAs = light; LOOK.pick(S, 'crystalTest', { crystalTest: { ...LOOK.P[light], tod: light === 'dusk' ? 'dusk' : 'day', weather: 'clear', look: light } });
    K.sky(S, (LOOK.P[light] || P).sky); K.lights(S, { ...LOOK.P[light].li, size: 90 }); S.exposure = LOOK.P[light].exp; K.ground(S, { col: '#1d1f23', rough: .55 });
    const mats = [], flat = (g, f) => { if (f) g.computeVertexNormals(); return g; };
    ROWS.forEach(([name, vals, f], r) => vals.forEach((v, i) => { const p = f(v), m = CRYSTAL.material({ facet: .5, depth: 1.1, glow: 1, flat: r % 5 !== 1 && r % 5 !== 3, ...p, flow: { dir: [0, 1, 0], speed: 1.5, scale: .4, spread: 2.4, pulse: .5, ...p.flow } }), o = new T.Mesh(flat(SHAPES[r % 5](), r % 5 === 2), m); o.position.set((i - 2) * 3, .02, 4 - r * 3); o.rotation.y = .5 + r * .2; o.castShadow = o.receiveShadow = true; S.add(o); mats.push(m); S.label(`${name}: ${v}`, o.position.x, 2.6, o.position.z); }));
    const cl = CRYSTAL.material({ facet: .5, depth: 1, flat: true, glow: 1.2, flow: { dir: [0, 1, 0], speed: 1.2, scale: .5, spread: 4 } }), c = new T.Mesh(CRYSTAL.cluster({ height: 4, n: 13, spread: .6 }), cl); c.position.set(-11.5, 0, 2.5); c.castShadow = c.receiveShadow = true; S.add(c); mats.push(cl); S.label('CRYSTAL.cluster', -11.5, 4.6, 2.5);
    CRYSTAL.drive(S, ...mats); S.still = q.get('t') ? +q.get('t') : 6; S.stillFrom = S.still;
    // a short span on two blocks, broken in the middle
    const b = CRYSTAL.span(S, { length: 18, width: 5, depth: 1.4, cell: 1.1, segment: 3, water: -1.4, material: { facet: .7, depth: 1.2, glow: 1.1, flow: { speed: 4, scale: .7, spread: 6 } } }); b.group.position.set(14.5, 1.7, -8); S.add(b.group); b.break({ at: 9.5, severity: .9, spread: 1.7, moment: .75, fall: .25, every: 5 }); S.crystalSpan = b; S.label('CRYSTAL.span, broken', 14.5, 3, 1.5);
    const st = K.std('#6d6a66', .9); for (const z of [-7.4, 9.4]) { const o = new T.Mesh(new T.BoxGeometry(5.6, 1.25, 1.6), st); o.position.set(14.5, .4, z); o.castShadow = o.receiveShadow = true; S.add(o); }
    const v = VIEWS[window.ASGARD_CRYSTAL.spot] || VIEWS['']; S.cam = innerWidth < innerHeight * .8 ? { ...v, fov: v.fov * 1.6 } : v; S.camPlanned = true; S.near = .1; S.swing = 0; S.spin = 0; S.maxPolar = PI * .55; S.camFloor = .4; S.orbit = { dist: [.3, 2], az: [-1.5, 1.5] };
  }
  window.ASGARD_CRYSTAL = { VIEWS, spot: '' }; SC.crystalTest = { at: [40.7128, -74.006], r: 600, sky: 0, bare: true, away: true, build };
})();
