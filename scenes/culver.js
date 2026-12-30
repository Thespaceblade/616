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
// Judged: where on the lawn each of them stood, which of Knox's two courts the walkway faced, the sculpture's exact shape and place, and
// that everything is seen at one moment: in the film the walkway breaks before the cannons arrive and the helicopter comes last.
// Light: the crew worked here in the summer and autumn of 2007, and the daylight in the film is low, warm and hazy with broken cloud. So:
// the middle of September, twenty to four, broken cloud, the sun in the south-west. Every number of it is in LIGHT below and in core/look.js.
//   dev/culver.html#<id> has every camera of POINTS below
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, atan2, hypot, min, max, floor, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
  const SUN = [-.72, .52, .5], LIGHT = { day: { tod: 'afternoon', weather: 'broken', look: 'day', lit: 0, exp: 1, sky: { top: '#5d8abb', mid: '#d3d9da', bot: '#a7aba6', sun: SUN, sunCol: '#fff0cf', fog: '#c9ccc6', near: 160, far: 3600 }, li: { sky: '#d5e0ea', ground: '#5a5a42', hemi: .95, sunCol: '#ffe2b4', sun: 3.3, dir: SUN } } };
  const cam = (p, t, fov) => ({ p, t, fov });
  const CAMS = { main: cam([38, 1.25, 8], [35.2, 1.75, -3.5], 46), tall: cam([38.9, 1.5, 12.4], [35.9, 1.95, -3], 56) };
  // The other places to stand, in the order of their buttons (core/viewpoints.js)
  const POINTS = [
    { id: '', name: 'The stand-off' }, { id: 'hulk', name: 'The Hulk', ...cam([36.4, 1.1, 3.2], [34.6, 1.55, -1.4], 42) }, { id: 'cannon', name: 'Sonic cannon', ...cam([45.2, 2.6, -10.4], [38, 1.2, -2.4], 50) },
    { id: 'ross', name: 'Ross and Betty', ...cam([-24.9, 1.9, 1.7], [-31.4, 1.5, -3.6], 46) }, { id: 'quad', name: 'Knox College', ...cam([-91.2, 2.5, -15], [-90.6, 4.5, 6], 58) },
    { id: 'wreck', name: 'Turned over', ...cam([43.6, 1.5, -13.6], [39.6, .55, -20.4], 46) }, { id: 'air', name: 'From above', ...cam([64, 24, 32], [27, 1, -16], 46) },
  ];
  // Who stands where. To put a better model in, change its maker in core/cast2008.js, or `make` here: (S, slot) -> an object with its feet on y = 0
  // ry turns the figure from facing +z. All are filled, by the site's own figures in this film's clothes; core/cast2008.js lists what is not as in the film
  const at = (x, z, tx, tz) => atan2(tx - x, tz - z), HX = 34.5, HZ = -1.4;
  const SLOTS = [
    { id: 'hulk', name: 'The Hulk', x: HX, z: HZ, ry: .3, make: (S, s) => CAST08.hulk(S, s.x, s.z, { ...s.o }), o: { pose: 'fight' } },
    { id: 'blonsky', name: 'Emil Blonsky', x: 38.55, z: 3.9, ry: at(38.55, 3.9, HX, HZ), make: (S, s) => CAST08.blonsky(S, s.x, s.z, { ...s.o }), o: { pose: 'stand', stance: 'low' } },
    { id: 'ross', name: 'General Ross', x: -30.4, z: -3.2, ry: 1.25, make: (S, s) => CAST08.ross(S, s.x, s.z, { ...s.o }), o: {} },
    { id: 'betty', name: 'Betty Ross', x: -29.1, z: -2.4, ry: 1.55, make: (S, s) => CAST08.betty(S, s.x, s.z, { ...s.o }), o: { pose: 'watch' } },
    ...[[35.0, 5.4, 'crouch', 'aim'], [32.7, 3.4, 'stand', 'aim'], [40.9, .7, 'stand', 'aim'], [29.6, -1.6, 'crouch', 'aim'], [39.9, -2.6, 'crouch', 'aim', 'launcher'], [30.6, 1.8, 'run', 'ready'], [44.6, -1.6, 'stand', 'ready'], [25.6, -9.4, 'crouch', 'aim'], [45.8, 3.4, 'run', 'ready']].map(([x, z, pose, stance, gun], i) => ({ id: 'soldier' + (i + 1), name: 'Soldier', x, z, ry: at(x, z, HX, HZ), make: (S, s) => CAST08.soldier(S, s.x, s.z, { ...s.o }), o: { look: i, pose, stance, gun } })),
    ...[[-33.6, .6, 1.4, 'ready'], [-35.6, -10.4, 1.7, 'low'], [-94.6, -5.8, .4, 'aim'], [-87.2, -7.4, -.35, 'ready'], [-97.8, -9.2, .6, 'low']].map(([x, z, ry, stance], i) => ({ id: 'guard' + (i + 1), name: 'Soldier', x, z, ry, make: (S, s) => CAST08.soldier(S, s.x, s.z, { ...s.o }), o: { look: i + 11, stance } })),
    { id: 'student1', name: 'Student', x: -29.2, z: 6.5, ry: 1.75, make: (S, s) => CAST08.student(S, s.x, s.z, { ...s.o }), o: { look: 0, pose: 'watch' } }, { id: 'student2', name: 'Student', x: -29.6, z: 5.3, ry: 1.7, make: (S, s) => CAST08.student(S, s.x, s.z, { ...s.o }), o: { look: 1 } },
  ];

  async function build(S) {
    S.year = 2008; S.anchors = S.anchors || {}; const p = LOOK.pick(S, 'day', LIGHT); K.sky(S, p.sky); K.lights(S, { ...p.li, size: 110, at: [30, 0, -10] }); S.exposure = p.exp; S.near = .12; S.far = 9000;
    const step = async f => { const r = await f(); if (K.slice) await K.slice(); return r; }, tall = innerWidth < innerHeight * .8, m = /^@(.+)/.exec(CULVER.spot || ''), q = m && m[1].split(',').map(Number), spot = CULVER.spot && POINTS.find(p => p.id === CULVER.spot && p.p), c = q ? cam(q.slice(0, 3), q.slice(3, 6), q[6] || 45) : spot || (tall ? CAMS.tall : CAMS.main);
    const I = marks(), k = await CULVER.site(S, { eyes: [[38, 8, 17], [-28, 0, 9], [-91, -14, 9], [42, -14, 9]], marks: I }), wind = [-.55, -.3], clear = [[34, -4, 13], [20, -26, 9], [41, -19, 9]];
    await step(() => CULVER.ground(k)); await step(() => CULVER.halls(k, { walkway: { burst: [5, 9] } })); await step(() => CULVER.others(k)); await step(() => CULVER.city(k)); await step(() => CULVER.things(k, { clear })); await step(() => CULVER.plants(k, { eye: [38, 8], clear, feet: [[37.4, 5, 9], [37.4, 3, 15], [36, 0, 22], [-28, 0, 8], [42, -15, 8]] }));
    await step(() => k.finish()); await step(() => I.finish(S, { ground: k.top, wind, own: t => S.own(t) }));
    const cars = await step(() => vehicles(S, k)); await step(() => cast(S, k, cars)); await step(() => sculpture(S, k)); await step(() => damage(S, k, wind, cars));
    // The sky's clouds are painted once a view has been drawn, which is after a still has stopped its clock. Ask for them while it still runs
    // (the sky of the graphics branch does this itself: it has settle()).
    S.up(() => { const k = S._sky; if (!k || k.settle || !window.NYC) return; const f = S.scene.children.find(m => m.renderOrder === -1e9); if (f) f.onBeforeRender(NYC.renderer, S.scene, { position: { y: 1.5 } }); });
    S.cam = c; S.camPlanned = true; S.still = 3; S.swing = .2; S.solid = k.solid; S.camFloor = .4; S.maxPolar = 1.66; S.orbit = { az: [-.9, .9], dist: [.5, 2.4], polar: [.9, 1.62] }; LONDON.keepShadow(S); LONDON.sunReach(S, 95); if (window.STK) STK.hold(S); SC._h.batchScene(S);      // figures and vehicles are drawn together, one draw a material
  }

  // ---------------------------------------------------------------- what the fight has done to the lawn (core/impacts.js)
  function marks() {
    const I = IMPACTS.field({ seed: 8 }); I.crater({ x: 31.4, z: -5.4, r: 1.9, dir: [-.4, -1] }).crater({ x: 36.7, z: 2.5, r: 1.0, dir: [.5, 1] }).crater({ x: 37.6, z: -9.6, r: 1.5, dir: [1, -.2] }).crater({ x: 21.6, z: -14.5, r: 2.2, dir: [-1, .2] });
    // where the two wrecks slid, and the heaps they stopped against
    I.gouge({ points: [[33.6, -7.4], [36.2, -11.6], [38.6, -16.4]], w: 1.5, depth: .4 }).gouge({ points: [[30.6, -8.6], [25.4, -16], [19.2, -22.6]], w: 1.7, depth: .38 });
    // the vehicles' tracks from the ring road
    I.ruts({ points: [[31.5, 38], [28.6, 20], [24.4, 6], [26.9, -5.4]] }).ruts({ points: [[50, 36], [51.2, 18], [47.6, 5], [42.6, -4.4]] });
    I.tear({ x: 34.2, z: .2, r: .9, stretch: 1.5, ry: .4 }).tear({ x: 39.8, z: 5.2, r: .55, stretch: 1.8, ry: 1.1 }).tear({ x: 29.2, z: -12, r: .8, stretch: 1.7, ry: 2 }).scorch({ x: 16.6, z: -26, r: 4.2 }).scorch({ x: 39.8, z: -20.2, r: 2.7 }).scorch({ x: 36.7, z: 2.5, r: 1.7, power: .3 }).scorch({ x: 31.4, z: -5.4, r: 2.5, power: .35 });
    I.clods({ x: 34.5, z: -3.5, r: 5, n: 90 }).burst({ at: [31.4, -.2, -5.4], dir: [-.25, 1, -.35], size: 2.7 }); return I;
  }

  function vehicles(S, k) {
    const ground = k.top, HY = k.H(HX, HZ), a = ARMY.sonic(S, { x: 27.3, z: -5.8, ry: at(27.3, -5.8, HX, HZ) - .35, ground, lift: .03, aim: [HX, HY + 1.7, HZ], seed: 2 }), b = ARMY.sonic(S, { x: 42.5, z: -4.9, ry: at(42.5, -4.9, HX, HZ) + .35, ground, lift: .03, aim: [HX, HY + 1.7, HZ], seed: 4 });
    ARMY.humvee(S, { x: 16.6, z: -26, ry: 2.3, rz: .05, ground, burnt: .9, crumple: .5, glass: false, off: ['fl'], hits: [{ at: [.3, 1.6, .8], r: 1.4, push: [-.1, -.7, -.2] }], seed: 3 });
    ARMY.humvee(S, { x: 39.8, z: -20.2, y: k.top(39.8, -20.2), ry: .5, rz: 2.99, rx: .05, roll: 1.8, crumple: .25, hits: [{ at: [-1, 1, 0], r: 1.3, push: [.7, 0, 0] }], seed: 5, gun: false }); ARMY.wheel(S, { x: 20.2, y: k.top(20.2, -22.8) + .17, z: -22.8, rx: PI / 2 });
    ARMY.humvee(S, { x: 53.5, z: 8.5, ry: -1.9, ground, lift: .02, seed: 6 }); ARMY.humvee(S, { x: 20.5, z: 11.5, ry: 1.9, ground, lift: .02, seed: 7 }); ARMY.armoured(S, { x: -37.8, z: -3.6, ry: 1.15, ground, turret: .2 });
    S.anchors.apache = ARMY.apache(S, { x: 44, y: 24, z: -66, ry: -.12, rx: .12, rz: .05 }); return [a, b];
  }

  function cast(S, k, cars) {
    const who = S.anchors; for (const s of SLOTS) { const f = who[s.id] = s.make(S, { ...s, o: { y: k.top(s.x, s.z) - .01, ry: s.ry, ...s.o } }); if (s.name !== 'Soldier' && s.name !== 'Student') S.labelObj(s.name, f, s.id === 'hulk' ? 3 : 2.1); }
    who.betty.rig.head.rotation.y = -.15; const h = who.hulk, r = h.rig;
    // the Hulk: feet apart and leaning in, a steel sheet up in each fist against a cannon each
    S.up(() => { r.trunk.rotation.x = .16; r.arms[0].reach(-.52, .5, .3, -1, -.6, -.5); r.arms[1].reach(.55, .42, .26, 1, -.6, -.5); r.head.rotation.x = -.14; r.head.rotation.y = -.1; });
    const shield = [-1, 1].map((s, i) => { const [x, z] = i ? [42.5, -4.9] : [27.3, -5.8], g = steel(S, { rows: 16, cols: 12, centre: v => [0, lerp(-1.0, .95, v), -.28 * (2 * v - 1) ** 2], across: () => [1, 0, 0], width: v => 1.35 - .3 * v * i, bow: .2, torn: [.16, .2, .05, .12], seed: 3 + i }); return { g, s, y: at(HX, HZ, x, z) }; }), P = V();
    S.up(() => { h.updateMatrixWorld(true); shield.forEach((q, i) => { h.slots[i ? 'left' : 'right'].getWorldPosition(P); q.g.position.set(P.x + sin(q.y) * .2, P.y + .1, P.z + cos(q.y) * .2); q.g.rotation.set(.08, q.y, q.s * -.1); }); });
    // what the cannons send: rings of pressed air, just to be seen against the trees
    const pic = document.createElement('canvas'); pic.width = pic.height = 128; const g2 = pic.getContext('2d'), rg = g2.createRadialGradient(64, 64, 34, 64, 64, 63); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(.72, 'rgba(255,255,255,.55)'); rg.addColorStop(.86, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128); const tx = K.tex(pic, true); S.own(tx);
    const geo = new T.PlaneGeometry(2.3, 2.3), mat = new T.MeshBasicMaterial({ map: tx, color: '#e4ecee', transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide }), im = new T.InstancedMesh(geo, mat, 14), M = new T.Matrix4(), Q = new T.Quaternion(), H = V(HX, k.H(HX, HZ) + 1.7, HZ); let n = 0; for (const c of cars) { c.updateMatrixWorld(true); const a = (c.muzzle.isObject3D ? c.muzzle.getWorldPosition(V()) : c.muzzle.clone()), d = H.clone().sub(a); Q.setFromUnitVectors(V(0, 0, 1), d.clone().normalize()); for (let i = 0; i < 7; i++) { const t = .08 + i * .105, s = .5 + .55 * t; im.setMatrixAt(n++, M.compose(a.clone().addScaledVector(d, t), Q, V(s, s, 1))); } } im.frustumCulled = false; im.name = 'Sound'; im.userData.keep = true; S.add(im);
  }

  // ---------------------------------------------------------------- the sculpture: weathered steel in long swept plates, half torn down
  let rust = null; const corten = () => { if (rust) return rust; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = K.rng(41); g.fillStyle = '#6d4634'; g.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) { const x = R() * N, y = R() * N, r = 4 + 34 * R() * R(), q = g.createRadialGradient(x, y, 0, x, y, r), u = R(), col = u < .45 ? '52,34,28' : u < .75 ? '126,80,54' : '92,58,44'; q.addColorStop(0, `rgba(${col},.2)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; for (const dx of [-N, 0, N]) { g.setTransform(1, 0, 0, 1, dx, 0); g.fillRect(x - r, y - r, 2 * r, 2 * r); } } g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 70; i++) { const x = R() * N, y = R() * N, l = 60 + 260 * R(); const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(40,26,22,.22)'); q.addColorStop(1, 'rgba(48,26,18,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + 4 * R(), l); }
    const t = K.shared(K.tex(c, true)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.5, .5); return rust = K.shared(new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .82, metalness: .25, side: T.DoubleSide })); };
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
    put({ rows: 18, centre: v => [0, .06 + .5 * v * v, lerp(-1.6, 1.6, v)], across: () => [1, 0, 0], width: v => 1.5 - .5 * v, bow: .12, torn: [.4, .15, .1, .1], seed: 9 }, [-3.4, 0, 2.6], [.02, .9, .05]); const b = new LONDON.Solid(); b.tint('#a29d91'); b.box(-2.4, -.5, -1.9, 2.4, .22, 1.9); b.tint('#b1aca0'); b.box(-2.55, -.5, -2.05, 2.55, .08, 2.05); const q = b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), { name: 'Plinth' }); q.receiveShadow = true; g.add(q); g.position.set(X, y, Z); g.rotation.y = .3; S.add(g); S.anchors.sculpture = g;
  }

  // ---------------------------------------------------------------- fire, smoke and broken glass
  function damage(S, k, wind, cars) {
    const E = RUIN.effects(S, { seed: 6, wind, ground: k.top, amount: 1, light: { moon: SUN, key: '#fff0d6', keyK: 1.5, sky: '#c3cdd4', skyK: .95, low: '#8a8272', fire: '#ff9a50', fireK: .9 } }), y = k.top(16.6, -26); E.fire({ at: [16.6, y + .9, -25.7], size: 1.3, height: 2.6, spread: 1.6, n: 12, power: 1, light: 9 }); E.smoke({ at: [16.4, y + 1.7, -26], size: 1.5, top: 9, rise: 30, life: 15, n: 34, dark: .025, pale: .2, thick: .8, hot: .2 }); E.smoke({ at: [39.6, k.top(39.8, -20.2) + .7, -20.4], size: .7, top: 3.4, rise: 9, life: 9, n: 16, dark: .12, pale: .4, thick: .4 });
    const c = k.cloister; for (const [u, s] of [[-1, 1], [3, .8]]) { const p = c.at(u, 0, -.6); E.smoke({ at: [p[0], c.roof + 1.4, p[2]], size: 1.5 * s, top: 6.5 * s, rise: 14, life: 11, n: 20, dark: .62, pale: .8, thick: .5 }); } E.embers({ at: [16.6, y + 1.6, -26], spread: 1.4, rise: 6, n: 26 }); E.finish();
    const R = K.rng(12), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.3, .5, 0, -.2, .1, 0, .5], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const list = []; for (let i = 0; i < 420; i++) { const p = c.at((R() + R() - 1) * 6.4, 0, -2.6 - 7 * R() * R()), s = .06 + .24 * R() * R(); list.push([p[0], k.top(p[0], p[2]) + .02 + s * .12, p[2], s, s, s * (.6 + R()), R() * 6.3, '#d8ebe6', (R() - .5) * .5, (R() - .5) * .5]); }
    CULVER.many(S, g, new T.MeshStandardMaterial({ color: '#cfe4df', roughness: .06, metalness: .55, side: T.DoubleSide }), list, 'Broken glass', { cast: false }); const b = new LONDON.Solid(); b.tint('#34403c'); for (let i = 0; i < 9; i++) { const p = c.at((R() - .5) * 8, 0, -3 - 3.5 * R()), a = R() * 6.3, l = .5 + R(), y0 = k.top(p[0], p[2]); b.bar([p[0], y0 + .05, p[2]], [p[0] + cos(a) * l, y0 + .1 + .35 * R(), p[2] + sin(a) * l], .07, .08); } const m = b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .4 }), { name: 'Bent iron' }); if (m) S.add(m);
    const w = c.at(0, 0, 0); S.label('Knox College', w[0], c.roof + 5, w[2]); S.label('University College', 8, k.H(8, -119) + 38, -119); S.label('Sonic cannon', 42.5, k.H(42.5, -4.9) + 3.4, -4.9); S.label('Convocation Hall', 12, k.H(12, 79) + 26, 79);
  }
  SC.culver = { at: [43.6615, -79.3956], r: 900, sky: 0, build, bare: true, away: true, building: 'Building King’s College Circle', still: 3, slots: SLOTS };
  SC.culver.points = () => POINTS;
})();
