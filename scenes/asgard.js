// 616 | Asgard, as in Thor (2011): the golden city at the head of its bay, the mountains round it, the sea that pours off the edge of
// the world, the bridge of crystal, and the Observatory at its end. An environment only: nobody stands in it, and no event is set in it.
// It has no entry in pages/data.js, so visitors do not see it. It opens on dev/asgard.html.
//
// Files: core/crystal.js (the crystal and the bridge's breaking, for any scene), scenes/asgard-world.js (sky, land, sea, falls, mist),
// scenes/asgard-city.js (buildings), and this one: what stands where.
//
// Metres, +y up. The sea is y = 0 and the bridge's deck y = 16. The deck starts 6 m in front of the gate at the origin and runs along +z
// to the Observatory; the city is behind the gate (-z). It faces +z, as a figure does.
//
// ---------- the layout
//   ASGARD.LAYOUT() gives a fresh copy of the default. Set ASGARD.layout, before the scene is built, to what should differ:
//     ASGARD.layout = {
//       bridge: { glow: 1.6, material: { flow: { speed: 20 } } },
//       broken: { at: 1350, severity: 1, spread: 16, fall: 1, moment: 1.6 },
//       props:  [{ id: 'lamp-1', type: 'crystals', x: 12, z: -30, options: { height: 6 } },      a new id adds one
//                { id: 'palace', options: { height: 480 } },                                     a known id changes that one
//                { id: 'gate', remove: true }],                                                  and this takes it out
//       slots:  { bridgeMiddle: { figure: () => someObject3D } },
//     };
//   A function works too: ASGARD.layout = l => { l.props = l.props.filter(...); return l; }.
//
//   props  [{ id, type, x, z, y?, ry?, scale?, options? }]   y is the height of the ground at x, z unless given. ry turns it about y, radians.
//     type          options
//     city          { seed, count }              the terraces and everything on them, about their middle
//     palace        { height, wide, deep, seed }
//     gate          { height, width, reach, down }       the two walls that rise to the bridge. width: half the gap; reach: how far each one goes
//     observatory   { lean, mast, light }        lean tips the spire toward space, radians. It stands on, and falls with, the bridge's far end
//     pylon         { width, down, height }      a pair of claws the bridge runs between. A pair on the deck's line falls with its segment
//     spire dome steps shell hall blades block terrace tree      { height, seed }      single buildings, and a tree
//     floating      { height, seed }             drums that hang in the air. Give it a y
//     crystals      { n, height, spread, seed, material }     a cluster of crystals; material as in core/crystal.js
//     rock          { radius, tall, seed }
//     waterfall     { drop, width }              y is its lip. With `run` (metres) in place of drop it follows the ground downhill from x, z instead
//     mist          { size, strength, flat, warm }
//   slots  { name: { x, z, y?, ry?, pitch?, bank?, scale?, figure } }   an empty place for a figure, named by where it is. figure is null (empty) or a function
//     (scene) that returns a THREE.Object3D, or a promise of one: metres, +y up, front to +z, origin on the ground between its feet. On the deck, a
//     slot may say `along` (metres from the bridge's start) and `across` in place of x and z. A figure on a segment that falls goes with it.
//   bridge { length, width, depth, cell, segment, lip, glow, material }    its crystal: material as in core/crystal.js
//   broken { at, severity, spread, fall, moment }                     as span().break() in core/crystal.js. severity 0: whole
//   bifrost { strength, to, colour, colour2, radius }                 0 (as it comes): nothing. Above 0: a beam from the round opening to `to`, and lightning from
//                                       the stand into the dome (core/effects-bolt.js). It hangs from the Observatory
//   light  { day, sun, colour, strength, sky, look }     day 0 (as it comes): the evening of Thor (2011) under the stars. 1: broad day, as in The Dark World
//                                       (2013). sun: where it stands; strength, sky: how strong it and the light from all round are; look: changes to S._look
//   before(ctx), after(ctx)             functions of a file that builds on this one: before the city's buildings are made into one mesh, and once
//                                       everything stands (scenes/asgard-war.js). ASGARD.types[name] = (ctx, options, place, at) => ... adds a type of prop
//   An unknown type or a bad entry is reported once in the console and left out; the rest still builds.
//
// ---------- once it is built (S.asgard)
//   S.asgard.deckAt(along, across, t)   { position, heading, whole, fallen, matrix } for any place on the deck; also ASGARD.deckAt(along, across) for the
//                                       whole bridge without a scene
//   S.asgard.break({ ... })             breaks it somewhere else, or mends it ({ severity: 0 }), without building anything again
//   S.asgard.bridge                     the span; .set({ glow, flow, ... }) changes its light
//   S.asgard.ground(x, z)               the height of the ground, deck, stairs and terraces
//
// ---------- what comes from the film, and what is filled in
//   Seen in stills of Thor (2011): the palace of golden pipes; the wide low skyline with towers in groups, lawns between them and snow peaks behind; the
//   building that hangs in the air beside the palace; the two golden walls that sweep out from the bridge to the shore; claws in pairs along the bridge; the
//   deck of long thin bars of light, and its torn end over the falls; the smooth dome with its solid spire, round opening and row of lobes; its walls
//   of spoked wheels, dark ring steps, lit drum and stand; the sea running over the edge; the red and gold, and blue-green, clouds of stars.
//   Filled in: every distance and height, the plan of the streets, what each building is, the shape under the edge, the number of claws, and where the
//   beam leaves the Observatory. In the film the broken end hangs out past the falls; here the Observatory stands on the lip, so the break is just short of it.
//
// ---------- what is missing. Nobody is in the scene; every slot is empty. Models named here are Avengers-era (2012) and would need the 2011 clothes.
//   in the film                          slot meant for it                      in the repository                    still to be made
//   Heimdall, with his sword             observatoryCentre, observatoryDoor     -                                    figure, armour, horned helmet, sword
//   Thor                                 bridgeFar, bridgeMiddle                CH.figure 'thor' (core/characters)   2011 armour. Mjolnir: the hammer crater's own branch, and scenes/ultron.js
//   Loki                                 bridgeFarFacing, observatoryWindow     CH.figure 'loki' (core/characters)   2011 armour, Odin's spear
//   Odin                                 bridgeEnd, observatoryLeft             -                                    figure, armour, eye patch, spear
//   Sif, Volstagg, Hogun, Fandral        bridgeStart, bridgeNear, middle L/R    -                                    four figures
//   the palace guard                     cityGate, left and right, palaceStairs -                                    figure, helmet, shield, spear
//   Laufey and the Frost Giants          observatoryDoor, observatoryRight      -                                    figures
//   the riders' horses                   bridgeNear                             -                                    model
//   ice over the Observatory's stand     (the prop would be new)                -                                    ice that grows from the Casket
//   the hall of giant statues, the throne room, the vault                       -                                    places in the city that are not built
(() => {
  'use strict';
  const T = THREE, W = ASGARD_WORLD, A = ASGARD_CITY, { PI, hypot, abs, min, max, sin, cos } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const DECK = 16, START = 6, OBS = 42;   // the deck's height, where it starts, how far beyond its end the middle of the Observatory is

  const LAYOUT = () => {
    const length = 1400, end = START + length + OBS, props = [
      { id: 'city', type: 'city', x: W.CITY[0], z: W.CITY[1], y: 0, options: { seed: 616, count: 430 } },
      { id: 'palace', type: 'palace', x: W.CITY[0], z: W.CITY[1], options: { height: 560 } },
      { id: 'gate', type: 'gate', x: 0, z: -3 },
      { id: 'observatory', type: 'observatory', x: 0, z: end, y: DECK },
      ...Array.from({ length: 7 }, (_, i) => ({ id: `pylon-${i + 1}`, type: 'pylon', x: 0, z: START + 130 + i * 194, y: DECK })),
      { id: 'floating', type: 'floating', x: 455, z: -470, y: 215, options: { height: 175, seed: 9 } },
      // the crag the Observatory stands on, and rock along the lip to both sides of it
      ...[[0, -44, 0, 46, 1.0, 3], [-46, -26, 14, 30, 1.2, 4], [47, -27, 12, 31, 1.2, 5], [-33, -16, -36, 19, .9, 6], [35, -17, -35, 20, .9, 7], [-22, -50, 42, 34, 1.7, 8], [26, -56, 40, 36, 1.7, 9], [-68, -24, 14, 20, 1.6, 10], [71, -26, 10, 22, 1.6, 11], [-55, -9, -20, 12, .9, 12], [58, -8, -24, 11, .9, 13], [-88, -20, 6, 13, 1.7, 14], [92, -18, 4, 14, 1.6, 15], [-164, -22, -2, 19, 1.5, 16], [-181, -24, -4, 16, 1.6, 17], [-150, -17, 0, 12, 1.5, 18], [-173, -9, -14, 11, 1, 19], [-84, -3, -34, 6, .9, 20], [-196, -14, -8, 10, 1.4, 21], [-140, -14, 2, 8, 1.6, 22]].map(([x, y, z, radius, tall, seed], i) => ({ id: `crag-${i + 1}`, type: 'rock', x, y, z: end + z, options: { radius, tall, seed } })),
      ...[[-92, 4, 9, 22], [84, 2, 11, 23], [-128, -26, 14, 24], [122, -34, 13, 25], [-66, 16, 6, 26], [61, 18, 5, 27], [-190, -60, 20, 28], [186, -80, 22, 29]].map(([x, z, radius, seed], i) => ({ id: `shore-${i + 1}`, type: 'rock', x, y: -1, z, options: { radius, tall: .8, seed } })),
    ];
    // falls from the terraces into the bay and off the mountains
    [[-.42, 13], [.40, 15], [-.66, 10], [.70, 12], [-.24, 7], [.26, 8]].forEach(([a, width], i) => props.push({ id: `fall-city-${i + 1}`, type: 'waterfall', x: W.CITY[0] + sin(a) * 564.6, z: W.CITY[1] + cos(a) * 564.6, y: 22, ry: a, options: { drop: 24, width } }));
    [[-784, 78, 13], [-1048, 158, 11], [-1098, -131, 12], [1093, 98, 13], [1332, 227, 11], [1205, -187, 12]].forEach(([x, z, width], i) => props.push({ id: `fall-mountain-${i + 1}`, type: 'waterfall', x, z, options: { run: 900, width } }));
    const slot = (along, across, turn = 0) => ({ along, across, ry: turn, figure: null }), at = (x, z, ry = 0, y) => ({ x, z, ry, ...(y == null ? {} : { y }), figure: null });
    return {
      light: { day: 0, sun: [.74, .46, -.34], colour: '#ffeacb', strength: 3.1, sky: .44 },
      bridge: { length, width: 14, depth: 2.4, cell: 3.1, segment: 20, lip: .007, glow: 1.25, material: { color: '#d5ebf7', spectrum: ['#ff7a6a', '#ffc27a', '#4fd6c8', '#5a8cff', '#c66bff', '#ff9a4a'], facet: .8, grain: 7, cut: .17, clarity: .62, depth: 3.2, rough: .11, flow: { speed: 14, scale: 1.1, spread: 26, pulse: .55 } } },
      bifrost: { strength: 0, to: [60, 210, 2600], colour: '#ffd7a6', colour2: '#8fc4ff', radius: 1.7 },
      broken: { at: 1350, severity: 0, spread: 15, fall: 0, moment: 1.6 },
      props,
      slots: {
        cityGate: at(0, -14), cityGateLeft: at(-9, -20), cityGateRight: at(9, -20), palaceStairs: at(0, W.CITY[1] + 234, 0),
        bridgeStart: slot(20, 0), bridgeNear: slot(300, 0), bridgeMiddle: slot(700, 0), bridgeMiddleLeft: slot(694, 4, .25), bridgeMiddleRight: slot(694, -4, -.25), bridgeFar: slot(1130, 0), bridgeFarFacing: slot(1142, 0, PI), bridgeEnd: slot(1385, 0),
        observatoryDoor: at(0, end - 22, 0, DECK), observatoryCentre: at(0, end - 2.1, PI), observatoryLeft: at(14.2, end + 2, -PI / 2), observatoryRight: at(-14.2, end + 2, PI / 2), observatoryWindow: at(0, end + 21, PI),
      },
    };
  };

  const told = new Set(), bad = (what, why) => { const k = what + why; if (!told.has(k)) { told.add(k); console.error(`Asgard layout: ${what} ${why}. It is left out.`); } };
  const num = v => typeof v === 'number' && isFinite(v);
  // The default with the override on it.
  function layoutOf(over) {
    const L = LAYOUT(); if (!over) return L; if (typeof over === 'function') return over(L) || L;
    const mix = (a, b) => ({ ...a, ...b, ...(a?.material || b?.material ? { material: { ...a?.material, ...b?.material, flow: { ...a?.material?.flow, ...b?.material?.flow } } } : {}) });
    if (over.bridge) L.bridge = mix(L.bridge, over.bridge); if (over.broken) L.broken = { ...L.broken, ...over.broken }; if (over.bifrost) L.bifrost = { ...L.bifrost, ...over.bifrost }; if (over.light) L.light = { ...L.light, ...over.light }; for (const k of ['before', 'after']) if (over[k]) L[k] = over[k];
    if (over.props) if (!Array.isArray(over.props)) bad('props', 'is not a list'); else for (const q of over.props) { if (!q || typeof q !== 'object' || !q.id) { bad('a prop', 'has no id'); continue; } const i = L.props.findIndex(p => p.id === q.id); if (q.remove) { if (i >= 0) L.props.splice(i, 1); else bad(`prop "${q.id}"`, 'is to be removed but is not there'); } else if (i >= 0) L.props[i] = { ...L.props[i], ...q, options: { ...L.props[i].options, ...q.options } }; else L.props.push(q); }
    if (over.slots) for (const k in over.slots) { if (over.slots[k] === null) delete L.slots[k]; else L.slots[k] = { ...(L.slots[k] || { figure: null }), ...over.slots[k] }; }
    return L;
  }

  // ---------- how high the ground is
  const groundOf = L => (x, z) => {
    const end = START + L.bridge.length + OBS, r = hypot(x, z - end); if (abs(x) <= L.bridge.width / 2 && z >= START && z <= START + L.bridge.length + 1) return DECK;
    if (r < 43) return DECK + (r < 25 ? A.obsFloor(x, z - end) : .03);
    const c = hypot(x - W.CITY[0], z - W.CITY[1]), dz = z - W.CITY[1]; if (hypot(x, z + 57) < 65.5 && c > A.TIERS[0][0] + 12) return DECK;
    if (abs(x) < 19 && dz > 0) for (let i = 0; i < 4; i++) { const [R, y] = A.TIERS[i], y0 = i ? A.TIERS[i - 1][1] : DECK, run = (y - y0) * 2.1; if (dz > R - 1 && dz < R - 1 + run) { const n = Math.round((y - y0) / .7); return y0 + Math.ceil((1 - (dz - R + 1) / run) * n) / n * (y - y0); } }
    return c < A.TIERS[0][0] ? A.tierY(c) : hypot(x, z + 57) < 65.5 ? DECK : max(0, W.land(x, z));
  };
  const deckAt = (along, across = 0, L = LAYOUT()) => ({ position: V(across, DECK, START + along), heading: 0, whole: along >= 0 && along <= L.bridge.length && abs(across) <= L.bridge.width / 2, fallen: false });

  // ---------- where to look from. The far side of the scene is out in space, so a camera may stand off the edge.
  const SHOTS = {
    main: { name: 'From off the edge', p: [238, 98, 1850], t: [-20, 116, 640], fov: 40, tall: { p: [90, 96, 1790], t: [-80, 120, 640], fov: 56 }, orbit: [-1.1, 1.1] },
    city: { name: 'The city', p: [306, 128, 262], t: [6, 214, -640], fov: 42, orbit: [-.95, .95], tall: { p: [200, 128, 420], t: [0, 230, -640], fov: 60 } },
    bridge: { name: 'On the deck', p: [3.4, DECK + 1.75, 566], t: [-2.2, DECK + 9.4, 470], fov: 50, near: .15, orbit: [-1, 1] },
    deck: { name: 'The crystal', p: [4.6, DECK + 1.5, 712], t: [.2, DECK - .6, 702.5], fov: 44, near: .08 },
    break: { name: 'The break', p: [-52, 50, 1296], t: [6, 9, 1366], fov: 52, near: .3 },
    span: { name: 'The far span', p: [-190, 60, 1240], t: [6, 14, 1400], fov: 44, near: .5 },
    observatory: { name: 'The Observatory', p: [-88, 40, 1348], t: [2, 32, 1440], fov: 48, near: .5, orbit: [-1.4, 1.4] },
    edge: { name: 'The falls', p: [172, -28, 1640], t: [-28, -14, 1452], fov: 46, near: 1, floor: -900 },
    inside: { name: 'Inside it', p: [8.4, DECK + 3.4, 1464], t: [-2.4, DECK + 5.2, 1436], fov: 70, near: .1, orbit: [-.35, .35] },
    window: { name: 'Its window', p: [-3.0, DECK + 2.3, 1433.5], t: [.6, DECK + 5.6, 1474], fov: 62, near: .1, orbit: [-.35, .35] },
    gate: { name: 'The gate', p: [-4.4, DECK + 1.8, 78], t: [1.6, DECK + 21, -30], fov: 62, near: .15 },
    wings: { name: 'Over the gate', p: [205, 128, 210], t: [-34, 6, -46], fov: 48, near: 1, orbit: [-.9, .9] },
    palace: { name: 'Over the city', p: [-420, 392, -980], t: [70, 130, 300], fov: 46, orbit: [-.7, .7] },
    under: { name: 'From below', p: [900, -420, 3900], t: [-60, -330, -200], fov: 44, near: 5, floor: -3000 },
  };

  // o: what another scene on the same ground changes. { key, year, layout, shots, shot }: its own key, year and cameras, and its own layout in
  // place of ASGARD.layout (scenes/asgard-attack.js). Without it this is Asgard as in Thor (2011).
  async function build(S, o = {}) {
    const pause = SC._h?.pause || (async () => {}), L = layoutOf(o.layout || (o.key ? null : window.ASGARD.layout)), lite = W.lite(), views = o.shots || SHOTS, shot = views[o.shot || window.ASGARD.shot] || views.main, tall = innerWidth < innerHeight * .8 && shot.tall, cam = { ...shot, ...(tall || {}) }, raised = [], base = groundOf(L), ground = (x, z) => { let y = base(x, z); for (const f of raised) y = max(y, f(x, z) ?? -99); return y; }, day = clamp(L.light.day || 0, 0, 1), sunAt = day ? V(...L.light.sun).normalize() : W.SUN;
    S.year = o.year || 2011; S.key = o.key || 'asgard'; S.anchors = S.anchors || {}; S.exposure = 1; S.near = shot.near || 1; S.far = 14000; S.lookOwn = S.skyOwn = true; S.lookAs = 'golden'; S.noBatch = true; S.still = S.still ?? 8; S.stillFrom = S.still;
    // In linear light, with a wide soft bloom that only the light in the crystal, the sun and the hottest gold reach.
    S._look = { name: 'golden', soft: .05, blob: 0, glow: 0, env: 1, air: 0, ao: .95, bloom: [.34, 1.9], grade: { sat: 1.06, con: 1.05, gain: [1.01, 1, .99], lift: [.004, .004, .012] }, vig: .24 };
    if (day) S._look = { ...S._look, bloom: [.26, 2.4], grade: { sat: .98, con: 1.09, gain: [1.0, 1, 1.0], lift: [.004, .006, .010] }, ...L.light.look };
    S.scene.fog = null; W.sky(S, { day, sun: sunAt }); { const prev = S.cull; S.cull = c => { prev?.(c); W.DAY.value = day; }; W.DAY.value = day; }
    const sun = K.lamp.far('fill', day ? L.light.colour : '#ffbe80', day ? L.light.strength : 3.1); sun.target.position.set(0, 0, 600); sun.position.copy(sunAt).multiplyScalar(2000).add(sun.target.position); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); S.add(sun, sun.target); S.sunLight = sun; S.sunSize = 520;
    const sky = day ? K.lamp.round('fill', '#8fb4e0', '#5a5348', L.light.sky) : K.lamp.round('fill', '#6f8fbd', '#3a3530', .42); S.add(sky); S.hemiLight = sky; S.shadowSpan = 26;
    { const prev = S.cull; S.cull = c => { prev?.(c); const f = S._fit; if (f && f.max !== 1500) { f.max = 1500; f.reach = 1900; f.r = 0; } }; }   // the city's own shadows, from as far off as this is seen

    W.terrain(S); await pause(); W.sea(S); await pause(); W.edgeFalls(S); await pause();

    // ---------- the bridge
    const { length, width, depth, cell, segment, material, glow } = L.bridge, bridge = CRYSTAL.span(S, { length, width, depth, cell, segment, lip: L.bridge.lip, water: -DECK, brink: 1478 - START, air: W.AIR, material: { ...material, glow } });
    bridge.group.position.set(0, DECK, START); S.add(bridge.group); await pause();
    const onDeck = (x, z) => abs(x) <= width / 2 && z >= START && z <= START + length, far = [];

    // ---------- the props
    const B = A.kit(), rocks = [], falls = [], mists = [], pylons = [], loose = [], seen = new Set(), ctx = { S, L, B, A, W, V, ground, raised, rocks, falls, mists, loose, lite, DECK, START, bad, taken: null, cam };
    const MAKE = {
      city: (o, p) => { at(p, () => { ctx.taken = A.city(B, o).map(q => [q[0] + p.x, q[1] + p.z, ...q.slice(2)]); }); }, palace: (o, p) => { at(p, () => A.palace(B, o)); }, gate: (o, p) => { at(p, () => A.gate(B, o)); },
      observatory: (o, p) => { const g = A.observatory(o); place(g, p); S.add(g); far.push(g); }, pylon: (o, p) => { pylons.push([p, o]); },
      crystals: (o, p) => { const m = CRYSTAL.material({ facet: (o.height || 5) * .16, depth: (o.height || 5) * .2, glow: .9, clarity: .7, flat: true, rough: .08, ...o.material, flow: { dir: [0, 1, 0], speed: 2.4, scale: (o.height || 5) * .16, spread: (o.height || 5) * 1.3, pulse: .5, ...o.material?.flow } }, null, W.AIR), g = new T.Mesh(CRYSTAL.cluster({ height: 5, ...o }), m); g.castShadow = g.receiveShadow = true; g.userData.keep = true; place(g, p); S.add(g); loose.push(m); },
      rock: (o, p) => { rocks.push([p.x, p.y, p.z, (o.radius || 5) * p.scale, o.tall ?? 1, o.seed ?? 1]); }, waterfall: (o, p) => { falls.push({ x: p.x, z: p.z, y: p.y, ry: p.ry, run: o.run, drop: (o.drop || 40) * p.scale, width: (o.width || 10) * p.scale }); },
      mist: (o, p) => { mists.push([p.x, p.y, p.z, (o.size || 60) * p.scale, o.strength ?? .4, o.flat ?? .5, o.warm ?? .5]); },
    };
    for (const k of A.kinds.concat('tree')) MAKE[k] = (o, p) => at(p, () => A.single(B, k, o));
    const at = (p, f) => { B.push(p.x, p.y, p.z, p.ry, p.scale); f(); B.pop(); }, place = (g, p) => { g.position.set(p.x, p.y, p.z); g.rotation.y = p.ry; g.scale.setScalar(p.scale); };
    for (const k in window.ASGARD.types) MAKE[k] ??= (o, p) => window.ASGARD.types[k](ctx, o, p, f => at(p, f));   // kinds of prop another file brings
    for (const q of L.props) {
      const what = `prop "${q?.id ?? '?'}"`; if (!q || !q.id) { bad('a prop', 'has no id'); continue; } if (seen.has(q.id)) { bad(what, 'has an id that is already taken'); continue; } seen.add(q.id);
      if (!MAKE[q.type]) { bad(what, `has a type nobody knows, "${q.type}"`); continue; } if (!num(q.x) || !num(q.z) || [q.y, q.ry, q.scale].some(v => v !== undefined && !num(v))) { bad(what, 'has a place that is not made of numbers'); continue; }
      try { MAKE[q.type](q.options || {}, { x: q.x, z: q.z, y: q.y ?? ground(q.x, q.z), ry: q.ry || 0, scale: q.scale ?? 1 }); } catch (e) { bad(what, `could not be built (${e.message})`); } await pause();
    }
    if (typeof L.before === 'function') { L.before(ctx); await pause(); }   // everything is standing: the last word on the city's one mesh
    if (B.p.length) S.add(A.mesh(B, 'City')); await pause();
    if (rocks.length) W.rocks(S, rocks); await pause();

    // The pylons on the bridge's line go down with their segments; any others just stand.
    if (pylons.length) {
      const by = new Map(); for (const [p, o] of pylons) { const k = JSON.stringify(o); if (!by.has(k)) by.set(k, []); by.get(k).push([p, o]); }
      for (const list of by.values()) { const k = A.kit(); A.pylon(k, { width, down: DECK + 10, ...list[0][1] }); const m = new T.InstancedMesh(k.geometry(), A.material(), list.length); m.name = 'Pylons'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = true; S.add(m);
        const base = list.map(([p]) => new T.Matrix4().compose(V(p.x, p.y, p.z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), p.ry), V(p.scale, p.scale, p.scale))), M = new T.Matrix4(), D = new T.Matrix4().makeTranslation(0, DECK, START), Di = D.clone().invert();
        bridge.after(tau => { list.forEach(([p], i) => { M.copy(base[i]); if (onDeck(p.x, p.z) && bridge.broken) { const along = p.z - START, gone = abs(along - bridge.broken.at) < bridge.broken.gap, s = Math.min(bridge.segments - 1, Math.floor(along / length * bridge.segments)), m2 = D.clone().multiply(bridge.segment(s)).multiply(Di); if (gone) { const f = max(0, tau - .35); m2.premultiply(new T.Matrix4().makeTranslation(0, max(-34, -.5 * 9.81 * f * f), 0)).multiply(new T.Matrix4().makeTranslation(0, 0, p.z)).multiply(new T.Matrix4().makeRotationX(min(.5, f * .3))).multiply(new T.Matrix4().makeTranslation(0, 0, -p.z)); } M.premultiply(m2); } m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; }); }
    }
    // The Observatory: once the last of the bridge has let go it tips over the edge, and slides after it.
    const tip = far.map(g => ({ g, m: g.matrix.clone(), p: g.position.clone(), q: g.quaternion.clone() })), tipped = new T.Matrix4();
    const slide = () => { const b = bridge.broken, T_ = b && b.fall > 0 ? max(0, bridge.coming() - (length - b.at) / 95 - .5) : 0, w = min(1.5, .058 * T_ * T_), y = -2.6 * max(0, T_ - 1.2) ** 2, z = 5 * max(0, T_ - .7) ** 1.3; return tipped.makeTranslation(0, y, z).multiply(new T.Matrix4().makeTranslation(0, DECK - 14, START + length + OBS + 34)).multiply(new T.Matrix4().makeRotationX(w)).multiply(new T.Matrix4().makeTranslation(0, 14 - DECK, -(START + length + OBS + 34))); };
    bridge.after(() => { const M = slide(), v = V(), q = new T.Quaternion(), s = V(); M.decompose(v, q, s); for (const o of tip) { o.g.position.copy(o.p).applyMatrix4(M); o.g.quaternion.copy(q).multiply(o.q); } });
    if (loose.length) CRYSTAL.drive(S, ...loose);

    // ---------- the way opened: a beam from the round opening out into space, and lightning from the stand up into the dome. Nothing is made unless asked for
    const way = L.bifrost, hall = far[0]; if (way && way.strength > 0) { if (!window.EFFECTS || !EFFECTS.plasma || !hall) bad('bifrost', 'needs core/effects.js, core/effects-bolt.js and an Observatory'); else { hall.updateMatrixWorld(true); const to = hall.worldToLocal(V(0, 0, 0).set(...way.to)).toArray(), k = min(2, way.strength);
      EFFECTS.plasma(S, { parent: hall, position: [0, 5.4, 24], to, radius: way.radius, colour: way.colour, colour2: way.colour2, strands: 6, flow: 1.6, hit: false, intensity: k, lights: 0, seed: 5 });
      for (const [x, y, z, seed] of [[9, 25, -9, 3], [-11, 21, 5, 8], [2, 28, 9, 14]]) EFFECTS.lightning(S, { parent: hall, position: [0, 2.3, 0], to: [x, y, z], colour: '#a9cbff', forks: 1.3, hit: false, intensity: k * .8, lights: seed === 3 ? 1 : 0, seed }); } }

    // ---------- water in the air: along the foot of the falls, over the lip, round the city's feet and in the valleys
    const R = K.rng(4242), edge = (a, out, y) => { const r = W.rim(a) + out; return [W.CITY[0] + sin(a) * r, y, W.CITY[1] + cos(a) * r]; };
    for (let i = 0; i < (lite ? 40 : 96); i++) { const a = (R() - .5) * 2.2, d = R(); mists.push([...edge(a, 30 + 60 * d, -8 - 470 * d), 40 + 120 * d + 30 * R(), .20 + .24 * d, .8, .55 * (1 - d)]); }
    for (let i = 0; i < (lite ? 16 : 40); i++) { const a = (R() - .5) * .34; mists.push([...edge(a, -8 + 26 * R(), 4 + 9 * R()), 16 + 22 * R(), .26, .5, .7]); }
    for (let i = 0; i < (lite ? 20 : 54); i++) { const a = (R() - .5) * 2.4, r = 566 + 70 * R(); mists.push([W.CITY[0] + sin(a) * r, 6 + 12 * R(), W.CITY[1] + cos(a) * r, 34 + 46 * R(), day ? .055 : .17, .34, .75]); }
    for (let i = 0; i < (lite ? 24 : 72); i++) { const a = (R() < .5 ? -1 : 1) * (.72 + 1.7 * R()), r = 800 + 1050 * R(), x = W.CITY[0] + sin(a) * r, z = W.CITY[1] + cos(a) * r, h = max(0, W.land(x, z)); mists.push([x, h + 25 + 60 * R(), z, 130 + 170 * R(), .26 + .16 * R(), .26, .7]); }
    for (const f of falls) if (!f.run) mists.push([f.x + sin(f.ry) * 7, f.y - f.drop + 3, f.z + cos(f.ry) * 7, f.width * .9 + 5, .4, .55, .7]);
    if (falls.length) W.falls(S, falls); W.mist(S, mists);
    if (!day) W.shafts(S, [[-120, 20, -330, 900, 70, .085], [160, 30, -470, 1000, 95, .075], [-300, 10, 60, 900, 60, .07], [330, 60, -250, 900, 80, .06], [-40, 0, 620, 1000, 55, .05], [70, 0, 1330, 700, 34, .06], [-90, 0, 1430, 600, 26, .065]]); await pause();

    // ---------- the empty places
    const slots = {};
    for (const [name, s] of Object.entries(L.slots)) {
      const deck = num(s?.along), x = deck ? s.across || 0 : s?.x, z = deck ? START + s.along : s?.z; if (!num(x) || !num(z)) { bad(`slot "${name}"`, 'has no place'); continue; }
      const f = new T.Group(); f.name = 'slot ' + name; const y = s.y ?? ground(x, z); slots[name] = { x, y, z, ry: s.ry || 0, frame: f, filled: false }; f.userData.keep = f.userData.dynamic = true;
      if (onDeck(x, z) && s.y == null) { f.position.set(x, 0, z - START); bridge.carry(f, z - START); if (bridge.settings && L.broken.severity > .25 && s.figure && !(abs(z - START - L.broken.at) > L.broken.spread * 1.2)) console.warn(`Asgard: slot "${name}" is where the bridge is broken; its figure falls.`); }
      else { const hold = far.find(g => hypot(x - g.position.x, z - g.position.z) < 43); if (hold) { hold.updateMatrixWorld(true); hold.add(f); f.position.set(x, y, z); hold.worldToLocal(f.position); f.rotation.y = -hold.rotation.y; } else { f.position.set(x, y, z); S.add(f); } }
      f.rotation.y += s.ry || 0; if (s.pitch || s.bank) { f.rotation.order = 'YXZ'; f.rotation.x = -(s.pitch || 0); f.rotation.z = s.bank || 0; } f.scale.setScalar(s.scale ?? 1);
      if (s.figure != null) { if (typeof s.figure !== 'function') { bad(`slot "${name}"`, 'has a figure that is not a function'); continue; } try { const g = await s.figure(S); if (g?.isObject3D) { f.add(g); g.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); slots[name].filled = true; } else bad(`slot "${name}"`, 'got something that is not an Object3D'); } catch (e) { bad(`slot "${name}"`, `could not be filled (${e.message})`); } }
    }

    if (typeof L.after === 'function') { ctx.slots = slots; await L.after(ctx); }

    // The reflections in the sea are drawn again only when something is added or taken away (core/nature.js), so a change of the break says so.
    const flag = new T.Mesh(new T.BufferGeometry(), K.mat.basic()); flag.visible = false; let flagged = false;
    const api = S.asgard = { layout: L, bridge, slots, ground, deckAt: (along, across, t) => bridge.at(along, across, t), break(o) { bridge.break(o); if (flagged) S.scene.remove(flag); else S.scene.add(flag); flagged = !flagged; window.NYC?.redraw?.(3); return api; } };
    bridge.break(L.broken);

    S.label('The palace', 0, 560, W.CITY[1]); S.label('Rainbow Bridge', 0, DECK + 14, 700); S.label("Heimdall's Observatory", 0, DECK + 100, START + length + OBS);
    S.cam = { p: cam.p, t: cam.t, fov: cam.fov }; S.camPlanned = true; S.swing = 0; S.spin = .12; S.maxPolar = PI * .72; S.camFloor = shot.floor ?? 1.5; S.orbit = { az: shot.orbit || [-.9, .9], dist: [.35, 1.7], polar: [.5, PI * .7] };
    if (L.bridge.length !== 1400) console.warn('Asgard: the bridge is not 1400 m long; the Observatory and the edge stay where they are unless they are moved too.');
  }

  window.ASGARD = { LAYOUT, SHOTS, layout: null, shot: 'main', deckAt, DECK, START, layoutOf, build, types: {} };
  SC.asgard = { at: [0, 0], r: 2600, sky: 0, build: S => build(S), noClear: true, bare: true, away: true, beyond: true };
})();
