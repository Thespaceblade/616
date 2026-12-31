// 616 | The House Party Protocol, Iron Man 3 (2013): J.A.R.V.I.S. brings Tony Stark's armors in over the Norco, an oil tanker at a container port, by night.
// The suits and people are the slots of scenes/house-party-suits.js. The marks near the camera are the library's own (core/armor-party.js); for a mark
// nobody has built, only its thruster light is seen, far off. President Ellis hangs in the Iron Patriot.
// THE MOMENT (chosen by Jason): the suits have come and surround Tony Stark and James Rhodes on the elevated walkway, facing them, two standing on it and
// nine in the air, while the lights of the others fill the sky over the tanker.
//
// WHAT IS KNOWN
//   the fight     Killian takes President Ellis to a damaged, impounded oil tanker; Stark and Rhodes go in, and the suits come to help them (Wikipedia, Iron
//                 Man 3). It is a seaport by night with cranes, a yard of containers and buildings, most of it made by Weta Digital on a computer.
//   filmed        at the Port of Wilmington, North Carolina, in August 2012, and on a stage (Wikipedia; WECT; The Location Guide).
//   36 suits      see scenes/house-party-suits.js for the count, the names and every link.
// WHAT IS JUDGED OR ONLY REPORTED
//   the ship      its name, Norco, and its owner, Roxxon, come from search results on pages that could not be opened.
//   the place     NO SOURCE FOUND PUTS THIS PORT IN MIAMI; they say a container terminal, or an east coast port, "probably near Miami". Miami is sure
//                 only for the Mandarin's house. The scene stands at PortMiami's place on the globe, 25.774 N, 80.170 W, and is not a survey of it.
//   true to it    a cargo quay on the south side of its island, water to the south; super post-Panamax cranes, with the reach its tariff gives (core/port.js); downtown to the
//                 west; the lamps of a causeway to the north. Everything else (how many cranes, where the stacks, sheds and tanks are, a tanker at a
//                 container berth, the skyline's towers) is this scene's own.
//   the time      Christmas 2012: the year from Marvel's timeline as the press reports it, the season from Wikipedia; day and hour are judged.
//   the staging   the ring of suits, where each of them stops, which way they come (from the west: California), the fires and the damage. No frame of the film was copied.
//
// The parts are elsewhere: core/port.js (cranes, containers, ships, works, light), core/armada.js (the arrival), K.fx.billows (fire and smoke),
// core/destruction.js (the broken shed). ?at=<seconds> holds a moment, ?still=0 runs it (the arrival is over at 17 s and begins again at 40 s).
//   SC.houseParty.spots: the cameras; the first two are the event's viewpoints. HOUSE_PARTY_SET: numbers other scenes or a test may change.
(() => {
  'use strict';
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI, H = HOUSE_PARTY, { rng } = K, lerp = (a, b, u) => a + (b - a) * u;
  const SET = window.HOUSE_PARTY_SET = { fire: 1, smoke: 1, damage: .55, wind: [-26, -14], still: 11.7, loop: 40, stream: { spread: -110, rise: 62 }, ...(window.HOUSE_PARTY_SET || {}) }, WATER = -2.5, DECK = 9.6, NORCO = { x: -25, z: 21.5 };
  const POINTS = [
    { id: '', name: 'The armors surround them', p: [82, 12.6, -56.3], t: [80.9, 12.25, -43.2], fov: 56, tall: { p: [81.2, 12.6, -56.3], t: [79.8, 12.35, -43.2], fov: 66 } },
    { id: 'ellis', name: 'President Ellis on the crane', p: [51.5, 19.2, 40], t: [38, 17.6, 29.5], fov: 48, orbit: { az: [-.7, .7], dist: [.5, 1.5], polar: [.9, PI * .54] } },
    // for dev/houseparty.html only
    { id: 'tanker', name: 'Over the tanker', p: [76, 16.2, 55.5], t: [38.5, 15.6, 28], fov: 47 },
    { id: 'port', name: 'The whole port', p: [212, 118, 236], t: [-60, 40, -58], fov: 50 },
    { id: 'deck', name: 'On the tanker', p: [44, 14.5, 32], t: [-70, 19, 16], fov: 58 },
    { id: 'yard', name: 'Under the walkway', p: [3.4, 1.8, -52], t: [-60, 16, 8], fov: 62 },
    { id: 'quay', name: 'Along the quay', p: [118, 5, -14], t: [-60, 24, -6], fov: 52 },
    { id: 'works', name: 'Tanks and pipework', p: [172, 13, -20], t: [246, 6, -92], fov: 58 },
    { id: 'shed', name: 'The broken shed', p: [62, 9, -196], t: [26, 5, -236], fov: 54 },
  ];

  // ---------------------------------------------------------------- the port
  function port(S, M, L, lite) {
    const R = rng(2013), glow = [], lit = (list, size, c) => { for (const p of list) glow.push([...p, size, c]); }, WARM = '#ffd9a4', COOL = '#dbe8ff';
    PORT.quay(S, M, { x0: -470, x1: 330, z1: -300, water: WATER });
    // cranes on the rails: two at work over the tanker and two over the next ship, one with bare ropes over the foredeck (Ellis's place), two with their booms up
    const RAIL = -3.2, down = [[-122, 0, RAIL], [-32, 0, RAIL], [-250, 0, RAIL], [-345, 0, RAIL]], up = [[116, 0, RAIL], [180, 0, RAIL]], bare = [[42, 0, RAIL]];
    for (const [places, o] of [[down, { load: true, trolley: 22 }], [up, { up: true }], [bare, { load: 20.4, trolley: 36.2 }]]) { const r = PORT.repeat(S, M, k => PORT.crane(k, M, o), places, 'Quay crane'); for (const p of r.info.lamps) lit(r.at(p), 5.5, COOL); for (const [x] of places) L.add([x, 40, o.up ? -14 : 12], 78, .85, COOL); }
    // the yard: blocks of stacks with roads between, yard cranes over two of them, masts
    const list = [...PORT.stacks({ x: -190, z: -58, bays: 14, rows: 9, high: 5, R, fix: [[13, 5, 4], [10, 6, 5]] }), ...PORT.stacks({ x: 12, z: -58, bays: 11, rows: 9, high: 5, R, fix: [[2, 4, 5], [0, 0, 1], [1, 0, 2]] }), ...PORT.stacks({ x: -190, z: -106, bays: 14, rows: 9, high: 6, R }), ...PORT.stacks({ x: 12, z: -106, bays: 11, rows: 9, high: 5, R }), ...PORT.stacks({ x: -190, z: -156, bays: 26, rows: 9, high: 5, R, lean: .56 }), ...PORT.stacks({ x: -440, z: -58, bays: 16, rows: 9, high: 5, R }), ...PORT.stacks({ x: -440, z: -110, bays: 16, rows: 16, high: 5, R })];
    // thrown about by the blasts: a few on the apron, one leaning on its stack
    list.push([46, 1.35, -20, 12.19, .7, PORT.PAINT[3]], [66.5, 1.3, -24.4, 12.19, -.25, PORT.PAINT[0]], [50.5, 3.6, -23.5, 12.19, .28, PORT.PAINT[11], .12, .1], [36, 2.9, -51.5, 12.19, .16, PORT.PAINT[4], -.62, 0], [-96, 1.4, -46.5, 6.06, 1.1, PORT.PAINT[6], 0, .05]);
    PORT.containers(S, M, list);
    { const r = PORT.repeat(S, M, k => PORT.yardCrane(k, M), [[-150, 0, -69.5], [-57, 0, -117.5], [92, 0, -69.5]], 'Yard crane'); for (const p of r.info.lamps) lit(r.at(p), 5, WARM); }
    const k = K.kit({ to: S, merge: true });
    for (const x of [-205, -108, -3, 100, 178]) for (const z of [-53.5, -150]) { const p = PORT.mast(k, M, x, z, 31); glow.push([...p, 20, WARM]); L.add([p[0], p[1] - 1, p[2]], 96, 1.5, '#ffe0b0'); }
    const w = PORT.walkway(k, M, { x0: -118, x1: 122, z: -47.6, gone: [20, 40] }); lit(w.lamps, 4, WARM); for (const i of [1, 6]) if (w.lamps[i]) L.add(w.lamps[i], 26, 1.1, '#ffdcae');
    // the two broken ends of the walk hang down
    for (const [x, s] of [[20, 1], [40, -1]]) for (let i = 0; i < 3; i++) { const a = [x + s * i * 2.4, 9.5 - i * i * .9, -47.6], b = [x + s * (i + 1) * 2.4, 9.5 - (i + 1) * (i + 1) * .9, -47.6 + i * .3]; k.rod(K.kit.shape.cube, M.dull, '#4d5458', a, b, 2.3, .1); for (const e of [-1.2, 1.2]) k.rod(K.kit.shape.cube, M.steel, '#7a6a50', [a[0], a[1] - .2, a[2] + e], [b[0], b[1] - .2, b[2] + e], .2); }
    for (const [x, z, wd, d, doors] of [[-150, -236, 86, 40, 6], [-46, -236, 74, 36, 5], [126, -240, 90, 40, 6], [-330, -262, 120, 40, 8]]) lit(PORT.shed(k, M, { x, z, w: wd, d, doors, R, col: ['#8d9490', '#a39c8c', '#7f8c94'][R() * 3 | 0] }).lamps, 5, WARM);
    L.add([-46, 9, -212], 60, 1, '#ffdcae'); L.add([126, 9, -214], 60, 1, '#ffdcae');
    // tanks and pipework at the east end, and the line that feeds the quay
    for (const [x, z, r, h] of [[222, -70, 13, 14], [256, -72, 13, 14], [224, -108, 14, 13], [262, -112, 15, 15], [300, -84, 12, 12]]) PORT.tank(k, M, { x, z, r, h }); PORT.pipes(k, M, [[205, 5, -130], [205, 5, -44]], 5); PORT.pipes(k, M, [[205, 5, -44], [120, 5, -44]], 5); PORT.pipes(k, M, [[205, 3.2, -90], [300, 3.2, -90]], 4); { const p = PORT.mast(k, M, 205, -36, 24); glow.push([...p, 16, WARM]); L.add([p[0] + 8, 24, p[2] - 10], 90, 1.4, '#ffe0b0'); }
    for (const [x, y, z] of [[209, 6.6, -60], [209, 6.6, -90], [240, 16, -70], [243, 15, -110]]) { k.put(K.kit.shape.cube, M.lit, '#fff', x, y, z, .5, .2, .5); glow.push([x, y, z, 5, WARM]); }
    const parts = k.finish(S); for (const m of parts) { m.userData.noContact = true; m.name = 'Port works'; }
    // ships
    const norco = PORT.tanker(S, M, { ...NORCO, name: 'NORCO', deck: DECK, water: WATER, R: rng(77) }); lit(norco.lamps, 7, WARM); L.add([-92, 27, 21], 80, 1.25, '#ffe2b8'); L.add([1, 21, 15], 48, 1, '#ffe2b8'); L.add([44, 21, 15], 48, .9, '#ffe2b8');
    if (!lite) PORT.boxship(S, M, { x: -330, z: 21, water: WATER, R: rng(6) });
    // vehicles left where they stood
    const F = window.CARS?.of(S); if (F) { for (const [t, x, z, ry, col] of [['pickup', 88, -28, 1.2, '#c9c6bd'], ['van', 97, -18, -.5, '#d6d3ca'], ['suv', -30, -42, 1.6, '#1b1e22'], ['suv', -38, -42, 1.55, '#1b1e22'], ['pickup', -150, -40, 1.7, '#8f8f8a']]) F.add(t, { x, y: 0, z, ry, col, lit: x > 80 ? 1 : 0, dirt: .2 }); F.flush?.(); }
    return { glow, norco };
  }

  // Far off: downtown to the west, its shore, the causeway to the north. Towers by the rule of a skyline, not by survey.
  function far(S, glow, lite) {
    const R = rng(305), tw = []; for (let i = 0; i < (lite ? 60 : 120); i++) { const u = R(), z = lerp(-1700, 420, u), mid = Math.exp(-Math.pow((z + 520) / 520, 2)), h = 32 + R() * 70 + mid * R() * 160; tw.push([-2350 - R() * 900, z, 26 + R() * 30, 26 + R() * 30, h, R() < .5 ? 0 : 1]); } for (let i = 0; i < 26; i++) tw.push([-700 + R() * 2600, -1900 - R() * 500, 24 + R() * 40, 24 + R() * 30, 20 + R() * 60, 1]); PORT.skyline(S, tw, .8);
    const g = new T.PlaneGeometry(1500, 3600); g.rotateX(-PI / 2); const m = new T.Mesh(g, K.mat({ color: '#15181b', roughness: 1 })); m.position.set(-2980, -1.2, -500); m.name = 'Mainland'; m.userData.noContact = true; S.add(m);
    for (let i = 0; i < 90; i++) glow.push([-2235 - R() * 30, 5 + R() * 6, -2200 + i * 34, 22, i % 3 ? '#ffc98a' : '#e6eeff']); for (let i = 0; i < 64; i++) glow.push([-2200 + i * 62, 13 + 10 * Math.exp(-Math.pow((i - 12) / 5, 2)), -690 - i * 5, 17, '#ffd09a']);
  }

  // ---------------------------------------------------------------- fire and damage
  const FIRES = [   // where, how wide and deep, how high, how large its smoke
    { at: [4, DECK + .4, 27], w: 6, d: 4, h: 11, smoke: 1.25, lamp: 10 }, { at: [66, .3, -22], w: 4, d: 3, h: 6, smoke: .45, lamp: 4.5 }, { at: [-104, 12.6, -64], w: 5, d: 2.4, h: 5.5, smoke: .8 },
    { at: [-66, DECK + .3, 33], w: 2.4, d: 2, h: 3.6, smoke: .35 }, { at: [30, .3, -46.5], w: 3.4, d: 2, h: 4, smoke: .45 }, { at: [22, 2, -226], w: 9, d: 4, h: 8, smoke: .9 }, { at: [-196, .3, -30], w: 3, d: 3, h: 4.5, smoke: .55 }];
  function burn(S, L, A, lite) {
    const E = K.fx.billows.emitters(lite ? .5 : 1), full = K.fx.billows.emitters(1), list = [], [wx, wz] = SET.wind;
    for (const f of FIRES) { const k = f.smoke * SET.smoke, [x, y, z] = f.at; list.push(full.flame(f.at, f.w, f.d, f.h * SET.fire, 15 * f.h * f.w / 14 | 0, 2.2)); const e = E.plume([x, y + f.h * .5, z], [wx * k * 1.6, 62 * k, wz * k * 1.6], f.w * .9, 19 * k, 26 + 34 * k | 0, { life: 13, hot: .1, tone: .07, pale: .2, a: .6 }); list.push(A.smoke({ n: e.n, at(o, i, t) { e.at(o, i, t); o.lamp = Math.max(0, .75 - Math.max(0, o.p[1] - y) / (26 * k + 6)); } }, 30, .25)); }
    // one blast as the first of them come in: where the walkway broke
    list.push(E.burst([30, 7, -46], 7, 26, { every: SET.loop, t0: SET.still - 1.5, to: [.1, .5, .1] }));
    for (const f of FIRES) if (f.lamp) { const l = K.lamp('fire', '#ff8a3a', f.lamp * SET.fire, 105, 1.25); l.position.set(f.at[0], f.at[1] + f.h * .6, f.at[2] + 3); l.name = 'Fire'; S.add(l); }
    // one floodlight that is real, behind the two men on the walkway: it shows the fronts of the suits round them. Four real lights in all: this one, the one below and two fires
    { const l = K.lamp('work', '#e6eeff', 2.6, 60, 1.2); l.position.set(94, 27, -66); l.name = 'Yard floodlight'; S.add(l); }
    // and one on the crane over the foredeck, for whoever hangs there
    { const l = K.lamp('work', '#e6eeff', 2.2, 34, 1.2); l.position.set(57, 29, 41); l.name = 'Crane floodlight'; S.add(l); }
    for (const f of FIRES) if (!f.lamp) L.add([f.at[0], f.at[1] + 3, f.at[2]], f.w > 5 ? 52 : 34, 1.3 * SET.fire, '#ff8c3c');
    K.fx.billows.play(S, list, { fire: '#ff9a4c', name: 'Fire and smoke', flame: 1.1 }); K.fx.blooms(S.scene || S, FIRES.map(f => [f.at[0], f.at[1] + f.h * .4, f.at[2]]), '#ff7a2c', 34, .34);
  }
  function damage(S, M, L) {
    // a shed with its corner blown out; what has come down lies before it
    const B = RUIN.structure(S, { name: 'Broken shed', hits: [{ at: [18, 5, -218], r: 22 }], seed: 14, ground: 0 }), wall = K.surface('steelwork', { own: true, color: '#8d9490', side: T.DoubleSide }), roof = K.surface('steelwork', { own: true, color: '#5c6468', side: T.DoubleSide }); L.on(wall); L.on(roof);
    B.wall(wall, { a: [-6, -218], b: [62, -218], y0: 0, y1: 11, thick: .25, cell: 3.2, hold: .45 }); B.wall(wall, { a: [-6, -254], b: [-6, -218], y0: 0, y1: 11, thick: .25, cell: 3.6, hold: .5 }); B.wall(wall, { a: [62, -218], b: [62, -254], y0: 0, y1: 11, thick: .25, cell: 4, hold: .6 }); B.panel(roof, [[-7, 11, -217], [63, 11, -217], [63, 14, -236], [-7, 14, -236]], { thick: .2, cell: 4, hold: .4, fall: 'down' }); B.panel(roof, [[-7, 14, -236], [63, 14, -236], [63, 11, -255], [-7, 11, -255]], { thick: .2, cell: 5, hold: .6, fall: 'down' });
    B.finish(); B.set(SET.damage); RUIN.rubble(S, [{ at: [30, -44], r: 7, n: 46, h: 1.1 }, { at: [52, -30], r: 6, n: 26, h: .7 }], { ground: 0, seed: 5 });
    // the tanker's side: a plate torn open above the water, burnt round it
    const pic = K.tex(K.cv(512, 256, g => { const R = rng(8); g.clearRect(0, 0, 512, 256); for (let i = 0; i < 90; i++) { const a = R() * 6.28, d = R(), x = 256 + Math.cos(a) * d * 200, y = 128 + Math.sin(a) * d * 95, r = 14 + R() * 44, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(10,8,7,${.5 * (1 - d * .7)})`); q.addColorStop(1, 'rgba(10,8,7,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
      const P = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = .55 + R() * .45; P.push([256 + Math.cos(a) * 118 * r, 128 + Math.sin(a) * 50 * r]); } g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = '#020202'; g.fill(); g.strokeStyle = '#8b8079'; g.lineWidth = 3; g.stroke(); }), true);
    const e = new T.Mesh(new T.PlaneGeometry(26, 9), K.mat({ map: pic, transparent: true, depthWrite: false, roughness: .9, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); e.position.set(6, 3.6, NORCO.z + 18.08); e.name = 'Torn plate'; e.userData.noContact = true; S.add(e);
  }

  // ---------------------------------------------------------------- the suits
  // What fills a slot: a suit of the library, a model file, or nothing. HOUSE_PARTY_TEST = { file } fills them all with one plain rig (dev page only).
  async function fill(S, row) {
    const test = window.HOUSE_PARTY_TEST, file = test?.file || row.file, scale = test ? 1 : row.scale || 1; if (!file && !row.suit) return null;
    try {
      if (file) {   // the reader throws when a joint is missing: caught below. It sizes the flames by its own slot's scale, so that is put right for this one's
        const g = await GLB.load(file); g.scale.setScalar(scale); g.updateMatrixWorld(true); const box = new T.Box3().setFromObject(g), tall = box.max.y - box.min.y; if (!(tall > 1.5 && tall < 3.5)) console.warn(`House Party: ${file} is ${tall.toFixed(2)} m tall; is it in metres?`);
        const r = MALIBU_ARMOR.rigged(g); for (const j of r.jets) j.size *= (MALIBU_ARMOR.scale || 1) / scale; return { ...r, key: file };
      }
      const fig = ARMOR.figure(S, row.suit), r = fig.rig, jets = []; ['right', 'left'].forEach((n, side) => { const on = fig.getObjectByName('thruster_' + n); if (on) jets.push({ on, from: r.knees[side], dir: [0, -1, 0], like: 'boot', side, size: 1 }); }); r.hands.forEach((on, palm) => jets.push({ on, palm, like: 'palm', size: 1 })); return { fig, jets, key: row.suit };
    } catch (e) { console.error(`House Party: Mark ${row.mark} (${file || row.suit}) ${e.message}. The slot stays empty.`); return null; }
  }
  // the suits in the ring look at the two men in its middle, each turned a little its own way
  const RING = [80, 9.6, -47.2];
  const towards = (at, eye, i) => { const a = Math.atan2(eye[0] - at[0], eye[2] - at[2]) + Math.sin(i * 2.1) * .3; return [Math.sin(a), Math.cos(a)]; };
  // whoever hangs from the crane at x = 42: from the ends of its four ropes, two cables to each wrist
  function sling(S, M, f) { f.updateMatrixWorld(true); const k = K.kit({ to: S, merge: true }), at = V(); f.rig.hands.forEach(h => { h.getWorldPosition(at); for (const q of [-1, 1]) k.rod(K.kit.shape.cube, M.rope, '#fff', [42 + Math.sign(at.x - 42 || 1) * 1.9, 22.6, 33 + q * .8], at.toArray(), .05); }); for (const m of k.finish(S)) { m.userData.noContact = true; m.name = 'Cables'; } }
  async function build(S) {
    const pause = SC._h.pause, q = new URLSearchParams(location.search), lite = window.LOOK ? LOOK.state.tier !== 'full' : innerWidth < 760, tall = innerWidth < innerHeight * .8; S.anchors = S.anchors || {};
    LOOK.start(S, 'houseParty', { size: 240, at: [-20, 0, -20] }); await pause();
    const L = PORT.light(), M = PORT.mats(L); LOOK.wet?.(M.yard, .8);
    const c = POINTS[0], view = tall ? c.tall : c, hold = q.has('at') ? +q.get('at') : SET.still; S.cam = { p: view.p, t: view.t, fov: view.fov }; S.still = hold; S.stillFrom = hold;
    const { glow } = port(S, M, L, lite); await pause(); far(S, glow, lite); PORT.glows(S, glow, .42); await pause();
    K.water(S, { kind: 'harbour', y: WATER, x: -400, z: 200, w: 9000, d: 9000, night: true, land: (x, z) => x > -470 && x < 330 && z < 0 && z > -300, size: lite ? 512 : 1024 });
    damage(S, M, L); await pause();
    // who flies: a stream for each lane, each suit in its order of arrival
    const rows = H.SUITS.filter(s => s.t != null).sort((a, b) => a.t - b.t), seen = {}, slots = []; for (const s of rows) { const file = seen[s.lane] = (seen[s.lane] ?? -1) + 1; slots.push({ row: s, end: s.end, path: ARMADA.route({ ...s, file }, SET.stream), face: s.face || towards(s.to, RING, slots.length), fill: await fill(S, s) }); }
    const metal = L.on(K.mat({ vertexColors: true, roughness: .38, metalness: .55 }));   // the copies of the suits take the light of the work lamps too
    const surface = (x, z) => x > -470 && x < 330 && z < 0 && z > -300 ? 0 : Math.abs(x - NORCO.x) < 100 && Math.abs(z - NORCO.z) < 17 ? [DECK, Math.max(2, 18 - Math.abs(z - NORCO.z))] : z > 0 || x < -470 ? WATER : null;
    const A = S.armada = ARMADA.build(S, slots, { ground: surface, whole: lite ? 1 : 3, steps: lite ? 22 : 34, glow: 1.1, paint: metal }); burn(S, L, A, lite);
    S.up(t => A.at(K.still && t <= hold ? t : t % SET.loop)); const was = S.cull; S.cull = cam => { was?.(cam); A.eye(cam); };
    // people: nothing is drawn for a slot without a figure
    for (const [id, p] of Object.entries(H.PEOPLE)) if (p.figure && p.at) { const f = p.figure(S, p); if (!f) continue; f.position.set(...p.at); f.rotation.y = p.face; f.name = p.name; S.add(f); S.anchors[id] = f; if (p.up && f.rig?.head) f.rig.head.rotation.x -= p.up; if (p.hung) sling(S, M, f); }
    S.camPlanned = true; S.swing = 0; S.near = .4; S.far = 7000; S.maxPolar = 1.76; S.camFloor = 11; S.blocked = (x, y, z) => z < -56.5 && z > -160 && x > 5 && x < 160 && y < 13.8;   /* the container stacks behind the walkway */ S.shadowSpan = 190; S.orbit = { az: [-1.5, 1.5], dist: [.45, 2.2], polar: [.72, 1.7] };   // it turns about the ring, not about the ship
    S.label('The Norco', NORCO.x + 60, DECK + 16, NORCO.z); S.label('Cargo quay', 110, 12, -20); S.label('Container yard', -110, 26, -80); S.label('Tanks', 245, 22, -90);
    await pause(true); SC._h.batchScene(S);
  }
  SC.houseParty = { at: [25.774, -80.17], r: 900, sky: 0, bare: true, away: true, noClear: true, build };
  SC.houseParty.points = () => POINTS.slice(0, 2).map(({ tall, ...p }) => p.id ? p : { id: '', name: p.name }); SC.houseParty.spots = POINTS;
})();
