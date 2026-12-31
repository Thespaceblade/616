// 616 | The New Avengers Facility in upstate New York, called the Avengers Compound: the grounds, the plan and the ground they stand on.
// No event is in here. The buildings are in compound-halls.js, the woods, water and planting in compound-green.js, the quinjet in compound-jet.js.
//
//   const k = await COMPOUND.site(S, { film: 'antman', eyes: [[x, z], ...] })   the plan and its helpers; draws nothing yet
//   COMPOUND.ground(k)            the land: lawns, the rough field, the low ground round the glass wall, hills to the horizon
//   COMPOUND.roads(k)             service roads with their markings, drives, paths, the paved court between the stores
//   COMPOUND.hall(k, o)           the long white hall with the A on its roof and wall       COMPOUND.apron(k, o)   the fan-shaped jet deck and its sloped glass
//   COMPOUND.house(k, o)          the glass and white building round a court                COMPOUND.bridge(k, o)  the footbridge between the two
//   COMPOUND.store(k, { x, z, ry, open, doors, seed })   one of the old concrete stores     COMPOUND.stores(k)     all of the plan's
//   COMPOUND.pad(k, o)            the round helicopter pad                                  COMPOUND.jet(k, { x, y, z, ry })   a parked quinjet
//   COMPOUND.woods(k), .lake(k), .planting(k), .grass(k, { eye, look })                        what grows, and the lake with its rocks
//   COMPOUND.things(k)            lamps, fence, signs, parked cars
//   k.finish()                    draws what has been gathered. COMPOUND.all(k) calls everything in order.
//   k.H(x, z)                     height of the ground     k.kind(x, z)   what lies there: 'road', 'path', 'built', 'water', 'lawn', 'field', 'wood'
//   k.solid(x, z)                 height the camera must stay above
//
// Every building piece takes o.damage (0 to 1). It is kept (userData.damage on its meshes) and NOT drawn yet: Avengers: Endgame needs the place in
// ruins, and the pieces are laid out so that a later file can break them (core/destruction.js) from the same numbers.
//
// THE PLACE IS MADE UP. The films put it "upstate New York"; the title card of Avengers: Age of Ultron says "New Avengers Facility, Upstate New York".
// Its pin is judged: 41.8282, -73.9582, a spit of land on the west bank of the Hudson at Esopus, where the aerial background of
// Captain America: Civil War was photographed (Cinefex 147, by way of mculocationscout.com/2020/08/09/new-avengers-facility-mcu-location-scout).
// THE REAL BUILDINGS IT WAS FILMED AT, from the same page:
//   Age of Ultron     the Sainsbury Centre, University of East Anglia, Norwich (Norman Foster, 1978, 135 m long: dezeen.com/2019/11/08/norman-foster-sainsbury-centre-...)
//                     with its later wing, whose curved sloping glass is the front of the jet deck; ExCeL, London, for some rooms
//   Ant-Man           that aerial view again, with the Porsche headquarters in Atlanta (HOK) added to the right of it; the field of the fight is real, beside
//                     Sandy Creek Road near the studio at Fayetteville, Georgia; the roof of the store was built in a car park (also fxguide.com/fxfeatured/ant-man-marvels-heist-film)
//   Civil War, Homecoming     the Porsche building, outside and in, over the river plate at Esopus
//   Infinity War, Endgame     the same buildings and more, moved over the river to Staatsburg; Endgame adds the SANY building at Peachtree City, Georgia
// WHAT IS TAKEN FROM THE STILLS of Ant-Man (marvelcinematicuniverse.fandom.com: Avengers_Compound, Duel_at_the_Avengers_Compound): how the pieces lie to one
// another, the long skylights, the big A on the roof and the small one on the wall, two quinjets on the deck, the footbridge, the round pad, the curving
// roads, eight flat concrete stores (three round a paved court) about a rough field, the lake with its rocky shore, woods on all sides.
// JUDGED: every distance and height but the hall's length, all that no still shows (the far sides, the rooms behind the glass), kinds of trees.
//
// Films differ. o.film picks a row of PLAN; only 'antman' is filled in. A later film copies it and changes its own rows (Civil War and after: the river
// beside it; Homecoming: another arrangement; Infinity War and Endgame: more buildings, the other bank).
//
// Metres, y up, -z north, +x east. The middle (0, 0) is in the rough field.
window.COMPOUND = (() => {
  'use strict';
  const T = THREE, { Pile, noise, fbm, paint, blots, once, V, lerp, clamp, sm } = PILE, { PI, sin, cos, hypot, min, max, floor, abs, atan2, sqrt } = Math, TAU = PI * 2, RAD = PI / 180;
  const pause = () => K.slice ? K.slice() : null;

  // ---------------------------------------------------------------- the plan
  const PLAN = {
    antman: {
      year: 2015,
      // the hall: the middle of its west end, its long axis turned ry from east towards north; metres
      hall: { x: 95, z: 140, ry: 20 * RAD, len: 135, half: 17.5, h: 10.6 },
      apron: { at: 5, r: 58, a0: -52 * RAD, a1: 56 * RAD, deep: 4.6 },          // about a point 5 m inside the hall's west end; angles from west, towards south
      house: { x: 246, z: 178, ry: 10 * RAD, h: 21 },
      pad: { x: 163, z: 226, r: 13 },
      stores: [
        { id: 'field', x: 87, z: 26, ry: -1.333, open: 2, seed: 1, name: 'STARK' }, { id: 'north', x: 124, z: -16, ry: .1, seed: 2 }, { id: 'east', x: 156, z: 24, ry: .1, seed: 3 },
        { id: 'far1', x: 26, z: -196, ry: .06, seed: 4 }, { id: 'far2', x: -72, z: -206, ry: .1, seed: 5 }, { id: 'far3', x: -205, z: -158, ry: .25, seed: 6 }, { id: 'far4', x: -262, z: -20, ry: 1.2, seed: 7 }, { id: 'far5', x: 230, z: -34, ry: .25, seed: 8 },
      ],
      court: [[104, 2], [146, -2], [149, 14], [140, 46], [112, 50], [101, 46]],
      // the clear ground: the rough field, and the mown lawns round the buildings
      field: [[-262, -60], [-226, -168], [-150, -186], [-90, -232], [44, -226], [60, -170], [92, -120], [106, -60], [106, 20], [104, 56], [52, 92], [18, 104], [-22, 92], [-70, 44], [-140, 56], [-212, 40], [-250, 6]],
      lawns: [[[-34, 142], [20, 118], [88, 72], [160, 58], [232, 58], [306, 92], [336, 150], [322, 226], [270, 262], [200, 274], [120, 280], [40, 268], [-6, 226], [-26, 176]], [[96, -44], [172, -46], [244, -46], [246, 12], [206, 52], [100, 60]]],
      roads: [
        { w: 6.4, mark: true, p: [[-420, 196], [-300, 176], [-190, 158], [-110, 150], [-40, 140], [10, 121], [58, 92], [96, 68], [118, 60], [164, 52], [216, 52], [266, 70], [306, 106], [330, 158], [356, 230], [420, 330], [520, 420]] },
        { w: 6, mark: true, p: [[-40, 140], [-30, 172], [-14, 208], [14, 244], [52, 278], [92, 312], [130, 372], [150, 460], [200, 600]] },
        { w: 5.6, p: [[112, 61], [116, 44], [121, 22]] }, { w: 5, p: [[182, 53], [190, 38], [191, 10], [184, -22], [162, -42], [132, -46], [108, -56], [94, -88], [70, -140], [44, -176], [-10, -186], [-70, -188], [-150, -166], [-190, -138]] }, 
        { w: 5.6, p: [[82, 199], [70, 226], [56, 252], [40, 268]] },                                                                                 // out of the garage under the deck
        { id: 'drive', w: 5.6, p: [[226, 137], [196, 156], [160, 172], [134, 188], [124, 214], [132, 240], [156, 256], [190, 254], [214, 236], [224, 210]] },     // the drive between hall and house, and round the pad
      ],
      paths: [
        { w: 3.4, p: [[92, 70], [100, 88], [112, 104], [120, 113]] }, { w: 3, p: [[112, 104], [148, 84], [176, 54]] }, { w: 3, p: [[112, 104], [84, 100], [62, 91]] }, { w: 3, p: [[-28, 150], [14, 140], [48, 128]] }, { w: 2.6, p: [[148, 84], [178, 92]] },
        { w: 3.2, p: [[134, 188], [140, 170], [146, 143]] }, { w: 2.4, p: [[163, 239], [163, 254]] },
      ],
      rounds: [[92, 100, 4.6], [148, 84, 5.6]],                       // round beds with a brick wall and a tree
      lake: { y: -3.4, rings: [[[262, -44], [282, -62], [296, -92], [290, -124], [302, -160], [324, -196], [352, -214], [372, -190], [362, -150], [348, -120], [354, -92], [340, -60], [316, -34], [286, -26]], [[392, -120], [416, -150], [452, -176], [498, -170], [520, -130], [506, -88], [462, -70], [420, -80]]] },
      parking: [[206, 24, 1.5], [268, 226, .2]],
    },
  };

  // ---------------------------------------------------------------- plane geometry
  const inside = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [d, e] = ring[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
  const toSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const toLine = (x, z, L, closed) => { let d = 1e9; for (let i = closed ? 0 : 1; i < L.length; i++) d = min(d, toSeg(x, z, L[(i || L.length) - 1], L[i])); return d; };
  const edge = (ring, x, z) => { const d = toLine(x, z, ring, true); return inside(ring, x, z) ? d : -d; };          // metres inside (more than 0) or outside
  // a smooth line through points (Catmull and Rom), a point about every `step` metres
  function smooth(P, step = 3, closed = false) {
    const c = new T.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1])), closed, 'centripetal'), n = max(2, Math.ceil(c.getLength() / step)); return c.getSpacedPoints(n).map(v => [v.x, v.z]).slice(0, closed ? -1 : undefined);
  }
  const box2 = L => [min(...L.map(p => p[0])), min(...L.map(p => p[1])), max(...L.map(p => p[0])), max(...L.map(p => p[1]))];

  // ---------------------------------------------------------------- the site
  async function site(S, o = {}) {
    const P = PLAN[o.film || 'antman']; if (!P) throw new Error('COMPOUND has no plan for ' + o.film);
    const lite = !!window.LOOK && LOOK.state.tier !== 'full', k = { S, P, o, lite, eyes: o.eyes || [[0, 0]], pile: new Pile(), near: new Pile(), R: K.rng(2015), top: [], all: [] };
    const h = P.hall, CU = cos(h.ry), SU = sin(h.ry);
    // the hall's own directions: u along it from the west end, v across it to the south
    k.uv = (x, z) => { const a = x - h.x, b = z - h.z; return [a * CU - b * SU, a * SU + b * CU]; }; k.xz = (u, v) => [h.x + u * CU + v * SU, h.z - u * SU + v * CU];
    k.roads = P.roads.map(r => { const L = smooth(r.p, 3); return { ...r, L, b: box2(L) }; }); k.drive = k.roads.find(r => r.id === 'drive'); k.paths = P.paths.map(r => { const L = smooth(r.p, 2.4); return { ...r, L, b: box2(L) }; });
    k.field = smooth(P.field, 9, true); k.lawns = P.lawns.map(r => smooth(r, 9, true)); k.lakes = P.lake.rings.map(r => smooth(r, 7, true)); const lakeB = k.lakes.map(box2);
    const near = (r, x, z, d) => x > r.b[0] - d && x < r.b[2] + d && z > r.b[1] - d && z < r.b[3] + d;
    k.road = (x, z) => { let d = 1e9; for (const r of k.roads) if (near(r, x, z, 40)) d = min(d, toLine(x, z, r.L) - r.w / 2); return d; }; k.path = (x, z) => { let d = 1e9; for (const r of k.paths) if (near(r, x, z, 30)) d = min(d, toLine(x, z, r.L) - r.w / 2); return d; };
    k.lake = (x, z) => { let d = -1e9; k.lakes.forEach((r, i) => { const b = lakeB[i]; if (x > b[0] - 60 && x < b[2] + 60 && z > b[1] - 60 && z < b[3] + 60) d = max(d, edge(r, x, z)); }); return d; };
    k.fan = (x, z) => { const [u, v] = k.uv(x, z), a = P.apron; return [hypot(u - a.at, v), atan2(v, a.at - u)]; };          // distance and angle about the deck's centre
    // how far down the ground is cut round the deck's glass wall: 0 on the terrace, 1 in the hollow
    k.hollow = (x, z) => { const [r, a] = k.fan(x, z), A = P.apron; if (r > 260) return 0; return sm(A.a0 - .22, A.a0 + .1, a) * (1 - sm(A.a1 + .02, A.a1 + .42, a)) * sm(A.r - 14, A.r - 8, r) * (1 - sm(120, 250, r)); };
    const flat = (x, z) => 1 - sm(300, 760, hypot(x - 60, z - 40));
    k.H = (x, z) => {
      const f = flat(x, z), r = hypot(x - 60, z - 40); let y = (fbm(x * .006 + 9, z * .006 + 4, 0, 3) - .5) * lerp(26, 1.6, f) + (fbm(x * .03, z * .03, 7, 2) - .5) * .9;
      if (f < 1) y += (1 - f) * (fbm(x * .0011 + 3, z * .0011 + 8, 0, 4) - .3) * 60 * sm(500, 1500, r) + sm(1100, 4200, r) * max(0, fbm(x * .00042 + 5, z * .00042 + 1, 0, 4) - .33) * 640;
      const lk = k.lake(x, z); if (lk > -34) y = lerp(y, P.lake.y - 2.4 * sm(0, 9, lk), sm(-30, 1.5, lk) ** 1.4);
      return y * k.calm(x, z) - P.apron.deep * k.hollow(x, z);
    };
    // the ground is level where buildings and the deck stand
    k.calm = (x, z) => { const [u, v] = k.uv(x, z), d = max(-62 - u, u - h.len, abs(v) - 48); let c = sm(0, 46, d); c = min(c, sm(46, 82, hypot(x - P.house.x, z - P.house.z))); for (const s of P.stores) c = min(c, sm(28, 58, hypot(x - s.x, z - s.z))); return c; };
    // the middle and the turn of each store, for what must stand clear of it
    const st = P.stores.map(s => ({ s, c: cos(s.ry), n: sin(s.ry) })); k.store = (x, z) => { let d = 1e9; for (const { s, c, n } of st) { const a = x - s.x, b = z - s.z; d = min(d, max(abs(a * c - b * n) - 27, abs(a * n + b * c) - 17)); } return d; };
    k.built = (x, z, m = 0) => { const [u, v] = k.uv(x, z); if (u > -m && u < h.len + m && abs(v) < h.half + m) return true; const [r, a] = k.fan(x, z); if (r < P.apron.r + 5 + m && a > P.apron.a0 - .06 && a < P.apron.a1 + .06) return true; if (k.store(x, z) < m) return true; return hypot(x - P.house.x, z - P.house.z) < 50 + m || hypot(x - P.pad.x, z - P.pad.z) < P.pad.r + 2 + m; };
    k.court = (x, z) => edge(P.court, x, z);
    k.clearing = (x, z) => max(edge(k.field, x, z), ...k.lawns.map(l => edge(l, x, z)));                                   // metres into the clear ground
    k.kind = (x, z) => { if (k.lake(x, z) > -1) return 'water'; if (k.built(x, z)) return 'built'; if (k.court(x, z) > 0 || k.road(x, z) < 0) return 'road'; if (k.path(x, z) < 0) return 'path'; if (k.lawns.some(l => inside(l, x, z))) return 'lawn'; return inside(k.field, x, z) ? 'field' : 'wood'; };
    k.away = (x, z) => min(...k.eyes.map(e => hypot(x - e[0], z - e[1])));
    k.solid = (x, z) => { const [u, v] = k.uv(x, z); if (u > -4 && u < h.len + 2 && abs(v) < h.half + 1) return h.h + 1; const [r, a] = k.fan(x, z); if (r < P.apron.r + 1 && a > P.apron.a0 && a < P.apron.a1) return .5; if (k.store(x, z) < -3) return 14.5; if (hypot(x - P.house.x, z - P.house.z) < 46) return P.house.h + 1; return k.H(x, z) + .02; };
    k.mats = mats(k); k.finish = () => finish(k); k.pause = pause;
    // things put down many at a time: [x, y, z, sx, sy, sz, ry, colour, rx, rz]
    k.many = (geo, mat, list, name, { cast = true, receive = true, dry } = {}) => {
      if (!list.length) return null; const im = new T.InstancedMesh(geo, mat, list.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), c = new T.Color();
      list.forEach(([x, y, z, sx, sy, sz, ry, col, rx = 0, rz = 0], i) => { im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V(sx, sy, sz))); im.setColorAt(i, c.set(col || '#ffffff')); });
      im.castShadow = cast; im.receiveShadow = receive; im.frustumCulled = false; im.name = name; if (dry) im.userData.dry = true; S.add(im); return im;
    };
    await pause(); return k;
  }

  // ---------------------------------------------------------------- finishes
  // Everything built is gathered in two piles by finish: `pile` for the whole place, `near` for small parts that throw no shadow worth drawing.
  function mats(k) {
    const m = (c, r, metal, o) => K.std(c, r, metal, { vertexColors: true, side: T.DoubleSide, ...o }), lo = k.lite;   // both sides drawn: the piles need not care which way a face goes round
    // the hall's skin: metal panels 1.8 m wide and 1.2 m high with dark joints, a few of them greyer, as on the real one
    const skin = bump => (g, n) => {
      const R = K.rng(1978), w = n / 6, h = n / 9; g.fillStyle = bump ? '#c8c8c8' : '#eceae4'; g.fillRect(0, 0, n, n);
      for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const v = R(), t = R(); if (!bump) { g.fillStyle = t < .07 ? 'rgba(120,120,116,.42)' : `rgba(${v < .5 ? '150,152,150' : '255,255,252'},${abs(v - .5) * .22})`; g.fillRect(i * w, j * h, w, h); const q = g.createLinearGradient(0, j * h, 0, j * h + h); q.addColorStop(0, 'rgba(120,114,100,.02)'); q.addColorStop(1, `rgba(104,98,86,${.05 + .08 * R()})`); g.fillStyle = q; g.fillRect(i * w, j * h, w, h); } }
      g.fillStyle = bump ? '#202020' : 'rgba(64,66,68,.85)'; for (let j = 0; j < 9; j++) g.fillRect(0, j * h, n, n / 340); for (let i = 0; i < 6; i++) g.fillRect(i * w, 0, n / 340, n);
      if (!bump) { for (let i = 0; i < 120; i++) { const x = floor(R() * 6) * w + (R() < .5 ? 2 : R() * w), y = floor(R() * 9) * h, l = h * (.3 + R()); const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(86,82,74,${.16 * R()})`); q.addColorStop(1, 'rgba(86,82,74,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + R() * 5, l); } }
    };
    // concrete cast against boards, forty years old: joints, bolt holes, rain streaks, grey bloom
    const cast = bump => (g, n) => {
      const R = K.rng(1964), e = n / 8; g.fillStyle = bump ? '#a0a0a0' : '#d6d4cd'; g.fillRect(0, 0, n, n); if (!bump) blots(g, R, 110, n, ['120,112,98', '246,240,226', '142,136,122', '108,100,86'], .26, n * .03, n * .2);
      for (let i = 0; i < 64; i++) { const v = R(), y = i * n / 64; g.fillStyle = `rgba(${v < .5 ? 60 : 255},${v < .5 ? 58 : 252},${v < .5 ? 52 : 240},${abs(v - .5) * (bump ? .5 : .12)})`; g.fillRect(0, y, n, n / 64); g.fillStyle = bump ? 'rgba(40,40,40,.5)' : 'rgba(80,76,66,.16)'; g.fillRect(0, y, n, 1); }
      for (let i = 0; i < 26000; i++) { const v = R() < .5 ? 40 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * (bump ? .25 : .12)})`; g.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); }
      for (let i = 0; i < 260; i++) { const x = R() * n, y = R() * n, r = .6 + 2.6 * R() * R(); g.fillStyle = bump ? '#202020' : 'rgba(70,64,54,.5)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }      // blow holes
      g.fillStyle = bump ? '#101010' : 'rgba(66,62,54,.8)'; for (let j = 0; j < 4; j++) g.fillRect(0, j * 2 * e, n, 3); for (let i = 0; i < 2; i++) g.fillRect(i * 4 * e, 0, 3, n); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.beginPath(); g.arc((i + .5) * 2 * e, (j + .5) * 2 * e, n / 180, 0, 7); g.fill(); }
      if (!bump) for (let i = 0; i < 300; i++) { const x = R() * n, y = floor(R() * 4) * 2 * e, l = (.3 + R() * 1.8) * e, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(58,54,46,${.3 * R()})`); q.addColorStop(1, 'rgba(58,54,46,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + R() * 9, l); }
    };
    // a flat roof: pale membrane with seams, patches, and the dark where water stands
    const roof = (g, n) => { const R = K.rng(77); g.fillStyle = '#cfccc4'; g.fillRect(0, 0, n, n); blots(g, R, 90, n, ['110,106,98', '236,232,224', '92,90,84'], .24, n * .03, n * .16); g.fillStyle = 'rgba(80,78,72,.4)'; for (let i = 0; i < 6; i++) g.fillRect(0, i * n / 6, n, 2); for (let i = 0; i < 9000; i++) { const v = R() < .5 ? 40 : 250; g.fillStyle = `rgba(${v},${v},${v},${R() * .16})`; g.fillRect(R() * n, R() * n, 2, 2); } };
    const gravel = bump => (g, n) => { const R = K.rng(12); g.fillStyle = bump ? '#303030' : '#6f6a62'; g.fillRect(0, 0, n, n); for (let i = 0; i < 15000; i++) { const x = R() * n, y = R() * n, r = n / 512 * (1.6 + 3.4 * R()), v = 90 + 130 * R(); g.fillStyle = bump ? `rgb(${v},${v},${v})` : `rgb(${v},${v * .97 | 0},${v * .9 | 0})`; for (const a of x < 8 ? [0, n] : x > n - 8 ? [0, -n] : [0]) for (const b of y < 8 ? [0, n] : y > n - 8 ? [0, -n] : [0]) { g.beginPath(); g.ellipse(x + a, y + b, r, r * (.6 + .4 * R()), R() * 3, 0, 7); g.fill(); } } };
    const tar = bump => (g, n) => { const R = K.rng(31); g.fillStyle = bump ? '#808080' : '#5d5d5e'; g.fillRect(0, 0, n, n); if (!bump) blots(g, R, 60, n, ['40,40,42', '120,118,112', '66,64,60'], .3, n * .04, n * .22); for (let i = 0; i < 40000; i++) { const v = R() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v * .97 | 0},${.2 * R()})`; const s = 1 + 2 * R(); g.fillRect(R() * n, R() * n, s, s); } if (!bump) { g.strokeStyle = 'rgba(24,24,26,.55)'; for (let i = 0; i < 7; i++) { let x = R() * n, y = R() * n; g.lineWidth = 1 + R(); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) g.lineTo(x += (R() - .5) * 60, y += R() * 34); g.stroke(); } } };
    const paver = (g, n) => { const R = K.rng(5); g.fillStyle = '#8a7d70'; g.fillRect(0, 0, n, n); for (let j = 0; j < 32; j++) for (let i = -1; i < 16; i++) { const v = R(); g.fillStyle = `rgb(${142 + v * 50 | 0},${112 + v * 40 | 0},${92 + v * 32 | 0})`; g.fillRect((i + (j % 2) / 2) * n / 16 + 1, j * n / 32 + 1, n / 16 - 2, n / 32 - 2); } blots(g, R, 40, n, ['60,56,50', '210,200,184'], .2, 20, 90); };
    const N = lo ? 512 : 1024, maps = (key, metres, draw) => ({ map: once(key + N, () => paint(N, N, metres, draw(false))), ...(lo ? {} : { bumpMap: once(key + 'b' + N, () => paint(N, N, metres, draw(true), false)) }) }), one = (key, metres, draw) => ({ map: once(key + N, () => paint(N, N, metres, draw)) });
    const M = {
      skin: m('#d9d8d2', .42, .25, { ...maps('cp-skin', 10.8, skin), bumpScale: .02 }), white: m('#d6d6d0', .45, .1), concrete: m('#a19d93', .92, 0, { ...maps('cp-cast', 8, cast), bumpScale: .05 }), pale: m('#b9b3a6', .9, 0, one('cp-roof', 9, roof)), roof: m('#aeaba2', .9, 0, one('cp-roof', 9, roof)), gravel: m('#9a948a', .97, 0, { ...maps('cp-gravel', 1.6, gravel), bumpScale: .03 }),
      tar: m('#77777a', .93, 0, { ...maps('cp-tar', 6, tar), bumpScale: .012 }), walk: m('#aaa597', .92, 0, one('cp-roof', 9, roof)), brick: m('#a08c7c', .92, 0, one('cp-paver', 3.2, paver)), deck: m('#8b8d8e', .82, .05, one('cp-roof', 9, roof)),
      grey: m('#585b5e', .5, .4), dark: m('#26282b', .72, .1), louvre: m('#7c7a72', .72, .15), black: m('#0c0d0f', .95), metal: m('#8c9094', .38, .7), line: m('#d8d6cc', .8), yellow: m('#c49a2c', .7), red: m('#7f231c', .6), wood: m('#7d5c3a', .8), box: m('#8f7a58', .92),
      glass: K.mat({ color: '#5f747c', vertexColors: true, side: T.DoubleSide, roughness: .07, metalness: .62, envMapIntensity: 1.15 }),
      pane: K.mat({ color: '#a9c0c4', vertexColors: true, roughness: .05, metalness: .35, transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.2 }),
      sky: K.mat({ color: '#2c3a44', vertexColors: true, side: T.DoubleSide, roughness: .12, metalness: .5 }), lamp: K.mat({ color: '#e8e2d0', vertexColors: true, roughness: .5, emissive: '#fff0cf', emissiveIntensity: .55 }), beacon: K.mat({ color: '#ff4030', vertexColors: true, emissive: '#ff2a18', emissiveIntensity: 1.4 }),
    };
    for (const n of ['tar', 'walk', 'brick']) { M[n].polygonOffset = true; M[n].polygonOffsetFactor = -1; M[n].polygonOffsetUnits = -2; } M.line.polygonOffset = M.yellow.polygonOffset = true; M.line.polygonOffsetFactor = M.yellow.polygonOffsetFactor = -3; M.line.polygonOffsetUnits = M.yellow.polygonOffsetUnits = -6;
    for (const n of ['pane', 'lamp', 'beacon', 'line', 'yellow', 'tar', 'walk', 'brick']) M[n].userData.light = true;             // (Pile.into: these throw no shadow)
    return M;
  }
  // The gathered parts, one mesh a finish. What lies flat on the ground throws no shadow (mats: light).
  function finish(k) { for (const [p, name, cast] of [[k.pile, 'Compound', true], [k.near, 'Compound fittings', false]]) if (p.L.size) for (const m of p.into(k.S, k.mats, name)) { if (!cast) m.castShadow = false; m.userData.keep = true; } k.pile = new Pile(); k.near = new Pile(); }
  // Marks what a piece added, so that a later film can find and break it
  const piece = (k, name, o, f) => { const at = {}; for (const [m, b] of k.pile.L) at[m] = b.p.length / 9; f(); const range = {}; for (const [m, b] of k.pile.L) if (b.p.length / 9 > (at[m] || 0)) range[m] = [at[m] || 0, b.p.length / 9]; k.all.push({ name, damage: o?.damage || 0, tris: range }); };

  // ---------------------------------------------------------------- the land
  const GREEN = { lawn: '#525c30', field: '#74703f', dry: '#928455', wood: '#33401f', far: '#3a4a27', shore: '#6d6a4c' };
  function ground(k) {
    const { S, P } = k, c = {}, C = V3(); for (const n in GREEN) c[n] = new T.Color(GREEN[n]);
    const lines = (a, b, u, v, step) => { const L = []; for (let x = u; x <= v + .01; x += step) L.push(x); let s = step; for (let x = v; x < b;) { s *= 1.24; x = min(b, x + s); L.push(x); } s = step; for (let x = u; x > a;) { s *= 1.24; x = max(a, x - s); L.unshift(x); } return L; };
    const st = k.lite ? 7 : 4, X = lines(-6400, 6400, -300, 384, st), Z = lines(-6400, 6400, -260, 330, st), nx = X.length, p = [], u = [], q = [], ix = [];
    const y = new Float32Array(nx * Z.length);
    Z.forEach((z, j) => X.forEach((x, i) => {
      const h = y[j * nx + i] = k.H(x, z); p.push(x, h, z); u.push(x, z);
      const e = k.clearing(x, z), mown = max(...k.lawns.map(l => edge(l, x, z))), v = fbm(x * .02, z * .02, 3, 3), w = fbm(x * .07 + 5, z * .07, 1, 2);
      C.copy(c.wood).lerp(c.far, sm(300, 900, hypot(x, z))); C.multiplyScalar(.8 + .5 * w);
      if (e > -8) { const t = sm(-8, 4, e), g = c.field.clone().lerp(c.dry, sm(.42, .66, v * .7 + w * .3)); if (mown > -4) g.lerp(c.lawn, sm(-4, 2, mown)); if (mown > 0 && hypot(x, z) < 420) { const w = min(k.road(x, z) - .4, k.path(x, z) - .2); g.lerp(c.dry, .55 * (1 - sm(0, 2.6, w)) * (.4 + .6 * noise(x * .3, z * .3, 6))); } C.lerp(g, t); }
      const l = k.lake(x, z); if (l > -9) C.lerp(c.shore, sm(-9, -2, l)); q.push(C.r, C.g, C.b);
    }));
    for (let j = 1; j < Z.length; j++) for (let i = 1; i < nx; i++) { const a = j * nx + i; if (cut(k, (X[i] + X[i - 1]) / 2, (Z[j] + Z[j - 1]) / 2)) continue; ix.push(a - nx - 1, a - 1, a - nx, a - nx, a - 1, a); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(q, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = K.ground.lawn('#808080', { worn: .3, tint: .7 }); m.color.setScalar(1.75); m.vertexColors = true; mowing(k, m); const o = new T.Mesh(g, m); o.receiveShadow = true; o.name = 'Grounds'; o.userData.keep = true; S.add(o); k.land = o; return o;
  }
  const V3 = () => new T.Color();
  // The mower's lines: bands 3.2 m wide, paler and darker by turns, along the hall on the lawns round it and across at the ends. A small picture of where the
  // lawns are says where they show, so that the ground needs no more corners than it has.
  function mowing(k, m) {
    const X = [-60, 60], W = 420, D = 320, n = 256, c = K.cv(n, n, g => { const im = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X[0] + (i + .5) / n * W, z = X[1] - 110 + (j + .5) / n * (D + 60), e = max(...k.lawns.map(l => edge(l, x, z))), q = (j * n + i) * 4; im.data[q] = 255 * sm(.5, 4, min(e, k.road(x, z), k.path(x, z), 9)); im.data[q + 1] = 255 * sm(.42, .58, noise(x * .012 + 3, z * .012, 5)); im.data[q + 3] = 255; } g.putImageData(im, 0, 0); }), t = K.tex(c, 1); t.encoding = T.LinearEncoding; t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '', h = k.P.hall.ry; m.onBeforeCompile = function (s, r) {
      was?.call(this, s, r); s.uniforms.cpMow = { value: t }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCpM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCpM = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D cpMow; varying vec2 vCpM;').replace('#include <roughnessmap_fragment>', `{ vec2 q = vec2((vCpM.x - ${X[0].toFixed(1)}) / ${W.toFixed(1)}, 1. - (vCpM.y - ${(X[1] - 110).toFixed(1)}) / ${(D + 60).toFixed(1)}); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { vec3 w = texture2D(cpMow, q).rgb; float a = dot(vCpM, vec2(${sin(h).toFixed(4)}, ${cos(h).toFixed(4)})), b = dot(vCpM, vec2(${cos(h).toFixed(4)}, ${(-sin(h)).toFixed(4)})), l = mix(a, b, step(.5, w.g)), d = fwidth(l) / 1.6, v = clamp(sin(l * ${(PI / 3.2).toFixed(4)}) / max(.25, d * 2.), -1., 1.) * (1. - smoothstep(.6, 1.6, d)); diffuseColor.rgb *= 1. + .13 * v * w.r; } }\n#include <roughnessmap_fragment>`);
    }; m.customProgramCacheKey = () => key + 'cp-mow';
  }
  // no ground under the deck, where the garage is
  const cut = (k, x, z) => { const [r, a] = k.fan(x, z), A = k.P.apron, [u] = k.uv(x, z); return u < -3 && r < A.r - 13 && a > A.a0 + .1 && a < A.a1 - .1; };

  // a flat band along a line, laid on the ground
  function band(k, m, L, w, lift = .035, { tint = 1, side = 0, from = 0, to = 1e9, pile = k.pile } = {}) {
    let run = 0; const at = i => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], pt = s => { const x = L[i][0] + n[0] * (side + s * w / 2), z = L[i][1] + n[1] * (side + s * w / 2); return [x, k.H(x, z) + lift, z]; }; return [pt(-1), pt(0), pt(1)]; };
    for (let i = 1; i < L.length; i++) { const d = hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); run += d; if (run < from || run - d > to) continue; const a = at(i - 1), b = at(i), t = typeof tint === 'function' ? tint(run) : tint; for (const s of [0, 1]) pile.quad(m, [a[s], a[s + 1], b[s + 1], b[s]].reverse(), t); }
  }
  function roads(k) {
    const { P } = k; k.roads.forEach((r, j) => {
      const seen = r.L.filter(p => hypot(p[0] - 60, p[1] - 40) < 900); band(k, 'walk', seen, r.w + .7, .03 + j * .002, { tint: .82 }); band(k, 'tar', seen, r.w, .06 + j * .004);
      if (r.mark) { for (const s of [-1, 1]) band(k, 'line', seen, .12, .085, { side: s * (r.w / 2 - .28), tint: .9 }); const D = smooth(seen, 1.5); for (let i = 0; i + 3 < D.length; i += 6) band(k, 'yellow', D.slice(i, i + 3), .12, .085); }
    });
    for (const r of k.paths) band(k, 'walk', r.L, r.w, .05);
    { const R = P.court, f = T.ShapeUtils.triangulateShape(R.map(p => new T.Vector2(...p)), []), y = 0; const lift = p => [p[0], k.H(...p) + .045, p[1]]; for (const t of f) { let [a, b, c] = t.map(i => R[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0) [b, c] = [c, b]; k.pile.tri('brick', [a, b, c].map(lift), [a, b, c]); } }
  }
  function hash(a, b = 0) { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - floor(q); }

  // Everything, in the order it is best built. o.but: names to leave out
  async function all(k, { but = [] } = {}) {
    const C = window.COMPOUND; for (const n of ['ground', 'roads', 'hall', 'apron', 'house', 'bridge', 'stores', 'pad', 'jets', 'things', 'lake', 'planting', 'woods']) if (!but.includes(n) && C[n]) { await C[n](k); await pause(); } k.finish(); await pause();
  }
  return { PLAN, site, ground, roads, all, piece, band, smooth, inside, edge, toLine, hash, pause, GREEN };
})();
