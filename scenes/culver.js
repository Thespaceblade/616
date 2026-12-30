// 616 | Culver University: General Ross's soldiers have the Hulk in the open on the lawn, between two vehicles with sonic cannons, and he
// holds them off with two sheets he has torn from the steel sculpture behind him. Emil Blonsky walks up with a grenade launcher.
//   The Incredible Hulk (2008)
//
// The campus is the real one the film used, the University of Toronto: King's College Circle and its lawn, University College behind, Knox
// College to the west, Convocation Hall to the south (districts/culver.js, districts/culver-halls.js, from open data). The film puts Culver
// University in Virginia; the pin and the buildings here are in Toronto.
//
// From the film: the lawn, University College, Knox College's cloister with the glazed walkway the crew built on its roof, its glass burst out
// and smoke coming from it, the rusted steel sculpture with its swept wings, camouflaged Humvees (one burning, one on its roof), the wheeled
// armoured car, the two round sonic cannons on vehicles, the Apache, helmeted soldiers in woodland uniform, Blonsky bareheaded with a
// revolving grenade launcher, Ross with a radio, Betty in a pale coat, students watching from behind a tree.
// Judged: where on the lawn each of them stood and how far off the cannons are, which of Knox's two courts the walkway faced, the sculpture's exact shape and place, and
// that everything is seen at one moment: in the film the walkway breaks before the cannons arrive and the helicopter comes last.
// Light: one row in WHEN (core/look.js). The crew worked here in the second half of 2007, and the daylight in the film is low, warm and hazy
// with broken cloud. So: the middle of September, twenty-five past four, broken cloud, the sun in the south-west on University College's front.
//   dev/culver.html#<id> has every camera of POINTS below
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, atan2, hypot, min, max, floor, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
  const cam = (p, t, fov) => ({ p, t, fov });
  const CAMS = { main: cam([36, 1.3, 12.3], [34.7, 2.0, -3.5], 48), tall: cam([38.7, 1.5, 12.6], [35.3, 1.95, -3], 56) };
  // The other places to stand, all on dev/culver.html. The site has one view, from further back; turned toward Knox College it goes on to the broken walkway (core/openings.js)
  const POINTS = [
    { id: '', name: 'The stand-off' }, { id: 'hulk', name: 'The Hulk', ...cam([36.4, 1.1, 3.2], [34.6, 1.55, -1.4], 42) }, { id: 'cannon', name: 'Sonic cannon', ...cam([50.6, 2.9, -21.2], [39.4, 1.3, -9.4], 50) },
    { id: 'ross', name: 'Ross and Betty', ...cam([-24.9, 1.9, 1.7], [-31.4, 1.5, -3.6], 46) }, { id: 'quad', name: 'The broken walkway at Knox College', ...cam([-91.2, 2.5, -15], [-90.6, 4.5, 6], 58) },
    { id: 'wreck', name: 'Turned over', ...cam([42.2, 1.5, -14], [39.6, .55, -20.4], 46) }, { id: 'air', name: 'The whole lawn, from above', ...cam([64, 24, 32], [27, 1, -16], 46) },
  ];
  // Who stands where. To put a better model in, change its maker in core/cast2008.js, or `make` here: (S, slot) -> an object with its feet on y = 0
  // ry turns the figure from facing +z. All are filled, by the site's own figures in this film's clothes; core/cast2008.js lists what is not as in the film
  const at = (x, z, tx, tz) => atan2(tx - x, tz - z), HX = 34.5, HZ = -1.4;
  // The two sonic cannons, about 20 m from the Hulk, to his left and right: judged, no source found gives the distance. Everything that depends on them reads this
  const CANNONS = [[20.5, -16.2], [46.5, -17.5]];
  const SLOTS = [
    { id: 'hulk', name: 'The Hulk', x: HX, z: HZ, ry: .3, make: (S, s) => CAST08.hulk(S, s.x, s.z, { ...s.o }), o: { pose: 'fight', hands: 'grip' } },
    { id: 'blonsky', name: 'Emil Blonsky', x: 38.1, z: 1.4, ry: at(38.1, 1.4, HX, HZ), make: (S, s) => CAST08.blonsky(S, s.x, s.z, { ...s.o }), o: { pose: 'stand', stance: 'low' } },
    { id: 'ross', name: 'General Ross', x: -30.4, z: -3.2, ry: 1.25, make: (S, s) => CAST08.ross(S, s.x, s.z, { ...s.o }), o: {} },
    { id: 'betty', name: 'Betty Ross', x: -28.5, z: -3.0, ry: 1.55, make: (S, s) => CAST08.betty(S, s.x, s.z, { ...s.o }), o: { pose: 'watch' } },
    ...[[31.4, 6.2, 'crouch', 'aim'], [32.7, 3.4, 'stand', 'aim'], [42.6, 1.6, 'stand', 'aim'], [29.6, -1.6, 'crouch', 'aim'], [39.9, -2.6, 'crouch', 'aim', 'launcher'], [28.2, 3.2, 'run', 'ready'], [48.4, -12.6, 'stand', 'ready'], [17.6, -13.6, 'crouch', 'aim'], [45.8, 3.4, 'run', 'ready']].map(([x, z, pose, stance, gun], i) => ({ id: 'soldier' + (i + 1), name: 'Soldier', x, z, ry: at(x, z, HX, HZ), make: (S, s) => CAST08.soldier(S, s.x, s.z, { ...s.o }), o: { look: i, pose, stance, gun } })),
    ...[[-33.6, .6, 1.4, 'ready'], [-35.6, -10.4, 1.7, 'low'], [-94.6, -5.8, .4, 'aim'], [-87.2, -7.4, -.35, 'ready'], [-97.8, -9.2, .6, 'low']].map(([x, z, ry, stance], i) => ({ id: 'guard' + (i + 1), name: 'Soldier', x, z, ry, make: (S, s) => CAST08.soldier(S, s.x, s.z, { ...s.o }), o: { look: i + 11, stance } })),
    { id: 'student1', name: 'Student', x: -29.2, z: 6.5, ry: 1.75, make: (S, s) => CAST08.student(S, s.x, s.z, { ...s.o }), o: { look: 0, pose: 'watch' } }, { id: 'student2', name: 'Student', x: -29.6, z: 5.3, ry: 1.7, make: (S, s) => CAST08.student(S, s.x, s.z, { ...s.o }), o: { look: 1 } },
  ];

  async function build(S) {
    S.year = 2008; S.anchors = S.anchors || {}; LOOK.start(S, 'culver', { size: 110, at: [30, 0, -10] }); S.near = .12; S.far = 9000;
    const step = async f => { const r = await f(); if (K.slice) await K.slice(); return r; }, tall = innerWidth < innerHeight * .8, m = /^@(.+)/.exec(CULVER.spot || ''), q = m && m[1].split(',').map(Number), spot = CULVER.spot && POINTS.find(p => p.id === CULVER.spot && p.p), c = q ? cam(q.slice(0, 3), q.slice(3, 6), q[6] || 45) : spot || (tall ? CAMS.tall : CAMS.main);
    const I = marks(), k = await CULVER.site(S, { eyes: [[38, 8, 17], [-28, 0, 9], [-91, -14, 9], [42, -14, 9]], marks: I }), wind = [-.55, -.3], clear = [[34, -4, 13], [20, -26, 9], [41, -19, 9], ...CANNONS.flatMap(([x, z]) => [[x, z, 6], [(x + HX) / 2, (z + HZ) / 2, 6]])];
    await step(() => CULVER.ground(k)); await step(() => CULVER.halls(k, { walkway: { burst: [5, 9] } })); await step(() => CULVER.others(k)); await step(() => CULVER.city(k)); await step(() => CULVER.things(k, { clear })); await step(() => CULVER.plants(k, { eye: [38, 8], clear, feet: [[37.4, 5, 9], [37.4, 3, 15], [36, 0, 22], [-28, 0, 8], [42, -15, 8]] }));
    await step(() => k.finish()); await step(() => I.finish(S, { ground: k.top, wind, own: t => S.own(t) }));
    const cars = await step(() => vehicles(S, k)); await step(() => cast(S, k, cars)); await step(() => sculpture(S, k)); await step(() => damage(S, k, wind, cars));
    S.cam = c; S.camPlanned = true; S.still = 3; S.swing = .2; S.solid = k.solid; S.camFloor = .4; S.maxPolar = 1.66; S.orbit = { az: [-.9, .9], dist: [.5, 2.4], polar: [.9, 1.62] }; LONDON.keepShadow(S); LONDON.sunReach(S, 95); if (window.STK) STK.hold(S); SC._h.batchScene(S);      // figures and vehicles are drawn together, one draw a material
  }

  // ---------------------------------------------------------------- what the fight has done to the lawn (core/impacts.js)
  function marks() {
    const I = IMPACTS.field({ seed: 8 }); I.crater({ x: 31.4, z: -5.4, r: 1.9, dir: [-.4, -1] }).crater({ x: 36.7, z: 2.5, r: 1.0, dir: [.5, 1] }).crater({ x: 37.6, z: -9.6, r: 1.5, dir: [1, -.2] }).crater({ x: 25.8, z: -4.4, r: 2.0, dir: [-1, .2] });
    // where the two wrecks slid, and the heaps they stopped against
    I.gouge({ points: [[33.6, -7.4], [36.2, -11.6], [38.6, -16.4]], w: 1.5, depth: .4 }).gouge({ points: [[30.6, -8.6], [25.4, -16], [19.2, -22.6]], w: 1.7, depth: .38 });
    // the vehicles' tracks from the ring road
    I.ruts({ points: [[31.5, 38], [24, 22], [14.4, 9], [12, -6], [15.2, -14.4], [19.4, -17]] }).ruts({ points: [[50, 36], [50.4, 18], [48.4, 6], [53, -5], [54, -14], [51.4, -19.6], [47.8, -18.8]] });
    I.tear({ x: 34.2, z: .2, r: .9, stretch: 1.5, ry: .4 }).tear({ x: 39.8, z: 5.2, r: .55, stretch: 1.8, ry: 1.1 }).tear({ x: 29.2, z: -12, r: .8, stretch: 1.7, ry: 2 }).scorch({ x: 16.6, z: -26, r: 4.2 }).scorch({ x: 39.8, z: -20.2, r: 2.7 }).scorch({ x: 36.7, z: 2.5, r: 1.7, power: .3 }).scorch({ x: 31.4, z: -5.4, r: 2.5, power: .35 });
    I.clods({ x: 34.5, z: -3.5, r: 5, n: 90 }).burst({ at: [31.4, -.2, -5.4], dir: [-.25, 1, -.35], size: 2.7 }); return I;
  }

  // The lamps of all the vehicles as one mesh: they stand too far apart for the batcher to join, and each set would be a draw of its own
  function lamps(S) {
    const by = new Map(); S.scene.updateMatrixWorld(true); for (const g of S.scene.children) if (['humvee', 'sonic', 'armoured'].includes(g.userData.kind)) for (const q of g.children) if (q.isMesh && !q.castShadow) by.set(q.material, [...by.get(q.material) || [], q]);
    for (const [m, L] of by) if (L.length > 1) {
      const parts = L.map(q => { const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); return g.applyMatrix4(q.matrixWorld); }), geo = new T.BufferGeometry();
      for (const [n, a] of Object.entries(parts[0].attributes)) { const all = new Float32Array(parts.reduce((s, g) => s + g.attributes[n].array.length, 0)); let at = 0; for (const g of parts) { all.set(g.attributes[n].array, at); at += g.attributes[n].array.length; } geo.setAttribute(n, new T.BufferAttribute(all, a.itemSize)); }
      const o = new T.Mesh(geo, m); o.name = 'Lamps'; o.receiveShadow = true; S.scene.add(o); for (const q of L) q.removeFromParent();
    }
  }
  function vehicles(S, k) {
    const ground = k.top, HY = k.H(HX, HZ), cannons = CANNONS.map(([x, z], i) => ARMY.sonic(S, { x, z, ry: at(x, z, HX, HZ) + (i ? .35 : -.35), ground, lift: .03, aim: [HX, HY + 1.7, HZ], seed: 2 + 2 * i }));
    ARMY.humvee(S, { x: 16.6, z: -26, ry: 2.3, rz: .05, ground, burnt: .9, crumple: .5, glass: false, off: ['fl'], hits: [{ at: [.3, 1.6, .8], r: 1.4, push: [-.1, -.7, -.2] }], seed: 3 });
    ARMY.humvee(S, { x: 39.8, z: -20.2, y: k.top(39.8, -20.2), ry: .5, rz: 2.99, rx: .05, roll: 1.8, crumple: .25, hits: [{ at: [-1, 1, 0], r: 1.3, push: [.7, 0, 0] }], seed: 5, gun: false }); ARMY.wheel(S, { x: 24.2, y: k.top(24.2, -23.4) + .14, z: -23.4, rx: PI / 2 + .02 });
    ARMY.humvee(S, { x: 53.5, z: 8.5, ry: -1.9, ground, lift: .02, seed: 6 }); ARMY.humvee(S, { x: 20.5, z: 11.5, ry: 1.9, ground, lift: .02, seed: 7 }); ARMY.armoured(S, { x: -37.8, z: -3.6, ry: 1.15, ground, turret: .2 });
    S.anchors.apache = ARMY.apache(S, { x: 44, y: 24, z: -66, ry: -.12, rx: .12, rz: .05 }); lamps(S); return cannons;
  }

  function cast(S, k, cars) {
    const who = S.anchors; for (const s of SLOTS) { const f = who[s.id] = s.make(S, { ...s, o: { y: k.top(s.x, s.z) - .01, ry: s.ry, ...s.o } }); if (s.name !== 'Soldier' && s.name !== 'Student') S.labelObj(s.name, f, s.id === 'hulk' ? 3 : 2.1); }
    who.betty.rig.head.rotation.y = -.15; const h = who.hulk, r = h.rig;
    // the Hulk: feet apart and leaning in, an arm out against either cannon with a steel sheet on it. He holds a sheet as a shield is held: an
    // upright rib stands off its back and the fist is closed round it, knuckles to the plate. arm.grip is the middle of the closed hand in the palm's own frame
    const OFF = .2, shield = CANNONS.map(([x, z], i) => {
      const g = steel(S, { rows: 16, cols: 12, centre: v => [0, lerp(-1.0, .95, v), -.28 * (2 * v - 1) ** 2], across: () => [1, 0, 0], width: v => 1.35 - .3 * v * i, bow: .2, torn: [.16, .2, .05, .12], seed: 3 + i }), b = new LONDON.Solid(); b.tint('#6b4635');
      [[-.52, -.05, -.3, -OFF], [-.32, -OFF, .32, -OFF], [.3, -OFF, .52, -.05]].forEach(([y0, z0, y1, z1]) => b.bar([0, y0, z0], [0, y1, z1], .085, .085)); g.add(b.mesh(K.mat({ vertexColors: true, roughness: .8, metalness: .25 }), { name: 'Rib' }));
      g.rotation.set(.05, at(HX, HZ, x, z), i ? .07 : -.07, 'YXZ'); return { g, arm: r.arms[i], s: i ? 1 : -1, out: i ? [.5, -.06, .06] : [-.5, -.02, -.1] };
    }), M4 = new T.Matrix4(), QT = new T.Quaternion(), X = V(), Y = V(), Z = V(), P = V();
    S.up(() => {
      r.trunk.rotation.x = .16; r.head.rotation.x = -.14; r.head.rotation.y = -.1; h.updateMatrixWorld(true); r.trunk.getWorldQuaternion(QT).invert();
      for (const { g, arm, s, out } of shield) {
        const a = arm.shoulder.position, palm = arm.palm; arm.reach(a.x + out[0], a.y + out[1], a.z + out[2], s * .25, -1, -.2);
        X.set(0, s, 0).applyQuaternion(g.quaternion).applyQuaternion(QT); Y.set(0, 0, -1).applyQuaternion(g.quaternion).applyQuaternion(QT); Z.crossVectors(X, Y); palm.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); palm.position.copy(Y).multiplyScalar(.035);
        arm.hand.updateWorldMatrix(true, true); palm.localToWorld(P.copy(arm.grip)); g.position.copy(Z.set(0, 0, OFF).applyQuaternion(g.quaternion)).add(P);
      }
    });
    // what the cannons send: rings of pressed air, just to be seen against the trees
    const pic = document.createElement('canvas'); pic.width = pic.height = 128; const g2 = pic.getContext('2d'), rg = g2.createRadialGradient(64, 64, 34, 64, 64, 63); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(.72, 'rgba(255,255,255,.55)'); rg.addColorStop(.86, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128); const tx = K.tex(pic, true); S.own(tx);
    const geo = new T.PlaneGeometry(2.3, 2.3), mat = K.mat.basic({ map: tx, color: '#e4ecee', transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide }), RINGS = 12, im = new T.InstancedMesh(geo, mat, 2 * RINGS), M = new T.Matrix4(), Q = new T.Quaternion(), H = V(HX, k.H(HX, HZ) + 1.7, HZ); let n = 0; for (const c of cars) { c.updateMatrixWorld(true); const a = (c.muzzle.isObject3D ? c.muzzle.getWorldPosition(V()) : c.muzzle.clone()), d = H.clone().sub(a); Q.setFromUnitVectors(V(0, 0, 1), d.clone().normalize()); for (let i = 0; i < RINGS; i++) { const t = .04 + i * .07, s = .5 + .55 * t; im.setMatrixAt(n++, M.compose(a.clone().addScaledVector(d, t), Q, V(s, s, 1))); } } im.frustumCulled = false; im.name = 'Sound'; im.userData.keep = true; S.add(im);
  }

  // ---------------------------------------------------------------- the sculpture: weathered steel in long swept plates, half torn down
  let rust = null; const corten = () => { if (rust) return rust; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = K.rng(41); g.fillStyle = '#6d4634'; g.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { const x = R() * N, y = R() * N, r = 4 + 34 * R() * R(), q = g.createRadialGradient(x, y, 0, x, y, r), u = R(), col = u < .45 ? '52,34,28' : u < .75 ? '126,80,54' : '92,58,44'; q.addColorStop(0, `rgba(${col},.2)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; for (const dx of [-N, 0, N]) { g.setTransform(1, 0, 0, 1, dx, 0); g.fillRect(x - r, y - r, 2 * r, 2 * r); } } g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 70; i++) { const x = R() * N, y = R() * N, l = 60 + 260 * R(); const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(40,26,22,.22)'); q.addColorStop(1, 'rgba(48,26,18,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + 4 * R(), l); }
    const t = K.shared(K.tex(c, true)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.5, .5); return rust = K.shared(K.mat({ map: t, vertexColors: true, roughness: .82, metalness: .25, side: T.DoubleSide })); };
  // One bent plate 3 cm thick. centre(v), across(v): its middle line and the way its width runs; bow: hollow across it; torn: [foot, top, left, right], metres
  function steel(S, { rows = 30, cols = 8, centre, across, width, bow = 0, torn = [0, 0, 0, 0], seed = 1, thick = .03 }) {
    const P = [], U = [], C = [], I = [], w = cols + 1, n = w * (rows + 1), rag = (i, s) => { const h = q => CULVER.hash(q * 1.7 + seed, s), u = i / 3.4, f = floor(u), t = u - f, k = t * t * (3 - 2 * t); return (lerp(h(f), h(f + 1), k) - .3) * 1.2 + (h(i + 50) - .5) * .28; }, pts = []; for (let j = 0; j <= rows; j++) { const v0 = j / rows, c = centre(v0), c1 = centre(min(1, v0 + .01)), c0 = centre(max(0, v0 - .01)), t = V(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]).normalize(), a = V(...across(v0)).normalize(), nrm = a.clone().cross(t).normalize(), W = width(v0); for (let i = 0; i <= cols; i++) { const u = i / cols * 2 - 1, e = i === 0 ? torn[2] * rag(j, 3) : i === cols ? -torn[3] * rag(j, 4) : 0, f = j === 0 ? torn[0] * rag(i, 1) : j === rows ? -torn[1] * rag(i, 2) : 0, q = V(...c).addScaledVector(a, u * W / 2 + e).addScaledVector(t, f).addScaledVector(nrm, -bow * u * u); if (torn[1] && j > rows - 3) q.addScaledVector(nrm, torn[1] * .5 * rag(i, 7) * (j - rows + 3) / 3); pts.push([q, nrm, u * W / 2, v0 * 6]); } }
    for (const s of [1, -1]) for (const [q, m, u, v] of pts) { P.push(q.x + m.x * s * thick / 2, q.y + m.y * s * thick / 2, q.z + m.z * s * thick / 2); U.push(u, v); const d = .9 + .2 * CULVER.hash(u, v + seed); C.push(d, d, d); }
    for (let j = 1; j <= rows; j++) for (let i = 1; i <= cols; i++) { const a = j * w + i; I.push(a - w - 1, a - w, a - 1, a - w, a, a - 1, n + a - w - 1, n + a - 1, n + a - w, n + a - w, n + a - 1, n + a); }
    const rim = []; for (let i = 0; i < cols; i++) rim.push([i, i + 1], [rows * w + i + 1, rows * w + i]); for (let j = 0; j < rows; j++) rim.push([(j + 1) * w, j * w], [j * w + cols, (j + 1) * w + cols]); for (const [a, b] of rim) I.push(a, n + a, b, b, n + a, n + b);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, corten()); m.castShadow = m.receiveShadow = true; m.name = 'Weathered steel'; if (S) S.add(m); return m;
  }
  function sculpture(S, k) {
    const X = 33.2, Z = -17.2, y = k.top(X, Z), g = new T.Group(), arc = (r, a0, a1, h, turn) => v => { const a = lerp(a0, a1, v); return [cos(turn) * (r * cos(a) - r), h + r * sin(a), sin(turn) * (r * cos(a) - r)]; }, side = turn => () => [-sin(turn), 0, cos(turn)], put = (o, p, rot = [0, 0, 0]) => { const m = steel(null, o); m.position.set(...p); m.rotation.set(...rot); g.add(m); };
    // two wings still stand and sweep over, the third ends in a tear a man's height up, and a piece of it lies on the grass
    put({ centre: arc(4.6, -.1, 1.45, 0, .5), across: side(.5), width: v => 1.9 - 1.1 * v, bow: .1, seed: 1 }, [1.2, 0, .2]); put({ centre: arc(3.7, -.1, 1.2, 0, 2.7), across: side(2.7), width: v => 1.6 - .9 * v, bow: .1, torn: [0, .3, 0, 0], seed: 2 }, [-1.0, 0, .5]); put({ centre: arc(5, -.08, .42, 0, 4.4), across: side(4.4), width: v => 1.8 - .1 * v, bow: .1, torn: [0, .55, .05, .1], seed: 5 }, [.1, 0, -1.0]);
    put({ rows: 18, centre: v => [0, .06 + .5 * v * v, lerp(-1.6, 1.6, v)], across: () => [1, 0, 0], width: v => 1.5 - .5 * v, bow: .12, torn: [.4, .15, .1, .1], seed: 9 }, [-3.4, 0, 2.6], [.02, .9, .05]); const b = new LONDON.Solid(); b.tint('#a29d91'); b.box(-2.4, -.5, -1.9, 2.4, .22, 1.9); b.tint('#b1aca0'); b.box(-2.55, -.5, -2.05, 2.55, .08, 2.05); const q = b.mesh(K.mat({ vertexColors: true, roughness: .95 }), { name: 'Plinth' }); q.receiveShadow = true; g.add(q); g.position.set(X, y, Z); g.rotation.y = .3; S.add(g); S.anchors.sculpture = g;
  }

  // ---------------------------------------------------------------- fire, smoke and broken glass
  function damage(S, k, wind, cars) {
    // smoke, flames and dust are one draw (K.fx.billows, core/fx.js), lit by the scene's own sun and sky
    const lo = LOOK.state.tier !== 'full', few = lo ? .5 : 1, B = K.fx.billows.maker(K.rng(6), few), fire = [16.6, k.top(16.6, -26) + .9, -25.8], c = k.cloister, lean = h => [wind[0] * h * .62, h, wind[1] * h * .62];
    B.plume([fire[0], fire[1] + .9, fire[2]], lean(30), 1.5, 9.5, 120, { tone: .035, pale: .17, hot: .025, a: .8, curl: .36 });
    const tongues = K.fx.billows.emitters(few, 31).flame([fire[0], fire[1] - .2, fire[2]], .95, .55, 1.5, 30, .62); for (let i = 0; i < tongues.n; i++) { const o = { p: [0, 0, 0] }; tongues.at(o, i, 3); o.a *= .7; o.heat *= .8; B.puffs.push(o); }
    B.plume([39.6, k.top(39.8, -20.2) + .9, -20.4], lean(8), .5, 3, 26, { tone: .2, pale: .42, hot: 0, a: .42 });
    for (const [u, z] of [[-1, 1], [3, .8]]) { const p = c.at(u, 0, -.6); B.plume([p[0], c.roof + 1, p[2]], lean(15 * z), 2.2 * z, 8 * z, 44, { tone: .55, pale: .74, hot: 0, a: .42, curl: .3 }); }
    K.fx.billows(S, B.puffs, { few, reach: 26, relief: .4, flame: .7, name: 'Fire and smoke' }); const l = K.lamp('fire', '#ff8a3c', 5, 14, 1.3); l.position.set(fire[0], fire[1] + 1, fire[2]); S.add(l);
    const R = K.rng(12), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.3, .5, 0, -.2, .1, 0, .5], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const list = []; for (let i = 0; i < 420; i++) { const p = c.at((R() + R() - 1) * 6.4, 0, -2.6 - 7 * R() * R()), s = .06 + .24 * R() * R(); list.push([p[0], k.top(p[0], p[2]) + .02 + s * .12, p[2], s, s, s * (.6 + R()), R() * 6.3, '#d8ebe6', (R() - .5) * .5, (R() - .5) * .5]); }
    CULVER.many(S, g, K.mat({ color: '#cfe4df', roughness: .06, metalness: .55, side: T.DoubleSide }), list, 'Broken glass', { cast: false }); const b = new LONDON.Solid(); b.tint('#34403c'); for (let i = 0; i < 9; i++) { const p = c.at((R() - .5) * 8, 0, -3 - 3.5 * R()), a = R() * 6.3, l = .5 + R(), y0 = k.top(p[0], p[2]); b.bar([p[0], y0 + .05, p[2]], [p[0] + cos(a) * l, y0 + .1 + .35 * R(), p[2] + sin(a) * l], .07, .08); } const m = b.mesh(K.mat({ vertexColors: true, roughness: .55, metalness: .4 }), { name: 'Bent iron' }); if (m) S.add(m);
    const w = c.at(0, 0, 0); S.label('Knox College', w[0], c.roof + 5, w[2]); S.label('University College', 8, k.H(8, -119) + 38, -119); CANNONS.forEach(([x, z]) => S.label('Sonic cannon', x, k.H(x, z) + 3.8, z)); S.label('Convocation Hall', 12, k.H(12, 79) + 26, 79);
  }
  SC.culver = { at: [43.6615, -79.3956], r: 900, sky: 0, build, bare: true, away: true, building: 'Building King’s College Circle', still: 3, slots: SLOTS };
  SC.culver.points = () => []; SC.culver.spots = POINTS;
})();
