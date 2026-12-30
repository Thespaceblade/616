// 616 | The armor slot of the Malibu coast (scenes/malibu.js).
//
// Filled by the Mark II of core/armor.js. With `file` and `figure` null the slot is empty: the coast builds without a figure, a flame, a
// trail or a moving light, and without an error. A `file` takes the place of the figure.
//
// A. A SUPPLIED MODEL FILE. Save it as assets/models/mark-2.glb and set `file` to that path. The model must be:
//   format    one binary glTF 2.0 file (.glb), its buffers and PNG or JPEG textures inside; triangles; metal-roughness materials. No
//             compression (Draco, meshopt, KTX2), no skin and no animation: core/flight.js poses it, so each limb is a solid part.
//   scale     metres, at real size (a height outside 1.5 to 3.5 m is reported). Use `scale` for a file in other units.
//   facing    +y up, the front towards +z, so the wearer's right side is -x.
//   origin    on the ground, midway between the feet.
//   pose      standing straight, legs straight, arms down at the sides, palms toward the thighs.
//   joints    nodes with these names, each AT its joint, the parts that move with it inside. Only their places matter, not their
//             turns, and they may be nested or not. All 14 are required; without one of them the slot stays empty and says which.
//               trunk                                    at hip height, in the middle: chest, back and belly
//               head                                     at the base of the neck
//               shoulder_right  elbow_right  hand_right  and _left      upper arm, forearm, hand (at the wrist)
//               hip_right  knee_right  foot_right        and _left      thigh, shin, foot (at the ankle)
//             What is in none of them stays with the pelvis.
//   thrusters empties; +z of each points out of the armor, along its flame:
//               thruster_boot_right  thruster_boot_left      under the soles, +z down
//               thruster_palm_right  thruster_palm_left      in the palms, +z out of the palm
//               thruster_back_1, _2 ...                      if it has any
//             A missing one is reported and burns nothing. A node named thruster_..._small, or any with a scale other than 1, burns that much smaller.
//   reactor   an empty in the middle of the chest light, +z forward (optional; a small cold light starts there)
//   size      up to about 150,000 triangles and 20 materials: the coast draws 1.33 million of the 1.5 million it may.
//   A model for a still scene (one posed solid, no joints) has the same format, scale, facing, origin and reactor, but it cannot fly here: this slot
//   also needs the joints, the thrusters and the straight standing pose.
// B. A FIGURE BUILT IN CODE. Set `figure` to a function (S) => fig, where fig is a THREE.Object3D with fig.rig as core/characters.js gives one
//   (see core/flight.js), or => { fig, jets } with a jet list as core/flight.js takes. Without a list, jets start at the rig's feet and hands.
//
// Then: node tools/perf/run.mjs --update malibuFlight.
window.MALIBU_ARMOR = (() => {
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), slot = { file: null, figure: markII, scale: 1 };
  // one flame under each boot, along the shin, and one from each palm
  function markII(S) { return worn(S, 'mark2'); }
  function worn(S, id) {   // any suit of the armor library, ready to fly
    const fig = ARMOR.figure(S, id), r = fig.rig, sole = n => fig.getObjectByName('thruster_' + n);
    return { fig, reactor: fig.getObjectByName('reactor'), jets: [...['right', 'left'].map((n, side) => ({ on: sole(n), from: r.knees[side], dir: [0, -1, 0], like: 'boot', side, size: 1 })), ...r.hands.map((on, palm) => ({ on, palm, like: 'palm', size: 1 }))] };
  }
  const PAIRS = ['shoulder', 'elbow', 'hand', 'hip', 'knee', 'foot'], SIDES = ['right', 'left'], NEEDED = ['trunk', 'head', ...PAIRS.flatMap(n => SIDES.map(s => n + '_' + s))];
  const ARM = .53;   // the shoulder-to-wrist length core/flight.js's poses are written for, in metres

  // Turns a model of named solid parts into a figure with a rig: a plain pivot at each joint, unturned at rest, holding that joint's parts.
  function rigged(g) {
    const N = {}; g.traverse(o => { const n = o.name.toLowerCase(); if (NEEDED.includes(n) && !N[n]) N[n] = o; }); const lost = NEEDED.filter(n => !N[n]); if (lost.length) throw new Error('has no node named ' + lost.join(', '));
    const fig = new T.Group(), P = {}, at = n => N[n].getWorldPosition(V()); fig.name = 'Armor'; fig.add(g); g.updateMatrixWorld(true);
    const under = { trunk: fig, head: 'trunk', shoulder: 'trunk', elbow: 'shoulder', hand: 'elbow', hip: fig, knee: 'hip', foot: 'knee' }, all = NEEDED.map(n => [n, at(n)]);
    for (const [n, p] of all) { const [kind, side] = n.split('_'), up = under[kind], q = P[n] = new T.Group(); q.name = 'joint ' + n; const parent = up === fig ? fig : P[up + (side && P[up + '_' + side] ? '_' + side : '')]; parent.add(q); q.position.copy(p).sub(parent === fig ? V() : all.find(e => P[e[0]] === parent)[1]); q.updateMatrixWorld(true); }
    for (const n of NEEDED) P[n].attach(N[n]);
    const up = V(0, 1, 0), frame = (dir, pole, out) => { const x = V().crossVectors(dir, pole); if (x.lengthSq() < 1e-8) x.set(1, 0, 0); x.normalize(); return out.setFromRotationMatrix(new T.Matrix4().makeBasis(x, dir, V().crossVectors(x, dir))); };
    const arms = SIDES.map(side => {
      const s = P['shoulder_' + side], e = P['elbow_' + side], h = P['hand_' + side], a = e.position.length(), b = h.position.length(), back = V(0, 0, -1), k = (a + b) / ARM, r0 = frame(e.position.clone().normalize(), back, new T.Quaternion()).invert(), r1 = frame(h.position.clone().normalize(), back, new T.Quaternion()).invert();
      const palm = V(side === 'right' ? 1 : -1, 0, 0), wrist = { hint: null, bend: 1.15, axis: null }, q0 = new T.Quaternion(), q1 = new T.Quaternion(), tw = new T.Quaternion(), bd = new T.Quaternion();
      return { shoulder: s, elbow: e, hand: h, wrist, palm, reach(x, y, z, px, py, pz) {
        const t = V(x * k, y * k, z * k).sub(s.position), d = T.MathUtils.clamp(t.length(), Math.abs(a - b) + .01, (a + b) * .9995), dir = t.normalize(), pole = V(px, py, pz); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1); pole.normalize();
        const c = (a * a + d * d - b * b) / (2 * a * d), el = dir.clone().multiplyScalar(a * c).addScaledVector(pole, a * Math.sqrt(Math.max(0, 1 - c * c))), up1 = el.clone().normalize(), up2 = dir.clone().multiplyScalar(d).sub(el).normalize();
        frame(up1, pole, q0).multiply(r0); frame(up2, pole, q1).multiply(r1); s.quaternion.copy(q0); e.quaternion.copy(q0).invert().multiply(q1);
        if (wrist.hint) {   // turn the hand about the forearm as far as it helps, then bend the wrist, no further than it goes
          const want = V(...wrist.hint).normalize(), now = palm.clone().applyQuaternion(q1), f = p => p.clone().addScaledVector(up2, -p.dot(up2)), u = f(now), v = f(want); tw.identity();
          if (u.length() > .05 && v.length() > .05) { u.normalize(); v.normalize(); tw.setFromAxisAngle(up2, Math.atan2(V().crossVectors(u, v).dot(up2), u.dot(v))); } now.applyQuaternion(tw); const g = now.angleTo(want); bd.setFromUnitVectors(now, want); if (g > wrist.bend) bd.slerp(new T.Quaternion(), 1 - wrist.bend / g);
          h.quaternion.copy(q1).invert().multiply(bd).multiply(tw).multiply(q1);
        }
      } };
    });
    const pair = n => SIDES.map(s => P[n + '_' + s]); fig.rig = { trunk: P.trunk, head: P.head, arms, hands: pair('hand'), legs: pair('hip'), knees: pair('knee'), feet: pair('foot') };
    // thrusters: where each is, and which way it burns in the frame of the part that aims it
    const jets = []; let reactor = null; fig.updateMatrixWorld(true);
    fig.traverse(o => { const n = o.name.toLowerCase(); if (n.startsWith('reactor') && !reactor) reactor = o; if (!n.startsWith('thruster_')) return; const side = n.includes('left') ? 1 : 0, like = n.includes('palm') ? 'palm' : 'boot', from = like === 'palm' ? fig.rig.hands[side] : n.includes('boot') ? fig.rig.knees[side] : P.trunk, d = o.getWorldDirection(V()), w = o.getWorldScale(V()).z / slot.scale; if (like === 'palm') arms[side].palm.copy(d); jets.push({ on: o, from, dir: d.toArray(), like, size: (n.includes('small') ? .5 : 1) * (n.includes('back') ? .8 : 1) * w }); });
    jets.sort((a, b) => (b.on.name.toLowerCase().includes('boot') ? 1 : 0) - (a.on.name.toLowerCase().includes('boot') ? 1 : 0));   // the trail starts at the boots
    return { fig, jets, reactor };
  }

  slot.rigged = rigged;   // the same reader for the slots of other scenes (scenes/house-party.js)

  // Fills the slot, or gives null. MALIBU_ARMOR_TEST ({ file } or { figure }) is for dev/malibu.html only.
  slot.place = async S => {
    const from = window.MALIBU_ARMOR_TEST || slot, name = from.file || 'the figure'; if (!from.file && !from.figure) return null;
    try {
      let r; if (from.file) {
        const g = await GLB.load(from.file); g.scale.setScalar(slot.scale); g.updateMatrixWorld(true); const box = new T.Box3().setFromObject(g), tall = box.max.y - box.min.y;
        if (!(tall > 1.5 && tall < 3.5)) console.warn(`Armor slot: ${name} is ${tall.toFixed(2)} m tall; is it in metres?`); if (Math.abs(box.min.y) > .1) console.warn(`Armor slot: the lowest point of ${name} is ${box.min.y.toFixed(2)} m from the ground.`);
        r = rigged(g); for (const n of ['boot_right', 'boot_left', 'palm_right', 'palm_left']) if (!r.jets.some(j => j.on.name.toLowerCase().startsWith('thruster_' + n))) console.warn(`Armor slot: ${name} has no node named thruster_${n}, so nothing burns there.`); if (!r.reactor) console.warn(`Armor slot: ${name} has no node named reactor, so there is no reactor light.`);
      } else { r = await from.figure(S); if (!r.fig) r = { fig: r }; if (!r.fig.rig) throw new Error('has no rig (fig.rig, as core/characters.js gives)'); }
      if (r.reactor) { const l = K.lamp('tech', '#cfe4ff', 1.2, 5, 1.6); l.name = 'Reactor light'; l.position.set(0, 0, .25); r.reactor.add(l); }
      return r;
    } catch (e) { console.error(`Armor slot: ${name} ${e.message}. The slot stays empty.`); return null; }
  };
  slot.worn = worn; return slot;
})();
