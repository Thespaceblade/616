// 616 | Knowhere, as in Guardians of the Galaxy (2014): a mining colony in the severed head of a Celestial, adrift in glowing gas. The head from outside, the
// cavern dug out of it with the city in it, and one street of that city. A place, with empty slots for who comes there: no event is set in it yet.
// It has no entry in pages/data.js, so visitors do not see it. It opens on dev/knowhere.html.
//
// Files: scenes/knowhere-head.js (the bone, inside and out, and the light), knowhere-city.js (the parts of the city), knowhere-street.js (the street, the Boot
// of Jemiah, the museum's front) and this one: what stands where, the views, the slots. Space, traffic and the way in: core/cosmos.js, core/spacecraft.js.
//
// ONE SPACE, in metres, +y up. 0 is the middle of the head, its face to +z. Inside and outside are the two sides of one shape, so they agree. What one cannot
// see from the other is not drawn: that follows from where the camera is, and KNOWHERE.show('in' | 'out' | 'both' | null) overrules it (null: by the camera).
//
// ---------- the place and the moment
//   KNOWHERE.LAYOUT() gives a fresh copy of the default. Set KNOWHERE.layout, before the scene is built, to what should differ (or to a function of it):
//     year, state   2014, 'mined'. Only this one is built. The two others are described here for whoever makes them:
//                   2018, 'burnt' (Avengers: Infinity War): Thanos has been and gone, or seems not to have. The same head, cavern and street. It would take
//                     most lamps out (city.lamps), blacken tints, break props and slabs (core/destruction.js), add fires (K.fire) and smoke, no traffic and no
//                     people, and the museum in ruins inside, where Gamora, Quill, Drax and Mantis find Thanos: an interior that is not built.
//                   2023, 'rebuilt' (Guardians of the Galaxy Vol. 3): the Guardians' home and headquarters. The same head and cavern; new streets that were built
//                     as a set, brighter and lived in, with the Boot of Jemiah, an armoury and a stall for Orloni; other props, people of the town, and Cosmo about.
//     props   [{ id, part, x, y, z, ry?, rx?, rz?, scale?, tint? }]   a part of KNOWHERE_CITY.parts. A known id changes it, a new one adds it, remove: true takes it out
//     city    { seed, slabs, huts, hanging, pipes }     how much is filled in round the props          traffic  { pods }     mining pods about their work
//     street  { x, y, z, ry, people }                   where the street stands and how many are in it
//     slots   { name: { street: [along, across], turn, y?, height, pose, holds: [[what, hand]], scale, shape?, waits, figure } }     an empty place for a figure.
//             Its feet are at [along, across] metres in the street's frame (knowhere-street.js); turn is the way it faces, from +z; height is floor to crown in
//             metres; waits says what is missing. figure: null, or (scene, slot) => Object3D or a promise of one: metres, +y up, front to +z, feet at 0.
//             shape: a body that is not a person's (Rocket, Groot, Cosmo, Howard). Nothing here asks for a person's joints
//     craft   { name: { x, y, z, rx, ry, rz, length, attitude, scale, waits, model } }     a berth for a ship: model: scene => Object3D, nose to +z, middle at 0
//   S.knowhere, once built: { layout, slots, craft, show, field, cavern }
//
// ---------- FROM SOURCES
//   About three miles wide; 250 models used 85,000 times: towers, pillars, turbines, favela huts; quarters with colours and houses of their own; some 10,000 street
//     lamps placed by hand; a coloured nebula round it          Framestore, framestore.com/work/guardians-galaxy-art-department and /guardiansofthegalaxy
//   Brazilian favelas and real mines as models; varied colour, red and yellow above all; matte paintings for the still exteriors, simulated gas for the moving
//     ones; pods chased through the city                         fxguide, "The VFX of Guardians of the Galaxy", fxguide.com/?p=52127
//   "A mixture of organic matter, and these big mechanical structures", "mined out from the inside"        Stephane Ceretti, awn.com
//   The street of the arrival was a set, carried on by Framestore; the Boot of Jemiah's inside was a set; pods "slow, sturdy"      Kyle McCulloch, flickeringmyth.com/?p=56101
//   In the shadow of a black hole, "in endless night"; steel-green light from overhead, shop fronts and small warm lamps, haze throughout, pools of yellow fluid
//                                                              Ben Davis in American Cinematographer, theasc.com/articles/space-cases-guardians-of-the-galaxy
//   Seen in published stills and Framestore's art: see the tops of the other files. In the cavern: the ringed round window with the gas behind it, decks on
//     trunks at the left, a domed lantern, a coffer that widens upwards, a turbine with a ring of lamps hanging in the middle, a ribbed tower hanging beyond it,
//     bright fans in the wall, teal haze above and amber below. The pods: a round cabin, red lamps, two long arms raised in a V, a glow under them.
// ---------- PLACES. In the story: Knowhere, the head adrift in space; no place on Earth, so it has no coordinates here. Where it was filmed: the street on
//   the back lot of Longcross Studios, Surrey (American Cinematographer, as above). Which stage held the Boot of Jemiah and the museum: no source found.
// ---------- JUDGED
//   The head's height and depth, the thickness of the bone, how deep the pit goes; where everything in the cavern stands, and all sizes; that ships come in by
//   the eye (no text says which opening they use); the size of a pod; the street's plan, and the fronts of the Boot of Jemiah and of the museum; how many people.
//
// ---------- MISSING, with a slot each: Star-Lord, Gamora, Drax, Rocket, Groot, Carina, the Collector, Cosmo, Howard the Duck, Ronan, Nebula, Yondu; the Milano, the
//   Necrocraft, the Ravagers' ships. Without a slot: the museum's inside and its exhibits; the Boot of Jemiah's inside, its F'saki and Orloni; the other ships of the
//   still. The people in the street are the site's human civilians: the film's crowd is of many species (Krylorians among them), and none of those is in the repository.
(() => {
  'use strict';
  const T = THREE, HD = KNOWHERE_HEAD, CT = KNOWHERE_CITY, { PI, sin, cos, abs, max, min, hypot, sqrt, floor } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = HD.clamp;

  // ---------- the great hall's own bearings: f metres ahead and r metres to the right of where the opening view stands, y the height
  const STAND = V(-1350, 300, -950), AZ = 58 * PI / 180, FW = V(sin(AZ), 0, cos(AZ)), RT = V(-cos(AZ), 0, sin(AZ));
  const at = (f, r, y) => ({ x: STAND.x + FW.x * f + RT.x * r, y, z: STAND.z + FW.z * f + RT.z * r }), turn = AZ + PI;   // turn: facing the opening view
  const TINT = { red: '#8e2f22', rust: '#7a4a30', ochre: '#a9772c', cream: '#a89c84', grey: '#7d7f7c', teal: '#3f6a69', blue: '#44607a', green: '#5c6b45', dark: '#4b4845' };

  const STREET = { ...at(700, -40, -150), ry: 0 };
  STREET.ry = Math.atan2(HD.EYE.at.x - STREET.x, HD.EYE.at.z - STREET.z);   // the street runs toward the eye

  function LAYOUT() {
    const P = (id, part, p, o = {}) => ({ id, part, ...p, ry: turn, ...o }), props = [
      // left: two trunks from floor to roof, with the decks that hang from them
      P('trunk-1', 'trunk', at(860, -600, -720), { scale: 1.5 }), P('trunk-1b', 'trunk', at(860, -600, 160), { scale: 1.5, ry: 2 }), P('trunk-1c', 'trunk', at(860, -600, 1030), { scale: 1.5, ry: 4 }),
      P('trunk-2', 'trunk', at(1240, -800, -780), { scale: 1.9, tint: TINT.rust }), P('trunk-2b', 'trunk', at(1240, -800, 330), { scale: 1.9, ry: 1, tint: TINT.rust }),
      P('deck-1', 'deck', at(900, -430, 700), { scale: 1.45, ry: turn + .12, tint: TINT.red }), P('deck-2', 'deck', at(930, -420, 505), { scale: 1.6, ry: turn - .06, tint: TINT.cream }), P('deck-3', 'deck', at(880, -455, 432), { scale: 1.25, ry: turn + .02, tint: TINT.ochre }), P('deck-4', 'deck', at(1180, -420, 330), { scale: 1.7, ry: turn + .2, tint: TINT.red }), P('deck-5', 'deck', at(1400, -560, 900), { scale: 2.1, ry: turn - .2, tint: TINT.grey }),
      P('dome', 'dome', at(1330, -430, 480), { scale: 1.35, tint: TINT.cream }), P('coffer', 'coffer', at(1180, -400, -330), { scale: 1.25, tint: TINT.ochre }), P('block-L', 'block', at(860, -560, -140), { scale: 2.4, tint: TINT.grey }),
      // the middle: what hangs from the roof
      P('turbine', 'hangTurbine', at(1130, 70, 1080), { scale: 1.55, tint: TINT.rust }), P('chain-t1', 'hangChain', at(1130, 40, 1640), { scale: 2 }), P('chain-t2', 'hangChain', at(1150, 110, 1650), { scale: 2 }), P('ribs-hang', 'hangRibs', at(1900, 345, 900), { scale: 2.7, tint: TINT.grey }),
      P('ribs-hang-2', 'hangRibs', at(2350, -140, 1350), { scale: 3, tint: TINT.dark }), P('turbine-2', 'hangTurbine', at(2150, 700, 1500), { scale: 1.6, tint: TINT.red }), P('turbine-3', 'hangTurbine', at(300, 950, 1450), { scale: 1.5, tint: TINT.teal }), P('stack', 'stack', at(890, 60, -240), { scale: 1.5 }),
      // fans in the wall beside the eye
      ...[[2650, 340, 760, 1.5], [2760, 480, 830, 2.0], [2560, 200, 640, 1.2]].map(([f, r, y, s], i) => P('fan-' + (i + 1), 'fan', at(f, r, y), { scale: s })),
      // mining: diggers and gantries at the faces of the pit
      P('digger-1', 'digger', at(620, 330, -330), { scale: 1.5, ry: 1.2, tint: TINT.ochre }), P('digger-2', 'digger', at(1500, 480, -520), { scale: 1.8, ry: 3.4, tint: TINT.red }), P('digger-3', 'digger', at(1750, -200, -470), { scale: 1.6, ry: .4, tint: TINT.ochre }), P('gantry-1', 'gantry', at(720, -250, -205), { scale: 1.3, ry: turn + .1, tint: TINT.ochre }), P('gantry-2', 'gantry', at(1080, 190, -300), { scale: 1.5, ry: turn + .5, tint: TINT.red }),
      P('pod-1', 'hangPod', at(640, 150, 420), { scale: .8, tint: TINT.rust }), P('pod-2', 'hangPod', at(1500, -60, 620), { scale: 1.3 }),
    ];
    const berth = (x, y, z, ry, o) => ({ x, y, z, ry, rx: 0, rz: 0, scale: 1, model: null, ...o }), foot = (along, across, turn_, o) => ({ street: [along, across], turn: turn_, figure: null, scale: 1, ...o });
    return {
      year: 2014, state: 'mined',
      sky: { seed: 616 },
      eye: { x: HD.EYE.at.x, y: HD.EYE.at.y, z: HD.EYE.at.z },
      props, remove: [],
      city: { seed: 2014, slabs: 64, huts: 3300, hanging: 34, pipes: 90 },
      street: { ...STREET, people: 60 },
      traffic: { pods: 26 },
      slots: {
        // height: metres, floor to crown. turn: which way they face, from the street's own +z (toward the eye). holds: [what, hand]
        'star-lord': foot(4, -.6, PI, { who: 'Star-Lord (Peter Quill)', height: 1.88, pose: 'walking', holds: [], waits: 'figure: red leather jacket or long coat of 2014, helmet, element guns' }),
        gamora: foot(5.2, .9, PI, { who: 'Gamora', height: 1.7, pose: 'walking', holds: [], waits: 'figure: green skin with silver marks, dark red hair ends' }),
        drax: foot(6.6, -1.9, PI, { who: 'Drax', height: 1.93, pose: 'walking', holds: [], waits: 'figure: grey-green skin with raised red scars' }),
        'drax-calling-ronan': foot(-24, 1.2, PI * .02, { who: 'Drax, calling Ronan down', height: 1.93, pose: 'arms out and raised, head back', holds: [['dagger', 'left'], ['dagger', 'right']], waits: 'the same figure and two daggers' }),
        rocket: foot(6.2, .2, PI, { who: 'Rocket', height: 1.22, pose: 'walking upright', holds: [], shape: 'raccoon: not a human skeleton', waits: 'figure and rig of its own' }),
        groot: foot(8.2, .8, PI, { who: 'Groot', height: 2.65, pose: 'walking', holds: [], shape: 'tree: not a human skeleton', waits: 'figure and rig of its own' }),
        carina: foot(24, 3.6, -PI / 2, { who: 'Carina, sent to fetch them', height: 1.66, pose: 'standing, one arm toward the way', holds: [], waits: 'figure: pink skin, white dress' }),
        collector: foot(41, -6.2, PI / 2, { who: 'the Collector (Taneleer Tivan)', height: 1.88, pose: 'standing at his door', holds: [], waits: 'figure: white hair, fur-trimmed coat, eyepiece' }),
        cosmo: foot(39, -7.4, PI / 2, { who: 'Cosmo', height: .7, pose: 'standing on four legs', holds: [], shape: 'dog: not a human skeleton; height at the shoulder with the helmet .8', waits: 'figure: dog in a Soviet space suit' }),
        'howard-the-duck': foot(43, -7.4, PI / 2, { who: 'Howard the Duck', height: .9, pose: 'sitting', holds: [['glass', 'right']], shape: 'duck: not a human skeleton', waits: 'figure and rig of its own' }),
        ronan: foot(-34, 0, 0, { who: 'Ronan the Accuser', height: 1.96, pose: 'standing', holds: [['the Cosmi-Rod', 'right']], waits: 'figure, armour and hammer' }),
        nebula: foot(-36, 2, 0, { who: 'Nebula', height: 1.8, pose: 'standing', holds: [], waits: 'figure: blue skin, metal plates' }),
        yondu: foot(13, -3.2, PI * .8, { who: 'Yondu Udonta', height: 1.78, pose: 'standing', holds: [], waits: 'figure: blue skin, red fin, arrow' }),
      },
      craft: {
        milano: berth(...Object.values(at(1050, 330, 120)).slice(0, 3), 0, { who: 'the Milano, coming in from the eye', length: 19, attitude: 'level, nose away from the eye', waits: 'hull' }),
        necrocraft: berth(...Object.values(at(1300, 120, 420)).slice(0, 3), turn, { who: "Ronan's Necrocraft, over the street", length: 12, attitude: 'nose down', waits: 'hull' }),
        'ravager-ships': berth(3100, 500, 5200, PI, { who: 'the Ravager ships that come for Quill', length: 40, attitude: 'level', waits: 'hulls' }),
      },
      exhibits: { count: 0, waits: "the museum's cases and what is in them: only its front stands in the street" },
    };
  }

  const told = new Set(), bad = (what, why) => { const k = what + why; if (!told.has(k)) { told.add(k); console.error(`Knowhere layout: ${what} ${why}. It is left out.`); } }, num = v => typeof v === 'number' && isFinite(v);
  function layoutOf(over) {
    const L = LAYOUT(); if (!over) return L; if (typeof over === 'function') return over(L) || L;
    for (const k of ['year', 'state']) if (over[k] != null) L[k] = over[k]; for (const k of ['sky', 'city', 'street', 'traffic', 'exhibits']) if (over[k]) Object.assign(L[k], over[k]);
    for (const q of over.props || []) { if (!q?.id) { bad('a prop', 'has no id'); continue; } const i = L.props.findIndex(p => p.id === q.id); if (q.remove) { if (i >= 0) L.props.splice(i, 1); } else if (i >= 0) L.props[i] = { ...L.props[i], ...q }; else L.props.push(q); }
    for (const k of ['slots', 'craft']) for (const n in over[k] || {}) if (over[k][n] === null) delete L[k][n]; else L[k][n] = { ...L[k][n], ...over[k][n] };
    return L;
  }

  // ---------- where to look from
  const ahead = (f, r, y) => { const q = at(f, r, y); return [q.x, q.y, q.z]; };
  const out = (x, y, z) => [x, y, z], strt = (along, across, y) => { const s = sin(STREET.ry), c = cos(STREET.ry); return [STREET.x + across * c + along * s, STREET.y + y, STREET.z - across * s + along * c]; };
  const SHOTS = {
    main: { name: 'Inside the skull', p: STAND.toArray(), t: ahead(330, 0, 292), fov: 54, tall: { t: ahead(330, 60, 292), fov: 72 }, orbit: null, polar: [.75, 2.1], dist: [.45, 1.15] },
    outside: { name: 'The head from space', p: out(3900, -1000, 8600), t: out(-200, -150, 0), fov: 44, tall: { p: out(5200, -900, 11400), fov: 50 }, orbit: null, polar: [.5, 2.5], dist: [.5, 1.5] },
    street: { name: 'In the street', p: strt(-30, .9, 1.72), t: strt(-27.6, .84, 1.86), fov: 58, eye: true, orbit: null, polar: [.7, 2.2], dist: [.6, 1.6] },
    eye: { name: 'Into the eye', p: out(1500, 60, 4300), t: out(880, -120, 1700), fov: 46, orbit: [-1, 1], polar: [.9, 2.2] },
    pit: { name: 'The pit', p: ahead(260, 260, 420), t: ahead(1100, 120, -420), fov: 52, orbit: [-1, 1], polar: [.7, 2] },
  };

  function pod() {
    if (CRAFT.has('mining-pod')) return; const make = d => { const g = new T.Group(), m = (c, r, me) => K.mat({ color: c, roughness: r, metalness: me, fog: false }), hull = K.mat({ color: '#7a5526', roughness: .55, metalness: .3, fog: false, emissive: '#3a2208', emissiveIntensity: .7 }), dark = m('#24211e', .6, .5), arm = m('#4d443a', .6, .4), glass = m('#12201f', .12, .6), hot = K.mat({ color: '#000', emissive: '#ff5a26', emissiveIntensity: 5, fog: false }), n = d === 2 ? 22 : d ? 12 : 7;
      const put = (geo, mat, x, y, z, a = 0, b = 0, c = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(a, b, c); g.add(o); return o; };
      put(new T.SphereGeometry(1.55, n, n * .7 | 0), hull, 0, 0, 0).scale.y = 1.08; put(new T.CylinderGeometry(.92, 1.05, .5, n), dark, 0, .1, 1.3, PI / 2); put(new T.SphereGeometry(.86, n, 6), glass, 0, .1, 1.35).scale.z = .45; put(new T.CylinderGeometry(.8, .5, .7, n), dark, 0, -1.6, -.2); for (const [x, y] of [[-.75, .85], [.75, .85], [-.38, -.72], [.38, -.72]]) put(new T.SphereGeometry(.12, 6, 5), hot, x, y, 1.4); put(new T.CylinderGeometry(.55, .4, .1, n), hot, 0, -1.98, -.2);
      for (const s of [-1, 1]) { const a = new T.Vector3(s * 1.3, -.2, 0), b = new T.Vector3(s * 4.6, 5.2, .2), v = b.clone().sub(a), o = put(new T.CylinderGeometry(.13, .24, v.length(), d ? 6 : 4), arm, 0, 0, 0); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); if (d) { put(new T.SphereGeometry(.42, 8, 6), dark, a.x, a.y, a.z); put(new T.BoxGeometry(.4, .9, .5), dark, b.x, b.y, b.z, 0, 0, -s * .55); if (d > 1) put(new T.CylinderGeometry(.07, .07, 3, 5), dark, s * 2.5, 1.5, .28, 0, 0, -s * .55); } } return g; };
    CRAFT.register('mining-pod', { make, length: 4.4, span: 10, engines: [{ at: [0, -2, -.2], size: .9, colour: '#ff8a3a', dir: [0, -1, 0] }], lights: [{ at: [0, 1.75, 0], colour: '#ff5a30', size: .5, every: 1.4 }, { at: [0, .1, 1.9], colour: '#ffd9a0', size: 1.6 }], shadow: false });
  }

  let show = null;   // 'in', 'out', 'both' or null: decided by where the camera is

  async function build(S) {
    const pause = SC._h?.pause || (async () => {}), over = window.KNOWHERE.layout, L = layoutOf(over), lite = HD.lite(), name = SHOTS[window.KNOWHERE.shot] ? window.KNOWHERE.shot : 'main', shot = SHOTS[name], R = K.rng(L.city.seed);
    if (L.year !== 2014 || L.state !== 'mined') bad(`year ${L.year}, state "${L.state}"`, 'is not built yet (see the top of this file); 2014 is shown');
    S.year = 2014; S.key = 'knowhere'; S.exposure = 1; S.near = 1; S.far = 42000; S.lookOwn = S.skyOwn = true; S.lookAs = 'golden'; S.still ??= 6; S.stillFrom = S.still;
    S._look = { name: 'golden', soft: .05, blob: 0, glow: 0, env: 1, air: 0, ao: .9, bloom: [.42, 1.15], grade: { sat: 1.10, con: 1.15, gain: [1.0, 1, 1], lift: [.002, .005, .006] }, vig: .30 };
    S.scene.fog = null; S.scene.background = new T.Color('#0c1a1a');

    // the gas it hangs in: teal and green, with a fire of orange low on one side
    const space = COSMOS.space(S, { seed: L.sky.seed, stars: .7, band: false, light: false, gain: .95, sun: false, nebula: [{ at: [-.12, .30, -1], size: 2.2, colour: '#a4d6cb', colour2: '#3d8078', density: 1.4, dust: .45, glow: 1.5, seed: 4 }, { at: [-.95, -.40, -.60], size: 1.7, colour: '#ffc985', colour2: '#a8683a', density: 1.3, dust: .45, glow: 1.3, seed: 9 }, { at: [.75, -.1, -.75], size: 1.7, colour: '#c3d3a0', colour2: '#4d7a62', density: 1.2, dust: .45, glow: 1.2, seed: 2 }, { at: [.3, .05, 1], size: 2.2, colour: '#c2dcae', colour2: '#4a857a', density: 1.4, dust: .45, glow: 1.4, seed: 6 }] });
    S.exposure = 1; const fleets = [], outer = [];

    HD.uniforms.cxT.value = CRYSTAL.noise(); HD.uniforms.knL.value = null; const head = HD.build(S); await pause();
    const eye = CT.eye(S), inn = CT.works(S, { inside: true }), ext = CT.works(S, { inside: false }), beams = []; await pause();

    // ---------- what may not be built on: round the opening view, along the way from the eye to it, and where the street stands
    const E = V(L.eye.x, L.eye.y, L.eye.z - 300), way = STAND.clone().sub(E), wl = way.length(); way.normalize(); const st = L.street, sm = V(st.x, st.y + 40, st.z), look = V(...ahead(330, 0, 292));
    const clear = (x, y, z, r) => { const p = V(x, y, z), k = clamp(p.clone().sub(E).dot(way), 0, wl), d = p.distanceTo(E.clone().addScaledVector(way, k)); return d > r + 60 + 170 * (1 - k / wl) && p.distanceTo(look) > r + 360 && !(hypot(x - st.x, z - st.z) < r + 125 && y > st.y - 60 && y < st.y + 180); };
    for (const p of L.props) { if (L.remove.includes(p.id)) continue; if (![p.x, p.y, p.z].every(num)) { bad(`prop "${p.id}"`, 'has no place'); continue; } inn.put(p.part, p.x, p.y, p.z, { tint: TINT.grey, ...p }); }

    // ---------- the floor of the city: slabs on the works below, one level above another, with huts, sheds and tanks on them
    const tints = [TINT.red, TINT.rust, TINT.rust, TINT.ochre, TINT.cream, TINT.cream, TINT.grey, TINT.grey, TINT.teal, TINT.blue, TINT.green, TINT.dark], pick = (a = tints) => a[R() * a.length | 0];
    const quarter = (x, z) => HD.noise(x / 620 + 40, 3.3, z / 620), tone = (x, z) => { const q = quarter(x, z); return R() < .55 ? pick(q < .38 ? [TINT.teal, TINT.grey, TINT.blue] : q < .6 ? [TINT.rust, TINT.ochre, TINT.cream] : [TINT.red, TINT.red, TINT.rust]) : pick(); };   // quarters of the town have colours of their own
    // the street's own slab, and the town round it
    inn.put('slab', st.x, st.y - .6, st.z, { ry: st.ry + PI / 2, tint: TINT.rust, scale: [1, 1, .62] }); for (const s of [-1, 1]) for (const l of [-98, -24, 50, 116]) { const p = strt(l, s * 38, 0); inn.put('ward' + (1 + (l + 98) / 74 % 3 | 0), p[0], p[1] - .3, p[2], { ry: st.ry + PI / 2 + (s > 0 ? PI : 0), scale: [.72, 1.3, .74], tint: s > 0 ? TINT.grey : TINT.rust }); }
    const lay = (x, y, z, ry, s, n) => { inn.put('slab', x, y, z, { ry, scale: s, tint: tone(x, z) }); const c = cos(ry), d = sin(ry); for (let i = 0; i < 9; i++) { const u = (i % 3 - 1) * 97 * s, v = ((i / 3 | 0) - 1) * 68 * s, X = x + u * c + v * d, Z = z - u * d + v * c; if (R() < .2 || !clear(X, y, Z, 40 * s)) continue; inn.put('ward' + (1 + R() * 3 | 0), X, y, Z, { ry: ry + (R() < .5 ? 0 : PI), scale: [s * .96, s * (.7 + .7 * R()), s * .94], tint: tone(X, Z) }); } for (let i = 0; i < n * .5; i++) { const u = (R() - .5) * 262 * s, v = (R() - .5) * 176 * s, X = x + u * c + v * d, Z = z - u * d + v * c, k = R(), big = k < .72 ? 'huts' + (1 + R() * 4 | 0) : k < .8 ? 'block' : k < .86 ? 'tanks' : k < .9 ? 'gantry' : k < .94 ? 'stack' : k < .97 ? 'ribs' : 'spines', q = big.startsWith('huts') ? .8 + .7 * R() : .45 + .5 * R(); if (!clear(X, y, Z, 50 * q)) continue; inn.put(big, X, y + (big.startsWith('huts') ? 3 : 0), Z, { ry: floor(R() * 4) * PI / 2 + ry + (R() - .5) * .5, scale: q, tint: tone(X, Z) }); } };
    // the great terrace before the opening view
    for (const [f, r, y, s] of [[640, -330, -230, 1], [930, -180, -260, 1.05], [1150, 40, -330, 1.1], [900, 130, -300, .8], [1330, -230, -300, 1.2], [560, 120, -380, 1], [420, -420, -300, 1.1]]) { const p = at(f, r, y); lay(p.x, p.y, p.z, turn + (R() - .5) * .5, s, 15); } await pause();
    for (let i = 0, n = 0; i < 900 && n < (lite ? L.city.slabs * .7 : L.city.slabs); i++) { const x = (R() - .5) * 3400, z = -2300 + 3800 * R(), lv = Math.round(HD.noise(x / 500, 7, z / 500) * 7), y = -960 + lv * 120 + (R() < .16 ? 700 * R() : 0); if (HD.cavern(x, y, z) > -60 || HD.cavern(x, y + 120, z) > -40 || !clear(x, y, z, 190)) continue; n++; lay(x, y, z, floor(R() * 4) * PI / 2 + (R() - .5) * .4, .8 + .55 * R(), 13); if (n % 12 === 0) await pause(); }

    // ---------- huts on every wall, thick in some places and none in others; those on the roof hang
    const C = V(0, 300, -400), huts = lite ? L.city.huts * .55 : L.city.huts, dir = V(), seat = V(); let placed = 0, low = false;
    for (let i = 0; i < huts * 3 && placed < huts; i++) {
      if (i % 7 === 0) { const u = R() * 2 - 1, a = R() * 2 * PI, q = sqrt(1 - u * u); seat.set(q * cos(a), u * .9, q * sin(a)).normalize(); low = !(i % 3); } dir.copy(seat).add(V((R() - .5) * .10, (R() - .5) * .07, (R() - .5) * .10)).normalize(); const from = low ? V(0, -500, 0) : C, h = HD.wall(from, dir); if (!h) continue; const { p, n } = h, d = HD.noise(p.x / 330 + 9, p.y / 260, p.z / 330); if (d < .47 && R() < .93) continue; if (!clear(p.x, p.y, p.z, 40) || hypot(p.x - E.x, p.y - E.y) < 640 && p.z > 600) continue;
      placed++; const over_ = n.y < -.45, s = .6 + .8 * R(), k = R(), ry = Math.atan2(n.x, n.z) + (R() - .5) * .6;
      if (k < .90) inn.put('huts' + (1 + R() * 4 | 0), p.x + n.x * 4, p.y + (over_ ? 4 : -4), p.z + n.z * 4, { ry, rx: over_ ? PI : 0, scale: s, tint: tone(p.x, p.z) });
      else if (k < .94) inn.put('deck', p.x + n.x * 70, p.y, p.z + n.z * 70, { ry: ry - PI / 2, scale: .7 + .8 * R(), tint: tone(p.x, p.z) }); else if (k < .96 && abs(n.y) < .5) inn.put('fan', p.x + n.x * 12, p.y, p.z + n.z * 12, { ry, scale: .6 + .9 * R() }); else if (over_) inn.put(R() < .5 ? 'hangChain' : 'hangPod', p.x, p.y, p.z, { ry, scale: .6 + .9 * R(), tint: pick() }); else inn.put('block', p.x + n.x * 10, p.y - 20, p.z + n.z * 10, { ry, scale: .8 + .8 * R(), tint: tone(p.x, p.z) });
      if (i % 400 === 0) await pause();
    }
    // ---------- what hangs from the roof elsewhere, trunks, pipes and bridges
    for (let i = 0, n = 0; i < 400 && n < L.city.hanging; i++) { const x = (R() - .5) * 3200, z = -2200 + 3600 * R(), h = HD.wall(V(x, 200, z), V(0, 1, 0)); if (HD.cavern(x, 200, z) > -200 || !h) continue; const kind = ['hangRibs', 'hangTurbine', 'hangPod', 'hangChain', 'hangRibs'][n % 5], s = kind === 'hangRibs' ? 1 + 1.3 * R() : kind === 'hangTurbine' ? .6 + .5 * R() : 1 + R(), y = h.p.y + 10; if (!clear(x, y - 180 * s, z, 210 * s)) continue; n++; inn.put(kind, x, y, z, { ry: R() * 6, scale: s, tint: tone(x, z) }); }
    for (let i = 0, n = 0; i < 200 && n < 7; i++) { const x = (R() - .5) * 3000, z = -2000 + 3300 * R(), s = 1.2 + R(); if (HD.cavern(x, 0, z) > -350 || !clear(x, 100, z, 260)) continue; n++; for (let y = -900; y < 1700; y += 590 * s) if (HD.cavern(x, y + 200, z) < 60) inn.put('trunk', x, y, z, { ry: R() * 6, scale: s, tint: tone(x, z) }); for (let j = 0; j < 4; j++) { const a = R() * 6.3; inn.put('deck', x + sin(a) * 120 * s, -300 + 1500 * R(), z + cos(a) * 120 * s, { ry: a - PI / 2, scale: s * .8, tint: tone(x, z) }); } }
    for (let i = 0, n = 0; i < 700 && n < L.city.pipes; i++) { const x = (R() - .5) * 3400, y = -800 + 2300 * R(), z = -2300 + 3700 * R(), c = HD.cavern(x, y, z); if (c > -40 || c < -260 || !clear(x, y, z, 170)) continue; n++; const m = HD.normal(x, y, z); inn.put(R() < .72 ? 'pipes' : 'bridge', x, y, z, { ry: Math.atan2(m.x, m.z), rz: (R() - .5) * .25, scale: .7 + R(), tint: tone(x, z) }); }
    await pause(); inn.finish(); await pause();

    // ---------- outside: the works on the face, behind the head and round the eye
    const onBone = (from, d, reach = 4000) => { let t = 0; for (let i = 0; i < 80 && t < reach; i++) { const x = from.x + d.x * t, y = from.y + d.y * t, z = from.z + d.z * t, f = HD.field(x, y, z); if (f < 6) return { p: V(x, y, z), n: HD.normal(x, y, z, 30) }; t += max(10, f * .8); } return null; };
    for (let i = 0, n = 0; i < 6000 && n < (lite ? 260 : 620); i++) { const u = R() * 2 - 1, a = R() * 2 * PI, q = sqrt(1 - u * u), d = V(q * cos(a), u, q * sin(a)), h = onBone(d.clone().multiplyScalar(5200), d.negate(), 5200); if (!h) continue; const { p, n: m } = h, low = p.y < 100, D = HD.noise(p.x / 420 + 3, p.y / 420, p.z / 420); if (D < (low ? .47 : .70)) continue; n++; const k = R(), ry = Math.atan2(m.x, m.z), t = Math.acos(clamp(m.y, -1, 1)); const part = k < .5 ? 'huts' + (1 + R() * 4 | 0) : k < .64 ? 'block' : k < .74 ? 'pipes' : k < .84 ? 'spines' : k < .92 ? 'tanks' : 'mast'; ext.put(part, p.x - m.x * 6, p.y - m.y * 6, p.z - m.z * 6, { ry, rx: t, scale: (part === 'pipes' ? .7 : 1.1) + 1.2 * R(), tint: pick([TINT.dark, TINT.grey, TINT.rust]) }); }
    for (const [x, y, z, ry, rx, s] of [[1500, 160, -1900, 2.2, 1.75, 2.6], [1750, -650, -1200, 2.0, 1.7, 1.9], [-1500, -500, -1700, -2.3, 1.8, 2.3], [200, 300, -2900, PI, 1.6, 2.8], [900, -1300, -1500, 2.6, 2.0, 1.8]]) ext.put('thruster', x, y, z, { ry, rx, scale: s });
    for (const [x, y, z, ry, s] of [[700, 2950, -900, .3, 2.2], [350, 3080, -700, 1, 1.6], [-650, 3020, -500, .2, 1.9]]) ext.put('spines', x, y, z, { ry, scale: s });
    ext.finish(); await pause();

    // ---------- light: every lamp goes into the block of light, and is seen as a point
    const G = HD.lights(), col = new T.Color(); for (const q of inn.lamps) G.add(q[0], q[1] - 6, q[2], col.setRGB(q[3], q[4], q[5]), q[7] * .52, 90 + 42 * q[6]); for (const q of eye.lamps) G.add(q[0], q[1], q[2], col.setRGB(q[3], q[4], q[5]), .5, 170);
    // larger pools: a furnace glow deep in the pit, floodlit yards, a red quarter
    for (const [f, r, y, c, p, d] of [[1200, -330, -140, '#ff9a3c', 1.5, 420], [1000, -430, 560, '#ffcf98', 1.1, 380], [1500, 420, -620, '#ff7a30', 1.4, 560], [1900, 100, -500, '#ff9a4a', 1.2, 560], [700, -150, -140, '#ffb060', .8, 300], [2350, 500, -300, '#ff5a30', 1.0, 420], [1700, -650, 100, '#ff8848', .9, 420]]) { const q = at(f, r, y); G.add(q.x, q.y, q.z, col.set(c), p, d); } G.finish(); await pause();
    const inLamps = CT.lamps(S, inn.lamps.concat(eye.lamps)), outLamps = CT.lamps(S, ext.lamps.map(q => [...q.slice(0, 6), q[6] * 1.3]).concat(eye.lamps), false);

    // ---------- shafts of light through the brow and the eye, floodlights under the works
    beams.push([1000, 1700, 1500, -.45, -.62, -.75, 3400, 760, .30, .5, .95, .92], [880, -120, 1300, -.5, .02, -.8, 2600, 900, .20, .3, .9, .85]);
    for (const [f, r, y, l, w, k] of [[1130, 70, 850, 620, 150, .5], [900, -520, 690, 420, 90, .6], [935, -330, 480, 360, 80, .5], [890, 60, 28, 260, 70, .5], [1330, -430, 640, 480, 170, .4], [1500, -60, 370, 420, 90, .4]]) { const p = at(f, r, y); beams.push([p.x, p.y, p.z, (R() - .5) * .3, -1, (R() - .5) * .3, l, w, k * .5, 1, .82, .58]); }
    for (let i = 0; i < (lite ? 14 : 44); i++) { const q = inn.lamps[R() * inn.lamps.length | 0]; beams.push([q[0], q[1], q[2], (R() - .5) * .8, R() < .8 ? -1 : .6, (R() - .5) * .8, 120 + 160 * R(), 26 + 40 * R(), .30, q[3], q[4], q[5]]); }
    const bm = CT.beams(S, beams), smoke = []; for (let i = 0; i < (lite ? 26 : 70); i++) { const f = 500 + 2200 * R(), r = -900 + 1900 * R(), q = at(f, r, -700 + 500 * R()); if (HD.cavern(q.x, q.y, q.z) < -60) smoke.push([q.x, q.y, q.z, 110 + 170 * R(), .17, R() < .4 ? 260 : 0, .20 + .1 * R(), .15 + .05 * R(), .11]); } const sk = CT.puffs(S, smoke); await pause();

    // ---------- what the paint and steel of the street mirror: the cavern as it is from there, dim, with the eye and the lamps in it
    { const r = window.NYC?.renderer; if (r) { const sc = new T.Scene(), g = new T.PMREMGenerator(r), m = K.mat.shader({ side: T.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: `varying vec3 d; void main() { vec3 v = normalize( d ); vec3 c = mix( vec3( .07, .04, .02 ), vec3( .025, .055, .06 ), smoothstep( -.5, .6, v.y ) ); vec2 q = floor( vec2( atan( v.x, v.z ) * 14., v.y * 16. ) ); float h = fract( sin( dot( q, vec2( 12.9, 78.2 ) ) ) * 43758.5 ); c += step( .90, h ) * mix( vec3( 1.6, .75, .25 ), vec3( .5, 1.2, 1.1 ), step( .97, h ) ); c += vec3( .08, .34, .32 ) * smoothstep( .90, .99, dot( v, normalize( vec3( ${(L.eye.x - st.x).toFixed(1)}, ${(L.eye.y - st.y).toFixed(1)}, ${(L.eye.z - st.z).toFixed(1)} ) ) ) ); gl_FragColor = vec4( c, 1. ); }` }), b = new T.Mesh(new T.SphereGeometry(20, 32, 16), m); sc.add(b); const t = g.fromScene(sc, 0, .1, 100); S.scene.environment = t.texture; S._sky = { dispose: () => t.dispose(), env: () => t.texture }; g.dispose(); m.dispose(); } }
    S.scene.fog = new T.Fog('#2b2620', 8, 210);

    // ---------- the street, with its people
    let town = null; if (window.KNOWHERE_STREET && L.street) town = await KNOWHERE_STREET.build(S, L, { lite, bad, pause });

    // ---------- mining pods about their work: slow, sturdy things (Framestore's words for them), a round cabin between two long arms
    if (window.CRAFT) { pod(); const run = (n, pts, speed, start, o = {}) => CRAFT.fleet(S, { hull: 'mining-pod', n, path: CRAFT.path(pts, { speed, loop: true }), start, formation: 'swarm', spacing: [7, 4, 9], wobble: 1, seed: n + start, trail: false, ...o });
      let outrun; const p = (f, r, y) => ahead(f, r, y), s = (al, ac, y) => strt(al, ac, y), k = L.traffic.pods / 26, m = v => max(1, Math.round(v * k * (lite ? .5 : 1)));
      fleets.push(run(m(9), [p(420, 60, 210), p(760, 200, 160), p(1200, 260, 240), p(1300, -90, 330), p(800, -160, 260)], 22, 40), run(m(8), [p(700, 330, 60), p(1400, 300, -60), p(1700, 0, 60), p(1100, 20, -60)], 26, 10), run(m(5), [s(-10, 12, 46), s(60, 30, 62), s(130, -20, 80), s(40, -40, 70), s(-50, -14, 58)], 11, 6, { spacing: [4, 2.4, 5] }), outrun = run(m(12), [[1100, -130, 2500], [2300, 300, 4700], [3900, 100, 6900], [2700, -900, 5600], [1500, -500, 3000]], 60, 30, { spacing: [60, 40, 90] }), run(m(4), [p(180, 90, 330), p(420, 200, 380), p(600, 20, 420), p(330, -110, 370)], 16, 22)); outer.push(outrun.group); }

    // ---------- inside and outside: what one cannot see from the other is not drawn
    const pods = fleets.map(f => f.group).filter(g => g && !outer.includes(g)), inside = [...pods, inn.group, inLamps, bm, sk, eye.inside, eye.veil, ...(town ? [town.group] : [])], _ = outer.push(ext.group, outLamps, eye.outside); let was = '';
    const state = cam => { if (show) return show; const p = cam.position; return HD.cavern(p.x, p.y, p.z) < 80 || hypot(p.x - L.eye.x, p.y - L.eye.y) < 520 && p.z > 700 && p.z < 2000 ? 'in' : hypot(p.x - L.eye.x, p.y - L.eye.y, p.z - L.eye.z) < 3600 ? 'both' : 'out'; };
    const put = w => { if (w === was) return; was = w; for (const o of inside) o.visible = w !== 'out'; for (const o of outer) o.visible = w !== 'in'; HD.uniforms.knIn.value = 1; };
    S.cull = cam => { put(state(cam)); inn.see(cam); ext.see(cam); if (town) { const near = V(cam.position.x - st.x, cam.position.y - st.y, cam.position.z - st.z).length() < 260; town.near(near && was !== 'out'); } };

    // ---------- the empty places for ships
    const craft = {}; for (const [n, s] of Object.entries(L.craft)) { if (![s?.x, s?.y, s?.z].every(num)) { bad(`craft "${n}"`, 'has no place'); continue; } const g = new T.Group(); g.name = 'craft ' + n; g.position.set(s.x, s.y, s.z); g.rotation.set(s.rx || 0, s.ry || 0, s.rz || 0, 'YXZ'); g.scale.setScalar(s.scale ?? 1); g.userData.keep = true; craft[n] = { ...s, frame: g, filled: false }; if (s.model != null) { if (typeof s.model !== 'function') { bad(`craft "${n}"`, 'has a model that is not a function'); continue; } try { const m = await s.model(S); if (m?.isObject3D) { g.add(m); craft[n].filled = true; } } catch (e) { bad(`craft "${n}"`, `could not be filled (${e.message})`); } } S.add(g); }

    const tall = innerWidth < innerHeight * .8 && shot.tall, c = { ...shot, ...(tall || {}) };
    S.knowhere = { layout: L, slots: town?.slots || {}, craft, works: inn, outside: ext, show: w => { show = w; NYC.redraw?.(); }, field: HD.field, cavern: HD.cavern };
    S.cam = { p: c.p, t: c.t, fov: c.fov }; S.camPlanned = true; S.swing = 0; S.spin = .1; S.maxPolar = PI * .72; S.camFloor = -9000; S.orbit = { az: c.orbit || undefined, dist: c.dist || [.6, 1.4], polar: c.polar || [.6, 2.2] }; S.opening = false;
    // from space into the eye and through it. Which side is drawn follows from where the camera is, so it is right at any moment, either way round
    COSMOS.approach(S, { ...window.KNOWHERE.approach, dur: 5.5, whole: true });
    // the people are joined as the picture stands still, each as finely as the street's view shows it (the opening view is half a mile off)
    if (town && window.STK) { STK.hold(S); const join = S.onStill, v = SHOTS.street; S.onStill = t => { const cam = S.cam; S.cam = { p: v.p, t: v.t, fov: v.fov }; try { join(t); } finally { S.cam = cam; } town.joined(S); }; }
  }

  const view = (n, id) => { const s = SHOTS[n], tall = innerWidth < innerHeight * .8 && s.tall || {}; return { id, name: s.name, p: s.p, t: s.t, fov: s.fov, ...tall, eye: s.eye, orbit: { az: s.orbit || undefined, dist: s.dist, polar: s.polar }, maxPolar: PI * .8, camFloor: s.eye ? STREET.y + .4 : -9000, ...(s.eye ? { near: .12 } : {}) }; };
  window.KNOWHERE = { LAYOUT, SHOTS, layoutOf, layout: null, shot: 'main', STREET, TINT, approach: { from: [2600, 900, 14000], eye: HD.EYE.at.toArray(), to: STAND.toArray() }, show: w => { show = w; } };
  SC.knowhere = { at: [0, 0], r: 9000, sky: 0, build, noClear: true, bare: true, away: true, beyond: true };
  SC.knowhere.points = () => window.KNOWHERE.shot === 'main' ? [{ id: '', name: SHOTS.main.name }, view('outside', 'outside'), view('street', 'street')] : [];
})();
