// 616 | Hydro-Man at the Rialto: the water Elemental comes up out of the Grand Canal and breaks the bridge, Mysterio goes for it, and
// Peter Parker, on a school trip and without his suit, does what he can from the roof of a water taxi.
//   Spider-Man: Far From Home (2019)
//
// The canal, the houses and the bridge are the real ones (districts/venice.js); the creature is a body of core/hydro.js. Mysterio's
// costume, the taxi and the wreckage are modelled here from scratch, and sizes are judged by eye against the bridge.
// Everything is placed in the bridge's own frame: u along it (San Marco side +), y up, v down the canal (toward the viewer, +).
//   dev/venice.html#<spot> has every camera: '' (from the water), mysterio, peter, bridge, quay, air
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, atan2, hypot } = Math, { std, C, rng } = K, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const BR = VENICE.BR, W = (u, y, v) => { const [x, z] = VENICE.world(u, v); return V(x, y, z); }, A = p => p.toArray(), dir = (u, y, v) => W(u, y, v).sub(W(0, 0, 0)).toArray();
  const LIGHT = { day: { tod: 'afternoon', weather: 'clear', look: 'day', lit: 0, exp: 1, sky: { top: '#4d7fb4', mid: '#c9d8e2', bot: '#99a5a8', sun: dir(.72, .62, .3), sunCol: '#fff0d4', fog: '#bccbd2', near: 200, far: 1700 }, li: { sky: '#cfe0f0', ground: '#6b6a55', hemi: 1.1, sunCol: '#ffe6bd', sun: 3.3, dir: dir(.74, .6, .5) } } };
  const HYDRO_AT = [-1, 21], TALL = 28.5, GAP = [4.2, 15.6];
  const cam = (u, y, v, tu, ty, tv, fov) => ({ p: A(W(u, y, v)), t: A(W(tu, ty, tv)), fov });
  const CAMS = {
    main: cam(1.6, 2.5, 53, .2, 9.4, 22, 56), tall: cam(.4, 2.8, 62, .2, 9.2, 24, 62),
    mysterio: cam(-8.2, 9.4, 43.6, .5, 11.4, 22, 58), peter: cam(8.4, 4.2, 47, .8, 7.6, 25, 60),
    bridge: cam(-15.5, 6.2, 9.4, 1.5, 10.5, 25, 66), quay: cam(-15.5, 1.8, 46, 2, 10.5, 18, 60), air: cam(27, 38, 58, 0, 6, 15, 44),
  };

  // Mysterio himself, his bolts and the puffs of colour round him are core/mysterio.js; so is a posed figure joined into few meshes.
  const { pose, figure: mysterio, puffs, bolt } = MYSTERIO;

  // A water taxi, 9 m, bow along +z: varnished hull, cream cabin with dark windows. Its roof is at y = 2.05
  function taxi(k, m) {
    const set = ['wood', 'paint', 'glass', 'metal'], old = set.map(n => k[n].m); set.forEach(n => k[n].m = m); const N = 18, Z = i => -4.5 + 9 * i / N, beam = z => z < 0 ? 1.12 : 1.12 * Math.pow(Math.max(0, 1 - Math.pow(z / 4.62, 2.6)), .75), top = z => .72 + .3 * Math.pow(Math.max(0, z) / 4.5, 2);
    for (let i = 0; i < N; i++) { const a = Z(i), b = Z(i + 1); for (const s of [1, -1]) { const q = (g, A, B, C, D) => s > 0 ? g.quad(A, B, C, D) : g.quad(B, A, D, C); k.paint.tint('#efe9da'); q(k.paint, [s * beam(b) * .7, -.35, b], [s * beam(a) * .7, -.35, a], [s * beam(a) * .97, .22, a], [s * beam(b) * .97, .22, b]); k.wood.tint('#8a4a22'); q(k.wood, [s * beam(b) * .97, .22, b], [s * beam(a) * .97, .22, a], [s * beam(a), top(a), a], [s * beam(b), top(b), b]); k.wood.tint('#a5672f'); q(k.wood, [s * beam(b), top(b), b], [s * beam(a), top(a), a], [0, top(a) + .05, a], [0, top(b) + .05, b]); } }
    k.wood.tint('#8a4a22'); k.wood.quad([-1.12, -.35, -4.5], [1.12, -.35, -4.5], [1.12, .72, -4.5], [-1.12, .72, -4.5]);
    k.paint.tint('#f3eee1'); k.paint.box(-.92, .7, -2.5, .92, 1.22, 1.5); k.glass.tint('#1c2a31'); k.glass.box(-.88, 1.22, -2.42, .88, 1.82, 1.42); k.paint.tint('#f3eee1'); for (const z of [-2.44, -1.15, .15, 1.4]) for (const s of [-1, 1]) k.paint.box(s * .89 - .05, 1.22, z - .05, s * .89 + .05, 1.82, z + .05); k.paint.box(-1, 1.82, -2.62, 1, 1.96, 1.62, ''); k.wood.tint('#a5672f'); k.wood.box(-.8, 1.96, -2.4, .8, 2.02, 1.4);
    k.metal.tint('#c9cdce'); for (const s of [-1, 1]) k.metal.bar([s * .8, 1, 2.2], [s * .1, 1.32, 4.1], .04); set.forEach((n, i) => k[n].m = old[i]);
  }

  async function build(S) {
    S.year = 2024; S.anchors = S.anchors || {}; const p = LOOK.pick(S, 'day', LIGHT); K.sky(S, p.sky); const at = W(HYDRO_AT[0], 0, HYDRO_AT[1]); K.lights(S, { ...p.li, size: 260, at: [at.x, 0, at.z] }); S.exposure = p.exp; S.near = .3; S.far = 5000;
    const step = async f => { const r = await f(); if (K.slice) await K.slice(); return r; }, tall = innerWidth < innerHeight * .8, spot = VENICE.spot && CAMS[VENICE.spot], c = spot || (tall ? CAMS.tall : CAMS.main), lite = !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
    const BECK = tall && !spot ? [-4, 9.6, 36] : [-5.4, 7.6, 40], TAXI = tall && !spot ? [2.6, 46] : [5.4, 42];     // closer together on an upright screen
    const k = await VENICE.site(S, { eye: c.p }), AT = [at.x, at.z], R = rng(1908); k.day = true;
    await step(() => VENICE.ground(k)); await step(() => VENICE.quays(k)); await step(() => VENICE.houses(k, { at: AT })); await step(() => VENICE.rialto(k, { gap: GAP })); await step(() => VENICE.landings(k));

    // ---- the canal: heaped where it comes up, hollow round that, and running off in rings; and where the bridge is falling in
    const hole = W(9.5, 0, 13), T0 = W(TAXI[0], 0, TAXI[1]);
    await step(() => VENICE.water(k, { at: AT, reach: 64, over: .3, white: [.8, .84, .81], shape: WATERBODY.swell([
      { x: AT[0], z: AT[1], r: 6.4, h: 1.7 }, { x: AT[0], z: AT[1], ring: 6.6, w: 3.4, h: 0, foam: 1, fw: 3.4 }, { x: AT[0], z: AT[1], ring: 11, w: 2.4, h: -.7, foam: .3, fw: 2 }, { x: AT[0], z: AT[1], ring: 15.5, w: 6, h: .55, wave: 5.6, foam: .5, fw: 1.3 }, { x: AT[0], z: AT[1], ring: 28, w: 9, h: .26, wave: 4.8, foam: .12, fw: 3 },
      { x: hole.x, z: hole.z, r: 3.4, h: .8, foam: .9 }]) }));

    // ---- Hydro-Man: out of a whirl in the canal, one arm back through the bridge, the other going for Mysterio
    const w = await step(() => HYDRO.body(S, { x: AT[0], z: AT[1], water: k.wy, ry: BR.ry, height: TALL, sink: .3, base: 'spout', churn: false, moment: 7, seed: 5, colours: { deep: '#2a5d50', glow: '#9ccfb4', foam: '#eef4f0' }, intensity: { all: 1.1, foam: 1, cascade: .7, spray: .75, mist: .3 }, detail: .66, density: .7,
      proportions: { shoulders: 1.15, chest: 1.12, arms: 1.08, armBulk: 1.2, hands: 1.35, head: .95 },
      pose: { from: 'sweep', hips: [.04, .1, 0], belly: [.04, .14, -.04], chest: [.06, .2, -.06], head: [.12, -.5, 0], arms: [[1, -.06, .3, .62, .5, .7, .2, .5, .9], [.95, .06, -.45, .3, -.18, -1]], grip: [.12, .8], mouth: .75 } }));
    S.hydro = w; for (const m of w.meshes) if (m.name !== 'Water skin') k.noMirror.push(m);     // its spray is too fine to be missed in the reflection
    const chest = w.joint('chest'), fist = w.joint('handL');

    // ---- the bridge coming apart: blocks thrown out of the gap, the rest on their way down
    await step(() => {
      const block = (q, s, tint) => { k.stone.m = new T.Matrix4().compose(q, new T.Quaternion().setFromEuler(new T.Euler(R() * 6, R() * 6, R() * 6)), V(1, 1, 1)); k.stone.tint(tint); k.stone.box(-s[0] / 2, -s[1] / 2, -s[2] / 2, s[0] / 2, s[1] / 2, s[2] / 2, ''); }, tints = ['#d6cfc0', '#e4decf', '#c3bba9', '#b2aa98', '#cdc6b6'];
      for (let i = 0; i < 120; i++) { const t = R(), out = t * t * 17, a = .55 + R() * .9, q = W(GAP[0] + R() * (GAP[1] - GAP[0]) + (R() - .3) * out * .5, 0, 3 + R() * 8 + out * .75); q.y = 5 + R() * 7 + out * .75 - out * out * .035; if (q.y < k.wy) continue; const z = (.18 + R() * R() * 1.25) * (1 - t * .45); block(q, [z * (1 + R()), z * a, z], tints[i % 5]); }
      for (let i = 0; i < 16; i++) { const q = W(GAP[0] + R() * 11, k.wy + R() * .35, 2 + R() * 13); block(q, [1.6 + R(), .9, 1.1 + R() * .8], tints[i % 5]); } k.stone.m = new T.Matrix4();
    });

    // ---- boats
    const lay = (q, ry, rx = 0, rz = 0) => new T.Matrix4().compose(q, new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)), float = (u, v, y = .1) => { const q = W(u, 0, v); q.y = k.level(q.x, q.z) + y; return q; }, taxiM = lay(float(...TAXI, .25), BR.ry + PI - .5, -.05, .07);
    await step(() => {
      taxi(k, taxiM); for (const [u, v, ry, rx, rz, seat] of [[-8.6, 40, .7, .05, .15, '#7d1f24'], [-11, 31, 2.2, -.1, -.35, '#23503f'], [13.5, 27, .5, .16, .42, '#1f3f5c']]) { const q = float(u, v); if (!k.wet(q.x, q.z)) continue; VENICE.gondola(k, lay(q, BR.ry + ry, rx, rz), { seat }); }
      // one that the arm has thrown
      VENICE.gondola(k, lay(W(11.5, 15, 25), BR.ry + 1.1, .55, .9), { seat: '#7d1f24' });
    });
    await step(() => {
      const col = ['#b3302c', '#25548c', '#2d6a4c', '#b3302c', '#1d1d20']; let n = 0;
      for (const [a, b] of k.shore) { const L = hypot(b[0] - a[0], b[1] - a[1]); for (let u = 2.5; u < L; u += 5.2) { const x = a[0] + (b[0] - a[0]) * u / L, z = a[1] + (b[1] - a[1]) * u / L, d = hypot(x - AT[0], z - AT[1]); if (d > 105 || k.onBridge(x, z) != null) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, s = k.wet(x + nx, z + nz) ? 1 : -1, px = x + nx * s * 2.3, pz = z + nz * s * 2.3; if (!k.wet(px, pz) || k.toShore(px, pz, 5) < 1.4) continue; n++; if (n * 7 % 5 > 2 || hypot(px - c.p[0], pz - c.p[2]) < 4) continue; VENICE.poles(k, [[px, pz, 3 + n % 3 * .5, col[n % 5], d < 34 ? .1 + (n % 4) * .07 : .03, atan2(pz - AT[1], px - AT[0])]]); } }
    });

    // ---- Peter Parker, in what he had on: on the taxi's roof, a line on the largest piece of the bridge that is coming down
    const web = std('#eef1f4', .6, 0, { emissive: C('#9aa4ad'), emissiveIntensity: .35 }), rod = (a, b, r) => { const d = b.clone().sub(a), l = d.length(), o = new T.Mesh(new T.CylinderGeometry(r, r, l, 5, 1, true), web); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.userData.keep = true; S.add(o); };
    const feet = V(0, 2.02, -.3).applyMatrix4(taxiM), slab = W(9.2, 9.5, 21);
    await step(() => {
      const h = new T.Group(); h.position.copy(feet); h.rotation.y = atan2(slab.x - feet.x, slab.z - feet.z); S.add(h); const hands = pose(h, 'civilian', { pose: 'web-pull', phase: .6, outfit: 'student', build: 'slim', hair: 'side', scale: .95, lod: 0 }); S.peter = h;
      k.stone.m = lay(slab, BR.ry + .5, .5, .7); k.stone.tint('#dcd5c6'); k.stone.box(-1.5, -.5, -1, 1.5, .5, 1, ''); k.stone.m = new T.Matrix4(); for (const [i, q] of hands.entries()) rod(q, slab.clone().add(V(i * .5 - .25, 0, 0)), .016);
    });

    // ---- Mysterio, in the air between them, on a trail of green vapour
    const M = W(...BECK), aim = chest.clone().lerp(w.joint('head'), .25).add(V(...dir(0, 0, 3.4)));
    await step(() => {
      const hands = mysterio(S, M, atan2(aim.x - M.x, aim.z - M.z)); S.beck = M; hands.forEach((q, i) => bolt(S, q, aim.clone().add(V(...dir(i * 1.4 - .7, i * .8, 0))), 31 + i));
      const L = []; for (let i = 0; i < (lite ? 26 : 60); i++) { const t = i / 60, q = M.clone().add(V(...dir(-t * 9 + (R() - .5) * (.4 + t * 2.4), -.1 - t * 3.4 + sin(t * 7) * .5 + (R() - .5) * (.3 + t), t * 3.5 + (R() - .5) * t * 2))); L.push([q, .8 + t * 2.6, .085 * (1 - t * .6)]); } puffs(S, L, '#5fd69a', false);
      puffs(S, [[aim, 4.2, .32], [aim, 1.8, .6], ...Array.from({ length: 9 }, () => [aim.clone().add(V((R() - .5) * 4, (R() - .5) * 4, (R() - .5) * 4)), 1 + R() * 2, .16])], '#3df08f', true); const l = new T.PointLight('#46ff9a', 1.3, 9, 1.8); l.position.copy(aim).add(V(...dir(0, 0, 1.5))); S.add(l);
    });

    // ---- water thrown up at its foot, where the arm goes through the bridge, and where the bridge lands
    await step(() => { const f = k.wy - .2, foot = [AT[0], k.wy + .8, AT[1]], n = lite ? .4 : 1; k.noMirror.push(WATERBODY.spray(S, [{ at: foot, n: 1900 * n, up: 9, out: 5.5, r: 6.6, size: .075, floor: f }, { at: A(fist), n: 1000 * n, up: 6, out: 8, r: 2, size: .07, floor: f }, { at: [hole.x, k.wy + .3, hole.z], n: 900 * n, up: 8, out: 3, r: 3, size: .07, floor: f }], {})); });

    // ---- people: most are running from it, a few have stopped to look
    const kit = STK.kit(S, { seed: 1187 });
    await step(() => {
      const look = (x, z) => atan2(AT[0] - x, AT[1] - z); let n = 0;
      for (const [a, b] of k.shore) { const L = hypot(b[0] - a[0], b[1] - a[1]); for (let u = 1; u < L; u += 2.6) { const x = a[0] + (b[0] - a[0]) * u / L, z = a[1] + (b[1] - a[1]) * u / L, d = hypot(x - AT[0], z - AT[1]); if (d > 50 || d < 15) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, s = k.wet(x + nx * .5, z + nz * .5) ? -1 : 1, o = 1 + kit.rnd(2.2), px = x + nx * s * o, pz = z + nz * s * o; if (k.wet(px, pz) || k.house(px, pz) || k.onBridge(px, pz) != null || kit.rnd() < .5 || n > (lite ? 12 : 20) || hypot(px - c.p[0], pz - c.p[2]) < 3) continue; n++; const flee = kit.rnd() < (d < 34 ? .85 : .4); kit.person(px, pz, look(px, pz) + (flee ? PI + kit.rnd(-.5, .5) : kit.rnd(-.3, .3)), { pose: flee ? 'run' : kit.pick(['watch', 'gesture', 'crouch']), lod: hypot(px - c.p[0], pz - c.p[2]) < 16 ? 0 : 1 }); } }
      for (let i = 0; i < 6; i++) { const u = -4 - i * 2.6 + kit.rnd(-.5, .5), v = 9.6 + kit.rnd(-1.2, .5), q = W(u, 0, v); if (hypot(q.x - c.p[0], q.z - c.p[2]) < 2.6) continue; kit.person(q.x, q.z, BR.ry - PI / 2 + kit.rnd(-.3, .3), { y: VENICE.deck(u), lod: 1, pose: i % 4 ? 'run' : 'crouch' }); }
      const dust = []; for (let i = 0; i < 14; i++) { const q = W(GAP[0] + R() * 12, 4 + R() * 7, R() * 11); dust.push([q.x, q.y, q.z, 2.5 + R() * 3, .8, .26]); } kit.smoke(dust);
    });
    kit.finish('Venice'); await step(() => k.finish()); STK.hold(S);

    S.cam = { p: c.p, t: c.t, fov: c.fov }; S.camPlanned = true; S.still = 1; S.swing = 0; S.spin = .2; S.maxPolar = 1.75; S.camFloor = k.wy + .8; S.solid = k.solid; S.orbit = { dist: [.3, 1.6], polar: [.55, 1.72] }; LONDON.keepShadow(S); LONDON.sunReach(S, 95); LONDON.bounce(S, '#8b8566', 1.15);     // pale paving and green water, up under the cornices
    const hd = w.joint('head'); S.label('Hydro-Man', hd.x, hd.y + 4, hd.z); S.label('Mysterio', M.x, M.y + 2.5, M.z); S.label('Peter Parker', feet.x, feet.y + 2.3, feet.z); S.label('Rialto Bridge', ...A(W(-8, 13, 0)));
  }
  SC.veniceRialto = { at: [45.438, 12.3359], r: 600, sky: 0, build, bare: true, away: true, building: 'Building the Grand Canal', spots: ['mysterio', 'peter', 'bridge', 'quay', 'air'] };
  SC.veniceRialto.points = () => Object.entries({ mysterio: 'Mysterio', peter: 'Peter Parker', bridge: 'Rialto Bridge', quay: 'Quayside', air: 'From above' }).filter(([id]) => innerWidth >= innerHeight * .8 || !/peter|bridge/.test(id)).map(([id, name]) => ({ id, name, ...CAMS[id] }));      // where else to stand (core/viewpoints.js); an upright screen has Peter out of the picture from one, and the bridge hidden from the other
})();
