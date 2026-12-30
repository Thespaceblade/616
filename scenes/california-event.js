// 616 | California Street, Shang-Chi and the Legend of the Ten Rings (2021): the bus with no brakes on its way down Nob Hill.
//
// The moment: the driver is out cold and Katy has the wheel. Razor Fist has cut through the joint between the two sections, and
// the brake lines with it. Shang-Chi hangs outside, on the kerb side by the joint, and Razor Fist leans out of the window over
// him. The bus swerves back from the parked cars it has been scraping along.
// NOT FINISHED: the repository has no Shang-Chi, Katy or Razor Fist, so their slots are empty. The bus, the street and the staging are done.
//
// The film's bus sequence was cut together from several streets. Which of its hits fell on this block is not known, so
// where each car stands here is staged; the bus, its damage and who is where in it follow the film's stills.
//
// The place is scenes/sf.js (sfCalifornia), which calls this at the end of its own making if the file is loaded, and shows
// nothing of it otherwise. Load before scenes/sf.js: core/muni.js (the bus), then this file. dev/california.html does.
//
//   SF.events.california.layout      what stands where; change it before the scene is built
//   SF.events.california.spots       places to stand
//   SF.events.california.street(k, S, { amount, ... })      the trail down the hill alone; without an amount above 0 it adds nothing
//
// Along the street: u metres down the hill from the middle of Powell Street, w metres to the south of the middle of California
// Street (the bus's kerb side), both on the ground of the place, which falls 1 in 6 here. Heights come from the ground.
//
// layout.bus     null for none, or
//   u, w         the middle of the front axle          heading  radians off the line of the street, + to the north (the bus's left)
//   bend, roll, dive, hop, gap                         as MUNI.bus().place (core/muni.js)
//   speed        m/s, for the wheels and what flies off the bus          options  as MUNI.bus: sign, colours, doors, damage
// layout.street  { amount 0..1, from, cars: [{ u, w, turn, roll, pitch, lift, type, col, wreck }] }
//   amount 0 leaves the place as it is; up to 1: how many cars are hit and how hard, how dark the tyre marks, how much glass, how many bits
//   from         where the trail begins (u)            cars     more cars than are parked there, left out where one is in the way
//   turn         radians off the line of the street    lift     metres off the ground
// layout.riders  ordinary passengers (core/characters.js civilians): [{ on, x, y, z, ry, pose, outfit }]. The film has a dozen in the bus.
// layout.slots   { name: { on, x, y, z, ry, rx, rz, scale, pose, figure, label } }
//   on           'front' or 'rear': the section it belongs to. x, y, z, ry are in that section's frame (core/muni.js: +z to the nose, +y up,
//                -x the kerb side, floor at .8), so whatever is set there moves, pitches and rolls with the bus.
//   figure       (S, slot) => THREE.Object3D, or null for an empty slot. Metres, +y up, front +z, origin on the ground between the feet.
//                If its userData.tick is a function it is called as (t). A bad slot is reported once in the console and left out.
//   Filling a slot needs no other change here. When the last one is in: list core/muni.js and this file in SFO's scene
//   in NEED (core/engine.js) before scenes/sf.js, set SF.spot's default view, and change the event's text in pages/data.js.
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
  const DOWN = [.98776, -.15597], SOUTH = [.15597, .98776], RUN = atan2(DOWN[0], DOWN[1]);      // the line of the street, and across it
  const at = (u, w = 0) => [u * DOWN[0] + w * SOUTH[0], -9.6 + u * DOWN[1] + w * SOUTH[1]], uw = (x, z) => [x * DOWN[0] + (z + 9.6) * DOWN[1], x * SOUTH[0] + (z + 9.6) * SOUTH[1]];

  const layout = {
    bus: { u: 79, w: 4.0, heading: .17, bend: -.4, roll: [-.075, -.03], dive: .02, hop: [0, 0], gap: .05, speed: 17,
      options: { route: '1', to: 'CALIFORNIA', steer: .12, doors: { mid: 0 }, damage: { cut: .56, hot: .55, brakes: true, panels: .5, windows: .22, panes: { R3: 'gone', R4: 'cracked', F1: 'whole', F2: 'whole', Dfront: 'whole', RR1: 'gone' }, scrape: .85 } } },
    street: { amount: 1, from: 6, cars: [
      { u: 84.6, w: 8.5, turn: -.62, roll: .3, pitch: .1, lift: .1, type: 'sedan', col: '#9aa0a5', wreck: .75 },      // just thrown on to the pavement by the front corner
      { u: 47, w: 9.3, turn: .5, roll: .06, type: 'compact', col: '#27405f', wreck: .62 }, { u: 68.5, w: 9.5, turn: -.24, roll: .1, type: 'crossover', col: '#e8e8e6', wreck: .7 },
      { u: 76.6, w: 9.7, turn: .2, roll: .05, type: 'hatch', col: '#1c1e21', wreck: .6 }] },
    riders: [
      { on: 'front', x: -.1, y: .8, z: 8.1, ry: .3, pose: 'crouch', outfit: 'casual' }, { on: 'front', x: .1, y: .8, z: 6.75, ry: -.4, pose: 'crouch', outfit: 'student' }, { on: 'front', x: -.72, y: .8, z: 7.25, ry: 1.2, pose: 'hold', outfit: 'tailored' },
      { on: 'front', x: .02, y: .8, z: 5.5, ry: .2, pose: 'crouch', outfit: 'crew' }, { on: 'front', x: -.45, y: .8, z: 5.9, ry: 2.6, pose: 'hold', outfit: 'mj' }],
    slots: {
      // Who, and in what: Katy (Awkwafina), dark blue bomber jacket with embroidery over a white shirt, dark trousers, long black hair.
      // Pose: seated at the wheel, both hands on it (the wheel's middle is at .62, 2.16, 9.86, radius .25), shouting, eyes on the road.
      // Origin on the floor between the feet; the seat's top is .5 above it and .45 behind. About 1.55 m standing. Drives no effect.
      katy: { on: 'front', x: .62, y: .8, z: 9.72, ry: 0, pose: 'drive', figure: null, label: 'Katy' },
      // Shang-Chi (Simu Liu), still as Shaun: grey bomber jacket with dark red sleeves and cuffs, white shirt, black jeans, black shoes; no Ten Rings
      // yet. Pose: hanging outside, facing the bus, one hand on the gutter over the window (y 2.6, x -1.3), the other at the blade
      // arm above him, feet on the red band. 1.78 m. Drives no effect.
      shangchi: { on: 'front', x: -1.6, y: .82, z: 1.0, ry: PI / 2, pose: 'hang', figure: null, label: 'Shang-Chi' },
      // Razor Fist (Florian Munteanu): black sleeveless top, black trousers, shaved head and beard; the right forearm ends in the long blade,
      // about half a metre, its edge glowing orange. Pose: leaning out of the third kerb side window (its glass is gone), one hand on the frame,
      // the blade held out over Shang-Chi. 1.93 m. The blade and its glow belong to the figure.
      razorfist: { on: 'front', x: -.66, y: .8, z: 2.45, ry: -PI / 2, pose: 'lean', figure: null, label: 'Razor Fist' },
      // Two of the Ten Rings' men, left behind in the rear section, looking out through the cut: black jackets. They have no names in the film.
      fighterA: { on: 'rear', x: -.35, y: .8, z: -1.25, ry: -.15, pose: 'brace', figure: null, label: 'Ten Rings fighter' },
      fighterB: { on: 'rear', x: .3, y: .8, z: -2.1, ry: .1, pose: 'brace', figure: null, label: 'Ten Rings fighter' },
    },
  };

  // Places to stand. Heights are above the ground under each point, as for the other views of the place.
  const eye = (u, w, h) => { const p = at(u, w); return [p[0], h, p[1]]; };
  const spots = {
    event: { p: eye(94.5, 8.2, 1.25), t: eye(74, 3.6, 2.3), fov: 48, tall: { p: eye(98.5, 7.2, 1.3), t: eye(76, 4.2, 3.6), fov: 50 } },
    side: { p: eye(83, 17.5, 2.6), t: eye(73, 4.5, 1.6), fov: 62 },
    trail: { p: eye(34, 3.2, 2.2), t: eye(74, 5.4, 1.2), fov: 50 },
    joint: { p: eye(75.5, 11.8, 1.9), t: eye(70.6, 5.4, 1.9), fov: 56 },
    cab: { p: eye(87.4, 4.6, 2.2), t: eye(80.5, 3.4, 1.9), fov: 50 },
    north: { p: eye(90, -6.4, 1.6), t: eye(73.5, 3.4, 1.7), fov: 52 },
  };

  // ------------------------------------------------------------------ the ground
  const onto = k => (x, z) => k.H(x, z) + (k.surf(x, z) === 1 ? k.lift(x, z) : 0);
  // a car standing on whatever is under its four wheels, turned and tipped: a matrix
  function standing(G, c, L = 4.6) { const [x, z] = at(c.u, c.w), a = RUN + (c.turn || 0), f = [sin(a), cos(a)], s = [cos(a), -sin(a)], l = L * .3, q = (i, j) => G(x + f[0] * i * l + s[0] * j * .8, z + f[1] * i * l + s[1] * j * .8), A = q(1, 1), B = q(1, -1), C = q(-1, 1), D = q(-1, -1), F = new T.Vector3(f[0] * 2 * l, (A + B - C - D) / 2, f[1] * 2 * l).normalize(), Sd = new T.Vector3(s[0] * 1.6, (A + C - B - D) / 2, s[1] * 1.6).normalize(), U = F.clone().cross(Sd).normalize(); Sd.copy(U).cross(F);
    const r = c.roll || 0; return new T.Matrix4().makeBasis(Sd, U, F).setPosition(x, (A + B + C + D) / 4 + .01 + (c.lift || 0) + abs(sin(r)) * .8 + abs(sin(c.pitch || 0)) * 1.2, z).multiply(new T.Matrix4().makeRotationZ(r)).multiply(new T.Matrix4().makeRotationX(c.pitch || 0)); }

  // The line the bus took: how far south of the middle its front axle was at u. Down its own lane, over to the parked cars, and back.
  function line(B) { const P = [[0, 4.4], [14, 4.5], [28, 5.6], [38, 6.5], [50, 6.35], [58, 6.6], [67, 6.0], B ? [B.u, B.w] : [79, 4], B ? [B.u + 12, B.w - 2.6] : [91, 1.4]]; return u => { let i = 1; while (i < P.length - 1 && P[i][0] < u) i++; const [a, b] = [P[i - 1], P[i]], p = P[max(0, i - 2)], q = P[min(P.length - 1, i + 1)], h = b[0] - a[0], t = clamp((u - a[0]) / h), m0 = (b[1] - p[1]) / (b[0] - p[0] || 1) * h, m1 = (q[1] - a[1]) / (q[0] - a[0] || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * m1; }; }

  // ------------------------------------------------------------------ the trail
  function street(k, S, o = {}) {
    const n = clamp(+o.amount || 0); if (!n) return null;
    const G = onto(k), R = K.rng(1021), B = o.bus, track = line(B), end = B ? B.u + .3 : 80, from = o.from ?? 6, st = STK.kit(S, { seed: 77 }), hit = [];
    // ---- the cars along the south kerb: those the bus reached are shoved up on to the pavement and stove in
    const fleet = CARS.of(k.S), m = new T.Matrix4();
    fleet.list.forEach((e, i) => { const [u, w] = uw(e.m.elements[12], e.m.elements[14]); if (w < 6.6 || w > 9.6 || u < max(from, 26) || u > (B ? B.u + 5 : 84)) return; const s = hash(u * 3.1), c = { u: u + .5 + 1.4 * n * s, w: w + (.5 + .75 * s) * n, turn: (s < .5 ? 1 : -1) * (.1 + .32 * hash(u * 7.7)) * n, roll: (.03 + .07 * hash(u * 1.9)) * n };
      e.fx[2] = (.42 + .36 * hash(u * 5.3)) * n; e.fx[3] = s < .5 ? .3 + .1 * s : .7 + .2 * s; e.fx[1] = 0; fleet.set(i, m.copy(standing(G, c, e.s.L))); hit.push(c); });
    for (const c of o.cars || []) { if (![c.u, c.w].every(Number.isFinite)) { console.error('California Street: a car of layout.street without u and w', c); continue; } if (hit.some(h => hypot(h.u - c.u, h.w - c.w) < 4.6) || hash(c.u) > n + .35) continue; const d = { ...c, w: lerp(8.4, c.w, n), turn: (c.turn || 0) * n, roll: (c.roll || 0) * n, pitch: (c.pitch || 0) * n, lift: (c.lift || 0) * n }; fleet.add(c.type || 'sedan', { m: standing(G, d), col: c.col || '#b4b8ba', wreck: (c.wreck ?? .6) * n, seed: hash(c.u * 2.3), dirt: .3 }); hit.push(d); }
    fleet.flush();
    // ---- tyre marks: a pair of tracks each for the front wheels and the wheels behind, darkest where the bus is thrown sideways
    { const P = [], C = [], U = [], I = [], ribbon = (off, half, a0, wobble, lag) => { const b0 = P.length / 3; let i = 0; for (let u = from; u <= end - lag; u += .5, i++) { const w = track(u) + off + wobble * sin(u * .21 + off), side = abs(track(u + 1.5) - 2 * track(u) + track(u - 1.5)) * 5, s = (track(u + .5) - track(u - .5)), grip = clamp(.2 + 2.6 * abs(s) + side + .35 * clamp((u - 24) / 12)) * (.62 + .38 * sin(u * 1.7 + off * 4) * sin(u * .53 + off)) * clamp((u - from) / 5), al = clamp(a0 * grip * n, 0, .82); for (const e of [-1, 1]) { const [x, z] = at(u, w + e * half); P.push(x, k.H(x, z) + .052, z); C.push(1, 1, 1, al); U.push((e + 1) / 2, u / 3.1); } if (i) { const a = b0 + i * 2 - 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } };
      for (const s of [-1, 1]) { ribbon(s * 1.15, .15, .95, 0, 0); for (const d of [-.17, .17]) ribbon(s * 1.0 + d, .13, .7, .3, 6.5); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      const t = K.tex(K.cv(64, 512, c => { const r = K.rng(9); c.clearRect(0, 0, 64, 512); for (let i = 0; i < 64; i++) { const e = 1 - abs(i - 31.5) / 32, a = (.55 + .45 * r()) * min(1, e * 5); c.fillStyle = `rgba(22,20,19,${a})`; c.fillRect(i, 0, 1, 512); } for (let i = 0; i < 700; i++) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = `rgba(0,0,0,${.5 * r()})`; c.fillRect(r() * 64, r() * 512, 1 + r() * 2, 4 + r() * 46); } })); t.wrapS = T.ClampToEdgeWrapping;
      const q = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, roughness: .82, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: T.DoubleSide })); q.name = 'Tyre marks'; q.renderOrder = 1; q.receiveShadow = true; q.userData.keep = q.userData.noContact = true; k.S.add(q); }
    // ---- what came off: glass, bumpers, wheel covers, mirrors, and two of the bus's own skirt panels
    const lay = (u, w, f, ry = 0, y = 0) => { const [x, z] = at(u, w), a = RUN + ry, e = .4, F = (G(x + sin(a) * e, z + cos(a) * e) - G(x - sin(a) * e, z - cos(a) * e)) / (2 * e), s = (G(x + cos(a) * e, z - sin(a) * e) - G(x - cos(a) * e, z + sin(a) * e)) / (2 * e); st.push(x, G(x, z) + y, z, a, 1, -Math.atan(F), Math.atan(s)); f(st); st.pop(); };
    const bits = floor(26 * n), PAINT = ['#d9dbdc', '#8f959a', '#1c1e21', '#27405f', '#7c2322', '#e8e8e6'];
    st.small();
    for (let i = 0; i < bits; i++) { const u = lerp(34, end + 7, R()), w = 5 + R() * 5.2, r = R(), c = PAINT[floor(R() * 6)]; lay(u, w, q => {
      if (r < .2) { q.box('paint', c, 0, .06, 0, 1.55, .2, .09, 0, .3 * R(), .12 * (R() - .5)); q.box('matte', '#17181a', 0, .04, .05, 1.3, .09, .05); }      // a bumper
      else if (r < .4) { q.cyl('metal', '#a9adb0', 0, .012, 0, .21, .025, 16); q.cyl('metal', '#77797c', 0, .03, 0, .09, .02, 10); for (let j = 0; j < 5; j++) q.box('matte', '#2a2b2d', cos(j * 1.257) * .14, .036, sin(j * 1.257) * .14, .05, .006, .07, -j * 1.257); }
      else if (r < .55) q.box('paint', c, 0, .02, 0, .24, .15, .12, 0, .4, .2); else if (r < .7) q.add('paint', 'tet', c, 0, .03, 0, .5 * R() + .15, .05, .3, .1, 0, .1); else for (let j = 0; j < 4; j++) q.add('matte', 'tet', j % 2 ? '#1b1c1e' : '#8b1419', R() * .5, .02, R() * .5, .1, .05, .08, R(), R() * 6, R()); }, R() * 6.3); }
    if (n > .4) for (const [u, w, a] of [[52.5, 4.3, .5], [61.8, 7.2, 2.2]]) lay(u, w, q => { q.push(0, .05, 0, 0, 1, .07, .1); q.box('paint', '#7d0f1c', 0, 0, 0, .56, .018, 1.7); q.box('matte', '#26282a', 0, -.02, 0, .5, .02, 1.6); q.box('paint', '#7d0f1c', .3, .02, .35, .02, .14, .8, 0, 0, .4); q.pop(); }, a);
    // ---- street furniture: a sign bent over, a litter bin rolling, a newspaper box on its back, hired scooters mown down
    const rod = (q, c, a, b, r) => q.rod('metal', c, a, b, r, 6);
    const scooter = (q, c) => { q.box('metal', '#26282b', 0, .1, 0, .17, .05, .78); q.box('paint', c, 0, .152, 0, .13, .006, .6); for (const z of [-.5, .52]) q.cyl('matte', '#141516', -.022, .11, z, .11, .045, 14, 0, PI / 2); rod(q, '#2b2d30', [0, .12, .5], [0, 1.08, .36], .024); rod(q, c, [0, .55, .437], [0, .9, .386], .03); rod(q, '#1c1d1f', [-.23, 1.08, .36], [.23, 1.08, .36], .017); q.box('matte', '#1b1c1e', 0, 1.08, .37, .09, .05, .09); q.box('metal', '#26282b', 0, .2, -.52, .13, .02, .26, 0, -.2); };
    const down = [[62.6, 9.9, 1.2, PI / 2, .13], [65.4, 9.4, 2.5, -PI / 2, .13], [71.6, 8.6, .4, PI / 2, .13], [73.2, 7.7, 1.9, 1.2, .75], [79.6, 8.3, 2.9, 2.0, 1.1], [64, 10.6, .2, .12, 0]];
    down.slice(0, Math.ceil(down.length * n)).forEach(([u, w, ry, tip, y], i) => lay(u, w, q => { q.push(0, y, 0, 0, 1, i > 2 ? .5 : 0, tip); scooter(q, '#5f9a3c'); q.pop(); }, ry));
    st.big();
    if (n > .2) { lay(57.6, 10.0, q => { rod(q, '#8f9396', [0, 0, 0], [.05, .5, .1], .032); rod(q, '#8f9396', [.05, .5, .1], [.5, 1.35, 1.5], .032); q.push(.5, 1.35, 1.5, .3, 1, 1.05); q.box('paint', '#e9e9e4', 0, 0, .03, .32, .46, .012); q.box('paint', '#a5171c', 0, .32, .038, .26, .08, .004); q.box('paint', '#a5171c', 0, .06, .038, .26, .12, .004); q.pop(); }, .2);
      lay(74.9, 8.9, q => { q.push(0, .3, 0, 0, 1, 0, PI / 2); q.cyl('paint', '#33463d', 0, 0, 0, .29, .9, 12); q.cyl('paint', '#5e6b63', 0, .9, 0, .31, .07, 12); q.cone('paint', '#5e6b63', 0, .97, 0, .3, .2, 12); q.pop(); }, .7); lay(76.4, 8.2, q => { for (let i = 0; i < 14; i++) q.add('decal', 'quad', ['#e8e4d8', '#cfc8b4', '#b9824a', '#d9d4c6'][i % 4], (R() - .5) * 2.6, .02 + .01 * R(), (R() - .5) * 3, .16 + .14 * R(), 1, .2 + .12 * R(), .1 * R(), 6 * R(), .1 * R()); });
      lay(50.8, 10.6, q => { q.push(0, .22, 0, 0, 1, -PI / 2 + .1); q.box('paint', '#2c5a8a', 0, .2, 0, .46, .7, .42); q.box('glass', '#1c2733', 0, .5, .215, .34, .32, .01); q.box('paint', '#2c5a8a', 0, 0, 0, .12, .24, .12); q.pop(); }, 1.9); }
    // ---- smoke off the tyres and the dust of the last hits
    const puff = []; for (let i = 0; i < 34 * n; i++) { const t = R(), u = end - 7 - t * 25, w = track(u) + (R() < .5 ? -1 : 1) * 1.1 + (R() - .5) * (.4 + 1.5 * t), [x, z] = at(u, w); puff.push([x, k.H(x, z) + .3 + 1.1 * t * R() + .2 * t, z, 1 + 2.4 * t, .84, .2 * (1 - t) + .07]); } for (const c of hit) if (B && c.u > B.u - 14) for (let i = 0; i < 6; i++) { const [x, z] = at(c.u - 1 + R() * 3, c.w - 1 + R()), y = G(x, z); puff.push([x, y + .3 + R() * .9, z, 1.4 + R(), .74, .16]); } st.smoke(puff);
    st.finish('California Street, trail');
    // ---- broken glass lying where each car was hit, on the slope
    { const N = floor(1700 * n), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, .3, .5, 0, .35, .06, 0, -.6], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const q = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: '#dfeef0', roughness: .08, metalness: .55, side: T.DoubleSide }), N), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), Z = new T.Vector3(); for (let i = 0; i < N; i++) { const c = hit.length ? hit[floor(R() * hit.length)] : { u: 40 + 40 * R(), w: 7 }, a = R() * 6.3, d = 3.4 * R() ** .6, [x, z] = at(c.u + cos(a) * d * 1.5 + 1, c.w - 1.1 + sin(a) * d * .8), s = .02 + .06 * R() ** 2; q.setMatrixAt(i, m.compose(V.set(x, G(x, z) + .03 + .02 * R(), z), Q.setFromEuler(E.set(.16 * (R() - .5), R() * 6.3, .4 * (R() - .5) - .16)), Z.set(s, 1, s * (.8 + R())))); } q.name = 'Broken glass'; q.frustumCulled = false; q.receiveShadow = true; q.userData.keep = q.userData.noContact = true; k.S.add(q); }
    return { hit };
  }

  // ------------------------------------------------------------------ sparks and glass in the air: thrown from a point, a function of the time alone
  // from: [{ p, v, spread, n }] a point, the way and speed it is thrown, how far that varies, how many
  function thrown(k, S, G, from, kind) {
    const sp = kind === 'sparks', list = []; from.forEach((f, j) => { const R = K.rng(300 + j * 7 + (sp ? 0 : 91)); for (let i = 0; i < f.n; i++) { const w = [0, 1, 2].map(() => (R() + R() + R() - 1.5) * f.spread); list.push({ p: f.p.map((q, a) => q + (R() - .5) * (f.size ? f.size[a] : .12)), v: f.v.map((q, a) => q * (.45 + .8 * R()) + w[a]), life: sp ? .28 + .5 * R() : .5 + .5 * R(), at: R(), s: R(), r: [R() * 6.3, R() * 6.3, 4 + 9 * R()] }); } });
    const g = sp ? new T.BoxGeometry(1, 1, 1) : (() => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, .3, .5, 0, .35, .06, 0, -.6], 3)); b.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return b; })();
    const q = new T.InstancedMesh(g, sp ? new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: true }) : new T.MeshStandardMaterial({ color: '#e4f0f2', roughness: .06, metalness: .5, side: T.DoubleSide }), list.length), m = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), Z = new T.Vector3(), Y = new T.Vector3(0, 0, 1), E = new T.Euler(), c = new T.Color(); q.name = sp ? 'Sparks' : 'Glass in the air'; q.frustumCulled = false; q.userData.keep = q.userData.noContact = true; q.renderOrder = sp ? 6 : 0;
    const put = t => { list.forEach((e, i) => { const a = ((t / e.life + e.at) % 1) * e.life, x = e.p[0] + e.v[0] * a, z = e.p[2] + e.v[2] * a, floor_ = G(x, z) + .03; let y = e.p[1] + e.v[1] * a - 4.9 * a * a, vy = e.v[1] - 9.8 * a; if (y < floor_) { y = floor_ + .35 * abs(floor_ - y) * (sp ? 1 : 0); vy = abs(vy) * .35; } const u = a / e.life; V.set(x, y, z); if (sp) { Z.set(e.v[0], vy, e.v[2]); const l = Z.length(); Q.setFromUnitVectors(Y, Z.normalize()); const w = (.007 + .009 * e.s) * (1 - .6 * u); m.compose(V, Q, Z.set(w, w, clamp(l * .028, .04, .42))); c.setRGB(3.4, lerp(2.0, .55, u), lerp(.85, .06, u)).multiplyScalar(1.25 * (1 - u * u)); q.setColorAt(i, c); } else { const s = .025 + .06 * e.s; m.compose(V, Q.setFromEuler(E.set(e.r[0] + a * e.r[2], e.r[1], a * e.r[2] * .7)), Z.set(s, 1, s)); } q.setMatrixAt(i, m); }); q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; };
    put(0); S.up(put); k.S.add(q); return q;
  }

  // ------------------------------------------------------------------ the bus and who is on it
  function board(k, S, L) {
    const B = L.bus, [x, z] = at(B.u, B.w), bus = MUNI.bus(B.options).place(k.H, { ...B, x, z, yaw: RUN + (B.heading || 0) }); k.S.add(bus.group); S.up(t => bus.tick(t, B.speed || 0));
    // the shade where it stands, and room the camera keeps from it
    const box = (w, l) => new T.Box3(new T.Vector3(-w, 0, -l), new T.Vector3(w, 1, l)), foot = (p, ry, f) => { const o = new T.Object3D(); o.position.set(...p); o.rotation.y = ry; o.userData.feet = f; k.S.add(o); };
    for (const w of bus.wheels) foot([w.p.x, w.p.y - .48, w.p.z], w.ry, [box(.2, .34)]);
    for (const [s, zs, l] of [['front', [1, 3.8, 6.6, 9.4], 1.5], ['rear', [-2, -5.2], 1.6]]) for (const v of zs) { const p = bus.world(s, [0, 0, v]); foot([p[0], k.H(p[0], p[2]), p[2]], RUN + B.heading + (s === 'rear' ? B.bend : 0), [box(1.05, l)]); k.keep.push([p[0], p[2], 1.75, p[1] + 3.4]); }
    // riders
    for (const r of L.riders || []) { try { if (r.on !== 'front' && r.on !== 'rear') throw new Error(`on: '${r.on}' is not front or rear`); CH.figure({ add: g => bus[r.on].add(g), up: f => S.up(f), label: () => {}, scene: S.scene }, 'civilian', r.x, r.z, { y: r.y, ry: r.ry || 0, pose: r.pose || 'stand', outfit: r.outfit || 'casual', lod: 1 }); } catch (e) { console.error('California Street: a passenger was left out:', e.message); } }
    // slots
    const filled = {}; for (const [name, s] of Object.entries(L.slots || {})) { if (!s || s.figure == null) continue; try { if (typeof s.figure !== 'function') throw new Error('figure is not a function'); if (s.on !== 'front' && s.on !== 'rear') throw new Error(`on: '${s.on}' is not front or rear`); if (![s.x, s.y ?? .8, s.z].every(Number.isFinite)) throw new Error('x, y and z have to be numbers'); const g = s.figure(S, s); if (!g || !g.isObject3D) throw new Error('figure did not return a THREE.Object3D');
      const h = new T.Group(); h.name = 'Slot ' + name; h.position.set(s.x, s.y ?? .8, s.z); h.rotation.set(s.rx || 0, s.ry || 0, s.rz || 0, 'YXZ'); h.scale.setScalar(s.scale || 1); h.add(g); bus[s.on].add(h); filled[name] = h; if (typeof g.userData.tick === 'function') S.up(t => g.userData.tick(t)); if (s.label) { const p = bus.world(s.on, [s.x, (s.y ?? .8) + 2.1 * (s.scale || 1), s.z]); S.label(s.label, ...p); } } catch (e) { console.error(`California Street: slot '${name}' was left out: ${e.message}`); } }
    return { bus, filled };
  }

  async function make(k, step, S) {
    const L = event.layout, G = onto(k), C = S.california = {}; if (L.street) await step(() => { C.street = street(k, S, { ...L.street, bus: L.bus }); });
    if (!L.bus) return; await step(() => { Object.assign(C, board(k, S, L)); }); const { bus } = C, B = L.bus, D = bus.options.damage;
    await step(() => { const a = RUN + (B.heading || 0), v = B.speed || 0, back = (s, up, out = 0) => [-sin(a) * s - cos(a) * out, up, -cos(a) * s + sin(a) * out], P = (s, p) => bus.world(s, p), run = clamp(v / 17), sparks = [], glass = [];
      // off the front corner that has just struck a car, off the skirt along that side, off the cut frame dragging at the joint
      if (D.scrape) sparks.push({ p: P('front', [-1.3, .5, 10.2]), v: back(5 * run, 2.4, 2.2), spread: 2.2, n: floor(210 * D.scrape), size: [.5, .4, .5] }, { p: P('front', [-1.34, .42, 6.2]), v: back(7 * run, 1.3, 1.2), spread: 1.4, n: floor(120 * D.scrape), size: [1.4, .1, .4] });
      if (D.cut) sparks.push({ p: P('front', [-.8, .22, -.2]), v: back(8 * run, 1.5, .8), spread: 1.6, n: floor(230 * D.cut), size: [.7, .1, .7] }, { p: P('rear', [-1.1, .3, -.7]), v: back(6 * run, 1.8, 1), spread: 1.7, n: floor(130 * D.cut), size: [.3, .1, .3] }, { p: P('front', [-1.26, 1.7, -.1]), v: back(3 * run, .5, 1.6), spread: 1.1, n: floor(90 * D.hot), size: [.1, 1.3, .1] });
      if (D.windows || D.panes) glass.push({ p: P('front', [-1.5, 1.8, 2.3]), v: back(2.4 * run, .8, 2.4), spread: 1.5, n: 90, size: [.8, .6, .8] }); if (L.street && L.street.amount) { const [x, z] = at(B.u + 4.4, 7.2); glass.push({ p: [x, G(x, z) + 1.2, z], v: [DOWN[0] * 2, 3.2, DOWN[1] * 2 + 1.5], spread: 3, n: floor(230 * L.street.amount), size: [1.6, .7, 1.2] }); }
      if (sparks.length) thrown(k, S, G, sparks, 'sparks'); if (glass.length) thrown(k, S, G, glass, 'glass'); });
    if (window.STK) STK.hold(S);
  }

  const event = Object.assign(make, { layout, spots, street, at, uw });
  SF.events = Object.assign(SF.events || {}, { california: event });
})();
