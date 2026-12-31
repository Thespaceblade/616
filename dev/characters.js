// 616 | Every character on its own, for dev/characters.html: one of them from any side, several side by side, or one in every pose.
//
//   CHARACTERS.list            who there is: { id, name, group, make(S, x, z, o) -> the figure (or an object that holds it) }
//   CHARACTERS.want            what to show, read from the address by the page: see dev/characters.html
//   CHARACTERS.shown           the figures on stage, once the scene is up; CHARACTERS.stats() counts what they cost
//
// To add a character to the page, add a row to `list`. Rows whose file is not loaded are left out, so the page also runs on older versions
// of the site, which is how the pictures of before are made (tools/look/characters.mjs).
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, q = new URLSearchParams(location.search);
  const kit = (id, name, group, kind = id, own = {}) => ({ id, name, group, make: (S, x, z, o) => CH.figure(S, kind, x, z, { ...own, ...o }) });
  const from = (id, name, group, there, make) => ({ id, name, group, there, make });
  const war = (id, name) => from('cw-' + id, name, 'Civil War', () => window.CIVILWAR?.[id], (S, x, z, o) => CIVILWAR[id](S, x, z, o));
  const list = [
    kit('hulk', 'Hulk', 'Giants'), kit('abomination', 'Abomination', 'Giants'),
    from('redhulk', 'Red Hulk', 'Giants', () => window.BNW, (S, x, z, o) => BNW.redHulk(S, x, z, o)),
    kit('cap', 'Captain America', 'Avengers'), kit('cap-ww2', 'Captain America, 1943', 'Avengers'), kit('ironman', 'Iron Man', 'Avengers'), kit('ironman-mk50', 'Iron Man, Mark L', 'Avengers'),
    kit('thor', 'Thor', 'Avengers'), kit('thor-street', 'Thor, street clothes', 'Avengers'), kit('blackwidow', 'Black Widow', 'Avengers'), kit('hawkeye', 'Hawkeye', 'Avengers'), kit('hawkeye-2021', 'Hawkeye, 2021', 'Avengers'),
    kit('katebishop', 'Kate Bishop', 'Avengers'), kit('falcon', 'Falcon', 'Avengers'), kit('sentry', 'Sentry', 'Avengers'),
    from('bnw-sam', 'Sam Wilson, Captain America', 'Avengers', () => window.BNW, (S, x, z, o) => BNW.sam(S, x, z, o)),
    kit('strange', 'Doctor Strange', 'Masters of the Mystic Arts'), kit('wong', 'Wong', 'Masters of the Mystic Arts'),
    ...[['homecoming', 'Homecoming'], ['homemade', 'homemade'], ['ffh', 'Far From Home'], ['iron', 'Iron Spider'], ['integrated', 'integrated suit'], ['raimi', '2002'], ['tasm', '2012']].map(([k, n]) => kit('spiderman-' + k, 'Spider-Man, ' + n, 'Spider-Man')),
    kit('loki', 'Loki', 'Others'), kit('loki-muzzled', 'Loki, muzzled', 'Others'), kit('loki-suit', 'Loki, suit', 'Others'), kit('docock', 'Doctor Octopus', 'Others'), kit('daredevil', 'Daredevil', 'Others'), kit('bullseye', 'Bullseye', 'Others'), kit('kingpin', 'Kingpin', 'Others'), kit('void', 'The Void', 'Others'),
    from('fury', 'Nick Fury', 'Others', () => window.FURY, (S, x, z, o) => FURY.build(S, { x, z, ...o })),
    from('sersi', 'Sersi, Camden', 'Camden', () => window.CAMDEN, (S, x, z, o) => CAMDEN.sersi(S, x, z, o)), from('sersi-touch', 'Sersi, a hand to the ground', 'Camden', () => window.CAMDEN, (S, x, z, o) => CAMDEN.sersi(S, x, z, { does: 'touch', ...o })), from('sersi-cast', 'Sersi, both arms out', 'Camden', () => window.CAMDEN, (S, x, z, o) => CAMDEN.sersi(S, x, z, { does: 'cast', ...o })),
    from('sprite', 'Sprite, Camden', 'Camden', () => window.CAMDEN, (S, x, z, o) => CAMDEN.sprite(S, x, z, o)), from('dane', 'Dane Whitman, Camden', 'Camden', () => window.CAMDEN, (S, x, z, o) => CAMDEN.dane(S, x, z, o)),
    from('heimdall', 'Heimdall, The Dark World', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.heimdall(S, x, z, o)), from('heimdall-2011', 'Heimdall, 2011', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.heimdall(S, x, z, { film: 2011, ...o })),
    from('einherjar', 'Einherjar guard', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.guard(S, x, z, o)), from('einherjar-many', 'Einherjar guards, the far version', 'Asgard', () => window.ASGARDIANS, (S, x, z) => ASGARDIANS.crowd(S, Array.from({ length: 10 }, (_, i) => ({ x: x + (i % 5 - 2) * 1.3, z: z - (i / 5 | 0) * 1.6, ry: (i % 3 - 1) * .15 })))),
    from('odin', 'Odin, The Dark World', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.odin(S, x, z, o)), from('odin-2011', 'Odin, 2011', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.odin(S, x, z, { film: 2011, ...o })), from('odin-throne', 'Odin on the throne, 2011', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.odin(S, x, z, { film: 2011, helmet: true, ...o })),
    from('sif', 'Sif, The Dark World', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.sif(S, x, z, o)), from('sif-2011', 'Sif, 2011', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.sif(S, x, z, { film: 2011, armed: 'ready', ...o })),
    from('volstagg', 'Volstagg, The Dark World', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.volstagg(S, x, z, o)), from('volstagg-2011', 'Volstagg, 2011', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.volstagg(S, x, z, { film: 2011, armed: 'ready', ...o })),
    from('fandral', 'Fandral, The Dark World', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.fandral(S, x, z, o)), from('fandral-2011', 'Fandral, 2011', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.fandral(S, x, z, { film: 2011, armed: 'ready', ...o })),
    from('hogun', 'Hogun, The Dark World', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.hogun(S, x, z, o)), from('hogun-2011', 'Hogun, 2011', 'Asgard', () => window.ASGARDIANS, (S, x, z, o) => ASGARDIANS.hogun(S, x, z, { film: 2011, armed: 'ready', ...o })),
    from('whiplash', 'Whiplash, Monaco', 'Others', () => window.WHIPLASH, (S, x, z, o) => WHIPLASH.build(S, { x, z, ry: o.ry, joined: false }).root),
    from('mysterio', 'Mysterio', 'Others', () => window.MYSTERIO, (S, x, z, o) => MYSTERIO.figure(S, new THREE.Vector3(x, 0, z), o.ry || 0, { group: true, lean: 0, tilt: 0 })),
    war('wintersoldier', 'Winter Soldier'), war('antman', 'Ant-Man'), war('scarletwitch', 'Scarlet Witch'), war('warmachine', 'War Machine'), war('blackpanther', 'Black Panther'), war('vision', 'Vision'),
    ...[['antman', 'Ant-Man, 2015'], ['scott', 'Scott Lang, own clothes'], ['falcon', 'Falcon, 2015']].map(([k, n]) => from('am-' + k, n, 'Ant-Man', () => window.ANTMAN, (S, x, z, o) => ANTMAN[k](S, x, z, o))),
    ...[['carpenter', {}], ['carpenter-winged', { kind: 'carpenter', winged: true, saddle: true, coat: .35 }], ['carpenter-fly', { kind: 'carpenter', pose: 'fly' }], ['bullet', { coat: .7 }], ['crazy', {}], ['fire', {}]].map(([k, w]) => from('ant-' + k, 'Ant, ' + k.replace('-', ', ') + ' (enlarged)', 'Ant-Man', () => window.ANTS, (S, x, z, o) => ANTS.ant(S, x, z, { kind: k, size: 1.4, ry: o.ry, ...w }))),
    from('am-bare', 'Scott Lang, helmet off', 'Ant-Man', () => window.ANTMAN, (S, x, z, o) => ANTMAN.antman(S, x, z, { helmet: false, ...o })), from('am-folded', 'Falcon, wings folded away', 'Ant-Man', () => window.ANTMAN, (S, x, z, o) => ANTMAN.falcon(S, x, z, { wings: false, ...o })),
    from('ca-steve', 'Steve Rogers, the raid', '1943', () => window.CAST43, (S, x, z, o) => CAST43.steve(S, x, z, o)), from('ca-bucky', 'Bucky Barnes, 1943', '1943', () => window.CAST43, (S, x, z, o) => CAST43.bucky(S, x, z, o)),
    from('ca-prisoner', 'Allied prisoner', '1943', () => window.CAST43, (S, x, z, o) => CAST43.prisoner(S, x, z, { look: 3, ...o })), from('ca-guard', 'Hydra guard', '1943', () => window.CAST43, (S, x, z, o) => CAST43.guard(S, x, z, o)),
    ...[['steve', 'Steve Rogers, stealth suit', {}], ['steve-bare', 'Steve Rogers, no helmet', { cowl: false, shield: 'back' }], ['steve-ship', 'Steve Rogers, painted shield', { paint: 'stealth' }], ['steve-street', 'Steve Rogers, jacket', { suit: 'street' }], ['batroc', 'Batroc'], ['rumlow', 'Brock Rumlow'], ['rollins', 'Jack Rollins'], ['strike', 'STRIKE, lift'], ['strike-vest', 'STRIKE, vest', { look: 1, vest: true }], ['agent', 'S.H.I.E.L.D. agent'], ['bucky', 'Winter Soldier'], ['bucky-mask', 'Winter Soldier, masked', { mask: true }], ['bucky-goggles', 'Winter Soldier, goggles', { mask: true, goggles: true }], ['natasha', 'Natasha Romanoff'], ['sam', 'Sam Wilson'], ['pirate', 'Batroc’s man'], ['pirate-mask', 'Batroc’s man, masked', { look: 1 }]].map(([k, n, own]) => from('ws-' + k, n, 'The Winter Soldier', () => window.WINTER, (S, x, z, o) => WINTER[k.split('-')[0]](S, x, z, { ...own, ...o }))),
    ...[['malekith', 'Malekith'], ['elf', 'Dark Elf soldier'], ['kurse', 'Kurse'], ['jane', 'Jane Foster'], ['selvig', 'Erik Selvig']].map(([k, n]) => from('dw-' + k, n, 'The Dark World', () => window.CASTDW, (S, x, z, o) => CASTDW[k](S, x, z, o))),
    from('dw-mask', 'Malekith, masked', 'The Dark World', () => window.CASTDW, (S, x, z, o) => CASTDW.malekith(S, x, z, { mask: true, ...o })), from('dw-wide', 'Malekith, arms raised', 'The Dark World', () => window.CASTDW, (S, x, z, o) => CASTDW.malekith(S, x, z, { arms: 'wide', ...o })), from('dw-elf-far', 'Dark Elf soldier, light', 'The Dark World', () => window.CASTDW, (S, x, z, o) => CASTDW.elf(S, x, z, { far: true, ...o })),
    ...[['casual', 'casual'], ['tailored', 'suit'], ['student', 'hoodie'], ['crew', 'crew'], ['uniform', 'uniform'], ['tactical', 'tactical'], ['mj', 'MJ']].map(([k, n]) => kit('civ-' + k, 'Civilian, ' + n, 'Civilians', 'civilian', { outfit: k })),
    ...['heroic', 'average', 'slim', 'heavy', 'stocky', 'female', 'child'].map(b => kit('build-' + b, 'Build: ' + b, 'Civilians', 'civilian', { build: b, outfit: b === 'female' ? 'mj' : 'casual', ...(b === 'child' ? { scale: .7 } : {}) })),
    ...['mark3', 'mark4', 'mark5'].map(k => from('suit-' + k, 'Iron Man, ' + k.replace('mark', 'Mark '), 'Armor library', () => window.ARMOR?.SUITS?.[k], (S, x, z, o) => { const f = ARMOR.build(S, k, { x, z, ry: o.ry, ...(ARMOR.POSES?.[o.pose] ? { pose: o.pose } : {}) }); return f.fig || f; })),
  ];
  const POSES = ['stand', 'watch', 'gesture', 'hold', 'walk', 'run', 'fight', 'punch', 'crouch', 'fly', 'hover', 'fall', 'cast', 'throw', 'swing', 'web-pull', 'cling', 'weld', 'shoot-bow'];
  const LIGHT = { day: { hour: 11, weather: 'clear' }, golden: { hour: 18.4, weather: 'clear' }, grey: { hour: 13, weather: 'overcast' }, night: { hour: 23, weather: 'clear' }, fire: { hour: 23, weather: 'clear' } };
  // What the page shows, from its address. who may name several, with commas.
  const want = { who: (q.get('who') || 'hulk').split(','), pose: q.get('pose') || 'stand', light: LIGHT[q.get('light')] ? q.get('light') : 'day', view: q.get('view') || 'body', sheet: q.get('sheet') || '', lod: q.has('lod') ? +q.get('lod') : null, face: q.get('face') || '', t: q.has('t') ? +q.get('t') : .68, az: +(q.get('az') || 0) };
  const when = { at: 'nyc', date: '2026-06-05', ...LIGHT[want.light], ...(want.light === 'night' ? { light: { fill: 1.6 } } : {}) };
  const shown = [], cost = { build: 0, settle: 0 };

  function put(S, id, x, z, o) {
    const row = list.find(r => r.id === id); if (!row || row.there && !row.there()) { console.warn('no character ' + id); return null; }
    const t0 = performance.now(), root = row.make(S, x, z, { ry: o.ry || 0, pose: o.pose || want.pose, ...(q.has('lod') ? { lod: +(want.lod > 0) } : {}) }); cost.build += performance.now() - t0;
    if (window.CH.express && (o.face || want.face)) CH.express(root, o.face || want.face);
    if (!root.parent) S.add(root); let rig = null; root.traverse(c => { if (c.rig && !rig) rig = c.rig; }); shown.push({ id, root, rig, name: row.name }); return root;
  }
  // The box of a figure, by its visible vertices.
  function boxOf(root) { root.updateWorldMatrix(true, true); const b = new T.Box3(); root.traverse(o => { if (o.isMesh && o.visible && o.geometry.attributes.position?.count) b.expandByObject(o, false); }); return b; }

  async function build(S) {
    S.when = when; LOOK.start(S, 'characterStage', { size: 60 });
    const floor = new T.Mesh(new T.CircleGeometry(90, 64).rotateX(-PI / 2), K.mat({ color: '#77746e', roughness: .92 })); floor.receiveShadow = true; S.add(floor);
    const line = new T.GridHelper(20, 20, '#5b5954', '#686560'); line.position.y = .002; S.add(line);
    if (want.light === 'fire') { for (const [x, z, k] of [[-2.6, 2.2, 7], [3.2, -1.6, 5]]) { const l = new T.PointLight('#ff8a3c', k, 16, 1.6); l.position.set(x, .8, z); S.add(l); } }
    if (want.light === 'night') { const l = new T.PointLight('#ffd9a8', 5, 14, 1.4); l.position.set(-2.4, 4.2, 2.6); S.add(l); }
    const only = want.who[0], ry = want.az * PI / 180; let across = 0;
    if (want.sheet === 'turn') { const step = /hulk|abom|kurse/.test(only) ? 2.6 : 1.5; [0, .8, PI / 2, PI].forEach((a, i) => put(S, only, (i - 1.5) * step, 0, { ry: a + ry })); across = step * 4; }
    else if (want.sheet === 'poses') { const list = (q.get('poses') || POSES.join()).split(','), n = Math.ceil(list.length / (list.length > 9 ? 2 : 1)), step = /hulk|abom|kurse/.test(only) ? 3.2 : 2.2; list.forEach((pose, i) => { put(S, only, (i % n - (n - 1) / 2) * step, i < n ? 0 : 3.4, { pose, ry }); S.label(pose, (i % n - (n - 1) / 2) * step, .12, (i < n ? 0 : 3.4) + 1); }); across = n * step; }
    else if (want.sheet === 'faces') { const list = (q.get('faces') || (window.CH.expressions || ['neutral']).join()).split(','); list.forEach((face, i) => put(S, only, (i - (list.length - 1) / 2) * .42, 0, { face, ry })); across = list.length * .42; }
    else { const step = want.view === 'face' ? .5 : want.who.some(w => /hulk|abom|kurse/.test(w)) ? 2.7 : 1.25; want.who.forEach((id, i) => { put(S, id, (i - (want.who.length - 1) / 2) * step, 0, { ry }); }); across = want.who.length * step; }
    S.scene.updateMatrixWorld(true);
    const tall = Math.max(...shown.map(s => { const b = boxOf(s.root); return b.max.y; })), head = shown[0].rig?.head ? shown[0].rig.head.getWorldPosition(new T.Vector3()) : new T.Vector3(0, tall * .92, 0), big = /hulk|abom|kurse/.test(only), wide = innerWidth / innerHeight;
    const close = want.view === 'face' || want.sheet === 'faces', near = (h, fov) => h / 2 / Math.tan(fov * PI / 360);
    const VIEW = { face: [[head.x * 0, head.y + .012, close && shown.length > 1 ? 0 : head.z], big ? .62 : .4, 24], chest: [[0, tall * .74, 0], tall * .5, 26], hands: [[0, tall * .47, .05], tall * .36, 24], feet: [[0, tall * .1, .05], tall * .28, 24], body: [[0, tall * .5, 0], tall * 1.12, 26] };
    const [t, h, fov] = VIEW[want.view] || VIEW.body, high = Math.max(h, close ? across / wide : (across + .3) / wide), d = near(high, fov), side = shown.length > 1 ? 0 : +(q.get('side') || .3);
    S.cam = { p: [t[0] + Math.sin(side) * d, t[1] + d * +(q.get('up') || .06), t[2] + Math.cos(side) * d], t, fov }; S.camPlanned = true; S.swing = 0; S.spin = 0; S.near = .02; S.maxPolar = PI * .62; S.camFloor = .05; S.dist = [.12, 60]; S.orbit = { dist: [.1, 3] };
    S.still = want.t; S.stillFrom = 0;
    // Laid on their pose at the level of detail asked for; left alone, the engine picks one by size, as in a scene.
    S.onStill = () => { const t0 = performance.now(); if (want.lod !== null) for (const s of shown) s.root.traverse(o => { if (o.rig?.levels) CH.settle(o, Math.max(0, want.lod), undefined, want.lod < 0); }); cost.settle = performance.now() - t0; };
    SC._h.batchScene(S);   // joined into a few draws, as in every scene
  }
  // What the figures cost: their own meshes as built (before the engine joins them), and the draws that are left after.
  function stats(S) {
    let tris = 0, parts = 0, verts = 0; const mats = new Set(), maps = new Set(), geos = new Set();
    for (const s of shown) s.root.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position?.count) return; for (let p = o; p; p = p.parent) if (!p.visible) return; parts++; geos.add(o.geometry); const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; verts += g.attributes.position.count; mats.add(o.material); for (const v of Object.values(o.material)) if (v?.isTexture) maps.add(v); });
    let draws = 0; S.scene.traverse(o => { if (o.isMesh && o.name === 'Batch (figures)') draws++; });
    let texels = 0; for (const m of maps) texels += (m.image?.width || 0) * (m.image?.height || 0) * 4 * 1.33;
    return { figures: shown.length, tris: Math.round(tris), verts, parts, draws, materials: mats.size, textures: maps.size, textureMB: +(texels / 1048576).toFixed(1), build: Math.round(cost.build), lods: shown.map(s => s.rig?.lod) };
  }
  function wire(S, on) { const seen = new Set(), own = o => { for (let p = o; p; p = p.parent) if (shown.some(s => s.root === p)) return true; return o.name === 'Batch (figures)'; }; S.scene.traverse(o => { if (o.isMesh && own(o)) for (const m of [].concat(o.material)) if (!seen.has(m)) { seen.add(m); m.wireframe = on; m.needsUpdate = true; } }); }
  window.CHARACTERS = { list, POSES, LIGHT, want, shown, stats, wire };
  SC.characterStage = { at: [40.7128, -74.006], r: 100, sky: 0, bare: true, away: true, noClear: true, when, build };
})();
