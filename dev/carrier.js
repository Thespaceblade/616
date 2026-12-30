// 616 | the test scene of core/carrier.js, for dev/carrier.html only: no event, not on the map, not in engine.js NEED.
// Each set (SETS) shows one thing the kit has to do. What the page's address asks for (OPT) goes over the set's own. The
// people are plain grey mannequins, there to show where the anchors are and that feet land on something.
(() => {
  'use strict';
  const { T } = K, PI = Math.PI, q = new URLSearchParams(location.search), OPT = {}, num = k => q.get(k) == null ? undefined : +q.get(k);
  for (const k of ['damage', 'smoke', 'fire', 'debris', 'spin', 'sway', 'seed', 'cloud', 'height', 'banks', 'haze', 'pitch', 'roll', 'yaw']) if (num(k) != null) OPT[k] = num(k);
  const FOUR = ['foreStarboard', 'forePort', 'aftStarboard', 'aftPort'], TOD = { day: ['midday', 'day', 'clear'], golden: ['golden', 'golden', 'clear'], dusk: ['dusk', 'dusk', 'clear'], night: ['night', 'night', 'clear'] };
  const SETS = {
    whole: { name: 'Whole ship', about: 'The carrier, whole, over a sea of cloud with banks round it. The damage slider is for the aft port engine.', cam: { p: [215, 62, -318], t: [4, -6, 0], fov: 42 }, tall: { p: [430, 270, -400], t: [6, -34, 0], fov: 54 },
      spots: { below: { p: [230, -95, -210], t: [10, -6, 0], fov: 46 }, astern: { p: [-330, 70, 130], t: [0, -10, 0], fov: 42 }, above: { p: [40, 420, -70], t: [0, 0, 0], fov: 46 }, far: { p: [700, 170, -760], t: [0, -40, 0], fov: 42 } } },
    engine: { name: 'One engine', about: 'The aft port engine, from whole to wrecked.', engines: { aftPort: .8 }, people: ['aftPort.breach', 'aftPort.panel', 'aftPort.duct'], cam: { p: [-30, 31, -112], t: [-67, -2, -66], fov: 42 }, tall: { p: [-16, 52, -132], t: [-67, -3, -66], fov: 54 },
      spots: { inside: { p: [-58, 13, -52], t: [-67, -4, -70], fov: 50 }, armour: { p: [-51, 9, -99], t: [-62, 0, -88], fov: 42 }, below: { p: [-30, -34, -96], t: [-66, -8, -64], fov: 46 } } },
    damage: { name: 'Damage scale', about: 'The four engines at 0, 0.35, 0.65 and 1: fore starboard, fore port, aft starboard, aft port.', engines: [0, .35, .65, 1], smoke: .5, cam: { p: [30, 240, 175], t: [-2, 0, 8], fov: 42 }, tall: { p: [-130, 440, 0], t: [4, 0, 0], fov: 54 },
      spots: Object.fromEntries(FOUR.map((n, i) => { const [a, s] = CARRIER.PODS[i]; return [n, { p: [a + 20, 36, s * 104], t: [a, -2, s * 64], fov: 42 }]; })) },
    deck: { name: 'Deck', about: 'The flight deck with two fires set on it, and people for scale.', spotsOn: [{ at: [-58, 8], size: 4.5, smoke: 1, fire: .9, debris: .5, sparks: .7 }, { at: [30, -14], size: 2.6, smoke: .7, fire: .8 }], scars: [[-58, 8, 20], [30, -14, 12]], people: ['bow', 'runway', 'shield', 'portEdge', 'starboardEdge', 'towerFoot', 'towerTop', 'stern'], cam: { p: [30, 7.5, -8], t: [-6, 5, 12], fov: 50 }, tall: { p: [44, 12, -12], t: [-6, 7, 14], fov: 62 },
      spots: { tower: { p: [32, 9, -2], t: [4, 7, 26], fov: 50 }, fire: { p: [-18, 9, -14], t: [-58, 6, 9], fov: 46 }, edge: { p: [6, -.5, -51], t: [-8, -2.4, -33], fov: 40 } } },
    anchors: { name: 'Anchors', about: 'Every anchor with a mannequin on it; the arrow is the way it faces.', engines: { aftPort: .7, foreStarboard: .4 }, smoke: .35, fire: .5, people: 'all', marks: true, cam: { p: [36, 84, -176], t: [-24, -8, -26], fov: 42 }, tall: { p: [60, 160, -250], t: [-14, -8, -14], fov: 56 },
      spots: { engine: { p: [-84, 16, -47], t: [-67, -1, -68], fov: 54 }, duct: { p: [-62, 4.5, -57], t: [-69, -2, -48], fov: 50 }, whole: { p: [86, 24, 44], t: [60, -2, 66], fov: 54 }, tower: { p: [34, 14, -6], t: [6, 9, 26], fov: 50 }, bow: { p: [152, 5, -9], t: [139, 1.2, 0], fov: 44 }, gallery: { p: [6, -.5, -51], t: [-14, -2.4, -33], fov: 40 } } },
  };

  // A plain figure of grey shapes, 1.8 m, feet at the origin, facing +z. at: a hand's place, in its frame.
  const skin = K.shared(K.std('#8b9096', .7)), dark = K.shared(K.std('#5d6268', .75)), geo = {}, unit = (k, f) => geo[k] ??= K.shared(f());
  function mannequin(reach) {
    const g = new T.Group(); g.name = 'Mannequin'; const put = (k, f, m, x, y, z, rx = 0, rz = 0) => { const o = new T.Mesh(unit(k, f), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, cap = (r, l) => () => new T.CapsuleGeometry(r, l, 4, 10);
    put('head', () => new T.SphereGeometry(.115, 16, 12), skin, 0, 1.68, 0).scale.set(.9, 1.12, 1); put('neck', cap(.05, .08), skin, 0, 1.52, 0); put('chest', cap(.155, .26), skin, 0, 1.24, 0).scale.set(1.15, 1, .72); put('hips', cap(.14, .08), dark, 0, .95, 0).scale.set(1.12, 1, .75);
    for (const s of [-1, 1]) { put('leg', cap(.072, .74), dark, s * .1, .47, 0); put('foot', () => new T.BoxGeometry(.095, .07, .27), dark, s * .1, .035, .045); }
    for (const s of [-1, 1]) { const a = new T.Vector3(s * .235, 1.41, 0), b = reach && s < 0 ? reach.clone() : new T.Vector3(s * .3, .84, .06), d = b.clone().sub(a), l = Math.min(.66, d.length()); d.normalize(); const o = put('arm', cap(.045, .57), skin, 0, 0, 0); o.position.copy(a).addScaledVector(d, l / 2); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); }
    // one mesh for each of the two greys
    const L = new Map(); for (const o of g.children) { o.updateMatrix(); const b = L.get(o.material) || L.set(o.material, { p: [], n: [] }).get(o.material), q = o.geometry.toNonIndexed().applyMatrix4(o.matrix); b.p.push(...q.attributes.position.array); b.n.push(...q.attributes.normal.array); }
    g.clear(); for (const [m, b] of L) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); const o = new T.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); } return g;
  }
  const arrow = K.shared(new T.MeshBasicMaterial({ color: '#ffb02e' })), marker = () => { const g = new T.Group(), a = new T.Mesh(unit('cone', () => new T.ConeGeometry(.16, .6, 4)), arrow), p = new T.Mesh(unit('pole', () => new T.CylinderGeometry(.03, .03, 1.6, 6)), arrow); a.rotation.x = PI / 2; a.position.set(0, 2.25, .5); p.position.y = 2.9; g.add(a, p); return g; };

  async function build(S) {
    const set = CARRIER_TEST.set, light = TOD[q.get('light')] ? q.get('light') : 'day', [name, tod, weather] = TOD[light], P = LOOK.P[name], tall = innerWidth < innerHeight * .8;
    S.lookAs = name; LOOK.pick(S, 'carrierTest', { carrierTest: { ...P, tod, weather, look: name } }); K.sky(S, { ...P.sky, near: 1800, far: 15000 }); K.lights(S, { ...P.li, dir: [.42, .62, -.5], size: 190 }); S.exposure = P.exp; await K.slice();
    const c = S.carrier = await CARRIER.makeA(S, { engines: set.engines, spots: set.spotsOn || [], scars: set.scars || [], smoke: OPT.smoke ?? set.smoke ?? 1, fire: OPT.fire ?? set.fire ?? 1, debris: OPT.debris ?? 1, spin: OPT.spin ?? 1, sway: OPT.sway ?? .5, seed: OPT.seed ?? 1, lost: (q.get('lost') || '').split(',').filter(Boolean),
      clouds: OPT.cloud === 0 ? false : { density: OPT.cloud ?? .72, height: OPT.height ?? 420, banks: OPT.banks ?? .5, haze: OPT.haze ?? (set.people ? .12 : .35) } });
    if (OPT.damage != null) c.set({ engines: { aftPort: OPT.damage } }); c.group.rotation.set((OPT.roll || 0) * PI / 180, (OPT.yaw || 0) * PI / 180, (OPT.pitch || 0) * PI / 180); c.group.updateMatrixWorld(true);
    const who = set.people === 'all' ? c.anchors() : set.people || []; if (!q.get('nobody')) for (const n of who) { const a = c.anchor(n); c.attach(n, mannequin(a.userData.reach)); if (set.marks && q.get('marks') !== '0') { c.attach(n, marker()); S.labelObj(n, a, 3.9); } }
    S.cam = CARRIER_TEST.spot in set.spots ? { ...set.spots[CARRIER_TEST.spot], ...(tall ? { fov: set.spots[CARRIER_TEST.spot].fov * 1.35 } : {}) } : tall ? set.tall : set.cam; S.near = .5; S.far = 20000;
    S.camPlanned = true; S.still = q.get('t') ? +q.get('t') : 6; S.stillFrom = Math.max(0, S.still - .5); S.swing = 0; S.spin = 0; S.maxPolar = PI * .72; S.camFloor = -300; S.dist = [2, 1500];
  }
  window.CARRIER_TEST = { SETS, set: SETS.whole, spot: '', mannequin };
  SC.carrierTest = { at: [40.7128, -74.006], r: 600, sky: 0, bare: true, away: true, build };
})();
