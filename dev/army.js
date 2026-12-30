// The test ground of core/army.js, core/impacts.js and core/cast2008.js (dev/army.html): every vehicle whole and wrecked, every mark in
// the ground, everybody of The Incredible Hulk, side by side.
(() => {
  'use strict';
  const T = THREE, spots = { all: [[2, 14, 30], [2, 1, 0], 50], humvee: [[-9.5, 2.4, 7], [-13, 1.1, 0], 42], sonic: [[-3.6, 3, 7.4], [-7, 1.6, 0], 42], armoured: [[4, 3, 7.6], [.2, 1.2, 0], 42], wreck: [[4, 2.6, 7], [8, .8, 0], 42], over: [[11.5, 2.6, 7], [15, .8, 0], 42], cast: [[-3, 1.7, 17.6], [-3, 1.05, 12], 46], faces: [[-6.6, 1.65, 14.2], [-6.6, 1.5, 12], 40], hulk: [[-14.5, 1.8, 17], [-14.5, 1.4, 12], 44], marks: [[9, 5.5, 21], [9, 0, 12], 48], apache: [[2, 9, 6], [2, 9.5, -14], 50], guns: [[-3.35, 1.5, 13.1], [-3.4, 1.25, 12], 40] };
  async function build(S) {
    S.year = 2008; LOOK.start(S, 'armyTest', { size: 40, at: [0, 0, 6] });
    const I = IMPACTS.field({ seed: 3 }); I.crater({ x: 6, z: 12, r: 1.8, dir: [1, .3] }).gouge({ points: [[9.4, 15], [10, 12.5], [11.4, 10.4]], w: 1.1, depth: .35 }).ruts({ points: [[13, 16], [13.4, 12], [14.6, 8]] }).tear({ x: 8, z: 15.4, r: .8, stretch: 1.6 }).scorch({ x: 16, z: 12, r: 1.3 }).burst({ at: [6, 0, 12], dir: [.5, 1, .1], size: 2.4 });
    const W = 64, n = 420, g = new T.PlaneGeometry(W, W, n, n), p = g.attributes.position; g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) p.setY(i, I.lift(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const c = document.createElement('canvas'); c.width = c.height = 2048; const e = c.getContext('2d'); e.fillStyle = '#5a7035'; e.fillRect(0, 0, 2048, 2048); e.scale(32, 32); e.translate(32, 32); I.paint(e); const t = K.tex(c, true), m = new T.Mesh(g, K.mat({ map: t, roughness: 1 })); m.receiveShadow = true; S.add(m); I.finish(S, { ground: I.lift, own: S.own });
    const H = I.lift; ARMY.humvee(S, { x: -13, z: 0, ry: .5, ground: H, lift: .05, lights: true }); ARMY.sonic(S, { x: -7, z: 0, ry: .5, ground: H, aim: [-2, 1.8, 12] }); ARMY.armoured(S, { x: 0, z: 0, ry: .5, ground: H, turret: .3 });
    ARMY.humvee(S, { x: 8, z: 0, ry: .6, ground: H, burnt: .9, crumple: .5, glass: false, off: ['fl'], hits: [{ at: [.3, 1.6, .8], r: 1.4, push: [-.1, -.7, -.2] }], seed: 3 }); ARMY.humvee(S, { x: 15, z: 0, ry: .4, rz: 2.75, roll: 1.88, crumple: .25, hits: [{ at: [-1, 1, 0], r: 1.3, push: [.7, 0, 0] }], seed: 5, gun: false }); ARMY.wheel(S, { x: 10.6, y: .17, z: 2.4, rx: Math.PI / 2 });
    ARMY.apache(S, { x: 2, y: 8, z: -14, ry: .7, rx: .1, rz: .1 });
    CAST08.hulk(S, -14.5, 12, { pose: 'fight' }); CAST08.blonsky(S, -7.6, 12, {}); CAST08.ross(S, -6.6, 12, {}); CAST08.betty(S, -5.6, 12, {}); for (let i = 0; i < 5; i++) CAST08.soldier(S, -4.4 + i * .95, 12, { look: i, stance: ['aim', 'ready', 'low', 'aim', 'ready'][i], pose: i === 3 ? 'crouch' : 'stand', gun: i === 4 ? 'launcher' : 'rifle' }); CAST08.student(S, .8, 12, { look: 0 }); CAST08.student(S, 1.6, 12, { look: 1 });
    const q = spots[location.hash.slice(1)] || spots.all; S.cam = { p: q[0], t: q[1], fov: q[2] }; S.camPlanned = true; S.swing = 0; S.still = 3; S.near = .1; S.far = 4000; S.camFloor = .3; S.orbit = { dist: [.3, 3] };
  }
  SC.armyTest = { at: [43.66, -79.39], when: { at: [43.6615, -79.3956], tz: 'America/Toronto', date: '2010-09-15', hour: 16.4, weather: 'broken' }, r: 300, sky: 0, bare: true, away: true, build, spots: Object.keys(spots) };
})();
