// 616 — Acqua Alta: an event of this site's own, from no film. At sunset the lagoon stands up in the Grand Canal below the Rialto: the
// Tidewife, a veiled giant of green water crowned with the canal's own mooring poles, holding the gondolas she has lifted clear. One
// gondolier has not turned back. She and everyone here are made up for 616; the place is real (districts/venice.js).
//   dev/venice.html#<spot> has every camera: '' (from the water), bridge, gondola, quay, air
(() => {
  const T = THREE, { PI, sin, cos, atan2, hypot } = Math;
  const LIGHT = { sunset: { tod: 'dusk', weather: 'clear', look: 'dusk', lit: .9, exp: 1.02, sky: { top: '#2c4470', mid: '#f0a272', bot: '#6a505a', sun: [-.86, .13, .34], sunCol: '#ffb676', fog: '#c4957f', near: 160, far: 1500 }, li: { sky: '#d9b7a8', ground: '#3f4640', hemi: .85, sunCol: '#ffb67c', sun: 2.7, dir: [-.84, .34, .36] } } };
  // Where she stands, and the way the canal runs from her towards the viewer (south-west)
  const AT = [-31, 27], RY = -.9, DIR = [sin(RY), cos(RY)], SIDE = [DIR[1], -DIR[0]];
  const from = (along, across = 0) => [AT[0] + DIR[0] * along + SIDE[0] * across, AT[1] + DIR[1] * along + SIDE[1] * across];
  const eye = (along, across, y) => { const [x, z] = from(along, across); return [x, y, z]; };
  const CAMS = {
    main: { p: eye(47, -5, 1.5), t: eye(4, .5, 9.6), fov: 46 }, tall: { p: eye(52, -4, 2), t: eye(4, .5, 11), fov: 54 },
    bridge: { p: [-4.6, 9.2, 4.6], t: eye(9, 0, 9.5), fov: 60 }, gondola: { p: eye(27, 5.4, .9), t: eye(4, -1, 9.4), fov: 62 },
    quay: { p: [-60.6, 1.75, 26.6], t: eye(3, 0, 9), fov: 62 }, air: { p: eye(44, 30, 36), t: eye(-2, 0, 5), fov: 46 },
  };
  async function build(S) {
    S.year = 2025; S.anchors = S.anchors || {}; const p = LOOK.pick(S, 'sunset', LIGHT); K.sky(S, p.sky); K.lights(S, { ...p.li, size: 260, at: [AT[0], 0, AT[1]] }); S.exposure = p.exp; S.near = .3; S.far = 5000;
    const step = async f => { const r = f(); if (K.slice) await K.slice(); return r; }, tall = innerWidth < innerHeight * .8, spot = VENICE.spot && CAMS[VENICE.spot], c = spot || (tall ? CAMS.tall : CAMS.main);
    const k = await VENICE.site(S, { eye: c.p });
    await step(() => VENICE.ground(k)); await step(() => VENICE.quays(k)); await step(() => VENICE.houses(k, { at: AT })); await step(() => VENICE.rialto(k)); await step(() => VENICE.landings(k));

    // ---- the Tidewife
    const w = await step(() => WATERBODY.figure(S, { name: 'The Tidewife', x: AT[0], y: k.wy, z: AT[1], ry: RY, veil: 1, intensity: 1, sun: p.sky.sun, body: { hand: 2.15 },
      pose: { lean: .13, turn: .06, bow: .42, tilt: -.06, left: { elbow: [7, 11, 2.6], hand: [6.5, 13.1, 7], dir: [-.12, .2, 1], palm: [-.1, 1, 0], curl: .55 }, right: { elbow: [-6.7, 10.2, 2.4], hand: [-5, 7.5, 6.6], dir: [.35, .04, 1], palm: [.08, 1, 0], curl: .55 } } }));
    const J = w.joints;

    // ---- the canal, pushed up where she rises and running away from her in rings
    const G = from(17.5, .8), shape = WATERBODY.swell([
      { x: AT[0], z: AT[1], r: 7.6, h: 2.3 }, { x: AT[0], z: AT[1], ring: 8.2, w: 3.6, h: 0, foam: 1.15, fw: 4.2 }, { x: AT[0], z: AT[1], ring: 11.6, w: 2.4, h: -.75 }, { x: AT[0], z: AT[1], ring: 16, w: 7, h: .5, wave: 6.4, foam: .34, fw: 2 }, { x: AT[0], z: AT[1], ring: 30, w: 9, h: .24, wave: 5.2, foam: .1, fw: 3 },
      { x0: from(6, 6)[0], z0: from(6, 6)[1], x1: from(26, 10)[0], z1: from(26, 10)[1], r: 1.8, h: .42, foam: .5 }, { x0: from(6, -7)[0], z0: from(6, -7)[1], x1: from(24, -11)[0], z1: from(24, -11)[1], r: 1.8, h: .4, foam: .5 }]);
    await step(() => VENICE.water(k, { at: AT, shape, reach: 62, over: .3 }));

    // ---- boats: the two she holds, the gondolier's, and those the swell has thrown about
    const lay = (x, y, z, ry, rx = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1));
    await step(() => {
      const L = J.left.palm, R = J.right.palm; VENICE.gondola(k, lay(L[0], L[1] + .1, L[2], RY + .95, -.1, .1), { seat: '#7d1f24' }); VENICE.gondola(k, lay(R[0], R[1] + .1, R[2], RY - 1.05, .08, -.08), { seat: '#1f3f5c' });
      VENICE.gondola(k, lay(G[0], k.level(...G) + .12, G[1], RY + PI, -.05, .02), { seat: '#5c1a33', oar: [[.72, 1.42, -3.5], [1.9, -.7, -.7]] });
      for (const [a, b, ry, rx, rz, seat] of [[25, -10.5, .5, .06, .16, '#23503f'], [33, 9.4, 2.6, -.05, -.12, '#7d1f24'], [12, -14.5, 1.2, .16, .34, '#1f3f5c'], [41, -12, .2, .03, .06, '#4a3a6a']]) { const [x, z] = from(a, b); VENICE.gondola(k, lay(x, k.level(x, z) + .1, z, RY + ry, rx, rz), { seat }); }
    });
    // ---- the poles: along both banks, leaning away from the swell; the pulled ones are her crown
    await step(() => {
      const col = ['#b3302c', '#25548c', '#2d6a4c', '#b3302c', '#1d1d20']; let n = 0;
      for (const [a, b] of k.shore) { const L = hypot(b[0] - a[0], b[1] - a[1]); for (let u = 2.5; u < L; u += 5.2) { const x = a[0] + (b[0] - a[0]) * u / L, z = a[1] + (b[1] - a[1]) * u / L, d = hypot(x - AT[0], z - AT[1]); if (d > 105 || k.onBridge(x, z) != null) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, s = k.wet(x + nx, z + nz) ? 1 : -1, px = x + nx * s * 2.3, pz = z + nz * s * 2.3; if (!k.wet(px, pz) || k.toShore(px, pz, 5) < 1.4) continue; n++; if (n * 7 % 5 > 2) continue; VENICE.poles(k, [[px, pz, 3 + n % 3 * .5, col[n % 5], d < 34 ? .1 + (n % 4) * .07 : .03, atan2(pz - AT[1], px - AT[0])]]); } }
      const up = new T.Vector3(...J.up), X = new T.Vector3(...J.left.shoulder).sub(new T.Vector3(...J.right.shoulder)).normalize(), F = X.clone().cross(up).normalize(), H = new T.Vector3(...J.head);
      for (let i = 0; i < 11; i++) { const t = (i / 10 - .5) * 3.7, out = X.clone().multiplyScalar(sin(t)).addScaledVector(F, cos(t) * .55 - .35), a = H.clone().addScaledVector(up, .95).addScaledVector(out, 1.05), l = 2.5 + (1 - Math.abs(i / 10 - .5) * 2) * 1.7 + (i % 3) * .3, d = up.clone().addScaledVector(out, .5).normalize();
        for (let j = 0; j < 8; j++) { const q = a.clone().addScaledVector(d, l * j / 8), r = a.clone().addScaledVector(d, l * (j + 1) / 8); k.paint.tint(j % 2 ? col[i % 5] : '#e9e3d4'); k.paint.bar(q.toArray(), r.toArray(), .24); } const e = a.clone().addScaledVector(d, l); k.metal.tint('#d2a54d'); k.metal.turn(e.x, e.z, [[.14, e.y - .05], [.24, e.y + .12], [.14, e.y + .34], [0, e.y + .5]], 8); }
    });
    // ---- what falls from her and what is thrown up
    await step(() => {
      const list = [], R = K.rng(77), drop = (p, w, k2 = 1, o = 1.1) => list.push([p, [p[0] + DIR[0] * o * R(), k.level(p[0], p[2]) - .1, p[2] + DIR[1] * o * R()], w, k2]);
      for (const n of ['left', 'right']) { const a = J[n]; for (let i = 0; i < 6; i++) { const t = i / 5, q = a.elbow.map((v, j) => v + (a.wrist[j] - v) * t); q[1] -= .7; drop(q, .8 + R() * .7, .55 + .4 * R()); } for (const s of [-1.1, -.4, .4, 1.1]) { const q = a.palm.map((v, j) => v + a.side[j] * s * 1.25 + a.dir[j] * .5); q[1] -= .55; drop(q, .8 + R() * .5, .95); } }
      WATERBODY.falls(S, list, { alpha: .85 });
      const foot = [AT[0], k.wy + .8, AT[1]], B = [{ at: foot, n: 3600, up: 8.5, out: 5, r: 7.4, size: .075, floor: k.wy - .2 }, { at: foot, n: 1300, up: 13, out: 3, r: 6.6, size: .055, floor: k.wy - .2 }]; for (const l of list) B.push({ at: [l[1][0], l[1][1] + .1, l[1][2]], n: 90, up: 4.4, out: 1.8, r: .4, size: .045, floor: k.wy - .2 }); k.noMirror.push(WATERBODY.spray(S, B, {}));
    });

    // ---- people
    const kit = STK.kit(S, { seed: 1187 });
    await step(() => {
      const q = lay(G[0], k.level(...G) + .12, G[1], RY + PI, -.05, .02), at = new T.Vector3(0, .78, -3.75).applyMatrix4(q); kit.person(at.x, at.z, RY + PI, { y: at.y, pose: 'hold', outfit: 'casual', map: { '#e4e0d8': '#e9e6dd' }, lod: 0 });
      const look = (x, z) => atan2(AT[0] - x, AT[1] - z); let n = 0;
      for (const [a, b] of k.shore) { const L = hypot(b[0] - a[0], b[1] - a[1]); for (let u = 1; u < L; u += 2.6) { const x = a[0] + (b[0] - a[0]) * u / L, z = a[1] + (b[1] - a[1]) * u / L, d = hypot(x - AT[0], z - AT[1]); if (d > 62 || d < 17) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, s = k.wet(x + nx * .5, z + nz * .5) ? -1 : 1, o = 1 + kit.rnd(2.2), px = x + nx * s * o, pz = z + nz * s * o; if (k.wet(px, pz) || k.house(px, pz) || k.onBridge(px, pz) != null || kit.rnd() < .52 || n > 34) continue; if (hypot(px - c.p[0], pz - c.p[2]) < 3) continue; n++; const flee = d < 27 && kit.rnd() < .6; kit.person(px, pz, flee ? look(px, pz) + PI : look(px, pz) + kit.rnd(-.3, .3), { pose: flee ? 'run' : kit.pick(['stand', 'watch', 'gesture', 'stand', 'crouch']), lod: hypot(px - c.p[0], pz - c.p[2]) < 16 ? 0 : 1 }); } }
      for (let i = 0; i < 16; i++) { const u = -15 + i * 2 + kit.rnd(-.5, .5), v = 9.9 + kit.rnd(-.5, .4), [x, z] = VENICE.world(u, v); if (hypot(x - c.p[0], z - c.p[2]) < 2.2) continue; kit.person(x, z, look(x, z) + kit.rnd(-.25, .25), { y: VENICE.deck(u), lod: 1, pose: kit.pick(['stand', 'watch', 'gesture', 'stand']) }); }
    });
    // ---- mist low round her, and off the falls
    { const list = []; for (let i = 0; i < 26; i++) { const t = kit.rnd(6.3), r = 7 + kit.rnd(6); list.push([AT[0] + cos(t) * r, k.wy + .8 + kit.rnd(2.6), AT[1] + sin(t) * r, 3 + kit.rnd(3), .86, .2]); } for (const n of ['left', 'right']) for (let i = 0; i < 4; i++) { const q = J[n].palm; list.push([q[0] + kit.rnd(-1.5, 1.5), k.wy + 1 + kit.rnd(2), q[2] + kit.rnd(-1.5, 1.5), 2.2, .9, .22]); } kit.smoke(list); }
    kit.finish('Acqua Alta'); await step(() => k.finish()); STK.hold(S);

    S.cam = { p: c.p, t: c.t, fov: c.fov }; S.camPlanned = true; S.still = 1; S.swing = 0; S.spin = .2; S.maxPolar = 1.75; S.camFloor = k.wy + .8; S.solid = k.solid; S.orbit = { dist: [.45, 1.6], polar: [.55, 1.72] }; LONDON.keepShadow(S); LONDON.sunReach(S, 95);
    S.label('The Tidewife', J.head[0], J.head[1] + 6, J.head[2]); S.label('Rialto Bridge', VENICE.BR.x, 17, VENICE.BR.z); S.label('The last gondolier', G[0], 2.6, G[1]);
  }
  SC.acquaalta = { at: [45.438, 12.3359], r: 600, sky: 0, build, bare: true, away: true, building: 'Building the Grand Canal', spots: ['bridge', 'gondola', 'quay', 'air'] };
})();
