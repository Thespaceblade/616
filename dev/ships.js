// The test ground of core/ships-darkworld.js (dev/ships.html): each ship from four sides and close to. #ark-front, -right, -back, -left, -foot, -door, -shaft,
// -arms, -core, -below, -far (the light version) and -dark (the derelict, light off).
// #harrow-front, -right, -back, -left, -half, -above, -under, -core, -broken, -far, -sky (seven of them in one call) and -upright (two, as beside the great ship). #skiff-front, -right, -back, -left, -half, -aboard, -stern, -bow, -guns, -far and -flight (four in one call).
// A person of 1.8 m stands at the foot for scale.
(() => {
  'use strict';
  const T = THREE, H = [0, 60, 0], UP = [Math.PI / 2, Math.PI, 0, 'YXZ'], D = 330, A = [0, 124, 0], spots = {
    'ark-front': [[0, 92, D], A, 48], 'ark-right': [[D, 92, 0], A, 48], 'ark-back': [[0, 92, -D], A, 48], 'ark-left': [[-D, 92, 0], A, 48], 'ark-half': [[-190, 40, 250], [0, 128, 0], 50],
    'ark-foot': [[9, 1.7, 30], [0, 13, 0], 62], 'ark-door': [[3, 1.7, 21], [0, 6, 6], 56], 'ark-shaft': [[34, 52, 52], [0, 62, 0], 56], 'ark-arms': [[-70, 196, 96], [-20, 218, 0], 56], 'ark-core': [[-9, 206, 62], [0, 219, 10], 46], 'ark-below': [[-26, 2, 60], [0, 150, 0], 74],
    'ark-far': [[-190, 40, 250], [0, 128, 0], 50, { detail: 0 }], 'ark-dark': [[-190, 40, 250], [0, 128, 0], 50, { lit: false }],
    'harrow-front': [[0, 60, 95], H, 26], 'harrow-right': [[100, 60, 0], H, 46], 'harrow-back': [[0, 60, -95], H, 26], 'harrow-left': [[-100, 60, 0], H, 46], 'harrow-half': [[-62, 74, 66], H, 40], 'harrow-above': [[30, 145, 20], H, 46], 'harrow-under': [[-24, 24, 52], [0, 58, 2], 60], 'harrow-core': [[-17, 52, 1], [0, 58, -9], 50],
    'harrow-broken': [[-62, 74, 66], H, 40, { broken: true }], 'harrow-far': [[-62, 74, 66], H, 40, { detail: 0 }], 'harrow-sky': [[-90, 20, 190], [0, 95, 0], 50, { detail: 0 }], 'harrow-upright': [[0, 50, 125], [0, 52, 0], 44],
    'skiff-front': [[0, 2.4, 16], [0, 1.9, 0], 30], 'skiff-right': [[17, 2.4, 0], [0, 1.9, 0], 42], 'skiff-back': [[0, 2.4, -16], [0, 1.9, 0], 30], 'skiff-left': [[-17, 2.4, 0], [0, 1.9, 0], 42], 'skiff-half': [[-9, 4.6, 9], [0, 1.4, 0], 44], 'skiff-aboard': [[.45, 2.35, 3.2], [-.1, 1.1, -2.6], 62], 'skiff-stern': [[5.4, 2.6, -8], [.4, 1.3, -2.6], 44], 'skiff-bow': [[-3.6, 2.2, 7], [0, 1.9, 2.6], 50],
    'skiff-guns': [[-9, 4.6, 9], [0, 1.4, 0], 44, { guns: true }], 'skiff-far': [[-9, 4.6, 9], [0, 1.4, 0], 44, { detail: 0 }], 'skiff-flight': [[-14, 5, 30], [0, 9, 0], 48, { guns: true }],
  };
  async function build(S) {
    S.year = 2013; LOOK.start(S, 'shipsTest', { size: 260, at: [0, 100, 0] }); const q = spots[location.hash.slice(1)] || spots['ark-half'], g = new T.Mesh(new T.CircleGeometry(1500, 64), K.mat({ color: '#6c6d68', roughness: .95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; S.add(g);
    const id = location.hash.slice(1), kind = id.split('-')[0]; let s;
    if (id === 'harrow-sky') s = SHIPSDW.harrows(S, [0, 1, 2, 3, 4, 5, 6].map(i => ({ at: [(i - 3) * 34, 80 + 13 * (i * 3 % 5), -30 * (i * 2 % 7)], turn: [.05 * i, -.5 + .12 * i, .3 * Math.sin(i * 2)] })), q[3]);
    else if (id === 'skiff-flight') s = SHIPSDW.skiffs(S, [[-9, 7, 6, .5], [7, 10, -4, .2], [-3, 13, -16, .35], [15, 7.5, -20, -.2]].map(([x, y, z, a], i) => ({ at: [x, y, z], turn: [-.06 * i, a, .16 * (i % 2 ? 1 : -1)] })), q[3]);
    else if (id === 'harrow-upright') { s = new T.Group(); for (const [x, a] of [[-19, 0], [19, 1.25]]) { const h = SHIPSDW.harrow(S); h.rotation.set(...UP); h.rotation.y += a; h.position.set(x, 52, 0); s.add(h); } }
    else { s = SHIPSDW[kind in SHIPSDW ? kind : 'ark'](S, q[3]); if (kind === 'harrow') s.position.set(...H); }
    S.add(s); window.SHIP = s; s.traverse(o => { if (o.isMesh) (window.TRIS = window.TRIS || {})[o.name] = o.geometry.attributes.position.count / 3; }); const m = new T.Mesh(new T.CapsuleGeometry(.24, 1.3, 4, 10), K.mat({ color: '#c96f2c' })); m.position.set(3.6, .9, 14); m.castShadow = true;
    if (kind === 'skiff' && s.slots) for (const n of ['steer', 'left', 'right']) { const p = m.clone(); p.position.copy(s.slots[n].position); p.position.y += .9; S.add(p); } else if (kind !== 'skiff') S.add(m);
    S.cam = { p: q[0], t: q[1], fov: q[2] }; S.camPlanned = true; S.swing = 0; S.still = 3; S.near = .2; S.far = 6000; S.camFloor = .4; S.maxPolar = 3; S.orbit = { dist: [.2, 3] };
  }
  SC.shipsTest = { at: [51.483, -.0055], when: { at: [51.483, -.0055], tz: 'Europe/London', date: '2013-11-14', hour: 12.5, weather: 'overcast' }, r: 1500, sky: 0, bare: true, away: true, build, spots: Object.keys(spots) };
})();
