// 616 | Attack on Asgard (Thor: The Dark World, 2013): the Dark Elves' ships come in over the bridge, low through the city, and one goes into the
// palace. By day. The ground, sky and city are scenes/asgard.js; this film's city, the guns, damage, smoke and the places for ships are scenes/asgard-war.js.
// This file only says what stands, burns and is broken where, and where it is seen from. On the site as `asgardAttack`, with three views; dev/asgard-attack.html
// has the other cameras and the settings.
//
//   ASGARD_ATTACK.set = { damage, smoke, fire, guns, shield }     before it is built: damage 0..1 over every severity, smoke 0..2, fire 0..2, guns 0..1 (the share
//                                       of them that stand), shield 0..1 (the golden dome, unverified, off)
//   ASGARD_ATTACK.options()             the settings it gives ASGARD_WAR.layout; ASGARD_ATTACK.change = o => o   changes them last (slots filled, a test)
//   ASGARD_ATTACK.shot                  which of ASGARD_ATTACK.SHOTS it opens on
//
// ---------- seen in the film's stills, or said by its makers (fxguide, 18 November 2013)
//   Daylight, thin cloud, pink and blue star clouds. The Ark, "a vertical battleship", before the Observatory, slim upright ships beside it (still HAS0580); Heimdall
//   stands with his back to us and faces it. Harrows leave it and fly low through the city toward the palace and the Throne Room; they "knock out artillery
//   installations". The army has "Gatling-like guns and skiffs". One Harrow goes through the palace into the Throne Room.
//   The view up the bridge between two blades is still ASG0004, which shows the city before the attack; smoke and damage in it are this file's.
// ---------- judged here
//   The height of the breach and which side of the door it is on; which guns are hit; the two broken towers, the hole in the terrace wall and the burnt quays; where the
//   ships' paths run and how large they are (Harrow 70 m long, skiff 10 m, the Ark 260 m high as at Greenwich); where Heimdall and the guards stand;
//   the shape of the guns ("Gatling-like" is all that is said: a ring of barrels, dressed as the city is).
// ---------- who and what stands in the places
//   ark, harrow-1 .. harrow-5, harrow-upright-1, -2, harrow-palace (crashed), skiff-1 .. skiff-4     core/ships-darkworld.js
//   heimdall, guard-post-left, -right, guard-<gun> and a guard at the helm of each skiff              core/cast-asgard.js
//   A page without those files has the places empty.
//   Left out, because no source says where they stand: Frigga, Jane, Thor, Odin, Loki, Malekith, Algrim. The Throne Room itself is not built.
(() => {
  'use strict';
  const { polar } = ASGARD_WAR, { PI } = Math, D = ASGARD.DECK, at = (a, r) => { const [x, z] = polar(a, r); return { x, z, ry: a }; };
  const GUNS = [
    { id: 'gun-mole-left', x: -106, z: 126, ry: -.12, tower: 11, scale: 1.5, aim: [.25, .34] }, { id: 'gun-mole-right', x: 106, z: 126, ry: .12, tower: 11, scale: 1.5, aim: [-.2, .3] },
    { id: 'gun-gate-left', x: -43, z: -24, ry: -.2, aim: [.1, .42] }, { id: 'gun-gate-right', x: 43, z: -24, ry: .2, aim: [-.3, .5] },
    { id: 'gun-terrace-left', ...at(-.33, 546), scale: 1.2, aim: [.3, .36] }, { id: 'gun-terrace-right', ...at(.31, 546), scale: 1.2, aim: [-.25, .3] },
    { id: 'gun-upper-left', ...at(-.50, 421), tower: 12, scale: 1.2, aim: [.5, .4] }, { id: 'gun-upper-right', ...at(.40, 421), tower: 12, scale: 1.2, aim: [-.4, .5] },
    { id: 'gun-palace-left', ...at(-.74, 312), tower: 34, scale: 1.4, aim: [.5, .24] }, { id: 'gun-palace-right', ...at(.74, 312), tower: 34, scale: 1.4, aim: [-.6, .3] },
  ];
  const DAMAGE = [
    { target: 'palace', x: -46, up: 86, radius: 40, severity: .92, seed: 5 },
    { target: 'gun:gun-mole-right', severity: .9, smoke: .4 }, { target: 'gun:gun-terrace-left', severity: .66 },
    { kind: 'break', near: polar(.44, 490), severity: .62, smoke: .5, seed: 4 }, { kind: 'break', near: polar(-.56, 450), severity: .42, seed: 9 },
    { kind: 'breach', at: [polar(.165, 564)[0], 17, polar(.165, 564)[1]], facing: .165, radius: 13, severity: .8, smoke: .15, seed: 6 },
    { kind: 'scorch', at: polar(-.30, 612), radius: 26, severity: .8, smoke: .7 }, { kind: 'scorch', at: polar(.36, 606), radius: 22, severity: .6, smoke: .2 }, { kind: 'scorch', at: [15, -46], radius: 25, severity: .85, fire: .35, smoke: .3 },
  ];
  const HARROW = { size: [13, 15, 70], what: 'Harrow' }, UPRIGHT = { size: [13, 70, 15], what: 'Harrow' }, SKIFF = { size: [3.7, 3, 10], what: 'skiff' };
  const AIR = () => { const a = {
    ark: { x: -176, y: -44, z: 1660, heading: PI, size: [195, 260, 195], what: 'the Ark' }, 'harrow-upright-1': { x: -50, y: 104, z: 1640, heading: PI, ...UPRIGHT }, 'harrow-upright-2': { x: -300, y: 112, z: 1650, heading: PI, ...UPRIGHT },
    ...ASGARD_WAR.along([[-190, 250, 900], [-92, 150, 300], [30, 104, 10], [-14, 128, -250], [-40, 146, -430]], { name: 'harrow-', n: 5, side: 26, spread: 18, ...HARROW }),
    'harrow-palace': { x: -44, y: 137, z: -566, heading: PI + .22, pitch: -.17, bank: .5, ...HARROW },
    ...ASGARD_WAR.along([[85, 104, 270], [48, 110, 215], [0, 118, 130], [-60, 126, 20]], { name: 'skiff-', n: 4, side: 9, spread: 10, ...SKIFF }),
  }; if (window.SHIPSDW) for (const n in a) a[n].figure = n === 'ark' ? SHIP.ark : n === 'harrow-palace' ? SHIP.wreck : n.startsWith('harrow-upright') ? SHIP.upright : n.startsWith('harrow') ? SHIP.harrow(n < 'harrow-3' ? 0 : 1) : SHIP.skiff(n < 'skiff-3' ? 1 : 0); return a; };
  const SHOTS = {
    main: { name: 'Up the bridge', p: [17, 126, 392], t: [-3, 160, -300], fov: 51, orbit: [-.5, .5], tall: { p: [10, 128, 430], t: [-2, 122, -300], fov: 66 } },
    gun: { name: 'A gun and its guard', p: [-55, 20.8, -43], t: [-36, 24, -6], fov: 60, near: .3, orbit: [-1, 1] },
    breach: { name: 'The breach', p: [-168, 176, -392], t: [-42, 132, -556], fov: 46, orbit: [-.7, .9] },
    street: { name: 'From the terrace', p: [-15, D + 1.8, 3], t: [2, D + 42, -160], fov: 64, near: .2, orbit: [-.6, .6] },
    air: { name: 'Over the bay', p: [-404, 236, 214], t: [30, 62, -330], fov: 46, orbit: [-.9, .9] },
    ark: { name: 'Heimdall and the Ark', p: [2.6, D + 2.2, 1308], t: [-17, D + 27, 1450], fov: 60, near: .2, orbit: [-.6, .6], tall: { t: [-55.6, D + 22, 1439], fov: 78 } },   // (upright: turned until the Ark is in it)
  };
  // The people, from core/cast-asgard.js: Heimdall looks up at the Ark from the end of the bridge, and a guard stands at the gate and by each gun that still works.
  // The guards, and the men at the helms of the skiffs, are drawn as one crowd (ASGARDIANS.crowd) wherever a guard's place is still empty once the rest is built:
  // a figure put in such a place takes the crowd's man away, and a place set to null has nobody. A page without that file has all of them empty.
  const person = (name, p, o) => S => { const g = new THREE.Group(), f = ASGARDIANS[name]({ add: q => g.add(q), up() {}, label() {}, labelObj() {} }, 0, 0, o); CH.fit(S, f, { view: { cam: SHOTS.ark, orbit: { dist: [.45, 1.3] } }, at: p }); return g; };   // as fine as his own view needs, wherever the scene opens
  const people = ({ S, slots }) => { if (!window.ASGARDIANS) return; const L = []; for (const n in slots) { const s = slots[n]; if (n.startsWith('guard-') && !s.filled) L.push({ x: s.x, y: s.y, z: s.z, ry: s.ry });
    if (n.startsWith('skiff-') && s.filled) s.frame.traverse(o => { if (o.name !== 'helm') return; const p = o.getWorldPosition(new THREE.Vector3()); L.push({ x: p.x, y: p.y, z: p.z, ry: s.ry }); }); } if (L.length) ASGARDIANS.crowd(S, L); };
  // The ships, from core/ships-darkworld.js. The Ark is as large as it is at Greenwich. A page without that file has the air empty.
  const SHIP = { ark: S => SHIPSDW.ark(S, { lit: true }), harrow: detail => S => SHIPSDW.harrow(S, { lit: true, detail }), wreck: S => SHIPSDW.harrow(S, { lit: true, broken: true }), upright: S => { const g = new THREE.Group(), h = SHIPSDW.harrow(S, { lit: true, detail: 1 }); h.rotation.set(PI / 2, PI, 0, 'YXZ'); g.add(h); return g; },
    skiff: detail => S => { const g = SHIPSDW.skiff(S, { guns: true, lit: true, detail }), h = new THREE.Group(), at = g.slots?.steer; h.name = 'helm'; if (at) { h.position.copy(at.position); g.add(h); } return g; } };
  const API = window.ASGARD_ATTACK = { set: { damage: 1, smoke: 1, fire: 1, guns: 1, shield: 0 }, shot: 'main', SHOTS, GUNS, DAMAGE, change: null,
    options() {
      const s = API.set, guns = GUNS.slice(0, Math.round(GUNS.length * s.guns)), has = new Set(guns.map(g => 'gun:' + g.id)), slots = {}; for (const n of Object.keys(ASGARD.LAYOUT().slots)) slots[n] = null;
      slots.heimdall = { along: 1313.5, across: -.2, ry: 0, figure: null }; slots['guard-post-left'] = { x: -9, z: -12, ry: 0, figure: null }; slots['guard-post-right'] = { x: 9, z: -12, ry: 0, figure: null };
      for (const g of guns) { const k = g.scale || 1, a = 3.4 * k * Math.sign(g.x), b = -4.2 * k, d = DAMAGE.find(q => q.target === 'gun:' + g.id); if (d) continue; slots['guard-' + g.id.slice(4)] = { x: g.x + Math.cos(g.ry) * a + Math.sin(g.ry) * b, z: g.z - Math.sin(g.ry) * a + Math.cos(g.ry) * b, ry: g.ry, figure: null }; }
      if (window.ASGARDIANS) slots.heimdall.figure = person('heimdall', [-.2, D + 1.9, 1319.5], { up: .25 });
      const o = { light: { day: 1 }, guns, damage: DAMAGE.filter(q => !q.target?.startsWith('gun:') || has.has(q.target)).map(q => ({ ...q, severity: q.severity * s.damage })), smoke: { amount: s.smoke, drift: [.62, .14] }, fire: s.fire, shield: { strength: s.shield }, air: AIR(), slots, after: people, props: [{ id: 'pylon-2', remove: true }] };
      return API.change ? API.change(o) || o : o;
    } };
  SC.asgardAttack = { at: [0, 0], r: 2600, sky: 0, build: S => ASGARD.build(S, { key: 'asgardAttack', year: 2013, layout: ASGARD_WAR.layout(API.options()), shots: SHOTS, shot: API.shot }), noClear: true, bare: true, away: true, beyond: true, via: 'bifrost', building: 'Building Asgard',
    // Heimdall and the floor inside the Observatory, 1.4 km from the gate, are drawn only in the view from the bridge.
    points: S => ['ark', 'gun'].map(id => { const c = { ...SHOTS[id], ...(innerWidth < innerHeight * .8 && SHOTS[id].tall) }, only = id === 'ark' ? ['slot heimdall', 'Observatory floor', 'Observatory inside'].map(n => S.scene.getObjectByName(n)).filter(Boolean) : [];
      return { id, name: c.name, p: c.p, t: c.t, fov: c.fov, near: c.near, glide: false, only, orbit: { az: c.orbit, dist: [.45, 1.3], polar: [.6, 1.8] } }; }) };
})();
