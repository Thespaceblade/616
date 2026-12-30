// 616 | The twelve of the airport fight in Captain America: Civil War (2016), for every scene that shows one of them.
// All stand on the figure kit (core/characters.js): feet at y = 0, facing +z, metres, posed by the caller through fig.rig.
//
//   CIVILWAR.<name>(S, x, z, { y, ry, pose, scale, hands, lod, ... })   adds the figure to S and returns it; the options are CH.figure's
//
// Suits made here, over the nearest body the kit has:
//   wintersoldier   Bucky in Civil War: dark jacket with its left sleeve gone, the steel arm with the red star, long hair, no mask, no gun
//   antman          Scott in the suit of Civil War, helmet shut. The helmet is laid over a hidden head, so it cannot be open or off.
//                   Size is `scale` alone: 1 is 1.79 m tall, .0084 is 15 mm, 10 is 17.9 m. The lines do not get finer when he is large.
//   scarletwitch    Wanda in the long dark red coat of Civil War, red light in both hands (their pose is fixed)
//   warmachine      Rhodes in the Mark 3 of Civil War, gun on the right shoulder, pod on the left. With pose 'fly' both point along the flight
//   blackpanther    T'Challa in the suit of Civil War, claws not shown
//   vision          Vision with his cape
// The kit's own, as it is, named here so that a cast can be called one way:
//   cap             'cap': Steve in the kit's modern suit, cowl on, shield in the +x hand. Not fitted to one film
//   falcon          'falcon': Sam with both wings and the shield. This is his white, navy and red suit as Captain America (2021),
//                   not the grey and red flight suit of The Winter Soldier or Civil War, which the site does not have.
//                   hood: false takes the white cowl off. In 'fly' the shield is on his back
//   ironman         'ironman' with armor 'xlvi', the Mark 46 of Civil War;  spiderman: 'spiderman-homecoming';  blackwidow and hawkeye: the kit's
//
// fig.rig: trunk, head, arms[i].reach(x, y, z, elbow hint x, y, z), hands[i], legs[i], knees[i], feet[i], wings[i] (falcon); i = 0 is the
// -x side, his right. Some poses keep moving (rig values set by hand are then overwritten while the clock runs); 'stand' does not.
//
// Another film's version of a suit is made on one figure, right after it is built; no other figure changes:
//   CIVILWAR.dye(what, { '#from': '#to' })   other colours. what: the figure, or one of its parts. Copies the materials, as BNW.dye does
//   fig.rig.parts.<name>                     an array of meshes and groups, to hide (o.visible = false), to dye, or to hang something else beside
//     cap             cowl, shield   (under the cowl is a bare head: with hair: 'side', or another CH.hairStyles, hiding it leaves him bareheaded)
//     falcon          wings (-x, +x), goggles, hood, pack, shield
//     antman          helmet, pack, panels (red, on chest, back and flanks; those on his -x side face inwards, so only a DoubleSide material shows them),
//                     head (the kit's masked head under the helmet, hidden: a mask, no face)
//     wintersoldier   arm (all of the steel arm, its star and its hand), star, harness (chest straps, belt), hair. He wears no mask
//     warmachine      gun, pod
// The colours to name in dye:
//     cap             suit and cowl #203c69, gloves and boots #7d1c28, white #eee9dc, red stripes #b51c30, belt #182c49, shield #c21c28 #acbdc9 #183d83, hair if any #211e22
//     falcon          upper body #f2eee9, chest and legs #182c49, white bands and hood #eee9dc, red stripes #b51c30, gloves and boots #15171c, goggles
//                     #a3131c in #3d454e, wings #c6cfd1 #283645 #acbdc9 and one feather #c21c28, the shield as cap's
//     antman          red #a3161f, silver #aab0b6, body #1d1e22, dark parts #1a1b1f. The red eyes and buckle glow: give those meshes another material
//     wintersoldier   jacket #1d2026, shirt #33191d, trousers #1b1d23, straps #0e0f12, steel #aeb5bb, its seams #4c5258, star #b3141f, hair #2c1d16
//
// `scale` replaces a suit's own (.98 to 1.03). The face and the shade of the hair of wintersoldier come from the kit's civilians, which choose by x and z:
// build him at a spot whose face you like, then set fig.position.
window.CIVILWAR = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, { cv, tex } = K, lerp = (a, b, u) => a + (b - a) * u;

  // ---------- six suits the figure kit does not have, each laid over the nearest body it does
  const MAT = new Map();
  const mat = (c, rough = .7, metal = 0, o) => { const key = c + rough + metal + JSON.stringify(o || 0); if (!MAT.has(key)) MAT.set(key, K.shared(K.mat({ color: c, roughness: rough, metalness: metal, ...o }))); return MAT.get(key); };
  const lamp = (c, k = 2) => mat('#000000', .6, 0, { emissive: c, emissiveIntensity: k });
  const both = { side: T.DoubleSide }, GEO = {}, geo = (key, f) => GEO[key] || (GEO[key] = K.shared(f()));
  const V3 = p => new T.Vector3(...p), ballG = () => geo('ball', () => new T.SphereGeometry(1, 18, 12)), boxG = () => geo('box', () => new T.BoxGeometry(1, 1, 1));
  function on(parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
  function limb(parent, m, a, b, r0, r1, u0 = 0, u1 = 1, seg = 12) { const p = V3(a).lerp(V3(b), u0), d = V3(a).lerp(V3(b), u1).sub(p), L = d.length(), o = on(parent, new T.CylinderGeometry(r1, r0, L, seg), m); o.position.copy(p).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(L)); return o; }
  const pipe = (parent, m, r, pts, seg = 12, rad = 5) => on(parent, new T.TubeGeometry(K.curve(pts), seg, r, rad), m);
  // a surface given by f(u, v) -> [x, y, z]
  function sheet(parent, m, f, nu = 14, nv = 14) { const p = [], ix = [], uv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i && j) { const a = j * (nu + 1) + i, b = a - nu - 1; ix.push(b - 1, a - 1, a, b - 1, a, b); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return on(parent, g, m); }
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skinTo = c => Object.fromEntries(SKINS.map(s => [s, c]));
  const each = (root, f) => root.traverse(o => { if (o.isMesh && o.material && o.material.color) f(o, '#' + o.material.color.getHexString(), o.material.defines || {}); });
  const armOf = (f, i) => { const a = f.rig.arms[i]; return [a.bindA, a.bindE, a.bindW]; };
  const legOf = i => { const s = i ? 1 : -1; return [[s * .096, 0, 0], [s * .13, -.432, .048], [s * .145, -.848, 0]]; };
  // a line drawn on the chest or back: [angle round the trunk (0 is the front), height] points
  const trace = (f, m, r, pts, off = .012) => pipe(f.rig.trunk, m, r, pts.map(([a, y]) => CH.surface(f, a, y, off)));
  // a patch of the trunk between two angles and two heights
  const patch = (f, m, a0, a1, y0, y1, off = .014, bow = 0) => sheet(f.rig.trunk, m, (u, v) => CH.surface(f, lerp(a0, a1, u), lerp(y1, y0, v) - bow * Math.sin(u * PI) * v, off), 14, 10);

  // the borrowed body carries a blade on its back; these two do not
  const unarmed = f => { const g = f.rig.trunk.children.find(c => c.isGroup && Math.abs(c.position.y - .319) < .002 && Math.abs(c.position.z + .219) < .002); if (g) f.rig.trunk.remove(g); return f; };

  // the kit's own figure under a name of the film
  const kit = (kind, own) => (S, x, z, o) => CH.figure(S, kind, x, z, { ...own, ...o });

  // Colours on one figure, or on one part of it (an array): a copy of each material, kept, so that two dyed alike still draw together.
  const made = new WeakMap();
  function dye(what, to) {
    for (const root of [what].flat()) root.traverse(o => {
      const c = o.isMesh && o.material.color && to['#' + o.material.color.getHexString()]; if (!c) return;
      const was = o.material; if (!made.has(was)) made.set(was, new Map()); const of = made.get(was);
      if (!of.has(c)) { const m = was.clone(); m.defines = { ...was.defines }; m.color.set(c); of.set(c, K.lend(m)); }
      o.material = of.get(c); if (o.userData.kit) o.userData.kit = o.material;
    });
    return what;
  }
  // Names for parts: the meshes under a joint in these colours, what a joint has got since `had`, and the shield.
  const inColour = (root, ...cs) => { const out = []; each(root, (m, c) => cs.includes(c) && out.push(m)); return out; };
  const since = (had, ...joints) => joints.flatMap(j => j.children.filter(c => !had.has(c)));
  const shieldOf = f => { const out = []; f.traverse(g => { if (g.isGroup && g.children[0]?.geometry?.type === 'LatheGeometry') out.push(g); }); return out; };

  const SUIT = {
    cap(S, x, z, o) { const f = CH.figure(S, 'cap', x, z, o); f.rig.parts = { cowl: inColour(f.rig.head, '#203c69', '#eee9dc'), shield: shieldOf(f) }; return f; },
    falcon(S, x, z, o) {
      const f = CH.figure(S, 'falcon', x, z, o), { head, trunk, wings } = f.rig;
      f.rig.parts = { wings, goggles: inColour(head, '#3d454e', '#a3131c'), hood: inColour(head, '#eee9dc'), pack: trunk.children.filter(m => m.isMesh && m.material.color.getHexString() === '3d454e'), shield: shieldOf(f) }; return f;
    },
    ironman: kit('ironman', { armor: 'xlvi' }), hawkeye: kit('hawkeye'), blackwidow: kit('blackwidow'), spiderman: kit('spiderman-homecoming'),
    // Bucky: dark jacket with the left sleeve gone, and the whole arm in banded steel with the red star
    wintersoldier(S, x, z, o = {}) {
      const f = CH.figure(S, 'civilian', x, z, { scale: .99, ...o, build: 'heroic', outfit: 'tailored', hair: 'lank', beard: '', head: 'bucky' });
      if (!window.PEOPLE?.on) each(f, (m, c, D) => { if (D.NYC_HAIR) { m.scale.y *= .8; m.position.y += .022; } });
      STK.dress(f, { ...skinTo('#dba27e'), '#323541': '#1d2026', ...Object.fromEntries(['#e9e7e1', '#5a1d24', '#22252e', '#1f3352', '#3a3d44'].map(c => [c, '#33191d'])), '#161922': '#1b1d23', '#513227': '#2c1d16' });
      const steel = mat('#aeb5bb', .3, .82), seam = mat('#4c5258', .45, .7), strap = mat('#0e0f12', .55), [a, e, w] = armOf(f, 1), arm = f.rig.arms[1], T0 = f.rig.trunk, had = new Set([...arm.upper.children, ...arm.fore.children, ...T0.children]);
      for (let i = 0; i < 6; i++) { limb(arm.upper, steel, a, e, .098 - i * .0045, .094 - i * .0045, .05 + i * .16, .19 + i * .16); limb(arm.upper, seam, a, e, .091 - i * .0042, .091 - i * .0042, .18 + i * .16, .22 + i * .16); }
      for (let i = 0; i < 6; i++) { limb(arm.fore, steel, e, w, .073 - i * .0045, .07 - i * .0045, .02 + i * .16, .165 + i * .16); limb(arm.fore, seam, e, w, .067 - i * .0042, .067 - i * .0042, .15 + i * .16, .19 + i * .16); }
      on(arm.upper, ballG(), steel, [a[0] + .012, a[1] + .004, a[2]], [.105, .1, .102]); on(arm.fore, ballG(), seam, e, [.07, .07, .07]);
      each(f.rig.hands[1], m => { m.material = steel; });
      const st = new T.Shape(); for (let i = 0; i < 10; i++) { const t = i * PI / 5, r = i % 2 ? .4 : 1; st[i ? 'lineTo' : 'moveTo'](r * Math.sin(t), r * Math.cos(t)); }
      const star = on(arm.upper, new T.ExtrudeGeometry(st, { depth: .15, bevelEnabled: false }), mat('#b3141f', .45, .2), [a[0] + .097, a[1] - .035, a[2]], [.042, .042, .1], [0, PI / 2, 0]);
      for (const y of [.2, .3, .4]) { trace(f, strap, .011, [[-.75, y + .03], [-.3, y], [.3, y], [.75, y + .03]], .024); on(f.rig.trunk, boxG(), seam, CH.surface(f, .12, y, .034), [.03, .026, .012]); }
      CH.layer(f, strap, .045, .1, .026); for (const s of [-1, 1]) { const [h, k] = legOf(s > 0 ? 1 : 0); limb(f.rig.legs[s > 0 ? 1 : 0].children[0], strap, h, k, .098, .094, .4, .48); on(f.rig.legs[s > 0 ? 1 : 0].children[0], boxG(), strap, [h[0] + s * .085, -.2, .02], [.04, .13, .075]); }
      f.rig.parts = { arm: [...since(had, arm.upper, arm.fore), f.rig.hands[1]], star: [star], harness: since(had, T0), hair: [] }; each(f.rig.head, (m, c, D) => { if (D.NYC_HAIR || c === '#2c1d16') f.rig.parts.hair.push(m); });
      return f;
    },
    // Wanda: a long dark red coat over a black bodice, red light gathering in both hands
    scarletwitch(S, x, z, o = {}) {
      const f = CH.figure(S, 'civilian', x, z, { scale: .98, ...o, build: 'female', outfit: 'mj', hair: 'long', hands: 'cast', head: 'wanda' });
      each(f, (m, c) => { if (c === '#fe8227' || c === '#000000') m.visible = false; });
      STK.dress(f, { ...skinTo('#e7b990'), '#282b39': '#6b1220', '#161922': '#131318', '#301c19': '#4e2718' });
      const red = mat('#6b1220', .55, 0, both), black = mat('#121115', .5), T0 = f.rig.trunk;
      patch(f, black, -.62, .62, .06, .47, .012, .03); for (let i = 0; i < 5; i++) trace(f, mat('#6b1220', .5), .004, [[-.2, .12 + i * .07], [0, .1 + i * .07], [.2, .12 + i * .07]], .02);
      for (const s of [-1, 1]) trace(f, red, .014, [[s * .62, .06], [s * .66, .28], [s * .6, .47], [s * .42, .56]], .018);
      CH.layer(f, black, .05, .095, .022);
      // skirts of the coat, open in front, blown back
      sheet(T0, red, (u, v) => { const a = .55 + u * (2 * PI - 1.1), p = CH.surface(f, a, .06, .02), g = 1 + v * .75, back = (1 - Math.cos(a)) / 2; return [p[0] * g + .018 * Math.sin(u * 30) * v, .06 - .72 * v + .1 * v * v * back, p[2] * g - v * v * .3 * back + .02 * Math.cos(u * 26) * v]; }, 36, 10);
      trace(f, mat('#8d8f94', .3, .8), .004, [[-.5, .55], [0, .5], [.5, .55]], .012);
      const hot = K.mat.basic({ color: '#e0061c', transparent: true, opacity: .85, depthWrite: false });
      const mist = K.fx.sprite('glow', { map: tex(cv(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, 'rgba(255,70,80,.85)'); g.addColorStop(.3, 'rgba(225,12,34,.5)'); g.addColorStop(1, 'rgba(190,0,24,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })), transparent: true, depthWrite: false });
      f.rig.hands.forEach((h, i) => {
        for (let k = 0; k < 3; k++) { const pts = []; for (let j = 0; j <= 12; j++) { const t = j / 12 * 4.6 + k * 1.7 + i, r = .1 + .035 * Math.sin(t * 2.1 + k); pts.push([Math.cos(t) * r, -.07 + .07 * Math.sin(t * 1.4 + k * 2), Math.sin(t) * r + .03]); } const p = pipe(h, hot, .0045, pts, 32, 4); p.castShadow = p.receiveShadow = false; p.userData.keep = true; }
        { const m = new T.Sprite(mist); m.scale.setScalar(.7); m.position.set(0, -.06, .04); m.userData.keep = true; h.add(m); }
      });
      return f;
    },
    // Scott: red panels on black, silver piping, the closed helmet with its red eyes
    antman(S, x, z, o = {}) {
      const f = unarmed(CH.figure(S, 'bullseye', x, z, { scale: .99, ...o })), red = mat('#a3161f', .5, .1), silver = mat('#aab0b6', .32, .75), dark = mat('#1a1b1f', .55), T0 = f.rig.trunk, H = f.rig.head, panels = [];
      const masked = new Set(H.children); each(f, (m, c) => { let p = m.parent; while (p && p !== H && p !== f) p = p.parent; if (p === H || c === '#acbdc9') m.visible = false; });
      STK.dress(f, { '#0d0f12': '#1d1e22', '#15171c': '#1a1b1f' });
      for (const s of [-1, 1]) {
        panels.push(patch(f, red, s * .12, s * 1.15, .3, .55, .013), patch(f, red, s * 2.0, s * 2.95, .25, .55, .013), patch(f, red, s * .75, s * 1.6, .1, .28, .013));
        trace(f, silver, .0065, [[s * .1, .56], [s * .1, .4], [s * .24, .29], [s * .72, .27], [s * .68, .1]], .02);
        const i = s > 0 ? 1 : 0, [a, e, w] = armOf(f, i), [h, k, n] = legOf(i), thigh = f.rig.legs[i].children[0], shin = f.rig.knees[i].children[0];
        on(f.rig.arms[i].upper, ballG(), red, [a[0] + s * .006, a[1] + .004, a[2]], [.092, .085, .09]); limb(f.rig.arms[i].upper, red, a, e, .073, .066, .3, .78); limb(f.rig.arms[i].fore, red, e, w, .062, .05, .22, .8); limb(f.rig.arms[i].fore, silver, e, w, .054, .052, .8, .86);
        limb(thigh, red, h, k, .102, .086, .3, .78); limb(shin, red, k, n, .076, .064, .15, .5); limb(shin, silver, k, n, .066, .064, .5, .54); on(shin, ballG(), dark, [k[0], k[1], k[2] + .035], [.055, .06, .045]);
      }
      CH.layer(f, dark, .04, .1, .02); on(T0, geo('disc', () => new T.CylinderGeometry(1, 1, 1, 20)), silver, CH.surface(f, 0, .07, .025), [.036, .018, .036], [PI / 2, 0, 0]); on(T0, geo('disc'), lamp('#ff3b2a', 1.4), CH.surface(f, 0, .07, .035), [.02, .012, .02], [PI / 2, 0, 0]);
      // helmet: shell, brow, two red eyes, the breathing plate and its pipes
      on(H, ballG(), silver, [0, .022, -.004], [.128, .163, .15]); on(H, ballG(), dark, [0, .03, -.03], [.134, .158, .142]); on(H, ballG(), silver, [0, -.075, .045], [.092, .082, .098]);
      for (const s of [-1, 1]) { on(H, ballG(), dark, [s * .054, .012, .108], [.05, .042, .044], [0, s * .42, s * -.2]); on(H, ballG(), lamp('#e0121e', .75), [s * .056, .012, .118], [.039, .031, .041], [0, s * .42, s * -.2]); pipe(H, dark, .012, [[s * .05, -.105, .115], [s * .11, -.1, .07], [s * .135, -.05, .0], [s * .12, .02, -.06]]); on(H, geo('disc'), silver, [s * .132, .012, -.005], [.034, .02, .034], [0, 0, PI / 2]); pipe(H, silver, .0055, [[s * .1, .1, .03], [s * .085, .185, -.01], [s * .07, .22, -.05]]); }
      on(H, boxG(), silver, [0, .085, .118], [.03, .12, .04], [-.5, 0, 0]); for (let i = 0; i < 4; i++) on(H, boxG(), dark, [0, -.06 - i * .019, .143 - i * .004], [.07 - i * .008, .007, .012]);
      const pack = [on(T0, boxG(), dark, [0, .4, -.18], [.19, .22, .07]), on(T0, boxG(), silver, [0, .4, -.218], [.1, .15, .012])];
      f.rig.parts = { helmet: since(masked, H), pack, panels, head: [...masked] };
      return f;
    },
    // Rhodes: the kit's armour in gunmetal, with the gun on the right shoulder and the pod on the left
    warmachine(S, x, z, o = {}) {
      const f = CH.figure(S, 'ironman', x, z, { scale: 1.03, ...o }), g = f.children[0], T0 = f.rig.trunk, fly = o.pose === 'fly', gun = mat('#2b2e33', .42, .7), plate = mat('#5a6067', .38, .75), dark = mat('#17191c', .5, .6);
      STK.dress(f, { '#c21c28': '#474c54', '#ce2030': '#474c54', '#e2aa48': '#989ea5' }); g.scale.x *= 1.1; g.scale.z *= 1.08;
      const mount = new T.Group(); mount.position.set(-.2, .66, -.06); mount.scale.setScalar(1.5); if (fly) mount.rotation.x = -PI / 2; T0.add(mount);
      on(mount, boxG(), gun, [0, .02, -.02], [.12, .1, .26]); on(mount, boxG(), plate, [0, .085, -.06], [.1, .05, .16]); on(mount, geo('disc', () => new T.CylinderGeometry(1, 1, 1, 20)), dark, [0, .07, .12], [.05, .1, .05], [PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; on(mount, geo('disc'), dark, [Math.cos(a) * .03, .07 + Math.sin(a) * .03, .33], [.0105, .38, .0105], [PI / 2, 0, 0]); } for (const q of [.27, .5]) on(mount, geo('disc'), gun, [0, .07, q], [.045, .02, .045], [PI / 2, 0, 0]);
      const pod = new T.Group(); pod.position.set(.2, .68, -.06); if (fly) pod.rotation.x = -PI / 2; T0.add(pod); on(pod, boxG(), gun, [0, 0, 0], [.14, .12, .25]); for (let i = 0; i < 6; i++) on(pod, geo('disc'), dark, [(i % 3 - 1) * .04, ((i / 3 | 0) - .5) * .05, .126], [.015, .01, .015], [PI / 2, 0, 0]);
      on(T0, boxG(), plate, [0, .42, -.2], [.3, .3, .12]); f.rig.hands.forEach(h => on(h, boxG(), dark, [0, .07, -.045], [.035, .2, .035]));
      f.rig.parts = { gun: [mount], pod: [pod] };
      return f;
    },
    // T'Challa: black weave under fine silver lines, the necklace and cat ears
    blackpanther(S, x, z, o = {}) {
      const f = unarmed(CH.figure(S, 'bullseye', x, z, o)), H = f.rig.head, silver = mat('#b9c0c8', .28, .85), black = mat('#0e0f12', .42, .25), T0 = f.rig.trunk;
      each(f, (m, c) => { let p = m.parent; while (p && p !== H && p !== f) p = p.parent; if (c === '#acbdc9' || p === H && c !== '#0d0f12') m.visible = false; });
      STK.dress(f, { '#0d0f12': '#131519', '#15171c': '#0e0f12', '#161922': '#0e0f12' });
      for (const s of [-1, 1]) {
        for (const q of [[[.06, .5], [.34, .43], [.7, .33], [.95, .16]], [[.05, .4], [.22, .32], [.4, .2], [.46, .08]], [[.5, .52], [.95, .42], [1.4, .28]], [[2.9, .5], [2.4, .4], [2.1, .22]]]) trace(f, silver, .0042, q.map(([a, y]) => [s * a, y]), .013);
        const i = s > 0 ? 1 : 0, [a, e, w] = armOf(f, i), A = f.rig.arms[i];
        for (const u of [.3, .62]) limb(A.upper, silver, a, e, .0745 - u * .012, .0745 - u * .012, u, u + .025); for (const u of [.25, .5, .78]) limb(A.fore, silver, e, w, .064 - u * .014, .064 - u * .014, u, u + .025);
        // ears, eyes, the lines of the mask
        on(H, new T.ConeGeometry(.034, .07, 10), black, [s * .076, .168, -.012], [1, 1, .55], [-.1, 0, s * -.3]);
        on(H, ballG(), lamp('#dfe8f2', .9), [s * .047, .02, .123], [.027, .0115, .014], [0, s * .42, s * .3]);
        pipe(H, silver, .003, [[s * .012, .125, .121], [s * .03, .06, .142], [s * .07, .045, .125], [s * .108, .02, .07]]); pipe(H, silver, .003, [[s * .02, -.03, .15], [s * .06, -.055, .122], [s * .095, -.03, .078]]);
      }
      for (let i = 0; i < 13; i++) { const a = (i - 6) * .13, p = CH.surface(f, a, .545 - .05 * Math.cos(a * 1.6), .016); on(T0, new T.ConeGeometry(.0085, .04, 6), silver, p, [1, 1, 1], [PI, 0, 0]); }
      trace(f, silver, .006, [[-.95, .57], [-.5, .535], [0, .515], [.5, .535], [.95, .57]], .014); CH.layer(f, mat('#1c1e23', .5, .3), .045, .09, .016);
      return f;
    },
    // Vision: crimson face, green and gold, the yellow stone, a long pale-gold cape
    vision(S, x, z, o = {}) {
      const f = CH.figure(S, 'sentry', x, z, { scale: 1.01, ...o }), H = f.rig.head, T0 = f.rig.trunk, green = mat('#27574d', .45, .3), gold = mat('#c79f4a', .35, .65), skin = '#8d1f2e';
      each(f, (m, c, D) => { if (D.NYC_HAIR) m.visible = false; });
      STK.dress(f, { ...skinTo(skin), '#c08a1c': '#27574d', '#182c49': '#8a7546', '#161922': '#1b3b35' });
      // cap of metal over the crown and down behind the ears; seams on the face
      sheet(H, green, (u, v) => { const a = (u - .5) * 2 * PI, front = Math.pow(Math.max(0, Math.cos(a)), 2), t = v * lerp(2.15, 1.02, front); return [Math.sin(t) * Math.sin(a) * .119, .026 + Math.cos(t) * .152, -.012 + Math.sin(t) * Math.cos(a) * .143]; }, 40, 18).material = mat('#27574d', .4, .35, both);
      on(H, ballG(), lamp('#ffd23a', 2.2), [0, .098, .118], [.017, .022, .012]); on(H, new T.TorusGeometry(.021, .004, 6, 18), gold, [0, .098, .121], [1, 1.2, 1], [-.35, 0, 0]);
      for (const s of [-1, 1]) {
        pipe(H, gold, .0028, [[s * .03, .1, .122], [s * .075, .075, .1], [s * .1, .02, .06], [s * .092, -.05, .055], [s * .05, -.09, .095]]);
        trace(f, gold, .008, [[s * .05, .56], [s * .3, .46], [s * .62, .3], [s * .4, .1]], .014); trace(f, gold, .006, [[s * .12, .4], [s * .24, .28], [s * .2, .1]], .014);
        const i = s > 0 ? 1 : 0, [a, e, w] = armOf(f, i), [h, k] = legOf(i); limb(f.rig.arms[i].upper, gold, a, e, .07, .069, .5, .55); limb(f.rig.arms[i].fore, gold, e, w, .061, .058, .3, .36); limb(f.rig.legs[i].children[0], gold, h, k, .094, .092, .55, .59);
      }
      on(T0, geo('disc', () => new T.CylinderGeometry(1, 1, 1, 20)), gold, CH.surface(f, 0, .43, .016), [.032, .016, .032], [PI / 2, 0, 0]);
      return f;
    },
  };

  // full detail unless the caller asks for less, and the figure carries its name
  return { ...Object.fromEntries(Object.entries(SUIT).map(([name, make]) => [name, (S, x, z, o) => { const f = make(S, x, z, { lod: 0, ...o }); f.name = name; return f; }])), dye };
})();
