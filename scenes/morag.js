// 616 | Morag (Guardians of the Galaxy, 2014): a world whose sea has gone. Pointed wet rock, arches, pools, geysers and rain, a dead people's temple at the
// valley's head, and the hall inside it. This file is the PLACE; the event on it (Peter Quill and the Orb) is scenes/morag-event.js, all of it empty places so far.
// No pin and no entry in pages/data.js yet. It opens on dev/morag.html.
//
// Files: morag-land.js (heights, rocks, arches), morag-ruins.js (what was built), morag-event.js (the empty places), and this one (what stands where, air, light,
// cameras). Terrain, sky, cloud, geysers and the way down from space are the kit's: core/cosmos.js and core/cosmos-land.js.
//
// SOURCES are in docs/guardians-2014.md. From them: wet dark ground under a vivid sky; pointed "angry" rocks and giant arches; rain, wind, steam and many
// geysers; a neutral palette outside, gold, blue and green inside; caves and a river under the ground.
// JUDGED: every size and distance; the valley; how the sky's colours lie; how much of the ruins still stands; the hall's plan and its lamps' places.
//
//   MORAG.layout = { set: { ... }, arches: [...], geysers: [...] }     before the scene is built: what should differ from MORAG.LAYOUT()
//     set      seed, rain (0 or 1), steam 0..2, ruins (false: the land alone), rocks 0..2 (how many)
//     arches   [{ x, z, ry, span, rise, thick, deep, seed, y }]       geysers  [{ x, z, height, width, every, last, start }]
//   MORAG.event = false      the place without its event layer        MORAG.view = 'main' | 'vault'       which of the two is built
//   Once it is built: S.morag = { ground(x, z), slots, layout, view }
window.MORAG = window.MORAG || {};
(() => {
  'use strict';
  const T = THREE, LAND = MORAG_LAND, RUIN = MORAG_RUINS, { PI, sin, cos, hypot, abs, max, min, sqrt } = Math, TAU = PI * 2, [TX, TZ] = LAND.TEMPLE;
  const LAYOUT = () => ({
    set: { seed: 1, rain: 1, steam: 1, ruins: true, rocks: 1 },
    arches: [
      { x: 14, z: -205, ry: .12, span: 142, rise: 92, thick: 21, deep: 30, seed: 2 }, { x: -92, z: -318, ry: -.5, span: 84, rise: 66, thick: 15, deep: 20, seed: 5 },
      { x: 210, z: -760, ry: .4, span: 300, rise: 230, thick: 52, deep: 70, seed: 7, y: 40 }, { x: -120, z: 250, ry: .3, span: 150, rise: 104, thick: 25, deep: 34, seed: 11 },
    ],
    geysers: [{ x: -52, z: -66, height: 46, width: 4, every: 17, last: 8, start: 3 }, { x: 60, z: -128, height: 62, width: 5, every: 23, last: 9, start: 9 }, { x: -34, z: -232, height: 54, width: 4.5, every: 19, last: 8, start: 0 },
      { x: 46, z: -330, height: 70, width: 5, every: 29, last: 11, start: 5 }, { x: 52, z: 120, height: 58, width: 5, every: 21, last: 9, start: 6 }, { x: -190, z: -420, height: 96, width: 8, every: 31, last: 12, start: 2 }],
  });
  const VIEWS = {
    main: { name: 'The dead sea', p: [8, 7.5, 62], t: [-40, 15, -72], fov: 48, tall: { fov: 64, t: [-6, 19, -80] } },
    vault: { name: 'Inside the temple', p: [1.6, 2.6, 1.5], t: [-.3, 4.4, -26], fov: 56, tall: { fov: 74 } },
  };
  const lite = () => LOOK.state.tier !== 'full', ROCK = { dark: '#2a2623', mid: '#5b5046', light: '#93826e', soil: '#453c33', scree: '#6a5d50', strata: .85, dip: [.07, .03], band: 11, wet: .46 }, rock = o => COSMOS.rockMaterial({ ...ROCK, ...o });   // one rock for the land and all that stands on it, so its beds run through
  const lay = () => { const D = LAYOUT(), o = window.MORAG.layout || {}; return { set: { ...D.set, ...o.set }, arches: o.arches || D.arches, geysers: o.geysers || D.geysers }; };

  // ------------------------------------------------------------------ outside
  async function valley(S, L, v, pause) {
    const few = lite(), set = L.set, land = LAND.make({ seed: set.seed }), sun = { bearing: 318, height: 17 };
    COSMOS.air(S, { sun: { at: sun, colour: '#ffdcae', key: 2.5 }, fill: { sky: '#a3bcc0', ground: '#6a5a48', k: 1.55 }, top: '#1f5f7c', mid: '#8fc0b4', haze: { color: '#87a6a4', near: 260, far: 5200, haze: .00022, height: 260 }, weather: set.rain ? { kind: 'rain', amount: .75, alpha: .2, wind: [3.4, 1.2] } : 'none', look: 'golden', size: 420, at: [0, 0, -60] });
    COSMOS.clouds(S, { base: 620, cover: .9, scale: 1300, breaks: [{ at: sun, size: 20, soft: .8 }, { at: { bearing: 24, height: 13 }, size: 15, soft: .8 }, { at: { bearing: 170, height: 14 }, size: 16, soft: .8 }], colour: '#7f9793', dark: '#23323a', lit: '#ffd59a', wind: [9, 3], scud: few ? 0 : .6, shadow: .35 });
    await pause();
    const site = (x, z) => max(land.way(x, z), hypot(x - TX, z - TZ - 14) < 46 ? 1 : 0);
    const ground = await COSMOS.terrain(S, { size: 5200, height: land.H, erode: { strength: .55, slope: 1.7, keep: site }, rock: ROCK, rough: 1.25, eye: [v.p[0], v.p[2]], look: 0, water: 0, seed: set.seed });
    const H = ground.heightAt; await pause();
    // what stands in the hollows of the old sea bed
    const sea = K.water(S, { kind: 'pool', y: 0, x: 0, z: -190, w: 760, d: 900, col: '#26393a', mirror: few ? false : { land: (x, z) => H(x, z) > 0, least: .02 } }); if (sea) sea.name = 'Pools'; await pause();

    // ---------- rocks: a few shapes, many places
    const R = K.rng(set.seed * 77 + 9), kinds = [[1, { tall: 2.6, fine: 9 }], [2, { tall: 1.7, fine: 9, lean: .4 }], [3, { tall: 3.4, planes: 9, fine: 9 }], [4, { tall: 1.1, planes: 12, fine: 7 }], [5, { tall: 2.1, planes: 8, fine: 8, lean: .5 }]].map(([s, o]) => ({ g: LAND.fang(s, { ...o, size: 5 }), at: [] })), mat = rock({ water: 0 }), hewn = rock({ strata: .3, wet: .45, water: 0 });
    for (const s of [6, 7, 8]) kinds.push({ g: LAND.fang(s, { tall: .7 + .3 * (s % 3), planes: 9, fine: 4, size: 5 }), at: [] });   // small stones, few faces
    const put = (k, x, z, s, sink = .2) => { if (site(x, z) > .02 && s > .25 || s > .5 && hypot(x - v.p[0], z - v.p[2]) < 14 + 11 * s) return; if (s > 1.2 && z < v.p[2] && z > TZ && abs(x - v.p[0] - (TX - v.p[0]) * (v.p[2] - z) / (v.p[2] - TZ)) < 9 + s * 3 + (v.p[2] - z) * .05) return; /* the sight of the temple stays open */ kinds[k].at.push([x, H(x, z) - s * sink, z, s]); };
    const n = (few ? .45 : 1) * set.rocks;
    for (let i = 0; i < 260 * n; i++) { const z = 200 - R() * 700, side = R() < .5 ? -1 : 1, x = land.mid(z) + side * land.half(z) * (.55 + .75 * R()), s = 1.5 + 8.5 * R() ** 3; put(R() * 5 | 0, x, z, s); for (let q = 0; q < 3; q++) put(R() * 5 | 0, x + (R() - .5) * s * 4, z + (R() - .5) * s * 4, s * (.2 + .35 * R())); }
    for (let i = 0; i < 1500 * n; i++) { const r = 5 + 130 * R() ** 1.5, a = R() * TAU, x = v.p[0] + cos(a) * r, z = v.p[2] - 20 + sin(a) * r; put(5 + (R() * 3 | 0), x, z, .08 + .7 * R() ** 5, .3); }
    for (let i = 0; i < 3200 * n; i++) { const r = 3 + 62 * R() ** 1.3, a = R() * TAU, x = v.p[0] + cos(a) * r, z = v.p[2] - 10 + sin(a) * r; put(5 + (R() * 3 | 0), x, z, .02 + .13 * R() ** 3, .25); }
    const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (const k of kinds) { const m = new T.InstancedMesh(k.g, mat, k.at.length); k.at.forEach(([x, y, z, s], i) => { e.set((R() - .5) * .3, R() * TAU, (R() - .5) * .3); m.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), q.setFromEuler(e), new T.Vector3(s, s * (.8 + .5 * R()), s))); }); m.name = 'Pointed rocks'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = true; S.add(m); }
    await pause();
    const add = (g, name, m = mat) => { const o = new T.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; o.userData.keep = true; S.add(o); return o; };
    for (const a of L.arches) { const o = add(LAND.arch(a.seed, { ...a, fine: few ? 30 : 64 }), 'Arch'); o.position.set(a.x, a.y ?? min(H(a.x - cos(a.ry) * a.span / 2, a.z + sin(a.ry) * a.span / 2), H(a.x + cos(a.ry) * a.span / 2, a.z - sin(a.ry) * a.span / 2), 8) - 2, a.z); o.rotation.y = a.ry; }

    // ---------- what they left: the temple, and along the way to it a road of pillars and the feet of houses
    if (set.ruins) {
      const F = RUIN.heap(); RUIN.front(F, {}); const f = add(F.geometry(), 'Temple front', hewn); f.position.set(TX, .8, TZ);
      const dark = new T.Mesh(new T.PlaneGeometry(13, 24), K.mat.basic({ color: '#050708' })); dark.position.set(TX, 13, TZ - 2.4); dark.name = 'The way in'; S.add(dark);
      const B = RUIN.heap(), Q = K.rng(set.seed * 31 + 4);
      for (let i = 0; i < 17; i++) for (const s of [-1, 1]) { const z = -36 - i * 23, x = land.mid(z) + 7 * sin(z / 31) + s * (11.5 + Q() * 1.5), y = H(x, z), left = Q(); if (y > 9) continue; const h = left < .22 ? 1.2 + Q() * 2 : left < .7 ? 4 + Q() * 4 : 11 + Q() * 2; B.add(RUIN.pillar(h, 1.05, { seed: i * 5 + s, broken: h > 10 ? .1 : .9 }), { x, y: y - .7, z, rx: (Q() - .5) * .16, rz: (Q() - .5) * .2, ry: Q() * 6 }); if (h < 9 && Q() < .7) for (let k = 0; k < 2; k++) { const X = x + s * (2.5 + k * 3), Z = z + (Q() - .5) * 5; B.add(RUIN.pillar(2.4, .95, { seed: i * 9 + k + s, broken: .5 }), { x: X, y: H(X, Z) + .6, z: Z, rx: PI / 2, ry: Q() * 6 }); } }
      for (let i = 0; i < 26; i++) { const z = -60 - Q() * 370, s = Q() < .5 ? -1 : 1, x = land.mid(z) + s * (20 + Q() * max(6, land.half(z) - 28)), y = H(x, z); if (y > 14) continue; const ry = Q() * .5 - .25 + (Q() < .4 ? PI / 2 : 0); RUIN.wall(B, { x, y: y - .8, z, ry, w: 8 + Q() * 12, h: 2.5 + Q() * 6, gone: .35 + Q() * .3, seed: i * 13 + 5 }); if (Q() < .6) RUIN.wall(B, { x: x + cos(ry) * 6, y: y - .8, z: z - sin(ry) * 6 + 4, ry: ry + PI / 2, w: 8, h: 2 + Q() * 4, gone: .5, seed: i * 13 + 9 }); if (i % 4 === 0) await pause(); }
      add(B.geometry(), 'Ruins', hewn);
    }
    await pause();
    COSMOS.geysers(S, { spots: L.geysers.map(g => ({ at: [g.x, max(0, H(g.x, g.z)), g.z], ...g, lean: [.08, .02] })), wind: [5, 1.5], steam: set.steam, colour: '#e3ebe6' });
    // steam and spray that hang in the hollows
    const puffs = []; for (let i = 0; i < (few ? 24 : 64) * set.steam; i++) { const z = 60 - R() * 620, x = land.mid(z) + (R() - .5) * 2.2 * land.half(z), s = 22 + 46 * R(); if (hypot(x - v.p[0], z - v.p[2]) < 55) continue; puffs.push({ p: [x, max(0, H(x, z)) + s * .12, z], s, c: [.50, .56, .55], a: .05 + .07 * R(), heat: 0 }); } if (puffs.length) K.fx.billows(S, puffs, { name: 'Steam', relief: .3, order: 4 });
    COSMOS.approach(S, { mid: .5, veil: .07, planet: { surface: { like: 'rock', seaLevel: .12, sea: '#26393a', low: '#3a3129', mid: '#66553f', high: '#9a8061', relief: 1.6 }, clouds: { cover: .5, storms: 6, swirl: 1.4, colour: '#b9c0b6' }, air: { colour: '#47767e', thick: .5, haze: .06 }, power: .42, sun }, space: { nebula: 'teal' }, cloud: '#a9bcb6' });
    S.far = 9000; S.orbit = { dist: [.3, 1.5], polar: [.9, 1.66] }; S.maxPolar = 1.66; S.solid = (x, z) => max(0, H(x, z)) + .5; S.shadowSpan = 90;
    return H;
  }

  // ------------------------------------------------------------------ inside: gold lamps low in the rock, blue-green light falling through the broken roof, water along the walls
  async function vault(S, L, v, pause) {
    const few = lite(), LONG = RUIN.LONG; S.lookOwn = S.skyOwn = true; S.lookAs = 'night'; S.scene.background = new T.Color('#04090b'); S.scene.fog = new T.FogExp2('#0b2224', .013); S.exposure = 1.5;
    const top = K.lamp.far('fill', '#8fe0d4', 4.2); top.position.set(9, 46, -LONG + 14); top.target.position.set(0, 0, -LONG + 5); top.castShadow = true; top.shadow.mapSize.setScalar(few ? 1024 : 2048); S.add(top, top.target); S.sunLight = top; S.sunSize = 60;
    const all = K.lamp.round('fill', '#5a9a9c', '#6a4a24', 1.35); S.add(all); S.hemiLight = all;
    const B = RUIN.heap(); RUIN.hall(B, {}); await pause(); const m = new T.Mesh(B.geometry(), rock({ strata: .35, wet: .5, gravel: 0 })); m.name = 'Hall'; m.castShadow = m.receiveShadow = true; m.userData.keep = true; S.add(m); await pause();
    for (const s of [-1, 1]) K.water(S, { kind: 'pool', y: -.75, x: s * 9.6, z: -LONG / 2, w: 6.6, d: LONG + 14, col: '#0d3a3c', mirror: false });
    const bed = new T.Mesh(new T.PlaneGeometry(60, LONG + 40), K.mat({ color: '#1a1512', roughness: .6, metalness: 0 })); bed.rotation.x = -PI / 2; bed.position.set(0, -3, -LONG / 2); S.add(bed);
    const under = new T.Mesh(new T.PlaneGeometry(12.6, LONG + 8), K.mat({ color: '#0d0b09', roughness: .9, metalness: 0 })); under.rotation.x = -PI / 2; under.position.set(0, -.3, -LONG / 2); S.add(under);
    for (const [x, y, z, c, k, r] of [[-8.4, 1.1, -9, '#ffb04a', 2.4, 17], [8.4, 1.3, -21, '#ffb04a', 2.4, 17], [-8.6, 1.1, -34, '#ffa63c', 2.6, 18], [8.2, 1.2, -45, '#ffb04a', 2.4, 17], [0, 9, -LONG + 4, '#66d9ff', 3.2, 26], [0, 3.4, -LONG - 6, '#38c79a', 2.6, 20]]) { const l = K.lamp(c.startsWith('#ff') ? 'lamp' : 'magic', c, k * 2.6, r * 1.35, 1.5); l.position.set(x, y, z); S.add(l); }
    // light standing in the wet air under the hole in the roof
    const puffs = []; for (let i = 0; i < (few ? 14 : 34); i++) { const k = i / 33; puffs.push({ p: [4 - 4 * k + sin(i * 2.4) * 1.6, 24 - 23 * k, -LONG + 10 - 6 * k + cos(i * 1.9) * 1.6], s: 5 + 4 * k, c: [.12, .30, .29], a: .055, heat: 0 }); } K.fx.billows(S, puffs, { name: 'Light in the air', relief: .1, order: 4, sun: new T.Vector3(.2, 1, .1).normalize(), key: '#9ff0e4', sky: '#2f7f80', low: '#4a3a1c' });
    // what the wet stone mirrors in there: dark rock, gold lamps low on both sides, blue-green light from the hole over the far end
    { const r = window.NYC?.renderer; if (r) { const sc = new T.Scene(), g = new T.PMREMGenerator(r), m = K.mat.shader({ side: T.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec3 d; void main() { vec3 v = normalize( d ); vec3 c = mix( vec3( .070, .056, .038 ), vec3( .060, .140, .145 ), smoothstep( -.3, .8, v.y ) ); c += vec3( 1.5, .72, .20 ) * smoothstep( .90, .99, abs( v.x ) ) * smoothstep( .30, .02, abs( v.y + .05 ) ); c += vec3( .7, 1.9, 1.75 ) * smoothstep( .86, .98, dot( v, normalize( vec3( .1, .75, -.8 ) ) ) ); gl_FragColor = vec4( c, 1. ); }' }), b = new T.Mesh(new T.SphereGeometry(20, 32, 16), m); sc.add(b); const t = g.fromScene(sc, 0, .1, 100); S.scene.environment = t.texture; S._sky = { dispose: () => t.dispose(), env: () => t.texture }; g.dispose(); m.dispose(); b.geometry.dispose(); } }
    S.far = 400; S.near = .2; S.nearest = .15; S.orbit = { az: [-1.3, 1.3], dist: [.2, 1.12], polar: [1.0, 1.72] }; S.maxPolar = 1.72; S.camFloor = .6; S.shadowSpan = 24;
    return () => 0;
  }

  async function build(S) {
    const pause = SC._h.pause, L = lay(), spot = VIEWS[window.MORAG.view] ? window.MORAG.view : 'main', tall = innerWidth < innerHeight * .8, v = { ...VIEWS[spot], ...(tall && VIEWS[spot].tall) };
    S.key = 'morag'; S.year = 2014; S.anchors = S.anchors || {}; S.noBatch = true; S.still = S.still ?? 6;
    // the eye stands over the ground the land's own function gives, so that the kit's finest ground is laid there
    const p = [...v.p], t = [...v.t]; if (spot === 'main') { const y = max(0, LAND.make({ seed: L.set.seed }).H(p[0], p[2])); p[1] += y; t[1] += y; } S.cam = { p, t, fov: v.fov }; S.camPlanned = true; S.opening = false;
    const ground = await (spot === 'vault' ? vault : valley)(S, L, v, pause); await pause();
    const slots = window.MORAG_EVENT && window.MORAG.event !== false ? await MORAG_EVENT.lay(S, spot === 'vault' ? 'vault' : 'valley', ground) : {};
    S.morag = { ground, slots, layout: L, view: spot };
  }
  Object.assign(window.MORAG, { LAYOUT, views: Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, v.name])) });
  SC.morag = { at: [0, 0], r: 2600, sky: 0, bare: true, away: true, beyond: true, building: 'Building Morag', still: 6, build };
  SC.morag.points = () => [{ id: '', name: VIEWS.main.name }, { id: 'vault', name: VIEWS.vault.name, stand: k => { window.MORAG.view = k || 'main'; } }];
})();
