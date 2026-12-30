// 616 | core/flight.js on its own, for dev/malibu.html#poses: a plain figure and the armor slot's test rig in the same poses, and each on a path of
// its own, fast enough to reach the cruise. ?fig=<kind> puts any figure of CH.kinds in the rig's place.
(() => {
  const T = THREE, q = new URLSearchParams(location.search), kind = q.get('fig');
  SC.flightPoses = { at: [34, -118.8], r: 100, sky: 0, bare: true, away: true, noClear: true, async build(S) {
    const pre = { tod: 'night', weather: 'clear', sky: { top: '#03050b', mid: '#1a2333', bot: '#0b0f16', stars: 1, fog: '#141c2b', near: 60, far: 400 }, li: { sky: '#8fa3cc', ground: '#39343a', hemi: 1, sunCol: '#dfe6ff', sun: .6, dir: [.3, .6, .5] } };
    S._pre = pre; S.lookAs = 'night'; K.sky(S, pre.sky); K.lights(S, { ...pre.li, size: 40 }); S.exposure = 1.1;
    const floor = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: '#4a4f58', roughness: .7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
    const make = { one: () => CH.figure(S, 'civilian', 3, 1, { pose: 'stand', outfit: 'casual', lod: 2 }), other: async () => { if (kind) return { fig: CH.figure(S, kind, 0, 0, { pose: 'stand', lod: 2 }) }; window.MALIBU_ARMOR_TEST = { file: 'dev/malibu-test-rig.glb' }; return MALIBU_ARMOR.place(S); } }, two = async who => { const r = await make[who](), f = r.fig || r; f.traverse(o => { o.castShadow = false; if (o.isPointLight) o.visible = false; }); return [f, r.jets ? { jets: r.jets } : {}]; }, cool = { core: '#eaf6ff', edge: '#4aa8ff' }, fliers = [];
    for (const [i, name] of Object.keys(FLIGHT.POSES).entries()) for (const [row, who] of ['one', 'other'].entries()) {
      const [fig, own] = await two(who);
      const p = [(i - 2) * 2.7, 2.1, row * -3.4], still = FLIGHT.path([{ t: 0, p, still: 1 }, { t: 1, p, still: 1 }], { loop: true });
      fliers.push(FLIGHT.flier(S, fig, { path: still, face: [.55, 1], pose: () => ({ [name]: 1 }), trail: false, light: i === 2 ? { strength: 2, range: 12 } : false, ground: () => 0, jets: { boots: 1, palms: 1 }, ...own, ...(row ? cool : {}) }));
      if (!row) S.label(name, p[0], 3.6, p[2]);
    }
    for (const [who, lag, tint] of [['one', 0, {}], ['other', 3.2, cool]]) { const [fig, own] = await two(who), path = FLIGHT.path([[0, -21, 7, -22], [.9, -11, 10, -33], [1.9, 8, 10.4, -35], [2.9, 21, 8, -24], [3.9, 9, 6, -15], [4.9, -9, 6, -14], [5.8, -21, 7, -22]].map(([t, ...p]) => ({ t, p })), { loop: true }); const at = path.at, vel = path.vel, acc = path.acc; fliers.push(FLIGHT.flier(S, fig, { path: { ...path, at: (t, o) => at(t + lag, o), vel: (t, o) => vel(t + lag, o), acc: (t, o) => acc(t + lag, o) }, pose: null, trail: { life: 1.1, width: .08 }, ...own, ...tint })); }
    S.up(t => fliers.forEach(f => f.at(t))); S.still = S.stillFrom = q.has('at') ? +q.get('at') : 3; S.fliers = fliers;
    S.cam = { p: [0, 3.2, 13], t: [0, 3.3, -3], fov: 48 }; S.camPlanned = true; S.swing = 0; S.near = .1; S.far = 1500; S.maxPolar = 1.7; S.orbit = { az: [-1.2, 1.2], dist: [.3, 2], polar: [.7, 1.68] };
  } };
})();
