// 616 | Whiplash at the Monaco Grand Prix: Ivan Vanko has walked onto the track in the middle of the historic race with two electrified
// whips and has cut the cars apart, Tony Stark's among them. Tony, in the Mark V that unfolded from its suitcase, has one of the whips
// round his arm.
//   Iron Man 2 (2010)
//
// The harbour front, the streets, the buildings and the line of the track are the real ones (districts/monaco.js, districts/monaco-race.js):
// the straight between the Tabac corner and the swimming pool, looking south to the pool and the Rock. The film cut plates of Monaco into a
// set in Los Angeles, so the exact spot is a judgement: this is where the harbour wall, the stand and the terraces lie as in the film.
// The suits are core/armor-mark5.js and core/whiplash.js, the cars and wrecks core/racers.js, the whips core/effects-whip.js.
// Happy Hogan has driven Tony's car at Vanko with Pepper Potts in the back, and the whips have cut its nose off and its side open
// (core/limousine.js). The two are the site's plain figures (core/characters.js), and what they wear is judged. In the film they have the car
// kicked clear before the fight; where it came to rest is judged. Left out: the open suitcase.
//   dev/monaco.html#<id> has every camera of POINTS below
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, atan2, hypot } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), A = p => p.toArray();
  const LIGHT = { day: { tod: 'morning', weather: 'clear', look: 'day', lit: 0, exp: 1, sky: { top: '#3f78b8', mid: '#b9d0e2', bot: '#9fb0b8', sun: [.82, .72, .3], sunCol: '#fff3dc', fog: '#b9cbd6', near: 500, far: 6500 }, li: { sky: '#cfe0f2', ground: '#8a8271', hemi: .95, sunCol: '#fff0d6', sun: 3.4, dir: [.82, .74, .1] } } };
  const cam = (p, t, fov) => ({ p, t, fov });
  const CAMS = { main: cam([-76.75, 3.36, -46.4], [-77.2, 3.06, -41], 45), tall: cam([-76.9, 3.7, -50.8], [-77.1, 3.45, -41], 48) };
  // The other places to stand, in the order of their buttons (core/viewpoints.js)
  const POINTS = [
    { id: '', name: 'The confrontation' }, { id: 'vanko', name: 'Vanko', ...cam([-76.5, 3.35, -44.1], [-75.7, 3.1, -40.5], 44) }, { id: 'mark5', name: 'The Mark V', ...cam([-75.9, 3.3, -45], [-77.9, 3.15, -42], 44) },
    { id: 'car', name: 'The cut car', ...cam([-76.3, 3.7, -40.3], [-79.7, 2.9, -38.7], 58), tall: cam([-75.7, 4, -40], [-79.8, 2.95, -39], 60), orbit: { az: [-.3, .3], dist: [.7, 1.15], polar: [1.2, 1.55] } }, { id: 'stand', name: 'Over the fence', ...cam([-86.6, 7.2, -49.5], [-76.6, 2.7, -39.6], 40) },
    { id: 'harbour', name: 'From the harbour wall', ...cam([-68.4, 4.0, -40.6], [-77.4, 3.1, -41], 48) }, { id: 'air', name: 'From above', ...cam([-52, 26, -76], [-78, 2, -34], 46) },
  ];
  const points = () => innerWidth < innerHeight * .8 ? POINTS.map(({ tall, ...p }) => ({ ...p, ...tall })) : POINTS;   // tall: where to stand on a phone
  const VAN = { x: -75.5, z: -40.5, ry: -2.62 }, TONY = { x: -78.35, z: -42, ry: 1.5 };
  // Vanko's right whip trails on the asphalt; his left arm holds the other one taut against the suit
  const DUEL = { bend: .06, twist: .2, nod: .02, look: -.1, hip: [[.26, .1], [-.36, .1]], knee: [.34, .2], hand: [[.52, .02, .06], [.34, .4, .44]], pole: [[1, .1, -.8], [1, -.7, -.3]], grip: [[.5, -.75, .35], [.35, .12, 1]] };
  const HOLD = { bend: -.02, twist: .3, nod: .05, look: -.18, hip: [[.3, .13], [-.3, .13]], knee: [.2, .34], foot: [0, 0], hand: [[.3, .5, .6], [.5, .12, .12]], pole: [[1, -.8, -.2], [1, .1, -.8]], palm: [[-1, .1, 0], [-.3, -1, .3]] };

  async function build(S) {
    S.year = 2010; S.anchors = S.anchors || {}; const p = LOOK.pick(S, 'day', LIGHT); K.sky(S, p.sky); K.lights(S, { ...p.li, size: 110, at: [-76, 0, -32] }); S.exposure = p.exp; S.near = .15; S.far = 9000;
    const step = async f => { const r = await f(); if (K.slice) await K.slice(); return r; }, tall = innerWidth < innerHeight * .8, m = /^@(.+)/.exec(MONACO.spot || ''), q = m && m[1].split(',').map(Number), spot = MONACO.spot && points().find(p => p.id === MONACO.spot && p.p);
    const c = q ? cam(q.slice(0, 3), q.slice(3, 6), q[6] || 45) : spot || (tall ? CAMS.tall : CAMS.main);
    const k = await MONACO.site(S, { eye: CAMS.main.p, at: [-74, -38], race: true });
    for (const f of ['ground', 'sea', 'hills']) await step(() => MONACO[f](k)); await step(() => MONACO.buildings(k, { at: [-74, -38], tone: { [k.D.n.heracles]: '#dcbf98', [k.D.n.shangrila]: '#e3cba6' } })); await step(() => MONACO.trees(k));
    const r = await step(() => MONACO_RACE.build(k)); await step(() => k.finish());
    await step(() => people(S, r)); await step(() => wrecks(S, r)); await step(() => limousine(S, r));
    S.cam = c; S.camPlanned = true; S.still = 3; S.swing = .22; S.solid = k.solid; S.camFloor = 2.5; S.maxPolar = 1.62; S.orbit = { az: [-.8, .8], dist: [.55, 2.2], polar: [.9, 1.6] }; LONDON.keepShadow(S); LONDON.sunReach(S, 90); STK.hold(S);
  }

  function people(S, r) {
    const top = r.top, w = WHIPLASH.build(S, { ...VAN, y: top(VAN.x, VAN.z), pose: DUEL }), [gr, gl] = w.grips;
    const s = ARMOR.build(S, 'mark5', { ...TONY, y: top(TONY.x, TONY.z), pose: HOLD }); s.updateMatrixWorld(true); S.anchors.mark5 = s; S.anchors.whiplash = w.root;
    // the whip in his right hand: down to the asphalt, along it, and up in a flare at the tip
    const y = top(-74, -42) + .02, tip = [-74.55, y + .06, -42.15], g = gr.p, d = gr.d;
    EFFECTS.whip(S, { points: [A(g), A(g.clone().addScaledVector(d, .3)), [g.x + d.x * .4 + .12, y + .26, g.z - .16], [-74.2, y + .035, -40.75], [-73.95, y + .03, -41.3], [-74.15, y + .03, -41.85], tip], ground: y - .015, sway: .02, flare: .62, seed: 3 });
    EFFECTS.score(S, { points: [[-72.9, -38.2], [-73.2, -39.6], [-73.55, -40.9], [-73.95, -41.7], [tip[0], tip[2]]], y: y - .015, width: .05, seed: 2 });
    EFFECTS.sparks(S, { position: tip, direction: [.35, 1, -.3], n: 130, speed: 4.4, spread: .7, floor: y - .02, seed: 5 });
    // the other: out of his left hand, slack in the air, then three turns round the suit's right forearm and off its end
    const a = s.rig.arms[0], E = a.elbow.getWorldPosition(V()), H = (a.hand || s.rig.hands[0]).getWorldPosition(V()), ax = H.clone().sub(E), L = ax.length(); ax.normalize(); const u = V(0, 1, 0).cross(ax).normalize(), v = ax.clone().cross(u).normalize(), n = 26, wrap = Array.from({ length: n }, (_, i) => { const f = i / (n - 1), t = -.5 + f * 3 * 2 * PI, R = .098 - .02 * f; return A(E.clone().addScaledVector(ax, L * (.92 - .62 * f)).addScaledVector(u, cos(t) * R).addScaledVector(v, sin(t) * R)); }), W0 = V(...wrap[0]), mid = f => gl.p.clone().lerp(W0, f);
    const end = V(...wrap[n - 1]); EFFECTS.whip(S, { points: [A(gl.p), A(gl.p.clone().addScaledVector(gl.d, .25)), A(mid(.3).add(V(0, .1, .05))), A(mid(.55).add(V(0, -.05, .1))), A(mid(.8).add(V(0, .02, .06))), ...wrap, A(end.clone().add(V(-.02, -.16, -.1))), A(end.clone().add(V(.05, -.36, -.16)))], sway: 0, flare: .26, arcs: 12, seed: 8, charge: x => x < .5 ? .6 : .6 - .42 * Math.min(1, (x - .5) * 6) });
    EFFECTS.sparks(S, { position: A(E.clone().lerp(H, .6)), direction: [.3, .8, -.6], n: 60, speed: 3.2, spread: .9, floor: y - .02, seed: 9 });
    S.label('Ivan Vanko', VAN.x, r.Y + 2.15, VAN.z); S.label('Iron Man, Mark V', TONY.x, r.Y + 2.3, TONY.z);
  }

  // The car, tail to the rail, its open side to the fight; he is at the wheel, she is behind him.
  const LIMOUSINE = { x: -79.65, z: -38.7, ry: .82, seed: 4 };
  function limousine(S, r) {
    const { x, z } = LIMOUSINE, y = r.top(x, z), car = LIMO.car(S, { ...LIMOUSINE, y, wreck: true, heat: .85 }), doors = LIMO.doors(S, { x: -78.3, z: -39.8, y: r.top(-78.3, -39.8), ry: 1.05 });
    const [hx, hy, hz] = LIMO.SEATS.driver, [px, py, pz] = LIMO.SEATS.rear;
    aboard(car, [hx, hy, hz], { name: 'Happy Hogan', born: [3, 4], o: { outfit: 'tailored', build: 'heavy', hair: 'crew' }, dye: { '#323541': '#1a1b1f', '#513227': '#2a1c14' }, lean: .02, look: .75, nod: .02, hands: [[-.17, .3, .44], [.2, .34, .42]], pole: [[-1, -.8, -.2], [1, -.8, -.2]] });
    aboard(car, [px, py, pz], { name: 'Pepper Potts', born: [3, 4], o: { outfit: 'plain', build: 'female', hair: 'long' }, dye: { '#39353c': '#5a1420', '#161922': '#5a1420', '#513227': '#a4562a' }, lean: -.06, look: .85, nod: .06, hands: [[-.2, .2, .42], [.1, .47, .24]], pole: [[-1, -.6, -.3], [1, -.9, 0]] });
    EFFECTS.sparks(S, { position: car.localToWorld(V(.6, 1, 1.5)).toArray(), direction: [.2, 1, -.5], n: 40, speed: 2.6, spread: .9, floor: y, seed: 14 }); RACERS.smoke(S, { x: x + 1.6, y: y + .9, z: z + 1.5, h: 5, r: .4, n: 18, a: .3, rate: .08, seed: 9, col: '#c2beb7', drift: [-.3, 0, .3] });
    const bits = RACERS.debris(S, { x: x + 1.5, z: z - .9, y: r.Y + .03, n: 46, r: 2.6, seed: 11, col: ['#0b0c10', '#0b0c10', '#d9cdb4', '#c3c7ca', '#d4d8db'] }); S.label('Happy Hogan and Pepper Potts', x, y + 2.1, z); S.anchors.limousine = car; RACERS.join(S, [car, doors, r.loose, bits]);
  }
  // Somebody in a seat: hips at `seat` in the car's frame, hands and elbows in the trunk's.
  function aboard(car, seat, { name, born, o, dye, lean, look, nod, hands, pole }) {
    const f = CH.figure({ add() {}, up() {}, label() {}, labelObj() {} }, 'civilian', born[0], born[1], { ...o, lod: 0 }), g = f.rig, k = f.scale.y; f.name = name; STK.dress(f, dye);
    g.legs.forEach((l, i) => l.rotation.set(-1.4, 0, (i ? 1 : -1) * .07)); g.knees.forEach(n => n.rotation.set(1.22, 0, 0)); g.feet.forEach(n => n.rotation.set(.12, 0, 0)); g.trunk.rotation.set(lean, .1, 0); g.head.rotation.set(nod, look, 0); g.arms.forEach((a, i) => a.reach(...hands[i], ...pole[i]));
    f.position.set(seat[0], seat[1] - .94 * k, seat[2]); f.rotation.set(0, 0, 0); CH.settle(f, 0); car.add(f); f.updateMatrixWorld(true); return f;
  }

  function wrecks(S, r) {
    const { top } = r, cut = { n: [.14, .12, 1], d: .1 }, put = (x, z, o) => RACERS.car(S, { x, z, y: top(x, z) + (o.dy || 0), ...o }), Y = r.Y + .03;
    // Tony's car, blue and white with the 11, in two halves
    const half = put(-75.3, -32.6, { ry: .75, rz: -.05, dy: .03, number: '11', cut, side: -1, damage: .28, heat: .9, seed: 5, off: ['fr'] }), rest = put(-77.9, -32.3, { ry: 2.15, rz: .1, rx: -.03, dy: .05, number: '11', cut, side: 1, damage: .3, heat: 1, seed: 6 });
    // the others he has cut or stopped, in plain colours
    put(-80.9, -27.6, { ry: .7, rz: .05, col: '#e0b52c', col2: '#1b1b1d', trim: '#1b1b1d', number: '7', damage: .75, hit: [.3, .3, 2], off: ['fl'], seed: 3 }); put(-71.9, -23.6, { ry: 2.6, col: '#141416', col2: '#c9a24c', trim: '#c9a24c', number: '5', damage: .5, hit: [-.5, .3, 1.4], seed: 8 }); put(-77.6, -15, { ry: -.35, col: '#a9242a', number: '3', damage: .15, seed: 9, driver: '#e8e6de' });
    const loose = RACERS.wheel(S, { x: -73.0, z: -35.4, y: top(-73, -35.4) + .23, rz: PI / 2 - .05, ry: .4 }); r.loose = RACERS.wheel(S, { x: -80.6, z: -36.2, y: top(-80.6, -36.2) + .335, ry: .9, rear: true }); RACERS.wheel(S, { x: -78.6, z: -24, y: top(-78.6, -24) + .26, ry: -.6, rz: .1 });
    RACERS.join(S, [half, rest, loose, RACERS.debris(S, { x: -76.2, z: -33.6, y: Y, n: 90, r: 5, seed: 2 })]); RACERS.debris(S, { x: -78.5, z: -26.5, y: Y, n: 60, r: 5, seed: 4, col: ['#e0b52c', '#1b1b1d', '#c3c7ca', '#8b9094'] });
    RACERS.scorch(S, { x: -76.3, z: -32.4, y: Y, r: 2.6, stretch: 1.3, seed: 2 }); RACERS.scorch(S, { x: -80.2, z: -27, y: Y, r: 1.8, seed: 5 }); RACERS.skid(S, [[-73.4, -8], [-74.6, -16], [-75.2, -24], [-77.6, -32]], { y: Y }); RACERS.skid(S, [[-76, -6], [-78.4, -14], [-79, -21], [-80.7, -26.6]], { y: Y }); RACERS.skid(S, [[-73.2, -12], [-72.2, -18], [-72, -23]], { y: Y });
    RACERS.smoke(S, { x: -77, y: Y + .3, z: -32.4, h: 7, r: .6, n: 30, a: .42, rate: .08, seed: 2, col: '#b3aea6', drift: [-.35, 0, .3] }); RACERS.smoke(S, { x: -81, y: Y + .5, z: -28, h: 5, r: .45, n: 22, a: .36, rate: .08, seed: 5, col: '#bdb8b0', drift: [-.3, 0, .3] });
    EFFECTS.sparks(S, { position: [-77.5, Y + .4, -33.2], direction: [-.2, 1, -.4], n: 50, speed: 2.8, spread: .8, floor: Y, seed: 11 });
    S.label('Stark’s car, cut in two', -77, r.Y + 1.7, -33); S.label('Swimming pool corner', -78, r.Y + 6, 14);
  }
  SC.monaco = { at: [43.7356, 7.4227], r: 900, sky: 0, build, bare: true, away: true, building: 'Building the Monaco harbour front', still: 3 };
  SC.monaco.points = points;
})();
