// 616 | The fight in the lift: S.T.R.I.K.E. try to take Steve Rogers in one of the Triskelion's glass lifts.
//   Captain America: The Winter Soldier (2014)
//
// WHAT IS KNOWN
//   the scene     Steve rides down with his shield. Brock Rumlow gets in with a few men, then men in suits with cases, one of them sweating, then more, and
//                 last Jack Rollins. Steve asks whether anyone wants to get out. They have rods that give shocks, and magnetic cuffs, one of which holds his arm
//                 to the wall for a while. His shield lies on the floor for most of the fight
//                 (https://trustory.fm/marvelmovieminute/catws-minutes-46-50-does-anyone-want-to-get-out/, https://wwrdeepdives.substack.com/p/the-greatest-scene-in-the-mcu-the)
//   how many      the stunt team had twelve in the car (https://uproxx.com/movies/captain-america-winter-soldier-mcu-russo-brothers); the podcast counts nine or
//                 ten knocked out; a picture of the end shows ten on the floor. Nine against him here, with Rumlow and Rollins
//   clothes       from that picture: black T-shirts and long sleeves, cargo trousers, belts, boots, fingerless gloves; dark suits, ties and blue passes on two;
//                 Steve in the dark blue suit with brown straps, bareheaded
// WHAT IS JUDGED
//   the staging   one instant that has the parts of the fight in it together: no frame was copied. Which wrist is caught, the look of cuff and rod, who stands where
//   the day       9 July 2014, three days before the fall as this site has it, mid-morning, so that the sun is on the lift's side of the tower
//
//   SC.elevatorFight.slots    who is there. { id, name, figure(S, x, z, o), hip, ry, lean, look, hands, feet, face }. Swap `figure` for a better model: poses are
//                             asked for in the car's metres (ELEVATOR.car), and solved on whatever rig comes
//       hip       [x, y, z] of the hips; ry: the way he faces, 0 = +z; tilt [rx, rz]: the whole body, for a man who lies; lean [rx, ry, rz]: the trunk
//       look      a point; hands [right, left]: { at, elbow, on, rod, palm, floor }, at: the wrist, or the middle of the fist when it
//                 closes on something: rod, a line; floor: a palm laid down, fingers along [x, z]; on: [who, which arm, how far down the forearm, or with upper: the upper arm]; elbow: which way it points; fist: the hands' form
//       feet      [right, left]: { at: [x, z], y, yaw, pitch, knee }, y: how high the sole is off the floor, pitch: toes down
//   SC.elevatorFight.pose(f, slot, car)   puts one figure in its place      SC.elevatorFight.check(people, car)   what is wrong with them, as a list
//   node tools/people/elevator.test.mjs   the same check without a browser, in a few seconds
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, RAD = PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), E = window.ELEVATOR, { X, Z, H } = E.CAR, POST = E.POST;

  // ------------------------------------------------------------------ the figures. Until the film's own cast is here (WINTER), the nearest the kit has
  // A hand closed round an arm or a neck, wider than any handle: the kit's hands stop at 18 mm. Known to CH.handPose as 'limb', and laid on bare hands by limb()
  const LIMB = { f: [[.42, .6, .5], [.4, .58, .5], [.42, .6, .5], [.48, .62, .5]], spread: .02, thumb: [[.55, .62, .56], [.25, .3, .92], [.05, -.25, .97]] }, known = CH.handPose; CH.handPose = n => n === 'limb' ? LIMB : known(n);
  const limb = (fig, form) => { const r = fig.rig, face = r.faceName; if (!window.PEOPLE?.on || !PEOPLE.hand || !face || !PEOPLE.face(face)) return fig; r.arms.forEach((a, i) => { const lv = r.levels.find(l => l.m.parent === a.palm && !l.hand); if (lv && !fig.gloves && form === 'limb') lv.make = () => PEOPLE.hand({ recipe: PEOPLE.face(face).r, side: i ? 1 : -1, name: 'limb', pose: LIMB, lod: Math.max(0, r.lod || 0), gloved: false }); }); return fig; };
  const cast = (name, o, other) => (S, x, z, q) => window.WINTER?.[name] ? WINTER[name](S, x, z, { ...o, ...q }) : other(S, x, z, q);
  const dye = (f, map) => window.CIVILWAR ? (CIVILWAR.dye(f, map), f) : f;
  const TEE = { '#e4e0d8': '#1b1c1f', '#3d5577': '#1d1e20', [CH.colors?.denim]: '#1d1e20', '#161922': '#1b1c1f' };
  const figures = {
    steve: cast('steve', { suit: 'stealth', cowl: false, shield: false }, (S, x, z, q) => { const f = window.CIVILWAR ? CIVILWAR.cap(S, x, z, { hair: 'side', ...q }) : CH.figure(S, 'cap', x, z, { hair: 'side', ...q }), p = f.rig.parts; for (const o of [...(p?.cowl || []), ...(p?.shield || [])]) o.visible = false; return dye(f, { '#203c69': '#1f3247', '#b51c30': '#4a3324', '#7d1c28': '#3b2a20', '#182c49': '#17222f', '#eee9dc': '#9aa3ab', '#211e22': '#8a6a40' }); }),
    rumlow: cast('rumlow', {}, (S, x, z, q) => dye(CH.figure(S, 'civilian', x, z, { outfit: 'casual', sleeves: 'short', build: 'heroic', hair: 'crew', beard: 'short', ...q }), TEE)),
    rollins: cast('rollins', {}, (S, x, z, q) => dye(CH.figure(S, 'civilian', x, z, { outfit: 'casual', build: 'heroic', hair: 'swept', beard: '', ...q }), TEE)),
    strike: n => cast('strike', { look: n, helmet: false }, (S, x, z, q) => dye(CH.figure(S, 'civilian', x + n * 1.37, z + n * .61, { outfit: 'casual', sleeves: n % 2 ? 'short' : '', build: n % 3 ? 'heroic' : 'average', hair: ['crew', 'crop', 'short'][n % 3], beard: n === 2 ? 'short' : '', ...q }), TEE)),
    agent: n => cast('agent', { look: n }, (S, x, z, q) => CH.figure(S, 'civilian', x + n * 2.3, z + n, { outfit: 'tailored', hair: n % 2 ? 'side' : 'crew', beard: '', ...q })),
  };

  // ------------------------------------------------------------------ who is where, in the car's metres: +z the river, -z the doors, the post with the cuff at +x
  const CUFF = [X - .1, 1.5, POST];
  const f = (x, z, yaw, o = {}) => ({ at: [x, z], yaw: yaw * RAD, ...o }), h = (at, elbow, o = {}) => ({ at, elbow, ...o });
  const slots = [
    // Rumlow drives the lit rod at his ribs
    { id: 'rumlow', name: 'Brock Rumlow', figure: figures.rumlow, face: 'angry', hip: [.0, .775, -.4], ry: 74 * RAD, lean: [.34, .42, 0], look: [1.0, 1.55, 0], hands: [h([.66, 1.0, -.36], [-.3, -1, .1], { rod: [.45, .4, .75] }), h([.42, 1.36, -.62], [.2, -1, -.6])], feet: [f(-.5, -.52, 60, { y: .05, pitch: .4 }), f(.34, -.2, 78)] },
    // his left wrist held to the post, turned half towards Rumlow, his right hand shut on the arm that brings the rod
    { id: 'steve', fist: 'limb', name: 'Steve Rogers', figure: figures.steve, face: 'shout', hip: [1.07, .84, .02], ry: -84 * RAD, lean: [.12, .1, -.1], look: [.1, 1.5, -.35], hands: [h([.56, 1.2, -.36], [.2, -1, -.6], { on: ['rumlow', 0, .62] }), h([CUFF[0] - .02, CUFF[1], CUFF[2] - .02], [.3, -1, .4], { palm: [0, 0, 1] })], feet: [f(.72, -.26, -70), f(1.3, .3, -110)] },
    // one has him from behind, an arm across his chest and one over the shoulder
    { id: 'grab', fist: 'limb', name: 'S.T.R.I.K.E.', figure: figures.strike(1), face: 'determined', hip: [1.42, .815, -.4], ry: -62 * RAD, lean: [.3, .1, 0], look: [.6, 1.75, .1], hands: [h([.9, 1.3, -.2], [-.3, -1, -.7], { on: ['steve', 0, .45], upper: true }), h([1.13, 1.48, .14], [1, -.3, .3])], feet: [f(1.24, -.72, -50), f(1.54, -.36, -70)] },
    // one leans on the cuffed arm with both hands
    { id: 'cuff', fist: 'limb', name: 'S.T.R.I.K.E.', figure: figures.strike(2), face: 'pain', hip: [1.21, .81, .92], ry: 158 * RAD, lean: [.28, -.1, 0], look: [1.45, 1.5, .4], hands: [h([1.46, 1.5, .44], [.8, -.7, .2], { on: ['steve', 1, .72] }), h([1.3, 1.47, .37], [-.8, -.6, .2], { on: ['steve', 1, .2] })], feet: [f(1.04, 1.2, 150), f(1.4, .8, 165)] },
    // Rollins comes in over the others with the second rod up
    { id: 'rollins', name: 'Jack Rollins', figure: figures.rollins, face: 'shout', hip: [-.48, .85, -.92], ry: 62 * RAD, lean: [.24, -.4, .06], look: [.9, 1.5, -.1], hands: [h([-.42, 1.92, -.6], [-1, .1, -.6], { rod: [-.8, .6, .1] }), h([.08, 1.22, -.7], [.4, -1, .2])], feet: [f(-.92, -1.02, 50, { y: .05, pitch: .4 }), f(-.1, -.82, 66)] },
    // a man in a suit pulls at his right arm from the door side
    { id: 'suit', fist: 'limb', name: 'S.H.I.E.L.D. agent', figure: figures.agent(1), face: 'determined', hip: [.62, .84, -.86], ry: 8 * RAD, lean: [.3, 0, 0], look: [.75, 1.3, -.2], hands: [h([.58, 1.24, -.5], [-1, -.5, 0], { on: ['steve', 0, .55] }), h([.78, 1.34, -.42], [1, -.6, 0], { on: ['steve', 0, .1] })], feet: [f(.46, -1.06, 0), f(.8, -.66, 10)] },
    // thrown back against the glass at the south end, clear of the floor
    { id: 'thrown', fist: 'open', name: 'S.T.R.I.K.E.', figure: figures.strike(3), face: 'pain', hip: [-1.32, 1.04, -.62], ry: 84 * RAD, tilt: [-.05, .12], lean: [-.12, .1, .1], look: [-.2, 2.1, -.3], hands: [h([-1.1, 1.38, .06], [-.2, -1, .6]), h([-1.22, 1.52, -1.16], [-.2, -1, -.6])], feet: [f(-.94, -.72, 80, { y: .2, pitch: .7 }), f(-.8, -.4, 95, { y: .36, pitch: .5 })] },
    // down: one flat on his back along the river side, one sitting against the glass, one trying to get up
    { id: 'flat', fist: 'relaxed', name: 'S.T.R.I.K.E.', figure: figures.strike(4), face: 'closed', hip: [-.42, .13, .98], ry: 92 * RAD, tilt: [-PI / 2, 0], lean: [.03, 0, .06], look: [-1.3, 1.2, .5], hands: [h([-.62, .3, 1.02], [0, 1, .5]), h([-.42, 0, .7], [-.2, .3, -.6], { floor: [.9, -.4] })], feet: [f(.36, .88, 80, { lie: true }), f(.3, 1.14, 100, { lie: true })] },
    { id: 'sits', fist: 'relaxed', name: 'S.H.I.E.L.D. agent', figure: figures.agent(2), face: 'closed', hip: [.66, .12, 1.08], ry: 188 * RAD, tilt: [-.2, .06], lean: [.12, 0, .16], look: [.5, .2, .3], hands: [h([.98, 0, .82], [1, .2, .3], { floor: [.3, -1] }), h([.5, .3, .8], [-1, -.1, .2])], feet: [f(.86, .42, 176), f(.46, .46, 200)] },
    { id: 'rises', fist: 'flat', name: 'S.T.R.I.K.E.', figure: figures.strike(5), face: 'pain', hip: [-.92, .46, .34], ry: 78 * RAD, tilt: [0, 0], lean: [1.18, 0, 0], look: [.5, .5, .3], hands: [h([-.4, 0, .54], [0, -.3, 1], { floor: [1, .25] }), h([-.42, 0, .16], [0, -.3, -1], { floor: [1, -.2] })], feet: [f(-1.4, .16, 80, { y: .1, pitch: 1.2 }), f(-1.1, .59, 80)] },
  ];
  // Who is meant to touch whom: hands and arms that hold, bodies that lean on each other
  const TOUCH = [['steve', 'rumlow'], ['steve', 'grab'], ['steve', 'cuff'], ['steve', 'suit'], ['rumlow', 'suit']];

  // ------------------------------------------------------------------ a pose, solved in the car
  const q0 = new T.Quaternion(), basis = (a, b) => { const x = a.clone().normalize(), z = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, V().crossVectors(z, x), z)); };
  // a leg: from the hip where the body has it to an ankle asked for, the knee towards `pole`; the foot turned as asked
  function leg(fig, i, ankle, pole, turn) {
    const r = fig.rig, hip = r.legs[i], knee = r.knees[i], foot = r.feet[i], F = hip.parent, u0 = knee.position.clone().sub(hip.position), v0 = foot.position.clone().sub(knee.position), a = u0.length(), b = v0.length();
    F.updateWorldMatrix(true, false); const at = F.worldToLocal(ankle.clone()), d = at.clone().sub(hip.position), L = Math.min(a + b - .002, Math.max(.12, d.length())), miss = Math.max(0, d.length() - L); d.normalize();
    const p = pole.clone().transformDirection(F.matrixWorld.clone().invert()); p.addScaledVector(d, -p.dot(d)).normalize(); const along = (L * L + a * a - b * b) / (2 * L), K0 = d.clone().multiplyScalar(along).addScaledVector(p, Math.sqrt(Math.max(0, a * a - along * along))), u1 = K0.clone(), v1 = d.clone().multiplyScalar(L).sub(K0);
    const side = V().crossVectors(d, p), side0 = V().crossVectors(V(0, -1, 0), V(0, 0, 1)), q1 = basis(u1, side).multiply(basis(u0, side0).invert()), q2 = basis(v1, side).multiply(basis(v0, side0).invert());
    hip.quaternion.copy(q1); knee.quaternion.copy(q1.clone().invert().multiply(q2)); foot.quaternion.copy(q2.invert().multiply(F.getWorldQuaternion(new T.Quaternion()).invert()).multiply(turn)); return miss * fig.scale.y;
  }
  // a hand closed on a line through c along d: a rod, which comes out of the fist on the thumb's side, or round = { a, b, r }, a limb it lies on. All in the trunk's
  // frame. Of the ways round the line, the one that bends the wrist least and keeps the forearm out of the limb
  function clasp(a, i, c, d, round, pole) {
    const side = i ? 1 : -1, p = a.palm, k = p.scale.x, D = d.normalize(), u = V().crossVectors(D, Math.abs(D.y) < .9 ? V(0, 1) : V(1)).normalize(), w = V().crossVectors(D, u), hold = (round ? V(0, -.076, .014 + round.r / k) : V(0, -.07, .022)).multiplyScalar(k); let best = null;
    const arm = c.clone().sub(a.shoulder.position).normalize(), way = V(...pole).normalize(), put = (n, flip, turn) => { const P = way.clone().applyAxisAngle(arm, turn); const x = D.clone().multiplyScalar(side * flip), y = V().crossVectors(n, x), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, n)), at = c.clone().sub(hold.clone().applyQuaternion(q)), cuff = at.clone().addScaledVector(y, .035 * k); a.reach(...cuff.toArray(), ...P.toArray()); const f = a.hand.position.clone().sub(a.elbow.position).normalize(), miss = cuff.distanceTo(a.hand.position), bend = f.angleTo(y.clone().negate()), into = round ? Math.max(0, round.r + .04 - gap(a.elbow.position, a.hand.position, round.a, round.b)) : 0; p.quaternion.copy(q); p.position.copy(at).sub(cuff); return { n, flip, turn, miss, bend, cost: miss * 30 + bend * bend + into * 40 + turn * turn * .2 }; };
    for (const turn of [0, .4, -.4, .8, -.8, 1.2, -1.2]) for (let j = 0; j < 36; j++) for (const flip of round ? [1, -1] : [1]) { const t = j * PI / 18, o = put(u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)), flip, turn); if (!best || o.cost < best.cost) best = o; }
    const o = put(best.n, best.flip, best.turn); a.bend = o.bend; return o.miss;
  }
  function pose(fig, s, car, who = {}) {
    s = { ...s, hands: s.hands.map(o => { const g = o.on && who[o.on[0]]; if (!g) return o; const a = g.rig.arms[o.on[1]], e = car.worldToLocal((o.upper ? a.shoulder : a.elbow).getWorldPosition(V())), w = car.worldToLocal((o.upper ? a.elbow : a.hand).getWorldPosition(V())); return { ...o, at: e.clone().lerp(w, o.on[2]).toArray(), round: { a: e, b: w, r: (o.upper ? .068 : .06 - .014 * o.on[2]) * g.scale.y } }; }) };   // a hand shut on someone's arm
    const r = fig.rig, qc = car.getWorldQuaternion(new T.Quaternion()), world = p => V(...p).applyMatrix4(car.matrixWorld), dir = p => V(...p).applyQuaternion(qc), miss = {}; fig.rotation.order = 'YXZ'; if (fig.parent !== car) car.add(fig);
    car.updateWorldMatrix(true, false); fig.rotation.set(s.tilt?.[0] || 0, s.ry, s.tilt?.[1] || 0); r.trunk.rotation.set(...(s.lean || [0, 0, 0])); fig.position.set(0, 0, 0); fig.updateMatrixWorld(true); fig.position.copy(V(...s.hip).sub(car.worldToLocal(r.trunk.getWorldPosition(V())))); fig.updateMatrixWorld(true);
    s.feet.forEach((o, i) => { const k = fig.scale.y, turn = qc.clone().multiply(q0.clone().setFromEuler(new T.Euler(o.lie ? -1.15 : o.pitch || 0, o.yaw, 0, 'YXZ'))), up = V(0, .098, -.02).multiplyScalar(k); if (o.pitch) up.set(0, .098 * Math.cos(o.pitch) + .13 * Math.sin(o.pitch), -.02).multiplyScalar(k); if (o.lie) up.set(0, .1, 0).multiplyScalar(k); const ankle = world([o.at[0], (o.y || 0), o.at[1]]).add(up); miss['foot' + i] = leg(fig, i, ankle, o.knee ? dir(o.knee) : dir(o.lie ? [0, 1, 0] : [Math.sin(o.yaw), .15, Math.cos(o.yaw)]), turn); });
    fig.updateMatrixWorld(true); const inv = new T.Matrix4().copy(r.trunk.matrixWorld).invert(), local = d => V(...d).transformDirection(car.matrixWorld).transformDirection(inv).toArray();
    s.hands.forEach((o, i) => { const a = r.arms[i], t = r.trunk.worldToLocal(world(o.at)), pole = local(o.elbow); a.wrist.axis = null; if (o.palm) a.wrist.hint = local(o.palm);
      if (o.floor) { // a palm on the floor, its fingers along o.floor [x, z]: the wrist bends back as far as that takes
        const n = V(...local([0, -1, 0])), y = V(...local([-o.floor[0], 0, -o.floor[1]])), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y, n), y, n)), k = a.palm.scale.x, w = r.trunk.worldToLocal(world([o.at[0], .03, o.at[2]])), cuff = w.clone().addScaledVector(n, -.022 * k).addScaledVector(y, .012 * k);
        a.reach(...cuff.toArray(), ...pole); a.palm.quaternion.copy(q); a.palm.position.copy(w).sub(cuff); a.bend = 0; miss['hand' + i] = cuff.distanceTo(a.hand.position) * fig.scale.y; }
      else if (o.round || o.rod) miss['hand' + i] = clasp(a, i, t, V(...local(o.rod || o.round.b.clone().sub(o.round.a).toArray())), o.round && { a: r.trunk.worldToLocal(world(o.round.a.toArray())), b: r.trunk.worldToLocal(world(o.round.b.toArray())), r: o.round.r / fig.scale.y }, pole) * fig.scale.y;
      else { a.reach(...t.toArray(), ...pole); miss['hand' + i] = t.distanceTo(a.hand.position) * fig.scale.y; } });
    if (s.look) { const p = r.trunk.worldToLocal(world(s.look)).sub(r.head.position), c = (v, m) => Math.max(-m, Math.min(m, v)); r.head.rotation.order = 'YXZ'; r.head.rotation.set(c(-Math.atan2(p.y - .1, Math.hypot(p.x, p.z)), .6), c(Math.atan2(p.x, p.z), 1.15), 0); }
    fig.updateMatrixWorld(true); fig.userData.miss = miss; return fig;
  }

  // ------------------------------------------------------------------ the check: people = { id: figure }. A list of { who, what, cm }
  // Every joint is inside the car; no body is in another; whoever should touch, does; a foot that should stand, stands.
  function parts(fig, car) {
    const r = fig.rig, at = o => car.worldToLocal(o.getWorldPosition(V())), k = fig.scale.y, waist = at(r.trunk), neck = car.worldToLocal(r.trunk.localToWorld(V(0, .56, 0))), head = car.worldToLocal(r.head.localToWorld(V(0, .04, .01))), L = [['trunk', waist, neck, .135 * k], ['head', head, head, .115 * k]];
    r.arms.forEach((a, i) => { const s = car.worldToLocal(a.shoulder.getWorldPosition(V())), e = at(a.elbow), w = at(a.hand); L.push(['upper arm ' + i, s, e, .05 * k], ['forearm ' + i, e, w, .04 * k], ['hand ' + i, w, w, .045 * k]); });
    r.legs.forEach((l, i) => { const s = at(l), e = at(r.knees[i]), w = at(r.feet[i]); L.push(['thigh ' + i, s, e, .075 * k], ['shin ' + i, e, w, .052 * k]); }); return L;
  }
  function gap(a, b, c, d) {   // two lines' nearest distance
    const u = b.clone().sub(a), v = d.clone().sub(c), w = a.clone().sub(c), A = u.dot(u), B = u.dot(v), C2 = v.dot(v), D = u.dot(w), G = v.dot(w), den = A * C2 - B * B, cl = x => Math.max(0, Math.min(1, x)); let s = den > 1e-8 ? cl((B * G - C2 * D) / den) : 0, t = C2 > 1e-8 ? cl((B * s + G) / C2) : 0; s = A > 1e-8 ? cl((B * t - D) / A) : 0; return a.clone().addScaledVector(u, s).distanceTo(c.clone().addScaledVector(v, t));
  }
  function check(people, car) {
    car.updateMatrixWorld(true); const out = [], all = Object.entries(people).map(([id, g]) => [id, g, parts(g, car)]), cm = v => +(v * 100).toFixed(1), held = (a, b) => TOUCH.some(t => t.includes(a) && t.includes(b)), arm = n => /arm|hand/.test(n);
    for (const [id, g, L] of all) {
      for (const [n, a, b, r] of L) for (const p of [a, b]) { const far = Math.max(Math.abs(p.x) + r - X, Math.abs(p.z) + r - Z, p.y + r - (H - .1), r * .6 - p.y); if (far > .02) out.push({ who: id, what: n + ' through the car', cm: cm(far) }); }
      for (const [k, v] of Object.entries(g.userData.miss || {})) if (v > .03) out.push({ who: id, what: k + ' falls short', cm: cm(v) });
      g.rig.arms.forEach((a, i) => { if (a.bend > 1) out.push({ who: id, what: `wrist ${i} bent ${Math.round(a.bend / RAD)} degrees`, cm: 5 }); });
      g.rig.arms.forEach((a, i) => { const y = Math.min(...[-.09, -.16].map(v => car.worldToLocal(a.palm.localToWorld(V(0, v, 0))).y)); if (y < 0) out.push({ who: id, what: `fingers ${i} in the floor`, cm: cm(-y) }); });
      const own = [[0, 'trunk']]; for (const [n, a, b, r] of L) if (/forearm|hand/.test(n)) for (const [i] of own) { const d = L[i][3] + r - gap(a, b, L[i][1], L[i][2]); if (d > .05) out.push({ who: id, what: n + ' in his own body', cm: cm(d) }); }
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const [a, , P] = all[i], [b, , Q] = all[j]; for (const [m, p0, p1, r] of P) for (const [n, q0, q1, s] of Q) { const deep = r + s - gap(p0, p1, q0, q1), may = held(a, b) ? (arm(m) || arm(n) ? .07 : .03) : .015; if (deep > may) out.push({ who: a + ' and ' + b, what: m + ' in ' + n, cm: cm(deep) }); } }
    return out.sort((p, q) => q.cm - p.cm);
  }

  SC.elevatorFight = { at: E.AT, r: 900, sky: 0, bare: true, away: true, building: 'Building the Triskelion', slots, pose, check, CUFF, build: S => build(S) };

  // ------------------------------------------------------------------ what they hold and what lies about
  const line = (parent, m, a, b, r, n = 12, r2 = r) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), o = new T.Mesh(new T.CylinderGeometry(r2, r, d.length(), n), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const block = (parent, m, p, s, ry = 0) => { const o = new T.Mesh(K.kit.shape.cube, m); o.position.set(...p); o.scale.set(...s); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  function props(S, car, who) {
    const black = K.surface('rubber', { color: '#1a1c1f' }), steel = K.surface('brushed', { color: '#aeb5ba' }), dark = K.surface('metal', { color: '#4a5056' }), live = K.mat({ color: '#0a1420', emissive: '#6fc0ff', emissiveIntensity: 5 }), red = K.mat({ color: '#200404', emissive: '#ff3a2a', emissiveIntensity: 3 }), R = K.rng(33), tips = [];
    // a rod: a ribbed grip, a steel stem, two live points; a and d: the middle of the fist and the way it points
    const rod = (a, d, on = true) => { const D = V(...d).normalize(), at = u => V(...a).addScaledVector(D, u).toArray(); if (window.WINTER?.baton) { const g = WINTER.baton(); g.position.set(...a); g.quaternion.setFromUnitVectors(V(0, 1, 0), D); car.add(g); if (on) tips.push([V(...at(.345)), D]); return; } line(car, black, at(-.11), at(.09), .0155, 14); for (let i = 0; i < 4; i++) line(car, dark, at(-.095 + i * .055), at(-.089 + i * .055), .0175, 14); line(car, steel, at(.09), at(.3), .0105, 12); line(car, dark, at(.3), at(.36), .0145, 12); const s = V().crossVectors(D, Math.abs(D.y) > .9 ? V(1) : V(0, 1)).normalize(); for (const u of [-.008, .008]) { const p = V(...at(.36)).addScaledVector(s, u); line(car, on ? live : steel, p.toArray(), p.clone().addScaledVector(D, .022).toArray(), .003, 6); } if (on) { line(car, live, at(.305), at(.315), .0155, 12); tips.push([V(...at(.385)), D]); } };
    for (const s of slots) (s.hands || []).forEach((o, i) => { if (!o.rod || !who[s.id]) return; const a = who[s.id].rig.arms[i]; rod(car.worldToLocal(a.palm.localToWorld((a.grip || V(0, -.08, .03)).clone())).toArray(), o.rod); });
    rod([-.75, .018, -.28], [.8, 0, .6], false);
    // the arcs: short broken lines about the live points, a glow, and the light they throw
    const pts = []; for (const [p, d] of tips) for (let k = 0; k < 6; k++) { let q = p.clone(); const w = V(R() - .5, R() - .5, R() - .5).multiplyScalar(.7).addScaledVector(d, .45).normalize(); for (let i = 0; i < 5; i++) { const n = q.clone().addScaledVector(w, .012 + R() * .012).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(.018)); pts.push(q, n); q = n; } }
    const arc = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), K.fx.line('tech', { color: '#bfe6ff', transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false })); arc.name = 'Arcs'; car.add(arc);
    for (const [p] of tips) { const q = new T.Sprite(K.fx.sprite('tech', { map: K.glowTex, color: '#69b9ff', transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false })); q.position.copy(p); q.scale.setScalar(.26); car.add(q); const l = K.lamp('tech', '#8cc8ff', .55, 1.6, 2); l.position.copy(p); car.add(l); }
    // the cuff that holds his wrist: a ring of steel round it, its magnet flat on the post, a red light
    if (who.steve) { const a = who.steve.rig.arms[1], w = car.worldToLocal(a.hand.getWorldPosition(V())), e = car.worldToLocal(a.elbow.getWorldPosition(V())), d = w.clone().sub(e).normalize(), c = w.clone().addScaledVector(d, -.035), ring = new T.Mesh(new T.CylinderGeometry(.052, .055, .062, 28, 1, true), Object.assign(K.surface('brushed', { color: '#8f979d', side: T.DoubleSide }))); ring.position.copy(c); ring.quaternion.setFromUnitVectors(V(0, 1, 0), d); ring.castShadow = ring.receiveShadow = true; car.add(ring);
      for (const u of [-.031, .031]) { const o = new T.Mesh(new T.TorusGeometry(.053, .006, 8, 28), dark); o.position.copy(c).addScaledVector(d, u); o.quaternion.setFromUnitVectors(V(0, 0, 1), d); car.add(o); } const face = X - .052, m = [Math.min(face - .012, (c.x + .04 + face) / 2), c.y, c.z]; block(car, dark, m, [Math.max(.024, face - c.x - .03), .085, .09]); block(car, steel, [face - .006, c.y, c.z], [.012, .13, .13]); block(car, red, [face - .016, c.y + .052, c.z + .02], [.012, .008, .03]); }
    // his shield, flat on the floor; a case that fell open-side down, papers out of it
    { const g = new T.Group(); let made = null; if (window.WINTER?.shield) made = WINTER.shield(); else if (window.CIVILWAR) { const d = { add() {}, up: null, label() {}, labelObj() {} }; made = CIVILWAR.cap(d, 0, 0, {}).rig.parts.shield[0]; } if (made) { made.removeFromParent(); made.position.set(0, 0, 0); made.rotation.set(0, 0, 0); g.add(made); g.name = 'Shield'; g.position.set(...SHIELD.p); g.rotation.set(...SHIELD.r, 'YXZ'); car.add(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); } }
    { const g = new T.Group(), hide = K.surface('leather', { color: '#17181a' }); g.position.set(1.3, 0, -1.2); g.rotation.y = .16; car.add(g); block(g, hide, [0, .17, 0], [.44, .32, .1]); block(g, steel, [0, .17, 0], [.446, .012, .104]); line(g, hide, [-.06, .355, 0], [.06, .355, 0], .009, 8); for (const x of [-.06, .06]) line(g, hide, [x, .33, 0], [x, .355, 0], .007, 6); for (const x of [-.13, .13]) block(g, steel, [x, .3, .053], [.04, .025, .008]); }
    // splinters of the glass he hit, on the floor under it
    { const n = 60, im = new T.InstancedMesh(new T.TetrahedronGeometry(.012), K.mat({ color: '#cfe6ea', roughness: .1, transparent: true, opacity: .7 }), n), M = new T.Matrix4(), Q = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < n; i++) im.setMatrixAt(i, M.compose(V(-X + .08 + R() ** 2 * .5, .006, -.62 + (R() - .5) * 1.1), Q.setFromEuler(e.set(R() * 6, R() * 6, 0)), V(1 + R(), .4, 1 + R()))); im.userData.noContact = true; im.name = 'Splinters'; car.add(im); }
  }
  const SHIELD = { p: [-.98, .05, -.02], r: [-PI / 2, .4, 0] };

  // ------------------------------------------------------------------ the views, in the car's metres
  const VIEWS = {
    main: { p: [-6.2, 3.05, 5.6], t: [1.75, 1.25, -.1], fov: 42 }, tall: { p: [-6.2, 2.9, 5.45], t: [.45, 1.3, -.1], fov: 58 },
    inside: { p: [-1.52, 2.62, -.02], t: [.5, 1.3, .0], fov: 72 },
  };
  async function build(S) {
    const pause = () => K.slice ? K.slice() : null, tall = innerWidth < innerHeight * .8;
    const W = await K.dc.build(S, { place: 'river', at: E.AT, season: 'summer', key: 'elevatorFight', shadow: 120, mirror: { land: () => true }, eye: [100, 60], treeReach: 2200, clear: E.built, near: .1 }), M = E.mats(); await pause();
    W.trees({ close: 0, mid: 0, shade: 0, wood: false, skip: E.built }); await pause(); E.tower(W, M); await pause(); E.shaft(W, M); const car = S.car = E.car(S, M); await pause();
    const who = S.who = {}; for (const [i, s] of slots.entries()) { if (!s.figure) continue; const fig = limb(s.figure(S, 3 + i * 1.7, 5 + i * 2.3, { hands: s.fist || 'grip' }), s.fist); who[s.id] = pose(fig, s, car, who); fig.name = s.name; if (s.face) CH.express?.(fig, s.face); await pause(); }
    props(S, car, who); K.dc.split(S);
    // laid on the pose they end in, as fine as the view in the car wants them: the opening alone would leave the faces coarse
    { const v = VIEWS.inside; car.updateMatrixWorld(true); CH.settleAll({ cam: { p: E.world([-.9, 1.9, .1]), t: E.world(v.t), fov: v.fov } }, Object.values(who), null, true); }
    // light: the ceiling's panels, and the day thrown back by the floor
    for (const [x, z, i] of [[-.8, .3, .5], [.9, -.2, .6]]) { const l = K.lamp('lamp', '#eef4ff', i, 5, 1.6); l.position.set(x, H - .25, z); car.add(l); } { const l = K.lamp('fill', '#dfe8ee', .35, 6, 1.4); l.position.set(-.4, 1.2, 2.6); car.add(l); }
    const at = v => ({ p: E.world(v.p), t: E.world(v.t), fov: v.fov }); S.far = 14000; S.cam = at(tall ? VIEWS.tall : VIEWS.main); S.camPlanned = true; S.swing = 0; S.still = 0; S.maxPolar = 1.66; S.camFloor = E.HOME.p[1] - .5; S.orbit = { az: [-.5, .6], dist: [.68, 1.75], polar: [1.2, 1.64] }; S.shadowSpan = 14;
    const was = S.cull; S.cull = c => { was?.(c); if (S._fit && S._fit.min > 9) { S._fit.min = 9; S._fit.r = 0; } };
    const mark = (t, p) => S.label?.(t, ...E.world(p)); for (const id of ['steve', 'rumlow', 'rollins']) if (who[id]) { const p = car.worldToLocal(who[id].rig.head.getWorldPosition(V())); mark(who[id].name, [p.x, p.y + .32, p.z]); }
    S.dc = W; await pause(); SC._h?.batchScene?.(S);
  }
  SC.elevatorFight.points = S => { const v = VIEWS.inside; return [{ id: 'inside', name: 'Inside the lift, from a corner of the ceiling', p: E.world(v.p), t: E.world(v.t), fov: innerWidth < innerHeight * .8 ? 88 : v.fov, near: .08, maxPolar: 2.2, camFloor: E.HOME.p[1] + 1, orbit: { az: [-.04, .1], dist: [.96, 1.0], polar: [.98, 1.1] } }]; };
})();
