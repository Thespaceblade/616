// 616 | The heist at Pym Technologies, Ant-Man (2015): Scott Lang, fifteen millimetres tall, stands with the ants at the mouth of the narrow tube that leads
// down into the sealed pod of the Yellowjacket suit.
//
// THE MOMENT, and what is known of it
//   the raid      Darren Cross shows the Yellowjacket at the headquarters; Scott and a swarm of ants come in through the water main, wreck the servers, lay
//                 charges and go for the suit; he is caught, gets free, and the charges bring the building down (Wikipedia, Ant-Man (film);
//                 https://www.fxguide.com/fxfeatured/ant-man-marvels-heist-film/)
//   the instant   a still published by fxguide, "The ants ready their attack": Scott on a steel plate at the lip of a round hole lit blue from inside, a winged
//                 ant with a plate on its back to his right, a large spiny one to his left, orange-red ones round the rim and on its wall
//   the pod       "could only be accessed through an extremely thin tube protected with a laser grid" (Marvel Cinematic Universe Wiki, through a search extract)
//   the ants      carpenter ants carry Scott, bullet ants are the strong ones, fire ants build rafts and bridges, crazy ants are the smallest (fxguide)
// WHAT IS JUDGED
//   that the hole in the still is the mouth of that tube: the article does not name it. The staging of the ants beyond the still, the lasers' colour (blue, after
//                 the light in the hole; no source names it), the vault itself: districts/pymtech-lab.js
//   the date and hour: no source; an evening in July 2015, since the helicopter that leaves the building minutes later flies in the dark
// NOT AS IN THE FILM
//   the pod is shown EMPTY one beat early: in the film the suit is still in it as Scott gets there, and Cross has taken it out by the time he is inside (the
//                 same wiki extract; the frame of Cross smiling at him through the glass has no suit in it). There is no model of the suit on this site
//   the charges   are not shown here: they were laid in the room of the particles, and who carried them was not found in any source
//   the ants      are core/ants.js: the film's sizes, not its designs
//
// WHO AND WHAT IS MISSING (SLOTS). An empty slot stays empty: nothing stands in for it. The picture is composed so that it holds without them.
//
// THREE LAYERS   the place: districts/pymtech-lab.js (inside), districts/pymtech.js (outside); what guards it: core/security-fx.js; this file: who is there and
//                from where it is seen. The origin is the middle of the tube's mouth, on top of the pod; the walkway is 1.4 m below it.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, { sin, cos } = Math, SMALL = .015, DOWN = -2.3;   // the pod's floor under the origin
  // `at` in metres from the origin; 'stand' is the stand in the pod. figure: (S, x, z, { y, ry, size }) => THREE.Object3D
  const SLOTS = [
    { id: 'yellowjacket', who: 'The Yellowjacket suit, on its stand in the pod', size: 1.83, at: 'stand', ry: 0, figure: null },
    { id: 'cross', who: 'Darren Cross, at the glass', size: 1.83, at: [-.95, DOWN, 1.55], ry: PI * .85, figure: null }, { id: 'hope', who: 'Hope van Dyne', size: 1.7, at: [1.7, DOWN + .9, 3.6], ry: PI * 1.1, figure: null }, { id: 'hank', who: 'Hank Pym', size: 1.78, at: [2.3, DOWN + .9, 3.4], ry: PI * 1.15, figure: null },
  ];
  // Ants: [kind, x, z, turn, size, more]. x and z in millimetres from the middle of the tube's mouth, on the plate.
  const ANT = [['carpenter', -31, -39, 1.25, .027, { winged: true, saddle: true, coat: .6 }], ['bullet', 40, -34, -1.2, .03, { coat: .7 }], ['fire', 13.5, -41, -1.5, .0095], ['fire', -14, -50, .8, .009], ['fire', 26, -52, -2.2, .009], ['fire', -24, 34, 2.7, .0105], ['fire', 14, 41, -2.9, .011], ['fire', 38, 26, -2.0, .01], ['fire', -47, 8, 1.8, .01], ['crazy', -3, -56, .4, .006], ['crazy', 9, -62, -.6, .006], ['crazy', 52, -8, -1.6, .006]];

  function ants(S, L) {
    if (!window.ANTS) return null; const g = new T.Group(), [cx, y, cz] = L.anchors.cap; g.name = 'Ants'; S.add(g);
    for (const [kind, x, z, ry, size, more] of ANT) ANTS.ant(g, cx + x / 1000, cz + z / 1000, { kind, size, y, ry, pose: 'stand', ...more });
    const r = K.rng(615), wall = (n, f) => Array.from({ length: n }, (_, i) => f(i));   // on the columns, and on the wall of the tube
    ANTS.swarm(g, wall(12, () => { const p = L.posts[(r() * L.posts.length) | 0], a = r() * 2 * PI, h = .018 + .1 * r(), q = p.r; return { x: cx + p.x + q * sin(a), y: y + h, z: cz + p.z + q * cos(a), up: [sin(a), 0, cos(a)], ry: r() * 6.3, size: .006 + .002 * r() }; }), { kind: 'crazy' });
    ANTS.swarm(g, wall(5, i => { const a = PI + (i - 2) * .55 + .2 * r(), h = .008 + .02 * r(), q = L.bore.r; return { x: cx + q * sin(a), y: y - h, z: cz + q * cos(a), up: [-sin(a), 0, -cos(a)], ry: r() * 6.3, size: .009 }; }), { kind: 'fire' });
    return g;
  }
  function scott(S, L) {
    const [x, y, z] = L.anchors.lip, f = window.ANTMAN ? ANTMAN.antman(S, x, z, { y, ry: 0, pose: 'stand', lod: 0, size: SMALL }) : null;
    if (f) S.labelObj?.('Ant-Man, 15 mm tall', f, .02); return f;
  }

  async function inside(S) {
    const tall = innerWidth < innerHeight * .8;
    S.year = 2015; S.lookOwn = S.skyOwn = true; S.lookAs = 'night'; S.noBatch = true; S.near = .05; S.far = 60; S.shadowSpan = 4.2; S.shadowSoft = .05; S.opening = false;
    // a room without windows: its own lamps are all there is, so it has no sky and its light is given here. The row in look.js is for the view from outside
    LOOK.start(S, 'antmanPym', { size: 7, at: [0, DOWN + 1, 0], own: { sky: { top: '#05080c', mid: '#0a1016', bot: '#05080c', fog: '#0c141c', near: 9, far: 60 }, li: { sky: '#a9c4de', ground: '#26303a', hemi: .32, sunCol: '#dcebff', sun: 1.5, dir: [.34, 1, .3] }, exp: .92, lit: 1 } });
    const L = S.lab = PYMLAB.build(S, { at: [0, DOWN, 0] }), A = L.anchors, U = DOWN + L.size.UP, E = U + 1.65, lip = A.lip;
    const lines = SECFX.grid.tube({ r: L.bore.r, depth: .16, rows: 9, per: 4, turn: .7, tilt: .05 }), core = K.lamp('tech', '#5fb0ff', .5, .5, 2); core.position.set(0, -.03, 0); S.add(core);
    const guard = new T.Group(); guard.name = 'What guards the tube'; S.add(guard); S.lasers = SECFX.lasers(guard, lines, { width: .00035, halo: 9, colour: '#4aa8ff', power: .9 }); SECFX.sockets(guard, lines, { r: .0011, material: L.mat.dark });
    S.antman = scott(S, L); S.ants = ants(S, L);
    for (const s of SLOTS) if (s.figure) { const p = s.at === 'stand' ? A.stand : s.at, f = await s.figure(S, p[0], p[2], { y: p[1], ry: s.ry, size: s.size }); if (f && !f.parent) S.add(f); }
    S.spots = [
      { id: '', name: 'The vault of the Yellowjacket', p: [1.55, E, 4.55], t: [-.1, DOWN + 1.62, 0], fov: 50, orbit: { az: [-.45, .45], dist: [.45, 1.08], polar: [1.15, 1.62] }, scale: { size: 1.7, floor: DOWN + 1.1 }, tall: { p: [1.2, E + .1, 4.9], t: [0, DOWN + 1.75, 0], fov: 70 } },
      { id: 'small', name: 'Ant-Man at the mouth of the tube', p: [.012, .019, .075], t: [-.001, lip[1] + .0085, lip[2] + .004], fov: 33, orbit: { az: [-.5, .5], dist: [.55, 1.35], polar: [1.0, 1.52] }, scale: { size: SMALL, aperture: 22, floor: .003 }, tall: { p: [.008, .022, .085], t: [0, lip[1] + .009, lip[2]], fov: 46 } },
      { id: 'above', name: 'Down the tube', p: [.05, .11, .09], t: [0, 0, -.01], fov: 40, scale: { size: .03 } }, { id: 'window', name: 'The laboratory', p: [2.2, E, 1.8], t: [-3.4, DOWN + 2.3, -3.2], fov: 50, scale: { size: 1.7, floor: DOWN + 1 } }, { id: 'side', name: 'The pod, close', p: [1.5, DOWN + 1.6, 1.9], t: [0, DOWN + 1.35, 0], fov: 46, scale: { size: 1.7, floor: DOWN + .2 } },
    ].map(s => (tall && s.tall ? { ...s, ...s.tall } : s));
    const want = SC.antmanPym.spot || '', n = want[0] === '@' && want.slice(1).split(',').map(Number), own = n ? { p: n.slice(0, 3), t: n.slice(3, 6), fov: n[6] || 45, scale: { size: n[7] || SMALL, floor: DOWN, aperture: 0 } } : S.spots.find(s => s.id === want) || S.spots[0];
    S.cam = own; S.camPlanned = true; S.maxPolar = 1.66; S.orbit = own.orbit || { az: [-.6, .6], dist: [.3, 2], polar: [.4, 1.66] }; SCALE.use(S, own.scale); S.still = 0;
  }
  SC.antmanPym = { at: [37.8164, -122.3709], r: 900, sky: 0, bare: true, away: true, noClear: true, build: inside, still: 0, slots: SLOTS, building: 'Opening the vault at Pym Technologies' };
  SC.antmanPym.points = S => S.spots.slice(0, 2);
})();
