// 616 • West 125th Street, Harlem, 2008. The Incredible Hulk, the Battle of Harlem:
// at night, in front of the Apollo Theater, the Hulk (9 ft) has torn an NYPD car in half and wears the halves
// as fists against the Abomination (11 ft). Burning cabs and squad cars, an overturned MTA bus on fire,
// the crater where Banner fell from General Ross's helicopter, the Army's Black Hawk circling with its searchlight,
// soldiers and Humvees holding both ends of the block. Hotel Theresa on the corner of Adam Clayton Powell Jr. Blvd.
// scenes/harlem-set.js holds the broken road, the fires, the two landmarks and the Army; this file places them and stages the fight; the Humvees are core/army.js's.
// Metres; x east, z south. Avenue frame: e along 125th Street (east), u uptown (north).
(() => {
  'use strict';
  if (!window.SC || !SC.harlem) return;
  const { T, std, rng } = K;
  const PI = Math.PI;
  const kit = SC._kit616;
  const ROAD = .04, WALK = .16;   // the tops of the shared city's roadway and pavement

  // ---------------------------------------------------------------- the two of them
  // characters.js models both; here they take the duller colours of the 2008 film, and Abomination his crouch.
  function dye(f) {
    const to = { '304a22': '#52692b', '392745': '#3c2a55', '5e5d38': '#8a8556' }, made = {};
    f.traverse(o => {
      const c = o.isMesh && to[o.material.color.getHexString()]; if (!c) return;
      if (!made[o.material.uuid]) { made[o.material.uuid] = o.material.clone(); made[o.material.uuid].color.set(c); }
      o.material = made[o.material.uuid];
    });
  }
  function dressAbomination(f, S) {
    const r = f.rig; dye(f);
    // hunched, predatory: low crouch, head thrust forward, clawed hands reaching; a slow breathing sway
    const { legs: setLegs } = SC._kit616;
    setLegs(f, [-.62, .85, -.05, .55], .14);
    r.trunk.rotation.x += .32; r.head.rotation.x = -.55;
    S.up(tt => {
      const b = Math.sin(tt * 1.7), w = Math.sin(tt * .9);
      r.trunk.rotation.y = .22 * w; r.head.rotation.y = -.15 * w;
      r.arms[0].reach(-.34, .34 + .04 * b, .42 + .03 * w, -1, -.4, -1);
      r.arms[1].reach(.38, .46 - .05 * b, .28 - .04 * w, 1, -.4, -1);
    });
  }
  // A Crown Victoria half in the 2008 NYPD livery, crushed shut round a fist: torn open end at local z = 0, extending +z.
  function crushedHalf(front, seed) {
    const R = rng(seed), g = new T.Group();
    const L = 1.08, W = .94, H = .74;   // a Crown Vic half crushed down to a gauntlet round the fist, as in the film
    const white = std('#c9cdd0', .45, .35, { side: T.DoubleSide }), torn = std('#1d1d1e', .85, .4, { side: T.DoubleSide });
    // half a squad car (core/cars.js), squeezed to that size and buckled toward the torn end
    const shell = CARS.cut('police', 'z', front ? 1 : -1, { col: '#eef0f1', wreck: .5, seed: seed * .37, lit: front ? 1 : .6 }), P = shell.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = Math.abs(P.getZ(i)), k = Math.max(0, 1 - z / 2.42), n = Math.sin(x * 9 + seed) * Math.sin(y * 11 + z * 7) + Math.sin(z * 13 + y * 5 + seed) * .6;
      P.setXYZ(i, x * (1 - .3 * k * k) * (1 + .06 * n * k), y * (1 - .12 * k * k) + .05 * n * k, P.getZ(i) + (front ? 1 : -1) * .16 * n * k * k);
    }
    const hold = new T.Group(); hold.add(shell); hold.scale.set(W / 1.86, H / 1.05, L / 2.42); hold.position.y = -H * .62; if (!front) hold.rotation.y = PI; g.add(hold);
    const maw = new T.Mesh(new T.CircleGeometry(.3, 14), std('#0b0b0c', 1, 0, { side: T.DoubleSide })); maw.position.set(0, -.04, .06); g.add(maw);
    for (let i = 0; i < 12; i++) {   // torn sheet metal round the opening: small ragged flaps, bent outward
      const a = (i + R() * .7) / 12 * PI * 2, w = .07 + R() * .08, h = .05 + R() * .11, G = new T.PlaneGeometry(w * 2, h * 2), q = G.attributes.position;
      for (let v = 0; v < 4; v++) q.setXYZ(v, q.getX(v) * (.35 + R() * .8), q.getY(v) * (.4 + R() * .8), (R() - .5) * .08); G.computeVertexNormals();
      const sh = new T.Mesh(G, R() < .5 ? white : torn); sh.position.set(Math.cos(a) * W * .42, Math.sin(a) * H * .38, -.02); sh.rotation.set(-1.1 - R() * .5, (R() - .5) * .7, a - PI / 2, 'ZXY'); g.add(sh);
    }
    return g;
  }

  // Where the two of them have planted their feet, and the blows that broke the road: metres east and downtown of the fight.
  const STANCE = [[-.87, .29], [-1.23, -.97], [2.0, -.23], [.5, .64]], BLOWS = [{ x: .1, z: -.1, r: 2.5, lift: .16 }, { x: 5.4, z: -4.6, r: 1.25 }, { x: -7.4, z: -1.2, r: 1.5 }, { x: 9.6, z: 1.4, r: 1 }];

  SC.harlem.data = 'harlem';
  SC.harlem.build = async function (S, D) {
    if (!kit || !window.HARLEM) return;   // scenes/times.js supplies the shared workshop and figure tools
    const { workshop, vehicle, legs, bake, crowd, at2, toEU, head } = kit;
    S.camPlanned = true;
    const R = rng(808);
    await SC._h.pause();
    // Night, dry (the 125th Street fight was shot over four nights). Global light comes from the shared look;
    // the burning wrecks, the searchlight and the street lamps are the only local lights.
    // 125th Street: the roadway centre runs at u = -31 in this frame; the Apollo's front is the north building line.
    const UC = -31, EAST = K.GRID + PI / 2, WEST = K.GRID - PI / 2, NORTH = K.GRID + PI, SOUTH = K.GRID;
    const FE = K.still ? 6 : 26;       // the fight, just east of the Apollo marquee (the still stands them under it)
    const F = at2(FE, UC), CR = at2(64, UC + 2);   // fight centre, Banner's crater
    S.streetCut = [[F[0], F[1], 16], [CR[0], CR[1], 10]];
    await SC._h.pause();
    // The Apollo and Hotel Theresa are rebuilt below on their own lots, so leave both out of the survey city.
    const apAt = at2(10, 15), thE = [140.7, 159.3], thU = [-106, -45.9], thAt = at2(150, -76);
    const own = (x, z, h) => Math.abs(h - 20.9) < 1 && Math.hypot(x - apAt[0], z - apAt[1]) < 24 || Math.abs(h - 51.8) < 1 && Math.hypot(x - thAt[0], z - thAt[1]) < 30;
    const B = await SC._h.baseA(S, D, { shadow: 220, at: [F[0], 0, F[1]], filter: (x, z, h) => !own(x, z, h) });
    const ix = B.ix;

    const A = workshop(S, true), Far = workshop(S, false);

    await SC._h.pause();
    // ---------------------------------------------------------------- the two landmarks
    // The Apollo fills the gap between its neighbours (253 West 125th Street); Hotel Theresa stands on the south-west corner of
    // Seventh Avenue, thirteen storeys, its short side on 125th Street.
    const AP = HARLEM.apollo(S, { workshop, at2, e0: -7.15, e1: 7.35, u: -15.2, south: SOUTH });
    S.label('Apollo Theater', AP.at[0], 18, AP.at[1]);
    await SC._h.pause();
    {
      const q = HARLEM.theresa(S, { ring: [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => at2(thE[i], thU[j])), h: 51.8, toEU, at2, workshop });
      S.label('Hotel Theresa', q[0], 58, q[1]);
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- the wrecked street
    // Everything on it is laid out east and downtown of the fight, in metres.
    const street = new T.Group(); street.name = 'Broken street'; street.position.set(F[0], 0, F[1]); street.rotation.y = K.GRID; S.add(street);
    HARLEM.crater(street, { x: 64 - FE, z: -2, r: 3.6, y: ROAD });   // where Banner came down
    await SC._h.pause();
    // the blows of the fight so far, back along the block the way they came
    HARLEM.road(street, { w: 34, d: 16.6, y: ROAD, seed: 125, big: 70, small: 420, feet: STANCE, hits: BLOWS, burns: [[9.5, -6.6, 3.4], [-13, 4.5, 3.2], [-9.5, 3.4, 2.4]], skids: [[-6.5, -5, 7, PI / 2 + .1], [11.5, 3.6, 8, PI / 2 - .16]],
      clear: (x, z, b) => b > .2 && z > 2.2 && Math.abs(x + .6) < 3.6 || STANCE.some(f => Math.hypot(x - f[0], z - f[1]) < .5) });
    { const g = new T.Group(); g.position.set(33, 0, 0); street.add(g); HARLEM.road(g, { w: 26, d: 16.6, y: ROAD, seed: 64, big: 50, small: 200, hits: [{ x: 6, z: -2.4, r: 1.3 }], burns: [[-11, 6, 3], [6, -4, 4]] }); }
    await SC._h.pause();
    // overturned, burnt and burning vehicles: cabs, 2008 NYPD Crown Victorias, an MTA bus on its side
    const fires = [];
    const charred = '#211d1a';
    const on = (W, y, fn) => W.at(0, y, 0, 0, fn);
    const wreck = (kind, e, u, ry, o = {}) => {
      const [x, z] = at2(e, u), W = Math.abs(e - FE) < 60 ? A : Far;
      o = { wreck: .35 + (Math.abs(e * 7 | 0) % 5) * .13, burnt: o.fire ? .9 : 0, ...o };
      if (o.flip) W.at(x, ROAD + (kind === 'bus' ? 1.28 : o.flip === 2 ? .96 : 1.34), z, ry, () => vehicle(W, kind, 0, 0, 0, o), o.flip === 2 ? 0 : PI, o.flip === 2 ? PI / 2 : .12);
      else on(W, ROAD, () => vehicle(W, kind, x, z, ry, o));
      if (o.fire) fires.push({ at: [x, o.flip === 2 ? 1.7 : 1.0, z], k: o.fire, w: kind === 'bus' ? 3.4 : 1.5, d: 1.1, h: 2.5 * o.fire, smoke: kind === 'bus' ? 1.3 : 1 });
    };
    wreck('bus', FE + 46, UC + 3.5, EAST + .25, { flip: 2, fire: 1.35, burnt: .35, wreck: .5 });
    wreck('nypd', FE - 13, UC - 4.5, NORTH + .9, { flip: 1, fire: .9 });
    wreck('taxi', FE + (K.still ? 9.5 : 14), UC + (K.still ? 6.6 : 6), WEST + 2.4, { col: charred, fire: 1 });
    wreck('taxi', FE - 34, UC - 2, EAST - .6, { flip: 1 });
    wreck('sedan', FE + 28, UC - 6.5, SOUTH + .4, { col: charred, fire: .8 });
    wreck('nypd', FE + 82, UC + 1, WEST - .3, { col: '#5a5c5e', fire: .9 });
    wreck('van', FE - 52, UC + 5, NORTH + .2, { flip: 2 });
    wreck('taxi', FE + 100, UC - 4, EAST + 1.7, {});
    wreck('nypd', FE - 74, UC + 3, EAST + .1, {});
    wreck('sedan', FE + 62, UC - 6, WEST + .1, { col: '#3a1d1d' });
    // two more nearer by, whose cars dress() stands in the road
    if (K.still) for (const [e, z, k] of [[-9.5, 3.4, .55], [-16, -5.5, .8]]) { const [x, q] = at2(FE + e, UC - z); fires.push({ at: [x, .9, q], k, w: 1.1, d: .9, h: 1.7 * k, smoke: .7 }); }
    HARLEM.fires(S, fires);
    // the light of the nearest: warm pools on the road and the walls beside them, not an orange street
    for (const { at: [x, y, z], k } of fires.filter(f => Math.hypot(f.at[0] - F[0], f.at[2] - F[1]) < 50).sort((a, b) => b.k - a.k).slice(0, 4)) { const l = K.lamp('fire', '#ff8a3c', 3 * k, 30, 2); l.position.set(x, y + 1.7, z); S.add(l); }
    for (const [e, u] of [[-116, 4], [121, -4]]) { const [x, z] = at2(FE + e, UC + u), l = K.lamp('lamp', '#ffc07a', 2.6, 46, 1.5); l.position.set(x, 8.5, z); S.add(l); }   // a street lamp over each of the Army's lines
    { const l = K.lamp('lamp', '#ffdca6', 2.2, 17, 1.7); l.position.set(AP.marquee[0], 3.7, AP.marquee[1]); S.add(l); }   // the marquee's bulbs on the walk under it
    await SC._h.pause();
    // a heavy chain lying in the street (the fight ends with the Hulk choking the Abomination with a chain)
    {
      const link = new T.TorusGeometry(.16, .045, 6, 12); link.scale(1, 1.6, 1);
      const n = 34, k = K.kit({ tint: false, receive: () => false, each: m => { m.name = 'Chain'; } }), iron = std('#4d4943', .55, .8), Mx = new T.Matrix4(), q = new T.Quaternion(), e3 = new T.Euler();
      for (let i = 0; i < n; i++) {
        const s = i * .42, [x, z] = at2(FE + 7 + s * .9, UC - 3.2 + Math.sin(s * .5) * 1.4);
        e3.set(PI / 2, K.GRID + Math.sin(s * .5) * .4 + PI / 2, i % 2 ? PI / 2 : 0, 'YXZ'); q.setFromEuler(e3);
        Mx.compose(new T.Vector3(x, ROAD + .06, z), q, new T.Vector3(1, 1, 1)); k.part(link, iron, null, Mx);
      }
      k.finish({ add: o => S.add(o) }, true);
    }
    await SC._h.pause();
    // ---------------------------------------------------------------- the Army: Humvees and soldiers holding the block ends
    const parked = [];   // where the Humvees stand: nobody stands or runs through one
    for (const [e, u, ry] of [[FE - 118, -2, EAST], [FE - 112, -2, EAST + .5], [FE + 128, 3, WEST], [FE + 122, 3, WEST - .45]]) { const [x, z] = at2(e, UC + u); parked.push([x, z]); ARMY.humvee(S, { x, y: ROAD, z, ry, lights: true, seed: e }); }
    const soldierV = i => () => HARLEM.camo(bake('civilian', {
      seed: 40 + i, seed2: 7 + i * 3, outfit: 'uniform', pose: 'stand',
      after: f => {
        const r = f.rig; r.arms[1].reach(.1, .42, .5); r.arms[0].reach(-.06, .4, .46); legs(f, [-.35 + i * .1, .25, .3, .1], .04); r.trunk.rotation.x = .1;
        HARLEM.soldier(f, std);
      },
      map: h => h === '645e48' || h === '161922' ? '#5c6148' : h === '15171c' ? '#5a4c3a' : null,
    }, .055));
    const troops = [];
    for (const side of [-1, 1]) for (let k = 0; k < 9; k++) {
      let e, u, x, z, n = 0; do { e = FE + side * (104 + R() * 14); u = UC - 6 + R() * 12; [x, z] = at2(e, u); } while (n++ < 30 && (troops.some(p => Math.hypot(p.x - x, p.z - z) < 1.7) || parked.some(p => Math.hypot(p[0] - x, p[1] - z) < 3.2)));
      troops.push({ x, y: ROAD, z, ry: side < 0 ? EAST + (R() - .5) * .5 : WEST + (R() - .5) * .5, v: k % 3 });
    }
    crowd(S, troops, [0, 1, 2].map(soldierV), false);

    await SC._h.pause();
    // ---------------------------------------------------------------- people running from the fight
    const runPose = (f, s) => { legs(f, [-.75 * s, .35, .55 * s, 1.0], .06); f.rig.arms[0].reach(-.3, .1, .3 * s); f.rig.arms[1].reach(.3, .1, -.25 * s); f.rig.trunk.rotation.x = .18; };
    const fleeT = ['#2b3442', '#7a2c2a', '#c8c1b3', '#3d5f3a', '#1d1f24', '#b46b2c', '#253f66', '#8b8f96'];
    const fleeV = i => near => bake('civilian', {
      seed: 60 + i * 5, seed2: 3 + i * 9, outfit: ['', 'casual', 'student', 'mj', '', 'tailored', '', 'mj'][i], pose: 'stand',
      after: f => runPose(f, i % 2 ? 1 : -1),
      map: h => ['ac5237', 'c59949', '58848b', '43556f', '927593', '383b40', '747b89', 'e4e0d8', '282b39', '323541'].includes(h) ? fleeT[i] : null,
    }, near ? 0 : .085);
    const fleeing = [];
    for (let k = 0; k < 900 && fleeing.length < 70; k++) {
      const side = R() < .5 ? -1 : 1, e = FE + side * (30 + Math.pow(R(), .8) * 95), u = UC - 15 + R() * 30, [x, z] = at2(e, u);
      if (Math.hypot(e - 64, u - UC - 2) < 8 || parked.some(p => Math.hypot(p[0] - x, p[1] - z) < 3.2) || ix.inside(x, z, .5) || fleeing.some(p => Math.hypot(p.x - x, p.z - z) < 1)) continue;
      fleeing.push({ x, y: Math.abs(u - UC) > 8.2 ? WALK : ROAD, z, ry: (side < 0 ? WEST : EAST) + (R() - .5) * .6, v: (R() * 8) | 0 });
    }
    crowd(S, fleeing, [0, 1, 2, 3, 4, 5, 6, 7].map(fleeV), false);

    await SC._h.pause();
    // ---------------------------------------------------------------- Hulk vs Abomination
    // Film heights: Hulk 9 ft (2.74 m), Abomination 11 ft (3.35 m); characters.js builds them at 2.62 and 2.93 m.
    const hp = K.still ? at2(FE - .9, UC + .3) : at2(FE - 2.1, UC + .6), bp = K.still ? at2(FE + .95, UC - .2) : at2(FE + 2.2, UC - .5);
    const ups0 = S.ups.length;
    const hulk = CH.figure(S, 'hulk', hp[0], hp[1], { ry: head(bp[0] - hp[0], bp[1] - hp[1]), y: ROAD, scale: 1.046, pose: 'punch' });
    const abom = CH.figure(S, 'abomination', bp[0], bp[1], { ry: head(hp[0] - bp[0], hp[1] - bp[1]) + .25, y: ROAD, scale: 1.145, pose: 'stand' });
    if (K.still) S.ups.length = ups0;   // the still poses the two of them itself: their own motion must not run over it
    dye(hulk); dressAbomination(abom, S);
    await SC._h.pause();
    // the two halves of the squad car crushed round his fists; each follows its forearm every frame
    const gloves = [0, 1].map(i => { const c = crushedHalf(i === 1, 900 + i); S.add(c); return c; });
    const E = new T.Vector3(), W = new T.Vector3(), Dz = new T.Vector3(), Xa = new T.Vector3(), Ya = new T.Vector3(), Mb = new T.Matrix4(), Yup = new T.Vector3(0, 1, 0);
    const glove = () => {
      hulk.updateMatrixWorld(true);
      gloves.forEach((c, i) => {
        const s = i ? 1 : -1, f = hulk.rig.arms[i].fore;
        E.set(s * .409, .235, .04).applyMatrix4(f.matrixWorld); W.set(s * .425, -.014, .11).applyMatrix4(f.matrixWorld);
        Dz.subVectors(W, E).normalize(); Xa.crossVectors(Yup, Dz); if (Xa.lengthSq() < 1e-4) Xa.set(1, 0, 0); Xa.normalize(); Ya.crossVectors(Dz, Xa);
        Mb.makeBasis(Xa, Ya, Dz); c.quaternion.setFromRotationMatrix(Mb); c.rotateZ(s * .35);
        c.position.copy(W).addScaledVector(Dz, -.24);
      });
    };
    S.up(glove);
    S.labelObj('Hulk', hulk, 3.3);
    S.labelObj('Abomination', abom, 3.9);
    S.label('Banner\'s impact crater', CR[0], 2.5, CR[1]);
    { const [x, z] = at2(FE + 46, UC + 3.5); S.label('MTA bus, burning', x, 5, z); }

    await SC._h.pause();
    // ---------------------------------------------------------------- the Army helicopter with its searchlight
    const heli = HARLEM.hawk(); S.add(heli);
    const beam = HARLEM.beam(7); S.add(beam);
    const pool = new T.Mesh(new T.CircleGeometry(6, 28), K.mat.basic({ color: '#fff3d6', transparent: true, opacity: .06, blending: T.AdditiveBlending, depthWrite: false })); pool.rotation.x = -PI / 2; S.add(pool);
    const sl = K.lamp.spot('search', '#eaf1ff', 4, 200, .13, .55, 1.0); S.add(sl, sl.target);
    if (!window.LOOK || LOOK.state.tier === 'full') {   // its shadow is for the two of them and the road round them: the city's instanced walls are left out of that pass
      const h = sl.shadow, f = h.getFrustum(), test = f.intersectsObject; sl.castShadow = true; h.mapSize.set(1024, 1024); h.camera.near = 20; h.camera.far = 110; h.bias = -.0004; h.normalBias = .03;
      f.intersectsObject = o => !o.isInstancedMesh && test.call(f, o);
    }
    const up = new T.Vector3(), aim = new T.Vector3(), tmp = new T.Vector3();
    const heliAt = t => { const a = t * .11; return up.set(F[0] + Math.cos(a) * 55, 58, F[1] + Math.sin(a) * 55); };
    S.up(t => {
      const p = heliAt(t), a = t * .11; heli.position.copy(p); heli.rotation.set(-.12, -a - PI / 2, -.07, 'YXZ'); heli.userData.spin(t); heli.updateMatrixWorld(true); p.copy(heli.userData.lamp).applyMatrix4(heli.matrixWorld);
      aim.set(F[0] + Math.sin(t * .37) * 4, 0, F[1] + Math.cos(t * .29) * 3);
      sl.position.copy(p); sl.target.position.copy(aim);
      const d = tmp.copy(aim).sub(p), L = d.length();
      beam.position.copy(p); beam.scale.set(1, L, 1); beam.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.normalize());
      pool.position.set(aim.x, ROAD + .04, aim.z);
    });
    S.labelObj('Army Black Hawk', heli, 6);


    A.finish('Harlem street'); Far.finish('Harlem street far');
    { const [x, z] = at2(FE - 150, UC); S.label('West 125th Street', x, 3, z); }
    { const [x, z] = at2(190, UC - 30); S.label('Adam Clayton Powell Jr. Blvd', x, 3, z); }
    S.stats = { troops: troops.length, fleeing: fleeing.length, fires: fires.length };

    await SC._h.pause();
    // ---------------------------------------------------------------- camera
    S.near = .3;
    const Fc = new T.Vector3(F[0], 2.4, F[1]);
    const w0 = at2(FE + 34, UC - 1.5), wideP = new T.Vector3(w0[0], 6.5, w0[1]), wideT = new T.Vector3();
    { const t2 = at2(FE - 3, UC + 2); wideT.set(t2[0], 3.2, t2[1]); }
    const blocked = (P0, Q0) => { for (let k = 1; k < 60; k++) { const u = k / 60, x = P0.x + (Q0.x - P0.x) * u, y = P0.y + (Q0.y - P0.y) * u, z = P0.z + (Q0.z - P0.z) * u; const l = ix.inside(x, z, 1); if (l && l.h + 2 > y) return true; } return false; };
    for (let k = 0; k < 40 && blocked(wideP, wideT); k++) wideP.y += 3;
    const p1 = at2(FE + 15, UC - 4), pushP = new T.Vector3(p1[0], 2.6, p1[1]);
    const ap2 = at2(AP.mid, -17.2), apollo = new T.Vector3(ap2[0], 6, ap2[1]);
    beats(S, { wideP, wideT, pushP, F: Fc, apollo, hulk: new T.Vector3(hp[0], 0, hp[1]) });
    // the still's frame: x east along 125th Street from the fight, z uptown
    S.frameAt = (e, y, u) => { const q = at2(FE + e, UC + u); return [q[0], y, q[1]]; };
    if (K.still) {
      // One frame: the two of them at arm's length in the middle of 125th Street, the front half of the squad car
      // coming up under the Abomination's jaw, the Apollo's marquee and blade sign lit over their shoulders.
      // From the gutter on the downtown side, a car's length from them.
      S.still = 3; S.maxPolar = PI * .7; S.swing = 0; S.scene.onBeforeRender = () => {};
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? { p: S.frameAt(.9, .9, -8.7), t: S.frameAt(-.25, 3.4, .2), fov: 70 } : { p: S.frameAt(-1.3, .8, -6.8), t: S.frameAt(.35, 2.2, .2), fov: 52 };
      S.orbit = { az: [-.5, .55], dist: [.55, 1.8], polar: [.9, PI * .64] };
      S.onStill = () => {
        const h = hulk.rig, a = abom.rig;
        // The Hulk drives off his back foot: the far half of the car goes in under the Abomination's jaw, the near one is drawn back low,
        // so his face is open to the camera. The Abomination's head goes back with the blow; one hand is at the Hulk's arm, the other flung back by the blow.
        legs(hulk, [-.75, .6, .55, .25], .12); h.trunk.rotation.x = .2; h.trunk.rotation.y = -.5; h.arms[1].reach(.1, .93, .5, 1, -1, -.2); h.arms[0].reach(-.46, .2, -.12); h.head.rotation.x = -.16; h.head.rotation.y = .35;
        legs(abom, [.4, .5, -.6, .7], .16); a.trunk.rotation.x = -.1; a.trunk.rotation.y = -.15; a.arms[1].reach(.62, .56, -.3); a.arms[0].reach(-.2, .62, .5); a.head.rotation.x = -.34; a.head.rotation.y = .1;
        glove();
      };
      if (window.STK) { await SC._h.pause(); dress(S, { F, FE, UC, at2, ix, GRID: K.GRID }); }
    }
  };

  // 125th Street at the frozen moment: what the two of them have done to it, and who is still on it.
  // Local frame: x east of the fight, z downtown (metres).
  function dress(S, c) {
    const k = STK.kit(S, { seed: 2008 }), rnd = k.rnd, PIh = PI / 2;
    k.push(c.F[0], 0, c.F[1], c.GRID);
    k.push(0, ROAD, 0);
    for (const [e, u, st] of [[7.5, 2.4, 1], [-6, -4.6, 0], [12.5, -3.5, 0]]) k.manhole(e, u, st);
    k.shards(3.6, 5.2, 2, 34, '#5c6a70'); k.shards(-2.5, 2, 2.6, 26, '#5c6a70'); k.shards(7.5, 6.5, 1.4, 30, '#6a777c');
    // what is left of the squad car between them and the camera: its light bar and a wheel (the panels are below)
    k.box('matte', '#15171a', 4.9, .02, 3.6, 1.2, .08, .26, -.7); k.glow('#ff2a2a', 4.62, .1, 3.37, .46, .09, .2, 3, -.7); k.glow('#2a5cff', 5.18, .1, 3.83, .46, .09, .2, 1, -.7);
    k.cyl('matte', '#151516', 3.9, 0, 4.7, .33, .24, 18); k.cyl('metal', '#8f9499', 3.9, .2, 4.7, .2, .06, 14);
    k.papers(6, -3, 4, 12); k.papers(-6, -5, 5, 14);
    // the block's own wrecks, near enough to read: a burnt cab behind them, a squad car nosed into the kerb
    k.car(-9.5, 3.4, 2.5, { type: 'taxi', wreck: .8, burnt: .5 }); k.car(12.5, 6.2, -.7, { type: 'police', wreck: .35, lit: 1 });
    k.car(-16, -5.5, PIh + .2, { type: 'sedan', wreck: .5, burnt: .9, col: '#211d1a' });
    k.barrier(-10.5, -7.4, .25); k.barrier(-13.2, -7.6, -.5); k.trafficCone(-11.8, -6.2);
    k.dust(0, 0, 7, 16, { y: .4, h: 1.2, size: 2.6, shade: .5, alpha: .07 });
    k.pop();
    // the pavements: a hydrant sheared off, signs, boxes, a bin
    k.push(0, WALK, 0);
    k.hydrant(8.8, 8.7, '#1b1c1e'); k.signpost(-9.6, 8.7, PIh, '#1f6a3a'); k.bin(-11.5, 8.9); k.newsbox(11.2, 8.8, PI, '#b3261e'); k.newsbox(11.9, 8.85, PI + .2, '#24427c');
    k.push(10.2, .22, 9.4, .6, 1, PIh, 0); k.newsbox(0, 0, 0, '#d9a520'); k.pop();
    k.bikeRack(13.5, -8.9, PIh, 3); k.bin(5.6, -9); k.signpost(3.2, -8.8, -PIh, '#24427c'); k.hydrant(5, -8.7, '#1b1c1e');
    k.papers(-7, -11, 4, 10);
    k.pop();
    k.pop();
    // the pieces drawn with the workshop's own finishes: street lamps, one of them down along the kerb, and the squad car's torn skin
    const g = new T.Group(); g.name = 'Lamps and panels'; g.position.set(c.F[0], 0, c.F[1]); g.rotation.y = c.GRID; S.add(g);
    const lit = K.mat.basic({ color: '#fff' }), SH = K.kit.shape, q = K.kit({ cast: m => m !== lit, receive: m => m !== lit, each: m => { m.name = 'Lamps and panels'; } });
    const post = (kind, o, dark) => { for (const p of K.lamp.post(kind, o)) {
      const m = p.f === 'lit' && !dark ? lit : p.f === 'trim' ? K.surface('matte') : K.surface('metal'), [x, y, z] = p.p || [0, 0, 0], r = p.rot || [0, 0, 0];
      if (p.s === 'rod') q.rod(SH.drum(8), m, p.c, p.a, p.b, p.r); else if (p.s === 'cyl') q.put(SH.drum(10), m, p.c, x, y, z, p.r, p.h, p.r, ...r); else if (p.s === 'cone') q.put(SH.drum(5), m, p.c, x, y, z, p.r * .5, p.h, p.r * .5, ...r);
      else if (p.s === 'ball') q.put(SH.ball(12, 8), m, p.c, x, y, z, ...p.d, ...r); else if (p.s === 'disc') q.put(SH.drum(12), m, p.c, x, y, z, p.r, .02, p.r); else q.put(SH.cube, m, p.c, x, y, z, ...p.d, ...r);
    } };
    const lamps = [[-14.5, -8.7, 0], [9.4, -8.7, 0], [-27, 8.7, PI], [22, 8.7, PI]];   // over the roadway, sodium, clear of the marquee
    for (const [x, z, ry] of lamps) q.at(x, WALK, z, ry, () => post('cobra', { lamp: '#ffc684' }));
    HARLEM.pools(g, lamps.map(([x, z, ry]) => [x, z + (ry ? -2.7 : 2.7), 15, 11, 0]), ROAD + .03);
    q.at(8, ROAD + .16, -7.3, PIh + .06, () => post('torn', {}, true), PIh, 0);
    HARLEM.sheet(q, 2.9, ROAD + .02, 5.2, { w: 1.1, d: .8, ry: .5, bend: .12, col: '#dfe2e4', seed: 3, rx: .06 });
    HARLEM.sheet(q, 4.0, ROAD + .02, 2.6, { w: 1.3, d: 1.0, ry: 2.2, bend: .2, col: '#dfe2e4', seed: 8, rz: .1 });
    HARLEM.sheet(q, -2.6, ROAD + .02, -2.9, { w: 1.2, d: .8, ry: .3, bend: .08, col: '#8e9498', seed: 11 });
    q.finish(g, true);
    HARLEM.wet(g, [[8.2, 7.3, 4.6, 1.9], [4.6, 7.6, 5, 1.3], [.6, 7.75, 4.6, .9]], ROAD + .02);   // water from the sheared hydrant, down the gutter
    // who is left: two officers down behind the squad car, people going flat under the marquee or running west
    const P = (e, u, face, o) => { const q = c.at2(c.FE + e, c.UC + u); const t = face == null ? Math.atan2(c.F[0] - q[0], c.F[1] - q[1]) : face; return k.person(q[0], q[1], t, { y: Math.abs(u) > 8.2 ? WALK : ROAD, ...o }); };
    P(13.9, -7.6, null, { role: 'cop', pose: 'crouch', lod: 1 }); P(14.9, -6.4, null, { role: 'cop', pose: 'crouch', lod: 1 });
    const west = c.GRID - PI / 2, east = c.GRID + PI / 2;
    for (const [e, u, t, pose] of [[-6.5, 10.8, west - .3, 'run'], [-9, 9.6, west, 'run'], [-3, 11.6, null, 'crouch'], [2.2, 11.9, null, 'watch'], [4.4, 10.9, null, 'crouch'], [9.5, 10.4, east + .2, 'run'], [12.2, 11.2, east, 'run'], [-12.5, 10.5, west + .2, 'run'], [-15, 9.4, west, 'run'], [16.5, 9.8, east - .2, 'run'], [-7.5, -9.8, west, 'run'], [10.5, -10.4, null, 'crouch']]) P(e, u, t, { pose, lod: 1 });
    k.finish('125th Street, still');
    STK.hold(S);
  }

  // Planned loop: wide down 125th Street from the east, the fighters already large (10 s) -> push in to them (6 s)
  // -> low circle round the two of them (16 s) -> from behind the Abomination over to the Hulk and the Apollo marquee (7 s)
  // -> back to the wide (7 s). Dragging hands the camera to the viewer. ?beat=<s> or ?cam=x,y,z,tx,ty,tz,fov pins it.
  function beats(S, c) {
    const sm = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;
    const D = { wide: 10, push: 6, circle: 16, apollo: 7, back: 7 }, per = D.wide + D.push + D.circle + D.apollo + D.back;
    const P = new T.Vector3(), Q = new T.Vector3(), tmp = new T.Vector3();
    const R0 = 8.2, a0 = Math.atan2(c.pushP.x - c.F.x, c.pushP.z - c.F.z);
    const ring = (a, out, y = 1.4) => out.set(c.F.x + Math.sin(a) * R0, y, c.F.z + Math.cos(a) * R0);
    const sway = (k, out) => { const d = c.wideP.clone().sub(c.wideT), a = Math.sin(k * PI * 2) * .06; out.set(c.wideT.x + d.x * Math.cos(a) + d.z * Math.sin(a), c.wideP.y, c.wideT.z - d.x * Math.sin(a) + d.z * Math.cos(a)); };
    const look = c.F.clone(), ringStart = new T.Vector3(); ring(a0, ringStart);
    // over-the-shoulder: behind the Abomination, looking past the Hulk to the marquee
    const toA = c.apollo.clone().sub(c.F).setY(0).normalize(), ots = new T.Vector3(c.F.x - toA.x * 9 + toA.z * 2.5, 2.2, c.F.z - toA.z * 9 - toA.x * 2.5);
    const otsT = c.apollo.clone().lerp(c.hulk.clone().setY(2.8), .45);
    function pose(t) {
      if (t < D.wide) { sway(t / D.wide, P); Q.copy(c.wideT); return 50; }
      t -= D.wide;
      if (t < D.push) { const u = sm(t / D.push); sway(1, tmp); P.lerpVectors(tmp, c.pushP, Math.min(1, u * 1.5)); if (u > .66) P.lerpVectors(c.pushP, ringStart, (u - .66) / .34); P.y = lerp(tmp.y, 1.4, Math.min(1, u * 1.15)); Q.lerpVectors(c.wideT, look, u); return lerp(50, 58, u); }
      t -= D.push;
      if (t < D.circle) { ring(a0 + sm(t / D.circle) * PI * 2, P); Q.copy(look); return 58; }
      t -= D.circle;
      if (t < D.apollo) { const u = sm(Math.min(1, t / 3)); ring(a0, tmp); P.lerpVectors(tmp, ots, u); Q.lerpVectors(look, otsT, u); return lerp(58, 50, u); }
      t -= D.apollo;
      const u = sm(t / D.back); sway(0, tmp); P.lerpVectors(ots, tmp, u); P.y = lerp(2.2, tmp.y, u); Q.lerpVectors(otsT, c.wideT, u); return 50;
    }
    sway(0, P);
    S.cam = { p: P.toArray(), t: c.wideT.toArray(), fov: 50 };
    S.swing = 1e-6;
    const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
    const pin = qs && qs.get('beat'), cq = qs && qs.get('cam');
    if (pin != null && pin !== '') { const f = pose(+pin); S.cam = { p: P.toArray(), t: Q.toArray(), fov: f }; return; }
    if (cq) { const v = cq.split(',').map(Number); S.cam = { p: v.slice(0, 3), t: v.slice(3, 6), fov: v[6] || 50 }; return; }
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    S.beatPose = t => { const f = pose(((t % per) + per) % per); return { p: P.toArray(), t: Q.toArray(), fov: f }; };
    const st = new WeakMap();
    S.scene.onBeforeRender = (r, sc, cam) => {
      const v = window.NYC && NYC.views.find(v => v.cam === cam && v.S === S); if (!v || !v.controls) return;
      let s = st.get(v); if (!s) { s = { on: false }; st.set(v, s); }
      if (!v.swing) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; v.controls.minDistance = 2; }
      const f = pose(S.beatT != null ? S.beatT : (S.t - s.t0) % per);
      v.controls.target.copy(Q); cam.position.copy(P); cam.lookAt(Q); cam.updateMatrixWorld();
      if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
    };
  }
})();
