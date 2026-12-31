// 616 | People of Ant-Man (2015), adapted from figures the site already has. Load after core/people*.js, core/characters.js and core/civilwar.js.
//
//   ANTMAN.antman(into, x, z, o)       Scott Lang in the suit. o.size: his height in metres, 1.79 unless said; ANTMAN.SMALL (.015) is Ant-Man small.
//                                      o.helmet: false takes the helmet off (a bare head, no likeness)
//   ANTMAN.scott(into, x, z, o)        Scott in his own clothes: dark jacket, T-shirt, jeans
//   ANTMAN.falcon(into, x, z, o)       Sam Wilson in the flight suit. o.wings: true (default) or false, folded away into the pack
//   ANTMAN.yellowjacket(into, x, z, o) an empty slot: gives null and says so once in the console. So do hank, hope, cross and cassie
//   ANTMAN.slots                       what is missing: { name: { who, size, why, figure } }. Set `figure` to a function (into, x, z, o) -> THREE.Object3D
//                                      (metres, +y up, facing +z, the origin on the ground between the feet, 1:1) and every scene that asks has it
//   ANTMAN.resize(figure, size)        sets the height of a figure made here, about its feet
// o is passed on to CH.figure (pose, y, ry, lod, hands...). Each returns the figure; its rig is the usual one, and rig.parts as in core/civilwar.js.
// To use a better model, change the one function: every scene asks here.
//
// What they are, and what is still not as in the film:
//   antman        CIVILWAR.antman, the suit of 2016, taken back towards the first one, which its designer Sammy Sheldon Differ made of leather after the
//                 biker suits of the 1960s, worn and scarred, since it was Hank Pym's before (motionpictures.org, 9 December 2015). Changed here: the red is
//                 darker and duller, the black is worn leather, the metal is less bright. Still wrong: the cut of the panels, the gloves' buttons,
//                 the regulator on the belt (a plain disc), the tubes along the body, and the helmet's 54 pieces (a simple shell). It cannot fold open
//   scott         The kit's civilian. The clothes are judged, not taken from one scene
//   falcon        The kit's 'falcon', which is his white, navy and red suit of 2021, dyed to grey, near black and red, without shield, cowl or star.
//                 No source was found for the exact colours of this film's suit: judged. The wings are those of 2021
//   No face is a likeness.
window.ANTMAN = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, FULL = 1.79, SMALL = .015;
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skinTo = c => Object.fromEntries(SKINS.map(s => [s, c]));
  const nowhere = { add() {}, up() {}, label() {} };

  // The height is a factor on the figure's own scale, kept so that it can be set again.
  function resize(f, size) { const k = f.userData.k0 ??= f.scale.x; f.userData.size = size; f.scale.setScalar(k * size / FULL); return f; }
  const done = (f, name, o) => { f.name = name; return o.size ? resize(f, o.size) : f; };

  // How a surface takes the light: kept once for each material it was made from, so that two figures still draw together.
  const worn = new WeakMap();
  function finish(root, table) {
    root.traverse(o => {
      if (!o.isMesh || !o.material?.color) return; const t = table['#' + o.material.color.getHexString()]; if (!t) return;
      let m = worn.get(o.material);
      if (!m) { const a = o.material; m = a.clone(); if (a.defines) m.defines = { ...a.defines }; m.onBeforeCompile = a.onBeforeCompile; m.customProgramCacheKey = a.customProgramCacheKey; m.roughness = t[0]; m.metalness = t[1]; worn.set(a, K.shared(m)); m = worn.get(a); }
      o.material = m; if (o.userData.kit) o.userData.kit = m;
    });
  }

  // A bare head from the kit's own people, as scenes/heist-team.js does it for the same man: the spot he is made at chooses the face.
  function bareHead(f) {
    const d = CH.figure(nowhere, 'civilian', 4, 2, { outfit: 'tailored', beard: '', hair: 'messy', lod: 0 }), H = f.rig.head;
    STK.dress(d.rig.head, { ...skinTo('#dba27e'), '#513227': '#2a1c15' });
    for (const c of [...H.children]) H.remove(c);
    f.rig.levels = f.rig.levels.filter(l => l.m.parent).concat(d.rig.levels.filter(l => l.m.parent === d.rig.head));
    for (const c of [...d.rig.head.children]) H.add(c);
  }

  function antman(S, x, z, { size, helmet = true, ...o } = {}) {
    const f = CIVILWAR.antman(S, x, z, o), { panels } = f.rig.parts;
    // the panels on his right face inwards: seen from outside only if both sides are drawn
    for (const p of panels) { p.material = p.material.clone(); p.material.side = T.DoubleSide; }
    CIVILWAR.dye(f, { '#a3161f': '#7e1a1e', '#aab0b6': '#8f9499', '#1d1e22': '#191a1c', '#1a1b1f': '#141517' });
    finish(f, { '#7e1a1e': [.58, .05], '#8f9499': [.4, .72], '#191a1c': [.62, .04], '#141517': [.5, .1] });
    if (!helmet) bareHead(f);
    return done(f, 'Ant-Man', { size });
  }

  function scott(S, x, z, { size, ...o } = {}) {
    const f = CH.figure(S, 'civilian', x, z, { lod: 0, ...o, build: 'average', outfit: 'casual', hair: 'messy', hairTone: '#2a1c15', beard: '' });
    STK.dress(f, { ...skinTo('#dba27e'), '#e4e0d8': '#3b3f45', '#3d5577': '#2c3747' });
    return done(f, 'Scott Lang', { size });
  }

  function falcon(S, x, z, { size, wings = true, ...o } = {}) {
    const f = CIVILWAR.falcon(S, x, z, { hood: false, ...o }), P = f.rig.parts;
    P.shield?.forEach(m => m.visible = false); if (!wings) P.wings.forEach(w => (w.isObject3D ? w : w.joint).visible = false);
    CIVILWAR.dye(f, { '#f2eee9': '#4a4d52', '#182c49': '#25272b', '#eee9dc': '#5b5f65', '#b51c30': '#7d1820', '#283645': '#2a2c30', '#c6cfd1': '#8b9095' });
    return done(f, 'Falcon', { size });
  }

  // ---------- who is missing. Never a stand-in: the place stays empty until there is a model.
  const slots = {
    yellowjacket: { who: 'Darren Cross in the Yellowjacket suit', size: 1.83, why: 'No model of the suit on the site, and none supplied.', figure: null },
    cross: { who: 'Darren Cross', size: 1.83, why: 'No model.', figure: null }, hank: { who: 'Hank Pym', size: 1.78, why: 'No model.', figure: null },
    hope: { who: 'Hope van Dyne', size: 1.7, why: 'No model.', figure: null }, cassie: { who: 'Cassie Lang, a child', size: 1.15, why: 'No model.', figure: null },
  };
  const said = new Set();
  const slot = name => (S, x, z, o = {}) => {
    const s = slots[name]; if (!s.figure) { if (!said.has(name)) { said.add(name); console.info(`Ant-Man: ${s.who} is an empty slot (core/cast-antman.js). ${s.why}`); } return null; }
    const f = s.figure(S, x, z, o); if (o.size) { const k = f.userData.k0 ??= f.scale.x; f.scale.setScalar(k * o.size / s.size); } return f;
  };
  return { FULL, SMALL, antman, scott, falcon, resize, slots, ...Object.fromEntries(Object.keys(slots).map(n => [n, slot(n)])) };
})();
