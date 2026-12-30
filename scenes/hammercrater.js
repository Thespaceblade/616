// 616 | the hammer crater in the New Mexico desert (Thor, 2011): S.H.I.E.L.D.'s base round Mjolnir, floodlit at night in the rain.
//
// An environment, not an event: it has no entry in pages/data.js and is opened by dev/hammercrater.html only. Nobody stands in it.
// Its character slots are named for where they are and stay empty until something is put in them.
//
// WHERE THE LAYOUT COMES FROM. The film's shooting script (scenes 71A to 90, revisions of March 2010) gives: a crater with vehicles, trailers and
// barricades round it; a razor-wire fence fifty yards from its edge, with a guarded gate; clear plastic access tubes with junction boxes that lead to
// a translucent cube, open at the top, in the middle of the crater, with people and machines at work in it round the hammer; an access tunnel into the
// cube one storey up; an entrance tube with a ramp; ladders down from the junction boxes; a command trailer with glass walls and its own way into the
// tubes; a crane bucket that swings out over the cube; security lights; mud and a downpour; a ridge above it all.
// Filled in here, for want of a source: every measurement but the fence's distance, how many tubes and junction boxes there are and where they run,
// the round section of the tubes, the frame tents at their far ends, the stairs, generators, masts and stores. The script's crater is fifty feet
// across; this one is about twice that, so that its slopes show round the cube (settings.crater).
//
// WHAT IS MISSING. Who and what the film has here, and what the repository could give (nothing of this is built or placed):
//   who or what                     slot                                           in the repository                                    still wanting
//   Thor, in borrowed clothes       at_the_hammer, crater_mud, ridge               core/characters.js figure 'thor-street'               his jeans and shirt of this film; wet, muddy; kneeling, and gripping the hammer
//   Coulson                         cube_walkway, crater_rim, command_trailer_door core/characters.js 'civilian', outfit 'tailored'      his face and hair; a radio
//   Barton                          crane_bucket                                   core/characters.js figure 'hawkeye'                   the plain dark clothes of this scene, and a rain-soaked bow at the draw
//   Sitwell, and the technicians    command trailer (behind its glass; no slot)    core/characters.js 'civilian', outfit 'tailored'      his face; seated poses
//   the big agent in the mud        crater_mud_2                                   core/characters.js 'civilian', 'tactical', 'heroic'   his size; a fighting pose
//   guards and agents               entrance_guard(_2), gate, tube_*, junction_*   core/characters.js 'civilian', outfit 'tactical'      rifles; running and fallen poses
//   scientists                      cube_equipment, cube_floor, lab_*              core/characters.js 'civilian', outfit 'crew'          lab clothes and rain gear
//   Jane Foster                     ridge_2                                        nothing close                                         the character; binoculars
//   Loki, unseen by the others      cube_floor                                     core/characters.js figure 'loki-suit'                 the coat he wears here, to be checked against the film
//   the guard's quad bike           none (vehicle)                                 nothing                                               the model
//   the Pinzgauer Jane arrives in   none (vehicle)                                 nothing                                               the model
//   Mjolnir's glow and lightning    none (effect)                                  core/effects-bolt.js, core/effects-energy.js          placing them, for the moment that needs them
//   damage: torn sheeting, a crushed tube   none                                   nothing                                               the environment is as it was before the fight
//
// THE LAYOUT. CRATER.layout() returns a fresh copy of the default: { settings, props, slots, views }. To change it, set
// window.CRATER_LAYOUT before the scene is built, to an object that is laid over the default, or to a function (default) => layout.
//
//   window.CRATER_LAYOUT = {
//     settings: { rain: .4, wet: .7 },
//     props: [ { id: 'suv_1', x: 30, z: 20 },                                  an id the default has: these fields change, the rest stay
//              { id: 'tent_new', type: 'lab', x: -30, z: 30, ry: .4, options: { w: 6, l: 9 } },     a new id: added
//              { id: 'hammer', remove: true } ],                               taken out (or: remove: ['hammer', 'lift_1'])
//     slots: { gate: { figure: () => myObject3D } },                           a slot filled; a new name makes a new slot
//   };
//
// props: [{ id, type, x, z, y?, ry?, scale?, options? }]   metres; x east, z south, y up; ry in radians, 0 faces +z.
//     x and z default to 0, y to the height of the ground there, ry to 0, scale to 1.
//     Corridors, fences, stairs, cables, boards, tracks and footpaths follow options.points: [[x, z], ...] or [x, z, y] for a point at a
//     set height, measured from the entry's own x, z and turned by its ry. With x, z left out they are places in the scene.
//     The types and their options are in scenes/hammercrater-props.js.
// slots: { name: { x, z, y?, ry?, scale?, figure } }   figure: a function that returns a THREE.Object3D in metres, +y up, front +z, its
//     origin on the ground between the feet; null leaves the slot empty. y defaults to what is underfoot: the floor of a corridor or lab,
//     else the ground. { on: 'lift_1.basket' } in place of x and z stands it on a prop (an anchor the type returns).
//     Anything in a corridor or lab throws its shadow on the sheeting.
// settings: rain 0..1.5, wet 0..1 (how high the water stands and how dark the ground is), wind [x, z] metres a second, crater { r, depth,
//     rim } in metres, scrub 0..1.5 (desert plants), light (all lamps), mirror (puddles show what stands round them), seed.
// An unknown type or a bad entry is reported once in the console and left out.
//
// Of the floodlights the first nine are real lights (five on a phone); two throw shadows, and any more only shine. ?view= picks a camera (VIEWS, below).
window.CRATER = window.CRATER || {};
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, C = c => new T.Color(c), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const { rng, cv, tex } = K, held = {}, once = (k, f) => held[k] ??= f();

  // ------------------------------------------------------------------ the default layout
  const ring = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  const LAYOUT = {
    settings: { rain: 1, wet: 1, wind: [1.7, .6], crater: { r: 16, depth: 4.4, rim: 1.6 }, scrub: 1, light: 1, mirror: true, seed: 616, cast: 'attempt' },
    props: [
      { id: 'hammer', type: 'hammer', x: 0, z: 0, ry: .5 },
      // the containment cube over it, and what is at work in there
      { id: 'cube', type: 'enclosure', x: 0, z: 0, options: { doors: [{ side: 'w' }, { side: 'e' }, { side: 'n' }, { side: 's', at: -2.5, w: 2.1, h: 2.5, deck: false }], ladder: 'e' } },
      { id: 'cube_bench', type: 'equipment', x: -4.5, z: -2.2, ry: 0, options: { kind: 'bench' } }, { id: 'cube_rack_1', type: 'equipment', x: -4.6, z: .3, ry: PI / 2, options: { kind: 'rack' } }, { id: 'cube_rack_2', type: 'equipment', x: -1.6, z: -4.6, options: { kind: 'rack' } }, { id: 'cube_rack_3', type: 'equipment', x: -.8, z: -4.6, options: { kind: 'rack' } },
      { id: 'cube_bench_2', type: 'equipment', x: 2.2, z: -4.5, ry: -PI / 2, options: { kind: 'bench' } }, { id: 'cube_cart', type: 'equipment', x: 4.5, z: -2.4, ry: -.2, options: { kind: 'cart' } }, { id: 'cube_cases', type: 'cases', x: 4.5, z: .6, ry: PI / 2, options: { n: 1 } },
      // access tubes to its walkway from three junction boxes on the crater's lip, and on from those to the tents, the yard and the command trailer
      { id: 'junction_west', type: 'junction', x: -19.4, z: 0, y: 2.6, options: { doors: 'ews', ladder: 'n' } }, { id: 'junction_east', type: 'junction', x: 19.4, z: 0, y: 2.6, options: { doors: 'ews', ladder: 'n' } }, { id: 'junction_north', type: 'junction', x: 0, z: -19.4, y: 2.6, options: { doors: 'ns', ladder: 'e' } },
      { id: 'tube_west', type: 'corridor', options: { points: [[-5.5, 0, -.35], [-17.6, 0, 2.6]] } }, { id: 'tube_east', type: 'corridor', options: { points: [[5.5, 0, -.35], [17.6, 0, 2.6]] } }, { id: 'tube_north', type: 'corridor', options: { points: [[0, -5.5, -.35], [0, -17.6, 2.6]] } },
      { id: 'corridor_west', type: 'corridor', options: { points: [[-21.2, 0, 2.6], [-30, -1.6, 1.5], [-39.6, -3]], contents: [[4, .7, 'cart'], [9.6, .72, 'rack'], [15.4, .72, 'cases']] } },
      { id: 'corridor_east', type: 'corridor', options: { points: [[21.2, 0, 2.6], [30, -5.6, 1.5], [39.4, -13]], contents: [[4, -.7, 'cases'], [12, .7, 'cart'], [19, -.7, 'rack']] } },
      { id: 'corridor_north', type: 'corridor', options: { points: [[0, -21.2, 2.6], [-.5, -29, 1.2], [-1, -35.6]], contents: [[5, .7, 'cart'], [11, -.7, 'rack']] } },
      { id: 'tube_entrance', type: 'corridor', options: { points: [[-19.4, 1.8, 2.6], [-20.6, 11, 1.3], [-26, 22]], end: 'flap', contents: [[17, .7, 'cases']] } },
      { id: 'tube_command', type: 'corridor', options: { points: [[19.4, 1.8, 2.6], [22.4, 11.9]] } },
      { id: 'command_trailer', type: 'cabin', x: 25, z: 13.4, options: { w: 9.4, d: 2.8, color: '#9aa3a3', glass: true } },
      { id: 'pit_stairs', type: 'stairs', options: { points: [[-6.2, 11.5, 1.45], [-3.4, 6.9, -2.3]] } },
      { id: 'pit_boards', type: 'boards', options: { points: [[-3.3, 6.7], [-2.5, 4.4]] } }, { id: 'pit_boards_2', type: 'boards', options: { points: [[-8.4, 15.6], [-6.4, 11.9]] } },
      { id: 'lab_west', type: 'lab', x: -44, z: -4, options: { l: 16, contents: [[3, -2.6, 'bench'], [3.2, 2.7, 'rack'], [6, 2.6, 'bench'], [8.4, -2.7, 'rack'], [10.6, -2.6, 'bench'], [13, 2.6, 'cart']] } },
      { id: 'lab_east', type: 'lab', x: 44, z: -18, options: { l: 18, contents: [[3, 2.7, 'rack'], [5.2, 2.7, 'rack'], [6, -2.6, 'bench'], [10, 2.6, 'bench'], [14, -2.7, 'cases'], [16, 2.5, 'cart']] } },
      { id: 'lab_north', type: 'lab', x: -1, z: -39.6, ry: PI / 2, options: { w: 8, l: 16, h: 3.9, contents: [[4, 2.3, 'bench'], [8, -2.3, 'rack'], [11, 2.3, 'cases']] } },
      // security
      { id: 'fence', type: 'fence', options: { points: [[60, 31], [60, 41], [53, 48], [-57, 48], [-64, 41], [-64, -48], [-57, -55], [53, -55], [60, -48], [60, 22]], signs: 7, side: -1 } },
      { id: 'gate', type: 'gate', x: 60, z: 26.5, ry: PI / 2, options: { w: 8.8, open: .82 } },
      { id: 'gate_barriers', type: 'barrier', x: 66, z: 20.6, ry: .25, options: { n: 2 } },
      { id: 'gate_barriers_2', type: 'barrier', x: 67, z: 33, ry: -.3, options: { n: 2 } },
      // light
      { id: 'flood_nw', type: 'floodlight', x: -21, z: -21, options: { aim: [1, 2], shadow: true } },
      { id: 'flood_ne', type: 'floodlight', x: 22, z: -20.5, options: { aim: [-2, 1] } },
      { id: 'cube_light_1', type: 'floodlight', x: 4.7, z: 4.7, y: 2.75, options: { kind: 'head', aim: [0, 0], angle: .3, power: 2.3, shadow: true } },
      { id: 'cube_light_2', type: 'floodlight', x: -4.7, z: -4.7, y: 2.75, options: { kind: 'head', aim: [0, 0], angle: .34, power: 1.8 } },
      { id: 'pit_light_1', type: 'floodlight', x: -3, z: 2.4, options: { kind: 'stand', aim: [0, 0] } },
      { id: 'flood_se', type: 'floodlight', x: 30, z: 21.5, options: { aim: [8, 6] } },
      { id: 'flood_gate', type: 'floodlight', x: 53, z: 37, options: { aim: [60, 25], color: '#fff0d6' } },
      { id: 'flood_yard', type: 'floodlight', x: -30, z: 40, options: { aim: [-18, 24], angle: .95, color: '#fff0d6', power: 2.3 } },
      { id: 'flood_yard_2', type: 'floodlight', x: 29, z: 38, options: { aim: [24, 28], angle: .95, color: '#fff0d6', power: 2.3 } },
      // round the yard
      // the crane bucket, out over the cube
      { id: 'lift_1', type: 'lift', x: 10.5, z: 20.5, ry: -2.67, options: { reach: 19, up: .66 } },
      { id: 'cabin_1', type: 'cabin', x: 46, z: 1.5, ry: -PI / 2 }, { id: 'cabin_2', type: 'cabin', x: 46, z: 8.6, ry: -PI / 2, options: { color: '#7d8a8c' } },
      { id: 'container_1', type: 'container', x: -56, z: 20, ry: PI / 2 }, { id: 'container_2', type: 'container', x: -56, z: 28, ry: PI / 2 + .03, options: { color: '#4b5a50' } }, { id: 'container_3', type: 'container', x: 33, z: -46, ry: .1, options: { color: '#68625a' } },
      { id: 'generator_1', type: 'generator', x: -27, z: -14.5, ry: .5 }, { id: 'generator_2', type: 'generator', x: 34, z: -1.5, ry: 1.4, options: { color: '#6a6f62' } }, { id: 'generator_3', type: 'generator', x: -50.5, z: 13, ry: .1 },
      { id: 'antenna', type: 'antenna', x: 52, z: -36, options: { h: 9, dish: 1.1 } }, { id: 'antenna_2', type: 'antenna', x: -53, z: -20, options: { h: 7, dish: .8 } },
      { id: 'suv_1', type: 'vehicle', x: 37, z: 21, ry: -1.9, options: { kind: 'suv' } }, { id: 'suv_2', type: 'vehicle', x: 41.5, z: 34, ry: -2.6, options: { kind: 'suv' } }, { id: 'suv_3', type: 'vehicle', x: 53, z: 27, ry: -1.65, options: { kind: 'suv', lit: 1 } }, { id: 'suv_4', type: 'vehicle', x: 46.5, z: 36, ry: -2.7, options: { kind: 'suv' } },
      { id: 'van_1', type: 'vehicle', x: 13, z: 34, ry: 1.4, options: { kind: 'van', color: '#16181b' } }, { id: 'van_2', type: 'vehicle', x: -47.5, z: 31, ry: 2.6, options: { kind: 'van', color: '#c9cbc8' } },
      { id: 'truck_1', type: 'vehicle', x: -30, z: 31, ry: 1.9, options: { kind: 'truck', color: '#2f3634', color2: '#9a9d98' } }, { id: 'pickup_1', type: 'vehicle', x: -9, z: 37, ry: -1.35, options: { kind: 'pickup', color: '#5a5f60' } }, { id: 'pickup_2', type: 'vehicle', x: 36, z: 9.5, ry: .25, options: { kind: 'pickup', color: '#20262b' } },
      { id: 'cases_1', type: 'cases', x: 39.7, z: -5.4, ry: .2, options: { n: 3 } }, { id: 'cases_2', type: 'cases', x: -33.5, z: 21, ry: .8, options: { n: 2 } }, { id: 'cases_3', type: 'cases', x: 16.5, z: 26.8, ry: .4, options: { n: 2 } }, { id: 'cases_4', type: 'cases', x: 3.6, z: 27.6, ry: -.2, options: { n: 2 } },
      { id: 'barrels_1', type: 'barrels', x: -53, z: 6, options: { n: 5 } }, { id: 'barrels_2', type: 'barrels', x: 31.5, z: 4, ry: .5, options: { n: 4 } },
      { id: 'tarp_1', type: 'tarp', x: -38.5, z: 34, ry: .5 }, { id: 'tarp_2', type: 'tarp', x: 21, z: 36, ry: 1.2, options: { w: 3.4, d: 2.2, h: 1.4, color: '#5a5644' } }, { id: 'tarp_3', type: 'tarp', x: 42, z: 14.6, ry: .1, options: { w: 2.2, h: .9 } },
      ...[.5, 2.2, 2.75, 3.6, 4.2, 5.4].map((a, i) => { const [x, z] = ring(18.4, a); return { id: 'instrument_' + (i + 1), type: 'instrument', x, z, ry: a + PI }; }),
      { id: 'instrument_7', type: 'instrument', x: 2, z: -1.5, ry: -.93 }, { id: 'instrument_8', type: 'instrument', x: -1.9, z: -1.7, ry: .84 },
      { id: 'cable_1', type: 'cable', options: { points: [[-27.4, -13], [-20, -14], [-12, -10], [-6.4, -6], [-4.4, -3.4], [-3.1, 1.9]] } }, { id: 'cable_2', type: 'cable', options: { points: [[34, 0], [32, 9], [32.6, 17], [30, 20.4]] } }, { id: 'cable_3', type: 'cable', options: { points: [[33, -2], [24, -7], [12, -8], [6.4, -4], [4.8, -2.8]] } }, { id: 'cable_4', type: 'cable', options: { points: [[-27, -12], [-29.4, 0], [-30, 12], [-22, 26], [-8, 27.4], [3, 26.4]] } }, { id: 'cable_5', type: 'cable', options: { points: [[36, -2], [43, -3], [44.8, -1]] } },
      { id: 'boards_1', type: 'boards', options: { points: [[43.4, 9.6], [42.6, 2], [42.8, -7.8]] } }, { id: 'boards_3', type: 'boards', options: { points: [[21.6, 16.4], [21.4, 22], [19, 27]] } }, { id: 'boards_2', type: 'boards', options: { points: [[-26.8, 23.4], [-30, 27.4]] } },
      // the ground
      { id: 'road', type: 'track', options: { points: [[190, -20], [120, 14], [82, 27], [60, 26.5], [46, 27], [30, 29.5], [8, 31], [-14, 33], [-34, 27], [-46, 24]], passes: 5, deep: 1.1 } },
      { id: 'track_1', type: 'track', options: { points: [[50, 27], [43, 30], [42, 35]], passes: 2 } }, { id: 'track_2', type: 'track', options: { points: [[48, 27], [42, 24], [36, 20], [33, 12], [36, 8]], passes: 3 } }, { id: 'track_3', type: 'track', options: { points: [[24, 30], [15, 33.5], [2, 37], [-9, 37.2], [-22, 36], [-32, 31]], passes: 3 } }, { id: 'track_4', type: 'track', options: { points: [[-30, 28], [-42, 28], [-49, 33]], passes: 2 } }, { id: 'track_5', type: 'track', options: { points: [[34, 26], [24, 25], [12, 21.4]], passes: 2, w: 1.9 } }, { id: 'track_6', type: 'track', options: { points: [[36, 8], [36, -4], [36, -26], [32, -40]], passes: 2 } },
      { id: 'steps_1', type: 'footpath', options: { points: [[-2.5, 4.6], [-1.8, 1.6], [1.7, 1.9], [2.8, -.6], [.6, -2.6], [-2.7, -1.2], [-2.2, 2.6]], n: 4 } }, { id: 'steps_2', type: 'footpath', options: { points: [[43, 8], [36, 16], [28, 18.6], [21.6, 17], [14, 26], [0, 27.4], [-14, 26.4], [-26, 23.6]], n: 4 } }, { id: 'steps_3', type: 'footpath', options: { points: [[-38, 30], [-30, 27], [-26.6, 23.4]], n: 3 } }, { id: 'steps_4', type: 'footpath', options: { points: [[-10, 26], [-8, 17.6], [-7, 13.6]], n: 3 } },
      { id: 'mud_pit', type: 'mud', x: 0, z: 0, options: { r: 6.4, water: .2 } }, { id: 'mud_gate', type: 'mud', x: 56, z: 27, options: { r: 9, water: .5 } }, { id: 'mud_yard', type: 'mud', x: 38, z: 27, options: { r: 13, water: .55 } }, { id: 'mud_south', type: 'mud', x: 10, z: 32, options: { r: 10, water: .45 } }, { id: 'mud_west', type: 'mud', x: -36, z: 27, options: { r: 12, water: .5 } }, { id: 'mud_east', type: 'mud', x: 38, z: 3, options: { r: 9, water: .4 } }, { id: 'mud_lab', type: 'mud', x: -36, z: -10, options: { r: 8, water: .3 } }, { id: 'mud_north', type: 'mud', x: 34, z: -32, options: { r: 9, water: .35 } },
    ],
    slots: {
      // in the cube
      at_the_hammer: { x: .1, z: -.49, ry: -.2, figure: null }, cube_floor: { x: 2.6, z: 2.4, ry: -2.3, figure: null }, cube_equipment: { x: -3.5, z: -2.2, ry: -PI / 2, figure: null }, cube_walkway: { x: 1.4, z: -4.75, figure: null }, cube_walkway_east: { x: 4.8, z: 2.2, ry: -PI / 2, figure: null },
      // in the crater and on its lip
      cube_door: { x: -2.5, z: 6.7, ry: PI, figure: null }, crater_mud: { x: 3.2, z: 7.6, ry: -2.7, figure: null }, crater_mud_2: { x: 4.4, z: 8.6, ry: -2.5, figure: null }, crater_rim: { x: 5, z: 16.6, ry: -2.85, figure: null },
      // in the tubes
      entrance_tube: { x: -20.4, z: 10, ry: PI, figure: null }, entrance_guard: { x: -28.4, z: 23.4, ry: -.5, figure: null }, entrance_guard_2: { x: -24, z: 24.2, ry: -.4, figure: null }, junction_west: { x: -19.4, z: .3, ry: PI / 2, figure: null }, junction_east: { x: 19.4, z: -.3, ry: -PI / 2, figure: null }, junction_north: { x: .4, z: -19.4, figure: null },
      tube_west: { x: -10.5, z: .2, ry: PI / 2, figure: null }, tube_west_2: { x: -8.6, z: -.3, ry: -PI / 2, figure: null }, tube_east: { x: 11, z: 0, ry: -PI / 2, figure: null }, tube_north: { x: 0, z: -11, figure: null },
      lab_west: { x: -44, z: -5, ry: PI / 2, figure: null }, lab_east: { x: 44, z: -17, ry: -PI / 2, figure: null }, lab_north: { x: 0, z: -39.6, figure: null },
      // round the site
      command_trailer_door: { on: 'command_trailer.door', figure: null }, crane_bucket: { on: 'lift_1.basket', ry: -2.67, figure: null }, yard: { x: 33, z: 25.4, ry: -.6, figure: null }, gate: { x: 57.4, z: 22.4, ry: PI / 2, figure: null }, gate_outside: { x: 64.5, z: 30.4, ry: PI / 2, figure: null }, cabin_door: { on: 'cabin_1.door', ry: -PI / 2, figure: null },
      ridge: { x: -56, z: 131, ry: 2.78, figure: null }, ridge_2: { x: -54.4, z: 131.2, ry: 2.78, figure: null },
    },
    views: {},
  };
  const copy = o => typeof o === 'function' || !o || typeof o !== 'object' ? o : Array.isArray(o) ? o.map(copy) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, copy(v)]));
  const layout = () => copy(LAYOUT), wrong = m => console.error('hammercrater: ' + m);
  function resolve(over) {
    const base = layout(); if (!over) return base;
    if (typeof over === 'function') { try { return over(base) || base; } catch (e) { wrong('CRATER_LAYOUT failed (' + e.message + '); the default layout is used'); return layout(); } }
    Object.assign(base.settings, over.settings, over.settings?.crater ? { crater: { ...base.settings.crater, ...over.settings.crater } } : null);
    const gone = new Set(over.remove || []);
    if (over.props && !Array.isArray(over.props)) wrong('props must be a list; it is ignored'); else for (const p of over.props || []) { const had = p && p.id != null && base.props.find(q => q?.id === p.id); if (p?.remove) gone.add(p.id); else if (had) Object.assign(had, p, { options: { ...had.options, ...p.options } }); else base.props.push(p); }
    base.props = base.props.filter(p => !gone.has(p?.id));
    for (const [n, s] of Object.entries(over.slots || {})) if (s === null) delete base.slots[n]; else base.slots[n] = { ...base.slots[n], ...s };
    Object.assign(base.views, over.views); return base;
  }

  // ------------------------------------------------------------------ the land
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483589); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function noise(x, y, z = 0) { const i = Math.floor(x), j = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j); return lerp(lerp(hash(i, j, z), hash(i + 1, j, z), u), lerp(hash(i, j + 1, z), hash(i + 1, j + 1, z), u), v); }
  const fbm = (x, y, z, n = 3) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z + i); t += a; a *= .5; const q = x * 1.62 + y * 1.18; y = y * 1.62 - x * 1.18 + 7.3; x = q + 3.1; } return s / t; };
  const ridge = (x, y, z, n = 3) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { const v = 1 - Math.abs(noise(x, y, z + i) * 2 - 1); s += a * v * v; t += a; a *= .5; x = x * 2.1 + 5.2; y = y * 2.1 + 1.3; } return s / t; };
  // The ground's height. A bowl with a flat floor under a slope that steepens to a raised rim, thrown rock banked up outside it and
  // thinning with distance; round that a graded yard, then open desert, and mesas a kilometre or two away.
  function lay(set) {
    const { r: R0, depth, rim } = set.crater, z0 = set.seed % 97;
    return (x, z) => {
      const r = Math.hypot(x, z), a = Math.atan2(x, z), ca = Math.sin(a), sa = Math.cos(a), R = R0 * (1 + .075 * (fbm(ca * 1.3 + 9, sa * 1.3 + 9, z0) - .5) * 2), u = r / R, crest = rim * (1 + .8 * (noise(ca * 2.6 + 5, sa * 2.6 + 5, z0 + 3) - .5));
      const open = sm(62, 170, r); let y = (fbm(x * .045, z * .045, z0 + 5, 2) - .5) * .34 * (1 - open) + open * ((fbm(x * .011, z * .011, z0 + 6, 4) - .5) * 5.5 + (ridge(x * .034, z * .034, z0 + 8, 2) - .45) * .8);
      if (u < 1) { const k = sm(.2, 1.02, u), wall = Math.sin(PI * clamp((u - .2) / .8, 0, 1)), wx = (fbm(x * .11, z * .11, z0 + 17, 2) - .5) * 3.2, g = lerp(fbm(x * .16, z * .16, z0 + 18, 3), ridge(ca * 4.2 + wx, sa * 4.2 - wx, z0 + 11, 2), .5) * sm(.24, .6, u) + .42 * (1 - sm(.24, .6, u)), step = Math.sin(u * 17 + 5 * noise(ca * 3 + 2, sa * 3 + 2, z0 + 12)); y = lerp(-depth, crest, Math.pow(k, 1.12)) + wall * ((g - .42) * 2 + step * .2 + (fbm(x * .5, z * .5, z0 + 13, 3) - .5) * .9) + (1 - k) * (fbm(x * .28, z * .28, z0 + 14, 3) - .5) * .42 + .42 * Math.exp(-r * r / 2.2); }
      else if (u < 5) { const e = Math.pow(u, -3.6), lump = sm(1, 1.12, u) * sm(3.4, 1.3, u); y += crest * e + lump * ((fbm(x * .22, z * .22, z0 + 15, 3) - .46) * 1.5 * (.25 + e) + (ridge(ca * 9, sa * 9, z0 + 16, 2) - .45) * .5 * e); }
      { const ex = (x + 60) * .9 + (z - 138) * .42, ez = (z - 138) * .9 - (x + 60) * .42, e = ez / (ez < 0 ? 20 : 46); if (Math.abs(ex) < 260 && e > -4) y += 14 * (.75 + .5 * noise(ex * .02, 3, z0 + 24)) * Math.exp(-e * e) * sm(-250, -60, ex) * sm(130, 40, ex); }   // a ridge to the south-west, with the site in full view from it
      if (r > 700) { const m = fbm(x / 1050 + 4.4, z / 1050 + 1.7, z0 + 20, 3), t = sm(.52, .575, m), cap = 70 + 70 * noise(x / 1900 + 3, z / 1900, z0 + 21); y += sm(700, 1150, r) * (t * cap + sm(.42, .53, m) * 26 + t * (fbm(x * .02, z * .02, z0 + 22, 2) - .5) * 9); }
      return y;
    };
  }
  // A tiling height map for the grain of the ground: lumps, grit and small stones.
  const grain = () => once('grain', () => { const n = 512, H0 = new Float32Array(n * n), w = (a, m) => (a % m + m) % m, s = t => t * t * (3 - 2 * t); for (let o = 0, f = 5, a = 1; o < 6; o++, f *= 2, a *= .6) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), p = s(u - i), q = s(v - j), h = (c, d) => hash(w(i + c, f), w(j + d, f), o + 40); H0[y * n + x] += a * lerp(lerp(h(0, 0), h(1, 0), p), lerp(h(0, 1), h(1, 1), p), q); }
    const R = rng(77); for (let k = 0; k < 420; k++) { const cx = R() * n, cy = R() * n, r = 2 + R() ** 3 * 9, h = .25 + R() * .3; for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) { const d = Math.hypot(x, y * 1.2) / r; if (d < 1) { const i = w(Math.round(cy) + y, n) * n + w(Math.round(cx) + x, n); H0[i] = Math.max(H0[i], H0[i] * .6 + .55 + h * Math.sqrt(1 - d * d)); } } }
    let lo = 9, hi = 0; for (const v of H0) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const t = tex(cv(n, n, g => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 255 * (H0[i] - lo) / (hi - lo); d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }), false); return K.shared(t); });

  // Marks on the ground, drawn once on a sheet laid over the compound. Red is height (128 level, ruts darker, ridges lighter), green churned
  // mud, blue where water gathers.
  const SPAN = 150;
  function marks(lite) {
    const n = lite ? 1024 : 2048, k = n / SPAN, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), P = p => [(p[0] + SPAN / 2) * k, (p[1] + SPAN / 2) * k], R = rng(1207);
    g.fillStyle = '#000'; g.fillRect(0, 0, n, n); const height = [];   // heights are drawn last, over churn and water, each in its own channel
    const line = (pts, off) => { const q = new T.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1]))), m = Math.max(8, Math.round(q.getLength() / .6)), out = []; for (let i = 0; i <= m; i++) { const u = i / m, p = q.getPointAt(u), t = q.getTangentAt(u); out.push(P([p.x - t.z * off(u, i), p.z + t.x * off(u, i)])); } return out; };
    const stroke = (g2, L, w, col, dash) => { g2.strokeStyle = col; g2.lineWidth = w * k; g2.lineCap = dash ? 'butt' : 'round'; g2.lineJoin = 'round'; g2.setLineDash(dash ? dash.map(d => d * k) : []); g2.beginPath(); L.forEach((p, i) => i ? g2.lineTo(...p) : g2.moveTo(...p)); g2.stroke(); g2.setLineDash([]); };
    return {
      track(pts, o) { for (let q = 0; q < o.passes; q++) { const j = q ? (R() - .5) * 1.5 : 0, f = R() * 6, wob = u => j + Math.sin(u * 9 + f) * .22; g.globalCompositeOperation = 'lighten'; stroke(g, line(pts, wob), o.w + 1.4, 'rgba(0,150,0,.5)'); for (const s of [-1, 1]) { const L = line(pts, u => wob(u) + s * o.w / 2); stroke(g, L, .7, 'rgba(0,230,60,.55)'); height.push([L, o.deep * (q ? .75 : 1)]); } } },
      feet(pts, o) { for (let q = 0; q < o.n; q++) { const j = (R() - .5) * 1.1, L = line(pts, u => j + Math.sin(u * 11 + q) * .3); g.globalCompositeOperation = 'lighten'; stroke(g, L, .9, 'rgba(0,120,0,.4)'); height.push([L, 0, q]); } },
      patch(x, z, r, water) { g.globalCompositeOperation = 'lighten'; for (let i = 0; i < 26; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * .75, [u, v] = P([x + Math.cos(a) * d, z + Math.sin(a) * d]), q = (.25 + R() * .5) * r * k, h = g.createRadialGradient(u, v, 0, u, v, q); h.addColorStop(0, `rgba(0,235,${255 * water | 0},.75)`); h.addColorStop(1, `rgba(0,235,${255 * water | 0},0)`); g.fillStyle = h; g.beginPath(); g.arc(u, v, q, 0, TAU); g.fill(); } },
      done() {
        const c2 = document.createElement('canvas'); c2.width = c2.height = n; const h = c2.getContext('2d'); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n); const lv = v => { const b = clamp(128 + v * 128, 0, 255) | 0; return `rgb(${b},${b},${b})`; };
        for (const [L, d] of height) if (d) { h.globalAlpha = .8; stroke(h, L, .52, lv(.2 * d)); } h.globalAlpha = 1; for (const [L, d] of height) if (d) { stroke(h, L, .3, lv(-.42 * d)); h.globalAlpha = .55; stroke(h, L, .27, lv(-.18 * d), [.1, .16]); h.globalAlpha = 1; }
        for (const [L, d, q] of height) if (!d) L.forEach((p, i) => { if (!i) return; const a = L[i - 1], t = Math.atan2(p[1] - a[1], p[0] - a[0]), s = (i + q) % 2 ? 1 : -1, x = p[0] - Math.sin(t) * s * .13 * k, y = p[1] + Math.cos(t) * s * .13 * k; for (const [e, v] of [[1.35, .09], [1, -.3]]) { h.fillStyle = lv(v); h.beginPath(); h.ellipse(x, y, .15 * k * e, .06 * k * e, t, 0, TAU); h.fill(); } });
        const A = g.getImageData(0, 0, n, n), B = h.getImageData(0, 0, n, n).data, D = A.data; for (let i = 0; i < D.length; i += 4) { D[i] = B[i]; D[i + 3] = 255; const x = i / 4 % n, y = i / 4 / n | 0, e = Math.min(x, y, n - 1 - x, n - 1 - y); if (e < 12) { const f = e / 12; D[i] = lerp(128, D[i], f); D[i + 1] *= f; D[i + 2] *= f; } }
        g.putImageData(A, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; t.flipY = false; return { tex: t, at: new T.Vector4(-SPAN / 2, -SPAN / 2, 1 / SPAN, 1 / n) };
      },
    };
  }
  function land(S, H, set, mat, lite) {
    const A = lite ? 256 : 400, rs = [0], R = set.crater.r, step = lite ? .75 : .54; for (let r = .35; r < R * 2.9; r += step) rs.push(r); for (let r = R * 2.9; r < 5200; r += Math.max(step * 1.5, r * .035)) rs.push(r);
    const w = A + 1, n = rs.length * w, P = new Float32Array(n * 3), L = new Float32Array(n * 3), I = new Uint32Array((rs.length - 1) * A * 6), c = C(0), DRY = C('#80664d'), TAN = C('#937a5f'), DEEP = C('#675141'), PALE = C('#aa9b84'), RED = C('#7d5742'); let i = 0;
    for (const r of rs) for (let j = 0; j <= A; j++, i++) {
      const a = j / A * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r, y = H(x, z), u = r / R; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      const m = fbm(x * .06, z * .06, 31, 3), e = 1 + r * .02, s = r < 1400 || r % 2 < 1 ? Math.hypot(H(x + e, z) - y, H(x, z + e) - y) / e : 0; c.copy(DRY).lerp(TAN, sm(.35, .7, m)); if (u < 1.5) { const bed = noise(y * 1.35 + noise(x * .1, z * .1, 33) * 2, 5, 34); c.lerp(DEEP, sm(1.5, .7, u) * .8).lerp(bed > .55 ? PALE : RED, sm(.2, .6, s) * sm(1.1, .8, u) * .55); } if (u > 1 && u < 3.2) c.lerp(PALE, sm(.5, .75, ridge(Math.sin(a) * 9, Math.cos(a) * 9, 35, 2)) * sm(3.2, 1.2, u) * .35); if (r > 600) c.lerp(y > 30 && noise(y * .09, 3, 36) > .5 ? RED : DEEP, sm(.2, .8, s) * .8);
      L[i * 3] = c.r; L[i * 3 + 1] = c.g; L[i * 3 + 2] = c.b;
    }
    let q = 0; for (let j = 0; j + 1 < rs.length; j++) for (let k = 0; k < A; k++) { const a = j * w + k; I[q++] = a; I[q++] = a + w; I[q++] = a + 1; I[q++] = a + 1; I[q++] = a + w; I[q++] = a + w + 1; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(L, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals();
    const N = g.attributes.normal; for (let j = 0; j < rs.length; j++) { const a = j * w, b = a + A, v = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    // drawn in eight wedges, for the same reason as the plants
    const W = 8; for (let w = 0; w < W; w++) {
      const J = [], a0 = w * A / W; for (let j = 0; j + 1 < rs.length; j++) for (let k = a0; k < a0 + A / W; k++) { const a = j * (A + 1) + k; J.push(a, a + A + 1, a + 1, a + 1, a + A + 1, a + A + 2); }
      const p = new T.BufferGeometry(), far = rs[rs.length - 1], c = PI / W, m = new T.Mesh(p, mat), q = (w + .5) * TAU / W; for (const n of ['position', 'color', 'normal']) p.setAttribute(n, g.attributes[n]); p.setIndex(J); p.boundingSphere = new T.Sphere(V(Math.sin(q) * far / 2 / Math.cos(c), 0, Math.cos(q) * far / 2 / Math.cos(c)), far / 2 / Math.cos(c) + 1);
      m.name = 'Ground'; m.receiveShadow = true; m.castShadow = false; Object.assign(m.userData, { keep: true, noContact: true, dry: true }); S.add(m);
    }
  }

  // Stones and desert plants. free(x, z): how much may grow there, 0 to 1.
  function scatter(S, H, set, U, extra, free, lite) {
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), c = C(0), R = rng(set.seed + 41), few = lite ? .4 : 1;
    // Each kind in six wedges round the crater, so that what is behind the camera is not drawn.
    const inst = (name, g, mat, all, o = {}) => { for (let w = 0; w < 6; w++) wedge(name, g, mat, all.filter(e => Math.min(5, (Math.atan2(e[2], e[0]) + PI) / TAU * 6 | 0) === w), o); }, wedge = (name, g, mat, L, o) => { if (!L.length) return; const m = new T.InstancedMesh(g, mat, L.length); L.forEach(([x, y, z, sx, sy, sz, rx, ry, rz, col, k], i) => { m.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V(sx, sy, sz))); m.setColorAt(i, c.set(col).multiplyScalar(k)); }); m.name = name; m.castShadow = o.cast !== false; m.receiveShadow = true; m.frustumCulled = false; Object.assign(m.userData, { noContact: true, dry: !!o.dry }); S.add(m); };
    // A stone: what a number of flat cuts leave of a block, more of them for the bigger ones.
    const stone = (s, fine) => once('stone' + s + fine, () => {
      const r = rng(90 + s), F = [], n = [9, 13, 24][fine], P = [], N = []; for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + .5) / n + (r() - .5) * .25, a = i * 2.4 + r() * .7, c = Math.sqrt(Math.max(0, 1 - u * u)); F.push([V(c * Math.cos(a), u, c * Math.sin(a)).normalize(), .62 + r() * .3]); }
      for (const [m, d] of F) {
        const e = V(Math.abs(m.y) < .9 ? 0 : 1, Math.abs(m.y) < .9 ? 1 : 0, 0).cross(m).normalize(), f = m.clone().cross(e); let q = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, y]) => m.clone().multiplyScalar(d).addScaledVector(e, x).addScaledVector(f, y));
        for (const [w, k] of F) { if (w === m || !q.length) continue; const o = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], x = a.dot(w) - k, y = b.dot(w) - k; if (x <= 0) o.push(a); if (x * y < 0) o.push(a.clone().lerp(b, x / (x - y))); }); q = o; }
        const c = q.reduce((a, b) => a.add(b), V()).divideScalar(q.length || 1), k = v => V(v.x * 1.2, v.y * .8, v.z), h = V(m.x / 1.2, m.y / .8, m.z).normalize(); q.forEach((a, i) => { for (const v of [c, a, q[(i + 1) % q.length]]) { P.push(...k(v).toArray()); N.push(...h.clone().lerp(v.clone().normalize(), .12).normalize().toArray()); } });
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return K.shared(g);
    });
    const wetStone = CRATER.rock(U), dim = lerp(1, .55, set.wet); wetStone.userData.keep = true;
    const COL = ['#8a745c', '#97836a', '#7a5f4b', '#a3927a', '#875f49'], sets = [[], [], [], [], [], []], R0 = set.crater.r, size = (least, most) => Math.min(most, least * (1 - R()) ** -.62);   // many small ones to each big one
    const put = (x, z, s, col, y, cut) => sets[(R() * 2 | 0) + (cut ?? (s > .24 ? 4 : s > .085 ? 2 : 0))].push([x, (y ?? H(x, z) - s * .16) + s * .05, z, s * (.8 + R() * .5), s * (.6 + R() * .5), s * (.8 + R() * .5), R() * .8, R() * 6, R() * .8, col || COL[R() * 5 | 0], dim * (.8 + R() * .35)]);
    for (const e of extra) put(e.x, e.z, e.s, e.c, e.y, 4);
    for (let i = 0; i < 1200 * few; i++) { const a = R() * TAU, r = R0 * (.3 + .75 * Math.sqrt(R())), x = Math.sin(a) * r, z = Math.cos(a) * r; if (free(x, z) < .001 && r > R0 * .95) continue; put(x, z, size(.03, .7)); }
    for (let i = 0; i < 1500 * few; i++) { const a = R() * TAU, r = R0 * (1 + 1.5 * R() ** 2), x = Math.sin(a) * r, z = Math.cos(a) * r, s = size(.035, 1.05); if (free(x, z) < (s > .2 ? .05 : .001)) continue; put(x, z, s); }
    for (let i = 0; i < 1100 * few; i++) { const a = R() * TAU, r = 60 + 260 * R() ** 1.4, x = Math.sin(a) * r, z = Math.cos(a) * r; put(x, z, size(.08, 1.6)); }
    sets.forEach((L, i) => inst('Stones', stone(i, lite ? Math.min(1, i >> 1) : i >> 1), wetStone, L, { dry: true, cast: i > 3 }));
    // plants
    const dens = set.scrub, leaf = K.leaves.mat, SAGE = ['#c9bfb0', '#b3a896', '#cfc5b8', '#a59b8a'], bush = [], juni = [], junc = [], grass = [], yucca = [];
    const spot = (r0, r1, pw) => { const a = R() * TAU, r = lerp(r0, r1, R() ** pw); return [Math.sin(a) * r, Math.cos(a) * r, r]; };
    for (let i = 0; i < 2600 * dens * few; i++) { const [x, z, r] = spot(30, 330, 1.25), f = free(x, z); if (R() > f || noise(x * .05, z * .05, 61) < .3) continue; const s = .28 + R() * .5; bush.push([x, H(x, z) + s * .55, z, s * 1.15, s * (.75 + R() * .3), s * 1.15, 0, R() * 6, 0, SAGE[R() * 4 | 0], (.7 + R() * .4) * lerp(1, .72, set.wet)]); }
    for (let i = 0; i < 150 * dens * few; i++) { const [x, z] = spot(72, 420, 1.1); if (free(x, z) < .9) continue; const s = 1 + R() * 1.1, y = H(x, z); for (let j = 0; j < 4; j++) { const a = j * 1.9 + R(), q = s * (.55 + R() * .25); (j ? junc : juni).push([x + Math.cos(a) * s * .45 * (j ? 1 : 0), y + s * (j ? .55 + R() * .45 : .9), z + Math.sin(a) * s * .45 * (j ? 1 : 0), q, q * 1.15, q, 0, R() * 6, 0, '#4b5a3c', .6 + R() * .3]); } }
    for (let i = 0; i < 5200 * dens * few; i++) { const [x, z] = spot(27, 190, 1.3), f = free(x, z); if (R() > f * .95 + .02 || noise(x * .09, z * .09, 63) < .36) continue; const s = .22 + R() * .3; grass.push([x, H(x, z) - .02, z, s, s * (.8 + R() * .6), s, 0, R() * 6, 0, R() < .7 ? '#a08a58' : '#7f7a50', (.65 + R() * .4) * lerp(1, .75, set.wet)]); }
    for (let i = 0; i < 260 * dens * few; i++) { const [x, z] = spot(46, 240, 1.2); if (free(x, z) < .8) continue; const s = .5 + R() * .5; yucca.push([x, H(x, z), z, s, s, s, 0, R() * 6, 0, '#6d7a56', .7 + R() * .35]); }
    inst('Sage', K.leaves.clump(true), leaf, bush, { dry: true, cast: false }); inst('Juniper', K.leaves.clump(true), leaf, juni.concat(junc), { dry: true, cast: false });
    const blades = (n, up, w, bow, seed) => once('blades' + n + seed, () => { const P = [], Nn = [], r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * TAU, l = .7 + r() * .5, e = up * (.6 + r() * .6), d = [Math.cos(a), Math.sin(a)], q = [-d[1] * w, d[0] * w], b = [d[0] * .06, 0, d[1] * .06], m = [d[0] * Math.cos(e) * l * .5, Math.sin(e) * l * .55, d[1] * Math.cos(e) * l * .5], t = [d[0] * Math.cos(e) * l * (1 + bow * .4), Math.sin(e) * l * (1 - bow * .35), d[1] * Math.cos(e) * l * (1 + bow * .4)]; const push = (...v) => v.forEach(p => { P.push(...p); Nn.push(d[0] * .35, .9, d[1] * .35); }); const s = (p, k, y = 0) => [p[0] + q[0] * k, p[1] + y, p[2] + q[1] * k]; push(s(b, 1), s(b, -1), s(m, .8), s(m, .8), s(b, -1), s(m, -.8), s(m, .8), s(m, -.8), t); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); return K.shared(g); });
    const blade = new T.MeshStandardMaterial({ roughness: lerp(.9, .5, set.wet), side: T.DoubleSide }); blade.userData.keep = true; inst('Grass', blades(11, 1.2, .024, .8, 5), blade, grass, { cast: false, dry: true }); inst('Yucca', blades(38, .85, .03, .1, 9), blade, yucca, { dry: true, cast: false });
  }

  // ------------------------------------------------------------------ the site: what the builders in hammercrater-props.js work with
  function site(S, H, set, lite) {
    const Y = CRATER.yard(), covers = [], sheets = [], links = { p: [], u: [], n: [] }, coils = { p: [], u: [], n: [] }, stones = [], fleet = CARS.of(S), plates = [];
    const B = {
      S, Y, H, set, lite, R: rng(set.seed + 7), marks: marks(lite), tubes: [], shades: [], lamps: [], glows: [], drips: [], floors: [], signs: [], sheets, links, coils, stones, covers,
      seed: id => { let h = 7; for (const ch of String(id)) h = Math.imul(h, 31) + ch.charCodeAt(0) | 0; return Math.abs(h) % 99991; },
      // a place in an entry's own frame, in the world
      pt: (P, x, z) => { const c = Math.cos(P.ry), s = Math.sin(P.ry), k = P.scale; return [P.x + (x * c + z * s) * k, P.z + (z * c - x * s) * k]; },
      pts(P, least) { const L = P.o.points; if (!Array.isArray(L) || L.length < least || L.some(p => !Array.isArray(p) || !isFinite(p[0]) || !isFinite(p[1]) || p[2] != null && !isFinite(p[2]))) throw new Error(`options.points must be a list of at least ${least} [x, z] places`); return L.map(p => [...B.pt(P, p[0], p[1]), p[2]]); },
      cover: (a, b, hw, f) => covers.push({ a, b, hw, f }), roof(P, w, d, h) { const a = B.pt(P, 0, -d / 2), b = B.pt(P, 0, d / 2), y = P.y; covers.push({ a: { x: a[0], z: a[1], y }, b: { x: b[0], z: b[1], y }, hw: w / 2 * P.scale, f: () => h * P.scale }); },
      sheet(P, UV, A, Bb, I, c) { sheets.push([P, UV, A, Bb, I, c]); },
      link(a, b, h, s0, s1) { const q = [[a, 0, s0], [b, 0, s1], [b, 1, s1], [a, 0, s0], [b, 1, s1], [a, 1, s0]], nx = b[2] - a[2], nz = a[0] - b[0], l = Math.hypot(nx, nz) || 1; for (const [p, v, s] of q) { links.p.push(p[0], p[1] + v * h, p[2]); links.u.push(s / .075, v * h / .075); links.n.push(nx / l, 0, nz / l); } },
      // a coil of razor wire from a to b, r across: two crossed strips of a picture of it
      coil(a, b, r, s0, s1) { const nx = b[2] - a[2], nz = a[0] - b[0], l = Math.hypot(nx, nz) || 1; for (const [ax, ay, az] of [[nx / l * .7, .7, nz / l * .7], [-nx / l * .7, .7, -nz / l * .7]]) for (const [p, v, s] of [[a, 0, s0], [b, 0, s1], [b, 1, s1], [a, 0, s0], [b, 1, s1], [a, 1, s0]]) { const k = (v * 2 - 1) * r; coils.p.push(p[0] + ax * k, p[1] + ay * k, p[2] + az * k); coils.u.push(s / (r * 2), v); coils.n.push(nx / l, .3, nz / l); } },
      stone(P, x, y, z, s, c) { const p = B.pt(P, x, z); stones.push({ x: p[0], y: P.free ? P.y + y : H(p[0], p[1]) + y, z: p[1], s, c }); },
      vehicle(P, o) {
        const f = B.pt(P, 0, 1.4), b = B.pt(P, 0, -1.4), l = B.pt(P, -.8, 0), r = B.pt(P, .8, 0), up = -Math.atan2(H(...f) - H(...b), 2.8), roll = Math.atan2(H(...r) - H(...l), 1.6), flat = P.free ? 0 : 1, m = Y.frame.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(up * flat, 0, roll * flat, 'YXZ'))); m.elements[13] -= .035 * flat;
        fleet.add(o.kind, { m, col: o.color, col2: o.color2 || '#a9aca7', lit: o.lit, dirt: o.dirt, wreck: o.wreck || 0, brake: o.brake || 0, seed: B.seed(P.id) }); plates.push([o.kind, m]);
        const L = CARS.len(o.kind); B.roof(P, 1.7, L * .5, CARS.SHAPE[CARS.kind(o.kind)].H - .06); if (o.lit) { const h = V(0, .72, L / 2 + .3).applyMatrix4(m), d = V(0, -.13, 1).transformDirection(m); B.lamps.push({ p: h.toArray(), d: d.toArray(), cos: Math.cos(.5), angle: .5, col: '#fff1da', k: .5 * o.lit, r: 24, size: .7, halo: 2.2, real: true, reach: 11 }); }
      },
      floorAt(x, z) { let y = H(x, z), on = false; for (const { a, b, hw } of B.floors) { const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, k = ((x - a.x) * dx + (z - a.z) * dz) / l2; if (k < -.02 || k > 1.02) continue; if (Math.abs((x - a.x) * dz - (z - a.z) * dx) / Math.sqrt(l2) > hw) continue; const f = lerp(a.y, b.y, clamp(k, 0, 1)); if (!on || f > y) y = f; on = true; } return y; },
      plates,
    };
    return B;
  }
  const BAD = 'it is left out';
  function place(B, L) {
    const seen = new Set(), anchors = {};
    if (!Array.isArray(L.props)) { wrong('props must be a list; none are placed'); L.props = []; }
    for (const p of L.props) {
      const id = p && p.id;
      if (!p || typeof p !== 'object') { wrong(`a prop is not an object (${JSON.stringify(p)}); ${BAD}`); continue; }
      if (id == null || seen.has(id)) { wrong(id == null ? `a prop of type "${p.type}" has no id; ${BAD}` : `two props have the id "${id}"; the second is left out`); continue; } seen.add(id);
      if (!Object.hasOwn(CRATER.types, p.type)) { wrong(`prop "${id}" has the unknown type "${p.type}"; ${BAD}`); continue; }
      const P = { x: p.x ?? 0, z: p.z ?? 0, ry: p.ry ?? 0, scale: p.scale ?? 1, id, type: p.type, o: p.options || {}, y0: p.y };
      if (![P.x, P.z, P.ry, P.scale, p.y ?? 0].every(Number.isFinite) || P.scale <= 0) { wrong(`prop "${id}" has a place, turn or scale that is not a number; ${BAD}`); continue; }
      P.y = p.y ?? B.H(P.x, P.z); P.free = p.y != null; B.R = rng(B.seed(id) + B.set.seed); B.Y.push(P.x, P.y, P.z, P.ry, P.scale); const depth = B.Y.depth;
      try { const r = CRATER.types[p.type](B, P) || {}; for (const [n, a] of Object.entries(r.anchors || {})) anchors[id + '.' + n] = { p: B.Y.at(...a), ry: P.ry }; } catch (e) { wrong(`prop "${id}" (${p.type}) could not be built: ${e.message}; ${BAD}`); B.Y.depth = depth; }
      B.Y.pop();
    }
    return anchors;
  }
  // The people of settings.cast (scenes/hammercrater-cast.js) go into the slots the layout leaves empty.
  function people(L) {
    const name = L.settings.cast; if (!name || !CRATER.MOMENTS) return; const M = CRATER.MOMENTS[name]; if (!M) return wrong(`there is no moment "${name}"; nobody is placed`);
    for (const [slot, w] of Object.entries(M)) { const { as, o, ...place } = typeof w === 'string' ? { as: w } : w, had = L.slots[slot]; if (!had || had.figure != null) continue; if (!CRATER.POSES[as]) { wrong(`there is nobody called "${as}"`); continue; } L.slots[slot] = { ...had, ...place, figure: ctx => CRATER.POSES[as](ctx, o) }; }
  }
  // The slots: each figure stands where its slot says, and throws a shadow on sheeting beside it.
  function fill(S, B, slots, anchors) {
    S.slots = {}; S.anchors = anchors;
    for (const [name, s] of Object.entries(slots || {})) {
      let x = s?.x, y = s?.y, z = s?.z; if (s?.on) { const a = anchors[s.on]; if (!a) { if (s.figure) wrong(`slot "${name}" stands on "${s.on}", which is not there; it stays empty`); continue; } x = a.p.x; z = a.p.z; y ??= a.p.y; }
      if (![x, z, s.ry ?? 0, s.scale ?? 1, y ?? 0].every(Number.isFinite)) { wrong(`slot "${name}" has a place that is not a number; it is left out`); continue; }
      const at = { p: V(x, y ?? B.floorAt(x, z), z), ry: s.ry ?? 0, scale: s.scale ?? 1 }; S.slots[name] = at; if (s.figure == null) continue;
      const g = new T.Group(); g.name = 'Slot ' + name; g.position.copy(at.p); g.rotation.y = at.ry; g.scale.setScalar(at.scale); S.add(g); g.updateMatrixWorld(true);
      let f; try { f = typeof s.figure === 'function' ? s.figure({ S, into: g, at, anchors }) : null; } catch (e) { wrong(`the figure of slot "${name}" failed: ${e.message}; the slot stays empty`); continue; } if (!f || !f.isObject3D) { wrong(`the figure of slot "${name}" must be a function that returns a THREE.Object3D; the slot stays empty`); continue; }
      if (f.parent !== g) g.add(f); g.updateMatrixWorld(true); at.figure = f;
      if (f.rig) { const h = f.rig.head.getWorldPosition(V()); B.shades.unshift({ a: [lerp(at.p.x, h.x, .4), at.p.y + .25, lerp(at.p.z, h.z, .4)], b: h.toArray(), r: .23 }); continue; }   // a figure of core/characters.js is not laid on its pose yet: its height is known, not its outline
      f.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      const b = new T.Box3().setFromObject(f), q = b.getSize(V()), r = clamp(Math.min(q.x, q.z) * .42, .08, .5); if (q.y > .2) B.shades.unshift({ a: [(b.min.x + b.max.x) / 2, b.min.y + r, (b.min.z + b.max.z) / 2], b: [(b.min.x + b.max.x) / 2, b.max.y - r, (b.min.z + b.max.z) / 2], r });
    }
  }
  // The height of whatever is uppermost at a place: rain stops there and splashes.
  function topMap(B, lite) {
    const n = lite ? 256 : 512, size = SPAN, x0 = -size / 2, z0 = -size / 2, h = new Float32Array(n * n), d = size / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = B.H(x0 + (i + .5) * d, z0 + (j + .5) * d);
    for (const { a, b, hw, f } of B.covers) { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, m = hw + .35; for (let j = Math.max(0, (Math.min(a.z, b.z) - m - z0) / d | 0); j <= Math.min(n - 1, (Math.max(a.z, b.z) + m - z0) / d); j++) for (let i = Math.max(0, (Math.min(a.x, b.x) - m - x0) / d | 0); i <= Math.min(n - 1, (Math.max(a.x, b.x) + m - x0) / d); i++) { const x = x0 + (i + .5) * d - a.x, z = z0 + (j + .5) * d - a.z, k = (x * dx + z * dz) / L, u = (x * dz - z * dx) / L; if (k < -.1 || k > L + .1 || Math.abs(u) > hw + .1) continue; const y = lerp(a.y, b.y, clamp(k / L, 0, 1)) + f(clamp(u, -hw, hw)); if (y > h[j * n + i]) h[j * n + i] = y; } }
    const q = new Uint16Array(n * n); for (let i = 0; i < q.length; i++) q[i] = T.DataUtils.toHalfFloat(h[i]); const t = new T.DataTexture(q, n, n, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return { tex: t, x0, z0, size, n };
  }
  // No plate of core/cars.js belongs in this state: each gets a plain yellow one over it.
  function plates(B) {
    const G = new Map(), Y = B.Y, box = kind => { const k = CARS.kind(kind); if (G.has(k)) return G.get(k); const g = CARS.geo(k, 0), a = g.attributes, out = [], f = (t, i, c) => t.array[i * t.itemSize + c] / (t.normalized ? { Int8Array: 127, Int16Array: 32767, Uint8Array: 255, Uint16Array: 65535 }[t.array.constructor.name] : 1); for (const end of [-1, 1]) { const b = new T.Box3(); for (let i = 0; i < a.position.count; i++) { const u = f(a.uv, i, 0), v = f(a.uv, i, 1), z = f(a.position, i, 2); if (u > 0 && u < .251 && v > .75 && v < 1 && z * end > 0) b.expandByPoint(V(f(a.position, i, 0), f(a.position, i, 1), z)); } if (!b.isEmpty()) out.push([b, end]); } G.set(k, out); return out; };
    Y.small(); for (const [kind, m] of B.plates) for (const [b, end] of box(kind)) { const c = b.getCenter(V()), s = b.getSize(V()); if (s.x > .7 || s.x < .1) continue; const p = c.clone().applyMatrix4(m), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m)), w = V(0, -.01, end * (s.z / 2 + .008)).applyQuaternion(q).add(p); Y.world(); Y.put(CRATER.unitBox(), '#c79a2a', 'paint', w.x, w.y - s.y / 2, w.z, s.x + .01, s.y + .02, .012, 0, 0, 0, q); Y.pop(); } Y.big();
  }

  // ------------------------------------------------------------------ the scene
  const VIEWS = {
    main: { p: [1.5, -2.8, 3.05], t: [-.7, -2.15, -2.4], fov: 62 }, crane: { p: [1.6, 12.6, 8.2], t: [-.1, -3.6, -2.2], fov: 48 }, cube: { p: [3.3, .1, 4.9], t: [-.5, -2.9, -1], fov: 62 }, hammer: { p: [1.05, -3.25, 1.75], t: [0, -3.62, 0], fov: 38 }, walkway: { p: [-3.4, 1.35, -4.8], t: [1, -2.6, 1.2], fov: 62 },
    wide: { p: [46, 24, 54], t: [0, -2, -3], fov: 44 }, ridge: { p: [-54, 17.8, 136], t: [4, .5, 0], fov: 25 }, lip: { p: [-4.5, 3.6, 20], t: [1.5, -1.6, 0], fov: 56 }, mud: { p: [1.4, .1, 11.2], t: [-1.6, -2.2, 2], fov: 58 },
    tube: { p: [-17.4, 4.3, -.15], t: [-5, 1, 0], fov: 64 }, entrance: { p: [-21.5, 1.7, 33.5], t: [-22.6, 2.8, 12], fov: 52 }, command: { p: [20.5, 1.9, 25.4], t: [24.2, 2.1, 12], fov: 58 }, gate: { p: [73, 1.7, 26], t: [50, 2.3, 25.5], fov: 48 }, yard: { p: [31.5, 1.6, 34.5], t: [40, 2, 14], fov: 54 },
    north: { p: [-13, 4.2, -27], t: [2, 1.6, -6], fov: 56 }, above: { p: [4, 66, 34], t: [0, -2, -2], fov: 50 }, phone: { p: [1.7, -2.6, 4.3], t: [-.25, -2.2, -2.4], fov: 74 },
  };
  async function build(S) {
    S.key = 'hammercrater'; const q = new URLSearchParams(location.search), lite = innerWidth < 760, tall = innerWidth < innerHeight * .8, pause = SC._h.pause, L = resolve(window.CRATER_LAYOUT), set = L.settings; S.layout = L;
    set.crater = { ...LAYOUT.settings.crater, ...set.crater }; for (const k of ['rain', 'wet', 'scrub', 'light']) if (!Number.isFinite(set[k])) { wrong(`settings.${k} is not a number; the default is used`); set[k] = LAYOUT.settings[k]; }
    // Where, when and in what weather: the row in core/look.js. The kind is said here because that row's rain stays under the weight at which the
    // shared sky draws falling rain (and would call this a wet night): the rain here is the scene's own, lit by the lamps and stopped by roofs.
    S.lookAs = 'wetNight'; S.shadowSpan = 50; S.shadowSoft = .16; LOOK.start(S, 'hammercrater', { size: 200 });
    const H = lay(set), B = site(S, H, set, lite); S.ground = H; S.groundAt = (x, z, r) => { const y = H(x, z); return [y, (H(x + r, z) - H(x - r, z)) / (2 * r), (H(x, z + r) - H(x, z - r)) / (2 * r)]; };
    const anchors = place(B, L); await pause(); people(L); fill(S, B, L.slots, anchors); plates(B); await pause();
    for (const l of B.lamps) l.k *= set.light; for (const t of B.tubes) t.k *= set.light;
    const top = topMap(B, lite); S.own(top.tex); await pause(); const U = CRATER.uniforms({ ...set, lamps: B.lamps, tubes: B.tubes, shades: B.shades, top }), M = B.marks.done(); S.own(M.tex); await pause();
    // K.water.mirror draws the place upside down for water at one height: here the yard's. The mud borrows the picture, so it is always taken as seen.
    let mirror = null; if (!lite && set.mirror && set.wet > 0) { const dummy = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial()); dummy.userData.lent = true; mirror = K.water.mirror(S, dummy, -.02); }
    const mud = CRATER.mud(U, { grain: grain(), marks: M.tex, at: M.at, mirror }); land(S, H, set, mud, lite); await pause();
    // hard things, sheeting, chain-link, signs
    B.Y.finish(CRATER.site(U), S); const back = CRATER.sheet(U, T.BackSide), front = CRATER.sheet(U, T.FrontSide);
    for (const [P, UV, A, Bb, I, c] of B.sheets) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('tA', new T.Float32BufferAttribute(A, 4)); g.setAttribute('tB', new T.Float32BufferAttribute(Bb, 4)); g.setIndex(I); g.computeVertexNormals(); for (const [m, n] of [[back, 'Sheeting, far side'], [front, 'Sheeting']]) { const o = new T.Mesh(g, m); o.position.set(...c); o.name = n; o.castShadow = m === front; o.receiveShadow = true; Object.assign(o.userData, { keep: true, noContact: true }); S.add(o); } }
    for (const [L, mat, name] of [[B.links, CRATER.mesh(U), 'Chain-link'], [B.coils, CRATER.razor(U), 'Razor wire']]) if (L.p.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(L.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(L.u, 2)); const m = new T.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.castShadow = false; Object.assign(m.userData, { keep: true, noContact: true, dry: true }); S.add(m); }
    if (B.signs.length) { const t = tex(cv(256, 180, g => { g.fillStyle = '#e4e4dd'; g.fillRect(0, 0, 256, 180); g.fillStyle = '#a3201c'; g.fillRect(8, 8, 240, 62); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 38px Arial'; g.fillText('RESTRICTED', 128, 53); g.fillStyle = '#1b1d1f'; g.font = '700 30px Arial'; g.fillText('NO ENTRY', 128, 112); g.font = '20px Arial'; g.fillText('Authorized personnel only', 128, 148, 230); })), P = [], N = [], UV = []; for (const s of B.signs) { const c = Math.cos(s.ry), n = Math.sin(s.ry); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { P.push(s.p[0] + (u - .5) * .58 * c, s.p[1] + (v - .5) * .4, s.p[2] - (u - .5) * .58 * n); N.push(n, 0, c); UV.push(u, v); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: .35 })); m.name = 'Signs'; m.userData.keep = true; m.receiveShadow = true; S.add(m); }
    await pause();
    // plants keep off the yard, the tracks and whatever stands there
    const fence = L.props.find(p => p?.type === 'fence'), poly = fence && Array.isArray(fence.options?.points) ? fence.options.points : null, inside = (x, z) => { if (!poly) return Math.hypot(x, z) < 60; let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const lines = L.props.filter(p => p?.type === 'track' && Array.isArray(p.options?.points)).flatMap(p => p.options.points.slice(1).map((b, i) => [p.options.points[i], b]));
    const free = (x, z) => { if (B.covers.some(({ a, b, hw }) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1, k = clamp(((x - a.x) * dx + (z - a.z) * dz) / l, 0, 1); return Math.hypot(x - a.x - dx * k, z - a.z - dz * k) < hw + .9; })) return 0; for (const [a, b] of lines) { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1, k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1); if (Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k) < 3.6) return .01; } return inside(x, z) ? .07 : 1; };
    scatter(S, H, set, U, B.stones, free, lite); await pause();
    // light: the first floodlights shine for real, cabin doors and the tubes in the corridors light what stands near them
    let real = 0, dark = 0; for (const l of B.lamps) { if (!l.real || real >= (lite ? 5 : 9)) continue; real++; const o = new T.SpotLight(l.col, 0, l.r, l.angle * 1.15, 1, 1.6); o.intensity = 2.9 * l.k; o.position.set(...l.p); o.target.position.set(l.p[0] + l.d[0] * 10, l.p[1] + l.d[1] * 10, l.p[2] + l.d[2] * 10); if (l.shadow && !lite && dark < 2) { dark++; o.castShadow = true; o.shadow.mapSize.setScalar(2048); o.shadow.camera.near = 1.2; o.shadow.camera.far = l.r; o.shadow.bias = -.0006; o.shadow.normalBias = .03; } S.add(o, o.target); }
    const spots = B.tubes.map(t => ({ p: [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2 - .4, (t.a[2] + t.b[2]) / 2], c: '#d6f2ff', k: Math.min(1.8, .75 * t.k), r: 6 + Math.min(9, Math.hypot(t.a[0] - t.b[0], t.a[2] - t.b[2]) * .5) })); for (const g of [...B.glows.map(g => ({ ...g, k: g.k * set.light })), ...spots].slice(0, lite ? 6 : 12)) { const o = new T.PointLight(g.c, g.k, g.r, 1.7); o.position.set(...g.p); S.add(o); }
    CRATER.weather(S, U, { ...set, lamps: B.lamps, drips: B.drips }); S.up(t => { U.u.uT.value = t; if (S._sun) S._sun.castShadow = false; });   // no moon through this cloud: the lamps throw the shadows

    S.near = .12; S.far = 6000; S.camPlanned = true; S.swing = 0; S.still = 3.2; S.maxPolar = PI * .56; S.camFloor = -99; S.blocked = (x, y, z) => y < H(x, z) + .3; Object.assign(VIEWS, L.views);
    const v = Object.hasOwn(VIEWS, q.get('view') || '') ? q.get('view') : tall ? 'phone' : 'main'; S.cam = { ...VIEWS[v] }; if (tall && v !== 'phone') S.cam.fov = Math.min(80, S.cam.fov * 1.35); S.views = Object.keys(VIEWS);
    S.orbit = /crane|wide|above|ridge/.test(v) ? { az: [-1.2, 1.2], dist: [.35, 1.5], polar: [.35, 1.6] } : { az: [-1, 1], dist: [.4, 1.3], polar: [.7, 1.75] };
    S.label('The hammer', 0, H(0, 0) + 1.2, 0); S.label('Containment cube', 0, 4.2, -5.5); S.label('Command trailer', 25, 4.6, 13.4); S.label('Research tents', -44, 5.6, -4); S.label('Gate', 60, 3.6, 26.5); S.label('Site trailers', 46, 4, 5);
    STK.hold(S); await pause(true); SC._h.batchScene(S);
  }
  Object.assign(CRATER, { layout, views: VIEWS, resolve });
  // At the crater of the film, somewhere in the open country round Galisteo, where it was shot: no pin is shown.
  // The other views on the site (core/viewpoints.js): from Barton's bucket, and the whole base from outside the fence.
  const POINTS = { crane: 'From the crane', wide: 'The whole base' };
  SC.hammercrater = { at: [35.35, -106.0], r: 1400, sky: 0, bare: true, away: true, noClear: true, building: 'Building the crater', build, points: () => Object.entries(POINTS).map(([id, name]) => ({ id, name, ...VIEWS[id], ...(id === 'crane' ? { glide: true } : {}), orbit: { az: [-1.2, 1.2], dist: [.35, 1.5], polar: [.35, 1.6] } })) };
})();
