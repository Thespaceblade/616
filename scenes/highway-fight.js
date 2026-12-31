// 616 | The highway confrontation, Captain America: The Winter Soldier (2014): under the Southwest Freeway the Winter Soldier drives his steel fist into
// Steve's shield; Natasha is behind a car with a shot shoulder, Sam covers them from the bridge. The place and the pile-up are scenes/highway.js.
//
//   SC.highwayFight           .points: 'duel', close to the two of them, and 'deck', with Sam at the wall of the bridge
//   HIGHWAY.slots             who stands where, which model, which pose. To use a better model, change `figure`
//
// From the film: the freeway bridge over a street with abandoned cars, their doors open, a burning car, the masked man with long hair and a steel arm,
// Steve in a dark jacket with the shield. Judged: the exact spot of the duel under the bridge, the poses, the clothes of Natasha and Sam (see
// core/cast-wintersoldier.js) and the number and kind of the cars. The film was shot in Cleveland; this is the place in Washington it stands for.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), E = PI / 2, DUEL = [1.3, 25.2];
  // a hand to a point of the world; hint: which way the elbow goes, in the trunk's frame
  const to = (f, i, p, hint) => { f.updateWorldMatrix(true, true); const q = f.rig.trunk.worldToLocal(V(...p)); f.rig.arms[i].reach(q.x, q.y, q.z, ...hint); };
  // Both feet where they belong. hip: height of the hip joints over the ground y; a leg: [forward, splay, pitch of the sole (+ = up on the toes)]
  // or, for a knee on the ground, [angle of the thigh, splay, pitch, 'knee'], which then sets the height of the hips.
  function stand(f, y, hip, L) {
    const r = f.rig, at = o => o.getWorldPosition(V()), low = q => new T.Box3().setFromObject(q, true).min.y; f.updateWorldMatrix(true, true);
    const A = at(r.legs[0]).distanceTo(at(r.knees[0])), B = at(r.knees[0]).distanceTo(at(r.feet[0])), kneel = L.find(l => l[3]); if (kneel) hip = A * Math.cos(kneel[0]) + .062;
    f.position.y += y + hip - at(r.legs[0]).y;
    L.forEach(([z, splay, pitch, knee], i) => { let up = .09; for (let n = 0; n < 4; n++) {
      if (knee) { r.legs[i].rotation.set(z, 0, splay); r.knees[i].rotation.x = PI / 2 - z - .04; r.feet[i].rotation.x = pitch; break; }
      const h = (hip - up) / Math.cos(splay), d = Math.min(Math.hypot(z, h), (A + B) * .999), k = PI - Math.acos((A * A + B * B - d * d) / (2 * A * B)), l = -Math.atan2(z, h) - Math.acos((A * A + d * d - B * B) / (2 * A * d));
      r.legs[i].rotation.set(l, 0, splay); r.knees[i].rotation.x = k; r.feet[i].rotation.x = pitch - l - k; f.updateWorldMatrix(true, true); up -= low(r.feet[i]) - y; } });
    f.updateWorldMatrix(true, true);
  }
  // the middle of a shield's face, in the world
  const boss = f => (f.updateWorldMatrix(true, true), f.shield.localToWorld(V(0, 0, .083)).toArray());

  const slots = {
    // braced behind the shield, weight on the back leg
    steve: { at: [DUEL[0] - .56, 0, DUEL[1]], ry: E, figure: (S, x, z, o) => WINTER.steve(S, x, z, { suit: 'street', face: 'determined', ...o }), pose(f) {
      const r = f.rig; r.trunk.rotation.set(.2, -.42, 0); r.head.rotation.set(-.06, .4, 0); stand(f, 0, .8, [[-.5, -.1, .55], [.3, .1, 0]]); r.trunk.add(f.shield); f.shield.position.set(.1, .44, .43); f.shield.rotation.set(-.16, .4, 0); r.arms[1].reach(.1, .42, .37, 1, -.7, -.3); r.arms[0].reach(-.3, .2, .16, -1, -.5, -.8); } },
    // the steel fist against it, all his weight behind the blow
    winterSoldier: { at: [DUEL[0] + .62, 0, DUEL[1] - .04], ry: -E, figure: (S, x, z, o) => WINTER.bucky(S, x, z, { mask: true, ...o }), pose(f, who) {
      const r = f.rig; r.trunk.rotation.set(.3, -.62, .04); r.head.rotation.set(-.12, .55, 0); stand(f, 0, .78, [[-.52, -.1, .6], [.34, .1, 0]]); r.arms[0].reach(-.3, .3, .1, -1, -.3, -1); f.updateWorldMatrix(true, true); to(f, 1, boss(who.steve), [1, .25, -.4]); } },
    // down behind the front wheel of a car, her right hand on her left shoulder
    natasha: { at: [7.7, 0, 26.7], ry: -.5, figure: (S, x, z, o) => WINTER.natasha(S, x, z, { face: 'stern', coat: { len: -.03 }, ...o }), pose(f) { const r = f.rig; r.trunk.rotation.set(.34, .1, .06); r.head.rotation.set(-.2, -.7, 0); stand(f, 0, 0, [[.36, -.12, 0], [-.1, .14, .5, 'knee']]); r.arms[0].wrist.hint = [.15, -.2, -1]; r.arms[0].reach(.125, .47, .13, -1, -.8, .3); r.arms[1].reach(.22, -.02, .2, 1, -.4, -.6); } },
    // at the wall of the bridge, the rifle he took from one of them on the street below
    sam: { at: [-5.6, HIGHWAY.DECK, 13.35], ry: .5, figure: (S, x, z, o) => WINTER.sam(S, x, z, { hands: 'grip', face: 'stern', ...o }), pose(f) { const r = f.rig; r.trunk.rotation.set(.3, 0, 0); stand(f, HIGHWAY.DECK, .86, [[-.24, -.1, .1], [.2, .1, 0]]); WINTER.aim(f, 'aim', .42); r.head.rotation.set(.1, -.02, .1); } },
  };

  // The street below: cars left where they stood, one burning.
  function street(S) {
    const W = WRECKAGE.of(S, { seed: 71, ground: (x, z) => HIGHWAY.ground(x, z, 0) }), c = (type, x, z, ry, o) => W.car(type, { x, z, ry, y: 0, ...o });
    c('sedan', 8.1, 24.7, E + .12, { col: '#2b3038', wreck: .3, doors: 'FL', holes: [16, 'left'], flat: 'FL' }); c('minivan', -6.4, 22.6, .5, { col: '#8d9499', wreck: .15, doors: 'FL FR' }); c('sedan', -2.6, 9.5, .16, { col: '#1b1e23', doors: 'FL FR RL' });
    c('suv', -9.8, 29.4, E - .3, { col: '#3f4a3e', wreck: .7, burnt: .75, flat: 'FL FR RR' }); c('compact', 3.4, 3.6, PI - .2, { col: '#c4c7c9', doors: 'FL' }); c('sedan', 4.8, 14.2, PI + .32, { col: '#d9dadb', wreck: .1, doors: 'FL RL' });
    W.scorch({ x: -9.6, z: 29, r: 3.4 }); W.fire({ at: [-9.9, .8, 29.2], size: 1.25 }); W.smoke({ at: [-9.9, 1, 29.2], to: [-9, 24, -5], size: 1.6, top: 9, n: 46, hot: .05 });
    W.debris({ x: 6, z: 25.6, r: 4, n: 420, kind: 'glass', dir: [3, 0] }); W.debris({ x: -5, z: 27, r: 7, n: 110 }); W.debris({ x: 4.6, z: 26.8, r: 2.6, n: 70, kind: 'casing' }); W.debris({ x: -5, z: 20, r: 5, n: 60, kind: 'stone' }); W.skid([[14, 24.4], [11, 24.8], [9.6, 25.4]]);
    return W;
  }
  const CAMS = { main: { p: [11.6, 2.7, 33], t: [-2.6, 3.7, 15], fov: 55 }, mainTall: { p: [4.6, 2.3, 38.4], t: [4.2, 3.9, 22], fov: 71 }, duel: { p: [2.7, 1.45, 28.7], t: [1.15, 1.12, 25], fov: 40 }, duelTall: { p: [2.3, 1.5, 30.6], t: [1.3, 1.15, 25], fov: 50 }, deck: { p: [-2.1, 9.25, 14.9], t: [-5.6, 8.75, 13], fov: 48 }, deckTall: { p: [-1.7, 9.35, 15], t: [-5.6, 8.7, 13.5], fov: 58 } };
  const pick = n => (innerWidth < innerHeight * .8 && CAMS[n + 'Tall']) || CAMS[n], points = () => [{ id: '', name: 'Under the freeway', ...pick('main') }, { id: 'duel', name: 'Steel against the shield', ...pick('duel'), orbit: { az: [-.7, .6], dist: [.6, 1.5], polar: [1.1, 1.56] }, camFloor: .5 }, { id: 'deck', name: 'On the bridge', ...pick('deck'), orbit: { az: [-.3, .35], dist: [.6, 1.1], polar: [1.1, 1.5] }, camFloor: HIGHWAY.DECK + .8 }];
  async function build(S) {
    S.key = 'highwayFight'; S.year = 2014; S.anchors = S.anchors || {}; S.when = { at: 'dc', date: '2014-07-08', hour: 15.2, weather: 'broken', see: [900, 8200] };
    LOOK.start(S, 'highwayFight', { size: 120 }); const P = await HIGHWAY.build(S); await K.slice(); HIGHWAY.pileup(S, P); street(S).finish(); await K.slice();
    const who = {}; for (const [k, s] of Object.entries(slots)) { const f = who[k] = s.figure(S, s.at[0], s.at[2], { ry: s.ry, y: s.at[1] }); s.pose(f, who); }
    S.people = who;
    // laid as finely as the view that comes closest to each needs
    for (const [k, v] of [['steve', 'duel'], ['winterSoldier', 'duel'], ['natasha', 'main'], ['sam', 'deck']]) CH.fit(S, who[k], { lod: 0, view: { cam: pick(v) } });
    const hit = V(...boss(who.steve)); const W = WRECKAGE.of(S, { seed: 5, ground: () => 0 }); W.sparks({ at: hit.toArray(), to: [.1, .5, .8], n: 26, reach: .55 }); W.finish();
    const c = pick('main'); S.cam = { ...c }; S.camPlanned = true; S.near = .1; S.far = 9000; S.still = 1; S.swing = 0; S.spin = 0; S.maxPolar = 1.62; S.camFloor = .7; S.shadowSpan = 46; S.orbit = { az: [-.4, .3], dist: [.55, 1.2], polar: [1.2, 1.62] };
  }
  HIGHWAY.slots = slots; SC.highwayFight = { ...SC.highway, build, points, spots: points, building: 'Building the Southwest Freeway' };
})();
