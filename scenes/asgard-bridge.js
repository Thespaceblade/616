// 616 | The Rainbow Bridge, Thor (2011): Loki has opened the Bifrost on Jotunheim, and Thor breaks the bridge under it with his hammer while Loki runs
// at him with Odin's spear. The place, the light and the bridge's breaking are scenes/asgard.js and core/crystal.js; this file only says who stands
// where, how far the bridge is broken, and where it is seen from.
//
//   ASGARD_BRIDGE.set = { at, severity, spread, fall, moment, bifrost, glow }     before it is built. The break, as span().break() in core/crystal.js: metres
//                                       along the bridge, 0..1, metres, 0..1 (1: the far end goes down, and the Observatory with it), seconds since it
//                                       broke. bifrost 0..2: the beam. glow 0..3: the light in the bridge
//   ASGARD_BRIDGE.PEOPLE                { thor, loki }: { along, across, ry, y, figure: () => figure }. To use a better model, change its figure
//   ASGARD_BRIDGE.shot                  which of ASGARD_BRIDGE.SHOTS it opens on
//
// ---------- from the film
//   The two fight on the bridge while the Bifrost runs; Thor strikes the bridge again and again to stop it; Loki comes at him with the spear as it breaks; the
//   Observatory goes over the edge. Sources: the film's plot on Wikipedia, and BUF, who made the shattering bridge (buf.com/films/thor).
// ---------- judged
//   Where on the bridge they are, how far apart, both poses, and how far the crystal has gone at this instant. In the film the last blow throws both
//   of them; this is the moment before it lands, so both still stand on whole crystal.
// ---------- not as in the film
//   Thor and Loki wear what they wear in The Avengers, a year later. Neither is an actor's likeness. Odin, who catches them at the end, is not there yet.
(() => {
  'use strict';
  const T = THREE, D = ASGARD.DECK, Z = ASGARD.START, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), quiet = { up() {}, label() {}, labelObj() {} };
  // born: two numbers that settle what CH.figure leaves to chance, wherever the figure stands
  const make = (kind, born, o) => { const g = new T.Group(), f = CH.figure({ ...quiet, add: q => g.add(q), scene: g }, kind, born[0], born[1], { lod: 0, ...o }); f.position.set(0, f.position.y, 0); return f; };
  // Thor, low over the break, the hammer up behind his head for the last blow
  function thor() {
    const f = make('thor', [4, 7], { pose: 'crouch', face: 'shout' }), r = f.rig; r.trunk.rotation.set(.18, .12, 0); r.head.rotation.set(.16, .1, 0);
    r.arms[0].reach(-.3, .98, -.1, -1, .2, -.4); r.arms[1].reach(.36, .3, .36, 1, -.7, -.3); return f;
  }
  // Loki at a run, the spear in both hands and level
  function loki() {
    const f = make('loki', [4, 4], { pose: 'run', phase: .22, hands: 'grip', face: 'shout' }), r = f.rig, a = V(-.27, .2, -.04), b = V(.1, .33, .44), d = b.clone().sub(a).normalize(), k = r.body.scale, h = ASGARDIANS.gungnir(), G = new T.Group();
    r.arms[0].reach(...a.toArray(), -1, -.3, -.8); r.arms[1].reach(...b.toArray(), 1, -.8, -.2); for (const i of [0, 1]) { r.arms[i].wrist.axis = d.toArray(); r.arms[i].orient(); }
    G.position.copy(r.arms[0].hand.position); G.scale.set(1 / k.x, 1 / k.y, 1 / k.z); h.quaternion.setFromUnitVectors(V(0, 1, 0), d); h.translateY(.12); G.add(h); r.trunk.add(G); f.spear = G; return f;
  }
  const PEOPLE = { thor: { along: 1345.6, across: -.3, ry: .1, figure: thor }, loki: { along: 1341.7, across: -1.1, ry: .16, figure: loki } };
  // main: the wide view of scenes/asgard.js. fight: from the far side of the break, back along the bridge to the city
  const SHOTS = {
    main: ASGARD.SHOTS.main,
    fight: { name: 'Thor and Loki', p: [-2.6, D + 1.3, Z + 1349.9], t: [-.45, D + 1.4, Z + 1344.6], fov: 50, near: .1, orbit: [-.7, .7], tall: { p: [-2.1, D + 1.4, Z + 1351.4], t: [-.55, D + 1.5, Z + 1344.6], fov: 54 } },
  };
  const API = window.ASGARD_BRIDGE = { set: { at: 1350.8, severity: .55, spread: 15, fall: 0, moment: .32, bifrost: 1, glow: 1.25 }, PEOPLE, SHOTS, shot: 'main',
    layout() {
      const { bifrost, glow, ...broken } = API.set, slots = {}; for (const n in ASGARD.LAYOUT().slots) slots[n] = null;
      for (const n in PEOPLE) { const { figure, ...place } = PEOPLE[n]; slots[n] = { ...place, figure: null }; }
      return { broken, bridge: { glow }, bifrost: { strength: bifrost }, slots, after({ S, slots }) {   // here and not through the slots' own figure: the place warns of anyone near a break
        for (const n in PEOPLE) { const s = slots[n]; if (!s || !PEOPLE[n].figure) continue; const f = PEOPLE[n].figure(S); CH.fit(S, f, { view: { cam: SHOTS.fight, orbit: { dist: [.45, 1.3] } }, at: [s.x, s.y + 1.6, s.z] }); f.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); s.frame.add(f); s.filled = true; } } };
    } };
  const ALONG = { at: [0, 0], r: 2600, sky: 0, noClear: true, bare: true, away: true, beyond: true, via: 'bifrost' };
  SC.asgardBridge = { ...ALONG, build: S => ASGARD.build(S, { key: 'asgardBridge', year: 2011, layout: API.layout(), shots: SHOTS, shot: API.shot }), building: 'Building Asgard',
    points: () => { const c = { ...SHOTS.fight, ...(innerWidth < innerHeight * .8 ? SHOTS.fight.tall : {}) }; return [{ id: 'fight', name: c.name, p: c.p, t: c.t, fov: c.fov, glide: false, orbit: { az: SHOTS.fight.orbit, dist: [.45, 1.3], polar: [.6, 1.75] } }]; } };
})();
