// The test ground of core/ships-darkworld.js (dev/ships.html): each ship from four sides and close to. #ark-front, -right, -back, -left, -foot, -door, -shaft,
// -arms, -core, -below, -far (the light version) and -dark (the derelict, light off). A person of 1.8 m stands at the foot for scale.
(() => {
  'use strict';
  const T = THREE, D = 330, A = [0, 124, 0], spots = {
    'ark-front': [[0, 92, D], A, 48], 'ark-right': [[D, 92, 0], A, 48], 'ark-back': [[0, 92, -D], A, 48], 'ark-left': [[-D, 92, 0], A, 48], 'ark-half': [[-190, 40, 250], [0, 128, 0], 50],
    'ark-foot': [[9, 1.7, 30], [0, 13, 0], 62], 'ark-door': [[3, 1.7, 21], [0, 6, 6], 56], 'ark-shaft': [[34, 52, 52], [0, 62, 0], 56], 'ark-arms': [[-70, 196, 96], [-20, 218, 0], 56], 'ark-core': [[-9, 206, 62], [0, 219, 10], 46], 'ark-below': [[-26, 2, 60], [0, 150, 0], 74],
    'ark-far': [[-190, 40, 250], [0, 128, 0], 50, { detail: 0 }], 'ark-dark': [[-190, 40, 250], [0, 128, 0], 50, { lit: false }],
  };
  async function build(S) {
    S.year = 2013; LOOK.start(S, 'shipsTest', { size: 260, at: [0, 100, 0] }); const q = spots[location.hash.slice(1)] || spots['ark-half'], g = new T.Mesh(new T.CircleGeometry(1500, 64), K.mat({ color: '#6c6d68', roughness: .95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; S.add(g);
    const s = SHIPSDW.ark(S, q[3]); S.add(s); window.SHIP = s; s.traverse(o => { if (o.isMesh) (window.TRIS = window.TRIS || {})[o.name] = o.geometry.attributes.position.count / 3; }); const m = new T.Mesh(new T.CapsuleGeometry(.24, 1.3, 4, 10), K.mat({ color: '#c96f2c' })); m.position.set(3.6, .9, 14); m.castShadow = true; S.add(m);
    S.cam = { p: q[0], t: q[1], fov: q[2] }; S.camPlanned = true; S.swing = 0; S.still = 3; S.near = .2; S.far = 6000; S.camFloor = .4; S.maxPolar = 3; S.orbit = { dist: [.2, 3] };
  }
  SC.shipsTest = { at: [51.483, -.0055], when: { at: [51.483, -.0055], tz: 'Europe/London', date: '2013-11-14', hour: 12.5, weather: 'overcast' }, r: 1500, sky: 0, bare: true, away: true, build, spots: Object.keys(spots) };
})();
