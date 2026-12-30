// 616 | the test scene of core/destroyer.js, for dev/destroyer.html only: no event, not on the map, not in engine.js NEED.
// What the page's address may ask for is listed in dev/destroyer.html.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, q = new URLSearchParams(location.search), num = (k, d) => q.has(k) ? +q.get(k) : d, pose = q.get('pose') || 'stand', given = { ...(q.has('visor') ? { visor: num('visor') } : {}), ...(q.has('heat') ? { heat: num('heat') } : {}) };
  const LIGHT = { day: { hour: 11, weather: 'clear' }, golden: { hour: 18.4, weather: 'clear' }, grey: { hour: 13, weather: 'overcast' }, night: { hour: 23, weather: 'clear' } };
  const when = { at: 'nyc', date: '2026-06-05', ...(LIGHT[q.get('light')] || LIGHT.day), ...(q.get('light') === 'night' ? { light: { fill: 1.6 } } : {}) }, shown = [], cost = { build: 0 };
  // One row of figures for each sheet: [x, z, options, label]
  const SHEETS = {
    '': () => [[0, 0, { pose, phase: num('phase', .2), ry: num('az', 0) * PI / 180 }]],
    turn: () => ['front', 'right side', 'back', 'left side'].map((n, i) => [(i - 1.5) * 2.7, 0, { pose, ry: [0, PI / 2, PI, -PI / 2][i] }, n]),
    poses: () => [['stand', 0], ['walk', .2], ['walk', .85], ['fire', 0]].map(([p, phase], i) => [(i - 1.5) * 3, 0, { pose: p, phase, ry: .5 }, p]),
    visor: () => [[0, 0], [0, .5], [.5, .5], [1, .3], [1, 1]].map(([visor, heat], i) => [(i - 2) * 1.02, 0, { visor, heat }, `visor ${visor}, heat ${heat}`]),
    levels: () => [0, 1, 2].map((lod, i) => [(i - 1) * 2.9, 0, { lod, ry: .4 }, 'level ' + lod]),
    blast: () => [[0, 0, { pose: 'fire', ry: PI / 2 - .5 }]],
  };
  const VIEW = { body: [1.85, 4.2], head: [3.28, 1.35], chest: [2.7, 1.9], hands: [1.6, 1.3], feet: [.5, 1.5], face: [3.28, .85] };
  async function build(S) {
    S.when = when; LOOK.start(S, 'destroyerTest', { size: 60 });
    const floor = new T.Mesh(new T.CircleGeometry(90, 64).rotateX(-PI / 2), K.mat({ color: '#77746e', roughness: .92 })); floor.receiveShadow = true; S.add(floor); const line = new T.GridHelper(20, 20, '#5b5954', '#686560'); line.position.y = .002; S.add(line);
    const name = SHEETS[q.get('sheet')] ? q.get('sheet') : '', row = SHEETS[name](), t0 = performance.now(), lod = q.has('lod') ? num('lod') : null;
    for (const [x, z, o, label] of row) { shown.push(DESTROYER.figure(S, x, z, { ...(lod === null ? {} : { lod }), ...(name === 'visor' ? {} : given), ...o })); if (label) S.label(label, x, name === 'visor' ? 2.75 : .1, z + (name === 'visor' ? .6 : 1.3)); }
    cost.build = performance.now() - t0; if (q.get('man') === '1') CH.figure(S, 'civilian', name === 'turn' ? 0 : 1.6, .5, { outfit: 'casual', build: 'average', scale: 1 });   // 1.78 m or so, to measure by
    if (name === 'blast') { const to = [9.5, .25, -2.2]; S.fire = DESTROYER.blast(S, shown[0], { to }); }
    S.scene.updateMatrixWorld(true); const v = VIEW[q.get('view')] || (name === 'visor' ? VIEW.head : VIEW.body), wide = innerWidth / innerHeight, across = row.length > 1 ? (row[row.length - 1][0] - row[0][0]) + (name === 'visor' ? 1.1 : 3) : name === 'blast' ? 13 : 0, fov = 26, d = Math.max(v[1], across / wide) / 2 / Math.tan(fov * PI / 360), side = row.length > 1 ? 0 : num('side', name === 'blast' ? .25 : .3), cx = name === 'blast' ? 4 : 0;
    S.cam = { p: [cx + Math.sin(side) * d, v[0] + d * num('up', .04), Math.cos(side) * d], t: [cx, v[0], 0], fov }; S.camPlanned = true; S.swing = 0; S.near = .05; S.maxPolar = PI * .62; S.camFloor = .05; S.dist = [.3, 80]; S.orbit = { dist: [.1, 3] }; S.still = 2; S.stillFrom = 0;
    if (lod !== null || name === 'levels') S.onStill = () => shown.forEach((f, i) => CH.settle(f, name === 'levels' ? i : lod)); SC._h.batchScene(S);
  }
  const count = f => { let n = 0; f.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
  window.DESTROYER_TEST = { SHEETS: Object.keys(SHEETS), shown, stats: () => ({ tris: shown.map(count), lods: shown.map(f => f.rig.lod), build: Math.round(cost.build), tall: shown.map(f => +new T.Box3().setFromObject(f).max.y.toFixed(3)) }) };
  SC.destroyerTest = { at: [40.7128, -74.006], r: 100, sky: 0, bare: true, away: true, noClear: true, when, build };
})();
