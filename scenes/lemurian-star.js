// 616 | Captain America against Georges Batroc on the deck of the Lemurian Star, at night in the Indian Ocean.
//   Captain America: The Winter Soldier (2014)
//
// THE INSTANT. Batroc has asked whether he is more than a shield. Steve Rogers has put the shield on his back and taken his helmet off, and they fight
// with bare hands. Batroc, a kickboxer, stands on his left leg and kicks at Steve's head with the right; Steve has both forearms up and takes it on them.
// So: the shield on the back, no helmet on the head; it lies on the deck behind him.
//
// WHAT IS KNOWN
//   where         the film's title card: "INDIAN OCEAN Lat: 16N 55' 12.06" Long: 72N 56' 7.09"" (its second N is a slip for E): 16.92002, 72.93530
//   the ship      core/launchship.js: the real one the film used, with its sources
//   the night     the same picture: a high moon behind haze, its light in streaks on a dark sea
//   who           Batroc and some twenty-five pirates hold S.H.I.E.L.D.'s ship for ransom; Steve drops onto it and puts the men on deck out of action
//                 on his own (Marvel Cinematic Universe Wiki, read in search results only). Batroc: Georges St-Pierre
// WHAT IS JUDGED
//   date, hour    8 July 2014, 22:10 there: a few days before the fall of the Triskelion on this site; the real moon is up then, nearly full
//   the spot      the open side deck under the gangway crane, on the port side: the film's picture shows it lamp-lit and wet, with this gear on it.
//                 Which part of the ship they fight on was not found written anywhere
//   the two men   down beside the gear. No picture was at hand for how the film leaves them
//
// WHO STANDS WHERE: SLOTS. Everything is in metres in the ship's frame: x to the bow, z to starboard, y from the deck.
//   at [x, z], ry     where the figure's middle is and which way it faces (0: +z, PI / 2: the bow)
//   figure(S, x, z)   makes it: change it here to swap the figure
//   pose              numbers in the figure's own frame (+z ahead of him, -x his right), read by hold() below:
//     drop, lean [x, z]     how far the hips go down, how the whole body leans (radians: forward, to his left)
//     trunk, head [x, y, z] turns of the chest and of the head
//     feet [r, l]           each { at: [x, z], y, toe } on the deck, planted flat; or { kick: [x, y, z], toe, point } for a foot in the air
//     knees [r, l]          which way each knee points [x, y, z]
//     hands [r, l]          each { at: [x, y, z], pole: [x, y, z] }: the wrist and where the elbow points, in the figure's frame, y from the deck
//   lie               for a man on the deck: turns of the whole figure in place of a stance
// The figures of this film come from core/cast-wintersoldier.js (window.WINTER) when it is loaded. Until then: `stand` below, the kit's nearest.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { min, max, sin, cos, atan2 } = Math, SHIP = window.LAUNCHSHIP, D = 18, AT = [16.92002, 72.9353];
  const WHEN = { at: AT, tz: 'Asia/Kolkata', glow: 0, date: '2014-07-08', hour: 22.15, weather: 'clear', see: [500, 7000], facing: 285, light: { key: 1.45, fill: 1.5 } };

  // ---------------------------------------------------------------- who
  const cast = (name, o, stand) => (S, x, z) => window.WINTER && WINTER[name] ? WINTER[name](S, x, z, o) : stand(S, x, z);
  const pirate = (n, o) => cast('pirate', { look: n }, (S, x, z) => CH.figure(S, 'civilian', x + n * 3, z, { outfit: 'tactical', build: 'average', hands: 'relaxed', ...o }));
  const SLOTS = {
    steve: { name: 'Steve Rogers', at: [43, -11.3], ry: 1.81, figure: cast('steve', { suit: 'stealth', cowl: false, shield: 'back' }, (S, x, z) => backed(CH.figure(S, 'cap', x, z, { hands: 'fist' }))),
      pose: { drop: .13, lean: [-.05, 0], trunk: [.1, -.3, .06], head: [.04, .22, -.04], feet: [{ at: [-.2, -.42], toe: -.55 }, { at: [.17, .27], toe: .1 }], knees: [[-.35, 0, 1], [.12, 0, 1]],
        hands: [{ at: [-.06, 1.47, .34], pole: [-.7, -1, .1] }, { at: [.13, 1.56, .36], pole: [.7, -1, .1] }] } },
    batroc: { name: 'Georges Batroc', at: [44.02, -11.55], ry: -.38, figure: cast('batroc', {}, (S, x, z) => CH.figure(S, 'civilian', x, z, { outfit: 'casual', build: 'heroic', hair: 'crew', beard: '', hands: 'fist' })),
      pose: { drop: .06, lean: [-.1, -.42], trunk: [.12, -.35, -.1], head: [.05, -.55, .3], feet: [{ kick: [-.66, 1.52, .24], point: .45 }, { at: [.05, -.02], toe: .75 }], knees: [[-.2, .6, 1], [.4, 0, 1]],
        hands: [{ at: [-.18, .98, -.36], pole: [-1, .1, -.6] }, { at: [.33, 1.42, .3], pole: [.8, -1, -.1] }] } },
    pirate1: { name: '', at: [51.9, -13.1], ry: 2.3, figure: pirate(1, {}), lie: { back: true, arms: [[-.62, .2, -.05], [.4, -.16, .2]], knee: .5 } },
    pirate2: { name: '', at: [36.75, -13.05], ry: PI / 2, figure: pirate(2, {}), sit: true },
  };
  // The shield from the arm to the back, for the kit's Captain America.
  function backed(f) { const g = f.rig.hands[1].children.find(o => o.isGroup && o.children.some(c => c.geometry?.type === 'LatheGeometry')); if (g) { f.rig.trunk.add(g); g.position.set(0, .3, -.27); g.rotation.set(0, PI, 0); } return f; }

  // ---------------------------------------------------------------- how they stand
  const Q = () => new T.Quaternion(), world = o => o.getWorldPosition(V());
  // A leg to a place in the world: the ankle at p, the knee towards `hint`; then the foot laid as asked.
  function leg(f, i, p, hint, foot) {
    const r = f.rig, L = r.legs[i], N = r.knees[i], F = r.feet[i]; L.rotation.set(0, 0, 0); N.rotation.set(0, 0, 0); F.rotation.set(0, 0, 0); f.updateWorldMatrix(true, true);
    const h = world(L), a = world(N).distanceTo(h), b = world(F).distanceTo(world(N)), to = p.clone().sub(h), d = min(to.length(), (a + b) * .999), bend = PI - Math.acos(max(-1, min(1, (a * a + b * b - d * d) / (2 * a * b)))); N.rotation.x = bend; f.updateWorldMatrix(true, true);
    // the hip turns the bent leg on to the line, its knee on the hint's side
    const base = L.parent.getWorldQuaternion(Q()), u0 = world(F).sub(h).normalize(), k0 = world(N).sub(h); k0.addScaledVector(u0, -k0.dot(u0)).normalize(); const u1 = to.normalize(), k1 = hint.clone(); k1.addScaledVector(u1, -k1.dot(u1)).normalize();
    const m = (u, k) => new T.Matrix4().makeBasis(u, k, V().crossVectors(u, k)), turn = Q().setFromRotationMatrix(m(u1, k1).multiply(m(u0, k0).transpose())); L.quaternion.copy(base.clone().invert().multiply(turn).multiply(base)); f.updateWorldMatrix(true, true);
    if (foot) F.quaternion.copy(F.parent.getWorldQuaternion(Q()).invert().multiply(foot)); f.updateWorldMatrix(true, true);
  }
  const sole = f => { let y = 9; f.updateWorldMatrix(true, true); const v = V(), low = o => { let q = 1e9; o.traverse(m => { const p = m.isMesh && m.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) q = min(q, v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).y); }); return world(o).y - q; }; y = Math.max(low(f.rig.feet[0]), low(f.rig.feet[1])); return y > 0 && y < .3 ? y : .08; };
  function hold(f, P, y0) {
    const r = f.rig, k = f.scale.y || 1, up = sole(f), yaw = f.rotation.y; f.rotation.order = 'YXZ'; f.position.y = y0 - (P.drop || 0); const q = Q().setFromEuler(new T.Euler(0, yaw, 0)), out = (x, y, z) => V(x, y, z).applyQuaternion(q), at = (x, y, z) => out(x, y, z).add(V(f.position.x, y0, f.position.z));
    // the body leans about its hips, which stay over the feet
    const hip = () => world(r.legs[0]).add(world(r.legs[1])).multiplyScalar(.5); f.updateWorldMatrix(true, true); const h0 = hip(); f.rotation.x = P.lean?.[0] || 0; f.rotation.z = -(P.lean?.[1] || 0) * -1; f.updateWorldMatrix(true, true); f.position.add(h0.sub(hip()));
    if (P.trunk) r.trunk.rotation.set(...P.trunk); if (P.head) r.head.rotation.set(...P.head);
    P.feet.forEach((s, i) => { const hint = out(...(P.knees?.[i] || [0, 0, 1])); if (s.kick) { const p = at(...s.kick); leg(f, i, p, hint, null); r.feet[i].rotation.x = s.point || 0; f.updateWorldMatrix(true, true); } else leg(f, i, at(s.at[0], up * k + (s.y || 0), s.at[1]), hint, Q().setFromEuler(new T.Euler(0, yaw + (s.toe || 0), 0))); });
    f.updateWorldMatrix(true, true); const inv = r.trunk.matrixWorld.clone().invert(), un = r.trunk.getWorldQuaternion(Q()).invert(); P.hands.forEach((h, i) => { const p = at(...h.at).applyMatrix4(inv), e = out(...h.pole).applyQuaternion(un); r.arms[i].reach(p.x, p.y, p.z, e.x, e.y, e.z); }); f.updateWorldMatrix(true, true);
  }
  // Down on the deck: on his back or front, or sat against a wall.
  function fallen(f, s, y0) {
    const r = f.rig; f.rotation.order = 'YXZ'; if (s.sit) { r.legs[0].rotation.set(-1.42, 0, -.2); r.legs[1].rotation.set(-1.75, 0, .22); r.knees[0].rotation.x = .12; r.knees[1].rotation.x = .75; r.trunk.rotation.set(-.12, .1, .12); r.head.rotation.set(.5, .15, .25); r.arms[0].reach(-.3, -.2, .16, -1, .2, -.4); r.arms[1].reach(.24, -.12, .3, 1, .1, -.3); }
    else { f.rotation.x = s.lie.back ? -PI / 2 : PI / 2; r.legs[0].rotation.set(-.1, 0, -.16); r.legs[1].rotation.set(-s.lie.knee, 0, .24); r.knees[1].rotation.x = s.lie.knee * 1.9; r.head.rotation.set(.06, .5, 0); s.lie.arms.forEach((a, i) => r.arms[i].reach(...a, i ? 1 : -1, .1, -.2)); }
    f.updateWorldMatrix(true, true); const b = new T.Box3().setFromObject(f); f.position.y += y0 - b.min.y - .015; f.updateWorldMatrix(true, true);
  }

  // A figure in its pose as one mesh for each of its materials: a few draws in place of eighty.
  function join(S, f) {
    f.updateWorldMatrix(true, true); const by = new Map(), v = V(), I = f.matrixWorld.clone().invert(), g = new T.Group();
    f.traverseVisible(m => { const p = m.isMesh && !m.isInstancedMesh && m.geometry.attributes.position; if (!p || !p.count || Array.isArray(m.material)) return; const key = m.material.uuid + Object.keys(m.geometry.attributes).sort().join(); if (!by.has(key)) by.set(key, { m: m.material, cast: false, L: [] }); const b = by.get(key); b.cast ||= m.castShadow; b.L.push(m); });
    for (const { m, cast, L } of by.values()) {
      const names = Object.keys(L[0].geometry.attributes).filter(n => L.every(o => o.geometry.attributes[n]?.itemSize === L[0].geometry.attributes[n].itemSize)), out = Object.fromEntries(names.map(n => [n, []]));
      for (const o of L) { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, M = I.clone().multiply(o.matrixWorld), N = new T.Matrix3().getNormalMatrix(M), flip = M.determinant() < 0, n = q.attributes.position.count; for (const a of names) { const A = q.attributes[a], s = A.itemSize, D = out[a]; for (let i = 0; i < n; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; if (a === 'position' || a === 'normal') { v.fromBufferAttribute(A, j); a === 'normal' ? v.applyMatrix3(N).normalize() : v.applyMatrix4(M); D.push(v.x, v.y, v.z); } else { D.push(A.getX(j)); if (s > 1) D.push(A.getY(j)); if (s > 2) D.push(A.getZ(j)); if (s > 3) D.push(A.getW(j)); } } } }
      const G = new T.BufferGeometry(); for (const a of names) G.setAttribute(a, new T.Float32BufferAttribute(out[a], L[0].geometry.attributes[a].itemSize)); const o = new T.Mesh(G, m); o.name = f.name; o.castShadow = cast; o.receiveShadow = true; o.renderOrder = L[0].renderOrder; o.userData.keep = true; g.add(o);
    }
    g.name = f.name; g.position.copy(f.position); g.quaternion.copy(f.quaternion); g.scale.copy(f.scale); f.removeFromParent(); S.add(g); return g;
  }

  // ---------------------------------------------------------------- the scene
  const POINTS = [
    { id: '', name: 'The Lemurian Star', p: [120, 42, -112], t: [38, 15, -2], fov: 40, tall: { p: [132, 46, -96], t: [40, 16, -4], fov: 54 } },
    { id: 'deck', name: 'Captain America and Batroc', site: true, p: [46.7, D + 1.4, -7.35], t: [43.55, D + 1.08, -11.5], fov: 40, orbit: { az: [-.08, .75], dist: [.55, 1.03], polar: [1.2, 1.54] }, camFloor: D + .5, maxPolar: 1.56, glide: false },
    { id: 'bow', name: 'The bow', p: [112, 30, -26], t: [84, 19, -2], fov: 45 }, { id: 'side', name: 'The openings in the side', p: [10, 24, -58], t: [-14, 20, -16], fov: 45 }, { id: 'bay', name: 'The bay from outside', p: [50, 25, -34], t: [45, 20, -9], fov: 45 },
    { id: 'aft', name: 'The deck, looking aft', p: [53.5, D + 1.7, -12.4], t: [40, D + 1.6, -10.6], fov: 50 }, { id: 'stern', name: 'The stern', p: [-150, 40, -70], t: [-80, 20, 0], fov: 45 }, { id: 'air', name: 'From the air', p: [60, 120, -120], t: [5, 10, 0], fov: 50 },
  ];
  async function build(S) {
    S.year = 2014; const sky = LOOK.start(S, 'lemurianStar', { size: 260, at: [20, D, 0] }); S.near = .3; S.far = 9000; const lite = LOOK.state.tier === 'lite', tall = innerWidth < innerHeight * .8, pause = () => SC._h.pause();
    const sea = K.water(S, { kind: 'sea', w: 18000, d: 18000, y: 0, rep: 520, night: true, chop: .62, sky: 1.15, col: '#0d2230' }); sea.name = 'Indian Ocean'; await pause();
    const ship = S.ship = await SHIP.build(S, { name: 'Lemurian Star', lite }); SHIP.foam(S, ship); await pause();

    // Lamps that throw real light and shadow where the two fight: the floodlight at the crane's foot, a lamp on the house wall, one at the forward end.
    const key = K.lamp.spot('work', '#ffcf96', 3.4, 34, .82, .7, 1.1); key.position.set(36.6, D + 7.4, -8); key.target.position.set(45, D, -12.2); key.castShadow = !lite; key.shadow.mapSize.setScalar(2048); key.shadow.camera.near = 1; key.shadow.camera.far = 34; key.shadow.bias = -.0006; key.shadow.normalBias = .02; S.add(key); S.add(key.target);
    const wall = K.lamp('work', '#ffc27e', .75, 13, 1.4); wall.position.set(46, D + 3.4, -7.3); S.add(wall); const rim = K.lamp('work', '#a9c8ea', 1.3, 13, 1.4); rim.position.set(39.5, D + 3.4, -17.5); S.add(rim);
    // what the bright sea and sky give back on the side away from the moon: a weak even light from far off, no lamp to see
    const dim = K.lamp.spot('fill', '#8fb0dc', .3, 0, 1, .5, 0); dim.position.set(60, 60, -200); dim.target.position.set(10, 10, 0); S.add(dim); S.add(dim.target);

    const who = S.anchors = {}, view = POINTS[1], cam = { cam: { p: view.p, t: view.t, fov: view.fov }, orbit: view.orbit };
    for (const id in SLOTS) { const s = SLOTS[id], [x, z] = s.at, f = await s.figure(S, x, z); if (!f) continue; f.position.set(x, D, z); f.rotation.set(0, s.ry, 0); if (!f.parent) S.add(f); f.name = s.name || 'Pirate'; if (f.rig) { s.pose ? hold(f, s.pose, D) : fallen(f, s, D); CH.fit(S, f, { view: cam }); join(S, f); } if (s.name) S.labelObj?.(s.name, f, 2.15); who[id] = f; await pause(); }
    // Steve's helmet, off and on the deck behind him
    helmet(S, ship, 41.7, -12.75, .8);

    const spots = S.spots = POINTS, here = SC.lemurianStar.spot, own = here && spots.find(p => p.id === here), main = tall ? spots[0].tall : spots[0]; S.cam = own || main; S.camPlanned = true; S.swing = .1;
    S.orbit = own?.orbit || { az: [-.75, .5], dist: [.42, 1.35], polar: [.9, 1.5] }; S.maxPolar = own?.maxPolar || 1.5; S.camFloor = own?.camFloor || 5; S.label?.('Lemurian Star', -20, 44, 0);
  }
  function helmet(S, ship, x, z, ry) {
    const m = ship.L.on(K.std('#1f3350', .5, .15)), t = K.std('#8d959c', .45, .3), k = K.std('#15181c', .7), g = new T.Group(), n = 26, P = [], I = [];
    // a shell open below and in front, wider at the back
    for (let j = 0; j <= 14; j++) for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, v = j / 14, y = v * 1.75, face = max(0, cos(a)) ** 3, e = min(y, 1.75 - face * .42), q = sin(max(.02, e)); P.push(sin(a) * q * .098, cos(e) * .135 + .1, cos(a) * q * .122); }
    for (let j = 0; j < 14; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); m.side = T.DoubleSide; g.add(new T.Mesh(q, m));
    for (const s of [-1, 1]) { const c = new T.Mesh(new T.BoxGeometry(.012, .1, .07), m); c.position.set(s * .092, .055, .035); g.add(c); const w = new T.Mesh(new T.CylinderGeometry(.022, .022, .01, 14), t); w.rotation.z = PI / 2; w.position.set(s * .1, .115, 0); g.add(w); const l = new T.Mesh(new T.CylinderGeometry(.006, .006, .13, 6), k); l.position.set(s * .075, .02, .07); l.rotation.z = s * .7; g.add(l); }
    g.position.set(x, D + .01, z); g.rotation.set(0, ry, .32, 'YXZ'); g.name = "Captain America's helmet"; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); S.add(g); return g;
  }
  SC.lemurianStar = { at: AT, r: 900, sky: 0, bare: true, away: true, noClear: true, when: WHEN, build, slots: SLOTS, spots: POINTS, building: 'Building the Lemurian Star' };
  SC.lemurianStar.points = S => S.spots.filter(p => !p.id || p.site);
})();
