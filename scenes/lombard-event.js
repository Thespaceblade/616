// 616 | a car chase down the crooked block of Lombard Street (scenes/sf.js, sfLombard). An original staging made for this site:
// ordinary vehicles in colours of their own. It does not copy the shots, cars or people of any film, and nobody is in it.
// A layer over the finished place: without this file the block is as it always was. Shown on dev/lombard.html only.
//
//   What happens, in seconds of the chase (LOOP long, then again):
//     0    a green pickup runs down to the south bend, a van behind it, a saloon behind that
//     2.0  the pickup does not take the bend: it goes over the hedge and the flower bed
//     2.3  in the air it shrinks to a fifth of its size, its earlier outlines trailing up the hill behind it
//     2.85 the still: the van is up on two wheels in the bend, the saloon slides into the one above, smoke off its tyres
//     3.6  the pickup, small, lands on the brick below and drives on; at 4.7 it grows back
//
//   LOMBARD_EVENT.layout          the staging below; LOMBARD_EVENT.use(over) lays changes over it before the scene is built
//     moment                      the second of the chase the still stops at
//     vehicles: { pickup, van, saloon }  { type, col, col2, face, dirt, on }   any type of core/cars.js; on: false leaves it out
//     change: { from, to, start, dur, back, ghosts, tint }                     the pickup's size; back: when it grows again
//     smoke, dust, leaves, marks  how much of each, 0 for none
//     props: [{ id, type, x, z, y?, ry?, scale?, options? }]                   type: a vehicle of core/cars.js standing in the street; y: the ground there
//     slots: { name: { vehicle, seat, figure, ry?, scale? } }                  somebody in one of the vehicles, below
//
//   Slots. All four are empty: the repository has no figures made for them. A slot is a seat, so whoever sits there moves, tips and changes
//   size with the vehicle, and its windows turn clear. figure: a function that returns a THREE.Object3D, seated, in metres, +y up, front +z,
//   origin on the cabin floor between its feet; it must fit under a roof 1.05 m above that in the saloon. null: empty, and the windows stay dark.
//     pickupDriver, pickupPassenger   they shrink with the pickup       vanDriver      tips with the van       saloonDriver
window.LOMBARD_EVENT = (() => {
  'use strict';
  const T = THREE, { sin, cos, min, max, hypot, atan2 } = Math, LOOP = 6.5;
  const layout = {
    moment: 2.85,
    vehicles: { pickup: { type: 'pickup', col: '#1f6f5c', face: 0, dirt: .35 }, van: { type: 'van', col: '#a9b8bd', face: 1, dirt: .5 }, saloon: { type: 'sedan', col: '#8c3b2a', face: 1, dirt: .3 } },
    change: { from: 1, to: .2, start: 2.25, dur: 1.15, back: 4.7, ghosts: 5, tint: '#ffe2a8' },
    smoke: 1, dust: 1, leaves: 1, marks: 1, props: [],
    slots: {
      pickupDriver: { vehicle: 'pickup', seat: 'driver', figure: null }, pickupPassenger: { vehicle: 'pickup', seat: 'passenger', figure: null },
      vanDriver: { vehicle: 'van', seat: 'driver', figure: null }, saloonDriver: { vehicle: 'saloon', seat: 'driver', figure: null },
    },
  };
  const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge({ ...a[k] }, b[k]) : b[k]; return a; };
  const api = { layout, LOOP, use(over) { merge(layout, over); return api; }, views: {
    // cameras for the chase: eye and point looked at, in the scene's own metres
    chase: { p: [21.2, -1.3, -14], t: [11.4, -1.4, -1.6], fov: 58, tall: { p: [23.6, -1.6, -14.6], t: [12.6, -1.6, -1.8], fov: 78 } }, below: { p: [24.6, -4.6, -10.4], t: [13, -1.4, -1.2], fov: 58 }, van: { p: [-4.6, 3, -5], t: [4.4, .3, -.2], fov: 56 },
    saloon: { p: [-1.6, 2.6, -5.2], t: [-10, 3.5, -8.8], fov: 52 }, behind: { p: [-12.5, 5, -5.5], t: [14, -2.5, -2.5], fov: 56 }, plan: { p: [10, 42, 8], t: [10, -4, -4], fov: 50 },
  } };

  api.build = (k, S) => {
    const C = CARMOTION, D = k.D.curl, L = layout, P = []; for (let i = 0; i < D.l.length; i += 2) P.push([D.l[i] / 10, D.l[i + 1] / 10]);
    const R = C.road(P, D.h.map(v => v / 100), { half: D.w / 20, lift: .02 }), sun = [.62, .52, .42], cars = {}, pose = {}, sets = [], smoke = [], bits = [], bad = m => console.error('Lombard event: ' + m);
    const ss = C.ease, idx = R.index, G = 9.8;
    for (const n of ['pickup', 'van', 'saloon']) { const v = L.vehicles[n]; if (!v || v.on === false) continue; try { if (!CARS.SHAPE[CARS.kind(v.type)] || CARS.kind(v.type) === 'sedan' && !/sedan|taxi|police/.test(v.type)) throw new Error('no vehicle type ' + v.type); cars[n] = C.vehicle(v.type, { lit: .25, seed: .3, ...v }); } catch (e) { bad(n + ': ' + e.message); } }

    // ---- the pickup: up to the bend, over the bed, and on down the road below
    const T0 = 2, T1 = 3.6, s0 = idx(109.2), s1 = idx(137.6), ch = L.change, size = t => { const a = C.mix(ch.from, ch.to, ss(0, 1, (t - ch.start) / ch.dur)); return t < ch.back ? a : C.mix(ch.to, ch.from, ss(0, 1, (t - ch.back) / .8)); };
    const vIn = 14.4, run = t => t < T0 ? s0 - vIn * (T0 - t) + 2.7 * (T0 - t) ** 2 : s1 + 11.5 * (t - T1) - 1.1 * (t - T1) ** 2, wide = t => t < T0 ? -.5 * ss(.8, 0, T0 - t) : lerp(.7, 0, ss(0, .9, t - T1)), out = t => t > T1 ? .55 * (1 - ss(0, .8, t - T1)) : 0;
    function lerp(a, b, u) { return a + (b - a) * u; }
    if (cars.pickup) {
      const car = cars.pickup, road = C.drive(R, { s: run, w: wide, slide: out, wb: car.wb }), mid = car.middle, a = R.at(s0, wide(T0)), b = R.at(s1, wide(T1 + 1e-3)), y0 = a.y + mid[1], y1 = b.y + mid[1] * size(T1) + .01, dt = T1 - T0, vy = (y1 - y0 + G / 2 * dt * dt) / dt, ryA = road(T0 - .001).ry, ryB = road(T1 + .001).ry, turn = atan2(sin(ryB - ryA), cos(ryB - ryA));
      pose.pickup = t => { const s = size(t); if (t < T0 || t >= T1) return { ...road(t), size: s, heave: t >= T1 ? -.05 * Math.exp(-(t - T1) * 5) * cos((t - T1) * 16) : .03 * ss(.2, 0, T0 - t) };
        const q = t - T0, u = q / dt; return { x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u), ry: ryA + turn * ss(.05, 1, u), steer: -.3 * (1 - u), spin: s0 + vIn * q, size: s, roll: 0, air: { x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u), y: y0 + vy * q - G / 2 * q * q, rx: lerp(-.13, .2, ss(0, 1, u)) + .1 * sin(u * 3.1), rz: -.2 * sin(u * 3.14) } }; };
      api.flight = { a, b, vy, T0, T1 };
      if (L.dust) { smoke.push(...C.kickUp(car, pose.pickup, R.ground, { from: .9, to: T0, rate: 34 * L.dust, col: '#d9c6b6', alpha: .3, size: .35, grow: 1.1, seed: 11, power: t => ss(.9, 1.6, t) })); smoke.push(...C.kickUp(car, pose.pickup, R.ground, { from: T1, to: T1 + .7, rate: 60 * L.dust, wheels: car.wheels.map((w, i) => i), col: '#d2b6a4', alpha: .5, size: 1.1, grow: 3.4, life: 1.2, seed: 12 })); }
      // where it goes over: leaves off the hedge, petals off the bed under it
      const n = Math.round(170 * L.leaves), dx = (b.x - a.x) / dt, dz = (b.z - a.z) / dt, RN = C.rand, GREEN = ['#5b7a3a', '#4c6b2f', '#6d8c46', '#3f5a2a'], PETAL = ['#f2efe9', '#dcdfe2', '#d793b5', '#8398d4', '#f2efe9'];
      for (let i = 0; i < n; i++) { const r = j => RN(i * 3.31 + j * 17.7), petal = r(0) > .62, q = petal ? .28 + .75 * r(1) : .12 + .16 * r(1), x = a.x + dx * q + (r(2) - .5) * 2.4, z = a.z + dz * q + (r(3) - .5) * 2.4, y = (petal ? k.H(x, z) + .6 : a.y + .5) + .5 * r(4); bits.push({ t: T0 + q - .03, x, y, z, vx: dx * (.12 + .3 * r(5)) + (r(6) - .5) * 3, vy: 1.4 + 3 * r(7), vz: dz * (.12 + .3 * r(8)) + (r(9) - .5) * 3, g: 5.5, floor: k.H(x + dx * .2, z + dz * .2) + .03, size: petal ? .05 + .04 * r(10) : .07 + .07 * r(10), col: (petal ? PETAL : GREEN)[Math.floor(r(11) * (petal ? 5 : 4))] }); }
      const z = C.resize(car, { S, car, pose: pose.pickup, ground: R.ground, size, ghosts: ch.ghosts, gap: .15, tint: ch.tint, start: ch.start, dur: ch.dur, seed: 5 }); S.add(z.group); sets.push(z.set); api.change = z;
    }

    // ---- the van: round the south bend on its two right-hand wheels
    if (cars.van) {
      const car = cars.van, h = 2.85, v = 8.2, s = t => idx(105.6) + v * (t - h) - .25 * (t - h) ** 2, lean = t => .33 * ss(2.05, 2.75, t) * (1 - ss(3.05, 3.6, t)) - .025 * sin((t - 3.6) * 13) * ss(3.55, 3.65, t) * Math.exp(-max(0, t - 3.6) * 4);
      const w = t => .75 * ss(1.6, 2.7, t) * (1 - ss(3.2, 4.2, t)), p = C.drive(R, { s, w, wb: car.wb, slide: t => -.1 * ss(4.2, 4.8, t) * (1 - ss(5, 5.7, t)) }); pose.van = t => ({ ...p(t), lean: Math.abs(lean(t)) > .002 ? lean(t) : 0 });
      if (L.smoke) smoke.push(...C.kickUp(car, pose.van, R.ground, { from: 1.9, to: 3.5, rate: 70 * L.smoke, wheels: car.wheels.map((q, i) => i).filter(i => car.wheels[i].x < 0), alpha: .5, size: .34, grow: 1.5, life: 1.5, seed: 21, side: 1.4, power: t => ss(1.9, 2.5, t) * (1 - ss(3.1, 3.5, t)) }));
      if (L.marks) sets.push(put(C.marks(car, pose.van, R.ground, { from: 1.9, to: 3.5, wheels: car.wheels.map((q, i) => i).filter(i => car.wheels[i].x < 0), width: .16, dark: t => ss(1.9, 2.5, t) * (1 - ss(3.1, 3.5, t)) * L.marks })).set);
      sets.push(t => car.place(pose.van(t), R.ground));
    }

    // ---- the saloon: tail out in the north bend above
    if (cars.saloon) {
      const car = cars.saloon, h = 2.85, s = t => idx(92.6) + 7.6 * (t - h) - .5 * (t - h) ** 2 + .13 * (t - h) ** 3, sl = t => -.52 * ss(1.7, 2.6, t) * (1 - ss(3.2, 4.1, t)) + .3 * ss(4.2, 4.9, t) * (1 - ss(5.2, 6, t)); pose.saloon = C.drive(R, { s, wb: car.wb, w: t => -.95 * ss(1.4, 2.5, t) * (1 - ss(3.2, 4.1, t)), slide: sl, soft: 1.25 });
      const rear = car.wheels.map((q, i) => i).filter(i => !car.wheels[i].front), pw = t => ss(.06, .34, Math.abs(sl(t)));
      if (L.smoke) smoke.push(...C.kickUp(car, pose.saloon, R.ground, { from: 1.7, to: 5.9, rate: 52 * L.smoke, wheels: rear, alpha: .5, size: .34, grow: 1.6, life: 1.8, seed: 31, side: 1.1, power: pw }));
      if (L.marks) sets.push(put(C.marks(car, pose.saloon, R.ground, { from: 1.7, to: 5.9, wheels: rear, width: .19, dark: t => pw(t) * L.marks })).set);
      sets.push(t => car.place(pose.saloon(t), R.ground));
    }
    function put(m) { S.add(m); return m; }
    for (const n in cars) S.add(cars[n]);

    // ---- whoever is in them, and what stands in the street
    for (const n in L.slots) { const q = L.slots[n]; if (!q || !q.figure) continue; try { if (!cars[q.vehicle]) throw new Error('its vehicle "' + q.vehicle + '" is not there'); const f = q.figure(S); if (!f?.isObject3D) throw new Error('figure() did not return an Object3D'); f.rotation.y += q.ry || 0; f.scale.multiplyScalar(q.scale || 1); cars[q.vehicle].seat(q.seat, f); } catch (e) { bad('slot ' + n + ': ' + e.message); } }
    const floor = k.floorAt || k.H; for (const p of L.props) try { const v = CARS.SHAPE[p.type] || CARS.kind(p.type) !== 'sedan' || /^(sedan|taxi|police)$/.test(p.type); if (!v) throw new Error('no type "' + p.type + '"'); if (!(isFinite(p.x) && isFinite(p.z))) throw new Error('x and z must be numbers'); CARS.of(S).add(p.type, { x: p.x, z: p.z, y: p.y ?? floor(p.x, p.z), ry: p.ry || 0, s: p.scale || 1, ...p.options }); } catch (e) { bad('prop ' + (p && p.id) + ': ' + e.message); }

    if (smoke.length) sets.push(put(C.puffs(smoke, { sun })).set); if (bits.length) sets.push(put(C.flecks(bits)).set);
    // the block's shadows are kept, not drawn each frame (LONDON.keepShadow): in the loop they are asked for as things move
    const tick = new T.Object3D(); S.add(tick);
    const show = t => { t = (t % LOOP + LOOP) % LOOP; for (const f of sets) f(t); tick.visible = !tick.visible; const l = S.scene.getObjectByName('Close shadow'); if (l) l.shadow.needsUpdate = true; api.now = t; };
    api.show = show; api.cars = cars; api.pose = pose; api.road = R; api.S = S; const hold = window.K?.still; S.up(t => show(hold ? L.moment : L.moment + t - 1)); show(L.moment); return api;
  };
  (SF.events = SF.events || {}).lombard = api.build;
  return api;
})();
