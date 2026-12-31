// 616 | the test hall of core/prison-kit.js, for dev/prison-kit.html only: no event, not on the map, not in engine.js NEED, and no place in any film.
(() => {
  'use strict';
  const T = THREE, q = new URLSearchParams(location.search), V = (x, y, z) => new T.Vector3(x, y, z);
  const SETS = {
    parts: { name: 'Parts', about: 'What stands still: cells (closed to open), rails, pipes, five machines, crates.', cam: { p: [0, 3.4, 15], t: [0, 2.4, -4], fov: 58 }, spots: { cells: { p: [-3.2, 1.7, -2.2], t: [-5.2, 1.4, -9], fov: 60 }, machines: { p: [10, 2.4, 6], t: [4.5, 1.2, .5], fov: 56 }, back: { p: [0, 4, -4], t: [0, 2.5, 14], fov: 60 } } },
    moving: { name: 'Moving', about: 'What moves: fan, gravity machine, toothed door, patrol drones, gun mount.', cam: { p: [0, 4.2, 17], t: [0, 4, -4], fov: 58 }, spots: { drone: { p: [1.6, 5.4, 9], t: [0, 5, 4], fov: 46 }, mount: { p: [6, 5.4, 7], t: [7.5, 7.2, 1], fov: 46 }, rings: { p: [-3, 4, 4], t: [-5.5, 4, -5], fov: 50 } } },
    gravity: { name: 'Gravity', about: 'It fails at 6 s, comes back at 36 s, and starts again at 48 s. Unnamed people, crates, bolts, and a shape with no human joints, each moved as a whole.', cam: { p: [0, 3.6, 15], t: [0, 3.4, -4], fov: 58 }, spots: { up: { p: [0, 1.6, 8], t: [0, 7, -3], fov: 62 }, back: { p: [-7, 4, -6], t: [2, 3.4, 8], fov: 60 } } },
    zones: { name: 'Zones', about: 'It fails on the left half only: what rests on the right stays.', zones: [[[-13, -1, -13], [0, 12, 20]]], cam: { p: [0, 3.6, 15], t: [0, 3.4, -4], fov: 58 }, spots: {} },
  };

  async function build(S) {
    const { set, spot } = PRISON_TEST, M = PRISON.materials(), k = K.kit({ to: S, ...K.kit.baked }), B = K.kit.shape.cube, c = M.c, C = (a, b) => new T.Color(a).multiplyScalar(b), run = [], floats = set === SETS.gravity || set === SETS.zones;
    S.key = 'prisonKitTest'; S.exposure = 1; S.near = .1; S.far = 400; S.lookOwn = S.skyOwn = true; S.noBatch = true; S._look = { name: 'prisonKit', soft: .05, blob: 0, glow: 0, env: 1, air: 0, ao: .9, bloom: [.3, 1.6], grade: { sat: 1, con: 1.04, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: .2 };
    S.scene.background = new T.Color('#0b1011'); S.scene.fog = null;
    // what the metal reflects: rows of lamps overhead, dark walls (engine.js makes the reflections from S.skyMesh)
    const dome = new T.Mesh(new T.SphereGeometry(300, 24, 16), K.mat.shader({ side: T.BackSide, depthWrite: false, defines: {}, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = mix(vec3(.22, .20, .18), vec3(.42, .46, .45), smoothstep(-.4, .6, d.y)); vec2 p = d.xz / max(.05, d.y); float l = step(.25, d.y) * step(.8, sin(p.x * 3.)) * step(.2, sin(p.y * 4.)); gl_FragColor = vec4(c + l * vec3(2.6, 2.2, 1.6), 1.); }' }));
    dome.frustumCulled = false; dome.renderOrder = -1000; dome.userData.keep = true; S.add(dome); S.skyMesh = dome; S.skyKey = 'prisonKitTest';
    // the hall: 26 x 12 x 33 m, of plates
    const R = K.rng(4); for (let x = -12; x <= 12; x += 2) for (let z = -12; z <= 20; z += 2) k.put(B, M.iron, C(c.bare, .34 + .1 * R()), x, -.05, z, 1.97, .1, 1.97);
    for (let y = 1.5; y < 12; y += 3) { for (let x = -11.7; x < 13; x += 2.6) for (const z of [-13, 21]) k.put(B, M.paint, C(c.paint, .36 + .1 * R()), x, y, z, 2.55, 2.95, .2); for (let z = -11.7; z < 21; z += 2.6) for (const x of [-13, 13]) k.put(B, M.paint, C(c.paint, .36 + .1 * R()), x, y, z, .2, 2.95, 2.55); }
    k.put(B, M.iron, C(c.dark, 1.2), 0, 12.1, 4, 26, .2, 34); for (let z = -8; z <= 18; z += 5.2) { k.put(B, M.iron, C(c.bare, .4), 0, 11.6, z, 26, .5, .4); for (const x of [-7, 0, 7]) k.put(B, M.lamp, '#fff', x, 11.3, z, 3, .08, .3); }
    const key = K.lamp.far('fill', '#ffe8c8', 2.4); key.position.set(6, 30, 14); key.target.position.set(0, 0, 0); key.castShadow = true; key.shadow.mapSize.setScalar(2048); Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 60 }); key.shadow.bias = -.0005; key.shadow.normalBias = .04;
    S.add(key, key.target, K.lamp.round('fill', '#a9c8c4', '#4b4136', 1.1)); for (const m of [M.lamp, M.cool, M.signal]) m.userData.noShadow = true;

    if (set === SETS.parts) {
      for (let i = 0; i < 9; i++) for (const y of [0, 3.2]) k.at(-10.4 + i * 2.6, y, -8, 0, () => PRISON.cell(k, M, { seed: i + y * 9, open: y ? 0 : i < 5 ? i / 4 : 0 }));
      k.put(B, M.iron, C(c.bare, .4), 0, 3.12, -7.2, 23.6, .14, 1.7); PRISON.rail(k, M, [-11.8, 3.2, -6.4], [11.8, 3.2, -6.4]); PRISON.pipes(k, M, { a: [-12.7, 7, -6], b: [-12.7, 7, 19], n: 7, r: .14, seed: 4 }); PRISON.pipes(k, M, { a: [-12, 7.4, -12.7], b: [12, 7.4, -12.7], n: 9, r: .12, seed: 7 });
      ['pump', 'tank', 'cabinet', 'winch', 'exchanger'].forEach((n, i) => k.at(-6.4 + i * 3.5, 0, 1, 0, () => PRISON.machine(k, M, n, { seed: i + 2, h: 2.6 }))); for (let i = 0; i < 5; i++) k.at(-9.6 + (i % 2) * .5, i > 2 ? .8 : 0, 3 + (i % 3) * 1.3, R(), () => PRISON.crate(k, M, {}));
    }
    if (set === SETS.moving) {
      const add = (o, x, y, z, parent = S) => { o.group.position.set(x, y, z); parent.add(o.group); run.push(o); };
      add(PRISON.rings(M, { r: 3.4 }), -5.5, 4.2, -5); add(PRISON.rotor(M, { r: 2 }), 1.2, 3, -9); add(PRISON.door(M, { w: 5, h: 4.4, open: t => .5 - .5 * Math.cos(t * .5) }), 7.5, 0, -8);
      const fly = PRISON.drones(S, M, { n: 5, speed: 2.4, path: [[-8, 6, 0], [-3, 5, 6], [4, 5.4, 6], [9, 6.6, 0], [2, 7, -4], [-5, 7.6, -4]] }), at = V(0, 0, 0); run.push(fly); add(PRISON.mount(M, { aim: t => fly.at(0, t, at).toArray() }), 7.5, 8, 1); k.put(B, M.iron, C(c.bare, .5), 7.5, 9.6, 1, .5, 3.6, .5);
    }
    let field = null;
    if (floats) {
      field = PRISON.gravity({ zones: set.zones || null, seed: 3, drift: .5 }); const boxes = new T.Group(), bk = K.kit({ to: boxes, ...K.kit.baked }); PRISON.crate(bk, M, {}); bk.finish(boxes, true);
      for (let i = 0; i < 16; i++) { const g = boxes.clone(); g.position.set(-10 + (i % 8) * 2.8, 0, -7 + (i >> 3) * 9 + R() * 2); g.rotation.y = R() * 6; S.add(g); field.add(g, { heavy: .5 }); }
      const bolts = new T.InstancedMesh(new T.CylinderGeometry(.03, .03, .1, 8), M.metal, 260), m = new T.Matrix4(), e = new T.Euler(); for (let i = 0; i < 260; i++) bolts.setMatrixAt(i, m.makeRotationFromEuler(e.set(Math.PI / 2, R() * 6, 0, 'YXZ')).setPosition(-12 + R() * 24, .05, -11 + R() * 26)); bolts.castShadow = true; S.add(bolts); field.instances(bolts, { spin: 1.2 });
      const odd = new T.Group(), ok = K.kit({ to: odd, ...K.kit.baked }); for (let i = 0; i < 5; i++) ok.rod(K.kit.shape.drum(8), M.metal, c.trim, [0, .5, 0], [Math.cos(i * 1.257) * .8, 0, Math.sin(i * 1.257) * .8], .06); ok.put(K.kit.shape.ball(14, 10), M.paint, c.signal, 0, .6, 0, .35, .3, .35); ok.finish(odd, true); odd.position.set(2.4, 0, 6); S.add(odd); field.add(odd);
      for (const [x, z, pose, ry] of [[-5, 3, 'hover', .4], [-1.6, -1, 'fall', 2], [4, 1, 'hover', -1], [7, -3, 'fall', .8], [-8, -3, 'stand', 1.2]]) { const f = CH.figure(S, 'civilian', x, z, { pose, ry, outfit: 'casual' }); field.add(f.isObject3D ? f : f.group || f.root, { heavy: .2, spin: .16 }); }
      run.push(field);
    }
    k.finish(S, true).forEach(m => { if (m.material === M.iron) m.castShadow = true; }); await K.slice();
    key.position.set(4, 10.8, 9); key.shadow.camera.far = 40;   // under the roof
    const update = t => run.forEach(o => o.update(t)); S.prison = { field, update }; S.still = q.get('t') ? +q.get('t') : 20; S.stillFrom = S.still; if (!K.still) S.t = S.still; update(S.still); S.up(update);
    S.cam = set.spots[spot] || set.cam; if (innerWidth < innerHeight * .8) S.cam = { ...S.cam, fov: Math.min(82, S.cam.fov * 1.4) }; S.camPlanned = true; S.swing = S.spin = 0; S.maxPolar = 2.6; S.camFloor = .4; S.dist = [1, 30];
  }
  window.PRISON_TEST = { SETS, set: SETS.parts, spot: '' };
  SC.prisonKitTest = { at: [40.7128, -74.006], r: 600, sky: 0, bare: true, away: true, beyond: true, noClear: true, build };
})();
