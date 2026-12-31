// 616 | Ant-Man (2015): Scott Lang and the Falcon fight over the field at the Avengers Compound.
//
// THE MOMENT. Hank Pym sends Scott to an old storage house of Howard Stark's for a part he needs, the Signal Decoy. The place has become the new Avengers
// Facility. Sam Wilson's goggles find him on the roof; Scott grows, introduces himself, and they fight outside, Scott small, then full size, then small again.
// Here he has just sprung out of the grass and is growing in mid-air in front of Falcon, who hangs in the air with his wings spread and is taken by
// surprise: for this instant Scott has the upper hand. Below him stand the outlines of his smaller selves.
//
// SOURCES. The course of the fight, the decoy, August 2015: marvelcinematicuniverse.fandom.com, Duel_at_the_Avengers_Compound and Avengers_Compound (read
// 30 December 2026), with its stills: a field of long, dry grass, the concrete stores on the left, the white hall with its A on the right, low warm daylight, Falcon with new
// wings, a visor and a pack with small red lights. That his outlines stay behind when he changes size, and that Falcon's suit was new: fxguide.com/fxfeatured/ant-man-marvels-heist-film.
// THE PLACE is made up; where it was filmed and where its pin stands: districts/compound.js.
// JUDGED: the exact place in the field, the instant (put together from the stills; no single shot shows it), both poses, day and hour, the people at work.
// STILL WRONG: Falcon carries no pistols in his hands (none are made yet: core/cast-antman.js). No face is a likeness.
//
// The place is COMPOUND, the figures are ANTMAN and ANTS; this file only puts them together. SLOTS: Falcon, Ant-Man, Ant-thony (the winged ant he calls to himself).
//   dev/antman-compound.html#<id> has every camera of POINTS below
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, atan2, hypot, min, max, sqrt, pow, floor, exp } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
  const cam = (p, t, fov) => ({ p, t, fov }), nowhere = { add() {}, up() {}, label() {} };
  // Where the main camera stands, the way it looks, and what lies to its right: everything in the fight is set out from these
  const EYE = [-8, -20], F = [.819, .574], R = [-.574, .819], at = (f, r, y = 0) => [EYE[0] + F[0] * f + R[0] * r, y, EYE[1] + F[1] * f + R[1] * r];
  const [FX, , FZ] = at(6.5, .95), [SX, , SZ] = at(5.4, -1.0), HIGH = [118, 92, 318];
  const POINTS = [{ id: '', name: 'The fight' }, { id: 'wide', name: 'The compound', p: HIGH, t: [28, 0, 18], fov: 46, tall: { p: [96, 104, 372], t: [40, 0, 50], fov: 56 } },
    { id: 'grass', name: 'From the grass' }];
  // The third view stands where he sprang from, 15 mm tall: the outlines climb out of the grass over it. Hidden from both others. Heights are set in build
  const NEST = at(4.35, -2.3), nest = at(4.0, -2.62);

  async function build(S) {
    const D = SC.antmanCompound; S.year = 2015; S.anchors = S.anchors || {}; LOOK.start(S, 'antmanCompound', { size: 160, at: [40, 0, 30] }); S.near = .06; S.far = 12000;
    const step = async f => { const r = await f(); if (K.slice) await K.slice(); return r; }, tall = innerWidth < innerHeight * .8, lo = LOOK.state.tier !== 'full';
    const k = await COMPOUND.site(S, { film: 'antman', eyes: [EYE, [32, 8]], high: [HIGH] }); await COMPOUND.all(k);
    const g0 = k.H(...EYE), gn = k.H(nest[0], nest[2]), gs = k.H(SX, SZ), gf = k.H(FX, FZ), y = v => g0 + v;
    const CAMS = { main: cam([EYE[0], y(.5), EYE[1]], at(6, .12, y(1.72)), 50), tall: cam(at(-1.6, 0, y(.5)), at(6, -.05, y(1.75)), 60) };
    Object.assign(POINTS[2], { p: [nest[0], gn + .03, nest[2]], t: at(4.32, -2.31, gn + .19), fov: 62, scale: { size: .015, aperture: 22, floor: .008, room: 60 } });
    if (window.SCALE) SCALE.use(S, { size: 1.7, floor: .25, near: .05, aperture: 0, room: 160 });
    const m = /^@(.+)/.exec(D.spot || ''), q = m && m[1].split(',').map(Number), spot = D.spot && POINTS.find(p => p.id === D.spot && p.p), c = q ? { ...cam(q.slice(0, 3), q.slice(3, 6), q[6] || 45) } : spot ? (tall && spot.tall) || spot : tall ? CAMS.tall : CAMS.main;
    // the wash of his jets presses the grass flat under him
    const flat = (x, z) => { const d = hypot(x - FX, z - FZ); return .85 * exp(-d * d / 1.7); };
    COMPOUND.turf?.spot(NEST[0], NEST[2]); await step(() => COMPOUND.grass(k, { eye: EYE, look: at(6, 0).filter((_, i) => i !== 1), flat, clear: COMPOUND.turf ? COMPOUND.turf.bare : undefined }));
    if (window.SCALE && COMPOUND.turf) SCALE.detail(S, [NEST[0], gn, NEST[2]], { near: 1.2, size: .3, build: () => S.add(COMPOUND.turf(k, { x: NEST[0], z: NEST[2] })) });
    await step(() => fight(S, k, { gs, gf, lo })); await step(() => straw(S, k, gf, lo)); await step(() => staff(S, k, lo));
    // the long grass is for the eye that stands in it: from the air it would be a pale patch on the field
    const grass = S.scene.children.filter(o => /^(Field grass|Seed heads)/.test(o.name)), prev = S.cull; S.cull = cm => { if (prev) prev(cm); const on = cm.position.y < 30; for (const g of grass) g.visible = on; };
    S.label('Falcon', FX, gf + 4.3, FZ); S.label('Ant-Man', SX, gs + 3.4, SZ); S.label('Howard Stark’s stores', 87, 17, 26); S.label('Avengers Compound', ...k.xz(20, 0).flatMap((v, i) => i ? [15, v] : [v]));
    S.cam = { p: c.p, t: c.t, fov: c.fov }; if (c.scale) SCALE.use(S, c.scale); S.camPlanned = true; if (!window.SCALE) S.camFloor = .25; S.still = 3; S.swing = .12; S.solid = k.solid; S.maxPolar = 1.75; S.orbit = { az: [-.8, .8], dist: [.5, 2.2], polar: [.7, 1.72] }; LONDON.keepShadow(S); LONDON.sunReach(S, 26); if (window.STK) STK.hold(S); SC._h.batchScene(S);
  }

  // ---------------------------------------------------------------- the two of them
  function poses() {
    if (FLIGHT.POSES.ambushed) return;
    // Falcon: thrown back in the air, legs swinging forward, one arm coming up before him; Scott: a leap with one knee drawn up and the fist going in
    FLIGHT.add('ambushed', { lean: -.3, twist: -.22, nod: .3, hip: [[-.62, .12], [-.2, .1]], knee: [1.0, .42], foot: [.5, .62], hand: [[.4, .34, .3], [.46, .3, .34]], pole: [[1, -.5, -.3], [1, -.6, -.4]], palm: [[.1, .1, 1], [.1, -.2, 1]], boot: .7, jet: .3 });
    FLIGHT.add('leap', { lean: .3, twist: .42, nod: -.42, hip: [[.36, .06], [-1.28, .08]], knee: [.62, 1.62], foot: [.8, .5], hand: [[.12, .6, .56], [.34, .16, -.2]], pole: [[1, -.4, 0], [1, -.1, -1]], palm: [[0, -1, 0], [-1, 0, 0]], boot: 0, jet: 0 });
  }
  function put(f, x, y, z, yaw, pose, roll = 0) { const p = FLIGHT.mix({ [pose]: 1 }); f.position.set(x, y, z); f.rotation.order = 'YXZ'; f.rotation.set(p.lean[0], yaw, roll); FLIGHT.wear(f, p); f.updateMatrixWorld(true); return f; }
  function fight(S, k, { gs, gf, lo }) {
    poses(); const toward = atan2(SX - FX, SZ - FZ), slots = SC.antmanCompound.slots = {};
    const falcon = slots.falcon = ANTMAN.falcon(nowhere, 0, 0, { pose: 'stand', hands: 'open' }); put(falcon, FX, gf + 1.7, FZ, toward + .42, 'ambushed', -.1); S.add(falcon);
    falcon.rig.wings?.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.y += s * .1; w.rotation.z += s * .16; });
    const scott = slots.antman = ANTMAN.antman(nowhere, 0, 0, { pose: 'stand', hands: 'fist', size: 1.79 }); put(scott, SX, gs + 1.02, SZ, atan2(FX - SX, FZ - SZ) + .34, 'leap', .06); S.add(scott);
    // the smaller ones he was on the way up, from the grass to where he is: outlines only, as the film leaves them hanging
    const ghost = ANTMAN.antman(nowhere, 0, 0, { pose: 'stand', hands: 'fist', lod: 2 }); put(ghost, 0, 0, 0, 0, 'leap'); if (CH.settle) CH.settle(ghost, 2); const G = ARMADA.far(ghost, 'leap', lo ? .03 : .014).geometry, U = [.3, .45, .58, .69, .79, .88, .95], from = at(4.5, -2.35, gs + .03), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ');
    const mat = K.mat.shader({ transparent: true, depthWrite: false, side: T.FrontSide, uniforms: { rim: { value: new T.Color('#f3d9cf') }, red: { value: new T.Color('#b3262a') } },
      vertexShader: 'attribute vec3 color; attribute float fade; varying vec3 n, e, c; varying float a; void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); n = normalMatrix * mat3(instanceMatrix) * normal; e = -p.xyz; c = color; a = fade; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 rim, red; varying vec3 n, e, c; varying float a; void main(){ float f = 1. - abs(dot(normalize(n), normalize(e))); float o = smoothstep(.35, .95, f); vec3 q = mix(c * 1.6 + red * .1, rim, o * .8); gl_FragColor = vec4(q, a * (.13 + .72 * o));\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    const im = new T.InstancedMesh(G, mat, U.length), fade = new Float32Array(U.length); U.forEach((u, i) => { const s = .0084 * pow(119, u), v = pow(u, 1.35), x = lerp(from[0], SX, v), z = lerp(from[2], SZ, v), y = lerp(from[1], gs + 1.02, 1 - pow(1 - v, 1.5)); im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromEuler(E.set(.3 - .5 * (1 - u), atan2(FX - SX, FZ - SZ) + .34 - 1.5 * (1 - u), .06)), V(1, 1, 1).multiplyScalar(s))); fade[i] = .35 + .6 * u; });
    im.geometry = G.clone(); im.geometry.setAttribute('fade', new T.InstancedBufferAttribute(fade, 1)); im.name = 'Smaller selves'; im.frustumCulled = false; im.renderOrder = 6; im.userData.keep = im.userData.noContact = true; S.add(im);
    // the pack's two jets
    const fire = FLIGHT.flames(S, { max: 4, edge: '#ff7a3a', power: lo ? .7 : .85 }); fire.begin(3); const P = V(), back = V(0, 0, -1).applyQuaternion(falcon.quaternion), down = V(0, -1, -.35).normalize().applyQuaternion(falcon.quaternion), side = V(1, 0, 0).applyQuaternion(falcon.quaternion); for (const s of [-1, 1]) { falcon.rig.trunk.getWorldPosition(P); P.addScaledVector(back, .24).addScaledVector(side, s * .11).addScaledVector(V(0, 1, 0).applyQuaternion(falcon.quaternion), .2); fire.add(P, down, .62, .055, .8); } fire.end();
    // the ant he calls to himself, just above the grass he sprang from
    if (window.ANTS) { const p = at(4.1, -2.0, gs + .19); slots.ant = ANTS.ant(S, p[0], p[2], { kind: 'carpenter', winged: true, saddle: true, size: .027, y: p[1], ry: 1.0, pose: 'fly' }); }
  }
  // dry stalks and dust that the wash lifts
  function straw(S, k, gf, lo) {
    const Rn = K.rng(31), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.0016, 0, 0, .0016, 0, 0, .001, .06, .008, -.001, .06, .008], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, .4, 1, 0, .4, 1, 0, .4, 1, 0, .4, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const L = [];
    for (let i = 0; i < (lo ? 120 : 420); i++) { const a = Rn() * 6.283, d = .5 + 2.4 * sqrt(Rn()), s = .5 + 1.1 * Rn(); L.push([FX + cos(a) * d, gf + .08 + 1.15 * Rn() * Rn() * (.4 + d * .5), FZ + sin(a) * d, s, s, s, Rn() * 6.3, ['#c2b27a', '#a89a62', '#8a8a4a'][Rn() * 3 | 0], (Rn() - .5) * 3, (Rn() - .5) * 3]); }
    k.many(g, K.mat({ roughness: .9, side: T.DoubleSide }), L, 'Straw in the air', { cast: false, dry: true });
    const B = K.fx.billows.maker(K.rng(9), lo ? .5 : 1); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + Rn() * .3, d = 1.5 + 1.3 * Rn(); B.put([FX + cos(a) * d, gf + .16 + .35 * Rn(), FZ + sin(a) * d], .6 + .8 * Rn(), [.62, .55, .42], .11 + .07 * Rn(), 0); } K.fx.billows(S, B.puffs, { few: lo ? .5 : 1, reach: 30, relief: .4, name: 'Dust' });
  }
  // People at work about the place: seen from a hundred metres and more, so each is one light copy of a figure of the kit, a few shapes in many places
  function staff(S, k, lo) {
    const kinds = [['tactical', 'stand'], ['uniform', 'walk'], ['crew', 'stand'], ['tailored', 'walk'], ['tactical', 'run']].slice(0, lo ? 3 : 5), D = (u, v) => k.xz(u, v), W = [];
    const add = (x, z, ry, kind, y) => W.push([x, y ?? k.H(x, z) + .05, z, ry, kind % kinds.length]);
    for (const [u, v, r, t] of [[-16, -7, 1, 0], [-15, -6, 4, 2], [-20.5, 20.6, 2, 2], [-9.6, 2.8, .6, 2], [-12, 19, 3, 0], [-4, -3, 5, 1], [-2.6, 4, 1.6, 3], [-36, 2, .4, 1], [-34.6, 2.6, .5, 1], [-24, -24, 2.2, 2]]) { const [x, z] = D(u, v); add(x, z, r, t, .11); }
    for (const [x, z, r, t] of [[118, 24, 1, 2], [120, 25.4, 3.6, 2], [130, 14, 2, 0], [112, 40, 4, 2], [106, 97, 2.4, 3], [138, 178, .3, 1], [139.4, 179, .3, 3], [163, 246, 3.1, 0], [158, 220, 1, 2], [-30, 146, 1.5, 4], [-31.6, 146.8, 1.5, 4], [-33, 145.6, 1.5, 4], [66, 88, 1.2, 1], [170, 57.6, 1.5, 1], [214, 138, 4.4, 3], [62, 236, .6, 0], [8, 141, 1.6, 4], [9.8, 141.8, 1.6, 4]]) add(x, z, r, t);
    kinds.forEach(([outfit, pose], i) => { const L = W.filter(w => w[4] === i); if (!L.length) return; const f = CH.figure(nowhere, 'civilian', 3 + i * 2.3, 7 + i, { outfit, pose, lod: 2 }); if (CH.settle) CH.settle(f, 2); const im = new T.InstancedMesh(ARMADA.far(f, null, .035).geometry, K.mat({ vertexColors: true, roughness: .85 }), L.length), M = new T.Matrix4(), Q = new T.Quaternion(); L.forEach(([x, y, z, ry], j) => im.setMatrixAt(j, M.compose(V(x, y, z), Q.setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1)))); im.name = 'Staff'; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.keep = true; S.add(im); });
  }

  SC.antmanCompound = { at: [41.8282, -73.9582], r: 900, sky: 0, build, bare: true, away: true, building: 'Building the Avengers Compound', still: 3 };
  SC.antmanCompound.points = () => POINTS.map(({ tall, ...p }) => p.p ? { ...p, ...(tall && innerWidth < innerHeight * .8 ? tall : {}) } : p); SC.antmanCompound.spots = POINTS;
})();
