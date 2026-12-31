// 616 | Ant-Man and the toy railway (Ant-Man, 2015): the fight with Yellowjacket in Cassie Lang's bedroom, at the height of a man of 15 mm.
// This file only says who stands where, what light there is and where it is seen from. The room is scenes/bedroom.js (BEDROOM, an original room), the railway
// core/toyrail.js, the people core/cast-antman.js, the eye's size core/scale.js. On the site as `antmanBedroom`, with two views and one shot between them.
//
//   ANTMAN_BEDROOM.set = { light: 'evening' | 'day', train, lights }     before it is built: train: metres along the line of the engine's front; lights: 0..1, the string of lights
//   ANTMAN_BEDROOM.CAST       who stands where: { who, p: feet, ry, pose, size }. `who` is a function of ANTMAN; an empty slot there leaves the place empty here
//   ANTMAN_BEDROOM.VIEWS      small (15 mm) and room (a person at the door)
//
// ---------- said by the makers
//   The fight is on and around a toy train set; the room has toys scattered about and "little faerie lights up on the walls" (Alex Wuttke of Double Negative, AWN).
//   The train comes toward the camera; the carpet's single fibres are seen, and he pushes them aside as he runs; the toys have fingerprints and scuffs (Jake Morrison,
//   Movie Mom, 5 December 2015).
// ---------- judged here
//   That it is night. Where each of them stands, and that Ant-Man is running clear of the engine at this moment. His height, 15 mm. Where the lights hang.
//   The pin on the map: the film puts the house in San Francisco at an address that does not exist; it was filmed at a private house in Atlanta.
// ---------- not as in the film
//   Yellowjacket is an empty slot (ANTMAN.slots.yellowjacket): his place is on the rails, facing the engine. The train is an original toy, not the film's, which is a
//   maker's own character. The room's plan, colours and furniture are this site's. Cassie and Paxton are not shown.
(() => {
  'use strict';
  const T = THREE, { PI, sin } = Math, H = PI / 2, P = BEDROOM.places, SMALL = .015;
  const CAST = [
    { who: 'antman', p: [.146, null, .5385], ry: H - .75, pose: 'run', size: SMALL },      // on the ramp of the crossing; null: on whatever is under him
    { who: 'yellowjacket', p: P.rails.p, ry: P.rails.ry, pose: 'fight', size: SMALL },
  ];
  const VIEWS = {
    small: { p: [.1835, .0192, .5705], t: [.101, .0275, .5185], fov: 52, scale: { size: SMALL, focus: .049, aperture: 16, floor: .0125 }, tall: { p: [.186, .0195, .574], t: [.112, .0285, .5215], fov: 66 } },
    room: { p: [1.62, 1.42, 1.6], t: [-.1, .44, -.2], fov: 60, scale: { size: 1.7 }, tall: { p: [1.74, 1.5, 1.66], t: [.08, .2, .16], fov: 64 } },
  };
  const API = window.ANTMAN_BEDROOM = { set: { light: 'evening', train: .415, lights: 1 }, CAST, VIEWS };
  const view = id => { const v = VIEWS[id]; return { ...v, ...(innerWidth < innerHeight * .8 && v.tall) }; };

  // A string of small warm lights along the wall over the bed, hung from pins, sagging between them.
  function string(parent, bright) {
    const N = 7, x0 = -2.05, x1 = 1.35, z = -1.878, y = 1.93, pts = [], bulbs = [], at = u => { const s = u * (N - 1), k = s % 1; return new T.Vector3(x0 + (x1 - x0) * u, y - .13 * sin(k * PI) - .015 * sin(s * 5), z); };
    for (let i = 0; i <= 120; i++) pts.push(at(i / 120)); for (let i = 1; i < 42; i++) bulbs.push(at(i / 42));
    const wire = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 240, .0011, 5), K.mat({ color: '#2e4632', roughness: .6 })); parent.add(wire);
    const glass = K.mat({ color: '#ffe2b0', emissive: '#ffae52', emissiveIntensity: 9 * bright, roughness: .3 }), I = new T.InstancedMesh(new T.SphereGeometry(.0056, 10, 8).scale(1, 1.7, 1), glass, bulbs.length), m = new T.Matrix4();
    bulbs.forEach((b, i) => I.setMatrixAt(i, m.makeTranslation(b.x, b.y - .009, b.z + .003))); I.userData.keepSmall = true; parent.add(I);
    if (bright) for (const x of [-1.2, .5]) { const l = new T.PointLight('#ffb060', .5 * bright, 2.6, 1.8); l.position.set(x, y - .12, z + .16); parent.add(l); }
  }

  // The height of the ground under a place: the first thing met from just above it.
  function ground(root, x, z, from = .03) { root.updateWorldMatrix(true, true); const hit = new T.Raycaster(new T.Vector3(x, from, z), new T.Vector3(0, -1, 0), 0, from + .01).intersectObject(root, true).find(h => h.object.visible); return hit ? hit.point.y : 0; }
  // A film light for him alone: he is dark, and the lamp of the room stands behind the engine.
  function fill(parent, [x, y, z]) { const l = new T.PointLight('#ffd9a8', .011, .22, 2); l.position.set(x + .05, y + .042, z + .012); parent.add(l); }

  SC.antmanBedroom = {
    at: [37.748, -122.467], r: 600, sky: 0, bare: true, away: true, still: 0, building: "Building Cassie's room",
    async build(S) {
      const s = API.set, v = view('small'); S.key ||= 'antmanBedroom'; S.opening = false;
      SCALE.use(S, v.scale); S.cam = { p: v.p, t: v.t, fov: v.fov }; S.camPlanned = true; S.swing = 0; S.spin = 0;
      const room = await BEDROOM.build(S, { light: s.light, at: s.train }); S.bedroom = room; string(room.group, s.light === 'evening' ? s.lights : 0);
      S.people = {}; for (const c of CAST) { const y = c.p[1] ?? ground(room.group, c.p[0], c.p[2]), f = ANTMAN[c.who](S, c.p[0], c.p[2], { y, ry: c.ry, pose: c.pose, size: c.size, lod: 0 }); if (!f) continue; S.people[c.who] = f; SCALE.fine(f); if (c.who === 'antman') fill(room.group, [c.p[0], y, c.p[2]]); }
    },
    points: () => [{ id: '', name: 'On the carpet' }, { id: 'room', name: 'The whole room', ...view('room'), glide: true, secs: 5 }],
  };
})();
